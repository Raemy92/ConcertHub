---
name: dependency-check
description: Prüft Node-Runtime, npm-Abhängigkeiten (root + functions), Sicherheitslücken, veraltete/deprecated Pakete, GitHub Actions und Supply-Chain-Hygiene von ConcertHub, zeigt eine priorisierte Tabelle (dringend / empfohlen / optional) und setzt danach die gewählte Stufe auf einem eigenen Branch um. Verwenden bei /dependency-check oder wenn der Nutzer Dependencies, Node-Version oder npm audit aufräumen will.
argument-hint: '[report-only]'
---

# /dependency-check

Ziel: Ein vollständiger, ehrlicher Überblick über den Update- und Sicherheitszustand des Repos, und danach genau die Stufe umsetzen, die der Nutzer wählt. Kommunikation mit dem Nutzer auf **Deutsch**.

Wird `report-only` als Argument übergeben: nur Schritte 1–4, keine Auswahl, keine Änderungen.

---

## Schritt 1: Fakten sammeln (read-only)

Vom Repo-Root aus:

```bash
node .claude/skills/dependency-check/collect.mjs --out "<scratchpad>/dependency-report.json"
```

`<scratchpad>` ist das Scratchpad-Verzeichnis der Session. Das Script installiert und ändert nichts. Es liefert auf stdout kompaktes JSON mit:

- `runtime`: lokale Node/npm-Version, `.nvmrc`, `firebase.json` → `functions[].runtime`, `node-version` + `uses:` aus allen Workflows, offizieller Node-Release-Plan (`nodeReleaseSchedule` mit `status` / `end`)
- `packages[]` (je Verzeichnis mit `package.json`, aktuell `.` und `functions`): `engines`, `audit` (pro Paket: severity, direct, `prod` = auch ohne devDeps betroffen, `fix`, GHSA-IDs), `auditProdOnly`, `outdated` (mit `toWanted` / `toLatest` = patch/minor/major), `deprecatedDirect`, `auditSignatures`, `lsProblems`
- `hygiene`: Dependabot/Renovate vorhanden?, `.npmrc`, getrackte `.env*`-Dateien

Details zu einzelnen Advisories bei Bedarf aus der `--out`-Datei lesen (z. B. per `node -e`), nicht die ganze Datei einlesen.

Schlägt ein Teil fehl (offline, `node_modules` fehlt), das im Report vermerken statt zu raten. Fehlen `node_modules`, zuerst `npm ci` im betroffenen Verzeichnis vorschlagen.

## Schritt 2: Externe Fakten verifizieren

Nicht aus dem Gedächtnis beantworten, sondern nachschauen:

1. **Cloud Functions Runtime-Support**: Welche `nodejsXX`-Runtimes sind für Cloud Functions (2nd gen) GA, welche deprecated / decommissioned? Ziel-Runtime = höchste **GA**-Version, die gleichzeitig Node-LTS ist. Ist die gewünschte Node-Version (z. B. 26) noch nicht GA, die höchste GA-Version nehmen und das im Report klar sagen. Quellen, in dieser Reihenfolge:
   - **Firebase CLI selbst** (zuverlässig, funktioniert auch ohne Web-Zugriff, und genau diese Liste entscheidet beim Deploy): `npm pack firebase-tools@latest` in ein eigenes, leeres Scratchpad-Verzeichnis, entpacken (`tar -xzf`), dann `package/lib/deploy/functions/runtimes/supported/types.js` lesen (nur lesen, nichts daraus ausführen). Dort stehen pro Runtime `status` (GA/beta/deprecated), `deprecationDate`, `decommissionDate`.
   - ergänzend <https://docs.cloud.google.com/functions/docs/runtime-support> per web-fetch, falls verfügbar
   - Ist das `decommissionDate` der aktuell konfigurierten Runtime erreicht, sind keine Deploys mehr möglich. Das im Report ausdrücklich sagen.
