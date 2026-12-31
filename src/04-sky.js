// ---------- Gökyüzü: atmosfer saçılımı + hacimsel bulutlar + gün döngüsü ----------
const SUN_E = 20;
// Bulut katmanı: aynı yoğunluk alanı gökyüzü haritasında, içinden uçulan hacimde ve yere düşen gölgede kullanılır
const CLB = 1050, CLT = 2700;
const GL_CLOUD = /* glsl */`
precision highp sampler3D;
uniform sampler3D uN3; uniform float uCov,uStorm; uniform vec2 uWd; uniform vec3 uCL,uCS,uCA; // ışığın yönü · bulutun gördüğü güneş · gök ışığı
const float CB=${CLB}.,CT=${CLT}.,RE=6360e3;
float rmp(float v,float a,float b){ return clamp((v-a)/(b-a),0.,1.); }
float pm(float c,float g){ float k=1.+g*g-2.*g*c; return .0796*(1.-g*g)/(k*sqrt(k)); }
// yarıçapı RE+H olan küreyle kesişim: y yüksekliğinden d.y eğimiyle (yakın, uzak); hassasiyet kaybı olmadan
vec2 shell(float y,float dy,float H){ float r=RE+y,b=r*dy,q=(H-y)*(2.*RE+H+y),D=b*b+q; if(D<0.) return vec2(-1.); D=sqrt(D); return b>0.?vec2(-b-D,q/(b+D)):vec2(q/(b-D),-b+D); }
// p: dünya konumu · h: katman içi yükseklik 0..1 · e: kenar ayrıntısı (0 yok, 1 uzak, 2 yakın)
float cloudD(vec3 p,float h,float e){
  if(h<=0.||h>=1.) return 0.; vec2 q=p.xz+uWd+h*h*vec2(520.,190.); float a=textureLod(uNoise,q*1.9e-5,0.).r,b=textureLod(uNoise,q*6.7e-5+.31,0.).r;
  float cv=clamp(uCov+(a-.5)*mix(2.5,.45,smoothstep(.15,.85,uCov))+(b-.5)*.62*(1.-uStorm*.6),0.,1.),ty=smoothstep(.36,.68,b+.22*uStorm+.12*(uCov-.4));
  float g=smoothstep(0.,.055,h)*(1.-smoothstep(mix(.10,.55,ty),mix(.34,1.,ty),h)); if(g*cv<.01) return 0.;
  float n=rmp(textureLod(uN3,vec3(q.x,p.y*1.3,q.y)*2.05e-4,0.).r,.36,.94),d=rmp(n*g,1.-cv,1.06-cv*.42); if(d<=0.) return 0.;
  if(e>0.){ float f=textureLod(uN3,vec3(q.x+p.y*.35,p.y*1.1,q.y)*1.55e-3,0.).g; if(e>1.) f=f*.68+.32*textureLod(uN3,vec3(q.x,p.y,q.y+p.y*.3)*6.7e-3,0.).g; f=mix(f,1.-f,clamp(h*6.,0.,1.)); d=rmp(d,f*.92*(1.-d*.45),1.); }
  return d;
}
// o: kamera (gerçek yükseklik) · A..B: katmandan geçen aralık · pw>1: örnekler yakına yığılır · tm: ağırlıklı uzaklık
// Boşlukta büyük adım; buluta değince bir adım geri gelip ince adımla yürür: yüzey keskin çıkar
vec4 cloudMarch(vec3 o,vec3 d,float A,float B,float j,float pw,out float tm){
  float mu=dot(d,uCL),T=1.,wz=0.,tz=0.,k2=(1.-d.y*d.y)/(2.*RE),S0=(B-A)/float(CS),dt=min(S0,max(46.,A*.07)),t=A+j*dt; vec3 cl=vec3(0.); float p1=pm(mu,.80)*.40+pm(mu,-.25)*.60,p2=pm(mu,.30),ps=uCL.y<0.?-1.:1.; int fn=0;
  vec3 ld=vec3(uCL.x,ps*max(abs(uCL.y),.07),uCL.z); float m1=1.+uStorm*.6;
  for(int i=0;i<CN;i++){ if(t>B) break; float y=o.y+t*(d.y+k2*t),h=(y-CB)/(CT-CB); vec3 p=vec3(o.x+d.x*t,y,o.z+d.z*t);
    if(fn==0){ if(cloudD(p,h,0.)>0.){ t=max(A,t-dt)+dt*.25*j; fn=6; } else { t+=dt; dt=max(min(S0,46.),min(t*.075,max(S0*1.7,300.))); } continue; }
    float ds=dt*.25,r=cloudD(p,h,t<3200.?2.:1.);
    if(r>.004){ fn=6; float s=0.,lt=0.; for(int k=0;k<LN;k++){ float dl=(20.+float(k*k)*28.)*(LN<4?1.7:1.); lt+=dl; vec3 z=p+ld*(lt-dl*.4); s+=cloudD(z,(z.y-CB)/(CT-CB),k<2?1.:0.)*dl; }
      s*=.036*m1; float pd=mix(1.,1.-exp(-r*8.),.5*clamp(1.-mu,0.,1.)); vec3 S=uCS*(exp(-s)*p1+exp(-s*.28)*p2*.60+exp(-s*.075)*.0796*.50)*pd*2.15+uCA*(.20+.62*h)*(1.-.35*r);
      float a=1.-exp(-.062*r*ds*m1); cl+=T*a*S; wz+=T*a; tz+=T*a*t; T*=1.-a; if(T<.015){ T=0.; break; } }
    else if(--fn==0){ t+=dt*.5; continue; }
    t+=ds; }
  tm=wz>0.?tz/wz:B; return vec4(cl,T);
}
`;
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
    const f = GL_CLOUD.replace('uniform sampler3D uN3;', 'uniform sampler3D uN3; uniform sampler2D uNoise;') + /* glsl */`
    uniform vec3 uS,uMoon; uniform float uNight;
    const float RA=6460e3; const vec3 bR=vec3(5.802,13.558,33.1)*1e-6,bO=vec3(.65,1.881,.085)*1e-6; const float bMs=3.996e-6*1.25,bMe=4.44e-6*1.25;
    float sph(vec3 o,vec3 d,float r){ float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c; return h<0.?-1.:-b+sqrt(h); }
    vec3 den(float h){ h=max(h,0.); return vec3(exp(-h/8e3),exp(-h/1.2e3),max(0.,1.-abs(h-25e3)/15e3)); }
    vec3 ext(vec3 o){ return exp(-(bR*o.x+bMe*o.y+bO*o.z)); }
    vec3 optd(vec3 p,vec3 d){ float L=sph(p,d,RA); vec3 s=vec3(0.); for(int i=0;i<6;i++){ float a=float(i)/6.,b=float(i+1)/6.; a*=a;b*=b; vec3 q=p+d*(a+b)*.5*L; s+=den(length(q)-RE)*(b-a)*L; } return s; }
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
      // yüksek sirüs: rüzgâr boyunca taranmış ince buz bulutu
      if(d.y>.02){ float t=shell(80.,d.y,8200.).y; vec2 q=(d.xz*t+uWd*1.6)*vec2(1.,.38)*2.1e-5; float w=textureLod(uNoise,q*.5+.17,0.).r; q+=(vec2(w,textureLod(uNoise,q*1.7,0.).r)-.5)*.10; float c=smoothstep(.50,.92,textureLod(uNoise,q*vec2(1.,3.4),0.).r*.62+textureLod(uNoise,q*vec2(3.1,9.),0.).g*.28+w*.26)*smoothstep(.02,.16,d.y)*(1.-uStorm)*.55; float m=dot(d,uCL); sky=mix(sky,uCS*(pm(m,.72)*1.5+.075)+uCA*.40,c*.62); }
      float T=1.;
      #ifdef ML_CLOUDS
      if(d.y>.006){ float t0=shell(80.,d.y,CB).y,t1=min(shell(80.,d.y,CT).y,t0+14e3),tm; float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); vec4 c=cloudMarch(vec3(0.,80.,0.),d,t0,t1,j,1.,tm);
        float k=exp(-tm/38e3),f=smoothstep(.006,.05,d.y); c.rgb=mix(sky*(1.-c.a),c.rgb,k); T=mix(1.,c.a,f); sky=sky*T+c.rgb*f; }
      #endif
      gl_FragColor=vec4(sky,T);
    }`;
    this.cu = { uN3: { value: null }, uCov: { value: .4 }, uStorm: { value: 0 }, uWd: { value: this.wind }, uCL: { value: new V3(0, 1, 0) }, uCS: { value: new V3() }, uCA: { value: new V3() } };
    this.cu.uN3.value = cloudNoise3D();
    this.mapU = Object.assign({ uS: { value: this.sunDir }, uMoon: { value: this.moonDir }, uNoise: U.uNoise, uNight: U.uNight }, this.cu);
    this.mapMat = fsMat(f, this.mapU, { defines: { CN: Q.cloudSteps * 2, CS: Q.cloudSteps, LN: 3, ML_CLOUDS: 1 } }); this.clrMat = fsMat(f, this.mapU, { defines: { CN: 1, CS: 1, LN: 1 } });
    this.alloc();
    this.dome = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: Object.assign({ uSun: { value: this.sunDir }, uMoon: { value: this.moonDir }, uSunC: { value: new V3() }, uBow: { value: 0 }, uBolt: { value: this.bolt } }, U),
      vertexShader: 'varying vec3 vD; void main(){ vD=position+vec3(.0137,.0171,.0113); vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*vD*50.,1.); gl_Position=p.xyww*vec4(1.,1.,.999999,1.); }',
      fragmentShader: /* glsl */`varying vec3 vD; uniform vec3 uSun,uMoon,uSunC,uBolt; uniform float uNight,uTime,uFlash,uBow; uniform sampler2D uNoise,uSkyC; uniform float uVol; ${GL_SKYFN}
      float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
      void main(){ vec3 d=normalize(vD); vec3 e=normalize(vec3(d.x,max(d.y,0.),d.z)); vec2 u=skyUV(e); vec2 tx=.8/vec2(textureSize(uSkyA,0)); vec4 s=vec4(0.); if(uVol>.5) s=vec4(textureLod(uSkyC,u,0.).rgb,1.); else for(int k=0;k<4;k++){ vec2 o=k==0?vec2(tx.x,tx.y*.35):k==1?vec2(-tx.x,-tx.y*.35):k==2?vec2(-tx.x*.35,tx.y):vec2(tx.x*.35,-tx.y); s+=.25*mix(textureLod(uSkyA,u+o,0.),textureLod(uSkyB,u+o,0.),uSkyMix); } vec3 c=s.rgb; float T=s.a*s.a;
        c=mix(c,skyL(normalize(vec3(d.x,max(d.y,0.)*.6+.035,d.z)),4.),smoothstep(uVol>.5?.02:.05,-.005,d.y));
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
    this.mapMat.defines.CN = Q.cloudSteps * 2; this.mapMat.defines.CS = Q.cloudSteps; this.mapMat.needsUpdate = true; this.ready = false; if (!this.rc) { const r = this.rc = new THREE.WebGLRenderTarget(384, 192, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); r.texture.wrapS = THREE.RepeatWrapping; U.uSkyC.value = r.texture; }
  },
  full() { // ilk açılışta haritayı tek seferde üret
    this.sync(); for (let i = 0; i < 2; i++) { const r = this.rts[i]; r.scissorTest = false; r.texture.generateMipmaps = true; fsPass(this.mapMat, r); }
    this.clear(); this.cur = 1; U.uSkyA.value = this.rts[0].texture; U.uSkyB.value = this.rts[1].texture; U.uSkyMix.value = 1; this.slice = 0; this.ready = true; renderer.setRenderTarget(null); this.env();
  },
  sync() {
    const a = (this.hour - 6) / 12 * PI; this.sunDir.set(cos(a), sin(a) * .93, .30).normalize(); this.elev = this.sunDir.y;
    this.moonDir.set(-cos(a) * .9, -sin(a) * .8 + .12, -.45).normalize();
    U.uNight.value = smooth(.06, -.13, this.elev); this.cu.uCov.value = this.cover; this.cu.uStorm.value = this.storm;
    const isSun = this.elev > -.035, T = this.transmit(this.sunDir), f = smooth(-.035, .02, this.elev), st = (1 - this.storm * .88) * (1 - .55 * this.hz);
    const c = this.sun.color;
    if (isSun) { c.setRGB(T[0] * f, T[1] * f, T[2] * f); this.sun.intensity = SUN_E * st; this.lightDir.copy(this.sunDir); if (this.lightDir.y < .03) { this.lightDir.y = .03; this.lightDir.normalize(); } }
    else { c.setRGB(.50, .62, .96); this.sun.intensity = .74 * smooth(-.035, -.16, this.elev) * smooth(.0, .15, this.moonDir.y) * st; this.lightDir.copy(this.moonDir); if (this.lightDir.y < .12) { this.lightDir.y = .12; this.lightDir.normalize(); } }
    U.uSunDir.value.copy(this.lightDir); U.uSunCol.value.set(c.r, c.g, c.b).multiplyScalar(this.sun.intensity);
    this.dome.material.uniforms.uSunC.value.set(T[0], T[1], T[2]).multiplyScalar(SUN_E * f);
    const day = smooth(-.12, .3, this.elev); U.uAmb.value.set(lerp(.012, .85, day), lerp(.016, 1.0, day), lerp(.034, 1.25, day)).multiplyScalar(1 - this.storm * .5);
    { // bulutun gördüğü ışık: tan vaktinde yer karanlıkken bulut çoktan aydınlanır
      const c = this.cu, H = this.transmit(this.sunDir, 1900), n = U.uNight.value, m = .30 * smooth(-.02, .1, this.moonDir.y) * n, k = SUN_E * (1 - this.storm * .80), sn = this.elev > -.05; c.uCL.value.copy(sn ? this.sunDir : this.moonDir); sn ? c.uCS.value.set(H[0] * k, max(H[1], H[0] * .40) * k, max(H[2], H[0] * .25) * k) : c.uCS.value.set(.30, .38, .55).multiplyScalar(m * 1.1); const A = U.uAmb.value, w = .95 * (1 - this.storm * .30); c.uCA.value.set(A.x * w + .012 * n, A.y * w + .010 * n, A.z * w + .012 * n);
    }
    this.expo = lerp(lerp(1.55, .92, smooth(-.12, .04, this.elev)), .40, smooth(.0, .42, this.elev)) * (1 + this.storm * .45 * day) * this.adapt;
    U.uFog.value.set(lerp(.000085, .00016, U.uNight.value) * (1 + this.storm * 5 + this.haze() * 1.4), 420, 1);
  },
  clear() { const ac = renderer.autoClear; renderer.autoClear = false; fsPass(this.clrMat, this.rc); renderer.autoClear = ac; this.clT = 0; },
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
    if (Q.vol[1] && (this.clT = (this.clT || 0) + dt) > .4) this.clear(); this.envT += dt; if (this.envT > 5) this.env();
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
