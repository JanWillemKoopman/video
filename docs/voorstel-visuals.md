# Voorstel: een bibliotheek van visuals boven één doorlopende kaart

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

Status: vervangen op 30 december 2026. De gebruiker leverde 36 ontwerpen van een designer aan. Die zijn gebouwd en staan in `docs/visuals.md`. De doorlopende kaart, de ondertitel onder het beeld en de leestijden uit dit voorstel zijn overgenomen. Dit bestand blijft staan als analyse van de oude situatie.

Gemeten aan `2026-12-30-dag` in het thema NOS. Tijden komen uit de vastgelegde stem, vlakken uit `src/themas/nos/regie.ts`. In dit voorstel heet een template een **visual**, omdat verhaaltemplate en thema al iets anders betekenen.

## A. Oordeel

De richting klopt. De kaart is het enige dat dit format van andere onderscheidt, en juist die verdwijnt nu 60 procent van de tijd voor de helft. Een vaste bibliotheek is ook nodig om afleveringen zonder nieuwe code te maken.

Op vijf punten wijkt dit voorstel af van de opdracht.

1. **Tien visuals in plaats van 24.** Veel voorstellen zijn dezelfde component met andere gegevens. Meer varianten en minder soorten geeft evenveel afwisseling, met minder om te bouwen, te testen en in elk thema te ontwerpen.
2. **MapOnly is geen template.** Het is de normale toestand als er geen visual staat. Daarvoor moet wel een regel weg: `src/ritme.ts` klaagt nu zodra er langer dan 1,6 seconde geen tweede beeld staat. Die regel dwingt opvulling af.
3. **Vier plekken in plaats van negen.** Bij negen posities gaat het beeld springen. De kijker moet weten waar hij moet kijken.
4. **De ondertitel gaat naar onder.** Hij staat nu op de naad tussen twee helften. Verdwijnt de splitsing, dan houdt die plek het gevoel van een splitsing in stand. In de proefontwerpen werkt onder het beeld duidelijk beter.
5. **Kiezen is een oordeel, controleren is code.** Een scoremodel dat zelf visuals kiest is schijnprecisie. Claude kiest met een vaste werkwijze en schrijft de reden op. Het script weigert wat niet kan.

Er is ook een prijs. Nieuwsbeeld wordt kleiner. Een foto over de hele onderhelft is 1080 bij 930 pixels, het nieuwe standaardvenster 880 bij 500. Dat is 44 procent van het oude oppervlak. Scherper uitsnijden en één groot formaat per film vangen dat deels op.

## B. De huidige video

### Wat goed is

- De kaart, de grenzen, de letter en het zuinige rood. Die blijven zoals ze zijn.
- Alles hangt aan gesproken woorden. `bij`, `tot` en `op` verwijzen naar een woord en `zoekMoment` rekent dat om. Een nieuwe stem verschuift alles vanzelf mee. Dat vraagt de opdracht in hoofdstuk 14 en het bestaat dus al.
- `src/plan.ts` geeft elk thema hetzelfde tijdplan.
- De momenten die in de opdracht goed worden genoemd, gebruiken bijna allemaal een los venster (`groot`, `plek`) of tonen alleen de kaart. Het gewenste ontwerp zit dus al in de code.

### Waarom de kaart wordt afgedekt

**De kaart wordt niet kleiner, niet gemaskeerd en niet verschoven.** `Kaart.tsx` tekent elk frame een doek van 1080 bij 1920. Er liggen dekkende vlakken overheen, en dat was een ontwerpkeuze van het thema NOS, afgekeken van het gedeelde scherm van NOS Stories. Drie regels veroorzaken het.

| Oorzaak | Waar | Wat het doet |
| --- | --- | --- |
| `Onderhelft` | `Lagen.tsx`, tijden uit `regie.ts` | Wit vlak van y 990 tot 1920 over de volle breedte, bij elk getal en elk artikel |
| Indeling `breed` | `kiesOpzet` in `regie.ts` | Beeld zonder archieflabel dat minstens 2,5 seconde staat, krijgt 1080 bij 930 pixels |
| `smal` | `vakVan` in `regie.ts` | Staat er een artikel bij een foto, dan wordt de foto 1080 bij 400 met wit eronder |

| Toestand onderin | Duur | Deel van 69,2 s |
| --- | --- | --- |
| Wit vlak | 30,3 s | 44 procent |
| Beeld over de volle breedte | 11,1 s | 16 procent |
| Los venster met kaart eromheen | 27,8 s | 40 procent |
| Alleen kaart | 0 s | 0 procent |

Bij de eerste twee is 48 procent van het scherm bedekt.

### Wat inconsistent of zwak is

- **Drie indelingen door elkaar.** Het beeld springt tussen een helft, een venster en een wit vlak.
- **Lege witte ruimte.** Bij €33 billion (45,5 s) is het vlak voor meer dan de helft leeg.
- **Verkeerd gezicht.** Op 5,6 s zegt de stem dat Poetin spijt heeft, terwijl president Stubb in beeld staat. Een kijker zonder geluid kan denken dat hij Poetin ziet. Dit staat los van de vormgeving en verdient een oplossing.
- **Artikelen als opvulling.** Er zijn vijf artikelen, samen 15,1 seconden. Dat van The European Sting herhaalt wat net is gezegd, terwijl de stem al bij Montenegro is.
- **Te weinig leestijd.** Met de vuistregel uit hoofdstuk F komen er drie van de vijf artikelen tekort.

| Artikel | Woorden | Staat er | Nodig |
| --- | --- | --- | --- |
| CNN | 13 | 2,7 s | 3,9 s |
| The European Sting | 11 | 4,0 s | 3,4 s |
| Bosphorus News | 10 | 3,3 s | 3,1 s |
| Hürriyet Daily News | 12 | 3,1 s | 3,6 s |
| NBC News | 12 | 2,0 s | 3,6 s |

### Wat er in de code staat

