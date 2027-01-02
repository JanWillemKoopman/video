# Beeld vrijgeven in dezelfde editie

Meldt de gebruiker toestemming of een andere status, begin dan hier. Nieuwsselectie, tekst en stem blijven staan.

1. Leg de status vast. Een vrijgegeven bestand komt in `prive/` en niet op GitHub. Gebruik `--repo-mag` alleen als de toestemming ook plaatsing in deze openbare repository dekt.

   ```bash
   python scripts/beeld.py toestemming <naam> <beeldnaam> gevraagd --datum 2026-12-29
   python scripts/beeld.py toestemming <naam> <beeldnaam> verleend --datum 2026-12-30 --door "..." --bewijs "..." --bestand /pad/naar/foto.jpg
   ```

   Bij een clip wordt het vastgelegde fragment uit het bestand geknipt. Is het bestand al op dat stuk gesneden, geef dan `--start 0` en `--duur` mee. Zonder `--bestand` geldt de conceptkopie, als die er nog is.

2. Draai `python scripts/spraak.py afleveringen/<naam>.json`. Er moet staan dat de vastgelegde stem is gebruikt.
3. Kijk met stilstaande beelden uitsnede, timing, label en ring na. Zet daarna `uitsnedeVoor` bij elke visual met dit beeld op de acht tekens die de render noemt.
4. Kijk of het nieuws nog klopt. Is een feit achterhaald, meld dat dan en pas niets stilzwijgend aan.
5. Is alles vrijgegeven, maak dan de publicatieversie. Beide opdrachten stoppen als er iets openstaat.

   ```bash
   node scripts/render.ts <naam> --publicatie
   python scripts/controle.py <naam> --publicatie
   ```

Staat een bestand in `prive/`, render dan hier en niet via Actions. In een nieuwe sessie is dat bestand weg, vraag de gebruiker dan om het opnieuw mee te sturen. Is de toestemming geweigerd, leg dan het op één na beste beeld aan de gebruiker voor. Na akkoord vervang je het met `kandidaat` of `haal` en `--vervang`, of je zet `"gebruik": "alternatief"` met een `gebruikReden`. Meld de vervanging bij de oplevering. De gebruiker publiceert zelf.
