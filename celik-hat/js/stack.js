// Sprite-stack çizimi: her model, yatay dilimlerinin üst üste dizildiği tek bir geometri;
// aynı modelin bütün kopyaları tek çizim çağrısıyla (InstancedMesh) çizilir.
import * as THREE from 'three';
import { S } from './vox.js';

export const TEX = 1 / S;                    // bir dilim pikselinin dünya genişliği
export const LAYER_H = 1.5 / S;             // bir katmanın dünya yüksekliği (ekranda ~1 piksel)
export const ID_GRASS = 1 / 255;
export const idOf = (n) => (2 + (n % 250)) / 255;

// Bütün dilimleri tek dokuya dizer.
export class StackAtlas {
  constructor(models) {
    const W = 2048, PAD = 1;
    const list = Object.values(models).sort((a, b) => b.d - a.d);
    let x = 0, y = 0, shelf = 0;
    const cells = [];
    for (const m of list) {
      const cw = m.w + PAD * 2, ch = m.d + PAD * 2;
      m.cells = [];
      for (let k = 0; k < m.h; k++) {
        if (!m.baked.layers[k]) { m.cells.push(null); continue; }
        if (x + cw > W) { x = 0; y += shelf; shelf = 0; }
        m.cells.push({ x: x + PAD, y: y + PAD });
        cells.push([m, k, x + PAD, y + PAD]);
        x += cw; shelf = Math.max(shelf, ch);
      }
    }
    const H = y + shelf;
    const data = new Uint8Array(W * H * 4);
    for (const [m, k, cx, cy] of cells) {
      const src = m.baked.layers[k];
      for (let r = 0; r < m.d; r++) data.set(src.subarray(r * m.w * 4, (r + 1) * m.w * 4), ((cy + r) * W + cx) * 4);
    }
    // yüzey yönleri: aynı yerleşimde ikinci bir doku (yönü olmayan düz modeller dümdüz yukarı bakar)
    const nrm = new Uint8Array(W * H * 4);
    for (let i = 0; i < nrm.length; i += 4) { nrm[i] = 128; nrm[i + 1] = 255; nrm[i + 2] = 128; nrm[i + 3] = 255; }
    for (const [m, k, cx, cy] of cells) {
      const src = m.baked.normals && m.baked.normals[k];
      if (!src) continue;
      for (let r = 0; r < m.d; r++) nrm.set(src.subarray(r * m.w * 4, (r + 1) * m.w * 4), ((cy + r) * W + cx) * 4);
    }
    this.normalTexture = new THREE.DataTexture(nrm, W, H, THREE.RGBAFormat);
    this.normalTexture.magFilter = this.normalTexture.minFilter = THREE.NearestFilter;
    this.normalTexture.generateMipmaps = false; this.normalTexture.colorSpace = THREE.NoColorSpace; this.normalTexture.needsUpdate = true;
    this.w = W; this.h = H; this.data = data; this.models = models;
    this.texture = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
    this.texture.magFilter = this.texture.minFilter = THREE.NearestFilter;
    this.texture.generateMipmaps = false;
    this.texture.colorSpace = THREE.NoColorSpace;
    this.texture.needsUpdate = true;
    this._canvas = null;
    this._geo = new Map();
  }

  // Arayüz simgeleri için aynı dilimler 2B tuvalde.
  get canvas() {
    if (!this._canvas) {
      const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
      c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.data.buffer.slice(0)), this.w, this.h), 0, 0);
      this._canvas = c;
    }
    return this._canvas;
  }

  geometry(name) {
    let g = this._geo.get(name);
    if (g) return g;
    const m = this.models[name];
    if (!m) throw new Error('model yok: ' + name);
    const pos = [], uv = [], idx = [];
    const e = 0.02;
    for (let k = 0; k < m.h; k++) {
      const c = m.cells[k]; if (!c) continue;
      const y = (k + 1) * LAYER_H, x0 = -m.px * TEX, x1 = (m.w - m.px) * TEX, z0 = -m.pz * TEX, z1 = (m.d - m.pz) * TEX;
      const u0 = (c.x + e) / this.w, u1 = (c.x + m.w - e) / this.w, v0 = (c.y + e) / this.h, v1 = (c.y + m.d - e) / this.h;
      const b = pos.length / 3;
      pos.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1);
      uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    this._geo.set(name, g);
    return g;
  }
}

