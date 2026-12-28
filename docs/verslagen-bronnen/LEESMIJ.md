# Bronnenpakket voor de SYNC-verslagen

Verzameld op 22 december 2026 uit de huidige projectmap en relevante ChatGPT-gesprekken. Dit zijn onderzoeksnotities voor het schrijven van je verslagen; geen al ingeleverde verslagen.

## Waar staat wat?

| Gewenst verslag                                    | Verzamelde informatie                                          |
| -------------------------------------------------- | -------------------------------------------------------------- |
| Technisch verslag stage 2                          | [01 – Stage 2](01-technisch-stage-2.md)                        |
| Technisch verslag stage 3                          | [02 – Stage 3](02-technisch-stage-3.md)                        |
| Adviesverslag met stakeholderfeedback over stage 3 | [03 – Feedback en advies](03-stakeholderfeedback-en-advies.md) |
| Analyseverslag                                     | [04 – Analyse](04-analyse.md)                                  |
| Verslag over package.json en projectkwaliteit      | [05 – Packages en tooling](05-package-json-en-tooling.md)      |
| Verslag over autoplay                              | [06 – Autoplay](06-autoplay.md)                                |
| Verslag over UI/UX                                 | [07 – UI en UX](07-ui-ux.md)                                   |

## Belangrijkste bevindingen

- SYNC is een lokale co-op browsergame voor twee spelers, geschreven met JavaScript-modules, Canvas en HTML/CSS. Stage 1, 2 en 3 worden door dezelfde StageManager geladen.
- Stage 2 combineert verschillende vaardigheden: verkleinen tegenover fysieke kracht. De plankpuzzel, verborgen route en Windtempel geven veel materiaal voor technische én UX-onderbouwing.
- Stage 3 heeft een werkende coöperatieve entree en Anubisweegschaal. De complete verdere piramideroute, nieuwe diamant en eindroute zijn niet actief in de huidige standaardstage.
- De entree van stage 3 gebruikt verschillende rollen; Anubis gebruikt juist gelijkwaardige bediening aan twee zijden. Dit verschil is een sterk onderwerp voor een analyse van samenwerking.
- In het gesprek ‘Feedbackvragen stage’ staat stakeholderfeedback over Level 1, inclusief stage 3. De kern: positieve concept- en visuele beoordeling, meer details in stage 3 en vooral playtests uitvoeren.
- Code en geautomatiseerde tests bewijzen functionele werking. Ze bewijzen niet automatisch dat nieuwe bezoekers de bediening begrijpen of effectief samenwerken.

## Afbakening en betrouwbaarheid

De onderzochte hoofdcheckout is `C:/Development/SYNC`, branch `stage2-windtempel`, HEAD `5a6d44d`. De naam van die branch betekent niet dat alleen stage 2 aanwezig is. Er bestaat daarnaast een oudere autoplay-worktree; dit pakket beschrijft de hoofdcheckout.

Er waren al lokale wijzigingen in de instortingsroute van stage 3, documentatie, screenshottool en tests. Die lokale versie is meegenomen in de controle. Deze wijzigingen waren nog niet allemaal gecommit. De spelcode is tijdens deze inventarisatie niet aangepast.

Gebruik deze volgorde bij tegenstrijdige informatie:

1. De daadwerkelijk aangesloten code en de huidige testresultaten.
2. De actuele specifieke documentatie over de entree en Anubis.
3. Eerdere revisiedocumenten als bewijs van ontwikkeling.
4. Ontwerpgesprekken als bewijs van intentie, niet als bewijs van implementatie.

De [algemene README](../../README.md) vermeldt nog dat alleen stage 1 geïmplementeerd is. Dat is achterhaald. Ook sommige oudere stage-3-documenten en bewaarde modules beschrijven inmiddels inactieve puzzels. Aanwezige bestanden en geslaagde tests van losse componenten betekenen dus niet dat die onderdelen in de gewone game bereikbaar zijn.

## Controle uitgevoerd bij deze inventarisatie

| Controle                          | Uitkomst                                        |
| --------------------------------- | ----------------------------------------------- |
| `node --test`                     | 367 tests geslaagd; 0 mislukt, 0 overgeslagen   |
| `npm run lint`                    | Geslaagd, exitcode 0                            |
| `npm run format:check`            | Niet geslaagd; opmaakproblemen in 372 bestanden |
| `npm run build`                   | Geslaagd met Vite 7.3.6                         |
| Nieuwe browser- of gebruikerstest | Niet uitgevoerd                                 |
| Fysieke controllers of rumble     | Niet getest tijdens deze inventarisatie         |

De opmaakcontrole liep over de bestaande projecttoestand vóór toevoeging van dit bronnenpakket. De oorzaak van alle opmaakmeldingen is niet apart onderzocht. De historische aantallen 215, 222, 321, 333 en 366 in revisiedocumenten horen bij die eerdere versies; tel ze niet op en presenteer ze niet als de huidige telling. `npm run check` kan nu niet als volledig geslaagd worden beschreven, omdat de opmaakstap faalt.

## Gesprekken als aanvullende bron

- [Feedbackvragen stage](https://chatgpt.com/c/6b242152-82a0-83eb-8b84-fd4a5fa74990): eigen aantekeningen van stakeholderfeedback, 17 december 2026. De uiteindelijke chattekst is geparafraseerd; ‘Realisation’ is een latere samenvoeging van andere antwoorden.
- [Plan voor stage 3](https://chatgpt.com/c/6b20a781-c360-83ed-a112-f99567f227b4): eigen ontwerpwensen voor piramide, rollen, hergebruik, Anubis en toekomstige uitbreiding. Een deel van deze wensen is nog niet actief gerealiseerd.
- [Puzzelideeën stage twee](https://chatgpt.com/c/6b1bf48f-edac-83eb-a893-7fdb8f1561b8): motivatie voor verschillende krachten, logische verkleining, een eenmalige oversteek en gevarieerde vervolgopdrachten.
- [Codexprompt plankpuzzel](https://chatgpt.com/c/6b0f0003-d7e4-83ed-896e-f25ebb7ce0b4): besproken UX-revisies en een algemene eigen melding dat de verbeterde bediening beter werd begrepen. Er staan ook voorgestelde/gesimuleerde testuitwerkingen in. Die zijn geen bewijs dat de genoemde duo's werkelijk die resultaten behaalden.
- [Feedback vertalen naar plan](https://chatgpt.com/c/6b182c29-6714-83eb-bccc-66384f6c6a38): door jou aangeleverde feedback van Pieter over onderbouwing, opdrachtgever, samenwerking, onboarding en software-expertvalidatie. Dit is geen directe feedback van Chris.

## Handige schrijfstructuur

Gebruik per belangrijk onderwerp: aanleiding → onderzoek of waarneming → alternatieven → keuze en reden → realisatie → validatie → beperking en vervolg. Maak steeds duidelijk welke reden al uit je eigen bronnen blijkt en welke onderbouwing je nu achteraf nog moet toevoegen.

Technische verslagen kunnen verwijzen naar de analyse en het UX-verslag. Het adviesverslag gebruikt de feedback en analyse om prioriteiten te bepalen. Zo hoeft niet ieder verslag dezelfde uitleg te herhalen.
