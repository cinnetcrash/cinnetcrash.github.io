// Çelik Hat — müzik. Ses dosyası yok: dört özgün parça nota nota Web Audio ile çalınır.
//  · Ritim gitar: beşli akor (kök, beşli, oktav) testere dişi osilatörler → bozucu (WaveShaper) → "kabin" süzgeçleri.
//    İki ayrı kayıt gibi: sağda ve solda, biraz farklı akort, birkaç ms farklı vuruş. Avuç içi susturmalı kısa vuruşlar ve açık akorlar.
//  · Solo gitar: tek ses, daha çok bozulma, titreme (vibrato), tel germe (bend), biraz yankı.
//  · Bas gitar kökleri izler; davullar (kick, trampet, hi-hat, zil, tomlar) ve sanayi rengi (metal vuruş, sıralayıcı sentez).
//  · Çalgıların hemen hepsi kalıcı düğümlerdir: nota başına düğüm yaratılmaz, yalnızca ses düzeyi ve perde zamanlanır
//    (kick ve tomlar dışında: onlar vuruş başına bir osilatör açar ve hemen kapatır).
//  · Zamanlama: tick() her karede çağrılır, AHEAD saniye ilerisini planlar. Uzun süre çağrılmazsa (sekme arkada, oyun durmuş)
//    gecikmiş notaları yığmaz; kaldığı adımdan, şimdiki zamana kaydırarak sürdürür.
//  · Yoğunluk (0..1): 0 = dalga arası (davul, bas, susturulmuş gitar; daha kısık), 1 = çatışma (bütün topluluk, solo gitar).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const semi = (n) => Math.pow(2, n / 12);
const FIFTH = semi(7), SIXTH = semi(9);
const AHEAD = 0.25;        // sn: tick() bu kadar ilerisini planlar
const BREATH = 0.8;        // sn: iki parça arasındaki soluk
const rep = (pat, ...xs) => xs.map((x) => pat.replace(/X/g, x)).join(' | ');

