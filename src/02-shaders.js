// ---------- Ortak GLSL ve malzeme fabrikası ----------
const GL_SKYFN = /* glsl */`
uniform sampler2D uSkyA,uSkyB; uniform float uSkyMix; uniform vec4 uHz; uniform vec2 uHp;
vec2 skyUV(vec3 d){ if(abs(d.x)<2e-5) d.x=2e-5; if(abs(d.z)<2e-5) d.z=2e-5; return vec2(atan(d.z,d.x)*.15915494+.5, sqrt(asin(clamp(d.y,.0004,1.))*.63661977)); }
vec3 hzSky(vec3 c,float y){ return uHp.y<.002?c:mix(uHz.rgb,c,exp(-uHp.y/max(y,.012))); } // sis ve kum göğü de örter
vec3 skyL(vec3 d,float l){ vec2 u=skyUV(d); return hzSky(mix(textureLod(uSkyA,u,l).rgb,textureLod(uSkyB,u,l).rgb,uSkyMix),d.y); }
`;
const GL_COMMON = /* glsl */`
uniform float uTime,uNight,uWet,uRain,uFlash,uSnow,uCSk,uPbr; uniform vec4 uWind,uRm,uRise; uniform sampler2D uNoise,uLM,uCSh; uniform vec3 uSunDir,uSunCol,uAmb,uFog,uLMRect,uLMW;
${GL_SKYFN}
varying vec3 vW;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float sat01(float x){ return clamp(x,0.,1.); }
#define ML_COM 1
float mlCloud(vec3 w){ return uCSk<.01?1.:mix(1.,textureLod(uCSh,(w.xz-uSunDir.xz*w.y/max(uSunDir.y,.16))/14131.2+.5,0.).r,uCSk*smoothstep(1700.,1000.,w.y)); }
// yağmur damlası halkaları (eğim)
vec2 mlRip(vec2 w){ vec2 s=vec2(0.); for(int k=0;k<2;k++){ vec2 q=w*(k==0?2.7:4.1)+float(k)*7.3,i=floor(q),f=fract(q)-.5; float h=h21(i),T=uTime*(.95+h*.6)+h*7.,t=fract(T); vec2 r=f-(h22(i+floor(T)*1.7)-.5)*.5; float l=length(r),e=l-t*.42; s+=r/max(l,.02)*sin(e*62.)*smoothstep(.09,0.,abs(e))*(1.-t)*step(h,uRain*1.15); } return s; }
float ivl(float x,float a,float b,float w){ return clamp((x-a)/w+.5,0.,1.)*clamp((b-x)/w+.5,0.,1.); }
vec3 mlFog(vec3 c){
  vec3 d=vW-cameraPosition; float L=length(d); d/=L; float b=1./uFog.y;
  float k=d.y*b*L; float od=uFog.x*exp(-max(cameraPosition.y,0.)*b)*L*(abs(k)>1e-3?(1.-exp(-k))/k:1.);
  float f=(1.-exp(-od))*uFog.z;
  c=mix(c, skyL(normalize(vec3(d.x,max(d.y,0.)*.6+.035,d.z)),4.), f);
  if(uHz.w>1e-5){ float q=d.y*uHp.x*L; c=mix(uHz.rgb,c,exp(-uHz.w*exp(-max(cameraPosition.y,0.)*uHp.x)*L*(abs(q)>1e-3?(1.-exp(-q))/q:1.))); }
  return c;
}
// kar örtüsü: kuzeyde yüksekliğe bağlı kalıcı kar + kar yağışıyla her yere inen ince örtü
float mlSnow(vec3 w,float ny){ if(ny<.28||w.z>-2450.&&uSnow<.004) return 0.; if(w.x>uRm.x&&w.x<uRm.y&&w.z>uRm.z&&w.z<uRm.w) return 0.; float n=texture2D(uNoise,w.xz*.021).r; float l=mix(900.,26.,smoothstep(-2500.,-3080.,w.z)); return max(smoothstep(-18.,30.,w.y-l+(n-.5)*56.),smoothstep(.0,.5,uSnow*1.3-n*.55+.02))*smoothstep(.50,.80,ny+(n-.5)*.42+(texture2D(uNoise,w.xz*.0031).r-.5)*.30); }
float mlUrb(vec2 w){ return max(max(smoothstep(90.,-70.,max(abs(w.x+3.)-908.,abs(w.y-474.)-1486.)),smoothstep(90.,-70.,max(abs(w.x-1805.)-305.,abs(w.y)-1900.))),smoothstep(90.,-70.,max(abs(w.x-4560.)-660.,abs(w.y+3800.)-700.))); }
vec3 mlLamp(vec3 N){
  if(uNight<.01) return vec3(0.); vec3 gl=uNight*vec3(.060,.050,.046)*mlUrb(vW.xz)*(.5+.5*N.y)*exp(-max(vW.y-12.,0.)*.011)*(1.-.6*max(N.y,0.)*smoothstep(8.,20.,vW.y));
  // yakın: ±256 m canlı ışıklar · uzak: ±2,3 km sokak lambaları (haritanın üst yarısı)
  vec2 p=(vW.xz-uLMRect.xy)/uLMRect.z; float e=max(abs(p.x),abs(p.y)); vec4 t=vec4(0.); if(e<1.) t=texture2D(uLM,vec2(p.x*.5+.5,clamp(p.y*.25+.25,.001,.499)))*smoothstep(1.,.85,e);
  if(e>.85){ vec2 q=(vW.xz-uLMW.xy)/uLMW.z; float f=max(abs(q.x),abs(q.y)); if(f<1.) t+=texture2D(uLM,vec2(q.x*.5+.5,clamp(q.y*.25+.75,.501,.999)))*smoothstep(.85,1.,e)*smoothstep(1.,.88,f)*uNight; }
  float s=t.r+t.g+t.b; if(s<.0008) return gl;
  float h=vW.y-t.a/s; return gl+t.rgb*smoothstep(9.5,0.,h)*smoothstep(-5.,-1.,h)*(.4+.6*max(N.y,0.));
}
`;
const GL_SHADOW = /* glsl */`
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
uniform float uShO;
float mlIGN(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float mlTap(sampler2D m,vec2 uv,float z){ return step(z,unpackRGBAToDepth(texture2D(m,uv))); }
float mlPCF(sampler2D m,vec3 c,vec2 tx,float r){
  float a=mlIGN(gl_FragCoord.xy)*6.2832,s=0.;
  for(int i=0;i<ML_TAPS;i++){ float f=(float(i)+.5)/float(ML_TAPS),t=float(i)*2.39996+a; s+=mlTap(m,c.xy+vec2(cos(t),sin(t))*sqrt(f)*r*tx,c.z); }
  return s/float(ML_TAPS);
}
float mlShadow(){
  if(uShO>.999) return 1.;
  vec3 a=vDirectionalShadowCoord[0].xyz; vec2 q=abs(a.xy-.5)*2.; float e=max(q.x,q.y),s=1.;
  if(e<1.&&a.z<1.) s=mlPCF(directionalShadowMap[0],vec3(a.xy,a.z+directionalLightShadows[0].shadowBias),1./directionalLightShadows[0].shadowMapSize,2.2);
  #if NUM_DIR_LIGHT_SHADOWS > 1
  float k=smoothstep(.86,.98,e);
  if(k>0.){ vec3 b=vDirectionalShadowCoord[1].xyz; vec2 w=abs(b.xy-.5)*2.; float g=max(w.x,w.y),f=1.;
    if(g<1.&&b.z<1.) f=mix(mlPCF(directionalShadowMap[1],vec3(b.xy,b.z+directionalLightShadows[1].shadowBias),1./directionalLightShadows[1].shadowMapSize,1.5),1.,smoothstep(.85,1.,g));
    s=mix(s,f,k); }
  #else
  s=mix(s,1.,smoothstep(.8,1.,e));
  #endif
  return mix(s,1.,uShO);
}
#else
float mlShadow(){ return 1.; }
#endif
`;
(function patchChunks() {
  const C = THREE.ShaderChunk;
  C.shadowmap_pars_fragment += '\n#ifndef ML_TAPS\n#define ML_TAPS 9\n#endif\n' + GL_SHADOW;
  const s = C.lights_fragment_begin, i0 = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), i1 = s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  C.lights_fragment_begin = s.slice(0, i0) + /* glsl */`
  float gShadow=1.;
  #if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  DirectionalLight directionalLight = directionalLights[0];
  getDirectionalLightInfo( directionalLight, directLight );
  #ifdef ML_COM
  directLight.color*=mlCloud(vW);
  #endif
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  if(receiveShadow && dot(directLight.direction,geometryNormal)>-.4){ gShadow=mlShadow(); directLight.color*=gShadow; }
  #endif
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  #endif
  ` + s.slice(i1);
})();

