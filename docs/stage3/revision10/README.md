# Revisie 10 · Zichtbare piramidepunt

Tijdens de laatste verdieping verschijnt de punt geleidelijk boven het gamevenster in de bestaande Egyptische achtergrond. De zijden blijven onderdeel van één driehoek. Er verandert niets aan de speelruimte, characterschaal, camera, botsingen of deurinteractie. Dezelfde camera stuurt de achtergrond aan; bij afdalen verdwijnt de punt weer geleidelijk boven beeld.

[Werkelijk screenshot van de hoogste verdieping](screenshots/01-visible-apex.png), gemaakt in lokale Chrome met de volledige game-UI op 1660 × 920 en het bestaande ontwikkelstartpunt bovenin. Geen JavaScript-fouten tijdens deze opname.

Validatie: 27 relevante Stage 03-tests geslaagd, inclusief autoplay omhoog/omlaag en een nieuwe controle op zichtbaarheid van de punt bij drie vensterformaten en een continue onthulling. ESLint van beide gewijzigde codebestanden, opmaakcontrole en productiebuild geslaagd. Geen handmatige gebruikerstest uitgevoerd.

Gewijzigde code: alleen `src/ui/egyptSurround.js` en `test/stage03Presentation.test.js`. Stage 01/02 blijven intact.
