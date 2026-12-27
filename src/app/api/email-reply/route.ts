import { createGateway, generateText, Output } from "ai";
import { NextResponse } from "next/server";
import { cleanHumanText, cleanHumanTextOrFallback } from "@/lib/clean-human-text";
import { localPhilosopherReply } from "@/lib/email-reply";
import { emailReplyOutputSchema } from "@/lib/email-reply-schema";
import { MENTORS } from "@/lib/mentors";
import { rateLimit, readJsonBody, tooManyRequests } from "@/lib/rate-limit";
import { resolveRequestMentorId, resolveRequestTonality } from "@/lib/request-ids";
import { tonalityPrompt } from "@/lib/tonality";
import type { Lang, MentorId, Tonality } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 20;

const REPLY_MODEL_ID = "google/gemini-2.5-flash-lite";
const MAX_BODY_BYTES = 40_000;

interface ReplyRequest {
  from?: string;
  subject?: string;
  body?: string;
  philosopherId?: string;
  mentorId?: string;
  currentId?: string;
  lang?: Lang;
  language?: Lang;
  name?: string;
  tonality?: string;
  tone?: string;
}

function gatewayApiKey(): string | undefined {
  const apiKey = process.env.AI_GATEWAY_API_KEY?.trim();
  return apiKey ? apiKey : undefined;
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
      `Courant actif : ${mentor.name.fr}. Tonalité active : ${options.tonality}. La réponse doit rester envoyable, mais le courant et la tonalité doivent s'entendre.`,
      "Le texte doit pouvoir être envoyé à un professeur, un collègue ou un ami. Humain, naturel.",
      "Si le courant est nihiliste ou la tonalité ironique, tu peux être plus sec, sans être impoli.",
      "Pas de citation inventée, pas de ton robot, pas de signature du philosophe.",
      "N'écris jamais de JSON, de noms d'actions internes, ni de syntaxe du type add_task ou draft_email.",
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
    `Active current: ${mentor.name.en}. Active tone: ${options.tonality}. The reply must stay sendable, and both choices must be audible.`,
    "The text must be sendable to a professor, colleague, or friend. Human, natural.",
    "If the current is nihilist or the tone is ironic, you may be drier, without being rude.",
    "No invented quotations, no robotic tone, no philosopher signature.",
    "Never write JSON, internal action names, or syntax such as add_task or draft_email.",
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
  const limited = rateLimit(request, "email-reply", 16, 60_000);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  try {
    const payload = await readJsonBody<ReplyRequest>(request, MAX_BODY_BYTES);
    if (!payload) {
      return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    }
    const from = (payload.from ?? "").trim().slice(0, 300);
    const subject = (payload.subject ?? "").trim().slice(0, 300);
    const body = (payload.body ?? "").trim().slice(0, 8000);
    const lang: Lang = payload.lang === "en" || payload.language === "en" ? "en" : "fr";
    const philosopherId = resolveRequestMentorId(payload as Record<string, unknown>);
    const tonality = resolveRequestTonality(payload as Record<string, unknown>);
    const name = (payload.name ?? "").slice(0, 80);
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
          temperature: 0.7,
          timeout: 9000,
        });
        const subjectText = cleanHumanText(output?.subject ?? "");
        const bodyText = cleanHumanText(output?.body ?? "");
        if (subjectText && bodyText) {
          return NextResponse.json({
            ok: true,
            mode: "gateway",
            philosopherId,
            tonality,
            subject: subjectText,
            body: bodyText,
          });
        }
      } catch {
        // Fall through to the local philosopher draft.
      }
    }

    return NextResponse.json({
      ok: true,
      mode: "local",
      philosopherId,
      tonality,
      subject: cleanHumanTextOrFallback(fallback.subject, fallback.subject),
      body: cleanHumanTextOrFallback(fallback.body, fallback.body),
    });
  } catch {
    return NextResponse.json({ ok: false, error: "reply_failed" }, { status: 500 });
  }
}
