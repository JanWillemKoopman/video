# Wat de metingen betekenen

De cijfers helpen vergelijken en vinden wat opvalt. Ze zeggen niet of een film goed is. Alles wordt uit het afleveringsbestand en de woordtijden berekend, per frame, dus dezelfde film geeft altijd dezelfde uitkomst. Wat er echt op het scherm stond, meet `scripts/schermcontrole.py` in de film zelf.

## Tijd per bericht

| Begrip | Van | Tot |
| --- | --- | --- |
| Een bericht | Het vertrek van de camera ernaartoe, dus met de vlucht. Bij het eerste bericht vanaf het begin van de film | Het volgende vertrek |
| Outro | Het vertrek na de laatste zin | Het einde van de film |
| Nieuwstijd | Het begin van het eerste bericht, na de intro | Het begin van de outro |
| De hele film | Frame 0 | Het laatste frame, met intro en outro |

`scripts/tijdsbudget.ts`, `scripts/overzicht.ts` en het storyboard gebruiken allemaal deze definitie. Percentages gaan over de nieuwstijd.

## Kijktijd

`node scripts/beeldverdeling.ts <naam>` toont tien soorten tijd. **Ze overlappen, dus tel ze nooit op.** Een clip met eigen geluid terwijl de kaart uitlegt, telt in vier rijen mee.

| Soort | Telt als | Telt niet als |
| --- | --- | --- |
| Bewegend nieuwsbeeld | Een clip in beeld is | Een foto, kaart of satellietbeeld |
| Stilstaand beeld | Er een foto, portret, duo of voorwerp staat | Het portret op een uitspraakkaart |
| Kaart legt iets uit | Het `regieplan` niveau 2 of 3 heeft: verband, satelliet, animatie, voorwerp. In films zonder niveau: elke `kaartrol` behalve `context` | De camera beweegt, er staat een naam, stip of gekleurd land |
| Grafiek of getal | Er een grafiek of kerncijfer staat, ook een `aandeel` op een kaartje | Een getal dat op de kaart staat. Dat is uitleg van de kaart |
| Uitspraakkaart of citaat | Er een `uitspraak`, `quote` of `post` staat, dus ook een kaart van een instantie | Iemand die zelf spreekt |
| Kaart toont alleen waar | Er niets boven de kaart staat en ze niets uitlegt | |
| Nieuwsbeeld terwijl de kaart uitlegt | Allebei tegelijk | |
| Betrokkene in eigen woorden | Een zin met `origineel` | Geluid op de achtergrond |
| Omgevingsgeluid | Een clip met `bronGeluid` klinkt, ook zacht onder de stem | Accenten en ORBIT |
| Zonder nieuwslezer | De nieuwslezer zwijgt, ook als een betrokkene praat | |

Alleen `Terwijl de kaart uitlegt staat erboven` bestaat uit vier delen die elkaar uitsluiten: niets, nieuwsbeeld, een uitspraakkaart en iets anders. Samen zijn ze precies de tijd waarin de kaart uitlegt.

**Aanwezig is nog geen uitleg.** Of een voorwerp iets vertelt, weet een script niet. Het vertrouwt op `niveau` en `mist` in het regieplan. Zet daarom eerlijk niveau 1 als de kaart alleen aanwijst.

## Waarom MVP 6.2 minder uitlegtijd leek te hebben

Toen stond er één getal, de tijd waarin de kaart zonder iets erboven uitlegt. Dat ging van 41,5 naar 22,5 seconde. Ongeveer de helft daarvan is een echte verandering en de rest een gevolg van de indeling.

| Seconden | MVP 6 | MVP 6.1 | MVP 6.2 | MVP 6.3 |
| --- | --- | --- | --- | --- |
| Kaart legt iets uit, totaal | 61,6 | 66,8 | 55,1 | 64,9 |
| Waarvan met niets erboven | 24,4 | 41,5 | 22,5 | 28,2 |
| Waarvan met nieuwsbeeld | 37,2 | 25,4 | 23,9 | 27,9 |
| Waarvan met een uitspraakkaart | 0 | 0 | 6,4 | 6,4 |
| Waarvan met iets anders | 0 | 0 | 2,3 | 2,4 |
| Bewegend nieuwsbeeld | 60,3 | 48,9 | 52,3 | 49,1 |

In MVP 6.1 stonden uitspraken als stempel op de kaart en telden ze als kaart. In MVP 6.2 staan dezelfde woorden op een kaart erboven. De kaart legde daar nog steeds uit, maar viel uit het oude getal. Het gaat om 8,7 van de 19 seconden. De echte daling in uitleg is 11,7 seconde, vooral door drukte die is weggehaald.

In het verslag van MVP 6.2 stond 32,7 seconde voor kaart en video samen. Dat was alle uitleg met iets erboven, dus ook met een uitspraakkaart (23,9 + 6,4 + 2,3). Met echt nieuwsbeeld was het 23,9 seconde.

## Regie

`node scripts/regie.ts <naam>` telt camerabewegingen, markeringen, labels, lijnen, kaartanimaties, voorwerpen en reconstructies apart. Een animatie telt één keer per handeling op niveau 2 of 3 die iets uitlegt, niet per voorwerp. Veertien bussen zijn twee groepen, één animatie en veertien voorwerpen. Met `--momenten` staat elke animatie er met tijdcode bij.

## Keuze van beeld

De grenzen staan bij `beeld.keuze` in `config/format.json` en leveren alleen vragen op, nooit een stop.

| Vraag | Grens | Hoe het script het weet |
| --- | --- | --- |
| Staat hetzelfde beeld te lang? | 5 seconden, dringend vanaf 7 | Clips met hetzelfde `tafereel` na elkaar. Eigen woorden van een betrokkene tellen niet mee |
| Krijgt het menselijke moment tijd? | 4 seconden, elk fragment minstens 1. Boven 6,5 zonder snede stopt `src/ritme.ts` | Een clip met `mens` |
| Is het geluid beoordeeld? | Elk fragment | `hoorbaar` in `beeld.json` |

## Wat een mens beoordeelt

Of een voorwerp herkenbaar is, een beeld raakt, de stem prettig klinkt, een vertaling klopt en iemand na één keer kijken de boodschap kan navertellen.
