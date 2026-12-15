# Stage 03 · Ancient Egypt — verbeterde versie

Start met `npm run stage3`. `npm run stage3:diamond` neemt de blauwe en groene diamant mee als testvoortgang. Characters, toegewezen controllers, healthweergave en sessiediamanten blijven gekoppeld aan de bestaande systemen.

## Nieuwe speelroute

| Deel                         | Samenwerking en progressie                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Task 1 · Kettingpoort        | Beide spelers beklimmen de buitentreden. De Lichtdrager blijft bij de bovengrendels; de Ankerwachter daalt af naar het kettingwiel. Houd het wiel vast tot de ketting bij het oog stopt. Trek de ooggrendel los, ga naar de zonnegrendel en herhaal. De poort wordt zichtbaar omhooggetrokken en borgt op beide tussenstanden. Daarna volgt de bestaande task-popup.                                                                            |
| Grote stijgschacht · 12 m    | De Ankerwachter tilt de Lichtdrager op. Die ontwijkt de railzaag en neemt boven de bediening over. Laat de lift zakken, laat de partner opstappen en haal die omhoog. De gezamenlijke uitgang ligt daadwerkelijk op de bovenverdieping.                                                                                                                                                                                                         |
| Task 2 · Zonnegalerij · 28 m | De Lichtdrager pakt de zonnestaf. De Ankerwachter houdt per verdieping een spiegel vast; tik op interactie om de oriëntatie te veranderen. De benodigde tekens staan bij de kristallen: oog, zon, water. De Lichtdrager vuurt een echt projectiel af. Alleen een correct verankerde spiegel laat het kristal een energiesluis openen. Drie sluizen vormen drie oplopende coöprondes.                                                            |
| Geheime route · 40 m         | Niet als reguliere taak aangekondigd. Na Task 2 kan de Ankerwachter een subtiel reliëf op de bovenste galerij onthullen. Een stafftreffer op het verborgen oog opent het observatorium. Beneden houdt de Ankerwachter het grafdeksel open en kiest eerst water, daarna oog. Boven activeert de Lichtdrager twee sterrenogen met projectielen en verzamelt vervolgens de gouden diamant. Op de terugweg blijft de partner het deksel vasthouden. |
| Kroonkamer · 56 m            | Een faraoreliëf, drie gekleurde diamantplaatsen en lichtbanen begeleiden de gezamenlijke activering. Het blauwe portaal blijft beschikbaar. Met alle diamanten kunnen beide spelers het gouden mechanisme activeren voor de alternatieve route.                                                                                                                                                                                                 |

De hoogteaanduidingen, oplopende platforms, bovenuitgangen en verticale schermbeweging verbinden de kamers ruimtelijk. Lokale Canvascoördinaten blijven 1200 × 660; er is geen splitscreen en de bestaande characterschaal blijft behouden.

## Nieuwe rollen en bediening

- **Lichtdrager:** draagt de zonnestaf en stuurt energie naar kristallen. Zonder de gerichte spiegel van de partner activeert een schot de sluis niet. Verkleinen uit Stage 02 is geen Stage 03-mechaniek meer.
- **Ankerwachter:** verankert kettingpoort, lift, spiegels en grafdeksel. De speler moet bij het mechanisme blijven; de partner verzorgt de andere route en neemt bediening over.
- Bewegen, springen en bukken blijven gelijk. Interactie pakt de staff op, bedient machines en draait spiegels. Houd interactie vast om te verankeren.
- De staff gebruikt het bestaande wapensysteem voor input: F op WASD, Ctrl bij de pijltjestoetsen, of de bestaande westknop/rechter trigger op controllers. De gewapende speler gebruikt de bestaande LB/L1/L-interactie. Geen extra toets of nieuwe afhankelijkheid.
- De staff richt automatisch op het eerstvolgende zichtbare, voorwaartse puzzelkristal binnen bereik. Projectielen hebben vliegtijd, cooldown en botsingen met muren; ze slaan geen puzzelvoorwaarden over.

**Autoplay** in het pauzemenu blijft beschikbaar. De demo speelt beide spelers via normale inputs, inclusief alle grendels, liftwisseling, spiegeloriëntaties, staffschoten en het geheime graf. Hij begint opnieuw bij de ingang en behoudt diamanten/characters. **Autoplay stoppen** geeft de huidige besturing terug. De complete routes zijn in simulatie zonder healthverlies uitgespeeld.

