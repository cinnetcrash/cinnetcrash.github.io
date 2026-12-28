// Çelik Hat — bütün nesneler burada voksel olarak yontulur (resim dosyası yok).
// Model ekseni: +X ileri (namlunun baktığı yön), Z yan, Y yukarı (katman).
// Ölçüler birimdir; her birim S ince voksele bölünür (vox.js). f ile başlayan çağrılar ince voksel konumu alır.
import { Vox, bake, hash3, S } from './vox.js';

const C = {
  bag: 0xc4ab74, bagD: 0xa48a58, bagL: 0xd8c38e, bagDD: 0x7d6740,
  plank: 0x8a6a44, plankD: 0x6d5234, plankL: 0xa07d52, plankDD: 0x4f3b26,
  olive: 0x66763c, oliveL: 0x80914c, oliveLL: 0x9aaa60, oliveD: 0x4a5a2c, oliveDD: 0x36441f,
  steel: 0x5e656e, steelD: 0x3f454d, steelL: 0x8a929c, steelLL: 0xb4bcc6, gun: 0x2c3036, gunL: 0x454b54,
  conc: 0xa29d90, concD: 0x827d72, concL: 0xbcb7aa, concDD: 0x65615a,
  red: 0xc23b2c, redD: 0x8f2a20, redL: 0xe0614c, white: 0xe9e4d6, black: 0x1c1c20, glass: 0x7fb0c4, glassD: 0x4d7f96, glassL: 0xb5dbe6,
  yellow: 0xe2b436, brass: 0xd9b04a, glow: 0xffd98a, skin: 0xd9a27c,
  copper: 0xb9773a, copperD: 0x8a5526, copperL: 0xdc9a55, cyan: 0x7fe3ff, blue: 0x3f78d8, blueD: 0x2b4f9a,
  // düşman: kül grisi-kahve gövde, kızıl şerit
  en: 0x7a6f62, enL: 0x968a7a, enLL: 0xaea291, enD: 0x5a5148, enDD: 0x3e3832, stripe: 0xc0392b,
  track: 0x34343a, trackL: 0x55555e, rubber: 0x232327, canvas: 0x8d8566, canvasD: 0x716a50, canvasL: 0xa39b79,
  leaf: 0x3f6b4c, leafL: 0x55855a, leafLL: 0x6c9c62, leafD: 0x2c5040, leafDD: 0x1f3d36, bark: 0x6a4a34, barkD: 0x4e3626, barkL: 0x80603f,
  rock: 0x8a8578, rockD: 0x6b675d, rockL: 0xa6a092, rockDD: 0x524f48, moss: 0x5d7040,
  brick: 0xa8785a, brickD: 0x86583f, brickL: 0xc0906e, mortar: 0x8f8676,
  grassA: 0xc9a94a, grassB: 0xa98a36, grassC: 0x7f9a44, grassD: 0x5f7f3a, grassE: 0xdcc88a, grassF: 0x45602c,
};
const BAGS = new Set([C.bag, C.bagD, C.bagL, C.bagDD]);

const M = {};
function def(name, v, opt = {}) {
  M[name] = { name, baked: bake(v, opt), px: (opt.px ?? v.w / 2) * S, pz: (opt.pz ?? v.d / 2) * S, sway: opt.sway ?? 0, w: v.W, d: v.D, h: v.H };
  if (opt.mount != null) M[name].mount = opt.mount * S;
  return M[name];
}
const pick = (x, z, y, list) => list[Math.floor(hash3(x * 7 + 1, y * 13 + 5, z * 3 + 2) * list.length)];

// Üst yüzeye halka biçiminde boya: fn(açı, yarıçap, ix, iz) ya da düz renk. undefined dönerse dokunulmaz.
function ringPaint(v, cx, cz, r0, r1, fn) {
  for (let z = Math.floor((cz - r1) * S); z <= Math.ceil((cz + r1) * S); z++) for (let x = Math.floor((cx - r1) * S); x <= Math.ceil((cx + r1) * S); x++) {
    const dx = (x + 0.5) / S - cx, dz = (z + 0.5) / S - cz, r = Math.hypot(dx, dz);
    if (r < r0 || r >= r1) continue;
    v.fpaint(x, z, typeof fn === 'function' ? fn(Math.atan2(dz, dx), r, x, z) : fn);
  }
}
// Kapak: koyu çember, içi düz, ortada tutamak.
function hatch(v, cx, cz, r, ring, fill) {
  ringPaint(v, cx, cz, 0, r, (a, rr) => (rr > r - 0.55 ? ring : fill));
  v.fpaint(Math.floor(cx * S), Math.floor(cz * S), ring);
}
// Kum torbası deseni: dikişler koyu, her torbanın üst yarısı aydınlık.
const bagSq = (x, z, y, ix, iz, iy) => {
  const u = ix + iz + (y % 2) * 4;
  if (u % 8 === 0) return C.bagDD;
  const lit = iy % S === S - 1;
  return Math.floor(u / 8) % 2 ? (lit ? C.bagL : C.bag) : (lit ? C.bag : C.bagD);
};

// ---------------- kule kaideleri ----------------
function sandbagRing(v, cx, cz, r, inner, y0, y1) {
  v.ell(cx, cz, r, r, y0, y1, (x, z, y, ix, iz, iy) => {
    const a = Math.atan2((iz + 0.5) / S - cz, (ix + 0.5) / S - cx);
    const u = (a / (Math.PI * 2) + 0.5) * 12 + (y % 2) * 0.5, seg = Math.floor(u), fr = u - seg;
    if (fr < 0.11 || fr > 0.89) return C.bagDD;
    const lit = iy % S === S - 1;
    return seg % 2 ? (lit ? C.bagL : C.bag) : (lit ? C.bag : C.bagD);
  });
  v.ell(cx, cz, inner, inner, y0, y1, -1);
}

function mgBase(lv) {
  const v = new Vox(18, 18, 6);
  v.ell(9, 9, 8.6, 8.6, 0, 0, (x, z, y, ix, iz) => (iz % 5 === 0 ? C.plankDD : (Math.floor(iz / 5) % 2 ? C.plank : C.plankD)));
  sandbagRing(v, 9, 9, 8.6, 5.6, 0, 2 + (lv > 0 ? 1 : 0));
  if (lv === 2) v.recolor((x, z, y, c) => (y === 0 && BAGS.has(c)) ? (c === C.bagDD ? C.concDD : C.concD) : undefined);
  v.ell(9, 9, 1.6, 1.6, 1, 3, C.steelD); v.ell(9, 9, 0.9, 0.9, 3, 3, C.steelL);     // döner kaide
  v.box(4, 12, 1, 6, 13, 1 + lv, C.oliveD);          // cephane sandıkları
  v.fpaintBox(8, 24, 13, 27, (x, z) => (x === 8 || x === 13 || z === 24 || z === 27 ? C.oliveDD : C.olive));
  v.fpaint(10, 25, C.brass); v.fpaint(11, 26, C.brass);
  v.fbox(24, 9, 2, 26, 11, 2 + lv, C.plankD); v.fpaint(25, 10, C.brass);            // boş kovan kutusu
  return { v, mount: 4 };
}
function mgBarrel(v, x0, x1, cz, cy) {
  v.tubeX(x0, x1, cz, cy, 0.6, (x) => (x % 3 === 0 ? C.steelD : C.gun));            // delikli soğutma gömleği
  v.tubeX(x1 - 0.75, x1, cz, cy, 0.85, C.gunL);                                     // alev gizleyen
}
function mgTurret(lv) {
  const v = new Vox(16, 9, 4);
  v.box(3, 3, 0, 8, 5, 1, C.gun);                    // gövde
  v.fbox(8, 7, 4, 14, 10, 4, C.steelD);              // besleme kapağı
  v.box(8, 1, 0, 8, 7, 3, C.olive); v.box(8, 3, 2, 8, 5, 3, -1); // kalkan, ortası açık
  v.fmap(17, 2, 0, 17, 15, 7, C.oliveL);             // kalkanın ön yüzü
  v.fset(16, 3, 7, C.oliveDD); v.fset(16, 14, 7, C.oliveDD);
  if (lv === 2) { mgBarrel(v, 9, 15.5, 2.5, 1.5); mgBarrel(v, 9, 15.5, 6.5, 1.5); v.box(4, 2, 1, 7, 6, 1, C.steelD); v.fpaintBox(9, 5, 14, 12, (x, z) => (z === 8 || z === 9 ? C.gun : undefined)); }
  else mgBarrel(v, 9, 13.5 + lv, 4.5, 1.5);
  v.dome(2.5, 4.5, 1.2, 1.7, 1.7, 1.9, C.oliveDD);   // nişancının miğferi
  v.box(4, 6, 0, 6, 7, 1, C.oliveD);                 // mermi kutusu ve şerit
  v.fpaintBox(8, 12, 13, 15, (x, z) => ((x + z) % 3 === 0 ? C.brass : undefined));
  return { v, px: 5, pz: 4.5 };
}

function cannonBase(lv) {
  const v = new Vox(18, 18, 5);
  v.ell(9, 9, 8.7, 8.7, 0, 1, (x, z, y) => y ? C.conc : C.concD);
  v.ell(9, 9, 7.2, 7.2, 2, 3, C.conc);
  v.ell(9, 9, 5, 5, 3, 3, C.concD);
  ringPaint(v, 9, 9, 7.45, 8.7, (a) => (Math.floor((a / Math.PI + 1) * 12) % 2 ? (lv > 0 ? C.yellow : C.concL) : (lv > 0 ? C.black : undefined)));   // tehlike şeridi
  ringPaint(v, 9, 9, 5.2, 7.2, (a, r, x, z) => (Math.abs((((a / Math.PI + 1) * 4) % 1) - 0.5) > 0.44 ? C.concD : (hash3(x, 3, z) > 0.95 ? C.concD : undefined)));   // derzler
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; v.fpaint(Math.floor((9 + Math.cos(a) * 6.3) * S), Math.floor((9 + Math.sin(a) * 6.3) * S), C.steelD); }   // ankraj cıvataları
  if (lv === 2) {
    v.ell(9, 9, 7.2, 7.2, 3, 3, (x, z, y, ix, iz) => ((ix % 6 === 0 || iz % 6 === 0) ? C.steelD : C.steel));
    v.ell(9, 9, 5.2, 5.2, 3, 3, C.steelD);
  }
  return { v, mount: 4 };
}
function cannonTurret(lv) {
  const L = 21 + lv * 2;
  const v = new Vox(L + 3, 12, 5);
  v.ell(6.5, 6, 5.6 + lv * 0.3, 4.8 + lv * 0.3, 0, 2, C.olive);
  v.dome(6.2, 6, 2.5, 4.6, 3.9, 1.6, C.oliveL);       // yuvarlak tavan
  hatch(v, 4.6, 6, 1.5, C.oliveDD, C.oliveD);
  v.fpaintBox(15, 9, 16, 10, C.glass);               // periskop
  v.fpaintBox(15, 13, 16, 14, C.glass);
  v.box(10, 4, 0, 12, 7, 3, C.oliveD);                // kalkan
  v.fmap(24, 8, 0, 25, 15, 7, C.olive);
  v.tubeX(11, L + 1, 6, 2, 0.95, C.gun);
  v.tubeX(15, 17.5, 6, 2, 1.3, C.oliveD);             // duman tahliye manşonu
  v.tubeX(L - 1, L + 2, 6, 2, 1.45, (x) => (x % 2 ? C.steelD : C.gunL));   // namlu ağız freni
  if (lv > 0) {
    v.box(2, 1, 0, 8, 1, 2, C.oliveD); v.box(2, 10, 0, 8, 10, 2, C.oliveD);   // yan zırh
    v.fpaintBox(4, 2, 17, 3, (x) => (x % 4 === 0 ? C.oliveDD : undefined)); v.fpaintBox(4, 20, 17, 21, (x) => (x % 4 === 0 ? C.oliveDD : undefined));
  }
  if (lv === 2) { v.paintBox(7, 5, 8, 6, C.yellow); v.box(1, 3, 1, 1, 8, 2, C.steel); v.fpaintBox(2, 7, 3, 16, (x, z) => (z % 3 === 0 ? C.steelD : undefined)); }
  return { v, px: 6.5, pz: 6 };
}

