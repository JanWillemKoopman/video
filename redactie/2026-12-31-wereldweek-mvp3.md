# Redactie van de weekaflevering van 31 december 2026, versie MVP 3

Dezelfde vier berichten en dezelfde ranglijst als `2026-12-31-wereldweek`, die ongewijzigd de nulmeting blijft. Nieuw zijn de stem, het originele geluid, de uitspraken, de montage en de nagelopen feiten.

## Wat er veranderde per bericht

| Bericht | Keuze | Waarom |
| --- | --- | --- |
| Cuba | Beveiligingscamera, dan een omstander die zelf zegt dat het bommen zijn. De mars groeit als de menigte roept | De film begint bij mensen die het meemaakten. Cuba krijgt ook een eigen antwoord, `Cuba denies it` |
| Oekraïne | Eerst alleen het vuur horen, dan drie sneden, dan een vrijgelaten man in zijn eigen woorden | Van dreiging naar opluchting. De film noemt nu het uitgevoerde aantal |
| Iran | Brandend schip, dan de kapitein, dan pas de bewering over dertien schepen | Eerst iemand die er was, daarna wat niet vaststaat |
| El Niño | Dronebeeld, dan het water in de straat horen, dan de bol met warm water, regen in Paraguay en regen in Californië | De bol legt het verband uit waar geen clip van bestaat |

## Origineel geluid

Van elk fragment is het geluid gemeten met een spectrum en meegelezen met spraakherkenning. Claude kan niet luisteren.

| Fragment | Wat erop staat | Gebruikt |
| --- | --- | --- |
| bom | Inslagen en stemmen op straat | Ja, met uitspraak |
| stoet | De menigte roept Viva Cuba libre | Ja |
| vuur | Vuur en bluswater | Ja |
| euforie | De stem van Maslenikov | Ja, uitspraak |
| kapitein | Zijn stem, met heel zachte muziek van Al Jazeera eronder | Ja, uitspraak |
| kijk | Bootmotor, zee en wind | Ja |
| boot | Water en stemmen in de verte | Ja |
| redding | Regen en stromend water | Ja |
| klap | Nieuwslezer van WPLG | Nee |
| thuis, schepen, drone | Voice-over of muziek van Al Jazeera | Nee |
| puin, kleuter, lgov | Bijna stil | Nee |

## Uitspraken

| Wie | In beeld | Letterlijk | Controle |
| --- | --- | --- | --- |
| Omstander in Havana, naam onbekend | They're bombs. | Son bombas | Clip loopt ongeknipt door. Alleen deze twee woorden komen steeds uit de herkenning, dus alleen die staan er. De woorden ervoor zijn onduidelijk. **Laat een Spaanstalige meeluisteren** |
| Anton Maslenikov, vrijgelaten krijgsgevangene | It's just euphoria. | Просто ейфорія така. | Past bij de vertaling van Al Jazeera |
| Sultan, kapitein | There was a lot of fire. I told my man to go overboard. | Hetzelfde | Engels. Het schip van Sultan is niet aantoonbaar het schip in het shot ervoor. Daarom staat er `captain of a ship that burned` |

## Feiten opnieuw nagelopen

