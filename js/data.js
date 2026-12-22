'use strict';
/* Oyunun bütün sayıları ve yerleşimi burada. Tasarım kitabı da bu dosyadan okur. */

const TUNE = {
  player: { hp: 100, st: 100, dmg: 24, walk: 4.3, lockWalk: 3.5, sprint: 6.9, flasks: 4, heal: 55 },
  level: { hp: 14, st: 9, dmg: 0.075, cost: l => Math.round(180 * Math.pow(1.22, l - 1) / 10) * 10 },
  stamina: { regen: 42, delay: 0.55, sprint: 13, roll: 21 },
  roll: { dur: 0.62, iframe: [0.03, 0.42], speed: 8.2 },
  yel: { cost: 50, perHit: 9, dmg: 2.1, poise: 40 },
  glow: { full: 2500, sight: 0.7, dmg: 0.2 },
  crit: 2.4, bossCrit: 1.7, eye: 1.6, spit: 1.35,
  fire: { time: 45, dmg: 0.25 }, slots: 2
};

/* Oyuncunun vuruşları. hit: etkin aralık (sn), st: harcanan dayanç, poise: denge hasarı, big: sarsan darbe, fx: [etki, an] */
const MOVES = {
  l1: { clip: 'l1', dur: 0.60, hit: [0.19, 0.31], range: 2.1, arc: 150, dmg: 1.0, poise: 12, st: 13, lunge: [0.08, 0.26, 4.6], chain: 0.36, next: 'l2' },
  l2: { clip: 'l2', dur: 0.58, hit: [0.17, 0.29], range: 2.1, arc: 150, dmg: 1.0, poise: 12, st: 13, lunge: [0.06, 0.24, 4.6], chain: 0.35, next: 'l3' },
  l3: { clip: 'l3', dur: 0.78, hit: [0.28, 0.39], range: 2.4, arc: 80, dmg: 1.45, poise: 20, st: 17, lunge: [0.14, 0.34, 6.0], chain: 0.52, next: 'l1', big: true },
  hv: { clip: 'hv', dur: 1.05, hit: [0.56, 0.68], range: 2.6, arc: 90, dmg: 2.0, poise: 36, st: 26, lunge: [0.44, 0.62, 7.0], chain: 0.86, next: 'l1', hold: 0.40, big: true },
  sk: { clip: 'sk', dur: 0.95, hit: [0.42, 0.52], range: 2.3, arc: 170, dmg: 1.0, poise: 20, st: 14, lunge: [0.3, 0.44, 3.0], chain: 0.75, next: 'l1', fx: ['gale', 0.43] },
  ra: { clip: 'l1', dur: 0.62, hit: [0.18, 0.34], range: 3.1, arc: 230, dmg: 1.25, poise: 18, st: 12, lunge: [0, 0, 0], chain: 0.42, next: 'ra' },
  /* kargı: uzun ve dar */
  g1: { clip: 'g1', dur: 0.62, hit: [0.19, 0.30], range: 3.4, arc: 46, dmg: 0.95, poise: 10, st: 12, lunge: [0.10, 0.27, 4.4], chain: 0.38, next: 'g2' },
  g2: { clip: 'g2', dur: 0.62, hit: [0.19, 0.30], range: 3.4, arc: 46, dmg: 0.95, poise: 10, st: 12, lunge: [0.10, 0.27, 4.4], chain: 0.38, next: 'g3' },
  g3: { clip: 'g3', dur: 0.88, hit: [0.31, 0.46], range: 3.1, arc: 220, dmg: 1.25, poise: 20, st: 17, lunge: [0.12, 0.36, 3.4], chain: 0.62, next: 'g1', big: true },
  gv: { clip: 'gv', dur: 1.05, hit: [0.52, 0.65], range: 3.8, arc: 40, dmg: 2.0, poise: 30, st: 25, lunge: [0.42, 0.60, 12], chain: 0.86, next: 'g1', hold: 0.36, big: true },
  gs: { clip: 'gs', dur: 1.05, hit: [0.36, 0.64], range: 3.2, arc: 130, dmg: 2.2, poise: 42, st: 14, lunge: [0.34, 0.60, 27], chain: 0.84, next: 'g1', big: true, pierce: true, fx: ['rush', 0.34] },
  gr: { clip: 'g1', dur: 0.62, hit: [0.16, 0.34], range: 4.2, arc: 110, dmg: 1.1, poise: 24, st: 12, lunge: [0, 0, 0], chain: 0.44, next: 'gr', rush: true },
  /* gürz: yavaş ve ağır */
  b1: { clip: 'b1', dur: 0.96, hit: [0.36, 0.49], range: 2.3, arc: 130, dmg: 1.6, poise: 34, st: 20, lunge: [0.20, 0.40, 4.4], chain: 0.64, next: 'b2', big: true },
  b2: { clip: 'b2', dur: 0.98, hit: [0.36, 0.49], range: 2.3, arc: 150, dmg: 1.6, poise: 34, st: 20, lunge: [0.20, 0.40, 4.4], chain: 0.64, next: 'b1', big: true },
  bv: { clip: 'bv', dur: 1.42, hit: [0.80, 0.94], range: 2.9, arc: 110, dmg: 2.8, poise: 72, st: 34, lunge: [0.58, 0.80, 5.5], chain: 1.16, next: 'b1', hold: 0.54, big: true, fx: ['thud', 0.88] },
  bs: { clip: 'bs', dur: 1.36, hit: [0.76, 0.88], range: 2.6, arc: 120, dmg: 1.2, poise: 40, st: 18, lunge: [0.50, 0.72, 4], chain: 1.1, next: 'b1', big: true, fx: ['quake', 0.84] },
  br: { clip: 'l1', dur: 0.72, hit: [0.18, 0.36], range: 2.9, arc: 230, dmg: 1.7, poise: 36, st: 17, lunge: [0, 0, 0], chain: 0.52, next: 'br' }
};

