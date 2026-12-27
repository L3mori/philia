# Philia

Philia is a Progressive Web App that helps you run a productive day: today's tasks, revision, and simple advice from five philosophical mentors. It keeps personal data on the device in `localStorage`. Live AI, Gmail, and Google Calendar run on the Vercel app. Privacy details are on `/privacy`.

**Live app:** [https://philia-vert.vercel.app](https://philia-vert.vercel.app)

**GitHub Pages:** [https://l3mori.github.io/philia/](https://l3mori.github.io/philia/)

## Local development

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Production build

Vercel uses the default Next.js build, including `/api/agent`, `/api/email-triage`, `/api/email-reply`, `/api/google/gmail/send`, `/api/calendar-sync`, and Google OAuth routes:

```bash
npm run build
```

This also builds the Eve email-triage agent. For local production, run `npm run build` then `npm start`.

GitHub Pages uses a static export:

```bash
GITHUB_PAGES=true npm run build
```

The static files are written to `out/`. On GitHub Pages, current replies and email drafts fall back to in-character local answers because the API routes are not available. Pushes to `main` deploy automatically through GitHub Actions.

On Vercel, the personal agent and email triage use the AI Gateway with `google/gemini-2.5-flash-lite`. Set `AI_GATEWAY_API_KEY` so model calls use that key when it is present. If the key is unset, the deployment can still authenticate with the project's OIDC token for Eve; `/api/agent` falls back to a local in-character reply when the key is missing.

Live Gmail and Google Calendar connection uses Google OAuth 2.0. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the Vercel project. Optional: `AUTH_SECRET` for cookie encryption; if it is unset, Philia derives the key from `GOOGLE_CLIENT_SECRET`. Authorized redirect URI: `https://philia-vert.vercel.app/api/auth/google/callback`. The GitHub Pages static export cannot run these server routes; use [https://philia-vert.vercel.app](https://philia-vert.vercel.app) for Google sign-in.

When Google is connected, `/api/agent` can read upcoming Calendar events and recent Gmail messages so a current can answer questions about the day, draft emails, and plan tasks. Newly connected sessions also request optional Gmail send permission, used only when you send or schedule a reply.

Scheduled sends stay on the device. Philia sends them while the app is open, or as soon as you reopen it after the chosen time. A true background send would need server-side Google tokens or another service, so the app stays honest about that limit and never sends twice.

`/api/agent`, `/api/email-reply`, and `/api/email-triage` accept the current as `philosopherId`, `mentorId`, or `currentId` (`absurdist` or `absurdiste`), and the tone as `tonality` or `tone`.

## Install on iPhone

1. Open Philia in Safari.
2. Tap **Share**.
3. Choose **Add to Home Screen**.

The home-screen icon opens Philia in standalone mode with the app theme and icon.

## Currents

- Existentialiste
- Absurdiste
- Stoïcien
- Nihiliste
- Épicurien

Each current can speak in four tones: Doux, Direct, Ironique, Poétique.
