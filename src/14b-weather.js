// ---------- Hava: rüzgâr, yağış, yıldırım, hortum, hava olayları ----------
// Saç, ağaç, ot, bayrak, dalga, bulut, yağmur, duman: hepsi aynı esintiyi okur.
Object.assign(Wind, {
  ox: 0, oz: 0, n: 0, A0: -2.75, // denizden şehre doğru esen hâkim yön
  upd(dt, W) {
    this.t += dt; const t = this.t; this.base = damp(this.base, W.w, .22, dt); const n1 = vnoise(t * .19, 3.7), n2 = vnoise(t * .85, 9.1), n3 = vnoise(t * .024, 17.3);
    this.g = damp(this.g, smooth(.46, .80, n1), 2, dt); let s = this.base * (.60 + .82 * this.g + .24 * n2); this.a = this.A0 + (n3 - .5) * 1.6 + (n2 - .5) * .26; let x = cos(this.a) * s, z = sin(this.a) * s;
    if (Tornado.on) { const c = camera.position, dx = c.x - Tornado.x, dz = c.z - Tornado.z, d = hypot(dx, dz) || 1, k = Tornado.k * 26 / (1 + pow(d / 70, 2)); x += (-dz / d - dx / d * .5) * k; z += (dx / d - dz / d * .5) * k; }
    this.x = x; this.z = z; this.s = s = hypot(x, z); this.ox += x * dt; this.oz += z * dt; this.n += dt * (.45 + .19 * s); U.uWind.value.set(x, z, this.g, this.n);
  },
});

