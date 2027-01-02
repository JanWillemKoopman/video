# Montageproef, 30 december 2026

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

`2026-12-30-wereldweek-v2`, vier berichten in 89,2 seconden, in de stijl NOS. De vraag was of de serie goed opent, of verhalen genoeg ruimte krijgen, of de overgangen prettig voelen en of er een echt einde is. De vorige montage, `2026-12-30-wereldweek` van 69,9 seconden, blijft staan om te vergelijken.

## Welke intro en outro er waren

| Versie | Begin | Eind |
| --- | --- | --- |
| Eerste aflevering, 29 december (`archief/2026-12-29-versie-1.mp4`) | "Nederland in 60 seconden" met een grote kop, achter de horizon van de aarde. Na twee seconden duikt de camera en schuift de horizon over de titel | De laatste zin is af, de camera trekt weg, de serietitel met de periode en een regel over de bronnen, 2,6 seconden, zonder stem |
| Tweede en derde versie, 29 december | Meteen de kop van het nieuws, geen serietitel | Geen |
| Alle dag- en weekafleveringen daarna, ook alle in NOS | Meteen de kop van het nieuws | Volgscherm, de bol met ringen en een Follow-knop |

Er was dus nooit een serie-intro of outro in NOS, en ook nooit eigen muziek. De nieuwe versie is een reconstructie van de beweging uit de eerste aflevering, met de titel achter de horizon, in de vormgeving van NOS. Nieuw zijn de stem die de serienaam zegt, de bestaande `puls` als kort geluid en de volgknop binnen de outro.

## De film op de klok

| Deel | Van | Tot | Duur | In de vorige montage |
| --- | --- | --- | --- | --- |
| Intro | 0:00,0 | 0:02,0 | 2,0 s | Geen |
| Overgang naar Havana | 0:02,0 | 0:03,9 | 1,9 s | Geen |
| Cuba | 0:03,9 | 0:17,6 | 13,7 s | 13,4 s |
| Overgang naar Asunción | 0:17,6 | 0:19,6 | 2,0 s | 0,3 s stilte, de camera vloog terwijl de stem al sprak |
| Paraguay | 0:19,6 | 0:38,7 | 19,1 s | 14,7 s |
| Overgang naar Oekraïne | 0:38,7 | 0:40,9 | 2,2 s | Als hierboven |
| Oekraïne | 0:40,9 | 0:59,1 | 18,2 s | 14,7 s |
| Overgang naar Jemen | 0:59,1 | 1:01,1 | 2,0 s | Als hierboven |
| Jemen | 1:01,1 | 1:23,8 | 22,7 s | 13,2 s |
| Outro | 1:23,8 | 1:29,2 | 5,3 s | 3,4 s met alleen de Follow-zin |

## Waar de extra tijd iets oplevert

- **Jemen, 1:03 tot 1:09.** De film legt uit wie de Houthi's zijn. Iran licht op met een lijn, dan volgt Sanaa als hoofdstad die zij beheersen.
- **Jemen, 1:09 tot 1:13.** Mocha is een eigen zin op een eigen plek. De foto uit Sanaa is dan weg.
- **Jemen, 1:17 tot 1:23.** De bol toont de korte route en de omweg om Afrika. Daarmee is duidelijk waarom de havens ertoe doen.
- **Paraguay, 0:23 tot 0:27.** November en december staan elk alleen in beeld, op dezelfde plek. Na "one month later" blijft het beeld 1,3 seconde staan. Eerst werd dit in één zin verteld.
- **Paraguay, 0:27 tot 0:32.** De roeiboot is groot in beeld en mag na de zin nog 0,8 seconde doorlopen.
- **Oekraïne, 0:43 tot 0:45.** Na "Now, he's home" blijft het gezicht staan voordat de aantallen komen.

## Oordeel

- **Opening.** Herkenbaar en kort. De prijs is dat het nieuws pas na 3,9 seconden begint. In een app waar mensen snel doorvegen is dat een echt risico, en alleen de cijfers van een gepubliceerde film kunnen zeggen hoe groot.
- **Overgangen.** De stem begint overal pas als de camera er bijna is en de kop al een seconde te lezen is. De sprong van de oceaan naar de vrijgelaten man is de duidelijkste, omdat zijn foto er staat zodra de stem This man zegt.
- **Einde.** De film sluit af met een zin die het afsluiten ook zegt, en vraagt daarna pas om te volgen.
- **Zwakste stuk.** Cuba. Dat kreeg nauwelijks extra tijd en heeft nog steeds vijf zinnen met drie verschillende sprekers. Als er iets korter kan, dan daar.
- **Naam.** The World in 60 Seconds duurt nu 89 seconden. Dat valt op en vraagt om een keuze.

## Wat er onderweg misging

| Gezien | Oorzaak | Oplossing |
| --- | --- | --- |
| De kaart flitste door het satellietbeeld bij Asunción | Twee effecten met dezelfde opname lieten hem opnieuw opkomen | `fotozicht` in `src/geo/rekenen.ts`, met een test |
| De strook met datum stond kort in beeld vóór de kop | Hij wachtte op de kop en niet op het vertrek van de camera | `bezetTot` telt vanaf het vertrek, met een test |
| Naamlabels waren zo breed als hun onderregel | De breedte volgde de onderregel die nog moest komen | Het label past nu om de naam |
| "three hundred / fifty prisoners" brak in tweeën | Uitgeschreven getallen zijn losse woorden | Cijfers in de tekst met de klank in `uitspraak` |
| De ritmecontrole keurde elke stilte af | Hij kende geen gekozen stilte | `rustpunten`, hooguit drie seconden en alleen met een beeld erbij |
| Een route liep over de noordpunt van Sumatra | Te weinig punten onderweg | Opnieuw berekend, de controle vond het zelf |

## Wat wel en niet is beoordeeld

- De hele film is per halve seconde bekeken, en de overgangen en het satellietbeeld in reeksen van opeenvolgende beelden. Daarna is alleen nog de strook vóór de kop hersteld. De laatste render is daarom op die plek beeld voor beeld en verder op 33 momenten nagekeken.
- `controle.py`, `beweging.py`, de geluidsmeting en alle 101 tests slagen op de laatste render.
- Het tempo is beoordeeld met de tijden van stem, camera en beeld. Claude kan een film niet in echte tijd afspelen.
- Het geluid is alleen gemeten, met woordherkenning en het geluidsniveau. Of de stem prettig klinkt en of de stiltes goed voelen, moet de gebruiker beoordelen.
