"use client";

import { useEffect } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { todayKey } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { collectReminders, reminderNoticeText, showReminderNotice } from "@/lib/reminders";

export function useReminderNotices() {
  const { ready, state, patch } = usePhilia();

  useEffect(() => {
    if (!ready || !state.onboarded || !state.notificationsEnabled) return;

    const notify = () => {
      if (document.visibilityState !== "visible") return;
      const today = todayKey();
      if (state.lastReminderNotice === today) return;
      const { overdue, upcoming } = collectReminders(state.tasks, state.events, today);
      if (overdue.length === 0 && upcoming.length === 0) return;
      void showReminderNotice(
        t(state.lang, "reminderNoticeTitle"),
        reminderNoticeText(state.lang, overdue.length, upcoming.length),
      ).then((shown) => {
        if (shown) patch({ lastReminderNotice: today });
      });
    };

    notify();
    const timer = window.setInterval(notify, 15 * 60 * 1000);
    document.addEventListener("visibilitychange", notify);
    window.addEventListener("focus", notify);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", notify);
      window.removeEventListener("focus", notify);
    };
  }, [
    ready,
    state.onboarded,
    state.notificationsEnabled,
    state.lastReminderNotice,
    state.tasks,
    state.events,
    state.lang,
    patch,
  ]);
}