/* Silahlar. ic: simge sırası, tip: [kabza y, kabza z, uç y, uç z] vuruş izinin geçtiği iki nokta */
const ARMS = {
  kilic: { name: 'Er kılıcı', ic: 0, tip: [-.035, .25, .125, 1.06], light: 'l1', heavy: 'hv', skill: 'sk', ride: 'ra', kind: 'Kılıç', yel: 'Demir Yel', yelText: 'kılıçtan kopan rüzgâr uzağı keser.', text: 'Seninle birlikte gömülmüştü. Hızlıdır, üç darbeyi bağlar.' },
  kargi: { name: 'Oba kargısı', ic: 1, tip: [-.055, 1.05, -.055, 1.60], light: 'g1', heavy: 'gv', skill: 'gs', ride: 'gr', kind: 'Kargı', yel: 'Yel Atılışı', yelText: 'öne fırlar, önüne çıkan herkesi delip geçersin. O sırada sana vuramazlar.', text: 'Uzaktan dürter, üçüncü darbesi geniş savrulur. Dörtnala giderken vurursan iki kat keser.', where: 'Obanın güneyindeki kurganın tepesine saplı durur.' },
  gurz: { name: 'Şeşper', ic: 2, tip: [-.055, .52, -.055, .98], light: 'b1', heavy: 'bv', skill: 'bs', ride: 'br', kind: 'Gürz', yel: 'Yer Sarsan', yelText: 'yere inen darbe çevrendeki herkesi sarsar.', text: 'Yavaştır ama dengeyi en çabuk o kırar. Taşa ve kalın deriye karşı iyidir.', where: 'Doğudaki kurt sürüsünün arkasında, bir kurganın tepesinde.' }
};

/* Azık: kullandıkça biter, hızlı yuvadan kullanılır */
const GOODS = {
  kurut: { name: 'Kurut', ic: 5, text: 'Dayancını bir anda doldurur, 20 saniye boyunca da hızlı doldurur.', cost: 60, max: 9 },
  cira: { name: 'Çıra', ic: 6, text: 'Silahını tutuşturur. 45 saniye boyunca %25 sert vurursun.', cost: 140, max: 9 },
  uzerlik: { name: 'Üzerlik', ic: 7, text: 'Dumanı Yel’i uyandırır: Yel çubuğu tamamen dolar.', cost: 110, max: 9 },
  kutas: { name: 'Kut taşı', ic: 8, text: 'Kırınca içinden 250 kut çıkar. Ölünce kaybolmaz, sona sakla.', max: 99 }
};
/* Düşmandan çıkanlar: [azık, olasılık] */
const LOOT = { husk: [['kurut', .34]], spear: [['cira', .5]], wolf: [['kurut', .14], ['uzerlik', .1]], balbal: [['kutas', .6], ['uzerlik', .35]], alp: [['kutas', 1], ['cira', 1]] };

