import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { CalendarEvent } from "@/lib/types";

export const SESSION_COOKIE = "philia_google_session";
export const STATE_COOKIE = "philia_google_oauth_state";

export const GMAIL_SEND_SCOPE = "https://www.googleapis.com/auth/gmail.send";
export const GMAIL_COMPOSE_SCOPE = "https://www.googleapis.com/auth/gmail.compose";

export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/calendar.readonly",
  "https://www.googleapis.com/auth/gmail.readonly",
  GMAIL_SEND_SCOPE,
].join(" ");

const SESSION_MAX_AGE = 60 * 60 * 24 * 30;
const STATE_MAX_AGE = 60 * 10;
const TOKEN_SKEW_MS = 60_000;

export interface GoogleSession {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  email: string;
  name: string;
  scopes?: string;
}

export function sessionCanSend(session: GoogleSession): boolean {
  const scopes = (session.scopes ?? "").split(/\s+/).filter(Boolean);
  if (scopes.length === 0) return false;
  return scopes.includes(GMAIL_SEND_SCOPE) || scopes.includes(GMAIL_COMPOSE_SCOPE);
}

export function sessionCanWriteCalendar(session: GoogleSession): boolean {
  const scopes = (session.scopes ?? "").split(/\s+/).filter(Boolean);
  return (
    scopes.includes("https://www.googleapis.com/auth/calendar") ||
    scopes.includes("https://www.googleapis.com/auth/calendar.events")
  );
}

export interface GoogleEmailMessage {
  id: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
}

interface CookieOptions {
  httpOnly: true;
  secure: boolean;
  sameSite: "lax";
  path: "/";
  maxAge: number;
}

export function isGoogleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim());
}

export function getRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const proto = forwardedProto || url.protocol.replace(":", "") || "https";
  const host = forwardedHost || request.headers.get("host") || url.host;
  return `${proto}://${host}`;
}

export function googleRedirectUri(request: Request): string {
  return `${getRequestOrigin(request)}/api/auth/google/callback`;
}

function encryptionKey(): Buffer {
  const authSecret = process.env.AUTH_SECRET?.trim();
  const material = authSecret || process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
  return createHash("sha256").update(material).digest();
}

export function encryptSession(session: GoogleSession): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(session), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString("base64url");
}

export function decryptSession(value: string): GoogleSession | null {
  try {
    const buffer = Buffer.from(value, "base64url");
    if (buffer.length < 29) return null;
    const iv = buffer.subarray(0, 12);
    const tag = buffer.subarray(12, 28);
    const encrypted = buffer.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), iv);
    decipher.setAuthTag(tag);
    const json = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(json) as Partial<GoogleSession>;
    if (!parsed.access_token || !parsed.refresh_token || !parsed.email) return null;
    return {
      access_token: parsed.access_token,
      refresh_token: parsed.refresh_token,
      expires_at: Number(parsed.expires_at) || 0,
      email: parsed.email,
      name: parsed.name ?? "",
      scopes: parsed.scopes ?? "",
    };
  } catch {
    return null;
  }
}

function cookieSecure(request: Request): boolean {
  const origin = getRequestOrigin(request);
  return origin.startsWith("https://");
}

function baseCookie(request: Request, maxAge: number): CookieOptions {
  return {
    httpOnly: true,
    secure: cookieSecure(request),
    sameSite: "lax",
    path: "/",
    maxAge,
  };
}

export function applySessionCookie(response: NextResponse, request: Request, session: GoogleSession): void {
  response.cookies.set(SESSION_COOKIE, encryptSession(session), baseCookie(request, SESSION_MAX_AGE));
}

export function clearSessionCookie(response: NextResponse, request: Request): void {
  response.cookies.set(SESSION_COOKIE, "", { ...baseCookie(request, 0), maxAge: 0 });
}

export function applyStateCookie(response: NextResponse, request: Request, state: string): void {
  response.cookies.set(STATE_COOKIE, state, baseCookie(request, STATE_MAX_AGE));
}

export function clearStateCookie(response: NextResponse, request: Request): void {
  response.cookies.set(STATE_COOKIE, "", { ...baseCookie(request, 0), maxAge: 0 });
}

export function createOauthState(): string {
  return randomBytes(24).toString("base64url");
}

