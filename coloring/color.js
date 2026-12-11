'use strict';
(function(){
var $=function(i){return document.getElementById(i)},N=1280,LN=2048,T=512,TM=511,NN=N*N;
var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var LS=function(k,v){try{if(v===undefined)return localStorage.getItem('color_'+k);localStorage.setItem('color_'+k,v)}catch(e){return null}};
function cv(w,h){var c=document.createElement('canvas');c.width=w;c.height=h||w;return c}
function clamp(v,a,b){return v<a?a:v>b?b:v}
function ss(a,b,v){v=(v-a)/(b-a);if(v<=0)return 0;if(v>=1)return 1;return v*v*(3-2*v)}

/* ───── 재료 결(이어 붙는 512 무늬) ───── */
var seed=7;function rnd(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
function vnoise(cell,out,amp){var g=T/cell|0,L=new Float32Array(g*g),i,x,y;for(i=0;i<g*g;i++)L[i]=rnd();
  for(y=0;y<T;y++){var fy=y/cell,y0=fy|0,ty=fy-y0;ty=ty*ty*(3-2*ty);var a=(y0%g)*g,b=((y0+1)%g)*g;
    for(x=0;x<T;x++){var fx=x/cell,x0=fx|0,tx=fx-x0;tx=tx*tx*(3-2*tx);var x1=(x0+1)%g;x0%=g;
      var p=L[a+x0]+(L[a+x1]-L[a+x0])*tx,q=L[b+x0]+(L[b+x1]-L[b+x0])*tx;out[y*T+x]+=amp*(p+(q-p)*ty)}}}
function even(a){/* 0~1 고르게 */var lo=1e9,hi=-1e9,i;for(i=0;i<a.length;i++){if(a[i]<lo)lo=a[i];if(a[i]>hi)hi=a[i]}
  var H=new Float32Array(4097);for(i=0;i<a.length;i++)H[(a[i]-lo)/(hi-lo)*4095|0]++;var s=0;for(i=0;i<4097;i++){s+=H[i];H[i]=s/a.length}
  for(i=0;i<a.length;i++)a[i]=H[(a[i]-lo)/(hi-lo)*4095|0];return a}
var tooth=new Float32Array(T*T),lf=new Float32Array(T*T),wn=new Float32Array(T*T),streak=new Float32Array(1024),i;
vnoise(2,tooth,.75);vnoise(4,tooth,1);vnoise(8,tooth,.55);even(tooth);
vnoise(128,lf,1);vnoise(64,lf,.8);vnoise(32,lf,.45);vnoise(16,lf,.3);vnoise(8,lf,.16);even(lf);
for(i=0;i<T*T;i++)wn[i]=rnd();
for(i=0;i<1024;i++)streak[i]=rnd();for(i=0;i<1024;i++)streak[i]=clamp((streak[i]+streak[(i+1)&1023])*.5*1.5-.25,0,1);
var paperTile=(function(){var c=cv(T),g=c.getContext('2d'),im=g.createImageData(T,T),d=im.data;
  for(var y=0;y<T;y++)for(var x=0;x<T;x++){var k=y*T+x,e=tooth[((y+1)&TM)*T+((x+1)&TM)]-tooth[((y-1)&TM)*T+((x-1)&TM)],s=e*9+(lf[k]-.5)*3-(tooth[k]<.06?5:0);
    d[k*4]=252+s;d[k*4+1]=249+s;d[k*4+2]=243+s;d[k*4+3]=255}
  g.putImageData(im,0,0);return c})();

/* ───── 색 ───── */
var COL=[
'#fff0f4','#ffc2d4','#ff7fa6','#d63a6f','#ffe3e0','#ff9d94','#f4564e','#a8232c',
'#ffe6d2','#ffbd87','#ff8f3d','#c65a14','#fff3c9','#ffe07a','#ffc62e','#c98a0c',
'#f2fbd0','#cfe97a','#9ccb3b','#5f8a1f','#dcf7e0','#93dfa4','#3fb86b','#1c7444',
'#d6f6f2','#83dcd3','#2bb3ad','#12706f','#dbeffd','#94cdf5','#3d9be6','#1c5fa8',
'#e2e4ff','#a9aef7','#6a6fe3','#3b3a9c','#f0e1ff','#cfa6f5','#9d60db','#622a9c',
'#ffe1fa','#f9a6e4','#ea5bc0','#9c2380','#f7e8da','#d9ad83','#9a6440','#4a2c1f'];
/* 회색·검정·하양은 마지막 두 색상 줄 대신 갈색 줄 뒤로: 48칸 = 12색상×4단계 */
COL[0]='#ffffff';COL[4]='#b9b4bd';COL[8]='#6d6873';COL[12]='#2a2430';
(function(){/* 첫 줄: 하양·회색·검정 단계, 나머지는 색상순 */var g=['#ffffff','#b9b4bd','#6d6873','#2a2430'];var rest=['#ffc2d4','#ff7fa6','#f03d7c','#a81f55','#ffb3a8','#f4564e','#c92a35','#7d1420','#ffd0a3','#ff9d4d','#e8731f','#9a4510'];
  COL=g.concat(rest,COL.slice(12).map(function(c,i){return i===0?'#fff3c9':c}))})();
COL=COL.slice(0,48);
function hex(h){var n=parseInt(h.slice(1),16);return [n>>16,n>>8&255,n&255]}
var cr=0,cg=0,cb=0;
var HEART=['0110110','1111111','1111111','0111110','0011100','0001000'];
function two(a,b){a=hex(a);b=hex(b);return function(on){var c=on?b:a;cr=c[0];cg=c[1];cb=c[2]}}
function pearl(list,f){list=list.map(hex);var n=list.length;return function(x,y){var k=((y&TM)<<9)|(x&TM),u=((x*.8+y)*f+lf[k]*1.5)%n;if(u<0)u+=n;var a=u|0,t=u-a;t=t*t*(3-2*t);var p=list[a],q=list[(a+1)%n],w=wn[k],s=(w>.965?46:w<.05?-14:(w-.5)*14)+(lf[k]-.5)*18;
  cr=clamp(p[0]+(q[0]-p[0])*t+s,0,255);cg=clamp(p[1]+(q[1]-p[1])*t+s,0,255);cb=clamp(p[2]+(q[2]-p[2])*t+s,0,255)}}
var w1=two('#ff9cc8','#fff5fa'),w2=two('#a5e3d8','#f4fffb'),w3=two('#e4d2ff','#b48cf0'),w4=two('#ffe680','#ff6fa8');
var SP=[
 {id:'s0',name:'물방울',fn:function(x,y){var r=y/22|0,xx=(x+(r&1?11:0))%22-11,yy=y%22-11;w1(xx*xx+yy*yy<36)}},
 {id:'s1',name:'줄무늬',fn:function(x,y){w2((x+y)%28<13)}},
 {id:'s2',name:'체크',fn:function(x,y){var a=x%40<20,b=y%40<20;if(a&&b){cr=176;cg=136;cb=238}else if(a||b){cr=208;cg=182;cb=250}else{cr=244;cg=236;cb=255}}},
 {id:'s3',name:'하트',fn:function(x,y){var r=y/30|0,u=((x+(r&1?18:0))%36)/3|0,v=(y%30)/3|0;w4(v>1&&v<8&&u>2&&u<10&&HEART[v-2][u-3]==='1')}},
 {id:'s4',name:'분홍 펄',pearl:1,fn:pearl(['#ff9fc9','#ffd9ea','#f7a8e0','#ffc4cf'],.006)},
 {id:'s5',name:'금 펄',pearl:1,fn:pearl(['#d9a441','#fff0b8','#c8892a','#f6d67c'],.007)},
 {id:'s6',name:'은 펄',pearl:1,fn:pearl(['#a9b3c6','#f6f9ff','#8e98ad','#dde3f0'],.007)},
 {id:'s7',name:'오로라 펄',pearl:1,fn:pearl(['#a6f0ff','#c9b4ff','#ffb3e6','#ffe9a8','#b5ffd4'],.0065)}];
function makeCol(id){if(id[0]==='s'){var s=SP[+id.slice(1)];return {id:id,fn:s.fn,pearl:s.pearl,hex:id==='s0'?'#ff9cc8':id==='s1'?'#8fd8cb':id==='s2'?'#c4a3f5':id==='s3'?'#ffd84d':id==='s4'?'#ffb0d2':id==='s5'?'#e0b04e':id==='s6'?'#c3cbdb':'#c9c4ff'}}var h=hex(id);return {id:id,r:h[0],g:h[1],b:h[2],hex:id}}
function swBg(id){if(id[0]!=='s')return id;var c=cv(64),g=c.getContext('2d'),im=g.createImageData(64,64),f=SP[+id.slice(1)].fn,k=id>'s3'?5:1.2;for(var y=0;y<64;y++)for(var x=0;x<64;x++){f(Math.round(x*k),Math.round(y*k));var p=(y*64+x)*4;im.data[p]=cr;im.data[p+1]=cg;im.data[p+2]=cb;im.data[p+3]=255}g.putImageData(im,0,0);return 'url('+c.toDataURL()+')'}

/* ───── 도구 ───── */
var TOOLS=[['crayon','크레용',[12,20,33],.22],['pencil','색연필',[5,9,15],.28],['marker','마커',[13,22,38],.14],['water','수채',[22,36,60],.2],['gel','젤펜',[6,10,16],.2],['fill','채우기',[0,0,0],1],['erase','지우개',[14,26,46],.2]];
var TI={};TOOLS.forEach(function(t){TI[t[0]]=t});
var tool=LS('tool')||'crayon',size=+(LS('size')||1),color=LS('color')||'#ff7fa6',lock=LS('lock')!=='0',sound=LS('snd')!=='0'&&CL.appSound(),recent=[];
try{recent=JSON.parse(LS('recent')||'[]')}catch(e){}
if(!TI[tool])tool='crayon';

/* ───── 판 ───── */
var paint=$('paint'),pg,line=$('line'),lg,fx=$('fx'),fg=fx.getContext('2d');
var img,pix,base,p32,b32,cov,pb,age,label,nReg=0,sparks=[],undoS=[],redoS=[],page=null,ready=false;
function alloc(){if(img)return;paint.width=paint.height=N;line.width=line.height=LN;pg=paint.getContext('2d');lg=line.getContext('2d');
  img=pg.createImageData(N,N);pix=img.data;base=new Uint8ClampedArray(NN*4);p32=new Uint32Array(pix.buffer);b32=new Uint32Array(base.buffer);cov=new Float32Array(NN);pb=new Float32Array(NN);age=new Int32Array(NN);label=new Int32Array(NN);
  ['under','over'].forEach(function(k){$(k).style.width=$(k).style.height=N+'px'});
  $('under').style.backgroundImage='url('+paperTile.toDataURL()+')';$('under').style.backgroundSize=T+'px'}

/* 칸 나누기: 선=벽, 작은 틈 막기 */
function regions(src){/* src: N×N 그림 */var c=cv(N),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,N,N);g.imageSmoothingQuality='high';g.drawImage(src,0,0,N,N);
  var d=g.getImageData(0,0,N,N).data,wall=new Uint8Array(NN),i,x,y,k;
  for(i=0;i<NN;i++)wall[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)<150?1:0;
  var R=2,tmp=new Uint8Array(NN),fat=new Uint8Array(NN);
  for(y=0;y<N;y++)for(x=0;x<N;x++){i=y*N+x;if(wall[i])for(k=-R;k<=R;k++)if(x+k>=0&&x+k<N)tmp[i+k]=1}
  for(y=0;y<N;y++)for(x=0;x<N;x++){i=y*N+x;if(tmp[i])for(k=-R;k<=R;k++)if(y+k>=0&&y+k<N)fat[i+k*N]=1}
  label.fill(0);var q=new Int32Array(NN),n=0;
  function flood(mask){for(var s=0;s<NN;s++){if(mask[s]||label[s])continue;var h=0,t=0;n++;label[s]=n;q[t++]=s;while(h<t){var p=q[h++],px=p%N;
    if(px>0&&!mask[p-1]&&!label[p-1]){label[p-1]=n;q[t++]=p-1}if(px<N-1&&!mask[p+1]&&!label[p+1]){label[p+1]=n;q[t++]=p+1}
    if(p>=N&&!mask[p-N]&&!label[p-N]){label[p-N]=n;q[t++]=p-N}if(p<NN-N&&!mask[p+N]&&!label[p+N]){label[p+N]=n;q[t++]=p+N}}}}
  function grow(mask,max){var h=0,t=0,s;for(s=0;s<NN;s++)if(label[s])q[t++]=s;var lim=t,step=0;while(h<t&&step<max){for(;h<lim;h++){var p=q[h],l=label[p],px=p%N;
    if(px>0&&!label[p-1]&&!(mask&&mask[p-1])){label[p-1]=l;q[t++]=p-1}if(px<N-1&&!label[p+1]&&!(mask&&mask[p+1])){label[p+1]=l;q[t++]=p+1}
    if(p>=N&&!label[p-N]&&!(mask&&mask[p-N])){label[p-N]=l;q[t++]=p-N}if(p<NN-N&&!label[p+N]&&!(mask&&mask[p+N])){label[p+N]=l;q[t++]=p+N}}lim=t;step++}}
  flood(fat);grow(wall,R+3);flood(wall);var cnt=new Int32Array(n+1);for(i=0;i<NN;i++)cnt[label[i]]++;for(i=0;i<NN;i++)if(cnt[label[i]]<60)label[i]=0;grow(null,1e9);nReg=0;for(i=1;i<=n;i++)if(cnt[i]>=60)nReg++}
function inkLine(src){lg.globalCompositeOperation='source-over';lg.clearRect(0,0,LN,LN);var c=cv(LN),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#fff';g.fillRect(0,0,LN,LN);g.imageSmoothingQuality='high';g.drawImage(src,0,0,LN,LN);
  var im=g.getImageData(0,0,LN,LN),d=im.data;for(var i=0;i<d.length;i+=4){var l=(d[i]*.3+d[i+1]*.59+d[i+2]*.11)/255,a=ss(.78,.34,l)||0;a=l>=.78?0:l<=.34?1:1-ss(.34,.78,l);d[i]=46;d[i+1]=30;d[i+2]=44;d[i+3]=a*255}
  lg.putImageData(im,0,0)}

/* ───── 획 ───── */
var st=null;
function newStroke(x,y){var t=TI[tool],c=makeCol(color);return {tool:tool,c:c,r:t[2][size]/Math.pow(Math.max(1,view.s/view.min),.4),sp:t[3],lab:lock?label[clamp(y|0,0,N-1)*N+clamp(x|0,0,N-1)]:0,n:0,x0:N,y0:N,x1:0,y1:0,d:null,pts:[],dist:0,left:0,seed:Math.random()*511|0,new:[],wet:[],t:performance.now(),lx:x,ly:y}}
function mark(x,y,r){var a=Math.max(0,Math.floor(x-r-1)),b=Math.max(0,Math.floor(y-r-1)),c=Math.min(N-1,Math.ceil(x+r+1)),e=Math.min(N-1,Math.ceil(y+r+1));
  if(a<st.x0)st.x0=a;if(b<st.y0)st.y0=b;if(c>st.x1)st.x1=c;if(e>st.y1)st.y1=e;
  if(!st.d)st.d=[a,b,c,e];else{if(a<st.d[0])st.d[0]=a;if(b<st.d[1])st.d[1]=b;if(c>st.d[2])st.d[2]=c;if(e>st.d[3])st.d[3]=e}}
function dab(x,y,dx,dy,pr,grow){var r=st.r*(grow||1),R=r*(st.tool==='water'?1.2:1),x0=Math.max(0,Math.floor(x-R)),x1=Math.min(N-1,Math.ceil(x+R)),y0=Math.max(0,Math.floor(y-R)),y1=Math.min(N-1,Math.ceil(y+R)),L=st.lab,tl=st.tool,n=++st.n,gap=8,ir=1/r,px,py,i,d,u,v,k;
  if(x1<x0||y1<y0)return;mark(x,y,R);
  for(py=y0;py<=y1;py++){var vy=py-y;for(px=x0;px<=x1;px++){i=py*N+px;if(L&&label[i]!==L)continue;var vx=px-x;d=vx*vx+vy*vy;if(d>R*R)continue;
    if(tl==='crayon'){d=Math.sqrt(d)*ir;u=streak[((vx*-dy+vy*dx)*.55+st.seed+512)&1023];v=(1-d)*2.6;if(v>1)v=1;cov[i]+=(1-cov[i])*v*pr*.23*(.35+1.15*u)}
    else if(tl==='pencil'){d=Math.sqrt(d)*ir;u=streak[((vx*-dy+vy*dx)*1.1+st.seed+512)&1023];v=(1-d)*1.7;if(v>1)v=1;cov[i]+=(1-cov[i])*v*pr*.2*(.5+u)}
    else if(tl==='marker'){v=r-Math.sqrt(d);if(v<=0)continue;if(v>1.6)v=1;else v/=1.6;u=streak[((vx*-dy+vy*dx)*.5+st.seed+512)&1023];v*=.88+.12*u;if(n-age[i]>gap&&age[i]){pb[i]=cov[i]}age[i]=n;k=pb[i]+v;if(k>cov[i]&&k<4)cov[i]=k}
    else if(tl==='water'){k=((py&TM)<<9)|(px&TM);d=Math.sqrt(d)*ir+(lf[((py*3&TM)<<9)|(px*3&TM)]-.5)*.34+(tooth[k]-.5)*.05;v=(1-d)*(grow?1.4:1.9);if(v>1)v=1;if(v>cov[i])cov[i]=v}
    else if(tl==='gel'){v=Math.sqrt(1-d*ir*ir);if(v>cov[i])cov[i]=v}
    else{v=(r-Math.sqrt(d))*.35;if(v>1)v=1;if(v>cov[i])cov[i]=v}}}
  if(tl==='gel'){st.acc=(st.acc||0)+r*r*st.sp*2/46;while(st.acc>1){st.acc--;spark(x,y,r*.82,0)}}
  else if(st.c.pearl&&tl!=='erase'){st.acc=(st.acc||0)+r*r*st.sp*2/520;while(st.acc>1){st.acc--;spark(x,y,r*.8,1)}}
  if(tl==='water'&&!grow)st.wet.push(x,y,0,performance.now());}
function spark(x,y,r,kind){if(sparks.length+st.new.length>4200)return;var a=Math.random()*6.283,d=Math.sqrt(Math.random())*r,sx=x+Math.cos(a)*d,sy=y+Math.sin(a)*d;if(sx<0||sy<0||sx>=N||sy>=N)return;if(st.lab&&label[(sy|0)*N+(sx|0)]!==st.lab)return;
  st.new.push({x:sx,y:sy,p:Math.random()*6.283,s:(kind?.7:.55)+Math.random()*Math.random()*1.1,c:Math.random()*4|0,f:Math.random()<.14?1:0})}
/* 칠 계산: 원래 그림(base) 위에 이 획의 양(cov)을 얹는다 */
function comp(X0,Y0,X1,Y1){var tl=st.tool,c=st.c,fn=c.fn,x,y,i,k,v,a,m,s,r,g,b;if(tl==='gel'){X0=Math.max(1,X0);Y0=Math.max(1,Y0);X1=Math.min(N-2,X1);Y1=Math.min(N-2,Y1)}
  for(y=Y0;y<=Y1;y++)for(x=X0;x<=X1;x++){i=y*N+x;v=cov[i];if(v<=.003)continue;k=((y&TM)<<9)|(x&TM);a=0;m=0;s=0;var o=i*4,ba=base[o+3]/255;
    if(tl==='erase'){pix[o]=base[o];pix[o+1]=base[o+1];pix[o+2]=base[o+2];pix[o+3]=base[o+3]*(1-v);continue}
    if(tl==='crayon'){var t=tooth[k]*.72+wn[(k+st.seed*97)&262143]*.2+.02;a=ss(t-.16,t+.2,v*1.0)*.95;m=.12;s=(tooth[k]-.5)*-20+(wn[k]-.5)*16+(v>.8?(v-.8)*-30:0)}
    else if(tl==='pencil'){t=1-tooth[k]*.8-.06+wn[(k+st.seed*97)&262143]*.14-.06;a=ss(t-.4,t+.34,v*1.1)*(.34+.62*v);m=.4;s=(wn[k]-.5)*14}
    else if(tl==='marker'){a=1-Math.pow(.5,v);a*=.97+(lf[k]-.5)*.12-(tooth[k]<.1?.05:0);m=.6;if(v<1)s=-8*(1-v)}
    else if(tl==='water'){var rim=1-ss(.06,.5,v),sh=ss(.015,.1,v);a=sh*clamp(.3+.42*rim*rim+(lf[(k+71*T+33)&262143]-.5)*.4+(.5-tooth[k])*.16,.1,.92);m=.45;s=rim*-12}
    else{var nx=(cov[i+1]-cov[i-1]),ny=(cov[i+N]-cov[i-N]),w=wn[k];a=ss(0,.3,v)*.97;s=(nx+ny)*95+(v>.93?16:0);if(w>.9)s+=70;else if(w<.1)s-=34;else s+=(w-.5)*26}
    if(a<=0)continue;if(fn){fn(x,y);r=cr;g=cg;b=cb}else{r=c.r;g=c.g;b=c.b}
    r+=s;g+=s;b+=s;r=r<0?0:r>255?255:r;g=g<0?0:g>255?255:g;b=b<0?0:b>255?255:b;
    put(o,r,g,b,a,m,ba)}}
function put(o,r,g,b,a,m,ba){if(ba>0&&m>0){var q=m*ba;r=r*(1-q)+r*base[o]/255*q;g=g*(1-q)+g*base[o+1]/255*q;b=b*(1-q)+b*base[o+2]/255*q}
  var rest=ba*(1-a),oa=a+rest;pix[o]=(r*a+base[o]*rest)/oa;pix[o+1]=(g*a+base[o+1]*rest)/oa;pix[o+2]=(b*a+base[o+2]*rest)/oa;pix[o+3]=oa*255}
function show(d){pg.putImageData(img,0,0,d[0],d[1],d[2]-d[0]+1,d[3]-d[1]+1)}
function flushDirty(){if(st&&st.d){var d=st.d;st.d=null;comp(d[0],d[1],d[2],d[3]);show(d)}}

function addPoint(x,y,pr){var P=st.pts,l=P[P.length-1];if(l&&Math.abs(l.x-x)+Math.abs(l.y-y)<.8)return;P.push({x:x,y:y,p:pr});var n=P.length;
  if(n===1){step(x,y,1,0,pr,true);st.cx=x;st.cy=y;return}
  if(n===2){seg(P[0].x,P[0].y,P[0].x,P[0].y,(P[0].x+x)/2,(P[0].y+y)/2,pr);return}
  var a=P[n-3],b=P[n-2],c=P[n-1];seg((a.x+b.x)/2,(a.y+b.y)/2,b.x,b.y,(b.x+c.x)/2,(b.y+c.y)/2,pr)}
function seg(x0,y0,cx,cy,x1,y1,pr){var len=Math.hypot(cx-x0,cy-y0)+Math.hypot(x1-cx,y1-cy),n=Math.max(2,Math.ceil(len/3)),px=x0,py=y0;
  for(var k=1;k<=n;k++){var t=k/n,u=1-t,x=u*u*x0+2*u*t*cx+t*t*x1,y=u*u*y0+2*u*t*cy+t*t*y1,dx=x-px,dy=y-py,d=Math.hypot(dx,dy);if(d>0){var gap=Math.max(.8,st.r*st.sp),q=st.left;
    while(q<=d){var f=q/d;step(px+dx*f,py+dy*f,dx/d,dy/d,pr);q+=gap}st.left=q-d}px=x;py=y}}
function step(x,y,dx,dy,pr,first){if(st.tool==='pencil'||st.tool==='crayon'){x+=(Math.random()-.5)*st.r*.1;y+=(Math.random()-.5)*st.r*.1}if(first)st.left=Math.max(.8,st.r*st.sp);dab(x,y,dx,dy,pr,0)}
function wetStep(now,all){if(!st||st.tool!=='water')return false;var W=st.wet,live=false;for(var j=0;j<W.length;j+=4){if(W[j+2]>=4)continue;live=true;if(all||now-W[j+3]>70*(W[j+2]+1)){if(!all||W[j+2]<4){W[j+2]=all?4:W[j+2]+1;dab(W[j],W[j+1],1,0,1,1+.06*W[j+2])}}}
  return live}
function endStroke(){if(!st||st.fill)return;var P=st.pts,n=P.length;if(n>1){var a=P[n-2],b=P[n-1];seg((a.x+b.x)/2,(a.y+b.y)/2,b.x,b.y,b.x,b.y,b.p)}
  st.up=true;if(st.tool!=='water'||calm)commit()}
function commit(){if(!st)return;if(st.fill){while(!fillFrame(1e9));return}if(st.tool==='water')wetStep(0,true);flushDirty();
  if(st.x1<st.x0){st=null;return}finish()}
function finish(){var before=sparks,x0=st.x0,y0=st.y0,x1=st.x1,y1=st.y1,y,i,x;
  if(st.tool==='erase'||st.fill){sparks=sparks.filter(function(s){var k=(s.y|0)*N+(s.x|0);if(s.x<x0||s.x>x1||s.y<y0||s.y>y1)return true;return st.fill?label[k]!==st.lab:pix[k*4+3]>70})}
  if(st.new.length)sparks=sparks.concat(st.new);
  for(y=y0;y<=y1;y++){i=y*N;cov.fill(0,i+x0,i+x1+1);pb.fill(0,i+x0,i+x1+1);age.fill(0,i+x0,i+x1+1)}
  var tiles=[],S=64;for(var ty=y0>>6;ty<=y1>>6;ty++)for(var tx=x0>>6;tx<=x1>>6;tx++){var diff=false,zero=true,bx=tx<<6,by=ty<<6;
    for(y=by;y<by+S&&!diff;y++){i=y*N+bx;for(x=0;x<S;x++)if(p32[i+x]!==b32[i+x]){diff=true;break}}
    if(!diff)continue;var t=new Uint32Array(S*S);for(y=0;y<S;y++){i=(by+y)*N+bx;for(x=0;x<S;x++){if(t[y*S+x]=b32[i+x])zero=false}}
    tiles.push({x:bx,y:by,d:zero?null:t});for(y=0;y<S;y++){i=(by+y)*N+bx;b32.set(p32.subarray(i,i+S),i)}}
  st=null;if(tiles.length||before!==sparks){undoS.push({t:tiles,s:before});if(undoS.length>20)undoS.shift();redoS=[];dirtySave();btns()}}
function swap(op){var S=64;op.t.forEach(function(t){var cur=new Uint32Array(S*S),zero=true,y,x,i;for(y=0;y<S;y++){i=(t.y+y)*N+t.x;for(x=0;x<S;x++){if(cur[y*S+x]=p32[i+x])zero=false;p32[i+x]=b32[i+x]=t.d?t.d[y*S+x]:0}}
    t.d=zero?null:cur;pg.putImageData(img,0,0,t.x,t.y,S,S)});var s=sparks;sparks=op.s;op.s=s}
function undo(){commit();var o=undoS.pop();if(o){swap(o);redoS.push(o);dirtySave();blip(300)}btns()}
function redo(){commit();var o=redoS.pop();if(o){swap(o);undoS.push(o);dirtySave();blip(420)}btns()}
function btns(){$('bUndo').disabled=!undoS.length;$('bRedo').disabled=!redoS.length}

/* ───── 통째 채우기: 물결 ───── */
function startFill(x,y){x|=0;y|=0;if(x<0||y<0||x>=N||y>=N)return;commit();var L=label[y*N+x];st=newStroke(x,y);st.lab=L;st.fill=true;
  var cnt=0,i,px,py,x0=N,y0=N,x1=0,y1=0;for(i=0;i<NN;i++)if(label[i]===L)cnt++;
  var idx=new Int32Array(cnt),D=new Uint16Array(cnt),H=new Int32Array(2400),n=0,max=0;
  for(py=0;py<N;py++)for(px=0;px<N;px++){i=py*N+px;if(label[i]!==L)continue;var d=Math.hypot(px-x,py-y)+(lf[((py&TM)<<9)|(px&TM)]-.5)*46;d=d<0?0:d|0;D[n++]=d;H[d+1]++;if(d>max)max=d;if(px<x0)x0=px;if(px>x1)x1=px;if(py<y0)y0=py;if(py>y1)y1=py}
  for(i=1;i<2400;i++)H[i]+=H[i-1];var pos=H.slice();n=0;for(py=0;py<N;py++)for(px=0;px<N;px++){i=py*N+px;if(label[i]===L)idx[pos[D[n++]]++]=i}
  st.idx=idx;st.H=H;st.max=max;st.front=0;st.dur=calm?1:clamp(260+max*.75,320,950);st.x0=x0;st.y0=y0;st.x1=x1;st.y1=y1;st.ox=x;st.oy=y;
  if(st.c.pearl)for(i=0;i<cnt;i+=1100){var q=idx[i+(Math.random()*1000|0)];if(q!==undefined)spark(q%N,q/N|0,1,1)}
  pop()}
function fillFrame(now){if(!st||!st.fill)return true;var t=clamp((now-st.t)/st.dur,0,1),band=58,e=1-Math.pow(1-t,1.7),f=e*(st.max+band+2),c=st.c,fn=c.fn,lo=Math.max(0,(st.front-band|0)),hi=Math.min(st.max+1,f|0),d,j,X0=N,Y0=N,X1=0,Y1=0;
  for(d=lo;d<hi;d++){var h=f-d,cr0=h<band?1-h/band:0,w=cr0*cr0*64+(cr0>0?Math.sin(cr0*9.4)*10:0);
    for(j=st.H[d];j<st.H[d+1];j++){var i=st.idx[j],x=i%N,y=i/N|0,k=((y&TM)<<9)|(x&TM),r,g,b,s=(tooth[k]-.5)*7+(lf[k]-.5)*9+w;if(fn){fn(x,y);r=cr;g=cg;b=cb}else{r=c.r;g=c.g;b=c.b}
      r=clamp(r+s,0,255);g=clamp(g+s,0,255);b=clamp(b+s,0,255);put(i*4,r,g,b,tooth[k]<.05?.9:.975,0,base[i*4+3]/255);if(x<X0)X0=x;if(x>X1)X1=x;if(y<Y0)Y0=y;if(y>Y1)Y1=y}}
  st.front=f;if(X1>=X0)show([X0,Y0,X1,Y1]);if(t>=1){finish();return true}return false}

/* ───── 보기·손가락 ───── */
var view={s:1,x:0,y:0,min:1},stage=$('stage'),dpr=1,SW=1,SH=1;
function fit(){var r=stage.getBoundingClientRect();SW=r.width;SH=r.height;if(!SW)return;dpr=Math.min(2,window.devicePixelRatio||1);fx.width=Math.round(SW*dpr);fx.height=Math.round(SH*dpr);var pad=Math.min(SW,SH)>500?20:6;view.min=Math.min((SW-pad*2)/N,(SH-pad*2)/N);view.s=view.min;place()}
function place(){view.s=clamp(view.s,view.min,view.min*8);var w=N*view.s;view.x=w<=SW?(SW-w)/2:clamp(view.x,SW-w-40,40);view.y=w<=SH?(SH-w)/2:clamp(view.y,SH-w-40,40);
  var t='translate3d('+view.x+'px,'+view.y+'px,0) scale('+view.s+')';$('under').style.transform=t;$('over').style.transform=t;var z=Math.round(view.s/view.min*100);$('zoom').hidden=z<104;$('zoom').textContent=z+'%'}
var ptr={},np=0,pinch=null,drawId=null;
function doc(e){var r=stage.getBoundingClientRect();return [(e.clientX-r.left-view.x)/view.s,(e.clientY-r.top-view.y)/view.s]}
stage.addEventListener('pointerdown',function(e){if(e.target.closest&&e.target.closest('button'))return;e.preventDefault();audioOn();try{stage.setPointerCapture(e.pointerId)}catch(_){}
  if(!ptr[e.pointerId])np++;ptr[e.pointerId]=[e.clientX,e.clientY];
  if(np===1&&e.button<=0&&ready){if(tool==='fill'){fillTap={t:performance.now(),x:e.clientX,y:e.clientY,d:doc(e)};return}
    commit();var d=doc(e);drawId=e.pointerId;st=newStroke(d[0],d[1]);st.ct=performance.now();st.cxy=[e.clientX,e.clientY];addPoint(d[0],d[1],press(e,0));useColor();noiseOn(tool)}
  else if(np===2){fillTap=null;if(drawId!==null){if(st&&!st.fill){if(performance.now()-st.ct<280)cancelStroke();else endStroke()}drawId=null;noiseOff()}startPinch()}
},{passive:false});
var fillTap=null;
function press(e,sp){if(e.pointerType==='pen'&&e.pressure>0)return .35+e.pressure*1.1;return clamp(1.12-sp*.12,.6,1.12)}
function cancelStroke(){if(!st||st.x1<st.x0){st=null;return}var y,i,d=[st.x0,st.y0,st.x1,st.y1];for(y=d[1];y<=d[3];y++){i=y*N;p32.set(b32.subarray(i+d[0],i+d[2]+1),i+d[0]);cov.fill(0,i+d[0],i+d[2]+1);pb.fill(0,i+d[0],i+d[2]+1);age.fill(0,i+d[0],i+d[2]+1)}show(d);st=null}
function startPinch(){var k=Object.keys(ptr),a=ptr[k[0]],b=ptr[k[1]];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1])||1,mx:(a[0]+b[0])/2,my:(a[1]+b[1])/2,s:view.s,x:view.x,y:view.y}}
stage.addEventListener('pointermove',function(e){if(!ptr[e.pointerId])return;e.preventDefault();ptr[e.pointerId]=[e.clientX,e.clientY];
  if(np>=2&&pinch){var k=Object.keys(ptr),a=ptr[k[0]],b=ptr[k[1]],r=stage.getBoundingClientRect(),d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
    view.s=clamp(pinch.s*d/pinch.d,view.min,view.min*8);var q=view.s/pinch.s;view.x=mx-r.left-(pinch.mx-r.left-pinch.x)*q;view.y=my-r.top-(pinch.my-r.top-pinch.y)*q;place();return}
  if(e.pointerId!==drawId||!st||st.fill)return;
  var L=e.getCoalescedEvents?e.getCoalescedEvents():[e];if(!L.length)L=[e];
  for(var j=0;j<L.length;j++){var c=doc(L[j]),v=Math.hypot(L[j].clientX-st.cxy[0],L[j].clientY-st.cxy[1]);st.cxy=[L[j].clientX,L[j].clientY];st.v=(st.v||0)*.7+v*.3;addPoint(c[0],c[1],press(L[j],st.v/8));noiseV=Math.min(1,noiseV+v/60)}
},{passive:false});
function up(e){if(!ptr[e.pointerId])return;delete ptr[e.pointerId];np--;
  if(fillTap&&np===0){if(e.type==='pointerup'&&Math.hypot(e.clientX-fillTap.x,e.clientY-fillTap.y)<14){useColor();startFill(fillTap.d[0],fillTap.d[1])}fillTap=null}
  if(e.pointerId===drawId){drawId=null;endStroke();noiseOff()}
  if(np<2)pinch=null;else startPinch()}
stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
stage.addEventListener('wheel',function(e){e.preventDefault();var r=stage.getBoundingClientRect(),q=Math.exp(-e.deltaY*.0025),o=view.s;view.s=clamp(o*q,view.min,view.min*8);q=view.s/o;view.x=e.clientX-r.left-(e.clientX-r.left-view.x)*q;view.y=e.clientY-r.top-(e.clientY-r.top-view.y)*q;place()},{passive:false});
['gesturestart','contextmenu','dblclick'].forEach(function(n){document.addEventListener(n,function(e){if(!(e.target&&e.target.id==='picImg'))e.preventDefault()})});
document.addEventListener('touchmove',function(e){if(stage.contains(e.target))e.preventDefault()},{passive:false});
$('zoom').onclick=function(){view.s=view.min;place()};
window.addEventListener('resize',function(){if(!$('room').hidden)fit()});

/* ───── 반짝이 ───── */
var spr=(function(){var C=[[255,255,255],[255,214,240],[206,236,255],[255,240,190]];return C.map(function(c){return [0,1].map(function(f){var k=cv(40),g=k.getContext('2d'),rg=g.createRadialGradient(20,20,0,20,20,f?13:11);rg.addColorStop(0,'rgba('+c+',1)');rg.addColorStop(.22,'rgba('+c+',.95)');rg.addColorStop(.5,'rgba('+c+',.28)');rg.addColorStop(1,'rgba('+c+',0)');g.fillStyle=rg;g.fillRect(0,0,40,40);
  if(f){g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.moveTo(20,0);g.quadraticCurveTo(21,19,40,20);g.quadraticCurveTo(21,21,20,40);g.quadraticCurveTo(19,21,0,20);g.quadraticCurveTo(19,19,20,0);g.fill()}return k})})})();
