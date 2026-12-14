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
Tokens are in `src/app.css`; a live style guide is at `/design-system` in development.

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
  pages/
    auth/Login.svelte          Sign-in screen
    Overview.svelte            Dashboard (placeholder)
    BrandGuide.svelte          Living style guide
  lib/
    api/                       fetch client + endpoint wrappers
    router.svelte.ts           History-API router
    stores/auth.svelte.ts      Session (JWT) state
    components/brand/          Logo, LogoMark
    components/ui/             Button, Input, Checkbox, Card, Badge, Alert
    components/ThemeToggle.svelte
    stores/theme.svelte.ts     Theme state (light / dark / system)
```

Import from `src/lib` with the `$lib` alias.

## Routes & auth

| Path | Access | Screen |
| --- | --- | --- |
| `/login` | Public | Sign in (redirects to `?next=` or `/overview` once signed in) |
| `/overview` | Signed in | Overview dashboard (placeholder) |
| `/design-system` | Dev builds only | Living style guide |

- `POST /api/auth/login` with `{ email, password }` returns `{ token }` (JWT, ~1 h). `401` → `{ errorMessage }`.
- The token is kept in `sessionStorage`, or `localStorage` when “Keep me signed in” is ticked. It is sent as `Authorization: Bearer …` and never logged.
- The app signs out automatically when the token expires or any API call returns `401`.
- Static hosting needs an SPA fallback: `public/_redirects` (Netlify) and `vercel.json` (Vercel) are included.

## Backend

- API base: set `VITE_API_BASE_URL` in `.env`
- Swagger: https://hiring-dev.internal.kloudspot.com/api-docs/

## Credits

- Login photo: [Timon Studler on Unsplash](https://unsplash.com/photos/obZx1LjKKjc), used under the [Unsplash License](https://unsplash.com/license). Stored greyscale, cropped 4:5 and re-encoded as WebP (`src/lib/assets/images/login-crowd.webp`).
