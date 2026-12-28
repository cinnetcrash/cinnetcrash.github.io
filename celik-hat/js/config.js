// Çelik Hat — oyun sabitleri. Burada three.js ya da DOM yok: hem tarayıcı hem node (denge testi) okur.

export const T = 20;            // bir karenin kenarı (dünya birimi = 1 texel)
export const COLS = 24;
export const ROWS = 13;
export const WORLD_W = COLS * T;
export const WORLD_D = ROWS * T;

export const START_MONEY = 280;
export const START_LIVES = 20;
export const SELL_REFUND = 0.7;
export const AUTO_WAVE_DELAY = 14;   // dalga bitince sonraki dalgaya kalan süre (sn)
export const EARLY_BONUS_PER_SEC = 2;
// Hava desteği seçenekleri: ilki baştan açıktır, sonra her 20 dalgada biri daha açılır (unlock: püskürtülmesi gereken dalga).
// Uçak hep batıdan doğuya, seçilen noktanın üstünden geçer; şerit ve bomba dizileri bu doğrultudadır.
export const AIR_DELAY = 1.5;
export const AIR_OPTS = [
  { id: 'bomb', name: 'Hava Saldırısı', short: 'BOMBA', unlock: 0, cooldown: 50, kind: 'bombs', bombs: 3, spread: 24, radius: 32, dmg: 190,
    desc: 'Seçtiğin noktaya üç bomba bırakılır; yer hedeflerine geniş alanda ağır hasar verir.' },
  { id: 'strafe', name: 'Alçak Uçuş', short: 'TARAMA', unlock: 20, cooldown: 40, kind: 'strafe', hits: 16, len: 240, radius: 16, dmg: 110,
    desc: 'Uçak seçtiğin noktadan geçerken uzun bir şeridi top ateşiyle tarar; yerdeki ve havadaki her hedefi vurur.' },
  { id: 'supply', name: 'Onarım İkmali', short: 'İKMAL', unlock: 40, cooldown: 70, kind: 'supply', radius: 85,
    desc: 'Seçtiğin noktaya ikmal atılır; çevredeki bütün hasarlı mevziler ücretsiz ve anında onarılır.' },
  { id: 'carpet', name: 'Halı Bombardımanı', short: 'HALI', unlock: 60, cooldown: 90, kind: 'bombs', bombs: 9, spread: 30, radius: 32, dmg: 230,
    desc: 'Ağır bombardıman uçağı seçtiğin noktanın iki yanına dokuz bomba dizer; bütün bir yol kesimini yerle bir eder.' },
  { id: 'heavy', name: 'Ağır Bomba', short: 'AĞIR', unlock: 80, cooldown: 120, kind: 'bombs', bombs: 1, spread: 0, radius: 78, dmg: 1400,
    desc: 'Tek ve dev bir bomba. Çok geniş alanda yıkıcı hasar verir.' },
];
export const AIRSTRIKE = { ...AIR_OPTS[0], delay: AIR_DELAY };
// bekleme süresi 20., 40. ve 60. dalgalar püskürtülünce yarıya iner
export const airCdMul = (progress) => 0.5 ** Math.min(3, Math.floor(progress / 20));
// hava desteğinin hasarı dalgayla büyür (düşman canından biraz yavaş), yoksa ileri dalgalarda işe yaramaz
export const airDmgMul = (w) => Math.pow(waveHpMul(w) / TUNE.hp, 0.8);

