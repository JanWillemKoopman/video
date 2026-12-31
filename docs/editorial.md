# Redactie van de internationale weekaflevering

Hoe het nieuws gekozen, gecontroleerd en verteld wordt in **The World This Week**. Dit is de standaard zodra de gebruiker om een internationale weekaflevering of om wereldnieuws vraagt. Naam, duur, opbouw en oplevering staan in `docs/format.md`. De smaak en de keuze van beeld staan in `docs/regie.md`, het vertellen met de kaart in `docs/verhaal.md` en de volgorde van het werk in de skill `nieuwe-aflevering`.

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
- Een lopende oorlog of crisis doet mee als er deze week iets is veranderd. Vertel dan die verandering.
- Prominentie alleen is niet genoeg. Een grote ramp met weinig koppen kan door de impact toch hoog eindigen. Zeg dat er dan bij.
- Een onderwerp uit een eerdere aflevering mag terugkomen als de ontwikkeling groot genoeg is.
- De render stopt, en het overzicht meldt het eerder, als de ranglijst ontbreekt, als de keuze niet klopt met de berichten of als een bericht maar één onafhankelijke bron heeft.

## Controle van feiten

- Tien sites met hetzelfde persbericht zijn één bevestiging. Zet het persbureau in `herkomst`.
- Heb je de oorspronkelijke bron niet zelf gelezen, schrijf dat dan bij die bron in `opmerking`. Schrijf in beeld via wie het cijfer komt.
- Beweringen van een strijdende partij krijgen altijd een afzender, in de stem en op de kaart. Noem in de redactie ook wat de andere partij zegt.
- Absolute woorden zoals `ever`, `first` en `biggest` krijgen erbij waarover ze gaan. `The strongest on record` klopt als de metingen in 1950 begonnen, `ever` niet. Een deel van een grotere ruil of reeks heet ook `part of`.
- Een samenhang is geen bewezen oorzaak. Zonder onderzoek naar deze gebeurtenis zegt de stem `linked to` en niet `caused by`.
- Een eigen berekening of meting staat in beeld afgerond, met `about` of `over`, en klopt ook als een andere bron iets anders rekent.
- Spreken bronnen elkaar tegen, zoek dan welke het dichtst bij de meting staat. Een krant kan een verwachting als stand van nu opschrijven.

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

**Bij satellietbeeld en eigen metingen.**

- Een beeld van vóór de gebeurtenis toont alleen de plek. Gebruik het effect `satelliet` met de opnamedatum en zet `before` in de titel.
- Meet je zelf een gebied, doe dat dan nog eens met een ander kader. Blijft de verhouding gelijk, dan mag je haar noemen, met `roughly` als ze niet precies uitkomt.
- Een geclaimd gebied is geen landsgrens en een eigen omtrek krijgt een label.

## Het script en het beeld samen

Schrijf per bericht één storyboard voordat de tekst vaststaat, in `redactie/<naam>.md`.

1. Wat is er deze week veranderd, in één zin?
2. Wat onthoudt de kijker?
3. Met welk beeld begint het, en welk echt bewegend beeld is er? Zie `docs/video-first.md`
4. Waar is het, en welke plekken moet je zien?
5. Wat vertelt de kaart, wat de visual en wat alleen de stem?
6. Op welk woord valt de onthulling?
7. Hoe gaat het over in het volgende bericht?

- Het grootste nieuws opent. Zet daarna geen berichten met dezelfde toon en dezelfde kaart direct achter elkaar.
- Zegt de kaart het al, schrap dan de zin of het cijfer.
- Een woord in de tekst mag geen twijfel laten over wie het gaat. Lees elk `its`, `they` en `there` apart na.

## Vlak voor de definitieve render

Nieuws verandert terwijl je werkt. Doe dit na de laatste stilstaande beelden en vóór de volledige render.

1. Haal de feeds opnieuw op en zoek elk gekozen bericht nog eens op.
2. Kijk extra naar alles met een tijdstip, zoals een bestand, een verkiezing of een dodental dat oploopt.
3. Zet het tijdstip in `bronnenGeraadpleegd` en schrijf in de redactie wat je nakeek.
4. Kijk bij een prijs of koers waardoor hij vandaag bewoog. Noem geen sprong die door ander nieuws komt dan het bericht vertelt.
5. Schrijf bij de oplevering welke zinnen verlopen als de film later wordt geplaatst.
