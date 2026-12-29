---
name: nieuwe-aflevering
description: Maakt een nieuwe aflevering van Nederland in 60 seconden met precies vier nieuwsberichten, van nieuwsselectie en beeldresearch tot gecontroleerde render, en hervat een bestaande editie met een goedgekeurd beeld. Gebruik dit als de gebruiker vraagt om een nieuwe aflevering, het (Nederlandse) nieuws of nieuwsoverzicht van vandaag of deze week, een periode opgeeft, of toestemming voor een beeld meldt.
---

# Nieuwe aflevering

De gebruiker geeft hooguit een dag, week of periode op. Doe de rest zelfstandig en vraag geen beeldmateriaal. Dit bestand geeft de volgorde. De vaste afspraken staan in `CLAUDE.md` en de smaak in `docs/regie.md`. Lees beide eerst. De velden staan met uitleg in `src/aflevering.ts`.

| Stap | Resultaat |
| --- | --- |
| 1. Periode | `selectie`, `periode` en `datum` |
| 2. Kandidaten met beeld | `redactie/<naam>.md` met circa zes kandidaten |
| 3. Keuze van vier | Vier berichten met feiten en bronbeeld in het afleveringsbestand |
| 4. Script en storyboard samen | Tekst, handeling en beeld per bericht |
| 5. Het geheel beoordelen | Eén overzicht met vier regels, volgorde vastgesteld |
| 6. Stem | Gemeten woordtijden, hooguit 60 seconden |
| 7. Montage | Alles op zijn woord |
| 8. Controle en testversie | Film, beeldverslag en vastgelegde stem |
| 9. Beeld vrijgeven | Publicatieversie van dezelfde editie |

## Wie doet wat

De hoofdsessie kiest de vier berichten en is de enige die het afleveringsbestand, `redactie/` en `beeld.json` schrijft. De rollen hieronder kan zij zelf vervullen of aan subagents geven.

| Rol | Krijgt | Levert | Wanneer |
| --- | --- | --- | --- |
| Nieuws- en beeldonderzoeker | Periode, peildatum en een deel van de kandidaten | De velden van stap 2 per kandidaat, als tekst | Stap 2, hooguit drie tegelijk |
| Scriptredacteur | De vier gecontroleerde kandidaten | Kop, tekst en `verhaal` | Stap 4 |
| Beeldregisseur | Dezelfde vier kandidaten en de tekst | `handeling`, `overgang` en `draaiboek` | Stap 4, samen met de scriptredacteur |
| Eindredacteur | Alleen de film, het afleveringsbestand, `redactie/<naam>.md` en `docs/regie.md` | Een lijst met fouten en tijdcodes, zonder zelf iets te wijzigen | Stap 8, met een frisse blik |

Een feit dat niet in de gecontroleerde kandidaten staat, komt er bij script of beeld niet alsnog in. Ga dan terug naar de bron. Renderen gebeurt alleen met de bestaande scripts.

## 1. Periode

Kijk eerst hoe laat het is met `TZ=Europe/Amsterdam date`.

| De gebruiker vraagt | `selectie.soort` | Periode | Naam |
| --- | --- | --- | --- |
| Een datum of periode | `periode`, of `dag` bij één datum | Precies wat er gevraagd is, dit gaat voor alles | `<laatste dag>-periode` of `<datum>-dag` |
| Vandaag, dagelijks, dageditie | `dag` | Vandaag en gisteren, voor het nieuws van de afgelopen 24 uur | `<datum>-dag` |
| Deze week, weekoverzicht of niets bijzonders | `week` | Vandaag en de zes dagen ervoor | `<datum>-week` |

- Zoek bij een dag nooit verder terug, ook niet als er weinig nieuws is. Vind je geen vier goede berichten, meld dat dan en vraag of de periode ruimer mag.
- `datum` is de laatste dag van de periode. Loopt een gevraagde periode door in de toekomst, dan eindigt ze vandaag.
- `peildatum` is de dag waarop je de feiten voor het laatst hebt nagekeken. Zet het tijdstip in `bronnenGeraadpleegd` en de vraag van de gebruiker in `opdracht`.
- Bestaat de naam al, zet er dan `-v2` achter.
- Noem de gekozen periode in één zin voordat je begint met zoeken.

## 2. Kandidaten met hun beeld

