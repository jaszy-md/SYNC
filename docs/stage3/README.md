# Stage 03 · Ancient Egypt

Start met `npm run stage3`; `npm run stage3:diamond` neemt de blauwe en groene diamant mee als testvoortgang. De reguliere route is Stage 01 → Stage 02 → Egyptisch tussenscherm → briefing → Stage 03. Characterkeuzes, toegewezen controllers en dezelfde sessie blijven behouden.

**Autoplay:** open het pauzemenu en kies **Autoplay**. De demonstratie begint opnieuw bij de ingang, stuurt beide spelers via de normale bewegings- en interactielogica en voltooit beide taken én het geheime graf. Verzamelde diamanten en characterkeuzes blijven behouden. Met drie diamanten gebruikt de demo het gouden portaal; anders het blauwe. Kies in hetzelfde menu **Autoplay stoppen** om zelf vanaf de huidige positie verder te spelen. Het pauzemenu van Stage 01 en 02 behoudt de bestaande helperknop.

## Speelroute

| Ruimte                 | Samenwerking                                                                                                                                                                                                                                                                                                                                                   |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Woestijn               | Houd interactie vast op de twee eigen krachttekens. Loop na het openen samen de piramide in.                                                                                                                                                                                                                                                                   |
| Task 01 · Tegenwicht   | Strength houdt het wiel vast. Agility springt op de lift, rijdt omhoog, krimpt bij het blauwe oog en passeert de 26px spleet. Houd de grendel achter de spleet één seconde vast terwijl Strength blijft draaien. Loop daarna beiden naar de uitgang rechts.                                                                                                    |
| Task 02 · Zonnegalerij | Strength opent de zonneschuif links. Agility springt via drie treden naar het oog en houdt het licht gericht: dit toont **oog → zon → water** en onderdrukt de spikes. Strength voert deze code beneden uit. Stof en een vloermarkering waarschuwen voor de vallende steen. Een verkeerde code geeft eerst een waarschuwing en ontregelt daarna kort de vloer. |
| Diamond Chamber        | Het blauwe portaal blijft beschikbaar. Met drie diamanten houdt ieder twee seconden het eigen gouden contact vast: de diamanten bewegen naar hun plaatsen en het gouden portaal opent. Houd beiden interactie vast in hetzelfde portaal om te vertrekken.                                                                                                      |

Optionele ontdekking, niet als reguliere opdracht getoond: na Task 01 houdt Strength het gebarsten reliëf rechts vast. Kleine Agility activeert het onthulde oog. In het verborgen graf houdt Strength het grafdeksel omhoog; kleine Agility kruipt onder de boog en verzamelt achter het deksel de diamant. Houd het deksel ook op de terugweg omhoog. Beiden verlaten het graf links met interactie. Een eenmaal ontdekte kamer kan opnieuw worden betreden.

Health: vier punten per speler, één punt per treffer, lokale portalrespawn met tijdelijke bescherming. Nul health start Stage 03 opnieuw met dezelfde characters en verzamelde sessiediamanten. Beide reguliere opdrachten zijn verplicht; de geheime kamer is optioneel.

## Onderhoud en overdracht

- `src/stages/stage03/stage03.js`: orkestratie, gedeelde Player-input, rooms, checkpoints, health en feedback.
- `stage03Layout.js`: wereld, hitboxes en bereikbare platformhoogten, afgestemd op de bestaande sprong van 500 px/s.
- `pyramidPuzzles.js`: afzonderlijke state machines voor tegenwicht, lichtcode en geheim graf.
- `stage03Autoplay.js`: demonstratieroute die beide spelers via normale inputs bestuurt; geen rechtstreekse task-completion of diamanttoekenning. `test/stage03Autoplay.test.js` valideert beide eindroutes en het teruggeven van de besturing.
- `pyramidTraps.js`: waarschuwingen en gevaargeometrie, gedeeld door logica en rendering.
- `diamondChamber.js`: diamantcontrole, activering en gezamenlijke portaalkeuze.
- `stage03View.js` / `egyptAssets.js`: Canvasomgeving en vervangbare assetfuncties. Een vierde constructorargument `{ assets: { sandstone, glyph, pyramid, torch, statue } }` kan individuele renderers vervangen; ontbrekende functies gebruiken de fallback. Gameplayhitboxes veranderen daarbij niet.
- `stage03Transitions.js`: bestemming en kopie van voortgang; geen verzonnen URL's. De gouden diamant gebruikt `session.gems.gold`, naast bestaand `blue` en `green`.

Stage 01 en Stage 02 zijn niet aangepast. Aansluitingen in bestaande bestanden zijn beperkt tot de stagemanager, briefing-/transitieregistratie, eindafhandeling in `main.js`, gouden HUD-vlucht en ontwikkellauncher. Nieuwe UI: `egyptIntroScreen.js` en `egyptTheme.css`. Twee bestaande tests zijn bijgewerkt omdat Stage 03 nu beschikbaar is.

De gewijzigde aansluitbestanden zijn `src/core/stageManager.js`, `src/main.js`, `src/ui/ui.js`, `src/ui/stageBriefings.js`, `src/ui/facilityHud.js` en `scripts/dev-stage.mjs`. Nieuwe ondersteuning: `scripts/capture-stage3.mjs`, `test-support/stage3-preview.html`, `test-support/stage3Pilot.js`, `test/stage03.test.js` en `test/stage03Ui.test.js`. Aangepaste beschikbaarheidstests: `test/devStageLauncher.test.js` en `test/stageBriefing.test.js`. Procesdocumentatie staat uitsluitend onder `docs/stage3/`.

### Externe levels aansluiten