- **Paraguay.** De 9,33 meter in de vorige versie was juist voor 30 december, volgens La Nación. Het artikel in de bronnenlijst noemde 9,23 meter, de stand van 28 december. Nu staat er 9,39 meter, gemeten op 31 december om 7.00 uur, volgens ABC Color. De datum staat erbij in beeld.
- **Gezinnen.** 50.898 gezinnen op 30 december, geen personen. De stem zegt families en het kaartje ook.
- **Hormuz.** Dertien schepen is een bewering van Iran. De stem zegt `Iran says` en direct daarna `That's not confirmed`. Op de kaart staat `SCHEMATIC, IRAN'S CLAIM`, want de plekken zijn onbekend.
- **Olieprijs.** De 43 procent is het slot van 30 december tegenover begin 2026. De periode staat in beeld. De zin volgt op de zeestraat en niet op de dertien schepen, en de stem noemt geen oorzaak.
- **Oekraïne.** In twee dagen kwamen aan beide kanten 700 mensen vrij, dus 1.400. Dat is uitgevoerd en niet alleen aangekondigd. Het beeld van de vrijgelaten groep heeft geen opnamedatum en krijgt die ook niet.
- **Cuba.** De Amerikaanse bewering, de twijfel van de eigen inlichtingendiensten volgens Reuters en de ontkenning van Cuba staan nu na elkaar, elk met afzender.
- **El Niño.** De stem zegt `made it worse` en niet `caused`. Een meteoroloog zegt dat El Niño deze regen versterkte.
- **Een oude fout gevonden.** Het fragment van het brandende schip begon met enkele frames van een ander schip en had halverwege een olievlek uit een ander shot. Dat zat ook in de vorige versie. Het is hier eruit geknipt.

**Verloopt snel.** Het bestand, het aantal van dertien en het waterpeil. Kijk ze na voor publicatie.

## Geluid

Er is geen muziek. Met acht echte geluiden en drie uitspraken vult muziek de laatste stiltes op die het nieuws gewicht geven. Accenten vallen weg zodra een clip zelf klinkt.

## De directe opening opnieuw maken

De proef van tien seconden is geen aparte aflevering. Zo maak je hem.

1. Kopieer deze aflevering en zet `"direct": 0.95` in `intro`.
2. Knip uit de NOS-video `Cubanen filmen de Amerikaanse aanvallen op Havana` het stuk 0:04.4 tot 0:06 en leg het vast als `inslag`.
3. Zet `inslag` in de eerste visual met `"bij": "begin"` en maak van `klap` de eerste snede op `This is`.
4. Draai camera en stem om en om tot de duur gelijk blijft, dan nog een keer de camera, en render met `--van 0 --tot 10`.

## Gemeten, naast de nulmeting

| | `2026-12-31-wereldweek` | `-mvp3` |
| --- | --- | --- |
| Duur | 84,9 s | 89,2 s |
| Echte video, deel van het nieuws | 63 procent | 69 procent |
| Fragmenten | 12 | 15 |
| Alleen kaart | 22,5 s | 18,7 s |
| Grafiek en tekst | 7,0 s | 7,0 s |
| Langste stuk zonder video | 8,2 s | 5,4 s |
| Uitspraken van betrokkenen | 0 | 3 |
| Origineel geluid hoorbaar | Niet gemeten | 34,8 s, waarvan 12,3 s zonder nieuwslezer |
| Handmatige camerastanden | 0 | 0 |
| Fouten in de controles | 0 | 0 |

De film zit vier seconden boven het streven van 85. De drie uitspraken kosten samen 5,5 seconden en die zijn het waard. Vraagt de gebruiker om korter, haal dan de zin over de Rose Parade eruit.

## Wat de controles vonden

- De eerste render liet bij El Niño alleen de oceaan zien. Paraguay viel buiten beeld en het verband was weg. De camera krijgt daar nu met `toon` beide plekken mee.
- De dertien schepen verschenen te laat, waardoor 1,6 seconde alleen de ondertitel bewoog.
- De schermcontrole zag een groen stempel aan voor de rand van een satellietbeeld. Een vlakke strook met kaart erboven en eronder telt nu niet meer mee. Een strook tegen een visual nog wel, met een test.

## Eerlijk oordeel

- **Sterk.** De opening met de omstander, het vuur vóór de eerste zin over Oekraïne, Maslenikov en de bol met warm water en regen.
- **Zwak.** Cuba houdt vijf seconden hetzelfde puin. Iran heeft veel tekst voor wie het geluid uit heeft. De film is aan de lange kant.
- **Niet zelf te beoordelen.** Of de stem prettig klinkt, of de echte geluiden goed in de mix liggen en welke opening kijkers vasthoudt.
