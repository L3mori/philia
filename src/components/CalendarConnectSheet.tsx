"use client";

import { useRef, useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { syncCalendarFeed } from "@/lib/calendar-sync";
import { t } from "@/lib/i18n";
import { downloadCalendar, mergeEvents, parseIcs } from "@/lib/ics";
import { GoogleConnectCard } from "./GoogleConnectCard";
import { ManualOptions } from "./ManualOptions";
import { GhostButton, PrimaryButton } from "./ui";

const PROVIDERS = ["apple", "google", "outlook", "uni"] as const;

export function CalendarConnectSheet({
  onClose,
  onToast,
}: {
  onClose: () => void;
  onToast: (msg: string) => void;
}) {
  const { state, setState, patch } = usePhilia();
  const lang = state.lang;
  const fileRef = useRef<HTMLInputElement>(null);
  const [provider, setProvider] = useState<(typeof PROVIDERS)[number]>("apple");
  const [feedUrl, setFeedUrl] = useState(state.calendarFeedUrl);
  const [busy, setBusy] = useState(false);

  const stepsKey =
    provider === "apple"
      ? "appleSteps"
      : provider === "google"
        ? "googleSteps"
        : provider === "outlook"
          ? "outlookSteps"
          : "uniSteps";

  async function importFile(file: File) {
    const text = await file.text();
    const imported = parseIcs(text);
    setState((prev) => ({ ...prev, events: mergeEvents(prev.events, imported) }));
    onToast(t(lang, "imported", { n: imported.length }));
  }

  async function syncFeed() {
    const url = feedUrl.trim();
    if (!url) return;
    setBusy(true);
    patch({ calendarFeedUrl: url });
    const result = await syncCalendarFeed(url);
    setBusy(false);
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
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40">
      <div className="safe-bottom max-h-[92dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] bg-[var(--bg-elev)] p-5 fade-in">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="serif text-3xl">{t(lang, "connectCalendarTitle")}</h2>
          <GhostButton onClick={onClose}>{t(lang, "close")}</GhostButton>
        </div>
        <GoogleConnectCard lang={lang} onToast={onToast} />

        <ManualOptions title={t(lang, "moreManualOptions")}>
          <p className="leading-relaxed text-muted">{t(lang, "connectCalendarLead")}</p>

          <div className="flex flex-wrap gap-2">
            {PROVIDERS.map((id) => (
              <button
                key={id}
                className={`chip text-sm ${provider === id ? "chip-active" : ""}`}
                onClick={() => setProvider(id)}
              >
                {t(
                  lang,
                  id === "apple"
                    ? "providerApple"
                    : id === "google"
                      ? "providerGoogle"
                      : id === "outlook"
                        ? "providerOutlook"
                        : "providerUni",
                )}
              </button>
            ))}
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{t(lang, stepsKey)}</p>

          <PrimaryButton className="w-full" onClick={() => fileRef.current?.click()}>
            {t(lang, "importIcsCta")}
          </PrimaryButton>
          <input
            ref={fileRef}
            type="file"
            accept=".ics,text/calendar"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              await importFile(file);
              e.target.value = "";
            }}
          />

          <label className="mb-2 block text-sm text-muted">{t(lang, "subscribeUrl")}</label>
          <input
            className="field"
            value={feedUrl}
            onChange={(e) => setFeedUrl(e.target.value)}
            placeholder={t(lang, "subscribePlaceholder")}
            inputMode="url"
            autoCapitalize="off"
            autoCorrect="off"
          />
          <PrimaryButton className="w-full" disabled={busy || !feedUrl.trim()} onClick={() => void syncFeed()}>
            {busy ? t(lang, "syncing") : t(lang, "syncCalendar")}
          </PrimaryButton>
          {state.calendarLastSync && (
            <p className="text-xs text-muted">
              {t(lang, "lastSync")} {new Date(state.calendarLastSync).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB")}
            </p>
          )}

          <GhostButton
            className="w-full"
            disabled={state.events.length === 0}
            onClick={() => downloadCalendar(state.events)}
          >
            {t(lang, "exportAllIcs")}
          </GhostButton>
        </ManualOptions>
      </div>
    </div>
  );
}