**Level 2 is de volgende externe wereld, niet de bestaande Jungle Stage 02.** Level 2 en het Level 5-project van Maikel en Lucas zijn niet aanwezig in deze repository. Beide routes eindigen daarom nu in een voltooiingsscherm. Een externe levelimplementatie toevoegen blijft het integratiepunt; spelers kunnen Stage 03 wel volledig uitspelen.

Configureer vóór het laden van de stage in de host:

```js
import { STAGE3_ROUTES } from './src/stages/stage03/stage03Transitions.js';

STAGE3_ROUTES.regular.enter = async ({ level, gems, route }) => {
  // Roep hier de daadwerkelijke host-levelmanager aan.
};
STAGE3_ROUTES.alternate.enter = async ({ level, gems, route }) => {
  // Koppel hier het geleverde Ancient Egypt-project van Maikel en Lucas.
};
```

De UI toont dan een knop om de ingestelde callback aan te roepen. Een fout blijft herstelbaar met opnieuw proberen. Gemstatus wordt als kopie doorgegeven en niet verbruikt. Een geïsoleerde host kan ook `{ routes }` als vierde constructorargument meegeven. De reguliere route blijft beschikbaar na het activeren van de alternatieve route.

## Validatie

Uitgevoerd op 15 december 2026: **277/277 tests geslaagd**, waaronder 20 nieuwe gameplay-/UI-tests voor Stage 03. ESLint, productiebuild en de formattercontrole met `--end-of-line auto` slagen. De Chromecontrole van de oorspronkelijke speelroute is geslaagd; autoplay is via de volledige simulatie en de echte menuhandlers getest. De standaard `npm run check` stopt lokaal bij de reeds bestaande CRLF-formatteermeldingen; tests en build zijn vervolgens afzonderlijk uitgevoerd.

Geautomatiseerde Node-tests gebruiken de bestaande teststructuur: `node --test test/stage03.test.js` en `npm test`. Ze controleren de stageketen en sessie, beide spelers bij de ingang, echt bewegen/springen en meerijden op de lift, blokkade bij normale afmetingen, beide rollen bij de grendel, bereikbare lichtlezer, code en foute antwoorden, trapwaarschuwingen, health/respawn/reset, geheime ontdekking en fysiek bereikbare grafroute, diamantbehoud, beide portaalkeuzes en configureerbare overdracht. Bestaande controller- en Stage 01/02-tests blijven meelopen.

Chromecontrole met de echte game: alle vijf kamers renderen zonder JavaScriptfouten; tussenscherm → briefing → spel; toetsenbordinvoer van beide spelers; eerder verzamelde diamanten in de HUD; pauze en hervatten. Er zijn geen externe browserdependencies toegevoegd.

De standaard formattercontrole op Windows kan de bestaande CRLF-bestanden afkeuren. De oorspronkelijke Git-versie van Stage 02 voldoet aan Prettier; dezelfde ongewijzigde werkboomfile voldoet met `--end-of-line auto`. Bestaande stages zijn hiervoor niet opnieuw geformatteerd. Controleer Windows met `node node_modules/prettier/bin/prettier.cjs . --check --end-of-line auto`; CI gebruikt een Linux-checkout.

Nog met echte spelers testen: begrijpelijkheid zonder hints, ontdekbaarheid van het reliëf, puzzelduur en moeilijkheid, timing van de vallen, controllerhardware en open-daggebruik. Browser- en simulatietests vervangen die gebruikerstesten niet.

## Procesopnames

Alle opnames zijn echte Chrome-screenshots van de toen draaiende game. Fasen 01–08 zijn telkens vóór de volgende ontwikkeling vastgelegd en afzonderlijk gecommit/gepusht. De preview importeert dezelfde Stage3-klasse en renderer; `room` kiest alleen de ruimte om deze te kunnen bekijken. Eerdere fasen zijn niet achteraf gereconstrueerd. Fase 09 toont de aangesloten game met de bestaande HUD.

| Fase                         | Bestand                                                                |
| ---------------------------- | ---------------------------------------------------------------------- |
| 01 · Blockout                | [01-level-blockout.png](screenshots/01-level-blockout.png)             |
| 02 · Buitenwereld            | [02-pyramid-entrance.png](screenshots/02-pyramid-entrance.png)         |
| 03 · Interieur               | [03-interior-foundation.png](screenshots/03-interior-foundation.png)   |
| 04 · Eerste puzzel           | [04-task-one.png](screenshots/04-task-one.png)                         |
| 05 · Tweede puzzel en vallen | [05-task-two.png](screenshots/05-task-two.png)                         |
| 06 · Geheim graf             | [06-secret-task.png](screenshots/06-secret-task.png)                   |
| 07 · Diamantkamer            | [07-diamond-chamber.png](screenshots/07-diamond-chamber.png)           |
| 08 · Verfijning              | [08-visual-refinement.png](screenshots/08-visual-refinement.png)       |
| 09 · Aangesloten game        | [09-final-implementation.png](screenshots/09-final-implementation.png) |

Zelf nieuwe screenshots maken (bestaande procesopnames niet overschrijven): start Vite op poort 5175 en voer `node scripts/capture-stage3.mjs nieuwe-naam solar` uit. `STAGE3_CHROME` en `STAGE3_PREVIEW_URL` overschrijven het Chrome-pad en de server. Voor de browsercontrole start daarnaast `npm run stage3:diamond` en gebruik `node scripts/capture-stage3.mjs nieuwe-controle exterior --verify`; `STAGE3_APP_URL` verwijst naar die server (standaard poort 5174). Snel een kamer openen: `npm run stage3 -- --at=counterweight` (ook `solar`, `secret`, `chamber`, `exterior`). Deze shortcuts bestaan uitsluitend in development.
