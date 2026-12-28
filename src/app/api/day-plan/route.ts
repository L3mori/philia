import { createGateway, generateText, Output } from "ai";
import { NextResponse } from "next/server";
import { planDayLocal, sanitizeDayPlan } from "@/lib/day-plan";
import { dayPlanOutputSchema } from "@/lib/day-plan-schema";
import { rateLimit, readJsonBody, tooManyRequests } from "@/lib/rate-limit";
import type { CalendarEvent, Lang, Task } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 20;

const MODEL_ID = "google/gemini-2.5-flash-lite";
const MAX_BODY_BYTES = 40_000;

interface DayPlanRequest {
  tasks?: unknown;
  events?: unknown;
  lang?: Lang;
  now?: string;
  timezone?: string;
}

function gatewayApiKey(): string | undefined {
  const apiKey = process.env.AI_GATEWAY_API_KEY?.trim();
  return apiKey ? apiKey : undefined;
}

function asTasks(value: unknown): Task[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Task => Boolean(item && typeof item === "object" && "title" in item))
    .slice(0, 30)
    .map((item) => ({
      id: String(item.id ?? ""),
      title: String(item.title ?? "").slice(0, 180),
      done: Boolean(item.done),
      priority: item.priority,
      due: item.due ? String(item.due) : undefined,
      revision: Boolean(item.revision),
    }));
}

function asEvents(value: unknown): CalendarEvent[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is CalendarEvent => Boolean(item && typeof item === "object" && "title" in item))
    .slice(0, 30)
    .map((item) => ({
      id: String(item.id ?? ""),
      title: String(item.title ?? "").slice(0, 180),
      date: String(item.date ?? ""),
      time: String(item.time ?? ""),
      notes: String(item.notes ?? "").slice(0, 240),
      kind: item.kind === "exam" || item.kind === "deadline" ? item.kind : "event",
    }));
}

export async function POST(request: Request) {
  const limited = rateLimit(request, "day-plan", 16, 60_000);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  const body = await readJsonBody<DayPlanRequest>(request, MAX_BODY_BYTES);
  if (!body) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });

  const lang: Lang = body.lang === "en" ? "en" : "fr";
  const tasks = asTasks(body.tasks);
  const events = asEvents(body.events);
  const now = body.now ? new Date(body.now) : new Date();
  const local = planDayLocal({
    tasks,
    events,
    now: Number.isNaN(now.getTime()) ? new Date() : now,
    lang,
  });

  const apiKey = gatewayApiKey();
  if (!apiKey) {
    return NextResponse.json({ ok: true, mode: "local", plan: local });
  }

  try {
    const gateway = createGateway({ apiKey });
    const result = await generateText({
      model: gateway(MODEL_ID),
      abortSignal: AbortSignal.timeout(8000),
      output: Output.object({ schema: dayPlanOutputSchema }),
      system:
        "You schedule one realistic day. Place only the provided open tasks into free time between calendar events. Never invent tasks, meetings, or preparation blocks. Use each task title exactly and include its taskId. Do not repeat a task. Prioritize overdue tasks, tasks due today, then high priority. Do not overlap events. Use 24h HH:MM times between 08:00 and 20:00. Keep blocks at least 20 minutes. Return only the structured plan.",
      prompt: JSON.stringify({
        lang,
        today: local.date,
        timezone: body.timezone || "Europe/Paris",
        now: local.generatedAt,
        tasks: tasks.filter((task) => !task.done),
        events: events.filter((event) => event.date === local.date),
        localPlan: local.blocks,
      }),
    });
    const plan = sanitizeDayPlan({
      candidate: result.output,
      tasks,
      events,
      fallback: local,
      source: "gateway",
    });
    return NextResponse.json({ ok: true, mode: plan.source, plan });
  } catch {
    return NextResponse.json({ ok: true, mode: "local", plan: local });
  }
}