// Yağmur, kar, kum, sıçrayan damla ve uçuşan yaprak: tek ağ, bütün hareket GPU'da
const Rain = {
  K: [300, 110], N: 6000, u: null,
  init() {
    const n = this.K[0] + this.K[1] + this.N, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const o = new Float32Array(n * 4), k = new Float32Array(n); for (let i = 0; i < o.length; i++) o[i] = rnd(); for (let i = 0; i < n; i++) k[i] = i < this.K[0] ? 2 : i < this.K[0] + this.K[1] ? 1 : 0; g.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 1));
    this.u = { uV: { value: new V3() }, uP: { value: new THREE.Vector4() }, uOf: { value: new THREE.Vector4() } }; this.vel = this.u.uV;
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.assign({}, this.u, U), blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: /* glsl */`attribute vec4 aO; attribute float aK; uniform float uTime,uNight; uniform vec4 uP,uOf,uWind; uniform vec3 uV,uAmb,uSunCol,uLMRect; uniform sampler2D uLM; varying vec4 vC; varying vec2 vQ; varying float vS;
      float f1(float x){ return fract(sin(x*91.17)*4373.1); }
      vec3 lamp(vec3 p){ vec2 q=(p.xz-uLMRect.xy)/uLMRect.z; if(max(abs(q.x),abs(q.y))>1.) return vec3(0.); vec4 t=textureLod(uLM,vec2(q.x*.5+.5,clamp(q.y*.25+.25,.001,.499)),0.); float s=t.r+t.g+t.b; if(s<.001) return vec3(0.); float h=p.y-t.a/s; return t.rgb*smoothstep(9.5,0.,h)*smoothstep(-5.,-1.,h); }
      void main(){
        float w=aO.w,h2=f1(w+.13),h3=f1(w+.71),a=0.,wd=.01,ln=1.,sp=1.; vec3 cp=cameraPosition,p,d=vec3(0.,1.,0.),B,col; vec2 W=uWind.xy; vS=0.; vQ=vec2(position.x,position.y*2.-1.); vec4 v;
        if(aK>1.5){ // yere çarpan damla
          float T=uTime*(2.3+h2)+h3*9.,t=fract(T),id=floor(T); vec2 q=vec2(f1(w+id*.037),f1(w*1.7+id*.053))*20.; p.xz=cp.xz+mod(q-cp.xz,20.)-10.; p.y=uOf.z+.01; ln=.035+.085*t; wd=.018+.06*t; a=(1.-t)*(1.-t)*.55*step(h2,uP.x*1.2)*step(abs(cp.y-uOf.z),14.); vS=2.; col=uAmb*.8;
        } else if(aK>.5){ // yaprak ve kâğıt
          p.xz=cp.xz+mod(aO.xz*46.+uOf.xy*(.42+.36*h3)-cp.xz,46.)-23.; p.y=uOf.z+.06+(.15+6.5*h2*h2)*(.6+.4*sin(uTime*(.8+h3)+w*30.)); float A=uTime*(3.+6.*h3)+w*40.; vec3 ex=normalize(vec3(cos(A),sin(A*.7)*.7,sin(A))),ey=normalize(cross(ex,vec3(h2-.5,1.,h3-.5))); float z=.03+.045*h2; bool pa=h3>.90; p+=ex*position.x*z+ey*vQ.y*z*(pa?1.3:.62);
          col=(pa?vec3(.72,.70,.64):mix(vec3(.13,.21,.04),vec3(.44,.24,.06),f1(w*3.3)))*(uAmb*.5+uSunCol*.16*(.55+.45*ex.y)); a=step(h3*.98+.01,uP.w)*smoothstep(23.,17.,length(p.xz-cp.xz))*step(abs(cp.y-uOf.z),40.); vS=3.; vC=vec4(col+lamp(p)*.3,a); gl_Position=a>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.); return;
        } else if(uP.y>=max(uP.x,uP.z)){ // kar
          B=vec3(24.,14.,24.); float vy=.9+.9*h2; p=aO.xyz*B+vec3(uOf.x*.94+sin(uTime*(.9+h2)+w*60.)*.42,-vy*uTime,uOf.y*.94+cos(uTime*(.8+h3)+w*45.)*.42); p=cp+mod(p-cp,B)-B*.5; d=vec3(W.x,-vy,W.y)-uV; sp=length(d); wd=.008+.017*h3*h3; ln=wd*2.+sp*.014; a=step(h2,uP.y*1.1)*.92; vS=1.; col=uAmb*.60+uSunCol*.05; }
        else if(uP.z>uP.x){ // kum
          B=vec3(30.,8.,30.); p=aO.xyz*B+vec3(uOf.x*1.12,-.5*uTime,uOf.y*1.12); p=cp+mod(p-cp,B)-B*.5; d=vec3(W.x*1.12,-.5,W.y*1.12)-uV; sp=length(d); ln=.15+sp*.034; wd=.004+.008*h3; a=uP.z*(.10+.26*h2); col=(uAmb*.55+uSunCol*.06)*vec3(1.12,.74,.42); }
        else { // yağmur
          B=vec3(34.,20.,34.); float vy=20.+7.*h2; p=aO.xyz*B+vec3(uOf.x*.85,-vy*uTime,uOf.y*.85); p=cp+mod(p-cp,B)-B*.5; d=vec3(W.x*.85,-vy,W.y*.85)-uV; sp=length(d); ln=clamp(sp*.036*(.6+.7*h3),.35,2.8); wd=.0052+.0050*h3; a=step(f1(w*5.1),uP.x)*(.30+.34*h3); col=uAmb*1.05+vec3(.05,.05,.06)*uNight; }
        float dc=length(p-cp); a*=mix(1.,smoothstep(5.,10.,dc),uOf.w); if(a<=0.){ gl_Position=vec4(2.,2.,2.,1.); return; }
        col+=lamp(p)*(vS>.5&&vS<1.5?.9:1.5); d/=max(sp,.001); v=viewMatrix*vec4(p+d*position.y*ln,1.); vec2 s=(viewMatrix*vec4(d,0.)).xy; s=length(s)<1e-3?vec2(0.,1.):normalize(s); wd=max(wd,dc*.00072); v.xy+=vec2(-s.y,s.x)*position.x*wd; vC=vec4(col,a*smoothstep(.5,2.2,-v.z)); gl_Position=projectionMatrix*v; }`,
      fragmentShader: 'varying vec4 vC; varying vec2 vQ; varying float vS; void main(){ float a=vC.a; if(vS>2.5){ if(abs(vQ.x)+vQ.y*vQ.y>1.) discard; gl_FragColor=vec4(vC.rgb*a,a); return; } if(vS>1.5){ float r=length(vec2(vQ.x,(vQ.y+1.)*.55)); a*=smoothstep(.34,0.,abs(r-.72)); } else if(vS>.5) a*=smoothstep(1.,.25,length(vQ)); else a*=(1.-abs(vQ.x))*smoothstep(-1.,-.1,vQ.y)*smoothstep(1.,.8,vQ.y); gl_FragColor=vec4(vC.rgb*a,a*.75); }'
    })); this.m.frustumCulled = false; this.m.renderOrder = 958; scene.add(this.m);
  },
  upd(dt, r, s, d, l) {
    const c = camera.position, P = this.u.uP.value, k = smooth(-2350, -2900, c.z); // yüksek kuzeyde yağmur kara döner
    P.set(r * (1 - k), max(s, r * k), d, l); this.ct = (this.ct || 0) - dt; if (this.ct <= 0) { this.ct = .2; this.gy = World.ground(c.x, c.z, c.y + .5); this.cv = Col.ray(c.x, c.y + .2, c.z, .001, 1, .001, 45) < 44 ? 1 : 0; }
    this.co = damp(this.co || 0, this.cv, 6, dt); this.u.uOf.value.set(Wind.ox, Wind.oz, max(this.gy, SEA), this.co); const any = max(P.x, P.y, P.z) > .01; this.m.visible = any || P.w > .02; this.m.geometry.instanceCount = this.K[0] + this.K[1] + (any ? [1500, 2400, 4200, 6000][Q.level] : 0);
  },
};

