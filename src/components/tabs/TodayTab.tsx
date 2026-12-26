"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { daysUntil, formatLongDate, formatShortDate, greetingForHour, todayKey, uid } from "@/lib/dates";
import { moodLabel, t } from "@/lib/i18n";
import { downloadIcs, mergeEvents, parseIcs } from "@/lib/ics";
import { dailyReflection, MENTORS, pickLine, pickQuote } from "@/lib/mentors";
import type { CalendarEvent, Mood, Priority } from "@/lib/types";
import { EmailTriagePanel } from "../EmailTriagePanel";
import { GoogleConnectCard } from "../GoogleConnectCard";
import { ManualOptions } from "../ManualOptions";
import { Card, GhostButton, GoldButton, PrimaryButton, QuoteText, SectionTitle } from "../ui";

const MOODS: Mood[] = ["serene", "overwhelmed", "revision", "tired", "motivated"];

function countdownLabel(date: string, lang: "fr" | "en"): string {
  const n = daysUntil(date);
  if (n === 0) return t(lang, "countdownToday");
  if (n === 1) return t(lang, "countdownTomorrow");
  if (n < 0) return t(lang, "countdownPast");
  return t(lang, "countdownIn", { n });
}

export function TodayTab({
  onToast,
  onConnectCalendar,
}: {
  onToast: (msg: string) => void;
  onConnectCalendar: () => void;
}) {
  const { state, setState, patch } = usePhilia();
  const { ready: googleReady, status: googleStatus, syncCalendar } = useGoogle();
  const lang = state.lang;
  const today = todayKey();
  const priorities = state.prioritiesByDate[today] ?? [];
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState(today);
  const [eventTime, setEventTime] = useState("09:00");
  const [eventKind, setEventKind] = useState<CalendarEvent["kind"]>("event");
  const fileRef = useRef<HTMLInputElement>(null);
  const [syncingGoogle, setSyncingGoogle] = useState(false);

  useEffect(() => {
    if (!googleReady || !googleStatus.connected) return;
    void syncCalendar();
  }, [googleReady, googleStatus.connected, syncCalendar]);

  const openCount = priorities.filter((p) => !p.done).length;
  const quote = useMemo(
    () => pickQuote(state.mentorId, lang, today.length + openCount + (state.mood?.length ?? 0)),
    [state.mentorId, lang, today, openCount, state.mood],
  );
  const reflection = dailyReflection(state.mentorId, lang, state.mood, openCount);
  const upcoming = [...state.events]
    .filter((event) => daysUntil(event.date) >= 0)
    .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`));

  function setPriorities(next: Priority[]) {
    setState((prev) => ({
      ...prev,
      prioritiesByDate: { ...prev.prioritiesByDate, [today]: next },
    }));
  }

  function addPriority(text: string) {
    const clean = text.trim();
    if (!clean) return;
    if (priorities.length >= 3) {
      onToast(t(lang, "priorityFull"));
      return;
    }
    setPriorities([...priorities, { id: uid("pri"), text: clean, done: false }]);
    setDraft("");
  }

  function completePriority(id: string) {
    const next = priorities.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item,
    );
    setPriorities(next);
    const item = next.find((p) => p.id === id);
    if (item?.done) {
      onToast(pickLine(MENTORS[state.mentorId].complete[lang]));
    }
  }

  function movePriority(index: number, dir: -1 | 1) {
    const target = index + dir;
    if (target < 0 || target >= priorities.length) return;
    const next = [...priorities];
    const [item] = next.splice(index, 1);
    next.splice(target, 0, item);
    setPriorities(next);
  }

  return (
    <div className="fade-in space-y-4 px-4 pb-28">
      <header>
        <p className="text-sm uppercase tracking-[0.16em] text-muted">
          {formatLongDate(new Date(), lang)}
        </p>
        <h1 className="serif mt-1 text-[2.15rem] leading-none">
          {greetingForHour(new Date().getHours(), lang)}, {state.name || t(lang, "greetingFallback")}
        </h1>
      </header>

      <Card>
        <p className="mb-3 text-sm text-muted">{t(lang, "moodTitle")}</p>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((mood) => (
            <button
              key={mood}
              className={`chip text-sm ${state.mood === mood ? "chip-active" : ""}`}
              onClick={() => patch({ mood, moodDate: today })}
            >
              {moodLabel(lang, mood)}
            </button>
          ))}
        </div>
      </Card>

      <Card className="bg-[var(--gold-soft)]">
        <p className="text-xs uppercase tracking-[0.14em] text-muted">
          {MENTORS[state.mentorId].short[lang]}
        </p>
        <p className="serif mt-2 text-[1.45rem] leading-snug">
          <QuoteText text={quote.text} lang={lang} />
        </p>
        <p className="mt-3 leading-relaxed text-muted">{reflection}</p>
      </Card>

      <Card>
        <div className="mb-3 flex items-center justify-between gap-3">
          <SectionTitle>{t(lang, "priorities")}</SectionTitle>
          {priorities.length > 0 && (
            <button className="btn btn-ghost min-h-10 px-3 text-sm" onClick={() => setPriorities([])}>
              {t(lang, "clear")}
            </button>
          )}
        </div>
        <div className="mb-3 flex gap-2">
          <input
            className="field"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t(lang, "priorityPlaceholder")}
            onKeyDown={(e) => {
              if (e.key === "Enter") addPriority(draft);
            }}
          />
          <PrimaryButton onClick={() => addPriority(draft)}>{t(lang, "add")}</PrimaryButton>
        </div>
        {priorities.length === 0 && <p className="text-sm text-muted">{t(lang, "noPriorities")}</p>}
        <ul className="space-y-2">
          {priorities.map((item, index) => (
            <li key={item.id} className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-3">
              {editing === item.id ? (
                <div className="flex gap-2">
                  <input
                    className="field"
                    value={editText}
                    onChange={(e) => setEditText(e.target.value)}
                  />
                  <GhostButton
                    onClick={() => {
                      setPriorities(
                        priorities.map((p) =>
                          p.id === item.id ? { ...p, text: editText.trim() || p.text } : p,
                        ),
                      );
                      setEditing(null);
                    }}
                  >
                    {t(lang, "save")}
                  </GhostButton>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <button
                    className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-lg font-bold ${
                      item.done ? "check-done" : "border-[var(--line)]"
                    }`}
                    onClick={() => completePriority(item.id)}
                    aria-label={t(lang, "done")}
                  >
                    {item.done ? "✓" : ""}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`leading-snug ${item.done ? "text-muted line-through" : ""}`}>
                      {item.text}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        className="btn btn-ghost min-h-10 min-w-10 px-3"
                        onClick={() => movePriority(index, -1)}
                        aria-label="Monter"
                      >
                        ↑
                      </button>
                      <button
                        className="btn btn-ghost min-h-10 min-w-10 px-3"
                        onClick={() => movePriority(index, 1)}
                        aria-label="Descendre"
                      >
                        ↓
                      </button>
                      <button
                        className="btn btn-ghost min-h-10 px-3 text-sm"
                        onClick={() => {
                          setEditing(item.id);
                          setEditText(item.text);
                        }}
                      >
                        {t(lang, "edit")}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card className={upcoming.length === 0 ? "bg-[var(--gold-soft)]" : ""}>
        <SectionTitle>{t(lang, "connectGoogle")}</SectionTitle>
        <div className="mt-3">
          <GoogleConnectCard lang={lang} onToast={onToast} />
        </div>
        {googleStatus.connected && (
          <GoldButton
            className="mt-3 w-full"
            disabled={syncingGoogle}
            onClick={async () => {
              setSyncingGoogle(true);
              const result = await syncCalendar();
              setSyncingGoogle(false);
              onToast(result.ok ? t(lang, "imported", { n: result.count }) : t(lang, "calendarSyncFailed"));
            }}
          >
            {syncingGoogle ? t(lang, "syncing") : t(lang, "googleSyncCalendar")}
          </GoldButton>
        )}
        <GhostButton className="mt-3 w-full" onClick={onConnectCalendar}>
          {t(lang, "moreManualOptions")}
        </GhostButton>
      </Card>

      <Card>
        <SectionTitle>{t(lang, "agenda")}</SectionTitle>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <input
            className="field col-span-2"
            value={eventTitle}
            onChange={(e) => setEventTitle(e.target.value)}
            placeholder={t(lang, "eventTitle")}
          />
          <label className="text-sm text-muted">
            {t(lang, "eventDate")}
            <input
              className="field mt-1"
              type="date"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />
          </label>
          <label className="text-sm text-muted">
            {t(lang, "eventTime")}
            <input
              className="field mt-1"
              type="time"
              value={eventTime}
              onChange={(e) => setEventTime(e.target.value)}
            />
          </label>
          <select
            className="field col-span-2"
            value={eventKind}
            onChange={(e) => setEventKind(e.target.value as CalendarEvent["kind"])}
          >
            <option value="event">{t(lang, "kindEvent")}</option>
            <option value="exam">{t(lang, "kindExam")}</option>
            <option value="deadline">{t(lang, "kindDeadline")}</option>
          </select>
        </div>
        <PrimaryButton
          className="mt-3 w-full"
          onClick={() => {
            if (!eventTitle.trim() || !eventDate) return;
            setState((prev) => ({
              ...prev,
              events: [
                ...prev.events,
                {
                  id: uid("evt"),
                  title: eventTitle.trim(),
                  date: eventDate,
                  time: eventTime,
                  notes: "",
                  kind: eventKind,
                },
              ],
            }));
            setEventTitle("");
          }}
        >
          {t(lang, "add")}
        </PrimaryButton>
        <ManualOptions title={t(lang, "moreManualOptions")}>
          <GhostButton className="w-full" onClick={() => fileRef.current?.click()}>
            {t(lang, "importIcs")}
          </GhostButton>
          <input
            ref={fileRef}
            type="file"
            accept=".ics,text/calendar"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const text = await file.text();
              const imported = parseIcs(text);
              setState((prev) => ({ ...prev, events: mergeEvents(prev.events, imported) }));
              onToast(t(lang, "imported", { n: imported.length }));
              e.target.value = "";
            }}
          />
        </ManualOptions>
        <ul className="mt-4 space-y-2">
          {upcoming.length === 0 && <p className="text-sm text-muted">{t(lang, "noEvents")}</p>}
          {upcoming.map((event) => (
            <li key={event.id} className="rounded-2xl border border-[var(--line)] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{event.title}</p>
                  <p className="text-sm text-muted">
                    {formatShortDate(event.date, lang)}
                    {event.time ? ` · ${event.time}` : ""} · {countdownLabel(event.date, lang)}
                  </p>
                </div>
                <button
                  className="btn btn-ghost min-h-10 px-3 text-sm"
                  onClick={() =>
                    setState((prev) => ({
                      ...prev,
                      events: prev.events.filter((item) => item.id !== event.id),
                    }))
                  }
                >
                  {t(lang, "delete")}
                </button>
              </div>
              <GhostButton className="mt-2 w-full" onClick={() => downloadIcs(event)}>
                {t(lang, "exportIcs")}
              </GhostButton>
            </li>
          ))}
        </ul>
      </Card>

      <EmailTriagePanel onToast={onToast} onAddPriority={addPriority} />
    </div>
  );
}
