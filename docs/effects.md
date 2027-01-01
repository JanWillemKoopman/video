# De effectenbibliotheek

Een effect stuurt de aandacht binnen een visual of op de kaart. Het staat los van het onderwerp en van één bepaalde vorm. Claude kiest zelf of er een effect nodig is, met de reden erbij. **Geen effect is de gewone keuze.** De visuals zelf staan in `docs/visuals.md`.

Status van fase 2A op 30 december 2026: alle zeventien effecten zijn gebouwd, getest en bekeken met echt materiaal. Hoe vaak ze in een aflevering zijn gebruikt, staat onderaan.

## Zo kies je

Ga dit per zin na, nadat de visual en zijn compositie zijn gekozen. Een effect beweegt mee als de visual van plaats verandert. Laat een pijl of kring eindigen voordat dat gebeurt.

1. **Ziet de kijker zonder hulp waar het om gaat?** Dan geen effect.
2. **Wat is het ene ding waar de blik heen moet?** Een detail, een woord, een staaf of een plek op de kaart.
3. **Wijst de kaart op dat moment al iets aan?** Laat kaart en visual dan hetzelfde aanwijzen, of wacht tot de kaart klaar is.
4. **Kies het kleinste effect dat werkt.** Een stift gaat voor een kring, een kring voor een spot en een spot voor een uitvergroting.
5. **Op welk woord begint het en op welk woord is het klaar?** Zet dat in `bij` en `tot`.
6. **Is er dan nog genoeg tijd om te lezen?** `scripts/overzicht.ts` rekent de extra tijd mee.

| Wat de kijker moet zien | Effect |
| --- | --- |
| Een klein detail in een foto of clip | `kring`, met een naam erbij `pijl` |
| Eén persoon in een drukke foto | `spot` |
| Iets dat te klein is om te lezen | `detail` |
| Wie dit is, los van de achtergrond | `uitknip` |
| Rustig naar het deel waar de zin over gaat | `duw` |
| Iets dat in een clip te snel voorbijgaat | `stil`, met `kring` of `pijl` |
| Wat er op één plek veranderde | `voorna` |
| De woorden waar het in een bron om gaat | `stift`, bij één begrip `woord` |
| Een lange zin die met de stem meekomt | `zinsdelen` |
| Een uitspraak die in een artikel of document staat | `citaat` |
| Het deel van een grafiek dat de stem noemt | `focus` |
| Hoe groot een bedrag is binnen het totaal | `deelgeheel` |
| Een oude naast een nieuwe waarde | `verandering` |

## Eén aandachtspunt tegelijk

- Hooguit één effect dat zelf de blik vraagt. Dat zijn `kring`, `pijl`, `spot`, `detail`, `voorna`, `citaat` en `focus`. Twee mogen alleen samen als ze hetzelfde aanwijzen. `src/ritme.ts` meldt het als het misgaat.
- Heeft in een grafiek één land de focus, dan stappen de andere gekleurde landen op de NOS-kaart vanzelf even terug. Zo wijzen kaart en grafiek hetzelfde aan.
- Zodra een effect iets in een foto aanwijst, schuift die foto niet meer vanzelf door.
- Moet de kaart rustiger terwijl er gelezen wordt, dan regelt de automatische camera dat zelf. In een film zonder die camera geef je een kleine `zweef`.
- De ondertitel loopt altijd door en krijgt nooit een effect.

Voorbeeld uit `2026-12-30-dag-v2`. De stem noemt Italië, Roemenië en Slowakije. Op elk woord groeit de stroom naar dat land, staat het bedrag er meteen goed, krijgt het land kleur en worden de andere twee rustiger.

## Eerlijk

- Alleen een echte plek, een letterlijk woord of een bestaand deel kan worden aangewezen. De rest wordt geweigerd.
- Een getal staat er meteen goed. Onderweg staat er nooit een andere waarde, ook niet bij grafieken. `tel` is de uitzondering. Die telt in grijs en kleurt pas als het echte getal er staat. Bij aantallen mensen wordt `tel` geweigerd.
- Een lijn loopt door naar het volgende punt, maar er komt pas een getal bij als de lijn er is.
- `aard` op de visual zegt wat voor soort informatie het is, zie `docs/visuals.md`.
- `uitknip` haalt alleen de achtergrond weg. Aan de persoon verandert niets.
- `stil` toont het woord Paused zolang de clip stilstaat. Een clip met eigen geluid kan niet stilstaan.
- `voorna` vraagt twee beelden van dezelfde plek en uitsnede, met bij allebei wanneer het was.

## In het afleveringsbestand

