# Composities

Een visual bepaalt wat je ziet, een effect waar je naar kijkt en een compositie waar en hoe groot alles staat. De regie bepaalt wanneer en waarom. Dit bestand gaat over de compositie. De visuals staan in `docs/visuals.md`, de effecten in `docs/effects.md` en de smaak in `docs/regie.md`.

Claude kiest de compositie zelf en legt de keuze met een reden vast in het afleveringsbestand. De render kiest nooit iets. Een visual zonder `compositie` staat op de vaste plek van vóór fase 2A.5, zodat eerdere afleveringen gelijk blijven.

## De zestien composities

`node scripts/composities.ts` zet ze op één blad en met `--film` achter elkaar. `--lijst` toont per compositie welke van de 37 visuals erin kunnen.

| Nr | Naam | In het bestand | Kies hem als | Liever niet als | Hoofdvisual | Tweede visual |
| --- | --- | --- | --- | --- | --- | --- |
| C01 | Map only | `kaart` | de kaart de zin helemaal zelf vertelt | de kijker iets of iemand moet zien om het te geloven | Geen. Leg het vast in `alleenKaart` | Geen |
| C02 | Compact lower | `laag` | de kaart en de visual even belangrijk zijn | het beeld de meeste aandacht verdient | Alle 37 | Geen |
| C03 | Large lower | `groot` | je beeld hebt van de gebeurtenis zelf, met veel te zien | de handeling op de kaart in de onderste helft valt | Foto, video | Geen |
| C04 | Center focus | `midden` | één grafiek of tekst even alle aandacht verdient | de kaart op dat moment iets laat gebeuren | Alles behalve personen | Geen |
| C05 | Floating left | `links` | het onderwerp op de kaart rechts ligt | de tekst lang is | Foto, video, portret, tekst | Geen |
| C06 | Floating right | `rechts` | het onderwerp op de kaart links ligt | de tekst lang is | Foto, video, portret, tekst | Geen |
| C07 | Hero portrait | `held` | deze persoon de hoofdpersoon van het bericht is | de persoon alleen iets over het nieuws zegt | Portret met uitknipsel | Geen |
| C08 | Portrait and quote | `portretcitaat` | je iemand met zijn eigen woorden laat zien | de woorden van iemand anders zijn | Portret | Tekst |
| C09 | Dual subject | `tweetal` | twee partijen echt tegenover elkaar staan | de een veel belangrijker is dan de ander | Duo, of twee keer foto, portret of tekst | Hetzelfde soort |
| C10 | Media and detail | `detail` | beeld één kort gegeven nodig heeft | het gegeven over iets anders gaat | Foto, video | Korte tekst, foto |
| C11 | Stacked information | `stapel` | een bron of beeld hoort bij wat je moet onthouden | de kaart op dat moment het verhaal vertelt | Foto, video, tekst, grafiek | Tekst, grafiek |
| C12 | Hero object | `voorwerp` | het nieuws om een voorwerp of toestel draait | hetzelfde voorwerp al op de kaart staat | Object | Geen |
| C13 | Compact video | `compact` | de kaart nu het verhaal vertelt en het nieuwsbeeld door mag lopen | het beeld zelf het nieuws is | Foto, video | Geen |
| C14 | Vertical video | `staand` | je telefoonbeeld of ander staand beeld van de gebeurtenis hebt | het beeld liggend is | Foto, video | Geen |
| C15 | News window | `venster` | er echt nieuwsbeeld is. Verplicht voor elke clip vanaf versie 3 van het format. Zonder `maat` en `plek` staat hij op 72 procent, middenonder | het geen video is | Video | Geen |
| C16 | Side card | `kaartje` | wat iemand zegt of één verhouding naast de kaart staat. Verplicht voor `uitspraak`. Ruim de helft van het scherm breed, met `plek` zoals bij `venster` | de spreker zelf in beeld is | Uitspraak, aandeel | Geen |

Tekst betekent hier uitspraak, quote, post, artikel, document, kerncijfer en kop. Een combinatie die niet kan, wordt al bij het lezen van het bestand geweigerd, met een lijst van composities die wel kunnen.

