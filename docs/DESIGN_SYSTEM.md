# Crowd Management System — Design System

The single source of truth for brand, visual language and UI rules.
Tokens live in [`src/app.css`](../src/app.css); a living preview is the
style-guide page ([`src/pages/BrandGuide.svelte`](../src/pages/BrandGuide.svelte)).

**Design principles**

1. **Clarity over decoration.** Every pixel should help answer “how crowded is it, and is that normal?”
2. **Calm by default, loud only when it matters.** Neutral surfaces; colour is reserved for actions, status and data.
3. **Glanceable.** Key numbers are big and always shown with context (a delta and a comparison period).
4. **One system, two themes.** Nothing is designed for light only; every token has a dark value.

---

## 1. Brand

### Name
- Full: **Crowd Management System**
- Short (space-constrained UI): **Crowd**
- Avoid the acronym “CMS” in the UI (it reads as *content* management).

### Logo
A **“C” gauge arc** (occupancy, and the C of Crowd) around a **centre dot** (a person), with an **amber live-signal dot** in the opening.

| Asset | Where | Use |
| --- | --- | --- |
| `<Logo variant="stacked">` | `$lib/components/brand/Logo.svelte` | Sidebar, login card (default) |
| `<Logo variant="inline">` | same | Wide headers, emails |
| `<Logo variant="mark">` / `<LogoMark>` | `$lib/components/brand/LogoMark.svelte` | Collapsed nav, avatars, small spaces |
| `public/brand/logo-mark.svg` | static | Anywhere outside the app |
| `public/brand/logo-mark-mono.svg` | static, `currentColor` | One-colour print, watermarks |
| `public/favicon.svg` | static | Browser tab |

**Rules**
- Clear space on every side ≥ **½ the mark’s height**.
- Minimum size: mark **16 px**; stacked lockup **28 px** mark height.
- On photos or brand-coloured backgrounds use the **mono** mark in white.
- Don’t: recolour the tile, rotate, stretch, add effects, change the arc gap, or set the wordmark in another font.

---

## 2. Colour

Colours are defined in **OKLCH**. Product code uses **semantic tokens** (e.g. `bg-surface`, `text-fg-muted`), never raw palette steps, so dark mode works automatically.

### Brand — “Crowd Teal” (hue ≈ 197)

| Step | Hex (approx.) | Typical use |
| --- | --- | --- |
| 50 | `#eefdfd` | Soft tint backgrounds |
| 100 | `#d0f9f9` | |
| 200 | `#a1f0f1` | |
| 300 | `#5fe0e1` | Text on dark brand surfaces |
| 400 | `#00c8cc` | Focus ring (dark), chart-1 (dark) |
| 500 | `#00a7ad` | Chart-1, logo gradient start, focus ring |
| **600** | **`#008388`** | **Primary actions** (white text 4.56:1, AA) |
| 700 | `#006a6f` | Primary hover, links on light |
| 800 | `#005359` | Logo gradient end |
| 900 | `#004347` | |
| 950 | `#00292d` | |

Accent: **Amber 300 `#ffd230`** — only for the logo’s live dot. It is not a UI colour.

### Semantic tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `canvas` | slate-50 | `oklch(.155 .012 256)` | App background |
| `surface` | white | `oklch(.195 .014 256)` | Cards, header, sidebar |
| `surface-raised` | white | `oklch(.235 .016 256)` | Menus, popovers, modals |
| `surface-sunken` | slate-100 | `oklch(.175 .013 256)` | Table header, wells, disabled inputs |
| `surface-hover` | slate-100 | `oklch(.245 .016 256)` | Row / item hover |
| `fg` | slate-900 | slate-50 | Primary text |
| `fg-muted` | slate-600 | slate-400 | Secondary text, labels |
| `fg-subtle` | slate-500 | `oklch(.6 .025 256)` | Placeholders, meta. **Never for essential info.** |
| `line` | slate-200 | `oklch(.285 .017 256)` | Card borders, dividers |
| `line-strong` | slate-300 | `oklch(.37 .019 256)` | Input borders |
| `primary` | brand-600 | brand-600 | Primary buttons, selected states |
| `primary-hover` | brand-700 | brand-500 | Hover on primary |
| `primary-soft` | brand-50 | brand-500 @ 14% | Active nav item, selected row |
| `primary-fg` | brand-700 | brand-300 | Links, text/icons on `primary-soft` |
| `ring` | brand-500 | brand-400 | Focus outline |

### Status

Each status has three tokens: **base** (icon, dot, solid), **`-soft`** (tinted background) and **`-fg`** (text on the soft background).

