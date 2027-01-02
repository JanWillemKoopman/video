# Praktijktest 2 van MVP 4

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

The World This Week over 11 tot en met 17 december 2026, gemaakt op 31 december 2026 in een nieuwe sessie met alleen de opdracht en deze repository. De film heet `2026-12-17-wereldweek`. De inhoudelijke keuzes staan in `redactie/2026-12-17-wereldweek.md`.

## Resultaat

Een conceptversie van 88,3 seconden met vier berichten, 21 nieuwsclips en twee uitspraken van betrokkenen. Alle geautomatiseerde controles zijn goed. De nieuwskeuze is vastgelegd vóór het zoeken naar beeld.

Oordeel van Claude: **een goede conceptversie die een mens nog moet beluisteren.** Of hij goed genoeg is, beslist de gebruiker.

## Productietijd

Gemeten met tijdstempels in de container en het logboek van de sessie. Totaal **57 minuten**, van 15:02:58 tot 16:00:02 UTC. Het schrijven van dit verslag en het vastleggen in git vallen daarbuiten.

Verwerking is de tijd waarin een opdracht liep, zoals downloaden, renderen of meten. Wachten op de render zit daarin. Actief is de rest, het lezen, kiezen en schrijven door Claude.

| Onderdeel | Totaal | Verwerking | Actief | Opmerking |
| --- | --- | --- | --- | --- |
| 1. Opstarten en inlezen | 0:23 | 0:09 | 0:14 | |
| 2. Nieuwsonderzoek en selectie | 3:27 | 1:08 | 2:19 | |
| 3. Feitencontrole | 1:11 | 0:19 | 0:52 | Ging tijdens het schrijven door, dat deel is niet apart gemeten |
| 4. Video zoeken en beoordelen | 2:44 | 0:32 | 2:12 | Liep deels gelijk met 5 |
| 5. Downloaden en knippen | 11:45 | 8:18 | 3:27 | Hierin zit ook een deel van 4 en 6 |
| 6 en 7. Script, visuals en effecten | 2:41 | 0:45 | 1:56 | In één stap gedaan, dus niet te splitsen |
| 8. Stem en geluid | 4:08 | 3:21 | 0:47 | Drie rondes tot de film kort genoeg was |
| 9. Montage en camera | 12:37 | 11:36 | 1:01 | Vooral het renderen van stilstaande beelden |
| 10. Renderen | 10:45 | 10:01 | 0:44 | Twee volledige renders van ruim vijf minuten en één die meteen stopte |
| 11. Controles en correcties | 7:23 | 5:38 | 1:45 | |
| 12. Totaal | 57:04 | 41:47 | 15:17 | |

Tijdens de eerste volledige render liepen de tests, de typecontrole en de documentatie door. Die staan daarom onder 10. De verdeling is op de seconde gemeten, maar de grens tussen onderdelen is een keuze van Claude.

## Tokens

Uit het logboek van de sessie, tot 16:00 UTC. Het logboek is niet naast een factuur gelegd.

| Onderdeel | Geschreven door Claude | Nieuw ingelezen |
| --- | --- | --- |
| 1. Opstarten | 1.700 | 131.500 |
| 2. Nieuwsonderzoek | 19.600 | 139.500 |
| 3. Feitencontrole | 5.900 | 39.300 |
| 4. Video zoeken | 8.200 | 120.500 |
| 5. Downloaden en knippen | 31.900 | 316.800 |
| 6 en 7. Script en visuals | 15.600 | 28.300 |
| 8. Stem | 3.800 | 5.700 |
| 9. Montage en camera | 11.100 | 47.200 |
| 10. Renderen | 5.500 | 26.600 |
| 11. Controles | 10.100 | 21.300 |
| Totaal, met een klein deel van dit verslag | 115.500 | 889.300 |

Daarnaast is 17,7 miljoen keer een token opnieuw gelezen uit het tijdelijke geheugen, omdat elke stap het hele gesprek meeneemt.

## De acht vragen

**1. Kon je deze aflevering volledig zelfstandig produceren?** Ja. Er is geen vraag aan de gebruiker gesteld. Alleen luisteren en toestemming regelen kan Claude niet.

