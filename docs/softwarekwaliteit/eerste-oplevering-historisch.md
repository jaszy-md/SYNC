> Historische eerste oplevering. De FTP-route en openstaande login hieronder zijn vervallen. Het actuele resultaat staat in [eindrapport.md](eindrapport.md).

# Bewijsrapport softwarekwaliteit, packagebeheer en CI/CD

Repository: SYNC – Escape Chain. Branch: `chore/softwarekwaliteit`.
Code en werkwijze zijn geverifieerd tot en met commit `c6a1bf3`.
De branch is gepusht naar `origin/chore/softwarekwaliteit`.

**Lokaal zijn de kwaliteitscontroles groen. De online oplevering is nog niet afgerond:**
GitHub CLI is niet ingelogd, FTP-gegevens en het wachtwoordsecret ontbreken nog, er is
nog geen pull request aangemaakt en de live-URL geeft HTTP 404. Er is geen merge of
FTP-upload uitgevoerd. Dit rapport claimt daarom geen geslaagde GitHub-run of deployment.

## 1. Uitgevoerde stappen en commits

De volledige bestandspaden en wijzigingstypen per commit staan in
[bestanden-per-commit.txt](bestanden-per-commit.txt). Onderstaande tabel koppelt alle
stappen aan die commits; de genoemde mappen omvatten ook hun onderliggende bestanden.

| Stap                    | Uitvoering en gewijzigde bestanden                                                                                                                                                                                                                                                                                                                                                                                                       | Commit                        |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| 0 – branches            | Bestaande lokale Stage 3-wijzigingen vastgelegd: `docs/stage3/`, `docs/verslagen-bronnen/`, het bronnenarchief, `public/assets/`, `scripts/`, `src/core/`, `src/stages/stage03/`, `src/ui/`, `src/main.js`, `package.json` en `test/`. Beide afgeronde branches ontbraken in main; autoplay was al een ancestor van windtempel. Daarna kwaliteitsbranch aangemaakt vanaf windtempel; merge meldde `Already up to date.` Geen conflicten. | `f9a7691`                     |
| 1 – opmaak              | `.worktrees/` uitgesloten in `.prettierignore` en `eslint.config.js`; `npm run format` uitgevoerd. `.gitignore` sluit gegenereerde coverage, worktrees en tijdelijke kwaliteitslogs uit. De opmaakwijzigingen staan samen met de bestaande wijzigingen in de eerste commit.                                                                                                                                                              | `f9a7691`                     |
| 2 – tests               | `test/devStageLauncher.test.js`: asynchrone subprocessen in plaats van blokkerende `spawnSync`; timeout 30 seconden; falen bij een beëindigingssignaal. Alle bestaande assertions op exitcodes, stderr, configuratie en foutmeldingen behouden.                                                                                                                                                                                          | `f9a7691`                     |
| 3 – packages/Node       | `package.json`, `package-lock.json`, `.nvmrc`; `npm update`, `npm audit fix` zonder force. Exact gevraagd engines-bereik toegevoegd; `.nvmrc` bevat 24. Tijdelijke portable CLI uitgesloten via `.gitignore`, `.prettierignore` en `eslint.config.js`.                                                                                                                                                                                   | `3d87473`                     |
| 4 – coverage            | `package.json`: `test:coverage` met Node's ingebouwde experimentele coverage. Uitgevoerd en totalen bewaard.                                                                                                                                                                                                                                                                                                                             | `a3c452f`                     |
| 5 – pre-commit          | `package.json`, `package-lock.json`, `.husky/pre-commit`: Husky, lint-staged en prepare-script. JavaScript: ESLint en Prettier-check; JSON, Markdown, CSS, HTML en YAML: Prettier-check.                                                                                                                                                                                                                                                 | `4b4094f`                     |
| 6 – Dependabot          | `.github/dependabot.yml`: wekelijkse npm- en GitHub Actions-updates; major updates van Vite uitgesloten om op Vite 7 te blijven.                                                                                                                                                                                                                                                                                                         | `4d6cfbe`                     |
| 7 – stagescheiding      | Gedeelde gate-, crafting-, portal- en krachtmodules naar `src/shared/`; gedeelde layoutdata gesplitst van Stage 2-layout. Imports in stages, UI, tests, helpers en scripts aangepast. `eslint.config.js` bevat per stage `no-restricted-imports`; `test/architecture.test.js` bewaakt ook dat shared niet terug naar stages importeert. Volledige lijst van 77 gewijzigde/verplaatste bestanden in de bijlage.                           | `a287573`                     |
| 8 – deployvoorbereiding | `vite.config.js`, `.github/workflows/ci.yml`, `index.html`, `src/core/assetUrl.js`, `test/assetUrl.test.js` en assetgebruikers in audio, characters, shared, stages en UI. `/sync/` als base; ook mediapaden uit losse Level 5-JSON worden aangepast.                                                                                                                                                                                    | `6842e56`                     |
| 9 – README              | `README.md`: sectie Werkwijze over branches, commits, kwaliteitscontrole, groene PR-CI, coverage, hook, modulescheiding, Dependabot en FTP-deployment.                                                                                                                                                                                                                                                                                   | `c6a1bf3`                     |
| 10 – online             | GitHub CLI via winget geïnstalleerd; eerst een portable alternatief gebruikt terwijl de installatie liep. Branch via bestaande SSH-toegang gepusht. PR-aanmaak geprobeerd; GitHub-login blokkeert de vervolgstappen. Secrets, PR, merge en deployment nog niet uitgevoerd.                                                                                                                                                               | Geen afzonderlijke codecommit |

