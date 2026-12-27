import { MENTORS } from "./mentors";
import { extractEmailAddress, replySubject } from "./email-qualify";
import type { Lang, MentorId } from "./types";

const STYLE: Record<MentorId, { fr: string; en: string }> = {
  schopenhauer: {
    fr: "clair, sobre, sans détour",
    en: "clear, spare, and direct",
  },
  marcus: {
    fr: "calme, responsable, posé",
    en: "calm, responsible, and steady",
  },
  seneca: {
    fr: "pratique, net, attentif au temps",
    en: "practical, crisp, and mindful of time",
  },
  beauvoir: {
    fr: "lucide, égal, tourné vers l'action",
    en: "clear-sighted, equal, and action-minded",
  },
  camus: {
    fr: "chaleureux, humain, simple",
    en: "warm, human, and simple",
  },
};

function greeting(lang: Lang, from: string): string {
  const name = from.replace(/<[^>]+>/g, "").trim().split(/\s+/)[0] ?? "";
  if (lang === "fr") return name ? `Bonjour ${name},` : "Bonjour,";
  return name ? `Hello ${name},` : "Hello,";
}

function closing(lang: Lang, name: string): string {
  const who = name.trim() || (lang === "fr" ? "Zélia" : "Zélia");
  return lang === "fr" ? `Bien à vous,\n${who}` : `Best regards,\n${who}`;
}

export function localPhilosopherReply(options: {
  from: string;
  subject: string;
  body: string;
  philosopherId: MentorId;
  lang: Lang;
  name: string;
}): { subject: string; body: string } {
  const { from, subject, body, philosopherId, lang, name } = options;
  const mentor = MENTORS[philosopherId];
  const style = STYLE[philosopherId][lang];
  const topic = subject.trim() || (lang === "fr" ? "votre message" : "your message");
  const excerpt = body.replace(/\s+/g, " ").trim().slice(0, 180);

  if (lang === "fr") {
    const lines = [
      greeting(lang, from),
      "",
      `Merci pour votre message au sujet de « ${topic} ».`,
      excerpt ? `J'ai bien noté : ${excerpt}${excerpt.length >= 180 ? "…" : ""}` : "",
      `Je vous réponds de façon ${style}, comme le ferait ${mentor.short.fr} : je confirme que j'ai lu, et je reviens vers vous avec une suite claire.`,
      "",
      closing(lang, name),
    ].filter((line, index, all) => line !== "" || all[index - 1] !== "");
    return { subject: replySubject(subject), body: lines.join("\n") };
  }

  const lines = [
    greeting(lang, from),
    "",
    `Thank you for your message about “${topic}”.`,
    excerpt ? `I noted: ${excerpt}${excerpt.length >= 180 ? "…" : ""}` : "",
    `I am answering in a ${style} way, in the spirit of ${mentor.short.en}: I have read this, and I will follow up with a clear next step.`,
    "",
    closing(lang, name),
  ].filter((line, index, all) => line !== "" || all[index - 1] !== "");
  return { subject: replySubject(subject), body: lines.join("\n") };
}

export function mailtoHref(to: string, subject: string, body: string): string {
  const address = extractEmailAddress(to) || to;
  const params = new URLSearchParams({ subject, body });
  return `mailto:${address}?${params.toString()}`;
}
