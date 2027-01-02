# De stijl van The World Explained

Hoe een explainer eruitziet, en waarom dat hetzelfde merk is als The World This Week. De basis staat in `docs/themas.md` en `src/themas/nos/tokens.ts` en geldt voor beide formats. Hier staat alleen wat een explainer daarbovenop doet. Regie en verhaal staan in `docs/explainer-regie.md`.

**B3 is de vaste stijl van elke explainer.** De gebruiker keurde haar op 2 januari 2027 definitief goed. Ze geldt vanzelf, dus vraag er niet naar en maak geen stijlvarianten. `config/explainer.json` noemt haar, `scripts/explainer.ts` zet een nieuwe film er meteen in. Stijl B1 en de donkere B2 zijn gestopt en staan alleen nog in de code om oude proeven te kunnen renderen.

Wat met **Later** is gemerkt, is een idee. Bouw het niet zonder vrijgave.

## Het merk in één alinea

Een kijker herkent de maker aan zes dingen die in elke scène gelijk zijn: de lichte achtergrond `#F7F8F9`, zwarte koppen in Inter, één rood `#DF0019`, lichtblauw water met wit land, witte labels met zwarte letters, en de ondertitel op zijn vaste plek. De rest mag per onderwerp verschillen. Haalt een scène er twee of meer weg, dan is het een ander programma. Dat gebeurde in versie 1.1, zie onderaan.

## Kleur en letters

Kleuren, lettermaten, zones en schaduw komen uit `tokens.ts`. Typ nooit een eigen kleurcode in een scène.

Extra kleuren staan in `B3` in `src/atelier/b3/licht.ts`.

| Kleur | Betekenis |
| --- | --- |
| Rood | De informatie waar het nu om gaat: het aandeel, de plek, de lijn, het vraagteken. Nooit versiering, nooit een hele machine |
| Gedempt blauwgrijs, vier tinten | Voorwerpen. Het hoofdvoorwerp is het donkerst |
| Zand, lichtgrijs en blauwgrijs | Aardlagen |
| Zacht groen | Begroeiing |
| Bijna zwart en amber | Zware en lichte olie |
| Geel | Alleen een helm, zodat een mens op afstand leesbaar is |

- Een kop is zwart met een gewicht van 750 tot 800, strak gespatieerd. De laatste `?` van een vraag is rood. Op donker nieuwsbeeld zijn letters en vraagteken wit.
- Een kerncijfer is groot en rood. Erboven staat waarvan het een deel is, met het jaar. Eronder staat in gewone taal wat het betekent, en de bron klein in grijs.
- **Geen schaduw achter letters.** Witte letters staan alleen op echt beeld.
- Zet tekst direct op de achtergrond als die rustig is. Een wit vlak is er alleen voor een label op de kaart of op een druk oppervlak.
- Een cijfer in beeld is altijd het echte cijfer. Het telt niet op.

## Licht, schaduw en materiaal

- De vloer is de achtergrond. Er is geen horizon, lucht of wolk. Een voorwerp staat op zijn eigen schaduw.
- Eén zon van linksboven voor, een witte studio als omgeving, een zachte slagschaduw in blauwgrijs op ongeveer 20 procent en een smalle contactschaduw in hoeken en naden.
- Geen filmfilter, geen lensvlek en geen scherptediepte. Kleuren onder 82 procent helderheid blijven exact wat ze in de tokens zijn.
- Materialen maak je met `stof(kleur, 'lak' | 'metaal' | 'mat' | 'rubber')` en `glasstof()`. Ze verschillen alleen in ruwheid en glans.
- Een vorm krijgt afgeronde randen, echte verbindingen en kloppende draaipunten. Weglaten mag, een verkeerd scharnier niet.
- Textuur is zo fijn dat je hem op een telefoon voelt en niet ziet.

Bekijk eerst wat er al is: `node scripts/atelier.ts b3-voorwerpen --beelden 0`.

