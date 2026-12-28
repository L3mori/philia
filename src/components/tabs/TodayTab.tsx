"use client";

import { Check, Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { daysUntil, formatLongDate, formatShortDate, todayKey, uid } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { MENTOR_ORDER, MENTORS } from "@/lib/mentors";
import type { MentorId, TaskPriority } from "@/lib/types";
import { DayPlanPanel } from "../DayPlanPanel";
import { FocusTimer } from "../FocusTimer";
import { GoogleConnectCard } from "../GoogleConnectCard";
import { RemindersPanel } from "../RemindersPanel";
import { Icon } from "../icons";
import { PhilosopherAvatar } from "../PhilosopherAvatar";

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
  const [taskDraft, setTaskDraft] = useState("");
  const [revision, setRevision] = useState(false);
  const [priority, setPriority] = useState<TaskPriority | undefined>(undefined);
  const today = todayKey();

  useEffect(() => {
    if (!googleReady || !googleStatus.connected) return;
    void syncCalendar();
  }, [googleReady, googleStatus.connected, syncCalendar]);

  const todayEvents = useMemo(
    () =>
      [...state.events]
        .filter((event) => event.date === today || daysUntil(event.date) === 0)
        .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
    [state.events, today],
  );
  const upcoming = useMemo(
    () =>
      [...state.events]
        .filter((event) => daysUntil(event.date) > 0)
        .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
        .slice(0, 3),
    [state.events],
  );
  const openTasks = state.tasks.filter((task) => !task.done);
  const doneTasks = state.tasks.filter((task) => task.done);
  const total = state.tasks.length;
  const doneCount = doneTasks.length;

  function addTask() {
    const title = taskDraft.trim();
    if (!title) return;
    setState((prev) => ({
      ...prev,
      tasks: [
        { id: uid("task"), title, done: false, revision, priority },
        ...prev.tasks,
      ],
    }));
    setTaskDraft("");
    setRevision(false);
    setPriority(undefined);
  }

  function toggleTask(id: string) {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((task) => (task.id === id ? { ...task, done: !task.done } : task)),
    }));
  }

  return (
    <div className="fade-in space-y-7 px-4 pb-28">
      <header className="space-y-2">
        <p className="text-sm text-muted">{formatLongDate(new Date(), lang)}</p>
        <h1 className="text-[1.85rem] font-semibold leading-tight tracking-tight">
          {t(lang, "today")}
        </h1>
        <p className="text-[1.02rem] leading-relaxed text-muted">{t(lang, "productiveLead")}</p>
        <GoogleConnectCard lang={lang} onToast={onToast} row />
      </header>

      <DayPlanPanel onToast={onToast} />

      <RemindersPanel onToast={onToast} />

      <section>
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 className="section-label">{t(lang, "prioritiesToday")}</h2>
          {total > 0 && (
            <p className="num text-sm text-muted">{t(lang, "taskProgress", { done: doneCount, total })}</p>
          )}
        </div>
        <div className="flex gap-2">
          <input
            className="field"
            value={taskDraft}
            onChange={(e) => setTaskDraft(e.target.value)}
            placeholder={t(lang, "priorityPlaceholder")}
            onKeyDown={(e) => {
              if (e.key === "enter" || e.key === "Enter") addTask();
            }}
          />
          <button className="btn btn-primary shrink-0" onClick={addTask}>
            <Icon icon={Plus} size={18} />
            {t(lang, "add")}
          </button>
        </div>
        <div className="mt-2 flex gap-2 text-sm">
          <button
            className={`rounded-full px-3 py-1 transition active:scale-[0.97] ${revision ? "bg-[var(--ink)] font-semibold text-[var(--bg-elev)]" : "bg-[var(--bg-soft)] text-muted"}`}
            onClick={() => setRevision((value) => !value)}
            aria-pressed={revision}
          >
            {t(lang, "revisionTag")}
          </button>
          <button
            className={`rounded-full px-3 py-1 transition active:scale-[0.97] ${priority === "high" ? "bg-[var(--ink)] font-semibold text-[var(--bg-elev)]" : "bg-[var(--bg-soft)] text-muted"}`}
            onClick={() => setPriority((value) => (value === "high" ? undefined : "high"))}
            aria-pressed={priority === "high"}
          >
            {t(lang, "priorityHigh")}
          </button>
        </div>
        <ul className="hairline-list mt-3">
          {openTasks.length === 0 && doneTasks.length === 0 && (
            <li className="py-3 text-sm text-muted">{t(lang, "noTasks")}</li>
          )}
          {[...openTasks, ...doneTasks].map((task) => (
            <li key={task.id} className="flex items-center gap-3 py-2">
              <button
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm font-bold ${
                  task.done ? "check-done" : "border-[var(--line)] bg-[var(--bg-elev)]"
                }`}
                onClick={() => toggleTask(task.id)}
                aria-label={t(lang, "done")}
                aria-pressed={task.done}
              >
                {task.done ? <Icon icon={Check} size={16} /> : ""}
              </button>
              <div className="min-w-0 flex-1">
                <p className={`leading-snug ${task.done ? "text-muted line-through" : ""}`}>{task.title}</p>
                {(task.revision || task.priority === "high" || task.due) && (
                  <p className="text-xs text-muted">
                    {[
                      task.revision ? t(lang, "revisionTag") : "",
                      task.priority === "high" ? t(lang, "priorityHigh") : "",
                      task.due ? `${t(lang, "deadline")} ${task.due}` : "",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="section-label mb-3">{t(lang, "revisionCorner")}</h2>
        <FocusTimer lang={lang} />
        <div className="mt-4 grid grid-cols-5 gap-1">
          {MENTOR_ORDER.map((id) => (
            <button
              key={id}
              className="flex flex-col items-center gap-1 rounded-2xl bg-[var(--bg-elev)] px-1 py-2 transition active:scale-[0.97]"
              onClick={() => onAskPhilosopher(t(lang, "promptWiseStart"), id)}
            >
              <PhilosopherAvatar mentorId={id} size={36} />
              <span lang={lang} className="current-label max-w-full text-center text-[9px] font-semibold leading-[1.15]">
                {MENTORS[id].short[lang]}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-col items-start gap-2">
          {[t(lang, "promptPlanDay"), t(lang, "promptSplitRevision"), t(lang, "promptWiseStart")].map((label) => (
            <button key={label} className="quiet-link text-left text-[0.98rem]" onClick={() => onAskPhilosopher(label)}>
              {label}
            </button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-label mb-3">{t(lang, "nextEvents")}</h2>
        <ul className="hairline-list">
          {todayEvents.length === 0 && upcoming.length === 0 && (
            <li className="py-3 text-sm text-muted">{t(lang, "noEventsToday")}</li>
          )}
          {todayEvents.map((event) => (
            <li key={event.id} className="py-3">
              <p className="font-medium">{event.title}</p>
              <p className="text-sm text-muted">
                {t(lang, "countdownToday")}
                {event.time ? ` · ${event.time}` : ""}
              </p>
            </li>
          ))}
          {upcoming.map((event) => (
            <li key={event.id} className="py-3">
              <p className="font-medium">{event.title}</p>
              <p className="text-sm text-muted">
                {formatShortDate(event.date, lang)}
                {event.time ? ` · ${event.time}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
