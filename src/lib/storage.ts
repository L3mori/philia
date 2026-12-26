import { todayKey } from "./dates";
import type { AppState, MentorId } from "./types";

export const STORAGE_KEY = "philia-v1";

export const DEFAULT_STATE: AppState = {
  onboarded: false,
  name: "",
  mentorId: "schopenhauer",
  lang: "fr",
  theme: "system",
  mood: null,
  moodDate: "",
  prioritiesByDate: {},
  events: [],
  courses: [],
  flashcards: [],
  quizScores: [],
  focus: {
    date: todayKey(),
    minutesToday: 0,
    streak: 0,
    lastFocusDate: "",
  },
  journals: [],
  chat: [],
  llm: { provider: "", apiKey: "" },
  installHintSeen: false,
  calendarFeedUrl: "",
  calendarLastSync: "",
};

const MENTORS: MentorId[] = [
  "schopenhauer",
  "marcus",
  "seneca",
  "beauvoir",
  "camus",
];

export function loadState(): AppState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, focus: { ...DEFAULT_STATE.focus, date: todayKey() } };
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const mentorId = MENTORS.includes(parsed.mentorId as MentorId)
      ? (parsed.mentorId as MentorId)
      : "schopenhauer";
    return {
      ...DEFAULT_STATE,
      ...parsed,
      mentorId,
      llm: { ...DEFAULT_STATE.llm, ...parsed.llm },
      focus: { ...DEFAULT_STATE.focus, ...parsed.focus },
      prioritiesByDate: parsed.prioritiesByDate ?? {},
      events: parsed.events ?? [],
      courses: parsed.courses ?? [],
      flashcards: parsed.flashcards ?? [],
      quizScores: parsed.quizScores ?? [],
      journals: parsed.journals ?? [],
      chat: parsed.chat ?? [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function saveState(state: AppState): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resolveTheme(theme: AppState["theme"]): "light" | "dark" {
  if (theme === "light" || theme === "dark") return theme;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}
