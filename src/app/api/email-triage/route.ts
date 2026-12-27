import { createGateway, generateText, Output } from "ai";
import { NextResponse } from "next/server";
import { emailTriageOutputSchema, type EmailTriageOutput } from "@/lib/email-triage-schema";
import { localEmailTriage, normalizeTriageDates } from "@/lib/email-triage";
import { rateLimit, readJsonBody, tooManyRequests } from "@/lib/rate-limit";
import { resolveRequestMentorId } from "@/lib/request-ids";
import type { EmailTriageResult, Lang } from "@/lib/types";
import { uid } from "@/lib/dates";
import { makeDateAnchor, type DateAnchor } from "@/lib/zoned-date";

export const runtime = "nodejs";
export const maxDuration = 20;

const TRIAGE_MODEL_ID = "google/gemini-2.5-flash-lite";
const MAX_BODY_BYTES = 80_000;

interface TriageRequest {
  raw?: string;
  lang?: Lang;
  mentorId?: string;
  philosopherId?: string;
  currentId?: string;
  name?: string;
  now?: string;
  timezone?: string;
  timeZone?: string;
}

function withIds(emails: EmailTriageOutput["emails"]): EmailTriageResult[] {
  return emails.map((email) => ({
    id: uid("mail"),
    from: email.from,
    subject: email.subject,
    category: email.category,
    summary: email.summary,
    deadline: email.deadline,
    nextStep: email.nextStep,
    suggestedReply: email.suggestedReply,
    suggestedEvent: email.suggestedEvent,
    maxim: email.maxim,
  }));
}

function gatewayApiKey(): string | undefined {
  const apiKey = process.env.AI_GATEWAY_API_KEY?.trim();
  return apiKey ? apiKey : undefined;
}

async function runGatewayTriage(payload: {
  raw: string;
  lang: Lang;
  mentorId: string;
  name: string;
  anchor: DateAnchor;
}): Promise<EmailTriageResult[] | null> {
  const apiKey = gatewayApiKey();
  if (!apiKey) return null;

  try {
    const gateway = createGateway({ apiKey });
    const { output } = await generateText({
      model: gateway(TRIAGE_MODEL_ID),
      output: Output.object({ schema: emailTriageOutputSchema }),
      prompt: [
        "You triage emails for a student. Never invent facts that are not in the emails.",
        "Classify each email as urgent, studies, personal, or noise.",
        "Write the summary, nextStep, suggestedReply, and maxim in the requested language.",
        "Leave suggestedReply empty for noise.",
        "Suggest a calendar event only when a date, exam, appointment, or deadline is clearly present.",
        `Today is ${payload.anchor.todayKey} in timezone ${payload.anchor.timeZone}.`,
        "Resolve relative dates from this real current date: aujourd'hui/today = today, demain/tomorrow = the next calendar day, après-demain = today + 2.",
        "Write every deadline and suggestedEvent.date as YYYY-MM-DD. Never invent a year, and never use a training-data date such as 2024.",
        "If an email says demain or tomorrow, the suggested event date must be tomorrow in the given timezone.",
        "Keep the maxim short and in the spirit of the requested current. Do not invent a word-for-word quotation.",
        `Language: ${payload.lang}`,
        `Current: ${payload.mentorId}`,
        `Name: ${payload.name || ""}`,
        "",
        payload.raw,
      ].join("\n"),
      temperature: 0.2,
      timeout: 8000,
    });
    if (output?.emails?.length) {
      return withIds(output.emails);
    }
  } catch {
    // Fall through to the local heuristic when Gateway is unavailable.
  }
  return null;
}

export async function POST(request: Request) {
  const limited = rateLimit(request, "email-triage", 12, 60_000);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  try {
    const body = await readJsonBody<TriageRequest>(request, MAX_BODY_BYTES);
    if (!body) {
      return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    }
    const raw = (body.raw ?? "").trim().slice(0, 24_000);
    const lang: Lang = body.lang === "en" ? "en" : "fr";
    const mentorId = resolveRequestMentorId(body as Record<string, unknown>);
    const name = (body.name ?? "").slice(0, 80);
    const anchor = makeDateAnchor({
      now: body.now,
      timezone: body.timezone ?? body.timeZone,
    });
    if (!raw) {
      return NextResponse.json({ ok: false, error: "empty" }, { status: 400 });
    }

    const gatewayResults = await runGatewayTriage({ raw, lang, mentorId, name, anchor });
    if (gatewayResults?.length) {
      return NextResponse.json({
        ok: true,
        mode: "gateway",
        mentorId,
        today: anchor.todayKey,
        timezone: anchor.timeZone,
        results: normalizeTriageDates(gatewayResults, raw, anchor),
      });
    }

    return NextResponse.json({
      ok: true,
      mode: "local",
      mentorId,
      today: anchor.todayKey,
      timezone: anchor.timeZone,
      results: localEmailTriage({
        raw,
        lang,
        mentorId,
        name,
        now: anchor.now.toISOString(),
        timezone: anchor.timeZone,
      }),
    });
  } catch {
    return NextResponse.json({ ok: false, error: "triage_failed" }, { status: 500 });
  }
}
