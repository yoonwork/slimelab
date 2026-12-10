// 달고나 판 만들기: 두께·찍힌 홈·보로노이 조각·갈라짐·떨어진 조각
var Candy=(function(){
var N=512,U=256; // 텍스처 크기, 판 단위(1) = 256칸
function rng(seed){var s=seed>>>0||1;return function(){s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
var SH={
 heart:{n:'하트',lv:1,f:function(){var a=[];for(var i=0;i<240;i++){var t=i/240*Math.PI*2,x=16*Math.pow(Math.sin(t),3),y=-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t));a.push([x*.031,y*.031-.02]);}return a;}},
 flower:{n:'꽃',lv:2,f:function(){var a=[];for(var i=0;i<300;i++){var t=i/300*Math.PI*2,r=.38+.13*Math.pow(Math.abs(Math.cos(2.5*t)),.8);a.push([Math.cos(t-Math.PI/2)*r,Math.sin(t-Math.PI/2)*r]);}return a;}},
 star:{n:'별',lv:3,f:function(){var P=[];for(var k=0;k<10;k++){var t=k/10*Math.PI*2-Math.PI/2,r=k%2?.23:.52;P.push([Math.cos(t)*r,Math.sin(t)*r+.03]);}return round(P,.045,24);}},
 paw:{n:'곰 발바닥',lv:3,f:function(){var C=[[0,.12,.27,.22],[-.31,-.14,.105,.13],[-.12,-.33,.11,.135],[.12,-.33,.11,.135],[.31,-.14,.105,.13]];function inU(x,y){for(var c of C){var dx=(x-c[0])/c[2],dy=(y-c[1])/c[3];if(dx*dx+dy*dy<1)return true;}return Math.abs(x)<.27&&y>-.2&&y<.05&&(y>-.1||Math.abs(x)<.16);}
   var a=[];for(var i=0;i<360;i++){var t=i/360*Math.PI*2,r=.7;while(r>0&&!inU(Math.cos(t)*r,Math.sin(t)*r))r-=.003;a.push([Math.cos(t)*r,Math.sin(t)*r]);}return smooth(a,3);}},
 moon:{n:'달',lv:4,f:function(){var R1=.46,bx=.21,by=-.13,R2=.39,a=[],b=[];for(var i=0;i<720;i++){var t=i/720*Math.PI*2,x=Math.cos(t)*R1,y=Math.sin(t)*R1;if(Math.hypot(x-bx,y-by)>R2)a.push([x,y,t]);}
   // 가장 긴 연속 호 찾기
   var s=0;for(var i=1;i<a.length;i++)if(a[i][2]-a[i-1][2]>.05){s=i;break;}a=a.slice(s).concat(a.slice(0,s));
   var p0=a[0],p1=a[a.length-1],t0=Math.atan2(p0[1]-by,p0[0]-bx),t1=Math.atan2(p1[1]-by,p1[0]-bx);var dt=t1-t0;while(dt<0)dt+=Math.PI*2;
   for(var k=1;k<120;k++){var t=t1-dt*k/120;b.push([bx+Math.cos(t)*R2,by+Math.sin(t)*R2]);}
   var o=a.map(function(p){return[p[0]-.08,p[1]+.05];}).concat(b.map(function(p){return[p[0]-.08,p[1]+.05];}));return round(o,.03,2);}},
 berry:{n:'딸기',lv:5,f:function(){var a=[];for(var i=0;i<400;i++){var t=i/400*Math.PI*2,s=Math.sin(t),b=Math.max(0,s),r=.36+.15*Math.pow(b,2.2)-.07*Math.max(0,-s);
   if(s<-.5){var u=(t-Math.PI*1.5)/(Math.PI*.334);var z=Math.abs(((u*2.5+10)%1)-.5)*2;r+=.01+.10*(1-z)*Math.min(1,(-s-.5)*5);}a.push([Math.cos(t)*r*(1.08-.30*b*b),Math.sin(t)*r-.03]);}return smooth(a,2);}},
 // 11/26 사용자 '레벨 100까지': 모양 14개 추가(동그라미·세모·우산처럼 드라마가 떠오르는 모양과 리본·종·나무는 안 넣어요)
 drop:{n:'물방울',lv:1,f:function(){return trace(function(x,y){return E(x,y,0,.13,.3,.3)||TR(x,y,[0,-.5],[-.262,-.02],[.262,-.02]);},8);}},
 leaf:{n:'나뭇잎',lv:1,f:function(){var c=Math.cos(.6),s=Math.sin(.6);return trace(function(x,y){var u=x*c+y*s,v=-x*s+y*c;return Math.hypot(u-.27,v)<.57&&Math.hypot(u+.27,v)<.57;},6);}},
 cloud:{n:'구름',lv:2,f:function(){return trace(function(x,y){return E(x,y,-.24,.06,.22,.2)||E(x,y,0,-.1,.26,.26)||E(x,y,.25,.06,.21,.19)||E(x,y,0,.14,.44,.15);},8);}},
 apple:{n:'사과',lv:2,f:function(){return trace(function(x,y){return E(x,y,-.13,.08,.28,.33)||E(x,y,.13,.08,.28,.33)||E(x,y,.1,-.3,.15,.085);},8);}},
 gem:{n:'보석',lv:3,f:function(){return round([[-.26,-.36],[.26,-.36],[.48,-.1],[0,.46],[-.48,-.1]],.03,6);}},
 mushroom:{n:'버섯',lv:3,f:function(){return trace(function(x,y){return(E(x,y,0,-.06,.46,.36)&&y<.02)||(Math.abs(x)<.15&&y>=-.02&&y<.3)||E(x,y,0,.3,.15,.12);},8);}},
 fish:{n:'물고기',lv:3,f:function(){return trace(function(x,y){return E(x,y,-.1,0,.36,.24)||TR(x,y,[.16,0],[.5,-.25],[.5,.25]);},8);}},
 house:{n:'집',lv:3,f:function(){return round([[0,-.48],[.46,-.08],[.34,-.08],[.34,.42],[-.34,.42],[-.34,-.08],[-.46,-.08]],.035,6);}},
 candy:{n:'사탕',lv:4,f:function(){return trace(function(x,y){return E(x,y,0,0,.25,.25)||TR(x,y,[-.16,0],[-.52,-.22],[-.52,.22])||TR(x,y,[.16,0],[.52,-.22],[.52,.22]);},8);}},
 cat:{n:'고양이',lv:4,f:function(){return trace(function(x,y){return E(x,y,0,.08,.4,.33)||TR(x,y,[-.38,.02],[-.34,-.44],[-.06,-.2])||TR(x,y,[.38,.02],[.34,-.44],[.06,-.2]);},8);}},
 bunny:{n:'토끼',lv:4,f:function(){return trace(function(x,y){return E(x,y,0,.18,.32,.27)||E(x,y,-.14,-.2,.09,.27)||E(x,y,.14,-.2,.09,.27);},8);}},
 clover:{n:'클로버',lv:4,f:function(){return trace(function(x,y){return E(x,y,-.17,-.21,.2,.2)||E(x,y,.17,-.21,.2,.2)||E(x,y,-.17,.11,.2,.2)||E(x,y,.17,.11,.2,.2)||CAP(x,y,0,.05,.08,.48,.05);},8);}},
 crown:{n:'왕관',lv:4,f:function(){return round([[-.44,.32],[-.48,-.22],[-.24,.02],[0,-.36],[.24,.02],[.48,-.22],[.44,.32]],.035,6);}},
 bolt:{n:'번개',lv:5,f:function(){return round([[.14,-.5],[-.3,.06],[-.04,.06],[-.18,.5],[.32,-.1],[.06,-.1],[.28,-.5]],.025,5);}}
};
// 모양 조각 도우미: 타원·세모·알약 모양을 합친 그림의 바깥 선을 따라가서 점으로 만들어요
function E(x,y,cx,cy,rx,ry){var a=(x-cx)/rx,b=(y-cy)/ry;return a*a+b*b<1;}
function TR(x,y,a,b,c){function sd(p,q){return(x-q[0])*(p[1]-q[1])-(p[0]-q[0])*(y-q[1]);}var d1=sd(a,b),d2=sd(b,c),d3=sd(c,a);return!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0));}
function CAP(x,y,ax,ay,bx,by,r){var px=x-ax,py=y-ay,dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,(px*dx+py*dy)/(dx*dx+dy*dy)));return Math.hypot(px-dx*t,py-dy*t)<r;}
function trace(inF,sm){var n=300,S=1.4/n,g=new Uint8Array(n*n),x,y;for(y=0;y<n;y++)for(x=0;x<n;x++)g[y*n+x]=inF((x+.5)*S-.7,(y+.5)*S-.7)?1:0;
  var sx=-1,sy=-1;for(y=0;y<n&&sx<0;y++)for(x=0;x<n;x++)if(g[y*n+x]){sx=x;sy=y;break;}
  var D=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],pts=[],cx=sx,cy=sy,d=0,guard=0;
  do{pts.push([(cx+.5)*S-.7,(cy+.5)*S-.7]);var f=false;for(var k=0;k<8;k++){var nd=(d+5+k)%8,nx=cx+D[nd][0],ny=cy+D[nd][1];if(nx>=0&&ny>=0&&nx<n&&ny<n&&g[ny*n+nx]){cx=nx;cy=ny;d=nd;f=true;break;}}if(!f)break;}while((cx!==sx||cy!==sy)&&++guard<20000);
  return smooth(pts,sm||6);}