function missileBase(lv) {
  const v = new Vox(18, 18, 5);
  v.box(1, 1, 0, 16, 16, 1, (x, z, y, ix, iz) => {
    if (y === 1 && (x < 3 || x > 14) && (z < 3 || z > 14)) return ((ix + iz) >> 1) % 2 ? C.yellow : C.black;
    return y ? ((ix % 8 === 0 || iz % 8 === 0) ? C.steelD : C.steel) : C.steelD;
  });
  for (const [x, z] of [[0, 0], [16, 0], [0, 16], [16, 16]]) { v.box(x, z, 0, x + 1, z + 1, 2, C.steelD); v.fpaintBox(x * S + 1, z * S + 1, x * S + 2, z * S + 2, C.steelL); }
  v.ell(9, 9, 4.4, 4.4, 2, 3, C.steelD);
  v.ell(9, 9, 3, 3, 4, 4, C.steelL);
  ringPaint(v, 9, 9, 3.2, 4.4, (a) => (Math.floor((a / Math.PI + 1) * 8) % 2 ? C.steel : undefined));   // dişli halka
  if (lv > 0) { v.box(3, 7, 2, 4, 10, 2 + lv, C.oliveD); v.fpaintBox(6, 14, 9, 21, (x, z) => (z % 2 ? C.oliveDD : undefined)); }   // jeneratör
  v.box(13, 13, 2, 14, 14, 2, C.oliveDD); v.fpaint(27, 27, C.red); v.fpaint(28, 28, C.cyan);   // kumanda kutusu
  return { v, mount: 5 };
}
function missileTurret(lv) {
  const tubes = 2 + lv, dw = tubes * 3 + 1;
  const v = new Vox(14, dw * 2 + 4, 6);
  const podZ = [1, dw + 3];
  v.box(5, 3, 0, 8, dw * 2, 2, C.steelD);               // çatal
  for (const z0 of podZ) {
    v.box(2, z0, 1, 11, z0 + dw - 1, 4, C.olive);
    v.fmap(4, z0 * S, 6, 23, (z0 + dw) * S - 1, 6, C.oliveD);            // gövde dikişi
    v.fbox(4, z0 * S, 10, 23, (z0 + dw) * S - 1, 10, (x, z) => ((x === 4 || x === 23 || z === z0 * S || z === (z0 + dw) * S - 1) ? C.oliveL : C.oliveDD));   // ray yatağı
    for (let i = 0; i < tubes; i++) {                   // raylarda yatan füzeler
      const zc = z0 + 2 + i * 3;
      v.tubeX(3, 10.5, zc, 5.05, 0.95, (x) => (x === 12 || x === 13 ? C.steelD : C.white));
      v.tubeX(10.5, 11.5, zc, 5.05, 0.8, C.red); v.tubeX(11.5, 12, zc, 5.05, 0.5, C.redD);
      v.tubeX(2, 3, zc, 5.05, 0.95, C.gun);
    }
  }
  return { v, px: 6.5, pz: dw + 2 };
}

function mortarBase(lv) {
  const v = new Vox(18, 18, 5);
  v.box(1, 1, 0, 16, 16, 0, (x, z, y, ix, iz) => (iz % 6 === 0 ? C.plankDD : (Math.floor(iz / 6) % 2 ? C.plank : C.plankD)));
  const ring = (y) => v.box(0, 0, y, 17, 17, y, (x, z, yy, ix, iz, iy) => (x < 3 || x > 14 || z < 3 || z > 14) ? bagSq(x, z, yy, ix, iz, iy) : undefined);
  ring(0); ring(1); if (lv > 0) ring(2);
  v.carve(7, 15, 1, 10, 17, 4);                         // giriş
  v.box(12, 4, 1, 13, 6, 1 + lv, C.oliveD);             // mermi sandığı
  v.fpaintBox(24, 8, 27, 13, (x, z) => (x === 24 || x === 27 || z === 8 || z === 13 ? C.oliveDD : C.olive));
  for (let i = 0; i < 3; i++) { v.fbox(8, 8 + i * 3, 2, 9, 9 + i * 3, 4, C.gunL); v.fset(8, 8 + i * 3, 5, C.yellow); }   // dizili havan mermileri
  if (lv === 2) v.recolor((x, z, y, c) => (y === 0 && BAGS.has(c)) ? (c === C.bagDD ? C.concDD : C.concD) : undefined);
  return { v, mount: 1 };
}
function mortarTurret(lv) {
  const v = new Vox(13, 9, 9);
  const n = lv === 2 ? 2 : 1;
  v.ell(4, 4.5, 3.4, 3.4, 0, 0, C.steelD);
  ringPaint(v, 4, 4.5, 2.4, 3.4, (a) => (Math.floor((a / Math.PI + 1) * 6) % 2 ? C.steel : undefined));
  for (let k = 0; k < n; k++) {
    const z = n === 2 ? 2 + k * 3 : 3, wz = lv === 1 ? 3 : 2, za = z * S, zb = (z + wz) * S - 1;
    for (let i = 0; i < 14; i++) v.fbox(6 + i, za, 2 + i, 8 + i, zb, 3 + i, i >= 12 ? C.steelL : (i % 5 === 4 ? C.steelD : C.gun));   // eğik namlu
    v.fbox(16, za - 1, 0, 17, za - 1, 11, C.steel); v.fbox(16, zb + 1, 0, 17, zb + 1, 11, C.steel);   // iki ayak
  }
  return { v, px: 4, pz: 4.5 };
}

function flameBase(lv) {
  const v = new Vox(18, 18, 7);
  v.ell(9, 9, 8.6, 8.6, 0, 0, C.concD);
  v.ell(9, 9, 7.8, 7.8, 1, 1, (x, z, y, ix, iz) => (hash3(ix, 4, iz) > 0.93 ? C.concD : C.conc));
  ringPaint(v, 9, 9, 5.6, 7.8, (a, r, x, z) => (hash3(x >> 1, 9, z >> 1) + (r - 5.6) * 0.16 > 0.82 ? C.black : (hash3(x, 2, z) > 0.86 ? C.concDD : undefined)));   // yanık izleri
  v.ell(9, 9, 4.2, 4.2, 2, 2, C.steelD);
  ringPaint(v, 9, 9, 3.3, 4.2, (a) => (Math.floor((a / Math.PI + 1) * 8) % 2 ? C.steel : undefined));
  const drum = (cx, cz, hgt) => {                    // yakıt varilleri
    v.ell(cx, cz, 2.3, 2.3, 2, 1 + hgt, (x, z, y, ix, iz, iy) => (iy === 7 ? C.yellow : (iy % 4 === 0 ? C.redD : C.red)));
    v.ell(cx, cz, 1.5, 1.5, 1 + hgt, 1 + hgt, C.redD);
    v.fpaint(Math.floor(cx * S) + 1, Math.floor(cz * S), C.steelLL);
  };
  drum(4.5, 13.5, 4); if (lv > 0) drum(13.5, 13.5, 4); if (lv > 1) drum(4.5, 4.5, 5);
  for (let x = 12; x < 16; x++) v.fpaint(x, 24, C.black);   // hortum
  return { v, mount: 3 };
}
function flameTurret(lv) {
  const v = new Vox(18, 9, 6);
  v.box(3, 2, 0, 8, 6, 2, C.olive); v.box(4, 3, 3, 7, 5, 3, C.oliveL);
  v.round();
  v.ell(3, 4.5, 2.4, 2.4, 1, 4, (x, z, y, ix, iz, iy) => (iy === 7 ? C.white : (iy % 4 === 1 ? C.redD : C.red)));   // basınç tankı
  v.dome(3, 4.5, 4.9, 1.9, 1.9, 0.9, C.redD);
  v.fpaint(6, 9, C.steelLL);
  v.box(8, 2, 0, 8, 6, 3, C.oliveD);                 // kalkan
  v.fmap(17, 4, 0, 17, 13, 7, C.olive);
  const tip = 13 + lv;
  for (const z of lv === 2 ? [3, 5] : [4]) {
    v.tubeX(9, tip + 1, z + 0.5, 1.5, 0.6, C.gun);
    v.tubeX(tip - 1, tip + 1, z + 0.5, 1.5, 0.85, (x) => (x % 2 ? C.steelD : C.steel));   // ısı kalkanı
    v.fbox((tip + 1) * S, z * S, 3, (tip + 1) * S + 1, z * S + 1, 3, C.yellow);            // pilot alevi
    v.fset((tip + 1) * S, z * S, 4, C.glow);
  }
  v.fpaintBox(9, 7, 14, 10, (x, z) => ((x + z) % 4 === 0 ? C.oliveDD : undefined));
  return { v, px: 5, pz: 4.5 };
}

