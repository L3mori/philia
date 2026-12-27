import { NextResponse } from "next/server";
import {
  applySessionCookie,
  clearStateCookie,
  getRequestOrigin,
  googleRedirectUri,
  GOOGLE_SCOPES,
  isGoogleConfigured,
  readStoredState,
  statesMatch,
  type GoogleSession,
} from "@/lib/google-oauth";

export const runtime = "nodejs";

function redirectHome(request: Request, query: string): NextResponse {
  const response = NextResponse.redirect(`${getRequestOrigin(request)}/?${query}`);
  clearStateCookie(response, request);
  return response;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!isGoogleConfigured()) {
    return redirectHome(request, "google=unconfigured");
  }

  const error = url.searchParams.get("error");
  if (error === "access_denied") {
    return redirectHome(request, "google=denied");
  }
  if (error) {
    return redirectHome(request, "google=error");
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const storedState = await readStoredState();
  if (!code || !statesMatch(storedState, state)) {
    return redirectHome(request, "google=error");
  }

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: googleRedirectUri(request),
        grant_type: "authorization_code",
      }),
    });
    if (!tokenResponse.ok) {
      return redirectHome(request, "google=error");
    }
    const tokens = (await tokenResponse.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };
    if (!tokens.access_token) {
      return redirectHome(request, "google=error");
    }

    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!profileResponse.ok) {
      return redirectHome(request, "google=error");
    }
    const profile = (await profileResponse.json()) as { email?: string; name?: string };
    if (!profile.email) {
      return redirectHome(request, "google=error");
    }

    const session: GoogleSession = {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? "",
      expires_at: Date.now() + Math.max(30, tokens.expires_in ?? 3600) * 1000,
      email: profile.email,
      name: profile.name ?? "",
      scopes: tokens.scope || GOOGLE_SCOPES,
    };
    if (!session.refresh_token) {
      return redirectHome(request, "google=error");
    }

    const response = NextResponse.redirect(`${getRequestOrigin(request)}/?google=connected`);
    applySessionCookie(response, request, session);
    clearStateCookie(response, request);
    return response;
  } catch {
    return redirectHome(request, "google=error");
  }
}
