# MVP 5.1, praktijktest

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

Gemaakt op 1 januari 2027. De week van 11 tot en met 17 december 2026 voor de derde keer, als `2026-12-17-wereldweek-mvp5-1`. De vier berichten, de volgorde, de tekst en de stem zijn gelijk aan MVP 5. Wat verschilt, is de montage. De versies van MVP 4 en MVP 5 zijn niet veranderd.

## Uitkomst

De film is rustiger. Het videovenster beweegt niet één keer meer en staat op één plek, middenonder. Clips wisselen met een gewone snede. Liggend beeld is gemiddeld 77 procent van het scherm breed en nooit smaller dan 72.

Daar staat iets tegenover. Er is 4,4 seconde minder video dan in MVP 5, want de bussen en de satellietvergelijking kregen het hele scherm. De film komt op 54 procent en het streven is 60.

## Meting

Alle drie de films zijn gemeten met `node scripts/regie.ts`, met de maten van nu. De cijfers van MVP 4 en 5 wijken daarom af van het vorige verslag.

| Onderdeel | MVP 4 | MVP 5 | MVP 5.1 |
| --- | --- | --- | --- |
| Totale duur | 88,3 s | 89,3 s | 89,5 s |
| Opening | Venster vanaf het eerste frame | `punten`, variant C | `titel`, variant A |
| Eerste nieuwsclip | 0,0 s | 2,5 s | 3,0 s |
| Videoaandeel nieuwstijd | 72% | 60% | 54% |
| Aantal videofragmenten | 21 | 18 | 17 |
| Gemiddelde videobreedte | 79% | 60% | 72% |
| Gemiddelde breedte liggende video | 73% | 65% | 77% |
| Smalste liggende video | 61% | 50% | 72% |
| Scherm bedekt als er video staat | 28% | 15% | 19% |
| Tijd compact | 9,8 s | 33,7 s | 0,0 s |
| Tijd standaard | 6,4 s | 13,6 s | 21,9 s |
| Tijd groot | 14,0 s | 0,2 s | 24,1 s |
| Tijd hero | 29,5 s | 2,9 s | 0,0 s |
| Bewegende formaatwisselingen | 0 | 3 | 0 |
| Bewegende positiewijzigingen | 0 | 2 | 0 |
| Clip direct erna in een ander venster | 9 | 6 | 1 |
| Sneden binnen hetzelfde venster | 5 | 4 | 8 |
| Venster verschijnt, zonder clip ervoor | 7 | 8 | 8 |
| Betekenisvolle kaartanimaties | 6 | 8 | 8 |
| Verschillende kaartanimaties | 4 | 7 | 7 |
| Alleen kaart in beeld | 11,5 s | 12,1 s | 20,7 s |
| Origineel geluid in uitspraken | 7,4 s | 7,4 s | 7,4 s |
| Waarschuwingen over zichtbaarheid | 2 waarschuwingen, langste 2,0 s | 2 waarschuwingen, langste 1,1 s | 4 waarschuwingen, langste 1,0 s |
| Labels over elkaar | 0 | 0 | 0. Wel vallen Dubai en Qatar bij de radio half achter het venster |
| Fouten in de automatische controle | 0 | 0 | 0 |
| Rendertijd | 289 s | 342 s | 343 s |

**Zo lees je de beweging.** MVP 5 had vijf bewegende wissels op drie momenten, want maat en plek veranderden twee keer tegelijk. Zes keer sprong het beeld naar een ander venster. Samen maakten die de montage onrustig. In 5.1 is er één sprong over, op 77,6 seconde, van de vierkante radioclip naar een staande clip van de Mooni.

Of iets een betekenisvolle kaartanimatie is, telt het script met een vaste lijst. Een samenhangende groep schepen telt als één. De vier waarschuwingen gaan allemaal over de eerste seconde van het bericht over de tankers, als de kop nog over het noorden van de Golf staat.

## Wat er per bericht veranderde

