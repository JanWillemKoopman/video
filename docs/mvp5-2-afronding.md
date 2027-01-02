# MVP 5.2, de redactionele afronding

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

Gemaakt op 1 januari 2027, als laatste verfijning van MVP 5. De aflevering is `2026-12-17-wereldweek-mvp5-2`, over 11 tot en met 17 december 2026. De beelden en de regie zijn die van MVP 5.1, met een gesproken tekst die ook zonder beeld te volgen is en zonder harde grens op de lengte. De zinnen die veranderden en de reden staan in `redactie/2026-12-17-wereldweek-mvp5-2.md`.

## Blijvend vastgelegd

| Keuze | Waar |
| --- | --- |
| Versie 5 van het format, met dezelfde opening, vensters en overgangen als versie 4 | `config/format.json` |
| Ideaal 85 tot 90 seconden, gewoon 80 tot 95, tot 100 met een reden, daarboven een waarschuwing. Niets daarvan stopt een render | `duur` in `config/format.json`, `keurDuur` in `src/format.ts` en `keur_duur` in `scripts/formaat.py` |
| Een bericht duurt 15 tot 27 seconden, naar wat het nieuws vraagt | `bericht` in `config/format.json` |
| De reden voor extra tijd | `selectie.duurReden` in het afleveringsbestand |
| De stem noemt zelf het land en de partijen | Te volgen zonder beeld in `docs/editorial.md` |
| De toetsen Alleen luisteren en Alleen kijken | Twee toetsen in `docs/editorial.md`, stap 5 en 8 van de skill, en een melding bij de render als ze ontbreken |
| De kale gesproken tekst, met een zoektocht naar zinnen zonder land of met `here` en `this is` | `scripts/gesproken.ts` |
| Het percentage video keurt nooit een film af | `docs/video-first.md` |
| Namen op de kaart wijken ook voor het label boven een venster | `src/themas/nos/labels.ts`, vanaf versie 5 |

Versie 1 tot en met 4 houden hun grens van 90 seconden. De eerdere films veranderen dus niet.

**Tegenstrijdige regels die weg zijn.** `docs/editorial.md` en `docs/format.md` zeiden dat een zin vervalt als de kaart hem al vertelt. Dat geldt nu alleen nog voor bijzaken. De grens van twee landen per bericht is ook weg, want een oorlog heeft er soms drie.

## Meting

| | MVP 5.1 | MVP 5.2 |
| --- | --- | --- |
| Hele film | 89.5 s | 99.9 s |
| Eerste nieuwszin | 1.4 s | 1.4 s |
| Eerste nieuwsclip | 3.0 s | 3.0 s |
| Echte video in de nieuwstijd | 54% | 55% |
| Fragmenten | 17 | 17 |
| Gemiddelde breedte liggende video | 77% | 76% |
| Smalste liggende video | 72% | 72% |
| Scherm bedekt als er video staat | 19% | 19% |
| Bewegende formaatwisselingen | 0 | 0 |
| Bewegende positiewijzigingen | 0 | 0 |
| Sneden binnen hetzelfde venster | 8 | 8 |
| Kaartanimaties | 8 | 8 |
| Soorten visuals | 6, video, tijdlijn, duo, artikel, aandeel, groei | 6, video, tijdlijn, duo, artikel, aandeel, groei |
| Origineel geluid | 7.4 s | 7.4 s |
| Originele uitspraken | 2 | 2 |

## De twee toetsen

De uitkomst per bericht staat in `redactie/2026-12-17-wereldweek-mvp5-2.md`. Alle vier de berichten zijn in de kern te volgen met alleen de gesproken tekst en met alleen het beeld en de ondertitel. De G20 blijft in allebei het lastigst, want het gaat over een afwezige en een verklaring.

Alleen luisteren is beoordeeld op de uitgeschreven tekst, door drie lezers die de film niet kenden, elk op een volgende versie. De laatste twee verbeterde zinnen zijn daarna niet opnieuw voorgelegd. Echt luisteren kon niet. Alleen kijken is beoordeeld op losse beelden en beeldreeksen.

## Wat journalistiek open blijft

- **Radio-oproep van de Mulberry.** De inhoud past bij de melding van drie vermisten. De opname zelf is niet bevestigd. De stem zegt `reportedly` en in beeld staat `Not independently verified`.
- **Plek van de Mooni.** Riviera zegt Fujairah, Reuters zei Basra. De film noemt geen plek.
- **Wanneer Poetin de verbinding verbrak.** Merz en het Kremlin spreken elkaar tegen. Dat hij Von der Leyen niet hoorde, zeggen ze allebei.
- **Zeemijnen.** De claim van Iran gaat over twee schepen. Amerika spreekt hem tegen en dat zit niet in de film.
- **Dodental in Servië.** De film noemt zeker 14, de stand van 17 december. Later liep het op.
- **Datum van de film.** `Now` en `one day later` kloppen alleen voor deze week.

## Controle

- Alle 173 tests zijn goed. Vijf daarvan zijn nieuw, in `tests/duur.test.ts`. Ze leggen vast dat 89 en 93 seconden gewoon mogen, 97 seconden met een reden ook, en dat er boven 100 seconden een waarschuwing komt zonder dat de render stopt.
- `controle.py`, `schermcontrole.py` en `beweging.py` geven geen fouten op de definitieve film.
- Eerdere volledige renders hadden wel fouten. Op het satellietbeeld, de vaarweg en bij Poetin bewoog te lang alleen de ondertitel, en twee clips stonden te hard onder een kort woord. Dat is in de aflevering opgelost. De grenzen van de controles zijn niet veranderd.
- MVP 4 is op acht en MVP 5 op tien momenten opnieuw gerenderd. MVP 5.1 is op tien momenten met de code van toen en de code van nu gerenderd. Alle beelden zijn pixel voor pixel gelijk. Eén beeld van MVP 5 week eerst af op een rand van vier pixels breed, terwijl er andere zware taken liepen. In herhaalde renders was het gelijk.
- Een publicatieversie wordt geweigerd zolang er toestemming ontbreekt.
- `scripts/nieuw.ts` is in een lege map geprobeerd met 31 december. Die week krijgt versie 5, opening `titel` en de stem Fenrir.

## Oordeel

De visuele vorm, de stem en de redactionele regels staan nu vast en een nieuwe aflevering krijgt ze vanzelf. Wat niet bewezen is, is of een nieuwe sessie met een nieuwe week dezelfde kwaliteit haalt. Deze film had drie eerdere versies als voorbeeld.

De lengte is het zwakke punt. De film zit met 99,9 seconden vlak onder de grens waarop de waarschuwing komt. Schrijf een volgende aflevering meteen met de landen en partijen erin en kies per bericht minder bijzaken, dan past het beter.
