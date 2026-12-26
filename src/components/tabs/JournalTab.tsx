"use client";

import { useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { formatShortDate, todayKey, tomorrowKey, uid } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { sortJournalLines } from "@/lib/journal";
import { MENTORS, pickLine, pickQuote } from "@/lib/mentors";
import { Card, GhostButton, GoldButton, QuoteText, SectionTitle } from "../ui";

export function JournalTab({ onToast }: { onToast: (msg: string) => void }) {
  const { state, setState } = usePhilia();
  const lang = state.lang;
  const [raw, setRaw] = useState("");
  const [promoted, setPromoted] = useState<string[]>([]);
  const latest = state.journals[0];
  const quote = pickQuote(state.mentorId, lang, (latest?.id.length ?? 3) + 11);
  const closing = pickLine(MENTORS[state.mentorId].journalClose[lang], latest?.raw.length ?? 4);

  function promote(task: string) {
    const day = tomorrowKey();
    setState((prev) => {
      const current = prev.prioritiesByDate[day] ?? [];
      if (current.length >= 3) return prev;
      return {
        ...prev,
        prioritiesByDate: {
          ...prev.prioritiesByDate,
          [day]: [...current, { id: uid("pri"), text: task, done: false }],
        },
      };
    });
    setPromoted((prev) => [...prev, task]);
    onToast(t(lang, "promoted"));
  }

  return (
    <div className="fade-in space-y-4 px-4 pb-28">
      <h1 className="serif text-[2.1rem]">{t(lang, "journalTitle")}</h1>
      <p className="text-muted">{t(lang, "journalHint")}</p>

      <Card>
        <textarea
          className="field"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder={t(lang, "journalPlaceholder")}
        />
        <GoldButton
          className="mt-3 w-full"
          onClick={() => {
            if (!raw.trim()) return;
            const sorted = sortJournalLines(raw);
            setState((prev) => ({
              ...prev,
              journals: [
                {
                  id: uid("jnl"),
                  date: todayKey(),
                  raw,
                  ...sorted,
                },
                ...prev.journals,
              ],
            }));
            setRaw("");
          }}
        >
          {t(lang, "sortJournal")}
        </GoldButton>
      </Card>

      {latest && (
        <>
          <Card>
            <SectionTitle>{t(lang, "tasksTomorrow")}</SectionTitle>
            <ul className="mt-3 space-y-2">
              {latest.tasks.length === 0 && <li className="text-sm text-muted">—</li>}
              {latest.tasks.map((task) => (
                <li key={task} className="rounded-2xl bg-[var(--bg)] p-3">
                  <p>{task}</p>
                  <GhostButton
                    className="mt-2 w-full"
                    disabled={promoted.includes(task)}
                    onClick={() => promote(task)}
                  >
                    {promoted.includes(task) ? t(lang, "promoted") : t(lang, "promote")}
                  </GhostButton>
                </li>
              ))}
            </ul>
          </Card>
          <Card>
            <SectionTitle>{t(lang, "ideasNotes")}</SectionTitle>
            <ul className="mt-3 list-disc space-y-1 pl-5">
              {latest.ideas.length === 0 && <li className="text-sm text-muted">—</li>}
              {latest.ideas.map((idea) => (
                <li key={idea}>{idea}</li>
              ))}
            </ul>
          </Card>
          <Card>
            <SectionTitle>{t(lang, "reflections")}</SectionTitle>
            <ul className="mt-3 space-y-2">
              {latest.reflections.length === 0 && <li className="text-sm text-muted">—</li>}
              {latest.reflections.map((item) => (
                <li key={item} className="leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </Card>
          <Card className="bg-[var(--gold-soft)]">
            <p className="text-xs uppercase tracking-[0.14em] text-muted">
              {MENTORS[state.mentorId].short[lang]}
            </p>
            <p className="serif mt-2 text-[1.4rem] leading-snug">
              <QuoteText text={quote.text} lang={lang} />
            </p>
            <p className="mt-3 text-muted">{closing}</p>
          </Card>
        </>
      )}

      <Card>
        <SectionTitle>{t(lang, "history")}</SectionTitle>
        {state.journals.length === 0 && (
          <p className="mt-2 text-sm text-muted">{t(lang, "noHistory")}</p>
        )}
        <ul className="mt-3 space-y-2">
          {state.journals.slice(0, 8).map((entry) => (
            <li key={entry.id} className="rounded-2xl border border-[var(--line)] p-3">
              <p className="text-sm text-muted">{formatShortDate(entry.date, lang)}</p>
              <p className="mt-1 line-clamp-3 text-sm">{entry.raw}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
