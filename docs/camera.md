# De automatische camera

De aflevering beschrijft wat de kijker moet zien. Het systeem rekent uit hoe de camera dat het best laat zien. Dit bestand gaat over de camera. Waar een visual staat, regelt `docs/compositions.md`.

## In het kort

1. Laat `camera` in elk bericht leeg. `node scripts/nieuw.ts` doet dat al en zet `"cameravoering": {"versie": 2}` in de aflevering. Vanaf versie 2 gelden ook de vaste plaatsing van namen en getallen en de overgang van satellietbeeld naar kaart. Een film met versie 1 of zonder deze regel houdt zijn eigen beeld.
2. Draai `node scripts/camera.ts <naam>` als kaart, visuals en composities klaar zijn. Zonder stem rekent het met een geschatte klok.
3. Maak de stem en draai het commando daarna opnieuw. Nu telt elk echt gesproken woord.
4. Lees wat er staat. Een FOUT moet weg, een WAARSCHUWING vraagt om kijken en een SUGGESTIE is vrijblijvend.
5. Verandert er daarna iets aan tekst, stem, kaart of beeld, dan stopt de render en vraagt hij om een nieuwe berekening.

De uitkomst staat in het afleveringsbestand, met per shot de reden. De render kiest dus nooit zelf iets en dezelfde invoer geeft altijd dezelfde camera.

## Hoe het werkt

| Stap | Wat er gebeurt | Waar |
| --- | --- | --- |
| Onderwerpen | Namen, landen, geo-effecten, voorwerpen, lijnen en satellietbeelden uit het bericht worden vormen op de bol, elk met een belang en een begin en eind op de klok | `src/camera/onderwerpen.ts` |
| Uitsnede | Per moment wordt berekend welke ruimte vrij is van visuals, kop en strook. Daarin past het systeem de onderwerpen en geeft het elke uitkomst een cijfer van 0 tot 1 | `src/camera/kader.ts` |
| Shotplan | Elk woord waarop iets begint of ophoudt, mag een nieuwe shot starten. Alle verdelingen worden vergeleken en een beweging kost punten, dus de camera vertrekt alleen als het echt iets oplevert | `src/camera/plan.ts` |
| Beweging | De kortste weg over de bol, met een zachte start en landing. Een verre reis zoomt eerst uit. De duur volgt de afstand | `src/kaart/camera.ts` |
| Controle | Meet om de drie frames wat er te zien is, ook onderweg | `src/camera/controle.ts` |

In rust duwt de camera heel licht door en remt hij af voordat hij weer vertrekt. Over een heel shot is dat hooguit vijf procent. In een explainer is het hooguit veertien procent, want een shot duurt daar tot twintig seconden en vijf procent is dan niet meer te zien. Een hele bol draait daarbij door in de richting waarin de camera aankwam, want een stilhangende bol ziet er bevroren uit. Tijdens een vergelijking van satellietbeelden beweegt de camera niet, en golft het water op de kaart zelf duidelijker.

Alles rekent met dezelfde projectie en dezelfde plekken van visuals als de film. Afstanden lopen over de bol, dus de datumgrens en de polen zijn geen uitzondering.

## Wat telt het zwaarst

| Belang | Wat | Eis |
| --- | --- | --- |
| P1 | Waar de zin over gaat: de genoemde plek, de lijn, het vlak | Minstens 75% vrij te zien, elk moment dat de camera stilstaat |
| P2 | Nodig om het te begrijpen: het land eromheen, een eerder genoemde plek, waar een raket vandaan komt | Minstens 40%, anders een suggestie |
| P3 | Context: een groot effectgebied | Mag wegvallen |
| P4 | Versiering | Telt niet mee |

Het belang verandert tijdens het bericht. Komt er een nieuwe kern bij, dan zakt de vorige na 2,5 seconde naar P2. Vertelt een foto of clip verder, dan zakt het vlak eronder ook.

Past niet alles, dan probeert het systeem eerst alles, dan zonder P3, dan met alleen het midden van de grote vormen en als laatste alleen de kern. Het zoomt dus nooit verder uit om bijzaken te redden. Lukt het nog steeds niet, dan staat er welke andere compositie het beter doet.

## De mogelijkheden

Zestien namen, drie technieken. De namen beschrijven achteraf wat een shot doet. Je kiest ze niet.

