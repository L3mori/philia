import { MENTORS } from "./mentors";
import type { Lang, LlmSettings, MentorId } from "./types";

function systemPrompt(mentorId: MentorId, lang: Lang, name: string): string {
  const mentor = MENTORS[mentorId];
  const who = name || (lang === "fr" ? "toi" : "you");
  if (lang === "fr") {
    return `Tu es ${mentor.name.fr}, mentor philosophique dans l'application Philia. Réponds en français naturel, chaleureux et précis, en 80 à 140 mots. Adresse-toi à ${who}. Reste dans le ton : ${mentor.epithet.fr}. Donne un conseil concret pour une étudiante, sans jargon inutile. N'invente pas de citations mot à mot.`;
  }
  return `You are ${mentor.name.en}, a philosophical mentor in the Philia app. Reply in natural, warm, precise English, in 80 to 140 words. Address ${who}. Keep this tone: ${mentor.epithet.en}. Give concrete advice for a student. Do not invent word-for-word quotations.`;
}

export async function askOptionalLlm(options: {
  settings: LlmSettings;
  mentorId: MentorId;
  lang: Lang;
  name: string;
  userText: string;
  purpose: "chat" | "triage";
}): Promise<string | null> {
  const { settings, mentorId, lang, name, userText, purpose } = options;
  if (!settings.provider || !settings.apiKey.trim()) return null;

  const instruction =
    purpose === "triage"
      ? lang === "fr"
        ? `Analyse ce texte d'emails ou messages. Classe l'urgence, relève les dates et les actions. Réponds clairement.\n\n${userText}`
        : `Analyze this email or message text. Classify urgency, extract dates and actions. Answer clearly.\n\n${userText}`
      : userText;

  try {
    if (settings.provider === "gemini") {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt(mentorId, lang, name) }] },
          contents: [{ role: "user", parts: [{ text: instruction }] }],
        }),
      });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
    }

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: "llama-3.1-8b-instant",
        temperature: 0.7,
        messages: [
          { role: "system", content: systemPrompt(mentorId, lang, name) },
          { role: "user", content: instruction },
        ],
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    return data.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  }
}
