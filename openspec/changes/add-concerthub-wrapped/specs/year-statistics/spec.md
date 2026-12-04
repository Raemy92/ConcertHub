## ADDED Requirements

### Requirement: Wrapped entry banner for the selected year

The statistics view SHALL show a Wrapped banner above the stat tiles when the Wrapped for the currently selected year is available to the viewer. The banner SHALL link to `/wrapped/{year}`. No separate navigation entry for Wrapped SHALL be added.

#### Scenario: Banner for an available year

- **WHEN** the viewer selects 2026 in the year selector and the Wrapped 2026 is available to them
- **THEN** a banner "Dein 2026" is shown above the tiles and tapping it opens `/wrapped/2026`

#### Scenario: No banner before release

- **WHEN** the viewer selects the current year before its release date
- **THEN** no Wrapped banner is shown

#### Scenario: Past year stays reachable

- **WHEN** in 2027 the viewer selects 2026 and the Wrapped 2026 was available to them
- **THEN** the Wrapped banner for 2026 is shown

### Requirement: Year preselection via query parameter

The statistics view SHALL accept an optional `year` query parameter (`/stats?year=YYYY`). When it names a year contained in the selector options, that year SHALL be preselected; otherwise the current calendar year SHALL be preselected.

#### Scenario: Valid year parameter

- **WHEN** the user opens `/stats?year=2026` and 2026 is in the selector options
- **THEN** 2026 is selected

#### Scenario: Invalid year parameter

- **WHEN** the user opens `/stats?year=1999` and 1999 is not in the selector options
- **THEN** the current calendar year is selected