**Afgeraden, ook al kan het**

- Een lange kop of post in `links` of `rechts`. Boven ongeveer 90 tekens wordt de kaart te hoog.
- Een grafiek in een stapel onder een foto die over iets anders gaat. De kijker telt ze bij elkaar op.
- `held` voor iemand die alleen reageert. De maat zegt dat het verhaal over die persoon gaat.
- Twee keer `stapel` direct na elkaar. Dan leest de film weer als een vast onderste paneel.

## In het afleveringsbestand

```json
{"soort": "portret", "beeld": "wang", "bij": "begin", "naam": "Alexandr Wang",
 "compositie": {
   "vorm": "held",
   "waarom": "Dit bericht gaat over een persoon en bijna niemand kent zijn gezicht",
   "dan": [
     {"bij": "told", "vorm": "portretcitaat", "waarom": "Hij doet een stap opzij voor zijn eigen woorden"},
     {"bij": "Then the", "vorm": "laag", "waarom": "Het lek is een beweging op de kaart"}
   ]
 }},
{"soort": "quote", "bij": "told", "tot": "Then the", "samen": true, "citaat": "Humans are so stupid."}
```

| Veld | Betekenis |
| --- | --- |
| `vorm` | De compositie bij het opkomen |
| `spiegel` | Links en rechts omgedraaid |
| `waarom` | Waarom deze plek en maat, ook ten opzichte van de kaart |
| `dan` | Hooguit vier volgende plekken, elk op een gesproken woord en met een reden |
| `uitzondering` | Alleen bij `venster`: waarom dit venster vaker beweegt of verspringt dan het format toestaat |
| `magBedekken` | Namen op de kaart die bewust achter de visual verdwijnen |
| `samen` | Op de tweede visual. Hij schuift aan in het tweede vak van de hoofdvisual en beweegt daarna mee |

Bij de automatische camera heeft elke hoofdvisual een `compositie`, want de camera rekent met die plek. Kies de compositie bij het verhaal en laat de camera volgen, zie `docs/camera.md`.

## Regels voor maat en beweging

- **Beeld en portretten groeien, tekst niet.** Tekst houdt in elke compositie dezelfde lettergrootte en krijgt alleen een andere breedte. Grafieken schalen hooguit vijftien procent.
- **Tekst verandert tijdens het lezen niet van breedte.** Anders breken de regels opnieuw af. Het schema weigert dat.
- **Eén element, één beweging.** De compositie beweegt het buitenste vlak, het opkomen en weggaan het vlak daarbinnen en een effect alleen het beeld zelf. Ze zitten elkaar daardoor nooit in de weg.
- **Hetzelfde element blijft bestaan.** Een clip speelt door, een markering blijft staan en niets komt opnieuw op.
- **Een verplaatsing duurt 17 frames**, zonder doorschieten, en begint 5 frames voor het woord. In `portretcitaat` wacht de tweede visual tot het portret opzij is.
- **Een plek duurt minstens 0,6 seconde.** Korter leest als onrust.
- **De stapel rekent met de hoogte van de tweede visual.** Een foto loopt er iets onder door, tekst houdt lucht.
- **De ondertitel beweegt nooit mee.** Hij staat altijd op dezelfde hoogte en geen enkele compositie komt eronder.
- Is een portret niet uitgeknipt, dan valt `held` terug op `rechts`. Dat gebeurt altijd op dezelfde manier en de voorcontrole meldt het.

## De kaart beschermen

`src/visuals/kaartruimte.ts` projecteert elke plaats met een naam, elk kaarteffect en elk voorwerp met de echte camera van de film, over de hele tijd dat het te zien is. Een plek moet minstens een seconde vrij te zien zijn, of de helft van zijn tijd als die korter is. Hij mag ook niet eerst langer dan een seconde achter een visual zitten. Anders ziet de kijker pas later waar het nieuws is. Zo valt ook op dat een visual pas na een camerabeweging iets bedekt.

`scripts/overzicht.ts` toont per visual in welke composities hij kan staan en wat hij daar zou bedekken. `render.ts` stopt op een melding met COMPOSITIE.

Zit een compositie in de weg, probeer dan in deze volgorde:

