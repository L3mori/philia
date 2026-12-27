import { resolveMentorId } from "./mentors";
import { isTonality } from "./tonality";
import type { MentorId, Tonality } from "./types";

const CURRENT_ALIASES: Record<string, MentorId> = {
  existentialist: "existentialist",
  existentialiste: "existentialist",
  absurdist: "absurdist",
  absurdiste: "absurdist",
  stoic: "stoic",
  stoicien: "stoic",
  nihilist: "nihilist",
  nihiliste: "nihilist",
  epicurean: "epicurean",
  epicurien: "epicurean",
};

const TONE_ALIASES: Record<string, Tonality> = {
  doux: "doux",
  gentle: "doux",
  soft: "doux",
  direct: "direct",
  ironique: "ironique",
  ironic: "ironique",
  poetique: "poetique",
  poetic: "poetique",
};

function fold(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

function firstString(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value;
  }
  return undefined;
}

export function resolveRequestMentorId(body: Record<string, unknown> | null | undefined): MentorId {
  const raw = firstString(
    body?.philosopherId,
    body?.mentorId,
    body?.currentId,
    body?.current,
    body?.philosopher,
  );
  if (!raw) return "stoic";
  return CURRENT_ALIASES[fold(raw)] ?? resolveMentorId(raw);
}

export function resolveRequestTonality(body: Record<string, unknown> | null | undefined): Tonality {
  const raw = firstString(body?.tonality, body?.tone, body?.tonalite, body?.tonalité);
  if (!raw) return "doux";
  if (isTonality(raw)) return raw;
  return TONE_ALIASES[fold(raw)] ?? "doux";
}
