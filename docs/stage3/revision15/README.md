# Revisie 15 · Huidige camerastand vasthouden

De camera kiest tijdens scheiding geen ander speleranker meer. Zodra de afteller start, blijft de huidige camerastand exact vast tijdens aftellen en terugtrekken. Daardoor draait het beeld niet eerst naar de verre speler. Na hereniging hervat de normale camera vanuit diezelfde positie met nul beginsnelheid. De camera kan daardoor rustig naar de herenigde spelers volgen.

Als beide spelers na een terugkeer nog buiten het vastgehouden beeld liggen, mag de normale camera eerst bijtrekken. Dit start geen nieuwe terugtreklus. Annuleren, respawn, deurpassage en reset wissen de vastgehouden camerastand.

[Werkelijk screenshot in Chrome](screenshots/01-fixed-current-view.png). De browsercontrole vergelijkt tijdens iedere simulatiestap beide cameracoördinaten met de eerste vastgelegde stand.

39 relevante Stage 03-tests slagen. De regressietests controleren beide oorspronkelijke camerastandpunten, een exact stilstaand beeld tijdens aftellen en terugtrekken, één terugkeer en vloeiende hervatting zonder sprong. Chrome-controle, ESLint, opmaakcontrole en productiebuild slagen. Geen handmatige gebruikerstest uitgevoerd.

Gewijzigd: Stage 03, de terugtrekmodule, bijbehorende test, screenshottool en documentatie. Andere stages zijn niet gewijzigd.
