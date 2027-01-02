# Productieformat The World This Week

Alle vaste keuzes op één bladzijde: wat er geldt, waar je het verandert en wie erop let. Dit is een index. De uitleg staat in het genoemde document en de instelling in het genoemde bestand, hier staat niets dat daar ontbreekt. Stand van format 10, 2 januari 2027, na MVP 6.3.

**Iets wijzigen?** Vraag het in gewone woorden en noem het nummer. Een wijziging aan `config/format.json` krijgt een nieuwe versie, zodat oude films blijven zoals ze waren, zie Het format veranderen in `docs/format.md`.

## De tekens

| Kolom | Betekenis |
| --- | --- |
| Vanzelf | `ja` als een nieuwe aflevering het zonder handeling krijgt. `skill` als de skill het op dat moment voorschrijft |
| Controle | **A** stopt de render of een script. **B** geeft een waarschuwing. **C** beoordeelt alleen een mens of een andere sessie |
| Schoon | Gezien in een verse kloon van de tak zonder oude bestanden. `getest` door het uit te voeren of te renderen. `gelezen` als een nieuwe sessie de instructie vond, zonder haar uit te voeren. `nee` als dat nog niet kon |

## Redactie

| Nr | Onderdeel | Vaste keuze | Instelling | Uitleg | Vanzelf | Controle | Schoon | Blijft onzeker |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Formatkeuze | Zonder verdere uitleg altijd deze weekaflevering | `src/formatkeuze.ts`, skill `nieuwe-aflevering` | `docs/formatkeuze.md` | ja | A en C | getest met voorbeeldzinnen | Een sessie die de skill overslaat |
| 2 | Nieuwsperiode | Vandaag en de zes dagen ervoor | `scripts/nieuw.ts` | `docs/format.md` | ja | A | getest | |
| 3 | Nieuwskeuze | 15 tot 20 kandidaten, zes wegingen, vóór beeld en kaart | `scripts/ranglijst.ts` | `docs/editorial.md` | skill | A op de ranglijst, C op de cijfers | gelezen | De cijfers zijn een inschatting |
| 4 | Aantal berichten | Vier | `berichten` in `config/format.json` | `docs/format.md` | ja | A | getest | |
| 5 | Doelgroep | 14 tot en met 20 jaar | | `docs/regie.md` | skill | C | gelezen | Nooit met jongeren getest |
| 6 | Taal | Engels in beeld en stem, Nederlands in redactie en code | `taal` | `CLAUDE.md` | ja | A op de stem | getest | |
| 7 | Serienaam | The World This Week | `serie` in `config/format.json` | `docs/format.md` | ja | A | getest | |
| 8 | Centrale boodschap | Eén zin die een kijker navertelt | | `docs/editorial.md` | skill | C | gelezen | Vraagt een lezer met een frisse blik |
| 9 | Afwisseling | Acht vragen over de vier samen | | `docs/editorial.md` | skill | B op dubbele onderwerpen, C | gelezen | Nog niet in een nieuwe week gebruikt |
| 10 | Feiten | Twee onafhankelijke bronnen, zelf gelezen | `bronnen` | `docs/editorial.md` | skill | A dat er bronnen zijn, C of ze kloppen | gelezen | Niet elke nieuwssite is bereikbaar |
| 11 | Tijdsbudget | Per bericht, vóór het schrijven | `budget` | `docs/format.md` | skill | A | getest | |
| 12 | Speelduur | 88 tot 90 seconden, 80 tot 95 is goed, geen harde grens | `duur` | `docs/format.md` | ja | B, en A zonder reden boven 95 | getest | Alle recente films zijn langer dan 90 |
| 13 | Duur per bericht | 18 tot 23 seconden, tot 30 met een reden | `bericht` | `docs/format.md` | ja | B, en A zonder reden | getest | |
| 14 | Storyboard | Kaart, beeld, camera en blik per zin, kaart eerst | `regieplan` | `docs/visual-direction.md` | skill | A dat het er is, C | gelezen | |

## Beeld en kaart

