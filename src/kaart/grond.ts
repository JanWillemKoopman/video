import {staticFile} from 'remotion';
import {BREED, HOOG} from '../thema.ts';
import type {GeoVan} from './geo.ts';
import {klem} from './geo.ts';
import {AARDSTRAAL, bol, FOCUS, type Lens, type V3} from './projectie.ts';

export type GrondLaag = {id: string; geo: GeoVan<'luchtfoto'> | GeoVan<'gebouwen'>};
/** Per laag: hoe ver een luchtfoto is onthuld, of hoe ver de gebouwen zijn opgekomen. */
export type Grond = Record<string, {onthuld?: number; /** Dekking van een luchtfoto, voor een rustige wissel. */ zicht?: number; hoofd?: number; omgeving?: number}>;

const RAD = Math.PI / 180;
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Luchtfoto's en gebouwen staan in kilometers rond een eigen nulpunt. Alleen de afstand tussen
 * dat nulpunt en de camera wordt per frame uitgerekend, met dubbele precisie. Zo trilt er niets
 * op straatniveau en klopt de plek precies met de globe en de labels.
 */
const KOP = `#version 300 es
precision highp float;
uniform mat3 draai; uniform vec3 schuif; uniform float focus, middenY, ver;
vec4 scherm(vec3 cam){
  float n = ver * .0005;
  return vec4(cam.x * focus / ${BREED / 2}., cam.y * focus / ${HOOG / 2}. + cam.z * (1. - middenY / ${HOOG / 2}.),
    (cam.z * (ver + n) - 2. * ver * n) / (ver - n), cam.z);
}`;
const FOTO_V = `${KOP}
in vec3 plek; in vec2 uv; out vec2 v;
void main(){ v = uv; gl_Position = scherm(draai * plek + schuif); }`;
const FOTO_F = `#version 300 es
precision highp float;
uniform sampler2D foto; uniform float dekking, onthuld, rand; in vec2 v; out vec4 kleur;
void main(){
  vec4 t = texture(foto, v);
  vec3 k = t.rgb;
  float l = dot(k, vec3(.3, .55, .15));
  // Zelfde koele, iets donkere toon als de rest van de kaart, zodat koppen leesbaar blijven.
  k = pow(max(mix(vec3(l), k, 1.45), 0.), vec3(.84)) * vec3(.94, .97, .9);
  k *= 1. - .34 * smoothstep(.42, .95, l);
  vec2 r = smoothstep(vec2(0.), vec2(rand), v) * smoothstep(vec2(0.), vec2(rand), 1. - v);
  float a = r.x * r.y * t.a * dekking * (onthuld >= 1. ? 1. : 1. - smoothstep(onthuld - .002, onthuld, v.x));
  kleur = vec4(k * a, a);
}`;
const PAND_V = `${KOP}
uniform vec3 omhoog, oost, noord; uniform float groei, top, vlak;
in vec3 plek; in float hoogte;
out vec3 cam; out vec3 lokaal;
void main(){
  // De gevel schuift uit de grond omhoog. Wat nog onder het maaiveld zit wordt niet getekend.
  float h = hoogte - top * (1. - groei);
  vec3 p = plek + omhoog * h * .001;
  if (vlak > .5) p = plek + (noord * .62 - oost * .3) * max(h, 0.) * .001;
  lokaal = vec3(dot(plek, oost) * 1000., dot(plek, noord) * 1000., h);
  cam = draai * p + schuif;
  gl_Position = scherm(cam);
}`;
const PAND_F = `#version 300 es
precision highp float;
uniform vec3 omhoogC, zonC, tint; uniform float vlak, hoofd, zicht; uniform mat3 draai; uniform vec3 oost, noord, omhoog;
in vec3 cam; in vec3 lokaal; out vec4 kleur;
void main(){
  if (vlak > .5) { kleur = vec4(0., .01, .03, .5) * vec4(vec3(.5), 1.) * zicht; return; }
  if (lokaal.z < 0.) discard;
  vec3 n = normalize(cross(dFdx(cam), dFdy(cam)));
  if (dot(n, cam) > 0.) n = -n;
  float dak = dot(n, omhoogC);
  float licht = .5 + .62 * max(dot(n, zonC), 0.) + .16 * max(dak, 0.);
  vec3 k = tint * licht;
  if (dak < .5) {
    // Verdiepingen en gevelstijlen, die vanzelf vervagen als ze te klein worden.
    vec3 wereld = transpose(draai) * n;
    float langs = dot(vec2(-dot(wereld, noord), dot(wereld, oost)), lokaal.xy);
    vec2 g = vec2(langs / 3.6, lokaal.z / 4.1);
    vec2 w = fwidth(g);
    vec2 lijn = smoothstep(vec2(.5) - w, vec2(.5) + w, abs(fract(g) - .5) * 2. * vec2(.9, .72));
    float raam = (1. - lijn.x) * (1. - lijn.y) * (1. - smoothstep(.25, .9, max(w.x, w.y)));
    k = mix(k, k * mix(vec3(.62, .68, .74), vec3(.2, .27, .36), hoofd), raam);
    k *= .72 + .28 * smoothstep(0., 14., lokaal.z);
  }
  kleur = vec4(k, 1.) * zicht;
}`;

