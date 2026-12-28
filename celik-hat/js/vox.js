// Küçük bir voksel heykel aracı: nesneler kutu/silindir/kubbe ile yontulur, sonra yatay dilimlere
// (sprite-stack katmanlarına) pişirilir. Her dilim nesnenin o yükseklikteki gerçek kesitidir.
//
// Ölçüler "birim" cinsinden verilir; her birim S×S×S ince voksele bölünür. Kaba çağrılar (box, ell, dome…)
// birimle çalışır ve yuvarlak biçimler ince ızgarada hesaplanır; f ile başlayanlar (fbox, fset, fpaint…)
// doğrudan ince vokselle çalışır ve küçük ayrıntılar içindir.

export const S = 2;

export class Vox {
  constructor(w, d, h) {
    this.w = w; this.d = d; this.h = h;                    // birim
    this.W = w * S; this.D = d * S; this.H = h * S;        // ince voksel
    this.data = new Int32Array(this.W * this.D * this.H).fill(-1);   // -1 boş, aksi halde 0xRRGGBB
  }
  // ---------------- ince erişim
  fin(x, z, y) { return x >= 0 && z >= 0 && y >= 0 && x < this.W && z < this.D && y < this.H; }
  fget(x, z, y) { return this.fin(x, z, y) ? this.data[(y * this.D + z) * this.W + x] : -1; }
  fset(x, z, y, c) { if (this.fin(x, z, y)) this.data[(y * this.D + z) * this.W + x] = c; return this; }
  // c bir işlevse (x, z, y) ince konumla çağrılır; undefined dönerse o voksele dokunulmaz
  fbox(x0, z0, y0, x1, z1, y1, c) {
    const fn = typeof c === 'function';
    for (let y = Math.max(0, y0); y <= Math.min(this.H - 1, y1); y++) for (let z = Math.max(0, z0); z <= Math.min(this.D - 1, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(this.W - 1, x1); x++) {
      const val = fn ? c(x, z, y) : c;
      if (val !== undefined) this.data[(y * this.D + z) * this.W + x] = val;
    }
    return this;
  }
  // yalnızca dolu vokselleri yeniden boyar: fn(renk, x, z, y)
  fmap(x0, z0, y0, x1, z1, y1, fn) {
    for (let y = Math.max(0, y0); y <= Math.min(this.H - 1, y1); y++) for (let z = Math.max(0, z0); z <= Math.min(this.D - 1, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(this.W - 1, x1); x++) {
      const i = (y * this.D + z) * this.W + x, cur = this.data[i];
      if (cur < 0) continue;
      const val = typeof fn === 'function' ? fn(cur, x, z, y) : fn;
      if (val !== undefined) this.data[i] = val;
    }
    return this;
  }
  ftop(x, z) { for (let y = this.H - 1; y >= 0; y--) if (this.fget(x, z, y) >= 0) return y; return -1; }
  fpaint(x, z, c) { const y = this.ftop(x, z); if (y >= 0 && c !== undefined) this.fset(x, z, y, c); return this; }
  // c işlevse (x, z, şimdikiRenk) ile çağrılır
  fpaintBox(x0, z0, x1, z1, c) {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const y = this.ftop(x, z); if (y < 0) continue;
      const val = typeof c === 'function' ? c(x, z, this.fget(x, z, y)) : c;
      if (val !== undefined) this.fset(x, z, y, val);
    }
    return this;
  }

  // ---------------- birimle çalışan çağrılar
  inb(x, z, y) { return x >= 0 && z >= 0 && y >= 0 && x < this.w && z < this.d && y < this.h; }
  get(x, z, y) { return this.inb(x, z, y) ? this.fget(x * S, z * S, y * S) : -1; }
  set(x, z, y, c) { return this.fbox(x * S, z * S, y * S, x * S + S - 1, z * S + S - 1, y * S + S - 1, c); }
  // kutu: uçlar dahil. c işlevse (x, z, y, ix, iz, iy) ile çağrılır: önce birim, sonra ince konum
  box(x0, z0, y0, x1, z1, y1, c) {
    if (typeof c !== 'function') return this.fbox(x0 * S, z0 * S, y0 * S, x1 * S + S - 1, z1 * S + S - 1, y1 * S + S - 1, c);
    return this.fbox(x0 * S, z0 * S, y0 * S, x1 * S + S - 1, z1 * S + S - 1, y1 * S + S - 1, (x, z, y) => c(Math.floor(x / S), Math.floor(z / S), Math.floor(y / S), x, z, y));
  }
  carve(x0, z0, y0, x1, z1, y1) { return this.box(x0, z0, y0, x1, z1, y1, -1); }

  // dik eliptik silindir; merkez birim köşesi cinsinden (ör. 9,9 → 18 genişlikte tam orta)
  ell(cx, cz, rx, rz, y0, y1, c) {
    const fn = typeof c === 'function';
    const xa = Math.max(0, Math.floor((cx - rx) * S)), xb = Math.min(this.W - 1, Math.ceil((cx + rx) * S));
    const za = Math.max(0, Math.floor((cz - rz) * S)), zb = Math.min(this.D - 1, Math.ceil((cz + rz) * S));
    for (let y = Math.max(0, y0 * S); y <= Math.min(this.H - 1, y1 * S + S - 1); y++) for (let z = za; z <= zb; z++) for (let x = xa; x <= xb; x++) {
      const dx = ((x + 0.5) / S - cx) / rx, dz = ((z + 0.5) / S - cz) / rz;
      if (dx * dx + dz * dz > 1) continue;
      const val = fn ? c(Math.floor(x / S), Math.floor(z / S), Math.floor(y / S), x, z, y) : c;
      if (val !== undefined) this.data[(y * this.D + z) * this.W + x] = val;
    }
    return this;
  }
  // elipsoid
  dome(cx, cz, cy, rx, rz, ry, c) {
    const fn = typeof c === 'function';
    const xa = Math.max(0, Math.floor((cx - rx) * S)), xb = Math.min(this.W - 1, Math.ceil((cx + rx) * S));
    const za = Math.max(0, Math.floor((cz - rz) * S)), zb = Math.min(this.D - 1, Math.ceil((cz + rz) * S));
    const ya = Math.max(0, Math.floor((cy - ry) * S)), yb = Math.min(this.H - 1, Math.ceil((cy + ry) * S));
    for (let y = ya; y <= yb; y++) for (let z = za; z <= zb; z++) for (let x = xa; x <= xb; x++) {
      const dx = ((x + 0.5) / S - cx) / rx, dz = ((z + 0.5) / S - cz) / rz, dy = ((y + 0.5) / S - cy) / ry;
      if (dx * dx + dz * dz + dy * dy > 1) continue;
      const val = fn ? c(Math.floor(x / S), Math.floor(z / S), Math.floor(y / S), x, z, y) : c;
      if (val !== undefined) this.data[(y * this.D + z) * this.W + x] = val;
    }
    return this;
  }
  // +X boyunca yatan silindir (namlu, boru): x0..x1 birim kenarları, (cz, cy) eksen, r yarıçap. c işlevse ince konumla çağrılır
  tubeX(x0, x1, cz, cy, r, c) {
    const fn = typeof c === 'function';
    for (let x = Math.round(x0 * S); x < Math.round(x1 * S); x++) for (let z = Math.floor((cz - r) * S); z <= Math.ceil((cz + r) * S); z++) for (let y = Math.floor((cy - r) * S); y <= Math.ceil((cy + r) * S); y++) {
      const dz = (z + 0.5) / S - cz, dy = (y + 0.5) / S - cy;
      if (dz * dz + dy * dy > r * r) continue;
      const val = fn ? c(x, z, y, Math.hypot(dz, dy)) : c;
      if (val !== undefined) this.fset(x, z, y, val);
    }
    return this;
  }
  // Z boyunca yatan silindir (teker, varil): z0..z1 birim kenarları, (cx, cy) eksen
  tubeZ(z0, z1, cx, cy, r, c) {
    const fn = typeof c === 'function';
    for (let z = Math.round(z0 * S); z < Math.round(z1 * S); z++) for (let x = Math.floor((cx - r) * S); x <= Math.ceil((cx + r) * S); x++) for (let y = Math.floor((cy - r) * S); y <= Math.ceil((cy + r) * S); y++) {
      const dx = (x + 0.5) / S - cx, dy = (y + 0.5) / S - cy;
      if (dx * dx + dy * dy > r * r) continue;
      const val = fn ? c(x, z, y, Math.hypot(dx, dy)) : c;
      if (val !== undefined) this.fset(x, z, y, val);
    }
    return this;
  }
  top(x, z) {
    let t = -1;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) t = Math.max(t, this.ftop(x * S + i, z * S + j));
    return t < 0 ? -1 : Math.floor(t / S);
  }
  // birim karenin ince sütunlarının en üstteki voksellerini boyar (çıkartma, şerit, kapak gibi yüzey ayrıntıları)
  paint(x, z, c) { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) this.fpaint(x * S + i, z * S + j, c); return this; }
  paintBox(x0, z0, x1, z1, c) { for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.paint(x, z, typeof c === 'function' ? c(x, z) : c); return this; }
  // dolu her vokseli yeniden renklendirir: fn(x, z, y, renk) birim konumla
  recolor(fn) {
    for (let y = 0; y < this.H; y++) for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) {
      const i = (y * this.D + z) * this.W + x, c = this.data[i];
      if (c >= 0) { const n = fn(Math.floor(x / S), Math.floor(z / S), Math.floor(y / S), c, x, z, y); if (n !== undefined) this.data[i] = n; }
    }
    return this;
  }
  // Kutuların dik köşelerini üstten bakışta bir ince voksel yuvarlar. İnce parçalara (iki vokselden dar) dokunmaz.
  round(y0 = 0, y1 = this.H - 1) {
    const kill = [];
    for (let y = y0; y <= y1; y++) for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) {
      if (this.fget(x, z, y) < 0) continue;
      for (const [sx, sz] of CORNERS) {
        if (this.fget(x + sx, z, y) >= 0 || this.fget(x, z + sz, y) >= 0) continue;
        if (this.fget(x - sx, z, y) < 0 || this.fget(x - 2 * sx, z, y) < 0 || this.fget(x, z - sz, y) < 0 || this.fget(x, z - 2 * sz, y) < 0) continue;
        kill.push((y * this.D + z) * this.W + x); break;
      }
    }
    for (const i of kill) this.data[i] = -1;
    return this;
  }
  // Yüzeydeki ince vokselleri rastgele ayıklar: yaprak, ot, taş gibi düzensiz kenarlar için.
  ragged(prob, seed = 1) {
    const kill = [];
    for (let y = 0; y < this.H; y++) for (let z = 0; z < this.D; z++) for (let x = 0; x < this.W; x++) {
      if (this.fget(x, z, y) < 0) continue;
      const open = this.fget(x + 1, z, y) < 0 || this.fget(x - 1, z, y) < 0 || this.fget(x, z + 1, y) < 0 || this.fget(x, z - 1, y) < 0 || this.fget(x, z, y + 1) < 0;
      if (open && hash3(x + seed * 31, y, z) < prob) kill.push((y * this.D + z) * this.W + x);
    }
    for (const i of kill) this.data[i] = -1;
    return this;
  }
}
const CORNERS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

