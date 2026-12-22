'use strict';
/* İskeletler, bedenler, duruşlar ve hareket klipleri. Açılar derece; karakter +z'ye bakar, sağ kol -x tarafında. */

const JN = ['hips', 'spine', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR'];
const Z3 = [0, 0, 0];
const pose = (base, over = {}) => { const o = { hp: over.hp || base.hp || Z3 }; for (const j of JN) o[j] = over[j] || base[j] || Z3; return o; };
const blank = () => { const o = { hp: [0, 0, 0] }; for (const j of JN) o[j] = [0, 0, 0]; return o; };

const restOf = J => Object.fromEntries(Object.entries(J).map(([n, o]) => [n, o.position.clone()]));
class Rig {
  constructor(dim, parts, mat) {
    const P = this.P = Object.assign({ hipY: .95, thigh: .45, shin: .43, hipW: .105, torso: .5, shW: .225, ua: .29, fa: .27, neck: .07, scale: 1 }, dim), J = this.J = {};
    this.root = new THREE.Group(); this.root.scale.setScalar(P.scale); this.mat = mat; this.u = mat.userData.u;
    const g = (n, par, x, y, z) => { const q = new THREE.Group(); q.rotation.order = 'YXZ'; q.position.set(x, y, z); par.add(q); J[n] = q; };
    g('hips', this.root, 0, P.hipY, 0); g('spine', J.hips, 0, .07, 0); g('head', J.spine, 0, P.torso + P.neck, 0);
    for (const [s, k] of [[-1, 'R'], [1, 'L']]) { g('ua' + k, J.spine, s * P.shW, P.torso - .05, 0); g('fa' + k, J['ua' + k], 0, -P.ua, 0); g('ha' + k, J['fa' + k], 0, -P.fa, 0); g('th' + k, J.hips, s * P.hipW, 0, 0); g('sh' + k, J['th' + k], 0, -P.thigh, 0); g('ft' + k, J['sh' + k], 0, -P.shin, 0); }
    for (const j in parts) if (parts[j].length) { const m = new THREE.Mesh(bake(parts[j]), mat); m.castShadow = true; m.receiveShadow = true; J[j].add(m); }
    this.rest = restOf(J); this.cur = blank(); this.tumble = 0; this.tip = new THREE.Object3D(); this.hilt = new THREE.Object3D(); J.haR.add(this.tip, this.hilt); this.tip.position.set(0, 0, 1); this.hilt.position.set(0, 0, .15);
  }
  to(p, dt, k = 18) {
    const f = k >= 999 ? 1 : 1 - Math.exp(-k * dt), c = this.cur, J = this.J;
    for (const j of JN) { const a = c[j], b = p[j]; for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * f; J[j].rotation.set(a[0] * DEG, a[1] * DEG, a[2] * DEG); }
    for (let i = 0; i < 3; i++) c.hp[i] += (p.hp[i] - c.hp[i]) * f;
    J.hips.position.set(c.hp[0], this.P.hipY + c.hp[1], c.hp[2]); if (this.tumble) J.hips.rotation.x += this.tumble;
  }
}

/* ---------- Klipler ---------- */
const EASE = { s: u => u * u * (3 - 2 * u), i: u => u * u * u, o: u => 1 - (1 - u) * (1 - u) * (1 - u), l: u => u };
const CL = {};
const clip = (n, base, keys) => { CL[n] = keys.map(([t, p, e]) => [t, pose(base, p), EASE[e || 's']]); };
const _ev = blank();
function evalClip(n, t) {
  const c = CL[n]; let i = 0; while (i < c.length - 2 && t > c[i + 1][0]) i++;
  const A = c[i], B = c[i + 1], u = B[2](clamp((t - A[0]) / (B[0] - A[0])));
  for (const j of JN) for (let k = 0; k < 3; k++) _ev[j][k] = lerp(A[1][j][k], B[1][j][k], u);
  for (let k = 0; k < 3; k++) _ev.hp[k] = lerp(A[1].hp[k], B[1].hp[k], u); return _ev;
}

/* Kılıç duruşu: sol omuz önde, kılıç sağda alçakta */
const ST = { hp: [0, -.05, 0], hips: [0, -28, 0], spine: [9, 8, 0], head: [-6, 20, 0], uaR: [6, -10, -20], faR: [-52, 0, 0], haR: [38, 8, 0], uaL: [-22, 0, 20], faL: [-58, 0, 0], thL: [-20, 14, 6], shL: [20, 0, 0], ftL: [0, 0, 0], thR: [12, -10, -8], shR: [16, 0, 0], ftR: [-24, 0, 0] };
const L_F = { thL: [-46, 6, 5], shL: [36, 0, 0], ftL: [8, 0, 0], thR: [30, -6, -6], shR: [22, 0, 0], ftR: [-18, 0, 0] }, R_F = { thR: [-46, -6, -5], shR: [36, 0, 0], ftR: [8, 0, 0], thL: [30, 6, 6], shL: [22, 0, 0], ftL: [-18, 0, 0] };
clip('l1', ST, [[0, {}], [.13, { hips: [0, -45, 0], spine: [6, -42, -4], head: [-2, 62, 0], uaR: [-62, -92, 0], faR: [-62, 0, 0], haR: [30, 0, 0], uaL: [-50, 10, 20], faL: [-50, 0, 0] }, 'o'], [.31, { ...L_F, hp: [0, -.13, .06], hips: [0, 5, 0], spine: [18, 44, 6], head: [-8, -26, 0], uaR: [-84, 52, 0], faR: [-10, 0, 0], haR: [80, 0, 0], uaL: [34, 0, 44], faL: [-36, 0, 0] }, 's'], [.42, { ...L_F, hp: [0, -.13, .06], hips: [0, 8, 0], spine: [18, 52, 6], head: [-8, -36, 0], uaR: [-76, 78, 0], faR: [-26, 0, 0], haR: [74, 0, 0], uaL: [36, 0, 46], faL: [-36, 0, 0] }, 'o'], [.62, {}]]);
clip('l2', ST, [[0, { ...L_F, hips: [0, 8, 0], spine: [16, 50, 0], uaR: [-76, 78, 0], faR: [-40, 0, 0], haR: [74, 0, 0] }], [.12, { hips: [0, 14, 0], spine: [6, 50, 4], head: [-4, -40, 0], uaR: [-88, 88, 0], faR: [-78, 0, 0], haR: [50, 0, 0], uaL: [10, 0, 34] }, 'o'], [.29, { ...R_F, hp: [0, -.12, .06], hips: [0, -14, 0], spine: [16, -44, -6], head: [-8, 44, 0], uaR: [-82, -62, 0], faR: [-6, 0, 0], haR: [84, 0, 0], uaL: [-58, 0, 34], faL: [-60, 0, 0] }, 's'], [.42, { ...R_F, hp: [0, -.12, .06], hips: [0, -18, 0], spine: [16, -52, -6], head: [-8, 50, 0], uaR: [-66, -84, 0], faR: [-14, 0, 0], haR: [78, 0, 0], uaL: [-50, 0, 34], faL: [-60, 0, 0] }, 'o'], [.6, {}]]);
clip('l3', ST, [[0, { ...R_F, spine: [10, -30, 0], uaR: [-66, -70, 0] }], [.22, { hp: [0, .05, 0], spine: [-16, -18, 0], head: [12, 14, 0], uaR: [-178, -8, -8], faR: [-72, 0, 0], haR: [12, 0, 0], uaL: [-140, 10, 22], faL: [-70, 0, 0] }, 'o'], [.38, { ...L_F, hp: [0, -.2, .12], hips: [0, 0, 0], spine: [44, 6, 0], head: [-30, 0, 0], uaR: [-58, 12, 0], faR: [-6, 0, 0], haR: [82, 0, 0], uaL: [-44, -14, 6], faL: [-30, 0, 0] }, 'i'], [.54, { ...L_F, hp: [0, -.21, .12], hips: [0, 0, 0], spine: [46, 6, 0], head: [-32, 0, 0], uaR: [-48, 12, 0], faR: [-10, 0, 0], haR: [80, 0, 0], uaL: [-36, -14, 6], faL: [-30, 0, 0] }, 'o'], [.8, {}]]);
clip('hv', ST, [[0, {}], [.36, { hp: [0, -.1, -.08], hips: [0, -58, 0], spine: [-6, -40, -6], head: [0, 78, 0], uaR: [-150, -50, -14], faR: [-86, 0, 0], haR: [6, 0, 0], uaL: [-118, -46, 0], faL: [-82, 0, 0], thL: [-34, 20, 8], shL: [30, 0, 0], thR: [18, -12, -10], shR: [34, 0, 0] }, 'o'], [.46, { hp: [0, .04, 0], hips: [0, -30, 0], spine: [-14, -16, 0], head: [8, 40, 0], uaR: [-184, -10, -6], faR: [-60, 0, 0], haR: [10, 0, 0], uaL: [-160, -10, 0], faL: [-60, 0, 0], thL: [-64, 0, 4], shL: [60, 0, 0], thR: [16, 0, 0], shR: [30, 0, 0] }], [.64, { ...L_F, hp: [0, -.3, .18], hips: [0, 6, 0], spine: [54, 8, 0], head: [-38, 0, 0], uaR: [-60, 10, 0], faR: [-4, 0, 0], haR: [84, 0, 0], uaL: [-54, -22, 0], faL: [-16, 0, 0], thL: [-72, 4, 6], shL: [66, 0, 0], thR: [38, 0, -4], shR: [36, 0, 0] }, 'i'], [.86, { ...L_F, hp: [0, -.3, .18], hips: [0, 6, 0], spine: [56, 8, 0], head: [-40, 0, 0], uaR: [-50, 10, 0], faR: [-8, 0, 0], haR: [82, 0, 0], uaL: [-46, -22, 0], faL: [-16, 0, 0], thL: [-72, 4, 6], shL: [66, 0, 0], thR: [38, 0, -4], shR: [36, 0, 0] }, 'o'], [1.08, {}]]);
clip('sk', ST, [[0, {}], [.32, { hp: [0, -.16, -.06], hips: [0, -70, 0], spine: [12, -50, -8], head: [0, 88, 0], uaR: [-40, -110, 0], faR: [-40, 0, 0], haR: [50, 0, 0], uaL: [-86, -20, 0], faL: [-20, 0, 0], thL: [-44, 20, 8], shL: [44, 0, 0], thR: [22, -12, -10], shR: [40, 0, 0] }, 'o'], [.52, { ...L_F, hp: [0, -.16, .1], hips: [0, 20, 0], spine: [14, 56, 8], head: [-6, -48, 0], uaR: [-104, 40, 0], faR: [-4, 0, 0], haR: [84, 0, 0], uaL: [44, 0, 56], faL: [-20, 0, 0] }, 'i'], [.72, { ...L_F, hp: [0, -.16, .1], hips: [0, 24, 0], spine: [14, 62, 8], head: [-6, -56, 0], uaR: [-110, 64, 0], faR: [-10, 0, 0], haR: [78, 0, 0], uaL: [48, 0, 58], faL: [-20, 0, 0] }, 'o'], [.96, {}]]);
clip('drink', ST, [[0, {}], [.3, { spine: [-4, 4, 0], head: [-18, 6, 0], uaL: [-104, -26, 26], faL: [-118, 0, 0], haL: [-20, 0, 0], uaR: [10, 0, -14] }], [.75, { spine: [-10, 4, 0], head: [-30, 6, 0], uaL: [-120, -26, 26], faL: [-116, 0, 0], haL: [-40, 0, 0], uaR: [10, 0, -14] }], [1.05, {}]]);
clip('hit', ST, [[0, {}], [.08, { hp: [0, -.06, -.1], spine: [-24, -26, 8], head: [-22, 10, 0], uaR: [20, 0, -46], uaL: [10, 0, 52], thL: [-30, 0, 8] }, 'o'], [.42, {}]]);
clip('fall', ST, [[0, {}], [.22, { hp: [0, -.45, -.3], hips: [-62, 0, 0], spine: [-10, 0, 0], head: [20, 0, 0], uaR: [-60, 0, -60], uaL: [-60, 0, 60], thL: [-50, 0, 10], shL: [50, 0, 0], thR: [-30, 0, -10], shR: [40, 0, 0] }, 'o'], [.55, { hp: [0, -.8, -.4], hips: [-88, 0, 0], head: [10, 0, 0], uaR: [-10, 0, -70], uaL: [-10, 0, 70], thL: [-20, 0, 12], shL: [30, 0, 0], thR: [-6, 0, -10], shR: [12, 0, 0] }], [.8, { hp: [0, -.8, -.4], hips: [-86, 0, 0], head: [16, 0, 0], uaR: [-10, 0, -70], uaL: [-10, 0, 70], thL: [-40, 0, 12], shL: [60, 0, 0], thR: [-6, 0, -10], shR: [12, 0, 0] }], [1.2, { hp: [0, -.45, 0], hips: [20, 0, 0], spine: [40, 0, 0], head: [-20, 0, 0], thL: [-100, 0, 8], shL: [110, 0, 0], thR: [-10, 0, -6], shR: [100, 0, 0], uaL: [-50, 0, 10], uaR: [-40, 0, -14] }], [1.45, {}]]);
clip('die', ST, [[0, {}], [.35, { hp: [0, -.16, -.05], spine: [-16, 0, 0], head: [-26, 0, 0], uaR: [10, 0, -30], uaL: [10, 0, 30] }], [.95, { hp: [0, -.50, 0], hips: [6, 0, 0], spine: [22, 0, 0], head: [34, 0, 0], thL: [-14, 0, 6], shL: [104, 0, 0], thR: [-8, 0, -6], shR: [100, 0, 0], ftL: [40, 0, 0], ftR: [40, 0, 0], uaR: [6, 0, -12], uaL: [6, 0, 12], faL: [-10, 0, 0], faR: [-10, 0, 0] }, 'i'], [1.5, { hp: [0, -.52, .02], hips: [10, 0, 0], spine: [34, 0, 0], head: [44, 0, 0], thL: [-18, 0, 6], shL: [108, 0, 0], thR: [-12, 0, -6], shR: [104, 0, 0], ftL: [40, 0, 0], ftR: [40, 0, 0], faL: [-10, 0, 0], faR: [-10, 0, 0] }], [2.1, { hp: [0, -.80, .35], hips: [86, 0, 8], spine: [4, 0, 0], head: [-6, 40, 0], uaR: [-150, 0, -30], uaL: [-20, 0, 24], thL: [4, 0, 8], shL: [8, 0, 0], thR: [2, 0, -10], shR: [16, 0, 0] }, 'i'], [9, { hp: [0, -.82, .35], hips: [88, 0, 8], spine: [4, 0, 0], head: [-6, 40, 0], uaR: [-150, 0, -30], uaL: [-20, 0, 24], thL: [4, 0, 8], shL: [8, 0, 0], thR: [2, 0, -10], shR: [16, 0, 0] }]]);
/* verilen duruşta sağ eli, silahın ucu d yönüne (gövdeye göre, +z ön) bakacak biçimde çevirir */
const aimed = (base, p, d = [0, -.05, 1]) => {
  const o = pose(base, p), q = new THREE.Quaternion(), e = a => new THREE.Quaternion().setFromEuler(new THREE.Euler(a[0] * DEG, a[1] * DEG, a[2] * DEG, 'YXZ')); for (const j of ['hips', 'spine', 'uaR', 'faR']) q.multiply(e(o[j]));
  const z = new V3(...d).normalize(), x = new V3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), w = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)), h = new THREE.Euler().setFromQuaternion(q.invert().multiply(w), 'YXZ'); return { ...p, haR: [h.x / DEG, h.y / DEG, h.z / DEG] };
};
/* Silaha göre duruş: gövde aynı, sağ kol değişir */
const STA = { kilic: ST, kargi: pose(ST, aimed(ST, { uaR: [14, 6, -16], faR: [-64, 0, 0], uaL: [-34, 10, 14], faL: [-52, 0, 0] }, [-.10, .13, 1])), gurz: pose(ST, { uaR: [-22, -6, -16], faR: [-122, 0, 0], haR: [-6, 0, 0] }) };
const gA = (p, d) => aimed(STA.kargi, p, d);
clip('g1', STA.kargi, [[0, {}], [.14, gA({ hp: [0, -.06, -.08], hips: [0, -46, 0], spine: [6, -32, 0], head: [0, 72, 0], uaR: [46, 34, -10], faR: [-104, 0, 0], uaL: [-76, -16, 6], faL: [-24, 0, 0] }), 'o'], [.25, gA({ ...L_F, hp: [0, -.15, .14], hips: [0, 6, 0], spine: [20, 30, 0], head: [-12, -26, 0], uaR: [-84, -14, 0], faR: [-6, 0, 0], uaL: [26, 0, 36], faL: [-30, 0, 0] }), 'i'], [.36, gA({ ...L_F, hp: [0, -.15, .14], hips: [0, 6, 0], spine: [20, 30, 0], head: [-12, -26, 0], uaR: [-78, -14, 0], faR: [-14, 0, 0], uaL: [26, 0, 36], faL: [-30, 0, 0] })], [.64, {}]]);
clip('g2', STA.kargi, [[0, gA({ ...L_F, hips: [0, 6, 0], spine: [16, 24, 0], uaR: [-60, -8, 0], faR: [-30, 0, 0] })], [.14, gA({ hp: [0, -.02, -.06], hips: [0, -34, 0], spine: [-4, -30, 6], head: [6, 60, 0], uaR: [-24, 20, -44], faR: [-120, 0, 0], uaL: [-70, 0, 10], faL: [-30, 0, 0] }, [0, -.14, 1]), 'o'], [.25, gA({ ...R_F, hp: [0, -.12, .14], hips: [0, 14, 0], spine: [16, 26, 0], head: [-10, -30, 0], uaR: [-100, -16, 0], faR: [-6, 0, 0], uaL: [30, 0, 36], faL: [-34, 0, 0] }, [0, -.14, 1]), 'i'], [.36, gA({ ...R_F, hp: [0, -.12, .14], hips: [0, 14, 0], spine: [16, 26, 0], head: [-10, -30, 0], uaR: [-94, -16, 0], faR: [-14, 0, 0], uaL: [30, 0, 36], faL: [-34, 0, 0] }, [0, -.14, 1])], [.64, {}]]);
clip('g3', STA.kargi, [[0, { ...R_F, hips: [0, 14, 0], spine: [16, 30, 0], uaR: [-70, 30, 0], faR: [-20, 0, 0], haR: [84, 0, 0] }], [.20, { hp: [0, -.08, 0], hips: [0, -58, 0], spine: [6, -50, -6], head: [0, 86, 0], uaR: [-58, -96, 0], faR: [-34, 0, 0], haR: [70, 0, 0], uaL: [-70, -10, 10], faL: [-40, 0, 0], thL: [-36, 16, 6], shL: [36, 0, 0], thR: [18, -10, -8], shR: [36, 0, 0] }, 'o'], [.46, { ...L_F, hp: [0, -.17, .08], hips: [0, 22, 0], spine: [16, 56, 6], head: [-8, -52, 0], uaR: [-84, 58, 0], faR: [-6, 0, 0], haR: [84, 0, 0], uaL: [40, 0, 52], faL: [-26, 0, 0] }, 's'], [.60, { ...L_F, hp: [0, -.17, .08], hips: [0, 26, 0], spine: [16, 62, 6], head: [-8, -58, 0], uaR: [-78, 80, 0], faR: [-14, 0, 0], haR: [80, 0, 0], uaL: [44, 0, 54], faL: [-26, 0, 0] }, 'o'], [.9, {}]]);
/* iki anahtar arasında uç hedefte kalsın diye ara duruşlar */
{ const K = CL.g2, D = [0, -.12, 1], mid = (i, u) => { const a = K[i], b = K[i + 1], p = {}; for (const j in b[1]) p[j] = b[1][j].map((v, n) => lerp(a[1][j][n], v, u)); return [lerp(a[0], b[0], u), pose(STA.kargi, gA(p, D)), EASE.l]; }; K.splice(1, 1, mid(0, .5), K[1], mid(1, .35), mid(1, .7)); }
const G_BACK = gA({ hp: [0, -.16, -.14], hips: [0, -62, 0], spine: [10, -36, 0], head: [0, 94, 0], uaR: [56, 44, -8], faR: [-108, 0, 0], uaL: [-84, -24, 0], faL: [-18, 0, 0], thL: [-44, 20, 8], shL: [42, 0, 0], thR: [24, -12, -10], shR: [44, 0, 0] }), G_OUT = gA({ ...L_F, hp: [0, -.26, .26], hips: [0, 14, 0], spine: [32, 34, 0], head: [-22, -36, 0], uaR: [-92, -20, 0], faR: [-4, 0, 0], uaL: [42, 0, 44], faL: [-14, 0, 0], thL: [-72, 0, 6], shL: [58, 0, 0], thR: [42, 0, -4], shR: [26, 0, 0] });
clip('gv', STA.kargi, [[0, {}], [.36, G_BACK, 'o'], [.46, G_BACK], [.58, G_OUT, 'i'], [.80, G_OUT], [1.08, {}]]);
clip('gs', STA.kargi, [[0, {}], [.30, G_BACK, 'o'], [.42, G_OUT, 'i'], [.70, G_OUT], [1.08, {}]]);
clip('b1', STA.gurz, [[0, {}], [.26, { hp: [0, .02, -.04], hips: [0, -46, 0], spine: [-6, -40, -6], head: [2, 74, 0], uaR: [-150, -56, -14], faR: [-92, 0, 0], haR: [-10, 0, 0], uaL: [-60, 6, 22], faL: [-46, 0, 0] }, 'o'], [.44, { ...L_F, hp: [0, -.18, .10], hips: [0, 10, 0], spine: [34, 38, 8], head: [-20, -30, 0], uaR: [-66, 34, 0], faR: [-8, 0, 0], haR: [66, 0, 0], uaL: [36, 0, 46], faL: [-30, 0, 0] }, 'i'], [.60, { ...L_F, hp: [0, -.20, .10], hips: [0, 14, 0], spine: [38, 48, 8], head: [-22, -38, 0], uaR: [-40, 58, 0], faR: [-14, 0, 0], haR: [54, 0, 0], uaL: [38, 0, 48], faL: [-30, 0, 0] }, 'o'], [.98, {}]]);
clip('b2', STA.gurz, [[0, { ...L_F, hips: [0, 14, 0], spine: [30, 46, 6], uaR: [-44, 58, 0], faR: [-20, 0, 0], haR: [54, 0, 0] }], [.26, { hp: [0, -.04, -.02], hips: [0, 26, 0], spine: [8, 58, 6], head: [-6, -52, 0], uaR: [-92, 92, 0], faR: [-96, 0, 0], haR: [20, 0, 0], uaL: [16, 0, 38], faL: [-50, 0, 0] }, 'o'], [.44, { ...R_F, hp: [0, -.15, .10], hips: [0, -14, 0], spine: [18, -40, -8], head: [-8, 44, 0], uaR: [-84, -50, 0], faR: [-6, 0, 0], haR: [80, 0, 0], uaL: [-50, 0, 36], faL: [-52, 0, 0] }, 'i'], [.60, { ...R_F, hp: [0, -.15, .10], hips: [0, -20, 0], spine: [18, -54, -8], head: [-8, 56, 0], uaR: [-70, -82, 0], faR: [-16, 0, 0], haR: [74, 0, 0], uaL: [-46, 0, 36], faL: [-52, 0, 0] }, 'o'], [1.0, {}]]);
/* ağır inişler kılıcın yarmasından türer, gürzün ağırlığıyla yavaşlar */
const slowed = (from, k, base, up = 0) => CL[from].map(([t, p, e], i, a) => [t * k, i === 0 || i === a.length - 1 ? base : up && i === 2 ? { ...p, hp: [p.hp[0], p.hp[1] + up, p.hp[2]] } : p, e]);
CL.bv = slowed('hv', 1.36, STA.gurz); CL.bs = slowed('hv', 1.30, STA.gurz, .34);
const SIT = pose(ST, { hp: [0, -.74, 0], hips: [-6, 0, 0], spine: [16, 0, 0], head: [10, 0, 0], thL: [-92, 38, 0], shL: [112, 0, -16], ftL: [20, 0, 0], thR: [-86, -40, 0], shR: [118, 0, 16], ftR: [20, 0, 0], uaL: [-30, 10, 12], faL: [-52, 0, 0], uaR: [-30, -10, -12], faR: [-52, 0, 0], haR: [60, -60, 0] });
const RIDE = { hips: [0, 0, 0], thL: [-64, 14, 34], shL: [74, 0, -8], ftL: [-14, 0, 0], thR: [-64, -14, -34], shR: [74, 0, 8], ftR: [-14, 0, 0] };

