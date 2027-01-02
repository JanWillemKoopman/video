# Visuals boven de kaart

De kaart loopt door de hele film en vertelt zelf mee. Daarboven staat één hoofdvisual tegelijk, gekozen uit 37 vormen. Hooguit één tweede visual staat ernaast of eroverheen als hij bij de eerste hoort. Waar en hoe groot ze staan, bepaalt de compositie uit `docs/compositions.md`. De ontwerpen komen van een designer die de gebruiker inschakelde. Claude kiest per zin zelf, zonder dat de gebruiker een vorm hoeft te noemen. Effecten binnen een visual staan in `docs/effects.md`.

## Zo kies je

Ga per zin deze vragen af en stop bij de eerste die beslist. Begin bij de inhoud en nooit bij de lijst met vormen.

1. **Vertelt de kaart het al?** Speelt de handeling de zin volledig na, laat de voorgrond dan leeg en zet die passage in `alleenKaart` met de reden. Doe dat ook als een beeld de afloop zou verklappen of een antwoord suggereert dat er niet is.
2. **Wat moet de kijker na deze zin weten dat hij nog niet hoort of ziet?** Schrijf dat op in één zin. Dat wordt `waarom`. Herhaalt de visual alleen wat de stem zegt, dan is het de verkeerde.
3. **Welk soort informatie is dat?** Kies in de tabel hieronder.
4. **Heb je alle gegevens uit een gelezen bron?** Mist er iets, volg dan de terugval in de grote tabel. Vul nooit zelf iets in. Kom je weer bij een vorm die al afviel, dan blijft alleen de kaart over.
5. **Is er genoeg tijd?** Het overzicht rekent de leestijd uit, zie Leestijd. Kort eerst in, begin dan eerder en kies pas daarna een snellere vorm.
6. **Hoe voelt het naast de vorige twee?** Is het weer dezelfde vorm, kijk dan of een andere de inhoud net zo goed vertelt. Afwisseling is nooit een reden om een slechtere vorm te kiezen.
7. **Waar moet de blik heen, en doet de kaart daar aan mee?** Kies zo nodig een effect volgens `docs/effects.md`. Laat kaart en visual hetzelfde aanwijzen en geef de rest rust.
8. **Hoe gaat het verder?** Kijk wat de volgende zin nodig heeft. Eindigt de visual op het woord waar het onderwerp wisselt?

| Wat de zin vertelt | Eerste keuze | Let op |
| --- | --- | --- |
| Er gebeurde iets en er is beeld van | `video`, anders `foto` | Echt beeld van de gebeurtenis gaat voor elke andere vorm |
| Iemand komt in het verhaal | `portret` | Alleen de persoon over wie de stem het op dat moment heeft |
| Twee mensen staan tegenover elkaar | `duo` | Alleen als ze echt tegenover elkaar staan |
| Iemand zegt iets dat het verhaal verandert | `uitspraak` in de weekaflevering, anders `quote` | Letterlijk, met bron, zie Uitspraken. Spreekt hij zelf in een clip, dan is die clip de uitspraak. Een bericht op sociale media zelf wordt `post` |
| Een bron onthult, twijfelt of spreekt tegen | `artikel` | Zijn het er meer, dan `bronnen` |
| Een wet, rapport of vonnis bepaalt het | `document` | Een letterlijke passage met pagina |
| Een naam of begrip dat de stem niet uitlegt | `kop` | Hooguit vier woorden |
| Iets duurt lang of gebeurde in stappen | `tijdlijn` | Een reis met haltes wordt `reisroute` |
| Eén getal is het nieuws | `kerncijfer` | Zeg erbij waarvan |
| Iets steeg of daalde | `groei` bij twee momenten, `trend` bij drie of meer | Geeft de bron alleen een percentage, gebruik dan `procent` |
| Twee dingen verschillen | `versus`, bij oppervlakte `schaal` | Zelfde eenheid en zelfde periode |
| Wie heeft het meest | `ranglijst`, bij stijgers en dalers `positie` | |
| Een deel van een geheel | `aandeel` bij mensen of losse dingen, met `teken` een poppetje of een vat, `ring` bij delen die samen kloppen | |
| Waar geld heen gaat | `geldstromen`, bij een begroting die verandert `waterval` | De delen moeten samen het totaal zijn |
| Hoe ver iets reikt | `bereik` | Er komt ook een echte cirkel op de kaart |
| Wie bij wie hoort | `netwerk` | Alleen relaties die een bron bevestigt |
| Het is een schatting | `raming` | Met de bandbreedte uit de bron |
| De tijd dringt | `deadline` | Telt vanaf de peiltijd in het bestand. Kies liever `tijdlijn` als de film later wordt bekeken |
| Een doel komt dichterbij | `mijlpaal` | |
| Je moet het horen | `audio` | Met transcript |
| Een uitslag | `score` | |
| Een bewering klopt niet | `feitencheck` | Alleen met bewijs dat je zelf hebt gelezen |
| Het kan twee kanten op | `scenario` | Alleen gevolgen die een bron noemt |

