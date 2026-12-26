import { getVercelOidcToken } from "@vercel/oidc";
import { Client } from "eve/client";
import { NextResponse } from "next/server";
import { emailTriageOutputSchema, type EmailTriageOutput } from "@/lib/email-triage-schema";
import { localEmailTriage } from "@/lib/email-triage";
import type { EmailTriageResult, Lang, MentorId } from "@/lib/types";
import { uid } from "@/lib/dates";

export const runtime = "nodejs";
export const maxDuration = 60;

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

function eveClient(baseUrl: string): Client {
  return process.env.VERCEL
    ? new Client({
        baseUrl,
        auth: { vercelOidc: { token: async () => await getVercelOidcToken() } },
        redirect: "manual",
      })
    : new Client({ baseUrl, redirect: "manual" });
}

async function runEveTriage(request: Request, payload: Required<TriageRequest>): Promise<EmailTriageResult[] | null> {
  const origin = new URL(request.url).origin;
  const prompt = [
    `Language: ${payload.lang}`,
    `Mentor: ${payload.mentorId}`,
    `Name: ${payload.name || ""}`,
    "Triage the following emails. Use parse_mailbox first. Return structured results.",
    "",
    payload.raw,
  ].join("\n");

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
      // Try the next mount path, then fall back to local triage.
    }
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

    try {
      const eveResults = await runEveTriage(request, { raw, lang, mentorId, name });
      if (eveResults?.length) {
        return NextResponse.json({ ok: true, mode: "eve", results: eveResults });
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
