# Bronnotities – Analyseverslag

## Mogelijke centrale vraag

Hoe ondersteunen de huidige techniek en interacties van SYNC zelfstandig coöperatief spelen, en welke verbeteringen zijn nodig voor een overdraagbare demonstratie op een evenement of open dag?

Deze vraag verbindt software, UI/UX en opdrachtgever. De definitieve context moet met de opdrachtgever worden bevestigd: jouw gesprekken noemen zowel Night of the Nerds als een Fontys-open dag.

## Huidige situatie en behoefte

SYNC heeft twee lokale spelers en drie laadbare stages. De gekozen characters blijven herkenbaar, terwijl gameplayrollen per stage verschillen. Een sessie bewaart drie diamantstatussen. De game heeft pauze, controls, hints, gezondheid, respawn, taskfeedback en autoplay.

De behoefte die uit de gesprekken naar voren komt is een samenhangend coöperatief spel dat door anderen zelfstandig kan worden gebruikt en overgedragen. Welke apparatuur, speeltijd, doelgroep en mate van begeleiding precies vereist zijn, is nog niet als bevestigde requirementslijst teruggevonden.

Bronnen: [StageManager](../../src/core/stageManager.js), [gamestate en sessie](../../src/core/gameState.js), [feedbackgesprek](https://chatgpt.com/c/6b242152-82a0-83eb-8b84-fd4a5fa74990), [planfeedback](https://chatgpt.com/c/6b182c29-6714-83eb-bccc-66384f6c6a38).

## Wat je kunt analyseren

| Analyseonderwerp            | Aangetroffen feit                                                                 | Relevante vraag                                                |
| --------------------------- | --------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Asymmetrische samenwerking  | Stage 2 verdeelt verkleinen, kracht, touw en schoonmaken.                         | Is ieder teamlid nodig en blijft ieder voldoende betrokken?    |
| Samenwerking onder druk     | Stage-3-entree vereist pompen terwijl de ander puzzelt.                           | Helpt dit afstemmen of veroorzaakt het vooral onderbreking?    |
| Gelijkwaardige samenwerking | Anubis geeft iedere speler een eigen inventory en schaalzijde.                    | Stimuleert dit gezamenlijke besluitvorming?                    |
| Zelfstandig leren           | Briefings, krachtintro's, gloed, hints en praatwolkjes zijn aanwezig.             | Ontdekken nieuwe spelers acties zonder begeleiding?            |
| Motorische bediening        | Crafting gebruikt cursors, plaatsingsgebieden en automatische hamerpositionering. | Zijn muis, keyboard en controller begrijpelijk en bruikbaar?   |
| Herstel                     | Health, respawn, checkpoints en automatische herstart bestaan.                    | Kunnen spelers na fouten zelfstandig verder?                   |
| Architectuur                | Modellen, views en configuratie zijn deels gescheiden.                            | Welke wijzigingen kunnen zonder onbedoelde invloed elders?     |
| Overdracht                  | Scripts, lockfile, CI en documentatie bestaan.                                    | Kan iemand anders de game betrouwbaar installeren en bedienen? |

Dit zijn onderzoeksvragen, geen al bewezen gebruikersuitkomsten.

## Concrete geconstateerde knelpunten

### Verouderde productdocumentatie

De algemene README vermeldt dat alleen stage 1 geïmplementeerd is. De actuele StageManager laadt ook stage 2 en 3. Dit verschil kan overdracht bemoeilijken. Adviesrichting: actuele startinstructies, stage-status en beperkingen centraal bijhouden.

### Oudere code naast de actieve implementatie

Stage 3 bevat oudere modules voor verdere puzzels en uitgangen. De actieve `Stage3` gebruikt de foundation-versie en Anubis. Een lezer kan ten onrechte uit de bestandsnamen afleiden dat de volledige stage af is. Adviesrichting: actieve en bewaarde onderdelen documenteren en wijzigingen beoordelen vanuit de daadwerkelijk geïmporteerde code.

### Verschil tussen autoplaygedrag en interfaceomschrijving

Stage 1 en 2 resetten wanneer autoplay start. Stage 3 hervat de actuele poging. De pauzetekst zegt bij stage 3 ‘vanaf de ingang’ en ‘alle taken uitspelen’. De huidige demo hervat en stopt na de beschikbare Task 1. Adviesrichting: verwachtingen en feitelijk gedrag laten overeenkomen.

Bronnen: [pauseScreen.js](../../src/ui/screens/pauseScreen.js), [stage03.js](../../src/stages/stage03/stage03.js), [foundationAutoplay.js](../../src/stages/stage03/foundationAutoplay.js).

### Kwaliteitscontroles zijn niet allemaal groen

367 tests, ESLint en productiebuild slagen. De opmaakcontrole meldt problemen in 372 bestanden. Daardoor is de samengestelde kwaliteitscontrole niet volledig geslaagd. Adviesrichting: oorzaken en omvang van de opmaakafwijkingen vaststellen en daarna gericht herstellen in een afzonderlijke codewijziging.

### Beperkt gebruikersbewijs

Er zijn historische technische screenshot- en invoercontroles. In de gesprekken staan ook voorgestelde of gesimuleerde gebruikerstestuitwerkingen. Er is geen betrouwbare afzonderlijke observatietabel per genoemd duo aangetroffen die de UX-claims onafhankelijk ondersteunt.

Adviesrichting: originele waarnemingen, testdatum, build, doelgroep, taak en uitkomst vastleggen. Een eigen algemene melding over verbetering kan als reflectie worden gebruikt, maar niet worden omgezet in verzonnen metingen of uitspraken van deelnemers.

## Requirements die je kunt afleiden en nog moet bevestigen

| Kandidaat-eis                                                   | Herkomst                            | Status                                                      |
| --------------------------------------------------------------- | ----------------------------------- | ----------------------------------------------------------- |
| Beide spelers dragen bij aan het oplossen van taken.            | Co-opconcept en eigen ontwerpwensen | In mechanismen verwerkt; effect op spelers nog te testen    |
| Vrije characterkeuze mag rolverdeling niet onlogisch maken.     | Gesprek stage 2                     | Technisch ondersteund met rollen per spelersslot            |
| Nieuwe stages houden herkenbare interfacepatronen.              | Gesprek stage 3                     | Ondersteund door gedeelde briefing- en framefuncties        |
| Fouten mogen geen onherstelbare blokkade veroorzaken.           | Herstel- en regressiecode           | Veel technisch bewijs; gebruikerservaring nog te beoordelen |
| De opdrachtgever kan het product zelfstandig inzetten.          | Jouw beschrijving van Chris' wensen | Acceptatievoorwaarden ontbreken nog                         |
| De game is geschikt voor de afgesproken bezoekers en speeltijd. | Evenement-/open-dagcontext          | Doelgroep en tijdslimieten nog bevestigen                   |

## Onderzoeksaanpak die bij dit materiaal past

1. Code en documentatie analyseren om de huidige werking vast te stellen.
2. Requirements en context bij de opdrachtgever verifiëren.
3. Een software-expert laten kijken naar onderhoudbaarheid, koppelingen en overdracht.
4. Nieuwe duo's concrete taken laten uitvoeren en gedrag observeren.
5. Een gerichte revisie testen met vergelijkbare taken en startcondities.

Bij een voor-/nameting met dezelfde deelnemers kan verbetering ook door gewenning komen. Beschrijf dat als beperking; gebruik waar mogelijk nieuwe duo's of wissel de volgorde.

## Theorie voor aanvullend onderzoek

De docentfeedback vraagt om theorie over samenwerking en onboarding. Mogelijke onderwerpen zijn positieve wederzijdse afhankelijkheid, asymmetrische co-op, gezamenlijke probleemoplossing, herkenbare interactiemogelijkheden, feedback en geleidelijke introductie van spelmechanieken.

Tijdens deze inventarisatie is geen nieuw literatuuronderzoek uitgevoerd. Voeg voor het definitieve verslag daadwerkelijk gelezen en gecontroleerde bronnen toe en verbind elke theorie aan een concrete onderzoeksvraag of ontwerpkeuze.

## Sterke bewijsstructuur

Koppel elke conclusie aan een bron en geef de grens aan: code toont wat is gebouwd; tests tonen gecontroleerd gedrag; screenshots tonen uiterlijk op een moment; stakeholderfeedback toont een beoordeling; playtests tonen wat deelnemers doen. Die bronnen vullen elkaar aan, maar zijn niet onderling uitwisselbaar.
