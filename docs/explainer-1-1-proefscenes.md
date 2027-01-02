# Explainer 1.1: twee proefscènes

**Historisch** verslag, geen regel. Wat nu geldt, staat in `docs/explainer.md` en de documenten die daar genoemd worden.

Proef van 2 januari 2027. De gebruiker vond versie 1.0 technisch goed en visueel te gewoon. Deze ronde laat met twee scènes zien welk niveau haalbaar is. **De gebruiker heeft beoordeeld: opening A1 is gekozen, de filmische stijl B2 niet. De opvolger staat in `docs/explainer-stijl.md`.** Versie 1.0 staat ongewijzigd in commit `748b92d`.

De voice-over, bronnen en het beeldverslag staan in `redactie/proefscenes-1-1.md`.

## Wat er is

| Scène | Inhoud | Duur |
| --- | --- | --- |
| `proef-a1` | De aanval en de arrestatie, opent met de gebeurtenis | 22,3 s |
| `proef-a2` | Dezelfde opening als geografische reconstructie, alleen het begin | 10 s |
| `proef-b` | Reserves tegenover productie, van wereldbol naar jaknikker naar ondergrond | 28,2 s |
| `stijl-b1` | Stijlproef: lichte infographic | 5 s |

`proef-b` is langer dan de gevraagde 25 seconden. De scène heeft drie denkstappen: hoeveel er ligt, hoe weinig eruit komt en waarom. Zonder de derde stap blijft de vraag onbeantwoord.

## Opnieuw renderen

```bash
python3 scripts/atelierbouw.py proef-b
node scripts/atelier.ts proef-b --beelden 7.3,14.2 --schaal 0.5
node scripts/atelier.ts proef-b
```

`atelierbouw.py` mengt het geluid en zet de clips als losse beelden klaar. `--kaal` laat de illustratieve geluiden weg. De clips staan niet in de repository. Zet ze met de namen uit `src/atelier/inhoud/` in `public/beeld/atelier/prive/bron/`, de herkomst staat in het beeldverslag. De stem staat vast in `src/atelier/inhoud/`. Kaartbeelden en texturen komen uit `scripts/atelierkaart.py` en `scripts/ateliertextuur.py`.

Een scène is nog los van `scripts/render.ts`. Ze hoort pas bij een aflevering als de gebruiker deze richting kiest.

## Nieuwe onderdelen in `src/atelier/`

| Onderdeel | Wat het doet | Herbruikbaar voor |
| --- | --- | --- |
| `drie.tsx` | Een three.js-scène per frame in Remotion, zonder klok of toeval | Elke 3D-scène |
| `gereedschap.ts`, `camera.ts` | Staal, buizen, vaten en dozen maken, en een camera met standen op tijd. Tekst kan vastzitten aan een punt in de scène | Elke 3D-scène |
| `jaknikker.ts` | Jaknikker met kloppende stangen, draaipunten en tegengewicht, in een filmische en een vlakke uitvoering | Olieprijs, OPEC, Rusland, Saoedi-Arabië |
| `olieveld.ts` | Opengesneden landschap met boorput, aardlagen, tanks, leidingen, honderd telbare vaten boven en onder de grond, en twee buizen die lichte en zware olie vergelijken | Olie en gas. Aardlagen ook voor water, mijnbouw en aardbevingen |
| `wereldbol.ts` | Bol bij nacht of dag, met uitgelicht land, gebied en boog tussen twee plaatsen | Elk geografisch onderwerp |
| `terrein.ts` | Echt landschap uit hoogtegegevens en satellietbeeld, met plaatspennen | Steden, fronten, grenzen, rampen |
| `tekst.tsx` | Beeldvullende clip met bron, grote cijfers, namen bij een punt | Elke explainer |

Gebruikt: three.js 0.188.0 (MIT-licentie), natuurkundig gebaseerde materialen, schaduwkaarten, zelf opgewekte texturen, instancing voor vaten en gras, en eigen shaders voor de bol, het landschap en de ondergrond. Alle voorwerpen zijn zelf ontworpen. Er zijn geen modellen van anderen gebruikt.

## Keuzes

- **Opening: A1.** De kijker ziet binnen drie seconden de aanval en de gevangen president, en krijgt dan pas de vraag. A2 is rustiger en ruimtelijk mooier, maar begint met een titel.
- **Stijl: B2, filmische 3D.** B1 is helder, goedkoper te renderen en herkenbaar als infographic, maar lijkt op veel andere uitlegvideo's. B2 heeft diepte, sluit aan op echt beeld en laat de camera van de pomp de grond in zakken zonder snede.