// Konvoy hatları: dünya koordinatlarında denetim noktaları; her hat bunlardan geçen yumuşak bir eğridir.
// Karargâh haritanın ortasındadır. Batı hattı baştan açıktır; doğu, kuzey ve güney hatları LANE_WAVES'teki
// dalgalar püskürtülünce sırayla açılır. Kuzey ve güney hatları kısadır: karargâhın hemen üstünden ve altından girer.
export const LANES = [
  [[-40, 30], [15, 30], [42, 40], [50, 70], [50, 150], [52, 196], [66, 224], [90, 234], [114, 224], [128, 196], [130, 150], [130, 70],
    [136, 44], [150, 32], [164, 44], [170, 70], [171, 104], [182, 124], [210, 130]],
  [[520, 230], [465, 230], [438, 220], [430, 190], [430, 110], [428, 64], [414, 36], [390, 26], [366, 36], [352, 64], [350, 110], [350, 190],
    [344, 216], [330, 228], [316, 216], [310, 190], [309, 156], [298, 136], [270, 130]],
  [[286, -22], [286, 6], [278, 26], [258, 34], [226, 34], [207, 42], [201, 60], [208, 76], [226, 82], [237, 92], [240, 108]],
  [[194, 282], [194, 254], [202, 234], [222, 226], [254, 226], [273, 218], [279, 200], [272, 184], [254, 178], [243, 168], [240, 152]],
];
export const LANE_NAMES = ['Batı hattı', 'Doğu hattı', 'Kuzey hattı', 'Güney hattı'];
export const LANE_WAVES = [0, 20, 40, 60];     // i. hat, bu dalga püskürtülünce açılır (ilki baştan açık)
export const LANE2_WAVE = LANE_WAVES[1];
export const LANE_BONUS = [0, 600, 1500, 2500];   // hat açılırken verilen takviye bütçe
export const lanesAt = (w) => LANE_WAVES.filter((x) => w > x).length;   // w. dalgada açık hat sayısı
export const LANE_DELAY = 35;        // hat açıldıktan sonra ilk dalgaya kalan süre (sn)
// Yaklaşma yolu: yol haritanın batı kenarından LEAD birim daha geriye uzanır; düşmanlar orada, görüş alanının
// dışında doğar ve haritaya yürüyerek girer. Görüş alanının gerisinde hepsi aynı intikal hızıyla (MARCH_SPEED) ilerler,
// böylece dalganın haritaya varış sırası ve aralıkları değişmez; görünür şeride girmeden kendi hızlarına inerler.
export const LEAD = 228, MARCH_SPEED = 48, MARCH_FADE = 40;
export const APPROACH = 56;          // kameranın çerçeveye kattığı yaklaşma şeridi (giriş tarafında)
export const APPROACH_NS = 34;       // kuzey ve güney hatları açılınca üstte ve altta çerçeveye katılan şerit
export const MARCH_OUT = APPROACH + 36;    // harita kenarına bundan yakın olan herkes kendi hızındadır
export const ROAD_HALF = 12.5;       // yolun yarı genişliği
export const ROAD_CLEAR = 18;        // yol eksenine bundan yakın karelere kule kurulamaz

// Batı yakasını kuzeyden güneye kesen dere; x = RIVER.x(z). Batı hattı onu bir köprüyle geçer.
export const RIVER = { hw: 7, x: (z) => 90 + 4 * Math.sin(z * 0.03) + 2 * Math.sin(z * 0.011 + 1) };

// Karargâh haritanın ortasında, avlusuyla birlikte 4x3 kare kaplar.
export const HQ = { c0: 10, r0: 5, c1: 13, r1: 7, x: 12 * T, z: 6.5 * T };
// (karargâh silahları sabittir; kule kilitleri ve üst seviyeler aşağıda, TOWERS'ın altındadır)
// Karargâhın kendi silahları: çatıda iki makineli, biri batı biri doğu kapısına bakar. Satılmaz, yükseltilmez, vurulmaz.
export const HQ_GUNS = {
  def: { name: 'Karargâh makinelisi', kind: 'bullet', air: true, ground: true, turn: 8, levels: [{ dmg: 7, range: 82, rate: 6 }] },
  at: [[-15, -4, Math.PI], [13, -2, 0]],     // karargâh merkezine göre [x, z, ilk yön]
  y: 16.5,                                  // çatının yüksekliği
};

