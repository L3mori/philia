import { NextResponse } from "next/server";
import { normalizeCalendarUrl } from "@/lib/ics";
import { assertPublicHttpUrl } from "@/lib/safe-url";

export const runtime = "nodejs";

const MAX_BYTES = 2_000_000;

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    const normalized = normalizeCalendarUrl(body.url ?? "");
    const target = await assertPublicHttpUrl(normalized);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    const response = await fetch(target, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { Accept: "text/calendar, text/plain, */*" },
    });
    clearTimeout(timer);
    if (!response.ok) {
      return NextResponse.json({ ok: false, error: "fetch_failed" }, { status: 502 });
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > MAX_BYTES) {
      return NextResponse.json({ ok: false, error: "too_large" }, { status: 413 });
    }
    const ics = new TextDecoder("utf-8").decode(buffer);
    if (!ics.includes("BEGIN:VCALENDAR") && !ics.includes("BEGIN:VEVENT")) {
      return NextResponse.json({ ok: false, error: "not_ics" }, { status: 422 });
    }
    return NextResponse.json({ ok: true, ics });
  } catch {
    return NextResponse.json({ ok: false, error: "sync_failed" }, { status: 400 });
  }
}
