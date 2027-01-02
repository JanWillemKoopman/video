# Samenvoeging van The World This Week 6.3 en The World Explained 1.3

**Historisch** verslag, geen regel. Gemaakt op 2 januari 2027. Wat nu geldt, staat in `CLAUDE.md` en `docs/ontwikkeling.md`.

Beide formats staan op `main`. Geen aflevering, stem, ondertitel of tijdlijn is veranderd, en van geen van beide kanten is een bestand vervallen.

## 1. De situatie vooraf

| | Commit |
| --- | --- |
| `main` vóór de integratie, tevens MVP 6.3 | `fb59aa0a1078c35e736d0d47b813868e2adc5615` |
| The World Explained 1.3, tak `claude/explainer-1-0` | `881bbfc641b173fb156866c31764dc0b1eaed5ca` |
| Gemeenschappelijke voorouder | `ccc7bf78d4b65e60763ebb488d47a8450c566b00` |
| Merge van beide | `8fc114f0172340b48c87a371bf2a3c34509141cb` |

`main` lag tien commits voor op de voorouder, de explainer negen. Er was nooit iets samengevoegd of overgenomen. `main` wijzigde 147 bestanden, de explainer 158, en 18 bestanden waren door beide gewijzigd.

Eén andere tak is nog niet samengevoegd: `claude/graphics-library-1-0`, met [een open verzoek](https://github.com/janwillemkoopman/video/pull/3) dat op het oordeel van de gebruiker wacht. Die is niet aangeraakt.

## 2. Wat erbij kwam

Op `main`: de films in `src/atelier/`, stijl B3, versie 101 en 102 van de explainer, de keuze tussen de formats, de skill `nieuwe-explainer`, de documentatie, `2027-01-01-explainer-venezuela` en `explainer-venezuela`, en `three` 0.188.0. Voor de explainer: alles uit MVP 6 tot en met 6.3, waaronder 37 visuals, 16 composities, uitspraakkaarten, maatklassen en woordgroepen. Andere pakketten zijn niet bijgewerkt.

## 3. De zes conflicten in Git

| Bestand | Wat `main` deed | Wat de explainer deed | Oplossing | Bevestigd door |
| --- | --- | --- | --- | --- |
| `scripts/render.ts` | Las de tijdlijn later, met een duidelijke melding als de stem ontbreekt | Voegde `--opening` toe voor versie 101 | Beide. Het lezen blijft op de nieuwe plek van `main` | Renders van beide formats |
| `scripts/bronnenlijst.ts` | Kop uit `schermkop` | Datum van de gebeurtenis is niet verplicht en een tabel met beweringen | Beide | Typecontrole, tests |
| `docs/map-effects.md` | Nieuwe afleveringen in twee statusregels | Een explainer in dezelfde regels | Beide, en de lijsten zijn vervangen door één voorbeeld, zie 4 | `tests/geo.test.ts` |
| `docs/roadmap.md` | MVP 6 tot en met 7 | Een rij en een hoofdstuk voor de explainer | Het traject van de explainer staat nu in `docs/roadmap-explainer.md` | `tests/wegwijzer.test.ts` |
| `CLAUDE.md` | Ingekort tot een wegwijzer | Uitgebreid met de keuze van het format en alle explainerbestanden | De korte versie, met per format een eigen deel. De code en opdrachten van de explainer staan in `docs/ontwikkeling.md` | `tests/wegwijzer.test.ts` |
| Skill `nieuwe-aflevering` | Herschreven en ingekort | Eerst het format kiezen | De korte versie, met de keuze als eerste regel en `--opdracht` bij `scripts/nieuw.ts` | `tests/wegwijzer.test.ts`, praktijkproef |

Er was geen conflict in kleuren, letters, geluid of pakketten.

## 4. Wat Git niet zag

| Probleem | Oplossing |
| --- | --- |
| De instructies van `main` zeiden dat de explainer op een eigen tak stond | Aangepast, en een test weigert die zin voortaan |
| De render op GitHub en de skill zochten de nieuwste aflevering op `soort`. Versie 101 van de explainer heeft ook `soort` nieuws en kon dus als nieuwste nieuwsfilm gelden | Ze kijken nu ook naar `formaat`, met een test |
| "Maak een video over het nieuws rond Venezuela" werd zonder vraag een nieuwsaflevering | Geeft nu één korte vraag |
| "Maak een wereldnieuwsvideo" werd niet herkend | Herkend |
| Een verzoek om een component, een fout of een bestaande film kon een hele productie starten | Het antwoord is nu `geen`, met de weg naar het goede document. Beide startscripts weigeren zo'n opdracht |
| De explainer telde 36 visuals en 15 composities, `main` 37 en 16 | De telling van `main`, en de stand in de roadmap is opnieuw geteld |
| Eén test van de explainer faalde al in de vastgelegde tak: `filmoplevering.py` ontbrak in een lijst met uitzonderingen. Het verslag van 1.3 noemde ten onrechte 233 geslaagde tests, het waren er 232 | Lijst aangevuld |
| De volledige lijst met afleveringen per geografisch effect stond met de hand in `docs/map-effects.md`, afgedwongen door een test. Elke nieuwe aflevering op een eigen tak zou daar botsen | Het document noemt een voorbeeld. De test controleert nog steeds of de genoemde film het effect gebruikt en of de status klopt, en noemt bij een fout de volledige lijst |

## 5. Gedeeld en eigen

De volledige tabellen met componenten, ontwerpwaarden en waar je ze verandert staan in `docs/ontwikkeling.md`, onder De twee formats. Kort:

- **Gedeeld:** kleuren, letter, ondertitel, zones, water en land in `src/themas/nos/tokens.ts`, de atlas, de stemmen, ORBIT en de regels voor bron en toestemming.
- **Alleen nieuws:** alles in `config/format.json`, de kaart over het hele scherm, de camera, vensters, voorwerpen en uitspraakkaarten.
- **Alleen explainer:** alles in `config/explainer.json` en `src/atelier/`.
- De explainer leest van het nieuws en nooit andersom. Een wijziging aan de explainer kan het nieuws dus niet raken. Een wijziging aan een gedeelde merkwaarde raakt beide, en `tests/scheiding.test.ts` stopt dan.
- Er is geen ontwerpwaarde gelijkgetrokken. De waarden in `tokens.ts` waren op beide takken al gelijk.

## 6. Nulmeting

| | `main` | Explainer | Samen |
| --- | --- | --- | --- |
| `npm ci` | 8,5 s | 8,5 s | goed |
| Typecontrole | 0 fouten | 0 fouten | 0 fouten |
| Tests | 228 van 228 | 232 van 233 | 287 van 287 |
| Lintregels | bestaan niet | bestaan niet | bestaan niet |

186 tests stonden op beide takken, 42 alleen op `main` en 47 alleen bij de explainer. Geen ervan is vervallen. Drie tests met een oud aantal in de naam (36 visuals, 15 composities, drie sneden) bestaan in de versie van `main` (37, 16, vier). Aangepast zijn `tests/film.test.ts` en `tests/geo.test.ts`, met de reden in tabel 4, en `tests/wegwijzer.test.ts`, die nu beide skills bewaakt. Nieuw is `tests/scheiding.test.ts`.

## 7. Berekende uitvoer

Alle 34 afleveringen zijn volledig doorgerekend: schema, format, plan, camerapad, geluid, ritme, compositie, kaart, labels en metingen.

- **33 nieuwsafleveringen, 380 uitkomsten: 0 verschillen** met `main`.
- **`2027-01-01-explainer-venezuela`, 15 uitkomsten: 2 verschillen** met de explainertak. De regiemeting heeft velden erbij die `main` toevoegde, en één label kreeg het veld `lijn`. In de 12 vergeleken beelden is er niets van te zien.
- **`explainer-venezuela`:** tijden, ondertitels, keuring en meting gelijk.

## 8. Gerenderde beelden

Vóór en na zijn op dezelfde machine gemaakt, met dezelfde bronbestanden en tijden. De vergelijking telt elke afwijkende pixel, zonder marge.

| Wat | Films | Beelden | Pixel voor pixel gelijk |
| --- | --- | --- | --- |
| The World This Week MVP 6.3, op volle maat | 1 | 25 | 25 |
| Eerdere nieuwsafleveringen, halve maat | 24 | 72 | 72 |
| The World Explained 1.3, op volle maat | 1 | 33 | 33 |
| Explainer 1.0 | 1 | 12 | 12 |
| Proefscènes 1.1 en 1.2, met stijl B1, B2 en B3 | 6 | 15 | 15 |
| **Samen** | **33** | **157** | **157** |

Acht van de 33 nieuwsafleveringen hebben geen vastgelegde stem en zijn niet gerenderd. Die zijn alleen doorgerekend.

**Bewegende fragmenten.** Van beide formats zijn twee fragmenten vóór en na gerenderd, samen 36 seconden en 1080 frames. Het geluid is gelijk. De beelden zijn dat niet bit voor bit: in 577 frames wijken pixels af, gemiddeld hooguit 1,6 van de 255 stappen. Dat komt niet door de samenvoeging:

| Fragment | Vóór tegen na | Vóór tegen vóór, zelfde code |
| --- | --- | --- |
| Nieuws, 0 tot 9 s | 135 frames anders, gemiddeld hooguit 0,20 | 161 frames anders, gemiddeld hooguit 0,27 |
| Explainer, 55 tot 63 s | 152 frames anders, gemiddeld hooguit 1,61 | 167 frames anders, gemiddeld hooguit 1,87 |

Twee renders van dezelfde code verschillen dus meer dan vóór en na. Zeventien van de afwijkende momenten zijn daarna als los beeld op volle maat vergeleken, en die zijn alle 17 gelijk. Het totaal komt daarmee op 174 van 174 losse beelden. Een filmreeks is in dit systeem dus niet bit voor bit te herhalen, en dat was vóór de samenvoeging ook al zo. Waardoor precies is niet uitgezocht.

**Testbeelden in het nieuws.** De nieuwsclips van MVP 6.3 staan niet in git en zijn hier niet aanwezig. Voor MVP 6.3, 6.2 en 5.3 zijn vaste testbeelden in de vensters gezet, in vóór en na dezelfde. De andere afleveringen toonden in beide versies een proefvenster. Plek, maat, kader, labels en gedrag van de vensters zijn dus vergeleken, de echte nieuwsbeelden niet. Voor de explainer waren alle clips er wel.

## 9. Geluid en tijden

| Gemeten | Uitkomst |
| --- | --- |
| Vastgelegde stem van 26 afleveringen, na terugzetten | Byte voor byte gelijk |
| Woordtijden, ondertitelbestand en opname van elke aflevering met een stem | Gelijk |
| Gemengd geluid van 24 nieuwsafleveringen, met ORBIT, accenten en testgeluid | Byte voor byte gelijk |
| Gemengd geluid van `explainer-venezuela` | Byte voor byte gelijk, -14,1 LUFS en piek -1,7 dBFS |

Niemand heeft de films beluisterd. Er is geen stem opnieuw gemaakt.

## 10. Twee proeven vanuit een schone kopie

Twee onafhankelijke sessies kregen een verse kopie van GitHub en alleen de ene zin van de gebruiker, met als grens een fragment van 10 tot 15 seconden.

| | The World This Week | The World Explained |
| --- | --- | --- |
| Opdracht | "Maak een nieuwe aflevering van The World This Week." | "Maak een aflevering van The World Explained over hoe een kerncentrale werkt." |
| Gekozen format | `news` | `explainer` |
| Vanzelf goed ingevuld | Formaat 10, vier berichten, stijl NOS, Fenrir, ORBIT, opening `titel`, 88 tot 90 seconden | B3, Fenrir, ORBIT, slotzin, volgknop, ondertitel, 60 tot 120 seconden |
| Gelukt | Nieuw bestand, één uitgewerkt bericht, proefvensters en een fragment van 14,0 s uit MVP 6.3 | Script, stem, geluid, een nieuw 3D-voorwerp en een fragment van 14,5 s |
| Niet gedaan | Stem en camera op de nieuwe aflevering. Die vragen vier volledige berichten, en dat was de productie zelf | Onderzoek, nieuwsbeeld en een hele film |
| Publicatieblokkade | Getest in de automatische tests | Weigerde met vijf fouten |

**De proeven raken elkaar niet.** Hun nieuwe bestanden zijn samen in één kopie gezet. Er is geen bestand dat beide wijzigen. Met de explainer erbij slagen alle tests. Met de half ingevulde nieuwsaflevering erbij keuren drie tests precies dat bestand af, zoals bedoeld.

**Wat de proeven vonden en wat hersteld is:**

- De formatkeuze is de eerste stap, maar faalde vóór `npm ci`. Ze gebruikt nu geen pakketten meer, met een test.
- De skill `nieuwe-explainer` miste `requirements-kaart.txt`. In een echt lege omgeving stopte `scripts/film.ts` daarop. Hersteld, met een test op beide skills.
- `docs/video-first.md`, `docs/regie.md` en `docs/explainer-regie.md` lazen alsof vensters en kaartrollen van het nieuws ook voor een explainer gelden. Nu staat er precies welke delen gelden.
- De opties van `scripts/render.ts` voor een kleine proef en de drie falende tests bij een halve aflevering staan nu in `docs/ontwikkeling.md`.

Wat al in versie 1.3 zat en buiten deze opdracht valt, staat in `docs/roadmap-explainer.md`.

**Grens van de proeven.** Beide sessies hadden ook een oudere `CLAUDE.md` in hun geheugen staan, al volgden ze die uit de kopie. En de kerncentrale is het vaste voorbeeld in onze documentatie, dus die proef was makkelijker dan een onbekend onderwerp.

## 11. Efficiëntie

| | `main` vóór | Explainer vóór | Nu |
| --- | --- | --- | --- |
| `CLAUDE.md` en de nieuwsskill, tekens | 22.454 | 63.231 | 24.462 |
| `CLAUDE.md` en de explainerskill, tekens | | 37.586 | 16.403 |
| Code in de bundel van de explainer | | 24,29 MB, met three.js | 24,32 MB, met three.js |
| Code in de bundel van het nieuws | 25,88 MB, zonder three.js | | 25,91 MB, zonder three.js |
| Twee beelden van het nieuws, tijd en piekgeheugen | 27 s, 2,99 GB | | 31 s, 2,83 GB |
| Twee beelden van de explainer, tijd en piekgeheugen | | 19 s, 2,88 GB | 22 s, 3,03 GB |

Tijd en geheugen zijn één keer gemeten op vier kernen, zonder andere taken. Verschillen van een paar seconden vallen binnen de normale spreiding. De installatie duurde overal ongeveer negen seconden. Het nieuws laadt de 3D-code niet.

## 12. Minder botsingen

De meeste botsingen zaten in vier gedeelde tekstbestanden. Daarom heeft de explainer nu een eigen roadmap, staan zijn code en regels in eigen documenten, zijn de lijsten met afleveringen weg en is `CLAUDE.md` een korte wegwijzer. Een nieuwe explainer schrijft één regel in `src/atelier/films/register.ts`, dus twee explainers tegelijk kunnen daar nog botsen. Dat blijft ook zo bij gedeelde code zoals `src/aflevering.ts` en `scripts/render.ts`.

## 13. Beperkingen

- Vergeleken zijn losse beelden en korte fragmenten, geen volledige films.
- De formatkeuze is getest met voorbeeldzinnen en twee onafhankelijke sessies. Hoe een andere sessie elke zin opvat, is daarmee niet bewezen.
- Een volledige zelfstandige productie vanaf deze `main` is nog niet gedaan. Dat zijn MVP 7 en Explainer 2.0.
- Een 3D-vorm uit `b3/` is niet rechtstreeks op de nieuwskaart te gebruiken. De twee tekenen met een andere techniek.
- De tak `claude/graphics-library-1-0` heeft vier bestanden uit `src/atelier/b3/` overgenomen. Bij het samenvoegen moeten die weer naar het origineel wijzen.
- GitHub weigerde tags vanuit deze omgeving. De commits hierboven zijn de vaste verwijzing.

## 14. Herstelplan

Alleen uitvoeren na een concrete aanleiding en met toestemming van de gebruiker.

1. Zoek op `main` de mergecommit "The World Explained 1.3 samen met The World This Week MVP 6.3" met `git log --merges --first-parent`.
2. Draai haar terug op een eigen tak, met behoud van de geschiedenis:

```bash
git switch -c herstel-integratie origin/main
git revert -m 1 <mergecommit>
```

3. Controleer dat `git diff fb59aa0` alleen werk van ná de integratie toont. Draai `npm ci`, `npx tsc --noEmit` en `npm test` (228 tests bij `fb59aa0`) en render één beeld van MVP 6.3.
4. Voeg die tak samen met `main`. De explainer blijft op `claude/explainer-1-0` staan.
5. Wil je de explainer later terug, draai dan eerst de revert zelf terug. Opnieuw samenvoegen alleen is niet genoeg, want Git ziet die commits al als samengevoegd.

## 15. Status in Git

De integratie staat op `claude/integratie-news-explainer-1-3` en is met een gewone mergecommit op `main` gezet. Er is niets geforceerd en geen geschiedenis herschreven. De takken `claude/explainer-1-0` en `claude/graphics-library-1-0` en alle andere zijn blijven staan. De mergecommit op `main` vind je met de opdracht onder 14.