2. **GitHub Actions**: aktuelle Major-Versionen der verwendeten Actions, z. B. `gh api repos/actions/checkout/releases/latest --jq .tag_name` (analog `actions/setup-node`).
3. **Firebase CLI**: `npm view firebase-tools version` (ist nicht als devDependency installiert, wird global oder per `npx` genutzt).

## Schritt 3: Bewerten

Jede Erkenntnis bekommt genau eine Priorität. Gleichartige Funde zu **einer Zeile pro Massnahme** bündeln (z. B. „`npm audit fix` im root behebt 31 transitive Lücken“), nicht 50 Einzelzeilen.

### 🔴 Dringend

- **critical**-Lücke, egal ob prod oder dev
- **high**-Lücke in einer prod-Abhängigkeit (`prod: true`). Root-prod landet im Browser-Bundle, `functions`-prod läuft serverseitig mit Admin-Rechten. Beides zählt.
- **high**-Lücke in Tools, die in CI mit Secrets laufen (`semantic-release`, `@semantic-release/*`, `@actions/*`, `undici` in dieser Kette), weil der Release-Job `GITHUB_TOKEN` mit `contents: write` hat
- Node-Runtime eines Deploy-/CI-Ziels (`firebase.json` runtime, Workflow `node-version`) ist **EOL** oder in < 3 Monaten EOL, bzw. die Cloud-Functions-Runtime ist deprecated
- `npm audit signatures` meldet ungültige/fehlende Signaturen (`auditSignatures.status` = `signature-problem`). Bei `fetch-error` einmal wiederholen; bleibt es dabei, als 🟡 mit betroffenem Paket melden, nicht als 🔴
- `.env`-Dateien mit echten Werten sind getrackt (`.env.example` ist ok)

### 🟡 Empfohlen

- übrige Lücken (high in dev, moderate, low), sofern ohne Major-Sprung fixbar
- patch/minor-Updates innerhalb der Ranges (`toWanted` ≠ `none`)
- inkonsistente Node-Versionen (z. B. `functions/package.json` engines ≠ `firebase.json` runtime ≠ CI), fehlende `.nvmrc` / fehlendes root-`engines`
- direkte Abhängigkeiten mit `deprecated`-Meldung (z. B. Version nicht mehr supported)
- veraltete Major-Versionen von GitHub Actions (alte Actions laufen oft auf alten Node-Runtimes)
- `lsProblems` (extraneous / invalid / missing)
- veraltetes `caniuse-lite`/Browserslist (`npx update-browserslist-db@latest`)
- `unreviewedInstallScripts` (npm ≥ 11.20): jedes gelistete Install-Script lesen und dann in `allowScripts` per `npm install-scripts approve|deny <pkg>` entscheiden, im root **und** in `functions`. Nur erlauben, was für Build/Laufzeit nötig ist (z. B. native Binaries). Bisher bewusst verweigert: `@firebase/util` (nur für App Hosting mit `FIREBASE_WEBAPP_CONFIG`) und `protobufjs` (gibt nur eine Versionswarnung aus).
- Husky-/Hook-Deprecations, die beim Committen angezeigt werden

### 🟢 Optional

- Major-Updates ohne Sicherheitsgrund (`toLatest` = major, inkl. `major (0.x minor)`)
- Härtung: `.github/dependabot.yml` (npm für `/` und `/functions`, plus `github-actions`, gruppiert, wöchentlich), Actions auf Commit-SHA pinnen, `.npmrc`-Härtung (nur Optionen vorschlagen, die die installierte npm-Version laut `npm help config` kennt)
- Folgeanpassungen nach Runtime-Wechsel, z. B. `functions/tsconfig.json` `target` anheben

Lücken, die nur per Major-Sprung fixbar sind (`fix` enthält `(MAJOR)`), behalten ihre Sicherheits-Priorität. In der Spalte „Risiko“ wird der Major-Sprung vermerkt.

### Fallstricke beim Bewerten

