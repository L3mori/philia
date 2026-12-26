"use client";

import { useEffect, useMemo, useState } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { daysUntil, formatLongDate, formatShortDate, greetingForHour, uid } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { MENTORS } from "@/lib/mentors";
import type { MentorId } from "@/lib/types";
import { GoogleConnectCard } from "../GoogleConnectCard";
import { PhilosopherAvatar } from "../PhilosopherAvatar";
import { Card, PrimaryButton, SectionTitle } from "../ui";

export function TodayTab({
  onToast,
  onAskPhilosopher,
}: {
  onToast: (msg: string) => void;
  onAskPhilosopher: (prompt: string, mentorId?: MentorId) => void;
}) {
  const { state, setState } = usePhilia();
  const { ready: googleReady, status: googleStatus, syncCalendar } = useGoogle();
  const lang = state.lang;
  const [draft, setDraft] = useState("");
  const [taskDraft, setTaskDraft] = useState("");
  const mentor = MENTORS[state.mentorId];

  useEffect(() => {
    if (!googleReady || !googleStatus.connected) return;
    void syncCalendar();
  }, [googleReady, googleStatus.connected, syncCalendar]);

  const upcoming = useMemo(
    () =>
      [...state.events]
        .filter((event) => daysUntil(event.date) >= 0)
        .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
        .slice(0, 4),
    [state.events],
  );
  const openTasks = state.tasks.filter((task) => !task.done);
  const doneTasks = state.tasks.filter((task) => task.done).slice(0, 3);

  function addTask() {
    const title = taskDraft.trim();
    if (!title) return;
    setState((prev) => ({
      ...prev,
      tasks: [{ id: uid("task"), title, done: false }, ...prev.tasks],
    }));
    setTaskDraft("");
  }

  function toggleTask(id: string) {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    }));
  }

  return (
    <div className="fade-in space-y-4 px-4 pb-28">
      <header>
        <p className="text-sm text-muted">{formatLongDate(new Date(), lang)}</p>
        <h1 className="serif mt-1 text-[2.2rem] leading-none">
          {greetingForHour(new Date().getHours(), lang)}, {state.name || t(lang, "greetingFallback")}
        </h1>
      </header>

      <Card>
        <div className="mb-3 flex items-center gap-3">
          <PhilosopherAvatar mentorId={state.mentorId} size={40} />
          <div>
            <p className="font-semibold">{mentor.short[lang]}</p>
            <p className="text-sm text-muted">{mentor.vibe[lang]}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <input
            className="field"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t(lang, "quickAskPlaceholder")}
            onKeyDown={(e) => {
              if (e.key === "Enter" && draft.trim()) {
                onAskPhilosopher(draft.trim());
                setDraft("");
              }
            }}
          />
          <PrimaryButton
            onClick={() => {
              if (!draft.trim()) return;
              onAskPhilosopher(draft.trim());
              setDraft("");
            }}
          >
            {t(lang, "send")}
          </PrimaryButton>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(
            [
              ["promptPlanDay", t(lang, "promptPlanDay")],
              ["promptUrgentMail", t(lang, "promptUrgentMail")],
              ["promptAddTask", t(lang, "promptAddTask")],
            ] as const
          ).map(([key, label]) => (
            <button key={key} className="chip text-sm" onClick={() => onAskPhilosopher(label)}>
              {label}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <GoogleConnectCard lang={lang} onToast={onToast} />
      </Card>

      <Card>
        <SectionTitle>{t(lang, "nextEvents")}</SectionTitle>
        <ul className="mt-3 space-y-2">
          {upcoming.length === 0 && <p className="text-sm text-muted">{t(lang, "noEvents")}</p>}
          {upcoming.map((event) => (
            <li key={event.id} className="flex items-start justify-between gap-3 rounded-2xl bg-[var(--bg)] px-3 py-3">
              <div>
                <p className="font-semibold">{event.title}</p>
                <p className="text-sm text-muted">
                  {formatShortDate(event.date, lang)}
                  {event.time ? ` · ${event.time}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <SectionTitle>{t(lang, "tasks")}</SectionTitle>
        <div className="mt-3 flex gap-2">
          <input
            className="field"
            value={taskDraft}
            onChange={(e) => setTaskDraft(e.target.value)}
            placeholder={t(lang, "priorityPlaceholder")}
            onKeyDown={(e) => {
              if (e.key === "Enter") addTask();
            }}
          />
          <PrimaryButton onClick={addTask}>{t(lang, "add")}</PrimaryButton>
        </div>
        <ul className="mt-3 space-y-2">
          {openTasks.length === 0 && doneTasks.length === 0 && (
            <p className="text-sm text-muted">{t(lang, "noTasks")}</p>
          )}
          {[...openTasks, ...doneTasks].map((task) => (
            <li key={task.id} className="flex items-center gap-3">
              <button
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-lg font-bold ${
                  task.done ? "check-done" : "border-[var(--line)] bg-[var(--bg-elev)]"
                }`}
                onClick={() => toggleTask(task.id)}
                aria-label={t(lang, "done")}
              >
                {task.done ? "✓" : ""}
              </button>
              <p className={`flex-1 leading-snug ${task.done ? "text-muted line-through" : ""}`}>{task.title}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
