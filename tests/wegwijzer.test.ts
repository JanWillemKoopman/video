import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';

const SKILL = '.claude/skills/nieuwe-aflevering';
const UITLEG = '.claude/skills/nieuwe-explainer';
const lees = (p: string) => readFileSync(p, 'utf8');
/** Verslagen en voorstellen. Ze beschrijven hoe het ging en gelden niet als regel. */
const HISTORISCH = /^(praktijktest|basisformat|voorstel|mvp\d.*(praktijktest|afronding|verslag|inventarisatie)|integratie|explainer-(praktijktest|\d))/;
const docs = readdirSync('docs').filter((d) => d.endsWith('.md'));
/** Een roadmap noemt ook bestanden die er pas later komen. */
const actueel = ['CLAUDE.md', ...[SKILL, UITLEG].flatMap((s) => readdirSync(s).map((f) => `${s}/${f}`)), ...docs.filter((d) => !HISTORISCH.test(d) && !d.startsWith('roadmap')).map((d) => `docs/${d}`)];

test('elk bestand waar een actuele instructie naar wijst, bestaat', () => {
  const weg = actueel.flatMap((p) => [...lees(p).matchAll(/`((?:docs|scripts|src|config|tests|afleveringen|public)\/[\w./-]+\.\w+)`/g)].map((m) => m[1]).filter((x) => !existsSync(x)).map((x) => `${p}: ${x}`));
  assert.deepEqual([...new Set(weg)], []);
});

test('een historisch document zegt dat het geen regel is', () => {
  for (const d of docs.filter((x) => HISTORISCH.test(x))) assert.match(lees(`docs/${d}`).split('\n').slice(0, 6).join('\n'), /\*\*Historisch\*\*/, d);
});

test('de korte opdracht leidt zonder omweg naar de weekaflevering', () => {
  for (const p of ['CLAUDE.md', `${SKILL}/SKILL.md`, 'docs/format.md']) assert.match(lees(p), /[Mm]aak een nieuwe aflevering van The World This Week/, p);
  const kop = lees(`${SKILL}/SKILL.md`).split('---')[1];
  assert.match(kop, /The World This Week/);
  assert.match(kop, /Niet voor een explainer/);
});

test('de korte opdracht leidt zonder omweg naar een explainer', () => {
  assert.match(lees('CLAUDE.md'), /[Mm]aak een aflevering van The World Explained over/);
  const kop = lees(`${UITLEG}/SKILL.md`).split('---')[1];
  assert.match(kop, /The World Explained/);
  assert.match(kop, /Niet voor het weekoverzicht/);
});

test('geen skill stuurt een sessie naar de regels van het andere format', () => {
  for (const f of readdirSync(SKILL)) assert.doesNotMatch(lees(`${SKILL}/${f}`), /docs\/(explainer|roadmap-explainer)|config\/explainer|src\/atelier/, f);
  for (const f of readdirSync(UITLEG)) assert.doesNotMatch(lees(`${UITLEG}/${f}`), /docs\/(format|visual-direction|verhaal|kaartobjecten|compositions|camera|productieformat[\w-]*)\.md|config\/format\.json/, f);
  // Geen document vertelt nog dat een format op een andere tak staat.
  for (const p of actueel) assert.doesNotMatch(lees(p), /claude\/explainer-1-0|nog op een (aparte|eigen) tak/, p);
});

test('een nieuwe sessie leest weinig vooraf', () => {
  for (const s of [SKILL, UITLEG]) assert.ok(lees('CLAUDE.md').length + lees(`${s}/SKILL.md`).length < 30000, `CLAUDE.md en ${s} blijven samen onder 30.000 tekens`);
});
