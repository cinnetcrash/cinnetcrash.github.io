// Görsel efektler: parçacıklar, izli mermi çizgileri, yer işaretleri (menzil halkası, şok dalgası) ve can çubukları.
// Saydamlık yok: solma, piksel-sanat usulü sıralı titreşimle (Bayer dither) yapılır.
// Çıkışın alfa kanalı "kimlik"tir: 1.0 = kendi ışığını saçan (ışıklandırma ve kontur uygulanmaz), 0.0 = sahne ışığını alan.
import * as THREE from 'three';

export const BAYER = /* glsl */`
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
`;

function quadGeo(cap, attrs) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const out = {};
  for (const [name, size] of attrs) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a); out[name] = a;
  }
  g.instanceCount = 0;
  return { g, a: out };
}
const lerp = (a, b, t) => a + (b - a) * t;
const RAMP_FIRE = [[1, 0.96, 0.72], [1, 0.8, 0.26], [0.96, 0.5, 0.12], [0.62, 0.2, 0.09], [0.2, 0.17, 0.16]];
function ramp(r, t, out) {
  const f = Math.min(0.9999, Math.max(0, t)) * (r.length - 1), i = Math.floor(f), u = f - i;
  out[0] = lerp(r[i][0], r[i + 1][0], u); out[1] = lerp(r[i][1], r[i + 1][1], u); out[2] = lerp(r[i][2], r[i + 1][2], u);
}

// tür: [yerçekimi, sürtünme, kare mi]
const TYPES = { fire: [-14, 1.6, 0], smoke: [-9, 1.2, 0], spark: [150, 0.6, 1], debris: [190, 0.4, 1], dust: [-3, 2.2, 0], flash: [0, 0, 0], trail: [-5, 1.5, 0], casing: [200, 0.5, 1], flame: [-10, 2.6, 0], arc: [0, 3, 1], glow: [0, 0, 0] };
const TYPE_ID = Object.fromEntries(Object.keys(TYPES).map((k, i) => [k, i]));
const TYPE_LIST = Object.keys(TYPES);

