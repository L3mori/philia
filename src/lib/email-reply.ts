import { MENTORS } from "./mentors";
import { emailBodyText, extractEmailAddress, replySubject } from "./email-qualify";
import type { Lang, MentorId, Tonality } from "./types";

const STYLE: Record<MentorId, { fr: string; en: string }> = {
  existentialist: {
    fr: "claire, libre, tournée vers une suite concrète",
    en: "clear, free, and aimed at a concrete next step",
  },
  absurdist: {
    fr: "chaleureuse, légère, sans dramatiser",
    en: "warm, light, and undramatic",
  },
  stoic: {
    fr: "calme, responsable, posée",
    en: "calm, responsible, and steady",
  },
  nihilist: {
    fr: "sobre, nette, sans emphase inutile",
    en: "spare, clear, and without unnecessary emphasis",
  },
  epicurean: {
    fr: "douce, simple, attentive au ton juste",
    en: "gentle, simple, and careful with tone",
  },
};

const TONE_LINE: Record<Tonality, { fr: string; en: string }> = {
  doux: {
    fr: "Je vous réponds avec attention, et je reste disponible si besoin.",
    en: "I am answering with care, and I remain available if needed.",
  },
  direct: {
    fr: "Voici ma réponse, simplement.",
    en: "Here is my reply, simply.",
  },
  ironique: {
    fr: "Je vous réponds sans cérémonie, mais avec sérieux.",
    en: "I am answering without ceremony, but seriously.",
  },
  poetique: {
    fr: "Je vous réponds avec soin, pour que la suite soit claire et juste.",
    en: "I am answering with care, so the next step stays clear and fair.",
  },
};

function greeting(lang: Lang, from: string): string {
  const display = from.replace(/<[^>]+>/g, "").trim();
  const looksOrg = /universit|service|scolar|registry|weekly|noreply|no-reply|campus/i.test(display);
  const name = display.split(/\s+/)[0] ?? "";
  if (looksOrg || !name) return lang === "fr" ? "Bonjour," : "Hello,";
  if (lang === "fr") return `Bonjour ${name},`;
  return `Hello ${name},`;
}

function closing(lang: Lang, name: string): string {
  const who = name.trim() || "Zélia";
  return lang === "fr" ? `Bien à vous,\n${who}` : `Best regards,\n${who}`;
}

export function localPhilosopherReply(options: {
  from: string;
  subject: string;
  body: string;
  philosopherId: MentorId;
  lang: Lang;
  name: string;
  tonality?: Tonality;
}): { subject: string; body: string } {
  const { from, subject, body, philosopherId, lang, name } = options;
  const tonality = options.tonality ?? "doux";
  const mentor = MENTORS[philosopherId];
  const style = STYLE[philosopherId][lang];
  const topic = subject.trim() || (lang === "fr" ? "votre message" : "your message");
  const excerpt = (emailBodyText(body) || body.replace(/\s+/g, " ").trim()).slice(0, 180);

  if (lang === "fr") {
    const lines = [
      greeting(lang, from),
      "",
      `Merci pour votre message au sujet de « ${topic} ».`,
      excerpt ? `J'ai bien noté : ${excerpt}${excerpt.length >= 180 ? "…" : ""}` : "",
      `Je vous réponds de façon ${style}, dans l'esprit ${mentor.short.fr.toLowerCase()} : j'ai bien lu, et je reviens vers vous avec une suite claire.`,
      TONE_LINE[tonality].fr,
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
    `I am answering in a ${style} way, in a ${mentor.short.en.toLowerCase()} spirit: I have read this, and I will follow up with a clear next step.`,
    TONE_LINE[tonality].en,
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
