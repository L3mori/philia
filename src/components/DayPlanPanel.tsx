"use client";

import { useState } from "react";
import { usePhilia } from "@/context/PhiliaContext";
import { withBasePath } from "@/lib/base-path";
import { planDayLocal, sanitizeDayPlan } from "@/lib/day-plan";
import { t } from "@/lib/i18n";
import type { DayPlan } from "@/lib/types";
import { GhostButton, PrimaryButton } from "./ui";

export function DayPlanPanel({ onToast }: { onToast: (msg: string) => void }) {
  const { state, patch } = usePhilia();
  const lang = state.lang;
  const [busy, setBusy] = useState(false);
  const [adjusting, setAdjusting] = useState(false);
  const plan = state.dayPlan;

  async function generate() {
    const openTasks = state.tasks.filter((task) => !task.done);
    if (openTasks.length === 0 && state.events.length === 0) {
      onToast(t(lang, "planDayEmpty"));
      return;
    }
    setBusy(true);
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Paris";
    const now = new Date();
    const local = planDayLocal({ tasks: state.tasks, events: state.events, now, lang });
    patch({ dayPlan: local });

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(withBasePath("/api/day-plan"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          tasks: state.tasks,
          events: state.events,
          lang,
          now: now.toISOString(),
          timezone,
        }),
      });
      if (response.ok) {
        const data = (await response.json()) as { ok?: boolean; plan?: DayPlan };
        if (data.ok && data.plan) {
          patch({
            dayPlan: sanitizeDayPlan({
              candidate: data.plan,
              tasks: state.tasks,
              events: state.events,
              fallback: local,
              source: data.plan.source === "gateway" ? "gateway" : "local",
            }),
          });
        }
      }
    } catch {
      // Static hosting or a timeout keeps the on-device plan.
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  }

  function updateBlock(id: string, partial: { start?: string; end?: string; title?: string }) {
    if (!plan) return;
    patch({
      dayPlan: {
        ...plan,
        accepted: false,
        blocks: plan.blocks.map((block) => (block.id === id ? { ...block, ...partial } : block)),
      },
    });
  }

  function removeBlock(id: string) {
    if (!plan) return;
    const block = plan.blocks.find((item) => item.id === id);
    patch({
      dayPlan: {
        ...plan,
        accepted: false,
        blocks: plan.blocks.filter((item) => item.id !== id),
        unscheduled: block?.kind === "task" ? [...plan.unscheduled, block.title] : plan.unscheduled,
      },
    });
  }

  return (
    <section>
      <PrimaryButton className="w-full" disabled={busy} onClick={() => void generate()}>
        {busy ? t(lang, "planDayBusy") : plan ? t(lang, "planDayAgain") : t(lang, "planDay")}
      </PrimaryButton>
      {plan && (
        <div className="mt-3">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="section-label">{t(lang, "planDayTitle")}</h2>
            <p className="text-xs text-muted">{plan.source === "gateway" ? t(lang, "planLive") : t(lang, "planLocal")}</p>
          </div>
          <ul className="hairline-list">
            {plan.blocks.map((block) => (
              <li key={block.id} className="py-3">
                {adjusting && block.kind === "task" ? (
                  <div className="space-y-2">
                    <input
                      className="field"
                      value={block.title}
                      onChange={(e) => updateBlock(block.id, { title: e.target.value })}
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        className="field"
                        type="time"
                        value={block.start}
                        onChange={(e) => updateBlock(block.id, { start: e.target.value })}
                      />
                      <input
                        className="field"
                        type="time"
                        value={block.end}
                        onChange={(e) => updateBlock(block.id, { end: e.target.value })}
                      />
                    </div>
                    <GhostButton className="w-full" onClick={() => removeBlock(block.id)}>
                      {t(lang, "delete")}
                    </GhostButton>
                  </div>
                ) : (
                  <>
                    <p className="font-medium">{block.title}</p>
                    <p className="text-sm text-muted">
                      {block.start} – {block.end}
                    </p>
                  </>
                )}
              </li>
            ))}
          </ul>
          {plan.unscheduled.length > 0 && (
            <p className="mt-2 text-sm text-muted">
              {t(lang, "planUnscheduled")} : {plan.unscheduled.join(" · ")}
            </p>
          )}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <GhostButton className="w-full" onClick={() => setAdjusting((value) => !value)}>
              {t(lang, "planAdjust")}
            </GhostButton>
            <PrimaryButton
              className="w-full"
              onClick={() => {
                patch({ dayPlan: { ...plan, accepted: true } });
                onToast(t(lang, "planAccepted"));
              }}
            >
              {t(lang, "planAccept")}
            </PrimaryButton>
          </div>
        </div>
      )}
    </section>
  );
}
