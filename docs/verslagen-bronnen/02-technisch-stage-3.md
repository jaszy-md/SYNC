# Bronnotities – Technisch verslag stage 3

## Actuele scope

Stage 3 bestaat momenteel uit de Sahara-entree, de krachtintro, drie zegels met schuifpuzzels, een gezamenlijke deurtransitie en de eerste binnentaak: The Scales of Anubis. Na Anubis schuiven treden uit de muur naar een bovendeur. De volgende kamer is nog niet aangesloten.

De standaardlayout bevat geen oude zwevende testbalken. Die bestaan wel als expliciete testopstelling. De verdere oude puzzels, staf, mummie, diamantkamer en eindroutes zijn niet actief. Schrijf dus over de gerealiseerde basis en eerste taak, niet over een volledig afgeronde stage.

Bronnen: [actuele stage-3-documentatie](../stage3/README.md), [stage03.js](../../src/stages/stage03/stage03.js), [revisie 19](../stage3/revision19/README.md).

## Moduleopbouw

| Groep               | Belangrijke bestanden                                                                         | Functie                                                 |
| ------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Koppeling en ruimte | `stage03.js`, `foundationLayout.js`                                                           | Spelers, scene, opties, geometrie en actieve onderdelen |
| Beeld               | `foundationView.js`, `foundationEntranceView.js`                                              | Afzonderlijk buiten- en binnenbeeld                     |
| Krachten            | `egyptPowers.js`, `egyptEnergy.js`, `egyptPowerPresentation.js`                               | Rolbeschrijvingen en ontvangstanimatie                  |
| Entree              | `entranceMechanism.js`, `entranceGlyph.js`, `entranceFailure.js`                              | Samenwerking, fotopuzzel en gevolgen                    |
| Camera              | `pyramidCamera.js`, `pyramidTether.js`, `pyramidDoorTransition.js`                            | Volgen, samenblijven en overgangen                      |
| Anubis              | `anubisConfig.js`, `anubisBalance.js`, `anubisPanel.js`, `anubisView.js`, `scalesOfAnubis.js` | Model, interactie, presentatie en wereldbeloning        |
| Gevaren             | `doorSpikeTrap.js`, `entranceSnakes.js`, `entranceCollapse.js`                                | Schade, respawn en instorting                           |
| Demo                | `foundationAutoplay.js`                                                                       | De aangesloten autoplaydriver                           |

Alle genoemde bestanden staan onder [src/stages/stage03](../../src/stages/stage03). De constructor maakt onder andere `assets`, `powerDefinitions`, `platforms` en `scalesEnabled` instelbaar. Dat biedt concrete aanknopingspunten voor uitbreidbaarheid en testbaarheid.

## 1. Nieuwe rollen met gedeelde presentatie

Ancient Knowledge leest en herstelt de hiëroglief. Mechanical Strength pompt het mechaniek en draait het vrijgegeven wiel. `egyptPowers.js` levert ook de descriptors voor de skillspagina. Daardoor komen namen, skills en weaknesses uit dezelfde bron.

De energieanimatie gebruikt via een adapter bestaande stage-2-functionaliteit. Tijdens de ontvangst worden beweging en relevante acties tijdelijk geblokkeerd; de toekenning blijft bij lokale respawn behouden.

