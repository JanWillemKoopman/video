---
name: nieuwe-explainer
description: Maakt een explainer van The World Explained, een Engelstalige verticale video van 60 tot 120 seconden die één vraag beantwoordt, van onderzoek, vraag en script tot gecontroleerde render. Gebruik dit als de gebruiker vraagt om een explainer, uitlegvideo of achtergrondvideo, om uit te leggen waarom of hoe iets gebeurt, om een artikel uit te leggen in een video, of om zelf het nieuws te kiezen dat de meeste uitleg verdient. Ook als het over nieuws van deze week gaat. Ook met een link, extra context, een lengte of een vrouwenstem. Niet voor het weekoverzicht of een dagaflevering, daarvoor is nieuwe-aflevering.
---

# Nieuwe explainer

**Eerst het format.** Draai `node scripts/formatkeuze.ts "<opdracht>"` en zeg in één zin welk format het is. Deze skill is voor `explainer`. Is het `news`, ga dan naar de skill `nieuwe-aflevering`. Zie `docs/formatkeuze.md`.

De gebruiker noemt een onderwerp. Doe de rest zelfstandig. Dit bestand geeft de volgorde. Lees eerst `docs/explainer.md`, `docs/explainer-editorial.md`, `docs/explainer-regie.md` en `docs/explainer-stijl.md`, daarna `docs/regie.md`, `docs/visual-direction.md`, `docs/video-first.md`, `docs/visuals.md`, `docs/effects.md`, `docs/map-effects.md`, `docs/compositions.md` en `docs/camera.md`.

Alles wat met het maken zelf te maken heeft, zoals beeld vastleggen, montage, camera, stem, geluid en vrijgeven, staat in `.claude/skills/nieuwe-aflevering/SKILL.md` en is hier hetzelfde. Waar daar een aantal berichten, een periode, een ranglijst, een vlucht of 55 tot 70 procent video staat, geldt `docs/explainer.md`.

| Stap | Resultaat |
| --- | --- |
| 1. Opdracht lezen | Onderwerp, context, vragen, bronnen, lengte en stem |
| 2. Onderzoek | `redactie/<naam>.md` met feiten, bronnen en wat onzeker is |
| 3. Vraag en antwoord | `uitleg` ingevuld, vóór de eerste zin |
| 4. Hoofdstukken en tijd | Drie tot zeven hoofdstukken met `budget` |
| 5. Beeld zoeken | Gekozen clips en foto's, grafieken en geodata |
| 6. Script en regie samen | Per zin wat de kijker ziet en begrijpt |
| 7. Stem en montage | Gemeten woordtijden, alles op zijn woord |
| 8. Opening en proefrender | De eerste acht seconden en de drukste momenten |
| 9. Film en controle | Film, kijkblad, beeldverslag en vier toetsen |

## 1. Opdracht lezen

Gebruik de tabel Wat de gebruiker zegt in `docs/explainer.md`. Vraag alleen iets als het onderwerp echt twee verschillende films kan betekenen. Noem in één zin welke vraag je gaat beantwoorden en begin.

```bash
node scripts/explainer.ts taiwan --vraag "Why does China want Taiwan?" --opdracht "Maak een explainer over waarom China Taiwan wil inlijven"
```

Voeg alleen toe wat de gebruiker zei: `--duur 75`, `--stem vrouw`, `--bron <link>` en `--wens "..."`. Met `--aard` en `--omvang` leg je vast hoe het onderwerp in elkaar zit. De vraag mag na het onderzoek nog veranderen, pas dan ook `titel` en de eerste zin aan.

Is er een artikel meegegeven, lees dat dan eerst en maak daar de vraag uit. Opent de link niet, zoek dan de oorspronkelijke bron of een bevestiging en meld het. Omzeil geen betaalmuur. Een nieuwe omgeving heeft vóór deze scripts `npm ci` nodig en voor de stem en controle dezelfde installatie als in `nieuwe-aflevering`.

