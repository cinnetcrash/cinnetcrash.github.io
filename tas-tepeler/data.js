'use strict';
// Oyunun bütün tanımları: kaynaklar, çağlar, birimler, yapılar, bilgiler, totemler, yerleşimler.
let N = 64;                         // açık oyunun harita kenarı (kare); eski kayıtlar 64
const savasBoy = n => n > 6 ? 136 : n > 4 ? 112 : 90;   // klan sayısına göre savaş vadisi
const BOY = 90;                     // yeni vadilerin kenarı
const RES = ['food', 'wood', 'stone', 'flint', 'faith'];
// Kilerdeki mallar. y: yiyecek toplamına sayılır
const MAL = {
  meyve: { n: 'Yemiş', y: 1 }, elma: { n: 'Elma', y: 1 }, tahil: { n: 'Tahıl', y: 1 }, un: { n: 'Un', y: 1 }, ekmek: { n: 'Ekmek', y: 1 }, et: { n: 'Et', y: 1 }, balik: { n: 'Balık', y: 1 },
  su: { n: 'Su' }, sarap: { n: 'Elma şarabı' }, mizrak: { n: 'Mızrak' }, ok: { n: 'Ok' },
};
const RN = { food: 'Yiyecek', wood: 'Odun', stone: 'Taş', flint: 'Çakmaktaşı', faith: 'İnanç' }; for (const k in MAL) RN[k] = MAL[k].n;
// Klasik çağdan sonra aynı kaynak maden olarak anılır
const madenMi = () => typeof G === 'object' && G && G.age >= 9; Object.defineProperty(RN, 'flint', { enumerable: true, get: () => madenMi() ? 'Maden' : 'Çakmaktaşı' });

const AGES = [
  { n: 'Ateşten önce', d: 'Gece karanlık, kurtlar yakın.' },
  { n: 'Ateş çağı', d: 'Ocak yandı. Kulübe, ambar ve av kampı kurabilirsin.', c: { wood: 20, flint: 10 }, s: 0 },
  { n: 'Dikilitaş çağı', d: 'Tapınak çemberi, okçu, şaman ve yontma atölyesi.', c: { food: 180, wood: 130, flint: 35 }, s: 25, pop: 8 },
  { n: 'Tarım çağı', d: 'Siyez tarlaları ve ağıllar. Yiyecek artık tükenmez.', c: { food: 320, wood: 200, stone: 160 }, s: 30, pil: 3 },
  { n: 'Çömlek çağı', d: 'Kerpiç, sur, kapı ve gözcü kulesi.', c: { food: 500, wood: 360, stone: 280, faith: 60 }, s: 35, pil: 4 },
  { n: 'Bakır çağı', d: 'Bakır silahlar, kerpiç kaplı surlar ve sınırsız ustalık.', c: { food: 750, wood: 550, stone: 480, flint: 120, faith: 100 }, s: 40, pil: 5 },
  { n: 'Tunç çağı', d: 'At evcilleşir, ahır kurulur. Surlar mazgallanır.', c: { food: 900, wood: 650, stone: 650, flint: 150, faith: 130 }, s: 42, pil: 6 },
  { n: 'Demir çağı', d: 'Demir savaşçı ve atlı okçu. Surlar kesme taştan örülür.', c: { food: 1150, wood: 850, stone: 900, flint: 200, faith: 160 }, s: 44, pil: 7 },
  { n: 'Kale çağı', d: 'Zırhlı atlı ve kale suru. Kuleler iki hedefi birden oklar.', c: { food: 1450, wood: 1050, stone: 1200, flint: 240, faith: 190 }, s: 46, pil: 8 },
  { n: 'Klasik çağ', d: 'Roma düzeni: lejyoner, balista ve kuşatma atölyesi. Tablet evi akademi olur, çatılar kiremitlenir.', c: { food: 1750, wood: 1250, stone: 1450, flint: 280, faith: 210 }, s: 48, pil: 8 },
  { n: 'Ortaçağ', d: 'Şövalye ve arbaletçi. Ahşap iskeletli evler, yuvarlak burçlar; akademi medreseye döner.', c: { food: 2050, wood: 1450, stone: 1700, flint: 350, faith: 230 }, s: 50, pil: 9 },
  { n: 'Barut çağı', d: 'Tüfekli ve top. Osmanlı evleri, üniversite ve dökümhane.', c: { food: 2400, wood: 1700, stone: 2000, flint: 450, faith: 240 }, s: 52, pil: 9 },
  { n: 'Sanayi çağı', d: 'Buhar, tuğla ve baca. Piyade yetişir, fabrika kurulur.', c: { food: 2750, wood: 1950, stone: 2300, flint: 550, faith: 250 }, s: 54, pil: 10 },
  { n: 'Dünya savaşları çağı', d: 'Tank sahaya iner, beton sığınaklar yükselir.', c: { food: 3100, wood: 2200, stone: 2600, flint: 700, faith: 260 }, s: 56, pil: 10 },
  { n: '2000’ler', d: 'Cam ve çelik. Modern asker, ana muharebe tankı, araştırma merkezi ve uydu.', c: { food: 3500, wood: 2450, stone: 2900, flint: 850, faith: 270 }, s: 60, pil: 11 },
];
// Her çağda dikilebilecek en çok taş: çember ancak son çağda tamamlanır
const PILS = [0, 0, 4, 5, 7, 8, 9, 10, 10, 11, 11, 11, 11, 11, 12];
// Son çağdan sonra: sınırsız gelecek adımları
const ALTIN = { n: 'Gelecek adımı', d: 'Toplama, saldırı ve can +%5, yapılar +%10. Sınırsız yükselir.', c: { food: 4200, wood: 2900, stone: 3400, flint: 1100, faith: 300 }, s: 70 };
// Sur, kapı ve kulenin çağlara göre hâli (Çömlek, Bakır, Tunç, Demir, Kale, Klasik … 2000'ler)
const KAD = {
  duvar: ['Taş sur', 'Kerpiç sur', 'Mazgallı sur', 'Kesme taş sur', 'Kale suru', 'Roma suru', 'Ortaçağ suru', 'Topçu suru', 'Tuğla sur', 'Beton sur', 'Güvenlik duvarı'],
  kapi: ['Kapı', 'Kerpiç kapı', 'Mazgallı kapı', 'Kesme taş kapı', 'Kale kapısı', 'Roma kapısı', 'Asma kapı', 'Topçu kapısı', 'Demir kapı', 'Zırhlı kapı', 'Güvenlik kapısı'],
  kule: ['Gözcü kulesi', 'Kerpiç kule', 'Mazgallı kule', 'Kesme taş kule', 'Kale burcu', 'Roma kulesi', 'Yuvarlak burç', 'Topçu kulesi', 'Tuğla kule', 'Beton kule', 'Radar kulesi'],
};