| Vraag | Antwoord |
| --- | --- |
| Hoe wordt bepaald wanneer iets verschijnt? | Door `bij`, `eerder` en `tot` in de aflevering, omgerekend in `plan.ts` |
| Hoe wordt plaats en grootte bepaald? | Vaste vakken per thema. `default` heeft één venster van 780 bij 482 in `lagen/Verhaal.tsx`, NOS heeft zes vakken in `regie.ts` |
| Hoe worden onderdelen gecombineerd? | Alleen een artikel mag samen met iets anders. NOS regelt dat met `smal`, `default` met een aparte stand van het artikel |
| Generiek herbruikbaar | `uitsnede`, `Getal`, `Balken`, `Artikel`, `Teken`, de naambalk, `inUit`, alle animaties op de kaart, het labelplan |
| Voor één scène gemaakt | Niets in NOS. Van de oudere werkwijzen zijn `Klimaatgrafiek` en `Camerabril` dat wel |
| Vast in de code | Maten en kleuren van NOS staan in `tokens.ts`. De vakken staan in `regie.ts` en losse maten in `Lagen.tsx` |
| Afhankelijk van de kaart | Alleen `Venster` met een lijn naar een plek. Alle andere onderdelen werken al in schermcoördinaten |
| Grootste zwakte | Inhoud zit in twee lijsten, `vensters` en `kaartjes`, met elk eigen regels. Een portret, post of citaat past in geen van beide. Indeling en vormgeving zitten samen in het thema, dus elk nieuw thema moet de indeling opnieuw uitvinden |

## C. Architectuur

De vijf lagen uit de opdracht kloppen en zijn grotendeels de volgorde waarin de code nu al tekent. Eén verschil: laag 2 en 3 horen bij elkaar te worden gepland, omdat namen en voorwerpen elkaar anders bedekken. Dat gebeurt nu al in `labels.ts`.

```mermaid
flowchart TD
  A[Aflevering JSON<br/>zinnen, camera, objecten, visuals] --> P[Plan<br/>woorden naar frames]
  T[Woordtijden] --> P
  P --> O[Opstelling<br/>plek en grootte, één keer vooraf]
  R[Register van visuals<br/>velden, maten, leestijd] --> O
  O --> C{Controle<br/>vóór de render}
  C -->|fout| A
  C -->|goed| F[Frame]
  H[Thema<br/>kleur, letter, kaart, beweging<br/>tekening per visual] --> F
  F --> L1[1 Kaart, altijd 1080 x 1920]
  L1 --> L2[2 en 3 Namen, landen, animaties]
  L2 --> L4[4 Visual, hooguit één blok]
  L4 --> L5[5 Ondertitel, vaste plek]
```

| Deel | Bepaalt | Bepaalt niet |
| --- | --- | --- |
| Aflevering | Welke visual, welke gegevens, op welk woord | Pixels en kleuren |
| Register | Velden, varianten, minimale maat, leestijd, combinaties | Hoe het eruitziet |
| Opstelling | Plek en grootte voor de hele duur | Inhoud |
| Thema | Kleur, letter, rand, schaduw, beweging, kaart | Timing, plek en gegevens |

De opstelling wordt vooraf voor de hele film uitgerekend. Dat moet ook, want frames worden los van elkaar gerenderd. Een systeem dat per frame vrije ruimte zoekt, gaat trillen.

### Vaste maten

Gebaseerd op 1080 bij 1920 en getoetst in de proefontwerpen.

| Gebied | Maat | Reden |
| --- | --- | --- |
| Kaart | x 0, y 0, 1080 bij 1920 | Altijd, zonder uitzondering |
| Ondertitel | y 1490 tot 1576, gecentreerd op x 504 | Boven de tekst van de apps, die onder y 1600 staat |
| Visual | x 64 tot 944, onderkant op y 1450 | 6 procent marge links, 13 procent rechts voor de knoppen van de apps |
| Hoogte van een visual | 240 tot 520, een persoon tot 640 | De plek op de kaart staat op y 691 en blijft vrij |
| Groot beeld | 952 bij 600, x 64 tot 1016 | Hooguit één keer per film |
| Kaart onder de visual | y 1576 tot 1920 | Altijd zichtbaar |
| Pictogram en opening | vanaf y 166 | Ongewijzigd |

De visual groeit vanaf de onderkant omhoog. Een kort artikel laat zo vanzelf meer kaart vrij.

**Grenzen voor bedekking.** Een gewone visual bedekt 22 procent van het scherm en een persoon met citaat 27 procent. Boven 30 procent stopt de render. Nu is het 48 procent.

De voorgestelde 5 procent marge is een goede ondergrens. Rechts is meer nodig voor tekst, omdat daar de knoppen staan. De regel dat er kaart onder elke visual zichtbaar is, neem ik over. Daarbij hoort één kanttekening: in de app ligt daar tekst overheen. Kaart boven en naast de visual telt voor de kijker dus zwaarder.

### Vier plekken

| Plek | Waar | Wanneer |
| --- | --- | --- |
| `onder` | Hele breedte, onderkant y 1450 | Standaard, naar verwachting ruim driekwart van de gevallen |
| `links` | Hooguit 560 breed, onderkant y 1450 | Smalle visual en de handeling loopt rechts |
| `rechts` | Hooguit 560 breed, rechterkant x 944 | Smalle visual en de handeling loopt links |
| `boven` | Bovenkant y 340 | Alleen als de handeling in de onderste helft moet liggen |

De plek is standaard `auto`. De opstelling telt dan per plek hoeveel belangrijke punten eronder verdwijnen gedurende de hele tijd dat de visual staat. Het gaat om het onderwerp, steden met een naam, de baan van bewegende voorwerpen en inslagen. De laagste telling wint, bij gelijke stand `onder`. Een visual verspringt nooit terwijl hij staat. Blijft er iets belangrijks bedekt, dan komt er een melding en past Claude de camera aan. Dat veld bestaat al als `hoogte`.

Meer is in de eerste versie niet nodig. Vermijding rond bewegende voorwerpen, automatische camera's en gezichtsherkenning laat ik weg. De kijkrichting van een persoon geef je op met één woord.

## D. De bibliotheek

