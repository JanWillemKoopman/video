import '@fontsource-variable/inter/index.css';
import {Audio} from '@remotion/media';
import {useMemo} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame} from 'remotion';
import {Diagnose} from '../../camera/Diagnose.tsx';
import {GeoKaart, GeoTekst, heeftGeo} from '../../geo/GeoLaag.tsx';
import {strookVan} from '../../geo/labels.ts';
import {Kaartobjecten} from '../../kaart/Kaartobjecten.tsx';
import {RAND} from '../../kaart/satellietzicht.ts';
import {Geluid} from '../../lagen/Geluid.tsx';
import {FPS} from '../../maten.ts';
import {knipVoor, maakOndertitels} from '../../ondertitels.ts';
import {KaartEffecten} from '../../visuals/Effecten.tsx';
import {OpKaart} from '../../visuals/OpKaart.tsx';
import {maakVisuals} from '../../visuals/plan.ts';
import {Visuals} from '../../visuals/Visuals.tsx';
import type {Thema, VerhaalProps} from '../types.ts';
import {laadAtlas, type Atlas} from '../../kaart/atlas.ts';
import {Grondlaag, Kaart} from './Kaart.tsx';
import {Labels} from './Labels.tsx';
import {BIJSCHRIFT, bijschriftOp, planLabels, samenGeplaatst} from './labels.ts';
import {Begin, Ondertitels, Outro, Serietitel, Slot, Teken, Weekpunten, Zones} from './Lagen.tsx';
import {bezetTot, DIRECT} from '../../wissel.ts';
import {openingVan, weekpunten} from '../../opening.ts';
import {Antwoord, Vraag} from './Uitleg.tsx';
import {maakNadruk} from './nadruk.ts';
import {penseel, penseelFijn} from './objecten.ts';
import {kaartmaten} from '../../objectcontrole.ts';
import {kleuren, letter, visualstijl} from './tokens.ts';

