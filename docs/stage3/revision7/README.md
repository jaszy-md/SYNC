# Revisie 7 · geleidelijk smallere piramide

De hoge zijpilaren, bijbehorende reliëfs en fakkels zijn uit de actieve binnenweergave verwijderd. De deur en het bestaande openingsmechanisme blijven behouden. De herbruikbare tekenfuncties/assets zijn niet verwijderd.

De hoofdruimte loopt lineair naar binnen: 1152 pixels breed onderin, vervolgens 1074, 996, 918 en 840 pixels op de vijf verdiepingen. Per verdieping blijft de hoogte 660 pixels. Hierdoor blijven de onderste kamers ruim en is de bovenkant merkbaar smaller, zonder de camera uit te zoomen.

Boven het bereikbare deel begint een steiler dak. De wanden komen samen in een virtuele punt boven de bovenste cameragrens. Die punt vormt geen volledige piramide in beeld. Rendering en zijwandbotsingen gebruiken hetzelfde profiel. De tijdelijke testbalken zijn smaller en blijven binnen de muren, met behoud van de normale sprong en de complete route omhoog en omlaag.

## Echte browseropnames

Deze beelden tonen de nieuwe speelweergave op drie hoogtes, bereikt via normale spelinputs. De opnames van vóór deze wijziging blijven bewaard in revisie 6.

| Volgorde | Screenshot                                                                                 |
| -------- | ------------------------------------------------------------------------------------------ |
| 01       | [Ruime onderkamer zonder pilaren/fakkels](screenshots/01-clear-lower-room.png)             |
| 02       | [Geleidelijke vernauwing tijdens de klim](screenshots/02-gradual-pyramid-taper.png)        |
| 03       | [Smallere bovenkamer en dak boven het speelgebied](screenshots/03-narrower-upper-room.png) |

## Validatie

**295/295 tests geslaagd** op alle testbestanden onder `test/` met seriële uitvoering. ESLint, formattercontrole van de gewijzigde bestanden, `git diff --check` en de productiebuild slagen. De browseropnames zijn zonder JavaScript-excepties gemaakt. Stage 01/02 en gedeelde physics/input zijn niet gewijzigd.

De geometriecontrole bewaakt de speelbreedtes, geleidelijke vernauwing, dakhoogte, punt boven de cameragrens en plaatsing van alle balken binnen de muren. Beide geselecteerde characters springen met gewone inputs over alle 40 balken en dalen vervolgens weer af. De bestaande deur-, health-, diamant-, controller- en overige stage-tests blijven van toepassing. Er zijn geen nieuwe taken of traps toegevoegd.

Dit zijn technische controles en echte browseropnames. Fysieke controllerhardware en gebruikerstesten met twee mensen zijn niet uitgevoerd.