// Evlerin çağlara göre hâli
const EVK = ['Kulübe', 'Taş temelli ev', 'Kerpiç ev', 'İki katlı ev', 'Taş konak', 'Roma evi', 'Ahşap iskeletli ev', 'Osmanlı evi', 'Tuğla ev', 'Beton ev', 'Modern ev'];
// Çağla adı değişen öteki yapılar: [çağ, ad], sondan başa bakılır
const CADI = {
  okul: [[6, 'Tablet evi'], [9, 'Akademi'], [10, 'Medrese'], [11, 'Üniversite'], [14, 'Araştırma merkezi']],
  dokum: [[9, 'Kuşatma atölyesi'], [11, 'Dökümhane'], [12, 'Fabrika']],
  avkampi: [[0, 'Av kampı'], [9, 'Kışla']], atolye: [[0, 'Yontma atölyesi'], [9, 'Zanaat atölyesi']],
};

// hp, atk, r(menzil), cd, sp(hız), t(üretim süresi), age, pop. bit: yetiştirilebildiği son çağ (yerini yenisi alır)
// mer: attığı şey (ok, dev ok, kurşun, gülle); al: patlamanın yarıçapı; ar: araç, eve giremez; okh: ok harcar
const U = {
  insan: { n: 'Toplayıcı', d: 'Toplar, kurar, avlanır.', hp: 40, atk: 3, r: .9, cd: 1.2, sp: 1.75, c: { food: 50 }, t: 11, age: 0, pop: 1 },
  mizrak: { n: 'Mızraklı', d: 'Yakın dövüş. Kampın kalkanı, atlılara karşı %60 sert vurur.', kars: 1, hp: 75, atk: 7, r: 1, cd: 1.1, sp: 1.8, c: { food: 60, mizrak: 1 }, t: 14, age: 1, bit: 9, pop: 1, mil: 1 },
  okcu: { n: 'Okçu', d: 'Uzaktan vurur, yakında kırılgan. Her atışta bir ok harcar; ok biterse taş atar.', hp: 45, atk: 6, r: 5.2, cd: 1.4, sp: 1.8, c: { food: 50, wood: 25, ok: 10 }, t: 16, age: 2, bit: 9, okh: 1, pop: 1, mil: 1 },
  kopek: { n: 'Köpek', d: 'Çok hızlı. Kurt evcilleştirme gerekir.', hp: 48, atk: 5, r: .9, cd: .75, sp: 2.9, c: { food: 70 }, t: 10, age: 2, pop: 1, mil: 1, tech: 'kurt' },
  saman: { n: 'Şaman', d: 'Yakınındakileri iyileştirir, inanç üretir.', hp: 45, atk: 2, r: 3, cd: 1.6, sp: 1.6, c: { food: 100, flint: 20 }, t: 20, age: 2, pop: 1 },
  savasci: { n: 'Bakır savaşçı', d: 'Ağır ve güçlü.', hp: 140, atk: 14, r: 1, cd: 1.1, sp: 1.65, c: { food: 110, flint: 30, stone: 30 }, t: 20, age: 5, bit: 8, pop: 1, mil: 1 },
  demir: { n: 'Demir savaşçı', d: 'Kılıç ve kalkan. Yaya savaşçıların en güçlüsü.', hp: 210, atk: 20, r: 1, cd: 1.1, sp: 1.65, c: { food: 150, flint: 45, stone: 60 }, t: 24, age: 7, bit: 9, pop: 1, mil: 1 },
  atli: { n: 'Atlı mızraklı', d: 'Çok hızlı ve dayanıklı. Mızraklılardan sakın.', hp: 150, atk: 15, r: 1.15, cd: 1.1, sp: 2.9, c: { food: 170, flint: 20, mizrak: 1 }, t: 22, age: 6, bit: 9, pop: 1, mil: 1, at: 1, tech: 'yilkici' },
  atokcu: { n: 'Atlı okçu', d: 'Uzaktan vurur, hızla yer değiştirir. Ok harcar.', hp: 95, atk: 11, r: 5, cd: 1.3, sp: 2.8, c: { food: 170, wood: 60, ok: 20 }, t: 24, age: 7, bit: 10, okh: 1, pop: 1, mil: 1, at: 1, tech: 'yilkici' },
  zirhli: { n: 'Zırhlı atlı', d: 'Atı da zırhlı. Ağır, pahalı ve ezici.', hp: 300, atk: 25, r: 1.15, cd: 1.15, sp: 2.5, c: { food: 260, stone: 90, flint: 80 }, t: 30, age: 8, bit: 9, pop: 1, mil: 1, at: 1, tech: 'yilkici' },
  lejyoner: { n: 'Lejyoner', d: 'Büyük kalkan, kısa kılıç. Sırayı bozmaz.', hp: 280, atk: 24, r: 1, cd: 1, sp: 1.7, c: { food: 170, flint: 50, stone: 50 }, t: 24, age: 9, bit: 10, pop: 1, mil: 1 },
  balista: { n: 'Balista', d: 'Kargı boyunda ok atar. Yapılara çok sert vurur, yavaştır.', hp: 200, atk: 38, r: 8, cd: 3, sp: 1.2, c: { wood: 260, stone: 80, flint: 60 }, t: 30, age: 9, bit: 10, pop: 1, mil: 1, ar: 1, bm: 2.2, mer: 'dev' },
  arbaletci: { n: 'Arbaletçi', d: 'Zırh delen ok. Yavaş kurar, sert vurur. Ok harcar.', hp: 130, atk: 23, r: 6, cd: 1.9, sp: 1.75, c: { food: 130, wood: 70, ok: 12 }, t: 20, age: 10, bit: 10, pop: 1, mil: 1, okh: 1 },
  sovalye: { n: 'Şövalye', d: 'Mızrağı ve zırhıyla safları yarar.', hp: 430, atk: 34, r: 1.2, cd: 1.15, sp: 2.65, c: { food: 320, stone: 90, flint: 120 }, t: 32, age: 10, bit: 12, pop: 1, mil: 1, at: 1, tech: 'yilkici' },
  tufekli: { n: 'Tüfekli', d: 'Tek atış, ağır hasar. Doldurması zaman alır.', hp: 180, atk: 36, r: 6.6, cd: 2.1, sp: 1.8, c: { food: 170, wood: 60, flint: 60 }, t: 20, age: 11, bit: 11, pop: 1, mil: 1, mer: 'kursun' },
  top: { n: 'Top', d: 'Surları döver, gülle düştüğü yeri dağıtır.', hp: 320, atk: 80, r: 9, cd: 3.8, sp: 1.15, c: { wood: 280, stone: 160, flint: 200 }, t: 36, age: 11, bit: 12, pop: 1, mil: 1, ar: 1, bm: 2.4, mer: 'gulle', al: 1.4 },
  piyade: { n: 'Piyade', d: 'Sürgülü tüfek, çelik miğfer. Hızlı ve uzun menzilli.', hp: 250, atk: 28, r: 7.2, cd: 1.25, sp: 1.9, c: { food: 210, flint: 80 }, t: 18, age: 12, bit: 13, pop: 1, mil: 1, mer: 'kursun' },
  tank: { n: 'Tank', d: 'Paletli zırh. Kurşun işlemez, surun üstüne yürür.', hp: 950, atk: 95, r: 7.5, cd: 2.8, sp: 1.6, c: { food: 260, stone: 300, flint: 360 }, t: 40, age: 13, bit: 13, pop: 1, mil: 1, ar: 1, bm: 1.8, mer: 'gulle', al: 1.3 },
  asker: { n: 'Modern asker', d: 'Kompozit yelek, seri atış.', hp: 340, atk: 17, r: 7.6, cd: .5, sp: 2, c: { food: 260, flint: 120 }, t: 18, age: 14, pop: 1, mil: 1, mer: 'kursun' },
  tank2: { n: 'Ana muharebe tankı', d: 'Çok hızlı, çok zırhlı, uzaktan vurur.', hp: 1500, atk: 130, r: 8.6, cd: 2.3, sp: 2.2, c: { food: 350, stone: 420, flint: 520 }, t: 44, age: 14, pop: 1, mil: 1, ar: 1, bm: 1.8, mer: 'gulle', al: 1.5 },
  rmizrak: { n: 'Rakip mızraklı', kars: 1, hp: 55, atk: 6, r: 1, cd: 1.2, sp: 1.6, mil: 1 },
  rokcu: { n: 'Rakip okçu', hp: 38, atk: 5, r: 4.8, cd: 1.6, sp: 1.6, mil: 1 },
  reis: { n: 'Rakip reis', hp: 260, atk: 16, r: 1.1, cd: 1.3, sp: 1.45, mil: 1 },
  ryikici: { n: 'Rakip yıkıcı', hp: 95, atk: 8, r: 1, cd: 1.5, sp: 1.35, mil: 1, bm: 2.6 },
  ratli: { n: 'Rakip atlı', hp: 105, atk: 10, r: 1.15, cd: 1.2, sp: 2.6, mil: 1, at: 1 },
  kurt: { n: 'Kurt', hp: 32, atk: 5, r: .9, cd: 1.1, sp: 2.2 },
  ceylan: { n: 'Ceylan', hp: 18, atk: 0, r: 1, cd: 1, sp: 2.5, meat: 130 },
  yilki: { n: 'Yılkı atı', hp: 60, atk: 0, r: 1, cd: 1, sp: 3, meat: 260, at: 1 },
  okuz: { n: 'Yaban öküzü', hp: 110, atk: 8, r: 1, cd: 1.5, sp: 1.5, meat: 380 },
};