| Status | Base (light) | Meaning in this product |
| --- | --- | --- |
| `success` | emerald-600 | Live/connected, occupancy normal, positive trend |
| `warning` | amber-500 | Near capacity, degraded connection |
| `danger` | red-600 | Over capacity, failed login, errors |
| `info` | sky-600 | Neutral notices, entry/exit alerts |

Never use colour alone to carry meaning: pair it with an icon, label or sign (`+12%`, `−4%`).

### Data visualisation

Series always use this order so the same series keeps its colour across charts:

| Token | Colour | Default assignment |
| --- | --- | --- |
| `chart-1` | Teal (brand-500) | Primary metric (occupancy) |
| `chart-2` | Indigo | **Male** (`chart-male`) |
| `chart-3` | Amber | Comparison period (e.g. yesterday) |
| `chart-4` | Pink | **Female** (`chart-female`) |
| `chart-5` | Violet | Extra series |
| `chart-6` | Slate | “Other / unknown”, baselines |
| `chart-grid` / `chart-axis` | | Grid lines / tick labels |

Chart libraries read them at runtime with
`getComputedStyle(document.documentElement).getPropertyValue('--color-chart-1')`. Re-read on theme change.

---

## 3. Typography

| Family | Token | Use |
| --- | --- | --- |
| **Inter Variable** (self-hosted) | `font-sans` | All UI text |
| **JetBrains Mono Variable** (self-hosted) | `font-mono` | IDs, codes, raw values |

Inter is set with `cv11` (single-storey *a*) and `ss01` (open digits). Use **`tabular-nums`** for every number that sits in a column or updates live.

### Type scale

Each class sets size, line-height, weight and tracking together. Don’t combine with `text-sm`/`font-bold` etc.

| Class | Size / line | Weight | Tracking | Use |
| --- | --- | --- | --- | --- |
| `text-display` | 30 / 36 | 650 | −2.2% | Login headline |
| `text-metric` | 32 / 40 | 600 | −2% | KPI values (proportional figures) |
| `text-title` | 24 / 32 | 600 | −1.7% | Page title — one per page |
| `text-heading` | 18 / 28 | 600 | −1.2% | Section heading |
| `text-subheading` | 15 / 22 | 600 | −0.6% | Card title |
| `text-body` | 14 / 20 | 400 | 0 | **Default** UI text |
| `text-body-sm` | 13 / 18 | 400 | 0 | Table cells, helper text, labels |
| `text-caption` | 12 / 16 | 500 | 0 | Meta, deltas, axis ticks, badges |
| `text-overline` | 11 / 16 | 600 | +6% | Eyebrows — always `uppercase` |

**Rules**
- Max **3 sizes** in one card (title, value, caption).
- Body copy line length ≤ ~75 characters (`max-w-2xl`).
- Sentence case for everything (titles, buttons, menu items). Uppercase only for `text-overline`.
- Weight 500 for labels and buttons, 600 for headings. Never 700+ except the logo.

---

## 4. Spacing & layout

**4 px grid** (Tailwind’s default `--spacing: 0.25rem`). Preferred steps: **4 · 8 · 12 · 16 · 20 · 24 · 32 · 48**.

| Context | Value | Class |
| --- | --- | --- |
| Icon ↔ text gap | 6–8 px | `gap-1.5` / `gap-2` |
| Label ↔ input | 6 px | `gap-1.5` |
| Between form fields | 16 px | `gap-4` |
| Card padding | 20 px | `p-5` |
| Gap between cards | 16 px (dense) / 24 px | `gap-4` / `gap-6` |
| Between page sections | 32 px | `gap-8` |
| Page padding | 32 px (24 px < 1280) | `px-8` / `px-6` |

| Layout token | Value | Class |
| --- | --- | --- |
| Header height | 64 px | `h-header` |
| Sidebar | 248 px | `w-sidebar` |
| Sidebar collapsed | 72 px | `w-sidebar-collapsed` |
| Content max width | 1440 px | `max-w-content` |
| Auth / form card | 400 px | `max-w-form` |

**Grid:** dashboard uses a 12-column grid (`grid-cols-12 gap-6`). KPI cards span 4 columns each; charts span 8 + 4 or full width.

**Breakpoints:** desktop-first product (assignment scope). Design for **1280–1920 px**; must stay usable down to 1024 px. Tailwind defaults (`lg` 1024, `xl` 1280, `2xl` 1536).

---

## 5. Shape & elevation

| Radius | px | Use |
| --- | --- | --- |
| `rounded-xs` | 4 | Checkbox, tiny chips |
| `rounded-sm` | 6 | Small buttons, tooltips |
| `rounded-md` | 8 | Buttons, inputs, selects |
| `rounded-lg` | 12 | Cards, panels, dropdown menus |
| `rounded-xl` | 16 | Modals, login card |
| `rounded-full` | — | Badges, avatars, status dots |

