---
name: nieuwe-explainer
description: Maakt een explainer van The World Explained, een Engelstalige verticale video van 60 tot 120 seconden die één vraag beantwoordt, van onderzoek, vraag en script tot gecontroleerde render. Gebruik dit als de gebruiker vraagt om een explainer, uitlegvideo of achtergrondvideo, om uit te leggen waarom of hoe iets gebeurt, om een artikel uit te leggen in een video, of om zelf het nieuws te kiezen dat de meeste uitleg verdient. Ook als het over nieuws van deze week gaat. Ook met een link, extra context, een lengte of een vrouwenstem. Niet voor het weekoverzicht of een dagaflevering, daarvoor is nieuwe-aflevering.
---

# Nieuwe explainer

**Eerst het format.** Draai `node scripts/formatkeuze.ts "<opdracht>"` en zeg in één zin welk format het is. Deze skill is voor `explainer`. Is het `news`, ga dan naar de skill `nieuwe-aflevering`. Zie `docs/formatkeuze.md`.

De gebruiker noemt een onderwerp. Doe de rest zelfstandig en vraag onderweg geen toestemming. Dit bestand geeft de volgorde, de regels staan in:

| Lees | Voor |
| --- | --- |
| `docs/explainer.md` | Vaste vorm, duur, bestanden en opdrachten |
| `docs/explainer-editorial.md` | Onderzoek, vraag, antwoord, tekst en de vier toetsen |
| `docs/explainer-regie.md` | Tempo, camera, rust, geluid en echt beeld |
| `docs/explainer-stijl.md` | B3, de vaste stijl |
| `docs/explainer-film-schrijven.md` | Ankers, clips, geluid, een eigen 3D-scène en de oplevering |
| `docs/explainer-technieken.md` | Welke vormen er zijn en wanneer ze passen |
| `docs/regie.md`, Eerlijk animeren en Stem en geluid | Wat eerlijk is en hoe de stem klinkt. De rest is voor het nieuws |
| `docs/video-first.md`, Zoeken, Het fragment kiezen, Origineel geluid en Uitspraken van betrokkenen | Nieuwsbeeld vinden en beoordelen. De rest is voor het nieuws |

**Vast, dus niet vragen of kiezen.** Stijl B3, verticaal, Engels, Kokoro Fenrir en alleen op verzoek Kokoro Heart, ORBIT in opening en outro, de ondertitel, geen muziek onder het verhaal, en geen publicatie zonder toestemming voor elk beeld en geluid.

**Richting, dus afwijken mag met een reden.** Tempo, spreeksnelheid, aandeel echt beeld, lengte en aantal animaties.

**Per onderwerp opnieuw te bedenken.** De opbouw en de vormen. Kopieer de voorbeeldfilm niet.

| Stap | Resultaat |
| --- | --- |
| 1. Opdracht lezen | Onderwerp, context, vragen, bronnen, lengte en stem |
| 2. Onderzoek | `redactie/explainer-<naam>.md` met feiten, bronnen en wat onzeker is |
| 3. Vraag en antwoord | Het antwoord in twee zinnen, vóór de eerste zin van het script |
| 4. Hoofdstukken en tijd | Drie tot zeven hoofdstukken met `budget` en `begrijpt` |
| 5. Beeld en geluid zoeken | Clips, uitspraken en omgevingsgeluid, met herkomst |
| 6. Script en storyboard samen | Per zin wat de kijker ziet en begrijpt |
| 7. Stem, ankers en 3D | Alles op zijn woord, met proefbeelden |
| 8. Snelle proeffilm | De hele film klein, bekeken en verbeterd |
| 9. Definitief en toetsen | Film, kijkblad, bronnen, beeldverslag en vier toetsen |

## 1. Opdracht lezen

Zet eerst de omgeving klaar. `ffmpeg` komt uit `apt-get`.

```bash
npm ci
pip install -r requirements.txt -r requirements-redactie.txt -r requirements-kaart.txt
export REMOTION_BROWSER=$(ls /opt/pw-browsers/*/*/chrome-headless-shell | tail -1)
```

Is er geen browser, draai dan `npx remotion browser ensure` en laat `REMOTION_BROWSER` leeg. Weigert de omgeving een nieuwssite, vraag de gebruiker dan één keer om toegang en werk intussen met wat wel opent.

Gebruik de tabel Wat de gebruiker zegt in `docs/explainer.md`. Vraag alleen iets als het onderwerp echt twee verschillende films kan betekenen. Noem in één zin welke vraag je gaat beantwoorden en begin.

```bash
node scripts/explainer.ts taiwan --vraag "Why does China want Taiwan?" --opdracht "Maak een explainer over waarom China Taiwan wil inlijven" --aard ontwikkeling
```

