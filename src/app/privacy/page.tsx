"use client";

import { usePhilia } from "@/context/PhiliaContext";
import { withBasePath } from "@/lib/base-path";
import { t } from "@/lib/i18n";

const COPY = {
  fr: {
    title: "Confidentialité",
    intro:
      "Philia est une application locale. Elle n'a pas de base de données côté serveur. Cette page explique simplement ce qui reste sur ton appareil, et ce qui transite le temps d'une requête.",
    localTitle: "Ce qui reste sur ton appareil",
    localBody:
      "Tes tâches, notes, conversations et réglages restent dans le localStorage de ton navigateur. Philia ne les envoie pas vers une base de données.",
    googleTitle: "Connexion Google",
    googleBody:
      "Si tu connectes Google, les jetons OAuth restent uniquement dans un cookie chiffré HttpOnly nommé philia_google_session, sur ton appareil. Gmail et Google Agenda sont lus pour t'aider à trier et répondre. L'envoi Gmail est optionnel : Philia n'envoie un email que si tu touches Envoyer maintenant, ou si un envoi que tu as programmé arrive à échéance pendant que l'app est ouverte. Si l'heure passe alors que Philia est fermée, l'envoi part dès que tu la rouvres. Philia n'écrit dans Google Agenda que si la connexion a déjà ce droit. Sinon, les événements restent dans l'agenda de Philia.",
    aiTitle: "Traitement IA",
    aiBody:
      "Le tri des emails, le plan du jour, les réponses rédigées selon le courant et la tonalité choisis, et les conversations sont traités de façon transitoire via Vercel AI Gateway, avec le modèle google/gemini-2.5-flash-lite. Philia ne stocke pas ces contenus côté serveur. Les envois programmés restent sur ton appareil.",
    leaveTitle: "Se déconnecter",
    leaveBody:
      "Tu peux te déconnecter à tout moment dans Réglages, ou retirer l'accès depuis https://myaccount.google.com/permissions.",
  },
  en: {
    title: "Privacy",
    intro:
      "Philia is a local app. It has no server-side database. This page explains what stays on your device, and what is processed only for the length of a request.",
    localTitle: "What stays on your device",
    localBody:
      "Your tasks, notes, conversations, and settings stay in your browser's localStorage. Philia does not send them to a database.",
    googleTitle: "Google connection",
    googleBody:
      "If you connect Google, OAuth tokens stay only in an encrypted HttpOnly cookie named philia_google_session, on your device. Gmail and Google Calendar are read to help you sort and reply. Gmail send is optional: Philia sends an email only if you tap Send now, or when a send you scheduled is due while the app is open. If the time passes while Philia is closed, the send goes out as soon as you reopen it. Philia writes to Google Calendar only if the connection already has that permission. Otherwise, events stay in Philia's own calendar.",
    aiTitle: "AI processing",
    aiBody:
      "Email triage, the day plan, replies drafted in the chosen current and tone, and chats are processed transiently through Vercel AI Gateway, using google/gemini-2.5-flash-lite. Philia does not store that content on a server. Scheduled sends stay on your device.",
    leaveTitle: "Disconnect anytime",
    leaveBody:
      "You can disconnect anytime in Settings, or remove access at https://myaccount.google.com/permissions.",
  },
} as const;

export default function PrivacyPage() {
  const { ready, state, patch } = usePhilia();
  const lang = state.lang;
  const copy = COPY[lang];

  return (
    <div className="app-shell safe-top safe-bottom min-h-dvh px-5 pb-10">
      <div className="mb-6 flex items-center justify-between gap-3">
        <a className="quiet-link text-sm" href={withBasePath("/")}>
          {t(lang, "privacyBack")}
        </a>
        <button
          className="quiet-link text-sm"
          onClick={() => patch({ lang: lang === "fr" ? "en" : "fr" })}
        >
          {lang === "fr" ? "EN" : "FR"}
        </button>
      </div>

      <h1 className="text-[1.9rem] font-semibold tracking-tight">{ready ? copy.title : "Confidentialité"}</h1>
      <p className="mt-4 text-[1.02rem] leading-relaxed text-muted">{copy.intro}</p>

      <section className="mt-8">
        <h2 className="section-label">{copy.localTitle}</h2>
        <p className="mt-2 leading-relaxed">{copy.localBody}</p>
      </section>
      <section className="mt-6">
        <h2 className="section-label">{copy.googleTitle}</h2>
        <p className="mt-2 leading-relaxed">{copy.googleBody}</p>
      </section>
      <section className="mt-6">
        <h2 className="section-label">{copy.aiTitle}</h2>
        <p className="mt-2 leading-relaxed">{copy.aiBody}</p>
      </section>
      <section className="mt-6">
        <h2 className="section-label">{copy.leaveTitle}</h2>
        <p className="mt-2 leading-relaxed">
          {lang === "fr"
            ? "Tu peux te déconnecter à tout moment dans Réglages, ou retirer l'accès depuis "
            : "You can disconnect anytime in Settings, or remove access at "}
          <a className="quiet-link" href="https://myaccount.google.com/permissions">
            https://myaccount.google.com/permissions
          </a>
          .
        </p>
      </section>
    </div>
  );
}