function laserBase(lv) {
  const v = new Vox(18, 18, 8);
  v.box(1, 1, 0, 16, 16, 1, (x, z, y, ix, iz) => (y ? ((ix % 6 === 2 || iz % 6 === 2) ? C.steelD : C.steel) : C.steelD));
  v.round(0, 3);
  v.fpaintBox(3, 3, 32, 32, (x, z) => (((x === 3 || x === 32) && (z + 1) % 4 < 2) || ((z === 3 || z === 32) && (x + 1) % 4 < 2) ? C.yellow : undefined));   // kenar ikaz çizgisi
  v.ell(9, 9, 5, 5, 2, 2, C.steelD);
  v.ell(9, 9, 3.4, 3.4, 3, 5, (x, z, y, ix, iz, iy) => (iy === 9 ? C.cyan : (iy === 8 || iy === 10 ? C.blueD : C.steelL)));
  ringPaint(v, 9, 9, 3.6, 5, (a) => (Math.floor((a / Math.PI + 1) * 10) % 2 ? C.steel : undefined));
  const cell = (x, z) => {                           // güç hücreleri
    v.box(x, z, 2, x + 2, z + 2, 3 + lv, C.oliveD); v.box(x, z, 4 + lv, x + 2, z + 2, 4 + lv, C.blueD);
    v.fpaintBox(x * S + 1, z * S + 1, x * S + 4, z * S + 4, (ix, iz) => ((ix + iz) % 2 ? C.cyan : C.white));
    v.fmap(x * S, z * S, 6, x * S + 5, z * S + 5, 6, C.oliveDD);
  };
  cell(2, 2); if (lv > 0) cell(13, 13); if (lv > 1) { cell(2, 13); cell(13, 2); }
  return { v, mount: 6 };
}
function laserTurret(lv) {
  const L = 14 + lv * 2;
  const v = new Vox(L + 2, 9, 6);
  v.box(2, 2, 0, 9, 6, 0, C.steelD); v.box(2, 2, 1, 9, 6, 3, C.white);
  v.box(3, 3, 4, 8, 5, 4, C.steelL);
  v.round();
  v.fmap(4, 4, 4, 19, 13, 4, C.steelL);              // gövde dikişi
  v.fpaintBox(10, 7, 13, 10, (x, z) => (x === 10 || x === 13 || z === 7 || z === 10 ? C.redD : C.red));
  v.fpaint(15, 7, C.cyan); v.fpaint(15, 10, C.cyan);
  v.tubeX(10, L, 4.5, 2, 1.15, C.steel);             // namlu ve soğutma halkaları
  for (let x = 11; x < L - 1; x += 2) v.tubeX(x, x + 0.5, 4.5, 2, 1.6, C.steelD);
  v.tubeX(L, L + 1, 4.5, 2, 1.3, C.red); v.tubeX(L + 0.5, L + 1, 4.5, 2, 0.6, C.cyan);   // mercek
  if (lv > 0) { v.box(4, 1, 1, 8, 1, 2, C.steelD); v.box(4, 7, 1, 8, 7, 2, C.steelD); v.fpaintBox(8, 2, 17, 3, (x) => (x % 3 === 0 ? C.cyan : undefined)); v.fpaintBox(8, 14, 17, 15, (x) => (x % 3 === 0 ? C.cyan : undefined)); }
  if (lv > 1) { v.box(1, 3, 1, 1, 5, 4, C.blue); v.box(4, 4, 5, 6, 4, 5, C.cyan); }
  return { v, px: 5.5, pz: 4.5 };
}

function empBase(lv) {
  const v = new Vox(18, 18, 12);
  v.ell(9, 9, 8.6, 8.6, 0, 0, C.steelD);
  v.ell(9, 9, 7.4, 7.4, 1, 1, (x, z, y, ix, iz) => (hash3(ix, 6, iz) > 0.93 ? C.concD : C.conc));
  ringPaint(v, 9, 9, 6.6, 7.4, (a) => (Math.floor((a / Math.PI + 1) * 16) % 2 ? C.concD : undefined));
  v.ell(9, 9, 4.4, 4.4, 2, 2, C.steel);
  ringPaint(v, 9, 9, 3.4, 4.4, (a) => (Math.floor((a / Math.PI + 1) * 6) % 2 ? C.steelD : undefined));
  const top = 7 + lv;
  v.ell(9, 9, 1.15, 1.15, 3, top, C.steelL);         // direk
  for (let y = 3; y < top; y += 2) v.ell(9, 9, 2.6, 2.6, y, y, (x, z, yy, ix, iz, iy) => ((ix + iz) % 3 === 0 ? C.copperD : (iy % 2 ? C.copperL : C.copper)));   // bakır sargılar
  for (const [x, z] of [[3, 3], [14, 3], [3, 14], [14, 14]].slice(0, 2 + lv)) {      // topraklama kazıkları ve kabloları
    v.box(x, z, 2, x, z, 4, C.steelD); v.set(x, z, 5, C.cyan);
    for (let i = 1; i < 9; i++) v.fpaint(Math.round((x + 0.5 + (9 - x - 0.5) * i / 12) * S), Math.round((z + 0.5 + (9 - z - 0.5) * i / 12) * S), C.black);
  }
  return { v, mount: top + 1 };
}
function empTurret(lv) {
  const v = new Vox(16, 16, 4);
  v.fbox(2, 15, 2, 29, 16, 3, C.steelL); v.fbox(15, 2, 2, 16, 29, 3, C.steelL);       // kollar
  for (const [x, z] of [[1, 8], [15, 8], [8, 1], [8, 15]]) v.dome(x, z, 1.2, 1.15, 1.15, 1.2 + (lv > 0 ? 0.5 : 0), (a, b, c, ix, iz, iy) => (iy > 2 ? C.cyan : C.blue));
  if (lv > 1) for (let i = 5; i < 27; i++) { v.fset(i, i, 2, C.steel); v.fset(i, 31 - i, 2, C.steel); }
  v.dome(8, 8, 1.3, 2.8, 2.8, 1.9, (a, b, c, ix, iz, iy) => (iy % 2 ? C.blue : C.blueD));
  v.dome(8, 8, 3.1, 1.5, 1.5, 0.9, C.cyan);
  return { v, px: 8, pz: 8 };
}

// Döner top: çelik platformda altı namlulu döner top; yanında mermi tamburu
function gatlingBase(lv) {
  const v = new Vox(18, 18, 5);
  v.ell(9, 9, 8.7, 8.7, 0, 1, (x, z, y) => (y ? C.steel : C.steelD));
  v.ell(9, 9, 6.8, 6.8, 2, 3, C.oliveD);
  v.ell(9, 9, 4.6, 4.6, 4, 4, C.steelD);
  ringPaint(v, 9, 9, 7.0, 8.7, (a) => (Math.floor((a / Math.PI + 1) * 9) % 2 ? C.yellow : C.black));      // tehlike şeridi
  ringPaint(v, 9, 9, 4.8, 6.8, (a, r, x, z) => (Math.abs((((a / Math.PI + 1) * 6) % 1) - 0.5) > 0.42 ? C.oliveDD : (hash3(x, 9, z) > 0.95 ? C.oliveDD : undefined)));
  for (let i = 0; i < 1 + lv; i++) {                    // mermi sandıkları
    const a = Math.PI * 0.75 + i * Math.PI / 2, x = Math.round(9 + Math.cos(a) * 6.3 - 1), z = Math.round(9 + Math.sin(a) * 6.3 - 1);
    v.box(x, z, 2, x + 1, z + 1, 4, C.olive);
    v.fpaintBox(x * S, z * S, x * S + 3, z * S + 3, (ix, iz) => ((ix + iz) % 3 === 0 ? C.brass : (ix % 2 ? C.oliveD : undefined)));
  }
  return { v, mount: 5 };
}
function gatlingTurret(lv) {
  const L = 19 + lv * 2;
  const v = new Vox(L + 3, 14, 6);
  v.box(2, 4, 0, 9, 9, 3, (x, z, y, ix, iz, iy) => (iy === 7 ? C.oliveL : (ix % 6 === 0 ? C.oliveD : C.olive)));      // gövde
  v.box(3, 5, 4, 7, 8, 4, C.oliveD);
  hatch(v, 5, 7, 1.3, C.oliveDD, C.oliveD);
  v.tubeX(3, 8, 2.6, 1.6, 1.5, (x) => (x % 4 === 0 ? C.brass : C.gun));                    // mermi tamburu
  v.fbox(16, 6, 3, 19, 8, 5, C.brass);                                                     // besleme oluğu
  if (lv > 0) { v.tubeX(3, 8, 11.4, 1.6, 1.5, (x) => (x % 4 === 0 ? C.brass : C.gun)); v.fbox(16, 19, 3, 19, 21, 5, C.brass); }
  v.box(8, 5, 0, 10, 8, 3, C.steelD);                                                      // dişli kutusu
  v.tubeX(9, L, 7, 2, 1.55, (x, z, y) => ((z + y) % 2 ? C.gun : C.gunL));                  // namlu demeti
  for (const x of [11, Math.round((11 + L) / 2), L - 1]) v.tubeX(x, x + 0.5, 7, 2, 1.95, C.steelD);    // kelepçe halkaları
  v.tubeX(L, L + 0.5, 7, 2, 1.55, (x, z, y, r) => (r < 0.55 ? C.steelD : ((z + y) % 2 ? C.black : C.gunL)));   // namlu ağızları
  if (lv === 2) { v.box(10, 3, 0, 10, 4, 4, C.oliveD); v.box(10, 9, 0, 10, 10, 4, C.oliveD); v.box(3, 6, 5, 4, 7, 5, C.yellow); }   // kalkan kanatları
  return { v, px: 6, pz: 7 };
}

// Obüs: beton yuva üstünde uzun namlulu ağır top; arkada iki ayaklı kundak
function howitzerBase(lv) {
  const v = new Vox(18, 18, 4);
  v.box(0, 0, 0, 17, 17, 0, (x, z, y, ix, iz) => ((ix % 12 === 0 || iz % 12 === 0) ? C.concDD : C.concD));
  v.ell(9, 9, 8.3, 8.3, 1, 1, C.conc);
  v.ell(9, 9, 5.6, 5.6, 2, 2, C.steelD);
  v.ell(9, 9, 3.8, 3.8, 3, 3, C.steel);
  ringPaint(v, 9, 9, 6.3, 8.3, (a) => (Math.floor((a / Math.PI + 1) * 18) % 2 ? C.concL : undefined));     // açı cetveli
  ringPaint(v, 9, 9, 4.0, 5.6, (a) => (Math.floor((a / Math.PI + 1) * 8) % 2 ? C.gun : undefined));
  for (let i = 0; i < 2 + lv; i++) { v.fbox(3 + i * 3, 31, 2, 4 + i * 3, 32, 6, C.oliveD); v.fbox(3 + i * 3, 31, 7, 4 + i * 3, 32, 7, C.yellow); }   // dizili mermiler
  if (lv > 0) for (const [x, z] of [[0, 0], [15, 0]]) v.box(x, z, 1, x + 2, z + 1, lv, bagSq);            // kum torbaları
  return { v, mount: 4 };
}
function howitzerTurret(lv) {
  const L = 27 + lv * 2;
  const v = new Vox(L + 3, 14, 7);
  for (let i = 0; i < 9; i++) { v.fbox(9 - i, 9 - i, 0, 11 - i, 11 - i, 2, C.oliveD); v.fbox(9 - i, 16 + i, 0, 11 - i, 18 + i, 2, C.oliveD); }   // kundak ayakları
  v.fbox(0, 0, 0, 2, 4, 3, C.steelD); v.fbox(0, 23, 0, 2, 27, 3, C.steelD);                 // toprağa gömülen küreklerin ucu
  v.box(4, 4, 0, 10, 9, 2, (x, z, y, ix) => (ix % 6 === 0 ? C.oliveD : C.olive));           // beşik
  v.box(10, 2, 0, 10, 11, 5, C.oliveD);                                                    // kalkan
  v.fmap(22, 4, 0, 22, 23, 11, (cur, x, z, y) => ((z % 6 === 0 || y === 11) ? C.oliveDD : C.olive));
  v.tubeX(4, 11, 7, 3, 1.9, (x) => (x % 4 === 0 ? C.steelD : C.gunL));                      // kama ve geri tepme yatağı
  v.tubeX(10, L + 1, 7, 3, 1.25, (x) => (x % 16 === 0 ? C.gunL : C.gun));                   // namlu
  v.tubeX(12, 18, 7, 5, 0.6, C.steelL);                                                     // geri tepme silindiri
  v.tubeX(L - 2, L + 2, 7, 3, 1.75, (x) => (x % 3 === 0 ? C.black : C.gunL));               // ağız freni
  hatch(v, 6, 5, 1.1, C.oliveDD, C.oliveD);
  if (lv > 0) { v.box(5, 10, 0, 8, 11, 2, C.oliveD); v.fpaintBox(10, 20, 17, 23, (x) => (x % 3 === 0 ? C.brass : undefined)); }      // mermi tablası
  if (lv === 2) { v.box(10, 1, 0, 10, 12, 5, C.oliveD); v.fmap(22, 2, 0, 22, 25, 11, (cur, x, z, y) => ((z % 6 === 0 || y === 11) ? C.oliveDD : C.olive)); v.tubeX(18, 20, 7, 3, 1.6, C.oliveD); }
  return { v, px: 7, pz: 7 };
}

