import { uid } from "./dates";
import type { Flashcard, Lang } from "./types";

const STOP = new Set([
  "the",
  "and",
  "that",
  "this",
  "with",
  "from",
  "dans",
  "pour",
  "avec",
  "une",
  "des",
  "les",
  "est",
  "sont",
  "que",
  "qui",
  "pas",
  "plus",
  "comme",
  "mais",
  "elle",
  "nous",
  "vous",
  "leur",
]);

function sentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 24);
}

function contentWords(sentence: string): string[] {
  return sentence
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 4 && !STOP.has(word.toLowerCase()));
}

export function extractTakeaways(text: string): string[] {
  const list = sentences(text);
  if (list.length === 0) {
    return text
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 6);
  }
  const scored = list.map((sentence) => ({
    sentence,
    score: contentWords(sentence).length + (sentence.length > 80 ? 1 : 0),
  }));
  scored.sort((a, b) => b.score - a.score);
  const unique: string[] = [];
  for (const item of scored) {
    if (!unique.includes(item.sentence)) unique.push(item.sentence);
    if (unique.length >= 6) break;
  }
  return unique;
}

export function generateFlashcards(
  text: string,
  courseId: string,
  lang: Lang,
): Flashcard[] {
  const cards: Flashcard[] = [];
  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  for (const line of lines) {
    const def = /^(.{3,60}?)\s*[:：—–-]\s+(.{8,})$/.exec(line);
    if (def && !/^[A-ZÉÈÀÂÎÔÛÄËÏÖÜ][\p{L}'’ -]+$/u.test(def[1].trim())) {
      cards.push({
        id: uid("card"),
        courseId,
        front: lang === "fr" ? `Qu'est-ce que ${def[1]} ?` : `What is ${def[1]}?`,
        back: def[2],
        kind: "qa",
      });
    } else if (def) {
      cards.push({
        id: uid("card"),
        courseId,
        front:
          lang === "fr"
            ? `Que retenir de cette note sur ${def[1].trim()} ?`
            : `What should you remember from this note on ${def[1].trim()}?`,
        back: def[2],
        kind: "qa",
      });
    }
  }

  for (const sentence of sentences(text).slice(0, 10)) {
    const words = contentWords(sentence);
    const keyword = [...words].sort((a, b) => b.length - a.length)[0];
    if (keyword) {
      cards.push({
        id: uid("card"),
        courseId,
        front: sentence.replace(new RegExp(keyword, "i"), "______"),
        back: keyword,
        kind: "cloze",
      });
    }

    const isMatch =
      /^(.{3,50}?)\s+(?:est|sont|désigne|correspond à|is|are|means)\s+(.{8,})$/i.exec(
        sentence,
      );
    if (isMatch) {
      cards.push({
        id: uid("card"),
        courseId,
        front:
          lang === "fr"
            ? `Que retenir sur « ${isMatch[1].trim()} » ?`
            : `What should you remember about “${isMatch[1].trim()}”?`,
        back: sentence,
        kind: "qa",
      });
    }
  }

  const seen = new Set<string>();
  return cards.filter((card) => {
    const key = `${card.front}|${card.back}`.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return card.front.length > 4 && card.back.length > 1;
  }).slice(0, 16);
}