Vraag je bij elke zin eerst af of de kaart het zelf kan. Dat kan sinds fase 2B vaker, zie Kiezen in `docs/map-effects.md`. Een visual met cijfers die ook op de kaart staan, krijgt `gegevens` in plaats van losse getallen.

### Ritme

- Echt nieuwsbeeld gaat voor, zie `docs/video-first.md`. Een bericht heeft meestal twee of drie visuals naast zijn video. Meer kan als de zinnen echt verschillende dingen vertellen. Sneden met `knippen` tellen als één visual.
- Hooguit vier getallen groot in beeld in de hele film. De kijker onthoudt er één of twee. Voor de stem geldt hooguit twee per bericht, zie `docs/editorial.md`.
- Een clip staat vanaf versie 3 van het format in compositie `venster` met een `maat`, zie `docs/visual-direction.md`. `groot` hoort bij eerdere afleveringen.
- Wissel op het woord waar de inhoud wisselt. Geef onderdelen een eigen `bij`, zoals elk land in `geldstromen` op zijn naam. Dan bouwt de visual mee met de stem.
- Tussen twee visuals is er altijd even alleen kaart. Dat regelt `src/visuals/plan.ts`.

### Leestijd

Een visual telt pas als leesbaar wanneer hij binnen is en telt niet meer mee zodra hij weggaat. `src/visuals/leesvenster.ts` rekent dat uit voor elke soort en elk effect, en `scripts/overzicht.ts` toont het per visual.

- **Nodig** is ruim een halve seconde plus een kwart seconde per woord dat je moet lezen, met extra tijd voor sommige effecten.
- **Leesbaar** is de tijd tussen het moment dat de kern er staat en het weggaan. Het laatste onderdeel van een grafiek blijft minstens 0,6 seconde staan.
- Verlaag de norm nooit om een melding weg te krijgen. Een ingekorte kop krijgt `"ingekort": true` en een … op de plek waar iets weg is. De betekenis blijft gelijk en in beeld staat dat de kop is ingekort.

### Wat voor informatie het is

De kijker ziet het verschil tussen een feit en iets anders.

| Het is | Zo zet je het neer |
| --- | --- |
| Een letterlijk citaat | `uitspraak` met `"vorm": "citaat"`, of `quote` met aanhalingstekens |
| Een standpunt in onze woorden | `uitspraak` met `"vorm": "standpunt"`. In beeld staat In our words |
| Wat een leger, ministerie of dienst meldt | `uitspraak` met `"vorm": "instantie"`, met `via` als het langs een omweg naar buiten kwam |
| Een citaat dat wij vertaalden | `"vorm": "vertaald"` met `uitTaal`. In beeld staat Translated from |
| Een samenvatting van wat iemand zei | `"vorm": "parafrase"`. Zonder aanhalingstekens en met In our words |
| Een prognose, schatting, bewering van één partij of voorlopig cijfer | `aard` met `Forecast`, `Estimate`, `Claim` of `Preliminary` |
| Onze eigen samenvatting of duiding | `aard` met `Our summary` |
| Een vastgesteld feit | Geen label, wel de bron |

