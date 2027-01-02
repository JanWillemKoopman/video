# MVP 4, praktijktest 3

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

The World This Week van 4 tot en met 10 december 2026, gemaakt op 31 december 2026 in een nieuwe sessie met alleen de opdracht. Afleveringsbestand `2026-12-10-wereldweek`. Het nieuws, de uitspraken en de afgevallen beelden staan in `redactie/2026-12-10-wereldweek.md`.

## Uitkomst

Een film van 86,3 seconden met vier berichten, zestien videofragmenten en drie uitspraken van betrokkenen. Er is geen code gewijzigd en geen regel versoepeld. Alle automatische controles slagen op de vierde volledige render. Het is een concept, want voor alle zestien fragmenten moet nog toestemming worden gevraagd.

## Productietijd

Gemeten met tijdstempels tijdens het werk en met het logboek van de sessie. `Opdrachten` is de tijd dat er een opdracht liep, zoals een download, render of controle. `Denken en schrijven` is de rest.

| Fase | Doorlooptijd | Opdrachten | Denken en schrijven |
| --- | --- | --- | --- |
| 1. Opstarten en inlezen | 0,4 min | 0,1 | 0,3 |
| 2. Nieuwsonderzoek en selectie | 4,8 min | 2,4 | 2,4 |
| 4 en 5. Beeld zoeken, beoordelen en downloaden | 12,6 min | 8,3 | 4,3 |
| 3. Feitencontrole van het script | 0,9 min | 0,4 | 0,4 |
| 5, 6 en 7. Knippen, registreren, script, visuals en effecten | 11,1 min | 5,8 | 5,2 |
| 8. Eerste stem en audio | 2,6 min | 1,7 | 0,9 |
| 9. Montage, camera, inkorten en proefbeelden | 11,0 min | 9,3 | 1,8 |
| 10 en 11. Renders, controles en correcties | 42,7 min | ongeveer 38 | ongeveer 5 |
| 12. Totaal tot en met de laatste controle | 86 min | ongeveer 66 | ongeveer 20 |

Het afronden van dit verslag en het vastleggen in de repository komen daar nog bij.

Drie kanttekeningen bij deze cijfers.

- Documentatie is ook na de eerste stap nog gelezen. Die tijd zit in de fase waarin het gebeurde.
- Zoeken en downloaden liepen door elkaar en zijn niet te scheiden. Hetzelfde geldt voor script, visuals, knippen en registreren.
- Tijdens de renders zijn het redactieverslag en dit verslag geschreven. Renders en correcties staan daarom in één regel. De losse rendertijden staan eronder.

| Volledige render | Duur volgens `render.ts` | Uitkomst |
| --- | --- | --- |
| Eerste poging | Gestopt na 2 s | Vijf meldingen van de ritmecontrole |
| 1 | 339 s | Drie plekken waar alleen de ondertitel beweegt |
| 2 | 308 s | Eén plek over |
| 3 | 347 s | Eén nieuwe plek, en een logo in de clip van de inslag |
| 4 | 373 s | Alles klopt |

Samen 23 minuten rendertijd. Van die tijd is een deel gebruikt om door te werken en de rest was wachten. Hoeveel precies is niet apart gemeten.

## Tokens

Gelezen uit het gebruik dat het logboek per antwoord bijhoudt. Het tussentijds samenvatten van het gesprek staat er mogelijk niet in.

| Fase | Geschreven | Nieuw in de cache | Uit de cache gelezen |
| --- | --- | --- | --- |
| 1. Inlezen | 2.205 | 146.562 | 462.906 |
| 2. Nieuws | 19.919 | 134.616 | 3.897.866 |
| 4 en 5. Beeld | 20.694 | 205.482 | 4.564.729 |
| 3. Feiten | 3.910 | 22.398 | 516.047 |
| 5, 6 en 7. Knippen, script, visuals | 43.042 | 249.813 | 5.183.759 |
| 8. Stem | 6.534 | 30.343 | 1.735.576 |
| 9. Regie | 12.374 | 44.518 | 2.539.389 |
| 10 en 11. Renders en correcties | 38.156 | 242.212 | 10.047.921 |
| Totaal om 16.30 uur UTC | 146.834 | 1.075.944 | 28.948.193 |

Uit de cache gelezen tokens zijn dezelfde tekst die bij elke stap opnieuw meegaat. Dat getal groeit dus vooral met het aantal stappen.

## Kwaliteitscontroles

| Controle | Uitkomst |
| --- | --- |
| `controle.py` op de vierde render | Alles klopt. 1080 bij 1920, 30 beelden per seconde, 86,3 s, geen oversturing |
| `schermcontrole.py` | 0 fouten, 0 waarschuwingen |
| `beweging.py` | Geen passage waarin alleen de ondertitel beweegt |
| `geluid.py --controle` | Elk woord minstens 9 dB boven de geluiden, uitspraken 1 dB onder de stem |
| `beeldverdeling.ts` | 66 procent video in de nieuwstijd, vier van vier berichten, nieuwsbeeld vanaf 0,0 s |
| Camera | Onderwerp vrij in 97 procent van de rusttijd, langste dip 0,9 s |
| `npm test` | 155 van 155 geslaagd |
| `npx tsc --noEmit` | Geen fouten |