/* Düşmanlar. hits: {t: an, r: menzil, a: açı, d: hasar} */
const FOES = {
  husk: {
    name: 'Ocaksız', kind: 'human', hp: 72, poise: 26, walk: 1.5, run: 3.7, kut: 90, r: 0.42, sight: 15, h: 1.9,
    note: 'Yuvası dağılmış er. Yavaş kalkar, erken vurur; ilk hamlesini boşa düşür.',
    atks: [
      { clip: 'hSlash', name: 'Kesik', min: 0, max: 2.5, dur: 1.35, track: 0.5, hits: [{ t: 0.66, r: 2.2, a: 110, d: 17 }], lunge: [0.5, 0.68, 4.5], cd: 1.1, w: 3 },
      { clip: 'hDouble', name: 'Çift kesik', min: 0, max: 2.4, dur: 2.0, track: 1.0, hits: [{ t: 0.66, r: 2.2, a: 110, d: 14 }, { t: 1.2, r: 2.3, a: 120, d: 16 }], lunge: [1.05, 1.22, 5], cd: 1.6, w: 2 }
    ]
  },
  spear: {
    name: 'Kargılı', kind: 'human', hp: 86, poise: 30, walk: 1.5, run: 3.5, kut: 130, r: 0.42, sight: 17, h: 1.9,
    note: 'Menzille korkutur. Dürtüşün yanından yuvarlan, dibine gir.',
    atks: [
      { clip: 'hThrust', name: 'Dürtüş', min: 1.6, max: 4.8, dur: 1.6, track: 0.72, hits: [{ t: 0.86, r: 3.3, a: 34, d: 23 }], lunge: [0.72, 0.9, 9], cd: 1.3, w: 4 },
      { clip: 'hSlash', name: 'Sap savurma', min: 0, max: 2.4, dur: 1.4, track: 0.5, hits: [{ t: 0.66, r: 2.7, a: 140, d: 14 }], lunge: [0.5, 0.66, 2], cd: 1.2, w: 2 }
    ]
  },
  wolf: {
    name: 'Kül börü', kind: 'quad', hp: 40, poise: 12, walk: 2.4, run: 6.6, kut: 55, r: 0.5, sight: 19, h: 1.1,
    note: 'Tek başına zayıf, sürüyle ölümcül. Aynı anda en fazla ikisi saldırır.',
    atks: [
      { clip: 'bite', name: 'Kapma', min: 0, max: 2.1, dur: 1.0, track: 0.35, hits: [{ t: 0.46, r: 1.7, a: 90, d: 11 }], lunge: [0.32, 0.52, 7], cd: 1.5, w: 2 },
      { clip: 'pounce', name: 'Atılma', min: 2.6, max: 6.4, dur: 1.35, track: 0.45, hits: [{ t: 0.72, r: 1.7, a: 100, d: 16 }], lunge: [0.45, 0.8, 11], cd: 2.2, w: 3 }
    ]
  },
  balbal: {
    name: 'Uyanmış balbal', kind: 'human', hp: 190, poise: 78, walk: 1.5, run: 2.0, kut: 260, r: 0.62, sight: 4.3, h: 2.5,
    note: 'Doğuya bakmayan taş ölmemiştir. Uyurken vurursan ilk darbe ağır yaralar.',
    atks: [
      { clip: 'sSlam', name: 'Taş yumruk', min: 0, max: 3.0, dur: 2.2, track: 0.75, hits: [{ t: 1.0, r: 3.0, a: 90, d: 36 }], lunge: [0.85, 1.0, 4], cd: 1.2, w: 3, dust: 1.0 },
      { clip: 'sSweep', name: 'Kol savurma', min: 0, max: 3.0, dur: 2.0, track: 0.7, hits: [{ t: 0.95, r: 3.0, a: 200, d: 27 }], lunge: [0.8, 0.95, 3], cd: 1.2, w: 2 }
    ]
  },
  alp: {
    name: 'Kara Alp', kind: 'human', tough: true, duel: true, hp: 900, poise: 115, walk: 1.9, run: 5.0, kut: 1500, r: 0.45, sight: 8.5, h: 2.1, skin: 1,
    note: 'Göl kıyısında rakip bekler. Hamleleri seninkilerdir, yalnız daha ağır. Sıkışınca geri sıçrar. Kımız içtiğini görürse dürter.',
    atks: [
      { clip: 'k1', name: 'Kesik', min: 0, max: 2.9, dur: 1.45, track: 0.5, hits: [{ t: 0.64, r: 2.5, a: 130, d: 22 }], lunge: [0.5, 0.68, 6], cd: 0.6, w: 3 },
      { clip: 'k3', name: 'Üçlü zincir', min: 0, max: 3.0, dur: 2.8, track: 1.55, hits: [{ t: 0.63, r: 2.5, a: 130, d: 18 }, { t: 1.0, r: 2.5, a: 130, d: 18 }, { t: 1.77, r: 2.8, a: 80, d: 30 }], lunge: [0.5, 1.75, 6], cd: 1.0, w: 3 },
      { clip: 'kv', name: 'Ağır vuruş', min: 0, max: 4.2, dur: 2.2, track: 0.92, hits: [{ t: 1.12, r: 2.9, a: 80, d: 38 }], lunge: [0.96, 1.12, 14], cd: 0.9, w: 2 },
      { clip: 'hThrust', name: 'Dürtüş', min: 3.2, max: 8.5, dur: 1.6, track: 0.74, hits: [{ t: 0.86, r: 2.8, a: 40, d: 26 }], lunge: [0.70, 0.88, 32], cd: 0.9, w: 3 },
      { clip: 'kg', name: 'Kara Yel', min: 3.5, max: 15, dur: 1.7, track: 0.7, hits: [], lunge: [0, 0, 0], cd: 1.2, w: 4, p2: true, fx: 'gale', gale: [0.74, 26] }
    ]
  },
  tepegoz: {
    name: 'Tepegöz, sürüsüz çoban', kind: 'human', boss: true, hp: 2000, poise: 215, walk: 2.6, run: 3.6, kut: 6000, r: 1.7, sight: 99, h: 6.2, skin: 0.8,
    note: 'Derisine kılıç az işler, gözüne işler. Ağır darbesinden sonra başı yere iner.',
    atks: [
      { clip: 'bSlam', name: 'Yarma', min: 0, max: 8.5, dur: 3.1, track: 1.0, hits: [{ t: 1.27, r: 7.6, a: 52, d: 42 }], lunge: [1.05, 1.25, 5], cd: 0.7, w: 4, eye: [1.27, 2.5], fx: 'slam' },
      { clip: 'bSweep', name: 'Süpürme', min: 0, max: 7.5, dur: 2.5, track: 0.8, hits: [{ t: 1.2, r: 6.8, a: 230, d: 31 }], lunge: [1.0, 1.2, 4], cd: 0.6, w: 3, fx: 'sweep' },
      { clip: 'bStomp', name: 'Ezme', min: 0, max: 3.8, dur: 1.75, track: 0.4, hits: [{ t: 0.84, r: 4.3, a: 360, d: 25 }], lunge: [0, 0, 0], cd: 0.5, w: 4, fx: 'stomp' },
      { clip: 'bLeap', name: 'Atlayış', min: 8.5, max: 60, dur: 3.1, track: 0.8, hits: [{ t: 1.62, r: 5.2, a: 360, d: 40 }], lunge: [0, 0, 0], cd: 0.9, w: 4, eye: [1.65, 2.6], fx: 'leap' },
      { clip: 'bBeam', name: 'Bakış', min: 5, max: 60, dur: 4.3, track: 4.3, hits: [], lunge: [0, 0, 0], cd: 1.2, w: 4, p2: true, fx: 'beam', beam: [1.1, 3.4, 15] }
    ]
  }
};

