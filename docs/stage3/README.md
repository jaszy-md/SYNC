# Stage 03 · Ancient Egypt

Start met `npm run stage3`. `npm run stage3:diamond` neemt de blauwe en groene diamant mee als testvoortgang. Characters, controllers en diamanten gebruiken de bestaande sessie. Deze Stage 03-revisie wijzigt de implementaties van Stage 01/02 niet.

## Speelroute en samenwerking

Eén doorlopende wereld van 1200 × 3160 wereldpixels verbindt de entree, stijgschacht, grafkamer, verborgen tombe en kroonkamer. De camera volgt beide spelers en zoomt uit wanneer zij verschillende hoogtes bereiken. Normale gebiedswisselingen verplaatsen spelers niet: trappen, liften, luiken en de terugweg bestaan fysiek.

| Onderdeel                         | Samenwerking                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Task 1 · The Forgotten Mechanism  | Ancient Knowledge ontcijfert de oogsteen. Mechanical Strength draagt drie onderdelen naar de werkbank. In een afzonderlijk puzzelpaneel leest A per onderdeel de plaats en oriëntatie; B verplaatst en draait. Daarna activeert A de werkbank terwijl B de hendel vasthoudt. Kettingen/tandwielen tillen de poort op. Loop daadwerkelijk door de opening.                                           |
| Stijgschacht                      | B heft A omhoog. A neemt boven de bediening over, laat de lift terugkomen en haalt B op.                                                                                                                                                                                                                                                                                                            |
| Task 2 · The Curse of the Pharaoh | B verzamelt scarabee, Ankh en Oog, verschuift een sarcofaag en houdt de bewegende muur tegen. A vindt de staf en bindt de railzaag tijdelijk. B opent de oversteek zodat A de hoge aanwijzing kan lezen. De scarabee houdt de langzaam naderende mummie op afstand. Samen herstellen zij de altaarringen; een stafschot met gelijktijdige verankering breekt de vloek en opent de trap naar de top. |
| Secret · The Hidden Tomb          | Een subtiel reliëf, zware vloersteen en stafschot openen een luik wanneer beiden aanwezig zijn. Beide spelers vallen fysiek naar beneden. A bindt de horizontale zaag; B houdt het brugmechanisme vast. Alleen een geactiveerde kooi én de gelijktijdige handelingen geven de derde diamant. Een gezamenlijke lift brengt beiden omhoog; hersteltrappen voorkomen opsluiting.                       |
| The Gate Between Worlds           | De gewone portal blijft na beide verplichte tasks beschikbaar. Met drie diamanten ontcijferen/vullen spelers afzonderlijk de plaatsen en richten de ringen. A laadt de kern met de staf terwijl B verankert. Diamanten blijven bewaard.                                                                                                                                                             |

## Rollen en bediening

- **Ancient Knowledge:** leest tekens en gebruikt de magische staf; draagt geen zware onderdelen.
- **Mechanical Strength:** draagt onderdelen/relikwieën, verschuift stenen en ondersteunt fysieke constructies; gebruikt geen magie.
- De bestaande beweging, sprong, bukactie en controllerindeling blijven behouden. Staffschoten: F bij WASD, rechter Ctrl bij pijltjes, westknop/rechter trigger op controllers. De gewapende speler gebruikt LB/L1/L voor interactie.
- Puzzelpanelen: A kiest links/rechts en ontcijfert met interactie. B gebruikt stick/pijlen of muis; A/E/Enter of muisklik pakt/plaatst; B/Q/Backspace draait. Escape/Start sluit veilig. Een gedragen onderdeel keert terug bij sluiten of een fout. De wereld pauzeert tijdens het paneel.
- **Autoplay** in het pauzemenu begint opnieuw met behoud van characters/diamanten en voert beide rollen via normale bewegings-, puzzel- en schietinputs uit. Stoppen geeft de besturing terug op de huidige plek. Fouten kunnen health kosten.

## Gevaren en herstel

