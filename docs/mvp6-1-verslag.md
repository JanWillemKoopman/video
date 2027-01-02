# MVP 6.1, visueel vertellen met de wereldkaart

> **Historisch**. Dit is een verslag of voorstel van toen en geen regel. Wat nu geldt, staat via `docs/productieformat-the-world-this-week.md`.

Gemaakt op 1 januari 2027, afgerond op 2 januari. De aflevering is `2027-01-01-wereldweek-mvp6-1`, over dezelfde week en dezelfde vier berichten als MVP 6 (`2027-01-01-wereldweek`). De zinnen, feiten en bronnen staan in `redactie/2027-01-01-wereldweek-mvp6-1.md`, de gebruikte voorwerpen in `redactie/2027-01-01-wereldweek-mvp6-1-kaartmiddelen.md` en de inventarisatie in `docs/mvp6-1-inventarisatie.md`.

**Het oordeel.** De kaart vertelt nu in elk bericht een deel dat de stem of de clips niet laten zien. Dat kostte aandeel nieuwsbeeld: van 68 naar 54 procent, net onder de richtlijn van 55. Het zwakste kaartmoment is het bezoek aan Teheran.

**Hoe dit is beoordeeld.** De film is niet op normaal tempo afgespeeld en het geluid is niet beluisterd. Het beeld is bekeken als stilstaande beelden, één tot vijftien per seconde, op 270 tot 360 pixels breed. Geluid, timing en overlap zijn gemeten.

## Meting

| | MVP 6 | MVP 6.1 |
| --- | --- | --- |
| Hele film | 94,1 s | 95,2 s |
| Cuba | 25,5 s | 25,4 s |
| Iran | 25,9 s | 26,7 s |
| Libanon | 19,7 s | 19,8 s |
| Oekraïne | 18,1 s | 18,5 s |
| Outro | 5,0 s | 4,8 s |
| Woorden van de nieuwslezer | 184 | 195 |
| Spreeksnelheid nieuwslezer | 158 per minuut | 161 per minuut |
| Echte video in de nieuwstijd | 68% | 54% |
| Videofragmenten | 17 | 16 |
| Originele uitspraken | 2 | 2 |
| Camerabewegingen | 12 | 16 |
| Locatiemarkeringen | 17 | 15 |
| Tekstlabels | 10 | 17 |
| Lijnen en verbindingen | 4 | 5 |
| Geografische datavisualisaties | 1 | 1 |
| Inhoudelijke kaartanimaties | 4 | 11 |
| Geografische reconstructies | 2 | 4 |
| Geografische verklaringen, niveau 2 en 3 | Niet vastgelegd | 66,8 s |
| Bewegende grafische objecten | 11 | 29 |
| Soorten bewegende objecten | 3 | 5 |
| Kaart legt alleen uit | 24,4 s | 41,5 s |
| Kaart en video leggen samen uit | 37,3 s | 25,4 s |
| Langst niets inhoudelijks op de kaart | 9,2 s | 9,1 s, tijdens de uitspraak van de minister |
| Bewegende formaatwisselingen van het venster | 0 | 0 |
| Bewegende positiewijzigingen van het venster | 0 | 0 |
| Fouten in de filmcontroles | 0 | 0 |
| Waarschuwingen op het scherm | 1 | 2 |
| Waarschuwingen van de camera | 0 | 1 |
| LET OP over de beeldverdeling | Niet opnieuw geteld | 2 |
| Geslaagde tests | 189 van 189 | 201 van 201 |
| Rendertijd | 348 s | 362 s |
| Geheugengebruik | Niet gemeten | Niet gemeten |
| Productietijd | Niet vergelijkbaar, met nieuwsonderzoek | 66 minuten tot de definitieve film, met de bouw van code en documentatie |
| Tokenverbruik | Niet beschikbaar | Niet beschikbaar |