Voeg alleen toe wat de gebruiker zei: `--duur 75`, `--stem vrouw`, `--bron <link>` en `--wens "..."`. Met `--aard` zeg je of het een gebeurtenis, ontwikkeling of proces is. Het script maakt vijf bestanden met alleen de vraag en de outro. Ze renderen zodra `antwoord` is ingevuld en `scripts/film.ts` één keer heeft gedraaid. De stem haalt de eerste keer haar model van internet. De vraag mag na het onderzoek nog veranderen, pas dan `vraag` in het filmbestand, de eerste zin van de stem en de kop in de scène aan.

Is er een artikel meegegeven, lees dat dan eerst en maak daar de vraag uit. Opent de link niet, zoek dan de oorspronkelijke bron of een bevestiging en meld het. Omzeil geen betaalmuur.

## 2. Onderzoek

Volg Onderzoek in `docs/explainer-editorial.md`. Toets eerst of de aanname van de gebruiker klopt. Schrijf per bewering de bron, de datum en hoe hard ze is. Zoek ook wat je antwoord tegenspreekt. Noteer de peildatum. Een feit dat hier niet staat, komt er later niet alsnog in zonder bron.

Onderzoek van feiten en het zoeken naar beeld kunnen naast elkaar lopen. Geef een subagent dan het onderwerp, de vragen en de eisen aan bronnen, niet jouw verwachte antwoord.

## 3. Vraag en antwoord

Beantwoord de tien vragen uit `docs/explainer-editorial.md` en zet het antwoord in `antwoord`. Lukt dat niet in twee zinnen, dan is het onderzoek niet af of de vraag te groot.

## 4. Hoofdstukken en tijd

Kies een of twee opbouwen. Toets de lijn met "maar" en "dus". Zet per hoofdstuk `budget` in `hoofdstukken`, met `begrijpt`. Reken op 175 woorden per minuut en houd vijf seconden voor de outro vrij.

## 5. Beeld en geluid zoeken

Zoek volgens de genoemde delen van `docs/video-first.md`, met de verwachting per soort onderwerp uit `docs/explainer-regie.md`. Zoek per hoofdstuk: wat bewijst dat dit echt is, wie zegt het zelf, en is er geluid van de plek zelf? Zoek ook één clip met een vast standpunt als je van echt beeld naar tekening wilt. Meet clips met licht of vuur met `scripts/flitsen.py`. Zet downloads in `public/beeld/atelier/prive/bron/`, buiten git, en vul `herkomst` volledig in.

## 6. Script en storyboard samen

1. Schrijf de tabel in het redactiebestand: de zin, wat de kijker ziet en wat hij daardoor begrijpt. Kies de vorm met Kies op de gedachte in `docs/explainer-technieken.md`.
2. Zet elk nieuw inzicht in `onthullingen`. Zit er meer dan drie seconden tussen twee, dan mist er iets of is het rust met een reden in `rust`.
3. Mist er een vorm, bouw dan één onderdeel volgens `docs/explainer-film-schrijven.md`. Kan een ander onderwerp het ook gebruiken, zet het dan in `b3/` en in de index. Bouw geen motor.
4. Doe de toets Alleen luisteren met een lezer die niets weet. Verbeter vóór de stem.

## 7. Stem, ankers en 3D

```bash
node scripts/film.ts <naam> --meting
export REMOTION_BROWSER=$(ls /opt/pw-browsers/*/*/chrome-headless-shell | tail -1)
node scripts/atelier.ts explainer-<naam> --beelden 0,2,5.5 --schaal .5 --uit uitvoer/atelier/<naam>
```

Luister na met spraakherkenning of namen kloppen, en zet een verkeerde naam in `uitspraak` van het stembestand. Bekijk van elke scène eerst stilstaande beelden. Zet het eerste beeld naast een frame van The World This Week.

## 8. Snelle proeffilm

Render de hele film klein, zie Renderen zonder wachten in `docs/explainer.md`. Bekijk hem als bladen met een beeld per seconde, en elke overgang met tien beelden per seconde. Kijk of de vraag meteen leesbaar is, of de uitsneden kloppen, waar het stilvalt en of alles op 360 bij 640 te lezen is. Draai `python3 scripts/flitsen.py <film>`. Verbeter en render alleen de gewijzigde seconden opnieuw.

## 9. Definitief en toetsen

Zoek vlak voor de definitieve render de laatste stand van het onderwerp op. Render op volle maat, doe de vier toetsen uit `docs/explainer-editorial.md` op de echte film en schrijf ze in het redactiebestand.

```bash
node scripts/atelier.ts explainer-<naam> --frames uitvoer/atelier/<map>/frames --uit uitvoer/atelier/<map>
python3 scripts/filmoplevering.py <naam> uitvoer/atelier/<map>/explainer-<naam>.mp4
```

Dat geeft de film, een versie voor de telefoon, een kijkblad, de Engelse tekst, de bronnenlijst en het beeld- en geluidsverslag, en meet de film na. Zeg erbij wat het antwoord is, wat onzeker blijft, waar de gebruiker nog toestemming voor regelt en wat je alleen hebt gemeten en niet gezien of gehoord. Publiceren doet de gebruiker.
