"use client";

import { t } from "@/lib/i18n";
import type { Lang, TabId } from "@/lib/types";

const TABS: { id: TabId; icon: string }[] = [
  { id: "today", icon: "☀" },
  { id: "studies", icon: "✎" },
  { id: "focus", icon: "◎" },
  { id: "journal", icon: "☾" },
  { id: "mentor", icon: "❦" },
];

export function BottomNav({
  lang,
  tab,
  onChange,
}: {
  lang: Lang;
  tab: TabId;
  onChange: (tab: TabId) => void;
}) {
  return (
    <nav className="bottom-nav safe-bottom px-1 pt-2">
      <ul className="grid grid-cols-5">
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <li key={item.id}>
              <button
                className={`flex min-h-[56px] w-full flex-col items-center justify-center rounded-xl px-0 text-[9px] leading-tight tracking-tight ${
                  active ? "bg-[var(--gold-soft)] text-ink" : "text-muted"
                }`}
                onClick={() => onChange(item.id)}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <span className="mt-1 whitespace-nowrap">{t(lang, item.id)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
