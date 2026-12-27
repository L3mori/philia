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

  let session = live.session;
  let refreshed = live.refreshed;
  const events: CalendarEvent[] = [];
  const emails: GoogleEmailMessage[] = [];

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
    const fetched = await googleFetch(
      session,
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    );
    session = fetched.session;
    refreshed = refreshed || fetched.refreshed;
    if (fetched.response.ok) {
      const data = (await fetched.response.json()) as {
        items?: Array<{
          id?: string;
          summary?: string;
          description?: string;
          start?: { date?: string; dateTime?: string };
        }>;
      };
      events.push(...mapGoogleCalendarEvents(data.items ?? []));
    }
  } catch {
    // Calendar is optional context for the agent.
  }

  try {
    const listParams = new URLSearchParams({
      maxResults: "8",
      q: "in:inbox",
    });
    const listed = await googleFetch(
      session,
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?${listParams.toString()}`,
    );
    session = listed.session;
    refreshed = refreshed || listed.refreshed;
    if (listed.response.ok) {
      const listData = (await listed.response.json()) as { messages?: Array<{ id?: string }> };
      const ids = (listData.messages ?? [])
        .map((item) => item.id)
        .filter((id): id is string => Boolean(id));
      for (const id of ids) {
        const detail = await fetchGmailMessage(session, id);
        session = detail.session;
        refreshed = refreshed || detail.refreshed;
        if (detail.message) emails.push(detail.message);
      }
    }
  } catch {
    // Gmail is optional context for the agent.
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