const B = {
  ocak: { n: 'Ocak', d: 'Klanın kalbi. İnsan yetiştirir, kaynak kabul eder, geceyi aydınlatır.', s: 3, hp: 900, t: 1, vis: 9, drop: 1 },
  kulube: { n: 'Kulübe', d: '+5 nüfus, çağ atladıkça iyileşir ve genişler. Geceleri aydınlatır. İçine 5 kişi sığınır.', s: 2, hp: 220, t: 16, c: { wood: 40 }, age: 1, pop: 5, vis: 8.5, lt: 6, ev: 5 },
  stok: { n: 'Stok alanı', d: 'Odun, taş, çakmaktaşı ve silahlar burada istiflenir. Toplama alanına yakın kur.', s: 3, hp: 180, t: 8, c: { wood: 25 }, age: 1, vis: 5, lt: 3, walk: 1, drop: 'mal' },
  ambar: { n: 'Ambar', d: 'Yiyecek ve içki burada saklanır. Tarlaya, yemişliğe ya da dereye yakın kur.', s: 2, hp: 260, t: 16, c: { wood: 60 }, age: 1, vis: 6, lt: 4, drop: 'gida' },
  ates: { n: 'Ateş yeri', d: 'İkinci bir ocak: geceyi aydınlatır, kurtları uzak tutar, klanı neşelendirir. İstediğin kadar kur.', s: 1, hp: 160, t: 8, c: { wood: 40, flint: 8 }, age: 1, vis: 8.5, lt: 8.5 },
  silahlik: { n: 'Silah ustası', d: 'İçinde çalışan usta odun ve çakmaktaşından mızrak ve ok yapar.', s: 2, hp: 280, t: 18, c: { wood: 70 }, age: 1, vis: 5, lt: 4, is: { c: 'silah', n: 2 } },
  avkampi: { n: 'Av kampı', d: 'Savaşçı ve köpek yetiştirir.', s: 2, hp: 320, t: 22, c: { wood: 100, flint: 10 }, age: 1, vis: 6, lt: 4 },
  atolye: { n: 'Yontma atölyesi', d: 'Yeni bilgiler araştırır.', s: 2, hp: 280, t: 24, c: { wood: 120, stone: 40 }, age: 2, vis: 5, lt: 4 },
  tapinak: { n: 'Tapınak çemberi', d: 'On iki dikilitaş. Her biri klana bir hayvanın gücünü verir.', s: 5, hp: 1600, t: 40, c: { wood: 100, stone: 120 }, age: 2, lt: 6, vis: 9, one: 1 },
  tarla: { n: 'Siyez tarlası', d: 'Tahıl verir. En çok 3 kişi çalışır, hiç tükenmez.', s: 2, hp: 100, t: 14, c: { wood: 60 }, age: 3, vis: 3, walk: 1, is: { c: 'tahil', n: 3, t: 1 } },
  bahce: { n: 'Elma bahçesi', d: 'Elma verir. En çok 2 kişi çalışır, hiç tükenmez.', s: 3, hp: 120, t: 18, c: { wood: 90 }, age: 3, vis: 3, walk: 1, is: { c: 'elma', n: 2, t: 1 } },
  degirmen: { n: 'Değirmen', d: 'Bir kişi çalışır, tahılı taşta öğütüp un yapar.', s: 2, hp: 260, t: 18, c: { wood: 60, stone: 80 }, age: 3, vis: 4, lt: 3.5, is: { c: 'un', n: 1 } },
  firin: { n: 'Fırın', d: 'Bir kişi çalışır. Undan ekmek pişirir, 2 un 3 ekmek eder.', s: 2, hp: 260, t: 18, c: { stone: 110, wood: 40 }, age: 3, vis: 4, lt: 5, is: { c: 'ekmek', n: 1 } },
  sirahane: { n: 'Şıra evi', d: 'Bir kişi çalışır. Elmayı küplerde mayalayıp şarap yapar, klan mutlu olur.', s: 2, hp: 240, t: 20, c: { wood: 110, stone: 40 }, age: 3, vis: 4, lt: 3.5, is: { c: 'sarap', n: 1 } },
  agil: { n: 'Ağıl', d: 'Koyun ve keçi. İşçisiz et verir.', s: 3, hp: 240, t: 24, c: { food: 150, wood: 120 }, age: 3, vis: 4 },
  duvar: { n: 'Taş sur', d: 'Akıncıları durdurur. Art arda dizilir.', s: 1, hp: 420, t: 5, c: { stone: 12 }, age: 4, vis: 2, multi: 1, kad: 1 },
  kapi: { n: 'Kapı', d: 'Yalnız senin klanın geçer.', s: 1, hp: 420, t: 8, c: { wood: 20, stone: 15 }, age: 4, vis: 2, gate: 1, kad: 1 },
  kule: { n: 'Gözcü kulesi', d: 'Menziline gireni oklar. İçine 5 kişi girer, savaşçılar atışı hızlandırır.', s: 1, hp: 480, t: 24, c: { wood: 60, stone: 110 }, age: 4, vis: 10, lt: 5, ev: 5, atk: 9, r: 6.5, cd: 1.3, kad: 1 },
  ahir: { n: 'Ahır', d: 'Atlı savaşçı yetiştirir, at bilgilerini araştırır.', s: 3, hp: 520, t: 30, c: { wood: 320, stone: 160 }, age: 6, vis: 6, lt: 4.5 },
  okul: { n: 'Tablet evi', d: 'Bilim burada ilerler. Çağla birlikte akademi, medrese, üniversite ve araştırma merkezi olur.', s: 3, hp: 520, t: 34, c: { food: 250, wood: 300, stone: 320 }, age: 6, vis: 6, lt: 4.5 },
  dokum: { n: 'Kuşatma atölyesi', d: 'Ağır silah yapar: balista, sonra top, en sonunda tank.', s: 3, hp: 620, t: 36, c: { wood: 480, stone: 520, flint: 120 }, age: 9, vis: 6, lt: 4.5 },
  rcadir: { n: 'Rakip çadırı', d: 'Hepsini yıkarsan akınlar bir süre durur.', s: 2, hp: 380, t: 1, vis: 0 },
};
const BUILD = ['kulube', 'stok', 'ambar', 'ates', 'avkampi', 'silahlik', 'atolye', 'tapinak', 'tarla', 'bahce', 'degirmen', 'firin', 'sirahane', 'agil', 'duvar', 'kapi', 'kule', 'ahir', 'okul', 'dokum'];

