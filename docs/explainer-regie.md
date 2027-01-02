# Regie van een explainer

Hoe de uitleg in beeld komt. Maten, vensters, kaartrollen en kaartanimaties staan in `docs/visual-direction.md`, de smaak in `docs/regie.md`. Hoe een explainer eruitziet, staat in `docs/explainer-stijl.md`. Hier staat alleen wat bij een explainer anders is.

**De norm.** De kijker begrijpt iets doordat hij het ziet. Vraag bij elk beeld: wat weet hij hierna dat hij zonder dit beeld niet wist?

## Gemaakt voor een telefoon die doorscrolt

Vastgelegd op 2 januari 2027, na Explainer 1.2. De gebruiker vond de techniek goed en het tempo te traag: een documentaire die toevallig verticaal is. Een explainer wordt vanaf het eerste ontwerp voor TikTok, Reels en Shorts gemaakt. **Hij mag 115 seconden duren en moet voelen als 60.**

**Dit zijn richtlijnen en geen quota.** De getallen die de keuring gebruikt, staan onder `film` in `config/explainer.json`. Wijk af als de uitleg daar beter van wordt. Maak nooit een snede of beweging om een getal te halen. Deze regels gelden alleen voor explainers en veranderen niets aan The World This Week.

| Onderdeel | Richtlijn |
| --- | --- |
| Eerste beeld | Meteen de gebeurtenis of het verschijnsel zelf. Geen leeg begin, geen logo |
| De centrale vraag | Vanaf het eerste beeld leesbaar, binnen ongeveer 2 seconden uitgesproken |
| Iets nieuws in beeld dat ertoe doet | Elke 1 tot 2 seconden |
| Een ander perspectief | Elke 2 tot 4 seconden |
| Een andere wereld: echt beeld, kaart, 3D of grafiek | Elke 4 tot 7 seconden |
| Een nieuw feit of inzicht | Elke 5 tot 8 seconden |
| Stem | 165 tot 185 woorden per minuut, met korte zinnen en niet met versnelling |

**Wat telt als nieuw?** De kijker weet of ziet iets dat hij net nog niet wist. Een cijfer, een plek, een mens, een woord in een document of een voorwerp dat verandert, telt. Een camera die doorloopt, een label dat verschuift of een zoom telt niet.

### De camera beweegt om nieuwe informatie zichtbaar te maken, niet om beweging in beeld te houden

- Een verplaatsing duurt meestal een halve tot anderhalve seconde. Laat onderweg al iets zien.
- Versnel de onthulling, niet het lezen. Zodra een cijfer, zin of grafiek er staat, krijgt hij zijn tijd.
- Laat handelingen overlappen: het cijfer verschijnt terwijl de camera landt. De stem wacht niet op een animatie.
- Het belangrijkste beeld valt op het woord dat erbij hoort, ongeveer een tiende seconde ervoor. Nooit erna.
- Is er niets nieuws te tonen, knip dan. Een harde snede is vaak beter dan een reis.

### Drie snelheden

| Snelheid | Wanneer |
| --- | --- |
| Hoog | Opening, wat er gebeurde, een reeks oorzaken, een verrassing |
| Gemiddeld | Een mechanisme, een vergelijking, een grafiek |
| Rust, een halve tot anderhalve seconde | Een mens, een uitspraak in de eigen stem, een groot getal, de nuance in het antwoord |

Rust is een keuze. Zet haar met de reden in `rust` in het filmbestand. Wachten op een camera of op beeld is geen rust.

### Nieuwsgierigheid

- **De eerste acht seconden geven een half antwoord met een barst erin.** Bijvoorbeeld de officiële reden, en meteen iets dat daar niet bij past.
- Zet een feit, dan de tegenstelling, dan pas de vraag: "17 percent of the reserves, 1 percent of the oil. How is that possible?"
- Elke vraag die je oproept, krijgt binnen ongeveer twintig seconden antwoord. Alleen de centrale vraag loopt door.
- Geen "wait for it", geen verzwegen feit, geen titel die meer belooft dan de bronnen geven.
- Zeg het antwoord pas aan het eind, maar geef onderweg elk deel ervan.

### Geen overprikkeling

