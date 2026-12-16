# Revisie 4 · lege piramidebasis en krachtsteen

Echte Chrome-opnames uit het ontwikkelproces, met de actieve gamecode van dat moment. Oudere revisies blijven behouden. De eerste beelden tonen de onvolledige tussenstappen; de latere geometrierefinementen zijn niet teruggeplaatst in eerdere screenshots.

| Volgorde | Screenshot                                                     | Vastgelegde fase                                                            |
| -------- | -------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 01       | [Opgeschoonde basis](screenshots/01-cleared-foundation.png)    | Eerste blockout, geopend ontwikkelcheckpoint op de begane grond             |
| 02       | [Sahara en piramide](screenshots/02-sahara-pyramid.png)        | Buitenomgeving vóór de mechanische detailpass                               |
| 03       | [Openingsmechanisme](screenshots/03-opening-mechanism.png)     | Door echte spelinputs half opgetilde steen                                  |
| 03b      | [Krachtsteen](screenshots/03b-power-stone.png)                 | Werkelijke toekenning, energiebanen en aura voor beide spelers              |
| 04       | [Onderste verdieping](screenshots/04-lower-floor.png)          | Beide spelers zijn fysiek naar binnen gelopen                               |
| 05       | [Verticale camera](screenshots/05-vertical-camera.png)         | Spelers lopen tijdens de opname via de trappen omhoog                       |
| 06       | [Bovenkant](screenshots/06-pyramid-top.png)                    | Eerste bovenzijde tijdens ontwikkeling                                      |
| 07       | [Egyptische overgang](screenshots/07-egypt-transition.png)     | Echte hoofdapp met bestaande characteranimatie en eigen achtergrond         |
| 08       | [Egyptische skills](screenshots/08-egypt-skills.png)           | Echte hoofdapp met centraal geconfigureerde rollen en eigen achtergrond     |
| 09       | [Browservalidatie](screenshots/09-browser-validation.png)      | Echte speelstart, eerdere diamanten, pauze en autoplay gecontroleerd        |
| 10       | [Verfijnde bovenruimte](screenshots/10-refined-upper-room.png) | Na het verbreden van de piramide en verwijderen van ongebruikte zijplateaus |

Opnames 03–06 en 10 zijn bereikt via de daadwerkelijke update en normale inputs van beide spelers. De demonstratiebesturing wordt bij het bedoelde moment gestopt voor de opname. Opname 01 gebruikt een expliciet ontwikkelcheckpoint. Screenshotnummers volgen de vastlegging; 08 is opnieuw geprobeerd nadat de browsercontrole rekening hield met SVG-assets die door Vite als data-URL worden geleverd. Een mislukte controle schrijft geen screenshot en bestaande beelden worden niet overschreven.

## Validatie

Eindcontrole: **291/291 tests geslaagd** met `node --test --test-concurrency=1` op alle testbestanden onder `test/`. ESLint, formattercontrole van de gewijzigde code, `git diff --check` en de Vite-productiebuild slagen. Stage 01/02, de gedeelde physics, input en hoofdloop zijn in deze revisie niet aangepast.

- Reguliere regressietests voor alle bestaande stages, controls en UI worden meegenomen.
- Gerichte tests: twee vereiste rollen, verkeerde locaties, geleidelijke poortbotsing, ratelborging, krachttoekenning, tijdelijke animatieblokkering, configureerbare powers, sessiebehoud, health/immuniteit/reset, schuine wanden, beloopbare trappen, fysiek vallen en cameragrenzen.
- Volledige testverkenning: beide characters lopen vanaf de Sahara over iedere verdieping naar boven en vervolgens terug omlaag, zonder spronginput of teleportatie en zonder healthverlies. De demonstratie voltooit geen task en kent geen diamant toe.
- Browser: bestaande crew-overgang, nieuwe skillsteksten, Egyptische achtergrond, echte speelstart, keyboardinput, eerdere diamanten, pauze/hervatten en autoplay starten/stoppen. De krachtsteen en het openingsmechanisme zijn in de echte renderer vastgelegd.
- Lint, formattercontrole van gewijzigde code en productiebuild horen bij de eindcontrole.

Fysieke controllerhardware en gebruikerstesten met twee echte spelers zijn niet uitgevoerd. De bestaande automatische controllerchecks blijven van toepassing. Er zijn geen nieuwe puzzels, traps of uitgangen ontwikkeld: deze versie stopt bij de geteste lege basis.

Gebruik voor nieuwe opnames `scripts/capture-stage3.mjs` met `--foundation-entry`, `--foundation-power`, `--foundation-lower`, `--foundation-climb`, `--foundation-top`, `--egypt-intro`, `--egypt-skills` of `--verify`. Configureer `STAGE3_SCREENSHOT_DIR`, `STAGE3_PREVIEW_URL` en eventueel `STAGE3_APP_URL`. Historische puzzel-fixtures horen bij de eerdere, nu niet actieve levelinhoud.
