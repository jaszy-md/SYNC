# Eindrapport softwarekwaliteit, packagebeheer en CI/CD

De game staat op **[https://jaszy-md.github.io/SYNC/](https://jaszy-md.github.io/SYNC/)**.
GitHub Pages gebruikt exact `/SYNC/` als Vite-base. FTP wordt niet gebruikt.
De code is via [PR #4](https://github.com/jaszy-md/SYNC/pull/4) gemerged naar main
in commit `6f1033e5679bbf1242d625f2811cf50083d4250f` na groene PR-controles.
De main-workflow heeft zowel de controles als de Pages-deployment succesvol uitgevoerd.
De livepagina, JavaScript-bundel en het starten van Stage 1 zijn gecontroleerd.

## 1. Stappen, bestanden en commits

De [volledige bestandenlijst per commit](bestanden-per-commit.txt) bevat alle paden,
inclusief de bestaande wijzigingen die bij aanvang aanwezig waren.

| Stap                    | Uitvoering en gewijzigde bestanden                                                                                                                                                                                                                                                                                                              | Commit                          |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| 0 – branches            | Bestaande Stage 3-grafroute, documentatie, assets, audio, scripts, core, UI en tests vastgelegd. De autoplay-branch zat al in windtempel; merge meldde `Already up to date.` Geen conflicten. Kwaliteitsbranch vanaf windtempel gemaakt. Beide branches zitten inmiddels in main; beide ancestor-controles geven exitcode 0.                    | `f9a7691`, merge `6f1033e`      |
| 1 – opmaak              | `.prettierignore`, `eslint.config.js`: `.worktrees/` uitgesloten. `npm run format` uitgevoerd. `.gitignore` sluit worktrees, coverage en tijdelijke kwaliteitslogs uit.                                                                                                                                                                         | `f9a7691`                       |
| 2 – tests               | `test/devStageLauncher.test.js`: asynchrone subprocessen, 30 seconden timeout en foutafhandeling bij afbreken. Alle inhoudelijke assertions op configuratie, exitcodes en foutmeldingen behouden.                                                                                                                                               | `f9a7691`                       |
| 3 – packages/Node       | `package.json`, `package-lock.json`, `.nvmrc`; `npm update` en `npm audit fix` zonder force. Vite blijft 7. Engines: `^20.19.0                                                                                                                                                                                                                  |                                 | >=22.12.0`; `.nvmrc`: 24. Tijdelijke CLI uitgesloten in `.gitignore`, `.prettierignore`en`eslint.config.js`. | `3d87473` |
| 4 – coverage            | `package.json`: `test:coverage` met `node --test --experimental-test-coverage`.                                                                                                                                                                                                                                                                 | `a3c452f`                       |
| 5 – pre-commit          | `package.json`, `package-lock.json`, `.husky/pre-commit`: Husky, lint-staged, prepare-script; gestagede JavaScript door ESLint en Prettier, overige ondersteunde tekstbestanden door Prettier.                                                                                                                                                  | `4b4094f`                       |
| 6 – Dependabot          | `.github/dependabot.yml`: wekelijkse updates voor npm en GitHub Actions. Major updates van Vite uitgesloten. Dependabot heeft inmiddels update-PR's met CI-runs aangemaakt; die zijn niet automatisch gemerged.                                                                                                                                 | `4d6cfbe`                       |
| 7 – stagescheiding      | Gedeelde gate-, crafting-, portal- en krachtmodules naar `src/shared/`; gedeelde layoutdata gesplitst van Stage 2-data. Imports in stages, UI, tests, helpers en scripts bijgewerkt. `eslint.config.js` en `test/architecture.test.js` bewaken de scheiding.                                                                                    | `a287573`                       |
| 8 – basis en deployment | Aanvankelijk basisbewuste assets toegevoegd in `src/core/assetUrl.js`, met gebruikers in audio, characters, shared, stages en UI; `test/assetUrl.test.js`, `index.html`, `vite.config.js` en workflow aangepast. De aanvankelijke FTP-route is op verzoek vervangen door GitHub Pages; base en tests gebruiken nu hoofdlettergevoelig `/SYNC/`. | `6842e56`, vervanging `6d51083` |
| 9 – README              | `README.md`: branches, Nederlandse commits, kwaliteitscontrole, groene PR-CI, coverage, hooks en modulescheiding beschreven; deploymenttekst bijgewerkt naar GitHub Pages.                                                                                                                                                                      | `c6a1bf3`, `6d51083`            |
| 10 – online             | GitHub CLI geïnstalleerd; gebruiker heeft ingelogd. Pages ingesteld op `build_type: workflow`. Branch gepusht, PR #4 aangemaakt, groene CI afgewacht, gemerged en succesvolle main-deployment en livegame gecontroleerd. Geen FTP-secrets nodig.                                                                                                | merge `6f1033e`                 |

Het eerste bewijsrapport is bewaard als [historische vastlegging](eerste-oplevering-historisch.md).
De daarin genoemde ontbrekende login, FTP-instructies en Fontys-404 zijn geen actuele blokkades meer.

## 2. Kwaliteitscontrole, coverage en packages

Na de wijziging naar `/SYNC/` is `npm run check` opnieuw volledig uitgevoerd.
Uitvoer, ingekort uit [check-pages.txt](check-pages.txt):

```text
> npm run lint && npm run format:check && npm test && npm run build
All matched files use Prettier code style!
# tests 398
# pass 398
# fail 0
# duration_ms 22310.2686

vite v7.3.8 building client environment for production...
✓ 198 modules transformed.
dist/index.html                   2.08 kB │ gzip:   0.90 kB
dist/assets/index-CNr6YdEb.css     54.26 kB │ gzip:  12.97 kB
dist/assets/index-Dg60qgWP.js     482.70 kB │ gzip: 172.86 kB
```

Eerdere controles: [stap 2](check-stap2.txt), [3](check-stap3.txt),
[4](check-stap4.txt), [5](check-stap5.txt), [6](check-stap6.txt),
[7](check-stap7.txt), [8](check-stap8.txt), [9](check-stap9.txt).

### Coverage

Commando: `npm run test:coverage` → `node --test --experimental-test-coverage`.

| Regels | Branches | Functies |
| -----: | -------: | -------: |
| 76,73% |   92,58% |   88,59% |

Dit zijn Node's `all files`-totalen, inclusief gemeten tests en helpers; geen
uitsluitend over `src/` berekend percentage. Er zijn geen minimumdrempels ingesteld.
Volledige uitvoer: [coverage-pages.txt](coverage-pages.txt).

### Audit en outdated na stap 3

```text
> npm audit
found 0 vulnerabilities

> npm outdated
Package  Current  Wanted  Latest  Location           Depended by
vite       7.3.8   7.3.8   8.4.6  node_modules/vite  SYNC
```

Audit: exitcode 0. Outdated: exitcode 1, omdat Vite 8 beschikbaar is maar het project
op hoofdversie 7 blijft. Na installatie van Husky en lint-staged meldde de audit ook nul kwetsbaarheden.
Bewijs: [audit stap 3](audit-stap3.txt), [outdated stap 3](outdated-stap3.txt),
[audit na nieuwe devDependencies](audit-definitief.txt).

Lokaal zijn de controles uitgevoerd met Node 22.14.0 en npm 10.9.2. CI gebruikt Node 24.
De transitieve packages `hashery@3.0.6` en `hookified@3.3.1` waarschuwden tijdens npm
update voor Node minimaal 22.18; deze eis is strenger dan een deel van het gevraagde
engines-bereik. De lokale controles en de CI op Node 24 slagen.

### Pre-commitproef

Een gestaged bestand met verkeerde opmaak werd geweigerd nadat ESLint had gedraaid.
Na formatteren en een groene volledige controle slaagde proefcommit
`782412db96b32977eadc03a216c0eeb348203f44`. Alleen deze proefcommit is teruggedraaid
en het proefbestand is verwijderd. De werkende hook bleef behouden.
Bewijs: [afwijzing](hook-afwijzing.txt), [geslaagde proef](hook-proefcommit.txt).

## 3. Imports en shared-structuur

Dezelfde statische importtelling op de vastgelegde beginsituatie `f9a7691` en de
nieuwe broncode geeft **42 → 0** imports tussen stage-mappen.
Alle oorspronkelijke verwijzingen staan in [stage-imports.txt](stage-imports.txt).
ESLint wijst imports naar andere stages af; een proefimport gaf `no-restricted-imports`.
Architectuurtests controleren ook dat shared niet terug naar stages importeert.

```text
src/shared/
├── crafting/
│   ├── assetConfig.js
│   ├── assetGeometry.js
│   ├── craftingAssets.js
│   ├── craftingChrome.js
│   ├── craftingConfig.js
│   ├── materialLayout.js
│   ├── objectTransform.js
│   └── visualConfig.js
├── gate/
│   ├── forgottenGate.js
│   ├── gateAssets.js
│   ├── gateAudio.js
│   ├── gateLayout.js
│   └── gateView.js
├── portal/
│   ├── portalConfig.js
│   └── portalOpening.js
└── powers/
    └── ancientEnergy.js
```

Stage 2-oversteekfysica blijft in `src/stages/stage02/objects/plankConfig.js`.
Stage 2-landschap en windtempel blijven in `stage02Layout.js`; gedeelde poort- en
introdata staan in `shared/gate/gateLayout.js`.

## 4. Pull request en workflow-runs

- [PR #4](https://github.com/jaszy-md/SYNC/pull/4): gemerged op 2026-12-28 om 21:03:49 UTC.
- PR-CI: [run 52384941143](https://github.com/jaszy-md/SYNC/actions/runs/52384941143), `test-and-build: success`, `deploy: skipped`.
- Main-CI en deployment: [run 52385170185](https://github.com/jaszy-md/SYNC/actions/runs/52385170185), `test-and-build: success`, `deploy: success`.
- Mergecommit: `6f1033e5679bbf1242d625f2811cf50083d4250f`; merge met behoud van commitgeschiedenis.

Bewijs: [PR-gegevens](pull-request-pages.json), [PR-checks](pr-pages-checks.txt),
[main-run met iedere job en stap](pages-deploy.json).

Onderstaande tabel is een momentopname van `gh run list --repo jaszy-md/SYNC --limit 5`.
Per run zijn de jobs opgehaald met `gh run view --json jobs`.

| Run                                                                      | Workflow                      | Branch                                                      | Status              | Datum UTC            | Jobs                                     |
| ------------------------------------------------------------------------ | ----------------------------- | ----------------------------------------------------------- | ------------------- | -------------------- | ---------------------------------------- |
| [52385364806](https://github.com/jaszy-md/SYNC/actions/runs/52385364806) | SYNC - Continuous Integration | `dependabot/github_actions/actions/checkout-7`              | completed / success | 2026-12-28T21:05:05Z | test-and-build: success; deploy: skipped |
| [52385352487](https://github.com/jaszy-md/SYNC/actions/runs/52385352487) | SYNC - Continuous Integration | `dependabot/github_actions/actions/deploy-pages-5`          | completed / success | 2026-12-28T21:05:01Z | test-and-build: success; deploy: skipped |
| [52385345184](https://github.com/jaszy-md/SYNC/actions/runs/52385345184) | SYNC - Continuous Integration | `dependabot/github_actions/actions/setup-node-7`            | completed / success | 2026-12-28T21:04:59Z | test-and-build: success; deploy: skipped |
| [52385336467](https://github.com/jaszy-md/SYNC/actions/runs/52385336467) | SYNC - Continuous Integration | `dependabot/npm_and_yarn/lint-staged-17.7.1`                | completed / success | 2026-12-28T21:04:56Z | test-and-build: success; deploy: skipped |
| [52385333199](https://github.com/jaszy-md/SYNC/actions/runs/52385333199) | SYNC - Continuous Integration | `dependabot/github_actions/actions/upload-pages-artifact-5` | completed / success | 2026-12-28T21:04:55Z | test-and-build: success; deploy: skipped |

Deze vijf runs horen bij automatisch door Dependabot aangemaakte update-PR's.
Deploy wordt daar overgeslagen: publicatie is uitsluitend toegestaan op een push naar main.
De update-PR's zijn niet door deze taak gemerged.
Volledige uitvoer: [runlijst](workflow-runs-pages.txt), [runs met jobs](workflow-runs-pages.json).

### Pages-workflow

`test-and-build` draait op PR's naar main en op pushes naar main. Node 24 en npm-cache
worden gebruikt. Na lint, opmaak, tests en build wordt uitsluitend op main `dist/`
als Pages-artifact geüpload. `deploy` heeft `needs: test-and-build`, de omgeving
`github-pages` en rechten `pages: write` en `id-token: write`.
Actions: `upload-pages-artifact@v4`, `configure-pages@v5` en `deploy-pages@v4`.
GitHub Pages is ingesteld op `build_type: workflow`; FTP en FTP-secrets zijn niet gebruikt.

## 5. Preview en livecontrole

Na het wijzigen van de base is de productiebuild via `npm run preview` gecontroleerd
op `http://127.0.0.1:4173/SYNC/`. Chrome doorliep Start Game → TEAM UP → Play en
toonde Stage 1. JavaScript-fouten: 0; mislukte HTTP-verzoeken: 0.
Bewijs: [previewlog](browser-preview-pages.txt), [screenshot](preview-stage01-pages.png).

Live-controle op 2026-12-28:

```text
https://jaszy-md.github.io/SYNC/                         HTTP 200
https://jaszy-md.github.io/SYNC/assets/index-Dg60qgWP.js HTTP 200
Bundle Content-Type: application/javascript; charset=utf-8
Bundle: 482696 bytes
```

Ook op de live-URL doorliep Chrome het echte menu tot de zichtbare Stage 1.

```json
{ "errors": [], "failed": [] }
```

Bewijs: [pagina en bundel](live-pages.json), [live-browserlog](browser-live-pages.txt).

![Stage 1 op de live GitHub Pages-site](live-stage01-pages.png)

## 6. Statusoverzicht

| Onderwerp                       | Status       | Bewijs                                                  |
| ------------------------------- | ------------ | ------------------------------------------------------- |
| Lockfile                        | Gerealiseerd | `package-lock.json`, formaat 3; `npm ci` slaagt in CI   |
| Lint                            | Gerealiseerd | `npm run check`; CI-stap Run ESLint                     |
| Format check                    | Gerealiseerd | Lokale en CI-opmaakcontrole groen                       |
| Build                           | Gerealiseerd | Vite 7.3.8; base `/SYNC/`; CI-build groen               |
| Unit tests                      | Gerealiseerd | 398 geslaagd, 0 gefaald; PR- en main-CI groen           |
| Coverage                        | Gerealiseerd | `test:coverage`; coverage-uitvoer                       |
| CI-workflow                     | Gerealiseerd | Main-run 52385170185 groen                              |
| CI op pull requests             | Gerealiseerd | PR #4, run 52384941143 groen                            |
| Deploy                          | Gerealiseerd | Pages-deploy-job success; livepagina en bundel HTTP 200 |
| Automatische dependency-updates | Gerealiseerd | Dependabot-config plus echte update-PR's en CI-runs     |
| Pre-commit hooks                | Gerealiseerd | Husky/lint-staged; geweigerde en geslaagde proefcommit  |
| Audit zonder kwetsbaarheden     | Gerealiseerd | Audit na stap 3 en na hooks: 0 kwetsbaarheden           |
| Imports tussen stages           | Gerealiseerd | 42 → 0; lintregels en architectuurtests                 |

## 7. Afwijkingen en beperkingen

- De beginstaat bevatte opmaakproblemen. Om uitsluitend groene commits te maken,
  zijn bestaande wijzigingen en de opmaak-/testreparaties samen vastgelegd in de eerste commit.
- Autoplay zat al in windtempel; er waren geen mergeconflicten. Beide branches zitten
  inmiddels via PR #4 in main; beide ancestor-controles geven exitcode 0.
- Een eerste refactorcontrole vond een layoutafhankelijkheid. Deze is vóór de commit
  gesplitst; er is geen falende refactor gecommit.
- De oorspronkelijke Fontys-/FTP-route is op verzoek vervangen door GitHub Pages.
  `/SYNC/` is hoofdlettergevoelig. Er zijn geen FTP-inloggegevens gevraagd of gezet.
- De browserpreview is buiten de netwerksandbox uitgevoerd om localhost bereikbaar
  te maken. De uiteindelijke lokale én live-browsercontroles slaagden.
- Eén aanvankelijke watch selecteerde een gelijktijdige Dependabot-run. De juiste
  main-CI-run is daarna expliciet op workflow `ci.yml` en mergecommit geselecteerd;
  de deploymentstatus hierboven komt uit die CI-run.
- Coverage bevat ook tests en helpers. Er zijn geen coverage-drempels ingesteld.
- Het exacte gevraagde engines-bereik is behouden; de strengere transitieve Node-eisen
  zijn vermeld in sectie 2. CI gebruikt Node 24 en slaagt.
- Dit rapport bevat momentopnamen van workflow-runs; latere Dependabot-runs kunnen
  de lijst met de laatste vijf runs wijzigen.

Er zijn geen wachtwoorden of tokens in repositorybestanden of commits opgenomen.
