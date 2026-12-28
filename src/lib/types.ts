export type Lang = "fr" | "en";
export type ThemePref = "light" | "dark" | "system";
export type MentorId =
  | "existentialist"
  | "absurdist"
  | "stoic"
  | "nihilist"
  | "epicurean";
export type Tonality = "doux" | "direct" | "ironique" | "poetique";
export type Mood = "serene" | "overwhelmed" | "revision" | "tired" | "motivated";
export type TabId = "today" | "messages" | "emails" | "agenda";
export type Urgency = "urgent" | "important" | "later";
export type LlmProvider = "gemini" | "groq";
export type TaskPriority = "high" | "medium" | "low";
export type AgentMode = "gateway" | "local";

export interface Priority {
  id: string;
  text: string;
  done: boolean;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  time: string;
  notes: string;
  kind: "event" | "exam" | "deadline";
}

export interface DayPlanBlock {
  id: string;
  start: string;
  end: string;
  title: string;
  taskId?: string;
  kind: "task" | "event";
}

export interface DayPlan {
  date: string;
  generatedAt: string;
  source: "local" | "gateway";
  accepted: boolean;
  blocks: DayPlanBlock[];
  unscheduled: string[];
}

export interface Course {
  id: string;
  name: string;
  examDate: string;
  notes: string;
}

export interface Flashcard {
  id: string;
  courseId: string;
  front: string;
  back: string;
  kind: "qa" | "cloze";
}

export interface QuizScore {
  id: string;
  courseId: string;
  score: number;
  total: number;
  at: string;
}

export interface JournalRecord {
  id: string;
  date: string;
  raw: string;
  tasks: string[];
  ideas: string[];
  reflections: string[];
}

export interface Task {
  id: string;
  title: string;
  done: boolean;
  priority?: TaskPriority;
  due?: string;
  revision?: boolean;
}

export type AgentAction =
  | { type: "add_task"; title: string; priority?: TaskPriority; due?: string }
  | { type: "complete_task"; id?: string; titleMatch?: string }
  | { type: "delete_task"; id?: string; titleMatch?: string }
  | { type: "draft_email"; to?: string; subject: string; body: string }
  | {
      type: "daily_plan";
      title: string;
      blocks: Array<{ time: string; label: string; note?: string }>;
    };

export interface ChatMessage {
  id: string;
  role: "user" | "mentor";
  text: string;
  at: string;
  mentorId?: MentorId;
  actions?: AgentAction[];
}

export interface AgentClientContext {
  name?: string;
  tasks: Task[];
  events: CalendarEvent[];
  now: string;
  timezone: string;
}

export interface AgentRequestMessage {
  role: "user" | "mentor";
  text: string;
}

export interface FocusStats {
  date: string;
  minutesToday: number;
  streak: number;
  lastFocusDate: string;
}

export interface LlmSettings {
  provider: LlmProvider | "";
  apiKey: string;
}

export type EmailCategory = "urgent" | "studies" | "personal" | "noise";
export type TriageMode = "gateway" | "local";

export interface SuggestedCalendarEvent {
  title: string;
  date: string;
  time: string;
  notes: string;
  kind: CalendarEvent["kind"];
}

export interface EmailTriageResult {
  id: string;
  from: string;
  subject: string;
  category: EmailCategory;
  summary: string;
  deadline: string;
  nextStep: string;
  suggestedReply: string;
  suggestedEvent: SuggestedCalendarEvent | null;
  maxim: string;
}

export type ScheduledEmailStatus = "scheduled" | "due" | "sending" | "uncertain" | "sent";

export interface ScheduledEmail {
  id: string;
  to: string;
  from: string;
  subject: string;
  body: string;
  philosopherId: MentorId;
  tonality?: Tonality;
  scheduledAt: string;
  createdAt: string;
  status: ScheduledEmailStatus;
  sourceEmailId?: string;
}

export interface AppState {
  onboarded: boolean;
  name: string;
  mentorId: MentorId;
  tonality: Tonality;
  lang: Lang;
  theme: ThemePref;
  mood: Mood | null;
  moodDate: string;
  prioritiesByDate: Record<string, Priority[]>;
  tasks: Task[];
  events: CalendarEvent[];
  courses: Course[];
  flashcards: Flashcard[];
  quizScores: QuizScore[];
  focus: FocusStats;
  journals: JournalRecord[];
  chat: ChatMessage[];
  chats: Record<MentorId, ChatMessage[]>;
  llm: LlmSettings;
  installHintSeen: boolean;
  calendarFeedUrl: string;
  calendarLastSync: string;
  scheduledEmails: ScheduledEmail[];
  dayPlan: DayPlan | null;
  notificationsEnabled: boolean;
  lastReminderNotice: string;
}

export interface TriageItem {
  id: string;
  text: string;
  urgency: Urgency;
  dates: string[];
  actions: string[];
}

export interface MentorQuote {
  text: string;
  source?: string;
}