// 11/26 사용자 '모양은 지피티에서 배우고': 지피티가 그린 실루엣(shapes-gpt.js)이 있으면 그 선을 써요. 위의 식으로 만든 모양은 그림이 없을 때만 쓰여요
if(typeof GPT_SHAPES!=='undefined')Object.keys(GPT_SHAPES).forEach(function(k){if(!SH[k])return;var a=GPT_SHAPES[k].split(','),p=[];for(var i=0;i<a.length;i+=2)p.push([a[i]/1000,a[i+1]/1000]);SH[k].f=function(){return smooth(p,1);};});
Object.keys(SH).forEach(function(k){var f=SH[k].f,c=null;SH[k].f=function(){return c||(c=f());};}); // 모양 점은 한 번만 계산
function smooth(a,k){for(var it=0;it<k;it++){var b=[];for(var i=0;i<a.length;i++){var p=a[(i-1+a.length)%a.length],q=a[i],r=a[(i+1)%a.length];b.push([(p[0]+2*q[0]+r[0])/4,(p[1]+2*q[1]+r[1])/4]);}a=b;}return a;}
function round(P,rad,seg){var o=[];for(var i=0;i<P.length;i++){var a=P[(i-1+P.length)%P.length],b=P[i],c=P[(i+1)%P.length];var d1=Math.hypot(a[0]-b[0],a[1]-b[1]),d2=Math.hypot(c[0]-b[0],c[1]-b[1]);var r1=Math.min(rad,d1*.45),r2=Math.min(rad,d2*.45);
  var s=[b[0]+(a[0]-b[0])/d1*r1,b[1]+(a[1]-b[1])/d1*r1],e=[b[0]+(c[0]-b[0])/d2*r2,b[1]+(c[1]-b[1])/d2*r2];for(var k=0;k<=seg;k++){var t=k/seg,u=1-t;o.push([u*u*s[0]+2*u*t*b[0]+t*t*e[0],u*u*s[1]+2*u*t*b[1]+t*t*e[1]]);}
  if(seg<4){var n=Math.ceil(d2/0.01);for(var k=1;k<n;k++){}}}
  // 촘촘하게
  var q=[];for(var i=0;i<o.length;i++){var a=o[i],b=o[(i+1)%o.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.006));for(var k=0;k<n;k++)q.push([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n]);}return q;}
