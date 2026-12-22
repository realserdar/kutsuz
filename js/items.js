'use strict';
/* Heybe: silahlar, tılsımlar, azık ve emanetler. Kayıtta arm (eldeki), arms (bulunan), eq (kuşanılan tılsım), bag (azık), quick (hızlı yuva). */

const slots = () => TUNE.slots + (save.boss || save.ng > 0 ? 1 : 0);
const owns = id => save.got.includes('t-' + id), has = id => save.eq.includes(id);
const arm = () => ARMS[save.arm] || ARMS.kilic;
const spr = (e, i) => { e.style.backgroundPosition = `${i % 4 / 3 * 100}% ${Math.floor(i / 4) / 3 * 100}%`; return e; };
const el = (g, c, t) => { const e = document.createElement(g); if (c) e.className = c; if (t !== undefined) e.textContent = t; return e; };

const Bag = {
  sel: 'arm:kilic',
  /* eski kayıtlarda tılsımlar kendiliğinden işliyordu: sığdığı kadarı kuşanılmış sayılır */
  migrate(s, old) {
    if (!old || !old.eq) s.eq = s.got.filter(g => g.startsWith('t-')).map(g => g.slice(2)).slice(0, TUNE.slots + (s.boss || s.ng > 0 ? 1 : 0));
    if (!ARMS[s.arm]) s.arm = 'kilic'; if (!s.arms.includes('kilic')) s.arms.unshift('kilic'); return s;
  },
  add(id, n = 1) { save.bag[id] = Math.min(GOODS[id].max, (save.bag[id] || 0) + n); if (!save.bag[save.quick]) save.quick = id; },
  feed(i, t) { const d = el('div', 'fd'); d.append(spr(el('i', 'ic'), i), el('span', '', t)); $('feed').append(d); while ($('feed').children.length > 4) $('feed').firstChild.remove(); setTimeout(() => d.remove(), 3600); },
  /* yerden alınan */
  take(p) {
    save.got.push(p.kind === 'charm' ? 't-' + p.id : p.id); let ic = 3, n = p.name, t = p.text;
    if (p.kind === 'flask') { save.flasks++; PL.flask++; } else if (p.kind === 'spit') { save.spit = true; ic = 4; }
    else if (p.kind === 'arm') { const a = ARMS[p.id]; save.arms.push(p.id); n = a.name; t = a.text + (COARSE ? ' Heybeden kuşan.' : ` ${save.arms.indexOf(p.id) + 1} tuşuyla ya da heybeden kuşan.`); ic = a.ic; }
    else if (p.kind === 'charm') { const c = CHARMS.find(q => q.id === p.id); n = c.name; t = c.text + this.autoEq(c.id); ic = c.ic; }
    else { const g = GOODS[p.what]; this.add(p.what, p.n); n = g.name + (p.n > 1 ? ` ×${p.n}` : ''); t = g.text; ic = g.ic; }
    UI.toast(n, t, ic); Snd.fire(); G.mo.burst(new V3(p.x, groundY(p.x, p.z) + .6, p.z), 26, ['#fff2c8', '#6ff0dc'], 3, .12, .9, { drag: 1.5 }); G.sync(); store();
  },
  nameOf(p) { return p.kind === 'arm' ? ARMS[p.id].name : p.kind === 'charm' ? CHARMS.find(q => q.id === p.id).name : p.kind === 'good' ? GOODS[p.what].name : p.name; },
  autoEq(id) { if (has(id)) return ''; if (save.eq.length < slots()) { save.eq.push(id); return ' Kuşandın.'; } return ' Yuvaların dolu, heybeden değiştir.'; },
  loot(f) { for (const [id, p] of LOOT[f.type] || []) if (Math.random() < p) { this.add(id); this.feed(GOODS[id].ic, '+1 ' + GOODS[id].name); } store(); },
  wield(id) { if (!save.arms.includes(id) || save.arm === id) return; save.arm = id; PL.wear(); Snd.clash(); if (G.mode === 'play') { this.feed(arm().ic, arm().name); G.mo.burst(PL.rig.tip.getWorldPosition(new V3()), 10, ['#fff2c8', '#6ff0dc'], 1.6, .08, .5, { drag: 2 }); } store(); },
  cycle() { const L = Object.keys(GOODS).filter(k => save.bag[k]); if (!L.length) { UI.toast('Azığın yok', 'Düşmanlardan ve yerdeki bohçalardan çıkar.'); return; } save.quick = L[(L.indexOf(save.quick) + 1) % L.length]; Snd.tone(520, 620, .08, .05, 'triangle'); store(); },
  /* hızlı yuvadaki azığı harcar; false dönerse kullanılamadı */
  can(id) { return save.bag[id] > 0 && !(id === 'uzerlik' && PL.yel >= 100); },
  spend(id) {
    save.bag[id]--; const m = PL.mid(), up = c => G.mo.burst(m, 26, c, 1.8, .11, 1, { up: 1.5, drag: 1.5 });
    if (id === 'kurut') { PL.st = maxSt(); PL.stB = 20; up(['#efe4c8', '#cdb465']); Snd.drink(); }
    else if (id === 'cira') { PL.fire = TUNE.fire.time; G.mo.burst(PL.rig.tip.getWorldPosition(new V3()), 30, ['#ffb45e', '#ff5a2a'], 3, .12, .8, { up: 1 }); Snd.fire(); }
    else if (id === 'uzerlik') { PL.yel = 100; up(['#6ff0dc', '#dfffe9']); G.du.burst(PL.pos, 14, ['#9fb3a4'], 1.2, 1, 1.8, { drag: 1.4, up: 1.2, grow: 2 }); Snd.noise(500, 1500, .8, .12, 1.2); }
    else { save.kut += 250; UI.kut(250); up(['#6ff0dc', '#fff2c8']); Snd.kut(); }
    if (!save.bag[id]) { const L = Object.keys(GOODS).filter(k => save.bag[k]); if (save.quick === id && L.length) save.quick = L[0]; } store();
  },

  /* ---------- Ekran ---------- */
  open() { if (!['play', 'pause', 'map'].includes(G.mode) || PL.dead || G.enter) return; G.t0 = G.t; G.bagged = true; this.sel = 'arm:' + save.arm; this.draw(); G.show('bag'); $('bag').scrollTop = 0; },
  item(k) {
    const [g, id] = k.split(':');
    if (g === 'arm') { const a = ARMS[id], own = save.arms.includes(id), on = save.arm === id, m = MOVES[a.light], h = MOVES[a.heavy], D = TUNE.player.dmg * (1 + save.lv.dmg * TUNE.level.dmg) * (PL.fire > 0 ? 1 + TUNE.fire.dmg : 1), f = v => Math.round(D * v).toLocaleString('tr-TR'); return { ic: a.ic, name: a.name, kind: a.kind, own, on, text: a.text, where: a.where, more: [['Vuruş', f(m.dmg)], ['Ağır vuruş', f(h.dmg)], ['Denge kırma', m.poise + ' / ' + h.poise], ['Menzil', m.range.toLocaleString('tr-TR') + ' m']], note: `${a.yel}: ${a.yelText}`, act: own && !on ? ['Kuşan', () => this.wield(id)] : null }; }
    if (g === 'charm') { const c = CHARMS.find(q => q.id === id), own = owns(id), on = has(id), full = save.eq.length >= slots(); return { ic: c.ic, name: c.name, kind: 'Tılsım', own, on, text: c.text, where: c.where || `Obadaki Kam Ana ${c.cost} kuta verir.`, note: own && !on && full ? 'Yuvaların dolu. Kuşanırsan en eski tılsımın çıkar.' : '', act: own ? on ? ['Çıkar', () => { save.eq = save.eq.filter(q => q !== id); store(); }] : ['Kuşan', () => { if (full) save.eq.shift(); save.eq.push(id); Snd.clash(); store(); }] : null }; }
    if (g === 'good') { const q = GOODS[id], n = save.bag[id] || 0; return { ic: q.ic, name: q.name, kind: 'Azık', own: n > 0, n, on: save.quick === id && n > 0, text: q.text, where: 'Düşmanlardan ve yerdeki bohçalardan çıkar.', act: n ? ['Kullan', () => { if (!this.can(id)) return; this.spend(id); }, !this.can(id)] : null, act2: n && save.quick !== id ? ['Hızlı yuvaya koy', () => { save.quick = id; store(); }] : null }; }
    if (id === 'tulum') return { ic: 3, name: 'Kımız', kind: 'Emanet', own: true, n: save.flasks, text: `Her yudum ${TUNE.player.heal + save.lv.hp * 5} can verir. Ocakta dinlenince dolar.`, more: [['Kalan yudum', `${PL.flask} / ${save.flasks}`]] };
    if (id === 'sis') return { ic: 4, name: 'Basat’ın kızgın şişi', kind: 'Emanet', own: save.spit, text: `Tepegöz’ün gözüne vurduğunda %${Math.round((TUNE.spit - 1) * 100)} fazla yaralar. Yanında taşıman yeter.`, where: 'Batıdaki Şiş Kurganı’nda. Ak geyik yolu bilir.' };
    return { ic: 15, name: 'Yazıtlar', kind: 'Emanet', own: save.read.length > 0, n: save.read.length ? `${save.read.length}/${STONES.length}` : 0, text: '', list: save.read.map(i => STONES[i].text), where: 'Yol boyundaki dikili taşları oku.' };
  },
  draw() {
    const G_ = [['Silahlar', Object.keys(ARMS).map(k => 'arm:' + k)], [`Tılsımlar`, CHARMS.map(c => 'charm:' + c.id), `${save.eq.length}/${slots()} yuva dolu`], ['Azık', Object.keys(GOODS).map(k => 'good:' + k)], ['Emanetler', ['key:tulum', 'key:sis', 'key:yazit']]];
    const f = document.activeElement?.dataset?.k;
    $('bags').replaceChildren(...G_.map(([t, L, s]) => { const d = el('div', 'grp'), h = el('h3', '', t); if (s) h.append(el('span', '', s)); const r = el('div', 'tiles'); r.append(...L.map(k => { const q = this.item(k), b = el('button', 'tile' + (q.own ? '' : ' un') + (q.on ? ' on' : '')); b.dataset.k = k; b.setAttribute('aria-pressed', k === this.sel); b.setAttribute('aria-label', q.own ? q.name + (q.on ? ', kuşanılı' : '') : 'Bulunmadı: ' + q.kind); b.append(spr(el('i', 'ic'), q.ic)); if (q.own && q.n) b.append(el('b', '', q.n)); b.onclick = () => { if (this.sel === k) { this.act(q.act); } else { this.sel = k; Snd.tone(420, 480, .06, .04, 'triangle'); this.draw(); } }; return b; })); d.append(h, r); return d; }));
    if (f) document.querySelector(`[data-k="${f}"]`)?.focus({ preventScroll: true });
    const q = this.item(this.sel), D = $('bagd'); D.replaceChildren(); const hd = el('div', 'dh'); hd.append(spr(el('i', 'ic' + (q.own ? '' : ' un')), q.ic)); const tt = el('div'); tt.append(el('h3', '', q.own ? q.name : 'Henüz bulmadın'), el('small', '', q.own ? q.kind + (q.on ? q.kind === 'Azık' ? ', hızlı yuvada' : ', kuşanılı' : '') : q.kind)); hd.append(tt); D.append(hd, el('p', '', q.own ? q.text : q.where));
    if (q.own && q.more) { const dl = el('dl', 'st'); q.more.forEach(([a, b]) => { const r = el('div'); r.append(el('dt', '', a), el('dd', '', b)); dl.append(r); }); D.append(dl); }
    if (q.own && q.list) { const u = el('ul'); q.list.forEach(t => u.append(el('li', '', t))); D.append(u); } if (q.own && q.note) D.append(el('p', 'nt', q.note));
    const bt = el('div', 'btns'); for (const a of [q.act, q.act2]) if (a) { const b = el('button', a === q.act ? 'pri' : '', a[0]); b.disabled = !!a[2]; b.onclick = () => this.act(a); bt.append(b); } if (bt.children.length) D.append(bt);
    $('bagst').textContent = `Basamak ${level()}, can ${maxHp()}, dayanç ${maxSt()}, ${save.kut.toLocaleString('tr-TR')} kut`;
  },
  act(a) { if (!a || a[2]) return; const inBtn = document.activeElement?.closest?.('#bagd'); a[1](); this.draw(); if (inBtn) ($('bagd').querySelector('button:not([disabled])') || $('bclosb')).focus({ preventScroll: true }); },
  /* gösterge: hızlı yuva ve süren etkiler */
  hud() {
    const n = save.bag[save.quick] || 0, k = save.quick + n; if (k !== this.hk) { this.hk = k; const e = $('quick'); e.hidden = !n; if (n) { spr(e.querySelector('i'), GOODS[save.quick].ic); $('qn').textContent = n; $('qt').textContent = GOODS[save.quick].name; } const t = $('tquick'); t.hidden = !n; if (n) { spr(t.querySelector('i'), GOODS[save.quick].ic); t.querySelector('b').textContent = n; } }
    const a = Math.ceil(PL.fire), b = Math.ceil(PL.stB), q = a + '|' + b; if (q !== this.hb) { this.hb = q; $('buffs').replaceChildren(...[[a, 6], [b, 5]].filter(v => v[0] > 0).map(([s, i]) => { const d = el('span'); d.append(spr(el('i', 'ic'), i), s + ' sn'); return d; })); }
  }
};

/* Menülerde ok tuşları ve oyun kolu: basılan yöndeki en yakın düğmeye geçer */
function padNav(dx, dy) {
  const S = { title: 'title', pause: 'pause', hearth: 'hearth', talk: 'talk', end: 'end', bag: 'bag', map: 'map' }[G.mode], R = S && $(S); if (!R) return; const L = [...R.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent), a = document.activeElement; if (!L.length) return; if (!L.includes(a)) { L[0].focus(); return; }
  const c = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = c(a); let b = null, s = 1e9; for (const e of L) { if (e === a) continue; const [u, v] = c(e), p = (u - x) * dx + (v - y) * dy, o = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); if (p < 6) continue; const q = p + o * 2.2; if (q < s) { s = q; b = e; } } if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }); if (b.dataset.k) b.click(); }
}