**Hoe het is gemeten.** `scripts/regie.ts` leest beide afleveringsbestanden met dezelfde code. Een inhoudelijke kaartanimatie is een voorwerp of effect waarin iets verandert dat bij het nieuws hoort. Camera, gekleurd land, stip en naam tellen niet mee. Elk los voorwerp dat zich verplaatst, telt als bewegend object, dus veertien bussen zijn er veertien. De stilstaande drones, de werf, de toren en de versperring tellen daar niet bij. "Kaart legt alleen uit" is tijd op rol hoofdrol of steun zonder videovenster. De spreeksnelheid is het aantal woorden gedeeld door de tijd waarin de nieuwslezer spreekt. De rendertijd hangt af van wat er verder op de computer draait.

**De waarschuwingen.** De naam `Havana` dooft twee keer 0,2 seconde. De eerste keer verandert het onderschrift, de tweede keer schuift de naam als het venster verdwijnt. Dat laatste zat ook in MVP 6. `Beiroet` staat 1,1 seconde deels achter de kop. Het beeldaandeel is 54 procent en de eerste clip van Iran komt na 3,3 in plaats van 3 seconden.

## Wat de eerste render nog liet zien

De eerste volledige render haalde alle controles vóór de film en toch zaten er vier fouten in. De les is dat een hele film op telefoonmaat bekijken nodig blijft.

| Fout | Oplossing |
| --- | --- |
| Werf en Azaditoren hingen reusachtig over de draaiende bol | Ze verschijnen na de aankomst. `src/objectcontrole.ts` keurt dit nu af |
| Eén drone sloeg ver van Kyiv in | `spreidingDoel`. Meer dan 100 kilometer ernaast is nu een fout |
| Een auto reed door de versperring | De file remt ervoor en rijdt nooit terug |
| Een verwijzing naar een geschrapt woord stopte de render na vijf minuten | `scripts/render.ts` controleert dat nu vooraf |

## De vragen van de gebruiker