/* Ocaksız (düz asker) */
const HS = { hp: [0, -.08, 0], hips: [0, -14, 0], spine: [20, 6, 4], head: [2, 8, 10], uaR: [8, -8, -14], faR: [-26, 0, 0], haR: [54, 0, 0], uaL: [-14, 0, 12], faL: [-34, 0, 0], thL: [-18, 6, 5], shL: [24, 0, 0], thR: [10, -8, -6], shR: [22, 0, 0], ftR: [-20, 0, 0], ftL: [-4, 0, 0] };
clip('hSlash', HS, [[0, {}], [.4, { hips: [0, -40, 0], spine: [2, -44, 0], head: [0, 70, 0], uaR: [-120, -70, -10], faR: [-70, 0, 0], haR: [10, 0, 0], uaL: [-60, 0, 20] }, 'o'], [.56, { hips: [0, -44, 0], spine: [0, -50, 0], head: [0, 76, 0], uaR: [-128, -76, -10], faR: [-76, 0, 0], haR: [6, 0, 0], uaL: [-64, 0, 20] }], [.7, { ...L_F, hp: [0, -.16, .08], hips: [0, 10, 0], spine: [34, 40, 0], head: [-14, -30, 0], uaR: [-64, 48, 0], faR: [-8, 0, 0], haR: [82, 0, 0] }, 'i'], [.95, { ...L_F, hp: [0, -.16, .08], hips: [0, 10, 0], spine: [36, 46, 0], head: [-14, -34, 0], uaR: [-50, 60, 0], faR: [-12, 0, 0], haR: [80, 0, 0] }, 'o'], [1.36, {}]]);
clip('hDouble', HS, [[0, {}], [.5, { hips: [0, -40, 0], spine: [2, -48, 0], head: [0, 72, 0], uaR: [-90, -84, 0], faR: [-64, 0, 0], haR: [30, 0, 0] }, 'o'], [.7, { ...L_F, hp: [0, -.14, .08], hips: [0, 10, 0], spine: [22, 44, 0], head: [-8, -32, 0], uaR: [-82, 60, 0], faR: [-10, 0, 0], haR: [82, 0, 0] }, 'i'], [1.05, { hips: [0, 14, 0], spine: [6, 54, 0], head: [0, -40, 0], uaR: [-100, 90, 0], faR: [-70, 0, 0], haR: [50, 0, 0] }], [1.24, { ...R_F, hp: [0, -.14, .08], hips: [0, -14, 0], spine: [22, -42, 0], head: [-8, 44, 0], uaR: [-80, -64, 0], faR: [-8, 0, 0], haR: [84, 0, 0] }, 'i'], [1.55, { ...R_F, hp: [0, -.14, .08], hips: [0, -16, 0], spine: [24, -46, 0], head: [-8, 46, 0], uaR: [-60, -76, 0], faR: [-14, 0, 0], haR: [80, 0, 0] }, 'o'], [2, {}]]);
clip('hThrust', HS, [[0, {}], [.6, { hp: [0, -.14, -.12], hips: [0, -60, 0], spine: [8, -34, 0], head: [0, 84, 0], uaR: [40, -60, -10], faR: [-96, 0, 0], haR: [66, 0, 0], uaL: [-80, -30, 0], faL: [-30, 0, 0], thL: [-40, 20, 6], shL: [40, 0, 0], thR: [24, -10, -8], shR: [40, 0, 0] }, 'o'], [.76, { hp: [0, -.15, -.16], hips: [0, -64, 0], spine: [8, -38, 0], head: [0, 90, 0], uaR: [48, -62, -10], faR: [-102, 0, 0], haR: [66, 0, 0], uaL: [-80, -30, 0], faL: [-30, 0, 0], thL: [-36, 20, 6], shL: [40, 0, 0], thR: [24, -10, -8], shR: [44, 0, 0] }], [.88, { ...L_F, hp: [0, -.2, .22], hips: [0, 10, 0], spine: [28, 30, 0], head: [-16, -30, 0], uaR: [-78, 6, 0], faR: [-4, 0, 0], haR: [86, 0, 0], uaL: [30, 0, 40], thL: [-62, 0, 5], shL: [50, 0, 0] }, 'i'], [1.15, { ...L_F, hp: [0, -.2, .22], hips: [0, 10, 0], spine: [30, 30, 0], head: [-16, -30, 0], uaR: [-72, 6, 0], faR: [-8, 0, 0], haR: [86, 0, 0], uaL: [30, 0, 40], thL: [-62, 0, 5], shL: [50, 0, 0] }], [1.6, {}]]);
clip('hHit', HS, [[0, {}], [.09, { hp: [0, -.06, -.12], spine: [-22, -30, 12], head: [-30, 0, -10], uaR: [16, 0, -50], uaL: [6, 0, 56], thL: [-34, 0, 8] }, 'o'], [.5, {}]]);
clip('hBreak', HS, [[0, {}], [.3, { hp: [0, -.12, -.16], spine: [-20, 0, 8], head: [-20, 0, 0], uaR: [20, 0, -40], uaL: [20, 0, 40] }, 'o'], [.7, { hp: [0, -.48, 0], spine: [42, 0, 6], head: [30, 0, 0], thL: [-92, 0, 8], shL: [98, 0, 0], thR: [-4, 0, -6], shR: [96, 0, 0], ftR: [40, 0, 0], uaR: [-34, 0, -8], faR: [-14, 0, 0], uaL: [-50, 0, 6], faL: [-20, 0, 0] }, 'i'], [2.8, { hp: [0, -.50, 0], spine: [46, 0, 6], head: [32, 0, 0], thL: [-92, 0, 8], shL: [98, 0, 0], thR: [-4, 0, -6], shR: [96, 0, 0], ftR: [40, 0, 0], uaR: [-36, 0, -8], faR: [-14, 0, 0], uaL: [-50, 0, 6], faL: [-20, 0, 0] }], [3.3, {}]]);

