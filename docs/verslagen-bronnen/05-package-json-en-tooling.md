# Bronnotities – package.json, package-lock.json en tooling

## Aanwezige bestanden en uitgangspunt

In de hoofdcheckout staat één eigen [package.json](../../package.json) met een bijbehorende [package-lock.json](../../package-lock.json). De oudere autoplay-worktree bevat een aparte checkout; bestanden in `node_modules` horen bij dependencies en zijn niet allemaal eigen projectconfiguraties.

De projectnaam is `sync-level-one`, versie `0.1.0`, met `private: true` en `type: module`. `private` voorkomt onbedoeld publiceren via npm; het betekent niet dat de Git-repository of website automatisch privé is. `type: module` past bij de gebruikte `import`/`export`-modules.

## Waarom beide packagebestanden nodig zijn

`package.json` beschrijft het project, opdrachten en toegestane dependencyversies. `package-lock.json` legt de gekozen versies en dependencyboom vast. In dit project heeft de lockfile formaatversie 3.

Een caret zoals `^7.1.0` is een versiebereik. Het betekent niet dat precies versie 7.1.0 is geïnstalleerd. De huidige build gebruikte Vite 7.3.6. `npm ci` gebruikt de vastgelegde dependencyboom en is de installatieopdracht in CI.

## Dependencies en rol

Er staan geen directe productie-`dependencies` in het manifest; de zes directe pakketten staan onder `devDependencies`. De gamecode gebruikt browsermogelijkheden zoals Canvas en modules, geen game-enginepakket.

| Pakket                 | Bereik in package.json | Functie in dit project                                      |
| ---------------------- | ---------------------- | ----------------------------------------------------------- |
| Vite                   | `^7.1.0`               | Lokale ontwikkelserver, modules verwerken en productiebuild |
| ESLint                 | `^10.11.0`             | Statische codecontrole                                      |
| @eslint/js             | `^10.0.1`              | De recommended JavaScript-regels                            |
| eslint-config-prettier | `^10.1.8`              | Conflicterende opmaakregels uitschakelen                    |
| globals                | `^17.12.0`             | Browser- en Node-globals voor de lintconfiguratie           |
| Prettier               | `^3.9.9`               | Consistente codeopmaak                                      |

Beschrijf deze versies als aangetroffen configuratie, niet als een aanbeveling voor de nieuwste of veiligste beschikbare versies. Daarvoor is in deze inventarisatie geen externe pakketcontrole uitgevoerd.

## Scripts en praktisch nut

| Opdracht                                                    | Betekenis                                                    |
| ----------------------------------------------------------- | ------------------------------------------------------------ |
| `npm run dev`                                               | Vite-server op 127.0.0.1                                     |
| `npm run stage1`, `stage2`, `stage3`                        | Gericht starten via `scripts/dev-stage.mjs`                  |
| `npm run stage2:gate` / `stage2:maze` / `stage2:windtempel` | Ontwikkelstartpunt voor een later onderdeel                  |
| `npm run stage2:diamond`, `stage3:diamond`                  | Een ontwikkelrun met eerdere diamantvoortgang                |
| `npm run build`                                             | Productiebestanden genereren in `dist`                       |
| `npm run preview`                                           | De gebouwde versie lokaal bekijken                           |
| `npm test`                                                  | Ingebouwde Node-test runner                                  |
| `npm run lint`, `lint:fix`                                  | Controleren of automatisch oplosbare lintproblemen aanpassen |
| `npm run format:check`, `format`                            | Opmaak controleren of herschrijven                           |
| `npm run check`                                             | Achtereenvolgens lint, opmaak, tests en build                |
| `npm run reinstall`                                         | `npm ci` uitvoeren                                           |
| `npm run clean`                                             | Gegenereerde build en Vite-cache opruimen                    |

Ontwikkelshortcuts worden in `src/main.js` alleen bij `import.meta.env.DEV` toegepast. Het script valideert de stagenummers en opties. Dit maakt het testen van een laat spelonderdeel sneller zonder van normale spelers een skipfunctie te maken.

Bronnen: [dev-stage.mjs](../../scripts/dev-stage.mjs), [main.js](../../src/main.js), [devStageLauncher.test.js](../../test/devStageLauncher.test.js).

## Configuratie en CI

[eslint.config.js](../../eslint.config.js) gebruikt een flat config met recommended regels, browser-globals voor `src`, Node-globals voor tests en scripts en de Prettier-conflictoplossing. Gegenereerde mappen worden uitgesloten.

[.prettierrc.json](../../.prettierrc.json) gebruikt puntkomma's, enkele quotes, twee spaties en een richtbreedte van 100 tekens.

De workflow onder [.github/workflows](../../.github/workflows) draait op Ubuntu met Node 24. Hij installeert met `npm ci` en voert lint, opmaakcontrole, tests en build uit. Er is configuratie voor pushes naar `main` en `codex/fix-ci-pipeline`, en pull requests naar `main`. Niet iedere branchpush start dus noodzakelijk deze workflow.

Er is in deze workflow geen automatische publicatiestap aangetroffen. Noem dit CI voor kwaliteit en bouwen; beschrijf geen werkende automatische deployment zonder aanvullend bewijs.

## Actuele controle en conclusie

De complete suite heeft 367 geslaagde tests; lint en build slagen. Opmaakcontrole faalt op 372 bestanden in de toestand vóór dit bronnenpakket. `npm run check` gebruikt `&&`, zodat een fout een volgende stap tegenhoudt. De afzonderlijk uitgevoerde geslaagde tests en build maken de opmaakstap niet alsnog geslaagd.

De productiebuild meldde ongeveer 382,49 kB JavaScript, 49,85 kB CSS en 2,05 kB HTML. Dit zijn door Vite gemelde bundelbestanden, niet de totale omvang inclusief afbeeldingen, geluid en andere publieke assets. Het zijn ook geen prestatiemetingen op een echte evenementencomputer.

## Aanknopingspunten voor reflectie en advies

- De lockfile en `npm ci` ondersteunen overdraagbaarheid van de ontwikkelomgeving.
- Gedeelde scripts maken kwaliteitscontroles herhaalbaar voor andere ontwikkelaars.
- De eigen test runner vraagt geen extra direct testframeworkpakket.
- De actuele code draait zonder directe game-engineafhankelijkheid, maar daarmee is onderhoudbaarheid niet automatisch bewezen.
- De README noemt Node 20.19+ of 22.12+, terwijl CI Node 24 gebruikt. Stem een geteste ondersteuningsversie af en documenteer die; er is nu geen `engines`-veld in package.json.
- De faalende opmaakcontrole en verouderde README zijn concrete overdrachtspunten.

Mogelijke hoofdvraag: hoe ondersteunen packagebeheer, ontwikkelscripts en automatische controles een reproduceerbare en overdraagbare SYNC-codebase?
