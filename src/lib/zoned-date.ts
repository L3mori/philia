const DEFAULT_TIMEZONE = "Europe/Paris";

const MONTHS: Record<string, number> = {
  janvier: 1,
  january: 1,
  jan: 1,
  fevrier: 2,
  february: 2,
  feb: 2,
  mars: 3,
  march: 3,
  mar: 3,
  avril: 4,
  april: 4,
  apr: 4,
  mai: 5,
  may: 5,
  juin: 6,
  june: 6,
  jun: 6,
  juillet: 7,
  july: 7,
  jul: 7,
  aout: 8,
  august: 8,
  aug: 8,
  septembre: 9,
  september: 9,
  sep: 9,
  sept: 9,
  octobre: 10,
  october: 10,
  oct: 10,
  novembre: 11,
  november: 11,
  nov: 11,
  decembre: 12,
  december: 12,
  dec: 12,
};

export interface DateAnchor {
  now: Date;
  timeZone: string;
  todayKey: string;
}

function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function resolveTimeZone(value: unknown): string {
  if (typeof value === "string" && value.trim()) {
    try {
      Intl.DateTimeFormat("en-US", { timeZone: value.trim() }).format(new Date());
      return value.trim();
    } catch {
      // Fall through to the default student timezone.
    }
  }
  return DEFAULT_TIMEZONE;
}

export function parseInstant(value: unknown): Date {
  if (typeof value === "string" && value.trim()) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

export function zonedDateKey(timeZone: string, instant = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: resolveTimeZone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const year = parts.find((part) => part.type === "year")?.value ?? "1970";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function addCalendarDays(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  const shifted = new Date(Date.UTC(year, (month ?? 1) - 1, (day ?? 1) + days));
  return shifted.toISOString().slice(0, 10);
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const check = new Date(Date.UTC(year, month - 1, day));
  return check.toISOString().slice(0, 10) === value;
}

export function makeDateAnchor(options?: { now?: unknown; timeZone?: unknown; timezone?: unknown }): DateAnchor {
  const timeZone = resolveTimeZone(options?.timeZone ?? options?.timezone);
  const now = parseInstant(options?.now);
  return { now, timeZone, todayKey: zonedDateKey(timeZone, now) };
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function inferYear(month: number, day: number, todayKey: string, explicitYear?: number): number {
  if (explicitYear) return explicitYear;
  const year = Number(todayKey.slice(0, 4));
  const candidate = `${year}-${pad(month)}-${pad(day)}`;
  return candidate < todayKey ? year + 1 : year;
}

function isoFromParts(year: number, month: number, day: number): string {
  const key = `${year}-${pad(month)}-${pad(day)}`;
  return isIsoDate(key) ? key : "";
}

export function extractExplicitDate(text: string, todayKey: string): string {
  const iso = /\b(20\d{2}-\d{2}-\d{2})\b/.exec(text)?.[1];
  if (iso && isIsoDate(iso)) return iso;

  const named = new RegExp(
    String.raw`\b(\d{1,2})(?:er)?\s+(${Object.keys(MONTHS).join("|")})\.?(?:\s+(20\d{2}))?\b`,
    "i",
  ).exec(fold(text));
  if (named) {
    const day = Number(named[1]);
    const month = MONTHS[named[2]] ?? 0;
    const year = inferYear(month, day, todayKey, named[3] ? Number(named[3]) : undefined);
    const key = isoFromParts(year, month, day);
    if (key) return key;
  }

  const numeric = /\b(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](20\d{2}|\d{2}))?\b/.exec(text);
  if (numeric) {
    const day = Number(numeric[1]);
    const month = Number(numeric[2]);
    const rawYear = numeric[3];
    const year = inferYear(
      month,
      day,
      todayKey,
      rawYear ? Number(rawYear.length === 2 ? `20${rawYear}` : rawYear) : undefined,
    );
    const key = isoFromParts(year, month, day);
    if (key) return key;
  }

  return "";
}

export function resolveRelativeDate(text: string, todayKey: string): string {
  const value = fold(text);
  if (/\b(apres[- ]?demain|day after tomorrow)\b/.test(value)) return addCalendarDays(todayKey, 2);
  if (/\b(demain|tomorrow)\b/.test(value)) return addCalendarDays(todayKey, 1);
  if (/\b(aujourd'?hui|today)\b/.test(value)) return todayKey;
  return "";
}

export function resolveMentionedDate(text: string, todayKey: string): string {
  return extractExplicitDate(text, todayKey) || resolveRelativeDate(text, todayKey);
}

function extractCandidateDate(value: string, todayKey: string, timeZone: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (isIsoDate(trimmed)) return trimmed;
  const instant = new Date(trimmed);
  if (!Number.isNaN(instant.getTime()) && /\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    return zonedDateKey(timeZone, instant);
  }
  return extractExplicitDate(trimmed, todayKey) || resolveRelativeDate(trimmed, todayKey);
}

export function sanitizeSuggestedDate(options: {
  candidate?: string | null;
  sourceText: string;
  anchor: DateAnchor;
}): string {
  const mentioned = resolveMentionedDate(options.sourceText, options.anchor.todayKey);
  const candidate = extractCandidateDate(options.candidate ?? "", options.anchor.todayKey, options.anchor.timeZone);

  if (mentioned) {
    if (!candidate) return mentioned;
    const explicit = extractExplicitDate(options.sourceText, options.anchor.todayKey);
    if (explicit) return explicit;
    return mentioned;
  }

  if (!candidate) return "";
  const staleCutoff = addCalendarDays(options.anchor.todayKey, -14);
  const year = candidate.slice(0, 4);
  if (candidate < staleCutoff && !options.sourceText.includes(candidate) && !options.sourceText.includes(year)) {
    return "";
  }
  return candidate;
}

export function sanitizeDueDate(options: {
  candidate?: string | null;
  sourceText: string;
  anchor: DateAnchor;
}): string | undefined {
  const sanitized = sanitizeSuggestedDate(options);
  return sanitized || undefined;
}
