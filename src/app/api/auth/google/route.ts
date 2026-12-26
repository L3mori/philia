import { NextResponse } from "next/server";
import {
  GOOGLE_SCOPES,
  applyStateCookie,
  createOauthState,
  getRequestOrigin,
  googleRedirectUri,
  isGoogleConfigured,
} from "@/lib/google-oauth";

export const runtime = "nodejs";

function wantsJson(request: Request): boolean {
  const accept = request.headers.get("accept") ?? "";
  return accept.includes("application/json") && !accept.includes("text/html");
}

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);
  if (!isGoogleConfigured()) {
    if (wantsJson(request)) {
      return NextResponse.json(
        {
          ok: false,
          configured: false,
          error: "unconfigured",
          message: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set.",
        },
        { status: 503 },
      );
    }
    return NextResponse.redirect(`${origin}/?google=unconfigured`);
  }

  const state = createOauthState();
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: googleRedirectUri(request),
    response_type: "code",
    access_type: "offline",
    prompt: "consent",
    scope: GOOGLE_SCOPES,
    state,
  });

  const response = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  applyStateCookie(response, request, state);
  return response;
}