Zagen blijven draaien en schadelijk wanneer een echt projectiel hun verplaatsing zeven seconden bindt. Een aflopende lichtcirkel toont de resterende tijd. Er zijn uitschuivende spikes, aangekondigde vallende stenen, een tegen te houden muur, een instortende trede en het verborgen vloerluik. Een stafschot op de vloerrune geeft tijdelijk bescherming tegen spikes. De langzaam bewegende mummie verdwijnt terug in de sarcofaag nadat de vloek is opgeheven.

Een treffer kost één van vier healthpunten en gebruikt de bestaande portalrespawn met tijdelijke immuniteit. Een gedragen entreeonderdeel wordt vrijgegeven voor een nieuwe poging. Bij nul health worden puzzels, panelen, projectielen en dialoog gewist; de gedeelde diamantstatus blijft behouden. Fysieke vallen en checkpointrespawns zijn verschillende gebeurtenissen.

## Modules en integratie

Gameplay staat in `src/stages/stage03/`: `stage03Layout` bevat wereldgeometrie; `pyramidCamera` de gezamenlijke camera; `entrancePuzzle`, `pyramidPuzzles` en `diamondChamber` de puzzelstatus; `egyptPuzzlePanel` de interactieve werkbank; `sunStaff` projectielen; `pyramidTraps` gevaren; `stage03View`, `ancientAtmosphere` en `egyptAssets` tekenen de wereld. `stage03Autoplay` gebruikt `pyramidNavigator` voor demonstratiebesturing via de bestaande physics. De renderer-assets kunnen via de `assets`-optie van Stage3 worden vervangen zonder puzzellogica te wijzigen.

Gekoppelde UI: Stage 03-briefing/controlsteksten, `egyptIntroScreen`, `egyptEndingScreen`, `egyptTheme.css`, `transitionVideo` en de Stage 03-eindschermkoppeling in `ui.js`. De intro hergebruikt de crew-overgang met een eigen zonsondergang, duinen en piramides. Task-popups gebruiken het bestaande component. Geen nieuwe dependencies.

`stage03Transitions.js` configureert `regular` (Level 2) en `alternate` (Level 5). De host kan `enter({level, route, gems})` en `alternate.videoSrc` leveren. Zonder hostkoppeling blijft de eindweergave bruikbaar. `videoSrc: null`, een ontbrekend bestand of afspeelfout toont een fallback; geblokkeerde autoplay geeft videobediening. Er is geen externe URL of vervangende video verzonnen.

De geheime route bevat een elf seconden durende transformatie met de gevraagde drie dialoogregels, vervorming, kleurwisseling, vervaging en deeltjes. De reguliere route toont **LEVEL 1 COMPLETED** met drie geanimeerde stagevinkjes, verzamelde diamanten en de werkelijk gekozen characters. `levelCompleteView(config, gems)` is herbruikbaar. Reduced-motion schakelt schermtrillingen en decoratieve eindschermanimaties uit.

## Validatie en portfolio

Gerichte tests controleren rolbeperkingen, individuele plaatsingen/draaien, fout/herstel, gelijktijdige bediening, projectielen, blijvend zaaggevaar, camera, fysiek vallen, geheime lift, health/reset, beide portals, video en sessiebehoud. Volledige autoplaytests spelen beide eindroutes via normale inputs uit. Alle bestaande testbestanden worden meegenomen in de regressierun. Browsercontroles controleren crew-intro, skills, keyboard, diamanten, pauze/hervatten en autoplay starten/stoppen. Concrete resultaten en echte opnames: [revisie 3](revision3/README.md).

Fysieke controllerhardware en twee echte spelers zijn nog nodig voor gebruikerstesten van timing, begrijpelijkheid, ontdekbaarheid en moeilijkheid. Automatische simulatie en browsercontroles zijn geen gebruikerstesten. De definitieve Level 5-video en beide externe levelkoppelingen blijven open integratiepunten.

Nieuwe echte ontwikkelopnames: [revision3/screenshots](revision3/screenshots). Eerdere opnames blijven behouden. De revisiedocumentatie onderscheidt gespeelde checkpoints van ontwikkelfixtures. `scripts/capture-stage3.mjs` overschrijft geen bestaande beelden; configureer `STAGE3_CHROME`, `STAGE3_PREVIEW_URL`, `STAGE3_APP_URL` en `STAGE3_SCREENSHOT_DIR` waar nodig.
