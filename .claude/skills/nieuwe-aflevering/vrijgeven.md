# Beeld vrijgeven in dezelfde editie

Meldt de gebruiker toestemming of een andere status, begin dan hier. Nieuwsselectie, tekst en stem blijven staan.

1. **Kijk eerst waarvoor de toestemming geldt.** Zoek de aflevering en de beelden in `uitvoer/*/*-beeldverslag.md` of `public/beeld/<naam>/beeld.json`. Noemt de gebruiker alleen een omroep, neem dan de nieuwste aflevering en leg de lijst met beelden voor.
   - Een omroep toont vaak beeld van een ander. Staat bij `maker`, `persbureau` of `rechthebbende` iemand anders, of staat er geen maker, zeg dan dat een ja van de omroep niet genoeg hoeft te zijn. Laat die beelden op `gevraagd` staan tot de gebruiker het bevestigt.
   - Vraag wie ja zei, op welke datum, en of het fragment ook in de openbare repository mag.
2. Leg de status vast. Een vrijgegeven bestand komt in `prive/` en niet op GitHub. Gebruik `--repo-mag` alleen als de toestemming ook plaatsing in deze openbare repository dekt.

   ```bash
   python scripts/beeld.py toestemming <naam> <beeldnaam> gevraagd --datum 2026-12-29
   python scripts/beeld.py toestemming <naam> <beeldnaam> verleend --datum 2026-12-30 --door "..." --bewijs "..." --bestand /pad/naar/foto.jpg
   ```

   Bij een clip wordt het vastgelegde fragment uit het bestand geknipt. Is het bestand al op dat stuk gesneden, geef dan `--start 0` en `--duur` mee. Zonder `--bestand` geldt de conceptkopie, als die er nog is.

3. Draai `python scripts/spraak.py afleveringen/<naam>.json`. Er moet staan dat de vastgelegde stem is gebruikt.
4. Kijk met stilstaande beelden uitsnede, timing, label en ring na. Zet daarna `uitsnedeVoor` bij elke visual met dit beeld op de acht tekens die de render noemt.
5. Kijk of het nieuws nog klopt. Is een feit achterhaald, meld dat dan en pas niets stilzwijgend aan.
6. Is alles vrijgegeven, maak dan de publicatieversie. Beide opdrachten stoppen als er iets openstaat.

   ```bash
   node scripts/render.ts <naam> --publicatie
   python scripts/controle.py <naam> --publicatie
   ```

Staat een bestand in `prive/`, render dan hier en niet via Actions. In een nieuwe sessie is dat bestand weg, vraag de gebruiker dan om het opnieuw mee te sturen. Is de toestemming geweigerd, leg dan het op één na beste beeld aan de gebruiker voor. Na akkoord vervang je het met `kandidaat` of `haal` en `--vervang`, of je zet `"gebruik": "alternatief"` met een `gebruikReden`. Meld de vervanging bij de oplevering. De gebruiker publiceert zelf.
