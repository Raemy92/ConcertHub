# concerthub-wrapped Specification

## Purpose

A yearly, Spotify-Wrapped-style personal recap ("ConcertHub Wrapped") presented as a full-screen story at `/wrapped/:year`. It plays automatically once per user and year after its release date (tracked cross-device in `users/{uid}.wrappedSeen`), never interrupts deep links, and stays reachable for past years from the statistics view. Slides are live-computed from the existing `concerts` and `participations` collections, shown only when they have data, with playful German copy that addresses the group by names and "ihr/euch" instead of collective nouns. Each year has its own theme and keeps it forever. The story ends with a "Backstage-Pass" summary that can be shared as a phone-sized PNG.

## Requirements

### Requirement: Full-screen Wrapped route

The application SHALL provide a protected route `/wrapped/:year` that renders the Wrapped story for the authenticated user and the given year in full-screen, without the app sidebar or header of `MainLayout`.

#### Scenario: Authenticated user opens an available Wrapped

- **WHEN** an authenticated user navigates to `/wrapped/2026` and the Wrapped 2026 is available for them
- **THEN** the story player is rendered full-screen, starting at the first slide

#### Scenario: Unauthenticated visitor is redirected to login

- **WHEN** an unauthenticated visitor navigates to `/wrapped/2026`
- **THEN** the existing `ProtectedRoute` redirects to `/login`, preserving `/wrapped/2026` as the intended URL

#### Scenario: Unavailable year redirects to statistics

- **WHEN** the user navigates to `/wrapped/:year` for a year whose Wrapped is not available to them
- **THEN** the app redirects to `/stats?year=:year`

#### Scenario: Invalid year parameter

- **WHEN** the user navigates to `/wrapped/abc`
- **THEN** the app redirects to `/stats`

### Requirement: Wrapped availability

A Wrapped for year `Y` SHALL be available to a user iff all of the following hold: `Y` is 2026 or later; the current local date is on or after the release date defined by the theme for `Y` (2026: 4 December 2026; years without a dedicated theme: 15 December of `Y`); and the user has at least one attended concert in `Y`, using the same "attended" definition as the yearly statistics (participation exists, concert date within `Y`, concert date strictly in the past).

#### Scenario: Before the release date

- **WHEN** today is 1 December 2026 and the user attended 5 concerts in 2026
- **THEN** the Wrapped 2026 is not available

#### Scenario: After release with attended concerts

- **WHEN** today is 4 December 2026 and the user attended 1 concert in 2026
- **THEN** the Wrapped 2026 is available

#### Scenario: No attended concerts

- **WHEN** today is 20 December 2026 and the user has only joined concerts that are still in the future
- **THEN** the Wrapped 2026 is not available

#### Scenario: No retroactive years

- **WHEN** the user has attended concerts in 2025
- **THEN** no Wrapped 2025 is available

### Requirement: Autoplay once per user and year

When the app is opened inside the autoplay window of a year `Y` (from the release date of `Y` up to and including 31 January of `Y + 1`), and the Wrapped `Y` is available to the user, and `Y` is not contained in `users/{uid}.wrappedSeen`, the app SHALL open `/wrapped/Y` automatically, at most once per app session.

#### Scenario: First app start after release

- **WHEN** the user opens the app on the home route on 4 December 2026, has attended concerts in 2026, and `wrappedSeen` does not contain 2026
- **THEN** the app navigates to `/wrapped/2026` automatically

#### Scenario: Already seen on another device

- **WHEN** `wrappedSeen` already contains 2026
- **THEN** the story does not open automatically

#### Scenario: Deep link is not hijacked

- **WHEN** the app is opened directly on `/concert/:id` (e.g. from a push notification) inside the autoplay window
- **THEN** the concert detail opens normally and the story does not open automatically on that route

#### Scenario: Outside the window

- **WHEN** the user opens the app on 5 February 2027 and has never seen the Wrapped 2026
- **THEN** the story does not open automatically, but remains reachable from the statistics view

#### Scenario: Closing does not retrigger

- **WHEN** the story was opened automatically and the user closes it
- **THEN** it does not open automatically again in the same session or on later app starts

### Requirement: Seen state is persisted per user

When the story player is shown for an available year `Y`, the app SHALL add `Y` to the array field `users/{uid}.wrappedSeen` (creating it if missing) without removing other years, regardless of whether the story was opened automatically or manually.

#### Scenario: Manual viewing marks as seen

- **WHEN** the user opens the Wrapped 2026 via the statistics banner before autoplay happened
- **THEN** `wrappedSeen` contains 2026 afterwards and autoplay no longer triggers for 2026

#### Scenario: Missing field

