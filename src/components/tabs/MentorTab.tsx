"use client";

import { useEffect, useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { uid } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { askOptionalLlm } from "@/lib/llm";
import { localMentorReply, MENTOR_ORDER, MENTORS, type ChatTopic } from "@/lib/mentors";
import type { MentorId } from "@/lib/types";
import { Card, GoldButton } from "../ui";

const CHIPS: { topic: ChatTopic; key: "chipProcrastination" | "chipExam" | "chipTime" | "chipPerspective" | "chipQuote" }[] = [
  { topic: "procrastination", key: "chipProcrastination" },
  { topic: "exam", key: "chipExam" },
  { topic: "time", key: "chipTime" },
  { topic: "perspective", key: "chipPerspective" },
  { topic: "quote", key: "chipQuote" },
];

export function MentorTab({ onToast }: { onToast: (msg: string) => void }) {
  const { state, setState, patch } = usePhilia();
  const lang = state.lang;
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const mentor = MENTORS[state.mentorId];
  useEffect(() => {
    if (state.chat.length === 0) return;
    const id = window.setTimeout(() => {
      window.scrollTo({
        top: document.documentElement.scrollHeight,
        behavior: "smooth",
      });
    }, 80);
    return () => window.clearTimeout(id);
  }, [state.chat.length, busy]);

  async function send(text: string, topic?: ChatTopic) {
    const clean = text.trim();
    if (!clean || busy) return;
    setBusy(true);
    const userMsg = {
      id: uid("msg"),
      role: "user" as const,
      text: clean,
      at: new Date().toISOString(),
      mentorId: state.mentorId,
    };
    setState((prev) => ({ ...prev, chat: [...prev.chat, userMsg] }));
    setDraft("");

    let reply = localMentorReply(state.mentorId, lang, clean, topic);
    const live = await askOptionalLlm({
      settings: state.llm,
      mentorId: state.mentorId,
      lang,
      name: state.name,
      userText: clean,
      purpose: "chat",
    });
    if (live) reply = live;
    else if (state.llm.apiKey) onToast(t(lang, "llmFallback"));

    setState((prev) => ({
      ...prev,
      chat: [
        ...prev.chat,
        {
          id: uid("msg"),
          role: "mentor",
          text: reply,
          at: new Date().toISOString(),
          mentorId: state.mentorId,
        },
      ],
    }));
    setBusy(false);
  }

  return (
    <div className="fade-in flex min-h-[70dvh] flex-col px-4 pb-44">
      <h1 className="serif text-[2.1rem]">{t(lang, "mentor")}</h1>
      <p className="mt-1 text-muted">{mentor.epithet[lang]}</p>

      <div className="mt-3 flex flex-wrap gap-2">
        {MENTOR_ORDER.map((id) => (
          <button
            key={id}
            className={`chip text-sm ${state.mentorId === id ? "chip-active" : ""}`}
            onClick={() => patch({ mentorId: id as MentorId })}
          >
            {MENTORS[id].short[lang]}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {CHIPS.map((chip) => (
          <button
            key={chip.topic}
            className="chip text-sm"
            onClick={() => void send(t(lang, chip.key), chip.topic)}
          >
            {t(lang, chip.key)}
          </button>
        ))}
      </div>

      <div className="mt-4 flex-1 space-y-3">
        {state.chat.length === 0 && (
          <Card>
            <p className="text-muted">{t(lang, "emptyChat")}</p>
          </Card>
        )}
        {state.chat.map((message) => (
          <div
            key={message.id}
            className={`max-w-[92%] rounded-[20px] px-4 py-3 leading-relaxed whitespace-pre-wrap ${
              message.role === "user"
                ? "ml-auto bg-[var(--ink)] text-[var(--bg-elev)]"
                : "card"
            }`}
          >
            {message.role === "mentor" && (
              <p className="mb-1 text-xs uppercase tracking-[0.14em] text-muted">
                {MENTORS[message.mentorId ?? state.mentorId].short[lang]}
              </p>
            )}
            {message.role === "mentor" ? (
              <span className="whitespace-pre-wrap">{message.text}</span>
            ) : (
              message.text
            )}
          </div>
        ))}
      </div>

      <div className="sticky bottom-[84px] mt-4 flex gap-2 bg-[var(--bg)] py-2">
        <input
          className="field"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t(lang, "chatPlaceholder")}
          onKeyDown={(e) => {
            if (e.key === "Enter") void send(draft);
          }}
        />
        <GoldButton onClick={() => void send(draft)} disabled={busy}>
          {t(lang, "send")}
        </GoldButton>
      </div>
    </div>
  );
}
