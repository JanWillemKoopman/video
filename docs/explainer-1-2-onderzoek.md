# Explainer 1.2: terug naar de eigen huisstijl

**Historisch** verslag, geen regel. Wat nu geldt, staat in `docs/explainer.md` en de documenten die daar genoemd worden.

> Dit verslag is van vóór de goedkeuring. Sinds 1.3 is B3 de vaste stijl, zie `docs/explainer-stijl.md`.

Werk van 2 januari 2027. De gebruiker vond versie 1.1 een grote stap vooruit en miste er de eigen grafische identiteit in. Deze ronde zet stijl B3 neer: de ruimte en camera van 1.1 in het licht, de letter en het rood van The World This Week. **B3 is een kandidaat tot de gebruiker heeft beoordeeld.** De regels staan in `docs/explainer-stijl.md`, script, bronnen en beeldverslag in `redactie/proefscenes-1-2.md`.

Versie 1.0 staat in commit `748b92d`, versie 1.1 in `680b57e`. De scènes van 1.1 zijn nog steeds te renderen.

## Wat de gebruiker koos

- Opening A1: de gebeurtenis zelf eerst, met echt beeld en origineel geluid. De vraag en de bol in de lichte huisstijl.
- Stijl B3: de helderheid van B1 met de ruimte van B2.
- De hele Venezuela-explainer komt pas als deze richting is goedgekeurd.

## Ons eerdere onderzoek naar de huisstijl

Gelezen: `docs/themas.md`, `docs/3d-wereld.md`, `docs/visual-direction.md`, `docs/regie.md`, de verslagen van MVP 5.1 tot en met 5.3, `tokens.ts` en de gitgeschiedenis van het thema.

| Vraag | Uitkomst |
| --- | --- |
| 1. Welke identiteit ligt vast | Lichte vectorkaart, zwarte koppen op wit, rood als enige accent, een tweede land in blauwgrijs, Inter in plaats van het betaalde lettertype van de NOS. Het onderzoek keek naar NOS op 3, NOS Stories, nos.nl en de kaarten van Thijs Geritz. Op 30 december 2026 koos de gebruiker `NOS` en stopte `default`: satellietbeeld, donkere ruimte en oranje accenten |
| 2. Wat is er technisch | Alle waarden in `src/themas/nos/tokens.ts`, de vectoratlas, de ondertitel, 36 visuals, 29 geografische effecten. Voor 3D stond de smaak er al: rustige kleuren, lichtgrijze gebouwen, zachte schaduwen, kloppende verhoudingen en geen fotorealisme |
| 3. Wat zat er in 1.0 | Alles. Die film gebruikte het thema zelf |
| 4. Wat raakte kwijt in 1.1 | De lichte achtergrond, de witte kaart met lichtblauw water, zwarte koppen, rood als informatie en letters zonder schaduw. Letter, ondertitel, rode serienaam en ORBIT bleven |
| 5. Waarom | Het atelier werd los van het thema gebouwd. De keuze ging tussen twee nieuwe stijlen, zonder een beeld van The World This Week ernaast. De filmische stijl won op spektakel. Zo kwam zonder opzet de sfeer van `default` terug |
| 6. Wat is hersteld | Alle vijf punten uit rij 4. Kleuren en letters komen weer uit `tokens.ts`, en een test bewaakt dat |
| 7. Wat is verbeterd | Dezelfde kaart op een bol met licht en schaduw, een eigen materiaalset, een tweede schaal van het land tot de straat, en cijfers die in de ruimte staan |
| 8. Wat kunnen beide delen | Kleur, letter, ondertitel, atlas, ORBIT en de bronregel, nu al. Later ook de lichte bol, `Cijfer` en `Wijs`, als de gebruiker dat voor het nieuws wil |
| 9. Wat is alleen voor de explainer | Ruimtes zonder kaart, doorsneden, beeldvullend nieuwsbeeld, een camera die door de uitleg reist |

## Voorbeelden van anderen

Ruim 25 makers en ongeveer 40 video's, **alleen als stilstaand beeld**. Van elke video zijn de omslag en drie frames bekeken. Geen enkele video is afgespeeld, want YouTube vroeg om in te loggen. Over tempo, beweging en overgangen zegt dit onderzoek dus bijna niets. Er is niets overgenomen.

