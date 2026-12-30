import {FOCUS, type Lens, type V3} from '../../kaart/projectie.ts';
import {BREED, HOOG} from '../../maten.ts';
import type {Lijnstuk} from './atlas.ts';

/**
 * Zet stukken kaart op het scherm met exact dezelfde camera als de rest van de film. Een vlak dat deels achter de
 * horizon ligt volgt de rand van de aarde, zodat er nooit een gat of een rechte snee ontstaat.
 */
export const maakPen = (lens: Lens) => {
  const {oog, rechts, op, vooruit, middenY} = lens;
  const D = Math.hypot(...oog);
  const u: V3 = [oog[0] / D, oog[1] / D, oog[2] / D];
  const rand = Math.sqrt(1 - 1 / (D * D));
  const kim = Math.acos(1 / D);
  const dichtst = Math.max(1e-7, (D - 1) * 0.04);
  const [nx, nb, no] = [Math.hypot(FOCUS, BREED / 2), Math.hypot(FOCUS, middenY), Math.hypot(FOCUS, HOOG - middenY)];
  let buf = new Float64Array(3 * 4096);

  const zichtbaar = ({midden: m, straal}: Lijnstuk) => {
    if (Math.acos(Math.min(1, Math.max(-1, m[0] * u[0] + m[1] * u[1] + m[2] * u[2]))) - straal > kim) return false;
    const R = 2 * Math.sin(Math.min(Math.PI, straal) / 2) + 1e-6;
    const [dx, dy, dz] = [m[0] - oog[0], m[1] - oog[1], m[2] - oog[2]];
    const x = dx * rechts[0] + dy * rechts[1] + dz * rechts[2];
    const y = dx * op[0] + dy * op[1] + dz * op[2];
    const z = dx * vooruit[0] + dy * vooruit[1] + dz * vooruit[2];
    return z + R > 0 && Math.abs(x) * FOCUS - (z * BREED) / 2 < R * nx && y * FOCUS - z * middenY < R * nb && -y * FOCUS - z * (HOOG - middenY) < R * no;
  };
  /** Rekent alle punten om naar de camera. Geeft het aantal punten aan de voorkant van de aarde. */
  const reken = (xyz: Float64Array) => {
    if (buf.length < xyz.length) buf = new Float64Array(xyz.length * 2);
    let voor = 0;
    for (let i = 0; i < xyz.length; i += 3) {
      let [a, b, c] = [xyz[i], xyz[i + 1], xyz[i + 2]];
      if (a * oog[0] + b * oog[1] + c * oog[2] < 1) {
        const h = a * u[0] + b * u[1] + c * u[2];
        a -= u[0] * h;
        b -= u[1] * h;
        c -= u[2] * h;
        const s = rand / (Math.hypot(a, b, c) || 1);
        a = a * s + u[0] / D;
        b = b * s + u[1] / D;
        c = c * s + u[2] / D;
      } else voor++;
      a -= oog[0];
      b -= oog[1];
      c -= oog[2];
      buf[i] = a * rechts[0] + b * rechts[1] + c * rechts[2];
      buf[i + 1] = a * op[0] + b * op[1] + c * op[2];
      buf[i + 2] = a * vooruit[0] + b * vooruit[1] + c * vooruit[2];
    }
    return voor;
  };
  const vlak = (x: CanvasRenderingContext2D | Path2D, xyz: Float64Array) => {
    if (!reken(xyz)) return;
    let open = false;
    let [lx, ly] = [0, 0];
    const punt = (a: number, b: number, c: number) => {
      const [sx, sy] = [BREED / 2 + (a / c) * FOCUS, middenY - (b / c) * FOCUS];
      if (!open) x.moveTo(sx, sy);
      else if (Math.abs(sx - lx) + Math.abs(sy - ly) < 0.5) return;
      else x.lineTo(sx, sy);
      open = true;
      [lx, ly] = [sx, sy];
    };
    let j = xyz.length - 3;
    for (let i = 0; i < xyz.length; j = i, i += 3) {
      const [za, zb] = [buf[j + 2], buf[i + 2]];
      // Snijdt de lijn het vlak vlak voor de camera, dan komt daar een extra punt.
      if (za < dichtst !== zb < dichtst) {
        const t = (dichtst - za) / (zb - za);
        punt(buf[j] + (buf[i] - buf[j]) * t, buf[j + 1] + (buf[i + 1] - buf[j + 1]) * t, dichtst);
      }
      if (zb >= dichtst) punt(buf[i], buf[i + 1], zb);
    }
    if (open) x.closePath();
  };
  const lijn = (x: CanvasRenderingContext2D | Path2D, {xyz}: Lijnstuk) => {
    let open = false;
    let [lx, ly] = [0, 0];
    const n = xyz.length;
    for (let i = 0; i < n; i += 3) {
      const [a, b, c] = [xyz[i] - oog[0], xyz[i + 1] - oog[1], xyz[i + 2] - oog[2]];
      const z = a * vooruit[0] + b * vooruit[1] + c * vooruit[2];
      if (z < dichtst || xyz[i] * oog[0] + xyz[i + 1] * oog[1] + xyz[i + 2] * oog[2] < 1) {
        open = false;
        continue;
      }
      const sx = BREED / 2 + ((a * rechts[0] + b * rechts[1] + c * rechts[2]) / z) * FOCUS;
      const sy = middenY - ((a * op[0] + b * op[1] + c * op[2]) / z) * FOCUS;
      if (!open) x.moveTo(sx, sy);
      else if (i < n - 3 && Math.abs(sx - lx) + Math.abs(sy - ly) < 0.7) continue;
      else x.lineTo(sx, sy);
      open = true;
      [lx, ly] = [sx, sy];
    }
  };
  /** De rand van de aarde zoals de camera hem ziet. */
  const kimlijn = () => {
    const a: V3 = Math.abs(u[2]) < 0.9 ? [-u[1], u[0], 0] : [0, -u[2], u[1]];
    const la = Math.hypot(...a);
    const e: V3 = [a[0] / la, a[1] / la, a[2] / la];
    const g: V3 = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
    const uit = new Float64Array(3 * 360);
    for (let i = 0; i < 360; i++) {
      const [c, s] = [Math.cos((i * Math.PI) / 180) * rand, Math.sin((i * Math.PI) / 180) * rand];
      for (let k = 0; k < 3; k++) uit[3 * i + k] = u[k] / D * (1 + 1e-9) + e[k] * c + g[k] * s;
    }
    return uit;
  };
  return {
    kim: kimlijn,
    ring: vlak,
    vlakken: (rij: Lijnstuk[]) => {
      const p = new Path2D();
      for (const s of rij) if (zichtbaar(s)) vlak(p, s.xyz);
      return p;
    },
    lijnen: (rij: Lijnstuk[], tot = 9) => {
      const p = new Path2D();
      for (const s of rij) if (s.niveau <= tot && zichtbaar(s)) lijn(p, s);
      return p;
    },
  };
};