Effecten staan in de lijst `effecten` van een visual, hooguit vier. Kring, pijl en spot kunnen ook op een plek op de kaart. Die staan in `effecten` van het bericht, hooguit drie.

```json
"visuals": [{
  "soort": "geldstromen", "bij": "thirty-three",
  "effecten": [
    {"soort": "focus", "doel": {"deel": "Italy"}, "bij": "Italy", "tot": "Romania",
     "waarom": "De stem noemt Italië. Kaart en grafiek wijzen dan allebei alleen Italië aan"}
  ]
}],
"effecten": [
  {"soort": "kring", "doel": {"plaats": [21.2, 54.7], "km": 105}, "bij": "both",
   "waarom": "Kaliningrad is klein en valt zonder kring weg tussen de buurlanden"}
]
```

| Veld | Waarde |
| --- | --- |
| `bij`, `tot` | Gesproken woorden. Zonder `tot` blijft het effect tot de visual weggaat |
| `eerder` | Seconden voor het woord, standaard 0.1 |
| `tempo` | `snel` 8 frames, `gewoon` 13, `rustig` 20. Weggaan duurt altijd 6 frames |
| `waarom` | Verplicht. Wat de kijker hierdoor sneller ziet of begrijpt |
| `doel` | Zie hieronder |
| `kleur` | `accent`, `tweede` of `label`, bij kring, pijl en woord |

| Doel | Waar | Blijft zitten als |
| --- | --- | --- |
| `{"punt": [x, y], "straal": r}` of `{"vak": [l, b, r, o]}` | Foto en clip, als deel van het hele beeldbestand | de foto schuift, zoomt of anders wordt bijgesneden |
| `{"tekst": "..."}` | Letterlijke woorden in kop, citaat, post, passage, transcript of feitencheck | de regel ergens anders afbreekt |
| `{"deel": "..."}` | De naam van een staaf, stroom, punt, partij of label | de grafiek een andere maat krijgt |
| `{"plaats": [lengte, breedte], "km": r}` | De kaart | de camera beweegt |

Alle bewegingen vertragen aan het eind en veren nooit terug. Een effect begint nooit voor de visual er staat. `markeer` op een tekst en `naar` met `kring` op een foto zijn oudere, korte schrijfwijzen. Ze werken nog.

## De effecten

### E01 Kring, `kring`

Een rode lijn met witte rand tekent zich rond het doel. Om woorden wordt het een langgerekte vorm. **Voor** een klein detail dat de kijker anders mist. **Niet** als het onderwerp al in het midden staat. **Op** foto, clip, tekst, deel van een grafiek en kaart. **Samen met** `stil` of `duw`.

### E02 Pijl, `pijl`

Een pijl schuift naar het doel, met zo nodig een uitleg van hooguit 28 tekens in `tekst`. **Voor** een detail dat een naam nodig heeft. **Op** dezelfde doelen als de kring. `vanuit` kiest de kant. Past het label daar niet, dan kiest de pijl zelf een andere kant. Over de titel of credit van een foto komt hij niet. **Samen met** `stil`.

### E03 Spot, `spot`

Alles buiten het doel wordt donkerder, met `sterkte` van 0.2 tot 0.7. **Voor** één persoon of plek in een druk beeld. **Niet** op beeld dat al donker is. Titel en credit van een foto blijven gewoon leesbaar.

### E04 Uitvergroting, `detail`

Het detail groeit uit zijn eigen plek naar een vrije hoek, met een lijn terug naar waar het vandaan komt. De hele foto blijft staan. **Voor** een bord, klok of merkje dat te klein is. **Op** foto en clip. `factor` is 1.4 tot 4 en wordt kleiner als het niet past. Kies een doel dat scherp genoeg is, want vergroten voegt niets toe.

### E07 Uitknip, `uitknip`

`losmaken` toont eerst de hele foto en laat dan de achtergrond verdwijnen, zodat de persoon precies op zijn plaats blijft. `opkomen` laat het uitknipsel omhoogkomen. **Voor** iemand die in het verhaal komt. **Op** `portret` en `quote` met portret. **Nodig** een uitknipsel uit `beeld.py vrijstaand`. Zonder uitknipsel gebeurt er niets en staat de persoon in een kader.

### E08 Camera erin, `duw`

De uitsnede beweegt in `duur` seconden naar het punt en eindigt op `zoom`. **Voor** een foto waarvan een deel later in de zin belangrijk wordt. **Op** foto en clip. **Samen met** `kring`.

### E09 Stilzetten, `stil`

De clip staat stil van `bij` tot `tot` en loopt daarna verder waar hij was. **Voor** iets dat te snel voorbijgaat. **Op** `video` zonder eigen geluid. **Samen met** `kring` of `pijl` op hetzelfde moment. Houd na het stilstaan nog minstens een halve seconde clip over.