// at: araştırıldığı yapı. inf: sınırsız tekrar.
const T = {
  pisirme: { n: 'Pişirme', d: 'Yiyecek toplama +%20', at: 'ocak', age: 1, c: { food: 80, wood: 60 }, t: 20 },
  deri: { n: 'Dikili deri', d: 'Bütün birimlerin canı +%15', at: 'ocak', age: 1, c: { food: 120, flint: 20 }, t: 24 },
  balta: { n: 'Taş balta', d: 'Odun toplama +%25', at: 'atolye', age: 2, c: { wood: 100, flint: 30 }, t: 22 },
  kizak: { n: 'Halat ve kızak', d: 'Taş toplama +%30', at: 'atolye', age: 2, c: { wood: 150, food: 100 }, t: 26 },
  uc: { n: 'Çakmaktaşı uç', d: 'Saldırı +%20', at: 'atolye', age: 2, c: { flint: 80, wood: 80 }, t: 28 },
  kurt: { n: 'Kurt evcilleştirme', d: 'Av kampında köpek yetişir', at: 'avkampi', age: 2, c: { food: 180 }, t: 26 },
  orak: { n: 'Orak', d: 'Tarla verimi +%30', at: 'atolye', age: 3, c: { flint: 80, wood: 120 }, t: 28 },
  maya: { n: 'Mayalanma', d: 'Dikilitaş şölenleri %20 ucuz, inanç +%25', at: 'atolye', age: 3, c: { food: 300, stone: 60 }, t: 32 },
  suru: { n: 'Sürü bakımı', d: 'Ağıl verimi +%40, sürü salgınları hafif geçer', at: 'atolye', age: 3, c: { food: 250, faith: 40 }, t: 32 },
  comlek: { n: 'Çömlek', d: 'Taşıma kapasitesi +8', at: 'atolye', age: 4, c: { stone: 150, wood: 200 }, t: 34 },
  kerpic: { n: 'Kerpiç', d: 'Yapıların canı +%50', at: 'atolye', age: 4, c: { food: 200, stone: 250 }, t: 34 },
  bakir: { n: 'Bakır alet', d: 'Bütün toplama +%20', at: 'atolye', age: 5, c: { wood: 400, stone: 400, flint: 100 }, t: 45 },
  silah: { n: 'Bakır silah', d: 'Saldırı +%30', at: 'atolye', age: 5, c: { food: 500, stone: 400, flint: 150 }, t: 45 },
  yilkici: { n: 'At evcilleştirme', d: 'Ahırda atlı savaşçı yetişir', at: 'ahir', age: 6, c: { food: 500, wood: 200 }, t: 36 },
  kosum: { n: 'Koşum', d: 'Yük atları: taşıma kapasitesi +10', at: 'ahir', age: 6, c: { food: 400, wood: 350 }, t: 40 },
  nal: { n: 'Nal', d: 'Atlıların hızı +%12', at: 'ahir', age: 7, c: { stone: 500, flint: 200 }, t: 44 },
  tunc: { n: 'Tunç silah', d: 'Saldırı +%25', at: 'atolye', age: 6, c: { food: 800, stone: 600, flint: 250 }, t: 50 },
  tuncal: { n: 'Tunç alet', d: 'Bütün toplama +%20', at: 'atolye', age: 6, c: { wood: 700, stone: 700, flint: 150 }, t: 50 },
  demirci: { n: 'Demir dövme', d: 'Saldırı +%30', at: 'atolye', age: 7, c: { food: 1200, stone: 1000, flint: 350 }, t: 55 },
  zirh: { n: 'Pul zırh', d: 'Bütün birimlerin canı +%25', at: 'atolye', age: 7, c: { food: 1200, stone: 800, flint: 300 }, t: 55 },
  harc: { n: 'Kireç harcı', d: 'Sur, kapı ve kulelerin canı +%40', at: 'atolye', age: 8, c: { stone: 1800, wood: 1000 }, t: 60 },
  usta: { n: 'Usta eller', d: 'Toplama +%5, sınırsız', at: 'atolye', age: 5, c: { food: 400, wood: 400, faith: 60 }, t: 40, inf: 1 },
  yazi: { n: 'Yazı', d: 'Araştırma ve yetiştirme kayıtları tutulur: araştırma hızı +%20', at: 'okul', age: 6, c: { food: 500, wood: 300, faith: 60 }, t: 40 },
  takvim: { n: 'Takvim', d: 'Tarla verimi +%25', at: 'okul', age: 6, c: { food: 600, stone: 300, faith: 60 }, t: 40 },
  matematik: { n: 'Matematik', d: 'Yapıların canı +%20, kule atışı +%15', at: 'okul', age: 7, c: { food: 700, stone: 700, faith: 80 }, t: 45 },
  felsefe: { n: 'Felsefe', d: 'İnanç +%25, araştırma hızı +%15', at: 'okul', age: 9, c: { food: 1200, stone: 700, faith: 120 }, t: 50 },
  yol: { n: 'Taş yollar', d: 'Herkes %10 hızlı yürür', at: 'okul', age: 9, c: { food: 900, stone: 1400 }, t: 50 },
  kemer: { n: 'Su kemeri', d: 'Su kendiliğinden ocağa akar, klan mutlu olur', at: 'okul', age: 9, c: { wood: 700, stone: 1600 }, t: 55 },
  cebir: { n: 'Cebir', d: 'Bütün toplama +%12', at: 'okul', age: 10, c: { food: 1500, wood: 1000, faith: 140 }, t: 55 },
  tip: { n: 'Tıp', d: 'Birim canı +%12, yaralar ışıkta üç kat hızlı kapanır', at: 'okul', age: 10, c: { food: 1800, flint: 300, faith: 140 }, t: 55 },
  matbaa: { n: 'Matbaa', d: 'Araştırma hızı +%30', at: 'okul', age: 11, c: { food: 1800, wood: 1500, flint: 300 }, t: 60 },
  barut: { n: 'Barut değirmeni', d: 'Tüfek, top ve tank atışı +%20, kule atışı +%25', at: 'okul', age: 11, c: { food: 1800, wood: 1200, flint: 700 }, t: 60 },
  buhar: { n: 'Buhar gücü', d: 'Bütün toplama +%20', at: 'okul', age: 12, c: { food: 2200, wood: 1800, flint: 700 }, t: 65 },
  elektrik: { n: 'Elektrik', d: 'İşlikler iki kat hızlı çalışır, yapılar %25 uzağı aydınlatır', at: 'okul', age: 12, c: { food: 2200, stone: 2000, flint: 900 }, t: 65 },
  penisilin: { n: 'Penisilin', d: 'Birim canı +%15, evlerde yaralar çok hızlı iyileşir', at: 'okul', age: 13, c: { food: 3000, stone: 1500, flint: 800 }, t: 70 },
  seri: { n: 'Seri üretim', d: 'Yetiştirme hızı +%35', at: 'dokum', age: 13, c: { food: 2600, wood: 2000, flint: 1200 }, t: 70 },
  internet: { n: 'İnternet', d: 'Araştırma hızı +%40, toplama +%12', at: 'okul', age: 14, c: { food: 3500, stone: 2200, flint: 1500 }, t: 75 },
  uydu: { n: 'Uydu', d: 'Bütün vadi her an görünür', at: 'okul', age: 14, c: { food: 4000, stone: 3000, flint: 2000 }, t: 80 },
  gen: { n: 'Gen bilimi', d: 'Tarla verimi +%40, birim canı +%12', at: 'okul', age: 14, c: { food: 4500, stone: 2500, flint: 1500 }, t: 80 },
  dans: { n: 'Savaş dansı', d: 'Saldırı ve can +%5, sınırsız', at: 'avkampi', age: 5, c: { food: 500, flint: 80, faith: 60 }, t: 40, inf: 1 },
};

