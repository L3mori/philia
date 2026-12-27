import { withBasePath } from "./base-path";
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
  try {
    const response = await fetch(withBasePath("/api/email-reply"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(options),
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
          subject: data.subject,
          body: data.body,
          mode: data.mode === "gateway" ? "gateway" : "local",
        };
      }
    }
  } catch {
    // Static hosting or a network error: stay on-device.
  }
  const local = localPhilosopherReply(options);
  return { ...local, mode: "local" };
}