Zoek circa zes gebeurtenissen met nieuwswaarde voor heel Nederland. Begin bij de NOS-feeds (`https://feeds.nos.nl/nosnieuwsalgemeen` en `nosnieuwsbinnenland`) en zoek per verhaal de primaire bron, zoals rechtspraak.nl, knmi.nl, cbs.nl, rijksoverheid.nl of een gemeente. Doe dit vóór er een script is.

1. Lees de bronnen zelf. Controleer cijfers, namen, plaatsen en datums. Houd gebeurtenis en publicatie uit elkaar. Spreken bronnen elkaar tegen, kies dan de voorzichtige formulering.
2. Open per serieuze kandidaat de oorspronkelijke publicatie en bekijk welke foto, video, kaart of dataset er echt in staat. Bewaar een persfoto alleen buiten de repository.

   ```bash
   python scripts/beeld.py artikel https://...
   ```

3. Vergelijk met eerdere edities. Komt een onderwerp terug, dan moet er een concrete nieuwe ontwikkeling zijn.

   ```bash
   jq -r 'select(.soort == "nieuws") | .datum as $d | .scenes[] | select(.kop) | [$d, .kop, .kernclaim] | @tsv' afleveringen/*.json | sort -u
   ```

Schrijf alle kandidaten in `redactie/<naam>.md`, ook de afvallers.

```markdown
## Korte naam van de kandidaat
- Nieuwe ontwikkeling: wat er is gebeurd, waar en op welke datum
- Voor de kijker: wat iemand hiervan merkt
- Bevestigd: de feiten, met link en publicatiedatum
- Voorbehoud: wat nog niet vaststaat
- Bronbeeld: wat er concreet op te zien is, met adres, onderschrift, maker, datering en rechten
- Zichtbaar te maken: de handeling of vergelijking die het verhaal kan dragen
- Eerder gebracht: nee, of in welke editie en wat er nu nieuw is
- Besluit: gekozen of afgevallen, met de reden
```

## 3. Keuze van vier

Nieuwswaarde is leidend. Zijn berichten daarin vergelijkbaar, kijk dan naar de kwaliteit van het bronbeeld, naar wat je zichtbaar kunt maken en naar afwisseling binnen de aflevering. Vul in `redactie/<naam>.md` elk besluit in.

Maak daarna `afleveringen/<naam>.json` met `"soort": "nieuws"`, `"regie": true`, `"werkwijze": 2`, `selectie` en vier scènes met `kernclaim`, `gebeurtenisdatum` en `bronnen`.

Leg per gekozen bericht het beeld uit de publicatie vast, met het onderschrift letterlijk. Laat `--opname` weg als de opnamedatum er niet staat, dan meldt het beeldverslag dat die onbekend is.

```bash
python scripts/beeld.py kandidaat <naam> <beeldnaam> --artikel https://... --uitgever "..." --titel "..." --gepubliceerd 2026-12-27 --url https://...jpg --toont "..." --onderschrift "..." --maker "..." --persbureau "..." --credit "..." --breedte 2560 --hoogte 1707 --reden "..."
```

Heeft geen enkele bron een passend beeld, zoek dan vrij beeld van de gebeurtenis, de plek, de persoon of het exacte product, in het Nederlands en Engels en ook naar video.

```bash
python scripts/beeld.py zoek "Ray-Ban Meta" --soort foto --aantal 20 --overzicht
python scripts/beeld.py haal <naam> <beeldnaam> "File:..." --passage "..." --reden "..."
python scripts/beeld.py haal <naam> <beeldnaam> openbeelden:30574 --start 18.15,39.36 --duur 1.4,2 --passage "..." --reden "..."
```

- Bekijk elke kandidaat zelf, bij video losse frames over de hele lengte. Klopt onderwerp, plaats of productversie niet aantoonbaar, sla het dan over.
- Verkies publiek domein, CC0 en CC BY boven CC BY-SA. Voor een officiële site met een duidelijke licentie gebruik je `--url` met `--bronpagina`, `--maker`, `--licentie` en `--licentieUrl`.
- Vermijd herkenbare privépersonen bij een beladen onderwerp.
- Wikimedia Commons vraagt soms minuten rust. Het script wacht die af. Doe je niet voor als een browser en noem het domein als het niet lukt.
- Een bronkaart telt niet als beeld. Is er niets bruikbaars, kies dan een andere kandidaat.

## 4. Script en storyboard samen

