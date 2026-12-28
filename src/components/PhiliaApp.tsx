"use client";

import { Settings } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { t } from "@/lib/i18n";
import { useReminderNotices } from "@/lib/use-reminder-notices";
import { useScheduledMail } from "@/lib/use-scheduled-mail";
import type { MentorId, TabId } from "@/lib/types";
import { BottomNav } from "./BottomNav";
import { Icon } from "./icons";
import { InstallModal } from "./InstallModal";
import { Onboarding } from "./Onboarding";
import { SettingsSheet } from "./SettingsSheet";
import { AgendaTab } from "./tabs/AgendaTab";
import { EmailsTab } from "./tabs/EmailsTab";
import { MessagesTab } from "./tabs/MessagesTab";
import { TodayTab } from "./tabs/TodayTab";

export function PhiliaApp() {
  const { ready, state, patch } = usePhilia();
  const { refreshStatus, syncCalendar } = useGoogle();
  const [tab, setTab] = useState<TabId>("today");
  const [threadId, setThreadId] = useState<MentorId | null>(null);
  const [pendingPrompt, setPendingPrompt] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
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

  useScheduledMail(() => {
    setToast(t(state.lang, "dueSendPrompt"));
    setTab("emails");
  });
  useReminderNotices();

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(window.location.search);
    const googleState = params.get("google");
    if (!googleState) return;
    const lang = state.lang;
    params.delete("google");
    const next = `${window.location.pathname}${params.toString() ? `?${params}` : ""}${window.location.hash}`;
    window.history.replaceState({}, "", next);
    const message =
      googleState === "connected"
        ? t(lang, "googleConnectedToast")
        : googleState === "denied"
          ? t(lang, "googleConnectDenied")
          : googleState === "unconfigured"
            ? t(lang, "googleSetupHint")
            : t(lang, "googleConnectError");
    const timer = window.setTimeout(() => {
      setToast(message);
      if (googleState === "connected") {
        void refreshStatus().then((status) => {
          if (status.connected) void syncCalendar();
        });
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [ready, state.lang, refreshStatus, syncCalendar]);

  function askPhilosopher(prompt: string, mentorId?: MentorId) {
    const id = mentorId ?? state.mentorId;
    setPendingPrompt(prompt);
    setThreadId(id);
    setTab("messages");
  }

  if (!ready) {
    return (
      <div className="app-shell flex min-h-dvh items-center justify-center">
        <p className="serif text-4xl">Philia</p>
      </div>
    );
  }

  if (!state.onboarded) return <Onboarding />;

  const lang = state.lang;
  const hideNav = tab === "messages" && threadId;

  return (
    <div className="app-shell">
      {!(tab === "messages" && threadId) && (
        <header className="safe-top flex items-center justify-between px-4 pb-3">
          <div>
            <p className="text-[1.35rem] font-semibold leading-none tracking-tight">Philia</p>
            <p className="mt-1 text-xs text-muted">{t(lang, "tagline")}</p>
          </div>
          <button className="icon-btn" onClick={() => setSettingsOpen(true)} aria-label={t(lang, "settings")}>
            <Icon icon={Settings} size={20} />
          </button>
        </header>
      )}

      {tab === "messages" && threadId && <div className="safe-top" />}

      <div hidden={tab !== "today"}>
        <TodayTab onToast={setToast} onAskPhilosopher={askPhilosopher} />
      </div>
      {tab === "messages" && (
        <MessagesTab
          onToast={setToast}
          threadId={threadId}
          onOpenThread={setThreadId}
          pendingPrompt={pendingPrompt}
          onPendingConsumed={() => setPendingPrompt("")}
        />
      )}
      {tab === "emails" && <EmailsTab onToast={setToast} />}
      {tab === "agenda" && <AgendaTab onToast={setToast} />}

      {!hideNav && (
        <BottomNav
          lang={lang}
          tab={tab}
          onChange={(next) => {
            setTab(next);
            if (next !== "messages") setThreadId(null);
          }}
        />
      )}

      {settingsOpen && (
        <SettingsSheet
          onClose={() => setSettingsOpen(false)}
          onInstall={() => {
            setSettingsOpen(false);
            setInstallForced(true);
          }}
          onToast={setToast}
        />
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
