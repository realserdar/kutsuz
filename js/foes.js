'use strict';
/* Düşman davranışı: uyku, sezme, kovalama, çevreleme, saldırı, denge kırılması, ölüm. */

const foes = [];
const attackers = () => foes.filter(f => f.state === 'atk' && !f.def.boss).length;
const P_BR = pose(BR);

const ALP = { K: '#1d181a', K2: '#6a1a14', LE: '#1a1412', RD: '#5a1512', IR: '#34373a', MK: '#4a4d4f', HL: '#2c2f31', GD: '#7a6a4a', BL: '#8f8a86', L: 1.12, scale: 1.12, horns: true, eyes: '#ff6a3a' };

class Foe {
  constructor(type, x, z, yaw, i) {
    this.type = type; this.def = FOES[type]; this.home = { x, z, yaw }; this.i = i; this.pos = new V3(); const d = this.def;
    this.rig = type === 'husk' ? buildHusk(false, i + 1) : type === 'spear' ? buildHusk(true, i + 1) : type === 'balbal' ? buildBalbal() : type === 'wolf' ? buildWolf() : type === 'alp' ? buildPlayer(ALP) : buildTepegoz();
    this.base = type === 'balbal' ? pose(BA) : d.boss ? pose(TG) : type === 'alp' ? pose(ST) : pose(HS); this.c = type === 'balbal' ? { hit: 'sHit', brk: 'sBreak', die: 'die' } : d.boss ? { hit: null, brk: 'bBreak', die: 'bDie' } : { hit: 'hHit', brk: 'hBreak', die: 'die' };
    if (d.kind === 'human' && type !== 'balbal') this.trail = new Trail(G.scene, d.boss ? '#d98a4a' : d.duel ? '#e0563a' : '#c8b48c', d.boss ? 20 : d.duel ? 16 : 12, d.boss ? .7 : 1);
    if (d.duel) { const J = this.rig.J, k = 1.12; this.cape = new Cloth(G.scene, J.spine, [[-.20, .47, -.07], [-.10, .49, -.125], [0, .50, -.14], [.10, .49, -.125], [.20, .47, -.07]], 9, 1.12 * k, '#1a1618', { wd: .11, flare: .09, hem: '#4a100e', trim: '#7a1a14', back: .22, out: .036, drag: .05 }); }
    if (type === 'husk' || type === 'spear') this.rig.root.scale.setScalar(.96 + hash2(i, 9) * .12);
    G.scene.add(this.rig.root); this.reset();
  }
  reset() {
    const h = this.home, d = this.def; this.pos.set(h.x, groundY(h.x, h.z), h.z); this.yaw = h.yaw; this.hp = d.hp; this.poise = d.poise; this.t = 0; this.cd = rnd(.2, 1); this.spd = 0; this.ph = rnd(6); this.dead = false; this.gone = false; this.alert = false; this.p2 = false; this.flash = 0; this.dis = 0; this.kx = this.kz = 0; this.air = 0; this.shown = 0; this.pd = 0; this.orbit = rnd() < .5 ? 1 : -1; this.lost = 0; this.eyeLow = false; this.next = null; if (this.cape) this.cape.ready = false;
    this.state = this.type === 'balbal' ? 'sleep' : d.boss ? 'dorm' : 'idle'; this.rig.u.uDis.value = 0; this.rig.root.visible = true; if (this.rig.eyes) this.rig.eyes.forEach(e => e.visible = false); this.place(); this.anim(0, 999); if (d.duel && save.got.includes('alp')) { this.gone = this.dead = true; this.rig.root.visible = false; } if (this.cape) this.cape.m.visible = !this.gone;
  }
  place() { this.pos.y = groundY(this.pos.x, this.pos.z); const r = this.rig.root; r.position.set(this.pos.x, this.pos.y + this.air, this.pos.z); r.rotation.y = this.yaw; }
  get active() { return !this.dead && this.state !== 'sleep' && this.state !== 'dorm'; }
  mid(v) { return v.set(this.pos.x, this.pos.y + this.air + this.def.h * (this.def.boss ? .62 : .62), this.pos.z); }
  go(s) { this.state = s; this.t = 0; }