export class Particles {
  constructor(scene, cap = 1800) {
    this.cap = cap; this.n = 0;
    this.p = new Float32Array(cap * 12);   // x y z vx vy vz life max s0 s1 type seed
    const { g, a } = quadGeo(cap, [['aA', 4], ['aB', 4], ['aC', 3]]);
    this.a = a; this.geo = g;
    this.uRight = { value: new THREE.Vector3(1, 0, 0) }; this.uUp = { value: new THREE.Vector3(0, 1, 0) };
    // İki geçiş, aynı geometri: ışık saçanlar (ateş, kıvılcım) opak çizilir ve kendi ışığını taşır;
    // duman, toz ve döküntü gerçek saydamlıkla sahnenin üstüne karışır (nesne kimliği ve derinlik yerinde kalır).
    const vertexShader = /* glsl */`
        attribute vec4 aA; attribute vec4 aB; attribute vec3 aC;
        uniform vec3 uRight; uniform vec3 uUp;
        varying vec2 vQ; varying vec4 vCol; varying vec3 vC;
        void main() {
          vQ = position.xy; vCol = aB; vC = aC;
          vec3 wp = aA.xyz + (uRight * position.x + uUp * position.y) * aA.w;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`;
    const fragmentShader = BAYER + /* glsl */`
        varying vec2 vQ; varying vec4 vCol; varying vec3 vC;
        void main() {
          vec3 col = vCol.rgb; float a = vCol.a;
          #ifdef SOFT
            if (vC.x > 0.5) discard;
          #else
            if (vC.x < 0.5) discard;
          #endif
          if (vC.y < 0.5) {
            // yuvarlak değil, her parçacığa özgü girintili çıkıntılı bir bulut
            float ang = atan(vQ.y, vQ.x), r = length(vQ), s = vC.z * 6.2831853;
            float rim = 0.8 + 0.12 * sin(ang * 3.0 + s * 5.0) + 0.08 * sin(ang * 5.0 - s * 9.0);
            float k = r / rim;
            if (k > 1.0) discard;
            #ifdef SOFT
              // duman ve toz: üstten aydınlanan hacim, kenara doğru eriyen yoğunluk
              float l = dot(vQ, vec2(-0.5, 0.8)) + 0.25 * sin(ang * 4.0 + s * 3.0);
              col *= 1.0 + 0.3 * clamp(l * 1.4, -1.0, 1.0);
              a *= 1.0 - smoothstep(0.35, 1.0, k);
            #else
              // ışık saçanlar: ortası sıcak, kenarı koyu
              col = mix(min(col * 1.22 + 0.1, vec3(1.0)), col * 0.8, smoothstep(0.35, 0.9, k));
            #endif
          }
          #ifdef SOFT
            gl_FragColor = vec4(col, a);
          #else
            if (a <= bayer4(gl_FragCoord.xy)) discard;
            gl_FragColor = vec4(col, 1.0);
          #endif
        }`;
    const uniforms = { uRight: this.uRight, uUp: this.uUp };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader }));
    this.soft = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms, vertexShader, fragmentShader, defines: { SOFT: 1 }, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    }));
    this.soft.frustumCulled = false; this.soft.renderOrder = 4;
    scene.add(this.soft);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this._c = [0, 0, 0];
  }
  spawn(type, x, y, z, vx, vy, vz, life, s0, s1) {
    if (this.n >= this.cap) return;
    const o = this.n * 12, p = this.p;
    p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = vx; p[o + 4] = vy; p[o + 5] = vz;
    p[o + 6] = life; p[o + 7] = life; p[o + 8] = s0; p[o + 9] = s1; p[o + 10] = TYPE_ID[type]; p[o + 11] = Math.random();
    this.n++;
  }
  update(dt) {
    const p = this.p, A = this.a.aA.array, B = this.a.aB.array, Cc = this.a.aC.array, c = this._c;
    let w = 0;
    for (let i = 0; i < this.n; i++) {
      const o = i * 12;
      p[o + 6] -= dt;
      if (p[o + 6] <= 0) continue;
      const ty = TYPES[TYPE_LIST[p[o + 10]]], name = TYPE_LIST[p[o + 10]];
      const drag = Math.max(0, 1 - ty[1] * dt);
      p[o + 3] *= drag; p[o + 5] *= drag; p[o + 4] = p[o + 4] * drag - ty[0] * dt;
      p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt; p[o + 2] += p[o + 5] * dt;
      if (p[o + 1] < 0.6 && ty[0] > 0) { p[o + 1] = 0.6; p[o + 4] *= -0.35; p[o + 3] *= 0.5; p[o + 5] *= 0.5; }
      if (w !== i) p.copyWithin(w * 12, o, o + 12);
      const q = w * 12, t = 1 - p[q + 6] / p[q + 7];
      let alpha = 1, em = 0, size = lerp(p[q + 8], p[q + 9], t);
      switch (name) {
        case 'fire': ramp(RAMP_FIRE, t * 1.05, c); em = t < 0.72 ? 1 : 0; alpha = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1; break;
        case 'flash': c[0] = 1; c[1] = 0.95; c[2] = 0.7; em = 1; break;
        case 'spark': c[0] = 1; c[1] = lerp(0.9, 0.45, t); c[2] = lerp(0.5, 0.1, t); em = 1; break;
        case 'smoke': { const k = lerp(0.36, 0.22, t) + p[q + 11] * 0.06; c[0] = k; c[1] = k * 0.97; c[2] = k * 0.95; alpha = t < 0.15 ? 0.85 : 0.85 * (1 - (t - 0.15) / 0.85); break; }
        case 'trail': { const k = lerp(0.86, 0.5, t); c[0] = k; c[1] = k * 0.98; c[2] = k * 0.94; alpha = 0.9 * (1 - t); break; }
        case 'dust': c[0] = 0.66; c[1] = 0.57; c[2] = 0.38; alpha = 0.7 * (1 - t); break;
        case 'debris': c[0] = 0.17; c[1] = 0.15; c[2] = 0.14; alpha = t > 0.8 ? 1 - (t - 0.8) / 0.2 : 1; break;
        case 'casing': c[0] = 0.85; c[1] = 0.68; c[2] = 0.25; break;
        case 'flame': ramp(RAMP_FIRE, 0.08 + t * 0.92, c); em = t < 0.8 ? 1 : 0; alpha = t > 0.55 ? 1 - (t - 0.55) / 0.45 : 1; break;
        case 'arc': c[0] = lerp(0.85, 0.3, t); c[1] = lerp(0.98, 0.7, t); c[2] = 1; em = 1; alpha = 1 - t * 0.6; break;
        case 'glow': c[0] = 1; c[1] = lerp(0.5, 0.9, p[q + 11]); c[2] = lerp(0.4, 0.85, p[q + 11]); em = 1; break;
      }
      A[w * 4] = p[q]; A[w * 4 + 1] = p[q + 1]; A[w * 4 + 2] = p[q + 2]; A[w * 4 + 3] = size;
      B[w * 4] = c[0]; B[w * 4 + 1] = c[1]; B[w * 4 + 2] = c[2]; B[w * 4 + 3] = alpha;
      Cc[w * 3] = em; Cc[w * 3 + 1] = ty[2]; Cc[w * 3 + 2] = p[q + 11];
      w++;
    }
    this.n = w;
    this.geo.instanceCount = w;
    this.a.aA.needsUpdate = this.a.aB.needsUpdate = this.a.aC.needsUpdate = true;
  }
}

