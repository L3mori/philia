"use client";

import { useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { withBasePath } from "@/lib/base-path";
import { t } from "@/lib/i18n";
import { MENTOR_ORDER, MENTORS } from "@/lib/mentors";
import type { MentorId } from "@/lib/types";
import { GoldButton, PrimaryButton } from "./ui";

export function Onboarding() {
  const { state, patch } = usePhilia();
  const lang = state.lang;
  const [step, setStep] = useState(0);
  const [name, setName] = useState(state.name);
  const [mentorId, setMentorId] = useState<MentorId>(state.mentorId);

  return (
    <div className="app-shell safe-top safe-bottom flex min-h-dvh flex-col px-5 pb-8">
      <div className="mb-6 flex items-center justify-between">
        <p className="serif text-3xl">Philia</p>
        <button
          className="chip text-sm"
          onClick={() => patch({ lang: lang === "fr" ? "en" : "fr" })}
        >
          {lang === "fr" ? "EN" : "FR"}
        </button>
      </div>

      {step === 0 && (
        <div className="fade-in flex flex-1 flex-col">
          <div className="card mb-6 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={withBasePath("/icons/icon-512.png")}
              alt=""
              className="h-44 w-full object-cover"
            />
          </div>
          <h1 className="serif text-[2.1rem] leading-[1.1]">{t(lang, "welcomeTitle")}</h1>
          <p className="mt-4 text-[1.05rem] leading-relaxed text-muted">{t(lang, "welcomeBody")}</p>
          <div className="mt-auto pt-8">
            <GoldButton className="w-full" onClick={() => setStep(1)}>
              {t(lang, "continue")}
            </GoldButton>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="fade-in flex flex-1 flex-col">
          <h1 className="serif text-[2rem]">{t(lang, "yourName")}</h1>
          <input
            className="field mt-5"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t(lang, "namePlaceholder")}
            autoFocus
          />
          <div className="mt-auto pt-8">
            <PrimaryButton
              className="w-full"
              onClick={() => setStep(2)}
              disabled={!name.trim()}
            >
              {t(lang, "continue")}
            </PrimaryButton>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="fade-in flex flex-1 flex-col">
          <h1 className="serif text-[2rem]">{t(lang, "chooseMentor")}</h1>
          <p className="mt-2 text-muted">{t(lang, "mentorHint")}</p>
          <div className="mt-5 flex flex-col gap-3">
            {MENTOR_ORDER.map((id) => {
              const mentor = MENTORS[id];
              const active = mentorId === id;
              return (
                <button
                  key={id}
                  className={`card p-4 text-left ${active ? "card-selected" : ""}`}
                  onClick={() => setMentorId(id)}
                >
                  <p className="serif text-xl">{mentor.name[lang]}</p>
                  <p className="mt-1 text-sm text-muted">{mentor.epithet[lang]}</p>
                </button>
              );
            })}
          </div>
          <div className="mt-6 pb-4">
            <GoldButton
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
            </GoldButton>
          </div>
        </div>
      )}
    </div>
  );
}
