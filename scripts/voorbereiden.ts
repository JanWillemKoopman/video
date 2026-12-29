import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import type {Aflevering, Beeld} from '../src/aflevering.ts';

export type Beeldregel = {
  bestand: string; soort: 'foto' | 'video'; breedte: number; hoogte: number; titel: string; bronpagina: string; bestandsUrl: string;
  maker: string; licentie: string; licentieUrl: string; credit: string; bewerking: string; passage: string; reden: string; sha256: string;
};
export const leesBeelden = (naam: string): Record<string, Beeldregel> => {
  const pad = `public/beeld/${naam}/beeld.json`;
  return existsSync(pad) ? JSON.parse(readFileSync(pad, 'utf8')) : {};
};

/**
 * Controleert elk gekozen beeld en zet het klaar voor de render. Een beeld dat ontbreekt, is
 * veranderd of niet te openen is, valt weg. De video toont dan het alternatief uit het afleveringsbestand.
 */
export const bereidBeeldenVoor = (naam: string, aflevering: Aflevering): Record<string, Beeld> => {
  const lijst = leesBeelden(naam);
  const klaar: Record<string, Beeld> = {};
  const doel = `public/werk/${naam}/beeld`;
  rmSync(doel, {recursive: true, force: true});
  for (const id of new Set(aflevering.scenes.flatMap((s) => s.vensters.map((v) => v.beeld)))) {
    try {
      const b = lijst[id];
      if (!b) throw new Error('staat niet in beeld.json');
      const bron = `public/beeld/${naam}/${b.bestand}`;
      if (createHash('sha256').update(readFileSync(bron)).digest('hex') !== b.sha256) throw new Error('de inhoud van het bestand is veranderd');
      mkdirSync(`${doel}/${id}`, {recursive: true});
      const deel = {soort: b.soort, breedte: b.breedte, hoogte: b.hoogte, credit: b.credit};
      if (b.soort === 'video') {
        execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-y', '-i', bron, '-vf', 'fps=30', '-q:v', '3', `${doel}/${id}/%04d.jpg`], {stdio: ['ignore', 'ignore', 'pipe']});
        klaar[id] = {...deel, pad: `werk/${naam}/beeld/${id}`, frames: readdirSync(`${doel}/${id}`).length};
      } else {
        execFileSync('ffmpeg', ['-v', 'error', '-xerror', '-i', bron, '-f', 'null', '-'], {stdio: ['ignore', 'ignore', 'pipe']});
        copyFileSync(bron, `${doel}/${id}/foto.jpg`);
        klaar[id] = {...deel, pad: `werk/${naam}/beeld/${id}/foto.jpg`};
      }
    } catch (e) {
      console.log(`Let op, beeld "${id}" is niet bruikbaar (${e instanceof Error ? e.message.split('\n')[0] : e}). De video toont het alternatief.`);
    }
  }
  writeFileSync(`public/werk/${naam}/beeld.json`, JSON.stringify(klaar, null, 1));
  return klaar;
};