### Hookproef

Een bestand met geldige JavaScript maar verkeerde opmaak werd gestaged. De hook
voerde ESLint uit en weigerde de commit op `prettier --check`.
Na formatteren en een groene volledige controle slaagde proefcommit
`782412db96b32977eadc03a216c0eeb348203f44`.
Alleen die proefcommit is vervolgens met `git reset --soft HEAD^` teruggedraaid;
het proefbestand is uit de index gehaald en verwijderd. De hookconfiguratie bleef staan.

Bewijs: [afwijzing](hook-afwijzing.txt), [geslaagde proefcommit](hook-proefcommit.txt).

## 2. Controles, coverage en packages

Na iedere inhoudelijke stap is `npm run check` uitgevoerd. Er is alleen gecommit
na een geslaagde controle. De eerste controle faalde op opmaak; daarom zijn de
bestaande wijzigingen en stap 1–2 samen gecommit. Een eerste refactorpoging faalde
op ontbrekende layout-exports; dit is vóór de commit hersteld.

Laatste controle van de code en README: [check-stap9.txt](check-stap9.txt).
Eerdere controles: [stap 2](check-stap2.txt), [3](check-stap3.txt),
[4](check-stap4.txt), [5](check-stap5.txt), [6](check-stap6.txt),
[7](check-stap7.txt), [8](check-stap8.txt).

```text
> npm run lint && npm run format:check && npm test && npm run build
All matched files use Prettier code style!
# tests 398
# pass 398
# fail 0

vite v7.3.8 building client environment for production...
✓ 198 modules transformed.
dist/index.html                   2.08 kB │ gzip:   0.90 kB
dist/assets/index-xrRmMbKS.css     54.26 kB │ gzip:  12.97 kB
dist/assets/index-7t5Y7E2S.js     482.70 kB │ gzip: 172.86 kB
```

### Coverage

Commando: `npm run test:coverage` → `node --test --experimental-test-coverage`.

| Meting                                    | Regels | Branches | Functies |
| ----------------------------------------- | -----: | -------: | -------: |
| Na stap 4                                 | 76,65% |   92,60% |   88,57% |
| Definitief na refactor en basis-URL-tests | 76,73% |   92,59% |   88,59% |

Dit zijn de `all files`-totalen van Node, inclusief gemeten tests en helpers;
dit is geen uitsluitend over `src/` berekend percentage. Er zijn geen minimumdrempels ingesteld.
Volledige uitvoer: [stap 4](coverage-stap4.txt), [definitief](coverage-definitief.txt).

### Audit en outdated na stap 3

`npm audit`:

```text
found 0 vulnerabilities
```

`npm outdated`:

```text
Package  Current  Wanted  Latest  Location           Depended by
vite       7.3.8   7.3.8   8.4.6  node_modules/vite  SYNC
```

