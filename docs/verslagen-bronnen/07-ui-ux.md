# Bronnotities – UI/UX van SYNC

## Overkoepelend doel

De interface moet twee spelers helpen ontdekken wat zij samen kunnen doen: character kiezen, een rol begrijpen, acties herkennen, voortgang zien en herstellen na fouten. Voor zelfstandig gebruik op een evenement is de tijd tot begrip een relevante onderzoeksvraag. Een bruikbare grenswaarde en de definitieve doelgroep zijn nog niet vastgesteld.

## 1. Herkenbare opbouw tussen de stages

De setup gaat via characterselectie en TEAM UP naar gameplay. [stageBriefings.js](../../src/ui/stageBriefings.js) bevat de stagegegevens voor rollen, skills en weaknesses. Stage 3 haalt die uit dezelfde `EGYPT_POWERS`-descriptors die de gameplayrollen beschrijven.

De gedeelde briefingopbouw ondersteunt herkenbaarheid, terwijl facility, jungle en Egypte eigen vormgeving hebben. Het Anubisvenster gebruikt dezelfde afmetingen, sluitknopgeometrie en pointermapping als de stage-2-werkbank, met eigen Egyptische inhoud.

Ontwerpintentie: nieuwe inhoud leren zonder iedere keer een volledig nieuwe interface te moeten begrijpen. Dit is aannemelijk vanuit de implementatie, maar het effect op spelers moet nog worden gemeten.

Bronnen: [stagePresentation.css](../../src/ui/stagePresentation.css), [Anubis-documentatie](../stage3/anubis/README.md), [craftinginput](../../src/ui/craftingInput.js).

## 2. Menu en visuele samenhang

De homepage bevat een doorlopende reis van facility naar vegetatie, zand en piramides, met parallax, lopende characters en een portalterugkeer. De algemene README beschrijft een standaardreis van 56 seconden. Andere schermen pauzeren de reis; gameplay verbergt haar. De animatie heeft lifecycle-opruiming en houdt rekening met minder animatie.

Dit kan dienen als visuele introductie op de werelden van SYNC. Het is nog niet vastgesteld of bezoekers er beter door begrijpen wat het spel van hen vraagt of dat animatie hen afleidt.

Bronnen: [animatedWorldBackground.js](../../src/ui/animatedWorldBackground.js), [menuTravelers.js](../../src/ui/menuTravelers.js), [menuWorld.test.js](../../test/menuWorld.test.js).

## 3. Crafting: van lastige handeling naar visuele begeleiding

De documentatie beschrijft een reeks revisies van de oversteekplanken. De belangrijkste ontwerpwijzigingen zijn:

| Interactie                   | Huidige ondersteuning                                             | Onderzoeksvraag                                                  |
| ---------------------------- | ----------------------------------------------------------------- | ---------------------------------------------------------------- |
| Volgende onderdeel herkennen | Drie pulsen gevolgd door rustige glow                             | Ziet een nieuwe speler zelfstandig wat relevant is?              |
| Onderdelen plaatsen          | Contouren, doelgebieden en snapping                               | Wordt fout positioneren opgevangen zonder verwarring?            |
| Hamer positioneren           | Automatisch naar geselecteerde onvoltooide spijker                | Vermindert dit onnodige motorische inspanning?                   |
| Hameren                      | Eén actie op de hamer per slag                                    | Begrijpt iemand het verschil tussen doel kiezen en slaan?        |
| Voortgang begrijpen          | Vier assetpictogrammen, actieve glow, afgeronde vinkjes en lijnen | Kan iemand aangeven wat al af is en wat volgt?                   |
| Terug naar de wereld         | Automatisch dragen en neerleggen met bestaande physics            | Blijft duidelijk wie wat heeft gedaan en wie nu moet oversteken? |

Relevante kleuren in deze taak: lichtere hover, turquoise voor vastgehouden of gereed gereedschap en groen bij geldige plaatsing. De werkbank vermijdt uitgebreide instructieteksten. Minder tekst is een ontwerpkeuze; of dit zonder uitleg werkt moet worden geobserveerd.

Bronnen: [plank-crafting.md](../plank-crafting.md), [bridge-crafting.md](../bridge-crafting.md), [craftingV5.test.js](../../test/craftingV5.test.js), [craftingV6.test.js](../../test/craftingV6.test.js).

## 4. Input: gelijke functies, verschillende bediening

Muis, twee toetsenbordlayouts en controllers gebruiken grotendeels dezelfde plaatsings- en interactieregels. De craftinginterface zet schermcoördinaten terug naar logische coördinaten. Knopverwijzingen kunnen de gekoppelde invoermethode volgen.

In Anubis heeft iedere speler een eigen cursor en eigen paneel. Muisinteractie wordt gekoppeld aan de kant onder de pointer. Annuleren aan één kant hoort de andere kant niet onbedoeld te resetten. Sluiten en heropenen bewaart geplaatste voorwerpen.

Invoerondersteuning is technisch getest. Dat betekent niet dat touchbediening aanwezig is, alle apparaten volledig getest zijn of de game als geheel aan een toegankelijkheidsstandaard voldoet.

