import { createGateway, generateText, Output } from "ai";
import { getVercelOidcToken } from "@vercel/oidc";
import { Client } from "eve/client";
import { NextResponse } from "next/server";
import { emailTriageOutputSchema, type EmailTriageOutput } from "@/lib/email-triage-schema";
import { localEmailTriage } from "@/lib/email-triage";
import type { EmailTriageResult, Lang, MentorId } from "@/lib/types";
import { uid } from "@/lib/dates";

export const runtime = "nodejs";
export const maxDuration = 60;

const TRIAGE_MODEL_ID = "google/gemini-2.5-flash-lite";

interface TriageRequest {
  raw?: string;
  lang?: Lang;
  mentorId?: MentorId;
  name?: string;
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

function eveClient(baseUrl: string): Client {
  return process.env.VERCEL
    ? new Client({
        baseUrl,
        auth: { vercelOidc: { token: async () => await getVercelOidcToken() } },
        redirect: "manual",
      })
    : new Client({ baseUrl, redirect: "manual" });
}

function triagePrompt(payload: Required<TriageRequest>): string {
  return [
    `Language: ${payload.lang}`,
    `Mentor: ${payload.mentorId}`,
    `Name: ${payload.name || ""}`,
    "Triage the following emails. Use parse_mailbox first. Return structured results.",
    "",
    payload.raw,
  ].join("\n");
}

async function runEveTriage(request: Request, payload: Required<TriageRequest>): Promise<EmailTriageResult[] | null> {
  const origin = new URL(request.url).origin;
  const prompt = triagePrompt(payload);

  for (const baseUrl of [`${origin}/eve/email-triage`, origin]) {
    try {
      const client = eveClient(baseUrl);
      const { delivery } = await client.sessions.create({
        message: prompt,
        outputSchema: emailTriageOutputSchema,
      });
      const result = await delivery.result();
      if (result.status === "completed" && result.data?.emails?.length) {
        return withIds(result.data.emails);
      }
    } catch {
      // Try the next mount path, then fall back to Gateway or local triage.
    }
  }
  return null;
}

async function runGatewayTriage(payload: Required<TriageRequest>): Promise<EmailTriageResult[] | null> {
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
        "Write the summary in the requested language. Leave suggestedReply empty for noise.",
        "Suggest a calendar event only when a date, exam, appointment, or deadline is clearly present.",
        "",
        triagePrompt(payload),
      ].join("\n"),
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
  try {
    const body = (await request.json()) as TriageRequest;
    const raw = (body.raw ?? "").trim();
    const lang: Lang = body.lang === "en" ? "en" : "fr";
    const mentorId: MentorId = body.mentorId ?? "schopenhauer";
    const name = body.name ?? "";
    if (!raw) {
      return NextResponse.json({ ok: false, error: "empty" }, { status: 400 });
    }

    const payload = { raw, lang, mentorId, name };

    try {
      const eveResults = await runEveTriage(request, payload);
      if (eveResults?.length) {
        return NextResponse.json({ ok: true, mode: "eve", results: eveResults });
      }
    } catch {
      // Fall through to Gateway, then the local heuristic.
    }

    try {
      const gatewayResults = await runGatewayTriage(payload);
      if (gatewayResults?.length) {
        return NextResponse.json({ ok: true, mode: "eve", results: gatewayResults });
      }
    } catch {
      // Fall through to the local heuristic when Eve or the model is unavailable.
    }

    return NextResponse.json({
      ok: true,
      mode: "local",
      results: localEmailTriage({ raw, lang, mentorId, name }),
    });
  } catch {
    return NextResponse.json({ ok: false, error: "triage_failed" }, { status: 500 });
  }
}