Werk per bericht tekst en beeld tegelijk uit, met `docs/regie.md` ernaast.

1. Schrijf de kop en vul `verhaal` in met een kijkersvraag, een verrassend feit en een direct gevolg. Kies met welke van de drie of met welke situatie de stem opent.
2. Leg in `handeling` vast wat de kijker eerst ziet, wat er verandert en hoe het eindigt. Leg in `overgang` vast hoe de kijker er komt.
3. Schrijf `zinnen`. Reken op 110 tot 135 woorden voor de hele aflevering. Toets elke zin aan de bron, ook de vraag. Zet getallen en afkortingen in `uitspraak` zoals ze moeten klinken.
4. Vul `idee` en `draaiboek` in. Elke regel hangt aan een gesproken woord (`op`) en zegt bij `kijker` wat op dat woord al herkenbaar in beeld is.
5. Haal de geodata op die de handeling nodig heeft. Zoek bij een gebouw het adres in de BAG op en vergelijk het 3D-model met een foto van nu, want gebouwen worden soms gesloopt. Let bij luchtfoto's op waterstand en seizoen.

   ```bash
   pip install -r requirements-kaart.txt
   python scripts/geodata.py --help
   ```

## 5. Het geheel beoordelen

Zet de vier berichten naast elkaar voordat er een definitieve stem is.

```bash
node scripts/overzicht.ts <naam>
```

Neem drie beslissingen en verwerk ze in het bestand.

1. Welk bericht opent? De volgorde van `scenes` is de volgorde van de film.
2. Waar lijken berichten onbedoeld op elkaar? Pas de minst passende opening aan.
3. Waar mag de kijker zelf iets ontdekken, en is daar tijd voor?

Het overzicht noemt ook gelijke openingen, een te lange tekst, bronnen uit eerdere edities en alles wat nog mist. Een melding is een vraag en geen verbod. Kort in de tekst in als de schatting boven de 60 seconden komt. Zet de gekozen volgorde en de reden onderaan `redactie/<naam>.md`.

## 6. Stem

```bash
python scripts/spraak.py afleveringen/<naam>.json
```

- Laat `stem` op `tempo` 0.91 en `pauzeTussenZinnen` 0.18 staan, met `aanloop` 0.15 en `uitloop` 0.8. Gebruik `voordracht` (`vlot`, `rustig` of `gevolg`), `nadruk` en `pauze` bij een paar zinnen.
- Het script noemt de duur per bericht en stopt boven 60 seconden. Schrap dan inhoud.
- Leg `public/werk/<naam>/tijdlijn.json` naast het draaiboek en controleer of elke actie tijd heeft.

## 7. Montage

- **Opening.** Begint de film op de kaart, geef `opening` dan een `onderregel`, zodat de nieuwskop vrij boven de horizon staat. Begint hij met een foto of grafiek, laat `opening` dan weg, zet `kopBij` op `begin` en laat het venster of de grafiek ook op `begin` starten.
- **Slot.** Gebruik `afsluiting` voor de bronregel in het laatste nieuwsbeeld.
- **Treinen.** `"stijl": "spoorbaan"` met per voertuig `stopt`, `richting` en `hervat`. Kies `breedte` en `maat` zo dat twee voertuigen samen in beeld passen, bijvoorbeeld 8 kilometer breed met treinen van 2,35 kilometer. Houd `zweef` met een `zoom` van hooguit 0.02 als er iets remt.
- **Route.** `spoor` volgt het echte spoor. `verbinding` is een rechte lijn die alleen laat zien welke plaatsen verbonden zijn. Teken alleen een route als de bron een echte verplaatsing beschrijft.
- **Luchtfoto's vergelijken.** De oude rand als `stippellijn`, de nieuwe als `lijn`, met een `zweef` rond 0.05. Met `lijn` in `geodata.py` leg je een rand vast die je op de foto afleest.
- **Gebouw.** Vlieg er zo naartoe dat het boven het venster zichtbaar blijft, met `hoogte` rond 0.38. Ligt de handeling onder het venster, kies dan `"plek": "boven"` en `hoogte` rond 0.56.
- **Plaatsen.** Een opsomming krijgt `"reeks": true`, met hooguit vier namen. Zijn niet alle plaatsen bekend, noem ze dan voorbeelden.
- **Detail in een foto.** Open de foto, wacht ruim een seconde en laat dan pas `naar` met `kring` komen.
- **Venster.** Geef het een korte `titel` en zo nodig een `label` met `uitleg`. `"plek": "vol"` neemt het hele scherm. Een persoon krijgt een `rol`.
- **Bedrag.** `cijfer` met `"overname": true`, `per` en `vanaf`. Laat het venster op dat woord sluiten. Een bevestigd aantal krijgt `"groot": true`.
- **Grafiek.** `grafiek` met echte waarden in `punten`, de `eenheid` en in `boven` wat er gemeten is en over welke periode. Geef genoemde punten een `bij` en het belangrijkste `"hoofd": true`. Voor temperatuur door de jaren is er `klimaatstreepjes` met `"staven": true` en `overzichtBij`.
- **Bronkaart.** Met afzender en datum, geschreven als samenvatting en niet als citaat.
- **Op tijd leesbaar.** Zet `eerder` op 0.2 tot 0.4 bij een venster of cijfer. Een genoemd punt in een grafiek staat er vanzelf op zijn woord.
- **Geluid.** `geluiden` met `overgang` bij een reis, `detail` bij een ring, `onthulling` bij een bedrag, `stilval` of `herstart` bij een voertuig.