// İnşaatı engelleyen sahne nesneleri: [sütun, satır, model].
export const PROPS = [
  [0, 4, 'tree'], [0, 9, 'rock'], [1, 12, 'tree'], [3, 0, 'rock'], [5, 0, 'tree'], [3, 6, 'rock'], [5, 8, 'ruin'], [7, 5, 'crates'], [7, 9, 'tree'],
  [9, 0, 'tree'], [9, 10, 'rock'], [8, 12, 'tree'],
  [12, 3, 'tree'], [11, 9, 'hedgehog'], [15, 2, 'ruin'], [8, 10, 'crates'],
  [17, 0, 'tree'], [14, 12, 'rock'], [16, 3, 'tree'], [16, 7, 'hedgehog'], [19, 6, 'ruin'], [19, 10, 'crates'], [18, 12, 'rock'],
  [20, 12, 'tree'], [22, 0, 'tree'], [22, 5, 'crates'], [23, 3, 'tree'], [23, 8, 'rock'],
];

export const TARGET_MODES = ['first', 'strong', 'near'];
export const TARGET_MODE_NAMES = { first: 'En öndeki', strong: 'En güçlü', near: 'En yakın' };

export const REPAIR_RATE = 0.25;     // tam yıkık bir kulenin anında onarımı, yatırılan paranın bu kadarı
export const BUILD_REGEN = 0.06;     // dalga arasında saniyede kendiliğinden onarılan can oranı
export const QUIET_REGEN = 0.025;    // dalga sürerken, bir süredir vurulmayan mevzinin onarım hızı
export const QUIET_AFTER = 4;        // "bir süre": son isabetten sonra geçmesi gereken saniye