const VERT = /* glsl */`
attribute vec4 aFx;            // x: beyaz parlama, y: parlaklık, z: nesne kimliği, w: rüzgâr fazı
uniform float uTime;
uniform float uSway;
uniform vec2 uShadow;
varying vec2 vUv;
varying vec3 vFx;
varying vec3 vSun;
void main() {
  vUv = uv; vFx = aFx.xyz;
  // güneş yönü modelin kendi eksenlerine çevrilir (gölgenin düştüğü yönün tersi)
  vSun = normalize(normalize(vec3(-uShadow.x, 1.0, -uShadow.y)) * mat3(instanceMatrix));
  vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
  #ifdef SWAY
    float ph = uTime * 1.5 + wp.x * 0.045 + wp.z * 0.06 + aFx.w;
    float gust = sin(ph) * 0.6 + sin(ph * 2.3 + 1.7) * 0.4;
    float amt = uSway * pow(max(position.y, 0.0), 1.5) * 0.02;
    wp.x += (gust + 0.35) * amt; wp.z += gust * amt * 0.3;
  #endif
  #ifdef SHADOW
    wp.x += wp.y * uShadow.x; wp.z += wp.y * uShadow.y; wp.y = 0.08;
  #endif
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const FRAG = /* glsl */`
uniform sampler2D map;
uniform sampler2D nmap;
uniform float uShadowA;
uniform float uSunK;
varying vec2 vUv;
varying vec3 vFx;
varying vec3 vSun;
void main() {
  vec4 t = texture2D(map, vUv);
  if (t.a < 0.5) discard;
  #ifdef SHADOW
    gl_FragColor = vec4(0.05, 0.04, 0.10, uShadowA);
  #else
    // yönlü ışık: güneşe bakan yüz tam aydınlık, arkası gökyüzünün soğuk ışığında; düz üst yüzey olduğu gibi kalır
    vec3 n = normalize(texture2D(nmap, vUv).xyz * 2.0 - 1.0);
    float dif = clamp(dot(n, vSun) / vSun.y, 0.0, 1.22);
    vec3 sky = vec3(0.46, 0.53, 0.66) + 0.1 * n.y;
    vec3 lit = mix(sky, vec3(1.02, 1.0, 0.96), min(dif, 1.0)) + vec3(0.2, 0.17, 0.1) * max(dif - 1.0, 0.0);
    // parlak yüzeyde ince bir yansıma: güneşle bakış yönünün ortasına dönük yüzler
    float sp = pow(max(dot(n, normalize(vSun + vec3(0.0, 1.0, 0.0))), 0.0), 26.0) * 0.16;
    vec3 c = t.rgb * mix(vec3(1.0), lit, uSunK) + sp * uSunK;
    gl_FragColor = vec4(mix(c, vec3(1.0, 0.96, 0.82), vFx.x) * vFx.y, vFx.z);
  #endif
}`;

export class StackMaterials {
  constructor(atlas) {
    this.atlas = atlas;
    this.uTime = { value: 0 };
    this.uShadow = { value: new THREE.Vector2(0.55, 0.42) };
    this.uShadowA = { value: 0.34 };
    this.uSunK = { value: 1 };          // yönlü ışığın gücü: gündüz 1, gece azalır
    this._solid = new Map();
    this._shadow = new Map();
  }
  solid(sway = 0) {
    let m = this._solid.get(sway);
    if (!m) {
      m = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide,
        uniforms: { map: { value: this.atlas.texture }, nmap: { value: this.atlas.normalTexture }, uSunK: this.uSunK, uTime: this.uTime, uSway: { value: sway }, uShadow: this.uShadow, uShadowA: this.uShadowA },
        defines: sway ? { SWAY: 1 } : {},
      });
      this._solid.set(sway, m);
    }
    return m;
  }
  // Yere izdüşen gölge. Şablon (stencil) sayesinde üst üste binen dilimler tek kat karartır.
  shadow(sway = 0) {
    let m = this._shadow.get(sway);
    if (!m) {
      m = new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false,
        uniforms: { map: { value: this.atlas.texture }, nmap: { value: this.atlas.normalTexture }, uSunK: this.uSunK, uTime: this.uTime, uSway: { value: sway }, uShadow: this.uShadow, uShadowA: this.uShadowA },
        defines: sway ? { SWAY: 1, SHADOW: 1 } : { SHADOW: 1 },
        blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
        stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp,
      });
      this._shadow.set(sway, m);
    }
    return m;
  }
}

export class StackBatch {
  constructor(mats, name, capacity, scene, { shadow = true } = {}) {
    const atlas = mats.atlas, model = atlas.models[name];
    this.model = model; this.cap = capacity; this.n = 0;
    const geo = atlas.geometry(name).clone();
    this.fx = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 4), 4);
    this.fx.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aFx', this.fx);
    this.mesh = new THREE.InstancedMesh(geo, mats.solid(model.sway), capacity);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; this.mesh.count = 0;
    scene.add(this.mesh);
    if (shadow) {
      this.shadowMesh = new THREE.InstancedMesh(geo, mats.shadow(model.sway), capacity);
      this.shadowMesh.instanceMatrix = this.mesh.instanceMatrix;
      this.shadowMesh.frustumCulled = false; this.shadowMesh.count = 0; this.shadowMesh.renderOrder = 2;
      scene.add(this.shadowMesh);
    }
  }
  clear() { this.n = 0; }
  // heading: +X ekseninden itibaren (atan2(dz, dx))
  add(x, y, z, heading, flash = 0, shade = 1, id = 0, scale = 1, phase = 0) {
    if (this.n >= this.cap) return;
    const a = this.mesh.instanceMatrix.array, o = this.n * 16, c = Math.cos(heading) * scale, s = Math.sin(heading) * scale;
    a[o] = c; a[o + 1] = 0; a[o + 2] = s; a[o + 3] = 0;
    a[o + 4] = 0; a[o + 5] = scale; a[o + 6] = 0; a[o + 7] = 0;
    a[o + 8] = -s; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0;
    a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
    const f = this.fx.array, p = this.n * 4;
    f[p] = flash; f[p + 1] = shade; f[p + 2] = id; f[p + 3] = phase;
    this.n++;
  }
  commit() {
    this.mesh.count = this.n; this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.fx.needsUpdate = true;
    if (this.shadowMesh) { this.shadowMesh.count = this.n; this.shadowMesh.visible = this.n > 0; }
  }
}