**2. Welke onderdelen kostten de meeste tijd?** Montage met 12:37, downloaden en knippen met 11:45 en renderen met 10:45. Samen zijn ze goed voor 62 procent van de tijd.

**3. Welke onderdelen kostten de meeste tokens?** Downloaden en knippen, daarna het nieuwsonderzoek. Vooral contactbladen van clips en lange artikelen tellen zwaar.

**4. Welke stappen moesten handmatig worden gecorrigeerd?**

- De tekst is twee keer ingekort. De eerste stem duurde 96 seconden en de grens is 90.
- De clip met de radio-oproep is opnieuw geknipt zodat de uitspraak gelijk loopt met de ondertitel.
- De ritmecontrole vond vier stille stukken en hield de eerste render tegen.
- De schermcontrole vond na de eerste volledige render een label dat zes seconden over een venster liep. Daarvoor was een tweede render van vijf minuten nodig.
- De vuurbal kreeg een andere vorm, omdat de kop over het beeld liep.
- Twee links naar The Guardian in de longlist waren fout en zijn hersteld.

**5. Welke bestaande functionaliteiten werkten onvoldoende?** Zie Structurele beperkingen.

**6. Welke informatie ontbrak in de repository?**

- Hoe je bij grote nieuwssites aan het clipbestand komt. Dat is per site uitgezocht.
- Dat `voorna` niet past in de compositie `groot`. Dat staat nu in `docs/effects.md`.
- Wat je doet als een uitspraak langer duurt dan de grens van vijf seconden uit `docs/video-first.md`. Hier hielp een langzame beweging naar de spreker met `naar`.
- Een vaste manier om productietijd en tokens te meten.
- Het verslag van praktijktest 1. Op main staat er geen, dus vergelijken kon niet.

**7. Welke drie verbeteringen versnellen toekomstige producties het meest?**

1. Laat ritme en overlap van labels al controleren bij `scripts/overzicht.ts`. Dat had hier een afgebroken en een volledige render gescheeld.
2. Een opdracht die van een nieuwspagina meteen het clipbestand, de datum en een contactblad geeft, voor de sites die vaak terugkomen.
3. Laat de tijd van een uitspraak in een clip vanzelf uitrekenen uit de knip en de woordtijden.

**8. Wat is je eerlijke oordeel over de aflevering?** De opening, de vuurbal, het beeld van voor en na en de radio-oproep zijn sterk en vertellen het nieuws zelf. De G20 is het zwakste bericht, met veel zaal en weinig gebeurtenis. De film leunt met twaalf van de 21 clips op Euronews. De radio-oproep is niet onafhankelijk bevestigd. Dat staat in beeld, maar een strengere redactie kan hem schrappen.

## Structurele beperkingen

Niet opgelost, want deze test bouwt niets nieuws.

| Beperking | Gevolg |
| --- | --- |
| `voorna` dekt het merk CONCEPT af | Rond 57 seconden staat het beeld After ongeveer een seconde zonder merk |
| `voorna` in compositie `groot` | Het label valt buiten de veilige rand en de render stopt |
| `controle.py` slaat het tweede beeld van `voorna` over | Hij noemt 22 beelden die op toestemming wachten, terwijl er 23 in de film zitten. Het beeldverslag noemt ze wel allemaal |
| Ritme en schermcontrole komen laat | Fouten blijken pas bij of na een volledige render |
| De vaste outro duurt 5,0 seconden | De richtlijn is 3 tot 4,5, dus de melding komt bij deze slotzinnen terug |
| YouTube vraagt om een botcontrole | Niet omzeild. Clips kwamen van Euronews, Al Jazeera, C-SPAN, MSN en X |
| `beeld.py artikel` leest MSN niet en vindt bij Al Jazeera geen datum | Met de hand opgezocht |
| Claude kan niet luisteren | Klank van stem en clips is alleen gemeten |
| Een eerdere week heeft later nieuws | Het dodental in Servië steeg na 17 december van 14 naar 20. De film noemt 14 |
