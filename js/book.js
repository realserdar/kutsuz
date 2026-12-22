'use strict';
/* Tasarım kitabı: çizimler ve sayılar. Dövüş sayıları data.js'ten gelir. */
{
  const q = id => document.getElementById(id), n1 = v => v.toLocaleString('tr-TR', { maximumFractionDigits: 2 }), T = TUNE;
  const pol = (r, a, cx = 260, cy = 262) => [cx + Math.cos(a * Math.PI / 180) * r, cy + Math.sin(a * Math.PI / 180) * r].map(v => v.toFixed(1));

  q('rays').innerHTML = Array.from({ length: 44 }, (_, i) => { const [a, b] = pol(100, i * 8.18, 150, 150), [c, d] = pol(148, i * 8.18, 150, 150); return `<path d="M${a} ${b}L${c} ${d}" stroke="#f4bd6a" stroke-width="${i % 2 ? 1.5 : 3}" opacity="${i % 2 ? .4 : .7}"/>`; }).join('');

  /* otağ planı: kapı güneyde, tör kuzeyde */
  const seg = (a0, a1, r0, r1, f) => { const A = pol(r1, a0), B = pol(r1, a1), C = pol(r0, a1), D = pol(r0, a0), l = a1 - a0 > 180 ? 1 : 0; return `<path d="M${A}A${r1} ${r1} 0 ${l} 1 ${B}L${C}A${r0} ${r0} 0 ${l} 0 ${D}Z" fill="${f}"/>`; };
  const lab = (x, y, a, b, f = '#efe4c8') => `<text x="${x}" y="${y}" text-anchor="middle" fill="${f}" font-size="19" font-weight="700">${a}</text><text x="${x}" y="${y + 19}" text-anchor="middle" fill="${f}" font-size="15">${b}</text>`;
  const cone = (x, y, s, f) => `<path d="M${x - 9 * s} ${y}Q${x - 6 * s} ${y - 22 * s} ${x} ${y - 34 * s}Q${x + 7 * s} ${y - 20 * s} ${x + 10 * s} ${y}Z" fill="${f}"/><path d="M${x - 5 * s} ${y - 27 * s}h${11 * s}l${-3 * s} ${-7 * s}h${-5 * s}z" fill="#4a2c20"/>`;
  const bal = (x, y) => `<path d="M${x - 5} ${y}v-17a5 6 0 0 1 10 0v17z" fill="#c9c3ad"/><circle cx="${x}" cy="${y - 26}" r="5" fill="#c9c3ad"/>`;
  let m = `<circle cx="260" cy="262" r="252" fill="#061d22"/>`;
  m += seg(52, 128, 74, 236, '#b08a45') + seg(132, 218, 74, 236, '#cfe0da') + seg(222, 318, 74, 236, '#3b4a52') + seg(322, 408, 74, 236, '#b4623c');
  for (let i = 0; i < 60; i++) { const [a, b] = pol(240, i * 6), [c, d] = pol(251, i * 6); if (i < 13 || i > 17) m += `<path d="M${a} ${b}L${c} ${d}" stroke="#a3271f" stroke-width="5"/>`; }
  m += `<path d="M222 512h76v14h-76z" fill="#a3271f"/>` + lab(260, 408, 'Balbal Ovası', 'Kapı · oynanabilir', '#1d1206');
  [[196, 392], [214, 372], [322, 374], [340, 396], [298, 470], [224, 470]].forEach(p => m += bal(...p));
  m += `<path d="M30 262q40-9 74 0t74-3" stroke="#8fb5b0" stroke-width="3" fill="none"/><path d="M44 292q34-8 60 0t58 0" stroke="#8fb5b0" stroke-width="3" fill="none"/><path d="M66 204c22-22 48 10 28 22s6 34 30 14" stroke="#1c7a72" stroke-width="8" fill="none" stroke-linecap="round"/>` + lab(106, 330, 'Ak Ayna', 'Sol yan · tuz gölü', '#0c2b2e');
  [[372, 252, 1], [398, 262, 1.4], [430, 256, 1.1], [456, 270, .9], [412, 290, .8]].forEach(p => m += cone(...p, '#e0a27a')); m += lab(418, 322, 'Bacalar', 'Sağ yan · yeraltı', '#2a0f06');
  m += `<path d="M126 150l38-74 26 34 30-58 40 66 34-52 32 42 24-26 46 70z" fill="#22303a"/><path d="M220 52l-14 28 14-6 12 8z M164 76l-9 18 10-3 10 6z M294 66l-12 19 12-4 11 8z" fill="#e8eee6"/>` + lab(260, 158, 'Başsızlar Dağı ve Demirdağ', 'Tör · son', '#efe4c8');
  m += `<circle cx="260" cy="262" r="66" fill="#0a2a30"/><path d="M250 300l4-78h12l4 78z" fill="#8b9694"/><path d="M243 222h34l-5-10h-24z" fill="#c7cdc8"/><path d="M246 300h28l6 8h-40z" fill="#5f6b69"/><path d="M232 306q28 12 56 0" stroke="#ff8a3c" stroke-width="5" fill="none"/>` + `<text x="260" y="204" text-anchor="middle" fill="#7ff0de" font-size="16" font-weight="700" stroke="#0a2a30" stroke-width="5" paint-order="stroke">Demirkazık</text>`;
  q('bmapg').innerHTML = m;

  /* kutun etkisi */
  q('kutrows').innerHTML = [['Sönük', 0], ['Parlak', .5], ['Göz alıcı', 1]].map(([t, g]) => `<div><b>${t}</b><i style="width:${30 + g * 70}%;background:${['#8fc4ba', '#a9f0e2', '#eafffa'][g * 2]}">${n1(T.glow.full * g)} kut: vuruş +%${Math.round(T.glow.dmg * g * 100)}, sezilme +%${Math.round(T.glow.sight * g * 100)}</i></div>`).join('');

  /* hamle zaman çizgileri */
  const pc = (a, b) => (a / b * 100).toFixed(1) + '%';
  const P = [['Kesik', 'l1'], ['Ters kesik', 'l2'], ['Yarma', 'l3'], ['Ağır vuruş', 'hv'], ['Demir Yel', 'sk']], mx = 1.6;
  q('tlp').innerHTML = P.map(([t, k]) => { const v = MOVES[k]; return `<div class="r"><b>${t}</b><div class="t"><span class="f" style="left:0;width:${pc(v.dur, mx)}"></span><span class="h" style="left:${pc(v.hit[0], mx)};width:${pc(v.hit[1] - v.hit[0], mx)}"></span><span class="c" style="left:${pc(v.chain, mx)}"></span><span class="x" style="left:${pc(v.dur, mx)}">${n1(v.dur)} sn, ${v.st} dayanç</span></div></div>`; }).join('');
  const B = FOES.tepegoz, bx = 5.6;
  q('tlb').innerHTML = B.atks.map(a => `<div class="r"><b>${a.name}</b><div class="t"><span class="f" style="left:0;width:${pc(a.dur, bx)}"></span>${a.hits.map(h => `<span class="h" style="left:${pc(h.t, bx)};width:1.8%"></span>`).join('')}${a.beam ? `<span class="h" style="left:${pc(a.beam[0], bx)};width:${pc(a.beam[1] - a.beam[0], bx)}"></span>` : ''}${a.eye ? `<span class="e" style="left:${pc(a.eye[0], bx)};width:${pc(a.eye[1] - a.eye[0], bx)}"></span>` : ''}<span class="x" style="left:${pc(a.dur, bx)}">${a.hits[0]?.d ?? a.beam[2]} hasar</span></div></div>`).join('');
  q('rolltxt').textContent = `${n1(T.roll.dur)} saniye sürer, ${n1(T.roll.iframe[1] - T.roll.iframe[0])} saniyesinde dokunulmazsın, ${T.stamina.roll} dayanç yakar. Darbe tam o anda geçerse zaman kısa süre yavaşlar ve Yel dolar.`;
  q('crit').textContent = n1(T.crit); q('eyek').textContent = n1(T.eye);
  q('yeltxt').textContent = `Kılıçtan kopan rüzgâr, düz vuruşun ${n1(T.yel.dmg)} katı keser. Dinlenerek değil vurarak dolar: her isabet ${T.yel.perHit}, her atış ${T.yel.cost}. Saldırgan oyunu ödüllendirir.`;
  q('foes').innerHTML = ['husk', 'spear', 'wolf', 'balbal', 'alp'].map(k => { const f = FOES[k]; return `<div><h4>${f.name}</h4><small>${f.hp} can, ${f.kut} kut, en ağır darbesi ${Math.max(...f.atks.flatMap(a => a.hits.map(h => h.d)))}</small><p>${f.note}</p></div>`; }).join('') + `<div><h4>Al karısı</h4><small>Tasarımda</small><p>Yeraltında yaşar. Seni yakalarsa can değil, bir süreliğine dayanç havuzunu çalar.</p></div><div><h4>Karakoncolos</h4><small>Tasarımda</small><p>Karda adını sorar. Doğru cevap, sorduğu sorunun içinde saklıdır. Yanlışsa dövüş başlar.</p></div>`;

  q('charms').innerHTML = CHARMS.map(c => `<li><b>${c.name}:</b> ${c.text} ${c.cost ? c.cost + ' kut, Kam Ana’dan.' : c.from ? c.from + ' düşürür.' : 'Ovada bulunur.'}</li>`).join('');

  q('goods').innerHTML = Object.values(GOODS).map(g => `<li><b>${g.name}:</b> ${g.text}</li>`).join('');

  /* beyler */
  const ic = { eye: '<path d="M8 50Q50 12 92 50Q50 88 8 50z" fill="#c9d2b4"/><circle cx="50" cy="50" r="20" fill="#d8541f"/><path d="M50 34l5 16-5 16-5-16z" fill="#0c0c0a"/>', snake: '<path d="M22 88c44 4 56-18 34-30S30 34 52 24" stroke="#5fd0b8" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M36 20l8-10 8 7 8-7 8 10-4 14H40z" fill="#e9bd6c"/><circle cx="52" cy="28" r="9" fill="#efe4c8"/>', hair: '<path d="M20 92Q14 14 50 12T80 92Q66 74 66 50H34Q34 74 20 92z" fill="#a3271f"/><path d="M34 44a16 18 0 0 1 32 0v10a16 18 0 0 1-32 0z" fill="#efe4c8"/><path d="M40 48h7M53 48h7" stroke="#1a0c0a" stroke-width="4"/>', kings: '<path d="M10 92V56h20v36zM40 92V44h20v48zM70 92V56h20v36z" fill="#aeb7ad"/><path d="M12 88a9 9 0 0 1 18 0zM42 88a9 9 0 0 1 18 0zM72 88a9 9 0 0 1 18 0z" fill="#efe4c8"/><path d="M42 40h16l-3-8H45z" fill="#7a857f"/>', smith: '<path d="M22 72h56v10H22zM34 82h32v10H34zM16 60h62l10 12H28z" fill="#8b9694"/><path d="M58 14l24 14-7 12-24-14z" fill="#c7cdc8"/><path d="M60 30L32 58" stroke="#6b4528" stroke-width="7"/><path d="M50 56l-4-10M60 57l4-10M54 55v-14" stroke="#ffb45e" stroke-width="3"/>' };
  q('lords').innerHTML = [
    ['eye', 'Tepegöz, sürüsüz çoban', 'Balbal Ovası, oynanabilir', 'Koyunları göğe düştü, o hâlâ sayıyor. Oyuncudan aldığı kural: “gördüğün yere vur.” Asıl vurulacak yer gözdür ve o ancak eğildiğinde görünür.'],
    ['snake', 'Şahmeran, tuzun altındaki', 'Ak Ayna', 'Göl aynadır: düşmanların yalnız yansıması görünür. Şahmeran saldırmaz, soru sorar. Onu öldürmek kolaydır ama oyunun geri kalanında kimse sana doğruyu söylemez.'],
    ['hair', 'Al Ana, soluk çalan', 'Bacalar', 'Peri bacalarının altında yedi katlı bir kent. Her darbesi can yerine en yüksek dayancını kısaltır. Çaldığını geri almak için saçını kesmen gerekir.'],
    ['kings', 'Yedi Başsız Han', 'Başsızlar Dağı', 'Yedi gövde ayakta, yedi baş yerde. Yanlış gövdeyi düşürürsen öteki güçlenir. Hangi başın yalan söylediğini dinleyerek bulursun.'],
    ['smith', 'Temirçi, kazığı döven', 'Demirdağ, tör', 'Kazığı o dövdü, o söktü, çünkü çadırın üstünde ne olduğunu gördü. Senin silahını dövüşün ortasında elinden alıp yeniden döver ve geri atar.']
  ].map(([i, a, b, c]) => `<article><svg viewBox="0 0 100 100" aria-hidden="true">${ic[i]}</svg><div><h4>${a}</h4><small>${b}</small></div><p>${c}</p></article>`).join('');
  const L = Array.from({ length: 10 }, (_, i) => T.level.cost(i + 1)), M = Math.max(...L);
  q('lv').innerHTML = L.map((v, i) => `<div style="height:${(v / M * 80).toFixed(1)}%"><span>${v.toLocaleString('tr-TR')}</span><i>${i + 2}</i></div>`).join('');
  document.querySelectorAll('#book nav a').forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.querySelector(a.getAttribute('href')).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }));
  q('bclose2').onclick = () => q('bclose').click();
}