let matSeq = 0;
// Gösteri: köşeleri ekran kartında kaldırır. Bina dalgası merkezden yayılır; kapak yüksekliğinin üstü henüz yoktur
const GL_CAP = 'float mlDy=0.; float mlCap(vec2 p,float l){ float q=max(uRise.y-l-sqrt(length(p-uRise.zw))*.062-.22*(sin(p.x*.023+1.)*sin(p.y*.019)+1.),0.); return 3.42+q*sqrt(q)*30.; }\n';
const RISE = {
  own: '', bld: 'if(uRise.x<1.5){ float c=mlCap(bp.xz,0.),y=bp.y>c?-70.:min(vW.y,c); mlDy=vW.y-y; vW.y=y; } else vW.y+=mix(6.,bp.y,uRise.y)-bp.y;',
  def: 'if(uRise.x<1.5){ float c=mlCap(bp.xz,.5);\n#ifdef USE_INSTANCING\nvW=mix(bp,vW,smoothstep(0.,1.,(c-bp.y-.5)/8.));\n#else\nvW.y=min(vW.y,c);\n#endif\n} else vW.y+=mix(6.,bp.y,uRise.y)-bp.y;',
};
// hooks: rise (own|bld), vPars vBegin(vNormal öncesi) vPos fPars fColor fRough fNormal fEmis fLight fOut uniforms
function mlMat(params, h = {}) {
  const M = h.physical ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const m = new M(params), key = 'ml' + (h.key || matSeq++);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, h.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uTime,uNight,uWet; uniform vec4 uWind,uRise;\n' + GL_CAP + (h.vPars || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (h.vNorm || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (h.vPos || ''))
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wp=vec4(transformed,1.);
        #ifdef USE_INSTANCING
        wp=instanceMatrix*wp;
        #endif
        vW=(modelMatrix*wp).xyz;
        if(uRise.x>.5){ vec3 bp=vW;
        #ifdef USE_INSTANCING
        bp=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;
        #endif
        ${RISE[h.rise || 'def']}
        mvPosition=viewMatrix*vec4(vW,1.); gl_Position=projectionMatrix*mvPosition; } }\n` + (h.vEnd || ''));
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GL_COMMON + (h.fPars || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gRefl=0.; float gAO=1.;\n' + (h.fColor || ''))
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + (h.fRough || '') + '\nif(gl_FragCoord.x<uPbr){ roughnessFactor=.95; metalnessFactor=0.; }\n')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (h.fNormal || '') + (h.snow === 0 ? '' : `\n{ float sn=mlSnow(vW,dot(viewMatrix[1].xyz,normal))*(${h.snow || '1.'}); if(sn>.002){ float sL=length(vViewPosition); vec4 s1=texture2D(uNoise,vW.xz*.7),s2=texture2D(uNoise,vW.xz*.11+.3); float sg=h21(floor(vW.xz*90.)+floor(vViewPosition.xy*3.)); vec2 sd=vec2(cos(dot(vW.xz,vec2(1.1,.7))+s2.r*9.),sin(dot(vW.xz,vec2(-.6,1.3))+s2.g*8.))*.10*smoothstep(90.,20.,sL)+(vec2(s1.g,texture2D(uNoise,vW.xz*.7+.37).g)-.5)*.34*smoothstep(26.,5.,sL); normal=normalize(mix(normal,normalize(normal+(viewMatrix*vec4(sd.x,0.,sd.y,0.)).xyz),sn)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.60,.68,.80),vec3(.84,.86,.89),.30+.6*s2.r+.3*s1.g),sn); roughnessFactor=mix(roughnessFactor,mix(.62,.10,step(.993,sg)*smoothstep(30.,8.,sL)),sn); metalnessFactor*=1.-sn; gRefl*=1.-sn; } }`))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (h.fEmis || ''))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse*=gAO; reflectedLight.indirectSpecular*=gAO; reflectedLight.indirectDiffuse+=material.diffuseColor*uSunCol*max(uSunDir.y,0.)*vec3(.040,.035,.028)*gAO;
        totalEmissiveRadiance+=material.diffuseColor*mlLamp(inverseTransformDirection(normal,viewMatrix));\n` + (h.fLight || ''))
      .replace('#include <opaque_fragment>', (h.fOut || '') + '\nif(gl_FragCoord.x<uPbr) gRefl=0.;\n#include <opaque_fragment>\n#ifdef OPAQUE\ngl_FragColor.a=1.-gRefl;\n#endif\n')
      .replace('#include <fog_fragment>', 'gl_FragColor.rgb=mlFog(gl_FragColor.rgb);');
  };
  m.customProgramCacheKey = () => key;
  return m;
}
// Aynı köşe hareketiyle gölge malzemesi
function mlDepth(h = {}, params = {}) {
  const m = new THREE.MeshDepthMaterial(Object.assign({ depthPacking: THREE.RGBADepthPacking }, params));
  const key = 'mld' + matSeq++;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, h.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime,uNight,uWet; uniform vec4 uWind;\nvarying vec3 vW;\n' + (h.vPars || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 objectNormal=normal;\n' + (h.vPos || ''));
  };
  m.customProgramCacheKey = () => key;
  return m;
}
// Tam ekran geçiş yardımcıları
const fsScene = new THREE.Scene(), fsCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fsGeo = new THREE.BufferGeometry();
fsGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
const fsMesh = new THREE.Mesh(fsGeo); fsMesh.frustumCulled = false; fsScene.add(fsMesh);
function fsMat(frag, uniforms, extra = {}) {
  return new THREE.ShaderMaterial(Object.assign({
    vertexShader: 'varying vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false
  }, extra));
}
function fsPass(mat, target) { fsMesh.material = mat; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); }