- **Hooguit drie flitsen per seconde, in elke clip en in de hele film.** `python3 scripts/flitsen.py <bestand>` meet het. Een fragment dat te veel flitst vervang je of je neemt een rustig stuk. Een waarschuwing is niet genoeg.
- Geen schermschok, geen zoom die naar voren springt, geen beeld van een gewonde of dode.
- De energie komt uit wat je leert, niet uit hoe hard het beweegt.

### Geluid

ORBIT klinkt in de opening en de outro, zie `docs/audio-branding.md`. Onder het verhaal klinkt nooit muziek. De rest is klein en heeft een reden.

| Effect in `scripts/atelierbouw.py` | Bij | 
| --- | --- |
| `veeg`, `val`, `duik` | De camera verplaatst zich ver, daalt van bol naar stad, of zakt de grond in |
| `tik` | Een plek of woord komt op zijn plaats |
| `cijfer` | Eén belangrijk getal |
| `stijg`, `daal` | Iets bouwt zich op, of verdwijnt |
| `stoot` | Iets zwaars wordt neergezet, zacht en zonder knal |
| `papier`, `stift` | Een document en een gemarkeerde zin |
| `vaten`, `pomp`, `water` | Het voorwerp zelf |

- Ongeveer de helft van de onthullingen heeft geen geluid. Twee effecten binnen een halve seconde is er een te veel.
- **Niets dat op de gebeurtenis lijkt.** Geen knal, schot, sirene of menigte uit de computer. Dat geluid komt uit de clip, of het is er niet.
- Zoek bij elke clip ook naar bruikbaar eigen geluid en laat het minstens één keer alleen klinken, zonder stem. Geef zo'n clip `db` in het filmbestand.
- Laat alle kanten zelf spreken. Komt de ene partij drie keer aan het woord en de andere nooit, dan is de film scheef.

### Meten

`node scripts/ateliertijden.ts <naam> --meting` toont hoe snel de vraag valt, hoe vaak er iets nieuws komt, hoe lang clips duren en waar het stilvalt. Wat als onthulling telt, benoem je zelf in `onthullingen`. Dat is meteen het storyboard. De meting is een hulp bij je oordeel. Ze zegt niets over echte kijkers, want dat weet je pas na publicatie.

## Kies per gedachte de vorm

| De gedachte | Eerste keus | Kijk ook naar |
| --- | --- | --- |
| Hoe ver, hoe dichtbij, hoe groot | Kaart met `reis` abstract, `straal` of `vergelijk` | `schaal` |
| Wie heeft het meeste | `waarden` op de kaart, of `ranglijst` | `aandeel` als één land een groot deel heeft |
| Twee dingen die je door elkaar haalt | `versus`, na elkaar opgebouwd | `gegevens` op de kaart met dezelfde cijfers |
| Hoe het veranderde | `trend`, met een woord per omslag | `groei` bij twee metingen |
| In welke volgorde | `tijdlijn`, of `reconstructie` op de kaart | `reisroute` |
| Hoe iets werkt | `object` met labels, of voorwerpen die na elkaar op de kaart komen | `netwerk`, `geldstromen` |
| Wat er letterlijk staat of gezegd werd | `document`, `quote`, of de spreker zelf | `artikel` |
| Wie dit zijn | `portret` of `duo` | De persoon in een clip |
| Wat het met mensen deed | Echte video | Foto |
| Hoe de plek eruitziet, of veranderde | `satelliet` | Video van bovenaf |
| Wat er kan gebeuren | `scenario` | Een zin met alleen de kaart |

Kies er één. Past niets precies, kies dan de eenvoudigste vorm. De namen tussen `code` zijn de visuals van de platte kaart. Voor een film in stijl B3 staan de vormen in `docs/explainer-technieken.md`.

## Bouw op

De kaart loopt door over de grens van een hoofdstuk. Gebruik dat.

- **Wat blijft staan, schrijf je in beide hoofdstukken hetzelfde op**, in het tweede met `"bij": "begin"`. Dan ziet de kijker het doorstaan en dooft het niet. Dat geldt voor `uitlichten`, `markeringen` en `geo`.
- Zet er per keer één ding bij. Nieuw krijgt de kleur, oud wordt rustig.
- Haal weg wat niet meer helpt. Vier namen tegelijk op de kaart is het meeste.
- **Het label en de stem zeggen hetzelfde.** Zegt de stem "under one", dan staat er 0,97 en geen afgeronde 1,0.
- Bouw een grafiek op met een woord per onderdeel. Laat haar staan terwijl de stem uitlegt wat ze betekent.
- Blijft het onderwerp in hetzelfde gebied, laat de camera daar dan. Een beweging zegt dat er iets nieuws komt.