| ID | Naam | Doel | Bestaat | Varianten | Bouw | Prioriteit |
| --- | --- | --- | --- | --- | --- | --- |
| V01 | `media` | Laten zien wat er gebeurde | Ja, aanpassen | liggend, staand, groot, met lijn naar een plek, reeks, voor en na | Klein | 1 |
| V02 | `stat` | Eén getal onthouden | Ja, aanpassen | getal, bedrag, jaar, verandering, aandeel | Klein | 1 |
| V03 | `article` | Wat een bron letterlijk schrijft | Ja, aanpassen | kop, document, stapel van twee of drie | Klein | 1 |
| V04 | `person` | Weten over wie het gaat | Nieuw | kader, uitgesneden, twee personen | Middel | 2 |
| V05 | `quote` | Een letterlijke uitspraak | Nieuw | tekst, met persoon | Klein | 2 |
| V06 | `post` | Een echt bericht van sociale media | Nieuw | tekst, met beeld, reactie | Middel | 2 |
| V07 | `chart` | Een ontwikkeling of rangorde | Deels, staven | lijn, staven | Middel | 2 |
| V08 | `versus` | Twee kanten vergelijken | Nieuw | getallen, personen, eigenschappen | Klein | 3 |
| V09 | `timeline` | Volgorde in de tijd | Nieuw | twee tot vier stappen | Klein | 3 |
| V10 | `object` | Een ding uitleggen of tonen | Deels, vormen op de kaart | los, met aanwijzers, logo | Groot | 4 |

### Waar de 24 voorstellen blijven

| Voorstel | Wordt | Reden |
| --- | --- | --- |
| T01, T02, T03 Video, Photo, VerticalVideo | `media` | Zelfde venster, bron en regels. De vorm volgt uit het bestand |
| T06 PhotoCollage | `media`, reeks | Drie kleine foto's zijn op een telefoon onleesbaar. Snel na elkaar in hetzelfde venster werkt beter |
| T21 BeforeAfter | `media`, voor en na | Twee bestanden met een schuiflijn |
| T04, T05 Portrait, DualPortrait | `person` | Een tweede persoon is een extra gegeven |
| T07, T11, T12 Article, Document, Sources | `article` | Alle drie een bron met een gemarkeerde passage |
| T08, T09 Tweet, SocialMediaPost | `post` | Elk platform apart nabouwen veroudert snel |
| T10 Quote | `quote` | Apart, want de tekst is de hoofdzaak en de eis aan bewijs is anders |
| T13, T17 KeyStatistic, Percentage | `stat` | Een aandeel is een getal met een balk of ring |
| T14, T15 LineChart, BarChart | `chart` | Zelfde gegevens, andere tekening |
| T16 Comparison | `versus` | Apart, want de vorm met twee kanten is de boodschap |
| T18 Timeline | `timeline` | Apart |
| T19, T20, T22 Animation, Explainer, Logo | `object` | Eén groot voorwerp, met of zonder aanwijzers |
| T23 BigText | Vervalt | Vecht met de ondertitel. De openingskop en het stempel op de kaart blijven |
| T24 MapOnly | Geen visual | De normale toestand |

### Antwoorden op de overige vragen

- **Wat ontbrak er?** De reeks beelden in één venster en het aandeel als balk of ring. Een aparte weerkaart, stand of uitslag heb ik niet toegevoegd. Dat kan met de kaart, `stat` en `versus`.
- **Grootste winst voor het beeld.** Eerst `media`, `stat` en `article` als los blok, daarna `person`. Een gezicht houdt de aandacht vast en ontbreekt nu als vaste vorm.
- **Beste voor 14 tot en met 20 jaar.** `media`, `person`, `post` en `versus`. Die lijken op wat ze zelf bekijken. `article` en `timeline` zijn het minst aantrekkelijk en moeten iets toevoegen dat nergens anders kan.
- **Lastig automatisch te maken.** `object` met aanwijzers, omdat een goed voorwerp zelden klaarligt. Een uitgesneden portret, door haar en microfoons. `post`, omdat berichten verdwijnen en worden vervalst. `chart`, omdat een volledige reeks met bron vaak ontbreekt.
- **Hoe blijft het verrassend?** Door de inhoud, de camera en de animatie op de kaart te laten wisselen, niet door de vorm telkens te veranderen. Een vaste plek met steeds een ander soort inhoud is herkenbaar en toch niet saai.

## E. Ontwerp per visual

### Wat voor alle visuals geldt

| Onderdeel | Waarde in NOS |
| --- | --- |
| Buitenkant | Transparant. Alleen het blok zelf heeft een achtergrond |
| Blok | Wit `#FFFFFF`, dekkend, hoek 10 px, schaduw 0 8 28 met 22 procent |
| Rand om beeld | 6 px wit |
| Binnenmarge | 24 tot 36 px |
| Letter | Figtree. Kop 800, tekst 600, getal 850 |
| Kleinste letter | 26 px voor de bron |
| Rood | Hooguit één element per visual |
| Op | 9 tot 11 frames, 22 px omhoog en van 97,5 naar 100 procent |
| Af | 6 frames vervagen. Daarna minstens 4 frames alleen kaart voordat de volgende komt |
| Tijdens | Er beweegt altijd iets met betekenis: beeld schuift, stift markeert, getal telt, lijn groeit |
| Lange tekst | Eerst kleinere letter tot het minimum, dan hoger blok tot het maximum, dan een fout. Nooit afkappen |
| Ontbrekend verplicht veld | Fout vóór de render. Nooit vanzelf een andere visual |
| Niet vrijgegeven | Merk CONCEPT en geen publicatieversie, zoals nu |

**Waarom wit dekkend blijft.** Een getal los op de kaart leek aantrekkelijk, maar het rode getal valt weg op een rood land en door plaatsnamen heen. Een half doorzichtig vlak maakt tekst op een telefoon slechter leesbaar.

Posities staan in hoofdstuk C. De plek hieronder is de voorkeur. Afmetingen zijn breed bij hoog in pixels.

### V01 `media`