### Uitspraken

Wat iemand zegt, staat op een uitspraakkaart (`uitspraak`) in compositie `kaartje`: wit, ruim de helft van het scherm breed, met de kaart ernaast. Nooit in een stempel. De render stopt daarop vanaf versie 9 van het format.

| `vorm` | Voor | Herkenbaar aan |
| --- | --- | --- |
| `citaat` | Letterlijke woorden van een persoon, nagelezen in clip, transcript of artikel | Rood aanhalingsteken, vette letter, portret |
| `standpunt` | Wat een persoon vindt, in onze woorden | Blauwe lijn, In our words, geen aanhalingstekens |
| `instantie` | Een leger, ministerie, dienst of organisatie | Blauwe lijn, vlag of letters in plaats van een gezicht |
| `persoon` | Wie iemand is, zonder uitspraak. Voor een hoofdpersoon die de kijker niet kent | Portret, naam en functie, verder niets |

- **Eén tegelijk.** Meer partijen komen na elkaar op dezelfde plek, of alleen de belangrijkste krijgt een kaart en de stem doet de rest. Meer dan twee per bericht is te veel.
- **Spreekt iemand zelf, dan is de clip genoeg.** De kaart is weg vóór hij begint. Een kaart kan hem wel aankondigen.
- **Iedere kant krijgt gewicht.** Krijgt de een een kaart, laat de ander dan ook zien, met een kaart, een clip of een handeling op de kaart. Gebruik voor twee partijen dezelfde vorm.
- **Zet geen twee cijfers tegenover elkaar die iets anders meten**, zoals doden en schendingen.
- `tekst` is één gedachte in hooguit drie regels, zonder hoofdletters als nadruk. Kort een citaat alleen in als de betekenis blijft.
- **De goedgekeurde kaart is die van Trump in MVP 6.2 en 6.3**: wit, zwarte letter, rood aanhalingsteken, vrijstaand portret, naam, functie en bron. Kies die vorm zodra je letterlijke woorden en een bruikbaar portret hebt.
- `via` staat bij een instantie die zelf niets publiceerde, zoals `Via US media, citing officials`. Vind je alleen een samenvatting, maak er dan `standpunt` van en geen `citaat`.
- Controleer van een portret of het die persoon is, met naam in het onderschrift of de titel van de clip. `persoon` gebruik je hooguit één keer per film en niet als de clip zijn naam en functie al toont.
- `portret` is `vrijstaand` als de uitknip schoon is, dat is de eerste keuze. Anders `rond`. Neem het portret uit een clip die al in de film zit: `beeld.py kandidaat --soort foto`, daarna `beeld.py vrijstaand`, en bekijk de randen. Bron en toestemming liggen dan vast zoals bij elk beeld.
- Laat de kaart staan tot hij gelezen is en niet langer. Kies `plek` zo dat hij niets op de kaart bedekt dat nu telt.

```json
{"soort": "uitspraak", "vorm": "instantie", "bij": "CIA's", "tot": "Cuba says", "tekst": "Cuban-made drones couldn't reach the US", "naam": "CIA",
 "rol": "Intelligence assessment", "via": "Reported by US media, citing officials", "bron": "Source: CBS News, BBC", "url": "https://...",
 "compositie": {"vorm": "kaartje", "plek": "linksonder", "waarom": "Smal genoeg om de kaart ernaast te laten doorvertellen"}, "waarom": "..."}
```

### Voorbeeld van een keuze