// İHA rampası: iniş çemberli çelik pist, kumanda kabini; üstünde eğik fırlatma rayında bekleyen kanatlı İHA
function droneBase(lv) {
  const v = new Vox(18, 18, 5);
  v.box(1, 1, 0, 16, 16, 1, (x, z, y, ix, iz) => (y ? ((ix % 8 === 0 || iz % 8 === 0) ? C.gun : C.steelD) : C.gun));
  for (const [x, z] of [[1, 1], [16, 1], [1, 16], [16, 16]]) v.fpaintBox(x * S, z * S, x * S + 1, z * S + 1, C.cyan);     // köşe ışıkları
  ringPaint(v, 9, 9, 5.4, 6.3, (a) => (Math.floor((a / Math.PI + 1) * 6) % 2 ? C.yellow : C.steelL));          // iniş çemberi
  v.ell(9, 9, 3.2, 3.2, 2, 3, C.steel);
  ringPaint(v, 9, 9, 2.2, 3.2, (a) => (Math.floor((a / Math.PI + 1) * 8) % 2 ? C.steelL : undefined));
  v.box(2, 12, 2, 5, 15, 3 + Math.min(1, lv), C.oliveD);                                    // kumanda kabini
  v.fpaintBox(5, 25, 10, 30, (x, z) => ((x + z) % 2 ? C.glass : C.glassD));
  v.fbox(11, 31, 4, 11, 31, 9, C.steelL); v.fset(11, 31, 9, C.red);                         // anten
  if (lv > 0) { v.dome(14, 3, 2.4, 1.7, 1.7, 0.9, C.steelLL); v.fbox(28, 6, 4, 28, 6, 6, C.steelD); }       // uydu çanağı
  return { v, mount: 4 };
}
function droneWings(v, x0, x1, cz, y, back) {
  for (let x = x0; x <= x1; x++) {
    const hs = Math.round((x1 - x) * back) + 1;
    v.fbox(x, cz - hs, y, x, cz + hs - 1, y, x % 5 === 0 ? C.steelD : C.steelL);
  }
}
function droneTurret(lv) {
  const v = new Vox(17, 16, 8);
  v.box(5, 6, 0, 8, 9, 1, C.steelD);                                                        // döner tabla
  for (let i = 0; i < 22; i++) { const y = 2 + Math.floor(i * 0.28); v.fbox(6 + i, 13, y, 7 + i, 14, y + 1, C.steel); v.fbox(6 + i, 17, y, 7 + i, 18, y + 1, C.steel); }   // eğik ray
  for (const i of [2, 10, 19]) { const y = 2 + Math.floor(i * 0.28); v.fbox(6 + i, 13, 0, 6 + i, 18, y, C.steelD); }     // ray ayakları
  v.tubeX(4, 12.5, 8, 5.2, 0.85, (x) => (x % 7 === 0 ? C.steelD : C.steelLL));               // İHA gövdesi
  v.tubeX(12.5, 13.5, 8, 5.2, 0.6, C.red);                                                   // savaş başlığı
  droneWings(v, 9, 21, 16, 10, 0.62);
  v.fbox(8, 15, 11, 10, 16, 13, C.steelD);                                                   // dik kuyruk
  v.fbox(7, 13, 9, 7, 18, 11, C.gun);                                                        // itici pervane
  if (lv > 0) { v.fpaintBox(10, 9, 11, 10, C.red); v.fpaintBox(10, 21, 11, 22, C.red); }     // kanat ucu işaretleri
  if (lv === 2) { v.tubeX(5, 9, 6, 4.2, 0.45, C.gun); v.tubeX(5, 9, 10, 4.2, 0.45, C.gun); } // kanat altı yükü
  return { v, px: 6.5, pz: 8 };
}
function droneProj() {
  const v = new Vox(8, 8, 3);
  v.tubeX(1, 7, 4, 1.4, 0.6, C.steelLL); v.tubeX(7, 8, 4, 1.4, 0.45, C.red);
  droneWings(v, 3, 12, 8, 3, 0.7);
  v.fbox(2, 7, 4, 4, 8, 5, C.steelD);
  return { v };
}

// ---------------- düşman araçları ----------------
// Tekerler: yandan bakınca daire, göbeği çelik.
// Ray topu: çelik platform üstünde güç bloğu ve bobinlerle sarılı çift ray
function railBase(lv) {
  const v = new Vox(18, 18, 5);
  v.ell(9, 9, 8.6, 8.6, 0, 1, (x, z, y) => (y ? C.steel : C.steelD));
  v.ell(9, 9, 6.4, 6.4, 2, 3, C.steelD);
  v.ell(9, 9, 4.2, 4.2, 4, 4, C.steelL);
  ringPaint(v, 9, 9, 6.7, 8.6, (a) => (Math.floor((a / Math.PI + 1) * 10) % 2 ? C.blueD : undefined));      // mavi şerit
  ringPaint(v, 9, 9, 4.4, 6.4, (a, r, x, z) => (Math.abs((((a / Math.PI + 1) * 3) % 1) - 0.5) > 0.44 ? C.gun : (hash3(x, 4, z) > 0.94 ? C.gun : undefined)));
  for (let i = 0; i < 2 + lv; i++) {                    // kondansatör kutuları
    const a = Math.PI * 0.75 + i * Math.PI / 2, x = Math.round(9 + Math.cos(a) * 6.6 - 1), z = Math.round(9 + Math.sin(a) * 6.6 - 1);
    v.box(x, z, 2, x + 1, z + 1, 3, C.blueD);
    v.fpaintBox(x * S, z * S, x * S + 3, z * S + 3, (ix, iz) => ((ix + iz) % 3 === 0 ? C.cyan : (ix % 2 ? C.blue : undefined)));
  }
  return { v, mount: 5 };
}
function railTurret(lv) {
  const L = 25 + lv * 2;
  const v = new Vox(L + 2, 12, 6);
  v.box(1, 2, 0, 9, 9, 3, (x, z, y, ix, iz, iy) => (iy === 7 ? C.steelL : (ix % 6 === 0 ? C.steelD : C.steel)));   // güç bloğu
  v.box(2, 3, 4, 7, 8, 4, C.steelD);
  v.fpaintBox(5, 7, 14, 8, C.cyan); v.fpaintBox(5, 15, 14, 16, C.cyan);         // soğutma şeritleri
  hatch(v, 4.5, 6, 1.3, C.gun, C.steelD);
  for (const z of [4, 7]) v.box(9, z, 1, L, z, 2, (x, z2, y, ix) => (ix % 8 === 0 ? C.steelD : C.gun));   // raylar
  v.box(9, 5, 1, L - 1, 6, 1, C.blueD);                                        // ray yatağı
  v.fpaintBox(20, 10, L * S - 2, 13, (ix) => (ix % 6 < 3 ? C.cyan : C.blue));
  for (let x = 11; x < L - 1; x += 3) v.box(x, 3, 0, x, 8, 3, (xx, z, y, ix, iz, iy) => ((iz + iy) % 2 ? C.copper : C.copperD));   // bobinler
  for (let x = 11; x < L - 1; x += 3) v.fpaintBox(x * S, 6, x * S + 1, 17, (ix, iz) => (iz % 3 === 0 ? C.copperL : undefined));
  for (const z of [3, 8]) v.box(L, z, 0, L + 1, z, 3, C.steelL);                // namlu ağzı çatalı
  if (lv > 0) { v.box(2, 1, 0, 8, 1, 3, C.steelD); v.box(2, 10, 0, 8, 10, 3, C.steelD); v.fpaintBox(4, 2, 17, 3, (x) => (x % 4 === 0 ? C.gun : undefined)); v.fpaintBox(4, 20, 17, 21, (x) => (x % 4 === 0 ? C.gun : undefined)); }
  if (lv === 2) { v.box(3, 4, 5, 6, 7, 5, C.blueD); v.fpaintBox(7, 9, 12, 14, (ix, iz) => ((ix + iz) % 2 ? C.cyan : C.blue)); v.box(0, 4, 0, 0, 7, 2, C.yellow); }
  return { v, px: 5.5, pz: 6 };
}

