# The World This Week, 25 tot en met 31 december 2026, definitieve conceptversie van MVP 3

Dezelfde vier berichten als `2026-12-31-wereldweek-mvp3`, met de keuzes van de gebruiker van 31 december: de stem Kokoro Fenrir en de directe opening. Die versie blijft staan als vergelijking. De feiten, het onderzoek per clip en de context van de uitspraken staan in `redactie/2026-12-31-wereldweek-mvp3.md`. Hier staat alleen wat anders is.

## Wat er is veranderd

| Punt | Vorige versie | Nu |
| --- | --- | --- |
| Opening | Serietitel, dan de vlucht. Nieuwsbeeld na 3,2 seconden | Nieuwsbeeld en echt geluid vanaf het eerste frame, de stem na 0,95 seconde |
| Puin in Havana | `compact`, 61 procent breed | `laag`, 81 procent breed en een kwart verder ingezoomd op de militairen |
| Stoet in Havana | Begint op `laag` en groeit | Meteen `groot`, want het gaat om de mensen |
| Zeeman bij Oman | `compact` | `laag`. Staand bedekte het venster de Straat van Hormuz 3,6 seconden, dus dat viel af |
| Schip en kapitein | `This ship caught fire`, daarna de kapitein | `Ships are burning`, en bij de kapitein staat `May be another ship`. Dat het zijn schip is, staat nergens vast |
| Asunción | De naam kwam op `neighbourhood`, toen het dronebeeld bijna weg was | De naam staat er zodra de kop weg is |
| Duur | 89,2 seconden | 87,0 seconden, door de kortere opening. Er is geen inhoud geschrapt |

## Opening

Gekozen: een gebeurtenis. Een omstander filmt de inslagen, dan de beveiligingscamera die wit wordt op `the moment`. Afgevallen: beginnen met "They're bombs", want zonder uitleg weet niemand waar dat over gaat, en beginnen met de vrijgelaten gevangene, want dat is het tweede bericht.

## Nieuwscontrole

Gedaan op 31 december om 15.30 uur. De Rose Parade is op 30 december uitgesteld en mogelijk op 2 januari, volgens onder meer ABC News en Axios. Er is geen bevestiging gevonden van de dertien schepen. Over Cuba en het bestand kwam niets nieuws dat een zin verandert.

**Verloopt.** `Now there's a truce, for forty-eight hours` klopt tot de nacht van 1 op 2 januari.

## Metingen

| | |
| --- | --- |
| Duur | 87,0 seconden |
| Echte video | 58,4 seconden, 67 procent van de film en 71 procent van het nieuws |
| Kaart alleen | 17,2 seconden, 20 procent |
| Cijfers en tekst | 6,9 seconden, 8 procent |
| Fragmenten | 16 uit vier bronnen, in alle vier de berichten |
| Langste stuk zonder video | 5,4 seconden, vanaf 59,0 |
| Uitspraken | 3, op 4,7, 35,2 en 45,1 seconde. De ondertitel begint op hetzelfde moment als de woorden |
| De kapitein | Even hard als de nieuwslezer. Spraakherkenning las hem in deze film drie keer woord voor woord goed |
| Schermcontrole | 0 fouten, 0 waarschuwingen |
| Camera | 99 procent van de rusttijd het onderwerp vrij, geen stand met de hand |

Video zit met 71 procent net boven het streven van 55 tot 70. Dat komt door de directe opening. De kaart houdt haar uitleg bij Washington en Havana, de bewering van Iran, de olieroute en El Niño.

## Proef met de vrouwenstem

Dezelfde aflevering is met `node scripts/stem.ts 2026-12-31-wereldweek-mvp3-def vrouw` omgezet naar Kokoro Heart. De film is volledig gerenderd en duurt 88,3 seconden. `controle.py` vindt geen fouten. De schermcontrole geeft één waarschuwing, de naam Havana verdwijnt op 15,8 seconden een halve seconde en komt dan terug. De drie uitspraken liggen 1 tot 3 decibel onder de stem. Alleen het volume van de brandclip onder de stem is veranderd, van 0,13 naar 0,064. De tekst en de regie bleven gelijk en de camera is opnieuw uitgerekend. De proefbestanden staan niet in git, want één opdracht maakt ze opnieuw.

De proef vond drie fouten die alleen bij een andere stem opvielen. Ze zijn opgelost in de gedeelde code.

- De begrenzer van Kokoro stond vóór het omzetten naar 48 kHz. Daardoor kwam de stem weer op 0,98 en weigerde de mix.
- Een clip kan bij een andere stem onder een zacht woord vallen. Het script zet dan alleen het deel onder de stem zachter, tot de bestaande grens van 9 decibel.
- De camera werd vóór die laatste aanpassing uitgerekend, waarna de render stopte. Hij komt nu als laatste.

## Eerlijk oordeel

**Beter.** Je kijkt vanaf de eerste seconde naar nieuws. Het puin en het schip zijn op een telefoon te herkennen.

**Minder sterk.** Van 7,2 tot 11,4 seconden staat het puin er zonder nieuw beeld, terwijl de stem over het raketprogramma praat. Een tweede fragment van NOS lag klaar, met een beschadigde hal. Dat is niet gebruikt, omdat het zou suggereren dat daar raketten werden gemaakt. De eerste 1,1 seconde bij Asunción valt een deel van Paraguay achter de kop. Dat gebeurt terwijl de ogen bij het dronebeeld zijn, dus de camera is er niet om aangepast.

**Niet zelf te beoordelen.** Of de stem prettig klinkt, of het geluid op een telefoon goed in balans is, en of de vertalingen uit het Spaans en Oekraïens precies zijn. Laat die twee zinnen nog lezen door iemand die de taal spreekt.

**Toestemming.** Alle zestien fragmenten wachten daar nog op. Dit is een conceptversie.
