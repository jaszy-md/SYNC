# Revisie 5 · daadwerkelijk naar binnen, vaste schaal

Stage 03 heeft nu afzonderlijke buiten- en binnenweergaven op dezelfde fysieke wereldcoördinaten. Beide spelers lopen door de geopende deur en nemen naast elkaar plaats in de toegang. Het scherm wordt kort donker; onder volledige verduistering wisselt de presentatie naar het interieur. Dat verschijnt met een onregelmatige rand van boven naar beneden. De characters blijven op de bodem staan en worden niet verplaatst tussen verdiepingen. Reduced-motion gebruikt een rustige fade.

De camera behoudt overal schaal 1:1. De Sahara en het overzicht van de volledige piramide worden binnen vervangen door schermvullend metselwerk en plaatselijke schuine zijmuren. De camera volgt de trappen omhoog en omlaag. De voorste speler wacht bij het beklimmen aan de gedeelde beeldgrens. Een grote val blijft mogelijk; een richtingaanwijzer toont een partner buiten beeld zonder uit te zoomen.

## Echte opnames

Alle opnames gebruiken de echte renderer en zijn via normale spelinputs bereikt. Oudere revisies en tussenstappen blijven behouden.

| Volgorde | Screenshot                                                                     | Situatie                                                                                     |
| -------- | ------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| 01       | [Onthulling](screenshots/01-door-reveal.png)                                   | Interieur verschijnt achter de dalende donkere rand                                          |
| 02       | [Eerste binnenbeeld](screenshots/02-inside-ground-floor.png)                   | Eerste versie van de nieuwe binnenweergave                                                   |
| 03       | [Klimmen](screenshots/03-inside-climb.png)                                     | Beide spelers op de trappen, normale characterverhoudingen                                   |
| 04       | [Bovenverdieping](screenshots/04-inside-upper-floor.png)                       | Vaste schaal in het hogere deel                                                              |
| 02b      | [Binnenbeeld met beide characters](screenshots/02b-inside-both-characters.png) | Na het toevoegen van afzonderlijke wachtplekken in de deur; voorkomt overlappende characters |

02b is chronologisch na 04 opgenomen. Eerdere beelden zijn niet vervangen of achteraf gereconstrueerd.

## Validatie

**294/294 tests geslaagd** op alle testbestanden onder `test/` met seriële uitvoering. ESLint, formattercontrole van de gewijzigde bestanden, `git diff --check` en de productiebuild slagen. De browseropnames zijn zonder JavaScript-excepties gemaakt. Stage 01/02 en gedeelde physics/input zijn niet gewijzigd.

Gerichte controles dekken: twee spelers door de deur, wachten op de partner, afzonderlijke wachtplekken, verduistering vóór de camerawissel, onthulling, ongewijzigde fysieke posities tijdens de overgang, vaste characterschaal, klimroute omhoog en terug omlaag, fysiek vallen, richtingaanwijzer, terugkeer naar de Sahara en behoud van krachten/diamanten. De bestaande automatische regressietests voor andere stages, controls en UI blijven onderdeel van de eindcontrole.

Er zijn geen nieuwe puzzels, traps of uitgangen toegevoegd. Fysieke controllerhardware en gebruikerstesten met twee mensen zijn niet uitgevoerd.
