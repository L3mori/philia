import { createGateway, generateText, Output } from "ai";
import { NextResponse } from "next/server";
import { localPhilosopherReply } from "@/lib/email-reply";
import { emailReplyOutputSchema } from "@/lib/email-reply-schema";
import { MENTOR_ORDER, MENTORS, resolveMentorId } from "@/lib/mentors";
import { isTonality, tonalityPrompt } from "@/lib/tonality";
import type { Lang, MentorId, Tonality } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 30;

const REPLY_MODEL_ID = "google/gemini-2.5-flash-lite";

interface ReplyRequest {
  from?: string;
  subject?: string;
  body?: string;
  philosopherId?: string;
  lang?: Lang;
  name?: string;
  tonality?: Tonality;
}

function gatewayApiKey(): string | undefined {
  const apiKey = process.env.AI_GATEWAY_API_KEY?.trim();
  return apiKey ? apiKey : undefined;
}

function isMentorId(value: string | undefined): value is MentorId {
  return Boolean(value && MENTOR_ORDER.includes(value as MentorId));
}

function replyPrompt(options: {
  from: string;
  subject: string;
  body: string;
  philosopherId: MentorId;
  lang: Lang;
  name: string;
  tonality: Tonality;
}): string {
  const mentor = MENTORS[options.philosopherId];
  const who = options.name.trim() || (options.lang === "fr" ? "l'étudiante" : "the student");
  if (options.lang === "fr") {
    return [
      `Tu aides ${who} à répondre à un email réel.`,
      `Rédige la réponse COMME ${who}, à la première personne. N'écris pas au nom du courant ${mentor.name.fr}.`,
      `Infuse seulement la clarté et le ton du courant ${mentor.short.fr} : ${mentor.epithet.fr}.`,
      tonalityPrompt(options.tonality, options.lang),
      "Le texte doit pouvoir être envoyé à un professeur, un collègue ou un ami. Poli, humain, naturel.",
      "Pas de citation inventée, pas de ton robot, pas de signature du philosophe.",
      `Signe avec le prénom ${who}.`,
      "Réponds uniquement avec subject et body.",
      "",
      `From: ${options.from}`,
      `Subject: ${options.subject}`,
      "",
      options.body,
    ].join("\n");
  }
  return [
    `You help ${who} answer a real email.`,
    `Write the reply AS ${who}, in the first person. Do not write as ${mentor.name.en}.`,
    `Only infuse the clarity and tone of the ${mentor.short.en} current: ${mentor.epithet.en}.`,
    tonalityPrompt(options.tonality, options.lang),
    "The text must be sendable to a professor, colleague, or friend. Polite, human, natural.",
    "No invented quotations, no robotic tone, no philosopher signature.",
    `Sign with the first name ${who}.`,
    "Reply only with subject and body.",
    "",
    `From: ${options.from}`,
    `Subject: ${options.subject}`,
    "",
    options.body,
  ].join("\n");
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as ReplyRequest;
    const from = (payload.from ?? "").trim();
    const subject = (payload.subject ?? "").trim();
    const body = (payload.body ?? "").trim();
    const lang: Lang = payload.lang === "en" ? "en" : "fr";
    const philosopherId = isMentorId(payload.philosopherId)
      ? payload.philosopherId
      : resolveMentorId(payload.philosopherId);
    const tonality = isTonality(payload.tonality) ? payload.tonality : "doux";
    const name = payload.name ?? "";
    if (!subject && !body) {
      return NextResponse.json({ ok: false, error: "empty" }, { status: 400 });
    }

    const fallback = localPhilosopherReply({ from, subject, body, philosopherId, lang, name, tonality });
    const apiKey = gatewayApiKey();
    if (apiKey) {
      try {
        const gateway = createGateway({ apiKey });
        const { output } = await generateText({
          model: gateway(REPLY_MODEL_ID),
          output: Output.object({ schema: emailReplyOutputSchema }),
          prompt: replyPrompt({ from, subject, body, philosopherId, lang, name, tonality }),
          temperature: 0.6,
          timeout: 9000,
        });
        if (output?.subject?.trim() && output.body?.trim()) {
          return NextResponse.json({
            ok: true,
            mode: "gateway",
            subject: output.subject.trim(),
            body: output.body.trim(),
          });
        }
      } catch {
        // Fall through to the local philosopher draft.
      }
    }

    return NextResponse.json({
      ok: true,
      mode: "local",
      subject: fallback.subject,
      body: fallback.body,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "reply_failed" }, { status: 500 });
  }
}
