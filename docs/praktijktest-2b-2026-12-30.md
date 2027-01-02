# Praktijktest na fase 2B met The World in 60 Seconds

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

De eerste internationale weekaflevering, gemaakt door een nieuwe sessie die alleen deze repository kende. Dit bestand is een momentopname van 30 december 2026. De redactie, de bronnen en het regieverslag staan in `redactie/2026-12-30-wereldweek.md`, de ranglijst in `redactie/2026-12-30-wereldweek-ranglijst.md` en de stand van het systeem in `docs/roadmap.md`.

## Oordeel in het kort

- De nieuwskeuze is nu het sterkste onderdeel. Daarvoor was het juist het zwakste.
- De kaart draagt drie van de vijf berichten zelf. El Niño werkt het best, Jemen het minst.
- Het systeem maakt zelfstandig een film die klopt. Een film die ook verrast, vraagt nog veel kijken en bijstellen.
- Meer effecten leveren nu weinig op. Camera, plaatsing en overgangen leveren meer op.

## Wat de inventarisatie liet zien

| Bevinding | Soort | Wat er is gedaan |
| --- | --- | --- |
| Alles heette "Nederland in 60 seconden" met precies zes berichten. De internationale editie bestond nergens | B | `docs/editorial.md`, `selectie.bereik`, en vier of vijf berichten in het schema |
| De skill begon bij NOS-feeds en woog aantrekkingskracht en beeldkracht mee. De eerdere weekafleveringen van dezelfde dag misten daardoor alle vijf de onderwerpen van nu | C | Een ranglijst met vaste weging, vóór het zoeken naar beeld. Beeld telt niet mee |
| Er was geen controle van het nieuws vlak voor de render | B | Vaste stap in de skill en in `docs/editorial.md` |
| Er waren geen regels voor het naast elkaar zetten van cijfers | B | Acht controlepunten |
| Documentatie en code kwamen verder goed overeen. De aantallen visuals, effecten, composities en geografische effecten klopten | | Geen actie |
| `config/merk.json` is leeg, dus de naam op het volgscherm ontbrak | B | De naam kan nu per aflevering in `volg.naam` staan |

## Problemen tijdens de productie

A is een fout, B een gat in de instructies, C een verkeerde automatische keuze, D iets wat nog niet bestaat en E eenmalig.

| Soort | Probleem | Oplossing |
| --- | --- | --- |
| A | Bij 7 van de 20 zinnen waren de woordtijden geschat, omdat de stem korte woorden aan elkaar plakt. Beeld en ondertitel liepen daar uit de pas | `spraak.py` legt woorden en klanken nu naast elkaar. Alle 20 zinnen zijn gemeten. Met tests |
| A | `scipy` ontbrak in `requirements-kaart.txt`, dus water meten werkte niet | Toegevoegd met vaste versie |
| A | Bruin rivierwater werd niet als water herkend | `--meet rivier` in `geodata.py` |
| A | Een plek op de rand van twee satellietopnamen viel half weg | `opname` en `vlak` nemen meer opnamen van dezelfde dag |
| A | `beeld.py` liep vast op een bestand zonder beeldspoor | Duidelijke melding |
| B | Een luchtfoto van vóór een gebeurtenis kon zonder datum in beeld staan | `satelliet` mag één gedateerd beeld tonen en het overzicht waarschuwt bij een kale luchtfoto |
| B | Twee satellietbeelden die op hetzelfde woord wisselen, laten de gewone kaart ertussen flitsen. Dat viel pas op in opeenvolgende frames rond 17,1 seconden | Regel bij G16 en een waarschuwing vooraf, met test |
| B | "Tonight" en "today" kloppen maar één dag | Waarschuwing in het overzicht, met test |
| C | De kaart kleurt een land met een naam vanzelf rood. Bij Jemen en Congo gaf dat de verkeerde nadruk | Voor deze film met `uitlichten` gestuurd. Vraagt later een slimmere regel |
| C | De spreiding van `aanval` staat standaard op 2. Bij een doel aan de kust vielen explosies daardoor in zee | Voor deze film kleiner gezet. Een inslag hoort bij een nauwkeurig doel op één plek |
| D | Aanvallen op de kaart hebben geen label dat ze schematisch zijn. Een route heeft dat wel | Staat bij het advies |
| E | De naam The World in 60 Seconds paste niet op het volgscherm | Kleinste letter van 80 naar 60 |

