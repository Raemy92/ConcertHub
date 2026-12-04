## Context

ConcertHub already has a per-year statistics view (`/stats`, capability `year-statistics`) backed by pure aggregators in `src/shared/lib/year-stats/` and two one-shot reads (`concertService.getAll()`, `participationService.getAll()`). Wrapped builds on exactly that data and logic — it is a different _presentation_ (story instead of tiles) plus a handful of new aggregators, an autoplay trigger, per-year theming and an image share.

Constraints that shape the design:

- Small trusted friend group (~12 people, a few hundred participation docs per year). Client-side aggregation is trivially cheap; group comparisons are welcome (confirmed by the product owner).
- PWA, mobile-first, German UI. React 19, Tailwind v4, no animation library, and the goal is **no new npm dependencies**.
- The app exists since 2026, so there is no retroactive Wrapped for earlier years.
- Release for 2026 is immediate (4 December 2026, the day the feature ships); later years default to mid-December. Either way some of the year's concerts are still ahead when the Wrapped first plays.

A clickable visual draft (11 slides + the statistics entry banner, sample data) exists as a design canvas and is the reference for look & feel of the 2026 theme.

## Goals / Non-Goals

**Goals:**

- A story-style, auto-advancing, tappable yearly recap that feels like an event.
- Plays automatically **once per user per year**, across devices, without hijacking deep links.
- Past years stay reachable from `/stats`, each in the design it shipped with.
- One source of truth for numbers: tiles and story use the same aggregators.
- Shareable summary image in v1.
- Adding next year's Wrapped = adding a theme file (plus optional bespoke slides), not touching the player.

**Non-Goals:**

- Background music / audio (autoplay with sound is blocked by browsers and is annoying).
- A group-wide Wrapped (all users) as a separate story (a single "Konzert des Jahres" slide is in scope).
- Comment statistics (needs a `collectionGroup('comments')` read; maybe v2).
- Retroactive Wrapped for years before 2026.
- Server-side pre-computation, push notification "Dein Wrapped ist da" (could be a small v2 via a scheduled function).
- Video export of the story; only a static image is shared.
- Editing / hiding individual slides by the user.

## Decisions

### Decision 1: Full-screen route `/wrapped/:year` outside `MainLayout`

**Choice:** Register `/wrapped/:year` under `ProtectedRoute` but as a sibling of the `MainLayout` branch, so it renders without sidebar/header and can own the whole viewport (`100dvh`, safe-area insets).

**Why:** Stories need the full screen; a modal on top of `MainLayout` would fight the layout's scroll container and nav. A real route gives a shareable/bookmarkable URL and correct browser-back behaviour.

**Alternative considered:** Modal like `/concert/:id`. Rejected — the concert modal pattern exists because the list must stay visible underneath; for Wrapped nothing should be visible underneath.

### Decision 2: Availability = release date reached AND ≥ 1 attended concert AND year ≥ 2026

**Choice:** `isWrappedAvailable(year, today, total)` is true iff `year >= FIRST_WRAPPED_YEAR (2026)`, `today >= releaseDateFor(year)`, and `total >= 1` (same "attended" predicate as `/stats`: participation + date in year + date strictly past). A direct visit to `/wrapped/:year` that is not available (unreleased, no concerts, non-numeric year) redirects to `/stats?year=:year` (or `/stats` for garbage input).

**Why:** Keeps the "attended" definition identical to the statistics view, and keeps the Wrapped a year-end event rather than something that can be opened in July.

### Decision 3: Autoplay is date-driven, not update-driven, and tracked in Firestore

**Choice:** A hook `useWrappedAutoplay()` in `src/features/wrapped-autoplay/`, mounted once in `MainLayout`, runs after auth is ready:

```
today in [releaseDate(Y), 31 Jan (Y+1)] for some Y?   no → stop
user.wrappedSeen includes Y?                          yes → stop
current route is a deep link (/concert/:id,
  /archive/concert/:id)?                              yes → stop (re-checked on next navigation)
load concerts + participations (one-shot)
total(viewer, Y) >= 1?                                 no → stop
navigate('/wrapped/Y', { state: { from: location.pathname + search, autoplay: true } })
```

`Y` is the single year whose window contains today (windows cannot overlap). The check runs at most once per app session (a ref guard), so closing the story never re-triggers it.

The seen flag is written when the player **mounts** for an available year — regardless of whether it was opened by autoplay or manually — via `setDoc(users/{uid}, { wrappedSeen: arrayUnion(Y) }, { merge: true })`.

