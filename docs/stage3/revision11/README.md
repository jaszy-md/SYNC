# Revisie 11 · Echte piramidegrens en zichtbare landingen

De piramide heeft nu één vaste wereldvorm. De Egyptische omlijsting, het steenwerk in het speelveld en de botsingsgrenzen gebruiken dezelfde punt en schuinte. Waar de piramide het speelveld afsnijdt, wordt dezelfde viewport-uitgelijnde lucht getekend als buiten het gamevenster. De losse binnenlijnen zijn verwijderd. Spelers kunnen de luchtstroken niet betreden. Camera en characters behouden hun bestaande schaal; de veertig balken blijven bereikbaar.

Het opgehesen deurblok en de buitenste deurkap hadden nog botsingen in het interieur, waar ze niet zichtbaar waren. Binnen zijn deze vervangen door de werkelijk getekende deurkap. Ook de verticale doorgangsbegrenzing begint nu onder deze kap, zodat er geen onzichtbare bovenrand meer in de lucht hangt.

## Echte opnames en browsercontroles

1. [Doorlopende piramidevorm](screenshots/01-continuous-pyramid.png), volledige UI bij het bestaande ontwikkelstartpunt bovenin.
2. [Overeenkomende lucht](screenshots/02-matching-sky.png), volledige UI met pixelcontrole aan beide bovenhoeken. Het verschil tussen de gamecanvas en omlijsting is maximaal één kleurwaarde per kanaal.
3. [Correcte landing bij de deur](screenshots/03-correct-fall.png). De echte browser-simulatie laat een speler vanaf boven het voormalige onzichtbare blok vallen, controleert de landing op de zichtbare deurkap en loopt daarna van de kap af naar de grond.

Alle opnames zijn chronologisch met de werkelijke game in lokale Chrome gemaakt. Geen JavaScript-fouten tijdens deze controles.

## Validatie

Alle 303 tests slagen. ESLint, opmaakcontrole en productiebuild slagen. De gerichte Stage 03-tests controleren alle veertig balken, klimmen en afdalen, botsingen met de schuine buitenrand, zichtbare steun bij iedere landing, overeenkomst tussen achtergrondprojectie en wereldgrens en de bestaande deurinteractie. De luchtpixelcontrole en valcontrole slagen ook in Chrome. Geen handmatige test met echte spelers of fysieke controllers uitgevoerd.

Gewijzigd: Stage 03-layout en rendering, gekoppelde Egyptische achtergrond, screenshottool en bijbehorende tests/documentatie. Nieuw: `pyramidSky.js` als kleine gedeelde luchtrenderer. Stage 01/02 en de gedeelde physics zijn niet gewijzigd. Geen nieuwe dependencies.
