'use strict';
/* Blender'da yapılan bedenler ve taşlar. models/hi.json ile models/lo.json aynı modellerin sık ve seyrek örgüsüdür; satır başına bir kayıt.
   Kayıt: p konum (uint16, kutuya oranlı), nr normal (int8), c renk (sRGB uint8), m [pürüz, metal, ışıma] (uint8), ix üçgenler, si/sw kemik ve ağırlık. */
const MD = {};
const MSIZE = { hi: 9306708, lo: 4437640 };
const unb = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const LIN = Float32Array.from({ length: 256 }, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });

function unpackModel(r) {
  const n = r.n, P = unb(r.p, Uint16Array), pos = new Float32Array(n * 3), C = unb(r.c, Uint8Array), M = unb(r.m, Uint8Array), col = new Float32Array(n * 3), mr = new Float32Array(n * 3), N = unb(r.nr, Int8Array);
  for (let i = 0; i < n * 3; i++) { const k = i % 3; pos[i] = r.lo[k] + P[i] / 65535 * r.sp[k]; col[i] = LIN[C[i]]; mr[i] = k < 2 ? M[i] / 255 : M[i] / 51 - 1; if (k === 2 && Math.abs(mr[i]) < .012) mr[i] = 0; }
  const g = new THREE.BufferGeometry(), A = (k, a, s, nz) => g.setAttribute(k, new THREE.BufferAttribute(a, s, nz)); A('position', pos, 3); A('normal', N, 3, true); A('color', col, 3); A('mr', mr, 3);
  if (r.si) { A('skinIndex', unb(r.si, Uint8Array), 4); A('skinWeight', unb(r.sw, Uint8Array), 4, true); }
  g.setIndex(new THREE.BufferAttribute(unb(r.ix, r.big ? Uint32Array : Uint16Array), 1)); g.computeBoundingSphere(); return { g, jn: r.jn, bind: r.bind || {}, at: r.at || {} };
}
/* dosyayı ilerleme bildirerek indirir; olmazsa oyun elde çizilmiş basit bedenlerle sürer */
async function loadModels(q, tick) {
  try {
    const r = await fetch(`models/${q}.json`); if (!r.ok) throw new Error('model ' + r.status); let t = '';
    if (r.body?.getReader) { const rd = r.body.getReader(), d = new TextDecoder(), full = MSIZE[q]; let got = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; got += value.length; t += d.decode(value, { stream: true }); tick(Math.min(1, got / full)); } } else t = await r.text();
    for (const m of JSON.parse(t)) MD[m.id] = unpackModel(m); return true;
  } catch (e) { console.warn('Modeller yüklenemedi, basit bedenler kullanılacak:', e.message); return false; }
}
/* üç kanallı paleti gerçek renge çevirir: kırmızı=post, yeşil=uzuv, mavi=yele */
function tinted(id, cs) {
  const g = MD[id].g.clone(), c = g.attributes.color, a = c.array.slice(), K = cs.map(h => new THREE.Color(h)); for (let i = 0; i < a.length; i += 3) { const [x, y, z] = [a[i], a[i + 1], a[i + 2]]; a[i] = K[0].r * x + K[1].r * y + K[2].r * z; a[i + 1] = K[0].g * x + K[1].g * y + K[2].g * z; a[i + 2] = K[0].b * x + K[1].b * y + K[2].b * z; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
/* oyundaki eklemleri kemik sayıp modeli giydirir */
const _bind = new Map();
function dress(rig, id, geo) {
  const m = MD[id], J = rig.J; let inv = _bind.get(id);
  if (!inv) { /* modelin heykel duruşu: eklem konumları iskeletten, açılar kayıttan */
    const W = {}, at = n => { if (W[n]) return W[n]; const o = J[n], a = m.bind[n] || Z3, l = new THREE.Matrix4().compose(rig.rest[n], new THREE.Quaternion().setFromEuler(new THREE.Euler(a[0] * DEG, a[1] * DEG, a[2] * DEG, 'YXZ')), new V3(1, 1, 1)), p = Object.keys(J).find(k => J[k] === o.parent); return W[n] = p ? at(p).clone().multiply(l) : l; };
    inv = m.jn.map(n => at(n).clone().invert()); _bind.set(id, inv);
  }
  const s = new THREE.SkinnedMesh(geo || m.g, rig.mat); s.castShadow = s.receiveShadow = true; s.boundingSphere = new THREE.Sphere(new V3(0, 1, 0), 3.2); rig.root.add(s); s.bind(new THREE.Skeleton(m.jn.map(n => J[n]), inv), new THREE.Matrix4()); return s;
}
