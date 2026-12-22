'use strict';
/* Matematik, gürültü, ses ve girdi. */

const PI = Math.PI, TAU = PI * 2, DEG = PI / 180;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const wrap = a => { a = (a + PI) % TAU; return (a < 0 ? a + TAU : a) - PI; };
const turn = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
const turnMax = (a, b, m) => a + clamp(wrap(b - a), -m, m);
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const seeded = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const vnoise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
};
const fbm = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (; o--;) { s += a * vnoise(x, y); n += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= .5; } return s / n; };
const $ = id => document.getElementById(id);
const COARSE = matchMedia('(pointer:coarse)').matches;
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Ses: tamamı kodla üretilir ---------- */
const Snd = {
  ctx: null, vol: .8, mode: 'calm', next: 0, step: 0, plucks: new Map(),
  init() {
    if (this.ctx) { this.ctx.resume(); return; }
    try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(C.destination);
      this.out = C.createGain(); this.out.gain.value = this.vol; this.out.connect(comp);
      const n = this.nb = C.createBuffer(1, C.sampleRate * 2, C.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      /* yankı */
      const ir = C.createBuffer(2, C.sampleRate * 2.4, C.sampleRate);
      for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3); }
      this.rev = C.createConvolver(); this.rev.buffer = ir; const rg = C.createGain(); rg.gain.value = .5; this.rev.connect(rg); rg.connect(this.out);
      /* rüzgâr */
      const w = C.createBufferSource(); w.buffer = n; w.loop = true;
      const f = C.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .7;
      this.wind = C.createGain(); this.wind.gain.value = .07; w.connect(f); f.connect(this.wind); this.wind.connect(this.out); w.start();
      const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = .09; lg.gain.value = 240; l.connect(lg); lg.connect(f.frequency); l.start();
      /* dem (drone) */
      this.drone = C.createGain(); this.drone.gain.value = 0; const df = C.createBiquadFilter(); df.type = 'lowpass'; df.frequency.value = 260;
      for (const [hz, g] of [[73.4, .5], [73.9, .4], [110, .22], [36.7, .5]]) { const o = C.createOscillator(), og = C.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; og.gain.value = g; o.connect(og); og.connect(df); o.start(); }
      df.connect(this.drone); this.drone.connect(this.out);
      this.next = C.currentTime + 1;
    } catch (e) { this.ctx = null; }
  },
  setVol(v) { this.vol = v; if (this.ctx) this.out.gain.value = v; },
  noise(f, f2, d, g, q = 1, type = 'bandpass', at = 0, wet = 0) {
    const C = this.ctx; if (!C) return; const t = C.currentTime + at;
    const s = C.createBufferSource(); s.buffer = this.nb; s.loop = true; const b = C.createBiquadFilter(); b.type = type; b.Q.value = q;
    b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    const a = C.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + Math.min(.02, d * .2)); a.gain.exponentialRampToValueAtTime(.0008, t + d);
    s.connect(b); b.connect(a); a.connect(this.out); if (wet) a.connect(this.rev); s.start(t, Math.random()); s.stop(t + d + .05);
  },
  tone(f, f2, d, g, type = 'sine', at = 0, wet = 0) {
    const C = this.ctx; if (!C) return; const t = C.currentTime + at;
    const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(10, f2), t + d);
    const a = C.createGain(); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0008, t + d);
    o.connect(a); a.connect(this.out); if (wet) a.connect(this.rev); o.start(t); o.stop(t + d + .05);
  },
  /* kopuz teli: Karplus-Strong */
  pluck(hz, g, at) {
    const C = this.ctx; if (!C) return; let b = this.plucks.get(hz);
    if (!b) {
      const sr = C.sampleRate, n = Math.round(sr / hz), L = Math.floor(sr * 1.8); b = C.createBuffer(1, L, sr); const d = b.getChannelData(0), r = new Float32Array(n);
      for (let i = 0; i < n; i++) r[i] = Math.random() * 2 - 1;
      for (let i = 0, p = 0; i < L; i++) { const q = (p + 1) % n; d[i] = r[p]; r[p] = (r[p] * .52 + r[q] * .48) * .996; p = q; }
      this.plucks.set(hz, b);
    }
    const s = C.createBufferSource(); s.buffer = b; const a = C.createGain(); a.gain.value = g; s.connect(a); a.connect(this.out); a.connect(this.rev); s.start(at);
  },
  /* Sakin: seyrek kopuz. Savaş: 9/8 aksak davul (2+2+2+3). */
  music() {
    const C = this.ctx; if (!C) return;
    const D = 146.83, S = [1, 1.0667, 1.25, 1.3333, 1.5, 1.6, 1.7778, 2];
    this.drone.gain.setTargetAtTime(this.mode === 'boss' ? .085 : this.mode === 'off' ? 0 : .02, C.currentTime, .8);
    while (this.next < C.currentTime + .2) {
      const t = Math.max(this.next, C.currentTime), at = t - C.currentTime;
      if (this.mode === 'boss') {
        const k = this.step % 9, bar = Math.floor(this.step / 9);
        if (k === 0 || k === 4 || k === 6) { this.tone(92, 42, .28, .5, 'sine', at, 1); this.noise(180, 60, .12, .22, 1, 'lowpass', at); }
        if (k === 2 || k === 7 || k === 8) this.noise(1900, 1300, .06, k === 2 ? .12 : .08, 2, 'bandpass', at);
        const m = [0, 3, 1, 0, 4, 3, 2, 1, 0][k] + (bar % 4 === 3 ? 2 : 0);
        if (k % 2 === 0 || k === 7) this.pluck(D / 2 * S[Math.min(7, m)], .2, t);
        this.next = t + .165; this.step++;
      } else if (this.mode === 'calm') {
        const c = this.cur = clamp((this.cur ?? 4) + Math.round(rnd(-2.4, 2.2)), 0, 7);
        this.pluck(D * S[c], .13, t); if (Math.random() < .3) this.pluck(D / 2, .1, t + .02);
        this.next = t + (Math.random() < .28 ? rnd(3.5, 7) : [.32, .48, .96][Math.floor(rnd(3))]);
      } else this.next = t + .5;
    }
  },
  swing(h) { this.noise(h ? 500 : 900, h ? 1500 : 2600, h ? .28 : .18, h ? .3 : .2, 1.4); },
  hit(h) { this.noise(2600, 500, .14, .34, .8); this.tone(h ? 120 : 170, 50, .2, .5); this.noise(5200, 3000, .05, .16, 3); },
  stone() { this.noise(900, 160, .3, .5, .7, 'lowpass', 0, 1); this.tone(90, 40, .25, .5); },
  hurt() { this.tone(150, 60, .24, .55, 'triangle'); this.noise(700, 200, .2, .3); },
  roll() { this.noise(420, 180, .3, .22, .8); },
  step1(g = .05) { this.noise(rnd(300, 480), 150, .08, g, .8, 'lowpass'); },
  hoof() { this.tone(110, 55, .07, .16); this.noise(500, 200, .06, .1, 1, 'lowpass'); },
  drink() { for (let i = 0; i < 3; i++) this.tone(260 + i * 40, 420, .09, .12, 'sine', i * .13); this.tone(520, 780, .5, .08, 'sine', .4, 1); },
  kut() { [587, 740, 880].forEach((f, i) => this.tone(f, f, .5, .05, 'sine', i * .06, 1)); },
  brk() { this.tone(330, 80, .5, .4, 'triangle', 0, 1); this.noise(3200, 400, .4, .4, .8, 'bandpass', 0, 1); },
  slam() { this.tone(80, 26, .7, .9, 'sine', 0, 1); this.noise(420, 50, .7, .7, .6, 'lowpass', 0, 1); },
  roar(d = 1.6) { this.tone(95, 52, d, .4, 'sawtooth', 0, 1); this.tone(71, 40, d, .4, 'square', .05, 1); this.noise(520, 180, d, .5, 1.2, 'bandpass', 0, 1); },
  howl() { this.tone(420, 640, .5, .06, 'triangle', 0, 1); this.tone(640, 400, .8, .06, 'triangle', .5, 1); },
  fire() { this.noise(300, 900, .7, .4, .6, 'bandpass', 0, 1); [294, 370, 440, 587].forEach((f, i) => this.tone(f, f, 1.4, .07, 'triangle', .1 + i * .12, 1)); },
  beam() { this.tone(210, 260, .3, .1, 'sawtooth'); this.noise(1800, 2600, .3, .12, 2); },
  caw() { for (let i = 0; i < 3; i++) { this.noise(1500 + rnd(300), 900, .16, .10, 5, 'bandpass', i * .24 + rnd(.05), 1); this.tone(620, 430, .15, .035, 'sawtooth', i * .24, 1); } },
  eagle(d) { const g = .05 * clamp(1 - d / 90); if (g > .004) { this.tone(2300, 1500, .7, g, 'sine', 0, 1); this.tone(2200, 1300, .6, g * .7, 'sine', .8, 1); } },
  neigh(d) { const g = .10 * clamp(1 - d / 60); if (g < .005) return; for (let i = 0; i < 7; i++) this.tone(980 - i * 85, 760 - i * 70, .13, g, 'sawtooth', i * .09, 1); this.noise(1500, 500, .5, g * .8, 2, 'bandpass', .1, 1); },
  deer() { [880, 1175, 1568].forEach((f, i) => this.tone(f, f * .995, 1.6, .04, 'sine', i * .16, 1)); },
  drum(g) { this.tone(104, 62, .34, .26 * g, 'sine', 0, 1); this.noise(420, 160, .07, .10 * g, 1, 'lowpass'); },
  splash(g = .1) { this.noise(1300, 500, .16, g, .9); this.noise(3200, 1500, .10, g * .5, 1.5); },
  clash() { [1850, 2670, 3410].forEach(f => this.tone(f, f * .97, .35, .05, 'triangle', 0, 1)); this.noise(5200, 2600, .08, .2, 2); },
  death() { [220, 207, 165, 110].forEach((f, i) => this.tone(f, f * .97, 2.6, .12, 'triangle', i * .35, 1)); },
  win() { [294, 370, 440, 587, 740].forEach((f, i) => this.tone(f, f, 3, .1, 'triangle', i * .22, 1)); this.tone(73, 73, 4, .4, 'sine', 0, 1); }
};