// Salvo roketatar: destek ayaklı araç şasisi üstünde çok kovanlı roket bloğu
function salvoBase(lv) {
  const v = new Vox(18, 18, 6);
  v.box(1, 2, 0, 16, 15, 1, (x, z, y, ix, iz) => (y ? ((ix % 6 === 0 || iz % 6 === 0) ? C.oliveDD : C.oliveD) : C.steelD));
  for (const [x, z] of [[0, 1], [16, 1], [0, 15], [16, 15]]) {                  // destek ayakları
    v.box(x, z, 0, x + 1, z + 1, 1, C.steelD);
    v.fpaintBox(x * S, z * S, x * S + 3, z * S + 3, (ix, iz) => (((ix + iz) >> 1) % 2 ? C.yellow : C.black));
  }
  v.ell(9, 9, 5, 5, 2, 3, C.steelD);
  v.ell(9, 9, 3.4, 3.4, 4, 5, C.steel);
  ringPaint(v, 9, 9, 3.6, 5, (a) => (Math.floor((a / Math.PI + 1) * 8) % 2 ? C.steelL : undefined));     // dişli halka
  v.box(2, 4, 2, 3, 7, 2 + Math.min(1, lv), C.olive); v.fpaintBox(4, 8, 7, 15, (x, z) => (z % 2 ? C.oliveDD : undefined));   // jeneratör
  if (lv > 0) { v.box(13, 11, 2, 15, 13, 2, C.oliveDD); v.fpaint(28, 24, C.red); v.fpaint(30, 26, C.cyan); }
  return { v, mount: 6 };
}
function salvoTurret(lv) {
  const cols = 3 + lv, rows = lv > 1 ? 3 : 2, dw = cols * 2 + 1, h = rows * 2;
  const v = new Vox(15, dw + 2, h + 3);
  const zc = (dw + 2) / 2;
  v.box(4, Math.floor(zc) - 2, 0, 9, Math.floor(zc) + 1, 1, C.steelD);            // beşik
  v.box(1, 1, 1, 12, dw, h + 1, (x, z, y, ix, iz, iy) => (iy === (h + 1) * S + 1 ? ((ix % 8 === 0 || iz % 4 === 2) ? C.oliveDD : C.oliveD) : (ix % 8 === 0 ? C.oliveD : C.olive)));   // kovan bloğu
  // ön yüzde roket ağızları: her kovan 2x2 birim, ortasında roketin kızıl burnu
  v.fmap(24, 2, 2, 25, dw * S + 1, (h + 1) * S + 1, (cur, x, z, y) => {
    const cz = (z - 3) % 4, cy = (y - 3) % 4;
    if (cz < 0 || cy < 0) return C.oliveDD;
    if (cz < 2 && cy < 2) return x === 25 ? C.red : C.gun;
    return C.oliveDD;
  });
  // arka yüzde egzoz ızgarası
  v.fmap(2, 2, 2, 2, dw * S + 1, (h + 1) * S + 1, (cur, x, z, y) => ((z + y) % 2 ? C.gun : C.steelD));
  v.box(5, 0, 2, 8, 0, h, C.oliveD); v.box(5, dw + 1, 2, 8, dw + 1, h, C.oliveD);   // yan kollar
  if (lv > 0) v.box(2, 1, h + 2, 4, dw, h + 2, C.oliveD);                          // üst zırh
  if (lv === 2) v.fpaintBox(5, 3, 8, dw * S, (x, z) => (z % 4 < 2 ? C.yellow : C.black));
  return { v, px: 6.5, pz: zc };
}

