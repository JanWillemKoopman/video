import {Audio} from '@remotion/media';
import {useEffect, useMemo, useState} from 'react';
import {AbsoluteFill, cancelRender, Easing, interpolate, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
import {zoekMoment, type Aflevering, type Beeld as Beeldbestand, type Inhoud, type Tijdlijn, type Venster} from './aflevering.ts';
import {planGeluid} from './geluid.ts';
import {isActie} from './kaart/acties.ts';
import {laadVlaggen} from './kaart/vlaggen.ts';
import {isVerhaal} from './kaart/verhaal.ts';
import {maakCamerapad} from './kaart/camera.ts';
import {Globe} from './kaart/Globe.tsx';
import {klem, verloop} from './kaart/geo.ts';
import type {Grond, GrondLaag} from './kaart/grond.ts';
import {gedoofd, Kaartobjecten, type GeoBestanden, type Getimed} from './kaart/Kaartobjecten.tsx';
import {gebieden, Grenzen} from './kaart/Grenzen.tsx';
import {bol, horizon, maakLens, projecteer} from './kaart/projectie.ts';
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
import {Artikel, Begin, Leesrand, maakWoordgroepen, Plaatslabel, Teken, Venster as Verhaalvenster, Vlakkaart, Volgknop, Volgtitel, Woorden} from './lagen/Verhaal.tsx';
import {maakOndertitels} from './ondertitels.ts';
import {FPS, kleur, letter, schaduw, veilig, type Plek} from './thema.ts';

export type VideoProps = {naam: string; aflevering: Aflevering | null; tijdlijn: Tijdlijn | null; reeksen: Record<string, Jaarreeks>; beelden: Record<string, Beeldbestand>; geo: GeoBestanden};

/** Ruim voorbij het einde van elke aflevering. */
const NOOIT = 1e6;
const frame = (s: number) => Math.round(s * FPS);

/** Eén compositie voor elke aflevering. Alles wat verschilt komt uit het invoerbestand. */
export const Video: React.FC<VideoProps> = ({aflevering, tijdlijn, reeksen, beelden, geo}) => {
  // De titel meet zijn eigen breedte, dus de letters moeten eerst geladen zijn.
  const {delayRender, continueRender} = useDelayRender();
  const [klaar, zetKlaar] = useState(false);
  const [wacht] = useState(() => delayRender('Lettertypen laden'));
  useEffect(() => {
    const vlaggen = (aflevering?.scenes ?? []).flatMap((s) => s.objecten.flatMap((o) => (o.soort === 'vlag' ? [o.land] : [])));
    Promise.all([laadVlaggen(vlaggen, staticFile), ...[`600 50px ${letter.kop}`, `800 50px ${letter.kop}`, `600 50px ${letter.tekst}`, `700 50px ${letter.tekst}`].map((l) => document.fonts.load(l))])
      .then(() => {
        zetKlaar(true);
        continueRender(wacht);
      })
      .catch(cancelRender);
  }, [wacht, continueRender, aflevering]);
  if (!aflevering || !tijdlijn) throw new Error('Geen invoer. Draai eerst scripts/spraak.py voor deze aflevering.');
  if (!klaar) return null;
  return <Beeld aflevering={aflevering} tijdlijn={tijdlijn} reeksen={reeksen} beelden={beelden} geo={geo} />;
};

const Beeld: React.FC<{aflevering: Aflevering; tijdlijn: Tijdlijn; reeksen: Record<string, Jaarreeks>; beelden: Record<string, Beeldbestand>; geo: GeoBestanden}> = ({aflevering, tijdlijn, reeksen, beelden, geo}) => {
  const f = useCurrentFrame();
  const verhaal = aflevering.werkwijze === 3;
  const plan = useMemo(() => {
    const vervanger = (v: Venster): Inhoud => {
      if (aflevering.werkwijze >= 2 && v.gebruik !== 'alternatief') throw new Error(`Beeld "${v.beeld}" is niet voorbereid. Een alternatief komt er nooit vanzelf voor in de plaats. Start met scripts/render.ts.`);
      return v.alternatief!;
    };
    const camera = maakCamerapad(aflevering, tijdlijn);
    const scenes = aflevering.scenes.map((s, i) => {
      const tijd = tijdlijn.scenes[i];
      const eind = frame(tijd.eind);
      // Het laatste beeld blijft staan tot voorbij het laatste frame, net als de kaartjes.
      const eindVenster = verhaal && aflevering.volg && i === aflevering.scenes.length - 1 ? frame(zoekMoment(tijd, aflevering.volg.bij)) : aflevering.werkwijze === 2 && i === aflevering.scenes.length - 1 && !aflevering.slot ? frame(tijdlijn.duur) + 15 : eind;
      const op = (m: string) => frame(zoekMoment(tijd, m));
      // Een onderdeel mag iets eerder beginnen, zodat het op het woord zelf al leesbaar is.
      const start = (o: {bij: string; eerder: number}) => op(o.bij) - frame(o.eerder);
      // Opent de film met een beeld of grafiek, dan staat die er al op het eerste frame.
      const opent = (o: {bij: string; eerder: number}, vooraf: number) => (i === 0 && aflevering.werkwijze >= 2 && o.bij === 'begin' ? -vooraf : start(o));
      for (const u of s.uitlichten) if (!gebieden.includes(u.gebied)) throw new Error(`Onbekend gebied "${u.gebied}". Kies nederland, een provincie of de Nederlandse naam van een land, bijvoorbeeld ${gebieden.filter((g) => g.toLowerCase().includes(u.gebied.toLowerCase()) || g[0] === u.gebied[0]).slice(0, 14).join(', ')}.`);
      return {
        ...s, eind, kopVan: i === 0 && !aflevering.opening && s.kopBij === 'begin' ? -30 : op(s.kopBij),
        uitlichten: s.uitlichten.map((u) => ({gebied: u.gebied, van: i === 0 && u.bij === 'begin' ? -30 : op(u.bij), tot: u.tot ? op(u.tot) : undefined})),
        // Kleine plaatsnamen verdwijnen zodra de camera vertrekt, anders schuiven ze door de kop.
        markeringen: s.markeringen.map((m, nr) => {
          const van = op(m.bij);
          const einde = i === aflevering.scenes.length - 1 && !aflevering.slot ? NOOIT : eind;
          const volgende = s.markeringen.slice(nr + 1).find((x) => x.reeks);
          return {...m, van, rustVan: m.reeks && volgende ? op(volgende.bij) : undefined, tot: m.tot ? op(m.tot) : m.klein ? Math.min(einde, frame(camera.vertrekNa(van / FPS)) + 10) : einde, onderregelVan: op(m.onderregelBij ?? m.bij)};
        }),
        // Werkwijze 1: een venster zonder bruikbaar beeld wordt hier vervangen door het alternatief. Werkwijze 2: alleen als de aflevering daar zelf voor kiest.
        kaartjes: [
          ...s.kaartjes.map((k): {kaart: Inhoud | (typeof s.kaartjes)[number]; plek: Plek; van: number; tot: number} => ({kaart: k, plek: 'onder' as Plek, van: opent(k, 8), tot: k.tot ? op(k.tot) : eind})),
          ...s.vensters.filter((v) => !beelden[v.beeld]).map((v) => ({kaart: vervanger(v), plek: v.plek === 'vol' ? ('onder' as Plek) : v.plek, van: start(v), tot: v.tot ? op(v.tot) : eind})),
        ].map((k) => ({...k, jaren: k.kaart.soort === 'klimaatstreepjes' ? k.kaart.jaren.map((j) => ({...j, van: op(j.bij)})) : [], overzichtVan: k.kaart.soort === 'klimaatstreepjes' && k.kaart.overzichtBij ? op(k.kaart.overzichtBij) : undefined, punten: k.kaart.soort === 'grafiek' ? k.kaart.punten.map((p) => ({...p, van: p.bij ? op(p.bij) : undefined})) : []})),
        vensters: s.vensters.filter((v) => beelden[v.beeld]).map((v) => ({...v, bron: beelden[v.beeld], van: opent(v, 30), tot: v.tot ? op(v.tot) : eindVenster, naar: v.naar && {...v.naar, van: op(v.naar.bij), kring: beelden[v.beeld].versie && beelden[v.beeld].versie !== v.uitsnedeVoor ? undefined : v.naar.kring}})),
        // Een object uit een eerdere scène stopt op zijn eigen eind, een luchtfoto hoort bij de grond en blijft liggen.
        objecten: s.objecten.flatMap((o): Getimed[] => {
          const g = 'data' in o ? geo[o.data] : undefined;
          if (o.soort === 'luchtfoto') return o.onthulBij && g?.soort === 'luchtfoto' ? [{soort: 'onthulling', geo: g, van: op(o.onthulBij), tot: o.tot ? op(o.tot) : eind, duur: o.duur, voor: o.voor, na: o.na}] : [];
          // In het verhaaltemplate blijft de handeling doorlopen tot de camera echt vertrokken is.
          if (verhaal) {
            const van = i === 0 && o.bij === 'begin' ? -30 : start(o);
            const deel = {van, tot: o.tot ? op(o.tot) : eindVenster + 16, dooft: true};
            if (o.soort === 'eenheden') return [{...o, ...deel, stopVan: o.stilBij ? op(o.stilBij) : NOOIT}];
            if (o.soort === 'aanval') return [{...o, ...deel, raakVan: op(o.raakBij)}];
            if (o.soort === 'boog') return [{...o, ...deel, breekVan: o.breekBij ? op(o.breekBij) : NOOIT}];
            if (o.soort === 'bouwsel') return [{...o, ...deel, brandVan: o.brandBij ? op(o.brandBij) : NOOIT, donkerVan: o.donkerBij ? op(o.donkerBij) : NOOIT}];
            if (o.soort === 'knal' || o.soort === 'zone' || o.soort === 'storm' || o.soort === 'meteoren' || o.soort === 'sterren' || o.soort === 'stempel') return [{...o, ...deel}];
            if (o.soort === 'vlag') return [{...o, ...deel, altijd: aflevering.vlaggen === true}];
            if (o.soort === 'front') return [{...o, ...deel}];
          }
          const duur = {van: i === 0 && o.bij === 'begin' ? -30 : start(o), tot: o.tot ? op(o.tot) : eind};
          const na = (m?: string) => (m ? op(m) : NOOIT);
          if (o.soort === 'controle' || o.soort === 'rit') {
            if (g?.soort !== 'route') throw new Error(`Scène "${s.id}": ${o.soort} heeft een route nodig, ${o.data} is dat niet.`);
            return [o.soort === 'rit' ? {...o, ...duur, geo: g} : {...o, ...duur, geo: g, stopVan: op(o.stopBij), buitVan: na(o.buitBij)}];
          }
          if (o.soort === 'val') return [{...o, ...duur, dichtVan: op(o.dichtBij)}];
          if (o.soort === 'dartbord') return [{...o, ...duur, tot: o.tot ? op(o.tot) : eindVenster, pijlen: o.pijlen.map((p) => ({...p, raakVan: op(p.raakBij), valtVan: na(p.valtBij)}))}];
          // Vlag en front horen bij de conclusie en blijven in het laatste bericht staan tot het eind van de film.
          if (o.soort === 'vlag') return [{...o, ...duur, tot: o.tot ? op(o.tot) : eindVenster, altijd: aflevering.vlaggen === true}];
          if (o.soort === 'front') return [{...o, ...duur, tot: o.tot ? op(o.tot) : eindVenster}];
          if (isVerhaal(o)) throw new Error(`Scène "${s.id}": ${o.soort} hoort bij werkwijze 3.`);
          if (isActie(o)) return [{...o, ...duur}];
          if (o.soort === 'rook') return [{...o, ...duur}];
          if (o.soort === 'route' && g?.soort === 'route') return [{...o, ...duur, geo: g, stilVan: na(o.stilBij), herstelVan: na(o.herstelBij)}];
          if (o.soort === 'gebouwen' && g?.soort === 'gebouwen') return [{...o, ...duur, geo: g, omgevingVan: op(o.omgevingBij)}];
          if (g?.soort !== 'gebieden') throw new Error(`Scène "${s.id}": ${o.soort} kan niet overweg met het geobestand ${'data' in o ? o.data : ''}.`);
          if (o.soort === 'netwerk') return [{soort: 'netwerk', ...duur, geo: g, plaats: o.van, dooftVan: op(o.dooftBij), dooftTot: op(o.dooftTot)}];
          if (o.soort === 'gebied' || o.soort === 'neerslag') return [{...o, ...duur, geo: g}];
          return [];
        }),
      };
    });
    return {camera, horizon: horizon(maakLens(camera.stand(1))), scenes, geluid: planGeluid(aflevering, tijdlijn, beelden), ondertitels: verhaal ? [] : maakOndertitels(tijdlijn), woorden: verhaal ? maakWoordgroepen(aflevering.scenes, tijdlijn) : [], volgVan: aflevering.volg ? frame(zoekMoment(tijdlijn.scenes.at(-1)!, aflevering.volg.bij)) : NOOIT,
      tekens: aflevering.scenes.flatMap((s, i) => s.tekens.map((t) => ({...t, van: frame(zoekMoment(tijdlijn.scenes[i], t.bij) - t.eerder), tot: frame(t.tot ? zoekMoment(tijdlijn.scenes[i], t.tot) : tijdlijn.scenes[i].eind)}))), openingTot: aflevering.opening ? frame(zoekMoment(tijdlijn.scenes[0], aflevering.opening.tot)) : 0};
  }, [aflevering, tijdlijn, beelden, geo, verhaal]);
  const lagen = useMemo(() => {
    const ids = aflevering.scenes.flatMap((s) => s.objecten.flatMap((o) => (o.soort === 'luchtfoto' || o.soort === 'gebouwen' ? [o.data] : [])));
    return [...new Set(ids)].map((id) => ({id, geo: geo[id]}) as GrondLaag);
  }, [aflevering, geo]);
  const objecten = useMemo(() => plan.scenes.flatMap((s) => s.objecten), [plan]);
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
    return uit;
  }, [f, lagen, objecten]);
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
  if (verhaal) {
    const media = plan.scenes.flatMap((s) => [...s.vensters.map((v) => ({van: v.van, tot: v.tot})), ...s.kaartjes.filter((k) => k.kaart.soort !== 'headline').map((k) => ({van: k.van, tot: k.tot}))]);
    return (
      <AbsoluteFill style={{backgroundColor: kleur.nacht}}>
        <Sterren />
        <Volgtitel van={plan.volgVan + 6} />
        <Globe lens={lens} lagen={lagen} grond={grond} />
        <Grenzen lens={lens} uitgelicht={uitgelicht} wereld />
        <Kaartobjecten lens={lens} objecten={objecten} />
        <AbsoluteFill style={{opacity: 1 - op(plan.volgVan)}}><Leesrand /></AbsoluteFill>
        {aflevering.opening && <Begin bovenregel={aflevering.opening.bovenregel} kop={aflevering.opening.kop} klok={aflevering.opening.klok} tot={plan.openingTot} />}
        {plan.scenes.flatMap((s) => s.markeringen.map((m) => <Plaatslabel key={`${s.id}${m.naam}${m.van}`} lens={lens} {...m} tot={Math.min(m.tot, s.eind + 6, plan.volgVan)} />))}
        {plan.scenes.flatMap((s, si) => s.kaartjes.map(({kaart, van, tot, punten}, i) => {
          const einde = Math.min(si === laatste ? plan.volgVan : NOOIT, tot);
          if (kaart.soort !== 'headline') return <Vlakkaart key={`${s.id}${i}`} kaart={kaart} punten={punten} van={van} tot={einde} />;
          return <Artikel key={`${s.id}${i}`} {...kaart} van={van} tot={einde} alleen={!media.some((m) => m.van < tot - 5 && m.tot > van + 5)} />;
        }))}
        {plan.scenes.flatMap((s) => s.vensters.map((v, i) => <Verhaalvenster key={`${s.id}${i}`} {...v} />))}
        {plan.tekens.map((t, i) => <Teken key={i} {...t} />)}
        <Woorden groepen={plan.woorden.filter((g) => g.tot > plan.openingTot)} tot={plan.volgVan} />
        <Volgknop van={plan.volgVan} />
        {aflevering.soort === 'demo' && <div style={{position: 'absolute', top: 96, right: 50, background: kleur.oranje, color: kleur.inkt, fontFamily: letter.kop, fontWeight: 800, fontSize: 36, padding: '2px 16px 4px', borderRadius: 8}}>STYLE TEST</div>}
        <Audio src={staticFile(tijdlijn.mix ?? tijdlijn.audio)} />
        <Geluid {...plan.geluid} />
      </AbsoluteFill>
    );
  }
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
