---
name: nieuwe-aflevering
description: Maakt een nieuwe weekaflevering van Nederland in 60 seconden, van nieuwsselectie en beeldresearch tot gecontroleerde render. Gebruik dit als de gebruiker vraagt om een nieuwe aflevering, het nieuws van deze week, of een periode opgeeft.
---

# Nieuwe weekaflevering

De gebruiker geeft alleen de periode op. Doe de rest zelfstandig en vraag geen beeldmateriaal. Neem `afleveringen/2026-12-29-v2.json` als voorbeeld. Het schema met uitleg staat in `src/aflevering.ts`.

## 1. Nieuws en feiten

1. Zonder opgegeven periode geldt vandaag in Europe/Amsterdam (`TZ=Europe/Amsterdam date`) plus de zes dagen ervoor. De editie heet naar de laatste dag.
2. Zoek drie gebeurtenissen met nieuwswaarde voor heel Nederland. Begin bij de NOS-feeds (`https://feeds.nos.nl/nosnieuwsalgemeen` en `nosnieuwsbinnenland`) en zoek per verhaal de primaire bron, zoals rechtspraak.nl, knmi.nl, cbs.nl, rijksoverheid.nl of een gemeente.
3. Lees de bronnen zelf. Controleer cijfers, namen, plaatsen en datums. Houd gebeurtenis en publicatie uit elkaar. Spreken bronnen elkaar tegen, kies dan de voorzichtige formulering.
4. Neem voorbehouden over. Mogelijk, zeker (als ondergrens) en voorlopig horen ook in de kop, de stem en de grafiek. Let op of een datum bij het besluit hoort of alleen bij een gevolg ervan. Zijn niet alle plaatsen bekend, noem ze dan voorbeelden.

## 2. Tekst en stem

1. Kopieer het voorbeeld naar `afleveringen/<datum>.json` en vervang alle inhoud. Vul per scène `kernclaim`, `gebeurtenisdatum` en `bronnen` in.
2. Schrijf 105 tot 118 woorden in korte zinnen. Begin met het sterkste feit. Vertel wat er gebeurde, waar en waarom het ertoe doet.
3. Zet getallen en afkortingen in `uitspraak` zoals ze moeten klinken.
4. Draai `python scripts/spraak.py afleveringen/<naam>.json`. Het geheel duurt hooguit 60 seconden. Is het langer, schrap dan inhoud en verhoog niet het tempo.

## 3. Draaiboek

Maak het draaiboek na de stem en vóór het beeld. Loop per scène de zinnen in `public/werk/<naam>/tijdlijn.json` langs en vul `draaiboek` in. Elke regel heeft het gesproken woord waarop iets begint (`op`), de passage, wat de kijker wil zien of begrijpen (`kijker`), de beeldvorm (`vorm`) en de bron. De render weigert een draaiboek waarvan een regel niet terugkomt in de montage.

Kies de vorm per verhaal. Geografie vraagt om de kaart, een product om een detailfoto, een ontwikkeling over de tijd om een grafiek. Wissel overzicht, detail en gevolg af en laat per shot één ding de aandacht trekken.

## 4. Beeldresearch

1. Zoek per verhaal op gebeurtenis, plaats, organisatie, persoon of exact product, in het Nederlands en Engels. Zoek altijd ook naar video.

   ```bash
   python scripts/beeld.py zoek "KNMI" "KNMI De Bilt" --soort video --overzicht
   python scripts/beeld.py zoek "Ray-Ban Meta" --soort foto --aantal 20 --overzicht
   ```

2. Bekijk het overzichtsblad en daarna de kandidaten zelf. Bij video bekijk je losse frames over de hele lengte. Klopt het onderwerp, de plaats en de productversie niet aantoonbaar, sla het dan over.
3. Kies video als de beweging iets laat zien wat een foto minder goed kan. Kies anders een foto met één duidelijk detail. Vermijd herkenbare privépersonen bij een beladen onderwerp.
4. Haal het beeld op. Het script weigert licenties die publiceren of bewerken niet aantoonbaar toestaan. Verkies publiek domein, CC0 en CC BY boven CC BY-SA.

   ```bash
   python scripts/beeld.py haal <naam> <beeldnaam> "File:..." --passage "..." --reden "..."
   python scripts/beeld.py haal <naam> <beeldnaam> openbeelden:30574 --start 18.15,39.36 --duur 1.4,2 --passage "..." --reden "..."
   ```

   Voor beeld van een officiële site met een duidelijke licentie gebruik je `--url` met `--bronpagina`, `--maker`, `--licentie` en `--licentieUrl`. Nieuwsfoto's en filmpjes van sociale media vallen af, tenzij hergebruik daar uitdrukkelijk is toegestaan.
5. Wikimedia Commons is soms druk. Draai zoekopdrachten dan na elkaar op de achtergrond en ga door met ander werk. Doe je niet voor als een browser. Lukt het niet, noem dan het domein en gebruik het alternatief.
6. Zet elk beeld in `vensters` met een `titel`, een `label` (Archiefbeeld, Productfoto, Illustratie, Foto of Video) en altijd een `alternatief`. Met `naar` schuift een foto op een gesproken woord naar een detail, met `kring` komt daar een ring omheen. Beeld dat niet van de gebeurtenis zelf is, krijgt een label dat dat zegt.

## 5. Montage

- `opening.onderregel` zet de kop vrij boven de horizon, leesbaar vanaf het eerste frame. De eerste camerastand toont Nederland al herkenbaar.
- Een opsomming van plaatsen krijgt `"reeks": true`, zodat ze één voor één oplichten. Hooguit drie of vier tegelijk.
- Een bevestigd aantal krijgt een `cijfer` met `"groot": true`. Een melding krijgt een `bronkaart` met afzender en datum. Schrijf die als samenvatting en niet als citaat.
- Een jaarreeks krijgt `klimaatstreepjes` met `"breed": true` en `jaren` die op hun woord oplichten.
- Laat de camera stilstaan terwijl een venster of cijfer in beeld is. Een `plaats` met `breedte` 90 tot 160 en `hoogte` 0.37 tot 0.42 laat onderin ruimte.
- Gebruik `afsluiting` voor de bronregel in het laatste nieuwsbeeld. Laat `slot` dan weg.
- Teken alleen een route als de bron een echte verplaatsing beschrijft.

## 6. Controle en oplevering

1. Render eerst stilstaande beelden met `node scripts/render.ts <naam> --beelden 0,2,5` op alle momenten uit het draaiboek. Bekijk ze en corrigeer.
2. Render de video en draai `python scripts/controle.py <naam>` en `python scripts/beeld.py controleer <naam>`.
3. Bekijk de film op telefoongrootte. Let op het eerste frame, de timing, locaties, uitsneden, naamsvermelding, overlap en de laatste seconde. Controleer ook of het verhaal zonder geluid te volgen is.
4. Leg het afleveringsbestand en de map `public/beeld/<naam>` samen vast in git, zodat elke latere render dezelfde beelden gebruikt.
5. Geef per verhaal het gebruikte beeld, de herkomst, de reden en de onzekerheden. De gebruiker publiceert zelf.
