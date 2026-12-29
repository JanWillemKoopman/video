---
name: nieuwe-aflevering
description: Maakt een nieuwe weekaflevering van Nederland in 60 seconden, van nieuwsselectie tot gecontroleerde render. Gebruik dit als de gebruiker vraagt om een nieuwe aflevering of het nieuws van deze week.
---

# Nieuwe weekaflevering

1. Bepaal de datum in Europe/Amsterdam met `TZ=Europe/Amsterdam date`. De periode is die dag plus de zes dagen ervoor.
2. Zoek drie gebeurtenissen met nieuwswaarde voor heel Nederland. Begin bij de NOS-feeds (`https://feeds.nos.nl/nosnieuwsalgemeen` en `nosnieuwsbinnenland`) en zoek daarna per verhaal de primaire bron, zoals rechtspraak.nl, knmi.nl, cbs.nl, rijksoverheid.nl of een gemeente.
3. Lees de bronnen zelf. Controleer cijfers, namen, plaatsen en datums. Houd de datum van de gebeurtenis en de publicatiedatum uit elkaar. Een ouder dossier mag alleen met een nieuwe ontwikkeling in deze periode. Spreken bronnen elkaar tegen, kies dan de voorzichtige formulering.
4. Kopieer de vorige aflevering naar `afleveringen/<datum>.json` en vervang alle inhoud. Vul per scène `kernclaim`, `gebeurtenisdatum` en `bronnen` in.
5. Schrijf 105 tot 120 woorden. Begin met het sterkste feit. Vertel wat er gebeurde, waar en waarom het ertoe doet. Korte zinnen, elk met één gedachte. Schrijf "volgens" bij een standpunt van een partij.
6. Zet getallen en afkortingen in `uitspraak` zoals ze moeten klinken, bijvoorbeeld `"11,7": "elf komma zeven"`. De schermtekst blijft dan kort.
7. Momenten zoals `bij`, `op` en `tot` verwijzen naar woorden die in de zinnen van die scène voorkomen. Landelijk nieuws gebruikt `"naar": "nederland"`. Een plaats krijgt een `breedte` van 90 tot 160 km. Staat er een kaartje onder de plaats, zet dan `hoogte` op ongeveer 0.37 tot 0.41.
8. Draai `scripts/spraak.py`. Mik op 55 tot 65 seconden. Is het langer, schrap dan inhoud en verhoog niet het tempo.
9. Render eerst stilstaande beelden met `--beelden`, bekijk ze en corrigeer. Render daarna de video en draai `scripts/controle.py`.
10. Vat voor de gebruiker de drie verhalen, bronnen en onzekerheden samen. De gebruiker publiceert zelf.