function drawSparks(g,S,ox,oy,t,list,w,h,k){for(var j=0;j<list.length;j++){var s=list[j],x=s.x*S+ox,y=s.y*S+oy;if(x<-20||y<-20||x>w+20||y>h+20)continue;
    var a=Math.sin(t*.0021+s.p*3+(s.x*.013+s.y*.009)-t*.0006*(s.c+1));a=a>.1?Math.pow(a,3.2):.06;if(a<.05)continue;var z=(s.f?17:9)*s.s*S*(.7+.5*a)*k;if(z<2)z=2;g.globalAlpha=a;g.drawImage(spr[s.c][s.f],x-z,y-z,z*2,z*2)}g.globalAlpha=1}
var fxClean=true;
function fxFrame(t){var L=st&&st.new.length?sparks.concat(st.new):sparks;if(!L.length){if(!fxClean){fg.clearRect(0,0,fx.width,fx.height);fxClean=true}return}
  fxClean=false;fg.clearRect(0,0,fx.width,fx.height);drawSparks(fg,view.s*dpr,view.x*dpr,view.y*dpr,calm?900:t,L,fx.width,fx.height,1)}

/* ───── 프레임 ───── */
var raf=0;
function frame(t){raf=0;if(document.hidden||$('room').hidden)return;if(st){if(st.fill)fillFrame(t);else{var live=wetStep(t,false);flushDirty();if(st&&st.up&&!live)commit()}}
  fxFrame(t);noiseTick();raf=requestAnimationFrame(frame)}