function dense(a){var q=[];for(var i=0;i<a.length;i++){var p=a[i],b=a[(i+1)%a.length],n=Math.max(1,Math.ceil(Math.hypot(b[0]-p[0],b[1]-p[1])*U/0.6));for(var k=0;k<n;k++)q.push([p[0]+(b[0]-p[0])*k/n,p[1]+(b[1]-p[1])*k/n]);}return q;}

// o: {shape|null, seed, spacing}
function build(o){
  var R=rng(o.seed||7),T=N*N,buf=new Uint8Array(T*4),G=new Float32Array(T),dist=new Uint8Array(T).fill(255),ins=new Uint8Array(T),idm=new Int32Array(T).fill(-1);
  var nb=[];for(var i=0;i<64;i++)nb.push(R());
  function wob(t){var s=0;for(var k=1;k<6;k++)s+=Math.sin(t*(k+1)+nb[k]*6.28)*nb[k+8]/k;return s;}
  var shp=o.shape?SH[o.shape]:null,poly=shp?shp.f():null;
  if(poly&&o.xf){var xc=Math.cos(o.xf.r||0),xs=Math.sin(o.xf.r||0),xk=o.xf.s||1;poly=poly.map(function(p){return[(p[0]*xc-p[1]*xs)*xk,(p[0]*xs+p[1]*xc)*xk];});} // 레벨업: 같은 모양을 작게·기울여서
  if(poly){var c=document.createElement('canvas');c.width=c.height=N;var x=c.getContext('2d');x.fillStyle='#fff';x.beginPath();poly.forEach(function(p,i){var X=N/2+p[0]*U,Y=N/2+p[1]*U;i?x.lineTo(X,Y):x.moveTo(X,Y);});x.closePath();x.fill();
    var im=x.getImageData(0,0,N,N).data;for(var i=0;i<T;i++)ins[i]=im[i*4]>127?1:0;
    var dp=dense(poly);for(var p of dp){var X=N/2+p[0]*U,Y=N/2+p[1]*U,x0=Math.max(0,Math.floor(X-9)),x1=Math.min(N-1,Math.ceil(X+9)),y0=Math.max(0,Math.floor(Y-9)),y1=Math.min(N-1,Math.ceil(Y+9));
      for(var yy=y0;yy<=y1;yy++)for(var xx=x0;xx<=x1;xx++){var d=Math.hypot(xx+.5-X,yy+.5-Y)*10;if(d<dist[yy*N+xx])dist[yy*N+xx]=Math.min(254,d);}}}
  // 두께·모양
  var RD=.84;for(var y=0;y<N;y++)for(var x=0;x<N;x++){var i=y*N+x,ux=(x+.5-N/2)/U,uy=(y+.5-N/2)/U,r=Math.hypot(ux,uy),t=Math.atan2(uy,ux),rr=RD+.022*wob(t);
    if(r>rr+.01)continue;var lip=Math.exp(-Math.pow((r-(rr-.075))/.045,2))*.16;var th=.52+lip+.03*Math.sin(ux*9+nb[1]*9)*Math.sin(uy*7+nb[2]*9);th*=Math.sqrt(Math.max(0,Math.min(1,(rr-r)/.05)));
    var al=Math.max(0,Math.min(1,(rr-r)*U+.5));buf[i*4]=Math.min(255,th*300);buf[i*4+3]=al*255;
    if(poly){var d=dist[i]/10;var g=.30*Math.exp(-(d*d)/(2.4*2.4))+.06*Math.exp(-(d*d)/30);G[i]=g;buf[i*4+1]=g*255;}}
  // 보로노이 칸 (바깥 둘레는 좀 더 크게)
  var sp=o.spacing||.14,cs=sp*U,gw=Math.ceil(N/cs)+1,seeds=[];for(var j=0;j<gw;j++)for(var i=0;i<gw;i++)seeds.push([(i+.15+.7*R())*cs,(j+.15+.7*R())*cs]);
  var wx=new Float32Array(64*64),wy=new Float32Array(64*64);for(var k=0;k<64*64;k++){wx[k]=R()*2-1;wy[k]=R()*2-1;}
  function warp(x,y,a){var X=x/16,Y=y/16,i=Math.floor(X),j=Math.floor(Y),fx=X-i,fy=Y-j;function g(A,B,arr){return arr[((B&63)*64+(A&63))];}function v(arr){return(g(i,j,arr)*(1-fx)+g(i+1,j,arr)*fx)*(1-fy)+(g(i,j+1,arr)*(1-fx)+g(i+1,j+1,arr)*fx)*fy;}return a?v(wx):v(wy);}
  var raw=new Int32Array(T).fill(-1);
  for(var y=0;y<N;y++)for(var x=0;x<N;x++){var i=y*N+x;if(buf[i*4+3]<100)continue;var X=x+warp(x,y,1)*7+warp(x*3.1,y*3.1,1)*2.2,Y=y+warp(x,y,0)*7+warp(x*3.1,y*3.1,0)*2.2;var ci=Math.floor(X/cs),cj=Math.floor(Y/cs),bd=1e9,bi=0;
    for(var b=-1;b<=1;b++)for(var a=-1;a<=1;a++){var ii=ci+a,jj=cj+b;if(ii<0||jj<0||ii>=gw||jj>=gw)continue;var s=seeds[jj*gw+ii],dd=(s[0]-X)*(s[0]-X)+(s[1]-Y)*(s[1]-Y);if(dd<bd){bd=dd;bi=jj*gw+ii;}}
    raw[i]=bi*2+(poly?ins[i]:0);}
  // 칸 번호 정리 + 작은 칸 합치기
  var map=new Map(),cells=[];for(var i=0;i<T;i++){var r=raw[i];if(r<0)continue;var c=map.get(r);if(c===undefined){c=cells.length;map.set(r,c);cells.push({area:0,inside:r&1,sx:0,sy:0,tex:null});}idm[i]=c;cells[c].area++;}
  for(var pass=0;pass<2;pass++){var tgt=new Int32Array(cells.length).fill(-1),cnt=new Map();
    for(var y=0;y<N-1;y++)for(var x=0;x<N-1;x++){var i=y*N+x,a=idm[i];if(a<0)continue;[i+1,i+N].forEach(function(j){var b=idm[j];if(b<0||b===a)return;[[a,b],[b,a]].forEach(function(q){if(cells[q[0]].area<110&&cells[q[0]].inside===cells[q[1]].inside){var k=q[0]*8192+q[1];cnt.set(k,(cnt.get(k)||0)+1);}});});}
    var best=new Map();cnt.forEach(function(v,k){var a=Math.floor(k/8192),b=k%8192;if(!best.has(a)||best.get(a)[1]<v)best.set(a,[b,v]);});
    best.forEach(function(v,a){tgt[a]=v[0];});for(var i=0;i<T;i++){var a=idm[i];if(a>=0&&tgt[a]>=0&&cells[tgt[a]].area>=110){idm[i]=tgt[a];}}
    cells.forEach(function(c){c.area=0;});for(var i=0;i<T;i++)if(idm[i]>=0)cells[idm[i]].area++;}
  var lists=cells.map(function(){return[];});for(var i=0;i<T;i++)if(idm[i]>=0)lists[idm[i]].push(i);
  cells.forEach(function(c,k){c.tex=Int32Array.from(lists[k]);var sx=0,sy=0;for(var i of c.tex){sx+=i%N;sy+=(i/N|0);}c.cx=c.area?sx/c.area:0;c.cy=c.area?sy/c.area:0;c.alive=c.area>0;c.edges=[];});
  // 경계(금 갈 자리)
  var emap=new Map(),edges=[],etx=new Int32Array(T).fill(-1);
  function eid(a,b){if(a>b){var t=a;a=b;b=t;}var k=a*8192+b,e=emap.get(k);if(e===undefined){e=edges.length;emap.set(k,e);edges.push({a:a,b:b,t:[],nb:new Set(),dmg:0,br:false,gs:0});}return e;}
  for(var y=0;y<N-1;y++)for(var x=0;x<N-1;x++){var i=y*N+x,a=idm[i];if(a<0)continue;var r=idm[i+1],d=idm[i+N];
    if(r>=0&&r!==a){var e=eid(a,r);edges[e].t.push(i,i+1);}if(d>=0&&d!==a){var e=eid(a,d);edges[e].t.push(i,i+N);}
    var q=[a,r,d,idm[i+N+1]],u=[];q.forEach(function(v){if(u.indexOf(v)<0)u.push(v);});if(u.length>=3){var es=[];for(var m=0;m<u.length;m++)for(var n=m+1;n<u.length;n++){if(u[m]<0||u[n]<0)continue;var kk=Math.min(u[m],u[n])*8192+Math.max(u[m],u[n]);var ee=emap.get(kk);if(ee!==undefined)es.push(ee);}
      es.forEach(function(e1){es.forEach(function(e2){if(e1!==e2)edges[e1].nb.add(e2);});});}}
  edges.forEach(function(e,k){var sx=0,sy=0;for(var i of e.t){sx+=i%N;sy+=(i/N|0);etx[i]=k;}e.mx=sx/e.t.length;e.my=sy/e.t.length;e.len=e.t.length/2;e.ct=cells[e.a].inside!==cells[e.b].inside;e.S=.55+.3*R();e.nb=Array.from(e.nb);
    cells[e.a].edges.push(k);cells[e.b].edges.push(k);});
  var inA=0;cells.forEach(function(c){if(c.inside)inA+=c.area;});
  return{N:N,U:U,buf:buf,G:G,dist:dist,ins:ins,idm:idm,etx:etx,cells:cells,edges:edges,poly:poly,shape:o.shape,inA:inA,dirty:[0,N],pend:[],rng:R};
}
function mark(C,y){if(C.dirty){C.dirty[0]=Math.min(C.dirty[0],y);C.dirty[1]=Math.max(C.dirty[1],y+1);}else C.dirty=[y,y+1];}
// 짧은 경계는 etx에서 이웃에 덮이므로 홈 깊이를 판에서 바로 잰다
function gOf(C,e){if(!e.ct)return 0;var s=0,t=e.t;for(var i=0;i<t.length;i++)s+=C.G[t[i]];return s/t.length;}
function strOf(C,e){if(e.ct){var g=Math.min(1,gOf(C,e));return e.S*Math.pow(1-g,1.7)*.9+.02;}return e.S*(.85+Math.min(1,e.len/60)*.5);}
function crackDraw(C,e){var b=C.buf,side=e.ct?230:120; /* 11/28: 모양 선이 갈라진 자리는 조금 더 굵고 진하게 보여요 */for(var i of e.t){b[i*4+2]=255;var x=i%N,y=i/N|0;for(var k=0;k<4;k++){var j=i+[1,-1,N,-N][k];if(j>=0&&j<N*N&&b[j*4+2]<side)b[j*4+2]=side;}mark(C,y);}}
// 금 가기: 연쇄 대기열에 넣음
function breakE(C,k,en,now){var e=C.edges[k];if(e.br)return false;e.br=true;crackDraw(C,e);C.broke=(C.broke||0)+1;C.lastBreak={x:e.mx,y:e.my,ct:e.ct};
  en=Math.min(en,1.6);/* 11/28 사용자 '모양대로 깨는 거야, 마구잡이 아니구': 선이 갈라져도 바깥 칸을 잘게 부수지 않아요(바깥은 선이 다 끊긴 뒤 큰 조각 몇 개로) */if(en>.05){var eIn=C.cells[e.a].inside&&C.cells[e.b].inside;e.nb.forEach(function(j){var f=C.edges[j];if(f.br)return;if(C.guardIn&&!eIn&&!f.ct&&C.cells[f.a].inside&&C.cells[f.b].inside)return;if(e.ct&&!f.ct&&!C.cells[f.a].inside&&!C.cells[f.b].inside)return; /* 선에서 난 금은 바깥으로 튀지 않고 선을 따라가요 */ /* 빼는 중에는 바깥·선에서 난 금이 모양 안으로 번지지 않아요(안쪽을 직접 찔렀을 때만 금이 가요) */var w=(e.ct&&f.ct)?.95:(f.ct?.6:(.35+.4*C.rng()));C.pend.push({k:j,d:en*w,at:now+18+C.rng()*30});});}return true;}
