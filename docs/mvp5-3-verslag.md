# MVP 5.3, audio-identiteit en afronding van het format

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

Gemaakt op 1 januari 2027. De aflevering is `2026-12-17-wereldweek-mvp5-3`, over dezelfde week als MVP 5.2. Nieuw zijn ORBIT in de intro en de outro, eenvoudiger gesproken Engels en een paar journalistieke correcties. De zinnen en feiten staan in `redactie/2026-12-17-wereldweek-mvp5-3.md`. Hoe ORBIT werkt, staat in `docs/audio-branding.md`.

## Wat er vooraf stond

- **Intro en outro.** Opening `titel` met de stem op 1,35 seconde. De outro hing al aan de gesproken slotzin. Het geluid was een `puls`, een `woosh` en opnieuw een `puls`.
- **Mix.** Mono, 16 bits, met stem, clipgeluid en accenten. Elk woord blijft minstens 9 dB boven de rest.
- **Tegenstrijdig of verouderd.** `docs/regie.md` verbood muziek helemaal. De ideale duur was 85 tot 90 seconden. `controle.py` eiste stilte na de laatste zin, wat met een klinkende outro altijd fout zou gaan. Alle drie zijn aangepast.

## Blijvend vastgelegd

| Keuze | Waar |
| --- | --- |
| ORBIT in elke nieuwe weekaflevering, zonder te vragen | Versie 6 in `config/format.json`, `scripts/nieuw.ts` |
| Bestanden, volume, fades, aansluiting en wegzakken voor de stem | `config/audio-branding.json` |
| De outro hangt aan de volgknop en de film loopt door tot hij is uitgeklonken | `src/branding.ts`, `scripts/spraak.py` |
| Meting van ORBIT in de film | `scripts/branding.py`, vanzelf in `controle.py` |
| Het liefst 80 tot 90 seconden | `config/format.json`, `docs/format.md` |
| Regels voor gesproken Engels en Servië als referentie | `docs/editorial.md` |
| MVP 6 en MVP 7 | `docs/roadmap.md` |

Versie 1 tot en met 5 van het format zijn niet veranderd.

## Wanneer ORBIT op het beeld valt

| Klank | Tijd | Beeld | Tijd |
| --- | --- | --- | --- |
| Eerste aanslag intro | 0,17 s | Titel en bol staan er | 0,00 s |
| Tweede beweging | 0,79 s | Camera vertrekt | 0,90 s |
| Naklank weg | 1,40 s | Stem begint | 1,35 s |
| Eerste aanslag outro | 99,30 s | Camera zoomt uit | 99,07 s |
| Eerste akkoord staat | 99,63 s | Serietitel komt achter de bol vandaan | 99,67 s |
| Hoge tonen | 101,18 s | Follow | 101,13 s |
| Hoofdaccent | 102,25 s | Following | 102,00 s |

Het hoofdaccent valt een kwart seconde na Following. Gelijk leggen kan niet zonder de andere drie te verschuiven, want het bestand heeft een vaste lengte en is niet uitgerekt.

## Meting

| | MVP 5.2 | MVP 5.3 |
| --- | --- | --- |
| Hele film | 99,9 s | 103,9 s |
| Gesproken woorden, met de twee uitspraken | 242 | 246 |
| Woorden per minuut over de hele film | 145 | 142 |
| Oekraïne | 18,8 s | 18,4 s |
| G20 | 26,4 s | 30,3 s |
| Servië | 20,6 s | 21,0 s |
| Golf, met de slotzinnen | 33,2 s | 33,3 s |
| Begin van de stem | 1,35 s | 1,35 s |
| Eerste nieuwsclip | 3,0 s | 3,0 s |
| Intro tot de eerste zin | 1,35 s | 1,35 s, ORBIT duurt 1,95 s |
| Outro vanaf het uitzoomen | 4,98 s | 4,83 s, ORBIT duurt 4,77 s |
| Echte video in de nieuwstijd | 55% | 61% |
| Videofragmenten | 17 | 17 |
| Originele uitspraken | 2 | 2 |
| Kaartanimaties | 8 | 8 |
| Bewegende formaatwisselingen | 0 | 0 |
| Bewegende positiewisselingen | 0 | 0 |
| Gemiddelde breedte liggende video | 76% | 79% |
| Langst niets nieuws op de kaart | 9,0 s | 15,3 s |
| Luidheid | −14,9 LUFS | −14,9 LUFS |
| True peak | −3,4 dBTP | −3,8 dBTP |
| Luidheidsbereik | 4,5 LU | 4,2 LU |
| Fouten in de filmcontroles | 0 | 0 |
| Waarschuwing over de camera | 1 | 1 |
| Waarschuwing over de duur | 0 | 1 |
| LET OP over de beeldverdeling | 2 | 2 |
| Geslaagde tests | 173 van 173 | 182 van 182 |
| Rendertijd | Niet vastgelegd | 6 min 18 s |