| | |
| --- | --- |
| Gebruik | Er is echt beeld van de gebeurtenis, de plek of het onderwerp |
| Niet | Als het beeld alleen sfeer is en de kaart het al vertelt |
| Opbouw | Beeld tot de rand. Linksonder een naambalk: wit met titel, daaronder rood met datum of File, grijs met credit |
| Plek en maat | `onder`. Liggend 880 bij 500, staand 400 bij 640 aan de zijkant, groot 952 bij 600. Minimaal 560 bij 320 |
| Letter | Titel 34, credit 26 |
| Beweging | Foto schuift en zoomt 3,5 procent per seconde, clip speelt. Kring op een detail kan |
| Duur | Minimaal 1,8 s, aanbevolen 3 tot 5 s. Na 5 s komt er een tweede beeld of een nieuwe uitsnede |
| Nodig | Beeld, titel, credit uit `beeld.json` |
| Optioneel | Datum of aard, uitsnede, kring, plek op de kaart, tweede beeld |
| Varianten | Vorm volgt uit het bestand. Reeks: twee tot vier beelden, elk minstens 1,2 s. Voor en na: schuiflijn in 20 frames |
| Lange titel | Hooguit 32 tekens |
| Met | `stat` als hoek, één `article` ervoor of erna |
| Risico | Kleiner dan nu, dus de uitsnede moet strakker |
| Automatisch | Goed. De keuze van het beeld blijft redactiewerk |

### V02 `stat`

| | |
| --- | --- |
| Gebruik | Het getal is het nieuws |
| Niet | Meer dan twee keer achter elkaar, of als de stem het getal niet noemt |
| Opbouw | Korte regel, getal in rood, uitleg, bron. Bij een verandering twee staven vanaf nul |
| Plek en maat | `onder`, links uitgelijnd. Breedte volgt de inhoud, 480 tot 880, hoogte 280 tot 400 |
| Letter | Getal 196, bij lange waarden tot 120. Regels 42, bron 27 |
| Beweging | Getal telt op in 16 tot 20 frames en staat stil op het gesproken woord. Een jaartal telt niet |
| Duur | Minimaal 1,8 s, aanbevolen 2,2 tot 3,5 s |
| Nodig | Waarde, uitleg, bron |
| Optioneel | Bovenregel, periode, vergelijkingswaarde |
| Varianten | Getal, bedrag, jaar, verandering met staven, aandeel met balk |
| Lange tekst | Uitleg hooguit 34 tekens op één regel, anders twee regels |
| Met | `media` als hoofdbeeld, `versus` nooit |
| Risico | Een schaal die niet bij nul begint. Dat staat de code niet toe |
| Automatisch | Zeer goed |

### V03 `article`

| | |
| --- | --- |
| Gebruik | Het gaat om wat een bron schrijft of als bewijs voor een omstreden punt |
| Niet | Als bronvermelding of om een gat te vullen |
| Opbouw | Rode lijn links, uitgever en datum, kop, één gemarkeerde passage |
| Plek en maat | `onder`, 880 breed, 240 tot 460 hoog |
| Letter | Kop 56, minimaal 44. Uitgever en datum 30 |
| Beweging | Stift loopt over de passage op het gesproken woord |
| Duur | 0,6 s plus een kwart seconde per woord, minimaal 2,5 s |
| Nodig | Uitgever, datum, letterlijke kop, link |
| Optioneel | Passage, tekstfragment |
| Varianten | Document: licht gedraaid blad van 800 breed met grijze regels rond de letterlijke passage. Stapel: twee of drie koppen die na elkaar bovenop komen |
| Lange tekst | Hooguit 16 woorden. Langer mag alleen met de passage in plaats van de hele kop |
| Met | `media` ervoor of erna, nooit tegelijk |
| Risico | Concurreert met de ondertitel. Hooguit twee per film |
| Automatisch | Zeer goed |

### V04 `person`

| | |
| --- | --- |
| Gebruik | Iemand doet of zegt iets en het gezicht helpt |
| Niet | Bij minderjarigen, slachtoffers of verdachten zonder publieke rol. Nooit een andere persoon dan de stem noemt |
| Opbouw | Kader met foto, of vrijstaand met een witte rand van 6 px. Naambalk op borsthoogte |
| Plek en maat | `links` of `rechts`, kader 480 bij 600, vrijstaand 430 tot 520 breed en 640 hoog. Twee personen samen 880 bij 520 |
| Letter | Naam 34 tot 40, functie 26 |
| Beweging | Schuift 32 px binnen vanaf de eigen kant, daarna 2 procent zoom per seconde |
| Duur | Minimaal 1,6 s, aanbevolen 2 tot 3,5 s |
| Nodig | Foto, naam, functie, credit |
| Optioneel | Kijkrichting, tweede persoon, relatie zoals tegenover of samen |
| Varianten | Kader is de veilige standaard. Vrijstaand alleen na controle van de uitsnede. Twee personen |
| Ontbreekt de foto | Fout. Nooit een getekend of gemaakt gezicht |
| Lange tekst | Functie hooguit 34 tekens |
| Met | `quote`, `post` |
| Risico | Wie naar buiten kijkt, trekt de blik van het scherm af. Dus rechts plaatsen als iemand naar links kijkt |
| Automatisch | Kader goed, vrijstaand matig |

### V05 `quote`

| | |
| --- | --- |
| Gebruik | De precieze woorden zijn het nieuws |
| Niet | Bij een samenvatting. Is de uitspraak vertaald, dan staat dat erbij |
| Opbouw | Rood aanhalingsteken, uitspraak, naam en functie |
| Plek en maat | Alleen 880 bij 280 tot 460. Met persoon samen 880 bij 640, tekst 560 breed en 15 procent overlap |
| Letter | 58, minimaal 46 |
| Beweging | Regel voor regel open in 6 frames per regel |
| Duur | 0,6 s plus een kwart seconde per woord, minimaal 2,5 s |
| Nodig | Letterlijke tekst, naam, functie, bron |
| Optioneel | Persoon, taal van het origineel, datum |
| Lange tekst | Hooguit 16 woorden. Weglaten alleen met een beletselteken en zonder dat de betekenis verandert |
| Met | `person`, dat is ingebouwd |
| Risico | De stem leest iets anders voor. Dan kiest de kijker niet. Laat de stem inleiden en laat het citaat zelf spreken |
| Automatisch | Goed, als de bron de letterlijke tekst geeft |

### V06 `post`