| Nr | Onderdeel | Vaste keuze | Instelling | Uitleg | Vanzelf | Controle | Schoon | Blijft onzeker |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 15 | Huisstijl | NOS, licht met rood accent | `src/themas/nos/` | `docs/themas.md` | ja | A | getest | |
| 16 | Wereldbol | Draait in opening en slot | `stand` in `config/format.json` | `docs/format.md` | ja | A | getest | |
| 17 | Wereldkaart | Vult altijd het hele scherm | `src/kaart/` | `docs/regie.md` | ja | A | getest | |
| 18 | Opening A | Titel op de bol, geen venster in de eerste twee seconden | `opening`, `vensterVrij` | `docs/format.md` | ja | A | getest | |
| 19 | ORBIT-intro | Op de titel | `config/audio-branding.json` | `docs/audio-branding.md` | ja | A | getest | |
| 20 | ORBIT-outro | Klinkt helemaal uit | `config/audio-branding.json` | `docs/audio-branding.md` | ja | A | getest | |
| 23 | Nieuwsbeeld | 55 tot 70 procent als richtlijn | `beeld.videoAandeel` | `docs/video-first.md` | skill | B | gelezen | MVP 6.3 zit met 53 procent eronder |
| 24 | Videovensters | 72 procent breed, vaste plek, harde sneden | `vensters` | `docs/visual-direction.md` | ja | A | getest | |
| 25 | Camera | Wordt berekend uit wat er te zien moet zijn | `scripts/camera.ts` | `docs/camera.md` | ja | A op FOUT, B | getest | Of een beweging mooi is |
| 26 | Kaartanimaties | 8 tot 12 per film, gepland vóór de clips | `kaart.perFilm` | `docs/visual-direction.md` | skill | B, C op betekenis | gelezen | |
| 27 | Maat van voorwerpen | Drie klassen, `maat` weglaten | `kaart.schaal` | `docs/kaartobjecten.md` | ja | A | getest | |
| 28 | Stijl van voorwerpen | Dunne rand, zachte schaduw, schuin bovenaanzicht | `src/kaart/vormen.ts`, `kaart.fijn`, `kaart.vormen` | `docs/kaartobjecten.md` | ja | C | getest | |
| 29 | Namen op de kaart | In het eigen land, anders ernaast met een lijn | `kaart.naamplek` | `docs/camera.md` | ja | A op overlap, B, C | getest | Zeer kleine landen bij een venster |
| 30 | Satellietbeeld | Gedateerd, van Copernicus | `scripts/geodata.py opname` | `docs/map-effects.md` | skill | A op datum en bron, C op wolken | gelezen | Vraagt toegang tot de server |
| 31 | Cijfers in beeld | Eén keer in `gegevens`, kaart en grafiek lezen hetzelfde | `gegevens` | `docs/map-effects.md` | skill | A | gelezen | |
| 32 | Uitspraakkaarten | Citaat, standpunt of instantie, één tegelijk, eerst met vrijstaand portret (Cuba B) | `uitspraakkaart` | `docs/visuals.md` | ja | A op stapelen en aanhalingstekens, C | getest | |
| 33 | Portretten | Vrijstaand, uit een clip van de film zelf | `scripts/beeld.py vrijstaand` | `docs/visuals.md` | skill | A dat het bestand er is, C op de rand | gelezen | |
| 34 | Ondertitel | Twee regels, getallen en namen blijven heel | `woordgroepen` | `docs/regie.md` | ja | A | getest | |
| 38 | Herhaling in beeld | Vanaf 5 seconden een vraag, vanaf 7 dringend | `beeld.keuze` | `docs/video-first.md` | skill | B, op `tafereel` | getest | Ziet alleen wat de redactie zelf hetzelfde noemt |

## Stem en geluid

