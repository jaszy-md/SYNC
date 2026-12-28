# Entree · De drie zegels

De entree gebruikt de rollen **Ancient Knowledge** (slot 0) en **Mechanical Strength** (slot 1). De buitendeur staat verder rechts; de rechthoekige uitbouw is verwijderd. Rechts van de deur zit een groter paneel in het metselwerk. Spelers kunnen vóór de gesloten achterwanddeur naar dit paneel lopen; naar binnen gaan blijft een gezamenlijke interactie. De binneningang, Anubisweegschaal, binnentrap en spikeval zijn behouden.

## De drie puzzels

Op de deur staan `𓆗 𓋩 𓃹` horizontaal naast elkaar, duidelijk zichtbaar boven de spelers. De lezer kiest eerst een hiëroglief op de deur. Klikken wijst een teken aan; de aparte **KIES**-optie bevestigt. Met keyboard/controller gebruikt de lezer links/rechts (omhoog/omlaag werkt ook) en de primaire knop. De selectie gebruikt een zachte gouden markering en een KIES-inscriptie met Egyptische versiering; er is geen rechthoekige moderne selectieknop. Na KIES loopt de lezer met gewone beweging automatisch naar het rechterpaneel; zodra de partner pompt activeert de puzzel zonder extra interactie. Deze keuze bepaalt de foto in het rechterpaneel; dat paneel bevat geen tekenkeuze meer. De drie deurtekens zijn duidelijker zichtbaar. Iedere foto heeft zijn eigen bewaarde 3×3-stand: acht schuifstenen en een lege plek, aanvankelijk zes legale schuiven van de oplossing.

| Teken       | Regel in deze game | Gevolg na oplossen                                                                                                                                                                                                                                     |
| ----------- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `𓆗` · cobra | Gevaar             | De drie onderste deurstenen worden donker. Slangen kruipen uit deze openingen naar beide spelers en vallen aan. Beiden verliezen één healthblokje en gebruiken de bestaande doods-/respawnpresentatie. Daarna kan de entree opnieuw worden geprobeerd. |
| `𓋩` · zegel | Vergrendeling      | Zandstenen brokstukken vallen van boven en sluiten de ingang af. Daarna verschijnt GAME OVER met een licht donkere, transparante overlay. Drie seconden na die tekst begint de stage automatisch opnieuw; sessiediamanten blijven behouden.            |
| `𓃹` · haas  | Openen             | Alleen het haasteken op de deur licht op. Het kettingwiel wordt vrijgegeven; de sterke speler kan het deurblok omhoog draaien.                                                                                                                         |

Deze betekenissen zijn spelregels, geen vertaalreferentie voor historische hiërogliefen. Er staan bewust geen oplossingslabels op het keuzepaneel. De eerdere één-puzzelversie is als echte procesgeschiedenis behouden in [screenshots](screenshots/).

De sterke speler houdt het paneel open door herhaaldelijk op interactie te drukken bij de blauwe hendel. Vasthouden pompt niet door. Zonder druk keert de ruwe, versteende buitenlaag terug; verschoven stenen blijven per teken bewaard. De lezer kan bij een actieve én inactieve puzzel heen en weer lopen. Alleen naast het paneel kan de lezer schuiven. De hendeldruk bepaalt de actieve uitstraling, onafhankelijk van de positie van de lezer. Teruglopen naar het paneel en opnieuw pompen activeren de bediening zonder extra interactie. Terug/Q/Backspace keert vanuit een schuifpuzzel terug naar de keuze op de deur; Escape sluit het paneel. Alleen aangrenzende stenen kunnen naar het lege vak schuiven. De partner blijft vrij bewegen.

Bij een poging aan een hendel door de lezer volgt “Dit is te zwaar voor mij!”. De sterke speler krijgt bij het paneel “Ik kan deze hiërogliefen niet lezen.”. Praatwolken bij het paneel worden links ervan gehouden; actieve puzzels worden niet door dialoog bedekt.

## Krachtintro

De bestaande krachtsteen, energiebanen en het gezamenlijke toekenningsmoment blijven behouden. Beide spelers ontvangen hun kracht tegelijk. Ze lopen eerst met gewone beweging iets uit elkaar; daarna verschijnen beide ontvangstteksten gelijktijdig. De volledige Stage 03-ontvangst duurt 7,1 seconden, met besturing geblokkeerd tot beide teksten zijn afgelopen. Bewegen, springen, bukken en interactie worden tijdens die ontvangst niet door de spelers bediend. De praatwolk van de lezer toont geen teken meer. De subtiele hint voor de goede keuze is een haas die bij binnenkomst één keer langshopt, even rondkijkt en rechts uit beeld verdwijnt.

