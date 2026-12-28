# Revisie 16 · Hele character en landing zichtbaar

De vastgehouden camerastand mag tijdens aftellen en terugtrekken geleidelijk verder omlaag schuiven als de onderste speler anders wordt afgesneden. Het beeld blijft horizontaal gelijk en draait niet omhoog naar de voorste speler. Bij vallen kijkt de camera iets vooruit; bij de landing blijft ruimte onder de voeten over.

De terugtrekstatus wordt nu vóór de cameraberekening bijgewerkt, zodat er geen eerste beeldstap richting de verre speler ontstaat. Tijdens een grote verticale scheiding blijft de regeling actief wanneer beide spelers tijdelijk buiten beeld zijn; na hereniging kan de normale camera rustig bijtrekken.

[Werkelijk screenshot in Chrome](screenshots/01-full-body-landing.png). De reproduceerbare beginsituatie toont aanvankelijk alleen het hoofd van de onderste speler. De browsercontrole vereist na de correctie het hele character en minimaal 40 pixels ruimte onder diens voeten. Iedere stap controleert tevens dat de camera niet omhoog of opzij draait.

41 relevante Stage 03-tests slagen, inclusief regressies voor de afgesneden landing en werkelijk vallen tijdens de afteller. De Chrome-controle, ESLint, opmaakcontrole en productiebuild slagen. Geen handmatige gebruikerstest uitgevoerd.

Gewijzigd: Stage 03-camera, terugtrekmodule, updatevolgorde, bijbehorende test, screenshottool en documentatie. Andere stages zijn niet gewijzigd.