// Dikilitaşlara kazınan hayvanlar
const TOT = {
  tilki: { n: 'Tilki', d: 'Çakmaktaşı toplama +%30' },
  domuz: { n: 'Yaban domuzu', d: 'Birim canı +%10' },
  turna: { n: 'Turna', d: 'Yürüme hızı +%7' },
  akbaba: { n: 'Akbaba', d: 'Ölen her birim 15 inanç bırakır' },
  yilan: { n: 'Yılan', d: 'Ocak ve kule atışı +%35' },
  akrep: { n: 'Akrep', d: 'Saldırı +%10' },
  boga: { n: 'Yaban öküzü', d: 'Yiyecek toplama +%14' },
  leopar: { n: 'Leopar', d: 'Vuruş hızı +%9' },
  ceylan: { n: 'Ceylan', d: 'Yetiştirme hızı +%14' },
  orumcek: { n: 'Örümcek', d: 'Odun toplama +%14' },
  ordek: { n: 'Ördek', d: 'İnanç üretimi +%25' },
  koyun: { n: 'Yaban koyunu', d: 'Taş toplama +%14' },
};

const RITES = {
  bereket: { n: 'Bereket ayini', d: '60 sn boyunca toplama iki kat', c: { faith: 60 } },
  yagmur: { n: 'Yağmur duası', d: 'Yemişler, buğday ve ağaçlar tazelenir', c: { faith: 70 } },
  ofke: { n: 'Ataların öfkesi', d: 'Görünen bütün düşmanlara 45 hasar', c: { faith: 90 } },
};

