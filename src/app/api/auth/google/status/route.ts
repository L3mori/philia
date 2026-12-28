import { NextResponse } from "next/server";
import {
  applySessionCookie,
  getLiveSession,
  isGoogleConfigured,
  sessionCanSend,
  sessionCanWriteCalendar,
} from "@/lib/google-oauth";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const configured = isGoogleConfigured();
  if (!configured) {
    return NextResponse.json({ configured: false, connected: false });
  }

  const live = await getLiveSession();
  if (!live) {
    return NextResponse.json({ configured: true, connected: false });
  }

  const response = NextResponse.json({
    configured: true,
    connected: true,
    email: live.session.email,
    name: live.session.name,
    canSend: sessionCanSend(live.session),
    canWriteCalendar: sessionCanWriteCalendar(live.session),
  });
  if (live.refreshed) {
    applySessionCookie(response, request, live.session);
  }
  return response;
}