De geluidswaarden van 5.2 komen uit de verkleinde film die de gebruiker aanleverde.

## Controles

- **Geluid van 5.3.** Hardste drie seconden −13,4 LUFS. De eerste drie woorden staan minstens 17 dB boven ORBIT en de slotzinnen 11 dB. Intro en outro liggen 0 milliseconden naast het plan. Op één luidspreker verliest de intro 1,0 dB en de outro 1,2 dB.
- **Andere lengte.** Negen nieuwe tests, met films van 78 tot en met 105 seconden en slotzinnen die sneller en trager zijn.
- **Heart.** Dezelfde aflevering met de vrouwenstem duurt 104,1 seconden. Alle brandingcontroles zijn goed, met 13 dB afstand bij de slotzinnen. Alleen intro en outro zijn gerenderd. De twee uitspraken vroegen eerst een langere pauze ervoor, van 0,33 en 0,19 seconde, omdat Heart in een ander tempo spreekt. Het script meldt dat zelf.
- **Oude films.** Van MVP 4, in twee weken, en van MVP 5, 5.1 en 5.2 is de geluidsmix met de oude en de nieuwe code op de byte gelijk. Dertig beelden zijn pixel voor pixel gelijk. De clips van die films staan hier niet, dus daar stond een proefvenster. De mix van 5.2 is ook met clipgeluid vergeleken en is gelijk.
- **Nieuwe sessie.** In een schone kloon met `npm ci` slagen alle tests. `scripts/nieuw.ts` zet de serienaam, opening `titel`, ORBIT, NOS, vier berichten, versie 6 en Fenrir klaar, en Heart met `--stem vrouw`. Er is geen nieuwe week gemaakt.
- **Publicatie.** `--publicatie` weigert de film zolang er toestemming ontbreekt. Dat geldt voor alle 19 beelden.

**Gewijzigde controle.** De toets op stilte na de laatste zin in `controle.py` geldt niet meer voor films met `audiobranding`. Daarvoor in de plaats moet de outro op zijn plek vallen, helemaal uitklinken en in stilte eindigen. Geen grenswaarde is versoepeld.

## Wat opviel

- **De ORBIT-bestanden staan in tegenfase.** Op één telefoonspeaker viel 6 tot 7 dB weg. De mix draait de polariteit van het rechterkanaal om. De originelen zijn niet veranderd.
- **MVP 5.2 noemt een verkeerd dodental in Kyiv,** 12 in plaats van 7. Zie de redactie.
- **Twee renders stopten op de ritmecontrole.** Op de plekken waar vijf seconden niets nieuws kwam, staan nu de plaats van de top en een oplichtend Iran.

## Wat een mens nog moet beoordelen

- Of ORBIT, de stem en het wegzakken prettig klinken, op een telefoon en met oordopjes. Alles is gemeten en niets is beluisterd.
- Of de film bewegend goed loopt. Hij is op losse beelden bekeken.
- Of het hoofdaccent op Following als één gebaar voelt.
- Of de radio-oproep met het label `Not independently verified` in een publicatie mag.

## Productie

De hele sessie duurde ongeveer een uur, met onderzoek, bouwen, controles en documentatie. De definitieve render kostte daarvan 6 minuten en 18 seconden. Het tokenverbruik was niet af te lezen.

## Oordeel

Het format is klaar als vaste versie voor conceptafleveringen. De film is herkenbaar en rustig, en de G20 is makkelijker te volgen. De lengte is het zwakke punt. Met 103,9 seconden is hij veertien seconden langer dan het ideaal. Vijf films over dezelfde week zeggen ook niets over een nieuwe week. Dat moet MVP 6 uitwijzen.

Voor één zelfstandige opdracht ontbreken geen bestanden meer. Onzeker blijft of er in een willekeurige week genoeg bereikbaar beeld is, of de eerste tekst kort genoeg is en of de toestemming voor beeld een vaste route krijgt.