| | |
| --- | --- |
| Gebruik | Het bericht zelf is nieuws of bewijs |
| Niet | Bij willekeurige reacties van onbekenden, of als alleen een schermafdruk zonder herkomst bestaat |
| Opbouw | Ronde foto, naam, account, platform als tekst, bericht, tijd en datum |
| Plek en maat | `onder`, 880 breed, 280 tot 500 hoog |
| Letter | Bericht 46, minimaal 38. Naam 36, account 28 |
| Beweging | Bericht staat er meteen, daarna loopt de stift over één passage |
| Duur | 0,8 s plus een kwart seconde per woord, minimaal 2,5 s |
| Nodig | Naam, account, platform, letterlijke tekst, datum, link |
| Optioneel | Profielfoto, beeld, passage, vertaling met vermelding |
| Zonder profielfoto | Neutrale cirkel |
| Lange tekst | Hooguit 28 woorden. Daarboven een passage met beletselteken |
| Met | `person` in plaats van de profielfoto |
| Risico | Het mag nooit op een schermafdruk lijken die wij niet hebben gezien. Daarom een eigen vorm en geen kopie van X of Instagram, en geen aantallen likes die morgen anders zijn |
| Automatisch | Matig, door controle van echtheid |

### V07 `chart`

| | |
| --- | --- |
| Gebruik | De vorm van de ontwikkeling is het nieuws |
| Niet | Met minder dan vier punten. Dan is het `stat` of `versus` |
| Opbouw | Titel die zegt wat je ziet, lijn of staven, eindwaarde groot, bron |
| Plek en maat | `onder`, 880 bij 420 tot 520 |
| Letter | Titel 42, waarden 40 tot 54, as 28 |
| Beweging | Lijn groeit in 24 tot 36 frames en eindigt op het gesproken woord |
| Duur | Minimaal 3 s, aanbevolen 3,5 tot 5 s |
| Nodig | Punten met waarde, eenheid, periode, bron |
| Optioneel | Hoofdpunt, tweede reeks in blauwgrijs, gebeurtenis op de lijn |
| Varianten | Lijn tot 60 punten, staven tot 6 |
| Lange tekst | Titel hooguit 40 tekens |
| Schaal | Staven altijd vanaf nul. Een lijn mag afwijken, dan staat de onderste waarde erbij |
| Met | `stat` als eindwaarde, dat is ingebouwd |
| Automatisch | Tekenen goed, gegevens vinden matig |

### V08 `versus`

| | |
| --- | --- |
| Gebruik | Precies twee kanten, zelfde eenheid of zelfde eigenschap |
| Niet | Bij ongelijke zaken. Nooit om een gelijkwaardigheid te suggereren die er niet is |
| Opbouw | Twee kolommen met een dunne lijn, naam, waarde, eenheid. Rood en blauwgrijs, gelijk aan de landen op de kaart |
| Plek en maat | `onder`, 880 bij 280 tot 520 |
| Letter | Waarde 150, naam 40, uitleg 34 |
| Beweging | Eerst links, daarna rechts, elk op het eigen woord |
| Duur | Minimaal 2,5 s, aanbevolen 3 tot 4 s |
| Nodig | Twee namen, twee waarden, eenheid, bron |
| Optioneel | Vlag, portret, logo |
| Lange tekst | Naam hooguit 14 tekens |
| Met | Niets anders tegelijk |
| Automatisch | Goed |

### V09 `timeline`

| | |
| --- | --- |
| Gebruik | De volgorde of de wachttijd is het nieuws |
| Niet | Bij twee data die ook in één zin passen |
| Opbouw | Staande lijn met jaar of tijd, punt en korte tekst. De huidige stap is rood |
| Plek en maat | `onder`, 880 bij 250 tot 440 |
| Letter | Datum 48, tekst 42 |
| Beweging | Lijn groeit, elke stap op het eigen woord |
| Duur | 1 s per stap, minimaal 3 s |
| Nodig | Twee tot vier stappen met datum en tekst, bron |
| Optioneel | Huidige stap, stap in de toekomst als open punt |
| Lange tekst | Hooguit 24 tekens per stap |
| Met | Niets anders tegelijk |
| Automatisch | Goed |

### V10 `object`

| | |
| --- | --- |
| Gebruik | De kijker moet een ding begrijpen, zoals een chip, een drone of een onderdeel |
| Niet | Als versiering, of als hetzelfde voorwerp op de kaart al genoeg zegt |
| Opbouw | Vrijstaand voorwerp met zachte schaduw. Hooguit drie aanwijzers met een dunne lijn |
| Plek en maat | `onder`, 600 tot 880 bij 400 tot 520. Logo 480 bij 240 op een wit blok |
| Letter | Aanwijzer 36 |
| Beweging | Draait langzaam. Aanwijzers komen op hun woord |
| Duur | Minimaal 2 s, met aanwijzers 1,2 s per aanwijzer |
| Nodig | Voorwerp uit de bibliotheek of een vrijstaande afbeelding, naam |
| Optioneel | Aanwijzers met plek en tekst, bron |
| Lange tekst | Aanwijzer hooguit 18 tekens |
| Ontbreekt het voorwerp | Gebruik `media`. Teken geen technische details die niet uit een bron komen |
| Met | `stat` als hoek |
| Automatisch | Los uit de bibliotheek goed, met aanwijzers zwak |

Een los voorwerp kan de bestaande tekeningen uit `src/kaart/vormen.ts` gebruiken. Die zijn gemaakt om klein op de kaart te staan. Op 800 pixels breed zijn ze waarschijnlijk te grof, dat moet eerst worden bekeken.

### Combineren

Standaard staat er één visual. Een tweede mag alleen als vaste combinatie die als één blok is ontworpen. Een systeem dat losse blokken naast elkaar legt, geeft precies de verzameling losse kaarten die we niet willen.

| Eerste | media | stat | article | person | quote | post | chart | versus | timeline | object |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **media** | reeks | hoek | na elkaar | na elkaar | na elkaar | na elkaar | nee | nee | na elkaar | nee |
| **stat** | hoek | nee | na elkaar | na elkaar | nee | nee | ingebouwd | nee | nee | hoek |
| **article** | na elkaar | na elkaar | stapel | na elkaar | nee | nee | nee | nee | nee | nee |
| **person** | na elkaar | na elkaar | na elkaar | twee personen | samen | samen | nee | ingebouwd | nee | nee |
| **chart** | nee | ingebouwd | nee | nee | nee | nee | nee | nee | nee | logo in titel |

