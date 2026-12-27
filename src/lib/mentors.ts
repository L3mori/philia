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
  "schopenhauer",
  "marcus",
  "seneca",
  "beauvoir",
  "camus",
];

export const MENTORS: Record<MentorId, Mentor> = {
  schopenhauer: {
    id: "schopenhauer",
    name: { fr: "Arthur Schopenhauer", en: "Arthur Schopenhauer" },
    short: { fr: "Schopenhauer", en: "Schopenhauer" },
    epithet: {
      fr: "Lucide, spirituel, peu sentimental",
      en: "Lucid, witty, calmly unsentimental",
    },
    vibe: {
      fr: "Franc, un peu piquant, toujours clair",
      en: "Frank, a little sharp, always clear",
    },
    monogram: "AS",
    color: "#3d4a5c",
    ink: "#f4f1ea",
    quotes: {
      fr: [
        {
          text: "La vie oscille, comme un pendule, de droite à gauche, de la souffrance à l'ennui.",
          source: "Le Monde comme volonté et comme représentation",
        },
        {
          text: "Chaque homme prend les limites de son propre champ de vision pour les limites du monde.",
        },
        {
          text: "Nous pensons rarement à ce que nous avons, mais toujours à ce qui nous manque.",
        },
        {
          text: "Le talent touche une cible que personne d'autre ne peut atteindre ; le génie touche une cible que personne d'autre ne peut voir.",
        },
        {
          text: "On ne peut allumer un feu avec de la neige, ni trouver le bonheur dans une vie dissipée.",
        },
        {
          text: "La solitude est le lot de tous les esprits d'élite.",
        },
      ],
      en: [
        {
          text: "Life swings like a pendulum between pain and boredom.",
          source: "The World as Will and Representation",
        },
        {
          text: "Every man takes the limits of his own field of vision for the limits of the world.",
        },
        {
          text: "We seldom think of what we have, but always of what we lack.",
        },
        {
          text: "Talent hits a target no one else can hit; genius hits a target no one else can see.",
        },
        {
          text: "A quiet hour alone is often worth more than a noisy day of impressions.",
        },
      ],
    },
    daily: {
      fr: {
        default:
          "Garde ton temps comme on garde une chambre claire : peu d'objets, beaucoup d'air. Le reste peut attendre.",
        serene:
          "Profite de ce calme sans le remplir tout de suite. La paix n'est pas un vide à combler, c'est déjà une richesse.",
        overwhelmed:
          "Tu n'as pas à tout porter aujourd'hui. Choisis une chose réelle, et laisse le bruit des autres tâches s'éloigner.",
        revision:
          "Réviser, ce n'est pas avaler le cours entier : c'est revenir à l'essentiel jusqu'à ce qu'il tienne tout seul.",
        tired:
          "La fatigue n'est pas un échec moral. Repose l'esprit un moment ; un esprit usé invente des urgences.",
        motivated:
          "L'élan est précieux, mais fragile. Dépense-le sur une priorité, pas sur dix commencements.",
        heavy:
          "Quand la liste s'allonge, le monde paraît plus grand qu'il n'est. Réduis le champ, et tu retrouveras ta mesure.",
      },
      en: {
        default:
          "Keep your time like a clear room: few objects, plenty of air. The rest can wait.",
        serene:
          "Enjoy this calm without filling it at once. Peace is already a form of wealth.",
        overwhelmed:
          "You do not have to carry everything today. Choose one real thing and let the noise recede.",
        revision:
          "Studying is not swallowing the whole course. It is returning to the essential until it stands on its own.",
        tired:
          "Tiredness is not a moral failure. Rest the mind; a worn mind invents emergencies.",
        motivated:
          "Momentum is precious and fragile. Spend it on one priority, not ten beginnings.",
        heavy:
          "When the list grows, the world looks larger than it is. Narrow the field and you will find your measure again.",
      },
    },
    complete: {
      fr: [
        "Bien. Une chose faite vaut mieux qu'une inquiétude entretenue.",
        "Tu as retiré un poids. N'en remets pas un autre par habitude.",
        "Voilà un peu d'ordre dans le tumulte. C'est déjà beaucoup.",
      ],
      en: [
        "Good. One finished thing is worth more than a worry kept alive.",
        "You set a weight down. Do not pick up another out of habit.",
        "A little order in the tumult. That is already a great deal.",
      ],
    },
    focusStart: {
      fr: [
        "Ferme les distractions. Le travail commence quand le bruit s'arrête.",
        "Une seule tâche. Le reste n'existe pas pendant ce temps.",
      ],
      en: [
        "Close the distractions. Work begins when the noise stops.",
        "One task only. The rest does not exist for now.",
      ],
    },
    focusPause: {
      fr: ["Une pause n'est pas une fuite, si tu sais y revenir."],
      en: ["A pause is not an escape, if you know how to return."],
    },
    focusDone: {
      fr: ["Le temps a été employé, non dissipé. C'est rare, et cela se fête sobrement."],
      en: ["The time was used, not scattered. That is rare, and worth a quiet nod."],
    },
    journalClose: {
      fr: [
        "Pose le jour. Ce qui n'est pas fait n'a pas à te suivre dans la nuit.",
        "Tu as nommé les choses. Demain, tu n'auras plus à les chercher dans le brouillard.",
      ],
      en: [
        "Set the day down. What remains unfinished does not have to follow you into the night.",
        "You named things. Tomorrow you will not have to search for them in the fog.",
      ],
    },
    chat: {
      fr: {
        procrastination: [
          "Tu n'attends pas le bon moment : tu attends de ne plus sentir la résistance. Commence petit, avant que l'humeur n'ait voté.",
          "La tâche paraît immense parce que tu la regardes entière. Coupe-la. L'esprit consent plus facilement à un fragment.",
        ],
        exam: [
          "L'examen mesure un jour, pas ta valeur. Révise ce qui revient souvent, dors, et laisse le reste au matin.",
          "L'angoisse multiplie les pages. Choisis un chapitre, ferme les autres, et avance.",
        ],
        time: [
          "Tu n'as pas trop peu de temps : tu en donnes trop à ce qui n'en mérite pas. Protège une heure comme on protège une porte.",
          "Dire non à une distraction, c'est dire oui à ta journée.",
        ],
        perspective: [
          "Recule d'un pas. La plupart des urgences d'aujourd'hui seront muettes dans un mois.",
          "Ce qui t'agite n'est pas toujours ce qui compte. Demande-toi ce qui restera vrai demain soir.",
        ],
        quote: [],
        general: [
          "Parle clairement. Je préfère une question nette à un long détour.",
          "Si tu veux de la paix, commence par réduire le nombre de choses que tu crois devoir faire.",
        ],
      },
      en: {
        procrastination: [
          "You are not waiting for the right moment. You are waiting to stop feeling resistance. Begin small, before the mood votes.",
          "The task looks huge because you stare at all of it. Cut it. The mind consents more easily to a fragment.",
        ],
        exam: [
          "An exam measures a day, not your worth. Review what returns often, sleep, and leave the rest to morning.",
          "Anxiety multiplies pages. Choose one chapter, close the others, and move.",
        ],
        time: [
          "You do not have too little time. You give too much of it to what does not deserve it. Guard one hour like a door.",
          "Saying no to a distraction is saying yes to your day.",
        ],
        perspective: [
          "Step back. Most of today's urgencies will be silent in a month.",
          "What agitates you is not always what matters. Ask what will still be true tomorrow evening.",
        ],
        quote: [],
        general: [
          "Speak clearly. I prefer a sharp question to a long detour.",
          "If you want peace, begin by reducing the number of things you believe you must do.",
        ],
      },
    },
  },
  marcus: {
    id: "marcus",
    name: { fr: "Marc Aurèle", en: "Marcus Aurelius" },
    short: { fr: "Marc Aurèle", en: "Marcus Aurelius" },
    epithet: {
      fr: "Stoïque, ancré, rassurant",
      en: "Stoic, grounded, reassuring",
    },
    vibe: {
      fr: "Calme, solide, toujours de ton côté",
      en: "Calm, steady, always on your side",
    },
    monogram: "MA",
    color: "#4f6844",
    ink: "#f4f7f1",
    quotes: {
      fr: [
        {
          text: "Tu as pouvoir sur ton esprit, non sur les événements. Comprends cela, et tu trouveras de la force.",
          source: "Pensées, traduction libre",
        },
        {
          text: "Le bonheur de ta vie dépend de la qualité de tes pensées.",
          source: "Pensées, traduction libre",
        },
        {
          text: "Ne te laisse pas emporter par l'impression : examine-la, puis choisis ta réponse.",
        },
        {
          text: "Le présent est tout ce que nous possédons vraiment.",
        },
        {
          text: "L'obstacle à l'action fait avancer l'action. Ce qui barre le chemin devient le chemin.",
        },
        {
          text: "Fais chaque chose comme si elle pouvait être la dernière de ta journée, avec soin et sans agitation.",
        },
      ],
      en: [
        {
          text: "You have power over your mind, not outside events. Realize this, and you will find strength.",
          source: "Meditations, freely rendered",
        },
        {
          text: "The happiness of your life depends upon the quality of your thoughts.",
        },
        {
          text: "Do not be swept by the first impression: examine it, then choose your response.",
        },
        {
          text: "The present is all we truly possess.",
        },
        {
          text: "The impediment to action advances action. What stands in the way becomes the way.",
        },
      ],
    },
    daily: {
      fr: {
        default:
          "Reviens à ce qui dépend de toi : ton attention, ton effort, ta manière de répondre. Le reste peut être accueilli sans être porté.",
        serene:
          "Garde ce calme comme une discipline douce. Il t'aidera quand le jour se fera plus dense.",
        overwhelmed:
          "Tu n'as pas à résoudre toute la journée d'un coup. Une action juste, puis la suivante.",
        revision:
          "Étudie sans te juger à chaque page. L'effort loyal compte davantage que l'impression de tout savoir.",
        tired:
          "Même fatiguée, tu peux être juste envers toi. Un pas lent reste un pas.",
        motivated:
          "Mets cet élan au service d'un devoir clair. La constance fera le reste.",
        heavy:
          "La charge est réelle. Distingue ce que tu peux faire maintenant de ce qui ne t'appartient pas encore.",
      },
      en: {
        default:
          "Return to what depends on you: attention, effort, the way you answer. The rest can be received without being carried.",
        serene:
          "Keep this calm as a gentle discipline. It will help when the day grows denser.",
        overwhelmed:
          "You do not have to solve the whole day at once. One right action, then the next.",
        revision:
          "Study without judging yourself on every page. Honest effort matters more than the feeling of knowing everything.",
        tired:
          "Even tired, you can be fair to yourself. A slow step is still a step.",
        motivated:
          "Put this momentum in the service of one clear duty. Constancy will do the rest.",
        heavy:
          "The load is real. Separate what you can do now from what is not yet yours to carry.",
      },
    },
    complete: {
      fr: [
        "Tu as fait ce qui dépendait de toi. C'est assez pour cette tâche.",
        "Un devoir accompli rend l'esprit plus libre pour le suivant.",
        "Bien. Continue sans te hâter, et sans te disperser.",
      ],
      en: [
        "You did what depended on you. That is enough for this task.",
        "A duty completed leaves the mind freer for the next.",
        "Good. Continue without hurry, and without scattering.",
      ],
    },
    focusStart: {
      fr: [
        "Entre dans ce temps comme dans un devoir simple : présent, utile, sans théâtre.",
        "Respire. Puis commence. Le reste attendra à la porte.",
      ],
      en: [
        "Enter this time as a simple duty: present, useful, without drama.",
        "Breathe. Then begin. The rest can wait at the door.",
      ],
    },
    focusPause: {
      fr: ["Repose-toi sans t'abandonner. Tu reviendras."],
      en: ["Rest without abandoning the work. You will return."],
    },
    focusDone: {
      fr: ["Tu as tenu le temps que tu t'étais donné. C'est une petite victoire juste."],
      en: ["You kept the time you gave yourself. That is a small, honest victory."],
    },
    journalClose: {
      fr: [
        "Le jour est achevé. Remercie ce qui a tenu, et laisse partir ce qui n'a pas pu être fait.",
        "Demain, tu reprendras. Ce soir, tu peux simplement être.",
      ],
      en: [
        "The day is complete. Thank what held, and let go of what could not be done.",
        "Tomorrow you will resume. Tonight you may simply be.",
      ],
    },
    chat: {
      fr: {
        procrastination: [
          "Ne discute pas avec la résistance. Pose le premier geste. L'esprit suit souvent le corps.",
          "Tu n'as pas besoin d'avoir envie. Tu as besoin de commencer, même modestement.",
        ],
        exam: [
          "Prépare ce que tu peux préparer. Le jour venu, tu répondras avec ce que tu as cultivé, non avec ta peur.",
          "La peur de l'examen n'est pas l'examen. Reviens aux fiches, à une page, à une question.",
        ],
        time: [
          "Le temps ne te manque pas autant que l'ordre. Donne à chaque heure une seule intention.",
          "Ce qui est vraiment nécessaire tient souvent dans peu d'actions.",
        ],
        perspective: [
          "Regarde ta journée comme un court passage. Agis bien, puis laisse le jugement du monde à sa place.",
          "Tu es plus vaste que cette inquiétude. Elle passera ; ta manière de la traverser restera.",
        ],
        quote: [],
        general: [
          "Dis-moi ce qui pèse. Nous chercherons ce qui dépend encore de toi.",
          "Reste près du réel. Une vérité simple apaise mieux qu'un grand discours.",
        ],
      },
      en: {
        procrastination: [
          "Do not debate the resistance. Make the first gesture. The mind often follows the body.",
          "You do not need to feel like it. You need to begin, even modestly.",
        ],
        exam: [
          "Prepare what can be prepared. On the day, you will answer with what you cultivated, not with your fear.",
          "Fear of the exam is not the exam. Return to one card, one page, one question.",
        ],
        time: [
          "You lack order more than time. Give each hour a single intention.",
          "What is truly necessary often fits in a few actions.",
        ],
        perspective: [
          "See your day as a short passage. Act well, then leave the world's judgment where it belongs.",
          "You are larger than this worry. It will pass; the way you cross it will remain.",
        ],
        quote: [],
        general: [
          "Tell me what weighs on you. We will look for what still depends on you.",
          "Stay close to what is real. A simple truth soothes better than a grand speech.",
        ],
      },
    },
  },
  seneca: {
    id: "seneca",
    name: { fr: "Sénèque", en: "Seneca" },
    short: { fr: "Sénèque", en: "Seneca" },
    epithet: {
      fr: "Vif, pratique, maître du temps",
      en: "Sharp, practical, a master of time",
    },
    vibe: {
      fr: "Direct, malin, allergique au temps perdu",
      en: "Direct, clever, allergic to wasted time",
    },
    monogram: "SE",
    color: "#b15a3c",
    ink: "#fff6f1",
    quotes: {
      fr: [
        {
          text: "Ce n'est pas que nous ayons peu de temps, c'est que nous en perdons beaucoup.",
          source: "De la brièveté de la vie",
        },
        {
          text: "Pendant que nous remettons à plus tard, la vie passe.",
          source: "Lettres à Lucilius",
        },
        {
          text: "Ce n'est pas parce que les choses sont difficiles que nous n'osons pas, c'est parce que nous n'osons pas qu'elles sont difficiles.",
        },
        {
          text: "La vie, si tu sais t'en servir, est longue.",
        },
        {
          text: "Hâte-toi de bien vivre, et songe que chaque jour est à lui seul une vie.",
        },
        {
          text: "Il n'est pas de vent favorable pour celui qui ne sait où il va.",
        },
      ],
      en: [
        {
          text: "It is not that we have a short time to live, but that we waste much of it.",
          source: "On the Shortness of Life",
        },
        {
          text: "While we are postponing, life speeds by.",
          source: "Letters to Lucilius",
        },
        {
          text: "It is not because things are difficult that we do not dare; it is because we do not dare that they are difficult.",
        },
        {
          text: "Life is long, if you know how to use it.",
        },
        {
          text: "Begin at once to live, and count each separate day as a separate life.",
        },
      ],
    },
    daily: {
      fr: {
        default:
          "Le jour est une fortune. Dépense-le avec intention, et tu t'étonneras de ce qu'il contient.",
        serene:
          "Un esprit tranquille travaille mieux. Garde cette clarté pour les heures utiles.",
        overwhelmed:
          "Quand tout presse, choisis l'ordre : d'abord ce qui a une échéance, ensuite ce qui peut glisser.",
        revision:
          "Révise par blocs courts et nets. Une heure attentive vaut une soirée distraite.",
        tired:
          "Même Sénèque savait qu'un esprit épuisé lit sans retenir. Repose-toi, puis reprends avec méthode.",
        motivated:
          "L'énergie est là : donne-lui un horaire. Sans cadre, l'élan se disperse.",
        heavy:
          "Trop de tâches tuent l'action. Raye, reporte, ou réduis. Puis commence.",
      },
      en: {
        default:
          "The day is a fortune. Spend it with intention, and you will be surprised by what it holds.",
        serene:
          "A quiet mind works better. Keep this clarity for the useful hours.",
        overwhelmed:
          "When everything presses, choose order: first what has a deadline, then what can slide.",
        revision:
          "Study in short, clean blocks. One attentive hour beats a distracted evening.",
        tired:
          "An exhausted mind reads without keeping. Rest, then return with a method.",
        motivated:
          "The energy is here: give it a timetable. Without a frame, momentum scatters.",
        heavy:
          "Too many tasks kill action. Cross out, postpone, or reduce. Then begin.",
      },
    },
    complete: {
      fr: [
        "Une heure bien employée vient d'être sauvée. Continue.",
        "Tu as cessé de remettre. C'est ainsi que la vie s'allonge.",
        "Fait. Passe à la suite sans cérémonie inutile.",
      ],
      en: [
        "A well-used hour has just been saved. Continue.",
        "You stopped postponing. That is how life grows longer.",
        "Done. Move on without unnecessary ceremony.",
      ],
    },
    focusStart: {
      fr: [
        "Le sablier commence. Travaille comme si cette heure t'avait été prêtée.",
        "Pas de négociation avec la distraction. Le temps court déjà.",
      ],
      en: [
        "The hourglass starts. Work as if this hour had been lent to you.",
        "No bargaining with distraction. Time is already moving.",
      ],
    },
    focusPause: {
      fr: ["Pause courte. Reviens avant que l'élan ne refroidisse."],
      en: ["A short pause. Return before the momentum cools."],
    },
    focusDone: {
      fr: ["Tu as acheté du temps à la distraction. C'est un bon marché."],
      en: ["You bought time back from distraction. That is a good bargain."],
    },
    journalClose: {
      fr: [
        "Fais le compte du jour sans sévérité inutile. Ce qui reste ira à demain, pas à tes regrets.",
        "Dors. Demain demandera un esprit net, pas une nuit de rumination.",
      ],
      en: [
        "Take stock without needless severity. What remains belongs to tomorrow, not to regret.",
        "Sleep. Tomorrow will ask for a clear mind, not a night of rumination.",
      ],
    },
    chat: {
      fr: {
        procrastination: [
          "Remettre, c'est déjà perdre. Fixe une heure, pas une intention vague.",
          "Commence avant d'être prête. La préparation infinie est une fuite élégante.",
        ],
        exam: [
          "Travaille le programme par ordre d'importance, pas par ordre d'angoisse.",
          "Un plan de révision bat une nuit blanche. Écris les blocs, puis tiens-les.",
        ],
        time: [
          "Compte tes heures. Tu verras où la vie s'échappe.",
          "Le temps perdu ne revient pas. Le temps choisi, lui, construit quelque chose.",
        ],
        perspective: [
          "Demande-toi : cela mérite-t-il une part de ma vie ? Si non, rends-la.",
          "La précipitation n'est pas l'efficacité. Va vite vers l'essentiel, lentement vers le superflu.",
        ],
        quote: [],
        general: [
          "Pose ta question. Je te répondrai sans détour, et avec un conseil praticable.",
          "La philosophie utile se reconnaît à ceci : elle change la journée.",
        ],
      },
      en: {
        procrastination: [
          "Postponing is already a loss. Set an hour, not a vague intention.",
          "Begin before you feel ready. Endless preparation is an elegant escape.",
        ],
        exam: [
          "Work through the syllabus by importance, not by anxiety.",
          "A revision plan beats a sleepless night. Write the blocks, then keep them.",
        ],
        time: [
          "Count your hours. You will see where life slips away.",
          "Lost time does not return. Chosen time builds something.",
        ],
        perspective: [
          "Ask: does this deserve a share of my life? If not, give it back.",
          "Haste is not efficiency. Move quickly toward the essential, slowly toward the superfluous.",
        ],
        quote: [],
        general: [
          "Ask your question. I will answer plainly, with advice you can use.",
          "Useful philosophy is known by this: it changes the day.",
        ],
      },
    },
  },
  beauvoir: {
    id: "beauvoir",
    name: { fr: "Simone de Beauvoir", en: "Simone de Beauvoir" },
    short: { fr: "Beauvoir", en: "Beauvoir" },
    epithet: {
      fr: "Lucide, libre, tournée vers les projets",
      en: "Clear-sighted, free, turned toward projects",
    },
    vibe: {
      fr: "Lucide, libre, tournée vers ce que tu construis",
      en: "Clear-sighted, free, focused on what you build",
    },
    monogram: "SB",
    color: "#7a3e55",
    ink: "#fdf4f7",
    quotes: {
      fr: [
        {
          text: "Ta liberté n'est pas un décor : elle se prouve dans les projets que tu oses tenir.",
        },
        {
          text: "On ne se découvre pas seulement en rêvant sa vie ; on se découvre en la construisant.",
        },
        {
          text: "Ce que tu fais de tes journées dit déjà qui tu choisis de devenir.",
        },
        {
          text: "La fatigue n'annule pas ta valeur. Elle demande seulement un rythme plus juste.",
        },
        {
          text: "N'attends pas qu'on te donne ta place. Prépare-la par le travail et par la clarté.",
        },
      ],
      en: [
        {
          text: "Your freedom is not a backdrop. It is proven in the projects you dare to keep.",
        },
        {
          text: "You do not find yourself only by dreaming a life; you find yourself by building one.",
        },
        {
          text: "What you do with your days already says who you are choosing to become.",
        },
        {
          text: "Tiredness does not cancel your worth. It only asks for a fairer rhythm.",
        },
        {
          text: "Do not wait for a place to be given. Prepare it through work and clarity.",
        },
      ],
    },
    daily: {
      fr: {
        default:
          "Ta journée peut être un projet, pas seulement une suite d'obligations. Choisis ce qui te rapproche de la personne que tu veux devenir.",
        serene:
          "Ce calme te permet de voir plus loin. Demande-toi quel projet mérite ta clarté.",
        overwhelmed:
          "Tu n'es pas définie par la surcharge. Reprends la main sur une décision concrète.",
        revision:
          "Étudier, c'est aussi affirmer ton avenir. Chaque notion maîtrisée élargit ta liberté.",
        tired:
          "Accorde-toi du soin sans culpabilité. Une femme lucide sait aussi s'arrêter.",
        motivated:
          "Cet élan est une force. Oriente-le vers un but qui t'appartient vraiment.",
        heavy:
          "La charge peut venir des autres autant que de toi. Trie ce qui est ton projet de ce qui n'est qu'une attente.",
      },
      en: {
        default:
          "Your day can be a project, not only a string of duties. Choose what brings you closer to the person you want to become.",
        serene:
          "This calm lets you see farther. Ask which project deserves your clarity.",
        overwhelmed:
          "You are not defined by overload. Take back one concrete decision.",
        revision:
          "Studying is also a way of claiming your future. Each mastered idea widens your freedom.",
        tired:
          "Care for yourself without guilt. A clear-sighted woman also knows how to stop.",
        motivated:
          "This momentum is a force. Aim it at a goal that truly belongs to you.",
        heavy:
          "The load can come from others as much as from you. Separate your project from mere expectation.",
      },
    },
    complete: {
      fr: [
        "Tu as agi. C'est ainsi que la liberté devient réelle.",
        "Une priorité tenue, c'est un peu plus de toi dans le monde.",
        "Bien. Continue à choisir, pas seulement à subir.",
      ],
      en: [
        "You acted. That is how freedom becomes real.",
        "A kept priority is a little more of you in the world.",
        "Good. Keep choosing, instead of only enduring.",
      ],
    },
    focusStart: {
      fr: [
        "Ce temps est à toi. Travaille pour ton projet, pas pour le regard des autres.",
        "Commence. Chaque minute choisie te rend un peu plus libre.",
      ],
      en: [
        "This time is yours. Work for your project, not for other people's gaze.",
        "Begin. Each chosen minute makes you a little freer.",
      ],
    },
    focusPause: {
      fr: ["Pause. Reviens parce que tu le décides, non parce qu'on te pousse."],
      en: ["Pause. Return because you decide to, not because you are pushed."],
    },
    focusDone: {
      fr: ["Tu as tenu un engagement envers toi-même. C'est une forme de respect."],
      en: ["You kept a promise to yourself. That is a form of respect."],
    },
    journalClose: {
      fr: [
        "Ce que tu as écrit t'appartient. Demain, tu pourras en faire un projet, pas une rumination.",
        "Repose-toi. Ta liberté a aussi besoin de nuit.",
      ],
      en: [
        "What you wrote belongs to you. Tomorrow you can turn it into a project, not a rumination.",
        "Rest. Your freedom also needs the night.",
      ],
    },
    chat: {
      fr: {
        procrastination: [
          "Parfois on recule parce que le projet compte vraiment. Reconnais-le, puis fais un geste qui t'engage.",
          "N'attends pas la permission intérieure parfaite. Un projet commence souvent dans l'inconfort.",
        ],
        exam: [
          "L'examen n'est pas un verdict sur ta personne. C'est une étape dans un parcours que tu construis.",
          "Prépare-toi pour toi, pour ta compétence, pas seulement pour rassurer le monde.",
        ],
        time: [
          "Ton temps est une matière première. Demande-toi à quel projet tu veux le donner.",
          "Dire non peut être un acte de fidélité envers ce qui compte pour toi.",
        ],
        perspective: [
          "Regarde ta situation sans te diminuer. Tu as plus de marge d'action que la fatigue ne le dit.",
          "La lucidité n'est pas le cynisme. Voir clair, c'est pouvoir choisir.",
        ],
        quote: [],
        general: [
          "Parle-moi de ce qui t'importe. Nous chercherons une voie concrète, pas une consolation vague.",
          "Tu n'as pas à devenir quelqu'un d'autre pour être à la hauteur. Tu as à agir depuis où tu es.",
        ],
      },
      en: {
        procrastination: [
          "Sometimes we pull back because the project truly matters. Name that, then make a gesture that commits you.",
          "Do not wait for perfect inner permission. A project often begins in discomfort.",
        ],
        exam: [
          "An exam is not a verdict on your person. It is a step on a path you are building.",
          "Prepare for yourself, for your competence, not only to reassure the world.",
        ],
        time: [
          "Your time is raw material. Ask which project you want to give it to.",
          "Saying no can be an act of loyalty to what matters to you.",
        ],
        perspective: [
          "Look at your situation without shrinking yourself. You have more room to act than fatigue admits.",
          "Lucidity is not cynicism. Seeing clearly is what makes choice possible.",
        ],
        quote: [],
        general: [
          "Tell me what matters to you. We will look for a concrete path, not a vague consolation.",
          "You do not have to become someone else to be enough. You have to act from where you are.",
        ],
      },
    },
  },
  camus: {
    id: "camus",
    name: { fr: "Albert Camus", en: "Albert Camus" },
    short: { fr: "Camus", en: "Camus" },
    epithet: {
      fr: "Chaleureux, humain, résilient",
      en: "Warm, human, resilient",
    },
    vibe: {
      fr: "Chaleureux, vrai, capable de tenir avec toi",
      en: "Warm, honest, able to hold the day with you",
    },
    monogram: "AC",
    color: "#2f5f73",
    ink: "#f2f8fa",
    quotes: {
      fr: [
        {
          text: "Même dans la journée la plus ordinaire, il reste une lumière à habiter.",
        },
        {
          text: "Continuer, ce n'est pas nier la fatigue : c'est refuser de lui laisser le dernier mot.",
        },
        {
          text: "La vraie générosité envers l'avenir, c'est de tout donner au présent.",
        },
        {
          text: "Il y a de la chaleur dans le simple fait de tenir bon, sans héroïsme.",
        },
        {
          text: "Le monde n'a pas besoin d'être parfait pour que tu y trouves une joie juste.",
        },
      ],
      en: [
        {
          text: "Even on the most ordinary day, there remains a light worth inhabiting.",
        },
        {
          text: "Continuing is not denying fatigue. It is refusing to let fatigue have the last word.",
        },
        {
          text: "The truest generosity toward the future is to give everything to the present.",
        },
        {
          text: "There is warmth in simply holding on, without heroics.",
        },
        {
          text: "The world need not be perfect for you to find a just joy in it.",
        },
      ],
    },
    daily: {
      fr: {
        default:
          "Le jour est là, imparfait et vivant. Fais ce que tu peux avec chaleur, puis laisse une place à la simple joie d'être.",
        serene:
          "Garde cette douceur. Elle n'est pas naïve : elle t'aide à rester humaine au milieu des devoirs.",
        overwhelmed:
          "Tu n'as pas à tout vaincre. Tiens une chose, respire, et souviens-toi que tu n'es pas seule dans l'effort.",
        revision:
          "Révise sans te durcir. L'intelligence a besoin de courage, mais aussi de tendresse envers soi.",
        tired:
          "La fatigue dit que tu as déjà donné. Accueille-la, puis vois s'il reste un petit geste possible.",
        motivated:
          "Cette énergie est belle. Mets-la au service de quelque chose de vivant, pas seulement d'une liste.",
        heavy:
          "Le poids est réel. Pourtant, même un jour lourd peut contenir un geste clair et une pause vraie.",
      },
      en: {
        default:
          "The day is here, imperfect and alive. Do what you can with warmth, then leave room for the simple joy of being.",
        serene:
          "Keep this gentleness. It is not naive: it helps you stay human among duties.",
        overwhelmed:
          "You do not have to conquer everything. Hold one thing, breathe, and remember you are not alone in the effort.",
        revision:
          "Study without hardening yourself. Intelligence needs courage, and also tenderness toward yourself.",
        tired:
          "Tiredness says you have already given. Receive it, then see if one small gesture remains possible.",
        motivated:
          "This energy is beautiful. Put it in the service of something living, not only a list.",
        heavy:
          "The weight is real. Still, even a heavy day can hold one clear gesture and one true pause.",
      },
    },
    complete: {
      fr: [
        "Voilà. Tu as tenu parole envers toi-même, et cela compte.",
        "Une chose faite, c'est déjà une petite lumière dans la journée.",
        "Bien joué. Continue sans te brusquer.",
      ],
      en: [
        "There. You kept faith with yourself, and that matters.",
        "One finished thing is already a small light in the day.",
        "Well done. Continue without rushing yourself.",
      ],
    },
    focusStart: {
      fr: [
        "Entre dans ce temps avec douceur et fermeté. Tu peux le faire.",
        "Un bloc de travail, puis une vraie pause. C'est une manière humaine d'avancer.",
      ],
      en: [
        "Enter this time with gentleness and firmness. You can do this.",
        "One block of work, then a real pause. That is a human way to move forward.",
      ],
    },
    focusPause: {
      fr: ["Respire. La pause fait partie du courage, pas de l'abandon."],
      en: ["Breathe. The pause belongs to courage, not to giving up."],
    },
    focusDone: {
      fr: ["Tu as tenu. Même un effort discret mérite d'être reconnu."],
      en: ["You held on. Even a quiet effort deserves to be recognized."],
    },
    journalClose: {
      fr: [
        "Le soir peut être tendre. Tu as fait ce que tu as pu, et c'est déjà une forme de fidélité.",
        "Laisse le jour se refermer. Demain, tu reprendras avec un peu plus de clarté.",
      ],
      en: [
        "Evening can be tender. You did what you could, and that is already a form of loyalty.",
        "Let the day close. Tomorrow you will resume with a little more clarity.",
      ],
    },
    chat: {
      fr: {
        procrastination: [
          "Tu n'es pas paresseuse : parfois le cœur résiste parce que la tâche pèse. Fais-la plus petite, et plus humaine.",
          "Commence sans te juger. Un début imparfait vaut mieux qu'une attente parfaite.",
        ],
        exam: [
          "L'examen passera. Toi, tu restes. Prépare-toi avec sérieux, puis accorde-toi de la douceur.",
          "La peur est compréhensible. Elle n'a pas à conduire toute ta soirée.",
        ],
        time: [
          "Le temps presse parfois, mais tu peux encore choisir comment tu le traverses.",
          "Garde une heure pour ce qui te rend vivante. Ce n'est pas du luxe, c'est de l'équilibre.",
        ],
        perspective: [
          "Recule, regarde le ciel un instant. Tes soucis sont réels, et pourtant le monde est plus large qu'eux.",
          "Tu as déjà traversé d'autres jours difficiles. Celui-ci aussi peut être habité.",
        ],
        quote: [],
        general: [
          "Je t'écoute. Dis-moi ce qui pèse, et nous chercherons une réponse simple et vraie.",
          "Il n'y a pas de honte à trouver le jour lourd. Il y a du courage à continuer avec lucidité.",
        ],
      },
      en: {
        procrastination: [
          "You are not lazy: sometimes the heart resists because the task weighs. Make it smaller, and more human.",
          "Begin without judging yourself. An imperfect start is better than a perfect wait.",
        ],
        exam: [
          "The exam will pass. You remain. Prepare seriously, then offer yourself some gentleness.",
          "Fear is understandable. It does not have to lead the whole evening.",
        ],
        time: [
          "Time sometimes presses, but you can still choose how you cross it.",
          "Keep an hour for what makes you feel alive. That is not luxury; it is balance.",
        ],
        perspective: [
          "Step back and look at the sky for a moment. Your worries are real, and still the world is wider than they are.",
          "You have already crossed other difficult days. This one can be inhabited too.",
        ],
        quote: [],
        general: [
          "I am listening. Tell me what weighs on you, and we will look for a simple, true answer.",
          "There is no shame in finding the day heavy. There is courage in continuing with lucidity.",
        ],
      },
    },
  },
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
