import { daysUntil, todayKey } from "./dates";
import type { CalendarEvent, Lang, Task } from "./types";

export interface ReminderItem {
  id: string;
  title: string;
  date: string;
  kind: "task" | "event";
  overdue: boolean;
}

export function collectReminders(tasks: Task[], events: CalendarEvent[], today = todayKey()): {
  overdue: ReminderItem[];
  upcoming: ReminderItem[];
} {
  const overdue: ReminderItem[] = [];
  const upcoming: ReminderItem[] = [];

  for (const task of tasks) {
    if (task.done || !task.due) continue;
    const item: ReminderItem = {
      id: task.id,
      title: task.title,
      date: task.due,
      kind: "task",
      overdue: task.due < today,
    };
    if (item.overdue) overdue.push(item);
    else if (daysUntil(task.due) <= 7) upcoming.push(item);
  }

  for (const event of events) {
    if (event.kind !== "deadline" && event.kind !== "exam") continue;
    const item: ReminderItem = {
      id: event.id,
      title: event.title,
      date: event.date,
      kind: "event",
      overdue: event.date < today,
    };
    if (item.overdue) overdue.push(item);
    else if (daysUntil(event.date) <= 7) upcoming.push(item);
  }

  const byDate = (a: ReminderItem, b: ReminderItem) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title);
  return { overdue: overdue.sort(byDate), upcoming: upcoming.sort(byDate) };
}

export function reminderNoticeText(lang: Lang, overdue: number, upcoming: number): string {
  if (lang === "fr") {
    if (overdue > 0) return `${overdue} échéance${overdue > 1 ? "s" : ""} en retard.`;
    return `${upcoming} échéance${upcoming > 1 ? "s" : ""} à venir.`;
  }
  if (overdue > 0) return `${overdue} overdue item${overdue > 1 ? "s" : ""}.`;
  return `${upcoming} upcoming item${upcoming > 1 ? "s" : ""}.`;
}

export async function showReminderNotice(title: string, body: string): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration?.showNotification) {
      await registration.showNotification(title, { body, tag: "philia-reminders" });
      return true;
    }
    new Notification(title, { body, tag: "philia-reminders" });
    return true;
  } catch {
    return false;
  }
}