// ------------------------------------------------------------------ parçalar
// Yazım (adım = 16'lık nota; spb = ölçüdeki adım sayısı; "|" ölçü çizgisi, yalnızca denetim için):
//  gitar  "<yarım ses><tür><adım>"  tür: m susturulmuş akor · c açık akor · s kısa kesik akor · b altılı akor (boogie)
//                                        n tek nota · d susturulmuş tek nota        "_<adım>" sus
//  solo   "<yarım ses><ek…><adım>"  ek:  n düz · v titreme · b tam ses germe · h yarım ses germe · t kesik
//  davul  adım başına bir harf: x vuruş · X vurgulu · g hayalet · o açık hi-hat · 1-3 tomlar · . boş
// Perdeler parçanın kök sesine göre yarım ses sayısıdır (solo gitar iki oktav yukarıdan).
const SONGS = [
  {
    id: 'zirh-delici', title: 'Zırh Delici', bpm: 132, key: 'Mi minör', root: 82.41, spb: 16, synMul: 2,
    g: {
      A: '0m 0m 0m 7s2 0m 0m 5s2 0m 0m 3s2 0m 2s2 | 0m 0m 0m 7s2 0m 0m 5s2 0m 8c3 7c3 | 0m 0m 0m 7s2 0m 0m 5s2 0m 0m 3s2 0m 2s2 | 0m 0m 0m 7s2 0m 0m 10s2 8s2 7s2 5s 3s 2s',
      B: '0c6 0m 0m 3c4 0m 0m 0m 0m | 5c6 5m 5m 3c4 2c4 | 0c6 0m 0m 3c4 0m 0m 0m 0m | 8c4 7c4 5c4 7c2 7m 7m',
      C: rep('Xc3 Xc3 Xc2 Xm Xm Xc2 Xm Xm Xc2', 0, 8, 10) + ' | 7c3 7c3 7c2 7m 7m 5c2 5m 5m 3c2',
      D: '0d 0d 12d 0d 0d 10d 0d 0d 7d 0d 0d 8d 0d 7d 5d 3d | 0d 0d 12d 0d 0d 10d 0d 0d 7d 0d 5d 0d 3d2 2d2',
      E: rep('Xc2 Xm Xm Xc2 Xm Xm Xc2 Xm Xm Xc2 Xc2', 5, 0, 8, 7),
      Z: '0c24 _8',
    },
    l: {
      h: '_4 19v4 17n2 15n2 14n2 12n2 | _4 19v4 17n2 15n2 20n2 19v2 | _4 22v4 19n2 17n2 15n2 14n2 | 12n2 14n2 15n2 17n2 19b4 _4',
      v: '_6 12n2 15v8 | _6 12n2 17v4 14n4 | _6 12n2 15v4 19n4 | 20v4 19n4 17n4 19v4',
      c: '12v6 10n2 7n4 10n2 12n2 | 15v6 14n2 12n4 8n2 12n2 | 14v6 17n2 14n4 10n2 14n2 | 19b6 17n2 14n2 15n2 14n2 12n2',
      s: '17b4 15n2 12n2 15n 12n 10n 12n 8v4 | 7n2 10n2 12n2 14n2 15v4 12n2 10n2 | 8n 12n 15n 12n 8n 12n 15n 12n 20b4 19n2 15n2 | 19v4 18n2 19n2 23b6 _2'
        + ' | 24v4 22n2 20n2 19n2 17n2 15n2 17n2 | 19n 15n 12n 15n 19n 15n 12n 15n 22n 19n 15n 19n 24v4 | 20n2 19n2 15n2 12n2 20n2 19n2 15n2 12n2 | 11n2 14n2 17n2 19n2 23b8',
    },
    y: { p: '0n 0n 12n 0n 0n 12n 0n 0n 12n 0n 0n 12n 0n 12n 0n 12n' },
    d: {
      I: { k: 'x.......x.......', h: 'x...x...x...x...' },
      A: { k: 'x.x..x...xx..x..', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
      B: { k: 'x.....xxx.....x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.o.' },
      C: { k: 'x..x..x.xxx...x.', s: '....x.......x...', h: 'X.x.X.x.X.x.X.x.' },
      D: { k: 'x.....x...x.....', s: '............x...', t: '..3..3.......3.2', a: '....x...........', h: 'x...x...x...x...' },
      S: { k: 'xxxxxxxxxxxxxxxx', s: '....x.......x...', h: 'o...o...o...o...' },
      F1: { k: 'x.....x.........', s: '....x...x.xx....', t: '............1123', h: 'x.x.x.x.........' },
      F2: { k: 'x.x.....x.x.....', s: '....x.x.....xxxx', h: 'x.x.x.x.x.x.....' },
      Z: { k: 'x...............................', c: 'x...............................' },
    },
    form: [
      { bars: 4, g: 'A', one: 1, b: 0, d: 'I', f: 'F2', cr: 0 },
      { bars: 4, g: 'A', d: 'A', f: 'F1' },
      { bars: 4, g: 'A', l: 'h', d: 'A', f: 'F2' },
      { bars: 8, g: 'B', d: 'B', f: 'F1' },
      { bars: 8, g: 'C', l: 'c', d: 'C', f: 'F2' },
      { bars: 4, g: 'A', l: 'h', d: 'A', f: 'F1' },
      { bars: 8, g: 'B', l: 'v', d: 'B', f: 'F2' },
      { bars: 8, g: 'C', l: 'c', d: 'C', f: 'F1' },
      { bars: 8, g: 'D', y: 'p', d: 'D', f: 'F2', fe: 8 },
      { bars: 8, g: 'E', l: 's', d: 'S', f: 'F1', fe: 8 },
      { bars: 8, g: 'C', l: 'c', d: 'C', f: 'F2' },
      { bars: 4, g: 'A', l: 'h', d: 'A', f: 'F1' },
      { bars: 2, g: 'Z', d: 'Z' },
    ],
  },
  {
    // 12/8 salınımlı (shuffle) ağır rock'n'roll: adım = üçleme sekizlik
    id: 'barut-ve-pas', title: 'Barut ve Pas', bpm: 96, key: 'Re (blues)', root: 73.42, spb: 12, synMul: 4,
    g: {
      A: '0m2 0m 0m2 0m 3s2 0m 5s2 3n | 0m2 0m 0m2 0m 6s2 5n 3n2 0n | 0m2 0m 0m2 0m 3s2 0m 5s2 3n | 0m2 0m 10s2 0m 8c3 7c3',
      B: '5c3 5m2 5m 5c3 5m2 5m | 0c3 0m2 0m 0c3 3n 5n 6n | 5c3 5m2 5m 5c3 5m2 5m | 3c3 3m2 3m 7c6',
      C: rep('Xc5 Xm Xc3 Xm2 Xm', 0, 3, -2) + ' | 5c5 5m 5c2 6n 5n2 3n',
      D: '0n3 _3 0d 0d 0d 3n2 5n | 6n3 5n3 3n2 0n -2n3',
      E: rep('Xc2 Xc Xb2 Xb Xc2 Xc Xb2 Xb', 0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0) + ' | 7c2 7c 7b2 7b 7s2 7s 7s2 _',
      Z: '0c18 _6',
    },
    l: {
      h: '_6 12n2 15n 17b3 | _6 18n2 17n 15n2 12n | _6 12n2 15n 17b3 | _3 22v3 20n3 19v3',
      c: '12v5 10n 12n2 15n 17b3 | 15v5 12n 10n2 12n 15n3 | 17b5 15n 14n2 12n 10v3 | 12n2 10n 7n2 5n 7v6',
      s: '12n 15n 16n 19v3 17n 19n 22b4 | 24v3 22n 21n 19n 17n2 16n 12v3 | 12n 16n 19n 21n 19n 16n 12n 16n 19n 21n 22n 21n | 24b6 22n2 21n 19v3'
        + ' | 5n 9n 12n 14n 12n 9n 5n 9n 12n 14n 15n 14n | 17b3 15n 12n2 10n 12n2 15v3 | 12n2 15n 16n2 19n 24v6 | 22n 24n 22n 19n 17n 15n 16n2 12n 10n 12v2'
        + ' | 19v3 23n2 19n 26b6 | 24v3 21n2 17n 22b3 21n 19n 17n | 15n 16n 19n 24n 19n 16n 15n 16n 12n 10n 9n 7n | 7n2 9n 11n2 14n 19v6',
    },
    y: { p: '0n _2 0n _2 0n _2 12n _2' },
    d: {
      I: { k: 'x.....x.....', h: 'x..x..x..x..' },
      A: { k: 'x....xx.....', s: '...x.....x..', h: 'x.xx.xx.xx.x' },
      B: { k: 'x.....x....x', s: '...x.....x..', h: 'x.xx.xx.xx.x' },
      C: { k: 'x....xx....x', s: '...x.....x..', h: 'X.xX.xX.xX.x' },
      D: { k: 'x.....x..x..', s: '......x.....', t: '..........33', a: '...x.....x..', h: 'x..x..x..x..' },
      S: { k: 'x.x..xx.x..x', s: '...x.....x..', h: 'o..x.xo..x.x' },
      F1: { k: 'x.....x.....', s: '...x..xxx...', t: '.........123', h: 'x.xx.x......' },
      F2: { k: 'x..x..x..x..', s: 'x.xx.xx.xxxx' },
      Z: { k: 'x.......................', c: 'x.......................' },
    },
    form: [
      { bars: 2, g: 'A', one: 1, b: 0, d: 'I', cr: 0 },
      { bars: 4, g: 'A', d: 'A', f: 'F1' },
      { bars: 4, g: 'A', l: 'h', d: 'A', f: 'F2' },
      { bars: 8, g: 'B', d: 'B', f: 'F1' },
      { bars: 8, g: 'C', l: 'c', d: 'C', f: 'F2' },
      { bars: 4, g: 'A', l: 'h', d: 'A', f: 'F1' },
      { bars: 8, g: 'D', y: 'p', d: 'D', f: 'F2', fe: 8 },
      { bars: 12, g: 'E', l: 's', d: 'S', f: 'F1', fe: 12 },
      { bars: 8, g: 'C', l: 'c', d: 'C', f: 'F2' },
      { bars: 4, g: 'A', l: 'h', d: 'A', f: 'F1' },
      { bars: 2, g: 'Z', d: 'Z' },
    ],
  },
  {
    id: 'gece-taarruzu', title: 'Gece Taarruzu', bpm: 152, key: 'Fa diyez (frigyen)', root: 92.5, spb: 16, synMul: 2,
    g: {
      A: '0m 0m 0m 0m 1s2 0m 0m 0m 0m 3s2 0m 0m 1s2 | 0m 0m 0m 0m 1s2 0m 0m 5s2 3s2 1s2 0m 0m',
      B: rep('Xc2 Xc2 Xc Xc2 Xc Xc2 3c2 3c2 3c2', 0, 5, 0) + ' | 8c2 8c2 8c 8c2 8c 7c2 7c2 7m 7m 7m 7m',
      C: rep('Xc4 Xm Xm Xc4 Xm Xm Xc4', 8, 10, 0) + ' | 0c4 0m 0m 0c4 0m 0m 1s2 3s2 | '
        + rep('Xc4 Xm Xm Xc4 Xm Xm Xc4', 8, 10, 3) + ' | 7c4 7m 7m 7c4 7s2 7s2 7s2',
      D: '0c6 6c2 5c4 0m 0m 0m 0m | 0c6 6c2 5c2 3c2 1c4',
      E: '0m 0m 0m 0m 0m 0m 0c2 0m 0m 0m 0m 3c2 1c2 | 0m 0m 0m 0m 0m 0m 0c2 0m 0m 5c2 3c2 1c2',
      Z: '0c24 _8',
    },
    l: {
      h: '12v6 13n2 12n4 10n2 8n2 | 7v8 _2 8n2 10n2 12n2 | 15v6 13n2 12n4 13n2 15n2 | 17b8 15n2 13n2 12v4',
      c: '15v8 12n4 15n2 17n2 | 17v8 14n4 17n2 19n2 | 19v6 17n2 15n4 12n4 | 12n2 14n2 15n2 12n2 19b8'
        + ' | 20v8 19n4 15n2 12n2 | 22v8 20n4 17n2 14n2 | 15n4 19n4 22v8 | 23b6 20n2 19n2 17n2 19v4',
      s: '7n 8n 10n 12n 13n 12n 10n 8n 7n 8n 10n 12n 15v4 | 13n2 12n2 10n 8n 7n 5n 7v4 _2 10n 12n | 19n 15n 12n 15n 19n 15n 12n 15n 20n 15n 12n 15n 20n 15n 12n 15n | 22b6 20n2 19n2 17n2 15n2 13n2'
        + ' | 12v4 10n 8n 7n 8n 10n 12n 13n 15n 17n2 15n2 | 19b6 17n2 15n4 13n2 12n2 | 12n 15n 19n 15n 12n 15n 19n 15n 13n 17n 20n 17n 13n 17n 20n 17n | 22v4 20n2 19n2 20n2 22n2 24v4',
    },
    y: { p: '0n _ 0n _ 0n _ 0n _ 12n _ 0n _ 0n _ 6n _' },
    d: {
      I: { k: 'x.......x.......', h: 'x...x...x...x...' },
      A: { k: 'x.x...x.x.x...x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
      B: { k: 'x...x...x...x...', s: '..x...x...x...x.', h: 'x...x...x...x...' },
      C: { k: 'x.....xx......x.', s: '........x.......', h: 'X.x.X.x.X.x.X.x.' },
      D: { k: 'x.....x.........', s: '........x.......', t: '..............33', a: '....x.......x...', h: 'x...x...x...x...' },
      S: { k: 'xxxxxxxxxxxxxxxx', s: '....x.......x...', h: 'o...o...o...o...' },
      F1: { k: 'x.x.....x.......', s: '....x.x...x.xxxx', h: 'x.x.x.x.........' },
      F2: { k: 'x...x...x...x...', s: 'x.x.x.x.xxxxxxxx' },
      Z: { k: 'x...............................', c: 'x...............................' },
    },
    form: [
      { bars: 4, g: 'A', one: 1, b: 0, d: 'I', f: 'F2', cr: 0 },
      { bars: 4, g: 'A', d: 'A', f: 'F1' },
      { bars: 4, g: 'A', l: 'h', d: 'A', f: 'F2' },
      { bars: 8, g: 'B', d: 'B', f: 'F1' },
      { bars: 8, g: 'C', l: 'c', d: 'C', f: 'F2' },
      { bars: 4, g: 'A', l: 'h', d: 'A', f: 'F1' },
      { bars: 8, g: 'B', d: 'B', f: 'F2' },
      { bars: 8, g: 'C', l: 'c', d: 'C', f: 'F1' },
      { bars: 8, g: 'D', y: 'p', d: 'D', f: 'F2', fe: 8 },
      { bars: 8, g: 'E', l: 's', d: 'S', f: 'F1', fe: 8 },
      { bars: 8, g: 'C', l: 'c', d: 'C', f: 'F2' },
      { bars: 4, g: 'A', l: 'h', d: 'A', f: 'F1' },
      { bars: 2, g: 'Z', d: 'Z' },
    ],
  },
  {
    // sanayi tınılı: 3+3+2 bölünmeli susmalı riff, her vuruşta kick, metal vuruşlar, sıralayıcı sentez; alçak akort (bas gitarla aynı oktav)
    id: 'siper-hatti', title: 'Siper Hattı', bpm: 108, key: 'Si minör', root: 61.74, spb: 16, synMul: 4, bassMul: 1,
    g: {
      A: '0m 0m _ 0m 0m _ 0m 0m _ 0m 0m _ 3s2 1s2 | 0m 0m _ 0m 0m _ 0m 0m _ 0m 0m _ 6s2 5s2',
      B: '0c3 0c3 0c2 0m 0m 0m _ 0m 0m 0m _ | 8c3 8c3 8c2 7m 7m 7m _ 7m 7m 7m _ | 0c3 0c3 0c2 0m 0m 0m _ 0m 0m 0m _ | 3c3 3c3 3c2 5c3 5c3 6s2',
      C: rep('Xc3 Xc3 Xc2 Xm Xm Xm Xc3 Xm Xm', 0, 8, 5) + ' | 7c3 7c3 7c2 7s2 7s2 6s2 5s2',
      D: '0c12 _ 0m 0m 0m | 1c12 _ 3s 3s 1s',
      E: '0m 0m _ 0m 0m _ 0m 0m _ 0m 0m _ 3s2 1s2 | 0m 0m _ 0m 0m _ 0m 0m _ 0m 0m _ 6s2 5s2 | 5m 5m _ 5m 5m _ 5m 5m _ 5m 5m _ 8s2 6s2 | 0m 0m _ 0m 0m _ 0m 0m _ 0m 0m _ 6s2 7s2',
      Z: '0c24 _8',
    },
    l: {
      h: '_6 19n2 24v6 25n2 | 24v8 _2 22n2 20n2 19n2 | _6 19n2 24v6 27n2 | 25n4 24n4 22b8',
      c: '19v6 22n2 24n4 22n2 19n2 | 20v6 19n2 15n4 19n2 20n2 | 24v6 22n2 20n4 17n2 20n2 | 23b6 21n2 19n2 17n2 19v4',
      s: '12n2 15n2 17n2 19n2 22b4 19n2 17n2 | 18n 19n 18n 17n 15n2 12n2 15v4 _4 | 17n 20n 24n 20n 17n 20n 24n 20n 17n 20n 24n 27n 29b4 | 27n2 25n2 24n2 22n2 20n2 19n2 17n2 15n2'
        + ' | 12n 15n 19n 15n 12n 15n 19n 15n 13n 17n 20n 17n 13n 17n 20n 17n | 24v6 22n2 19n2 22n2 24n2 25n2 | 27b4 24n2 20n2 24v4 22n2 20n2 | 19n 20n 22n 24n 25n 24n 22n 20n 24v8',
    },
    y: { q: '0n 12n 0n 7n 0n 12n 0n 8n 0n 12n 0n 7n 0n 10n 0n 8n' },
    d: {
      I: { k: 'x...x...x...x...', a: '....x.......x...' },
      A: { k: 'x...x...x...x...', s: '....x.......x...', h: '..o...o...o...o.' },
      B: { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.' },
      C: { k: 'x..x..x.x..x..x.', s: '....x.......x...', h: 'X.x.X.x.X.x.X.x.' },
      D: { k: 'x.......x.......', t: '..........3...3.', a: '....x.......x.x.' },
      S: { k: 'x.x.x.x.x.x.x.x.', s: '....x.......x...', h: 'o...o...o...o...' },
      F1: { k: 'x...x...x...x...', s: '....x.......xxxx', a: '..........x.....', h: '..o...o.........' },
      F2: { k: 'x...x...x.......', s: '....x...x.x.x.xx', t: '..............12' },
      Z: { k: 'x...............................', c: 'x...............................', a: 'x...............................' },
    },
    form: [
      { bars: 2, y: 'q', d: 'I', cr: 0 },
      { bars: 4, g: 'A', y: 'q', d: 'A', f: 'F1' },
      { bars: 4, g: 'A', l: 'h', y: 'q', d: 'A', f: 'F2' },
      { bars: 8, g: 'B', d: 'B', f: 'F1' },
      { bars: 8, g: 'C', l: 'c', y: 'q', d: 'C', f: 'F2' },
      { bars: 4, g: 'A', l: 'h', y: 'q', d: 'A', f: 'F1' },
      { bars: 4, g: 'B', d: 'B', f: 'F2' },
      { bars: 8, g: 'C', l: 'c', y: 'q', d: 'C', f: 'F1' },
      { bars: 8, g: 'D', y: 'q', d: 'D', f: 'F2', fe: 8 },
      { bars: 8, g: 'E', l: 's', d: 'S', f: 'F1', fe: 8 },
      { bars: 8, g: 'C', l: 'c', y: 'q', d: 'C', f: 'F2' },
      { bars: 4, g: 'A', y: 'q', d: 'A', f: 'F1' },
      { bars: 2, g: 'Z', d: 'Z' },
    ],
  },
];

// ------------------------------------------------------------------ derleme
// Yazılı riffleri adım dizilerine çevirir; ölçü toplamı tutmayan ya da tanımsız bir ada bakan parça yüklenirken hata verir.
function compile(S) {
  const spb = S.spb, sd = 240 / S.bpm / spb;
  const bad = (m) => { throw new Error(`müzik "${S.id}": ${m}`); };
  const riff = (name, str, arts, many) => {
    const ev = [];
    str.split('|').forEach((bar, bi) => {
      const at = ev.length;
      for (const tok of bar.trim().split(/\s+/)) {
        let m = /^_(\d*)$/.exec(tok);
        if (m) { for (let i = 0, n = +m[1] || 1; i < n; i++) ev.push(null); continue; }
        m = /^(-?\d+)([a-z]+)(\d*)$/.exec(tok);
        if (!m || (!many && m[2].length !== 1) || [...m[2]].some((ch) => !arts.includes(ch))) bad(`${name}: "${tok}" anlaşılmadı`);
        const n = +m[3] || 1;
        ev.push({ p: +m[1], a: m[2], n });
        for (let i = 1; i < n; i++) ev.push(null);
      }
      if ((ev.length - at) % spb) bad(`${name}: ${bi + 1}. ölçü ${ev.length - at} adım (${spb} olmalı)`);
    });
    // nx: bu notadan sonra sus mu geliyor (solo gitarın bırakışı ona göre)
    ev.forEach((e, i) => { if (e) e.nx = !ev[(i + e.n) % ev.length]; });
    return { len: ev.length, ev };
  };
  const all = (o, fn) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, fn(k, v)]));
  const g = all(S.g, (k, v) => riff('gitar ' + k, v, 'mcsbnd'));
  const l = all(S.l, (k, v) => riff('solo ' + k, v, 'nvbht', true));
  const y = all(S.y, (k, v) => riff('sentez ' + k, v, 'n'));
  // bas gitar ritim gitarı izler; bir oktav yukarı çıkan notalar aşağıda kalır
  const b = all(g, (k, R) => ({ len: R.len, ev: R.ev.map((e) => e && { p: e.p >= 12 ? e.p - 12 : e.p, a: e.a, n: e.n }) }));
  const d = all(S.d, (k, v) => {
    const o = { len: 0 };
    for (const [ins, s0] of Object.entries(v)) {
      const s = s0.replace(/[\s|]/g, '');
      if (s.length % spb || (o.len && o.len !== s.length)) bad(`davul ${k}.${ins}: ${s.length} adım`);
      o.len = s.length; o[ins] = s;
    }
    return o;
  });
  const pick = (map, key, what) => { if (!key) return null; if (!map[key]) bad(`${what} "${key}" tanımsız`); return map[key]; };
  let bars = 0;
  const form = S.form.map((s) => {
    bars += s.bars;
    return {
      steps: s.bars * spb, g: pick(g, s.g, 'gitar'), l: pick(l, s.l, 'solo'), y: pick(y, s.y, 'sentez'), b: s.g && s.b !== 0 ? b[s.g] : null,
      d: pick(d, s.d, 'davul'), f: pick(d, s.f, 'davul'), fe: s.fe || 4, one: !!s.one, cr: s.cr !== 0,
    };
  });
  return { id: S.id, title: S.title, bpm: S.bpm, key: S.key, root: S.root, spb, sd, beat: spb / 4, form, seconds: bars * spb * sd, synMul: S.synMul || 2, bassMul: S.bassMul || 0.5 };
}
const COMPILED = SONGS.map(compile);

