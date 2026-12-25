// 사진 슬라임의 몸체 엔진: 사진을 그림으로 두지 않고 반죽 한 장으로 계산해요.
// D(x)는 화면의 x 자리에 사진의 어느 점이 와 있는지, 두께는 그 지도의 야코비안(e=h0(J-1))이에요. 눌러 밀어낸 만큼 둘레가 솟아서 양이 보존돼요.
// 원본 결은 x+D에서 읽어요. 색 섞임은 작은 별도 지도에만 남겨요.
// 표 단위: c2·Kf world^2/s^2, beta 1/s, tau world/s^2, ke·kr 1/s^2, tauM s, creep 1/s, grip 1/s, gripF world/s^2, dmax world, liftT s, tauD s(누를 때 깊어지는 빠르기), shear 손가락이 미끄러지기 시작하는 비틀림(s1/s2+s2/s1, 2면 안 늘어남, 사진이 실처럼 늘어나기 전에 미끄러져요), carry 끌고 갈 수 있는 거리(world, 진주·별처럼 굳은 게 박힌 슬라임은 짧게)
// 손맛을 바꾸면 window.__slime.probe()로 깊이·복원 시간을 다시 재요.
// snd: 소리·진동. g 크기, lp 저역 통과 범위(Hz), r 재생 속도 범위, sq 찰싹 소리 높이, tk 톡 진동 문턱(작을수록 자주)
export const FEEL={
 cloud:{shear:2.2,tauD:.1,c2:2.4,Kf:14,beta:1.8,nu:.8,tau:.06,ke:40,tauM:4,kr:4,creep:.25,grip:25,gripF:10,dmax:.2,liftT:.04,sep:1,relief:1,wA:0.06,gam:[1.25,1,.8],floor:.85,ceil:1.15,ao:1.2,gloss:.06,rough:14,w:.9,beer:[0,0,0],lens:0,ss:.6,snd:{g:.75,lp:[1100,6000],r:[1,1.18],sq:1.1,tk:.05}},
 butter:{shear:2.2,tauD:.3,c2:1.4,Kf:8,beta:8,nu:1,tau:.5,ke:5,tauM:.2,kr:.05,creep:.012,grip:40,gripF:14,dmax:.5,liftT:.08,sep:0,relief:1,wA:0.09,gam:[.6,1,2.4],floor:.8,ceil:1.10,ao:2.8,gloss:.14,rough:26,w:.8,beer:[0,0,0],lens:0,ss:.55,snd:{g:1,lp:[600,3000],r:[.82,.98],sq:.9,tk:.03}},
 glitter:{shear:2.02,carry:.3,tauD:.14,c2:1.8,Kf:12,beta:4,nu:.9,tau:.12,ke:16,tauM:1.2,kr:1.2,creep:.03,grip:30,gripF:9,dmax:.15,liftT:.05,sep:.3,relief:.3,wA:0.05,gam:[.8,1.15,.95],floor:.75,ceil:1.2,ao:2.8,gloss:.35,rough:60,w:.7,beer:[.25,.4,.3],lens:.08,ss:.55,snd:{g:.95,lp:[1500,7500],r:[.98,1.18],sq:1.05,tk:.02}},
 icing:{shear:2.2,tauD:.22,c2:1.2,Kf:10,beta:6,nu:.9,tau:.26,ke:6,tauM:.35,kr:.15,creep:.02,grip:35,gripF:12,dmax:.24,liftT:.06,sep:1,relief:1,wA:0.09,gam:[.5,1.3,1.15],floor:.8,ceil:1.15,ao:2.8,gloss:.2,rough:30,w:.8,beer:[0,0,0],lens:0,ss:.55,snd:{g:.9,lp:[800,4000],r:[.88,1.04],sq:.95,tk:.035}},
 starpearl:{shear:2.1,carry:.55,tauD:.26,c2:1.1,Kf:9,beta:9,nu:1,tau:.18,ke:8,tauM:.6,kr:.1,creep:.03,grip:70,gripF:18,dmax:.32,liftT:.35,sep:.5,relief:.4,wA:0.05,gam:[1,1.15,.7],floor:.55,ceil:1.5,ao:2.8,gloss:.4,rough:70,w:.7,beer:[.35,.45,.2],lens:.07,ss:.55,snd:{g:1,lp:[750,3600],r:[.86,1],sq:.92,tk:.028}},
 chocovanilla:{shear:2.2,tauD:.2,c2:1.5,Kf:11,beta:6.5,nu:.9,tau:.18,ke:7,tauM:.5,kr:.25,creep:.04,grip:40,gripF:12,dmax:.2,liftT:.06,sep:1,relief:1,wA:0.08,gam:[.7,1.15,1.4],floor:.62,ceil:1.2,ao:2.8,gloss:.25,rough:40,w:.8,beer:[0,0,0],lens:0,ss:.55,snd:{g:.95,lp:[700,3800],r:[.86,1.02],sq:.93,tk:.03}},
 'glass-sea':{shear:2.1,carry:.5,tauD:.1,c2:2.6,Kf:16,beta:3.5,nu:.5,tau:.02,ke:1,tauM:.5,kr:.1,creep:.2,grip:14,gripF:5,dmax:.2,liftT:.05,sep:.6,relief:.25,wA:0.02,gam:[1.2,.9,.75],floor:.7,ceil:1.25,ao:1.5,gloss:.45,rough:80,w:.6,beer:[.5,.22,.15],lens:.14,ss:.6,snd:{g:.7,lp:[1300,7000],r:[1.02,1.25],sq:1.12,tk:.05}},
};
// 사진과 직접 만든 젤 모두 부드럽게 눌려요. 소리 표는 그대로예요.
// height: 보이는 두께, lag: 끌림 지연(초), body: 넓은 골의 그늘과 윤기.
FEEL.clear=Object.assign({},FEEL['glass-sea'],{gam:[1,1,1],beer:[0,0,0]});
FEEL['cucumber']=FEEL['cloud']; FEEL['cookiecream']=FEEL['cloud']; FEEL['lavender']=FEEL['cloud']; FEEL['strawmilk']=FEEL['butter']; FEEL['foamcrunch']=FEEL['glass-sea']; FEEL.ocean=FEEL['glass-sea']; FEEL.stripeclear=Object.assign({},FEEL['glass-sea'],{creep:.12,tau:.06}); FEEL.pastelglitter=FEEL.glitter; // 새 사진 슬라임 3종은 닮은 슬라임의 손맛을 빌려요
// 12/12 아스트라: 맑은 젤에 박힌 큐브는 짧게 끌려가요.
FEEL.applecrunch={...FEEL.clear,carry:.38};
export const PHOTO_BODY={
 cloud:{height:1.65,body:1,lag:.07,tauD:.18,dmax:.27,ke:6,kr:.45,beta:5,tauM:1.2,creep:.085,ss:1,relief:.7,floor:.72,ceil:1.22},
 butter:{height:1.8,body:1,lag:.085,ss:1,relief:.65,floor:.66,ceil:1.22},
 glitter:{height:1.6,body:1,lag:.045,dmax:.32,ke:7,kr:.4,beta:4,tauM:.8,creep:.035,ss:1,gloss:.48,relief:.25,floor:.66,ceil:1.3},
 icing:{height:1.75,body:1,lag:.075,ss:1,relief:.65,floor:.68,ceil:1.24},
 starpearl:{height:1.65,body:1,lag:.065,ss:1,relief:.3,floor:.62,ceil:1.3},
 chocovanilla:{height:1.75,body:1,lag:.075,ss:1,relief:.65,floor:.62,ceil:1.25},
 'glass-sea':{height:1.65,body:1,lag:.04,dmax:.3,ke:5,kr:.3,beta:3.6,tauM:.8,creep:.07,ss:1,gloss:.56,relief:.2,floor:.66,ceil:1.3},
};
PHOTO_BODY.clear=Object.assign({},PHOTO_BODY['glass-sea'],{height:1.55});
PHOTO_BODY['cucumber']=PHOTO_BODY['cloud']; PHOTO_BODY['cookiecream']=PHOTO_BODY['cloud']; PHOTO_BODY['lavender']=PHOTO_BODY['cloud']; PHOTO_BODY['strawmilk']=PHOTO_BODY['butter']; PHOTO_BODY['foamcrunch']=PHOTO_BODY['glass-sea']; PHOTO_BODY.ocean=PHOTO_BODY['glass-sea']; PHOTO_BODY.stripeclear=PHOTO_BODY['glass-sea']; PHOTO_BODY.pastelglitter=PHOTO_BODY.glitter;
// 12/12 아스트라: 사진 속 큐브의 굴곡을 손끝에 살려요.
PHOTO_BODY.applecrunch={...PHOTO_BODY['glass-sea'],relief:.52};
const HEAD=`#version 300 es
precision highp float; precision highp sampler2D; precision highp int;
`;
const VS=HEAD+`in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }`;
const COM=`
uniform vec2 uFine; uniform vec2 uCoarse; uniform vec2 uOrg; uniform float dx,dxc,dt,h0;
vec4 bsp(sampler2D t,vec2 uv,vec2 rr){ vec2 g=uv*rr; vec2 f=fract(g-.5),p=floor(g-.5);
 vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w2=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,w3=f*f*f/6.;
 vec2 g0=w0+w1,g1=w2+w3,h0_=p+.5+w1/g0-1.,h1_=p+.5+1.+w3/g1;
 return (texture(t,vec2(h0_.x,h0_.y)/rr)*g0.x+texture(t,vec2(h1_.x,h0_.y)/rr)*g1.x)*g0.y+(texture(t,vec2(h0_.x,h1_.y)/rr)*g0.x+texture(t,vec2(h1_.x,h1_.y)/rr)*g1.x)*g1.y; }
`;
// 속도 패스: 두께 압력 + 손가락(누름) + 바닥 저항(얇을수록 뻑뻑) + 항복(작은 힘엔 딱 멈춤) + 탄성 닻(되튐). 손가락 마찰은 움직이는 방향으로만: 그래야 옆으로 밀려나는 흐름을 막지 않아 자국이 패여요
const FS_V=HEAD+COM+`
uniform sampler2D tV,tM; uniform vec4 uF[5]; uniform vec2 uFv[5]; uniform float uPad;
uniform float c2,Kf,beta,nu,tau,ke,kr,grip,gripF,sA,carry,uBody;
layout(location=0) out vec4 o;
const float RF=.42,UMAX=4.,PADK=1.15;
vec4 mt(vec2 g){ return texture(tM,g/uFine); }
float softOv(float e,float r2,float d){ float x=e-(-d+r2/(2.*RF)); float w=clamp((.85-sqrt(r2))/.3,0.,1.); return .5*(x+sqrt(x*x+.0009))*w*w*(3.-2.*w); }
float anL=2.;
vec2 pe(vec2 g,vec2 wxz){ vec4 xp=mt(g+vec2(1,0)),xm=mt(g-vec2(1,0)),zp=mt(g+vec2(0,1)),zm=mt(g-vec2(0,1));
 float a=(xp.x-xm.x)/(2.*dx),b=(zp.x-zm.x)/(2.*dx),c=(xp.y-xm.y)/(2.*dx),d=(zp.y-zm.y)/(2.*dx);
 float J=(1.+a)*(1.+d)-b*c; anL=((1.+a)*(1.+a)+b*b+c*c+(1.+d)*(1.+d))/max(J,.05); float e=clamp(h0*(J-1.),-h0+.02,.9); float s=0.;
 for(int i=0;i<5;i++){ if(uF[i].w<.5) continue; vec2 q=(wxz-uF[i].xy)/uPad; q.y/=PADK; float r2=dot(q,q); if(r2>.7225) continue;
   s+=softOv(e,r2,uF[i].z); }
 float p=c2*e*min(4.,1.+(e/.15)*(e/.15))+Kf*s; return vec2(e,p); }
vec4 vf(ivec2 p){ return texelFetch(tV,clamp(p,ivec2(0),ivec2(uCoarse)-1),0); }
void main(){ vec2 gc=gl_FragCoord.xy; ivec2 ij=ivec2(gc); vec2 g=gc*(uFine/uCoarse); vec2 wxz=uOrg+gc*dxc; vec2 ex=vec2(dxc/dx,0.),ez=vec2(0.,dxc/dx);
 if(ij.x==0||ij.y==0||ij.x==int(uCoarse.x)-1||ij.y==int(uCoarse.y)-1){ o=vec4(0.); return; }
 vec2 cE=pe(g+ex,wxz+vec2(dxc,0.)),cW=pe(g-ex,wxz-vec2(dxc,0.)),cN=pe(g+ez,wxz+vec2(0.,dxc)),cS=pe(g-ez,wxz-vec2(0.,dxc)); vec2 cC=pe(g,wxz); float an=anL;
 vec4 M=mt(g); vec2 u=vf(ij).xy;
 vec2 F=-vec2(cE.y-cW.y,cN.y-cS.y)/(2.*dxc)+ke*M.zw+kr*M.xy;
 vec2 S1=vf(ij+ivec2(1,0)).xy+vf(ij-ivec2(1,0)).xy+vf(ij+ivec2(0,1)).xy+vf(ij-ivec2(0,1)).xy;
 vec2 S4=vf(ij+ivec2(4,0)).xy+vf(ij-ivec2(4,0)).xy+vf(ij+ivec2(0,4)).xy+vf(ij-ivec2(0,4)).xy;
 vec2 v=u+dt*F+nu*(.075*(S1-4.*u)+.125*(S4-4.*u));
 float eC=cC.x; float hc=max(.04,h0+eC); float q=h0/hc; float bc=beta*min(6.,q*q); float m=length(v);
 v*=max(0.,1.-dt*tau/max(m,1e-6))/(1.+dt*bc);
 float chi=0.; vec2 vfn=vec2(0.),vfSum=vec2(0.); float ovl=0.,weight=0.;
 for(int i=0;i<5;i++){ if(uF[i].w<.5) continue; vec2 d=(wxz-uF[i].xy)/uPad; d.y/=PADK; float r2=dot(d,d); if(r2>.7225) continue; float ov=softOv(eC,r2,uF[i].z); ovl+=ov;
   float cc=smoothstep(0.,.08,ov)*clamp((2.6-(1.+eC/h0))/.8,0.,1.); vfSum+=uFv[i]*cc;weight+=cc; if(cc>chi){chi=cc;vfn=uFv[i];} }
 if(uBody>.5&&weight>0.)vfn=vfSum/weight;
 chi*=(1.-smoothstep(sA,sA+3.,an))*(1.-smoothstep(carry,carry*1.6,length(M.xy))); float sp=length(vfn);
 if(sp>1e-4&&chi>0.){ vec2 hv=vfn/sp; float up=dot(v,hv); float dup=sp-up; float k=1.-exp(-grip*chi*dt); float Ft=dt*gripF*chi*(1.+.25*sp); dup=dup>0.?min(dup*k,Ft):max(dup*k,-Ft); v+=hv*dup; }
 m=length(v); if(m>UMAX) v*=UMAX/m;
 o=vec4(v,eC,ovl); }`;
