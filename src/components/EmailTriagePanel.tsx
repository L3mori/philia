"use client";

import { useRef, useState } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { withBasePath } from "@/lib/base-path";
import { uid } from "@/lib/dates";
import { enhanceTriageWithUserLlm, localEmailTriage, sampleTriageMailbox } from "@/lib/email-triage";
import { formatGmailMailbox } from "@/lib/google-client";
import { t } from "@/lib/i18n";
import type { EmailCategory, EmailTriageResult, TriageMode } from "@/lib/types";
import { GoogleConnectCard } from "./GoogleConnectCard";
import { ManualOptions } from "./ManualOptions";
import { Card, GhostButton, GoldButton, SectionTitle } from "./ui";

function categoryLabel(lang: "fr" | "en", category: EmailCategory): string {
  if (category === "urgent") return t(lang, "catUrgent");
  if (category === "studies") return t(lang, "catStudies");
  if (category === "personal") return t(lang, "catPersonal");
  return t(lang, "catNoise");
}

export function EmailTriagePanel({
  onToast,
  onAddPriority,
}: {
  onToast: (msg: string) => void;
  onAddPriority: (text: string) => void;
}) {
  const { state, setState } = usePhilia();
  const google = useGoogle();
  const lang = state.lang;
  const fileRef = useRef<HTMLInputElement>(null);
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<TriageMode | null>(null);
  const [results, setResults] = useState<EmailTriageResult[]>([]);
  const [tip, setTip] = useState<"gmail" | "apple" | "outlook" | null>(null);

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
    const inbox = await google.loadGmail();
    if (!inbox.ok) {
      setBusy(false);
      onToast(t(lang, "gmailFetchFailed"));
      return;
    }
    if (inbox.emails.length === 0) {
      setBusy(false);
      onToast(t(lang, "noGmailMessages"));
      return;
    }
    const mailbox = formatGmailMailbox(inbox.emails);
    setRaw(mailbox);
    setBusy(false);
    await runTriage(mailbox);
  }

  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <SectionTitle>{t(lang, "emailTriage")}</SectionTitle>
        {mode && (
          <span className="chip text-xs">
            {mode === "eve" ? t(lang, "modeEve") : t(lang, "modeLocal")}
          </span>
        )}
      </div>
      <p className="mt-2 text-sm text-muted">{t(lang, "googleConnectLead")}</p>
      <div className="mt-3">
        <GoogleConnectCard lang={lang} onToast={onToast} compact />
      </div>
      {google.status.connected && (
        <GoldButton className="mt-3 w-full" disabled={busy} onClick={() => void triageLatestGmail()}>
          {busy ? t(lang, "triageLatestRunning") : t(lang, "triageLatestEmails")}
        </GoldButton>
      )}

      <ManualOptions title={t(lang, "moreManualOptions")}>
        <p className="text-sm text-muted">{t(lang, "emailTriageHint")}</p>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["gmail", "tipGmail"],
              ["apple", "tipAppleMail"],
              ["outlook", "tipOutlook"],
            ] as const
          ).map(([id, key]) => (
            <button
              key={id}
              className={`chip text-sm ${tip === id ? "chip-active" : ""}`}
              onClick={() => setTip(tip === id ? null : id)}
            >
              {t(lang, key)}
            </button>
          ))}
        </div>
        {tip && (
          <p className="text-sm leading-relaxed text-muted">
            {t(lang, tip === "gmail" ? "tipGmailBody" : tip === "apple" ? "tipAppleMailBody" : "tipOutlookBody")}
          </p>
        )}
        <GhostButton
          className="w-full"
          onClick={() => {
            setRaw(sampleTriageMailbox(lang));
            setResults([]);
            setMode(null);
          }}
        >
          {t(lang, "emailLoadTest")}
        </GhostButton>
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

      <div className="mt-3 space-y-3">
        {results.map((item) => (
          <div key={item.id} className="rounded-2xl border border-[var(--line)] p-3">
            <p className="gold-label text-xs font-semibold uppercase tracking-wide">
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
            {item.maxim && <p className="serif mt-3 text-lg leading-snug">{item.maxim}</p>}
            <div className="mt-3 flex flex-col gap-2">
              <GhostButton onClick={() => onAddPriority(item.nextStep || item.subject || item.summary)}>
                {t(lang, "addToPriorities")}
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
          </div>
        ))}
      </div>
    </Card>
  );
}