export function statesMatch(expected: string | undefined, received: string | null): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export async function readStoredSession(): Promise<GoogleSession | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  return decryptSession(raw);
}

export async function readStoredState(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(STATE_COOKIE)?.value;
}

async function refreshAccessToken(session: GoogleSession): Promise<GoogleSession | null> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret || !session.refresh_token) return null;

  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: session.refresh_token,
    grant_type: "refresh_token",
  });

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!response.ok) return null;
  const data = (await response.json()) as {
    access_token?: string;
    expires_in?: number;
    refresh_token?: string;
    scope?: string;
  };
  if (!data.access_token) return null;
  return {
    ...session,
    access_token: data.access_token,
    refresh_token: data.refresh_token || session.refresh_token,
    expires_at: Date.now() + Math.max(30, data.expires_in ?? 3600) * 1000,
    scopes: data.scope || session.scopes || "",
  };
}

export async function getLiveSession(): Promise<{ session: GoogleSession; refreshed: boolean } | null> {
  if (!isGoogleConfigured()) return null;
  const current = await readStoredSession();
  if (!current) return null;
  if (current.expires_at - TOKEN_SKEW_MS > Date.now()) {
    return { session: current, refreshed: false };
  }
  const refreshed = await refreshAccessToken(current);
  if (!refreshed) return null;
  return { session: refreshed, refreshed: true };
}

export async function googleFetch(
  session: GoogleSession,
  url: string,
  init?: RequestInit,
): Promise<{ response: Response; session: GoogleSession; refreshed: boolean }> {
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${session.access_token}`);
  let response = await fetch(url, { ...init, headers });
  if (response.status !== 401) {
    return { response, session, refreshed: false };
  }
  const refreshed = await refreshAccessToken(session);
  if (!refreshed) {
    return { response, session, refreshed: false };
  }
  const retryHeaders = new Headers(init?.headers);
  retryHeaders.set("Authorization", `Bearer ${refreshed.access_token}`);
  response = await fetch(url, { ...init, headers: retryHeaders });
  return { response, session: refreshed, refreshed: true };
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function classifyKind(title: string): CalendarEvent["kind"] {
  const lower = title.toLowerCase();
  if (/exam|examen|partiel|contrôle|controle|quiz/.test(lower)) return "exam";
  if (/deadline|rendu|due|à rendre|a rendre|devoir/.test(lower)) return "deadline";
  return "event";
}

function localDateParts(iso: string): { date: string; time: string } {
  const value = new Date(iso);
  if (Number.isNaN(value.getTime())) {
    return { date: iso.slice(0, 10), time: iso.slice(11, 16) };
  }
  return {
    date: `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`,
    time: `${pad(value.getHours())}:${pad(value.getMinutes())}`,
  };
}

export function mapGoogleCalendarEvents(
  items: Array<{
    id?: string;
    summary?: string;
    description?: string;
    start?: { date?: string; dateTime?: string };
  }>,
): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const item of items) {
    const title = (item.summary ?? "").trim() || "Sans titre";
    let date = "";
    let time = "";
    if (item.start?.dateTime) {
      const parts = localDateParts(item.start.dateTime);
      date = parts.date;
      time = parts.time;
    } else if (item.start?.date) {
      date = item.start.date;
    }
    if (!date) continue;
    events.push({
      id: `gcal:${item.id || `${date}-${title}`}`,
      title,
      date,
      time,
      notes: (item.description ?? "").trim(),
      kind: classifyKind(title),
    });
  }
  return events;
}

function headerValue(
  headers: Array<{ name?: string; value?: string }> | undefined,
  name: string,
): string {
  const match = headers?.find((header) => header.name?.toLowerCase() === name.toLowerCase());
  return match?.value?.trim() ?? "";
}

export function mapGmailMessage(payload: {
  id?: string;
  snippet?: string;
  payload?: { headers?: Array<{ name?: string; value?: string }> };
}): GoogleEmailMessage | null {
  if (!payload.id) return null;
  return {
    id: payload.id,
    from: headerValue(payload.payload?.headers, "From"),
    subject: headerValue(payload.payload?.headers, "Subject"),
    date: headerValue(payload.payload?.headers, "Date"),
    snippet: (payload.snippet ?? "").trim(),
  };
}
