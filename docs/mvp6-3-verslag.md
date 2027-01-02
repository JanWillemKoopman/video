# MVP 6.3, het productieformat

> **Historisch**. Dit is een verslag van 2 januari 2027 en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

**Het oordeel.** Het format is klaar voor de praktijktests. Alle vaste keuzes staan in de repository, een lezer zonder voorkennis vond de weg en de namen op de kaart kloppen nu. Of een nieuwe sessie er een goede film van maakt, is niet bewezen. De zwakste plekken zijn het aandeel nieuwsbeeld (53 procent, onder de richtlijn), de lengte (97,5 seconden) en vier berichten over oorlog in één film.

**Hoe dit is beoordeeld.** De film is niet op normaal tempo afgespeeld en het geluid is niet beluisterd. Het beeld is bekeken met één beeld per seconde en op losse momenten op ware grootte. Duur, geluid, overlap en beweging zijn gemeten.

## Wat er is veranderd

| Onderdeel | Was | Is |
| --- | --- | --- |
| Namen op de kaart | `Qatar` stond op Iran, en vier andere namen buiten hun land | In het eigen land, anders ernaast met een aanwijslijn. Een plek in een ander land telt zwaar tegen |
| Auto's | Gele blokjes | Ruiten, wielkasten en rustige kleuren |
| Scheepswerf | Hoog blok van voren gezien | Lagere vorm, schuin van boven |
| Iran | Vijf losse feiten, met een onbevestigde bewering | Eén lijn: dreiging, olieprijs, zeestraat, overleg |
| Thuiskomst | 3,8 s, eerste beeld 0,7 s | 5,0 s, eerste beeld 1,2 s |
| Dezelfde minister achter elkaar | Ruim 9 s | 7,1 s, waarvan 4,2 s eigen woorden |
| Documenten | Koppen en tijden weken af van de film | Gemaakt uit de montage, met een controle |
| Oplevering | Met de hand verzameld | `scripts/oplevering.py` maakt alles en één zip |
| `CLAUDE.md` en de skill | 61.500 tekens samen | 22.500 tekens, de rest lees je per stap |

## Meting

| | MVP 6.2 | MVP 6.3 |
| --- | --- | --- |
| Hele film | 94,9 s | 97,5 s |
| Cuba, Iran, Libanon, Oekraïne, outro | 25,4 / 26,2 / 19,8 / 18,7 / 4,8 | 25,8 / 26,8 / 20,2 / 19,9 / 4,8 |
| Echt nieuwsbeeld in de nieuwstijd | 52,3 s, 58% | 49,1 s, 53% |
| Kaart legt iets uit | 55,1 s | 64,9 s |
| Waarvan met niets erboven | 22,5 s | 28,2 s |
| Videofragmenten | 19 | 18 |
| Kaartanimaties die iets vertellen | 9 | 9 |
| Uitspraakkaarten, hoogste aantal tegelijk | 4, 1 | 4, 1 |
| Zonder nieuwslezer | 21,4 s | 22,7 s |
| Bewegende videovensters | 0 | 0 |
| Waarschuwingen | 2 | 1 |
| Rendertijd | 6,0 min | 6,4 min |
| Grootste proces | niet gemeten | 1,2 GB |

Wat elk getal betekent, staat in `docs/meten.md`.

## Wat er is getest

| Soort | Wat | Uitkomst |
| --- | --- | --- |
| Geteste code | 228 tests in 27 bestanden, hier en in de schone kloon, plus de typecontrole | Alles geslaagd |
| Berekende uitvoer | De stem van zes oudere afleveringen teruggezet uit de opname | Zelfde duur per bericht op `main` en op deze tak |
| Gerenderde beelden | 24 beelden uit zes oudere afleveringen, op `main` en op deze tak | Alle 24 pixel voor pixel gelijk |
| Volledig opnieuw gerenderd | Alleen MVP 6.3 | Alle controles geslaagd |
| Publicatieversie zonder toestemming | In een schone kloon | Stopt, met de lijst van open toestemmingen |
| Samenvoegen met de explainer | Geoefend in een losse map, met de stand `7b9abd4` | Vijf conflicten, daarna geen typefouten en 257 van 259 tests goed. Eén miste dit verslag, de andere telt afleveringen in `docs/map-effects.md` en vraagt één regel tekst |

