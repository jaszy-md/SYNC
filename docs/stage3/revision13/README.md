# Revisie 13 · Zandbodem, samenblijven en snellere valcamera

Onder en naast de piramide loopt de zandbodem door vanaf dezelfde wereldhoogte als de entree. De achtergrond tekent geen stenen fundering onder deze grondlijn. De bestaande smalle, vlakke driehoek, characterverhoudingen en speelruimte blijven behouden. De omvang van de piramide is deze revisie bewust niet verder veranderd.

## Samenblijven

Pas als een character volledig buiten het gedeelde beeld valt, begint een 3–2–1-afteller. Een nog gedeeltelijk zichtbaar character start geen afteller. Terug in beeld komen wist de timer. Bij afloop wordt uitsluitend de voorste speler teruggetrokken naar de achterblijver: binnen is dat de lager staande speler, buiten de speler die minder ver naar rechts is gekomen. De gekozen camerafocus verandert die richting niet.

Een vallende achterblijver moet eerst op een zichtbare vloer, balk of deurkap landen. Het terugtrekken gebruikt een rustige animatie met een markering rond de terugkerende speler. De duur schaalt met de afstand. Alleen die speler wordt tijdens het terugtrekken bestuurd door de animatie. De bestemming is de veilige plek bij het starten van de animatie; omhoog springen door de achterblijver schuift die bestemming niet naar voren. Het systeem kost geen health, geeft geen voortgang en verandert geen diamanten. Respawns en overgangen wissen de timer; pauzeren laat de simulatie en timer stilstaan.

## Camera

Bij snel vallen volgt de camera de vallende speler sterker, met minder vertraging en meer ruimte om omlaag te bewegen. De overgang naar die camera-instelling is geleidelijk. Normale sprongen en het stijgen behouden de eerdere camerawerking en interpolatie. Landingen blijven daarmee beter in beeld.

## Echte opnames

1. [Zandbodem](screenshots/01-sand-ground.png): volledige UI bij het bestaande ontwikkelstartpunt beneden.
2. [Afteller](screenshots/02-countdown.png): één speler staat op de middelste verdieping, de ander op de begane grond.
3. [Terugtrekken](screenshots/03-pull-back.png): de voorste speler wordt teruggebracht naar speler 2 beneden.
4. [Valcamera](screenshots/04-faster-fall-camera.png): eindbeeld van een echte browsersimulatie met klimmen en vallen. De [metingen](screenshots/04-faster-fall-camera.json) bevatten 853 frames en een hoogste camerasnelheid van circa 1981 pixels per seconde.

Alle beelden komen chronologisch uit de echte game in lokale Chrome, met ontwikkelstartpunten voor reproduceerbare situaties. Geen JavaScript-fouten tijdens deze controles.

## Validatie en bestanden

Alle 310 tests slagen. Zeven nieuwe tests controleren volledig buiten beeld raken, 3–2–1, annuleren, de terugkeerrichting bij beide camerafocussen, een vaste veilige bestemming, wachten op de landing, respawn/reset, de buitenomgeving en snellere vloeiende valbeweging. De bestaande twee volledige klim-/afdalingsroutes en eerdere Stage 03-tests blijven groen. ESLint, opmaakcontrole en productiebuild slagen. Geen handmatige test met echte spelers of fysieke controllers uitgevoerd.

Nieuw: `pyramidTether.js` en `stage03Tether.test.js`. Aangepast: Stage 03, de Stage 03-camera, gedeelde Egyptische lucht-/zandrenderer, gekoppelde Egyptische omlijsting, screenshottool en documentatie. Stage 01/02 en gedeelde besturing/physics blijven intact. Geen nieuwe dependencies.
