import {AbsoluteFill} from 'remotion';
import type {Tijdlijn} from '../../aflevering.ts';
import {Ondertitels} from '../../themas/nos/Lagen.tsx';
import {aarde, aardePunt} from '../b3/aarde.ts';
import {B3} from '../b3/licht.ts';
import {olie} from '../b3/olie.ts';
import {SOKKELHOOG, vlootPlek} from '../b3/onderdelen.ts';
import {Afsluiting, Scene, Uitspraak} from '../b3/film.tsx';
import {STADMIDDEN} from '../b3/scene-a-plan.ts';
import {stad, topVan} from '../b3/stad.ts';
import {reeksHoogte, reeksJaar, studio} from '../b3/studio.ts';
import {Cijfer, Noot, Vraagkop, Wijs} from '../b3/tekst.tsx';
import {opScherm, opTijd} from '../camera.ts';
import montage from '../inhoud/venezuela-tijden.json' with {type: 'json'};
import opname from '../inhoud/stem-venezuela-tijdlijn.json' with {type: 'json'};
import {ondertiteling, type Montage} from '../plan.ts';
import {Beeldvullend, Plaats, useT, Verloop} from '../tekst.tsx';
import {BOOG, CARACAS, DUIK, LENSPLEK, MERK, NEWYORK, OLIE, PAPIER, PLEK, REEKS, SAMEN, SCHEPEN, SLOT, SOKKELS, STAD, T, TWIJFEL, VATEN, VLOOT, X} from './venezuela-plan.ts';

/** Explainer 1.3, de eerste volledige film van The World Explained in stijl B3. Inhoud en ankers: inhoud/film-venezuela.json. */
const M = montage as unknown as Montage; const O = ondertiteling(M, opname as unknown as Tijdlijn); const clip = (id: string) => M.beelden.find((k) => k.id === id)!;
const B = {duik: aarde(DUIK), stad: stad(STAD), boog: aarde(BOOG), papier: studio(PAPIER), vaten: studio(VATEN), samen: studio(SAMEN), olie: olie(OLIE), reeks: studio(REEKS), twijfel: studio(TWIJFEL), vloot: studio(VLOOT), slot: studio(SLOT), merk: aarde(MERK)};
const R = REEKS.reeks!; const spiegel = ({x, y}: {x: number; y: number}) => ({x: 1080 - x, y}); const eind = (id: string) => clip(id).tot, begin = (id: string) => clip(id).op;
/** Trump op 3 januari, zonder de rode nieuwsbalk van de zender. */
const Trump: React.FC<{id: string; regels: string[]; kern: [number, string, string][]}> = ({id, ...k}) => <Uitspraak clip={clip(id)} bron={[1920, 1080]} uit={[490, 0, 1060, 868]} datum="January 3, 2026" sub="Donald Trump, US president, Mar-a-Lago" {...k} />;

