# Integratie, voor de hoofdontwikkelaar

Niets hieronder is al doorgevoerd. De bibliotheek staat los en geen bestaande film merkt er iets van.

## 1. Nieuwe bestanden

`src/library/`, `docs/library/`, `scripts/bibliotheek.ts`, `scripts/bibliotheekfilm.ts`, `scripts/bibliotheekmeting.ts` en `tests/bibliotheek.test.ts`.

## 2. Gewijzigde bestaande bestanden

Alleen `package.json` en `package-lock.json`: `three` 0.188.0 en `@types/three` 0.188.0, dezelfde versies als op `claude/explainer-1-0`.

## 3. Mogelijke conflicten

Nagegaan met een proefsamenvoeging (`git merge-tree`) op 2 januari 2027.

| Met | Uitkomst |
| --- | --- |
| `main` (`fb59aa0`) | Geen conflict |
| `claude/explainer-1-0` (`eca55d9`) | Geen conflict in een bestand van de bibliotheek. De conflicten die er zijn, in `CLAUDE.md`, de nieuws-skill, `docs/map-effects.md`, `docs/roadmap.md`, `scripts/bronnenlijst.ts` en `scripts/render.ts`, bestaan al tussen die branch en `main` |

Wat later kan schuren: een nieuw voorwerp in `src/kaart/verhaalsoorten.ts` staat vanzelf in de catalogus, maar zonder zoekwoorden. Voeg die toe in `src/library/catalog/bestaand.ts`.

## 4. Direct bruikbaar

De catalogus en `scripts/bibliotheek.ts`. Ze veranderen niets en helpen beide formats meteen.

## 5. Nog visueel goed te keuren

Alle zes de voorwerpen, op de kaart en in 3D. Begin met blad B, C en F en de film `kaartobjecten`.

## 6. Afhankelijk van een andere branch

`src/library/shared/b3/` bevat vier bestanden van `claude/explainer-1-0`, commit `7b9abd4`: `licht.ts` uit `src/atelier/b3/` en `camera.ts`, `drie.tsx` en `gereedschap.ts` uit `src/atelier/`. Zij zijn gekopieerd omdat `main` ze niet heeft. Is die branch samengevoegd, vervang dan de inhoud van elk bestand door een doorverwijzing:

```ts
// src/library/shared/b3/licht.ts
export * from '../../../atelier/b3/licht.ts';
// src/library/shared/b3/camera.ts, en net zo voor drie.tsx en gereedschap.ts
export * from '../../../atelier/camera.ts';
```

Let op één ding. Explainer 1.3 halveert de schaduwkaart zelf al via `KWALITEIT`. Zet `kaartmaat` in `src/library/shared/toneel.ts` dan terug van 2048 naar 4096, anders gaat hij twee keer door de helft. Vergelijk daarna blad D.

De vijftien onderdelen in `src/library/catalog/elders.ts` krijgen dan `waar: 'hier'`.

## 7. De nieuws-skill

Zet in stap 4 van `.claude/skills/nieuwe-aflevering/SKILL.md` bij het visuele plan één zin:

> Zoek per bericht eerst in de bibliotheek: `node scripts/bibliotheek.ts zoek "<onderwerp>" --format news`. Gebruik alleen wat goedgekeurd is.

## 8. De explainer-skill

Zet in stap 6 van `.claude/skills/nieuwe-explainer/SKILL.md`:

> Zoek per vorm eerst in de bibliotheek: `node scripts/bibliotheek.ts zoek "<onderwerp>" --format explainer`. Zet een voorwerp in je scène met `maakModel` uit `src/library/drie.ts`.

Meer koppeling is niet nodig. Een model is een gewone `THREE.Group` in meters. Scènes in B3 die in eenheden van 10 werken, schalen hem met `schip.groep.scale.setScalar(10 / 333)`.

## 9. De catalogus raadplegen

Zie `docs/library/catalog.md`. Een verwijzing naar `docs/library/README.md` in `CLAUDE.md` is genoeg om een nieuwe sessie op weg te helpen.

## 10. Kleinste centrale wijziging voor de kaart

`docs/library/koppeling-nieuws.patch` koppelt de voorwerpen aan het afleveringsbestand, in `src/kaart/vormen.ts`, `src/kaart/verhaalsoorten.ts`, `src/kaart/schaal.ts`, `src/geo/teken.ts` en `docs/kaartobjecten.md`.

```bash
git apply --check docs/library/koppeling-nieuws.patch
git apply docs/library/koppeling-nieuws.patch
```

Het voorstel is gemaakt op `main` bij `fb59aa0` met deze branch erop. Is `src/kaart/vormen.ts` sindsdien veranderd, dan meldt de eerste regel dat, en zijn het ongeveer vijftien regels om met de hand over te nemen.

Daarna kent een aflevering `containerschip` (bij `eenheden` en `reis`) en `boorplatform` en `havenkraan` (bij `bouwsel`). De gewone `tanker` en het gewone `vliegtuig` krijgen hun nieuwe tekening pas als het format `"vormen": 3` heeft. Zet die in een nieuwe versie in `config/format.json`, dan houden eerdere afleveringen hun oude tekening.

Getest in een losse kopie: een bestaande scène met vier tankers bij Hormuz rendert goed met `"vormen": 3`, op de gewone maat. Alle tests slagen, behalve de test `bestaande code hangt niet van de bibliotheek af`. Die bewaakt precies dit besluit, haal hem bij de koppeling weg. Wat deze koppeling nog niet doet: kielzog, helling in een bocht, een eigen kleur en de bewegende kraan op de kaart.

## 11. Een voorwerp goedkeuren

1. Bekijk de bladen en films, en het voorwerp op een telefoon.
2. Zet in `src/library/catalog/objecten.ts` bij dat voorwerp `status: 'approved'` en `approved: true`.
3. Pas de test `nieuwe voorwerpen zijn nog niet goedgekeurd` aan, want die bewaakt deze stap.
4. Laat de skills ernaar verwijzen, zoals bij 7 en 8.

## 12. Bestaande afleveringen blijven gelijk

Geen bestaand bronbestand is veranderd. Zes beelden uit de aflevering van MVP 6.3 zijn op `main` en op deze branch byte voor byte gelijk. Ook na de koppeling kiest `vormen` in de versie van het format de tekening, zodat een oude film zijn eigen tekening houdt.