Uit `2026-12-30-dag-v2`, over de laatste betaling uit het herstelfonds.

| Zin | Overwogen | Gekozen | Waarom |
| --- | --- | --- | --- |
| After the pandemic, EU countries borrowed money together | Foto van vlaggen, `kop` | `kop` | De vlaggenfoto zegt niets. De stem noemt de naam van het fonds niet, de kop wel |
| This week came the last big payout: thirty-three billion euros for Italy, Romania and Slovakia | `kerncijfer`, `ranglijst`, `geldstromen` | `geldstromen` | Eén bedrag gaat naar drie landen. Je ziet dat bijna alles naar Italië gaat, dat zegt de stem niet |
| In Italy, it helped build railways | `foto` | `foto` | Echt beeld van de tunnel. Op de kaart rijdt de trein |
| Paying it back takes until twenty fifty-eight | `kerncijfer`, `deadline`, `tijdlijn` | `tijdlijn` | Het jaartal zegt pas iets naast het begin in 2020 |

## De 37 vormen

De kolom Nodig is verplicht, het schema in `src/visuals/soorten.ts` dwingt het af. De laatste kolom zegt of de vorm voortkomt uit iets wat er al was.

| Nr | Soort | Naam | Voor | Nodig | Terugval | Herkomst en varianten |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `video` | Video | actie in beschikbaar beeld | clip en credit | `foto` | Variant van het venster, met `bronGeluid`, `groot` en montagesneden met `knippen` |
| 2 | `foto` | Foto | één duidelijk fotomoment | foto en credit | alleen kaart | Variant van het venster. Liggend, vierkant, staand met bijschrift, `groot` |
| 3 | `portret` | Portret | iemand introduceren | portret, naam en rol | `kop` | Nieuw, met uitknipsel uit `beeld.py vrijstaand` |
| 4 | `duo` | Twee personen | twee hoofdpersonen tegenover elkaar | twee portretten met naam en rol | `versus` | Nieuw, twee keer portret |
| 5 | `quote` | Quote | een letterlijke uitspraak | citaat, spreker en bron | `artikel` | Nieuw, met en zonder portret |
| 6 | `object` | Object | onderdelen van een voorwerp uitleggen | object, ankerpunten en labels | `foto` | Nieuw, tekent de voorwerpen uit `src/kaart/vormen.ts` en `gebouwen` |
| 7 | `post` | Post | een bericht op sociale media zelf | auteur, bericht, datum en link | `artikel` | Nieuw, met en zonder foto |
| 8 | `artikel` | Nieuwsartikel | één publicatie | kop, uitgever, datum en link | `kop` | Variant van de headline, met en zonder foto |
| 9 | `document` | Document | een passage uit een officieel stuk | document, passage en pagina | `artikel` | Nieuw |
| 10 | `bronnen` | Meerdere bronnen | verschillende publicaties naast elkaar | twee of drie koppen met bron | `artikel` | Nieuw, twee of drie koppen |
| 11 | `kop` | Openingskop | een onderwerp of begrip aankondigen | een korte kop | alleen kaart | Variant van de openingstitel |
| 12 | `tijdlijn` | Tijdlijn | de volgorde van gebeurtenissen | momenten met omschrijving | `kop` | Nieuw, twee tot vier punten |
| 13 | `kerncijfer` | Kerncijfer | één getal waar het om draait | waarde, eenheid en bron | `kop` | Variant van het getal |
| 14 | `groei` | Verandering | verschil tussen twee meetmomenten | begin, eind en periode | `versus` | Variant van het getal met staven |
| 15 | `trend` | Lijngrafiek | een ontwikkeling in de tijd | tijdreeks, eenheid en bron | `groei` | Nieuw |
| 16 | `versus` | Vergelijking | twee waarden in dezelfde eenheid | twee onderwerpen met waarde | `kerncijfer` | Nieuw |
| 17 | `ranglijst` | Ranglijst | volgorde op grootte | categorieën met waarden | `versus` | Variant van de grafiek |
| 18 | `aandeel` | Aandeel | een deel van een groep | deel en totaal | `kerncijfer` | Nieuw |
| 19 | `reisroute` | Reisroute | een reis met tussenstops | haltes, tijden en tijdzone | `tijdlijn` | Nieuw |
| 20 | `omleiding` | Omleiding | het gevolg van een omleiding | tijd langs beide routes | `kerncijfer` | Nieuw |
| 21 | `bereik` | Bereik | afstand rond een plek | middelpunt en stralen | alleen kaart | Nieuw, tekent ook de echte cirkel op de kaart |
| 22 | `netwerk` | Netwerk | samenwerking of eigendom | partijen en bevestigde relaties | `kop` | Nieuw |
| 23 | `geldstromen` | Geldstromen | de verdeling van één bedrag | totaal, delen en periode | `ranglijst` | Nieuw |
| 24 | `schaal` | Schaal | oppervlaktes vergelijken | twee oppervlaktes in dezelfde eenheid | `versus` | Nieuw |
| 25 | `ring` | Ringdiagram | de samenstelling van één geheel | delen die samen het totaal zijn | `aandeel` | Nieuw |
| 26 | `raming` | Raming | onzekerheid rond een schatting | minimum, raming, maximum en definitie | `kop` | Nieuw |
| 27 | `intensiteit` | Intensiteit | pieken per tijdvak | waarden per rij en kolom | `ranglijst` | Nieuw |
| 28 | `waterval` | Opbouw | van beginbedrag naar eindbedrag | begin, mutaties en eind | `versus` | Nieuw |
| 29 | `positie` | Positiewissel | wie stijgt of daalt | twee ranglijsten met dezelfde deelnemers | `ranglijst` | Nieuw |
| 30 | `spreiding` | Spreiding | hoe ver metingen uiteen liggen | de losse meetwaarden | `raming` | Nieuw |
| 31 | `deadline` | Deadline | tijd tot een vast moment | peiltijd, deadline en tijdzone | `kop` | Nieuw |
| 32 | `mijlpaal` | Mijlpaal | voortgang naar een doel | huidige waarde, doel en peildatum | `kerncijfer` | Nieuw |
| 33 | `audio` | Audio | een geluidsfragment dat ertoe doet | clip met geluid, spreker, bron en transcript | `quote` | Nieuw, met het bestaande clipgeluid |
| 34 | `score` | Score | een wedstrijduitslag | teams, stand en status | `versus` | Nieuw |
| 35 | `feitencheck` | Feitencheck | een controleerbare bewering toetsen | bewering, bewijs, oordeel en bron | `artikel` | Nieuw |
| 36 | `scenario` | Scenario's | wat er kan gebeuren na een beslissing | beslismoment, voorwaarden en gevolgen | `kop` | Nieuw |
| 37 | `uitspraak` | Uitspraakkaart | wat één persoon of instantie zegt, compact naast de kaart | tekst, naam en bron, bij een persoon ook een portret | `kaart` | MVP 6.2 |