| Nr | Naam | Techniek | Wanneer | Hoe |
| --- | --- | --- | --- | --- |
| CAM01 | World overview | uitsnede | het verhaal speelt op meer dan één werelddeel | de bol draait tot de onderwerpen aan de voorkant liggen, met de hele aarde in beeld |
| CAM02 | Continent focus | uitsnede | een werelddeel is zelf het onderwerp | de omtrek van alle landen van het werelddeel past in de vrije ruimte |
| CAM03 | Country focus | uitsnede | één land | het land zo groot als de vrije ruimte toelaat, zonder verre eilanden |
| CAM04 | Multiple country focus | uitsnede | twee of meer landen | dezelfde passing over alle landen samen |
| CAM05 | Regional focus | uitsnede | een provincie, grensstreek of ander eigen gebied | een vlak uit een geobestand of een echte cirkel |
| CAM06 | City focus | uitsnede | een stad | de stad op het rustigste punt van de vrije ruimte, met zoveel omgeving dat je ziet in welk land hij ligt |
| CAM07 | Precise location | uitsnede | een gebouw, haven of andere plek met een satellietbeeld eronder | zo dichtbij als het satellietbeeld scherp genoeg is |
| CAM08 | Area focus | uitsnede | een overstroming, brand, krater of ander vlak | de vorm zelf past in de vrije ruimte, met alle meetmomenten samen |
| CAM09 | Connection focus | uitsnede | twee of meer plekken en wat ze verbindt | de lijn met haar boog en beide uiteinden zijn de kern |
| CAM10 | Route overview | uitsnede | een route met begin en eind | de hele lijn telt mee, ook de andere weg |
| CAM11 | Object-aware framing | uitsnede | er beweegt iets op de kaart | voorwerpen, stempels en hun baan nemen ruimte in en tellen mee |
| CAM12 | Visual-aware framing | uitsnede | er staat een foto, clip of grafiek | de echte maat van elke visual over de hele tijd gaat van de vrije ruimte af |
| CAM13 | Comparison framing | beweging | dezelfde plek op twee momenten | één uitsnede voor alle momenten en geen enkele beweging tijdens de vergelijking |
| CAM14 | Progressive geographic focus | shotplan | de stem gaat van groot naar klein | opeenvolgende shots met steeds een kleinere kern |
| CAM15 | Context reveal | shotplan | de stem gaat van een plek naar het grotere geheel | de volgende shot is minstens twee keer zo ruim |
| CAM16 | Continuous reframing | shotplan | een visual groeit, krimpt of verdwijnt | een nieuwe uitsnede vanaf hetzelfde woord, alleen als dat echt iets oplevert |

`node scripts/camerademo.ts` laat ze zien in twaalf situaties die in geen aflevering voorkomen.

## Zelf sturen

Meestal is niets nodig. Kies het lichtste middel dat werkt.

**1. Zeggen wat er te zien moet zijn.** Voor een moment dat het systeem niet uit de inhoud kan halen, zoals een langzame aanloop van werelddeel naar stad.

```json
"camera": [
  {"op": "begin", "toon": {"kern": [{"werelddeel": "Africa"}], "waarom": "De kijker weet eerst op welk werelddeel hij is"}},
  {"op": "called", "eerder": 0.35, "toon": {"kern": [{"land": "Kenya"}], "waarom": "Daarna komt het land in beeld"}},
  {"op": "capital", "toon": {"kern": [{"stad": "Nairobi", "land": "Kenya"}], "erbij": ["Mombasa"], "waarom": "De stad is het eindpunt"}}
]
```

| Veld | Betekenis |
| --- | --- |
| `kern`, `erbij`, `steun` | P1, P2 en P3. Een naam uit het bericht, `{land}`, `{werelddeel}`, `{stad, land}`, `{data}` voor een geobestand of `{plaats, km, naam}` |
| `nabij` | `bol`, `werelddeel`, `land`, `regio`, `stad` of `plek`, als de gewone afstand niet klopt |
| `kantel` | Graden schuin, 0 tot 45. Nodig zodra de kijker een voertuig of gebouw moet herkennen, meestal 25 tot 40. Boven een satellietbeeld alleen als het ver genoeg doorloopt |
| `vergelijk` | De camera staat de hele shot muurvast. Bij twee satellietbeelden gaat dat vanzelf |
| `waarom` | Verplicht |

