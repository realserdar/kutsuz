'use strict';
/* Harita: keçe üstüne işlenmiş ova. Yalnız gezilen yer görünür; sis 56×56 hücre olarak kayıtta durur. */

const HR = {
  R: 140, N: 56, z: 1, cx: 0, cz: 30, sel: null, fog: null, dirty: true,
  /* ---------- sis ---------- */
  load() { const n = this.N * this.N; this.fog = new Uint8Array(n); const s = save.fog || ''; for (let i = 0; i < s.length; i++) { const v = parseInt(s[i], 16) || 0; for (let k = 0; k < 4; k++) if (v >> k & 1) this.fog[i * 4 + k] = 1; } if (!s) { save.lit.forEach(id => { const h = HEARTHS.find(q => q.id === id); if (h) this.reveal(h.x, h.z, 34); }); if (save.boss) this.reveal(ARENA.x, ARENA.z, 34); } this.mask = null; },
  pack() { let s = ''; for (let i = 0; i < this.fog.length; i += 4) s += (this.fog[i] | this.fog[i + 1] << 1 | this.fog[i + 2] << 2 | this.fog[i + 3] << 3).toString(16); save.fog = s; },
  reveal(x, z, r = 25) { if (!this.fog) this.load(); const { R, N } = this, c = 2 * R / N; let ch = false; const i0 = Math.floor((x - r + R) / c), i1 = Math.floor((x + r + R) / c), j0 = Math.floor((z - r + R) / c), j1 = Math.floor((z + r + R) / c); for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) { const k = j * N + i; if (!this.fog[k] && Math.hypot(-R + (i + .5) * c - x, -R + (j + .5) * c - z) < r) { this.fog[k] = 1; ch = true; } } if (ch) { this.mask = null; this.pack(); } return ch; },
  seen(x, z) { const { R, N } = this, c = 2 * R / N, i = Math.floor((x + R) / c), j = Math.floor((z + R) / c); return i >= 0 && j >= 0 && i < N && j < N && !!this.fog[j * N + i]; },
  part() { let a = 0, b = 0; const { R, N } = this, c = 2 * R / N; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (Math.hypot(-R + (i + .5) * c, -R + (j + .5) * c) < 132) { b++; a += this.fog[j * N + i]; } return Math.min(100, Math.round(a / b * 100)); },

  /* ---------- keçe ---------- */
  build() {
    const Q = 400, K = 4, S = this.S = 1600, R = this.R, H = new Float32Array(Q * Q), W2 = 2 * R / Q, mk = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c; }; for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) H[j * Q + i] = groundY(-R + (i + .5) * W2, -R + (j + .5) * W2);
    const lo = mk(Q), l = lo.getContext('2d'), im = l.createImageData(Q, Q), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), CR = [231, 214, 174], OC = [203, 160, 96], GR = [150, 148, 96], RK = [118, 122, 112], SN = [240, 238, 226], WT = [42, 122, 126], WD = [22, 82, 90];
    for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) {
      const x = -R + (i + .5) * W2, z = -R + (j + .5) * W2, k = j * Q + i, h = H[k], a = H[j * Q + Math.min(Q - 1, i + 1)] - H[j * Q + Math.max(0, i - 1)], b = H[Math.min(Q - 1, j + 1) * Q + i] - H[Math.max(0, j - 1) * Q + i], s = clamp(-(a * .55 + b * .75) / W2 * 1.25, -1, 1), rr = Math.hypot(x, z), sl = Math.hypot(a, b) / W2;
      let c = mix(CR, OC, clamp(fbm(x * .035 + 9, z * .035, 3) * 1.5 - .45) * .7); c = mix(c, GR, (1 - sstep(POND.r + 1, POND.r + 17, Math.hypot(x - POND.x, z - POND.z))) * .65); c = mix(c, RK, sstep(.9, 2.2, sl) * .8); c = mix(c, SN, sstep(20, 34, h) * sstep(128, 140, rr));
      const pd = Math.hypot(x - POND.x, z - POND.z); if (h < POND.y && pd < POND.r + 6) c = mix(WT, WD, clamp((POND.y - h) * 1.3)); else c = mix(c, s > 0 ? [255, 246, 214] : [74, 48, 30], Math.abs(s) * (s > 0 ? .42 : .50));
      const da = Math.hypot(x - ARENA.x, z - ARENA.z); if (da < ARENA.r) c = mix(c, [150, 104, 72], .45); const o = k * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255;
    }
    l.putImageData(im, 0, 0); const B = this.base = mk(S), g = B.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(lo, 0, 0, S, S); const P = (x, z) => [(x + R) / (2 * R) * S, (z + R) / (2 * R) * S], u = S / (2 * R);
    /* eş yükselti dikişleri */
    g.lineWidth = 1.5; g.lineCap = 'round'; for (let lv = -6.3; lv < 34; lv += lv < 12 ? 1.05 : 2.6) { g.strokeStyle = lv > 12 ? 'rgba(48,38,30,.34)' : 'rgba(92,58,30,.25)'; g.beginPath(); for (let j = 0; j < Q - 1; j++) for (let i = 0; i < Q - 1; i++) { const a = H[j * Q + i] - lv, b = H[j * Q + i + 1] - lv, c = H[(j + 1) * Q + i + 1] - lv, d = H[(j + 1) * Q + i] - lv, E = []; if (a * b < 0) E.push([i + a / (a - b), j]); if (b * c < 0) E.push([i + 1, j + b / (b - c)]); if (c * d < 0) E.push([i + 1 - c / (c - d), j + 1]); if (d * a < 0) E.push([i, j + 1 - d / (d - a)]); if (E.length === 2) { g.moveTo((E[0][0] + .5) * K, (E[0][1] + .5) * K); g.lineTo((E[1][0] + .5) * K, (E[1][1] + .5) * K); } } g.stroke(); }
    /* yol: kırmızı aplike, krem dikiş */
    const road = pts => { const q = pts.map(p => P(...p)); g.beginPath(); g.moveTo(...q[0]); for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(...q[i], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); g.lineTo(...q[q.length - 1]); }; g.lineJoin = 'round';
    for (const p of [PATH, [[5, 21], [22, 21], [42, 19]]]) { road(p); g.strokeStyle = 'rgba(40,20,14,.35)'; g.lineWidth = 2.5 * u; g.stroke(); road(p); g.strokeStyle = '#a3271f'; g.lineWidth = 1.7 * u; g.stroke(); road(p); g.setLineDash([1.5 * u, 1.2 * u]); g.strokeStyle = '#f0d9a4'; g.lineWidth = .36 * u; g.stroke(); g.setLineDash([]); }
    /* göl kıyısı, ağıl halkası */
    { const [x, y] = P(ARENA.x, ARENA.z); g.strokeStyle = '#4a2c20'; g.lineWidth = 1.3 * u; g.setLineDash([2.6 * u, 1.5 * u]); g.beginPath(); g.arc(x, y, ARENA.r * u, 0, TAU); g.stroke(); g.setLineDash([]); }
    /* dikili taşlar */
    for (const c of W.cols) { if (c.h < 1 || c.r > 1.6 || Math.hypot(c.x - 58, c.z - 14) < 14 || Math.hypot(c.x - ARENA.x, c.z - ARENA.z) < ARENA.r + 4) continue; const [a, b] = P(c.x, c.z); g.save(); g.translate(a, b); g.scale(1.75, 1.75); const x = 0, y = 0; g.fillStyle = 'rgba(40,28,20,.35)'; g.beginPath(); g.ellipse(1.8, 1.2, 4, 2.2, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(40,28,20,.75)'; g.lineWidth = 1.1; g.fillStyle = '#b9b7a6'; g.beginPath(); g.moveTo(x - 2.6, y + 1.5); g.lineTo(x - 2.1, y - 6); g.quadraticCurveTo(x, y - 9, x + 2.1, y - 6); g.lineTo(x + 2.6, y + 1.5); g.closePath(); g.fill(); g.stroke(); g.restore(); }
    /* keçe lifi */
    const Rn = seeded(5); for (let i = 0; i < 15000; i++) { const x = Rn() * S, y = Rn() * S, a = Rn() * TAU, ln = 5 + Rn() * 14, d = Rn() < .5; g.strokeStyle = d ? `rgba(60,38,22,${.05 + Rn() * .08})` : `rgba(255,248,225,${.06 + Rn() * .10})`; g.lineWidth = .8 + Rn() * .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * ln * .5 + Rn() * 5, y + Math.sin(a) * ln * .5 + Rn() * 5, x + Math.cos(a) * ln, y + Math.sin(a) * ln); g.stroke(); }
    /* gezilmemiş yerin koyu keçesi */
    const D = this.dark = mk(512), d = D.getContext('2d'); d.fillStyle = '#0c2f36'; d.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { const x = Rn() * 512, y = Rn() * 512, a = Rn() * TAU, ln = 5 + Rn() * 14; d.strokeStyle = Rn() < .5 ? `rgba(4,20,24,${.1 + Rn() * .2})` : `rgba(90,150,150,${.03 + Rn() * .06})`; d.lineWidth = .8 + Rn(); for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) { if (x + ox < -20 || x + ox > 532 || y + oy < -20 || y + oy > 532) continue; d.beginPath(); d.moveTo(x + ox, y + oy); d.lineTo(x + ox + Math.cos(a) * ln, y + oy + Math.sin(a) * ln); d.stroke(); } }
  },
  /* sis hücrelerinden yırtık kenarlı görünür parça çıkarır */
  cut() {
    const Q = 400, N = this.N, m = document.createElement('canvas'); m.width = m.height = Q; const g = m.getContext('2d'), im = g.createImageData(Q, Q), hm = g.createImageData(Q, Q), F = this.fog, at = (i, j) => i < 0 || j < 0 || i >= N || j >= N ? 0 : F[j * N + i]; this.nz ??= Float32Array.from({ length: Q * Q }, (_, k) => (fbm(k % Q * .085, Math.floor(k / Q) * .085, 3) - .5) * .75);
    for (let j = 0; j < Q; j++) for (let i = 0; i < Q; i++) { const u = (i + .5) / Q * N - .5, v = (j + .5) / Q * N - .5, a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b, s = lerp(lerp(at(a, b), at(a + 1, b), p), lerp(at(a, b + 1), at(a + 1, b + 1), p), q); const e = s + this.nz[j * Q + i] * (s > .02 && s < .98 ? 1 : 0), o = (j * Q + i) * 4; im.data[o + 3] = 255 * sstep(.44, .56, e); hm.data[o] = 96; hm.data[o + 1] = 26; hm.data[o + 2] = 18; hm.data[o + 3] = 200 * (1 - sstep(.60, .84, e)); }
    g.putImageData(im, 0, 0); const c = this.mask = document.createElement('canvas'); c.width = c.height = this.S; const k = c.getContext('2d'); k.imageSmoothingQuality = 'high'; k.drawImage(m, 0, 0, this.S, this.S); k.globalCompositeOperation = 'source-in'; k.drawImage(this.base, 0, 0); g.putImageData(hm, 0, 0); k.globalCompositeOperation = 'source-atop'; k.drawImage(m, 0, 0, this.S, this.S);
  },

  /* ---------- ekran ---------- */
  open() { if (!['play', 'pause', 'bag'].includes(G.mode) || PL.dead || G.enter) return; G.mapped = true; if (!this.base) this.build(); this.reveal(PL.pos.x, PL.pos.z); if (!this.mask) this.cut(); this.sel = null; this.z = Math.max(1.35, this.fit()); this.cx = PL.pos.x; this.cz = PL.pos.z; this.list(); G.show('map'); this.size(); this.draw(); },
  fit() { const [w, h] = this.view(); return Math.min(w, h) / Math.min(innerWidth, innerHeight); },
  view() { const p = $('mapp').getBoundingClientRect(), wide = innerWidth > 760 || innerWidth > innerHeight; return wide ? [innerWidth - (p.width || 320), innerHeight, p.width || 320, 0] : [innerWidth, innerHeight - (p.height || 260), 0, 0]; },
  size() { const c = $('mapc'), d = Math.min(2, devicePixelRatio || 1); c.width = innerWidth * d; c.height = innerHeight * d; this.d = d; this.dirty = true; },
  scale() { return Math.min(innerWidth, innerHeight) / (2 * this.R) * this.z; },
  org() { const [w, h, ox] = this.view(); return [ox + w / 2, h / 2]; },
  toS(x, z) { const s = this.scale(), [a, b] = this.org(); return [a + (x - this.cx) * s, b + (z - this.cz) * s]; },
  toW(x, y) { const s = this.scale(), [a, b] = this.org(); return [this.cx + (x - a) / s, this.cz + (y - b) / s]; },
  zoom(k, x, y) { const [a, b] = this.toW(x, y); this.z = clamp(this.z * k, .85, 6); const [c, d] = this.toW(x, y); this.cx += a - c; this.cz += b - d; this.hold(); },
  hold() { this.cx = clamp(this.cx, -125, 125); this.cz = clamp(this.cz, -125, 125); this.dirty = true; },
  known(p) { return save.seen.includes(p.id) ? 2 : save.hint.includes(p.id) ? 1 : 0; },
  safe() { return !G.fight && !G.enter && !foes.some(f => f.state === 'atk' || f.state === 'chase' && f.dist < 22); },
  list() {
    const ok = this.safe(), L = HEARTHS.filter(h => save.lit.includes(h.id)); $('mpart').textContent = `Ovanın %${this.part()} kadarını gezdin.`;
    $('mgo').replaceChildren(...L.map(h => { const b = el('button', this.sel === h.id ? 'pri' : '', h.name); b.disabled = !ok; b.onclick = () => this.travel(h); b.onfocus = b.onpointerenter = () => { this.sel = h.id; this.dirty = true; }; return b; }));
    $('mwhy').textContent = !L.length ? 'Yaktığın ocaklar burada çıkar. Aralarında Yel Atı ile bir anda gidersin.' : !ok ? 'Düşman yakınken yola çıkamazsın.' : 'Ocağa dokun, Yel Atı seni götürsün. Orada dinlenmiş olursun.';
    const n = save.arms.length, c = CHARMS.filter(q => owns(q.id)).length, T = [['Üç ocağı yak', save.lit.length === 3, `${save.lit.length}/3`]]; if (this.known(PLACES[4]) || save.spit) T.push(['Kızgın şişi bul', save.spit]); if (this.known(PLACES[2]) || save.got.includes('alp')) T.push(['Kara Alp’i yen', save.got.includes('alp') || owns('tuy')]); T.push(['Tepegöz’ü devir', save.boss], ['Silahları topla', n === 3, `${n}/3`], ['Tılsımları topla', c === CHARMS.length, `${c}/${CHARMS.length}`]);
    $('mgoals').replaceChildren(...T.map(([t, d, k]) => { const l = el('li', d ? 'ok' : '', t); if (k) l.append(el('span', '', k)); return l; })); $('mclr').hidden = !save.mark; $('mhelp').textContent = save.mark ? 'İşaretin pusulada ve ovada ışık sütunu olarak görünür.' : COARSE ? 'Haritada bir yere dokunursan işaret koyarsın.' : 'Haritada bir yere tıklarsan işaret koyarsın. Tekerlek yaklaştırır.';
  },
  travel(h) { if (!this.safe()) return; G.resume(); PL.riding = false; PL.inv = 3; G.fadeTo = 1; Snd.noise(500, 1800, 1, .2, 1.3); Snd.hoof(); G.later(.8, () => { foes.forEach(f => { if (!f.def.boss) f.reset(); }); save.hearth = h.id; PL.spawn(h.x - 1.5, h.z + 1.3, Math.atan2(h.goal[0] - h.x, h.goal[1] - h.z)); UI.hl = PL.hp; G.fadeTo = 0; store(); G.later(.6, () => UI.area(h.name)); }); },
  mark(x, z) { save.mark = x === null ? null : [Math.round(x * 10) / 10, Math.round(z * 10) / 10]; store(); G.sync(); this.list(); this.dirty = true; },
  tap(x, y) {
    for (const h of HEARTHS) if (save.lit.includes(h.id)) { const [a, b] = this.toS(h.x, h.z); if (Math.hypot(a - x, b - y) < 24) { this.sel = h.id; this.list(); this.dirty = true; Snd.tone(420, 520, .08, .05, 'triangle'); return; } }
    if (save.mark) { const [a, b] = this.toS(...save.mark); if (Math.hypot(a - x, b - 12 - y) < 22) { this.mark(null); return; } } const [a, b] = this.toW(x, y); if (Math.hypot(a, b) < 134) { this.mark(a, b); Snd.drum(.3); }
  },
  bind() {
    const c = $('mapc'), P = new Map(); let mv = 0; c.addEventListener('pointerdown', e => { P.set(e.pointerId, [e.clientX, e.clientY]); if (P.size === 1) mv = 0; else mv = 99; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { const o = P.get(e.pointerId); if (!o) return; const n = [e.clientX, e.clientY]; if (P.size === 2) { const q = [...P.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(o[0] - q[0], o[1] - q[1]), b = Math.hypot(n[0] - q[0], n[1] - q[1]); if (a > 10) this.zoom(b / a, (n[0] + q[0]) / 2, (n[1] + q[1]) / 2); } mv += Math.hypot(n[0] - o[0], n[1] - o[1]); if (mv > 7) { const s = this.scale(), k = P.size === 2 ? .5 : 1; this.cx -= (n[0] - o[0]) / s * k; this.cz -= (n[1] - o[1]) / s * k; this.hold(); } P.set(e.pointerId, n); });
    const up = e => { if (P.delete(e.pointerId) && mv <= 7 && e.type === 'pointerup') this.tap(e.clientX, e.clientY); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(-e.deltaY * .0014), e.clientX, e.clientY); }, { passive: false }); addEventListener('resize', () => { if (G.mode === 'map') { this.size(); this.draw(); } });
  },
  glyph(g, k, s, on = true) {
    g.save(); g.scale(s / 24, s / 24); g.lineJoin = g.lineCap = 'round'; const O = () => { g.strokeStyle = '#1d1008'; g.lineWidth = 3.4; g.stroke(); }, F = c => { g.fillStyle = on ? c : '#9d9a86'; g.fill(); }, p = d => new Path2D(d), D = (d, c) => { const q = p(d); g.strokeStyle = '#1d1008'; g.lineWidth = 3.4; g.stroke(q); g.fillStyle = on ? c : '#9d9a86'; g.fill(q); };
    if (k === 'ocak') { D('M-9 9h18l-2-4h-14z', '#6d6a60'); D('M0-13c1 5 7 6 7 13a7 6 0 0 1-14 0c0-4 3-5 3-8 2 1 3 2 3 4 1-3 1-6 1-9z', '#ff8a3c'); if (on) { g.fillStyle = '#ffd98a'; g.fill(p('M0-3c1 3 3 4 3 6a3 3 0 0 1-6 0c0-2 3-3 3-6z')); } }
    else if (k === 'kumbet') { D('M-9 10V-1h18v11z', '#c99a5c'); D('M-10-1h20L0-14z', '#2fa39c'); g.fillStyle = '#1d1008'; g.fill(p('M-3 10V5a3 3 0 0 1 6 0v5z')); }
    else if (k === 'agac') { D('M-2 11V-1h4v12z', '#6b4528'); D('M0-13a8 7 0 0 1 8 9c0 5-4 6-8 6s-8-1-8-6a8 7 0 0 1 8-9z', '#7f8a45'); g.strokeStyle = '#a3271f'; g.lineWidth = 2.2; g.stroke(p('M-4-6v6M1-8v7M5-5v5')); }
    else if (k === 'oba') { D('M-11 9V0h22v9z', '#efe4c8'); D('M-12 1L0-10 12 1z', '#a3271f'); g.fillStyle = '#1d1008'; g.fill(p('M-2.500 9V3h5v6z')); }
    else if (k === 'gol') { g.strokeStyle = '#eafff8'; g.lineWidth = 2.6; g.stroke(p('M-11-4q3-4 6 0t6 0 6 0M-8 3q3-4 6 0t6 0 6 0')); }
    else if (k === 'kurgan') { D('M-13 8Q-9-8 0-8T13 8z', '#b08a45'); D('M-3-6V-14h6v8z', '#c9c3ad'); }
    else if (k === 'agil') { D('M0-12c8 0 11 6 11 11 0 7-5 11-11 11S-11 6-11-1C-11-6-8-12 0-12z', '#c9d2b4'); D('M-6-1Q0-7 6-1 0 5-6-1z', '#d8541f'); g.fillStyle = '#0c0c0a'; g.beginPath(); g.arc(0, -1, 1.700, 0, TAU); g.fill(); }
    else if (k === 'at') { D('M-9 10C-9-1-5-5-2-11l3 3c5 1 9 5 9 9l-4 2-4-2c0 4 3 5 3 9z', '#6b3f24'); }
    else if (k === 'kut') { D('M0-13c1 5 7 6 7 13a7 7 0 0 1-14 0c0-4 3-5 3-8 2 1 3 2 3 4 1-3 1-6 1-9z', '#4fe0cc'); }
    else if (k === 'isaret') { D('M-2 13V-13h4v26z', '#efe4c8'); D('M2-13l13 5-13 6z', '#d23b2c'); }
    g.restore();
  },
  text(g, t, x, y, s, c = '#1d1008', h = '#f1e3bd') { g.font = `600 ${s}px Grenze, Georgia, serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.strokeStyle = h; g.lineWidth = 5; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); },
  draw() {
    const c = $('mapc'), g = c.getContext('2d'), d = this.d; if (!this.mask) this.cut(); g.setTransform(d, 0, 0, d, 0, 0); { const pt = this.pat ??= g.createPattern(this.dark, 'repeat'), s = this.scale() / 2.9, [x, y] = this.toS(0, 0); pt.setTransform(new DOMMatrix([s, 0, 0, s, x, y])); g.fillStyle = pt; g.fillRect(0, 0, innerWidth, innerHeight); }
    const s = this.scale(), [x0, y0] = this.toS(-this.R, -this.R), w = 2 * this.R * s; g.imageSmoothingQuality = 'high'; g.shadowColor = 'rgba(0,10,12,.75)'; g.shadowBlur = 16 * d; g.shadowOffsetY = 5 * d; g.drawImage(this.mask, x0, y0, w, w); g.shadowColor = 'transparent';
    /* yer adları */
    const I = clamp(16 + this.z * 4.5, 20, 36), T = clamp(14 + this.z * 3, 17, 26);
    for (const p of PLACES) { const k = this.known(p); if (!k) continue; const [x, y] = this.toS(p.x, p.z); g.save(); g.translate(x, y); if (k === 1) g.globalAlpha = .85; this.glyph(g, p.ic, I, k === 2); g.restore(); const ly = p.up ? y - I * .72 : y + I * .55 + T; if (k === 2) this.text(g, p.n, x, ly, T); else this.text(g, p.n, x, ly, T * .9, '#d9e6df', '#0a2a30'); }
    for (const h of HEARTHS) { const on = save.lit.includes(h.id); if (!on && !this.seen(h.x, h.z)) continue; const [x, y] = this.toS(h.x, h.z); if (this.sel === h.id) { g.strokeStyle = '#ffd98a'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, I * .8 + 2 * Math.sin(G.t * 5), 0, TAU); g.stroke(); this.text(g, h.name, x, y - I * .95, T, '#7a2a10'); } g.save(); g.translate(x, y); this.glyph(g, 'ocak', I * .92, on); g.restore(); }
    if (save.drop) { const [x, y] = this.toS(save.drop.x, save.drop.z); g.save(); g.translate(x, y + Math.sin(G.t * 4) * 1.5); this.glyph(g, 'kut', I); g.restore(); this.text(g, 'Kutun', x, y - I * .75, T * .9, '#0b5a52'); }
    if (save.mark) { const [x, y] = this.toS(...save.mark); g.save(); g.translate(x, y - I * .5); this.glyph(g, 'isaret', I * 1.1); g.restore(); }
    { const [x, y] = this.toS(PL.pos.x, PL.pos.z), k = .5 + .5 * Math.sin(G.t * 3.2); g.save(); g.translate(x, y); g.fillStyle = `rgba(127,240,222,${.16 + .14 * k})`; g.beginPath(); g.arc(0, 0, 18 + 5 * k, 0, TAU); g.fill(); g.rotate(-PL.yaw + PI); g.beginPath(); g.moveTo(0, -14); g.lineTo(9, 10); g.lineTo(0, 5); g.lineTo(-9, 10); g.closePath(); g.lineJoin = 'round'; g.strokeStyle = '#08262b'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#8ff5e6'; g.fill(); g.restore(); }
    /* yön: kuzeyde Tündük */
    { const [a, b] = this.org(), [w2, h2, ox] = this.view(), x = ox + w2 - 44, y = 52; g.save(); g.translate(x, y); g.fillStyle = '#061d22d9'; g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.fill(); g.strokeStyle = '#e9bd6c'; g.lineWidth = 2.5; g.beginPath(); g.arc(0, 3, 12, 0, TAU); g.stroke(); g.beginPath(); for (const q of [-4, 0, 4]) { g.moveTo(q, 3 - Math.sqrt(144 - q * q)); g.lineTo(q, 3 + Math.sqrt(144 - q * q)); g.moveTo(-Math.sqrt(144 - q * q), 3 + q); g.lineTo(Math.sqrt(144 - q * q), 3 + q); } g.lineWidth = 1.4; g.stroke(); g.fillStyle = '#efe4c8'; g.beginPath(); g.moveTo(0, -24); g.lineTo(6, -13); g.lineTo(-6, -13); g.fill(); g.restore(); }
  },

  /* ---------- pusula ---------- */
  comp() {
    const c = $('cmp'), g = this.cg ??= c.getContext('2d'), w = c.clientWidth, h = 34, d = Math.min(2, devicePixelRatio || 1); if (!w) return; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(52 * d); } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); const P = PL.pos, Y = Cam.yaw + PI, sp = 1.25, X = a => { const q = wrap(Y - a); return Math.abs(q) > sp ? null : w / 2 + q / sp * w / 2; }, fd = x => clamp((1 - Math.abs(x / w * 2 - 1)) * 3.2);
    g.fillStyle = '#04191d8c'; g.fillRect(0, h - 3, w, 2); g.textAlign = 'center'; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = X(a); if (x === null) continue; g.globalAlpha = fd(x); const N = { 0: 'G', 6: 'D', 12: 'K', 18: 'B' }[i]; if (N) { g.font = '600 20px Grenze, serif'; g.lineWidth = 4; g.strokeStyle = '#04191dc0'; g.strokeText(N, x, h - 9); g.fillStyle = N === 'K' ? '#e9bd6c' : '#efe4c8'; g.fillText(N, x, h - 9); } else { g.fillStyle = '#efe4c8b0'; g.fillRect(x - 1, h - (i % 3 ? 8 : 13), 2, i % 3 ? 5 : 10); } }
    const I = []; for (const q of HEARTHS) if (save.lit.includes(q.id)) I.push(['ocak', q.x, q.z, 70]); for (const p of PLACES) if (this.known(p) === 1) I.push([p.ic, p.x, p.z, 999]); if (save.drop) I.push(['kut', save.drop.x, save.drop.z, 999, 1]); if (save.mark) I.push(['isaret', ...save.mark, 999, 1]);
    for (const [k, x, z, m, t] of I) { const l = Math.hypot(x - P.x, z - P.z); if (l > m || l < 2.5) continue; const q = X(Math.atan2(x - P.x, z - P.z)); if (q === null) continue; g.globalAlpha = fd(q); g.save(); g.translate(q, h / 2 - 2); this.glyph(g, k, 21); g.restore(); if (t) { g.font = '700 13px "Alegreya Sans", sans-serif'; g.lineWidth = 3; g.strokeStyle = '#04191d'; const s = Math.round(l) + ' m', y = h + 13; g.strokeText(s, q, y); g.fillStyle = '#efe4c8'; g.fillText(s, q, y); } } g.globalAlpha = 1;
  }
};