- **Oekraïne.** Eén venster met de vrijgelaten soldaten van beide kanten. Het gaat helemaal weg voor de bussen, die nu alleen in beeld staan. Ze zijn niet groter geworden. Er staat nu `1 BUS ICON ≈ 100 PEOPLE`. De inslag in Kyiv komt terug in hetzelfde venster.
- **G20.** De zaal, Poetin op het scherm en Poetin dichtbij wisselen in één venster. Von der Leyen krijgt het grote venster en daarbij beweegt niets op de kaart.
- **Servië.** De fabriek ontploft op de kaart en zeven tienden van een seconde later begint het echte beeld. Dat venster blijft negen seconden staan, met vier clips. De twee satellietbeelden vullen nu het hele scherm, met een scheidingslijn ertussen.
- **Tankers.** Het brandende schip blijft de hele eerste zin staan. De tankers op de vaarweg zijn groter en varen sneller. Bij de radio staat alles stil.

Het oude paar luchtfoto's van Euronews is uit de film. De opname van ervoor had geen datum en liet zomergroen zien. De twee opnamen van Sentinel-2 zijn van dezelfde satelliet, liggen precies op elkaar en hebben allebei een datum.

Titel en CONCEPT staan in een smalle balk boven het beeld. Het merk staat zo bij elk fragment apart en bedekt niets meer.

## Journalistieke onzekerheden

