# Het vaste format van The World This Week

De identiteit en de vaste keuzes van de weekaflevering, goedgekeurd door de gebruiker. De gebruiker hoeft alleen te zeggen: **Maak een nieuwe aflevering van The World This Week.** Vraag dan niet naar stijl, duur, aantal of naam. Waar elke keuze precies staat, toont `docs/productieformat-the-world-this-week.md`.

De getallen staan in `config/format.json`. De stem, het schema, het overzicht, de render en de controle lezen dat bestand, en een test houdt de tabel hieronder gelijk.

## In het kort

| | |
| --- | --- |
| Serienaam | The World This Week, in beeld op twee regels met een rode punt |
| Belofte | Wie zeven dagen geen nieuws zag, weet daarna wat er in de wereld gebeurde en waarom het ertoe doet |
| Doelgroep | 14 tot en met 20 jaar, op TikTok, Instagram Reels en YouTube Shorts |
| Berichten | 4 |
| Duur | 80 tot 95 seconden, het liefst 88 tot 90 |
| Per bericht | 18 tot 23 seconden is ideaal, 15 tot 26 is gewoon |
| Opening | De wereldbol met de serietitel. Geen venster in de eerste 2 seconden |
| Overgang | 1.2 tot 2.1 seconden, naar de soort en de afstand |
| Outro | 3 tot 5 seconden |
| Geluid | ORBIT in intro en outro, verder geen muziek. Zie `docs/audio-branding.md` |
| Beeld | Verticaal 9:16, 1080 bij 1920, 30 beelden per seconde |
| Stijl | NOS, de enige actieve stijl |
| Taal | Engels in stem en beeld, met de dynamische ondertitel |
| Stem | Kokoro Fenrir, een man. Alleen op verzoek Kokoro Heart, een vrouw. Zie De stem in `docs/regie.md` |
| Kaart | 2 tot 3 betekenisvolle animaties per bericht, 8 tot 12 per film, liefst met per bericht één moment dat het nieuws naspeelt. Een richtlijn, zie `docs/visual-direction.md` |
| Uitspraken | Bij voorkeur 1 tot 3 betrokkenen aan het woord, als er goed materiaal is |

## Duur

**De lengte stopt nooit een render.** Dat geldt vanaf versie 5 van het format. Het zijn redactionele richtlijnen. De strakkere getallen hieronder gelden vanaf versie 7, vastgelegd door de gebruiker op 1 januari 2027 omdat de films steeds langer werden. Dit blijft een kort overzicht. Een achtergrondverhaal hoort in een explainer, een eigen format.

### De hele aflevering

Alles telt mee, ook intro, outro, vluchten, uitspraken, stiltes en kaartanimaties.

| De film duurt | Wat je doet |
| --- | --- |
| 88 tot 90 seconden | De streefduur |
| 80 tot 90 seconden | Ideaal. Korter mag als het verhaal compleet is |
| 90 tot 95 seconden | Goed |
| 95 tot 100 seconden | Mag, met een inhoudelijke reden in `selectie.duurReden` |
| Meer dan 100 seconden | Alleen bij uitzondering. Er komt een WAARSCHUWING, ook als er een reden staat |
| Meer dan 105 seconden | Eerst opnieuw redigeren. Blijft de tijd nodig, schrijf dan in `duurReden` en in de redactie waarom |

Alleen de bovenste rij is een doel. De andere getallen zijn grenzen, geen ruimte die op moet.

### Per bericht

Een bericht loopt van het vertrek van de camera tot het volgende vertrek, dus met de vlucht erheen en de rust erna. De outro telt apart en duurt ongeveer 4,8 seconden. Vier berichten en de outro zijn samen precies de film.

| Het bericht duurt | Past bij |
| --- | --- |
| 15 tot 18 seconden | Eenvoudig nieuws |
| 18 tot 23 seconden | De ideale lengte |
| 23 tot 26 seconden | Een ingewikkeld onderwerp |
| 26 tot 30 seconden | Alleen als de inhoud het rechtvaardigt, met de reden in `budget.langer` |
| Meer dan 30 seconden | Verplicht heroverwegen. Schrap eerst en motiveer daarna in `budget.langer` |

**Reken met ongeveer 21 seconden gemiddeld.** Vier keer 23 is met de outro al 97 seconden. Krijgt één bericht 26 seconden, dan moet een ander er 17 halen. Zijn meer dan twee berichten langer dan 23 seconden, dan volgt een melding.

### Het tijdsbudget komt vóór het script