| Bekeken | Wat we ervan gebruiken |
| --- | --- |
| [Animagraffs](https://www.youtube.com/watch?v=pEdlz9AUlqA), brandweerwagen en typemachine | Vloer en achtergrond zijn één kleur. De schaduw maakt de ruimte. Het hoofdvoorwerp is het donkerst |
| [NZZ Visuals, Krakau](https://www.nzz.ch/visuals/drei-toedliche-minuten-in-krakau-ld.10057930), de hele teaser als tien frames | Stad zonder kleur, één rood. Echt beeld in een cirkel, gekoppeld aan de plek |
| [New York Times, Visual Investigations](https://www.youtube.com/watch?v=lDaNU7yDnsc), drie films | Een grijs kleimodel betekent reconstructie. Hetzelfde accent op kaart, model en beeld |
| [Finding Out How, jaknikker](https://www.youtube.com/watch?v=-f--4iiIsJA) | Machine en put in één ruimte, met een schone snijwand |
| [BBC Ideas](https://www.youtube.com/watch?v=Cuivnfvx8uw), [neo](https://www.youtube.com/watch?v=-mzqQ_vNiKg), [Bloomberg](https://www.youtube.com/watch?v=xM31ZUv5Bqg) | Een hoge, smalle doorsnede past in staand beeld, met het maaiveld als naad |
| [MetaBallStudios](https://www.youtube.com/watch?v=Yg5K-MxZrc0) | Vaten in een rooster, schuin van boven, blijven telbaar |
| [NOS+](https://www.youtube.com/watch?v=Ukt19coCeFo), [NOS Stories](https://stories.nos.nl), NOS Jeugdjournaal | Het merk zit in een klein vast pakket. De rest mag per onderwerp verschillen |
| Vox, Johnny Harris, FT, DW, Nieuwsuur, CNN, Washington Post, tagesschau, Reuters op YouTube | Kleur alleen waar het over gaat. Nieuwsuur en Johnny Harris zijn bewust donker en dus geen voorbeeld voor onze kleur |

**Niet te bekijken:** Reuters Graphics, FT Visual Stories, Bloomberg Graphics, Washington Post Graphics en de New York Times op hun eigen site, Behance, Dribbble en SCMP. Van Reuters, FT en Washington Post zagen we geen enkele 3D-infographic. De regels voor lichte 3D leunen vooral op Animagraffs, NZZ en NYT.

## Opnieuw renderen

```bash
python3 scripts/atelierbouw.py b3-b
node scripts/atelier.ts b3-b --beelden 5.57,12.9 --schaal 0.5
node scripts/atelier.ts b3-b
node scripts/atelier.ts b3-voorwerpen --beelden 0
```

Hetzelfde geldt voor `b3-a`. De clips staan niet in de repository, de namen en herkomst staan in het beeldverslag. Het stadsmodel staat klaar in `public/atelier/caracas-b3/` en komt uit `scripts/atelierstad.py`.

## Meting

| | `b3-a` | `b3-b` |
| --- | --- | --- |
| Duur | 27,3 s | 49,4 s |
| Echt bewegend beeld, foto | 14,6 s en 1,6 s | 1,3 s |
| Kaart en bol | 7,4 s | 4,3 s |
| Getekende 3D | 3,8 s | 43,8 s |
| Rendertijd, met soms ander werk ernaast | 672 s | 1611 s |
| Hoogste extra geheugen | 7,9 GB | 6,0 GB |
| Luidheid en piek | -14,1 LUFS, -1,3 dBFS | -14,0 LUFS, -2,5 dBFS |

Stijl B2 uit 1.1 kostte 10,9 seconden rekentijd per seconde film, B3 kost er 32,6.

**Gecontroleerd:** `npm test` (220 van 220), de typecontrole, alle 30 nieuwsafleveringen op main, ook die van 1 januari 2027, met dezelfde berekende uitkomsten, verstaanbaarheid met spraakherkenning, mono, losse en opeenvolgende beelden, flikkering per beeld, en leesbaarheid op 540 en 360 beeldpunten breed. **Niet gecontroleerd:** afspelen op normale snelheid en luisteren.

De explosieclip flitst vijf keer in ongeveer 1,6 seconde. Dat zit in de bron.
