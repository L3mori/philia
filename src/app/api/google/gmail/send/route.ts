import { NextResponse } from "next/server";
import {
  applySessionCookie,
  getLiveSession,
  googleFetch,
  isGoogleConfigured,
  sessionCanSend,
} from "@/lib/google-oauth";

export const runtime = "nodejs";

interface SendRequest {
  to?: string;
  subject?: string;
  body?: string;
}

function encodeHeader(value: string): string {
  if (/^[\x20-\x7E]*$/.test(value)) return value;
  return `=?UTF-8?B?${Buffer.from(value, "utf8").toString("base64")}?=`;
}

function toBase64Url(value: string): string {
  return Buffer.from(value, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: Request) {
  if (!isGoogleConfigured()) {
    return NextResponse.json({ ok: false, error: "unconfigured" }, { status: 503 });
  }

  const live = await getLiveSession();
  if (!live) {
    return NextResponse.json({ ok: false, error: "not_connected" }, { status: 401 });
  }

  if (!sessionCanSend(live.session)) {
    return NextResponse.json(
      { ok: false, error: "missing_scope", needsReconnect: true },
      { status: 403 },
    );
  }

  try {
    const payload = (await request.json()) as SendRequest;
    const to = (payload.to ?? "").trim();
    const subject = (payload.subject ?? "").trim().slice(0, 300);
    const body = (payload.body ?? "").trim();
    if (!isEmail(to) || !body || body.length > 20_000) {
      return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    }

    const raw = [
      `To: ${to}`,
      `Subject: ${encodeHeader(subject || "(no subject)")}`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "",
      body,
    ].join("\r\n");

    const fetched = await googleFetch(
      live.session,
      "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ raw: toBase64Url(raw) }),
      },
    );

    if (fetched.response.status === 403) {
      return NextResponse.json(
        { ok: false, error: "missing_scope", needsReconnect: true },
        { status: 403 },
      );
    }
    if (!fetched.response.ok) {
      return NextResponse.json({ ok: false, error: "send_failed" }, { status: 502 });
    }

    const data = (await fetched.response.json()) as { id?: string };
    const response = NextResponse.json({ ok: true, id: data.id ?? "" });
    if (live.refreshed || fetched.refreshed) {
      applySessionCookie(response, request, fetched.session);
    }
    return response;
  } catch {
    return NextResponse.json({ ok: false, error: "send_failed" }, { status: 500 });
  }
}
