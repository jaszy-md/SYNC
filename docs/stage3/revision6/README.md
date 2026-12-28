# Revisie 6 · schermhoge verdiepingen en losse balken

Het interieur is nu een eigen verticale speelruimte: vijf verdiepingen van elk 660 pixels hoog, bij een speelveld van 1200 × 660. Alleen smalle schuine stroken langs de linker- en rechterrand verwijzen naar de piramidevorm. De complete buitenpiramide wordt binnen niet getekend of als botsingsvorm gebruikt.

De actieve trappen en hellingcolliders zijn verwijderd. Veertig losse balken vormen een eenvoudige testklim. Hun zichtbare rechthoeken zijn ook hun volledige colliders: landen bovenop, botsen met de onderkant en aflopen langs de zijkant gebruiken de bestaande gedeelde physics. Er is geen eenrichtingsvloer of trapcorrectie. De normale sprong van 500 px/s blijft behouden; de hoogteverschillen zijn 66 pixels.

De camera staat op vaste schaal 1:1 en schuift alleen verticaal. Een dode zone voorkomt dat het beeld bij iedere sprong op en neer gaat. Cameracode wijzigt geen bewegings- of spronginput meer. Bij grote afstand volgt de camera de bestuurde speler; de andere speler krijgt een richtingaanwijzer. Gewoon afdalen of vallen wordt niet geblokkeerd.

Sahara, gezamenlijk openingsmechanisme, krachtsteen, deurtransitie, skills, health, characters en sessiediamanten blijven behouden. Er zijn geen nieuwe taken, traps of uitgangen toegevoegd.

## Echte browseropnames

Alle nieuwe opnames zijn tijdens deze implementatie gemaakt met de echte gamecode. De route is via normale input uitgespeeld; er worden geen spelers naar screenshotsituaties geteleporteerd. De afdaling begint bovenaan na een volledige daadwerkelijke testklim. Eerdere revisies blijven bewaard.

| Volgorde | Screenshot                                                                        |
| -------- | --------------------------------------------------------------------------------- |
| 01       | [Volledige onderste verdieping](screenshots/01-full-height-ground-floor.png)      |
| 02       | [Springen en verticale scroll](screenshots/02-jumping-and-vertical-scroll.png)    |
| 03       | [Top van de testklim](screenshots/03-test-route-top.png)                          |
| 04       | [Afdalen naar lagere verdiepingen](screenshots/04-descending-to-lower-floors.png) |

## Validatie

**295/295 tests geslaagd** op alle testbestanden onder `test/` met seriële uitvoering. ESLint, formattercontrole van de gewijzigde bestanden, `git diff --check` en de productiebuild slagen. De browseropnames zijn zonder JavaScript-excepties gemaakt. Stage 01/02 en gedeelde physics/input zijn niet gewijzigd.

De gerichte tests controleren de exacte verdiepingshoogte, smalle zijwanden, vaste schaal, vrije beweging, top-/onderkant-/zijbotsingen, fysiek vallen, deurtransitie en behoud van krachten/diamanten. Voor beide varianten van eerdere diamantvoortgang springen de twee gekozen characters via alle 40 balken naar boven. Daarna lopen zij van de randen en landen weer op de onderliggende balken tot aan de begane grond. Teleportaties en directe taakvoltooiing zijn daarbij niet toegestaan.

Automatische tests en browseropnames zijn geen gebruikerstesten met twee mensen of fysieke controllerhardware. Die zijn niet uitgevoerd. De bestaande regressietests voor de andere stages en controllers blijven onderdeel van de controle.

Opnames: `scripts/capture-stage3.mjs` met `--foundation-lower`, `--foundation-climb`, `--foundation-top` of `--foundation-descend`. Gebruik een nieuwe naam en `STAGE3_SCREENSHOT_DIR`; bestaande beelden worden niet overschreven.
