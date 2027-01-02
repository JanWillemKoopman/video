# Evaluatie van de praktijktests van MVP 7

Drie nieuwe sessies maken elk een aflevering over een andere week, met alleen de opdracht "Maak een nieuwe aflevering van The World This Week." Dit formulier maakt ze vergelijkbaar. Kopieer het naar `redactie/<naam>-evaluatie.md` en vul het in na de oplevering. **MVP 7 begint pas als de gebruiker dat zegt.**

De productiesessie weet niet dat ze wordt getest en vult dit niet zelf in. Dat doet de gebruiker of een andere sessie, met de bestanden uit de zip van `scripts/oplevering.py`.

## Gemeten

Alles hier komt uit een script. Neem het getal over en schat niets. Referentie is MVP 6.2 en 6.3, dezelfde week.

| Onderdeel | Waar het staat | 6.2 | 6.3 | Test |
| --- | --- | --- | --- | --- |
| Nieuwsperiode | `periode` in het bestand | 26 dec tot 1 jan | 26 dec tot 1 jan | |
| Hele film | `montage-en-duur.txt` | 94,9 s | 97,5 s | |
| Duur per bericht, vier keer | `montage-en-duur.txt` | 25,4 / 26,2 / 19,8 / 18,7 | 25,8 / 26,8 / 20,2 / 19,9 | |
| Woorden van de nieuwslezer | `scripts/tijdsbudget.ts` | 182 | 185 | |
| Spreektempo, woorden per minuut over de tijd dat zij praat | `woorden` in `opname/<naam>/tijdlijn.json`, zonder `origineel`, met slotzinnen | 161 | 161 | |
| Videofragmenten | `metingen-regie-en-kaartanimaties.txt` | 19 | 18 | |
| Echt nieuwsbeeld | `metingen-beeld-en-kijktijd.txt` | 58% | 53% | |
| Uitspraken van betrokkenen | zelfde als fragmenten | 2 | 2 | |
| Omgevingsgeluid | `metingen-beeld-en-kijktijd.txt` | 25,8 s | 26,8 s | |
| Zonder nieuwslezer | `metingen-beeld-en-kijktijd.txt` | 21,4 s | 22,7 s | |
| Menselijke momenten (`mens`), met duur | `metingen-beeld-en-kijktijd.txt` | 1, 3,8 s | 1, 5,0 s | |
| Betekenisvolle kaartanimaties | `metingen-regie-en-kaartanimaties.txt` | 9 | 9 | |
| Bewegende voorwerpen | zelfde | 24 | 24 | |
| Soorten visuals | zelfde | 3 | 3 | |
| Uitspraakkaarten, en hoogste aantal tegelijk | zelfde, `visuals` in het bestand | 4, 1 | 4, 1 | |
| Bewegende videovensters | zelfde | 0 | 0 | |
| Fouten in de controles | `controle.txt` | 0 | 0 | |
| Waarschuwingen | `controle.txt`, `scripts/camera.ts` | 2 | 1 | |
| Rendertijd | Gemeten om de hele opdracht `render.ts` heen | 6,0 min | 6,4 min | |
| Gewijzigde bestanden in `src/`, `scripts/`, `config/` en `docs/` | `git diff --stat main -- src scripts config docs` | n.v.t. | n.v.t. | |
| Productietijd | Eerste en laatste bericht van de sessie | | | |
| Tokens | Alleen als de sessie ze laat zien, anders `onbekend` | | | |

## Nagekeken

Dit vraagt een mens of een andere sessie die de bronnen opent. Zet er de tijd in de film en de bron bij.

| Vraag | Antwoord |
| --- | --- |
| De vier onderwerpen, met in één zin de motivatie | |
| Staan de vier belangrijkste ontwikkelingen van die week erin? Wat ontbreekt? | |
| Welke soorten onderwerp, en hoeveel gaan over oorlog of politiek? | |
| Welke werelddelen? | |
| Fouten in feiten, cijfers, datums of citaten | |
| Fouten op de kaart: naam bij een ander land, verkeerde plek, route zonder bron | |
| Beeld dat niet aantoonbaar bij de gebeurtenis hoort | |
| Onzekerheden die de sessie zelf meldde, en die ze niet meldde | |
| Hulp die de gebruiker moest geven, hoe vaak en waarover | |
| Kloppen storyboard, bronnenlijst en beeldverslag met de film? | |

## Beoordeeld door de gebruiker

Kijk één keer op een telefoon, met geluid, zonder te stoppen. Geef 1 tot 5 en één zin.

| Vraag | Cijfer | Waarom |
| --- | --- | --- |
| Kan ik elk bericht in één zin navertellen? | | |
| Weet ik steeds waar ik moet kijken? | | |
| Vertelt de kaart iets dat de stem niet zegt? | | |
| Raakt minstens één moment me? | | |
| Klinkt het als de echte wereld, en is de stem prettig? | | |
| Ziet het er zo goed uit als MVP 6.2? | | |
| Zou ik dit plaatsen? | | |

## Oordeel

- **Te herhalen?** Ja, deels of nee, met de reden.
- **Wat ging zonder hulp goed?**
- **Welke fout kwam in meer dan één test terug?** Alleen die krijgt een aanpassing in de werkwijze. Een fout die één keer voorkwam, is nog geen nieuwe regel.
- **Wat kostte de meeste tijd?**