| Punt | Stand |
| --- | --- |
| Slotverklaring van de G20 | **Opgelost.** De tekst staat bij [het Witte Huis](https://www.whitehouse.gov/presidential-actions/2026/12/doral-declaration/) en is nagelezen. Het woord Ukraine komt er niet in voor. Er staat alleen iets over `ongoing wars and conflicts` en over scheepvaart op de Zwarte Zee |
| Datum van de satellietbeelden | **Opgelost.** Alleen de gedateerde opnamen van 21 november en 13 december zijn nog te zien |
| Radio-oproep van de Mulberry | **Deels.** [Riviera](https://www.rivieramm.com/news-content-hub/three-missing-after-tankers-hit-in-wave-of-attacks-across-the-middle-east-gulf-90907) meldt op gezag van Marisks drie vermisten en brand in de machinekamer van dat schip. De inhoud van de oproep klopt daarmee. Dat de opname echt van dat schip komt, is niet bevestigd. De positie op het scherm ligt ruim 200 kilometer van de gemelde plek. In beeld staat `Not independently verified` en de stem zegt `reportedly` |
| Plek van de Mooni | **Waarschijnlijk Fujairah.** Riviera schrijft dat op gezag van Vanguard. Reuters noemde bij het beeld Basra. De twee zijn niet met elkaar te rijmen, dus de film noemt geen plek bij dit schip |
| Wanneer Poetin de verbinding verbrak | **Open.** Merz en het Kremlin spreken elkaar tegen. Beide lezingen zeggen dat hij Von der Leyen niet hoorde, en meer zegt de film niet |
| Kaart of werkelijkheid | Bussen en vaarweg hebben een label. De fabriek en de raketten hebben er geen, want de vorm is duidelijk een tekening |

De stand is die van 17 december. Het dodental in Servië liep later op.

## Blijvend vastgelegd

| Keuze | Waar |
| --- | --- |
| Opening `titel` als enige opening voor nieuwe afleveringen | `config/format.json`, versie 4 |
| Geen venster in de eerste twee seconden | `vensterVrij`, zoals in versie 3 |
| Maten van 62, 72, 82 en 90 procent, met 72 als standaard | `vensters.breedte` en `vensters.maat` |
| Middenonder als vaste plek | `vensters.plek` |
| Staand beeld hooguit 42 procent van het scherm hoog | `vensters.hoogte` |
| Hooguit één bewegende wissel van maat en één van plek per bericht | `vensters.perBericht`. De render stopt op meer, tenzij er een `uitzondering` met reden staat |
| Eén venster per reeks, met `knippen` | `vensterloop` in `src/visuals/kaartruimte.ts` controleert het |
| Titelbalk boven het beeld | `vensters.titelbalk` |
| Rust bij een uitspraak | `docs/visual-direction.md` onder Rust |

`scripts/nieuw.ts` begint vanzelf met versie 4. Een clip zonder `maat` en `plek` staat op 72 procent, middenonder.

**Tegenstrijdige regels die weg zijn.** `docs/video-first.md` vroeg om een andere plek na drie gelijke vensters. Het overzicht stelde dezelfde vraag. De streefverdeling over vier maten, de breedtes van 50 en 65 procent en `punten` als standaard zijn ook weg.

**Een controle is aangepast.** `src/ritme.ts` vond de radio-oproep te stil, omdat er 7,2 seconden niets nieuws kwam. Een betrokkene die begint te praten, telt nu als iets nieuws. Jij noemde die rust vooraf goed. Een lange stille clip zonder uitspraak wordt nog steeds afgekeurd.

## Controle

- Alle 168 tests zijn goed. `controle.py` en `schermcontrole.py` geven geen fouten en `beweging.py` vindt geen stil stuk.
- De eerste volledige render had wel een fout. Van 67,6 tot 69 seconden bewoog alleen de ondertitel. De schepen zijn daarom groter gemaakt en varen sneller. De grens van de controle is niet veranderd.
- MVP 4 is op acht en MVP 5 op tien momenten opnieuw gerenderd met de nieuwe code. Alle beelden zijn pixel voor pixel gelijk.
- Een publicatieversie wordt nog steeds geweigerd zolang er toestemming ontbreekt.
- `scripts/nieuw.ts` is in een lege map geprobeerd. Een nieuwe week krijgt versie 4, opening `titel` en de stem Fenrir.

## Oordeel

1. **Rustiger dan MVP 5?** Ja. Vijf bewegende wissels werden er nul en zes sprongen werden er één.
2. **Groot genoeg op een telefoon?** Ja, op 360 bij 640 pixels zijn gezichten en handelingen te herkennen. Het brandende schip blijft klein, omdat het van ver is gefilmd.
3. **Verhouding tussen kaart en video?** Beter. De kaart is ook tijdens video voor ongeveer 80 procent vrij.
4. **Opening A de standaard?** Ja, en het format laat geen andere toe.
5. **Formaatwisselingen verdwenen?** Drie van de drie.
6. **Positiewijzigingen verdwenen?** Twee van de twee.
7. **Sterke kaartanimaties behouden?** Alle acht.
8. **Video nog te klein?** De brandende tanker van 62 tot 66 seconden is het krapst.
9. **Video te groot?** Nee. In Servië bedekt het venster wel een deel van het stadje.
10. **Te veel tegelijk?** Van 62 tot 66 seconden. Vier inslagen, vier namen, een kop en een clip volgen elkaar snel op.
11. **Onzekerheden?** Twee opgelost, twee deels en één open. Zie de tabel.
12. **Blijvend?** Alles uit de tabel hierboven.
13. **Tegenspraak over?** Geen gevonden in de bestanden die een nieuwe aflevering leest. Oudere verslagen noemen de oude maten nog, want die beschrijven hun eigen film.
14. **Niet te beoordelen?** Hoe de stem en het geluid klinken, of de beweging prettig voelt en hoe jongeren kijken. Claude zag reeksen van losse beelden en metingen.
15. **Geschikt als vaste productieversie voor concepten?** Ja, voor conceptafleveringen.
16. **Kan een nieuwe sessie dit met één opdracht?** De vorm wel, want die wordt afgedwongen. Of de kwaliteit ook lukt, is nog niet bewezen. Deze film had twee eerdere versies als voorbeeld.

**Drie punten die nog nodig zijn.**

1. Maak een nieuwe week in een nieuwe sessie met alleen de korte opdracht. Dat is de enige echte proef van het template.
2. Houd de duur onder de 88 seconden door in de tekst te schrappen. Opening A kost een halve seconde en deze film zit tegen de grens van 90.
3. Regel een vaste route voor toestemming. Geen enkel nieuwsbeeld is vrijgegeven.