const ARENA = { x: 0, z: -98, r: 25 };
const POND = { x: -30, z: -27, r: 13, y: 0 }, CAMP = { x: 25, z: 73 };
const PATH = [[0, 118], [4, 96], [-6, 76], [5, 54], [0, 30], [12, 10], [10, -14], [-2, -34], [4, -54], [0, -73]];

const HEARTHS = [
  { id: 'kurgan', name: 'Açık kurgan', x: 5.5, z: 106, goal: [0, 60] },
  { id: 'kumbet', name: 'Firuze kümbet', x: 45, z: 20, goal: [0, -60] },
  { id: 'agil', name: 'Ağılın eşiği', x: 10, z: -58, goal: [0, -74] }
];

/* Yalnız uyuyan balbalların yüzü doğudan (+x) başka yere bakar. */
const SPAWNS = [
  ['husk', 3, 84, 0], ['husk', -9, 70, 0.8], ['spear', 9, 34, 0],
  ['balbal', 6.5, 46, -Math.PI / 2], ['balbal', -9.5, 26, Math.PI],
  ['wolf', -36, 58, 1], ['wolf', -40, 50, 2], ['wolf', -46, 62, 1.4],
  ['husk', 50, 4, 0], ['husk', 60, 27, 2], ['spear', 66, 6, -1], ['husk', 40, 6, 1],
  ['wolf', 30, -26, 0], ['wolf', 35, -31, 0.5], ['wolf', 27, -34, 0.8],
  ['balbal', -65, -29, Math.PI / 2 + 2.2], ['balbal', -78, -27, -Math.PI / 2], ['balbal', -70, -20, Math.PI],
  ['spear', -4, -38, 0], ['husk', 4, -42, 0.3], ['balbal', -6, -60, -Math.PI / 2],
  ['alp', -15.5, -26, -Math.PI / 2]
];

