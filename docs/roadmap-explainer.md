# Roadmap van The World Explained

Waar het tweede format staat en wat er nog komt. Bouw alleen wat de gebruiker heeft vrijgegeven. Het nieuws en de gedeelde techniek staan in `docs/roadmap.md`. Zo hoeven twee sessies die elk aan een format werken niet hetzelfde bestand te wijzigen.

**Waar het staat.** Versie 1.3 is op 2 januari 2027 samengevoegd met The World This Week MVP 6.3, zie `docs/integratie-news-explainer-1-3.md`. Alles staat op `main`.

| Stap | Onderwerp | Status |
| --- | --- | --- |
| Explainer 1.0 | Format, keuze tussen de formats, skill, opening `merk` en `vraag`, doorlopende kaart, slotkaart, vier toetsen en een eerste film | Gebouwd en getest met één film. Vijf andere onderwerpen zijn alleen tot en met het skelet getest |
| Explainer 1.1 | Twee proefscènes met filmische 3D, beeldvullend nieuwsbeeld en eigen geluid, zie `docs/explainer-1-1-proefscenes.md` | Gebouwd en getest op 2 januari 2027. De gebruiker vond het een grote verbetering en koos opening A1. De filmische stijl is niet gekozen, want ze raakte te ver van de huisstijl |
| Explainer 1.2 | Dezelfde twee scènes in stijl B3, lichte 3D binnen de huisstijl, zie `docs/explainer-stijl.md` en `docs/explainer-1-2-onderzoek.md` | Gebouwd en getest op 2 januari 2027. De gebruiker keurde B3 goed als vaste stijl en vond het tempo te traag voor TikTok en Reels |
| Explainer 1.3 | De eerste volledige film in B3, `explainer-venezuela`, met een hoger tempo. De filmroute, de keuring, de index met technieken en de vaste regels voor elke volgende explainer | Gebouwd en getest op 2 januari 2027, zie `docs/explainer-1-3-verslag.md`. Het oordeel van de gebruiker volgt |
| Explainer 1.4 | Gerichte verbeteringen na het oordeel over de hele film, definitieve verfijning van het format, eenvoudiger instructies en wat technisch nog openstaat | Gepland, niet vrijgegeven |
| Explainer 2.0 | Drie onafhankelijke praktijktesten in nieuwe sessies met alleen een korte opdracht: een geopolitiek, een wetenschappelijk of technisch en een economisch of maatschappelijk onderwerp. Meet per test wat de sessie zelf vond, waar ze vastliep en of de kwaliteit gelijk blijft | Gepland, niet vrijgegeven |

**Gemaakte keuzes.** Eén technische motor en twee sets redactieregels. Een hoofdstuk is een scène zonder vlucht. Hoe een verhaal is opgebouwd, is redactie en geen code. Sinds 1.3 opent een film met de gebeurtenis zelf en de vraag erover. Een nieuwe explainer is altijd een film in stijl B3. Versie 101, op de platte kaart, blijft alleen bestaan voor de eerste film.

**Ideeën voor later, niet bouwen zonder vrijgave.**

- Kaartvormen en grafieken die in elkaar overgaan, zoals een cirkel die een staaf wordt. Dat is fase 2C.4.
- Een proces in lagen of doorsnede, voor onderwerpen als een tsunami of een chip. Voor olie bestaat dat sinds proefscène B in `src/atelier/`.
- Een grafiek die over de grens van een hoofdstuk blijft staan, zoals de kaart dat al doet.
- Een persoon, land of begrip dat één keer wordt voorgesteld en daarna dezelfde kleur en naam houdt.
- Een kijktoets op een goedkope proeffilm vóór de definitieve render, want in praktijktest 1 kwam de beste kritiek pas daarna.
- Per explainer één gewone inwoner of deskundige die zelf praat, als vast zoekpunt in het beeldonderzoek.
- Hooguit één tekstkaart of grafiek tussen twee clips, met een melding als er meer op elkaar volgen.
- Een langere verdieping voor YouTube met dezelfde hoofdstukken.
- Voorwerpen uit `src/atelier/b3/` ook op de kaart van het nieuws, bijvoorbeeld als vooraf gerenderd beeld met doorzichtige achtergrond. Nu kan dat alleen met de hand.
- De bibliotheek met voorwerpen uit [een openstaand verzoek](https://github.com/janwillemkoopman/video/pull/3) staat nog op een eigen tak en wacht op het oordeel van de gebruiker. Die tak heeft vier bestanden uit `src/atelier/b3/` overgenomen. Laat ze bij het samenvoegen weer naar het origineel wijzen.

**Gevonden bij de samenvoeging, voor versie 1.4.** Deze punten stonden al in versie 1.3 en zijn bewust niet veranderd.

- Een film zonder clips draagt nergens het merk CONCEPT.
- Vraagt de gebruiker om precies 90 seconden, dan meldt `src/atelier/filmkeuring.ts` een afwijking niet, want 90 is ook de standaard.
- Het stembestand krijgt altijd `"soort": "proef"`, ook bij een echte film. Dat verwart met `"proef": true`.
- De index met technieken noemt een kerncentrale al als voorbeeld. Test Explainer 2.0 dus met onderwerpen die nergens in de documentatie staan.