// 지도 패스: 고침 계수 kD의 이웃 평균은 꼭 출발점(bg)에서 재요. 현재 자리에서 재면 두께가 튀었어요
// 비틀림 안전장치(ov): 손가락이 미끄러져도(속도 패스) s1/s2+s2/s1이 sA를 넘으면 그 자리 지도를 이웃 쪽으로 풀어요. 흐르지 않는 자리도요. 지도를 어떻게 고쳐도 양은 그대로예요(∫(J-1)=경계항)
const FS_T=HEAD+COM+`
uniform sampler2D tV,tM; uniform float aK,creepK,snap,kD,sA,sG;
layout(location=0) out vec4 oM; layout(location=1) out vec4 oS;
vec4 cr5(sampler2D t,vec2 g,vec2 rr){ vec2 p=floor(g-.5)+.5,f=g-p,f2=f*f,f3=f2*f; vec2 w0=f2-.5*(f3+f),w1=1.5*f3-2.5*f2+1.,w3=.5*(f3-f2),w2=1.-w0-w1-w3,w12=w1+w2;
 vec2 t0=(p-1.)/rr,t12=(p+w2/w12)/rr,t3=(p+2.)/rr;
 vec4 s=texture(t,vec2(t12.x,t0.y))*(w12.x*w0.y)+texture(t,vec2(t0.x,t12.y))*(w0.x*w12.y)+texture(t,t12)*(w12.x*w12.y)+texture(t,vec2(t3.x,t12.y))*(w3.x*w12.y)+texture(t,vec2(t12.x,t3.y))*(w12.x*w3.y);
 return s/(w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y); }
void main(){ ivec2 ij=ivec2(gl_FragCoord.xy); vec2 g=gl_FragCoord.xy; vec2 uv=g/uFine;
 if(ij.x==0||ij.y==0||ij.x==int(uFine.x)-1||ij.y==int(uFine.y)-1){ oM=vec4(0.); oS=vec4(0.); return; }
 vec4 C=texelFetch(tM,ij,0),E=texelFetch(tM,ij+ivec2(1,0),0),W=texelFetch(tM,ij-ivec2(1,0),0),N=texelFetch(tM,ij+ivec2(0,1),0),S=texelFetch(tM,ij-ivec2(0,1),0);
 float a=(E.x-W.x)/(2.*dx),b=(N.x-S.x)/(2.*dx),c=(E.y-W.y)/(2.*dx),d=(N.y-S.y)/(2.*dx);
 float J=(1.+a)*(1.+d)-b*c; float e=clamp(h0*(J-1.),-h0+.02,.9);
 float ov=clamp(sG*(((1.+a)*(1.+a)+b*b+c*c+(1.+d)*(1.+d))/max(J,.05)-sA),0.,.5); const vec2 IX=vec2(1.5,0.),IZ=vec2(0.,1.5);
 vec2 uc=bsp(tV,uv,uCoarse).xy; vec2 DL=uCoarse*dxc; vec2 um=texture(tV,uv-.5*dt*uc/DL).xy;
 vec4 M=C; 
 if(abs(uc.x)+abs(uc.y)+abs(um.x)+abs(um.y)>1e-6){
   vec2 bg=g-dt*um/dx; vec4 s=cr5(tM,bg,uFine); vec2 sh=um*dt;
   M.xy=s.xy-sh; M.zw=clamp((s.zw-sh)*aK,-2.,2.);
   vec2 av=.25*(texture(tM,(bg+IX)/uFine).xy+texture(tM,(bg-IX)/uFine).xy+texture(tM,(bg+IZ)/uFine).xy+texture(tM,(bg-IZ)/uFine).xy);
   M.xy+=(ov+kD)*(av-s.xy);
   float dm=length(M.xy); if(dm>2.5) M.xy*=(1.-.06*smoothstep(2.5,3.5,dm))*min(1.,3.5/dm);
 } else { M.zw*=aK; if(ov>0.){ vec2 av=.25*(texture(tM,(g+IX)/uFine).xy+texture(tM,(g-IX)/uFine).xy+texture(tM,(g+IZ)/uFine).xy+texture(tM,(g-IZ)/uFine).xy); M.xy+=ov*(av-M.xy); } }
 M.xy*=creepK; if(snap>.5){ if(dot(M.xy,M.xy)<4e-8) M.xy=vec2(0.); if(dot(M.zw,M.zw)<4e-8) M.zw=vec2(0.); }
 oM=M; oS=vec4(e,0.,0.,1.); }`;