function step(C,now){var out=0;for(var i=C.pend.length-1;i>=0;i--){var p=C.pend[i];if(p.at>now)continue;C.pend.splice(i,1);var e=C.edges[p.k];if(e.br||!C.cells[e.a].alive||!C.cells[e.b].alive)continue;e.dmg+=p.d;var s=strOf(C,e);if(e.dmg>=s){breakE(C,p.k,(e.dmg-s)*.9+p.d*.35,now);out++;}}return out;}
// 바늘로 긁기: x,y 칸 좌표, f 힘, amt 파낼 양, heat
function carve(C,x,y,f,amt,heat,dt,now,gOnly){var rb=2.6+heat*1.2,r2=Math.ceil(rb*2.2),x0=Math.max(0,Math.floor(x-r2)),x1=Math.min(N-1,Math.ceil(x+r2)),y0=Math.max(0,Math.floor(y-r2)),y1=Math.min(N-1,Math.ceil(y+r2)),tot=0;
  for(var yy=y0;yy<=y1;yy++){for(var xx=x0;xx<=x1;xx++){var i=yy*N+xx;if(C.buf[i*4+3]<128)continue;var d2=((xx+.5-x)*(xx+.5-x)+(yy+.5-y)*(yy+.5-y))/(rb*rb);if(d2>4.8)continue;var a=amt*Math.exp(-d2);var g0=C.G[i];var g1=Math.min(1.2,g0+a*(1.25-g0));C.G[i]=g1;var dg=g1-g0;tot+=dg;C.buf[i*4+1]=Math.min(255,g1*215);}mark(C,yy);}
  if(gOnly)return{g:tot,b:0};
  var fs=.55-heat*.12,over=Math.max(0,f-fs);var ii=(y|0)*N+(x|0),dd=C.dist[ii]/10,inS=C.ins[ii],off=dd>6?Math.min(2.5,(dd-6)/6):0;
  var Rr=26,brk=0;if(over>0||off>0)C.edges.forEach(function(e,k){if(e.br)return;var dx=e.mx-x,dy=e.my-y,d=Math.sqrt(dx*dx+dy*dy);if(d>Rr)return;var w=1-d/Rr;var s=dt*(Math.pow(over,1.4)*2.6+off*(inS?.9:.25)*f)*w*w*(e.ct?.7:1)*(1-heat*.4);e.dmg+=s;if(e.dmg>=strOf(C,e)){breakE(C,k,.35+over*.8,now);brk++;}});
  // 홈이 충분히 깊으면 저절로 톡
  C.edges.forEach(function(e,k){if(!e.br&&e.ct&&Math.abs(e.mx-x)<14&&Math.abs(e.my-y)<14&&gOf(C,e)>.74){breakE(C,k,.25,now);brk++;}});
  return{g:tot,b:brk,off:off,inS:inS};}
