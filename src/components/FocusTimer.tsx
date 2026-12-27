"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { Icon } from "./icons";

const FOCUS_SECONDS = 25 * 60;
const BREAK_SECONDS = 5 * 60;

function formatClock(total: number): string {
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export function FocusTimer({ lang }: { lang: Lang }) {
  const [mode, setMode] = useState<"focus" | "break">("focus");
  const [remaining, setRemaining] = useState(FOCUS_SECONDS);
  const [running, setRunning] = useState(false);
  const modeRef = useRef(mode);
  const remainingRef = useRef(remaining);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    remainingRef.current = remaining;
  }, [remaining]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const nextValue = remainingRef.current - 1;
      if (nextValue > 0) {
        remainingRef.current = nextValue;
        setRemaining(nextValue);
        return;
      }
      const nextMode = modeRef.current === "focus" ? "break" : "focus";
      const resetTo = nextMode === "focus" ? FOCUS_SECONDS : BREAK_SECONDS;
      remainingRef.current = resetTo;
      setRunning(false);
      setMode(nextMode);
      setRemaining(resetTo);
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  function reset() {
    setRunning(false);
    setMode("focus");
    setRemaining(FOCUS_SECONDS);
  }

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">
            {mode === "focus" ? t(lang, "focusSession") : t(lang, "breakSession")}
          </p>
          <p className="num mt-1 text-[2.4rem] leading-none tracking-tight">{formatClock(remaining)}</p>
        </div>
        <p className="text-sm text-muted">{t(lang, "focusHint")}</p>
      </div>
      <div className="mt-4 flex gap-2">
        <button className="btn btn-primary flex-1" onClick={() => setRunning((value) => !value)}>
          <Icon icon={running ? Pause : Play} size={18} />
          {running ? t(lang, "pause") : t(lang, "start")}
        </button>
        <button className="btn btn-ghost" onClick={reset}>
          <Icon icon={RotateCcw} size={18} />
          {t(lang, "resetTimer")}
        </button>
      </div>
    </div>
  );
}
