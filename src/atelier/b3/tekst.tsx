import {kleuren, letter, vorm} from '../../themas/nos/tokens.ts';
import {klem, loop, uit3} from '../gereedschap.ts';
import {useT} from '../tekst.tsx';

/** De letters van B3: die van The World This Week. Zwart op licht, rood alleen voor het cijfer of het vraagteken, en nergens een schaduw achter letters. */
const basis: React.CSSProperties = {position: 'absolute', fontFamily: letter.familie, letterSpacing: letter.spatie, color: kleuren.tekst, whiteSpace: 'nowrap'};
type Tijd = {op: number; tot: number};
/** Een regel die achter een rand vandaan omhoog schuift. */
const regel = (t: number, op: number, i = 0) => uit3(klem((t - op - i * 0.1) / 0.45));
const Rij: React.FC<{u: number; children: React.ReactNode; stijl?: React.CSSProperties}> = ({u, children, stijl}) => <div style={{overflow: 'hidden', paddingBottom: '0.14em', marginBottom: '-0.14em', ...stijl}}><div style={{transform: `translateY(${(1 - u) * 115}%)`}}>{children}</div></div>;

/** De centrale vraag van de explainer, met de serienaam klein in rood erboven. */
export const Vraagkop: React.FC<Tijd & {serie?: string; regels: string[]; y?: number; maat?: number; /** Witte letters, voor de vraag over donker nieuwsbeeld. */ licht?: boolean}> = ({serie = 'The World Explained', regels, op, tot, y = 166, maat = 158, licht}) => {
  const t = useT(); if (t < op || t >= tot) return null; const weg = loop(t, tot - 0.3, tot);
  return <div style={{...basis, left: 64, top: y, opacity: 1 - weg, transform: `translateY(${-30 * weg}px)`}}>
    <div style={{display: 'inline-block', background: kleuren.rood, color: kleuren.wit, fontWeight: letter.kop, fontSize: 42, lineHeight: 1, padding: '11px 22px 14px', clipPath: `inset(0 ${100 - 100 * regel(t, op)}% 0 0)`}}>{serie}</div>
    <div style={{fontWeight: 800, fontSize: maat, lineHeight: 0.97, letterSpacing: '-0.05em', marginTop: 20, marginLeft: -6, color: licht ? kleuren.wit : undefined}}>{regels.map((r, i) => <Rij key={r} u={regel(t, op + 0.06, i + 1)}>{i === regels.length - 1 && r.endsWith('?') ? <>{r.slice(0, -1)}<span style={{color: licht ? undefined : kleuren.rood}}>?</span></> : r}</Rij>)}</div>
  </div>;
};
/** Een kerncijfer. Boven staat waarvan het een deel is, daaronder het cijfer in rood en dan in gewone taal wat het betekent. */
export const Cijfer: React.FC<Tijd & {kop?: string; cijfer?: string; onder?: string; bron?: string; x?: number; y: number; maat?: number; cijferOp?: number; kopMaat?: number}> = ({kop, cijfer, onder, bron, x = 64, y, maat = 230, op, tot, cijferOp = op, kopMaat = 50}) => {
  const t = useT(); if (t < op || t >= tot) return null; const weg = loop(t, tot - 0.25, tot);
  return <div style={{...basis, left: x, top: y, opacity: 1 - weg}}>
    {kop && <div style={{fontWeight: letter.kop, fontSize: kopMaat, lineHeight: 1.08, whiteSpace: 'pre'}}>{kop.split('\n').map((k, i) => <Rij key={i} u={regel(t, op, i)}>{k}</Rij>)}</div>}
    {cijfer && t >= cijferOp && <Rij u={regel(t, cijferOp)} stijl={{marginTop: 4, marginLeft: -maat * 0.04}}><span style={{fontWeight: 800, fontSize: maat, lineHeight: 0.98, color: kleuren.rood, letterSpacing: '-0.055em', fontVariantNumeric: 'tabular-nums'}}>{cijfer}</span></Rij>}
    {onder && t >= cijferOp && <Rij u={regel(t, cijferOp, 1.4)}><span style={{fontWeight: letter.sterk, fontSize: kopMaat * 0.84, lineHeight: 1.14}}>{onder}</span></Rij>}
    {bron && <div style={{fontWeight: letter.gewoon, fontSize: 28, color: kleuren.tekst2, letterSpacing: 0, marginTop: 10, opacity: regel(t, Math.max(op, cijferOp) + 0.15)}}>{bron}</div>}
  </div>;
};
/** Een naam met een dunne lijn naar het punt waar hij bij hoort. `dx` en `dy` zetten het label naast het punt. */
export const Wijs: React.FC<Tijd & {naam: string; sub?: string; x: number; y: number; dx?: number; dy?: number; maat?: number; stip?: boolean; rood?: boolean}> = ({naam, sub, x, y, dx = 0, dy = -120, op, tot, maat = 42, stip, rood}) => {
  const t = useT(); if (t < op || t >= tot) return null; const u = uit3(klem((t - op) / 0.4)), weg = loop(t, tot - 0.2, tot); const l = Math.hypot(dx, dy);
  // Het label schuift zelf naar binnen als het anders buiten beeld valt. De lijn blijft naar het punt wijzen.
  const breed = Math.max(naam.length * maat * 0.56, (sub?.length ?? 0) * maat * 0.37) + 36, deel = dx > 60 ? 0.12 : dx < -60 ? 0.88 : 0.5; const lx = Math.min(1040 - breed * (1 - deel), Math.max(40 + breed * deel, x + dx));
  return <div style={{opacity: 1 - weg}}>
    {l > 1 && <svg width={1080} height={1920} style={{position: 'absolute', inset: 0}}><line x1={x} y1={y} x2={x + dx * u} y2={y + dy * u} stroke={kleuren.tekst} strokeWidth={4} strokeLinecap="round" />{stip && <circle cx={x} cy={y} r={11 * u} fill={kleuren.rood} stroke="#fff" strokeWidth={4} />}</svg>}
    <div style={{...basis, left: lx, top: y + dy, transform: `translate(${dx > 60 ? '-12%' : dx < -60 ? '-88%' : '-50%'}, ${dy <= 0 ? '-100%' : '0'})`, clipPath: `inset(-30px ${(1 - loop(t, op + 0.12, op + 0.45, uit3)) * 100}% -40px -30px)`}}>
      <div style={{background: rood ? kleuren.rood : kleuren.wit, color: rood ? kleuren.wit : kleuren.tekst, fontWeight: letter.kop, fontSize: maat, lineHeight: 1.1, padding: '8px 18px 11px', boxShadow: vorm.schaduw}}>{naam}{sub && <div style={{fontWeight: letter.sterk, fontSize: maat * 0.7, color: rood ? kleuren.wit : kleuren.tekst2, letterSpacing: '-0.01em'}}>{sub}</div>}</div>
    </div>
  </div>;
};
/** Een rustige kanttekening onder de ondertitel: wat schematisch is, of waar de kaart vandaan komt. */
export const Noot: React.FC<Tijd & {tekst: string; y?: number}> = ({tekst, op, tot, y = 1648}) => { const t = useT(); if (t < op || t >= tot) return null; return <div style={{...basis, left: 64, top: y, fontWeight: letter.gewoon, fontSize: 31, letterSpacing: 0, color: kleuren.tekst2, background: 'rgba(247,248,249,.82)', padding: '4px 10px 6px', marginLeft: -10, opacity: loop(t, op, op + 0.3) * (1 - loop(t, tot - 0.2, tot))}}>{tekst}</div>; };
