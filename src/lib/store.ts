import { emptyChats } from "./agent-actions";
import { todayKey } from "./dates";
import { DEFAULT_STATE, STORAGE_KEY, loadState, saveState } from "./storage";
import type { AppState } from "./types";

type Listener = () => void;

let memory: AppState = DEFAULT_STATE;
let hydrated = false;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function normalizeDay(state: AppState): AppState {
  const today = todayKey();
  let next = state;
  if (state.moodDate && state.moodDate !== today) {
    next = { ...next, mood: null, moodDate: today };
  }
  if (state.focus.date !== today) {
    next = {
      ...next,
      focus: { ...next.focus, date: today, minutesToday: 0 },
    };
  }
  return next;
}

export function subscribeStore(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getClientState(): AppState {
  if (!hydrated) {
    memory = normalizeDay(loadState());
    hydrated = true;
    if (typeof window !== "undefined" && window.localStorage.getItem(STORAGE_KEY)) {
      saveState(memory);
    }
  }
  return memory;
}

export function getServerState(): AppState {
  return DEFAULT_STATE;
}

export function getHydratedSnapshot(): boolean {
  return true;
}

export function getServerHydratedSnapshot(): boolean {
  return false;
}

export function writeState(next: AppState): void {
  memory = normalizeDay(next);
  saveState(memory);
  emit();
}

export function resetStore(): void {
  memory = {
    ...DEFAULT_STATE,
    focus: { ...DEFAULT_STATE.focus, date: todayKey() },
    chats: emptyChats(),
  };
  saveState(memory);
  emit();
}