const PICKUPS = [
  { id: 'kimiz1', x: -53, z: 49.5, name: 'Kımız tulumu', text: 'Bir yudum daha taşıyabilirsin.', kind: 'flask' },
  { id: 'kimiz2', x: 66, z: 14, name: 'Kımız tulumu', text: 'Bir yudum daha taşıyabilirsin.', kind: 'flask' },
  { id: 'sis', x: -72, z: -33, name: 'Basat’ın kızgın şişi', text: 'Tepegöz’ün gözüne vurduğunda daha derin yaralar.', kind: 'spit' },
  { id: 'kargi', x: 31, z: 92, kind: 'arm' }, { id: 'gurz', x: 46, z: -38, kind: 'arm' },
  { id: 'nal', x: 71, z: 63, kind: 'charm' }, { id: 'kese', x: 34, z: 52, kind: 'charm' }, { id: 'kopca', x: -36, z: -66, kind: 'charm' },
  { id: 'g-oba', x: 33.6, z: 68.4, kind: 'good', what: 'cira', n: 2 }, { id: 'g-agac', x: -54.4, z: 59.2, kind: 'good', what: 'uzerlik', n: 2 },
  { id: 'g-tepe', x: -24, z: 104, kind: 'good', what: 'kutas', n: 1 }, { id: 'g-bati', x: -38, z: 14, kind: 'good', what: 'kutas', n: 2 },
  { id: 'g-gol', x: -43, z: -33, kind: 'good', what: 'uzerlik', n: 2 }, { id: 'g-sis', x: -80, z: -36, kind: 'good', what: 'kutas', n: 3 },
  { id: 'g-kapi', x: 15, z: -63, kind: 'good', what: 'cira', n: 2 }, { id: 'g-kumbet', x: 49.2, z: 7.4, kind: 'good', what: 'kurut', n: 3 }
];

/* Tılsımlar kuşanılınca işler; iki yuva var, Tepegöz devrilince üçüncüsü açılır. Bedeli olanları Kam Ana verir. */
const CHARMS = [
  { id: 'dis', name: 'Kurt dişi', ic: 9, text: 'Dayancın %30 hızlı dolar.', cost: 350 },
  { id: 'boncuk', name: 'Gök boncuk', ic: 10, text: 'Aldığın hasar %12 azalır.', cost: 600 },
  { id: 'tuy', name: 'Kartal tüyü', ic: 11, text: 'Kıl payı kaçış iki kat Yel verir ve kaçış aralığı uzar.', from: 'Kara Alp', where: 'Göl kıyısında bekleyen Kara Alp taşır.' },
  { id: 'kopca', name: 'Demir kopça', ic: 12, text: 'Vururken aldığın hafif darbeler hamleni kesmez.', where: 'Ağılın batısında, bir kurganın tepesinde.' },
  { id: 'kese', name: 'Kut kesesi', ic: 13, text: 'Düşmanlardan %25 fazla kut alırsın.', where: 'Yolun doğusunda, taşların arasından yükselen tepede.' },
  { id: 'nal', name: 'Yel nalı', ic: 14, text: 'Yel Atı %20 hızlı koşar, dörtnala giderken dayancın azalmaz.', where: 'Yılkının otladığı yerde düşmüş.' }
];

