# Het vaste format van The World This Week

De identiteit en de vaste keuzes van de internationale weekaflevering, goedgekeurd door de gebruiker op 30 december 2026. Dit geldt vanzelf bij elke vraag om een internationale weekaflevering of om wereldnieuws. De gebruiker hoeft alleen te zeggen: **Maak een nieuwe internationale weekaflevering.** Vraag dan niet naar stijl, duur, aantal of naam.

De getallen staan in `config/format.json`. De stem, het schema, het overzicht, de render en de controle lezen dat bestand, en een test houdt de tabel hieronder gelijk.

## In het kort

| | |
| --- | --- |
| Serienaam | The World This Week, in beeld op twee regels met een rode punt |
| Belofte | Wie zeven dagen geen nieuws zag, weet daarna wat er in de wereld gebeurde en waarom het ertoe doet |
| Doelgroep | 14 tot en met 20 jaar, op TikTok, Instagram Reels en YouTube Shorts |
| Berichten | 4 |
| Duur | 80 tot 90 seconden, met 85 als doel |
| Per bericht | 16 tot 22 seconden, naar wat het verhaal vraagt |
| Serietitel | 1.5 tot 2 seconden |
| Eerste nieuwszin | Tussen 2.5 en 3.3 seconden |
| Overgang | 1.5 tot 2 seconden, langer bij een verdere vlucht |
| Outro | 3.5 tot 4.5 seconden |
| Beeld | Verticaal 9:16, 1080 bij 1920, 30 beelden per seconde |
| Stijl | NOS, de enige actieve stijl |
| Taal | Engels in stem en beeld, met de vaste stem en de dynamische ondertitel |

**De duur is een richtlijn en het verhaal gaat voor.** Alleen meer dan 90 seconden stopt de render. De rest geeft een regel met LET OP. Is een afwijking bewust, schrijf dan in de redactie waarom. Past het niet, schrap dan eerst tekst en informatie. Versnel nooit de stem.

## De opbouw

1. **Intro.** De rode strook met de periode, de serienaam in grote zwarte letters en daaronder de draaiende wereldbol. De stem zegt "The world this week." Dan duikt de camera naar het eerste bericht en schuift de aarde voor de titel. De bol is dus zelf de overgang.
2. **Vier berichten.** Het belangrijkste nieuws opent. Daarna telt afwisseling en begrijpelijkheid.
3. **Drie overgangen.** De laatste zin is af en het beeld blijft een halve seconde staan. Dan doven de namen en beelden, zoomt de camera uit naar de hele bol en vliegt hij naar de nieuwe plek. Een balk toont het hoeveelste bericht het is, met de plek in rood en een korte kop. De stem begint als de camera er is.
4. **Outro.** De bol en de serienaam komen terug. De stem zegt "That's the world this week. Follow for the next one." Op Follow komt de volgknop.

De regel "Sources in the description" staat er alleen als de bronnenlijst bij het plaatsen echt in de beschrijving komt. Komt die er niet, haal dan `regel` uit `outro`.

Hoe intro, overgang en outro in het bestand staan, staat in `docs/verhaal.md` onder Begin, wissel en eind.

## De vertelling

Vraag je bij elk bericht dit af. Niet elke vraag hoeft een zin te krijgen.

- Wat is er gebeurd, en waar?
- Wie zijn erbij betrokken?
- Wat is er deze week nieuw?
- Wat zijn de gevolgen?
- Waarom doet het ertoe voor de kijker?

Eén bericht heeft één hoofdgedachte en hooguit twee sprekers. Een zin die de kaart al vertelt, vervalt. Een zwaar beeld of een belangrijke uitspraak krijgt daarna een stilte.

Drie berichten uit de eerste weken noemt de gebruiker als voorbeeld. Kies de vorm bij het onderwerp en herhaal ze niet als vast recept.

| Voorbeeld | Wat er sterk aan is | Past bij |
| --- | --- | --- |
| Oekraïne: "This man was a prisoner of war. Now, he's home." | Eerst één mens, dan een stilte, dan de grote ontwikkeling | Nieuws met grote aantallen, zoals een ruil, een vlucht of een akkoord |
| Jemen: "If ships go around Africa, your stuff can cost more." | Legt uit wie het zijn en eindigt bij de kijker zelf | Een ver conflict met gevolgen voor handel, prijzen of reizen |
| Paraguay: "This was November. And this is one month later." | Satellietbeeld, echte beelden, een cijfer en de kaart vertellen elk iets anders | Een ramp of verandering die je van boven kunt zien |