De andere oudere afleveringen zijn niet opnieuw gerenderd. Ze worden wel door de tests ingelezen.

**Een fout van mezelf.** De eerste regressieproef en de eerste proef met de publicatieversie leken te slagen, maar er was niets gerenderd omdat de stem nog niet was teruggezet. Beide zijn overgedaan. `render.ts` zegt nu wat je dan moet doen.

## De schone kloon

Een verse kloon van de gecommitte tak, met een eigen Python-omgeving.

**Gedaan.** Pakketten geïnstalleerd, `nieuw.ts` gedraaid, alle tests gedraaid, het stemmodel opgehaald, een oude aflevering met Heart ingesproken (met een melding dat één geluid daar zachter moet), beelden gerenderd en de publicatieversie laten weigeren.

**Gelezen door een lezer zonder voorkennis**, een aparte sessie die alleen de kloon mocht lezen. Zij vond format, periode, stem, opening, maten, kaarten en alle twaalf stappen zonder één vraag. Zij vond ook twee echte struikelblokken en een reeks tegenstrijdigheden. Opgelost:

- De ritmecontrole hield een menselijk moment van vijf tot zes seconden tegen, terwijl de richtlijn daarom vraagt. Een clip met `mens` mag nu 6,5 seconden. Een gewone clip houdt zijn grens van vijf, een test bewaakt allebei.
- `ranglijst.ts` gaf altijd een fout zolang de berichten nog geen naam hadden.
- "Bouw iets nieuws" in drie documenten botste met de skill. Bij een productie wordt niets gebouwd.
- Bij toestemming van een omroep wordt nu eerst gekeken of het beeld wel van die omroep is.

### De vijftien vragen uit de opdracht

| Nr | Vraag | Antwoord |
| --- | --- | --- |
| 1, 2 | Afhankelijkheden en installatie | Beschreven in stap 1 van de skill, versies liggen vast. Uitgevoerd |
| 3, 7 | Grafische bestanden, lettertypen | In de repository of in de vaste pakketten |
| 4 | ORBIT | In de repository. Een test bewaakt de bestanden |
| 5 | Stemmen | Worden opgehaald en gecontroleerd op hun vingerafdruk. Uitgevoerd |
| 6 | Uitspraakregels | `config/uitspraak-en.json` en `config/stem-en-kokoro.json` |
| 8 | Geodata | Landen staan erin. Satelliet en straten vragen toegang tot een server |
| 9 | Voorwerpen en animaties | `docs/kaartobjecten.md`, `docs/map-effects.md` en `docs/voorbeelden.md` |
| 10 | Scripts | Uitvoerbaar, behalve die voor nieuwsbeeld. Die vragen de nieuwssites en zijn niet in de kloon gedraaid |
| 11 | Externe toegang | Staat in het productieformat onder Wat buiten de repository ligt |
| 12 | Verborgen afhankelijkheden | Geen gevonden. `ffmpeg`, `jq` en de browser komen uit de omgeving |
| 13 | Tijdelijke oplossingen | De nieuwsclips staan alleen in deze omgeving. Dat is bewust |
| 14 | Extra uitleg van jou nodig | Alleen toegang tot nieuwssites en toestemming voor beeld |
| 15 | Zelfstandig een conceptaflevering | Voorbereiden is aangetoond, een hele productie niet |

## De 65 vragen

### Grafische kwaliteit

1. **Afmetingen behouden?** Ja. De klassen staan in `config/format.json` en een test vergelijkt ze.
2. **Namen beter geplaatst?** Ja, gezien in de film en in acht proeven: Golfstaten, Benelux, Ruhrgebied, eilanden, Hormuz en de rand van een venster.
3. **Qatar opgelost?** Ja. Qatar staat rechts van het land met een lijn. De andere vier staan in of tegen hun eigen land.
4. **Auto's herkenbaar?** Beter. Op 360 bij 640 lees je auto's op een weg, mede door de versperring. Los zijn ze nog klein.
5. **Scheepswerf beter in de kaart?** Deels. De vorm past beter bij de kaart en bedekt minder land, maar de naam Havana ligt over een hoek van de werf.
6. **Uitspraakkaarten leesbaar?** Ja, op telefoonmaat bekeken. De bronregel is klein.
7. **Aparte portretkaart mogelijk?** Ja, `persoon` in dezelfde vorm. Als proef gerenderd. Niet in de film, want de spreker komt al zelf in beeld.
8. **Nog iets vóór MVP 7?** Nee. Een naam die over een voorwerp valt is hinderlijk, geen reden om te wachten.

