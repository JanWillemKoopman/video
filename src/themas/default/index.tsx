import {Audio} from '@remotion/media';
import {useMemo} from 'react';
import {AbsoluteFill, interpolate, Easing, staticFile, useCurrentFrame} from 'remotion';
import {Globe} from '../../kaart/Globe.tsx';
import {Grenzen} from '../../kaart/Grenzen.tsx';
import {GeoKaart, GeoTekst, heeftGeo} from '../../geo/GeoLaag.tsx';
import {laadAtlas, type Atlas} from '../../kaart/atlas.ts';
import {Kaartobjecten} from '../../kaart/Kaartobjecten.tsx';
import {STANDAARD} from '../../kaart/penseel.ts';
import {Geluid} from '../../lagen/Geluid.tsx';
import {Sterren} from '../../lagen/Sterren.tsx';
import {Artikel, Begin, Leesrand, Plaatslabel, Teken, Venster, Vlakkaart, Volgknop, Volgtitel, Woorden} from '../../lagen/Verhaal.tsx';
import {NOOIT} from '../../plan.ts';
import {kleur, letter} from '../../thema.ts';
import {KaartEffecten} from '../../visuals/Effecten.tsx';
import {OpKaart} from '../../visuals/OpKaart.tsx';
import {maakVisuals} from '../../visuals/plan.ts';
import type {Stijl} from '../../visuals/stijl.ts';
import {Visuals} from '../../visuals/Visuals.tsx';
import type {Thema, VerhaalProps} from '../types.ts';
import {VAKKEN} from '../vakken.ts';

/** De visuals in de kleuren van dit thema: donkere kaarten, oranje als accent en Barlow. */
const visualstijl: Stijl = {
  letter: {familie: letter.tekst, kop: 700, sterk: 700, gewoon: 600, spatie: -0.005},
  kleur: {
    vlak: '#0E1D2B', tekst: '#FFFFFF', tekst2: '#A9B8C4', lijn: '#2B3D4D', baan: '#26394A',
    accent: kleur.oranje, tweede: '#6FB3DC', derde: '#7C93A5', rest: '#4A6072',
    markering: 'rgba(255,122,31,.42)', label: '#26394A', opAccent: kleur.inkt, opTweede: kleur.inkt, opLabel: '#FFFFFF', blauwvlak: '#1D3143', kader: kleur.creme,
  },
  radius: 9, schaduw: '0 9px 30px rgba(2,6,11,.62)', objectschaduw: 'drop-shadow(0 5px 12px rgba(2,6,11,.6))',
  vak: VAKKEN.default,
};

/** De oorspronkelijke stijl: satellietbeeld, donkere ruimte en oranje accenten. De lagen staan in src/lagen/, de kleuren in src/thema.ts. */
const Verhaal: React.FC<VerhaalProps> = ({aflevering, tijdlijn, plan, lens, geo, lagen, grond, objecten, uitgelicht, data, proef}) => {
  const kaal = proef && proef.grond !== 'kaart';
  const f = useCurrentFrame();
  const metGeo = heeftGeo(plan.scenes);
  const visuals = useMemo(() => maakVisuals(plan, false), [plan]);
  const laatste = plan.scenes.length - 1;
  const volg = interpolate(f, [plan.volgVan, plan.volgVan + 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const media = plan.scenes.flatMap((s) => [...s.vensters.map((v) => ({van: v.van, tot: v.tot})), ...s.kaartjes.filter((k) => k.kaart.soort !== 'headline').map((k) => ({van: k.van, tot: k.tot}))]);
  return (
    <AbsoluteFill style={{backgroundColor: proef?.grond === 'transparant' ? 'transparent' : kaal ? '#5D7080' : kleur.nacht}}>
      {!kaal && <><Sterren />
      <Volgtitel van={plan.volgVan + 6} volgnaam={aflevering.volg?.naam} />
      <Globe lens={lens} lagen={lagen} grond={grond} />
      <Grenzen lens={lens} uitgelicht={uitgelicht} wereld />
      {metGeo && <GeoKaart scenes={plan.scenes} lens={lens} atlas={data as Atlas} geo={geo} stijl={visualstijl} penseel={STANDAARD} />}
      <Kaartobjecten lens={lens} objecten={objecten} />
      <AbsoluteFill style={{opacity: 1 - volg}}><Leesrand /></AbsoluteFill></>}
      {aflevering.opening && <Begin bovenregel={aflevering.opening.bovenregel} kop={aflevering.opening.kop} klok={aflevering.opening.klok} tot={plan.openingTot} />}
      {plan.scenes.flatMap((s) => s.markeringen.map((m) => <Plaatslabel key={`${s.id}${m.naam}${m.van}`} lens={lens} {...m} tot={Math.min(m.tot, s.geoTot, plan.volgVan)} />))}
      {plan.scenes.flatMap((s, si) => s.kaartjes.map(({kaart, van, tot, punten}, i) => {
        const einde = Math.min(si === laatste ? plan.volgVan : NOOIT, tot);
        if (kaart.soort !== 'headline') return <Vlakkaart key={`${s.id}${i}`} kaart={kaart} punten={punten} van={van} tot={einde} />;
        return <Artikel key={`${s.id}${i}`} {...kaart} van={van} tot={einde} alleen={!media.some((m) => m.van < tot - 5 && m.tot > van + 5)} />;
      }))}
      {plan.scenes.flatMap((s) => s.vensters.map((v, i) => <Venster key={`${s.id}${i}`} {...v} />))}
      {!kaal && <KaartEffecten scenes={plan.scenes} lens={lens} stijl={visualstijl} />}
      {!kaal && metGeo && <GeoTekst scenes={plan.scenes} lens={lens} atlas={data as Atlas} geo={geo} stijl={visualstijl} vrijVan={() => plan.openingTot} />}
      {visuals.length > 0 && <><OpKaart rij={visuals} lens={lens} stijl={visualstijl} /><Visuals rij={visuals} stijl={visualstijl} /></>}
      {plan.tekens.map((t, i) => <Teken key={i} {...t} />)}
      {proef?.ondertitel !== false && <Woorden groepen={plan.woorden.filter((g) => g.tot > plan.openingTot)} tot={plan.volgVan} />}
      <Volgknop van={plan.volgVan} />
      {aflevering.soort === 'demo' && !proef && <div style={{position: 'absolute', top: 96, right: 50, background: kleur.oranje, color: kleur.inkt, fontFamily: letter.kop, fontWeight: 800, fontSize: 36, padding: '2px 16px 4px', borderRadius: 8}}>STYLE TEST</div>}
      <Audio src={staticFile(tijdlijn.mix ?? tijdlijn.audio)} />
      <Geluid {...plan.geluid} />
    </AbsoluteFill>
  );
};

export const standaard: Thema = {
  naam: 'default',
  omschrijving: 'Satellietbeeld, donkere ruimte, oranje accenten en grote filmtitels',
  letters: [`600 50px ${letter.kop}`, `800 50px ${letter.kop}`, `600 50px ${letter.tekst}`, `700 50px ${letter.tekst}`],
  visualstijl,
  penseel: STANDAARD,
  // De vectorlanden zijn alleen nodig voor geo-effecten. Zonder die effecten blijft alles precies zoals het was.
  laad: async (a) => (heeftGeo(a.scenes) ? laadAtlas() : undefined),
  Verhaal,
};
