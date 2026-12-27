"use client";

import { useEffect, useRef } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { isStaticGoogleHost } from "@/lib/google-client";
import { acquireSendLock, releaseSendLock, sendLockAge } from "@/lib/send-lock";
import { getClientState } from "@/lib/store";
import type { ScheduledEmail } from "@/lib/types";

const STALE_SENDING_MS = 90_000;

function isDue(item: ScheduledEmail, now: number): boolean {
  if (item.status === "sent") return false;
  const when = new Date(item.scheduledAt).getTime();
  return Number.isFinite(when) && when <= now;
}

export function useScheduledMail(onDue: (count: number) => void) {
  const { ready, setState } = usePhilia();
  const google = useGoogle();
  const sendingRef = useRef(new Set<string>());
  const onDueRef = useRef(onDue);

  useEffect(() => {
    onDueRef.current = onDue;
  }, [onDue]);

  useEffect(() => {
    if (!ready) return;

    async function tick() {
      if (document.visibilityState === "hidden") return;

      const current = getClientState();
      const now = Date.now();
      let prompted = 0;

      for (const item of current.scheduledEmails) {
        if (item.status === "sending") {
          const age = sendLockAge(item.id);
          if (age === null || age > STALE_SENDING_MS) {
            setState((prev) => ({
              ...prev,
              scheduledEmails: prev.scheduledEmails.map((entry) =>
                entry.id === item.id ? { ...entry, status: "uncertain" } : entry,
              ),
            }));
            prompted += 1;
          }
        }
      }

      const due = getClientState().scheduledEmails.filter((item) => isDue(item, now));
      if (due.length === 0) {
        if (prompted > 0) onDueRef.current(prompted);
        return;
      }

      const staticHost = isStaticGoogleHost() || !google.status.liveApi;
      const canAutoSend = google.status.connected && google.status.canSend && !staticHost;

      for (const item of due) {
        if (item.status === "uncertain" || item.status === "sending") continue;
        if (sendingRef.current.has(item.id)) continue;

        if (canAutoSend) {
          if (!acquireSendLock(item.id)) continue;
          sendingRef.current.add(item.id);
          setState((prev) => ({
            ...prev,
            scheduledEmails: prev.scheduledEmails.map((entry) =>
              entry.id === item.id ? { ...entry, status: "sending" } : entry,
            ),
          }));
          const result = await google.sendEmail({
            to: item.to,
            subject: item.subject,
            body: item.body,
          });
          sendingRef.current.delete(item.id);
          if (result.ok) {
            releaseSendLock(item.id);
            setState((prev) => ({
              ...prev,
              scheduledEmails: prev.scheduledEmails.map((entry) =>
                entry.id === item.id ? { ...entry, status: "sent" } : entry,
              ),
            }));
            continue;
          }
          releaseSendLock(item.id);
          setState((prev) => ({
            ...prev,
            scheduledEmails: prev.scheduledEmails.map((entry) =>
              entry.id === item.id ? { ...entry, status: "due" } : entry,
            ),
          }));
        }

        if (item.status !== "due") {
          prompted += 1;
          setState((prev) => ({
            ...prev,
            scheduledEmails: prev.scheduledEmails.map((entry) =>
              entry.id === item.id && entry.status !== "sent" && entry.status !== "sending"
                ? { ...entry, status: "due" }
                : entry,
            ),
          }));
        }
      }

      if (prompted > 0) onDueRef.current(prompted);
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void tick();
    };

    void tick();
    const id = window.setInterval(() => {
      void tick();
    }, 15_000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, [ready, google, setState]);
}