// Kuleler. levels[0] temel, [1] ve [2] yükseltmeler (cost = o seviyeye geçiş bedeli, hp = dayanıklılık).
export const TOWERS = {
  mg: {
    name: 'Makineli Yuva', short: 'MAKİNELİ', key: '1', kind: 'bullet', air: true, ground: true, turn: 9,
    desc: 'Seri ateş. Piyade ve hafif araçları biçer, helikopteri vurur. Zırha karşı zayıf; kum torbaları sağlamdır.',
    levels: [
      { cost: 70, dmg: 5, range: 64, rate: 7, hp: 260 },
      { cost: 65, dmg: 8, range: 70, rate: 8, hp: 340 },
      { cost: 130, dmg: 12, range: 78, rate: 10, hp: 440 },
    ],
  },
  cannon: {
    name: 'Tanksavar Top', short: 'TANKSAVAR', key: '2', kind: 'shell', air: false, ground: true, turn: 3.2,
    desc: 'Ağır mermi zırhı deler. Yavaş döner; hava hedefini vuramaz.',
    levels: [
      { cost: 130, dmg: 52, range: 84, rate: 0.9, splash: 9, hp: 300 },
      { cost: 110, dmg: 88, range: 92, rate: 1.0, splash: 10, hp: 390 },
      { cost: 210, dmg: 150, range: 100, rate: 1.15, splash: 12, hp: 500 },
    ],
  },
  missile: {
    name: 'Füze Bataryası', short: 'FÜZE', key: '3', kind: 'missile', air: true, ground: true, turn: 4, airMul: 1.7,
    desc: 'Güdümlü füze, uzun menzil. Önce hava hedefini seçer ve ona fazladan hasar verir.',
    levels: [
      { cost: 210, dmg: 70, range: 118, rate: 0.5, splash: 15, hp: 170 },
      { cost: 160, dmg: 115, range: 128, rate: 0.6, splash: 17, hp: 220 },
      { cost: 280, dmg: 180, range: 140, rate: 0.75, splash: 20, hp: 290 },
    ],
  },
  mortar: {
    name: 'Havan', short: 'HAVAN', key: '4', kind: 'mortar', air: false, ground: true, turn: 3,
    desc: 'Çok uzaktan alan hasarı. Yakınını ve havayı vuramaz; düşman ateşinin dışında kalabilir.',
    levels: [
      { cost: 170, dmg: 48, range: 150, minRange: 42, rate: 0.4, splash: 26, hp: 190 },
      { cost: 140, dmg: 80, range: 165, minRange: 42, rate: 0.45, splash: 29, hp: 250 },
      { cost: 250, dmg: 130, range: 180, minRange: 42, rate: 0.52, splash: 33, hp: 320 },
    ],
  },
  flame: {
    name: 'Alev Makinesi', short: 'ALEV', key: '5', unlock: 2, kind: 'flame', air: false, ground: true, turn: 5,
    desc: 'Kısa menzilde önündeki herkesi yakar; tutuşanlar yanmaya devam eder. Zırha az işler, havayı vuramaz.',
    levels: [
      { cost: 150, dmg: 7, range: 50, rate: 5, cone: 0.38, burn: 6, burnT: 2.5, hp: 280 },
      { cost: 120, dmg: 11, range: 55, rate: 5, cone: 0.4, burn: 10, burnT: 2.8, hp: 360 },
      { cost: 220, dmg: 16, range: 61, rate: 5, cone: 0.44, burn: 16, burnT: 3.2, hp: 460 },
    ],
  },
  laser: {
    name: 'Lazer Kulesi', short: 'LAZER', key: '6', unlock: 5, kind: 'beam', air: true, ground: true, turn: 7,
    desc: 'Kesintisiz ışın zırhı yok sayar. Aynı hedefte kaldıkça ısınır, hasarı üç katına çıkar. Kalabalığa karşı zayıf, kırılgan.',
    levels: [
      { cost: 240, dmg: 28, range: 96, rate: 0, ramp: 2.6, hp: 160 },
      { cost: 190, dmg: 46, range: 104, rate: 0, ramp: 2.4, hp: 210 },
      { cost: 320, dmg: 72, range: 114, rate: 0, ramp: 2.2, hp: 270 },
    ],
  },
  emp: {
    name: 'EMP Kulesi', short: 'EMP', key: '7', unlock: 8, kind: 'emp', air: true, ground: true, turn: 0,
    desc: 'Hasar vermez. Darbesi menzildeki araç ve helikopterleri yavaşlatır, silahlarını susturur. Piyadeye etkisi yoktur.',
    levels: [
      { cost: 180, dmg: 0, range: 70, rate: 0.25, slow: 0.55, dur: 2.2, hp: 180 },
      { cost: 140, dmg: 0, range: 80, rate: 0.28, slow: 0.48, dur: 2.5, hp: 240 },
      { cost: 230, dmg: 0, range: 92, rate: 0.32, slow: 0.4, dur: 2.9, hp: 300 },
    ],
  },
  rail: {
    name: 'Ray Topu', short: 'RAY TOPU', key: '8', unlock: 11, kind: 'rail', air: true, ground: true, turn: 2.6,
    desc: 'Manyetik hızlandırıcı. Atışı menzil boyunca düz bir hat çizer, hattaki her hedefi zırhına bakmadan deler. Çok yavaş dolar.',
    levels: [
      { cost: 420, dmg: 260, range: 150, rate: 0.3, width: 5, hp: 240 },
      { cost: 320, dmg: 420, range: 162, rate: 0.34, width: 5.5, hp: 310 },
      { cost: 520, dmg: 660, range: 176, rate: 0.4, width: 6, hp: 400 },
    ],
  },
  salvo: {
    name: 'Salvo Roketatar', short: 'SALVO', key: '9', unlock: 15, kind: 'salvo', air: true, ground: true, turn: 3.4, airMul: 1.2,
    desc: 'Art arda güdümlü roket yağdırır; her roket alan hasarı verir. Kalabalık kolları ve helikopter sürülerini dağıtır.',
    levels: [
      { cost: 480, dmg: 85, range: 132, rate: 0.26, burst: 4, splash: 17, hp: 260 },
      { cost: 360, dmg: 125, range: 142, rate: 0.28, burst: 5, splash: 19, hp: 330 },
      { cost: 580, dmg: 180, range: 154, rate: 0.3, burst: 6, splash: 22, hp: 420 },
    ],
  },
  // Her 20 dalgada bir açılan ağır silahlar: yeni hatlarla aynı dalgalarda gelirler.
  // shot: atış sesi ve efekti; inMap: yalnız harita içindeki hedefi seçer (çok uzun menzil yaklaşma yoluna taşmasın).
  gatling: {
    name: 'Döner Top', short: 'DÖNER TOP', key: 'z', unlock: 20, kind: 'bullet', shot: 'gatling', air: true, ground: true, turn: 8,
    desc: 'Altı namlulu döner top. Saniyede onlarca mermi sıkar; piyadeyi, hafif araçları ve helikopterleri eritir. Ağır zırhta mermisi körelir.',
    levels: [
      { cost: 520, dmg: 15, range: 92, rate: 13, hp: 380 },
      { cost: 400, dmg: 22, range: 100, rate: 15, hp: 480 },
      { cost: 640, dmg: 32, range: 108, rate: 17, hp: 600 },
    ],
  },
  howitzer: {
    name: 'Obüs', short: 'OBÜS', key: 'c', unlock: 40, kind: 'mortar', shot: 'howitzer', inMap: true, air: false, ground: true, turn: 1.6,
    desc: 'Ağır topçu. Haritanın öbür ucundaki hatta bile mermi düşürür, geniş alanı yerle bir eder. Yakınını ve havayı vuramaz; çok yavaş dolar.',
    levels: [
      { cost: 900, dmg: 480, range: 270, minRange: 70, rate: 0.17, splash: 42, hp: 420 },
      { cost: 700, dmg: 760, range: 290, minRange: 70, rate: 0.19, splash: 46, hp: 540 },
      { cost: 1100, dmg: 1200, range: 310, minRange: 70, rate: 0.21, splash: 50, hp: 680 },
    ],
  },
  drone: {
    name: 'İHA Rampası', short: 'İHA', key: 'v', unlock: 60, kind: 'missile', shot: 'drone', inMap: true, air: true, ground: true, turn: 3,
    desc: 'Kamikaze İHA fırlatır. Haritanın neresinde olursa olsun hedefini bulur, üstüne dalar ve patlar. Pahalıdır, yavaş dolar.',
    levels: [
      { cost: 1400, dmg: 1500, range: 330, rate: 0.14, splash: 28, hp: 340 },
      { cost: 1100, dmg: 2400, range: 350, rate: 0.16, splash: 31, hp: 440 },
      { cost: 1700, dmg: 3800, range: 370, rate: 0.18, splash: 34, hp: 560 },
    ],
  },
};
export const TOWER_ORDER = ['mg', 'cannon', 'missile', 'mortar', 'flame', 'laser', 'emp', 'rail', 'salvo', 'gatling', 'howitzer', 'drone'];
export const AIR_KEY = '0';