## Vallen en herstel

Grote draaiende zagen bewegen op verticale rails. De zonnegalerij bevat spikes, een aangekondigde vallende steen en een bewegend stenen blok. De collidergeometrie en visuele geometrie komen uit dezelfde functies; zagen gebruiken cirkel-tegen-rechthoekcontact. Spiegelverankering parkeert/onderdrukt de gevaren. Een correct kristalschot geeft negen seconden bescherming om samen de volgende verdieping te bereiken. Een verkeerd schot geeft eerst een waarschuwing en ontregelt daarna kort de spikes; bevestigde sluizen blijven open.

Vier healthpunten per speler en bestaande portalrespawns met tijdelijke bescherming. Een treffer in de zonnegalerij brengt de speler terug naar een lager, reeds bereikt checkpoint. Bij nul health begint Stage 03 opnieuw met dezelfde characters en verzamelde sessiediamanten. Als de bovenste liftbediener valt, kan de benedenbediening opnieuw worden gebruikt.

## Code en aansluitingen

Alle gameplaymodules staan onder `src/stages/stage03/`:

| Bestand                                                      | Verantwoordelijkheid                                                                     |
| ------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| `stage03.js`                                                 | Orkestratie, rooms, checkpoints, health en gedeelde feedback.                            |
| `stage03Layout.js`                                           | Entree, verdiepingen, sluizen, staffdoelen, bovenuitgangen en hoogteaanduidingen.        |
| `entrancePuzzle.js`                                          | Kettingpoort met twee geborgde tussenstanden en gescheiden rollen.                       |
| `pyramidPuzzles.js`                                          | Liftwisseling, spiegel/staff-sluizen en het geheime observatorium.                       |
| `sunStaff.js`                                                | Ophalen, projectielen, doelkeuze, cooldown en botsingen.                                 |
| `pyramidTraps.js`                                            | Gedeelde waarschuwingen en geometrie van zagen, spikes en stenen.                        |
| `stage03View.js`, `egyptAssets.js`, `templeMechanismView.js` | Getekende zandsteen, turquoise friezen, mechanieken, railzagen, staff, reliëfs en licht. |
| `stage03Autoplay.js`                                         | Inputgestuurde demonstratie van de complete verbeterde route.                            |
| `diamondChamber.js`, `stage03Transitions.js`                 | Bestaande diamantvoorwaarden en configureerbare externe overdracht.                      |

De bestaande `session.gems.gold` blijft de derde diamant. Geen tweede voortgangssysteem. De constructor accepteert nog steeds `{ assets, routes }` als vierde argument voor vervangbare renderers en hostintegratie.

Direct benodigde aansluitingen: `src/main.js` leest de stage-specifieke weaponOwner met de bestaande blaster-owner als fallback. `stageBriefings.js` bevat uitsluitend nieuwe data voor Stage 03. `egyptIntroScreen.js` gebruikt nu dezelfde template, maatvoering en aankomst-/vertrekanimatie als de eerdere overgang. `completeScreen.js` kreeg daarvoor alleen optionele achtergrond- en knopparameters; de standaardaanroep voor Stage 02 blijft gelijk. Egyptische kleurafwijkingen zijn beperkt tot `egyptTheme.css`. Het controlsvenster (`ui.js` en `controlsScreen.js`) kreeg een optionele Egyptische variant die de staff bij de Lichtdrager toont; de bestaande varianten blijven gelijk.

Stage 01 en Stage 02 zijn niet aangepast. De gedeelde controller-input, taakpopup, healthrenderer en diamant-HUD zijn niet opnieuw geïmplementeerd.

## Externe levels

Level 2 is de volgende externe wereld, niet Jungle Stage 02. Level 2 en het Level 5-project van Maikel en Lucas zijn niet aanwezig in deze repository. Beide routes eindigen daarom nu in een voltooiingsscherm. Stel in `STAGE3_ROUTES.regular.enter` en `STAGE3_ROUTES.alternate.enter` de daadwerkelijke hostcallback in. Die ontvangt `{ level, route, gems }`; gemstatus is een kopie en wordt niet verbruikt. Er zijn geen externe URL's verzonnen.