// Dallanan yıldırım: buluttan yere, mesafesi kadar geç gelen gök gürültüsüyle
const Bolt = {
  N: 150, n: 0, k: 0,
  init() {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); this.a = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); this.u = { uI: { value: 0 } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.u, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, vertexShader: 'attribute vec4 iA,iB; varying float vX,vB; void main(){ vX=position.x; vB=iB.w; vec4 a=viewMatrix*vec4(iA.xyz,1.),b=viewMatrix*vec4(iB.xyz,1.),p=mix(a,b,position.y); vec2 d=normalize(b.xy/max(-b.z,1.)-a.xy/max(-a.z,1.)+1e-6); float w=max(iA.w,-p.z*.0042)*(.35+.65*iB.w); p.xy+=vec2(-d.y,d.x)*position.x*w; gl_Position=projectionMatrix*p; }', fragmentShader: 'uniform float uI; varying float vX,vB; void main(){ float x=abs(vX); float c=smoothstep(.22,.05,x)*14.+pow(1.-x,3.)*1.5; gl_FragColor=vec4(vec3(.62,.72,1.)*c*uI*vB,0.); }' })); this.m.frustumCulled = false; this.m.renderOrder = 957; this.m.visible = false; scene.add(this.m);
  },
  seg(a, b, w, br) { if (this.n >= this.N) return; const i = this.n++ * 4; this.a.array.set([a[0], a[1], a[2], w], i); this.b.array.set([b[0], b[1], b[2], br], i); },
  path(a, b, lv, k) { let P = [a, b]; for (let l = 0; l < lv; l++) { const O = [P[0]]; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], d = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * k; O.push([(p[0] + q[0]) / 2 + rnd.r(-d, d), (p[1] + q[1]) / 2 + rnd.r(-d, d) * .35, (p[2] + q[2]) / 2 + rnd.r(-d, d)], q); } P = O; } return P; },
  strike(x, z) {
    this.n = 0; const y = max(World.ground(x, z, 500), SEA), M = this.path([x + rnd.r(-160, 160), 1150, z + rnd.r(-160, 160)], [x, y, z], 6, .17); for (let i = 1; i < M.length; i++) this.seg(M[i - 1], M[i], 1.3, 1); for (let j = 0; j < 6; j++) { const i = floor(rnd.r(6, M.length * .8)), p = M[i], l = rnd.r(90, 300), B = this.path(p, [p[0] + rnd.r(-l, l), p[1] - l * rnd.r(.5, 1.1), p[2] + rnd.r(-l, l)], 3, .2); for (let q = 1; q < B.length; q++) this.seg(B[q - 1], B[q], .7, .55 * (1 - q / B.length * .7)); }
    this.m.geometry.instanceCount = this.n; this.a.needsUpdate = this.b.needsUpdate = true; this.k = 1; this.t = 0; this.x = x; this.y = y; this.z = z; const c = camera.position, d = hypot(x - c.x, z - c.z); Sky.bolt.set(x - c.x, 500, z - c.z).normalize(); Snd.thunder(d / 343, sat(1.25 - d / 3200)); FXS.flash(x, y + 6, z, 60, 70, 110, 60, .3); FXS.sparks(x, y + .5, z, 20); if (d < 260) G.shake = max(G.shake || 0, .5);
  },
  upd(dt) { if (this.k <= 0) { this.m.visible = false; return; } this.t += dt; this.k = this.t > .42 ? 0 : 1 - this.t / .42; const f = this.t < .07 || this.t > .12 && this.t < .19 || this.t > .25 ? 1 : .12; this.u.uI.value = f * this.k; this.m.visible = true; },
};

