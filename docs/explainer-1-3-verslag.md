# Explainer 1.3: de eerste volledige film in B3

**Historisch** verslag, geen regel. Wat nu geldt, staat in `docs/explainer.md` en de documenten die daar genoemd worden.

Gemaakt op 2 januari 2027. De film beantwoordt "Why did the US attack Venezuela?" in 119,0 seconden. Feiten, bronnen, storyboard en de vier toetsen staan in `redactie/explainer-venezuela.md`, de inhoud in `src/atelier/inhoud/film-venezuela.json`. De film is een intern concept: van geen enkel fragment is de toestemming rond, en `--publicatie` weigert.

**Wie heeft gekeken.** Claude heeft de film beoordeeld met losse beelden, twee beelden per seconde over de hele film, en tien per seconde bij overgangen. Het geluid is gemeten en met spraakherkenning nagelezen. Niemand heeft de film op normale snelheid afgespeeld of beluisterd. Of kijkers langer blijven, is niet gemeten en niet te voorspellen.

## Meting

| | 1.2, twee proefscènes samen | 1.3, hele film |
| --- | --- | --- |
| Duur | 76,7 s | 119,0 s |
| Centrale vraag uitgesproken | na ongeveer 5 s, als los "Why?" | na 1,9 s, en in beeld vanaf het eerste beeld |
| Woorden van de verteller | 157 | 278 |
| Spreeksnelheid | 158 en 178 per minuut | 177 per minuut |
| Echt beeld | 17,5 s, 23 procent | 58 s, 49 procent |
| Uitspraken met eigen stem | 1 | 4, samen 14,2 s |
| Grafische geluidseffecten | 12 | 28 |
| Rekentijd definitieve render | 2283 s, 30 s per seconde film | 1436 s, 12 s per seconde film |

De twee proefscènes en een hele film zijn geen gelijke dingen. Vergelijk daarom vooral dezelfde passages:

| Passage | 1.2 | 1.3 | Wat er veranderde |
| --- | --- | --- | --- |
| Van de bol naar Caracas | 5,1 s | 5,0 s | Even lang, maar nu met het hele land, de hoofdstad en drie doelen |
| Naar New York | 3,4 s | 1,5 s | De lijn tekent zich terwijl de camera al reist |
| Echte pomp naar tekening en ondergrond | 5,6 s | 2,3 s | Snede op dezelfde stand, de diepte in op het woord "syrup" |
| 17 procent van de reserves | 4,3 s | 4,0 s | De vaten staan er meteen |
| 1 procent van de productie | 5,4 s | 3,4 s | De tweede groep komt op tijdens de zin |
| De bewegende grafiek | 10,9 s | 8,6 s | Inclusief het overzicht van alle jaren, dat in 1.2 ontbrak |
| Samen | 34,7 s | 24,8 s | 29 procent korter |

| Tempo van 1.3 | |
| --- | --- |
| Nieuwe onthullingen, met de hand benoemd | 65, een per 1,8 s |
| Waarvan een andere wereld of een ander standpunt | 41, een per 2,9 s |
| Soorten | 27 nieuwsbeeld, 18 3D, 15 grafiek, 5 kaart |
| Wissels tussen echt en getekend | 17 |
| Clips | 20 en één foto, gemiddeld 2,8 s, de langste 6,9 s |
| Omgevingsgeluid | 11,4 s, waarvan 1,3 s zonder stem |
| Bewuste rust | 4 momenten |
| Langste stuk zonder iets nieuws | 3,7 s, als Trump begint te spreken |
| Luidheid en piek | −14,1 LUFS, −1,7 dBFS |
| Flitsen | hooguit 3 per seconde, bij de afdaling naar Caracas |

**Automatisch gemeten:** tijden, woorden, geluid, flitsen, aandeel beeld. **Mensenwerk:** wat als onthulling telt, wat groot is, en of rust bewust is.

## Keuzes

- **Opening.** Drie varianten zijn als montage gemaakt. Gekozen is de vraag op het nieuwsbeeld. Beginnen met Trumps eigen woorden of met het raadsel 17 en 1 procent is misschien pakkender, maar stuurt de kijker al in de eerste seconden naar olie als antwoord.
- **Het antwoord wijst geen winnaar aan.** Officieel een arrestatie, in Trumps woorden ook olie en macht. Over het gewicht zijn deskundigen het oneens.
- **De betwiste reserves** staan apart: 17 procent is een opgave van Venezuela, en sommige deskundigen denken aan een derde daarvan.
- **Bewust weggelaten:** de precedenten, de juridische gronden in detail, het politieke vervolg in Caracas, Cuba, de oliebedrijven, fentanyl, en alles wat één bron had en niet nodig was.

