# Revisie 19 · Tijdelijk zonder springbalken

De speelbare Stage 03 bevat tijdelijk geen zwevende testbalken. Ze worden niet getekend en hebben geen botsingen of checkpoints. Entree, krachtsteen, controls, health/respawn, cameragedrag, samenblijven, diamantstatus en autoplay blijven behouden. De piramidevorm en zandbodem zijn niet aangepast.

De actieve platformlijst staat nu bij de stage en is standaard leeg. Nieuwe lagen kunnen via de bestaande constructoropties met `{ platforms: [...] }` worden aangeleverd. Rendering, botsingen, checkpoints, terugtrekken en autoplay gebruiken dezelfde lijst. Reset behoudt de ingestelde layout. De oude veertig balken blijven als apart testmateriaal beschikbaar; de bestaande mechaniektests kiezen die opstelling expliciet via `stage3WithTestBeams.js`.

Zonder geplaatste balken voltooit autoplay de krachtsteen en gezamenlijke entree en stopt daarna bij de lege binnenruimte. Het level krijgt daardoor geen onterechte completion. Ontwikkelstartpunten zonder aanwezige balk vallen veilig terug op de begane grond.

[Werkelijk screenshot van de lege binnenruimte](screenshots/01-beams-removed.png), gemaakt in lokale Chrome na het openen en gebruiken van de ingang via autoplay. Geen JavaScript-fouten tijdens de opname.

Alle 324 tests, ESLint, opmaakcontrole en productiebuild slagen. Nieuwe tests controleren de lege standaardlayout, vallen zonder onzichtbare balkbotsingen, behoud van entree/krachten/sessie/autoplay en de werking van een nieuwe eigen platformlijst inclusief reset. De bewaarde testopstelling blijft de volledige springroute en bestaande gameplay testen. Geen handmatige gebruikerstest uitgevoerd.

Voor expliciete browsercontroles met de bewaarde testbalken kan `STAGE3_TEST_BEAMS=1` aan de screenshottool worden meegegeven, of `testBeams=1` aan de testpreview. De gewone game blijft zonder testbalken.

Alleen Stage 03, de gekoppelde testpreview, tests en documentatie zijn aangepast. Andere stages zijn niet gewijzigd.
