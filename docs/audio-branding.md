# Audio-identiteit

ORBIT is het eigen geluid van The World This Week. Het klinkt alleen in de intro en de outro, zodat iemand de serie ook zonder beeld herkent. De gebruiker liet het maken en koos het op 1 januari 2027 als definitieve basis. Elke nieuwe weekaflevering krijgt het vanzelf, dus vraag er niet naar.

Alle getallen staan op één plek, in `config/audio-branding.json`. Dit bestand legt uit wat ze betekenen.

## Waar alles staat

| Bestand | Wat |
| --- | --- |
| `public/audio/branding/orbit/orbit-intro.wav` | De intro, 1,95 seconde, stereo, 48 kHz, 24 bits |
| `public/audio/branding/orbit/orbit-outro.wav` | De outro, 4,77 seconde, zelfde soort |
| `config/audio-branding.json` | De actieve versie, bestanden met controlegetal, volume, fades, ankers, momenten en het wegzakken voor de stem |
| `src/branding.ts` | Rekent uit wanneer elk deel klinkt, keurt de aansluiting en berekent het wegzakken |
| `scripts/geluid.ts` | Mengt het in de film |
| `scripts/branding.py` | Geeft de film genoeg lengte en meet het eindresultaat |

De twee WAV-bestanden zijn de originelen van de gebruiker, tot op de byte gelijk, en horen in git. Alles wat de mix ermee doet, gebeurt op een kopie in het geheugen.

## Wat voor elke nieuwe aflevering geldt

- `scripts/nieuw.ts` zet `"audiobranding": "orbit-1"` in het bestand. Vanaf versie 6 van het format weigert het schema een aflevering zonder.
- **Alleen intro en outro.** Onder de berichten klinkt geen muziek, ook niet zacht.
- Zolang ORBIT klinkt, klinkt er geen ander accent. De `puls` op het eerste frame, de `woosh` van de openingsvlucht en de `puls` in de outro vervallen. De overgangen tussen de berichten houden hun eigen geluid.
- Een aflevering zonder `audiobranding` houdt haar eigen geluid en timing. Zet het er nooit alsnog in.

## De intro

Hij start op het eerste frame en is zo lang als de opening `titel`.

| Klank | In het bestand | Beeld |
| --- | --- | --- |
| Eerste aanslag | 0,17 s | De titel staat en de bol draait |
| Tweede beweging | 0,79 s | De camera begint op 0,90 s naar het eerste land te vliegen |
| Naklank weg | 1,40 s | De stem begint op 1,35 s |

## De outro

**De outro hangt aan de volgknop en nooit aan een tijdstip.** Het startpunt is het moment waarop Follow verandert in Following, min 2,87 seconde. Dat moment volgt uit het gesproken woord Follow plus `drukFrames` in `config/format.json`.

| Klank | In het bestand | Beeld |
| --- | --- | --- |
| Eerste aanslag | 0,17 s | De camera zoomt uit naar de bol |
| Eerste akkoord staat | 0,50 s | De serietitel komt boven de bol vandaan |
| Hoge tonen | 2,05 s | De stem zegt Follow en de knop verschijnt |
| Hoofdaccent | 3,12 s | Vlak na het vinkje van Following |

Elke rij heeft in de config een `speling`. Valt een klank daarbuiten, dan stopt de render met het tijdstip erbij.

**Andere lengte of andere stem.** `scripts/spraak.py` rekent uit wanneer de outro is uitgeklonken en laat de film tot dat frame doorlopen. Een tragere stem schuift de knop op en de muziek schuift mee. Zo is er geen afgekapt einde en geen lege seconde. Getest met films van 78 tot en met 105 seconden, met de slotzinnen 15 procent sneller en 20 procent trager.

## De stem gaat voor

1. De nieuwslezer
2. Een betrokkene die spreekt
3. Origineel geluid van het nieuws
4. ORBIT
5. Accenten

Onder de stem zakt ORBIT 8 dB. Dat begint 60 milliseconden voor een woord, blijft laag in een korte adem en komt in 200 milliseconden terug. Alleen hoorbare spraak telt, want een woordtijd loopt vaak door in de stilte erna. Daardoor klinkt het hoofdaccent na het laatste woord op volle sterkte.

De instellingen staan in `onderStem`. Elk woord moet minstens 9 dB boven het merkgeluid blijven, dezelfde grens als voor de accenten.

## Stereo, mono en volume

- **De bestanden zijn in tegenfase geleverd.** Links en rechts spiegelen elkaar grotendeels. Op één telefoonspeaker viel daardoor 6 tot 7 dB weg. `rechtsOmkeren` draait bij het mengen de polariteit van rechts om. Melodie, toonhoogte en duur blijven gelijk en in stereo blijft het ruim klinken. Op één speaker kost het nu nog ongeveer 1 dB.
- **Het volume is zoals geleverd,** `volumeDb` 0. Normaliseer ORBIT niet los van de film.
- Stem, clips en accenten staan in het midden. Alleen ORBIT heeft twee kanalen.

## De controle

`python scripts/controle.py <naam>` doet dit vanzelf op de film. Op de losse mix kan het zonder render met `python scripts/branding.py <naam>`.

| Wat | Grens |
| --- | --- |
| Intro en outro teruggevonden in het geluid van de film | Gelijkenis boven 0,8 |
| Op de goede plek | Hooguit 30 milliseconden naast het plan |
| De outro klinkt helemaal uit en de film eindigt in stilte | Uitslag onder 0,01 in de laatste 50 milliseconden |
| Verlies op één luidspreker | Hooguit 4,5 dB |
| Luidheid van de hele film | −16,5 tot −13 LUFS |
| True peak | Hooguit −1 dBTP |
| Eerste drie woorden en de slotzinnen | Minstens 9 dB boven het merkgeluid |

Ontbreekt een bestand of is het een ander bestand, dan stopt de mix met de naam erbij. Er komt dus nooit ongemerkt een film zonder ORBIT.

**De toets op stilte aan het eind is voor deze films vervangen.** `controle.py` eiste stilte na de laatste zin. Nu klinkt daar de outro. Daarom telt dat hij er is, op tijd valt en uitklinkt tot stilte. Films zonder `audiobranding` houden de oude toets.

Claude kan meten en niet luisteren. Of het op een telefoon prettig klinkt, beoordeelt de gebruiker.

## Een nieuwe versie van ORBIT

1. Zet de nieuwe bestanden ernaast, zoals `orbit/orbit-intro-2.wav`. WAV, stereo, 48 kHz, 16 of 24 bits.
2. Kopieer in `config/audio-branding.json` het blok `orbit-1` naar `orbit-2` en pas bestand, `sha256`, `duur` en de momenten aan. `sha256sum <bestand>` geeft het controlegetal.
3. Meet met `scripts/branding.py` of `rechtsOmkeren` nog nodig is. De controle op één luidspreker faalt als de keuze verkeerd is.
4. Zet `actief` op `orbit-2` en draai `npm test`.

Verander een gebruikte versie nooit en haal geen bestand weg. Een film die `orbit-1` noemt, moet over een jaar hetzelfde klinken.