## Herbruikbaar gemaakt

`src/atelier/b3/` heeft nu een telveld voor elk voorwerp, een betwist deel, een vloot, sokkels, een document met stift, een uitspraakvenster, een grafiek met overzicht, en de overgang van echt beeld naar doorsnede als recept. De index staat in `docs/explainer-technieken.md`. Nieuw in de route: ankers op woorden (`anker.ts`), de keuring met tempometing (`filmkeuring.ts`), `scripts/film.ts`, `scripts/filmoplevering.py`, `scripts/flitsen.py`, hervatbaar renderen en een publicatieblokkade voor films.

## Kan een nieuwe sessie dit zelf?

Een tweede Claude kreeg een schone kopie en alleen de zin "Maak een aflevering van The World Explained over hoe een kerncentrale werkt." In ongeveer zes minuten koos hij zelf het juiste format, de stijl en de stem, en maakte hij een werkende proef van 15 seconden met een eigen 3D-scène in de huisstijl. Hij vond ook tien gaten, zoals een begin dat andere films brak, opleveropdrachten die niet voor films werkten, een zwakke publicatieblokkade en uitleg die alleen in de Venezuela-code stond. Die zijn daarna opgelost. Het begin, de stem, het register en de blokkade zijn opnieuw getest in een tweede schone kopie.

**Bewezen:** de regels zijn te vinden en de techniek werkt. **Niet bewezen:** dat een verse sessie zelf een goed onderzocht, goed geschreven en goed geregisseerd verhaal van twee minuten maakt. De nieuwe handleiding `docs/explainer-film-schrijven.md` is nog door niemand anders gebruikt.

## Tests en het nieuws

| Wat | Uitkomst |
| --- | --- |
| Geteste code | `npm test`, 233 van 233, en de typecontrole |
| Berekende uitvoer van het nieuws | 29 afleveringen, 320 uitkomsten, gelijk aan vóór de explainer |
| Opnieuw gerenderde nieuwsvideo's | Geen. Dat de beelden gelijk zijn, is dus afgeleid en niet bekeken |
| De proefscènes van 1.2 | De films en de commit zijn bewaard. Opnieuw renderen geeft iets andere beelden, want de gedeelde voorwerpen zijn verfijnd |

**Samenvoegen.** Het nieuws staat inmiddels als MVP 6.3 op `main`. Zes bestanden botsen: de skill `nieuwe-aflevering`, `CLAUDE.md`, `docs/map-effects.md`, `docs/roadmap.md`, `scripts/bronnenlijst.ts` en `scripts/render.ts`. In een weggegooide proef, met bij elke botsing de regel van `main`, slaagden 270 van 271 tests, ook alle filmtests. Daarna waren er drie typefouten in de twee scripts en één verouderde afleveringenlijst in de documentatie. Die vragen handwerk, want de regels voor de explainer in die scripts moeten blijven. Ook `src/ondertitels.ts` is op `main` veranderd, en de film gebruikt dat bestand. Render na het samenvoegen dus een paar beelden opnieuw.

## Tijd

Van de eerste opdracht tot de oplevering ruim twee uur, afgelezen van bestandstijden. Onderzoek, beeld en bouwen liepen door elkaar en zijn niet apart geklokt.

| Onderdeel | Gemeten |
| --- | --- |
| Onderzoek, beeldkeuze, tekst en eerste proefstem, met overlap | ongeveer 30 minuten |
| Bouwen, proefbeelden en verbeteren, met overlap | ongeveer 45 minuten |
| Twee volledige snelle previews | 668 s en 655 s |
| Definitieve render | 1436 s, met ander werk ernaast |
| Herstel van 3,6 seconden film | 278 s |
| Geheugen en tokens | niet gemeten |

De olie- en vatenscènes, de afdaling naar Caracas en de grafiek kosten het meest: 130 tot 220 seconden per twee seconden film en per browser. Nieuwsbeeld kost er ongeveer 12. Een halve schaduwkaart scheelt een derde en was op dertien beelden niet te zien.

