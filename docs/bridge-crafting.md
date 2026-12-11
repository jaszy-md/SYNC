# Stage 2 · Oversteekplanken V6: visuele configuratie

De volledige puzzel- en wereldflow staat in [plank-crafting.md](plank-crafting.md).
Dit bestand beschrijft de V6-omlijsting en visuele instellingen. De term
“oversteekplanken” blijft onderscheiden van de echte kapotte brug verderop.

## Frame en lagen

De meegeleverde transparante PNG staat onder
`public/assets/images/stage2/crafting/crafting-frame.png` (1672 × 941).
`CRAFT_ASSETS.frame` verwijst naar deze afbeelding. `preloadCraftAssets()` laadt haar
vooraf via de bestaande assetmanager, samen met hamer, spijker en connector.

Het hele broncanvas wordt in de originele verhouding getekend. Er wordt niets
bijgesneden: bladeren, bordje en metalen bevestigingen blijven zichtbaar. De
procedurele werkbank tekent haar oude buitenrand niet meer. Alleen als het nieuwe
frame ontbreekt of niet kan laden, verschijnen de procedurele houten framebalken.

De lagen zijn: wereld/dimming, werkbankachtergrond, voortgang en materialen,
hamer/impactfeedback/cursor, decoratief frame, gecentreerde titel en sluitknop.
De transparante opening laat de bestaande werkbank en het rek zien. Het frame
heeft geen eigen eventlisteners en kan geen muis- of controllerinput onderscheppen.

`benchFrame()` past één uniforme schaal toe op de volledige buitenomtrek. Dezelfde
transformatie wordt omgekeerd door `craftingPoint()` voor pointercoördinaten.
De planken, spijkers en gereedschappen behouden hun bestaande logische posities.

## Centrale instellingen

`src/stages/stage02/crafting/visualConfig.js` exporteert `CRAFT_UI`:

| Instelling                                  | Betekenis / standaard                                                                |
| ------------------------------------------- | ------------------------------------------------------------------------------------ |
| viewportFill                                | Maximaal 88% van de spelviewport voor het hele frame                                 |
| frame                                       | x −60, y −82, breedte 1080; hoogte afgeleid van 1672:941                             |
| content                                     | Binnenruimte en padding: x 28, y 20, breedte 904, hoogte 448                         |
| title                                       | Midden van titelbordje (480, −29), 23px Georgia/Palatino serif, maximaal 214px breed |
| close                                       | Vierkant op (884, 36), 36 × 36, 4px afgeschuinde hoeken                              |
| tracker                                     | Vier gelijke vakken van 44 × 38, hartlijn y 69, 220px tussen de middelpunten         |
| tracker.icons                               | Eigen proportionele vakken en rotaties voor plank, connector, spijker en hamer       |
| tracker.lineWidth                           | Dunne verbindingslijnen van 2 logische pixels                                        |
| tracker.gold / green / neutral              | Actieve lijn/rand, bevestiging en toekomstige stappen                                |
| tracker.glow                                | Subtiele actieve glow van 5px                                                        |
| tracker.futureAlpha                         | Toekomstige afbeeldingen blijven herkenbaar op 50% opacity                           |
| tracker.checkTime / lineTime / activateTime | Bevestigen 120ms, lijn vullen 200ms, activeren 120ms                                 |

`craftingChrome.js` beheert de decoratieve framelaag, titel, progression tracker en
sluitknop. `progressionState()` leidt uitsluitend presentatiestates af van de
bestaande craftingstap en tijd; plaatsing en impactvalidatie veranderen niet.
`craftingView.js` blijft verantwoordelijk voor materialen, contouren en gereedschappen.

## Voortgang en bediening

De afbeeldingen staan gecentreerd binnen identieke compacte containers. De dunne
lijnen raken de zijkanten op de verticale middellijn. De actieve stap heeft een
gouden rand en glow; voltooide stappen krijgen een kleine groene vink binnen hun
vakje. Toekomstige stappen hebben een donkere ondergrond, neutrale rand en gedimde
afbeelding. Er zijn geen stapnamen, nummers of instructieteksten toegevoegd.

Na een voltooide stap verschijnt eerst de bevestiging, vult de lijn richting de
volgende stap en verschijnt de nieuwe actieve glow. Reduced motion toont direct
de eindtoestand. De onderliggende gameplaystap blijft onmiddellijk beschikbaar.

Tijdens het hameren zijn de actieve spijkerring en ronde impactteller verwijderd.
De gestippelde gatcontouren tijdens het plaatsen blijven behouden. Spijkerdiepte,
exact hamercontact, impactdeeltjes, klikken op de hamer en automatische doelwissels
werken zoals in V5.

De vierkante sluitknop gebruikt dezelfde geometrie voor tekenen en hit-testing.
De hoverkleur geldt ook voor de virtuele cursor; activeren toont kort een ingedrukte
state tijdens de bestaande fade-out. Sluiten blijft onmiddellijk en bewaart de
voortgang. Escape en controller Menu/Options behouden hun bestaande werking.

## Validatie

`test/craftingV6.test.js` controleert transparantie en bronverhouding, volledige
framelaag en fallback, viewportgrenzen, vrije binnenruimte, trackerbeelden en
verbindingen, overgangsfasen, het ontbreken van hamerdoelringen, behouden
plaatsingscontouren en de vierkante sluitknop met bewaarde voortgang.

De bestaande complete muis-, toetsenbord- en controllerflows blijven onderdeel
van `npm run check` (lint, opmaakcontrole, tests en productiebuild).
De ontwikkelpreview heeft afzonderlijke scènes voor alle vier stappen, een complete
controllerdoorloop tot het zinken en een blijvende voltooiingsscène met vier vinkjes.

V6-browsercontrole: 1920 × 1080, 1366 × 768, 1280 × 720 en 900 × 600.
Alle vier stappen en de complete tracker met vier vinkjes zijn afzonderlijk bekeken.
Muiscontrole bevestigde equippen, één impact via de hamer, de vierkante sluitknop
en hervatten met behouden inslagdiepte. De volledige gesimuleerde controllerroute
bereikte twaalf impacts, automatisch dragen/plaatsen, veilige oversteek,
“Dankjewel!” en `consumed` nadat de planken gezonken waren.

Eindcontrole: **215 tests geslaagd**; ESLint, projectbrede Prettier-controle,
productiebuild en `git diff --check` slagen. Fysieke controllers en daadwerkelijke
rumble zijn niet getest. Er is geen Git-commit gemaakt.

V7 verfijnt de titel met een lagere positie, karaktervolle serif, warme crèmekleur en
configureerbare letterafstand en schaduw. Zie [plank-crafting.md](plank-crafting.md)
voor de actuele schuine oversteek, waarschuwing en val-/zinkflow zonder breuk.
