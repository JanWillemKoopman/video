# Regie

> Geschreven voor het nieuws. Een explainer gebruikt alleen Eerlijk animeren en Stem en geluid, en heeft verder `docs/explainer-regie.md`.

Dit bestand helpt kiezen en bewaakt wat eerlijk is. De vorm en de animaties staan in `docs/verhaal.md`, de visuele regie in `docs/visual-direction.md` en de volgorde van het werk in de skill `nieuwe-aflevering`.

## Voor wie en hoe het voelt

Iemand van 14 tot en met 20 jaar scrolt langs en blijft hangen. De film heeft de energie van entertainmentnieuws. Hij is nieuwsgierig, scherp, soms spectaculair en makkelijk om achter elkaar te kijken. Beantwoord daarom per bericht één vraag. Welk echt moment wil de kijker nu zien, en wanneer krijgt die kijker het antwoord?

- **Zoek de ontwikkeling.** Een bekende naam of een heftig onderwerp is niet genoeg. Wat besloot iemand, wat veranderde er daarna en wie merkt dat?
- **Twee seconden.** Een 16-jarige die het onderwerp niet volgt, wil dan al weten hoe het zit.
- **Wissel het gevoel af.** Verbazing, spanning, herkenning, plezier en nieuwsgierigheid. Steeds hetzelfde gevoel maakt alle berichten tot één.

## Eerlijk animeren

De kaart speelt het nieuws na op de echte plek. Hoe spannender dat eruitziet, hoe strenger deze regels tellen.

- **Laat zien wat de bronnen beschrijven.** Aantallen, richting en plek kloppen, of het beeld is duidelijk een symbool. Drie straaljagers in beeld betekent niet dat het er drie waren, dus noem dat aantal nergens.
- **Een kaart is een bewering.** Een lijn, rand of cirkel leest als feit. Teken hem alleen met een bron, en laat zien of hij gemeten, geschat of schematisch is. Wijs geen stuk grond aan als niemand weet welk stuk het is.
- **Is de toedracht onbekend,** kies dan een symbool of zeg erbij dat het schematisch is.
- **Beeld nooit** herkenbare mensen, letsel of een zelfbedachte toedracht uit. Teken geen mensen en laat geen poppetjes over de kaart lopen. Een rij gelijke figuurtjes in een `aandeel` is een telling en mag wel. Zie De bibliotheek in `docs/verhaal.md`.
- **Een bewering blijft een bewering.** Zet er een vraagteken bij of wie het zegt, ook als het beeld er al is.
- **Buig het nieuws nooit naar een animatie toe.** Past er geen, laat de kaart dan de plek wijzen en vertel het met beeld of tekst.

## Stem en beeld hebben elk een eigen taak

- **De stem vertelt.** Kort, met waar het is, wie het deed en een sterk werkwoord, zodat het ook zonder beeld te volgen is. Gebruik alleen spanning die de bronnen dragen.
- **De kaart laat het gebeuren.** Zie Zo vertel je met de kaart in `docs/verhaal.md`.
- **Het tweede beeld bewijst.** Bij voorkeur echt bewegend nieuwsbeeld, zie `docs/video-first.md`. Anders een echte foto, kop of een echt getal.

### Zo klinkt het

- **Spreektaal.** Een Nederlandse 14-jarige met schoolengels begrijpt het meteen en voor een 20-jarige klinkt het gewoon. Doe geen jongerentaal na.
- **Het echte feit verrast.** Kreten als dit gaat viral, je gelooft nooit wat er gebeurde of heel Nederland is in shock zeggen niets. Noem wat er zo bijzonder is.
- **Maak ingewikkeld nieuws concreet.** Open bij wereldeconomie met de prijs die verandert of het bedrijf dat geraakt wordt en leg daarna uit hoe dat komt.
- **Een gevolg voor de kijker** noem je alleen als de bronnen dat dragen.

### Ernstig nieuws

Er kijken ook minderjarigen. Bij oorlog, geweld, verslaving en slachtoffers is de verteller direct en menselijk. De ernst komt uit de feiten en de gevolgen. Kies informatief beeld zonder gruwelijke details, maak geweld en drugs nooit stoer en houd herkenbare privépersonen buiten beeld. Een gerucht over een relatie heet onbevestigd totdat een betrouwbare bron het bevestigt.

## De berichten als één aflevering

- **De opening** van de weekaflevering is het belangrijkste nieuws. De eerste zin en het eerste beeld zoek je daarbij.
- **Wissel af.** Vier keer explosies wordt één grijze massa. Zet geen twee berichten met dezelfde toon en dezelfde kaart achter elkaar, en eindig bij voorkeur met iets menselijks of hoopvols als het nieuws dat heeft.
- **De tijd volgt de inhoud**, met een budget per bericht, zie Duur in `docs/format.md`.

