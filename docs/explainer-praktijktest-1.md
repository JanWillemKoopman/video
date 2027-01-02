# Praktijktest 1 van The World Explained

**Historisch** verslag, geen regel. Wat nu geldt, staat in `docs/explainer.md` en de documenten die daar genoemd worden.

Gemaakt op 1 januari 2027. `2027-01-01-explainer-venezuela` beantwoordt "Why did the US attack Venezuela?" in 116,4 seconden. Beweringen, bronnen en de vier toetsen staan in `redactie/2027-01-01-explainer-venezuela.md`. Het format zelf staat in `docs/explainer.md`.

## Meting

| | Waarde |
| --- | --- |
| Hele film | 116,4 s, voor een ingewikkeld onderwerp is 95 tot 120 s gewoon |
| Hoofdstukken | 19,6 s, 21,2 s, 16,6 s, 19,7 s, 16,6 s en 17,6 s |
| Outro vanaf de slotzin | 5,1 s |
| Eerste woord | 1,4 s |
| Eerste nieuwsclip | 3,7 s |
| Echte video in de nieuwstijd | 41,1 s, 37 procent |
| Grafiek en tekst | 43,8 s, 39 procent |
| Kaart zonder iets ervoor | 26,4 s, 24 procent |
| Verschillende fragmenten | 16, in alle zes de hoofdstukken |
| Langste stuk zonder clip | 13,8 s, vanaf 48,1 s |
| Originele uitspraken | 1, van Trump |
| Kaartanimaties | 5, van 3 soorten |
| Soorten visuals | 9 van de 36 |
| Effecten | 6 keer `stift`, 2 keer `focus`, 1 keer `pijl` |
| Veranderingen van plek of maat van het venster | 0 |
| Luidheid en true peak | −14,9 LUFS en −3,9 dBTP |
| Fouten en waarschuwingen in de filmcontroles | 0 en 2. Een landnaam raakt 0,3 s een kaart, en Caracas ligt 1,1 s achter de kop "Reason 2: oil" |
| Tests | 209 van 209 |
| Rendertijd van de hele film | 6 min 48 s, met vier processors |

De vier toetsen zijn een oordeel, geen meting. Niemand heeft het geluid beluisterd, want dat kan in de cloudomgeving niet.

## Wat onderweg misging

| Wat | Hoe gevonden | Oplossing |
| --- | --- | --- |
| De eerste tekst duurde 120,5 s | De stem weigerde boven 120 s | De tekst is ingekort. De grens en de spreeksnelheid bleven gelijk |
| Veertien passages waarin alleen de ondertitel bewoog | `beweging.py` op de film | De camera mag in een explainer over een lang shot verder doorduwen en "drugs" kreeg een tweede standpunt, zie `docs/camera.md` |
| 21,7 s zonder nieuwsbeeld | `beeldverdeling.ts` | Twee clips erbij, het vliegdekschip en de oliepijp |
| "The bigger goal" koos partij | De kijker zonder geluid | "Influence in the region" |
| "After the attack" op een satellietbeeld zonder zichtbare schade | De kijker zonder geluid | "Caracas, from space" |
| De wereldbol raakte de serietitel in de outro | De kijker zonder geluid | De stand in `config/explainer.json` is ruimer |

Reken bij een lang shot dus meteen met een tweede standpunt. Laat de vier toetsen doen vóór de definitieve render, niet erna.

## Nieuw en hergebruikt

**Zonder wijziging gebruikt.** De kaartmotor, alle visuals, effecten en geografische effecten, de vensters, de stem met woordtijden, de ondertitel, ORBIT, de geluidsaccenten, de satellietbeelden, de registratie van beeld en toestemming, en de filmcontroles.

**Nieuw.**

| Onderdeel | Waarom het nodig was |
| --- | --- |
| `src/formatkeuze.ts` en `productie` | De formats mogen nooit door elkaar lopen |
| `config/explainer.json`, `src/formaten.ts`, `src/uitleg.ts` | Eigen duur, hoofdstukken, centrale vraag en keuring |
| `src/doorloop.ts` en `wissel.soort` `door` | De kaart loopt door in plaats van naar elk hoofdstuk te vliegen |
| `src/themas/nos/Uitleg.tsx` | De vraag in de opening en het antwoord dat zich eronder opbouwt |
| `scripts/explainer.ts` en de skill `nieuwe-explainer` | Eén korte opdracht is genoeg om te beginnen |
| `--opening` bij `render.ts` | Twee openingen vergelijken zonder de aflevering te veranderen |

## Is het herbruikbaar?

**Getest.** In een schone kloon van de tak zijn skeletten gemaakt voor Taiwan, een tsunami, de Straat van Hormuz, inflatie met 75 seconden en een vrouwenstem, Groenland met een extra wens en een explainer uit een artikellink. Ook een gewone weekaflevering. Elk kreeg het juiste format, de juiste stem en de juiste lengte. Een opdracht voor het verkeerde format wordt geweigerd zonder dat er iets wordt geschreven.

**Getest met een frisse lezer.** Een agent die alleen de documentatie las, kreeg 18 opdrachten in gewone taal en koos steeds het bedoelde format. Drie keer koos het script toen iets anders. Die drie staan nu als test in `config/formatkeuze.json`.

**Niet getest.** Van die vijf andere onderwerpen bestaat geen film. Een onderwerp zonder plek, zoals inflatie, is dus nog niet bewezen in beeld. Een hele productie vanuit een nieuwe sessie ook niet.

**Het nieuwsformat.** Voor alle 29 bestaande afleveringen zijn 320 uitkomsten vergeleken tussen `main` en deze tak, zoals tijdplan, camerapad, geluid, budget, kaart en labels. Er was geen verschil.

## Oordeel

Het format werkt en voelt als één verhaal. Het sterkst zijn de opening met de explosie, Trump over de olie met daarna 17,5 tegen 1,1 procent, en het antwoord dat zich onder de vraag opbouwt.

**Zwak.**

- Van 24 tot 31 en van 65 tot 77 seconden leest de kijker vooral kaarten en grafieken. Daar haakt een jonge kijker het snelst af.
- De film zegt niet waarom het juist in januari 2026 gebeurde. De opbouw ervoor is alleen te zien in de clip van het vliegdekschip.
- Gewone Venezolanen komen in beeld, maar niet aan het woord.
- Twee zinnen over het jaar erna vallen in het slot en halen vaart uit het antwoord.

Welke verbeteringen versie 1.1 krijgt, kiest de gebruiker. De voorstellen staan in `docs/roadmap.md`.
