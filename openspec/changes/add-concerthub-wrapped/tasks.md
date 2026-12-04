## 1. Aggregators (`src/shared/lib/year-stats/`)

- [ ] 1.1 `bands-seen.ts` — `bandsSeen(attended): { total, headliners, openers, names }`; trim + case-insensitive de-dup, first spelling wins, `names` in order of first appearance.
- [ ] 1.2 `top-venue.ts` — `topVenue(attended): { name, count } | null`; tie → most recent visit.
- [ ] 1.3 `spending.ts` — `spending(attended): number`; sum of `price`, ignoring missing/NaN.
- [ ] 1.4 `tickets-for-others.ts` — `ticketsForOthers(attended, participations, viewerUid): number`.
- [ ] 1.5 `planning-style.ts` — `planningStyle(attended, participations, viewerUid): { averageDays, mostSpontaneous: { concert, days } } | null`; days clamped ≥ 0, skips missing `joinedAt`.
- [ ] 1.6 `group-rank.ts` — `groupRank(concerts, participations, viewerUid, year): { rank, of, ahead }`; competition ranking over all users with ≥ 1 attended concert; `ahead` = users with a strictly higher total (`uid`, `displayName`), closest first.
- [ ] 1.7 `concert-of-the-year.ts` — `concertOfTheYear(attended, participations): { concert, participantCount } | null`; tie → later date.
- [ ] 1.8 `previous-year-delta.ts` — `previousYearDelta(concerts, participations, viewerUid, year): number | null` (null when no attended concert in `year - 1`).
- [ ] 1.9 `upcoming-in-year.ts` — `upcomingInYear(concerts, participations, viewerUid, year): Concert[]` (date in year, not past, ascending).
- [ ] 1.10 `persona.ts` — ordered rule list with named threshold constants (design Decision 6), returns `{ id, label }`.
- [ ] 1.11 `wrapped.ts` — `computeWrapped(concerts, participations, viewerUid, year)` returning `YearStats` + the fields above + `genreRanking` (top 3) + `monthCounts` (12 numbers); export from `index.ts`.
- [ ] 1.12 Unit tests for every new aggregator (empty input, single item, ties, boundaries) and for `computeWrapped` with a small seeded dataset.

## 2. Availability & theme registry

- [ ] 2.1 `src/widgets/wrapped-story/themes/types.ts` — `WrappedTheme` (year, releaseDate, fontHref?, fonts, per-slide styles, optional overrides/copy).
- [ ] 2.2 `themes/2026.ts` — release `2026-12-04`, palette from the design canvas (ink `#05060f`, mint `#7cffb2`, violet `#5b3df5`, coral `#ff6b6b`, cream `#f4f1e8`), Unbounded + Inter via Google Fonts, per-slide backgrounds; genre slide uses `GENRE_GRADIENTS`.
- [ ] 2.3 `themes/fallback.ts` + `themes/index.ts` with `themeForYear(year)`.
- [ ] 2.4 `src/shared/lib/year-stats/wrapped-availability.ts` — `FIRST_WRAPPED_YEAR = 2026`, `isWrappedAvailable(year, today, total, releaseDate)`, `autoplayWindowYear(today, releaseDateFor)` (release date → 31 Jan of next year). Unit tests incl. window boundaries.

## 3. User entity

- [ ] 3.1 Add `wrappedSeen?: number[]` to `User` in `src/entities/user/model/types.ts`.
- [ ] 3.2 `userService.markWrappedSeen(uid, year)` — `setDoc(..., { wrappedSeen: arrayUnion(year) }, { merge: true })`.

## 4. Shared data loader

- [ ] 4.1 Create `src/features/year-stats-data/` with `useYearStatsData()` (two one-shot reads, loading/error state, unmount guard) — extracted from `views/statistics/statistics.ui.tsx`.
- [ ] 4.2 Refactor `Statistics` to use the hook (no behaviour change; existing tests stay green).

## 5. Story player (`src/widgets/wrapped-story/player/`)

