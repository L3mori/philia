"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarClock, Copy, Send } from "lucide-react";
import { useGoogle } from "@/context/GoogleContext";
import { draftPhilosopherReply } from "@/lib/email-reply-client";
import { mailtoHref } from "@/lib/email-reply";
import { emailBodyText, extractEmailAddress } from "@/lib/email-qualify";
import { googleConnectHref, isStaticGoogleHost } from "@/lib/google-client";
import { acquireSendLock, releaseSendLock } from "@/lib/send-lock";
import { t } from "@/lib/i18n";
import { MENTOR_ORDER, MENTORS } from "@/lib/mentors";
import {
  inOneHour,
  toDateTimeLocalValue,
  tomorrowMorning,
  tonightAt,
} from "@/lib/schedule";
import type { EmailTriageResult, Lang, MentorId, ScheduledEmail, Tonality } from "@/lib/types";
import { Icon } from "./icons";
import { PhilosopherAvatar } from "./PhilosopherAvatar";
import { TonalityPicker } from "./TonalityPicker";
import { GhostButton, PrimaryButton, SoftButton } from "./ui";

export function ReplyComposer({
  lang,
  name,
  email,
  scheduled,
  defaultPhilosopher,
  defaultTonality,
  onClose,
  onToast,
  onSchedule,
}: {
  lang: Lang;
  name: string;
  email: EmailTriageResult | null;
  scheduled?: ScheduledEmail | null;
  defaultPhilosopher: MentorId;
  defaultTonality: Tonality;
  onClose: () => void;
  onToast: (msg: string) => void;
  onSchedule: (draft: {
    to: string;
    from: string;
    subject: string;
    body: string;
    philosopherId: MentorId;
    tonality: Tonality;
    scheduledAt: string;
    sourceEmailId?: string;
    existingId?: string;
  }) => void;
}) {
  const google = useGoogle();
  const sourceFrom = scheduled?.from || email?.from || "";
  const sourceSubject = scheduled?.subject || email?.subject || "";
  const sourceBody = scheduled?.body || email?.summary || "";
  const [philosopherId, setPhilosopherId] = useState<MentorId>(
    scheduled?.philosopherId ?? defaultPhilosopher,
  );
  const [tonality, setTonality] = useState<Tonality>(scheduled?.tonality ?? defaultTonality);
  const [to, setTo] = useState(scheduled?.to || extractEmailAddress(sourceFrom));
  const [subject, setSubject] = useState(sourceSubject);
  const [body, setBody] = useState(scheduled?.body || "");
  const [busy, setBusy] = useState(!scheduled);
  const [sending, setSending] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [customAt, setCustomAt] = useState(toDateTimeLocalValue(inOneHour()));
  const staticHost = isStaticGoogleHost() || !google.status.liveApi;
  const selectedChipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    selectedChipRef.current?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [philosopherId]);

  async function generate(nextPhilosopher: MentorId, nextTonality = tonality) {
    setBusy(true);
    const draft = await draftPhilosopherReply({
      from: sourceFrom,
      subject: email?.subject || sourceSubject,
      body: email ? `${emailBodyText(email.summary) || email.summary}\n\n${email.nextStep}` : emailBodyText(sourceBody) || sourceBody,
      philosopherId: nextPhilosopher,
      lang,
      name,
      tonality: nextTonality,
    });
    setSubject(draft.subject);
    setBody(draft.body);
    setBusy(false);
  }

  useEffect(() => {
    if (scheduled) return;
    let cancelled = false;
    void draftPhilosopherReply({
      from: sourceFrom,
      subject: email?.subject || sourceSubject,
      body: email ? `${emailBodyText(email.summary) || email.summary}\n\n${email.nextStep}` : emailBodyText(sourceBody) || sourceBody,
      philosopherId,
      lang,
      name,
      tonality,
    }).then((draft) => {
      if (cancelled) return;
      setSubject(draft.subject);
      setBody(draft.body);
      setBusy(false);
    });
    return () => {
      cancelled = true;
    };
    // Generate once when the composer opens for a new email.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendNow() {
    if (!to.trim() || !body.trim() || sending) return;
    const lockId = scheduled?.id || email?.id || `draft:${to.trim()}:${subject}`;
    if (!acquireSendLock(lockId)) {
      onToast(t(lang, "emailSendInFlight"));
      return;
    }
    setSending(true);
    if (google.status.connected && google.status.canSend && !staticHost) {
      const result = await google.sendEmail({ to: to.trim(), subject, body });
      releaseSendLock(lockId);
      setSending(false);
      if (result.ok) {
        onToast(t(lang, "emailSent"));
        onClose();
        return;
      }
      if (result.needsReconnect) {
        onToast(t(lang, "gmailSendHint"));
        return;
      }
      onToast(t(lang, "emailSendFailed"));
      return;
    }
    releaseSendLock(lockId);
    setSending(false);
    if (google.status.connected && !google.status.canSend && !staticHost) {
      onToast(t(lang, "gmailSendHint"));
      return;
    }
    window.location.href = mailtoHref(to, subject, body);
  }

  function saveSchedule(when: Date) {
    onSchedule({
      to: to.trim(),
      from: sourceFrom,
      subject,
      body,
      philosopherId,
      tonality,
      scheduledAt: when.toISOString(),
      sourceEmailId: email?.id ?? scheduled?.sourceEmailId,
      existingId: scheduled?.id,
    });
    onToast(t(lang, "scheduledSaved"));
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/30">
      <div className="sheet safe-bottom w-full max-w-[430px] p-5 fade-in">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t(lang, "replyComposer")}</p>
            <h2 className="text-[1.35rem] font-semibold tracking-tight">{MENTORS[philosopherId].short[lang]}</h2>
          </div>
          <GhostButton onClick={onClose}>{t(lang, "close")}</GhostButton>
        </div>

        <div className="chip-row mb-4 flex gap-2 overflow-x-auto pb-1">
          {MENTOR_ORDER.map((id) => (
            <button
              key={id}
              ref={philosopherId === id ? selectedChipRef : undefined}
              className={`chip flex shrink-0 items-center gap-2 ${
                philosopherId === id ? "chip-active" : ""
              }`}
              onClick={() => {
                setPhilosopherId(id);
                void generate(id);
              }}
            >
              <PhilosopherAvatar mentorId={id} size={28} />
              <span className="pr-1 text-sm font-semibold">{MENTORS[id].short[lang]}</span>
            </button>
          ))}
        </div>

        <div className="mb-4">
          <TonalityPicker
            lang={lang}
            value={tonality}
            onChange={(next) => {
              setTonality(next);
              void generate(philosopherId, next);
            }}
          />
        </div>

        <label className="mb-1 block text-sm text-muted">{t(lang, "recipient")}</label>
        <input className="field mb-3" value={to} onChange={(e) => setTo(e.target.value)} />
        <label className="mb-1 block text-sm text-muted">{t(lang, "subjectLabel")}</label>
        <input className="field mb-3" value={subject} onChange={(e) => setSubject(e.target.value)} />
        <label className="mb-1 block text-sm text-muted">{t(lang, "bodyLabel")}</label>
        <textarea
          className="field mb-3"
          value={busy ? t(lang, "drafting") : body}
          onChange={(e) => setBody(e.target.value)}
          disabled={busy}
        />

        <div className="mb-3 flex gap-2">
          <GhostButton
            className="flex-1"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(`${subject}\n\n${body}`);
                onToast(t(lang, "copied"));
              } catch {
                onToast(t(lang, "copyFailed"));
              }
            }}
          >
            <Icon icon={Copy} size={18} />
            {t(lang, "copyReplyDraft")}
          </GhostButton>
          <SoftButton tone="lavender" className="flex-1" disabled={busy} onClick={() => void generate(philosopherId)}>
            {t(lang, "regenerateReply")}
          </SoftButton>
        </div>

        {google.status.connected && !google.status.canSend && !staticHost && (
          <a className="btn btn-butter mb-3 w-full" href={googleConnectHref()}>
            {t(lang, "authorizeGmailSend")}
          </a>
        )}

        <PrimaryButton className="mb-2 w-full" disabled={busy || sending || !body.trim()} onClick={() => void sendNow()}>
          <Icon icon={Send} size={18} />
          {sending ? t(lang, "sending") : t(lang, "sendNow")}
        </PrimaryButton>
        <SoftButton tone="sage" className="w-full" disabled={busy || !body.trim()} onClick={() => setScheduleOpen((v) => !v)}>
          <Icon icon={CalendarClock} size={18} />
          {t(lang, "scheduleSend")}
        </SoftButton>

        {scheduleOpen && (
          <div className="mt-3 space-y-2">
            <p className="text-sm leading-relaxed text-muted">{t(lang, "scheduleHonesty")}</p>
            <div className="grid grid-cols-2 gap-2">
            <SoftButton tone="butter" onClick={() => saveSchedule(inOneHour())}>
              {t(lang, "scheduleInHour")}
            </SoftButton>
            <SoftButton tone="blush" onClick={() => saveSchedule(tonightAt())}>
              {t(lang, "scheduleTonight")}
            </SoftButton>
            <SoftButton tone="lavender" className="col-span-2" onClick={() => saveSchedule(tomorrowMorning())}>
              {t(lang, "scheduleTomorrow")}
            </SoftButton>
            <input
              className="field col-span-2"
              type="datetime-local"
              value={customAt}
              onChange={(e) => setCustomAt(e.target.value)}
            />
            <PrimaryButton
              className="col-span-2"
              onClick={() => {
                const when = new Date(customAt);
                if (Number.isNaN(when.getTime())) return;
                saveSchedule(when);
              }}
            >
              {t(lang, "scheduleCustom")}
            </PrimaryButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
