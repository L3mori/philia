import { withBasePath } from "./base-path";
import { normalizeCalendarUrl, parseIcs } from "./ics";
import type { CalendarEvent } from "./types";

export type CalendarSyncResult =
  | { ok: true; events: CalendarEvent[]; via: "proxy" | "direct" }
  | { ok: false; reason: "cors" | "invalid" | "empty" | "network" };

async function readIcs(url: string): Promise<string> {
  const response = await fetch(url, { method: "GET" });
  if (!response.ok) throw new Error("fetch_failed");
  return response.text();
}

export async function syncCalendarFeed(rawUrl: string): Promise<CalendarSyncResult> {
  const url = normalizeCalendarUrl(rawUrl);
  if (!/^https?:\/\//i.test(url)) return { ok: false, reason: "invalid" };

  try {
    const proxy = await fetch(withBasePath("/api/calendar-sync"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    if (proxy.ok) {
      const data = (await proxy.json()) as { ics?: string };
      if (data.ics) {
        const events = parseIcs(data.ics);
        return events.length > 0 ? { ok: true, events, via: "proxy" } : { ok: false, reason: "empty" };
      }
    }
  } catch {
    // Static hosting has no API route; try a direct fetch next.
  }

  try {
    const ics = await readIcs(url);
    const events = parseIcs(ics);
    return events.length > 0 ? { ok: true, events, via: "direct" } : { ok: false, reason: "empty" };
  } catch {
    return { ok: false, reason: "cors" };
  }
}