// 넓은 골의 그늘도 작은 격자에서 한 번만 구워요. 화면 화소마다 다시 재지 않아요.
const FS_C=HEAD+COM+`
uniform sampler2D tM,tS; uniform vec4 uF[5]; uniform float uPad,uS,uHeight,uBody;
const float tapS=1.5,tapD=.75,cavK=6.,occ=.10;
layout(location=0) out vec4 c0; layout(location=1) out vec4 c1; layout(location=2) out vec4 c2;
void main(){ vec2 g=gl_FragCoord.xy; vec2 wxz=uOrg+g*dx; vec2 ix=vec2(1,0)/uFine,iz=vec2(0,1)/uFine,uv=g/uFine;
 float hs=uS*uHeight,s=tapS; float pp=hs*texture(tS,uv+s*(ix+iz)).x,mp=hs*texture(tS,uv+s*(-ix+iz)).x,pm=hs*texture(tS,uv+s*(ix-iz)).x,mm=hs*texture(tS,uv+s*(-ix-iz)).x;
 float ctr=hs*texture(tS,uv).x; vec2 gh=vec2(pp+pm-mp-mm,pp+mp-pm-mm)/(4.*s*dx); float avg=.25*(pp+mp+pm+mm); float cav=clamp((avg-ctr)*cavK,0.,1.);
 if(uBody>.5){
   vec2 bx=vec2(.28*uPad/dx,0.)/uFine,bz=vec2(0.,.28*uPad/dx)/uFine;
   float bowl=hs*.25*(texture(tS,uv+bx).x+texture(tS,uv-bx).x+texture(tS,uv+bz).x+texture(tS,uv-bz).x)-ctr;
   cav=clamp(cav*.35+max(0.,bowl)*1.8,0.,.32);
 }
 float t=tapD; vec4 Mpp=texture(tM,uv+t*(ix+iz)),Mmp=texture(tM,uv+t*(-ix+iz)),Mpm=texture(tM,uv+t*(ix-iz)),Mmm=texture(tM,uv+t*(-ix-iz));
 vec2 DD=uS*.25*(Mpp.xy+Mmp.xy+Mpm.xy+Mmm.xy); vec2 dDdx=uS*(Mpp.xy+Mpm.xy-Mmp.xy-Mmm.xy)/(4.*t*dx),dDdz=uS*(Mpp.xy+Mmp.xy-Mpm.xy-Mmm.xy)/(4.*t*dx);
 float fo=0.; for(int i=0;i<5;i++){ if(uF[i].w<.5) continue; vec2 d=wxz-uF[i].xy; fo+=(uF[i].w-1.)*exp(-dot(d,d)/(.605*uPad*uPad)); }
 float act=step(1e-5,abs(DD.x)+abs(DD.y)+abs(dDdx.x)+abs(dDdx.y)+abs(dDdz.x)+abs(dDdz.y)+abs(avg)+fo);
 c0=vec4(DD,gh); c1=vec4(dDdx,dDdz); c2=vec4(cav,occ*fo,ctr,act); }`;
// 단단한 파츠 따라가기: 사진의 한 점 p0가 지금 어디에 와 있는지 사진을 그리는 그 지도(tC0·tC1)에서 풀어요(x+D(x)=p0, 지난 프레임 자리에서 뉴턴 4번).
// 지도는 반죽 속도가 그대로 쌓인 값이라, 속도를 따로 적분하지 않아도 재료와 같이 가고 어긋남이 쌓이지 않아요. tP: xy p0, zw CPU가 파츠를 놓아 둔 자리 q.
// 줄 0: x-q, 높이 e(파츠 셰이더가 같은 프레임에 읽어서 지연이 없어요) / 줄 1: x-p0, 표면 기울기(CPU가 늦게 읽어 가라앉음·흔들림·기울기에 써요)
const FS_TRACK=HEAD+`uniform sampler2D tPrev,tP,tC0,tC1,tC2; uniform vec2 uSimOrg,uSimLen; layout(location=0) out vec4 o;
void main(){ ivec2 ij=ivec2(gl_FragCoord.xy); vec4 P=texelFetch(tP,ivec2(ij.x,0),0); vec2 x=P.xy+texelFetch(tPrev,ivec2(ij.x,1),0).xy;
 for(int k=0;k<4;k++){ vec2 s=(x-uSimOrg)/uSimLen; vec2 D=texture(tC0,s).xy; vec4 c1=texture(tC1,s); vec2 r=P.xy-x-D; float a=1.+c1.x,b=c1.z,c=c1.y,d=1.+c1.w,J=a*d-b*c; vec2 st=abs(J)>.05?vec2(d*r.x-b*r.y,a*r.y-c*r.x)/J:r; float m=length(st); if(m>.5) st*=.5/m; x+=st; }
 vec2 s=(x-uSimOrg)/uSimLen; o=ij.y==0?vec4(x-P.zw,texture(tC2,s).z,1.):vec4(x-P.xy,texture(tC0,s).zw); }`;
