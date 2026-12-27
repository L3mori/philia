"use client";

import { useState } from "react";
import { useGoogle } from "@/context/GoogleContext";
import { withBasePath } from "@/lib/base-path";
import { googleConnectHref, isStaticGoogleHost, VERCEL_APP_URL } from "@/lib/google-client";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.7-.4-3.5z"
      />
      <path
        fill="#FF3D00"
        d="M6.3 14.7l6.6 4.8C14.7 16 19 12 24 12c3.1 0 5.8 1.2 8 3.1l5.7-5.7C34.2 6.1 29.4 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.2 0 10-2 13.6-5.2l-6.3-5.3C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.6 20.5H42V20H24v8h11.3c-1.1 3.2-3.5 5.8-6.7 7.5l6.3 5.3C37.3 38.3 44 33 44 24c0-1.3-.1-2.7-.4-3.5z"
      />
    </svg>
  );
}

function privacyHref(): string {
  return withBasePath("/privacy");
}

export function GoogleConnectCard({
  lang,
  onToast,
  compact = false,
  row = false,
}: {
  lang: Lang;
  onToast: (msg: string) => void;
  compact?: boolean;
  row?: boolean;
}) {
  const { ready, status, syncCalendar } = useGoogle();
  const [busy, setBusy] = useState(false);
  const staticHost = isStaticGoogleHost() || (ready && !status.liveApi);

  async function onSync() {
    setBusy(true);
    const result = await syncCalendar();
    setBusy(false);
    onToast(result.ok ? t(lang, "imported", { n: result.count }) : t(lang, "calendarSyncFailed"));
  }

  if (status.connected && status.email) {
    return (
      <div className={row ? "flex items-center justify-between gap-3 text-sm" : "flex items-center gap-2"}>
        <p className="min-w-0 truncate text-sm text-muted">
          {row ? t(lang, "googleConnectedShort") : t(lang, "googleConnected", { email: status.email })}
          {row ? ` · ${status.email}` : ""}
        </p>
        <button className="quiet-link shrink-0 text-sm" disabled={busy} onClick={() => void onSync()}>
          {busy ? t(lang, "syncing") : t(lang, "googleSync")}
        </button>
      </div>
    );
  }

  const connectHref = staticHost ? VERCEL_APP_URL : googleConnectHref();
  const connectLabel = staticHost ? t(lang, "googleOpenVercel") : t(lang, "connectGoogle");

  if (row) {
    return (
      <div className="space-y-1">
        <a className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--gold-ink)]" href={connectHref}>
          <GoogleMark />
          {connectLabel}
        </a>
        {staticHost && (
          <p className="text-xs leading-relaxed text-muted">
            {t(lang, "googleStaticHint")}{" "}
            <a className="quiet-link" href={VERCEL_APP_URL}>
              {VERCEL_APP_URL}
            </a>
          </p>
        )}
        {!staticHost && ready && !status.configured && (
          <p className="text-xs leading-relaxed text-muted">{t(lang, "googleSetupHint")}</p>
        )}
        <p className="text-xs leading-relaxed text-muted">
          {t(lang, "googleConsent")}{" "}
          <a className="quiet-link" href={privacyHref()}>
            {t(lang, "privacy")}
          </a>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {!compact && <p className="text-sm leading-relaxed text-muted">{t(lang, "googleConnectLead")}</p>}

      {staticHost && (
        <p className="text-sm leading-relaxed text-muted">
          {t(lang, "googleStaticHint")}{" "}
          <a className="quiet-link" href={VERCEL_APP_URL}>
            {VERCEL_APP_URL}
          </a>
        </p>
      )}

      {!staticHost && ready && !status.configured && (
        <p className="text-sm leading-relaxed text-muted">{t(lang, "googleSetupHint")}</p>
      )}

      <a className="btn btn-primary w-full" href={connectHref}>
        <GoogleMark />
        {connectLabel}
      </a>
      <p className="text-xs leading-relaxed text-muted">
        {t(lang, "googleConsent")}{" "}
        <a className="quiet-link" href={privacyHref()}>
          {t(lang, "privacy")}
        </a>
      </p>
    </div>
  );
}