function wheels(v, xs, z0, z1, r = 1.5) {
  for (const x of xs) for (const z of [z0, z1]) v.tubeZ(z, z + 1, x + 1.5, r, r, (ix, iz, iy, rr) => (rr < r * 0.3 ? C.steelL : rr < r * 0.6 ? C.steelD : C.rubber));
}
function infantry() {
  const v = new Vox(6, 5, 8);
  for (const z of [2, 6]) { v.fbox(4, z, 0, 6, z + 1, 1, C.enDD); v.fbox(4, z, 2, 5, z + 1, 5, C.en); }   // postal ve bacaklar
  v.fbox(3, 2, 6, 6, 7, 10, C.enL);                   // gövde
  v.fmap(3, 2, 7, 6, 7, 7, C.enDD);                   // palaska
  v.fbox(6, 3, 9, 6, 6, 10, C.enLL);                  // göğüs
  v.fbox(1, 3, 6, 2, 6, 10, C.oliveD);                // sırt çantası
  v.fbox(1, 3, 11, 2, 6, 11, C.canvasL);              // dürülü battaniye
  v.fbox(4, 1, 7, 5, 1, 10, C.en); v.fbox(4, 8, 7, 5, 8, 10, C.en);   // kollar
  v.fset(5, 1, 6, C.skin); v.fbox(6, 8, 8, 7, 8, 9, C.skin);          // eller
  v.fbox(4, 3, 11, 6, 6, 12, C.skin); v.fbox(4, 3, 11, 4, 6, 12, C.enD);   // baş ve ense
  v.fbox(3, 2, 13, 7, 7, 13, C.enD); v.fbox(3, 3, 14, 6, 6, 14, C.en); v.fbox(4, 4, 15, 5, 5, 15, C.enL);   // miğfer
  v.fbox(5, 8, 9, 11, 8, 9, C.gun); v.fbox(5, 8, 8, 6, 8, 8, C.plank);   // tüfek
  return { v, px: 2.5, pz: 2.5 };
}
function jeep() {
  const v = new Vox(17, 11, 8);
  wheels(v, [2, 11], 0, 10);
  v.box(1, 1, 1, 15, 9, 3, C.en);
  v.box(11, 1, 4, 15, 9, 4, C.enL);                       // kaput
  v.box(10, 1, 4, 10, 9, 6, C.glass);
  v.box(1, 1, 4, 4, 9, 4, C.enD);
  v.round();
  v.fmap(20, 2, 8, 21, 19, 13, (c, x, z, y) => (z < 4 || z > 17 || y > 12 ? C.enDD : (x === 21 ? C.glassL : C.glass)));   // cam çerçevesi
  v.fpaintBox(24, 5, 29, 16, (x, z) => (x % 2 === 0 && z > 6 && z < 15 ? C.enD : undefined));   // kaput ızgarası
  v.fpaintBox(22, 10, 31, 11, C.stripe);
  v.fbox(31, 3, 5, 31, 4, 6, C.glow); v.fbox(31, 17, 5, 31, 18, 6, C.glow);   // farlar
  v.fbox(32, 3, 2, 32, 18, 3, C.steelD);                  // tampon
  v.box(6, 2, 3, 8, 3, 5, C.enDD); v.box(6, 7, 3, 8, 8, 5, C.enDD);  // koltuklar
  v.dome(7.5, 3, 6.3, 1, 1, 0.9, C.enD); v.dome(7.5, 8, 6.3, 1, 1, 0.9, C.enD);   // miğferler
  v.fbox(7, 10, 10, 7, 11, 15, C.gun); v.tubeX(3.5, 7.5, 5.5, 7.5, 0.5, C.gun);   // arkadaki makineli
  v.tubeX(0, 1, 5.5, 3.2, 1.6, (x, z, y, r) => (r < 0.6 ? C.steelD : C.rubber));  // yedek lastik
  v.fpaintBox(3, 4, 8, 17, (x, z) => (z % 4 === 0 ? C.enDD : undefined));         // kasa tabanı
  return { v };
}
function truck() {
  const v = new Vox(25, 12, 11);
  const cv = (ix) => (ix % 8 === 0 ? C.canvasD : ix % 8 === 1 ? C.canvasL : C.canvas);
  wheels(v, [2, 7, 18], 0, 11);
  v.tubeX(1, 17, 6, 6, 5, (x) => cv(x));                  // branda kemeri
  v.box(1, 1, 4, 16, 10, 6, (x, z, y, ix) => cv(ix));
  v.box(1, 1, 1, 23, 10, 3, C.enDD);
  v.box(18, 1, 4, 23, 10, 7, C.en);
  v.box(18, 2, 8, 22, 9, 8, C.enL);
  v.round();
  v.box(23, 2, 5, 23, 9, 6, C.glass);
  v.fmap(46, 4, 10, 47, 19, 13, (c, x, z, y) => (z === 11 || z === 12 || y === 13 ? C.enDD : (y === 12 ? C.glassL : C.glass)));
  v.fbox(38, 2, 10, 44, 2, 13, C.glassD); v.fbox(38, 21, 10, 44, 21, 13, C.glassD);   // yan camlar
  v.fbox(47, 3, 8, 47, 5, 9, C.glow); v.fbox(47, 18, 8, 47, 20, 9, C.glow);
  v.fbox(48, 2, 2, 49, 21, 4, C.steelD);
  v.fpaintBox(38, 10, 43, 13, C.stripe);
  v.fmap(2, 2, 8, 2, 21, 13, (c, x, z) => (z % 4 < 2 ? C.canvasD : c));          // arka perde
  v.fmap(2, 2, 2, 33, 2, 7, (c, x, z, y) => (y === 7 ? C.en : undefined)); v.fmap(2, 21, 2, 33, 21, 7, (c, x, z, y) => (y === 7 ? C.en : undefined));   // kasa kenarı
  return { v };
}
function apc() {
  const v = new Vox(23, 13, 9);
  wheels(v, [2, 7, 13, 18], 0, 12);
  v.box(1, 1, 1, 21, 11, 5, C.en);
  v.box(1, 1, 1, 21, 1, 2, C.enD); v.box(1, 11, 1, 21, 11, 2, C.enD);
  for (let x = 37; x <= 43; x++) v.fbox(x, 2, 12 - (x - 36), x, 23, 11, -1);          // eğimli ön zırh
  v.fpaintBox(37, 2, 43, 23, C.enL);
  v.box(3, 2, 6, 16, 10, 6, C.enL);
  v.round();
  v.dome(11, 6.5, 6.9, 3.2, 3.2, 1.9, C.enD);            // taret
  v.tubeX(13, 19.5, 6.5, 7.4, 0.5, C.gun); v.tubeX(18.5, 19.5, 6.5, 7.4, 0.75, C.gunL);
  hatch(v, 5.5, 4.2, 1.4, C.enDD, C.en); hatch(v, 5.5, 8.8, 1.4, C.enDD, C.en);
  v.fbox(34, 4, 12, 34, 21, 13, C.stripe);
  v.fbox(12, 1, 6, 20, 1, 9, C.enDD); v.fbox(12, 24, 6, 20, 24, 9, C.enDD);          // yan sandıklar
  v.fset(43, 4, 4, C.glow); v.fset(43, 21, 4, C.glow);
  v.fbox(8, 20, 14, 8, 20, 17, C.gun);                    // anten
  v.fpaintBox(6, 12, 11, 13, (x) => (x % 2 ? C.enDD : undefined));   // motor ızgarası
  return { v };
}
function mlrsBody() {
  const v = new Vox(25, 12, 8);
  wheels(v, [2, 7, 18], 0, 11);
  v.box(1, 1, 1, 23, 10, 3, C.enDD);
  v.box(18, 1, 4, 23, 10, 6, C.en); v.box(18, 2, 7, 22, 9, 7, C.enL);
  v.round();
  v.box(23, 2, 5, 23, 9, 5, C.glass);
  v.fmap(46, 4, 10, 47, 19, 11, (c, x, z) => (z === 11 || z === 12 ? C.enDD : undefined));
  v.fbox(38, 2, 10, 44, 2, 11, C.glassD); v.fbox(38, 21, 10, 44, 21, 11, C.glassD);
  v.fbox(47, 3, 8, 47, 5, 9, C.glow); v.fbox(47, 18, 8, 47, 20, 9, C.glow);
  v.fbox(48, 2, 2, 49, 21, 4, C.steelD);
  v.box(1, 1, 4, 16, 10, 4, C.enD);                   // kasa
  v.fpaintBox(2, 2, 33, 21, (x, z) => (x % 6 === 0 || z === 2 || z === 21 ? C.enDD : undefined));
  v.box(1, 1, 5, 1, 10, 5, C.enDD); v.box(16, 1, 5, 16, 10, 5, C.enDD);
  v.fpaintBox(38, 10, 43, 13, C.stripe);
  return { v, mount: 5 };
}
function mlrsTurret() {
  const v = new Vox(15, 10, 5);
  v.box(1, 1, 0, 12, 8, 3, C.enL); v.box(1, 1, 4, 12, 8, 4, C.en);
  v.box(13, 1, 0, 13, 8, 4, (x, z, y, ix, iz, iy) => (((iz + 1) % 4 < 2 && (iy + 1) % 4 < 2) ? C.red : (ix % 2 ? C.gun : C.gunL)));   // roket tüpleri
  v.fpaintBox(2, 2, 25, 17, (x, z) => ((z + 1) % 4 === 0 ? C.enD : (x % 8 === 0 ? C.enD : undefined)));   // tüp sırtları
  v.box(0, 2, 0, 0, 7, 3, C.enDD);
  v.fpaintBox(6, 4, 9, 15, C.stripe);
  return { v, px: 6, pz: 5 };
}
function tankHull(big) {
  const s = big ? 1 : 0, w = 24 + s * 10, d = 14 + s * 6, hh = 6 + s * 2, tw = 3 + s;
  const v = new Vox(w, d, hh);
  const yT = (3 + s) * S + S - 1;
  const tr = (x, z, y, ix, iz, iy) => (iy === yT ? (ix % 4 < 2 ? C.trackL : C.track) : (iy === 0 && ix % 4 < 2 ? C.trackL : C.track));
  v.box(0, 0, 0, w - 1, tw - 1, 3 + s, tr); v.box(0, d - tw, 0, w - 1, d - 1, 3 + s, tr);
  for (const [za, zb] of [[0, tw * S - 1], [(d - tw) * S, d * S - 1]]) {
    for (let k = 0; k < 4; k++) for (const x of [k, v.W - 1 - k]) { v.fbox(x, za, yT - (3 - k), x, zb, yT, -1); if (k < 2) v.fbox(x, za, 0, x, zb, 1 - k, -1); }   // palet uçları yuvarlak
  }
  for (let cx = 2.6; cx < w - 2; cx += 3.3 + s * 0.6) for (const z of [0, d - 0.5]) v.tubeZ(z, z + 0.5, cx, 1.6 + s * 0.4, 1.3 + s * 0.35, (ix, iz, iy, r) => (r < 0.5 ? C.steelLL : C.steelD));   // yol tekerleri
  v.box(1, tw, 1, w - 2, d - tw - 1, hh - 2, C.en);
  v.box(2, tw - 1, hh - 2, w - 3, d - tw, hh - 2, C.enD);          // çamurluk
  v.box(3, tw, hh - 1, w - 6, d - tw - 1, hh - 1, C.en);
  for (let j = 0; j < 6; j++) { const x = (w - 4) * S + j, cut = Math.round((j + 1) * 0.7), yt = (hh - 2) * S + 1; v.fbox(x, tw * S, yt - cut + 1, x, (d - tw) * S - 1, yt, -1); }   // eğimli ön zırh
  v.fpaintBox((w - 4) * S, tw * S, (w - 1) * S - 1, (d - tw) * S - 1, C.enL);
  v.fpaintBox(6, (tw + 1) * S, (7 + s * 2) * S, (d - tw - 1) * S - 1, (x, z) => (x % 2 === 0 ? C.enDD : undefined));   // motor ızgarası
  v.box(w - 7, tw, hh - 1, w - 7, d - tw - 1, hh - 1, C.stripe);
  v.tubeZ(tw + 0.5, d - tw - 0.5, 1.9, hh - 0.9, 0.95, (ix, iz) => (iz % 6 === 0 ? C.enDD : C.enD));   // arkadaki yakıt varili
  v.fset((w - 2) * S, tw * S + 1, (hh - 2) * S - 2, C.glow); v.fset((w - 2) * S, (d - tw) * S - 2, (hh - 2) * S - 2, C.glow);
  v.fpaintBox(4 * S, (tw - 1) * S, (w - 4) * S, (tw - 1) * S + 1, (x) => (x % 10 === 0 ? C.enDD : undefined));   // çamurluk bölmeleri
  v.fpaintBox(4 * S, (d - tw) * S, (w - 4) * S, (d - tw) * S + 1, (x) => (x % 10 === 0 ? C.enDD : undefined));
  if (big) { v.box(2, tw - 1, hh - 2, 8, tw - 1, hh - 1, C.enDD); v.box(2, d - tw, hh - 2, 8, d - tw, hh - 1, C.enDD); }
  return { v, mount: hh };
}
function tankTurret(big) {
  const s = big ? 1 : 0;
  const v = new Vox(23 + s * 9, 10 + s * 5, 7 + s * 2);
  const cx = 7 + s * 3, cz = (10 + s * 5) / 2;
  v.ell(cx, cz, 5.6 + s * 2.6, 4.6 + s * 2.2, 0, 2 + s, C.enL);
  v.dome(cx - 0.5, cz, 2.4 + s, 4.5 + s * 2.2, 3.7 + s * 1.7, 1.5 + s * 0.6, C.en);   // yuvarlak tavan
  v.box(0, Math.floor(cz) - 2 - s, 1, 1 + s, Math.ceil(cz) + 1 + s, 2 + s, C.enD);   // arka sandık
  v.fpaintBox(0, (Math.floor(cz) - 2 - s) * S, (2 + s) * S - 1, (Math.ceil(cz) + 2 + s) * S - 1, (x, z) => (z % 4 === 0 ? C.enDD : undefined));
  hatch(v, cx - 1.6, cz - 1.5 - s * 0.9, 1.25 + s * 0.35, C.enDD, C.enD);
  v.fbox((cx - 4) * S, (cz + 2 + s) * S, (2 + s) * S, (cx - 4) * S, (cz + 2 + s) * S, v.H - 1, C.gun);   // anten
  if (big) {
    v.box(13, 5, 1, 15, 9, 4, C.enD);
    for (const zc of [5, 10]) { v.tubeX(15, 30, zc, 3, 0.95, C.gun); v.tubeX(20, 22.5, zc, 3, 1.3, C.enD); v.tubeX(29, 32, zc, 3, 1.4, (x) => (x % 2 ? C.steelD : C.gunL)); }
    v.dome(cx - 2, cz + 1.5, 5.4, 2, 2, 1, C.enD); v.paintBox(4, 2, 6, 3, C.stripe); v.paintBox(4, 11, 6, 12, C.stripe);
  } else {
    v.box(11, 3, 1, 12, 6, 2, C.enD);
    v.tubeX(11.5, 21, 5, 2, 0.95, C.gun); v.tubeX(15, 17, 5, 2, 1.25, C.enD); v.tubeX(20, 23, 5, 2, 1.4, (x) => (x % 2 ? C.steelD : C.gunL));
    v.paintBox(3, 2, 4, 2, C.stripe); v.paintBox(3, 7, 4, 7, C.stripe);
  }
  return { v, px: cx, pz: cz };
}
// Burun +X yönünde: kabin önde, kuyruk arkada.
function heliBody() {
  const v = new Vox(30, 14, 10);
  v.dome(20, 7, 4.5, 9, 4.2, 4.2, (x, z, y, ix, iz, iy) => (x > 22 && y > 3) ? ((ix % 6 === 0 || iz === 13 || iz === 14) ? C.glassD : (iy > 13 ? C.glassL : C.glass)) : (y < 3 ? C.enD : C.en));
  v.dome(24, 7, 5.5, 3, 2.4, 2.4, (x, z, y, ix, iz) => (iz === 13 || iz === 14 ? C.enDD : C.glassD));
  v.tubeX(2, 15, 7, 5, 1.05, C.en);                        // kuyruk borusu
  v.fbox(2, 13, 12, 7, 14, 19, (x, z, y) => (x - 2 > (19 - y) + 1 ? undefined : C.enD));   // dikey kuyruk
  v.fbox(2, 8, 14, 5, 19, 14, C.enD);                      // yatay denge yüzeyi
  v.tubeZ(8, 8.5, 2.5, 8, 1.6, C.gun);                     // kuyruk pervanesi
  v.fbox(38, 2, 7, 49, 25, 7, C.enD);                      // kanatçıklar
  for (const z of [1, 13]) { v.tubeX(19.5, 23.5, z, 2.6, 0.95, (x) => (x % 4 === 0 ? C.steelD : C.gun)); v.tubeX(23.5, 24, z, 2.6, 0.6, C.red); }   // roket yuvaları
  v.fbox(32, 6, 0, 53, 6, 0, C.steelD); v.fbox(32, 21, 0, 53, 21, 0, C.steelD);   // kızaklar
  for (const x of [36, 49]) { v.fbox(x, 6, 1, x, 6, 3, C.steelD); v.fbox(x, 21, 1, x, 21, 3, C.steelD); }
  v.ell(20, 7, 1.3, 1.3, 8, 9, C.enDD);                    // rotor göbeği
  v.fpaintBox(16, 13, 23, 14, C.stripe);
  v.fpaintBox(30, 11, 35, 16, (x, z) => (x % 2 ? C.enDD : undefined));   // egzoz ızgarası
  return { v, px: 20, pz: 7, mount: 10 };
}
function rotor() {
  const v = new Vox(32, 32, 1);
  v.fbox(0, 30, 0, 63, 33, 0, (x, z) => ((x < 12 || x > 51) && (z === 30 || z === 33) ? undefined : (x < 5 || x > 58) ? C.yellow : C.gun));
  v.fbox(30, 0, 0, 33, 63, 0, (x, z) => ((z < 12 || z > 51) && (x === 30 || x === 33) ? undefined : (z < 5 || z > 58) ? C.yellow : C.gun));
  v.ell(16, 16, 2.2, 2.2, 0, 0, C.steelD);
  return { v };
}