function run(){if(!raf)raf=requestAnimationFrame(frame)}
document.addEventListener('visibilitychange',function(){if(document.hidden){if(st&&drawId===null)commit();noiseOff();saveNow();if(ac&&ac.state==='running')ac.suspend()}else{if(ac)ac.resume();if(!$('room').hidden)run();else loadPages()}});
window.addEventListener('pagehide',saveNow);

/* ───── 소리 ───── */
var ac=null,nz=null,ng=null,nf=null,noiseV=0,nOn=0;
function audioOn(){if(!sound)return;if(!ac){var A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A();var b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;nz=ac.createBufferSource();nz.buffer=b;nz.loop=true;nf=ac.createBiquadFilter();nf.type='bandpass';ng=ac.createGain();ng.gain.value=0;nz.connect(nf);nf.connect(ng);ng.connect(ac.destination);nz.start()}if(ac.state==='suspended')ac.resume()}
var SND={crayon:[1100,.7,.1],pencil:[3400,.9,.07],marker:[2300,3,.05],water:[520,.6,.06],gel:[4200,2,.04],erase:[800,.8,.11]};
function noiseOn(t){if(!ac||!sound||!SND[t])return;nf.frequency.value=SND[t][0];nf.Q.value=SND[t][1];nOn=SND[t][2];noiseV=.3}
function noiseOff(){nOn=0}
function noiseTick(){if(!ac||!ng)return;ng.gain.setTargetAtTime(sound&&nOn?nOn*noiseV:0,ac.currentTime,.03);noiseV*=.86}
function blip(f){if(!ac||!sound)return;var o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*1.5,t+.08);g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.001,t+.12);o.connect(g);g.connect(ac.destination);o.start();o.stop(t+.13)}
function pop(){if(!ac||!sound)return;var o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;o.type='sine';o.frequency.setValueAtTime(210,t);o.frequency.exponentialRampToValueAtTime(620,t+.16);g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(.09,t+.03);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(ac.destination);o.start();o.stop(t+.32)}