1. **Verdeel de tijd** zodra de vier berichten vaststaan. Kijk naar nieuwswaarde, ingewikkeldheid en de uitleg die nodig is. Zet per bericht `budget` met `seconden` en `waarom`.
2. **Draai `node scripts/tijdsbudget.ts <naam>`.** Dat telt het budget op en zegt hoeveel woorden er passen. De nieuwslezer haalt ongeveer 2,5 woord per seconde, pauzes meegeteld. Vlucht, rust en uitspraken zijn er al af.
3. **Trek zelf tijd af** voor een rustpunt en voor een kaartanimatie of grafiek die de kijker moet begrijpen.
4. **Schrijf binnen dat aantal** en draai het script opnieuw. Nu schat het de duur uit de tekst, met het gemeten tempo van de gekozen stem, de lengte van de uitspraken en ORBIT.
5. **Pas dan de stem.** `scripts/stem.ts` doet de controle zelf nog eens, vóór het inspreken en met de gemeten tijd vóór het vastleggen. Ontbreekt een budget of een verplichte reden, dan legt het niets vast. Met een reden mag elke lengte.

De schatting is geijkt op alle vastgelegde opnames. Bij de films van MVP 5 tot en met 5.3 zit ze 0,4 tot 2 seconden te hoog, daarvoor was dat 8 tot 9 seconden te laag. Een test houdt haar binnen 2,5 seconden. Het ijkpunt staat bij `spraak` in `config/stemmen.json`.

### Wat je schrapt en wat blijft

**Schrap eerst**, in deze volgorde, herhaling, overbodige introducties, omslachtige zinnen, bijzaken, dubbele achtergrond en alles wat het nieuws niet begrijpelijker maakt.

**Schrap nooit voor de tijd** een land of partij waar het om gaat, context die de kijker nodig heeft, een nuance, een belangrijke onzekerheid, noodzakelijk wederhoor of een bron. Versnel de stem en de camera niet, kap geen uitspraak af, kort geen leestijd in en houd rust bij een menselijk moment of een sterk beeld.

Afleveringen met versie 1 tot en met 4 houden hun harde grens van 90 seconden, en versie 5 en 6 hun eigen richtlijnen. Vraagt de gebruiker zelf om een lengte, dan staat die in `selectie.duur` en is dat wel een grens.

## De opbouw

1. **Opening.** ORBIT begint en de wereldbol draait al op het eerste frame, met de periode in een rode strook en de serienaam erboven. De camera vliegt naar het eerste bericht. Na 1,35 seconde begint de stem, meteen met nieuws. Het eerste venster komt op zijn vroegst na 3 seconden, als de plek te zien is.
2. **Vier berichten.** Het belangrijkste nieuws opent. Daarna telt afwisseling en begrijpelijkheid.
3. **Drie overgangen.** De laatste zin is af en het beeld blijft een halve seconde staan. Dan doven de namen en beelden, vliegt de camera naar de nieuwe plek. Hoe hij gaat kiest Claude bij de afstand en de toon, zie Overgangen in `docs/visual-direction.md`. Een balk toont het hoeveelste bericht het is, met de plek in rood en een korte kop. De stem begint als de camera er is.
4. **Outro.** De bol en de serienaam in grote letters komen terug. De stem zegt "That's the world this week. Follow for the next one." Op Follow komt de volgknop. ORBIT sluit af, met het hoofdaccent op Following.

De regel "Sources in the description" staat er alleen als de bronnenlijst bij het plaatsen echt in de beschrijving komt. Komt die er niet, haal dan `regel` uit `outro`.

Hoe intro, overgang en outro in het bestand staan, staat in `docs/verhaal.md` onder Begin, wissel en eind.

## De vertelling

Vraag je bij elk bericht dit af. Niet elke vraag hoeft een zin te krijgen.

- Wat is er gebeurd, en waar?
- Wie zijn erbij betrokken?
- Wat is er deze week nieuw?
- Wat zijn de gevolgen?
- Waarom doet het ertoe voor de kijker?

Meer antwoorden passen vaak in één zin. Een bericht is klaar als iemand zonder voorkennis het na één keer kijken of luisteren begrijpt.

Eén bericht heeft één hoofdgedachte en hooguit twee sprekers. De stem noemt altijd het land en de partijen, ook als de kaart ze laat zien, zie Te volgen zonder beeld in `docs/editorial.md`. Een bijzaak die de kaart al vertelt, vervalt. Een zwaar beeld of een belangrijke uitspraak krijgt daarna een stilte.