// ---------------- karargâh ve sahne ----------------
function hq() {
  const v = new Vox(52, 52, 20);
  // kum torbası çevresi
  for (let y = 0; y < 3; y++) v.box(0, 0, y, 51, 51, y, (x, z, yy, ix, iz, iy) => (x < 3 || x > 48 || z < 3 || z > 48) ? bagSq(x, z, yy, ix, iz, iy) : undefined);
  v.carve(0, 20, 0, 3, 31, 2); v.carve(48, 20, 0, 51, 31, 2);   // batı ve doğu kapıları (hatların geldiği yerler)
  for (const z of [19, 32]) { v.box(0, z, 0, 3, z, 4, C.concD); v.box(48, z, 0, 51, z, 4, C.concD); }   // kapı babaları
  const wall = (lo, hi, wy0, wy1, step) => (x, z, y, ix, iz, iy) => {
    const onZ = z === lo || z === hi, onX = x === lo || x === hi;
    const u = onZ ? ix : iz;
    if ((onZ || onX) && y >= wy0 && y <= wy1 && Math.floor(u / S) % step < step / 2) {
      if (iy === wy0 * S || u % (step * S) === 0 || u % (step * S) === step - 1) return C.concDD;      // doğrama
      return iy === wy1 * S + 1 ? C.glassL : (u + iy) % 5 === 0 ? C.glass : C.glassD;
    }
    if (y < 2 && lo === 8) return C.concD;
    if (iy === wy0 * S - 1 || iy === (wy1 + 1) * S) return C.concL;        // denizlik ve lento
    return (onZ ? ix : iz) % 12 === 0 ? C.concD : C.conc;
  };
  v.box(8, 8, 0, 43, 43, 9, wall(8, 43, 4, 5, 6));
  v.box(8, 24, 0, 8, 27, 3, (x, z, y, ix, iz, iy) => (iz === 48 || iz === 55 || iy === 7 ? C.concDD : (iz === 51 || iz === 52 ? C.gun : C.steelD)));   // çelik kapı
  v.box(5, 23, 0, 7, 28, 0, C.concD);
  v.box(43, 24, 0, 43, 27, 3, (x, z, y, ix, iz, iy) => (iz === 48 || iz === 55 || iy === 7 ? C.concDD : (iz === 51 || iz === 52 ? C.gun : C.steelD)));   // doğu kapısı
  v.box(44, 23, 0, 46, 28, 0, C.concD);
  v.box(7, 7, 10, 44, 44, 10, C.concL);                   // çatı saçağı
  v.box(9, 9, 10, 42, 42, 10, (x, z, y, ix, iz) => (hash3(ix, 2, iz) > 0.9 ? C.conc : hash3(ix, 5, iz) < 0.08 ? C.concDD : C.concD));   // çakıllı çatı
  v.box(14, 14, 11, 30, 30, 14, wall(14, 30, 12, 13, 4));
  v.box(13, 13, 15, 31, 31, 15, C.concL);
  v.fpaintBox(28, 28, 61, 61, (x, z) => (hash3(x, 8, z) > 0.88 ? C.concD : C.conc));
  // helikopter pisti işareti
  ringPaint(v, 36, 36, 0, 5.4, (a, r) => (r > 4.6 ? C.white : C.oliveD));
  v.fpaintBox(68, 67, 69, 76, C.white); v.fpaintBox(74, 67, 75, 76, C.white); v.fpaintBox(70, 71, 73, 72, C.white);
  v.box(34, 12, 11, 39, 17, 12, C.steel);                 // havalandırma
  ringPaint(v, 37, 15, 0, 2.6, (a, r) => (r > 2 ? C.steelL : (Math.floor((a / Math.PI + 1) * 3 + r) % 2 ? C.steelD : C.gun)));
  v.box(12, 36, 11, 16, 40, 13, C.oliveD);                // jeneratör
  v.fpaintBox(25, 73, 32, 80, (x, z) => (z % 2 ? C.oliveDD : (x === 25 || x === 32 ? C.oliveDD : undefined)));
  v.fbox(60, 36, 22, 61, 70, 22, C.steelD); v.fbox(34, 70, 22, 61, 71, 22, C.steelD);   // çatı boruları
  v.box(38, 22, 11, 41, 25, 11, C.steelD); v.fpaintBox(77, 45, 82, 50, (x, z) => ((x + z) % 2 ? C.steelL : undefined));   // çatı kapağı
  v.fbox(56, 56, 32, 56, 56, 39, C.gun); v.fbox(54, 56, 37, 58, 56, 37, C.gun);   // anten
  // bayrak direği: düz yeşil-beyaz flama (gerçek bir bayrak değil)
  v.box(46, 6, 0, 46, 6, 19, C.steelL);
  v.fbox(82, 12, 32, 91, 12, 39, (x, z, y) => (x < 85 && Math.abs(y - 35.5) < 85 - x ? undefined : (y > 35 ? C.white : C.oliveL)));
  return { v, mount: 16 };
}
function radar() {
  const v = new Vox(14, 14, 7);
  v.ell(7, 7, 1.4, 1.4, 0, 3, C.steelD);
  v.box(9, 2, 2, 10, 11, 6, C.steelL); v.box(8, 3, 3, 8, 10, 5, C.steel);
  v.fmap(18, 4, 4, 21, 23, 13, (c, x, z, y) => (z % 4 === 0 || y % 4 === 0 ? C.steel : undefined));   // çanak kafesi
  v.box(11, 4, 3, 11, 9, 5, C.white);
  v.fbox(6, 13, 8, 17, 14, 9, C.steelD);                  // besleme kolu
  v.fset(23, 13, 8, C.red);
  return { v, px: 7, pz: 7 };
}
function tree(kind) {
  const v = new Vox(18, 18, 24);
  const cols = kind ? [C.leafD, C.leafDD, C.leaf] : [C.leaf, C.leafD, C.leafL];
  const hi = kind ? C.leafL : C.leafLL;
  v.ell(9, 9, 1.15, 1.15, 0, 12, (x, z, y, ix, iz, iy) => ((ix + iz * 2 + (iy >> 1)) % 5 === 0 ? C.barkD : (ix + iz) % 3 === 0 ? C.barkL : C.bark));
  v.ell(9, 9, 1.9, 1.9, 0, 0, C.barkD);
  for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) v.fbox(18 + dx * 2 - 1, 18 + dz * 2 - 1, 0, 18 + dx * 2, 18 + dz * 2, 0, C.barkD);   // kökler
  const tiers = [[9, 9, 11, 7.6, 3.4], [8.4, 9.6, 15.5, 6, 3.2], [9.6, 8.6, 19.5, 4.4, 3], [9, 9, 22.4, 2.6, 1.6]];
  for (const [cx, cz, cy, r, ry] of tiers) v.dome(cx, cz, cy, r, r, ry, (x, z, y, ix, iz, iy) => {
    const k = hash3(ix >> 1, (iy >> 1) + 7, iz >> 1), f = hash3(ix, iy + 3, iz);
    return f > 0.91 ? hi : k < 0.36 ? cols[1] : k > 0.82 ? cols[2] : cols[0];
  });
  v.ragged(0.3, kind + 1);
  return { v, sway: 1 };
}
function bush() {
  const v = new Vox(11, 11, 7);
  v.dome(5.5, 5.5, 2.5, 5, 5, 4.2, (x, z, y, ix, iz, iy) => {
    const k = hash3(ix >> 1, (iy >> 1) + 3, iz >> 1), f = hash3(ix, iy, iz);
    return f > 0.975 ? C.redL : f > 0.9 ? C.leafL : k < 0.36 ? C.leafD : k > 0.8 ? C.grassD : C.leaf;
  });
  v.ragged(0.34, 5);
  return { v, sway: 0.5 };
}
function rock() {
  const v = new Vox(14, 12, 7);
  const st = (x, z, y, ix, iz, iy) => {
    const k = hash3(ix >> 2, (iy >> 1) + 1, iz >> 2), f = hash3(ix, iy, iz);
    if (hash3((ix + iy) >> 1, 17, iz >> 3) < 0.07) return C.rockDD;                 // çatlak
    return f > 0.95 ? C.rockL : k < 0.3 ? C.rockD : k > 0.78 ? C.rockL : C.rock;
  };
  v.dome(6.5, 6, 1, 6.2, 5.2, 5.4, st);
  v.dome(10, 7.5, 0.5, 3.6, 3, 3.2, st);
  v.ragged(0.12, 9);
  v.fmap(0, 0, 0, v.W - 1, v.D - 1, 2, (c, x, z, y) => (hash3(x >> 1, y, z >> 1) < 0.3 ? C.moss : undefined));   // dipte yosun
  return { v };
}
function ruin() {
  const v = new Vox(18, 18, 12);
  const br = (x, z, y, ix, iz, iy) => {
    const row = Math.floor(iy / 3), u = ix + iz + (row % 2) * 3;
    if (iy % 3 === 0 || u % 6 === 0) return C.mortar;
    const k = hash3(Math.floor(u / 6), row, 4);
    return k > 0.8 ? C.brickL : k < 0.25 ? C.brickD : C.brick;
  };
  for (let x = 1; x < 17; x++) { const hgt = Math.max(1, Math.round(10 - Math.abs(x - 3) * 0.9 - hash3(x, 1, 1) * 2)); v.box(x, 1, 0, x, 2, hgt, br); }
  for (let z = 3; z < 15; z++) { const hgt = Math.max(1, Math.round(9 - (z - 3) * 0.7 - hash3(1, z, 2) * 2)); v.box(1, z, 0, 2, z, hgt, br); }
  v.carve(8, 1, 3, 10, 2, 6);                              // pencere boşluğu
  v.fbox(15, 2, 14, 22, 5, 14, C.concD);                   // lento taşı
  for (let i = 0; i < 26; i++) { const x = 8 + Math.floor(hash3(i, 5, 9) * 24), z = 8 + Math.floor(hash3(i, 7, 3) * 24), l = Math.floor(hash3(i, 1, 8) * 3); v.fbox(x, z, 0, x + 1 + l, z + 1, Math.floor(hash3(i, 2, 2) * 3), br); }   // dökülen tuğlalar
  v.ragged(0.1, 3);
  return { v };
}
function crates() {
  const v = new Vox(16, 16, 9);
  const cr = (c1, c2) => (x, z, y, ix, iz, iy) => ((iy % 8 === 0 || ix % 10 === 0 || iz % 12 === 0) ? c2 : c1);
  v.box(1, 1, 0, 6, 6, 4, cr(C.plank, C.plankD)); v.box(8, 2, 0, 14, 7, 3, cr(C.olive, C.oliveD));
  v.box(2, 9, 0, 7, 14, 3, cr(C.olive, C.oliveD)); v.box(3, 3, 5, 7, 7, 8, cr(C.plankL, C.plankD));
  v.fpaintBox(6, 6, 15, 15, (x, z) => (x === 6 || x === 15 || z === 6 || z === 15 || x - 6 === z - 6 ? C.plankDD : undefined));   // üst sandığın çaprazı
  v.fpaintBox(18, 6, 27, 13, (x, z) => (z === 9 || z === 10 ? C.yellow : undefined));
  v.fpaintBox(5, 20, 14, 27, (x, z) => (x === 9 || x === 10 ? C.white : undefined));
  v.ell(11.5, 11.5, 2.4, 2.4, 0, 5, (x, z, y, ix, iz, iy) => (iy === 5 ? C.yellow : iy % 4 === 0 ? C.black : C.redD));     // varil
  v.ell(11.5, 11.5, 1.6, 1.6, 5, 5, C.steelD); v.fpaint(24, 22, C.steelLL);
  return { v };
}
function hedgehog() {
  const v = new Vox(12, 12, 8);
  for (let i = 0; i < 16; i++) { v.fbox(4 + i, 11, i, 5 + i, 12, i, C.steelD); v.fbox(18 - i, 11, i, 19 - i, 12, i, C.steel); v.fbox(11, 4 + i, 15 - i, 12, 5 + i, 15 - i, C.steelL); }
  return { v };
}
function lamp() {
  const v = new Vox(5, 5, 17);
  v.ell(2.5, 2.5, 1.5, 1.5, 0, 0, C.steelD);
  v.fbox(4, 4, 2, 5, 5, 29, (x, z, y) => (y % 8 === 0 ? C.steelD : C.steel));
  v.ell(2.5, 2.5, 1.5, 1.5, 15, 15, C.glow);
  v.dome(2.5, 2.5, 16, 1.7, 1.7, 0.9, C.steelD);
  return { v };
}
function grass(kind, variant) {
  const v = new Vox(7, 7, 7);
  const pal = kind === 0 ? [C.grassA, C.grassB, C.grassE] : kind === 1 ? [C.grassC, C.grassD, C.grassA] : [C.grassB, C.grassD, C.grassC];
  const root = kind === 0 ? C.grassB : C.grassF;
  for (let i = 0; i < 26; i++) {
    const x = 1 + Math.floor(hash3(i, variant, 1) * 12), z = 1 + Math.floor(hash3(i, variant, 2) * 12);
    const hgt = 3 + Math.floor(hash3(i, variant, 3) * 11), lean = hash3(i, variant, 5) < 0.5 ? 1 : -1;
    const c = pal[Math.floor(hash3(i, variant, 4) * pal.length)];
    for (let y = 0; y < hgt; y++) v.fset(x + (y > hgt * 0.65 ? lean : 0), z, y, y >= hgt - (kind === 0 ? 2 : 1) ? (kind === 0 ? C.grassE : c) : y < 2 ? root : c);
  }
  return { v, sway: 1.6 };
}