// 11/26 사용자 '바늘로 툭툭': 한 번 콕 찌르면 그 자리에 동그란 홈이 깊게 파여요. 선 위를 이어서 찌르면 그 구간이 톡 떨어지고,
// 선에서 먼 곳(특히 모양 안쪽)을 찌르면 둘레에 금이 쌓여요
function poke(C,x,y,pw,now){var rb=4,amt=.55*pw,r2=Math.ceil(rb*2.2),x0=Math.max(0,Math.floor(x-r2)),x1=Math.min(N-1,Math.ceil(x+r2)),y0=Math.max(0,Math.floor(y-r2)),y1=Math.min(N-1,Math.ceil(y+r2)),tot=0;
  for(var yy=y0;yy<=y1;yy++){for(var xx=x0;xx<=x1;xx++){var i=yy*N+xx;if(C.buf[i*4+3]<128)continue;var d2=((xx+.5-x)*(xx+.5-x)+(yy+.5-y)*(yy+.5-y))/(rb*rb);if(d2>4.8)continue;var a=amt*Math.exp(-d2*1.1);var g0=C.G[i];var g1=Math.min(1.2,g0+a*(1.25-g0));C.G[i]=g1;tot+=g1-g0;C.buf[i*4+1]=Math.min(255,g1*215);}mark(C,yy);}
  var ii=(y|0)*N+(x|0),dd=C.dist[ii]/10,inS=C.ins[ii],off=dd>8?Math.min(2.5,(dd-8)/6):0,Rr=30,brk=0;
  /* 11/27 사용자 '눌리는 게 아니라 깨지게': 선 가까이 찌르면 홈 대신 그 자리 선이 바로 톡 갈라지고, 바깥쪽으로 잔금이 살짝 튀어요 */
  if(dd<=8){var near=[];C.edges.forEach(function(e,k){if(!e.ct||e.br||!C.cells[e.a].alive||!C.cells[e.b].alive)return;if(Math.hypot(e.mx-x,e.my-y)<16*(.6+pw*.5))near.push(k);});
    near.forEach(function(k){if(breakE(C,k,.05,now))brk++;});} /* 11/28: 바깥쪽 잔금은 안 튀어요 */
  if(off>0)C.edges.forEach(function(e,k){if(e.br)return;var dx=e.mx-x,dy=e.my-y,d=Math.sqrt(dx*dx+dy*dy);if(d>Rr)return;var w=1-d/Rr;e.dmg+=.4*pw*off*(inS?1:.3)*w*w*(e.ct?.7:1);if(e.dmg>=strOf(C,e)){breakE(C,k,.4,now);brk++;}});
  C.edges.forEach(function(e,k){if(!e.br&&e.ct&&Math.abs(e.mx-x)<70&&Math.abs(e.my-y)<70&&gOf(C,e)>.62){breakE(C,k,.05,now);brk++;}}); /* 선을 제대로 찔러 떨어질 때는 금이 안쪽으로 번지지 않게(힘 .05) */
  return{g:tot,b:brk,off:off,inS:inS};}
