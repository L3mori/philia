"use client";

import { t } from "@/lib/i18n";
import type { Lang, TabId } from "@/lib/types";

const TABS: { id: TabId; icon: string }[] = [
  { id: "today", icon: "☀" },
  { id: "messages", icon: "💬" },
  { id: "emails", icon: "✉" },
  { id: "agenda", icon: "▦" },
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
    <nav className="bottom-nav safe-bottom px-2 pt-1">
      <ul className="grid grid-cols-4">
        {TABS.map((item) => {
          const active = tab === item.id;
          return (
            <li key={item.id}>
              <button
                className={`flex min-h-[56px] w-full flex-col items-center justify-center rounded-2xl px-1 text-[11px] font-semibold ${
                  active ? "text-ink" : "text-muted"
                }`}
                onClick={() => onChange(item.id)}
              >
                <span className="text-[18px] leading-none">{item.icon}</span>
                <span className="mt-1">{t(lang, item.id)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