/* Kara Alp: oyuncunun hamlelerini daha uzun hazırlıkla vurur */
{
  const mv = (src, map) => CL[src].filter((_, i) => map[i] !== null).map(([, p, e], i) => [map[i], p, e]);
  CL.k1 = mv('l1', [0, .52, .68, .95, 1.45]); CL.kv = mv('hv', [0, .55, .98, 1.14, 1.62, 2.2]); CL.kg = mv('sk', [0, .62, .82, 1.15, 1.7]);
  CL.k3 = [...mv('l1', [0, .50, .66]).slice(0, 3), ...mv('l2', [0, .86, 1.02, 1.14, 9]).slice(1, 4), ...mv('l3', [0, 1.62, 1.80, 2.15, 2.8]).slice(1)];
}

/* Balbal: iki eliyle karnında kadeh tutar; uyanınca kadehi bırakmaz, yumruğunu kaldırır */
const BR = { hp: [0, -.62, 0], uaL: [-24, -38, 8], faL: [-82, 0, 0], uaR: [-24, 38, -8], faR: [-82, 0, 0] };
const BA = { hp: [0, -.06, 0], spine: [10, 0, 0], head: [-4, 0, 0], uaL: [-14, 0, 16], faL: [-34, 0, 0], uaR: [-14, 0, -16], faR: [-34, 0, 0], thL: [-8, 0, 5], shL: [12, 0, 0], thR: [4, 0, -5], shR: [10, 0, 0] };
clip('sWake', BR, [[0, {}], [.5, { hp: [0, -.58, 0], spine: [6, 0, 3], head: [-14, 14, 0] }], [1.1, { ...BA, hp: [0, -.1, 0], spine: [-10, 0, 0], head: [-20, 0, 0], uaL: [-40, 0, 50], uaR: [-40, 0, -50] }], [1.6, BA]]);
clip('sSlam', BA, [[0, {}], [.6, { spine: [-22, -14, 0], head: [10, 0, 0], uaR: [-170, 0, -14], faR: [-46, 0, 0], uaL: [-164, 0, 14], faL: [-46, 0, 0], thL: [-26, 0, 5], shL: [20, 0, 0] }, 'o'], [.86, { spine: [-26, -14, 0], head: [12, 0, 0], uaR: [-178, 0, -14], faR: [-50, 0, 0], uaL: [-172, 0, 14], faL: [-50, 0, 0], thL: [-30, 0, 5], shL: [24, 0, 0] }], [1.02, { hp: [0, -.3, .14], spine: [62, 0, 0], head: [-30, 0, 0], uaR: [-66, 10, 0], faR: [-6, 0, 0], uaL: [-66, -10, 0], faL: [-6, 0, 0], thL: [-60, 0, 6], shL: [62, 0, 0], thR: [22, 0, -6], shR: [44, 0, 0] }, 'i'], [1.6, { hp: [0, -.3, .14], spine: [64, 0, 0], head: [-30, 0, 0], uaR: [-62, 10, 0], faR: [-6, 0, 0], uaL: [-62, -10, 0], faL: [-6, 0, 0], thL: [-60, 0, 6], shL: [62, 0, 0], thR: [22, 0, -6], shR: [44, 0, 0] }], [2.2, {}]]);
clip('sSweep', BA, [[0, {}], [.7, { hips: [0, -30, 0], spine: [4, -56, 0], head: [0, 70, 0], uaR: [-70, -84, 0], faR: [-20, 0, 0], uaL: [-50, 0, 10] }, 'o'], [.84, { hips: [0, -32, 0], spine: [4, -60, 0], head: [0, 74, 0], uaR: [-72, -90, 0], faR: [-20, 0, 0], uaL: [-50, 0, 10] }], [1.02, { hp: [0, -.14, .06], hips: [0, 24, 0], spine: [20, 58, 0], head: [0, -40, 0], uaR: [-78, 40, 0], faR: [-6, 0, 0], thL: [-40, 0, 5], shL: [36, 0, 0], thR: [22, 0, -5], shR: [24, 0, 0] }, 'i'], [1.4, { hp: [0, -.14, .06], hips: [0, 28, 0], spine: [20, 66, 0], head: [0, -46, 0], uaR: [-70, 60, 0], faR: [-10, 0, 0], thL: [-40, 0, 5], shL: [36, 0, 0], thR: [22, 0, -5], shR: [24, 0, 0] }, 'o'], [2, {}]]);
clip('sHit', BA, [[0, {}], [.1, { spine: [0, -12, 4], head: [-10, 0, 0] }, 'o'], [.4, {}]]);
clip('sBreak', BA, [[0, {}], [.6, { hp: [0, -.45, 0], spine: [40, 0, 6], head: [26, 0, 0], thL: [-90, 0, 8], shL: [96, 0, 0], thR: [-4, 0, -6], shR: [92, 0, 0], uaR: [-40, 0, -10], uaL: [-40, 0, 10] }, 'i'], [2.8, { hp: [0, -.46, 0], spine: [44, 0, 6], head: [28, 0, 0], thL: [-90, 0, 8], shL: [96, 0, 0], thR: [-4, 0, -6], shR: [92, 0, 0], uaR: [-40, 0, -10], uaL: [-40, 0, 10] }], [3.3, {}]]);

