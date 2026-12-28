# Stage 2 · Oversteekplanken V7

Deze eenmalige plankpuzzel helpt de achtergebleven speler over de eerste drijfzandkuil.
De bestaande echte, kapotte brug verderop in het level blijft een ander mechanisme.
De Nederlandse UI gebruikt **oversteekplanken**, de code `plank`, `crossing` en
`PlankCrafting`. De craftingmodule is hernoemd naar `plankCrafting.js`; de optionele
wereldasset heet nu `crossing-planks.png`.

## Interactie en presentatie

De speler ontdekt twee planken tegen de stenen verhoging. De bestaande interactie
start de dialoog en daarna de werkbank. Alleen de speler die opent bedient crafting;
de partner behoudt de normale gameplaybediening.

1. Pak de twee planken op en plaats ze in de contouren.
2. Plaats beide verbindingsstukken over de naad.
3. Plaats vier spijkers in de echte gaten van de afbeeldingen.
4. Selecteer de hamer. Deze beweegt automatisch naar de eerste onvoltooide spijker.
5. Klik **op de uitgeruste hamer** om één slag uit te voeren. Een spijker selecteert
   uitsluitend een doel; ook klikken op de actieve spijker veroorzaakt geen slag.

De controller en het toetsenbord gebruiken dezelfde hit-testing: cursor op een
andere spijker en primaire actie selecteert; cursor op de hamer en primaire actie
slaat. Na een doelovergang staat de virtuele cursor automatisch op de hamer.
D-pad wisselt tussen onvoltooide spijkers. B/Circle of rechtsklik legt de hamer terug.
Sluiten bewaart plaatsingen en getelde impacts en annuleert een lopende slag.

| Invoer             | Cursor       | Primaire actie | Annuleren  | Sluiten        |
| ------------------ | ------------ | -------------- | ---------- | -------------- |
| Muis               | Bewegen      | Linkerklik     | Rechtsklik | Kruisje / Esc  |
| Xbox / PlayStation | Linker stick | A / Cross      | B / Circle | Menu / Options |
| Keyboard 1         | WASD         | E              | Q          | Esc            |
| Keyboard 2         | Pijltjes     | Enter          | Backspace  | Esc            |

Deze tabel is ontwikkelaarsdocumentatie. De werkbank toont geen controlteksten,
gereedschapsnamen, stapnamen of instructiezinnen. Alleen de titel en het sluitkruisje
blijven tekst. Vier assetpictogrammen tonen stapvoortgang; twaalf stippen tonen impacts.
Het gereedschapsrek heeft een houten bovenbord, haak en bakken. Relevante objecten
krijgen drie uitnodigende pulsen gedurende 2,1 seconden, gevolgd door rustige glow.
Hover is lichter, een vastgehouden onderdeel turquoise en geldige plaatsing groen.
Een uitgeruste, slagklare hamer krijgt een turquoise silhouet; spijkerdoelringen zijn verwijderd.
Reduced motion onderdrukt de pulsen en werkbankschok.

## Automatisch dragen, plaatsen en verdwijnen

Na de korte voltooiingsfeedback sluit crafting en start `Plank.finishCrafting()` de
wereldsequentie. `auto-carry` draait de bouwer richting de kuil, laat die met normale
playerphysics naar de neerlegplek lopen, en houdt de planken bij de speler.
`auto-place` laat de constructie vloeiend zakken en roteren. Daarna stapt de bouwer
automatisch terug naar de veilige oever en kijkt naar de partner.

`Plank.controls()` vervangt alleen gedurende die sequentie de input van de bouwer.
De partner kan vrij bewegen. Er is geen teleport, extra camerabeweging of verplichte
handmatige plaatsingsactie. De bestaande playerphysics ondersteunt nu één schuine, eenzijdig beloopbare plankoppervlakte.
De constructie kan niet worden opgepakt of elders worden hergebruikt.

De constructie ligt op de bestaande oevers, zonder extra steunblok. De bovenrand
loopt van (396, 551) naar (616, 521), circa −7,8 graden. De zichtbare lengte is
circa 222 pixels: de volledige kuil blijft overbrugd. De onderkant rust bij de
uiteinden op de bestaande bankhoogtes 561 en 531.