1. Draai `node scripts/camera.ts <naam>` opnieuw. De automatische camera kent de plek en maat van elke compositie over de hele tijd en zet het onderwerp in de vrije ruimte. Lukt dat niet, dan noemt hij de compositie die het beter doet. In een oudere film zonder automatische camera zet je het onderwerp hoger met `hoogte`, bijvoorbeeld 0.17 bij `held` en 0.24 bij `groot` of `stapel`.
2. Spiegel de compositie.
3. Kies een kleinere compositie.
4. Zet de naam in `magBedekken`, alleen als de kijker hem op dat moment echt niet nodig heeft.

Voor lijnen, gebieden en cijfers uit `geo` telt de getekende vorm zelf en niet alleen het middelpunt. Hoeveel er vrij moet blijven, staat onder Controle in `docs/map-effects.md`. Zo'n melding begint met KAART. Een visual boven een geografisch effect heeft daarom altijd een `compositie`.

In de stijl NOS weten ook de namen op de kaart waar de visual staat. Ze wijken uit en mogen lager staan dan vroeger als daar plaats is.

## Kiezen

Beantwoord per inhoudelijk moment deze vragen. De productie staat in de skill.

1. Wat is het belangrijkste onderwerp?
2. Wat moet de kijker nu begrijpen?
3. Is de kaart zelf genoeg? Dan is het C01.
4. Is er een hoofdvisual nodig?
5. Is een tweede visual nodig, of zegt die hetzelfde nog eens?
6. Hoe groot moet het onderwerp zijn? Een gebeurtenis of hoofdpersoon mag groot. Een bron of reactie niet.
7. Welke informatie staat al op de kaart, en aan welke kant?
8. Welke compositie laat het belangrijkste het eerst zien?
9. Moet de compositie op een woord veranderen? Alleen als het onderwerp verschuift, zoals van een persoon naar zijn uitspraak.
10. Hoe sluit dit aan op de vorige en de volgende compositie?

Blijft een beeld relevant voor de volgende zin, laat het dan staan en van plaats veranderen. Gaat de volgende zin over iets anders, haal het dan weg. Staat dezelfde compositie drie keer achter elkaar of is ze meer dan de helft van alle plekken, dan stelt het overzicht een vraag. Een passende herhaling is beter dan afwisseling om de afwisseling. Voor `venster` geldt het omgekeerde. Dat blijft juist zo veel mogelijk op dezelfde plek en in dezelfde maat, en telt hier niet mee. De regels staan in `docs/visual-direction.md` onder Vensters.

## Voorbeelden om van te leren

**Alleen de kaart: Antelope Reef**, in `afleveringen/2026-12-30-week.json` en `-v2`, bericht `rif`. Dit is het referentievoorbeeld voor geografische storytelling. Het werkt om vier redenen.

- De verandering van de plek is zelf het nieuws. Twee satellietbeelden van dezelfde plek zijn het bewijs.
- Elke zin is één handeling. Eerst inzoomen, dan het oude rif, dan het nieuwe eroverheen, dan uitzoomen naar de landen die het opeisen.
- De datums staan groot in beeld, omdat zonder datum niemand ziet wat er veranderde. Zet `heel` aan bij de luchtfoto, dan schuift er nooit een halve datum in beeld.
- Er is geen venster. Elk venster had juist de plek bedekt waar het om gaat.

**Eerst waar, dan wat**, in `-v2`, bericht `vulkaan`. De clip opent klein, zodat je de eilanden met de krater ziet. Hij groeit op "Its fountain", terwijl de camera het eiland erboven zet. In de eerste proef opende de clip groot en zat de vulkaan zes seconden achter zijn eigen beeld. Daar komt de regel over de eerste seconde vandaan.

**Een persoon die plaatsmaakt**, in `-v2`, bericht `meta`. Eerst het portret, dan een stap opzij voor het citaat, klein tijdens het lek en weer groter met het excuus. Omdat citaat en excuus op dezelfde plek staan, zie je het verschil.

**Een beeld dat blijft terwijl het verhaal doorgaat**, in `-v2`, bericht `cacao`. De bonen openen groot, blijven klein naast het satellietbeeld staan en dragen daarna het cijfer.