/* Tepegöz */
const TG = { hp: [0, -.10, 0], hips: [6, -8, 0], spine: [26, 4, 0], head: [-26, 6, 0], uaR: [-4, -8, -22], faR: [-46, 0, 0], haR: [34, 0, 0], uaL: [-18, 0, 22], faL: [-40, 0, 0], thL: [-26, 10, 8], shL: [30, 0, 0], ftL: [-6, 0, 0], thR: [4, -12, -9], shR: [28, 0, 0], ftR: [-34, 0, 0] };
const TD = { hp: [0, -.40, .16], hips: [16, 0, 0], spine: [70, 4, 0], head: [-36, 0, 0], uaR: [-66, 10, 0], faR: [-6, 0, 0], haR: [84, 0, 0], uaL: [-62, -6, 8], faL: [-20, 0, 0], thL: [-84, 6, 8], shL: [76, 0, 0], thR: [14, -6, -8], shR: [62, 0, 0], ftR: [-40, 0, 0] };
clip('bSlam', TG, [[0, {}], [.65, { hp: [0, -.02, -.06], hips: [0, -14, 0], spine: [-14, -18, 0], head: [10, 20, 0], uaR: [-168, -10, -10], faR: [-60, 0, 0], haR: [10, 0, 0], uaL: [-150, 0, 14], faL: [-70, 0, 0] }, 'o'], [1.06, { hp: [0, 0, -.1], hips: [0, -16, 0], spine: [-20, -20, 0], head: [14, 22, 0], uaR: [-176, -10, -10], faR: [-70, 0, 0], haR: [4, 0, 0], uaL: [-160, 0, 14], faL: [-76, 0, 0] }], [1.28, TD, 'i'], [2.35, { ...TD, spine: [72, 4, 0] }], [3.1, {}]]);
clip('bSweep', TG, [[0, {}], [.7, { hips: [0, -34, 0], spine: [18, -60, 0], head: [-20, 84, 0], uaR: [-62, -84, 0], faR: [-30, 0, 0], haR: [66, 0, 0], uaL: [-60, 0, 20] }, 'o'], [1.04, { hips: [0, -38, 0], spine: [18, -66, 0], head: [-20, 90, 0], uaR: [-64, -92, 0], faR: [-34, 0, 0], haR: [66, 0, 0], uaL: [-60, 0, 20] }], [1.3, { hp: [0, -.24, .08], hips: [0, 24, 0], spine: [34, 58, 0], head: [-26, -60, 0], uaR: [-60, 44, 0], faR: [-6, 0, 0], haR: [84, 0, 0], uaL: [20, 0, 50], thL: [-56, 6, 8], shL: [52, 0, 0], thR: [26, -6, -8], shR: [40, 0, 0] }, 'i'], [1.75, { hp: [0, -.24, .08], hips: [0, 30, 0], spine: [34, 70, 0], head: [-26, -70, 0], uaR: [-50, 70, 0], faR: [-14, 0, 0], haR: [80, 0, 0], uaL: [24, 0, 52], thL: [-56, 6, 8], shL: [52, 0, 0], thR: [26, -6, -8], shR: [40, 0, 0] }, 'o'], [2.5, {}]]);
clip('bStomp', TG, [[0, {}], [.55, { hp: [0, .02, 0], spine: [10, 0, 0], head: [10, 0, 0], thR: [-96, 0, -6], shR: [84, 0, 0], ftR: [10, 0, 0], thL: [2, 0, 6], shL: [6, 0, 0], uaL: [-30, 0, 60], uaR: [-10, 0, -50] }, 'o'], [.70, { hp: [0, .04, 0], spine: [6, 0, 0], head: [16, 0, 0], thR: [-104, 0, -6], shR: [84, 0, 0], ftR: [10, 0, 0], thL: [0, 0, 6], shL: [4, 0, 0], uaL: [-30, 0, 64], uaR: [-10, 0, -54] }], [.84, { hp: [0, -.24, .1], spine: [40, 0, 0], head: [-20, 0, 0], thR: [-60, 0, -6], shR: [58, 0, 0], thL: [18, 0, 6], shL: [40, 0, 0], uaL: [-20, 0, 34], uaR: [-10, 0, -34] }, 'i'], [1.2, { hp: [0, -.24, .1], spine: [40, 0, 0], head: [-20, 0, 0], thR: [-60, 0, -6], shR: [58, 0, 0], thL: [18, 0, 6], shL: [40, 0, 0], uaL: [-20, 0, 34], uaR: [-10, 0, -34] }], [1.75, {}]]);
clip('bLeap', TG, [[0, {}], [.7, { hp: [0, -.46, -.05], hips: [10, 0, 0], spine: [54, 0, 0], head: [-50, 0, 0], thL: [-84, 0, 10], shL: [104, 0, 0], thR: [-70, 0, -10], shR: [104, 0, 0], uaR: [40, 0, -20], uaL: [40, 0, 20] }, 'o'], [.95, { hp: [0, .06, 0], spine: [-14, 0, 0], head: [6, 0, 0], uaR: [-170, 0, -10], faR: [-50, 0, 0], haR: [10, 0, 0], uaL: [-160, 0, 14], faL: [-50, 0, 0], thL: [-70, 0, 8], shL: [90, 0, 0], thR: [-30, 0, -8], shR: [80, 0, 0] }], [1.45, { hp: [0, .04, 0], spine: [-20, 0, 0], head: [10, 0, 0], uaR: [-178, 0, -10], faR: [-60, 0, 0], haR: [6, 0, 0], uaL: [-170, 0, 14], faL: [-60, 0, 0], thL: [-50, 0, 8], shL: [60, 0, 0], thR: [-20, 0, -8], shR: [50, 0, 0] }], [1.63, TD, 'i'], [2.4, { ...TD, spine: [72, 0, 0] }], [3.1, {}]]);
clip('bBeam', TG, [[0, {}], [.8, { hp: [0, -.2, 0], spine: [6, 0, 0], head: [-34, 0, 0], uaL: [-50, 0, 70], faL: [-60, 0, 0], uaR: [-40, 0, -70], faR: [-60, 0, 0], haR: [30, 0, 0] }, 'o'], [1.15, { hp: [0, -.3, .06], spine: [40, 0, 0], head: [-18, 0, 0], uaL: [-30, 0, 44], faL: [-70, 0, 0], uaR: [-20, 0, -44], faR: [-60, 0, 0], thL: [-50, 8, 10], shL: [60, 0, 0], thR: [-10, -8, -10], shR: [56, 0, 0] }], [3.4, { hp: [0, -.3, .06], spine: [42, 0, 0], head: [-18, 0, 0], uaL: [-30, 0, 44], faL: [-70, 0, 0], uaR: [-20, 0, -44], faR: [-60, 0, 0], thL: [-50, 8, 10], shL: [60, 0, 0], thR: [-10, -8, -10], shR: [56, 0, 0] }], [4.3, {}]]);
clip('bRoar', TG, [[0, {}], [.5, { hp: [0, -.2, 0], spine: [50, 0, 0], head: [-10, 0, 0], uaL: [-30, 0, 10], uaR: [-30, 0, -10] }], [.9, { hp: [0, 0, 0], spine: [-24, 0, 0], head: [-34, 0, 0], uaL: [-60, 0, 86], faL: [-40, 0, 0], uaR: [-60, 0, -86], faR: [-40, 0, 0], haR: [30, 0, 0] }, 'o'], [2.0, { hp: [0, 0, 0], spine: [-28, 0, 0], head: [-38, 0, 0], uaL: [-60, 0, 90], faL: [-40, 0, 0], uaR: [-60, 0, -90], faR: [-40, 0, 0], haR: [30, 0, 0] }], [2.6, {}]]);
clip('bBreak', TG, [[0, {}], [.4, { hp: [0, -.1, -.12], spine: [-10, 0, 10], head: [-40, 0, 0], uaR: [20, 0, -60], uaL: [-120, -40, 0], faL: [-100, 0, 0] }, 'o'], [1.0, { hp: [0, -.50, .05], hips: [10, 0, 0], spine: [64, 0, 0], head: [-26, 0, 0], thL: [-86, 0, 10], shL: [96, 0, 0], thR: [6, 0, -8], shR: [92, 0, 0], ftR: [-30, 0, 0], uaR: [-60, 0, -10], faR: [-10, 0, 0], haR: [80, 0, 0], uaL: [-64, 0, 10], faL: [-10, 0, 0] }, 'i'], [4.6, { hp: [0, -.52, .05], hips: [10, 0, 0], spine: [66, 0, 0], head: [-24, 0, 0], thL: [-86, 0, 10], shL: [96, 0, 0], thR: [6, 0, -8], shR: [92, 0, 0], ftR: [-30, 0, 0], uaR: [-60, 0, -10], faR: [-10, 0, 0], haR: [80, 0, 0], uaL: [-64, 0, 10], faL: [-10, 0, 0] }], [5.4, {}]]);
clip('bDie', TG, [[0, {}], [.6, { spine: [-24, 0, 8], head: [-40, 0, 0], uaL: [-130, -40, 0], faL: [-110, 0, 0], uaR: [20, 0, -50] }], [1.6, { hp: [0, -.46, 0], spine: [40, 0, 0], head: [20, 0, 0], thL: [-10, 0, 8], shL: [96, 0, 0], thR: [-6, 0, -8], shR: [94, 0, 0], uaL: [-40, 0, 10], uaR: [-10, 0, -20] }, 'i'], [2.5, { hp: [0, -.48, 0], spine: [46, 0, 0], head: [24, 0, 0], thL: [-10, 0, 8], shL: [96, 0, 0], thR: [-6, 0, -8], shR: [94, 0, 0], uaL: [-30, 0, 10], uaR: [-10, 0, -20] }], [3.3, { hp: [0, -.72, .3], hips: [82, 0, 6], spine: [6, 0, 0], head: [-10, 30, 0], uaL: [-120, 0, 30], uaR: [-30, 0, -40], thL: [0, 0, 10], shL: [10, 0, 0], thR: [0, 0, -10], shR: [16, 0, 0] }, 'i'], [9, { hp: [0, -.74, .3], hips: [84, 0, 6], spine: [6, 0, 0], head: [-10, 30, 0], uaL: [-120, 0, 30], uaR: [-30, 0, -40], thL: [0, 0, 10], shL: [10, 0, 0], thR: [0, 0, -10], shR: [16, 0, 0] }]]);

/* Yürüme/koşma: evre ve hızdan üretilir. ma: hareket yönünün bedene göre açısı */
const _lo = blank();
function loco(base, ph, spd, ma = 0, heavy = 0, t = 0) {
  const o = _lo, w = clamp(spd / 1.4), run = sstep(2.6, 6.6, spd); let dir = 1, a = ma; if (Math.abs(a) > 1.75) { dir = -1; a = wrap(a - PI); } a = clamp(a, -1.1, 1.1) * w;
  for (const j of JN) for (let k = 0; k < 3; k++) o[j][k] = base[j]?.[k] || 0; for (let k = 0; k < 3; k++) o.hp[k] = base.hp?.[k] || 0;
  const br = Math.sin(t * 1.7), s = Math.sin(ph * dir), c = Math.cos(ph * dir);
  o.spine[0] += br * 1.4; o.uaL[2] += br * 1.5; o.uaR[2] -= br * 1.5; o.hp[1] += br * .006;
  if (w < .02) return o;
  const A = lerp(25, 52, run) * w, m = (j, k, v, q = w) => o[j][k] = lerp(o[j][k], v, q);
  const knee = (sn, cs) => lerp(14, 26, run) + lerp(34, 78, run) * Math.max(0, cs * .9 + .1) * w;
  const ad = a / DEG;
  m('hips', 0, 0); m('hips', 1, ad * .75 + s * lerp(4, 9, run)); m('spine', 1, -ad * .7 - s * lerp(7, 16, run)); m('spine', 0, base.spine[0] * .6 + lerp(6, 17, run) * dir + heavy * 4); m('head', 1, ad * .05 + s * 5); m('head', 0, base.head[0] * .5 - lerp(2, 10, run));
  m('thL', 0, -A * s - lerp(6, 14, run)); m('thR', 0, A * s - lerp(6, 14, run)); m('thL', 1, 0); m('thR', 1, 0); m('thL', 2, 3); m('thR', 2, -3);
  m('shL', 0, knee(s, c)); m('shR', 0, knee(-s, -c)); m('ftL', 0, -10 * s - 4); m('ftR', 0, 10 * s - 4);
  const ar = lerp(16, 50, run); m('uaL', 0, ar * s + lerp(-4, 4, run), w * .9); m('faL', 0, lerp(-28, -78, run), w * .9); m('uaL', 2, lerp(12, 16, run));
  const rk = w * lerp(.35, .85, run); m('uaR', 0, -ar * s * .8 + lerp(0, 16, run), rk); m('faR', 0, lerp(-40, -48, run), rk); m('haR', 0, lerp(40, 66, run), rk); m('uaR', 1, 0, rk);
  o.hp[1] = lerp(o.hp[1], -.05 + Math.abs(c) * lerp(.035, .085, run) - lerp(.02, .07, run), w); o.hips[2] += s * lerp(3, 5, run) * w; return o;
}

/* ---------- Bedenler ---------- */
const IRON = [.42, .75, 0], STEEL = [.24, .9, 0], CLOTH = [.95, 0, 0], GOLD = [.32, .85, 0], SKIN = [.75, 0, 0];
function sabre(L, w, col = '#c9cdc9') {
  const s = new THREE.Shape(), n = 12, up = [], dn = [], cv = t => .20 * L * t * t - .02 * L * t;
  for (let i = 0; i <= n; i++) { const t = i / n, q = w * (t > .72 ? lerp(1.12, 0, Math.pow((t - .72) / .28, 1.6)) : lerp(.9, 1.12, t)); up.push([t * L, cv(t) + q / 2]); dn.push([t * L, cv(t) - q / 2]); }
  s.moveTo(...dn[0]); [...dn.slice(1), ...up.reverse()].forEach(p => s.lineTo(...p)); const g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: true, bevelThickness: .006, bevelSize: .007, bevelSegments: 1, steps: 1 }); g.translate(0, 0, -.006); g.rotateY(-PI / 2);
  return [[g, col, [0, .0, .1], [0, 0, 0], 1, STEEL], [Gm.cyl(.018, .02, .2, 6), '#3a1512', [0, -.01, -.02], [84, 0, 0], 1, CLOTH], [Gm.box(.03, .2, .03), '#c9a45a', [0, 0, .09], [0, 0, 0], 1, GOLD], [Gm.sph(.03, 6, 5), '#c9a45a', [0, -.03, -.12], [0, 0, 0], 1, GOLD]];
}
/* baldıra kadar inen kaftan eteğinin bir yanı */
const skirt = (side, r1, r2, l, c1, c2) => { const g = new THREE.CylinderGeometry(r1, r2, l, 7, 1, true, side > 0 ? -.35 : PI - .35, PI + .7); const h = new THREE.CylinderGeometry(r2 * 1.005, r2 * 1.02, l * .13, 7, 1, true, side > 0 ? -.35 : PI - .35, PI + .7); return [[g, c1, [-side * .1, -l / 2 + .08, 0], [0, 0, 0], [1, 1, .86], CLOTH], [h, c2, [-side * .1, -l + .1, 0], [0, 0, 0], [1, 1, .86], CLOTH]]; };

