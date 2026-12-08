# TripSplit

Plan group trips, track shared expenses and settle up fairly.
Built for the GDG IIT Patna hackathon.

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router · Supabase · Lucide React · Recharts · React Leaflet (OpenStreetMap) · Vercel

## Getting started

```bash
npm install
cp .env.example .env.local   # then fill in values (only needed once Supabase is connected)
npm run dev                  # opens at http://localhost:5173
```

## Scripts

| Command             | What it does                              |
| ------------------- | ----------------------------------------- |
| `npm run dev`       | Start the local dev server with hot reload |
| `npx tsc --noEmit`  | Type-check the project                    |
| `npm run build`     | Type-check and create a production build  |
| `npm run preview`   | Serve the production build locally        |
| `npm run lint`      | Lint with Oxlint                          |

See [CLAUDE.md](./CLAUDE.md) for product requirements, architecture and conventions.