### Journalistieke kwaliteit

9. **Geen losse opsomming?** Per bericht eerst één zin die de kijker navertelt, met wat bewust wegblijft. Daarna vertelt een lezer met alleen de tekst het na.
10. **Afwisseling?** Acht vragen over de vier berichten samen, vóór het zoeken naar beeld. Nieuwswaarde blijft voorgaan.
11. **Bijna gelijke beelden?** Elke clip krijgt `tafereel`. Het script vraagt vanaf 5 seconden en dringend vanaf 7. Het ziet alleen wat de redactie hetzelfde noemt.
12. **Menselijke momenten?** `mens` op de clip, vier tot zes seconden, stem zwijgt, kaart stil. Het script waarschuwt als het korter is.
13. **Omgevingsgeluid?** `beeld.py luister` leest de spraak in een clip mee. Muziek of een nieuwslezer herkent het niet altijd, dus die beoordeling blijft onzeker. Per fragment staat in de redactie waarom het klinkt of zwijgt.
14. **Onbevestigd beeld als bewijs?** Betwist beeld zonder maker of plaats gaat eruit. Een label is te weinig. Daarom is de brandende tanker weg.
15. **Aandachtspunten uit 6.2?** De mijnenclaim, de tanker, de samenhang van Iran en de afwisseling. De eerste drie zijn opgelost. De vierde lag vast in de keuze van de week.

### Productieproces

16. **Waarom verschilden de koppen?** Het storyboard nam de werktitel uit `kop`, de film toonde `wissel.kop`.
17. **Waarom verschilden tijden?** Het ene script telde de vlucht mee en het andere niet. Er is nu één definitie.
18. **Hoe blijven bestanden gelijk?** Ze komen uit dezelfde montage. `keurDocumenten` meldt een verschil met DOCUMENT.
19. **Hoe meet je kaarten en animaties?** In tien soorten tijd die overlappen, met één verdeling die wel optelt. Zie `docs/meten.md`.
20. **Tegenstrijdigheden gevonden?** Onder meer de grens van 90 seconden, zes berichten in de skill voor de weekfilm, een directe opening, losse stempels voor uitspraken, "bouw dan iets nieuws", poppetjes die zowel mochten als niet mochten, en twee grenzen voor een menselijk moment.
21. **Wat kostte onnodig tijd?** Twaalf documenten vooraf lezen, opleverbestanden met de hand maken, cijfers vergelijken die iets anders maten, en opnieuw renderen na een late tekstwijziging.
22. **Wat is sneller?** Lezen per stap, één opdracht voor de oplevering, controles vóór de render en geen uitleg meer over maten en kaarten.
23. **Hoe lang duurt een aflevering?** Waarschijnlijk 60 tot 90 minuten. De drie hele producties van MVP 4 duurden 68, 57 en 86 minuten. Daarvan is nu gemeten: de eerste stem bijna 5 minuten met downloaden erbij, een render 6 tot 9 en de controle een halve minuut. De planning van kaart en afwisseling komt erbij, het lezen wordt korter. MVP 7 meet het echt.

### Techniek

