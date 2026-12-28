# Revisie 12 · Smallere vlakke driehoek

De piramide heeft weer de eerdere steilere verhouding: de halve breedte groeit met 0,64 pixel per pixel hoogte vanaf de punt, in plaats van 1,85. Het donkere zijvlak is uit zowel het speelveld als de omlijsting verwijderd. Dit geeft één vlakke, symmetrische driehoek. De vaste wereldpunt, doorlopende lucht, echte botsingsgrenzen en eerder herstelde landingen blijven behouden.

Alleen de bovenste balkposities passen zich aan de smallere ruimte aan. De hoogste balk staat in het midden; naast de balken blijft ruimte om eraf te lopen. Characterverhoudingen, camera, inputs, veertig balken en verdiepingshoogtes zijn behouden.

## Werkelijke screenshots

1. [Smallere vlakke driehoek](screenshots/01-flat-triangle.png), echte volledige game-UI bij het bestaande ontwikkelstartpunt bovenin. Chrome controleert tevens dat de afgesneden hoeken dezelfde luchtkleur hebben als de omlijsting; maximaal één kleurwaarde verschil per kanaal.
2. [Afdalingscontrole](screenshots/02-descent-check.png), nadat de echte browser-simulatie de volledige route beklimt en via gewone bewegingsinputs terugdaalt tot de middelste verdieping.

## Validatie

Alle 30 relevante Stage 03-tests slagen, inclusief de volledige klim en afdaling langs alle veertig balken voor beide spelers. Bij overlappende balken loopt de testbesturing eerst volledig van de bovenste balk af voordat zij richting de lagere balk stuurt. Er worden geen posities of botsingen overgeslagen. Dezelfde werkwijze is in de bestaande browser-afdalingscontrole toegepast. Beide Chrome-controles slagen zonder JavaScript-fouten. ESLint, opmaakcontrole en productiebuild slagen.

Gewijzigd: Stage 03-layout en rendering, gekoppelde Egyptische achtergrond, de bestaande afdalingscontrole en documentatie. Stage 01/02 en gedeelde besturing/physics blijven intact. Geen nieuwe dependencies. Geen handmatige test met echte spelers of fysieke controllers uitgevoerd.