| Nr | Onderdeel | Vaste keuze | Instelling | Uitleg | Vanzelf | Controle | Schoon | Blijft onzeker |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 21 | Fenrir | De standaardstem | `config/stemmen.json` | `docs/regie.md` | ja | A | getest | Karakter is alleen te horen |
| 22 | Heart | Alleen op verzoek, `--stem vrouw` | `config/stemmen.json` | `docs/regie.md` | op verzoek | A | getest | |
| 35 | Uitspraken van betrokkenen | Eén tot drie, met ondertitel en vertaling | `origineel` | `docs/video-first.md` | skill | A op gelijklopen, C op vertaling | gelezen | Vertaling zonder moedertaalspreker |
| 36 | Omgevingsgeluid | Zacht onder de stem, hoorbaar in een rust | `bronGeluid`, `hoorbaar` | `docs/video-first.md` | skill | A op volume, B als niets is genoteerd | gelezen | Claude kan niet luisteren |
| 37 | Menselijk moment | Vier tot zes seconden, kaart stil, stem zwijgt | `mens`, `beeld.keuze` | `docs/video-first.md` | skill | B | getest | |
| 39 | Mix | Rond -15 LUFS, stem minstens 9 dB boven elk accent, geen muziek | `scripts/geluid.ts` | `docs/audio-branding.md` | ja | A | getest | |

## Controle, rechten en oplevering

| Nr | Onderdeel | Vaste keuze | Instelling | Uitleg | Vanzelf | Controle | Schoon | Blijft onzeker |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 40 | Technische filmcontrole | Na elke render | `scripts/controle.py` | `docs/ontwikkeling.md` | skill | A | getest | |
| 41 | Visuele eindcontrole | Stilstaande beelden op telefoonmaat en twaalf vragen | `scripts/kijkblad.py` | `docs/regie.md` | skill | C | gelezen | Claude ziet beelden en geen beweging |
| 42 | Journalistieke eindcontrole | Negentien vragen met bron en tijd | | `docs/editorial.md` | skill | C | gelezen | |
| 43 | Bronvermelding | Bronnenlijst uit het bestand en de montage | `scripts/bronnenlijst.ts` | `docs/format.md` | ja | A | getest | |
| 44 | Herkomst en bewerking | Maker, plaats, datum en elke bewerking per beeld | `beeld.json` | `docs/video-first.md` | skill | A op velden, C op waarheid | gelezen | |
| 45 | Toestemming | De gebruiker regelt het, Claude vraagt niets | `toestemming` in `beeld.json` | `vrijgeven.md` bij de skill | ja | A bij publicatie | getest | |
| 46 | Publicatieblokkade | Stopt op alles wat niet is vrijgegeven | `--publicatie` | `vrijgeven.md` bij de skill | ja | A | getest | |
| 47 | Documenten | Gemaakt uit de montage zelf | `keurDocumenten` in `scripts/bronnenlijst.ts` | `docs/format.md` | ja | B, regel `DOCUMENT` | getest | |
| 48 | Opleverbestanden | Film, preview, tekst, bronnen, metingen en één zip | `scripts/oplevering.py` | `docs/format.md` | skill | A als iets mist | getest | |
| 49 | Oude afleveringen | Houden hun eigen versie van het format | `formaat` | `docs/format.md` | ja | A | getest | |
| 50 | News en Explainer | Eigen skill, eigen instellingen, versie vanaf 101 | `productie`, `formaat` | `docs/ontwikkeling.md` | ja | A | getest | Gedeelde code die voor beide verandert |

## Wat buiten de repository ligt

| Wat | Soort | Zonder dit |
| --- | --- | --- |
| Node-pakketten en Python-pakketten | Komen vanzelf, versies liggen vast | Niets werkt |
| Chromium, `ffmpeg`, `jq` | Staan in de omgeving, anders zie stap 1 van de skill | Geen render |
| Stemmodel Kokoro, 350 MB van github.com | Komt vanzelf bij de eerste stem | Piper als noodstem |
| Meeleesmodel Whisper, van huggingface.co | Komt vanzelf bij `beeld.py luister` | Uitspraken niet na te lezen |
| Uitknipmodel voor portretten, van github.com | Komt vanzelf bij `vrijstaand` | Rond portret |
| Nieuwssites | De gebruiker staat ze toe in de omgeving | Minder bronnen, te melden in de oplevering |
| Copernicus, EOX, PDOK, USGS, NASA | Alleen bij satelliet, straten of natuur | Een andere vorm op de kaart |
| Nieuwsclips | Per aflevering opgehaald, staan in `prive/` en niet in git | Een proefvenster. De film is dan alleen met nieuwe kopieën opnieuw te maken |

Er zijn geen sleutels of wachtwoorden nodig en er staan er geen in de repository.