/* ───── 저장 ───── */
var db=null,dbP=new Promise(function(ok){try{var q=indexedDB.open('color_1125',1);q.onupgradeneeded=function(){q.result.createObjectStore('w')};q.onsuccess=function(){db=q.result;ok(db)};q.onerror=function(){ok(null)}}catch(e){ok(null)}});
function dbGet(k){return dbP.then(function(d){return d?new Promise(function(ok){try{var q=d.transaction('w').objectStore('w').get(k);q.onsuccess=function(){ok(q.result)};q.onerror=function(){ok(null)}}catch(e){ok(null)}}):null})}
function dbPut(k,v){return dbP.then(function(d){if(!d)return;return new Promise(function(ok){try{var t=d.transaction('w','readwrite');t.objectStore('w').put(v,k);t.oncomplete=ok;t.onerror=ok;t.onabort=ok}catch(e){ok()}})})}
var sT=0,dirty=false;
function dirtySave(){dirty=true;clearTimeout(sT);sT=setTimeout(saveNow,900)}
function composite(S,opt){var c=cv(S),g=c.getContext('2d');g.imageSmoothingQuality='high';g.save();g.scale(S/N,S/N);g.fillStyle=g.createPattern(paperTile,'repeat');g.fillRect(0,0,N,N);g.restore();g.drawImage(paint,0,0,S,S);if(sparks.length)drawSparks(g,S/N,0,0,900,sparks,S,S,S>500?1:1.6);g.drawImage(line,0,0,S,S);return c}
function saveNow(){if(!dirty||!page||!ready)return Promise.resolve();dirty=false;clearTimeout(sT);var id=page.id,th=composite(320).toDataURL('image/jpeg',.82),sk=new Int16Array(sparks.length*6);sparks.forEach(function(s,i){sk.set([s.x*10,s.y*10,s.p*1000,s.s*1000,s.c,s.f],i*6)});thumbs[id]=th;
  return new Promise(function(ok){paint.toBlob(function(b){if(!b)return ok();var r=new FileReader();r.onload=function(){dbPut(id,{v:1,img:r.result,type:b.type,sk:sk.buffer,th:th}).then(ok)};r.onerror=ok;r.readAsArrayBuffer(b)},'image/webp',.92)})}

