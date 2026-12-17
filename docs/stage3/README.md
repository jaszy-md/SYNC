# Stage 03 · Ancient Egypt — basisversie

Start met `npm run stage3`. `npm run stage3:diamond` neemt eerdere diamanten mee als testvoortgang. Deze revisie vervangt uitsluitend de actieve Stage 03-inhoud. Stage 01/02, besturing en characterselectie blijven intact. De gedeelde renderloop krijgt uitsluitend een optionele interpolatiehook die alleen Stage 03 gebruikt.

De nieuwe [Task 1: The Scales of Anubis](anubis/README.md) is nu actief in de binnenruimte. Het bijbehorende venster, de controles en alle echte processcreenshots staan in die documentatie.

## Actieve inhoud

- Sahara met duinen, stof, piramides en een ingang op grondniveau. De stenen vloerrand loopt links en rechts op dezelfde hoogte en met hetzelfde blokpatroon door naast het speelveld. Daaronder ligt de zandbodem.
- Egyptische krachtsteen met twee verschillende energiebanen, deeltjes, aura en praatwolkjes. De straal- en ontvangstanimatie en timing worden ongewijzigd uit Stage 02 hergebruikt via een Stage 03-adapter. De introductie gebeurt één keer per poging en blijft na een lokale respawn behouden.
- Aanpasbare rollen **Ancient Knowledge** en **Mechanical Strength**. Namen, symbolen, ontvangstregels, skills en weaknesses staan centraal in `src/stages/stage03/egyptPowers.js`. De skillspagina gebruikt dezelfde descriptors. De huidige toepassing beperkt zich tot de entree; verdere krachten en puzzels kunnen later afzonderlijk worden ontworpen.
- [Entree-schuifpuzzel: Het Oog van Horus](entrance-glyph/README.md): de lezer herstelt een 3×3-reliëf in een klein muurpaneel, terwijl de sterke speler de blauwe hendel met herhaalde interacties pompt. Bij drukverlies sluit het paneel met behoud van voortgang. Het opgeloste zegel licht op en geeft het kettingwiel vrij. De sterke speler draait daarna het deurblok omhoog; de bestaande borging bewaart een gedeeltelijke opening. Dit is de entree en verandert de Anubis-completion niet.
- Beide spelers gaan fysiek voor de geopende deur staan. Eén druk op de bestaande interactieknop (E/Enter of de bestaande controllerknop) brengt hen samen naar binnen. Er zijn geen bevestigingslampjes, vinkjes of aparte wachtstand. De donkere opening heeft langzaam stromende schaduwen en stof zonder portalglans. Alleen naar rechts lopen start geen overgang. Daarna wordt het scherm donker en verschijnt het afzonderlijk getekende interieur met een onregelmatige onthulling van boven naar beneden. De camera wordt alleen onder volledige verduistering verplaatst; de spelers blijven fysiek op de bodem bij de deur staan. Terug naar de Sahara gebruikt dezelfde overgang.
- Een afzonderlijk interieur van vijf verdiepingen, elk exact 660 pixels hoog: één volledig speelveld. De buitenpiramide bepaalt niet langer de afmetingen van de speelruimte. De tijdelijke zwevende balken zijn uit de actieve layout gehaald, inclusief hun botsingen. De ruimte blijft beschikbaar om het level laag voor laag op te bouwen. De speelbreedte blijft maximaal 1176 pixels. Bovenin begrenst de echte, smalle driehoekige buitenrand de speelruimte. De piramide is vlak getekend zonder donker zijvlak. Afgesneden stukken tonen dezelfde lucht als rondom het gamevenster en zijn niet toegankelijk. Ook buiten het gamevenster loopt een grote driehoekige piramidesilhouet mee met dezelfde camera. Bij de hoogste verdieping verschijnt de vaste wereldpunt; deze loopt door in de afsnijding van het speelveld. De zijpilaren en fakkels zijn uit de actieve binnenweergave verwijderd. De oude balkopstelling is apart als testmateriaal bewaard.
- De camera volgt beide spelers omhoog en omlaag op vaste schaal (1:1). Het interieur en de piramide rondom het gamevenster delen dezelfde driehoekige vorm, lucht, zandsteen en metselwerkuitlijning; er is geen uitgezoomde piramidedoorsnede of Sahara achter het interieur. De camera schuift met een verticale dode zone en gedempte snelheid geleidelijk mee. Vloeiende focusovergangen voorkomen sprongen bij ver uiteenstaande spelers; interpolatie houdt camera en characters tussen simulatiestappen synchroon. Er zijn geen camerablokkades op beweging of springen. Als spelers ver uiteen gaan, volgt de camera de bestuurde speler en krijgt de partner buiten beeld een richtingaanwijzer. Achtergrond en architectuur gebruiken vaste wereldcoördinaten.
- Zodra een speler volledig buiten beeld raakt, begint een 3–2–1-afteller. Daarna wordt de voorste speler teruggetrokken naar een veilige plek bij de achterblijver. Tijdens aftellen en terugtrekken blijft de huidige horizontale camerastand vast. Het beeld mag rustig verder omlaag schuiven om de onderste speler en landingsruimte volledig te tonen, zonder omhoog naar de voorste speler te draaien. Tijdens de drie seconden blijven gewone bewegingen en sprongen beschikbaar; daarna volgt een zichtbare terugkeeranimatie. Na hereniging volgt de camera weer vloeiend. Pas wanneer beide characters ruim binnen beeld terug zijn, wordt de afteller geannuleerd; een enkel zichtbaar randje herstart de camera niet. Een vallende achterblijver moet eerst landen. De terugkeer geeft geen voortgang of healthverlies. Bij snelle valbeweging volgt de camera sneller omlaag.
- Task 1: beide spelers bedienen hun eigen kant van de Anubisweegschaal in een afzonderlijk venster. Een stabiele positieve balans activeert SYNC, schuift rechts stenen treden naar een bovendeur uit de muur en gebruikt de bestaande completion-banner. De geselecteerde characters staan boven de eigen panelen.
- Tussenscherm en skillspagina hebben een eigen Egyptische Canvas-/SVG-achtergrond. De bestaande opbouw en binnenkom-animatie van de characters blijven behouden.

