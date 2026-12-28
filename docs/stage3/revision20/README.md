# Revisie 20 · Vloerrand loopt door naast het speelveld

De stenen vloer loopt nu links en rechts van het gamevenster door op dezelfde hoogte, tot dezelfde zichtbare onderrand. De omlijsting gebruikt dezelfde zandsteenrenderer en dezelfde oorsprong van het blokpatroon als het speelveld. Onder de doorlopende vloerrand begint het zand.

[Werkelijk screenshot van de volledige game-UI](screenshots/01-continuous-floor.png), gemaakt in lokale Chrome bij het bestaande ontwikkelstartpunt beneden. De bovenkant, voegen en onderkant zijn visueel gecontroleerd. Geen JavaScript-fouten tijdens de opname.

Alleen de gekoppelde Egyptische achtergrondrenderer is aangepast. Gameplay, camera, botsingen en andere stages blijven intact. De zes bestaande presentatietests, ESLint, opmaakcontrole en productiebuild slagen.
