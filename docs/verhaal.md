# Het verhaaltemplate

De vorm van elke nieuwe aflevering, `"werkwijze": 3`. Wat je kiest en wat eerlijk is, staat in `docs/regie.md`. Bekijk `afleveringen/proef-verhaal.json` als werkend voorbeeld.

## Waar het vandaan komt

De gebruiker koos vier reels van DeSanta News als voorbeeld voor tempo en vertelwijze. Ze zijn beeld voor beeld bekeken en gemeten. Neem de manier van vertellen over, niet hun huisstijl, teksten of beelden.

| Gemeten | Voorbeelden | Dit template |
| --- | --- | --- |
| Duur en berichten | 98 tot 129 seconden, 8 tot 13 berichten | 6 berichten in hooguit 75 seconden |
| Spreektempo met pauzes | 161 tot 170 woorden per minuut | Rond de 165 |
| Kaart staat stil | 3 tot 8 procent van de tijd, nooit langer dan 1,6 seconde | In de proef onder 1 procent, nooit langer dan 0,8 seconde |
| Wisseling van het tweede beeld | Om de 2 tot 4 seconden | Om de 2 tot 4 seconden |
| Geluidsniveau | −14 LUFS, geen doorlopende muziek | Rond de −15,5 LUFS in de proef, geen muziek |

## Zo vertel je met de kaart

**De kaart speelt de zin na.** Elke zin heeft een werkwoord en dat werkwoord gebeurt op de kaart, op het woord zelf.

1. **Verdeel het bericht in stappen.** Meestal drie: wat gebeurde er, wat volgde erop, en wat betekent of wat is nog onzeker.
2. **Zet per stap een werkwoord om in een handeling.** Bombarderen wordt een raket die inslaat. Oppakken wordt politie die de plek omsingelt. Ronselen wordt een lijn vanaf een telefoon.
3. **Laat het gevolg staan.** Rook blijft hangen, politie blijft rijden, de vlag blijft liggen. De volgende stap bouwt daarop door. Zo ziet de kijker oorzaak en gevolg in één toneel.
4. **Stapel twee tot vier lagen.** Een hoofdhandeling, een omgeving die leeft, en een teken of naam. Er is één ding tegelijk waar de blik heen gaat.
5. **Beweeg de camera mee met het verhaal.** Dichtbij voor de gebeurtenis, uitzoomen voor wie erbij betrokken is, door naar de volgende plek.

| Zin | Op de kaart |
| --- | --- |
| The United States has bombed the port of Havana | Straaljagers komen aan, schepen liggen klaar, op bombed slaat de eerste raket in, rook blijft |
| Washington says Cuba was building up drones | De Cubaanse vlag rolt uit, op drones cirkelen er zes boven het eiland |
| But at an emergency UN meeting, it showed no new proof | Uitzoomen naar New York, het gebouw komt omhoog, op proof een vraagteken |
| Russia, China and France say the strike breaks international law | De hele aarde, per genoemd land een kruis en een lijn naar Havana |

Test het met de hand over de ondertitel. Begrijp je het bericht dan nog, dan klopt het.

## Nooit stil

- Elk voorwerp blijft bewegen zolang het in beeld is. Vliegtuigen vliegen door, schepen deinen, auto's rijden door. Dat zit in de animaties zelf.
- Alleen als stilvallen het nieuws is, gebruik je `stilBij`.
- De camera duwt en draait na aankomst vanzelf door. Geef alleen een `zweef` als het rustiger moet.
- `src/ritme.ts` rekent het na vóór elke render. Er is bijna altijd een tweede beeld, hooguit 1,6 seconde zonder. Vertelt de kaart de zin zelf, zet dat dan met de reden in `alleenKaart`. Een visual die te kort staat om te lezen, wordt gemeld. Hooguit 3,2 seconden zonder iets nieuws. Er loopt altijd een animatie. Een aflevering die zakt, wordt niet gerenderd.

## Het tweede beeld

Boven de kaart verschijnt een visual, zoals een foto, citaat, getal of grafiek. Er zijn 36 vormen. Hoe je per zin kiest en welke gegevens nodig zijn, staat in `docs/visuals.md`. Hoe je daarbinnen de aandacht stuurt, staat in `docs/effects.md`.