## De automatische camera van versie 101

Alleen voor een explainer op de platte kaart, zie Twee bouwwijzen in `docs/explainer.md`.

De automatische camera van `docs/camera.md` werkt ook hier. Tussen hoofdstukken beweegt hij gewoon verder in plaats van te vliegen. Ga van groot naar klein en één keer terug, bijvoorbeeld wereld, land, stad, satelliet en weer ruim voor de gevolgen. De hele wereldbol zie je alleen in de opening en de outro. Zet in `outro.camera` de plaats aan de kant van de wereld waar het verhaal speelde, want `scripts/explainer.ts` vult een vaste stand in. Tijdens een grafiek of een uitspraak gaat de camera nergens heen, hij duwt alleen heel licht door. Bij een vergelijking van satellietbeelden staat hij helemaal stil. Blijft één beeld langer dan vijftien seconden nodig, geef de camera dan een tweede standpunt op het woord waar het verhaal van plek verandert. In de eerste film bewoog anders veertien keer alleen de ondertitel.

**Onderwerpen zonder plek.** Bij inflatie of kunstmatige intelligentie is de kaart rustige achtergrond. Kies één ruim beeld, laat het staan en geef de grafiek de ruimte. Kleur geen land waar het niet over gaat.

## Echte video

Een explainer mag geen presentatie worden. Verwacht ongeveer dit, als hulp bij je oordeel en nooit als doel.

| `aard` | Echt bewegend beeld | Wat je zoekt |
| --- | --- | --- |
| `gebeurtenis` | 30 tot 50 procent | De gebeurtenis, de mensen, de sprekers en de dag erna |
| `ontwikkeling` | 20 tot 45 procent | De plek vandaag, gedateerd archief en de hoofdpersonen |
| `proces` | 5 tot 40 procent | Het verschijnsel zelf en een mens die ermee te maken heeft |

- Zoeken, beoordelen, origineel geluid en uitspraken gaan volgens `docs/video-first.md`. Eén tot drie uitspraken van betrokkenen is gewoon bij een gebeurtenis.
- Archiefbeeld krijgt zijn jaar in beeld, met het woord `File`.
- Een clip vult het scherm als de bron dat kan hebben, anders staat hij in één vast venster. Wissel niet van maat of plek binnen een reeks clips.
- Een clip duurt meestal anderhalf tot drie seconden. Alleen een uitspraak in de eigen stem mag langer.
- **Wissel de hoofdrol op inhoud.** Eerst bewijst een clip dat iets gebeurde, dan legt de kaart of grafiek uit waarom. Niet tegelijk.

## De vraag en het antwoord

De vraag staat in beeld tot ze is uitgesproken. Kort haar in tot drie regels van hooguit ongeveer vijftien tekens, of verdeel haar zelf met `regels`.

**Het antwoord in een film.** Zet de vraag nog één keer in beeld en bouw het antwoord eronder op, elk deel op zijn eigen woord. Is de volgorde omstreden, geef dan elk deel evenveel ruimte en zeg dat deskundigen het oneens zijn.

In versie 101 zet `slotkaart` het antwoord in één tot drie regels van hooguit 26 tekens onder de vraag, elk op zijn eigen woord. Schrijf geen hele zinnen. Laat de kaart beginnen nadat de kop van het hoofdstuk weg is, ongeveer 2,5 seconden na het begin, want ze staan op dezelfde plek. Is het antwoord onzeker, dan hoort die onzekerheid op een van de regels.

## Eerlijk in beeld

- Een tekening op de kaart is geen opname. Een voorwerp of inslag staat alleen waar de bron die plek noemt. Weet je alleen het gebied, kleur dan het gebied.
- Teken geen militaire routes, aantallen of inslagpunten die de bronnen niet geven. Een band tussen twee landen is `reis` met `weg` `abstract`.
- Gebruik de labels die er al zijn: Schematic, Estimate, Claim, Forecast, Reconstruction, File.
- Voeg nooit een knal, schot of sirene toe aan beeld. Geluid van de gebeurtenis komt uit de clip zelf of is er niet.
