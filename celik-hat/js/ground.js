// Zemin: bozkır, kıvrımlı toprak yollar, dere, köprü güvertesi ve karargâh avlusu tek bir dokuya boyanır
// (bir dünya birimi = G doku pikseli).
import { T, COLS, ROWS, WORLD_W, WORLD_D, HQ, RIVER, ROAD_HALF } from './config.js';
import { pathAt } from './sim.js';
import { hash3 } from './vox.js';

// w, d dünya birimi; G: bir birime düşen doku pikseli
export const GROUND = { x0: -272, z0: -254, w: 1024, d: 768, G: 2 };

function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash3(xi, 11, zi), b = hash3(xi + 1, 11, zi), c = hash3(xi, 11, zi + 1), d = hash3(xi + 1, 11, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z) { return vnoise(x, z) * 0.55 + vnoise(x * 2.1 + 40, z * 2.1 + 17) * 0.3 + vnoise(x * 4.3 + 9, z * 4.3 + 71) * 0.15; }

const sstep = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Yolun kesiti: iki yanda ikişer teker izi (araçlar iki sıra geçer). d: eksene uzaklık.
const RUT_A = 3.3, RUT_B = 8.4;
const rutAt = (d) => { const a = (d - RUT_A) / 1.7, b = (d - RUT_B) / 1.8; return Math.max(Math.exp(-a * a), Math.exp(-b * b)); };