Vite blijft bewust op hoofdversie 7. `npm outdated` eindigt daardoor met code 1;
`npm audit` eindigt met code 0. Na installatie van Husky en lint-staged meldt de
definitieve audit eveneens nul kwetsbaarheden.

Bewijs: [audit stap 3](audit-stap3.txt), [outdated stap 3](outdated-stap3.txt),
[audit definitief](audit-definitief.txt), [outdated definitief](outdated-definitief.txt).

De controles liepen lokaal met Node 22.14.0 en npm 10.9.2. Het engines-veld is
zoals gevraagd `^20.19.0 || >=22.12.0`; `.nvmrc` en CI kiezen Node 24.
Tijdens npm update waarschuwden de transitieve packages `hashery@3.0.6` en
`hookified@3.3.1` voor een minimum van Node 22.18. Die beperking is dus strenger
dan een deel van het opgegeven engines-bereik. De lokale controles slaagden wel.

## 3. Imports tussen stages en shared-structuur

Dezelfde statische importtelling is uitgevoerd op de vastgelegde beginsituatie
`f9a7691` en op de nieuwe bronbestanden:

```text
BEFORE (f9a7691): 42
AFTER: 0
```

Bewijs met alle oorspronkelijke importverwijzingen: [stage-imports.txt](stage-imports.txt).
De architectuurtests onderzoeken statische imports, re-exports en letterlijke dynamische imports.
De ESLint-regels wijzen imports naar andere stage-mappen af; een proefimport van
Stage 3 naar Stage 2 gaf `no-restricted-imports` en exitcode 1.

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

De oversteekfysica blijft in `src/stages/stage02/objects/plankConfig.js`.
Stage 2-landschap en windtempel blijven in `stage02Layout.js`; gedeelde poort- en
introdata staan in `shared/gate/gateLayout.js`. Shared importeert geen stage-implementaties.

## 4. Pull request en GitHub-workflows

