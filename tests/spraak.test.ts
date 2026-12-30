import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {test} from 'node:test';

const kan = spawnSync('python3', ['-c', "import sys; sys.path.insert(0, 'scripts'); import spraak"], {encoding: 'utf8'}).status === 0;
/** Roept leg_naast aan met woorden als klanken en groepen als [begin, eind, klanken]. */
const naast = (woorden: string[][], groepen: [number, number, string][]) => JSON.parse(execFileSync('python3', ['-c',
  "import sys, json; sys.path.insert(0, 'scripts'); from spraak import leg_naast; w, g = json.loads(sys.argv[1]); print(json.dumps(leg_naast(w, [tuple(x) for x in g])))",
  JSON.stringify([woorden, groepen])], {encoding: 'utf8'})) as [number, number][] | null;

test('aan elkaar geplakte woorden houden hun gemeten tijd', {skip: !kan && 'de pakketten uit requirements.txt ontbreken'}, () => {
  // "out in the sea", waarbij espeak "in the" als één groep uitspreekt.
  const uit = naast([['aʊt'], ['ɪn'], ['ðə'], ['siː']], [[0, 100, 'ˈaʊt'], [150, 250, 'ɪnðə'], [300, 500, 'sˈiː']])!;
  assert.deepEqual(uit[0], [0, 100]);
  assert.deepEqual(uit[1], [150, 200]);
  assert.deepEqual(uit[2], [200, 250]);
  assert.deepEqual(uit[3], [300, 500]);
});

test('een woord met twee gesproken delen krijgt de hele tijd', {skip: !kan && 'de pakketten uit requirements.txt ontbreken'}, () => {
  assert.deepEqual(naast([['ðə'], ['juː', 'ɛn'], ['tʃiːf']], [[0, 50, 'ðə'], [60, 100, 'juː'], [110, 160, 'ˈɛn'], [170, 260, 'tʃˈiːf']]), [[0, 50], [60, 160], [170, 260]]);
});

test('past de zin niet, dan wordt er niets verzonnen', {skip: !kan && 'de pakketten uit requirements.txt ontbreken'}, () => {
  assert.equal(naast([['aʊt'], ['siː']], [[0, 100, 'bɹɒkə'], [150, 250, 'mʌnθs'], [300, 500, 'tɛlɪfəʊn'], [510, 600, 'pɹə']]), null);
});
