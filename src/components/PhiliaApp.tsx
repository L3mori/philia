"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { t } from "@/lib/i18n";
import { MENTORS } from "@/lib/mentors";
import type { TabId } from "@/lib/types";
import { BottomNav } from "./BottomNav";
import { CalendarConnectSheet } from "./CalendarConnectSheet";
import { InstallModal } from "./InstallModal";
import { Onboarding } from "./Onboarding";
import { SettingsSheet } from "./SettingsSheet";
import { FocusTab } from "./tabs/FocusTab";
import { JournalTab } from "./tabs/JournalTab";
import { MentorTab } from "./tabs/MentorTab";
import { StudiesTab } from "./tabs/StudiesTab";
import { TodayTab } from "./tabs/TodayTab";

export function PhiliaApp() {
  const { ready, state, patch } = usePhilia();
  const [tab, setTab] = useState<TabId>("today");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [installForced, setInstallForced] = useState(false);
  const [installDismissed, setInstallDismissed] = useState(false);
  const [toast, setToast] = useState("");
  const standalone = useSyncExternalStore(
    () => () => undefined,
    () =>
      window.matchMedia("(display-mode: standalone)").matches ||
      ("standalone" in navigator &&
        Boolean((navigator as Navigator & { standalone?: boolean }).standalone)),
    () => true,
  );
  const installOpen =
    installForced ||
    (ready && state.onboarded && !state.installHintSeen && !standalone && !installDismissed);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  if (!ready) {
    return (
      <div className="app-shell flex min-h-dvh items-center justify-center">
        <p className="serif text-4xl">Philia</p>
      </div>
    );
  }

  if (!state.onboarded) return <Onboarding />;

  const lang = state.lang;

  return (
    <div className="app-shell">
      <header className="safe-top flex items-center justify-between px-4 pb-3">
        <div>
          <p className="serif text-3xl leading-none">Philia</p>
          <p className="mt-1 text-xs text-muted">{MENTORS[state.mentorId].short[lang]}</p>
        </div>
        <button className="chip" onClick={() => setSettingsOpen(true)}>
          {t(lang, "settings")}
        </button>
      </header>

      {tab === "today" && (
        <TodayTab onToast={setToast} onConnectCalendar={() => setCalendarOpen(true)} />
      )}
      {tab === "studies" && <StudiesTab />}
      {tab === "focus" && <FocusTab onToast={setToast} />}
      {tab === "journal" && <JournalTab onToast={setToast} />}
      {tab === "mentor" && <MentorTab onToast={setToast} />}

      <BottomNav lang={lang} tab={tab} onChange={setTab} />

      {settingsOpen && (
        <SettingsSheet
          onClose={() => setSettingsOpen(false)}
          onInstall={() => {
            setSettingsOpen(false);
            setInstallForced(true);
          }}
          onConnectCalendar={() => {
            setSettingsOpen(false);
            setCalendarOpen(true);
          }}
        />
      )}

      {calendarOpen && (
        <CalendarConnectSheet onClose={() => setCalendarOpen(false)} onToast={setToast} />
      )}

      {installOpen && (
        <InstallModal
          lang={lang}
          onClose={() => {
            setInstallForced(false);
            setInstallDismissed(true);
            patch({ installHintSeen: true });
          }}
        />
      )}

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-[calc(env(safe-area-inset-top)+68px)] z-40 w-[min(390px,calc(100%-24px))] -translate-x-1/2 rounded-2xl bg-[var(--ink)] px-4 py-3 text-sm text-[var(--bg-elev)] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
