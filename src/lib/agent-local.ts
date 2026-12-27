import { todayKey } from "./dates";
import { detectTopic, MENTORS, pickLine } from "./mentors";
import type {
  AgentAction,
  AgentClientContext,
  CalendarEvent,
  Lang,
  MentorId,
  Task,
} from "./types";


function lastUserText(messages: Array<{ role: string; text: string }>): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i]?.role === "user") return messages[i].text;
  }
  return "";
}

function extractTaskTitle(text: string): string {
  return text
    .replace(/^(ajoute(r)?|add|crée|creer|create)\s+(une\s+)?(tâche|tache|task|todo)\s*[:\-]?\s*/i, "")
    .replace(/^(peux-tu|peux tu|can you|please)\s+/i, "")
    .trim();
}

function matchOpenTask(tasks: Task[], text: string): Task | undefined {
  const lower = text.toLowerCase();
  return tasks.find((task) => !task.done && lower.includes(task.title.toLowerCase()));
}

function planBlocks(
  lang: Lang,
  events: CalendarEvent[],
  tasks: Task[],
): Array<{ time: string; label: string; note?: string }> {
  const today = todayKey();
  const todayEvents = events
    .filter((event) => event.date === today)
    .sort((a, b) => a.time.localeCompare(b.time));
  const openTasks = tasks.filter((task) => !task.done).slice(0, 3);
  const blocks: Array<{ time: string; label: string; note?: string }> = [];

  if (todayEvents.length === 0 && openTasks.length === 0) {
    return lang === "fr"
      ? [
          { time: "09:00", label: "Une priorité claire", note: "Choisis une seule chose réelle." },
          { time: "14:00", label: "Temps calme", note: "Laisse de l'air dans l'après-midi." },
          { time: "19:00", label: "Fermer la journée", note: "Pose ce qui peut attendre demain." },
        ]
      : [
          { time: "09:00", label: "One clear priority", note: "Choose one real thing." },
          { time: "14:00", label: "Quiet time", note: "Leave some air in the afternoon." },
          { time: "19:00", label: "Close the day", note: "Set down what can wait until tomorrow." },
        ];
  }

  for (const event of todayEvents.slice(0, 4)) {
    blocks.push({
      time: event.time || "—",
      label: event.title,
      note: event.notes || undefined,
    });
  }
  for (const task of openTasks) {
    blocks.push({
      time: lang === "fr" ? "Libre" : "Open",
      label: task.title,
      note: lang === "fr" ? "À glisser dans un créneau calme." : "Fit this into a quiet slot.",
    });
  }
  return blocks.slice(0, 6);
}