// paths: konvoy hatları; ilki açık yol olarak, ötekiler açılana dek otların bürüdüğü eski birer iz olarak boyanır.
// grid: simülasyonun kare tablosu (0 boş, 4 kule: buralara inşa işareti çizilir)
// Renkler palete yuvarlanmaz: tonlar gürültüyle sürekli karışır, arazi kabartması güneşe göre gölgelenir.
export function paintGround(paths, grid) {
  const bridges = paths.flatMap((q) => q.bridges);
  const { x0, z0, w, d, G } = GROUND, W = w * G, D = d * G;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = D;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const img = ctx.createImageData(W, D), px = img.data;

  // yola uzaklık alanı: yol boyunca örneklenip çevresine yazılır
  // dist: açık yollara, dist2: kapalı hatlara uzaklık; own: en yakın kapalı hattın sırası; boxes: her hattın piksel kutusu
  const dist = new Float32Array(W * D).fill(99), dist2 = new Float32Array(W * D).fill(99), own = new Uint8Array(W * D);
  const p = {}, R = Math.ceil((ROAD_HALF + 9.5) * G), boxes = paths.map(() => [W, D, 0, 0]), opened = new Uint8Array(paths.length + 1);
  // açılmış bir hattın pikselleri açık yol sayılır (diziler değişmez: yeni oyunda hatlar yeniden kapanır)
  const dOpen = (i) => (opened[own[i]] && dist2[i] < dist[i] ? dist2[i] : dist[i]);
  const dShut = (i) => (opened[own[i]] ? 99 : dist2[i]);
  const stamp = (wx, wz, dist, bb, li) => {
    const cx = Math.round((wx - x0) * G), cz = Math.round((wz - z0) * G);
    if (bb) { bb[0] = Math.max(0, Math.min(bb[0], cx - R)); bb[1] = Math.max(0, Math.min(bb[1], cz - R)); bb[2] = Math.min(W - 1, Math.max(bb[2], cx + R)); bb[3] = Math.min(D - 1, Math.max(bb[3], cz + R)); }
    for (let z = Math.max(0, cz - R); z <= Math.min(D - 1, cz + R); z++) for (let x = Math.max(0, cx - R); x <= Math.min(W - 1, cx + R); x++) {
      const dd = Math.hypot((x + 0.5) / G + x0 - wx, (z + 0.5) / G + z0 - wz), i = z * W + x;
      if (dd < dist[i]) { dist[i] = dd; if (li) own[i] = li; }
    }
  };
  // yollar, harita dışındaki yaklaşma kısımlarıyla birlikte (dokunun kenarına dek) simülasyonun yollarıdır
  paths.forEach((path, li) => { for (let s = 0; s <= path.len; s += 1.5) { pathAt(path, s, p); stamp(p.x, p.z, li ? dist2 : dist, li ? boxes[li] : null, li); } });

  // yavaş değişen gürültüler birim ızgarada bir kez hesaplanır, ince piksellerde ara değeri alınır
  const cw = w + 1, cd = d + 1;
  const N1 = new Float32Array(cw * cd), N2 = new Float32Array(cw * cd), N3 = new Float32Array(cw * cd), NW = new Float32Array(cw * cd), NR = new Float32Array(cw * cd), RL = new Float32Array(cw * cd);
  for (let z = 0; z < cd; z++) for (let x = 0; x < cw; x++) {
    const wx = x + x0, wz = z + z0, i = z * cw + x;
    N1[i] = fbm(wx * 0.022, wz * 0.022); N2[i] = fbm(wx * 0.05 + 90, wz * 0.05 + 33); N3[i] = vnoise(wx * 0.19 + 5, wz * 0.19 + 60);
    NW[i] = vnoise(wx * 0.09, wz * 0.09); NR[i] = vnoise(wx * 0.12, wz * 0.12);
  }
  // arazi kabartması: gürültüden bir yükseklik alanı; güneşe (kuzeybatıya) bakan yamaç aydınlık, öteki gölgeli
  const hgt = (i) => N1[i] * 15 + N2[i] * 5 + N3[i] * 1.1;
  for (let z = 1; z < cd - 1; z++) for (let x = 1; x < cw - 1; x++) { const i = z * cw + x; RL[i] = Math.max(-0.2, Math.min(0.2, (hgt(i + cw + 1) - hgt(i - cw - 1)) * 0.17)); }
  const samp = (A, u, v) => {
    const xi = Math.min(cw - 2, Math.floor(u)), zi = Math.min(cd - 2, Math.floor(v)), fu = u - xi, fv = v - zi, i = zi * cw + xi;
    return (A[i] * (1 - fu) + A[i + 1] * fu) * (1 - fv) + (A[i + cw] * (1 - fu) + A[i + cw + 1] * fu) * fv;
  };
  // yol çukuru: yol yüzeyi araziden alçak, teker izleri daha da alçak
  const roadDip = (dd) => (dd > ROAD_HALF + 3 ? 0 : (1 - sstep(ROAD_HALF - 2, ROAD_HALF + 2.5, dd)) * 1.1 + (dd < ROAD_HALF ? rutAt(dd) * 0.3 : 0));
  const pad0x = HQ.c0 * T - 4, pad1x = (HQ.c1 + 1) * T + 4, pad0z = HQ.r0 * T - 4, pad1z = (HQ.r1 + 1) * T + 4;

  // Bir pikselin rengi. Açık yollar toprak yol, kapalı hatlar ot bürümüş iz olarak boyanır.
  const shade = (x, z, px, o) => {
    const u = (x + 0.5) / G, v = (z + 0.5) / G, wx = u + x0, wz = v + z0, i = z * W + x;
    const n = samp(N1, u, v), n2 = samp(N2, u, v), n3 = samp(N3, u, v), nr = samp(NR, u, v);
    const g1 = hash3(x, 3, z), g2 = hash3(x >> 1, 13, z >> 1), cell = hash3(x >> 2, 7, z >> 2), lp = (x & 3) + (z & 3) * 4;
    let r, g, b, k = 1, t;
    const mix = (R, Gc, B, a) => { r += (R - r) * a; g += (Gc - g) * a; b += (B - b) * a; };
    // çayır: kuru sarımsı ottan gür yeşile, araya koyu öbekler
    t = sstep(0.3, 0.72, n);
    r = 116 + (72 - 116) * t; g = 117 + (88 - 117) * t; b = 60 + (40 - 60) * t;
    mix(52, 66, 32, sstep(0.52, 0.86, n3) * 0.5);                     // koyu ot öbekleri
    mix(132, 128, 72, sstep(0.72, 0.98, 1 - n3) * 0.28 * (1 - t));    // kurumuş açık lekeler
    k *= 0.9 + g1 * 0.13 + g2 * 0.09;
    if (cell > 0.985 && n > 0.45 && (lp === 5 || lp === 6)) mix(232, 222, 170, 0.7);       // tek tük kır çiçeği
    // çıplak toprak lekeleri: kenarı yumuşak, içi taşlı
    const soil = sstep(0.555, 0.66, n2 + (g2 - 0.5) * 0.03) * 0.8;
    if (soil > 0) {
      mix(110 + n3 * 24, 94 + n3 * 20, 66 + n3 * 14, soil);
      if (soil > 0.5) { if (cell > 0.95 && (lp === 5 || lp === 6)) mix(164, 152, 126, 0.75); else if (cell > 0.95 && (lp === 9 || lp === 10)) k *= 0.8; }
    }
    // karargâh avlusu: derzli, lekeli beton plakalar
    const inPad = wx > pad0x && wx < pad1x && wz > pad0z && wz < pad1z;
    if (inPad) {
      const sx = ((wx % 10) + 10) % 10, sz = ((wz % 10) + 10) % 10, slab = hash3(Math.floor(wx / 10), 17, Math.floor(wz / 10));
      r = 148; g = 142; b = 130; k = 0.9 + slab * 0.1 + g1 * 0.07 - sstep(0.5, 0.8, n3) * 0.1;
      if (sx < 0.55 || sz < 0.55) k *= 0.68;                                  // derz
      else if (sx < 1.1 || sz < 1.1) k *= 1.06;                               // derzin aydınlık kenarı
      if (wx < pad0x + 2 || wx > pad1x - 2 || wz < pad0z + 2 || wz > pad1z - 2) {     // aşınmış ikaz şeridi
        if (((x + z) >> 3) % 2) { r = 204; g = 164; b = 62; } else { r = 48; g = 46; b = 50; }
        mix(140, 134, 122, 0.12 + n3 * 0.3);
      }
    }
    const dd = dOpen(i), d2 = dShut(i);
    // dere: kıyıda sığ ve açık, ortada derin ve koyu; kıyı ıslak çamurdan kuru kuma döner
    const rvs = wx - RIVER.x(wz), rv = Math.abs(rvs), hw = RIVER.hw + (samp(NW, u, v) - 0.5) * 3;
    let water = false;
    if (rv < hw) {
      water = true;
      const depth = 1 - rv / hw;
      t = sstep(0, 0.75, depth);
      r = 78 + (30 - 78) * t; g = 124 + (72 - 124) * t; b = 134 + (98 - 134) * t;
      k = 0.95 + g1 * 0.07 + (hash3(x >> 3, 6, z >> 1) > 0.93 ? 0.07 : 0);       // durgun dalga çizgileri
      if (depth < 0.13) mix(150, 196, 204, (1 - depth / 0.13) * (0.35 + g2 * 0.5));   // kıyı köpüğü
    } else if (rv < hw + 4.5 && !inPad) {
      t = (rv - hw) / 4.5;
      mix(88 + t * 58, 76 + t * 52, 54 + t * 38, 1 - sstep(0.55, 1, t));
      k *= (t < 0.2 ? 0.86 : 1) * (rvs > 0 ? 1.08 : 0.9);                     // batı kıyısı gölgede, doğu kıyısı güneşte
      if (cell > 0.9 && (lp === 5 || lp === 6)) mix(196, 186, 160, 0.7);
    }
    // yol: sıkışmış toprak ve çakıl; teker izleri koyu, orta sırt açık, kenarı ota doğru dağılır
    let onRoad = 0;
    if (dd < ROAD_HALF + 7 && !inPad && !water) {
      const edge = ROAD_HALF + (nr - 0.5) * 2.6 + (g2 - 0.5) * 0.8;
      onRoad = 1 - sstep(edge - 1.4, edge + 1.2, dd);
      const sh = (1 - sstep(edge, edge + 6, dd)) * (0.35 + nr * 0.5);          // ezilmiş, seyrelmiş kenar
      if (sh > 0) mix(120, 104, 74, sh);
      if (onRoad > 0) {
        const rut = dd < ROAD_HALF ? rutAt(dd) * (0.25 + 0.75 * sstep(0.25, 0.7, n3)) * (0.8 + 0.2 * g2) : 0;    // izler yer yer silinir
        let R0 = 152 + (nr - 0.5) * 30, G0 = 136 + (nr - 0.5) * 28, B0 = 106 + (nr - 0.5) * 24;
        const damp = sstep(0.55, 0.8, samp(N2, u * 0.6 + 40, v * 0.6 + 11));     // nemli, koyu bölgeler
        let kr = (0.93 + g1 * 0.14) * (1 - damp * 0.13) * (1 - rut * 0.15);
        if (rut < 0.25) { if (g1 > 0.93) kr *= 1.14; else if (g1 < 0.05) kr *= 0.84; }          // çakıl taneleri
        if (dd < 1.6 && cell < 0.16 && (lp === 1 || lp === 5 || lp === 10)) { R0 = 106; G0 = 104; B0 = 58; }   // orta sırtta tek tük ot
        mix(R0 * kr, (G0 - rut * 6) * kr, (B0 - rut * 9) * kr, onRoad);
        k += (1 - k) * onRoad;
      }
    }
    // kapalı hat: ot bürümüş eski bir toprak yol; teker izleri durur, ortası ve kenarları otlanmıştır
    if (d2 < ROAD_HALF + 2 && !inPad && !water) {
      const fade = 1 - sstep(ROAD_HALF - 4, ROAD_HALF + 1.5, d2), rut = d2 < ROAD_HALF ? rutAt(d2) : 0;
      const bare = Math.max(rut * 0.85, sstep(0.42, 0.7, samp(NR, u * 0.7, v * 0.7)) * 0.5) * fade * (0.7 + g2 * 0.4);
      mix(110 - rut * 14, 90 - rut * 12, 60 - rut * 10, Math.min(0.9, bare));
    }
    // köprü güvertesi: yolun dereyi geçtiği yerde kalaslar
    for (const br of bridges) {
      const ca = Math.cos(br.heading), sa = Math.sin(br.heading);
      const al = (wx - br.x) * ca + (wz - br.z) * sa, ac = -(wx - br.x) * sa + (wz - br.z) * ca;
      if (Math.abs(al) > 19.5 || Math.abs(ac) > 13.4) continue;
      const pl = Math.floor((al + 40) / 3), pm = (al + 40) % 3, side = Math.abs(ac), ph = hash3(pl, 41, Math.floor(ac / 14) & 1);
      r = 146; g = 112; b = 72; k = 0.82 + ph * 0.26 + g1 * 0.08;
      if (side > 12.4 || pm < 0.5) k *= 0.5;                                               // kiriş ve kalas arası
      else {
        if (hash3(Math.floor(ac * G), 31, pl) > 0.8) k *= 0.88;                              // ağaç damarı
        if (Math.abs(side - 10.6) < 0.5 && pm > 1.25 && pm < 2.25) k *= 0.45;                // çivi başı
        k *= 1 - rutAt(side) * 0.14;                                                         // tekerlerin aşındırdığı şerit
      }
      water = false; onRoad = 0;
    }
    // kabartma: arazi yamacı + yol çukurunun kenarları
    if (!water && !inPad) {
      let rl = samp(RL, u, v) * (1 - onRoad * 0.6);
      if (z > 0 && x > 0 && z < D - 1 && x < W - 1) {
        const ia = i - W - 1, ib = i + W + 1;
        const sa = dShut(ia), sb = dShut(ib);
        let ha = roadDip(dOpen(ia)), hb = roadDip(dOpen(ib));
        ha += sa < ROAD_HALF ? rutAt(sa) * 0.4 : 0; hb += sb < ROAD_HALF ? rutAt(sb) * 0.4 : 0;
        rl += Math.max(-0.16, Math.min(0.16, (ha - hb) * 0.42));
      }
      k *= 1 + rl;
    }
    // inşa edilebilir karelerin köşe işaretleri
    if (wx >= 0 && wx < WORLD_W && wz >= 0 && wz < WORLD_D && !inPad && !water) {
      const gc = grid[Math.floor(wz / T) * COLS + Math.floor(wx / T)];
      if (gc === 0 || gc === 4) {
        const mx = wx % T, mz = wz % T;
        if ((mx < 0.5 || mx >= T - 0.5) && (mz < 2.5 || mz >= T - 2.5) || (mz < 0.5 || mz >= T - 0.5) && (mx < 2.5 || mx >= T - 2.5)) k *= 0.82;   // belli belirsiz köşe işareti
      }
    }
    // doku kenarına doğru kararma
    const ex = Math.max(0, Math.abs(wx - WORLD_W / 2) - 360) / 150, ez = Math.max(0, Math.abs(wz - WORLD_D / 2) - 250) / 130;
    k *= 1 - Math.min(0.55, (ex + ez) * 0.6);
    px[o] = r * k; px[o + 1] = g * k; px[o + 2] = b * k; px[o + 3] = 255;
  };
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) shade(x, z, px, (z * W + x) * 4);
  ctx.putImageData(img, 0, 0);

  const g = { canvas, ctx, dirty: false };
  // Bir hat açılır (li: hattın sırası): pikselleri açık yola katılır ve yalnızca onun kapladığı yer toprak yol
  // olarak yeniden boyanır (oradaki patlama izleri silinir).
  g.openLane = (li) => {
    const box = boxes[li];
    if (!box || opened[li]) return;
    const bw = box[2] - box[0] + 1, bd = box[3] - box[1] + 1;
    if (bw <= 0 || bd <= 0) return;
    opened[li] = 1;
    const lim = ROAD_HALF + 8.5, im = ctx.getImageData(box[0], box[1], bw, bd), q = im.data;
    for (let z = 0; z < bd; z++) for (let x = 0; x < bw; x++) {
      const i = (z + box[1]) * W + x + box[0];
      if (own[i] === li && dist2[i] < lim) shade(x + box[0], z + box[1], q, (z * bw + x) * 4);
    }
    ctx.putImageData(im, box[0], box[1]);
    g.dirty = true;
  };
  g.reset = () => { opened.fill(0); };      // yeni oyun: bütün ek hatlar yeniden kapalı
  // otlar ve süsler kapalı hatlardan da uzak durur
  g.roadDist = (wx, wz) => { const x = Math.round((wx - x0) * G), z = Math.round((wz - z0) * G); if (x < 0 || z < 0 || x >= W || z >= D) return 99; const i = z * W + x; return Math.min(dist[i], dist2[i]); };
  // patlama izi: ortası koyu, kenarı dağınık is lekesi
  g.scorch = (wx, wz, r, strength = 0.5) => {
    const cx = Math.round((wx - x0) * G), cz = Math.round((wz - z0) * G), rp = r * G, ir = Math.ceil(rp);
    const ax = Math.max(0, cx - ir), az = Math.max(0, cz - ir), bw = Math.min(W, cx + ir + 1) - ax, bd = Math.min(D, cz + ir + 1) - az;
    if (bw <= 0 || bd <= 0) return;
    const im = ctx.getImageData(ax, az, bw, bd), q = im.data;
    for (let z = 0; z < bd; z++) for (let x = 0; x < bw; x++) {
      const dd = Math.hypot(x + ax - cx, z + az - cz) / rp;
      if (dd > 1) continue;
      const f = (1 - dd * dd) * strength * 1.25 + (hash3(x + ax, 5, z + az) - 0.5) * 0.16 + (hash3((x + ax) >> 2, 6, (z + az) >> 2) - 0.5) * 0.22;
      if (f < 0.05) continue;
      const k = 1 - Math.min(0.62, (f - 0.05) * 1.05), j = (z * bw + x) * 4;      // kenarı yumuşak is lekesi
      q[j] *= k; q[j + 1] *= k * 0.97; q[j + 2] *= k * 0.96;
    }
    ctx.putImageData(im, ax, az);
    g.dirty = true;
  };
  return g;
}