De sterke speler zegt “Wow, ik voel me supersterk!”. Vanaf het ontvangen van de energiestroom groeit het character in circa 1,1 seconden vloeiend naar 112% van de normale weergave, met een kleine puls. De beide praatwolkjes volgen de zichtbare spritehoofden, inclusief deze groei. De spelers staan circa 220 pixels uit elkaar zodat hun teksten niet overlappen. De groei verandert alleen de Stage 03-presentatie: fysieke hitbox, spronghoogte en controllerbesturing blijven gelijk. Reduced-motion schakelt de puls uit.

## Versteende menglaag en onthulling

Vóór de keuze toont het rechterpaneel een versteende combinatie van de drie fotoreliëfs. Na bevestiging valt deze buitenlaag in 36 kleine brokstukken uiteen, met stof en het bestaande steengeluid. Daaronder verschijnt alleen de gekozen foto als schuifpuzzel. De onthulling duurt circa 1,1 seconden; gedurende die animatie kunnen de stenen nog niet worden verschoven. De animatie loopt na een bevestigde keuze vanzelf af; voor het daadwerkelijk schuiven blijft pompdruk nodig. Reduced-motion gebruikt een rustige vervaging zonder vallende stukken.

## Vergrendeld draaiwiel

Zolang de haas niet compleet is, hangt een bronzen slot met ketting boven het draaiwiel. Er staat dan geen interactiehint bij het wiel. De sterke speler krijgt bij een vroege poging te horen dat eerst het juiste zegel nodig is. Na de complete haas valt het slot weg, gloeit het wiel en verschijnt de gebruikelijke interactiehint.

## Aangeleverde afbeeldingen

De drie bron-PNG’s staan in `public/assets/images/stage03/entrance/` als `hare.png`, `lock.png` en `danger.png`. `entrancePhotoAssets.js` laadt ze vooraf en maakt per afbeelding eenmaal een gecachte 512×512-textuur. Dezelfde gecentreerde vierkante uitsnede gebruikt 92% van de kortste afbeeldingszijde; de buitenste rafelranden verdwijnen. Alle foto’s krijgen zo rechte, gelijke hoeken en dezelfde schaal. Het oorspronkelijke beeld wordt niet generatief aangepast. Bij ontbrekende bestanden blijven getekende fallbacktekens beschikbaar.

## Besturing en autoplay

- Blauwe hendel: herhaalde E/Enter volgens de toegewezen layout of de bestaande westknop op controllers.
- Deurkeuze: interactie bij de deur, daarna links/rechts (ook omhoog/omlaag via stick/D-pad). E/Enter of de bestaande crafting-primairknop bevestigt. De muis kan direct op een deurteken klikken wanneer de lezer dichtbij staat; klik daarna op KIES.
- Schuiven: WASD/pijlen of stick/D-pad selecteert; de primaire knop verschuift. De muis klikt direct op een steen.
- Terug: terugknop/Q/Backspace brengt de tekenkeuze terug; Escape sluit. De partner verliest geen toetsen bij een muisklik.
- Kettingwiel: ingedrukte interactie door de sterke speler, pas na de complete haas.
- Binnenkomen: beide spelers vóór de geopende deur; één interactie start de bestaande overgang.

Autoplay pompt en kiest de haas via normale keuze-input, hervat de actuele schuifstand en bedient daarna het wiel. Stoppen geeft beweging terug zonder de puzzelstand te wissen; een nog lopende krachtontvangst wordt eerst afgemaakt. Verkeerde routes annuleren autoplay; game-over na het vergrendelingszegel start na drie seconden automatisch opnieuw.

## Bestanden

- `foundationLayout.js`, `pyramidDoorTransition.js`, `foundationView.js`: afzonderlijke buiten-/binnendeurposities; het goedgekeurde interieur blijft op dezelfde coördinaten.
- `entranceGlyph.js`: keuzes, eigen schuifstanden, druk, rolcontrole en invoer.
- `entranceGlyphView.js`, `foundationEntranceView.js`: muurpaneel, foto’s, drie vage deurtekens en mechanische feedback.
- `entranceSymbols.js`, `entrancePhotoAssets.js`: tekendefinities, vervangbare fallbacktekeningen en gecachte foto-uitsneden.
- `entranceFailure.js`, `entranceSnakes.js`: donkere deurstenen, kruipende en aanvallende slangen, schade, vergrendeling en game-over.
- `egyptPowerPresentation.js`, `egyptEnergy.js`, `egyptPowers.js`: geheime hintcyclus, groeianimatie en rolteksten.
- `entranceMechanism.js`, `foundationAutoplay.js`, `stage03.js`: gerichte koppeling met bestaande besturing, health, herstel en presentatie.
- `test/stage03EntranceChoices.test.js`: zeven extra integratietests voor de keuzes, gevolgen, rollen, hint en deurtransities. De eerdere entree-tests volgen de nieuwe keuze en geometrie.
- `scripts/capture-stage3.mjs`: reproduceerbare browsercontroles en echte screenshots.
- `src/ui/craftingInput.js`: een optionele world-interactie voor de deur vóór een puzzel opent; andere stages behouden hun bestaande pointerpad.
- `test/stage03ReceptionAndDoorChoice.test.js`: gelijktijdige ontvangst, volledige besturingsblokkade, spritehoofdankers, muiskeuze plus KIES en keyboard/controllerkeuze op de deur.

