# Technieken voor een explainer

De index van alles wat er al is om iets uit te leggen, per techniek met haar functie, grens en voorbeeld. Zoek hier eerst. Past niets, bouw dan één onderdeel in `src/atelier/b3/` dat niets van je onderwerp weet, en zet het hier bij. Hoe het eruitziet staat in `docs/explainer-stijl.md`, wanneer je beweegt en knipt in `docs/explainer-regie.md`.

**De voorbeeldfilm is een voorbeeld en geen storyboard.** `src/atelier/films/venezuela.tsx` gebruikt veel hiervan omdat dat verhaal over een plek, een grondstof en drie verklaringen gaat. Een film over huizenprijzen heeft geen wereldbol, document en doorsnede nodig. Begin bij de gedachte, niet bij deze lijst.

## Kies op de gedachte

| De kijker moet begrijpen | Techniek |
| --- | --- |
| Dit gebeurde echt | Echt beeld, schermvullend of in een venster |
| Wie dit zegt, en in welke woorden | Uitspraak in een venster, of document met stift |
| Waar het is en hoe ver | Wereldbol, afdaling naar de stad, lijn tussen plaatsen |
| Hoeveel van honderd | Telveld |
| Twee hoeveelheden die je verwart | Twee telvelden na elkaar en dan naast elkaar |
| Hoe het veranderde | Bewegende grafiek |
| Welk deel waarheen gaat | Vloot, of een ander voorwerp in dezelfde verhouding |
| Hoe iets van binnen werkt | Van echt beeld naar tekening, doorsnede, vergroting |
| Welke verklaringen er zijn | Sokkels |

## De technieken

Alle bestanden staan in `src/atelier/b3/`, tenzij anders genoemd. Een voorbeeld tussen haakjes is de naam in `films/venezuela-plan.ts`.

| Techniek en onderdeel | Functie | Goed bij | Niet bij | Nodig | Grens |
| --- | --- | --- | --- | --- | --- |
| **Echt beeld** `Beeldvullend` in `../tekst.tsx` | Bewijs en gezicht | Een gebeurtenis, een mens, een plek | Een bron die meer dan twee keer vergroot moet worden | Clip met volledige `herkomst`, `x`, `y` en `zoom` voor de uitsnede | Kies `zoom` zo dat een nieuwsbalk of label buiten beeld valt. De bronregel blijft altijd staan |
| **Uitspraak** `Uitspraak` in `film.tsx` | Iemand zelf laten spreken | Een motief, een belofte, een ontkenning | Een zin die je moet uitleggen voor hij iets zegt | `citaten` met woordtijden, `bijCitaat` op de clip, `kern` voor de woorden in de kop | Vanaf ongeveer vier seconden hoort er een tweede kop bij, anders staat het beeld stil |
| **Document** `papier` in `onderdelen.ts` (`PAPIER`) | Laten zien wat er letterlijk staat | Aanklacht, wet, rapport, verdrag | Een samenvatting of parafrase | De letterlijke zin, `*woorden*` voor de stift | Hooguit vijf korte regels. Zet erbij wat het niet is, zoals "An accusation" |
| **Wereldbol** `aarde.ts` (`DUIK`, `BOOG`) | Plaats en afstand | Alles met een plek | Inflatie, chips, AI | Landcode, `vakken` voor detail, standen met `boven(tijd, plek, afstand, hoek, kantel)` | Eén land rood, een tweede blauwgrijs |
| **Afdaling naar een stad** `aarde` met `stad`, dan `stad.ts` (`DUIK`, `STAD`) | Van wereld naar straat | Aanval, ramp, infrastructuur | Een plek zonder open hoogte- en gebouwdata | Eenmalig `scripts/atelierstad.py` | Kleur een terrein, geen inslagpunt |
| **Lijn tussen plaatsen** `aarde` met `vlucht` (`BOOG`) | Een verbinding of herkomst | Reis, handel, smokkel | Een route die je niet kent | Twee plaatsen | Altijd `Schematic link` als de route niet vaststaat |
| **Telveld** `telveld` (`RESERVES`, `POMPT`) | Een aandeel dat je kunt tellen | Elk deel van een geheel | Meer dan ongeveer honderd stuks, of een trend | Kolommen, rijen, `deel`, zelf een `maak` voor een ander voorwerp | Zeg wat één stuk is, zie Fysieke cijfers |
| **Betwist deel** `telveld` met `schim` (`TWIJFEL`) | Laten zien dat een opgave omstreden is | Een claim met een lagere schatting ernaast | Gewone afronding | Het lage getal | Noem wie schat |
| **Bewegende grafiek** `studio` met `reeks` (`REEKS`) | Een ontwikkeling, met wat er toen gebeurde | Prijs, productie, bevolking, uitstoot | Minder dan vijf meetpunten | Jaarcijfers uit één bron, `loop`, `as`, eventueel `ploeg`, `torens`, `schip` | Eindig met de hele grafiek. Zie Oorzaak en gelijktijdig |
| **Vloot** `vloot` (`VLOOT`) | Een verhouding die ergens heen gaat | Export, migratie, geld | Kleine verschillen, want een schip is een kwart of een tiende | `aantal`, `deel` | Zeg wat één schip is |
| **Van echt naar tekening, doorsnede, vergroting** `olie.ts` met `lens` (`OLIE`) | Zien wat een camera niet kan zien | Een machine, een put, een bodem | Iets wat iedereen al kent | Een clip met vast standpunt | Zie het recept hieronder |
| **Twee stoffen** `studio` met `glazen` | Een eigenschap vergelijken | Stroperigheid, helderheid | Een verschil dat je niet ziet | Niets extra | Voorbeeld in `scene-b.tsx` |
| **Sokkels** `sokkels` (`SLOT`) | Verklaringen naast elkaar, even zwaar | Een antwoord dat omstreden blijft | Een rangorde die wel vaststaat | Per sokkel een voorwerp dat je in een halve seconde herkent | Hooguit drie. Het antwoord staat op het label |
| **Vraag, cijfer, label, noot** `tekst.tsx` | Lezen zonder geluid | Overal | Meer dan één kop en één cijfer tegelijk | Tijden uit `momenten` | Maten in `docs/explainer-stijl.md` |
| **Toneel en outro** `Scene` en `Afsluiting` in `film.tsx` | Een 3D-ruimte tonen, en de vaste outro | Elke film | | | Spiegel de tekening, nooit het nieuwsbeeld |