// Çalma listesi. seconds: parçanın bir tam çalınışı (sn).
export const TRACKS = COMPILED.map((t) => ({ id: t.id, title: t.title, bpm: t.bpm, key: t.key, seconds: Math.round(t.seconds) }));

// ------------------------------------------------------------------ düzeyler
// Çıkış tepesi ses 1 ve yoğunluk 1 iken 0.5'i geçmez (son kattaki yumuşak sınırlayıcı); olağan tepe 0.4 dolayındadır.
const LV = { take: 0.1, lead: 0.046, echo: 0.3, bass: 0.075, syn: 0.07, kick: 0.24, click: 0.1, snare: 0.22, body: 0.16, hat: 0.11, crash: 0.13, tom: 0.2, anvil: 0.3, pick: 0.25 };
const MIX1 = [1.0, 0, 0], MIX2 = [0.62, 0.55, 0], MIX3 = [0.52, 0.45, 0.36];     // tek nota · susturulmuş akor · açık akor (kök, beşli, oktav)
const SOFT = { c: 'm', s: 'm', b: 'm', m: 'm', n: 'd', d: 'd' };                   // düşük yoğunlukta gitar hep susturulmuş çalar

export class Music {
  // ctx: AudioContext ya da OfflineAudioContext; dest: müzik yolunun bağlanacağı düğüm.
  constructor(ctx, dest) {
    this.ctx = ctx; this.onTrack = null; this.enabled = true;
    this._vol = 1; this._int = 1; this._idx = 0; this._want = false; this._rig = null; this._curves = {}; this._nz = null; this._seed = 1;
    this.out = ctx.createGain(); this.out.gain.value = 1; this.out.connect(dest || ctx.destination);
  }
  get current() { const t = COMPILED[this._idx]; return { index: this._idx, id: t.id, title: t.title }; }
  get playing() { return !!this._rig; }