// Kalıcı ata mirası
const PERKS = {
  kor: { n: 'Kor taşıyanlar', d: 'Ocak ve ateşler geceleri yarı odun yakar. Yenilirsen ateşle başlarsın', c: 10, max: 1 },
  soy: { n: 'Kalabalık soy', d: 'Hemen +1 toplayıcı; yenilirsen o kadar kalabalık başlarsın', c: 6, max: 6 },
  el: { n: 'Usta el', d: 'Toplama +%8', c: 8, max: 99 },
  azik: { n: 'Dolu azık', d: 'Hemen +100 yiyecek, odun ve +40 taş; yenilirsen başlangıçta da', c: 5, max: 20 },
  uc: { n: 'Keskin uç', d: 'Saldırı ve can +%8', c: 8, max: 99 },
  tas: { n: 'Taşın dili', d: 'Dikilitaş maliyeti −%6', c: 9, max: 8 },
  kusak: { n: 'Hızlı kuşak', d: 'Yetiştirme ve araştırma +%8', c: 7, max: 12 },
  yer: { n: 'Ocak başı', d: '+4 nüfus yeri', c: 6, max: 15 },
};

const SITES = [
  { n: 'Göbeklitepe', p: 'Şanlıurfa', d: 'Germuş dağlarının sırtı. Kireçtaşı bol, su uzak.', wet: 0, tree: .9, rock: 1.2, herd: 1.2, g: [[190, 158, 88], [160, 148, 76]] },
  { n: 'Karahantepe', p: 'Şanlıurfa', d: 'Tek Tek dağları. Kayalık ve kurak, ama taş ustaları için cennet.', wet: 0, tree: .7, rock: 1.6, herd: 1, g: [[196, 150, 92], [170, 140, 80]] },
  { n: 'Sayburç', p: 'Şanlıurfa', d: 'Leoparlı kabartmanın köyü. Sürüler kalabalık.', wet: .2, tree: .9, rock: 1, herd: 1.8, g: [[186, 160, 90], [150, 150, 78]] },
  { n: 'Nevali Çori', p: 'Hilvan', d: 'Fırat kıyısında verimli bir vadi.', wet: 1, tree: 1.2, rock: .9, herd: 1, g: [[160, 158, 84], [122, 142, 74]] },
  { n: 'Çayönü', p: 'Ergani', d: 'Dicle havzası. Orman sık, av bol.', wet: .8, tree: 1.5, rock: .8, herd: 1.3, g: [[148, 152, 80], [108, 134, 70]] },
  { n: 'Aşıklı Höyük', p: 'Aksaray', d: 'Melendiz kıyısı. Obsidyen yakın.', wet: 1, tree: .9, rock: 1, herd: 1.2, fl: 2, g: [[178, 160, 104], [140, 146, 88]] },
  { n: 'Çatalhöyük', p: 'Konya ovası', d: 'Geniş ova, sulak toprak. Taş az, yiyecek çok.', wet: 1.3, tree: 1, rock: .6, herd: 1.5, g: [[170, 164, 92], [126, 148, 80]] },
];