  hurt(dmg, poise, o = {}) {
    if (this.dead || this.state === 'dorm' || this.state === 'roar') return 0; const d = this.def; let k = 1, tag = '';
    if (this.state === 'sleep') { k = TUNE.crit; tag = 'uyurken'; this.wake(true); poise = 999; }
    else if (this.state === 'brk') { k = d.boss ? TUNE.bossCrit : TUNE.crit; tag = 'ağır yara'; if (!d.boss) this.t = Math.max(this.t, 2.6); }
    if (d.boss && o.eye) { k *= this.state === 'brk' ? 1.15 : TUNE.eye; if (save.spit) k *= TUNE.spit; tag = 'göz'; poise *= 1.6; }
    else if (d.skin && this.state !== 'brk') k *= d.skin;
    const n = Math.round(dmg * k); this.hp -= n; this.flash = 1; this.shown = 5; this.pd += n; this.pdT = 1.6; this.alert = true; this.lost = 0; this.poiseT = 3.5; if (this.state !== 'brk') this.poise -= poise;
    UI.dmg(this, n, tag);
    if (this.hp <= 0) { this.die(); return n; }
    if (this.poise <= 0 && this.state !== 'brk') { this.poise = d.poise; this.go('brk'); this.eyeLow = d.boss; Snd.brk(); G.mo.burst(this.mid(new V3()), 26, ['#fff0c0', '#9ff2e0'], 6, .1, .6, { g: 7 }); G.slow(.12, .16); return n; }
    if (!d.boss && !d.tough && this.type !== 'balbal' && this.state !== 'brk' && !(this.state === 'atk' && this.t > .45 && this.t < this.atk.hits[this.atk.hits.length - 1].t && !o.heavy)) { this.go('hit'); this.kx = o.dx * (o.heavy ? 5 : 2.6); this.kz = o.dz * (o.heavy ? 5 : 2.6); }
    else if (!d.boss && this.state === 'idle') this.go('chase');
    foes.forEach(f => { if (f !== this && !f.dead && f.state === 'idle' && Math.hypot(f.pos.x - this.pos.x, f.pos.z - this.pos.z) < 11) { f.alert = true; f.go('chase'); } });
    return n;
  }
  die() {
    this.dead = true; this.go('dead'); this.eyeLow = false; if (Cam.lock === this) Cam.lock = null; const d = this.def, m = this.mid(new V3());
    for (let i = 0; i < Math.min(90, 14 + d.kut / 60); i++) G.mo.emit(m.x + rnd(-.4, .4), m.y + rnd(-.5, .5), m.z + rnd(-.4, .4), rnd(-2, 2), rnd(1, 4), rnd(-2, 2), i % 3 ? '#6ff0dc' : '#fff2c8', .16, rnd(1.1, 1.9), { drag: 1.5, home: 1 });
    const q = Math.round(d.kut * (has('kese') ? 1.25 : 1)); G.later(.95, () => { save.kut += q; Snd.kut(); UI.kut(q); Bag.loot(this); });
    if (d.boss) G.bossDown(); else if (d.duel) G.duelDown();
  }
  wake(hit) { this.alert = true; Snd.stone(); G.shake(.25); if (this.rig.eyes) this.rig.eyes.forEach(e => e.visible = true); G.du.burst(this.pos, 22, ['#8f8d82', '#a68a4e'], 2.4, .8, 1.3, { up: 1, drag: 2 }); if (!hit) this.go('wake'); }

