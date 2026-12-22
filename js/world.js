'use strict';
/* Gök (Tündük), arazi, ot, taşlar, yapılar, parçacıklar ve son görüntü işleme. */

const V3 = THREE.Vector3;
const RING_EL = 0.47;                                   /* Tündük'ün ufuktan yüksekliği (radyan) */
const RING_DIR = new V3(0, Math.sin(RING_EL), -Math.cos(RING_EL));
const SUN_DIR = new V3(-0.42, 0.72, -0.62).normalize();
const FOG = { col: new THREE.Color('#7fa9a2'), warm: new THREE.Color('#f3cf93'), den: 0.0068 };

/* Sisi yöne göre renklendir: Tündük'e doğru sıcak, arkada firuze. */
{
  const C = THREE.ShaderChunk, v = `vec3(${FOG.warm.r.toFixed(3)},${FOG.warm.g.toFixed(3)},${FOG.warm.b.toFixed(3)})`;
  const f = `normalize(vec3(0.,.12,-1.))`;
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogW;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogW=mvPosition.xyz*mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;varying float vFogDepth;varying vec3 vFogW;uniform float fogDensity;\n#endif';
  C.fog_fragment = `#ifdef USE_FOG
    float fogF=1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
    float fogS=pow(max(dot(normalize(vFogW),${f}),0.),4.);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,${v},fogS*.85),fogF);
  #endif`;
}

/* ---------- Bulut gölgesi: arazi, ot ve bedenler aynı dokuyu okur ---------- */
const CLOUD = { n: 128, a: null, tex: { value: null }, off: { value: new THREE.Vector2() }, shade: { value: 1 } };
{
  const n = CLOUD.n, a = CLOUD.a = new Float32Array(n * n), d = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let v = 0; for (const [f, w] of [[4, .55], [8, .28], [16, .17]]) { const X = x / n * f, Y = y / n * f, i = Math.floor(X), j = Math.floor(Y); let p = X - i, q = Y - j; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); const h = (b, c) => hash2(b % f + f * 3, c % f + f * 5); v += w * lerp(lerp(h(i, j), h(i + 1, j), p), lerp(h(i, j + 1), h(i + 1, j + 1), p), q); }
    a[y * n + x] = v; d[y * n + x] = v * 255;
  }
  const t = CLOUD.tex.value = new THREE.DataTexture(d, n, n, THREE.RedFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
}
const CLOUD_GL = 'uniform sampler2D uCl;uniform vec2 uCo;float cloudS(vec2 w){return mix(.56,1.,smoothstep(.40,.56,texture2D(uCl,w*.0062+uCo).r));}';
const shadeAt = (x, z) => { const n = CLOUD.n, m = v => ((v % n) + n) % n, u = m((x * .0062 + CLOUD.off.value.x) * n - .5), v = m((z * .0062 + CLOUD.off.value.y) * n - .5), i = Math.floor(u), j = Math.floor(v), a = CLOUD.a, k = (b, c) => a[(c % n) * n + b % n]; return lerp(.56, 1, sstep(.40, .56, lerp(lerp(k(i, j), k(i + 1, j), u - i), lerp(k(i, j + 1), k(i + 1, j + 1), u - i), v - j))); };

/* ---------- Gök ---------- */
const SKY_GL = `
    uniform float uT,uDim;uniform vec3 cTop,cMid,cHor,cWarm,C;
    float h1(float n){return fract(sin(n*127.1)*43758.5453);}
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+11.3;a*=.5;}return s;}
    vec3 skyCol(vec3 d){
      float el=d.y;
      float ang=acos(clamp(dot(d,C),-1.,1.));
      vec3 X=vec3(1,0,0),Y=normalize(cross(C,X));Y*=sign(Y.y);
      vec2 q=vec2(dot(d,X),dot(d,Y));float a=atan(q.y,q.x);
      float s=pow(max(dot(d,normalize(vec3(0.,.12,-1.))),0.),4.);
      vec3 hor=mix(cHor,cWarm,s*.85);
      vec3 col=mix(hor,cMid,smoothstep(0.,.30,el));col=mix(col,cTop,smoothstep(.22,.85,el));
      col+=cWarm*exp(-ang*4.2)*.42;
      /* çadırın sırıkları (uvuk) */
      float po=abs(fract(a/6.28318*44.)-.5);
      float pw=.05+.02*sin(floor(a/6.28318*44.)*7.);
      col*=1.-.26*smoothstep(pw,pw*.35,.5-po)*smoothstep(.2,.26,ang)*smoothstep(1.7,.35,ang)*smoothstep(.0,.2,el);
      /* direğin çevresinde dönen yıldız izleri */
#ifndef NOST
      float tr=ang*120.,id=floor(tr),f=fract(tr);
      float st=0.;
      for(int k=0;k<2;k++){float kk=float(k);float hs=h1(id*1.7+kk*41.);
        float seg=fract(a/6.28318*(2.+kk)+hs+uT*.0035);float len=.06+.30*h1(id+3.+kk*9.);
        st+=smoothstep(0.,.03,seg)*smoothstep(len,len*.3,seg)*step(.42,h1(id*3.1+kk*5.));}
      float w=.10+.25*h1(id+77.);
      st*=smoothstep(w,w*.25,abs(f-.5))*smoothstep(.2,.42,ang)*smoothstep(.12,.42,el);
      col+=mix(vec3(.75,1.,.95),vec3(1.,.86,.6),h1(id+5.))*st*.55;
#endif
      /* bulut: yırtık keçe */
      vec2 cp=d.xz/(el+.16);float cl=fb(cp*1.1+vec2(uT*.006,0.));float cl2=fb(cp*2.7-vec2(uT*.01,3.));
      float cm=smoothstep(.50,.78,cl*.7+cl2*.35)*smoothstep(.02,.16,el)*smoothstep(.75,.3,el);
      vec2 tc=normalize(vec2(0.,-1.)-cp*.35+1e-4);float cl3=fb((cp+tc*.16)*1.1+vec2(uT*.006,0.));float lit=clamp((cl-cl3)*3.2+.35,0.,1.);
      vec3 cc=mix(vec3(.09,.21,.24),mix(vec3(.62,.72,.66),cWarm*1.18,clamp(s*1.4+.15,0.,1.)),clamp(lit*.85+s*.35-(cl2-.5)*.5,0.,1.));
      col=mix(col,cc,cm*.72);
      col*=mix(vec3(1.),vec3(.62,.40,.38),uDim);
      /* Tündük: göğün tepe halkası */
      float R=.165;
      float gap=smoothstep(.10,.07,abs(a-.72));
      float disc=smoothstep(R+.004,R-.004,ang);
      vec3 light=mix(vec3(1.,.80,.48),vec3(1.,.95,.80),smoothstep(R,.0,ang))*mix(2.6,.55,uDim);
      light=mix(light,vec3(1.,.16,.07)*1.5,uDim);
      col=mix(col,light,disc);
      float bar=0.;vec2 q1=mat2(.7071,.7071,-.7071,.7071)*q,q2=vec2(q1.y,q1.x);
      for(int k=-1;k<=1;k++){float c=float(k)*.052;
        float b1=c*(1.45-.9*(q1.y*q1.y)/(R*R)),b2=c*(1.45-.9*(q2.y*q2.y)/(R*R));
        bar=max(bar,smoothstep(.0062,.0042,abs(q1.x-b1)));bar=max(bar,smoothstep(.0062,.0042,abs(q2.x-b2)));}
      col=mix(col,vec3(.05,.06,.055),bar*disc*(1.-gap*.0)*.94);
      float ring=smoothstep(.017,.0145,abs(ang-R-.012))*(1.-gap);
      float edge=smoothstep(.0145,.0175,abs(ang-R-.012))*ring;
      col=mix(col,vec3(.045,.055,.05)+edge*vec3(.9,.6,.3),ring);
      col+=cWarm*exp(-max(ang-R,0.)*14.)*(1.-disc)*(1.-ring)*mix(.75,.2,uDim);
      /* dağ siluetleri */
      float az=atan(d.x,-d.z);
      float m1=.030+.085*fb(vec2(az*3.2+4.,1.))+.022*fb(vec2(az*17.,7.));
      float m2=-.004+.070*fb(vec2(az*4.6+31.,5.))+.018*fb(vec2(az*23.,3.));
      float rg=fb(vec2(az*26.,el*70.+3.)),sn=smoothstep(.50,.80,el/max(m1,.001)+(rg-.5)*.7);
      vec3 mt=mix(vec3(.12,.27,.30)*(.8+rg*.5),vec3(.86,.92,.88),sn*.75);col=mix(col,mix(hor,mt,.52),smoothstep(m1+.0012,m1-.0012,el));
      col=mix(col,mix(hor,vec3(.10,.22,.23),.72),smoothstep(m2+.0015,m2-.0015,el));
      col=mix(hor,col,smoothstep(-.03,.055,el));
      return col;
    }`;
