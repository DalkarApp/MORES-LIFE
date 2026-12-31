// ---------- Jet etkileri: alev elmasları, kanat ucu girdapları, ses duvarı buhar konisi ----------
const MACH = 340;
const JetFX = {
  F: [], C: [], B: [], RN: 14, RP: 84,
  init() {
    // art yakıcı: silindir kabuk içinde ışın yürütülür; ölçü birimi lüle yarıçapı
    const hull = new THREE.CylinderGeometry(1, 1, 1, 24, 1, false); hull.translate(0, .5, 0); hull.rotateX(-PI / 2);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(hull, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.BackSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uTime: U.uTime, uNoise: U.uNoise, uK: { value: 0 }, uAB: { value: 0 }, uL: { value: 10 }, uC: { value: new V3() }, uSd: { value: i * 1.7 }, uDy: { value: 1 } },
        vertexShader: 'varying vec3 vP; uniform float uL; void main(){ vP=position*vec3(1.75,1.75,uL); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: /* glsl */`uniform float uTime,uK,uAB,uL,uSd,uDy; uniform vec3 uC; uniform sampler2D uNoise; varying vec3 vP;
          void main(){ vec3 o=uC,d=normalize(vP-o),C=vec3(0.); float a=dot(d.xy,d.xy),b=dot(o.xy,d.xy),c=dot(o.xy,o.xy)-3.06,D=b*b-a*c; if(D<=0.) discard; D=sqrt(D); float t0=(-b-D)/max(a,1e-6),t1=(-b+D)/max(a,1e-6),z0=(.6-o.z)/d.z,z1=(-uL-o.z)/d.z; t0=max(max(t0,min(z0,z1)),0.); t1=min(t1,max(z0,z1)); if(t1<=t0) discard;
            float st=(t1-t0)/22.,j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+uTime*7.31);
            for(int i=0;i<22;i++){ vec3 p=o+d*(t0+(float(i)+j)*st); float s=-p.z,x=clamp(s/uL,0.,1.),r=length(p.xy),n=textureLod(uNoise,vec2(s*.030-uTime*1.9+uSd,atan(p.y,p.x)*.159*2.+s*.004),0.).r,n2=textureLod(uNoise,vec2(s*.085-uTime*3.7,uSd+r*.06),0.).g;
              // şok hücreleri: eğik şoklar eksende buluşur, Mach diski parlar, sonra yeniden genişler
              float lm=2.55-.05*s,c1=(s+.35)/lm,k=floor(c1),f=c1-k,dec=exp(-k*.30); float R=(.92+.035*s)*(1.+.13*cos(6.2832*c1)*exp(-c1*.22))*(.88+.26*n);
              float bd=exp(-pow(r/(R*.74),2.)*1.7)*smoothstep(-.5,.15,s)*pow(1.-x,1.5)*(.62+.75*n2);
              float w=1.-abs(2.*f-1.),dr=.70*w*(1.-k*.035),dm=smoothstep(dr,dr*.18,r)*dec*smoothstep(0.,.35,s)*step(k,8.),dk=exp(-pow((f-.5)*lm*4.6,2.))*smoothstep(.42,.08,r)*dec,ob=exp(-pow((r-dr)*9.,2.))*dec*.55*smoothstep(.1,.5,w);
              vec3 fl=mix(vec3(.26,.40,1.30),vec3(1.35,.42,.10),smoothstep(.10,.62,x+.12*n));
              C+=(fl*bd*(.40+uAB*.50)+uAB*(vec3(1.60,1.05,1.30)*dm*1.7+vec3(3.4,2.8,2.1)*dk*2.9+vec3(1.2,.55,.85)*ob*1.3))*st; if(s<.3) C+=vec3(1.5,.62,.22)*exp(-pow(r/.72,2.)*1.4)*smoothstep(.4,-.4,s)*(.25+uAB*1.3)*st; }
            C=C*uK*uDy; C=C/(1.+dot(C,vec3(.012))); gl_FragColor=vec4(C,1.); }` }));
      m.visible = false; m.frustumCulled = false; m.renderOrder = 952; scene.add(m); this.F.push(m);
    }
    // girdap ve yoğuşma izleri: kameraya dönen şerit
    const n = this.RN * this.RP, g = this.g = new THREE.BufferGeometry(), at = (k, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * 2 * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.aP = at('position', 3); this.aT = at('aT', 3); this.aS = at('aS', 4); const I = []; for (let r = 0; r < this.RN; r++) for (let j = 0; j + 1 < this.RP; j++) { const a = (r * this.RP + j) * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); } g.setIndex(I);
    this.R = []; for (let i = 0; i < this.RN; i++) this.R.push({ v: null, k: 0, n: 0, D: new Float32Array(this.RP * 5), life: 3, w: .05, gw: .2, dead: 1, on: 0 });
    this.rm = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uNoise: U.uNoise, uSunCol: U.uSunCol, uAmb: U.uAmb, uSunDir: U.uSunDir },
      vertexShader: 'attribute vec3 aT; attribute vec4 aS; varying vec3 vS; varying vec3 vR; void main(){ vec3 V=cameraPosition-position; float d=length(V); vec3 S=normalize(cross(aT,V)+1e-6); float w=max(aS.y,d*.0011); vec3 p=position+S*aS.x*w; vS=vec3(aS.x,aS.z*min(1.,aS.y/w*1.6)*exp(-d/7000.)*smoothstep(3.,17.,d),aS.w); vR=-V/d; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: 'uniform sampler2D uNoise; uniform vec3 uSunCol,uAmb,uSunDir; varying vec3 vS,vR; void main(){ if(vS.y<.004) discard; float x=abs(vS.x),n=texture2D(uNoise,vec2(vS.z*.021,vS.x*.05+vS.z*.003)).r,c=pow(max(0.,1.-x*x),1.6)*(.55+.9*n)+.35*exp(-pow((x-.62)*7.,2.)); float a=clamp(vS.y*c,0.,.92),m=dot(normalize(vR),uSunDir); vec3 L=uSunCol*(.24+.40*pow(max(m,0.),6.))+uAmb*.85; gl_FragColor=vec4(L*a,a); }' }));
    this.rm.frustumCulled = false; this.rm.renderOrder = 945; scene.add(this.rm);
    // ses duvarı: gövdeyi saran yoğuşma konisi, kanopide küçük koni ve geçiş anında genişleyen halka
    const lat = (P, s = 64) => { const q = new THREE.LatheGeometry(new THREE.CatmullRomCurve3(P.map(p => new V3(p[0], p[1], 0)), false, 'centripetal').getPoints(26).map(p => new V2(max(p.x, .001), p.y)), s); q.rotateX(PI / 2); return q; };
    const G1 = lat([[.35, 2.6], [1.5, 1.7], [2.9, .5], [4.3, -1.0], [5.5, -2.7], [6.1, -3.9], [6.0, -4.3], [5.4, -4.25]]), G2 = lat([[.10, 1.0], [.45, .55], [.85, 0], [1.2, -.6], [1.32, -.95], [1.15, -1.0]], 40), wing = new THREE.SphereGeometry(1, 28, 14), mat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uNoise: U.uNoise, uTime: U.uTime, uSunCol: U.uSunCol, uAmb: U.uAmb, uSunDir: U.uSunDir, uA: { value: 0 }, uZ: { value: new V2(1, -1) }, uM: { value: 0 } },
      vertexShader: 'varying vec3 vP,vN,vV; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vV=w.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: 'uniform sampler2D uNoise; uniform float uTime,uA,uM; uniform vec2 uZ; uniform vec3 uSunCol,uAmb,uSunDir; varying vec3 vP,vN,vV; void main(){ vec3 V=normalize(vV); float z=(vP.z-uZ.y)/(uZ.x-uZ.y),t=atan(vP.y,vP.x)*.1592,nv=abs(dot(normalize(vN),V)); float st=textureLod(uNoise,vec2(t*7.,z*.09+uTime*.50),1.6).r,st2=textureLod(uNoise,vec2(t*17.+.3,z*.05-uTime*.31),1.2).g,n=textureLod(uNoise,vec2(t*2.+uTime*.13,z*.42+uTime*1.6),2.6).r; float a; if(uM<.5){ float s=clamp((st*.62+st2*.38-.28)*2.1,0.,1.),zz=z-(s-.5)*.05,q=pow(clamp(1.-zz,0.,1.),1.35); a=1.-exp(-(.03+1.15*q)*(.28+1.05*s)*(.45+1.05*n)/(nv+.24)); a*=smoothstep(1.,.62,z)*smoothstep(-.005,.030,zz); } else { a=1.-exp(-(.30+.5*n)/(nv+.10)); a*=smoothstep(1.,.2,length(vP.xz))*(.30+1.05*clamp((st-.25)*2.,0.,1.))*step(0.,vP.y); } a=clamp(a*uA,0.,.93); if(a<.003) discard; float m=max(dot(V,uSunDir),0.); vec3 L=uSunCol*(.17+.20*max(dot(vN*sign(-dot(vN,V)),uSunDir),0.)+.5*pow(m,5.))+uAmb*.80; gl_FragColor=vec4(L*a,a); }' });
    const mk = (g, z0, z1, m = 0) => { const o = new THREE.Mesh(g, mat()); o.material.uniforms.uZ.value.set(z0, z1); o.material.uniforms.uM.value = m; o.visible = false; o.frustumCulled = false; o.renderOrder = 946; scene.add(o); return o; };
    for (let i = 0; i < 3; i++) this.C.push({ a: mk(G1, 2.6, -4.3), b: mk(G2, 1.0, -1.0), w: mk(wing, 1, -1, 1) }); for (let i = 0; i < 2; i++) this.B.push({ m: mk(G1, 2.6, -4.3), t: 9 });
  },
  f: 0,
  // lüle alevi · k: gaz, ab: art yakıcı
  plume(v, x, y, z, r, k, ab) {
    if (this.f >= this.F.length) return; const m = this.F[this.f++], u = m.material.uniforms, L = 4.5 + k * 3 + ab * 17; v.pt(x, y, z, m.position); m.visible = true; m.quaternion.copy(v.q); m.scale.set(r * 1.75, r * 1.75, r * L); m.updateMatrixWorld(true); u.uL.value = L; u.uAB.value = ab; u.uK.value = k * (.30 + .10 * sin(U.uTime.value * 61 + x * 9)) + ab * 1.05; u.uDy.value = lerp(1.7, .55, U.uNight.value); u.uC.value.copy(camera.position).sub(m.position).applyQuaternion(_q1.copy(v.q).invert()).multiplyScalar(1 / r);
  },
  end() { for (let i = this.f; i < this.F.length; i++) this.F[i].visible = false; this.f = 0; },
  // şerit bul: her uçak için uç başına bir
  rib(v, k) { let e = null; for (const r of this.R) { if (r.v === v && r.k === k) return r; if (!e && !r.v) e = r; } if (e) { e.v = v; e.k = k; e.n = 0; e.dead = 0; } return e; },
  emit(v, k, p, a, V, life, w, gw) { const r = this.rib(v, k); if (!r) return; r.on = 2; r.life = life; r.w = w; r.gw = gw; r.a = a; const D = r.D, gap = max(1.1, V * life / (this.RP - 8)); if (r.n > 1) { const dx = p.x - D[5], dy = p.y - D[6], dz = p.z - D[7]; if (dx * dx + dy * dy + dz * dz < gap * gap) { D[0] = p.x; D[1] = p.y; D[2] = p.z; D[3] = 0; D[4] = a; return; } } D.copyWithin(5, 0, (this.RP - 1) * 5); D[0] = p.x; D[1] = p.y; D[2] = p.z; D[3] = 0; D[4] = a; r.n = min(this.RP, r.n + 1); },
  update(dt) {
    const c = camera.position, hum = .35 + .65 * U.uRain.value, day = 1; let ci = 0; void day;
    for (const v of G.vehicles) {
      const t = v.t; if (!t.plane || v.dead || v.gone) continue; const d = hypot(v.p.x - c.x, v.p.y - c.y, v.p.z - c.z), V = v.kv || v.v.length(); if (d > 4200) continue;
      if (v.smk > 0) { v.smk -= dt; const h = v.hex || 0xffffff, r = ((h >> 16) & 255) / 255, g = ((h >> 8) & 255) / 255, b = (h & 255) / 255, q = v.pt(0, .8, t.nav[4], _b), N = clamp(ceil(V * dt / 1.6), 1, 3); for (let i = 0; i < N; i++) FXS.p({ x: q.x + v.v.x * dt * i / N, y: q.y + v.v.y * dt * i / N, z: q.z + v.v.z * dt * i / N, vx: rnd.r(-.6, .6), vy: rnd.r(-.4, .6), vz: rnd.r(-.6, .6), s: .5, gs: 1.5, l: 5, r: lerp(.55, r, .8) + .1, g: lerp(.55, g, .8) + .1, b: lerp(.55, b, .8) + .1, a: .5, k: 0 }); }
      if (!t.jet) continue; const M = V / MACH, gl = abs(v.gl || 0), T = t.tipv || t.nav, air = (v.gr ?? 1) > .4 || v.kv;
      // kanat ucu girdabı: yüksek G, hücum açısı ya da ses altı sınırında yoğuşur
      const wv = air && V > 60 && d < 1800 ? max(smooth(1.5, 4.2, gl), .55 * smooth(.62, .92, M), .5 * hum * smooth(75, 140, V)) : 0; v.wva = damp(v.wva || 0, wv, 5, dt);
      if (v.wva > .03) for (let i = 0; i < 2; i++) this.emit(v, i, v.pt(T[0] * (i ? -1 : 1), T[1], T[2] - .25, _a), .85 * v.wva, V, t.ab ? 2.6 : 1.8, .045, .15);
      // yüksekte motor izi
      if (air && v.p.y > 330 && V > 85 && t.jets) for (let i = 0; i < 2; i++) { const J = t.jets[0]; this.emit(v, 2 + i, v.pt(J[0] * (i ? -1 : 1), J[1], J[2] - 9, _a), .55 * smooth(330, 520, v.p.y), V, 13, .30, .55); }
      if (!t.ab) continue;
      // ses duvarı
      const pm = v.mch || M; v.mch = M; const near = smooth(.90, .965, M) * smooth(1.075, 1.01, M), up = pm < 1 && M >= 1; v.vc = damp(v.vc || 0, near, near > (v.vc || 0) ? 4 : 2.6, dt); if (up && !(v.bmT > G.t)) this.boom(v, d);
      const wg = d < 900 ? sat((gl - 4.2) / 3.2) * smooth(70, 120, V) : 0; v.wvg = damp(v.wvg || 0, wg, 5, dt);
      if ((v.vc > .02 || v.wvg > .02) && ci < this.C.length && d < 1500) { const K = this.C[ci++], fl = .86 + .14 * sin(U.uTime.value * 23) * sin(U.uTime.value * 37.3), s = .80 + .22 * smooth(.92, 1.0, M); this.put(K.a, v, 0, 2.15, -1.3 - 1.4 * smooth(.94, 1.03, M), s, s, .9 + .25 * smooth(.95, 1.02, M), v.vc * fl * .92); this.put(K.b, v, 0, 2.75, 3.6, 1, 1, 1, v.vc * fl * .8); this.put(K.w, v, 0, 2.35, -1.3, 5.6, .75, 3.0, v.wvg * .85 * fl); }
    }
    for (; ci < this.C.length; ci++) { const K = this.C[ci]; K.a.visible = K.b.visible = K.w.visible = false; }
    for (const b of this.B) if (b.t < 1) { b.t += dt / .75; const e = 1 - pow(1 - min(1, b.t), 2.2), s = .9 + e * 3.6; b.m.scale.set(s, s, .8 - e * .45); b.m.material.uniforms.uA.value = pow(1 - min(1, b.t), 1.4) * 1.25; b.m.visible = b.t < 1; b.m.updateMatrixWorld(true); } else b.m.visible = false;
    // şeritleri yaz
    const P = this.aP.array, T = this.aT.array, S = this.aS.array, N = this.RP; let any = 0, hiR = -1;
    for (let i = 0; i < this.RN; i++) {
      const r = this.R[i], D = r.D, b0 = i * N * 2; if (r.v) { for (let j = r.on > 1 ? 1 : 0; j < r.n; j++) D[j * 5 + 3] += dt; while (r.n > 0 && D[(r.n - 1) * 5 + 3] > r.life) r.n--; if (r.on > 0) r.on--; else if (r.n > 0 && D[4] > 0) D[4] = 0; if (r.n < 2 && !r.on) { r.v = null; r.n = 0; } }
      if (r.n < 2) { if (!r.z) { for (let j = 0; j < N * 2; j++) S[(b0 + j) * 4 + 2] = 0; P.fill(0, b0 * 3, (b0 + N * 2) * 3); r.z = 1; any = 1; } continue; } r.z = 0; any = 1; hiR = i; let len = 0;
      for (let j = 0; j < N; j++) { const q = min(j, r.n - 1), o = q * 5, a = max(0, q - 1) * 5, b = min(r.n - 1, q + 1) * 5, age = D[o + 3] / r.life, w = r.w + r.gw * sqrt(D[o + 3]) * (1 + age), tx = D[a] - D[b], ty = D[a + 1] - D[b + 1], tz = D[a + 2] - D[b + 2]; if (j && q === j) len += sqrt((D[o] - D[o - 5]) ** 2 + (D[o + 1] - D[o - 4]) ** 2 + (D[o + 2] - D[o - 3]) ** 2); const al = j < r.n ? D[o + 4] * pow(1 - min(1, age), 1.3) * (r.k > 1 ? smooth(0, .22, D[o + 3]) : 1) : 0; for (let k = 0; k < 2; k++) { const e = b0 + j * 2 + k; P[e * 3] = D[o]; P[e * 3 + 1] = D[o + 1]; P[e * 3 + 2] = D[o + 2]; T[e * 3] = tx; T[e * 3 + 1] = ty; T[e * 3 + 2] = tz; S[e * 4] = k ? 1 : -1; S[e * 4 + 1] = w; S[e * 4 + 2] = al; S[e * 4 + 3] = len; } }
    }
    this.rm.visible = hiR >= 0; if (any) this.aP.needsUpdate = this.aT.needsUpdate = this.aS.needsUpdate = true;
  },
  put(m, v, x, y, z, sx, sy, sz, a) { m.visible = a > .01; if (!m.visible) return; v.pt(x, y, z, m.position); m.quaternion.copy(v.q); m.scale.set(sx, sy, sz); m.material.uniforms.uA.value = a; m.updateMatrixWorld(true); },
  // ses duvarı aşıldı: buhar patlar, gök gürler
  boom(v, d) {
    v.bmT = G.t + 6; const b = this.B[0].t >= this.B[1].t ? this.B[0] : this.B[1]; b.t = 0; v.pt(0, 2.15, -2.2, b.m.position); b.m.quaternion.copy(v.q); b.m.visible = true; v.vc = 1.35; const mine = v.driver === 'player'; if (d < 1600) Snd.boom && Snd.boom(v.p);
    if (mine) { G.shake = max(G.shake || 0, .75); Input.rumble && Input.rumble(1, 300); UI.toast('SES DUVARI AŞILDI · MACH 1', 'good'); }
  },
};
