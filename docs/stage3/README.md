# Stage 03 · Ancient Egypt — basisversie

Start met `npm run stage3`. `npm run stage3:diamond` neemt eerdere diamanten mee als testvoortgang. Deze revisie vervangt uitsluitend de actieve Stage 03-inhoud. Stage 01/02 en gedeelde besturing, characterselectie en gameplaycomponenten zijn niet gewijzigd.

## Actieve inhoud

- Sahara met duinen, stof, piramides en een ingang op grondniveau; geen donker onderblok.
- Egyptische krachtsteen met twee verschillende energiebanen, deeltjes, aura en praatwolkjes. De straal- en ontvangstanimatie en timing worden ongewijzigd uit Stage 02 hergebruikt via een Stage 03-adapter. De introductie gebeurt één keer per poging en blijft na een lokale respawn behouden.
- Aanpasbare rollen **Ancient Knowledge** en **Mechanical Strength**. Namen, symbolen, ontvangstregels, skills en weaknesses staan centraal in `src/stages/stage03/egyptPowers.js`. De skillspagina gebruikt dezelfde descriptors. De huidige toepassing beperkt zich tot de entree; verdere krachten en puzzels kunnen later afzonderlijk worden ontworpen.
- Eenvoudig gezamenlijk openingsmechanisme: speler A houdt de hendel vast; speler B draait het kettingwiel. Samen tillen zij het stenen blok geleidelijk op. De borging houdt de gedeeltelijke opening vast wanneer iemand loslaat. Kettingen, katrollen, stof en het bestaande steengeluid geven feedback. Dit is een introductie en levert geen task-completion op.
- Spelers lopen daadwerkelijk door de opening. Daarna wordt het scherm donker en verschijnt het afzonderlijk getekende interieur met een onregelmatige onthulling van boven naar beneden. De camera wordt alleen onder volledige verduistering verplaatst; de spelers blijven fysiek op de bodem bij de deur staan. Terug naar de Sahara gebruikt dezelfde overgang.
- Eén doorlopende wereld van 3300 × 2760 wereldpixels, vijf vloerhoogtes en vier beloopbare stenen trappen. De schuine buitenmuren vernauwen naar de top. De lege ruimten bevatten slechts enkele pilaren, fakkels en ornamenten.
- De camera volgt beide spelers omhoog en omlaag op vaste schaal (1:1). Het interieur vult het beeld met steen en plaatselijke schuine muren; er is geen uitgezoomde piramidedoorsnede of Sahara achter het interieur. Bij het beklimmen van de trappen wacht de voorste speler aan de gedeelde beeldgrens op de partner. Een onverwachte grote val blijft fysiek en gebruikt een richtingaanwijzer voor een speler buiten beeld. Achtergrond en architectuur gebruiken vaste wereldcoördinaten.
- Tussenscherm en skillspagina hebben een eigen Egyptische Canvas-/SVG-achtergrond. De bestaande opbouw en binnenkom-animatie van de characters blijven behouden.

## Bewust niet actief

De vorige reguliere tasks, secret task, vallen, relikwieën, mummie, stafopname, diamantpuzzel, eindkamer en portals worden niet meer geïnstantieerd, bijgewerkt of getekend door `Stage3`. Hun herbruikbare modules/assets zijn bewaard. Er worden geen nieuwe tasks, diamanten of uitgangen toegekend door de basisverkenning.

`foundationLayout.js` reserveert alleen ontwerpruimte voor Anubis, een tweede task, traps, een verborgen kamer en uitgangen. Dit zijn namen voor toekomstige uitbreiding, zonder objecten of gameplay. De hoogste verdieping is voorlopig het einde van de verkenning; de stage wordt daar niet als voltooid gemarkeerd.

## Besturing, herstel en ontwikkelpunten

Bewegen, springen, bukken en interactie gebruiken de bestaande toetsen en controllers. De trappen worden met normale beweging belopen; springen is niet nodig. De korte ontvangstanimatie bij de krachtsteen blokkeert beweging volgens het bestaande Stage 02-patroon. Een fallback voorkomt dat een speler de krachttoekenning definitief kan missen.

De bestaande vier healthpunten, portalrespawn, tijdelijke immuniteit en volledige reset blijven beschikbaar. Gezamenlijk bereikte verdiepingen leveren veilige checkpoints op. Verzamelde sessiediamanten en gekozen characters blijven bij een reset behouden. De bestaande task-banner en diamantstatus-/beloningshooks blijven beschikbaar voor later.

Autoplay in het pauzemenu toont uitsluitend deze basis: krachten ontvangen, entree openen en beide spelers via normale inputs naar boven laten lopen. Stoppen geeft de besturing terug. Er worden geen taken geforceerd of spelers geteleporteerd. De tests lopen dezelfde route daarna ook terug omlaag.

De bestaande ontwikkelshortcuts blijven compatibel: `counterweight` verwijst nu naar de eerste verdieping, `solar` naar het middendeel, `secret` naar de begane grond en `chamber` naar de bovenste verdieping. Deze expliciete ontwikkelpunten zijn geen normale levelovergangen.

## Bestanden

- `foundationLayout.js`: geometrie, traptreden, schuine wanden en gereserveerde ontwerpruimte.
- `foundationView.js`, `foundationEntranceView.js`: Sahara, sobere architectuur en openingsmechanisme.
- `entranceMechanism.js`: gezamenlijke introductie zonder task-completion.
- `egyptPowers.js`, `egyptEnergy.js`: configureerbare rollen en adapter voor de bestaande energie-animatie.
- `pyramidCamera.js`, `pyramidDoorTransition.js`, `foundationAutoplay.js`, `stage03.js`: camera, basisverkenning en actieve stage.
- `egyptMenuBackdrop.js`, `assets/egypt-surround.svg`: eigen Egyptische presentatie.
- Gekoppelde UI: alleen Egyptische branches in intro, briefing, controls en `egyptTheme.css`.

Geen nieuwe dependencies en geen wijzigingen aan de CI-configuratie. Bestaande puzzelmodules en oudere screenshots blijven bewaard. De nieuwe opnames en validatie staan in [revisie 5](revision5/README.md).
