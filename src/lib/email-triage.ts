import { uid } from "./dates";
import { emailBodyText } from "./email-qualify";
import { pickQuote } from "./mentors";
import { triageText } from "./triage";
import {
  makeDateAnchor,
  resolveMentionedDate,
  sanitizeSuggestedDate,
  type DateAnchor,
} from "./zoned-date";
import type {
  EmailCategory,
  EmailTriageResult,
  Lang,
  LlmSettings,
  MentorId,
  SuggestedCalendarEvent,
} from "./types";

const SAMPLE_TRIAGE_MAILBOX: Record<Lang, string> = {
  fr: `From: Scolarité Université <scolarite@univ-exemple.fr>
To: zeliamulot@gmail.com
Subject: Rappel — partiel de droit constitutionnel le 8 janvier
Date: 26 décembre 2026

Bonjour Zélia,

Petit rappel : le partiel de droit constitutionnel a lieu le jeudi 8 janvier 2027 à 9h00, amphi B.
Merci de déposer votre fiche de lecture sur Moodle avant le 5 janvier 2027 à 23h59.

Cordialement,
Service de la scolarité

From: Léa Martin <lea.martin@example.com>
To: zeliamulot@gmail.com
Subject: Café demain ?
Date: 26 décembre 2026

Coucou Zélia,
Tu es libre demain vers 16h pour un café près de la BU ? J'ai besoin de souffler un peu avant les révisions.
Léa

From: Campus Weekly <news@campusweekly.example>
To: zeliamulot@gmail.com
Subject: Les bons plans de janvier + 20 % sur les agendas
Date: 26 décembre 2026

Cette semaine : soldes d'hiver, playlists d'étude et notre sélection de cafés ouverts tard.
Voir dans le navigateur | Se désinscrire`,
  en: `From: University Registry <registry@univ-example.edu>
To: zeliamulot@gmail.com
Subject: Reminder — constitutional law exam on 8 January
Date: 26 December 2026

Hello Zélia,

A quick reminder: the constitutional law exam is on Thursday 8 January 2027 at 9:00, hall B.
Please upload your reading sheet to Moodle before 5 January 2027 at 23:59.

Best regards,
Student Registry

From: Lea Martin <lea.martin@example.com>
To: zeliamulot@gmail.com
Subject: Coffee tomorrow?
Date: 26 December 2026

Hi Zélia,
Are you free tomorrow around 4pm for a coffee near the library? I need a short break before revision week.
Lea

From: Campus Weekly <news@campusweekly.example>
To: zeliamulot@gmail.com
Subject: January campus deals + 20% off planners
Date: 26 December 2026

This week: winter sales, study playlists, and our list of cafes open late.
View in browser | Unsubscribe`,
};

export function sampleTriageMailbox(lang: Lang): string {
  return SAMPLE_TRIAGE_MAILBOX[lang];
}

const STUDIES = [
  "université",
  "universite",
  "university",
  "examen",
  "exam",
  "partiel",
  "scolarité",
  "scolarite",
  "inscription",
  "bourse",
  "crous",
  "ade",
  "hyperplanning",
  "moodle",
  "devoir",
  "rendu",
  "admin",
  "préfecture",
  "prefecture",
  "caf",
];

const NOISE = [
  "newsletter",
  "unsubscribe",
  "désinscri",
  "desinscri",
  "promo",
  "soldes",
  "offre exclusive",
  "% off",
  "noreply",
  "no-reply",
  "ne pas répondre",
  "view in browser",
  "voir dans le navigateur",
];

function contentWithoutMailHeaders(text: string): string {
  return text
    .split("\n")
    .filter((line) => !/^(?:From|De|To|À|Cc|Date|Subject|Objet)\s*:/i.test(line.trim()))
    .join("\n");
}

function splitEmails(raw: string): { from: string; subject: string; body: string }[] {
  const text = raw.replace(/\r\n/g, "\n").trim();
  if (!text) return [];
  const chunks = text
    .split(/\n(?=(?:From|De)\s*:)/i)
    .map((chunk) => chunk.trim())
    .filter((chunk) => chunk.length > 3);
  const source = chunks.length > 0 ? chunks : [text];
  return source.slice(0, 12).map((chunk) => {
    const from = /^(?:From|De)\s*:\s*(.+)$/im.exec(chunk)?.[1]?.trim() ?? "";
    const subject =
      /^(?:Subject|Objet)\s*:\s*(.+)$/im.exec(chunk)?.[1]?.trim() ??
      chunk.split("\n").find((line) => !/^(?:From|De|Date|To|À)\s*:/i.test(line))?.slice(0, 90) ??
      "";
    return { from, subject, body: chunk };
  });
}