// Hortum: ışın yürütmeyle çizilen dönen huni, enkaz halkası ve gerçek itme kuvveti
const Tornado = {
  on: 0, x: 0, z: 0, y: 0, k: 0, t: 0, hx: 0, hz: 0, N: 170,
  init() {
    const u = this.u = { uO: { value: new V3() }, uK: { value: 0 }, uSea: { value: 0 } }; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const F = 'const float HT=950.; vec2 cen(float y){ float h=y/HT; return vec2(sin(h*4.2+uTime*.31)*34.+sin(h*11.-uTime*.7)*7.,cos(h*3.6+uTime*.24)*30.+cos(h*9.+uTime*.6)*6.)*h*(1.25-.5*h); } float rad(float y){ float h=y/HT; return 11.+74.*h+165.*pow(h,2.4)+9.*sin(h*15.-uTime*1.3)*h; }';
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: Object.assign({}, u, U), defines: { NS: [9, 13, 20, 26][Q.level] }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
      vertexShader: 'uniform vec3 uO; varying vec3 vW; void main(){ vec3 f=normalize(vec3(cameraPosition.x-uO.x,1e-4,cameraPosition.z-uO.z)); vec3 p=uO+vec3(f.z,0.,-f.x)*position.x*350.+vec3(0.,position.y*950.,0.); vW=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
      fragmentShader: GL_COMMON + 'uniform vec3 uO; uniform float uK,uSea; ' + F + /* glsl */`
      void main(){
        vec3 ro=cameraPosition-uO,rd=normalize(vW-cameraPosition); float y0=max(vW.y-uO.y,0.); vec2 c0=cen(y0); float R=max(rad(y0)*1.55,y0<80.?86.*(1.-y0/96.):0.);
        vec2 o=ro.xz-c0; float A=dot(rd.xz,rd.xz)+1e-6,B=dot(o,rd.xz),C=dot(o,o)-R*R,D=B*B-A*C; if(D<=0.) discard; D=sqrt(D); float t0=max((-B-D)/A,.5),t1=(-B+D)/A; if(t1<=t0) discard;
        float ds=(t1-t0)/float(NS),j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),T=1.; vec3 S=vec3(0.); vec3 E=uAmb*.50+uSunCol*.035+uFlash*vec3(.5,.55,.8); vec2 sd=normalize(uSunDir.xz+1e-4);
        for(int i=0;i<NS;i++){ vec3 p=ro+rd*(t0+(float(i)+j)*ds); float y=p.y; if(y<0.||y>HT) continue; vec2 q=p.xz-cen(y); float r=length(q),an=atan(q.y,q.x)*.15915494,rr=rad(y),h=y/HT,lt=.5+.5*dot(q/max(r,.1),sd);
          float n=texture2D(uNoise,vec2(an*2.+uTime*(.42+.5/(1.+h*5.))+h*2.6,h*5.-uTime*.10)).g,n2=texture2D(uNoise,vec2(an*5.+uTime*.9+h*6.,h*17.-uTime*.3)).r;
          float e=r/rr+(n-.5)*.75+(n2-.5)*.30; float f=smoothstep(1.02,.62,e)*smoothstep(1.02,.86,h)*smoothstep(1.-uK*1.12,1.09-uK*1.12,h+.04)*mix(.20,.030,smoothstep(0.,.6,h));
          float w=20.+44.*(1.-exp(-y/18.)),g=smoothstep(1.25,.25,r/w+(n-.5)*1.1)*exp(-y/17.)*.085*smoothstep(.75,1.,uK)*(.4+1.2*n2);
          float s=f+g; if(s<1e-4) continue; vec3 cf=mix(vec3(.30,.30,.32),vec3(.74,.73,.72),lt*(.55+.6*n)),cg=mix(vec3(.44,.33,.22),vec3(.80,.86,.90),uSea)*(.55+.6*lt); vec3 cc=mix(cf,cg,clamp(g/s+smoothstep(130.,0.,y)*.35*(1.-uSea),0.,1.))*E; float a=1.-exp(-s*ds); S+=T*a*cc; T*=1.-a; if(T<.02) break; }
        float a=1.-T; if(a<.004) discard; vec3 c=mlFog(S/a); gl_FragColor=vec4(c*a,a); }` })); this.m.frustumCulled = false; this.m.renderOrder = 930; this.m.visible = false; scene.add(this.m);
    const q = new THREE.InstancedBufferGeometry(), bx = new THREE.BoxGeometry(1, 1, 1), o = new Float32Array(this.N * 4); q.setAttribute('position', bx.attributes.position); q.setAttribute('normal', bx.attributes.normal); q.setIndex(bx.index); for (let i = 0; i < o.length; i++) o[i] = rnd(); q.setAttribute('aO', new THREE.InstancedBufferAttribute(o, 4)); q.instanceCount = this.N;
    this.d = new THREE.Mesh(q, new THREE.ShaderMaterial({ uniforms: Object.assign({}, u, U), vertexShader: 'attribute vec4 aO; uniform vec3 uO; uniform float uTime,uK; varying vec3 vW,vN,vC;' + F + 'mat3 rt(vec3 a){ vec3 s=sin(a),c=cos(a); return mat3(c.y*c.z,s.x*s.y*c.z-c.x*s.z,c.x*s.y*c.z+s.x*s.z,c.y*s.z,s.x*s.y*s.z+c.x*c.z,c.x*s.y*s.z-s.x*c.z,-s.y,s.x*c.y,c.x*c.y); } void main(){ float l=fract(aO.w+uTime*(.03+.05*aO.x)),y=2.+pow(l,1.35)*(50.+190.*aO.y),a=aO.z*6.283+uTime*(2.6-1.5*l)*(.7+.6*aO.x),r=rad(y)*(1.05+.9*aO.x)+5.+9.*aO.y; vec2 c=cen(y); mat3 M=rt(vec3(uTime*(2.+5.*aO.x),uTime*(1.+4.*aO.y),aO.z*6.)); float s=(.22+1.1*aO.y*aO.y*aO.y)*smoothstep(.0,.05,l)*smoothstep(1.,.9,l)*smoothstep(.8,1.,uK); vec3 z=aO.x>.6?vec3(3.2,.16,.7):aO.x>.3?vec3(1.3,.05,1.):vec3(.7); vec3 p=uO+vec3(c.x+cos(a)*r,y,c.y+sin(a)*r)+M*(position*z*s); vN=M*normal; vW=p; vC=aO.x>.6?vec3(.30,.21,.13):aO.x>.3?vec3(.45,.46,.47):vec3(.17,.20,.10); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: GL_COMMON + 'varying vec3 vN,vC; void main(){ vec3 n=normalize(vN); vec3 c=vC*(uAmb*(.35+.25*n.y)+uSunCol*.30*max(dot(n,uSunDir),0.)); gl_FragColor=vec4(mlFog(c),1.); }' })); this.d.frustumCulled = false; this.d.visible = false; scene.add(this.d);
  },
  start(near) {
    const P = G.player.p, a = near ? atan2(G.camF.z, G.camF.x) + rnd.r(-.3, .3) : rnd() * TAU, D = near ? 330 : rnd.r(620, 880), o = (rnd.chance(.5) ? 1 : -1) * rnd.r(35, 100); this.x = P.x + cos(a) * D; this.z = P.z + sin(a) * D; const tx = P.x - sin(a) * o - this.x, tz = P.z + cos(a) * o - this.z, l = hypot(tx, tz) || 1; this.hx = tx / l; this.hz = tz / l; this.on = 1; this.t = 0; this.T = near ? 85 : 110; this.k = 0; this.bt = 0;
  },
  stop() { this.on = 0; this.k = 0; this.m.visible = this.d.visible = false; },
  upd(dt) {
    if (!this.on) return; this.t += dt; this.k = smooth(0, 9, this.t) * smooth(this.T, this.T - 9, this.t); if (this.t > this.T) { this.stop(); return; }
    const w = (vnoise(this.t * .16, 5.5) - .5) * 1.7, c = cos(w), s = sin(w), sp = 9.5 * smooth(5, 11, this.t); this.x += (this.hx * c - this.hz * s) * sp * dt; this.z += (this.hx * s + this.hz * c) * sp * dt; const gy = max(World.terrain(this.x, this.z), SEA); this.y = damp(this.y || gy, gy, 2, dt); if (abs(this.y - gy) > 40) this.y = gy; this.u.uO.value.set(this.x, this.y - 1, this.z); this.u.uK.value = this.k; this.u.uSea.value = damp(this.u.uSea.value, gy <= SEA + .1 ? 1 : 0, 1.5, dt); this.m.visible = true; this.d.visible = this.k > .8; const K = smooth(.75, 1, this.k); if (K <= 0) return;
    for (const v of G.vehicles) { // teğet + içe + yukarı kuvvet
      const dx = v.p.x - this.x, dz = v.p.z - this.z, d = hypot(dx, dz) || 1, h = v.p.y - this.y; if (d > 95 || h > 260) continue; const q = K * pow(1 - d / 95, 1.6) * sqrt(1500 / v.t.mass) * (v.t.boat ? .5 : 1); v.wake(); v.v.x += (-dz / d * 24 - dx / d * 15) * q * dt; v.v.z += (dx / d * 24 - dz / d * 15) * q * dt; if (d < 34) { v.v.y += (24 * (1 - d / 34) + 5) * K * sqrt(min(1.3, 1500 / v.t.mass)) * smooth(70, 24, h) * dt; v.w.y += 2.6 * q * dt; v.w.x += rnd.r(-7, 7) * q * dt; v.w.z += rnd.r(-7, 7) * q * dt; } }
    this.bt -= dt; if (this.bt <= 0) { this.bt = .22; const P = G.player, fl = (x, z, k) => { const dx = x - this.x, dz = z - this.z, d = hypot(dx, dz) || 1; return [(-dz / d * 11 - dx / d * 5) * k, rnd.r(5, 9) * k, (dx / d * 11 - dz / d * 5) * k]; };
      if (!P.veh && P.st !== 'down' && !P.dead && !P.dv && dist2(P.p.x, P.p.z, this.x, this.z) < 30 && P.p.y - this.y < 40) { P.knock(...fl(P.p.x, P.p.z, 1)); P.damage(14, 'hortum'); } for (const p of G.peds) if (p.st !== 'dead' && p.st !== 'down' && dist2(p.p.x, p.p.z, this.x, this.z) < 24) p.hit(20, ...fl(p.p.x, p.p.z, 1), 'hortum', 0); Peds.scare(this.x, this.z, 110);
      let n = 0; Col.query(this.x, this.z, 20, c => { if (c.brk && !c.dead && n < 2) { n++; const f = fl(c.x, c.z, 1.2); FXS.breakProp(c, { v: { x: f[0], y: f[1], z: f[2] } }, 14); } }); }
    const P = camera.position, D = dist2(P.x, P.z, this.x, this.z); if (D < 150) G.shake = max(G.shake || 0, .22 * (1 - D / 150) * K); if (rnd() < dt * 26) { const a = rnd() * TAU, r = rnd.r(12, 46), sea = this.u.uSea.value > .5; FXS.smoke(this.x + cos(a) * r, this.y + rnd.r(0, 3), this.z + sin(a) * r, { r: sea ? .9 : .5, g: sea ? .95 : .4, b: sea ? 1 : .3, a: .2, vx: -sin(a) * 17, vz: cos(a) * 17, vy: rnd.r(1, 5), s: 2, gs: 4, l: 1.5 }); }
  },
};

const Weather = {
  k: 'acik', t: 150, fl: 0, next: 8, snow: 0, wetT: 0, bow: 0, hz: 0,
  T: { // n ad · c bulut · s kararma · r yağmur · sn kar · sd kum · hz pus (1/m) · hh pus kalınlığı (m) · w rüzgâr m/s · sea deniz · C sıcaklık
    acik: { n: 'Açık', c: .24, s: 0, w: 2.4, sea: .26, C: 27 },
    parcali: { n: 'Parçalı bulutlu', c: .43, s: 0, w: 3.8, sea: .36, C: 25 },
    ruzgar: { n: 'Rüzgârlı', c: .40, s: .04, w: 11, sea: .70, C: 21 },
    kapali: { n: 'Kapalı', c: .72, s: .30, w: 5, sea: .46, C: 20 },
    yagmur: { n: 'Yağmur', c: .84, s: .55, r: .62, w: 7, sea: .6, C: 17 },
    firtina: { n: 'Gök gürültülü fırtına', c: .95, s: .9, r: 1, w: 15.5, sea: 1, th: 1, C: 16, m: 'Fırtına geliyor' },
    sis: { n: 'Sis', c: .50, s: .16, hz: .0088, hh: 105, w: .8, sea: .10, C: 13, m: 'Sis bastı, farlarını yak' },
    kar: { n: 'Kar yağışı', c: .88, s: .40, sn: .75, hz: .0015, hh: 400, w: 2.6, sea: .3, C: -1, m: 'Mores Life’a kar yağıyor' },
    tipi: { n: 'Tipi', c: .97, s: .60, sn: 1, hz: .0066, hh: 300, w: 16, sea: .9, C: -8, m: 'Tipi başladı, göz gözü görmüyor' },
    kum: { n: 'Kum fırtınası', c: .36, s: .16, sd: 1, hz: .0060, hh: 260, w: 17, sea: .8, C: 36, m: 'Kum fırtınası yaklaşıyor' },
    hortum: { n: 'Hortum', c: .97, s: .92, r: .5, w: 13, sea: 1, th: 1, C: 18, m: 'HORTUM UYARISI · Merkezinden uzak dur' },
  },
  O: { acik: 'parcali parcali parcali ruzgar acik', parcali: 'acik kapali kapali ruzgar', ruzgar: 'parcali kapali parcali', kapali: 'yagmur yagmur yagmur parcali firtina', yagmur: 'firtina firtina parcali acik', firtina: 'yagmur yagmur kapali', sis: 'acik parcali', kar: 'kapali parcali', tipi: 'kar', kum: 'ruzgar parcali', hortum: 'yagmur' },
  E: { acik: 'sis', parcali: 'kum sis', ruzgar: 'kum', kapali: 'kar sis', firtina: 'hortum', kar: 'tipi' }, // nadir olaylar
  set(k, now) {
    const w = this.T[k]; this.k = k; Sky.coverT = w.c; Sky.stormT = w.s; Water.seaT = w.sea; if (Tornado.on && k !== 'hortum') Tornado.t = max(Tornado.t, Tornado.T - 9); if (k === 'hortum') { if (Tornado.on) Tornado.stop(); Tornado.start(now); }
    if (now) { Sky.cover = w.c; Sky.storm = w.s; U.uRain.value = w.r || 0; U.uWet.value = w.r ? 1 : 0; this.pS = w.sn || 0; this.pD = w.sd || 0; this.snow = w.sn ? .9 : 0; this.hz = w.hz || 0; this.hh = w.hh || 200; Wind.base = w.w; Water.sea = w.sea; this.haze(0); Sky.full(); }
    this.next = rnd.r(2, 5); if (w.m && G.state !== 'title') UI.toast(w.m, k === 'kar' ? '' : 'bad'); this.said = G.t;
  },
  pick() { const busy = Missions.cur || Jobs.cur || Jail.on || Law.stars > 2 || G.state === 'title', e = this.E[this.k]; if (!busy && e && rnd.chance(this.k === 'firtina' || this.k === 'kar' ? .30 : .16)) return rnd.pick(e.split(' ')); return rnd.pick(this.O[this.k].split(' ')); },
  temp() { const k = this.T[this.k], z = camera.position.z, y = camera.position.y; return round(k.C - 5 * U.uNight.value - 14 * smooth(-2300, -3000, z) - max(0, y - 60) * .0065); },
  haze(dt) { // olay pusu: rengi o anki ışıktan
    const w = this.T[this.k], A = U.uAmb.value, S = U.uSunCol.value, H = U.uHz.value, k = this.pD || 0, y = max(camera.position.y, 0), h = Sky.hour, dawn = smooth(4.6, 6, h) * smooth(9, 7.2, h) * (1 - Sky.storm) * .0011; if (dt) { this.hz += clamp((w.hz || 0) - this.hz, -dt * .00045, dt * .00045); this.hh = damp(this.hh || 200, w.hz ? w.hh : 200, .5, dt); }
    const d = this.hz + dawn * (1 - sat(this.hz / .002)), sy = .25 + .75 * max(0, Sky.lightDir.y), nb = U.uNight.value * .012; H.set((A.x * .62 + S.x * .052 * sy + nb * 1.3) * lerp(1, 1.16, k), (A.y * .62 + S.y * .052 * sy + nb) * lerp(1, .76, k), (A.z * .60 + S.z * .052 * sy + nb * .8) * lerp(1, .44, k), d); const hh = d > this.hz ? 60 : this.hh; U.uHp.value.set(1 / hh, d * hh * exp(-y / hh)); Sky.hz = sat(this.hz / .009);
  },
  update(dt) {
    { const c = camera.position; let b = null, bd = 60; for (const q of Rooms.L) { if (q.x1 - q.x0 > 120) continue; const d = -rin(c.x, c.z, q.x0, q.x1, q.z0, q.z1); if (d < bd) { bd = d; b = q; } } if (b) U.uRm.value.set(b.x0, b.x1, b.z0, b.z1); else U.uRm.value.setScalar(1e9); }
    this.t -= dt; if (this.t <= 0) { this.set(this.pick()); this.t = 'sis kum tipi hortum kar'.includes(this.k) ? rnd.r(80, 125) : rnd.r(110, 230); }
    const w = this.T[this.k], R = U.uRain, st = smooth(.10, .45, Sky.storm); R.value += clamp((w.r || 0) * st - R.value, -dt * .09, dt * .09); if (R.value < .003) R.value = 0; this.pS = this.pS || 0; this.pD = this.pD || 0; this.pS += clamp((w.sn || 0) * st - this.pS, -dt * .08, dt * .08); this.pD += clamp((w.sd || 0) - this.pD, -dt * .10, dt * .07);
    U.uWet.value += clamp((R.value > .05 ? 1 : this.snow > .1 && this.pS < .1 ? .55 : 0) - U.uWet.value, -dt * .011, dt * .05); this.snow = sat(this.snow + (this.pS > .1 ? dt / 60 * this.pS : -dt / 75)); U.uSnow.value = this.snow;
    Wind.upd(dt, w); Tornado.upd(dt); this.haze(dt); const v = G.player.veh ? G.player.veh.v : G.player.v; Rain.vel.value.copy(v); Rain.upd(dt, R.value, this.pS, this.pD, smooth(5.5, 13, Wind.s) * (1 - this.snow));
    if (w.th && Sky.storm > .5) { this.next -= dt; if (this.next < 0) { this.next = rnd.r(4, 13); this.fl = 1; if (rnd.chance(.72)) { const c = camera.position, a = atan2(G.camF.z, G.camF.x) + (rnd.chance(.7) ? rnd.r(-.6, .6) : rnd.r(-3.1, 3.1)), d = rnd.r(350, 2300); Bolt.strike(c.x + cos(a) * d, c.z + sin(a) * d); } else { Sky.bolt.set(rnd.r(-1, 1), .5, rnd.r(-1, 1)).normalize(); Snd.thunder(rnd.r(3, 7), .35); } } }
    Bolt.upd(dt); this.fl = max(0, this.fl - dt * 2.6); U.uFlash.value = this.fl > 0 ? this.fl * (sin(this.fl * 40) > -.3 ? 1 : .2) : 0;
    if (R.value > .25) this.wetT = 95; else this.wetT = max(0, this.wetT - dt); const e = Sky.elev; this.bow = damp(this.bow, this.wetT > 0 && R.value < .3 && Sky.storm < .5 ? smooth(.03, .10, e) * smooth(.70, .55, e) * smooth(0, 25, this.wetT) : 0, .35, dt); Sky.bow = this.bow;
    if (this.pD > .2 && rnd() < dt * 5) { const c = camera.position, a = rnd() * TAU, r = rnd.r(10, 34); FXS.smoke(c.x + cos(a) * r - Wind.x, max(World.ground(c.x, c.z, c.y), c.y - 4) + rnd.r(0, 2), c.z + sin(a) * r - Wind.z, { r: .78, g: .56, b: .34, a: .10 * this.pD, vx: Wind.x, vz: Wind.z, vy: .4, s: 2.5, gs: 3, l: 2.2, dr: .1 }); }
  },
};