  start(a) { this.atk = a; this.go('atk'); this.hi = 0; this.fxd = false; this.bt = null; this.done = new Set(); }
  pick(dist) {
    const L = this.def.atks.filter(a => dist >= a.min && dist <= a.max && (!a.p2 || this.p2) && !(a === this.last && this.def.boss && Math.random() < .55)); if (!L.length) return null;
    let s = L.reduce((q, a) => q + a.w, 0) * Math.random(); for (const a of L) { s -= a.w; if (s <= 0) return this.last = a; } return this.last = L[0];
  }

  update(dt) {
    if (this.gone) return; const d = this.def, P = PL.pos, dx = P.x - this.pos.x, dz = P.z - this.pos.z, dist = Math.hypot(dx, dz), to = Math.atan2(dx, dz), off = Math.abs(wrap(to - this.yaw)); this.dist = dist;
    if (dist > 95 && !d.boss) { this.rig.root.visible = false; if (this.cape) this.cape.m.visible = false; return; } this.rig.root.visible = true; if (this.cape) this.cape.m.visible = this.dis < .25;
    this.t += dt * (this.state === 'atk' && this.p2 ? d.duel ? 1.08 : 1.12 : 1); this.flash = damp(this.flash, 0, 14, dt); this.shown -= dt; if ((this.pdT -= dt) < 0) this.pd = 0; if ((this.poiseT -= dt) < 0) this.poise = Math.min(d.poise, this.poise + d.poise * .4 * dt);
    let want = 0, mvA = 0; const see = !PL.dead, sight = d.sight * (1 + TUNE.glow.sight * glow());
    this.pos.x += this.kx * dt; this.pos.z += this.kz * dt; this.kx = damp(this.kx, 0, 7, dt); this.kz = damp(this.kz, 0, 7, dt);
    const S = this.state;
    if (S === 'dead') { if (this.t > (d.boss ? 4 : 1.9)) { this.dis += dt * (d.boss ? .28 : .6); this.rig.u.uDis.value = clamp(this.dis, .001, 1); if (Math.random() < .5) G.mo.emit(this.pos.x + rnd(-1, 1) * d.r, this.pos.y + rnd(.1, .6), this.pos.z + rnd(-1, 1) * d.r, 0, rnd(.5, 1.6), 0, '#6ff0dc', .12, 1); if (this.dis > 1) { this.gone = true; this.rig.root.visible = false; } } }
    else if (S === 'dorm') { }
    else if (S === 'sleep') { if (see && dist < (PL.riding ? 3 : d.sight)) this.wake(); }
    else if (S === 'wake') { this.yaw = turn(this.yaw, to, this.t > .8 ? 3 : 0, dt); if (this.t > 1.6) this.go('chase'); }
    else if (S === 'roar') { this.yaw = turn(this.yaw, to, 2, dt); if (!this.fxd && this.t > .8) { this.fxd = true; Snd.roar(1.8); G.shake(.8); G.wave(this.pos.x, this.pos.z, 16, 18, 0); } if (this.t > 2.6) this.go('chase'); }
    else if (S === 'idle') {
      const wn = Math.sin(this.t * .23 + this.i * 2.1); if (this.type !== 'balbal' && wn > .55) { const hx = this.home.x + Math.cos(this.i + Math.floor(this.t / 14)) * 3.5 - this.pos.x, hz = this.home.z + Math.sin(this.i + Math.floor(this.t / 14)) * 3.5 - this.pos.z; if (Math.hypot(hx, hz) > .5) { this.yaw = turn(this.yaw, Math.atan2(hx, hz), 2, dt); want = d.walk * .7; } }
      if (see && dist < sight && (dist < 4.5 || off < 1.35)) { this.go('chase'); if (this.type === 'wolf') Snd.howl(); if (d.duel) Snd.clash(); foes.forEach(f => { if (f.type === this.type && f.state === 'idle' && Math.hypot(f.pos.x - this.pos.x, f.pos.z - this.pos.z) < 12) f.go('chase'); }); }
    }
    else if (S === 'chase') {
      this.cd -= dt; this.yaw = turn(this.yaw, to, d.boss ? 3.2 : 7, dt); const hd = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
      if (!see || (!d.boss && (hd > (d.duel ? 30 : 46) || dist > 34))) { this.lost += dt; if (this.lost > 1.5 || !see) this.go('back'); } else this.lost = 0;
      const a = this.next || (this.next = this.pick(dist)); const wait = !d.boss && attackers() >= 2; if (d.duel && PL.state === 'drink' && PL.t < .5 && dist > 2.6 && dist < 8.5 && this.cd < .8) { this.start(d.atks[3]); this.next = null; return this.end(dt, 0, 0, S); }
      if (d.duel && (this.ev = (this.ev || 0) - dt) < 0 && PL.state === 'atk' && PL.t < .3 && dist < 3) { this.ev = rnd(.9, 2.2); if (Math.random() < .6) this.hop(); }
      if (a && this.cd <= 0 && !wait && dist <= a.max - (a.max > 5 ? 0 : .35) && dist >= a.min && off < .7) { this.start(a); this.next = null; }
      else {
        if (this.next && (dist > this.next.max || dist < this.next.min) && this.cd <= 0) this.next = null;
        const keep = d.boss ? 5.2 : d.duel ? (this.cd > .25 ? 3.6 : 2.2) : this.type === 'wolf' ? (wait || this.cd > 0 ? 4.6 : 1.7) : this.type === 'spear' ? 3 : wait || this.cd > .3 ? 3.0 : 1.75;
        if (dist > keep + .5) { want = dist > keep + 3 ? d.run : lerp(d.walk, d.run, .5); } else if (dist < keep - .7 && !d.boss) { want = d.walk; mvA = PI; } else if (!d.boss) { want = d.walk * (this.type === 'wolf' ? 1.3 : .75); mvA = this.orbit * PI / 2; if (Math.random() < dt * .3) this.orbit *= -1; }
        if (d.boss && this.cd < -1.4 && !this.next) this.cd = 0;
      }
    }
    else if (S === 'back') { const hx = this.home.x - this.pos.x, hz = this.home.z - this.pos.z; this.yaw = turn(this.yaw, Math.atan2(hx, hz), 4, dt); want = d.walk * 1.4; this.hp = Math.min(d.hp, this.hp + d.hp * .15 * dt); if (Math.hypot(hx, hz) < 1) { this.go('idle'); } if (see && dist < 7) this.go('chase'); }
    else if (S === 'hit') { if (this.t > .5) this.go('chase'); }
    else if (S === 'brk') { if (this.t > (d.boss ? 5.4 : 3.3)) { this.eyeLow = false; this.go('chase'); this.cd = .3; } }
    else if (S === 'atk') this.attack(dt, dist, to);

    if (d.boss && this.active && !this.p2 && this.hp < d.hp * .55 && (this.state === 'chase')) { this.p2 = true; this.go('roar'); this.fxd = false; G.phase2(); }
    if (d.duel && !this.p2 && this.active && this.hp < d.hp * .5) { this.p2 = true; this.hop(); Snd.clash(); UI.pop(this, 'kılıcı alevlendi'); G.mo.burst(this.mid(new V3()), 40, ['#ff5a2a', '#ffb45e'], 5, .13, .9, { drag: 1.5, up: 1 }); }
    this.end(dt, want, mvA, S);
  }
  /* Kara Alp geri sıçrar, ardından uzaktan karşılık verir */
  hop() { const a = Math.atan2(PL.pos.x - this.pos.x, PL.pos.z - this.pos.z), L = this.def.atks; this.kx = -Math.sin(a) * 30; this.kz = -Math.cos(a) * 30; this.next = this.p2 && Math.random() < .7 ? L[4] : L[3]; this.cd = .32; Snd.roll?.(); G.du.burst(this.pos, 10, ['#a89368', '#7d6f55'], 2.4, .6, .9, { drag: 2.5, up: .5, grow: 1.2 }); }
  end(dt, want, mvA, S) {
    const d = this.def; this.spd = damp(this.spd, want, 8, dt); if (this.spd > .05) { const a = this.yaw + mvA; this.pos.x += Math.sin(a) * this.spd * dt; this.pos.z += Math.cos(a) * this.spd * dt; } this.mvA = mvA;
    if (!this.dead && S !== 'sleep' && S !== 'dorm') {
      foes.forEach(f => { if (f === this || f.dead || f.gone) return; const x = this.pos.x - f.pos.x, z = this.pos.z - f.pos.z, l = Math.hypot(x, z), m = d.r + f.def.r + .15; if (l < m && l > .001) { const q = (m - l) * .5; this.pos.x += x / l * q; this.pos.z += z / l * q; } });
      if (!this.air) collide(this.pos, d.r * (d.boss ? .6 : 1), d.boss ? 'boss' : '');
      if (d.boss) { const x = this.pos.x - ARENA.x, z = this.pos.z - ARENA.z, l = Math.hypot(x, z), m = ARENA.r - 4; if (l > m) { this.pos.x = ARENA.x + x / l * m; this.pos.z = ARENA.z + z / l * m; } }
    }
    this.place(); this.anim(dt);
  }