## Beweging

Tempo, montage en wanneer de camera beweegt, staan in `docs/explainer-regie.md`. Voor de vorm van een beweging geldt:

- Snel vertrekken en zacht landen. Geen veer, geen stuiter en geen schok.
- Reis binnen één ruimte liever dan te knippen. Knip hard tussen echt beeld en tekening.
- Laat vormen in elkaar overgaan als ze op elkaar lijken.
- Houd een leeg beeld tijdens een reis onder een halve seconde.
- Controleer een beweging met opeenvolgende beelden op begin, versnelling en eind.

## Technieken

De index met functie, grens en voorbeeld per techniek staat in `docs/explainer-technieken.md`.

**Later.** Een doorgezaagd gebouw of schip, een exploded view, een kustlijn die verandert en meer voorwerpen dan nodig zijn voor de film die je maakt.

## Echt beeld

Bron en `CONCEPT` in beeld, niets zonder toestemming in git, zie `docs/video-first.md`.

- Vul het scherm alleen als de bron daarvoor hooguit ongeveer twee keer vergroot wordt. Anders staat hij in een vast venster op de lichte achtergrond (`Venster` in `scene-a.tsx`).
- Een foto blijft een foto: bronregel `Photo:` en geen nagemaakte beweging behalve een trage zoom.
- Spiegel nooit nieuwsbeeld om een overgang te laten passen. Spiegel de tekening.
- Bij de overgang staan drie punten van voorwerp en tekening op dezelfde plek, bijvoorbeeld top, voet en kop, en beweegt het in dezelfde richting door.

## Eerlijk tekenen

- Een reconstructie ziet er zichtbaar eenvoudiger uit dan echt beeld en krijgt een regel eronder, zoals `Reconstruction, heights exaggerated`.
- Kleur een terrein, geen inslagpunt, als de bron alleen het terrein noemt.
- Zet niet meerdere oorzaken in een rangorde als deskundigen het over het gewicht oneens zijn. Zet ze op de tijdlijn waar ze begonnen.
- Een tekening toont wat er gebeurde en niet wat iemand ermee bedoelde.

## Op een telefoon

- Labels zijn minstens 42 beeldpunten hoog op 1080 breed, een kanttekening minstens 30.
- Boven 150 en onder 320 beeldpunten blijft vrij van wat je moet lezen. De ondertitel staat op 1490.
- Bekijk elke scène op 360 bij 640. Is het voorwerp dan niet te benoemen, maak het dan groter of eenvoudiger.

## News en Explainer

| | The World This Week | The World Explained |
| --- | --- | --- |
| Kleur, letter, rood, ondertitel, water en land | Gelijk | Gelijk |
| Wereldbol | Platte vectorkaart in Canvas | Dezelfde kaart op een bol in 3D, met licht |
| Kaart in beeld | Altijd | Alleen als de plek iets uitlegt |
| Echt beeld | Venster boven de kaart | Beeldvullend, of een venster op licht papier |
| 3D | Gebouwen en voorwerpen op de kaart | Eigen ruimtes, doorsneden en grafieken |
| Code | `src/themas/nos/`, `src/kaart/` | `src/atelier/b3/`, leest alleen de tokens en de ondertitel van NOS |

Het nieuws gebruikt niets uit `src/atelier/`. Wijzig daarom nooit `tokens.ts` voor een explainer.

## Wat er in 1.1 misging

Versie 1.1 werd los van de huisstijl gebouwd en koos een filmische belichting, een nachtbol met satellietbeeld en witte letters met slagschaduw. Dat leek op `default`, de stijl die de gebruiker op 30 december 2026 had gestopt. De techniek was beter, het merk was weg. **Begin dus bij `tokens.ts` en zet een eerste beeld naast een frame van The World This Week, vóór je iets uitwerkt.** Het hele onderzoek staat in `docs/explainer-1-2-onderzoek.md`.
