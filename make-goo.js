/* 만들기 화면(make.html)의 진짜 같은 슬라임: 색이 밀리며 퍼지고(마블링), 젓는 길을 따라 감기고, 되직해지면 그릇에서 떨어지고, 손으로 늘리고 접어요.
   · M 그림: 색소(색×진하기, 진하기)   · H 그림: 겉 높이, 하얗게 엉긴 정도, 몽글 무늬
   · G 그림: 지금 모양(재료 자리 xy, 높이, 있음) — 그릇 안에서는 평평하거나 동그란 덩어리, 손으로 주무를 때는 그물(37×37)
   · 화면: 비스듬히 내려다본 높이 그림을 빛으로 칠해요. 안 되는 폰이면 null을 돌려줘요. */
window.MakeGoo = function (canvas) {
  'use strict';
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
  if (!gl) return null; const e1 = gl.getExtension('EXT_color_buffer_float'), e2 = gl.getExtension('EXT_color_buffer_half_float'); if (!e1 && !e2) return null;
  const VS = '#version 300 es\nin vec2 a;out vec2 v;void main(){v=a;gl_Position=vec4(a,0.,1.);}', HEAD = '#version 300 es\nprecision highp float;precision highp sampler2D;\n';
  const NOISE = `float hs(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return ns(p)*.55+ns(p*2.1+3.7)*.3+ns(p*4.3+9.1)*.15;}
`;
  function prog(vs, fs, names) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error('goo ' + gl.getShaderInfoLog(o)); gl.attachShader(p, o); }
    (names || ['a']).forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); } return { p, u }; }

  const SIM = prog(VS, HEAD + NOISE + `in vec2 v;layout(location=0) out vec4 o0;layout(location=1) out vec4 o1;uniform sampler2D T0,T1;
uniform vec4 uB[4];uniform float uBs[4];uniform int uNB;uniform float uSpin,uDt,uLevel,uDecay,uDens,uHomo,uDiff,uCloudDecay,uRot,uAll;uniform vec4 uFinal;
uniform vec4 uD[4];uniform vec3 uDc[4];uniform int uND;uniform vec4 uP[3];uniform vec4 uA[4];uniform vec2 uTx;
void main(){vec2 p=v,s=p;int hit=-1;
 for(int i=0;i<uND;i++){vec2 d=s-uD[i].xy;float r2=dot(d,d),q=uD[i].z;if(q<=0.)continue;if(r2<q){hit=i;}else s=uD[i].xy+d*sqrt(max(0.,1.-q/r2));}
 float r=length(s),wall=1.-smoothstep(.84,1.,r)*(1.-uAll),bow=0.;
 for(int i=0;i<uNB;i++){vec2 q=s-uB[i].xy,d=uB[i].zw;float z=uBs[i]*uBs[i],g=exp(-dot(q,q)/(2.*z)),c=d.x*q.y-d.y*q.x;s-=wall*(d*g+c*vec2(-q.y,q.x)/z*g);bow+=dot(q,d)/z*g*uBs[i]*wall;}
 float w=-uSpin*(1.1-.55*r),cs=cos(w),sn=sin(w);s=mat2(cs,sn,-sn,cs)*s;
 vec2 t=s*.5+.5;vec4 m=texture(T0,t),h=texture(T1,t);
 vec2 e=uTx*2.;vec4 ma=(texture(T0,t+vec2(e.x,0))+texture(T0,t-vec2(e.x,0))+texture(T0,t+vec2(0,e.y))+texture(T0,t-vec2(0,e.y)))*.25;
 vec4 ha=(texture(T1,t+vec2(uTx.x,0))+texture(T1,t-vec2(uTx.x,0))+texture(T1,t+vec2(0,uTx.y))+texture(T1,t-vec2(0,uTx.y)))*.25;
 m=mix(m,ma,uDiff);if(hit>=0)m=vec4(uDc[hit],1.);
 if(m.a>.0015)m=mix(m,vec4(m.rgb/m.a,1.),clamp(uDens*uDt,0.,1.));m=mix(m,uFinal,clamp(uHomo*uDt,0.,1.));
 h.r+=(ha.r-h.r)*uLevel;h.r*=exp(-uDecay*uDt);h.r+=clamp(bow,-1.,1.)*1.1;
 for(int i=0;i<3;i++){vec2 q=p-uP[i].xy;float g=exp(-dot(q,q)/max(1e-5,uP[i].z*uP[i].z)),d=uP[i].w*g;if(d>0.)d*=clamp((.05+.35*sqrt(g)-h.r)/.09,0.,1.);h.r+=d;}
 h.r=clamp(h.r,-.12,.42);
 h.g=mix(h.g,ha.g,.06)*exp(-uCloudDecay*uDt);for(int i=0;i<4;i++){vec2 q=p-uA[i].xy;h.g+=uA[i].w*smoothstep(1.,.2,length(q)/max(1e-4,uA[i].z)+(ns(p*17.)-.5)*.9);}h.g=clamp(h.g,0.,1.);
 float cr=cos(-uRot),sr=sin(-uRot);vec2 pr=mat2(cr,sr,-sr,cr)*p;h.b=mix(h.b,smoothstep(.25,.75,ns(pr*5.2+4.)*.72+ns(pr*10.5+9.)*.28),clamp(uDt*1.6,0.,1.));
 o0=m;o1=h;}`);

  // 지금 모양 ① 그릇 속(평평한 물 → 동그란 덩어리)
  const GB = prog(VS, HEAD + NOISE + `in vec2 v;out vec4 o;uniform sampler2D T1;uniform vec2 uDom,uC;uniform float uPeel,uRb,uHd,uLump,uRot,uTh,uEdge;uniform vec2 uSl;uniform vec4 uCu[14];
vec2 curd(vec2 p){float b=0.,w=0.;for(int i=0;i<14;i++){if(uCu[i].w<=0.)continue;vec2 q=(p-uCu[i].xy)/uCu[i].z;float d=dot(q,q);if(d>2.2)continue;d*=1.+(ns(p*15.+float(i)*3.1)-.5)*1.1;float k=max(0.,1.-d);b=max(b,uCu[i].w*uCu[i].z*pow(k,.55)*.62);w=max(w,uCu[i].w*smoothstep(0.,.35,k));}return vec2(b,w);}
float pf(float q,float w){float x=1.-pow(q,w);return x>.16?pow(x,.58):mix(x*2.16,pow(max(x,1e-4),.58),smoothstep(.0,.16,x));}
void main(){vec2 p=v*uDom,d=p-uC;float r=length(d),a=atan(d.y,d.x),R=length(p);vec4 h=texture(T1,p*.5+.5);
 float re=mix(1.02,uRb*(1.+uEdge*(.55*sin(a*3.+uRot)+.5*sin(a*5.-uRot*1.4+1.)+1.4*(ns(vec2(cos(a),sin(a))*2.6+uRot*.35)-.5))),uPeel);
 float q=clamp(r/re,0.,1.06),dome=uHd*pf(q,2.7),liq=.035*smoothstep(.9,1.,R);
 float hh=mix(liq,dome,uPeel)+h.r*mix(1.,.8,uPeel)*mix(1.,smoothstep(1.,.8,q),uPeel)+(h.b-.5)*uLump*mix(1.,smoothstep(1.,.86,q),uPeel)+(dot(p,uSl)+dot(uSl,uSl)*.9*sin(p.x*7.+p.y*3.)*(1.-R))*(1.-uPeel)+curd(p).x*mix(1.,smoothstep(1.,.86,q),uPeel);
 float m=mix(1.-smoothstep(.985,1.,R),1.-smoothstep(re,re*1.035,r),smoothstep(0.,.25,uPeel))*step(R,1.);
 o=vec4(p,max(hh,-.1)*step(.001,m),m*uTh);}`);
  // 지금 모양 ② 손으로 주무르는 그물
  const GM = prog(`#version 300 es
in vec2 a;in vec2 b;in float t;uniform vec2 uDom;out vec2 vr;out float vt;out vec2 vw;void main(){vr=b;vt=t;vw=a;gl_Position=vec4(a/uDom,0.,1.);}`, HEAD + NOISE + `in vec2 vr;in float vt;in vec2 vw;out vec4 o;uniform sampler2D T1;uniform vec2 uC;uniform float uRb,uHd,uLump,uEdge,uRot,uPow,uWv,uWp;uniform vec4 uE[8];
float pf(float q,float w){float x=1.-pow(q,w);return x>.16?pow(x,.58):mix(x*2.16,pow(max(x,1e-4),.58),smoothstep(.0,.16,x));}
void main(){float r=length(vr),a=atan(vr.y,vr.x),re=1.+uEdge*(.55*sin(a*3.+uRot)+.5*sin(a*5.-uRot*1.4+1.)+1.4*(ns(vec2(cos(a),sin(a))*2.6+uRot*.35)-.5));if(r>re*1.035)discard;float q=r/re;
 vec2 m=vr*uRb+uC;vec4 h=texture(T1,m*.5+.5);float tk=clamp(vt,.05,1.9),dm=uHd*pf(q,uPow)*tk,dn=0.;
 for(int i=0;i<8;i++){vec2 d=vw-uE[i].xy;float z=uE[i].z,x=dot(d,d)/(z*z);dn+=uE[i].w*(exp(-x)-.42*exp(-(x-1.9)*(x-1.9)*1.1));}
 float hh=dm*(1.-clamp(dn,-.35,.9))+(h.r*.8+(h.b-.5)*uLump)*smoothstep(1.,.8,q)*min(1.,tk+.1);float th=clamp(1.02-tk,0.,.7);hh+=uHd*.62*th*smoothstep(.36,.74,q)*smoothstep(1.03,.74,q)+uWv*sin(q*10.-uWp)*(1.-q*q*.6)*smoothstep(1.,.85,q);
 o=vec4(m,max(hh,-.1),1.-smoothstep(1.,1.035,q));}`, ['a', 'b', 't']);

  const FIN = prog(VS, HEAD + NOISE + `in vec2 v;out vec4 o;uniform sampler2D T0,T1,G;uniform vec2 uDom,uRes,uCen,uGx;uniform float uR,uK,uHm,uClear,uMetal,uGloss,uLumpy,uTime,uBowl,uBodyH,uPeel,uCrisp,uShine,uSat,uShadow,uRs,uAir,uVn,uHa;uniform vec3 uBase,uHc;uniform vec4 uHid;uniform vec2 uSl;uniform float uBody[12];uniform vec4 uCu[14];
vec2 curd(vec2 p){float b=0.,w=0.;for(int i=0;i<14;i++){if(uCu[i].w<=0.)continue;vec2 q=(p-uCu[i].xy)/uCu[i].z;float d=dot(q,q);if(d>2.2)continue;d*=1.+(ns(p*15.+float(i)*3.1)-.5)*1.1;float k=max(0.,1.-d);b=max(b,uCu[i].w*uCu[i].z*pow(k,.55)*.62);w=max(w,uCu[i].w*smoothstep(0.,.35,k));}return vec2(b,w);}
float hid(vec2 q,float t){float r=length(q),a=atan(q.x,-q.y);if(t<1.5){float x=q.x,y=-q.y+.18;float k=y-.72*sqrt(abs(x));return (x*x*1.1+k*k-.72)*.45;}
 if(t<2.5)return r-(.62+.24*cos(a*5.));if(t<3.5){float e=min(length(q-vec2(.36,-.30)),length(q-vec2(-.36,-.30)))-.15,m=max(abs(length(q-vec2(0.,-.05))-.62)-.09,.18-q.y);return min(e,m);}
 if(t<4.5){float k=abs(fract(a*5./6.2832)-.5)*2.;return r-mix(.40,.92,k*k);}float d=length((q-vec2(0.,.26))*vec2(1.,1.18))-.46;d=min(d,length((q-vec2(.26,-.42))*vec2(1.25,1.))-.21);d=min(d,length((q-vec2(-.26,-.42))*vec2(1.25,1.))-.21);d=min(d,length((q-vec2(.66,-.12))*vec2(1.2,1.))-.19);return min(d,length((q-vec2(-.66,-.12))*vec2(1.2,1.))-.19);}
vec4 gs(vec2 p){return texture(G,p/uDom*.5+.5);}
float gap(vec2 s,float h,float C){vec2 p=vec2(s.x,(s.y+h*C)/uK);if(abs(p.x)>uDom.x||abs(p.y)>uDom.y)return 9.;vec4 g=gs(p);return g.a>.02?h-g.b:9.;}
float box(vec2 p,vec2 c,vec2 s,float r){vec2 d=abs(p-c)-s+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec3 env(vec3 r){vec2 q=r.xy/(max(r.z,-.2)+.55);vec3 c=mix(vec3(.80,.66,.86),vec3(1.,.95,1.),smoothstep(-.1,.95,r.z));c=mix(c,vec3(.52,.36,.62),smoothstep(.15,1.3,q.y)*.75);
 c+=2.1*smoothstep(.10,-.07,box(q,vec2(-.42,-.52),vec2(.30,.17),.09));c+=1.1*smoothstep(.08,-.05,box(q,vec2(.62,-.30),vec2(.07,.27),.06));c+=.35*smoothstep(.3,0.,length(q-vec2(.1,.75)));return c;}
vec3 pig(vec2 p){vec4 m=texture(T0,p*.5+.5);vec3 c=m.a>.004?m.rgb/m.a:uBase;return mix(uBase,c,smoothstep(0.,.55,m.a));}
vec3 deep(vec3 c,float k){float a=dot(c,vec3(.333));vec3 s=clamp(a+(c-a)*(1.+.5*k*uSat),0.,1.);return s*mix(1.,.62,k*uSat);}
void main(){float C=sqrt(1.-uK*uK);vec2 s=(vec2(v.x,-v.y)*.5*uRes+.5*uRes-uCen)/uR;vec2 P;float H=0.;bool hit=false;
 const int N=30;float lo=uBowl>.5&&uPeel<.3?-.11:0.,ph=uHm,p2=uHm,d1=9.,d2=9.;for(int i=0;i<=N;i++){float h=mix(uHm,lo,float(i)/float(N)),d0=gap(s,h,C),a=h,b=ph;bool in1=d0<=0.;if(!in1&&d1<d2&&d1<=d0&&d1<.045){b=p2;for(int j=0;j<6;j++){float m=mix(a,b,.382),w=mix(a,b,.618);if(gap(s,m,C)<gap(s,w,C))b=w;else a=m;}a=(a+b)*.5;b=p2;in1=gap(s,a,C)<=0.;}if(in1){for(int j=0;j<6;j++){float m=(a+b)*.5;if(gap(s,m,C)<=0.)a=m;else b=m;}H=a;P=vec2(s.x,(s.y+a*C)/uK);hit=true;break;}p2=ph;ph=h;d2=d1;d1=d0;}
 vec4 bk=vec4(0.);
 vec4 hg=hit?gs(P):vec4(0.);if(uShadow>0.&&!(hit&&hg.a>.98&&hg.b>.04)){float sh=0.;for(int i=0;i<6;i++){float a=float(i)*1.047;sh+=smoothstep(0.,.05,gs(vec2(s.x-.07,s.y/uK-.10)+vec2(cos(a),sin(a))*.07).b);}bk=vec4(vec3(.42,.12,.34)*.30,.30)*(sh/6.)*uShadow;}
 if(uBowl>.5&&uPeel<1.&&(!hit||s.y>0.)){float sd=s.y,ins=-1.;vec2 ep=vec2(0.);for(int i=0;i<12;i++){float z=float(i)/11.*uBodyH,ro=uBody[i],x=s.x/max(ro,.001);if(abs(x)<1.){float f=sqrt(1.-x*x);if(sd<=z*C+uK*ro*f&&sd>=z*C+uK*ro*f-.5){ins=float(i)/11.;ep=vec2(s.x/ro*.93,f*.93);break;}}}
  float rf=sqrt(max(0.,1.-s.x*s.x));if(ins>=0.&&s.y>uK*rf-.02-max(0.,dot(vec2(s.x,rf),uSl))*C*(1.-uPeel)){vec3 c=pig(ep);float cl=texture(T1,ep*.5+.5).g,d=clamp(s.y/(uBodyH*C+.25),0.,1.);c=mix(c,vec3(1.),cl*.45);c=deep(c,(.45+.75*d)*mix(.45,1.,smoothstep(.03,.22,max(max(c.r,c.g),c.b)-min(min(c.r,c.g),c.b))));float ed=smoothstep(.55,1.,abs(ep.x));c*=1.-.24*ed;c+=(1.-c)*.30*smoothstep(.55,.95,d)*(1.-ed)*uClear;
   if(uMetal>.5)c*=mix(1.02,1.28,smoothstep(.1,.95,.5+.5*sin(s.x*5.+d*2.)));float al=mix(1.,.80,uClear)*(1.-uPeel);bk=vec4(c,1.)*al+bk*(1.-al);}}
 if(!hit){if(uBowl>.5&&uPeel>.02){vec2 p=vec2(s.x,s.y/uK);float r=length(p),f=(1.-smoothstep(.97,1.,r))*(1.-uPeel)*.75*smoothstep(uPeel*.9,1.,ns(p*vec2(9.,7.)+3.)+.25);vec3 c=pig(p*.92);bk=vec4(mix(c,vec3(1.),.3),1.)*f+bk*(1.-f);}o=bk;return;}
 vec4 g=gs(P);float e=uGx.x*1.5,hx=gs(P+vec2(e,0)).b-gs(P-vec2(e,0)).b,hy=gs(P+vec2(0,e)).b-gs(P-vec2(0,e)).b;float s2=e*2.;float E=uGx.x*4.;vec4 e4=vec4(gs(P+vec2(E,0)).b,gs(P-vec2(E,0)).b,gs(P+vec2(0,E)).b,gs(P-vec2(0,E)).b);vec3 n=normalize(vec3(-mix(vec2(hx,hy)/s2,vec2(e4.x-e4.y,e4.z-e4.w)/(E*2.),.72),1.));
 float bx=e4.x+e4.y+e4.z+e4.w,cur=clamp((bx*.25-g.b)*.62*uRs,-1.,1.);
 vec2 gx=(gs(P+vec2(e,0)).xy-gs(P-vec2(e,0)).xy)/s2,gy=(gs(P+vec2(0,e)).xy-gs(P-vec2(0,e)).xy)/s2;float a=dot(gx,gx),b=dot(gx,gy),c2=dot(gy,gy),th=.5*atan(2.*b,a-c2),l1=.5*(a+c2)+.5*sqrt(max(0.,(a-c2)*(a-c2)+4.*b*b)),l2=.5*(a+c2)-.5*sqrt(max(0.,(a-c2)*(a-c2)+4.*b*b));
 vec2 pw=vec2(cos(th),sin(th));if(dot(pw,vec2(.45,.42))<0.)pw=-pw;vec2 pd=normalize(gx*pw.x+gy*pw.y+1e-5);float str=uBowl>.5?0.:clamp((1./sqrt(max(l2,.02))-1.12)*.9*step(.2,l1),0.,1.);
 vec2 su=vec2(dot(g.xy,pd),dot(g.xy,vec2(-pd.y,pd.x)));float sk=0.,sk2=0.;if(str>0.){sk=clamp(max(ns(vec2(su.x*46.,su.y*2.5)),ns(vec2(-su.x*46.,-su.y*2.5)))*1.25-.25,0.,1.);sk2=clamp(max(ns(vec2(su.x*110.,su.y*5.)),ns(vec2(-su.x*110.,-su.y*5.)))*1.25-.25,0.,1.);}
 sk=mix(.42,sk,smoothstep(9.,3.5,l1));sk2=mix(.4,sk2,smoothstep(5.,2.4,l1));
 vec4 h=texture(T1,g.xy*.5+.5);vec3 base=pig(g.xy);if(uBowl>.5)h.g=max(h.g,curd(g.xy).y*.92);
 float rr=length(g.xy)/.86,rim=smoothstep(.60,.93,rr),thin=uBowl>.5?0.:clamp(str*1.5,0.,1.)*(1.-rim);float thk=uBowl>.5&&uPeel<.5?.7:clamp(g.b/.38,0.,1.);
 n=normalize(n+vec3(pw*(sk-.5)*str*.9*(1.-rim*.9),0.)+vec3((ns(g.xy*34.+2.)-.5),(ns(g.xy*34.+31.)-.5),0.)*(.10*uLumpy+.22*uCrisp));
 vec3 V=normalize(vec3(0.,C,uK)),L=normalize(vec3(-.45,-.42,.79)),R=reflect(-V,n);float nv=max(dot(n,V),0.),eg=uBowl>.5?1.:smoothstep(.01,.10,g.b),fr=(.045+.75*pow(1.-nv,4.))*mix(.25,1.,eg),df=dot(n,L)*.5+.5;
 vec3 c=deep(base,mix(.12,.62,thk)*mix(.72,1.,uClear));c=mix(c,mix(base,vec3(1.),.72),clamp(h.g*.85,0.,.88));
 c*=mix(uMetal>.5?vec3(uBowl>.5?.80:.66):.50+.40*base,vec3(1.13),smoothstep(.12,.98,df));c+=base*.30*uClear*smoothstep(.45,1.,dot(n,normalize(vec3(.55,.62,.45))))*(1.-h.g);
 c=mix(c,c*(uMetal>.5?vec3(.72):.56+.42*base),clamp(cur*1.4,0.,1.));c+=(1.-c)*clamp(-cur*.9,0.,.35)*(uBowl>.5?1.:smoothstep(.01,.10,g.b));
 float wl=str*(1.-rim*.8)*(.20+.62*sk*sk+.35*sk2*sk2);c=mix(c,mix(base,vec3(1.),.66),clamp(wl*(1.-uMetal),0.,.8));
 c=mix(c,base*mix(1.,.86,rim),thin*.35);c=mix(c,c*(.72+.28*base),rim*clamp(str*1.3,0.,1.)*.6*(1.-uMetal));
 if(uVn!=0.){vec2 w=g.xy+(vec2(ns(g.xy*2.3+3.),ns(g.xy*2.3+17.))-.5)*.9;if(uVn>0.){float v1=1.-abs(ns(w*vec2(3.2,5.4)+8.)*2.-1.),v2=1.-abs(ns(w*vec2(6.5,8.)+21.)*2.-1.);float vv=max(smoothstep(.86,.985,v1),.6*smoothstep(.88,.99,v2));c=mix(c,vec3(1.),vv*uVn*.78*(1.-uMetal*.5));}
  else{float bl=smoothstep(.50,.66,ns(w*2.4+5.));c=mix(c,c*(.60+.40*base),bl*-uVn*(1.-uMetal));}}
 if(uAir>.02){c=mix(c,mix(base,vec3(1.),.30),uAir*.55);for(int k=0;k<2;k++){vec2 z=g.xy*(k==0?13.:24.)+float(k)*7.3,ci=floor(z),cf=fract(z)-.5;float h1=hs(ci),h2=hs(ci+37.),rd=.10+.26*h1*h1,dd=length(cf-(vec2(h1,h2)-.5)*(.9-2.*rd));if(h2>.35){float bb=smoothstep(rd,rd*.8,dd);c=mix(c,mix(base,vec3(1.),.62),(bb*.45+smoothstep(rd*.35,0.,abs(dd-rd*.85))*.45)*uAir);}}}
 float hv=0.;if(uHid.w>.5&&uHa>.01){hv=uHa*smoothstep(.05,-.05,hid((P-uHid.xy)/uHid.z,uHid.w))*(1.-uMetal*.35);float tw=smoothstep(.62,.80,ns(P*46.+uTime*.8));c=mix(c,mix(uHc,vec3(1.),tw*.75),hv*.80);}
 float ck=uCrisp*smoothstep(.74,.80,ns(g.xy*21.)+.35*ns(g.xy*60.)*1.2-.18);c=mix(c,vec3(1.),ck*.5);
 vec3 ev=env(R);if(uMetal>.5){vec3 em=mix(vec3(dot(ev,vec3(.333))),ev,.25);em=.20+em*.92;em=mix(em,vec3(1.),uBowl*.55*(1.-smoothstep(.6,1.1,em)));c=mix(c*em,em*.9,.08);c+=em*fr*.45;}else{float gls=mix(.35,1.,uGloss);c=c*(1.-fr*.6*gls)+ev*fr*gls;float sb=max(0.,dot(ev,vec3(.333))-1.02)*eg;c+=vec3(1.)*sb*mix(.10,.62,uGloss);}
 vec2 q2=s-vec2(uShine*3.2-1.6,0.);c+=vec3(1.)*.28*exp(-pow((q2.x+q2.y*.6)*5.5,2.))*step(.001,uShine)*step(uShine,.999);
 float al=mix(1.,mix(.60,.90,smoothstep(0.,.55,thk)),uClear);al=mix(al,.96,uAir*.7);al=max(al,max(h.g*.95,fr));al=mix(al,mix(1.,.50,max(uClear,.35)*(1.-uMetal))+.26*sk*sk,thin*.95);al=mix(al,max(al,.90),rim*clamp(str*2.,0.,1.));al=max(al,hv*.86);if(uBowl>.5)al=max(al,.86);al=max(al,smoothstep(1.05,1.6,dot(c,vec3(.6))));
 al*=smoothstep(.02,.5,g.a);if(uBowl<.5||uPeel>.3)al*=smoothstep(0.,.022,g.b);o=vec4(min(c,vec3(1.)),1.)*al+bk*(1.-al);}`);

  // 파츠: 슬라임 겉에 얹혀 같이 움직여요
  const PT = prog(`#version 300 es
in vec2 a;in vec4 b;in vec4 t;uniform sampler2D G,T0;uniform vec2 uDom,uRes,uCen;uniform float uR,uK,uTime,uCols,uSh;out vec2 vu,va,ve;out vec3 vc;out vec4 vq;
void main(){float C=sqrt(1.-uK*uK);vec4 g=texture(G,b.xy/uDom*.5+.5);vec4 m=texture(T0,g.xy*.5+.5);vc=m.a>.01?m.rgb/m.a:vec3(1.);
 vec4 dx=texture(G,(b.xy+vec2(.05,0))/uDom*.5+.5)-texture(G,(b.xy-vec2(.05,0))/uDom*.5+.5),dy=texture(G,(b.xy+vec2(0,.05))/uDom*.5+.5)-texture(G,(b.xy-vec2(0,.05))/uDom*.5+.5);vec2 gd=vec2(dx.b,dy.b)*10.;
 float cs=cos(b.w),sn=sin(b.w);vec2 q=mat2(cs,sn,-sn,cs)*a*b.z*(1.-.24*t.y);float fl=mix(uK,1.,t.z);vec2 s=vec2(q.x*(1.-min(.35,abs(gd.x)*.12)),q.y*fl);
 float h=g.b-t.y*b.z*.5;vec2 px=uCen+uR*(vec2(b.x,b.y*uK-h*C)+s);gl_Position=vec4(px.x/uRes.x*2.-1.,1.-px.y/uRes.y*2.,0.,1.);if(uSh>.5){vec2 sp=uCen+uR*(vec2(b.x,b.y*uK-g.b*C)+vec2(.02,.34*fl)*b.z*step(0.,1.-t.y)+a*b.z*vec2(.92,max(.34,.60*fl))*(1.+.35*max(0.,-t.y)));gl_Position=vec4(sp.x/uRes.x*2.-1.,1.-sp.y/uRes.y*2.,0.,1.);}ve=vec2((gl_Position.x*.5+.5)*uRes.x,(.5-gl_Position.y*.5)*uRes.y);if(g.a<.05)gl_Position=vec4(9.);
 va=a;vu=(vec2(mod(t.x,uCols),floor(t.x/uCols))+a*vec2(.5,.5)*.97+.5)/uCols;vq=vec4(max(t.y,0.),t.w,b.w+gd.x*1.4+gd.y,length(gd));}`, HEAD + `in vec2 vu,va,ve;in vec3 vc;in vec4 vq;out vec4 o;uniform sampler2D A;uniform float uTime,uClear,uTw,uSh;uniform vec4 uRim;void main(){if(uRim.z>0.&&ve.y>uRim.y){vec2 e=(ve-uRim.xy)/uRim.zw;if(dot(e,e)>1.)discard;}if(uSh>.5){float e=1.-smoothstep(.25,1.,length(va));e*=e*(3.-2.*e)*.46*(1.-smoothstep(.15,.85,vq.x))*mix(1.,.7,uClear);o=vec4(vc*vc*.30*e,e);return;}vec4 c=texture(A,vu);if(c.a<.01)discard;vec3 r=c.rgb/c.a;float f=vq.y;if(f>=.5){float fc=floor(atan(va.y-.05,va.x)/.62832+.5);r*=.84+.50*pow(abs(sin(vq.z*2.3+f*9.+fc*2.4)),3.);r+=(1.-r)*pow(abs(sin(vq.z*1.7+f*21.+fc*1.3+uTime*5.*uTw)),8.)*(.16+.44*uTw);}else r+=uTw*pow(abs(sin(vq.z*1.7+f*21.+uTime*5.)),6.)*.8;r=mix(r,r*vc*1.12,min(1.,vq.x)*.6);float a=c.a*mix(1.,.58,min(1.,vq.x))*(1.-smoothstep(1.02,1.5,vq.x));o=vec4(min(r,1.)*a,a);}`, ['a', 'b', 't']);

  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const vq = gl.createVertexArray(); gl.bindVertexArray(vq); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const tex = (w, h) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const fbo = (...ts) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; };
  const N = 320, GN = 512; let A, B, Gt, Gf, Gd;
  function targets() { A = { m: tex(N, N), h: tex(N, N) }; A.f = fbo(A.m, A.h); B = { m: tex(N, N), h: tex(N, N) }; B.f = fbo(B.m, B.h); Gt = tex(GN, GN); Gf = fbo(Gt); return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; }
  if (!targets()) return null;

  // 그물
  const MN = 37, MV = MN * MN, rest = new Float32Array(MV * 2), pos = new Float32Array(MV * 2), vel = new Float32Array(MV * 2), thick = new Float32Array(MV).fill(1), hold = new Float32Array(MV), tmp = new Float32Array(MV * 2), out = new Float32Array(MV * 5), ol = new Float32Array(144), hiB = new Float32Array(28), loB = new Float32Array(28), des = new Float32Array(28), idx = [];
  for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) { const k = j * MN + i; rest[2 * k] = pos[2 * k] = (i / (MN - 1) * 2 - 1) * 1.12; rest[2 * k + 1] = pos[2 * k + 1] = (j / (MN - 1) * 2 - 1) * 1.12; if (i < MN - 1 && j < MN - 1) idx.push(k, k + 1, k + MN, k + 1, k + MN + 1, k + MN); }
  const mb = gl.createBuffer(), ib = gl.createBuffer(), vm = gl.createVertexArray(); gl.bindVertexArray(vm); gl.bindBuffer(gl.ARRAY_BUFFER, mb); gl.bufferData(gl.ARRAY_BUFFER, out.byteLength, gl.DYNAMIC_DRAW); [[0, 2, 0], [1, 2, 8], [2, 1, 16]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 20, o); }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); gl.bindVertexArray(null);
  const MAXP = 220, pd = new Float32Array(MAXP * 8), pb = gl.createBuffer(), vp = gl.createVertexArray(); gl.bindVertexArray(vp); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, pd.byteLength, gl.DYNAMIC_DRAW); [[1, 0], [2, 16]].forEach(([l, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); }); gl.bindVertexArray(null);
  // 파츠 그림 한 장(64칸)
  const COLS = 8, CELL = 192, ac = document.createElement('canvas'); ac.width = ac.height = CELL; const ag = ac.getContext('2d'), at = gl.createTexture(), slots = new Map(), own = [], seen = []; let aDirty = false, aUsed = 0, tick = 0, shareN = 0;
  gl.bindTexture(gl.TEXTURE_2D, at); [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, COLS * CELL, COLS * CELL, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

  const use = (P, texs) => { gl.useProgram(P.p); texs.forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[n], i); }); return P.u; };
  const api = { gl, N: MN, rest, pos, thick, hold, lost: false };
  /* 재료 그림 한 걸음. q: brushes[{x,y,dx,dy,s}], spin, drops[{x,y,q,c}], pours[{x,y,r,a}], acts[{x,y,r,a}] … */
  api.sim = q => { if (gl.isContextLost()) return; const u = use(SIM, [['T0', A.m], ['T1', A.h]]); gl.bindFramebuffer(gl.FRAMEBUFFER, B.f); gl.viewport(0, 0, N, N); gl.disable(gl.BLEND);
    const f4 = (n, L, f) => { const a = new Float32Array(n * 4); (L || []).slice(0, n).forEach((o, i) => a.set(f(o), i * 4)); return a; }, br = q.brushes || [], dr = q.drops || [];
    gl.uniform4fv(u.uB, f4(4, br, o => [o.x, o.y, o.dx, o.dy])); const bs = new Float32Array(4).fill(.2); br.slice(0, 4).forEach((o, i) => bs[i] = o.s); gl.uniform1fv(u.uBs, bs); gl.uniform1i(u.uNB, Math.min(4, br.length));
    gl.uniform4fv(u.uD, f4(4, dr, o => [o.x, o.y, o.q, 0])); const dc = new Float32Array(12); dr.slice(0, 4).forEach((o, i) => dc.set(o.c.map(v => v / 255), i * 3)); gl.uniform3fv(u.uDc, dc); gl.uniform1i(u.uND, Math.min(4, dr.length));
    gl.uniform4fv(u.uP, f4(3, q.pours, o => [o.x, o.y, o.r, o.a])); gl.uniform4fv(u.uA, f4(4, q.acts, o => [o.x, o.y, o.r, o.a])); gl.uniform2f(u.uTx, 1 / N, 1 / N);
    for (const k of ['uSpin', 'uDt', 'uLevel', 'uDecay', 'uDens', 'uHomo', 'uDiff', 'uCloudDecay', 'uRot', 'uAll']) gl.uniform1f(u[k], q[k[1].toLowerCase() + k.slice(2)] || 0); const fc = q.final || [255, 255, 255, 0]; gl.uniform4f(u.uFinal, fc[0] / 255 * fc[3], fc[1] / 255 * fc[3], fc[2] / 255 * fc[3], fc[3]);
    gl.bindVertexArray(vq); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); [A, B] = [B, A]; };
  api.clear = () => { for (const T of [A, B]) { gl.bindFramebuffer(gl.FRAMEBUFFER, T.f); gl.clearBufferfv(gl.COLOR, 0, [0, 0, 0, 0]); gl.clearBufferfv(gl.COLOR, 1, [0, 0, .5, 0]); } };
  api.resetMesh = () => { pos.set(rest); vel.fill(0); thick.fill(1); hold.fill(0); };
  /* 손으로 잡은 만큼 늘어나고, 놓으면 돌아와요. grabs[{w:Float32Array,dx,dy}], o{k 되돌아오는 힘,c 끈적임} */
  api.grab = (x, y, s) => { const w = new Float32Array(MV); for (let i = 0; i < MV; i++) { const dx = pos[2 * i] - x, dy = pos[2 * i + 1] - y; const d = Math.max(0, Math.hypot(dx, dy) - s * .55); w[i] = Math.exp(-(d * d) / (2 * s * s)); } return w; };
  api.step = (dt, grabs, o) => { hold.fill(0); for (const g of grabs) for (let i = 0; i < MV; i++) { const w = g.w[i]; if (w < .004) continue; pos[2 * i] += w * g.dx; pos[2 * i + 1] += w * g.dy; if (w > hold[i]) hold[i] = w; if (dt > 0) { vel[2 * i] += (w * g.dx / dt - vel[2 * i]) * w * .5; vel[2 * i + 1] += (w * g.dy / dt - vel[2 * i + 1]) * w * .5; } }
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, busy = grabs.length ? o.held : 1;
    for (let q = 0; q < n; q++) { for (let i = 0; i < MV * 2; i++) { const f = 1 - hold[i >> 1]; vel[i] += (-(pos[i] - rest[i]) * o.k * busy - vel[i] * o.c) * h * f; pos[i] += vel[i] * h * f * f; }
      for (let r = 0; r < 2; r++) { for (let i = 0; i < MV * 2; i++) tmp[i] = pos[i] - rest[i]; for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) { const k = j * MN + i, l = i ? k - 1 : k, t = i < MN - 1 ? k + 1 : k, a = j ? k - MN : k, b = j < MN - 1 ? k + MN : k, f = (1 - hold[k] * hold[k]) * o.smooth; for (let d = 0; d < 2; d++) pos[2 * k + d] += ((tmp[2 * l + d] + tmp[2 * t + d] + tmp[2 * a + d] + tmp[2 * b + d]) * .25 - tmp[2 * k + d]) * f; } } }
    // 늘어난 만큼 가늘어지고(옆이 잘록) 얇아져요
    let cx = 0, cy = 0, m = 0, xx = 0, xy = 0, yy = 0, r0 = 0; for (let i = 0; i < MV; i++) { const a = rest[2 * i], b = rest[2 * i + 1]; if (a * a + b * b > 1) continue; cx += pos[2 * i]; cy += pos[2 * i + 1]; m++; r0 += a * a + b * b; } cx /= m; cy /= m;
    for (let i = 0; i < MV; i++) { const a = rest[2 * i], b = rest[2 * i + 1]; if (a * a + b * b > 1) continue; const x = pos[2 * i] - cx, y = pos[2 * i + 1] - cy; xx += x * x; xy += x * y; yy += y * y; }
    const th = .5 * Math.atan2(2 * xy, xx - yy), big = .5 * (xx + yy) + .5 * Math.sqrt((xx - yy) ** 2 + 4 * xy * xy), el = Math.max(1, Math.sqrt(big / (r0 / 2))), ps = Math.pow(1 / el, .55), c = Math.cos(th), s = Math.sin(th); api.el = el; api.th = th; api.cx = cx; api.cy = cy; 
    // 늘어난 모양을 끝이 둥근 알약처럼 다듬기(뾰족한 끝·네모 귀퉁이 없애기)
    const fat = Math.min(1, Math.max(0, (el - 1.05) / .3)); api.fat = fat; let u0 = 1e9, u1 = -1e9; const BN = 28;
    if (fat > 0) { const f = q => { const a = q / 72 * 6.28319, u = (Math.cos(a) / 1.12 + 1) / 2 * (MN - 1), v = (Math.sin(a) / 1.12 + 1) / 2 * (MN - 1), i = u | 0, j = v | 0, fu = u - i, fv = v - j, k = j * MN + i, L = d => (pos[2 * k + d] * (1 - fu) + pos[2 * k + 2 + d] * fu) * (1 - fv) + (pos[2 * (k + MN) + d] * (1 - fu) + pos[2 * (k + MN) + 2 + d] * fu) * fv, x = L(0) - cx, y = L(1) - cy; return [x * c + y * s, (-x * s + y * c) * ps]; };
      for (let q = 0; q < 72; q++) { const e = f(q); ol[2 * q] = e[0]; ol[2 * q + 1] = e[1]; if (e[0] < u0) u0 = e[0]; if (e[0] > u1) u1 = e[0]; } hiB.fill(-1e9); loB.fill(1e9); const sc = BN / (u1 - u0);
      for (let q = 0; q < 72; q++) { const a = 2 * q, b = 2 * ((q + 1) % 72), n = Math.max(1, Math.ceil(Math.abs(ol[b] - ol[a]) * sc * 2)); for (let m = 0; m <= n; m++) { const t = m / n, x = ol[a] + (ol[b] - ol[a]) * t, y = ol[a + 1] + (ol[b + 1] - ol[a + 1]) * t, z = Math.min(BN - 1, Math.max(0, (x - u0) * sc | 0)); if (y > hiB[z]) hiB[z] = y; if (y < loB[z]) loB[z] = y; } }
      let sw = 0, sd = 0; for (let z = 0; z < BN; z++) { if (hiB[z] < loB[z]) hiB[z] = loB[z] = 0; const x = Math.abs((z + .5) / BN * 2 - 1) * .985; des[z] = Math.sqrt(1 - Math.pow(x, 2.3)); sw += (hiB[z] - loB[z]) / 2; sd += des[z]; } const W = sw / sd; let m0 = 0; for (let z = 0; z < BN; z++) { des[z] = Math.min(3, Math.max(.12, W * des[z] / Math.max(.03, (hiB[z] - loB[z]) / 2))); hiB[z] = (hiB[z] + loB[z]) / 2; }
      for (let r = 0; r < 4; r++) for (const A of [des, hiB]) { let l = A[0]; for (let z = 0; z < BN; z++) { const v = A[z], n = A[Math.min(BN - 1, z + 1)]; A[z] = (l + 2 * v + n) / 4; l = v; } } }
    for (let i = 0; i < MV; i++) { const x = pos[2 * i] - cx, y = pos[2 * i + 1] - cy, u = x * c + y * s, v1 = (-x * s + y * c) * ps, z = fat > 0 ? Math.min(BN - 1.001, Math.max(0, (u - u0) / (u1 - u0) * BN - .5)) : 0, zi = z | 0, zf = z - zi, m1 = fat > 0 ? hiB[zi] + (hiB[zi + 1] - hiB[zi]) * zf : 0, k1 = fat > 0 ? 1 + (des[zi] + (des[zi + 1] - des[zi]) * zf - 1) * fat : 1, v = fat > 0 ? m1 * (1 - fat * Math.min(1, .5 + .6 * Math.abs(z / BN * 2 - 1))) + (v1 - m1) * k1 : v1; out[5 * i] = cx + u * c - v * s; out[5 * i + 1] = cy + u * s + v * c; out[5 * i + 2] = rest[2 * i]; out[5 * i + 3] = rest[2 * i + 1]; }
    if (o.lim) { let mx = 0; for (let i = 0; i < MV; i++) { const a = rest[2 * i], b = rest[2 * i + 1]; if (a * a + b * b < 1.1) mx = Math.max(mx, Math.abs(out[5 * i])); } if (mx > o.lim) for (let i = 0, k = o.lim / mx; i < MV; i++) out[5 * i] *= k; } // 화면 옆에서 잘리지 않게
    const cell = (2.24 / (MN - 1)) ** 2; for (let j = 0; j < MN; j++) for (let i = 0; i < MN; i++) { const k = j * MN + i, l = i ? k - 1 : k, t = i < MN - 1 ? k + 1 : k, a = j ? k - MN : k, b = j < MN - 1 ? k + MN : k, sc = ((t - l) || 1) * (((b - a) / MN) || 1); const ar = Math.abs((out[5 * t] - out[5 * l]) * (out[5 * b + 1] - out[5 * a + 1]) - (out[5 * t + 1] - out[5 * l + 1]) * (out[5 * b] - out[5 * a])) / sc / cell; thick[k] += (Math.pow(1 / Math.max(.25, ar), .8) - thick[k]) * .5; out[5 * k + 4] = thick[k]; } };
  api.at = (x, y) => { // 재료 자리 → 지금 자리
    const u = Math.min(MN - 1.001, Math.max(0, (x / 1.12 + 1) / 2 * (MN - 1))), v = Math.min(MN - 1.001, Math.max(0, (y / 1.12 + 1) / 2 * (MN - 1))), i = u | 0, j = v | 0, f = u - i, g = v - j, k = j * MN + i, L = d => (out[5 * k + d] * (1 - f) + out[5 * (k + 1) + d] * f) * (1 - g) + (out[5 * (k + MN) + d] * (1 - f) + out[5 * (k + MN + 1) + d] * f) * g; return [L(0), L(1)]; };
  api.find = (x, y) => { let b = 0, bd = 1e9; for (let i = 0; i < MV; i++) { const a = rest[2 * i], c = rest[2 * i + 1]; if (a * a + c * c > .86) continue; const d = (out[5 * i] - x) ** 2 + (out[5 * i + 1] - y) ** 2; if (d < bd) { bd = d; b = i; } } return { x: rest[2 * b], y: rest[2 * b + 1], d: Math.sqrt(bd) }; };
  /* 12/25 '다른 파츠도 확인해 봤니': 64칸이 차면 나중에 부은 파츠가 맨 처음 그림으로 나왔어요 → 안 쓰는 칸부터 내주고, 그래도 없으면 같은 묶음 그림을 같이 써요 */
  api.slot = (id, im) => { let n = slots.get(id); if (n !== undefined) { seen[n] = tick; return n; } if (!im || im.complete === false || !(im.naturalWidth || im.width)) return -1; /* 아직 덜 받은 그림을 찍으면 빈 파츠가 돼요 */ const p = id.replace(/_?\d+$/, ''), all = COLS * COLS; n = -1;
    if (aUsed < all) n = aUsed++; else { for (let i = 0; i < all; i++) if (tick - seen[i] > 20 && (n < 0 || seen[i] < seen[n])) n = i;
      if (n < 0) { const mine = []; own.forEach((q, i) => q === p && mine.push(i)); if (mine.length > 5) { n = mine[shareN++ % mine.length]; slots.set(id, n); seen[n] = tick; return n; } const cnt = {}; own.forEach(q => cnt[q] = (cnt[q] || 0) + 1); const big = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x])[0], sib = own.indexOf(big); n = own.lastIndexOf(big); for (const [k, v] of slots) if (v === n) slots.set(k, sib); }
      else for (const [k, v] of slots) if (v === n) slots.delete(k); }
    const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = (CELL - 8) / Math.max(w, h); ag.clearRect(0, 0, CELL, CELL); ag.imageSmoothingQuality = 'high'; ag.drawImage(im, (CELL - w * k) / 2, (CELL - h * k) / 2, w * k, h * k);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, at); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, n % COLS * CELL, (n / COLS | 0) * CELL, gl.RGBA, gl.UNSIGNED_BYTE, ac); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); own[n] = p; seen[n] = tick; slots.set(id, n); aDirty = true; return n; };
  api.dropSlots = () => { slots.clear(); own.length = seen.length = aUsed = 0; };
  /* 화면 그리기. o: w,h(화면 점) dpr cen[x,y] R k mode('bowl'|'hand') dom[x,y] … parts[[x,y,크기,돌기,칸,가라앉음,서 있음,반짝]] */
  api.draw = o => { if (gl.isContextLost()) return; gl.disable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, Gf); gl.viewport(0, 0, GN, GN); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); const bowl = o.mode === 'bowl', cu = new Float32Array(56); (o.curds || []).slice(0, 14).forEach((e, i) => cu.set(e, i * 4));
    if (bowl) { const u = use(GB, [['T1', A.h]]); gl.uniform2f(u.uDom, ...o.dom); gl.uniform2f(u.uC, ...o.c); for (const [k, v] of [['uPeel', o.peel], ['uRb', o.rb], ['uHd', o.hd], ['uLump', o.lump], ['uRot', o.rot], ['uTh', 1], ['uEdge', o.edge]]) gl.uniform1f(u[k], v); gl.uniform2f(u.uSl, ...(o.slosh || [0, 0])); gl.uniform4fv(u.uCu, cu); gl.bindVertexArray(vq); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    else { const u = use(GM, [['T1', A.h]]); gl.uniform2f(u.uDom, ...o.dom); gl.uniform2f(u.uC, ...o.c); for (const [k, v] of [['uRb', o.rb], ['uHd', o.hd], ['uLump', o.lump], ['uRot', o.rot], ['uEdge', o.edge * (1 - .95 * (api.fat || 0))], ['uPow', o.pow || 2.7], ['uWv', o.wave || 0], ['uWp', o.wavePh || 0]]) gl.uniform1f(u[k], v); const d = new Float32Array(32); (o.dents || []).slice(0, 8).forEach((e, i) => d.set([e.x, e.y, e.r, e.a], i * 4)); for (let i = 0; i < 8; i++) if (!d[i * 4 + 2]) d[i * 4 + 2] = 1; gl.uniform4fv(u.uE, d);
      gl.bindVertexArray(vm); gl.bindBuffer(gl.ARRAY_BUFFER, mb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, out); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); const W = canvas.width, H = canvas.height, D = o.dpr; gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT); if (o.hide) return;
    let u = use(FIN, [['T0', A.m], ['T1', A.h], ['G', Gt]]); gl.uniform2f(u.uDom, ...o.dom); gl.uniform2f(u.uRes, W / D, H / D); gl.uniform2f(u.uCen, ...o.cen); gl.uniform2f(u.uGx, 2 * o.dom[0] / GN, 2 * o.dom[1] / GN); gl.uniform1fv(u.uBody, new Float32Array(o.body || 12)); gl.uniform3f(u.uBase, o.base[0] / 255, o.base[1] / 255, o.base[2] / 255);
    for (const [k, v] of [['uR', o.R], ['uK', o.k], ['uHm', o.hm], ['uClear', o.clear], ['uMetal', o.metal ? 1 : 0], ['uGloss', o.gloss], ['uLumpy', o.lumpy], ['uTime', o.t], ['uBowl', bowl ? 1 : 0], ['uBodyH', o.bodyH || 0], ['uPeel', o.peel || 0], ['uCrisp', o.crisp || 0], ['uShine', o.shine || 0], ['uSat', o.sat == null ? 1 : o.sat], ['uShadow', o.shadow || 0], ['uRs', o.rs || 14], ['uAir', o.air || 0], ['uVn', o.vein || 0], ['uHa', o.hidA || 0]]) gl.uniform1f(u[k], v); gl.uniform2f(u.uSl, ...(o.slosh || [0, 0])); gl.uniform4fv(u.uCu, cu); gl.uniform4f(u.uHid, ...(o.hid || [0, 0, 1, 0])); { const q = o.hidC || [255, 255, 255]; gl.uniform3f(u.uHc, q[0] / 255, q[1] / 255, q[2] / 255); }
    gl.bindVertexArray(vq); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    tick++; const L = (o.parts || []).slice(0, MAXP); if (L.length) { if (aDirty) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, at); gl.generateMipmap(gl.TEXTURE_2D); aDirty = false; }
      L.forEach((q, i) => pd.set(q, i * 8)); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pd, 0, L.length * 8); u = use(PT, [['G', Gt], ['T0', A.m], ['A', at]]); gl.uniform2f(u.uDom, ...o.dom); gl.uniform2f(u.uRes, W / D, H / D); gl.uniform2f(u.uCen, ...o.cen); gl.uniform1f(u.uR, o.R); gl.uniform1f(u.uK, o.k); gl.uniform1f(u.uTime, o.t); gl.uniform1f(u.uClear, o.clear); gl.uniform1f(u.uTw, o.tw || 0); gl.uniform1f(u.uCols, COLS); gl.uniform4f(u.uRim, ...(o.rim || [0, 0, 0, 0]));
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(vp); for (const sh of [1, 0]) { gl.uniform1f(u.uSh, sh); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.length); } gl.disable(gl.BLEND); } gl.bindVertexArray(null); };
  api.size = (w, h, d) => { canvas.width = Math.max(1, Math.round(w * d)); canvas.height = Math.max(1, Math.round(h * d)); };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.lost = true; api.onlost && api.onlost(); });
  api.clear(); api.resetMesh(); api.step(0, [], { k: 0, c: 0, held: 1, smooth: 0 }); return api;
};
