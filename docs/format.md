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
| Duur | 80 tot 95 seconden, het liefst 80 tot 90 |
| Per bericht | 15 tot 27 seconden, naar wat het verhaal vraagt |
| Opening | De wereldbol met de serietitel. Geen venster in de eerste 2 seconden |
| Overgang | 1.2 tot 2.1 seconden, naar de soort en de afstand |
| Outro | 3 tot 5 seconden |
| Geluid | ORBIT in intro en outro, verder geen muziek. Zie `docs/audio-branding.md` |
| Beeld | Verticaal 9:16, 1080 bij 1920, 30 beelden per seconde |
| Stijl | NOS, de enige actieve stijl |
| Taal | Engels in stem en beeld, met de dynamische ondertitel |
| Stem | Kokoro Fenrir, een man. Alleen op verzoek Kokoro Heart, een vrouw. Zie De stem in `docs/regie.md` |
| Uitspraken | Bij voorkeur 1 tot 3 betrokkenen aan het woord, als er goed materiaal is |

## Duur

**De lengte stopt nooit een render.** Dat geldt vanaf versie 5 van het format. Begrijpelijk nieuws gaat voor een vaste lengte.

| De film duurt | Wat je doet |
| --- | --- |
| 80 tot 90 seconden | Ideaal |
| 90 tot 95 seconden | Prima |
| 95 tot 100 seconden | Mag als het nieuws dat vraagt. Zet de reden in `selectie.duurReden` |
| Meer dan 100 seconden | Er komt een WAARSCHUWING. Beoordeel de tekst opnieuw en zet in `duurReden` en in de redactie waarom de extra tijd nodig blijft |

- **Niet elk bericht hoeft even lang te duren.** Een eenvoudig bericht is in 15 seconden verteld, een ingewikkeld conflict vraagt er 24 tot 27. Verdeel naar nieuwswaarde, ingewikkeldheid, gevolgen, beeld en uitspraken.
- **Schrap eerst** herhaling, bijzaken en omslachtige zinnen.
- **Schrap nooit voor de tijd** een land of partij waar het om gaat, context die de kijker nodig heeft, een voorbehoud of een bron. Versnel de stem en de camera niet, kap geen uitspraak af, kort geen leestijd in en laat geen bericht abrupt ophouden.
- **Maak een film ook niet langer** omdat er tijd over is. De 100 seconden is geen doel. Twee films eindigden er vlak omheen, en dat hoort een uitzondering te zijn.

Afleveringen met versie 1 tot en met 4 houden hun harde grens van 90 seconden. Vraagt de gebruiker zelf om een lengte, dan staat die in `selectie.duur` en is dat wel een grens.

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

Dat maakt `afleveringen/<datum>-wereldweek.json` met de serienaam, de periode, de opening, de stem, de audio-identiteit, de outro, de slotzinnen en vier lege berichten. Een eerdere week krijg je met de laatste dag erachter, zoals `node scripts/nieuw.ts 2026-12-24`. Vraagt de gebruiker om een vrouwenstem, zet er dan `--stem vrouw` bij. Volg daarna de skill `nieuwe-aflevering`. De keuze van het nieuws staat in `docs/editorial.md`.

Laat `camera` leeg. `node scripts/camera.ts <naam>` kiest de standen uit de inhoud en de ruimte die de visuals laten, zie `docs/camera.md`. De opening, de overgang en de outro houden hun vaste beweging uit `config/format.json`.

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
8. De gesproken tekst uit `node scripts/gesproken.ts <naam>` en de uitkomst van de toetsen Alleen luisteren en Alleen kijken.
9. De metingen van ORBIT en de mix, uit `controle.py`.
10. Een eerlijk oordeel, met wat is bekeken en wat alleen gemeten.

Zolang beeld niet is vrijgegeven, is het een conceptversie. Claude publiceert niets.

## Het format veranderen

- **De naam of een getal.** Zet in `config/format.json` een nieuwe versie onderaan de lijst en verander daar wat nodig is. Nieuwe afleveringen gebruiken vanzelf de laatste versie. Pas ook de tabel hierboven aan.
- **Nooit een gebruikte versie wijzigen.** Een aflevering noemt in `formaat` met welke versie ze is gemaakt. Zo houdt een oude film haar naam en duur.
- **Eén editie anders.** Vraagt de gebruiker om een ander aantal of een andere lengte, zet dat dan in `selectie.berichten` of `selectie.duur`.
- **Een eigen onderwerp, land of thema** gaat altijd voor. Laat `bereik` dan weg, zoals in `docs/editorial.md` staat.

De naam van het kanaal is iets anders dan de serienaam. Die is nog niet gekozen, komt in `config/merk.json` en staat dan achter Follow.

De eerste twee weekafleveringen, `2026-12-30-wereldweek` en `-v2`, heetten The World in 60 Seconds. Ze hebben geen `formaat` en blijven zoals ze zijn.
