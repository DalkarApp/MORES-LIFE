// ---------- Deniz: dalga tayfı her karede iki dokuya yazılır (uzun + kısa dalga), ağ gerçekten kabarır ----------
const SL0 = 317, SL1 = 37.3, BOG = [2760, -3740, 1250, 1750];
const seaG = (x, z, s) => 1 + 2.1 * pow(max(1 - s, 0), 1.5) * smooth(1, .4, sqrt(((x - BOG[0]) / BOG[2]) ** 2 + ((z - BOG[1]) / BOG[3]) ** 2));
const GL_SEA = GL_HT + /* glsl */`uniform sampler2D uD0,uD1; uniform vec4 uSea; // kıyı dalgası, kılcal pürüz, köpük, esinti
#define INM(w) (max(abs(w.x),abs(w.y))<${HALF - 6}.)
vec3 hgtG(vec2 w){ vec2 u=clamp((w+${HALF}.)/${HC}.,0.,${HN - 1}.999),i=floor(u),f=u-i; ivec2 p=ivec2(i),m=ivec2(${HN - 1}); float a=texelFetch(uHT,p,0).r,b=texelFetch(uHT,min(p+ivec2(1,0),m),0).r,c=texelFetch(uHT,min(p+ivec2(0,1),m),0).r,d=texelFetch(uHT,min(p+ivec2(1,1),m),0).r; return vec3(mix(mix(a,b,f.x),mix(c,d,f.x),f.y),mix(b-a,d-c,f.y)/${HC}.,mix(c-a,d-b,f.x)/${HC}.); }
// kıyı dalgası: derinliğe göre ilerleyen tepe + kuma tırmanan ince su
float shN(vec2 w){ return textureLod(uNoise,w*.0043,0.).r*10.5+textureLod(uNoise,w*.019,0.).r*3.; }
float shK(float d,float g){ return smoothstep(.36,.17,g)*smoothstep(8.,3.4,d)*smoothstep(-2.,-1.,d)*uSea.x; }
vec4 shW(float d,float n){ float q=(d*4.4+uTime*.92+n)*.15915494,f=fract(q),s=f-step(.80,f),id=floor(q)+step(.80,f); float c=s<0.?smoothstep(-.105,0.,s):exp(-s*5.5)*(1.-smoothstep(.55,.80,s)); float A=(.16+.46*smoothstep(4.4,1.6,d))*smoothstep(-.05,1.,d)*(.62+.6*h11(id*.37+3.1)); return vec4(A*(c-.16)+(.05+.20*(.5+.5*cos(uTime*.92+n-.7)))*smoothstep(1.2,0.,d),c,s<0.?0.:exp(-s*3.2),id); }
// ağ köşesinin yer değiştirmesi: w sakin konum, cl hücre boyu (m)
float seaG(vec2 w){ return 1.+2.1*pow(max(1.-uSea.w,0.),1.5)*smoothstep(1.,.4,length((w-vec2(${BOG[0]}.,${BOG[1]}.))/vec2(${BOG[2]}.,${BOG[3]}.))); }
vec3 seaD(vec2 w,float cl){ vec3 h=INM(w)?hgtG(w):vec3(-16.,0.,0.); float d=-h.x; vec3 D=vec3(0.); if(d<-1.6) return D; D=textureLod(uD0,w/${SL0}.,max(0.,log2(cl*2.2*SN/${SL0}.))).xyz*smoothstep(.2,6.,d)*seaG(w)*smoothstep(36.,9.,cl); if(cl<3.) D+=textureLod(uD1,w/${SL1},max(0.,log2(cl*2.2*SN/${SL1}))).xyz*smoothstep(-.05,1.4,d)*smoothstep(3.,1.,cl); float k=shK(d,length(h.yz)); if(k>.004) D.y+=shW(d,shN(w)).x*k; return D; }
`;
// köpük dokusu: hücre kenarlarında toplanan dantel
const GL_LACE = 'float lace(vec2 w,float I){ if(I<.012) return 0.; w+=(vec2(texture2D(uNoise,w*.052).g,texture2D(uNoise,w*.052+.47).g)-.5)*3.4+(vec2(texture2D(uNoise,w*.21).g,texture2D(uNoise,w*.21+.31).g)-.5)*.7; float a=texture2D(uNoise,w*.043).b,b=texture2D(uNoise,w*.131+.37).b,g=texture2D(uNoise,w*.29).g,l=texture2D(uNoise,w*.017).r; float n=(1.-smoothstep(.02,.42,a))*.44+(1.-smoothstep(.02,.40,b))*.34+(g-.5)*.8+(l-.5)*.5+.12; return smoothstep(1.02-I,1.46-I*1.06,n)*step(.012,I); }\n';
const Water = {
  W: [], big: [], am: 1, sea: .30, seaT: .30, on: 1, tk: 0, hb: null,
  spectrum() {
    const R = RNG(4711), D0 = 2.75, n = this.nw; this.W.length = 0;
    for (let c = 0; c < 2; c++) { const L = c ? SL1 : SL0, hi = c ? 7.4 : 104, lo = c ? .62 : 6.4; for (let i = 0; i < n; i++) { const sw = !c && i < 3, l = sw ? [98, 74, 58][i] : hi * pow(lo / hi, (i - (c ? 0 : 3) + R()) / (n - (c ? 0 : 3))), sp = sw ? .22 : lerp(.75, 1.5, smooth(40, 1.5, l)), a = D0 + (R() + R() - 1) * sp * 1.25, kx = round(L / l * cos(a)) || (R() < .5 ? 1 : 0), kz = round(L / l * sin(a)), kk = hypot(kx, kz) || 1, k = TAU / L * kk; this.W.push({ c, i, kx: TAU / L * (kx || (kz ? 0 : 1)), kz: TAU / L * kz, k, l: TAU / k, w: sqrt(GRAV * k), ph: R() * TAU, sw, a: 0, r: R.r ? R.r(.7, 1.3) : .7 + R() * .6 }); } }
  },
  // deniz durumu 0 çarşaf .. 1 fırtına
  amps() {
    const s = this.sea, lp = lerp(13, 80, s), n = this.nw, o = [n / 4, n / 3.6]; for (const w of this.W) { const q = w.l / lp, st = sqrt(.0088 / o[w.c]) * lerp(.62, 1.26, s) * exp(-.6 * q * q) * w.r; w.a = (st + (w.sw ? lerp(.0085, .019, s) : 0)) / w.k * this.am; }
    this.big = this.W.filter(w => !w.c).sort((a, b) => b.a - a.a).slice(0, 14); this.sa = s;
  },
  init() {
    const q = Q.level, N = this.N = q > 1 ? 256 : 128, n = this.nw = [18, 24, 32, 40][q]; this.spectrum(); this.amps();
    const rt = () => { const r = new THREE.WebGLRenderTarget(N, N, { count: 2, type: THREE.HalfFloatType, depthBuffer: false }); for (const t of r.textures) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; } r.textures[1].anisotropy = q ? 8 : 4; return r; };
    this.rt = [[rt(), rt()], [rt(), rt()]]; this.f = 0; this.uw = [0, 1].map(() => Array.from({ length: n }, () => new THREE.Vector4()));
    this.pu = { uW: { value: this.uw[0] }, uL: { value: SL0 }, uCh: { value: 1 }, uFo: { value: new V2() }, uP: { value: null } };
    this.pass = fsMat(/* glsl */`uniform vec4 uW[${n}]; uniform float uL,uCh; uniform vec2 uFo; uniform sampler2D uP; layout(location=0) out highp vec4 o0; layout(location=1) out highp vec4 o1;
      void main(){ vec2 p=vUv*uL,s=vec2(0.); vec3 d=vec3(0.),j=vec3(0.); for(int i=0;i<${n};i++){ vec4 w=uW[i]; float t=dot(w.xy,p)+w.w,S=sin(t)*w.z,C=cos(t)*w.z,k=inversesqrt(dot(w.xy,w.xy))*uCh; d+=vec3(-w.x*k*S,C,-w.y*k*S); s-=w.xy*S; j-=vec3(w.x*w.x,w.y*w.y,w.x*w.y)*k*C; }
        float J=(1.+j.x)*(1.+j.y)-j.z*j.z,f=smoothstep(uFo.x,uFo.x-.30,J); f=max(f,texture(uP,vUv).a*uFo.y-.004); s/=clamp(J,.45,1.6); o0=vec4(d,f); o1=vec4(s,dot(s,s),J); }`, this.pu, { glslVersion: THREE.GLSL3 });
    // kameranın altından ufka halka halka büyüyen ağ
    const NA = [96, 128, 160, 200][q], b = TAU / NA, a = .25 / b, rr = [0]; for (let r = .25; r < 1150; r = (r + a) * (1 + b) - a) rr.push(r); for (const r of [1500, 2100, 3200, 5200, 8600, 13600]) rr.push(r); const M = rr.length, P = new Float32Array(M * NA * 3), ix = []; this.cell = b; this.ra = a;
    for (let i = 0; i < M; i++) for (let k = 0; k < NA; k++) { const t = (k + (i & 1) * .5) * b, o = (i * NA + k) * 3; P[o] = cos(t) * rr[i]; P[o + 1] = i >= M - 6 ? 1 : 0; P[o + 2] = sin(t) * rr[i]; }
    for (let i = 0; i + 1 < M; i++) for (let k = 0; k < NA; k++) { const k1 = (k + 1) % NA, A = i * NA + k, B = i * NA + k1, C = A + NA, D = B + NA; i & 1 ? ix.push(A, D, C, A, B, D) : ix.push(A, B, C, B, D, C); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setIndex(ix); const v = x => ({ value: x }); this.hb = Array.from({ length: 6 }, () => new THREE.Vector4(0, -1e6, 0, 1)); this.hs = Array.from({ length: 6 }, () => new THREE.Vector4());
    this.u = { uHT: v(City.hTex), uD0: v(null), uD1: v(null), uE0: v(null), uE1: v(null), uSea: v(new THREE.Vector4(.7, .003, .4, 0)), uGS: v(1), uHB: v(this.hb), uHS: v(this.hs) };
    this.mat = new THREE.ShaderMaterial({ uniforms: Object.assign({}, U, this.u), side: THREE.DoubleSide, defines: { SN: N + '.', SQ: q, SKL: (Math.log2(Q.sky / 1024) + 3.5).toFixed(2) },
      vertexShader: GL_COMMON + GL_SEA + /* glsl */`uniform float uGS; varying vec2 vG; void main(){ float r=length(position.xz),sc=position.y>.5?1.:uGS; vec2 w=cameraPosition.xz+position.xz*sc; r*=sc; vec3 D=r<2600.?seaD(w,(r+${a.toFixed(3)}*sc)*${b.toFixed(5)})*smoothstep(2600.,1300.,r):vec3(0.); vG=w; vW=vec3(w.x+D.x,D.y,w.y+D.z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: GL_COMMON + GL_SEA + GL_LACE + /* glsl */`uniform sampler2D uE0,uE1; uniform vec4 uHB[6],uHS[6]; varying vec2 vG;
      void main(){ vec2 w=vG; vec3 V=cameraPosition-vW; float L=length(V); V/=L; vec3 hg=INM(vW.xz)?hgtG(vW.xz):vec3(-16.,0.,0.); float d0=-hg.x,d=vW.y-hg.x; if(d<-.10) discard; float hf=0.;
        for(int i=0;i<6;i++){ vec4 b=uHB[i],s=uHS[i]; vec2 q=vW.xz-b.xy; if(dot(q,q)>s.y*s.y*2.2) continue; q=vec2(q.x*b.w-q.y*b.z,q.x*b.z+q.y*b.w); float t=q.y/s.y,hw=s.x*(t>.1?sqrt(max(0.,1.-pow((t-.1)/.92,2.))):1.),e=max(abs(q.x)-hw,abs(q.y)-s.y); if(e<-s.w) discard; hf=max(hf,smoothstep(.10+s.x*(.16+.5*s.z),0.,e)*(.45+.6*s.z)); }
        float sG=seaG(w),kA=smoothstep(.2,6.,d0)*sG,kB=smoothstep(-.05,1.4,d0),sea=uSea.w,cs=mlCloud(vW); vec3 SC=uSunCol*cs; vec4 a=texture2D(uE0,w/${SL0}.); if(L>140.){ vec4 a2=texture2D(uE0,vec2(w.x*.7986-w.y*.6018,w.x*.6018+w.y*.7986)/${(SL0*1.0).toFixed(1)}*.613+.37); a2.xy=vec2(a2.x*.7986+a2.y*.6018,-a2.x*.6018+a2.y*.7986); a=mix(a,a2,smoothstep(.36,.62,texture2D(uNoise,w*.00047).r)*smoothstep(140.,620.,L)); } vec4 b=L<700.?texture2D(uE1,w/${SL1}):vec4(0.,0.,.012*(.4+sea),1.); float gu=texture2D(uNoise,w*.0011+uTime*.0005).r; kA*=mix(1.,.72,smoothstep(300.,2600.,L)); kB*=.62+.76*smoothstep(.34,.66,gu);
        vec2 s=a.xy*kA+b.xy*kB; float var=max(a.z-dot(a.xy,a.xy),0.)*kA*kA+max(b.z-dot(b.xy,b.xy),0.)*kB*kB,fo=0.,cr=0.; float gm=length(hg.yz),k=shK(d0,gm),n=0.; vec4 sh=vec4(0.); if(k>.004){ n=shN(w); sh=shW(d0,n); s-=hg.yz*(shW(d0+.05,n).x-shW(d0-.05,n).x)*10.*k; }
        float cap=uSea.y*(.45+1.1*smoothstep(.32,.68,gu)),f2=clamp(1.25-L*.022,0.,1.); if(f2>0.) s+=((vec2(texture2D(uNoise,w*.33-uTime*vec2(.05,.03),1.2).g,texture2D(uNoise,w*.33+.6-uTime*vec2(.05,.03),1.2).g)-.5)*2.3+(vec2(texture2D(uNoise,w*1.07+uTime*vec2(.09,-.07),2.).g,texture2D(uNoise,w*1.07+.3+uTime*vec2(.09,-.07),2.).g)-.5)*1.3)*f2*sqrt(cap); var+=cap*(1.-.86*f2*f2);
        if(uRain>.02&&L<46.) s+=mlRip(vW.xz)*.55*smoothstep(46.,14.,L); var+=uRain*.012;
        vec3 N=normalize(vec3(-s.x,1.,-s.y)); float nd=dot(N,V); if(nd<.03){ N=normalize(N+V*(.03-nd)); nd=.03; } float sg=sqrt(var+cap*.42*f2*f2); float F=.02+.98*pow(1.-nd,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5)); vec3 R=reflect(-V,normalize(N+vec3(V.x,0.,V.z)*min(var*5.,.35))); R.y=abs(R.y)+.012; R=normalize(R); vec3 sk=skyL(R,SKL+min(2.8,sg*13.)+.6*smoothstep(80.,1200.,L));
        vec3 Li=SC*max(uSunDir.y,0.)*.32+uAmb; float th=max(d,0.),vy=sqrt(1.-(1.-V.y*V.y)*.565),pl=th*(1./vy+.55); float wn=texture2D(uNoise,w*.0021).r,wm=texture2D(uNoise,w*.0009+.4).r; float dc=d0; if(d0>4.&&INM(w)){ vec2 wp=(vec2(wn,wm)-.5)*260.; dc=mix(d0,-(hgt(w+wp)+hgt(w+wp*.45+vec2(42.,26.))+hgt(w+wp*.7-vec2(30.,38.)))/3.,smoothstep(4.,8.5,d0)); dc=max(dc,2.5); } pl*=mix(1.,max(dc,.1)/max(d0,.1),smoothstep(3.,7.,d0)); vec3 T=exp(-pl*vec3(.47,.128,.088));
        vec2 B=vW.xz-V.xz/vy*.75*th+s*th*.55; vec3 bt=vec3(.56,.50,.37)*(.80+.4*texture2D(uNoise,B*.4).g); bt=mix(bt,vec3(.13,.15,.09),smoothstep(.50,.68,texture2D(uNoise,B*.0061).r*.75+texture2D(uNoise,B*.05).r*.25)*smoothstep(1.8,4.5,d0)*.75); bt=mix(bt,vec3(.17,.16,.14),smoothstep(.16,.34,gm)*smoothstep(7.,3.,d0));
        #if SQ>0
        if(th<9.&&L<260.){ float ca=min(texture2D(uNoise,B*.128+uTime*vec2(.013,.008)).b,texture2D(uNoise,B*.171-uTime*vec2(.011,.014)+.4).b); bt*=1.+(smoothstep(.17,.0,ca)*(.3+2.3*wn*texture2D(uNoise,B*.031+uTime*.004).g)-.17)*smoothstep(.05,.9,th)*exp(-th*.30)*smoothstep(260.,60.,L)*sat01(SC.r*.09); }
        #endif
        vec3 body=mix(vec3(.009,.112,.138),vec3(.0045,.042,.074),smoothstep(1.5,13.,dc))*Li*(1.-.35*uSea.w); float bk=pow(max(dot(-V,normalize(vec3(uSunDir.x,.12,uSunDir.z))),0.),3.); body+=vec3(.010,.165,.130)*SC*.32*(bk*(.05+.42*smoothstep(-.1,1.5,vW.y))+.13*smoothstep(-.1,1.5,vW.y))*(.35+.65*nd); body*=mix(.66,1.06,smoothstep(-1.3,1.,vW.y)); vec3 c=mix(body,bt*Li,T);
        vec3 H=normalize(V+uSunDir); vec2 dl=H.xz/max(H.y,.05)+s; float v2=var+.0007+.0009*smoothstep(10.,300.,L),Fh=.02+.98*pow(1.-max(dot(V,H),0.),5.); float sp=exp(-dot(dl,dl)/(2.*v2))/(6.2832*v2)*Fh/(4.*max(nd,.06)*pow(max(H.y,.2),4.)); if(f2>0.){ float gz=texture2D(uNoise,w*2.7+uTime*vec2(.10,.07),1.).g*texture2D(uNoise,w*3.7-uTime*vec2(.08,.11),1.).g; sp*=mix(1.,smoothstep(.20,.42,gz)*3.4,f2*.85); } c=mix(c,sk,F)+SC*min(sp,26.);
        // köpük: kırılan tepe, kuyruğu, kıyı danteli, fırtına başlıkları, tekne çevresi
        float I=hf; float wc=texture2D(uD0,w/${SL0}.).a*kA; I=max(I,min(wc*uSea.z*1.25*sG,.80)); I=max(I,min(smoothstep(1.25,.55,1.-(1.-a.w)*sG)*uSea.z*.5*kA,.72));
        if(k>.004){ float br=smoothstep(2.7,1.2,d0)*k; I=max(I,smoothstep(.40,.92,sh.y)*br*1.25*(.72+.5*h11(sh.w*.71))); I=max(I,sh.z*smoothstep(2.3,.4,d0)*.78*k); I=max(I,smoothstep(.95,.05,d0)*.50*k); I=max(I,smoothstep(.15,.02,d)*.95*min(k*1.6,1.)); }
        I=max(I,smoothstep(.55,.0,d)*smoothstep(.12,.4,gm)*(.35+.4*sea)); fo=lace(w+s*.4,clamp(I,0.,1.3)); fo=mix(fo,clamp(I*.55,0.,1.),smoothstep(90.,420.,L)); fo*=smoothstep(-.02,.05,d); vec3 fc=(SC*.32*(.25+.75*max(dot(N,uSunDir),0.))+uAmb*.92)*vec3(.86,.90,.91); c=mix(c,fc,fo*.94);
        c+=vec3(.05,.07,.08)*mlLamp(vec3(0.,1.,0.))*(1.-F); float ed=smoothstep(-.10,.045,d); gl_FragColor=vec4(mlFog(c),1.-F*(1.-fo)*.97*ed); }` });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 500; scene.add(this.mesh);
    // açık teknelerin ağzını kapatan görünmez derinlik kapağı: içeride su görünmez, dışarıda su gövdeye kadar gelir
    this.lid = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }), 6); this.lid.frustumCulled = false; this.lid.renderOrder = 499; this.lid.count = 0; scene.add(this.lid); Foam.init(); this.render(0, 1);
  },
  // işlemci tarafı yükseklik: tekneler ve yüzenler aynı dalgaya biner
  h(x, z, t) {
    let at = smooth(.2, 6, -World.hAt(World.H, x, z)); if (at <= 0) return 0; at *= seaG(x, z, this.sea); const ch = this.ch || 1; let dx = 0, dz = 0, y = 0; for (const w of this.big) { const S = sin(w.kx * x + w.kz * z - w.w * t + w.ph) * w.a * ch / w.k; dx += w.kx * S; dz += w.kz * S; } x += dx * at; z += dz * at; for (const w of this.big) y += w.a * cos(w.kx * x + w.kz * z - w.w * t + w.ph); return y * at;
  },
  top(x, z) { return World.hAt(World.H, x, z) < -.3 ? this.h(x, z, U.uTime.value) + .12 + this.sea * .3 : SEA; },
  render(dt, all) {
    const c = camera.position; this.sea += clamp(this.seaT - this.sea, -dt * .02, dt * .03); if (abs(this.sea - (this.sa ?? 9)) > .002) this.amps(); const s = this.sea, t = U.uTime.value; this.ch = lerp(.95, 1.25, s);
    if ((this.tk -= dt) < 0) { this.tk = .6; this.on = c.y > 45 ? 1 : 0; if (!this.on) for (let i = 0; i < 40 && !this.on; i++) { const a = i * 2.4, r = 14 + i * i * .62; if (World.hAt(World.H, c.x + cos(a) * r, c.z + sin(a) * r) < -.2) this.on = 1; } }
    this.u.uSea.value.set(.42 + .78 * s, .0026 + .010 * s, smooth(.10, .78, s) * 1.05, s); this.u.uGS.value = max(1, (c.y - 1) / 13);
    if (this.on || all) { const n = this.nw; for (let i = 0; i < this.W.length; i++) { const w = this.W[i]; this.uw[w.c][i % n].set(w.kx, w.kz, w.a, (w.ph - w.w * t) % TAU); } this.f ^= 1; const o = this.f, ac = renderer.autoClear; renderer.autoClear = false; for (let k = 0; k < 2; k++) { if (k && Q.level === 0 && (this.sk2 = !this.sk2)) { /* düşük ayarda kısa dalga iki karede bir */ } const u = this.pu; u.uW.value = this.uw[k]; u.uL.value = k ? SL1 : SL0; u.uCh.value = k ? .8 : this.ch; u.uFo.value.set(lerp(.36, .72, s), exp(-dt * .55)); u.uP.value = this.rt[k][o ^ 1].textures[0]; fsPass(this.pass, this.rt[k][o]); } renderer.autoClear = ac; renderer.setRenderTarget(null); const A = this.rt[0][o], B = this.rt[1][o]; this.u.uD0.value = A.textures[0]; this.u.uE0.value = A.textures[1]; this.u.uD1.value = B.textures[0]; this.u.uE1.value = B.textures[1]; }
    // en yakın altı tekne: gövde içi su çizilmez, çevresi köpürür
    let L = null; for (const v of G.vehicles) if (v.t.boat && !v.gone) { v._wd = dist2(v.p.x, v.p.z, c.x, c.z); if (v._wd < 420) (L = L || []).push(v); } if (L) L.sort((a, b) => a._wd - b._wd); let nl = 0; for (let i = 0; i < 6; i++) { const v = L && L[i]; const up = v ? v.p.y - this.h(v.p.x, v.p.z, t) : 9; if (v && up < 1.1) { const d = v.t.lid; this.hb[i].set(v.p.x, v.p.z, v.f.x, v.f.z); this.hs[i].set(v.t.W * .46, v.t.L * .48, sat(abs(v.spd) / 16), d || up > .42 ? 99 : v.t.W > 4 ? .9 : .14); if (d) { v.pt(0, d[1], (d[2] + d[3]) / 2, _a); _m4.compose(_a, v.q, _b.set(d[0] * 2, 1, d[3] - d[2])); this.lid.setMatrixAt(nl++, _m4); } } else { this.hb[i].set(0, -1e6, 0, 1); this.hs[i].set(1, 1, 0, 99); } } this.lid.count = nl; this.lid.visible = nl > 0; if (nl) this.lid.instanceMatrix.needsUpdate = true; Foam.render(dt);
  },
};
// ---------- Tekne izi: suya yapışan köpük şeridi ----------
const Foam = {
  N: 420, T: new Map(), n: 0,
  init() {
    const g = new THREE.InstancedBufferGeometry(), p = [], ix = [], K = 8; for (let j = 0; j < 2; j++) for (let i = 0; i <= K; i++) p.push(i / K * 2 - 1, j, 0); for (let i = 0; i < K; i++) ix.push(i, i + 1, i + K + 1, i + 1, i + K + 2, i + K + 1); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    this.a = ['iA', 'iB', 'iC'].map(n => { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.N * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; });
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: Object.assign({}, U, Water.u), defines: { SN: Water.N + '.' }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: GL_COMMON + GL_SEA + /* glsl */`attribute vec4 iA,iB,iC; varying vec4 vF; varying vec2 vG; void main(){ float k=position.y; vec2 c=mix(iA.xy,iA.zw,k),r=mix(iB.xy,iB.zw,k); float ag=uTime-mix(iC.x,iC.y,k),st=iC.w,h=iC.z*1.05+ag*(.55+2.1*st)*(1.+iC.z*.12); vec2 w=c+r*position.x*h; float L=length(cameraPosition.xz-w); vec3 D=seaD(w,max(.3,(L+${(.25 / (TAU / 160)).toFixed(2)})*.04)); vF=vec4(position.x,ag,iC.z/h,st); vG=w; vW=vec3(w.x+D.x,D.y+.05+L*.0015,w.y+D.z); gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); }`,
      fragmentShader: GL_COMMON + GL_LACE + /* glsl */`varying vec4 vF; varying vec2 vG; void main(){ float u=abs(vF.x),ag=vF.y,st=vF.w; float cn=smoothstep(vF.z*1.5+.10,vF.z*.5,u)*exp(-ag*.20),ar=smoothstep(.17,.0,abs(u-.83))*exp(-ag*.34)*smoothstep(.15,.9,ag); float I=(cn*1.15+ar*.92)*st*smoothstep(15.,9.,ag)*smoothstep(1.,.93,u); float a=lace(vG,I)*.9; if(a<.01) discard; vec3 c=(uSunCol*max(uSunDir.y,0.)*.30+uAmb*.92)*vec3(.86,.90,.91); gl_FragColor=vec4(mlFog(c)*a,a); }` })); this.m.frustumCulled = false; this.m.renderOrder = 501; scene.add(this.m);
  },
  track(v) {
    const s = abs(v.spd), t = U.uTime.value; let q = this.T.get(v.id); if (s < 1.6 || v.p.y > 3) { if (q) q.cut = 1; return; } if (!q) this.T.set(v.id, q = { P: [], v }); const x = v.p.x - v.f.x * v.t.L * .44, z = v.p.z - v.f.z * v.t.L * .44, st = max(1.1, v.t.L * .10 + s * .06), l = q.P[q.P.length - 1], o = { x, z, t, rx: v.r.x, rz: v.r.z, w: v.t.W * .42, s: sat(.25 + s / 14), c: q.cut || !l ? 1 : 0 };
    if (l && !q.cut && dist2(l.x, l.z, x, z) > 60) o.c = 1; if (!l || q.cut || dist2(l.x, l.z, x, z) > st) { q.P.push(o); q.cut = 0; if (q.P.length > 46) q.P.shift(); q.h = null; } else q.h = o;
  },
  render() {
    const c = camera.position, t = U.uTime.value, [A, B, C] = this.a.map(a => a.array); let n = 0; for (const v of G.vehicles) if (v.t.boat && !v.dead && dist2(v.p.x, v.p.z, c.x, c.z) < 750) this.track(v);
    for (const [id, q] of this.T) { while (q.P.length && t - q.P[0].t > 15) q.P.shift(); if (!q.P.length) { this.T.delete(id); continue; } const P = q.P, m = P.length; for (let i = 0; i < m && n < this.N; i++) { const a = P[i], b = i + 1 < m ? P[i + 1] : q.h; if (!b || b.c) continue; const j = n++ * 4; A[j] = a.x; A[j + 1] = a.z; A[j + 2] = b.x; A[j + 3] = b.z; B[j] = a.rx; B[j + 1] = a.rz; B[j + 2] = b.rx; B[j + 3] = b.rz; C[j] = a.t; C[j + 1] = b.t; C[j + 2] = a.w; C[j + 3] = (a.s + b.s) / 2; } }
    this.m.geometry.instanceCount = n; this.m.visible = n > 0; for (const a of this.a) { a.clearUpdateRanges(); a.addUpdateRange(0, max(4, n * 4)); a.needsUpdate = true; }
  },
};