  // index verilen parçayı baştan çalar. Zaten çalıyorsa (ve başka bir parça istenmediyse) dokunmaz: her tıklamada çağrılabilir.
  start(index) {
    if (this._rig && (index === undefined || index === this._idx)) return;
    this._idx = ((index | 0) % COMPILED.length + COMPILED.length) % COMPILED.length; this._want = true;
    if (this.enabled) this._play();
  }
  // Çabucak kısar ve zamanlanmış her şeyi susturur.
  stop() { this._want = false; this._kill(); }
  next() { this._idx = (this._idx + 1) % COMPILED.length; if (this._rig) this._play(); }
  // false: susar ve hiçbir şey zamanlamaz; true: (start çağrılmışsa) geçerli parçayı baştan çalar.
  setEnabled(on) {
    on = !!on;
    if (on === this.enabled) return;
    this.enabled = on;
    if (!on) this._kill(); else if (this._want) this._play();
  }
  setVolume(v) { this._vol = clamp(+v || 0, 0, 1); this.out.gain.setTargetAtTime(this._vol, this._now(), 0.05); }
  setIntensity(x) {
    this._int = clamp(+x || 0, 0, 1);
    const r = this._rig; if (!r) return;
    const t = this._now(), L = this._levels();
    for (const k in L) r.bus[k].gain.setTargetAtTime(L[k], t, 0.3);
  }
  // Her karede: AHEAD saniye ilerisine kadar olan adımları zamanlar.
  tick() {
    if (!this._rig) return;
    const now = this._now(), T = this._tr;
    const next = this._t0 + this._st * T.sd;
    if (next < now + 0.005) this._t0 += now + 0.06 - next;          // geride kaldık: gecikmiş notaları yığma, kaldığın adımdan sürdür
    this._fill(now + AHEAD);
  }
  // Önümüzdeki `seconds` saniyeyi hemen zamanlar (çevrimdışı üretim ve testler için).
  renderAhead(seconds) { if (this._rig) this._fill(this._now() + seconds); }