/* ───── 그림 목록 ───── */
var pages=[],thumbs={},FALL=[{id:'_test1',name:'꽃잎',src:'art/_test1.png'},{id:'_test2',name:'구름',src:'art/_test2.png'},{id:'_test3',name:'동그라미',src:'art/_test3.png'}];
function loadImg(s){return new Promise(function(ok,no){var m=new Image();m.onload=function(){ok(m)};m.onerror=no;m.src=s})}
function art(p){var s=p.src||p.id+'.png';return loadImg(s).catch(function(){return loadImg('art/'+s)}).catch(function(){return null})}
function square(m,S){var c=cv(S),g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,S,S);g.imageSmoothingQuality='high';var w=m.naturalWidth,h=m.naturalHeight,k=S/Math.max(w,h);g.drawImage(m,(S-w*k)/2,(S-h*k)/2,w*k,h*k);return c}
function loadPages(){var q=location.search.match(/[?&]pages=([\w.\-]+)/);return fetch(q?q[1]:'art/pages.json',{cache:'no-store'}).then(function(r){return r.ok?r.json():[]}).catch(function(){return []}).then(function(a){if(!Array.isArray(a))a=a&&a.pages||[];a=a.filter(function(p){return p&&p.id&&(p.src||p.id)});pages=a.length?a:FALL;grid()})}
function grid(){var G=$('grid');G.textContent='';pages.forEach(function(p){var b=document.createElement('button');b.className='card';b.setAttribute('aria-label',p.name||p.id);var i=document.createElement('i'),s=document.createElement('span');s.textContent=p.name||'';b.appendChild(i);if(p.name)b.appendChild(s);G.appendChild(b);
  var set=function(u){i.style.backgroundImage='url("'+u+'")'};
  if(thumbs[p.id])set(thumbs[p.id]);else dbGet(p.id).then(function(r){if(r&&r.th){thumbs[p.id]=r.th;set(r.th)}else art(p).then(function(m){if(!m){b.remove();return}set(m.src)})});
  b.onclick=function(){audioOn();blip(500);openPage(p)}})}
