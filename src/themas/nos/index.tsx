import '@fontsource-variable/figtree/index.css';
import {Audio} from '@remotion/media';
import {useMemo} from 'react';
import {AbsoluteFill, staticFile} from 'remotion';
import {Kaartobjecten} from '../../kaart/Kaartobjecten.tsx';
import {Geluid} from '../../lagen/Geluid.tsx';
import {ENKEL, maakOndertitels} from '../../ondertitels.ts';
import type {Thema, VerhaalProps} from '../types.ts';
import {laadAtlas, type Atlas} from './atlas.ts';
import {Grondlaag, Kaart} from './Kaart.tsx';
import {Labels} from './Labels.tsx';
import {planLabels} from './labels.ts';
import {Artikel, Begin, Onderhelft, Ondertitels, Slot, Teken, Venster, Vlakkaart, Zones} from './Lagen.tsx';
import {maakNadruk} from './nadruk.ts';
import {penseel} from './objecten.ts';
import {maakRegie} from './regie.ts';
import {kleuren, letter} from './tokens.ts';

const Verhaal: React.FC<VerhaalProps> = ({aflevering, tijdlijn, plan, lens, lagen, grond, objecten, data, zones}) => {
  const atlas = data as Atlas;
  const {nadruk, regie, labels, ondertitels, accent} = useMemo(() => {
    const nadruk = maakNadruk(aflevering, plan, atlas);
    const regie = maakRegie(plan);
    return {
      nadruk, regie, labels: planLabels(aflevering, plan, atlas, nadruk, regie), ondertitels: maakOndertitels(tijdlijn, ENKEL),
      accent: new Set(plan.woorden.flatMap((g) => g.woorden.filter((w) => w.accent).map((w) => w.van))),
    };
  }, [aflevering, tijdlijn, plan, atlas]);
  return (
    <AbsoluteFill style={{backgroundColor: kleuren.achtergrond}}>
      <Kaart lens={lens} atlas={atlas} nadruk={nadruk} ringenVan={plan.volgVan + 6} />
      {lagen.length > 0 && <Grondlaag lens={lens} lagen={lagen} grond={grond} />}
      <Kaartobjecten lens={lens} objecten={objecten} stijl={penseel} />
      <Labels labels={labels} lens={lens} />
      <Onderhelft vlak={regie.vlak} />
      {regie.hoofd.map((h, i) => (h.soort === 'venster' ? <Venster key={i} h={h} lens={lens} /> : <Vlakkaart key={i} h={h} />))}
      {regie.artikelen.map((a, i) => <Artikel key={i} a={a} />)}
      {plan.tekens.map((t, i) => <Teken key={i} {...t} />)}
      {aflevering.opening && <Begin bovenregel={aflevering.opening.bovenregel} kop={aflevering.opening.kop} klok={aflevering.opening.klok} tot={plan.openingTot} />}
      <Ondertitels blokken={ondertitels} accent={accent} van={plan.openingTot - 4} tot={plan.volgVan} />
      <Slot van={plan.volgVan} />
      {aflevering.soort === 'demo' && <div style={{position: 'absolute', top: 96, right: 40, background: kleuren.donker, color: kleuren.wit, fontFamily: letter.familie, fontWeight: letter.kop, fontSize: 30, padding: '4px 16px 7px'}}>STYLE TEST</div>}
      {zones && <Zones />}
      <Audio src={staticFile(tijdlijn.mix ?? tijdlijn.audio)} />
      <Geluid {...plan.geluid} />
    </AbsoluteFill>
  );
};

export const nos: Thema = {
  naam: 'NOS',
  omschrijving: 'Lichte vectorkaart met duidelijke grenzen, zwarte koppen op wit en rood als enige accent',
  letters: [500, 600, 700, 800, 850].map((d) => `${d} 50px ${letter.familie}`),
  penseel,
  laad: laadAtlas,
  Verhaal,
};