Geen dependencies, Stage 01/02-implementaties of CI-configuraties gewijzigd.

## Echte vervolgopnames

Chronologisch tijdens deze verbetering gemaakt in de draaiende game, geen reconstructies:

1. [Beginsituatie](revision-02/01-before-changes.png).
2. [Verplaatste entree en tekenkeuze](revision-02/02-relocated-entrance.png).
3. [Eerste haaspuzzel met aangeleverde foto](revision-02/03-hare-photo-puzzle.png).
4. [Vergrendeling en game-over](revision-02/04-seal-game-over.png).
5. [Vallende gevaarsteen](revision-02/05-danger-falling-block.png).
6. [Geheime haashint tijdens ontvangst](revision-02/06-reader-secret-hint.png).
7. [Nieuwe krachttekst en groei](revision-02/07-strength-reception.png).
8. [Succesroute tijdens afwerking](revision-02/08-hare-opens-seal.png).
9. [Keyboard, muis en gesimuleerde controllers](revision-02/09-final-input-validation.png).
10. [Vrije ruimte naast het paneel](revision-02/10-final-layout.png).
11. [Definitieve haasfoto en deurbeloning](revision-02/11-final-hare-photo-reward.png).
12. [Definitieve fotokeuze](revision-02/12-final-choice-with-photos.png).

Screenshotmodi: `--entrance-glyph-choice`, `--entrance-glyph-open`, `--entrance-glyph-solved`, `--entrance-glyph-door`, `--entrance-glyph-lock`, `--entrance-glyph-danger`, `--entrance-glyph-inputs`, `--egypt-hint-loop` en `--egypt-strength-intro`.

## Vervolg: gelijktijdige ontvangst en kiezen op de deur

De echte opnames van de laatste aanvullende wensen staan in [revision-03](revision-03/):

1. [Gelijktijdige krachtontvangst](revision-03/01-parallel-power-reception.png).
2. [Groei met praatwolkjes boven de hoofden](revision-03/02-grown-character-and-speech.png).
3. [Tekenkeuze op de deur](revision-03/03-select-on-door.png).
4. [Muisklik plus aparte bevestiging](revision-03/04-door-mouse-confirmation.png).
5. [Controller- en pompcontrole](revision-03/05-controller-and-pressure-check.png).
6. [Definitieve deurkeuze](revision-03/06-final-door-choice.png).
7. [Alleen de gekozen puzzel in het rechterpaneel](revision-03/07-chosen-hare-puzzle.png).

De extra screenshotmodus `--entrance-glyph-door-inputs` controleert echte muisklikken op de deur en KIES, gevolgd door keyboard-schuiven en pompbediening.

## Vervolg: horizontale tekens, brokstukken en zichtbaar slot

De echte opnames van de laatste vormgeving staan in [revision-04](revision-04/):

1. [Horizontale tekens en versteende combinatie](revision-04/01-horizontal-door-and-stone-composite.png).
2. [Eerste afbrokkelende buitenlaag](revision-04/02-crumbling-cover.png).
3. [Onthulde haaspuzzel](revision-04/03-revealed-hare-puzzle.png).
4. [Verfijnde kleine brokstukken](revision-04/04-falling-stone-fragments.png).
5. [Horizontale deurkeuze met echte muisklikken](revision-04/05-horizontal-door-input-check.png).
6. [Schuiven en pompdruk met gesimuleerde controllers](revision-04/06-revealed-puzzle-controller-check.png).
7. [Bronzen slot zonder interactiehint bij het wiel](revision-04/07-wheel-visibly-locked.png).

Extra screenshotmodi: `--entrance-glyph-crumble` en `--entrance-glyph-wheel-lock`. De uitgebreidere opnamegeschiedenis blijft behouden als portfolio-evidence van de echte iteraties.

