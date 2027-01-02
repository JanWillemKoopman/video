# Eerst het format, dan de rest

Dit project maakt twee soorten video's. Welke het wordt, staat vast vóór het eerste onderzoek, het script of een bestand. Daarna verandert het niet meer.

| | `news` | `explainer` |
| --- | --- | --- |
| Naam | The World This Week, en de gewone aflevering met zes berichten | The World Explained |
| Plaats | De standaard bij elk verzoek om nieuws | Aanvullend, alleen als de opdracht erom vraagt |
| Skill | `nieuwe-aflevering` | `nieuwe-explainer` |
| Regels | `docs/format.md`, `docs/editorial.md` | `docs/explainer.md`, `docs/explainer-editorial.md`, `docs/explainer-regie.md` |
| Config | `config/format.json` | `config/explainer.json` |
| Begin | `scripts/nieuw.ts` | `scripts/explainer.ts` |

## De eerste stap van elke nieuwe productie

```bash
node scripts/formatkeuze.ts "<de letterlijke opdracht van de gebruiker>"
```

Zeg daarna in één zin welk format het is, bijvoorbeeld "Ik maak een explainer, The World Explained." Wacht niet op een antwoord als de opdracht duidelijk is.

Gaat de vraag over een bestaande film, zoals een ander beeld, een toestemming of een nieuwe stem, kies dan niet opnieuw. Lees `productie.format` in het afleveringsbestand. Staat dat er niet, dan is het een oudere nieuwsaflevering.

## Niet elke opdracht is een productie

Het script antwoordt dan met `geen` en zegt wat er wel moet gebeuren. Maak in die gevallen nooit een nieuwe film.

| Opdracht | Wat je doet |
| --- | --- |
| Een bestaande film aanpassen, een andere stem, een clip vervangen | Lees `productie.format` in het bestand en gebruik de skill van dat format |
| Een component, voorwerp, animatie of effect bouwen | `docs/ontwikkeling.md`, ook als er "voor The World Explained" bij staat |
| De bibliotheek uitbreiden | `docs/ontwikkeling.md` |
| Een fout of een test herstellen | `docs/ontwikkeling.md` |
| Alleen iets uitzoeken of narekenen | Zoek het uit en antwoord in de chat |
| Een vraag over het project zelf | Beantwoord die gewoon |

Een film met extra wensen over de vorm blijft een film. "Maak een explainer waarin je extra aandacht besteedt aan nieuwe 3D-visualisaties" is dus een explainer.

**Binnen `news` is The World This Week de standaard.** "Maak een nieuwe aflevering", "News van deze week" en "een nieuwsoverzicht" worden dus een weekaflevering met vier berichten, met `scripts/nieuw.ts`. De gewone aflevering met zes berichten komt er alleen als de gebruiker vraagt om Nederlands nieuws, nieuws van één dag of zes berichten. Die begint niet met `scripts/nieuw.ts`, zie de skill `nieuwe-aflevering`. Zet er zelf `productie` in, met `format` op `news`.

## De regels, in deze volgorde

0. **Wordt er een nieuwe film gevraagd?** Zo niet, dan is het `geen`, zie hierboven. Een onderwerp, een lengte of een stem bepaalt nooit het format.
1. **Een link telt niet mee.** Woorden in een adres zijn materiaal.
2. **"Geen explainer" of "geen nieuwsoverzicht"** streept dat woord weg.
3. **Beide producten in één opdracht**, met "en een" ertussen, is één korte vraag waard.
4. **Explainer, uitlegvideo, verdieping, achtergrondvideo, deep dive of The World Explained** is altijd `explainer`. Het woord nieuws of een periode erbij verandert dat niet.
5. **The World This Week, nieuwsoverzicht, weekoverzicht of roundup** is `news`, ook met "leg uit" erbij.
6. **Eén ding laten uitleggen**, zoals "leg uit waarom", "a video about how" of een losse waarom-vraag met "make a video", is `explainer`. "Het nieuws van deze week" is niet één ding en valt onder regel 7.
7. **Aflevering, nieuwsvideo, nieuws, news of episode** is `news`. Dit is de standaard. "De video van deze week", zonder onderwerp, hoort hier ook bij.
8. **Niets van dit alles**, zoals "maak een video over Venezuela", is dubbelzinnig. Dat geldt ook voor een losse video over het nieuws rond één onderwerp, zoals "maak een video over het nieuws rond Venezuela". Stel één korte vraag en wacht.

De regels staan in `src/formatkeuze.ts`, de voorbeelden in `config/formatkeuze.json`. Kiest het script zichtbaar iets anders dan de gebruiker bedoelt, volg dan de gebruiker, zet de reden in `--keuze` en voeg de zin toe aan de voorbeelden.

## Hoe de keuze vast blijft staan

- `scripts/nieuw.ts` en `scripts/explainer.ts` weigeren een `--opdracht` die bij het andere format hoort en schrijven dan niets.
- Ze zetten `productie` in het afleveringsbestand: `{"format": "explainer", "waarom": "..."}`.
- Het schema, en dus de stem, de camera, de controle en de render, stopt als `productie` en `formaat` elkaar tegenspreken. De Python-scripts doen hetzelfde.
- Een nieuwsfilm met een onderdeel van de explainer wordt geweigerd, en omgekeerd. Denk aan `uitleg`, de opening `vraag` of hoofdstukken zonder vlucht.
- De versienummers lopen los van elkaar, nieuws onder 101 en explainers vanaf 101. Een nieuwe versie van het ene format raakt het andere niet.
- Echt van format wisselen betekent een nieuwe productie beginnen.

## Wat de formats delen

Kaart, camera, visuals, effecten, geo-effecten, composities, stem, ondertitel, ORBIT, geluid, beeldregistratie, toestemming, render en technische controles. Wie daar iets verandert, draait alle tests, want die bewaken beide formats.

Niet gedeeld zijn de duur, het aantal onderdelen, de opening, de overgang, de outrotekst, de selectie van nieuws, de verwachte hoeveelheid video en de redactionele toetsen.
