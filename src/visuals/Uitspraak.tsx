import {Img, staticFile} from 'remotion';
import {formaatVan} from '../format.ts';
import {Kaart, Klein, Strook, useKlok} from './onderdelen.tsx';
import type {Van} from './soorten.ts';

/**
 * De uitspraakkaart: wat één persoon of instantie zegt, in ruim de helft van het scherm. Vier vormen die je niet kunt verwarren.
 * Een citaat heeft een rood aanhalingsteken en is letterlijk. Een standpunt heeft een blauwe lijn en zegt dat het onze samenvatting is.
 * Een instantie heeft een vlag of letters in plaats van een gezicht. Een persoon heeft wel een gezicht maar geen uitspraak: zijn naam is
 * het grootst en eronder staat waarom hij in het nieuws is. De regels voor het gebruik staan onder Uitspraken in docs/visuals.md.
 */
type Uit = Van<'uitspraak'>;
const Teken: React.FC<{maat: number; kleur: string}> = ({maat, kleur}) => (
  <svg viewBox="0 0 40 30" width={maat} height={maat * 0.75} style={{flex: 'none', display: 'block'}} fill={kleur}><path d="M0 30V17Q0 4 14 0L16.5 4.6Q9 7.6 8.6 14H16.5V30ZM22 30V17Q22 4 36 0L38.500 4.600Q31 7.600 30.600 14H38.500V30Z" /></svg>
);
/** Het gezicht in een rond kader, of de vlag of letters van een instantie. */
const Rond: React.FC<{v: Uit; maat: number}> = ({v, maat}) => {
  const {h, s} = useKlok();
  const b = v.beeld ? h.beelden[v.beeld] : undefined;
  const vlak = {width: maat, height: maat, borderRadius: '50%', overflow: 'hidden', flex: 'none', position: 'relative', background: s.kleur.blauwvlak, boxShadow: `0 0 0 2px ${s.kleur.vlak}, 0 0 0 3px ${s.kleur.lijn}`} as const;
  if (b && !b.proef) {
    // De kortste kant van de foto vult het rondje, daarna zoomt hij op het gezicht.
    const k = (maat * v.zoom) / Math.min(b.breedte, b.hoogte);
    const [w, hoog] = [b.breedte * k, b.hoogte * k];
    const plek = (deel: number, lang: number) => Math.min(0, Math.max(maat - lang, maat / 2 - deel * lang));
    return <div style={vlak}><Img src={staticFile(b.pad)} style={{position: 'absolute', maxWidth: 'none', width: w, height: hoog, left: plek(v.focus[0], w), top: plek(v.focus[1], hoog)}} /></div>;
  }
  if (v.vlag) return <div style={vlak}><Img src={staticFile(`vlag/${v.vlag}.svg`)} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} /></div>;
  const letters = /^[A-Z]{2,4}$/.test(v.naam) ? v.naam : v.naam.split(/\s+/).filter((x) => /^[A-Z]/.test(x)).slice(0, 2).map((x) => x[0]).join('');
  return <div style={{...vlak, display: 'flex', alignItems: 'center', justifyContent: 'center', background: s.kleur.tweede, color: s.kleur.opTweede, fontWeight: s.letter.kop, fontSize: maat * (letters.length > 2 ? 0.33 : 0.4)}}>{letters}</div>;
};
const Wie: React.FC<{v: Uit; groot?: boolean; via?: string}> = ({v, groot, via}) => {
  const {s} = useKlok();
  return (
    <div style={{minWidth: 0, flex: 1}}>
      <div data-past style={{fontSize: groot ? 23 : 17.5, fontWeight: s.letter.kop, letterSpacing: `${s.letter.spatie * 0.6}em`, lineHeight: 1.15}}>{v.naam}</div>
      {v.rol && <div data-past style={{fontSize: 14.5, color: s.kleur.tekst2, lineHeight: 1.25}}>{v.rol}</div>}
      {via && <div data-past style={{fontSize: 14.5, fontWeight: s.letter.sterk, color: s.kleur.tweede, lineHeight: 1.25}}>{via}</div>}
    </div>
  );
};
export const Uitspraak: React.FC<{v: Uit}> = ({v}) => {
  const {h, s, na} = useKlok();
  const b = v.beeld ? h.beelden[v.beeld] : undefined;
  const citaat = v.vorm === 'citaat';
  const persoon = v.vorm === 'persoon';
  // Vanaf versie 10 is een instantie een regel korter en staat er op een samenvatting een gevuld label. Eerdere films houden hun kaart.
  const fijn = !!(formaatVan(h.formaat)?.kaart as {naamplek?: boolean} | undefined)?.naamplek;
  const tint = citaat ? s.kleur.accent : s.kleur.tweede;
  const maat = persoon ? 18.5 : v.tekst.length > 52 ? 21 : v.tekst.length > 24 ? 24 : 27;
  // De woorden komen net na het gezicht, zodat de kijker eerst ziet wie er spreekt.
  const p = na(3, 11);
  const merk = b?.concept || b?.proef ? <Strook toon="label" stijl={{fontSize: 11.5, padding: '2px 6px 3px', flex: 'none'}}>{b.proef ? 'PROEF' : 'CONCEPT'}</Strook> : null;
  const voet = (
    <div style={{display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, marginTop: 11}}>
      <Klein stijl={{fontSize: 13}}>{v.uitTaal ? `Translated from ${v.uitTaal}. ` : ''}{v.bron}</Klein>{merk}
    </div>
  );
  const onze = fijn ? <Strook toon="tweede" stijl={{fontSize: 13, padding: '2px 7px 3px', display: 'inline-block', marginBottom: 6}}>In our words</Strook>
    : <div data-past style={{fontSize: 13.5, fontWeight: s.letter.sterk, color: tint, marginBottom: 4}}>In our words</div>;
  const woorden = <div data-past style={{fontSize: maat, fontWeight: citaat ? s.letter.kop : s.letter.sterk, letterSpacing: `${s.letter.spatie * (citaat ? 1 : 0.6)}em`, lineHeight: 1.17, opacity: p, transform: `translateY(${(1 - p) * 5}px)`, textWrap: 'balance'}}>{citaat ? `“${v.tekst}”` : v.tekst}</div>;
  if (v.portret === 'vrijstaand' && b?.vrij) return (
    // Het uitgeknipte portret staat op de onderrand van de kaart en steekt er met het hoofd bovenuit.
    <div style={{position: 'relative', paddingTop: 34, width: '100%'}}>
      <Kaart stijl={{padding: '15px 16px 12px', minHeight: 150}}>
        <div style={{width: '61%'}}>
          {persoon ? <div style={{marginBottom: 10}}><Wie v={v} groot /></div> : <div style={{marginBottom: 9}}>{citaat ? <Teken maat={27} kleur={tint} /> : fijn ? onze : <div style={{fontSize: 13, fontWeight: s.letter.sterk, color: tint}}>In our words</div>}</div>}
          {woorden}
          {!persoon && <div style={{marginTop: 12}}><Wie v={v} /></div>}
        </div>
        {voet}
      </Kaart>
      <Img src={staticFile(b.vrij.pad)} style={{position: 'absolute', right: 2, bottom: 34, width: '43%', height: 168, objectFit: 'contain', objectPosition: '100% 100%', filter: 'drop-shadow(0 2px 4px rgba(36,56,72,.22))', WebkitMaskImage: 'linear-gradient(#000 84%, transparent)', maskImage: 'linear-gradient(#000 84%, transparent)'}} />
    </div>
  );
  if (fijn && v.vorm === 'instantie') return (
    // Compact: wie en langs welke weg boven, één zin eronder en één bronregel. Zo is hij in één blik te lezen.
    <Kaart stijl={{padding: '12px 16px 11px', borderTop: `4px solid ${tint}`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 11, marginBottom: 9}}><Rond v={v} maat={42} /><Wie v={{...v, rol: v.via ? undefined : v.rol}} via={v.via} /></div>
      {woorden}
      <div style={{marginTop: 7}}><Klein stijl={{fontSize: 13}}>{v.bron}</Klein></div>
    </Kaart>
  );
  return (
    <Kaart stijl={{padding: '15px 17px 12px', borderTop: citaat || persoon ? undefined : `4px solid ${tint}`}}>
      <div style={{display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12}}>
        <Rond v={v} maat={v.vorm === 'instantie' ? 42 : 58} />
        <Wie v={v} groot={persoon} />
        {citaat && <div style={{alignSelf: 'flex-start', marginTop: 3}}><Teken maat={29} kleur={tint} /></div>}
      </div>
      {v.vorm === 'standpunt' && onze}
      {woorden}
      {v.via && <div data-past style={{fontSize: 14, fontWeight: s.letter.sterk, color: tint, marginTop: 7}}>{v.via}</div>}
      {voet}
    </Kaart>
  );
};