- **`npm audit` schlägt manchmal ein Downgrade als „Fix“ vor** (z. B. `firebase@9.14.0`, `semantic-release@21`, `vite-plugin-pwa@1.1.0`). Das nie übernehmen. Stattdessen prüfen, ob die neueste Version der Elternkette die verwundbare Abhängigkeit los ist (`npm view <parent>@latest dependencies`).
- **Lücken in gebündelten Abhängigkeiten** (z. B. `tar`, `minimatch` innerhalb von `npm`, das `@semantic-release/npm` mitbringt) lassen sich per `overrides` nicht erreichen. Als „upstream, nicht behebbar“ markieren.
- **Prod-Lücke ≠ im Browser-Bundle**: Bei Paketen, die nur in Node laufen (z. B. `@grpc/grpc-js` unter `firebase`), mit `grep -rl <paket> dist/` prüfen, ob es überhaupt ausgeliefert wird. Wenn nicht: Priorität senken und das begründen.
- `npm audit` lädt bei jedem Lauf die neuesten Advisories. Nach `npm audit fix` können neue Lücken auftauchen, die beim Scan noch nicht bekannt waren.

## Schritt 4: Report

Zuerst eine Zeile Zusammenfassung (z. B. „53 Lücken root / 12 functions, davon 8 critical; Functions-Runtime Node 20 ist EOL“), dann **eine** Tabelle, sortiert nach Priorität:

| #   | Prio | Bereich | Was               | Ist → Soll          | Warum                       | Risiko/Aufwand       |
| --- | ---- | ------- | ----------------- | ------------------- | --------------------------- | -------------------- |
| 1   | 🔴   | Runtime | Functions-Runtime | nodejs20 → nodejs24 | Node 20 EOL seit 2026-04-30 | gering, Deploy nötig |
| 2   | 🔴   | root    | `npm audit fix`   | 8 critical, 20 high | …                           | gering               |
| …   |      |         |                   |                     |                             |                      |

- **Bereich**: `Runtime`, `root`, `functions`, `CI`, `Hygiene`
- **Risiko/Aufwand**: gering (patch/minor, Config), mittel (Major mit kleinem Migrationsguide), hoch (Major mit Breaking Changes in genutzter API)

Danach kurz die empfohlene Reihenfolge, falls sie von der Tabellen-Reihenfolge abweicht, und offene Fragen (z. B. „Node 26 ist für Cloud Functions noch nicht GA“).

## Schritt 5: Auswahl

Mit `AskUserQuestion` eine Frage stellen (Header „Umfang“). In der description jeder Option steht, wie viele Tabellenzeilen sie umfasst:

- **Nur dringend (🔴)**
- **Dringend + empfohlen (🔴🟡)**
- **Alles (🔴🟡🟢)**
- **Nichts, nur Report**

Über „Other“ kann der Nutzer eigene Zeilennummern angeben (z. B. „1–5, 9“). Das respektieren.

## Schritt 6: Umsetzung

### Vorbereitung

1. Working tree muss sauber sein. Sonst stoppen und nachfragen.
2. Branch von `develop` (Gitflow des Repos: `develop` → `main`):
   `git switch develop && git pull --ff-only && git switch -c chore/dependency-update-<YYYY-MM-DD>`
   Scheitert `git pull` (z. B. SSH-Key in der Shell nicht verfügbar), mit dem lokalen `develop` weiterarbeiten, aber vorher `git rev-parse develop origin/develop` vergleichen und dem Nutzer sagen, dass nicht frisch gefetcht wurde.
3. **Baseline** messen, bevor irgendetwas geändert wird, damit vorbestehende Fehler nicht als Regression gelten:
   - `npm run lint`
   - `npm run test`
   - `npx vite build` (nicht `npm run build`, das formatiert das ganze Repo um)
   - `npm --prefix functions run build`
   - `npx tsc --noEmit -p .` (Typecheck inkl. `vite.config.ts`; der Vite-Build selbst prüft keine Typen)
   - `npx prettier --check .`