const NODE = {
  tree: { n: 'Yabani fıstık ağacı', r: 'wood', a: 110, blk: 1 },
  bush: { n: 'Yemiş çalısı', r: 'food', m: 'meyve', a: 160, blk: 1 },
  wheat: { n: 'Yabani buğday', r: 'food', m: 'tahil', a: 90, blk: 0 },
  stone: { n: 'Kireçtaşı', r: 'stone', a: 450, blk: 1 },
  flint: { get n() { return madenMi() ? 'Maden yatağı' : 'Çakmaktaşı yatağı'; }, r: 'flint', a: 220, blk: 1 },
  meat: { n: 'Av eti', r: 'food', m: 'et', a: 130, blk: 0 },
  elma: { n: 'Yaban elması', r: 'food', m: 'elma', a: 200, blk: 1 },
  balik: { n: 'Balık sürüsü', r: 'food', m: 'balik', a: 180, blk: 0 },
};

const LORE = [
  ['Ateş', 'İnsanlar ateşi Göbeklitepe’den yüz binlerce yıl önce denetim altına almıştı. Oyun bu uzun yolu bir geceye sığdırıyor.'],
  ['Göbeklitepe', 'Yaklaşık MÖ 9600–8200 arasında kullanıldı. Kazıları 1995’te Klaus Schmidt başlattı, 2018’de UNESCO Dünya Mirası listesine girdi. Yapıldığı sırada yerleşik tarım henüz yoktu.'],
  ['T biçimli dikilitaşlar', 'Çoğu araştırmacı bunları soyutlanmış insan figürleri sayar: bazılarında kol, el ve kemer kabartması var. D yapısının ortasındaki iki taş yaklaşık 5,5 metre boyunda.'],
  ['Kazınmış hayvanlar', 'Tilki, yılan, yaban domuzu, turna, akbaba, akrep, yaban öküzü, örümcek ve ördek kabartmaları gerçekten bulundu. Akbaba ve akrep 43 numaralı dikilitaşta yan yana durur.'],
  ['Tapınağı gömmek', 'Schmidt yapıların bilerek doldurulduğunu düşünüyordu. Yeni çalışmalar yamaçtan kayan toprağın da payı olduğunu öne sürüyor; tartışma sürüyor. Oyunda çemberi gömüp aynı vadide yenisini kurabilmen ilk görüşten esinlendi.'],
  ['Siyez', 'Evcil siyez buğdayının genetik olarak en yakın yabani akrabaları, Göbeklitepe’ye yakın Karacadağ çevresinde bulundu.'],
  ['Mayalanma', 'Göbeklitepe’deki büyük taş teknelerin bira benzeri bir içecek için kullanılmış olabileceği öne sürüldü. Kanıt kesin değil.'],
  ['Ekmek', 'Bilinen en eski ekmek kırıntıları Ürdün’deki Shubayqa 1’den, yaklaşık 14.400 yıl öncesinden: tarımdan binlerce yıl eski. Yabani tahıl öğütülüp yassı ekmek yapılmıştı.'],
  ['Şarap ve maya', 'Ezilen meyvenin kabuğundaki yabani mayalar şekeri alkole çevirir; ilk şaraplar büyük olasılıkla böyle, kendiliğinden oluştu. Kimyasal izi bilinen en eski üzüm şarabı Gürcistan’dan, yaklaşık MÖ 6000. Elma şarabı oyunun yakıştırması.'],
  ['Sürüler ve hastalık', 'Hayvanlarla iç içe yaşam bruselloz gibi zoonozların insana geçişini kolaylaştırdı. Oyundaki sürü salgınları buna gönderme.'],
  ['Nevali Çori', 'Atatürk Barajı’nın suları altında kaldı. Bazı buluntuları Şanlıurfa Müzesi’nde sergileniyor.'],
  ['At', 'Atın evcilleştirilmesi Göbeklitepe’den binlerce yıl sonradır: kanıtlar MÖ 4. ve 3. binyıl bozkırlarını gösterir. Sonraki çağlar da öyle; oyun bu uzun zamanı tek bir vadide sıkıştırıyor.'],
  ['Yazı ve tablet', 'Bilinen en eski yazı Mezopotamya’da, MÖ 4. binyılın sonunda ortaya çıktı. İlk tabletlerin çoğu tahıl, koyun ve işçi hesabıdır.'],
  ['Harran ve medreseler', 'Göbeklitepe’ye bir günlük yürüyüş uzaklığındaki Harran, erken Ortaçağda gökbilim ve çevirileriyle tanınan bir bilim kentiydi.'],
  ['Su kemerleri', 'Roma kentlerine su, kilometrelerce uzaktan yalnız eğimle taşınırdı; kemerler bu hattın küçük ama en görünen parçasıydı.'],
  ['Penisilin', 'Alexander Fleming 1928’de küfün bakterileri öldürdüğünü fark etti. Seri üretimi İkinci Dünya Savaşı yıllarında başladı.'],
  ['Taş Tepeler bugün', 'Bölgede kazılar sürüyor; Karahantepe, Sayburç ve başka höyüklerde her yıl yeni yapılar bulunuyor.'],
  ['Çatalhöyük', 'Evler bitişikti, sokak yoktu; içeri damdaki açıklıktan merdivenle girilirdi.'],
];