Beschrijf je één shot, dan beschrijf je ze voor dat bericht allemaal. De eerste begint op `begin`.

**2. Een stand met de hand.** Zet `naar` neer met `handmatig` en een reden van minstens twintig tekens. Het systeem blijft ervan af, de controle niet. Doe dit alleen als de redactie bewust iets anders wil dan het systeem kan zien, of als het aantoonbaar vastloopt. Schrijf het dan in de redactie, want het is een aanwijzing dat er een regel ontbreekt.

## Samen met de compositie

- De camera kent de plek en maat van elke visual over zijn hele weg, ook tijdens een verplaatsing. Daarom heeft bij de automatische camera elke hoofdvisual een `compositie`.
- Eerst kiest Claude de compositie bij het verhaal, daarna volgt de camera. Een foto onderin duwt het onderwerp omhoog.
- Het geluid van een vlucht is bij de automatische camera 30 procent zachter, want de camera vertrekt vlak voor het woord en het geluid valt dus samen met de stem.
- Verdwijnt of krimpt een visual, dan mag de camera de ruimte gebruiken. Hij doet dat op het woord waarop de visual verandert, en alleen als het genoeg oplevert.
- Een ondertitel of label dat verandert, is nooit een reden om te bewegen.
- Horizontaal schuift de camera via zijn middelpunt. De bol draait dan een stukje, want een los horizontaal kader bestaat in deze kaart niet.

## Namen en getallen op de kaart

Namen van landen en plaatsen en de getallen van geo-effecten krijgen samen één plaatsing, vooraf berekend voor de hele film. Dat gebeurt in `src/geo/plaatsing.ts`, met de breedte die de letters echt hebben (`src/lettermaten.json`, gemeten in de browser). De camera rekent met dezelfde maten.

Vanaf versie 10 van het format telt ook waar het label landt. Een naam staat het liefst op zijn eigen land, anders er vlak naast op zee, en anders iets verder weg met een lijn. Een naam die op een ander land valt, kost in de berekening het meest. Kleine landen zoals Qatar krijgen daardoor vanzelf een naam ernaast met een korte lijn. Blijft een naam toch voor meer dan de helft op een ander land liggen zonder lijn, dan volgt een WAARSCHUWING. Haal dan eerst een ander label weg met `tot`, of laat minder landen tegelijk zien.

Elk label houdt één vaste kant van zijn plek, zolang het te zien is. Het verspringt dus nooit, ook niet als de camera beweegt.

| Belang | Wat |
| --- | --- |
| 0 | Het land waar het over gaat, en een getal dat nu wordt uitgesproken |
| 1 | Elke naam en elk getal dat de aflevering noemt |
| 2 | De naam die een gekleurd land vanzelf krijgt |
| 3 | Grijze namen uit de omgeving |

Is er te weinig ruimte, dan gebeurt dit in deze volgorde.

1. Het label gaat naar een andere kant van zijn plek.
2. Het staat iets verderop, met een dunne lijn naar zijn plek. Die lijn loopt nooit achter een ander label door. Ligt een landnaam nog op zijn eigen land, dan is er geen lijn nodig.
3. Het minst belangrijke label wijkt voor de tijd dat het botst. Bij gelijk belang blijft staan wat het laatst genoemd is.
4. De camera telt de ruimte voor de namen mee in zijn uitsnede. Hij zoomt er nooit verder voor uit dan de grenswaarden toestaan.

Een label blijft liever van stippen en van het begin en eind van een lijn af. Begint dezelfde naam meteen opnieuw, bijvoorbeeld met een ander bijschrift, dan houdt hij dezelfde kant.

Koppen, stroken, ondertitels en visuals gaan altijd voor. Tussen twee labels zit 14 pixels, bijna 5 op een telefoon van 360 breed. Als ze elkaar tijdens een beweging even naderen, mag dat 6 worden, anders gaat er iets knipperen.

`node scripts/camerademo.ts --set namen` zet acht moeilijke gevallen op één blad, zoals de Golf, de Benelux, Hormuz en het Ruhrgebied. `tests/naamplek.test.ts` bewaakt ze.

`node scripts/labels.ts <naam>` laat per label de kant, de tijden en de reden van wijken zien. Een FOUT stopt de render. Dan is iets wat de aflevering noemt nauwelijks te lezen. Laat een ander label eerder ophouden met `tot`, kies een andere compositie of haal een naam weg.

