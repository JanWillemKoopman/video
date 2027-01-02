# Redactie van de internationale weekaflevering

Hoe het nieuws gekozen, gecontroleerd en verteld wordt in **The World This Week**. Naam, duur, opbouw en oplevering staan in `docs/format.md`. De smaak en de keuze van beeld staan in `docs/regie.md`, het vertellen met de kaart in `docs/verhaal.md` en de volgorde van het werk in de skill `nieuwe-aflevering`.

## Het kanaal

Wie de afgelopen zeven dagen geen nieuws zag, weet na anderhalve minuut wat er in de wereld is gebeurd. Serieus en controleerbaar in de inhoud, snel en beeldend in de vorm. De kijker is 14 tot en met 20 jaar.

| | Internationale weekaflevering |
| --- | --- |
| Periode | Vandaag en de zes dagen ervoor, in de tijd van Amsterdam |
| Berichten | Vier, de hoogste van de ranglijst |
| Naam | `<datum>-wereldweek` |
| In het bestand | `node scripts/nieuw.ts` maakt het aan, met `selectie.bereik` op `wereld` en de versie van het format in `formaat` |

**Een week die al voorbij is.** Vraagt de gebruiker om een eerdere week, werk dan alsof het de laatste avond van die week is.

- Gebruik alleen wat toen bekend was. Kijk bij elke bron naar de publicatiedatum en bij een bijgewerkt artikel naar de versie van toen. Kan dat niet, neem dan een andere bron.
- Weeg de berichten met de kennis van toen. Wat later groot bleek, telt niet mee.
- `peildatum` is de laatste dag van de week en `bronnenGeraadpleegd` het echte moment waarop je zocht. De laatste nieuwscontrole gaat dan over fouten en rectificaties binnen die week. Een latere rectificatie van een feit meld je in de redactie en in de oplevering.
- Beeld van na de week gebruik je niet.

**Wat de gebruiker zelf opgeeft, gaat voor.** Bij eigen artikelen staan die onderwerpen vast en vult deze ranglijst de rest aan. Vraagt de gebruiker om een land, regio, thema of ander soort overzicht, dan geldt dat bereik en laat je `bereik` weg.

## Eerst het nieuws, dan het beeld

De nieuwswaarde bepaalt wat we vertellen. Het beeld bepaalt hoe. Kies nooit een klein bericht omdat er spectaculair beeld van is, omdat er een mooie kaart bij past of omdat een vorm nog niet is gebruikt. Belangrijk nieuws dat lastig in beeld te brengen is, vraagt om een betere vorm en niet om ander nieuws.

1. **Verzamel breed.** Lees de voorpagina's en feeds van minstens zes redacties in verschillende werelddelen, en daarnaast UN News en de officiële bronnen. Feeds tonen vooral de laatste twee dagen. Zoek daarom ook elke eerdere dag van de week apart op.
   Voorpagina's leiden vanzelf naar oorlog en politiek. Zoek daarom ook apart naar economie en koopkracht, technologie en AI, wetenschap en ruimtevaart, klimaat, natuur en weer, gezondheid, misdaad, onderwijs en sociale media, sport, cultuur, en opvallend of goed nieuws. Zet van elk soort dat iets groots opleverde minstens één kandidaat op de longlist.
2. **Voeg samen.** Alle artikelen over dezelfde gebeurtenis zijn één kandidaat.
3. **Maak een longlist** van 15 tot 20 kandidaten in `redactie/<naam>-longlist.json`. De velden staan in `src/ranglijst.ts`. Kijk daarna welk werelddeel ontbreekt en zoek daar gericht verder.
4. **Geef cijfers** van 1 tot en met 10 op de zes onderdelen hieronder. Het zijn inschattingen die de keuze navolgbaar maken.
5. **Leg de keuze vast** met `node scripts/ranglijst.ts <naam>`. Pas daarna begint het zoeken naar beeld. Sla je een hogere plek over, schrijf dan waarom in `afwijking`.

| Onderdeel | Weegt | De vraag |
| --- | --- | --- |
| Geopolitiek | 25% | Verschuift er iets tussen landen? |
| Impact | 20% | Hoeveel mensen raakt het, en hoe hard? |
| Prominentie | 20% | Hoe groot en hoe lang brachten verschillende redacties het? Tel koppen en noem de telling |
| Gevolgen | 15% | Wat verandert er politiek, economisch of historisch? |
| Nieuw | 10% | Hoe groot is de verandering van deze week? |
| Publiek | 10% | Is het voor kijkers in veel landen van belang? |

