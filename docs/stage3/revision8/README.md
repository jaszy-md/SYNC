# Revisie 8 · Doorlopende piramidevorm en bewuste toegang

De vorige dakknik is vervangen door één doorlopende schuinte. De speelbreedte blijft 1152 pixels onderin en 840 bovenin; de virtuele punt ligt boven het bereikbare beeld. Een afzonderlijke Canvas-laag rondom het gamevenster maakt de grote piramidevorm zichtbaar zonder het speelveld uit te zoomen. Binnenbeeld en omlijsting gebruiken dezelfde geïnterpoleerde camera.

De camera volgt met gedempte snelheid. De overgang tussen gezamenlijke focus en één speler verloopt geleidelijk. Camera en characters worden tussen de vaste simulatiestappen samen geïnterpoleerd. De normale botsingen van de veertig balken en de besturing blijven behouden.

Na het gezamenlijk hijsen van de steen bevestigt iedere speler bij de deur met de bestaande interactieknop. Twee lampjes tonen de bevestigingen. Nogmaals interacteren trekt een bevestiging in. Lopen tegen de opening veroorzaakt geen overgang. Zodra beiden bevestigen, wordt het scherm donker; onder volledige verduistering komen zij aan de binnenkant op de begane grond aan. Het interieur wordt van boven naar beneden onthuld. Teruggaan gebruikt dezelfde interactie.

## Werkelijke opnames

Chronologisch gemaakt tijdens deze revisie, met de echte game in lokale Chrome. Ontwikkelstartpunten en de bestaande autoplay zijn gebruikt om bereikbare situaties vast te leggen.

1. [Piramide rondom het volledige gamevenster](screenshots/01-pyramid-surround.png): de werkelijke UI op 1660 × 920, met de hoogste verdieping als ontwikkelstartpunt.
2. [Omhoog en omlaag](screenshots/02-up-and-down-motion.png): eindbeeld van een echte browsersimulatie; acht seconden springen via autoplay, daarna naar rechts lopen om af te dalen. De [metingen](screenshots/02-up-and-down-motion.json) bevatten 800 getekende frames, circa 512 pixels totale camerastijging en 1685 pixels afdaling. Hoogste gemeten camerasnelheid: circa 1177 pixels per seconde.
3. [Deurbevestiging](screenshots/03-door-confirmation.png): één speler heeft bevestigd, de partner loopt nog naar de deur.
4. [Onthulling van het interieur](screenshots/04-interior-reveal.png): echte overgang na bevestiging door beide spelers.

## Validatie

- Alle 299 tests geslaagd, inclusief bestaande tests van andere stages.
- Nieuwe controles voor gelijkmatige camerabeweging bij 30/60/120 fps, focuswisselingen, interpolatie en de driehoekige omlijsting.
- Deurtests controleren dat lopen geen toegang geeft, beide bevestigingen nodig zijn, de verplaatsing onder volledige verduistering gebeurt en teruggaan krachten en diamanten behoudt.
- Beide autoplayvarianten bereiken iedere balk; gewone bewegingsinputs brengen de spelers via de balken weer omlaag.
- Chrome-metingen controleren daadwerkelijk stijgen en dalen en een begrensde camerasnelheid. Geen JavaScript-fouten tijdens de vier opnames.
- ESLint, opmaakcontrole van gewijzigde bestanden en productiebuild geslaagd.

Stage 01 en Stage 02 zijn niet gewijzigd. De gedeelde renderloop krijgt een optionele interpolatiehook; alleen Stage 03 implementeert deze. De UI koppelt de nieuwe omlijsting uitsluitend aan Stage 03. Geen extra dependencies.

Dit blijft de afgesproken basisverkenning met lege kamers en zwevende balken. Nieuwe taken, vallen en portals zijn in deze revisie niet toegevoegd. Spelgevoel met twee echte spelers, fysieke controllers en verschillende beeldschermen moet nog met gebruikers worden beoordeeld.