## Vijftig antwoorden

Meting is gemeten, oordeel is van Claude.

**Tempo en kijkerservaring**

1. **Dynamischer dan 1.2?** Ja, gemeten: dezelfde passages zijn samen 29 procent korter en er is twee keer zo veel echt beeld. Of het ook zo voelt, is aan jou.
2. **Welke animaties zijn versneld?** De lijn naar New York, de overgang van de pomp naar de grond, de tweede groep vaten en de grafiek.
3. **Welke camerabewegingen zijn korter?** New York van 3,4 naar 1,5 seconde en de afdaling onder de grond van ruim 4 naar ongeveer 1. De vlucht naar Caracas is niet korter.
4. **Waar zit meer informatie per seconde?** De opening, met drie tegengestelde beelden in 7,5 seconden, en de grafiek, met ontslagen, torens, sancties en het totaal in 8,6.
5. **Wat is bewust rustiger?** De familie van Rosa González, Trumps citaat over olie, het overzicht van de grafiek en de twee deskundigen.
6. **Moet de kijker ergens onnodig wachten?** Op drie plekken een beetje. Na "January 3rd, 2026" blijft de kaart ruim een seconde staan. Rubio staat bij zijn eerste optreden vijf seconden hetzelfde in beeld, en het VN-document ook ongeveer vijf.
7. **Hoe snel is de vraag duidelijk?** Ze staat er vanaf het eerste beeld en is na 1,9 seconde uitgesproken.
8. **Hoe groeit de nieuwsgierigheid?** Officiële reden, dan iets dat niet past. Later 17 procent tegenover 1, met "How is that possible?". Daarna "Is the oil really there?" en "Which reason mattered most?". Elke vraag krijgt antwoord.
9. **Wat is beter in de eerste vijf seconden?** Geen titel vooraf, de vraag op het echte beeld, en na twee seconden al het halve antwoord.
10. **Waar haken kijkers misschien af?** In het oliedeel rond 1:02 tot 1:14, met de meeste cijfers achter elkaar. Twee proeflezers, allebei een taalmodel, noemden dat zelf ook.

**Stem en geluid**

11. **Spreeksnelheid?** 177 woorden per minuut, zonder digitale versnelling.
12. **Is het script directer?** Ja, oordeel. Gemiddeld ruim zeven woorden per zin.
13. **Welke effecten?** Lucht bij snelle camera's, tikken bij namen, een lage toon bij kerncijfers, papier en stift bij documenten, metaal bij de vaten, water bij de schepen, een stijgende of dalende toon bij opbouw en verlies. Samen 28, allemaal zelf opgewekt.
14. **Hoeveel omgevingsgeluid?** 11,4 seconden, waarvan maar 1,3 zonder stem. Dat is weinig.
15. **Waar zwijgt de stem bewust?** Bij de familie van Rosa, tijdens de vier uitspraken, na de grafiek en na de deskundigen.
16. **Beperkingen in het geluid?** Alleen gemeten, niet beluisterd. Veel clips hebben een commentaarstem of muziek van de zender en zijn daarom stil. De computerstem blijft vlak bij emotie.

**Grafische kwaliteit**

17. **Is B3 overal toegepast?** Ja. Een test bewaakt kleur, letter en schaduw.
18. **Sluit het aan op The World This Week?** Ja, oordeel: zelfde kaart, letters, ondertitel, rood en ORBIT. De opening op donker nieuwsbeeld is het minst herkenbaar.
19. **Is de 3D professioneler?** Ja op pomp, schip en mensen. De sokkels en handboeien zijn nog kaal.
20. **Is de overgang van echt naar 3D beter?** Korter en op dezelfde stand. Het blijft een andere machine, en dat zie je aan de kleur.
21. **Zijn de vaten duidelijk?** Ja. Elk beeld zegt eerst wat honderd vaten zijn, met jaar en bron.
22. **Is de grafiek leesbaar?** Nu wel, door het overzicht aan het eind. De jaartallen op de vloer zijn op een telefoon te klein.
23. **Alles herkenbaar op telefoonformaat?** Koppen, cijfers en voorwerpen wel, bekeken op 360 bij 640. Bronregels en noten zijn klein. De aanklacht is leesbaar maar schuin.
24. **Wat is herbruikbaar?** Zie Herbruikbaar gemaakt.