// 내려친 자리 부수기 (깨기)
function smash(C,x,y,pow,now){var r=(18+pow*30),n=0;
  /* 11/28 사용자 '모양대로 깨는 거야': 찍힌 선이 가장 약해서, 내려치면 가까운 선 자리부터 선을 따라 금이 달려요 */
  var best=-1,bd=1e9;C.edges.forEach(function(e,k){if(e.br||!e.ct||!C.cells[e.a].alive||!C.cells[e.b].alive)return;var d=Math.hypot(e.mx-x,e.my-y);if(d<bd){bd=d;best=k;}});
  if(best>=0){ctPos(C);var P=C.ctLen,t0=C.edges[best].tp,run=50+pow*190,got=0,list=[];C.edges.forEach(function(e,k){if(!e.ct||e.br||!C.cells[e.a].alive||!C.cells[e.b].alive)return;var d=Math.abs(e.tp-t0);list.push([Math.min(d,P-d),k]);});
    list.sort(function(p,q){return p[0]-q[0];});for(var i=0;i<list.length&&got<run;i++){var e=C.edges[list[i][1]];if(breakE(C,list[i][1],.05,now)){n++;got+=e.len||1;}}return n;}
  C.edges.forEach(function(e,k){if(e.br||!C.cells[e.a].alive||!C.cells[e.b].alive)return;var d=Math.hypot(e.mx-x,e.my-y);if(d<r&&C.rng()<1-d/r*.6){breakE(C,k,.4+pow*.9,now);n++;}});return n;}