export const Venezuela: React.FC = () => {
  const t = useT(); const c1 = aardePunt(DUIK, t, CARACAS, 0.005), ny = aardePunt(BOOG, t, NEWYORK, 0.005), ca = aardePunt(BOOG, t, CARACAS, 0.005);
  const jaar = reeksJaar(R, t); const reeksPunt = (j: number, h = 0) => opScherm(opTijd(REEKS.camera, t), [X(j), reeksHoogte(R, j) + h, 0]); const [r98, r25] = [reeksPunt(1998), reeksPunt(2025)]; const over = t >= T.overzicht + 0.45;
  const [s2, s4] = [1, 3].map((i) => { const [x, y, z] = vlootPlek(SCHEPEN, i, t); return opScherm(opTijd(VLOOT.camera, t), [x + 1, y + 2, z]); }); const sok = SOKKELS.map((s) => opScherm(opTijd(SLOT.camera, t), [s.x, SOKKELHOOG * 0.9, s.z]));
  const film = M.beelden.filter((k) => !['v-trump2', 'v-trump3'].includes(k.id));
  return <AbsoluteFill style={{background: B3.studio}}>
    <Scene bouw={B.duik} van={T.duik} tot={T.stad + 0.2} /><Scene bouw={B.stad} van={T.stad} tot={begin('v-lacarlota')} zacht={0.2} /><Scene bouw={B.boog} van={T.boog} tot={begin('v-puin')} />
    <Scene bouw={B.papier} van={T.papier} tot={T.trumpin} />
    <Scene bouw={B.vaten} van={T.vaten} tot={T.samen} /><Scene bouw={B.samen} van={T.samen} tot={begin('v-pomp')} /><Scene bouw={B.olie} van={T.veld} tot={T.reeks} spiegelbeeld /><Scene bouw={B.reeks} van={T.reeks} tot={T.terug} /><Scene bouw={B.twijfel} van={T.terug} tot={begin('v-delcy')} />
    <Scene bouw={B.vloot} van={T.vloot} tot={begin('v-poetin')} /><Scene bouw={B.slot} van={T.slotvraag} tot={begin('v-olienu')} /><Scene bouw={B.merk} van={T.bol} tot={99999} />
    {film.map((k) => <Beeldvullend key={k.id} clip={k} />)}
    {/* De haak: de vraag staat vanaf het eerste beeld op het nieuws. */}
    {t < eind('v-vuur') && <Verloop boven={0.6} onder={0.2} hoogte={820} />}<Vraagkop licht regels={['Why did the', 'US attack', 'Venezuela?']} op={-1} tot={eind('v-vuur')} />
    <Plaats kop="The official reason" sub="An arrest, on drug charges" op={begin('v-maduro') + 0.1} tot={eind('v-maduro')} /><Plaats kop="The same day" sub="Trump talks about oil" op={begin('v-trump1') + 0.1} tot={eind('v-trump1')} />
    {/* Wat er gebeurde. */}
    <Plaats kop="January 3, 2026" sub="Venezuela, South America" op={T.duik + 0.25} tot={T.stad - 0.1} /><Wijs naam="Caracas" sub="The capital" x={c1.x} y={c1.y} dy={-130} op={T.duik + 1.1} tot={T.stad - 0.5} maat={50} />
    {t >= T.stad && t < begin('v-lacarlota') && PLEK.map((p) => { const q = opScherm(opTijd(STAD.camera, t), topVan(STADMIDDEN, {...p, op: 0}, p.grond)); return <Wijs key={p.naam} naam={p.naam} sub={p.soort} x={q.x} y={q.y} dx={0} dy={-0.01} op={p.op + 0.05} tot={begin('v-lacarlota')} maat={42} />; })}
    <Plaats kop="Three of the targets" sub="Caracas and the coast" op={T.plek1 - 0.15} tot={begin('v-lacarlota')} /><Plaats kop="La Carlota air base" sub="Real images, that same night" op={begin('v-lacarlota') + 0.05} tot={eind('v-lacarlota')} /><Noot tekst="Reconstruction, heights exaggerated. © OpenStreetMap" op={T.stad + 0.8} tot={begin('v-lacarlota')} />
    <Plaats kop="Nicolás Maduro" sub="President of Venezuela, in US custody" op={begin('v-dea') + 0.1} tot={eind('v-dea')} />
    <Wijs naam="New York" sub="about 3,400 km away" x={ny.x} y={ny.y} dx={90} dy={-120} op={T.newyork - 0.3} tot={begin('v-puin')} maat={50} /><Wijs naam="Caracas" x={ca.x} y={ca.y} dx={-110} dy={-70} op={T.boog + 0.05} tot={T.newyork - 0.25} maat={46} /><Noot tekst="Schematic link, not the actual route" op={T.boog + 0.1} tot={begin('v-puin')} />
    <Plaats kop="Around 80 killed" sub="Estimate. Official counts differ" op={begin('v-puin') + 0.05} tot={eind('v-puin')} /><Plaats kop="Rosa González" sub="Her home in Catia La Mar was hit" op={begin('v-keuken') + 0.1} tot={eind('v-keuken')} />
    {/* De officiële reden. */}
    <Plaats kop="Marco Rubio" sub="US secretary of state" op={begin('v-rubio') + 0.1} tot={eind('v-rubio')} />
    <Plaats kop="The charge" sub="An accusation, not proven in court" op={T.papier + 0.15} tot={begin('v-heli')} y={150} /><Plaats kop="Maduro pleads not guilty" sub="Trial set for June 2027" op={begin('v-heli') + 0.1} tot={eind('v-weg')} /><Plaats kop="The UN’s view" sub="Its human rights office, not a court" op={T.vnblad + 0.15} tot={T.trumpin} y={150} />
    <Trump id="v-trump2" regels={['Trump', 'on oil']} kern={[[T.kern1, '“The oil”', '“We’re going to take back the oil”']]} /><Noot tekst="In 2007, Venezuela took over projects of US oil companies" op={T.kern1 + 0.9} tot={eind('v-trump2')} />
    {/* Olie. */}
    <Cijfer kop={'All reported oil reserves\n= 100 barrels'} y={150} op={T.vaten + 0.1} tot={T.rood17} kopMaat={68} /><Cijfer kop="Share of reported reserves, 2023" cijfer="17%" onder="is Venezuela’s, it says" bron="Source: EIA" y={150} op={T.rood17} tot={T.groep2 + 0.15} />
    <Cijfer kop={'All oil pumped in 2025\n= 100 barrels'} y={150} op={T.groep2 + 0.3} tot={T.rood1} kopMaat={68} /><Cijfer kop="Share of world production, 2025" cijfer="1%" onder="came from Venezuela" bron="Source: EIA, crude oil" y={150} op={T.rood1} tot={T.samen + 0.1} />
    <Cijfer kop={'In the ground\nreported, 2023'} cijfer="17%" x={640} y={330} op={T.samen + 0.1} tot={begin('v-pomp')} maat={190} kopMaat={42} /><Cijfer kop={'Pumped up\nin 2025'} cijfer="1%" y={900} x={640} op={T.samen + 0.2} tot={begin('v-pomp')} maat={190} kopMaat={42} />
    <Wijs naam="Extra-heavy oil" sub="between grains of sand" {...spiegel(opScherm(opTijd(OLIE.camera, t), [LENSPLEK[0], LENSPLEK[1] + 2.75, LENSPLEK[2]]))} dy={-50} op={T.lens + 0.3} tot={T.omhoog + 0.2} maat={50} /><Noot tekst="Schematic, not to scale" op={T.veld + 0.3} tot={T.reeks} />
    <Plaats kop="Getting it out takes" sub="all three, for years" op={T.omhoog + 0.2} tot={T.reeks} y={150} />{([['Money', [-1.9, 2.6, -4.6], T.geld, -90, -90], ['Machines', [4.6, 6.1, 0], T.machines, -60, 0], ['Experts', [2.75, 1.85, 1.8], T.vakmensen, -110, 0]] as [string, [number, number, number], number, number, number][]).map(([w, p, op, dy, dx]) => <Wijs key={w} naam={w} {...spiegel(opScherm(opTijd(OLIE.camera, t), p))} dy={dy} dx={dx} op={op} tot={T.reeks} maat={60} />)}
    <Cijfer kop={`Oil pumped in Venezuela, ${Math.round(jaar)}`} cijfer={`${(reeksHoogte(R, Math.round(jaar)) / R.hoog).toFixed(1)} million`} onder="barrels a day" y={140} op={T.reeks + 0.1} tot={T.overzicht + 0.3} maat={160} kopMaat={46} />
    <Cijfer kop={'Early 2000s\nThousands fired'} x={64} y={770} op={T.ontslag} tot={T.torens - 0.35} kopMaat={58} /><Cijfer kop={'Drilling rigs\n74 in 2014, 32 in 2018'} x={64} y={620} op={T.torens} tot={T.sancties - 0.3} kopMaat={58} /><Cijfer kop={'2019\nUS oil sanctions'} x={560} y={480} op={T.sancties} tot={T.overzicht + 0.1} kopMaat={50} />
    <Cijfer kop={'Oil pumped in Venezuela,\n1998 to 2025'} y={166} op={T.overzicht + 0.35} tot={T.terug} kopMaat={68} />{over && <><Wijs naam="3.1 million a day" sub="1998" x={r98.x} y={r98.y} dx={40} dy={-130} op={T.overzicht + 0.5} tot={T.terug} maat={46} /><Wijs naam="0.97 million a day" sub="2025" x={r25.x} y={r25.y} dx={-40} dy={-230} op={T.overzicht + 1.1} tot={T.terug} maat={46} rood /></>}
    <Noot tekst="Events happened in these years. Sources: EIA, Baker Hughes" op={T.reeks + 0.6} tot={T.terug} />
    <Cijfer kop="Experts who spoke to AP" cijfer="1/3" onder="of what Venezuela reports may be real" bron="60 to 120 billion barrels, instead of 303 billion" y={150} op={T.schim - 0.1} tot={begin('v-delcy')} /><Cijfer kop={'Is the oil\nreally there?'} y={150} op={T.terug + 0.15} tot={T.schim - 0.1} kopMaat={96} />
    <Plaats kop="Delcy Rodríguez" sub="Vice president, now in charge" op={begin('v-delcy') + 0.1} tot={T.grondstof} /><Plaats kop="She says it is about" sub="“energy, mineral and natural resources” (translated)" op={T.grondstof + 0.03} tot={eind('v-delcy')} />
    {/* Macht. */}
    <Plaats kop="Oil is also power" sub="US warship near Venezuela, October 2025" op={begin('v-marine') + 0.05} tot={eind('v-marine')} />
    <Cijfer kop="Venezuela’s oil exports, 2025" cijfer="3 in 4" onder="barrels went to China" bron="Source: PDVSA documents, seen by Reuters" y={150} op={T.schepen - 0.05} tot={begin('v-poetin')} maat={210} /><Cijfer kop={'Each ship = a quarter\nof the oil it sold abroad'} y={150} op={T.vloot + 0.15} tot={T.schepen - 0.05} kopMaat={64} />
    <Wijs naam="China" x={s2.x} y={s2.y} dy={-90} op={T.naarchina} tot={begin('v-poetin')} maat={56} rood /><Wijs naam="Other countries" x={s4.x} y={s4.y} dy={-70} op={T.naarchina + 0.25} tot={begin('v-poetin')} maat={38} /><Noot tekst="Share of crude and fuel oil" op={T.schepen} tot={begin('v-poetin')} />
    <Plaats kop="Russia" sub="Vladimir Putin welcomes Maduro" op={begin('v-poetin') + 0.05} tot={eind('v-poetin')} /><Plaats kop="Marco Rubio" sub="US secretary of state, January 4, 2026" op={begin('v-rubio2') + 0.05} tot={eind('v-rubio2')} /><Plaats kop="China" sub="Xi Jinping, in talks with Maduro" op={begin('v-xi') + 0.05} tot={eind('v-xi')} />
    <Trump id="v-trump3" regels={['Trump', 'on power']} kern={[[T.kern2, '“Dominance”', '“in the Western Hemisphere”, the Americas'], [T.kern3, '“Never”', '“be questioned again”']]} />
    {/* Het antwoord. */}
    <Vraagkop regels={['So, why?']} maat={190} op={T.slotvraag + 0.1} tot={T.kenners} /><Vraagkop serie="Which mattered most?" regels={['Experts', 'disagree']} maat={150} op={T.kenners} tot={begin('v-olienu')} />
    <Wijs naam="An arrest" sub="The official reason" x={sok[0].x + 150} y={sok[0].y} dx={150} dy={-40} op={T.sokkel1 + 0.25} tot={T.kenners} maat={54} />
    <Wijs naam="Oil" sub="In Trump’s own words" x={sok[1].x - 130} y={sok[1].y} dx={-150} dy={-40} op={T.sokkel2 + 0.2} tot={T.kenners} maat={54} /><Wijs naam="Power" sub="In Trump’s own words" x={sok[2].x + 130} y={sok[2].y} dx={150} dy={-30} op={T.sokkel3 + 0.2} tot={T.kenners} maat={54} />
    <Wijs naam="“Largely about oil”" sub="Samantha Gross, Brookings" x={sok[1].x - 130} y={sok[1].y} dx={-150} dy={-40} op={T.kenners - 0.1} tot={begin('v-olienu')} maat={46} /><Wijs naam="“The top priority”" sub="Leslie Vinjamuri, on US dominance" x={sok[2].x + 130} y={sok[2].y} dx={185} dy={-30} op={T.kenners + 0.15} tot={begin('v-olienu')} maat={42} />
    <Plaats kop="One year later" sub="Oil money runs through a US account" op={begin('v-olienu') + 0.1} tot={eind('v-raff')} /><Plaats kop="No election date" sub="Venezuelans in New York, September 2026" op={begin('v-protest') + 0.1} tot={eind('v-protest')} />
    <Afsluiting merk={T.merk} volgknop={T.volgknop} />
    <Ondertitels blokken={O.blokken} accent={O.accent} van={0} tot={Math.round(T.volgknop * 30)} />
  </AbsoluteFill>;
};
