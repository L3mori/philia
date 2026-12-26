export interface ParsedMail {
  from: string;
  subject: string;
  date: string;
  body: string;
}

function decodeQuotedPrintable(input: string): string {
  return input
    .replace(/=\r?\n/g, "")
    .replace(/=([0-9A-Fa-f]{2})/g, (_, hex: string) =>
      String.fromCharCode(Number.parseInt(hex, 16)),
    );
}

function headerValue(block: string, name: string): string {
  const match = new RegExp(`^${name}:\\s*(.*(?:\\n[ \\t].*)*)`, "im").exec(block);
  return match?.[1]?.replace(/\n[ \t]/g, " ").trim() ?? "";
}

export function parseEml(raw: string): ParsedMail {
  const normalized = raw.replace(/\r\n/g, "\n");
  const split = normalized.split(/\n\n/);
  const headers = split[0] ?? "";
  const body = decodeQuotedPrintable(split.slice(1).join("\n\n")).trim();
  return {
    from: headerValue(headers, "From") || headerValue(headers, "De"),
    subject: headerValue(headers, "Subject") || headerValue(headers, "Objet"),
    date: headerValue(headers, "Date"),
    body: body || normalized.trim(),
  };
}

export function splitMailbox(raw: string): ParsedMail[] {
  const text = raw.replace(/\r\n/g, "\n").trim();
  if (!text) return [];

  const looksLikeEml = /^(from|de|subject|objet|mime-version|content-type):/im.test(text);
  const chunks = text
    .split(/\n(?=(?:From|De)\s*:)/i)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const source = chunks.length > 1 ? chunks : [text];
  return source.slice(0, 12).map((chunk) => (looksLikeEml || /^(from|de|subject|objet):/im.test(chunk) ? parseEml(chunk) : {
    from: "",
    subject: chunk.split("\n")[0]?.slice(0, 80) ?? "",
    date: "",
    body: chunk,
  }));
}