Drie berichten uit de eerste weken noemt de gebruiker als voorbeeld. Kies de vorm bij het onderwerp en herhaal ze niet als vast recept.

| Voorbeeld | Wat er sterk aan is | Past bij |
| --- | --- | --- |
| Oekraïne: "This man was a prisoner of war. Now, he's home." | Eerst één mens, dan een stilte, dan de grote ontwikkeling | Nieuws met grote aantallen, zoals een ruil, een vlucht of een akkoord |
| Jemen: "If ships go around Africa, your stuff can cost more." | Legt uit wie het zijn en eindigt bij de kijker zelf | Een ver conflict met gevolgen voor handel, prijzen of reizen |
| Paraguay: "This was November. And this is one month later." | Satellietbeeld, echte beelden, een cijfer en de kaart vertellen elk iets anders | Een ramp of verandering die je van boven kunt zien |

## Wat we altijd zien

- De wereldkaart of de wereldbol vult het hele scherm, van boven tot onder. Alles staat er los boven. Er is geen vast vlak onderin.
- Echt bewegend nieuwsbeeld is te zien in 55 tot 70 procent van de nieuwstijd, in een venster van ongeveer 72 procent van de breedte dat zo veel mogelijk op zijn plaats blijft. De streefwaarden staan in `docs/video-first.md`.
- Voorwerpen op de kaart zijn klein en fijn getekend, en wat iemand zegt staat op één witte uitspraakkaart tegelijk. Elke naam staat bij zijn eigen land.
- Eén ding tegelijk vraagt de aandacht. Overzicht en detail, kaart en echt beeld wisselen elkaar af.
- Lichte achtergrond, zwarte letters, rood als accent. Geen NOS-logo, naam of tune in beeld of geluid. De serie heeft haar eigen klank, ORBIT.
- De kaart speelt het nieuws na op de echte plek. Kaart, visual, effect en compositie kiest Claude per zin, met de reden erbij.

## De eerste seconden

De film opent met de wereldbol en de grote serietitel, en is na ruim een seconde bij het nieuws. De gebruiker koos deze opening op 1 januari 2027 definitief, uit drie varianten. De tijden en de regels staan in `docs/visual-direction.md` onder De opening.

Beoordeel de opening als een kijker die doorveegt. Weet je na drie seconden waar het is en wat er gebeurde?

**De vorm blijft, de eerste zin is elke week nieuw.** Kies hem bij het grootste bericht en schrijf in de redactie wat je koos en wat afviel.

| De eerste zin gaat over | Past als |
| --- | --- |
| Een gebeurtenis | Er is beeld van het moment zelf voor het eerste venster |
| Een menselijke reactie | Opluchting, schrik of verbazing die je zonder uitleg begrijpt |
| Een uitzonderlijk cijfer | Het getal is zelf het nieuws |
| Een verandering | Je ziet het verschil op de kaart in één blik |

- **Nooit twee weken dezelfde openingszin.** Lees de eerste zin van de vorige drie afleveringen terug. `This is the moment` en `In two days` zijn al gebruikt.
- De zin zegt iets wat klopt. Geen vraag die het nieuws verstopt en geen belofte die de film niet waarmaakt.
- `scripts/nieuw.ts` zet `"opening": "titel"` in `intro`. De eerste visual krijgt `"bij": "begin"` en komt vanzelf pas na de opening in beeld.

**De directe opening**, met een venster vanaf het eerste frame, hoort bij versie 2 van het format. Eerdere afleveringen houden hem. Gebruik hem niet voor een nieuwe aflevering.

**De klassieke opening** begint met de serietitel en de bol, en de stem zegt "The world this week." Hij hoort bij de eerdere afleveringen en blijft een alternatief als de gebruiker erom vraagt. Haal dan `opening` weg uit `intro`. De versies vanaf 3 laten dat niet toe, dus dat vraagt eerst een nieuwe versie.

| Klassieke opening | |
| --- | --- |
| Serietitel | 1.5 tot 2 seconden |
| Eerste nieuwszin | Tussen 2.5 en 3.3 seconden |

## Een nieuwe aflevering beginnen

```bash
node scripts/nieuw.ts
```

Dat maakt `afleveringen/<datum>-wereldweek.json` met de serienaam, de periode, de opening, de stem, de audio-identiteit, de outro, de slotzinnen en vier lege berichten, elk met een leeg tijdsbudget. Een eerdere week krijg je met de laatste dag erachter, zoals `node scripts/nieuw.ts 2026-12-24`. Vraagt de gebruiker om een vrouwenstem, zet er dan `--stem vrouw` bij. Volg daarna de skill `nieuwe-aflevering`. De keuze van het nieuws staat in `docs/editorial.md`.

