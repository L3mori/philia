import { NextResponse } from "next/server";
import {
  applySessionCookie,
  getLiveSession,
  googleFetch,
  isGoogleConfigured,
  mapGoogleCalendarEvents,
  sessionCanWriteCalendar,
} from "@/lib/google-oauth";
import { rateLimit, readJsonBody, tooManyRequests } from "@/lib/rate-limit";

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

export async function POST(request: Request) {
  const limited = rateLimit(request, "google-calendar-write", 12, 60_000);
  if (!limited.ok) return tooManyRequests(limited.retryAfterSec);

  if (!isGoogleConfigured()) {
    return NextResponse.json({ ok: false, error: "unconfigured" }, { status: 503 });
  }
  const live = await getLiveSession();
  if (!live) {
    return NextResponse.json({ ok: false, error: "not_connected" }, { status: 401 });
  }
  if (!sessionCanWriteCalendar(live.session)) {
    return NextResponse.json({ ok: false, error: "calendar_readonly" }, { status: 403 });
  }

  const body = await readJsonBody<{ title?: string; date?: string; time?: string; notes?: string }>(request, 8_000);
  const title = body?.title?.trim() ?? "";
  const date = body?.date?.trim() ?? "";
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  }
  const time = body?.time?.trim() || "09:00";
  const start = `${date}T${time}:00`;
  const endDate = new Date(`${date}T${time}:00`);
  endDate.setHours(endDate.getHours() + 1);
  const pad = (n: number) => String(n).padStart(2, "0");
  const end = `${endDate.getFullYear()}-${pad(endDate.getMonth() + 1)}-${pad(endDate.getDate())}T${pad(endDate.getHours())}:${pad(endDate.getMinutes())}:00`;

  try {
    const fetched = await googleFetch(
      live.session,
      "https://www.googleapis.com/calendar/v3/calendars/primary/events",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          summary: title,
          description: body?.notes ?? "",
          start: { dateTime: start },
          end: { dateTime: end },
        }),
      },
    );
    if (!fetched.response.ok) {
      return NextResponse.json({ ok: false, error: "calendar_write_failed" }, { status: 502 });
    }
    const response = NextResponse.json({ ok: true });
    if (live.refreshed || fetched.refreshed) {
      applySessionCookie(response, request, fetched.session);
    }
    return response;
  } catch {
    return NextResponse.json({ ok: false, error: "calendar_write_failed" }, { status: 502 });
  }
}