- **WHEN** a user document has no `wrappedSeen` field
- **THEN** it is treated as an empty list

### Requirement: Story player interaction

The story player SHALL show a segmented progress bar with one segment per slide and auto-advance each slide after 8 seconds (10 seconds for slides showing lists: bands, locations, buddies, upcoming concerts). It SHALL support: tapping anywhere on the slide to pause or resume (with a visible paused indicator), swiping left to go forward and right to go back, previous/next buttons for mouse users (screen-reader accessible on all devices), a pause button and a close button in the header, and on keyboard devices `→` (next), `←` (back), `Space` (pause/resume) and `Esc` (close). Navigating to another slide SHALL resume playback. Playback SHALL pause while the document is hidden. The last slide SHALL NOT auto-advance or close by itself.

#### Scenario: Auto-advance

- **WHEN** a non-final slide has been visible for its full duration without pause
- **THEN** the player shows the next slide and its progress segment starts

#### Scenario: Pause keeps progress

- **WHEN** the user pauses halfway through a slide and resumes later
- **THEN** the progress segment continues from where it stopped

#### Scenario: Tap anywhere pauses

- **WHEN** the user taps anywhere on a playing slide (outside of buttons)
- **THEN** playback pauses and a paused indicator is shown, and the next tap resumes playback

#### Scenario: Swipe navigates

- **WHEN** the user swipes left on a slide
- **THEN** the next slide is shown and playback is running, without toggling pause

#### Scenario: Back on first slide

- **WHEN** the user navigates back on the first slide
- **THEN** the first slide stays visible and its progress restarts

#### Scenario: Reduced motion

- **WHEN** the user's system requests reduced motion
- **THEN** slide entrance animations are disabled while navigation and pause keep working

### Requirement: Closing returns to the origin

Closing the story SHALL replace the current history entry with the route the user was on when the story opened automatically, or otherwise with `/stats?year=Y`.

#### Scenario: Close after autoplay

- **WHEN** the story opened automatically from `/archive` and the user closes it
- **THEN** the app shows `/archive`

#### Scenario: Close after manual open

- **WHEN** the user opened the story from the statistics banner for 2026 and closes it
- **THEN** the app shows `/stats?year=2026`

### Requirement: Slide content

The story SHALL be composed from a fixed catalogue of slides, in this order, each shown only when it has meaningful data for the viewer: intro; concerts attended (with difference to the previous year when the viewer attended concerts in the previous year, and the viewer's rank among all users with at least one attended concert in the year); bands seen live (headliners and opening bands, de-duplicated case-insensitively); top genre with the top three genres; top month with a per-month overview; distinct locations with the most visited location; top three buddies ("Deine Konzert-Buddies"); carpool balance; spending (sum of ticket prices of attended concerts, in CHF) with the number of tickets bought for others; planning style (average days between joining and the concert, most spontaneous join); concert of the year (the viewer's attended concert with the most participants); still-upcoming concerts of the year; summary. All numbers SHALL be computed at view time from the current data. User-facing copy SHALL NOT use collective nouns such as "Crew" for the group of users; it addresses the group directly ("ihr", "euch") or by name.

#### Scenario: Slide without data is skipped

- **WHEN** the viewer neither drove nor rode with anyone in the year
- **THEN** the carpool slide is not part of the story

#### Scenario: No previous-year comparison in the first year

- **WHEN** the viewer has no attended concerts in the previous year
- **THEN** the concerts slide shows no year-over-year comparison

#### Scenario: Rank with ties

- **WHEN** the viewer and one other user share the highest number of attended concerts among 9 users with at least one attended concert
- **THEN** the concerts slide states that nobody attended more concerts than the viewer

#### Scenario: Exactly one user ahead

- **WHEN** exactly one user (Mara) attended more concerts than the viewer, and 9 users attended at least one concert
- **THEN** the concerts slide states rank 2 of 9 and names Mara as the only one who attended more concerts

#### Scenario: Several users ahead

- **WHEN** three users attended more concerts than the viewer
- **THEN** the concerts slide states the rank and names the user with the closest higher total

#### Scenario: Upcoming concerts after release

- **WHEN** the viewer has joined two concerts dated after today but within the Wrapped year
- **THEN** a slide lists these two concerts as still to come

#### Scenario: Later rewatch includes new concerts

- **WHEN** the viewer rewatches the Wrapped 2026 in January 2027 after attending a concert on 28 December 2026
- **THEN** that concert is included in all numbers

### Requirement: Key figures stay on one line