// Köprü: güverte zemine boyanır (araçlar üstünden geçer); burada yalnızca iki yandaki korkuluk ve taş ayaklar var.
function bridge() {
  const v = new Vox(40, 30, 7);
  for (const z0 of [0, 27]) {
    for (const x0 of [0, 35]) {
      v.box(x0, z0, 0, x0 + 4, z0 + 2, 3, (x, z, y, ix, iz, iy) => (iy % 4 === 0 || (ix + (iy >> 2) * 3) % 6 === 0 ? C.rockDD : pick(ix >> 2, iz >> 1, iy >> 2, [C.rock, C.rockD, C.rockL])));   // taş ayak
      v.fbox(x0 * S, z0 * S, 8, x0 * S + 9, z0 * S + 5, 8, C.rockL);
    }
    const zr = z0 ? 28 : 1;
    v.box(2, zr, 4, 37, zr, 4, C.plankD);              // alt kuşak
    v.box(2, zr, 6, 37, zr, 6, C.plank);               // üst küpeşte
    v.fmap(4, zr * S, 13, 75, zr * S + 1, 13, C.plankL);
    for (let x = 2; x <= 37; x += 5) { v.box(x, zr, 0, x, zr, 6, C.plankD); v.fbox(x * S, zr * S, 14, x * S + 1, zr * S + 1, 14, C.plankDD); }   // dikmeler
  }
  return { v };
}
function rubble() {
  const v = new Vox(18, 18, 5);
  for (let i = 0; i < 34; i++) {
    const a = hash3(i, 3, 7) * 6.283, r = hash3(i, 5, 1) * 8, x = Math.floor(9 + Math.cos(a) * r), z = Math.floor(9 + Math.sin(a) * r);
    const hgt = hash3(i, 9, 4) > 0.7 ? 2 : hash3(i, 9, 4) > 0.35 ? 1 : 0;
    v.box(x, z, 0, x + (i % 3 ? 1 : 0), z + (i % 2), hgt, pick(i, 2, 6, [C.concD, C.steelD, C.bagD, C.black, C.conc, C.plankD]));
  }
  v.box(6, 8, 0, 12, 9, 0, C.black);
  for (let i = 0; i < 70; i++) {                         // ufak döküntü
    const a = hash3(i, 13, 2) * 6.283, r = hash3(i, 11, 5) * 8.6, x = Math.floor((9 + Math.cos(a) * r) * S), z = Math.floor((9 + Math.sin(a) * r) * S);
    v.fbox(x, z, 0, x + (i % 2), z + (i % 3 ? 0 : 1), Math.floor(hash3(i, 4, 4) * 3), pick(i, 6, 1, [C.concL, C.steel, C.bag, C.gun, C.concD, C.plank, C.black]));
  }
  v.ragged(0.18, 2);
  return { v };
}

// ---------------- mermiler ve uçak ----------------
function enemyShell() { const v = new Vox(5, 2, 2); v.tubeX(0, 4, 1, 1, 0.75, C.red); v.tubeX(3.5, 5, 1, 1, 0.5, C.white); return { v }; }
function rocketProj() { const v = new Vox(7, 3, 3); v.tubeX(1, 5, 1.5, 1.5, 0.55, C.enL); v.tubeX(5, 6.5, 1.5, 1.5, 0.55, C.red); v.tubeX(6.5, 7, 1.5, 1.5, 0.3, C.redD); v.fbox(0, 0, 3, 1, 5, 3, C.enDD); v.fbox(0, 3, 0, 1, 3, 5, C.enDD); return { v }; }
function missileProj() { const v = new Vox(9, 5, 3); v.tubeX(1, 7, 2.5, 1.5, 0.55, (x) => (x === 6 || x === 7 ? C.steelD : C.white)); v.tubeX(7, 8.5, 2.5, 1.5, 0.55, C.red); v.tubeX(8.5, 9, 2.5, 1.5, 0.3, C.redD); v.fbox(0, 2, 3, 3, 7, 3, C.steelD); v.fbox(0, 5, 0, 3, 5, 5, C.steelD); return { v }; }
function shellProj() { const v = new Vox(4, 2, 2); v.tubeX(0, 3.5, 1, 1, 0.75, C.yellow); v.tubeX(3, 4, 1, 1, 0.5, C.white); return { v }; }
function mortarProj() { const v = new Vox(4, 4, 4); v.dome(2, 2, 1.8, 1.5, 1.5, 1.8, C.gun); v.fbox(3, 3, 7, 4, 4, 7, C.steelL); v.fbox(2, 4, 0, 5, 4, 0, C.steelD); v.fbox(4, 2, 0, 4, 5, 0, C.steelD); return { v }; }
function bombProj() { const v = new Vox(7, 3, 3); v.tubeX(1, 6, 1.5, 1.5, 0.75, C.steelD); v.tubeX(6, 7, 1.5, 1.5, 0.5, C.yellow); v.fbox(0, 0, 3, 1, 5, 3, C.steel); v.fbox(0, 3, 0, 1, 3, 5, C.steel); return { v }; }
function jet() {
  const v = new Vox(34, 28, 6);
  for (let i = 0; i < 24; i++) v.fbox(12 + i, 27 - i, 4, 37, 28 + i, 4, (x, z) => (x === 12 + i || x === 13 + i ? C.steelLL : C.steel));   // delta kanat
  v.fbox(2, 18, 4, 9, 37, 4, C.steel);                    // yatay kuyruk
  v.tubeX(2, 31, 14, 2.5, 1.15, C.steelL);                // gövde
  v.tubeX(31, 33, 14, 2.5, 0.8, C.steel); v.tubeX(33, 34, 14, 2.5, 0.4, C.gun);   // burun
  v.fbox(2, 27, 6, 12, 28, 11, (x, z, y) => (x - 2 < (y - 6) ? undefined : C.steelD));   // dikey kuyruk
  v.tubeX(22, 27, 14, 3.3, 0.8, (x) => (x % 4 === 0 ? C.steelD : C.glass));   // kabin
  v.tubeX(0, 2, 14, 2.5, 0.95, C.gun); v.fbox(0, 27, 4, 0, 28, 5, C.yellow);   // egzoz
  v.fpaintBox(24, 16, 27, 19, C.oliveL); v.fpaintBox(24, 36, 27, 39, C.oliveL);
  v.fpaintBox(20, 10, 30, 11, C.gun); v.fpaintBox(20, 44, 30, 45, C.gun);   // kanat altı füzeleri
  return { v };
}

export function buildModels() {
  if (M.built) return M;
  for (let lv = 0; lv < 3; lv++) {
    for (const [name, base, tur] of [['mg', mgBase, mgTurret], ['cannon', cannonBase, cannonTurret], ['missile', missileBase, missileTurret], ['mortar', mortarBase, mortarTurret], ['flame', flameBase, flameTurret], ['laser', laserBase, laserTurret], ['emp', empBase, empTurret], ['rail', railBase, railTurret], ['salvo', salvoBase, salvoTurret], ['gatling', gatlingBase, gatlingTurret], ['howitzer', howitzerBase, howitzerTurret], ['drone', droneBase, droneTurret]]) {
      const b = base(lv), t = tur(lv);
      def(`${name}_base${lv}`, b.v, { mount: b.mount });
      def(`${name}_turret${lv}`, t.v, t);
    }
  }
  for (const [name, fn] of [['infantry', infantry], ['jeep', jeep], ['truck', truck], ['apc', apc]]) { const m = fn(); def(name, m.v, m); }
  let m = tankHull(false); def('tank', m.v, { mount: m.mount });
  m = tankTurret(false); def('tank_turret', m.v, m);
  m = tankHull(true); def('boss', m.v, { mount: m.mount });
  m = tankTurret(true); def('boss_turret', m.v, m);
  m = mlrsBody(); def('mlrs', m.v, { mount: m.mount });
  m = mlrsTurret(); def('mlrs_turret', m.v, m);
  m = heliBody(); def('heli', m.v, m);
  m = rotor(); def('rotor', m.v, { noise: 0 });
  m = hq(); def('hq', m.v, { mount: m.mount });
  m = radar(); def('radar', m.v, m);
  def('tree', tree(0).v, { sway: 1, noise: 0.05 }); def('tree2', tree(1).v, { sway: 1, noise: 0.05 });
  def('bush', bush().v, { sway: 0.5, noise: 0.05 });
  def('rock', rock().v, { noise: 0.05 }); def('ruin', ruin().v); def('crates', crates().v); def('hedgehog', hedgehog().v);
  def('lamp', lamp().v); def('bridge', bridge().v, { noise: 0.05 }); def('rubble', rubble().v, { noise: 0.06 });
  for (let k = 0; k < 3; k++) for (let i = 0; i < 3; i++) def(`grass${k}_${i}`, grass(k, i + k * 7).v, { sway: 1.6, noise: 0.05 });
  def('p_missile', missileProj().v, { noise: 0 }); def('p_shell', shellProj().v, { flat: true });
  def('p_mortar', mortarProj().v, { noise: 0 }); def('p_bomb', bombProj().v, { noise: 0 }); def('p_drone', droneProj().v, { noise: 0 });
  def('p_eshell', enemyShell().v, { flat: true }); def('p_rocket', rocketProj().v, { noise: 0 });
  def('jet', jet().v, { noise: 0.03 });
  Object.defineProperty(M, 'built', { value: true, enumerable: false });
  return M;
}

// Hangi düşman türü hangi gövde/taret modelini kullanır.
export const ENEMY_MODELS = {
  infantry: { body: 'infantry' }, jeep: { body: 'jeep' }, truck: { body: 'truck' }, apc: { body: 'apc' },
  tank: { body: 'tank', turret: 'tank_turret' }, boss: { body: 'boss', turret: 'boss_turret' },
  mlrs: { body: 'mlrs', turret: 'mlrs_turret' },
  heli: { body: 'heli', rotor: 'rotor' },
};