- De kaart blijft altijd rondom zichtbaar. Er is nooit een vlak over de volle breedte of onderkant.
- Tel nooit een selectie op tot een grafiek. Drie landen noemen betekent niet dat er drie tegen zijn.
- Archiefbeeld krijgt `"label": "File"` met zo mogelijk het jaar in `uitleg`. Beeld dat alleen het onderwerp toont, krijgt `"Illustrative image"`.
- Een headline is letterlijk de gepubliceerde kop, alleen Engels of Nederlands.

Afleveringen tot en met 30 december 2026 gebruiken nog `vensters` en `kaartjes`. Die blijven werken.

## Vaste indeling

Dit is de indeling van `default`. Het thema `NOS` heeft een eigen indeling, zie `docs/themas.md`. De inhoud van het afleveringsbestand is voor beide gelijk.

| Hoogte | Wat |
| --- | --- |
| Bovenaan | Ondertitel, hooguit drie woorden tegelijk. Het volgende woord is grijs, woorden uit `accent` zijn oranje |
| Midden | De handeling op de kaart. De camera zet de plek vanzelf op 36 procent van de hoogte |
| Onder het midden | De visual, los boven de kaart |
| Onderaan | Leeg, daar staan de knoppen en tekst van de app |

Er staat geen kop boven een bericht. `kop` blijft wel verplicht voor de bronnenlijst en het overzicht. Namen van landen en plaatsen staan in `markeringen`, een stad met `"klein": true`.

## Begin en eind

- **Begin.** `opening` met een korte regel en één of twee grote woorden, zoals Attack on HAVANA. De handeling loopt dan al en de stem begint meteen. Met `"klok": true` loopt er een klok 24 uur terug.
- **Tussen berichten** vliegt de camera in ruim een seconde door, dwars over de aarde als dat zo uitkomt. De volgorde ligt vast en gaat vanzelf goed in elke aflevering met `visuals`.
  1. De laatste visual en alle effecten verdwijnen.
  2. De camera vertrekt en alle gekleurde landen, namen, pijlen en voorwerpen van het oude bericht doven. Op het laatste frame van dat bericht is de kaart leeg.
  3. Het land van het nieuwe bericht krijgt kleur en een naam.
  4. Een derde seconde na de start van het nieuwe bericht mag de eerste visual komen, nooit eerder.

  Er komt geen zwart of wit scherm tussen. Zo staat er nooit een foto bij een land waar ze niet bij hoort.
- **Eind.** De laatste zin is `Follow … for more`, met `volg` op `Follow`. De naam staat in `config/merk.json`. Zolang die leeg is, blijft het scherm neutraal.

## De tekst

- Engels, in de woorden die een 14-jarige met schoolengels begrijpt. Schrijf getallen uit zoals ze klinken.
- 185 tot 205 woorden voor de hele film. Het grootste bericht staat eerst en is het langst, tot 45 woorden. De andere krijgen er 25 tot 40.
- Eén tot drie korte zinnen per bericht. Begin met wie en een sterk werkwoord. Daarna het gevolg of de reactie, en tot slot wat nog niet vaststaat.
- Verbind berichten waar dat klopt, met And of The same group. Verzin geen verband.
- Is iets niet bewezen, dan zegt de zin wie het beweert. Investigators say, allegedly, as a suspect.

## De bibliotheek

Kijk eerst in `docs/map-effects.md`. Gaat het om cijfers, een route, een gebied dat verandert, een claim of een natuurverschijnsel, dan staat het effect daar, met bron en controle. De animaties hieronder zijn voor alles daarbuiten, zoals een aankomst, een gebouw of een aanval.

Kies eerst wat het nieuws vraagt en kijk dan of het er al is. Past niets echt, bouw dan iets nieuws en zet het hier in de tabel. Kijk ook welke animaties de laatste twee afleveringen gebruikten en wissel af.

