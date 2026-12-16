# Task 1 · The Scales of Anubis

Ga binnen samen bij de kleine weegschaal naast Anubis staan en gebruik interactie. Het venster gebruikt exact de bestaande `benchFrame`-berekening, `CRAFT_UI.frame`-afmetingen, positionering, sluitknop en pointermapping van de Stage 02-werkbank. De Egyptische Canvas-vormgeving is afzonderlijk getekend. Boven beide panelen staan de werkelijk geselecteerde characters met hun naam; de portretten hergebruiken de bestaande health-portretfunctie, zoals de badges bij de cleaning task.

Speler 1 bestuurt uitsluitend links; speler 2 uitsluitend rechts. Beide kanten kunnen tegelijk oppakken, plaatsen en terugleggen. WASD + E en pijlen + Enter bewegen hun eigen cursor; Q/Backspace annuleert een opname. Controllers gebruiken dezelfde bestaande cursorinput, de primaire knop en de terugknop van de craftingtasks. De muis bedient het paneel onder de pointer; rechtsklikken annuleert alleen die kant. Escape of de bestaande controller-menuknop sluit het venster met behoud van geplaatste voorwerpen.

Er zijn twaalf voorwerpen: veer, twee veren, kleine/grote steen, kruik, ankh, scarabee, goudstaaf, munten, oogamulet, sarcofaag en Anubisbeeldje. Gewichten staan alleen in `anubisConfig.js`; ze worden niet getoond in het spel. Geen enkel los voorwerp links matcht één los voorwerp rechts. Meerdere combinaties werken, bijvoorbeeld veer + kruik tegenover het amulet, of drie kleine voorwerpen tegenover het amulet. De task gebruikt geen character skills of weaknesses.

De balans kantelt realtime en heeft een kleine plaatsingsreactie. Oppakken en neerleggen bewegen en schalen vloeiend; eigen plaatsingsgebieden en cursors geven feedback. Positieve gelijke gewichten moeten stabiel blijven terwijl niemand een voorwerp vasthoudt. Een lege of eenzijdige schaal kan nooit slagen.

Na circa één seconde rust volgt een eigen SYNC-fase: gouden objectglow, oplichtende ogen, twee lichtstralen naar het midden en bevestiging op beide panelen. Daarna vervaagt het venster, schuift het stenen blok rechts omhoog en verschijnt de ongewijzigde bestaande TASK 01 / COMPLETE!-banner. De doorgang is fysiek geblokkeerd vóór en begaanbaar na het oplossen. Er zijn geen andere puzzels, lagen of portals toegevoegd.

Autoplay hervat ook een gedeeltelijk ingevulde task via echte cursor-, oppak- en plaatsingsinputs. Het ruimt verkeerde extra voorwerpen op en forceert geen completion. Reset maakt de task, inventarissen en doorgang opnieuw beschikbaar met behoud van de bestaande sessie/diamanten.

## Bestanden en overdracht

- `anubisConfig.js`: wereldposities, objectgewichten en puzzeltiming.
- `anubisBalance.js`: eigendom, plaatsing, gewicht en stabiele oplossing; zonder rendering of inputafhankelijkheid.
- `anubisPanel.js`: twee cursors, pointer-/controllerinteracties, animatiestatus en autoplay via normale inputs.
- `anubisAssets.js`: getekende materialen en Egyptische voorwerpen. Via `Stage3`-optie `assets.scaleItem(ctx, kind, x, y, size, glow)` en `assets.anubis(...)` later door afbeeldingen te vervangen.
- `anubisView.js`: Egyptisch venster, weegschaal, geselecteerde characterportretten en SYNC-presentatie.
- `scalesOfAnubis.js`: nabijheid van beide spelers, vensterlevenscyclus, wereldobject en zichtbare gatebotsingen.
- `stage03.js`, `foundationView.js`, `foundationAutoplay.js`: uitsluitend de koppeling met Task 1.
- `src/main.js`: optionele lijst van modal-inputeigenaars; oudere tasks blijven hun bestaande enkele eigenaar gebruiken.
- `src/ui/craftingInput.js`: rechtsklikken kan een pointer-eigenaar meegeven; oudere tasks negeren dat argument en behouden hun gedrag.
- `stage03Anubis.test.js`: model, gelijktijdige interactie, keyboard/controller-input, herstel, autoplay en fysieke doorgang.

De tijdelijke springbalken blijven uit de gewone game. De bestaande, expliciet gekozen testbalkopstelling houdt zijn oude basisverkenning voor regressietests. Geen wijzigingen aan Stage 01/02-implementaties, geen dependencies en geen CI-configuratiewijzigingen.

## Echte processcreenshots

Chronologisch tijdens deze implementatie gemaakt met de draaiende game in lokale Chrome, vóór de volgende ontwikkelfase. Geen gereconstrueerde oude versies.

1. [Basisopzet](screenshots/01-basic-layout.png): eerste werkende twee-paneelopzet, vóór de definitieve objecttekeningen.
2. [Interactieve voorwerpen](screenshots/02-interactive-items.png): getekende inventarissen en een opgepakte veer.
3. [Weegschaalanimatie](screenshots/03-scale-animation.png): een zwaar object kantelt de balans.
4. [SYNC-animatie](screenshots/04-sync-animation.png): echte oplossing via dezelfde inputs als autoplay.
5. [Voltooiing in de wereld](screenshots/05-world-completion.png): Anubis, geopende doorgang en bestaande completion-banner.
6. [Definitief venster met characters](screenshots/06-final-character-panels.png): portretten en namen boven de eigen kant, toegevoegd na de aanvullende wens.
7. [Browser-inputcontrole](screenshots/07-input-validation.png): twee toetsenborden, twee gesimuleerde controllers, muis, onafhankelijk annuleren en sluiten/heropenen zijn technisch doorlopen.

Start gewoon met `npm run stage3`. Voor de reproduceerbare browsercontroles gebruikt `scripts/capture-stage3.mjs` de modi `--anubis-base`, `--anubis-items`, `--anubis-tilt`, `--anubis-sync`, `--anubis-world` en `--anubis-inputs` tegen de bestaande lokale testpreview.

## Validatie

Alle 332 tests slagen, inclusief bestaande Stage 01/02-tests. Acht nieuwe tests controleren positieve gelijke massa en stabiliteit, meerdere oplossingen, eigendom en gelijktijdige wijzigingen, verwijderen/terugplaatsen, keyboard/gamepad-buttonedges, onafhankelijk annuleren, sluiten/heropenen, eenmalige completion en reset, hervatte autoplay bij verkeerde extra voorwerpen en daadwerkelijk geblokkeerde/vrijgegeven doorgang. ESLint, opmaakcontrole en productiebuild slagen. Geen JavaScript-fouten tijdens de zeven Chrome-opnames.

Controllers zijn technisch gesimuleerd met de bestaande `InputManager`. Testen met fysieke controllers en echte spelers is nog nodig voor balansgevoel, ontdekbaarheid en moeilijkheid. Het getekende venster volgt de aangeleverde compositie in de eigen stijl; het is geen pixelkopie van de referentie.
