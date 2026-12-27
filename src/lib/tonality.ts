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
      return "Tonalité Doux : chaleureux, délicat, rassurant. Tu enveloppes sans mièvrerie.";
    }
    if (tonality === "direct") {
      return "Tonalité Direct : net, clair, sans détour ni remplissage. Une phrase juste suffit.";
    }
    if (tonality === "ironique") {
      return "Tonalité Ironique : esprit vif, humour sec, jamais cruel. Tu souris, tu ne blesses pas.";
    }
    return "Tonalité Poétique : images légères, rythme doux, touche littéraire discrète. Reste compréhensible.";
  }
  if (tonality === "doux") {
    return "Tonality Gentle: warm, kind, comforting, never syrupy.";
  }
  if (tonality === "direct") {
    return "Tonality Direct: crisp, clear, no fluff. One true sentence is enough.";
  }
  if (tonality === "ironique") {
    return "Tonality Ironic: witty, dry humour, never cruel. Smile, do not wound.";
  }
  return "Tonality Poetic: light images, gentle rhythm, a discreet literary touch. Stay easy to understand.";
}

export function applyTonality(reply: string, tonality: Tonality, lang: Lang): string {
  const text = reply.trim();
  if (!text) return text;
  if (tonality === "direct") {
    return text.replace(/\s+/g, " ");
  }
  if (tonality === "doux") {
    if (lang === "fr" && !/douceur|tranquil|avec toi/i.test(text)) {
      return `${text} On peut y aller en douceur.`;
    }
    if (lang === "en" && !/gently|softly|with you/i.test(text)) {
      return `${text} We can take this gently.`;
    }
    return text;
  }
  if (tonality === "ironique") {
    if (lang === "fr") return `${text} Le chaos peut attendre une minute, lui.`;
    return `${text} Chaos can wait a minute.`;
  }
  if (lang === "fr") return `${text} Même une journée ordinaire peut garder un peu de lumière.`;
  return `${text} Even an ordinary day can keep a little light.`;
}