| Het nieuws | Kies | In het bestand |
| --- | --- | --- |
| Leger, vloot of materieel komt aan | Formatie die van A naar B gaat | `eenheden` met `aankomst` |
| Patrouille, dreiging, zoektocht | Rondjes boven of om een plek | `eenheden` met `cirkel` |
| Verkeer, handel, vlucht, geldstroom | Doorlopende rij van A naar B | `eenheden` met `stroom` |
| Een aantal dat je moet voelen | Rijen die één voor één verschijnen | `eenheden` met `opstelling` |
| Protest, feest, publiek | Een clip of foto van de echte menigte, met op de kaart een puls op de plek | `vensters` met `zone` |
| Raket-, drone- of luchtaanval | Vluchtbaan met inslag op het woord, zo nodig met `onderschept` | `aanval` |
| Ontploffing of brand | Vuurbal, schokgolf en rook die blijft | `knal` |
| Telefoontje, besluit, steun, ronselen, ruzie | Lichtboog, die kan breken met `breekBij`. Met `recht` volgt hij de grond, voor een gevlogen route | `boog` |
| Gebied met gevaar, verbod, bereik of weer | Gekleurde cirkel met puls, radar, sneeuw of regen | `zone` |
| Orkaan of zware storm | Draaiende spiraal die zich verplaatst | `storm` |
| Meteoren | Vallende sterren uit één hoek | `meteoren` |
| Een land komt bij de EU of viert dat | Twaalf gouden sterren die zich om het land sluiten, of ruimte maken met `vanStraal` | `sterren` |
| Een fabriek, stad, stadion, regering, haven of datacentrum | Gebouw dat omhoogkomt, kan branden of donker worden | `bouwsel` |
| Een uitkomst in één of twee woorden | Stempel | `stempel` |
| Vraag, termijn, rechtszaak, stemming, verbod | Rond pictogram linksboven | `tekens` |
| Landen als partij | Vlag over het land. Alle landen kunnen | `vlag` |
| Landen die voor of tegen zijn | Kruis of vinkje op het genoemde woord | `oordeel` |
| Een plek die in de tijd is veranderd | Twee luchtfoto's van dezelfde plek, waarvan de nieuwe over de oude schuift. Zet datum en maker erbij met `voor`, `na` en `credit`, en `heel` aan zodat er nooit een halve datum staat | `luchtfoto` met `onthulBij` |
| Lokval, darts, front, treinen, een echt gebouw | De eerdere animaties | `val`, `dartbord`, `front`, `route`, `gebouwen` |

**Voorwerpen voor `eenheden`:** jet, vliegtuig, drone, helikopter, raket, schip, tanker, tank, vrachtwagen, auto, politieauto, trein, doos, munt, chip en bal.

- `maat` is een deel van de schermbreedte. Rond 0.13 is een hoofdrolspeler, 0.08 een groep.
- **Geen getekende poppetjes en geen losse huisjes.** De gebruiker vindt ze niet mooi en heeft ze uit de bibliotheek laten halen. Teken ze ook niet opnieuw. Mensen laat je zien met een echte foto of clip, een leger met materieel.
- Een nieuw voorwerp teken je in `src/kaart/vormen.ts`, een nieuwe handeling in `src/kaart/verhaal.ts`. Voeg de naam toe in `src/kaart/verhaalsoorten.ts` en de velden in `src/aflevering.ts`.
- Blijf buiten Nederland op minstens 120 kilometer breedte in Europa en 800 daarbuiten. Dichterbij wordt het satellietbeeld vaag. Moet het dichterbij, haal dan een actuele opname van die plek op met `scripts/geodata.py opname`. Tien meter is daar het kleinste detail, dus een eiland of stad werkt en een gebouw niet. Neem het vak ruimer dan het camerabeeld, anders zie je de rand.
- Zet namen, stempels en grote voorwerpen niet op dezelfde plek. Controleer dat met stilstaande beelden.

## Geluid

Een vlucht krijgt vanzelf een `woosh`, een nieuw beeld een `tik` en een getal een `puls`. Kies alleen zelf een accent als er iets ontbreekt. Een explosie, raket of sirene krijgt nooit een nagemaakt geluid.