  attack(dt, dist, to) {
    const a = this.atk, t = this.t, d = this.def; if (t < a.track) this.yaw = d.boss ? turnMax(this.yaw, to, 2.6 * dt) : turn(this.yaw, to, 6, dt);
    const [l0, l1, ls] = a.lunge; if (t > l0 && t < l1) { const s = Math.min(ls, Math.max(0, (dist - d.r - .7) / (l1 - l0))); this.pos.x += Math.sin(this.yaw) * s * dt; this.pos.z += Math.cos(this.yaw) * s * dt; }
    this.eyeLow = !!(a.eye && t > a.eye[0] && t < a.eye[1]); this.trailOn = a.hits.some(h => t > h.t - (d.boss ? .22 : .16) && t < h.t + .1);
    if (this.trailOn && !this.sw) { this.sw = true; Snd.swing(d.boss || this.type === 'balbal'); } if (!this.trailOn) this.sw = false;
    if (a.fx === 'leap') {
      if (t > .8 && t < 1.62) { if (!this.bt) { const L = Math.max(0, dist - 3.4); this.bt = [this.pos.x, this.pos.z, this.pos.x + Math.sin(to) * L, this.pos.z + Math.cos(to) * L]; this.yaw = to; G.shake(.3); } const u = (t - .8) / .82; this.pos.x = lerp(this.bt[0], this.bt[2], u); this.pos.z = lerp(this.bt[1], this.bt[3], u); this.air = Math.sin(u * PI) * 5.5; } else this.air = 0;
    }
    if (a.fx === 'beam') this.beam(dt, t, a);
    if (a.fx === 'gale' && !this.fxd && t > a.gale[0]) { this.fxd = true; G.gale(this, a.gale[1]); }
    if (d.duel && this.p2 && this.trailOn) { const v = this.rig.tip.getWorldPosition(new V3()); for (let i = 0; i < 2; i++) G.mo.emit(v.x, v.y, v.z, rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1), i ? '#ff5a2a' : '#ffb45e', .12, .5); }
    while (this.hi < a.hits.length && t >= a.hits[this.hi].t) {
      const h = a.hits[this.hi++]; const px = PL.pos.x - this.pos.x, pz = PL.pos.z - this.pos.z, l = Math.hypot(px, pz), an = Math.abs(wrap(Math.atan2(px, pz) - this.yaw)) / DEG;
      if (l - PL.r <= h.r && (an <= h.a / 2 || l < d.r * .8)) G.hurtPlayer(h.d, this, { heavy: h.d >= 30 });
      if (a.fx && a.fx !== 'gale') { const f = a.fx === 'slam' ? 5.6 : a.fx === 'leap' ? 2.4 : 1, x = this.pos.x + Math.sin(this.yaw) * f, z = this.pos.z + Math.cos(this.yaw) * f; if (a.fx !== 'sweep') { Snd.slam(); G.shake(a.fx === 'stomp' ? .55 : 1); G.du.burst(new V3(x, groundY(x, z) + .2, z), 46, ['#a89368', '#7d6f55', '#c2b08a'], 7, 1.5, 1.6, { drag: 2.6, up: 1.4, grow: 1.6 }); G.mo.burst(new V3(x, groundY(x, z) + .3, z), 16, ['#ffb45e', '#fff0c0'], 9, .1, .6, { g: 14 }); if (this.p2 && a.fx !== 'stomp' || a.fx === 'leap') G.wave(x, z, 13, 12, 24); } }
      if (this.type === 'balbal' && a.dust) { G.shake(.35); Snd.slam(); G.du.burst(new V3(this.pos.x + Math.sin(this.yaw) * 1.8, this.pos.y + .1, this.pos.z + Math.cos(this.yaw) * 1.8), 18, ['#a89368', '#7d6f55'], 4, .9, 1.1, { drag: 2.5, up: .6, grow: 1.2 }); }
    }
    if (t > a.dur) { this.cd = a.cd * rnd(.7, 1.3) * (this.p2 ? .55 : 1); this.eyeLow = false; this.air = 0; this.trailOn = false; G.beamOff(); this.go('chase'); }
  }
  beam(dt, t, a) {
    const [b0, b1, dm] = a.beam; if (t < b0 || t > b1) { G.beamOff(); return; } const e = this.rig.eye.getWorldPosition(new V3());
    if (!this.bt) { this.bt = [this.pos.x + Math.sin(this.yaw) * 4, this.pos.z + Math.cos(this.yaw) * 4]; this.bh = 0; }
    const x = PL.pos.x - this.bt[0], z = PL.pos.z - this.bt[1], l = Math.hypot(x, z) || 1, s = Math.min(l, (5.2 + (t - b0) * .9) * dt); this.bt[0] += x / l * s; this.bt[1] += z / l * s; const g = groundY(this.bt[0], this.bt[1]); G.beamAt(e, this.bt[0], g, this.bt[1]);
    this.bh -= dt; if (Math.hypot(PL.pos.x - this.bt[0], PL.pos.z - this.bt[1]) < 1.15 && this.bh <= 0) { this.bh = .38; G.hurtPlayer(dm, this, { beam: true }); }
  }

  anim(dt, k) {
    const R = this.rig, S = this.state, d = this.def; R.u.uFlash.value = this.flash; if (dt) this.ph += dt * (d.boss ? 1.4 + this.spd * .95 : 2.4 + this.spd * 1.75) * (this.spd > .1 ? 1 : 0);
    if (d.kind === 'quad') {
      const o = {}; let v = this.spd * (Math.abs(this.mvA) > 2 ? -1 : 1); const t = this.t;
      if (S === 'atk') { v = 0; if (this.atk.clip === 'bite') { o.pitch = t < .32 ? 10 : t < .55 ? -8 : 0; o.y = t < .32 ? -.14 : 0; o.neck = t < .32 ? 6 : t < .6 ? 66 : 30; o.head = t < .32 ? 10 : -40; } else { o.pitch = t < .45 ? 14 : t < .72 ? -26 : 12; o.y = t < .45 ? -.22 : t < .85 ? .5 * Math.sin((t - .45) / .4 * PI) : -.1; o.neck = 44; } }
      else if (S === 'hit') { o.pitch = -14; o.neck = -20; o.y = -.08; } else if (S === 'brk') { o.y = -.34; o.neck = 70; o.pitch = 8; } else if (S === 'chase') { o.neck = 38; o.head = -8; } else o.neck = 22;
      R.gait(dt || .016, Math.abs(v), o); if (S === 'dead') { R.J.body.rotation.z = damp(R.J.body.rotation.z, 1.45, 7, dt); R.J.body.position.y = damp(R.J.body.position.y, .16, 7, dt); } else R.J.body.rotation.z = damp(R.J.body.rotation.z, 0, 8, dt || .02); return;
    }
    let p, r = k || 20;
    if (S === 'sleep') p = P_BR, r = k || 8; else if (S === 'dorm') p = evalClip('bBreak', 4), r = k || 6; else if (S === 'wake') p = evalClip('sWake', this.t); else if (S === 'roar') p = evalClip('bRoar', this.t); else if (S === 'atk') p = evalClip(this.atk.clip, this.t), r = 34; else if (S === 'hit') p = evalClip(this.c.hit, this.t), r = 30; else if (S === 'brk') p = evalClip(this.c.brk, this.t); else if (S === 'dead') p = evalClip(this.c.die, this.t); else p = loco(this.base, this.ph, d.boss ? this.spd * .9 : this.spd, this.mvA || 0, d.boss || this.type === 'balbal' ? 1 : 0, this.t + this.i), r = k || 14;
    R.to(p, dt || .016, r);
    if (d.boss) {
      if (S === 'atk' && this.atk.fx === 'beam' && this.bt && this.t < this.atk.beam[1]) { const a = Math.atan2(this.bt[0] - this.pos.x, this.bt[1] - this.pos.z) - this.yaw; R.J.head.rotation.y = clamp(wrap(a), -1, 1); }
      const op = this.dead || S === 'dorm' ? .02 : S === 'brk' ? .75 : this.p2 ? 1 : this.eyeLow ? .85 : .42, bl = Math.sin(this.t * 1.3) > .985 ? 0 : 1; R.lid = damp(R.lid, op * bl, 10, dt || 1); R.lids[0].rotation.x = -R.lid * 1.25; R.lids[1].rotation.x = R.lid * .95; const A = R.eyeMat.uniforms.uA; A.value = damp(A.value, this.p2 && !this.dead ? 1 : this.eyeLow ? .35 : 0, 4, dt || 1);
      if (dt && this.spd > .8 && Math.floor(this.ph / PI) !== this.fs) { this.fs = Math.floor(this.ph / PI); Snd.tone(60, 28, .3, .4); G.shake(.12); }
    }
    if (this.cape && dt && this.dist < 55) { R.root.updateMatrixWorld(true); this.cape.step(dt, this.yaw, S === 'dead' ? null : this.pos); }
    if (this.trail && dt) { R.root.updateMatrixWorld(true); this.trail.step(dt, S === 'atk' && this.trailOn, R); }
  }
}

/* daire çarpıştırma */
function collide(p, r, who) {
  for (const c of W.cols) { const x = p.x - c.x, z = p.z - c.z, m = c.r + r; if (x > m || x < -m || z > m || z < -m) continue; const l = Math.hypot(x, z); if (l < m && l > .0001) { p.x = c.x + x / l * m; p.z = c.z + z / l * m; } }
  if (who === 'boss') return; const l = Math.hypot(p.x, p.z); if (l > 152) { p.x *= 152 / l; p.z *= 152 / l; }
  if (!save.boss) { const x = p.x - ARENA.x, z = p.z - ARENA.z, q = Math.hypot(x, z) || 1; if (who === 'pl' && G.fight) { if (q > ARENA.r - 1.4) { p.x = ARENA.x + x / q * (ARENA.r - 1.4); p.z = ARENA.z + z / q * (ARENA.r - 1.4); } } else if (!(who === 'pl' && G.enter) && q < ARENA.r + 1.7) { p.x = ARENA.x + x / q * (ARENA.r + 1.7); p.z = ARENA.z + z / q * (ARENA.r + 1.7); } }
}
