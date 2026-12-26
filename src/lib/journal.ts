export interface SortedJournal {
  tasks: string[];
  ideas: string[];
  reflections: string[];
}

const TASK_CUES =
  /(demain|il faut|je dois|à faire|a faire|réviser|reviser|envoyer|appeler|finir|préparer|preparer|rendre|acheter|todo|need to|have to|review|send|call|finish|buy|tomorrow)/i;
const IDEA_CUES =
  /(idée|idee|et si|peut-être|peut-etre|projet|envie de|what if|maybe|idea|perhaps|\?)/i;
const FEEL_CUES =
  /(je me|je suis|j'ai|fatigue|peur|joie|triste|heureuse|stress|inquiet|grateful|tired|afraid|happy|anxious|feel)/i;

export function sortJournalLines(raw: string): SortedJournal {
  const lines = raw
    .split(/\n+/)
    .map((line) => line.replace(/^[\s>*\-•\d.)]+/, "").trim())
    .filter(Boolean);

  const tasks: string[] = [];
  const ideas: string[] = [];
  const reflections: string[] = [];

  for (const line of lines) {
    if (TASK_CUES.test(line) || /^(finir|faire|lire|écrire|ecrire|réviser|reviser)\b/i.test(line)) {
      tasks.push(line);
    } else if (IDEA_CUES.test(line)) {
      ideas.push(line);
    } else if (FEEL_CUES.test(line) || line.length > 90) {
      reflections.push(line);
    } else if (line.split(" ").length <= 8) {
      tasks.push(line);
    } else {
      ideas.push(line);
    }
  }

  return { tasks, ideas, reflections };
}