- [ ] 5.1 Player shell: full-viewport (`100dvh`, safe-area insets), theme applied as CSS custom properties, lazy-injects `theme.fontHref`.
- [ ] 5.2 Segmented progress bar driven by CSS keyframes; `onAnimationEnd` advances; `animation-play-state` for pause; restart on slide change.
- [ ] 5.3 Tap zones (left 30 % back, right 70 % next), press-and-hold pause (> 200 ms), pause button, close button; pause while `document.hidden`.
- [ ] 5.4 Keyboard: `→`/`Space` next, `←` back, `Esc` close (listener scoped to the player's lifetime).
- [ ] 5.5 Accessibility: `aria-live="polite"` slide region labelled "Folie n von m", labelled buttons, focus moved into the player on mount; `prefers-reduced-motion` disables entrance animations.
- [ ] 5.6 Last slide: no auto-advance, no auto-close.
- [ ] 5.7 Component tests (Vitest + Testing Library): next/back via click and keys, pause stops advancing, last slide stays, close callback fires.

## 6. Slides (`src/widgets/wrapped-story/slides/`)

- [ ] 6.1 Slide model `{ id, isAvailable(data), Component }` and `buildSequence(data, theme)` incl. Rookie variant (total === 1). Unit-test the sequence building (skipped slides, rookie path).
- [ ] 6.2 Intro, Concerts (delta + rank copy per design Decision 7a), Bands (chip cloud, "+ N weitere"), Genre (top-3 bars on genre gradient), Month (12-bar strip), Venues (Stammlokal + list), Buddies ("Deine Konzert-Buddies", avatars via `user-color`), Carpool (+ title badge), Spending (CHF + tickets for others), Planning, Konzert des Jahres (avatar stack, "{n} von euch waren dabei"), Upcoming ("Noch nicht vorbei"), Rookie, Summary.
- [ ] 6.3 German copy per slide incl. playful lines per persona; numbers formatted `de-CH` (CHF without decimals for spending).
- [ ] 6.4 Summary slide actions: "Teilen", "Zur Statistik", "Nochmal ansehen" (restart at slide 1).

## 7. Share image (`src/features/wrapped-share/`)

- [ ] 7.1 `renderWrappedShareImage(data, theme, displayName): Promise<Blob>` — 1080×1920 Canvas 2D, waits for `document.fonts.load`, ellipsizes long text via `measureText`.
- [ ] 7.2 `shareOrDownloadImage(file, { title, text })` in `src/shared/lib/share/` — Web Share with files when `canShare({ files })`, otherwise object-URL download; returns `'shared' | 'downloaded' | 'cancelled' | 'failed'`. Unit tests mirroring `share.test.ts`.
- [ ] 7.3 Wire "Teilen" with a busy state and a short feedback message (no message on cancel).

## 8. Wrapped view & route

- [ ] 8.1 `src/views/wrapped/wrapped.ui.tsx` — parse/validate `:year`, load via `useYearStatsData`, compute `computeWrapped`, check availability (redirect to `/stats?year=` / `/stats` otherwise), render player with `themeForYear(year)`.
- [ ] 8.2 On mount for an available year call `userService.markWrappedSeen` once.
- [ ] 8.3 Close handling: `navigate(state.from ?? '/stats?year=Y', { replace: true })`.
- [ ] 8.4 Register `/wrapped/:year` in `src/app/app.ui.tsx` under `ProtectedRoute`, outside the `MainLayout` branch.
- [ ] 8.5 Dev-only preview: with `import.meta.env.DEV` and `?wrappedPreview=1` the release-date check is bypassed.

## 9. Autoplay (`src/features/wrapped-autoplay/`)

- [ ] 9.1 `useWrappedAutoplay()` — window check → `wrappedSeen` check (from user doc) → deep-link guard → one-shot data load → `total >= 1` → `navigate('/wrapped/Y', { state: { from, autoplay: true } })`; session ref guard so it runs at most once.
- [ ] 9.2 Mount the hook in `MainLayout`.
- [ ] 9.3 Tests for the decision logic (extracted as a pure function `shouldAutoplay(...)`): inside/outside window, already seen, deep link, zero concerts.

## 10. Statistics integration

- [ ] 10.1 Wrapped banner component above the tiles for the selected year when available (links to `/wrapped/{year}`), styled per the design canvas.
- [ ] 10.2 `/stats?year=YYYY` preselects the year when it is in the options, else current year.
- [ ] 10.3 Tests: banner shown/hidden by availability; query parameter preselection.

## 11. Verification

- [ ] 11.1 `npm run lint`, `npm run test`, `npm run build` green.
- [ ] 11.2 Manual run with dev preview: full story with a rich dataset, rookie path with one concert, slide skipping (no carpool), upcoming slide, keyboard + tap + hold, reduced motion.
- [ ] 11.3 Autoplay: fresh user doc → autoplays once; reload → no autoplay; deep link `/concert/:id` → no autoplay; second browser with same account → no autoplay.
- [ ] 11.4 Share on a mobile device (native sheet) and on desktop (download); check the PNG layout with long names.
- [ ] 11.5 Rewatch from `/stats` → closes back to `/stats?year=2026`.

## 12. Docs

- [ ] 12.1 Add a "ConcertHub Wrapped" subsection to `CLAUDE.md` (route, autoplay rule + `wrappedSeen`, theme registry and how to add next year's theme, share image).
