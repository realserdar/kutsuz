'use strict';
/* Bozkırın canlılığı: göl, çiçek, kamış, çalı, oba, kuşlar, yılkı, ak geyik ve Kam Ana. */

/* ---------- Göl: göğü ve kıyıyı yansıtır ---------- */
class Water {
  constructor(scene, sky, hTex) {
    const U = sky.material.uniforms; this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); this.cam = new THREE.PerspectiveCamera(); this.tm = new THREE.Matrix4(); this.rip = Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 9, 0)); this.ri = 0; this.on = true;
    this.m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: true,
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: U.uT, uDim: U.uDim, cTop: U.cTop, cMid: U.cMid, cHor: U.cHor, cWarm: U.cWarm, C: U.C, tm: { value: this.tm }, tr: { value: this.rt.texture }, uM: { value: 0 }, uH: { value: hTex }, rp: { value: this.rip } },
      vertexShader: `varying vec3 p;varying vec4 q;uniform mat4 tm;
      #include <fog_pars_vertex>
      void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;q=tm*w;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`,
      fragmentShader: `#define NOST
      varying vec3 p;varying vec4 q;uniform sampler2D tr,uH;uniform float uM;uniform vec4 rp[8];${SKY_GL}
      #include <fog_pars_fragment>
      float wv(vec2 x){return ns(x*1.1+vec2(uT*.35,uT*.12))*.55+ns(x*2.7-vec2(uT*.3,-uT*.42))*.3+ns(x*6.5+vec2(uT*.6,uT*.5))*.15;}
      void main(){vec2 w=p.xz;float dc=distance(p,cameraPosition),dep=p.y-texture2D(uH,(w+${(W.S / 2).toFixed(1)})/${W.S.toFixed(1)}*${((W.N - 1) / W.N).toFixed(6)}+${(.5 / W.N).toFixed(6)}).r;if(dep<-.02)discard;
      float e=.05,h0=wv(w);vec2 g=vec2(wv(w+vec2(e,0.))-h0,wv(w+vec2(0.,e))-h0)/e*.085*mix(1.,.35,smoothstep(8.,40.,dc));
      for(int i=0;i<8;i++){vec2 d=w-rp[i].xy;float l=length(d),a=rp[i].z;if(a<2.2&&l<5.){float r=l-a*1.7;g+=d/max(l,.05)*cos(r*9.)*exp(-r*r*5.)*rp[i].w*(1.-a/2.2)*.34;}}
      vec3 N=normalize(vec3(-g.x,1.,-g.y)),V=normalize(p-cameraPosition),R=reflect(V,N);R.y=abs(R.y)+.004;
      vec3 sk=skyCol(normalize(R));vec4 f=texture2D(tr,q.xy/q.w+g*.11);sk=mix(sk,f.rgb/max(f.a,.01),clamp(f.a,0.,1.)*uM);
      float fr=mix(.16,1.,pow(1.-max(dot(-V,N),0.),3.2));
      vec3 c=mix(mix(vec3(.13,.11,.055),vec3(.012,.055,.058),smoothstep(0.,1.,dep)),min(sk,vec3(3.)),fr);
      float fo=smoothstep(.10,.03,dep-.035*sin(uT*.9+h0*9.))*smoothstep(.36,.62,h0+.12);c=mix(c,vec3(.62,.66,.56),fo*.5);
      gl_FragColor=vec4(c,smoothstep(-.02,.22,dep)*mix(.80,1.,fr));
      #include <fog_fragment>
      }` });
    const g = new THREE.CircleGeometry(POND.r + 6, 40); g.rotateX(-PI / 2); this.o = new THREE.Mesh(g, this.m); this.o.position.set(POND.x, POND.y, POND.z); this.o.renderOrder = 1; scene.add(this.o);
  }
  ripple(x, z, a = 1) { this.rip[this.ri = (this.ri + 1) % 8].set(x, z, 0, a); }
  step(dt) { for (const r of this.rip) r.z += dt; }
  /* düzlem yansıması: gölü görürken sahneyi su çizgisinin altından bir kez daha çizer */
  mirror(r, scene, c, hide) {
    const P = c.position, far = Math.hypot(P.x - POND.x, P.z - POND.z), d = c.getWorldDirection(new V3()), ahead = (POND.x - P.x) * d.x + (POND.z - P.z) * d.z > -POND.r; this.m.uniforms.uM.value = 0; this.o.visible = far < 150; if (!this.on || far > 62 || !ahead) return;
    const y = POND.y, v = this.cam, t = d.clone().add(P); v.position.set(P.x, 2 * y - P.y, P.z); v.up.set(0, 1, 0); v.lookAt(t.x, 2 * y - t.y, t.z); v.updateMatrixWorld(); v.projectionMatrix.copy(c.projectionMatrix); v.matrixWorldInverse.copy(v.matrixWorld).invert();
    this.tm.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const pl = new THREE.Plane(new V3(0, 1, 0), -(y - .04)).applyMatrix4(v.matrixWorldInverse), cp = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = v.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(cp.x) + e[8]) / e[0], (Math.sign(cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cp.multiplyScalar(2 / cp.dot(q)); e[2] = cp.x; e[6] = cp.y; e[10] = cp.z + 1; e[14] = cp.w; v.projectionMatrixInverse.copy(v.projectionMatrix).invert();
    const vis = hide.map(o => o.visible); hide.forEach(o => o.visible = false); this.o.visible = false; const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.render(scene, v); r.shadowMap.autoUpdate = au; hide.forEach((o, i) => o.visible = vis[i]); this.o.visible = true; this.m.uniforms.uM.value = 1;
  }
  size(w, h) { this.rt.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)); }
}