`quote`, `post`, `versus`, `timeline` en `object` staan verder alleen. Hoek betekent dat een klein `stat` van hooguit 360 bij 150 pixels over een hoek van het hoofdbeeld valt. Een vaste combinatie blijft onder de 30 procent bedekking.

## F. Zo wordt er gekozen

Dit wordt een stap in de skill, na de keuze van de berichten en tegelijk met het script.

1. **Zeg per zin wat de kaart vertelt.** Kan de kaart het hele werkwoord naspelen, dan komt er geen visual.
2. **Stel de bewijsvraag.** Wat moet de kijker zien dat de kaart niet kan tonen? Het antwoord wijst de soort aan.
3. **Toets de drempels.** Zijn de gegevens er, zijn ze gecontroleerd en is er genoeg leestijd? Zo nee, dan vervalt de keuze.
4. **Leg alle visuals naast elkaar.** Kijk naar herhaling en rust over de hele film en vervang de zwakste.
5. **Schrijf één zin reden** in het veld `reden`. Wie geen reden kan geven, heeft geen visual nodig.

| Wat moet de kijker zien? | Eerste keuze | Als dat er niet is |
| --- | --- | --- |
| Dat het echt gebeurde | `media` met beeld van de gebeurtenis | Archiefbeeld met label, of alleen kaart |
| Over wie het gaat | `person` | Naam op de kaart |
| Wat iemand precies zei | `quote`, of `post` als het online stond | `article` met de letterlijke kop |
| Wat een bron beweert of betwist | `article` | Alleen de stem, met naam van de bron |
| Hoe groot het is | `stat` | Niets, noem het in de stem |
| Hoe het veranderde | `chart` bij vier punten of meer | `stat` met verandering |
| Hoe twee kanten verschillen | `versus` | Twee kleuren op de kaart |
| Wanneer het gebeurt | `timeline` | `stat` met een jaar |
| Hoe iets werkt | `object` | `media` met een kring |
| Waar het is, of waar het heen gaat | Alleen kaart | |

Bij gelijke geschiktheid telt deze volgorde: echt beeld van de gebeurtenis, een gezicht, een getal, tekst. Bij ernstig nieuws geen hoeken, geen reeks en rustiger wisselen.

### Regels voor herhaling

- Dezelfde soort hooguit twee keer achter elkaar, en dan met een andere variant.
- Hooguit twee `article` en vier `stat` per film.
- Minstens vier verschillende soorten per film.
- Minstens twee passages van 1,5 tot 5 seconden met alleen de kaart.
- De eerste visual staat er op het eerste frame.

Dit zijn meldingen en geen verboden. Alleen ontbrekende gegevens, te veel bedekking en minder dan 80 procent van de nodige leestijd stoppen de render. Tussen 80 en 100 procent komt er een melding.

### Timing

| Onderdeel | Norm |
| --- | --- |
| Visuals per bericht van 8 tot 15 s | Een tot drie, gemiddeld een wissel per 3,5 tot 5 s |
| Artikel en citaat | 0,6 s plus 0,25 s per woord, minimaal 2,5 s |
| Post | 0,8 s plus 0,25 s per woord, minimaal 2,5 s |
| Getal | 1,8 s |
| Grafiek | 3 s, waarvan minstens 1,2 s na de laatste beweging |
| Persoon | 1,6 s |
| Op en af | 9 tot 11 frames en 6 frames |
| Weg | Zodra de stem een nieuw onderwerp begint, of het onderwerp op de kaart verhuist |
| Langer laten staan | Als de zin er nog over gaat en er iets blijft bewegen |

De leesnormen zijn een voorzichtige vuistregel voor een jonge kijker die Engels als tweede taal leest en tegelijk ondertiteling volgt. Ze komen niet uit eigen onderzoek. Toets ze met een paar kijkers uit de doelgroep.

Beweging komt in drie snelheden. De camera beweegt altijd langzaam door, de kaart speelt per zin een handeling en een visual wisselt per gedachte. Alle drie tegelijk laten pieken maakt het onrustig. Laat een visual daarom niet opkomen in de seconde waarin de camera naar een ander land vliegt.

## G. De aflevering opnieuw samengesteld

Tekst, stem, camera en animaties op de kaart blijven gelijk. Alles staat op `onder`, tenzij er iets anders staat.