export function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Gölgeye doğru soğuyan, ışığa doğru ısınan ton kaydırmalı parlaklık.
export function shade(c, s) {
  let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
  if (s < 1) { const k = 1 - s; r *= s * (1 - 0.10 * k); g *= s * (1 - 0.02 * k); b *= s * (1 + 0.16 * k); }
  else { const k = s - 1; r = r * s + 26 * k; g = g * s + 14 * k; b = b * s * (1 - 0.3 * k); }
  return [Math.max(0, Math.min(255, r)) | 0, Math.max(0, Math.min(255, g)) | 0, Math.max(0, Math.min(255, b)) | 0];
}

// Vokselleri katman katman RGBA dilimlere pişirir (ince ızgarada).
//  - üstü açık vokseller (üst yüzey) aydınlık, üstü kapalı olanlar (yan duvar şeritleri) koyu; duvar dibe doğru koyulaşır
//  - yükseklik arttıkça hafif aydınlanma, yüksek komşunun dibinde iki voksel genişliğinde temas gölgesi,
//    üst yüzeyin kenarında bir voksellik ince ışık
export function bake(v, opt = {}) {
  const w = v.W, d = v.D, h = v.H, noise = opt.noise ?? 0.04, flat = opt.flat;
  const layers = [];
  for (let y = 0; y < h; y++) {
    const px = new Uint8Array(w * d * 4);
    let any = false;
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      const c = v.fget(x, z, y);
      if (c < 0) continue;
      any = true;
      let s = 1;
      if (!flat) {
        const covered = v.fget(x, z, y + 1) >= 0;
        s = 0.86 + 0.16 * (h > 1 ? y / (h - 1) : 1);
        if (covered) {
          // üstündeki dolu voksel sayısı: saçağın hemen altı aydınlık, dibe doğru koyu
          let depth = 1;
          while (depth < 4 && v.fget(x, z, y + depth + 1) >= 0) depth++;
          s *= 0.93 - 0.03 * depth;      // yan duvarın asıl gölgesi çizimde, yüzey yönünden gelir
        } else {
          let ao = 0, ao2 = 0, rim = 0;
          for (const [ox, oz] of NB) {
            if (v.fget(x + ox, z + oz, y + 1) >= 0) ao++;
            else if (v.fget(x + ox * 2, z + oz * 2, y + 1) >= 0) ao2++;
            if (v.fget(x + ox, z + oz, y) < 0) rim++;
          }
          if (ao) s *= 1 - 0.1 * Math.min(2, ao);
          else if (ao2) s *= 1 - 0.045 * Math.min(2, ao2);
          else if (rim) s *= 1.05;
        }
        // ince taneli gürültü + birim ölçeğinde hafif lekelenme
        s *= 1 + (hash3(x, y, z) - 0.5) * 2 * noise + (hash3(x >> 1, (y >> 1) + 91, z >> 1) - 0.5) * noise;
      }
      const [r, g, b] = shade(c, s);
      const i = (z * w + x) * 4;
      px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = 255;
    }
    layers.push(any ? px : null);
  }
  return { w, d, h, layers, normals: flat ? null : bakeNormals(v, layers) };
}

