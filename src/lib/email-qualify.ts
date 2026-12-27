import type { EmailCategory, EmailTriageResult } from "./types";

export type EmailBucket = "attention" | "wait" | "noise";

export function emailBucket(category: EmailCategory): EmailBucket {
  if (category === "noise") return "noise";
  if (category === "personal") return "wait";
  return "attention";
}

export function whyImportant(item: EmailTriageResult, lang: "fr" | "en"): string {
  if (item.nextStep.trim()) return item.nextStep.trim();
  if (item.deadline.trim()) {
    return lang === "fr" ? `Échéance : ${item.deadline}` : `Deadline: ${item.deadline}`;
  }
  if (item.summary.trim()) return item.summary.trim();
  return lang === "fr" ? "Ce message demande une réponse ou une action." : "This message needs a reply or an action.";
}

export function extractEmailAddress(value: string): string {
  const angled = /<([^>]+)>/.exec(value);
  const candidate = (angled?.[1] ?? value).trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate) ? candidate : "";
}

export function replySubject(subject: string): string {
  const clean = subject.trim();
  if (!clean) return "Re:";
  return /^(re|ré)\s*:/i.test(clean) ? clean : `Re: ${clean}`;
}

export function emailBodyText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => !/^(?:From|De|To|À|Cc|Subject|Objet|Date)\s*:/i.test(line.trim()))
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}