| Tijd | Onderwerp | Stem | Op de kaart | Eerste visual | Tweede | Reden |
| --- | --- | --- | --- | --- | --- | --- |
| 0,0 tot 5,3 | Finland | A Russian missile flew into Finland | Raket, straaljagers, knal | `media` crash site | geen | Echt beeld, meteen op het eerste frame |
| 5,6 tot 8,5 | Finland | Now Putin says he regrets it | Lijn Helsinki naar Moskou | `person`, Poetin en Stubb | geen | De zin gaat over Poetin. Er moet nog een foto van hem worden gekozen. Tot die tijd Stubb links met zijn naam |
| 8,7 tot 12,6 | Finland | One missile expert says the route looks planned | Route en gebied | `article` CNN | geen | Omstreden punt, dus de bron telt. Nu met 3,9 s leestijd |
| 12,6 tot 14,0 | Finland | An accident, or a test? | Cirkels en vraagteken | geen | geen | De vraag krijgt rust |
| 14,0 tot 19,7 | EU | Bulgaria and Romania celebrate twenty years | Landen lichten op, sterren | `media` Boekarest 2007 | geen | Het feest van toen |
| 19,9 tot 22,1 | EU | Economies have grown by about half | Steden komen omhoog | `stat` verandering | ingebouwde staven | Het getal is het nieuws |
| 22,1 tot 26,2 | EU | Now others want in | Lijnen naar Brussel | geen | geen | De kaart speelt de zin volledig na. Het artikel van The European Sting vervalt |
| 26,2 tot 29,2 | Turkije | The EU wants public money to go to cars made in Europe | Munten naar de fabriek | `article` Bosphorus News | geen | Legt uit dat Turkije buiten de regels valt |
| 29,4 tot 33,6 | Turkije | Turkey builds cars for Europe too | Auto's rijden, de lijn breekt | `media` fabriek | geen | Laat zien om welk werk het gaat |
| 33,8 tot 36,7 | Turkije | Exports will drop by more than half | Rij auto's krimpt | `stat` verandering | ingebouwde staven | Komt op bij exports, dan staat het er 2,9 s in plaats van 1,7 |
| 36,9 tot 40,0 | Turkije | A business leader warns | Fabriek en stempel | `quote`, anders `article` | geen | Een citaat werkt sterker. Alleen als de letterlijke woorden in de bron staan |
| 40,0 tot 45,5 | Herstelfonds | EU countries borrowed money together | Sterren, lijnen, munten | geen | geen | De foto met vlaggen is alleen illustratie. De kaart legt samen lenen beter uit |
| 45,5 tot 49,6 | Herstelfonds | Thirty-three billion euros | Munten naar drie landen | `stat` bedrag | geen | Het hoofdfeit |
| 49,8 tot 52,0 | Herstelfonds | In Italy, it helped build railways | Trein Genua naar Milaan | `media` tunnel | lijn naar Genua | Maakt het geld concreet |
| 52,2 tot 54,7 | Herstelfonds | Paying it back takes until 2058 | Munten terug | `stat` jaar | geen | Een `timeline` met 2026, 2028 en 2058 vertelt meer maar vraagt 3 s. Er is 2,7 s |
| 54,9 tot 57,6 | Oekraïne | Russia hit Ukraine's power grid again | Raketten en drones | `media` Kyiv | geen | Het echte beeld van vannacht. Kandidaat voor het grote formaat |
| 57,8 tot 60,0 | Oekraïne | Over four hundred thousand homes went dark | Steden worden donker | `stat` getal | geen | Omvang |
| 60,1 tot 64,6 | Oekraïne | 223 miners got stuck | Mijn, zone, stempel ALL 223 SAFE | `media` mijn | lijn naar de plek | Plek herkenbaar maken |
| 64,8 tot 66,8 | Oekraïne | Now a two-day truce should begin | Zone kleurt groen, klok | geen | geen | Het artikel van NBC had 2,0 s en was niet te lezen |
| 66,8 tot 69,2 | Oekraïne | Fourteen hundred prisoners are being swapped | Vrachtwagens heen en weer | `stat` getal | geen | Het getal met bron |
| 69,2 tot eind | Slot | Follow for more | Bol | volgscherm | geen | Ongewijzigd |

**Wat dit oplevert.** Nooit een vlak over de volle breedte. Van nul naar 13 seconden alleen kaart, 19 procent van de tijd. Van vijf naar twee of drie artikelen. Elk artikel dat blijft, haalt de leestijd of zit er hooguit een halve seconde onder.

**Wat dit blootlegt.** Deze aflevering heeft zes getallen, meer dan de norm van vier. Dat los je niet op met vormgeving. De volgende aflevering heeft in het script minder cijfers en meer mensen nodig.

## H. Techniek

### Wat blijft, verandert en nieuw is

| Blijft | Verandert | Nieuw |
| --- | --- | --- |
| Kaart, namen, animaties, camera, penseel | `regie.ts` wordt een gedeelde opstelling zonder kleuren | `src/visuals/`: per soort de velden, maten en leestijd, zonder tekening |
| Stem, woordtijden, `zoekMoment` | `Lagen.tsx`: `Onderhelft`, `breed` en `smal` vervallen | `src/visuals/register.ts` |
| Beeld, toestemming, `beeld.json` | `labels.ts` houdt ondertitel en visual op hun nieuwe plek vrij | `src/opstelling.ts` |
| `plan.ts` als gedeeld tijdplan | `aflevering.ts` krijgt `visuals` per bericht | De proefbank en `scripts/visuals.ts` |
| Alles van `default` voor bestaande afleveringen | `ritme.ts`, `overzicht.ts`, `controle.py`, `bronnenlijst.ts`, `voorbereiden.ts` en `kijkblad.py` lezen ook `visuals` | Nieuwe tekeningen in `src/themas/nos/visuals/` |

### Register

Gegevens en grenzen horen bij de visual, de tekening bij het thema. TypeScript dwingt af dat een thema elke soort tekent of uitdrukkelijk zegt dat het hem niet heeft.

```ts
// src/visuals/quote.ts, zonder React en dus los te testen
export const quote = maakSoort({
  id: 'quote',
  velden: z.object({tekst: z.string(), naam: z.string(), functie: z.string(), bron: z.url(), persoon: z.string().optional()}),
  plekken: ['onder'],
  maat: (d) => (d.persoon ? {breed: 880, hoog: [560, 640]} : {breed: 880, hoog: [280, 460]}),
  duur: (d) => Math.max(2.5, 0.6 + 0.25 * woorden(d.tekst)),
  grenzen: {woorden: 16},
});

// src/themas/types.ts
type Thema = { /* bestaand */ visuals: Partial<{[K in Soort]: React.FC<Visual<K>>}> };
```

De hoogte van een blok hangt af van de tekst. Die wordt gemeten in de browser, want alleen daar is de letter geladen. De opstelling rekent dus met de grenzen en het blok groeit daarbinnen vanaf de onderkant.

### Datastructuur

Het voorbeeld in de opdracht werkt met seconden. Dat raad ik af, omdat elke nieuwe stem dan alles verschuift. De bestaande woorden zijn beter. Twee kleine aanvullingen zijn nodig: `economies#2` voor de tweede keer dat een woord valt, en een visual die vanzelf stopt als de volgende begint.

```json
{
  "werkwijze": 4,
  "theme": "NOS",
  "scenes": [{
    "id": "finland",
    "zinnen": [{"tekst": "Last week, a Russian missile flew into Finland, until a fighter jet shot it down."}],
    "visuals": [
      {"soort": "media", "beeld": "brand", "titel": "Crash site, Finland", "uitleg": "23 Dec",
       "bij": "begin", "tot": "Putin", "reden": "Echt beeld van de inslag"},
      {"soort": "article", "uitgever": "CNN", "datum": "2026-12-29", "kop": "...", "markeer": "analysts are less sure", "url": "https://...",
       "bij": "But one", "tot": "accident", "reden": "De verklaring is omstreden"}
    ]
  }]
}
```

