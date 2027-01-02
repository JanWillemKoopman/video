# Het verhaaltemplate

De vorm van elke nieuwe aflevering, `"werkwijze": 3`. Wat je kiest en wat eerlijk is, staat in `docs/regie.md`. Het werkende voorbeeld is `afleveringen/2027-01-01-wereldweek-mvp6-3.json`. Losse goede scènes staan in `docs/voorbeelden.md`.

## Waar het vandaan komt

De gebruiker koos vier reels van DeSanta News als voorbeeld voor tempo en vertelwijze. Ze zijn beeld voor beeld bekeken en gemeten. Neem de manier van vertellen over, niet hun huisstijl, teksten of beelden.

| Gemeten | Voorbeelden | Dit template |
| --- | --- | --- |
| Duur en berichten | 98 tot 129 seconden, 8 tot 13 berichten | 6 berichten in hooguit 75 seconden. De weekaflevering volgt `docs/format.md` |
| Spreektempo met pauzes | 161 tot 170 woorden per minuut | Rond de 165 |
| Kaart staat stil | 3 tot 8 procent van de tijd, nooit langer dan 1,6 seconde | In de proef onder 1 procent, nooit langer dan 0,8 seconde |
| Wisseling van het tweede beeld | Om de 2 tot 4 seconden | Om de 2 tot 4 seconden |
| Geluidsniveau | −14 LUFS, geen doorlopende muziek | Rond de −15 LUFS. Alleen in intro en outro van de weekaflevering klinkt muziek, zie `docs/audio-branding.md` |

## Zo vertel je met de kaart

**De kaart speelt de zin na.** Elke zin heeft een werkwoord en dat werkwoord gebeurt op de kaart, op het woord zelf.

1. **Verdeel het bericht in stappen.** Meestal drie: wat gebeurde er, wat volgde erop, en wat betekent of wat is nog onzeker.
2. **Zet per stap een werkwoord om in een handeling.** Bombarderen wordt een raket die inslaat. Oppakken wordt politie die de plek omsingelt. Ronselen wordt een lijn vanaf een telefoon.
3. **Laat het gevolg staan zolang het verhaal erop doorbouwt.** Rook blijft hangen, een weg blijft dicht. Gaat de zin over iets anders, haal het dan weg met `tot`.
4. **Eén hoofdhandeling per stap**, met hooguit twee dingen die haar helpen begrijpen, zoals de plek en een lijn. Zie Eén ding tegelijk in `docs/visual-direction.md`.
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
- De camera duwt na aankomst vanzelf licht door. De automatische camera regelt dat zelf, zie `docs/camera.md`. Bij een stand met de hand maakt een kleine `zweef` het rustiger.
- `src/ritme.ts` rekent het na vóór elke render. Er is bijna altijd een tweede beeld, hooguit 1,6 seconde zonder. Vertelt de kaart de zin zelf, zet dat dan met de reden in `alleenKaart`. Een visual die te kort staat om te lezen, wordt gemeld. Hooguit 3,2 seconden zonder iets nieuws. Er loopt altijd een animatie op de kaart of een echte clip, behalve in een gekozen rustpunt. Een clip mag hooguit 5 seconden doorlopen zonder snede of iets nieuws op de kaart, met `mens` 6,5. Tot 31 december 2026 telde een clip niet mee, omdat er toen bijna geen video in de films zat. Een foto telt nog steeds niet.
- **Een rustpunt** geeft een sterk beeld of een belangrijke uitspraak even de tijd om te landen. Zet het in `rustpunten` met `bij`, `tot` en de reden. Er moet een visual staan, het duurt hooguit drie seconden en een bericht heeft er hooguit twee. Een aflevering die zakt, wordt niet gerenderd.

## Het tweede beeld

Boven de kaart verschijnt een visual, het liefst echte video en anders een foto, citaat, getal of grafiek. Er zijn 37 vormen. Hoe je per zin kiest en welke gegevens nodig zijn, staat in `docs/visuals.md`. Hoe je daarbinnen de aandacht stuurt, staat in `docs/effects.md`.

