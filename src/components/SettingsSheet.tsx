"use client";

import { useState } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { usePhilia } from "@/context/PhiliaContext";
import { withBasePath } from "@/lib/base-path";
import { t } from "@/lib/i18n";
import { MENTOR_ORDER, MENTORS } from "@/lib/mentors";
import type { Lang, MentorId } from "@/lib/types";
import { PhilosopherAvatar } from "./PhilosopherAvatar";
import { TonalityPicker } from "./TonalityPicker";
import { GhostButton, PrimaryButton } from "./ui";

export function SettingsSheet({
  onClose,
  onInstall,
  onToast,
}: {
  onClose: () => void;
  onInstall: () => void;
  onToast: (msg: string) => void;
}) {
  const { state, patch, reset } = usePhilia();
  const google = useGoogle();
  const lang = state.lang;
  const [name, setName] = useState(state.name);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/30">
      <div className="safe-bottom max-h-[92dvh] w-full max-w-[430px] overflow-y-auto rounded-t-2xl bg-[var(--bg)] p-5 fade-in">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-[1.6rem] font-semibold tracking-tight">{t(lang, "settings")}</h2>
          <GhostButton onClick={onClose}>{t(lang, "close")}</GhostButton>
        </div>

        <label className="mb-2 block text-sm text-muted">{t(lang, "settingsName")}</label>
        <input className="field mb-5" value={name} onChange={(e) => setName(e.target.value)} />

        <p className="mb-2 text-sm text-muted">{t(lang, "language")}</p>
        <div className="mb-5 flex gap-2">
          {(["fr", "en"] as Lang[]).map((value) => (
            <button
              key={value}
              className={`chip ${lang === value ? "chip-active" : ""}`}
              onClick={() => patch({ lang: value })}
            >
              {value.toUpperCase()}
            </button>
          ))}
        </div>

        <p className="mb-2 text-sm text-muted">{t(lang, "mentorLabel")}</p>
        <div className="mb-5 flex flex-wrap gap-2">
          {MENTOR_ORDER.map((id) => (
            <button
              key={id}
              className={`chip flex items-center gap-2 text-sm ${state.mentorId === id ? "chip-active" : ""}`}
              onClick={() => patch({ mentorId: id as MentorId })}
            >
              <PhilosopherAvatar mentorId={id} size={24} />
              {MENTORS[id].short[lang]}
            </button>
          ))}
        </div>

        <div className="mb-5">
          <TonalityPicker
            lang={lang}
            value={state.tonality}
            onChange={(tonality) => patch({ tonality })}
          />
        </div>

        <p className="mb-3 text-sm leading-relaxed text-muted">{t(lang, "demoNote")}</p>
        <p className="mb-5 text-sm leading-relaxed text-muted">{t(lang, "notificationsHonesty")}</p>

        {google.status.connected && (
          <GhostButton
            className="mb-3 w-full"
            onClick={async () => {
              const ok = await google.disconnect();
              onToast(ok ? t(lang, "googleDisconnected") : t(lang, "googleConnectError"));
            }}
          >
            {t(lang, "googleDisconnect")}
          </GhostButton>
        )}

        <a className="btn btn-ghost mb-3 w-full" href={withBasePath("/privacy")}>
          {t(lang, "privacy")}
        </a>
        <GhostButton className="mb-3 w-full" onClick={onInstall}>
          {t(lang, "installIphone")}
        </GhostButton>
        <PrimaryButton
          className="mb-3 w-full"
          onClick={() => {
            patch({ name: name.trim() || state.name });
            onClose();
          }}
        >
          {t(lang, "save")}
        </PrimaryButton>
        <button
          className="btn w-full text-[var(--danger)]"
          onClick={() => {
            if (window.confirm(t(lang, "resetConfirm"))) {
              reset();
              onClose();
            }
          }}
        >
          {t(lang, "resetData")}
        </button>
      </div>
    </div>
  );
}
