# Regie van een explainer

Hoe de uitleg in beeld komt. Maten, vensters, kaartrollen en kaartanimaties staan in `docs/visual-direction.md`, de smaak in `docs/regie.md`. Hoe een explainer eruitziet, staat in `docs/explainer-stijl.md`. Hier staat alleen wat bij een explainer anders is.

**De norm.** De kijker begrijpt iets doordat hij het ziet. Vraag bij elk beeld: wat weet hij hierna dat hij zonder dit beeld niet wist?

## Kies per gedachte de vorm

| De gedachte | Eerste keus | Kijk ook naar |
| --- | --- | --- |
| Hoe ver, hoe dichtbij, hoe groot | Kaart met `reis` abstract, `straal` of `vergelijk` | `schaal` |
| Wie heeft het meeste | `waarden` op de kaart, of `ranglijst` | `aandeel` als één land een groot deel heeft |
| Twee dingen die je door elkaar haalt | `versus`, na elkaar opgebouwd | `gegevens` op de kaart met dezelfde cijfers |
| Hoe het veranderde | `trend`, met een woord per omslag | `groei` bij twee metingen |
| In welke volgorde | `tijdlijn`, of `reconstructie` op de kaart | `reisroute` |
| Hoe iets werkt | `object` met labels, of voorwerpen die na elkaar op de kaart komen | `netwerk`, `geldstromen` |
| Wat er letterlijk staat of gezegd werd | `document`, `quote`, of de spreker zelf | `artikel` |
| Wie dit zijn | `portret` of `duo` | De persoon in een clip |
| Wat het met mensen deed | Echte video | Foto |
| Hoe de plek eruitziet, of veranderde | `satelliet` | Video van bovenaf |
| Wat er kan gebeuren | `scenario` | Een zin met alleen de kaart |

Kies er één. Past niets precies, kies dan de eenvoudigste vorm.

## Bouw op

De kaart loopt door over de grens van een hoofdstuk. Gebruik dat.

- **Wat blijft staan, schrijf je in beide hoofdstukken hetzelfde op**, in het tweede met `"bij": "begin"`. Dan ziet de kijker het doorstaan en dooft het niet. Dat geldt voor `uitlichten`, `markeringen` en `geo`.
- Zet er per keer één ding bij. Nieuw krijgt de kleur, oud wordt rustig.
- Haal weg wat niet meer helpt. Vier namen tegelijk op de kaart is het meeste.
- Bouw een grafiek op met een woord per onderdeel. Laat haar staan terwijl de stem uitlegt wat ze betekent.
- Blijft het onderwerp in hetzelfde gebied, laat de camera daar dan. Een beweging zegt dat er iets nieuws komt.

## De camera

De automatische camera van `docs/camera.md` werkt ook hier. Tussen hoofdstukken beweegt hij gewoon verder in plaats van te vliegen. Ga van groot naar klein en één keer terug, bijvoorbeeld wereld, land, stad, satelliet en weer ruim voor de gevolgen. De hele wereldbol zie je alleen in de opening en de outro. Zet in `outro.camera` de plaats aan de kant van de wereld waar het verhaal speelde, want `scripts/explainer.ts` vult een vaste stand in. Tijdens een grafiek of een uitspraak gaat de camera nergens heen, hij duwt alleen heel licht door. Bij een vergelijking van satellietbeelden staat hij helemaal stil. Blijft één beeld langer dan vijftien seconden nodig, geef de camera dan een tweede standpunt op het woord waar het verhaal van plek verandert. In de eerste film bewoog anders veertien keer alleen de ondertitel.

**Onderwerpen zonder plek.** Bij inflatie of kunstmatige intelligentie is de kaart rustige achtergrond. Kies één ruim beeld, laat het staan en geef de grafiek de ruimte. Kleur geen land waar het niet over gaat. Zet in `zonderKaartactie` waarom de kaart niets uitlegt.

## Echte video

Een explainer mag geen presentatie worden. Verwacht ongeveer dit, als hulp bij je oordeel en nooit als doel.

| `uitleg.aard` | Echt bewegend beeld | Wat je zoekt |
| --- | --- | --- |
| `gebeurtenis` | 35 tot 60 procent | De gebeurtenis, de mensen, de sprekers en de dag erna |
| `ontwikkeling` | 25 tot 50 procent | De plek vandaag, gedateerd archief en de hoofdpersonen |
| `proces` | 10 tot 40 procent | Het verschijnsel zelf en een mens die ermee te maken heeft |

- Zoeken, beoordelen, origineel geluid en uitspraken gaan volgens `docs/video-first.md`. Eén tot drie uitspraken van betrokkenen is gewoon bij een gebeurtenis.
- Archiefbeeld krijgt zijn jaar in `uitleg` en label `File`.
- Clips staan in één stabiel venster, middenonder op 72 procent. Dat is dezelfde regel als bij het nieuws.
- **Wissel de hoofdrol op inhoud.** Eerst bewijst een clip dat iets gebeurde, dan legt de kaart of grafiek uit waarom. Niet tegelijk.

## De vraag en het antwoord

De vraag staat in beeld tot ze is uitgesproken. Kort haar in tot drie regels van hooguit ongeveer vijftien tekens, of verdeel haar zelf met `regels`.

`slotkaart` zet het antwoord in één tot drie regels van hooguit 26 tekens onder de vraag, elk op zijn eigen woord. Schrijf geen hele zinnen. Laat de kaart beginnen nadat de kop van het hoofdstuk weg is, ongeveer 2,5 seconden na het begin, want ze staan op dezelfde plek. Is het antwoord onzeker, dan hoort die onzekerheid op een van de regels.

## Eerlijk in beeld

- Een tekening op de kaart is geen opname. Een voorwerp of inslag staat alleen waar de bron die plek noemt. Weet je alleen het gebied, kleur dan het gebied.
- Teken geen militaire routes, aantallen of inslagpunten die de bronnen niet geven. Een band tussen twee landen is `reis` met `weg` `abstract`.
- Gebruik de labels die er al zijn: Schematic, Estimate, Claim, Forecast, Reconstruction, File.
- Voeg nooit een knal, schot of sirene toe aan beeld. Geluid van de gebeurtenis komt uit de clip zelf of is er niet.

## Ritme

Elke vijf tot acht seconden ontdekt de kijker iets nieuws: een plek, een getal, een mens of een wending. Dat is niet hetzelfde als een nieuwe vorm. Wat blijft staan en groeit, mag langer dan tien seconden in beeld zijn. Na een zwaar beeld of een onverwacht getal hoort rust.

De controle vóór de render kijkt daar bij een explainer anders naar dan bij het nieuws. Een grafiek, tijdlijn of document telt mee als handeling, want daarin gebeurt de uitleg en mag de kaart rusten. De eis dat er hooguit 3,2 seconden niets nieuws gebeurt, blijft gelijk. Een grafiek die zo lang stilstaat, krijgt dus een tweede moment: een `focus` op het getal dat de stem noemt, een `pijl` bij het jaar waar het om gaat of een regel op de kaart.
