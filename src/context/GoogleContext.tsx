"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePhilia } from "@/context/PhiliaContext";
import {
  createGoogleCalendarEvent,
  disconnectGoogle,
  fetchGoogleCalendar,
  fetchGoogleGmail,
  fetchGoogleStatus,
  replaceGoogleEvents,
  sendGoogleGmail,
  type GmailInboxMessage,
  type GoogleStatus,
} from "@/lib/google-client";

interface GoogleContextValue {
  ready: boolean;
  status: GoogleStatus;
  refreshStatus: () => Promise<GoogleStatus>;
  syncCalendar: () => Promise<{ ok: boolean; count: number }>;
  loadGmail: () => Promise<{ ok: true; emails: GmailInboxMessage[] } | { ok: false; error: string }>;
  sendEmail: (payload: {
    to: string;
    subject: string;
    body: string;
  }) => Promise<{ ok: true; id: string } | { ok: false; error: string; needsReconnect?: boolean }>;
  disconnect: () => Promise<boolean>;
  addCalendarEvent: (payload: {
    title: string;
    date: string;
    time: string;
    notes: string;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
}

const GoogleContext = createContext<GoogleContextValue | null>(null);

const EMPTY_STATUS: GoogleStatus = {
  configured: false,
  connected: false,
  liveApi: false,
};

export function GoogleProvider({ children }: { children: ReactNode }) {
  const { setState, patch } = usePhilia();
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState<GoogleStatus>(EMPTY_STATUS);

  const refreshStatus = useCallback(async () => {
    const next = await fetchGoogleStatus();
    setStatus(next);
    setReady(true);
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;
    const load = () => {
      void fetchGoogleStatus().then((next) => {
        if (cancelled) return;
        setStatus(next);
        setReady(true);
      });
    };
    load();
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  const syncCalendar = useCallback(
    async () => {
      const result = await fetchGoogleCalendar();
      if (!result.ok) {
        if (result.error === "not_connected") {
          setStatus((prev) => ({ ...prev, connected: false, email: undefined, name: undefined }));
        }
        return { ok: false, count: 0 };
      }
      setState((prev) => ({
        ...prev,
        calendarLastSync: new Date().toISOString(),
        events: replaceGoogleEvents(prev.events, result.events),
      }));
      return { ok: true, count: result.events.length };
    },
    [setState],
  );

  const loadGmail = useCallback(async () => {
    const result = await fetchGoogleGmail();
    if (!result.ok && result.error === "not_connected") {
      setStatus((prev) => ({ ...prev, connected: false, email: undefined, name: undefined }));
    }
    return result;
  }, []);

  const sendEmail = useCallback(
    async (payload: { to: string; subject: string; body: string }) => {
      const result = await sendGoogleGmail(payload);
      if (!result.ok && result.error === "not_connected") {
        setStatus((prev) => ({ ...prev, connected: false, email: undefined, name: undefined, canSend: false }));
      }
      if (!result.ok && result.needsReconnect) {
        setStatus((prev) => ({ ...prev, canSend: false }));
      }
      return result;
    },
    [],
  );

  const addCalendarEvent = useCallback(
    async (payload: { title: string; date: string; time: string; notes: string }) => {
      return createGoogleCalendarEvent(payload);
    },
    [],
  );

  const disconnect = useCallback(async () => {
    const ok = await disconnectGoogle();
    if (ok) {
      setStatus((prev) => ({
        ...prev,
        connected: false,
        email: undefined,
        name: undefined,
        canSend: false,
        canWriteCalendar: false,
      }));
      patch({ calendarLastSync: "" });
    }
    return ok;
  }, [patch]);

  const value = useMemo(
    () => ({ ready, status, refreshStatus, syncCalendar, loadGmail, sendEmail, disconnect, addCalendarEvent }),
    [ready, status, refreshStatus, syncCalendar, loadGmail, sendEmail, disconnect, addCalendarEvent],
  );

  return <GoogleContext.Provider value={value}>{children}</GoogleContext.Provider>;
}

export function useGoogle(): GoogleContextValue {
  const ctx = useContext(GoogleContext);
  if (!ctx) throw new Error("useGoogle must be used within GoogleProvider");
  return ctx;
}
