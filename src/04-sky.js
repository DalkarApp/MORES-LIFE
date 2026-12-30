// ---------- Gökyüzü: atmosfer saçılımı + hacimsel bulutlar + gün döngüsü ----------
const SUN_E = 20;
const Sky = {
  hour: 18.35, day: 1, speed: 1 / 95, // oyun saati / gerçek saniye
  adapt: 1, cover: .42, coverT: .42, storm: 0, stormT: 0, wind: new V2(0, 0), hz: 0, bow: 0, bolt: new V3(0, 1, 0),
  sunDir: new V3(), moonDir: new V3(), lightDir: new V3(), elev: 0, rts: [], slice: 0, cur: 0, mixT: 1, envT: 0,
  transmit(d, alt = 60) { // CPU geçirgenlik (güneş rengi)
    const RE = 6360e3, RA = 6460e3, bR = [5.802e-6, 13.558e-6, 33.1e-6], bM = 4.44e-6 * 1.25, bO = [.65e-6, 1.881e-6, .085e-6];
    const y = RE + alt, b = y * d.y, L = -b + sqrt(max(0, b * b - y * y + RA * RA)), N = 32; let r = 0, m = 0, o = 0;
    for (let i = 0; i < N; i++) { const t = pow((i + .5) / N, 2) * L, dt = (pow((i + 1) / N, 2) - pow(i / N, 2)) * L; const h = sqrt(y * y + t * t + 2 * y * t * d.y) - RE; if (h < -200) return [0, 0, 0]; r += exp(-h / 8e3) * dt; m += exp(-h / 1.2e3) * dt; o += max(0, 1 - abs(h - 25e3) / 15e3) * dt; }
    return [0, 1, 2].map(i => exp(-(bR[i] * r + bM * m + bO[i] * o)));
  },
  init() {
    const f = /* glsl */`
    precision highp sampler3D;
    uniform vec3 uS,uMoon,uTint; uniform sampler2D uNoise; uniform sampler3D uN3; uniform float uCov,uStorm,uNight; uniform vec2 uWind;
    const float RE=6360e3,RA=6460e3; const vec3 bR=vec3(5.802,13.558,33.1)*1e-6,bO=vec3(.65,1.881,.085)*1e-6; const float bMs=3.996e-6*1.25,bMe=4.44e-6*1.25;
    float sph(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; return h<0.?-1.:-b+sqrt(h); }
    vec3 den(float h){ h=max(h,0.); return vec3(exp(-h/8e3),exp(-h/1.2e3),max(0.,1.-abs(h-25e3)/15e3)); }
    vec3 ext(vec3 o){ return exp(-(bR*o.x+bMe*o.y+bO*o.z)); }
    vec3 optd(vec3 p,vec3 d){ float L=sph(p,d,RA); vec3 s=vec3(0.); for(int i=0;i<6;i++){ float a=float(i)/6.,b=float(i+1)/6.; a*=a;b*=b; vec3 q=p+d*(a+b)*.5*L; s+=den(length(q)-RE)*(b-a)*L; } return s; }
    float pm(float c,float g){ float k=1.+g*g-2.*g*c; return .0796*(1.-g*g)/(k*sqrt(k)); }
    float dn(vec3 p,float h,float det){
      float c=texture2D(uNoise,(p.xz+uWind)*1.35e-5).r; c=clamp((c-.5)*1.9+.5,0.,1.);
      float n=texture(uN3,(p+vec3(uWind.x,0.,uWind.y))*1.45e-4).r;
      float pr=smoothstep(0.,.1,h)*smoothstep(1.,.25+.35*c,h);
      float th=1.-uCov*(.25+1.15*c)-uStorm*.30; float d=clamp((n*pr-th)/(1.-th+.05),0.,1.);
      if(det>0.&&d>0.){ float e=texture(uN3,(p*1.1+vec3(uWind.x*1.3,0.,uWind.y))*8.5e-4).r; d=clamp(d-(1.-e)*.42*(1.-d),0.,1.); }
      return d;
    }
    void main(){
      float az=(vUv.x-.5)*6.2831853, el=vUv.y*vUv.y*1.5707963; vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
      vec3 o=vec3(0.,RE+80.,0.); float L=sph(o,d,RA),mu=dot(d,uS),pR=.0597*(1.+mu*mu),pM=pm(mu,.78)*.92+pm(mu,-.2)*.08;
      vec3 acc=vec3(0.),od=vec3(0.),ms=vec3(0.);
      for(int i=0;i<20;i++){ float a=float(i)/20.,b=float(i+1)/20.; a*=a;b*=b; float ds=(b-a)*L; vec3 p=o+d*(a+b)*.5*L; float h=length(p)-RE; vec3 q=den(h); od+=q*ds;
        float hor=dot(normalize(p),uS); vec3 T=vec3(0.); float ho=sqrt(1.-(RE/(RE+max(h,1.)))*(RE/(RE+max(h,1.)))); if(hor>-ho-.02) T=ext(optd(p,uS))*smoothstep(-ho-.02,-ho+.03,hor);
        vec3 V=ext(od); vec3 sc=bR*q.x*pR+bMs*q.y*pM; acc+=sc*T*V*ds; ms+=(bR*q.x+bMs*q.y)*V*ds*.0796*smoothstep(-.18,.35,uS.y)*vec3(.55,.75,1.)*.36; }
      vec3 sky=(acc+ms)*${SUN_E.toFixed(1)};
      sky+=vec3(.0022,.0042,.0105)*(1.+.8*(1.-d.y))*uNight + vec3(.05,.022,.03)*exp(-d.y*7.)*uNight*.55;
      sky=mix(sky,vec3(dot(sky,vec3(.3,.5,.2)))*vec3(.62,.68,.78)*.75,uStorm*.85);
      // bulutlar
      float T=1.; vec3 cl=vec3(0.); const float CB=1250.,CT=3300.;
      if(d.y>.006){
        float t0=sph(o,d,RE+CB),t1=sph(o,d,RE+CT); t1=min(t1,t0+22e3); int N=ML_STEPS; float ds=(t1-t0)/float(N);
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec3 sc=ext(optd(vec3(0.,RE+2200.,0.),uS))*smoothstep(-.06,.02,uS.y)*${SUN_E.toFixed(1)}; vec3 mo=vec3(.30,.38,.55)*.35*uNight*smoothstep(-.02,.1,uMoon.y);
        vec3 Ld=uS.y>-.05?uS:uMoon; vec3 Lc=uS.y>-.05?sc:mo; float cm=dot(d,Ld); float ph=mix(pm(cm,.72),pm(cm,-.15),.55)*1.7+.035;
        vec3 amb=sky*.55+vec3(.16,.21,.30)*smoothstep(-.12,.3,uS.y)*2.4+vec3(.008,.007,.010)*uNight; amb*=1.-uStorm*.55; float tz=0.,wz=0.;
        for(int i=0;i<N;i++){ float t=t0+(float(i)+j)*ds; vec3 p=o+d*t; float h=(length(p)-RE-CB)/(CT-CB); vec3 q=vec3(p.x,h*(CT-CB),p.z); float r=dn(q,h,1.);
          if(r>.004){ float s=0.; vec3 l=vec3(Ld.x,max(Ld.y,.08),Ld.z); for(int k=1;k<=4;k++){ float lt=float(k*k)*42.; vec3 z=q+l*lt; s+=dn(z,z.y/(CT-CB),0.)*float(2*k-1)*42.; }
            float sg=.021*r*(1.+uStorm); float lt=max(exp(-s*.017),.32*exp(-s*.0042)); float pw=1.-exp(-r*7.); vec3 S=Lc*lt*ph*pw*2.2+amb*(.32+.68*h)*.34;
            float a=1.-exp(-sg*ds*.8); cl+=T*a*S; wz+=T*a; tz+=T*a*t; T*=1.-a; if(T<.02) break; } }
        if(wz>0.){ float k=exp(-(tz/wz)/38e3); float w=1.-T; cl=mix(sky*w,cl,k); } float f=smoothstep(.006,.05,d.y); T=mix(1.,T,f); cl*=f;
      }
      gl_FragColor=vec4(sky*T+cl,T);
    }`;
    this.n3 = cloudNoise3D(48);
    this.mapU = { uS: { value: this.sunDir }, uMoon: { value: this.moonDir }, uTint: { value: new V3() }, uNoise: U.uNoise, uN3: { value: this.n3 }, uCov: { value: .4 }, uStorm: { value: 0 }, uNight: U.uNight, uWind: { value: this.wind } };
    this.mapMat = fsMat(f, this.mapU, { defines: { ML_STEPS: Q.cloudSteps } });
    this.alloc();
    this.dome = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: Object.assign({ uSun: { value: this.sunDir }, uMoon: { value: this.moonDir }, uSunC: { value: new V3() }, uBow: { value: 0 }, uBolt: { value: this.bolt } }, U),
      vertexShader: 'varying vec3 vD; void main(){ vD=position+vec3(.0137,.0171,.0113); vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*vD*50.,1.); gl_Position=p.xyww*vec4(1.,1.,.999999,1.); }',
      fragmentShader: /* glsl */`varying vec3 vD; uniform vec3 uSun,uMoon,uSunC,uBolt; uniform float uNight,uTime,uFlash,uBow; uniform sampler2D uNoise; ${GL_SKYFN}
      float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      void main(){ vec3 d=normalize(vD); vec3 e=normalize(vec3(d.x,max(d.y,0.),d.z)); vec2 u=skyUV(e); vec2 tx=.8/vec2(textureSize(uSkyA,0)); vec4 s=vec4(0.); for(int k=0;k<4;k++){ vec2 o=k==0?vec2(tx.x,tx.y*.35):k==1?vec2(-tx.x,-tx.y*.35):k==2?vec2(-tx.x*.35,tx.y):vec2(tx.x*.35,-tx.y); s+=.25*mix(textureLod(uSkyA,u+o,0.),textureLod(uSkyB,u+o,0.),uSkyMix); } vec3 c=s.rgb; float T=s.a*s.a;
        c=mix(c,skyL(normalize(vec3(d.x,max(d.y,0.)*.6+.035,d.z)),4.),smoothstep(.05,-.005,d.y));
        float m=dot(d,uSun); c+=uSunC*(smoothstep(.99994,.99997,m)*70.+pow(max(m,0.),1800.)*1.2)*T*smoothstep(-.012,.004,d.y);
        float n=dot(d,uMoon); if(n>.9994&&d.y>0.){ vec3 a=normalize(cross(uMoon,vec3(0.,1.,0.))),b=cross(a,uMoon); vec2 q=vec2(dot(d,a),dot(d,b))/.0215; float r=length(q); float z=sqrt(max(0.,1.-r*r)); float l=smoothstep(-.1,.7,dot(vec3(q,z),normalize(vec3(.5,.25,.6)))); c+=vec3(1.,.95,.85)*smoothstep(1.,.95,r)*l*(.55+.7*texture2D(uNoise,q*.12+.3).r)*1.1*T*uNight; }
        c+=vec3(.5,.6,.9)*pow(max(n,0.),260.)*.05*uNight*T;
        if(uNight>.02&&d.y>0.){ vec3 g=d*230.,i=floor(g); float h=h31(i); if(h>.9925){ vec3 f=fract(g)-.5; float r=length(f); c+=mix(vec3(.7,.8,1.),vec3(1.,.8,.6),h31(i+7.))*smoothstep(.34,0.,r)*(h-.9925)*170.*(.7+.3*sin(uTime*3.+h*900.))*uNight*T*smoothstep(0.,.25,d.y)*.42; } }
        c+=uFlash*vec3(.55,.6,.9)*(1.2-s.a)*(.35+2.6*exp(-3.2*acos(clamp(dot(d,uBolt),-1.,1.))));
        if(uBow>.002&&d.y>-.02){ float a=acos(clamp(dot(d,-uSun),-1.,1.))*57.2958,x=(a-40.2)/2.2,z=1.-(a-50.4)/3.4; vec3 k=vec3(exp(-pow((x-.95)/.27,2.))+.30*exp(-pow((x-.0)/.16,2.)),exp(-pow((x-.55)/.24,2.)),exp(-pow((x-.18)/.24,2.))),k2=vec3(exp(-pow((z-.95)/.27,2.)),exp(-pow((z-.55)/.24,2.)),exp(-pow((z-.18)/.24,2.))); c+=(k*.62+k2*.17+vec3(.085)*smoothstep(41.5,38.,a)*smoothstep(20.,40.,a))*uBow*smoothstep(-.01,.05,d.y)*(.35+.05*uSunC); }
        c=hzSky(c,d.y);
        gl_FragColor=vec4(c,1.); }`
    }));
    this.dome.frustumCulled = false; this.dome.renderOrder = 900; scene.add(this.dome);
    // PBR ortam haritası
    this.envScene = new THREE.Scene();
    this.envDome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: Object.assign({ uG: { value: new V3() } }, U), vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 vD; uniform vec3 uG; ${GL_SKYFN} void main(){ vec3 d=normalize(vD); vec3 s=skyL(normalize(vec3(d.x,max(d.y,.01),d.z)),d.y<0.?5.:1.); gl_FragColor=vec4(mix(uG,min(s,vec3(30.)),smoothstep(-.04,.02,d.y)),1.); }` }));
    this.envScene.add(this.envDome); this.pmrem = new THREE.PMREMGenerator(renderer);
    this.sun = new THREE.DirectionalLight(0xffffff, 1); this.sun.castShadow = true; scene.add(this.sun, this.sun.target);
    this.sun2 = new THREE.DirectionalLight(0xffffff, 1); this.sun2.castShadow = true; scene.add(this.sun2, this.sun2.target);
    this.setShadow();
  },
  setShadow() {
    const s = this.sun.shadow; if (s.map) { s.map.dispose(); s.map = null; } s.mapSize.set(Q.shadow, Q.shadow); this.r0 = [85, 46, 54, 66][Q.level]; const c = s.camera; c.left = c.bottom = -this.r0; c.right = c.top = this.r0; c.near = 1; c.far = 900; c.updateProjectionMatrix(); s.bias = -.00035; s.normalBias = .05;
    const f = this.sun2.shadow; if (f.map) { f.map.dispose(); f.map = null; } this.sun2.visible = this.sun2.castShadow = !!Q.shadowFar; f.mapSize.set(Q.shadowFar || 16, Q.shadowFar || 16); this.r1 = 330; const g = f.camera; g.left = g.bottom = -this.r1; g.right = g.top = this.r1; g.near = 1; g.far = 1500; g.updateProjectionMatrix(); f.bias = -.0009; f.normalBias = .35; f.autoUpdate = false; f.needsUpdate = true; this.farT = 0;
  },
  alloc() {
    this.rts.forEach(r => r.dispose());
    this.rts = [0, 1, 2].map(() => { const r = new THREE.WebGLRenderTarget(Q.sky, Q.sky / 2, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); r.texture.wrapS = THREE.RepeatWrapping; return r; });
    this.mapMat.defines.ML_STEPS = Q.cloudSteps; this.mapMat.needsUpdate = true; this.ready = false;
  },
  full() { // ilk açılışta haritayı tek seferde üret
    this.sync(); for (let i = 0; i < 2; i++) { const r = this.rts[i]; r.scissorTest = false; r.texture.generateMipmaps = true; fsPass(this.mapMat, r); }
    this.cur = 1; U.uSkyA.value = this.rts[0].texture; U.uSkyB.value = this.rts[1].texture; U.uSkyMix.value = 1; this.slice = 0; this.ready = true; renderer.setRenderTarget(null); this.env();
  },
  sync() {
    const a = (this.hour - 6) / 12 * PI; this.sunDir.set(cos(a), sin(a) * .93, .30).normalize(); this.elev = this.sunDir.y;
    this.moonDir.set(-cos(a) * .9, -sin(a) * .8 + .12, -.45).normalize();
    U.uNight.value = smooth(.06, -.13, this.elev); this.mapU.uCov.value = this.cover; this.mapU.uStorm.value = this.storm;
    const isSun = this.elev > -.035, T = this.transmit(this.sunDir), f = smooth(-.035, .02, this.elev), st = (1 - this.storm * .88) * (1 - .55 * this.hz);
    const c = this.sun.color;
    if (isSun) { c.setRGB(T[0] * f, T[1] * f, T[2] * f); this.sun.intensity = SUN_E * st; this.lightDir.copy(this.sunDir); if (this.lightDir.y < .03) { this.lightDir.y = .03; this.lightDir.normalize(); } }
    else { c.setRGB(.50, .62, .96); this.sun.intensity = .74 * smooth(-.035, -.16, this.elev) * smooth(.0, .15, this.moonDir.y) * st; this.lightDir.copy(this.moonDir); if (this.lightDir.y < .12) { this.lightDir.y = .12; this.lightDir.normalize(); } }
    U.uSunDir.value.copy(this.lightDir); U.uSunCol.value.set(c.r, c.g, c.b).multiplyScalar(this.sun.intensity);
    this.dome.material.uniforms.uSunC.value.set(T[0], T[1], T[2]).multiplyScalar(SUN_E * f);
    const day = smooth(-.12, .3, this.elev); U.uAmb.value.set(lerp(.012, .85, day), lerp(.016, 1.0, day), lerp(.034, 1.25, day)).multiplyScalar(1 - this.storm * .5);
    this.expo = lerp(lerp(1.55, .92, smooth(-.12, .04, this.elev)), .40, smooth(.0, .42, this.elev)) * (1 + this.storm * .45 * day) * this.adapt;
    U.uFog.value.set(lerp(.000085, .00016, U.uNight.value) * (1 + this.storm * 5 + this.haze() * 1.4), 420, 1);
  },
  haze() { return smooth(.35, .05, this.elev) * smooth(-.1, .05, this.elev); },
  env() {
    const g = this.envDome.material.uniforms.uG.value, s = U.uSunCol.value, k = max(0, this.lightDir.y) * .055; g.set(s.x * k + U.uAmb.value.x * .16, s.y * k + U.uAmb.value.y * .16, s.z * k * .9 + U.uAmb.value.z * .15);
    const P = this.pmrem; this.envT = 0;
    if (this.envRT) { P._sceneToCubeUV(this.envScene, .1, 100, this.envRT, this.envO); P._applyPMREM(this.envRT); P._cleanup(this.envRT); renderer.setRenderTarget(null); return; }
    // ilk sefer: PMREM'in arka plan malzemesinin ikizi sahnede kalır; böylece programı bellekten düşmez
    const bg = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ name: 'PMREM.Background', side: THREE.BackSide, depthWrite: false, depthTest: false })); bg.renderOrder = -1; bg.frustumCulled = false; this.envScene.add(bg); this.envO = new V3();
    this.envRT = P.fromScene(this.envScene, 0, .1, 100); scene.environment = this.envRT.texture; bg.visible = false;
  },
  update(dt, fx, fy, fz) {
    this.hour += dt * this.speed; if (this.hour >= 24) { this.hour -= 24; this.day++; }
    this.cover = damp(this.cover, this.coverT, .08, dt); this.storm = damp(this.storm, this.stormT, .12, dt);
    { const q = (11 + Wind.base * 1.7) / max(Wind.s, .5) * dt; this.wind.x -= Wind.x * q; this.wind.y -= Wind.z * q; } this.dome.material.uniforms.uBow.value = this.bow; this.sync();
    // dilim dilim yeni gökyüzü haritası
    const N = Q.sky >= 2048 ? 48 : 24, tgt = this.rts[(this.cur + 1) % 3];
    if (this.mixT >= 1) {
      const h = tgt.height / N, last = this.slice === N - 1; tgt.scissorTest = true; tgt.scissor.set(0, floor(this.slice * h), tgt.width, ceil(h) + 1); tgt.texture.generateMipmaps = last;
      const ac = renderer.autoClear; renderer.autoClear = false; fsPass(this.mapMat, tgt); renderer.autoClear = ac;
      if (++this.slice >= N) { this.slice = 0; this.mixT = 0; U.uSkyA.value = this.rts[this.cur].texture; this.cur = (this.cur + 1) % 3; U.uSkyB.value = this.rts[this.cur].texture; }
    } else this.mixT = min(1, this.mixT + dt * 1.2);
    U.uSkyMix.value = this.mixT;
    this.envT += dt; if (this.envT > 5) this.env();
    this.place(fx, fy, fz, dt);
  },
  jump(h) { this.hour = h; this.full(); this.farT = 0; },
  _x: new V3(), _y: new V3(), _p: new V3(),
  place(x, y, z, dt) { // gölge kameralarını texel'e oturt
    const L = this.lightDir, X = this._x.crossVectors(UP, L).normalize(), Y = this._y.crossVectors(L, X), P = this._p;
    const put = (l, r, D) => { const t = 2 * r / l.shadow.mapSize.x; P.set(x, y, z); const a = round(P.dot(X) / t) * t, b = round(P.dot(Y) / t) * t, c = P.dot(L); P.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(L, c); l.target.position.copy(P); l.position.copy(P).addScaledVector(L, D); l.target.updateMatrixWorld(); l.updateMatrixWorld(); };
    put(this.sun, this.r0, 420);
    if (Q.shadowFar) { this.farT -= dt; if (this.farT <= 0) { this.farT = .45; put(this.sun2, this.r1, 760); this.sun2.shadow.needsUpdate = true; } }
  },
};
