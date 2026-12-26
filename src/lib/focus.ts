import type { Lang } from "./types";

export function breakIntoMicroSteps(task: string, lang: Lang): [string, string, string] {
  const clean = task.trim();
  const lower = clean.toLowerCase();

  if (lang === "fr") {
    if (/exam|partiel|révis|revis|contrôle|controle/.test(lower)) {
      return [
        "Ouvre le cours et liste 5 notions à revoir.",
        "Révise une seule notion pendant 15 minutes, sans téléphone.",
        "Fais-toi 3 questions et réponds-y à voix haute.",
      ];
    }
    if (/dissert|essai|rédac|redac|mémoire|memoire|exposé|expose/.test(lower)) {
      return [
        "Écris le titre et trois idées principales, même maladroites.",
        "Rédige seulement l'introduction ou le premier paragraphe.",
        "Relis et souligne une phrase à améliorer demain.",
      ];
    }
    if (/mail|email|message|répond|repond/.test(lower)) {
      return [
        "Ouvre le message et note en une ligne ce qu'on te demande.",
        "Écris un brouillon de trois phrases, sans l'envoyer.",
        "Relis, ajuste le ton, puis envoie.",
      ];
    }
    return [
      `Prépare le strict nécessaire pour : ${clean}.`,
      "Fais uniquement la première action visible, même 5 minutes.",
      "Enchaîne un petit bloc de travail, puis note où tu t'es arrêtée.",
    ];
  }

  if (/exam|revis|test|quiz/.test(lower)) {
    return [
      "Open the course and list 5 ideas to review.",
      "Study one idea for 15 minutes, phone away.",
      "Ask yourself 3 questions and answer them out loud.",
    ];
  }
  if (/essay|draft|paper|thesis|present/.test(lower)) {
    return [
      "Write the title and three rough ideas.",
      "Draft only the introduction or first paragraph.",
      "Reread and mark one sentence to improve tomorrow.",
    ];
  }
  if (/mail|email|message|reply/.test(lower)) {
    return [
      "Open the message and note the ask in one line.",
      "Write a three-sentence draft without sending it.",
      "Reread, soften or clarify, then send.",
    ];
  }
  return [
    `Gather only what you need for: ${clean}.`,
    "Do the first visible action, even for 5 minutes.",
    "Work one short block, then note where you stopped.",
  ];
}