// İzli mermiler: kısa ömürlü parlak çizgiler. Çizgi bir piksel inceliğinde olduğundan, kalın görünsün diye
// ekranda birer piksel aralıkla w tane yan yana çizilir (off: bir pikselin dünya karşılığı).
export class Tracers {
  constructor(scene, cap = 384) {
    this.cap = cap; this.life = new Float32Array(cap); this.next = 0;
    this.w = 2; this.off = new THREE.Vector3(0, 0.6, 0);
    this.pos = new THREE.Float32BufferAttribute(new Float32Array(cap * 6), 3); this.pos.setUsage(THREE.DynamicDrawUsage);
    this.col = new THREE.Float32BufferAttribute(new Float32Array(cap * 6), 3); this.col.setUsage(THREE.DynamicDrawUsage);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', this.pos); g.setAttribute('color', this.col);
    this.lines = new THREE.LineSegments(g, new THREE.ShaderMaterial({
      vertexColors: true,
      vertexShader: 'varying vec3 vC; void main(){ vC = color; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }',
    }));
    this.lines.frustumCulled = false;
    scene.add(this.lines);
  }
  _seg(x0, y0, z0, x1, y1, z1, life, r0, g0, b0, r1, g1, b1, n) {
    const p = this.pos.array, c = this.col.array, o = this.off;
    for (let j = 0; j < n; j++) {
      const i = this.next; this.next = (i + 1) % this.cap;
      p.set([x0 + o.x * j, y0 + o.y * j, z0 + o.z * j, x1 + o.x * j, y1 + o.y * j, z1 + o.z * j], i * 6);
      c.set([r0, g0, b0, r1, g1, b1], i * 6);
      this.life[i] = life;
    }
    this.pos.needsUpdate = this.col.needsUpdate = true;
  }
  add(x0, y0, z0, x1, y1, z1, life = 0.06, r = 1, g = 0.9, b = 0.45) {
    // çizginin yalnızca hedefe yakın kısmı görünür: mermi izi gibi
    const mx = x0 + (x1 - x0) * 0.35, my = y0 + (y1 - y0) * 0.35, mz = z0 + (z1 - z0) * 0.35;
    this._seg(mx, my, mz, x1, y1, z1, life, r * 0.7, g * 0.6, b * 0.3, r, g, b, this.w);
  }
  // kesintisiz ışın: çizginin tamamı tek renk
  beam(x0, y0, z0, x1, y1, z1, life, r, g, b, n = this.w) { this._seg(x0, y0, z0, x1, y1, z1, life, r, g, b, r, g, b, n); }
  update(dt) {
    let ch = false;
    for (let i = 0; i < this.cap; i++) if (this.life[i] > 0) { this.life[i] -= dt; if (this.life[i] <= 0) { this.pos.array.fill(0, i * 6, i * 6 + 6); ch = true; } }
    if (ch) this.pos.needsUpdate = true;
  }
}