## Beoordeling

### Nieuwskeuze

- **Zijn dit de grootste vijf?** De eerste vier wel. Elk van die vier heeft gevolgen voor een hele regio en veranderde deze week echt. Ebola is te verdedigen, maar geen zekerheid.
- **Wat viel af?** Gaza (7,05) en Sudan en Ethiopië (7,00), vlak achter ebola (7,25). Daarna Servië, Iran, Libanon en Hasina.
- **Waarom?** Bij Gaza was het nieuws een getal dat een grens passeerde, zonder andere verandering. Sudan en Ethiopië is groot, maar er waren weinig onafhankelijke bronnen. Ebola had maar 2 van de 321 koppen en won op menselijke impact. Dat is een keuze waar je het mee oneens mag zijn.
- **Speelde beeld mee?** Niet in de keuze. De ranglijst was vastgelegd voordat het zoeken naar beeld begon. Van Jemen was het beeld zwak en dat bericht is toch gebleven.
- **Representatief?** Voor conflict, klimaat en gezondheid wel. Economie, techniek, cultuur en sport ontbreken, en Azië ook. Dat paste bij deze week, maar let er bij een volgende op.
- **Zwakke plek in de methode.** De koppen zijn op één dag geteld, op 30 december. Nieuws van 24 en 25 december telt daardoor te licht.

### Redactie en verhaal

- **Onze beste tot nu toe?** Op inhoud en nieuwswaarde ja. In beeld is hij gelijkwaardig aan `2026-12-30-week-v3`, met minder verschillende vormen en meer rust.
- **De opening.** Sterk. Binnen een halve seconde zie je straaljagers, de kop en een nacht die wit wordt. De clip zelf is donker en vraagt het bijschrift.
- **Begrijpelijk voor jongeren?** Grotendeels. Wie de Houthi's zijn en waarom Saudi-Arabië hen bombardeert, blijft onuitgelegd (42,7 tot 55,7).
- **Juist en genuanceerd?** Beweringen hebben een afzender. De waterstand in Asunción komt uit de tweede hand.
- **Verdeling van de tijd.** Jemen had vier seconden meer nodig voor één zin uitleg. Bij El Niño kon de zin over de verdubbeling korter, want de kaart laat het zien.

### Beeld

- **Werkt het best.** El Niño, 13,6 tot 28. Oud record, nieuw record, groeiend water, een bank in de rivier, en dan de hele oceaan. Elk beeld voegt iets toe.
- **Werkt ook goed.** De lijn tussen Washington en Havana die op "cut" breekt (rond 8,4) en de lege lucht na de raketten (41).
- **Werkt het minst.** Jemen. Eerst ligt het beeld van Sanaa naast een kaart die over Mocha gaat. Daarna komen in zes seconden twee doelen, vier havens en een vaarroute.
- **Te veel.** Rond 53 staan er vier namen, vier cirkels, tankers en een legenda.
- **Te weinig.** Tussen 25 en 27 draait de bol bijna niet en gebeurt er alleen bij de namen iets.
- **Herhaling.** Drie berichten op rij hebben een foto onder de kaart. 7 van de 11 plekken zijn compositie laag. De film leest daardoor als kaart boven en foto onder.
- **Effectief.** De twee waterstanden (15,8), het deel van het geheel bij ebola (60,5) en het citaat met de stift (12).
- **Geografische effecten die iets toevoegen.** G13 en G16 bij de rivier, G02 bij ebola en G12 bij de ruil. G08 bij Jemen is nuttig, maar te klein.
- **Waar de kaart het alleen kon.** De foto in Oekraïne staat acht seconden. Na 34 had de kaart het verhaal alleen kunnen dragen.
- **Te veel ruimte.** De stapel bij ebola (59,9 tot 63,4) neemt bijna de halve hoogte in.
- **Te weinig benut.** Compositie zijkant en detail, uitgeknipte personen en stilgezette clips.

### Automatisering

