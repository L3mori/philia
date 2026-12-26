import { NextResponse } from "next/server";
import {
  applySessionCookie,
  getLiveSession,
  googleFetch,
  isGoogleConfigured,
  mapGoogleCalendarEvents,
} from "@/lib/google-oauth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isGoogleConfigured()) {
    return NextResponse.json({ ok: false, error: "unconfigured" }, { status: 503 });
  }

  const live = await getLiveSession();
  if (!live) {
    return NextResponse.json({ ok: false, error: "not_connected" }, { status: 401 });
  }

  const now = new Date();
  const until = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    timeMin: now.toISOString(),
    timeMax: until.toISOString(),
    singleEvents: "true",
    orderBy: "startTime",
    maxResults: "30",
  });

  try {
    const fetched = await googleFetch(
      live.session,
      `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
    );
    if (!fetched.response.ok) {
      return NextResponse.json({ ok: false, error: "calendar_failed" }, { status: 502 });
    }
    const data = (await fetched.response.json()) as {
      items?: Array<{
        id?: string;
        summary?: string;
        description?: string;
        start?: { date?: string; dateTime?: string };
      }>;
    };
    const events = mapGoogleCalendarEvents(data.items ?? []);
    const response = NextResponse.json({ ok: true, events });
    if (live.refreshed || fetched.refreshed) {
      applySessionCookie(response, request, fetched.session);
    }
    return response;
  } catch {
    return NextResponse.json({ ok: false, error: "calendar_failed" }, { status: 502 });
  }
}