**Journalistiek**

25. **Is de vraag beantwoord?** Zover de bronnen gaan. Het antwoord is eerlijk en daardoor minder bevredigend dan één reden.
26. **Is de olie-uitleg compact?** Redelijk. Met 32 seconden is het het langste hoofdstuk, 27 procent van de film.
27. **Feiten, verklaringen en motieven gescheiden?** Ja, met "officially", "is accused of", "in Trump's own words" en "some experts say", ook in beeld.
28. **Onzekerheid over reserves?** Ja. "Claims" en "it says" bij 17 procent, en daarna de lagere schatting.
29. **Wat is weggelaten?** Zie Keuzes.
30. **Wat is niet bevestigd?** Ongeveer 80 doden is een schatting. De 75 procent naar China steunt op één bron. De vertaling van Rodríguez is eigen werk. De precieze plek van de eerste clip is niet zelf gecontroleerd. Van de keukenbeelden is niet zeker dat het Rosa's eigen huis is. "Some experts" en "others" steunen op een paar namen.
31. **Klopt de tijdlijn?** Ja. De grafiek toont ontslagen rond 2003, dalende torens vanaf 2014 en sancties in 2019. Er staat bij dat iets in die jaren gebeurde, niet dat het de enige oorzaak was.
32. **Te volgen zonder voorkennis?** Twee proeflezers vertelden het verhaal goed na. Dat waren geen mensen.

**Techniek**

33. **Productieduur?** Ruim twee uur.
34. **Previews?** Ongeveer elf minuten per volledige preview.
35. **Definitieve render?** 23 minuut 56, plus 4 minuut 38 voor één verbetering.
36. **Wat kost de meeste rekentijd?** Schaduw in scènes met veel voorwerpen.
37. **Wat is hergebruikt?** Stem, ondertitel, atlas, ORBIT, huisstijl, stadsmodel, jaknikker, vaten, grafiek en boortorens.
38. **Wat is echt nieuw?** Zie Herbruikbaar gemaakt.
39. **Hoeveel tests?** 233, waarvan 13 voor films.
40. **Welke regressiecontroles?** 320 berekende uitkomsten van 29 nieuwsafleveringen.
41. **Gevolgen voor het nieuws?** Geen gevonden. Er is geen nieuwsvideo opnieuw gerenderd.
42. **Conflicten?** Zes bestanden, zie Samenvoegen.

**Herbruikbaarheid**

43. **Wat ligt vast?** B3, de stemmen, ORBIT, tempo, duur, aandeel beeld en de publicatieblokkade.
44. **High-retention?** `docs/explainer-regie.md`, de getallen in `config/explainer.json` onder `film`.
45. **Stem en geluid?** `docs/explainer-regie.md`, `docs/explainer-film-schrijven.md`, `config/stemmen.json` en `docs/audio-branding.md`.
46. **Journalistiek?** `docs/explainer-editorial.md`.
47. **Grafische technieken?** `docs/explainer-technieken.md` en `docs/explainer-stijl.md`.
48. **Wat staat alleen nog in de chat?** Jouw oordeel over deze film. De bladen met vergelijkingen zijn met losse scripts gemaakt en zitten niet in de repository. De nieuwsfragmenten staan er bewust niet in, dus opnieuw renderen vraagt die bestanden.
49. **Kan een nieuwe sessie het zelf?** Technisch ja. Een conceptfilm waarschijnlijk. Van deze kwaliteit zonder hulp is niet bewezen.
50. **Wat moet de praktijktest bewijzen?** Eigen onderzoek en script, een onderwerp zonder kaart, een nieuwe 3D-vorm zonder Venezuela als voorbeeld, en de beeldkeuze.

## Wat beter kan

1. Het oliedeel nog 4 tot 6 seconden korter, of halverwege een mens laten zien.
2. Meer geluid van de plek zelf, minstens drie keer een volle seconde zonder stem.
3. Een ander beeld van Rubio, zodat hij niet twee keer hetzelfde in beeld staat.
4. Het antwoord met de sokkels rijker, want het is het belangrijkste beeld en het kaalste.
5. Grotere jaartallen in de grafiek.
6. De twee clips met de minste zekerheid vervangen of bevestigen.
7. Zelf kijken en luisteren, liefst met een paar jongeren erbij.
