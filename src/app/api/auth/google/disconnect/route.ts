import { NextResponse } from "next/server";
import { clearSessionCookie, clearStateCookie } from "@/lib/google-oauth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const response = NextResponse.json({ ok: true, connected: false });
  clearSessionCookie(response, request);
  clearStateCookie(response, request);
  return response;
}
