import { uid } from "./dates";
import type { AgentAction, AppState, Task, TaskPriority } from "./types";
import { makeDateAnchor, sanitizeDueDate } from "./zoned-date";

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function findTask(tasks: Task[], id?: string, titleMatch?: string): Task | undefined {
  if (id) {
    const byId = tasks.find((task) => task.id === id);
    if (byId) return byId;
  }
  const needle = titleMatch ? normalize(titleMatch) : "";
  if (!needle) return undefined;
  return (
    tasks.find((task) => normalize(task.title) === needle) ??
    tasks.find((task) => normalize(task.title).includes(needle))
  );
}

function cleanPriority(value: unknown): TaskPriority | undefined {
  return value === "high" || value === "medium" || value === "low" ? value : undefined;
}

function asText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function sanitizeActions(
  actions: unknown,
  options?: { now?: string; timezone?: string; sourceText?: string },
): AgentAction[] {
  if (!Array.isArray(actions)) return [];
  const next: AgentAction[] = [];
  for (const raw of actions) {
    if (!raw || typeof raw !== "object" || !("type" in raw)) continue;
    const action = raw as Record<string, unknown>;
    if (action.type === "add_task" && asText(action.title)) {
      const anchor = makeDateAnchor({ now: options?.now, timezone: options?.timezone });
      next.push({
        type: "add_task",
        title: asText(action.title),
        priority: cleanPriority(action.priority),
        due: sanitizeDueDate({
          candidate: asText(action.due),
          sourceText: `${options?.sourceText ?? ""} ${asText(action.title)} ${asText(action.due)}`,
          anchor,
        }),
      });
    } else if (action.type === "complete_task" && (asText(action.id) || asText(action.titleMatch))) {
      next.push({
        type: "complete_task",
        id: asText(action.id) || undefined,
        titleMatch: asText(action.titleMatch) || undefined,
      });
    } else if (action.type === "delete_task" && (asText(action.id) || asText(action.titleMatch))) {
      next.push({
        type: "delete_task",
        id: asText(action.id) || undefined,
        titleMatch: asText(action.titleMatch) || undefined,
      });
    } else if (action.type === "draft_email" && asText(action.subject) && asText(action.body)) {
      next.push({
        type: "draft_email",
        to: asText(action.to) || undefined,
        subject: asText(action.subject),
        body: asText(action.body),
      });
    } else if (action.type === "daily_plan" && asText(action.title) && Array.isArray(action.blocks)) {
      const blocks = action.blocks
        .filter((block): block is Record<string, unknown> => Boolean(block && typeof block === "object"))
        .filter((block) => asText(block.time) && asText(block.label))
        .map((block) => ({
          time: asText(block.time),
          label: asText(block.label),
          note: asText(block.note) || undefined,
        }));
      if (blocks.length) {
        next.push({ type: "daily_plan", title: asText(action.title), blocks });
      }
    }
  }
  return next.slice(0, 6);
}

export function applyAgentActions(state: AppState, actions: AgentAction[]): AppState {
  let tasks = [...state.tasks];
  for (const action of actions) {
    if (action.type === "add_task") {
      const incoming = normalize(action.title);
      const exists = tasks.some((task) => {
        if (task.done) return false;
        const current = normalize(task.title);
        return (
          current === incoming ||
          (current.length >= 8 && incoming.includes(current)) ||
          (incoming.length >= 8 && current.includes(incoming))
        );
      });
      if (!exists) {
        tasks = [
          {
            id: uid("task"),
            title: action.title,
            done: false,
            priority: action.priority,
            due: action.due,
            revision: /révision|revision|réviser|reviser/i.test(action.title),
          },
          ...tasks,
        ];
      }
    } else if (action.type === "complete_task") {
      const match = findTask(tasks, action.id, action.titleMatch);
      if (match) {
        tasks = tasks.map((task) => (task.id === match.id ? { ...task, done: true } : task));
      }
    } else if (action.type === "delete_task") {
      const match = findTask(tasks, action.id, action.titleMatch);
      if (match) {
        tasks = tasks.filter((task) => task.id !== match.id);
      }
    }
  }
  return { ...state, tasks };
}

export function emptyChats(): AppState["chats"] {
  return {
    existentialist: [],
    absurdist: [],
    stoic: [],
    nihilist: [],
    epicurean: [],
  };
}
