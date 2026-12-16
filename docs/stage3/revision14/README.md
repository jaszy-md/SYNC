# Revisie 14 · Camera bij de achterblijver

Tijdens de afteller en het terugtrekken is de achterblijver het camera-anker. De camera draait niet eerst terug naar de voorste speler om die daarna weer te volgen. Staat het beeld al bij de achterblijver, dan blijft het daar. Staat het nog bij de voorste speler, dan schuift het zonder omweg naar de achterblijver. Na hereniging hervat de normale camera vanzelf.

De bestaande 3–2–1, terugkeerrichting, veilige bestemming, zandbodem en valcamera blijven behouden. Alleen de camera-aansturing tijdens scheiding is aangepast.

[Werkelijk screenshot in Chrome](screenshots/01-camera-with-laggard.png): de voorste speler keert terug in het beeld van de achterblijver. De bestaande browsercontrole controleert nu iedere simulatiestap op onbedoeld terugdraaien van de camera.

39 relevante Stage 03-tests, ESLint, opmaakcontrole en productiebuild slagen. Twee nieuwe integratietests controleren de volledige afteller en terugkeer vanuit beide camerastartpunten. De Chrome-controle slaagt zonder JavaScript-fouten. Geen handmatige gebruikerstest uitgevoerd.

Gewijzigd: `pyramidTether.js`, `stage03.js`, bijbehorende test, screenshottool en documentatie. Geen wijzigingen aan andere stages.
