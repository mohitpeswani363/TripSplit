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
| `npm test` | Test money, eligibility and settlement logic (Node 22.18+) |

See [CLAUDE.md](./CLAUDE.md) for product requirements, architecture and conventions.


## Database and deployment

Use a disposable Supabase database to test all files in `supabase/migrations/` in timestamp order. After applying them locally, run `psql -X -v ON_ERROR_STOP=1 -f tests/trip-ledger.sql -f tests/trip-management.sql` against that database as its local administrator. The tests exercise two identities and roll back their fixtures. They cover route revisions, invitations, the ledger, admin-only trip management and profile updates.

The linked database needs the invitation, route planner and trip expenses migrations before the full app can be released. Check its migration history before applying any pending SQL. In a staging deployment, sign in with two separate accounts, create and join a trip, save an itinerary, record a split expense and a partial payment, and verify that balances, insights and expense pins update.

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in Vercel and add the deployment origin to the Supabase Auth redirect allow list. The existing Vercel rewrite serves deep links such as `/join/:code` and trip pages. Run `npm run lint` and `npm run build` before deploying.