/** Zegt zolang het duurt dat een beweging op de kaart uitleg is en geen vastgelegde gebeurtenis. */
const Bijschrift: React.FC<{plan: VerhaalProps['plan']; metStrook: (f: number) => boolean}> = ({plan, metStrook}) => {
  const f = useCurrentFrame();
  const b = bijschriftOp(plan.scenes.flatMap((s) => s.objecten), f);
  if (!b || f < bezetTot(plan.koppen, plan.openingTot, f) || metStrook(f)) return null;
  return <div data-meet={`strook|${b.tekst}`} style={{position: 'absolute', left: BIJSCHRIFT[0], top: BIJSCHRIFT[1], opacity: b.dekking, background: kleuren.wit, color: kleuren.tekst, borderLeft: `7px solid ${kleuren.blauw}`, padding: '8px 18px 10px 14px', fontFamily: letter.familie, fontWeight: letter.sterk, fontSize: 29, letterSpacing: letter.spatie, boxShadow: '0 4px 14px rgba(32,44,56,.18)'}}>{b.tekst}</div>;
};
const Verhaal: React.FC<VerhaalProps> = ({aflevering, tijdlijn, plan, lens, geo, lagen, grond, objecten, data, zones, diagnose, proef}) => {
  const f = useCurrentFrame();
  const kaal = proef && proef.grond !== 'kaart';
  const atlas = data as Atlas;
  const metGeo = heeftGeo(plan.scenes);
  const maten = kaartmaten(aflevering.formaat);
  const stift = useMemo(() => (maten?.fijn ? {...penseelFijn, vormen: maten.vormen} : penseel), [maten]);
  const {nadruk, visuals, labels, geoplan, ondertitels, accent} = useMemo(() => {
    const visuals = maakVisuals(plan, true);
    const nadruk = maakNadruk(aflevering, plan, atlas, visuals);
    return {
      nadruk, visuals, ...planLabels(aflevering, plan, atlas, nadruk, visuals, geo), ondertitels: maakOndertitels(tijdlijn, knipVoor(aflevering.formaat, aflevering.taal, 1)),
      accent: new Set(plan.woorden.flatMap((g) => g.woorden.filter((w) => w.accent).map((w) => w.van))),
    };
  }, [aflevering, tijdlijn, plan, atlas, geo]);
  const {intro, outro} = aflevering;
  // Tot de stem aan het eerste bericht begint, is de duik naar beneden klaar en ligt de aarde voor de titel.
  const introWeg = intro ? Math.round(tijdlijn.scenes[0].zinnen[0].begin * FPS) : 0;
  const opening = openingVan(aflevering);
  const titelTot = opening ? Math.round(opening.titel * FPS) : intro?.direct ? 0 : introWeg;
  const titel = !kaal && !!intro && (f < titelTot || f >= plan.volgVan);
  return (
    <AbsoluteFill style={{backgroundColor: proef?.grond === 'transparant' ? 'transparent' : kleuren.achtergrond}}>
      {titel && <Serietitel naam={intro.naam} regel={intro.regel} van={f < titelTot ? 0 : plan.volgVan} tot={f < titelTot ? titelTot : Infinity} zacht={!!opening} />}
      {!kaal && <><Kaart lens={lens} atlas={atlas} nadruk={nadruk} ringenVan={outro ? Infinity : plan.volgVan + 6} open={titel} />
      {lagen.length > 0 && <Grondlaag lens={lens} lagen={lagen} grond={grond} rand={samenGeplaatst(aflevering) ? RAND : undefined} />}
      {metGeo && <GeoKaart levend={!!aflevering.cameravoering} scenes={plan.scenes} lens={lens} atlas={atlas} geo={geo} stijl={visualstijl} penseel={stift} />}
      <Kaartobjecten lens={lens} objecten={objecten} stijl={stift} />
      </>}
      {!kaal && <KaartEffecten scenes={plan.scenes} lens={lens} stijl={visualstijl} />}
      <OpKaart rij={visuals} lens={lens} stijl={visualstijl} />
      {opening?.naam === 'punten' && !kaal && <Weekpunten punten={weekpunten(aflevering)} lens={lens} tot={Math.round(opening.tot * FPS)} />}
      {!kaal && <Labels labels={labels} lens={lens} />}
      {!kaal && metGeo && <GeoTekst scenes={plan.scenes} lens={lens} atlas={atlas} geo={geo} stijl={visualstijl} geoplan={geoplan} thuis={kaartmaten(aflevering.formaat)?.naamplek} vrijVan={(n) => bezetTot(plan.koppen, plan.openingTot, n)} />}
      {!kaal && <Bijschrift plan={plan} metStrook={metGeo ? (n) => !!strookVan(plan.scenes.flatMap((s) => s.geo), n, bezetTot(plan.koppen, plan.openingTot, n)) : () => false} />}
      <Visuals rij={visuals} stijl={visualstijl} />
      {plan.tekens.map((t, i) => <Teken key={i} {...t} />)}
      {aflevering.opening && <Begin bovenregel={aflevering.opening.bovenregel} kop={aflevering.opening.kop} klok={aflevering.opening.klok} tot={plan.openingTot} />}
      {intro?.direct && !intro.opening && <Begin bovenregel={intro.regel} kop={intro.naam.replace('\n', ' ')} klok={false} tot={Math.round(DIRECT.titel * FPS)} />}
      {plan.koppen.map((k) => k.soort === 'vraag' ? <Vraag key={k.nummer} {...k} groot={opening?.naam === 'vraag'} vlucht={Math.round((opening?.van ?? 0) * FPS)} /> : k.soort === 'antwoord' ? <Antwoord key={k.nummer} {...k} /> : <Begin key={k.nummer} bovenregel={k.plek} kop={k.kop} klok={false} van={k.van} tot={k.tot} voortgang={k} />)}
      {proef?.ondertitel !== false && <Ondertitels blokken={ondertitels} accent={accent} van={plan.openingTot - 4} tot={plan.volgVan} />}
      {outro ? <Outro van={plan.volgVan} knopVan={plan.knopVan} regel={outro.regel} /> : <Slot van={plan.volgVan} volgnaam={aflevering.volg?.naam} />}
      {aflevering.soort === 'demo' && !proef && <div style={{position: 'absolute', top: 96, right: 40, background: kleuren.donker, color: kleuren.wit, fontFamily: letter.familie, fontWeight: letter.kop, fontSize: 30, padding: '4px 16px 7px'}}>STYLE TEST</div>}
      {zones && <Zones />}
      {diagnose && <Diagnose aflevering={aflevering} tijdlijn={tijdlijn} atlas={atlas} geo={geo} beelden={diagnose} lens={lens} camera={plan.camera} />}
      <Audio src={staticFile(tijdlijn.mix ?? tijdlijn.audio)} />
      <Geluid {...plan.geluid} />
    </AbsoluteFill>
  );
};

export const nos: Thema = {
  naam: 'NOS',
  omschrijving: 'Lichte vectorkaart met duidelijke grenzen, zwarte koppen op wit en rood als enige accent',
  visualstijl,
  letters: [400, 500, 600, 650, 700, 750, 800].map((d) => `${d} 50px ${letter.familie}`),
  penseel,
  laad: laadAtlas,
  Verhaal,
};
