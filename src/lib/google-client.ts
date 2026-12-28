import { withBasePath } from "./base-path";
import type { CalendarEvent } from "./types";

export const VERCEL_APP_URL = "https://philia-vert.vercel.app";

export interface GoogleStatus {
  configured: boolean;
  connected: boolean;
  email?: string;
  name?: string;
  liveApi: boolean;
  canSend?: boolean;
  canWriteCalendar?: boolean;
}

export interface GmailInboxMessage {
  id: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
}

export function isStaticGoogleHost(): boolean {
  return (process.env.NEXT_PUBLIC_BASE_PATH ?? "") === "/philia";
}

export function googleConnectHref(): string {
  if (isStaticGoogleHost()) return VERCEL_APP_URL;
  return withBasePath("/api/auth/google");
}

export function formatGmailMailbox(emails: GmailInboxMessage[]): string {
  return emails
    .map((email) =>
      [
        `From: ${email.from || "Unknown"}`,
        `Subject: ${email.subject || ""}`,
        `Date: ${email.date || ""}`,
        "",
        email.snippet || "",
      ].join("\n"),
    )
    .join("\n\n");
}

export async function fetchGoogleStatus(): Promise<GoogleStatus> {
  if (isStaticGoogleHost()) {
    return { configured: false, connected: false, liveApi: false };
  }
  try {
    const response = await fetch(withBasePath("/api/auth/google/status"), {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    if (!response.ok) {
      return { configured: false, connected: false, liveApi: response.status !== 404 };
    }
    const data = (await response.json()) as Partial<GoogleStatus>;
    return {
      configured: Boolean(data.configured),
      connected: Boolean(data.connected),
      email: data.email,
      name: data.name,
      liveApi: true,
      canSend: Boolean(data.canSend),
      canWriteCalendar: Boolean(data.canWriteCalendar),
    };
  } catch {
    return { configured: false, connected: false, liveApi: false };
  }
}

export async function fetchGoogleCalendar(): Promise<
  { ok: true; events: CalendarEvent[] } | { ok: false; error: string }
> {
  try {
    const response = await fetch(withBasePath("/api/google/calendar"), {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    const data = (await response.json()) as { ok?: boolean; events?: CalendarEvent[]; error?: string };
    if (!response.ok || !data.ok || !data.events) {
      return { ok: false, error: data.error || "calendar_failed" };
    }
    return { ok: true, events: data.events };
  } catch {
    return { ok: false, error: "calendar_failed" };
  }
}

export async function fetchGoogleGmail(): Promise<
  { ok: true; emails: GmailInboxMessage[] } | { ok: false; error: string }
> {
  try {
    const response = await fetch(withBasePath("/api/google/gmail"), {
      method: "GET",
      credentials: "include",
      cache: "no-store",
    });
    const data = (await response.json()) as { ok?: boolean; emails?: GmailInboxMessage[]; error?: string };
    if (!response.ok || !data.ok || !data.emails) {
      return { ok: false, error: data.error || "gmail_failed" };
    }
    return { ok: true, emails: data.emails };
  } catch {
    return { ok: false, error: "gmail_failed" };
  }
}

export async function sendGoogleGmail(payload: {
  to: string;
  subject: string;
  body: string;
}): Promise<
  | { ok: true; id: string }
  | { ok: false; error: string; needsReconnect?: boolean }
> {
  try {
    const response = await fetch(withBasePath("/api/google/gmail/send"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json()) as {
      ok?: boolean;
      id?: string;
      error?: string;
      needsReconnect?: boolean;
    };
    if (!response.ok || !data.ok) {
      return {
        ok: false,
        error: data.error || "send_failed",
        needsReconnect: Boolean(data.needsReconnect) || response.status === 403,
      };
    }
    return { ok: true, id: data.id ?? "" };
  } catch {
    return { ok: false, error: "send_failed" };
  }
}

export async function createGoogleCalendarEvent(payload: {
  title: string;
  date: string;
  time: string;
  notes: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const response = await fetch(withBasePath("/api/google/calendar"), {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await response.json()) as { ok?: boolean; error?: string };
    if (!response.ok || !data.ok) return { ok: false, error: data.error || "calendar_write_failed" };
    return { ok: true };
  } catch {
    return { ok: false, error: "calendar_write_failed" };
  }
}

export async function disconnectGoogle(): Promise<boolean> {
  try {
    const response = await fetch(withBasePath("/api/auth/google/disconnect"), {
      method: "POST",
      credentials: "include",
    });
    return response.ok;
  } catch {
    return false;
  }
}

export function replaceGoogleEvents(existing: CalendarEvent[], incoming: CalendarEvent[]): CalendarEvent[] {
  const kept = existing.filter((event) => !event.id.startsWith("gcal:"));
  const seen = new Set(kept.map((event) => `${event.title}|${event.date}|${event.time}`));
  const next = [...kept];
  for (const event of incoming) {
    const key = `${event.title}|${event.date}|${event.time}`;
    if (seen.has(key)) continue;
    seen.add(key);
    next.push(event);
  }
  return next;
}
