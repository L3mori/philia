"use client";

import { usePhilia } from "@/context/PhiliaContext";
import { formatShortDate, todayKey, uid } from "@/lib/dates";
import { downloadIcs } from "@/lib/ics";
import { t } from "@/lib/i18n";
import { collectReminders, type ReminderItem } from "@/lib/reminders";
import { GhostButton } from "./ui";

export function RemindersPanel({ onToast }: { onToast: (msg: string) => void }) {
  const { state, setState, patch } = usePhilia();
  const lang = state.lang;
  const { overdue, upcoming } = collectReminders(state.tasks, state.events);

  async function toggleNotifications() {
    if (state.notificationsEnabled) {
      patch({ notificationsEnabled: false });
      return;
    }
    if (typeof window === "undefined" || !("Notification" in window)) {
      onToast(t(lang, "notificationsUnsupported"));
      return;
    }
    const permission = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    if (permission !== "granted") {
      onToast(t(lang, "notificationsDenied"));
      return;
    }
    patch({ notificationsEnabled: true });
    onToast(t(lang, "notificationsOn"));
  }

  function addToCalendar(item: ReminderItem) {
    const event = {
      id: uid("evt"),
      title: item.title,
      date: item.date < todayKey() ? todayKey() : item.date,
      time: "09:00",
      notes: "",
      kind: "deadline" as const,
    };
    setState((prev) => {
      const exists = prev.events.some(
        (entry) => entry.title === event.title && entry.date === event.date && entry.kind === "deadline",
      );
      if (exists) return prev;
      return { ...prev, events: [...prev.events, event] };
    });
    downloadIcs(event);
    onToast(t(lang, "addedToAgenda"));
  }

  function renderItem(item: ReminderItem) {
    return (
      <li key={`${item.kind}-${item.id}`} className="py-3">
        <p className="font-medium">{item.title}</p>
        <p className="text-sm text-muted">{formatShortDate(item.date, lang)}</p>
        <GhostButton className="mt-2 w-full" onClick={() => addToCalendar(item)}>
          {t(lang, "reminderAddCalendar")}
        </GhostButton>
      </li>
    );
  }

  return (
    <section>
      <h2 className="section-label mb-3">{t(lang, "remindersTitle")}</h2>
      <p className="text-sm leading-relaxed text-muted">{t(lang, "notificationsHonesty")}</p>
      <GhostButton className="mt-3 w-full" onClick={() => void toggleNotifications()}>
        {state.notificationsEnabled ? t(lang, "notificationsDisable") : t(lang, "notificationsEnable")}
      </GhostButton>
      {overdue.length === 0 && upcoming.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{t(lang, "remindersEmpty")}</p>
      ) : (
        <>
          {overdue.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-semibold">{t(lang, "remindersOverdue")}</p>
              <ul className="hairline-list">{overdue.map(renderItem)}</ul>
            </div>
          )}
          {upcoming.length > 0 && (
            <div className="mt-3">
              <p className="text-sm font-semibold">{t(lang, "remindersUpcoming")}</p>
              <ul className="hairline-list">{upcoming.map(renderItem)}</ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
