"use client";

import { useEffect, useMemo, useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { playChime } from "@/lib/audio";
import { todayKey } from "@/lib/dates";
import { breakIntoMicroSteps } from "@/lib/focus";
import { t } from "@/lib/i18n";
import { MENTORS, pickLine } from "@/lib/mentors";
import { Card, GhostButton, GoldButton, PrimaryButton, SectionTitle } from "../ui";

const PRESETS = [
  { id: "25/5", work: 25, rest: 5 },
  { id: "50/10", work: 50, rest: 10 },
  { id: "15/3", work: 15, rest: 3 },
] as const;

function formatTime(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function FocusTab({ onToast }: { onToast: (msg: string) => void }) {
  const { state, setState } = usePhilia();
  const lang = state.lang;
  const [task, setTask] = useState("");
  const [steps, setSteps] = useState<string[]>([]);
  const [preset, setPreset] = useState<(typeof PRESETS)[number]>(PRESETS[0]);
  const [mode, setMode] = useState<"work" | "break">("work");
  const [seconds, setSeconds] = useState(PRESETS[0].work * 60);
  const [running, setRunning] = useState(false);
  const mentor = MENTORS[state.mentorId];

  const total = useMemo(
    () => (mode === "work" ? preset.work : preset.rest) * 60,
    [mode, preset],
  );

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSeconds((prev) => {
        if (prev > 1) return prev - 1;
        window.setTimeout(() => {
          setRunning(false);
          playChime();
          if (mode === "work") {
            const today = todayKey();
            setState((current) => {
              const yesterday = new Date();
              yesterday.setDate(yesterday.getDate() - 1);
              const yKey = todayKey(yesterday);
              const alreadyToday = current.focus.lastFocusDate === today;
              const continued = current.focus.lastFocusDate === yKey;
              const streak = alreadyToday
                ? current.focus.streak || 1
                : continued
                  ? current.focus.streak + 1
                  : 1;
              return {
                ...current,
                focus: {
                  date: today,
                  minutesToday: current.focus.minutesToday + preset.work,
                  streak,
                  lastFocusDate: today,
                },
              };
            });
            onToast(pickLine(mentor.focusDone[lang]));
            setMode("break");
            setSeconds(preset.rest * 60);
          } else {
            setMode("work");
            setSeconds(preset.work * 60);
          }
        }, 0);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, preset, setState, onToast, mentor, lang]);

  return (
    <div className="fade-in space-y-4 px-4 pb-28">
      <h1 className="serif text-[2.1rem]">{t(lang, "focus")}</h1>

      <Card>
        <SectionTitle>{t(lang, "focusTitle")}</SectionTitle>
        <p className="mt-2 text-sm text-muted">{t(lang, "stuckOn")}</p>
        <input
          className="field mt-2"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder={t(lang, "stuckPlaceholder")}
        />
        <GoldButton
          className="mt-3 w-full"
          onClick={() => {
            if (!task.trim()) return;
            setSteps(breakIntoMicroSteps(task, lang));
          }}
        >
          {t(lang, "breakDown")}
        </GoldButton>
        {steps.length > 0 && (
          <ol className="mt-4 space-y-2">
            {steps.map((step, index) => (
              <li key={step} className="rounded-2xl bg-[var(--bg)] p-3">
                <span className="gold-label mr-2 font-semibold">{index + 1}.</span>
                {step}
              </li>
            ))}
          </ol>
        )}
      </Card>

      <Card>
        <SectionTitle>{t(lang, "pomodoro")}</SectionTitle>
        <div className="mt-3 flex gap-2">
          {PRESETS.map((item) => (
            <button
              key={item.id}
              className={`chip flex-1 ${preset.id === item.id ? "chip-active" : ""}`}
              onClick={() => {
                setPreset(item);
                setRunning(false);
                setMode("work");
                setSeconds(item.work * 60);
              }}
            >
              {item.id}
            </button>
          ))}
        </div>
        <p className="mt-5 text-center text-sm uppercase tracking-[0.16em] text-muted">
          {mode === "work" ? t(lang, "work") : t(lang, "break")}
        </p>
        <p className="num mt-1 text-center text-7xl leading-none">{formatTime(Math.max(seconds, 0))}</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-[var(--bg-soft)]">
          <div
            className="h-full bg-[var(--gold)]"
            style={{ width: `${Math.max(0, ((total - seconds) / total) * 100)}%` }}
          />
        </div>
        <div className="mt-4 flex gap-2">
          {!running ? (
            <PrimaryButton
              className="flex-1"
              onClick={() => {
                setRunning(true);
                onToast(pickLine(mentor.focusStart[lang]));
              }}
            >
              {seconds === total ? t(lang, "start") : t(lang, "resume")}
            </PrimaryButton>
          ) : (
            <GhostButton
              className="flex-1"
              onClick={() => {
                setRunning(false);
                onToast(pickLine(mentor.focusPause[lang]));
              }}
            >
              {t(lang, "pause")}
            </GhostButton>
          )}
          <GhostButton
            className="flex-1"
            onClick={() => {
              setRunning(false);
              setMode("work");
              setSeconds(preset.work * 60);
            }}
          >
            {t(lang, "reset")}
          </GhostButton>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <p className="text-sm text-muted">{t(lang, "minutesToday")}</p>
          <p className="num mt-1 text-4xl">{state.focus.minutesToday}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t(lang, "streak")}</p>
          <p className="num mt-1 text-4xl">
            {state.focus.streak} <span className="text-lg">{t(lang, "days")}</span>
          </p>
        </Card>
      </div>
    </div>
  );
}