export function localAgentReply(options: {
  mentorId: MentorId;
  lang: Lang;
  messages: Array<{ role: string; text: string }>;
  context: AgentClientContext;
}): { reply: string; actions: AgentAction[] } {
  const { mentorId, lang, messages, context } = options;
  const text = lastUserText(messages).trim();
  const lower = text.toLowerCase();
  const mentor = MENTORS[mentorId];
  const actions: AgentAction[] = [];

  const wantsPlan = /planif|plan my|journée productive|journee productive|productive day|afternoon|après-midi|apres-midi|organise/.test(lower);
  const wantsRevision = /révision|revision|réviser|reviser|exam|partiel|découpe|decoupe|break my revision|étapes|etapes/.test(lower);
  const wantsStart = /conseil sage|me lancer|help me start|wise advice|par où commencer|par ou commencer|commenc|cinq minutes|5 minutes|five minutes/.test(lower);
  const wantsMail = /email|e-mail|mail|gmail|urgent|courriel/.test(lower);
  const wantsAdd = /ajoute|add a task|add task|nouvelle tâche|nouvelle tache|crée une tâche/.test(lower);
  const wantsComplete = /termin(e|er)|complete|coche|done|fini/.test(lower);
  const wantsDelete = /supprim|delete|enlève|enleve|retire/.test(lower);
  const wantsCalendar = /agenda|calendar|calendrier|aujourd'hui|today/.test(lower);

  if (wantsAdd) {
    const title = extractTaskTitle(text) || (lang === "fr" ? "Nouvelle tâche" : "New task");
    actions.push({ type: "add_task", title, priority: "medium" });
    return {
      reply:
        lang === "fr"
          ? `C'est noté. J'ajoute « ${title} » à tes tâches.`
          : `Noted. I am adding “${title}” to your tasks.`,
      actions,
    };
  }

  if (wantsComplete) {
    const match = matchOpenTask(context.tasks, text) ?? context.tasks.find((task) => !task.done);
    if (match) {
      actions.push({ type: "complete_task", id: match.id, titleMatch: match.title });
      return {
        reply:
          lang === "fr"
            ? `Voilà. « ${match.title} » peut être cochée.`
            : `There. “${match.title}” can be checked off.`,
        actions,
      };
    }
  }

  if (wantsDelete) {
    const match = matchOpenTask(context.tasks, text) ?? context.tasks.find((task) => !task.done);
    if (match) {
      actions.push({ type: "delete_task", id: match.id, titleMatch: match.title });
      return {
        reply:
          lang === "fr"
            ? `D'accord. Je retire « ${match.title} ».`
            : `Alright. I am removing “${match.title}”.`,
        actions,
      };
    }
  }

  if (wantsRevision) {
    const first =
      context.tasks.find((task) => !task.done && task.revision)?.title ||
      context.tasks.find((task) => !task.done)?.title ||
      (lang === "fr" ? "Réviser 15 minutes sans notes" : "Revise for 15 minutes without notes");
    const revisionTitle = /^(révision|revision)\b/i.test(first)
      ? first
      : lang === "fr"
        ? `Révision · ${first}`
        : `Revision · ${first}`;
    const alreadyHasRevision = context.tasks.some((task) => {
      if (task.done) return false;
      const title = task.title.toLowerCase();
      return (
        title === revisionTitle.toLowerCase() ||
        title === first.toLowerCase() ||
        revisionTitle.toLowerCase().includes(title) ||
        Boolean(task.revision)
      );
    });
    if (!alreadyHasRevision) {
      actions.push({
        type: "add_task",
        title: revisionTitle,
        priority: "high",
      });
    }
    return {
      reply:
        lang === "fr"
          ? alreadyHasRevision
            ? `On découpe sans se noyer. D'abord 10 minutes pour relire, puis 15 minutes de rappel actif sans notes, puis tu notes 3 points flous. La première étape est déjà dans tes tâches.`
            : `On découpe sans se noyer. D'abord 10 minutes pour relire, puis 15 minutes de rappel actif sans notes, puis tu notes 3 points flous. J'ajoute la première étape à tes tâches.`
          : alreadyHasRevision
            ? `Let's split this without drowning. First 10 minutes of rereading, then 15 minutes of active recall with no notes, then write down 3 fuzzy points. The first step is already in your tasks.`
            : `Let's split this without drowning. First 10 minutes of rereading, then 15 minutes of active recall with no notes, then write down 3 fuzzy points. I am adding the first step to your tasks.`,
      actions,
    };
  }

  if (wantsStart) {
    const next = context.tasks.find((task) => !task.done);
    const startLines: Record<MentorId, { fr: string; en: string }> = {
      existentialist: {
        fr: next
          ? `Tu peux encore choisir. Ouvre « ${next.title} » et commence, même modestement.`
          : "Choisis une action qui t'appartient, puis commence 10 minutes.",
        en: next
          ? `You can still choose. Open “${next.title}” and begin, even modestly.`
          : "Choose one action that belongs to you, then start for 10 minutes.",
      },
      absurdist: {
        fr: next
          ? `Le jour peut être absurde. Souris un peu, puis tiens 10 minutes sur « ${next.title} ».`
          : "Le chaos peut attendre. Une petite chose, 10 minutes, et c'est déjà un geste.",
        en: next
          ? `The day can be absurd. Smile a little, then stay 10 minutes with “${next.title}”.`
          : "Chaos can wait. One small thing, 10 minutes, and that is already a gesture.",
      },
      stoic: {
        fr: next
          ? `Reviens à ce qui dépend de toi. Ouvre « ${next.title} » et pose le premier geste.`
          : "Une action juste, puis la suivante. Commence 10 minutes, sans théâtre.",
        en: next
          ? `Return to what depends on you. Open “${next.title}” and make the first gesture.`
          : "One right action, then the next. Start for 10 minutes, without drama.",
      },
      nihilist: {
        fr: next
          ? `Rien n'est si grave. Ouvre « ${next.title} » 10 minutes. Le ciel ne tombera pas.`
          : "Pas de spectacle. Une chose réelle, 10 minutes, et tu avances tranquille.",
        en: next
          ? `Nothing is that serious. Open “${next.title}” for 10 minutes. The sky will not fall.`
          : "No performance. One real thing, 10 minutes, and you move quietly.",
      },
      epicurean: {
        fr: next
          ? `Rends le début aimable. 10 minutes sur « ${next.title} », puis une vraie petite pause.`
          : "Choisis peu, commence doucement, puis savoure d'avoir commencé.",
        en: next
          ? `Make the start kinder. 10 minutes on “${next.title}”, then a real small pause.`
          : "Choose little, begin gently, then savour having started.",
      },
    };
    return {
      reply: startLines[mentorId][lang],
      actions,
    };
  }

  if (wantsPlan) {
    const blocks = planBlocks(lang, context.events, context.tasks);
    actions.push({
      type: "daily_plan",
      title: lang === "fr" ? "Plan du jour" : "Today's plan",
      blocks,
    });
    return {
      reply:
        lang === "fr"
          ? `${mentor.short.fr} ici. Voici un plan simple et tenable, à partir de ce que j'ai sous la main. On avance une case à la fois, avec de l'air entre les blocs.`
          : `${mentor.short.en} here. Here is a simple, sustainable plan from what I can see. One block at a time, with air between them.`,
      actions,
    };
  }

  if (wantsMail) {
    return {
      reply:
        lang === "fr"
          ? "Je n'ai pas ta boîte sous les yeux hors ligne. Ouvre l'onglet Emails, charge tes messages, et je t'aide à répondre sans te disperser."
          : "I cannot see your inbox offline. Open the Emails tab, load your messages, and I will help you answer without scattering.",
      actions,
    };
  }

  if (wantsCalendar) {
    const today = todayKey();
    const todayEvents = context.events.filter((event) => event.date === today);
    if (todayEvents.length === 0) {
      return {
        reply:
          lang === "fr"
            ? "Je ne vois rien de prévu aujourd'hui dans l'agenda local. Si Google est connecté sur l'app Vercel, je pourrai lire le vrai calendrier."
            : "I see nothing scheduled today in the local calendar. If Google is connected on the Vercel app, I can read the real calendar.",
        actions,
      };
    }
    const list = todayEvents
      .map((event) => `${event.time ? `${event.time} · ` : ""}${event.title}`)
      .join(" · ");
    return {
      reply:
        lang === "fr"
          ? `Aujourd'hui, je vois : ${list}. On peut en faire un plan si tu veux.`
          : `Today I see: ${list}. We can turn that into a plan if you want.`,
      actions,
    };
  }

  const topic = /trop|débord|deborde|overwhelm|too much|trop de choses/.test(lower)
    ? "perspective"
    : detectTopic(text || (lang === "fr" ? "bonjour" : "hello"));
  const lines = MENTORS[mentorId].chat[lang][topic === "quote" ? "general" : topic];
  return {
    reply: pickLine(lines, text.length + mentorId.length),
    actions,
  };
}