/* ---------- Girdi ---------- */
const In = {
  k: {}, mx: 0, my: 0, buf: null, bufT: 0, heavy: false, lockEv: false, useEv: false, sens: 1, locked: false, edge: 0,
  tx: 0, ty: 0, joyId: null, lookId: null, padSprint: false,
  push(a) { this.buf = a; this.bufT = .38; },
  take(...as) { if (this.buf && as.includes(this.buf)) { const b = this.buf; this.buf = null; return b; } return null; },
  axis() {
    const k = this.k; let x = (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0) + this.tx + (this.gx || 0), y = (k.KeyW ? 1 : 0) - (k.KeyS ? 1 : 0) + this.ty + (this.gy || 0);
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } return [x, y, Math.min(1, l)];
  },
  sprint() { return !!(this.k.ShiftLeft || this.k.ShiftRight || this.padSprint || this.touchSprint); },
  clear() { this.k = {}; this.heavy = false; this.buf = null; this.tx = this.ty = 0; this.touchSprint = false; }
};

function bindInput(canvas, G) {
  const playing = () => G.mode === 'play';
  const down = { Space: 'roll', KeyJ: 'light', KeyR: 'drink', KeyF: 'skill', KeyG: 'horse', KeyC: 'quick' };
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input')) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (playing()) { G.pause(); e.preventDefault(); } else if (!e.repeat) G.back(); return; }
    if (e.code === 'KeyM' && !e.repeat && G.mode === 'map' || (e.code === 'KeyI' || e.code === 'KeyB') && !e.repeat && G.mode === 'bag') { G.resume(); return; }
    if (!playing()) { const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; if (d && G.mode !== 'book') { padNav(...d); e.preventDefault(); } if (e.code === 'KeyM' && G.mode === 'bag') HR.open(); if (e.code === 'KeyI' && G.mode === 'map') Bag.open(); return; }
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (e.repeat) return; In.k[e.code] = true;
    if (down[e.code]) In.push(down[e.code]);
    if (e.code === 'KeyK') { In.heavy = true; In.push('heavy'); }
    if (e.code === 'KeyQ' || e.code === 'Tab') In.lockEv = true;
    if (e.code === 'KeyE') In.useEv = true;
    if (e.code === 'KeyM') HR.open(); if (e.code === 'KeyI' || e.code === 'KeyB') Bag.open(); if (e.code === 'KeyX') Bag.cycle();
    { const n = { Digit1: 0, Digit2: 1, Digit3: 2 }[e.code]; if (n !== undefined && save.arms[n]) Bag.wield(save.arms[n]); }
  });
  addEventListener('keyup', e => { In.k[e.code] = false; if (e.code === 'KeyK') In.heavy = false; });
  addEventListener('blur', () => { In.clear(); });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('mousedown', e => {
    if (!playing() || COARSE) return; e.preventDefault();
    if (!In.locked && !In.noLock) G.grab();
    if (e.button === 0) In.push(e.shiftKey && !In.axis()[2] ? 'heavy' : 'light');
    if (e.button === 2) { In.heavy = true; In.push('heavy'); }
    if (e.button === 1) In.lockEv = true;
  });
  addEventListener('mouseup', e => { if (e.button === 2) In.heavy = false; });
  addEventListener('mousemove', e => {
    if (!playing() || COARSE) return;
    In.mx += clamp(e.movementX || 0, -120, 120); In.my += clamp(e.movementY || 0, -120, 120);
    const r = canvas.getBoundingClientRect(), u = (e.clientX - r.left) / r.width;
    In.edge = In.locked ? 0 : u < .06 ? -1 : u > .94 ? 1 : 0;
  });
  document.addEventListener('pointerlockchange', () => {
    const l = document.pointerLockElement === canvas; if (In.locked && !l && playing()) G.pause(); In.locked = l; if (l) In.edge = 0;
  });
  document.addEventListener('pointerlockerror', () => { In.noLock = true; });

  /* dokunmatik */
  const pad = $('joy'), nub = $('nub');
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || !playing()) return;
    if (e.clientX < innerWidth * .45 && In.joyId === null) { In.joyId = e.pointerId; In.jx = e.clientX; In.jy = e.clientY; pad.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;opacity:1`; }
    else if (In.lookId === null) { In.lookId = e.pointerId; In.lx = e.clientX; In.ly = e.clientY; }
  });
  addEventListener('pointermove', e => {
    if (e.pointerId === In.joyId) { let x = (e.clientX - In.jx) / 52, y = (e.clientY - In.jy) / 52; const l = Math.hypot(x, y); In.touchSprint = l > 1.5; if (l > 1) { x /= l; y /= l; } In.tx = x; In.ty = -y; nub.style.transform = `translate(${x * 34}px,${y * 34}px)`; }
    if (e.pointerId === In.lookId) { In.mx += (e.clientX - In.lx) * 2.4; In.my += (e.clientY - In.ly) * 2; In.lx = e.clientX; In.ly = e.clientY; }
  });
  const up = e => { if (e.pointerId === In.joyId) { In.joyId = null; In.tx = In.ty = 0; In.touchSprint = false; pad.style.opacity = 0; } if (e.pointerId === In.lookId) In.lookId = null; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  document.querySelectorAll('#touch button').forEach(b => {
    b.addEventListener('pointerdown', e => { e.preventDefault(); const a = b.dataset.a; if (a === 'lock') In.lockEv = true; else if (a === 'use') In.useEv = true; else if (a === 'pause') G.pause(); else if (a === 'map' || a === 'bag') return; else { if (a === 'heavy') In.heavy = true; In.push(a); } });
    if (b.dataset.a === 'map') b.addEventListener('click', () => HR.open()); if (b.dataset.a === 'bag') b.addEventListener('click', () => Bag.open());
    b.addEventListener('pointerup', () => { In.heavy = false; }); b.addEventListener('pointercancel', () => { In.heavy = false; });
  });
}

/* oyun kolu (standart dizilim) */
const padPrev = [];
function pollPad(G, dt) {
  let p = null; try { p = [...navigator.getGamepads()].find(q => q && q.connected); } catch (e) { return; }
  if (!p) { In.gx = In.gy = 0; return; }
  const dz = v => Math.abs(v) < .16 ? 0 : v, b = p.buttons.map(q => q.pressed), hit = i => b[i] && !padPrev[i];
  if (G.mode === 'play') {
    In.gx = dz(p.axes[0]); In.gy = -dz(p.axes[1]); In.mx += dz(p.axes[2]) * 1100 * dt; In.my += dz(p.axes[3]) * 750 * dt;
    if (hit(5)) In.push('light'); if (hit(7)) { In.heavy = true; In.push('heavy'); } if (padPrev[7] && !b[7]) In.heavy = false;
    if (hit(4)) In.push('skill'); if (hit(2)) In.push('drink'); if (hit(3)) In.push('horse'); if (hit(0)) In.useEv = true; if (hit(11)) In.lockEv = true;
    if (b[1]) { In.padT = (In.padT || 0) + dt; In.padSprint = In.padT > .22; } else { if (padPrev[1] && In.padT < .22) In.push('roll'); In.padT = 0; In.padSprint = false; }
    if (hit(9)) G.pause(); if (hit(8)) HR.open(); if (hit(13)) Bag.open(); if (hit(12)) In.push('quick'); if (hit(15)) Bag.cycle(); if (hit(14)) { const L = save.arms; Bag.wield(L[(L.indexOf(save.arm) + 1) % L.length]); }
  } else if (hit(9) || hit(1)) G.back(); else {
    if (G.mode === 'map') { const x = dz(p.axes[0]), y = dz(p.axes[1]), z = dz(p.axes[3]); if (x || y || z) { HR.cx += x * 90 * dt / HR.z; HR.cz += y * 90 * dt / HR.z; HR.z = clamp(HR.z * (1 - z * dt * 1.6), .85, 6); HR.hold(); } if (hit(2)) HR.mark(HR.cx, HR.cz); }
    if (hit(12)) padNav(0, -1); if (hit(13)) padNav(0, 1); if (hit(14)) padNav(-1, 0); if (hit(15)) padNav(1, 0); if (hit(0) && document.activeElement?.click) document.activeElement.click();
  }
  b.forEach((v, i) => padPrev[i] = v);
}