| | B1, lichte infographic | B2, filmische 3D |
| --- | --- | --- |
| Professioneel | Goed | Zeer goed |
| Past bij onze stijl | Typografie en rood wel, sfeer minder | Ja, samen met de nachtbol |
| Begrijpelijk | Zeer goed | Goed, met grote cijfers erbij |
| Overgang van echt beeld | Alleen met een harde wissel | De echte pomp wordt de getekende pomp |
| Op een telefoon | Zeer goed | Goed, donkere delen vragen licht op de tekst |
| Rendertijd | 4,4 s per seconde film | 10,9 s per seconde film |

## Meting

| | `proef-a1` | `proef-b` | Samen |
| --- | --- | --- | --- |
| Echte video, beeldvullend | 13,4 s | 1,3 s | 14,7 s, 29% |
| Speciaal ontwikkelde animatie | 0 | 24,9 s | 24,9 s, 49% |
| Kaart, bol en landschap in 3D | 8,9 s | 2,0 s | 10,9 s, 22% |
| Losse tekstkaarten | 0 | 0 | 0 |

Het satellietlandschap (3,0 s) zit in de derde rij. In versie 1.0 was dat 41 s video, 44 s grafiek of tekst en 26 s alleen kaart op 116 s.

| Render op 1080 × 1920 | Tijd | Hoogste extra geheugen op de machine |
| --- | --- | --- |
| `proef-b`, 28,2 s | 307 s | 5,2 GB |
| `proef-a1`, 22,3 s | 120 s | 4,9 GB |
| `proef-a2`, 10 s | 71 s | 3,5 GB |
| `stijl-b1`, 5 s | 22 s | 2,9 GB |

Versie 1.0 kostte 3,5 s per seconde film. Alles met vier processors en zonder grafische kaart.

Geluid: -14 LUFS, piek onder -1 dBFS, geen verlies in mono. Spraakherkenning verstaat de stem in de volledige mix woord voor woord. De eigen geluiden liggen in de pauzes 15 tot 20 dB onder de stem.

## Hoe het gecontroleerd is

| Manier | Wat |
| --- | --- |
| Gemeten | Duur, luidheid, pieken, mono, overlap van zinnen, verstaanbaarheid met spraakherkenning |
| Losse beelden | Elke scène in meerdere rondes, ook verkleind tot telefoonformaat |
| Opeenvolgende beelden | De overgang van echte naar getekende jaknikker, de afdaling in de grond, de rode vaten, en de duik naar Caracas |
| **Niet gedaan** | Op normaal tempo bekeken of beluisterd. Dat kan hier niet. Vloeiendheid, klank en voordracht zijn dus een verwachting |

Ook de genoemde voorbeelden, zoals Vox en neo, zijn niet bekeken. De principes komen uit algemene kennis.

## Wat in de verbeterronde veranderde

- De kaart klapte bij de duik naar Caracas om van noord naar zuid. A1 snijdt daar nu naar echt beeld, en A2 maakt één doorlopende draai.
- De echte jaknikker viel buiten de uitsnede. Nu staan kop, hoogte en slag van de echte en de getekende pomp gelijk.
- Een bijschrift noemde de luchtbasis La Carlota bij een vuurbal waarvan alleen de stad zeker is. Dat is nu "Caracas".
- De eigen geluiden waren 30 dB te zacht om te horen.
- De stem sprak Maduro uit als "Majuro". Dat zat ook in versie 1.0. De oplossing geldt alleen voor deze scènes, want `config/uitspraak-en.json` is gedeeld met het nieuws.
- "1.1%" in het slotbeeld verborg de put. Het staat nu in de lucht, boven de 17 procent in de grond.

## Creatieve lessen

1. **Bedenk eerst het beeld dat het antwoord is.** Hier was dat: veel rode vaten onder de grond, één erboven. Daarna pas de tekst.
2. **Laat één ruimte het verhaal dragen.** Dezelfde put, pomp en vaten komen terug. De kijker hoeft niet telkens opnieuw te kijken waar hij is.
3. **Ga van echt naar getekend op dezelfde vorm.** Dat geeft de tekening gezag en kost maar één seconde.
4. **Tel met dingen, niet met balken.** Honderd vaten maakt een percentage zonder uitleg begrijpelijk, en maakt voorraad en productie vergelijkbaar zonder ze te verwarren.
5. **Beeldvullend of niet.** Echt nieuwsbeeld wint veel als het het hele scherm krijgt. Zoek daarom eerst naar staand beeld.
6. **Laat voorwerpen het woord uitbeelden.** Bij "short of all three" vallen de pompen stil en gaan de lampen uit.