**Why:**

- "First start after the update" cannot be detected reliably (service-worker updates land at different times, and next year there may be no matching update). A date window gives the same user experience and works every year without code.
- Firestore instead of `localStorage`: otherwise the story autoplays once per device/browser. Existing rules (`users/{uid}`: owner may write) already allow the field.
- Marking on mount (not on finish) avoids loops when the user closes after slide 1; they can always rewatch from `/stats`.
- The data load only happens inside the window and before the flag is set, so the trigger is free the rest of the year.

**Trade-off:** If the Firestore write fails (offline), the story may autoplay once more later. Acceptable.

### Decision 4: Live numbers, plus a "Noch nicht vorbei" slide

**Choice:** Everything is computed at view time from current data (no snapshot stored). Concerts later in the year that the viewer already joined are shown on a dedicated slide ("Und es ist noch nicht vorbei: noch 2 Konzerte bis Silvester"), only when there are any.

**Why:** Product decision (variant A: release in December with live data; for 2026 brought forward to 4.12., i.e. immediately). Live computation means a Wrapped rewatched in February automatically includes the late-December shows — the archive stays correct without any freeze mechanism.

**Trade-off:** The numbers someone shared in early December may differ slightly from what they see in January. Fine for a friend group.

### Decision 5: New aggregators live in `shared/lib/year-stats`, composed by `computeWrapped`

**Choice:** Add one pure file per new stat next to the existing ones and a composite `computeWrapped(concerts, participations, viewerUid, year, today)` that returns `YearStats` plus the Wrapped-only fields. Definitions:

| Stat                | Definition                                                                                                                                                                                                                                                                         |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bandsSeen`         | headliners (`band`) + `openingBands` of attended concerts, trimmed, de-duplicated case-insensitively (first spelling wins); returns `{ total, headliners, openers, names }` with `names` ordered by first appearance                                                               |
| `topVenue`          | most frequent `location` among attended concerts; tie → most recent visit; `{ name, count }` or null                                                                                                                                                                               |
| `spending`          | sum of `price` over attended concerts (list price per person, CHF); ignores missing/NaN                                                                                                                                                                                            |
| `ticketsForOthers`  | count of participations on attended concerts with `ticketPurchasedBy === viewer` and `userId !== viewer`                                                                                                                                                                           |
| `planningStyle`     | per attended concert with `joinedAt`: days between `joinedAt` and concert date (≥ 0); returns `{ averageDays, mostSpontaneous: { concert, days } }` or null if no data                                                                                                             |
| `groupRank`         | for every user with ≥ 1 attended concert in the year, compute their total; standard competition ranking (1, 2, 2, 4); returns `{ rank, of, ahead }` where `ahead` lists the users with a strictly higher total (`uid`, `displayName` from their participation docs), closest first |
| `concertOfTheYear`  | the viewer's attended concert with the most participants; tie → later date; `{ concert, participantCount }`                                                                                                                                                                        |
| `previousYearDelta` | `total(year) - total(year - 1)`, only when the viewer has ≥ 1 attended concert in `year - 1`, else null                                                                                                                                                                            |
| `upcomingInYear`    | viewer's participations whose concert date is in `year` and **not** in the past, ascending                                                                                                                                                                                         |
| `persona`           | rule-based title, see Decision 6                                                                                                                                                                                                                                                   |

**Why:** Same reasons as the original statistics design — pure, unit-testable without Firestore mocks, one function per stat. Tiles can later reuse the new stats for free.

### Decision 6: Rule-based persona (title), first match wins

**Choice:** An ordered rule list in `persona.ts`; thresholds as named constants:

1. `total === 1` → **Konzert-Rookie**
2. `groupRank.rank === 1 && total >= 3` → **Konzert-Champion**
3. `drove >= 3 && drove >= total / 2` → **Fahrdienst-Legende**
4. `ticketsForOthers >= 5` → **Ticket-Held**
5. `topVenue.count >= 4 && topVenue.count >= total / 2` → **Stammgast**
6. `distinct genres >= 6` → **Genre-Nomade**
7. `planningStyle.averageDays <= 7` → **Spontan-Zusager**
8. `planningStyle.averageDays >= 60` → **Frühplaner**
9. fallback → **Konzertgänger**

The function returns `{ id, label }`; slides/summary pick a short playful subline per `id` from the theme copy.

**Why:** Deterministic, explainable, testable; no AI or server needed. Order puts the rare and funny titles first.

### Decision 7: Slide catalogue with availability predicates; Rookie variant

**Choice:** A slide is `{ id, isAvailable(w: WrappedData): boolean, Component }`. The default sequence is the catalogue order (intro, concerts, bands, genre, month, venues, buddies, carpool, spending, planning, concert-of-the-year, upcoming, summary). Slides without data are skipped (e.g. no carpool involvement, no genres, no buddies). With `total === 1` the sequence becomes: intro → rookie ("1 Konzert. Da geht noch was, oder?") → genre/buddies if available → upcoming if any → summary.

**Why:** The story must never show "0× gefahren" or empty charts; a predicate per slide keeps that local. The rookie path makes the single-concert case fun instead of sad.

### Decision 7a: Copy tone — no "Crew", speak to the group directly

**Choice:** UI copy never uses a collective noun like "Crew", "Truppe" or "Gang" (product owner finds them cringe). Instead it uses direct address ("ihr", "euch"), real names, and the term "Buddies", which the statistics tile "Top 3 Buddies" already established. Concretely:

| Place               | Copy                                                                                                                                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rank                | rank 1: "Niemand war öfter dabei als du." · exactly one user ahead: "Platz {rank} von {of}. Nur {name} war öfter unterwegs." · otherwise: "Platz {rank} von {of}. Knapp hinter {closest name}." |
| Buddies slide       | headline "Deine Konzert-Buddies", subline "Mit ihnen warst du am meisten unterwegs"                                                                                                             |
| Concert of the year | kicker "Konzert des Jahres", line "{n} von euch waren dabei. Rekord."                                                                                                                           |
| Driving title       | "Fahrdienst-Legende"                                                                                                                                                                            |

Internal identifiers follow the same idea (`groupRank`, `concertOfTheYear`).

### Decision 8: Per-year theme registry; old years keep their theme

**Choice:**

```
src/widgets/wrapped-story/
  player/                 progress bar, tap zones, pause, keyboard, a11y
  slides/                 default slide components (content + copy)
  themes/
    types.ts              WrappedTheme
    2026.ts               palette, fonts, per-slide styles
    fallback.ts           neutral theme
    index.ts              themeForYear(year) => themes[year] ?? fallback