// Her gün bir mevsim. plant: yabani yiyecek, farm: tarla, grow: yenilenme hızı
const SEAS = [
  { n: 'ilkbahar', d: 'Yemiş ve buğday iki kat hızlı yenilenir.', plant: 1, farm: 1, grow: 2 },
  { n: 'yaz', d: 'Tarlalar %25 fazla verir.', plant: 1, farm: 1.25, grow: 1 },
  { n: 'sonbahar', d: 'Yabani yiyecek toplama %25 hızlı. Kışa hazırlan.', plant: 1.25, farm: 1.1, grow: .6 },
  { n: 'kış', d: 'Yabani yiyecek ve tarla yarı verir, ocak iki kat odun yakar. Klan stoktan yer, geceleri ışığın dışı dondurur.', plant: .55, farm: .5, grow: .2 },
];

const DIFS = [
  { n: 'Sakin', d: 'Küçük ve seyrek akınlar', size: .55, hp: .85, gap: 1.4, fr: 1 },
  { n: 'Dengeli', d: 'Birkaç yönden akın, sert kış', size: 1.2, hp: 1.05, gap: .95, fr: 2, cold: .5, eat: .025 },
  { n: 'Çetin', d: 'Üç yönden kalabalık akın, acımasız kış', size: 1.65, hp: 1.2, gap: .8, fr: 3, cold: .9, eat: .045 },
];

// Haritada keşfedilecek yerler
const FINDS = {
  magara: { n: 'Sığınak mağarası', d: 'İçeride saklanan iki kişi klana katıldı.' },
  mezar: { n: 'Ata mezarı', d: 'Kafatasları özenle dizilmiş. +45 inanç' },
  terk: { n: 'Terk edilmiş kamp', d: '+120 odun, +90 yiyecek' },
  pinar: { n: 'Şifalı pınar', d: 'Herkes iyileşti, 45 saniye toplama iki kat.' },
  obsidyen: { n: 'Obsidyen ocağı', d: '+70 çakmaktaşı' },
  resim: { n: 'Kaya resmi', d: '' },
};

// Kalıcı başarılar; p: miras puanı
const ACH = {
  ates: { n: 'İlk kıvılcım', d: 'Ateşi yak', p: 1, t: () => G.lit },
  dost: { n: 'İlk dost', d: 'Bir köpeğin olsun', p: 1, t: () => cntU('kopek') > 0 },
  tas: { n: 'Taş ayağa kalkar', d: 'İlk dikilitaşı dik', p: 1, t: () => dikili() > 0 },
  kasif: { n: 'Kâşif', d: 'Bir yerleşimde 5 yer keşfet', p: 2, t: () => G.st.finds >= 5 },
  kis: { n: 'Kışı atlattık', d: 'İlk kışın sonunu gör', p: 2, t: () => dayN() >= 5 },
  yirmi: { n: 'Köy olduk', d: '25 kişilik klan', p: 1, t: () => pop() >= 25 },
  elli: { n: 'Kalabalık ocak', d: '50 kişilik klan', p: 3, t: () => pop() >= 50 },
  kamp: { n: 'Karşı tepe sustu', d: 'Bir rakip kampını yık', p: 2, t: () => G.st.camps > 0 },
  avci: { n: 'Usta avcı', d: 'Bir yerleşimde 60 av ve düşman', p: 2, t: () => G.st.kill >= 60 },
  ambar: { n: 'Dolu ambar', d: 'Aynı anda 2000 yiyecek', p: 1, t: () => G.res.food >= 2000 },
  somun: { n: 'İlk somun', d: 'Kilerde 20 ekmek olsun', p: 2, t: () => G.k.ekmek >= 20 },
  neseli: { n: 'Gülen ocak', d: 'Mutluluk 80’e ulaşsın', p: 2, t: () => G.mut >= 80 },
  bakir: { n: 'Bakırın parıltısı', d: 'Bakır çağına ulaş', p: 3, t: () => G.age >= 5 },
  binici: { n: 'Yele ve rüzgâr', d: 'İlk atlını yetiştir', p: 2, t: () => G.units.some(u => u.team === 0 && U[u.k].at) },
  kale: { n: 'Kale kapısı', d: 'Kale çağına ulaş', p: 5, t: () => G.age >= 8 },
  altin: { n: 'Bin yılın dönümü', d: 'İlk gelecek adımını at', p: 5, t: () => (G.alt || 0) > 0 },
  cember: { n: 'Tam çember', d: 'On iki dikilitaşı dik', p: 4, t: () => pillars() >= 12 },
  on: { n: 'On gün', d: 'Bir yerleşimde 10. güne ulaş', p: 2, t: () => dayN() >= 10 },
  goc: { n: 'Toprağın altında', d: 'Tamamladığın tapınağı göm', p: 2, t: () => G.run >= 1 },
  kervan: { n: 'Obsidyen yolu', d: 'Beş kervanı komşu vadilere ulaştır', p: 2, t: () => G.w.tic >= 5 },
  ittifak: { n: 'Aynı ateşin başında', d: 'Bir komşuyla ittifak kur', p: 3, t: () => G.w.c.some((c, i) => i !== G.site && c.al) },
  akin: { n: 'Uzak davullar', d: 'Komşu vadiye yaptığın bir akını kazan', p: 2, t: () => G.w.zafer > 0 },
  yedi: { n: 'Yedi tepe', d: 'Yedi tapınak göm', p: 10, t: () => G.run >= 7 },
};

// Sürüm: index.html içindeki ?v= değerleriyle aynı olmalı
const VER = '0.25.0-beta';
const REPO = 'https://github.com/cinnetcrash/gobektepe-tarihsel-strateji-oyunu';