- **Stond alle kennis in de repository?** Over techniek en vorm wel. Over de nieuwskeuze niet, dat is nu aangevuld.
- **Lastige beslissingen.** De plekken 5 tot en met 7, hoeveel uitleg Jemen nodig had, en of een bewering een label of een andere zin vraagt.
- **Nog te veel handwerk.** De camera. Alle 21 camerastanden zijn met de hand gekozen en veel ervan zijn na het bekijken van stilstaande beelden nog eens bijgesteld. Daarna het zoeken en uitsnijden van beeld.
- **Minst betrouwbaar.** Toegang tot nieuwssites en beeldmateriaal. Reuters, AP en France 24 waren dicht.
- **Volwassen.** Stem, ondertitel, woordtijden, leestijd, thema, render en filmcontrole.
- **Lukt dit nog eens?** De feiten, de vorm en de techniek wel. Of het beeld ook sterk is, hangt af van hoe goed Claude de tussenbeelden bekijkt.
- **Wat moet eerst?** Een camera die zelf een goede uitsnede voorstelt, en een automatische controle op flitsen en drukte tussen frames.

## Kwaliteitsrapport

| Controle | Resultaat |
| --- | --- |
| `npm test` | 90 tests, alle geslaagd. 78 bestonden al, 12 zijn nieuw |
| `npx tsc --noEmit` | Geen fouten |
| `controle.py` | Alles klopt. 69,9 seconden, 1080 bij 1920, 30 beelden per seconde, geen oversturing, ondertitel gelijk aan de stem |
| `beweging.py` | Geen passage waarin alleen de ondertitel beweegt |
| `geluid.py --controle` | Elk woord blijft minstens 9 dB boven de geluiden |
| `overzicht.ts` | Geen fouten in ritme, kaart of compositie. Wel hints, zoals vier berichten die hun antwoord laat geven |
| Vergelijking met main | 80 van de 80 beelden pixelgelijk. Acht combinaties, vier in `default` en vier in `NOS`, uit alle zes vastgelegde afleveringen met tien beelden per combinatie |
| Woordtijden van zes eerdere afleveringen | Gelijk |
| Render | 234 seconden op vier kernen, voor 2.098 beelden |

**Bekeken.** De hele film op elke halve seconde, tien reeksen van opeenvolgende beelden rond alle wissels van bericht en compositie, en zes momenten op 360 bij 640. **Alleen gemeten.** Stem, tempo, geluid en uitspraak. Niemand heeft nog geluisterd. Let bij het luisteren op Houthis, Paraguay, Niño en Ebola. Moeilijke namen als Asunción, Guterres en Ituri staan alleen in beeld.

Wat het bekijken van de eerste volledige render nog opleverde, en wat daarna is hersteld:

- Bij 2 seconden een half lege zee tussen clip en foto. De foto komt nu eerder.
- Bij 17,1 seconden flitste de satellietfoto weg.
- De opname van de rivier van 13 november stond er zonder datum terwijl de stem het record van nu noemt.
- Explosies bij Mocha en Jazan vielen in zee.
- Een zin over 400 raketten had geen afzender. Een eerste label, "About 400", stond vlak onder "15 killed" en kon als 400 doden gelezen worden. Het is nu "~400 fired, Ukraine says".
- Het cijfer van North Kivu ging schuil achter de foto. Rond 60 seconden is dat nog een paar tienden zo, terwijl de camera schuift.
- Het groene stempel bleef staan tot over het volgscherm.

**Bekende beperkingen.** Alle zes beelden wachten op toestemming, dus dit is een conceptversie. De ondertitel "man was a prisoner of war" staat los van "This". Twee zinnen kloppen alleen op 30 december. De koppen zijn op één dag geteld.

## Wat er blijvend is veranderd

| Onderdeel | Wat er voortaan geldt |
| --- | --- |
| `docs/editorial.md` | Wie we zijn, hoe het grootste nieuws gekozen wordt, feitencontrole, storyboard en de laatste controle |
| `CLAUDE.md`, `README.md` en de skill | Internationaal betekent het grootste wereldnieuws. Eigen onderwerpen, een land, regio of thema gaan voor |
| Ranglijst | Een internationale weekaflevering rendert niet zonder longlist die bij de berichten past |
| `scripts/overzicht.ts` | Meldt een ontbrekende ranglijst, een luchtfoto zonder datum, satellietbeelden die kunnen flitsen en zinnen die maar één dag kloppen |
| `scripts/spraak.py` | Meet woordtijden ook als de stem woorden aan elkaar plakt. Vastgelegde stemmen blijven gelijk |
| `scripts/geodata.py` | Bruin water en plekken op de rand van twee opnamen |
| Tests | 12 nieuwe, voor nieuwskeuze, woordtijden, de twee waarschuwingen en de teststatus. Die laatste vergelijkt per geografisch effect elke genoemde aflevering met het echte bestand |

