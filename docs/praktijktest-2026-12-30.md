# Praktijktest met de aflevering 2026-12-30-week

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

De eerste aflevering die volledig met de 36 visuals en 17 effecten is geregisseerd, van nieuwskeuze tot film. Dit bestand is een momentopname. De stand van het systeem staat in `docs/roadmap.md`, de redactie in `redactie/2026-12-30-week.md`.

## Wat er is gebruikt

| Soort | Gebruikt | Voor het eerst in een aflevering |
| --- | --- | --- |
| Visuals | video, foto, portret, quote, post, kerncijfer, ranglijst | video, portret, post, ranglijst |
| Effecten | E01 kring, E02 pijl, E07 uitknip, E09 stil, E13 stift, E15 zinsdelen, E20 verandering, E21 opbouw, E22 focus, E23 deel van geheel | E01, E02, E09, E15, E20, E23 |
| Kaart | zone, rook, gebouwen, lichtboog, vliegtuigen, schepen, sterren, luchtfoto over luchtfoto, duik naar één stuk land | Opname van één dag als kaart, en twee opnamen over elkaar buiten Nederland |

E03, E04, E08, E11, E16 en E18 zijn overwogen en niet gebruikt. Er was geen zin waarin ze iets duidelijker maakten. De luchtfoto over luchtfoto doet op de kaart wat E11 in een foto doet.

## Wat er tijdens het maken fout bleek

| Fout | Oplossing |
| --- | --- |
| Een lange openingskop werd afgesneden | Hij krijgt twee regels van ongeveer gelijke lengte |
| De datum van het oude satellietbeeld bleef staan | Verdwijnt zodra het nieuwe beeld er ligt |
| Tekst op een rood datumlabel was donker | Neemt de kleur die bij het accent hoort |
| Een satellietbeeld was flets naast de lichte kaart | Lichter en met meer kleur in de stijl NOS |
| De citaatkaart schoof over de naam bij een functie van twee regels | De kaart schuift mee omhoog |
| De tweede regel bij een stad was grijs op satellietbeeld en niet te lezen | Wit op een donkere strook |
| Een land kleurde te vroeg als er Europese sterren in beeld waren | Wacht nu op het woord |
| Een verkeerd woord in het bestand kwam pas bij de render boven | `scripts/overzicht.ts` meldt het vóór de stem |
| Het kijkblad liep vast op een luchtfoto zonder startwoord | Slaat die over |
| De controle zag een satellietbeeld niet als echt beeld | Telt mee als er twee datums en een maker in beeld staan. Een gewone kaartondergrond telt niet |

## Wat er ontbrak

Tijden zijn seconden in de film. Verwacht gebruik is een schatting van de redactie.

