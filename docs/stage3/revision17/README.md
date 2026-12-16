# Revisie 17 · Afteller blijft actief aan de beeldrand

In de aangeleverde opname verschijnt de afteller rond 15–17 seconden, verdwijnt hij weer en begint hij opnieuw op 3. De terugtrekstatus werd gewist zodra beide characters ook maar gedeeltelijk zichtbaar waren. Daardoor kon de normale camera opnieuw de springende speler volgen, tot de onderste speler weer buiten beeld raakte.

De regeling start nog steeds pas wanneer een character volledig buiten beeld is. Een begonnen terugkeer wordt nu pas geannuleerd wanneer beide characters ruim binnen de veilige beeldruimte staan. Alleen even de bovenrand raken wist de afteller niet meer. Daardoor blijft de bestaande camera rustig omlaag gericht en loopt dezelfde 3–2–1 door tot één terugkeer van de voorste naar de achterste speler. De eerdere landingsruimte en zandbodem blijven behouden.

## Reproductie en bewijs

De nieuwe regressietest met één speler beneden en de andere springend aan de bovenrand faalde op de oude code met een ongewenste opwaartse camerabeweging. Na de fix slaagt deze test.

Een tweede test en de Chrome-controle starten met beide spelers op dezelfde balk. Speler 1 loopt met gewone inputs van de balk en valt naar de begane grond. Daarna springt speler 2 met gewone inputs één balk omhoog. Er ontstaat één afteller en één terugkeer van speler 2 naar speler 1. De camera draait tijdens de regeling niet omhoog.

- [Werkelijk eindbeeld in Chrome](screenshots/01-fall-then-jump-return.png).
- [Browsermetingen](screenshots/01-fall-then-jump-return.json): één episode, één terugkeer, nul opwaartse camerawisselingen, beide spelers op de begane grond.

43 relevante Stage 03-tests, ESLint, opmaakcontrole en productiebuild slagen. Geen JavaScript-fouten tijdens de Chrome-controle. Geen handmatige gebruikerstest uitgevoerd.

Gewijzigd: alleen de Stage 03-terugtrekmodule, bijbehorende test, screenshottool en documentatie. Geen wijzigingen aan andere stages of de algemene camera.