- De kaart blijft altijd rondom zichtbaar. Er is nooit een vlak over de volle breedte of onderkant.
- Tel nooit een selectie op tot een grafiek. Drie landen noemen betekent niet dat er drie tegen zijn.
- Archiefbeeld krijgt `"label": "File"` met zo mogelijk het jaar in `uitleg`. Beeld dat alleen het onderwerp toont, krijgt `"Illustrative image"`.
- Een headline is letterlijk de gepubliceerde kop, alleen Engels of Nederlands.

Afleveringen tot en met 30 december 2026 gebruiken nog `vensters` en `kaartjes`. Die blijven werken.

## Vaste indeling

| Hoogte | Wat |
| --- | --- |
| Bovenaan | De kop tijdens een wissel, en daarna de strook met datum en bron van een geografisch effect. Nooit allebei |
| Midden | De handeling op de kaart. De automatische camera zet de plek in de vrije ruimte naast de visuals. Zonder die camera staat de plek op 36 procent van de hoogte |
| Onder het midden | De visual, los boven de kaart, met de ondertitel eronder. Woorden uit `accent` zijn rood |
| Onderaan | Leeg, daar staan de knoppen en tekst van de app |

`kop` bij een bericht staat in de bronnenlijst en het overzicht. In beeld staat `wissel.kop`, die korter is. Namen van landen en plaatsen staan in `markeringen`, een stad met `"klein": true`.

## Begin, wissel en eind

Een kijker moet voelen dat dit een aflevering van de serie is, dat een verhaal af is en dat er een nieuw begint. Daarom zijn deze drie altijd hetzelfde. Ze horen bij elkaar en het schema weigert er één zonder de andere twee.

| Deel | Wat je ziet en hoort | Duur | In het bestand |
| --- | --- | --- | --- |
| Intro | **Bij de weekaflevering vanaf formaat 3 de draaiende wereldbol met de serietitel, zie De opening in `docs/visual-direction.md`.** Formaat 2 had de directe opening. Anders: de serietitel in twee regels staat achter de horizon van een draaiende bol. De stem zegt de serienaam. Dan duikt de camera naar het eerste bericht en schuift de aarde voor de titel | Weekaflevering: de tijden staan onder De opening in `docs/visual-direction.md` | `intro` |
| Wissel | De stem maakt de zin af en het beeld blijft staan. Dan doven alle namen en beelden en vliegt de camera naar de nieuwe plek, vanaf formaat 3 met een `soort` die bij de afstand past. Een balk toont het hoeveelste verhaal het is, met de plek in rood en een korte kop. Pas daarna begint de stem | Weekaflevering een halve seconde rust en 1,2 tot 2,1 seconden vlucht, vanzelf uit de soort en de afstand | `wissel` bij elk bericht |
| Outro | De laatste gedachte is af. De bol komt terug in de stand van de intro en de serietitel komt erachter omhoog. De stem sluit af, en op Follow komt de volgknop met de regel over de bronnen | Weekaflevering 3 tot 5 seconden, tot ORBIT is uitgeklonken | `outro` en `volg` |

- **De getallen van de weekaflevering** staan in `config/format.json`. De camera komt daar altijd aan als de stem begint, wat je ook als `duur` bij de eerste stand invult. Een andere aflevering gebruikt `aanloop` 2, `uitloop` 1.3 en een vlucht van 1,5 seconde of meer.
- **Verdeel de duur naar het verhaal.** Vul `vlucht` zelf in als de omschakeling groter is, zoals van de Stille Oceaan naar een man in Oekraïne. Kies `rust` langer na een zwaar beeld. Onder 1,5 seconde is de kop niet te lezen.
- **`wissel.kop`** heeft twee tot vijf woorden en vertelt het nieuws. Hij blijft ruim een seconde staan nadat de stem begint. Kijk of hij niet midden in een woordgroep afbreekt.
- **De eerste woorden** wijzen iets aan wat al in beeld staat. Zegt de stem This man, dan staat zijn foto er op dat moment.
- **De laatste zin** sluit eerst af en vraagt dan pas om te volgen. In de weekaflevering ligt hij vast. Alleen Follow is geen einde.
- De volgorde van doven en opkomen gaat vanzelf goed. Er komt geen zwart of wit scherm tussen en er staat nooit een foto bij een land waar ze niet bij hoort.

