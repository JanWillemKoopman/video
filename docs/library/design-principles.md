# Ontwerpprincipes

De voorwerpen horen bij de lichte stijl `NOS` en bij B3. Zij voegen geen eigen thema toe.

## Regels

1. **Silhouet eerst.** Een voorwerp moet als zwarte vlek van 30 pixels te raden zijn. De tanker is een lang vlak dek met een opbouw achterop, het containerschip een rij stapels, het platform een toren op poten, de kraan een lange arm.
2. **Eén kenmerk mag groter.** Op de kaart zijn leidingen, helikopterdek, motoren en grijper iets te groot ten opzichte van de werkelijkheid. In 3D kloppen de verhoudingen.
3. **Vereenvoudig vóór je vergroot.** Is iets op een telefoon onduidelijk, haal dan eerst lijnen weg en maak het contrast groter. De maatklassen van MVP 6.2 staan vast.
4. **Weinig kleuren.** Blauwgrijs, gebroken wit, staal en één of twee gedempte industriële kleuren. Rood is alleen voor nadruk.
5. **Licht van linksboven**, op de kaart en in 3D. De schaduw hoort bij de voet van het voorwerp. Alleen bij een vliegtuig ligt hij los, want daaraan zie je dat het vliegt.
6. **Dunne rand.** Op de kaart een haarlijn met een lichte zoom, uit het bestaande `penseelFijn`. In 3D geen rand.
7. **Mat.** Geen glanzend plastic, lensflare, rook of losse deeltjes.
8. **Generiek.** Geen rederij, luchtvaartmaatschappij, merk of bestaand gebouw. Zet in beeld dat het een illustratie is.
9. **Zware dingen bewegen traag.** Een schip draait over zijn eigen lengte, een last hangt iets achter de kar aan.

## Kleuren

`src/library/materials/palet.ts` is de bron. Merkrood en waterkleur komen uit de bestaande stijl. Blad E toont alles.

| Naam | Kleur | Gebruik |
| --- | --- | --- |
| Blauwgrijs 1 tot 4 | `#C9D6E0` `#8FA6B7` `#4E687C` `#2C4254` | Romp, staal, schaduwkant |
| Wit en lichtgrijs | `#F4F6F8` `#DDE3E8` | Opbouw, romp van het vliegtuig |
| Oker | `#D2A047` | Kraan, poten, grijper, relingen |
| Dek en menie | `#A0837A` `#9A5A50` | Dek van de tanker, onderkant van een schip |
| Containers | acht gedempte tinten | Alleen voor lading |
| Merkrood | `#DF0019` | Alleen nadruk |

## Twee uitvoeringen, één familie

De kaart en 3D delen het palet, de verhoudingen en de namen van onderdelen waar dat kan. De techniek verschilt met opzet. Een getekend voorwerp van 200 vlakken blijft op 30 pixels scherper dan een verkleind 3D-model en kost bijna geen rendertijd. Blad C zet ze naast elkaar.

Een derde, technisch niveau bestaat niet als aparte uitvoering. De bouwstenen zijn er wel: onderdelen hebben namen, zijn los te verbergen en uit te lichten, en het platform staat al in een uitgesneden blok zee. Voor een doorsnede van een scheepstank of een motor is nieuwe geometrie nodig.

## Bekeken voorbeelden

Alles is bekeken als stilstaand omslagbeeld. Er is geen video afgespeeld en er is niets overgenomen.

| Bekeken als beeld | Wat het opleverde |
| --- | --- |
| Foto's en omslagen van mammoettankers en containerschepen | Brug achterop of juist twee opbouwen, leidingbundel op het dek, sjorbruggen tussen de stapels |
| Omslagen van Liebherr en andere kadekranen | Mast, trekstangen, kar met cabine, arm die omhoog kan |
| Omslagen van vaste platforms op de Noordzee | Stalen onderstel, woonblok zo ver mogelijk van de boortoren |
| Omslagen van de A320-familie | Verhouding tussen romp, vleugel en motor |
| Omslagen van Vox, WSJ, Animagraffs, MetaBallStudios, Reuters en NZZ | Lichte achtergrond, één voorwerp tegelijk, weinig tekst |

Van de kranen van Liebherr en Konecranes zijn ook de maten in de documentatie gelezen. Bloomberg Graphics, Washington Post Graphics, NYT en FT Visual waren vanuit deze omgeving niet te openen. Van Reuters Graphics, NZZ Visuals en Animagraffs zijn alleen de pagina en de omslagen gezien.
