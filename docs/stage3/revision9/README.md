# Revisie 9 · Gewone deurinteractie en aansluitend zandsteen

De extra gekleurde cirkels en bevestigingsvinkjes zijn verwijderd. Zodra beide spelers daadwerkelijk voor de geopende deur staan, start één druk op de bestaande interactieknop de gezamenlijke overgang. Er is geen aparte bevestigingsstand. Links van de deur, op een andere hoogte of met een partner elders werkt de deur niet. De bestaande keyboard- en controllerinput blijven in gebruik; lopen door de opening start geen overgang.

De deuropening toont langzaam stromende donkere schaduwen en subtiel stof, zonder lichtgevende portalrand. Binnen en buiten gebruiken dezelfde aparte renderer. Bij verminderde beweging blijft deze achtergrond stil.

Het interieur gebruikt hetzelfde zandsteenpalet en dezelfde metselwerkuitlijning als de piramide rondom het gamevenster. Beneden zijn de wanden recht; alleen bij de bovenste verdieping buigen ze geleidelijk iets naar binnen. Speelbreedte: 1176 pixels beneden, 1141 bij de hoogste balk. De grote driehoek blijft zichtbaar buiten het speelveld. De characters en camera behouden hun vaste schaal.

## Werkelijke processcreenshots

1. [Eerste aangepaste deuropening](screenshots/01-open-door.png).
2. [Aansluitend zandsteen op de begane grond](screenshots/02-matching-sandstone.png), echte volledige UI.
3. [Definitieve positie voor de deur](screenshots/03-final-door.png), na het aanscherpen van de interactiezone.
4. [Bovenste verdieping](screenshots/04-upper-floor.png), volledige UI met beperkte versmalling.

De opnames zijn chronologisch in lokale Chrome gemaakt tijdens deze revisie. De bestaande autoplay brengt spelers naar de deur; de volledige UI-opnames gebruiken de expliciete ontwikkelstartpunten onderin en bovenin.

## Validatie en scope

Alle 299 tests slagen. De deurtests controleren dat de speler voor de opening moet staan, de partner aanwezig is, één interactie voldoende is, de overgang alleen onder verduistering verplaatst en teruggaan de bestaande krachten en diamanten behoudt. De beide autoplayvarianten beklimmen alle veertig balken en dalen via gewone bewegingsinputs af. De bestaande cameracontroles bij 30/60/120 fps blijven groen. ESLint, opmaakcontrole en productiebuild slagen. De vier Chrome-opnames geven geen JavaScript-fouten.

Alleen Stage 03, de gekoppelde Egyptische omlijsting, tests, screenshottool en documentatie zijn aangepast. Nieuwe modules: `pyramidDoorway.js` voor de donkere doorgang en `pyramidPalette.js` voor gedeelde steenkleuren. Stage 01/02 en de gedeelde besturing zijn niet gewijzigd. Geen extra dependencies. Fysieke controllers en het spelgevoel met echte spelers zijn niet handmatig getest.
