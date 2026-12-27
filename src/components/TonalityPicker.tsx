"use client";

import { t } from "@/lib/i18n";
import { TONALITY_LABEL, TONALITY_ORDER } from "@/lib/tonality";
import type { Lang, Tonality } from "@/lib/types";

export function TonalityPicker({
  lang,
  value,
  onChange,
}: {
  lang: Lang;
  value: Tonality;
  onChange: (tonality: Tonality) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{t(lang, "tonalityLabel")}</p>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {TONALITY_ORDER.map((tonality) => (
          <button
            key={tonality}
            className={`chip shrink-0 text-sm ${value === tonality ? "chip-active" : ""}`}
            onClick={() => onChange(tonality)}
            aria-pressed={value === tonality}
          >
            {TONALITY_LABEL[tonality][lang]}
          </button>
        ))}
      </div>
    </div>
  );
}