## 8. Controle en testversie

1. Render stilstaande beelden met `node scripts/render.ts <naam> --beelden 0,2,5` op alle momenten uit het draaiboek. Bekijk ze op telefoongrootte en corrigeer.
2. Render de testversie en controleer haar.

   ```bash
   node scripts/render.ts <naam>
   python scripts/controle.py <naam>
   ```

3. Laat de eindredacteur de film beoordelen met de controlevragen uit `docs/regie.md`. Eerst zonder geluid met afgedekte kop en ondertitels, daarna met de woordtijden ernaast. Verbeter wat klopt.
4. Leg de stem vast zodra de tekst definitief is.

   ```bash
   python scripts/spraak.py afleveringen/<naam>.json --vast
   ```

5. Leg `afleveringen/<naam>.json`, `redactie/<naam>.md`, `opname/<naam>`, `public/beeld/<naam>` en `public/geo/<naam>` samen vast in git. Controleer dat er geen persfoto zonder toestemming tussen zit.

Lever de film, ondertitels, bronnenlijst en het beeldverslag op. Zet bovenaan welke beelden nog op toestemming wachten en bij wie. Noem daarna de periode, per bericht het beeld en de reden, vervangen beelden, onzekerheden, de tijdcodes van de sterkste scènes en wat je niet kon beoordelen, zoals hoe de stem klinkt.

## 9. Beeld vrijgeven in dezelfde editie

Meldt de gebruiker toestemming of een andere status, begin dan hier. Nieuwsselectie, tekst en stem blijven staan.

1. Leg de status vast. Een vrijgegeven bestand komt in `prive/` en niet op GitHub. Gebruik `--repo-mag` alleen als de toestemming ook plaatsing in deze openbare repository dekt.

   ```bash
   python scripts/beeld.py toestemming <naam> <beeldnaam> gevraagd --datum 2026-12-29
   python scripts/beeld.py toestemming <naam> <beeldnaam> verleend --datum 2026-12-30 --door "..." --bewijs "..." --bestand /pad/naar/foto.jpg
   ```

2. Draai `python scripts/spraak.py afleveringen/<naam>.json`. Er moet staan dat de vastgelegde stem is gebruikt.
3. Kijk met stilstaande beelden uitsnede, timing, label en ring na. Zet daarna `uitsnedeVoor` bij elk venster met dit beeld op de acht tekens die de render noemt.
4. Kijk of het nieuws nog klopt. Is een feit achterhaald, meld dat dan en pas niets stilzwijgend aan.
5. Is alles vrijgegeven, maak dan de publicatieversie. Beide opdrachten stoppen als er iets openstaat.

   ```bash
   node scripts/render.ts <naam> --publicatie
   python scripts/controle.py <naam> --publicatie
   ```

Staat een bestand in `prive/`, render dan hier en niet via Actions. In een nieuwe sessie is dat bestand weg, vraag de gebruiker dan om het opnieuw mee te sturen. Is de toestemming geweigerd, zoek dan vrij beeld met `haal` en `--vervang`, of zet `"gebruik": "alternatief"` met een `gebruikReden`. Meld de vervanging bij de oplevering. De gebruiker publiceert zelf.