## Validatie

`npm test`: **278/278 geslaagd**, inclusief Stage 01/02, controller- en UI-regressietests. Gerichte tests controleren de twee borgpennen, liftwisseling, staffopname per rol, werkelijke projectielvlucht, verplichte spiegelbediening, trapwaarschuwingen, cirkelcontact, lagere checkpoints, geheime staffcode, diamantbehoud en beide eindroutes. Autoplay speelt de volledige fysieke route via dezelfde spelupdate af, zonder teleportaties of rechtstreekse task-completion.

De browsercontrole controleert alle kamers, de gedeelde crew-overgang, nieuwe skills, speelstart, eerdere diamanten, pauze/hervatten en autoplay starten/stoppen. Fysieke controllerhardware en gebruikerstesten met twee echte spelers blijven nodig voor timing, ontdekbaarheid en moeilijkheid. Simulatie- en browsertests vervangen deze niet.

De standaard formattercontrole op Windows kan de reeds bestaande CRLF-bestanden afkeuren. Bestaande stages zijn daarvoor niet geformatteerd. Op Windows kan `--end-of-line auto` worden gebruikt; CI gebruikt een Linux-checkout. Geen nieuwe afhankelijkheden.

## Echte processcreenshots

De oorspronkelijke 01–09-opnames blijven staan. Deze verbetering gebruikt afzonderlijke `v2-`-namen. Elke fase is tijdens de ontwikkeling vastgelegd, vóór de volgende inhoudelijke stap. De preview importeert dezelfde Stage3-klasse en renderer.

| Fase                             | Opname                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------ |
| 01 · Ongewijzigde basis          | [v2-01-current-basis.png](screenshots/v2-01-current-basis.png)                             |
| 02 · Kettingpoort                | [v2-02-entrance-mechanism.png](screenshots/v2-02-entrance-mechanism.png)                   |
| 03 · Stijgschacht                | [v2-03-ascending-gallery.png](screenshots/v2-03-ascending-gallery.png)                     |
| 04 · Railzaag en vallen          | [v2-04-traps-and-height.png](screenshots/v2-04-traps-and-height.png)                       |
| 05 · Zonnestaf                   | [v2-05-sun-staff.png](screenshots/v2-05-sun-staff.png)                                     |
| 06 · Drie energiesluizen         | [v2-06-solar-ascent.png](screenshots/v2-06-solar-ascent.png)                               |
| 07 · Observatorium, eerste opzet | [v2-07-hidden-observatory.png](screenshots/v2-07-hidden-observatory.png)                   |
| 07b · Aangesloten sterrenpuzzel  | [v2-07b-working-hidden-observatory.png](screenshots/v2-07b-working-hidden-observatory.png) |
| 08 · Kroonkamer                  | [v2-08-crown-chamber.png](screenshots/v2-08-crown-chamber.png)                             |
| 09 · Spelende eindversie         | [v2-09-final-implementation.png](screenshots/v2-09-final-implementation.png)               |

Fase 07 legt ook de werkelijke onvolledige tussenstap vast; 07b volgde nadat de aansluiting werkte. De eindopname is bereikt door normale autoplay-inputs en vervolgens gepauzeerd voor de screenshot. Eerdere fasen zijn niet achteraf gereconstrueerd. De aangeleverde referenties inspireerden de staffkooi, gouden steen, turquoise friezen, railzaag en spikes; er is geen asset uit die afbeeldingen geëxtraheerd.

Nieuwe opnames: `node scripts/capture-stage3.mjs nieuwe-naam solar`. Gebruik `--demo` als derde argument om de actuele coöppuzzel met echte autoplay-inputs te bereiken. `--verify` controleert de game-UI. Configureer indien nodig `STAGE3_CHROME`, `STAGE3_PREVIEW_URL` en `STAGE3_APP_URL`. De tool overschrijft bestaande screenshots niet. Nieuwe tests/ondersteuning staan in `test/stage03.test.js`, `test/stage03Autoplay.test.js`, `test/stage03Ui.test.js`, `test-support/stage3-preview.html` en `scripts/capture-stage3.mjs`.