// Üst seviyeler: her kulenin ilk üç seviyesi baştan açıktır. Sonraki seviyeler ("elit") her ELITE_EVERY dalgada bir
// açılır ve üçüncü seviyenin değerlerinden türetilir. unlock: bu dalga püskürtülünce açılır.
export const BASE_LEVELS = 3, ELITE_EVERY = 10, MAX_LEVEL = 7;
// Yükseltme bedelleri tablodaki değerlerin bu katıdır (kurma bedeli değişmez); elit seviyeler de buna göre ucuzlar.
export const UPGRADE_COST_MUL = 0.8;
for (const k of TOWER_ORDER) {
  const L = TOWERS[k].levels;
  for (let lv = 1; lv < BASE_LEVELS; lv++) L[lv].cost = Math.round(L[lv].cost * UPGRADE_COST_MUL / 5) * 5;
  const b = L[BASE_LEVELS - 1];
  for (let lv = BASE_LEVELS; lv <= MAX_LEVEL; lv++) {
    const n = lv - BASE_LEVELS + 1, o = { ...b, unlock: n * ELITE_EVERY };
    o.cost = Math.round(b.cost * 0.9 * Math.pow(1.55, n) / 10) * 10;
    o.dmg = Math.round(b.dmg * Math.pow(1.45, n));
    o.hp = Math.round(b.hp * Math.pow(1.3, n) / 10) * 10;
    o.range = Math.round(b.range * (1 + 0.04 * n));
    if (b.rate) o.rate = +(b.rate * (1 + 0.05 * n)).toFixed(3);
    if (b.splash) o.splash = +(b.splash * (1 + 0.06 * n)).toFixed(1);
    if (b.burn) o.burn = Math.round(b.burn * Math.pow(1.45, n));
    if (b.ramp) o.ramp = +(b.ramp * Math.pow(0.94, n)).toFixed(2);
    if (b.slow) { o.slow = +(b.slow * Math.pow(0.92, n)).toFixed(3); o.dur = +(b.dur + 0.25 * n).toFixed(2); }
    if (b.burst) o.burst = b.burst + Math.ceil(n / 2);
    L.push(o);
  }
}