/* ---------- Çiçekler: ot gibi oyuncunun çevresinde sarılır ---------- */
function makeFlowers(count) {
  const g = new THREE.InstancedBufferGeometry(), v = [], ix = [], R = seeded(8), pu = (x, y, z, k) => (v.push(x, y, z, k), v.length / 4 - 1);
  for (const a of [0, PI / 2]) { const c = Math.cos(a) * .008, s = Math.sin(a) * .008, o = [pu(-c, 0, -s, 0), pu(c, 0, s, 0), pu(-c * .6, 1, -s * .6, 0), pu(c * .6, 1, s * .6, 0)]; ix.push(o[0], o[1], o[2], o[2], o[1], o[3]); }
  for (let i = 0; i < 5; i++) { const m = i / 5 * TAU, P = (a, r, y, k) => pu(Math.cos(m + a) * r, y, Math.sin(m + a) * r, k), c = pu(0, 1, 0, 1), p1 = P(-.58, .036, 1.012, 1.9), p2 = P(.58, .036, 1.012, 1.9), t1 = P(-.40, .062, 1.045, 2.7), t2 = P(.40, .062, 1.045, 2.7), t = P(0, .072, 1.052, 3); ix.push(c, p1, p2, p1, t1, p2, p2, t1, t2, t1, t, t2); }
  for (const s of [1, -1]) { const a = pu(0, .3, 0, 0), b = pu(.10 * s, .52, .03, 0), c = pu(.02 * s, .36, .02, 0); ix.push(a, b, c); }
  const ib = new THREE.InterleavedBuffer(new Float32Array(v), 4); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('aK', new THREE.InterleavedBufferAttribute(ib, 1, 3)); g.setIndex(ix);
  const o = new Float32Array(count * 3); for (let i = 0; i < count; i++) o.set([R(), R(), R()], i * 3); g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 3)); g.instanceCount = count;
  const m = new THREE.ShaderMaterial({
    fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uT: { value: 0 }, uC: { value: new V3() }, uP: { value: new V3() }, uH: { value: W.tex }, uCl: CLOUD.tex, uCo: CLOUD.off },
    vertexShader: `attribute vec3 aO;attribute float aK;uniform float uT;uniform vec3 uC,uP;uniform sampler2D uH;varying vec3 vC;
    #include <fog_pars_vertex>
    ${CLOUD_GL}
    float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
    void main(){const float Z=64.;vec2 w=aO.xy*Z;w=mod(w-uC.xz+Z*.5,Z)-Z*.5+uC.xz;
      vec2 hm=texture2D(uH,(w+${(W.S / 2).toFixed(1)})/${W.S.toFixed(1)}*${((W.N - 1) / W.N).toFixed(6)}+${(.5 / W.N).toFixed(6)}).rg;
      float a=ns(w*.075+60.),b=ns(w*.075+130.),c=ns(w*.09+200.),q=max(a,max(b,c));
      float k=smoothstep(.62,.80,q+(aO.z-.5)*.22)*smoothstep(.25,.7,hm.g)*smoothstep(Z*.5,Z*.38,distance(w,uC.xz))*smoothstep(.6,2.,distance(w,cameraPosition.xz));
      float r=aO.z*37.;vec3 p=position;float hd=step(.5,aK);p.xz=mat2(cos(r),sin(r),-sin(r),cos(r))*p.xz*mix(1.,.85+aO.z*.8,hd);float t=.42+aO.z*.38;
      float gu=ns(w*.05+vec2(uT*.55,uT*.12));vec2 wd=vec2(1.,.25)*(.05+.26*gu*gu+.03*sin(uT*3.4+w.x*2.))*position.y*position.y;vec2 aw=w-uP.xz;float pd=length(aw);wd+=aw/max(pd,.1)*smoothstep(1.,.2,pd)*.4*position.y;
      p.y=p.y*t;p.xz+=wd;p*=step(.05,k)*(.55+.45*k);
      vec3 col=a>=q?vec3(.86,.045,.02):b>=q?vec3(.92,.88,.74):vec3(.16,.22,.82);col=mix(col,col*vec3(1.1,1.5,1.3)+.03,smoothstep(1.5,3.,aK)*.5);
      vC=(hd>.5?mix(a>=q?vec3(.02,.012,.012):vec3(.95,.62,.08),col,smoothstep(1.,1.6,aK)):vec3(.16,.22,.07)*(.4+position.y))*cloudS(w)*1.15;
      vec4 mvPosition=viewMatrix*vec4(w.x+p.x,hm.r+p.y-.02,w.y+p.z,1.);gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `varying vec3 vC;
    #include <fog_pars_fragment>
    void main(){gl_FragColor=vec4(vC,1.);
    #include <fog_fragment>
    }` });
  const q = new THREE.Mesh(g, m); q.frustumCulled = false; return q;
}

/* ---------- Kamış, çalı, oba ---------- */
function makeScrub(scene) {
  const R = seeded(19), o = new THREE.Object3D(), mat = W.mat, y = groundY, put = (geo, n, f, cast) => { const q = new THREE.InstancedMesh(geo, mat, n); let c = 0; for (let i = 0; i < n * 6 && c < n; i++) { const p = f(); if (!p) continue; o.position.set(p[0], y(p[0], p[1]) - (p[3] || 0), p[1]); o.rotation.set((R() - .5) * .16, R() * TAU, (R() - .5) * .16); o.scale.setScalar(p[2]); o.updateMatrix(); q.setMatrixAt(c++, o.matrix); } q.count = c; q.castShadow = !!cast; q.receiveShadow = true; q.frustumCulled = false; scene.add(q); return q; };
  /* kamış öbeği */
  { const L = []; for (let i = 0; i < 9; i++) { const a = R() * TAU, d = R() * .22, h = 1.3 + R() * .9, x = Math.cos(a) * d, z = Math.sin(a) * d, t = (R() - .5) * 14; L.push([new THREE.CylinderGeometry(.011, .003, h, 3, 4), i % 3 ? '#8d8a45' : '#6f7a3c', [x, h / 2, z], [t, R() * 180, t], 1, [1, 0, .9 * -.35]]); if (i % 3 === 0) L.push([new THREE.CapsuleGeometry(.021, .15, 3, 8), '#5a3a22', [x - Math.sin(t * DEG) * h * .5, h * 1.0, z + Math.sin(t * DEG) * h * .5], [t, 0, t], 1, [1, 0, 0]]); }
    /* sallanma ters: uç oynar */ const g = bake(L.map(q => { if (q[5] && q[5][2] < 0) { q[3] = [q[3][0] + 180, q[3][1], q[3][2]]; } return q; })); put(g, COARSE ? 90 : 170, () => { const a = R() * TAU, d = POND.r + (R() - .5) * 5, x = POND.x + Math.cos(a) * d, z = POND.z + Math.sin(a) * d, dep = POND.y - y(x, z); return dep > -.12 && dep < .5 && Math.sin(a * 3 + 1) > -.35 && Math.cos(a) < .78 ? [x, z, .75 + R() * .5] : null; }, true); }
  /* geven: dikenli bozkır çalısı */
  { const L = [[Gm.ico(.24, 1), '#5c5f3c', [0, .1, 0], [0, 0, 0], [1, .7, 1], [1, 0, 0]]]; for (let i = 0; i < 46; i++) { const a = R() * TAU, e = R() * 1.35, l = .24 + R() * .16, d = new V3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), u = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d)); L.push([Gm.cone(.028, l, 4), ['#8a8a54', '#767b46', '#a19a62'][i % 3], [d.x * (.16 + l / 2), .08 + d.y * (.12 + l / 2), d.z * (.16 + l / 2)], [u.x / DEG, u.y / DEG, u.z / DEG], 1, [1, 0, 0]]); }
    put(bake(L), COARSE ? 110 : 240, () => { const a = R() * TAU, r = Math.sqrt(R()) * 128, x = Math.cos(a) * r, z = Math.sin(a) * r; return pathDist(x, z) > 2.6 && Math.hypot(x - ARENA.x, z - ARENA.z) > 28 && Math.hypot(x - POND.x, z - POND.z) > POND.r + 2 && Math.hypot(x - CAMP.x, z - CAMP.z) > 8 && Math.hypot(x - 58, z - 14) > 9 ? [x, z, .7 + R() * 1.5] : null; }, true); }
}

function makeCamp(scene) {
  const R = seeded(41), L = [], y = groundY, X = CAMP.x, Z = CAMP.z, col = (x, z, r, h = 3) => W.cols.push({ x, z, r, h }), FE = '#d6c9a8', RD = '#9c2a20', T = '#1f8f92', WD = '#5b4028', q = [1, 0, 0];
  const yurt = (cx, cz, r, door) => { const b = y(cx, cz) - .1; L.push([Gm.cyl(r, r * 1.02, 1.75, 44), FE, [cx, b + .87, cz], [0, 0, 0], 1, q], [Gm.lathe([[r * 1.03, 0], [r * .86, .62], [r * .55, 1.18], [r * .26, 1.5], [r * .24, 1.52]], 44), '#cbbd9a', [cx, b + 1.72, cz], [0, 0, 0], 1, q], [Gm.tor(r * .25, .07, 6, 16), WD, [cx, b + 3.28, cz], [90, 0, 0]]);
    for (const h of [.35, 1.0, 1.62]) L.push([Gm.cyl(r * 1.022, r * 1.03, .07, 44, true), h > 1.5 ? RD : '#8a7550', [cx, b + h, cz], [0, 0, 0], 1, q]);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; L.push([Gm.box(.30, .30, .02), i % 2 ? RD : T, [cx + Math.sin(a) * r * 1.025, b + 1.36, cz + Math.cos(a) * r * 1.025], [0, a / DEG, 45], [.72, .72, 1], q]); }
    { const P = [[1.045, 0], [.875, .62], [.565, 1.18], [.27, 1.51]]; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .13; for (let k = 0; k < 3; k++) { const u = P[k], v = P[k + 1], dr = (v[0] - u[0]) * r, dy = v[1] - u[1]; L.push([Gm.cyl(.02, .02, Math.hypot(dr, dy), 4), '#8a6f45', [cx + Math.sin(a) * (u[0] + v[0]) / 2 * r, b + 1.74 + (u[1] + v[1]) / 2, cz + Math.cos(a) * (u[0] + v[0]) / 2 * r], [Math.atan2(dr, dy) / DEG, a / DEG, 0, 'YXZ'], 1, q]); } } }
    L.push([Gm.box(1.2, 1.6, .14), WD, [cx + Math.sin(door) * r * 1.02, b + .85, cz + Math.cos(door) * r * 1.02], [0, door / DEG, 0]], [Gm.box(.98, 1.42, .16), RD, [cx + Math.sin(door) * r * 1.03, b + .82, cz + Math.cos(door) * r * 1.03], [0, door / DEG, 0], 1, q], [Gm.box(.3, .3, .18), '#e2d6b4', [cx + Math.sin(door) * r * 1.04, b + .95, cz + Math.cos(door) * r * 1.04], [0, door / DEG, 45], 1, q]); col(cx, cz, r + .15, 3); };
  yurt(X + 4.6, Z - 3.4, 2.9, -.95);
  /* yanık yurt: kafesi ve sırıkları kalmış, Tündük'ü eğik */
  { const cx = X - 1.5, cz = Z - 7.2, r = 2.6, b = y(cx, cz) - .1, BK = '#241c17'; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; if (a > .1 && a < 1.0) continue; for (const s of [1, -1]) L.push([Gm.cyl(.022, .022, 1.7 * (.55 + R() * .45), 4), BK, [cx + Math.sin(a) * r, b + .65, cz + Math.cos(a) * r], [0, a / DEG, s * 32], 1, q]); }
    for (let i = 0; i < 13; i++) { const a = i / 13 * TAU, l = R() > .3 ? 2.7 : 1.2, m = l / 2; L.push([Gm.cyl(.03, .035, l, 5), BK, [cx + Math.sin(a) * (r - m * .82), b + 1.45 + m * .56, cz + Math.cos(a) * (r - m * .82)], [-56, a / DEG, 0, 'YXZ'], 1, q]); }
    L.push([Gm.tor(.5, .06, 6, 16), '#3a2a1e', [cx, b + 2.9, cz], [78, 0, 12]], [Gm.box(.06, .06, 1), '#3a2a1e', [cx, b + 2.9, cz], [-12, 30, 0]], [Gm.box(.06, .06, 1), '#3a2a1e', [cx, b + 2.9, cz], [-12, 120, 0]], [Gm.cyl(r * .9, r * .95, .06, 16), '#1a1512', [cx, b + .12, cz], [0, 0, 0], 1, q]); col(cx, cz, r + .1, 2.6); }
  /* kazan */
  { const b = y(X, Z); L.push([Gm.cyl(.7, .8, .08, 28), '#241e1a', [X, b + .03, Z]], [Gm.sph(.42, 26, 16), '#2f2b28', [X, b + .82, Z], [0, 0, 0], [1, .8, 1], [.5, .7, 0]], [Gm.tor(.4, .035, 5, 16), '#3a3633', [X, b + 1.0, Z], [90, 0, 0], 1, [.5, .7, 0]]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; L.push([Gm.cyl(.03, .035, 2.3, 5), WD, [X + Math.sin(a) * .42, b + 1.05, Z + Math.cos(a) * .42], [-21, a / DEG, 0, 'YXZ']]); } for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; L.push([MD.rock0 ? MD['rock' + i % 3].g : Gm.ico(.13, 0), MD.rock0 ? '#a39b8d' : '#77756b', [X + Math.sin(a) * .78, b + .06, Z + Math.cos(a) * .78], [i * 40, i * 60, 0], MD.rock0 ? .15 : 1]); } col(X, Z, .85, 1); }
  /* kağnı */
  { const cx = X - 5.2, cz = Z + 1.6, b = y(cx, cz); L.push([Gm.box(1.5, .1, 2.5), WD, [cx, b + .82, cz], [7, 24, 0, 'YXZ']]); for (const s of [1, -1]) { L.push([Gm.box(.07, .26, 2.5), '#7a5a3a', [cx + s * .72 * Math.cos(24 * DEG), b + .98, cz - s * .72 * Math.sin(24 * DEG)], [7, 24, 0, 'YXZ']], [Gm.cyl(.72, .72, .1, 30), '#4a3421', [cx + s * .92 * Math.cos(24 * DEG), b + .7, cz - s * .92 * Math.sin(24 * DEG)], [0, 24, 90]], [Gm.cyl(.14, .14, .16, 8), '#54595a', [cx + s * .94 * Math.cos(24 * DEG), b + .7, cz - s * .94 * Math.sin(24 * DEG)], [0, 24, 90], 1, [.5, .7, 0]]); } L.push([Gm.cyl(.05, .06, 2.4, 6), WD, [cx + Math.sin(24 * DEG) * 2.1, b + .5, cz + Math.cos(24 * DEG) * 2.1], [98, 24, 0, 'YXZ']]); for (let i = 0; i < 5; i++) L.push([Gm.sph(.26 + R() * .1, 7, 6), ['#a58d5e', '#8b744c'][i % 2], [cx + (R() - .5) * .8, b + 1.1, cz + (R() - .5) * 1.5], [0, R() * 90, 0], [1, .8, 1], q]); col(cx, cz, 1.35, 1); }
  /* kilimler */
  { const cx = X + 1.2, cz = Z + 5.4, b = y(cx, cz); for (const s of [-1, 1]) L.push([Gm.cyl(.05, .06, 2, 6), WD, [cx + s * 1.9, b + .95, cz]]); L.push([Gm.cyl(.035, .035, 4, 6), WD, [cx, b + 1.85, cz], [0, 0, 90]]); [[-1, RD, T], [.75, '#23484e', '#e2b05a']].forEach(([dx, c1, c2]) => { L.push([new THREE.BoxGeometry(1.45, 1.3, .03, 1, 5, 1), c1, [cx + dx, b + 1.2, cz], [0, 0, 0], 1, q]); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) L.push([Gm.box(.2, .2, .045), (r + c) % 2 ? c2 : '#e2d6b4', [cx + dx - .52 + c * .35, b + 1.5 - r * .28, cz], [0, 0, 45], .8, q]); L.push([Gm.box(1.45, .07, .036), '#e2d6b4', [cx + dx, b + 1.78, cz], [0, 0, 0], 1, q], [Gm.box(1.45, .07, .036), '#e2d6b4', [cx + dx, b + .66, cz], [0, 0, 0], 1, q]); for (let i = 0; i < 15; i++) L.push([Gm.box(.025, .16, .012), c1, [cx + dx - .68 + i * .097, b + .47, cz], [0, 0, 0], 1, q]); }); col(cx - 1.9, cz, .2, 1.8); col(cx + 1.9, cz, .2, 1.8); }
  /* post, testiler, odun */
  { const k = [X - 1.9, Z + .5]; L.push([Gm.cyl(.72, .72, .06, 40), '#d9cfb4', [k[0], y(...k) + .04, k[1]], [0, 0, 0], [1.15, 1, .9], q], [Gm.cyl(.5, .5, .07, 32), RD, [k[0], y(...k) + .05, k[1]], [0, 0, 0], [1.15, 1, .9], q]); for (const [a, c, r] of [[2.1, 1.2, .2], [2.5, 1.5, .15], [1.9, 1.7, .17]]) { const b = y(X + a, Z + c); L.push([Gm.lathe([[0, 0], [r, .05], [r * 1.25, r * 1.4], [r * .5, r * 2.5], [r * .62, r * 2.8]], 22), '#9a5a36', [X + a, b, Z + c], [0, 0, 0], 1, [.8, 0, 0]]); } for (let i = 0; i < 9; i++) L.push([Gm.cyl(.08, .09, 1.1, 6), i % 2 ? '#5b4a38' : '#4a3b2c', [X - 3.4 + (i % 3) * .19, y(X - 3.4, Z - 2.6) + .09 + Math.floor(i / 3) * .16, Z - 2.6], [90, 20 + R() * 8, 0]]); }
  L.push(...tugParts(X + 1.6, y(X + 1.6, Z - 3) - .1, Z - 3, 4.6, '#1f8f92'));
  const m = new THREE.Mesh(bake(L), W.mat); m.castShadow = m.receiveShadow = true; scene.add(m);
  const f = makeFlame(.62); f.position.set(X, y(X, Z) + .1, Z); scene.add(f); return f;
}

/* ---------- Kuşlar: karga, kartal, kelebek ---------- */
class Birds {
  constructor(scene, perch) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .02, .34, -.07, 0, 0, .07, 0, 0, 0, .05, -.05, -.07, 0, 0, .07, 0, 0, -.07, 0, 0, .07, 0, 0, 0, .0, -.24, 0, 0, -.18, -.09, .0, -.44, .09, 0, -.44, .05, .01, .12, .05, .01, -.12, .42, .01, .05, .42, .01, .05, .05, .01, -.12, .40, .01, -.13, .42, .01, .05, .40, .01, -.13, .86, .01, -.10, -.05, .01, .12, -.42, .01, .05, -.05, .01, -.12, -.42, .01, .05, -.40, .01, -.13, -.05, .01, -.12, -.42, .01, .05, -.86, .01, -.10, -.40, .01, -.13], 3));
    this.B = []; const R = seeded(23), add = (k, o) => this.B.push(Object.assign({ k, p: new V3(), v: new V3(), yaw: R() * TAU, bank: 0, fl: 1, t: R() * 9, i: this.B.length }, o));
    perch.slice(0, 13).forEach(q => add('crow', { home: q, st: 'sit', s: .62, c: '#15181a' })); for (let i = 0; i < 3; i++) add('eagle', { cx: [-20, 40, -70][i], cz: [30, -20, -20][i], r: 22 + i * 7, s: 2.5, c: '#2e231a' }); for (let i = 0; i < 9; i++) add('fly', { s: .13, c: ['#f2e3b0', '#e2682c', '#dfeef0'][i % 3], ph: R() * 9 });
    const n = this.B.length, f = this.f = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aF', f);
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, fog: true, uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog), vertexShader: `attribute vec2 aF;varying vec3 c;
      #include <fog_pars_vertex>
      void main(){vec3 p=position;float a=abs(p.x),o=smoothstep(.05,.9,a);p.x*=mix(1.,.16,aF.y*step(.06,a));p.z-=aF.y*o*.35;p.y+=(1.-aF.y)*(sin(aF.x)*a*.75+sin(aF.x-.9)*o*o*.35);c=instanceColor*(.75+.6*o);vec4 mvPosition=viewMatrix*modelMatrix*instanceMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
      }`, fragmentShader: `varying vec3 c;
      #include <fog_pars_fragment>
      void main(){gl_FragColor=vec4(c,1.);
      #include <fog_fragment>
      }` });
    const q = this.m = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = false; const co = new THREE.Color(); this.B.forEach((b, i) => q.setColorAt(i, co.set(b.c))); scene.add(q); this.o = new THREE.Object3D(); this.o.rotation.order = 'YXZ'; this.B.forEach(b => { if (b.home) b.p.set(b.home[0], b.home[1], b.home[2]); });
  }
  step(dt, P) {
    const o = this.o; for (const b of this.B) {
      b.t += dt; let pit = 0, fold = 0, fq = 9;
      if (b.k === 'crow') {
        const H = b.home, d = Math.hypot(P.x - b.p.x, P.z - b.p.z);
        if (b.st === 'sit') { fold = 1; b.yaw += Math.sin(b.t * 1.7 + b.i) > .97 ? dt * 5 : 0; pit = Math.sin(b.t * 2.3 + b.i * 2) > .8 ? .5 : -.25; if (d < (PL.riding ? 13 : 7.5)) { b.st = 'fly'; b.t = 0; b.a = Math.atan2(b.p.x - P.x, b.p.z - P.z) + rnd(-.7, .7); if (d < 40) Snd.caw(); for (const c of this.B) if (c.st === 'sit' && c.p.distanceTo(b.p) < 14) { c.st = 'fly'; c.t = rnd(-.4, 0); c.a = b.a + rnd(-.6, .6); } } }
        else if (b.st === 'fly') { const sp = 7.5; if (b.t > 0) { b.a += Math.sin(b.t * .6 + b.i) * dt * .9; b.p.x += Math.sin(b.a) * sp * dt; b.p.z += Math.cos(b.a) * sp * dt; b.p.y += (b.t < 2.4 ? 3.6 : Math.sin(b.t + b.i) * .4) * dt; b.yaw = b.a; pit = b.t < 2.4 ? -.45 : 0; } fq = b.t < 3 ? 15 : 9; if (b.t > 15 && Math.hypot(P.x - H[0], P.z - H[2]) > 16) b.st = 'home'; if (Math.hypot(b.p.x, b.p.z) > 130) b.a = Math.atan2(-b.p.x, -b.p.z); }
        else { const x = H[0] - b.p.x, y = H[1] - b.p.y, z = H[2] - b.p.z, l = Math.hypot(x, y, z), s = Math.min(1, dt * Math.min(8, 1.4 + l * 1.6) / Math.max(l, .01)); b.p.x += x * s; b.p.y += y * s; b.p.z += z * s; b.yaw = turn(b.yaw, Math.atan2(x, z), 6, dt); pit = l < 3 ? -.3 : .1; if (l < .06) { b.st = 'sit'; } if (d < 7 && l < 4) { b.st = 'fly'; b.t = 0; b.a = Math.atan2(b.p.x - P.x, b.p.z - P.z); } }
      } else if (b.k === 'eagle') { const a = b.t * .16 + b.i; b.p.set(b.cx + Math.cos(a) * b.r, 30 + b.i % 3 * 5 + Math.sin(a * 2) * 3, b.cz + Math.sin(a) * b.r); b.yaw = -a; b.bank = .28; fq = Math.sin(b.t * .5) > .72 ? 5 : .6; if (Math.sin(b.t * .11) > .9995 && dt) Snd.eagle(Math.hypot(b.p.x - P.x, b.p.z - P.z)); }
      else { const t = b.t * .5 + b.ph, x = P.x + Math.sin(b.i * 2.4 + t * .23) * (5 + b.i % 4 * 2.2), z = P.z + Math.cos(b.i * 1.7 + t * .19) * (5 + b.i % 3 * 3), g = groundY(x, z); const ox = b.p.x, oz = b.p.z; b.p.x = damp(b.p.x, x + Math.sin(t * 5) * .5, 1.2, dt); b.p.z = damp(b.p.z, z + Math.cos(t * 4.1) * .5, 1.2, dt); b.p.y = groundY(b.p.x, b.p.z) + .75 + .4 * Math.sin(t * 3.1) + .15 * Math.sin(t * 13); if (Math.hypot(b.p.x - P.x, b.p.z - P.z) > 30) b.p.set(x, g, z); b.yaw = Math.atan2(b.p.x - ox, b.p.z - oz); fq = 22; }
      b.fl += dt * fq; b.fd = damp(b.fd ?? fold, fold, 9, dt); o.position.copy(b.p); o.rotation.set(pit, b.yaw, b.bank); o.scale.setScalar(b.s); o.updateMatrix(); this.m.setMatrixAt(b.i, o.matrix); this.f.setXY(b.i, b.fl, b.fd);
    }
    this.m.instanceMatrix.needsUpdate = true; this.f.needsUpdate = true;
  }
}

/* ---------- Yılkı ve ak geyik ---------- */
class Herd {
  constructor(scene) { this.c = [66, 64]; const C = [['#5a3420', '#24160f', '#17100c'], ['#8a5a30', '#4a2c18', '#d8c49a'], ['#26201d', '#15110f', '#0f0c0b'], ['#a8a294', '#5d5a52', '#d9d4c4'], ['#6e4526', '#2c1b12', '#1b110c']]; this.L = C.slice(0, COARSE ? 3 : 5).map((c, i) => { const q = buildHorse({ A: c[0], B: c[1], M: c[2], wild: true }); q.root.scale.multiplyScalar(.9 + hash2(i, 4) * .16); scene.add(q.root); const a = i * 1.3; return { q, x: this.c[0] + Math.cos(a) * (3 + i * 1.6), z: this.c[1] + Math.sin(a) * (3 + i * 1.6), yaw: a * 2, v: 0, t: i * 2, st: 'eat', i }; }); }
  step(dt, P) {
    const near = Math.hypot(P.x - this.c[0], P.z - this.c[1]); if (near > 125) { this.L.forEach(h => h.q.root.visible = false); return; }
    let run = false; for (const h of this.L) { const d = Math.hypot(P.x - h.x, P.z - h.z); if (d < (PL.riding ? 9 : 15) && h.st !== 'run') run = true; }
    if (run) { const a = Math.atan2(this.c[0] - P.x, this.c[1] - P.z); Snd.neigh(near); this.L.forEach(h => { h.st = 'run'; h.t = -h.i * .12; h.a = a + (hash2(h.i, 7) - .5) * .9; }); }
    for (const h of this.L) {
      h.t += dt; let v = 0, a = h.yaw, nk = 26, hd = 0; if (h.st === 'run') { if (h.t > 0) { v = 9.5; h.a += Math.sin(h.t * .7 + h.i) * dt * .3; const r = Math.hypot(h.x, h.z); if (r > 112 || Math.hypot(h.x - ARENA.x, h.z - ARENA.z) < 40) h.a = turn(h.a, Math.atan2(40 - h.x, 50 - h.z), 3, dt); a = h.a; } if (h.t > 5.5) { h.st = 'walk'; h.t = 0; } }
      else if (h.st === 'walk') { const x = this.c[0] + Math.cos(h.i * 1.3) * (4 + h.i * 1.8) - h.x, z = this.c[1] + Math.sin(h.i * 1.3) * (4 + h.i * 1.8) - h.z, l = Math.hypot(x, z); if (l < 1.2) { h.st = 'eat'; h.t = rnd(4); } else { v = l > 18 ? 5 : 1.5; a = Math.atan2(x, z); } }
      else { const w = (h.t + h.i * 3) % 13; if (w < 9) { nk = 104; hd = -12 + Math.sin(h.t * 5) * 3; } else if (w > 11.6) { v = .9; a = h.yaw + .5 * Math.sin(h.i * 5 + Math.floor(h.t / 13)); } if (Math.hypot(h.x - this.c[0], h.z - this.c[1]) > 20) h.st = 'walk'; }
      h.v = damp(h.v, v, 2.6, dt); h.yaw = turn(h.yaw, a, 2.4, dt); h.x += Math.sin(h.yaw) * h.v * dt; h.z += Math.cos(h.yaw) * h.v * dt; const p = { x: h.x, z: h.z }; collide(p, .7, ''); h.x = p.x; h.z = p.z;
      const r = h.q.root, vis = Math.hypot(P.x - h.x, P.z - h.z) < 118; r.visible = vis; if (!vis) continue; r.position.set(h.x, groundY(h.x, h.z), h.z); r.rotation.y = h.yaw; h.q.gait(dt, h.v, { neck: nk, head: hd });
    }
  }
}
/* Ak geyik: yaklaştıkça ilerler, Şiş Kurganı'nda ışığa karışır */
const DEER = [[-15, 40], [-33, 33], [-54, 24], [-66, 4], [-66, -14], [-71, -24]];
class Deer {
  constructor(scene) { this.q = buildDeer(); scene.add(this.q.root); this.reset(); }
  reset() { this.k = 0; [this.x, this.z] = DEER[0]; this.yaw = 1.2; this.v = 0; this.dis = 0; this.at = 0; this.end = false; this.met = false; this.gone = save.got.includes('geyik'); this.q.root.visible = !this.gone; this.q.u.uDis.value = 0; }
  step(dt, P) {
    if (this.gone) return; const d = Math.hypot(P.x - this.x, P.z - this.z), T = DEER[this.k], l = Math.hypot(T[0] - this.x, T[1] - this.z), R = this.q.root; R.visible = d < 110; if (!R.visible) return; let v = 0, a = this.yaw, nk = 30;
    if (l < 2.6) this.at = this.k; if (this.at !== this.k) { a = Math.atan2(T[0] - this.x, T[1] - this.z); v = (d < 16 ? 8.6 : 4) * clamp(l / 5, .45, 1); this.stk = Math.abs(this.v) > 1 && Math.hypot(this.x - (this.ox ?? 1e9), this.z - (this.oz ?? 1e9)) < Math.abs(this.v) * dt * .35 ? (this.stk || 0) + dt : Math.max(0, (this.stk || 0) - dt * .7); if (this.stk > .5) a += PI / 2; } else { a = Math.atan2(P.x - this.x, P.z - this.z); if (d < 11) { if (!this.met) { this.met = true; UI.toast('Ak geyik', 'Durup sana bakıyor. Yol gösteriyor olabilir.'); Snd.deer(); } if (this.k < DEER.length - 1) { this.k++; } else this.end = true; } else if (d > 26) nk = 80; }
    if (this.end) { this.dis += dt * .5; this.q.u.uDis.value = clamp(this.dis, .001, 1); for (let i = 0; i < 2; i++) G.mo.emit(this.x + rnd(-.7, .7), R.position.y + rnd(.3, 1.6), this.z + rnd(-.7, .7), rnd(-.3, .3), rnd(.6, 2), rnd(-.3, .3), i ? '#eafff8' : '#6ff0dc', .12, 1.6, { drag: .6 }); if (this.dis > 1) { this.gone = true; R.visible = false; save.got.push('geyik'); store(); Snd.kut(); UI.toast('Geyik ışığa karıştı', 'Kurganın ağzında bir şey parlıyor.'); } }
    this.v = damp(this.v, v, 3, dt); this.yaw = turn(this.yaw, a, 4, dt); this.ox = this.x; this.oz = this.z; this.x += Math.sin(this.yaw) * this.v * dt; this.z += Math.cos(this.yaw) * this.v * dt; const p = { x: this.x, z: this.z }; collide(p, .5, ''); this.x = p.x; this.z = p.z; R.position.set(this.x, groundY(this.x, this.z), this.z); R.rotation.y = this.yaw; this.q.gait(dt, this.v, { neck: nk, head: -6 }); if (Math.random() < dt * 8) G.mo.emit(this.x + rnd(-.5, .5), R.position.y + rnd(.2, 1.4), this.z + rnd(-.5, .5), 0, rnd(.2, .7), 0, '#d8fff4', .06, 1.4);
  }
}

/* ---------- Kam Ana ---------- */
function buildKam() {
  if (MD.kam) { const r = new Rig({}, {}, actorMat({ rim: .5, grain: .2, flat: false })); dress(r, 'kam'); return r; }
  const p = {}, RB = '#3d2f45', FT = '#c9b98e', RD = '#9c2a20', T = '#1f8f92', SK = '#a9805c', q = CLOTH; JN.forEach(j => p[j] = []);
  p.hips.push([Gm.lathe([[.19, .16], [.27, .02], [.45, -.09], [.52, -.2]], 14), RB, [0, 0, .13], Z3, [1.12, 1, 1], q], [Gm.lathe([[.522, -.185], [.532, -.225]], 14), RD, [0, 0, .13], Z3, [1.12, 1, 1], q], [Gm.cyl(.2, .2, .08, 10), RD, [0, .1, 0], Z3, [1, 1, .85], q]);
  p.spine.push([Gm.cyl(.2, .18, .46, 9), RB, [0, .24, 0], Z3, [1, 1, .74], q], [Gm.cyl(.23, .29, .22, 10), FT, [0, .42, 0], Z3, [1, 1, .8], q], [Gm.cyl(.295, .30, .04, 10), RD, [0, .31, 0], Z3, [1, 1, .8], q]);
  for (let i = 0; i < 9; i++) { const a = -1.1 + i * .275; p.spine.push([Gm.box(.028, .22 + (i % 3) * .05, .012), [RD, T, '#e2b05a'][i % 3], [Math.sin(a) * .26, .2, Math.cos(a) * .22], [0, a / DEG, 0], 1, q]); } p.spine.push([Gm.sph(.05, 8, 6), '#c9a45a', [0, .36, .235], Z3, [1, 1, .4], GOLD], [Gm.tor(.07, .012, 5, 12), '#c9a45a', [0, .22, .2], Z3, 1, GOLD]);
  p.head.push([Gm.cyl(.045, .055, .1, 7), SK, [0, -.02, 0]], [Gm.sph(.1, 10, 9), SK, [0, .09, .01], Z3, [.9, 1.14, .98], SKIN], [Gm.box(.022, .05, .035), SK, [0, .085, .108], [-14, 0, 0], 1, SKIN], [Gm.sph(.118, 10, 8), '#d9d4c8', [0, .105, -.022], Z3, [.98, 1.08, 1], q], [Gm.cyl(.118, .122, .07, 12, true), RD, [0, .16, .0], [-6, 0, 0], 1, q]);
  for (const s of [1, -1]) { p.head.push([Gm.box(.032, .012, .02), '#1a1210', [s * .036, .112, .098], [0, s * 14, 0]], [Gm.cyl(.018, .014, .36, 5), '#d9d4c8', [s * .1, -.08, .03], [6, 0, s * 4], 1, q]); for (let i = 0; i < 4; i++) p.head.push([Gm.cyl(.004, .004, .12, 4), '#e2b05a', [s * (.062 + i * .013), .10 - i * .008, .082 - i * .02], Z3, 1, GOLD]); }
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .3; p.head.push([Gm.box(.042, .3, .008), i % 2 ? '#efe4c8' : '#2a2420', [Math.sin(a) * .15, .33 + Math.cos(a) * .04, -.03], [-8, 0, -a / DEG * .8], [1, 1, 1], q], [Gm.box(.043, .07, .01), RD, [Math.sin(a) * .21, .46 + Math.cos(a) * .01, -.05], [-8, 0, -a / DEG * .8], 1, q]); }
  for (const [k, s] of [['R', -1], ['L', 1]]) { p['ua' + k].push([Gm.limb(.085, .075, .31), RB, Z3, Z3, 1, q]); p['fa' + k].push([Gm.limb(.075, .105, .24), RB, Z3, Z3, 1, q], [Gm.cyl(.108, .11, .04, 8), RD, [0, -.22, 0], Z3, 1, q]); p['ha' + k].push([Gm.box(.05, .08, .06), SK, [0, -.03, 0], Z3, 1, SKIN]); p['th' + k].push([Gm.limb(.13, .12, .46), RB, Z3, Z3, 1, q]); p['sh' + k].push([Gm.limb(.12, .10, .40), RB, Z3, Z3, 1, q]); p['ft' + k].push([Gm.box(.08, .07, .2), '#4a2c1c', [0, -.03, .05]]); }
  /* davul ve tokmak */
  p.haL.push([Gm.cyl(.27, .27, .08, 16), '#d9c9a0', [0, -.02, .12], [90, 0, 0], 1, q], [Gm.tor(.27, .028, 6, 18), '#6b4528', [0, -.02, .12], Z3], [Gm.box(.03, .3, .02), RD, [0, -.02, .165], Z3, 1, q], [Gm.box(.3, .03, .02), RD, [0, -.02, .165], Z3, 1, q], [Gm.sph(.035, 6, 5), T, [.11, .10, .165], Z3, [1, 1, .3]], [Gm.sph(.035, 6, 5), T, [-.11, .10, .165], Z3, [1, 1, .3]]);
  p.haR.push([Gm.cyl(.012, .014, .3, 5), '#6b4528', [0, -.02, .14], [90, 0, 0]], [Gm.sph(.04, 7, 6), FT, [0, -.02, .3], Z3, 1, q]);
  return new Rig({}, p, actorMat({ rim: .5, grain: .2 }));
}
class Kam {
  constructor(scene) { this.x = CAMP.x - 1.9; this.z = CAMP.z + .5; this.rig = buildKam(); this.y = groundY(this.x, this.z) + .06; this.rig.root.position.set(this.x, this.y, this.z); this.yaw = -PI / 2 - .5; this.rig.root.rotation.y = this.yaw; scene.add(this.rig.root); this.t = 0; W.cols.push({ x: this.x, z: this.z, r: .55, h: 1 }); }
  step(dt, P) {
    const d = Math.hypot(P.x - this.x, P.z - this.z), R = this.rig.root; R.visible = d < 90; if (!R.visible) return; this.t += dt; const talk = G.mode === 'talk', T = this.t, b = (T * 1.15) % 1, hit = talk ? 0 : Math.pow(1 - Math.min(1, Math.abs(b - .5) * 5), 2) * (b > .3 && b < .7 ? 1 : 0), to = Math.atan2(P.x - this.x, P.z - this.z);
    if (!talk && this.b !== undefined && this.b < .5 && b >= .5 && d < 28) Snd.drum(clamp(1 - d / 28)); this.b = b; const look = d < 9 ? clamp(wrap(to - this.yaw), -1.1, 1.1) : Math.sin(T * .3) * .2;
    this.rig.to(pose(SIT, { spine: [10 + Math.sin(T * 1.2) * 2.5, look / DEG * .25, Math.sin(T * 1.2) * 2], head: [4 + (talk ? Math.sin(T * 2.3) * 3 : 0), look / DEG * .7, 0], uaL: talk ? [-16, 10, 18] : [-24, 16, 20], faL: talk ? [-62, 0, 0] : [-66, 0, 0], haL: talk ? [52, 30, 0] : [52, 38, 0], uaR: talk ? [-30 - Math.sin(T * 1.9) * 9, -8, -12] : [-34, 30, -8], faR: talk ? [-58 + Math.sin(T * 2.6) * 10, 0, 0] : [-62 - hit * 26, 0, 0], haR: [50 - hit * 30, 0, 0] }), dt, 14);
  }
}
