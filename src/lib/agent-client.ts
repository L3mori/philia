import { withBasePath } from "./base-path";
import { localAgentReply } from "./agent-local";
import { sanitizeActions } from "./agent-actions";
import { resolveReplyLang } from "./agent-prompts";
import type {
  AgentAction,
  AgentClientContext,
  AgentMode,
  AgentRequestMessage,
  Lang,
  MentorId,
  Tonality,
} from "./types";
import { applyTonality } from "./tonality";
import { cleanHumanTextOrFallback } from "./clean-human-text";

export interface AgentTurnResult {
  reply: string;
  actions: AgentAction[];
  mode: AgentMode;
}

export async function askPhilosopherAgent(options: {
  philosopherId: MentorId;
  messages: AgentRequestMessage[];
  language: Lang;
  clientContext: AgentClientContext;
  tonality?: Tonality;
}): Promise<AgentTurnResult> {
  const lastUser = [...options.messages].reverse().find((message) => message.role === "user")?.text ?? "";
  const language = resolveReplyLang(options.language, lastUser);
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(withBasePath("/api/agent"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      signal: controller.signal,
      body: JSON.stringify({
        philosopherId: options.philosopherId,
        messages: options.messages,
        language,
        clientContext: options.clientContext,
        tonality: options.tonality ?? "doux",
      }),
    });
    if (response.ok) {
      const data = (await response.json()) as {
        ok?: boolean;
        reply?: string;
        actions?: AgentAction[];
        mode?: AgentMode;
      };
      if (data.ok && data.reply?.trim()) {
        return {
          reply: cleanHumanTextOrFallback(data.reply, data.reply),
          actions: sanitizeActions(data.actions, {
            now: options.clientContext.now,
            timezone: options.clientContext.timezone,
            sourceText: lastUser,
          }),
          mode: data.mode === "gateway" ? "gateway" : "local",
        };
      }
    }
  } catch {
    // Static hosting or a network error: stay in character locally.
  } finally {
    window.clearTimeout(timer);
  }

  const local = localAgentReply({
    mentorId: options.philosopherId,
    lang: language,
    messages: options.messages,
    context: options.clientContext,
  });
  return {
    ...local,
    reply: cleanHumanTextOrFallback(applyTonality(local.reply, options.tonality ?? "doux", language), local.reply),
    actions: sanitizeActions(local.actions, {
      now: options.clientContext.now,
      timezone: options.clientContext.timezone,
      sourceText: lastUser,
    }),
    mode: "local",
  };
}
