# Stage 3: route boven de Anubiszaal

Na Task 2 gaan beide spelers samen door de bovenste deur naar de galerij met de zonnestaf.

- **Links:** treden naar het terras. De verborgen kamer wordt overgeslagen.
- **Rechts:** drie schoten breken de zaag. De gescheurde vloer stort één verdieping in, ook onder één speler; de ander komt dan automatisch achter die speler aan.
- **Mummie:** zes treffers. Een schot laat hem even wankelen. Alleen de speler zonder staf kan hem versuffen door op zijn hoofd te springen; alleen dan doet de staf schade.
- **Mica:** geeft pas uitleg als je erom vraagt, en gloeit als er 25 seconden niets lukt.
- **Handschoen:** de mummie laat hem vallen, voor de speler zonder staf. Eigen knop: Q (WASD) of rechter Ctrl (pijltjes), op een controller X / □ / Y of de rechter trigger. Interactie zit voor die speler dan op LB / L1 / L. Ingedrukt houden geeft een straal die kruiken breekt, een zaagrol stilhoudt en onder een hangende steen die steen optilt.
- **Raadsel:** drie muurplaten geven elk één korte aanwijzing met een plaatje. De plaat die twee stenen noemt, streept die meteen weg. Vraag je Mica om hulp, dan streept die nog een foute steen weg, maar nooit de laatste. De staf laat ze oplichten; voor twee platen houdt de handschoen intussen een steen omhoog. Samen passen ze op precies één steen. Volgorde, antwoord en aanwijzingen verschillen per poging. Kiezen doen beide spelers samen.
- **Foute steen:** eerst 1,3 seconde waarschuwing, dan een aanval die hartjes kost. Rood: een zaagrol. Blauw: twee golven, eerst van links en dan van rechts. Oranje: stekels. Paars: het donker met verwisselde plekken en vallend gesteente. Groen: scarabeeën en omgedraaide besturing; staf, handschoen of springen helpt. Vanaf de tweede fout valt bij elke aanval ook het plafond omlaag, op de plekken die oplichten. Daarna is die steen weggestreept en gaat hetzelfde raadsel verder.
- **Terras:** de zaagrol bewaakt de deur naar de top. Eroverheen springen of twee keer raken.
- **Top:** samen de diamanten in het altaar leggen. Met alle drie volgt de lichtstraal: het speelscherm groeit samen met de hele pagina, alles schudt en barst open, en daarachter ligt de wereld van Level 5 met "Access to Level 5" en een tablet met de code. Anders breekt de vloer op de top. Jullie vallen één verdieping omlaag naar het terras, waar achter het beeld de deur naar Level 2 zit.
- **Kruiken:** elke verdieping heeft een groep van zeven en een paar losse. Een hele groep stuk geeft de post-it met de hint, of een kakkerlak als de hint al gelezen is.
- **Nieuwe poging:** staf, handschoen, kruiken, raadsel en de diamant van Stage 3 beginnen opnieuw. De diamanten van Stage 1 en 2 blijven.

## Hint op de post-it

Pas `titel` en `hint` aan in `public/assets/hints/level3-hint.json`.

## Code en film van Level 5

Alles staat in `public/assets/level5/level5.json`:

- `code`: de code op de tablet. `VUL IN` is een voorbeeld. Een spatie maakt twee groepen.
- `uitleg`: de regel onder de code.
- `filmWereld`: de wereld achter het eindscherm; speelt in een lus. Een schone opname van minstens 1280 × 720 zonder scheidingslijn kan er zo voor in de plaats.
- `beeldWereld`: stilstaand beeld voor als de film niet speelt.

Na het openbarsten verschijnt de wereld van Level 5 eerst in grote zandkleurige pixels. Vanuit de punt van de piramide worden die steeds fijner en krijgen ze hun echte kleur. De spelers vallen daarbij in pixels uiteen en zijn op het eindscherm niet meer te zien.

Code: `src/ui/worldGate.js` (overgang), `src/ui/pixelChange.js` (pixels) en `src/ui/level5Access.js` (letters en tablet).

## Level 2 en Level 5 aansluiten

Beide levels staan niet in deze repository. Vul in `src/stages/stage03/stage03Transitions.js` bij `regular` (Level 2) en `alternate` (Level 5) de functie `enter({ level, gems, items, route })` in. Het eindscherm roept die aan met de knop om verder te gaan. Is `regular.enter` ingevuld, dan gaat de deur op het terras er direct heen.

Code: `src/stages/stage03/tomb/`. Beelden: `public/assets/images/stage03/tomb/`.

## Voorwerpen in andere levels

Voorwerpen per speler staan in `session.items` en worden via `src/core/inventory.js` gelezen en gewijzigd:

```js
itemOwner(session, 'sun-staff'); // 0, 1 of null
itemOwner(session, 'relic-gauntlet'); // de andere speler
playerItems(session, 0); // ['sun-staff']
```

Een extern level krijgt dezelfde lijst als `items` in `enter({ level, gems, items, route })`.

## Snel testen

`npm run stage3:staf`, `stage3:mummie`, `stage3:kist`, `stage3:terras`, `stage3:top` (drie diamanten) en `stage3:top-zonder` (alleen die van Stage 3).

`stage3:diamond` en `stage2:bridge-diamond` starten met de diamanten van Stage 1 en 2, zonder die van Stage 3.
