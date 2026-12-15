# Revisie 3 · doorlopende piramide

Deze beelden zijn tijdens de daadwerkelijke ontwikkeling vastgelegd met Chrome en de echte Stage3-renderer. Eerdere revisies blijven behouden. Een ontwikkelfixture plaatst de spelers of verzamelde objecten op een testcheckpoint; dat bewijst de presentatie/interactie op dat checkpoint, niet dat de volledige route op dat moment handmatig was uitgespeeld. Er zijn geen eerdere ontwikkelstadia achteraf nagebouwd.

| Volgorde | Opname                                                              | Vastgelegde fase                                                               |
| -------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 01       | [Beginsituatie](screenshots/01-existing-basis.png)                  | Bestaande versie vóór deze revisie                                             |
| 02       | [Doorlopende structuur](screenshots/02-continuous-pyramid.png)      | Eerste verticale wereld                                                        |
| 03       | [Sfeer](screenshots/03-weathered-atmosphere.png)                    | Verweerde wanden en lagen                                                      |
| 04       | [Entreepuzzel](screenshots/04-forgotten-mechanism.png)              | Door echte autoplay verzamelde onderdelen en geopend paneel                    |
| 05       | [Staf en zaag](screenshots/05-staff-stopped-saw.png)                | Ontwikkelcheckpoint met echte opname en projectieltreffer                      |
| 06       | [Mummie](screenshots/06-pharaoh-awakening.png)                      | Grafkamercheckpoint tijdens de ontwaking                                       |
| 07       | [Altaar](screenshots/07-interactive-altar.png)                      | Ontwikkelfixture met verzamelde relikwieën en interactief paneel               |
| 08       | [Verborgen tombe](screenshots/08-hidden-tomb.png)                   | Eerste presentatie geheime ruimte                                              |
| 09       | [Diamantpuzzel](screenshots/09-diamond-rings.png)                   | Ontwikkelcheckpoint met drie testdiamanten                                     |
| 10       | [Transformatie](screenshots/10-world-transformation.png)            | Werkelijke eindanimatie vanaf een portalcheckpoint                             |
| 11       | [Regulier einde](screenshots/11-level-completed.png)                | Na een volledig uitgespeelde autoplayroute, eerste componentweergave           |
| 11b      | [Eindscherm met gamestijlen](screenshots/11b-styled-completion.png) | Hetzelfde component met alle gekoppelde stijlen, na een nieuwe volledige run   |
| 12       | [Speelversie](screenshots/12-final-implementation.png)              | Werkelijk via autoplay bereikte samenwerking in de grafkamer                   |
| 13       | [Browservalidatie](screenshots/13-browser-validation.png)           | Echte hoofdapp: intro, skills, besturing, diamanten en pauzemenu gecontroleerd |

De eerste beelden tonen ook kale en onvolledige tussenstappen. Die blijven als procesbewijs bewaard. Latere bereikbaarheidsproblemen zijn na de opnames verholpen; een screenshot alleen geldt niet als bewijs dat een hele puzzel speelbaar is.

## Technische validatie

Eindcontrole: **297/297 tests geslaagd** met `node --test --test-concurrency=1` op alle testbestanden onder `test/`. ESLint, formattercontrole van de gewijzigde bestanden en de Vite-productiebuild slagen. De eerste parallelle run had twee bestaande startscript-tests die hun vijf seconden-limiet overschreden onder belasting; de volledige seriële herhaling slaagt.

- Beide volledige routes worden door `test/stage03Autoplay.test.js` via normale spelinputs uitgespeeld, inclusief losse plaatsingen, liftwisseling, stafprojectielen, geheime diamant en teruglift. Er worden geen taskflags gezet of spelers geteleporteerd door de demonstratiebesturing.
- Gerichte Stage 03-tests controleren rollen, paneelbesturing, fout/herstel, gelijktijdige acties, traps, camera, fysiek vallen, respawn/reset, portals, sessieoverdracht en videofallback.
- Browsercontrole: echte hoofdapp met gedeelde crew-intro, nieuwe skills, speelstart, keyboardinput voor beide spelers, eerdere diamanten, pauze/hervatten en autoplay starten/stoppen. Geen JavaScript-excepties tijdens deze controle.
- ESLint en productiebuild zijn onderdeel van de eindcontrole. Geen nieuwe packages of wijzigingen aan de CI-configuratie.
- Controllerlogica wordt door bestaande geautomatiseerde tests afgedekt. Fysieke controllerhardware en twee echte spelers zijn niet getest.

Nog aan te sluiten: definitieve Level 5-video en hostcallbacks voor Level 2/5 in `stage03Transitions.js`. De ontbrekende video heeft een geteste fallback. Timing, moeilijkheid en ontdekbaarheid moeten met twee spelers worden beoordeeld.