- Er is geen verplichte verdeling over landen of onderwerpen. Drie oorlogen kan, twee keer dezelfde ontwikkeling niet.
- **Prominentie is gemeten of ingeschat, en dat schrijf je erbij.** Tel je koppen, noem dan welke redacties en op welk moment, zoals `bij 4 van de 7 gelezen voorpagina's op 1 januari`. Het is nooit een meting van alle media. De andere vijf cijfers zijn altijd een inschatting.
- Een lopende oorlog of crisis doet mee als er deze week iets is veranderd. Vertel dan die verandering.
- Prominentie alleen is niet genoeg. Een grote ramp met weinig koppen kan door de impact toch hoog eindigen. Zeg dat er dan bij.
- Een onderwerp uit een eerdere aflevering mag terugkomen als de ontwikkeling groot genoeg is. Zie Controle op herhaling.
- De render stopt, en het overzicht meldt het eerder, als de ranglijst ontbreekt, als de keuze niet klopt met de berichten of als een bericht maar één onafhankelijke bron heeft.

## De samenstelling

Kijk na de ranglijst en vóór de definitieve keuze naar de vier als geheel. De gebruiker wil geen wekelijks oorlogsoverzicht, en ook geen klein nieuws om af te wisselen. Beantwoord in `redactie/<naam>.md` onder `## De samenstelling`, elk in één regel:

1. Staan de vier belangrijkste ontwikkelingen van de week erin?
2. Welke werelddelen komen aan bod, en welk ontbreekt?
3. Welke soorten onderwerp zijn het?
4. Gaan er twee over hetzelfde conflict? Kunnen ze één bericht worden?
5. Welk groot nieuws buiten oorlog en politiek viel af, en waarom?
6. Waarom raakt dit iemand van 14 tot en met 20 jaar?
7. Liggen de vierde en vijfde plek dicht bij elkaar, zeg binnen een halve punt? Dan mag de kandidaat voorgaan die de film gevarieerder maakt. Zet de reden in `afwijking`.
8. Kun je deze vier aan een andere redactie uitleggen?

Vier conflicten mag als dat de week was. Beeld en kaart tellen ook hier niet mee. De longlist en deze antwoorden horen bij de oplevering.

## Controle op herhaling

De vorige aflevering is de laatste die over een eerdere week gaat. Meer versies van dezelfde week tellen als één. Overlapt de week met een eerdere aflevering, dan gaat ze gewoon door en zegt `terug` wat er nieuw is.

Leg bij elk gekozen bericht in de longlist vast of het in de vorige aflevering stond. Stond het er niet in, dan is `terug` gelijk aan `null`. Stond het er wel in, vul dan vier dingen in.

- `vorige` is de naam van die aflevering.
- `toen` is wat de kijker daar al hoorde.
- `nu` is wat er sindsdien echt veranderde en wat hij nu leert. Kun je dat niet in één zin zeggen, dan hoort het bericht er niet in.
- `alternatief` is het onderwerp dat in de buurt kwam, met waarom dit toch voorgaat.

Een oorlog mag weken achter elkaar terugkomen als het nieuws dat vraagt. Kies nooit een kleiner onderwerp om af te wisselen. Vanaf versie 3 van het format stopt `scripts/ranglijst.ts` als `terug` ontbreekt.

## Controle van feiten

- Tien sites met hetzelfde persbericht zijn één bevestiging. Zet het persbureau in `herkomst`.
- Heb je de oorspronkelijke bron niet zelf gelezen, schrijf dat dan bij die bron in `opmerking`. Schrijf in beeld via wie het cijfer komt.
- Beweringen van een strijdende partij krijgen altijd een afzender, in de stem en op de kaart. Noem in de redactie ook wat de andere partij zegt.
- Absolute woorden zoals `ever`, `first` en `biggest` krijgen erbij waarover ze gaan. `The strongest on record` klopt als de metingen in 1950 begonnen, `ever` niet. Een deel van een grotere ruil of reeks heet ook `part of`.
- Een samenhang is geen bewezen oorzaak. Zonder onderzoek naar deze gebeurtenis zegt de stem `linked to` en niet `caused by`.
- Een eigen berekening of meting staat in beeld afgerond, met `about` of `over`, en klopt ook als een andere bron iets anders rekent.
- Spreken bronnen elkaar tegen, zoek dan welke het dichtst bij de meting staat. Een krant kan een verwachting als stand van nu opschrijven.