## Validatie

De volledige suite had vóór de laatste bewegingsaanpassing 366 geslaagde tests, inclusief bestaande Stage 01/02-tests. Na die aanpassing slagen alle 26 gerichte entree-, ontvangst-, slangen- en respawncameratests. De 23 gerichte keuze-, onthullings-, ontvangst-, entree- en afwerkingstests slagen. Ook respawncamera-herstel is op 30, 60 en 120 fps getest. De aanvullende tests controleren ook dat de besturing pas na de gelijktijdige teksten terugkomt, dat de drie deurtekens los gekozen en bevestigd worden, dat schuiven tijdens de onthulling geblokkeerd is en dat een vergrendeld wiel geen interactiehint toont. Alle drie de puzzels, hun verschillende gevolgen, afzonderlijk bewaarde standen, drukverlies, verkeerde rollen, hinttiming, groeipresentatie, health, reset en beide deurtransities zijn technisch gecontroleerd. ESLint en productiebuild slagen. De browsercontrole doorliep keyboard en muis plus twee gesimuleerde controllers, herhaald pompen en hervatten na drukverlies.

Fysieke controllers en echte spelers moeten de leesbaarheid, keuzehint en moeilijkheid nog beoordelen. Er zijn geen externe integratiegegevens of online assets nodig.

## Vervolg: hendel, herstel en slangen uit de deur

De blauwe hendel heeft een bronzen mechaniek, turquoise steen en een warme zandstenen voet. Hij pulseert als de lezer bij de deur of het paneel hulp nodig heeft. Het puzzelpaneel gebruikt warmere zandsteentinten. Bewegingen respecteren de voorkeur voor minder animatie.

Na dood en teleport volgt de camera het herstel naar de partner; de afstandsteller blijft tijdens dit herstel uit. De lezer kan bij het muurpaneel blijven schuiven en later met muis of keyboard hervatten. De automatische wandeling na KIES gebruikt gewone beweging, geen teleport. Autoplay wacht op aankomst en hervat de actuele puzzelstand.

Nieuwe modules: `entranceLeverView.js` en `entranceSnakes.js`. Gerichte tests staan in `stage03Refinements.test.js`, `stage03RespawnCamera.test.js` en de bestaande entree-testbestanden.

Echte tussenstappen in [revision-05](revision-05/):

1. [Beginsituatie](revision-05/01-before-lever-and-palette.png).
2. [Hendel en warmere kleuren](revision-05/02-ornate-lever-and-warmer-panel.png).
3. [Eerste slangenversie met vloerluik](revision-05/03-snakes-from-hatch.png).
4. [Aanval en doodsfeedback in die tussenversie](revision-05/04-snakes-attack-and-death.png).
5. [Camera volgt respawn](revision-05/05-respawn-camera-follow.png).
6. [Schuiven bij het muurpaneel](revision-05/06-wall-panel-mouse-and-keyboard.png).

Vervolgens is het vloerluik op verzoek vervangen door openingen in de onderste deurstenen. De huidige versie staat in [revision-06](revision-06/):

1. [Automatische wandeling en actieve puzzel](revision-06/01-auto-walk-and-active-puzzle.png).
2. [Donkere deurstenen en uitkruipende slangen](revision-06/02-snakes-door-stones.png).
3. [Aanval vanuit de deur](revision-06/03-snakes-from-door-attack.png).
4. [Drukverlies en automatisch hervatten](revision-06/04-pump-pause-and-auto-resume.png).
5. [Ruwe inactieve steenlaag en vrije beweging](revision-06/05-rough-inactive-panel.png).
6. [Vrij lopen met actieve puzzelbediening](revision-06/06-free-reader-active-puzzle.png).

De browsercontrole bevestigt KIES met een echte muisklik, laat de lezer zelfstandig lopen en openen terwijl alleen de helper pompt, en verschuift daarna een tegel met keyboard. Eerdere vloerluik- en vallende-steenbeelden blijven uitsluitend procesgeschiedenis.

## Vergrendeling: instorting

`entranceCollapse.js` bevat reproduceerbare brokstukken, vallende bewegingen, stof en een variant voor minder animatie. `entranceFailure.js` toont de lichte transparante game-overpresentatie na 1,6 seconden instorting en reset de stage drie seconden later. De 24 gerichte entree-, ontvangst- en afwerkingstests slagen, inclusief automatische herstart op 30, 60 en 120 fps en behoud van diamanten. De browseropname en commit/push van deze aanvullende wijziging zijn nog niet uitgevoerd: de automatische goedkeuringscontrole kon de browserstart vanwege een gebruikslimiet niet uitvoeren.
