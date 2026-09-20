# CalebReview Lead Intelligence — Dashboard

Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 frontend, wired to
the FastAPI backend. No login system — see "Auth" below. Brand palette:
Deep Navy `#0B1F3A`, Electric Blue `#2563EB`, Sky Blue `#38BDF8`.

## What's real now (Phase 5)

Every page fetches real data from the backend — no more mock data:

- **Dashboard** (`/`) — real totals, recent leads (with live audit
  scores), recent searches, recent activity — all fetched server-side.
- **Lead Search** (`/leads/search`) — POSTs to `/api/search`, which kicks
  off the backend's background scrape+merge job.
- **Lead History** (`/leads`) — real business list with live status
  columns.
- **Lead Detail** (`/leads/[id]`) — real audit scores/findings; "Run
  Audit," "Generate & Download PDF," and "Generate & Send Email" buttons
  actually call the backend (`LeadActions.tsx`, a client component) and
  refresh the page on completion.
- **Email History** / **Activity Log** — real data from
  `/api/emails/history` (added this phase — the backend didn't have this
  endpoint yet) and `/api/activity`.
- **Settings** — loads/saves real settings, masked key display (shows
  "•••• (saved)" instead of the actual key once set), live connection
  tests, including a Telegram notification test (Phase 6).

## Setup

```bash
npm install
cp .env.local.example .env.local   # fill in backend URL + base path
npm run dev     # http://localhost:3000 — requires the backend running too
npm run build   # production build — verified clean, zero type errors
```

You'll need: a Supabase project with `supabase/schema.sql` (from the
backend) applied, including the one-time SQL at the bottom that creates
your single user row (copy its id into the backend's `DEFAULT_USER_ID`),
and the FastAPI backend running locally or deployed. This frontend
doesn't talk to Supabase directly at all — only the backend does.

## Architecture additions this phase

```
src/
  lib/
    api.ts             # fetch wrapper for the backend — no auth token,
                         # see "Auth" below
    types.ts             # matches the backend's actual JSON field names
                           # (snake_case) — no mapping layer needed
  app/
    (app)/               # route group wrapping every page in the sidebar
                           # layout. URLs are unaffected by the group name.
      layout.tsx
      page.tsx, leads/, settings/, activity/, email-history/
  components/
    LeadActions.tsx       # client component: run audit / generate PDF /
                            # generate+send email, with loading states
```

No `src/proxy.ts`/middleware at all — with no login system there's no
session to gate on, and `basePath` routing (serving the app under
`/lead-gen`) works through `next.config.ts` alone, no middleware
required.

## What I found and fixed while wiring this up

- **Missing backend endpoint**: the Email History page had nothing to
  fetch from — `emails.py` only had `/generate` and `/{id}/send`, no list
  endpoint. Added `GET /api/emails/history` to the backend.
- **`ScoreValue` type mismatch**: the original mock-data-era type used the
  string `"N/A"` for a missing website score; the real backend returns
  JSON `null`. Updated `ScoreBadge` and the type definition to match — a
  silent mismatch here would have made every no-website business's score
  badge render incorrectly once real data started flowing in.
- **Historical, superseded by removing login again**: an earlier version
  of this app had a Supabase Auth login gate living in `proxy.ts`
  (Next.js 16's renamed `middleware.ts`). While that existed, testing the
  `/lead-gen` basePath deployment surfaced three real bugs — an auth
  check that failed open instead of closed when Supabase was unreachable,
  a confirmed open Next.js bug where the middleware matcher misses the
  exact basePath root, and a pathname-prefix issue that caused `/login`
  to redirect to itself in a loop. All three were found by actually
  booting the server and hitting it with curl, not by reading the config.
  Login was removed again (see "Auth" below), which also removed
  `proxy.ts` and every one of those bugs along with it — noting this here
  so the debugging effort isn't invisible, even though the code it
  applied to no longer exists.

## Auth

There's no `/login` page and no `proxy.ts`/middleware — every request
just talks to the backend directly, which treats it as the one fixed
operator (see the backend README for the full reasoning). This also
means `NEXT_PUBLIC_SUPABASE_URL`/`NEXT_PUBLIC_SUPABASE_ANON_KEY` are gone
from `.env.local` — this frontend doesn't talk to Supabase at all, only
the backend does.

**Note on history:** this codebase has gone back and forth once already
— removed → real login restored (fixing the three `proxy.ts` bugs above
along the way) → removed again, at explicit request. If you want real
login back a third time, the working approach was Supabase session
tokens via `@supabase/ssr`, with the backend delegating JWT verification
to Supabase's `/auth/v1/user` endpoint rather than verifying locally
(see the backend README's "Auth" section for why).

**Worth knowing**: this means the dashboard has no access control of its
own. Anyone who can reach its URL can use it. Fine behind `127.0.0.1`,
your own VPN, or a firewall allowlist; worth adding a layer (nginx basic
auth is the simplest option) before this sits on an open public URL.
Verified end-to-end in-sandbox — booted the real frontend
(`npm run build`, confirmed no `/login` route in the output) and the real
backend together and confirmed zero auth-related errors anywhere in the
request chain.

## Deploying to a VPS

`deploy/DEPLOYMENT.md` is the full walkthrough (shared with the backend
repo — same guide covers both), with two paths: **no domain yet** (run
directly on a port, access at `http://YOUR_IP:3000/lead-gen`) or
**you have a domain** (nginx + certbot, subdomain-based). Includes:
- `next.config.ts` now builds with `output: "standalone"` — a
  self-contained ~54MB server bundle instead of needing the full
  `node_modules` tree on the VPS
- `basePath` support (`NEXT_PUBLIC_BASE_PATH` in `.env.local`) for
  running under a path prefix without a domain — **must be set before
  `npm run build`, not just at runtime**, since Next.js bakes it into
  the compiled output. This is called out explicitly in
  `.env.local.example` and `DEPLOYMENT.md` because it's easy to miss.
- `deploy/caleb-frontend.service` — systemd unit running the standalone
  `server.js` on `127.0.0.1:3000`
- `deploy/caleb-review.conf` — nginx reverse proxy (shared with backend,
  for once a domain is in place)
- `deploy/redeploy.sh` — pulls latest, builds, copies static assets into
  the standalone bundle (Next doesn't do this automatically), restarts
  the service

## Known gaps

- **No access control at all** — anyone who reaches the app's URL can
  use it. Fine behind `127.0.0.1`/VPN/firewall allowlist; add nginx basic
  auth or similar before exposing this publicly. See "Auth" above.
- Settings save errors are only logged to the console, not surfaced in
  the UI — worth a toast/inline error.
- The dashboard's recent-leads audit lookup does one API call per lead
  (`Promise.all` over 4 businesses) rather than a batched endpoint —
  fine at this scale, worth a dedicated "recent audits" endpoint if the
  dashboard grows.
