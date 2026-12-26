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
  disconnectGoogle,
  fetchGoogleCalendar,
  fetchGoogleGmail,
  fetchGoogleStatus,
  replaceGoogleEvents,
  type GmailInboxMessage,
  type GoogleStatus,
} from "@/lib/google-client";

interface GoogleContextValue {
  ready: boolean;
  status: GoogleStatus;
  refreshStatus: () => Promise<GoogleStatus>;
  syncCalendar: () => Promise<{ ok: boolean; count: number }>;
  loadGmail: () => Promise<{ ok: true; emails: GmailInboxMessage[] } | { ok: false; error: string }>;
  disconnect: () => Promise<boolean>;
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
    void fetchGoogleStatus().then((next) => {
      if (cancelled) return;
      setStatus(next);
      setReady(true);
    });
    return () => {
      cancelled = true;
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

  const disconnect = useCallback(async () => {
    const ok = await disconnectGoogle();
    if (ok) {
      setStatus((prev) => ({ ...prev, connected: false, email: undefined, name: undefined }));
      patch({ calendarLastSync: "" });
    }
    return ok;
  }, [patch]);

  const value = useMemo(
    () => ({ ready, status, refreshStatus, syncCalendar, loadGmail, disconnect }),
    [ready, status, refreshStatus, syncCalendar, loadGmail, disconnect],
  );

  return <GoogleContext.Provider value={value}>{children}</GoogleContext.Provider>;
}

export function useGoogle(): GoogleContextValue {
  const ctx = useContext(GoogleContext);
  if (!ctx) throw new Error("useGoogle must be used within GoogleProvider");
  return ctx;
}