/* elde tutulan kımız tulumu ve kılıcın ucu */
const kit = (r, o) => { r.cup = new THREE.Mesh(bake([[Gm.sph(.06, 14, 11), '#6b4528', [0, -.09, .05], Z3, [1, 1.35, 1]], [Gm.cyl(.016, .022, .06, 10), '#c9a45a', [0, .01, .05], Z3, 1, GOLD]]), r.mat); r.cup.visible = false; r.J.haL.add(r.cup); r.tip.position.set(0, MD.hero ? .125 : .17, o.L ? o.L + .08 : 1.06); r.hilt.position.set(0, MD.hero ? -.035 : .01, .25); return r; };
/* elde tutulan silah: Blender modeli, yoksa basit parçalar */
function armMesh(id, mat) {
  const m = MD['w_' + id], g = m ? m.g : bake(id === 'kilic' ? sabre(.98, .058) : id === 'kargi' ? [[Gm.cyl(.017, .017, 1.95, 7), '#6e4a2a', [0, 0, .18], [90, 0, 0]], [Gm.cone(.05, .36, 6), '#c4c9c6', [0, 0, 1.38], [90, 0, 0], [.4, 1, 1], STEEL], [Gm.cone(.05, .24, 6), '#8e1f1c', [0, 0, 1.04], [90, 0, 0], 1, CLOTH]] : [[Gm.cyl(.02, .02, .8, 7), '#4b3222', [0, 0, .2], [90, 0, 0]], [Gm.sph(.12, 9, 7), '#70767a', [0, 0, .72], [0, 0, 0], [1, 1, 1.15], IRON], [Gm.tor(.03, .012, 5, 10), '#c9a45a', [0, 0, .54], [0, 0, 0], 1, GOLD]]);
  const o = new THREE.Mesh(g, mat); if (!m) o.position.y = -.05; o.castShadow = o.receiveShadow = true; return o;
}
function buildPlayer(o = {}) {
  const md = o.horns ? 'alp' : 'hero'; if (MD[md]) { const r = new Rig({ scale: o.scale || 1 }, {}, actorMat({ rim: .75, grain: .35, flat: false })); dress(r, md); return kit(r, o); }
  const { K = '#1e4249', K2 = '#a47c48', LE = '#33261d', RD = '#7d1f1b', IR = '#5b6163', MK = '#d9cfb4', HL = '#767d7e', GD = '#c9a45a', BL = '#c9cdc9' } = o, p = {}; JN.forEach(j => p[j] = []);
  p.hips.push([Gm.cyl(.165, .19, .2, 9), K, [0, .02, 0], [0, 0, 0], [1, 1, .78], CLOTH], [Gm.cyl(.178, .182, .1, 9), RD, [0, .08, 0], [0, 0, 0], [1, 1, .8], CLOTH], [Gm.box(.07, .34, .02), RD, [.09, -.12, .15], [-8, 0, 6], 1, CLOTH], [Gm.box(.055, .28, .02), RD, [.05, -.1, .155], [-8, 0, -5], 1, CLOTH], [Gm.box(.07, .07, .03), '#c9a45a', [0, .08, .15], [0, 0, 45], 1, GOLD],
    /* sadak ve ok tüyleri */[Gm.box(.13, .46, .07), LE, [.24, -.08, -.06], [22, 0, 12]], [Gm.box(.135, .07, .075), '#c9a45a', [.235, .12, -.145], [22, 0, 12], 1, GOLD]);
  for (let i = 0; i < 4; i++) p.hips.push([Gm.box(.012, .16, .03), i % 2 ? '#d9c9a0' : RD, [.205 + i * .022, .25, -.19], [22, 0, 12], 1, CLOTH]);
  p.spine.push([Gm.cyl(.215, .16, .46, 9), LE, [0, .24, 0], [0, 0, 0], [1, 1, .70]], [Gm.cyl(.10, .20, .1, 9), LE, [0, .49, 0], [0, 0, 0], [1, 1, .74]]);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + (r % 2) * .24, R = lerp(.178, .226, r / 4); p.spine.push([Gm.box(.082, .108, .014), (i + r) % 5 ? IR : '#747a7a', [Math.sin(a) * R, .06 + r * .088, Math.cos(a) * R * .72], [-9, a / DEG, 0], 1, IRON]); }
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; p.spine.push([Gm.ico(.062), i % 3 ? '#4a3a2b' : '#64503a', [Math.sin(a) * .155, .50 + Math.cos(a) * -.012, Math.cos(a) * .125], [i * 40, i * 70, 0], 1, CLOTH]); }
  p.spine.push([Gm.box(.05, .56, .015), LE, [0, .26, .172], [-5, 0, 38]], [Gm.sph(.045, 8, 6), '#c9a45a', [0, .30, .178], [0, 0, 0], [1, 1, .4], GOLD]);
  p.head.push([Gm.cyl(.05, .06, .12, 7), '#2a211b', [0, -.02, 0]], [Gm.sph(.108, 10, 8), '#1c1a18', [0, .10, 0], [0, 0, 0], [.92, 1.12, 1]],
    /* cenaze maskesi */[Gm.sph(.106, 10, 8), MK, [0, .085, .022], [0, 0, 0], [.86, 1.12, .92], [.38, .55, 0]], [Gm.box(.024, .07, .035), MK, [0, .085, .125], [-14, 0, 0], 1, [.38, .55, 0]], [Gm.box(.055, .012, .02), '#0a0a0a', [.038, .112, .112], [0, 18, -6]], [Gm.box(.055, .012, .02), '#0a0a0a', [-.038, .112, .112], [0, -18, 6]], [Gm.box(.04, .008, .02), '#0a0a0a', [0, .02, .112]],
    [Gm.lathe([[.135, 0], [.138, .035], [.128, .08], [.10, .14], [.055, .20], [.022, .26], [.012, .34], [0, .36]], 12), HL, [0, .13, -.004], [-4, 0, 0], 1, STEEL], [Gm.tor(.134, .014, 5, 14), '#c9a45a', [0, .142, -.004], [86, 0, 0], 1, GOLD], [Gm.box(.022, .11, .012), '#c9a45a', [0, .13, .135], [4, 0, 0], 1, GOLD],
    [new THREE.CylinderGeometry(.132, .185, .2, 11, 1, true, .75, TAU - 1.5), '#474d4f', [0, .05, -.008], [0, 0, 0], 1, IRON]);
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    p['ua' + k].push([Gm.limb(.07, .055, .3), K, Z3, Z3, 1, CLOTH], [Gm.sph(.105, 8, 6), IR, [s * .01, -.01, 0], [0, 0, s * 18], [1, .8, 1], IRON], [Gm.cyl(.1, .115, .07, 8), '#747a7a', [s * .02, -.08, 0], [0, 0, s * 12], 1, IRON], [Gm.cyl(.09, .1, .06, 8), IR, [s * .015, -.135, 0], [0, 0, s * 8], 1, IRON]);
    p['fa' + k].push([Gm.limb(.055, .043, .27), LE], [Gm.cyl(.056, .05, .17, 7), IR, [0, -.14, 0], Z3, 1, IRON], [Gm.tor(.053, .008, 4, 10), '#c9a45a', [0, -.06, 0], [90, 0, 0], 1, GOLD]);
    p['ha' + k].push([Gm.box(.055, .085, .075), LE, [0, -.03, .005]]);
    p['th' + k].push([Gm.limb(.09, .07, .46), '#2a2420'], ...skirt(s, .19, .30, .58, K, K2));
    p['sh' + k].push([Gm.limb(.068, .052, .44), LE], [Gm.cyl(.075, .07, .06, 8), '#4a3a2b', [0, -.06, 0], Z3, 1, CLOTH], [Gm.box(.05, .1, .03), IR, [0, 0, .06], [6, 0, 0], 1, IRON]);
    p['ft' + k].push([Gm.box(.085, .07, .21), LE, [0, -.03, .055]], [Gm.cone(.035, .09, 5), LE, [0, -.02, .18], [62, 0, 0]]);
  }
  if (o.horns) p.haR.push(...sabre(o.L || .98, o.L ? .072 : .058, BL));
  if (o.horns) for (const s of [1, -1]) for (let i = 0; i < 6; i++) p.head.push([Gm.cyl(.026 - i * .004, .03 - i * .004, .07, 6), i % 2 ? '#2a2622' : '#3a342d', [s * (.105 + Math.sin(i * .42) * .10), .19 + i * .052, -.01 - i * .004], [0, 0, -s * (62 - i * 15)]]);
  if (o.eyes) for (const s of [1, -1]) p.head.push([Gm.box(.046, .012, .02), o.eyes, [s * .038, .112, .117], [0, s * 18, -s * 6], 1, [.5, 0, 4]]);
  const r = new Rig({ scale: o.scale || 1 }, p, actorMat({ rim: .75, grain: .35 })); return kit(r, o);
}

const HTINT = ['#ffffff', '#e6dccb', '#cfd8cf', '#f0d2bd'];
function buildHusk(spear, sd = 1) {
  if (MD.husk) { const r = new Rig({ torso: .48 }, {}, actorMat({ rim: .45, grain: .5, flat: false })); r.mat.color.set(HTINT[sd % 4]); dress(r, spear ? 'spear' : sd % 3 === 0 ? 'huskh' : 'husk'); r.tip.position.set(0, spear ? -.05 : .07, spear ? 1.86 : .9); r.hilt.position.set(0, -.05, spear ? 1.2 : .2); return r; }
  const R = seeded(sd * 91), RD = ['#6f1d18', '#5a2a1c', '#4a4030'][sd % 3], SK = '#6d6252', LE = '#30261e', p = {}; JN.forEach(j => p[j] = []);
  p.hips.push([Gm.cyl(.13, .16, .18, 7), LE, [0, .02, 0], Z3, [1, 1, .8]], [Gm.cyl(.15, .155, .06, 7), '#574632', [0, .08, 0], Z3, [1, 1, .8]]);
  p.spine.push([Gm.cyl(.17, .12, .4, 7), SK, [0, .24, 0], Z3, [1, 1, .66], SKIN]);
  for (let i = 0; i < 4; i++) p.spine.push([Gm.tor(.135 + i * .012, .012, 4, 10), '#8b7d66', [0, .13 + i * .075, .012], [96, 0, 0], [1, .74, 1]]);
  p.spine.push([Gm.box(.34, .42, .03), RD, [0, .22, -.13], [4, 0, 3], 1, CLOTH], [Gm.box(.13, .46, .03), RD, [-.09, .25, .115], [-6, 0, 14], 1, CLOTH], [Gm.ico(.13), '#4f463a', [-.16, .47, 0], [20, 30, 0], [1.1, .7, 1], CLOTH], [Gm.ico(.11), '#4f463a', [.15, .46, -.02], [50, 10, 0], [1.1, .7, 1], CLOTH]);
  if (sd % 2) p.spine.push([Gm.box(.2, .16, .02), '#54595a', [.05, .32, .13], [-8, 0, -6], 1, IRON]);
  p.head.push([Gm.cyl(.04, .05, .12, 6), SK, [0, -.02, 0]], [Gm.sph(.095, 8, 7), SK, [0, .09, .005], Z3, [.9, 1.15, 1], SKIN], [Gm.box(.08, .05, .08), SK, [0, .01, .05], [14, 0, 0]], [Gm.sph(.018, 5, 4), '#9ff2e0', [.034, .10, .085], Z3, 1, [.5, 0, 2.6]], [Gm.sph(.018, 5, 4), '#9ff2e0', [-.034, .10, .085], Z3, 1, [.5, 0, 2.6]]);
  if (spear || sd % 3 === 0) p.head.push([Gm.lathe([[.12, 0], [.115, .06], [.07, .13], [.02, .19], [0, .24]], 9), '#565b5a', [0, .13, 0], [-8, 0, 4], 1, IRON], [Gm.cyl(.118, .15, .14, 9, true), '#443a2e', [0, .07, -.02], Z3, 1, CLOTH]);
  else p.head.push([Gm.cone(.14, .3, 7), RD, [0, .17, -.03], [-14, 0, 0], 1, CLOTH], [Gm.cyl(.13, .17, .15, 7, true), RD, [0, .04, -.03], Z3, 1, CLOTH]);
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    p['ua' + k].push([Gm.limb(.05, .04, .3, 6), SK, Z3, Z3, 1, SKIN]); if (R() > .4) p['ua' + k].push([Gm.cyl(.075, .09, .13, 6), LE, [0, -.05, 0]]);
    p['fa' + k].push([Gm.limb(.042, .032, .27, 6), SK, Z3, Z3, 1, SKIN], [Gm.cyl(.048, .044, .11, 6), RD, [0, -.16, 0], Z3, 1, CLOTH]); p['ha' + k].push([Gm.box(.05, .08, .06), SK, [0, -.03, 0]]);
    p['th' + k].push([Gm.limb(.068, .052, .46, 6), '#3b3128'], ...skirt(s, .16, .23, .36 + R() * .1, RD, LE)); p['sh' + k].push([Gm.limb(.05, .038, .44, 6), SK, Z3, Z3, 1, SKIN], [Gm.cyl(.052, .05, .2, 6), '#4a3d2e', [0, -.28, 0], Z3, 1, CLOTH]); p['ft' + k].push([Gm.box(.075, .06, .2), LE, [0, -.03, .05]]);
  }
  if (spear) p.haR.push([Gm.cyl(.017, .02, 2.3, 6), '#4b3826', [0, 0, .5], [90, 0, 0]], [Gm.cone(.045, .34, 4), '#a9adaa', [0, 0, 1.8], [90, 0, 0], [1, 1, .5], STEEL], [Gm.ico(.06), '#8e1f1c', [0, 0, 1.6], Z3, [1, 1, 1.6], CLOTH]);
  else p.haR.push(...sabre(.82, .06, '#8d8676'));
  const r = new Rig({ torso: .48 }, p, actorMat({ rim: .45 })); r.tip.position.set(0, spear ? 0 : .12, spear ? 1.95 : .9); r.hilt.position.set(0, 0, spear ? 1.2 : .2); return r;
}