`plek` en `variant` zijn optioneel en staan er alleen bij een bewuste afwijking. Pixels staan nooit in een aflevering.

### Bestaande afleveringen en regressie

- `werkwijze` 3 blijft geldig. Een vertaling zet `vensters` en `kaartjes` in het geheugen om naar visuals. Het afleveringsbestand verandert niet. Het thema NOS gebruikt die vertaling en krijgt dus ook voor de aflevering van 30 december de nieuwe indeling.
- `default` blijft voor werkwijze 3 de huidige lagen gebruiken en moet pixelgelijk blijven. De vergelijking op 90 beelden uit vijf afleveringen bestaat al als werkwijze en wordt een vast script.
- `default` tekent bij werkwijze 4 eerst alleen `media`, `stat`, `article` en `chart`. Vraagt een aflevering iets anders, dan stopt de render met een duidelijke melding. Elke soort die later in `default` komt, moet wel in de stijl van `default` worden ontworpen.
- NOS verandert bewust van uiterlijk. Films die al in NOS zijn gemaakt, worden niet stilzwijgend vervangen.

### Proefbank

Geen Storybook. Dat draait in een gewone browser met een eigen klok, terwijl onze visuals een framenummer, een lens en voorbereide beelden nodig hebben. Een extra Remotion-compositie `Proefbank` gebruikt exact dezelfde code als de film.

| Opdracht | Geeft |
| --- | --- |
| `node scripts/visuals.ts` | Eén blad met alle soorten en varianten |
| `node scripts/visuals.ts quote` | Een blad voor één soort: korte en lange tekst, alle plekken, op en af |
| `--grond neutraal`, `transparant`, `kaart` of `druk` | De ondergrond. Bij `druk` lopen er animaties en ondertiteling mee |
| `--film` | Een korte clip, om de beweging te beoordelen |
| `npm run studio` | Alles live aanpassen op een eigen computer |

De voorbeeldgegevens staan in één vast bestand met zichtbaar verzonnen tekst en vrij beeld. Ze gaan mee in de tests, dus een kapotte variant valt meteen op.

### Automatische controle

| Controle | Hoe | Betrouwbaar |
| --- | --- | --- |
| Kaart vult altijd 1080 bij 1920 | Test op de compositie, plus een vergelijking van hoeken en rand in de film | Ja |
| Geen vlak over de volle breedte, bedekking onder 30 procent | Berekend uit de opstelling | Ja |
| Marges, binnen het scherm, geen overlap met ondertitel | Berekend uit de opstelling | Ja |
| Twee visuals nooit tegelijk, ook niet tijdens een wissel | Berekend per frame | Ja |
| Leestijd, verplichte velden, bestanden, bronnen | Vóór de render | Ja |
| Tekst past zonder afkappen | Gemeten in de browser tijdens de render | Ja |
| Onderwerp op de kaart vrij | Berekend uit camera en plaatsen | Grotendeels |
| Zelfde uitkomst bij opnieuw renderen | Twee keer enkele frames vergelijken | Ja |
| Juiste persoon, passend beeld, eerlijke uitsnede | Kijken | Nee, oordeel |
| Compositie, rust, of het pakt | Kijken op telefoongrootte | Nee, oordeel |

## I. Volgorde

| Fase | Wat | Resultaat |
| --- | --- | --- |
| 1. Doorlopende kaart | `Onderhelft`, `breed` en `smal` weg, losse blokken, ondertitel onder, namen op de nieuwe indeling, regel over het tweede beeld aanpassen, controle op bedekking | De aflevering van 30 december opnieuw in NOS. Verreweg de meeste winst voor het minste werk |
| 2. Fundament | `visuals` in de aflevering, register, gedeelde opstelling, vertaling van werkwijze 3, proefbank | Geen zichtbaar verschil, wel de basis voor alles hierna |
| 3. Mensen en uitspraken | `person` in kader, `quote`, `post` | Meer gezichten en minder koppen |
| 4. Uitleg | `chart` met lijn, `versus`, `timeline`, reeks in `media` | Rijkere uitleg, minder losse getallen |
| 5. Regie | De keuzestappen in de skill, meldingen voor herhaling en leestijd | Elke nieuwe aflevering stelt zichzelf samen |
| 6. Later, na bewijs | Vrijstaande portretten, voor en na, `object` met aanwijzers, alle soorten in `default` | Alleen als eerdere afleveringen erom vragen |

Fase 5 kan deels meelopen met fase 3, want de keuzeregels zijn vooral tekst.

**Voorlopig niet bouwen**

- Een opstelling die tijdens de film meebeweegt.
- Negen posities.
- Een model dat met punten zelf kiest.
- Nagebouwde schermen van X, Instagram en TikTok.
- Een previewpagina met knoppen, zolang een blad en een clip volstaan.
- Losse 3D-modellen.

### Wat ik zelf anders zou doen

Ik zou minder bouwen en vaker testen. Na fase 1 zou ik twee afleveringen publiceren of aan een paar jongeren laten zien, voordat fase 3 begint. Of een kijker van 16 blijft hangen, hangt meer af van de eerste twee seconden en van gezichten dan van een tiende soort kaartje.

### Nog te beslissen

| Vraag | Aanbeveling |
| --- | --- |
| Ondertitel onder het beeld of op de oude plek | Onder het beeld |
| Tien visuals met varianten of de lijst van 24 | Tien |
| Passages met alleen kaart toestaan | Ja, minstens twee per film |
| Eerst fase 1 zien of alles in één keer | Eerst fase 1 |

## Wat niet is getest

- De proefontwerpen zijn stilstaande beelden. Hoe wissels aanvoelen, is niet bekeken.
- De plek van de ondertitel is getoetst aan onze eigen veilige zones en niet in de apps zelf.
- Vrijstaande portretten zijn niet geprobeerd met een echte foto.
