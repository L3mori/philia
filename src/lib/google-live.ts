import {
  getLiveSession,
  googleFetch,
  mapGmailMessage,
  mapGoogleCalendarEvents,
  type GoogleEmailMessage,
  type GoogleSession,
} from "@/lib/google-oauth";
import type { CalendarEvent } from "@/lib/types";

async function fetchGmailMessage(
  session: GoogleSession,
  id: string,
): Promise<{ message: GoogleEmailMessage | null; session: GoogleSession; refreshed: boolean }> {
  const params = new URLSearchParams({ format: "metadata" });
  params.append("metadataHeaders", "From");
  params.append("metadataHeaders", "Subject");
  params.append("metadataHeaders", "Date");
  const fetched = await googleFetch(
    session,
    `https://gmail.googleapis.com/gmail/v1/users/me/messages/${encodeURIComponent(id)}?${params.toString()}`,
  );
  if (!fetched.response.ok) {
    return { message: null, session: fetched.session, refreshed: fetched.refreshed };
  }
  const payload = (await fetched.response.json()) as {
    id?: string;
    snippet?: string;
    payload?: { headers?: Array<{ name?: string; value?: string }> };
  };
  return {
    message: mapGmailMessage(payload),
    session: fetched.session,
    refreshed: fetched.refreshed,
  };
}

async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function loadLiveGoogleSnapshot(): Promise<{
  connected: boolean;
  email?: string;
  events: CalendarEvent[];
  emails: GoogleEmailMessage[];
  session: GoogleSession | null;
  refreshed: boolean;
}> {
  const live = await getLiveSession();
  if (!live) {
    return { connected: false, events: [], emails: [], session: null, refreshed: false };
  }

  const snapshot = await withTimeout(
    loadSnapshot(live.session, live.refreshed),
    3500,
    {
      connected: true,
      email: live.session.email,
      events: [],
      emails: [],
      session: live.session,
      refreshed: live.refreshed,
    },
  );
  return snapshot;
}

async function loadSnapshot(
  startSession: GoogleSession,
  startRefreshed: boolean,
): Promise<{
  connected: boolean;
  email?: string;
  events: CalendarEvent[];
  emails: GoogleEmailMessage[];
  session: GoogleSession | null;
  refreshed: boolean;
}> {
  let session = startSession;
  let refreshed = startRefreshed;
  const events: CalendarEvent[] = [];
  const emails: GoogleEmailMessage[] = [];

  const calendarPromise = (async () => {
    try {
      const start = new Date(Date.now() - 12 * 60 * 60 * 1000);
      const until = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const params = new URLSearchParams({
        timeMin: start.toISOString(),
        timeMax: until.toISOString(),
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: "25",
      });
      return await googleFetch(
        startSession,
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
      );
    } catch {
      return null;
    }
  })();

  const gmailPromise = (async () => {
    try {
      const listParams = new URLSearchParams({
        maxResults: "8",
        q: "in:inbox",
      });
      return await googleFetch(
        startSession,
        `https://gmail.googleapis.com/gmail/v1/users/me/messages?${listParams.toString()}`,
      );
    } catch {
      return null;
    }
  })();

  const [calendarFetched, gmailListed] = await Promise.all([calendarPromise, gmailPromise]);

  if (calendarFetched) {
    session = calendarFetched.session;
    refreshed = refreshed || calendarFetched.refreshed;
    if (calendarFetched.response.ok) {
      const data = (await calendarFetched.response.json()) as {
        items?: Array<{
          id?: string;
          summary?: string;
          description?: string;
          start?: { date?: string; dateTime?: string };
        }>;
      };
      events.push(...mapGoogleCalendarEvents(data.items ?? []));
    }
  }

  if (gmailListed) {
    session = gmailListed.refreshed ? gmailListed.session : session;
    refreshed = refreshed || gmailListed.refreshed;
    if (gmailListed.response.ok) {
      const listData = (await gmailListed.response.json()) as { messages?: Array<{ id?: string }> };
      const ids = (listData.messages ?? [])
        .map((item) => item.id)
        .filter((id): id is string => Boolean(id));
      const details = await Promise.all(ids.map((id) => fetchGmailMessage(session, id)));
      for (const detail of details) {
        if (detail.refreshed) {
          session = detail.session;
          refreshed = true;
        }
        if (detail.message) emails.push(detail.message);
      }
    }
  }

  return {
    connected: true,
    email: session.email,
    events,
    emails,
    session,
    refreshed,
  };
}

export function formatGoogleEvents(events: CalendarEvent[], lang: "fr" | "en"): string {
  if (events.length === 0) {
    return lang === "fr" ? "Aucun événement Google à venir." : "No upcoming Google events.";
  }
  return events
    .map((event) => `- ${event.date}${event.time ? ` ${event.time}` : ""} · ${event.title}`)
    .join("\n");
}

export function formatGoogleEmails(emails: GoogleEmailMessage[], lang: "fr" | "en"): string {
  if (emails.length === 0) {
    return lang === "fr" ? "Aucun email récent." : "No recent emails.";
  }
  return emails
    .map((email) =>
      [
        `From: ${email.from || (lang === "fr" ? "Inconnu" : "Unknown")}`,
        `Subject: ${email.subject || ""}`,
        `Date: ${email.date || ""}`,
        email.snippet || "",
      ].join("\n"),
    )
    .join("\n\n");
}
