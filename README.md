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
| `/overview` | Signed in | Overview dashboard: KPIs, occupancy, demographics, busiest times, live activity |
| `/entries` | Signed in | Crowd entries: paginated visit log with CSV export of the current page |
| `/design-system` | Dev builds only | Living style guide |

- `POST /api/auth/login` with `{ email, password }` returns `{ token }` (JWT, ~1 h). `401` → `{ errorMessage }`.
- The token is kept in `sessionStorage`, or `localStorage` when “Keep me signed in” is ticked. It is sent as `Authorization: Bearer …` and never logged.
- The app signs out automatically when the token expires or any API call returns `401`.
- Static hosting needs an SPA fallback: `public/_redirects` (Netlify) and `vercel.json` (Vercel) are included.

Filters (site, date range, page, page size) live in the URL, so every view can be bookmarked or shared. The last site is remembered per browser.

## Backend

- API base: set `VITE_API_BASE_URL` in `.env`
- Swagger: https://hiring-dev.internal.kloudspot.com/api-docs/
- Analytics endpoints are `POST { siteId, fromUtc, toUtc }` (epoch ms). Times are shown in the **site's** time zone, computed from the UTC fields (`entryLocal` in the entry-exit response is actually UTC).
- The analytics service is slow (3–8 s per call, much slower under parallel load). Calls are queued three at a time, current period first, with a 90 s timeout. Results are cached for 5 minutes, and requests nobody needs any more are aborted.
- **Live data** uses Socket.IO (`auth: { token }`). The event names aren't in the Swagger spec, so `src/lib/live/events.ts` matches alert and occupancy events by name pattern and payload shape. Confirm the exact names there once known.
- **Simulator**: `GET /api/sim/start|stop` needs an admin-role account. Standard accounts get `403`, which the header status menu explains.
- Staging data exists for 16–30 Oct 2026. Ranges with no activity offer a jump to the latest recorded day.

## Credits

- Login photo: [Timon Studler on Unsplash](https://unsplash.com/photos/obZx1LjKKjc), used under the [Unsplash License](https://unsplash.com/license). Stored greyscale, cropped 4:5 and re-encoded as WebP (`src/lib/assets/images/login-crowd.webp`).
