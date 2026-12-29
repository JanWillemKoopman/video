import {Audio} from '@remotion/media';
import {useEffect, useMemo, useState} from 'react';
import {AbsoluteFill, cancelRender, Easing, interpolate, staticFile, useCurrentFrame, useDelayRender} from 'remotion';
import {zoekMoment, type Aflevering, type Tijdlijn} from './aflevering.ts';
import {maakCamerapad} from './kaart/camera.ts';
import {Globe} from './kaart/Globe.tsx';
import {gebieden, Grenzen} from './kaart/Grenzen.tsx';
import {horizon, maakLens} from './kaart/projectie.ts';
import {Infokaart, type Jaarreeks} from './lagen/Infokaart.tsx';
import {Koptekst, Kopverloop} from './lagen/Koptekst.tsx';
import {Markering} from './lagen/Markering.tsx';
import {Ondertiteling} from './lagen/Ondertiteling.tsx';
import {Openingstitel} from './lagen/Openingstitel.tsx';
import {Slot} from './lagen/Slot.tsx';
import {Sterren} from './lagen/Sterren.tsx';
import {maakOndertitels} from './ondertitels.ts';
import {FPS, kleur, letter} from './thema.ts';

export type VideoProps = {naam: string; aflevering: Aflevering | null; tijdlijn: Tijdlijn | null; reeksen: Record<string, Jaarreeks>};

/** Ruim voorbij het einde van elke aflevering. */
const NOOIT = 1e6;
const frame = (s: number) => Math.round(s * FPS);

/** Eén compositie voor elke aflevering. Alles wat verschilt komt uit het invoerbestand. */
export const Video: React.FC<VideoProps> = ({aflevering, tijdlijn, reeksen}) => {
  // De titel meet zijn eigen breedte, dus de letters moeten eerst geladen zijn.
  const {delayRender, continueRender} = useDelayRender();
  const [klaar, zetKlaar] = useState(false);
  const [wacht] = useState(() => delayRender('Lettertypen laden'));
  useEffect(() => {
    Promise.all([`600 50px ${letter.kop}`, `800 50px ${letter.kop}`, `600 50px ${letter.tekst}`, `700 50px ${letter.tekst}`].map((l) => document.fonts.load(l)))
      .then(() => {
        zetKlaar(true);
        continueRender(wacht);
      })
      .catch(cancelRender);
  }, [wacht, continueRender]);
  if (!aflevering || !tijdlijn) throw new Error('Geen invoer. Draai eerst scripts/spraak.py voor deze aflevering.');
  if (!klaar) return null;
  return <Beeld aflevering={aflevering} tijdlijn={tijdlijn} reeksen={reeksen} />;
};

const Beeld: React.FC<{aflevering: Aflevering; tijdlijn: Tijdlijn; reeksen: Record<string, Jaarreeks>}> = ({aflevering, tijdlijn, reeksen}) => {
  const f = useCurrentFrame();
  const plan = useMemo(() => {
    const camera = maakCamerapad(aflevering, tijdlijn);
    const scenes = aflevering.scenes.map((s, i) => {
      const tijd = tijdlijn.scenes[i];
      const eind = frame(tijd.eind);
      const op = (m: string) => frame(zoekMoment(tijd, m));
      for (const u of s.uitlichten) if (!gebieden.includes(u.gebied)) throw new Error(`Onbekend gebied "${u.gebied}". Kies uit: ${gebieden.join(', ')}`);
      return {
        ...s, eind, kopVan: op(s.kopBij),
        uitlichten: s.uitlichten.map((u) => ({gebied: u.gebied, van: op(u.bij)})),
        // Kleine plaatsnamen verdwijnen zodra de camera vertrekt, anders schuiven ze door de kop.
        markeringen: s.markeringen.map((m) => {
          const van = op(m.bij);
          const einde = i === aflevering.scenes.length - 1 && !aflevering.slot ? NOOIT : eind;
          return {...m, van, tot: m.klein ? Math.min(einde, frame(camera.vertrekNa(van / FPS)) + 10) : einde, onderregelVan: op(m.onderregelBij ?? m.bij)};
        }),
        kaartjes: s.kaartjes.map((k) => ({kaart: k, van: op(k.bij), tot: k.tot ? op(k.tot) : eind})),
      };
    });
    return {camera, horizon: horizon(maakLens(camera.stand(1))), scenes, ondertitels: maakOndertitels(tijdlijn), openingTot: frame(zoekMoment(tijdlijn.scenes[0], aflevering.opening.tot))};
  }, [aflevering, tijdlijn]);
  const lens = useMemo(() => maakLens(plan.camera.stand(f / FPS)), [plan, f]);
  const laatste = plan.scenes.length - 1;

  // Nederland blijft na de eerste keer uitgelicht. Een provincie dooft aan het eind van de scène.
  const nlVan = Math.min(...plan.scenes.flatMap((s) => s.uitlichten.filter((u) => u.gebied === 'nederland').map((u) => u.van)));
  const op = (van: number, tot = NOOIT) =>
    interpolate(f, [van, van + 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.quad)}) *
    interpolate(f, [tot - 10, tot], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const uitgelicht = [
    {gebied: 'nederland', sterkte: Number.isFinite(nlVan) ? op(nlVan) : 0},
    ...plan.scenes.flatMap((s, i) => s.uitlichten.filter((u) => u.gebied !== 'nederland').map((u) => ({gebied: u.gebied, sterkte: op(u.van, i === laatste ? NOOIT : s.eind)}))),
  ];
  const slotVan = plan.scenes[laatste].eind;
  const metKop = plan.scenes.filter((s) => s.kop);

  return (
    <AbsoluteFill style={{backgroundColor: kleur.nacht}}>
      <Sterren />
      <Openingstitel bovenregel={aflevering.opening.bovenregel} kop={aflevering.opening.kop} tot={plan.openingTot} horizon={plan.horizon} />
      <Globe lens={lens} />
      <Grenzen lens={lens} uitgelicht={uitgelicht} />
      {metKop.map((s) => (
        <Kopverloop key={s.id} van={s.kopVan} tot={s.eind} />
      ))}
      {plan.scenes.map((s) => (
        <AbsoluteFill key={s.id}>
          {s.markeringen.map((m) => (
            <Markering key={m.naam} lens={lens} {...m} />
          ))}
        </AbsoluteFill>
      ))}
      {metKop.map((s, i) => (
        <Koptekst key={s.id} tekst={s.kop!} van={s.kopVan} tot={s.eind} nummer={i + 1} aantal={metKop.length} />
      ))}
      {plan.scenes.flatMap((s) => s.kaartjes.map((k, i) => <Infokaart key={`${s.id}${i}`} {...k} reeks={k.kaart.soort === 'klimaatstreepjes' ? reeksen[k.kaart.data] : undefined} />))}
      {aflevering.slot && <Slot {...aflevering.slot} van={slotVan} />}
      <Ondertiteling blokken={plan.ondertitels} />
      {aflevering.soort === 'demo' && (
        <div style={{position: 'absolute', top: 150, right: 60, background: kleur.oranje, color: kleur.inkt, fontFamily: letter.kop, fontWeight: 800, fontSize: 44, padding: '4px 20px', borderRadius: 10}}>DEMO, geen nieuws</div>
      )}
      <Audio src={staticFile(tijdlijn.audio)} />
    </AbsoluteFill>
  );
};
