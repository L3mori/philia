import { combineDateTime, uid } from "./dates";
import type { CalendarEvent } from "./types";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function toIcsStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function unfold(ics: string): string {
  return ics.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
}

function parseIcsDate(value: string): { date: string; time: string } | null {
  const clean = value.trim();
  const dateOnly = /^(\d{4})(\d{2})(\d{2})$/.exec(clean);
  if (dateOnly) {
    return { date: `${dateOnly[1]}-${dateOnly[2]}-${dateOnly[3]}`, time: "" };
  }
  const dateTime = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/.exec(clean);
  if (!dateTime) return null;
  if (dateTime[7] === "Z") {
    const utc = new Date(
      Date.UTC(
        Number(dateTime[1]),
        Number(dateTime[2]) - 1,
        Number(dateTime[3]),
        Number(dateTime[4]),
        Number(dateTime[5]),
        Number(dateTime[6] ?? "0"),
      ),
    );
    return {
      date: `${utc.getFullYear()}-${pad(utc.getMonth() + 1)}-${pad(utc.getDate())}`,
      time: `${pad(utc.getHours())}:${pad(utc.getMinutes())}`,
    };
  }
  return {
    date: `${dateTime[1]}-${dateTime[2]}-${dateTime[3]}`,
    time: `${dateTime[4]}:${dateTime[5]}`,
  };
}

function unescapeIcs(value: string): string {
  return value
    .replace(/\\n/gi, "\n")
    .replace(/\\,/g, ",")
    .replace(/\\;/g, ";")
    .replace(/\\\\/g, "\\");
}

export function parseIcs(ics: string): CalendarEvent[] {
  const text = unfold(ics);
  const blocks = text.split("BEGIN:VEVENT").slice(1);
  const events: CalendarEvent[] = [];

  for (const block of blocks) {
    const body = block.split("END:VEVENT")[0] ?? "";
    const lines = body.split("\n").map((line) => line.trim()).filter(Boolean);
    let title = "";
    let notes = "";
    let start: { date: string; time: string } | null = null;

    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      const left = line.slice(0, idx);
      const value = line.slice(idx + 1);
      const key = left.split(";")[0]?.toUpperCase();
      if (key === "SUMMARY") title = unescapeIcs(value);
      if (key === "DESCRIPTION") notes = unescapeIcs(value);
      if (key === "DTSTART") start = parseIcsDate(value);
    }

    if (!title || !start) continue;
    const lower = title.toLowerCase();
    const kind: CalendarEvent["kind"] =
      /exam|examen|partiel|contrôle|controle|quiz/.test(lower)
        ? "exam"
        : /deadline|rendu|due|à rendre|a rendre|devoir/.test(lower)
          ? "deadline"
          : "event";

    events.push({
      id: uid("evt"),
      title,
      date: start.date,
      time: start.time,
      notes,
      kind,
    });
  }

  return events;
}

export function eventToIcs(event: CalendarEvent): string {
  const start = combineDateTime(event.date, event.time || "09:00");
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const stamp = toIcsStamp(new Date());
  const summary = event.title.replace(/\n/g, " ");
  const description = (event.notes || "").replace(/\n/g, "\\n");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Philia//FR",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.id}@philia.app`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${toIcsStamp(start)}`,
    `DTEND:${toIcsStamp(end)}`,
    `SUMMARY:${summary}`,
    description ? `DESCRIPTION:${description}` : "",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .filter(Boolean)
    .join("\r\n");
}

function triggerDownload(filename: string, contents: string): void {
  const blob = new Blob([contents], {
    type: "text/calendar;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function downloadIcs(event: CalendarEvent): void {
  triggerDownload(
    `${event.title.replace(/[^\w\-]+/g, "_").slice(0, 40) || "evenement"}.ics`,
    eventToIcs(event),
  );
}

export function calendarToIcs(events: CalendarEvent[]): string {
  const stamp = toIcsStamp(new Date());
  const blocks = events.map((event) => {
    const start = combineDateTime(event.date, event.time || "09:00");
    const end = new Date(start.getTime() + 60 * 60 * 1000);
    const summary = event.title.replace(/\n/g, " ");
    const description = (event.notes || "").replace(/\n/g, "\\n");
    return [
      "BEGIN:VEVENT",
      `UID:${event.id}@philia.app`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${toIcsStamp(start)}`,
      `DTEND:${toIcsStamp(end)}`,
      `SUMMARY:${summary}`,
      description ? `DESCRIPTION:${description}` : "",
      "END:VEVENT",
    ]
      .filter(Boolean)
      .join("\r\n");
  });

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Philia//FR",
    "CALSCALE:GREGORIAN",
    ...blocks,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function downloadCalendar(events: CalendarEvent[]): void {
  triggerDownload("philia-agenda.ics", calendarToIcs(events));
}

export function mergeEvents(existing: CalendarEvent[], incoming: CalendarEvent[]): CalendarEvent[] {
  const seen = new Set(existing.map((event) => `${event.title}|${event.date}|${event.time}`));
  const next = [...existing];
  for (const event of incoming) {
    const key = `${event.title}|${event.date}|${event.time}`;
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(event);
  }
  return next;
}

export function normalizeCalendarUrl(url: string): string {
  const trimmed = url.trim();
  if (trimmed.toLowerCase().startsWith("webcal://")) {
    return `https://${trimmed.slice("webcal://".length)}`;
  }
  if (trimmed.toLowerCase().startsWith("webcals://")) {
    return `https://${trimmed.slice("webcals://".length)}`;
  }
  return trimmed;
}
