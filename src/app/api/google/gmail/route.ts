import { NextResponse } from "next/server";
import {
  applySessionCookie,
  getLiveSession,
  googleFetch,
  isGoogleConfigured,
  mapGmailMessage,
  type GoogleEmailMessage,
  type GoogleSession,
} from "@/lib/google-oauth";

export const runtime = "nodejs";

async function fetchMessage(
  session: GoogleSession,
  id: string,
): Promise<{ message: GoogleEmailMessage | null; session: GoogleSession; refreshed: boolean }> {
  const params = new URLSearchParams({
    format: "metadata",
  });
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

export async function GET(request: Request) {
  if (!isGoogleConfigured()) {
    return NextResponse.json({ ok: false, error: "unconfigured" }, { status: 503 });
  }

  const live = await getLiveSession();
  if (!live) {
    return NextResponse.json({ ok: false, error: "not_connected" }, { status: 401 });
  }

  try {
    const listParams = new URLSearchParams({
      maxResults: "10",
      q: "in:inbox",
    });
    const listed = await googleFetch(
      live.session,
      `https://gmail.googleapis.com/gmail/v1/users/me/messages?${listParams.toString()}`,
    );
    if (!listed.response.ok) {
      return NextResponse.json({ ok: false, error: "gmail_failed" }, { status: 502 });
    }
    const listData = (await listed.response.json()) as { messages?: Array<{ id?: string }> };
    const ids = (listData.messages ?? []).map((item) => item.id).filter((id): id is string => Boolean(id));

    let session = listed.session;
    let refreshed = live.refreshed || listed.refreshed;
    const emails: GoogleEmailMessage[] = [];
    const details = await Promise.all(ids.map((id) => fetchMessage(session, id)));
    for (const detail of details) {
      if (detail.refreshed) {
        session = detail.session;
        refreshed = true;
      }
      if (detail.message) emails.push(detail.message);
    }

    const response = NextResponse.json({ ok: true, emails });
    if (refreshed) {
      applySessionCookie(response, request, session);
    }
    return response;
  } catch {
    return NextResponse.json({ ok: false, error: "gmail_failed" }, { status: 502 });
  }
}