  // ---------------------------------------------------------------- iç işleyiş
  _now() { return this.ctx.currentTime; }
  _rnd() { this._seed = (this._seed * 1664525 + 1013904223) >>> 0; return this._seed / 4294967296; }
  _fill(until) { for (let n = 0; this._rig && this._t0 + this._st * this._tr.sd < until && n < 200000; n++) this._step(); }
  _levels() {
    const x = this._int;
    return { all: 0.56 + 0.36 * x, gtr: 0.75 + 0.25 * x, lead: clamp((x - 0.45) / 0.4, 0, 1), drum: 0.8 + 0.2 * x };
  }
  _play() { this._kill(); this._rig = this._build(); this._begin(this._idx, this._now() + 0.1); }
  _begin(i, t0) {
    this._idx = i; this._tr = COMPILED[i]; this._si = 0; this._st = 0; this._t0 = t0; this._seed = 7 + i * 131;
    const T = this._tr, r = this._rig;
    r.echo.delayTime.setValueAtTime(clamp(T.sd * (T.spb === 12 ? 2 : 3), 0.05, 0.9), Math.max(this._now(), t0 - 0.3));   // yankı tempoya oturur
    if (this.onTrack) this.onTrack({ ...this.current, bpm: T.bpm });
  }
  // Çalan düzeneği kısıp kapatır: kaynaklar durur, düğümler toplanabilir. Yeni çalış yeni düzenek kurar.
  _kill() {
    const r = this._rig; if (!r) return;
    this._rig = null;
    const now = this._now(), end = now + 0.25;
    r.fade.gain.setTargetAtTime(0, now, 0.025);
    for (const s of r.srcs) { try { s.stop(end); } catch { /* zaten durmuş */ } }
    for (const p of r.pend) { try { p.o.stop(end); } catch { /* zaten durmuş */ } }
    r.srcs[0].onended = () => { try { r.fade.disconnect(); } catch { /* bağlı değil */ } };
  }
  _dist(k, asym = 1) {
    const key = k + '/' + asym;
    if (!this._curves[key]) { const a = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = i / 1024 - 1; a[i] = Math.tanh(x * k * (x < 0 ? asym : 1)); } this._curves[key] = a; }
    return this._curves[key];
  }
  _noise() {
    if (!this._nz) {
      const sr = this.ctx.sampleRate, n = Math.floor(sr * 2), d = (this._nz = this.ctx.createBuffer(1, n, sr)).getChannelData(0);
      let s = 22222;
      for (let i = 0; i < n; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s / 2147483648 - 1; }
    }
    return this._nz;
  }

  // ---------------------------------------------------------------- düzenek (kalıcı düğümler)
  _build() {
    const c = this.ctx, t0 = this._now(), srcs = [];
    const G = (v = 0) => { const g = c.createGain(); g.gain.value = v; return g; };
    const F = (type, f, q = 0.707, db = 0) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = db; return b; };
    const O = (type, f, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.start(t0); srcs.push(o); return o; };
    const S = (curve, over) => { const s = c.createWaveShaper(); s.curve = curve; if (over) s.oversample = over; return s; };
    const P = (v) => { if (!c.createStereoPanner) return G(1); const p = c.createStereoPanner(); p.pan.value = v; return p; };
    const link = (...n) => { for (let i = 1; i < n.length; i++) n[i - 1].connect(n[i]); return n[n.length - 1]; };

    const nz = c.createBufferSource(); nz.buffer = this._noise(); nz.loop = true; nz.start(t0); srcs.push(nz);
    const r = { srcs, pend: [] }, L = this._levels();
    // çıkış: karışım → yoğunluk düzeyi → yumuşak sınırlayıcı (0.34'e kadar dokunmaz, tepeyi 0.5'in altında tutar) → kısma → ses düzeyi
    const lim = new Float32Array(4097);
    for (let i = 0; i < 4097; i++) { const x = i / 2048 - 1, a = Math.abs(x); lim[i] = Math.sign(x) * (a < 0.34 ? a : 0.34 + 0.16 * Math.tanh((a - 0.34) / 0.16)); }
    const mix = G(1), all = G(L.all), bass = G(LV.bass), syn = G(LV.syn);
    r.fade = G(1); r.lim = S(lim);
    link(mix, all, r.lim, r.fade, this.out);
    r.bus = { all, gtr: G(L.gtr), lead: G(L.lead), drum: G(L.drum) };       // yoğunluğa göre düzeyi değişen yollar
    r.ch = { gtr: r.bus.gtr, lead: r.bus.lead, drum: r.bus.drum, bass, syn };  // karışıma giren beş yol
    for (const k in r.ch) r.ch[k].connect(mix);

    // ritim gitar: iki kayıt (sol, sağ). Tel başına bir osilatör → vuruş zarfı → alt kesim → susturma süzgeci → bozucu → kabin
    const pickF = F('bandpass', 2300, 0.8); r.pick = G(0); link(nz, pickF, r.pick);
    r.takes = [-1, 1].map((side, k) => {
      const osc = (k ? [5, -3, 4] : [-4, 3, -2]).map((det) => O('sawtooth', 110, det));
      const og = osc.map((o) => { const g = G(0); o.connect(g); return g; });
      const pre = G(0), hp = F('highpass', 260, 0.7), mute = F('lowpass', 3000, 0.9);
      og.forEach((g) => g.connect(pre)); r.pick.connect(hp);
      link(pre, hp, mute, S(this._dist(5, 0.75), '2x'), F('highpass', 95, 1.0), F('highshelf', 700, 0.7, 5), F('lowpass', k ? 4100 : 3700, 1.7), F('lowpass', 5600, 0.8), G(LV.take), P(side * 0.75), r.bus.gtr);
      return { osc, og, pre, mute, lag: k ? 0.007 : 0, f: [0, 0, 0], m: null };
    });

    // solo gitar: iki testere dişi → bozucu → orta tepeli kabin; titreme için alçak frekanslı osilatör; geri beslemeli yankı
    {
      const osc = [O('sawtooth', 440), O('sawtooth', 441)], pre = G(0), lfo = O('sine', 5.7), vib = G(0);
      lfo.connect(vib);
      for (const o of osc) { vib.connect(o.detune); o.connect(pre); }
      const amp = link(pre, F('highpass', 300, 0.7), F('lowpass', 3000, 0.7), S(this._dist(9, 0.8), '2x'), F('highpass', 240, 0.7), F('peaking', 1250, 1.0, 6), F('lowpass', 3900, 0.8), G(LV.lead));
      amp.connect(r.bus.lead);
      r.echo = c.createDelay(1); r.echo.delayTime.value = 0.34;
      const tone = F('lowpass', 2300, 0.7), fb = G(0.32);
      link(amp, r.echo, tone, fb, r.echo); link(tone, G(LV.echo), P(0.35), r.bus.lead);
      r.ld = { osc, pre, vib, bent: false };
    }

    // bas gitar: testere + üçgen → zarflı alçak geçiren → hafif bozucu
    {
      const osc = [O('sawtooth', 55), O('triangle', 55)], lp = F('lowpass', 500, 1.3), g = G(0);
      const tri = G(0.5); osc[0].connect(lp); link(osc[1], tri, lp);
      link(lp, g, S(this._dist(3)), F('highpass', 66, 0.8), bass);
      r.bs = { osc, lp, g, f: 0 };
    }

    // sıralayıcı sentez: kare dalga → rezonanslı süzgeç
    {
      const osc = O('square', 220), lp = F('lowpass', 800, 5), g = G(0);
      link(osc, lp, g, P(-0.2), syn);
      r.sy = { osc, lp, g };
    }

    // davullar. Kick ve tomlar vuruş başına osilatör açar (r.kick / r.tom girişlerine); ötekiler kalıcıdır.
    {
      const d = r.bus.drum;
      r.kick = G(1); link(r.kick, S(this._dist(1.8)), G(LV.kick), d);
      r.tom = G(LV.tom); r.tom.connect(d);
      r.clk = G(0); link(nz, F('bandpass', 3600, 1.1), r.clk, d);
      r.sn = G(0); link(nz, F('bandpass', 2400, 0.45), r.sn, d);
      r.sbo = O('triangle', 190); r.sb = G(0); link(r.sbo, r.sb, d);
      // metal tını: birbirine uymayan dört kare dalga (zil, hi-hat ve metal vuruş bunu paylaşır)
      const metal = G(0.3);
      for (const f of [311, 419, 547, 823]) O('square', f * 2.6).connect(metal);
      const hf = F('highpass', 7800, 0.8); nz.connect(hf); metal.connect(hf); r.hat = G(0); link(hf, r.hat, P(-0.25), d);
      const cf = F('highpass', 4400, 0.6); nz.connect(cf); metal.connect(cf); r.cr = G(0); link(cf, r.cr, P(0.3), d);
      r.an = G(0); link(metal, F('bandpass', 2150, 6), r.an, P(0.2), d);
    }
    return r;
  }

  // ---------------------------------------------------------------- çalgılar
  // Kalıcı seslerde yalnızca setTargetAtTime kullanılır: üst üste binen vuruşlarda zarf bozulmaz, her nota kendi bırakışını da zamanlar.
  _hit(p, t, peak, atk, hold, rel) { p.setTargetAtTime(peak, t, atk); p.setTargetAtTime(0, t + hold, rel); }
  _gtr(r, t, dur, p, art, vel, one) {
    const f = this._tr.root * semi(p), muted = art === 'm' || art === 'd', single = art === 'n' || art === 'd';
    const mix = single ? MIX1 : muted ? MIX2 : MIX3, fr = [f, f * (art === 'b' ? SIXTH : FIFTH), f * 2];
    const len = art === 's' ? Math.min(dur, 0.14) : dur;
    for (let k = 0; k < (one ? 1 : 2); k++) {
      const T = r.takes[k], tt = t + T.lag + (k ? this._rnd() * 0.004 : 0), v = vel * (0.94 + this._rnd() * 0.12);
      for (let i = 0; i < 3; i++) {
        if (T.f[i] !== fr[i]) { T.osc[i].frequency.setValueAtTime(fr[i], tt); T.f[i] = fr[i]; }
        if (T.m !== mix) T.og[i].gain.setTargetAtTime(mix[i], tt, 0.002);
      }
      T.m = mix;
      if (muted) {                                                    // kısa, boğuk: süzgeç hemen kapanır
        T.pre.gain.setTargetAtTime(v, tt, 0.0015); T.pre.gain.setTargetAtTime(0, tt + 0.012, 0.075);
        T.mute.frequency.setTargetAtTime(2300, tt, 0.001); T.mute.frequency.setTargetAtTime(360, tt + 0.006, 0.032);
      } else {                                                        // açık: uzar, yavaşça kararır
        T.pre.gain.setTargetAtTime(v, tt, 0.002); T.pre.gain.setTargetAtTime(v * 0.3, tt + 0.04, 1.2);
        T.mute.frequency.setTargetAtTime(5200, tt, 0.002); T.mute.frequency.setTargetAtTime(2600, tt + 0.05, 1.0);
      }
      T.pre.gain.setTargetAtTime(0, tt + len - 0.02, 0.006);
    }
    this._hit(r.pick.gain, t, vel * LV.pick, 0.001, 0.004, 0.006);    // pena çıtırtısı
  }
  _lead(r, t, dur, p, fl, rest) {
    const f = this._tr.root * 4 * semi(p), L = r.ld, bend = fl.includes('b') ? -200 : fl.includes('h') ? -100 : 0;
    L.osc[0].frequency.setValueAtTime(f, t); L.osc[1].frequency.setValueAtTime(f * 1.003, t);
    if (bend || L.bent) for (const o of L.osc) { o.detune.setValueAtTime(bend, t); if (bend) o.detune.setTargetAtTime(0, t + 0.03, 0.05); }
    L.bent = !!bend;
    L.vib.gain.setTargetAtTime(0, t, 0.012);
    if (fl.includes('v')) L.vib.gain.setTargetAtTime(24, t + Math.min(0.2, dur * 0.3), 0.12);
    L.pre.gain.setTargetAtTime(1, t, 0.004);
    if (fl.includes('t')) L.pre.gain.setTargetAtTime(0, t + Math.min(dur * 0.5, 0.09), 0.01);
    else if (rest) L.pre.gain.setTargetAtTime(0, t + dur - 0.06, 0.03);
    else L.pre.gain.setTargetAtTime(0, t + dur - 0.016, 0.005);
  }
  _bass(r, t, dur, p, vel) {
    const B = r.bs, f = this._tr.root * this._tr.bassMul * semi(p);
    if (B.f !== f) { B.osc[0].frequency.setValueAtTime(f, t); B.osc[1].frequency.setValueAtTime(f, t); B.f = f; }
    B.g.gain.setTargetAtTime(vel, t, 0.004); B.g.gain.setTargetAtTime(vel * 0.55, t + 0.03, 0.3);
    B.lp.frequency.setTargetAtTime(1300, t, 0.002); B.lp.frequency.setTargetAtTime(480, t + 0.012, 0.1);
    B.g.gain.setTargetAtTime(0, t + dur - 0.02, 0.007);
  }
  _syn(r, t, dur, p, vel) {
    const Y = r.sy;
    Y.osc.frequency.setValueAtTime(this._tr.root * this._tr.synMul * semi(p), t);
    Y.lp.frequency.setTargetAtTime(2600, t, 0.002); Y.lp.frequency.setTargetAtTime(450, t + 0.008, 0.045);
    Y.g.gain.setTargetAtTime(vel, t, 0.003); Y.g.gain.setTargetAtTime(0, t + dur * 0.55, 0.018);
  }
  // vuruş başına osilatör (kick, tom): faz hep sıfırdan başlar, vuruşlar birbirinin aynısı çıkar; biter bitmez durur
  _blip(r, dst, t, f0, f1, ft, dur, v) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + ft);
    g.gain.value = 0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dst); o.start(t); o.stop(t + dur + 0.02);
    r.pend.push({ o, end: t + dur + 0.02 });
  }
  _kick(r, t, v) { this._blip(r, r.kick, t, 160, 47, 0.07, 0.27, v); this._hit(r.clk.gain, t, v * LV.click, 0.0008, 0.003, 0.005); }
  _snare(r, t, v) {
    this._hit(r.sn.gain, t, v * LV.snare, 0.001, 0.012, 0.055);
    r.sbo.frequency.setValueAtTime(250, t); r.sbo.frequency.setTargetAtTime(178, t, 0.018);
    this._hit(r.sb.gain, t, v * LV.body, 0.001, 0.008, 0.04);
  }
  _hatHit(r, t, v, open) { this._hit(r.hat.gain, t, v * LV.hat, 0.001, open ? 0.05 : 0.004, open ? 0.11 : 0.02); }
  _crash(r, t, v) { this._hit(r.cr.gain, t, v * LV.crash, 0.002, 0.03, 0.5); }
  _tom(r, t, n, v) { const f = [230, 172, 118][n - 1] || 150; this._blip(r, r.tom, t, f * 1.35, f * 0.8, 0.12, 0.34, v); }
  _anvil(r, t, v) { this._hit(r.an.gain, t, v * LV.anvil, 0.001, 0.006, 0.07); }

  // ---------------------------------------------------------------- sıralayıcı
  // Bir adımı (16'lık) zamanlar ve ilerler; parça bitince kısa bir soluktan sonra sıradakine geçer.
  _step() {
    const T = this._tr, r = this._rig, sec = T.form[this._si], s = this._st, t = this._t0 + s * T.sd;
    const hi = this._int >= 0.5, onBeat = s % T.beat === 0, hum = () => 0.93 + this._rnd() * 0.14;
    // biten vuruş osilatörlerini listeden düş
    if (r.pend.length > 24) { const now = this._now(); r.pend = r.pend.filter((p) => p.end > now); }

    // davul: bölümün kalıbı; her "fe" ölçüde bir (yüksek yoğunlukta) atak kalıbı
    let D = sec.d, di = D ? s % D.len : 0;
    if (hi && sec.f && (((s / T.spb) | 0) + 1) % sec.fe === 0) { D = sec.f; di = s % T.spb; }
    if (D) {
      let ch;
      if (D.k && (ch = D.k[di]) !== '.') this._kick(r, t, (ch === 'X' ? 1 : ch === 'g' ? 0.5 : 0.88) * hum() * (hi ? 1 : 0.85));
      if (D.s && (ch = D.s[di]) !== '.') this._snare(r, t, (ch === 'X' ? 1 : ch === 'g' ? 0.3 : 0.86) * hum() * (hi ? 1 : 0.6));
      if (D.h && (ch = D.h[di]) !== '.') this._hatHit(r, t, (ch === 'X' ? 1 : ch === 'o' ? 0.9 : onBeat ? 0.75 : 0.5) * hum(), ch === 'o' && hi);
      if (D.a && D.a[di] !== '.') this._anvil(r, t, hum() * (hi ? 1 : 0.5));
      if (hi) {
        if (D.c && D.c[di] !== '.') this._crash(r, t, 1);
        if (D.t && (ch = D.t[di]) !== '.') this._tom(r, t, +ch, 0.9 * hum());
      }
    }
    if (hi && s === 0 && sec.cr) this._crash(r, t, 0.9);

    let e;
    if (sec.g && (e = sec.g.ev[s % sec.g.len])) this._gtr(r, t, e.n * T.sd, e.p, hi ? e.a : SOFT[e.a], (onBeat ? 1 : 0.86) * (hi ? 1 : 0.8), sec.one);
    if (sec.b && (e = sec.b.ev[s % sec.b.len])) this._bass(r, t, e.n * T.sd, e.p, (onBeat ? 1 : 0.85) * hum());
    if (sec.l && this._int > 0.45 && (e = sec.l.ev[s % sec.l.len])) this._lead(r, t, e.n * T.sd, e.p, e.a, e.nx);
    if (sec.y && (e = sec.y.ev[s % sec.y.len])) this._syn(r, t, e.n * T.sd, e.p, (onBeat ? 1 : 0.7) * hum());

    if (++this._st >= sec.steps) {
      this._st = 0; this._t0 += sec.steps * T.sd;
      if (++this._si >= T.form.length) this._begin((this._idx + 1) % COMPILED.length, this._t0 + BREATH);
    }
  }
}
