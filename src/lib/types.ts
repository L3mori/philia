export type Lang = "fr" | "en";
export type ThemePref = "light" | "dark" | "system";
export type MentorId =
  | "schopenhauer"
  | "marcus"
  | "seneca"
  | "beauvoir"
  | "camus";
export type Mood = "serene" | "overwhelmed" | "revision" | "tired" | "motivated";
export type TabId = "today" | "studies" | "focus" | "journal" | "mentor";
export type Urgency = "urgent" | "important" | "later";
export type LlmProvider = "gemini" | "groq";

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

export interface ChatMessage {
  id: string;
  role: "user" | "mentor";
  text: string;
  at: string;
  mentorId?: MentorId;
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
export type TriageMode = "eve" | "local";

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

export interface AppState {
  onboarded: boolean;
  name: string;
  mentorId: MentorId;
  lang: Lang;
  theme: ThemePref;
  mood: Mood | null;
  moodDate: string;
  prioritiesByDate: Record<string, Priority[]>;
  events: CalendarEvent[];
  courses: Course[];
  flashcards: Flashcard[];
  quizScores: QuizScore[];
  focus: FocusStats;
  journals: JournalRecord[];
  chat: ChatMessage[];
  llm: LlmSettings;
  installHintSeen: boolean;
  calendarFeedUrl: string;
  calendarLastSync: string;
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