Voorwerpen die klaarliggen in `voorwerpen.ts` en `onderdelen.ts`: olievat, tanker, boortoren, slagboom, vakman in drie houdingen, vliegtuig, handboeien, kleine wereldbol, jaknikker met put, tanks en leidingen. Alles bekijken kan met `node scripts/atelier.ts b3-voorwerpen --beelden 0`.

## Van echt beeld naar tekening

De sterkste vorm die we hebben, en voor elk onderwerp met een binnenkant.

1. **Begin met iets echts** dat de kijker herkent, in een clip waarin de camera stilstaat.
2. **Neem het over als tekening**, op een harde las. Drie punten staan op dezelfde plek, zoals top, voet en uiteinde, en de beweging loopt in dezelfde richting door.
3. **Houd het standpunt** ongeveer een kwart seconde vast. Dan begrijpt de kijker dat het hetzelfde ding is.
4. **Laat zien wat een camera niet kan**: open de wand, zak de grond in, klap een vergroting open.
5. **Leg één ding uit**, op de woorden van de stem.
6. **Ga terug naar de echte wereld** zodra het is uitgelegd, met een clip, een grafiek of de kaart.

| Onderwerp | Echt begin | Wat de tekening opent | Nu te gebruiken | Nog te bouwen |
| --- | --- | --- | --- | --- |
| Kerncentrale | Koeltoren of reactorgebouw | Vat, water, stoom, turbine | `studio`, `stof`, `glasstof`, `buis`, `doos`, `rol`, `Wijs` | Het vat en de turbine als voorwerp |
| Datacenter of chip | Gang met kasten, een hand met een chip | Lagen van de chip | `studio`, een ronde vergroting zoals in `olie.ts` | De lagen |
| Zeekabel | Kabelschip | Doorsnede van de kabel, de zeebodem | `aarde` met `vlucht`, `maakTanker` als schip, aardlagen uit `olie.ts` | De kabel |
| Aardbeving of vulkaan | Straatbeeld van de plek | Platen of magma onder de stad | `stad`, aardlagen uit `olie.ts` | De breuk |
| Windmolen, batterij, stroomnet | De molen of fabriek | De gondel, de cel, de verbindingen | `studio`, `telveld`, `reeks` | Het voorwerp |
| Huizenprijzen | Een straat met een verkoopbord | Honderd huizen, de prijs als landschap | `telveld` met een eigen `maak`, `reeks` | Een huis |

## Fysieke cijfers

Een voorwerp maakt een getal voelbaar, maar alleen als vaststaat wat het is. Zet deze zeven dingen in beeld of in de stem, voordat het deel kleurt:

1. Wat één voorwerp voorstelt, en wat het geheel is, zoals "All oil pumped in 2025 = 100 barrels".
2. De eenheid. 3. De periode. 4. Het deel, als getal. 5. De bron. 6. Dat het een opgave of schatting is, als dat zo is. 7. Dat er is afgerond, als dat iets uitmaakt.

- **Voorraad en productie nooit in één veld.** Bouw er twee, elk met een eigen kop en jaar, en zet ze pas daarna naast elkaar.
- Is het deel minder dan een half voorwerp, kies dan een ander aantal.

## Oorzaak en gelijktijdig

Bij een grafiek met gebeurtenissen ziet de kijker al snel een oorzaak.

| Wat je weet | Wat je zegt en toont |
| --- | --- |
| Het gebeurde in hetzelfde jaar | Alleen het jaar en de gebeurtenis, met de noot `Events happened in these years` |
| Een bron noemt het als een van de verklaringen | "Experts point to", met de bron |
| Het is aangetoond | De stem mag "because" zeggen |

Let op de volgorde. Begon de daling vóór een gebeurtenis, laat dat dan zien en zeg niet dat die gebeurtenis haar begon.

## Geluid

De lijst met effecten en wanneer je ze gebruikt, staat onder Geluid in `docs/explainer-regie.md`.