### E11 Voor en na, `voorna`

Een scheiding schuift van rechts het tweede beeld in en blijft staan op `eind`. Met `eind` 0 blijft alleen het tweede beeld over. **Voor** verandering op één plek, zoals luchtfoto's van twee jaren. **Op** een liggende `foto` zonder bijschrift. Het tweede beeld telt mee voor toestemming en credit.

### E13 Markeerstift, `stift`

Een zachte markering loopt over de woorden op het moment dat de stem erover begint. **Voor** de kern van een kop, passage, post of citaat. **Niet** voor meer dan een derde van de tekst. **Samen met** alles.

### E15 Zin in delen, `zinsdelen`

Delen van de tekst verschijnen op hun eigen woord. De ruimte staat vast, dus er verspringt niets. **Voor** een tegenstelling of een zin die met de stem meekomt. **Niet** als de stem iets anders vertelt, want dan wacht de kijker op tekst.

### E16 Citaat eruit, `citaat`

De letterlijke woorden komen als citaat los uit de bron. De bron blijft er half achter zichtbaar. **Voor** één uitspraak in een artikel, document of post. **Niet** als het hele stuk om één citaat draait. Kies dan `quote`.

### E18 Woordaccent, `woord`

Een woord krijgt kleur en een lijn. **Voor** één begrip dat even telt. **Niet** samen met `stift` op dezelfde tekst.

### E19 Getal, `getal`

`onthul` is de standaard en toont meteen het echte getal. `groei` laat het echte getal iets groter worden. `tel` loopt op en is er alleen voor een ruwe omvang. **Op** `kerncijfer`.

### E20 Oude en nieuwe waarde, `verandering`

De oude waarde staat eerst groot, wordt klein en grijs en maakt plaats voor de nieuwe. Er komt nooit een waarde tussen. **Voor** twee waarden die allebei in de bron staan. **Op** `kerncijfer`. Zonder oude waarde is het geen verandering.

### E21 Opbouw van een grafiek

Geen los effect. Elk onderdeel van een grafiek heeft zelf een veld `bij` en verschijnt op dat woord. **Op** `geldstromen`, `ring`, `trend`, `versus`, `ranglijst`, `tijdlijn`, `waterval`, `netwerk`, `bronnen`, `reisroute` en `scenario`. Bij `trend` loopt de lijn door tot het punt dat de stem noemt.

### E22 Focus in grafiek, `focus`

Het genoemde deel blijft helder en de andere delen worden rustiger. **Voor** een grafiek waarin de stem de delen één voor één noemt. **Op** elke visual met delen. Laat elke `focus` eindigen waar de volgende begint.

### E23 Deel van geheel, `deelgeheel`

Een balk op ware verhouding onder het grote getal. **Voor** een bedrag dat pas iets zegt naast het totaal. **Op** `kerncijfer`. Het deel moet hetzelfde getal zijn als het grote getal.

## Wat er al was

De inventarisatie van fase 1.5. Wat al werkte, is uitgebreid en niet opnieuw gebouwd.

| Effect | Wat er al was | Besluit |
| --- | --- | --- |
| E01 Kring | Een vaste ring aan het eind van een fotozoom | Uitgebreid naar elk doel, met eigen timing |
| E02 Pijl | Aanwijslijnen in `object` en `anker` | Nieuw |
| E03 Spot, E04 Uitvergroting | Niets | Nieuw |
| E07 Uitknip | Een uitknipsel zonder introductie | Uitgebreid met `losmaken` en `opkomen` |
| E08 Camera erin | `naar` op foto en clip | Hergebruikt, met eigen naam |
| E09 Stilzetten | Clips op framenummer | Uitgebreid |
| E11 Voor en na | Niets voor foto's | Nieuw |
| E13 Markeerstift | `markeer`, vast na 10 frames | Uitgebreid, nu op een gesproken woord |
| E15 Zin in delen, E16 Citaat eruit, E18 Woordaccent | Woordaccent alleen in de ondertitel | Nieuw, in dezelfde tekstfunctie als de stift |
| E19 Getal | Tellers met tussenwaarden | Aangepast, het echte getal staat er nu meteen |
| E20 Oude en nieuwe waarde | `groei` met twee staven | Nieuw voor waarden zonder staven |
| E21 Opbouw | `bij` op delen van de meeste grafieken | Uitgebreid met `trend` en `ring` |
| E22 Focus | Niets | Nieuw, ook op de NOS-kaart |
| E23 Deel van geheel | `aandeel`, alleen voor stippen | Nieuw voor bedragen |