// 11/28: 모양 선 조각마다 '선 위 몇 번째 자리인지'(둘레 길이, 칸 단위)를 한 번 재 둬요 — 깨기에서 금이 선을 따라 달리게
function ctPos(C){if(C.ctLen)return;var q=[],acc=0,P=C.poly;for(var i=0;i<P.length;i++){var a=P[i],b=P[(i+1)%P.length];q.push([N/2+a[0]*U,N/2+a[1]*U,acc]);acc+=Math.hypot(b[0]-a[0],b[1]-a[1])*U;}C.ctLen=acc||1;
  C.edges.forEach(function(e){if(!e.ct)return;var bd=1e9,bt=0;for(var j=0;j<q.length;j++){var d=(q[j][0]-e.mx)*(q[j][0]-e.mx)+(q[j][1]-e.my)*(q[j][1]-e.my);if(d<bd){bd=d;bt=q[j][2];}}e.tp=bt;});}
// 11/28: 선이 다 끊겨 떨어지는 바깥 고리를 k개 큰 조각으로(가운데에서 바깥으로 가는 금, 보로노이 경계를 따라 들쭉날쭉)
/* 모양 가운데(판 가운데가 아니라 모양 안 칸들의 무게중심): 달처럼 판 가운데가 모양 밖이어도 바깥 조각이 모양에서 멀어지게 */
function shapeC(C){if(C.sc)return C.sc;var sx=0,sy=0,n=0;for(var i=0;i<C.ins.length;i++)if(C.ins[i]){sx+=i%N;sy+=(i/N|0);n++;}C.sc=n?[sx/n,sy/n]:[N/2,N/2];return C.sc;}
function ringCut(C,g,k){var sc=shapeC(C),T=Math.PI*2,off=C.rng()*T,cuts=[];for(var i=0;i<k;i++)cuts.push(((off+i*T/k+(C.rng()-.5)*.45*T/k)%T+T)%T);cuts.sort(function(a,b){return a-b;});
  var sec=new Map();g.cells.forEach(function(ci){var c=C.cells[ci],a=(Math.atan2(c.cy-sc[1],c.cx-sc[0])+T)%T,s=0;while(s<k&&cuts[s]<=a)s++;sec.set(ci,s%k);});
  var n=0;g.cells.forEach(function(ci){C.cells[ci].edges.forEach(function(j){var e=C.edges[j];if(e.br)return;var o=e.a===ci?e.b:e.a;if(!sec.has(o)||sec.get(o)===sec.get(ci))return;e.br=true;crackDraw(C,e);n++;});});return n;}