// Dalga sonu hediyeleri: her püskürtülen dalgadan sonra biri rastgele verilir.
export const GIFTS = {
  cash: { name: 'Ek bütçe', w: 3 },
  life: { name: 'Karargâh onarımı', w: 3, lives: 2 },
  air: { name: 'Hava desteği hazır', w: 2 },
  upgrade: { name: 'Bedelsiz yükseltme', w: 2 },
  boost: { name: 'Cephane takviyesi', w: 2, mul: 1.25 },
  armor: { name: 'Zırh takviyesi', w: 2, mul: 0.6 },
};
export function giftCash(w) { return Math.round((40 + 8 * w) / 5) * 5; }

// Düşmanlar. armor: her isabetten düşülen sabit değer (en az 1 hasar işler).
// gun: kulelere açtığı ateş (kind: mg anında isabet, shell/rocket mermi; turret: namlu hedefe döner).
// body: aracın çizildiği ölçüye göre yarı boyu (l) ve yarı eni (w). Araçlar üst üste binmez: arkadaki öndekinin
// hızına iner, sığıyorsa yanından geçer. Yol dar olduğundan yan yana geçerken araçlar yolun kenarından SHOULDER
// birim dışarı taşabilir. crush: paletli ağır araç, enkazın üstünden geçer.
export const SHOULDER = 3.5;
export const WRECK_LIFE = 6.5;       // vurulan aracın enkazı yolu bu kadar saniye kapatır
export const ENEMIES = {
  infantry: { name: 'Piyade', hp: 20, speed: 17, armor: 0, bounty: 4, leak: 1, r: 3, barW: 7, barY: 12, soft: true },
  jeep: { name: 'Cip', body: { l: 9.8, w: 6.5 }, hp: 58, speed: 33, armor: 0, bounty: 8, leak: 1, r: 7, barW: 12, barY: 13, gun: { kind: 'mg', range: 50, dmg: 1.3, rate: 1, y: 10, len: 3 } },
  truck: { name: 'Kamyon', body: { l: 13.8, w: 6.8 }, hp: 150, speed: 19, armor: 1, bounty: 12, leak: 2, r: 9, barW: 16, barY: 17, cargo: 3 },
  apc: { name: 'ZPT', body: { l: 12.7, w: 7.4 }, hp: 270, speed: 16, armor: 3, bounty: 20, leak: 3, r: 9, barW: 16, barY: 15, gun: { kind: 'mg', range: 58, dmg: 2, rate: 1.2, y: 11, len: 8 } },
  tank: { name: 'Tank', body: { l: 13.2, w: 8.0, crush: true }, hp: 540, speed: 12, armor: 6, bounty: 34, leak: 5, r: 10, barW: 18, barY: 16, gun: { kind: 'shell', range: 76, dmg: 17, rate: 0.16, turret: true, y: 11, len: 14 } },
  heli: { name: 'Helikopter', hp: 170, speed: 25, armor: 1, bounty: 28, leak: 4, r: 9, barW: 16, barY: 16, air: true, alt: 30, gun: { kind: 'rocket', range: 56, dmg: 5, rate: 0.3, y: 3, len: 6 } },
  mlrs: { name: 'Roketatar', body: { l: 13.8, w: 6.8 }, hp: 190, speed: 14, armor: 1, bounty: 26, leak: 2, r: 9, barW: 16, barY: 17, gun: { kind: 'rocket', range: 128, dmg: 13, rate: 0.14, splash: 16, turret: true, y: 13, len: 6 } },
  boss: { name: 'Ağır Tank', body: { l: 17.5, w: 10.6, crush: true }, hp: 1900, speed: 8, armor: 8, bounty: 220, leak: 10, r: 14, barW: 28, barY: 24, boss: true, gun: { kind: 'shell', range: 92, dmg: 40, rate: 0.2, turret: true, y: 15, len: 20 } },
};

