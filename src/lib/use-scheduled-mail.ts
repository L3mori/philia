"use client";

import { useEffect, useRef } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { isStaticGoogleHost } from "@/lib/google-client";
import { getClientState } from "@/lib/store";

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
      const current = getClientState();
      const now = Date.now();
      const due = current.scheduledEmails.filter(
        (item) => item.status !== "sent" && new Date(item.scheduledAt).getTime() <= now,
      );
      if (due.length === 0) return;

      const staticHost = isStaticGoogleHost() || !google.status.liveApi;
      const canAutoSend = google.status.connected && google.status.canSend && !staticHost;
      let prompted = 0;

      for (const item of due) {
        if (sendingRef.current.has(item.id)) continue;
        if (canAutoSend) {
          sendingRef.current.add(item.id);
          const result = await google.sendEmail({
            to: item.to,
            subject: item.subject,
            body: item.body,
          });
          sendingRef.current.delete(item.id);
          if (result.ok) {
            setState((prev) => ({
              ...prev,
              scheduledEmails: prev.scheduledEmails.map((entry) =>
                entry.id === item.id ? { ...entry, status: "sent" } : entry,
              ),
            }));
            continue;
          }
        }
        if (item.status !== "due") {
          prompted += 1;
          setState((prev) => ({
            ...prev,
            scheduledEmails: prev.scheduledEmails.map((entry) =>
              entry.id === item.id ? { ...entry, status: "due" } : entry,
            ),
          }));
        }
      }

      if (prompted > 0) onDueRef.current(prompted);
    }

    void tick();
    const id = window.setInterval(() => {
      void tick();
    }, 30_000);
    return () => window.clearInterval(id);
  }, [ready, google, setState]);
}
