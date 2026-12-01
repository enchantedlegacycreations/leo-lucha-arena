# Leo's Lucha Learning Arena — v18 FORCE-UPDATE FIX (staged 2026-11-30, NOT pushed)

**v18 changes (on top of the v17 package below):** v17's privacy fix never
reached devices that had already used the Arena. The patched app bundle
kept the v16 filename, and the host served JS files with an hours-long
cache lifetime, so returning browsers kept running the cached v16 code —
v17 was live on the server the whole time. v18 changes ONLY how updates
arrive; every v17 behavior (class code before the roster, session-only
storage, the legacy wipe, the goal-label fix) is byte-for-byte in effect.
The three client JS files now carry content-hash names that match their
actual bytes (assets/index-7b2a4fd5.js, teacher-v16-064546c8.js,
teacher-v17-3913298b.js), so a changed file is always a new URL no device
has cached. The privacy wipe also runs inline in index.html, which is
revalidated on every visit, so it cannot be bypassed by a stale script.
And server.ts now sends the HTML shell and the teacher scripts as
"no-cache" with ETag/Last-Modified validators (304 when unchanged),
while content-hashed files under assets/ get an immutable year-long
cache. Push steps are the same GitHub Desktop flow as below; Render
redeploys on its own. Verification: see V18-VERIFICATION.txt.

---

# Leo's Lucha Learning Arena — v17 PRIVACY FIX (staged 2026-11-30, NOT pushed)

**v17 changes (on top of the v16 package below):** the class code and the
offline roster snapshot now live in sessionStorage, not localStorage. In
v16, one code entry permanently unlocked the class roster on that browser:
every later visit auto-loaded the full roster (names, teams, points) with
nothing typed, and a full roster copy sat in localStorage as an offline
snapshot. v17 shows the roster only in the visit where the code is entered
(or a teacher is signed in); a new visit starts at the doors. A small
teacher-v17.js wipes the permanent copies older versions left on a device.
Also fixed: a second teacher's class goal label — their students' meter and
the teacher's goal widget now read that teacher's own saved goal instead of
the legacy class's slot. The server already refused roster data without a
valid code or teacher session in v16 and still does; all v16 flows, class
codes, art and data are unchanged. Verification: 61/61 local checks passed
(see V17-VERIFICATION.txt in this package). Push steps are the same GitHub
Desktop flow as below.

---

# Leo's Lucha Learning Arena — v16 MULTI-TEACHER (staged 2026-11-29, NOT pushed)

**v16 changes (on top of the v15 package below):** the Arena is now
multi-teacher. A brand-new educator can self-serve: the new bilingual
"¿Maestra nueva? · New teacher?" door on the welcome screen walks them
through confirming their teacher Google email, creating their OWN PIN,
and receiving their OWN class code. Every teacher's roster, progress,
assignments and settings are isolated per class; a teacher session is
bound to one teacher and can never open another teacher's class.
JC's account is migrated automatically as the first teacher: his email,
PIN, recovery phrase and live class code are read from the existing
records on first use, and his original Maestro door, PIN-only entry and
class keep working exactly as before. Students join exactly as today —
class code, then their name — now routed to the right teacher's class.
The cold privacy gate is unchanged: a logged-out visitor sees only the
doors. Verification: 43/43 local checks passed (see V16-VERIFICATION.txt
in this package). Push steps are the same GitHub Desktop flow as v4–v15
below; the database connection is unchanged.

---

# Leo's Lucha Learning Arena — standalone deploy package (v8)

This folder is the Arena packaged to run outside Muse, so it can live at
**https://play.enchantedlegacycreations.com** (the school Wi-Fi blocks the
Muse address; JC's website already links to this address from its
"¡A Jugar!" button).

The v4 package was test-run locally before packaging (2026-11-19): the
standalone host boots, the health check answers, the class roster gate
rejects unauthenticated calls (no roster data before the class code,
exactly like the live site), the teacher gate reports itself configured,
and the game data serves. The bundled content pack — now **5,031 audio
clips**, art, and lesson videos — is the same pack verified clip-by-clip
during the v4 build.

## Current package — v8 (2026-11-21)

**Current:** `leo-lucha-arena-v8-jc-review-fixes-2026-11-21.zip` — the
package to download and push. It carries JC's Nov 21 review fixes on top
of v7: the letter-sound clips re-recorded and loudness-normalized to
narration level (the Spanish "i" clip now says a true Spanish "ee"),
single-tap answer select everywhere (no more double-tap), the mission
question card capped to a readable width with Counting the Stones
scaled up to meet it, a hardened sound check, and the Home Base
feelings check-in moved to the very top with the assignment button
directly under it (shown only when an assignment is actually pinned).
The roster privacy gate is unchanged and re-verified: a cold visitor
sees only the welcome screen and the doors.

**Previous (history):** `leo-lucha-arena-v7-four-doors-2026-11-21.zip`
— kept for reference; do not push it. The deploy steps below (GitHub
push, then the database connection) are unchanged from v4 — if the
database is already connected, just push v8 the same way and Render
redeploys on its own.

## What's inside

- `server.ts` — the standalone host (static client + action dispatch +
  blob serving). Starts with `bun run server.ts`, listens on `$PORT`.
- `worker/` — the action runtime bundle the host drives.
- `space/` — the Arena itself: built client, built server actions, the
  bundled content pack (audio clips, art, lesson videos), and `app.db`
  (the class database: roster, progress, teacher-PIN gate — copied
  row-for-row from the live Muse Arena on 2026-11-19).