24. **Tests geslaagd?** Ja, alle 228, ook in een schone kloon. Ook de typecontrole slaagt.
25. **Nieuwe tests?** `naamplek` (namen), `kijktijd` (beeld, herhaling, menselijk moment, documenten) en `wegwijzer` (elk document en script waar een instructie naar wijst, bestaat). Nieuwe controles: DOCUMENT in de render, vragen over beeld, en de volledigheid van de oplevering.
26. **Oude afleveringen ongewijzigd?** Hun bestanden wel. Van zes zijn 24 beelden vergeleken, pixel voor pixel gelijk aan `main`.
27. **Visueel gecontroleerd?** De hele film met één beeld per seconde, de zeven proeven en acht proeven met namen.
28. **Alleen gemeten?** Geluid, luidheid, woordtijden, duur, beweging, overlap en de oudere afleveringen buiten de vergeleken beelden.
29. **Rendertijd en geheugen?** Nauwelijks anders. De film is ook 2,7 procent langer.
30. **Nieuwe afhankelijkheden?** Nee.
31. **Eenvoudiger of complexer?** Voor wie een film maakt eenvoudiger. De code is iets groter geworden.
32. **Nog handwerk?** `kantel` bij voertuigen en gebouwen, `uitsnedeVoor` en `focus` per clip, en de rand van een uitgeknipt portret.
33. **Volledig met wat er is?** Alles in deze film.
34. **Beperkingen?** Nieuwssites die een omgeving weigert, clips die niet op te halen zijn, en dat Claude niet kan luisteren.

### Vastlegging

35, 36. **Alles vastgelegd?** Ja, zover de lezer en ik konden vinden. Vijftig onderwerpen staan in het productieformat.
37. **De centrale waarheid?** `config/format.json` voor getallen, één document per onderwerp voor de uitleg, en het productieformat als index.
38, 39, 40. **Vanzelf, gecontroleerd, redactioneel?** Staat per onderwerp in het productieformat, met A, B en C.
41. **Nog afhankelijk van de chat?** Geen keuze die ik ken. Je smaak bij een nieuw soort beeld blijft van jou.
42. **Alles terug te vinden?** De lezer vond alles. Vijf stukken stonden niet in de leeslijst en zijn toegevoegd.
43. **Nog tegenstrijdigheden?** Geen bekende. Ik verwacht dat een praktijktest er nog een paar vindt.
44, 45. **Eén zin genoeg?** Op papier ja. Bewezen zijn installatie, aanmaken, stem, render, controles en blokkade. MVP 7 moet nieuwskeuze, feiten, beeld en smaak nog aantonen.

### News en Explainer

46. **Onafhankelijk?** Ja. Eigen skill, eigen instellingen en versienummers vanaf 101.
47, 48. **Onbedoelde invloed?** Niet gevonden in de geoefende samenvoeging. De beelden van beide formats zijn daarna niet vergeleken.
49. **Samen te gebruiken?** Kaart, camera, naamplaatsing, voorwerpen, stem, ondertitel, beeldregister en controles.
50. **Waar zijn conflicten?** `CLAUDE.md`, de skill, `docs/map-effects.md`, `docs/roadmap.md` en `scripts/bronnenlijst.ts`. De skill en het script zijn er bij gekomen door dit werk.
51. **Veilig samenvoegen?** Houd de korte teksten van deze tak en voeg alleen de formatkeuze toe. Houd bij `map-effects.md` beide kanten. Neem in `bronnenlijst.ts` `schermkop` van deze tak en de losse datum van de explainer. Draai `npm ci` en alle tests en vergelijk van elk format enkele beelden.
52. **Nog voorbereiding nodig?** Nee. De explainer hoort na het samenvoegen in `docs/ontwikkeling.md`.

### Eindoordeel

53. **Sterkste drie?** De kaart die echt iets uitlegt, echt beeld met een herleidbare bron, en één rustige stijl.
54. **Zwakste drie?** De afwisseling van onderwerpen, de computerstem bij gevoelige momenten, en clips van matige kwaliteit met logo's.
55. **Meeste journalistieke waarde?** Eén boodschap per bericht, met wat bewust wegblijft.
56. **Meeste visuele waarde?** Namen bij hun eigen land, daarna de langere thuiskomst.
57. **Achteraf anders?** Eerst de boodschap en pas dan de kaart en clips. Dat had MVP 6 tot en met 6.2 korter gemaakt.
58. **Onnodig ingewikkeld?** De 37 vormen en 17 effecten. Een weekfilm gebruikt er drie of vier. Laat ze staan, maar bouw er niets bij.
59. **Uitstellen?** 3D-steden, nieuwe vormen, andere stemmen en de ideeën na MVP 7 in de roadmap.
60. **Reden om niet te mergen?** Alleen jouw oordeel over de film. Technisch is er geen.
61. **Volwassen genoeg?** Voor conceptafleveringen ja. Voor publiceren zonder eindredacteur nee.
62. **Klaar voor MVP 7?** Ja, na de merge. Zorg dat de omgeving de nieuwssites toelaat.
63. **Grootste risico?** Beeld: toegang, herkomst en genoeg verschillende clips. Daarna een film die te lang wordt.
64. **Wat blijf jij beoordelen?** Hoe stem en geluid klinken, vertalingen, of een moment raakt, de keuze van onderwerpen en de rechten.
65. **Wat zou ik nog veranderen?** Eén van de vier oorlogsberichten inruilen voor Taiwan, en Cuba twee zinnen korter.

