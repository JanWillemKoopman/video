import {useCurrentFrame} from 'remotion';
import type {Ondertitel} from '../ondertitels.ts';
import {FPS, kleur, letter, veilig} from '../thema.ts';

export const Ondertiteling: React.FC<{blokken: Ondertitel[]}> = ({blokken}) => {
  const t = useCurrentFrame() / FPS;
  const nu = blokken.find((b) => t >= b.begin && t < b.eind);
  if (!nu) return null;
  return (
    <div style={{position: 'absolute', left: veilig.rechts, right: veilig.rechts, bottom: veilig.onder, display: 'flex', justifyContent: 'center'}}>
      <div style={{background: 'rgba(6,15,25,.94)', borderRadius: 16, padding: '14px 26px 18px', textAlign: 'center', fontFamily: letter.tekst, fontWeight: 700, fontSize: 58, lineHeight: 1.22, color: kleur.creme, whiteSpace: 'nowrap'}}>
        {nu.regels.map((regel, i) => (
          <div key={i}>
            {regel.map((w, j) => (
              <span key={j} style={{opacity: t >= w.begin - 0.04 ? 1 : 0.55}}>{w.woord}{j < regel.length - 1 ? ' ' : ''}</span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