Bronnen: [input.js](../../src/core/input.js), [controllers.test.js](../../test/controllers.test.js), [anubisPanel.js](../../src/stages/stage03/anubisPanel.js).

## 5. Stage 3: informatie, gevolgen en aandacht verdelen

De krachtintro vertelt beide spelers wat hun nieuwe rol is. De lezer krijgt een subtiele haashint. De deur toont drie selecteerbare tekens met een aparte bevestiging. Het slot maakt zichtbaar dat het wiel nog niet bruikbaar is. De onthulling van de gekozen foto gebruikt afbrokkelend steen.

De helper pompt terwijl de lezer puzzelt. Dit verdeelt de aandacht over twee plekken. Bij drukverlies stopt de puzzel zonder de stand kwijt te raken. Te onderzoeken: zien beide spelers waarom de puzzel stopt, blijft de helper betrokken en is de hint herkenbaar zonder alles te verklappen?

De risico's verschillen per keuze: slangen, instorting of succes. Te onderzoeken: voelen die gevolgen begrijpelijk en eerlijk, vooral wanneer een beginnende speler het teken niet herkent?

Bron: [entree-documentatie met revisiebeelden](../stage3/entrance-glyph/README.md).

## 6. Anubis: gelijkwaardigheid en directe feedback

Characterportretten en namen boven de panelen maken eigenaarschap zichtbaar. De schaal reageert direct op andere voorwerpcombinaties. Gewichten blijven verborgen, waardoor spelers via waarnemen en combineren een oplossing zoeken. De SYNC-animatie toont gezamenlijk succes en de uitschuivende treden koppelen de taak terug aan de wereld.

Te onderzoeken: praten spelers over de balans of probeert ieder los iets uit? Snappen zij dat beide zijden moeten bijdragen? Maakt het niet tonen van gewicht het spel interessanter of vooral onduidelijk?

Bronnen: [anubisView.js](../../src/stages/stage03/anubisView.js), [anubisBalance.js](../../src/stages/stage03/anubisBalance.js), [Anubis-screenshots](../stage3/anubis/screenshots).

## 7. Camera en herstel als UX-onderwerp

Stage 3 gebruikt een meebewegende camera, richtingaanwijzer voor een partner buiten beeld, een afteller en zichtbare hereniging. De revisies laten zien hoe rustig cameragedrag, volledige characters en zichtbare landingen belangrijk werden tijdens de ontwikkeling.

Technisch gecontroleerd: beweging blijft beschikbaar tijdens aftellen; cameraherstart wordt niet veroorzaakt door alleen een zichtbaar randje; terugkeer en respawn gebruiken verschillende herstelregels. Nog te testen: begrijpt een nieuw duo waarom iemand wordt teruggebracht en ervaart het systeem dat als hulp?

Bronnen: [revisie 16](../stage3/revision16/README.md), [revisie 17](../stage3/revision17/README.md), [revisie 18](../stage3/revision18/README.md).

## 8. Bestaande aandacht voor toegankelijkheid

De code bevat onder meer `prefers-reduced-motion`, aangepaste of overgeslagen effecten, knoplabels voor invoermethoden, gemarkeerde diamantstatus en een aankondiging voor helpertekst. Dit zijn concrete voorzieningen om te beschrijven.

Daaruit volgt geen algemene claim dat de game volledig toegankelijk is. Met name Canvas-interacties, contrast, kleurafhankelijkheid, tekstleesbaarheid, zichtbare focus en fysieke controllerbediening vragen afzonderlijke controle.

Bronnen: [facilityHud.js](../../src/ui/facilityHud.js), [helperSpeech.js](../../src/ui/helperSpeech.js), [craftingChrome.js](../../src/stages/stage02/crafting/craftingChrome.js).

## Wat bekend is over eerder gebruikersonderzoek

In [Codexprompt plankpuzzel](https://chatgpt.com/c/6b0f0003-d7e4-83ed-896e-f25ebb7ce0b4) meld je zelf dat de bediening na glow, automatische hamerpositionering en eenvoudiger hameren beter werd begrepen. Dat kan als eigen terugblik worden benoemd.

Het gesprek bevat ook voorgestelde/gesimuleerde testuitwerkingen voor Lucas & Mika en Sharon & Lisa. Er zijn geen onafhankelijke afzonderlijke observaties of meetwaarden per duo aangetroffen. Neem die uitgewerkte resultaten dus niet over als vastgestelde onderzoeksdata. De eerder genoemde gameplayvideo is tijdens deze inventarisatie niet bekeken; in dat gesprek gaf je bovendien aan die niet als bewijsstuk te willen opnemen.

## Bewijs en aanbevolen vervolg

Gebruik één UI/UX-verslag met twee samenhangende casussen: crafting in stage 2 en entree/Anubis in stage 3. Laat per casus een concrete oude situatie, ontwerpinterventie, motivatie, huidige werking en de beschikbare validatie zien.

Voer vervolgens observaties met nieuwe duo's uit. Leg per taak vast wat zij als eerste doen, waar zij twijfelen, hoeveel hulp zij nodig hebben en hoe zij samenwerken. Gebruik technische tests als aanvullende zekerheid over werking; gebruik de echte spelobservaties voor conclusies over begrijpelijkheid en ervaring.