function balbalParts() {
  const S = '#8f8d82', D = '#6f6e65', M = '#6d7350', p = {}; JN.forEach(j => p[j] = []);
  const ST_ = [.96, 0, 0];
  p.hips.push([Gm.cyl(.27, .33, .5, 9), S, [0, -.16, 0], Z3, [1, 1, .7], ST_], [Gm.cyl(.29, .29, .09, 9), D, [0, .1, 0], Z3, [1, 1, .72], ST_], [Gm.box(.1, .3, .05), D, [.1, -.08, .22], Z3, 1, ST_]);
  p.spine.push([Gm.cyl(.31, .26, .56, 9), S, [0, .26, 0], Z3, [1, 1, .64], ST_], [Gm.cyl(.16, .31, .1, 9), S, [0, .58, 0], Z3, [1, 1, .66], ST_], [Gm.ico(.12), M, [-.2, .55, -.05], Z3, [1.2, .5, 1], ST_], [Gm.ico(.1), M, [.05, .5, -.18], Z3, [1.4, 1, .4], ST_], [Gm.box(.03, .3, .03), D, [.06, .34, .2], [0, 0, 16], 1, ST_], [Gm.box(.03, .3, .03), D, [-.06, .34, .2], [0, 0, -16], 1, ST_]);
  p.head.push([Gm.sph(.2, 10, 8), S, [0, .17, 0], Z3, [.88, 1.18, .86], ST_], [Gm.cyl(.19, .185, .1, 10), D, [0, .32, 0], Z3, [.92, 1, .9], ST_], [Gm.box(.05, .15, .07), S, [0, .15, .17], [-8, 0, 0], 1, ST_], [Gm.box(.13, .03, .06), S, [.066, .225, .155], [0, 14, -8], 1, ST_], [Gm.box(.13, .03, .06), S, [-.066, .225, .155], [0, -14, 8], 1, ST_], [Gm.box(.12, .025, .05), D, [.055, .07, .165], [0, 12, -16], 1, ST_], [Gm.box(.12, .025, .05), D, [-.055, .07, .165], [0, -12, 16], 1, ST_], [Gm.box(.08, .012, .03), '#35352f', [0, .03, .165], Z3, 1, ST_], [Gm.box(.055, .022, .02), '#35352f', [.066, .19, .165], [0, 14, 0], 1, ST_], [Gm.box(.055, .022, .02), '#35352f', [-.066, .19, .165], [0, -14, 0], 1, ST_]);
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    p['ua' + k].push([Gm.limb(.11, .1, .33, 7), S, Z3, Z3, 1, ST_], [Gm.ico(.13), S, [0, -.02, 0], Z3, 1, ST_]); p['fa' + k].push([Gm.limb(.1, .085, .3, 7), S, Z3, Z3, 1, ST_], [Gm.tor(.092, .014, 4, 9), D, [0, -.24, 0], [90, 0, 0], 1, ST_]); p['ha' + k].push([Gm.box(.16, .18, .17), S, [0, -.05, 0], Z3, 1, ST_]);
    p['th' + k].push([Gm.limb(.14, .12, .42, 7), D, Z3, Z3, 1, ST_]); p['sh' + k].push([Gm.limb(.12, .13, .42, 7), D, Z3, Z3, 1, ST_]); p['ft' + k].push([Gm.box(.22, .12, .3), S, [0, -.02, .05], Z3, 1, ST_]);
  }
  p.spine.push([Gm.cyl(.075, .05, .13, 8), D, [0, .2, .33], Z3, 1, ST_]); return p;
}
const BAL_DIM = { hipY: .9, thigh: .42, shin: .4, hipW: .14, torso: .58, shW: .33, ua: .33, fa: .3, neck: .06, scale: 1.18 };
const buildBalbal = () => { const md = MD.balbal, r = new Rig(BAL_DIM, md ? {} : balbalParts(), actorMat({ rim: .3, flat: !md })); if (md) dress(r, 'balbal'); r.tip.position.set(0, -.1, 0); r.hilt.position.set(0, .2, 0);
  for (const s of [1, -1]) { const e = new THREE.Mesh(Gm.box(.05, .02, .02), new THREE.MeshBasicMaterial({ color: new THREE.Color('#9ff2e0').multiplyScalar(3) })); e.position.set(s * .068, md ? .198 : .19, md ? .146 : .178); r.J.head.add(e); (r.eyes ??= []).push(e); e.visible = false; } return r; };
/* uyuyan taşlar aynı bedenin tek geometriye dökülmüş hâli */
function balbalStatic() {
  if (MD.balbalS) return MD.balbalS.g;
  const r = new Rig(BAL_DIM, balbalParts(), actorMat()); r.to(pose(BR), 0, 999); r.root.updateMatrixWorld(true); const L = []; r.root.traverse(m => { if (m.isMesh) { const g = m.geometry.clone().applyMatrix4(m.matrixWorld); L.push(g); } });
  const o = new THREE.BufferGeometry(); for (const [a, n] of [['position', 3], ['normal', 3], ['color', 3], ['mr', 3]]) { const A = []; L.forEach(g => { for (const v of g.attributes[a].array) A.push(v); }); o.setAttribute(a, new THREE.Float32BufferAttribute(A, n)); } return o;
}