// 덩어리 나누기
function comps(C){var cs=C.cells,lab=new Int32Array(cs.length).fill(-1),out=[];for(var s=0;s<cs.length;s++){if(!cs[s].alive||lab[s]>=0)continue;var q=[s],L=out.length,g={cells:[],area:0,inA:0,out:0};lab[s]=L;
  while(q.length){var c=q.pop();g.cells.push(c);g.area+=cs[c].area;if(cs[c].inside)g.inA+=cs[c].area;else g.out++;cs[c].edges.forEach(function(k){var e=C.edges[k];if(e.br)return;var o=e.a===c?e.b:e.a;if(cs[o].alive&&lab[o]<0){lab[o]=L;q.push(o);}});}out.push(g);}return out;}
// 덩어리를 판에서 떼어 조각으로
function detach(C,g){var x0=N,y0=N,x1=0,y1=0;g.cells.forEach(function(c){for(var i of C.cells[c].tex){var x=i%N,y=i/N|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}});
  x0=Math.max(0,x0-3);y0=Math.max(0,y0-3);x1=Math.min(N-1,x1+3);y1=Math.min(N-1,y1+3);var w=x1-x0+1,h=y1-y0+1,d=new Uint8Array(w*h*4),b=C.buf,cnt=0;
  g.cells.forEach(function(c){var cl=C.cells[c];cl.alive=false;for(var i of cl.tex){var x=i%N,y=i/N|0,o=((y-y0)*w+(x-x0))*4;d[o]=b[i*4];d[o+1]=b[i*4+1];d[o+2]=b[i*4+2]>200?60:b[i*4+2]*.4;d[o+3]=b[i*4+3];b[i*4+3]=0;cnt++;C.idm[i]=-1;}});
  // 가장자리 부드럽게(한 칸)
  for(var y=y0;y<=y1;y++)mark(C,y);
  return{w:w,h:h,d:d,ox:x0,oy:y0,area:cnt,cx:(x0+w/2),cy:(y0+h/2),cells:g.cells.length,inA:g.inA};}
// 조각 자르기: 조각 안 한 점을 지나는 두 줄
function split(p,lx,ly,R){var a=R()*Math.PI,b=a+Math.PI*(.35+.3*R()),ph=R()*9,lines=[[Math.cos(a),Math.sin(a)],[Math.cos(b),Math.sin(b)]];var nL=p.area>2600?2:(p.area>700?(R()<.6?2:1):1);
  var reg=[];for(var k=0;k<4;k++)reg.push({x0:p.w,y0:p.h,x1:0,y1:0,n:0});var lab=new Uint8Array(p.w*p.h);
  for(var y=0;y<p.h;y++)for(var x=0;x<p.w;x++){var o=y*p.w+x;if(p.d[o*4+3]<60)continue;var dx=x-lx,dy=y-ly,c=0;for(var m=0;m<nL;m++){var L=lines[m],s=-L[1]*dx+L[0]*dy+Math.sin((L[0]*dx+L[1]*dy)*.35+ph+m)*2.2+Math.sin((L[0]*dx+L[1]*dy)*1.3+ph*2)*.9;if(s>0)c|=1<<m;}
    lab[o]=c+1;var r=reg[c];r.n++;if(x<r.x0)r.x0=x;if(x>r.x1)r.x1=x;if(y<r.y0)r.y0=y;if(y>r.y1)r.y1=y;}
  var out=[];reg.forEach(function(r,c){if(!r.n)return;var x0=Math.max(0,r.x0-2),y0=Math.max(0,r.y0-2),x1=Math.min(p.w-1,r.x1+2),y1=Math.min(p.h-1,r.y1+2),w=x1-x0+1,h=y1-y0+1,d=new Uint8Array(w*h*4);
    for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++){var o=y*p.w+x;if(lab[o]!==c+1)continue;var q=((y-y0)*w+(x-x0))*4;d[q]=p.d[o*4];d[q+1]=p.d[o*4+1];d[q+2]=p.d[o*4+2];d[q+3]=p.d[o*4+3];}
    out.push({w:w,h:h,d:d,ox:p.ox+x0,oy:p.oy+y0,area:r.n,lx:x0+w/2,ly:y0+h/2});});return out;}
return{N:N,U:U,SH:SH,build:build,carve:carve,poke:poke,step:step,comps:comps,detach:detach,split:split,smash:smash,ringCut:ringCut,shapeC:shapeC,strOf:strOf,gOf:gOf};
})();