Key figures on the slides (year, counts such as concerts or bands, "6×", "CHF 480", "41 Tage", "+2") SHALL always be rendered on a single line; when they do not fit the available width, their font size SHALL shrink until they fit (down to a minimum size). Longer texts (genre, location, band names, the awarded title) MAY wrap between words but SHALL NOT break inside a word. Fitting SHALL be re-evaluated when the available width changes and after web fonts have loaded.

#### Scenario: Year on a narrow phone

- **WHEN** the intro slide shows "2026" on a phone where the year at its maximum size is wider than the slide
- **THEN** "2026" is shown on one line in a smaller size, without its last digit on a new line

#### Scenario: Long word

- **WHEN** the best month is "September" or the title is "Konzertgänger" and the word does not fit at its maximum size
- **THEN** the word is set smaller and stays unbroken

### Requirement: Single-concert variant

When the viewer attended exactly one concert in the year, the story SHALL use a shortened sequence that includes a playful slide acknowledging the single concert, and the awarded title SHALL be "Konzert-Rookie".

#### Scenario: One concert

- **WHEN** the viewer attended exactly one concert in 2026
- **THEN** the story contains the single-concert slide and the summary shows the title "Konzert-Rookie"

### Requirement: Awarded title

The summary SHALL show a title derived by an ordered rule list where the first matching rule wins: Konzert-Rookie (exactly one concert), Konzert-Champion (rank 1 among all users with at least three concerts), Fahrdienst-Legende (drove at least three times and for at least half of the concerts), Ticket-Held (at least five tickets bought for others), Stammgast (most visited location at least four times and for at least half of the concerts), Genre-Nomade (at least six distinct genres), Spontan-Zusager (average planning time at most seven days), Frühplaner (average planning time at least sixty days), otherwise Konzertgänger.

#### Scenario: Rule order

- **WHEN** the viewer drove to 4 of 6 concerts and also bought 6 tickets for others
- **THEN** the title is "Fahrdienst-Legende"

#### Scenario: Fallback

- **WHEN** none of the specific rules match
- **THEN** the title is "Konzertgänger"

### Requirement: Per-year design

Each Wrapped year SHALL be rendered with the theme registered for that year (colours, fonts, per-slide styles, optionally replaced slide components, release date). Years without a dedicated theme SHALL use a fallback theme. A year's Wrapped SHALL keep its theme when viewed in later years.

#### Scenario: Past year keeps its design

- **WHEN** in 2027 the user opens the Wrapped 2026
- **THEN** it is rendered with the 2026 theme, not the 2027 theme

#### Scenario: Year without theme

- **WHEN** a Wrapped is available for a year that has no dedicated theme
- **THEN** it is rendered with the fallback theme and released on 15 December of that year

### Requirement: Summary as Backstage-Pass

The last slide SHALL present the summary as a playful "Backstage-Pass" on a lanyard: the pass shows "ALL ACCESS", the year, the viewer's initials and first name, the awarded title ("Rolle") with its tagline, chips for bands and locations, and a barcode with the code `CH-WRAPPED-{year}-{concerts, 4 digits}`. Key numbers SHALL appear as stickers around the pass — concerts (always), top genre, most visited location (only with at least two visits), sum of ticket prices, top buddy — each only when it has data. The composition SHALL scale down to fit small screens. Actions: "Pass teilen", "Zur Statistik", "Nochmal ansehen".

#### Scenario: Sticker without data

- **WHEN** the viewer visited every location only once
- **THEN** no "Stammlokal" sticker is shown

### Requirement: Share summary as image

The summary slide SHALL offer a "Teilen" action that produces a PNG image in phone-screen proportions (1080×2340, 9:19.5) that matches the "Backstage-Pass" summary slide: the Wrapped year, the viewer's first name and initials, the awarded title with its tagline, the key numbers as stickers, and the app wordmark ("Concert" + accent "hub") in the bottom-left corner. Texts SHALL NOT be cut off: long values wrap and are set smaller; only a value that does not fit even at the minimum size may end with an ellipsis. If the device supports sharing files via the Web Share API, the image SHALL be handed to the native share sheet; otherwise it SHALL be downloaded as `concerthub-wrapped-{year}.png`. Cancelling the share sheet SHALL NOT show an error.

#### Scenario: Native file sharing

- **WHEN** the user taps "Teilen" on a device where `navigator.canShare({ files })` is true
- **THEN** the native share sheet opens with the PNG attached

#### Scenario: Download fallback

- **WHEN** the device cannot share files
- **THEN** the PNG is downloaded and the user sees a short confirmation

#### Scenario: Share cancelled

- **WHEN** the user dismisses the share sheet
- **THEN** no error message is shown

#### Scenario: Long values

- **WHEN** the title is "Genre-Nomade" or the most visited location is "Mühle Hunziken"
- **THEN** both are shown in full (wrapped or set smaller), not cut off
