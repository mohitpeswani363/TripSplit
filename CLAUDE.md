# TripSplit — Project Guide

TripSplit is a premium travel-fintech web app for planning group trips, logging shared expenses and settling up fairly. It is a GDG IIT Patna hackathon project. The owner is a beginner, so explain important steps in simple language.

## Tech stack

| Concern    | Choice                                                                   |
| ---------- | ------------------------------------------------------------------------ |
| Framework  | React 19 + TypeScript + Vite                                             |
| Styling    | Tailwind CSS v4 via `@tailwindcss/vite` (tokens in `src/index.css` `@theme`) |
| Routing    | React Router (`createBrowserRouter` in `src/app/router.tsx`)             |
| Backend    | Supabase (Postgres, Auth, RLS). Client: `getSupabase()` in `src/lib/supabase.ts` |
| Icons      | Lucide React                                                             |
| Charts     | Recharts                                                                 |
| Maps       | React Leaflet + OpenStreetMap tiles                                      |
| Deployment | Vercel (`vercel.json` rewrites all routes to `index.html` for SPA routing) |

## Commands

- `npm run dev`: dev server at http://localhost:5173
- `npx tsc --noEmit`: type-check
- `npm run build`: type-check + production build (must pass before any milestone is done)
- `npm run lint`: Oxlint

## Product requirements

Core features, built one milestone at a time:

1. **Trips**: create a trip (name, destination, dates; all money is INR in paise), invite members, and list upcoming, ongoing and past trips.
2. **Expenses**: log shared expenses (amount, payer, category, date, optional location) and split them equally, by exact amounts or by shares between chosen members.
3. **Balances & settlements**: compute who owes whom and suggest the minimum set of payments to settle up. Record settlements.
4. **Insights**: spending charts by category, member and day (Recharts).
5. **Map**: show expense locations on an OpenStreetMap map (React Leaflet).
6. **Auth**: Supabase Auth, where users only see trips they belong to (enforced by RLS).

### Milestone status

- [x] **M1: Project setup and app shell.** Tooling, design tokens, layout (sidebar + mobile drawer), dashboard shell with an empty trips state, and placeholder routes.
- [x] **M2: Supabase + auth.** Typed client, migration `supabase/migrations/20261207000000_initial_schema.sql` (9 tables, RLS, triggers), email/password auth, protected routes. The migration is applied manually in the Supabase SQL Editor.
- [ ] M3: Trips CRUD
- [ ] M4: Expenses + splits
- [ ] M5: Balances & settlements
- [ ] M6: Insights charts and map
- [ ] M7: Polish and Vercel deployment

## Non-negotiable rules

- **No fake backend.** Never simulate persistence with mock data, `setTimeout` or localStorage pretending to be a database. Until a feature is really wired up, show an honest empty or "coming soon" state.
- **No mock financial calculations** in the app. Money logic must be real, deterministic and tested.
- **Money handling:** store amounts as integer minor units (e.g. paise) and never use floating-point arithmetic for money. Handle rounding remainders explicitly so splits always sum to the total.
- **Secrets:** only `VITE_`-prefixed variables reach the browser. The Supabase **publishable** key (`sb_publishable_…`) may be public, because RLS protects the data. Secret keys (`sb_secret_…`, service_role) must never appear in frontend code or any `VITE_` variable. Real values live in `.env.local`, which is gitignored. Keep `.env.example` updated with empty placeholders.
- **Scope:** build one milestone at a time, and do not modify unrelated files.
- Every change must pass `npx tsc --noEmit` and `npm run build`.

## Database & auth notes