// Yere yatık işaretler: halka (0), dolu daire (1), kare (2).
export class Marks {
  constructor(scene, cap, { depthTest = true, order = 3 } = {}) {
    this.cap = cap; this.n = 0;
    const { g, a } = quadGeo(cap, [['aA', 4], ['aB', 4], ['aC', 4]]);
    this.geo = g; this.a = a;
    this.uTime = { value: 0 };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { uTime: this.uTime }, depthTest, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: /* glsl */`
        attribute vec4 aA; attribute vec4 aB; attribute vec4 aC;
        varying vec2 vQ; varying vec4 vCol; varying vec4 vC; varying float vR;
        void main() {
          vQ = position.xy; vCol = aB; vC = aC; vR = aA.w;
          vec3 wp = vec3(aA.x + position.x * aA.w, aA.y, aA.z + position.y * aA.w);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`,
      fragmentShader: BAYER + /* glsl */`
        uniform float uTime;
        varying vec2 vQ; varying vec4 vCol; varying vec4 vC; varying float vR;
        void main() {
          // vC: x biçim, y çizgi kalınlığı, z dolgu, w kesikli çizgi
          float d = vC.x > 1.5 ? max(abs(vQ.x), abs(vQ.y)) : length(vQ);
          if (d > 1.0) discard;
          float edge = (1.0 - d) * vR;
          float a = vCol.a;
          if (edge > vC.y) {
            a *= vC.z;
          } else if (vC.w > 0.5) {
            float ang = atan(vQ.y, vQ.x) / 6.2831853;
            if (fract(ang * vC.w + uTime * 0.25) > 0.55) discard;
          }
          if (a <= bayer4(gl_FragCoord.xy)) discard;
          gl_FragColor = vec4(vCol.rgb, 1.0);
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = order;
    scene.add(this.mesh);
  }
  clear() { this.n = 0; }
  add(x, y, z, radius, r, g, b, alpha, shape = 0, thick = 1.2, fill = 0, dash = 0) {
    if (this.n >= this.cap) return;
    const i = this.n++;
    this.a.aA.array.set([x, y, z, radius], i * 4);
    this.a.aB.array.set([r, g, b, alpha], i * 4);
    this.a.aC.array.set([shape, thick, fill, dash], i * 4);
  }
  commit(time) {
    this.uTime.value = time;
    this.geo.instanceCount = this.n;
    this.a.aA.needsUpdate = this.a.aB.needsUpdate = this.a.aC.needsUpdate = true;
  }
}

// Düşmanların ve hasarlı mevzilerin başındaki can çubukları (kameraya dönük).
export class Bars {
  constructor(scene, cap = 256) {
    this.cap = cap; this.n = 0;
    const { g, a } = quadGeo(cap, [['aA', 4], ['aB', 2]]);
    this.geo = g; this.a = a;
    this.uRight = { value: new THREE.Vector3(1, 0, 0) }; this.uUp = { value: new THREE.Vector3(0, 1, 0) };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { uRight: this.uRight, uUp: this.uUp }, depthTest: false, depthWrite: false,
      vertexShader: /* glsl */`
        attribute vec4 aA; attribute vec2 aB;
        uniform vec3 uRight; uniform vec3 uUp;
        varying vec2 vQ; varying vec2 vB; varying float vW;
        void main() {
          vQ = position.xy; vB = aB; vW = aA.w;
          vec3 wp = aA.xyz + uRight * position.x * aA.w * 0.5 + uUp * position.y * 1.5;
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }`,
      fragmentShader: /* glsl */`
        varying vec2 vQ; varying vec2 vB; varying float vW;
        void main() {
          float u = vQ.x * 0.5 + 0.5;
          vec3 c = vec3(0.07, 0.06, 0.09);
          bool inner = abs(vQ.y) < 0.4 && u * vW > 1.0 && (1.0 - u) * vW > 1.0;
          if (inner) {
            float f = (u * vW - 1.0) / (vW - 2.0);
            if (f < vB.x) {
              if (vB.y > 1.5) c = vB.x > 0.5 ? vec3(0.45, 0.82, 1.0) : (vB.x > 0.25 ? vec3(0.98, 0.78, 0.2) : vec3(0.95, 0.27, 0.2));
              else c = vB.y > 0.5 ? vec3(0.86, 0.36, 0.95) : (vB.x > 0.5 ? vec3(0.55, 0.9, 0.3) : (vB.x > 0.25 ? vec3(0.98, 0.78, 0.2) : vec3(0.95, 0.27, 0.2)));
            } else c = vB.y > 1.5 ? vec3(0.1, 0.16, 0.3) : vec3(0.3, 0.1, 0.1);
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 20;
    scene.add(this.mesh);
  }
  clear() { this.n = 0; }
  // kind: 0 düşman, 1 ağır tank, 2 kendi mevzimiz
  add(x, y, z, width, frac, kind = 0) {
    if (this.n >= this.cap) return;
    const i = this.n++;
    this.a.aA.array.set([x, y, z, width], i * 4);
    this.a.aB.array.set([frac, kind === true ? 1 : Number(kind) || 0], i * 2);
  }
  commit() { this.geo.instanceCount = this.n; this.a.aA.needsUpdate = this.a.aB.needsUpdate = true; }
}