var opening=0;
function openPage(p){var me=++opening;alloc();ready=false;page=p;$('home').hidden=true;$('room').hidden=false;pg.clearRect(0,0,N,N);lg.clearRect(0,0,LN,LN);p32.fill(0);b32.fill(0);cov.fill(0);pb.fill(0);age.fill(0);sparks=[];st=null;undoS=[];redoS=[];ui();fit();btns();run();
  return art(p).then(function(m){if(!m||me!==opening)return;var s=square(m,LN>m.naturalWidth?Math.max(1024,Math.min(LN,Math.max(m.naturalWidth,m.naturalHeight))):LN);inkLine(s);regions(s);
    return dbGet(p.id).then(function(r){if(!r||!r.img||me!==opening)return;var u=URL.createObjectURL(new Blob([r.img],{type:r.type}));return loadImg(u).then(function(q){pg.drawImage(q,0,0,N,N);var d=pg.getImageData(0,0,N,N).data;pix.set(d);base.set(d);var k=new Int16Array(r.sk||0);for(var i=0;i+5<k.length;i+=6)sparks.push({x:k[i]/10,y:k[i+1]/10,p:k[i+2]/1000,s:k[i+3]/1000,c:k[i+4],f:k[i+5]});URL.revokeObjectURL(u)}).catch(function(){})})
  }).then(function(){if(me===opening)ready=true})}
$('bHome').onclick=function(){commit();saveNow();ready=false;opening++;$('room').hidden=true;$('home').hidden=false;loadPages();blip(380)};
$('hBack').onclick=function(){CL.out()};window.CLback=function(){if(!$('pic').hidden){$('pic').hidden=true;return true}if(!$('room').hidden){$('bHome').click();return true}return false};
$('bUndo').onclick=function(){audioOn();undo()};$('bRedo').onclick=function(){audioOn();redo()};
$('bLock').onclick=function(){lock=!lock;LS('lock',lock?1:0);audioOn();blip(lock?520:360);bar()};
function slMusic(on){try{parent!==window&&typeof parent.slimeGameMusic==='function'&&parent.slimeGameMusic(on)}catch(e){}}addEventListener('pagehide',function(){slMusic(true)});slMusic(!!sound);$('bSnd').onclick=$('hSnd').onclick=function(){sound=!sound;LS('snd',sound?1:0);slMusic(!!sound);if(sound){audioOn();blip(520)}else noiseOff();bar()};

/* 완성 사진 */
$('bDone').onclick=function(){commit();saveNow();audioOn();blip(660);var c=composite(LN);c.toBlob(function(b){if(!b)return;var f=null,n='coloring_'+(page?page.id:'')+'.png';try{f=new File([b],n,{type:'image/png'})}catch(e){}
  CL.share(b,n).then(function(ok){if(!ok)showPic(b)})},'image/png')};
function showPic(b){var u=URL.createObjectURL(b),w=null;if(!window.Capacitor&&parent===window)try{w=window.open(u,'_blank')}catch(e){}if(!w){$('picImg').src=u;$('pic').hidden=false}setTimeout(function(){if($('pic').hidden)URL.revokeObjectURL(u)},60000)}
$('picX').onclick=function(){$('pic').hidden=true};

/* ───── 도구 그림 ───── */
function mix(h,k){var c=hex(h);return 'rgb('+c.map(function(v){return Math.round(k<0?v*(1+k):v+(255-v)*k)})+')'}
function cyl(g,x,w,h){var l=g.createLinearGradient(x,0,x+w,0);l.addColorStop(0,mix(h,-.22));l.addColorStop(.2,mix(h,.12));l.addColorStop(.34,mix(h,.55));l.addColorStop(.52,h);l.addColorStop(1,mix(h,-.38));return l}
function poly(g,p,f){g.fillStyle=f;g.beginPath();for(var i=0;i<p.length;i+=2)i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);g.closePath();g.fill()}
function grain(g,n,a){for(var i=0;i<n;i++){g.fillStyle=i&1?'rgba(255,255,255,'+a+')':'rgba(60,10,40,'+a*.6+')';g.fillRect(Math.random()*88,Math.random()*144,1.6,1.6+Math.random()*3)}}
function drawTool(c,t,h){c.width=88;c.height=144;var g=c.getContext('2d');g.save();
  if(t==='crayon'){poly(g,[24,144,24,46,64,46,64,144],cyl(g,24,40,h));poly(g,[29,48,36,10,52,9,59,48],cyl(g,29,30,h));g.globalCompositeOperation='source-atop';grain(g,260,.1);g.globalCompositeOperation='source-over';poly(g,[22,144,22,62,66,62,66,144],cyl(g,22,44,mix2(h,.25)));g.fillStyle='rgba(50,10,35,.55)';g.fillRect(22,70,44,3);g.fillRect(22,124,44,3);g.strokeStyle='rgba(50,10,35,.5)';g.lineWidth=3;g.beginPath();for(var x=22;x<=66;x+=2)g.lineTo(x,98+Math.sin((x-22)*.43)*7);g.stroke()}
  else if(t==='pencil'){var p=g.createLinearGradient(28,0,60,0);p.addColorStop(0,mix(h,-.3));p.addColorStop(.3,mix(h,-.1));p.addColorStop(.31,mix(h,.35));p.addColorStop(.62,h);p.addColorStop(.66,mix(h,-.28));p.addColorStop(1,mix(h,-.45));poly(g,[28,144,28,56,60,56,60,144],p);poly(g,[28,58,40,18,48,18,60,58,54,52,48,60,44,52,38,61,33,52],cyl(g,28,32,'#e9c79b'));g.globalCompositeOperation='source-atop';g.strokeStyle='rgba(140,90,40,.25)';for(x=30;x<60;x+=4){g.beginPath();g.moveTo(44+(x-44)*.2,18);g.lineTo(x,60);g.stroke()}g.globalCompositeOperation='source-over';poly(g,[37,28,43,6,46,6,51,28],cyl(g,37,14,h));g.fillStyle='rgba(255,240,200,.9)';g.fillRect(28,118,32,5)}
  else if(t==='marker'){poly(g,[22,144,22,66,66,66,66,144],cyl(g,22,44,'#f7f3f6'));poly(g,[22,108,66,108,66,144,22,144],cyl(g,22,44,h));poly(g,[28,66,32,40,56,40,60,66],cyl(g,28,32,'#4c4552'));poly(g,[35,40,35,22,53,12,53,40],cyl(g,35,18,h));g.fillStyle='rgba(60,20,50,.35)';g.fillRect(22,104,44,3);g.fillRect(22,66,44,2)}
  else if(t==='water'){poly(g,[34,144,37,84,51,84,54,144],cyl(g,34,20,'#b9793f'));poly(g,[34,86,33,54,55,54,54,86],cyl(g,33,22,'#cfd3dc'));g.fillStyle='rgba(60,60,80,.4)';g.fillRect(34,62,20,2);g.fillRect(34,78,20,2);var b=g.createLinearGradient(0,4,0,58);b.addColorStop(0,h);b.addColorStop(.5,mix(h,-.1));b.addColorStop(.75,'#8a6a4c');b.addColorStop(1,'#5d4330');g.fillStyle=b;g.beginPath();g.moveTo(34,56);g.bezierCurveTo(22,36,40,20,44,4);g.bezierCurveTo(50,20,66,36,54,56);g.closePath();g.fill();g.globalCompositeOperation='source-atop';g.strokeStyle='rgba(255,255,255,.22)';for(x=-3;x<4;x++){g.beginPath();g.moveTo(44+x*3,56);g.quadraticCurveTo(44+x*5,34,44+x,8);g.stroke()}g.fillStyle='rgba(255,255,255,.65)';g.beginPath();g.ellipse(38,40,2.6,8,.2,0,7);g.fill()}
  else if(t==='gel'){g.globalAlpha=.95;poly(g,[28,144,28,52,60,52,60,144],cyl(g,28,32,mix2(h,.55)));g.globalAlpha=1;poly(g,[37,144,37,60,51,60,51,144],cyl(g,37,14,h));for(var i=0;i<46;i++){g.fillStyle=['#fff','#fff6c8','#ffd7f1','#d7f2ff'][i&3];g.fillRect(37+Math.random()*13,62+Math.random()*80,2.2,2.2)}poly(g,[29,52,39,22,49,22,59,52],cyl(g,29,30,'#d9dde8'));poly(g,[41,22,42.5,8,45.5,8,47,22],cyl(g,41,6,'#8b8f9c'));g.fillStyle=h;g.beginPath();g.arc(44,8,3.4,0,7);g.fill();g.fillStyle='rgba(255,255,255,.75)';g.fillRect(31,58,4,84)}
  else if(t==='fill'){g.translate(44,70);g.rotate(-.32);g.translate(-44,-70);var q=cyl(g,16,56,'#e3e6ee');poly(g,[16,44,72,44,66,116,22,116],q);g.fillStyle='#a6acb9';g.beginPath();g.ellipse(44,44,29,9,0,0,7);g.fill();g.fillStyle=h;g.beginPath();g.ellipse(44,45,25,7,0,0,7);g.fill();g.fillStyle=cyl(g,14,14,h);g.beginPath();g.moveTo(18,44);g.bezierCurveTo(16,60,18,84,24,92);g.bezierCurveTo(30,96,31,80,31,70);g.bezierCurveTo(32,60,38,66,38,52);g.lineTo(38,50);g.closePath();g.fill();g.strokeStyle='#8b909c';g.lineWidth=3;g.beginPath();g.ellipse(44,44,28,30,0,Math.PI,0);g.stroke();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.ellipse(26,58,2.5,9,.1,0,7);g.fill()}
  else{poly(g,[24,144,24,60,64,60,64,144],cyl(g,24,40,'#5aa9e8'));g.fillStyle='#fff';g.fillRect(24,96,40,9);g.fillRect(24,118,40,9);g.fillStyle=cyl(g,24,40,'#fbf7f5');g.beginPath();g.moveTo(24,62);g.lineTo(24,34);g.quadraticCurveTo(26,20,42,18);g.quadraticCurveTo(62,20,64,36);g.lineTo(64,62);g.closePath();g.fill();g.globalCompositeOperation='source-atop';g.fillStyle='rgba(90,80,90,.25)';for(i=0;i<60;i++)g.fillRect(24+Math.random()*40,18+Math.random()*9,3,1.4)}
  g.restore()}
