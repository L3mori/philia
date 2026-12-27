"use client";

import { t } from "@/lib/i18n";
import type { AgentAction, Lang } from "@/lib/types";
import { GhostButton } from "./ui";

function actionLabel(lang: Lang, action: AgentAction): string {
  if (action.type === "add_task") return `${t(lang, "taskAdded")} · ${action.title}`;
  if (action.type === "complete_task") {
    return `${t(lang, "taskCompleted")}${action.titleMatch ? ` · ${action.titleMatch}` : ""}`;
  }
  if (action.type === "delete_task") {
    return `${t(lang, "taskDeleted")}${action.titleMatch ? ` · ${action.titleMatch}` : ""}`;
  }
  if (action.type === "draft_email") return t(lang, "emailDraft");
  return action.title || t(lang, "dailyPlan");
}

export function ActionCards({
  lang,
  actions,
  onToast,
}: {
  lang: Lang;
  actions: AgentAction[];
  onToast: (msg: string) => void;
}) {
  if (!actions.length) return null;

  return (
    <div className="mt-2 space-y-2">
      {actions.map((action, index) => {
        if (action.type === "draft_email") {
          const draft = [
            action.to ? `To: ${action.to}` : "",
            `Subject: ${action.subject}`,
            "",
            action.body,
          ]
            .filter((line, i) => line || i > 1)
            .join("\n");
          return (
            <div key={`${action.type}-${index}`} className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{t(lang, "emailDraft")}</p>
              {action.to && <p className="mt-1 text-sm text-muted">{action.to}</p>}
              <p className="mt-1 font-semibold">{action.subject}</p>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{action.body}</p>
              <GhostButton
                className="mt-3 w-full"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(draft);
                    onToast(t(lang, "copied"));
                  } catch {
                    onToast(t(lang, "copyFailed"));
                  }
                }}
              >
                {t(lang, "copyDraft")}
              </GhostButton>
            </div>
          );
        }

        if (action.type === "daily_plan") {
          return (
            <div key={`${action.type}-${index}`} className="rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">{action.title}</p>
              <ol className="mt-3 space-y-2">
                {action.blocks.map((block, blockIndex) => (
                  <li key={`${block.time}-${blockIndex}`} className="flex gap-3">
                    <span className="num w-14 shrink-0 text-sm font-semibold">{block.time}</span>
                    <span>
                      <span className="block text-sm font-semibold">{block.label}</span>
                      {block.note && <span className="block text-sm text-muted">{block.note}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          );
        }

        return (
          <p
            key={`${action.type}-${index}`}
            className="inline-flex min-h-9 items-center rounded-full bg-[var(--sage-soft)] px-3 text-sm text-[var(--sage)]"
          >
            {actionLabel(lang, action)}
          </p>
        );
      })}
    </div>
  );
}