const programma = (gl: WebGL2RenderingContext, v: string, f: string) => {
  const p = gl.createProgram()!;
  for (const [soort, bron] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
    const sh = gl.createShader(soort)!;
    gl.shaderSource(sh, bron);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shaderfout');
    gl.attachShader(p, sh);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'shaderfout');
  const plek: Record<string, WebGLUniformLocation | null> = {};
  return {p, u: (naam: string) => (plek[naam] ??= gl.getUniformLocation(p, naam))};
};
const net = (gl: WebGL2RenderingContext, p: WebGLProgram, velden: [string, number][], data: number[], index: number[]) => {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const stap = velden.reduce((s, [, n]) => s + n, 0) * 4;
  let begin = 0;
  for (const [naam, n] of velden) {
    const a = gl.getAttribLocation(p, naam);
    if (a >= 0) {
      gl.enableVertexAttribArray(a);
      gl.vertexAttribPointer(a, n, gl.FLOAT, false, stap, begin);
    }
    begin += n * 4;
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(index), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {vao, aantal: index.length};
};

/** `rand` is het deel van een luchtfoto dat aan elke kant vervaagt. */
export const maakGrond = async (gl: WebGL2RenderingContext, lagen: GrondLaag[], rand = 0.12) => {
  const foto = programma(gl, FOTO_V, FOTO_F);
  const pand = programma(gl, PAND_V, PAND_F);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const min = (a: V3, o: V3): V3 => [(a[0] - o[0]) * AARDSTRAAL, (a[1] - o[1]) * AARDSTRAAL, (a[2] - o[2]) * AARDSTRAAL];

  const fotos = await Promise.all(lagen.flatMap((l) => (l.geo.soort === 'luchtfoto' ? [{id: l.id, geo: l.geo}] : [])).map(async ({id, geo}) => {
    const beeld = new Image();
    beeld.src = staticFile(geo.pad);
    await beeld.decode();
    const [w, z, o, n] = geo.vak;
    const nul = bol((w + o) / 2, (z + n) / 2);
    const N = 24;
    const data: number[] = [];
    const index: number[] = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      data.push(...min(bol(w + ((o - w) * i) / N, n - ((n - z) * j) / N), nul), i / N, j / N);
      if (i < N && j < N) {
        const a = j * (N + 1) + i;
        index.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1);
      }
    }
    const textuur = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, textuur);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, beeld);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return {id, nul, vak: geo.vak, km: (o - w) * 111.2 * Math.cos(((n + z) / 2) * RAD), textuur, net: net(gl, foto.p, [['plek', 3], ['uv', 2]], data, index)};
  }));
  // Groot vak eerst, dan steeds scherper. Bij gelijke maat telt de volgorde uit de aflevering.
  fotos.sort((a, b) => b.km - a.km);

  const wijken = lagen.flatMap((l) => (l.geo.soort === 'gebouwen' ? [{id: l.id, geo: l.geo}] : [])).map(({id, geo}) => {
    const hoofd = geo.panden.find((p) => p.hoofd)!;
    const [lon, lat] = hoofd.punten;
    const nul = bol(lon, lat);
    const maak = (panden: typeof geo.panden) => {
      const data: number[] = [];
      const index: number[] = [];
      let top = 0;
      for (const p of panden) {
        const begin = data.length / 4;
        for (let i = 0; i < p.punten.length; i += 3) {
          data.push(...min(bol(p.punten[i], p.punten[i + 1]), nul), p.punten[i + 2]);
          top = Math.max(top, p.punten[i + 2]);
        }
        for (const d of p.driehoeken) index.push(begin + d);
      }
      return {...net(gl, pand.p, [['plek', 3], ['hoogte', 1]], data, index), top};
    };
    const oost: V3 = [-Math.sin(lon * RAD), Math.cos(lon * RAD), 0];
    const noord: V3 = [-Math.sin(lat * RAD) * Math.cos(lon * RAD), -Math.sin(lat * RAD) * Math.sin(lon * RAD), Math.cos(lat * RAD)];
    return {id, nul, oost, noord, plaats: [lon, lat], hoofd: maak([hoofd]), omgeving: maak(geo.panden.filter((p) => !p.hoofd))};
  });

  return (lens: Lens, grond: Grond) => {
    const {rechts, op, vooruit, oog, stand} = lens;
    const draai = [0, 1, 2].flatMap((i) => [rechts[i], op[i], vooruit[i]]);
    const naarCam = (v: V3): V3 => [dot(v, rechts), dot(v, op), dot(v, vooruit)];
    const kijk = (prog: ReturnType<typeof programma>, nul: V3) => {
      gl.useProgram(prog.p);
      gl.uniformMatrix3fv(prog.u('draai'), false, draai);
      gl.uniform3fv(prog.u('schuif'), naarCam(min(nul, oog)));
      gl.uniform1f(prog.u('focus'), FOCUS);
      gl.uniform1f(prog.u('middenY'), lens.middenY);
      gl.uniform1f(prog.u('ver'), (stand.breedte / BREED) * FOCUS * 40);
    };
    const dichtbij = (plaats: number[], km: number) => Math.hypot((plaats[0] - stand.lon) * 68, (plaats[1] - stand.lat) * 111) < km + stand.breedte * 2;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0);
    for (const l of fotos) {
      const dekking = klem((l.km * 3.2 - stand.breedte) / (l.km * 1.7)) * (grond[l.id]?.zicht ?? 1);
      const onthuld = grond[l.id]?.onthuld ?? 1;
      if (dekking <= 0 || onthuld <= 0 || !dichtbij([(l.vak[0] + l.vak[2]) / 2, (l.vak[1] + l.vak[3]) / 2], l.km)) continue;
      kijk(foto, l.nul);
      gl.bindTexture(gl.TEXTURE_2D, l.textuur);
      gl.uniform1i(foto.u('foto'), 0);
      gl.uniform1f(foto.u('rand'), rand);
      gl.uniform1f(foto.u('dekking'), dekking);
      gl.uniform1f(foto.u('onthuld'), onthuld);
      gl.bindVertexArray(l.net.vao);
      gl.drawElements(gl.TRIANGLES, l.net.aantal, gl.UNSIGNED_INT, 0);
    }
    for (const w of wijken) {
      const s = grond[w.id];
      if (!s || stand.breedte > 14 || !dichtbij(w.plaats, 1)) continue;
      const zicht = klem((14 - stand.breedte) / 6);
      kijk(pand, w.nul);
      gl.uniform3fv(pand.u('oost'), w.oost);
      gl.uniform3fv(pand.u('noord'), w.noord);
      gl.uniform3fv(pand.u('omhoog'), w.nul);
      gl.uniform3fv(pand.u('omhoogC'), naarCam(w.nul));
      const zon: V3 = [0, 1, 2].map((i) => 0.42 * w.oost[i] - 0.66 * w.noord[i] + 0.62 * w.nul[i]) as V3;
      gl.uniform3fv(pand.u('zonC'), naarCam(zon));
      gl.uniform1f(pand.u('zicht'), zicht);
      const delen = [{d: w.omgeving, g: s.omgeving ?? 0, tint: [0.3, 0.38, 0.46], hoofd: 0}, {d: w.hoofd, g: s.hoofd ?? 0, tint: [1.0, 0.93, 0.82], hoofd: 1}].filter((x) => x.g > 0);
      const teken = (vlak: number) => {
        gl.uniform1f(pand.u('vlak'), vlak);
        for (const x of delen) {
          gl.uniform1f(pand.u('groei'), x.g);
          gl.uniform1f(pand.u('top'), x.d.top);
          gl.uniform1f(pand.u('hoofd'), x.hoofd);
          gl.uniform3fv(pand.u('tint'), x.tint);
          gl.bindVertexArray(x.d.vao);
          gl.drawElements(gl.TRIANGLES, x.d.aantal, gl.UNSIGNED_INT, 0);
        }
      };
      // De slagschaduw ligt plat op de grond. Het stencil voorkomt dat overlappende vlakken dubbel tellen.
      gl.clear(gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.enable(gl.STENCIL_TEST);
      gl.stencilFunc(gl.EQUAL, 0, 0xff);
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      teken(1);
      gl.disable(gl.STENCIL_TEST);
      gl.enable(gl.DEPTH_TEST);
      teken(0);
      gl.disable(gl.DEPTH_TEST);
    }
    gl.disable(gl.BLEND);
    gl.bindVertexArray(null);
  };
};
