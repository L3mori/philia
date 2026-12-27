"use client";

import { useEffect, useRef, useState } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { withBasePath } from "@/lib/base-path";
import { uid } from "@/lib/dates";
import { enhanceTriageWithUserLlm, localEmailTriage, sampleTriageMailbox } from "@/lib/email-triage";
import { formatGmailMailbox, type GmailInboxMessage } from "@/lib/google-client";
import { t } from "@/lib/i18n";
import type { EmailCategory, EmailTriageResult, MentorId, TriageMode } from "@/lib/types";
import { GoogleConnectCard } from "../GoogleConnectCard";
import { ManualOptions } from "../ManualOptions";
import { Card, GhostButton, GoldButton, SectionTitle } from "../ui";

function categoryLabel(lang: "fr" | "en", category: EmailCategory): string {
  if (category === "urgent") return t(lang, "catUrgent");
  if (category === "studies") return t(lang, "catStudies");
  if (category === "personal") return t(lang, "catPersonal");
  return t(lang, "catNoise");
}

export function EmailsTab({
  onToast,
  onAskPhilosopher,
}: {
  onToast: (msg: string) => void;
  onAskPhilosopher: (prompt: string, mentorId?: MentorId) => void;
}) {
  const { state, setState } = usePhilia();
  const google = useGoogle();
  const loadGmail = google.loadGmail;
  const googleConnected = google.status.connected;
  const lang = state.lang;
  const fileRef = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<TriageMode | null>(null);
  const [results, setResults] = useState<EmailTriageResult[]>([]);
  const [inbox, setInbox] = useState<GmailInboxMessage[]>([]);

  useEffect(() => {
    if (!googleConnected) return;
    let cancelled = false;
    void loadGmail().then((result) => {
      if (!cancelled && result.ok) setInbox(result.emails);
    });
    return () => {
      cancelled = true;
    };
  }, [googleConnected, loadGmail]);

  async function runLocal(mailbox: string): Promise<EmailTriageResult[]> {
    const local = localEmailTriage({
      raw: mailbox,
      lang,
      mentorId: state.mentorId,
      name: state.name,
    });
    const enhanced = await enhanceTriageWithUserLlm({
      raw: mailbox,
      lang,
      mentorId: state.mentorId,
      name: state.name,
      settings: state.llm,
      current: local,
    });
    return enhanced ?? local;
  }

  async function runTriage(mailbox = raw) {
    if (!mailbox.trim()) {
      onToast(t(lang, "noEmail"));
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(withBasePath("/api/email-triage"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          raw: mailbox,
          lang,
          mentorId: state.mentorId,
          name: state.name,
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as {
          ok?: boolean;
          mode?: TriageMode;
          results?: EmailTriageResult[];
        };
        if (data.ok && data.results?.length) {
          setResults(data.results);
          setMode(data.mode === "eve" ? "eve" : "local");
          setBusy(false);
          return;
        }
      }
    } catch {
      // Static hosting or a network error: stay on-device.
    }
    const local = await runLocal(mailbox);
    setResults(local);
    setMode("local");
    setBusy(false);
  }

  async function triageLatestGmail() {
    setBusy(true);
    const live = await google.loadGmail();
    if (!live.ok) {
      setBusy(false);
      onToast(t(lang, "gmailFetchFailed"));
      return;
    }
    if (live.emails.length === 0) {
      setBusy(false);
      onToast(t(lang, "noGmailMessages"));
      return;
    }
    setInbox(live.emails);
    const mailbox = formatGmailMailbox(live.emails);
    setRaw(mailbox);
    setBusy(false);
    await runTriage(mailbox);
  }

  return (
    <div className="fade-in space-y-4 px-4 pb-28">
      <header className="flex items-start justify-between gap-3">
        <h1 className="text-[1.85rem] font-semibold tracking-tight">{t(lang, "emails")}</h1>
        {mode && <span className="text-xs text-muted">{mode === "eve" ? t(lang, "modeEve") : t(lang, "modeLocal")}</span>}
      </header>

      <Card>
        <GoogleConnectCard lang={lang} onToast={onToast} compact />
        {google.status.connected && (
          <GoldButton className="mt-3 w-full" disabled={busy} onClick={() => void triageLatestGmail()}>
            {busy ? t(lang, "triageLatestRunning") : t(lang, "triageLatestEmails")}
          </GoldButton>
        )}
        <GoldButton
          className="mt-3 w-full"
          onClick={() => {
            setRaw(sampleTriageMailbox(lang));
            setResults([]);
            setMode(null);
          }}
        >
          {t(lang, "emailLoadTest")}
        </GoldButton>
        {raw && (
          <GhostButton className="mt-3 w-full" disabled={busy} onClick={() => void runTriage()}>
            {busy ? t(lang, "emailRunning") : t(lang, "triageThis")}
          </GhostButton>
        )}
      </Card>

      {google.status.connected && inbox.length > 0 && (
        <Card>
          <SectionTitle>{t(lang, "liveGmail")}</SectionTitle>
          <ul className="hairline-list mt-3">
            {inbox.map((email) => (
              <li key={email.id} className="py-3">
                <p className="font-semibold">{email.subject || t(lang, "emailUntitled")}</p>
                <p className="text-sm text-muted">{email.from}</p>
                <p className="mt-1 text-sm leading-relaxed">{email.snippet}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <ManualOptions title={t(lang, "pasteManualEmail")}>
        <p className="text-sm text-muted">{t(lang, "emailTriageHint")}</p>
        <textarea
          className="field"
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          placeholder={t(lang, "emailPaste")}
        />
        <GhostButton className="w-full" onClick={() => fileRef.current?.click()}>
          {t(lang, "emailUpload")}
        </GhostButton>
        <input
          ref={fileRef}
          type="file"
          accept=".eml,.txt,message/rfc822,text/plain"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const text = await file.text();
            setRaw((prev) => (prev ? `${prev}\n\n${text}` : text));
            e.target.value = "";
          }}
        />
        <GoldButton className="w-full" disabled={busy} onClick={() => void runTriage()}>
          {busy ? t(lang, "emailRunning") : t(lang, "emailRun")}
        </GoldButton>
      </ManualOptions>

      <div className="space-y-3">
        {results.map((item) => (
          <Card key={item.id}>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              {categoryLabel(lang, item.category)}
            </p>
            <p className="mt-1 font-semibold">{item.subject || t(lang, "emailUntitled")}</p>
            {item.from && <p className="text-sm text-muted">{item.from}</p>}
            <p className="mt-2 text-sm leading-relaxed">{item.summary}</p>
            {item.deadline && (
              <p className="mt-2 text-sm text-muted">
                {t(lang, "deadline")} : {item.deadline}
              </p>
            )}
            {item.nextStep && (
              <p className="mt-1 text-sm">
                {t(lang, "nextStep")} : {item.nextStep}
              </p>
            )}
            <div className="mt-3 flex flex-col gap-2">
              <GhostButton
                onClick={() =>
                  onAskPhilosopher(
                    lang === "fr"
                      ? `Aide-moi avec cet email : ${item.subject}. ${item.summary}`
                      : `Help me with this email: ${item.subject}. ${item.summary}`,
                  )
                }
              >
                {t(lang, "askPhilosopher")}
              </GhostButton>
              {item.suggestedEvent && (
                <GhostButton
                  onClick={() => {
                    const event = item.suggestedEvent;
                    if (!event) return;
                    setState((prev) => ({
                      ...prev,
                      events: [
                        ...prev.events,
                        {
                          id: uid("evt"),
                          title: event.title,
                          date: event.date,
                          time: event.time,
                          notes: event.notes,
                          kind: event.kind,
                        },
                      ],
                    }));
                    onToast(t(lang, "addedToAgenda"));
                  }}
                >
                  {t(lang, "addToAgenda")}
                </GhostButton>
              )}
              {item.suggestedReply && (
                <GhostButton
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(item.suggestedReply);
                      onToast(t(lang, "copied"));
                    } catch {
                      onToast(t(lang, "copyFailed"));
                    }
                  }}
                >
                  {t(lang, "copyReply")}
                </GhostButton>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