Afleveringen tot en met `2026-12-30-wereldweek` hebben `opening`, een snellere wissel van ruim een seconde en het losse volgscherm. Die blijven werken. De intro en outro bouwen voort op de eerste aflevering van 29 december, waar de titel ook achter de horizon stond. Het verslag staat in `docs/praktijktest-montage-2026-12-30.md`.

## De tekst

- Engels, in de woorden die een 14-jarige met schoolengels begrijpt. Schrijf grote getallen in cijfers en zet in `uitspraak` van die zin hoe ze klinken, zoals `"350": "three hundred fifty"`. Getallen vanaf tien zet de ondertitel zelf in cijfers, en getallen, namen, datums en ontkenningen houdt hij bij elkaar, zie Ondertitel in `docs/regie.md`.
- Schrijf voor iemand die het nieuws niet volgde. Elk bericht zegt wat er gebeurde, wie het zijn en waarom het ertoe doet, met één gedachte om te onthouden. Noem je een groep zoals de Houthi's, zeg dan in dezelfde of de volgende zin wie dat zijn
- De vier berichten van de weekaflevering krijgen samen ongeveer 150 tot 180 woorden van de nieuwslezer, 35 tot 55 per stuk, met uitspraken van betrokkenen er los bij. Films met 152 tot 178 woorden duurden 85 tot 90 seconden, die met 213 en 217 duurden 100 en 104. Het aantal per bericht volgt uit het tijdsbudget, zie Duur in `docs/format.md`. De landen en partijen horen daarbij, zie Te volgen zonder beeld in `docs/editorial.md`.
- Vier tot zes korte zinnen per bericht. Begin met wie en een sterk werkwoord. Daarna het gevolg of de reactie, en tot slot wat nog niet vaststaat.
- Verbind berichten waar dat klopt, met And of The same group. Verzin geen verband.
- Is iets niet bewezen, dan zegt de zin wie het beweert. Investigators say, allegedly, as a suspect.

## De bibliotheek

Kijk eerst in `docs/map-effects.md`. Gaat het om cijfers, een route, een gebied dat verandert, een claim of een natuurverschijnsel, dan staat het effect daar, met bron en controle. De animaties hieronder zijn voor alles daarbuiten, zoals een aankomst, een gebouw of een aanval.

Kies eerst wat het nieuws vraagt en kijk dan of het er al is. Past niets echt, kies dan bij een productie de dichtstbijzijnde vorm en schrijf het op als verbeterpunt. Iets nieuws bouwen is ontwikkelwerk, zie `docs/ontwikkeling.md`. Kijk ook welke animaties de laatste twee afleveringen gebruikten en wissel af.

