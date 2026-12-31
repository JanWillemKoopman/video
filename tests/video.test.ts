import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {afleveringSchema, type Aflevering, type Tijdlijn} from '../src/aflevering.ts';
import {beeldvragen, meetBeeld} from '../src/beeldverdeling.ts';
import {controleerRitme, RITME} from '../src/ritme.ts';
import {beeldenVan, visualSchema} from '../src/visuals/soorten.ts';

const NAAM = '2026-12-31-wereldweek';
const lees = () => JSON.parse(readFileSync(`afleveringen/${NAAM}.json`, 'utf8'));
const t = JSON.parse(readFileSync(`opname/${NAAM}/tijdlijn.json`, 'utf8')) as Tijdlijn;
const beelden = JSON.parse(readFileSync(`public/beeld/${NAAM}/beeld.json`, 'utf8'));
const maten = Object.fromEntries(Object.entries(beelden as Record<string, {breedte?: number; hoogte?: number; concept?: {breedte: number; hoogte: number}}>).map(([k, b]) => [k, {breedte: b.concept?.breedte ?? b.breedte ?? 1600, hoogte: b.concept?.hoogte ?? b.hoogte ?? 900}]));
const met = (f?: (a: ReturnType<typeof lees>) => void) => { const a = lees(); f?.(a); return afleveringSchema.parse(a) as Aflevering; };
const meet = (a: Aflevering) => meetBeeld(a, t, maten);
const som = (x: Record<string, number>) => Object.values(x).reduce((p, q) => p + q, 0);

test('elke seconde telt één keer mee in de beeldverdeling', () => {
  const m = meet(met());
  assert.ok(Math.abs(som(m.seconden) - m.duur) < 0.05, 'samen precies de film');
  assert.ok(m.seconden.video <= m.videoZichtbaar + 1e-6);
  assert.ok(m.seconden.video <= m.fragmenten.reduce((n, f) => n + f.tot - f.van, 0) / 30 + 0.05, 'sneden in één venster tellen niet dubbel');
});

test('een foto telt nooit als video, ook niet op dezelfde plek', () => {
  const echt = meet(met());
  const nep = meet(met((a) => { for (const s of a.scenes) for (const v of s.visuals) if (v.soort === 'video') { v.soort = 'foto'; delete v.knippen; delete v.bronGeluid; } }));
  assert.equal(nep.seconden.video, 0);
  assert.equal(nep.fragmenten.length, 0);
  assert.ok(nep.seconden.foto > 0.9 * echt.seconden.video);
  assert.ok(beeldvragen(met(), nep).length > 0, 'te weinig video geeft een vraag');
});

test('sneden wisselen het beeld zonder gat en zonder dubbel frame', () => {
  const rij = meet(met()).fragmenten.filter((f) => ['vuur', 'kleuter', 'lgov'].includes(f.beeld));
  assert.deepEqual(rij.map((f) => f.beeld), ['vuur', 'kleuter', 'lgov']);
  for (let i = 1; i < rij.length; i++) assert.equal(rij[i].van, rij[i - 1].tot);
});

test('een venster met sneden houdt zijn plek en heeft hooguit drie sneden', () => {
  const v = {soort: 'video', beeld: 'a', bij: 'begin', titel: 'Een', waarom: 'Een reden die lang genoeg is voor de test'};
  const knip = (n: number) => Array.from({length: n}, (_, i) => ({bij: `w${i}`, beeld: `b${i}`, titel: 'Twee'}));
  assert.deepEqual(beeldenVan(visualSchema.parse({...v, knippen: knip(2)})).map((b) => b.beeld), ['a', 'b0', 'b1']);
  assert.throws(() => visualSchema.parse({...v, knippen: knip(4)}));
  assert.throws(() => visualSchema.parse({...v, knippen: []}));
});

test('een lopende clip telt als beweging, een foto niet, en ook een clip heeft een grens', () => {
  assert.deepEqual(controleerRitme(met(), t), []);
  const foto = met((a) => { for (const s of a.scenes) for (const v of s.visuals) if (v.soort === 'video') { v.soort = 'foto'; delete v.knippen; delete v.bronGeluid; } });
  assert.match(controleerRitme(foto, t).join(' '), /geen animatie op de kaart/);
  const lang = met((a) => { const s = a.scenes[1]; delete s.visuals[0].knippen; s.markeringen = []; for (const o of s.objecten) { o.bij = 'begin'; delete o.tot; if (o.raakBij) o.raakBij = 'One day'; } });
  assert.match(controleerRitme(lang, t).join(' '), /oekraine: .*niets nieuws/);
  assert.ok(RITME.clip <= 5 && RITME.zonderNieuws === 3.2 && RITME.zonderHandeling === 1.2, 'de grenzen zonder video blijven streng');
});