function detectCategory(text: string): EmailCategory {
  const lower = text.toLowerCase();
  const local = triageText(text, "fr")[0];
  if (local?.urgency === "urgent" || /\b(urgent|asap|dernier délai|dernier delai)\b/.test(lower)) {
    return "urgent";
  }
  if (NOISE.some((word) => lower.includes(word))) return "noise";
  if (/(café|cafe|coffee|verre|déjeuner|dejeuner|dîner|diner)/.test(lower)) return "personal";
  if (STUDIES.some((word) => (word === "caf" ? /\bcaf\b/.test(lower) : lower.includes(word)))) return "studies";
  if (local?.urgency === "important") return "studies";
  return "personal";
}

function extractTime(text: string): string {
  const match = /\b(\d{1,2})\s*(?:h|:)\s*(\d{2})?\b/i.exec(text);
  if (!match) return "";
  const hour = Number(match[1]);
  const minute = Number(match[2] ?? "0");
  if (hour > 23 || minute > 59) return "";
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function suggestedEvent(subject: string, body: string, date: string): SuggestedCalendarEvent | null {
  if (!date) return null;
  const lower = `${subject} ${body}`.toLowerCase();
  const kind: SuggestedCalendarEvent["kind"] = /\b(exam|examen|partiel)\b/.test(lower)
    ? "exam"
    : /deadline|rendu|due|à rendre|a rendre/.test(lower)
      ? "deadline"
      : "event";
  return {
    title: subject || (kind === "exam" ? "Examen" : "Événement"),
    date,
    time: extractTime(`${subject} ${body}`),
    notes: contentWithoutMailHeaders(body).slice(0, 180),
    kind,
  };
}

export function normalizeTriageDates(
  results: EmailTriageResult[],
  raw: string,
  anchor: DateAnchor,
): EmailTriageResult[] {
  const chunks = splitEmails(raw);
  return results.map((item, index) => {
    const chunk =
      chunks.find((entry) => entry.subject && entry.subject === item.subject) ?? chunks[index];
    const sourceText = chunk
      ? `${chunk.subject}\n${contentWithoutMailHeaders(chunk.body)}`
      : `${item.subject}\n${item.summary}\n${item.deadline}`;
    const mentioned = resolveMentionedDate(sourceText, anchor.todayKey);
    const deadline =
      sanitizeSuggestedDate({
        candidate: item.deadline,
        sourceText: `${sourceText}\n${item.deadline}`,
        anchor,
      }) || mentioned;
    const eventDate =
      mentioned ||
      sanitizeSuggestedDate({
        candidate: item.suggestedEvent?.date,
        sourceText,
        anchor,
      });
    const kind = item.suggestedEvent?.kind
      ?? (/\b(exam|examen|partiel)\b/i.test(sourceText)
        ? "exam"
        : /deadline|rendu|due|à rendre|a rendre/i.test(sourceText)
          ? "deadline"
          : "event");
    return {
      ...item,
      deadline: deadline || "",
      suggestedEvent: eventDate
        ? {
            title: item.suggestedEvent?.title || item.subject || "Événement",
            date: eventDate,
            time: item.suggestedEvent?.time || extractTime(sourceText),
            notes: item.suggestedEvent?.notes || item.summary,
            kind,
          }
        : null,
    };
  });
}

function nextStepFor(category: EmailCategory, lang: Lang, actions: string[]): string {
  if (actions[0]) return actions[0];
  if (category === "urgent") {
    return lang === "fr" ? "Répondre ou agir aujourd'hui." : "Reply or act today.";
  }
  if (category === "studies") {
    return lang === "fr" ? "Noter l'échéance et préparer le dossier." : "Note the deadline and prepare the paperwork.";
  }
  if (category === "personal") {
    return lang === "fr" ? "Lire à tête reposée, puis répondre si besoin." : "Read when you have a quiet moment, then reply if needed.";
  }
  return lang === "fr" ? "Archiver sans culpabilité." : "Archive it without guilt.";
}

function replyDraft(category: EmailCategory, lang: Lang, name: string): string {
  if (category === "noise") return "";
  const who = name || (lang === "fr" ? "toi" : "you");
  if (lang === "fr") {
    return `Bonjour,\n\nMerci pour votre message. Je vous réponds dès que possible.\n\nBien à vous,\n${who}`;
  }
  return `Hello,\n\nThank you for your message. I will reply as soon as I can.\n\nBest,\n${who}`;
}

export function localEmailTriage(options: {
  raw: string;
  lang: Lang;
  mentorId: MentorId;
  name: string;
  now?: string;
  timezone?: string;
}): EmailTriageResult[] {
  const { raw, lang, mentorId, name } = options;
  const anchor = makeDateAnchor({ now: options.now, timezone: options.timezone });
  return splitEmails(raw).map((mail, index) => {
    const category = detectCategory(mail.body);
    const local = triageText(mail.body, lang)[0];
    const date = resolveMentionedDate(
      `${mail.subject}\n${contentWithoutMailHeaders(mail.body)}`,
      anchor.todayKey,
    );
    const maxim = pickQuote(mentorId, lang, mail.subject.length + index + Date.now()).text;
    return {
      id: uid("mail"),
      from: mail.from,
      subject: mail.subject,
      category,
      summary: (emailBodyText(mail.body) || mail.body.replace(/\s+/g, " ").trim()).slice(0, 220),
      deadline: date,
      nextStep: nextStepFor(
        category,
        lang,
        (local?.actions ?? []).filter((action) => !/^(from|de|subject|objet|date|to|à)\s*:/i.test(action)),
      ),
      suggestedReply: replyDraft(category, lang, name),
      suggestedEvent: suggestedEvent(mail.subject, mail.body, date),
      maxim,
    };
  });
}

export async function enhanceTriageWithUserLlm(options: {
  raw: string;
  lang: Lang;
  mentorId: MentorId;
  name: string;
  settings: LlmSettings;
  current: EmailTriageResult[];
  now?: string;
  timezone?: string;
}): Promise<EmailTriageResult[] | null> {
  const { settings, lang, mentorId, name, raw, current } = options;
  const anchor = makeDateAnchor({ now: options.now, timezone: options.timezone });
  if (!settings.provider || !settings.apiKey.trim()) return null;

  const instruction =
    lang === "fr"
      ? `Tu aides une étudiante à trier ses emails. Aujourd'hui = ${anchor.todayKey}. Fuseau = ${anchor.timeZone}. Résous demain/aujourd'hui à partir de cette date. N'invente aucune année. Réponds uniquement en JSON valide, un tableau d'objets avec: subject, category (urgent|studies|personal|noise), summary, deadline, nextStep, suggestedReply, maxim. Mentor: ${mentorId}. Prénom: ${name}.\n\n${raw}`
      : `Help a student triage emails. Today = ${anchor.todayKey}. Timezone = ${anchor.timeZone}. Resolve tomorrow/today from this date. Never invent a year. Reply only with valid JSON: an array of objects with subject, category (urgent|studies|personal|noise), summary, deadline, nextStep, suggestedReply, maxim. Mentor: ${mentorId}. Name: ${name}.\n\n${raw}`;

  try {
    let text: string | null = null;
    if (settings.provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: instruction }] }],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
    } else {
      const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${settings.apiKey.trim()}`,
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          temperature: 0.3,
          messages: [{ role: "user", content: instruction }],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      text = data.choices?.[0]?.message?.content ?? null;
    }
    if (!text) return null;
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return null;
    const parsed = JSON.parse(jsonMatch[0]) as Partial<EmailTriageResult>[];
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    return parsed.slice(0, 12).map((item, index) => ({
      ...(current[index] ?? current[0]),
      id: current[index]?.id ?? uid("mail"),
      subject: item.subject || current[index]?.subject || "",
      category: (["urgent", "studies", "personal", "noise"] as EmailCategory[]).includes(
        item.category as EmailCategory,
      )
        ? (item.category as EmailCategory)
        : (current[index]?.category ?? "personal"),
      summary: item.summary || current[index]?.summary || "",
      deadline: item.deadline || current[index]?.deadline || "",
      nextStep: item.nextStep || current[index]?.nextStep || "",
      suggestedReply: item.suggestedReply || current[index]?.suggestedReply || "",
      maxim: item.maxim || current[index]?.maxim || "",
    }));
  } catch {
    return null;
  }
}
