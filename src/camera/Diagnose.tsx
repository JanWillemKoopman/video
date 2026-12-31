import {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import type {Aflevering, Tijdlijn} from '../aflevering.ts';
import type {Bestanden} from '../geo/plan.ts';
import type {Atlas} from '../kaart/atlas.ts';
import type {Camerapad} from '../kaart/camera.ts';
import {projecteer, type Lens} from '../kaart/projectie.ts';
import {FPS} from '../maten.ts';
import type {Beelden} from '../visuals/kaartruimte.ts';
import {VAKKEN} from '../themas/vakken.ts';
import {maakOnderwerpen} from './controle.ts';
import {maakBezet, meet} from './kader.ts';
import {geldend} from './plan.ts';
import {GRENS, type Doos} from './soorten.ts';

/**
 * Laat zien waarom de camera staat waar hij staat. Alleen voor proefbeelden en demonstraties: scripts/render.ts weigert hem in een
 * gewone of openbare film. Hij rekent met dezelfde functies als de planning en de controle, dus wat je ziet is wat het systeem zag.
 */
const KLEUR = {vrij: '#0B8F3C', bezet: '#D9480F', tekst: '#5F3DC4', veld: '#1864AB', 1: '#C2255C', 2: '#E67700', 3: '#868E96', 4: '#868E96'} as const;
const rechthoek = ([x0, y0, x1, y1]: Doos) => ({x: x0, y: y0, width: x1 - x0, height: y1 - y0});

export const Diagnose: React.FC<{aflevering: Aflevering; tijdlijn: Tijdlijn; atlas: Atlas; geo: Bestanden; beelden: Beelden; lens: Lens; camera: Camerapad}> = ({aflevering: a, tijdlijn: t, atlas, geo, beelden, lens, camera}) => {
  const vak = VAKKEN.NOS;
  const f = useCurrentFrame();
  const rij = useMemo(() => a.scenes.map((_, i) => ({...maakOnderwerpen({a, t, atlas, geo, beelden, vak}, i), bezet: maakBezet(a, t, i, vak, beelden)})), [a, t, atlas, geo, beelden, vak]);
  const nr = t.scenes.findLastIndex((s) => f / FPS >= s.begin);
  if (nr < 0 || f >= rij[nr].einde) return null;
  const {op, bezet} = rij[nr];
  const shot = op(f);
  const b = shot.c.berekend;
  const voor = bezet(f);
  const nu = geldend(shot.alle, f).filter((r) => r.prio < 4 && r.o.soort !== 'foto').map((r) => ({...r, m: meet(r.o, r.prio, lens.stand, voor, lens)}));
  const beweegt = camera.delen.some((d) => f / FPS > d.van && f / FPS < d.tot);
  const slecht = nu.filter((r) => r.prio === 1 && r.m.zicht < GRENS.zicht[1]);
  const s = lens.stand;
  const regels = [
    `${b ? b.cam.join(' ') : 'HANDMATIG'}  |  ${beweegt ? 'beweegt' : 'staat'}  |  ${s.breedte < 100 ? s.breedte.toFixed(1) : Math.round(s.breedte)} km breed`,
    `Midden ${s.lon.toFixed(2)}, ${s.lat.toFixed(2)}  |  kanteling ${s.kanteling.toFixed(0)}  |  oordeel ${b?.oordeel ?? 'geen'}`,
    ...(b?.reden ?? shot.c.handmatig ?? 'Oude camera zonder uitleg').match(/.{1,62}(\s|$)/g)!.slice(0, 3),
    ...slecht.slice(0, 2).map((r) => `CONFLICT ${r.o.naam}: ${Math.round(r.m.zicht * 100)}% te zien, door ${r.m.door.join(' en ')}`),
  ];
  return (
    <svg viewBox="0 0 1080 1920" width={1080} height={1920} style={{position: 'absolute', left: 0, top: 0, fontFamily: 'monospace'}}>
      <defs><pattern id="vol" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="16" fill={KLEUR.bezet} opacity=".45" /></pattern></defs>
      <rect {...rechthoek(GRENS.veld)} fill="none" stroke={KLEUR.veld} strokeWidth="4" strokeDasharray="18 12" />
      {b && <rect {...rechthoek(b.kader)} fill={KLEUR.vrij} fillOpacity=".12" stroke={KLEUR.vrij} strokeWidth="6" />}
      {voor.map((v, k) => <g key={k}><rect {...rechthoek(v.doos)} fill="url(#vol)" stroke={KLEUR.bezet} strokeWidth="4" /><text x={v.doos[0] + 10} y={v.doos[3] - 12} fontSize="28" fontWeight="700" fill="#fff" stroke={KLEUR.bezet} strokeWidth="8" paintOrder="stroke">{v.door}</text></g>)}
      <rect x="44" y="1470" width="956" height="110" fill={KLEUR.tekst} fillOpacity=".14" stroke={KLEUR.tekst} strokeWidth="4" />
      <text x="56" y="1572" fontSize="26" fontWeight="700" fill={KLEUR.tekst}>ondertitel</text>
      {nu.filter((r) => r.prio === 1 || !nu.some((q) => q !== r && q.prio === 1 && q.o.naam === r.o.naam)).toReversed().map((r, k) => {
        const p = projecteer(lens, r.o.soort === 'lijn' ? r.o.rand[r.o.rand.length >> 1] : r.o.vul[0]);
        const punten = r.o.vul.map((v) => projecteer(lens, v)).filter((q) => !!q);
        return <g key={k}>
          {punten.length > 1 && punten.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r="6" fill={KLEUR[r.prio]} />)}
          {p && <><circle cx={p[0]} cy={p[1]} r={r.prio === 1 ? 24 : 15} fill="none" stroke={KLEUR[r.prio]} strokeWidth="7" />
            <text x={p[0] + 32} y={p[1] - 22 + (k % 2) * 40} fontSize="27" fontWeight="700" fill="#fff" stroke={KLEUR[r.prio]} strokeWidth="9" paintOrder="stroke">{`P${r.prio} ${r.o.naam} ${Math.round(r.m.zicht * 100)}%${r.m.maat ? ` ${Math.round(r.m.maat)}px` : ''}`}</text></>}
        </g>;
      })}
      <path d="M510 960H570M540 930V990" stroke={KLEUR.veld} strokeWidth="5" />
      <rect x="0" y="1600" width="1080" height="320" fill="#10151B" fillOpacity=".92" />
      {regels.map((r, k) => <text key={k} x="36" y={1650 + k * 40} fontSize="27" fontWeight={k ? 500 : 700} fill={r.startsWith('CONFLICT') ? '#FF8787' : '#fff'}>{r}</text>)}
    </svg>
  );
};
