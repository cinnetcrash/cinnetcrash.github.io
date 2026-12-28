// Sahne ve çizim hattı.
//  1) Sahne düşük çözünürlüklü bir hedefe çizilir (renk + alfa kanalında nesne kimliği + derinlik).
//  2) Birleştirme geçişi: kimlik/derinlik farkından 1 piksellik kontur, sonra gün vaktine göre ortam ışığı
//     ve titreşimli (dither) nokta ışıkları.
//  3) Sonuç tam sayı katıyla büyütülür (CSS image-rendering: pixelated).
import * as THREE from 'three';
import { T, COLS, ROWS, WORLD_W, WORLD_D, HQ, HQ_GUNS, PROPS, RIVER, TOWER_ORDER, ENEMIES, AIRSTRIKE, AIR_OPTS, APPROACH, APPROACH_NS, ROAD_HALF } from './config.js';
import { mulberry32, pathAt, CELL_FREE, CELL_TOWER, MUZZLE_LEN, MUZZLE_Y } from './sim.js';
import { buildModels, ENEMY_MODELS } from './models.js';
import { StackAtlas, StackMaterials, StackBatch, LAYER_H, ID_GRASS, idOf } from './stack.js';
import { GROUND, paintGround, scatterGrass } from './ground.js';
import { Particles, Tracers, Marks, Bars, BAYER } from './fx.js';

const ELEV = 50 * Math.PI / 180, SE = Math.sin(ELEV), CE = Math.cos(ELEV);
const CAM_DIST = 900, NEAR = 1, FAR = 2400;
// Görüş, haritayla birlikte açık hatların giriş tarafındaki yaklaşma şeridini de çerçeveler: gelen konvoy erkenden görünür.
// Gün döngüsü 21 dalgadır: gündüz, akşam, gece, şafak.
const MAX_LIGHTS = 24;
const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
// Modeller çizilirken büyütülür: birlikler ve mevziler haritada daha iri durur.
const TOWER_SCALE = 1.08, PROJ_SCALE = 1.35;
const ENEMY_SCALE = { infantry: 1.5, jeep: 1.25, truck: 1.2, apc: 1.2, tank: 1.2, mlrs: 1.2, heli: 1.25, boss: 1.12 };

// Gün vakti anahtarları: 0 gündüz, 1 akşam, 2 gece.
const ENV = [
  { amb: [1.0, 0.98, 0.93], lamp: 0.0, sh: [0.55, 0.42], sa: 0.34, fx: 0.3, cl: 0.17, bg: [0.11, 0.13, 0.08] },
  { amb: [0.88, 0.63, 0.56], lamp: 0.6, sh: [1.05, 0.3], sa: 0.3, fx: 0.7, cl: 0.13, bg: [0.1, 0.07, 0.08] },
  { amb: [0.31, 0.37, 0.62], lamp: 1.0, sh: [0.4, 0.5], sa: 0.16, fx: 1.0, cl: 0.07, bg: [0.03, 0.04, 0.08] },
];
function envAt(e, out) {
  const i = Math.min(1, Math.floor(e)), u = Math.min(1, Math.max(0, e - i)), a = ENV[i], b = ENV[i + 1];
  for (const k of ['amb', 'sh', 'bg']) out[k] = a[k].map((v, j) => lerp(v, b[k][j], u));
  out.lamp = lerp(a.lamp, b.lamp, u); out.sa = lerp(a.sa, b.sa, u); out.fx = lerp(a.fx, b.fx, u); out.cl = lerp(a.cl, b.cl, u);
  return out;
}
export const envForWave = (w) => { const p = (Math.max(1, w) - 1) % 21; return p < 6 ? 0 : p < 13 ? 1 : p < 20 ? 2 : 1; };

const GROUND_FRAG = /* glsl */`
uniform sampler2D map; uniform sampler2D uMask;
uniform float uBuild; uniform vec3 uHover; uniform float uTime;
varying vec2 vUv; varying vec3 vW;
const float TILE = ${T}.0; const vec2 GRID = vec2(${COLS}.0, ${ROWS}.0);
float gh(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float gn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1.0, 0.0)), f.x), mix(gh(i + vec2(0.0, 1.0)), gh(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() {
  vec3 c = texture2D(map, vUv).rgb;
  float wet = smoothstep(1.18, 1.36, c.b / max(c.r, 0.02)) * step(c.g, c.b);
  if (wet > 0.0) {             // su: akıntıyla sürüklenen kırışıklar ve tek tük güneş parıltısı
    vec2 q = vW.xz * vec2(0.55, 0.16) + vec2(0.0, -uTime * 0.38);
    float a = gn(q * 2.1 + vec2(uTime * 0.07, 0.0)), b2 = gn(q * 4.7 + 13.0 - vec2(0.0, uTime * 0.25));
    float rp = a * 0.6 + b2 * 0.4;
    c *= 0.9 + wet * 0.22 * rp;
    c += wet * vec3(0.2, 0.23, 0.22) * smoothstep(0.74, 0.9, rp) * (0.5 + 0.5 * gn(vW.xz * 0.9 + uTime * 0.6));
  } else {                     // yakından bakınca doku bulanmasın: dünya konumuna bağlı ince tane
    vec2 gp = floor(vW.xz * 4.0);
    c *= 0.965 + 0.07 * fract(sin(dot(gp, vec2(12.9898, 78.233))) * 43758.5453);
  }
  if (uBuild > 0.0 || uHover.z > 0.0) {
    vec2 cell = floor(vW.xz / TILE);
    if (cell.x >= 0.0 && cell.y >= 0.0 && cell.x < GRID.x && cell.y < GRID.y) {
      vec2 f = vW.xz - cell * TILE;
      float edge = min(min(f.x, TILE - f.x), min(f.y, TILE - f.y));
      float m = texture2D(uMask, (cell + 0.5) / GRID).r;
      if (uBuild > 0.0 && m > 0.5) {
        if (edge < 1.0) c = mix(c, vec3(0.78, 0.92, 0.48), 0.6);
        else if (mod(floor(vW.x) + floor(vW.z), 2.0) < 1.0) c = mix(c, vec3(0.62, 0.82, 0.4), 0.16);
      }
      if (uHover.z > 0.0 && cell.x == uHover.x && cell.y == uHover.y) {
        vec3 hc = uHover.z < 1.5 ? vec3(0.72, 1.0, 0.5) : vec3(1.0, 0.36, 0.3);
        c = edge < 2.0 ? hc : mix(c, hc, 0.3);
      }
    }
  }
  gl_FragColor = vec4(c, 0.0);
}`;

