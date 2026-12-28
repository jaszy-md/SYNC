# Revisie 18 · Rustiger terugkeren en autoplay hervatten

## Camera en terugkeer

Tijdens de 3–2–1 blijven gewone bewegingen en sprongen beschikbaar. Het beeld schuift nu rustiger naar een stilstaande achterblijver: de vertraging schaalt met de afstand en de snelheid blijft begrensd. Daarmee daalt de camera niet meteen een groot stuk bij het starten van de afteller. De snellere anticipatie voor een daadwerkelijk vallende speler blijft behouden, inclusief ruimte onder de voeten.

Na drie seconden begint de bestaande terugkeeranimatie. De minimumduur is verlengd naar 1,2 seconde. Een regressietest controleert vrije beweging en springen vóór het terugtrekken, een rustige eerste camerabeweging en minimaal een halve seconde zichtbare terugkeer. De eerdere controles tegen herstartende aftellers en opwaartse cameratrilling blijven groen.

## Autoplay vanaf de huidige situatie

Starten van autoplay reset Stage 03 niet meer. De driver bepaalt voor iedere speler de route vanaf de actuele balk of een veilige landing vanuit een sprong. Posities, camera, krachten, entreevoortgang, health, diamanten en de bestaande sessie blijven behouden. Stoppen en opnieuw starten vervolgt dezelfde run. Na een eventuele gezamenlijke terugkeer bepaalt de driver de juiste vervolgbalk opnieuw.

De bestaande screenshotscenario’s die expliciet een volledige tour vanaf de start nodig hebben, zetten hun testsituatie zelf terug. Dat staat los van de autoplayknop in het spel.

## Werkelijke opnames en validatie

1. [Zichtbare terugkeer](screenshots/01-gentle-return.png), echte game tijdens het terugtrekken.
2. [Autoplay hervat vanuit het midden](screenshots/02-autoplay-resume.png). De [metingen](screenshots/02-autoplay-resume.json) tonen route-index 20 voor beide spelers bij het starten en index 40 bij voltooiing, met de bestaande twee healthpunten behouden. De browser controleert dat inschakelen de posities niet wijzigt.

Alle 321 tests slagen. Nieuwe tests controleren hervatten middenin, tijdens een sprong, na stoppen, bij een gedeeltelijk geopende entree en na een gezamenlijke terugkeer. ESLint, opmaakcontrole, productiebuild en beide Chrome-controles slagen. Geen JavaScript-fouten tijdens de opnames. Geen handmatige gebruikerstest uitgevoerd.

Gewijzigd: Stage 03-camera, terugtrekmodule, autoplaydriver en startmethode, bijbehorende tests, screenshottool en documentatie. Geen wijzigingen aan andere stages of gedeelde besturing.
