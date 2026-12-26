# Philia

Philia is a Progressive Web App companion for daily life, study, focus, and evening journaling, guided by five philosophical mentors. It runs entirely in the browser, works offline, and keeps all data on the device in `localStorage`. No account is required.

**Live app:** [https://l3mori.github.io/philia/](https://l3mori.github.io/philia/)

## Local development

```bash
npm install
npm run dev
```

Then open [http://localhost:3000/philia/](http://localhost:3000/philia/).

## Production build

The app is exported as a static site for GitHub Pages:

```bash
npm run build
```

The static files are written to `out/`. Pushes to `main` deploy automatically through GitHub Actions.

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
