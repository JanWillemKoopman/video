import {Audio} from '@remotion/media';
import {useEffect, useMemo, useState} from 'react';
import {AbsoluteFill, cancelRender, Easing, interpolate, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
import {zoekMoment, type Aflevering, type Beeld as Beeldbestand, type Tijdlijn} from './aflevering.ts';
import {laadVlaggen} from './kaart/vlaggen.ts';
import {Globe} from './kaart/Globe.tsx';
import {klem, verloop} from './kaart/geo.ts';
import type {Grond, GrondLaag} from './kaart/grond.ts';
import {gedoofd, Kaartobjecten, type GeoBestanden} from './kaart/Kaartobjecten.tsx';
import {Grenzen} from './kaart/Grenzen.tsx';
import {bol, maakLens, projecteer} from './kaart/projectie.ts';
import {Grafiek} from './lagen/Grafiek.tsx';
import {Bronkaart, Infokaart, type Jaarreeks} from './lagen/Infokaart.tsx';
import {Klimaatgrafiek} from './lagen/Klimaatgrafiek.tsx';
import {Koptekst, Kopverloop} from './lagen/Koptekst.tsx';
import {Markering} from './lagen/Markering.tsx';
import {Mediavenster, Opening, Sluier} from './lagen/Mediavenster.tsx';
import {Ondertiteling} from './lagen/Ondertiteling.tsx';
import {Geluid} from './lagen/Geluid.tsx';
import {Openingstitel} from './lagen/Openingstitel.tsx';
import {Slot} from './lagen/Slot.tsx';
import {Staafgrafiek} from './lagen/Staafgrafiek.tsx';
import {Sterren} from './lagen/Sterren.tsx';
import {frame, maakPlan, NOOIT} from './plan.ts';
import {fotozicht, schuifdeel} from './geo/rekenen.ts';
import {maakSatellietzicht} from './kaart/satellietzicht.ts';
import {kiesThema} from './themas/namen.ts';
import {Meting} from './Meting.tsx';
import {THEMAS} from './themas/register.ts';
import type {Proefgrond, Thema} from './themas/types.ts';
import './letters.ts';
import {FPS, kleur, letter, schaduw, veilig} from './thema.ts';

export type VideoProps = {naam: string; aflevering: Aflevering | null; tijdlijn: Tijdlijn | null; reeksen: Record<string, Jaarreeks>; beelden: Record<string, Beeldbestand>; geo: GeoBestanden;
  /** Naam van het thema. Leeg volgt de aflevering, en die is NOS tenzij hij historisch is. */ theme?: string;
  /** Alleen tijdens het ontwerpen: laat zien waar de knoppen en tekst van de apps komen. */ zones?: boolean;
  /** Alleen in technische proefbeelden: laat zien waarom de camera staat waar hij staat. */ diagnose?: boolean;
  /** Schrijft per frame naar de console waar alles echt staat, voor scripts/schermcontrole.py. */ meting?: boolean;
  /** Alleen in de proefbank, scripts/visuals.ts: de ondergrond en of de ondertitel meedoet. */ proef?: Proefgrond};

/** Eén compositie voor elke aflevering. Alles wat verschilt komt uit het invoerbestand. */
export const Video: React.FC<VideoProps> = ({aflevering, tijdlijn, reeksen, beelden, geo, theme, zones = false, diagnose = false, meting = false, proef}) => {
  const thema = THEMAS[kiesThema(theme, aflevering)];
  // De titel meet zijn eigen breedte, dus de letters moeten eerst geladen zijn.
  const {delayRender, continueRender} = useDelayRender();
  const [klaar, zetKlaar] = useState<{data: unknown} | null>(null);
  const [wacht] = useState(() => delayRender('Lettertypen laden'));
  useEffect(() => {
    const vlaggen = (aflevering?.scenes ?? []).flatMap((s) => s.objecten.flatMap((o) => (o.soort === 'vlag' ? [o.land] : [])));
    Promise.all([aflevering && thema.laad?.(aflevering), laadVlaggen(vlaggen, staticFile), ...thema.letters.map((l) => document.fonts.load(l))])
      .then(([data]) => {
        zetKlaar({data});
        continueRender(wacht);
      })
      .catch(cancelRender);
  }, [wacht, continueRender, aflevering, thema]);
  if (!aflevering || !tijdlijn) throw new Error('Geen invoer. Draai eerst scripts/spraak.py voor deze aflevering.');
  if (!klaar) return null;
  if (aflevering.werkwijze !== 3 && thema !== THEMAS.default) throw new Error(`Thema ${thema.naam} hoort bij het verhaaltemplate. Deze aflevering heeft werkwijze ${aflevering.werkwijze} en kan alleen in default.`);
  const beeld = <Beeld aflevering={aflevering} tijdlijn={tijdlijn} reeksen={reeksen} beelden={beelden} geo={geo} Verhaal={thema.Verhaal} data={klaar.data} zones={zones} diagnose={diagnose} proef={proef} />;
  return meting ? <AbsoluteFill>{beeld}<Meting /></AbsoluteFill> : beeld;
};

/** Achtervoegsel van de laag met het ruimere satellietbeeld. */
const RUIM = '~ruim';

const Beeld: React.FC<{aflevering: Aflevering; tijdlijn: Tijdlijn; reeksen: Record<string, Jaarreeks>; beelden: Record<string, Beeldbestand>; geo: GeoBestanden; Verhaal: Thema['Verhaal']; data: unknown; zones: boolean; diagnose: boolean; proef?: Proefgrond}> = ({aflevering, tijdlijn, reeksen, beelden, geo, Verhaal, data, zones, diagnose, proef}) => {
  const f = useCurrentFrame();
  const verhaal = aflevering.werkwijze === 3;
  const plan = useMemo(() => maakPlan(aflevering, tijdlijn, beelden, geo), [aflevering, tijdlijn, beelden, geo]);
  const lagen = useMemo(() => {
    const ids = aflevering.scenes.flatMap((s) => [...s.objecten.flatMap((o) => (o.soort === 'luchtfoto' || o.soort === 'gebouwen' ? [o.data] : [])), ...s.geo.flatMap((g) => (g.soort === 'satelliet' ? g.beelden.map((b) => b.data) : []))]);
    const uit = [...new Set(ids)].map((id) => ({id, geo: geo[id]}) as GrondLaag);
    if ((aflevering.cameravoering?.versie ?? 0) < 2) return uit;
    // Het ruimere beeld van dezelfde dag ligt onder alle andere. Het is pas te zien als het scherpe beeld het scherm niet meer vult.
    const ruim = uit.flatMap(({id, geo: g}): GrondLaag[] => (g.soort === 'luchtfoto' && g.ruim ? [{id: `${id}${RUIM}`, geo: {...g, ...g.ruim, pad: g.pad.replace(g.bestand, g.ruim.bestand)}}] : []));
    return [...ruim, ...uit];
  }, [aflevering, geo]);
  const objecten = useMemo(() => plan.scenes.flatMap((s) => s.objecten), [plan]);
  // Vanaf versie 2 van de automatische camera lost een satellietbeeld op voordat zijn rand in beeld komt.
  const satelliet = useMemo(() => new Map((aflevering.cameravoering?.versie ?? 0) < 2 ? [] : lagen.flatMap((l) => (l.geo.soort === 'luchtfoto' ? [[l.id, {vak: l.geo.vak, zicht: maakSatellietzicht(plan.camera.stand, l.geo.vak)}] as const] : []))), [aflevering, lagen, plan]);
  const grond = useMemo((): Grond => {
    const uit: Grond = {};
    for (const l of lagen) for (const o of objecten) {
      if (o.soort === 'onthulling' && o.geo === l.geo) uit[l.id] = {onthuld: verloop(f, o.van, o.van + o.duur * FPS)};
      if (o.soort === 'gebouwen' && o.geo === l.geo) {
        // Het gebouw komt snel op en veert heel licht na.
        const t = (f - o.van) / FPS;
        uit[l.id] = {hoofd: t <= 0 ? 0 : Math.min(1, 1 - Math.exp(-4.6 * t) * Math.cos(2.2 * t)), omgeving: klem((f - o.omgevingVan) / 24)};
      }
    }
    // Meer satellietbeelden van dezelfde plek liggen in volgorde op elkaar. Elk beeld komt op zijn eigen woord.
    for (const s of plan.scenes) {
     const inBericht: Record<string, number> = {};
     for (const t of s.geo) if (t.g.soort === 'satelliet') for (const [i, b] of t.g.beelden.entries()) {
      // Komt hetzelfde beeld in twee berichten voor, dan telt het bericht dat nu te zien is.
      if (uit[b.data] && (f < t.van || f >= t.tot + 30)) continue;
      const p = verloop(f, i ? t.op[b.bij] : t.van, (i ? t.op[b.bij] : t.van) + t.g.duur * FPS);
      if (t.g.overgang === 'schuif' && i) {
        // De scheiding loopt over het scherm en niet over het hele beeld. Het ruimere beeld eronder heeft een ander vak en rekent zelf.
        const nu = maakLens(plan.camera.stand(f / FPS));
        for (const l of lagen) if ((l.id === b.data || l.id === `${b.data}${RUIM}`) && l.geo.soort === 'luchtfoto') {
          const [w, z, o, n] = l.geo.vak;
          const [x0, x1] = [w, o].map((lon) => projecteer(nu, bol(lon, (n + z) / 2))?.[0]);
          uit[l.id] = {onthuld: schuifdeel(x0 ?? 0, x1 ?? 1080, p)};
        }
      }
      else uit[b.data] = {zicht: (inBericht[b.data] = fotozicht(inBericht[b.data], p))};
     }
    }
    for (const [id] of satelliet) if (id.endsWith(RUIM) && uit[id]?.onthuld === undefined) uit[id] = {...uit[id.slice(0, -RUIM.length)]};
    // Ligt er een later beeld helemaal overheen, dan doet het vorige niet meer mee. Anders schemert november door december tijdens het oplossen.
    const bedekt = [...satelliet].flatMap(([id, {vak}], i, rij) => (rij.slice(i + 1).some(([na, q]) => (uit[na]?.zicht ?? 1) >= 1 && (uit[na]?.onthuld ?? 1) >= 1 && vak.every((v, k) => Math.abs(v - q.vak[k]) < 1e-6)) ? [id] : []));
    for (const [id, {zicht}] of satelliet) uit[id] = {...uit[id], zicht: bedekt.includes(id) ? 0 : (uit[id]?.zicht ?? 1) * zicht(f)};
    return uit;
  }, [f, lagen, objecten, plan, satelliet]);
  const lens = useMemo(() => maakLens(plan.camera.stand(f / FPS)), [plan, f]);
  const laatste = plan.scenes.length - 1;

  // Nederland blijft na de eerste keer uitgelicht. Een provincie dooft aan het eind van de scène.
  const nlVan = Math.min(...plan.scenes.flatMap((s) => s.uitlichten.filter((u) => u.gebied === 'nederland').map((u) => u.van)));
  const op = (van: number, tot = NOOIT) =>
    interpolate(f, [van, van + 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)}) *
    interpolate(f, [tot - 10, tot], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const uitgelicht = [
    {gebied: 'nederland', sterkte: Number.isFinite(nlVan) ? op(nlVan) : 0},
    ...plan.scenes.flatMap((s, i) => s.uitlichten.filter((u) => u.gebied !== 'nederland').map((u) => ({gebied: u.gebied, sterkte: op(u.van, u.tot ?? (i === laatste ? NOOIT : s.eind))}))),
  ];
  const slotVan = plan.scenes[laatste].eind;
  const sluiers = plan.scenes.flatMap((s, i) => [
    ...s.vensters.map((v) => ({van: v.van, tot: v.tot, sterkte: v.plek === 'vol' ? 0 : aflevering.regie ? 0.18 : 0.5})),
    ...s.kaartjes.flatMap((k) => ((k.kaart.soort === 'klimaatstreepjes' && (k.kaart.breed || k.kaart.staven)) || k.kaart.soort === 'grafiek' ? [{van: k.van, tot: i === laatste && !aflevering.slot && k.tot >= s.eind ? NOOIT : k.tot, sterkte: 0.8}] : k.kaart.soort === 'cijfer' && k.kaart.overname ? [{van: k.van, tot: k.tot, sterkte: 0.72}] : k.kaart.soort === 'bronkaart' ? [{van: k.van, tot: k.tot, sterkte: aflevering.regie ? 0.18 : 0.35}] : [])),
  ]);
  const afsluitVan = aflevering.afsluiting ? frame(zoekMoment(tijdlijn.scenes[laatste], aflevering.afsluiting.bij)) : NOOIT;
  const titel = aflevering.opening && <Openingstitel bovenregel={aflevering.opening.bovenregel} kop={aflevering.opening.kop} onderregel={aflevering.opening.onderregel} tot={plan.openingTot} horizon={plan.horizon} />;
  if (verhaal) return <Verhaal aflevering={aflevering} tijdlijn={tijdlijn} plan={plan} lens={lens} geo={geo} lagen={lagen} grond={grond} objecten={objecten} uitgelicht={uitgelicht} data={data} zones={zones} diagnose={diagnose ? beelden : undefined} proef={proef} />;
  const metKop = plan.scenes.filter((s) => s.kop);

  return (
    <AbsoluteFill style={{backgroundColor: kleur.nacht}}>
      <Sterren />
      {!aflevering.opening?.onderregel && titel}
      <Globe lens={lens} lagen={lagen} grond={grond} />
      <Grenzen lens={lens} uitgelicht={uitgelicht} wereld={aflevering.werkwijze >= 2} />
      {aflevering.opening?.onderregel && titel}
      {metKop.map((s) => (
        <Kopverloop key={s.id} van={s.kopVan} tot={s === metKop[metKop.length - 1] && !aflevering.slot ? NOOIT : s.eind} />
      ))}
      {objecten.length > 0 && <Kaartobjecten lens={lens} objecten={objecten} />}
      {plan.scenes.map((s) => (
        <AbsoluteFill key={s.id}>
          {s.markeringen.map((m) => (
            <Markering key={m.naam} lens={lens} {...m} />
          ))}
        </AbsoluteFill>
      ))}
      <Sluier blokken={sluiers} />
      {plan.scenes.flatMap((s) => s.vensters.filter((v) => v.plek === 'vol').map((v) => <Mediavenster key={`${s.id}${v.beeld}`} lens={lens} {...v} />))}
      {metKop.map((s, i) => (
        <Koptekst key={s.id} passend={aflevering.werkwijze === 2} tekst={s.kop!} van={s.kopVan} tot={i === metKop.length - 1 && !aflevering.slot ? NOOIT : s.eind} nummer={i + 1} aantal={metKop.length} />
      ))}
      {plan.scenes.flatMap((s, si) => s.kaartjes.map(({kaart, plek, van, tot, jaren, overzichtVan, punten}, i) => {
        const key = `${s.id}${i}`;
        const einde = si === laatste && !aflevering.slot && tot >= s.eind ? NOOIT : tot;
        if (kaart.soort === 'bronkaart') return <Opening key={key} lens={lens} vanPlaats={kaart.vanPlaats} plek={plek} van={van} tot={einde}><Bronkaart kaart={kaart} /></Opening>;
        if (kaart.soort === 'grafiek') return <Grafiek key={key} kaart={kaart} punten={punten} van={van} tot={einde} />;
        const reeks = kaart.soort === 'klimaatstreepjes' ? reeksen[kaart.data] : undefined;
        if (kaart.soort === 'klimaatstreepjes' && kaart.staven && reeks) return <Staafgrafiek key={key} van={van} tot={einde} boven={kaart.boven} bron={kaart.bron} reeks={reeks} jaren={jaren} overzichtVan={overzichtVan} />;
        if (kaart.soort === 'klimaatstreepjes' && kaart.breed && reeks) {
          const m = s.markeringen[0];
          return <Klimaatgrafiek key={key} van={van} tot={einde} boven={kaart.boven} bron={kaart.bron} reeks={reeks} jaren={jaren} overzichtVan={overzichtVan} vanPunt={m ? projecteer(lens, bol(...m.plaats)) : null} />;
        }
        const net = kaart.soort === 'cijfer' && kaart.telt ? s.objecten.find((o) => o.soort === 'netwerk') : undefined;
        if (kaart.soort === 'headline') return null;
        return <Infokaart key={key} kaart={kaart} van={van} tot={einde} reeks={reeks} geteld={net ? gedoofd(net, f) : undefined} />;
      }))}
      {plan.scenes.flatMap((s) => s.vensters.filter((v) => v.plek !== 'vol').map((v) => <Mediavenster key={`${s.id}${v.beeld}`} lens={lens} {...v} />))}
      {aflevering.afsluiting && f >= afsluitVan && (
        <div style={{position: 'absolute', left: veilig.links, right: veilig.rechts, top: 1248, whiteSpace: 'nowrap', opacity: op(afsluitVan), fontFamily: letter.tekst, fontWeight: 700, fontSize: 33, color: kleur.creme, textShadow: schaduw}}>{aflevering.afsluiting.regel}</div>
      )}
      {aflevering.slot && <Slot {...aflevering.slot} van={slotVan} />}
      <Ondertiteling blokken={plan.ondertitels} />
      {aflevering.soort === 'demo' && (
        <div style={{position: 'absolute', top: 150, right: 60, background: kleur.oranje, color: kleur.inkt, fontFamily: letter.kop, fontWeight: 800, fontSize: 44, padding: '4px 20px', borderRadius: 10}}>DEMO, geen nieuws</div>
      )}
      <Audio src={staticFile(tijdlijn.mix ?? tijdlijn.audio)} />
      <Geluid {...plan.geluid} />
    </AbsoluteFill>
  );
};
