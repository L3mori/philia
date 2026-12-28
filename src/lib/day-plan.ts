import { todayKey, uid } from "./dates";
import type { CalendarEvent, DayPlan, DayPlanBlock, Lang, Task } from "./types";

const DAY_START = 8 * 60;
const DAY_END = 20 * 60;
const GAP = 10;

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

export function minutesToTime(total: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, Math.round(total)));
  return `${pad(Math.floor(clamped / 60))}:${pad(clamped % 60)}`;
}

export function timeToMinutes(value: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
}

function roundUp(minutes: number, step = 15): number {
  return Math.ceil(minutes / step) * step;
}

function taskDuration(task: Task): number {
  if (task.revision) return 45;
  if (task.priority === "high") return 40;
  return 30;
}

function taskRank(task: Task, today: string): number {
  if (task.due && task.due < today) return 0;
  if (task.due === today) return 1;
  if (task.priority === "high") return 2;
  if (task.due) return 3;
  if (task.revision) return 4;
  return 5;
}

interface Slot {
  start: number;
  end: number;
}

function busySlots(events: CalendarEvent[], today: string): Slot[] {
  return events
    .filter((event) => event.date === today && event.time)
    .map((event) => {
      const start = timeToMinutes(event.time) ?? DAY_START;
      return { start, end: Math.min(DAY_END, start + 60) };
    })
    .sort((a, b) => a.start - b.start);
}

function freeSlots(events: CalendarEvent[], today: string, nowMinutes: number): Slot[] {
  const busy = busySlots(events, today);
  const slots: Slot[] = [];
  let cursor = Math.max(DAY_START, nowMinutes);
  for (const block of busy) {
    if (block.end <= cursor) continue;
    if (block.start - cursor >= 20) slots.push({ start: cursor, end: block.start });
    cursor = Math.max(cursor, block.end + GAP);
  }
  if (DAY_END - cursor >= 20) slots.push({ start: cursor, end: DAY_END });
  return slots;
}

export function planDayLocal(options: {
  tasks: Task[];
  events: CalendarEvent[];
  now?: Date;
  lang: Lang;
}): DayPlan {
  const now = options.now ?? new Date();
  const today = todayKey(now);
  const nowMinutes = roundUp(now.getHours() * 60 + now.getMinutes());
  const open = options.tasks
    .filter((task) => !task.done && task.title.trim())
    .sort((a, b) => taskRank(a, today) - taskRank(b, today) || a.title.localeCompare(b.title));

  const blocks: DayPlanBlock[] = options.events
    .filter((event) => event.date === today)
    .sort((a, b) => `${a.time}`.localeCompare(`${b.time}`))
    .map((event) => {
      const start = timeToMinutes(event.time) ?? DAY_START;
      return {
        id: uid("plan"),
        start: minutesToTime(start),
        end: minutesToTime(Math.min(DAY_END, start + 60)),
        title: event.title,
        kind: "event" as const,
      };
    });

  const slots = freeSlots(options.events, today, nowMinutes);
  const unscheduled: string[] = [];

  for (const task of open) {
    const duration = taskDuration(task);
    const slot = slots.find((item) => item.end - item.start >= duration);
    if (!slot) {
      unscheduled.push(task.title);
      continue;
    }
    const start = slot.start;
    const end = start + duration;
    blocks.push({
      id: uid("plan"),
      start: minutesToTime(start),
      end: minutesToTime(end),
      title: task.title,
      taskId: task.id,
      kind: "task",
    });
    slot.start = end + GAP;
  }

  blocks.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));

  return {
    date: today,
    generatedAt: now.toISOString(),
    source: "local",
    accepted: false,
    blocks,
    unscheduled,
  };
}

function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function sanitizeDayPlan(options: {
  candidate: unknown;
  tasks: Task[];
  events: CalendarEvent[];
  fallback: DayPlan;
  source: DayPlan["source"];
}): DayPlan {
  if (!options.candidate || typeof options.candidate !== "object") return options.fallback;
  const raw = options.candidate as { blocks?: unknown; unscheduled?: unknown };
  if (!Array.isArray(raw.blocks)) return options.fallback;

  const today = options.fallback.date;
  const eventBlocks = options.fallback.blocks.filter((block) => block.kind === "event");
  const busy = busySlots(options.events, today);
  const taskBlocks: DayPlanBlock[] = [];
  const used = new Set<string>();

  for (const item of raw.blocks) {
    if (!item || typeof item !== "object") continue;
    const block = item as Partial<DayPlanBlock>;
    if (block.kind === "event") continue;
    const start = timeToMinutes(String(block.start ?? ""));
    const end = timeToMinutes(String(block.end ?? ""));
    const title = String(block.title ?? "").trim();
    if (start == null || end == null || end - start < 15 || !title) continue;
    if (start < DAY_START || end > DAY_END) continue;
    if (busy.some((slot) => overlaps(start, end, slot.start, slot.end))) continue;
    if (taskBlocks.some((other) => {
      const otherStart = timeToMinutes(other.start) ?? 0;
      const otherEnd = timeToMinutes(other.end) ?? 0;
      return overlaps(start, end, otherStart, otherEnd);
    })) continue;
    const openTasks = options.tasks.filter((entry) => !entry.done && entry.title.trim());
    const task =
      openTasks.find((entry) => entry.id === block.taskId && !used.has(entry.id)) ??
      openTasks.find((entry) => entry.title === title && !used.has(entry.id));
    if (!task) continue;
    taskBlocks.push({
      id: typeof block.id === "string" && block.id ? block.id : uid("plan"),
      start: minutesToTime(start),
      end: minutesToTime(end),
      title: task.title,
      taskId: task.id,
      kind: "task",
    });
    used.add(task.id);
  }

  const openCount = options.tasks.filter((task) => !task.done && task.title.trim()).length;
  const localScheduled = options.fallback.blocks.filter((block) => block.kind === "task").length;
  if (openCount > 0 && (taskBlocks.length === 0 || taskBlocks.length < localScheduled)) {
    return options.fallback;
  }

  const unscheduled = options.tasks
    .filter((task) => !task.done && task.title.trim() && !used.has(task.id))
    .map((task) => task.title);

  return {
    date: today,
    generatedAt: new Date().toISOString(),
    source: options.source,
    accepted: false,
    blocks: [...eventBlocks, ...taskBlocks].sort((a, b) => a.start.localeCompare(b.start)),
    unscheduled,
  };
}

export function readStoredDayPlan(value: unknown, today: string): DayPlan | null {
  if (!value || typeof value !== "object") return null;
  const plan = value as Partial<DayPlan>;
  if (plan.date !== today || !Array.isArray(plan.blocks)) return null;
  const blocks = plan.blocks
    .filter((block): block is DayPlanBlock => Boolean(block && typeof block === "object" && block.title && block.start && block.end))
    .map((block) => ({
      id: String(block.id || uid("plan")),
      start: String(block.start),
      end: String(block.end),
      title: String(block.title),
      taskId: block.taskId ? String(block.taskId) : undefined,
      kind: block.kind === "event" ? "event" as const : "task" as const,
    }));
  return {
    date: today,
    generatedAt: String(plan.generatedAt ?? ""),
    source: plan.source === "gateway" ? "gateway" : "local",
    accepted: Boolean(plan.accepted),
    blocks,
    unscheduled: Array.isArray(plan.unscheduled) ? plan.unscheduled.map(String) : [],
  };
}
