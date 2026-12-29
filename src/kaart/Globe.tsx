import {useLayoutEffect, useRef, useState} from 'react';
import {cancelRender, staticFile, useDelayRender} from 'remotion';
import {BREED, HOOG} from '../thema.ts';
import {maakGrond, type Grond, type GrondLaag} from './grond.ts';
import {FOCUS, type Lens} from './projectie.ts';

const TEXTUREN = ['wereld', 'europa', 'regio', 'nederland'];

const VERTEX = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;

/**
 * Per pixel wordt berekend waar de kijklijn de aardbol raakt. Zo blijft de overgang van
 * ruimte naar stad één doorlopend beeld, zonder wissel tussen globe en kaart.
 * De vier texturen lopen in elkaar over: wereld, Europa, de regio en Nederland.
 */
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D wereld, europa, regio, nederland;
uniform vec3 oog, rechts, op, vooruit, zon;
uniform float c, focus, middenY, ruimte;
out vec4 kleur;
const float PI = 3.14159265358979;
const vec4 EU = vec4(-12., 36., 32., 66.);
const vec4 RE = vec4(-3., 46., 14., 57.);
const vec4 NL = vec4(2., 50., 8.5, 54.2);

vec2 vak(vec2 ll, vec4 v){ return vec2((ll.x - v.x) / (v.z - v.x), (v.w - ll.y) / (v.w - v.y)); }
float rand(vec2 uv, float zacht){
  vec2 r = smoothstep(vec2(0.), vec2(zacht), uv) * smoothstep(vec2(0.), vec2(zacht), 1. - uv);
  return r.x * r.y;
}
vec3 lees(sampler2D s, vec2 uv, vec2 dx, vec2 dy, vec2 graden){
  return textureGrad(s, uv, dx / graden * vec2(1., -1.), dy / graden * vec2(1., -1.)).rgb;
}
vec3 graad(vec3 k){
  float water = smoothstep(.06, .2, k.b - max(k.r, k.g * .98));
  vec3 land = pow(k, vec3(.74)) * vec3(1.1, 1.07, .98);
  float licht = dot(land, vec3(.3, .55, .15));
  land = mix(vec3(licht), land, 1.08);
  land *= 1. - .3 * smoothstep(.45, .95, licht);
  float diep = clamp(k.b * 1.95, 0., 1.15);
  vec3 zee = mix(vec3(.012, .05, .11), vec3(.055, .245, .36), diep) + max(k.g - .3, 0.) * vec3(.35, .75, .6);
  return mix(land, zee, water);
}
void main(){
  vec2 s = vec2(gl_FragCoord.x - ${BREED / 2}., gl_FragCoord.y - (${HOOG}. - middenY)) / focus;
  vec3 d = normalize(vooruit + rechts * s.x + op * s.y);
  float b = dot(oog, d);
  float disc = b * b - c;
  // Stabiele oplossing van de snijpuntvergelijking; ernaast telt het dichtstbijzijnde punt.
  float t = disc > 0. ? c / (-b + sqrt(disc)) : -b;
  vec3 n = normalize(oog + d * t);
  vec2 ll = vec2(atan(n.y, n.x), asin(clamp(n.z, -1., 1.))) * 180. / PI;
  vec2 uw = vak(ll, vec4(-180., -90., 180., 90.));
  vec2 ue = vak(ll, EU), ur = vak(ll, RE), un = vak(ll, NL);
  // Lees alleen de uitsneden die in deze pixel meetellen; dat scheelt veel rekentijd.
  vec2 dx = dFdx(ll), dy = dFdy(ll);
  float we = rand(ue, .06), wr = rand(ur, .12), wn = rand(un, .1);
  vec3 k = vec3(0.);
  if (wn < 1.) {
    if (wr < 1.) {
      if (we < 1.) k = lees(wereld, uw, dx, dy, vec2(360., 180.));
      if (we > 0.) k = mix(k, lees(europa, ue, dx, dy, vec2(44., 30.)), we);
    }
    if (wr > 0.) k = mix(k, lees(regio, ur, dx, dy, vec2(17., 11.)), wr);
  }
  if (wn > 0.) k = mix(k, lees(nederland, un, dx, dy, vec2(6.5, 4.2)), wn);
  k = graad(k);

  float kijk = max(dot(n, -d), 0.);
  float dag = mix(1., .3 + .85 * smoothstep(-.15, .75, dot(n, zon)), ruimte);
  k *= dag;
  float waas = pow(1. - kijk, 2.6);
  k = mix(k, vec3(.36, .62, .9) * (.35 + .75 * dag), clamp(waas * .85, 0., 1.));

  float hoogte = sqrt(max(dot(oog, oog) - b * b, 0.)) - 1.;
  float pixel = -b / focus;
  float dek = clamp(.5 - hoogte / pixel, 0., 1.);
  float gloed = b < 0. ? exp(-max(hoogte, 0.) / .011) * .8 + exp(-max(hoogte, 0.) / .045) * .22 : 0.;
  vec3 lucht = vec3(.30, .60, .98) * gloed * (.35 + .75 * dag);
  kleur = vec4(mix(lucht, k, dek), mix(clamp(gloed * .7, 0., 1.), 1., dek));
}`;

const laad = async (naam: string) => {
  const beeld = new Image();
  beeld.src = staticFile(`kaart/${naam}.jpg`);
  await beeld.decode();
  return beeld;
};

type Tekenaar = (lens: Lens, grond: Grond) => void;
const maakTekenaar = async (doek: HTMLCanvasElement, lagen: GrondLaag[]): Promise<Tekenaar> => {
  const beelden = await Promise.all(TEXTUREN.map(laad));
  const gl = doek.getContext('webgl2', {alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: lagen.some((l) => l.geo.soort === 'gebouwen'), stencil: lagen.length > 0, depth: lagen.length > 0});
  if (!gl) throw new Error('WebGL2 is niet beschikbaar. Render met --gl=swangle.');
  const programma = gl.createProgram()!;
  for (const [soort, bron] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const sh = gl.createShader(soort)!;
    gl.shaderSource(sh, bron);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? 'shaderfout');
    gl.attachShader(programma, sh);
  }
  gl.linkProgram(programma);
  gl.useProgram(programma);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(programma, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = (naam: string) => gl.getUniformLocation(programma, naam);
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const textures: WebGLTexture[] = [];
  beelden.forEach((beeld, i) => {
    gl.activeTexture(gl.TEXTURE0 + i);
    textures.push(gl.createTexture()!);
    gl.bindTexture(gl.TEXTURE_2D, textures[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, beeld);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.uniform1i(u(TEXTUREN[i]), i);
  });
  gl.uniform1f(u('focus'), FOCUS);
  gl.uniform3fv(u('zon'), [0.62, -0.38, 0.69]);
  const plek = Object.fromEntries(['oog', 'rechts', 'op', 'vooruit', 'c', 'middenY', 'ruimte'].map((n) => [n, u(n)]));
  const drieHoek = gl.createVertexArray();
  gl.bindVertexArray(drieHoek);
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const grondTekenaar = lagen.length ? await maakGrond(gl, lagen) : null;
  return (lens, grond) => {
    gl.useProgram(programma);
    gl.bindVertexArray(drieHoek);
    beelden.forEach((_, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, textures[i]);
    });
    const [x, y, z] = lens.oog;
    gl.viewport(0, 0, BREED, HOOG);
    gl.uniform3fv(plek.oog, lens.oog);
    gl.uniform3fv(plek.rechts, lens.rechts);
    gl.uniform3fv(plek.op, lens.op);
    gl.uniform3fv(plek.vooruit, lens.vooruit);
    gl.uniform1f(plek.c, x * x + y * y + z * z - 1);
    gl.uniform1f(plek.middenY, lens.middenY);
    gl.uniform1f(plek.ruimte, Math.min(1, Math.max(0, Math.log(lens.stand.breedte / 400) / Math.log(4000 / 400))));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    grondTekenaar?.(lens, grond);
    gl.finish();
  };
};

export const Globe: React.FC<{lens: Lens; lagen: GrondLaag[]; grond: Grond}> = ({lens, lagen, grond}) => {
  const doek = useRef<HTMLCanvasElement>(null);
  const [teken, zetTeken] = useState<{fn: Tekenaar} | null>(null);
  const {delayRender, continueRender} = useDelayRender();
  const [wacht] = useState(() => delayRender('Aardtexturen laden', {timeoutInMilliseconds: 90000}));
  useLayoutEffect(() => {
    maakTekenaar(doek.current!, lagen).then((fn) => zetTeken({fn})).catch(cancelRender);
  }, [lagen]);
  useLayoutEffect(() => {
    if (!teken) return;
    teken.fn(lens, grond);
    continueRender(wacht);
  }, [teken, lens, grond, wacht, continueRender]);
  return <canvas ref={doek} width={BREED} height={HOOG} style={{position: 'absolute', inset: 0}} />;
};
