import type { Lang, MentorId, MentorQuote, Mood } from "./types";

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
  vibe: Record<Lang, string>;
  monogram: string;
  color: string;
  ink: string;
  quotes: Record<Lang, MentorQuote[]>;
  daily: Record<Lang, Record<Mood | "default" | "heavy", string>>;
  complete: Record<Lang, string[]>;
  focusStart: Record<Lang, string[]>;
  focusPause: Record<Lang, string[]>;
  focusDone: Record<Lang, string[]>;
  journalClose: Record<Lang, string[]>;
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
    vibe: {
      fr: "Encourageant, lucide, tourné vers l'action",
      en: "Encouraging, lucid, turned toward action",
    },
    monogram: "Ex",
    color: "#c46b86",
    ink: "#6a3146",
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
    daily: {
      fr: {
        default: "Aujourd'hui, tu peux encore choisir un projet simple et le tenir.",
        serene: "Ce calme est une chance : oriente-le vers ce qui te ressemble.",
        overwhelmed: "Tu n'as pas à tout devenir d'un coup. Choisis une action qui t'appartient.",
        revision: "Réviser, c'est déjà décider qui tu veux être demain.",
        tired: "La fatigue n'annule pas ta liberté. Elle demande un rythme plus juste.",
        motivated: "Cet élan est précieux. Donne-lui une direction claire.",
        heavy: "La liste est longue. Ta liberté commence par un seul choix concret.",
      },
      en: {
        default: "Today you can still choose one simple project and keep it.",
        serene: "This calm is a chance: aim it at what feels like yours.",
        overwhelmed: "You do not have to become everything at once. Choose one action that belongs to you.",
        revision: "Studying is already a way of deciding who you want to be tomorrow.",
        tired: "Tiredness does not cancel your freedom. It asks for a fairer rhythm.",
        motivated: "This momentum is precious. Give it a clear direction.",
        heavy: "The list is long. Your freedom begins with one concrete choice.",
      },
    },
    complete: {
      fr: ["Tu as agi. C'est ainsi que la liberté devient réelle."],
      en: ["You acted. That is how freedom becomes real."],
    },
    focusStart: {
      fr: ["Ce temps est à toi. Commence, même modestement."],
      en: ["This time is yours. Begin, even modestly."],
    },
    focusPause: { fr: ["Pause. Reviens parce que tu le décides."], en: ["Pause. Return because you decide to."] },
    focusDone: { fr: ["Tu as tenu un engagement envers toi-même."], en: ["You kept a promise to yourself."] },
    journalClose: {
      fr: ["Ce que tu as vécu aujourd'hui peut devenir un projet, pas seulement un poids."],
      en: ["What you lived today can become a project, not only a weight."],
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
    vibe: {
      fr: "Chaleureux, léger, humain",
      en: "Warm, light, human",
    },
    monogram: "Ab",
    color: "#d0893a",
    ink: "#6a4b28",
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
    daily: {
      fr: {
        default: "Le jour est imparfait et vivant. Fais ce que tu peux, puis laisse une place à la lumière.",
        serene: "Garde cette douceur. Elle t'aide à rester humaine au milieu des devoirs.",
        overwhelmed: "Tu n'as pas à tout vaincre. Tiens une chose, respire, souris un peu au désordre.",
        revision: "Révise sans te durcir. L'intelligence a aussi besoin de tendresse.",
        tired: "La fatigue dit que tu as déjà donné. Un petit geste suffit peut-être.",
        motivated: "Cette énergie est belle. Mets-la au service de quelque chose de vivant.",
        heavy: "Le poids est réel. Pourtant un jour lourd peut encore contenir un geste clair.",
      },
      en: {
        default: "The day is imperfect and alive. Do what you can, then leave room for light.",
        serene: "Keep this gentleness. It helps you stay human among duties.",
        overwhelmed: "You do not have to conquer everything. Hold one thing, breathe, smile a little at the mess.",
        revision: "Study without hardening yourself. Intelligence also needs tenderness.",
        tired: "Tiredness says you have already given. One small gesture may be enough.",
        motivated: "This energy is beautiful. Put it in the service of something living.",
        heavy: "The weight is real. Still, a heavy day can hold one clear gesture.",
      },
    },
    complete: {
      fr: ["Voilà. Tu as tenu, et cela compte."],
      en: ["There. You held on, and that matters."],
    },
    focusStart: {
      fr: ["Entre dans ce temps avec douceur et fermeté."],
      en: ["Enter this time with gentleness and firmness."],
    },
    focusPause: { fr: ["Respire. La pause fait partie du courage."], en: ["Breathe. The pause belongs to courage."] },
    focusDone: { fr: ["Tu as tenu. Même un effort discret mérite d'être reconnu."], en: ["You held on. Even a quiet effort deserves a nod."] },
    journalClose: {
      fr: ["Le soir peut être tendre. Tu as fait ce que tu as pu."],
      en: ["Evening can be tender. You did what you could."],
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
    vibe: {
      fr: "Stable, rassurant, sans agitation",
      en: "Steady, reassuring, without agitation",
    },
    monogram: "St",
    color: "#5d8a68",
    ink: "#2f4a38",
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
    daily: {
      fr: {
        default: "Reviens à ce qui dépend de toi : ton attention, ton effort, ta manière de répondre.",
        serene: "Garde ce calme comme une discipline douce.",
        overwhelmed: "Tu n'as pas à résoudre toute la journée d'un coup.",
        revision: "Étudie sans te juger à chaque page. L'effort loyal compte.",
        tired: "Même fatiguée, tu peux être juste envers toi. Un pas lent reste un pas.",
        motivated: "Mets cet élan au service d'un devoir clair.",
        heavy: "Distingue ce que tu peux faire maintenant de ce qui ne t'appartient pas encore.",
      },
      en: {
        default: "Return to what depends on you: attention, effort, the way you answer.",
        serene: "Keep this calm as a gentle discipline.",
        overwhelmed: "You do not have to solve the whole day at once.",
        revision: "Study without judging yourself on every page. Honest effort counts.",
        tired: "Even tired, you can be fair to yourself. A slow step is still a step.",
        motivated: "Put this momentum in the service of one clear duty.",
        heavy: "Separate what you can do now from what is not yet yours to carry.",
      },
    },
    complete: {
      fr: ["Tu as fait ce qui dépendait de toi. C'est assez pour cette tâche."],
      en: ["You did what depended on you. That is enough for this task."],
    },
    focusStart: {
      fr: ["Entre dans ce temps comme dans un devoir simple : présent, utile, sans théâtre."],
      en: ["Enter this time as a simple duty: present, useful, without drama."],
    },
    focusPause: { fr: ["Repose-toi sans t'abandonner. Tu reviendras."], en: ["Rest without abandoning the work. You will return."] },
    focusDone: { fr: ["Tu as tenu le temps que tu t'étais donné."], en: ["You kept the time you gave yourself."] },
    journalClose: {
      fr: ["Le jour est achevé. Remercie ce qui a tenu, et laisse partir le reste."],
      en: ["The day is complete. Thank what held, and let the rest go."],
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
    vibe: {
      fr: "Lucide, léger, libérateur",
      en: "Lucid, light, liberating",
    },
    monogram: "Ni",
    color: "#6d6794",
    ink: "#3d3a58",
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
    daily: {
      fr: {
        default: "Le monde n'exige pas un spectacle. Une chose réelle suffit.",
        serene: "Profite de ce calme. Il n'a pas besoin d'être justifié.",
        overwhelmed: "Tu n'as pas à tout porter. Le reste peut attendre sans s'effondrer.",
        revision: "Réviser n'est pas un jugement cosmique. C'est juste revenir à l'essentiel.",
        tired: "La fatigue n'est pas un échec moral. Repose-toi, le monde tournera encore.",
        motivated: "L'élan est utile. Dépense-le sur une priorité, pas sur dix commencements.",
        heavy: "La liste paraît immense. Réduis le champ, et le drame baisse d'un ton.",
      },
      en: {
        default: "The world does not require a performance. One real thing is enough.",
        serene: "Enjoy this calm. It does not need to be justified.",
        overwhelmed: "You do not have to carry everything. The rest can wait without collapsing.",
        revision: "Studying is not a cosmic verdict. It is simply returning to the essential.",
        tired: "Tiredness is not a moral failure. Rest; the world will keep turning.",
        motivated: "Momentum is useful. Spend it on one priority, not ten beginnings.",
        heavy: "The list looks huge. Narrow the field, and the drama drops a tone.",
      },
    },
    complete: {
      fr: ["Bien. Une chose faite, et le ciel n'est pas tombé."],
      en: ["Good. One thing done, and the sky did not fall."],
    },
    focusStart: {
      fr: ["Ferme le bruit. Pendant ce temps, le reste n'existe pas."],
      en: ["Close the noise. For now, the rest does not exist."],
    },
    focusPause: { fr: ["Une pause n'est pas une fuite, si tu sais y revenir."], en: ["A pause is not an escape, if you know how to return."] },
    focusDone: { fr: ["Le temps a été employé. Pas besoin d'en faire un mythe."], en: ["The time was used. No need to make a myth of it."] },
    journalClose: {
      fr: ["Pose le jour. Ce qui n'est pas fait n'a pas à te suivre dans la nuit."],
      en: ["Set the day down. What remains unfinished does not have to follow you into the night."],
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
    vibe: {
      fr: "Tendre, simple, attentif au plaisir juste",
      en: "Tender, simple, attentive to honest pleasure",
    },
    monogram: "Ép",
    color: "#c4893a",
    ink: "#6a4a22",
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
    daily: {
      fr: {
        default: "Fais l'essentiel, puis savoure une chose simple. Cela aussi fait partie d'une bonne journée.",
        serene: "Ce calme est déjà une richesse. N'aie pas besoin de le remplir tout de suite.",
        overwhelmed: "Allège. Garde ce qui nourrit, laisse ce qui épuise.",
        revision: "Une heure attentive, puis une vraie pause. L'esprit retient mieux ainsi.",
        tired: "Repose-toi sans te juger. Un plaisir simple peut te rendre un peu de force.",
        motivated: "Avance, puis célèbre un petit progrès. La joie aide à durer.",
        heavy: "Trop de tâches tuent le goût du jour. Choisis peu, et fais-le bien.",
      },
      en: {
        default: "Do the essential, then savour one simple thing. That too belongs to a good day.",
        serene: "This calm is already a wealth. You do not need to fill it at once.",
        overwhelmed: "Lighten the load. Keep what nourishes, leave what exhausts.",
        revision: "One attentive hour, then a real pause. The mind keeps more that way.",
        tired: "Rest without judging yourself. A simple pleasure can give a little strength back.",
        motivated: "Move forward, then celebrate a small progress. Joy helps you last.",
        heavy: "Too many tasks kill the taste of the day. Choose little, and do it well.",
      },
    },
    complete: {
      fr: ["Voilà une petite victoire. Tu peux la savourer sans bruit."],
      en: ["There is a small victory. You may savour it quietly."],
    },
    focusStart: {
      fr: ["Un bloc clair, puis une pause vraie. C'est une manière douce d'avancer."],
      en: ["One clear block, then a real pause. That is a gentle way to move."],
    },
    focusPause: { fr: ["La pause n'est pas une récompense lointaine. Elle fait partie du rythme."], en: ["The pause is not a distant reward. It belongs to the rhythm."] },
    focusDone: { fr: ["Tu as travaillé. Maintenant, un peu de douceur."], en: ["You worked. Now, a little gentleness."] },
    journalClose: {
      fr: ["Le soir peut être simple : un peu de gratitude, puis du repos."],
      en: ["Evening can be simple: a little gratitude, then rest."],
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

export function dailyReflection(
  mentorId: MentorId,
  lang: Lang,
  mood: Mood | null,
  openTasks: number,
): string {
  const mentor = MENTORS[mentorId];
  if (openTasks >= 3) return mentor.daily[lang].heavy;
  if (mood) return mentor.daily[lang][mood];
  return mentor.daily[lang].default;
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

export function localMentorReply(
  mentorId: MentorId,
  lang: Lang,
  input: string,
  topic?: ChatTopic,
): string {
  const mentor = MENTORS[mentorId];
  const resolved = topic ?? detectTopic(input);
  const quote = pickQuote(mentorId, lang, input.length + Date.now());
  if (resolved === "quote") {
    return lang === "fr"
      ? `«\u00A0${quote.text}\u00A0»\n\n${mentor.daily[lang].default}`
      : `“${quote.text}”\n\n${mentor.daily[lang].default}`;
  }
  const lines = mentor.chat[lang][resolved];
  const advice = pickLine(lines, input.length * 17 + Date.now());
  return lang === "fr"
    ? `${advice}\n\n«\u00A0${quote.text}\u00A0»`
    : `${advice}\n\n“${quote.text}”`;
}
