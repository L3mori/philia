import { tomorrowKey, todayKey } from "./dates";
import type { Lang } from "./types";

export function inOneHour(from = new Date()): Date {
  return new Date(from.getTime() + 60 * 60 * 1000);
}

export function tonightAt(hour = 18, from = new Date()): Date {
  const next = new Date(from);
  next.setHours(hour, 0, 0, 0);
  if (next.getTime() <= from.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

export function tomorrowMorning(from = new Date()): Date {
  const next = new Date(from);
  next.setDate(next.getDate() + 1);
  next.setHours(8, 30, 0, 0);
  return next;
}

export function toDateTimeLocalValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatScheduleLabel(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const time = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
  const key = todayKey(date);
  if (key === todayKey()) {
    return lang === "fr" ? `Programmé · Aujourd'hui à ${time}` : `Scheduled · Today at ${time}`;
  }
  if (key === tomorrowKey()) {
    return lang === "fr" ? `Programmé · Demain à ${time}` : `Scheduled · Tomorrow at ${time}`;
  }
  const day = new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
  return lang === "fr" ? `Programmé · ${day} à ${time}` : `Scheduled · ${day} at ${time}`;
}
