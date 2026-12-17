# Entree · Het Oog van Horus

De krachtsteen en ontvangstanimatie blijven behouden. De nieuwe entree gebruikt beide bestaande rollen: **Ancient Knowledge** (slot 0) leest en herstelt het reliëf; **Mechanical Strength** (slot 1) pompt de blauwe hendel en draait daarna het kettingwiel. Gekozen characters, health, reset, controllerindeling en sessiediamanten blijven behouden. De Anubisweegschaal, binnentrap en spikeval zijn inhoudelijk niet gewijzigd.

## Spelverloop

1. De sterke speler gaat bij de blauwe hendel staan en drukt herhaaldelijk op interactie. Vasthouden is onvoldoende. Iedere druk voegt pompdruk toe; de drukmeter loopt geleidelijk leeg. Circa één druk per seconde is voldoende.
2. De lezer gaat bij het reliëf naast de deur staan en gebruikt interactie. Er verschijnt een klein paneel in het metselwerk, zonder schermvullende modal of camerazoom. De partner blijft vrij bewegen en bedienen.
3. Het 3×3-veld bevat acht schuifstenen en één lege plek. Alleen een steen naast de lege plek kan verschuiven. De gebeeldhouwde onderdelen vormen samen het Oog van Horus, met een kleine voorbeeldafbeelding erboven. De beginstand ligt zes legale schuiven van de oplossing.
4. Zonder pompdruk sluit het paneel. Eerdere schuiven blijven bewaard; opnieuw pompen en interactie hervatten dezelfde stand. Tijdens een schuifanimatie kan geen volgende steen worden verplaatst. De laatste schuif kan pas afronden als er druk is en de lezer bij het paneel staat.
5. Bij succes sluit het paneel, licht het correcte zegel op en gloeit het kettingwiel. De sterke speler kan nu via de gebruikelijke ingedrukte interactie het zware deurblok omhoog draaien. De bestaande borging bewaart een gedeeltelijke opening.
6. Beide spelers gebruiken daarna de bestaande deurinteractie en overgang naar het interieur. Deze entree verandert de nummering/completion van de goedgekeurde Anubistaak niet.

## Bediening

- Blauwe hendel: herhaalde E/Enter volgens de toegewezen keyboardlayout; de bestaande westknop op controllers (Xbox X, PlayStation vierkant, Nintendo Y).
- Lezer: WASD/pijlen of stick/D-pad selecteert een steen; E/Enter of de bestaande crafting-primairknop verschuift die. De actuele knoppen staan klein onder het paneel. De muis klikt direct op de steen in de muur.
- Escape, terugknop of Q/Backspace sluit het paneeltje zonder voortgang te verliezen. De partner verliest geen toetsen bij een muisklik.
- Kettingwiel: ingedrukte bestaande interactie door de sterke speler, nadat het zegel hersteld is.

Autoplay gebruikt de huidige posities en puzzelstand. Het pompt, kiest legale schuiven en bedient vervolgens het wiel. Stoppen sluit alleen het entreepaneel en geeft beweging terug; de puzzelstand blijft bewaard. Er worden geen oplossingen of completionflags geforceerd.

## Bestanden

- `entranceGlyph.js`: configuratie, schuifregels, pompdruk, eigenaarschap, input en oplossingsroute voor autoplay.
- `entranceGlyphView.js`: uitgesneden reliëftegels, wereldpaneel, drukmeter, hints en oplichten van het zegel.
- `entranceMechanism.js`: rolverdeling en vergrendeling van het wiel tot na de puzzel.
- `foundationEntranceView.js`: aansluiting op de ingang, metselwerk en mechanische feedback.
- `foundationAutoplay.js`, `stage03.js`, `egyptPowers.js`: gerichte koppeling, hervatten en centrale skillsbeschrijvingen.
- `src/ui/craftingInput.js`: optionele eigen pointertransformatie; bestaande craftingvensters behouden hun oorspronkelijke mapping.
- `test-support/stage3-preview.html`, `scripts/capture-stage3.mjs`: ontwikkelpreview en reproduceerbare browsercontroles.
- `test/stage03EntranceGlyph.test.js`: samenwerking, legale schuiven, rollen, drukverlies, inputmapping, hervatten, deur en reset. De bestaande entree-regressietest in `stage03.test.js` volgt nu de nieuwe puzzelvoorwaarden.

Geen nieuwe dependencies en geen wijzigingen aan Stage 01/02-implementaties of CI-configuratie.

## Echte processcreenshots

Alle opnames zijn tijdens de betreffende ontwikkelfase gemaakt; eerdere fases zijn niet achteraf gereconstrueerd.

1. [Vorige entree](screenshots/01-previous-entrance.png).
2. [Eerste werkende muurpuzzel](screenshots/02-working-wall-puzzle.png).
3. [Uitgewerkt Horusreliëf en metselwerk](screenshots/03-carved-horus-relief.png).
4. [Voltooide hiëroglief](screenshots/04-completed-seal.png).
5. [Browser-inputcontrole](screenshots/05-input-validation.png).
6. [Afgewerkt paneeltje](screenshots/06-final-wall-panel.png).
7. [Vrijgegeven wiel en deur](screenshots/07-unlocked-wheel-and-door.png).
8. [Definitieve besturingshints](screenshots/08-final-controls.png).

Gebruik de bestaande screenshottool met `--entrance-glyph-open`, `--entrance-glyph-solved`, `--entrance-glyph-door` of `--entrance-glyph-inputs` tegen de lokale Vite-preview.

## Validatie

De volledige suite telt 346 geslaagde tests, inclusief bestaande Stage 01/02-tests. Na de laatste visuele afwerking zijn de 22 gerichte entree-, Anubis- en spiketests opnieuw geslaagd. ESLint, opmaak en productiebuild slagen. De browsercontrole doorliep echte keyboard- en muisevents plus twee gesimuleerde controllers: schuiven, gelijktijdige pompbediening, drukverlies bij vasthouden en heropenen met behoud van voortgang. De screenshots leverden geen JavaScript-fouten op.

Fysieke controllers en echte spelers moeten de leesbaarheid en moeilijkheid nog beoordelen. Er zijn geen externe assets of integraties voor deze puzzel nodig.