// Dalgalar: [tür, adet, aralık(sn), başlangıç(sn)].
export const WAVES = [
  [['infantry', 8, 1.0, 0]],
  [['infantry', 10, 0.8, 0], ['jeep', 3, 1.6, 7]],
  [['jeep', 6, 1.3, 0], ['infantry', 10, 0.7, 4]],
  [['truck', 4, 2.4, 0], ['infantry', 8, 0.7, 6]],
  [['apc', 2, 3.5, 0], ['jeep', 8, 1.1, 5]],
  [['infantry', 12, 0.6, 0], ['heli', 3, 3.0, 6]],
  [['apc', 4, 2.6, 0], ['truck', 4, 2.2, 5], ['infantry', 10, 0.6, 12]],
  [['tank', 2, 5.0, 0], ['jeep', 8, 1.0, 6], ['mlrs', 1, 0, 10]],
  [['heli', 6, 2.2, 0], ['apc', 4, 2.6, 4]],
  [['infantry', 12, 0.6, 0], ['apc', 4, 2.8, 4], ['boss', 1, 0, 12]],
  [['jeep', 16, 0.7, 0], ['truck', 6, 1.8, 6], ['mlrs', 2, 5.0, 8]],
  [['tank', 5, 3.4, 0], ['apc', 6, 2.2, 6]],
  [['heli', 10, 1.6, 0], ['infantry', 20, 0.45, 3], ['mlrs', 2, 5.0, 8]],
  [['tank', 8, 2.8, 0], ['truck', 8, 1.7, 5]],
  [['apc', 10, 1.7, 0], ['tank', 6, 3.0, 6], ['heli', 6, 2.2, 10], ['mlrs', 3, 4.0, 12]],
  [['jeep', 30, 0.45, 0], ['infantry', 30, 0.35, 2]],
  [['tank', 12, 2.2, 0], ['heli', 6, 2.4, 8], ['mlrs', 3, 4.0, 10]],
  [['apc', 16, 1.3, 0], ['heli', 12, 1.5, 6]],
  [['tank', 14, 1.9, 0], ['jeep', 20, 0.6, 4], ['heli', 10, 1.6, 12], ['mlrs', 4, 3.5, 14]],
  [['tank', 10, 2.0, 0], ['heli', 8, 1.8, 6], ['boss', 2, 9, 10], ['apc', 10, 1.5, 20], ['mlrs', 4, 3.5, 24]],
];
export const SCRIPTED_WAVES = WAVES.length;

