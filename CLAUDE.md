# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Development
npm run dev           # Start Vite dev server
npm run build         # Format + production build
npm run preview       # Preview production build

# Testing
npm run test          # Run tests once (Vitest)
npm run test:watch    # Watch mode
npm run test:ui       # Vitest UI dashboard
npm run test:update   # Update snapshots
npm run test:related  # Run tests related to changed files

# Linting & Formatting
npm run lint          # Check ESLint
npm run lint:fix      # Auto-fix ESLint
npm run format        # Check Prettier
npm run format:fix    # Auto-format

# Commits & Releases
npm run commit        # Interactive conventional commit (czg)
npm run semantic-release:dry  # Dry-run release
```

## Architecture

ConcertHub is a **React 19 + TypeScript + Firebase** PWA for managing concert attendance with carpool coordination. It uses a feature-layered architecture inspired by Feature-Sliced Design.

### Layer structure (`src/`)

| Layer       | Purpose                                                                          |
| ----------- | -------------------------------------------------------------------------------- |
| `app/`      | App shell, global styles, routing, `AuthProvider`                                |
| `entities/` | Domain types and entity-scoped Firestore services (`concert/`, `participation/`) |
| `features/` | Self-contained interaction units (forms, toggles, carpool management)            |
| `widgets/`  | Larger composed UI blocks (lists, cards, detail views)                           |
| `views/`    | Full-page route components                                                       |
| `shared/`   | Firebase config/init, auth service, reusable UI components                       |

### Entity structure (FSD)

Each entity slice follows `model/types.ts` + `api/<name>.service.ts`:

- `entities/concert/` — Concert type + CRUD service (`getAllUpcoming`, `getById`, `create`, `update`, `archive`)
- `entities/participation/` — Participation type + service (`join`, `leave`, `subscribeByConcert`, `assignPassenger`, `removePassenger`, `becomeDriver`, `stopDriving`, `updateTicketStatus`)

### Data flow

- **Auth**: `AuthProvider` (`src/app/providers/auth.provider.tsx`) wraps the app and exposes user state via `useAuth()`. Routes are guarded by `ProtectedRoute` (preserves intended URL on redirect).
- **Database**: Firestore access goes through entity services. Key collections: `concerts`, `participations`, `users`.
- **Auth actions**: `src/shared/auth/auth-service.ts` handles login/register/logout/Google sign-in.

### Key domain concepts

- **Concert**: A gig with band info, location, date/time, price, and an `isArchived` flag.
- **Participation**: Links a user to a concert, tracks `hasTicket`, `isDriver`, `availableSeats`, and `driverId` (for carpooling passengers), plus `ticketPurchasedBy` for ticket-purchase tracking (see "Ticket purchase tracking"). Document ID convention: `${concertId}_${userId}`. Switching driver status happens **in place** on the existing doc — `becomeDriver` / `stopDriving` (never leave + re-join), so `hasTicket` and other state survive. `becomeDriver` clears any passenger assignment (`driverId`); `stopDriving` releases all of that driver's passengers.

### Routing

Routes in `src/app/app.ui.tsx`:

- `/login`, `/register` — public auth pages
- `/` — protected home (concert list)
- `/concert/:id` — nested under `/`, opens concert detail as a URL-synced modal (shareable link, no page reload)

### Path aliases (`@` → `src/`)

Sub-aliases are configured in `tsconfig.json` and `vite.config.ts`:
`@/app`, `@/entities`, `@/features`, `@/widgets`, `@/views`, `@/shared`

### Styling

Tailwind CSS **v4** via `@tailwindcss/vite` plugin — configuration is CSS-based (no `tailwind.config.js`). Use `tailwind-merge` (`twMerge`) for conditional class merging.

### Environment & Firebase

Vite is configured with `envDir: './environments'` (see `vite.config.ts`), so `VITE_FIREBASE_*` vars are read from there — not from `.env` at the repo root. Copy `environments/.env.example` to `environments/.env.local`. Firebase is initialized in `src/shared/api/firebase/config.ts`.

### PWA

The app ships as a PWA via `vite-plugin-pwa` configured in `strategies: 'injectManifest'` mode (see `vite.config.ts`). The service-worker source lives at `src/sw.ts` and is bundled at build time. The SW does two jobs: Workbox precaching + runtime caching of third-party assets, and Firebase Cloud Messaging background-message handling (`onBackgroundMessage`, `notificationclick`).

### Push notifications

- **Client**: `src/shared/notifications/notifications.service.ts` handles permission prompt, FCM token registration (`getToken` with the VAPID key from `VITE_FIREBASE_VAPID_KEY`), and unregister. Tokens live at `users/{uid}/fcmTokens/{tokenId}` in Firestore.
- **UI**: `src/features/notification-settings/` + `/settings` route (via `src/views/settings/`) lets users opt in and toggle three categories: `newConcert`, `newParticipant`, and `newComment`. Preferences persist on `users/{uid}.notificationPrefs`. `newConcert` and `newParticipant` default to `true` when the master switch is first enabled; `newComment` defaults to `false` (opt-in) and a missing field is treated as `false` server-side.
- **Server**: Firestore triggers in `functions/` (Cloud Functions v2, `europe-west1`, Node 24 — `nodejs24` in `firebase.json`; switch to `nodejs26` once it is GA for Cloud Functions) fan out push notifications. `onConcertCreate` pings opted-in users when a concert is created (excluding the creator). `onParticipationCreate` pings the concert creator and co-participants when someone joins (excluding the joiner). `onCommentCreate` pings the concert creator and all participants when a new comment is posted (excluding the author). Invalid tokens are pruned on send.
- **Required env var**: `VITE_FIREBASE_VAPID_KEY` — generate in Firebase Console → Project settings → Cloud Messaging → Web Push certificates.
- **Deploy prerequisites**: Blaze plan (for Cloud Functions — FCM itself is free on Spark). Rules live in `firestore.rules`. Deploy order: `firebase deploy --only firestore:rules`, then `firebase deploy --only functions`.

### Concert comments

- **Storage**: per-concert subcollection `concerts/{concertId}/comments/{commentId}` with `{ text, authorId, authorDisplayName, createdAt, updatedAt? }`. `createdAt` and `updatedAt` are Firestore server timestamps (written via `serverTimestamp()`, enforced in the rules with `== request.time`) so ordering cannot be spoofed by clients; the service converts them to ms epoch numbers on read. `authorDisplayName` is resolved at write time via `userService.resolveDisplayName(uid, fallback)` — same shared helper the participation service uses; it reads `users/{uid}.displayName` and falls back to the caller-supplied name.
- **Service**: `src/entities/comment/api/comment.service.ts` exposes `subscribeByConcert`, `post`, and `edit`. Comments are ordered by `createdAt` ascending. The schema caps text length at 1–2000 chars (enforced in both the service and the security rules).
- **Posting access**: only the concert's creator or a current participant (a doc at `participations/{concertId}_{uid}`) can create comments — enforced both client-side (the input bar is hidden with a hint) and server-side in `firestore.rules`. Editing an own comment is **not** re-gated on participation, so an author who later leaves the concert can still fix typos in their old comments. The rules also lock down the writable field set: create allows only `text/authorId/authorDisplayName/createdAt`; update allows only changes to `text` and `updatedAt`.
- **UI**: `src/widgets/concert-comments/` is a collapsible accordion mounted at the bottom of the concert detail view. Reads are open to every signed-in user. Own comments render right-aligned with the accent color; others render left-aligned with a deterministic per-author color from `src/shared/ui/user-color/`. Authors can edit (but not delete) their own comments; edited entries show "(bearbeitet)" next to the timestamp.
- **Notifications**: opt-in `newComment` category triggers `onCommentCreate` in `functions/src/triggers/on-comment-create.ts` — fans out to the concert creator + all current participants, minus the author, filtered by `notificationPrefs.newComment == true`. Body is `"{author} ({band}): {first 80 chars of text}"`; tap routes to `/concert/{id}`.

### Ticket purchase tracking

- **Data model**: one optional field on `participations` — `ticketPurchasedBy?: string` (uid of whoever bought the ticket; unset or equal to `userId` means self-bought). Existing docs without it render as self-bought with no annotation — no migration needed. There is deliberately **no** paid/unpaid tracking: the app only records _who bought_ a ticket, settling money is left to the group.
- **Self-purchase via the own toggle**: toggling your own "Ich habe mein Ticket" on the Dabei tab (`updateTicketStatus`) always clears `ticketPurchasedBy` — setting your own ticket to "have it" counts as buying it yourself. This is the only way to take a ticket back from a buyer (there is no separate "Selbst gekauft" action).
- **Service** (`entities/participation`): `bulkAssignTickets(concertId, buyerUid, targetUids)` (batched `merge` set of `hasTicket/ticketPurchasedBy`) and `updateTicketStatus` (own toggle, clears the buyer link as above).
- **Relaxed write rules** (`firestore.rules`, `match /participations`): any participant of a concert may update **only** `hasTicket`, `ticketPurchasedBy` on **any** participation for that concert, with `ticketPurchasedBy` (when present) constrained to `request.auth.uid` — you can only mark yourself as buyer (enforced with `.get('ticketPurchasedBy', request.auth.uid)`). Create/delete stay own-doc-only. This trades strict per-user authz for convenience in a small trusted friend group; deploy the rules **before** shipping the UI. Rules unit tests live in the `harden-firestore-writes` change.
- **Flows / UI**: the "Tickets" tab (`widgets/ticket-list`) is read-only — rows are not clickable. It has a "Tickets für andere gekauft" button opening `features/ticket-purchase`, a single checklist of current participants who still need a ticket (buying for someone who isn't a participant yet is out of scope — they join themselves first). Each ticket row bought for someone else shows a "gekauft von {buyer}" annotation. Users change their **own** ticket status on the Dabei tab.

### Yearly statistics

- **Route/View**: protected `/stats` (registered in `src/app/app.ui.tsx` under the `MainLayout` branch, reachable from `app-sidebar` + `mobile-nav-drawer` via a "Statistik" entry). The view lives at `src/views/statistics/` and holds only the year-selector state plus the two-read fetch; the tile grid is `src/widgets/year-statistics/`.
- **Aggregation logic**: `src/shared/lib/year-stats/` — pure functions `(concerts, participations, viewerUid, year) → result`, one file per stat (`total-concerts`, `best-month`, `top-buddies`, `top-genre`, `carpool-balance`, `new-locations`, `first-and-last-show`), composed by `computeYearStats` in `year-stats.ts`. `helpers.ts` holds the "attended" predicate (`attendedInYear`) and `availableYears`. All unit-tested; no Firestore mocks needed. Add or remove a stat by adding/removing a function + tile, not by touching the others.
- **What counts**: a concert is "attended" for `(viewer, year)` iff the viewer has a `participations` doc for it, its `date` is within the selected calendar year (local time), and its `date` is strictly in the past. Archival status is **not** a gate. The year selector lists years the viewer has any participation in (past or future) plus the current year unconditionally, descending.
- **Data loading**: two one-shot `getDocs` reads on mount — `concertService.getAll()` (whole collection, **incl. archived**, unlike `getAllPast`) and `participationService.getAll()` (whole collection, **all users** — needed because "Top 3 Buddies" is a co-attendance stat). No `onSnapshot`; a yearly retrospective is a snapshot, not a live view. Everything is computed client-side; no new schema, index, or Cloud Function.

### ConcertHub Wrapped

- **Route/View**: protected `/wrapped/:year`, registered in `src/app/app.ui.tsx` **outside** the `MainLayout` branch (full-screen story, no sidebar). The view (`src/views/wrapped/`) validates the year, loads data via `useYearStatsData()` (`src/features/year-stats-data/`, shared with `/stats`), computes `computeWrapped(...)` and redirects to `/stats?year=` when the Wrapped is not available. Closing returns to `location.state.from` (autoplay) or `/stats?year=Y`. `/stats` shows a "Dein {year}" banner for available years and accepts `?year=`.
- **Availability** (`src/shared/lib/year-stats/wrapped-availability.ts`): year ≥ 2026 (`FIRST_WRAPPED_YEAR`), today ≥ release date, ≥ 1 attended concert (same "attended" predicate as the statistics). Release dates live in `WRAPPED_RELEASE_DATES` (2026: `2026-12-04`; default `{year}-12-15`) — **not** in the widget themes, because the autoplay feature must not import widgets.
- **Autoplay**: `useWrappedAutoplay(uid)` (`src/features/wrapped-autoplay/`, mounted in `MainLayout`) opens the story once per user and year inside the window release date → 31 Jan of the next year, never on deep links (`/concert/:id`, `/archive/concert/:id`). Seen years are stored in `users/{uid}.wrappedSeen: number[]` (`arrayUnion`, written by the Wrapped view on open — cross-device). The guard is module-level per uid, so it runs at most once per app session.
- **Numbers**: `computeWrapped` composes `computeYearStats` with the Wrapped-only aggregators in `src/shared/lib/year-stats/` (bands seen, venues, spending = sum of list prices, tickets for others, planning style, `groupRank`, `concertOfTheYear`, previous-year delta, upcoming, `persona`). All live-computed; no snapshot. UI copy helpers (`rankLine`, `PERSONA_TAGLINES`, `wrappedSummaryItems`, `formatChf`) are in `wrapped-copy.ts`. Copy tone: no collective nouns like "Crew" — address the group via "ihr/euch", names and "Buddies".
- **Widget** (`src/widgets/wrapped-story/`): `player/` (generic story player — CSS-keyframe progress whose `animationend` advances, so pause can't drift; tap anywhere = pause, swipe/chevrons/arrows = navigate; 8 s per slide, 10 s for list slides via `SlideDef.durationMs`), `slides/` (one `SlideDef` per slide with an `isAvailable` predicate; `buildSequence` skips empty slides and uses a shortened "rookie" path for exactly one concert), `themes/` (per-year look). **Next year**: add `themes/theme-2027.ts`, register it in `themes/index.ts`, add the release date to `WRAPPED_RELEASE_DATES`; past years keep their theme forever.
- **Share**: `src/features/wrapped-share/` draws the "Backstage-Pass" summary as a 1080×2340 PNG (9:19.5) with Canvas 2D in the 390×845 design space (no DOM-capture dependency; long text wraps/shrinks via `text-fit.ts`, never cut; wordmark bottom-left, no app icon) and hands it to `shareOrDownloadImage` (`src/shared/lib/share/share-image.ts`): Web Share with files, else download.
- **QA before a release date**: in dev, `/wrapped/{year}?wrappedPreview=1` bypasses the release date (and does not mark the year as seen).

### Deploy

Firebase Hosting serves the `dist/` output. Build with `npm run build`, then `firebase deploy`.

### Testing

- Framework: Vitest + `@testing-library/react`, JSDOM environment
- `vitest.config.mts` references `.test/vitest.globals.ts` (globalSetup) and `.test/vitest.setup.tsx` (setupFiles — runs `cleanup()` after each test), plus a `@/test-utils` alias pointing at `.test/`.
- `src/entities/**` and `src/app/**` are excluded from coverage
- No tests for `src/app/` or entity modules — focus on features/widgets/shared

### Tooling notes

- ESLint uses **flat config** (`eslint.config.mjs`) with `simple-import-sort` and `unused-imports` plugins — imports must be sorted and unused imports are errors.
- ESLint also enforces `@typescript-eslint/no-unsafe-member-access` as **error** (don't access properties on `any`-typed values — narrow or type them first) and `@typescript-eslint/no-explicit-any` as **warn**.
- Pre-commit hooks (Husky + lint-staged) run ESLint fix + Prettier on staged files.
- Semantic-release on `main` generates changelog and GitHub releases automatically.
- Conventional commits are enforced; use `npm run commit` for the interactive prompt.
- Unused variables must be prefixed with `_` (e.g., `_unused`) — the `unused-imports/no-unused-vars` rule enforces this via `varsIgnorePattern: '^_'`.

### Spec-driven changes (OpenSpec)

The repo uses OpenSpec (`openspec/` with `changes/` and `specs/` subfolders, driven by `openspec/config.yaml`). For non-trivial work, prefer the OpenSpec skills (`/openspec-propose`, `/openspec-apply-change`, `/openspec-archive-change`) over ad-hoc edits so proposals, specs, and tasks stay in sync.