### Grenzen, instellingen en teststatus

Velden die elke visual heeft, zoals `kant`, `steun` en `aard`, staan niet in de tabel. De groepen in de kolom Effecten zijn

- **foto** met `kring`, `pijl`, `spot`, `detail` en `duw`
- **tekst** met `stift`, `woord`, `zinsdelen`, `kring`, `pijl` en `spot`
- **deel** met `focus`, `kring`, `pijl` en `spot`
- **getal** met `getal`, `verandering` en `deelgeheel`

Getest betekent *aflevering* als de vorm in een nieuwsfilm met stem is gebruikt, *demonstratie* als hij met echt materiaal in `scripts/effecten.ts` staat en *voorbeelddata* als hij alleen met verzonnen gegevens in de proefbank is bekeken. Werk die kolom bij na elke aflevering.

| Nr | Soort | Minder geschikt als | Instellingen | Effecten | Getest |
| --- | --- | --- | --- | --- | --- |
| 1 | video | de clip niets van de gebeurtenis zelf laat zien | `groot`, `naar`, `bronGeluid` | foto, stil | aflevering |
| 2 | foto | de foto alleen het onderwerp vult | `groot`, `bijschrift`, `naar` | foto, voorna | aflevering |
| 3 | portret | de stem het over iemand anders heeft | `focus`, `zoom` | uitknip | aflevering |
| 4 | duo | de twee niet echt tegenover elkaar staan | `focus`, `zoom` | geen | aflevering |
| 5 | quote | het citaat alleen herhaalt wat de stem zegt | `vorm`, `beeld`, `markeer` | tekst, uitknip | aflevering |
| 6 | object | een foto het beter laat zien | `vorm`, `beeld`, `kleur` | deel | voorbeelddata |
| 7 | post | de post alleen een aanleiding is | `beeld`, `account`, `tijd` | tekst, citaat | aflevering |
| 8 | artikel | de kop niets toevoegt aan de stem | `beeld`, `markeer`, `ingekort` | tekst, citaat | aflevering |
| 9 | document | de passage jargon is dat uitleg vraagt | `titel`, `markeer`, `ingekort` | tekst, citaat | demonstratie |
| 10 | bronnen | alle koppen hetzelfde zeggen | `hoofd` | tekst | voorbeelddata |
| 11 | kop | de stem het begrip al uitlegt | twee regels | geen | aflevering |
| 12 | tijdlijn | er maar één moment is | `titel`, `nu` | deel | aflevering |
| 13 | kerncijfer | er al vier getallen in de film zitten | `boven` | getal | aflevering |
| 14 | groei | de twee momenten anders zijn gemeten | `begin` en `eind`, of `procent` | geen | aflevering |
| 15 | trend | er minder dan drie meetpunten zijn | `maat`, `bij` per punt | deel | demonstratie |
| 16 | versus | de eenheid of periode verschilt | `maat` | deel | voorbeelddata |
| 17 | ranglijst | de lijst niet volledig is en dat niet erbij staat | `volgorde` | deel | aflevering |
| 18 | aandeel | het niet om mensen of losse dingen gaat | `teken` | geen | aflevering |
| 19 | reisroute | de kaart de reis al laat zien | `nu` | geen | voorbeelddata |
| 20 | omleiding | de reistijden niet uit een bron komen | `dicht` | geen | voorbeelddata |
| 21 | bereik | bereik afhangt van iets dat onbekend is | tot drie ringen | geen | voorbeelddata |
| 22 | netwerk | een relatie alleen wordt vermoed | geen | deel | voorbeelddata |
| 23 | geldstromen | de delen samen niet het totaal zijn | `maat` | deel | aflevering |
| 24 | schaal | het verschil klein is | `eenheid`, `decimalen` | geen | voorbeelddata |
| 25 | ring | er meer dan vier delen zijn | `totaal` | deel | voorbeelddata |
| 26 | raming | de bron geen bandbreedte geeft | `maat` | geen | voorbeelddata |
| 27 | intensiteit | losse waarden belangrijker zijn dan het patroon | geen | geen | voorbeelddata |
| 28 | waterval | er geen begin en eind is | `maat` | deel | voorbeelddata |
| 29 | positie | de deelnemers niet in beide lijsten staan | geen | deel | voorbeelddata |
| 30 | spreiding | er alleen een gemiddelde is | `stap` | geen | voorbeelddata |
| 31 | deadline | de film later wordt bekeken | geen | geen | voorbeelddata |
| 32 | mijlpaal | het doel van één partij is en dat niet erbij staat | `maat` | geen | voorbeelddata |
| 33 | audio | het geluid niets toevoegt aan de woorden | geen | tekst | voorbeelddata |
| 34 | score | de wedstrijd nog bezig is zonder tijd erbij | `extra` | geen | voorbeelddata |
| 35 | feitencheck | je het bewijs niet zelf hebt gelezen | `cijfer`, `markeer` | tekst | voorbeelddata |
| 36 | scenario | een gevolg onze eigen verwachting is | geen | geen | voorbeelddata |
| 37 | uitspraak | de spreker zelf in beeld spreekt | `vorm`, `portret`, `vlag`, `via` | geen | aflevering, `standpunt` en `rond` met echt materiaal |