### Reihenfolge

Jeweils nur die gewählten Zeilen:

1. **Runtime** (zuerst, damit alle Paket-Updates gegen die neue Runtime getestet werden). Alle Stellen synchron halten:
   - `firebase.json` → `functions[].runtime` (massgeblich für den Deploy, überschreibt `engines`)
   - `functions/package.json` → `engines.node`
   - `.github/workflows/*.yml` → `node-version`
   - `.nvmrc` (anlegen, nur Major, z. B. `26`) und root-`package.json` → `engines.node` (z. B. `">=24"`, nicht zu eng)
   - Abschnitt „Environment“ in `CLAUDE.md`, falls dort Versionen stehen
2. **Sicherheits-Fixes ohne Major**: `npm audit fix` (root und `functions`, **nie `--force`**), danach `npm update` für die patch/minor-Zeilen
3. **Verbleibende transitive Lücken ohne Upstream-Fix**: gezielte `overrides` in `package.json`, nur wenn die erzwungene Version kompatibel zur geforderten Range ist. Jeden Override im Abschlussbericht begründen.
4. **Major-Updates**: eines nach dem anderen, zusammengehörige Pakete gemeinsam (z. B. `@commitlint/*`, `@typescript-eslint/*` + `typescript-eslint`, `vitest` + `@vitest/*`, `firebase-functions` + `firebase-admin`). **Vorher** Changelog / Migrationsguide lesen und im Code nach betroffenen APIs suchen.
5. **CI & Hygiene**: Actions-Majors, Dependabot, `extraneous`-Pakete (`npm prune`), Browserslist

### Gate nach jedem Schritt

Die Baseline-Befehle erneut ausführen. Bei Build-Tooling-Majors (vite, vite-plugin-pwa) zusätzlich das Precache-Manifest in `dist/sw.js` mit dem Stand vorher vergleichen und `vite` + `vite preview` kurz per `curl` anfragen (danach die Server wieder stoppen). Neue Fehler:

- klein und klar im Scope (z. B. umbenannte Option) → beheben
- sonst Schritt zurückrollen (`git restore` für Manifest + Lockfile, dann `npm ci`) und als „zurückgestellt“ mit Grund notieren

### Commits

Ein Commit pro abgeschlossenem Schritt, Conventional Commits (das interaktive `npm run commit` geht hier nicht, also `git commit -m`). Husky/lint-staged laufen lassen, **nie `--no-verify`**. **Kein `Co-Authored-By`-Trailer** und keine andere Claude-Attribution in den Messages:

- `chore(runtime): upgrade node to 26`
- `fix(deps): resolve npm audit vulnerabilities`
- `build(deps): update vitest to v5`
- `ci: bump github actions to latest majors`

`fix(...)` löst bei semantic-release ein Patch-Release aus, `build`/`chore`/`ci` keines. Sicherheitsfixes bewusst als `fix(deps)` committen.

### Nie ohne ausdrückliche Zustimmung

- `npm audit fix --force`, `--legacy-peer-deps`, `package-lock.json` komplett löschen
- `git push`, PR erstellen, mergen
- `firebase deploy` (Functions, Rules, Hosting)

## Schritt 7: Abschlussbericht

Tabelle mit denselben Nummern wie im Report und Status ✅ erledigt / ⏭️ nicht gewählt / ⚠️ zurückgestellt (mit Grund). Dazu:

- Audit-Zahlen vorher → nachher (root und functions, nach Severity)
- Gate-Ergebnis (lint / test / build / functions build) gegenüber der Baseline
- Liste der Commits auf dem Branch
- Nächste Schritte für den Nutzer, sofern relevant:
  - Branch pushen und PR nach `develop`
  - nach Runtime-Wechsel: `firebase deploy --only functions` (erst dann läuft die neue Runtime). Rules nur deployen, wenn sie sich geändert haben.
  - lokale Firebase CLI aktualisieren, falls veraltet
