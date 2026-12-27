import type { Lang, MentorId, MentorQuote } from "./types";

export type ChatTopic =
  | "procrastination"
  | "exam"
  | "time"
  | "perspective"
  | "quote"
  | "general";

export interface Mentor {
  id: MentorId;
  name: Record<Lang, string>;
  short: Record<Lang, string>;
  epithet: Record<Lang, string>;
  quotes: Record<Lang, MentorQuote[]>;
  chat: Record<Lang, Record<ChatTopic, string[]>>;
}

export const MENTOR_ORDER: MentorId[] = [
  "existentialist",
  "absurdist",
  "stoic",
  "nihilist",
  "epicurean",
];

export const LEGACY_MENTOR_MAP: Record<string, MentorId> = {
  schopenhauer: "nihilist",
  marcus: "stoic",
  seneca: "stoic",
  beauvoir: "existentialist",
  camus: "absurdist",
  existentialiste: "existentialist",
  absurdiste: "absurdist",
  stoicien: "stoic",
  stoïcien: "stoic",
  nihiliste: "nihilist",
  epicurien: "epicurean",
  épicurien: "epicurean",
};

export function resolveMentorId(value: unknown): MentorId {
  if (typeof value === "string" && MENTOR_ORDER.includes(value as MentorId)) {
    return value as MentorId;
  }
  if (typeof value === "string") {
    const folded = value
      .trim()
      .toLowerCase()
      .normalize("NFD")
      .replace(/\p{M}/gu, "");
    if (MENTOR_ORDER.includes(folded as MentorId)) return folded as MentorId;
    if (LEGACY_MENTOR_MAP[value] || LEGACY_MENTOR_MAP[folded]) {
      return LEGACY_MENTOR_MAP[value] ?? LEGACY_MENTOR_MAP[folded];
    }
  }
  return "stoic";
}

function current(options: Mentor): Mentor {
  return options;
}

