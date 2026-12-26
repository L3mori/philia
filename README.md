# Philia

Philia is a Progressive Web App companion for daily life, study, focus, and evening journaling, guided by five philosophical mentors. It runs entirely in the browser, works offline, and keeps all data on the device in `localStorage`. No account is required.

**Live app:** [https://l3mori.github.io/philia/](https://l3mori.github.io/philia/)

## Local development

```bash
npm install
npm run dev
```

Then open [http://localhost:3000](http://localhost:3000).

## Production build

Vercel uses the default Next.js build, including `/api/email-triage` and `/api/calendar-sync`:

```bash
npm run build
```

This also builds the Eve email-triage agent. For local production, run `npm run build` then `npm start`.

GitHub Pages uses a static export:

```bash
GITHUB_PAGES=true npm run build
```

The static files are written to `out/`. Pushes to `main` deploy automatically through GitHub Actions.

On Vercel, the email triage agent uses Eve and the AI Gateway with `google/gemini-2.5-flash-lite`. Set `AI_GATEWAY_API_KEY` so model calls use that key when it is present. If the key is unset, the deployment can still authenticate with the project's OIDC token.

## Install on iPhone

1. Open [https://l3mori.github.io/philia/](https://l3mori.github.io/philia/) in Safari.
2. Tap **Share**.
3. Choose **Add to Home Screen**.

The home-screen icon opens Philia in standalone mode with the app theme and icon.

## Mentors

- Arthur Schopenhauer
- Marcus Aurelius
- Seneca
- Simone de Beauvoir
- Albert Camus

An optional Gemini or Groq API key can be added in Settings. The key stays on the device.