## Acceptatiecriteria

| Nr | Criterium | Oordeel | Toelichting |
| --- | --- | --- | --- |
| 1 | Visuele identiteit behouden | Geslaagd | |
| 2 | Schaal en vormgeving vastgelegd | Geslaagd | |
| 3 | Uitspraakkaarten en Cuba B automatisch | Gedeeltelijk geslaagd | De vorm en de regels gaan vanzelf. Of een nieuwe sessie op het goede moment kiest, blijkt in MVP 7 |
| 4 | Namen duidelijker geplaatst | Geslaagd | |
| 5 | Grafische tekortkomingen verbeterd | Gedeeltelijk geslaagd | De naam Havana valt over de werf. Beiroet staat 1,1 seconde deels achter de kop |
| 6 | Samenhang bewust beoordeeld | Geslaagd | |
| 7 | Nieuwskeuze breed en onafhankelijk | Nog niet aangetoond | De werkwijze ligt vast, maar er is geen nieuwe week mee gekozen |
| 8 | Beeldkeuze met afwisseling, mens en geluid | Gedeeltelijk geslaagd | Gedaan met bestaande clips, niet bij een nieuwe zoektocht |
| 9 | Niet te lang hetzelfde beeld | Gedeeltelijk geslaagd | Van ruim 9 naar 7,1 seconden. Ander beeld van de school was er niet |
| 10 | Documenten volgen de montage | Geslaagd | |
| 11 | Metingen duidelijk en eerlijk | Geslaagd | |
| 12 | Voorbeelden terug te vinden | Geslaagd | |
| 13 | Geen oude verslagen nodig | Geslaagd | |
| 14 | Alles in de repository | Geslaagd | |
| 15 | News en Explainer onafhankelijk | Gedeeltelijk geslaagd | Getest in een geoefende samenvoeging, zonder beelden te vergelijken |
| 16 | Oude afleveringen compatibel | Geslaagd | Voor 24 beelden uit zes afleveringen, de rest is alleen door tests gelezen |
| 17 | Geen nieuwe afhankelijkheden | Geslaagd | |
| 18 | Controles behouden of beter | Geslaagd | Eén grens is verruimd, alleen voor een menselijk moment, met reden en test |
| 19 | Publicatieblokkade werkt | Geslaagd | |
| 20 | Schone repository compleet | Geslaagd | Voor het voorbereiden van een aflevering |
| 21 | Onzekerheden beschreven | Geslaagd | |
| 22 | Evaluatie voor MVP 7 klaar | Geslaagd | |
| 23 | Gecommit en gepusht | Geslaagd | Tak `claude/mvp-6-3-productieformat` |
| 24 | Overzichtelijker en betrouwbaarder | Geslaagd | |
| 25 | Geen uitleg meer nodig | Nog niet aangetoond | Dat is precies wat MVP 7 test |

## Wat onzeker blijft

- De vertaling van de Iraanse minister is niet door een moedertaalspreker nagekeken, en één woord van Trump is niet zeker te verstaan.
- De toestemming voor alle clips en het portret van Trump staat open.
- Niemand van 14 tot en met 20 jaar heeft een film uit deze serie beoordeeld.
- `voorna` in maat `groot` valt buiten de veilige rand en de filmcontrole bekijkt daarvan alleen het eerste beeld.
- Niets controleert logo's die in een clip zijn gebrand.

## Later

De lijst staat onder Ideeën na MVP 7 in `docs/roadmap.md`. De eerste twee: een naam die uitwijkt voor een voorwerp, en een controle op ingebrande logo's.