**Bij elk cijfer.** Leg plaats, periode en eenheid naast de bron, woord voor woord. In MVP 5.2 stond het dodental van heel Oekraïne bij de stad Kyiv. Noem alle drie in `kernclaim`.

**Bij twee partijen die elkaar tegenspreken.** Kijk of ze op dezelfde gebeurtenis en dezelfde periode reageren, en schrijf van beide de datum in de redactie. Een ontkenning van vóór de gebeurtenis is nooit een antwoord erop. In MVP 5.3 volgt op "Iran says some ships hit sea mines" de zin "The US disputes that", maar Washington ontkende op 13 december, dus vóór deze aanvallen. Zoek dan een reactie op de gebeurtenis zelf. Is die er niet, zeg dan wanneer de ontkenning kwam of laat haar weg.

**Voordat je twee gegevens naast elkaar zet**, in stem, grafiek of kaart, controleer je deze acht punten.

1. Gaat het over hetzelfde gebied?
2. Over dezelfde periode, en is het een totaal of een aantal per jaar?
3. In dezelfde eenheid?
4. Over dezelfde groep, zoals bevestigde of vermoedelijke gevallen?
5. Met dezelfde noemer?
6. Is het gemeten, geschat, geclaimd of voorspeld?
7. Vormen de delen samen het totaal, en is een verschil door afronding te verklaren?
8. Is de vergelijking eerlijk als je haar hardop uitlegt?

Twee percentages die toevallig gelijk zijn, bevestigen elkaar niet.

Bij een percentage staat erbij waarvan het een deel is, in de stem of in beeld.

**Bij volgorde en oorzaak.** Zet per bericht de datums op een rij. Een eerder voorval illustreert nooit een later. Twee dingen na elkaar klinken als oorzaak en gevolg, in de tekst en in de montage. Staat het verband niet vast, geef ze dan elk hun eigen datum of partij, of laat er een weg. In MVP 6.2 stond een protest in Beiroet direct na een aanval, terwijl de ruzie in Libanon al langer liep.

**Bij een vertaalde uitspraak.** Leg vier dingen vast: de woorden in de eigen taal (`letterlijk`), onze vertaling, wat eraan vooraf ging (`context`) en welke woorden onzeker zijn. Zet in de redactie wie de vertaling nakeek. Was dat geen moedertaalspreker, meld dat dan bij de oplevering.

**Bij beeld als bewijs.** De vragen per clip staan onder Klopt het beeld in `docs/video-first.md`.

**Bij satellietbeeld en eigen metingen.**

- Een beeld van vóór de gebeurtenis toont alleen de plek. Gebruik het effect `satelliet` met de opnamedatum en zet `before` in de titel.
- Meet je zelf een gebied, doe dat dan nog eens met een ander kader. Blijft de verhouding gelijk, dan mag je haar noemen, met `roughly` als ze niet precies uitkomt.
- Een geclaimd gebied is geen landsgrens en een eigen omtrek krijgt een label.

## Eén boodschap per bericht

Een kijker van 14 jaar hoort het één keer. Daarna moet hij het bericht in één zin kunnen navertellen. **Schrijf die zin eerst op**, vóór het script en vóór het visuele plan. Dat is de boodschap. Zoek hem met deze vragen.

1. Wat is het nieuws, en wat veranderde er deze week echt?
2. Wat moet de kijker onthouden, en waarom telt het?
3. Welke achtergrond is nodig om dat te snappen? Hooguit twee dingen.
4. Welke ontwikkelingen horen er echt bij, en waarom?
5. Wat klopt wel, maar leidt af? Dat gaat eruit. Verdient het uitleg, noteer het dan als onderwerp voor een explainer.

Vaak werkt gebeurtenis, context, gevolg, reactie of onzekerheid, en wat het betekent. Dat is een hulpmiddel en geen vast stramien.