Al herbruikbaar en ongewijzigd gebleven: routes en stromen op de kaart, landen inkleuren, namen met botsingscontrole, camerabewegingen en het in- en uitkomen van visuals. Die horen bij de kaart. Routes, stromen en ingekleurde landen staan sinds fase 2B in `docs/map-effects.md`.

## Techniek

| Wat | Waar |
| --- | --- |
| Velden, regels, timing en register | `src/visuals/effecten.ts` |
| Kring, pijl, spot en citaat tekenen, ook op de kaart | `src/visuals/Effecten.tsx` |
| Timing per effect, stift, zinsdelen, woordaccent, uitvergroting, uitknip en stilzetten | `src/visuals/onderdelen.tsx` |
| Getal, verandering, deel van geheel, voor en na, focus | `src/visuals/Visuals.tsx` |
| Leestijd en de wissel tussen berichten | `src/visuals/leesvenster.ts` |
| Landen die terugstappen | `src/themas/nos/nadruk.ts` |
| Voorbeelden met echt materiaal | `scripts/effecten-voorbeelden.ts` |

Kring en pijl meten na elke opmaak waar het doel echt staat, zodat ze niet uit elkaar lopen met foto of tekst. Alles komt uit het framenummer.

```bash
node scripts/effecten.ts
node scripts/effecten.ts --soort E09,E16
node scripts/effecten.ts --film
```

Een nieuw effect krijgt een plek in het schema, het register, een voorbeeld met een echte bron en een kopje hierboven. `npm test` controleert dat.

## Teststatus

*Demonstratie* is met een echte foto, clip of bron in `scripts/effecten.ts`. *Aflevering* is gebruikt in een nieuwsfilm met stem. Een effect dat nog geen aflevering heeft, werkt dus wel, maar heeft zich in de montage nog niet bewezen.

| Effect | Demonstratie met | Aflevering |
| --- | --- | --- |
| E01 | Archieffoto's en Kaliningrad op de kaart | `2026-12-30-week`, stuk land bij Soubré op de kaart. `2026-12-30-wereldweek`, werf in Havana op de kaart. `2026-12-17-wereldweek-mvp5`, `-mvp5-1`, `-mvp5-2` en `-mvp5-3`, fabriek in Barič op satellietbeeld. Hij houdt op waar `voorna` begint, want samen vragen ze te veel |
| E02 | Archieffoto's en Kaliningrad op de kaart | `2026-12-30-week`, in de clip van de Kīlauea, op het bord in Seoul en twee keer op Antelope Reef |
| E03 | Archieffoto's en Kaliningrad op de kaart | Nog niet |
| E04 | Archieffoto uit 1977 | Nog niet |
| E07 | Portret uit 2019 | `2026-12-30-dag-v2`, Alexander Stubb. `2026-12-30-week`, Alexandr Wang |
| E08 | Foto van de haven van Havana | Nog niet als effect, wel als `naar` |
| E09 | Polygoonfilm van het hoogwater in Limburg | `2026-12-30-week`, lavafontein met de hoogte |
| E11 | Luchtfoto's uit 2016 en 2025 van PDOK | `2026-12-17-wereldweek` en `2026-12-17-wereldweek-mvp5`, satellietbeeld van de fabriek in Barič. In compositie `groot` valt het label rechts buiten de veilige rand en stopt de render, in `laag` past het |
| E13 | Kop van 30 december 2026 | `2026-12-30-dag-v2`, CNN en Nail Olpak. `2026-12-30-week`, bericht op X. `2026-12-30-wereldweek`, citaat van António Guterres |
| E15 | Verklaring van de Europese Commissie | `2026-12-30-week`, citaat van Alexandr Wang |
| E16 | Verklaring van de Europese Commissie | Nog niet |
| E18 | Telegrambericht van Zelensky | Nog niet |
| E19 | Cijfers van AP en de Europese Commissie | `2026-12-30-dag-v2`, als `onthul` |
| E20 | Eurostat, tabel tec00114 | `2026-12-30-week`, 920 naar 1.600 kubieke meter. `2026-12-30-wereldweek`, waterstand in Asunción |
| E21 | Eurostat, tabel tec00114 | `2026-12-30-dag-v2`, geldstromen en tijdlijn. `2026-12-30-week`, adopties per jaar |
| E22 | Laatste betalingen uit het herstelfonds | `2026-12-30-dag-v2`, drie landen. `2026-12-30-week`, de nul van 2026 |
| E23 | Dezelfde betalingen | `2026-12-30-week`, zwembad en aandeel cacao. `2026-12-30-wereldweek`, doden en besmettingen door ebola |
