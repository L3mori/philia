"use client";

import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { GoldButton } from "./ui";

export function InstallModal({
  lang,
  onClose,
}: {
  lang: Lang;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center">
      <div className="card safe-bottom w-full max-w-[400px] p-5 fade-in">
        <p className="text-xl font-semibold tracking-tight">{t(lang, "installTitle")}</p>
        <ol className="mt-4 space-y-3 text-[1.02rem] leading-relaxed">
          <li className="flex gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--gold-soft)] font-semibold">
              1
            </span>
            <span>{t(lang, "installStep1")}</span>
          </li>
          <li className="flex gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--gold-soft)] font-semibold">
              2
            </span>
            <span>{t(lang, "installStep2")}</span>
          </li>
        </ol>
        <p className="mt-4 text-sm text-muted">{t(lang, "installNote")}</p>
        <GoldButton className="mt-5 w-full" onClick={onClose}>
          {t(lang, "close")}
        </GoldButton>
      </div>
    </div>
  );
}