Er blijven drie aandachtspunten zonder fout. De outro duurt 4,7 seconden en de richtlijn is hooguit 4,5. De namen Chernihiv en Strait of Hormuz staan bij hun bericht 1,1 seconde deels achter de kop. Het geluid is alleen gemeten en niet door een mens beluisterd.

## Wat de controles en het kijken eruit haalden

| Gevonden | Hoe | Opgelost met |
| --- | --- | --- |
| Clip en bron van na de peildatum | Schemacontrole en eigen controle | Beeld en bronnen van 10 december |
| Stem duurde 97,7 seconden | Meting na de stem | Drie stukken inhoud geschrapt, tempo gelijk |
| Vijf meldingen over ritme en leestijd | Ritmecontrole vóór de render | Stempel, vinkje van Ra'am, stappen in de tijdlijn |
| Vier plekken waar alleen de ondertitel bewoog, verdeeld over drie renders | `beweging.py` op de film | Ring die meegroeit, vlaggen, grotere schepen, langere vaart |
| Uitspraak van Merz liep 0,13 seconde achter op de ondertitel | Controle bij de stem | Clip eerder laten beginnen |
| Clip van Merz stond 0,6 seconde stil | `beeldverdeling.ts` | Kortere stilte na zijn zin |
| Logo en datum van Euronews in de clip van de inslag | Alleen met het oog, pas in de derde film | Strakkere uitsnede |
| Namen van steden en landen over elkaar | Met het oog | Dubbele namen weg |

## De acht vragen

**1. Kon je deze aflevering volledig zelfstandig produceren?** Ja. Er is geen vraag aan de gebruiker gesteld en er is geen code gewijzigd. Drie dingen blijven mensenwerk. Toestemming voor de beelden, de vertaling uit het Hebreeuws en Duits, en luisteren naar de stem en de geluiden.

**2. Welke onderdelen kostten de meeste tijd?** Renderen en corrigeren, daarna het zoeken en downloaden van beeld. Een volledige render duurt vijf tot zes minuten en er waren er vier nodig.

**3. Welke onderdelen kostten de meeste tokens?** Van de geschreven tokens ging het meeste naar script, visuals en het registreren van beeld. Zie de tabel.

**4. Welke stappen moesten handmatig worden gecorrigeerd?** De lengte van de tekst, de uitsnede van clips met ingebrande tekst, de tijden van drie uitspraken, overlappende namen en de stille plekken. De camera had geen handwerk nodig.

**5. Welke bestaande functionaliteiten werkten onvoldoende?**

- `overzicht.ts` schatte 88,3 seconden waar de stem 97,7 duurde.
- De ritmeregels verschijnen pas als de volledige render begint. `beweging.py` kan pas na de render. Daardoor kost elke gemiste stilte een nieuwe film.
- De schemacontrole kijkt naar de datum van bronnen, niet naar die van beeld. Een clip van 11 december kwam er zonder melding door.
- Geen controle ziet logo's, datums of ondertitels die al in een clip zitten.
- `beeld.py` maakt geen overzichtsblad van een map met clips en kan niet zoeken op datum. Daarvoor zijn losse hulpscripts gebruikt, die niet in de repository staan.
- De titel in een venster valt bij lage uitsneden over kin of handen. Het gebouwtje van een parlement bedekt een klein land zoals Israël.
- `vlag` wordt in de stijl NOS een naamkaartje met een vlaggetje. De beschrijving in `src/aflevering.ts` spreekt van uitrollen over het land.

**6. Welke informatie ontbrak in de repository?**

- Hoe je achteraf meet welk nieuws een voorbije week domineerde. Feeds gaan maar een paar dagen terug en het webarchief was niet bereikbaar.
- Een lijst met plekken waar video wel en niet op te halen is. YouTube, The Guardian en The Times of Israel weigerden.
- Dat `requirements-kaart.txt` nodig is voor `geodata.py`. Dat staat niet bij de opdrachten in `CLAUDE.md`.
- Hoeveel woorden er in 85 seconden passen als er drie uitspraken en stiltes in zitten.

**7. Welke drie verbeteringen versnellen toekomstige producties het meest?**

1. Ritme en stilstand controleren vóór de render, bijvoorbeeld op een kleine versie met weinig beelden per seconde. Dat had hier twee tot drie volledige renders gescheeld.
2. Eén opdracht die clips van een lijst links ophaalt, op datum controleert en als overzichtsblad toont, met een waarschuwing voor ingebrande tekst.
3. Een betere schatting van de spreektijd vóór de stem, geijkt op de vastgelegde opnames.

**8. Wat is je eerlijke oordeel over de aflevering?** Een goed concept dat de lat van de vorige films haalt, met een sterke opening en een sterk slot. Het echte brandalarm tijdens de eed is het beste moment. Oekraïne is het zwakst. Na de aanval springt het bericht naar een ruzie tussen regeringen, en vijf seconden lang staat er alleen een wereldbol met een lijn, met een leeg onderste deel. Eigen beeld van Zelensky had daar beter gewerkt. Iran is veel informatie in 21 seconden en is bij één keer kijken lastig te volgen. De film leunt ook op drie keer een politicus aan het woord, terwijl `docs/video-first.md` liever een ooggetuige hoort. De feiten zijn nagelopen, maar de vertalingen nog niet door iemand die de taal spreekt.

Deze drie punten zijn voorstellen. Er is niets van gebouwd.
