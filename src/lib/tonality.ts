import type { Lang, Tonality } from "./types";

export const TONALITY_ORDER: Tonality[] = ["doux", "direct", "ironique", "poetique"];

export const TONALITY_LABEL: Record<Tonality, Record<Lang, string>> = {
  doux: { fr: "Doux", en: "Gentle" },
  direct: { fr: "Direct", en: "Direct" },
  ironique: { fr: "Ironique", en: "Ironic" },
  poetique: { fr: "Poétique", en: "Poetic" },
};

export function isTonality(value: unknown): value is Tonality {
  return value === "doux" || value === "direct" || value === "ironique" || value === "poetique";
}

export function tonalityPrompt(tonality: Tonality, lang: Lang): string {
  if (lang === "fr") {
    if (tonality === "doux") {
      return "Tonalité Doux : chaleureux, délicat, rassurant. Phrases souples, tutoiement tendre, aucune brusquerie. Tu enveloppes sans mièvrerie.";
    }
    if (tonality === "direct") {
      return "Tonalité Direct : phrases courtes, verbes d'action, zéro détour, zéro consolation longue. Une consigne claire, puis stop.";
    }
    if (tonality === "ironique") {
      return "Tonalité Ironique : humour sec, clin d'œil, légère moquerie de la situation, jamais de la personne. Le ton doit se sentir dès la première phrase.";
    }
    return "Tonalité Poétique : une image légère, un rythme un peu littéraire, tout en restant clair et utile. Pas de vers forcés.";
  }
  if (tonality === "doux") {
    return "Tonality Gentle: warm, kind, comforting, never syrupy. Soft sentences, no brusqueness.";
  }
  if (tonality === "direct") {
    return "Tonality Direct: short sentences, action verbs, no detour, no long consolation. One clear instruction, then stop.";
  }
  if (tonality === "ironique") {
    return "Tonality Ironic: dry humour, a wink, light teasing of the situation, never of the person. The tone must be obvious from the first sentence.";
  }
  return "Tonality Poetic: one light image, a slightly literary rhythm, still clear and useful. No forced verse.";
}

export function applyTonality(reply: string, tonality: Tonality, lang: Lang): string {
  const text = reply.trim();
  if (!text) return text;
  if (tonality === "direct") {
    return text.replace(/\s+/g, " ");
  }
  if (tonality === "ironique") {
    if (lang === "fr" && !/[?!…]/.test(text) && !/allez|bon|tiens|voyons/i.test(text)) {
      return `Bon. ${text}`;
    }
    if (lang === "en" && !/[?!…]/.test(text) && !/well|right|look/i.test(text)) {
      return `Well. ${text}`;
    }
  }
  return text;
}
