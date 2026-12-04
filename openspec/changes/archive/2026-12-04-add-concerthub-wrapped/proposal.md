## Why

The yearly statistics view (`/stats`) turned the friend group's concert history into numbers, but it is a page you have to go looking for. At year's end that data deserves a moment: a short, punchy, story-style recap in the spirit of Spotify Wrapped — "14 Konzerte, 31 Bands, Stammlokal Z7, und Mara war 9× dabei" — that plays by itself the first time you open the app once it is released, and that you can share with the group.

It should feel like an event, not a feature: one tap-through story per year, playful copy (including a cheeky one for people with only a single concert), comparisons within the group of friends, and a shareable summary image. And it must be repeatable — next year comes with a new look, while every past year's Wrapped stays reachable from the statistics view, in the design it shipped with.

## What Changes

- Add a full-screen, story-style **Wrapped player** at the new protected route `/wrapped/:year`, rendered **outside** `MainLayout` (no sidebar / header). Instagram-style mechanics: segmented progress bar, auto-advance (8 s per slide, 10 s for list-heavy slides), tap anywhere = pause/resume, swipe left/right = next/back, chevron buttons for mouse users, close, keyboard (arrows, Space, Escape) on desktop. CSS-only animations, honouring `prefers-reduced-motion`.
- Slides in v1 (each slide only appears when it has meaningful data):
  1. Intro ("Dein Konzertjahr {year}")
  2. Concerts attended — plus comparison to the previous year (only when the viewer has data for it) and the viewer's **rank among all users**, naming who is ahead ("Platz 2 von 9. Nur Mara war öfter unterwegs.")
  3. Bands seen live — headliners + opening bands, de-duplicated
  4. Top genre — with top-3 genre bars, background from the existing genre gradients
  5. Top month — with a 12-month bar strip
  6. Locations — distinct count + "Stammlokal" (most visited location)
  7. Top 3 "Konzert-Buddies" (co-attendance)
  8. Carpool — times driven / seats offered / times ridden, with a playful title
  9. Spending — sum of ticket prices of attended concerts ("CHF 480 in Live-Musik investiert") + tickets bought for others
  10. Planning style — average days between joining and the concert, most spontaneous join
  11. "Konzert des Jahres" — the viewer's attended concert with the most participants ("11 von euch waren dabei")
  12. "Noch nicht vorbei" — the viewer's still-upcoming concerts of the year (only when there are any; relevant because the Wrapped releases in early/mid December)
  13. Summary as a playful **Backstage-Pass** on a lanyard with the awarded **title** (rule-based persona, e.g. "Fahrdienst-Legende", "Stammgast", "Ticket-Held") and the key numbers as stickers, with **Pass teilen**, **Zur Statistik**, **Nochmal ansehen**
  - **Rookie variant**: with exactly one attended concert, the story is shortened and includes a cheeky slide ("1 Konzert. Da geht noch was, oder?") and the title "Konzert-Rookie".
- **Availability & autoplay**: each year has a release date in its theme (2026: **4 December** — i.e. immediately; it becomes visible as soon as it is deployed; later years default to 15 December). From that date a Wrapped exists for every viewer with ≥ 1 attended concert in that year. On the first app start inside the autoplay window (release date → 31 January of the following year), the story **plays automatically once**, tracked per user in Firestore (`users/{uid}.wrappedSeen: number[]`) so it does not replay on a second device. Deep links (e.g. a notification opening `/concert/:id`) are never hijacked.
- **Live data**: all numbers are computed client-side from current data, so December concerts that happen after release are included automatically when the Wrapped is watched again later.
- **Entry point in the statistics view**: a "Dein {year}" Wrapped banner above the tiles for the selected year (when available). The view additionally accepts `/stats?year=YYYY` so closing a Wrapped returns to the matching year. No separate menu entry.
- **Per-year themes**: a small theme registry (`themes/2026.ts`, `fallback.ts`) carries release date, palette, fonts and per-slide backgrounds. Slide content and the player are shared; a new year means a new theme file. Past years keep their own theme forever.
- **Sharing in v1**: "Teilen" renders the Backstage-Pass summary as a 1080×2340 PNG (phone-screen ratio 9:19.5) via the Canvas 2D API — no new dependency — and hands it to the Web Share API (`navigator.share({ files })`); where file sharing is unsupported, the PNG is downloaded instead.
- Extend `src/shared/lib/year-stats/` with the new pure aggregators (bands, top venue, spending, tickets bought for others, planning style, group rank, concert of the year, upcoming, previous-year delta, persona) so tiles and story share one source of truth.

## Capabilities

### New Capabilities

- `concerthub-wrapped`: a yearly, story-style personal recap with autoplay-once on release, per-year themes, archive access for past years and a shareable summary image.

### Modified Capabilities

- `year-statistics`: gains the Wrapped entry banner for the selected year and year preselection via the `?year=` query parameter.

## Impact

- **Data:** one new optional field `users/{uid}.wrappedSeen: number[]` (years whose Wrapped the user has already seen). Missing = nothing seen; no migration. No new collections or indexes. Existing rules (`users/{uid}`: owner may write) already allow it — **no rules deploy needed**.
- **Code:**
  - new `src/views/wrapped/` (route view: data loading, year validation, close/back handling)
  - new `src/widgets/wrapped-story/` (player, slides, theme registry, summary card)
  - new `src/features/wrapped-autoplay/` (hook mounted in `MainLayout` that decides whether to auto-open the story)
  - new `src/features/wrapped-share/` (canvas renderer for the share image + share/download)
  - new `src/features/year-stats-data/` (shared one-shot loader for concerts + participations, reused by `/stats` and `/wrapped/:year`)
  - extended `src/shared/lib/year-stats/` (new aggregators + `computeWrapped`)
  - extended `src/shared/lib/share/` (`shareOrDownloadImage`)
  - `src/entities/user/` (`wrappedSeen` on the `User` type, `markWrappedSeen(uid, year)`)
  - `src/views/statistics/` (banner, `?year=` support)
  - `src/app/app.ui.tsx` (route `/wrapped/:year` under `ProtectedRoute`, outside `MainLayout`)
- **No new npm dependencies.** The 2026 theme loads its display font (Unbounded) from Google Fonts, which the service worker already caches at runtime.
- **Firestore cost:** opening a Wrapped = the same two one-shot collection reads as `/stats` (a few hundred docs). The autoplay check only loads data inside the autoplay window and only while the current year is not yet in `wrappedSeen`; afterwards it costs zero extra reads.