- **Losse feiten over hetzelfde land zijn nog geen verhaal.** Zegt een bericht twee dingen, dan zegt de tekst waarom ze bij elkaar horen. In MVP 6.2 ging Iran in 26 seconden over aanvallen, een school, zeemijnen, olie en overleg, en was de lijn moeilijk te volgen. In MVP 6.3 is het één lijn: er dreigt een aanval, dit staat er op het spel, en zondag wordt er gepraat.
- **De kop is een belofte.** Stelt `wissel.kop` een vraag, dan geeft het bericht het antwoord, of het zegt dat niemand het weet.
- Hooguit twee namen en twee getallen in één bericht, en alleen de landen die nodig zijn. Een land of partij waar het om gaat, laat je nooit weg.
- Eén oorzaak of gevolg per zin. Leg een politiek begrip uit of laat het weg.
- Eindig op het belangrijkste en niet op een bijzaak.

## Te volgen zonder beeld

Veel kijkers luisteren half en kennen de landen, leiders en organisaties niet. De stem zegt daarom zelf waar het is en wie erbij betrokken zijn, liefst in de eerste of tweede zin van elk bericht.

| Nieuws | De stem noemt |
| --- | --- |
| Een conflict of ruil | De landen of partijen die tegenover elkaar staan |
| Een ongeluk, ramp of aanslag | Het land, en bij een onbekende plaats een grote stad of streek in de buurt |
| Een top of bijeenkomst | Waar hij is, wat het voor club is en uit welk land de leider komt |
| Schepen, handel of natuur | De zee of streek en de landen die het raakt |
| Een minder bekende persoon of organisatie | In een paar woorden de functie of wat het is |

- Zo werd "In two days, more than 2,000 prisoners of war went free." in MVP 5.2 "Russia and Ukraine exchanged more than 2,000 prisoners of war in two days."
- **Niet overdrijven.** Is de plek of partij genoemd, dan gaat de tekst gewoon door. Een landnaam in elke zin klinkt onnatuurlijk.
- Elk bericht staat op zichzelf. `That war`, `both sides`, `here` en `they` werken pas nadat is gezegd wie of wat dat is.
- Een zin die naar het scherm wijst, zoals `This is the factory`, zegt een luisteraar niets.

## Zo klinkt de tekst

Schrijf alsof een goede nieuwsredacteur rechtstreeks tegen een jonge kijker praat. Voor veel kijkers is Engels de tweede taal. Vastgelegd in MVP 5.3.

- **Eén gedachte per zin.** Liever drie korte zinnen dan een lange met bijzinnen. Zo werd de lange zin over Poetin op de G20 "Russian President Vladimir Putin joined by video. He denied that Russia had invaded Ukraine."
- **Begin met wat er gebeurde.** De context komt in de tweede zin. "At least eight oil tankers were hit around the Persian Gulf in just 24 hours." Pas daarna komt de oorlog.
- **Een persoon krijgt eerst een functie, dan een handeling, dan het woord.** Zeg vlak voor een uitspraak wie er spreekt en waarover het gaat.
- **Actieve werkwoorden.** Geen ambtelijke of politieke taal.
- **Pas op met krantenkoppentaal.** `Back`, `urge` en `slam` werken op papier. Op het gehoor klinkt `now back` als weer terug.
- **Een voorbehoud staat in de zin zelf.** Spreken twee partijen elkaar tegen, geef ze dan elk een korte zin. Dat mag alleen als ze op dezelfde gebeurtenis reageren, zie Controle van feiten.
- **Een cijfer moet iets uitleggen.** De olieprijs verviel in MVP 5.3. Het cijfer klopte, maar de prijs kwam net van zijn laagste punt in vier maanden en de zin suggereerde een oorzaak die niet vaststond.
- **Kort is ook duidelijk.** Losse zinnen kosten tijd. Splits waar het de kijker helpt en schrap tegelijk wat hij niet nodig heeft. Het tijdsbudget staat onder Duur in `docs/format.md`.

## Referentie: Servië

De gebruiker noemt het bericht over de explosievenfabriek uit de week van 11 tot en met 17 december 2026 het best uitgewerkte. Het staat in `afleveringen/2026-12-17-wereldweek-mvp5-3.json`.