## 2. Onderzoek

Volg Onderzoek in `docs/explainer-editorial.md`. Toets eerst of de aanname van de gebruiker klopt. Schrijf per bewering de bron, de datum en hoe hard ze is. Zoek ook wat je antwoord tegenspreekt. Een feit dat hier niet staat, komt er later niet alsnog in zonder bron.

Onderzoek van feiten en het zoeken naar beeld kunnen naast elkaar lopen. Geef een subagent dan het onderwerp, de vragen en de eisen aan bronnen, niet jouw verwachte antwoord.

## 3. Vraag en antwoord

Vul `uitleg` in met de tien antwoorden uit `docs/explainer-editorial.md`. Schrijf het antwoord in twee zinnen. Lukt dat niet, dan is het onderzoek niet af of de vraag te groot.

## 4. Hoofdstukken en tijd

Kies een of twee opbouwen. Toets de lijn met "maar" en "dus". Zet per hoofdstuk `budget` met seconden en reden.

```bash
node scripts/tijdsbudget.ts <naam>
```

Haal hoofdstukken weg of voeg ze toe, het skelet geeft alleen een begin. Laat de laatste twee zinnen staan, dat is de outro.

## 5. Beeld zoeken

Zoek volgens `docs/video-first.md`, met de verwachting per soort onderwerp uit `docs/explainer-regie.md`. Maak per hoofdstuk een lijst: wat bewijst een clip, wat legt de kaart uit en wat legt een grafiek uit. Leg elk gekozen beeld vast met `scripts/beeld.py kandidaat`. Niets zonder toestemming komt in git.

## 6. Script en regie samen

1. Schrijf de tabel in `redactie/<naam>.md`: de zin, wat de kijker ziet en wat hij daardoor begrijpt. Kies de vorm met Kies per gedachte de vorm in `docs/explainer-regie.md`.
2. Kijk of een gedachte pas duidelijk wordt met een eigen tekening. Wat er al is, staat onder Technieken die er zijn in `docs/explainer-stijl.md`. Die stijl is kandidaat: maak er een proefscène mee als de gebruiker daarom vraagt, en zet haar niet vanzelf in een aflevering.
3. Zet cijfers in `gegevens`, zodat kaart en grafiek hetzelfde zeggen.
4. Laat wat van belang blijft doorstaan in het volgende hoofdstuk, zie Bouw op.
5. Vul `slotkaart` in.
6. Doe de toets Alleen luisteren, het liefst met een lezer die niets weet. Verbeter vóór de stem.

```bash
node scripts/camera.ts <naam>
node scripts/overzicht.ts <naam>
node scripts/gesproken.ts <naam>
```

## 7. Stem en montage

`node scripts/stem.ts <naam>` maakt en bewaart de stem en rekent de camera uit. Werk daarna volgens 6 en 7 in `nieuwe-aflevering`.

## 8. Opening en proefrender

Bekijk eerst beelden en korte stukken, daarna pas de hele film.

```bash
export REMOTION_BROWSER=$(ls /opt/pw-browsers/*/*/chrome-headless-shell | tail -1)
node scripts/render.ts <naam> --beelden 0,1,2.5,4,8
node scripts/render.ts <naam> --van 0 --tot 8
```

Kijk op telefoongrootte. Staat de vraag in de eerste seconde leesbaar in beeld, en is de plek te zien voordat het eerste venster komt?

## 9. Film en controle

Render en controleer zoals onder 8 in `nieuwe-aflevering`, met alle scripts die daar staan. Doe daarna de vier toetsen uit `docs/explainer-editorial.md` en zoek vlak voor de definitieve render de laatste stand van het onderwerp op.

Lever op: de film, de ondertitels, het kijkblad, de bronnenlijst en het beeldverslag. Zeg erbij wat het antwoord is, wat onzeker blijft, waar de gebruiker nog toestemming voor regelt en dat je het geluid hebt gemeten en niet gehoord. Publiceren doet de gebruiker.