| Het nieuws | Kies | In het bestand |
| --- | --- | --- |
| Leger, vloot of materieel komt aan | Formatie die van A naar B gaat | `eenheden` met `aankomst` |
| Patrouille, dreiging, zoektocht | Rondjes boven of om een plek | `eenheden` met `cirkel` |
| Verkeer, handel, vlucht, geldstroom | Doorlopende rij van A naar B | `eenheden` met `stroom` |
| Een aantal dat je moet voelen | Rijen die één voor één verschijnen | `eenheden` met `opstelling` |
| Protest, feest, publiek | Een clip of foto van de echte menigte, met op de kaart de plek | visual `video` of `foto` |
| Raket-, drone- of luchtaanval | Vluchtbaan met inslag op het woord, zo nodig met `onderschept` | `aanval` |
| Ontploffing of brand | Vuurbal, schokgolf en rook die blijft | `knal` |
| Telefoontje, besluit, steun, ronselen, ruzie | Lichtboog, die kan breken met `breekBij`. Met `recht` volgt hij de grond, voor een gevlogen route | `boog` |
| Gebied met gevaar, verbod, bereik of weer | Gekleurde cirkel met puls, radar, sneeuw of regen | `zone` |
| Orkaan of zware storm | Draaiende spiraal die zich verplaatst | `storm` |
| Meteoren | Vallende sterren uit één hoek | `meteoren` |
| Een land komt bij de EU of viert dat | Twaalf gouden sterren die zich om het land sluiten, of ruimte maken met `vanStraal` | `sterren` |
| Een fabriek, stad, stadion, regering, haven of datacentrum | Gebouw dat omhoogkomt, kan branden of donker worden | `bouwsel` |
| Een uitkomst in één of twee woorden | Stempel | `stempel` |
| Wat één partij zegt | Uitspraakkaart naast de kaart, geen stempel | visual `uitspraak`, zie `docs/visuals.md` |
| Een plek die maar ongeveer bekend is | Stille stippelrand, zonder puls | `zone` met `vulling` op `ongeveer` |
| Vraag, termijn, rechtszaak, stemming, verbod | Rond pictogram linksboven | `tekens` |
| Landen als partij | Vlag over het land. Alle landen kunnen | `vlag` |
| Landen die voor of tegen zijn | Kruis of vinkje op het genoemde woord | `oordeel` |
| Een plek die in de tijd is veranderd | Twee luchtfoto's van dezelfde plek, waarvan de nieuwe over de oude schuift. Zet datum en maker erbij met `voor`, `na` en `credit`, en `heel` aan zodat er nooit een halve datum staat | `luchtfoto` met `onthulBij` |
| Lokval, darts, front, treinen, een echt gebouw | De eerdere animaties | `val`, `dartbord`, `front`, `route`, `gebouwen` |

**Voorwerpen en gebouwen** staan met hun gebruik en beperkingen in `docs/kaartobjecten.md`.

- Laat `maat` weg, dan kiest het format de maat, zie Maat en stand in `docs/kaartobjecten.md`.
- **Geen getekende poppetjes en geen losse huisjes.** De gebruiker vindt ze niet mooi en heeft ze uit de bibliotheek laten halen. Teken ze ook niet opnieuw. Mensen laat je zien met een echte foto of clip, een leger met materieel.
- Een nieuw voorwerp teken je in `src/kaart/vormen.ts`, een nieuwe handeling in `src/kaart/verhaal.ts`. Voeg de naam toe in `src/kaart/verhaalsoorten.ts` en de velden in `src/aflevering.ts`.
- De automatische camera bewaakt de kleinste afstand zelf, zie `docs/camera.md`. Voor een stand met de hand geldt het volgende. Blijf buiten Nederland op minstens 120 kilometer breedte in Europa en 800 daarbuiten. Dichterbij wordt het satellietbeeld vaag. Moet het dichterbij, haal dan een actuele opname van die plek op met `scripts/geodata.py opname`. Tien meter is daar het kleinste detail, dus een eiland of stad werkt en een gebouw niet. Neem het vak ruimer dan het camerabeeld, anders zie je de rand.
- Zet namen, stempels en grote voorwerpen niet op dezelfde plek. Controleer dat met stilstaande beelden.

## Geluid

Een vlucht krijgt vanzelf een `woosh`, een nieuw beeld een `tik` en een getal een `puls`. Kies alleen zelf een accent als er iets ontbreekt. Een explosie, raket of sirene krijgt nooit een nagemaakt geluid. In de weekaflevering klinken tijdens ORBIT geen accenten, zie `docs/audio-branding.md`.
