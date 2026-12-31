// ---------- Hacim: içinden uçulan bulutlar ve ışığı, gölgeyi alan sis kümeleri ----------
// Küçük çözünürlükte ışın yürütülür, önceki kareyle birleştirilir, derinliğe bakarak ekrana büyütülür.
const Vol = {
  fr: 0, csT: 0, tk: 0, fk: 1,
  // sis kümeleri: x, z, yarıçap x, yarıçap z · gündüz payı · tepe yüksekliği (m)
  B: [
    { x: 2760, z: -3740, rx: 1750, rz: 1080, day: .62, top: 66, n: 'Boğaz' },
    { x: 1215, z: 380, rx: 420, rz: 1750, day: .0, top: 30 },
    { x: -1880, z: -80, rx: 760, rz: 560, day: .0, top: 0 },
  ],
  init() {
    const v = x => ({ value: x }), P = Post; this.fb = this.B.map(b => new THREE.Vector4(b.x, b.z, b.rx, b.rz)); this.fc = this.B.map(() => new THREE.Vector4());
    for (const b of this.B) if (!b.top) { b.base = World.terrain(b.x, b.z); }
    this.u = Object.assign(P.u, Sky.cu, { uSkyC: U.uSkyC, uSkyA: U.uSkyA, uSkyB: U.uSkyB, uSkyMix: U.uSkyMix, uHz: U.uHz, uHp: U.uHp, uFlash: U.uFlash, uWind: U.uWind, uLM: U.uLM, uLMRect: U.uLMRect, uFB: v(this.fb), uFC: v(this.fc), uFA: v(new V3()), uFS: v(new V3()), uFG: v(new THREE.Vector4()), tSh: v(null), uShM: v(new M4()), uShK: v(0), uFr: v(0), tV: v(null), tV1: v(null), tH: v(null), tVC: v(null), uJt: v(new V2()), uVR: v(new THREE.Vector4()), uVK: v(0), uBolt: v(Sky.bolt), uLd: v(U.uSunDir.value), tCS: v(null) });
    const HD = '#include <packing>\n' + P.H + GL_SKYFN + GL_CLOUD;
    this.march = fsMat(HD + /* glsl */`
      uniform sampler2D uSkyC,tSh,uLM; uniform mat4 uShM; uniform vec4 uFB[${this.B.length}],uFC[${this.B.length}],uFG,uWind; uniform vec3 uFA,uFS,uLd,uLMRect,uBolt; uniform float uShK,uFr,uFlash; uniform vec4 uVR; uniform vec2 uJt; layout(location=0) out highp vec4 o0; layout(location=1) out highp vec4 o1; layout(location=2) out highp vec4 o2;
      // sis yoğunluğu (1/m): kümelerin kenarı ve tepesi gürültüyle yırtık, rüzgârla akar · hh: tepenin ne kadar altında
      float fogD(vec3 p,out float hh){ float m=uFG.y,tp=uFG.z,bs=0.; float e=(textureLod(uNoise,(p.xz-uFG.xw*2.)*7.3e-4,0.).r-.5)*1.1; for(int i=0;i<${this.B.length};i++){ vec4 b=uFB[i],c=uFC[i]; if(c.x<.004) continue; float k=c.x*smoothstep(1.02,.52,length((p.xz-b.xy)/b.zw)+e*.55); if(k>m){ m=k; tp=c.y; bs=c.z; } } hh=0.; if(m<.004) return 0.;
        vec3 w=vec3(p.x-uFG.x,p.y,p.z-uFG.w); float n=textureLod(uN3,w*vec3(1.75e-3,4.2e-3,1.75e-3),0.).r*.62+textureLod(uN3,(w+vec3(0.,uFG.x*.12,0.))*vec3(6.1e-3,1.0e-2,6.1e-3),0.).g*.38; n=smoothstep(.40,.80,n+e*.10); float t=tp*(.30+1.16*n),y=p.y-bs; hh=max(t-y,0.); return m*(1.-smoothstep(t*.58,t,y))*(.30+.95*n)*smoothstep(-30.,-4.,y)*.0165; }
      void main(){
        vec2 vq=(floor(vUv*uRes)+.5)/uRes; float z=texture2D(tD,vq).r; vec3 P=wpos(vq,z),d=P-uCam; float Ls=length(d); d/=Ls; if(z>=1.) Ls=1e6; float j=ign(gl_FragCoord.xy+5.588238*mod(uFr,64.)); vec3 Cf=vec3(0.),Cc=vec3(0.); float Tf=1.,Tc=1.,df=0.,wf=0.,dc=2e4;
        // ---- sis: yalnız sis katmanının yükseklik dilimi yürünür
        if(uFG.y>.004||uFC[0].x+uFC[1].x+uFC[2].x>.004){ float A=0.,B=min(Ls,3400.),H=max(uFG.z,max(uFC[0].y+uFC[0].z,max(uFC[1].y+uFC[1].z,uFC[2].y+uFC[2].z)))*1.47; if(uCam.y>H){ if(d.y>=-1e-4) B=0.; else A=(H-uCam.y)/d.y; } else if(d.y>1e-4) B=min(B,(H-uCam.y)/d.y); if(d.y<-1e-4) B=min(B,(-1.-uCam.y)/d.y);
          if(B>A+.5){ float L=B-A,pa=0.,pw=mix(1.75,1.,clamp(A/300.,0.,1.)),mu=dot(d,uLd),ph=pm(mu,.72)*.55+pm(mu,.12)*.45,nl=uNight;
            for(int i=0;i<FN;i++){ float s=pow(float(i+1)/float(FN),pw),ds=(s-pa)*L,t=A+L*mix(pa,s,j); pa=s; vec3 p=uCam+d*t; float hh,k=fogD(p,hh); if(k<1e-5) continue; float sh=1.;
              #if FSH>0
              { vec3 q=(uShM*vec4(p,1.)).xyz; if(uShK>.5&&all(greaterThan(q.xy,vec2(.01)))&&all(lessThan(q.xy,vec2(.99)))&&q.z<1.) sh=step(q.z-.0015,unpackRGBAToDepth(textureLod(tSh,q.xy,0.))); }
              #endif
              float ta=hh*k*.55/max(uLd.y,.16); vec3 S=uFS*(ph*sh*exp(-ta)+.0796*.55*exp(-ta*.22)*(.35+.65*sh))*2.0+uFA*(.55+.45*exp(-hh*.03));
              if(nl>.02){ vec2 q=(p.xz-uLMRect.xy)/uLMRect.z; if(max(abs(q.x),abs(q.y))<.98){ vec4 l=textureLod(uLM,vec2(q.x*.5+.5,q.y*.25+.25),0.); float w=l.r+l.g+l.b; if(w>1e-3){ float h=p.y-l.a/w; S+=l.rgb*.16*smoothstep(11.,1.,h)*smoothstep(-6.,-1.,h); } } }
              float a=1.-exp(-k*ds); Cf+=Tf*a*S; df+=Tf*a*t; wf+=Tf*a; Tf*=1.-a; if(Tf<.02) break; } } }
        // ---- bulut
        #if CN>1
        { vec2 uc=(gl_FragCoord.xy+uJt)/uVR.xy; float zc=texture2D(tD,(floor(uc*uRes)+.5)/uRes).r; P=wpos(uc,zc); d=P-uCam; Ls=length(d); d/=Ls; if(zc>=1.||Ls<70.||uCam.y<CB) Ls=1e6;
          float A=0.,B=0.,pw=1.; if(uCam.y<CB){ if(d.y>.001){ A=shell(uCam.y,d.y,CB).y; B=min(shell(uCam.y,d.y,CT).y,A+14e3); } } else { vec2 lo=shell(uCam.y,d.y,CB),hi=shell(uCam.y,d.y,CT); if(uCam.y<CT){ B=d.y<0.&&lo.x>0.?lo.x:hi.y; pw=1.7; } else if(d.y<0.&&hi.x>0.){ A=hi.x; B=lo.x>0.?lo.x:hi.y; } B=min(B,A+14e3); }
          B=min(B,Ls); if(B>A+1.&&A<9.2e4){ vec4 c=cloudMarch(uCam,d,A,B,j,pw,dc); vec3 sk=textureLod(uSkyC,skyUV(vec3(d.x,max(d.y,.012),d.z)),0.).rgb; c.rgb+=(1.-c.a)*uFlash*vec3(.55,.6,.9)*(.5+3.*exp(-3.2*acos(clamp(dot(d,uBolt),-1.,1.)))); sk=mix(sk,skyL(vec3(d.x,max(d.y,.03),d.z),3.),clamp(uCov*1.5-.45,0.,1.)); float k=exp(-dc/3.8e4),f=smoothstep(9.2e4,6.5e4,A); c.rgb=mix(sk*(1.-c.a),c.rgb,k); if(uHp.y>=.002&&uCam.y<CB) f*=exp(-uHp.y/max(d.y,.012)); Cc=c.rgb*f; Tc=mix(1.,c.a,f); } }
        #endif
        o0=vec4(Cc,Tc); o1=vec4(Cf,Tf); o2=vec4(dc,wf>1e-3?df/wf:min(length(P-uCam),4e3),0.,0.);
      }`, this.u, { glslVersion: THREE.GLSL3, defines: { CN: 24, CS: 12, FN: 14, FSH: 1, LN: 4 } });
    // önceki kareyle birleştir: komşu aralığına kırpılır (iz bırakmaz). Bulut iki kat çözünürlükte birikir: her karede örnek noktası kayar, ayrıntı zamanla dolar
    const RP = 'uniform sampler2D tV,tV1,tH; uniform vec4 uVR; uniform float uVK; uniform vec2 uJt; vec3 rep(vec2 uv,float t){ vec3 d=normalize(wpos(uv,.5)-uCam); vec4 q=uPrev*vec4(uCam+d*max(t,1.),1.); vec2 u=q.xy/q.w*.5+.5; return vec3(u,q.w<.01||u.x<0.||u.x>1.||u.y<0.||u.y>1.?1.:0.); }\n';
    this.tempF = fsMat(P.H + RP + 'void main(){ ivec2 i=ivec2(gl_FragCoord.xy),m=ivec2(uVR.xy)-1; vec4 c=texelFetch(tV,i,0),mn=c,mx=c,a; for(int k=0;k<8;k++){ float t=float(k)*.7853982; a=texelFetch(tV,clamp(i+ivec2(floor(vec2(cos(t),sin(t))*1.3+.5)),ivec2(0),m),0); mn=min(mn,a); mx=max(mx,a); } vec3 u=rep((floor(vUv*uRes)+.5)/uRes,texelFetch(tV1,i,0).g); gl_FragColor=mix(clamp(texture2D(tH,u.xy),mn-.004,mx+.004),c,max(u.z,uVK)); }', this.u);
    this.tempC = fsMat(P.H + RP + 'void main(){ vec2 q=vUv*uVR.xy-.5-uJt,r=floor(q+.5),f=q-r; ivec2 m=ivec2(uVR.xy)-1,i=clamp(ivec2(r),ivec2(0),m); vec4 c=texelFetch(tV,i,0),mn=c,mx=c,a; for(int k=0;k<8;k++){ float t=float(k)*.7853982; a=texelFetch(tV,clamp(i+ivec2(floor(vec2(cos(t),sin(t))*1.3+.5)),ivec2(0),m),0); mn=min(mn,a); mx=max(mx,a); } vec3 u=rep(vUv,texelFetch(tV1,i,0).r); if(u.z>.5||uVK>.9){ gl_FragColor=texture2D(tV,(q+.5)/uVR.xy); return; } vec2 g=f*2.; float w=min(1.,uVK*(.12+1.9*exp(-2.6*dot(g,g)))); vec4 e=(mx-mn)*.12+.006; gl_FragColor=mix(clamp(texture2D(tH,u.xy),mn-e,mx+e),c,w); }', this.u);
    // bulut gölgesi: harita üstünde ışık yönünde geçirgenlik
    this.csh = fsMat('uniform sampler2D uNoise;' + GL_CLOUD + `void main(){ vec2 w=(vUv-.5)*${(HALF * 2.3).toFixed(1)}; float s=0.,y=max(uCL.y,.16); for(int i=0;i<9;i++){ float h=(float(i)+.5)/9.; float H=mix(CB,CT,h); s+=cloudD(vec3(w.x+uCL.x*H/y,H,w.y+uCL.z*H/y),h,0.); } gl_FragColor=vec4(exp(-s*.85),0.,0.,1.); }`, Object.assign({ uNoise: U.uNoise }, Sky.cu), { defines: { CN: 1, CS: 1, LN: 1 } });
    this.rs = new THREE.WebGLRenderTarget(320, 320, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); U.uCSh.value = this.rs.texture;
  },
  resize(w, h) {
    if (this.rv) { this.rv.dispose(); [...this.rh, ...this.rc].forEach(r => r.dispose()); } const [s, c, f] = Q.vol, a = max(2, ceil(w / s)), b = max(2, ceil(h / s)), F = (k = 1, o = {}) => new THREE.WebGLRenderTarget(c || k < 2 ? a * k : 2, c || k < 2 ? b * k : 2, Object.assign({ type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, o)); this.rv = F(1, { count: 3 }); this.rh = [F(), F()]; this.rc = [F(2), F(2)]; this.cut = 1; this.w = a; this.h = b;
    const d = this.march.defines; d.CN = c * 2; d.CS = max(1, c); d.FN = f; d.LN = [2, 3, 4, 5][Q.level]; d.FSH = Q.shadowFar ? 1 : 0; this.march.needsUpdate = true; this.u.uVR.value.set(a, b, 1, 0); U.uVol.value = c ? 1 : 0;
  },
  // sis miktarı: sabah ve akşam kalın, öğlen incelir; Boğaz'da hep vardır
  fog(dt) {
    const h = Sky.hour, W = Weather, rn = U.uRain.value, wd = smooth(13, 7, Wind.s), mor = smooth(3.5, 5.6, h) * smooth(10.6, 7.6, h), eve = smooth(16.6, 19.5, h) * .75, nt = U.uNight.value * .62, tod = max(mor, eve, nt), dry = (1 - rn * .7) * (.35 + .65 * wd) * (1 - (W.pD || 0)), k = dt ? min(1, dt * .25) : 1, s = this.fk;
    this.B.forEach((b, i) => { const t = max(b.day, i ? tod * [1, .55, .6][i] : tod) * dry * s, c = this.fc[i]; c.x += (t - c.x) * k; if (abs(t - c.x) < .002) c.x = t; const top = b.top || 34; c.y = top * (.72 + .28 * tod); c.z = b.top ? 0 : b.base; });
    const g = this.u.uFG.value, hz = sat((W.hz || 0) / .0088); g.x = (g.x + Wind.x * .8 * dt + .55 * dt) % 1e5; g.w = (g.w + Wind.z * .8 * dt + .2 * dt) % 1e5; g.y = hz * .42; g.z = 62;
    const A = U.uAmb.value, S = U.uSunCol.value, n = U.uNight.value; this.u.uFA.value.set(A.x * .62 + .010 * n, A.y * .62 + .009 * n, A.z * .62 + .012 * n); this.u.uFS.value.copy(S);
  },
  render(dt) {
    const u = this.u, R = renderer, ac = R.autoClear; this.fog(dt); if ((this.csT -= dt || .016) <= 0) { this.csT = .22; fsPass(this.csh, this.rs); } U.uCSk.value = .74 * (1 - Sky.storm) * smooth(.015, .12, Sky.elev);
    const s = Sky.sun2; if (Q.shadowFar && s.shadow.map) { u.tSh.value = s.shadow.map.texture; u.uShM.value.copy(s.shadow.matrix); u.uShK.value = 1; } else u.uShK.value = 0;
    this.fr = (this.fr + 1) % 1024; u.uFr.value = this.fr; const cut = this.cut || Post.cut > 1, h = (i, b) => { let f = 1, r = 0; for (; i > 0; i = floor(i / b)) r += (f /= b) * (i % b); return r; }, n = this.fr % 16 + 1; u.uJt.value.set(h(n, 2) - .5, h(n, 3) - .5); this.cut = 0; R.autoClear = false; fsPass(this.march, this.rv); const V = this.rv.textures; this.f ^= 1; const f = this.f; this.age = cut ? 0 : min(99, (this.age || 0) + 1); u.uVK.value = cut ? 1 : max(Q.level > 1 ? .065 : .085, 1 / (this.age + 1)); u.tV1.value = V[2];
    if (Q.vol[1]) { u.tV.value = V[0]; u.tH.value = this.rc[f ^ 1].texture; fsPass(this.tempC, this.rc[f]); } u.tV.value = V[1]; u.tH.value = this.rh[f ^ 1].texture; fsPass(this.tempF, this.rh[f]); u.tV.value = this.rh[f].texture; u.tVC.value = this.rc[f].texture; R.autoClear = ac;
  },
  f: 0,
};
// tam çözünürlükte derinliğe duyarlı büyütme: yakın cisimlerin kenarına sis bulaşmaz
const GL_VUP = 'uniform sampler2D tV,tVC; uniform vec4 uVR; vec4 volUp(vec2 uv,float z){ vec2 s=uVR.xy,p=uv*s-.5,i=floor(p),f=p-i; float l=lin(z),w=0.; vec4 a=vec4(0.); for(int k=0;k<4;k++){ vec2 o=vec2(k&1,k>>1),c=(i+o+.5)/s; float b=mix(1.-f.x,f.x,o.x)*mix(1.-f.y,f.y,o.y),e=lin(texture2D(tD,(floor(c*uRes)+.5)/uRes).r); b=(b+.002)/(.0008*l+.02+abs(e-l)); a+=textureLod(tV,c,0.)*b; w+=b; } return a/w; }\n#define CLB ' + CLB + '.\nvec3 volMix(vec3 k,vec2 uv,float z,float on){ vec4 f=volUp(uv,z); if(on<.5) return k*f.a+f.rgb; vec3 d=wpos(uv,z)-uCam; float L=length(d); d/=L; bool c; if(z>=1.) c=true; else if(uCam.y>CLB) c=L>70.; else c=d.y>.001&&L*d.y>CLB-uCam.y; vec4 v=c?textureLod(tVC,uv,0.):vec4(0.,0.,0.,1.); return uCam.y>CLB?(k*f.a+f.rgb)*v.a+v.rgb:(k*v.a+v.rgb)*f.a+f.rgb; }\n';
