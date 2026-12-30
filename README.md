# The World This Week en Nederland in 60 seconden

Verticale nieuwsvideo's voor jongeren van 14 tot en met 20 jaar, met een bewegende aardbol, een Engelse computerstem, ondertitels en een controleerbare bronnenlijst. Alles draait op GitHub. Je hebt geen sleutels, betaalde diensten of installatie op je eigen computer nodig.

## 1. Het proefshot starten

1. Open deze repository op github.com en klik bovenin op **Actions**.
2. Klik links op **Video maken**.
3. Klik rechts op **Run workflow** en kies bij soort **Proefshot Eindhoven**.
4. Klik op de groene knop **Run workflow** en ververs de pagina na een paar tellen.

Voor een nieuwsaflevering laat je bij stap 3 **Nieuwsaflevering** staan. Vul de naam in, bijvoorbeeld `2026-12-30-wereldweek-v3`, of laat het veld leeg voor de nieuwste. Bij **versie** staat Testversie klaar. Kies Publicatieversie als alle beelden zijn vrijgegeven. Is dat niet zo, dan stopt de run en noemt hij het beeld.

Het proefshot is na ongeveer vijf minuten klaar. Reken voor een aflevering op ongeveer een half uur.

## 2. De video en de voice-over downloaden

1. Klik in **Actions** op de run met het groene vinkje.
2. Scrol naar **Artifacts** onderaan de pagina.
3. Download `proefshot-eindhoven` of de datum van de aflevering. Dat is een zip met alles erin.
4. Wil je alleen de stem beoordelen, download dan het bestand dat eindigt op `voice-over`.

| Soort | Inhoud van de zip |
| --- | --- |
| Proefshot | MP4 met geluid, WAV, drie controlebeelden, controleverslag |
| Nieuwsaflevering | MP4 (1080 × 1920, 30 fps, H.264 en AAC), WAV, SRT, bronnenlijst, controleverslag, en bij nieuwe afleveringen een beeldverslag |

GitHub bewaart de bestanden 30 dagen. Daarna kun je dezelfde aflevering opnieuw renderen.

## 3. Een nieuwe aflevering maken

Een nieuwe aflevering is in het Engels, heeft zes berichten en duurt hooguit 75 seconden. Ze opent met de serietitel, vliegt tussen de berichten over de wereldbol en sluit met de serietitel en een volgknop. De internationale weekaflevering The World This Week heeft er vier, duurt ongeveer 85 seconden en gaat over het grootste wereldnieuws. Zeg alleen dat je een nieuwe internationale weekaflevering wilt, de rest ligt vast in [docs/format.md](docs/format.md). Hoe dat gekozen wordt, staat in [docs/editorial.md](docs/editorial.md). De kaart speelt elk bericht na en er staat altijd een tweede beeld bij. Hoe dat werkt, staat in [docs/verhaal.md](docs/verhaal.md). Open deze repository in Claude Code en typ een van deze regels.

```text
/nieuwe-aflevering internationale weekaflevering
```

```text
/nieuwe-aflevering vandaag
```

```text
/nieuwe-aflevering deze week
```

```text
/nieuwe-aflevering 30 december 2026 tot en met 5 januari 2027
```

Vandaag kijkt naar de afgelopen 24 uur, deze week naar zeven dagen en een eigen periode wordt precies gevolgd. Bij de internationale weekaflevering beoordeelt Claude eerst 15 tot 20 gebeurtenissen op nieuwswaarde en zoekt daarna pas beeld. Anders verzamelt Claude circa negen kandidaten met hun beeld en kiest er zes. Daarna volgt dezelfde weg. Claude schrijft tekst en kaartverhaal, maakt de stem en rendert een conceptversie. In het beeldverslag staat voor welke beelden jij nog toestemming moet vragen.

### Met je eigen artikelen

Zet links achter de opdracht, plak de tekst van een artikel of stuur een bijlage mee. Claude vult aan tot zes berichten.

```text
/nieuwe-aflevering vandaag
https://nos.nl/...
https://www.nhnieuws.nl/... gebruik de clip vanaf 0:12
```

- Wat je aanlevert, is gekozen. Schrijf er ter inspiratie of optioneel bij als Claude het mag laten vallen.
- Zet er een invalshoek, foto, clip of tijdcode bij als je die wilt.
- Schrijf erbij dat de volgorde vaststaat als dat zo is. Anders zet Claude het sterkste bericht vooraan.
- Bij meer dan zes onderwerpen krijg je één korte vraag welke zes het worden.
- In de bronnenlijst staat per bericht of jij het koos of dat Claude het aanvulde.

### De stijl

Elke aflevering is in de stijl **NOS**, een lichte kaart met duidelijke grenzen, zwarte koppen en rode accenten. Je hoeft niets te kiezen. Afleveringen van vóór 31 december 2026 kunnen nog de eerste stijl hebben en blijven zo. Meer staat in [docs/themas.md](docs/themas.md).

### Vlaggen over landen

Gaat het nieuws echt over landen, dan kan Claude over elk land de vlag laten uitrollen. Bij inzoomen op een plek in een land verdwijnt de vlag. Wil je het zelf bepalen, zet het dan achter de opdracht.

```text
/nieuwe-aflevering vandaag, met vlaggen
/nieuwe-aflevering vandaag, zonder vlaggen
```

| Map | Inhoud |
| --- | --- |
| `afleveringen/` | De tekst, locaties, datums, bronnen en montage |
| `redactie/` | De kandidaten en waarom ze zijn gekozen of afgevallen |
| `public/beeld/<naam>/` | De gekozen beelden, met maker, rechten en herkomst in `beeld.json` |
| `public/geo/<naam>/` | Luchtfoto's, 3D-gebouwen en lijnen |
| `opname/<naam>/` | De vastgelegde stem met woordtijden |