## In het afleveringsbestand

```json
"visuals": [
  {
    "soort": "groei", "bij": "economies", "tot": "others",
    "boven": "Both economies", "procent": 50, "periode": "about, from 2007 to 2025",
    "bron": "Source: European Commission",
    "waarom": "Het gaat om het verschil tussen twee jaren. De bron geeft alleen het percentage"
  }
],
"alleenKaart": [{"bij": "others", "waarom": "Montenegro en Oekraïne lichten op en trekken een lijn naar de Unie"}]
```

- `bij` en `tot` zijn gesproken woorden. Zonder `tot` blijft een visual staan tot de volgende of tot het einde van het bericht.
- `kant` en `steun` zijn er voor een smalle vorm en een kort label. `anker` tekent een lijn naar een plek op de kaart.
- De uitleg per veld staat in `src/visuals/soorten.ts`. Rekenfouten worden geweigerd, zoals delen die samen niet het totaal zijn of een markering die niet letterlijk in het citaat staat.
- Een bericht gebruikt `visuals` of de oudere `vensters` en `kaartjes`, nooit allebei. Oudere afleveringen worden in NOS vanzelf omgezet.
- Een beeld dat nog geen bestand heeft, houdt zijn proefvenster. De terugval is een besluit tijdens het plannen en gebeurt nooit vanzelf in de render.

