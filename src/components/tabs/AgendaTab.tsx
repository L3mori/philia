"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { daysUntil, formatShortDate, todayKey, uid } from "@/lib/dates";
import { t } from "@/lib/i18n";
import { syncCalendarFeed } from "@/lib/calendar-sync";
import { downloadIcs, mergeEvents, parseIcs } from "@/lib/ics";
import type { CalendarEvent } from "@/lib/types";
import { CalendarPlus, Trash2 } from "lucide-react";
import { GoogleConnectCard } from "../GoogleConnectCard";
import { Icon } from "../icons";
import { ManualOptions } from "../ManualOptions";
import { Card, GhostButton, PrimaryButton, SectionTitle } from "../ui";

function countdownLabel(date: string, lang: "fr" | "en"): string {
  const n = daysUntil(date);
  if (n === 0) return t(lang, "countdownToday");
  if (n === 1) return t(lang, "countdownTomorrow");
  if (n < 0) return t(lang, "countdownPast");
  return t(lang, "countdownIn", { n });
}

export function AgendaTab({ onToast }: { onToast: (msg: string) => void }) {
  const { state, setState, patch } = usePhilia();
  const { ready: googleReady, status: googleStatus, syncCalendar } = useGoogle();
  const lang = state.lang;
  const today = todayKey();
  const fileRef = useRef<HTMLInputElement>(null);
  const [eventTitle, setEventTitle] = useState("");
  const [eventDate, setEventDate] = useState(today);
  const [eventTime, setEventTime] = useState("09:00");
  const [feedUrl, setFeedUrl] = useState(state.calendarFeedUrl);
  const [syncingFeed, setSyncingFeed] = useState(false);

  useEffect(() => {
    if (!googleReady || !googleStatus.connected) return;
    void syncCalendar();
  }, [googleReady, googleStatus.connected, syncCalendar]);

  const sorted = useMemo(
    () =>
      [...state.events]
        .filter((event) => daysUntil(event.date) >= 0)
        .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`)),
    [state.events],
  );
  const todayEvents = sorted.filter((event) => event.date === today);
  const upcoming = sorted.filter((event) => event.date !== today);

  function renderEvent(event: CalendarEvent) {
    return (
      <li key={event.id} className="py-3">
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
            <Icon icon={Trash2} size={16} />
            {t(lang, "delete")}
          </button>
        </div>
        <GhostButton className="mt-2 w-full" onClick={() => downloadIcs(event)}>
          {t(lang, "exportIcs")}
        </GhostButton>
      </li>
    );
  }

  return (
    <div className="fade-in space-y-4 px-4 pb-28">
      <h1 className="text-[1.85rem] font-semibold tracking-tight">{t(lang, "agenda")}</h1>

      <Card>
        <GoogleConnectCard lang={lang} onToast={onToast} compact />
      </Card>

      <Card>
        <SectionTitle>{t(lang, "todaySection")}</SectionTitle>
        <ul className="hairline-list mt-3">
          {todayEvents.length === 0 && <p className="text-sm text-muted">{t(lang, "noEventsToday")}</p>}
          {todayEvents.map(renderEvent)}
        </ul>
      </Card>

      <Card>
        <SectionTitle>{t(lang, "upcomingSection")}</SectionTitle>
        <ul className="hairline-list mt-3">
          {upcoming.length === 0 && <p className="text-sm text-muted">{t(lang, "noEvents")}</p>}
          {upcoming.map(renderEvent)}
        </ul>
      </Card>

      <ManualOptions title={t(lang, "otherOptions")}>
        <div className="grid grid-cols-2 gap-2">
          <input
            className="field col-span-2"
            value={eventTitle}
            onChange={(e) => setEventTitle(e.target.value)}
            placeholder={t(lang, "eventTitle")}
          />
          <input className="field" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
          <input className="field" type="time" value={eventTime} onChange={(e) => setEventTime(e.target.value)} />
        </div>
        <PrimaryButton
          className="w-full"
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
                  kind: "event",
                },
              ],
            }));
            setEventTitle("");
          }}
        >
          <Icon icon={CalendarPlus} size={18} />
          {t(lang, "addEvent")}
        </PrimaryButton>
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
        <input
          className="field"
          value={feedUrl}
          onChange={(e) => setFeedUrl(e.target.value)}
          placeholder={t(lang, "subscribePlaceholder")}
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
        />
        <GhostButton
          className="w-full"
          disabled={syncingFeed || !feedUrl.trim()}
          onClick={async () => {
            const url = feedUrl.trim();
            if (!url) return;
            setSyncingFeed(true);
            patch({ calendarFeedUrl: url });
            const result = await syncCalendarFeed(url);
            setSyncingFeed(false);
            if (!result.ok) {
              onToast(result.reason === "invalid" ? t(lang, "syncInvalid") : t(lang, "syncCors"));
              return;
            }
            setState((prev) => ({
              ...prev,
              calendarFeedUrl: url,
              calendarLastSync: new Date().toISOString(),
              events: mergeEvents(prev.events, result.events),
            }));
            onToast(t(lang, "imported", { n: result.events.length }));
          }}
        >
          {syncingFeed ? t(lang, "syncing") : t(lang, "syncCalendar")}
        </GhostButton>
      </ManualOptions>
    </div>
  );
}
