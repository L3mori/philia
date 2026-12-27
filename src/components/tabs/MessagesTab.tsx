"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { applyAgentActions } from "@/lib/agent-actions";
import { askPhilosopherAgent } from "@/lib/agent-client";
import { formatChatPreviewTime, formatChatTime, uid } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { MENTOR_ORDER, MENTORS } from "@/lib/mentors";
import { getClientState } from "@/lib/store";
import type { ChatMessage, MentorId } from "@/lib/types";
import { ActionCards } from "../ActionCards";
import { PhilosopherAvatar } from "../PhilosopherAvatar";
import { ChevronLeft, Send } from "lucide-react";
import { Icon } from "../icons";
import { TonalityPicker } from "../TonalityPicker";
import { GhostButton } from "../ui";

export function MessagesTab({
  onToast,
  threadId,
  onOpenThread,
  pendingPrompt,
  onPendingConsumed,
}: {
  onToast: (msg: string) => void;
  threadId: MentorId | null;
  onOpenThread: (id: MentorId | null) => void;
  pendingPrompt: string;
  onPendingConsumed: () => void;
}) {
  const { state, setState } = usePhilia();
  const lang = state.lang;
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const consumedRef = useRef("");

  const contacts = useMemo(() => {
    return MENTOR_ORDER.map((id) => {
      const thread = state.chats[id] ?? [];
      const last = thread[thread.length - 1];
      return { id, last };
    });
  }, [state.chats]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [threadId, state.chats, busy]);

  async function send(text: string, mentorId: MentorId) {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    const userMsg: ChatMessage = {
      id: uid("msg"),
      role: "user",
      text: clean,
      at: new Date().toISOString(),
      mentorId,
    };
    const current = getClientState();
    const history = [...(current.chats[mentorId] ?? []), userMsg];
    setState((prev) => ({
      ...prev,
      chats: { ...prev.chats, [mentorId]: history },
    }));
    setDraft("");

    const result = await askPhilosopherAgent({
      philosopherId: mentorId,
      messages: history.map((message) => ({ role: message.role, text: message.text })),
      language: current.lang,
      tonality: current.tonality,
      clientContext: {
        name: current.name,
        tasks: current.tasks,
        events: current.events,
        now: new Date().toISOString(),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris",
      },
    });

    setState((prev) => {
      const withActions = applyAgentActions(prev, result.actions);
      const thread = withActions.chats[mentorId] ?? [];
      return {
        ...withActions,
        chats: {
          ...withActions.chats,
          [mentorId]: [
            ...thread,
            {
              id: uid("msg"),
              role: "mentor",
              text: result.reply,
              at: new Date().toISOString(),
              mentorId,
              actions: result.actions,
            },
          ],
        },
      };
    });
    setBusy(false);
  }

  useEffect(() => {
    if (!pendingPrompt) {
      consumedRef.current = "";
      return;
    }
    if (!threadId || consumedRef.current === pendingPrompt) return;
    consumedRef.current = pendingPrompt;
    onPendingConsumed();
    void send(pendingPrompt, threadId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threadId, pendingPrompt]);

  if (!threadId) {
    return (
      <div className="fade-in px-4 pb-28">
        <h1 className="text-[1.85rem] font-semibold tracking-tight">{t(lang, "messages")}</h1>
        <ul className="hairline-list mt-4">
          {contacts.map(({ id, last }) => {
            const mentor = MENTORS[id];
            return (
              <li key={id}>
                <button
                  className="flex w-full items-center gap-3 py-3 text-left"
                  onClick={() => {
                    onOpenThread(id);
                  }}
                >
                  <PhilosopherAvatar mentorId={id} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold">{mentor.short[lang]}</span>
                      <span className="text-xs text-muted">
                        {last ? formatChatPreviewTime(last.at, lang) : ""}
                      </span>
                    </span>
                    <span className="mt-0.5 block truncate text-sm text-muted">
                      {last?.text || mentor.epithet[lang]}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const mentor = MENTORS[threadId];
  const thread = state.chats[threadId] ?? [];

  return (
    <div className="fade-in flex min-h-[calc(100dvh-88px)] flex-col px-4 pb-28">
      <div className="mb-3 flex items-center gap-3">
        <GhostButton className="min-w-11 px-3" onClick={() => onOpenThread(null)} aria-label={t(lang, "back")}>
          <Icon icon={ChevronLeft} size={20} />
        </GhostButton>
        <PhilosopherAvatar mentorId={threadId} size={40} />
        <div className="min-w-0">
          <p className="font-semibold">{mentor.short[lang]}</p>
          <p className="truncate text-sm text-muted">{busy ? t(lang, "typing") : mentor.epithet[lang]}</p>
        </div>
      </div>

      <div className="mb-3">
        <TonalityPicker
          lang={lang}
          value={state.tonality}
          onChange={(tonality) => setState((prev) => ({ ...prev, tonality }))}
        />
      </div>

      <div className="flex flex-1 flex-col justify-end space-y-3">
        {thread.length === 0 && (
          <p className="rounded-2xl bg-[var(--bg-elev)] px-4 py-3 text-sm text-muted">{t(lang, "emptyChat")}</p>
        )}
        {thread.map((message) => (
          <div key={message.id} className={`max-w-[86%] ${message.role === "user" ? "ml-auto" : ""}`}>
            <div
              className={`px-4 py-3 leading-relaxed whitespace-pre-wrap ${
                message.role === "user" ? "bubble-user" : "bubble-mentor"
              }`}
            >
              {message.text}
            </div>
            {message.role === "mentor" && message.actions && (
              <ActionCards lang={lang} actions={message.actions} onToast={onToast} />
            )}
            <p className={`mt-1 text-[11px] text-muted ${message.role === "user" ? "text-right" : ""}`}>
              {formatChatTime(message.at, lang)}
            </p>
          </div>
        ))}
        {busy && (
          <div className="bubble-mentor inline-flex items-center gap-1 px-4 py-3">
            <span className="typing-dot" />
            <span className="typing-dot" />
            <span className="typing-dot" />
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {[t(lang, "promptPlanDay"), t(lang, "promptSplitRevision"), t(lang, "promptWiseStart")].map((label) => (
          <button key={label} className="quiet-link text-sm" disabled={busy} onClick={() => void send(label, threadId)}>
            {label}
          </button>
        ))}
      </div>

      <div className="sticky bottom-[calc(env(safe-area-inset-bottom)+8px)] mt-3 flex gap-2 bg-[var(--bg)] py-2">
        <input
          className="field"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t(lang, "chatPlaceholder")}
          onKeyDown={(e) => {
            if (e.key === "Enter") void send(draft, threadId);
          }}
        />
        <button className="btn btn-primary" disabled={busy} onClick={() => void send(draft, threadId)}>
          <Icon icon={Send} size={18} />
          {t(lang, "send")}
        </button>
      </div>
    </div>
  );
}
