"use client";

import { useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { t } from "@/lib/i18n";
import { MENTOR_ORDER, MENTORS } from "@/lib/mentors";
import type { Lang, LlmProvider, MentorId, ThemePref } from "@/lib/types";
import { GoogleConnectCard } from "./GoogleConnectCard";
import { GhostButton, PrimaryButton } from "./ui";

export function SettingsSheet({
  onClose,
  onInstall,
  onConnectCalendar,
  onToast,
}: {
  onClose: () => void;
  onInstall: () => void;
  onConnectCalendar: () => void;
  onToast: (msg: string) => void;
}) {
  const { state, patch, reset } = usePhilia();
  const lang = state.lang;
  const [name, setName] = useState(state.name);
  const [apiKey, setApiKey] = useState(state.llm.apiKey);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40">
      <div className="safe-bottom max-h-[92dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] bg-[var(--bg-elev)] p-5 fade-in">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="serif text-3xl">{t(lang, "settings")}</h2>
          <GhostButton onClick={onClose}>{t(lang, "close")}</GhostButton>
        </div>

        <label className="mb-2 block text-sm text-muted">{t(lang, "settingsName")}</label>
        <input className="field mb-4" value={name} onChange={(e) => setName(e.target.value)} />

        <p className="mb-2 text-sm text-muted">{t(lang, "language")}</p>
        <div className="mb-4 flex gap-2">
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

        <p className="mb-2 text-sm text-muted">{t(lang, "theme")}</p>
        <div className="mb-4 flex flex-wrap gap-2">
          {(
            [
              ["light", "themeLight"],
              ["dark", "themeDark"],
              ["system", "themeSystem"],
            ] as [ThemePref, "themeLight" | "themeDark" | "themeSystem"][]
          ).map(([value, key]) => (
            <button
              key={value}
              className={`chip ${state.theme === value ? "chip-active" : ""}`}
              onClick={() => patch({ theme: value })}
            >
              {t(lang, key)}
            </button>
          ))}
        </div>

        <p className="mb-2 text-sm text-muted">{t(lang, "mentorLabel")}</p>
        <div className="mb-4 flex flex-col gap-2">
          {MENTOR_ORDER.map((id) => (
            <button
              key={id}
              className={`card p-3 text-left ${state.mentorId === id ? "card-selected" : ""}`}
              onClick={() => patch({ mentorId: id as MentorId })}
            >
              <span className="serif text-lg">{MENTORS[id].name[lang]}</span>
            </button>
          ))}
        </div>

        <div className="card mb-4 p-4">
          <p className="serif text-xl">{t(lang, "optionalAi")}</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t(lang, "optionalAiHint")}</p>
          <label className="mt-3 mb-2 block text-sm text-muted">{t(lang, "provider")}</label>
          <select
            className="field mb-3"
            value={state.llm.provider}
            onChange={(e) =>
              patch({
                llm: {
                  ...state.llm,
                  provider: e.target.value as LlmProvider | "",
                },
              })
            }
          >
            <option value="">{t(lang, "none")}</option>
            <option value="gemini">Google Gemini</option>
            <option value="groq">Groq</option>
          </select>
          <label className="mb-2 block text-sm text-muted">{t(lang, "apiKey")}</label>
          <input
            className="field"
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            autoComplete="off"
          />
        </div>

        <div className="card mb-4 p-4">
          <p className="serif text-xl">{t(lang, "connectGoogle")}</p>
          <div className="mt-3">
            <GoogleConnectCard lang={lang} onToast={onToast} />
          </div>
          <GhostButton className="mt-3 w-full" onClick={onConnectCalendar}>
            {t(lang, "moreManualOptions")}
          </GhostButton>
        </div>
        <GhostButton className="mb-3 w-full" onClick={onInstall}>
          {t(lang, "installIphone")}
        </GhostButton>
        <PrimaryButton
          className="mb-3 w-full"
          onClick={() => {
            patch({
              name: name.trim() || state.name,
              llm: { ...state.llm, apiKey: apiKey.trim() },
            });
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