### Een persoon uitknippen

```bash
python scripts/beeld.py vrijstaand <aflevering> <beeld> --vak 0.45,0.1,0.8,0.9
```

Alleen de achtergrond verdwijnt. Bekijk de randen en kies een krapper `--vak` als er nog iets van de omgeving aan zit. Het uitknipsel krijgt dezelfde toestemming als de foto en blijft net zo goed in `prive/`. Zonder uitknipsel staat de persoon in een kader.

## Bekijken en testen

```bash
node scripts/visuals.ts
node scripts/visuals.ts --soort quote,versus
node scripts/visuals.ts --grond neutraal --ondertitel uit
node scripts/visuals.ts --rand
node scripts/visuals.ts --film
node scripts/overzicht.ts <aflevering>
```

De eerste vijf tonen de vormen met verzonnen voorbeelden in `uitvoer/visuals/`. `--rand` toont lange namen, lege velden, nullen, gelijke standen en andere beeldmaten. `--grond transparant` geeft beelden met een doorzichtige achtergrond. Het overzicht toont de keuzes van een aflevering met hun reden, de leestijd en de terugval als er iets mist.

## Aanpassen

| Wat | Waar |
| --- | --- |
| Tekening van een vorm | `src/visuals/Visuals.tsx` |
| Gedeelde onderdelen, zoals bronregel, fotokader en naamlabel | `src/visuals/onderdelen.tsx` |
| Kleur, letter, schaduw en plaats | `visualstijl` in de tokens van elk thema |
| Gegevens, controles, leestijd en terugval | `src/visuals/soorten.ts` |
| Voorbeelden | `scripts/visuals-voorbeelden.ts` |

Past geen vorm bij een nieuwsbericht dat je vaker verwacht, bouw dan een nieuwe. Voeg haar toe aan het schema, het register, de tekening, de voorbeelden en de tabellen hierboven. `npm test` controleert dat ze overal staat.