## Vlaggen over landen

Kies een vlag als ze echt iets toevoegt. De proef in `proef-vlaggen` is door de gebruiker goedgekeurd.

- **Wel** als het nieuws over landen zelf gaat. Denk aan oorlog, een verdrag, sancties of een ruzie tussen regeringen. De vlag laat dan meteen zien wie de partijen zijn.
- **Niet** als een land alleen de plek is waar iets gebeurt, of als de camera echt inzoomt op een stad, weg of gebouw. Een vlag die nog in beeld is, dooft dan vanzelf.
- **De gebruiker gaat voor.** Vraagt die om vlaggen, zet dan `"vlaggen": true`. Ze blijven dan ook bij inzoomen staan. Wil die er geen, zet dan `"vlaggen": false`. Zegt de gebruiker niets, laat het veld dan weg en kies zelf.

- Een vlag is decor en telt niet als de animatie op de kaart. Het front of een andere handeling vertelt het nieuws.
- Geef een groot land een `vak` rond het deel dat in beeld is, anders zie je maar één kleur van de vlag.
- De landgrens is niet vanzelf het front. In Oekraïne loopt het front grotendeels door het land zelf. Gebruik dan `punten` van een gedateerde kaart, en `tussen` alleen als het nieuws over de grens gaat.
- De landvormen volgen Natural Earth met de Nederlandse kijk op betwiste grenzen. De Krim hoort dus bij Oekraïne.

## Het beeld kiezen

Zoek eerst bewegend beeld, volgens `docs/video-first.md`. Kies het moment waarop iets gebeurt. Zoek op het hele openbare internet, van nieuwssites en persbureaus tot YouTube, sociale media en ooggetuigen, en rangschik op deze vragen.

1. Toont dit de echte gebeurtenis en klopt de context?
2. Is het actueel?
3. Is het beslissende moment op een telefoon duidelijk te zien?

- **Het origineel gaat voor.** Neem het beeld uit de berichtgeving of van de oorspronkelijke maker, geen kopie en geen algemeen stockbeeld.
- **Schrijf de motivatie als één concrete zin.** Op dit moment wordt de uitslag zichtbaar en reageert de zaal. Bij een foto noem je de actie, de reactie of het beslissende detail.
- **Bij een clip telt het fragment.** Leg de tijdcode vast van het stuk waarin het gebeurt.
- **Actie is breed.** Een artiest stopt een optreden, een politicus reageert, een menigte draait om. Bij economie kan een gecontroleerde grafiek het spannendste beeld zijn.
- **Koos de redactie een portret of archieffoto,** neem dan de datering en context uit het onderschrift over en zet er `File` met het jaar of `Illustrative image` bij. Een publicatiedatum is nooit een opnamedatum.

## Stem en geluid

- Elk bericht krijgt een korte speelrichting, zoals nieuwsgierig bij de onthulling, verbaasd bij het verschil of urgent en beheerst bij de gevolgen. Bij muziek, cultuur en verrassingen mag er enthousiasme in.
- De nieuwslezer is levendig door de tekst. Wissel lange en korte zinnen af en geef elk bericht een eigen ritme.
- Geef een gevolg een langzamere zin, een woord extra kracht en een zichtbaar antwoord een korte pauze ervoor.
- Klopt het tempo niet, verander dan eerst de formulering, daarna de uitspraak en dan de montage. Sneller praten is geen oplossing.
- **Accenten komen vanzelf** bij een vlucht, een nieuw beeld en een getal, zie Geluid in `docs/verhaal.md`. Vanaf versie 3 van het format heeft elke soort vlucht zijn eigen geluid en is een rustige vlucht stil.
- **De stem staat vooraan.** Een accent ligt duidelijk onder de stem en mag een zacht woord ernaast niet opslokken. Zet het liever iets zachter dan net hoorbaar te hard.
- **Een accent is vormgeving en geen bewijs.** Maak nooit een knal, brand, trein, sirene of menigte na. Bij geweld, rampen en slachtoffers blijft het moment zelf zonder accent. Een woosh voor de reis ernaartoe kan wel.
- **Origineel geluid krijgt de ruimte** en vervangt een accent. Hoe je het beoordeelt en gebruikt en hoe je een uitspraak van een betrokkene kiest, staat in `docs/video-first.md`.
- **Muziek klinkt alleen in de intro en de outro** van de weekaflevering. Dat is ORBIT, zie `docs/audio-branding.md`. Onder het nieuws klinkt nooit muziek. Echt geluid en stilte doen daar meer, zeker bij oorlog en slachtoffers.

### De stem

Schrijf voor het oor, dat scheelt meer dan elke instelling.

