# Task 1 · The Scales of Anubis

Ga binnen samen bij de kleine weegschaal naast Anubis staan en gebruik interactie. Het venster gebruikt exact de bestaande `benchFrame`-berekening, `CRAFT_UI.frame`-afmetingen, positionering, sluitknop en pointermapping van de Stage 02-werkbank. De Egyptische Canvas-vormgeving is afzonderlijk getekend. Boven beide panelen staan de werkelijk geselecteerde characters met hun naam; de portretten hergebruiken de bestaande health-portretfunctie, zoals de badges bij de cleaning task.

Speler 1 bestuurt uitsluitend links; speler 2 uitsluitend rechts. Beide kanten kunnen tegelijk oppakken, plaatsen en terugleggen. WASD + E en pijlen + Enter bewegen hun eigen cursor; Q/Backspace annuleert een opname. Controllers gebruiken dezelfde bestaande cursorinput, de primaire knop en de terugknop van de craftingtasks. De muis bedient het paneel onder de pointer; rechtsklikken annuleert alleen die kant. Escape of de bestaande controller-menuknop sluit het venster met behoud van geplaatste voorwerpen.

Er zijn twaalf herkenbare gewichten: een veer, twee veren, een kleine steen, riviersteen, grote steen, zwaar rotsblok, lege en gevulde kruik, koperen en gouden munten en twee formaten goudstaaf. Vorm, vulling en materiaal onderscheiden de varianten. Gewichten staan alleen in `anubisConfig.js`; ze worden niet getoond in het spel. Geen enkel los voorwerp links matcht één los voorwerp rechts. Meerdere combinaties werken, bijvoorbeeld veer + kruik tegenover de gevulde kruik, of drie kleine voorwerpen tegenover het amulet. De task gebruikt geen character skills of weaknesses.

De balans kantelt realtime en heeft een kleine plaatsingsreactie. Oppakken en neerleggen bewegen en schalen vloeiend; eigen plaatsingsgebieden en cursors geven feedback. Positieve gelijke gewichten moeten stabiel blijven terwijl niemand een voorwerp vasthoudt. Een lege of eenzijdige schaal kan nooit slagen.

Na circa één seconde rust volgt een eigen SYNC-fase: gouden objectglow, twee lichtstralen naar het midden en bevestiging op beide panelen. Daarna vervaagt het venster en verschijnt de bestaande TASK 01 / COMPLETE!-banner. Vier zandstenen treden schuiven na elkaar uit de muur. Hun botsingsvlakken zijn exact zo breed als de zichtbare stenen; de spronghoogte is 66 pixels. Bovenaan ligt een deur met een donker ooghiëroglief. De oude lage doorgang is vervangen door deze route. `upperDoorActivated` is het voorbereide activeringspunt voor de toekomstige task boven; er is nog geen nieuwe kamer of deurtransitie aan gekoppeld.

Autoplay hervat ook een gedeeltelijk ingevulde task via echte cursor-, oppak- en plaatsingsinputs. Het ruimt verkeerde extra voorwerpen op en forceert geen completion. Reset maakt de task, inventarissen en doorgang opnieuw beschikbaar met behoud van de bestaande sessie/diamanten. Vuurkorven ontsteken op nabijheid, bouwen licht geleidelijk op en blijven branden tot reset. Een schemerlaag blijft binnen de piramidevorm; lucht en HUD blijven helder. Anubis spreekt bij nadering: “Alleen wie in balans is, mag mij passeren…”; interactie opent pas het venster wanneer beiden bij de weegschaal staan.

## Bestanden en overdracht

- `anubisConfig.js`: wereldposities, objectgewichten en puzzeltiming.
- `anubisBalance.js`: eigendom, plaatsing, gewicht en stabiele oplossing; zonder rendering of inputafhankelijkheid.
- `anubisPanel.js`: twee cursors, pointer-/controllerinteracties, animatiestatus en autoplay via normale inputs.
- `anubisAssets.js`: getekende materialen en Egyptische voorwerpen. Via `Stage3`-optie `assets.scaleItem(ctx, kind, x, y, size, glow)` en `assets.anubis(...)` later door afbeeldingen te vervangen.
- `anubisView.js`: Egyptisch venster, weegschaal, geselecteerde characterportretten en SYNC-presentatie.
- `scalesOfAnubis.js`: nabijheid, praatwolk, vensterlevenscyclus, uitschuivende treden, bijpassende botsingen en toekomstige bovendeurstatus.
- `anubisPhoto.js` en `public/assets/images/stage03/anubis.png`: aangeleverde originele afbeelding, gespiegeld tijdens tekenen; bovenlichaam uitgesneden in het venster.
- `pyramidAtmosphere.js`: blijvende ontsteking per vuurkorf, vloeiende lichtopbouw en schemerlaag.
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

