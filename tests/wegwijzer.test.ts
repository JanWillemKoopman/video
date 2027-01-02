import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';
import {test} from 'node:test';

const SKILL = '.claude/skills/nieuwe-aflevering';
const lees = (p: string) => readFileSync(p, 'utf8');
/** Verslagen en voorstellen. Ze beschrijven hoe het ging en gelden niet als regel. */
const HISTORISCH = /^(praktijktest|basisformat|voorstel|mvp\d.*(praktijktest|afronding|verslag|inventarisatie))/;
const docs = readdirSync('docs').filter((d) => d.endsWith('.md'));
/** De roadmap noemt ook bestanden die er pas later komen. */
const actueel = ['CLAUDE.md', ...readdirSync(SKILL).map((f) => `${SKILL}/${f}`), ...docs.filter((d) => !HISTORISCH.test(d) && d !== 'roadmap.md').map((d) => `docs/${d}`)];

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

test('een nieuwe sessie leest weinig vooraf', () => {
  assert.ok(lees('CLAUDE.md').length + lees(`${SKILL}/SKILL.md`).length < 30000, 'CLAUDE.md en de skill blijven samen onder 30.000 tekens');
});
