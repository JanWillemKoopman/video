# Het basisformat vastgelegd, 30 december 2026

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

De gebruiker keurde de montageproef goed en vroeg om het format vast te leggen vóór fase 2C. Dit verslag zegt wat er is veranderd en hoe het is getest. De regels zelf staan in `docs/format.md`. De film is `2026-12-30-wereldweek-v3`.

## De film naast de vorige montage

| Deel | v2 | v3 | Richtlijn |
| --- | --- | --- | --- |
| Hele film | 89,2 s | 88,3 s | 80 tot 90 |
| Serietitel | 2,0 s | 1,7 s | 1,5 tot 2 |
| Eerste nieuwszin | na 3,9 s | na 3,1 s | 2,5 tot 3,3 |
| Cuba | 13,7 s | 16,0 s | 16 tot 22 |
| Paraguay | 19,1 s | 18,7 s | 16 tot 22 |
| Oekraïne | 18,2 s | 18,5 s | 16 tot 22 |
| Jemen | 22,7 s | 22,1 s | 16 tot 22, bewust iets langer |
| Overgangen | 2,0, 2,2 en 2,0 s | 1,8, 2,0 en 1,6 s | 1,5 tot 2 |
| Outro | 5,3 s | 4,5 s | 3,5 tot 4,5 |

Het doel is 85 seconden en deze film zit daar 3 seconden boven. Verder inkorten zou uitleg over Jemen kosten.

## Wat er blijvend is veranderd

| Onderdeel | Eerst | Nu |
| --- | --- | --- |
| Naam en getallen | Los in code, tekst en elk bestand | `config/format.json`, met versies. Een oude film houdt haar eigen naam |
| Nieuwe aflevering | Een oud bestand overnemen | `scripts/nieuw.ts` zet alles klaar, ook de periode en de slotzinnen |
| Vlucht tussen berichten | Per aflevering met de hand | `scripts/formaat.py` rekent hem uit de afstand op de aardbol |
| Aankomst van de camera | Kon te laat of te vroeg zijn | De camera komt aan als de stem begint, in `src/kaart/camera.ts` |
| Kop bij de overgang | Kon kort in beeld staan | Minstens twee seconden |
| Controle | Alleen de hele duur | `src/format.ts` meet elf onderdelen. Een verkeerde naam of slotzin stopt, een afwijkende duur geeft LET OP |
| Filmcontrole | Eigen aantal berichten in `scripts/controle.py` | Leest het format. Deze fout kwam pas bij de echte film boven en heeft nu een test |
| Bronregel in de outro | Altijd | Alleen als de bronnen echt in de beschrijving komen |
| Redactie | Geen regel voor absolute woorden | Regels voor records, samenhang, delen van een geheel en eigen metingen in `docs/editorial.md` |
| Documentatie | Verspreid | `docs/format.md`. Een test houdt haar gelijk met de configuratie |

## Uitspraak

Claude kan niet luisteren. Er is wel gemeten met spraakherkenning, op vier tot acht opnamen per variant. De maat is hoe vaak de herkenner het juiste woord hoort.

| Woord | Eerst | Nu | Aangepast |
| --- | --- | --- | --- |
| Cuba | 4 van 8 | 8 van 8 | Ja |
| Havana | 2 van 4 | 4 van 4 | Ja |
| drones | 6 van 8 | 8 van 8 | Ja |
| shipyard | 3 van 4 | 4 van 4 | Ja |
| Houthis | 6 van 8 | 7 van 8 | Ja |
| El Niño, Paraguay | 4 van 4 | 4 van 4 | Nee, was al goed |
| Sanaa | 0 van 4 | 0 van 4 | Ja, naar het woordenboek, met de klemtoon achteraan |
| Mocha | 0 van 4 | 0 van 4 | Nee |

In de volledige stem worden alle woorden goed herkend, behalve Sanaa en Mocha. Bij die twee is niet te zeggen of de stem of de herkenner het mis heeft. Laat iemand daar gericht naar luisteren, op 1:08 en 1:10.

## Gezien en opgelost

| Gezien | Oplossing |
| --- | --- |
| De bol sneed door de serietitel | De bol staat lager in intro en outro, vastgelegd in het format |
| Een lichte rand onder het satellietbeeld | Camera iets krapper. De kaartcontrole hield een te krappe stand tegen |
| De ondertitel brak na "prisoners, part" | Twee zinnen van gemaakt |
| 9,33 meter rustte op een bron uit de tweede hand | Oorspronkelijke melding gevonden, bronregel in beeld aangepast |

## Getest

- 108 tests, `tsc`, `controle.py`, `beweging.py` en de geluidsmeting slagen op de laatste render.
- De hele film is per halve seconde bekeken. De overgangen zijn per tiende seconde bekeken in de render daarvoor. Daarna zijn alleen de zin over de ruil, een camerastand en een bronregel veranderd.
- `2026-12-30-wereldweek-v2` houdt haar oude naam en `2026-12-29-dag` haar oude stijl. Bekeken in stilstaande beelden.
- `scripts/nieuw.ts` is gedraaid voor een week over de jaarwisseling. De langste datumstrook past in beeld.
- Een volledige nieuwe aflevering vanaf nul is met dit format nog niet gemaakt.

## Oordeel

- **Beter.** Het nieuws begint 0,8 seconde eerder. Cuba is te volgen, omdat plek, beeld en verwijt na elkaar komen. De outro is compacter.
- **Zwakste punt.** Cuba mist de stem van buiten nu de zin over de VN weg is. Ook zegt de film niet wat er vóór deze week speelde.
- **Drukste punt.** Oekraïne rond 0:54, met raketten, twee plaatsen en labels tegelijk.
- **Niet beoordeeld.** Hoe de stem en de stiltes klinken. Het geluid is alleen gemeten.

## Klaar voor fase 2C

Ja, technisch en inhoudelijk. Het format ligt vast, dus fase 2C kan zich beperken tot wat er binnen een bericht gebeurt. Het advies is te beginnen met de camera die zelf een uitsnede voorstelt. Daar zit nog het meeste handwerk, en ook in deze ronde ging de enige beeldfout daarover. Eén zwakte ligt buiten 2C. De stem bepaalt sterk hoe professioneel de film aanvoelt en is nog niet door iemand beoordeeld. Een korte luisterronde kan dus naast 2C lopen en geeft richting aan fase 4A.