Laat `camera` leeg. `node scripts/camera.ts <naam>` kiest de standen uit de inhoud en de ruimte die de visuals laten, zie `docs/camera.md`. De opening, de overgang en de outro houden hun vaste beweging uit `config/format.json`.

Laat `wissel.rust` en `wissel.vlucht` leeg. `scripts/formaat.py` kiest de rust van het format en rekent de vlucht uit de afstand die de camera aflegt. Vul ze alleen in als een omschakeling meer tijd vraagt.

## Wat je oplevert

`python scripts/oplevering.py <naam>` verzamelt alles hieronder en zet het in één zip.

1. De film in volle resolutie, met stem en ondertitel.
2. Een kleine preview met geluid.
3. Een overzichtsbeeld met tijdcodes, waarin ook elke overgang staat.
4. De tabel met de montage op de klok, de richtlijnen en het tijdsbudget per bericht, uit `scripts/overzicht.ts`.
5. De bronnenlijst en het beeldverslag, met wat nog toestemming vraagt.
6. De longlist, de ranglijst en de beoordeling van de samenstelling.
7. De verdeling van video, foto, kaart en grafiek uit `scripts/beeldverdeling.ts`, met de lijst van gebruikte fragmenten.
   Noem daarbij het originele geluid en de uitspraken, met tijdcode en duur.
8. De gesproken tekst uit `node scripts/gesproken.ts <naam>` en de uitkomst van de toetsen Alleen luisteren en Alleen kijken.
9. De metingen van ORBIT en de mix, uit `controle.py`.
10. Welke voorwerpen en kaartanimaties erin zitten, op welk niveau, uit `node scripts/regie.ts <naam> --momenten`.
11. Een eerlijk oordeel, met wat is bekeken en wat alleen gemeten.

**Plan, storyboard en film zijn drie dingen.** Het plan in `redactie/<naam>.md` mag tijdens de montage veranderen en heet daarom plan. Het storyboard, de bronnenlijst en het beeldverslag komen uit het afleveringsbestand waarmee de film is gemaakt. Ze gebruiken de kop die in beeld staat, en dezelfde tijd per bericht als het tijdsbudget: met de vlucht erheen, zonder de outro. Na een volledige render vergelijkt `scripts/render.ts` ze en meldt een verschil met DOCUMENT.

Zolang beeld niet is vrijgegeven, is het een conceptversie. Claude publiceert niets.

## Het format veranderen

| Versie | Nieuw |
| --- | --- |
| 10, de actieve | MVP 6.3. Namen landen op of bij hun eigen land, fijnere auto's en scheepswerf, compactere uitspraakkaarten |
| 9 | MVP 6.2. Klassen voor de maat van voorwerpen, dunne randen en zachte schaduwen, uitspraakkaarten, ondertitelgroepen |
| 8 | MVP 6.1. De drie niveaus van de kaart |
| 7 | De lengte als richtlijn met een tijdsbudget |
| 1 tot en met 6 | De eerdere films. Zie de bestanden zelf |

Maak alleen een nieuwe versie als het beeld of geluid van een bestaande aflevering anders zou veranderen. Documentatie en controles die alleen iets vragen, hebben er geen nodig.

- **De naam of een getal.** Zet in `config/format.json` een nieuwe versie onderaan de lijst en verander daar wat nodig is. Nieuwe afleveringen gebruiken vanzelf de laatste versie. Pas ook de tabel hierboven aan.
- **Nooit een gebruikte versie wijzigen.** Een aflevering noemt in `formaat` met welke versie ze is gemaakt. Zo houdt een oude film haar naam en duur.
- **Eén editie anders.** Vraagt de gebruiker om een ander aantal of een andere lengte, zet dat dan in `selectie.berichten` of `selectie.duur`.
- **Een eigen onderwerp, land of thema** gaat altijd voor. Laat `bereik` dan weg, zoals in `docs/editorial.md` staat.

De naam van het kanaal is iets anders dan de serienaam. Die is nog niet gekozen, komt in `config/merk.json` en staat dan achter Follow.

De eerste twee weekafleveringen, `2026-12-30-wereldweek` en `-v2`, heetten The World in 60 Seconds. Ze hebben geen `formaat` en blijven zoals ze zijn.
