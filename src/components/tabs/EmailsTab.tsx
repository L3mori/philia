"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Inbox, Mail, Sparkles } from "lucide-react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { withBasePath } from "@/lib/base-path";
import { uid } from "@/lib/dates";
import {
  createEventFromEmail,
  createTaskFromEmail,
  eventFromEmail,
  findDuplicateEvent,
  findDuplicateTask,
  taskFromEmail,
} from "@/lib/email-capture";
import { emailBucket, whyImportant } from "@/lib/email-qualify";
import { localEmailTriage, sampleTriageMailbox } from "@/lib/email-triage";
import { formatGmailMailbox, googleConnectHref, isStaticGoogleHost } from "@/lib/google-client";
import { t } from "@/lib/i18n";
import { MENTOR_ORDER, MENTORS } from "@/lib/mentors";
import { formatScheduleLabel } from "@/lib/schedule";
import { acquireSendLock, releaseSendLock } from "@/lib/send-lock";
import type { EmailTriageResult, MentorId, ScheduledEmail, TriageMode } from "@/lib/types";
import { GoogleConnectCard } from "../GoogleConnectCard";
import { Icon } from "../icons";
import { ManualOptions } from "../ManualOptions";
import { PhilosopherAvatar } from "../PhilosopherAvatar";
import { ReplyComposer } from "../ReplyComposer";
import { Card, GhostButton, PrimaryButton, SectionTitle, SoftButton } from "../ui";

