import { createGateway, generateText, Output } from "ai";
import { NextResponse } from "next/server";
import { sanitizeActions } from "@/lib/agent-actions";
import { localAgentReply } from "@/lib/agent-local";
import { formatClientContext, philosopherSystemPrompt, resolveReplyLang } from "@/lib/agent-prompts";
import { agentOutputSchema } from "@/lib/agent-schema";
import { applySessionCookie } from "@/lib/google-oauth";
import { formatGoogleEmails, formatGoogleEvents, loadLiveGoogleSnapshot } from "@/lib/google-live";
import type {
  AgentClientContext,
  AgentRequestMessage,
  CalendarEvent,
  Lang,
  MentorId,
  Task,
  Tonality,
} from "@/lib/types";
import { applyTonality, isTonality } from "@/lib/tonality";
import { MENTOR_ORDER, resolveMentorId } from "@/lib/mentors";

export const runtime = "nodejs";
export const maxDuration = 30;

const AGENT_MODEL_ID = "google/gemini-2.5-flash-lite";
interface AgentRequest {
  philosopherId?: string;
  messages?: AgentRequestMessage[];
  language?: Lang;
  clientContext?: Partial<AgentClientContext>;
  tonality?: Tonality;
}

function gatewayApiKey(): string | undefined {
  const apiKey = process.env.AI_GATEWAY_API_KEY?.trim();
  return apiKey ? apiKey : undefined;
}

function isMentorId(value: string | undefined): value is MentorId {
  return Boolean(value && MENTOR_ORDER.includes(value as MentorId));
}

function asTasks(value: unknown): Task[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Task => Boolean(item && typeof item === "object" && "title" in item))
    .slice(0, 40)
    .map((item) => ({
      id: String(item.id ?? ""),
      title: String(item.title ?? ""),
      done: Boolean(item.done),
      priority: item.priority,
      due: item.due,
      revision: Boolean(item.revision),
    }));
}

function asEvents(value: unknown): CalendarEvent[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is CalendarEvent => Boolean(item && typeof item === "object" && "title" in item))
    .slice(0, 40)
    .map((item) => ({
      id: String(item.id ?? ""),
      title: String(item.title ?? ""),
      date: String(item.date ?? ""),
      time: String(item.time ?? ""),
      notes: String(item.notes ?? ""),
      kind: item.kind === "exam" || item.kind === "deadline" ? item.kind : "event",
    }));
}

function asMessages(value: unknown): AgentRequestMessage[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is AgentRequestMessage => Boolean(item && typeof item === "object" && "text" in item))
    .slice(-16)
    .map((item) => ({
      role: item.role === "mentor" ? ("mentor" as const) : ("user" as const),
      text: String(item.text ?? "").slice(0, 4000),
    }))
    .filter((item) => item.text.trim());
}

function emptyContext(): AgentClientContext {
  return {
    name: "",
    tasks: [],
    events: [],
    now: new Date().toISOString(),
    timezone: "Europe/Paris",
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as AgentRequest;
    const philosopherId = isMentorId(body.philosopherId)
      ? body.philosopherId
      : resolveMentorId(body.philosopherId);
    const tonality = isTonality(body.tonality) ? body.tonality : "doux";
    const messages = asMessages(body.messages);
    const lastUser = [...messages].reverse().find((message) => message.role === "user")?.text ?? "";
    if (!lastUser) {
      return NextResponse.json({ ok: false, error: "empty" }, { status: 400 });
    }

    const language = resolveReplyLang(body.language === "en" ? "en" : "fr", lastUser);
    const clientContext: AgentClientContext = {
      ...emptyContext(),
      ...body.clientContext,
      name: body.clientContext?.name ?? "",
      tasks: asTasks(body.clientContext?.tasks),
      events: asEvents(body.clientContext?.events),
      now: body.clientContext?.now || new Date().toISOString(),
      timezone: body.clientContext?.timezone || "Europe/Paris",
    };

    const google = await loadLiveGoogleSnapshot();
    const contextBlock = formatClientContext({
      lang: language,
      context: {
        ...clientContext,
        events: google.connected
          ? [...google.events, ...clientContext.events.filter((event) => !event.id.startsWith("gcal:"))]
          : clientContext.events,
      },
      googleEvents: google.connected ? formatGoogleEvents(google.events, language) : undefined,
      googleEmails: google.connected ? formatGoogleEmails(google.emails, language) : undefined,
    });

    const fallback = () =>
      localAgentReply({
        mentorId: philosopherId,
        lang: language,
        messages,
        context: {
          ...clientContext,
          events: google.connected ? google.events : clientContext.events,
        },
      });

    const apiKey = gatewayApiKey();
    if (apiKey) {
      try {
        const gateway = createGateway({ apiKey });
        const { output } = await generateText({
          model: gateway(AGENT_MODEL_ID),
          output: Output.object({ schema: agentOutputSchema }),
          system: philosopherSystemPrompt({
            mentorId: philosopherId,
            lang: language,
            name: clientContext.name ?? "",
            googleConnected: google.connected,
            googleEmail: google.email,
            contextBlock,
            tonality,
          }),
          messages: messages.map((message) => ({
            role: message.role === "mentor" ? ("assistant" as const) : ("user" as const),
            content: message.text,
          })),
          temperature: 0.7,
          timeout: 9000,
        });

        if (output?.reply?.trim()) {
          const response = NextResponse.json({
            ok: true,
            mode: "gateway",
            reply: output.reply.trim(),
            actions: sanitizeActions(output.actions),
          });
          if (google.refreshed && google.session) {
            applySessionCookie(response, request, google.session);
          }
          return response;
        }
      } catch {
        // Fall through to the in-character local reply.
      }
    }

    const local = fallback();
    const response = NextResponse.json({
      ok: true,
      mode: "local",
      reply: applyTonality(local.reply, tonality, language),
      actions: sanitizeActions(local.actions),
    });
    if (google.refreshed && google.session) {
      applySessionCookie(response, request, google.session);
    }
    return response;
  } catch {
    return NextResponse.json({ ok: false, error: "agent_failed" }, { status: 500 });
  }
}
