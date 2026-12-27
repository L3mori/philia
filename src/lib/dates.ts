import type { Lang } from "./types";

export function todayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function tomorrowKey(date = new Date()): string {
  const next = new Date(date);
  next.setDate(next.getDate() + 1);
  return todayKey(next);
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function formatLongDate(date: Date, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

export function formatShortDate(key: string, lang: Lang): string {
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    day: "numeric",
    month: "short",
  }).format(parseDateKey(key));
}

export function daysUntil(key: string, from = new Date()): number {
  const target = parseDateKey(key);
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  return Math.round((target.getTime() - start.getTime()) / 86_400_000);
}

export function formatChatTime(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatChatPreviewTime(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const today = todayKey();
  if (todayKey(date) === today) return formatChatTime(iso, lang);
  return formatShortDate(todayKey(date), lang);
}

export function greetingForHour(hour: number, lang: Lang): string {
  if (lang === "fr") {
    if (hour < 12) return "Bonjour";
    if (hour < 18) return "Bel après-midi";
    return "Bonsoir";
  }
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function uid(prefix = "id"): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function combineDateTime(date: string, time: string): Date {
  const [h, min] = (time || "09:00").split(":").map(Number);
  const d = parseDateKey(date);
  d.setHours(h ?? 9, min ?? 0, 0, 0);
  return d;
}