## Wat we altijd zien

- De wereldkaart of de wereldbol vult het hele scherm, van boven tot onder. Alles staat er los boven. Er is geen vast vlak onderin.
- Echt bewegend nieuwsbeeld is het belangrijkste beeld in 55 tot 70 procent van de nieuwstijd. De streefwaarden staan in `docs/video-first.md`.
- Eén ding tegelijk vraagt de aandacht. Overzicht en detail, kaart en echt beeld wisselen elkaar af.
- Lichte achtergrond, zwarte letters, rood als accent. Geen NOS-logo, naam of tune in beeld of geluid.
- De kaart speelt het nieuws na op de echte plek. Kaart, visual, effect en compositie kiest Claude per zin, met de reden erbij.

## De eerste seconden

Beoordeel de opening als een kijker die doorveegt. Staat er binnen één seconde iets wat je wilt zien, en weet je na drie seconden waar het over gaat?

| Opening | Wat je ziet | Stand |
| --- | --- | --- |
| Gewoon | Serietitel met de bol, dan de vlucht. Eerste nieuwsbeeld na ongeveer 3 seconden | De standaard |
| Direct | Nieuwsbeeld met eigen geluid vanaf het eerste frame, serienaam bovenin, de bol vliegt eronderdoor naar de plek. De stem begint na ongeveer een seconde | Proef van tien seconden. **De gebruiker moet nog kiezen** |

De directe opening zet je aan met `"direct": 0.95` in `intro`. Dat is de stilte vóór de stem. De eerste visual krijgt dan `"bij": "begin"`. Hij werkt alleen als het eerste bericht een clip heeft die ook zonder uitleg spanning heeft. Verander de standaard pas als de gebruiker dat zegt.

## Een nieuwe aflevering beginnen

```bash
node scripts/nieuw.ts
```

Dat maakt `afleveringen/<datum>-wereldweek.json` met de serienaam, de periode, de intro, de outro, de slotzinnen en vier lege berichten. Volg daarna de skill `nieuwe-aflevering`. De keuze van het nieuws staat in `docs/editorial.md`.

Laat `camera` leeg. `node scripts/camera.ts <naam>` kiest de standen uit de inhoud en de ruimte die de visuals laten, zie `docs/camera.md`. De intro, de overgang en de outro houden hun vaste beweging uit `config/format.json`.

Laat `wissel.rust` en `wissel.vlucht` leeg. `scripts/formaat.py` kiest de rust van het format en rekent de vlucht uit de afstand die de camera aflegt. Vul ze alleen in als een omschakeling meer tijd vraagt.

## Wat je oplevert

1. De film in volle resolutie, met stem en ondertitel.
2. Een kleine preview met geluid.
3. Een overzichtsbeeld met tijdcodes, waarin ook elke overgang staat.
4. De tabel met de montage op de klok en de richtlijnen, uit `scripts/overzicht.ts`.
5. De bronnenlijst en het beeldverslag, met wat nog toestemming vraagt.
6. De ranglijst van het nieuws.
7. De verdeling van video, foto, kaart en grafiek uit `scripts/beeldverdeling.ts`, met de lijst van gebruikte fragmenten.
   Noem daarbij het originele geluid en de uitspraken, met tijdcode en duur.
8. Een eerlijk oordeel, met wat is bekeken en wat alleen gemeten.

Zolang beeld niet is vrijgegeven, is het een conceptversie. Claude publiceert niets.

## Het format veranderen

- **De naam of een getal.** Zet in `config/format.json` een nieuwe versie onderaan de lijst en verander daar wat nodig is. Nieuwe afleveringen gebruiken vanzelf de laatste versie. Pas ook de tabel hierboven aan.
- **Nooit een gebruikte versie wijzigen.** Een aflevering noemt in `formaat` met welke versie ze is gemaakt. Zo houdt een oude film haar naam en duur.
- **Eén editie anders.** Vraagt de gebruiker om een ander aantal of een andere lengte, zet dat dan in `selectie.berichten` of `selectie.duur`.
- **Een eigen onderwerp, land of thema** gaat altijd voor. Laat `bereik` dan weg, zoals in `docs/editorial.md` staat.

De naam van het kanaal is iets anders dan de serienaam. Die is nog niet gekozen, komt in `config/merk.json` en staat dan achter Follow.

De eerste twee weekafleveringen, `2026-12-30-wereldweek` en `-v2`, heetten The World in 60 Seconds. Ze hebben geen `formaat` en blijven zoals ze zijn.
