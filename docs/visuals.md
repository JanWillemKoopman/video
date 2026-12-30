# Visuals boven de kaart

De kaart is de achtergrond van de hele film. Daarboven verschijnt hooguit één visual tegelijk, gekozen uit 36 vormen. De ontwerpen komen van een designer die de gebruiker inschakelde. Claude kiest per zin zelf, zonder dat de gebruiker een vorm hoeft te noemen.

## Zo kies je

Ga per zin deze vragen af en stop bij de eerste die beslist. Begin bij de inhoud en nooit bij de lijst met vormen.

1. **Vertelt de kaart het al?** Speelt de handeling de zin volledig na, laat de voorgrond dan leeg en zet die passage in `alleenKaart` met de reden. Doe dat ook als een beeld de afloop zou verklappen of een antwoord suggereert dat er niet is.
2. **Wat moet de kijker na deze zin weten dat hij nog niet hoort of ziet?** Schrijf dat op in één zin. Dat wordt `waarom`. Herhaalt de visual alleen wat de stem zegt, dan is het de verkeerde.
3. **Welk soort informatie is dat?** Kies in de tabel hieronder.
4. **Heb je alle gegevens uit een gelezen bron?** Mist er iets, volg dan de terugval in de grote tabel. Vul nooit zelf iets in. Kom je weer bij een vorm die al afviel, dan blijft alleen de kaart over.
5. **Is er genoeg tijd?** Het overzicht rekent de leestijd uit. Kort eerst in, begin dan eerder en kies pas daarna een snellere vorm.
6. **Hoe voelt het naast de vorige twee?** Is het weer dezelfde vorm, kijk dan of een andere de inhoud net zo goed vertelt. Afwisseling is nooit een reden om een slechtere vorm te kiezen.

| Wat de zin vertelt | Eerste keuze | Let op |
| --- | --- | --- |
| Er gebeurde iets en er is beeld van | `video`, anders `foto` | Echt beeld van de gebeurtenis gaat voor elke andere vorm |
| Iemand komt in het verhaal | `portret` | Alleen de persoon over wie de stem het op dat moment heeft |
| Twee mensen staan tegenover elkaar | `duo` | Alleen als ze echt tegenover elkaar staan |
| Iemand zegt iets dat het verhaal verandert | `quote` | Letterlijk, met bron. Een bericht op sociale media zelf wordt `post` |
| Een bron onthult, twijfelt of spreekt tegen | `artikel` | Zijn het er meer, dan `bronnen` |
| Een wet, rapport of vonnis bepaalt het | `document` | Een letterlijke passage met pagina |
| Een naam of begrip dat de stem niet uitlegt | `kop` | Hooguit vier woorden |
| Iets duurt lang of gebeurde in stappen | `tijdlijn` | Een reis met haltes wordt `reisroute` |
| Eén getal is het nieuws | `kerncijfer` | Zeg erbij waarvan |
| Iets steeg of daalde | `groei` bij twee momenten, `trend` bij drie of meer | Geeft de bron alleen een percentage, gebruik dan `procent` |
| Twee dingen verschillen | `versus`, bij oppervlakte `schaal` | Zelfde eenheid en zelfde periode |
| Wie heeft het meest | `ranglijst`, bij stijgers en dalers `positie` | |
| Een deel van een geheel | `aandeel` bij mensen, `ring` bij delen die samen kloppen | |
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

### Ritme

- Een bericht heeft meestal twee of drie visuals. Vier kan als de zinnen echt verschillende dingen vertellen.
- Hooguit vier getallen in de hele film. De kijker onthoudt er één of twee.
- `groot` mag één keer per film, op het beeld waar de film om draait.
- Wissel op het woord waar de inhoud wisselt. Geef onderdelen een eigen `bij`, zoals elk land in `geldstromen` op zijn naam. Dan bouwt de visual mee met de stem.
- Tussen twee visuals is er altijd even alleen kaart. Dat regelt `src/visuals/plan.ts`.

### Voorbeeld van een keuze

Uit `2026-12-30-dag-v2`, over de laatste betaling uit het herstelfonds.

| Zin | Overwogen | Gekozen | Waarom |
| --- | --- | --- | --- |
| After the pandemic, EU countries borrowed money together | Foto van vlaggen, `kop` | `kop` | De vlaggenfoto zegt niets. De stem noemt de naam van het fonds niet, de kop wel |
| This week came the last big payout: thirty-three billion euros for Italy, Romania and Slovakia | `kerncijfer`, `ranglijst`, `geldstromen` | `geldstromen` | Eén bedrag gaat naar drie landen. Je ziet dat bijna alles naar Italië gaat, dat zegt de stem niet |
| In Italy, it helped build railways | `foto` | `foto` | Echt beeld van de tunnel. Op de kaart rijdt de trein |
| Paying it back takes until twenty fifty-eight | `kerncijfer`, `deadline`, `tijdlijn` | `tijdlijn` | Het jaartal zegt pas iets naast het begin in 2020 |

## De 36 vormen

De kolom Nodig is verplicht, het schema in `src/visuals/soorten.ts` dwingt het af. De laatste kolom zegt of de vorm voortkomt uit iets wat er al was.

| Nr | Soort | Naam | Voor | Nodig | Terugval | Herkomst en varianten |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `video` | Video | actie in beschikbaar beeld | clip en credit | `foto` | Variant van het venster, met `bronGeluid` en `groot` |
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
node scripts/visuals.ts --theme default
node scripts/overzicht.ts <aflevering>
```

De eerste zes tonen de vormen met verzonnen voorbeelden in `uitvoer/visuals/`. `--rand` toont lange namen, lege velden, nullen, gelijke standen en andere beeldmaten. `--grond transparant` geeft beelden met een doorzichtige achtergrond. Het overzicht toont de keuzes van een aflevering met hun reden, de leestijd en de terugval als er iets mist.

## Aanpassen

| Wat | Waar |
| --- | --- |
| Tekening van een vorm | `src/visuals/Visuals.tsx` |
| Gedeelde onderdelen, zoals bronregel, fotokader en naamlabel | `src/visuals/onderdelen.tsx` |
| Kleur, letter, schaduw en plaats | `visualstijl` in de tokens van elk thema |
| Gegevens, controles, leestijd en terugval | `src/visuals/soorten.ts` |
| Voorbeelden | `scripts/visuals-voorbeelden.ts` |

Past geen vorm bij een nieuwsbericht dat je vaker verwacht, bouw dan een nieuwe. Voeg haar toe aan het schema, het register, de tekening, de voorbeelden en de tabellen hierboven. `npm test` controleert dat ze overal staat.