1. **Aantrekkelijker dan MVP 6?** Ja, naar mijn oordeel. Vooral Iran en Oekraïne hebben nu een eigen beeld om te onthouden.
2. **Vertelt de kaart meer?** Ja. Wat de drones met afstand te maken hebben, waarom Hormuz telt en wat vóór en tijdens het bestand gebeurde, staat nu op de kaart.
3. **Top drie.** De gevangenenruil met veertien bussen, de tankers door de Straat van Hormuz en de versperring op de weg naar het vliegveld.
4. **Wat voegt weinig toe?** De Azaditoren. Hij maakt Teheran herkenbaar en legt verder niets uit. Ook de stempel `NOTHING IMMINENT` herhaalt de stem.
5. **Wat zou ik verwijderen?** De vijf vliegtuigen naar Teheran. Ze zijn licht op licht, staan dicht bij elkaar en zeggen hetzelfde als de lijnen. Lijnen met namen zijn genoeg.
6. **Drukker?** Iets. Er zijn vier camerabewegingen en zeven tekstlabels meer. De vensters bewegen niet en bij beide uitspraken en de thuiskomst is de kaart stil. Het einde van Iran is het drukst.
7. **Herkenbaar op telefoonformaat?** Bijna alles. De werf, drones, tankers, bussen en versperring wel. De auto's zijn klein en vooral te begrijpen door de versperring. De vliegtuigen zijn matig. De toren kent een jonge kijker vooral door het bijschrift.
8. **Verhouding video en kaart?** Goed voor deze week, op de ondergrens. Minder video zou ik niet doen.
9. **Wat werd niet benut?** Voertuigen in groepen, de tanker, gebouwen, de blokkade in `reis`, de datum in `reconstructie` en een schuine camera.
10. **Waarom niet?** Vooral door de volgorde. Eerst werden clips gezocht en daarna pas de kaart. De lijst met voorwerpen stond in de code en niet in de werkwijze. De techniek kwam op de derde plaats.
11. **Nieuw gebouwd.** `vleugeldrone`, `touringcar`, `versperring`, `werf`, `azadi` en de stippelrand `ongeveer`. Daarnaast `bijschrift` en de controle op voorwerpen.
12. **Verbeterd.** Stempels met de spreker, `straal` als meetlijn, `reis` met een file, `aanval` op één plek, satellietbeeld bij een schuine camera en de keuze van de camerakanteling.
13. **Journalistiek opgelost.** Vraag en antwoord bij Trump gaan over hetzelfde. Het oordeel van de CIA heet via Amerikaanse media. De kring van tien kilometer leek op een getroffen gebied en is een lijn geworden. De zes burgerdoden zitten erin. Vóór en tijdens het bestand zijn uit elkaar gehaald. Alle partijen hebben dezelfde kleur.
14. **Wat onzeker blijft.** Herkomst en datum van de brandende tanker, de precieze plek bij Beiroet, één woord van Trump, de vertaling uit het Farsi, het bereik van de drones en de onafhankelijke bevestiging van de zes doden.
15. **Zonder geluid te begrijpen?** Grotendeels. Het Iraanse bericht is de zwakste schakel, want het blijven drie gebeurtenissen.
16. **Alleen met de stem?** Grotendeels. Een lezer zonder voorkennis miste wat Hezbollah is, welke vijf landen komen en wie de school raakte. De verbeterde tekst is niet opnieuw getoetst.
17. **Render en geheugen?** De film duurde 14 seconden langer om te maken, bij 32 frames meer. Dat verschil is klein. Geheugen is niet gemeten.
18. **Extra werk per aflevering?** Dat is een verwachting en geen meting: het visuele plan, een extra ronde stilstaande beelden en soms één nieuw voorwerp. De eenmalige bouw valt weg.
19. **Blijvend vastgelegd?** Ja. Zie hieronder.
20. **Met één korte opdracht?** De instructies en controles staan klaar. Of een nieuwe sessie ze goed gebruikt, is nog niet getest.
21. **Eerdere afleveringen ongewijzigd?** Ja. Hun bestanden zijn niet aangeraakt. Van MVP 4, 5.3 en 6 zijn samen 22 stilstaande beelden met de oude en de nieuwe code gemaakt, en die zijn pixel voor pixel gelijk. Hele films zijn niet opnieuw vergeleken.
22. **Explainer onafhankelijk?** De nieuwe regels gelden alleen voor een format met een blok `kaart`, en dat heeft de explainer niet. Beide branches raken wel dezelfde gedeelde bestanden.
23. **Als eindregisseur.** Het einde van Iran rustiger, de auto's groter en in Cuba een seconde meer ruimte na Trumps `No`.
24. **Redenen om nog niet te mergen?** Ja, twee. De gebruiker heeft de film nog niet beoordeeld. `claude/explainer-1-0` botst al met deze branch in `docs/map-effects.md`, en raakt ook de camera en het thema.
25. **Klaar voor een nieuwe praktijktest?** Ja, na het oordeel van de gebruiker. Die test moet vraag 18 en 20 beantwoorden.

## Blijvend vastgelegd

| Wat | Waar |
| --- | --- |
| Het visuele plan vóór het zoeken naar clips | `docs/visual-direction.md` en de skill |
| Drie niveaus van kaartgebruik | `docs/visual-direction.md`, `regieplan.niveau` |
| Voorwerpen, met waar ze bij passen en wat ontbreekt | `docs/kaartobjecten.md` |
| Hoe zeker iets is, zichtbaar in beeld | `docs/map-effects.md`, `bijschrift` en de stempel |
| Richtlijnen voor aantallen, zonder quotum | Versie 8 in `config/format.json` |
| Maat, vrij zicht, aankomst, inslag en varen over water | `src/objectcontrole.ts` |
| Aparte telling per soort kaartgebruik | `scripts/regie.ts` |
| Tests | `tests/kaartvertelling.test.ts` |
