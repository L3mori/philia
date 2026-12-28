import { emptyChats } from "./agent-actions";
import { todayKey } from "./dates";
import { readStoredDayPlan } from "./day-plan";
import { MENTOR_ORDER, resolveMentorId } from "./mentors";
import { isTonality } from "./tonality";
import type { AppState, ChatMessage, MentorId, ScheduledEmail, Task } from "./types";

export const STORAGE_KEY = "philia-v1";

export const DEFAULT_STATE: AppState = {
  onboarded: false,
  name: "",
  mentorId: "stoic",
  tonality: "doux",
  lang: "fr",
  theme: "system",
  mood: null,
  moodDate: "",
  prioritiesByDate: {},
  tasks: [],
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
  chats: emptyChats(),
  llm: { provider: "", apiKey: "" },
  installHintSeen: false,
  calendarFeedUrl: "",
  calendarLastSync: "",
  scheduledEmails: [],
  dayPlan: null,
  notificationsEnabled: false,
  lastReminderNotice: "",
};

const LEGACY_IDS = ["schopenhauer", "marcus", "seneca", "beauvoir", "camus"] as const;

function migrateTasks(parsed: Partial<AppState>): Task[] {
  if (Array.isArray(parsed.tasks) && parsed.tasks.length > 0) {
    return parsed.tasks
      .filter((task) => task && typeof task.title === "string")
      .map((task) => ({
        id: task.id || `task_${Math.random().toString(36).slice(2, 8)}`,
        title: task.title,
        done: Boolean(task.done),
        priority: task.priority,
        due: task.due,
        revision: Boolean(task.revision),
      }));
  }
  const today = todayKey();
  const priorities = parsed.prioritiesByDate?.[today] ?? [];
  return priorities.map((item) => ({
    id: item.id,
    title: item.text,
    done: item.done,
  }));
}

function migrateScheduled(value: unknown): ScheduledEmail[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is ScheduledEmail => Boolean(item && typeof item === "object" && "id" in item))
    .map((item) => ({
      id: String(item.id),
      to: String(item.to ?? ""),
      from: String(item.from ?? ""),
      subject: String(item.subject ?? ""),
      body: String(item.body ?? ""),
      philosopherId: resolveMentorId(item.philosopherId),
      tonality: isTonality(item.tonality) ? item.tonality : "doux",
      scheduledAt: String(item.scheduledAt ?? ""),
      createdAt: String(item.createdAt ?? ""),
      status:
        item.status === "due" ||
        item.status === "sent" ||
        item.status === "sending" ||
        item.status === "uncertain"
          ? item.status
          : "scheduled",
      sourceEmailId: item.sourceEmailId,
    }));
}

function migrateChats(parsed: Partial<AppState>, mentorId: MentorId): AppState["chats"] {
  const chats = emptyChats();
  const incoming = parsed.chats;
  if (incoming && typeof incoming === "object") {
    for (const id of MENTOR_ORDER) {
      const thread = incoming[id];
      if (Array.isArray(thread)) chats[id] = thread as ChatMessage[];
    }
    for (const legacy of LEGACY_IDS) {
      const thread = (incoming as Record<string, ChatMessage[] | undefined>)[legacy];
      if (!Array.isArray(thread) || thread.length === 0) continue;
      const mapped = resolveMentorId(legacy);
      if (chats[mapped].length === 0) chats[mapped] = thread;
    }
  }
  if (Array.isArray(parsed.chat) && parsed.chat.length > 0 && chats[mentorId].length === 0) {
    chats[mentorId] = parsed.chat;
  }
  return chats;
}

export function loadState(): AppState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_STATE, focus: { ...DEFAULT_STATE.focus, date: todayKey() }, chats: emptyChats() };
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const mentorId = resolveMentorId(parsed.mentorId);
    return {
      ...DEFAULT_STATE,
      ...parsed,
      mentorId,
      tonality: isTonality(parsed.tonality) ? parsed.tonality : "doux",
      llm: { ...DEFAULT_STATE.llm, ...parsed.llm },
      focus: { ...DEFAULT_STATE.focus, ...parsed.focus },
      prioritiesByDate: parsed.prioritiesByDate ?? {},
      tasks: migrateTasks(parsed),
      events: parsed.events ?? [],
      courses: parsed.courses ?? [],
      flashcards: parsed.flashcards ?? [],
      quizScores: parsed.quizScores ?? [],
      journals: parsed.journals ?? [],
      chat: parsed.chat ?? [],
      chats: migrateChats(parsed, mentorId),
      scheduledEmails: migrateScheduled(parsed.scheduledEmails),
      dayPlan: readStoredDayPlan(parsed.dayPlan, todayKey()),
      notificationsEnabled: Boolean(parsed.notificationsEnabled),
      lastReminderNotice: typeof parsed.lastReminderNotice === "string" ? parsed.lastReminderNotice : "",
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