**Bewust niets veranderd**, in `-v2`, bericht `korea`. De grafiek met de daling bleef op de rustige plek onderin, omdat hij alleen gelezen wil worden.

## Leesbaarheid op een telefoon

- Alle maten zijn beoordeeld op 1080 bij 1920 en op 360 bij 640.
- Tekst blijft links van de knoppen van de apps. Beeld mag tot vlak bij de rand en in C08 mag een schouder buiten beeld vallen.
- Een naam die niet past in een smal vak, krijgt twee regels in plaats van kleine letters. De credit is in een compositie groter dan op de vaste plek.
- De tijd dat tekst of een grafiek beweegt, telt niet mee als leestijd.

## Wat er wordt gecontroleerd

| Controle | Waar | Stopt de render |
| --- | --- | --- |
| Past de visual bij de compositie en is er een reden | Schema | Ja |
| Is een plek op de kaart lang genoeg vrij, ook na een camerabeweging | `kaartruimte.ts`, vóór de render | Ja |
| Duurt elke plek lang genoeg en is er genoeg leestijd | `kaartruimte.ts` en `ritme.ts` | Ja |
| Blijft alle tekst binnen de veilige rand en boven de ondertitel | `Bewaker` in `Visuals.tsx`, in het echte beeld | Ja |
| Ligt de tweede visual nooit over een gezicht, naam of tekst | `Bewaker`, in het echte beeld | Ja |
| Loopt op het scherm echt niets over een naam of getal heen | `schermcontrole.py`, na de render, zie `docs/camera.md` | Nee, `controle.py` keurt de film dan af |
| Vraag over herhaling | `overzicht.ts` | Nee |
| Alle visuals, composities, beeldverhoudingen en beide thema's | `tests/composities.test.ts` | |

## Beperkingen

- De hoogte van tekst en grafieken is vóór de render een schatting. De render meet de echte hoogte en stopt als het niet klopt, maar een stapel kan daardoor een paar pixels meer of minder overlappen dan bedoeld.
- Waar een gezicht zit, wordt geschat uit het uitknipsel. Bij een ongewone houding klopt dat niet altijd.
- Een land uit `uitlichten` dat half achter een foto ligt, geeft een vraag en geen fout. Bij een geografisch effect is het wel een fout.
- In Default wijken de namen op de kaart niet uit voor een visual. Kijk daar extra goed.
- Er zijn hooguit twee visuals tegelijk. Dat is een keuze.
- Een visual zit nooit vast aan een plek op de kaart. Een foto die op zijn echte plek landt, hoort bij fase 2C.

## Teststatus

| Compositie | In een echte aflevering | In de demonstratie |
| --- | --- | --- |
| C01, C02, C03, C06, C07, C08, C11 | Ja, `2026-12-30-week-v2` in NOS | Ja |
| C04 | `2026-12-30-wereldweek`, de roeiboot in Asunción en de vrijgelaten krijgsgevangene | Ja |
| C13, C14 | `2026-12-31-wereldweek`, de bemanning bij Oman, het brandende schip en de vrijgelaten gevangenen, in NOS. Met sneden in `2026-12-31-wereldweek-mvp3`. Ook in `2026-12-17-wereldweek`, met zes keer `compact` en drie keer `staand` | Nee |
| C10 | `2026-12-31-wereldweek-mvp3`, de boot in Asunción met het aantal gezinnen, in NOS | Ja |
| C15 | `2026-12-17-wereldweek-mvp5`, met vier maten en drie plekken, liggend, vierkant en staand. `2026-12-17-wereldweek-mvp5-1`, met de maten van versie 4, de titelbalk en één venster per reeks | Nee |
| C16 | `2027-01-01-wereldweek-mvp6-2` en `2027-01-01-wereldweek-mvp6-3`, met drie instanties, een citaat en een aandeel | Nee |
| C05, C09, C12 | Nog niet | Ja, met materiaal uit eerdere afleveringen |

In Default zijn de composities met tests doorgerekend en in de demonstratie bekeken, maar nog niet in een aflevering gebruikt.
