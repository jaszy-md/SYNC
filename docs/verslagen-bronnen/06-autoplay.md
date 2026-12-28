# Bronnotities – Autoplay als demonstratie en technische controle

## Wat autoplay hier betekent

Autoplay is een geprogrammeerde demospeler die beide spelers aanstuurt. De routes produceren beweging, springen, interactie en puzzelacties die de normale spelregels doorlopen. Het is geen getraind AI-model. De code heeft directe toegang tot speltoestand en kan oplossingen berekenen; het is dus ook geen simulatie van hoe een onervaren mens het spel ontdekt.

Doelen die je hiermee kunt onderbouwen: reproduceerbare demonstraties, een beschikbare spelroute laten zien en regressies opsporen door acties door de echte updatecyclus te sturen. Of bezoekers er beter door leren samenwerken, is een afzonderlijke UX-vraag.

## Gedeelde basis en simulatieritme

[core/autoplay.js](../../src/core/autoplay.js) bevat een basis met twee inputobjecten, routegenerators en helpers zoals `wait`, `until`, `press`, `hold`, `walk`, `leap` en `together`. `sample()` vernieuwt inputs en zet de route één simulatiestap verder.

[main.js](../../src/main.js) gebruikt een vaste simulatiestap van 1/120 seconde. Daardoor kunnen wachten, actieflanken en beweging reproduceerbaar met de physics meelopen. De basis bevat rustiger looptempo en leesmomenten. Stage 1 en 2 bouwen op deze generatorbasis voort. De actuele stage-3-driver heeft een eigen toestandgestuurde `sample(stage)` en erft niet van die basis.

## Verschillen tussen de stages

| Onderdeel       | Stage 1                    | Stage 2                                                  | Actieve stage 3                                         |
| --------------- | -------------------------- | -------------------------------------------------------- | ------------------------------------------------------- |
| Driver          | `Stage1Autoplay`           | `Stage2Autoplay`                                         | `FoundationAutoplay`                                    |
| Startgedrag     | Reset de stage             | Reset de stage                                           | Behoudt huidige poging                                  |
| Route           | Beschikbare stage-1-taken  | Oversteek, optionele geheime route, Windtempel en portal | Krachtintro, zegel, wiel, gezamenlijke entree en Anubis |
| Foutvoorbeelden | Aanwezig in route/tests    | Sprong en verkeerde liaanpoging                          | Gericht op huidige actieve route                        |
| Stoppen         | Inputs terug naar speler   | Inputs terug naar speler                                 | Inputs terug naar speler                                |
| Verdere grenzen | Gebonden aan eigen scripts | Afhankelijk van geprogrammeerde route                    | Stopt na Task 1 zonder verdere platformroute            |

Bronnen: [stage01Autoplay.js](../../src/stages/stage01/stage01Autoplay.js), [stage02Autoplay.js](../../src/stages/stage02/stage02Autoplay.js), [foundationAutoplay.js](../../src/stages/stage03/foundationAutoplay.js), de `startAutoplay()`-methoden in de drie stages.

De huidige stage 3 importeert `FoundationAutoplay`. Het bewaarde bestand `stage03Autoplay.js` hoort bij oudere stage-3-inhoud en is niet de aangesloten demodriver.

## Stage 2: normale spelregels demonstreren

De route laat onder meer een te grote sprong en een mislukte liaanpoging zien. Daarna bouwt de sterke speler oversteekplanken voor de ander. Crafting stuurt een cursor naar onderdelen en naar het echte actiepunt van de hamer. Het model bepaalt of een klik geldig is en of de taak klaar is.

De geheime route wordt alleen doorlopen als de groene diamant nog ontbreekt. De Windtempelroute bestuurt ook het schoonmaken, klimmen en de portal. Automatisch plaatsen van de planken is een bestaande gameplaysequentie; autoplay hoeft die beloning niet rechtstreeks te forceren.

Een belangrijk nadeel voor de gebruiker: starten reset in stage 2 de stage. Dat moet bij de bediening duidelijk zijn en mag niet als hervatten van huidige voortgang worden beschreven.

## Stage 3: hervatten en puzzels oplossen

De stage-3-driver bepaalt een route vanuit de actuele spelers- en puzzeltoestand. Een gedeeltelijk geopende entree en een bestaande puzzelstand worden behouden. Bij het starten wordt geen reset gedaan.

De helper pompt de hendel via interactieacties. De lezer kiest de haas. `glyphSolution()` bepaalt een reeks legale tegelzetten. De driver stelt de tegelcursor direct in en geeft vervolgens de primaire puzzelactie door. Dat is een nuance bij de claim ‘alleen gewone invoer’: completion wordt niet rechtstreeks gezet, maar de driver heeft wel toegang tot interne toestand en cursorselectie.

Bij Anubis bepalen de voorwerpgewichten een passende combinatie. `autoplayActions()` beweegt de twee cursors, haalt ongeschikte geplaatste objecten weg en plaatst de benodigde voorwerpen via normale oppak- en plaatsingsacties. De balanscontrole blijft bepalen wanneer succes geldig is.

Na Task 1 stopt de demo in de huidige standaardlayout. Met expliciet ingestelde testplatforms kan de klimroute verder worden doorlopen. De gemelde veertig balken uit oudere tests zijn geen huidige standaardinhoud.

Bronnen: [entranceGlyph.js](../../src/stages/stage03/entranceGlyph.js), [anubisPanel.js](../../src/stages/stage03/anubisPanel.js), [revisie 18](../stage3/revision18/README.md), [revisie 19](../stage3/revision19/README.md).

## Technische validatie

[stageAutoplay.test.js](../../test/stageAutoplay.test.js) controleert onder andere taken, foutvoorbeelden, reeds verzamelde diamanten, reset bij starten en controle teruggeven bij stoppen. [stage03Autoplay.test.js](../../test/stage03Autoplay.test.js) controleert hervatten halverwege, vanuit een sprong, na een stop, bij entreevoortgang en na een gezamenlijke terugkeer. [stage03Anubis.test.js](../../test/stage03Anubis.test.js) behandelt ook hervatte puzzelbediening.

Deze tests slagen als onderdeel van de 367 huidige tests. Ze bewijzen niet dat autoplay iedere denkbare onvoorziene speltoestand aankan. De gedeelde `until()` wacht totdat een conditie waar wordt; robuuste foutmelding of een algemene timeoutstrategie is daarom een relevant vervolgpunt om te onderzoeken.

## UX-punten uit de analyse

- De pauzeknop gebruikt voor stage 3 nog tekst over starten bij de ingang en alle taken uitspelen. Dat sluit niet aan op hervatten en de beperkte actieve inhoud.
- Een volledige demo kan de oplossing weggeven. Vergelijk bij playtests een beperkte hint, een korte demonstratie en volledige autoplay als afzonderlijke opties.
- Test of iemand na stoppen weet wat de eigen taak is en verder kan zonder de partner kwijt te raken.
- De term ‘bot’ uit stakeholderfeedback kan ook op een andere helper doelen. Stel niet zonder bevestiging dat die feedback uitsluitend deze autoplayimplementatie betreft.

Mogelijke hoofdvraag: hoe kan autoplay de normale spelregels demonstreren en technisch controleren, terwijl spelers hun controle en voortgang begrijpen?