## Van satellietbeeld naar kaart

- Een satellietbeeld is alleen te zien zolang het het hele scherm vult. `src/kaart/satellietzicht.ts` rekent dat uit over de echte camerabaan en laat het beeld in 0,45 seconde oplossen, voordat er een rand in beeld komt. Bij het inzoomen gaat het andersom.
- `geodata.py opname` maakt er vanzelf een ruimer beeld van dezelfde opname en dezelfde dag bij, als die verder reikt. Dat ligt eronder, zodat de vlucht langer boven echt beeld blijft. Bij Havana is dat 60 kilometer in plaats van 17. Bij een bestaande opname doet `geodata.py ruim` hetzelfde.
- Houdt de opname op, zoals bij Asunción, dan komt er geen ruimer beeld en neemt de kaart het eerder over. Er wordt niets uitgerekt of aangevuld met een andere dag.
- Een vergelijking van twee dagen verandert niet. De camera staat dan stil en beide beelden hebben hetzelfde vak.

## De grenswaarden

Ze staan op één plek, `GRENS` in `src/camera/soorten.ts`. Pas ze alleen aan met een reden en nooit om één render te laten slagen.

| Waarde | Hoeveel | Waarom |
| --- | --- | --- |
| Bruikbaar veld | x 44 tot 1000, y 160 tot 1410 | Vrij van de knoppen van de apps en van de ondertitel |
| Kleinste kern | 90 pixels, 30 op een telefoon van 360 breed | Kleiner is een vlek en geen land |
| Goed te herkennen | 300 pixels | Vanaf hier zie je de omtrek zonder zoeken |
| Een stad of plek | 260 tot 1100 kilometer breed in Europa, 420 tot 1700 daarbuiten | De landen zijn buiten Europa groter en de kaart heeft er minder detail |
| Dichtst op de kaart | 120 kilometer | Daaronder heeft de vectorkaart niets meer te tonen |
| Satellietbeeld | Hooguit 2,6 keer vergroot, ongeveer 4,15 kilometer breed | Sentinel heeft 10 meter per pixel |
| Klein land | Straal onder 120 kilometer | Telt als plek, zodat de omgeving in beeld komt |
| Land als omgeving | Straal onder 1300 kilometer | Rond Moskou heel Rusland tonen maakt de stad onvindbaar |
| Van land naar stad | Minstens 2,2 keer dichterbij | Anders lijkt er niets te gebeuren |
| Kortste shot | 2,1 seconden, waarvan 1,2 stil | Korter kan niemand plek en ondertitel samen lezen |
| Een bol draait door | 1,4 graad per seconde, hooguit 7 graden per shot | Bij 1 graad bleef het beeld in de Stille Oceaan volgens `beweging.py` nog 1,4 seconde stil. Bij 7 graden blijven de plekken aan de voorkant |
| Rond een satellietwissel | 1 seconde ervoor en erna stil | Een beweging lijkt anders op groei of krimp |

## Wat er wordt gecontroleerd

`scripts/camera.ts --controle` meet ook oude films. `scripts/render.ts` draait dezelfde controle bij elke film met automatische camera.

| Soort | Wanneer |
| --- | --- |
| Fout, de render stopt | De kern is langer dan een seconde niet te zien terwijl de camera stilstaat. De rand van een satellietbeeld is te zien. De camera beweegt rond een satellietwissel. Niets van de kern haalt 90 pixels. De camera maakt een sprong |
| Waarschuwing, zelf kijken | De kern is even deels bedekt. De camera staat te kort stil of vliegt te snel |
| Suggestie | Een omgeving staat half in beeld. Een gekleurd vlak is te klein om iets te zeggen |

### Los gekeken naar het scherm

De controles hierboven rekenen met dezelfde formules als de camera zelf. Daarom kijkt `python scripts/schermcontrole.py <naam>` naar het resultaat. Tijdens een volledige render schrijft de browser per frame op waar elk label, elke kop en elke visual echt staat. Het script beoordeelt die metingen en de beeldpunten van de film, en kent de camera en de plaatsing niet. `controle.py` draait het mee.