## Bewust niet actief

Naast de nieuwe Anubisweegschaal blijven de overige vroegere puzzels, secret task, vallen, relikwieën, mummie, stafopname, diamantpuzzel, eindkamer en portals inactief. Hun herbruikbare modules/assets zijn bewaard. Alleen Task 1 kent nu een reguliere task-completion toe; er worden geen nieuwe diamanten of leveluitgangen toegevoegd.

`foundationLayout.js` reserveert alleen ontwerpruimte voor Anubis, een tweede task, traps, een verborgen kamer en uitgangen. Dit zijn namen voor toekomstige uitbreiding, zonder objecten of gameplay. De hoogste verdieping is voorlopig het einde van de verkenning; de stage wordt daar niet als voltooid gemarkeerd.

## Besturing, herstel en ontwikkelpunten

Bewegen, springen, bukken en interactie gebruiken de bestaande toetsen en controllers. De balken gebruiken normale sprongen en gewone rechthoekige botsingen aan bovenkant, onderkant en zijkanten. Loop van een rand om naar beneden te vallen. De bestaande spronghoogte en controllerindeling blijven behouden. De korte ontvangstanimatie bij de krachtsteen blokkeert beweging volgens het bestaande Stage 02-patroon. Een fallback voorkomt dat een speler de krachttoekenning definitief kan missen.

De bestaande vier healthpunten, portalrespawn, tijdelijke immuniteit en volledige reset blijven beschikbaar. Gezamenlijk bereikte verdiepingen leveren veilige checkpoints op. Verzamelde sessiediamanten en gekozen characters blijven bij een reset behouden. De bestaande task-banner en diamantstatus-/beloningshooks blijven beschikbaar voor later.

Autoplay in het pauzemenu gaat verder vanaf de huidige posities en voortgang, ook na stoppen of vanuit een sprong. De run wordt niet teruggezet. De driver ontvangt krachten, opent de entree en lost de Anubisweegschaal via normale panelinputs op. Zonder verdere platforms stopt de demo na Task 1. Bij een ingestelde platformlijst gebruikt hij normale bewegings- en spronginputs voor die route. Stoppen geeft de besturing terug. Er worden geen taken geforceerd of spelers geteleporteerd. De regressietests schakelen de oude testopstelling expliciet in en laten beide spelers op iedere balk landen en via dezelfde route weer afdalen. Nieuwe tests controleren ook de lege standaardlayout.

De namen van de ontwikkelshortcuts blijven beschikbaar. Zonder bijbehorend platform starten ze veilig op de begane grond; met een ingestelde opstelling gebruiken ze de betreffende balk. Deze expliciete ontwikkelpunten zijn geen normale levelovergangen.

## Bestanden

- `foundationLayout.js`: schermhoge verdiepingen, bewaarde testbalken, piramidegrenzen en gereserveerde ontwerpruimte.
- `foundationView.js`, `foundationEntranceView.js`: Sahara, sobere architectuur en openingsmechanisme.
- `entranceMechanism.js`: gezamenlijke introductie zonder task-completion.
- `egyptPowers.js`, `egyptEnergy.js`: configureerbare rollen en adapter voor de bestaande energie-animatie.
- `pyramidCamera.js`, `pyramidDoorTransition.js`, `pyramidTether.js`, `foundationAutoplay.js`, `stage03.js`: camera, basisverkenning en actieve stage.
- `egyptMenuBackdrop.js`, `assets/egypt-surround.svg`: eigen Egyptische presentatie.
- Gekoppelde UI: alleen Egyptische branches in intro, briefing, controls en `egyptTheme.css`.

Geen nieuwe dependencies en geen wijzigingen aan de CI-configuratie. Bestaande puzzelmodules en oudere screenshots blijven bewaard. De nieuwste opnames en validatie staan in [revisie 20](revision20/README.md); eerdere procesopnames blijven bewaard.