function mix2(h,k){var c=hex(h);return '#'+c.map(function(v){return ('0'+Math.round(v+(255-v)*k).toString(16)).slice(-2)}).join('')}
/* 도트 아이콘 */
var IC={back:['....#......','...##......','..####.....','.##########','###########','.##########','..####.....','...##......','....#......'],
undo:['...#.......','..##.......','.########..','##########.','.########..','..##...###.','...#....##.','........##.','.......##..','..######...'],
grid:['####...####','####...####','####...####','####...####','...........','...........','####...####','####...####','####...####','####...####'],
lock:['...#####...','..##...##..','..##...##..','..##...##..','.#########.','.#########.','.####.####.','.####.####.','.#########.','.#########.'],
open:['...#####...','..##...##..','..##.......','..##.......','.#########.','.#########.','.####.####.','.####.####.','.#########.','.#########.'],
snd:['....#......','...##..#...','.####...#..','#####.#..#.','#####..#.#.','#####..#.#.','#####.#..#.','.####...#..','...##..#...','....#......'],
mute:['....#......','...##......','.####.....#','#####.#..#.','#####..##..','#####..##..','#####.#..#.','.####.....#','...##......','....#......']};
IC.redo=IC.undo.map(function(r){return r.split('').reverse().join('')});
function icon(b,n,c){var k=b.querySelector('canvas');if(!k){k=cv(11);b.textContent='';b.appendChild(k)}var g=k.getContext('2d'),R=IC[n];g.clearRect(0,0,11,11);g.fillStyle=c||'#7a1f55';R.forEach(function(r,y){for(var x=0;x<11;x++)if(r[x]==='#')g.fillRect(x,y+((11-R.length)>>1),1,1)})}
function bar(){icon($('bLock'),lock?'lock':'open',lock?'#fff':0);$('bLock').classList.toggle('on',lock);$('bLock').setAttribute('aria-pressed',lock);['bSnd','hSnd'].forEach(function(k){icon($(k),sound?'snd':'mute')})}
document.querySelectorAll('[data-ic]').forEach(function(b){icon(b,b.dataset.ic)});bar();

/* ───── 색·도구 판 ───── */
function useColor(){if(tool==='erase')return;var k=recent.indexOf(color);if(k===0)return;if(k>0)recent.splice(k,1);recent.unshift(color);recent=recent.slice(0,8);LS('recent',JSON.stringify(recent));palRecent()}
function sw(id){var b=document.createElement('button');b.className='sw';b.dataset.c=id;b.style.background=bgc[id]||(bgc[id]=swBg(id));b.style.backgroundSize='cover';b.setAttribute('aria-label',id[0]==='s'?SP[+id.slice(1)].name:id);b.onclick=function(){audioOn();color=id;LS('color',id);if(tool==='erase'){tool=lastTool}mk();blip(560)};return b}
var bgc={},rec=[],lastTool=tool==='erase'?'crayon':tool;
function ui(){if($('tools').firstChild){mk();return}
  TOOLS.forEach(function(t){var b=document.createElement('button');b.dataset.t=t[0];b.setAttribute('aria-label',t[1]);var c=cv(8),s=document.createElement('span');s.textContent=t[1];b.appendChild(c);b.appendChild(s);b.onclick=function(){audioOn();tool=t[0];if(tool!=='erase')lastTool=tool;LS('tool',tool);mk();blip(480)};$('tools').appendChild(b)});
  [8,15,24].forEach(function(d,i){var b=document.createElement('button');b.className='sz';b.setAttribute('aria-label',(window.I18N?I18N.t('굵기'):'굵기')+' '+(i+1));b.innerHTML='<i style="width:'+d+'px;height:'+d+'px"></i>';b.onclick=function(){size=i;LS('size',i);mk();blip(440+i*60)};$('row').appendChild(b)});
  var s0=document.createElement('div');s0.className='sep';$('row').appendChild(s0);var p=document.createElement('div');p.className='sep';p.style.display='none';$('row').appendChild(p);SP.forEach(function(s){$('sp').appendChild(sw(s.id))});
  palRecent();COL.forEach(function(c){$('pal').appendChild(sw(c))});mk()}
function palRecent(){var R=$('row');rec.forEach(function(b){b.remove()});rec=[];var at=R.querySelectorAll('.sep')[1];recent.forEach(function(c){var b=sw(c);b.classList.add('rc');R.insertBefore(b,at);rec.push(b)});mk()}
function mk(){document.querySelectorAll('#tools button').forEach(function(b){b.classList.toggle('on',b.dataset.t===tool);drawTool(b.firstChild,b.dataset.t,makeCol(color).hex)});
  document.querySelectorAll('.sz').forEach(function(b,i){b.classList.toggle('on',i===size)});
  document.querySelectorAll('.sw').forEach(function(b){b.classList.toggle('on',b.dataset.c===color&&tool!=='erase'&&!b.classList.contains('rc'))})}

loadPages();
window.__color={get s(){return {tool:tool,n:undoS.length,r:redoS.length,reg:nReg,sp:sparks.length,ready:ready,st:!!st}},open:function(i){return openPage(pages[i||0])},save:saveNow,set:function(o){if(o.tool)tool=o.tool;if(o.color)color=o.color;if(o.size!==undefined)size=o.size;if(o.lock!==undefined){lock=o.lock;bar()}mk()},label:function(x,y){return label[y*N+x]},toDoc:function(){return view},composite:composite};
})();
