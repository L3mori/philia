import { uid } from "./dates";
import type { CalendarEvent, EmailTriageResult, Task } from "./types";

function fold(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function isoDate(value: string): string {
  return /^\d{4}-\d{2}-\d{2}$/.test(value.trim()) ? value.trim() : "";
}

export function taskFromEmail(item: EmailTriageResult): Omit<Task, "id" | "done"> {
  const title = (item.nextStep || item.subject || item.summary).trim().slice(0, 140);
  const due = isoDate(item.deadline) || isoDate(item.suggestedEvent?.date ?? "");
  return {
    title: title || item.subject || "Email",
    priority: item.category === "urgent" ? "high" : undefined,
    due: due || undefined,
    revision: item.category === "studies",
  };
}

export function eventFromEmail(item: EmailTriageResult): Omit<CalendarEvent, "id"> | null {
  if (item.suggestedEvent?.date) {
    return {
      title: item.suggestedEvent.title || item.subject || "Événement",
      date: item.suggestedEvent.date,
      time: item.suggestedEvent.time || "",
      notes: item.suggestedEvent.notes || item.summary,
      kind: item.suggestedEvent.kind,
    };
  }
  const date = isoDate(item.deadline);
  if (!date) return null;
  return {
    title: item.subject || item.nextStep || "Échéance",
    date,
    time: "",
    notes: item.summary,
    kind: "deadline",
  };
}

export function findDuplicateTask(tasks: Task[], draft: Omit<Task, "id" | "done">): Task | undefined {
  return tasks.find(
    (task) => !task.done && fold(task.title) === fold(draft.title) && (task.due ?? "") === (draft.due ?? ""),
  );
}

export function findDuplicateEvent(
  events: CalendarEvent[],
  draft: Omit<CalendarEvent, "id">,
): CalendarEvent | undefined {
  return events.find(
    (event) => fold(event.title) === fold(draft.title) && event.date === draft.date && event.time === draft.time,
  );
}

export function createTaskFromEmail(item: EmailTriageResult): Task {
  return { id: uid("task"), done: false, ...taskFromEmail(item) };
}

export function createEventFromEmail(item: EmailTriageResult): CalendarEvent | null {
  const draft = eventFromEmail(item);
  if (!draft) return null;
  return { id: uid("evt"), ...draft };
}
