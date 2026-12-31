// ---------- Uzak trafik akışı: gerçek araçların bittiği yerden ufka kadar bütün yollarda akan araçlar ve gece far/stop izleri ----------
// Konumlar ekran kartında hesaplanır: her araç bir hattın (düz devam eden yolların) üzerinde zamana göre ilerler.
const Flow = {
  K: 24, u: { uFp: { value: null }, uFl: { value: new THREE.Vector4(0, 0, 250, 2000) } },
  chains() {
    const used = new Set(), C = [], out = (e, nd) => { const f = e.a === nd, o = World.at(e, f ? min(2, e.len) : max(e.len - 2, 0), {}), s = f ? 1 : -1; return [o.dx * s, o.dz * s]; };
    const next = (e, nd) => { const d = out(e, nd); let b = null, m = -.8; for (const i of World.nodes[nd].e) { const q = World.edges[i]; if (used.has(q.id)) continue; const v = out(q, nd), k = v[0] * d[0] + v[1] * d[1]; if (k < m) { m = k; b = q; } } return b; };
    for (const e0 of World.edges) {
      if (used.has(e0.id)) continue; used.add(e0.id); const L = [[e0, 1]]; let e = e0, nd = e0.b, q;
      while ((q = next(e, nd))) { used.add(q.id); const s = q.a === nd ? 1 : -1; L.push([q, s]); nd = s > 0 ? q.b : q.a; e = q; } e = e0; nd = e0.a;
      while ((q = next(e, nd))) { used.add(q.id); const s = q.b === nd ? 1 : -1; L.unshift([q, s]); nd = s > 0 ? q.a : q.b; e = q; } C.push(L);
    }
    return C;
  },
  build() {
    const T = [], F = [], A = [], R = RNG(411), o = {}, GAP = { street: 120, avenue: 54, highway: 84, bridge: 64, country: 230 };
    const PAL = [[0xe9e9e6, 5], [0x1a1b1d, 4], [0x8f9396, 4], [0x55595e, 3], [0xa01c18, 2], [0x1d3f7a, 2], [0x2f5a45, .8], [0xc79a1e, 1.3], [0xb8a68a, 1], [0xc4521b, .6]], PS = PAL.reduce((a, b) => a + b[1], 0), col = () => { let s = R() * PS; for (const [h, w] of PAL) { s -= w; if (s <= 0) return hexC(h); } return hexC(0x8f9396); };
    for (const L of this.chains()) {
      const len = L.reduce((a, b) => a + b[0].len, 0), n = floor(len / this.K); if (n < 6) continue; const base = T.length / 4; let k = 0, s0 = 0, by = {}; for (const [e] of L) by[e.type] = (by[e.type] || 0) + e.len; const ty = Object.keys(by).sort((a, b) => by[b] - by[a])[0];
      for (let i = 0; i <= n; i++) { const s = len * i / n; while (k < L.length - 1 && s > s0 + L[k][0].len) { s0 += L[k][0].len; k++; } const [e, d] = L[k], q = min(s - s0, e.len); World.at(e, d > 0 ? q : e.len - q, o); T.push(o.x, o.y + .04, o.z, round(e.lanes[0] * 16) + 256 * round((e.lanes[1] || e.lanes[0]) * 16)); }
      const two = L[0][0].lanes.length > 1 || ty === 'avenue' || ty === 'highway' || ty === 'bridge' ? 2 : 1, V = Lane.speed({ type: ty }) * .94, S = len / n;
      for (const dir of [1, -1]) for (let ln = 0; ln < two; ln++) { const g = GAP[ty] * two * .8, m = max(1, floor(len / g)), v = V * (ln ? .9 : 1.04) * R.r(.95, 1.05), off = R() * len; for (let i = 0; i < m; i++) { const r = R(), tp = r < .80 ? 0 : r < .93 ? 1 : r < (ty === 'street' ? .96 : .965) ? 2 : 3, c = tp === 2 ? hexC(R.chance(.5) ? 0xc8d2d6 : 0x1f6f8a) : tp === 3 ? hexC(R.pick([0xe4e2dc, 0x274d7d, 0x8a2f22])) : col(); F.push([base, n, off + (i + R.r(.12, .88)) * len / m, v, S]); A.push([...c, dir * (1 + ln + 2 * tp)]); } }
    }
    const W = 1024, H = ceil(T.length / 4 / W), D = new Float32Array(W * H * 4); D.set(T); const tx = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.FloatType); tx.needsUpdate = true; this.u.uFp.value = tx;
    const N = this.N = F.length, I = Array.from({ length: N }, (_, i) => i); for (let i = N - 1; i > 0; i--) { const j = floor(R() * (i + 1)); [I[i], I[j]] = [I[j], I[i]]; } const f = new Float32Array(N * 4), a = new Float32Array(N * 4); I.forEach((k, i) => { f.set([F[k][0], F[k][1] + (F[k][4] - 20) / 100, F[k][2], F[k][3]], i * 4); a.set(A[k], i * 4); }); const aF = new THREE.InstancedBufferAttribute(f, 4), aG = new THREE.InstancedBufferAttribute(a, 4);
    // aF.y: tam kısım parça sayısı, kesir kısmı parça boyu (20 m + kesir·100)
    const FN = /* glsl */`attribute vec4 aF,aG; uniform highp sampler2D uFp; uniform vec4 uFl; float fLn,fTp; vec3 fD;
      vec4 fTx(float i){ int a=int(i+.5); return texelFetch(uFp,ivec2(a%1024,a/1024),0); }
      float flow(out vec3 P){ float n=floor(aF.y),S=20.+fract(aF.y)*100.,L=n*S,s=mod(aF.z+aF.w*uTime,L),d=sign(aG.w),cd=abs(aG.w)-1.; fTp=floor(cd*.5+.01); fLn=cd-2.*fTp; if(d<0.) s=L-s; float i=min(floor(s/S),n-1.),f=s/S-i; vec4 p=fTx(aF.x+i),q=fTx(aF.x+i+1.); fD=normalize(q.xyz-p.xyz)*d; vec2 l=mix(vec2(mod(p.w,256.),floor(p.w/256.)),vec2(mod(q.w,256.),floor(q.w/256.)),f)/16.; float o=fLn>.5?l.y:l.x;
        P=mix(p.xyz,q.xyz,f)+normalize(vec3(-fD.z,0.,fD.x))*o; float r=distance(P.xz,uFl.xy); return smoothstep(uFl.z,uFl.z+45.,r)*smoothstep(uFl.w,uFl.w*.86,distance(P,cameraPosition))*smoothstep(0.,30.,s)*smoothstep(0.,30.,L-s); }
    `;
    { // gövde: kaput + kabin, 20 dörtgenlik basit kasa
      const p = [], nr = [], kk = [], ix = [], quad = (V, part, alt) => { const b = p.length / 3, u = [0, 1, 2].map(i => V[1][i] - V[0][i]), w = [0, 1, 2].map(i => V[3][i] - V[0][i]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m); V.forEach((v, i) => { p.push(...v); nr.push(m[0] / l, m[1] / l, m[2] / l); kk.push(part, alt ? alt[i] : v[2]); }); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
      const x = .5, y0 = .17, ym = .60, yf = .52, zb = -.5, zf = .5, hz = .20; quad([[-x, y0, zf], [x, y0, zf], [x, yf, zf], [-x, yf, zf]], 0); quad([[x, y0, zb], [-x, y0, zb], [-x, ym, zb], [x, ym, zb]], 0); quad([[-x, yf, zf], [x, yf, zf], [x, ym, hz], [-x, ym, hz]], 0); quad([[-x, ym, hz], [x, ym, hz], [x, ym, zb], [-x, ym, zb]], 0);
      for (const s of [1, -1]) { const v = [[s * x, y0, zf], [s * x, y0, zb], [s * x, ym, zb], [s * x, yf, zf]]; quad(s > 0 ? v : v.reverse(), 0); }
      const c = .46, t = .37, a0 = -.40, a1 = .24, b0 = -.30, b1 = .07, y1 = ym - .01, y2 = 1, E = .5; quad([[-c, y1, a1], [c, y1, a1], [t, y2, b1], [-t, y2, b1]], 1, [E, E, E, E]); quad([[c, y1, a0], [-c, y1, a0], [-t, y2, b0], [t, y2, b0]], 1, [-E, -E, -E, -E]); quad([[-t, y2, b1], [t, y2, b1], [t, y2, b0], [-t, y2, b0]], 2, [E, E, -E, -E]);
      for (const s of [1, -1]) { const v = [[s * c, y1, a1], [s * c, y1, a0], [s * t, y2, b0], [s * t, y2, b1]], al = [E, -E, -E, E]; if (s > 0) quad(v, 1, al); else quad(v.reverse(), 1, al.reverse()); }
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(kk, 2)); g.setAttribute('aF', aF); g.setAttribute('aG', aG); g.setIndex(ix);
      const m = mlMat({ roughness: .4, metalness: .1 }, { key: 'flow', snow: 0, uniforms: this.u, vPars: FN + 'attribute vec2 aK; varying vec3 vFc,vFl; varying vec2 vFk; vec3 fP,fX; float fK;\n', vNorm: 'fK=flow(fP); fX=normalize(vec3(fD.z,0.,-fD.x)); objectNormal=normalize(fX*normal.x+cross(fD,fX)*normal.y+fD*normal.z);',
        vPos: /* glsl */`{ vec3 q=position,dm=fTp<.5?vec3(1.84,1.44,4.5):fTp<1.5?vec3(1.98,1.95,4.95):fTp<2.5?vec3(2.5,3.05,11.4):vec3(2.45,3.2,8.6); if(aK.x>.5&&fTp>.5){ float w=fTp>1.5?1.:.62; q.z=mix(q.z,aK.y*(fTp>2.5&&aK.y>0.?.99:.985),aK.y<0.?1.:w*.8); q.x=mix(q.x,sign(q.x)*.49,w); } vFc=aG.rgb; vFl=q; vFk=vec2(aK.x,fTp); q*=dm; transformed=fK<.004?vec3(0.,-900.,0.):fP+(fX*q.x+cross(fD,fX)*q.y+fD*q.z)*fK; }`,
        fPars: 'varying vec3 vFc,vFl; varying vec2 vFk;\n', fColor: 'float fg=step(.5,vFk.x)*step(vFk.x,1.5); if(vFk.y>2.5) fg*=step(.40,vFl.z); else if(vFk.y>1.5) fg*=step(.62,vFl.y)*step(vFl.y,.90); diffuseColor.rgb=mix(vFc*(vFk.x<.5?mix(.10,1.,smoothstep(.27,.31,vFl.y)):1.),vec3(.014,.017,.02),fg);', fRough: 'roughnessFactor=mix(.36,.07,fg); metalnessFactor=.12;', fEmis: 'if(uNight>.05&&vFk.x<.5&&vFl.y>.36&&vFl.y<.50&&abs(vFl.x)>.27) totalEmissiveRadiance+=uNight*(step(.485,vFl.z)*vec3(5.,4.4,3.4)+step(vFl.z,-.485)*vec3(2.6,.10,.06));' });
      this.m = new THREE.Mesh(g, m); this.m.frustumCulled = false; this.m.receiveShadow = false; scene.add(this.m);
    }
    { // gece: far ve stop ışığı noktaları
      const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0, -1, -1, 1, 1, -1, 1, 1, 1, 1, -1, 1, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); g.setAttribute('aF', aF); g.setAttribute('aG', aG);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: Object.assign({}, U, this.u), fragmentShader: GLOWF, vertexShader: GLOWV.replace('uniform float uTime,uNight;', 'uniform float uTime,uNight;\n' + FN) + /* glsl */`void main(){ vec3 P; float k=flow(P),r=position.z,hl=(fTp<1.5?2.3:fTp<2.5?5.7:4.3); P+=fD*(r<.5?hl:-hl); P.y+=.68; vec3 v=normalize(cameraPosition-P); float f=smoothstep(-.12,.75,dot(v,fD)*(r<.5?1.:-1.)); k*=uNight*(.06+.94*f); vec3 c=(r<.5?vec3(1.,.90,.70)*3.4:vec3(1.,.07,.035)*2.9)*k; if(k<.01){ gl_Position=vec4(2.,2.,2.,1.); return; } glow(P,r<.5?1.5:1.05,c,.0030); }` });
      this.g = new THREE.Mesh(g, m); this.g.frustumCulled = false; this.g.renderOrder = 958; scene.add(this.g);
    }
  },
  update() {
    if (!this.m) return; const P = G.state === 'title' || Cam.cin ? camera.position : G.player.p, h = max(P.y, camera.position.y) - max(World.hAt(World.H, P.x, P.z), 0), n = U.uNight.value, hr = Sky.hour ?? Sky.time ?? 12, late = smooth(23, 26, hr < 6 ? hr + 24 : hr) * smooth(30.5, 29, hr < 6 ? hr + 24 : hr);
    this.u.uFl.value.set(P.x, P.z, 238 * smooth(95, 50, h) - 45 * smooth(50, 95, h), min(Q.view * .92, 3000)); const c = floor(this.N * [.5, .7, 1, 1][Q.level] * (1 - .55 * late)); this.m.geometry.instanceCount = this.g.geometry.instanceCount = c; this.g.visible = n > .03;
  },
};