// 20. dalgadan sonrası üretilir: beş temalı bir döngü (zırh, hava + sürü, ikmal kolu, karma, ağır tank), sayılar
// yavaşça artar. Düşmanın bir kısmı doğu hattından gelir; bu pay ilk üç dalgada %20'den %50'ye çıkar.
// Dönen satırlar: [tür, adet, aralık, başlangıç, hat].
function generated(w) {
  const k = w - SCRIPTED_WAVES, g = Math.min(2.2, 1 + 0.05 * k), n = (x) => Math.max(1, Math.round(x * g));
  const th = (k - 1) % 5;
  const groups = th === 0 ? [['tank', n(10), 2.2, 0], ['apc', n(10), 1.6, 5], ['mlrs', n(3), 4, 10]]
    : th === 1 ? [['heli', n(10), 1.7, 0], ['jeep', n(18), 0.6, 3], ['infantry', n(24), 0.4, 6]]
    : th === 2 ? [['truck', n(8), 1.6, 0], ['apc', n(12), 1.4, 4], ['heli', n(6), 2.2, 10], ['mlrs', n(3), 4, 12]]
    : th === 3 ? [['tank', n(12), 2.0, 0], ['jeep', n(16), 0.6, 4], ['heli', n(8), 1.8, 10], ['mlrs', n(4), 3.5, 14]]
    : [['tank', n(8), 2.2, 0], ['heli', n(8), 1.8, 6], ['boss', Math.min(6, 1 + Math.floor(k / 5)), 8, 10], ['apc', n(10), 1.5, 18], ['mlrs', n(4), 3.5, 22]];
  // hatlara dağıtım: doğunun payı %20'den yarıya çıkar; kuzey (41+) ve güney (61+) %12 ile başlar, dörtte bire yaklaşır
  const share = Math.min(0.5, 0.2 + 0.1 * (k - 1)), out = [], L = lanesAt(w);
  const fN = L > 2 ? Math.min(0.25, 0.12 + 0.03 * (w - LANE_WAVES[2] - 1)) : 0, fS = L > 3 ? Math.min(0.22, 0.12 + 0.03 * (w - LANE_WAVES[3] - 1)) : 0;
  for (const [type, cnt, gap, at] of groups) {
    if (cnt === 1) { const lane = w % L; out.push([type, 1, gap, at + (lane ? gap * 0.5 : 0), lane]); continue; }   // tek birlik: hatlar sırayla
    const north = Math.round(cnt * fN), south = Math.round(cnt * fS), rest = cnt - north - south;
    const east = Math.round(rest * share), west = rest - east;
    if (west) out.push([type, west, gap * cnt / west, at, 0]);
    if (east) out.push([type, east, gap * cnt / east, at + gap * 0.5, 1]);
    if (north) out.push([type, north, gap * cnt / north, at + gap * 0.25, 2]);
    if (south) out.push([type, south, gap * cnt / south, at + gap * 0.75, 3]);
  }
  return out;
}
const _gen = new Map();
export function waveDef(w) {
  if (w <= SCRIPTED_WAVES) return WAVES[w - 1];
  if (!_gen.has(w)) _gen.set(w, generated(w));
  return _gen.get(w);
}

export const TUNE = { hp: 1.15, atk: 1 };   // zorluk çarpanları: düşman canı ve düşman ateşi (denge testi bunları tarar)
// 20. dalgadan sonra can ayrıca üstel büyür: oyun sonsuzdur ama hat er geç yarılır
export function waveHpMul(w) { return TUNE.hp * (1 + 0.11 * (w - 1) + 0.008 * (w - 1) * (w - 1)) * (w > SCRIPTED_WAVES ? Math.pow(1.045, w - SCRIPTED_WAVES) : 1); }
export function waveAtkMul(w) { return TUNE.atk * (1 + 0.03 * (w - 1)); }
export function waveBonus(w) { return 40 + 6 * w; }
export const DIFFICULTIES = [
  { id: 'easy', name: 'Kolay', hp: 0.9, atk: 0.6 },
  { id: 'normal', name: 'Normal', hp: 1.15, atk: 1 },
  { id: 'hard', name: 'Zor', hp: 1.4, atk: 1.15 },
];
