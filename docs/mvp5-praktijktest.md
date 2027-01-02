# MVP 5, praktijktest van de visuele regie

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

Gemaakt op 1 januari 2027. Dezelfde week van 11 tot en met 17 december 2026 als praktijktest 2 van MVP 4, met dezelfde vier berichten en bijna hetzelfde beeld, opnieuw geregisseerd. De oude film is `2026-12-17-wereldweek`, de nieuwe `2026-12-17-wereldweek-mvp5`. Wat er inhoudelijk anders is en waarom, staat in `redactie/2026-12-17-wereldweek-mvp5.md`. De nieuwe regels staan in `docs/visual-direction.md`.

## Wat de inventarisatie liet zien

- In de drie films van MVP 4 kwamen 6 van de 36 visuals, 2 van de 17 effecten en 2 van de 14 soorten geografische effecten voor. De techniek was er, de regie koos haar niet.
- Drie regels hielden dat in stand. Het format eiste video vanaf het eerste frame, de meting beloonde alleen grote vensters en `groot` was de gewone keuze voor nieuwsbeeld.
- Het kleinste venster voor een clip was 61 procent van de breedte en het gewone 92.

## Meting

Beide films zijn gemeten met `scripts/regie.ts`, `scripts/controle.py` en `scripts/schermcontrole.py` in dezelfde versie. Video telt in beide films alleen als er echt een clip te zien is.

| Onderdeel | MVP 4 | MVP 5 |
| --- | --- | --- |
| Totale duur | 88,3 s | 89,3 s |
| Eerste gesproken nieuwszin | 0,9 s | 0,9 s |
| Eerste zichtbare nieuwsclip | 0,0 s | 2,5 s |
| Echte video in de nieuwstijd | 72% | 60% |
| Totale tijd met video | 59,7 s | 50,4 s |
| Videofragmenten | 21 | 18 |
| Gemiddelde breedte van de video | 79% | 60% |
| Scherm bedekt zolang er video staat | 28% | 15% |
| Tijd met hero | 43,5 s | 3,1 s |
| Tijd met large | 16,2 s | 13,5 s |
| Tijd met standard | 0 s | 25,9 s |
| Tijd met compact | 0 s | 7,8 s |
| Tijd met alleen kaart | 11,5 s | 12,1 s |
| Kaartanimaties die iets uitleggen | 6 | 8 |
| Verschillende kaartanimaties | 4 | 7 |
| Verschillende visuals | 4 | 7 |
| Composities | 4 | 2 |
| Verschillende plekken en maten van beeld | 4 | 8 |
| Tijd met origineel geluid op de voorgrond | 7,4 s | 7,4 s |
| Originele uitspraken | 2 | 2 |
| Langst niets nieuws op de kaart | 8,4 s | 8,6 s |
| Problemen met zichtbaarheid op de kaart | 2 waarschuwingen, langste 2,0 s | 2 waarschuwingen, langste 1,1 s |
| Overlappende labels | 0 | 0 |
| Controles met fouten | 0 | 0 |
| Rendertijd | 289 s | 342 s |
| Hoogste geheugengebruik | 8,2 GB | 9,7 GB |

**Zo lees je dit.** Duur, breedte, bedekking, tijden en fouten zijn automatisch gemeten. Of een animatie iets uitlegt, telt het script op soort en is dus voor een deel een keuze van de redactie. Een camerabeweging, plaatsnaam, cirkel of rood land telt niet mee. Het aantal composities daalt omdat één nieuwe compositie vier maten en vijf plekken heeft. Rendertijden schelen per keer, want er liep soms ander werk naast. Meer animaties bewijzen niet dat een film beter is.

Het langste stuk zonder iets nieuws op de kaart valt in beide films rond een uitspraak van een betrokkene. In MVP 5 is dat de radio-oproep, en daar is het bewust.

De maten in de oude film zijn ingedeeld op breedte. Elk venster telt mee bij de maat die het dichtst bij zijn breedte ligt.

