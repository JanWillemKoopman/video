# Nederland in 60 seconden

Verticale nieuwsvideo's over Nederland met een bewegende aardbol, een Nederlandse computerstem, ondertitels en een controleerbare bronnenlijst. Alles draait op GitHub. Je hebt geen sleutels, betaalde diensten of installatie op je eigen computer nodig.

## 1. Het proefshot starten

1. Open deze repository op github.com en klik bovenin op **Actions**.
2. Klik links op **Video maken**.
3. Klik rechts op **Run workflow**. De keuze staat al op Proefshot Eindhoven.
4. Klik op de groene knop **Run workflow** en ververs de pagina na een paar tellen.

Voor een nieuwsaflevering kies je bij stap 3 **Nieuwsaflevering**. Vul de naam in, bijvoorbeeld `2026-12-29-v3`, of laat het veld leeg voor de nieuwste. Bij **versie** staat Testversie klaar. Kies Publicatieversie als alle beelden zijn vrijgegeven. Is dat niet zo, dan stopt de run en noemt hij het beeld.

Het proefshot is na ongeveer vijf minuten klaar. Een aflevering van een minuut duurt ongeveer een half uur.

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

## 3. Een nieuwe weekaflevering maken

Open deze repository in Claude Code en vraag bijvoorbeeld

> Maak het Nederlandse nieuwsoverzicht van deze week

of met een periode

> /nieuwe-aflevering 30 december 2026 tot en met 5 januari 2027

Claude volgt dan de vaste werkwijze in `.claude/skills/nieuwe-aflevering` en de regieregels in [docs/regie.md](docs/regie.md). Claude kiest vier of vijf verhalen, schrijft de tekst, bedenkt per verhaal een eigen handeling op de kaart of in een grafiek, legt per verhaal het beeld uit de oorspronkelijke publicatie vast en rendert een testversie. In het beeldverslag staat voor welke beelden jij nog toestemming moet vragen. Er komt een nieuw bestand in `afleveringen/` met de tekst, locaties, datums en bronnen. De gekozen beelden staan in `public/beeld/<naam>/`, met maker, licentie en herkomst in `beeld.json`. Luchtfoto's, 3D-gebouwen en lijnen staan in `public/geo/<naam>/`. Lees dat na, zet het op de standaardbranch en start daarna de workflow. Het renderen haalt zelf nooit nieuws op. Een oude aflevering houdt dus altijd dezelfde feiten en bronnen.

## 4. Iets wijzigen en opnieuw renderen

Open het bestand op GitHub, klik op het potlood, pas de tekst aan en klik op **Commit changes**. Start daarna de workflow opnieuw.

| Wat | Waar |
| --- | --- |
| Kop van een verhaal | `kop` in `afleveringen/<datum>.json` |
| Grote titel aan het begin | `opening` in hetzelfde bestand |
| Voice-over en ondertitels | `tekst` onder `zinnen`. De timing past zich vanzelf aan |
| Uitspraak in één aflevering | `uitspraak` in het afleveringsbestand, bijvoorbeeld `"11,7": "elf komma zeven"` |
| Uitspraak in alle afleveringen | `config/uitspraak.json` |
| Locatie | `plaats` als `[lengtegraad, breedtegraad]`. Pas hem aan bij `camera` én bij `markeringen` |
| Hoe ver de camera inzoomt | `breedte`, het aantal zichtbare kilometers |
| Plek of uitsnede van een foto | `focus`, `zoom` en `naar` onder `vensters` in het afleveringsbestand |
| Gebouw, route, rook, sneeuw of luchtfoto | `objecten` in het afleveringsbestand |
| Tempo van één aflevering | `stem` met `tempo` in het afleveringsbestand |
| Stem en tempo | `stem` en `tempo` in `config/stem.json`. Een hoger getal bij tempo is langzamer |

Bij `bij`, `op` en `tot` staat een woord uit de gesproken tekst. Op dat woord verschijnt het beeld. Haal je dat woord uit de tekst, dan stopt de render met een melding welk woord ontbreekt.

Een andere Nederlandse stem is bijvoorbeeld `nl_NL-ronnie-medium`. De namen staan op de [lijst met Piper-stemmen](https://huggingface.co/rhasspy/piper-voices/tree/main/nl/nl_NL).

## 5. Toestemming voor een beeld

Claude vraagt nooit zelf toestemming. Zolang die openstaat, toont de testversie op die plek een proefvenster met de geplande maat en een beschrijving. Heb je antwoord, zeg het dan in Claude Code en stuur het bestand mee, bijvoorbeeld

> Voor het beeld `brand` heb ik op 30 december toestemming gekregen van ANP, per e-mail. Dit is de foto.

Claude legt dat vast, controleert de uitsnede en maakt daarna de publicatieversie. Deze repository is openbaar. Geldt de toestemming alleen voor de video, dan komt de foto niet op GitHub en rendert Claude de publicatieversie in de sessie zelf.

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

- `proef-den-haag` is een proefscène van de vernieuwde regie, met de feiten en stem uit de derde versie.
- De eerdere versies van 29 december staan in `archief/`, zodat je ze kunt vergelijken.
- De bronnenlijst bevat een blok met beeldcredits dat je zo in de beschrijving kunt plakken.
- Neem bij publicatie de bronregel voor de kaart over. Die staat onderaan elke bronnenlijst en in [docs/kaartbronnen.md](docs/kaartbronnen.md).
- Remotion is gratis voor individuen en organisaties tot en met drie personen. Grotere organisaties hebben een licentie nodig.
- De officiële Remotion-skills staan in `.agents/skills` en zijn via `.claude/skills` beschikbaar voor Claude Code.