src/shared/lib/year-stats/wrapped-availability.ts
                          WRAPPED_RELEASE_DATES { 2026: '2026-12-04' },
                          releaseDateFor(year) (default `${year}-12-15`)
```

`WrappedTheme = { id, fontHref?, fonts: { display, body }, base: SlideStyle, slides: Partial<Record<SlideId, SlideStyle>>, overrides?: Partial<Record<SlideId, Component>> }` with `SlideStyle = { background, foreground, accent, muted }`. The player applies the slide style inline; a year may also replace a slide component outright via `overrides`.

**Release dates are not part of the theme** (deviation found during implementation): the autoplay trigger is a feature and, per the layer rules, must not import widgets. The release dates therefore live next to the availability logic in `shared/lib/year-stats/wrapped-availability.ts`; a new year adds one entry there plus its theme file.

**Why:** Next year's redesign is a new file, and the 2026 look is frozen in its own file forever — exactly the "archive in its original design" requirement. A fallback means a year without a dedicated theme still works.

### Decision 9: Player mechanics with CSS-driven progress

**Choice:** The current slide's progress segment runs a CSS `@keyframes` width animation (8 s default; `SlideDef.durationMs` = 10 s for list-heavy slides); `onAnimationEnd` advances. Pause = `animation-play-state: paused`, so the bar and the timer can never drift apart. **Tap anywhere toggles pause** (product decision: 6 s felt short and readers want to stop at will); a centred play icon shows the paused state; `document.hidden` also pauses. Because tapping no longer navigates, **navigation is by horizontal swipe** (pointer events on a full-slide gesture surface with `touch-action: pan-y`; ≥ 40 px, horizontal dominant — works for mouse drag too), chevron buttons (visible on `hover: hover, pointer: fine`, screen-reader-only on touch) and `←`/`→`; `Space` pauses, `Esc` closes. Any user navigation resumes playback. Press-and-hold was dropped as redundant. The last slide does not auto-advance or auto-close. `prefers-reduced-motion`: no entrance animations; auto-advance stays (pause is always available). The slide container is `aria-live="polite"` and has an accessible label "Folie n von m".

**Why:** No timer/animation drift, no library, and identical behaviour on all browsers.

### Decision 10: Share image drawn with Canvas 2D, shared as a file

**Choice:** `features/wrapped-share` renders the summary to a **1080×2340** canvas (phone-screen ratio 9:19.5 — product feedback: 9:16 looked off on phones) using the theme palette and fonts (`await document.fonts.load(...)` first; system fallback otherwise). Drawing happens in the design's 390 × 845 coordinate space (`ctx.scale`), so the image matches the in-app "Backstage-Pass" summary 1:1: header "ConcertHub Wrapped {year}", the pass on its lanyard (initials, first name, role = persona, tagline, chips, barcode `CH-WRAPPED-{year}-{total}`), the stickers (Konzerte, Top-Genre, Stammlokal, Ticketpreise stamp, Top-Buddy), confetti, and bottom-left the app wordmark "Concert" + accent "hub" pill (no app icon — it is about to be replaced). Long strings are never cut: `fitText` wraps on spaces and after hyphens and shrinks the font step by step; only below the minimum size is the last allowed line ellipsized. The pass content comes from `wrappedPass()` in `shared/lib/year-stats/wrapped-copy.ts`, shared with the slide. Sticker/pass colours are a `PassPalette` on the theme. `canvas.toBlob('image/png')` → `File('concerthub-wrapped-{year}.png')`. A new helper `shareOrDownloadImage(file, { title, text })` in `shared/lib/share/` uses `navigator.share({ files })` when `navigator.canShare({ files })` is true, otherwise downloads via an object URL; result type `'shared' | 'downloaded' | 'cancelled' | 'failed'` with a small toast/feedback in the UI.

**Why:** `html-to-image`-style DOM capture would add a dependency and is unreliable on Safari with web fonts and gradients. The card is simple enough to draw by hand, and the output is deterministic and testable at the layout-function level.

### Decision 11: Shared data loader for `/stats` and `/wrapped/:year`

**Choice:** Extract the existing two-read loading logic of `Statistics` into `useYearStatsData()` in `src/features/year-stats-data/` (returns `{ concerts, participations, loading, error }`), and use it in both views. The autoplay hook calls the same services directly (it needs a one-shot promise, not React state).

**Why:** Avoids a second copy of the same fetch/abort logic; `shared/` cannot import entities, so a feature slice is the right home.

### Decision 12: Closing returns to where you came from

**Choice:** Close (✕ / Esc / "Zur Statistik") navigates with `replace: true` to `location.state.from` if present (autoplay case), otherwise to `/stats?year={year}`. `Statistics` reads `?year=` to preselect the year (falls back to the current year if invalid or not in the list).

**Why:** Autoplay must feel like an interruption that gives you back your place; the manual path returns to the year you came from. `replace` avoids a back-button loop into the story.

## Risks / Trade-offs

- **Autoplay can feel intrusive** → plays only once per user and year, skippable on every slide, never on deep links.
- **Numbers change after release** (late-December concerts) → intended (Decision 4); the "Noch nicht vorbei" slide makes it explicit.
- **Spending is list price, not what was actually paid** (discounts, tickets bought by others) → copy says "Ticketpreise" rather than "ausgegeben"; acceptable approximation, no paid/unpaid tracking exists by design.
- **Rank comparison could be read as pressure** → product owner explicitly wants it; copy stays playful.
- **Web Share with files is unsupported on some desktop browsers** → download fallback.
- **Display font not cached / offline** → system font fallback in both the story and the share canvas.
- **Firestore write for `wrappedSeen` fails offline** → story may autoplay once more; harmless.
- **Clock/timezone**: release window uses the device's local date, consistent with the rest of the year-stats logic.

## Migration Plan

- No data migration: a missing `wrappedSeen` means "nothing seen".
- No rules deploy needed (owner already may write `users/{uid}`).
- The 2026 release date (`2026-12-04` in `themes/2026.ts`) is already reached, so the Wrapped 2026 goes live — and starts autoplaying — with the deploy itself. In later years the release date gates visibility, so code can ship earlier without being visible. For QA before a release date, a dev-only override (`import.meta.env.DEV` + `?wrappedPreview=1`) bypasses the date check.

## Open Questions

- Final German copy per slide (playful lines) is drafted during implementation and reviewed in the running app; the design canvas has a first version.
- Whether to add a "Dein Wrapped ist da" push notification on release day — out of scope for v1.