De twee waarschuwingen in MVP 5 gaan over hetzelfde moment. Belgrado en het fabrieksgebouw staan op 41,5 seconde 1,1 seconde deels achter de kop, terwijl de blik op de vuurbal ligt.

## Kaartanimaties met tijdcode

| Tijd | Bericht | Wat je ziet | Welke vraag het beantwoordt |
| --- | --- | --- | --- |
| 4,8 tot 7,3 s | Oekraïne | Twee rijen van tien bussen kruisen elkaar | Hoe groot is de ruil |
| 7,3 tot 12,9 s | Oekraïne | Raketten vallen op Kyiv | Wat gebeurde er, en waar |
| 23,6 tot 30,9 s | G20 | De lijn van Valdai naar Miami breekt | Waar was Poetin, en luisterde hij |
| 40,2 tot 50,3 s | Servië | Het fabrieksgebouw staat bij Belgrado | Waar is het |
| 43,7 tot 50,3 s | Servië | Het gebouw ontploft en blijft roken | Wat gebeurde er |
| 50,3 tot 59,7 s | Servië | Satellietbeeld van voor en na | Wat is er weg |
| 61,7 tot 66,3 s | Tankers | Vier schepen worden na elkaar geraakt | Waar, en hoe verspreid |
| 66,3 tot 69,9 s | Tankers | Vijf tankers varen door de enige uitgang | Waarom telt deze plek |

## De drie openingen

| Opening | Sterk | Zwak |
| --- | --- | --- |
| A, `titel` | Rustig, de titel staat het langst | Het nieuws begint pas na 1,35 s en het eerste beeld na 3 s. Op TikTok is dat veel |
| B, `snel` | De stem begint na 0,3 s | De titel is amper een halve seconde te lezen, dus een nieuwe kijker weet niet waar hij naar kijkt |
| C, `punten` | De vier plekken springen op de bol. Je ziet in één seconde dat er vier verhalen over de hele wereld komen | De cijfers 1 en 3 staan dicht bij elkaar als twee berichten in Europa spelen |

C is de voorlopige standaard. De keuze is gemaakt op losse beelden en reeksen, niet op een test met kijkers.

## Journalistieke bevindingen

Deze fouten zaten in de film van MVP 4 en kwamen door alle technische controles heen.

- **Verkeerde stad.** De lijn liep vanaf Moskou. Het Kremlin schrijft dat Poetin vanuit Valdai sprak.
- **Verkeerd verband.** De stem zei dat Von der Leyen Poetin toesprak. Volgens Merz was hij toen al weg. Het Kremlin noemt een ander moment, en ook dan hoorde hij haar volgens AFP niet.
- **Te sterk woord.** `Agreed` terwijl Rusland een voorwaarde stelde en Oekraïne positief reageerde.

Wat onzeker blijft, staat onder Journalistieke eindcontrole in het redactieverslag. Het gaat om de radio-oproep, de plek van de Mooni, de tekst van de slotverklaring en de datum van de foto van voor de ontploffing.

## De zesentwintig vragen