// Ot ve çalıların nereye serpileceği: çayırlık yerlerde sık, toprakta seyrek; yol ve avlu boş.
export function scatterGrass(ground, rng) {
  const out = [];
  const step = 6;
  for (let wz = GROUND.z0 + 60; wz < GROUND.z0 + GROUND.d - 60; wz += step) for (let wx = GROUND.x0 + 60; wx < GROUND.x0 + GROUND.w - 60; wx += step) {
    const x = wx + (rng() - 0.5) * 5, z = wz + (rng() - 0.5) * 5;
    if (ground.roadDist(x, z) < ROAD_HALF + 5) continue;
    const rv = Math.abs(x - RIVER.x(z));
    if (rv < RIVER.hw + 4) continue;
    if (x > HQ.c0 * T - 8 && x < (HQ.c1 + 1) * T + 8 && z > HQ.r0 * T - 8 && z < (HQ.r1 + 1) * T + 8) continue;
    const meadow = fbm(x * 0.013 + 7, z * 0.013 + 3), dirt = fbm(x * 0.05 + 90, z * 0.05 + 33);
    const inside = x > 0 && x < WORLD_W && z > 0 && z < WORLD_D;
    let dens = meadow > 0.54 ? 0.8 : meadow > 0.46 ? 0.3 : 0.07;
    if (dirt > 0.56) dens *= 0.25;
    if (inside) dens *= 0.38;
    if (rv < RIVER.hw + 11) dens = 0.75;            // kıyı boyunca sazlık
    if (rng() > dens) continue;
    const kind = rv < RIVER.hw + 11 || meadow > 0.6 ? 0 : (fbm(x * 0.03, z * 0.03 + 50) > 0.5 ? 1 : 2);
    out.push({ x, z, kind, variant: Math.floor(rng() * 3), heading: rng() * 6.283, phase: rng() * 6.283, c: Math.floor(x / T), r: Math.floor(z / T), inside });
  }
  return out;
}

export const cellInMap = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