De collision gebruikt dezelfde schuine bovenrand als de rendering. De physics
bemonstert de voethoogte onder het midden van het personage, volgt de helling bij
omhoog en omlaag lopen en vangt landingen van boven op. Er is geen horizontale
collisionplaat en geen steunblok. De korte overgang van bank naar plank volgt de
bestaande physics met een beperkte opstap over de plankdikte. Springen en vallen
onder de constructie behouden hun normale werking.

De partner moet eerst vanaf links over de constructie lopen en vervolgens gegrond
op de rechteroever staan. Daarna verschijnt eenmaal “Dankjewel!”. De states zijn:

- placed: stabiele schuine constructie met actieve collision.
- unstable: begint eenmaal bij 85% van de kuiloversteek. Trillen bouwt in 650 ms
  op tot 0,65px verticale amplitude en maximaal 0,35px verzakking. De collision
  beweegt mee; pauzeren of teruglopen veroorzaakt geen definitieve val.
- Veiligheidswachttijd: beide spelers staan gegrond op een daadwerkelijk bestaand
  stenen platform aan de rechterkant, zonder contact met de planken. Na 900 ms
  begint de val. Terugkomen vóór de val zet deze timer terug.
- falling: de hele verbonden constructie kantelt in 850 ms om de rechterzijde,
  schuift los en valt. Collision verdwijnt zodra de definitieve val begint, nadat
  beide spelers veilig zijn; er blijft geen onzichtbare loopplaat achter.
- sinking: de complete constructie zakt met 58px/s weg. Een terreinmasker verbergt
  haar achter de oeverwanden en het modderoppervlak. Geen breuk, fragmenten of
  opacity-fade; verbindingsstukken en spijkers blijven aan dezelfde constructie vast.
- consumed: de eenmalige doorgang blijft verbruikt en is niet meer interactief.

Vanaf de definitieve val blijft de lokale respawn op de veilige oever behouden.
Een onderbroken automatische draagsequentie hervat na respawn aan die kant.
Een volledige levelreset herstelt materialen, waarschuwing, timers en de oorspronkelijke
spawnplekken. PLANK_WORLD in objects/plankConfig.js bevat de wereldinstellingen.

## Modules en instellingen

| Bestand onder src/stages/stage02              | Verantwoordelijkheid                                                       |
| --------------------------------------------- | -------------------------------------------------------------------------- |
| crafting/plankCrafting.js                     | Voortgang, eigenaar, plaatsingen, targetselectie en acties                 |
| crafting/hammerEquipment.js                   | Equipped-state, doelovergangen, automatisch volgend doel, terugleggen      |
| crafting/hammerInteraction.js                 | Hamerbeeldpose, alpha-hitbox, actiepunt, vast handvatpivot en slagfasen    |
| crafting/assetConfig.js                       | Engelse assetpaden, bronafmetingen, ankers, glow en animatieconfiguratie   |
| crafting/assetGeometry.js                     | Alpha-maskers, trim, aspectbehoud en ankertransformaties                   |
| crafting/craftingView.js                      | Pictogrammen, pulsen, contouren, silhouetten en impactfeedback             |
| crafting/craftingAssets.js                    | PNG-rendering en procedurele fallbacks                                     |
| crafting/dragPlacement.js, objectTransform.js | Oppakken/plaatsen, snapping en geroteerde geometrie                        |
| objects/plank.js                              | Automatisch dragen/plaatsen, veilige oversteek, breken, zinken en verbruik |
| stage02.js                                    | Input blokkeren tijdens de eigen sequentie, physics, respawn en reset      |

`src/core/input.js`, `src/main.js` en `src/ui/craftingInput.js` behouden eigenaarschap,
button-edges, devicewissels en cleanup. De oude tekstuele craftinghints zijn verwijderd.
De responsive Team Up-layout en andere levelmechanismen zijn behouden.

## PNGs en ankers