/* tek göz ve kapakları: açıklığı dövüş belirler */
function giantEye(r, lidCol, seg) {
  /* göz */
  const em = r.eyeMat = new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uT: WIND }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float uA,uT;void main(){float r=length(p.xy),a=atan(p.y,p.x);vec3 c=mix(vec3(.82,.72,.52),vec3(.50,.15,.08),smoothstep(.60,.98,r));c=mix(c,vec3(.62,.07,.04),smoothstep(.10,.0,abs(sin(a*8.+sin(r*20.+a*3.)*.9)))*smoothstep(.56,.86,r)*.75);float f=.5+.5*sin(a*44.+sin(r*24.)*1.6),f2=.5+.5*sin(a*15.-r*9.);vec3 k=mix(vec3(1.05,.56,.08),vec3(.60,.12,.015),smoothstep(.14,.54,r))*(.42+.44*f+.36*f2)*(1.-.88*smoothstep(.44,.57,r))*(1.+uA*2.4);c=mix(c,k,smoothstep(.585,.555,r));c=mix(c,vec3(.012,.008,.008),smoothstep(.20,.155,abs(p.x)*1.9+r*.12)*smoothstep(.55,.46,abs(p.y)));c*=mix(.38,1.,smoothstep(.80,.05,p.y));c+=vec3(1.,.18,.05)*uA*smoothstep(.9,.3,r)*(1.1+.4*sin(uT*14.));c+=vec3(1.,.96,.86)*smoothstep(.10,.055,length(p.xy-vec2(-.20,.27)))*.85;if(p.z<0.)c=vec3(.3,.1,.08);gl_FragColor=vec4(c,1.);}` });
  r.eye = new THREE.Mesh(new THREE.SphereGeometry(.085, 28, 20), em); r.eye.position.set(0, .165, .165); r.J.head.add(r.eye);
  const lid = new THREE.MeshStandardMaterial({ color: lidCol, roughness: .8 }); r.lids = [1, -1].map(s => { const g = new THREE.SphereGeometry(.094, seg, seg >> 1, 0, TAU, 0, PI / 2), m = new THREE.Mesh(g, lid), h = new THREE.Group(); if (s < 0) m.rotation.x = PI; h.add(m); h.position.copy(r.eye.position); r.J.head.add(h); return h; }); r.lid = 1; return r;
}
const TEPE_D = { hipY: .80, thigh: .40, shin: .36, hipW: .17, torso: .54, shW: .36, ua: .42, fa: .42, neck: .03, scale: 3.55 };
function buildTepegoz() {
  if (MD.tepegoz) { const r = new Rig(TEPE_D, {}, actorMat({ rim: .55, flat: false, grain: .7 })); dress(r, 'tepegoz'); r.tip.position.set(0, -.10, 1.4); r.hilt.position.set(0, -.10, .5); return giantEye(r, '#5f4c3b', 30); }
  const S = '#95866f', S2 = '#766957', D = '#4b463e', W_ = '#cfc6b0', W2 = '#a89d86', LE = '#33261d', p = {}, R = seeded(12); JN.forEach(j => p[j] = []); const wool = (j, x, y, z, r) => p[j].push([Gm.ico(r, 0), R() > .4 ? W_ : W2, [x, y, z], [R() * 90, R() * 90, 0], 1, CLOTH]);
  p.hips.push([Gm.cyl(.25, .25, .24, 9), S, [0, 0, 0], Z3, [1, 1, .85], SKIN], [Gm.cyl(.27, .33, .34, 9, true), LE, [0, -.1, 0], Z3, [1, 1, .9], CLOTH], [Gm.cyl(.275, .275, .06, 9), '#5b4630', [0, .07, 0], Z3, [1, 1, .88]], [Gm.box(.2, .42, .03), '#7a1f19', [0, -.2, .27], [-6, 0, 0], 1, CLOTH]);
  for (let i = 0; i < 6; i++) { const a = -1.1 + i * .44; p.hips.push([Gm.sph(.05, 6, 5), '#c9bfa4', [Math.sin(a) * .29, .0 - (i % 2) * .05, Math.cos(a) * .26], Z3, [1, 1.2, 1]], [Gm.box(.02, .1, .02), LE, [Math.sin(a) * .285, .05, Math.cos(a) * .25]]); }
  p.spine.push([Gm.cyl(.36, .27, .48, 10), S, [0, .25, 0], Z3, [1, 1, .74], SKIN], [Gm.sph(.25, 10, 8), S, [0, .10, .08], Z3, [1.02, .84, .84], SKIN], [Gm.sph(.17, 8, 6), S, [.13, .37, .13], Z3, [1, .74, .8], SKIN], [Gm.sph(.17, 8, 6), S, [-.13, .37, .13], Z3, [1, .74, .8], SKIN], [Gm.sph(.2, 8, 6), S2, [0, .5, -.10], Z3, [1.4, .8, .9], SKIN]);
  /* derisindeki taş kabuklar */
  for (let i = 0; i < 16; i++) { const a = R() * TAU, y = .06 + R() * .42, r = lerp(.27, .36, y / .48); p.spine.push([Gm.ico(.05 + R() * .05), i % 3 ? D : '#8d8a7c', [Math.sin(a) * r, y, Math.cos(a) * r * .74], [R() * 90, R() * 90, 0], [1, 1, .6], [.95, 0, 0]]); }
  for (let i = 0; i < 30; i++) { const a = R() * TAU, q = .28 + R() * .14; wool('spine', Math.sin(a) * q, .48 + R() * .12 - Math.abs(Math.cos(a)) * .04, Math.cos(a) * q * .72 - .03, .07 + R() * .045); }
  for (let i = 0; i < 16; i++) wool('spine', (R() - .5) * .46, .1 + R() * .36, -.24 - R() * .05, .07 + R() * .04);
  p.head.push([Gm.cyl(.13, .17, .16, 8), S2, [0, -.03, -.02], Z3, 1, SKIN], [Gm.sph(.2, 11, 9), S, [0, .14, .02], Z3, [.96, 1.12, 1], SKIN], [Gm.box(.25, .12, .2), S, [0, .0, .08], [10, 0, 0], 1, SKIN], [Gm.box(.16, .025, .03), '#1a0f0c', [0, .02, .185], [8, 0, 0]], [Gm.box(.34, .06, .1), S2, [0, .265, .12], [12, 0, 0], 1, SKIN], [Gm.cone(.022, .07, 5), '#d8ccb0', [.05, .045, .19], [6, 0, 0]], [Gm.cone(.022, .07, 5), '#d8ccb0', [-.05, .045, .19], [6, 0, 0]], [Gm.tor(.095, .028, 6, 14), S2, [0, .165, .175], Z3, [1.1, .92, 1], SKIN], [Gm.cone(.05, .12, 5), S, [.2, .13, 0], [0, 0, -100], 1, SKIN], [Gm.cone(.05, .12, 5), S, [-.2, .13, 0], [0, 0, 100], 1, SKIN]);
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) { const a = i * .5; p.head.push([Gm.cyl(.055 - i * .005, .06 - i * .005, .075, 7), i % 2 ? '#8b7a5c' : '#a08e6c', [s * (.17 + Math.sin(a) * .11 + i * .006), .30 - .1 + Math.cos(a) * .12, -.02 - i * .004], [0, 0, -s * (a / DEG + 90)]]); }
  for (const [k, s] of [['R', -1], ['L', 1]]) {
    p['ua' + k].push([Gm.limb(.15, .11, .42, 8), S, Z3, Z3, 1, SKIN], [Gm.sph(.165, 8, 7), S, Z3, Z3, 1, SKIN], [Gm.ico(.08), D, [s * .1, -.1, 0], Z3, [.6, 1.2, 1], [.95, 0, 0]]); for (let i = 0; i < 6; i++) wool('ua' + k, s * .06 + (R() - .5) * .2, .04 + R() * .08, (R() - .5) * .22, .075);
    p['fa' + k].push([Gm.limb(.125, .095, .42, 8), S, Z3, Z3, 1, SKIN], [Gm.cyl(.12, .105, .16, 8), LE, [0, -.27, 0], Z3, 1, CLOTH], [Gm.ico(.07), D, [s * .07, -.12, .03], Z3, 1, [.95, 0, 0]]);
    p['ha' + k].push([Gm.box(.16, .17, .15), S2, [0, -.06, 0], Z3, 1, SKIN]); for (let i = 0; i < 4; i++) p['ha' + k].push([Gm.box(.036, .1, .05), S2, [-.06 + i * .04, -.16, .03], [-34, 0, 0], 1, SKIN]);
    p['th' + k].push([Gm.limb(.165, .12, .4, 8), S, Z3, Z3, 1, SKIN]); p['sh' + k].push([Gm.limb(.125, .1, .38, 8), S, Z3, Z3, 1, SKIN], [Gm.cyl(.115, .13, .18, 8), W2, [0, -.26, 0], Z3, 1, CLOTH], [Gm.ico(.08), D, [0, -.02, .09], Z3, [1, 1, .6], [.95, 0, 0]]);
    p['ft' + k].push([Gm.box(.2, .1, .36), S2, [0, -.03, .08], Z3, 1, SKIN]); for (let i = 0; i < 4; i++) p['ft' + k].push([Gm.sph(.03, 5, 4), D, [-.07 + i * .046, -.05, .26]]);
  }
  /* kökünden sökülmüş ağaç gövdesi */
  p.haR.push([Gm.cyl(.075, .05, .5, 7), '#4a3a2b', [0, 0, .1], [90, 0, 0]], [Gm.cyl(.17, .08, .95, 8), '#4f3e2d', [0, 0, .8], [90, 0, 0]], [Gm.tor(.15, .025, 5, 12), '#54595a', [0, 0, .95], Z3, 1, IRON], [Gm.tor(.12, .025, 5, 12), '#54595a', [0, 0, .62], Z3, 1, IRON]);
  for (let i = 0; i < 12; i++) { const a = R() * TAU; p.haR.push([Gm.cone(.045, .3 + R() * .2, 5), '#3f3124', [Math.cos(a) * .16, Math.sin(a) * .16, 1.2 + R() * .14], [50 * Math.sin(a) + 90 - 100 * Math.max(0, Math.sin(a)), 0, -60 * Math.cos(a)]]); } p.haR.push([stoneGeo(2), '#85847a', [0, .02, 1.28], [30, 60, 0], .17, [.95, 0, 0]]);
  for (let i = 0; i < 5; i++) p.haR.push([Gm.box(.03, .22, .01), i % 2 ? '#a3221d' : '#d9c9a0', [Math.cos(i) * .14, -.16, .5 + i * .05], [0, i * 50, 8], 1, CLOTH]);
  const r = new Rig(TEPE_D, p, actorMat({ rim: .55 })); r.tip.position.set(0, 0, 1.4); r.hilt.position.set(0, 0, .5); return giantEye(r, '#766957', 14);
}


/* ---------- Dört ayaklılar ---------- */
class Quad {
  constructor(d, parts, mat) {
    this.d = d; this.root = new THREE.Group(); this.root.scale.setScalar(d.scale || 1); this.mat = mat; this.u = mat.userData.u; const J = this.J = {}, g = (n, par, x, y, z) => { const q = new THREE.Group(); q.rotation.order = 'YXZ'; q.position.set(x, y, z); par.add(q); J[n] = q; };
    g('body', this.root, 0, d.h, 0); g('neck', J.body, 0, d.ny, d.nz); g('head', J.neck, 0, d.nl, .0); g('tail', J.body, 0, d.ty, -d.bl);
    for (const [n, x, z] of [['FL', d.w, d.fz], ['FR', -d.w, d.fz], ['HL', d.w, -d.hz], ['HR', -d.w, -d.hz]]) { g(n, J.body, x, d.ly, z); g(n + '2', J[n], 0, -d.l1, 0); g(n + '3', J[n + '2'], 0, -(d.l2 || .4), 0); }
    this.rest = restOf(J);
    for (const j in parts) { const m = new THREE.Mesh(bake(parts[j]), mat); m.castShadow = true; J[j].add(m); } this.ph = 0; this.st = {};
  }
  r(j, x, k, dt, y = 0, z = 0) { const q = this.J[j].rotation, f = 1 - Math.exp(-k * dt); q.x += (x * DEG - q.x) * f; q.y += (y * DEG - q.y) * f; q.z += (z * DEG - q.z) * f; }
  gait(dt, v, o = {}) {
    const d = this.d, g = sstep(d.g0, d.g1, v), w = clamp(v / 1.2), T = WIND.value; this.ph += dt * lerp(v * d.f0, d.f1 + v * .35, g); const p = this.ph, S = Math.sin, k = 22;
    const leg = (n, wo, go) => { const a = p + lerp(wo, go, g > .5 ? 1 : 0), A = lerp(24, 52, g) * w, s = S(a), c = Math.cos(a), h = n[0] === 'H'; this.r(n, -A * s + (h ? 6 : 0) * w + d.hip * (h ? 1 : -1), k, dt); const kn = d.kn + lerp(36, 82, g) * Math.max(0, c) * w; this.r(n + '2', (h ? -1 : 1) * kn, k, dt); this.r(n + '3', (h ? .62 : .5) * Math.max(0, c) * lerp(30, 60, g) * w * (h ? 1 : 1) - Math.max(0, -s) * 14 * w, k, dt); };
    leg('FL', 0, 0); leg('FR', PI, .75); leg('HL', PI * .5, 2.9); leg('HR', PI * 1.5, 3.6);
    this.r('body', (o.pitch || 0) + S(p + 1) * 7 * g, k, dt); this.J.body.position.y = damp(this.J.body.position.y, d.h + (o.y || 0) + Math.abs(S(p)) * .09 * g + S(T * 2) * .008, k, dt); this.J.body.position.z = damp(this.J.body.position.z, o.z || 0, k, dt);
    this.r('neck', (o.neck || 0) - S(p + 1.6) * 9 * g + S(T * 1.1) * 2 * (1 - w) + g * d.ng, 12, dt, o.ny || 0); this.r('head', (o.head || 0) + S(p + 1.9) * 5 * g, 12, dt); this.r('tail', d.tr + g * d.tg + S(T * 3) * 5, 8, dt, S(T * 2.2) * 14);
  }
}
const WOLF_D = { scale: 1.12, h: .66, bl: .42, w: .11, fz: .3, hz: .34, ly: -.05, l1: .32, l2: .215, ny: .08, nz: .4, nl: .3, ty: .06, hip: 8, kn: 14, g0: 3, g1: 5, f0: 3.2, f1: 11, ng: 26, tr: 40, tg: 40 };
const HORSE_D = { scale: 1.08, h: 1.12, bl: .74, w: .155, fz: .50, hz: .56, ly: -.08, l1: .48, l2: .42, ny: .14, nz: .62, nl: .66, ty: .14, hip: 2, kn: 5, g0: 4.5, g1: 7.5, f0: 1.7, f1: 8.2, ng: 22, tr: 14, tg: 50 };
const DEER_D = { scale: 1.02, h: 1.06, bl: .66, w: .115, fz: .42, hz: .50, ly: -.06, l1: .48, l2: .39, ny: .12, nz: .54, nl: .62, ty: .12, hip: 2, kn: 5, g0: 4, g1: 7, f0: 1.9, f1: 8.6, ng: 14, tr: 40, tg: 30 };
const slab = (a, b, z0, z1, y0, y1, sx, c, mr) => { const g = new THREE.CylinderGeometry(b, a, 1, 9), l = Math.hypot(z1 - z0, y1 - y0); return [g, c, [0, (y0 + y1) / 2, (z0 + z1) / 2], [Math.atan2(z1 - z0, y1 - y0) / DEG, 0, 0], [sx, l, 1], mr]; };
function buildWolf() {
  if (MD.wolf) { const q = new Quad(WOLF_D, {}, actorMat({ rim: .5, flat: false, grain: .35 })); dress(q, 'wolf'); return q; }
  const A = '#5c5a55', B = '#3a3936', C = '#8b867a', E = [.5, 0, 3], q = [.95, 0, 0], leg = [[Gm.limb(.075, .045, .32, 6), A, Z3, Z3, 1, q]], sh = [[Gm.limb(.042, .028, .32, 6), B, Z3, Z3, 1, q], [Gm.box(.06, .04, .11), B, [0, -.32, .03]]];
  const p = { body: [slab(.19, .15, -.42, .1, .0, .0, .82, A, q), slab(.17, .20, .05, .42, .0, .03, .86, A, q)], neck: [slab(.17, .11, -.05, .02, -.02, .3, .8, A, q)], head: [[Gm.sph(.115, 8, 6), A, [0, .02, .03], Z3, [.9, .88, 1.15], q], [Gm.box(.09, .075, .19), C, [0, -.02, .18], [6, 0, 0], 1, q], [Gm.box(.075, .035, .15), B, [0, -.075, .15], [16, 0, 0], 1, q], [Gm.sph(.02, 5, 4), '#111', [0, .01, .275]], [Gm.cone(.045, .13, 4), B, [.065, .13, -.02], [-10, 0, -10], 1, q], [Gm.cone(.045, .13, 4), B, [-.065, .13, -.02], [-10, 0, 10], 1, q], [Gm.sph(.017, 5, 4), '#9ff2e0', [.055, .045, .115], Z3, 1, E], [Gm.sph(.017, 5, 4), '#9ff2e0', [-.055, .045, .115], Z3, 1, E]], tail: [[Gm.limb(.05, .02, .42, 6), B, Z3, Z3, 1, q], [Gm.ico(.075), A, [0, -.2, 0], Z3, [.8, 2, .8], q]], FL: leg, FR: leg, HL: leg, HR: leg, FL2: sh, FR2: sh, HL2: sh, HR2: sh };
  for (let i = 0; i < 22; i++) { const z = .42 - i * .036, h = .16 + .07 * Math.sin(i * 1.7); p.body.push([Gm.cone(.05, h, 4), i % 2 ? B : A, [(i % 3 - 1) * .05, .16 + (i < 7 ? .05 : 0), z], [-55, 0, (i % 3 - 1) * -18], 1, q]); }
  return new Quad(WOLF_D, Object.assign(p, {}), actorMat({ rim: .5 }));
}
const horseGeo = {};
function buildHorse(o = {}) {
  if (MD.horse) { const w = o.wild, q = new Quad(HORSE_D, {}, actorMat({ rim: w ? .35 : .6, ghost: w ? 0 : .42, flat: false, grain: .4 })), c = [o.A || '#93a59c', o.B || '#54706b', o.M || '#a9e6da']; dress(q, 'horse', horseGeo[c] ??= tinted('horse', c)); if (!w) dress(q, 'tack'); return q; }
  const { A = '#93a59c', B = '#54706b', M = '#a9e6da', wild } = o, q = wild ? [.62, 0, 0] : [.7, 0, .03], g = wild ? [.85, 0, 0] : [.6, 0, .38], EY = wild ? [.2, 0, 0] : [.3, 0, 3], leg = [[Gm.limb(.115, .07, .5, 7), A, Z3, Z3, 1, q]], hl = [[Gm.limb(.16, .075, .5, 7), A, [0, .04, 0], Z3, 1, q]], sh = [[Gm.limb(.06, .042, .5, 7), B, Z3, Z3, 1, q], [Gm.cyl(.05, .075, .1, 7), '#2e4a48', [0, -.52, .015]], [Gm.ico(.065), M, [0, -.42, -.03], Z3, [1, 1.4, 1], g]];
  const p = { body: [slab(.30, .27, -.62, .02, .02, -.01, .84, A, q), slab(.27, .29, 0, .58, -.01, .03, .82, A, q), [Gm.sph(.29, 9, 7), A, [0, .03, -.58], Z3, [.84, .98, .9], q], [Gm.sph(.26, 9, 7), A, [0, .03, .54], Z3, [.86, 1.06, .8], q], /* eyer ve keçe */[Gm.cyl(.31, .31, .56, 10, true), '#8e1f1c', [0, .01, -.02], [90, 0, 0], [.90, 1, 1.02], CLOTH], [Gm.cyl(.313, .313, .06, 10, true), '#d9c9a0', [0, .01, .22], [90, 0, 0], [.90, 1, 1.02], CLOTH], [Gm.cyl(.313, .313, .06, 10, true), '#d9c9a0', [0, .01, -.26], [90, 0, 0], [.90, 1, 1.02], CLOTH], [Gm.box(.28, .1, .4), '#33261d', [0, .31, -.02]], [Gm.box(.2, .18, .06), '#33261d', [0, .38, .18], [-14, 0, 0]], [Gm.box(.26, .16, .06), '#33261d', [0, .37, -.22], [16, 0, 0]]], neck: [slab(.21, .125, -.1, .1, -.12, .62, .62, A, q)], head: [[Gm.sph(.13, 8, 7), A, [0, .02, .02], Z3, [.74, 1, 1], q], slab(.115, .075, .02, .36, .02, -.2, .78, A, q), [Gm.sph(.078, 7, 6), B, [0, -.21, .37], Z3, [.82, .9, .9], q], [Gm.cone(.038, .15, 5), A, [.06, .15, -.02], [-6, 0, -8], 1, q], [Gm.cone(.038, .15, 5), A, [-.06, .15, -.02], [-6, 0, 8], 1, q], [Gm.sph(.022, 6, 5), wild ? '#0d0a08' : M, [.088, .03, .09], Z3, 1, EY], [Gm.sph(.022, 6, 5), wild ? '#0d0a08' : M, [-.088, .03, .09], Z3, 1, EY], [Gm.tor(.098, .012, 4, 12), '#8e1f1c', [0, -.10, .20], [-32, 0, 0], [.85, 1, 1], CLOTH]], tail: [], FL: leg, FR: leg, HL: hl, HR: hl, FL2: sh, FR2: sh, HL2: sh, HR2: sh };
  for (let i = 0; i < 12; i++) p.tail.push([Gm.limb(.05 - i * .002, .012, .75 + (i % 4) * .08, 5), M, [(i % 4 - 1.5) * .022, 0, (i % 3) * .02], [i % 3 * 5, 0, (i % 4 - 1.5) * 6], 1, g]);
  for (let i = 0; i < 15; i++) { const t = i / 14; p.neck.push([Gm.box(.03, .26, .1), M, [(i % 2 ? .06 : -.015), lerp(-.02, .66, t), lerp(-.21, -.03, t)], [-32 + i % 3 * 8, 0, i % 2 ? 26 : 5], 1, g]); }
  if (wild) { p.body.splice(4, 6); p.head.pop(); }
  return new Quad(HORSE_D, p, actorMat({ rim: wild ? .35 : .6, ghost: wild ? 0 : .42 }));
}
/* ak geyik: ince bacak, çatallı boynuz */
function buildDeer() {
  if (MD.deer) { const q = new Quad(DEER_D, {}, actorMat({ rim: .7, ghost: .10, flat: false, grain: .3 })); dress(q, 'deer'); return q; }
  const A = '#d9dcd0', B = '#a9b0a4', C = '#f6f4ea', H = '#c9b488', q = [.75, 0, 0], leg = [[Gm.limb(.082, .042, .5, 8), A, Z3, Z3, 1, q], [Gm.sph(.098, 8, 7), A, [0, .02, 0], Z3, [.8, 1.25, 1.1], q], [Gm.sph(.046, 6, 5), A, [0, -.5, 0], Z3, 1, q]], hl = [[Gm.limb(.115, .05, .5, 8), A, [0, .02, 0], Z3, 1, q], [Gm.sph(.14, 8, 7), A, [0, .03, .01], Z3, [.72, 1.25, 1.12], q], [Gm.sph(.054, 6, 5), A, [0, -.48, 0], Z3, 1, q]], sh = [[Gm.limb(.036, .026, .5, 6), B, Z3, Z3, 1, q], [Gm.cone(.04, .08, 5), '#3a3a34', [0, -.52, .015], [180, 0, 0]]];
  const p = { body: [slab(.21, .19, -.56, .02, .03, 0, .82, A, q), slab(.19, .22, 0, .50, 0, .02, .84, A, q), [Gm.sph(.205, 9, 7), A, [0, .04, -.54], Z3, [.84, .98, .9], q], [Gm.sph(.2, 9, 7), A, [0, .03, .47], Z3, [.84, 1.1, .8], q], [Gm.sph(.1, 7, 6), C, [0, .02, -.70], Z3, [.9, 1.2, .5], q]], neck: [[Gm.sph(.165, 9, 7), A, [0, -.03, -.02], Z3, [.92, 1.1, 1.1], q], slab(.145, .08, -.08, .08, -.10, .60, .74, A, q), [Gm.cone(.075, .26, 6), C, [0, .06, .10], [172, 0, 0], [.9, 1, .7], q]], head: [[Gm.sph(.092, 8, 7), A, [0, .02, .02], Z3, [.80, 1, 1.1], q], slab(.078, .042, .02, .27, .02, -.13, .82, A, q), [Gm.sph(.034, 6, 5), '#26221c', [0, -.13, .285], Z3, [1, .8, .8]], [Gm.sph(.018, 6, 5), '#7ff0de', [.066, .035, .06], Z3, 1, [.3, 0, 2.4]], [Gm.sph(.018, 6, 5), '#7ff0de', [-.066, .035, .06], Z3, 1, [.3, 0, 2.4]]], tail: [[Gm.limb(.05, .02, .2, 6), C, Z3, Z3, 1, q]], FL: leg, FR: leg, HL: hl, HR: hl, FL2: sh, FR2: sh, HL2: sh, HR2: sh };
  for (const s of [1, -1]) { p.head.push([Gm.cone(.036, .17, 5), A, [s * .13, .07, -.03], [-10, 0, -s * 72], [1, 1, .5], q]); const rod = (a, b, r) => { const d = new V3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length(), u = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d.normalize())); p.head.push([Gm.cyl(r * .62, r, l * 1.05, 6), H, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [u.x / DEG, u.y / DEG, u.z / DEG], 1, [.6, 0, .22]]); };
    const P = [[.035, .09, -.02], [.13, .27, -.10], [.27, .44, -.14], [.33, .66, -.08], [.27, .86, .02]].map(v => [v[0] * s, v[1], v[2]]); for (let i = 1; i < P.length; i++) rod(P[i - 1], P[i], .023 - i * .003); rod(P[0], [s * .07, .23, .14], .015); rod(P[1], [s * .14, .42, .09], .015); rod(P[2], [s * .42, .56, -.02], .014); rod(P[3], [s * .47, .80, -.10], .012); rod(P[3], [s * .22, .74, -.24], .011); }
  return new Quad(DEER_D, p, actorMat({ rim: .7, ghost: .10 }));
}

/* ---------- Pelerin ve tuğ kılı: Verlet kumaş ---------- */
class Cloth {
  constructor(scene, anchor, pts, rows, len, color, o = {}) {
    this.a = anchor; this.l = pts.map(p => new V3(...p)); this.c = pts.length; this.r = rows; this.seg = len / (rows - 1); this.o = o; const n = this.n = this.c * rows; this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.w = []; this.ready = false; this.t = new V3(); this.iv = new THREE.Matrix4();
    /* benzetim kaba ağda yürür, çizilen ağ onun Catmull-Rom ile sıklaştırılmış ve kıvrım verilmiş hâlidir */
    const su = this.su = o.hem ? 6 : 1, sv = this.sv = o.hem ? 3 : 1, C = this.C = (this.c - 1) * su + 1, K = this.K = (rows - 1) * sv + 1, N = C * K, col = new Float32Array(N * 3), ix = [], A = new THREE.Color(color), B = new THREE.Color(o.hem || color), Y = new THREE.Color(o.trim || color), t = new THREE.Color(); this.v = new Float32Array(N * 3);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.v, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    for (let r = 0; r < K; r++) for (let c = 0; c < C; c++) {
      const u = c / (C - 1), v = r / (K - 1), i = r * C + c; t.copy(A).lerp(B, o.hem ? sstep(.45, 1, v) * .75 : 0);
      if (o.trim) { const e = Math.min(u, 1 - u) * (C - 1), b = (1 - v) * (K - 1); if (e < .5 || b < .5) t.copy(Y).multiplyScalar(.8); else if (b > 1.5 && b < 4.5 && ((c + (b | 0)) % 4 === 0 || (c - (b | 0) + 40) % 4 === 0)) t.copy(Y); }
      t.multiplyScalar(1 + .22 * Math.cos(u * TAU * 3.5 + .6) * (.25 + .75 * v) + .10 * (hash2(c, r) - .5)); col.set([t.r, t.g, t.b], i * 3); if (r && c) ix.push(i, i - 1, i - C, i - 1, i - C - 1, i - C);
    } g.setIndex(ix); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .95, envMapIntensity: .9 })); this.m.frustumCulled = false; this.m.castShadow = true; scene.add(this.m);
  }
  step(dt, yaw, body) {
    const { p, q, c, r, seg, t, o } = this, T = WIND.value; for (let i = 0; i < c; i++) { t.copy(this.l[i]); this.a.localToWorld(t); (this.w[i] ??= [0, 0, 0]); this.w[i][0] = t.x; this.w[i][1] = t.y; this.w[i][2] = t.z; }
    const far = Math.abs(p[0] - this.w[0][0]) + Math.abs(p[2] - this.w[0][2]) > 4;
    if (!this.ready || far) { for (let k = 0; k < r; k++) for (let i = 0; i < c; i++) { const j = (k * c + i) * 3; for (let a = 0; a < 3; a++) p[j + a] = q[j + a] = this.w[i][a] - (a === 1 ? k * seg : 0); } this.ready = true; }
    const h = Math.min(dt, .033), dr = Math.pow(o.drag || .06, h), gu = .5 + .5 * Math.sin(T * .8) * Math.sin(T * .37 + 1), wx = (1.6 + 3.4 * gu) * (o.wind || 1), sn = Math.sin(yaw), cs = Math.cos(yaw);
    for (let k = 1; k < r; k++) for (let i = 0; i < c; i++) { const j = (k * c + i) * 3; const vx = (p[j] - q[j]) * dr, vy = (p[j + 1] - q[j + 1]) * dr, vz = (p[j + 2] - q[j + 2]) * dr; q[j] = p[j]; q[j + 1] = p[j + 1]; q[j + 2] = p[j + 2]; const fl = Math.sin(T * 6 + k * .9 + i * 1.3) * 1.6 * gu; p[j] += vx + (wx + fl) * h * h; p[j + 1] += vy - 11 * h * h; p[j + 2] += vz + (wx * .3 + fl) * h * h; }
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < c; i++) { const j = i * 3; p[j] = this.w[i][0]; p[j + 1] = this.w[i][1]; p[j + 2] = this.w[i][2]; }
      const link = (a, b, L) => { const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], l = Math.hypot(x, y, z) || 1e-4, f = (l - L) / l * .5; p[a] += x * f; p[a + 1] += y * f; p[a + 2] += z * f; p[b] -= x * f; p[b + 1] -= y * f; p[b + 2] -= z * f; };
      for (let k = 1; k < r; k++) for (let i = 0; i < c; i++) { const j = (k * c + i) * 3; link(j - c * 3, j, seg); if (i) link(j - 3, j, (o.wd || .1) * (1 + k * (o.flare || .06))); }
      if (body) for (let k = 1; k < r; k++) for (let i = 0; i < c; i++) { const j = (k * c + i) * 3, x = p[j] - body.x, z = p[j + 2] - body.z, bz = x * sn + z * cs, lim = -(o.back || .17) - (o.out || .012) * k; if (bz > lim) { const d = lim - bz; p[j] += sn * d; p[j + 2] += cs * d; } if (p[j + 1] < body.y + .04) p[j + 1] = body.y + .04; }
    }
    this.skin(); this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  }
  skin() {
    const { p, v, c, r, su, sv, C, K, o } = this; if (su === 1) { v.set(p); return; }
    const cr = (a, b, d, e, t) => .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t), g = (k, i, a) => p[(Math.min(r - 1, Math.max(0, k)) * c + Math.min(c - 1, Math.max(0, i))) * 3 + a], T = WIND.value;
    for (let y = 0; y < K; y++) { const k = Math.min(r - 2, Math.floor(y / sv)), tv = y / sv - k; for (let x = 0; x < C; x++) { const i = Math.min(c - 2, Math.floor(x / su)), tu = x / su - i, j = (y * C + x) * 3; for (let a = 0; a < 3; a++) { const h = m => cr(g(m, i - 1, a), g(m, i, a), g(m, i + 1, a), g(m, i + 2, a), tu); v[j + a] = cr(h(k - 1), h(k), h(k + 1), h(k + 2), tv); } } }
    /* kıvrımlar: yüzey normali boyunca, etekte daha derin */
    const f = o.fold || .026; for (let y = 0; y < K; y++) { const w = y / (K - 1), am = f * (.22 + .78 * w); for (let x = 0; x < C; x++) { const j = (y * C + x) * 3, l = (y * C + Math.max(0, x - 1)) * 3, q = (y * C + Math.min(C - 1, x + 1)) * 3, e = (Math.max(0, y - 1) * C + x) * 3, d = (Math.min(K - 1, y + 1) * C + x) * 3; const ax = p3(v, q, l, 0), ay = p3(v, q, l, 1), az = p3(v, q, l, 2), bx = p3(v, d, e, 0), by = p3(v, d, e, 1), bz = p3(v, d, e, 2); let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const m = 1 / (Math.hypot(nx, ny, nz) || 1), s = am * Math.cos(x / (C - 1) * TAU * 3.5 + .6 + .25 * Math.sin(T * 1.3 + w * 3)) * m; FN[j] = nx * s; FN[j + 1] = ny * s; FN[j + 2] = nz * s; } }
    for (let j = 0; j < C * K * 3; j++) v[j] += FN[j];
  }
}
const FN = new Float32Array(4000), p3 = (v, a, b, k) => v[a + k] - v[b + k];

/* ---------- Silah izi ---------- */
class Trail {
  constructor(scene, hex, n = 16, k = 1.5) {
    this.n = n; this.k = 0; this.b = []; this.f = new Float32Array(n * 6); this.al = new Float32Array(n * 2); const g = this.g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(this.f, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('al', new THREE.BufferAttribute(this.al, 1).setUsage(THREE.DynamicDrawUsage)); for (let i = 1; i < n; i++) { const a = i * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(hex) }, k: { value: k } }, vertexShader: 'attribute float al;varying float a;void main(){a=al;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float a;uniform vec3 c;uniform float k;void main(){gl_FragColor=vec4(c*a*a*k,1.);}' })); this.m.frustumCulled = false; scene.add(this.m); this.v = new V3(); this.w = new V3();
  }
  step(dt, on, rig) {
    this.b.forEach(e => e.l -= dt * 5.5); while (this.b.length && this.b[this.b.length - 1].l <= 0) this.b.pop();
    if (on) { rig.tip.getWorldPosition(this.v); rig.hilt.getWorldPosition(this.w); this.b.unshift({ l: 1, p: [this.w.x, this.w.y, this.w.z, this.v.x, this.v.y, this.v.z] }); if (this.b.length > this.n) this.b.pop(); }
    this.m.visible = this.b.length > 1; if (!this.m.visible) return; for (let i = 0; i < this.n; i++) { const e = this.b[Math.min(i, this.b.length - 1)]; this.f.set(e.p, i * 6); const a = i < this.b.length ? e.l : 0; this.al[i * 2] = 0; this.al[i * 2 + 1] = a; } this.g.attributes.position.needsUpdate = this.g.attributes.al.needsUpdate = true;
  }
}