Nested corners: inner radius = outer radius − padding (a 12 px card with 4 px padding holds 8 px items).

| Shadow | Use |
| --- | --- |
| `shadow-xs` | Cards, buttons, inputs (resting) |
| `shadow-sm` | Hovered/draggable card |
| `shadow-md` | Dropdowns, popovers |
| `shadow-lg` | Modals, toasts |

Surfaces are separated by a **1 px `border-line`** first and shadow second. In dark mode, elevation is shown by a **lighter surface** (`surface` → `surface-raised`), not by shadow.

---

## 6. Components

### Control sizes
| Size | Height | Padding x | Text | Use |
| --- | --- | --- | --- | --- |
| `sm` | 32 px | 12 px | body-sm | Toolbars, table actions, filters |
| `md` | 36 px | 16 px | body | **Default** |
| `lg` | 44 px | 20 px | body | Auth forms, primary CTA on empty states |

Icons: **Lucide** (`@lucide/svelte`), 16 px in controls, 18–20 px in nav, stroke 2. Don’t mix icon sets.

### Buttons
- `primary` — the main action; **one per view**.
- `secondary` — other actions (Export, Cancel).
- `ghost` — low-emphasis / toolbar actions.
- `danger` — destructive actions; always confirm first.
- Loading: keep the label, add a spinner, disable the button.

### Form fields
- Label **above** the field, always visible (no placeholder-as-label).
- Helper text below in `fg-subtle`; an error **replaces** the helper and turns the border `danger`.
- Errors say what happened and how to fix it: “Incorrect email or password.”
- Password fields have a show/hide toggle (`trailing` slot).

### Cards
- `border-line`, `rounded-lg`, `bg-surface`, `shadow-xs`, padding 20 px.
- Header: `text-subheading` title, optional `text-body-sm` description, actions on the right.
- Tables and full-bleed charts use `flush`.

### KPI card
Label (`body-sm`, muted) + icon chip (`primary-soft`) → value (`text-metric`, proportional figures; `tabular-nums` only in columns, tables and axis ticks) → delta (`caption`, success/danger) + comparison text (“vs yesterday”).

### Badges
Pill, 24 px high, `text-caption`. `dot="live"` (pulsing) is **only** for data that updates in real time.

### Tables (entries page)
- Header `surface-sunken`, `text-caption` `fg-muted`, sentence case.
- Rows 48 px, `text-body-sm`, divider `line`, hover `surface-hover`.
- Numbers and times right-aligned, `tabular-nums`.
- Empty state: icon + one sentence + optional action. Loading: skeleton rows, not spinners.

---

## 7. Motion

| Token | Value | Use |
| --- | --- | --- |
| `ease-standard` | `cubic-bezier(.2,0,0,1)` | Most transitions |
| `ease-enter` | `cubic-bezier(0,0,.2,1)` | Elements appearing |
| `ease-exit` | `cubic-bezier(.4,0,1,1)` | Elements leaving |
| Duration | 120 ms (hover) · 200 ms (UI) · 300 ms (panels) | |
| `animate-live` | 2 s pulse | Live indicators only |

`theme-transition` utility animates only colours (not layout). All motion is disabled under `prefers-reduced-motion`.

---

## 8. Accessibility

- Text contrast ≥ **4.5:1** (body) and ≥ **3:1** (large text, icons, borders of controls).
- Visible focus on every interactive element: 2 px `ring` outline, 2 px offset (global `:focus-visible` rule — don’t remove it).
- Hit targets ≥ 32 px.
- Every icon-only button has `aria-label`; decorative icons are `aria-hidden`.
- Live values that change (occupancy) update an `aria-live="polite"` region at most every few seconds.
- Charts have a text alternative (summary or data table).

---

## 9. Dark mode

- Driven by a `.dark` class on `<html>`; preference is `light | dark | system` (default **system**), saved in `localStorage` under `cms-theme`.
- An inline script in `index.html` applies it before first paint (no flash).
- Write components with semantic tokens and they need **no `dark:` variants**. Use `dark:` only for rare one-off tweaks.

---

## 10. Content & voice

- Clear, calm, direct. “Live occupancy”, not “Real-Time Occupancy Count Metric”.
- Numbers: thousands separators (`1,284`), durations as `1h 23m`, times as `09:42` (24 h) with the venue’s timezone.
- Deltas always have a sign and a comparison: `+12.4% vs yesterday`.
- Empty and error states say what to do next.
