"use client";

import { useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { t } from "@/lib/i18n";
import { MENTOR_ORDER, MENTORS } from "@/lib/mentors";
import type { MentorId } from "@/lib/types";
import { PhilosopherAvatar } from "./PhilosopherAvatar";
import { PrimaryButton } from "./ui";

export function Onboarding() {
  const { state, patch } = usePhilia();
  const lang = state.lang;
  const [step, setStep] = useState(0);
  const [name, setName] = useState(state.name);
  const [mentorId, setMentorId] = useState<MentorId>(state.mentorId);

  return (
    <div className="app-shell safe-top safe-bottom flex min-h-dvh flex-col px-5 pb-8">
      <div className="mb-6 flex items-center justify-between">
        <p className="text-[1.35rem] font-semibold tracking-tight">Philia</p>
        <button
          className="quiet-link text-sm"
          onClick={() => patch({ lang: lang === "fr" ? "en" : "fr" })}
        >
          {lang === "fr" ? "EN" : "FR"}
        </button>
      </div>

      {step === 0 && (
        <div className="fade-in flex flex-1 flex-col">
          <h1 className="text-[1.9rem] font-semibold leading-[1.15] tracking-tight">{t(lang, "welcomeTitle")}</h1>
          <p className="mt-4 text-[1.05rem] leading-relaxed text-muted">{t(lang, "welcomeBody")}</p>
          <p className="mt-5 text-sm leading-relaxed text-muted">{t(lang, "giftNote")}</p>
          <div className="mt-auto pt-8">
            <PrimaryButton className="w-full" onClick={() => setStep(1)}>
              {t(lang, "continue")}
            </PrimaryButton>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="fade-in flex flex-1 flex-col">
          <h1 className="text-[1.7rem] font-semibold tracking-tight">{t(lang, "yourName")}</h1>
          <input
            className="field mt-5"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t(lang, "namePlaceholder")}
            autoFocus
          />
          <div className="mt-auto pt-8">
            <PrimaryButton className="w-full" onClick={() => setStep(2)} disabled={!name.trim()}>
              {t(lang, "continue")}
            </PrimaryButton>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="fade-in flex flex-1 flex-col">
          <h1 className="text-[1.7rem] font-semibold tracking-tight">{t(lang, "chooseMentor")}</h1>
          <p className="mt-2 text-muted">{t(lang, "mentorHint")}</p>
          <div className="mt-5 flex flex-col gap-3">
            {MENTOR_ORDER.map((id) => {
              const mentor = MENTORS[id];
              const active = mentorId === id;
              return (
                <button
                  key={id}
                  className={`card flex items-center gap-3 p-4 text-left ${active ? "card-selected" : ""}`}
                  onClick={() => setMentorId(id)}
                >
                  <PhilosopherAvatar mentorId={id} />
                  <span>
                    <span className="block font-semibold">{mentor.name[lang]}</span>
                    <span className="mt-1 block text-sm text-muted">{mentor.epithet[lang]}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="mt-6 pb-4">
            <PrimaryButton
              className="w-full"
              onClick={() =>
                patch({
                  onboarded: true,
                  name: name.trim(),
                  mentorId,
                })
              }
            >
              {t(lang, "begin")}
            </PrimaryButton>
          </div>
        </div>
      )}
    </div>
  );
}