Branch gepusht: [push.txt](push.txt).
Remote branch: [chore/softwarekwaliteit](https://github.com/jaszy-md/SYNC/tree/chore/softwarekwaliteit).

`gh pr create` is geprobeerd met een Nederlandse titel en een beschrijving per
onderdeel. De CLI meldt dat eerst `gh auth login` nodig is.
PR-nummer en PR-link: **nog niet beschikbaar**.
Bewijs: [pull-request.txt](pull-request.txt).

`gh run list --limit 5`:

```text
To get started with GitHub CLI, please run:  gh auth login
Alternatively, populate the GH_TOKEN environment variable with a GitHub API authentication token.
```

Bewijs: [github-runs.txt](github-runs.txt). Er zijn geen actuele run- of jobstatussen
vastgesteld. `gh pr checks --watch`, merge en `gh run watch` konden daarom nog niet worden uitgevoerd.

De workflow heeft `test-and-build` en `deploy`. PR's naar main starten de controles.
Deploy heeft `needs: test-and-build`, draait uitsluitend op push naar main en gebruikt
`SamKirkland/FTP-Deploy-Action@v4.4.0`, `protocol: ftp` en `dangerous-clean-slate: false`.
Deze exacte versie is gecontroleerd op de [releasepagina](https://github.com/SamKirkland/FTP-Deploy-Action/releases/tag/v4.4.0).
Alle vier FTP-instellingen worden uitsluitend uit GitHub Actions-secrets gelezen.

## 5. Preview en live-URL

`npm run build` en `npm run preview` zijn uitgevoerd. De bereikbare productiepreview
liep op `http://127.0.0.1:4174/sync/`.
Headless Chrome doorliep Start Game → TEAM UP → Play, waarna het spelcanvas van
Stage 1 zichtbaar werd. De controle rapporteerde:

```json
{
  "errors": [],
  "failed": []
}
```

De geladen JavaScript, CSS, afbeeldingen en geluiden stonden onder `/sync/assets/`
en gaven HTTP 200. [Volledig browserlog](browser-preview.txt).

![Stage 1 via de productiepreview onder /sync/](preview-stage01.png)

Live-controle: `curl.exe -I --max-time 25 https://i573505.hera.fontysict.net/sync/`.

```text
HTTP/1.1 404 Not Found
Server: nginx
```

Bewijs: [live-http.txt](live-http.txt). Er is nog geen deployment gedaan. Een live
game-bundel kon daarom niet vanuit een gepubliceerde gamepagina worden gecontroleerd.

## 6. Statusoverzicht

| Onderwerp                       | Status                                              | Bewijs                                                    |
| ------------------------------- | --------------------------------------------------- | --------------------------------------------------------- |
| Lockfile                        | Gerealiseerd                                        | `package-lock.json`, formaat 3; bijgewerkt met npm        |
| Lint                            | Gerealiseerd                                        | `eslint.config.js`; groene check                          |
| Format check                    | Gerealiseerd                                        | `.prettierrc.json`, `.prettierignore`; groene check       |
| Build                           | Gerealiseerd                                        | `vite.config.js`; productiebuild onder `/sync/`           |
| Unit tests                      | Gerealiseerd                                        | 398 tests geslaagd, 0 gefaald                             |
| Coverage                        | Gerealiseerd                                        | `test:coverage`; volledige coverage-uitvoer               |
| CI-workflow                     | Geconfigureerd; remote uitvoering niet geverifieerd | `.github/workflows/ci.yml`; GitHub-login ontbreekt        |
| CI op pull requests             | Geconfigureerd; remote uitvoering niet geverifieerd | `pull_request` naar main; nog geen PR                     |
| Deploy                          | Geconfigureerd; nog niet uitgevoerd                 | FTP-job aanwezig; secrets ontbreken; live HTTP 404        |
| Automatische dependency-updates | Geconfigureerd                                      | `.github/dependabot.yml`, wekelijks npm en GitHub Actions |
| Pre-commit hooks                | Gerealiseerd en getest                              | `.husky/pre-commit`; geweigerde en geslaagde proefcommit  |
| Audit zonder kwetsbaarheden     | Gerealiseerd                                        | `npm audit`: 0 kwetsbaarheden                             |
| Imports tussen stages           | Gerealiseerd                                        | 42 → 0; lintregels en architectuurtests                   |

## 7. Afwijkingen en resterende handelingen

- Stap 0 vroeg zowel een directe commit als uitsluitend groene commits. Omdat de
  begintoestand opmaakfouten bevatte, zijn de bestaande wijzigingen samen met de
  opmaak- en testreparaties vastgelegd. Er is geen rode commit gemaakt.
- Er was geen inhoudelijke merge nodig: autoplay zat al in windtempel. Geen
  conflicten opgelost. Beide branches ontbreken nog in main zolang de PR niet gemerged is.
- De vijf seconden timeout is vervangen door asynchrone uitvoering met een ruimere
  eindige timeout; de inhoudelijke testvoorwaarden zijn behouden.
- De eerste refactorcontrole vond een layoutafhankelijkheid. Deze is gesplitst,
  daarna slaagden alle controles; er is geen falende refactor gecommit.
- De eerste browserpoging kon de sandbox-preview niet bereiken. Een preview buiten
  de netwerksandbox op poort 4174 was bereikbaar. Een vervolgens gevonden ontbrekend
  favicon is verholpen met een bestaand icoon onder de basis-URL.
- Het gewenste engines-bereik is exact gevolgd; de strengere transitieve Node-eisen
  staan hierboven vermeld. Node 24 blijft de vastgelegde versie voor CI en .nvmrc.
- GitHub-login vereist nog één gebruikershandeling: `gh auth login`.
- FTP-host, gebruikersnaam en exact pad van de publieke map zijn gevraagd maar nog
  niet ontvangen. Zodra die bekend zijn, kunnen `FTP_SERVER`, `FTP_USERNAME` en
  `FTP_SERVER_DIR` worden gezet. Server-dir wordt de bevestigde publieke map plus `/sync/`.
- Het wachtwoord is niet gevraagd en niet opgeslagen. De gebruiker voert het zelf
  interactief in met `gh secret set FTP_PASSWORD --repo jaszy-md/SYNC`.
- Daarna blijven over: PR aanmaken, groene PR-CI afwachten, mergen, main-workflow
  inclusief deploy afwachten en de livepagina plus game-bundel controleren.

Er zijn geen wachtwoorden of tokens in repositorybestanden of commits opgenomen.
