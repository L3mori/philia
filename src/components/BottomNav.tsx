"use client";

import { CalendarDays, Mail, MessageCircle, Sun } from "lucide-react";
import { t } from "@/lib/i18n";
import type { Lang, TabId } from "@/lib/types";
import { Icon } from "./icons";

const TABS: { id: TabId; icon: typeof Sun }[] = [
  { id: "today", icon: Sun },
  { id: "messages", icon: MessageCircle },
  { id: "emails", icon: Mail },
  { id: "agenda", icon: CalendarDays },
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
                className={`flex min-h-[56px] w-full flex-col items-center justify-center px-1 text-[11px] font-semibold transition active:scale-[0.97] ${
                  active ? "text-ink" : "text-muted"
                }`}
                onClick={() => onChange(item.id)}
              >
                <span className={`nav-pill ${active ? "nav-pill-active" : ""}`}>
                  <Icon icon={item.icon} active={active} size={20} />
                </span>
                <span className="mt-1">{t(lang, item.id)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
