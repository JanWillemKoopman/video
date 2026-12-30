import {Audio} from '@remotion/media';
import {AbsoluteFill, interpolate, Easing, staticFile, useCurrentFrame} from 'remotion';
import {Globe} from '../../kaart/Globe.tsx';
import {Grenzen} from '../../kaart/Grenzen.tsx';
import {Kaartobjecten} from '../../kaart/Kaartobjecten.tsx';
import {STANDAARD} from '../../kaart/penseel.ts';
import {Geluid} from '../../lagen/Geluid.tsx';
import {Sterren} from '../../lagen/Sterren.tsx';
import {Artikel, Begin, Leesrand, Plaatslabel, Teken, Venster, Vlakkaart, Volgknop, Volgtitel, Woorden} from '../../lagen/Verhaal.tsx';
import {NOOIT} from '../../plan.ts';
import {kleur, letter} from '../../thema.ts';
import type {Thema, VerhaalProps} from '../types.ts';

/** De oorspronkelijke stijl: satellietbeeld, donkere ruimte en oranje accenten. De lagen staan in src/lagen/, de kleuren in src/thema.ts. */
const Verhaal: React.FC<VerhaalProps> = ({aflevering, tijdlijn, plan, lens, lagen, grond, objecten, uitgelicht}) => {
  const f = useCurrentFrame();
  const laatste = plan.scenes.length - 1;
  const volg = interpolate(f, [plan.volgVan, plan.volgVan + 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)});
  const media = plan.scenes.flatMap((s) => [...s.vensters.map((v) => ({van: v.van, tot: v.tot})), ...s.kaartjes.filter((k) => k.kaart.soort !== 'headline').map((k) => ({van: k.van, tot: k.tot}))]);
  return (
    <AbsoluteFill style={{backgroundColor: kleur.nacht}}>
      <Sterren />
      <Volgtitel van={plan.volgVan + 6} />
      <Globe lens={lens} lagen={lagen} grond={grond} />
      <Grenzen lens={lens} uitgelicht={uitgelicht} wereld />
      <Kaartobjecten lens={lens} objecten={objecten} />
      <AbsoluteFill style={{opacity: 1 - volg}}><Leesrand /></AbsoluteFill>
      {aflevering.opening && <Begin bovenregel={aflevering.opening.bovenregel} kop={aflevering.opening.kop} klok={aflevering.opening.klok} tot={plan.openingTot} />}
      {plan.scenes.flatMap((s) => s.markeringen.map((m) => <Plaatslabel key={`${s.id}${m.naam}${m.van}`} lens={lens} {...m} tot={Math.min(m.tot, s.eind + 6, plan.volgVan)} />))}
      {plan.scenes.flatMap((s, si) => s.kaartjes.map(({kaart, van, tot, punten}, i) => {
        const einde = Math.min(si === laatste ? plan.volgVan : NOOIT, tot);
        if (kaart.soort !== 'headline') return <Vlakkaart key={`${s.id}${i}`} kaart={kaart} punten={punten} van={van} tot={einde} />;
        return <Artikel key={`${s.id}${i}`} {...kaart} van={van} tot={einde} alleen={!media.some((m) => m.van < tot - 5 && m.tot > van + 5)} />;
      }))}
      {plan.scenes.flatMap((s) => s.vensters.map((v, i) => <Venster key={`${s.id}${i}`} {...v} />))}
      {plan.tekens.map((t, i) => <Teken key={i} {...t} />)}
      <Woorden groepen={plan.woorden.filter((g) => g.tot > plan.openingTot)} tot={plan.volgVan} />
      <Volgknop van={plan.volgVan} />
      {aflevering.soort === 'demo' && <div style={{position: 'absolute', top: 96, right: 50, background: kleur.oranje, color: kleur.inkt, fontFamily: letter.kop, fontWeight: 800, fontSize: 36, padding: '2px 16px 4px', borderRadius: 8}}>STYLE TEST</div>}
      <Audio src={staticFile(tijdlijn.mix ?? tijdlijn.audio)} />
      <Geluid {...plan.geluid} />
    </AbsoluteFill>
  );
};

export const standaard: Thema = {
  naam: 'default',
  omschrijving: 'Satellietbeeld, donkere ruimte, oranje accenten en grote filmtitels',
  letters: [`600 50px ${letter.kop}`, `800 50px ${letter.kop}`, `600 50px ${letter.tekst}`, `700 50px ${letter.tekst}`],
  penseel: STANDAARD,
  Verhaal,
};