function makeSky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uDim: { value: 0 }, cTop: { value: new THREE.Color('#07343d') }, cMid: { value: new THREE.Color('#2c8a8a') }, cHor: { value: FOG.col }, cWarm: { value: FOG.warm }, C: { value: RING_DIR } },
    vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader: `
    varying vec3 vD;${SKY_GL}
    void main(){gl_FragColor=vec4(skyCol(normalize(vD)),1.);}`
  });
  const s = new THREE.Mesh(new THREE.IcosahedronGeometry(10, 5), m); s.frustumCulled = false; s.renderOrder = -10; return s;
}

/* ---------- Arazi ---------- */
const W = { S: 372, N: 257, H: null, M: null, cols: [], cell: 0 };
const segDist = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const pathDist = (x, z) => { let m = 1e9; for (let i = 1; i < PATH.length; i++) m = Math.min(m, segDist(x, z, PATH[i - 1], PATH[i])); return Math.min(m, segDist(x, z, [6, 20], [42, 19]) + 1.2); };
const lowH = (x, z) => fbm(x * .011 + 40, z * .011 + 12, 3) * 15 - 7;
const ridge = (x, z, o = 4) => { let s = 0, a = .5, n = 0; for (; o--;) { const v = 1 - Math.abs(2 * vnoise(x, z) - 1); s += a * v * v; n += a; x = x * 2.07 + 13.7; z = z * 2.07 + 5.1; a *= .5; } return s / n; };
const FLATS = [[POND.x, POND.z, POND.r + 5, 9], [CAMP.x, CAMP.z, 9, 9], [ARENA.x, ARENA.z, 27, 10], [58, 14, 15, 12], [-52, 52, 8, 10], [-72, -30, 9, 9], [0, 108, 10, 10], [8, -58, 6, 8]];
const MOUNDS = [[0, 137, 19, 8.5], [-72, -47, 15, 6.5], [-24, 104, 11, 3.6], [31, 92, 13, 4.4], [34, 52, 14, 4.8], [-38, 14, 13, 4.2], [46, -38, 15, 5], [-36, -66, 13, 4.4]];

function buildHeights() {
  const { S, N } = W, c = W.cell = S / (N - 1), H = W.H = new Float32Array(N * N), M = W.M = new Float32Array(N * N);
  const fh = FLATS.map(f => lowH(f[0], f[1]));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = -S / 2 + i * c, z = -S / 2 + j * c, r = Math.hypot(x, z), low = lowH(x, z);
    let h = low + (fbm(x * .05, z * .05, 3) - .5) * 3.2;
    const pd = pathDist(x, z); h = lerp(h, low, (1 - sstep(2, 9, pd)) * .85);
    let gm = sstep(1.2, 3.2, pd + (vnoise(x * .6, z * .6) - .5) * 2);
    MOUNDS.forEach(m => { const d = Math.hypot(x - m[0], z - m[1]) / m[2]; if (d < 1) h += m[3] * (1 - d * d) * (1 - d * d); });
    FLATS.forEach((f, k) => { const w = 1 - sstep(f[2], f[2] + f[3], Math.hypot(x - f[0], z - f[1])); h = lerp(h, fh[k], w); });
    h += sstep(136, 182, r) * (12 + 22 * fbm(x * .02 + 9, z * .02, 3)) + sstep(143, 178, r) * ridge(x * .031 + 3, z * .031) * 27;
    { const d = Math.hypot(x - POND.x, z - POND.z) + (vnoise(x * .28 + 5, z * .28) - .5) * 5; h -= (1 - sstep(POND.r - 6, POND.r + 2.5, d)) * 1.35; gm *= sstep(POND.r - .6, POND.r + 1.8, d); gm *= .04 + .96 * sstep(4, 7.5, Math.hypot(x - CAMP.x, z - CAMP.z)); }
    const da = Math.hypot(x - ARENA.x, z - ARENA.z); gm *= lerp(.0, 1, sstep(20, 27, da + (vnoise(x * .4, z * .4) - .5) * 8));
    HEARTHS.forEach(q => gm *= sstep(1.6, 3.6, Math.hypot(x - q.x, z - q.z)));
    gm *= sstep(6.5, 8.5, Math.hypot(x - 58, z - 14));
    H[j * N + i] = h; M[j * N + i] = gm;
  }
  POND.y = lowH(POND.x, POND.z) - .42;
}
function groundY(x, z) {
  const { S, N, cell, H } = W, u = clamp((x + S / 2) / cell, 0, N - 1.001), v = clamp((z + S / 2) / cell, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * N + i;
  return lerp(lerp(H[k], H[k + 1], a), lerp(H[k + N], H[k + N + 1], a), b);
}
/* Zemin dokusu: toprak, çakıl, saman ve çatlak. Alfa kanalı yüksekliktir. */
function groundTex(s = COARSE ? 512 : 1024) {
  const R = seeded(31), k = s / 1024, mk = () => { const c = document.createElement('canvas'); c.width = c.height = s; return c.getContext('2d', { willReadFrequently: true }); }, A = mk(), B = mk(), im = A.createImageData(s, s), ih = B.createImageData(s, s);
  const oct = [[6, .22], [24, .26], [80, .28], [200, .24]];
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    let n = 0; for (const [f, w] of oct) { const X = x / s * f, Y = y / s * f, i = Math.floor(X), j = Math.floor(Y); let p = X - i, q = Y - j; p = p * p * (3 - 2 * p); q = q * q * (3 - 2 * q); const i1 = (i + 1) % f, j1 = (j + 1) % f, a = f * 7, b = f * 13; n += w * lerp(lerp(hash2(i + a, j + b), hash2(i1 + a, j + b), p), lerp(hash2(i + a, j1 + b), hash2(i1 + a, j1 + b), p), q); }
    const v = 112 + n * 130, o = (y * s + x) * 4, h = 70 + n * 90; im.data[o] = v; im.data[o + 1] = v * .985; im.data[o + 2] = v * .96; im.data[o + 3] = 255; ih.data[o] = ih.data[o + 1] = ih.data[o + 2] = h; ih.data[o + 3] = 255;
  }
  A.putImageData(im, 0, 0); B.putImageData(ih, 0, 0);
  const wrapD = (x, y, m, f) => { for (const dx of [-s, 0, s]) for (const dy of [-s, 0, s]) if (x + dx > -m && x + dx < s + m && y + dy > -m && y + dy < s + m) f(x + dx, y + dy); };
  for (let i = 0; i < 26; i++) { let x = R() * s, y = R() * s, a = R() * TAU; const pt = [[x, y]]; for (let q = 0; q < 9; q++) { a += (R() - .5) * 1.5; x += Math.cos(a) * 20 * k; y += Math.sin(a) * 20 * k; pt.push([x, y]); } wrapD(0, 0, s * 2, (dx, dy) => { for (const [g, c, w] of [[A, 'rgba(60,42,28,.42)', 2.4], [B, 'rgba(0,0,0,.6)', 3.4]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); pt.forEach((p, n) => n ? g.lineTo(p[0] + dx, p[1] + dy) : g.moveTo(p[0] + dx, p[1] + dy)); g.stroke(); } }); }
  for (let i = 0; i < 1500; i++) { const x = R() * s, y = R() * s, a = R() * PI, l = (8 + R() * 26) * k, c = R(), dx = Math.cos(a) * l, dy = Math.sin(a) * l, b = (R() - .5) * 10 * k; wrapD(x, y, 40 * k, (X, Y) => { for (const [g, col] of [[A, c > .35 ? `rgba(250,226,170,${.35 + R() * .4})` : 'rgba(70,48,30,.45)'], [B, 'rgba(210,210,210,.5)']]) { g.strokeStyle = col; g.lineWidth = (1 + c * 1.3) * k; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + dx * .5 - b, Y + dy * .5 + b, X + dx, Y + dy); g.stroke(); } }); }
  for (let i = 0; i < 420; i++) {
    const x = R() * s, y = R() * s, q = (1.6 + Math.pow(R(), 4) * 15) * k, a = R() * TAU, e = .55 + R() * .35, t = 128 + R() * 92, m = 6 + Math.floor(R() * 3), rr = Array.from({ length: m }, () => .74 + R() * .36), ca = Math.cos(a), sa = Math.sin(a);
    const path = (g, X, Y, z) => { g.beginPath(); for (let n = 0; n < m; n++) { const b = n / m * TAU, u = Math.cos(b) * q * z * rr[n], v = Math.sin(b) * q * e * z * rr[n]; g[n ? 'lineTo' : 'moveTo'](X + u * ca - v * sa, Y + u * sa + v * ca); } g.closePath(); g.fill(); };
    wrapD(x, y, 22 * k, (X, Y) => { A.fillStyle = 'rgba(52,38,26,.45)'; path(A, X + q * .16, Y + q * .22, 1.1); A.fillStyle = `rgb(${t * .80},${t * .86},${t * .98})`; path(A, X, Y, 1); A.fillStyle = `rgb(${Math.min(255, t * 1.02)},${Math.min(255, t * 1.08)},${Math.min(255, t * 1.2)})`; path(A, X - q * .14, Y - q * .16, .66); B.fillStyle = 'rgb(168,168,168)'; path(B, X, Y, 1); B.fillStyle = 'rgb(196,196,196)'; path(B, X, Y, .72); });
  }
  const a = A.getImageData(0, 0, s, s).data, b = B.getImageData(0, 0, s, s).data; for (let i = 0; i < a.length; i += 4) a[i + 3] = b[i];
  const tx = new THREE.DataTexture(new Uint8Array(a.buffer), s, s, THREE.RGBAFormat); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = true; tx.anisotropy = 8; tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; return tx;
}
function makeTerrain() {
  const { S, N, H, M } = W, g = new THREE.PlaneGeometry(S, S, N - 1, N - 1); g.rotateX(-PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H[i]); g.computeVertexNormals();
  const nr = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color(), A = new THREE.Color('#ad8650'), B = new THREE.Color('#7f5a3a'), D = new THREE.Color('#bb9566'), R = new THREE.Color('#77736a'), R2 = new THREE.Color('#4f5552'), E = new THREE.Color('#94503a'), AR = new THREE.Color('#8a7a62'), G_ = new THREE.Color('#5f6236'), SN = new THREE.Color('#e9efe9');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), rr = Math.hypot(x, z), ny = nr.getY(i);
    c.copy(A).lerp(B, sstep(.35, .7, fbm(x * .04, z * .04, 3))).lerp(E, sstep(.56, .75, fbm(x * .03 + 50, z * .03, 3)) * .5);
    c.lerp(D, (1 - M[i]) * .85); c.lerp(AR, 1 - sstep(18, 28, Math.hypot(x - ARENA.x, z - ARENA.z)));
    c.lerp(G_, (1 - sstep(POND.r + 1, POND.r + 12, Math.hypot(x - POND.x, z - POND.z))) * .75);
    c.lerp(R, sstep(.93, .76, ny)); c.lerp(R2, sstep(.84, .55, ny) * sstep(140, 155, rr)); c.lerp(SN, sstep(150, 168, rr) * sstep(26, 40, H[i] + fbm(x * .09, z * .09, 3) * 16) * sstep(.45, .68, ny)); col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: groundTex(), roughness: 1, envMapIntensity: .55 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uCl: CLOUD.tex, uCo: CLOUD.off });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp;${CLOUD_GL}`)
      .replace('#include <map_fragment>', `
        vec2 gw=vWp.xz*.27;float gd=length(vViewPosition);vec4 g1=texture2D(map,gw),g2=texture2D(map,mat2(.8,-.6,.6,.8)*vWp.xz*.047+.37);
        float far=smoothstep(5.,42.,gd);vec3 gc=mix(g1.rgb,g2.rgb,.25+far*.45);
        float pd=length(vWp.xz-vec2(${POND.x.toFixed(1)},${POND.z.toFixed(1)}));float wet=smoothstep(.75,.05,vWp.y-(${POND.y.toFixed(3)})+(g1.a-.5)*.25)*step(pd,${(POND.r + 9).toFixed(1)});
        diffuseColor.rgb*=gc*gc*1.55;diffuseColor.rgb*=mix(1.,.40,wet)*cloudS(vWp.xz);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(1.,.34,wet);')
      .replace('#include <normal_fragment_maps>', `{float e=.0035,k=1.-smoothstep(4.,26.,gd);if(k>.01){float hx=texture2D(map,gw+vec2(e,0.)).a-texture2D(map,gw-vec2(e,0.)).a,hz=texture2D(map,gw+vec2(0.,e)).a-texture2D(map,gw-vec2(0.,e)).a;normal=normalize(normal-(viewMatrix*vec4(hx,0.,hz,0.)).xyz*1.35*k*(1.-wet*.6));}}`);
  };
  const q = new THREE.Mesh(g, m); q.receiveShadow = true; return q;
}

