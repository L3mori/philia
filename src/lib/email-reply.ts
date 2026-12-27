import { MENTORS } from "./mentors";
import { emailBodyText, extractEmailAddress, replySubject } from "./email-qualify";
import type { Lang, MentorId, Tonality } from "./types";

const STYLE: Record<MentorId, { fr: string; en: string }> = {
  existentialist: {
    fr: "Je choisis une suite claire, et je m'y tiens.",
    en: "I am choosing a clear next step, and I will keep to it.",
  },
  absurdist: {
    fr: "Le planning n'est jamais parfait, mais on peut quand même avancer simplement.",
    en: "The schedule is never perfect, and we can still move simply.",
  },
  stoic: {
    fr: "Je reviens à ce que je peux faire, concrètement.",
    en: "I am coming back to what I can actually do.",
  },
  nihilist: {
    fr: "Pas besoin d'en faire trop. Voici l'essentiel.",
    en: "No need to overdo it. Here is the essential.",
  },
  epicurean: {
    fr: "Je réponds simplement, pour que la suite reste légère et tenable.",
    en: "I am answering simply, so the next step stays light and sustainable.",
  },
};

const TONE_LINE: Record<Tonality, { fr: string; en: string }> = {
  doux: {
    fr: "Merci encore, et n'hésitez pas si quelque chose n'est pas clair.",
    en: "Thank you again, and do tell me if anything is unclear.",
  },
  direct: {
    fr: "Dites-moi si cela vous convient.",
    en: "Let me know if that works.",
  },
  ironique: {
    fr: "Promis, je ne transformerai pas cela en roman.",
    en: "I promise not to turn this into a novel.",
  },
  poetique: {
    fr: "Que la suite soit simple, et un peu plus claire que ce matin.",
    en: "May the next step be simple, and a little clearer than this morning.",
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
  const who = name.trim() || "Camille";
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
  const topic = subject.trim() || (lang === "fr" ? "votre message" : "your message");
  const excerpt = (emailBodyText(body) || body.replace(/\s+/g, " ").trim()).slice(0, 180);

  if (lang === "fr") {
    const lines = [
      greeting(lang, from),
      "",
      `Merci pour votre message au sujet de « ${topic} ».`,
      excerpt ? "J'ai bien lu votre message." : "",
      STYLE[philosopherId].fr,
      TONE_LINE[tonality].fr,
      mentor.id === "nihilist" ? "Le reste peut attendre." : "",
      "",
      closing(lang, name),
    ].filter((line, index, all) => line !== "" || all[index - 1] !== "");
    return { subject: replySubject(subject), body: lines.join("\n") };
  }

  const lines = [
    greeting(lang, from),
    "",
    `Thank you for your message about “${topic}”.`,
    excerpt ? "I have read your message." : "",
    STYLE[philosopherId].en,
    TONE_LINE[tonality].en,
    mentor.id === "nihilist" ? "The rest can wait." : "",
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