## Advies voor fase 2C

Meer losse effecten bouwen is niet de grootste winst. Er zijn nu 94 onderdelen en deze film gebruikte er 20. Geen enkel moment liep vast omdat er een effect ontbrak. Het liep vast op de vraag waar de camera moet staan, wat er tegelijk in beeld mag en hoe het ene beeld in het andere overgaat.

### Mijn volgorde

1. **De camera kiest zelf een goede uitsnede.** Geef plekken en vrije ruimte op, en het systeem rekent stand, hoogte en duur uit.
2. **Beeld dat aan een plek vastzit.** Een foto of clip komt uit de plek op de kaart en gaat er weer in terug.
3. **Een camera die een voorwerp of route volgt.**
4. **Een verbinding tussen kaart en visual.** Een lijn of dezelfde kleur op hetzelfde woord.
5. **Controle op opeenvolgende frames.** Flitsen, sprongen en te veel namen tegelijk vindt nu alleen een mens.

De rest kan wachten tot een aflevering erom vraagt.

### Per mogelijkheid

| Mogelijkheid | Probleem | Moment in deze film | Hoe vaak bruikbaar | Bestaat al deels | Verbetering | Werk | Prioriteit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Foto aan een plek | Je weet niet waar een foto bij hoort | 43,8, Sanaa naast een kaart van Mocha | Bijna elk bericht | `kaartruimte.ts` kent de plek per frame | Groot | Middel | 1 |
| Video aan een plek | Idem voor clips | 0,2, de inslag in Havana | 1 of 2 per film | Gelijk aan foto | Groot | Klein na foto's | 1 |
| Beeld dat uit een plek komt | Vensters verschijnen uit het niets | 19,8, de roeiboot uit Asunción | 2 of 3 per film | Verplaatsen tussen composities | Groot | Middel | 1 |
| Camera volgt een voorwerp | De straaljagers vliegen een stilstaand beeld uit | 0,3 en 43,5 | 1 of 2 per film | Camerastanden op woorden | Groot | Middel | 2 |
| Camera volgt een route | De tankers zijn te klein om te volgen | 52,4 tot 55,7 | 1 per film | De route heeft al een plek per frame | Middel | Middel | 2 |
| Kaartvorm wordt grafiek | Cirkels en balk staan los van elkaar | 59,9, ebola | 1 per twee films | Beide lezen uit `gegevens` | Middel | Groot | 3 |
| Grafiek wordt kaart | Idem omgekeerd | Geen goed moment in deze film | Zelden | Idem | Klein | Groot | 4 |
| Illustratie wordt beeld | De raket op de kaart en de echte inslag staan los | 1,2, Havana | 1 per twee films | Los na elkaar | Middel, met risico dat tekening en bewijs door elkaar lopen | Groot | 4 |
| Van wereld naar satelliet naar straat | De stap van satelliet naar foto is een knip | 2,2 tot 3 en 19,8 | 1 per film | De duik naar satelliet bestaat | Groot | Klein na beeld aan een plek | 2 |
| Lijnen tussen plek en visual | Het oog moet zelf het verband leggen | 14,2, de waterstand hoort bij Asunción | 2 of 3 per film | E02 wijst binnen een beeld | Middel | Klein | 2 |
| Kaart en grafiek op hetzelfde woord | Bij "Half" verandert alleen de kaart met cijfers | 59,9 | 1 per film | E22 kan dit al in grafieken | Middel | Klein | 3 |
| Slimmere camera en nadruk | 21 camerastanden met de hand, verkeerde landen rood | De hele film | Elke film | Controle achteraf, geen voorstel vooraf | Groot | Groot | 1 |

Eigen voorstellen erbij:

| Voorstel | Waarom | Moment | Werk | Prioriteit |
| --- | --- | --- | --- | --- |
| Eén schakelaar "Schematic" bij aanvallen | Raketten op de kaart zijn getekend en niet geregistreerd. Bij een route staat dat erbij, bij een aanval niet | 36,6 en 49,1 | Klein | 1 |
| Koppen per dag bijhouden | De prominentie is nu één momentopname | Nieuwskeuze | Klein | 2 |
| Een maximum aan namen per beeld | Rond 53 is het te vol en geen controle zegt dat | 53 | Klein | 2 |
