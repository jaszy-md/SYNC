# Stage 2 · Brug bouwen

De speler vindt twee losse planken tegen de muur op het onderste stenen platform,
links onder het bord ANCIENT CROSSING. E/Enter of de bestaande controllerinteractie
start de dialoog en daarna de werkbank. De werkbank gebruikt de muis.

1. Sleep beide planken naar hun contouren.
2. Sleep beide verbindingsstukken over de naad.
3. Sleep vier afzonderlijke spijkers naar de vier vrije bevestigingspunten.
4. Klik op de hamer, beweeg de kop boven een spijker en sla omlaag. Elke spijker
   heeft drie slagen nodig. Klikken, stilhouden en langzaam bewegen tellen niet.
   Klik in het gereedschapsvak om de hamer weg te leggen.

Sluiten of Escape bewaart alle afgeronde plaatsingen en hamerslagen. Alleen een
onderbroken sleepactie wordt teruggelegd. De partner blijft bewegen tijdens het
craften. Een individuele respawn bewaart de voortgang; een volledige herstart
begint opnieuw. Na voltooiing draagt de speler de brug direct. De bestaande
drijfzandbrug, health, respawn en eenmalige bedankreactie blijven actief.

## Modules

- `craftingConfig.js`: stappen, werkbankcoördinaten, hitboxes en toleranties.
- `bridgeCrafting.js`: expliciete toestanden, eigenaarschap, hervatten en voltooiing.
- `dragPlacement.js`: verslepen, snapping en unieke spijkergaten.
- `hammerInteraction.js`: neerwaartse snelheid, opnieuw optillen, swept collision.
- `craftingView.js`: Canvas-overlay, voortgang, contouren, animaties en deeltjes.
- `craftingAssets.js`: vervangbare afbeeldingen en procedurele pixelartfallbacks.
- `craftingAudio.js`: korte optionele houtimpact via de bestaande audiocontext.
- `src/ui/craftingInput.js`: schaalonafhankelijke Pointer Events, capture en opruimen.
- `objects/plank.js`: wereldobject, dragen, neerleggen, terughalen en collision.

De bestaande `src/main.js` bindt de muisbediening en ruimt die bij hot reload op.
`stage02.js` integreert ontdekking, dialoog, spelerblokkering en rendering zonder
de gedeelde physics aan te passen. De bestaande `test/plankBridge.test.js` bouwt
de brug nu via echte craftingacties voordat de oversteektests beginnen.
Nieuw zijn `test/bridgeCrafting.test.js`, de helpers in `test-support/crafting.js`
en de visuele fixture `test-support/crafting-preview.html`.

De werkbank gebruikt vaste logische coördinaten en schaalt centraal naar maximaal
78% van de spelviewport. Pointercoördinaten krijgen exact dezelfde transformatie.
Er worden geen listeners per opening of levelreset toegevoegd. De enige binding
leest steeds het actuele stagemodel; `destroy()` verwijdert alle listeners en
pointercapture, ook bij Vite hot reload.

## Eigen PNG-afbeeldingen

Plaats transparante PNGs in `public/assets/images/stage2/crafting/`:

| Bestand                      | Logische verhouding / anker                |
| ---------------------------- | ------------------------------------------ |
| `plank-a.png`, `plank-b.png` | 245 × 112; middelpunt                      |
| `connector.png`              | 110 × 20; middelpunt                       |
| `nail.png`                   | 24 × 36; kop bovenaan, punt onderaan       |
| `hammer.png`                 | 84 × 106; midden van de kop op (42, 14)    |
| `workbench.png`              | 960 × 500; middelpunt                      |
| `bridge.png`                 | 220 × 10; zijaanzicht van de complete brug |

Deze bestandsnamen staan centraal in `CRAFT_ASSETS` in `craftingAssets.js`.
Aanwezige afbeeldingen worden automatisch door de bestaande assetmanager geladen.
Ontbrekende of onleesbare afbeeldingen houden de procedurele fallback. Herlaad na
het toevoegen of vervangen van een afbeelding, omdat de assetmanager resultaten
cachet. De plankafbeeldingen worden in de wereld smaller geschaald voor het
zijaanzicht. De spijker schaalt in de hoogte mee met de inslagdiepte. Hitboxes,
plaatsingspunten, hamerkopanker en platformcollision veranderen niet met de PNGs.

## Controle

`npm test` controleert de puzzel en bestaande stages. `npm run build` bouwt de game.
Start `npm run dev` en open `/test-support/crafting-preview.html` om afzonderlijke
scènes visueel te bekijken en met de echte pointerinput te bedienen. Dit is een
ontwikkelfixture, geen ingang of shortcut in de game en geen productie-entrypoint.
`npm run stage2` start de normale Stage 2-route om de hele flow te spelen.

Stage 3 is nog niet geïmplementeerd in deze repository. De bestaande controle op
niet-beschikbare stages blijft behouden.