| Stap | Wat je ziet | Waarom het werkt |
| --- | --- | --- |
| 1. Plek | De fabriek naast Belgrado, alleen op de kaart | Je weet waar het is voordat er iets gebeurt |
| 2. Gebeurtenis | De ontploffing op `blew up` | De kaart speelt het werkwoord na |
| 3. Bewijs | De echte vuurbal, één tel later | De twee klappen vragen niet tegelijk om aandacht |
| 4. Schade | Brand, wrakken en huizen in hetzelfde venster | Alleen het beeld wisselt, dus de ogen blijven op één plek |
| 5. Schaal | De camera zakt naar het satellietbeeld met fabriek en huizen | Je ziet hoe dicht mensen erop wonen |
| 6. Verschil | Voor en na over het hele scherm, zonder venster | Het bewijs staat alleen en krijgt tijd |
| 7. Onzekerheid | Het terrein, met de zin dat de oorzaak onbekend is | Het bericht eindigt eerlijk |

Elke stap beantwoordt een andere vraag en geen twee beelden zeggen hetzelfde. Dat is het principe, niet de fabriek.

| Ander nieuws | Plek, gebeurtenis, bewijs, verschil |
| --- | --- |
| Overstroming of brand | De rivier of het bos, het gebied dat groeit, beeld van de grond, satelliet voor en na |
| Aardbeving | Het punt en de kring eromheen, beeld uit de straat, de kaart met de getroffen plaatsen |
| Aanslag of aanval | De stad, de inslag op zijn woord, de schade, wat er van het doel over is |
| Instorting of ongeluk | Het traject of gebouw, waar het misging, beeld van hulpverleners, een opname van ervoor |
| Een besluit of top | Werkt niet zo, want er is geen zichtbaar verschil. Zet dan de personen en hun uitspraken voorop |

Een satellietvergelijking mag alleen met twee opnamen van dezelfde bron en hetzelfde vak, met de datums in beeld.

## Het script en het beeld samen

Maak eerst het visuele plan uit `docs/visual-direction.md` en daarna per bericht één storyboard, voordat de tekst vaststaat, in `redactie/<naam>.md`.

1. Wat is de boodschap, en draagt elke zin eraan bij?
2. Waar is het menselijke moment, en krijgt het genoeg tijd?
3. Welk echt bewegend beeld is er? Zie `docs/video-first.md`
4. Waar is het, en welke plekken moet je zien?
5. Wat vertelt de kaart, op welk niveau en met welk voorwerp, wat de visual en wat alleen de stem?
6. Op welk woord valt de onthulling?
7. Hoe gaat het over in het volgende bericht?

- Het grootste nieuws opent. Zet daarna geen berichten met dezelfde toon en dezelfde kaart direct achter elkaar.
- Zegt de kaart een bijzaak al, schrap dan de zin of het cijfer. Waar het is en wie erbij betrokken zijn, zegt de stem altijd zelf.
- Een woord in de tekst mag geen twijfel laten over wie het gaat. Lees elk `its`, `they` en `there` apart na.

## Vlak voor de definitieve render

Nieuws verandert terwijl je werkt. Doe dit na de laatste stilstaande beelden en vóór de volledige render.

1. Haal de feeds opnieuw op en zoek elk gekozen bericht nog eens op.
2. Kijk extra naar alles met een tijdstip, zoals een bestand, een verkiezing of een dodental dat oploopt.
3. Zet het tijdstip in `bronnenGeraadpleegd` en schrijf in de redactie wat je nakeek.
4. Kijk bij een prijs of koers waardoor hij vandaag bewoog. Noem geen sprong die door ander nieuws komt dan het bericht vertelt.
5. Schrijf bij de oplevering welke zinnen verlopen als de film later wordt geplaatst.

## Twee toetsen

De kern van elk bericht moet overkomen met alleen geluid én met alleen beeld en ondertitel. Doe de eerste toets op de tekst, voordat je de montage maakt, en de tweede op de film. Zet de uitkomst per bericht in `redactie/<naam>.md` onder de koppen `## Alleen luisteren` en `## Alleen kijken`, met wat je verbeterde. Ontbreken die koppen, dan meldt de render dat.