| Uitslag | Wanneer |
| --- | --- |
| FOUT | Een naam of getal loopt langer dan 0,2 seconde over iets anders. Tekst is afgesneden of valt buiten beeld. Een label verspringt. De rand van een satellietbeeld is te zien |
| WAARSCHUWING | Minder dan 9 pixels tussen twee labels, een half seconde lang. Een plek ligt achter een beeld terwijl zijn naam er staat. Een label knippert. Een kop of strook raakt een beeld |
| BEWUST | De aflevering noemt het zelf in `magBedekken` |

Wat het niet ziet en een mens dus moet beoordelen: vormen die op de kaart zelf zijn getekend, zoals pijlen, schepen en gekleurde landen, de inhoud van foto's en clips, of een label bij de goede plek staat, en of een beweging prettig en begrijpelijk is. De satellietrand wordt herkend aan licht en structuur. Een heel lichte woestijn of sneeuw kan hij missen.

Een plek die later wel goed staat, maakt een eerdere fout niet goed. De controles van `ritme.ts`, `kaartruimte.ts` en `src/geo/controle.ts` bestaan ernaast en zijn niet versoepeld.

## Zien waarom de camera daar staat

`node scripts/render.ts <naam> --beelden 4.3,17 --diagnose` legt de uitleg over het beeld. Het werkt alleen met `--beelden`. Een film blijft dus schoon.

| Teken | Betekenis |
| --- | --- |
| Groen vlak | De vrije ruimte waar de kern in staat |
| Oranje arcering | Bezet door een visual, de kop of de strook |
| Paars vlak | De ondertitel |
| Blauwe streepjes | Het bruikbare veld |
| Kring met P1 of P2 | Een onderwerp, met het deel dat vrij te zien is en de maat in pixels |
| Blauw kruis | Het midden van het scherm |
| Balk onderin | De mogelijkheden, de stand, het oordeel, de reden en elk conflict |

## Wat er niet kan

- De camera draait niet om zijn as en kantelt alleen licht als er een voorwerp op de kaart beweegt. Dat is te weinig om een bus of fabriek te herkennen. In `2026-12-17-wereldweek-mvp5` staat daarom in twee berichten een stand met de hand, met een kanteling van 40 en 48 graden. In `2026-12-17-wereldweek-mvp5-1` ook.
- Hij volgt geen rijdend schip of vliegtuig. De hele route blijft in beeld. Volgen is fase 2C.3.
- Tegengestelde kanten van de aarde passen niet samen op één bol. Dan komt er een fout en is een tweede shot nodig.
- Bij een satellietbeeld zonder genoemde plek kiest hij het midden van de opname. Noem in dat geval een plek of gebied.
- Bij heel veel plaatsen dicht op elkaar valt er een naam weg. Van twaalf steden in het Ruhrgebied staat Gelsenkirchen er maar 1,8 seconde.
- Een getal bij een plek die achter een visual verdwijnt, verdwijnt mee. Het schuift niet naar een andere plek op het scherm.
- Delen die ver van een land liggen, zoals Alaska en Spitsbergen, tellen niet mee in de uitsnede van dat land.
- Of een beweging mooi is, meet het systeem niet. Bekijk de film.

## Hoe volgende fasen aansluiten

| Fase | Wat het kan gebruiken |
| --- | --- |
| 2C.2 Beeld vast aan een plek | De plek van elk onderwerp per frame, en de vrije ruimte ernaast |
| 2C.3 Camera die volgt | Een onderwerp dat beweegt. Het shotplan krijgt dan een rij standen in plaats van één |
| 2C.4 Kaart wordt grafiek | De maat en plek van een gebied op het moment van de overgang |
| 2C.5 tot en met 2C.7 De 3D-wereld | Dezelfde lens, de kanteling en draaiing van een stand en de regel dat een laag verdwijnt voordat zijn rand in beeld komt. Zie `docs/3d-wereld.md` |
| 2C.8 Visuele regie | Het cijfer per shot. Daarmee zijn composities te vergelijken voordat er een beeld is gerenderd |

## Teststatus

Getest op 31 december 2026 met `2026-12-30-wereldweek-v4` en `-v5` en met `scripts/camerademo.ts`, ook met de tien moeilijke labelsituaties van `--set labels`. Verslag in `docs/praktijktest-2c1-2026-12-30.md`. Automatische tests in `tests/camera.test.ts` en `tests/labels.test.ts`.