## Vervolg: afbeelding, trap en sfeer

De echte vervolgscreenshots staan chronologisch in [revision-02](revision-02/). `01-before` is de vorige versie; `02`–`05` tonen echte tussenstappen van afbeelding, voorwerpen, verlichting en trap. `06-anubis-speech`, `07-final-panel` en `08-final-staircase` tonen de uiteindelijke presentatie. Eerdere opnames zijn behouden. De extra screenshotmodus `--anubis-approach` controleert de praatwolk vóór interactie.

## Validatie

De volledige suite met 333 tests slaagde tijdens deze verbetering. Na de laatste afstemming slagen alle tien gerichte Anubistests, inclusief een aanvullende echte sprongcontrole: beide characters bereiken iedere trede met gewone bewegingsinputs. Ook ontsteking, lichtopbouw, nabijheidstekst, reset, verborgen gewichten, gelijktijdige bediening en hervatte autoplay zijn gecontroleerd. ESLint en productiebuild slagen. De Chrome-opnames controleren rendering en de bestaande task/SYNC-flow.

Controllers zijn technisch gesimuleerd met de bestaande `InputManager`. Testen met fysieke controllers en echte spelers is nog nodig voor balansgevoel, ontdekbaarheid en moeilijkheid. Het getekende venster volgt de aangeleverde compositie in de eigen stijl; het is geen pixelkopie van de referentie.

De gedeelde schemerkleur uit pyramidPalette.js wordt ook over het metselwerk en de stenen vloer van de achtergrondpiramide getekend. Lucht en zand blijven ongewijzigd. Zie [aansluitende schemerachtergrond](revision-02/10-matching-dim-surround-final.png). De zes presentatie-/cameratests en ESLint slagen.

## Spikeval onder de bovendeur

`doorSpikeTrap.js` bevat de verborgen drukval over de hele grondstrook onder de trap (x 1460–1908). Deze is actief na Task 1. Voor activatie zijn er geen sleuven of andere zichtbare markeringen. Bij landen of betreden schiet een aaneengesloten rij spikes van 58 pixels hoog omhoog en zegt het geraakte character “Auuuuu!”. Eén bestaand healthblokje gaat direct af; de speler staat kort stil, knippert rood en krijgt kruisogen. Deze presentatie gebruikt uitsluitend Stage 03 en de bestaande lokale respawninterface.

Na de doodsanimatie wordt een vrije, ondersteunde positie naast de partner gezocht, inclusief de nieuwe stenen treden. Als de partner ook respawnt of er geen veilige plek is, geldt het bestaande checkpoint. Daarna volgt de bestaande lokale portal-/beschermingsanimatie. Bij het laatste healthblokje volgt na de doodsanimatie de bestaande volledige reset, met behoud van sessiediamanten. Spikes trekken weer in en immuniteit voorkomt herhaalde schade.

Vier nieuwe tests controleren valdetectie, éénmalige schade, veilige landing, nabij de partner respawnen, immuniteit, laatste-healthreset en diamantbehoud. Alle twintig gerichte trap-, Anubis- en presentatietests slagen; ESLint en productiebuild ook. Echte browseropnames: [doodsanimatie](revision-03/01-spike-death.png) en [terug bij de partner](revision-03/02-partner-respawn.png). Reproduceerbaar via `--anubis-spikes` en `--anubis-spikes-return` in de bestaande screenshottool.

De verbrede, volledig verborgen val is vastgelegd in [grote spikes met pijnkreet](revision-03/03-wide-spikes-and-cry.png). Alle zestien gerichte Anubis-/spiketests en lint slagen na deze aanpassing.