Het renderen haalt zelf nooit nieuws op. Een oude aflevering houdt dus altijd dezelfde feiten en bronnen. Zet een nieuwe aflevering op de standaardbranch als je haar via Actions wilt renderen.

## 4. Iets wijzigen en opnieuw renderen

Open het bestand op GitHub, klik op het potlood, pas de tekst aan en klik op **Commit changes**. Start daarna de workflow opnieuw.

| Wat | Waar |
| --- | --- |
| De naam in beeld en in het slot | `naam` in `config/merk.json`. De stem leest de laatste zin van het afleveringsbestand voor |
| Kop van een verhaal in de bronnenlijst | `kop` in `afleveringen/<naam>.json` |
| Serietitel aan het begin en eind | `intro` en `outro` in hetzelfde bestand, bij oudere afleveringen `opening` |
| Kop en duur van de overgang naar een bericht | `wissel` bij dat bericht |
| Voice-over en ondertitels | `tekst` onder `zinnen`. Er komt dan een nieuwe stem en de timing past zich vanzelf aan |
| Uitspraak in één aflevering | `uitspraak` in het afleveringsbestand, bijvoorbeeld `"11,7": "elf komma zeven"` |
| Uitspraak in alle afleveringen | `config/uitspraak-en.json` |
| Locatie | `plaats` als `[lengtegraad, breedtegraad]`. Pas hem aan bij `camera` én bij `markeringen` |
| Hoe ver de camera inzoomt | `breedte`, het aantal zichtbare kilometers |
| Plek of uitsnede van een foto | `focus`, `zoom` en `naar` onder `visuals` in het afleveringsbestand, bij oudere onder `vensters` |
| Waarden in een grafiek | De gegevens onder `visuals` in het afleveringsbestand, bij oudere `punten` onder `kaartjes` |
| Gebouw, route, rook, sneeuw of luchtfoto | `objecten` in het afleveringsbestand |
| Tempo van één aflevering | `stem` met `tempo` in het afleveringsbestand |
| Stem en tempo | `stem` en `tempo` in `config/stem-en.json`. Een hoger getal bij tempo is langzamer |

Bij `bij`, `op` en `tot` staat een woord uit de gesproken tekst. Op dat woord verschijnt het beeld. Haal je dat woord uit de tekst, dan stopt de render met een melding welk woord ontbreekt.

Andere Engelse stemmen staan op de [lijst met Piper-stemmen](https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_US). Kijk daar ook naar de licentie, want niet elke stem mag je vrij gebruiken.

## 5. Toestemming voor een beeld

Claude kiest het beeld dat het verhaal het best vertelt, van welke openbare bron ook, en vraagt nooit zelf toestemming. In het beeldverslag staan de link, de maker en bij een clip de begin- en eindtijd. Zolang de toestemming openstaat, toont het concept op die plek een proefvenster of het beeld met het merk CONCEPT. Heb je antwoord, zeg het dan in Claude Code en stuur het bestand mee, bijvoorbeeld

> Voor het beeld `brand` heb ik op 30 december toestemming gekregen van ANP, per e-mail. Dit is de foto.

Claude legt dat vast, controleert de uitsnede en maakt daarna de publicatieversie. De berichten, de stem en de woordtijden blijven gelijk. Deze repository is openbaar. Geldt de toestemming alleen voor de video, dan komt de foto niet op GitHub en rendert Claude de publicatieversie in de sessie zelf.

## 6. Eén foto of video vervangen

Vraag het in Claude Code, bijvoorbeeld

> Vervang het beeld `bril` in 2026-12-29-v2 door een andere foto.

Of doe het zelf met een bestand van Wikimedia Commons. De montage blijft staan, want die verwijst alleen naar de naam van het beeld.

```bash
python scripts/beeld.py zoek "Ray-Ban Meta" --soort foto --overzicht
```

```bash
python scripts/beeld.py haal 2026-12-29-v2 bril "File:Naam van het bestand.jpg" --passage "de camera" --reden "toont de lens"
```

Een voorkeursbeeld uit een publicatie vervang je alleen met `--vervang` erbij. Kijk na elke vervanging de uitsnede na.

Ontbreekt een beeld of is het beschadigd, dan toont een testversie een proefvenster en stopt een publicatieversie. De drie versies van 29 december houden hun eerdere gedrag en tonen dan het `alternatief`. Het controleverslag meldt dat.

## Goed om te weten

- `proef-verhaal` is de proef van het Engelse verhaaltemplate, met echt nieuws van 28 en 29 december 2026.
- Afleveringen van vóór 2027 kunnen nog Nederlands zijn en vier berichten hebben. Ze blijven zoals ze waren.
- `proef-den-haag` is een proefscène van de vernieuwde regie, met de feiten en stem uit de derde versie.
- De eerdere versies van 29 december staan in `archief/`, zodat je ze kunt vergelijken.
- De bronnenlijst bevat een blok met beeldcredits dat je zo in de beschrijving kunt plakken.
- Neem bij publicatie de bronregel voor de kaart over. Die staat onderaan elke bronnenlijst en in [docs/kaartbronnen.md](docs/kaartbronnen.md).
- Remotion is gratis voor individuen en organisaties tot en met drie personen. Grotere organisaties hebben een licentie nodig.
- De officiële Remotion-skills staan in `.agents/skills` en zijn via `.claude/skills` beschikbaar voor Claude Code.
