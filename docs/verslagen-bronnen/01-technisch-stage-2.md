# Bronnotities – Technisch verslag stage 2

## Kern van de stage

Stage 2 speelt in de jungle. Speler 1 heeft Agility en kan verkleinen; speler 2 heeft Strength en kan zware mechanismen bedienen en langer aan een liaan hangen. De krachten horen bij het spelersslot, onafhankelijk van de gekozen characterafbeelding.

Dat slotprincipe beantwoordt een ontwerpvraag uit [Puzzelideeën stage twee](https://chatgpt.com/c/6b1bf48f-edac-83eb-a893-7fdb8f1561b8): bij vrij gekozen characters moet logisch worden uitgelegd waarom één speler door een smalle doorgang kan. Een energie-intro introduceert de krachten in de spelwereld.

## Architectuur en verantwoordelijkheden

| Bronbestand                                                            | Wat je ermee kunt beschrijven                                                           |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| [stage02.js](../../src/stages/stage02/stage02.js)                      | Centrale koppeling van spelers, secties, health, interacties, taken, respawn en tekenen |
| [stage02Layout.js](../../src/stages/stage02/stage02Layout.js)          | Wereldafmetingen, oevers, drijfzand, liaan, poort en Windtempel                         |
| [ancientEnergy.js](../../src/stages/stage02/powers/ancientEnergy.js)   | Krachtintro, timing en toekenning aan spelersslots                                      |
| [plankCrafting.js](../../src/stages/stage02/crafting/plankCrafting.js) | De craftingflow en voortgang                                                            |
| [plank.js](../../src/stages/stage02/objects/plank.js)                  | Wereldgedrag van de samengestelde oversteekplanken                                      |
| [forgottenGate.js](../../src/stages/stage02/gate/forgottenGate.js)     | Verkleinen en samenwerken bij de verborgen poort                                        |
| [diamondMaze.js](../../src/stages/stage02/maze/diamondMaze.js)         | Gridwereld, zand, objecten, vijanden en verborgen beloning                              |
| [windTemple.js](../../src/stages/stage02/windTemple/windTemple.js)     | Schoonmaken, luchtstromen, touw, lier en portal                                         |
| [unclogTask.js](../../src/stages/stage02/windTemple/unclogTask.js)     | De gezamenlijke schoonmaaktaak met twee verschillende rollen                            |

De code scheidt veel spelregels, instellingen en tekenwerk. Tegelijk bevat `stage02.js` nog veel coördinatie en rechtstreekse imports. Je kunt dus beschrijven dat modulariteit aanwezig is, maar niet stellen dat de stage volledig ontkoppeld is.

## Technische onderwerpen om uit te werken

### 1. Krachten en onboarding

`AGILITY = 0` en `STRENGTH = 1` maken de rolverdeling expliciet. De energie-intro heeft afzonderlijke momenten voor stralen, toekennen en vrijgeven. Een fallback voorkomt dat een speler de krachttoekenning blijvend mist. Praatwolkjes vertellen wat spelers kunnen; de knopverwijzing volgt hun invoermethode.

Verslagwaarde: laten zien hoe een technische implementatie een begrijpelijk spelverhaal ondersteunt en characterkeuze losmaakt van gameplayrollen.

### 2. De eenmalige oversteekplanken

De gewone wereld heeft een drijfzandkuil die niet met een normale sprong te overbruggen is. De sterke speler gebruikt de liaan en maakt daarna een doorgang voor de partner. De oversteekplanken zijn een ander mechanisme dan de grotere kapotte brug verderop.

Crafting bestaat uit twee planken, twee verbindingsstukken, vier spijkers en hameren. Eén actie op de uitgeruste hamer veroorzaakt één slag. Een spijker selecteren veroorzaakt alleen een doelwissel. Na voltooiing loopt de bouwer automatisch naar de neerlegplek met normale playerphysics, plaatst de constructie en stapt terug. De partner blijft tijdens die wereldsequentie bestuurbaar.

De lifecycle is `auto-carry` → `auto-place` → `placed` → `unstable` → `falling` → `sinking` → `consumed`. De onstabiele fase waarschuwt; definitieve val begint pas als beide spelers veilig op bestaande grond aan de overkant staan. De constructie verdwijnt als één geheel en is niet herbruikbaar. Respawn en reset houden rekening met het gebruikte pad.

Bronnen: [plank-crafting.md](../plank-crafting.md), [plankConfig.js](../../src/stages/stage02/objects/plankConfig.js), [plankCrossing.test.js](../../test/plankCrossing.test.js), [craftingV7.test.js](../../test/craftingV7.test.js).

### 3. Botsingen op een schuine ondergrond

De bovenrand van de geplaatste constructie loopt ongeveer van `(396, 551)` naar `(616, 521)`, circa −7,8 graden. Tekenen en collision gebruiken dezelfde helling. De voethoogte wordt onder het midden van de speler bepaald. Lopen in beide richtingen en landen van boven volgen het oppervlak; er blijft na de val geen onzichtbare loopplaat achter.

Verslagwaarde: een concreet technisch probleem met geometrie, samenhang tussen beeld en spelregels, veilige overgang en gerichte regressietests. Laat de huidige code en screenshots de gekozen afmetingen onderbouwen.

### 4. Schalen van de craftinginterface

Het decoratieve PNG-frame heeft bronverhouding 1672:941. `benchFrame()` schaalt de gehele interface uniform; `craftingPoint()` rekent pointercoördinaten terug. Daardoor gebruiken klikken en tekenen hetzelfde coördinatenstelsel. Het frame heeft een procedurele fallback en onderschept zelf geen invoer.

Bronnen: [bridge-crafting.md](../bridge-crafting.md), [visualConfig.js](../../src/stages/stage02/crafting/visualConfig.js), [craftingChrome.js](../../src/stages/stage02/crafting/craftingChrome.js).

### 5. Verborgen poort en diamantmaze

De verborgen route past de krachten opnieuw toe. De gridmaze gebruikt cellen van 40 pixels en een tekstkaart voor terrein en markers. Het model onderscheidt onder andere rots, graafbare aarde, vallend zand, smalle doorgangen, rotsblokken, munten, sleutel, vijanden en diamant. De route vraagt zowel verkleinen als zware objecten verplaatsen.

De groene diamant is sessievoortgang. De autoplayroute slaat de verborgen taak over wanneer die diamant al aanwezig is. Dit is bruikbaar om optionele beloningen en herhaalbaarheid te beschrijven.

Bronnen: [forgottenGate.test.js](../../test/forgottenGate.test.js), [diamondMaze.test.js](../../test/diamondMaze.test.js), [gameState.js](../../src/core/gameState.js).

### 6. Windtempel als tweede samenwerkingsvorm

De kleine Agility-speler gaat een verstopte buis in. Strength ondersteunt via een touw en bepaalt diepte/stabiliteit. Agility kiest spray of borstel en richt op vervuiling. Spray en borstel hebben verschillende effecten op slijm, bladeren en korst. De wereld wacht tijdens dit gezamenlijke venster.

Daarna kan de kleine speler door de luchtstroom omhoog, een touw laten zakken en de sterke partner met de lier helpen. Beide spelers gebruiken uiteindelijk de portal naar stage 3.

Verslagwaarde: samenwerking wisselt van beurtelings helpen naar gelijktijdige afstemming. Beide rollen zijn nodig op verschillende momenten.

## Validatie en beperkingen

Relevante tests: `stage02`, `plankCrafting`, `plankCrossing`, `craftingV3` t/m `craftingV7`, `forgottenGate`, `diamondMaze`, `windTemple` en `stageAutoplay` in de [testmap](../../test).

De gehele huidige projectsuite slaagt met 367 tests. Dat is geen afzonderlijke telling voor stage 2. De oudere documentatie bevat technische browsercontroles op verschillende schermmaten en gesimuleerde controllerflows. Die zijn historische controles, niet nieuw uitgevoerd onderzoek tijdens deze inventarisatie.

Nog te onderbouwen: ervaringen met fysieke controllers, begrijpelijkheid zonder uitleg en feitelijke communicatie tussen nieuwe spelers. Claims als ‘de samenwerking is bewezen beter’ vragen echte observaties.

## Mogelijke centrale vraag en opbouw

Vraag: hoe zijn verschillende spelersvaardigheden, crafting en wereldphysics gecombineerd tot een functionerende coöperatieve junglestage?

Opbouw: rolverdeling → moduleopbouw → één technisch probleem diep uitwerken → twee andere samenwerkingsmechanieken → tests → beperkingen. De schuine plankcollision is het meest concrete technische verdiepingsonderwerp.