| Bericht en tijd | Ideaal beeld | Waarom | Nu gebruikt | Ontbreekt | Fase | Verwacht gebruik |
| --- | --- | --- | --- | --- | --- | --- |
| Rif, 28 tot 36 | Het eiland dat in vijf of zes opnamen groeit, met een lopende datum | Het tempo van tien maanden is het nieuws, niet alleen het verschil | Twee opnamen over elkaar | Een reeks opnamen in de tijd, en zelf de helderste dagen zoeken | 2B | Eens per week. Bouw, brand, overstroming, oorlog |
| Rif, 37 | Het gebied dat China, Vietnam en Taiwan claimen | Nu zegt één lijn uit Vietnam alleen dat er een claim is | Lijn en ring | Betwiste gebieden en zeegrenzen met bron, als vlak | 2B | Twee keer per maand |
| Cacao, 58 tot 64 | Landen gekleurd naar hun deel van de oogst, dezelfde cijfers in de visual | 70 procent uit een handvol landen zie je dan op de kaart | Twee rode landen en een kaart met 70% | Landen kleuren naar een cijfer, met legenda | 2B | Elke aflevering een keer mogelijk |
| Cacao, 60 tot 63 | Schepen die om West-Afrika heen naar Amsterdam varen | De lijn loopt nu over de Sahara | Rechte lijn, schepen ernaast | Een route met tussenpunten over zee, weg of spoor | 2B | Eens per week. Handel, vluchten, hulp |
| Korea, 40 tot 46 | Lijnen naar alle landen, dikker bij meer kinderen, ook naar Nederland | De man in beeld kwam naar Nederland en de lijn gaat alleen naar Amerika | Twee lijnen naar één land | Stromen naar meer landen, dikte naar aantal | 2B | Eens per week |
| Korea, 46 tot 50 | Bij elk jaar minder vliegtuigen, samen met de staven | Kaart en grafiek vertellen dan één verhaal | Lijnen breken op één woord | Een kaartanimatie die dezelfde cijfers volgt als de visual | 2B | Eens per week |
| Vulkaan, 6 tot 13 | Een fontein die op de krater zelf spuit, met hoogte ernaast | Na de clip is de kaart leeg, alleen rook en een ring | Rook en gloed | Een eigen vorm voor uitbarstingen | 2B, klein | Eens per maand |
| Vulkaan, 0 tot 6 | De clip die uit de krater tevoorschijn komt | Dan is meteen duidelijk dat dit die plek is | Los venster onder de kaart | Een beeld dat aan een plek vastzit | 2C | Elke aflevering |
| Meta, 14 tot 21 | Het portret groot, half schermhoog, met het citaat ernaast | Een gezicht trekt meer dan een kaart van Californië | Klein portret onderin | Groot vrijstaand beeld boven de kaart en een andere plek per bericht | 2C en 3 | Elke aflevering |
| Hele film | Een visual die soms boven, links of klein staat | Nu staat elke visual op dezelfde plek onderin en ga je het patroon zien | Wisselen met alleen kaart | Vrije plek per visual, met controle op namen en voorwerpen | 3 | Elke aflevering |

## Advies voor fase 2B, op volgorde

1. **Cijfers op de kaart.** Landen kleuren naar een waarde en stromen met dikte naar aantal, gevoed door dezelfde cijfers als de visual. Dit kwam in twee van de vijf berichten terug en maakt kaart en grafiek één geheel.
2. **Een plek in de tijd.** Een reeks gedateerde opnamen of vlakken die op woorden verschuift, met een lopende datum. De opname van één dag en het over elkaar schuiven bestaan al, dus de stap is klein. Werkt ook voor een front, brand of overstroming.
3. **Echte routes.** Tussenpunten voor schepen, vliegtuigen en vrachtwagens, met een camera die mee kan.
4. **Gebieden met een claim of status.** Betwiste zee, bezet gebied of een zone, met bron en datum.
5. **Een vorm voor natuurgeweld.** Uitbarsting eerst, daarna aardbeving en overstroming.

Bouw per onderdeel eerst één werkend voorbeeld met echt nieuws en pas daarna varianten. De grootste zichtbare winst buiten 2B is een vrije plek en maat voor visuals. Dat is geen kaarteffect en hoort bij de regie van fase 3, maar zou eerder mogen.

> Bijgewerkt in fase 2A.5: de vrije plek voor visuals, het grote portret en de datum die tijdens het schuiven werd afgesneden, zijn opgelost. Zie `docs/compositions.md` en `afleveringen/2026-12-30-week-v2.json`. De volgorde voor fase 2B blijft staan.

## Oordeel

**Goed genoeg om te herhalen.** Kaart en camera, wissel tussen berichten, ondertitel, leestijd, grafieken met woorden als klok, bronnen en toestemming, en de stem.

**Nog voorspelbaar.** Elke visual staat op dezelfde plek onderin. De ring als kaartanimatie zit in alle vijf berichten behalve cacao. Een los getal of bericht op een witte kaart blijft statisch.

**Leesbaarheid op 360 bij 640.** Ondertitel, koppen, namen en getallen zijn goed te lezen. De credit bij een vrijstaand portret en de onderste bronregel zijn klein en vragen moeite. Ze blijven wel zichtbaar.

**De drie verbeteringen met de meeste zichtbare winst.** Een vrije plek en maat voor visuals, cijfers die op de kaart en in de visual tegelijk lopen, en plekken die in meer dan twee stappen in de tijd veranderen.

> Bijgewerkt in fase 2B: cijfers per land, een vaarroute om West-Afrika, stromen naar meer landen, vier opnamen van het rif, de claim op de Paraceleilanden en de vulkaan zijn toegepast in `afleveringen/2026-12-30-week-v3.json`. Zie `docs/map-effects.md`.