- `Dockerfile` + `render.yaml` — the Render deploy definition (free tier).
- No secrets are needed and none are in this package: the teacher PIN and
  its recovery phrase live inside `app.db`, exactly as they do today.
  The database connection string (below) is pasted by JC directly into
  Render — it is never written into this package.

## Updating to v4 + turning on the database (the steps that need JC)

v4 adds a permanent home for the class data. Until now, the roster,
Puntos/Rayos, belts, teacher settings, secret pictures and assignments
lived in the Render service's own storage, which a redeploy can wipe
back to the packaged copy. With the database connected, all of that
lives in the database and survives redeploys, sleeps and updates.
**This v4 push is the last wipe-risk deploy** — do the database steps
right after pushing it.

1. **Push v4 (GitHub Desktop):** unzip this package, and in GitHub
   Desktop open the existing `leo-lucha-arena` repository. Replace the
   repository folder's contents with this package's contents (keep the
   hidden `.git` folder that's already there — that's what makes it the
   same repository). Commit the changes (summary: `Arena v4`) and
   **Push**. Render sees the push and redeploys on its own; give it a
   few minutes.
2. **Create the database (Neon — neon.tech):** sign up free (Google
   sign-in is fine — no credit card, the free plan does not expire).
   Create a project (name it `leo-lucha-arena`); Neon creates the
   database automatically. On the project Dashboard, find the
   **Connection string** box and copy the whole string (it starts with
   `postgresql://`).
3. **Connect it (Render — render.com):** open the `leo-lucha-arena`
   service → **Environment** in the left menu → **Add Environment
   Variable**. Key: `DATABASE_URL` · Value: paste the Neon connection
   string → **Save Changes**. The service restarts itself.
4. **Check it:** open **https://play.enchantedlegacycreations.com**,
   wait out the wake-up, and look at the Arena: the welcome doors show
   as always, and after the class code the roster is there. The first
   load against a brand-new database can take a few extra seconds while
   the Arena sets the database up — after that it just works, and class
   progress is permanent from then on.

If step 2–3 are skipped, v4 still runs — it simply keeps its data the
old way (in the service's own storage, wiped on redeploy). The database
is what makes progress permanent, so don't leave it undone.

## Deploy from scratch — the original setup steps (already done in 2026-11)

1. **GitHub** (github.com): sign in (or create a free account), install
   **GitHub Desktop**, unzip this package, and in GitHub Desktop choose
   *Add an Existing Repository* → select the unzipped folder → *Publish
   repository* (name it e.g. `leo-lucha-arena`). This puts the code in a
   repo Render can read.
2. **Render** (render.com): sign up free (Google sign-in is fine — no
   card for the free tier). Choose **New → Blueprint**, connect GitHub,
   pick the `leo-lucha-arena` repo, and **Apply**. Render reads
   `render.yaml`, builds the Docker image, and starts the service.
   First build takes a while (the package is ~300 MB).
3. When the deploy finishes, the service is live at
   **https://leo-lucha-arena.onrender.com** — open it once to confirm
   the Arena loads.
4. **Custom domain**: in the Render service → **Settings → Custom
   Domains** → add `play.enchantedlegacycreations.com`. Render shows a
   DNS target (your service's `onrender.com` address). Then, wherever
   `enchantedlegacycreations.com` DNS is managed (Cloudflare): add one
   record — **Type: CNAME · Name/Host: `play` · Value:
   `leo-lucha-arena.onrender.com`** (use the exact value Render shows),
   with the Cloudflare proxy **on** for this record. Render issues the
   HTTPS certificate automatically once the record resolves (can take
   up to an hour).
5. Open **https://play.enchantedlegacycreations.com** — the website's
   ¡A Jugar! button already points there. Then the real test: open it
   on the **school Wi-Fi**.

## Free-tier fine print

- **Spin-down (Render):** a free service sleeps after ~15 minutes with
  no visitors. The first open after that takes about a minute to wake —
  after that it's fast while in use. In classroom terms: open the Arena
  a couple of minutes before the lesson, or expect a slow first load.
- **The database (Neon free):** free forever, no credit card, no time
  limit, and your data is never deleted on the free plan. The database
  also sleeps when idle (after ~5 minutes) and wakes on its own in
  about a second when the Arena asks for it — the first page load after
  a quiet spell can take a moment longer; that's the wake-up, not a
  problem. 1 GB of storage is far more than a class roster and a year
  of progress will ever use.
- **Without the database:** class progress made on this copy is kept
  while the service lives, but a redeploy/restart can reset it to the
  packaged copy. That is the v3 behavior — the database steps above are
  the fix.
- **Hours:** 750 free instance hours/month per workspace — plenty for
  one classroom service, since sleeping time doesn't count.

## Running it locally (for Juno)

```bash
bun install
bun run server.ts   # PORT env optional, default 10000
# health: GET /healthz
```

Environment knobs (all optional): `PORT`, `SPACE_DIR` (default `./space`),
`ARENA_DATA_DIR` (where app.db + generated blobs live; default = the
space folder), `DATABASE_URL` (when set, ALL persistent state — roster,
progress, teacher settings, secret pictures, assignments — lives in
that external Postgres database instead of the local files; when unset,
behavior is exactly the v3 local behavior). On Render, the defaults are
used, plus the `DATABASE_URL` JC pastes in.