Alle paden beginnen met `public/assets/images/stage2/crafting/`:

| Bestand                      | Bron / logisch vak                                         |
| ---------------------------- | ---------------------------------------------------------- |
| hammer.png                   | Meegeleverd: 643 × 1119; actief vak 60 × 104               |
| nail.png                     | Meegeleverd: 374 × 1021; vak 12 × 32                       |
| connector.png                | Meegeleverd: 1100 × 345; vak 75 × 24                       |
| plank-a.png, plank-b.png     | Optioneel: vak 245 × 48                                    |
| crossing-planks.png          | Optioneel: zijaanzicht van de gemonteerde oversteekplanken |
| workbench.png, tool-rack.png | Optionele werkbank en rek                                  |

Ontbrekende assets gebruiken de procedurele fallback. De bestaande assetmanager
laadt de drie meegeleverde afbeeldingen vooraf. PNGs worden op hun zichtbare
alpha-grenzen uitgesneden en met behoud van verhouding gepast. De eenmaal gecachete
alpha-maskers voorkomen klikken op transparante marges en open connectorgaten.
Herlaad bij vervangen van afbeeldingen vanwege de assetcache.

`ASSET_GEOMETRY` gebruikt genormaliseerde coördinaten in de volledige bron-PNG,
inclusief transparante marges:

- Hamerhandvat: (0,5; 0,9); slagvlak: (4/643; 160/1119).
- Spijkerkop: (0,5; 0,008); punt: (0,5; 0,995).
- Gaten: (235,42345/1100; 171,39414/345) en (854,74678/1100; 172,39713/345).

Rendering en hit-testing gebruiken dezelfde getransformeerde ankers. Spijkers
schuiven het hout in en worden onder het oppervlak afgeknipt, zonder schaalvervorming.
De volledige hamer roteert om het onderste handvatpunt. Bij impact raakt het slagvlak
de kop; vervolgens volgt de rusthoogte de nieuwe spijkerdiepte.

`HAMMER_MOTION` bevat hoeken en tijden: impact −π/2, rust +0,18 rad, wind-up +0,64 rad
en terugslag +0,28 rad ten opzichte van impact. De slag duurt 380 ms: wind-up tot
110 ms, impact op 180 ms, terugslag tot 245 ms, daarna herstel. Doelovergangen duren
220 ms; hoogtecorrectie 100 ms. `TOOL_VISUALS` regelt formaten en glow. `stepGlow()`
in craftingView.js regelt de drie startpulsen. Slagen overlappen niet en input tijdens
doelovergangen telt niet. Vier spijkers met elk drie impacts voltooien de constructie.

## Validatie

`npm run check` voert ESLint, projectbrede Prettier-controle, alle tests en de
productiebuild uit. Relevante oudere tests zijn behouden; tests voor het oude
herhaald oppakken, vrij dragen en handmatig neerleggen zijn vervangen.

- `test/plankCrafting.test.js`: muisflow, voortgang, eigenaarschap en lifecycle.
- `test/craftingV3.test.js`: volledige controller- en keyboardroutes met echte InputManager.
- `test/craftingV4.test.js`: PNGs, alpha, ankers en exact hamercontact.
- `test/craftingV5.test.js`: klikken op de hamer, alleen selecteren via spijkers,
  slagvoorwaarden, instructievrije UI en startpulsen.
- `test/plankCrossing.test.js`: beide bouwers, automatische physics en schuine plaatsing,
  veilige val van de verbonden constructie, respawn en volledige reset.

Start `npm run dev` en open `/test-support/crafting-preview.html` voor visuele QA.
De scèneknoppen laden testopstellingen; de controllerdoorloop gebruikt twee
virtuele Gamepads en de echte InputManager/Stage2-updates voor de volledige flow.
De status toont crafting-, hamer- en wereldstate. Animatiefasen en spijkerdiepte zijn
afzonderlijk te bekijken. `/test-support/team-up-preview.html` toont de bestaande
Team Up-layout. Deze fixtures zijn geen productie-entrypoints.