// 색 지도만 손끝에서 조금씩 섞어요. 원본의 기포와 반사광은 그대로예요.
const FS_DYE=HEAD+`
uniform sampler2D tDye,tMap; uniform vec3 uImg; uniform vec2 uOrg,uLen,uDyeSize;
uniform vec4 uF[5]; uniform vec2 uFv[5]; uniform float uPad,dt;
layout(location=0) out vec4 o;
void main(){
 vec2 uv=gl_FragCoord.xy/uDyeSize;
 vec2 p=vec2((uv.x-.5)*uImg.x,uImg.z+(.5-uv.y)*uImg.y),flow=vec2(0.); float dose=0.;
 for(int i=0;i<5;i++){
  float speed=length(uFv[i]); if(uF[i].w<1.001||speed<.02)continue;
  vec2 finger=uF[i].xy+texture(tMap,(uF[i].xy-uOrg)/uLen).xy;
  vec2 q=(p-finger)/(1.05*uPad); float w=exp(-dot(q,q)*2.2)*min(1.,uF[i].w-1.);
  flow+=uFv[i]*w; dose+=speed*w*dt;
 }
 if(dose<.00001){o=texture(tDye,uv);return;}
 vec2 shift=vec2(flow.x,-flow.y)*dt*.62/uImg.xy;
 vec2 back=clamp(uv-shift,vec2(.5)/uDyeSize,1.-vec2(.5)/uDyeSize);
 vec2 along=normalize(shift+vec2(1e-8))/uDyeSize;
 vec3 c=texture(tDye,back).rgb;
 vec3 av=.5*(texture(tDye,back+along).rgb+texture(tDye,back-along).rgb);
 o=vec4(mix(c,av,min(.3,dose*1.8)),1.);
}`;
const FS_BAKE=HEAD+`uniform sampler2D tSrc; uniform vec2 uTexel; layout(location=0) out vec4 o; in vec2 vUv; void main(){ vec3 c=texture(tSrc,vUv).rgb,l=texture(tSrc,vUv-vec2(uTexel.x,0.)).rgb,r=texture(tSrc,vUv+vec2(uTexel.x,0.)).rgb,d=texture(tSrc,vUv-vec2(0.,uTexel.y)).rgb,u=texture(tSrc,vUv+vec2(0.,uTexel.y)).rgb; o=vec4(clamp(c+(c-.25*(l+r+u+d))*.38,0.,1.),1.); }`;
// 화면 그리기: 사진의 어느 점을 읽을지(R)와 빛의 변화(만진 모양 대 사진에 찍힌 모양의 비율)만 계산해요. 안 만진 자리는 사진 그대로.
// c*c처럼 어둡게 하지 않아요(더러워 보여요). photoSoft: 많이 늘어난 자리는 사진 한 점이 여러 화면 점으로 커져 또렷한 결이 톱니가 돼서, 그 자리만 B-스플라인으로 읽어요.
// 윤기(ds)는 사진이 이미 밝은 자리에서 주로 살고 +30/255 근처에서 눌러요: 빛 얼룩이 손가락을 따라다니면 유리처럼 보여요. g1은 많이 늘어난 자리에서 줄여요(결이 나뭇결처럼 날카로워져요).
// GLSL 문자열 안에는 ASCII만 써요(주석의 한글도 옛 기기에서 컴파일을 깨뜨릴 수 있어요). pow(음수,2.)는 GPU마다 NaN이라 곱셈으로.
export const FINAL_FN=`
#ifdef CRAFT_OPTICS
${globalThis.SlimeOptics?.shader || ""}
#endif

#ifdef COLOR_MIX
uniform sampler2D tDye,tDyeBase;
vec3 mixedPhoto(vec3 c,vec2 uv){
 vec3 delta=texture(tDye,uv).rgb-texture(tDyeBase,uv).rgb;
 float highlight=smoothstep(.86,.99,min(c.r,min(c.g,c.b)));
 return clamp(c+clamp(delta*.95,vec3(-.6),vec3(.6))*(1.-highlight*.7),0.,1.);
}
#endif
uniform sampler2D tC0,tC1,tC2,tPhoto,tMat,tNoise; uniform vec3 uImg,uL,uL0,uGam,uBeer; uniform vec2 uSimOrg,uSimLen,uPhotoN; uniform float uEco,uShow,uTilt,uGloss,uRough,uW,uLens,uSS,uFloor,uCeil,uAO,uWA,uWK,uRelief,uRmax,uBody;
vec3 photoSoft(vec2 uv){ vec2 g=uv*uPhotoN-.5,p=floor(g),f=g-p,f2=f*f,f3=f2*f; vec2 w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w2=(1.+3.*f+3.*f2-3.*f3)/6.,w3=f3/6.,g0=w0+w1,g1=w2+w3,a=(p+w1/g0-.5)/uPhotoN,b=(p+1.5+w3/g1)/uPhotoN;
 return (texture(tPhoto,a).rgb*g0.x+texture(tPhoto,vec2(b.x,a.y)).rgb*g1.x)*g0.y+(texture(tPhoto,vec2(a.x,b.y)).rgb*g0.x+texture(tPhoto,b).rgb*g1.x)*g1.y; }
vec3 slimePixel(vec2 x,vec3 V){
 vec2 s=(x-uSimOrg)/uSimLen; vec2 uvRest=vec2(x.x/uImg.x+.5,(uImg.z-x.y)/uImg.y+.5); vec4 c2_=texture(tC2,s);
 if(uShow>.5){ vec4 c0d=texture(tC0,s),c1d=texture(tC1,s); if(uShow<1.5) return vec3(.5+c2_.z*2.); if(uShow<2.5) return vec3(.5)+vec3(c0d.xy,0.)*.5; if(uShow<3.5) return vec3(.5*((1.+c1d.x)*(1.+c1d.w)-c1d.y*c1d.z)); return vec3(c2_.x,c2_.y,c2_.a); }
 #ifndef CRAFT_OPTICS
 if(c2_.a<.001&&uTilt<.5){
  vec3 rest=texture(tPhoto,uvRest).rgb;
  #ifdef COLOR_MIX
  return mixedPhoto(rest,uvRest);
  #else
  return rest;
  #endif
 }
 #endif
 vec4 c0=texture(tC0,s),c1=texture(tC1,s);
 mat2 Jm=mat2(1.+c1.x,c1.y,c1.z,1.+c1.w);
 vec2 R=x+c0.xy;
 vec2 gh=c0.zw*uSS;
 vec2 uvM=vec2(R.x/uImg.x+.5,(R.y-uImg.z)/uImg.y+.5);
 vec2 g0=(texture(tMat,uvM).xy-.5)*2.*uRmax*uRelief;
 float tr2=dot(Jm[0],Jm[0])+dot(Jm[1],Jm[1]),dJ=determinant(Jm); float s1=sqrt(max(0.,.5*(tr2+sqrt(max(0.,tr2*tr2-4.*dJ*dJ)))));
 vec2 g1=mix(g0*Jm,g0,smoothstep(2.5,6.,tr2/max(abs(dJ),.05)));
 float comp=max(0.,s1-1.2);
 vec2 gw=uWA*(1.-exp(-comp/.35))*(((texture(tNoise,R*uWK).xy-.5)*2.)*Jm);
 vec2 gn=gh+g1+gw;
 vec3 Nn=normalize(vec3(-gn.x,1.,-gn.y)),Nr=normalize(vec3(-g0.x,1.,-g0.y));
 float En=max(.05,(dot(Nn,uL0)+uW)/(1.+uW)),Er=max(.05,(dot(Nr,uL0)+uW)/(1.+uW));
 float l=log(En/Er)-uAO*c2_.x-c2_.y; float lo=-log(uFloor),hi=log(uCeil); float lc=l<0.?l/(1.-l/lo):l/(1.+l/hi);
 vec2 uvC=vec2((R.x+uLens*gh.x)/uImg.x+.5,(uImg.z-(R.y+uLens*gh.y))/uImg.y+.5); vec3 c=texture(tPhoto,uvC).rgb; float sm=uEco>.5?0.:1.-smoothstep(.5,.8,abs(dJ)/max(s1,.001)); if(sm>0.) c=mix(c,photoSoft(uvC),sm);
 #ifdef COLOR_MIX
 c=mixedPhoto(c,uvC);
 #endif
 c*=exp(uGam*lc-uBeer*c2_.z);
 vec3 Hn=normalize(uL+V),Hr=normalize(uL0+V); float sn=pow(max(dot(Nn,Hn),0.),uRough),sr=pow(max(dot(Nr,Hr),0.),uRough);
 float hl=dot(c,vec3(.3,.55,.15)),ds=uGloss*(max(sn-sr,-.5)*.55+(sqrt(sqrt(sn))-sqrt(sqrt(sr)))*.08)*mix(.4,1.,smoothstep(.25,.85,hl)); c+=ds/(1.+abs(ds)/.12);
 if(uBody>.5&&uEco<.5){
   vec3 Nb=normalize(vec3(-gh.x,1.,-gh.y));
   float wet=pow(max(dot(Nb,Hn),0.),uRough*.55)-pow(max(Hr.y,0.),uRough*.55);
   float rim=smoothstep(0.,.12,max(0.,c2_.z));
   c+=(vec3(1.)-c)*uGloss*max(0.,wet)*(.5+.35*rim);
   c+=c*uLens*rim*.12;
 }
 #ifdef CRAFT_OPTICS
 vec3 cn=vec3(Nn.x,Nn.z,Nn.y),cv=vec3(V.x,V.z,V.y),cl=vec3(uL.x,uL.z,uL.y);
 float wet=craftGloss(cn,cv,cl);
 c=mix(c,vec3(1.),clamp(wet,0.,.8));
 c+=craftSpark(R/uImg.x,cn,cv,cl);
 return clamp(c,0.,1.);
 #elif defined(COLOR_MIX)
 return clamp(c,0.,1.);
 #else
 return clamp(mix(texture(tPhoto,uvRest).rgb,c,max(smoothstep(0.,.02,c2_.a),uTilt)),0.,1.);
 #endif
}`;
const D0=.14,MARGIN=.6,VF_MAX=8,CREEP_PX=.25; // VF_MAX 손가락 속도 상한(world/s), CREEP_PX 크리프 한 번에 화면에서 움직여도 되는 양(css px)
let bakeCache=null; // 다시 만들 때(화면 회전·컨텍스트 복구) 결 계산을 또 하지 않게 남겨 둬요
export function createSlimeEngine(THREE,renderer,o){ // o:{image,texture,name,view:{xmin,xmax,zmin,zmax},pxPerWu,PIW,PIH,PZC,tier,photoFeel,over}
 const gl=renderer.getContext(),F=Object.assign({height:1,body:0,lag:.025},FEEL[o.name]||FEEL.butter,o.photoFeel?PHOTO_BODY[o.name]:null,o.over),PIW=o.PIW,PIH=o.PIH,PZC=o.PZC,tier=o.tier==='low'?'low':'full';
 // 작은 힘에도 흐르고, 탄성은 천천히 풀려요. 눌림 압력은 남겨 둬요.
 F.ke*=.72; F.kr*=.7; F.tau*=.55; F.c2*=.84; F.nu=Math.min(1.15,F.nu*1.12);
 F.beta*=.9; F.creep*=.8; F.shear+=.25; F.gripF*=1.12;
 if(F.carry)F.carry*=1.5;
 // 결 굽기를 맨 먼저: 사진을 못 읽으면 GPU 자원을 만들기 전에 실패해서 옛 방식으로 넘어가요
 const RW=288,RH=Math.round(RW*PIH/PIW),bkey=[o.name,o.image.width,o.image.height,F.sep].join();
 if(!bakeCache||bakeCache.key!==bkey){const r=bakeRelief(o.image,RW,RH,F.sep,PIW);r.w=RW;r.h=RH;bakeCache={key:bkey,relief:r,noise:bakeNoise(256)}}
 const relief=bakeCache.relief;
 const h0=.24,dt=1/60,dx=PIH/(tier==='low'?216:320),v=o.view;let NX=Math.min(260,Math.ceil((v.xmax-v.xmin+2*MARGIN)/dx));NX+=NX%2;let NZ=Math.min(360,Math.ceil((v.zmax-v.zmin+2*MARGIN)/dx));NZ+=NZ%2;const NXC=NX>>1,NZC=NZ>>1,dxc=dx*2,X0=.5*(v.xmin+v.xmax)-NX*dx/2,Z0=.5*(v.zmin+v.zmax)-NZ*dx/2,pad=Math.max(.7,Math.min(1,87/(o.pxPerWu||87)));
 // RGBA32F·32F 필터는 어디에도 안 써요(selfTest가 16F 렌더·필터·읽기를 미리 확인)
 const rtO={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping,depthBuffer:false,stencilBuffer:false,generateMipmaps:false};
 const V=[new THREE.WebGLRenderTarget(NXC,NZC,rtO),new THREE.WebGLRenderTarget(NXC,NZC,rtO)]; // rg 속도, b 두께 변화, a 손가락 닿은 정도
 const M=[new THREE.WebGLRenderTarget(NX,NZ,{...rtO,count:2}),new THREE.WebGLRenderTarget(NX,NZ,{...rtO,count:2})]; // 0: rg D, ba 탄성 닻 A / 1: r 표시용 e
 const C=new THREE.WebGLRenderTarget(NX,NZ,{...rtO,count:3}); // 그리기용으로 미리 계산한 값
 const cam=new THREE.Camera(),geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const mesh=new THREE.Mesh(geo);mesh.frustumCulled=false;const sc=new THREE.Scene();sc.add(mesh);sc.matrixWorldAutoUpdate=false;cam.matrixWorldAutoUpdate=false;
 const com={uFine:{value:new THREE.Vector2(NX,NZ)},uCoarse:{value:new THREE.Vector2(NXC,NZC)},uOrg:{value:new THREE.Vector2(X0,Z0)},dx:{value:dx},dxc:{value:dxc},dt:{value:dt},h0:{value:h0}};
 const uFv4=[],uFv2=[];for(let i=0;i<5;i++){uFv4.push(new THREE.Vector4());uFv2.push(new THREE.Vector2())}
 const mat=(fs,u)=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:VS.replace('#version 300 es\n',''),fragmentShader:fs.replace('#version 300 es\n',''),uniforms:Object.assign({},com,u),depthTest:false,depthWrite:false,blending:THREE.NoBlending});
 const dataTex=(d,w,h,wrap)=>{const t=new THREE.DataTexture(d,w,h,THREE.RGBAFormat,THREE.UnsignedByteType);t.minFilter=t.magFilter=THREE.LinearFilter;t.wrapS=t.wrapT=wrap;t.needsUpdate=true;return t};
 const tMat=dataTex(relief.rgba,RW,RH,THREE.MirroredRepeatWrapping),tNoise=dataTex(bakeCache.noise,256,256,THREE.RepeatWrapping);
 const uV={tV:{value:null},tM:{value:null},uPad:{value:pad},uF:{value:uFv4},uFv:{value:uFv2},c2:{value:F.c2},Kf:{value:F.Kf},beta:{value:F.beta},nu:{value:F.nu},tau:{value:F.tau},ke:{value:F.ke},kr:{value:F.kr},grip:{value:F.grip},gripF:{value:F.gripF},sA:{value:F.shear},carry:{value:F.carry||9},uBody:{value:F.body}};
 const uT={tV:{value:null},tM:{value:null},aK:{value:Math.exp(-dt/F.tauM)},creepK:{value:1},snap:{value:0},kD:{value:4*.006*dt/(dx*dx)/2.25},sA:{value:F.shear+1.8},sG:{value:.25}}; // kD: 이웃을 1.5칸 떨어져 읽어서 2.25로 나눠요
 const uC={tM:{value:null},tS:{value:null},uF:{value:uFv4},uPad:{value:pad},uS:{value:1},uHeight:{value:F.height},uBody:{value:F.body}};
 const mV=mat(FS_V,uV),mT=mat(FS_T,uT),mC=mat(FS_C,uC);
 const draw=(rt,m,n=1)=>{mesh.material=m;renderer.setRenderTarget(rt);if(rt&&gl.invalidateFramebuffer){const a=[];for(let i=0;i<n;i++)a.push(gl.COLOR_ATTACHMENT0+i);gl.invalidateFramebuffer(gl.FRAMEBUFFER,a)}renderer.render(sc,cam)};
 // 또렷하게 한 번만 구워 8비트에 담고, 원본 텍스처는 GPU에서 내려요(메모리). 그림은 남아 있어서 다시 만들 때 three가 또 올려요
 const tim=o.texture.image||o.image,pw=tim.width,ph=tim.height,rtP=/* 크기는 그리는 그림에서: 물들인 슬라임은 결 계산용 image(결 지도)와 그림이 따로예요 */new THREE.WebGLRenderTarget(pw,ph,{type:THREE.UnsignedByteType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,wrapS:THREE.MirroredRepeatWrapping,wrapT:THREE.MirroredRepeatWrapping,depthBuffer:false,generateMipmaps:false});
 const mB=new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:`precision highp float;in vec3 position;out vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:FS_BAKE.replace('#version 300 es\n',''),uniforms:{tSrc:{value:o.texture},uTexel:{value:new THREE.Vector2(1/pw,1/ph)}},depthTest:false,depthWrite:false,blending:THREE.NoBlending});
 // 작은 색 지도 두 장만 번갈아 써요. 저사양은 더 작게 그려요.
 let dye=null;
 if(o.mixColors){
  const w=tier==='low'?128:192,h=Math.round(w*PIH/PIW),c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');g.filter='blur(2px)';g.drawImage(tim,-2,-2,w+4,h+4);
  const base=new THREE.CanvasTexture(c);base.minFilter=base.magFilter=THREE.LinearFilter;base.generateMipmaps=false;base.wrapS=base.wrapT=THREE.ClampToEdgeWrapping;
  const rt=[new THREE.WebGLRenderTarget(w,h,rtO),new THREE.WebGLRenderTarget(w,h,rtO)];
  const u={tDye:{value:base},tMap:{value:M[0].textures[0]},uImg:{value:new THREE.Vector3(PIW,PIH,PZC)},uOrg:com.uOrg,uLen:{value:new THREE.Vector2(NX*dx,NZ*dx)},uDyeSize:{value:new THREE.Vector2(w,h)},uF:{value:uFv4},uFv:{value:uFv2},uPad:{value:pad},dt:com.dt};
  dye={base,rt,u,mat:mat(FS_DYE,u)};
 }
 {const ac=renderer.autoClear;renderer.autoClear=false;draw(rtP,mB);renderer.setRenderTarget(null);renderer.autoClear=ac;mB.dispose();o.texture.dispose()}
 const clear=list=>{const cc=new THREE.Color();renderer.getClearColor(cc);const ca=renderer.getClearAlpha();renderer.setClearColor(0,0);for(const t of list){renderer.setRenderTarget(t);renderer.clear(true,false,false)}renderer.setRenderTarget(null);renderer.setClearColor(cc,ca)};
 const clearAll=()=>clear([...V,...M,C]);clearAll();
 function resetDye(){if(!dye)return;const a=renderer.autoClear;renderer.autoClear=false;dye.u.tDye.value=dye.base;draw(dye.rt[0],dye.mat);draw(dye.rt[1],dye.mat);renderer.autoClear=a;renderer.setRenderTarget(null)}
 resetDye();
 const fingers=new Map(),slots=[null,null,null,null,null];
  // uF.w: 0 빈 자리, 1+c 쓰는 자리. c는 닿은 정도(누르면 천천히 차고 떼면 천천히 빠져요): 손가락 그늘이 한 번에 켜지고 꺼지면 찍힌 그림처럼 보여요
 function setF(){for(let i=0;i<5;i++){const f=slots[i];if(f){uFv4[i].set(f.px,f.pz,f.d,1+f.c);uFv2[i].set(f.vx,f.vz)}else{uFv4[i].set(0,0,0,0);uFv2[i].set(0,0)}}}
 let state='sleep',acc=0,fT=0,stillN=0,creepAcc=0,creepT=0,creepB=0,creepTick=1,dEst=0,stepN=0,paused=false,umax=0,fresh=false,eco=false,rbSkip=false,mainMat=null;
 // 크리프를 몇 스텝에 한 번 곱할지: half float가 반올림으로 잃지 않을 만큼만 묶어요(butter 10, cloud·glass-sea는 매 스텝)
 const cN=Math.max(1,Math.min(12,Math.ceil(.002/(F.creep*dt)))),cK=Math.exp(-F.creep*cN*dt),pxW=o.pxPerWu||87;
 // 속도 격자를 멈춤 없이 읽어요(파츠·소리·진동용): 읽기 예약 → 다음 프레임부터 끝났는지만 확인
 const PPB=gl.PIXEL_PACK_BUFFER,rbBytes=NXC*NZC*16,cpu=new Float32Array(NXC*NZC*4),ring=[0,1,2].map(()=>{const b=gl.createBuffer();gl.bindBuffer(PPB,b);gl.bufferData(PPB,rbBytes,gl.STREAM_READ);gl.bindBuffer(PPB,null);return{b,fence:null}});let rbI=0;
 function requestRead(){const r=ring[rbI];if(r.fence)return;renderer.setRenderTarget(V[0]);gl.bindBuffer(PPB,r.b);gl.readPixels(0,0,NXC,NZC,gl.RGBA,gl.FLOAT,0);gl.bindBuffer(PPB,null);r.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();renderer.setRenderTarget(null);rbI=(rbI+1)%3}
 function digest(){let m=0;for(let i=0;i<cpu.length;i+=4){const a=cpu[i]*cpu[i]+cpu[i+1]*cpu[i+1];if(a>m)m=a}umax=Math.sqrt(m);fresh=true}
 function pollRead(){for(const r of ring){if(!r.fence)continue;const st=gl.clientWaitSync(r.fence,0,0);if(st===gl.ALREADY_SIGNALED||st===gl.CONDITION_SATISFIED){gl.deleteSync(r.fence);r.fence=null;gl.bindBuffer(PPB,r.b);gl.getBufferSubData(PPB,0,cpu);gl.bindBuffer(PPB,null);digest()}}}
 function syncRead(){renderer.setRenderTarget(V[0]);gl.readPixels(0,0,NXC,NZC,gl.RGBA,gl.FLOAT,cpu);if(T){renderer.setRenderTarget(T.rt[0]);gl.readPixels(0,1,T.n,1,gl.RGBA,gl.FLOAT,T.cpu);T.fresh=true}renderer.setRenderTarget(null);digest()}
 function dropReads(){for(const r of ring)if(r.fence){gl.deleteSync(r.fence);r.fence=null}}
 // 흐름이 멎으면 속도만 0으로. 두께(b)는 남겨 둬요: 지우면 파츠가 눌린 자국·둔덕 위에서 툭 튀어요
 function clearV(){dropReads();clear(V);for(let i=0;i<cpu.length;i+=4)cpu[i]=cpu[i+1]=cpu[i+3]=0;umax=0}
 // al: 이번 프레임에 남은 스텝 중 손가락이 갈 몫. sdt: 스텝 하나에 해당하는 실제 시간(느린 프레임에서도 손가락 속도는 진짜 속도로)
 function stepOnce(al=1,sdt=dt){if(uC.uS.value<1)bakeCreep();for(const [id,f] of fingers){if(f.lift){f.d*=Math.exp(-dt/F.liftT);f.c*=Math.exp(-2*dt/F.liftT);f.vx=f.vz=0;if(f.d<.02){slots[f.slot]=null;fingers.delete(id)}continue}
   const tx=f.px+(f.x-f.px)*al,tz=f.pz+(f.z-f.pz)*al,rm=Math.hypot(tx-f.px,tz-f.pz)/sdt,rs=rm>VF_MAX?VF_MAX/rm:1,rvx=(tx-f.px)/sdt*rs,rvz=(tz-f.pz)/sdt*rs;f.px=tx;f.pz=tz;const k=1-Math.exp(-dt/F.lag);f.vx+=(rvx-f.vx)*k;f.vz+=(rvz-f.vz)*k;f.t+=dt;const tgt=Math.hypot(f.vx,f.vz)>.3?.8:1;f.sf+=(tgt-f.sf)*(1-Math.exp(-dt/.1));f.c+=(1-f.c)*(1-Math.exp(-dt/F.tauD));f.d=(D0+(F.dmax-D0)*(1-Math.exp(-f.t/F.tauD)))*f.sf}
  setF();const a=renderer.autoClear;renderer.autoClear=false;
  uV.tV.value=V[0].texture;uV.tM.value=M[0].textures[0];draw(V[1],mV,1);V.reverse();
  stepN++;const tick=stepN%cN===0;uT.creepK.value=tick?cK:1;uT.snap.value=tick?1:0;
  uT.tV.value=V[0].texture;uT.tM.value=M[0].textures[0];draw(M[1],mT,2);M.reverse();
  if(dye&&slots.some(f=>f&&!f.lift&&Math.hypot(f.vx,f.vz)>.04)){
   dye.u.tMap.value=M[0].textures[0];dye.u.tDye.value=dye.rt[0].texture;draw(dye.rt[1],dye.mat);dye.rt.reverse();U.tDye.value=dye.rt[0].texture;
  }
  renderer.autoClear=a;renderer.setRenderTarget(null)}
 function compose(){const a=renderer.autoClear;renderer.autoClear=false;uC.tM.value=M[0].textures[0];uC.tS.value=M[0].textures[1];draw(C,mC,3);renderer.autoClear=a;renderer.setRenderTarget(null)}
 // 크리프 상태: 지도는 그대로 두고 표시 배율 uS만 줄여요(되샘플·반올림이 쌓이지 않아요). 다시 만지기 전에 한 번만 지도에 구워요
 // 그리는 간격은 화면에서 CREEP_PX 넘게 움직이지 않을 만큼으로: 몰아서 곱하면 슬라임이 1~2분간 툭툭 움찔했어요
 function bakeCreep(){const a=renderer.autoClear;renderer.autoClear=false;uT.creepK.value=uC.uS.value;uT.aK.value=Math.exp(-creepB/F.tauM);creepB=0;uT.snap.value=1;uT.tV.value=V[0].texture;uT.tM.value=M[0].textures[0];draw(M[1],mT,2);M.reverse();uT.aK.value=Math.exp(-dt/F.tauM);uT.creepK.value=1;uT.snap.value=0;uC.uS.value=1;renderer.autoClear=a;renderer.setRenderTarget(null)}
 function creepPlan(){creepTick=Math.max(1/30,Math.min(4,CREEP_PX/(Math.max(dEst,1e-4)*F.creep*pxW)))}
 function readDmax(){const r=readRT(M[0],0).a;let m=0;for(let i=0;i<r.length;i+=4){const q=r[i]*r[i]+r[i+1]*r[i+1];if(q>m)m=q}return Math.sqrt(m)}
 const U={tC0:{value:C.textures[0]},tC1:{value:C.textures[1]},tC2:{value:C.textures[2]},tPhoto:{value:rtP.texture},tMat:{value:tMat},tNoise:{value:tNoise},uImg:{value:new THREE.Vector3(PIW,PIH,PZC)},uL:{value:new THREE.Vector3(-.42,.75,-.5).normalize()},uL0:{value:new THREE.Vector3(-.42,.75,-.5).normalize()},uGam:{value:new THREE.Vector3(...F.gam)},uBeer:{value:new THREE.Vector3(...F.beer)},uSimOrg:{value:new THREE.Vector2(X0,Z0)},uSimLen:{value:new THREE.Vector2(NX*dx,NZ*dx)},uPhotoN:{value:new THREE.Vector2(pw,ph)},uEco:{value:0},uShow:{value:0},uTilt:{value:0},uGloss:{value:F.gloss},uRough:{value:F.rough},uW:{value:F.w},uLens:{value:F.lens},uSS:{value:F.ss},uFloor:{value:F.floor},uCeil:{value:F.ceil},uAO:{value:F.ao},uWA:{value:F.wA},uWK:{value:.42},uRelief:{value:F.relief},uRmax:{value:relief.rmax},uBody:{value:F.body}};
 if(dye){U.tDye={value:dye.rt[0].texture};U.tDyeBase={value:dye.base};}
 if(o.optics&&globalThis.SlimeOptics){Object.assign(U,globalThis.SlimeOptics.uniforms(THREE,o.optics));U.uCraftQuality.value=tier==='low'?0:1;}
 function readRT(t,idx=0){renderer.setRenderTarget(t);gl.readBuffer(gl.COLOR_ATTACHMENT0+idx);const w=t.width,h=t.height,a=new Float32Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.FLOAT,a);gl.readBuffer(gl.COLOR_ATTACHMENT0);renderer.setRenderTarget(null);return{w,h,a}}
 const texel=(t,idx,i,j)=>{const a=new Float32Array(4);renderer.setRenderTarget(t);gl.readBuffer(gl.COLOR_ATTACHMENT0+idx);gl.readPixels(i,j,1,1,gl.RGBA,gl.FLOAT,a);gl.readBuffer(gl.COLOR_ATTACHMENT0);renderer.setRenderTarget(null);return a};
 // 파츠 따라가기(FS_TRACK): 파츠가 있는 슬라임만 trackInit으로 켜요. 그리기 직전 trackPass 한 번, CPU 쪽 값은 멈춤 없이 2~4프레임 늦게 trackTake로 받아요
 let T=null;
 function trackFree(){if(!T)return;for(const r of T.ring){if(r.fence)gl.deleteSync(r.fence);gl.deleteBuffer(r.b)}T.rt.forEach(t=>t.dispose());T.tex.dispose();T.mat.dispose();T=null}
 function trackInit(pts){trackFree();const n=pts.length>>1,data=new Float32Array(n*4);for(let i=0;i<n;i++){data[i*4]=data[i*4+2]=pts[i*2];data[i*4+1]=data[i*4+3]=pts[i*2+1]}
  const tex=new THREE.DataTexture(data,n,1,THREE.RGBAFormat,THREE.FloatType);tex.minFilter=tex.magFilter=THREE.NearestFilter;tex.needsUpdate=true;
  const ro={...rtO,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter};
  T={n,data,tex,rt:[new THREE.WebGLRenderTarget(n,2,ro),new THREE.WebGLRenderTarget(n,2,ro)],cpu:new Float32Array(n*4),fresh:false,i:0,
   ring:[0,1,2].map(()=>{const b=gl.createBuffer();gl.bindBuffer(PPB,b);gl.bufferData(PPB,n*16,gl.STREAM_READ);gl.bindBuffer(PPB,null);return{b,fence:null}}),
   mat:mat(FS_TRACK,{tPrev:{value:null},tP:{value:tex},tC0:U.tC0,tC1:U.tC1,tC2:U.tC2,uSimOrg:U.uSimOrg,uSimLen:U.uSimLen})};clear(T.rt)}
 function trackPass(){if(!T)return null;const a=renderer.autoClear;renderer.autoClear=false;T.mat.uniforms.tPrev.value=T.rt[0].texture;draw(T.rt[1],T.mat,1);T.rt.reverse();
  if(!paused&&!T.ring[T.i].fence){const r=T.ring[T.i];renderer.setRenderTarget(T.rt[0]);gl.bindBuffer(PPB,r.b);gl.readPixels(0,1,T.n,1,gl.RGBA,gl.FLOAT,0);gl.bindBuffer(PPB,null);r.fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();T.i=(T.i+1)%3}
  renderer.autoClear=a;renderer.setRenderTarget(null);return T.rt[0].texture}
 function trackPoll(){if(!T)return;for(let k=0;k<3;k++){const r=T.ring[(T.i+k)%3];if(!r.fence)continue;const st=gl.clientWaitSync(r.fence,0,0);if(st!==gl.ALREADY_SIGNALED&&st!==gl.CONDITION_SATISFIED)continue;gl.deleteSync(r.fence);r.fence=null;gl.bindBuffer(PPB,r.b);gl.getBufferSubData(PPB,0,T.cpu);gl.bindBuffer(PPB,null);T.fresh=true}} // 오래된 것부터 읽어 제일 새 값이 남아요
 // 새 값이 왔을 때만 돌려줘요: [x-p0, z-p0, 기울기x, 기울기z]×n. q도 같은 값으로 옮겨서 CPU가 파츠를 그 자리에 놓으면 이번 그리기부터 맞아요
 function trackTake(){if(!T||!T.fresh)return null;T.fresh=false;for(let k=0;k<T.n*4;k+=4){T.data[k+2]=T.data[k]+T.cpu[k];T.data[k+3]=T.data[k+1]+T.cpu[k+1]}T.tex.needsUpdate=true;return T.cpu}
 const api={NX,NZ,NXC,NZC,dx,X0,Z0,F,tier,V,M,C,rtP,dye,tMat,tNoise,gl,uV,uT,uC,U,relief,fingers,clearV,dirty:false,trackInit,trackPass,trackTake,trackRT:()=>T&&T.rt[0],
  touch(id,phase,x,z){let f=fingers.get(id);if(phase==='down'){if(uC.uS.value<1)bakeCreep();if(f)slots[f.slot]=null;/* 같은 id가 다시 오면 옛 손가락 자리를 비워요(유령 손가락 방지) */let s=slots.findIndex(q=>!q);/* 빠른 연타는 떼고 있는 손가락 자리를 빌려요. */if(s<0&&F.body){for(const [oldId,old] of fingers){if(old.lift){s=old.slot;fingers.delete(oldId);break}}}if(s<0){fingers.delete(id);return}f={slot:s,x,z,px:x,pz:z,vx:0,vz:0,t:0,d:D0,sf:1,c:0,lift:0};fingers.set(id,f);slots[s]=f;state='active';stillN=0;creepT=0}else if(phase==='move'&&f&&!f.lift){f.x=x;f.z=z}else if(phase==='up'&&f){f.lift=1}},
  step:stepOnce,compose,syncRead,
  // 프레임마다 한 번: 고정 스텝 몇 번을 돌렸는지 돌려줘요. api.dirty면 화면을 다시 그려야 해요
  frame(dtReal){api.dirty=false;if(paused||gl.isContextLost())return 0;pollRead();trackPoll();
   if(state==='active'){fT+=dtReal;acc=Math.min(acc+dtReal,3/60+1e-4);const n=Math.min(3,Math.floor((acc+1e-4)/dt));if(n){const sdt=Math.max(fT/n,1/240);fT=0;for(let i=0;i<n;i++)stepOnce(1/(n-i),sdt)}acc=Math.max(0,acc-n*dt);if(n){compose();if(!eco||(rbSkip=!rbSkip))requestRead();api.dirty=true}
    if(!fingers.size){if(fresh&&umax<.01)stillN++;else if(fresh)stillN=0;fresh=false;if(stillN>=30){clearV();state='creep';creepAcc=0;creepT=0;creepB=0;dEst=readDmax();creepPlan()}}else stillN=0;return n}
   if(state==='creep'){creepAcc+=dtReal;if(creepAcc>=creepTick){const k=Math.exp(-F.creep*creepAcc);creepT+=creepAcc;creepB+=creepAcc;creepAcc=0;uC.uS.value*=k;dEst*=k;for(let i=2;i<cpu.length;i+=4)cpu[i]*=k;creepPlan();compose();api.dirty=true;if(dEst*pxW<CREEP_PX||creepT>9.8/F.creep){uC.uS.value=1;clearAll();cpu.fill(0);state='sleep'}}}
   return 0},
  sampleV(x,z,out){const fx=(x-X0)/dxc-.5,fz=(z-Z0)/dxc-.5,i=Math.max(0,Math.min(NXC-2,fx|0)),j=Math.max(0,Math.min(NZC-2,fz|0)),u=Math.min(1,Math.max(0,fx-i)),v=Math.min(1,Math.max(0,fz-j)),a=(j*NXC+i)*4,b=a+4,c=a+NXC*4,d=c+4,w0=(1-u)*(1-v),w1=u*(1-v),w2=(1-u)*v,w3=u*v;out.ux=cpu[a]*w0+cpu[b]*w1+cpu[c]*w2+cpu[d]*w3;out.uz=cpu[a+1]*w0+cpu[b+1]*w1+cpu[c+1]*w2+cpu[d+1]*w3;out.e=cpu[a+2]*w0+cpu[b+2]*w1+cpu[c+2]*w2+cpu[d+2]*w3;out.o=cpu[a+3]*w0+cpu[b+3]*w1+cpu[c+3]*w2+cpu[d+3]*w3;return out},
  reliefAt(x,z){const W=relief.w,H=relief.h,u=(x/PIW+.5)*W,v=((z-PZC)/PIH+.5)*H,i=Math.max(0,Math.min(W-1,u|0)),j=Math.max(0,Math.min(H-1,v|0));return relief.height[j*W+i]*F.relief},
  mainMaterial(){return mainMat||(mainMat=new THREE.ShaderMaterial({defines:{...(o.optics&&globalThis.SlimeOptics?{CRAFT_OPTICS:1}:{}),...(dye?{COLOR_MIX:1}:{})},uniforms:U,vertexShader:`uniform sampler2D tC2;uniform vec2 uSimOrg,uSimLen;varying vec2 vX;varying vec3 vW;void main(){vX=position.xz;vec3 p=position;p.y+=texture(tC2,(position.xz-uSimOrg)/uSimLen).z;vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying vec2 vX;varying vec3 vW;`+FINAL_FN+`void main(){gl_FragColor=vec4(slimePixel(vX,normalize(cameraPosition-vW)),1.);}`}))},
  setTilt(tx,ty){U.uL.value.set(-.42+tx*.5,.75,-.5+ty*.5).normalize();U.uTilt.value=Math.hypot(tx,ty)>.02?1:0},
  setEco(on){eco=!!on;if(U.uCraftQuality)U.uCraftQuality.value=eco||tier==='low'?0:1;U.uWA.value=eco?0:F.wA;U.uEco.value=eco?1:0},eco:()=>eco, // 저해상도로도 벅차면: 읽기 절반, 잔주름·부드러운 보간 끄기
  covers(q){return q.xmin>=X0&&q.xmax<=X0+NX*dx&&q.zmin>=Z0&&q.zmax<=Z0+NZ*dx},
  state:()=>state,umax:()=>umax,pause(on){paused=!!on},paused:()=>paused,
  reset(){dropReads();uC.uS.value=1;clearAll();fingers.clear();slots.fill(null);setF();resetDye();if(dye)U.tDye.value=dye.rt[0].texture;/* 지난 손가락 값이 합성 패스에 남으면 그 자리만 그늘져요 */cpu.fill(0);umax=0;state='sleep';acc=0;fT=0;stillN=0;fresh=false},
  readAt(x,z){if(uC.uS.value<1)bakeCreep();const i=Math.max(0,Math.min(NX-1,Math.floor((x-X0)/dx))),j=Math.max(0,Math.min(NZ-1,Math.floor((z-Z0)/dx))),m=texel(M[0],0,i,j),s=texel(M[0],1,i,j),w=texel(V[0],0,i>>1,j>>1);return{D:[m[0],m[1]],A:[m[2],m[3]],e:s[0],u:[w[0],w[1]],o:w[3]}},
  readRT,
  stats(){if(uC.uS.value<1)bakeCreep();const m=readRT(M[0],0),s=readRT(M[0],1),vv=readRT(V[0],0);let emin=9,emax=-9,mass=0,dm=0,nan=0;for(let i=0;i<s.a.length;i+=4){const e=s.a[i];emin=Math.min(emin,e);emax=Math.max(emax,e);mass+=e;dm=Math.max(dm,Math.hypot(m.a[i],m.a[i+1]))}let um=0;for(let i=0;i<vv.a.length;i+=4){um=Math.max(um,Math.hypot(vv.a[i],vv.a[i+1]));if(!(vv.a[i]===vv.a[i]))nan++}for(let i=0;i<m.a.length;i++)if(!(m.a[i]===m.a[i]))nan++;return{emin:+emin.toFixed(4),emax:+emax.toFixed(4),mass:+(mass*dx*dx).toFixed(5),Dmax:+dm.toFixed(3),umax:+um.toFixed(3),nan,state}},
  // 사진과 제작 젤 모두 합성까지 재서 단계를 골라요. 실패하면 옛 방식으로 가요.
  bench(cx,cz){const px=new Float32Array(4),rd=()=>{renderer.setRenderTarget(V[0]);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);renderer.setRenderTarget(null)};api.touch(0,'down',cx,cz);for(let i=0;i<5;i++)stepOnce();compose();rd();/* 준비에 합성 패스까지: 셰이더 첫 컴파일이 측정에 끼면 15배 넘게 부풀어요(M6 2.9ms vs 0.2ms) */const t0=performance.now();for(let i=0;i<20;i++){api.touch(0,'move',cx+.5*Math.sin(i*.3),cz+.5*Math.cos(i*.3));stepOnce();if(F.body||o.optics)compose()}if(!F.body&&!o.optics)compose();rd();const ms=(performance.now()-t0)/20,s=api.stats();api.reset();return{ms,emin:s.emin,nan:s.nan}},
  dispose(){dropReads();trackFree();if(dye){dye.rt.forEach(t=>t.dispose());dye.base.dispose();dye.mat.dispose()}for(const t of [...V,...M,C,rtP])t.dispose();tMat.dispose();tNoise.dispose();for(const m of [mV,mT,mC])m.dispose();if(mainMat)mainMat.dispose();geo.dispose();for(const r of ring)gl.deleteBuffer(r.b)},
 };return api}
export function selfTest(THREE,renderer){try{const gl=renderer.getContext();for(let i=0;i<8&&gl.getError();i++);/* 앞서 쌓인 오류는 시험 결과가 아니에요 */if(typeof WebGL2RenderingContext==='undefined'||!(gl instanceof WebGL2RenderingContext))return 'webgl2';if(!(renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float')))return 'ext';if(gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS)<4||gl.getParameter(gl.MAX_DRAW_BUFFERS)<3)return 'limits';
 const o={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,generateMipmaps:false};const rt=new THREE.WebGLRenderTarget(2,1,{...o,count:3}),rt2=new THREE.WebGLRenderTarget(1,1,o);
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));const mesh=new THREE.Mesh(geo);mesh.frustumCulled=false;const sc=new THREE.Scene();sc.add(mesh);const cam=new THREE.Camera();
 const raw=(fs,u)=>new THREE.RawShaderMaterial({glslVersion:THREE.GLSL3,vertexShader:'precision highp float;in vec3 position;void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;precision highp sampler2D;'+fs,uniforms:u,depthTest:false,depthWrite:false,blending:THREE.NoBlending});
 const m1=raw('layout(location=0) out vec4 a;layout(location=1) out vec4 b;layout(location=2) out vec4 c;void main(){float t=gl_FragCoord.x<1.?0.:1.;a=vec4(-1.5,.0625,t,3.25);b=vec4(.5,-.25,t,1.);c=vec4(-.00390625,2.,t,1.);}',{});
 const m2=raw('uniform sampler2D t;layout(location=0) out vec4 a;void main(){a=texture(t,vec2(.5,.5));}',{t:{value:rt.textures[0]}});
 const ac=renderer.autoClear;renderer.autoClear=false;let res='ok';mesh.material=m1;renderer.setRenderTarget(rt);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)res='fbo';renderer.render(sc,cam);
 const px=new Float32Array(8);const near=(v,w)=>Math.abs(v-w)<1e-3;for(const [i,e] of [[0,[-1.5,.0625,0,3.25]],[1,[.5,-.25,0,1]],[2,[-.00390625,2,0,1]]]){gl.readBuffer(gl.COLOR_ATTACHMENT0+i);gl.readPixels(0,0,2,1,gl.RGBA,gl.FLOAT,px);if(!(near(px[0],e[0])&&near(px[1],e[1])&&near(px[2],0)&&near(px[6],1)))res='value'+i}gl.readBuffer(gl.COLOR_ATTACHMENT0);
 mesh.material=m2;renderer.setRenderTarget(rt2);renderer.render(sc,cam);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,px);if(!near(px[2],.5))res='linear';if(gl.getError()!==gl.NO_ERROR)res='glerror';
 renderer.setRenderTarget(null);renderer.autoClear=ac;rt.dispose();rt2.dispose();m1.dispose();m2.dispose();geo.dispose();return res}catch(e){return 'throw '+e}}
function bakeRelief(im,W,H,sep,PIW){const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,W,H);const d=g.getImageData(0,0,W,H).data,n=W*H,L=new Float32Array(n);
 // 로그 밝기에서 색마다 평균을 빼요: 색 띠를 굴곡으로 착각하지 않게(sep)
 const tot=new Float64Array(256),cnt=new Float64Array(256),idx=new Uint16Array(n);let mean=0;for(let i=0;i<n;i++){const r=d[i*4]/255,gg=d[i*4+1]/255,b=d[i*4+2]/255,l=Math.log(Math.max(.02,r*.3+gg*.55+b*.15)),s=r+gg+b+1e-4;const cr=Math.min(15,Math.floor(r/s*15.99/.8)),cg=Math.min(15,Math.floor(gg/s*15.99/.8)),k=cg*16+cr;idx[i]=k;tot[k]+=l;cnt[k]++;mean+=l;L[i]=l}mean/=n;for(let i=0;i<n;i++)L[i]-=sep*(tot[idx[i]]/Math.max(1,cnt[idx[i]])-mean);
 const blur=(a,r)=>{if(r<1)return a.slice();const t=new Float32Array(n),o=new Float32Array(n);const R=Math.round(r),w=2*R+1;for(let y=0;y<H;y++){let s=0;for(let x=-R;x<=R;x++)s+=a[y*W+Math.min(W-1,Math.abs(x))];for(let x=0;x<W;x++){t[y*W+x]=s/w;const xo=Math.min(W-1,Math.abs(x-R)),xn=Math.min(W-1,x+R+1);s+=a[y*W+xn]-a[y*W+xo]}}for(let x=0;x<W;x++){let s=0;for(let y=-R;y<=R;y++)s+=t[Math.min(H-1,Math.abs(y))*W+x];for(let y=0;y<H;y++){o[y*W+x]=s/w;const yo=Math.min(H-1,Math.abs(y-R)),yn=Math.min(H-1,y+R+1);s+=t[yn*W+x]-t[yo*W+x]}}return o};
 const P=[blur(L,1)];const rad=[1,2,4,8,16,32];for(let k=1;k<6;k++){P.push(blur(blur(P[k-1],rad[k]/1.5),rad[k]/1.5))}
 const wt=[.2,.45,.8,1.1,1.2],R=new Float32Array(n);for(let k=0;k<5;k++)for(let i=0;i<n;i++)R[i]+=wt[k]*(P[k][i]-P[k+1][i]);let m=0,v=0;for(let i=0;i<n;i++)m+=R[i];m/=n;for(let i=0;i<n;i++){R[i]-=m;v+=R[i]*R[i]}const st=Math.sqrt(v/n)+1e-5;for(let i=0;i<n;i++)R[i]*=.055/st;
 const tw=PIW/W,rmax=1.6,out=new Uint8Array(n*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,xl=y*W+Math.max(0,x-1),xr=y*W+Math.min(W-1,x+1),yu=Math.max(0,y-1)*W+x,yd=Math.min(H-1,y+1)*W+x,sx=(R[xr]-R[xl])/(2*tw),sz=(R[yd]-R[yu])/(2*tw);out[i*4]=Math.max(0,Math.min(255,(sx/rmax*.5+.5)*255));out[i*4+1]=Math.max(0,Math.min(255,(sz/rmax*.5+.5)*255));out[i*4+2]=Math.max(0,Math.min(255,(R[i]*2+.5)*255));out[i*4+3]=255}
 return{rgba:out,rmax,height:R}}
function bakeNoise(N){let seed=12345;const Rn=()=>(seed=(seed*1664525+1013904223)>>>0)/4294967296;const a=new Float32Array(N*N);for(let i=0;i<N*N;i++)a[i]=Rn()-.5;
 const blur=(s,r)=>{const t=new Float32Array(N*N),o=new Float32Array(N*N),k=[];let sum=0;for(let i=-r*3;i<=r*3;i++){const v=Math.exp(-i*i/(2*r*r));k.push(v);sum+=v}for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(let i=0;i<k.length;i++)v+=k[i]*s[y*N+((x+i-r*3+N*2)%N)];t[y*N+x]=v/sum}for(let y=0;y<N;y++)for(let x=0;x<N;x++){let v=0;for(let i=0;i<k.length;i++)v+=k[i]*t[((y+i-r*3+N*2)%N)*N+x];o[y*N+x]=v/sum}return o};
 const b1=blur(a,3),b2=blur(a,7);const h=new Float32Array(N*N);let mx=0;for(let i=0;i<N*N;i++){h[i]=b1[i]-b2[i];mx=Math.max(mx,Math.abs(h[i]))}for(let i=0;i<N*N;i++)h[i]/=mx;const out=new Uint8Array(N*N*4);let sm=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const sx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],sy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x];sm=Math.max(sm,Math.abs(sx),Math.abs(sy))}for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,sx=h[y*N+(x+1)%N]-h[y*N+(x+N-1)%N],sy=h[((y+1)%N)*N+x]-h[((y+N-1)%N)*N+x];out[i]=(sx/sm*.5+.5)*255;out[i+1]=(sy/sm*.5+.5)*255;out[i+2]=(h[y*N+x]*.5+.5)*255;out[i+3]=255}return out}