1. **Is de film beter?** Ja, op basis van wat Claude kan zien. De kaart vertelt nu mee en drie inhoudelijke fouten zijn weg. Of kijkers langer blijven, weet niemand tot hij is getoond. De prijs is minder en kleiner nieuwsbeeld, dus de film is minder direct dan de oude.
2. **Grootste zichtbare verbeteringen.** De kleinere vensters, Servië van kaart naar satelliet, en de tankers die door de enige uitgang varen.
3. **Welke opening?** C, `punten`.
4. **Is de kaart meer het middelpunt?** Ja. Video bedekt gemiddeld de helft minder scherm als hij er staat. De hoofdrol zit op 16 procent, onder het streven van 20.
5. **Zijn de vensters beter van maat?** Ja. Van gemiddeld 79 naar 60 procent breed.
6. **Is er genoeg echte video?** Net. 60 procent, aan de onderkant van wat gevraagd was. Meer kan alleen door kaartuitleg te schrappen.
7. **Genoeg kaartanimaties?** Acht, de onderkant van acht tot zestien. Meer zou in deze 89 seconden druk worden.
8. **Welke voegen het meest toe?** De vaarroute, het satellietbeeld van voor en na en de brekende lijn.
9. **Welke het minst?** De raketten op Kyiv. Ze laten zien wat de stem al zegt, en we kennen alleen de stad. De bussen zijn aardig maar klein.
10. **Wordt het ergens te druk?** Rond 62 tot 66 seconden. Vier inslagen, vier namen, een clip en een ondertitel in vier seconden.
11. **Waar heeft de kaart meer ruimte nodig?** Bij de bussen. Die hebben een halve seconde langer nodig om te lezen en te tellen.
12. **Waar moet de video groter?** Bij Poetin op het scherm in de zaal. Hij is smal en zijn gezicht is op een telefoon klein.
13. **Zijn de bibliotheken genoeg gebruikt?** Beter, van 4 naar 7 visuals en van 4 naar 7 soorten kaartanimatie. Het is nog steeds een klein deel.
14. **Wat blijft liggen?** Stromen, waarden per land, `versus`, spotlight, het stilgezette videobeeld en alle weerlagen. Bij deze vier berichten paste dat niet of ontbraken de cijfers.
15. **Zijn de overgangen afwisselender?** Ja, drie soorten met elk een eigen geluid. Hoe dat klinkt, kan Claude niet beoordelen.
16. **Sterkste bericht.** Servië. Kaart, ooggetuige, schade en satelliet bouwen op elkaar voort.
17. **Zwakste bericht.** De G20. Het is beter te volgen, maar het blijft praten over praten, met veel tekst aan het eind.
18. **Waar haken kijkers af?** Rond 14 tot 17 seconden bij de drie data, rond 36 tot 40 seconden bij het artikel, en in de radio-oproep als het geluid uit staat.
19. **Journalistieke fouten of onzekerheden?** Zie hierboven.
20. **Wat kon Claude niet beoordelen?** Hoe stem en geluid klinken, of de beweging soepel voelt op een telefoon, en hoe jongeren reageren. Alles is beoordeeld op losse beelden, reeksen en metingen.
21. **Wat is blijvend?** De opening, de vier maten, de drie rollen, het regieplan, de soorten overgang met hun geluid, de controle op herhaling, de journalistieke eindcontrole en de meting.
22. **Wat is alleen voor deze film?** De vijf camerastanden met de hand, drie in Servië, één in Oekraïne en één in de Golf, de plek en het aantal van de bussen, en de tekst.
23. **Kan een nieuwe sessie dit herhalen?** De vorm wel, want die wordt afgedwongen. De kwaliteit is niet bewezen. Het kiezen van een goede kaartanimatie blijft een oordeel en kostte hier het meeste werk. Dat moet een nieuwe sessie nog laten zien.
24. **Grootste beperking.** Claude hoort en ziet de film niet zoals een kijker. Daarna komt dat voorwerpen van bovenaf slecht te herkennen zijn, waardoor de camera vijf keer met de hand is gezet. In de film van MVP 4 was dat nul keer.
25. **Is er eerst nog techniek nodig?** Nee.
26. **Advies voor MVP 6.**
    1. Maak eerst een volledig nieuwe week in een nieuwe sessie, met alleen de korte opdracht.
    2. Laat vijf tot tien jongeren de film op een telefoon zien en vraag wat ze onthielden en waar ze wilden wegklikken.
    3. Laat de automatische camera zelf kantelen als er een voorwerp op de kaart staat.
    4. Schrijf minder tekst per bericht, zodat een kaartanimatie een seconde langer kan staan.
    5. Regel een vaste route voor toestemming. Zonder die route kan geen enkele film online.
