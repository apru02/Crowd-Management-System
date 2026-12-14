# Crowd Management System

Frontend for live and historical crowd analytics: login, overview dashboard (occupancy, footfall, dwell time, demographics) and crowd entries.

## Stack

- Svelte 5 (runes) + Vite
- TypeScript
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Class-based dark mode (`dark:` variant), persisted in `localStorage`, defaults to the OS setting
- Inter + JetBrains Mono (self-hosted), Lucide icons

## Design system

Brand, colours, type, spacing and component rules: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).
Tokens are in `src/app.css`; the app currently opens on a live style-guide page.

## Getting started

```bash
cp .env.example .env
npm install
npm run dev
```

| Script            | What it does                      |
| ----------------- | --------------------------------- |
| `npm run dev`     | Start the dev server on :5173     |
| `npm run build`   | Production build to `dist/`       |
| `npm run preview` | Serve the production build        |
| `npm run check`   | Type-check with `svelte-check`    |

## Project layout

```
src/
  app.css                      Design tokens (Tailwind @theme) + base styles
  App.svelte                   App shell
  pages/BrandGuide.svelte      Living style guide
  lib/
    components/brand/          Logo, LogoMark
    components/ui/             Button, Input, Card, Badge
    components/ThemeToggle.svelte
    stores/theme.svelte.ts     Theme state (light / dark / system)
```

Import from `src/lib` with the `$lib` alias.

## Backend

- API base: set `VITE_API_BASE_URL` in `.env`
- Swagger: https://hiring-dev.internal.kloudspot.com/api-docs/