const COMPOSITE_FRAG = /* glsl */`
#define NL ${MAX_LIGHTS}
uniform sampler2D tColor; uniform sampler2D tDepth;
uniform vec2 uPx; uniform mat4 uInvVP; uniform float uEps; uniform float uOut;
uniform vec3 uAmbient; uniform vec3 uOutline;
uniform vec4 uLightPos[NL]; uniform vec3 uLightCol[NL]; uniform int uNum;
uniform float uTime; uniform float uCloud;
varying vec2 vUv;
${BAYER}
float h21(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
void probe(vec2 o, float id0, float d0, inout float best, inout vec4 bc) {
  vec4 cn = texture2D(tColor, vUv + o);
  float dn = texture2D(tDepth, vUv + o).r;
  if (abs(cn.a - id0) > 0.002 && cn.a > 0.002 && cn.a < 0.998 && dn < d0 - uEps && dn < best) { best = dn; bc = cn; }
}
void main() {
  vec4 c0 = texture2D(tColor, vUv);
  float d0 = texture2D(tDepth, vUv).r;
  vec3 col = c0.rgb;
  if (c0.a > 0.998) { gl_FragColor = vec4(col, 1.0); return; }      // kendi ışığını saçanlar
  // kontur: komşu piksel başka bir nesneye aitse ve öndeyse bu piksel koyulaşır
  float best = 1.0; vec4 bc = vec4(0.0);
  // ince ızgarada kontur birkaç piksel kalınlığındadır: ekranda hep aynı kalınlıkta görünür
  for (int r = 1; r <= 3; r++) {
    if (float(r) > uOut) break;
    vec2 o = uPx * float(r);
    probe(vec2(o.x, 0.0), c0.a, d0, best, bc); probe(vec2(-o.x, 0.0), c0.a, d0, best, bc);
    probe(vec2(0.0, o.y), c0.a, d0, best, bc); probe(vec2(0.0, -o.y), c0.a, d0, best, bc);
  }
  // mürekkep çizgisi yerine temas gölgesi: öndeki nesnenin dibinde arkadaki yüzey kararır
  if (best < 1.0) col = bc.a < 0.006 ? col * 0.6 : mix(col * 0.42, uOutline, 0.22);
  // ışık
  vec4 wp = uInvVP * vec4(vUv * 2.0 - 1.0, d0 * 2.0 - 1.0, 1.0);
  vec3 p = wp.xyz / wp.w;
  vec3 L = uAmbient;
  float dth = bayer4(gl_FragCoord.xy);
  // bulut gölgesi: dünya düzleminde kayan iki katmanlı gürültü, kenarı titreşimli
  vec2 cp = floor(p.xz) * 0.0065 + vec2(uTime * 0.011, uTime * 0.004);
  float cloud = vn(cp) * 0.65 + vn(cp * 2.3 + 7.0) * 0.35;
  L *= 1.0 - uCloud * smoothstep(0.44, 0.6, cloud + (dth - 0.5) * 0.02);
  for (int i = 0; i < NL; i++) {
    if (i >= uNum) break;
    vec3 dl = p - uLightPos[i].xyz;
    float a = 1.0 - dot(dl, dl) / (uLightPos[i].w * uLightPos[i].w);
    if (a > 0.0) L += uLightCol[i] * (a * a + (dth - 0.5) * 0.012);
  }
  col *= min(L, vec3(1.5));
  // renk: hafif kontrast eğrisi, bir parça soluk doygunluk, kenarlara doğru kararma
  float lum = dot(col, vec3(0.299, 0.587, 0.114));
  col = mix(vec3(lum), col, 0.93);
  col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
  vec2 vg = vUv - 0.5;
  col *= 1.0 - dot(vg, vg) * 0.3;
  gl_FragColor = vec4(col, 1.0);
}`;

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    gl.setPixelRatio(1);
    this.W = 1280; this.H = 720; this.k = 1; this.cssScale = 1; this.lineW = 2; this.resDrop = 0; this.autoRes = true;
    this.hq = true; this.mobile = false; this.canDrop = true; this.fine = false;   // yüksek kalite: ince ızgara + yumuşak küçültme

    this.models = buildModels();
    this.atlas = new StackAtlas(this.models);
    this.mats = new StackMaterials(this.atlas);
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-320, 320, 180, -180, NEAR, FAR);
    this.right = new THREE.Vector3(1, 0, 0); this.up = new THREE.Vector3(0, 1, 0);
    this.east = false;        // doğu hattı açık mı: açıksa görüş o yandaki yaklaşma şeridini de kapsar
    this.north = false; this.south = false;       // kuzey ve güney hatları: açıksa üstte ve altta birer şerit eklenir
    this.cam = { tx: (WORLD_W - APPROACH) / 2, tz: WORLD_D / 2, yaw: 0, yawT: 0, zoom: 1, zoomT: 1, fit: 1, base: 0 };
    this.viewShift = 0; this.shake = 0; this.time = 0; this._groundUp = -1;
    this.env = 0; this.envT = 0; this._env = {};

    this.sim = null; this.selected = null; this.ghost = null; this.aim = null; this.buildMode = false;
    this.wrecks = []; this.rings = []; this.dyn = []; this.jets = []; this.rubble = []; this.hqFlash = 0; this.hqDead = -1; this.hqBlast = 0; this.hqEvent = 0; this._smokeT = 0; this._gridKey = '';

    this._static = {};
    this._initDynamic();
    this._initComposite();
    this.resize(1280, 720, 1);
  }

  // ---------------------------------------------------------------- kurulum
  get viewX() { return (WORLD_W - APPROACH + (this.east ? APPROACH : 0)) / 2; }
  // Bir hava seçeneğinin yerdeki işaretleri: fn(x, z, yarıçap)
  _airMarks(o, x, z, fn) {
    if (o.kind === 'bombs') for (let i = 0; i < o.bombs; i++) fn(x + (i - (o.bombs - 1) / 2) * o.spread, z, o.radius);
    else if (o.kind === 'strafe') for (let i = 0; i < 9; i++) fn(x + (i / 8 - 0.5) * o.len, z, o.radius);
    else fn(x, z, o.radius);
  }
  get viewW() { return WORLD_W + APPROACH * (this.east ? 2 : 1); }
  get viewZ() { return (WORLD_D + ((this.south ? 1 : 0) - (this.north ? 1 : 0)) * APPROACH_NS) / 2; }
  get viewD() { return WORLD_D + APPROACH_NS * ((this.north ? 1 : 0) + (this.south ? 1 : 0)); }
  _laneFlags(n) { this.east = n > 1; this.north = n > 2; this.south = n > 3; }

  _buildGround(paths, grid) {
    const g = this.ground = paintGround(paths, grid);
    this._pristine = g.ctx.getImageData(0, 0, g.canvas.width, g.canvas.height);
    const tex = this.groundTex = new THREE.CanvasTexture(g.canvas);
    tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.flipY = false; tex.colorSpace = THREE.NoColorSpace;
    this.maskData = new Uint8Array(COLS * ROWS);
    this.maskTex = new THREE.DataTexture(this.maskData, COLS, ROWS, THREE.RedFormat, THREE.UnsignedByteType);
    this.maskTex.magFilter = this.maskTex.minFilter = THREE.NearestFilter; this.maskTex.needsUpdate = true;
    const { x0, z0, w, d } = GROUND;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([x0, 0, z0, x0 + w, 0, z0, x0 + w, 0, z0 + d, x0, 0, z0 + d], 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    geo.setIndex([0, 2, 1, 0, 3, 2]);
    this.groundU = { map: { value: tex }, uMask: { value: this.maskTex }, uBuild: { value: 0 }, uHover: { value: new THREE.Vector3(0, 0, 0) }, uTime: { value: 0 } };
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
      uniforms: this.groundU, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vW = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: GROUND_FRAG,
    }));
    mesh.frustumCulled = false; mesh.renderOrder = -1;
    this.scene.add(mesh);
    // dokunun bittiği yerden ötesi: aynı tonda düz bir zemin
    const far = new THREE.BufferGeometry(), F = 5000;
    far.setAttribute('position', new THREE.Float32BufferAttribute([-F, -0.3, -F, F, -0.3, -F, F, -0.3, F, -F, -0.3, F], 3));
    far.setIndex([0, 2, 1, 0, 3, 2]);
    const under = new THREE.Mesh(far, new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: 'void main(){ gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
      fragmentShader: 'void main(){ gl_FragColor = vec4(0.145, 0.168, 0.082, 0.0); }',
    }));
    under.frustumCulled = false; under.renderOrder = -2;
    this.scene.add(under);
  }

  // Sahne nesneleri, otlar ve lambalar: yol bilindikten sonra bir kez kurulur.
  _buildWorld(sim) {
    this._buildGround(sim.paths, sim.grid);
    const rng = mulberry32(7), S = this._static, mats = this.mats, scene = this.scene;
    const items = [];
    let nid = 0;
    for (const [c, r, model] of PROPS) {
      const name = model === 'tree' ? (rng() < 0.5 ? 'tree' : 'tree2') : model;
      const square = model === 'ruin' || model === 'crates';
      items.push({ name, x: (c + 0.5) * T + (rng() - 0.5) * 3, z: (r + 0.5) * T + (rng() - 0.5) * 3, h: square ? Math.floor(rng() * 4) * Math.PI / 2 + (rng() - 0.5) * 0.3 : rng() * 6.283, s: 1 });
    }
    // harita dışı süsler
    const outside = (n, name, minRoad) => {
      for (let i = 0, tries = 0; i < n && tries < n * 30; tries++) {
        const x = GROUND.x0 + 70 + rng() * (GROUND.w - 140), z = GROUND.z0 + 70 + rng() * (GROUND.d - 140);
        if (x > -12 && x < WORLD_W + 12 && z > -12 && z < WORLD_D + 12) continue;
        if (this.ground.roadDist(x, z) < minRoad || Math.abs(x - RIVER.x(z)) < RIVER.hw + 9) continue;
        items.push({ name: typeof name === 'function' ? name() : name, x, z, h: rng() * 6.283, s: 1 }); i++;
      }
    };
    outside(110, () => (rng() < 0.5 ? 'tree' : 'tree2'), ROAD_HALF + 11);
    outside(60, 'bush', ROAD_HALF + 5); outside(34, 'rock', ROAD_HALF + 5); outside(5, 'ruin', ROAD_HALF + 15); outside(6, 'hedgehog', ROAD_HALF + 4);
    const byName = {};
    for (const it of items) (byName[it.name] ||= []).push(it);
    for (const name in byName) {
      const b = S[name] = new StackBatch(mats, name, byName[name].length, scene);
      for (const it of byName[name]) b.add(it.x, 0, it.z, it.h, 0, 0.92 + rng() * 0.12, idOf(nid++), it.s, rng() * 6.283);
      b.commit();
    }
    // lambalar: yol boyunca aralıklı, sağlı sollu
    this.lamps = [];
    const lp = {};
    for (const path of sim.paths) for (let d = path.lead + 55, side = 1; d < path.len - 45; d += 112, side = -side) {
      pathAt(path, d, lp);
      const x = lp.x - lp.dz * (ROAD_HALF + 1.5) * side, z = lp.z + lp.dx * (ROAD_HALF + 1.5) * side;
      if (Math.abs(x - RIVER.x(z)) < RIVER.hw + 26) continue;
      this.lamps.push({ x, z });
    }
    this.lamps.push({ x: HQ.c0 * T - 8, z: HQ.z + 22 }, { x: (HQ.c1 + 1) * T + 8, z: HQ.z - 22 });
    // köprü korkulukları
    const bridges = sim.paths.flatMap((q) => q.bridges);
    if (bridges.length) {
      const bb = S.bridge = new StackBatch(mats, 'bridge', bridges.length, scene);
      for (const br of bridges) bb.add(br.x, 0, br.z, br.heading, 0, 1, idOf(nid++));
      bb.commit();
    }
    const lb = S.lamp = new StackBatch(mats, 'lamp', this.lamps.length, scene);
    for (const l of this.lamps) lb.add(l.x, 0, l.z, 0, 0, 1, idOf(nid++));
    lb.commit();
    // kapalı hattın girişindeki barikat: hat açılana dek durur
    this.barricade = [];
    for (let li = 1; li < sim.paths.length; li++) {
      const q = sim.paths[li], in0 = q.vert ? 36 : 50;      // haritanın hemen içinde, girişte
      for (const [dd, off, name] of [[0, -10, 'hedgehog'], [0, -3.5, 'hedgehog'], [0, 3.5, 'hedgehog'], [0, 10, 'hedgehog'], [14, -5, 'crates'], [15, 7, 'hedgehog']]) {
        pathAt(q, q.lead + in0 + dd, lp);
        this.barricade.push({ name, lane: li, x: lp.x - lp.dz * off, z: lp.z + lp.dx * off, h: rng() * 6.283 });
      }
    }
    if (this.barricade.length) this.barB = { hedgehog: new StackBatch(mats, 'hedgehog', 6 * sim.paths.length, scene), crates: new StackBatch(mats, 'crates', 2 * sim.paths.length, scene) };
    // karargâh
    this.hqB = new StackBatch(mats, 'hq', 1, scene);
    this.radarB = new StackBatch(mats, 'radar', 1, scene, { shadow: false });
    // ot
    this.grassList = scatterGrass(this.ground, rng);
    const counts = {};
    for (const g of this.grassList) { const k = `grass${g.kind}_${g.variant}`; counts[k] = (counts[k] || 0) + 1; }
    this.grassB = {};
    for (const k in counts) this.grassB[k] = new StackBatch(mats, k, counts[k], scene, { shadow: false });
  }

  _initDynamic() {
    const mats = this.mats, scene = this.scene, b = this.b = {};
    const mk = (name, cap, opt) => (b[name] = new StackBatch(mats, name, cap, scene, opt));
    for (const type of TOWER_ORDER) for (let lv = 0; lv < 3; lv++) {
      mk(`${type}_base${lv}`, 96); mk(`${type}_turret${lv}`, 96);
    }
    mk('infantry', 220); mk('jeep', 80); mk('truck', 48); mk('apc', 64); mk('tank', 64); mk('tank_turret', 64);
    mk('boss', 12); mk('boss_turret', 12); mk('heli', 48); mk('rotor', 48, { shadow: false }); mk('mlrs', 32); mk('mlrs_turret', 32);
    mk('p_shell', 64); mk('p_missile', 64); mk('p_mortar', 48); mk('p_bomb', 16); mk('jet', 4);
    mk('p_eshell', 48); mk('p_rocket', 64); mk('p_drone', 32); mk('rubble', 48);
    this.particles = new Particles(scene, 2600);
    this.tracers = new Tracers(scene, 384);
    this.marks = new Marks(scene, 64, { depthTest: true, order: 1 });
    this.overlay = new Marks(scene, 32, { depthTest: false, order: 10 });
    this.overlay.mesh.material.transparent = true;
    this.bars = new Bars(scene, 460);
    this.bars.mesh.material.transparent = true;
  }

  _initComposite() {
    this.lightPos = Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector4(0, 0, 0, 1));
    this.lightCol = Array.from({ length: MAX_LIGHTS }, () => new THREE.Vector3());
    this.compU = {
      tColor: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uOut: { value: 1 }, uInvVP: { value: new THREE.Matrix4() },
      uEps: { value: 0.6 / (FAR - NEAR) }, uAmbient: { value: new THREE.Vector3(1, 1, 1) }, uOutline: { value: new THREE.Vector3(0.075, 0.065, 0.11) },
      uLightPos: { value: this.lightPos }, uLightCol: { value: this.lightCol }, uNum: { value: 0 }, uTime: { value: 0 }, uCloud: { value: 0 },
    };
    this.compScene = new THREE.Scene();
    this.compCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: this.compU, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: COMPOSITE_FRAG,
    }));
    quad.frustumCulled = false;
    this.compScene.add(quad);
  }

  // Pencere boyutuna göre çizim ızgarasını seçer. k: bir oyun pikselinin cihaz pikseli cinsinden kenarı.
  // Dönen "ui" arayüzün ölçeğidir; ızgara incelse de düğmeler aynı boyda kalır.
  resize(cssW, cssH, dpr) {
    const dw = Math.max(1, Math.floor(cssW * dpr)), dh = Math.max(1, Math.floor(cssH * dpr));
    let ku = 1;
    while (Math.floor(dw / (ku + 1)) >= 520 && Math.floor(dh / (ku + 1)) >= 300) ku++;
    const step = dpr >= 2 ? 0.5 : 1, lo = Math.min(dw, dh), hi = Math.max(dw, dh);
    // k: bir oyun pikselinin kaç ekran pikseli olduğu. kc "klasik" iri piksel ızgarasıdır.
    let kc = 1;
    while (lo / (kc + step) >= 560 && hi / (kc + step) >= 1040) kc += step;
    while ((dw / kc) * (dh / kc) > 2.4e6) kc += step;
    // Yüksek kalitede ızgara ekran çözünürlüğüne, yer varsa onun da üstüne (k < 1: süper örnekleme) çıkar;
    // tarayıcı sonucu yumuşak küçültür. Piksel bütçesi sahne + bileşim geçişinin yükünü sınırlar.
    const budget = this.mobile ? 2.1e6 : 3.8e6;
    const fine = this.hq ? [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3].filter((v) => v < kc && (dw / v) * (dh / v) <= budget && hi / v <= 3400) : [];
    const levels = [...fine, kc, kc + step, kc + 2 * step, kc + 3 * step];
    const li = Math.min(this.resDrop, levels.length - 1);   // yavaş cihazda ızgara kademe kademe kabalaştırılır
    const k = levels[li];
    this.canDrop = li < levels.length - 1; this.fine = k < kc;
    const W = Math.max(64, Math.floor(dw / k)), H = Math.max(64, Math.floor(dh / k));
    this.W = W; this.H = H; this.k = k; this.cssScale = k / dpr;
    this.lineW = Math.max(1, Math.min(4, Math.round(2 * dpr / k)));   // ince çizgilerin oyun pikseli cinsinden kalınlığı
    this.gl.setSize(W, H, false);
    this.canvas.style.width = (W * k / dpr) + 'px'; this.canvas.style.height = (H * k / dpr) + 'px';
    this.canvas.style.imageRendering = this.fine && k < 2 ? 'auto' : 'pixelated';
    if (this.rt) { this.rt.depthTexture.dispose(); this.rt.dispose(); }
    const depth = new THREE.DepthTexture(W, H, THREE.UnsignedInt248Type);
    depth.format = THREE.DepthStencilFormat; depth.magFilter = depth.minFilter = THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(W, H, {
      minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat, type: THREE.UnsignedByteType,
      depthBuffer: true, stencilBuffer: true, depthTexture: depth, generateMipmaps: false,
    });
    this.compU.tColor.value = this.rt.texture; this.compU.tDepth.value = depth; this.compU.uPx.value.set(1 / W, 1 / H);
    this.compU.uOut.value = Math.max(1, Math.min(3, Math.round(0.9 * dpr / k)));
    return { W, H, k, cssW: W * k / dpr, cssH: H * k / dpr, scale: k / dpr, ui: ku / dpr };
  }

  // Arayüz çubuklarının kapladığı alanı (oyun pikseli) hesaba katarak haritayı ekrana sığdırır.
  fit(insetTop = 0, insetBottom = 0, apply = true) {
    // dik ekranda harita çeyrek tur döndürülür: uzun kenarı ekranın uzun kenarına gelir
    const portrait = this.H > this.W * 1.15, c = this.cam;
    const spanX = portrait ? this.viewD : this.viewW, spanZ = portrait ? this.viewW : this.viewD;
    const zx = (this.W - 24) / (spanX + 36);
    const zy = (this.H - insetTop - insetBottom - 16) / (spanZ * SE + 40);
    const z = Math.max(0.5, Math.min(7, Math.min(zx, zy)));
    const base = portrait ? Math.PI / 2 : 0;
    if (base !== c.base) { c.base = base; apply = true; }
    c.fit = z; this.viewShift = (insetBottom - insetTop) / 2 - 8 / this.cssScale;
    if (apply) { c.zoomT = z; c.tx = this.viewX; c.tz = this.viewZ; c.yawT = base + Math.round((c.yawT - base) / (Math.PI * 2)) * Math.PI * 2; }
  }

  // ---------------------------------------------------------------- oyun durumu
  setSim(sim) {
    if (!this.ground) this._buildWorld(sim);
    else { this.ground.ctx.putImageData(this._pristine, 0, 0); this.ground.reset(); this.groundTex.needsUpdate = true; }
    this.sim = sim; this.selected = null; this.ghost = null; this.aim = null;
    this._lanes = 1; this._laneFlags(sim.lanes);
    this.hqDead = -1; this.hqBlast = 0;
    this.wrecks.length = 0; this.rings.length = 0; this.dyn.length = 0; this.jets.length = 0; this.rubble.length = 0; this.particles.n = 0;
    this._gridKey = '';
  }
  setEnv(e, instant) { this.envT = e; if (instant) this.env = e; }

  _syncGrid() {
    const sim = this.sim, key = sim.towers.length + ':' + sim.nextId;
    if (key === this._gridKey) return;
    this._gridKey = key;
    for (let i = 0; i < COLS * ROWS; i++) this.maskData[i] = sim.grid[i] === CELL_FREE ? 255 : 0;
    this.maskTex.needsUpdate = true;
    for (const k in this.grassB) this.grassB[k].clear();
    for (const g of this.grassList) {
      if (g.inside && sim.grid[g.r * COLS + g.c] === CELL_TOWER) continue;
      this.grassB[`grass${g.kind}_${g.variant}`].add(g.x, 0, g.z, g.heading, 0, 1, ID_GRASS, 1, g.phase);
    }
    for (const k in this.grassB) this.grassB[k].commit();
  }

  // ---------------------------------------------------------------- kamera
  pan(dxPx, dyPx) {
    const c = this.cam, z = c.zoom, cy = Math.cos(c.yaw), sy = Math.sin(c.yaw);
    c.tx += (-cy * dxPx) / z + (-sy * dyPx) / (z * SE);
    c.tz += (sy * dxPx) / z + (-cy * dyPx) / (z * SE);
    c.tx = Math.max(-200, Math.min(WORLD_W + 200, c.tx)); c.tz = Math.max(-150, Math.min(WORLD_D + 150, c.tz));
  }
  rotate(d) { this.cam.yawT += d; }
  zoomBy(f) { const c = this.cam; c.zoomT = Math.max(c.fit * 0.8, Math.min(Math.max(c.fit * 2.6, 7 / this.cssScale), c.zoomT * f)); }
  resetCamera() { const c = this.cam; c.yawT = c.base + Math.round((c.yawT - c.base) / (Math.PI * 2)) * Math.PI * 2; c.zoomT = c.fit; c.tx = this.viewX; c.tz = this.viewZ; }

  _updateCamera(dt) {
    const c = this.cam, cam = this.camera;
    c.yaw += (c.yawT - c.yaw) * Math.min(1, dt * 9);
    c.zoom += (c.zoomT - c.zoom) * Math.min(1, dt * 12);
    if (Math.abs(c.zoomT - c.zoom) < 0.002) c.zoom = c.zoomT;
    const z = c.zoom;
    cam.left = -this.W / 2 / z; cam.right = this.W / 2 / z; cam.top = this.H / 2 / z; cam.bottom = -this.H / 2 / z;
    cam.updateProjectionMatrix();
    cam.position.set(c.tx + Math.sin(c.yaw) * CE * CAM_DIST, SE * CAM_DIST, c.tz + Math.cos(c.yaw) * CE * CAM_DIST);
    cam.up.set(0, 1, 0); cam.lookAt(c.tx, 0, c.tz); cam.updateMatrixWorld();
    const right = this.right.setFromMatrixColumn(cam.matrixWorld, 0), up = this.up.setFromMatrixColumn(cam.matrixWorld, 1);
    let ox = 0, oy = -this.viewShift;
    if (this.shake > 0.3) { const sp = this.shake * Math.min(2.5, 2 / this.cssScale); ox += Math.round((Math.random() - 0.5) * 2 * sp); oy += Math.round((Math.random() - 0.5) * 2 * sp); }
    this.shake *= Math.exp(-dt * 9);
    cam.position.addScaledVector(right, ox / z).addScaledVector(up, oy / z);
    // kamerayı piksel ızgarasına oturt: kaydırırken titreme olmaz
    const r = cam.position.dot(right), u = cam.position.dot(up);
    cam.position.addScaledVector(right, Math.round(r * z) / z - r).addScaledVector(up, Math.round(u * z) / z - u);
    cam.updateMatrixWorld();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    this.compU.uInvVP.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
  }

  // tuval üzerindeki CSS pikselinden zemin noktasına
  pick(cssX, cssY) {
    const v = new THREE.Vector3((cssX / (this.W * this.cssScale)) * 2 - 1, -(cssY / (this.H * this.cssScale)) * 2 + 1, -1).unproject(this.camera);
    const d = this.camera.getWorldDirection(new THREE.Vector3());
    const t = -v.y / d.y;
    return { x: v.x + d.x * t, z: v.z + d.z * t };
  }
  // dünya noktasından tuval üzerindeki CSS pikseline
  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.W * this.cssScale, y: (1 - (v.y * 0.5 + 0.5)) * this.H * this.cssScale };
  }

  // ---------------------------------------------------------------- efektler
  light(x, y, z, r, cr, cg, cb, life) { if (this.dyn.length < 40) this.dyn.push({ x, y, z, r, cr, cg, cb, life, max: life }); }
  ring(x, z, r0, r1, life, cr, cg, cb) { this.rings.push({ x, z, r0, r1, life, max: life, cr, cg, cb }); }
  addShake(a) { this.shake = Math.min(7, Math.max(this.shake, a)); }

  fxExplosion(x, y, z, r, big, air) {
    const P = this.particles, n = Math.min(30, Math.round((6 + r * 0.7) * (big ? 1.4 : 1)));
    for (let i = 0; i < n; i++) {
      const a = rnd(6.283), sp = rnd(r * 2.4), ca = Math.cos(a), sa = Math.sin(a);
      P.spawn('fire', x + ca * rnd(r * 0.3), y + 2 + rnd(3), z + sa * rnd(r * 0.3), ca * sp, rnd(6, 10 + r * 1.6), sa * sp, rnd(0.26, 0.6), r * 0.16 + rnd(1.2, 2.6), 0.6);
    }
    for (let i = 0; i < n * 0.6; i++) {
      const a = rnd(6.283), sp = rnd(r * 0.9);
      P.spawn('smoke', x + Math.cos(a) * rnd(r * 0.4), y + 3 + rnd(4), z + Math.sin(a) * rnd(r * 0.4), Math.cos(a) * sp, rnd(8, 20), Math.sin(a) * sp, rnd(0.9, 1.9), 1.6, r * 0.2 + rnd(2.5, 4));
    }
    for (let i = 0; i < n * 0.5; i++) { const a = rnd(6.283), sp = rnd(40, 110); P.spawn('spark', x, y + 3, z, Math.cos(a) * sp, rnd(30, 95), Math.sin(a) * sp, rnd(0.3, 0.6), 0.8, 0.5); }
    for (let i = 0; i < n * 0.35; i++) { const a = rnd(6.283), sp = rnd(20, 70); P.spawn('debris', x, y + 3, z, Math.cos(a) * sp, rnd(50, 125), Math.sin(a) * sp, rnd(0.6, 1.0), 1, 1); }
    P.spawn('flash', x, y + 4, z, 0, 0, 0, 0.07, r * 0.55 + 2.5, r * 0.3);
    if (!air) {
      for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rnd(0.5), sp = r * 2.2 + 14; P.spawn('dust', x + Math.cos(a) * r * 0.4, 1.5, z + Math.sin(a) * r * 0.4, Math.cos(a) * sp, rnd(2, 6), Math.sin(a) * sp, rnd(0.4, 0.7), 2, 4.5); }
      this.ring(x, z, r * 0.3, r * 1.25 + 4, 0.3, 1, 0.9, 0.62);
      this.ground.scorch(x, z, Math.max(5, r * 0.62), big ? 0.75 : 0.5);
    }
    this.light(x, y + 12, z, r * 4 + 34, 1.0, 0.62, 0.28, big ? 0.55 : 0.38);
    this.addShake(big ? 5 : r * 0.07);
  }

  // Simülasyon olaylarını görsel efektlere çevirir.
  handle(ev) {
    const P = this.particles;
    switch (ev.t) {
      case 'railhit':
        P.spawn('flash', ev.x, ev.y, ev.z, 0, 0, 0, 0.08, 4.5, 2);
        for (let i = 0; i < 6; i++) P.spawn('spark', ev.x, ev.y, ev.z, rnd(-40, 40), rnd(10, 50), rnd(-40, 40), rnd(0.15, 0.3), 0.8, 0.4);
        this.light(ev.x, ev.y + 4, ev.z, 36, 0.5, 0.8, 1.0, 0.1);
        break;
      case 'shot': {
        const ca = Math.cos(ev.angle), sa = Math.sin(ev.angle);
        if (ev.kind === 'mg') {
          this.tracers.add(ev.x, ev.y, ev.z, ev.tx + rnd(-2, 2), ev.ty + rnd(-1, 2), ev.tz + rnd(-2, 2));
          P.spawn('flash', ev.x + ca, ev.y, ev.z + sa, 0, 0, 0, 0.05, 2.6, 1.4);
          if (Math.random() < 0.35) P.spawn('casing', ev.x - ca * 5, ev.y, ev.z - sa * 5, -sa * rnd(14, 26), rnd(22, 40), ca * rnd(14, 26), 0.5, 0.6, 0.6);
          if (Math.random() < 0.5) P.spawn('spark', ev.tx, ev.ty, ev.tz, rnd(-30, 30), rnd(10, 40), rnd(-30, 30), 0.18, 0.7, 0.4);
          this.light(ev.x, ev.y + 6, ev.z, 30, 1.0, 0.8, 0.4, 0.06);
        } else if (ev.kind === 'gatling') {
          // döner top: sık, uzun izli mermi; sürekli namlu alevi ve kovan yağmuru
          this.tracers.add(ev.x, ev.y, ev.z, ev.tx + rnd(-3, 3), ev.ty + rnd(-1, 3), ev.tz + rnd(-3, 3), 0.06, 1, 0.86, 0.45);
          P.spawn('flash', ev.x + ca * 1.5, ev.y, ev.z + sa * 1.5, 0, 0, 0, 0.045, 3.4, 1.8);
          if (Math.random() < 0.6) P.spawn('casing', ev.x - ca * 9, ev.y, ev.z - sa * 9, -sa * rnd(16, 30), rnd(24, 44), ca * rnd(16, 30), 0.5, 0.6, 0.6);
          if (Math.random() < 0.25) P.spawn('smoke', ev.x + ca * 2, ev.y + 1, ev.z + sa * 2, ca * rnd(6, 16), rnd(6, 14), sa * rnd(6, 16), rnd(0.4, 0.7), 1, 2.6);
          if (Math.random() < 0.6) P.spawn('spark', ev.tx, ev.ty, ev.tz, rnd(-34, 34), rnd(10, 44), rnd(-34, 34), 0.18, 0.7, 0.4);
          this.light(ev.x, ev.y + 6, ev.z, 34, 1.0, 0.8, 0.4, 0.05);
        } else if (ev.kind === 'howitzer') {
          // obüs: dev namlu alevi, yanlara savrulan duman, çevrede kalkan toz halkası
          P.spawn('flash', ev.x + ca * 3, ev.y, ev.z + sa * 3, 0, 0, 0, 0.1, 9, 4);
          for (let i = 0; i < 10; i++) P.spawn('smoke', ev.x + ca * 3, ev.y, ev.z + sa * 3, ca * rnd(20, 70) + rnd(-16, 16), rnd(4, 16), sa * rnd(20, 70) + rnd(-16, 16), rnd(0.7, 1.3), 2, 5);
          for (let i = 0; i < 12; i++) { const a = rnd(6.283); P.spawn('dust', ev.x - ca * 14 + Math.cos(a) * 6, 1.5, ev.z - sa * 14 + Math.sin(a) * 6, Math.cos(a) * 30, 3, Math.sin(a) * 30, 0.6, 2, 4.4); }
          this.light(ev.x, ev.y + 10, ev.z, 90, 1.0, 0.75, 0.4, 0.16); this.addShake(2.6);
        } else if (ev.kind === 'drone') {
          P.spawn('flash', ev.x, ev.y, ev.z, 0, 0, 0, 0.06, 3.2, 1.6);
          for (let i = 0; i < 8; i++) P.spawn('smoke', ev.x - ca * 6, ev.y - 2, ev.z - sa * 6, -ca * rnd(14, 40) + rnd(-8, 8), rnd(2, 12), -sa * rnd(14, 40) + rnd(-8, 8), rnd(0.6, 1.1), 1.4, 3.6);
          this.light(ev.x, ev.y + 6, ev.z, 40, 1.0, 0.75, 0.45, 0.1);
        } else if (ev.kind === 'cannon') {
          P.spawn('flash', ev.x + ca * 2, ev.y, ev.z + sa * 2, 0, 0, 0, 0.07, 5.5, 2.5);
          for (let i = 0; i < 5; i++) P.spawn('smoke', ev.x + ca * 2, ev.y, ev.z + sa * 2, ca * rnd(14, 44) + rnd(-8, 8), rnd(4, 12), sa * rnd(14, 44) + rnd(-8, 8), rnd(0.5, 0.9), 1.5, 3.4);
          for (let i = 0; i < 5; i++) { const a = rnd(6.283); P.spawn('dust', ev.x - ca * 10, 1.5, ev.z - sa * 10, Math.cos(a) * 20, 3, Math.sin(a) * 20, 0.4, 1.6, 3.2); }
          this.light(ev.x, ev.y + 8, ev.z, 54, 1.0, 0.75, 0.4, 0.1); this.addShake(1.3);
        } else if (ev.kind === 'rail') {
          // ray topu: mavi-beyaz ışın, namluda ark, hat boyunca kıvılcım
          const n = this.lineW;
          this.tracers.beam(ev.x, ev.y, ev.z, ev.tx, ev.ty, ev.tz, 0.22, 0.75, 0.95, 1, n);
          this.tracers.beam(ev.x, ev.y + 0.8, ev.z, ev.tx, ev.ty + 0.8, ev.tz, 0.12, 1, 1, 1, n);
          P.spawn('flash', ev.x + ca * 2, ev.y, ev.z + sa * 2, 0, 0, 0, 0.09, 6, 2.5);
          for (let i = 0; i < 10; i++) { const u = Math.random(); P.spawn('spark', ev.x + (ev.tx - ev.x) * u, ev.y + (ev.ty - ev.y) * u, ev.z + (ev.tz - ev.z) * u, rnd(-14, 14), rnd(4, 22), rnd(-14, 14), rnd(0.15, 0.35), 0.7, 0.4); }
          this.light(ev.x, ev.y + 8, ev.z, 70, 0.5, 0.8, 1.0, 0.14); this.addShake(1.6);
        } else if (ev.kind === 'missile') {
          P.spawn('flash', ev.x, ev.y, ev.z, 0, 0, 0, 0.06, 4, 2);
          for (let i = 0; i < 7; i++) P.spawn('trail', ev.x - ca * 6, ev.y - 1, ev.z - sa * 6, -ca * rnd(20, 60) + rnd(-10, 10), rnd(-2, 12), -sa * rnd(20, 60) + rnd(-10, 10), rnd(0.5, 1.0), 1.6, 3.6);
          this.light(ev.x, ev.y + 6, ev.z, 46, 1.0, 0.7, 0.4, 0.12);
        } else {
          P.spawn('flash', ev.x, ev.y + 2, ev.z, 0, 0, 0, 0.06, 4, 2);
          for (let i = 0; i < 6; i++) P.spawn('smoke', ev.x, ev.y + 2, ev.z, rnd(-9, 9), rnd(18, 46), rnd(-9, 9), rnd(0.6, 1.1), 1.4, 3.4);
          this.light(ev.x, ev.y + 8, ev.z, 46, 1.0, 0.75, 0.4, 0.1); this.addShake(0.9);
        }
        break;
      }
      case 'eshot': {                                   // düşman ateşi: kırmızı izli mermi, top, roket
        const ca = Math.cos(ev.angle), sa = Math.sin(ev.angle);
        if (ev.kind === 'mg') {
          this.tracers.add(ev.x, ev.y, ev.z, ev.tx + rnd(-3, 3), ev.ty + rnd(-2, 4), ev.tz + rnd(-3, 3), 0.07, 1, 0.42, 0.3);
          P.spawn('flash', ev.x + ca, ev.y, ev.z + sa, 0, 0, 0, 0.05, 2.2, 1.2);
          if (Math.random() < 0.7) P.spawn('spark', ev.tx + rnd(-4, 4), ev.ty + rnd(-2, 3), ev.tz + rnd(-4, 4), rnd(-30, 30), rnd(10, 40), rnd(-30, 30), 0.2, 0.7, 0.4);
          this.light(ev.x, ev.y + 5, ev.z, 24, 1.0, 0.5, 0.3, 0.06);
        } else if (ev.kind === 'shell') {
          P.spawn('flash', ev.x + ca * 2, ev.y, ev.z + sa * 2, 0, 0, 0, 0.07, 5, 2.4);
          for (let i = 0; i < 4; i++) P.spawn('smoke', ev.x + ca * 2, ev.y, ev.z + sa * 2, ca * rnd(12, 36) + rnd(-7, 7), rnd(4, 10), sa * rnd(12, 36) + rnd(-7, 7), rnd(0.45, 0.8), 1.4, 3.2);
          this.light(ev.x, ev.y + 8, ev.z, 48, 1.0, 0.62, 0.36, 0.1); this.addShake(0.8);
        } else {
          P.spawn('flash', ev.x, ev.y, ev.z, 0, 0, 0, 0.06, 3.4, 1.8);
          for (let i = 0; i < 5; i++) P.spawn('trail', ev.x - ca * 4, ev.y, ev.z - sa * 4, -ca * rnd(16, 46) + rnd(-8, 8), rnd(-2, 10), -sa * rnd(16, 46) + rnd(-8, 8), rnd(0.4, 0.8), 1.4, 3.2);
          this.light(ev.x, ev.y + 6, ev.z, 38, 1.0, 0.6, 0.35, 0.1);
        }
        break;
      }
      case 'beam': {                                    // lazerin değdiği yer
        P.spawn('spark', ev.x + rnd(-2, 2), ev.y + rnd(3), ev.z + rnd(-2, 2), rnd(-45, 45), rnd(15, 70), rnd(-45, 45), rnd(0.15, 0.32), 0.8, 0.4);
        if (ev.heat > 0.55 && Math.random() < 0.5) P.spawn('smoke', ev.x, ev.y + 3, ev.z, rnd(-4, 4), rnd(10, 18), rnd(-4, 4), 0.55, 1, 2.6);
        P.spawn('glow', ev.x, ev.y + 1, ev.z, 0, 0, 0, 0.1, 1.6 + ev.heat * 1.8, 0.8);
        this.light(ev.x, ev.y + 6, ev.z, 26 + ev.heat * 18, 1.0, 0.3, 0.26, 0.14);
        break;
      }
      case 'flame': {                                   // alev hüzmesi: namludan ileri püsküren, büyüyen damlalar
        const ca = Math.cos(ev.angle), sa = Math.sin(ev.angle);
        for (let i = 0; i < 5; i++) {
          const a = ev.angle + rnd(-0.28, 0.28), life = rnd(0.3, 0.46), sp = (ev.range / life) * rnd(1.25, 1.7);
          P.spawn('flame', ev.x + ca * rnd(2), ev.y + rnd(-1, 1), ev.z + sa * rnd(2), Math.cos(a) * sp, rnd(-6, 6), Math.sin(a) * sp, life, 1.1, rnd(3.6, 5.4));
        }
        if (Math.random() < 0.6) P.spawn('smoke', ev.x + ca * ev.range * rnd(0.6, 1), 6, ev.z + sa * ev.range * rnd(0.6, 1), rnd(-5, 5), rnd(12, 22), rnd(-5, 5), rnd(0.7, 1.2), 1.6, 4);
        if (Math.random() < 0.3) this.ground.scorch(ev.x + ca * ev.range * rnd(0.3, 0.95), ev.z + sa * ev.range * rnd(0.3, 0.95), rnd(3, 5), 0.32);
        this.light(ev.x + ca * ev.range * 0.5, 12, ev.z + sa * ev.range * 0.5, ev.range * 1.15, 1.0, 0.55, 0.2, 0.24);
        break;
      }
      case 'emp': {                                     // darbe: genişleyen mavi halka ve kıvılcımlar
        this.ring(ev.x, ev.z, 6, ev.r, 0.42, 0.5, 0.86, 1); this.ring(ev.x, ev.z, 2, ev.r * 0.7, 0.5, 0.75, 0.95, 1);
        for (let i = 0; i < 14; i++) { const a = rnd(6.283), sp = rnd(60, 150); P.spawn('arc', ev.x, 22, ev.z, Math.cos(a) * sp, rnd(-10, 30), Math.sin(a) * sp, rnd(0.2, 0.4), 1, 0.5); }
        P.spawn('glow', ev.x, 24, ev.z, 0, 0, 0, 0.12, 4.5, 1.5);
        this.light(ev.x, 26, ev.z, ev.r * 1.5, 0.4, 0.72, 1.0, 0.4);
        break;
      }
      case 'tdeath': {                                  // mevzi yıkıldı
        this.fxExplosion(ev.x, 6, ev.z, 17, true, false);
        for (let i = 0; i < 12; i++) { const a = rnd(6.283), sp = rnd(25, 85); P.spawn('debris', ev.x, 8, ev.z, Math.cos(a) * sp, rnd(60, 150), Math.sin(a) * sp, rnd(0.7, 1.1), 1.3, 1.1); }
        this.ring(ev.x, ev.z, 6, 34, 0.5, 1, 0.3, 0.2);
        this.rubble.push({ x: ev.x, z: ev.z, t: 0, h: rnd(6.283), id: idOf(Math.floor(rnd(250))) });
        if (this.rubble.length > 40) this.rubble.shift();
        break;
      }
      case 'repair': {
        this.ring(ev.x, ev.z, 4, 20, 0.35, 0.5, 0.9, 1);
        for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; P.spawn('arc', ev.x + Math.cos(a) * 8, 3, ev.z + Math.sin(a) * 8, Math.cos(a) * 6, rnd(45, 80), Math.sin(a) * 6, rnd(0.3, 0.5), 0.9, 0.4); }
        this.light(ev.x, 14, ev.z, 44, 0.5, 0.8, 1.0, 0.3);
        break;
      }
      case 'explode':
        if (ev.hostile) {                               // düşman mermisinin isabeti: küçük, yeri fazla kirletmez
          const r = ev.r;
          for (let i = 0; i < 7; i++) { const a = rnd(6.283), sp = rnd(r * 2); P.spawn('fire', ev.x, ev.y + rnd(3), ev.z, Math.cos(a) * sp, rnd(6, 16), Math.sin(a) * sp, rnd(0.2, 0.42), r * 0.2 + rnd(1, 2), 0.6); }
          for (let i = 0; i < 4; i++) P.spawn('smoke', ev.x + rnd(-3, 3), ev.y + 3, ev.z + rnd(-3, 3), rnd(-6, 6), rnd(10, 20), rnd(-6, 6), rnd(0.6, 1.1), 1.4, 3.4);
          for (let i = 0; i < 5; i++) { const a = rnd(6.283), sp = rnd(30, 80); P.spawn('spark', ev.x, ev.y + 2, ev.z, Math.cos(a) * sp, rnd(30, 80), Math.sin(a) * sp, rnd(0.25, 0.45), 0.8, 0.5); }
          P.spawn('flash', ev.x, ev.y + 3, ev.z, 0, 0, 0, 0.06, r * 0.5 + 2, r * 0.25);
          this.light(ev.x, ev.y + 10, ev.z, r * 3 + 28, 1.0, 0.55, 0.26, 0.3); this.addShake(r * 0.12);
        } else this.fxExplosion(ev.x, ev.y, ev.z, Math.max(6, ev.r), ev.big, ev.air);
        break;
      case 'death': {
        if (ev.type === 'infantry') {
          for (let i = 0; i < 4; i++) { const a = rnd(6.283); P.spawn('dust', ev.x, 2, ev.z, Math.cos(a) * 16, rnd(4, 12), Math.sin(a) * 16, 0.45, 1.2, 2.6); }
          for (let i = 0; i < 3; i++) { const a = rnd(6.283); P.spawn('debris', ev.x, 4, ev.z, Math.cos(a) * rnd(10, 30), rnd(30, 60), Math.sin(a) * rnd(10, 30), 0.5, 0.7, 0.7); }
        } else {
          const def = ENEMIES[ev.type];
          this.fxExplosion(ev.x, ev.y + 4, ev.z, def.r * (def.boss ? 2.2 : 1.25), !!def.boss, ev.air);
          this.wrecks.push({ wid: ev.wid || 0, type: ev.type, x: ev.x, y: ev.y, z: ev.z, tx: ev.wid ? ev.wx : ev.x, tz: ev.wid ? ev.wz : ev.z, skid: rnd(0.35, 0.8) * (Math.random() < 0.5 ? -1 : 1), heading: ev.heading, t: 0, vy: 0, spin: ev.air ? rnd(-5, 5) : 0, id: idOf(Math.floor(rnd(250))) });
          if (this.wrecks.length > 28) this.wrecks.shift();
        }
        break;
      }
      case 'crush': {                                   // ağır araç enkazın üstünden geçti: enkaz ezilir
        const k = this.wrecks.find((q) => q.wid === ev.id);
        if (k && !k.flat) { k.flat = true; k.t = Math.max(k.t, 5.5); }
        for (let i = 0; i < 8; i++) { const a = rnd(6.283), sp = rnd(14, 34); P.spawn('dust', ev.x + rnd(-4, 4), 1.5, ev.z + rnd(-4, 4), Math.cos(a) * sp, rnd(3, 9), Math.sin(a) * sp, rnd(0.5, 0.9), 2, 5); }
        for (let i = 0; i < 6; i++) { const a = rnd(6.283), sp = rnd(15, 50); P.spawn('debris', ev.x, 4, ev.z, Math.cos(a) * sp, rnd(30, 70), Math.sin(a) * sp, rnd(0.4, 0.8), 0.9, 0.9); }
        for (let i = 0; i < 5; i++) { const a = rnd(6.283), sp = rnd(30, 70); P.spawn('spark', ev.x, 4, ev.z, Math.cos(a) * sp, rnd(20, 50), Math.sin(a) * sp, rnd(0.2, 0.4), 0.7, 0.4); }
        this.addShake(1.2);
        break;
      }
      case 'lost': {                                    // karargâh düştü: zincirleme patlamalarla çöker
        this.hqDead = 0; this.hqBlast = 0; this.hqFlash = 0.5;
        this.fxExplosion(HQ.x, 16, HQ.z, 26, true, false);
        this.ring(HQ.x, HQ.z, 10, 120, 0.7, 1, 0.85, 0.5);
        this.addShake(7);
        break;
      }
      case 'leak': {
        this.hqFlash = 0.3; this.addShake(3);
        this.ring(HQ.x, HQ.z, 20, 54, 0.45, 1, 0.3, 0.22);
        for (let i = 0; i < 8; i++) P.spawn('smoke', HQ.x + rnd(-18, 18), 16, HQ.z + rnd(-18, 18), rnd(-6, 6), rnd(10, 24), rnd(-6, 6), rnd(0.8, 1.6), 2, 5);
        this.light(HQ.x, 30, HQ.z, 110, 1.0, 0.25, 0.15, 0.4);
        break;
      }
      case 'build': {
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; P.spawn('dust', ev.x + Math.cos(a) * 8, 1.5, ev.z + Math.sin(a) * 8, Math.cos(a) * 24, rnd(3, 9), Math.sin(a) * 24, rnd(0.35, 0.6), 1.6, 3.6); }
        this.ring(ev.x, ev.z, 6, 17, 0.25, 0.8, 0.95, 0.5);
        break;
      }
      case 'upgrade': {
        this.ring(ev.x, ev.z, 5, 22, 0.35, 1, 0.85, 0.3);
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; P.spawn('spark', ev.x + Math.cos(a) * 9, 4, ev.z + Math.sin(a) * 9, Math.cos(a) * 10, rnd(50, 90), Math.sin(a) * 10, rnd(0.35, 0.6), 0.9, 0.5); }
        this.light(ev.x, 14, ev.z, 50, 1.0, 0.85, 0.4, 0.3);
        break;
      }
      case 'sell': {
        for (let i = 0; i < 12; i++) { const a = rnd(6.283); P.spawn('dust', ev.x + rnd(-6, 6), 2, ev.z + rnd(-6, 6), Math.cos(a) * 18, rnd(6, 16), Math.sin(a) * 18, rnd(0.4, 0.8), 2, 4.5); }
        break;
      }
      case 'strike': this.jets.push({ x: ev.x, z: ev.z, t: 0, opt: ev.opt || 0 }); break;
      case 'strafe':                                   // alçak uçuş: yukarıdan inen mermi izi, yerde toz ve kıvılcım
        this.tracers.add(ev.x - 26, 58, ev.z, ev.x + rnd(-2, 2), 0, ev.z + rnd(-2, 2), 0.07, 1, 0.85, 0.45);
        P.spawn('flash', ev.x, 2, ev.z, 0, 0, 0, 0.06, 4, 2);
        for (let i = 0; i < 4; i++) { const a = rnd(6.283); P.spawn('dust', ev.x, 1.5, ev.z, Math.cos(a) * 22, rnd(6, 16), Math.sin(a) * 22, 0.5, 1.6, 3.6); }
        for (let i = 0; i < 4; i++) P.spawn('spark', ev.x, 2, ev.z, rnd(-40, 40), rnd(20, 60), rnd(-40, 40), rnd(0.2, 0.4), 0.8, 0.4);
        this.light(ev.x, 8, ev.z, 40, 1.0, 0.8, 0.4, 0.08); this.addShake(0.5);
        break;
      case 'supply':                                   // ikmal indi: çevreye yayılan toz halkası
        for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; P.spawn('dust', ev.x + Math.cos(a) * 6, 1.5, ev.z + Math.sin(a) * 6, Math.cos(a) * 60, 4, Math.sin(a) * 60, 0.9, 1.6, 4); }
        P.spawn('flash', ev.x, 3, ev.z, 0, 0, 0, 0.12, 7, 3);
        this.light(ev.x, 14, ev.z, 80, 0.5, 1.0, 0.6, 0.35);
        break;
    }
  }

  // ---------------------------------------------------------------- kare
  update(dt, fxDt) {
    const sim = this.sim, b = this.b, P = this.particles;
    this.time += dt;
    this.mats.uTime.value = this.time; this.groundU.uTime.value = this.time;
    this.env += Math.sign(this.envT - this.env) * Math.min(Math.abs(this.envT - this.env), dt * 0.3);
    const env = envAt(this.env, this._env);
    this.mats.uShadow.value.set(env.sh[0], env.sh[1]); this.mats.uShadowA.value = env.sa;
    this.mats.uSunK.value = Math.min(1, 0.3 + (env.sa / 0.34) * 0.7);
    this.gl.setClearColor(new THREE.Color(env.bg[0], env.bg[1], env.bg[2]), 0);
    this._updateCamera(dt);
    this._syncGrid();
    for (const k in b) b[k].clear();
    this.marks.clear(); this.overlay.clear(); this.bars.clear();
    const z = this.cam.zoom, thin = Math.max(1.7, 2.2 / this.cssScale) / z;
    this.tracers.w = this.lineW; this.tracers.off.set(0, 1.556 / z, 0);

    // karargâh
    if (this.hqFlash > 0) this.hqFlash -= fxDt;
    let hqSink = 0, hqShade = 1;
    if (this.hqDead >= 0) {
      const t0 = this.hqDead, t1 = (this.hqDead += Math.min(dt, 0.1)),      // gerçek süre: oyun hızı ne olursa olsun aynı tempoda çöker
      hx = (HQ.c1 - HQ.c0 + 1) * T * 0.42, hz = (HQ.r1 - HQ.r0 + 1) * T * 0.42;
      // zincirleme patlamalar: binanın üstünde art arda, sonuncusu en büyüğü
      const BLASTS = [0.22, 0.42, 0.6, 0.85, 1.05, 1.3, 1.65];
      while (this.hqBlast < BLASTS.length && t1 >= BLASTS[this.hqBlast]) {
        const last = this.hqBlast === BLASTS.length - 1, k = this.hqBlast++;
        const x = HQ.x + (last ? 0 : rnd(-hx, hx)), z = HQ.z + (last ? 0 : rnd(-hz, hz));
        this.fxExplosion(x, last ? 10 : rnd(6, 24), z, last ? 34 : rnd(13, 20), last || k % 2 === 0, false);
        for (let i = 0; i < (last ? 26 : 8); i++) { const a = rnd(6.283), sp = rnd(30, last ? 150 : 100); P.spawn('debris', x, 10, z, Math.cos(a) * sp, rnd(70, last ? 220 : 160), Math.sin(a) * sp, rnd(0.8, 1.5), 1.5, 1.2); }
        if (last) { this.ring(HQ.x, HQ.z, 14, 170, 0.9, 1, 0.8, 0.45); this.light(HQ.x, 40, HQ.z, 320, 1.0, 0.7, 0.35, 0.9); this.addShake(7); this.hqFlash = 0.25; }
        this.hqEvent = last ? 2 : 1;
      }
      // çöküş: bina kararır ve yere gömülür; yıkıntı uzun süre yanar ve tüter
      const u = Math.max(0, Math.min(1, (t1 - 0.5) / 1.5));
      hqSink = u * u * (3 - 2 * u) * 0.72; hqShade = 1 - 0.62 * Math.min(1, t1 / 1.2);
      this._hqSmokeT = (this._hqSmokeT || 0) - fxDt;
      if (this._hqSmokeT <= 0) {
        this._hqSmokeT = 0.09;
        for (let i = 0; i < 3; i++) P.spawn('smoke', HQ.x + rnd(-hx, hx), rnd(6, 16), HQ.z + rnd(-hz, hz), rnd(-4, 8), rnd(14, 30), rnd(-4, 4), rnd(1.4, 2.6), 2.4, 7);
        if (Math.random() < 0.9) P.spawn('fire', HQ.x + rnd(-hx, hx), rnd(3, 12), HQ.z + rnd(-hz, hz), 0, rnd(10, 22), 0, rnd(0.4, 0.7), 2.8, 0.8);
        if (t1 < 2.2 && Math.random() < 0.6) { const a = rnd(6.283), sp = rnd(30, 90); P.spawn('spark', HQ.x + rnd(-hx, hx), 12, HQ.z + rnd(-hz, hz), Math.cos(a) * sp, rnd(40, 110), Math.sin(a) * sp, rnd(0.3, 0.6), 0.8, 0.5); }
      }
      if (t0 < 0.5 && t1 >= 0.5) for (let i = 0; i < 5; i++) this.rubble.push({ x: HQ.x + rnd(-hx, hx) * 0.9, z: HQ.z + rnd(-hz, hz) * 0.9, t: -40, h: rnd(6.283), id: idOf(Math.floor(rnd(250))), hq: true });
      this.light(HQ.x, 26, HQ.z, 130, 1.0, 0.5, 0.2, 0.12);       // yangının titrek ışığı
    }
    const hqH = this.hqB.model.h * LAYER_H;
    this.hqB.clear(); this.hqB.add(HQ.x, -hqSink * hqH, HQ.z, 0, this.hqFlash > 0 ? 0.55 : 0, hqShade, idOf(240)); this.hqB.commit();
    this.radarB.clear(); if (this.hqDead < 0.22) this.radarB.add(HQ.x - 4, this.hqB.model.mount * LAYER_H, HQ.z - 4, this.time * 1.3, 0, 1, idOf(241)); this.radarB.commit();
    // yeni hat açıldıysa yolu boyanır, barikatı kalkar
    if (sim.lanes !== this._lanes) {
      for (let li = Math.max(1, this._lanes); li < sim.lanes; li++) {
        this.ground.openLane(li); this._groundUp = -99;
        for (const q of this.barricade) if (q.lane === li) { for (let i = 0; i < 5; i++) this.particles.spawn('smoke', q.x + rnd(-3, 3), 3 + rnd(4), q.z + rnd(-3, 3), rnd(-6, 6), rnd(8, 18), rnd(-6, 6), rnd(0.8, 1.5), 2, 5); }
      }
      this._lanes = sim.lanes;
      this._laneFlags(sim.lanes);
    }
    if (this.barB) {
      for (const k in this.barB) this.barB[k].clear();
      for (const q of this.barricade) if (sim.lanes <= q.lane) this.barB[q.name].add(q.x, 0, q.z, q.h, 0, 1, idOf(232 + this.barricade.indexOf(q) % 6));
      for (const k in this.barB) this.barB[k].commit();
    }

    // enkazlar ve duman için ortak tempo
    this._smokeT -= fxDt;
    const puff = this._smokeT <= 0;
    if (puff) this._smokeT = 0.16;

    // kuleler
    // karargâhın çatı makinelileri
    for (const t of sim.hqGuns) {
      if (this.hqDead >= 0.3) break;          // çatı silahları binayla birlikte gider
      const rc = t.recoil * 0.8;
      b.mg_turret1.add(t.x - Math.cos(t.angle) * rc, HQ_GUNS.y, t.z - Math.sin(t.angle) * rc, t.angle, Math.max(this.hqFlash > 0 ? 0.55 : 0, t.flashT > 0 ? 0.45 : 0), 1, idOf(242 + (t.id & 1)), 1.05);
    }
    for (const t of sim.towers) {
      // elit seviyeler üçüncü seviyenin modelini kullanır: biraz büyür ve tabanında altın halkalar taşır
      const ml = Math.min(2, t.level), el = t.level - ml;
      const pop = TOWER_SCALE * (1 + el * 0.035) * (t.popT > 0 ? 1 + Math.sin((t.popT / 0.25) * Math.PI) * 0.14 : 1);
      const base = b[`${t.type}_base${ml}`], tur = b[`${t.type}_turret${ml}`];
      for (let i = 0; i < el; i++) this.marks.add(t.x, 0.5, t.z, 12.5 + i * 1.7, 1, 0.8, 0.3, 0.9, 0, 0.7, 0, 0);
      const sel = t === this.selected ? 0.16 + Math.sin(this.time * 6) * 0.06 : 0;
      const hpf = t.hp / t.maxHp, shade = 0.62 + 0.38 * Math.min(1, hpf * 1.5), hit = t.hurt > 0 ? 0.6 : 0;
      base.add(t.x, 0, t.z, 0, Math.max(sel, hit), shade, idOf(t.id), pop);
      const rc = t.recoil * (t.type === 'cannon' ? 2.4 : t.type === 'rail' ? 3 : t.type === 'howitzer' ? 4.5 : t.type === 'mg' ? 0.8 : t.type === 'gatling' ? 0.5 : t.type === 'drone' ? 0 : 1.2);
      const my = base.model.mount * LAYER_H * pop;
      tur.add(t.x - Math.cos(t.angle) * rc, my, t.z - Math.sin(t.angle) * rc, t.angle, Math.max(sel, hit, t.flashT > 0 ? 0.45 : 0), shade, idOf(t.id + 125), pop);
      // lazer ışını: hedefte kaldıkça kırmızıdan beyaza ısınır
      if (t.type === 'laser' && t.firing && t.lock) {
        const e = t.lock, ca = Math.cos(t.angle), sa = Math.sin(t.angle), h = t.heat;
        const x0 = t.x + ca * (MUZZLE_LEN.laser + t.level * 2), y0 = my + 3, z0 = t.z + sa * (MUZZLE_LEN.laser + t.level * 2);
        const x1 = e.x, y1 = e.air ? e.y + 4 : 5, z1 = e.z, life = Math.max(dt, fxDt) * 1.5 + 0.02;
        // parlak çekirdek ve çevresinde bir piksellik soluk hale
        const n = this.lineW, up = 1.556 / z, rx = this.right.x / z, rz = this.right.z / z, T_ = this.tracers;
        T_.beam(x0, y0, z0, x1, y1, z1, life, 1, 0.34 + h * 0.6, 0.28 + h * 0.6);
        T_.beam(x0, y0 - up, z0, x1, y1 - up, z1, life, 1, 0.16 + h * 0.3, 0.14 + h * 0.2, 1);
        T_.beam(x0, y0 + up * n, z0, x1, y1 + up * n, z1, life, 1, 0.16 + h * 0.3, 0.14 + h * 0.2, 1);
        for (const sgn of [-1, 1]) for (let j = 0; j < n; j++) T_.beam(x0 + rx * sgn, y0 + up * j, z0 + rz * sgn, x1 + rx * sgn, y1 + up * j, z1 + rz * sgn, life, 1, 0.16 + h * 0.3, 0.14 + h * 0.2, 1);
      }
      // hasar durumu: can çubuğu, duman ve alev
      if (hpf < 0.995) this.bars.add(t.x, base.model.h * LAYER_H + 15, t.z, 15, Math.max(0, hpf), 2);
      if (puff && fxDt > 0 && hpf < 0.6 && Math.random() < (0.75 - hpf)) {
        P.spawn('smoke', t.x + rnd(-5, 5), my + rnd(2, 6), t.z + rnd(-5, 5), rnd(-3, 5), rnd(10, 20), rnd(-3, 3), rnd(0.9, 1.6), 1.4, 3.8);
        if (hpf < 0.3 && Math.random() < 0.6) P.spawn('fire', t.x + rnd(-5, 5), my + rnd(0, 3), t.z + rnd(-5, 5), 0, rnd(8, 15), 0, 0.4, 2.2, 0.6);
      }
      // EMP kulesinin tepesindeki kıvılcım
      if (t.type === 'emp' && puff && fxDt > 0 && Math.random() < 0.5) P.spawn('arc', t.x + rnd(-5, 5), my + 4, t.z + rnd(-5, 5), rnd(-14, 14), rnd(4, 22), rnd(-14, 14), 0.22, 0.8, 0.4);
    }
    // yıkılan mevzilerin molozu: bir süre tüter, sonra toprağa karışır
    let w = 0;
    for (const k of this.rubble) {
      k.t += fxDt;
      const sink = k.t > 16 ? (k.t - 16) / 3 : 0;
      if (sink >= 1 || (!k.hq && sim.cell(Math.floor(k.x / T), Math.floor(k.z / T)) === CELL_TOWER)) continue;
      b.rubble.add(k.x, -sink * 8, k.z, k.h, 0, 0.75, k.id);
      if (puff && k.t < 9 && Math.random() < 0.5) P.spawn('smoke', k.x + rnd(-5, 5), 5, k.z + rnd(-5, 5), rnd(-3, 5), rnd(10, 20), rnd(-3, 3), rnd(1.0, 1.8), 1.6, 4.2);
      this.rubble[w++] = k;
    }
    this.rubble.length = w;
    // seçili kulenin menzili
    if (this.selected) {
      const t = this.selected, st = t.def.levels[t.level];
      this.marks.add(t.x, 0.6, t.z, st.range, 0.95, 1, 0.75, 1, 1, 0, 0.05, 0);
      this.overlay.add(t.x, 1, t.z, st.range, 0.95, 1, 0.75, 1, 0, thin, 0, 0);
      if (st.minRange) this.overlay.add(t.x, 1, t.z, st.minRange, 1, 0.5, 0.4, 1, 0, thin, 0, 36);
    }
    // inşa önizlemesi
    const gh = this.ghost;
    this.groundU.uBuild.value = this.buildMode ? 1 : 0;
    if (gh) {
      this.groundU.uHover.value.set(gh.c, gh.r, gh.ok ? 1 : 2);
      const def = gh.def, st = def.levels[0], gx = (gh.c + 0.5) * T, gz = (gh.r + 0.5) * T;
      if (gh.ok) {
        const base = b[`${gh.type}_base0`];
        base.add(gx, 0, gz, 0, 0.3, 1, idOf(249)); b[`${gh.type}_turret0`].add(gx, base.model.mount * LAYER_H, gz, -Math.PI / 2, 0.3, 1, idOf(248));
      }
      const col = gh.ok ? [0.8, 1, 0.55] : [1, 0.4, 0.33];
      if (gh.ok) this.marks.add(gx, 0.6, gz, st.range, col[0], col[1], col[2], 1, 1, 0, 0.05, 0);
      this.overlay.add(gx, 1, gz, st.range, col[0], col[1], col[2], 1, 0, thin, 0, 0);
      if (st.minRange) this.overlay.add(gx, 1, gz, st.minRange, 1, 0.5, 0.4, 1, 0, thin, 0, 36);
    } else this.groundU.uHover.value.set(0, 0, 0);
    // hava saldırısı nişanı
    if (this.aim) {
      const a = this.aim, o = AIR_OPTS[this.aimOpt || 0], g = o.kind === 'supply';
      this._airMarks(o, a.x, a.z, (mx, mz, r) => {
        this.marks.add(mx, 0.6, mz, r, g ? 0.4 : 1, g ? 1 : 0.38, g ? 0.5 : 0.3, 1, 1, 0, 0.14, 0);
        this.overlay.add(mx, 1, mz, r, g ? 0.4 : 1, g ? 1 : 0.38, g ? 0.5 : 0.3, 1, 0, thin, 0, 40);
      });
      this.overlay.add(a.x, 1, a.z, 3, 1, 0.9, 0.5, 1, 1, 9, 1, 0);
    }
    for (const s of sim.strikes) if (s.t < AIRSTRIKE.delay) {
      const k = s.t / AIRSTRIKE.delay, o = AIR_OPTS[s.opt || 0], g = o.kind === 'supply';
      this._airMarks(o, s.x, s.z, (mx, mz, r) => this.marks.add(mx, 0.4, mz, r * (1.25 - 0.25 * k), g ? 0.4 : 1, g ? 1 : 0.3, g ? 0.5 : 0.22, 0.6 + 0.4 * Math.sin(this.time * 26), 0, thin * 1.2, 0.06, 28));
    }

    // düşmanlar
    for (const e of sim.enemies) {
      const m = ENEMY_MODELS[e.type], fl = e.flash > 0 ? 0.42 : 0, id = idOf(e.id);
      let y = e.y;
      if (e.type === 'infantry') y += Math.abs(Math.sin(e.age * 11 + e.bob)) * 0.9;
      else if (e.air) y += Math.sin(e.age * 2.2 + e.bob) * 1.4;
      else y += Math.abs(Math.sin(e.age * 23 + e.bob)) * 0.25;
      const sc = ENEMY_SCALE[e.type] || 1.2, scale = sc * Math.min(1, 0.4 + e.age * 3);
      // dünyanın batı kenarında zemin karanlığa karışır; orada doğan birlikler de karanlıktan çıkar
      const lq = sim.paths[e.lane], sh = 0.08 + 0.92 * Math.max(0, Math.min(1, Math.abs(lq.vert ? e.z - lq.pts[0].z : e.x - lq.pts[0].x) / 36));
      b[m.body].add(e.x, y, e.z, e.heading, fl, sh, id, scale);
      if (m.turret) {
        const back = (e.type === 'boss' ? 2.5 : 1.5) * sc;
        const aim = e.tgt ? e.aim : e.aim + Math.sin(e.age * 0.7 + e.bob) * 0.3;
        b[m.turret].add(e.x - e.dx * back, y + b[m.body].model.mount * LAYER_H * scale, e.z - e.dz * back, aim, fl, sh, idOf(e.id + 125), scale);
      }
      if (m.rotor) b[m.rotor].add(e.x, y + b[m.body].model.mount * LAYER_H * scale, e.z, e.age * 27, fl, sh, id, scale);
      if (e.hp < e.maxHp || e.def.boss) this.bars.add(e.x, y + e.def.barY * sc, e.z, e.def.barW * sc, Math.max(0, e.hp / e.maxHp), e.def.boss ? 1 : 0);
      if (puff && fxDt > 0) {
        // toprak yolda araçların ardında kalkan toz
        if (!e.air && e.type !== 'infantry' && Math.random() < 0.5) P.spawn('dust', e.x - e.dx * e.def.r * 0.8 + rnd(-3, 3), 1.2, e.z - e.dz * e.def.r * 0.8 + rnd(-3, 3), -e.dx * 4 + rnd(-2, 2), rnd(2, 5), -e.dz * 4 + rnd(-2, 2), rnd(0.7, 1.2), 2.2, e.def.boss ? 7 : 5);
        if (e.burnT > 0 && Math.random() < 0.8) P.spawn('fire', e.x + rnd(-e.def.r, e.def.r) * 0.6, y + rnd(3, 8), e.z + rnd(-e.def.r, e.def.r) * 0.6, 0, rnd(8, 16), 0, 0.34, e.def.soft ? 1.4 : 2.2, 0.5);
        if (e.slowT > 0 && Math.random() < 0.7) P.spawn('arc', e.x + rnd(-e.def.r, e.def.r), y + rnd(4, 12), e.z + rnd(-e.def.r, e.def.r), rnd(-20, 20), rnd(-6, 24), rnd(-20, 20), 0.2, 0.8, 0.4);
      }
    }
    // enkazlar
    w = 0;
    for (const k of this.wrecks) {
      k.t += fxDt;
      const m = ENEMY_MODELS[k.type], ws = ENEMY_SCALE[k.type] || 1.2, hgt = b[m.body].model.h * LAYER_H * ws;
      // vurulan araç savrulup yol kenarına kayar (simülasyondaki enkazla aynı hızda), kayarken yan döner
      const sx = k.tx - k.x, sz = k.tz - k.z, sl = Math.hypot(sx, sz);
      if (sl > 0.01) {
        const st = Math.min(sl, 16 * fxDt); k.x += sx / sl * st; k.z += sz / sl * st; k.heading += k.skid * st / 12;
        if (puff) P.spawn('dust', k.x + rnd(-4, 4), 1.5, k.z + rnd(-4, 4), rnd(-8, 8), rnd(3, 8), rnd(-8, 8), rnd(0.4, 0.7), 2, 4.5);
      }
      if (k.y > 0) {
        k.vy += 120 * fxDt; k.y -= k.vy * fxDt; k.heading += k.spin * fxDt;
        if (puff) P.spawn('smoke', k.x, k.y + 8, k.z, rnd(-5, 5), rnd(8, 16), rnd(-5, 5), 0.9, 2, 4.5);
        if (k.y <= 0) { k.y = 0; k.spin = 0; this.fxExplosion(k.x, 0, k.z, 13, false, false); }
      } else if (puff && k.t < 4.5 && Math.random() < 0.6) {
        P.spawn('smoke', k.x + rnd(-4, 4), hgt * 0.7, k.z + rnd(-4, 4), rnd(-3, 5), rnd(10, 20), rnd(-3, 3), rnd(1.0, 1.8), 1.6, 4.2);
        if (k.t < 2 && Math.random() < 0.5) P.spawn('fire', k.x + rnd(-3, 3), hgt * 0.6, k.z + rnd(-3, 3), 0, rnd(8, 16), 0, 0.4, 2.2, 0.6);
      }
      const sink = k.t > 5.5 ? (k.t - 5.5) / (k.flat ? 0.35 : 2) : 0;        // ezilen enkaz bir anda yassılır
      if (sink >= 1) continue;
      const y = k.y - sink * (hgt + 2);
      b[m.body].add(k.x, y, k.z, k.heading, 0, 0.36, k.id, ws);
      if (m.turret) b[m.turret].add(k.x - Math.cos(k.heading) * 3, y + b[m.body].model.mount * LAYER_H * ws - 1, k.z - Math.sin(k.heading) * 3, k.heading + 0.9, 0, 0.3, k.id, ws);
      this.wrecks[w++] = k;
    }
    this.wrecks.length = w;

    // mermiler
    for (const p of sim.projs) {
      if (p.kind === 'shell') b.p_shell.add(p.x, p.y, p.z, p.heading, 0, 1.2, idOf(245), PROJ_SCALE);
      else if (p.kind === 'missile' && p.drone) {
        // kamikaze İHA: pervaneli, ince dumanlı; hedefe yaklaşınca burnunu indirir
        b.p_drone.add(p.x, p.y, p.z, p.heading, 0, 1, idOf(241), PROJ_SCALE * 1.5);
        if (fxDt > 0 && Math.random() < 0.5) { const ca = Math.cos(p.heading), sa = Math.sin(p.heading); P.spawn('trail', p.x - ca * 6, p.y + 1.5, p.z - sa * 6, rnd(-3, 3), rnd(-1, 4), rnd(-3, 3), rnd(0.3, 0.5), 0.9, 2.2); }
      } else if (p.kind === 'missile') {
        b.p_missile.add(p.x, p.y, p.z, p.heading, 0, 1, idOf(246), PROJ_SCALE);
        if (fxDt > 0) {
          const ca = Math.cos(p.heading), sa = Math.sin(p.heading);
          P.spawn('trail', p.x - ca * 5, p.y + 1.5, p.z - sa * 5, rnd(-4, 4), rnd(-2, 5), rnd(-4, 4), rnd(0.35, 0.7), 1.3, 3.0);
          P.spawn('fire', p.x - ca * 5, p.y + 1.5, p.z - sa * 5, -ca * 12, 0, -sa * 12, 0.12, 1.4, 0.5);
        }
      } else if (p.kind === 'mortar') b.p_mortar.add(p.x, p.y, p.z, p.age * 9, 0, 1, idOf(247), PROJ_SCALE);
      else if (p.kind === 'eshell') b.p_eshell.add(p.x, p.y, p.z, p.heading, 0, 1.2, idOf(243), PROJ_SCALE);
      else if (p.kind === 'erocket') {
        b.p_rocket.add(p.x, p.y, p.z, p.heading, 0, 1, idOf(242), PROJ_SCALE);
        if (fxDt > 0) {
          const ca = Math.cos(p.heading), sa = Math.sin(p.heading);
          P.spawn('trail', p.x - ca * 4, p.y + 1, p.z - sa * 4, rnd(-4, 4), rnd(-2, 5), rnd(-4, 4), rnd(0.3, 0.55), 1.1, 2.6);
          if (Math.random() < 0.5) P.spawn('fire', p.x - ca * 4, p.y + 1, p.z - sa * 4, -ca * 10, 0, -sa * 10, 0.1, 1.2, 0.4);
        }
      }
      else b.p_bomb.add(p.x, p.y, p.z, 0, 0, 1, idOf(247), PROJ_SCALE * (p.heavy ? 2.2 : 1));
    }
    // uçaklar
    w = 0;
    for (const j of this.jets) {
      j.t += fxDt;
      if (j.t > 3.4) continue;
      const jx = j.x + (j.t - 1.05) * 340;
      b.jet.add(jx, 66, j.z, 0, 0, 1, idOf(244), j.opt >= 3 ? 1.7 : j.opt === 2 ? 1.4 : 1.15);      // bombardıman ve ikmal uçakları daha iri
      if (fxDt > 0) { P.spawn('trail', jx - 16, 70, j.z - 5, -30, 0, 0, 0.35, 1, 2.2); P.spawn('trail', jx - 16, 70, j.z + 5, -30, 0, 0, 0.35, 1, 2.2); }
      this.jets[w++] = j;
    }
    this.jets.length = w;

    // karargâh hasarlıysa duman tüter
    if (puff && fxDt > 0 && sim.lives < 12 && Math.random() < (12 - sim.lives) / 14) {
      P.spawn('smoke', HQ.x + rnd(-14, 14), 18 + rnd(8), HQ.z + rnd(-14, 14), rnd(2, 8), rnd(12, 24), rnd(-3, 3), rnd(1.2, 2.2), 2, 5.5);
      if (sim.lives < 6) P.spawn('fire', HQ.x + rnd(-12, 12), 17, HQ.z + rnd(-12, 12), 0, rnd(8, 14), 0, 0.45, 2.6, 0.6);
    }

    for (const k in b) { const q = b[k]; q.commit(); }
    // halkalar
    w = 0;
    for (const r of this.rings) {
      r.life -= fxDt;
      if (r.life <= 0) continue;
      const u = 1 - r.life / r.max;
      this.marks.add(r.x, 0.5, r.z, lerp(r.r0, r.r1, u), r.cr, r.cg, r.cb, 1 - u * 0.75, 0, thin * 1.6, 0, 0);
      this.rings[w++] = r;
    }
    this.rings.length = w;
    this.marks.commit(this.time); this.overlay.commit(this.time);
    this.bars.uRight.value.copy(this.right); this.bars.uUp.value.copy(this.up); this.bars.commit();
    P.uRight.value.copy(this.right); P.uUp.value.copy(this.up); P.update(fxDt);
    this.tracers.update(fxDt);
    // zemin dokusu büyük: patlama izleri saniyede en çok sekiz kez ekran kartına gönderilir
    if (this.ground.dirty && this.time - this._groundUp > 0.12) { this.groundTex.needsUpdate = true; this.ground.dirty = false; this._groundUp = this.time; }

    // ışıklar
    let n = 0;
    const put = (x, y, zz, r, cr, cg, cb, k) => {
      if (n >= MAX_LIGHTS || k < 0.01) return;
      this.lightPos[n].set(x, y, zz, r); this.lightCol[n].set(cr * k, cg * k, cb * k); n++;
    };
    if (env.lamp > 0.01) {
      for (let i = 0; i < this.lamps.length; i++) {
        const l = this.lamps[i], fl = 0.93 + 0.07 * Math.sin(this.time * 9 + i * 2.1);
        put(l.x, 24, l.z, 64, 1.0, 0.74, 0.38, env.lamp * 0.82 * fl);
      }
      put(HQ.x - 4, 34, HQ.z - 4, 92, 0.95, 0.85, 0.6, env.lamp * 0.62);
      put(HQ.x - 30, 12, HQ.z, 44, 1.0, 0.7, 0.36, env.lamp * 0.6);
      put(HQ.x + 30, 12, HQ.z, 44, 1.0, 0.7, 0.36, env.lamp * 0.6);
    }
    w = 0;
    for (const l of this.dyn) {
      l.life -= fxDt > 0 ? fxDt : dt;
      if (l.life <= 0) continue;
      put(l.x, l.y, l.z, l.r, l.cr, l.cg, l.cb, (l.life / l.max) * (0.35 + env.fx * 0.75));
      this.dyn[w++] = l;
    }
    this.dyn.length = w;
    this.compU.uNum.value = n;
    this.compU.uAmbient.value.set(env.amb[0], env.amb[1], env.amb[2]);
    this.compU.uTime.value = this.time; this.compU.uCloud.value = env.cl;
  }

  render() {
    const gl = this.gl;
    gl.setRenderTarget(this.rt);
    gl.clear(true, true, true);
    gl.render(this.scene, this.camera);
    gl.setRenderTarget(null);
    gl.render(this.compScene, this.compCam);
  }
}