// Her dolu voksel için yüzey yönü: çevresindeki doluluk dağılımının tersine bakan birim vektör
// (iki voksel yarıçaplı komşuluk; köşeler yuvarlanır). RGB = (x, y, z) * 0.5 + 0.5, A = 255.
// Çizimde güneşe bakan yüzler aydınlanır, arkada kalanlar gölgede kalır; model döndükçe ışık yerinde durur.
function bakeNormals(v, layers) {
  const w = v.W, d = v.D, h = v.H, data = v.data, wd = w * d;
  const out = [];
  for (let y = 0; y < h; y++) {
    if (!layers[y]) { out.push(null); continue; }
    const nm = new Uint8Array(wd * 4);
    for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) {
      const i = y * wd + z * w + x;
      if (data[i] < 0) continue;
      let gx = 0, gy = 0, gz = 0;
      for (let oy = -2; oy <= 2; oy++) {
        const yy = y + oy;
        if (yy < 0) { gy += 6; continue; }             // zemin: altı dolu sayılır, yüzey aşağı bakmaz
        if (yy >= h) continue;
        for (let oz = -2; oz <= 2; oz++) {
          const zz = z + oz; if (zz < 0 || zz >= d) continue;
          for (let ox = -2; ox <= 2; ox++) {
            const xx = x + ox; if (xx < 0 || xx >= w) continue;
            if (data[yy * wd + zz * w + xx] >= 0) { gx -= ox; gy -= oy; gz -= oz; }
          }
        }
      }
      // üstü açık voksel yukarı bakar; kenara yaklaştıkça yana yatar
      if (y + 1 >= h || data[i + wd] < 0) gy += 9;
      const l = Math.hypot(gx, gy, gz) || 1, j = (z * w + x) * 4;
      nm[j] = 127.5 + gx / l * 127.5; nm[j + 1] = 127.5 + gy / l * 127.5; nm[j + 2] = 127.5 + gz / l * 127.5; nm[j + 3] = 255;
    }
    out.push(nm);
  }
  return out;
}
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