**Alleen luisteren.** `node scripts/gesproken.ts <naam>` geeft de kale gesproken tekst. Laat die bij voorkeur beoordelen door een lezer die het afleveringsbestand en de beelden niet kent, zoals een subagent die alleen deze tekst en deze vragen krijgt. Kan dat niet, lees hem dan zelf opnieuw en zeg dat erbij.

1. Is duidelijk wat er is gebeurd?
2. In welk land of welke streek?
3. Welke landen of partijen zijn erbij betrokken?
4. Wie zijn de belangrijkste personen?
5. Waarom is dit belangrijk?
6. Mist er iets dat alleen op de kaart of in beeld staat?
7. Is het te volgen zonder voorkennis?
8. Is bij elk `the war`, `the country`, `both sides`, `here` en `they` al gezegd wat het is?
9. Vertel elk bericht in één zin na. Is dat de boodschap, en is de vraag uit de kop beantwoord?

Het is een toets op de tekst. Hoe de stem klinkt, hoor je er niet mee, dus zeg dat bij de oplevering.

**Alleen kijken.** Bekijk de film of het kijkblad op telefoonmaat, zonder de tekst ernaast.

1. Is duidelijk wat er gebeurt?
2. Zijn de belangrijkste plekken te herkennen?
3. Is de ondertitel op zichzelf te begrijpen?
4. Zijn de personen te herkennen, met naam en functie?
5. Staan de kerncijfers in beeld?
6. Klopt de ondertitel bij een uitspraak of vertaling?
7. Is te zien wat onzeker of schematisch is?
8. Dragen de kaart en de visuals het verhaal?

Is een antwoord nee of half, verbeter dan de tekst of de montage. Blijft iets half omdat een bron meer niet draagt, schrijf dat dan op.

## Journalistieke eindcontrole

Een film kan technisch kloppen en toch iets verkeerds vertellen. Bekijk daarom de gerenderde film, niet het script, en beantwoord deze vragen in `redactie/<naam>.md` onder Journalistieke eindcontrole. Zet bij elk antwoord de tijd in de film en de bron. Open de bron zelf.

1. Klopt elke belangrijke uitspraak met de bron, woord voor woord?
2. Gebeurde alles in deze week, en was het toen al bekend?
3. Is ouder beeld herkenbaar als archief of achtergrond?
4. Kloppen plaatsen, landen, aantallen en datums, ook in labels en op de kaart?
5. Heet een schatting een schatting en een verwachting een verwachting?
6. Staat bij elke onbevestigde bewering wie haar doet?
7. Worden gebieden, perioden of definities door elkaar gehaald?
8. Is elk citaat letterlijk en is de vertaling door iemand nagekeken?
9. Welk verband leest de kijker in twee beelden na elkaar, en klopt dat?
10. Staat er een oorzaak waar alleen een samenhang is gevonden?
11. Kloppen routes en plekken, en is een schets als schets te herkennen? Kan iemand een bewering, een plan, een mogelijkheid of een voorbeeldaantal voor een feit houden? Een aangekondigde reis is nog niet gemaakt en een mogelijk bereik is geen vlucht
12. Is een eigen berekening als eigen werk te herkennen?
13. Welk tegenbewijs of welk ander standpunt is weggelaten, en verandert dat het verhaal?
14. Zijn volgorde en tijd in de zin juist? Let op `then`, `after` en `now`.
15. Wie zegt de stem dat iets heeft afgesproken, en hebben ze dat allebei gedaan?
16. Hoort elk cijfer bij de plaats, de periode en de eenheid die de bron noemt?
17. Reageren twee partijen die elkaar tegenspreken op dezelfde gebeurtenis en dezelfde periode?
18. Toont elk beeld echt deze gebeurtenis, op deze plek en in deze week? Zie Klopt het beeld in `docs/video-first.md`
19. Staat elke naam op de kaart bij zijn eigen land of plek?

Kon je iets niet nakijken, schrijf dan op wat en waarom. Een zoekresultaat, een samenvatting of een pagina die niet opende is geen controle.

Vraag 14 en 15 komen uit een praktijktest. In `2026-12-17-wereldweek` zei de stem dat een leider een ander toesprak terwijl die al weg was, en dat twee partijen iets hadden afgesproken terwijl er één een voorwaarde stelde. Alle technische controles waren goed.
