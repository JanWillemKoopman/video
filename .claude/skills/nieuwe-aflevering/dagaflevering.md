# De gewone aflevering

Zes berichten voor kijkers in Nederland, hooguit 75 seconden. Deze vorm komt er alleen als de gebruiker om Nederlands nieuws, nieuws van één dag of zes berichten vraagt. De stappen zijn die van `SKILL.md`. Hieronder staat alleen wat anders is.

## Verschillen met de weekaflevering

| | Gewone aflevering |
| --- | --- |
| Begin | Niet met `scripts/nieuw.ts`. Maak `afleveringen/<naam>.json` met `"soort": "nieuws"`, `"regie": true`, `"werkwijze": 3`, `"taal": "en"`, `intro`, `outro`, `selectie`, `volg` en zes scènes met `keuze`, `kernclaim`, `gebeurtenisdatum` en `bronnen` |
| Duur | Hooguit 75 seconden, `scripts/stem.ts` stopt daarboven. Het grootste bericht mag 16 seconden duren, een klein kan in 8 |
| Tekst | 185 tot 205 woorden, tot 45 voor het grootste bericht en 25 tot 40 voor de andere. Eén tot drie zinnen per bericht |
| Tijden | `aanloop` 2, `uitloop` 1.3, een vlucht van 1,5 seconde of meer. `pauze` bij de laatste nieuwszin ongeveer 0.6 hoger dan `volg.eerder` |
| Ranglijst, tijdsbudget, regieplan, ORBIT | Niet nodig |
| Nieuwskeuze | Circa negen kandidaten met hun beeld, dan zes. Bij gelijke nieuwswaarde telt de kracht van het beeld en een ander gevoel |
| Clips | Compositie `groot` voor de gebeurtenis, `staand` voor staand beeld, `compact` naast een kaartverhaal |

## Periode

| De gebruiker vraagt | `selectie.soort` | Periode | Naam |
| --- | --- | --- | --- |
| Een datum of periode | `periode`, of `dag` bij één datum | Precies wat er gevraagd is, dit gaat voor alles | `<laatste dag>-periode` of `<datum>-dag` |
| Vandaag, dagelijks, dageditie | `dag` | Vandaag en gisteren, voor het nieuws van de afgelopen 24 uur | `<datum>-dag` |
| Een week met Nederlands nieuws, of zes berichten | `week` | Vandaag en de zes dagen ervoor | `<datum>-week` |

- Zoek bij een dag nooit verder terug, ook niet als er weinig nieuws is. Vind je geen zes goede berichten, meld dat dan en vraag of de periode ruimer mag.
- `datum` is de laatste dag van de periode. Loopt een gevraagde periode door in de toekomst, dan eindigt ze vandaag.
- `peildatum` is de dag waarop je de feiten voor het laatst hebt nagekeken. Zet het tijdstip in `bronnenGeraadpleegd`.
- Bestaat de naam al, zet er dan `-v2` achter.

## Kandidaten

Reken op circa negen kandidaten, de onderwerpen van de gebruiker meegeteld. Zoek breed naar nieuws met een zichtbaar of voelbaar gevolg voor de doelgroep. Denk aan muziek en artiesten, publieke relaties en opvallende uitspraken, politiek en machtsstrijd, Trump en andere internationale hoofdrolspelers, wereldeconomie, oorlog en de gevolgen, criminaliteit, geweld, drugs, technologie, sport, geld, school, reizen en online cultuur.

Begin bij de NOS-feeds op `https://feeds.nos.nl/` (`nosnieuwsalgemeen`, `nosnieuwsbinnenland`, `nosnieuwsbuitenland`, `nosnieuwspolitiek`, `nosnieuwseconomie`, `nosnieuwscultuurenmedia`, `nosnieuwstech` en `nossportalgemeen`). Vul aan met een zoekopdracht per onderwerp en zoek per verhaal de primaire bron, zoals rechtspraak.nl, knmi.nl, cbs.nl, rijksoverheid.nl, een gemeente, een artiest of een club. Doe dit vóór er een script is.

Schrijf alle kandidaten in `redactie/<naam>.md`, ook de afvallers, met per kandidaat de ontwikkeling, het moment dat je kunt laten zien, het gevoel, de bevestigde feiten met link, het voorbehoud, het beste beeld, wat er op de kaart gebeurt en het besluit.

## De zes als één aflevering

- **De opening** is het bericht met de sterkste combinatie van nieuwswaarde, eerste zin en eerste beeld.
- **Wissel af.** Zet iets lichts of verrassends tussen zwaar nieuws en eindig met iets waar de kijker wat aan heeft of blij van wordt.
- Verbazing, spanning, herkenning, plezier, nieuwsgierigheid en ernst wisselen elkaar af. Zes keer hetzelfde gevoel maakt zes berichten tot één.

## Eigen artikelen

De gebruiker kan een link, geplakte tekst of een bijlage meegeven. Dat is een gekozen onderwerp, tenzij er ter inspiratie of optioneel bij staat. Dan is het een gewone kandidaat.

1. Lees alles. Voeg links en teksten over dezelfde gebeurtenis samen tot één onderwerp met meer bronnen.
2. Tel daarna de verschillende gekozen onderwerpen.

   | Gekozen | Wat je doet |
   | --- | --- |
   | Geen | Je kiest er zelf zes |
   | Een tot en met vijf | Die staan vast. Je vult zelf aan tot zes andere gebeurtenissen |
   | Zes | De inhoud ligt vast. Zoek geen andere kandidaten |
   | Meer dan zes | Leg één korte keuze voor welke zes het worden, met je aanbeveling. Wacht op het antwoord |

3. Gaf de gebruiker een volgorde, leg die dan vast met `plek`. Anders kies jij bij Het geheel.
4. Schrijf een gevraagde invalshoek, foto, clip of tijdcode in `wens`. Neem die mee in de beeldresearch en het storyboard. Klopt een wens niet met wat het beeld laat zien, meld dat dan.

- Een eigen keuze valt niet af op nieuwswaarde, aantrekkingskracht of gebrek aan beeld. De feiten controleer je net zo streng als bij elk ander bericht.
- Opent een link niet, zoek dan een primaire of bevestigende bron voor dezelfde gebeurtenis. Omzeil geen betaalmuur of inlog.
- Blijven de kernfeiten onzeker of valt het bericht buiten de periode, meld dat kort en overleg. Stemt de gebruiker in met een ouder bericht, zet dat dan in `buitenPeriode`.
- Kwam het onderwerp al eerder langs, zoek dan de nieuwe ontwikkeling en meld het als die er niet is.
- Zet van geplakte tekst en bijlagen alleen een korte omschrijving in `aangeleverd`.
- Kiezen voor een artikel is geen toestemming voor de foto. Die leg je apart vast met `beeld.py`.