export function EmailsTab({
  onToast,
}: {
  onToast: (msg: string) => void;
}) {
  const { state, setState } = usePhilia();
  const google = useGoogle();
  const loadGmail = google.loadGmail;
  const googleConnected = google.status.connected;
  const lang = state.lang;
  const fileRef = useRef<HTMLInputElement>(null);
  const scheduledRef = useRef<HTMLDivElement>(null);
  const [raw, setRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<TriageMode | null>(null);
  const [results, setResults] = useState<EmailTriageResult[]>([]);
  const [showNoise, setShowNoise] = useState(false);
  const [composerEmail, setComposerEmail] = useState<EmailTriageResult | null>(null);
  const [composerPhilosopher, setComposerPhilosopher] = useState<MentorId>(state.mentorId);
  const [editing, setEditing] = useState<ScheduledEmail | null>(null);

  const scheduled = state.scheduledEmails.filter((item) => item.status !== "sent");
  const sendingIds = useRef(new Set<string>());
  const attention = useMemo(() => results.filter((item) => emailBucket(item.category) === "attention"), [results]);
  const waiting = useMemo(() => results.filter((item) => emailBucket(item.category) === "wait"), [results]);
  const noise = useMemo(() => results.filter((item) => emailBucket(item.category) === "noise"), [results]);

  useEffect(() => {
    if (!googleConnected) return;
    let cancelled = false;
    void loadGmail().then((result) => {
      if (cancelled || !result.ok || result.emails.length === 0) return;
      const mailbox = formatGmailMailbox(result.emails);
      setRaw(mailbox);
      void runTriage(mailbox);
    });
    return () => {
      cancelled = true;
    };
    // Auto-qualify the live inbox once Google is connected.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [googleConnected, loadGmail]);

  async function runLocal(mailbox: string): Promise<EmailTriageResult[]> {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris";
    const now = new Date().toISOString();
    return localEmailTriage({
      raw: mailbox,
      lang,
      mentorId: state.mentorId,
      name: state.name,
      now,
      timezone,
    });
  }

  async function runTriage(mailbox = raw) {
    if (!mailbox.trim()) {
      onToast(t(lang, "noEmail"));
      return;
    }
    setBusy(true);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris";
    const now = new Date().toISOString();
    const localNow = localEmailTriage({
      raw: mailbox,
      lang,
      mentorId: state.mentorId,
      name: state.name,
      now,
      timezone,
    });
    setResults(localNow);
    setMode("local");

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(withBasePath("/api/email-triage"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          raw: mailbox,
          lang,
          mentorId: state.mentorId,
          philosopherId: state.mentorId,
          name: state.name,
          now,
          timezone,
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
          setMode(data.mode === "local" ? "local" : "gateway");
          setBusy(false);
          return;
        }
      }
    } catch {
      // Static hosting, timeout, or a network error: keep the on-device sort.
    } finally {
      window.clearTimeout(timer);
    }
    const local = await runLocal(mailbox);
    setResults(local);
    setMode("local");
    setBusy(false);
  }

  async function loadSampleInbox() {
    const mailbox = sampleTriageMailbox(lang);
    setRaw(mailbox);
    setResults([]);
    setMode(null);
    await runTriage(mailbox);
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
    const mailbox = formatGmailMailbox(live.emails);
    setRaw(mailbox);
    setBusy(false);
    await runTriage(mailbox);
  }

  function addTaskFromEmail(item: EmailTriageResult) {
    const draft = taskFromEmail(item);
    if (findDuplicateTask(state.tasks, draft)) {
      onToast(t(lang, "taskDuplicate"));
      return;
    }
    setState((prev) => ({ ...prev, tasks: [createTaskFromEmail(item), ...prev.tasks] }));
    onToast(t(lang, "taskCreated"));
  }

  function addEventFromEmail(item: EmailTriageResult) {
    const draft = eventFromEmail(item);
    if (!draft) {
      onToast(t(lang, "eventNeedsDate"));
      return;
    }
    if (findDuplicateEvent(state.events, draft)) {
      onToast(t(lang, "eventDuplicate"));
      return;
    }
    const event = createEventFromEmail(item);
    if (!event) return;
    setState((prev) => ({ ...prev, events: [...prev.events, event] }));
    onToast(t(lang, "addedToAgenda"));
  }

  async function addEventToGoogle(item: EmailTriageResult) {
    const draft = eventFromEmail(item);
    if (!draft) {
      onToast(t(lang, "eventNeedsDate"));
      return;
    }
    if (!google.status.canWriteCalendar) {
      addEventFromEmail(item);
      onToast(t(lang, "googleCalendarLocalOnly"));
      return;
    }
    const result = await google.addCalendarEvent(draft);
    if (!result.ok) {
      addEventFromEmail(item);
      onToast(t(lang, "googleCalendarLocalOnly"));
      return;
    }
    addEventFromEmail(item);
    onToast(t(lang, "googleCalendarAdded"));
  }

  function openComposer(item: EmailTriageResult, philosopherId: MentorId) {
    setEditing(null);
    setComposerPhilosopher(philosopherId);
    setComposerEmail(item);
  }

  function saveSchedule(draft: {
    to: string;
    from: string;
    subject: string;
    body: string;
    philosopherId: MentorId;
    tonality: ScheduledEmail["tonality"];
    scheduledAt: string;
    sourceEmailId?: string;
    existingId?: string;
  }) {
    setState((prev) => {
      const nextItem: ScheduledEmail = {
        id: draft.existingId ?? uid("send"),
        to: draft.to,
        from: draft.from,
        subject: draft.subject,
        body: draft.body,
        philosopherId: draft.philosopherId,
        tonality: draft.tonality,
        scheduledAt: draft.scheduledAt,
        createdAt: new Date().toISOString(),
        status: "scheduled",
        sourceEmailId: draft.sourceEmailId,
      };
      const rest = prev.scheduledEmails.filter((item) => item.id !== nextItem.id);
      return { ...prev, scheduledEmails: [nextItem, ...rest] };
    });
    window.setTimeout(() => {
      scheduledRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  async function sendScheduled(item: ScheduledEmail) {
    if (item.status === "sending" || sendingIds.current.has(item.id)) return;
    if (!acquireSendLock(item.id)) {
      onToast(t(lang, "emailSendInFlight"));
      return;
    }
    sendingIds.current.add(item.id);
    const staticHost = isStaticGoogleHost() || !google.status.liveApi;
    if (google.status.connected && google.status.canSend && !staticHost) {
      setState((prev) => ({
        ...prev,
        scheduledEmails: prev.scheduledEmails.map((entry) =>
          entry.id === item.id ? { ...entry, status: "sending" } : entry,
        ),
      }));
      const result = await google.sendEmail({ to: item.to, subject: item.subject, body: item.body });
      sendingIds.current.delete(item.id);
      releaseSendLock(item.id);
      if (result.ok) {
        setState((prev) => ({
          ...prev,
          scheduledEmails: prev.scheduledEmails.map((entry) =>
            entry.id === item.id ? { ...entry, status: "sent" } : entry,
          ),
        }));
        onToast(t(lang, "emailSent"));
        return;
      }
      setState((prev) => ({
        ...prev,
        scheduledEmails: prev.scheduledEmails.map((entry) =>
          entry.id === item.id ? { ...entry, status: "due" } : entry,
        ),
      }));
      if (result.needsReconnect) {
        onToast(t(lang, "gmailSendHint"));
        return;
      }
      onToast(t(lang, "emailSendFailed"));
      return;
    }
    sendingIds.current.delete(item.id);
    releaseSendLock(item.id);
    if (google.status.connected && !google.status.canSend && !staticHost) {
      onToast(t(lang, "gmailSendHint"));
      return;
    }
    window.location.href = `mailto:${item.to}?subject=${encodeURIComponent(item.subject)}&body=${encodeURIComponent(item.body)}`;
  }

  function renderEmailCard(item: EmailTriageResult, tone: "attention" | "wait" | "noise") {
    return (
      <Card key={item.id}>
        <div className="flex items-center gap-2">
          {tone === "attention" && <span className="priority-dot" />}
          <span className={`pill ${tone === "attention" ? "pill-attention" : tone === "wait" ? "pill-wait" : "pill-noise"}`}>
            {tone === "attention"
              ? t(lang, "needsAttention")
              : tone === "wait"
                ? t(lang, "canWait")
                : t(lang, "noiseIgnore")}
          </span>
        </div>
        <p className="mt-2 font-semibold">{item.subject || t(lang, "emailUntitled")}</p>
        {item.from && <p className="text-sm text-muted">{item.from}</p>}
        <p className="mt-2 text-sm leading-relaxed">{item.summary}</p>
        {tone === "attention" && (
          <p className="mt-2 text-sm">
            <span className="font-semibold">{t(lang, "whyImportant")} · </span>
            {whyImportant(item, lang)}
          </p>
        )}
        {item.deadline && (
          <p className="mt-2 text-sm text-muted">
            {t(lang, "deadline")} : {item.deadline}
          </p>
        )}
        {tone !== "noise" && (
          <div className="mt-3 space-y-2">
            <PrimaryButton className="w-full" onClick={() => openComposer(item, state.mentorId)}>
              <Icon icon={Sparkles} size={18} />
              {t(lang, "replyWithPhilosopher")}
            </PrimaryButton>
            <div className="chip-row flex gap-2 overflow-x-auto pb-1">
              {MENTOR_ORDER.map((id) => (
                <button
                  key={id}
                  className="flex shrink-0 items-center gap-1 rounded-full bg-[var(--bg-soft)] px-2 py-1 transition active:scale-[0.97]"
                  onClick={() => openComposer(item, id)}
                  aria-label={MENTORS[id].short[lang]}
                >
                  <PhilosopherAvatar mentorId={id} size={28} />
                  <span className="pr-1 text-xs font-semibold">{MENTORS[id].short[lang]}</span>
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <GhostButton className="w-full" onClick={() => addTaskFromEmail(item)}>
                {t(lang, "createTask")}
              </GhostButton>
              <GhostButton className="w-full" onClick={() => addEventFromEmail(item)}>
                {t(lang, "createEvent")}
              </GhostButton>
            </div>
            {google.status.canWriteCalendar && (
              <GhostButton className="w-full" onClick={() => void addEventToGoogle(item)}>
                {t(lang, "addToGoogleCalendar")}
              </GhostButton>
            )}
            {!google.status.canWriteCalendar && google.status.connected && (
              <p className="text-xs leading-relaxed text-muted">{t(lang, "googleCalendarLocalOnly")}</p>
            )}
          </div>
        )}
      </Card>
    );
  }

  return (
    <div className="fade-in space-y-4 px-4 pb-28">
      <header className="space-y-1">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-[1.85rem] font-semibold tracking-tight">{t(lang, "emails")}</h1>
          {mode && (
            <span className="text-xs text-muted">
              {busy ? t(lang, "triageRefining") : mode === "local" ? t(lang, "modeLocal") : t(lang, "modeLive")}
            </span>
          )}
        </div>
        <p className="text-sm leading-relaxed text-muted">{t(lang, "inboxLead")}</p>
      </header>

      <div ref={scheduledRef}>
      <Card>
        <SectionTitle>{t(lang, "scheduledSends")}</SectionTitle>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t(lang, "scheduleHonesty")}</p>
        {scheduled.length === 0 ? (
          <p className="mt-3 text-sm text-muted">{t(lang, "noScheduled")}</p>
        ) : (
          <ul className="hairline-list mt-3">
            {scheduled.map((item) => (
              <li key={item.id} className="py-3">
                <div className="flex items-start gap-3">
                  <PhilosopherAvatar mentorId={item.philosopherId} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{item.subject || t(lang, "emailUntitled")}</p>
                    <p className="truncate text-sm text-muted">{item.to}</p>
                    <p className="mt-1 text-sm">{formatScheduleLabel(item.scheduledAt, lang)}</p>
                    {item.status === "due" && <p className="mt-1 text-sm text-[var(--blush)]">{t(lang, "dueSendPrompt")}</p>}
                    {item.status === "sending" && <p className="mt-1 text-sm text-muted">{t(lang, "sending")}</p>}
                    {item.status === "uncertain" && (
                      <p className="mt-1 text-sm text-[var(--blush)]">{t(lang, "uncertainSendPrompt")}</p>
                    )}
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  <SoftButton
                    tone="sage"
                    className="px-2 text-sm"
                    disabled={item.status === "sending"}
                    onClick={() => void sendScheduled(item)}
                  >
                    {item.status === "uncertain" ? t(lang, "confirmSend") : t(lang, "sendNow")}
                  </SoftButton>
                  <GhostButton
                    className="px-2 text-sm"
                    onClick={() => {
                      setComposerEmail(null);
                      setEditing(item);
                    }}
                  >
                    {t(lang, "edit")}
                  </GhostButton>
                  <GhostButton
                    className="px-2 text-sm"
                    onClick={() => {
                      setState((prev) => ({
                        ...prev,
                        scheduledEmails: prev.scheduledEmails.filter((entry) => entry.id !== item.id),
                      }));
                      onToast(t(lang, "scheduledCancelled"));
                    }}
                  >
                    {t(lang, "cancel")}
                  </GhostButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
      </div>

      <Card>
        <GoogleConnectCard lang={lang} onToast={onToast} compact />
        {google.status.connected && (
          <PrimaryButton className="mt-3 w-full" disabled={busy} onClick={() => void triageLatestGmail()}>
            <Icon icon={Inbox} size={18} />
            {busy ? t(lang, "triageLatestRunning") : t(lang, "qualifyInbox")}
          </PrimaryButton>
        )}
        <SoftButton tone="lavender" className="mt-3 w-full" disabled={busy} onClick={() => void loadSampleInbox()}>
          <Icon icon={Mail} size={18} />
          {busy ? t(lang, "emailRunning") : t(lang, "emailLoadTest")}
        </SoftButton>
      </Card>

      {attention.length > 0 && (
        <section className="space-y-3">
          <SectionTitle>{t(lang, "needsAttention")}</SectionTitle>
          {attention.map((item) => renderEmailCard(item, "attention"))}
        </section>
      )}
      {waiting.length > 0 && (
        <section className="space-y-3">
          <SectionTitle>{t(lang, "canWait")}</SectionTitle>
          {waiting.map((item) => renderEmailCard(item, "wait"))}
        </section>
      )}
      {noise.length > 0 && (
        <section className="space-y-3">
          <button className="quiet-link text-sm" onClick={() => setShowNoise((value) => !value)}>
            {showNoise ? t(lang, "hideNoise") : t(lang, "showNoise")} · {noise.length}
          </button>
          {showNoise && noise.map((item) => renderEmailCard(item, "noise"))}
        </section>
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
        <PrimaryButton className="w-full" disabled={busy} onClick={() => void runTriage()}>
          {busy ? t(lang, "emailRunning") : t(lang, "emailRun")}
        </PrimaryButton>
      </ManualOptions>

      {(composerEmail || editing) && (
        <ReplyComposer
          lang={lang}
          name={state.name}
          email={composerEmail}
          scheduled={editing}
          defaultPhilosopher={editing?.philosopherId ?? composerPhilosopher}
          defaultTonality={state.tonality}
          onClose={() => {
            setComposerEmail(null);
            setEditing(null);
          }}
          onToast={onToast}
          onSchedule={saveSchedule}
        />
      )}

      {google.status.connected && !google.status.canSend && google.status.liveApi && (
        <a className="btn btn-butter w-full" href={googleConnectHref()}>
          {t(lang, "authorizeGmailSend")}
        </a>
      )}
    </div>
  );
}
