import { uid } from "./dates";
import type { Lang, TriageItem, Urgency } from "./types";

const URGENT = [
  "urgent",
  "asap",
  "immédiat",
  "immediat",
  "aujourd'hui",
  "aujourdhui",
  "ce soir",
  "tout de suite",
  "deadline",
  "dernier délai",
  "dernier delai",
  "rappel",
  "overdue",
  "en retard",
];

const IMPORTANT = [
  "important",
  "merci de",
  "please",
  "il faut",
  "n'oublie",
  "noublie",
  "à rendre",
  "a rendre",
  "examen",
  "réunion",
  "reunion",
  "demain",
  "tomorrow",
  "before",
  "avant le",
];

const DATE_PATTERNS = [
  /\b\d{1,2}[\/.\-]\d{1,2}(?:[\/.\-]\d{2,4})?\b/g,
  /\b\d{4}-\d{2}-\d{2}\b/g,
  /\b(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
  /\b(?:aujourd'hui|demain|après-demain|today|tomorrow)\b/gi,
  /\b(?:avant\s+)?\d{1,2}\s*h(?:\d{2})?\b/gi,
  /\b\d{1,2}:\d{2}\b/g,
  /\b\d{1,2}\s+(?:janvier|février|fevrier|mars|avril|mai|juin|juillet|août|aout|septembre|octobre|novembre|décembre|decembre|january|february|march|april|may|june|july|august|september|october|november|december)\b/gi,
];

function detectUrgency(text: string): Urgency {
  const lower = text.toLowerCase();
  if (URGENT.some((word) => lower.includes(word))) return "urgent";
  if (IMPORTANT.some((word) => lower.includes(word))) return "important";
  return "later";
}

function detectDates(text: string): string[] {
  const found = new Set<string>();
  for (const pattern of DATE_PATTERNS) {
    const matches = text.match(pattern);
    if (matches) matches.forEach((m) => found.add(m));
  }
  return [...found];
}

function detectActions(text: string, lang: Lang): string[] {
  const lines = text
    .split(/\n+/)
    .map((line) => line.replace(/^[\s>*\-•\d.)]+/, "").trim())
    .filter((line) => line.length > 8);
  const cues =
    lang === "fr"
      ? /(merci de|il faut|n'oublie|peux-tu|pouvez-vous|à faire|a faire|envoyer|répondre|repondre|réviser|reviser|préparer|preparer|appeler|confirmer)/i
      : /(please|need to|don't forget|can you|to-do|todo|send|reply|review|prepare|call|confirm)/i;

  const actions = lines.filter((line) => cues.test(line) || /(rendre|réviser|reviser|envoyer|confirmer|appeler|préparer|preparer)/i.test(line));
  if (actions.length > 0) return actions.slice(0, 6);
  return lines.slice(0, 3);
}

export function triageText(raw: string, lang: Lang): TriageItem[] {
  const chunks = raw
    .split(/\n+|(?=^De\s*:)|(?=^From\s*:)/im)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 3);

  const source = chunks.length > 0 ? chunks : [raw.trim()];

  return source.slice(0, 12).map((text) => ({
    id: uid("tri"),
    text: text.slice(0, 600),
    urgency: detectUrgency(text),
    dates: detectDates(text),
    actions: detectActions(text, lang),
  }));
}
