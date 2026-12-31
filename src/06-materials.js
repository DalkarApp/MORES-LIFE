// ---------- Dünya malzemeleri ----------
const BUMP = 'void mlBump(inout vec3 n,vec2 g){ n=normalize(n-(viewMatrix*vec4(g.x,0.,g.y,0.)).xyz); }\n';
const RIP = /* glsl */`
vec2 ripple(vec2 p){ vec2 g=vec2(0.); for(int k=0;k<2;k++){ vec2 q=p*(k==0?1.6:2.3)+float(k)*7.3,i=floor(q),f=fract(q)-.5; float h=h21(i),t=fract(uTime*1.1+h); vec2 o=(h22(i)-.5)*.5; float r=length(f-o); float w=sin((r-t*.42)*46.)*smoothstep(.42,0.,abs(r-t*.42)*7.)*(1.-t); g+=w*(f-o)/max(r,.02); } return g; }
`;
const Mats = {
  init() {
    // ===== Cepheler =====
    this.facade = mlMat({ roughness: .85 }, {
      key: 'facade', rise: 'bld', vEnd: 'if(uRise.x>.5&&abs(normal.y)<.8) vFP.y-=mlDy;\n', snow: '(vS.x>17.5?0.:1.)*(vS.x>8.5&&vS.x<9.5||vS.x>11.5&&vS.x<12.5?0.:1.)',
      vPars: 'attribute vec4 aS; attribute vec3 aA,aB; varying vec3 vFP,vT,vDm; flat varying vec4 vS; flat varying vec3 vA,vB;\n',
      vPos: /* glsl */`{ vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); vec3 pm=position*sc; float tp=step(.8,abs(normal.y)); vec3 tl=tp>.5?vec3(1.,0.,0.):normalize(vec3(normal.z,0.,-normal.x));
        float fw=dot(abs(tl),sc),u=dot(pm,tl)+fw*.5; if(uv.y>1.5&&tp<.5){ fw=3.14159*sc.x; u=uv.x*fw; } vFP=vec3(tp>.5?vec2(pm.x+sc.x*.5,pm.z+sc.z*.5):vec2(u,pm.y),0.); vT=mat3(instanceMatrix)*(tl/sc); vDm=vec3(fw,sc.y,tp>.5?(normal.y>0.?1.:2.):(normal.y>.2?3.:0.)); vS=aS; vA=aA; vB=aB; }`,
      fPars: BUMP + /* glsl */`
      varying vec3 vFP,vT,vDm; flat varying vec4 vS; flat varying vec3 vA,vB; float fR,fM,fG; vec3 fE; vec2 fB;
      vec3 room(vec2 f,vec2 cs,vec2 id,vec3 v,float lit,float sd){
        float h=h21(id+sd),D=3.6+3.*h; vec3 d=vec3(v.xy,max(-v.z,.03)); float tx=((d.x>0.?cs.x:0.)-f.x)/(d.x>0.?max(d.x,1e-4):min(d.x,-1e-4)),ty=((d.y>0.?cs.y:0.)-f.y)/(d.y>0.?max(d.y,1e-4):min(d.y,-1e-4)),tz=D/d.z; float t=min(min(tx,ty),tz); vec3 q=vec3(f,0.)+d*t;
        vec3 wc=mix(mix(vec3(.62,.5,.38),vec3(.5,.55,.58),step(.4,h)),mix(vec3(.7,.62,.52),vec3(.55,.32,.28),step(.85,h)),step(.65,h)); vec3 c=wc;
        if(t==tz){ vec2 g=q.xy/cs; float k=h21(id*3.1+sd); c*=mix(1.,.35,ivl(g.x,k*.6,k*.6+.3,.03)*ivl(g.y,0.,.42+.3*k,.03)); c=mix(c,vec3(.25+.6*k,.3,.65-.5*k),ivl(g.x,.55,.85,.02)*ivl(g.y,.5,.78,.02)*step(.45,k)); }
        else if(t==ty){ c=d.y>0.?vec3(.8)+lit*3.*smoothstep(.9,.2,length(q.xz-vec2(cs.x*.5,D*.45))):vec3(.23,.17,.12)*(.8+.4*step(.5,fract(q.x*1.7))); } else c*=.78;
        vec3 L=mix(vec3(1.,.72,.42),mix(vec3(.72,.86,1.),vec3(1.,.55,.75),step(.93,h21(id+9.))),step(.72,h21(id*1.7+sd)));
        return c*(L*lit*(1.35/(1.+.09*dot(q-vec3(cs*.5,D*.4),q-vec3(cs*.5,D*.4))))+uAmb*.10*exp(-q.z*.35));
      }
      float brick(vec2 p,vec2 fw){ vec2 q=p/vec2(.25,.085); q.x+=.5*mod(floor(q.y),2.); vec2 f=abs(fract(q)-.5); float a=max(smoothstep(.44,.5,f.x),smoothstep(.36,.48,f.y)); return mix(a,.25,clamp(max(fw.x/.25,fw.y/.085)*1.6-.4,0.,1.)); }
      `,
      fColor: /* glsl */`{
        int st=int(vS.x+.5); float sd=vS.y; vec2 p=vFP.xy,fw=max(fwidth(p),vec2(1e-4)); float W=vDm.x,H=vDm.y; fR=.86; fM=0.; fE=vec3(0.); fB=vec2(0.); fG=0.;
        vec3 vd=normalize(vW-cameraPosition),tT=normalize(vT),tN=cross(tT,vec3(0.,1.,0.)),vt=vec3(dot(vd,tT),vd.y,dot(vd,tN));
        float n1=texture2D(uNoise,p*.09+sd).r,n2=texture2D(uNoise,p*.83+sd).g,stv=texture2D(uNoise,vec2(p.x*.55+sd,p.y*.025)).r; vec3 c=vA; float nl=clamp(1.-max(fw.x,fw.y)*1.5,0.,1.);
        if(st==18){ vec2 g=vW.xz/1.15,f=abs(fract(g)-.5); float ch=mod(floor(g.x)+floor(g.y),2.),ve=texture2D(uNoise,vW.xz*vec2(.31,.19)+ch*.37).r; c=mix(vA,vB,ch)*(.80+.34*smoothstep(.32,.7,ve)-.22*smoothstep(.035,.0,abs(ve-.52))); c*=1.-.35*smoothstep(.484,.497,max(f.x,f.y)); fR=.16; }
        else if(st==19){ c=vA*(.92+.14*n1); float k=ivl(p.y,.0,1.15,fw.y); c=mix(c,vB*(.85+.25*n1),k); c*=1.-.4*ivl(p.y,1.13,1.19,fw.y); fR=.6; }
        else if(st==9||st==15){ c=vA*.4; fE=vA*(st==9?mix(.55,7.,uNight):4.)*(vS.z>.5?(.75+.25*step(.12,h11(floor(uTime*14.)+sd))):1.); fR=.4; }
        else if(st==16){ float q=texture2D(uNoise,vW.xz*.7+vW.y*.45).g; c=vA*(.35+1.3*q*q*1.6); fB=(vec2(texture2D(uNoise,p*1.7).g,texture2D(uNoise,p*1.7+.37).g)-.5)*2.2; fR=.95; }
        else if(st==12){ c=vA; fR=.08; fM=.35; }
        else if(st==10&&vDm.z<2.5){ if(vDm.z>1.5){ c=vec3(.62,.58,.52)*(.8+.3*n1)*(.86+.14*step(.08,fract(p.y/.16))); fR=.8; } else { c=vB*(.86+.26*n1)*(.93+.07*smoothstep(0.,.12,fract(p.y/.21))); vec2 vq=vec2(p.x-W*.5,p.y-H*.36); float vr=length(vq); c=mix(c,vec3(.80,.78,.74),1.-smoothstep(.30-fw.x,.30+fw.x,vr)); c=mix(c,vec3(.10)+.12*step(.5,fract(vq.y/.09)),1.-smoothstep(.23-fw.x,.23+fw.x,vr)); fR=.86; } }
        else if(st==10){ vec2 q=p/vec2(.32,.42); q.y=vDm.z>2.5||true?p.y/.36:q.y; float l=fract(q.y); c=vA*(.72+.4*n1)*(.75+.35*l)*(.92+.16*step(.5,h21(floor(vec2(p.x/.3+.5*mod(floor(q.y),2.),q.y))))); fB.y=(l-.5)*.5*nl; fR=.8; }
        else if(vDm.z>.5&&vDm.z<1.5&&st!=0&&st!=14){ c=mix(vec3(.30,.30,.31),vec3(.52,.51,.49),step(.5,h11(sd*7.)))*(.72+.55*n1)*(.9+.2*n2); fR=.93; float pu=smoothstep(.56,.62,n1)*uWet; fR=mix(fR,.1,pu); }
        else if(st==6||st==13){ float k=sin(p.x*(st==13?21.:13.)); c=vA*(.82+.3*n1)*(.86+.14*k*nl); fB.x=cos(p.x*(st==13?21.:13.))*.34*nl; fR=.5; fM=.25; float ru=smoothstep(.60,.75,stv)*smoothstep(.0,.3,n1); c=mix(c,vec3(.22,.10,.05),ru*.55); }
        else if(st==11){ c=vA*(.85+.25*n1); float l=fract(p.y/.12); c*=mix(1.,.45,step(.5,l)*ivl(p.x,.2,W-.2,fw.x)*nl); fR=.45; fM=.6; }
        else if(st==14){ float b=floor(p.x/.17),l=fract(p.x/.17); c=vA*(.65+.5*h11(b+sd))*(.8+.4*texture2D(uNoise,vec2(p.x*2.,p.y*.12)).r)*mix(1.,.35,smoothstep(.42,.5,abs(l-.5))*nl); fR=.85; }
        else if(st==0||st==17){ c=vA*(.84+.32*n1)*(.94+.12*n2); if(st==17){ float b=brick(p,fw); c=mix(c*(.75+.5*h21(floor(p/vec2(.25,.085)))),vec3(.42,.40,.37),b*.8); fB.y=0.; } fR=vS.z>0.?vS.z:.86; fM=vS.w; }
        else {
          // pencereli cephe
          float ww=vS.w,fh=vS.z,n=max(1.,floor(W/ww+.5)); vec2 cs=vec2(W/n,fh),q=p/cs,id=floor(q),f=fract(q)*cs; id.x+=floor(dot(tN,vec3(3.,0.,7.)))*31.;
          vec2 a,b; float rec=.2,hasW=1.,fr=.06; vec3 wall=vA; float gl=0.;
          if(st==1){ a=vec2(.035,.03);b=cs-vec2(.035,.03);rec=0.;fr=0.; }
          else if(st==2){ float w=min(1.55,cs.x*.52); a=vec2((cs.x-w)*.5,.85);b=vec2((cs.x+w)*.5,min(2.55,fh-.35)); if(fract(sd*13.7)>.55){ float bb=brick(p,fw); wall=mix(vA*(.72+.55*h21(floor(p/vec2(.25,.085)))),vec3(.45,.43,.4),bb*.7); } }
          else if(st==3){ a=vec2(-1.,.95);b=vec2(99.,min(2.6,fh-.4)); rec=.16; }
          else if(st==4){ float w=cs.x*.56; a=vec2((cs.x-w)*.5,.8);b=vec2((cs.x+w)*.5,2.45); wall=mix(vA,vB,ivl(f.y,2.62,2.84,fw.y)+ivl(f.y,.42,.52,fw.y)); wall=mix(wall,vB,ivl(p.x,W*.5-1.7,W*.5-1.35,fw.x)+ivl(p.x,W*.5+1.35,W*.5+1.7,fw.x)); rec=.25; }
          else if(st==5){ a=vec2(.14,.06);b=vec2(cs.x-.14,fh-.48); rec=.12; wall=mix(vA,vB,step(fh-.42,f.y)); }
          else if(st==7){ a=vec2(.22,.42);b=vec2(cs.x-.22,3.25); rec=.3; wall=mix(vB,vA,ivl(f.y,3.5,4.6,fw.y)); if(h21(id+sd)>.68) a.y=.03; }
          else { float w=1.3; a=vec2((cs.x-w)*.5,.95);b=vec2((cs.x+w)*.5,2.25); hasW=step(.42,h21(id+sd)); rec=.12; fr=.09; wall*=.93+.07*smoothstep(.0,.12,fract(p.y/.21)); }
          if((id.y+1.)*fh>H+.05) hasW=0.;
          float M=ivl(f.x,a.x,b.x,fw.x)*ivl(f.y,a.y,b.y,fw.y)*hasW; vec2 pr=f+vt.xy/max(-vt.z,.12)*rec; float I=M; if(rec>0.) I=M*ivl(pr.x,a.x,b.x,fw.x*1.5)*ivl(pr.y,a.y,b.y,fw.y*1.5);
          vec2 g=rec>0.?pr:f; float G=I*ivl(g.x,a.x+fr,b.x-fr,fw.x)*ivl(g.y,a.y+fr,b.y-fr,fw.y); float mu=0.; if(st==3){ float mm=fract(g.x/1.4)*1.4; mu=1.-ivl(mm,.05,1.35,fw.x); } else if(st==5){ mu=ivl(abs(g.x-cs.x*.5),-.1,.04,fw.x); } else if(st==2||st==8){ mu=ivl(abs(g.x-cs.x*.5),-.1,.025,fw.x)+ivl(abs(g.y-(a.y+b.y)*.5),-.1,.025,fw.y); } G*=1.-clamp(mu,0.,1.);
          float lod=clamp(max(fw.x/cs.x,fw.y/cs.y)*2.4-.5,0.,1.);
          float hl=h21(id*1.31+sd*3.),pl=st==7?.92:st==1||st==3?mix(.12,.36,uNight):mix(.03,.40,uNight),li=(st==7?mix(.5,1.25,uNight):mix(.35,1.,uNight)); if(st!=7) pl=min(pl*mix(1.,mix(.35,1.55,h11(floor(sd*7.)+3.)),uNight)*(st==1||st==3?mix(1.,mix(.35,1.75,h21(vec2(id.y,floor(sd*9.)))),uNight):1.),.96); float lit=step(hl,pl)*li*(.55+.9*h21(id+4.4));
          wall*=(.86+.26*n1)*(.95+.1*n2)*(1.-.28*smoothstep(.52,.8,stv)*smoothstep(0.,2.,H-p.y))*(1.-.32*smoothstep(1.4,0.,p.y)*n2*1.4); wall*=1.-.22*smoothstep(.55,0.,f.y-b.y)*step(b.y,f.y)*0.;
          vec3 rm=room(g,cs,id,vt,lit,sd); float bl=h21(id*2.3+sd); if(st!=7&&st!=1){ float k=b.y-(b.y-a.y)*(bl>.55?(bl-.55)*2.1:0.); if(g.y>k){ rm=vec3(.75,.7,.62)*(.7+.3*step(.5,fract(g.y/.09)))*(lit*.55+uAmb*.10); } float cu=smoothstep(.34,.2,min(g.x-a.x,b.x-g.x))*step(.35,bl); rm=mix(rm,mix(vec3(.8,.76,.7),vB,.35)*(lit*.6+uAmb*.10)*(.75+.25*sin(g.x*60.)),cu*.9); }
          if(st==7){ float sh=ivl(fract(g.x/1.3),.12,.88,.05)*ivl(g.y,.5,2.,.06); rm+=lit*.35*sh*mix(vA,vec3(.9,.75,.6),.5)*(.4+h21(floor(g/vec2(.35,.45))+id)); }
          vec3 av; { float ra=max(fw.x/cs.x,fw.y/cs.y),lv=log2(max(ra*2.6,1.)),l0=floor(lv),lf=smoothstep(.35,.95,lv-l0); vec3 S=vec3(0.); for(int k=0;k<2;k++){ float L=l0+float(k),e=exp2(L); vec2 gi=floor(id/e)+L*17.; float hh=h21(gi*1.31+sd*3.),b=L<.5?step(hh,pl)*(.55+.9*h21(gi+4.4)):max(pl+sqrt(pl*(1.-pl))/e*(hh*2.-1.)*2.1,0.); vec3 T=mix(vec3(1.,.70,.40),mix(vec3(.74,.87,1.),vec3(1.,.86,.66),step(.5,h21(gi+7.7))),step(st==1||st==3?.55:.80,h21(gi*1.7+sd))); S+=T*b*(k==0?1.-lf:lf); } av=S*(st==7?1.:.80)*li*.55+uAmb*.10*vec3(.62,.57,.52)*(st==1?.35:.9); }
          rm=mix(rm,av,lod); float cov=st==1?.94:st==3?.5:st==5?.72:st==7?.68:st==8?.12:.27; G=mix(G,cov*step(p.y,H-.3),lod); M=mix(M,cov*step(p.y,H-.3),lod); I=mix(I,M,lod);
          vec3 rev=wall*.52,frm=st==1?vec3(.16):(st==8||st==5||st==4)?vec3(.82):vec3(.11,.12,.13); c=mix(wall,rev,M*(1.-I)); c=mix(c,frm,I*(1.-G)); c=mix(c,vec3(.012),G);
          if(st==1){ float sp=1.-smoothstep(.82-fw.y,.82+fw.y,f.y); sp*=1.-lod*.7; c=mix(vec3(.10),vA,G); rm*=1.-sp; fM=mix(.4,.86,G); c=mix(c,vA*.45,sp*G*.6); vec2 hh=h22(id+sd)-.5; fB=(hh*.035+(vec2(texture2D(uNoise,p*.05+hh).r,texture2D(uNoise,p*.05+.5).r)-.5)*.05)*(1.-lod); fR=mix(.4,.045,G); float fz=pow(1.-abs(vt.z),3.); fE=rm*G*(.62*(1.-fz)); }
          else { fR=mix(.86,.06,G); fE=rm*G*(1.-.6*pow(1.-abs(vt.z),4.)); fB=(vec2(texture2D(uNoise,p*1.3).g,texture2D(uNoise,p*1.3+.4).g)-.5)*.25*(1.-G)*nl; }
          fG=G;
          if(st==7) fE*=1.15;
        }
        if(vDm.z>.5&&vDm.z<1.5&&st!=9&&st!=15&&st!=12) c*=1.-.55*uNight*smoothstep(6.,13.,vW.y);
        gAO=mix(.55,1.,smoothstep(0.,7.,vFP.y+vDm.z*9.)); if(vDm.z>1.5&&vDm.z<2.5) gAO=.4;
        diffuseColor.rgb=c; }`,
      fRough: 'roughnessFactor=fR; metalnessFactor=fM;',
      fNormal: 'if(fB.x!=0.||fB.y!=0.) normal=normalize(normal-(viewMatrix*vec4(normalize(vT)*fB.x+vec3(0.,fB.y,0.),0.)).xyz);',
      fEmis: 'totalEmissiveRadiance+=fE;',
      fLight: /* glsl */`if(fG>.02){ vec3 R=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix); float az=floor(atan(R.z,R.x)*9.),sk=.06+.26*h11(az+3.)*h11(az*.37+1.); float o=smoothstep(sk-.015,sk+.015,R.y); reflectedLight.indirectSpecular*=mix(.30,1.,o); if(o<1.&&uNight>.1){ vec2 q=vec2(atan(R.z,R.x)*52.,R.y*44.),g=floor(q),gf=abs(fract(q)-.5),gw=fwidth(q); float ld=clamp(1.3-max(gw.x,gw.y)*1.6,0.,1.); reflectedLight.indirectSpecular+=(1.-o)*mix(.05,step(.7,h21(g))*smoothstep(.34,.22,gf.x)*smoothstep(.30,.18,gf.y),ld)*vec3(1.,.7,.4)*uNight*.16*fG*(fM+.08); } }`,
    });
    // ===== Yollar =====
    const roadPars = 'attribute vec4 aR; attribute vec3 aE; varying vec4 vR; varying vec3 vE;\n';
    this.road = mlMat({ roughness: .8, side: THREE.DoubleSide }, {
      key: 'road', snow: 'mix(.42,.80,uSnow)*(1.-.84*rTr)', vPars: roadPars, vPos: 'vR=aR; vE=aE;', fPars: 'varying vec4 vR; varying vec3 vE; float pud,rn,rTr=0.;\n' + BUMP + RIP,
      fColor: /* glsl */`{ float u=vR.x,v=vR.y,hw=vR.z,au=abs(u); int ty=int(vR.w+.5); vec2 w=vW.xz; vec2 fw=max(fwidth(vec2(u,v)),vec2(.001));
        float n1=texture2D(uNoise,w*.011).r,n0=texture2D(uNoise,w*.047+.3).r,n2=texture2D(uNoise,w*.23).g; rn=texture2D(uNoise,w*1.1).g; float cr=texture2D(uNoise,w*.028).b;
        vec3 c=vec3(.060,.061,.065)*(.62+.72*n1)*(.72+.56*rn)*(.85+.3*n2); vec2 pc=floor(w/vec2(6.3,4.7)); float ph=h21(pc); if(ph>.93&&ty<4){ vec2 pf=abs(fract(w/vec2(6.3,4.7))-.5); c*=mix(1.,ph>.965?.80:1.13,smoothstep(.40,.39,max(pf.x,pf.y))); }
        c*=1.-.5*smoothstep(.045,.0,cr)*smoothstep(.45,.6,n0); if(ty==5){ vec2 sp=vec2(u,v)/7.5,si=floor(sp),sj=(.5-abs(fract(sp)-.5))*7.5; float sh=h21(si+3.),ol=texture2D(uNoise,w*.031+.6).r,o2=texture2D(uNoise,w*.13).r; c=vec3(.235,.23,.218)*(.80+.26*sh)*(.70+.42*n1)*(.84+.32*rn); c*=1.-.55*smoothstep(.055+fw.x*.5,.02,min(sj.x,sj.y))*clamp(1.6-fw.x*9.,.25,1.); c*=1.-.42*smoothstep(.60,.74,ol)*(.5+.5*o2); c*=1.-.30*smoothstep(.030,.0,cr)*step(.6,sh); }
        if(ty==9){ c=vec3(.082,.087,.092)*(.62+.6*n1)*(.70+.6*rn); vec2 tg=abs(fract(w/3.2)-.5)*3.2; c*=1.-.45*smoothstep(.12,.09,length(tg))*clamp(1.5-fw.x*8.,0.,1.); c=mix(c,vec3(.17,.10,.06)*(.7+.5*n2),.45*smoothstep(.60,.72,n0)); c*=1.-.35*smoothstep(.5,.65,texture2D(uNoise,vec2(u*.08,v*.006)).r); }
        if(ty==7) c=vec3(.2,.145,.09)*(.6+.8*n1)*(.7+.6*rn); if(ty==4) c*=1.34;
        float m=0.,y=0.,mk=0.; float ds=step(fract(v/9.),.36);
        if(ty==0){ y=ivl(au,.07,.19,fw.x); m=ivl(au,3.72,3.82,fw.x)*.75; rTr=ivl(abs(au-1.95),.55,1.05,.3); c*=1.-.16*rTr; c=mix(c,vec3(.27,.26,.25)*(.8+.4*rn),ivl(au,hw-.4,hw+1.,fw.x)); mk=1.; if(au>4.&&au<hw-.4) m+=ivl(fract(v/6.)*6.,.0,.09,fw.y)*.6; }
        else if(ty==1||ty==3){ float L=ty==1?4.6:4.1; if(ty==3){} m=ivl(au,L-.06,L+.06,fw.x)*ds; y=ivl(au,1.22,1.36,fw.x); m+=ivl(au,ty==1?7.8:7.95,ty==1?7.9:8.1,fw.x)*.8; rTr=ivl(abs(au-2.95),.55,1.05,.3)+ivl(abs(au-6.25),.55,1.05,.3); c*=1.-.15*rTr; if(ty==1){ c=mix(c,vec3(.27,.26,.25)*(.8+.4*rn),ivl(au,hw-.4,hw+1.,fw.x)); mk=1.; } else if(au>8.3) c=vec3(.36,.35,.34)*(.75+.4*n1); }
        else if(ty==2){ m=ivl(au,4.04,4.16,fw.x)*ds+ivl(au,7.7,7.85,fw.x); y=ivl(au,.42,.56,fw.x); rTr=ivl(abs(au-2.3),.55,1.05,.3)+ivl(abs(au-5.9),.55,1.05,.3); c*=1.-.14*rTr; if(au>hw) c=vec3(.17,.14,.10)*(.6+.8*n2); }
        else if(ty==8){ y=ivl(au,.06,.18,fw.x)*max(ds,step(.5,vE.z)); m=ivl(au,4.05,4.18,fw.x); rTr=ivl(abs(au-2.2),.5,1.,.3); c*=1.-.15*rTr; if(au>hw) c=vec3(.17,.14,.10)*(.6+.8*n2); }
        else if(ty==6){ m=ivl(au,-.1,.45,fw.x)*step(fract(v/50.),.6)+ivl(au,21.,21.9,fw.x)+ivl(mod(au,2.6),.6,1.9,fw.x)*step(au,20.)*(ivl(v,12.,42.,fw.y)+ivl(v,vE.x-42.,vE.x-12.,fw.y)); c*=1.-.35*smoothstep(9.,2.,au)*smoothstep(.3,.6,n0); }
        if(mk>.5){ float e0=v,e1=vE.x-v; int fl=int(vE.y+.5); bool A=(fl&1)==1,B=(fl&2)==2; float z=A&&e0<8.?e0:B&&e1<8.?e1:99.; if(z<8.){ float s=(A&&e0<8.)?-u:u; m*=step(6.2,z); y*=step(6.2,z); m=max(m,ivl(z,1.,4.,fw.y)*ivl(fract(u/1.05),.1,.6,fw.x/1.05)*step(au,hw-.7)); m=max(m,ivl(z,5.2,5.75,fw.y)*step(.3,s)*step(au,ty==0?3.7:7.8)*step(ty==1?1.4:0.,au)); } }
        float wr=smoothstep(.30,.56,n2*.6+rn*.5+.02)*.86; c=mix(c,vec3(.58,.58,.56),clamp(m,0.,1.)*wr); c=mix(c,vec3(.56,.36,.05),clamp(y,0.,1.)*wr);
        pud=smoothstep(.515,.60,n0*.55+n1*.5)*smoothstep(.15,.7,uWet); if(ty!=6&&ty!=2) pud=max(pud,smoothstep(hw-1.5,hw-.3,au)*uWet*.8*step(au,hw)*smoothstep(.35,.6,n0));
        c*=1.-.45*uWet; c=mix(c,c*.6,pud); diffuseColor.rgb=c; }`,
      fRough: 'roughnessFactor=mix(mix(.86-.2*rn,.34,uWet),.03,pud); gRefl=uWet*mix(.42,.95,pud);',
      fNormal: 'float bs=.55*(1.-pud)*(1.-.4*uWet)*clamp(1.5-length(vViewPosition)*.03,0.,1.); vec2 bg=(vec2(texture2D(uNoise,vW.xz*1.9).g,texture2D(uNoise,vW.xz*1.9+.31).g)-.5)*bs; if(uRain>.05&&length(vViewPosition)<45.) bg+=ripple(vW.xz)*.10*uRain*(.3+pud); mlBump(normal,bg);',
    });
    // ===== Bloklar (kaldırım + iç zemin) =====
    this.block = mlMat({ roughness: .85 }, {
      key: 'block', uniforms: { uGd: Relief.u.uGd }, vPars: 'attribute vec4 aQ; attribute vec3 aK; varying float vTop; flat varying vec4 vQ; flat varying vec3 vK;\n', vPos: 'vQ=aQ; vK=aK; vTop=normal.y;',
      fPars: 'varying float vTop; flat varying vec4 vQ; flat varying vec3 vK; float bR,bW,bB,bL=0.; vec2 bT=vec2(0.); uniform sampler2D uGd;\n' + SUN21 + BUMP + RIP,
      fColor: /* glsl */`{ vec2 w=vW.xz,q=abs(w-vQ.xy)-vQ.zw+vK.y; float sd=-(length(max(q,0.))+min(max(q.x,q.y),0.)-vK.y); float n1=texture2D(uNoise,w*.017).r,n2=texture2D(uNoise,w*.27).g,n3=texture2D(uNoise,w*1.3).g; vec3 c; bR=.86; bW=0.; bB=.3; vec2 fw=max(fwidth(w),vec2(.001));
        vec3 conc=vec3(.40,.385,.36)*(.68+.55*n1)*(.86+.28*n3); int k=int(vK.x+.5);
        if(vTop<.5||sd<.32){ c=vec3(.43,.42,.40)*(.7+.5*n2)*(vTop<.5?.75:1.); if(k!=9&&h21(floor(w/18.))>.72) c=mix(c,vec3(.52,.10,.07),.75*smoothstep(.3,.5,n2)); }
        else if(sd<vK.z){ c=conc; vec2 j=abs(fract(w/1.6)-.5)*1.6; float g=max(smoothstep(.785-fw.x,.80,j.x),smoothstep(.785-fw.y,.80,j.y))*clamp(1.4-max(fw.x,fw.y)*7.,0.,1.); c*=1.-.45*g; c*=.92+.16*h21(floor(w/1.6)); c*=1.-.35*smoothstep(.64,.72,texture2D(uNoise,w*.11+.5).r)*step(.58,n3); if(k==9||k==8){ vec2 t=floor(w/.8); float z=mod(floor(w.x/.8+sin(w.y*.42)*2.4),4.); c=mix(c,(z<1.?vec3(.55,.30,.24):z<2.?vec3(.62,.55,.44):vec3(.50,.47,.42))*(.75+.4*n2),.85); } bW=.55; if(k==0||k==5) bL=uNight*exp(-(vK.z-sd)*.40)*(.12+.95*smoothstep(.36,.60,texture2D(uNoise,w*.013+.7).g)); }
        else if(k==1){ float d=texture2D(uNoise,w*.05).r,gl=length(vViewPosition); vec4 g1=texture2D(uGd,w/3.7),g2=texture2D(uGd,w.yx/17.3+.31); float g=mix(g1.b,g2.b,.35+.4*smoothstep(8.,60.,gl)); c=mix(vec3(.072,.125,.030),vec3(.135,.170,.050),n1*.7+d*.3)*(.32+1.36*g)*(.86+.28*d); c=mix(c,vec3(.20,.18,.085),smoothstep(.55,.95,g1.a)*.35*smoothstep(80.,10.,gl)); c=mix(c,vec3(.17,.12,.07)*(.5+g),smoothstep(.64,.74,d)*.5); bR=.95; bB=.4; bT=(g1.rg-.5)*2.2*smoothstep(80.,12.,gl)+(g2.rg-.5)*1.5*smoothstep(260.,60.,gl); }
        else if(k==2){ c=vec3(.062,.062,.066)*(.6+.75*n1)*(.75+.5*n3); vec2 z=w-vQ.xy; float s=mod(z.x,2.7),r=abs(mod(z.y,17.)-8.5); float m=ivl(s,0.,.1,fw.x)*step(3.2,r)*step(sd,900.); c=mix(c,vec3(.55),m*.8*step(1.,sd-vK.z)); bW=.9; }
        else if(k==3){ c=mix(vec3(.21,.16,.105),vec3(.30,.27,.22),n1)*(.6+.75*n3); bR=.95; bB=.7; }
        else if(k==4){ c=vec3(.60,.50,.36)*(.75+.3*n1)*(.88+.22*n3); bR=.95; }
        else if(k==5){ vec2 g=w/2.4; vec2 f=fract(g); float ch=mod(floor(g.x)+floor(g.y),2.); c=mix(vec3(.46,.42,.37),vec3(.36,.30,.26),ch)*(.75+.4*n1)*(.9+.2*n3); c*=1.-.35*max(step(.96,f.x),step(.96,f.y)); bR=.6; bW=.8;
          vec2 fd=w-vec2(${FLAG[0]}.,${FLAG[1]}.); float fr=length(fd); if(fr<30.){ float ae=max(fw.x,fw.y)*.8; vec3 s0=vec3(.47,.43,.375)*(.76+.42*n1)*(.90+.2*n3),s1=vec3(.60,.43,.17)*(.80+.3*n1)*(.9+.2*n3),s2=vec3(.30,.115,.085)*(.8+.4*n1)*(.9+.2*n3); float rj=abs(fract(fr/1.25)-.5)*1.25,aj=abs(fract(atan(fd.x,fd.y)*21./3.14159)-.5)*fr*.1496; vec3 mz=s0; mz=mix(mz,s1,1.-smoothstep(-ae,ae,krStar(fd,26.5,14.5))); mz=mix(mz,s2,smoothstep(ae,-ae,abs(fr-28.1)-.75)); mz*=1.-.30*max(smoothstep(.60-ae,.62,rj),smoothstep(fr*.0748-.02-ae,fr*.0748,aj)*.8)*clamp(1.6-ae*18.,0.,1.); c=mix(c,mz,smoothstep(29.4+ae,29.4-ae,fr)); bR=.5; } }
        else { c=conc*.92; vec2 j=abs(fract(w/4.)-.5)*4.; c*=1.-.35*max(smoothstep(1.96,1.99,j.x),smoothstep(1.96,1.99,j.y)); bW=.7; }
        float pu=smoothstep(.53,.61,texture2D(uNoise,w*.043+.3).r*.6+n1*.45)*smoothstep(.2,.75,uWet)*step(.1,bW)*step(.5,vTop); c*=1.-.38*uWet; bR=mix(mix(bR,.42,uWet*step(.1,bW)),.04,pu); bB*=1.-pu; bW=uWet*bW*mix(.34,.95,pu)*step(.5,vTop); gAO=mix(.62,1.,smoothstep(0.,26.,abs(sd-vK.z*.5)+(k==1?26.:6.)));
        diffuseColor.rgb=c; }`,
      fRough: 'roughnessFactor=bR; gRefl=bW;', fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.40)*bL*.75;', fNormal: 'vec2 bg=(vec2(texture2D(uNoise,vW.xz*1.7).g,texture2D(uNoise,vW.xz*1.7+.31).g)-.5)*bB*clamp(1.4-length(vViewPosition)*.03,0.,1.); if(uRain>.05&&bW>.1&&length(vViewPosition)<40.) bg+=ripple(vW.xz)*.09*uRain; if(vTop>.5) mlBump(normal,bg+bT);',
    });
    // ===== Arazi =====
    const TH = {
      key: 'terrain', rise: 'own', uniforms: Relief.u, vPars: 'attribute vec4 aBio; varying vec4 vBio; varying vec3 vNw; varying vec2 vA; uniform sampler2D uBN; uniform vec4 uPc;\n', vPos: `vBio=aBio; vNw=normal; vA=textureLod(uBN,((position.xz+${HALF}.)/${HC}.+.5)/${HN}.,0.).ba; if(uRise.x>1.5){ transformed.y=mix(6.,transformed.y,uRise.y); vNw.xz*=uRise.y; vA*=uRise.y; } { vec2 q=abs(position.xz-uPc.xy); if(max(q.x,q.y)<uPc.z-1.) transformed.y-=9.; }\n`, fPars: 'varying vec4 vBio; varying vec3 vNw; varying vec2 vA; uniform sampler2D uDN,uDG,uGd; float tR; vec3 tE,tN,tW;\n' + GL_RLF,
      fColor: /* glsl */`{ vec2 w=vW.xz; float L=length(vViewPosition),n0=texture2D(uNoise,w*.0021).r,n1=texture2D(uNoise,w*.019).r,n2=texture2D(uNoise,w*.24).g; tR=.96; tE=vec3(0.); tN=vec3(0.);
        // eğim = kaba arazi + ince engebe; ışık da kaya/çayır ayrımı da bu yüzeyi görür
        vec2 ru=(w+${HALF}.)/${RLN * 3}.+${(.5 / RLN).toFixed(7)}; vec4 dn=texture2D(uDN,ru),dg=texture2D(uDG,ru)-.5; vec3 nb=normalize(vNw); vec2 gs=-nb.xz/max(nb.y,.18)+(dg.xy*vA.x*${RLA.toFixed(3)}+dg.zw*vA.y*${RLB.toFixed(3)})*.41667; vec3 nw=normalize(vec3(-gs.x,1.,-gs.y)); tW=nw; float sl=1.-nw.y,rkA=min(vA.y*2.2,1.);
        vec4 gd=texture2D(uGd,w/4.3),ge=texture2D(uGd,w.yx/19.7+.31); float g3=mix(gd.b,ge.b,.35+.4*smoothstep(8.,60.,L)),dr=clamp(vBio.w*1.03,0.,1.);
        float mo=clamp(n0*.58+n1*.34+(dn.r-.5)*.5*min(vA.x*2.,1.)+.04,0.,1.); vec3 gr=mix(vec3(.062,.108,.026),vec3(.178,.172,.064),smoothstep(.30,.70,mo)); gr=mix(gr,vec3(.25,.215,.105),smoothstep(.55,.95,gd.a)*.42*smoothstep(90.,10.,L)); gr*=(.30+1.40*g3)*(.78+.44*n2); vec3 fo=mix(vec3(.046,.066,.022),vec3(.098,.078,.040),n1)*(.30+1.40*g3);
        vec2 fc=floor((w+60.*n0)/vec2(170.,120.)); float fh=h21(fc); vec3 fa=fh<.25?vec3(.26,.20,.065):fh<.5?vec3(.11,.17,.035):fh<.75?vec3(.18,.12,.066):vec3(.30,.27,.10); vec2 fd=fh<.5?vec2(1.,.08):vec2(.08,1.); float fr=dot(w,fd)*2.6,ff=clamp(1.6-L*.006,.3,1.); fa*=(.62+.5*(.5+.5*sin(fr))*ff)*(.45+1.1*g3); tN.xz+=fd*cos(fr)*.42*vBio.y*smoothstep(150.,30.,L);
        vec3 c=mix(gr,fo,vBio.z); c=mix(c,fa,vBio.y); c=mix(c,vec3(.19,.135,.08)*(.5+1.*g3),smoothstep(.60,.72,n1)*.5*(1.-vBio.x));
        tN.xz+=(gd.rg-.5)*2.4*(1.-dr*.6)*smoothstep(80.,12.,L)+(ge.rg-.5)*1.7*smoothstep(420.,90.,L)*(1.-dr*.6);
        if(dr>.01){ vec4 rd=texture2D(uRk,w/5.3),re=texture2D(uRk,w.yx/31.+.4); float gn=smoothstep(.34,.66,n0*.55+n1*.35+n2*.2); vec3 st=mix(vec3(.33,.215,.125),vec3(.36,.285,.135),gn)*(.50+.55*rd.a+.45*re.a)*(.52+.55*rd.b+.40*re.b); st=mix(st,vec3(.20,.17,.07)*(.5+1.*g3),smoothstep(.55,.66,texture2D(uNoise,w*.083).r)*.7); c=mix(c,st,dr);
          float rq=dot(w,vec2(3.3,1.9))+n1*17.+n2*2.6,rp=smoothstep(.50,.66,n0)*dr*smoothstep(80.,14.,L); tN.xz+=(rd.rg-.5)*1.5*dr*smoothstep(90.,25.,L)+vec2(.87,.49)*cos(rq)*.26*rp; }
        // ---- kaya: üç yönden kaplama (triplanar), yakın ve orta ölçek
        float rk=smoothstep(.13,.27,sl+(n1-.5)*.12-(g3-.5)*.10); float vo=smoothstep(760.,520.,length(w-vec2(${VOLC[0]}.,${VOLC[1]}.)))*smoothstep(46.,96.,vW.y+(n1-.5)*50.); float cv=.5; if(max(rk,vo)>.003){ vec3 bw=abs(nw); bw*=bw; bw*=bw; bw/=bw.x+bw.y+bw.z; vec3 rN=vec3(0.); vec4 ra=L<260.?rlTri(vW/6.7,bw,mix(3.4,0.,smoothstep(120.,260.,L)),rN):vec4(.5),rb=rlTri(vW/43.+.21,bw,mix(4.2,1.3,smoothstep(160.,1100.,L)),rN); float al=ra.a*.42+rb.a*.58; cv=ra.b*.42+rb.b*.58; float by=vW.y+(n0-.5)*26.+(n1-.5)*5.;
          vec3 ro=mix(vec3(.135,.127,.118),vec3(.43,.395,.35),smoothstep(.26,.76,al*.72+n1*.28))*(.92+.10*sin(by*.62)+.07*sin(by*1.71+1.)); ro=mix(ro,ro*vec3(1.10,.96,.80),smoothstep(.45,.7,n0));
          if(dr>.01){ float hx=w.x+w.y,bd=texture2D(uNoise,vec2(hx*.0011,by*.021)).r,be=texture2D(uNoise,vec2(hx*.0017+.3,by*.083)).g; vec3 rs=mix(vec3(.215,.098,.058),vec3(.46,.285,.175),smoothstep(.36,.64,bd)); rs=mix(rs,vec3(.56,.44,.33),smoothstep(.60,.70,be)*.5)*(.62+.38*smoothstep(.28,.56,be))*(.62+.76*al); ro=mix(ro,rs,dr); }
          ro=mix(ro,vec3(.105,.125,.048)*(.4+1.2*g3),smoothstep(.54,.72,n1+.25*(ra.b-.5))*.55*(1.-dr)*smoothstep(.35,.75,nw.y)); vec3 ba=mix(vec3(.040,.036,.036),vec3(.115,.082,.068),n1)*(.5+1.*al); c=mix(c,ba,vo); ro=mix(ro,ba*1.2,vo); ro*=.30+1.40*cv; float q=max(rk,vo*.8); c=mix(c,ro,rk); tN=mix(tN,rN,q); tR=mix(tR,.86-.12*al,q); gAO=mix(1.,clamp(.22+1.45*cv,0.,1.08),q); }
        gAO*=mix(1.,clamp(.42+1.1*dn.a,0.,1.05),rkA)*mix(1.,clamp(.62+.76*dn.b,0.,1.04),min(vA.x*2.,1.)*(1.-rkA)); c*=mix(1.,.62+.76*dn.a,rkA*.7);
        float sd=length(w-vec2(${SALT[0]}.,${SALT[1]}.)); if(sd<${SALT[2] + 60}.){ vec2 q=w/7.+n1*2.,i=floor(q),f=fract(q); float a=9.,b=9.; for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(float(x),float(y)),r=g+h22(i+g)*.9-f; float d=dot(r,r); if(d<a){ b=a; a=d; } else if(d<b) b=d; } float cr=smoothstep(.0,.07,sqrt(b)-sqrt(a)); vec3 sc=vec3(.74,.72,.68)*(.86+.22*n2)*mix(mix(1.18,1.,smoothstep(40.,160.,L)),1.,cr); float sk=smoothstep(${SALT[2] + 40}.,${SALT[2] - 70}.,sd+(n1-.5)*90.); c=mix(c,sc,sk); tN*=1.-sk*.85; tR=.7; }
        vec4 gs2=texture2D(uNoise,w*1.1); vec3 sa=mix(vec3(.66,.55,.40),vec3(.73,.64,.49),n1)*(.86+.22*gs2.g); float sm=smoothstep(.35,.6,vBio.x+(n1-.5)*.35),wt=smoothstep(1.0,.25,vW.y+sin(uTime*.5+w.y*.02)*.14); sa*=mix(1.,.52,wt); float sr=dot(w,vec2(4.4,1.6))+n1*21.+n2*3.; tN=mix(tN,vec3(cos(sr)*.22,0.,cos(sr)*.08)*(1.-wt)*smoothstep(60.,10.,L)*smoothstep(.35,.62,n0*.5+n1*.5)+vec3(gs2.g-.5,0.,gs2.r-.5)*.5*smoothstep(50.,10.,L)*(1.-wt*.7),sm); c=mix(c,sa,sm); tR=mix(tR,.35,wt*sm); gRefl=wt*sm*.3; c=mix(c,vec3(.12,.11,.09),smoothstep(.0,-1.5,vW.y)); c*=1.-.35*uWet*(1.-sm*.3);
        float vr=length(w-vec2(${VOLC[0]}.,${VOLC[1]}.)); if(vr<86.){ float f=texture2D(uNoise,w*.021+vec2(uTime*.0021,-uTime*.0016)).r+.35*texture2D(uNoise,w*.09-uTime*.003).g; float k=smoothstep(82.,60.,vr); c=mix(c,vec3(.02),k); tE=vec3(3.6,.72,.08)*pow(smoothstep(.52,.80,f),1.4)*k*(1.+.2*sin(uTime*1.3))+vec3(.5,.07,.01)*k*.35; }
        if(uRise.x>1.5&&uRise.z>.002){ vec2 g=w/12.,a=fwidth(g); float s=g.x+g.y,b=a.x+a.y; vec2 f=abs(fract(g)-.5); float q=max(max(smoothstep(.5-a.x*1.5,.5-a.x*.4,f.x),smoothstep(.5-a.y*1.5,.5-a.y*.4,f.y)),.7*smoothstep(.5-b*1.1,.5-b*.3,abs(fract(s)-.5))); q=mix(q,.30,smoothstep(.18,.5,b)); tE+=vec3(.03,.62,.95)*q*uRise.z; c*=1.-.45*min(uRise.z,1.); }
        FAR diffuseColor.rgb=c; }`,
      fRough: 'roughnessFactor=tR;', fEmis: 'totalEmissiveRadiance+=tE;', fNormal: 'normal=normalize((viewMatrix*vec4(normalize(tW-tN),0.)).xyz);',
    };
    this.terrain = mlMat({ roughness: .95, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }, { ...TH, fColor: TH.fColor.replace('FAR', '') }); { // kamera çevresindeki sık ağ: köşeler ekran kartında kabartılır
      const RV = 'vec2 rw=position.xz+uPc.xy; vec4 bn; vec2 rh=rlH(rw,bn);\n', RP = 'vec2 rq=abs(rw-uPf.xy); transformed=vec3(rw.x,mix(rh.y,rh.x,smoothstep(uPf.w,uPf.z,max(rq.x,rq.y))*uPc.w),rw.y);\n';
      this.terrainN = mlMat({ roughness: .95, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }, { ...TH, key: 'terrainN', vPars: 'varying vec4 vBio; varying vec3 vNw; varying vec2 vA; uniform sampler2D uBI;\n' + GL_RLV, vNorm: RV + 'vec2 nq=bn.rg*2.-1.; objectNormal=vec3(nq.x,sqrt(max(1.-dot(nq,nq),.01)),nq.y);\n', vPos: RP + `vNw=objectNormal; vA=bn.ba; if(uRise.x>1.5){ transformed.y=mix(6.,transformed.y,uRise.y); vNw.xz*=uRise.y; vA*=uRise.y; } vBio=textureLod(uBI,((rw+${HALF}.)/${HC}.+.5)/${HN}.,0.);\n`, fColor: TH.fColor.replace('FAR', '') });
      this.terrainND = mlDepth({ uniforms: Relief.u, vPars: GL_RLV, vPos: RV + RP }); this.terrainD = mlDepth({ uniforms: Relief.u, vPars: 'uniform vec4 uPc;\n', vPos: '{ vec2 q=abs(position.xz-uPc.xy); if(max(q.x,q.y)<uPc.z-1.) transformed.y-=9.; }\n' });
    }
    this.uView = { value: 2300 }; // uzak ağ yakındaki ayrıntılı arazinin altına çekilir
    this.terrainFar = mlMat({ roughness: .95, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 6 }, { ...TH, key: 'terrainF', uniforms: { ...Relief.u, uV: this.uView }, vPars: TH.vPars + 'uniform float uV;\n', vPos: TH.vPos.replace(/\{ vec2 q=.*\}/, '') + ' transformed.y-=mix(120.,3.,smoothstep(uV*.62,uV*.98,length(position.xz-cameraPosition.xz)));', fColor: TH.fColor.replace('FAR', 'float ur=smoothstep(.985,1.,vBio.w); c=mix(c,mix(vec3(.17,.165,.16),vec3(.33,.31,.285),step(.42,fract(w.x/125.))*step(.4,fract(w.y/122.)))*(.75+.5*n1),ur);') });
    this.rock = mlMat({ roughness: .9 }, { key: 'rock', uniforms: { uRk: Relief.u.uRk }, fPars: 'vec3 tN;\n' + GL_RLF, fColor: 'vec3 rn=normalize(inverseTransformDirection(normalize(vNormal),viewMatrix)),bw=rn*rn; bw*=bw; bw/=bw.x+bw.y+bw.z; tN=vec3(0.); vec4 ra=rlTri(vW/3.1,bw,3.6,tN),rb=rlTri(vW/11.+.3,bw,2.4,tN); diffuseColor.rgb*=(.55+.9*(ra.a*.5+rb.a*.5))*(.30+1.40*(ra.b*.6+rb.b*.4)); gAO=.35+1.2*ra.b;', fNormal: 'normal=normalize(normal-(viewMatrix*vec4(tN,0.)).xyz);' });
    // uzak ufuk: görüş sınırının ötesindeki binalar tek çizimde
    this.sky = mlMat({ roughness: .6 }, { key: 'skyl', snow: 0, uniforms: { uV: this.uView }, vPars: 'attribute vec4 aC; varying vec4 vC; varying vec3 vP; uniform float uV;\n', vPos: 'vC=aC; vP=vec3(position.xz*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz)),position.y*length(instanceMatrix[1].xyz)); if(length(instanceMatrix[3].xz-cameraPosition.xz)<uV*.97) transformed=vec3(0.,-900.,0.);', fPars: 'varying vec4 vC; varying vec3 vP;\n', fColor: 'diffuseColor.rgb=vC.rgb*(.72+.4*step(.45,fract(vP.z/3.8)))*(.9+.2*h11(floor(vP.z/11.4)+vC.w));', fEmis: 'vec2 sg=floor(vec2(vP.x+vP.y,vP.z)/vec2(5.5,3.8)); totalEmissiveRadiance+=vec3(1.,.72,.44)*step(.70,h21(sg+vC.w*37.))*uNight*.62;' });
    // ===== Genel nesne malzemesi (tepe rengi + aM: pürüz, metal, ışıma) =====
    const propH = { key: 'prop', vPars: 'attribute vec3 aM; varying vec3 vM,vLp;\n', vPos: 'vM=aM; vLp=position;', fPars: 'varying vec3 vM,vLp;\n', fColor: 'diffuseColor.rgb*=.86+.28*texture2D(uNoise,vLp.xz*.7+vLp.y*.6).r;', fRough: 'roughnessFactor=vM.x; metalnessFactor=vM.y;', fEmis: 'totalEmissiveRadiance+=diffuseColor.rgb*(vM.z>0.?vM.z*uNight:-vM.z);' };
    this.prop = mlMat({ vertexColors: true }, propH);
    this.propDS = mlMat({ vertexColors: true, side: THREE.DoubleSide }, Object.assign({}, propH, { key: 'propds' }));
    // tel örgü: yakında baklava deseni, uzakta seyrek nokta dokusu
    this.link = mlMat({ vertexColors: true, side: THREE.DoubleSide }, Object.assign({}, propH, { key: 'link', fColor: /* glsl */`if(vM.y>1.5){ vec2 q=vec2(vLp.x+vLp.y,vLp.x-vLp.y)*8.,f=abs(fract(q)-.5); float a=fwidth(q.x)+fwidth(q.y); float cv=mix(smoothstep(.42-a*.5,.42+a*.5,max(f.x,f.y)),.34,smoothstep(.35,1.1,a)); if(cv<.08+.84*fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))) discard; } ` + propH.fColor, fRough: 'roughnessFactor=vM.x; metalnessFactor=min(vM.y,.6);' }));
    // ===== Tabela =====
    this.signTex = signAtlas();
    this.sign = mlMat({ roughness: .45 }, { key: 'sign', uniforms: { uSg: { value: this.signTex } }, vPars: 'attribute vec4 aU; attribute vec2 aL; varying vec2 vSu; flat varying vec2 vL;\n', vPos: 'vSu=aU.xy+uv*aU.zw; vL=aL;', fPars: 'uniform sampler2D uSg; varying vec2 vSu; flat varying vec2 vL; vec3 sgC;\n', fColor: 'sgC=texture2D(uSg,vSu).rgb; diffuseColor.rgb=sgC*.75;', fEmis: 'float fk=vL.y>.5?(.6+.4*step(.16,h11(floor(uTime*11.)+vL.y*91.))):1.; totalEmissiveRadiance+=sgC*vL.x*mix(.12,1.,uNight)*fk*(.6+.8*max(sgC.r,max(sgC.g,sgC.b)));' });
    // ===== Bitki =====
    this.fol = foliageAtlas(); const wind = /* glsl */`{ vec3 ip=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float ws=length(uWind.xy); vec2 wd=uWind.xy/max(ws,.1); float ph=dot(ip.xz,vec2(.11,.17)),gu=.5+.5*sin(dot(ip.xz,wd)*.045-uWind.w*1.05+sin(ph)*.9),am=ws/(ws+11.),leaf=step(.5,aF.x),fl=aF.z*leaf,y=max(position.y,0.);
      float b=y*y*.0098*aF.y/(1.+y*.035); vec2 sw=wd*b*am*(.30+1.15*gu)+vec2(sin(uWind.w*1.9+ph),cos(uWind.w*1.6+ph*1.3))*b*am*.26; float q=uWind.w*5.2+dot(position,vec3(2.1,1.7,1.3))+ph; sw+=vec2(sin(q),cos(q*1.13))*fl*am*.085+wd*fl*fl*am*am*(.35+.75*gu)*(1.+1.2*step(.95,aF.y)); transformed.y+=(sin(q*1.21)*.11-gu*am*.16*step(.95,aF.y))*fl*am;
      vec3 c0=instanceMatrix[0].xyz,c2=instanceMatrix[2].xyz; transformed.xz+=vec2(dot(sw,c0.xz)/dot(c0,c0),dot(sw,c2.xz)/dot(c2,c2)); vF=aF.x; }`;
    this.tree = mlMat({ map: this.fol, side: THREE.DoubleSide, roughness: .62, vertexColors: true }, {
      key: 'tree', snow: '(vF>.5?1.:.35)', vPars: 'attribute vec3 aF; varying float vF; varying vec2 vBk;\n', vPos: wind + ' vBk=vec2(aF.z,position.y);', fPars: 'varying float vF; varying vec2 vBk;\n' + BUMP,
      fColor: /* glsl */`if(vF>.5){ float ml=max(length(dFdx(vMapUv)),length(dFdy(vMapUv)))*1024.; if(diffuseColor.a*(1.+.20*max(0.,log2(max(ml,1.))))<.5) discard; }
        else { float n1,n2; if(vF>.2){ float k=vBk.y*5.6+.10*sin(vBk.x*12.566),g=abs(fract(k)-.5); n1=texture2D(uNoise,vec2(vBk.x,vBk.y*.31)).g; n2=texture2D(uNoise,vec2(vBk.x*3.,vBk.y*.9)).r; diffuseColor.rgb=vColor.rgb*(.45+.95*n1)*(.78+.5*n2)*mix(1.,smoothstep(.0,.16,.5-g)*.55+.55,clamp(1.6-length(vViewPosition)*.05,0.,1.)); } else { n1=texture2D(uNoise,vec2(vBk.x*2.,vBk.y*.13)).r; n2=texture2D(uNoise,vec2(vBk.x*5.,vBk.y*.42)).g; diffuseColor.rgb=vColor.rgb*(.18+1.45*n1*n1*1.7)*(.55+.85*n2); } }`,
      fNormal: 'if(vF>.5) normal*=faceDirection; else if(length(vViewPosition)<30.){ vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz,tg=normalize(cross(up,normal)+1e-4); if(vF>.2) normal=normalize(normal-up*(fract(vBk.y*5.6+.10*sin(vBk.x*12.566))-.5)*.75); else normal=normalize(normal-tg*(texture2D(uNoise,vec2(vBk.x*2.+.02,vBk.y*.13)).r-texture2D(uNoise,vec2(vBk.x*2.-.02,vBk.y*.13)).r)*3.4); }',
      fLight: 'if(vF>.5){ float bk=pow(max(dot(-geometryViewDir,directLight.direction),0.),3.)*.95+.20; totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.25,1.30,.42)*directLight.color*gShadow*bk*.15; }',
      fRough: 'if(vF<.5) roughnessFactor=.95;',
    });
    this.treeD = mlDepth({ vPars: 'attribute vec3 aF; float vF;\n', vPos: wind }, { map: this.fol, alphaTest: .45, side: THREE.DoubleSide });
  },
};