Bespreek hier waarom hergebruik van animatie nuttig is en waarom nieuwe rollen voorkomen dat stage 3 inhoudelijk een kopie van stage 2 wordt. Die wens staat ook in [Plan voor stage 3](https://chatgpt.com/c/6b20a781-c360-83ed-a112-f99567f227b4).

## 2. Entree: rolafhankelijkheid en verschillende gevolgen

De lezer selecteert op de deur een cobra, zegel of haas en bevestigt de keuze apart. Daarna volgt een fotogebaseerde 3×3-schuifpuzzel. De sterke speler moet blijven pompen om voldoende druk te leveren. Drukverlies pauzeert de puzzel en bewaart de stand; hervatten vereist opnieuw druk. De drie puzzels bewaren afzonderlijke standen.

- Haas: maakt het slot los en geeft het wiel vrij.
- Cobra: slangen komen uit onderste deurstenen en vallen de spelers aan.
- Zegel: de entree stort in, gevolgd door game-over en automatische herstart.

In de huidige lokale instortingswijziging begint game-over na 1,6 seconde; drie seconden later volgt reset. `entranceCollapse.js` gebruikt vaste brokstukken en trajecten voor reproduceerbare animatie. Deze wijziging is nog niet volledig gecommit en heeft volgens de documentatie nog geen eigen nieuwe browseropname.

`glyphSolution()` zoekt met breadth-first search door geldige buurzetten van de schuifpuzzel. De huidige startstand is met een korte reeks legale zetten bereikbaar. Dit is een algoritmisch onderwerp binnen het spel: geldige toestandsovergangen, oplosbaarheid en ondersteuning van autoplay. Het gaat om een gewone spelpuzzel.

Bron: [entree-documentatie met procesbeelden](../stage3/entrance-glyph/README.md).

## 3. Wereldgeometrie en verticale camera

De wereld is groter dan de viewport. De binnenruimte reserveert vijf verdiepingen van 660 pixels hoog. De piramidewanden worden uit wereldcoördinaten berekend. De speelbreedte is begrensd en neemt bij de top af. Rendering en collision volgen dezelfde piramidevorm.

De camera gebruikt een verticale dode zone en gedempte beweging. Boven op de vaste simulatiestappen interpoleert `presentationFrame()` camera en spelerposities voor het tekenen. De achtergrondomlijsting volgt dezelfde wereldpositie, zodat voegen en vloerrand doorlopen.

Technische vraag: hoe voorkom je cameratrilling, plotselinge sprongen en een verschil tussen zichtbaar terrein en botsingen? De revisies 10 t/m 20 bevatten concrete stappen en screenshots om dat te onderbouwen.

Bronnen: [foundationLayout.js](../../src/stages/stage03/foundationLayout.js), [pyramidCamera.js](../../src/stages/stage03/pyramidCamera.js), [revisie 20](../stage3/revision20/README.md).

## 4. Samenblijven en respawn

Als een speler volledig buiten beeld raakt, begint een 3–2–1-afteller. Tijdens het aftellen blijven normale beweging en springen beschikbaar. Daarna wordt de voorste speler zichtbaar naar de achterblijver teruggebracht. Dat kost geen health en geeft geen extra voortgang.

De camera houdt tijdens deze situatie de horizontale stand vast en kan voldoende omlaag bewegen om de lagere speler en landing te tonen. Een zichtbaar randje van de partner is niet genoeg om de afteller steeds te annuleren. Een vallende partner moet eerst een veilige plek bereiken.

De spikeval na Anubis gebruikt een ander herstelpad: schade, doodspresentatie, veilige respawn bij de partner of bij een checkpoint en tijdelijke immuniteit. Bij de laatste health volgt reset met behoud van sessiediamanten.

Bronnen: [revisie 18](../stage3/revision18/README.md), [pyramidTether.js](../../src/stages/stage03/pyramidTether.js), [stage03RespawnCamera.test.js](../../test/stage03RespawnCamera.test.js), [stage03DoorSpikes.test.js](../../test/stage03DoorSpikes.test.js).

## 5. Anubis: model, interactie en presentatie

Beide spelers openen samen de weegschaal en bedienen elk hun eigen paneel. Hiervoor zijn geen verschillende powers nodig. Twaalf voorwerpen hebben positieve gehele gewichten, verdeeld over zes per zijde. De waarden zijn niet zichtbaar in het spel. Geen enkel los voorwerp links heeft hetzelfde gewicht als één los voorwerp rechts; combineren is nodig.

Een concrete geldige combinatie is links veer (1) + kruik (7), rechts gevulde kruik (8). Een lege balans telt niet. De balans moet positief gelijk zijn, niemand mag iets vasthouden en hoek en beweging moeten voldoende tot rust komen. Daarna telt `stableTime = 1.15` seconde af; de SYNC-fase duurt volgens de configuratie 2,8 seconden.

`anubisBalance.js` bevat de regels zonder rendering of invoerafhankelijkheid. `anubisPanel.js` vertaalt de twee cursors en pointeracties naar het model. `anubisView.js` tekent de toestand. `scalesOfAnubis.js` koppelt succes aan de bestaande taskbanner en fysieke treden.

Het venster hergebruikt de frameberekening en pointermapping van stage 2, met eigen Egyptische vormgeving. Dit is een concreet voorbeeld van hergebruik van geometrie en interactie zonder dezelfde puzzel te kopiëren.

Bron: [Anubis-documentatie en screenshots](../stage3/anubis/README.md).

## Validatie en geschikte bewijsvoering

De huidige complete suite heeft 367 geslaagde tests. Relevante bestanden zijn `stage03EntranceGlyph`, `stage03EntranceChoices`, `stage03ReceptionAndDoorChoice`, `stage03Anubis`, `stage03Tether`, `stage03Presentation`, `stage03RespawnCamera`, `stage03EmptyLayout` en `stage03Autoplay` in de [testmap](../../test).

Gebruik procesbeelden om een probleem en verandering te tonen. Oudere balkscreenshots bewijzen het camerasysteem in die testopstelling; ze tonen niet de huidige gewone levelinhoud. Een test van een voorbereid eindscherm bewijst evenmin dat de speler dat scherm in de actieve stage kan bereiken.

Mogelijke hoofdvraag: hoe is een uitbreidbare verticale co-op stage gebouwd met rolafhankelijke toegang, een gelijkwaardige puzzeltaak en stabiel cameragedrag voor twee spelers?