/* ---------- Ot: oyuncunun çevresinde sarılan örnekler ---------- */
function makeGrass(count) {
  const { S, N, H, M } = W, d = new Uint16Array(N * N * 2), hf = THREE.DataUtils.toHalfFloat;
  for (let i = 0; i < N * N; i++) { d[i * 2] = hf(H[i]); d[i * 2 + 1] = hf(M[i]); }
  const tx = new THREE.DataTexture(d, N, N, THREE.RGFormat, THREE.HalfFloatType); tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.needsUpdate = true; W.tex = tx;
  const g = new THREE.InstancedBufferGeometry(), v = [], ix = [], R = seeded(5);
  for (let b = 0; b < 5; b++) {                              /* bir öbekte dört sap */
    const a = b * 1.7 + R(), ox = (R() - .5) * .5, oz = (R() - .5) * .5, hh = .7 + R() * .55, ln = (R() - .5) * .9, o = v.length / 4;
    const cx = Math.cos(a), sx = Math.sin(a);
    const sg = COARSE ? [[0, .017], [.5, .013], [1, 0]] : [[0, .016], [.36, .0145], [.7, .009], [1, 0]]; for (const [t, w] of sg) for (const s of w ? [-1, 1] : [0]) v.push(ox + cx * w * s + sx * ln * t * t * .5, t * hh, oz + sx * w * s + cx * ln * t * t * .5, t);
    for (let q = 0; q < sg.length - 2; q++) { const a = o + q * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } { const a = o + (sg.length - 2) * 2; ix.push(a, a + 1, a + 2); }
  }
  const ib = new THREE.InterleavedBuffer(new Float32Array(v), 4); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('aT', new THREE.InterleavedBufferAttribute(ib, 1, 3)); g.setIndex(ix);
  const o = new Float32Array(count * 3); for (let i = 0; i < count; i++) o.set([R(), R(), R()], i * 3);
  g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 3)); g.instanceCount = count;
  const u = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: { value: 0 }, uC: { value: new V3() }, uP: { value: new V3() }, uH: { value: tx }, uL: { value: SUN_DIR }, uCl: CLOUD.tex, uCo: CLOUD.off };
  const m = new THREE.ShaderMaterial({
    fog: true, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `attribute vec3 aO;attribute float aT;uniform float uT;uniform vec3 uC,uP,uL;uniform sampler2D uH;varying vec3 vC;varying float vT;
    #include <fog_pars_vertex>
    ${CLOUD_GL}
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){
      const float Z=84.;vec2 w=aO.xy*Z;w=mod(w-uC.xz+Z*.5,Z)-Z*.5+uC.xz;
      vec2 hm=texture2D(uH,(w+${(S / 2).toFixed(1)})/${S.toFixed(1)}*${((N - 1) / N).toFixed(6)}+${(.5 / N).toFixed(6)}).rg;
      float n=ns(w*.09),n2=ns(w*.35+9.);float ds=distance(w,uC.xz);
      float k=smoothstep(.15,.7,hm.g+(aO.z-.5)*.4)*mix(.5,1.25,n)*mix(.68,1.02,aO.z)*smoothstep(Z*.5,Z*.36,ds)*smoothstep(.7,2.4,distance(w,cameraPosition.xz));
      float r=aO.z*6.283;mat2 rt=mat2(cos(r),sin(r),-sin(r),cos(r));
      vec3 p=position;p.xz=rt*p.xz*(.8+k*.5);p.y*=k*.92;
      float gust=ns(w*.05+vec2(uT*.55,uT*.12));
      vec2 wd=vec2(1.,.25)*(.12+.62*gust*gust+.05*sin(uT*3.+w.x*1.3+w.y))*aT*aT*k;
      vec2 aw=w-uP.xz;float pd=length(aw);wd+=aw/max(pd,.1)*smoothstep(1.15,.2,pd)*.65*aT*k;
      p.xz+=wd;p.y-=dot(wd,wd)*.35;p*=step(.14,k);
      vec3 W=vec3(w.x+p.x,hm.r+p.y-.03,w.y+p.z);
      vec3 V=normalize(W-cameraPosition);float back=pow(max(dot(V,uL),0.),3.);
      vec3 dry=mix(vec3(.52,.33,.12),vec3(.66,.47,.21),n2),red=vec3(.46,.11,.05),grn=vec3(.24,.24,.10);
      vec3 c=mix(dry,red,smoothstep(.60,.82,ns(w*.045+40.))*.75);float pn=1.-smoothstep(${(POND.r + 1).toFixed(1)},${(POND.r + 15).toFixed(1)},distance(w,vec2(${POND.x.toFixed(1)},${POND.z.toFixed(1)})));c=mix(c,mix(grn,vec3(.34,.36,.13),n2),clamp(smoothstep(.50,.78,ns(w*.06+90.))*.75+pn*.85,0.,1.));float sh=cloudS(w);
      vC=(c*mix(.16,1.14,aT)*(1.+gust*.35*aT)+vec3(1.,.72,.36)*back*aT*aT*.55*(sh*2.-1.))*sh;
      if(aO.z>.86)vC=mix(vC,vec3(.86,.80,.66),aT*aT*.8);
      vT=aT;vec4 mvPosition=viewMatrix*vec4(W,1.);gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `varying vec3 vC;varying float vT;
    #include <fog_pars_fragment>
    void main(){gl_FragColor=vec4(vC,1.);
    #include <fog_fragment>
    }`
  });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; return me;
}

/* ---------- Parça birleştirme: her parça [geometri, renk, konum, açı°, ölçek, [pürüz, metal, ışıma]] ---------- */
const Gm = {
  box: (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl: (a, b, h, s = 8, o = false) => new THREE.CylinderGeometry(a, b, h, s, 1, o),
  sph: (r, w = 9, h = 7) => new THREE.SphereGeometry(r, w, h), ico: (r, d = 0) => new THREE.IcosahedronGeometry(r, d),
  cone: (r, h, s = 8) => new THREE.ConeGeometry(r, h, s), tor: (r, t, a = 6, b = 16) => new THREE.TorusGeometry(r, t, a, b),
  lathe: (p, s = 10) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), s),
  /* gövdesi y=0'dan aşağı uzanan uzuv */
  limb: (a, b, h, s = 7) => { const g = new THREE.CylinderGeometry(a, b, h, s); g.translate(0, -h / 2, 0); return g; }
};
function bake(parts) {
  const P = [], N = [], C = [], Q = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  for (const [geo, col, p = [0, 0, 0], r = [0, 0, 0], s = 1, mr = [.86, 0, 0]] of parts) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone(), wy = null; const own = geo.attributes.mr; if (mr[2] < 0) { const y = g.attributes.position; let a = 1e9, b = -1e9; for (let i = 0; i < y.count; i++) { a = Math.min(a, y.getY(i)); b = Math.max(b, y.getY(i)); } wy = i => { const t = (b - y.getY(i)) / (b - a); return mr[2] * t * t - .0001; }; wy = Array.from({ length: y.count }, (_, i) => wy(i)); }
    e.set(r[0] * DEG, r[1] * DEG, r[2] * DEG, r[3] || 'XYZ'); q.setFromEuler(e); const sc = Array.isArray(s) ? s : [s, s, s];
    m.compose(new V3(...p), q, new V3(...sc)); g.applyMatrix4(m); const n = g.attributes.position.count;
    for (const v of g.attributes.position.array) P.push(v); { const a = g.attributes.normal, d = a.normalized ? 127 : 1; for (const v of a.array) N.push(v / d); }
    c.set(col); /* Blender modeli kendi rengini taşır; col ona çarpan olur */
    if (own) { const a = g.attributes.color.array, b = g.attributes.mr.array; for (let i = 0; i < n * 3; i += 3) { C.push(a[i] * c.r, a[i + 1] * c.g, a[i + 2] * c.b); Q.push(b[i], b[i + 1], b[i + 2]); } }
    else for (let i = 0; i < n; i++) { C.push(c.r, c.g, c.b); Q.push(mr[0], mr[1], wy ? wy[i] : mr[2]); }
  }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  o.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); o.setAttribute('mr', new THREE.Float32BufferAttribute(Q, 3)); return o;
}
const WIND = { value: 0 };
/* Tek malzeme: pürüz/metal/ışıma tepe noktasından gelir; vurulma parlaması ve kut olup dağılma içerir. */
/* pürüzü .92 olan yüzeyler tuğla örgüsüyle boyanır; yatay yön yüzeyin kendi normalinden bulunur */
const BRICK = `if(vMr.x>.913&&vMr.x<.927){vec3 bn=normalize(cross(dFdx(vOP),dFdy(vOP)));if(abs(bn.y)<.75){vec3 bt=normalize(vec3(bn.z,0.,-bn.x));vec2 b=vec2(dot(vOP,bt)/.34,vOP.y/.115);b.x+=.5*mod(floor(b.y),2.);vec2 bi=floor(b),bf=abs(fract(b)-.5),fw=fwidth(b);float fd=1.-smoothstep(.25,.9,max(fw.x,fw.y));float mo=max(smoothstep(.40-fw.y,.47,bf.y),smoothstep(.455-fw.x,.485,bf.x));diffuseColor.rgb*=1.+fd*(.36*(h3(vec3(bi,floor(bn.x*3.+9.)))-.5)-.40*mo);}}`;
function actorMat(o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: o.flat !== false, envMapIntensity: o.env ?? .9 });
  const u = m.userData.u = { uFlash: { value: 0 }, uDis: { value: 0 }, uRim: { value: o.rim ?? .5 }, uSway: { value: o.sway || 0 }, uGhost: { value: o.ghost || 0 }, uGrain: { value: o.grain ?? .5 }, uT: WIND, uShade: CLOUD.shade, uCl: CLOUD.tex, uCo: CLOUD.off };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 mr;varying vec3 vMr;varying vec3 vOP;varying vec2 vWx;uniform float uSway,uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vMr=mr;vOP=position;
#ifdef USE_INSTANCING
vWx=(modelMatrix*instanceMatrix*vec4(position,1.)).xz;vOP+=instanceMatrix[3].xyz*.37;
#else
vWx=(modelMatrix*vec4(position,1.)).xz;
#endif
        if(uSway>0.&&mr.z<0.){float sw=-mr.z;
#ifdef USE_INSTANCING
vec3 wp=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
#else
vec3 wp=(modelMatrix*vec4(position,1.)).xyz;
#endif
float t=uT*2.6+wp.x*.7+wp.z*.9+position.y*1.2;transformed.x+=(.35+.45*sin(t))*sw*uSway;transformed.z+=.3*cos(t*.83)*sw*uSway;transformed.y+=.18*sin(t*.6)*sw*uSway;vMr.z=0.;}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMr;varying vec3 vOP;varying vec2 vWx;' + (o.cloud ? CLOUD_GL : '') + 'uniform float uFlash,uDis,uRim,uGhost,uT,uGrain,uShade;float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5);}float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}float hd(vec3 p){p=floor(p*26.);return fract(sin(dot(p,vec3(12.98,78.23,37.71)))*43758.5);}')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nfloat dn=hd(vOP);if(uDis>0.&&dn<uDis)discard;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMr.x;' + (o.cloud ? BRICK : '') + '{float g=smoothstep(.6,.92,vMr.x)*uGrain;float a=n3(vOP*2.3+3.)*.45+n3(vOP*9.)*.33+n3(vOP*31.)*.22;diffuseColor.rgb*=1.+(a-.5)*1.15*g;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.66,.52),smoothstep(.56,.70,n3(vOP*1.3+20.))*.6*g);diffuseColor.rgb*=' + (o.cloud ? 'cloudS(vWx)' : 'uShade') + ';}')
      .replace('#include <normal_fragment_maps>', `{float g=smoothstep(.72,.95,vMr.x)*uGrain;vec3 q=vOP*13.;if(g>.05)normal=normalize(normal+(vec3(n3(q),n3(q+17.),n3(q+31.))-.5)*.55*g);}`).replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMr.y;')
      .replace('#include <emissivemap_fragment>', `
        float rm=pow(1.-saturate(abs(dot(normalize(vViewPosition),normal))),3.);
        totalEmissiveRadiance+=diffuseColor.rgb*max(vMr.z,0.)+vec3(.55,.62,.5)*rm*uRim*.45+vec3(1.,.8,.55)*uFlash*.24;
        totalEmissiveRadiance+=vec3(.35,1.,.9)*uGhost*(rm*1.1+.10+.08*sin(uT*3.+vOP.y*9.));
        if(uDis>0.)totalEmissiveRadiance+=vec3(.4,1.6,1.4)*smoothstep(.16,0.,dn-uDis);`);
  };
  m.customProgramCacheKey = () => 'actor' + (o.flat !== false) + !!o.cloud; return m;
}

/* ---------- Dünya nesneleri ---------- */
function stoneGeo(seed, d = 2) {
  const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, r = 3.1 + seed;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = .62 + .46 * vnoise(x * 1.5 + r, y * 1.5 + z * 1.8 + r) + .26 * vnoise(x * 4 + r, y * 4.6 - z * 3.8 + r); p.setXYZ(i, x * n, y * n, z * n); } return g;
}
/* koçboynuzu desenli bayrak şeridi ve at kılı tuğ */
function tugParts(x, y, z, h, red = '#8e1f1c') {
  const L = [[Gm.cyl(.045, .06, h, 6), '#3b2c20', [x, y + h / 2, z]], [Gm.tor(.17, .03, 5, 12), '#c9a45a', [x, y + h + .16, z], [0, 0, 0], 1, [.35, .8, 0]], [Gm.cone(.05, .3, 6), '#c9a45a', [x, y + h + .5, z], [0, 0, 0], 1, [.35, .8, 0]]];
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, l = .7 + .25 * hash2(i, 3); L.push([new THREE.BoxGeometry(.04, l, .02, 1, 5, 1), i % 3 ? red : '#1d1512', [x + Math.cos(a) * .1, y + h - .1 - l / 2, z + Math.sin(a) * .1], [0, -a / DEG, 0], 1, [1, 0, -.75]]); }
  return L;
}
function makeProps(scene, balbalGeo) {
  const R = seeded(77), md = !!MD.rock0, mat = W.mat = actorMat({ rim: .22, sway: 1, grain: 1, cloud: 1, flat: !md }), add = (parts, cast = true) => { const m = new THREE.Mesh(bake(parts), mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
  const col = (x, z, r, h = 3) => W.cols.push({ x, z, r, h });
  const y = groundY, st = ['#8b8a80', '#7b7c74', '#969080', '#6d706b'], sc = () => st[Math.floor(R() * 4)];
  const rocks = md ? [MD.rock0.g, MD.rock1.g, MD.rock2.g] : [stoneGeo(0), stoneGeo(3), stoneGeo(8)];
  /* dikili ve yatık taşlar: model varsa kutu ölçüsüne göre gerilir */
  let mk = 0; const TN = ['#ffffff', '#e9e4d6', '#d9dcd6', '#f2e8d4'], tn = () => TN[mk++ % 4];
  const up = (w, h, d, c, p, r) => md ? [MD['mega' + mk % 3].g, tn(), p, r, [w / 2.2 * 1.06, h / 5.4, d / 1.4 * 1.06]] : [Gm.box(w, h, d), c, p, r];
  const flat = (w, h, d, c, p, r) => md ? [MD.lint.g, tn(), p, r, [w / 5.4, h * 1.06, d / 1.5 * 1.06]] : [Gm.box(w, h, d), c, p, r];

  /* uyuyan balballar: hepsi doğuya bakar */
  const pos = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 9; c++) { const x = -31 + c * 7.4 + (R() - .5) * 3.4, z = 22 + r * 7 + (R() - .5) * 3; if (pathDist(x, z) > 3 && R() > .34 && Math.hypot(x - 34, z - 52) > 8) pos.push([x, z]); }
  for (let k = 0; k < 26; k++) { const x = -120 + R() * 240, z = -60 + R() * 160; if (pathDist(x, z) > 7 && Math.hypot(x, z) < 128 && Math.hypot(x - 58, z - 14) > 14 && Math.hypot(x + 52, z - 52) > 9) pos.push([x, z]); }
  for (const [x, z] of [[-62, -38], [-82, -36], [-60, -23], [-83, -21], [12, -50], [-9, -50], [13, -66]]) pos.push([x, z]);
  const free = pos.filter(([x, z]) => Math.hypot(x - CAMP.x, z - CAMP.z) > 12 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 3 && SPAWNS.every(s => Math.hypot(s[1] - x, s[2] - z) > 2.4) && HEARTHS.every(s => Math.hypot(s.x - x, s.z - z) > 4) && PICKUPS.every(s => Math.hypot(s.x - x, s.z - z) > 3) && Math.hypot(x, z - 137) > 20);
  const im = new THREE.InstancedMesh(balbalGeo, mat, free.length), o = new THREE.Object3D();
  W.perch = []; free.forEach(([x, z], i) => { const s = .86 + R() * .36; o.position.set(x, y(x, z) - R() * .15, z); if (i % 3 === 0) W.perch.push([x, o.position.y + 1.46 * s, z]); o.rotation.set((R() - .5) * .16, PI / 2 + (R() - .5) * .14, (R() - .5) * .2); o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); col(x, z, .55 * s, 2); });
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);

  /* kayalar */
  rocks.forEach((g, gi) => { const n = 60, q = new THREE.InstancedMesh(bake([[g, md ? '#ffffff' : '#85847a']]), mat, n); for (let i = 0; i < n; i++) { let x, z, t = 0; do { const a = R() * TAU, r = Math.sqrt(R()) * 150; x = Math.cos(a) * r; z = Math.sin(a) * r; } while ((PICKUPS.some(p => Math.hypot(p.x - x, p.z - z) < 3.6) || pathDist(x, z) < 5 || Math.hypot(x - ARENA.x, z - ARENA.z) < 32 || Math.hypot(x - 58, z - 14) < 14 || Math.hypot(x, z - 110) < 12 || Math.hypot(x - CAMP.x, z - CAMP.z) < 13 || Math.hypot(x - POND.x, z - POND.z) < POND.r - 2 || Math.hypot(x + 14, z + 27) < 9) && t++ < 20); const s = .25 + Math.pow(R(), 3) * 2.6; o.position.set(x, y(x, z) + s * .1, z); o.rotation.set(R() * 3, R() * 6, R() * 3); o.scale.set(s, s * (.6 + R() * .5), s); o.updateMatrix(); q.setMatrixAt(i, o.matrix); if (s > .7) col(x, z, s * .85, s); } q.castShadow = q.receiveShadow = true; q.frustumCulled = false; scene.add(q); });

  /* çakıl: yolu ve toprağı dolduran küçük taşlar */
  { const n = 2600, q = new THREE.InstancedMesh(bake([[Gm.ico(1, 0), '#8f8270']]), mat, n); for (let i = 0; i < n; i++) { let x, z; if (i % 3) { const k = Math.floor(R() * (PATH.length - 1)), t = R(); x = lerp(PATH[k][0], PATH[k + 1][0], t) + (R() - .5) * 8; z = lerp(PATH[k][1], PATH[k + 1][1], t) + (R() - .5) * 8; } else { const a = R() * TAU, r = Math.sqrt(R()) * 28; x = ARENA.x + Math.cos(a) * r; z = ARENA.z + Math.sin(a) * r; } const s = .02 + Math.pow(R(), 4) * .13; o.position.set(x, y(x, z), z); o.rotation.set(R() * 3, R() * 6, R() * 3); o.scale.set(s * 1.3, s * .7, s); o.updateMatrix(); q.setMatrixAt(i, o.matrix); } q.receiveShadow = true; q.frustumCulled = false; scene.add(q); }

  /* açık kurgan kapısı */
  const dolmen = (x, z, s, ry) => { const b = y(x, z), c = Math.cos(ry), n = Math.sin(ry), pt = (a, f) => [x + a * c + f * n, z - a * n + f * c]; const L = [];
    for (const a of [-1.5, 1.5]) { const [px, pz] = pt(a * s, 0); L.push(up(.9 * s, 3.4 * s, 1.1 * s, sc(), [px, b + 1.5 * s, pz], [2, ry / DEG, a * 2])); col(px, pz, .75 * s); }
    L.push(flat(4.8 * s, .8 * s, 1.5 * s, sc(), [x, b + 3.5 * s, z], [0, ry / DEG, 1.5])); const [bx, bz] = pt(0, .6 * s); L.push([Gm.box(2.4 * s, 3 * s, .2), '#0b0f0f', [bx, b + 1.4 * s, bz], [0, ry / DEG, 0]]); col(bx, bz, 1.2 * s);
    for (const a of [-3, 3.2]) { const [px, pz] = pt(a * s, -.5); L.push(up(.8 * s, 1.8 * s, .7 * s, sc(), [px, b + .7 * s, pz], [6, ry / DEG + 20, a * 3])); col(px, pz, .6 * s); } add(L); };
  dolmen(0, 120.5, 1.15, 0); dolmen(-72, -36.2, .95, PI);
  { const b = y(4.5, 117); add([flat(3.6, .5, 1.6, '#7f8078', [4.8, b + .2, 116], [0, 34, 5])]); col(4.8, 116, 1.1, .6); }

  /* tuğlar yol gösterir */
  { const L = []; for (const [x, z] of [[3.6, 98], [-9, 80], [8.4, 56], [-3.6, 33], [15.5, 9], [6.5, -13], [-5, -36], [3.5, -71], [-3.5, -71], [40, 24], [47, 25]]) L.push(...tugParts(x, y(x, z) - .2, z, 3.6 + R() * .8)); add(L); }

  /* dilek ağacı */
  { const L = [], bx = -54, bz = 53, tips = []; const br = (p, d, l, r, n) => { const e = p.clone().addScaledVector(d, l), mid = p.clone().add(e).multiplyScalar(.5), eu = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d)); L.push([Gm.cyl(r * .66, r, l * 1.06, 6), n > 3 ? '#4a3b2c' : '#5b4a38', [mid.x, mid.y, mid.z], [eu.x / DEG, eu.y / DEG, eu.z / DEG]]); if (n <= 2) tips.push([p.clone().lerp(e, .5), e]); if (n) for (let i = 0; i < (n > 3 ? 4 : 3); i++) { const q = d.clone().add(new V3((R() - .5) * 1.7, R() * .35 - (n < 3 ? .28 : .05), (R() - .5) * 1.7)).normalize(); br(e, q, l * (.66 + R() * .16), r * .62, n - 1); } };
    if (MD.tree) { const b = y(bx, bz); L.push([MD.tree.g, '#ffffff', [bx, b, bz]]); const T = MD.tree.at.tips; for (let i = 0; i < T.length; i++) tips.push([0, 1].map(k => { const p = T[(i + k * 7) % T.length]; return new V3(bx + p[0], b + p[1], bz + p[2]); })); }
    else br(new V3(bx, y(bx, bz) - .3, bz), new V3(.1, 1, -.05).normalize(), 2.9, .55, 4);
    tips.forEach(([a, b], i) => { for (const p of [a, b]) if (R() > .28) { const l = .5 + R() * .7, rr = ['#a3221d', '#a3221d', '#c23a26', '#d9c9a0', '#1f7f80'][Math.floor(R() * 5)], ry = R() * 360; L.push([new THREE.BoxGeometry(.1, l, .012, 1, 4, 1), rr, [p.x, p.y - l / 2, p.z], [0, ry, 0], 1, [1, 0, -.8]]); } });
    add(L); col(bx, bz, .9, 5); }

  /* firuze kümbet: sekizgen gövde, külah çatı, çini kuşak */
  { const x = 58, z = 14, b = y(x, z), L = [], T = '#1f8f92', Bk = '#b08a5e', D = '#8c6a47';
    if (MD.kumbet) L.push([MD.kumbet.g, '#ffffff', [x, b, z], [0, 90, 0]]);
    else { L.push([Gm.cyl(6.4, 6.8, .7, 8), '#8d8a7c', [x, b + .25, z], [0, 22.5, 0]], [Gm.cyl(4.9, 5.1, 7.2, 8), Bk, [x, b + 4, z], [0, 22.5, 0]], [Gm.cyl(5.12, 5.12, .7, 8), T, [x, b + 6.3, z], [0, 22.5, 0], 1, [.35, .1, 0]], [Gm.cyl(5.3, 5.1, .4, 8), D, [x, b + 7.7, z], [0, 22.5, 0]], [Gm.cyl(.12, 5.35, 7, 8), T, [x, b + 11.3, z], [0, 22.5, 0], 1, [.32, .12, 0]], [Gm.sph(.3), '#c9a45a', [x, b + 15, z], [0, 0, 0], 1, [.3, .9, 0]]);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, px = Math.cos(a) * 4.72, pz = Math.sin(a) * 4.72, ry = 90 - a / DEG; L.push([Gm.box(2.5, 4.3, .22), i === 4 ? '#0b0f0f' : D, [x + px, b + 3.1, z + pz], [0, ry, 0]], [Gm.box(2.9, .28, .34), T, [x + px, b + 5.35, z + pz], [0, ry, 0], 1, [.35, .1, 0]]);
      for (let k = 0; k < 5; k++) L.push([Gm.box(.34, .34, .3), k % 2 ? T : '#e2d6b4', [x + px * 1.04 - Math.sin(a) * (k - 2) * .55, b + 6.3, z + pz * 1.04 + Math.cos(a) * (k - 2) * .55], [0, ry, 45], 1, [.35, .05, 0]]); } }
    const BM = [.92, 0, 0];
    /* yıkık taç kapı */
    const g = [46.5, 10], gb = y(...g); for (const s of [-1, 1]) { const h = s < 0 ? 7.4 : 5.2; L.push([Gm.box(1.7, h, 2.1), Bk, [g[0], gb + h / 2 - .3, g[1] + s * 2.9], [0, 0, 0], 1, BM], [Gm.box(1.76, .5, 2.2), T, [g[0], gb + h - 1.4, g[1] + s * 2.9], [0, 0, 0], 1, [.35, .1, 0]]); for (let k = 0; k < 4; k++) L.push([Gm.box(1.2 - k * .2, .5, .5), D, [g[0], gb + 3.6 + k * .5, g[1] + s * (1.7 - k * .36)], [0, 0, 0], 1, BM]); col(g[0], g[1] + s * 2.9, 1.4, 6); }
    L.push([Gm.box(1.7, 1.3, 3.4), Bk, [g[0], gb + 6.6, g[1] - 1.6], [0, 0, 0], 1, BM], [Gm.box(2.6, 1.2, 1.4), Bk, [g[0] + 3, gb + .3, g[1] + 5], [12, 40, 14], 1, BM]);
    for (const [px, pz, l, a] of [[52, 27, 7, 0], [64, 28, 5, 20], [70, 20, 6, 80], [49, -2, 6, -10], [61, -3, 8, 6]]) { const h = 1.2 + R() * 1.2; if (MD.wall0) { const m = Math.round(l / 1.42); for (let i = 0; i < m; i++) { const t = ((i + .5) / m - .5) * l, qx = px + Math.cos(a * DEG) * t, qz = pz - Math.sin(a * DEG) * t, k = h * (.72 + .5 * hash2(i, px)) / 2.05; L.push([MD['wall' + (i + (px | 0)) % 2].g, '#ffffff', [qx, y(qx, qz) + 1.0 * k - .1, qz], [0, a + (i % 2 ? 180 : 0), 0], [l / m / 1.52, k, 1]]); } } else L.push([Gm.box(l, h, .9), Bk, [px, y(px, pz) + h / 2 - .3, pz], [0, a, 0]]); const n = Math.ceil(l / 1.4); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; col(px + Math.cos(a * DEG) * t * l, pz - Math.sin(a * DEG) * t * l, .85, 1.5); } }
    add(L); col(x, z, MD.kumbet ? 6.9 : 5.6, 9); }

  /* ağıl: Tepegöz'ün taş çemberi */
  { const L = [], n = 24, Q = ARENA.r + .6, H = Array.from({ length: n }, () => 4.6 + R() * 3.2); for (let i = 1; i < n; i += 3) if (i + 1 < n) H[i + 1] = H[i] = Math.min(6.2, H[i]);
    for (let i = 1; i < n; i++) { const a = i / n * TAU + PI / 2, x = ARENA.x + Math.cos(a) * Q, z = ARENA.z + Math.sin(a) * Q, h = H[i], b = y(x, z), pair = i % 3 !== 0, k = pair ? 2 : 8; { const w = 2 + R() * .7, d = 1.2 + R() * .5, c = sc(); L.push(up(w, h, d, c, [x, b + h / 2 - .5, z], [(R() - .5) * k, 90 - a / DEG + (i % 2 ? 180 : 0), (R() - .5) * k])); } col(x, z, 1.35, h);
      if (i % 3 === 1 && i + 1 < n) { const a2 = a + TAU / n / 2, x2 = ARENA.x + Math.cos(a2) * Q * .997, z2 = ARENA.z + Math.sin(a2) * Q * .997, a3 = a + TAU / n, b3 = y(ARENA.x + Math.cos(a3) * Q, ARENA.z + Math.sin(a3) * Q); L.push(flat(TAU / n * Q + 2.1, 1, 1.6, sc(), [x2, (b + b3) / 2 + h - .5 + .28, z2], [0, 90 - a2 / DEG, Math.atan2(b - b3, TAU / n * Q) / DEG * -1])); } }
    const gz = ARENA.z + ARENA.r + .6, gb = y(0, gz); for (const s of [-1, 1]) { L.push(up(1.6, 7.6, 1.8, sc(), [s * 2.7, gb + 3.3, gz], [0, s < 0 ? 180 : 0, s * 2])); col(s * 2.7, gz, 1.1, 7); } L.push(flat(8.4, 1.2, 2, sc(), [0, gb + 7.4, gz], [0, 0, -1.5]));
    /* koç kafatasları ve kemikler */
    for (let i = 0; i < 16; i++) { const a = R() * TAU, r = 9 + R() * 14, x = ARENA.x + Math.cos(a) * r, z = ARENA.z + Math.sin(a) * r, b = y(x, z), f = R() * 360; if (MD.ram) L.push([MD.ram.g, '#ffffff', [x, b + .01, z], [8, f, (i % 3 - 1) * 9], 1.35]); else L.push([Gm.box(.22, .2, .42), '#d8ccb0', [x, b + .12, z], [0, f, 0]], [Gm.tor(.17, .05, 5, 10), '#b9a884', [x + .2, b + .2, z], [0, f, 30]], [Gm.tor(.17, .05, 5, 10), '#b9a884', [x - .2, b + .2, z], [0, f, -30]]); for (let k = 0; k < 3; k++) L.push([Gm.cyl(.03, .04, .6, 5), '#cfc3a6', [x + (R() - .5) * 1.4, b + .05, z + (R() - .5) * 1.4], [90, R() * 180, 0]]); }
    add(L); }

  /* ocaklar */
  HEARTHS.forEach(q => { const b = y(q.x, q.z), L = [[Gm.cyl(.95, 1.05, .12, 12), '#2b2622', [q.x, b + .03, q.z]]]; for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; L.push([rocks[i], md ? '#b9b2a6' : '#77756b', [q.x + Math.cos(a) * .85, b + .22, q.z + Math.sin(a) * .85], [0, i * 80, 0], [.42, .5, .42]]); } for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; L.push([rocks[i % 3], md ? (sc(), '#cfc8ba') : sc(), [q.x + Math.cos(a) * 1.15, b + .06, q.z + Math.sin(a) * 1.15], [0, i * 50, 0], .2]); } for (let i = 0; i < 4; i++) L.push([Gm.cyl(.06, .07, 1, 5), '#1c1512', [q.x, b + .2, q.z], [74, i * 45, 0]]); add(L); q.y = b; col(q.x, q.z, .95, .8); });

  /* yazıtlar */
  STONES.forEach(s => { s.y = y(s.x, s.z); const L = [MD.stele ? [MD.stele.g, '#ffffff', [s.x, s.y - .04, s.z]] : [Gm.box(.8, 1.5, .22), '#5d625c', [s.x, s.y + .65, s.z], [-5, 0, 2]]], zz = k => s.z + (MD.stele ? .104 : .125 - k * .018), tl = MD.stele ? 0 : -5; for (let k = 0; k < 4; k++) for (let i = 0; i < 5; i++) if (R() > .15) { const x = s.x - .27 + i * .135, yy = s.y + 1.18 - k * .22; L.push([Gm.box(.022, .13, .02), '#bff4e6', [x, yy, zz(k)], [tl, 0, (R() - .5) * 60], 1, [.6, 0, .9]]); if (R() > .4) L.push([Gm.box(.022, .08, .02), '#bff4e6', [x + .03, yy + .03, zz(k)], [tl, 0, 50], 1, [.6, 0, .9]]); } add(L); col(s.x, s.z, .45, 1); });
}

/* Demirkazık: göğü yere bağlayan, kırılmış demir kazık. */
function makeStake() {
  const m = new THREE.ShaderMaterial({ fog: false, vertexShader: 'varying vec3 p;varying vec3 n;void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
    fragmentShader: `varying vec3 p;varying vec3 n;void main(){float h=clamp(p.y/330.,0.,1.);vec3 c=mix(vec3(.64,.52,.32),vec3(.035,.075,.08),smoothstep(.16,.60,h));float r=pow(1.-abs(normalize(n).z),2.);c+=vec3(1.,.62,.28)*r*.55*smoothstep(.4,.9,h);c*=1.-.14*step(.5,fract(p.y*.045))*smoothstep(.2,.5,h);gl_FragColor=vec4(c,1.);}` });
  const g = new THREE.Group(), ad = (geo, x, y, z, rx = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, .3, rz); g.add(q); return q; };
  ad(new THREE.CylinderGeometry(15, 24, 190, 8), 0, 80, 0, 0, .012);
  for (const [r, y] of [[27, 22], [23, 80], [19, 138]]) ad(new THREE.CylinderGeometry(r, r, 7, 8), 0, y, 0);
  const R = seeded(4); g.userData.f = []; for (let i = 0; i < 11; i++) { const s = 4 + R() * 8; g.userData.f.push(ad(new THREE.BoxGeometry(s, s * 1.6, s), (R() - .5) * 38, 184 + i * 4.2, (R() - .5) * 20, R() * 3, R() * 3)); }
  ad(new THREE.CylinderGeometry(21, 13.5, 150, 8), 5, 306, 0, 0, -.05); ad(new THREE.CylinderGeometry(24, 24, 7, 8), 7, 352, 0, 0, -.05);
  g.position.set(0, -14, -720); return g;
}

/* ---------- Alev ---------- */
function makeFlame(s = 1, cool = 0) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: WIND, uK: { value: 1 }, uS: { value: s }, uCool: { value: cool } },
    vertexShader: 'varying vec2 u;uniform float uS,uK;void main(){u=uv;vec4 c=viewMatrix*modelMatrix*vec4(0.,0.,0.,1.);vec3 up=normalize(mat3(viewMatrix)*vec3(0.,1.,0.));c.xyz+=vec3(1.,0.,0.)*(uv.x-.5)*1.5*uS+up*uv.y*2.3*uS*(.35+.65*uK);gl_Position=projectionMatrix*c;}',
    fragmentShader: `varying vec2 u;uniform float uT,uK,uCool;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){vec2 p=u;p.x=(p.x-.5)*2.;float n=ns(vec2(p.x*2.2,p.y*2.6-uT*2.4))*.65+ns(vec2(p.x*5.,p.y*5.-uT*4.2))*.35;p.x+=(n-.5)*.9*p.y;float w=.62*(1.-p.y)*smoothstep(-.02,.16,p.y);float f=smoothstep(w,w*.15,abs(p.x))*smoothstep(1.,.3,p.y+n*.35);
    vec3 c=mix(vec3(1.,.13,.02),vec3(1.,.62,.16),smoothstep(.2,.75,f));c=mix(c,vec3(1.,.93,.7),smoothstep(.75,1.,f));vec3 k=mix(vec3(.05,.5,.48),vec3(.6,1.,.92),smoothstep(.2,.9,f));gl_FragColor=vec4(mix(c,k,uCool)*f*1.9*uK,1.);}` });
  const g = new THREE.PlaneGeometry(1, 1); const q = new THREE.Mesh(g, m); q.frustumCulled = false; return q;
}

/* yerde yayılan darbe halkası */
const waveMat = hot => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: WIND, uA: { value: 1 }, c: { value: new THREE.Color(hot ? '#ff9a4a' : '#8fd8c8') } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float uA,uT;uniform vec3 c;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float n=ns(vec2(u.x*70.,u.y*2.-uT*5.));float a=smoothstep(.25+n*.75,0.,u.y);gl_FragColor=vec4(mix(c,vec3(1.,.95,.8),a*a*.6)*a*uA*1.3,1.);}' });

/* Ağılın kapısı: ışıktan keçe perde */
function makeGate() {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: WIND, uK: { value: 1 } }, vertexShader: 'varying vec2 u;uniform float uT;void main(){u=uv;vec3 p=position;p.z+=sin(p.x*2.+uT*1.6)*.12*(1.-uv.y)+sin(p.y*1.4+uT)*.08;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
    fragmentShader: `varying vec2 u;uniform float uT,uK;float box(vec2 p,float r){return max(abs(p.x),abs(p.y))-r;}
    void main(){vec2 g=vec2(u.x*6.,u.y*9.);vec2 c=fract(g)-.5;float d=abs(c.x)+abs(c.y);float mo=smoothstep(.36,.33,abs(d-.36)*4.)+smoothstep(.13,.10,d);float row=step(.5,fract(g.y*.3333+.1));
    float w=.5+.5*sin(u.y*16.-uT*1.8+sin(u.x*7.+uT)*1.6);vec3 col=mix(vec3(.75,.95,.88),vec3(1.,.9,.66),w)*(.34+.4*mo*row);float e=smoothstep(0.,.08,u.x)*smoothstep(1.,.92,u.x);gl_FragColor=vec4(col*1.3,(.50+.35*mo*row+.1*w)*e*uK);}` });
  const q = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 7, 16, 16), m); return q;
}

/* ---------- Parçacıklar ---------- */
class Motes {
  constructor(n, add) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.s = new Float32Array(n * 2); this.v = new Float32Array(n * 3); this.d = Array.from({ length: n }, () => ({ l: 0, m: 1, g: 0, k: 0, h: 0, s: 0, a: 1 }));
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('sa', new THREE.BufferAttribute(this.s, 2));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uH: { value: 800 } }, vertexShader: 'attribute vec3 color;attribute vec2 sa;varying vec4 c;varying float sd;uniform float uH;void main(){c=vec4(color,sa.y);sd=float(gl_VertexID)*1.7;vec4 q=modelViewMatrix*vec4(position,1.);gl_PointSize=min(240.,sa.x*uH/-q.z);gl_Position=projectionMatrix*q;if(sa.y<=0.)gl_Position=vec4(2.,2.,2.,1.);}',
      fragmentShader: `varying vec4 c;varying float sd;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float d=length(gl_PointCoord-.5)*2.;${add ? '' : 'd+=(ns(gl_PointCoord*3.5+sd)-.35)*.9*smoothstep(.0,.6,d);'}float a=${add ? 'pow(max(1.-d,0.),1.6)' : 'smoothstep(1.,.1,d)*.42'};if(a<.01)discard;gl_FragColor=vec4(c.rgb*${add ? 'c.a*a*1.6,1.' : '1.,a*c.a'});}` });
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.col = new THREE.Color();
  }
  emit(x, y, z, vx, vy, vz, hex, size, life, o = {}) {
    const i = this.i = (this.i + 1) % this.n, d = this.d[i]; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.col.set(hex); this.c.set([this.col.r, this.col.g, this.col.b], i * 3);
    d.l = d.m = life; d.g = o.g || 0; d.k = o.drag || 0; d.h = o.home || 0; d.s = size; d.gr = o.grow || 0; d.a = o.a ?? 1;
  }
  burst(p, n, hex, sp, size, life, o = {}) { for (let i = 0; i < n; i++) { const a = rnd(TAU), b = rnd(-.4, 1), s = sp * rnd(.35, 1), c = Math.sqrt(1 - Math.min(1, b * b)); this.emit(p.x + rnd(-.1, .1), p.y + rnd(-.1, .1), p.z + rnd(-.1, .1), Math.cos(a) * c * s + (o.dx || 0), b * s + (o.up || 0), Math.sin(a) * c * s + (o.dz || 0), Array.isArray(hex) ? hex[i % hex.length] : hex, size * rnd(.6, 1.3), life * rnd(.6, 1.2), o); } }
  update(dt, hx, hy, hz) {
    for (let i = 0; i < this.n; i++) {
      const d = this.d[i], k = i * 3; if (d.l <= 0) { this.s[i * 2 + 1] = 0; continue; } d.l -= dt; const t = 1 - d.l / d.m;
      if (d.h && t > .3) { const x = hx - this.p[k], y = hy - this.p[k + 1], z = hz - this.p[k + 2], q = d.h * (t - .3) * 9 * dt, l = Math.hypot(x, y, z) || 1; const s = 6 + 24 * t; this.v[k] = lerp(this.v[k], x / l * s, clamp(q)); this.v[k + 1] = lerp(this.v[k + 1], y / l * s, clamp(q)); this.v[k + 2] = lerp(this.v[k + 2], z / l * s, clamp(q)); if (l < .5) d.l = 0; }
      this.v[k + 1] -= d.g * dt; const f = Math.exp(-d.k * dt); for (let a = 0; a < 3; a++) { this.v[k + a] *= f; this.p[k + a] += this.v[k + a] * dt; }
      this.s[i * 2] = d.s * (1 + d.gr * t); this.s[i * 2 + 1] = d.a * Math.min(1, t * 8) * (1 - t);
    }
    for (const a of ['position', 'color', 'sa']) this.g.attributes[a].needsUpdate = true;
  }
}

/* ---------- Son görüntü: köşe gölgesi, ışık huzmesi, ışıma, ton eğrisi, renk ---------- */
class Post {
  constructor(r) {
    this.r = r; const H = THREE.HalfFloatType, rt = () => new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false }); this.a = new THREE.WebGLRenderTarget(4, 4, { type: H, samples: 4 }); this.a.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); this.b = rt(); this.c = rt(); this.e = rt(); this.o = rt(); this.p = rt(); this.on = { ao: true, rays: true, sharp: true };
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.v = new V3();
    const v = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: v, fragmentShader: f }), V2 = () => ({ value: new THREE.Vector2() });
    this.blur = M(`varying vec2 u;uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 s=vec3(0.);float w=0.;for(int i=-6;i<=6;i++){float g=exp(-float(i*i)/14.);vec3 c=min(texture2D(t,u+d*float(i)).rgb,vec3(6.));if(th>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.7,l);}s+=c*g;w+=g;}gl_FragColor=vec4(s/w,1.);}`, { t: { value: null }, d: V2(), th: { value: 0 } });
    /* köşe gölgesi: derinlikten, yarım çözünürlükte. r: açıklık, g: uzaklık */
    this.ao = M(`varying vec2 u;uniform highp sampler2D d;uniform mat4 ip;uniform float pr,as;
      vec3 vp(vec2 q){float z=texture2D(d,q).x;vec4 p=ip*vec4(q*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}
      void main(){vec3 p=vp(u);float z=-p.z;if(z>65.){gl_FragColor=vec4(1.,z,0.,1.);return;}
      vec3 n=normalize(cross(dFdx(p),dFdy(p)));float R=mix(.5,1.1,smoothstep(5.,30.,z)),sr=min(R*pr/z,.16);
      float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283,o=0.;
      for(int i=0;i<12;i++){float k=(float(i)+.6)/12.;a+=2.39996;vec3 v=vp(u+vec2(cos(a)/as,sin(a))*k*sr)-p;float l=length(v)+1e-4;o+=max(0.,dot(v,n)/l-.14)*smoothstep(R*1.7,R*.2,l);}
      gl_FragColor=vec4(mix(clamp(1.-o/12.*2.7,0.,1.),1.,smoothstep(30.,65.,z)),z,0.,1.);}`, { d: { value: null }, ip: { value: new THREE.Matrix4() }, pr: { value: 1 }, as: { value: 1 } });
    this.aob = M(`varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec2 c=texture2D(t,u).rg;float s=0.,w=0.;for(int x=-2;x<2;x++)for(int y=-2;y<2;y++){vec2 q=texture2D(t,u+(vec2(x,y)+.5)*px).rg;float k=exp(-abs(q.g-c.g)/(c.g*.03+.05));s+=q.r*k;w+=k;}gl_FragColor=vec4(w>.01?s/w:c.r,c.g,0.,1.);}`, { t: { value: null }, px: V2() });
    /* Tündük'ten süzülen huzmeler: yalnız açık göğün parlaklığı ışınsal yayılır */
    this.ray = M(`varying vec2 u;uniform sampler2D t;uniform highp sampler2D d;uniform vec2 s;uniform float as;void main(){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));vec2 st=(s-u)*.92/26.;vec2 q=u+st*j;vec3 c=vec3(0.);for(int i=0;i<26;i++){if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&texture2D(d,q).x>.99999){vec3 k=texture2D(t,q).rgb;vec2 e=(q-s)*vec2(as,1.);c+=min(k,vec3(2.4))*smoothstep(.42,.05,length(e));}q+=st;}gl_FragColor=vec4(c/26.,1.);}`, { t: { value: null }, d: { value: null }, s: V2(), as: { value: 1 } });
    this.fin = M(`varying vec2 u;uniform sampler2D t,b,o,e;uniform highp sampler2D d;uniform float uHurt,uGray,uT,uFade,uAO,uRay,uSh,uDof,uF,as;uniform vec2 px,nf;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      float lz(vec2 q){float z=texture2D(d,q).x*2.-1.;return 2.*nf.x*nf.y/(nf.y+nf.x-z*(nf.y-nf.x));}
      void main(){vec3 c=texture2D(t,u).rgb;
      if(uSh>0.){vec3 m=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25;c=max(c+clamp((c-m)*uSh,-.12,.12),vec3(0.));}
      if(uDof>0.){float z=lz(u),k=clamp(z<uF?(uF-z)/uF*1.7:(z-uF)/z*.55,0.,1.)*uDof;if(k>.02){vec3 s=c;float w=1.,a=0.;for(int i=1;i<22;i++){a+=2.39996;float r=sqrt(float(i)/22.);vec2 q=u+vec2(cos(a)/as,sin(a))*r*k*.011;float zz=lz(q);float g=zz>z-.6||zz<uF*.8?1.:.08;s+=min(texture2D(t,q).rgb,vec3(5.))*g;w+=g;}c=s/w;}}
      if(uAO>0.){float ao=texture2D(o,u).r;c*=mix(vec3(1.),mix(vec3(.10,.13,.17),vec3(1.),ao),uAO);}
      c+=texture2D(e,u).rgb*uRay;c+=texture2D(b,u).rgb*.62;vec2 q=u-.5;float vg=1.-dot(q,q)*.95;c*=vg*.95;
      float l=dot(c,vec3(.25,.6,.15));c=mix(vec3(l),c,1.13);c=mix(c,vec3(l)*vec3(.72,.86,.88),uGray);c=aces(c*1.0);
      c=mix(c,c*vec3(.95,1.,1.05)+vec3(0.,.007,.014),1.-smoothstep(0.,.55,l));
      c=mix(c,vec3(.45,.02,.01),uHurt*smoothstep(.12,.75,length(q)));c*=1.-uFade;
      c=mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
      c+=(fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.98,78.23)))*43758.5)-.5)*.018;gl_FragColor=vec4(c,1.);}`,
      { t: { value: null }, b: { value: null }, o: { value: null }, e: { value: null }, d: { value: null }, uHurt: { value: 0 }, uGray: { value: 0 }, uT: { value: 0 }, uFade: { value: 1 }, uAO: { value: 1 }, uRay: { value: 0 }, uSh: { value: 0 }, uDof: { value: 0 }, uF: { value: 5 }, as: { value: 1 }, px: V2(), nf: V2() });
  }
  size(w, h) { this.W = w; this.H = h; this.a.setSize(w, h); const x = Math.max(2, w >> 2), y = Math.max(2, h >> 2); for (const t of [this.b, this.c, this.e]) t.setSize(x, y); this.w = x; this.h = y; for (const t of [this.o, this.p]) t.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(s, c) {
    const r = this.r, B = this.blur.uniforms, F = this.fin.uniforms, as = this.W / this.H; r.setRenderTarget(this.a); r.render(s, c); const D = this.a.depthTexture;
    if (this.on.ao) { const A = this.ao.uniforms; A.d.value = D; A.ip.value.copy(c.projectionMatrixInverse); A.pr.value = c.projectionMatrix.elements[5] * .5; A.as.value = as; this.pass(this.ao, this.o); this.aob.uniforms.t.value = this.o.texture; this.aob.uniforms.px.value.set(2 / this.W, 2 / this.H); this.pass(this.aob, this.p); F.o.value = this.p.texture; } F.uAO.value = this.on.ao ? .9 : 0;
    B.t.value = this.a.texture; B.th.value = 1.0; B.d.value.set(1.2 / this.w, 0); this.pass(this.blur, this.b);
    B.t.value = this.b.texture; B.th.value = 0; B.d.value.set(0, 1.2 / this.h); this.pass(this.blur, this.c);
    B.t.value = this.c.texture; B.d.value.set(2.6 / this.w, 0); this.pass(this.blur, this.b); B.t.value = this.b.texture; B.d.value.set(0, 2.6 / this.h); this.pass(this.blur, this.c);
    /* huzme */
    const v = this.v.copy(RING_DIR).applyMatrix3(new THREE.Matrix3().setFromMatrix4(c.matrixWorldInverse)); let k = 0;
    if (this.on.rays && v.z < -.05) { const x = -v.x / v.z * c.projectionMatrix.elements[0], y = -v.y / v.z * c.projectionMatrix.elements[5]; k = 1 - sstep(1.15, 2.1, Math.max(Math.abs(x), Math.abs(y))); if (k > 0) { const R = this.ray.uniforms; R.t.value = this.a.texture; R.d.value = D; R.s.value.set(x * .5 + .5, y * .5 + .5); R.as.value = as; this.pass(this.ray, this.b); B.t.value = this.b.texture; B.th.value = 0; B.d.value.set(.8 / this.w, .8 / this.h); this.pass(this.blur, this.e); } }
    F.uRay.value = k * .36; F.e.value = this.e.texture; F.d.value = D; F.as.value = as; F.nf.value.set(c.near, c.far); F.px.value.set(1 / this.W, 1 / this.H); F.uSh.value = this.on.sharp ? .55 : 0;
    F.t.value = this.a.texture; F.b.value = this.c.texture; this.pass(this.fin, null);
  }
}