- Zinnen van vijf tot twaalf woorden met één gedachte. Laat een zin aansluiten op de vorige met but, now of and, zodat de toon doorloopt.
- Zet het nieuwe woord achteraan. Daar valt de klemtoon vanzelf.
- Een pauze staat vóór een onthulling of na een zwaar beeld. Niet na elke zin.
- Controleer elke naam, plaats, afkorting en elk getal. Laat spraakherkenning de stem teruglezen. Wat die verkeerd hoort, is verdacht. Wat die goed hoort, klinkt daarmee nog niet prettig.

De gebruiker heeft de stemmen op 31 december 2026 gekozen. **Vraag er nooit naar.** De tabel staat ook in `config/stemmen.json`.

| De gebruiker zegt | Stem | Naam in het model |
| --- | --- | --- |
| Niets over de stem, of een mannenstem | Kokoro Fenrir, de standaard | `am_fenrir`, Amerikaans |
| Een vrouwenstem | Kokoro Heart | `af_heart`, Amerikaans |

- **Een andere stem geldt voor die ene aflevering.** De volgende is weer Fenrir. Alleen als de gebruiker zegt dat de standaard verandert, wijzig je `standaard` in `config/stemmen.json`.
- **Een nieuwe aflevering** krijgt de stem vanzelf van `scripts/nieuw.ts`, met `--stem vrouw` op verzoek.
- **Dezelfde aflevering met een andere stem** maak je met `node scripts/stem.ts <naam> vrouw`. Is de eerste stem al vastgelegd, dan komt er een nieuwe aflevering `<naam>-vrouw` met dezelfde tekst, beelden en regie. Het script maakt de stem, meet de woordtijden en rekent de vluchten en de camera opnieuw uit tot alles past. Een clip kan dan onder andere woorden vallen. Is hij daar te hard, dan zet het script `onderStem` lager tot elk woord 9 decibel boven het geluid blijft, en meldt dat. Loop daarna de gewone controles door en kijk of de duur onder de grens blijft.
- **Piper** uit `config/stem-en.json` blijft voor afleveringen zonder `stem` en als terugval wanneer Kokoro niet te downloaden is. Meld het als je die terugval gebruikt.
- Kokoro is gratis en draait lokaal. De woordtijden kloppen in 90 procent van de gevallen binnen 0,26 seconde, bij Piper binnen 0,15.
- Aan de stemmen wordt niet verder gewerkt. Betaalde stemmen staan als mogelijkheid voor later in `docs/roadmap.md`.

## Ondertitel

De stijl en het meelopen met de stem liggen vast. Vanaf versie 9 van het format kiest `src/woordgroepen.ts` ook waar een regel of blok breekt.

- **Wat samen één ding betekent, blijft bij elkaar.** Een getal met zijn eenheid of wat er geteld wordt, een datum, een duur, een bedrag, een volledige naam, een land van meer woorden en een ontkenning. `freed seven / hundred` leest even als zeven.
- **Getallen vanaf tien staan in cijfers**, ook als de stem ze voluit zegt. Kleinere blijven een woord.
- Een blok is nooit korter dan 0,7 seconde te zien en blijft binnen de gewone breedte. Lukt allebei niet, dan gaat de leestijd voor.
- Kijk de ondertitels na in het `.srt`-bestand. Breekt er iets lelijk, verander dan de zin en niet de regels.

## Controlevragen

De eindredacteur doet eerst de twee toetsen en de journalistieke eindcontrole uit `docs/editorial.md` en beantwoordt daarna deze twaalf vragen aan de hand van de echte film.

1. Staat de wereldbol er meteen, zonder venster, en weet je na drie seconden waar het is en wat er gebeurde?
2. Kun je elk bericht navertellen met het geluid uit en de ondertitels afgedekt?
3. Bouwt elke stap op de kaart voort op de vorige, en blijft het gevolg zichtbaar?
4. Heeft elk bericht echt nieuwsbeeld op een passende maat, en is er buiten een bewust stil moment nergens langer dan een seconde niets in beweging?
5. Kloppen de aantallen, bronbeelden, voorbehouden, labels en beeldstatus?
6. Zijn de berichten onderling echt anders en wisselt het gevoel?
7. Welke passage zou een kijker overslaan? Kort die in of verbeter de regie.
8. Legt de kaart in elk bericht minstens één keer zelf iets uit? Zie `docs/visual-direction.md`.
9. Weet je op elk moment meteen waar je moet kijken, en is er nergens een voorwerp, label of kaart die groter is of langer blijft dan nodig?
10. Kun je elk bericht in één zin navertellen, en is dat de boodschap uit de redactie?
11. Staat er ergens te lang hetzelfde beeld, en krijgt het menselijke moment de tijd om te landen?
12. Klinkt er genoeg van de wereld zelf, of hoor je alleen de nieuwslezer?

Kijk daarnaast of namen, stempels en voorwerpen elkaar niet bedekken en of alles vrij blijft van de knoppen van Reels en TikTok.