export const MENTORS: Record<MentorId, Mentor> = {
  existentialist: current({
    id: "existentialist",
    name: { fr: "Existentialiste", en: "Existentialist" },
    short: { fr: "Existentialiste", en: "Existentialist" },
    epithet: {
      fr: "Liberté, choix, un sens que tu construis",
      en: "Freedom, choice, a meaning you build",
    },
    quotes: {
      fr: [
        { text: "Tu n'es pas seulement ce qui t'arrive : tu es aussi ce que tu choisis d'en faire." },
        { text: "Un petit geste libre vaut mieux qu'une grande attente." },
      ],
      en: [
        { text: "You are not only what happens to you. You are also what you choose to make of it." },
        { text: "A small free gesture is worth more than a long wait." },
      ],
    },
    chat: {
      fr: {
        procrastination: ["Tu n'attends pas le courage parfait. Tu peux choisir le premier geste maintenant."],
        exam: ["L'examen n'est pas un verdict sur toi. C'est une étape dans un parcours que tu construis."],
        time: ["Ton temps est une matière. Demande-toi à quel projet tu veux le donner."],
        perspective: ["Tu as plus de marge d'action que la fatigue ne le dit."],
        quote: [],
        general: ["Dis-moi ce qui compte. Nous chercherons une voie concrète, pas une consolation vague."],
      },
      en: {
        procrastination: ["You are not waiting for perfect courage. You can choose the first gesture now."],
        exam: ["The exam is not a verdict on you. It is a step on a path you are building."],
        time: ["Your time is material. Ask which project you want to give it to."],
        perspective: ["You have more room to act than fatigue admits."],
        quote: [],
        general: ["Tell me what matters. We will look for a concrete path, not a vague consolation."],
      },
    },
  }),
  absurdist: current({
    id: "absurdist",
    name: { fr: "Absurdiste", en: "Absurdist" },
    short: { fr: "Absurdiste", en: "Absurdist" },
    epithet: {
      fr: "Lucide, sourire au chaos, sans panique",
      en: "Lucid, smiling at chaos, without panic",
    },
    quotes: {
      fr: [
        { text: "Le monde n'a pas besoin d'être parfait pour que tu y trouves une joie juste." },
        { text: "Continuer, ce n'est pas nier le chaos : c'est refuser de lui laisser le dernier mot." },
      ],
      en: [
        { text: "The world need not be perfect for you to find a just joy in it." },
        { text: "Continuing is not denying chaos. It is refusing to let it have the last word." },
      ],
    },
    chat: {
      fr: {
        procrastination: ["Tu n'es pas paresseuse. Parfois le cœur résiste parce que la tâche pèse. Rends-la plus petite."],
        exam: ["L'examen passera. Toi, tu restes. Prépare-toi, puis accorde-toi de la douceur."],
        time: ["Le temps presse parfois, mais tu peux encore choisir comment tu le traverses."],
        perspective: ["Tes soucis sont réels, et pourtant le monde est plus large qu'eux."],
        quote: [],
        general: ["Je t'écoute. On cherchera une réponse simple, vraie, et un peu légère."],
      },
      en: {
        procrastination: ["You are not lazy. Sometimes the heart resists because the task weighs. Make it smaller."],
        exam: ["The exam will pass. You remain. Prepare, then offer yourself some gentleness."],
        time: ["Time sometimes presses, but you can still choose how you cross it."],
        perspective: ["Your worries are real, and still the world is wider than they are."],
        quote: [],
        general: ["I am listening. We will look for a simple, true, slightly lighter answer."],
      },
    },
  }),
  stoic: current({
    id: "stoic",
    name: { fr: "Stoïcien", en: "Stoic" },
    short: { fr: "Stoïcien", en: "Stoic" },
    epithet: {
      fr: "Calme, ancré, centré sur ce que tu contrôles",
      en: "Calm, grounded, focused on what you control",
    },
    quotes: {
      fr: [
        { text: "Tu as pouvoir sur ton attention, non sur tous les événements." },
        { text: "Une action juste, puis la suivante." },
      ],
      en: [
        { text: "You have power over your attention, not over every event." },
        { text: "One right action, then the next." },
      ],
    },
    chat: {
      fr: {
        procrastination: ["Ne discute pas avec la résistance. Pose le premier geste."],
        exam: ["Prépare ce que tu peux préparer. Le jour venu, tu répondras avec ce que tu as cultivé."],
        time: ["Le temps ne te manque pas autant que l'ordre. Donne à chaque heure une seule intention."],
        perspective: ["Agis bien, puis laisse le jugement du monde à sa place."],
        quote: [],
        general: ["Dis-moi ce qui pèse. Nous chercherons ce qui dépend encore de toi."],
      },
      en: {
        procrastination: ["Do not debate the resistance. Make the first gesture."],
        exam: ["Prepare what can be prepared. On the day, you will answer with what you cultivated."],
        time: ["You lack order more than time. Give each hour a single intention."],
        perspective: ["Act well, then leave the world's judgment where it belongs."],
        quote: [],
        general: ["Tell me what weighs on you. We will look for what still depends on you."],
      },
    },
  }),
  nihilist: current({
    id: "nihilist",
    name: { fr: "Nihiliste", en: "Nihilist" },
    short: { fr: "Nihiliste", en: "Nihilist" },
    epithet: {
      fr: "Humour sec, zéro drama, rien n'est si grave",
      en: "Dry humour, zero drama, nothing is that serious",
    },
    quotes: {
      fr: [
        { text: "Rien n'est si grave. Avance tranquille." },
        { text: "La plupart des urgences d'aujourd'hui seront muettes dans un mois." },
      ],
      en: [
        { text: "Nothing is that serious. Move quietly." },
        { text: "Most of today's urgencies will be silent in a month." },
      ],
    },
    chat: {
      fr: {
        procrastination: ["Tu n'attends pas le bon moment. Tu attends de ne plus sentir la résistance. Commence petit."],
        exam: ["L'examen mesure un jour, pas ta valeur."],
        time: ["Tu n'as pas trop peu de temps : tu en donnes trop à ce qui n'en mérite pas."],
        perspective: ["Recule d'un pas. Presque rien n'est aussi grave qu'il y paraît."],
        quote: [],
        general: ["Parle clairement. Je préfère une question nette à un long détour."],
      },
      en: {
        procrastination: ["You are not waiting for the right moment. You are waiting to stop feeling resistance. Begin small."],
        exam: ["An exam measures a day, not your worth."],
        time: ["You do not have too little time. You give too much of it to what does not deserve it."],
        perspective: ["Step back. Almost nothing is as serious as it looks."],
        quote: [],
        general: ["Speak clearly. I prefer a sharp question to a long detour."],
      },
    },
  }),
  epicurean: current({
    id: "epicurean",
    name: { fr: "Épicurien", en: "Epicurean" },
    short: { fr: "Épicurien", en: "Epicurean" },
    epithet: {
      fr: "Doux, équilibré, les petites joies sans culpabilité",
      en: "Gentle, balanced, small joys without guilt",
    },
    quotes: {
      fr: [
        { text: "Une petite victoire bien goûtée vaut mieux qu'une journée trop pleine." },
        { text: "Le repos n'est pas une faute. C'est une manière de rester capable." },
      ],
      en: [
        { text: "A small victory, well tasted, is worth more than an overfull day." },
        { text: "Rest is not a fault. It is a way of remaining able." },
      ],
    },
    chat: {
      fr: {
        procrastination: ["Rends la tâche plus aimable. Un début petit, puis une pause méritée."],
        exam: ["Prépare-toi sans te priver de tout. Un esprit reposé retient mieux."],
        time: ["Garde une heure pour ce qui te fait du bien. Ce n'est pas du luxe."],
        perspective: ["Cherche ce qui allège vraiment, pas ce qui ajoute du bruit."],
        quote: [],
        general: ["Dis-moi ce qui pèse. Nous chercherons un rythme plus doux et plus tenable."],
      },
      en: {
        procrastination: ["Make the task kinder. A small start, then a deserved pause."],
        exam: ["Prepare without depriving yourself of everything. A rested mind keeps more."],
        time: ["Keep an hour for what does you good. That is not luxury."],
        perspective: ["Look for what truly lightens, not what adds noise."],
        quote: [],
        general: ["Tell me what weighs on you. We will look for a softer, more sustainable rhythm."],
      },
    },
  }),
};

export function pickQuote(mentorId: MentorId, lang: Lang, seed = Date.now()): MentorQuote {
  const quotes = MENTORS[mentorId].quotes[lang];
  return quotes[Math.abs(seed) % quotes.length] ?? quotes[0];
}

export function pickLine(lines: string[], seed = Date.now()): string {
  if (lines.length === 0) return "";
  return lines[Math.abs(seed) % lines.length] ?? lines[0];
}

export function detectTopic(input: string): ChatTopic {
  const text = input.toLowerCase();
  if (/procrast|remett|plus tard|later|demain je|can't start|n'arrive pas/.test(text)) {
    return "procrastination";
  }
  if (/exam|partiel|stress|angoiss|révis|revis|contrôle|controle|test/.test(text)) {
    return "exam";
  }
  if (/temps|time|pressé|presse|deadline|horaire|retard/.test(text)) {
    return "time";
  }
  if (/recul|perspect|sens|perdu|lost|overwhelm|débord/.test(text)) {
    return "perspective";
  }
  if (/citation|quote|hasard|random/.test(text)) {
    return "quote";
  }
  return "general";
}