/* Haritadaki yerler: yaklaşınca adı yazılır ve haritaya işlenir */
const PLACES = [
  { id: 'dilek', n: 'Dilek Ağacı', x: -52, z: 52, r: 15, ic: 'agac' }, { id: 'oba', n: 'Sönmüş Oba', x: CAMP.x, z: CAMP.z, r: 15, ic: 'oba' },
  { id: 'gol', n: 'Tündük Gölü', x: POND.x, z: POND.z, r: 24, ic: 'gol' }, { id: 'kumbet', n: 'Firuze Kümbet', x: 58, z: 14, r: 21, ic: 'kumbet', up: true },
  { id: 'sis', n: 'Şiş Kurganı', x: -72, z: -33, r: 16, ic: 'kurgan' }, { id: 'agil', n: 'Tepegöz’ün Ağılı', x: 0, z: -84, r: 20, ic: 'agil' },
  { id: 'yilki', n: 'Yılkı Otlağı', x: 69, z: 65, r: 17, ic: 'at' }
];

/* Kam Ana'nın sözleri: [soru, koşul, cevap, haritaya işlediği yer] */
const KAM = {
  hi: [
    [s => s.boss, 'Gök bir karış yükseldi. Davulum artık başka ses veriyor. Bunu sen yaptın.'],
    [s => s.got.includes('alp'), 'Göl kıyısı sessiz. Kara Alp sonunda uyudu demek. İyi ettin.'],
    [s => s.deaths > 2, 'Yine geldin. Ölmek seni yormuyor, bakıyorum. Otur, ısın.'],
    [s => s.kam, 'Ateş hâlâ yanıyor. Otur.'],
    [() => true, 'Kurgandan kalkan birini ilk kez görüyorum. Otur, ateş ölüyü de ısıtır.']
  ],
  ask: [
    ['Burada ne oldu?', () => true, 'Göğü tutan kazığı söktüler, çadırın tepesi sarktı. O gece obada herkes uyudu, sabah yalnız ben uyandım. Ötekiler taşa döndü ya da ocaksız kaldı.'],
    ['Tepegöz nasıl yenilir?', s => !s.boss, s => s.spit ? 'Şiş sende. O zaman bekle, sopası yere insin, başı eğilsin. Gözüne vur, başka yerine değil.' : 'Derisine kılıç işlemez. Batıda, Şiş Kurganı’nda Basat’ın kızgın şişi durur. Onsuz da olur ama uzun sürer.', 'sis'],
    ['Buralarda başka canlı kaldı mı?', s => !G.deer.met && !G.deer.gone, 'Yılkı doğuda otlar. Bir de ak geyik var, yolun batısında dolaşır. Görürsen kovalama, peşinden git. Şiş Kurganı’nın yolunu bilir.', 'yilki'],
    ['Ak geyiği gördüm.', () => G.deer.met && !G.deer.gone, 'Demek sana da göründü. Kovalama, peşinden git. O seni kurgana götürür, kurgan da şişe.'],
    ['Göldeki karaltı kim?', s => !s.got.includes('alp'), 'Kara Alp. Ovanın en iyi kılıcıydı, şimdi yalnız rakip bekliyor. Karşısında kımız içme, eline bakar. Üzerinde kartal tüyü taşır.', 'gol'],
    ['Silahım bana yetmiyor.', s => s.arms.length < 3, 'Ölenleri silahlarıyla gömerdik. Obanın güneyindeki tepede bir kargı, kurt sürüsünün arkasındaki tepede bir şeşper durur. Tepelere çık, bozkır yüksekten okunur.'],
    ['Sen neden uyumadın?', s => s.boss, 'Davul çalıyordum. Çalan uyumaz. Kalan dört bey de bunu bilmiyor, bırak bilmesinler.']
  ]
};
/* Sonucu kopyalayınca eklenen adres */
const LINK = location.hostname.endsWith('.github.io') ? location.origin + location.pathname : 'https://claude.ai/artifact/6ZVbR8AY4wfv1v5gwrdcoz';

const STONES = [
  { x: -3.4, z: 99, text: 'Ölünün taşı doğuya bakar. Bakmayan taş, ölmemiştir.' },
  { x: -30, z: 66, text: 'Ağaca çaput bağlayan dilek diler. Kurt da diler.' },
  { x: 38, z: 14, text: 'Kut parlar. Parlayanı uzaktan görürler, parlayan sert vurur.' },
  { x: -6, z: -66, text: 'Derisine kılıç işlemedi. Basat gözünü bekledi.' }
];