V5 is in de browser gecontroleerd op een desktopviewport en 900 × 600: de schone
werkbank, startglow, klikken op de hamer, alleen selecteren via spijkers en een
volledige gesimuleerde controllerroute tot `consumed`. Via de ontwikkelknop
“Plaatsen + zinken” en de Wereldpauze-selectie zijn echte draag-, plaats-, breek-
en zinkfasen afzonderlijk bekeken. Deze pauzepunten veranderen de productiegame niet.
De complete testset bevat 209 geslaagde tests; lint, opmaak en productiebuild slagen.

Fysieke Xbox/PlayStation-hardware en daadwerkelijke rumble zijn nog niet gevalideerd.

## V6 · Omlijsting en voortgang

De actuele visuele configuratie staat in [bridge-crafting.md](bridge-crafting.md).
V6 voegt het meegeleverde transparante `crafting-frame.png` toe, verplaatst de titel
naar het middenbordje en tekent één verbonden tracker met vier identieke vakjes.
Vinkjes staan binnen de vakjes. De nieuwe vierkante sluitknop deelt haar hitbox met
de zichtbare geometrie. De ronde spijkerdoelring en impactstipjes zijn verwijderd;
plaatsingscontouren en alle V5-spelmechanieken blijven behouden.

De decoratieve buitenomtrek wordt samen met inhoud en hit-testing uniform geschaald;
alleen de oude procedurele buitenrand wordt vervangen. Bij ontbrekende frame-PNG
blijft een houten fallback beschikbaar. `craftingChrome.js` en `visualConfig.js`
scheiden omlijsting en presentatie-instellingen van de puzzellogica.

## V7 · Instellingen en controles

De initiële wereldplanken zijn 18% korter en proportioneel kleiner, met hun onderste
uiteinde exact op de grond. Alleen MATERIAL_POSES verandert; de planken in de
craftinginterface en de samengestelde constructie behouden hun eigen afmetingen.

PLANK_WORLD in objects/plankConfig.js configureert materiaalverhouding, grondhoogte,
plankdikte, oeveroverlap, plaatsingsduur en rotatieboog, waarschuwingspercentage,
trillingsamplitude en frequentie, valhoek, verschuiving, valsnelheid en zinksnelheid.
De plaatsingshoek wordt afgeleid van de bestaande oevers en de overlap.

CRAFT_UI.title in crafting/visualConfig.js gebruikt nu Georgia/Palatino serif,
gewicht 700, 23px, warme crème #f5e1b5 en 0,35px letterafstand. Het middelpunt staat
10 logische pixels lager op y −29; maxWidth 214 houdt de tekst vrij van de bevestigingen.
Kleur, fontfamilie, gewicht, letterafstand, schaduw en positie zijn afzonderlijk instelbaar.

Nieuwe tests in test/craftingV7.test.js controleren titel en grondcontact, één schuine
collisionvorm, lopen in beide richtingen met exacte voethoogte, de waarschuwing,
pauzeren/teruglopen, echte bankcontacten, één gemaskeerde zinkende constructie en reset.
De oudere oversteektests zijn aangepast aan de nieuwe valflow.

De ontwikkelpreview heeft pauzepunten voor trillen, vallen en zinken; de oude breekfase
is verwijderd. De afzonderlijke wereldroute en volledige controllerroute gebruiken
dezelfde Stage2-updates als de game.
V7-controle: alle **222 tests** slagen, inclusief de bestaande keyboard- en
controllerflows, health, respawn en reset. Lint, projectbrede opmaakcontrole en
productiebuild slagen. In de browser zijn de kortere wereldplanken, titel,
schuine plaatsing, voeten op het trillende oppervlak en de intacte val-/zinkfasen
bekeken. De preview biedt testtempo 1×/4×/8× voor de volledige Gamepadpilot;
alle acties en physics blijven vaste stappen van 1/120 seconde gebruiken.
De daadwerkelijke animaties zijn ook op normaal tempo met pauzepunten beoordeeld.
Fysieke controllers en rumble zijn niet getest; er is geen nieuwe kraak-audio toegevoegd.
