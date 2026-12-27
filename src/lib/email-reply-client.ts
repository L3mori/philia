import { withBasePath } from "./base-path";
import { cleanHumanTextOrFallback } from "./clean-human-text";
import { localPhilosopherReply } from "./email-reply";
import type { Lang, MentorId, Tonality } from "./types";

export async function draftPhilosopherReply(options: {
  from: string;
  subject: string;
  body: string;
  philosopherId: MentorId;
  lang: Lang;
  name: string;
  tonality?: Tonality;
}): Promise<{ subject: string; body: string; mode: "gateway" | "local" }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(withBasePath("/api/email-reply"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options),
      signal: controller.signal,
    });
    if (response.ok) {
      const data = (await response.json()) as {
        ok?: boolean;
        mode?: "gateway" | "local";
        subject?: string;
        body?: string;
      };
      if (data.ok && data.subject && data.body) {
        return {
          subject: cleanHumanTextOrFallback(data.subject, data.subject),
          body: cleanHumanTextOrFallback(data.body, data.body),
          mode: data.mode === "gateway" ? "gateway" : "local",
        };
      }
    }
  } catch {
    // Static hosting or a network error: stay on-device.
  } finally {
    window.clearTimeout(timer);
  }
  const local = localPhilosopherReply(options);
  return {
    subject: cleanHumanTextOrFallback(local.subject, local.subject),
    body: cleanHumanTextOrFallback(local.body, local.body),
    mode: "local",
  };
}