- Schema changes go in a NEW file in `supabase/migrations/` (never edit an applied migration), then update `src/types/database.ts` to match.
- Every table has RLS. Helper functions live in the `private` schema (`is_trip_member`, `is_trip_admin`, `can_manage_expense`, `can_view_profile`). Never disable RLS to fix an error.
- Users write only the columns granted to them. `created_by` is always set from `auth.uid()`; the client never sends it.
- Creating a trip: insert WITHOUT `.select()` (the creator's admin membership is added by a trigger after the insert), then fetch it.
- Expenses: an expense and its shares must be saved in ONE transaction (a Postgres function called via `rpc`). A deferred check rejects any expense whose shares don't add up to `amount_paise` exactly.
- Memberships are never deleted: leaving or removal sets `left_at`. A trip always keeps at least one admin.
- Auth state comes from `useAuth()` (`src/features/auth/hooks/useAuth.ts`). Login and signup are wrapped in `GuestRoute`; the app lives under `/app/*` and is wrapped in `ProtectedRoute`.

## Routes

- `/`: public landing page (`features/landing`). Signed-in visitors see "Open app" instead of "Log in".
- `/login`, `/signup`: `GuestRoute`. After login, users go to the page they asked for, or `/app` (`lib/redirect.ts`).
- `/app/*`: `ProtectedRoute` + `AppShell` (dashboard at `/app`, then `/app/trips`, `/app/expenses`, …).
- Pages are lazy-loaded via `src/app/pages.ts`. App links must use `/app/...` paths.

## Architecture

Feature-based folders. Shared code lives at the top level, and feature code lives in `src/features/<feature>/`.

```
src/
├── app/            # App-level wiring: router, lazy page list
├── components/
│   ├── feedback/   # FullScreenLoader, ConfigErrorScreen, ErrorBoundary
│   ├── layout/     # AppShell, Sidebar, MobileHeader, MobileNavDrawer
│   ├── three/      # 3D globe: Globe (public wrapper), GlobeCanvas (lazy), GlobeFallback (SVG), scene/*
│   └── ui/         # Reusable primitives: Button/ButtonLink, Card, EmptyState, Logo, PageHeader/Eyebrow, TextField, Alert
├── config/         # Static config (navigation items)
├── features/       # One folder per feature: components/, pages/, hooks/, api/, types.ts
│   ├── auth/
│   ├── dashboard/
│   ├── expenses/
│   ├── landing/    # Public landing page; data/exampleTrip.ts is landing-only showcase data
│   ├── map/
│   ├── settlements/
│   └── trips/
├── hooks/          # Shared hooks: useInView, useMediaQuery, usePrefersReducedMotion
├── lib/            # Framework-agnostic helpers: cn, supabase, money (formatPaise), webgl
├── pages/          # Generic pages: ComingSoonPage, NotFoundPage
├── types/          # Shared TypeScript types
├── index.css       # Tailwind import + design tokens
└── main.tsx        # Entry point
```

Conventions:

- Import with the `@/` alias (`@/components/ui/Button`). Inside a feature, relative imports are fine.
- Use named exports and one component per file, in PascalCase file names.
- Features may import from shared folders, but not from other features' internals. Exception: any feature may use `features/auth` hooks (`useAuth`) and `lib/displayName`.
- Supabase calls go in `features/<feature>/api/`, never directly inside components.
- New routes are added in `src/app/router.tsx`, and new sidebar items in `src/config/navigation.ts`.

## Design system

"Midnight Voyage": a dark, cinematic travel-fintech look. Theme line: "Every journey connects."

- **Colours** (Tailwind tokens in `src/index.css`):
  - `void-950/900/800/700`: night backgrounds and surfaces (page bg `void-950`, cards `void-900`)
  - `pulse-600/400/200`: electric blue for light, connection and the 3D universe
  - `iris-500`: violet depth accent. Use rarely.
  - `ember-500/300`: travel accent, ONLY for the main action on a screen and meaningful highlights
  - `ink-50…500`: text (`ink-50` primary, `ink-300` secondary, `ink-400/500` muted)
  - Borders are hairlines: `border-white/[0.06–0.12]`.
- **Type:** `font-display` (Instrument Serif; italics for accent words), `font-sans` (Geist) for UI, `font-mono` (Geist Mono) for labels, eyebrows and money. Add `tabular` to figures.
- **Surfaces:** `Card` (`rounded-xl`, hairline border, `void-900`, `shadow-panel`). Keep rounding modest; avoid heavy glassmorphism and stacked gradients.
- **Buttons:** `primary` (ember, one per screen), `secondary` (hairline), `ghost`, `glow` (blue outline for exploratory actions on dark heroes). `buttonClasses()` in `ui/buttonStyles.ts` styles plain anchors.
- **Money display:** always `formatPaise()` from `lib/money.ts` (display only; never for arithmetic).
- **Layout:** mobile-first. The sidebar is fixed at `lg` and up; below that, a top bar and slide-in drawer replace it. App content is capped at `max-w-6xl`, landing content at `max-w-7xl`.
- **Motion:** slow and calm. CSS reveals via `<Reveal>` (landing). Everything respects `prefers-reduced-motion`.
- **Accessibility:** semantic landmarks, `aria-label` on icon-only buttons, decorative SVGs marked `aria-hidden`, a visible ember focus ring, skip links, and charts with screen-reader tables.

### 3D globe rules

- Use `<Globe variant="hero" | "compact" />` from `components/three/Globe`; never import `GlobeCanvas` directly (it must stay lazy so three.js isn't in the main bundle).
- Allowed only on hero-style panels: landing hero and final CTA, the dashboard welcome panel, and the auth brand panel. Never on forms, money tables or data screens.
- Quality tiers live in `components/three/quality.ts` (fewer particles on mobile; a still frame under reduced motion). It pauses off-screen and falls back to an SVG poster without WebGL.
- All animation runs in `useFrame` through refs. Never call `setState` per frame.

### Example data rule

- `features/landing/data/exampleTrip.ts` is static, hand-checked showcase data for the public landing page ONLY. Every view using it shows `<ExampleBadge />`. Never import it in `/app`, and never compute app balances from it.
