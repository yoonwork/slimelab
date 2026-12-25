import * as THREE from '../../three.module.min.js';
import {patternOf,paintPattern,patternMesh,paperRelief,tapeSurface,wraps} from './patterns.js';
const C=window.PaperCore;
const paths=[
 'M45 38 Q38 38 38 45 L38 211 Q38 218 45 218 L211 218 Q218 218 218 211 L218 45 Q218 38 211 38 Z' /* 종이라서 모서리는 뾰족하게(사용자 11/11) */,
 'M51 192 C12 183 15 137 48 125 C32 91 63 62 94 76 C103 39 155 37 171 73 C210 57 240 94 222 126 C250 153 228 192 201 192 Z',
 'M34 174 C31 114 64 62 128 55 C190 60 227 111 223 174 Q218 208 186 208 L69 208 Q38 207 34 174 Z',
 'M128 218 C99 196 27 148 29 93 C31 37 102 29 128 76 C157 28 227 37 228 93 C231 146 155 200 128 218 Z',
 'M64 107 C42 37 59 17 80 34 L109 95 Q126 90 142 95 L171 34 C191 15 213 40 191 109 C233 154 213 216 130 220 C47 219 23 157 64 107 Z',
 'M58 89 C15 57 50 14 87 52 Q128 36 168 52 C208 14 243 60 201 91 C239 139 219 216 129 220 C36 216 19 139 58 89 Z',
 'M49 109 L43 39 Q44 28 57 37 L99 70 Q128 61 157 70 L199 37 Q212 29 213 41 L207 109 C247 171 210 218 129 218 C46 218 9 171 49 109 Z',
 'M128 25 Q131 25 135 36 L158 90 L218 94 Q233 95 221 108 L178 149 L191 210 Q194 224 180 216 L128 184 L75 216 Q62 224 65 210 L78 149 L35 108 Q23 95 38 94 L98 90 L121 36 Q125 25 128 25 Z'
];
/* 모양: 숫자(정해진 모양) 또는 그림(d). 직접 그린 모양(8)은 점을 이어 매끈한 곡선으로 그려요 */
const OUTLINES=new Map();
export function outline(s){if(s&&typeof s==='object'){if(s.shape===8&&Array.isArray(s.outline))return customPath(s.outline);s=s.shape;}return new Path2D(paths[s]||paths[0]);}
function customPath(p){const key=p.join(',');let path=OUTLINES.get(key);if(path)return path;const n=p.length/2,m=i=>{const a=i%n,b=(i+1)%n;return [(p[2*a]+p[2*b])/2,(p[2*a+1]+p[2*b+1])/2];};path=new Path2D();const s0=m(n-1);path.moveTo(s0[0],s0[1]);for(let i=0;i<n;i++){const e=m(i);path.quadraticCurveTo(p[2*i],p[2*i+1],e[0],e[1]);}path.closePath();if(OUTLINES.size>24)OUTLINES.clear();OUTLINES.set(key,path);return path;}
const PHOTOS=new Map(); /* 넣은 사진: 한 번 불러 두고, 다 불러지면 'paperphoto'로 다시 그리게 알려요 */
function photoImg(src){let im=PHOTOS.get(src);if(!im){if(PHOTOS.size>8)PHOTOS.clear();im=new Image();im.onload=()=>{try{window.dispatchEvent(new Event('paperphoto'));}catch{}};im.src=src;PHOTOS.set(src,im);}return im;}
// 사진 붙이기: 인쇄한 스티커처럼 불투명하게. 3=물건만 오린 모양 + 하얀 테두리, 4·옛 사진=하얀 테두리 둥근 사진 카드(iOS 15: roundRect 없이 그려요)
const STICK=new Map();
function stickPath(p,w,h){const key=w.toFixed(2)+'|'+h.toFixed(2)+'|'+(p[4]===3?p[5].join(','):'card');let path=STICK.get(key);if(path)return path;path=new Path2D();
 if(p[4]===3){const c=p[5],n=c.length/2,X=i=>(c[2*(i%n)]/255-.5)*w,Y=i=>(c[2*(i%n)+1]/255-.5)*h;path.moveTo((X(n-1)+X(0))/2,(Y(n-1)+Y(0))/2);for(let i=0;i<n;i++)path.quadraticCurveTo(X(i),Y(i),(X(i)+X(i+1))/2,(Y(i)+Y(i+1))/2);path.closePath();}
 else{const r=Math.min(w,h)*.08,x=-w/2,y=-h/2;path.moveTo(x+r,y);path.arcTo(x+w,y,x+w,y+h,r);path.arcTo(x+w,y+h,x,y+h,r);path.arcTo(x,y+h,x,y,r);path.arcTo(x,y,x+w,y,r);path.closePath();}
 if(STICK.size>16)STICK.clear();STICK.set(key,path);return path;}
function sticker(ctx,im,p,w,h){const path=stickPath(p,w,h),bw=Math.max(2.4,Math.max(w,h)*.045);ctx.save();ctx.translate(p[1],p[2]);ctx.lineJoin='round';ctx.lineWidth=bw*2;ctx.strokeStyle=ctx.fillStyle='#ffffff';
 ctx.shadowColor='rgba(90,40,70,.28)';ctx.shadowBlur=3;ctx.shadowOffsetY=1;ctx.fill(path);ctx.stroke(path);ctx.shadowColor='rgba(0,0,0,0)';ctx.shadowBlur=0;ctx.shadowOffsetY=0;ctx.stroke(path); /* 하얀 테두리 + 아주 옅은 그림자(붙인 스티커처럼) */
 ctx.clip(path);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();}
function star(ctx,x,y,r,color){ctx.fillStyle=color;ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.45:r;ctx.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr);}ctx.closePath();ctx.fill();}
export function draw(d,canvas,decor=false,block=false,bleed=false,back=false){const pattern=patternOf(d),layers=wraps(d);const ctx=canvas.getContext('2d');const size=canvas.width;ctx.clearRect(0,0,size,canvas.height);if(bleed){ctx.fillStyle=block?(d.color===11?'#2f86f0':d.color===10?'#f23a4e':'#3fb950'):C.colors[d.color];ctx.fillRect(0,0,size,canvas.height);} /* 3D용 그림은 모양 밖도 종이 색으로 채워요: 가장자리가 까맣게 찍히던 것(사용자 11/11) */ctx.save();ctx.scale(size/256,canvas.height/256);ctx.save();ctx.clip(outline(d));ctx.fillStyle=block?(d.color===11?'#2f86f0':d.color===10?'#f23a4e':'#3fb950'):C.colors[d.color];ctx.fillRect(0,0,256,256);
 if(!block&&d.color===9){ /* 휴지: 각티슈(얼굴 닦는 부드러운 티슈) 결(사용자 11/11: 꽃무늬·두루마리 휴지 말고). 매끈하고 얇은 종이 + 아주 옅은 섬유 + 부드럽게 접힌 자국. 같은 씨앗이라 다시 그려도 똑같아요 */ let sd=9137;const R=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let k=0;k<60;k++){const x=R()*256,y=R()*256,rr=14+R()*34;ctx.fillStyle=R()<.6?'rgba(255,255,255,.14)':'rgba(175,178,198,.045)';ctx.beginPath();ctx.arc(x,y,rr,0,6.3);ctx.fill();}for(let k=0;k<700;k++){const x=R()*256,y=R()*256,a=R()*6.283,l=3+R()*7;ctx.strokeStyle=R()<.6?'rgba(255,255,255,.35)':'rgba(160,162,185,.07)';ctx.lineWidth=.3+R()*.3;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+Math.cos(a+.5)*l*.5,y+Math.sin(a+.5)*l*.5,x+Math.cos(a)*l,y+Math.sin(a)*l);ctx.stroke();}for(let k=0;k<3;k++){const y0=40+R()*176,a=(R()-.5)*.5;const g=ctx.createLinearGradient(0,y0-10,0,y0+10);g.addColorStop(0,'rgba(170,172,195,0)');g.addColorStop(.48,'rgba(170,172,195,.09)');g.addColorStop(.52,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.save();ctx.translate(128,y0);ctx.rotate(a);ctx.translate(-128,-y0);ctx.fillStyle=g;ctx.fillRect(-40,y0-10,336,20);ctx.restore();}}
 if(pattern)paintPattern(ctx,d,pattern,back);
 if(d.photo&&!block){const im=photoImg(d.photo[0]);if(im.complete&&im.naturalWidth){const m=d.photo[4],k=m===1?d.photo[3]/128*180/Math.min(im.naturalWidth,im.naturalHeight):m===2?d.photo[3]/255*256/Math.max(im.naturalWidth,im.naturalHeight):d.photo[3]/Math.max(im.naturalWidth,im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;if(m===1||m===2)ctx.drawImage(im,d.photo[1]-w/2,d.photo[2]-h/2,w,h);else sticker(ctx,im,d.photo,w,h);}} /* 사진은 종이에 인쇄한 것처럼: 그 위에 그림을 그릴 수 있고, 모양대로 잘려요 */
 if(decor&&!block){let q=1234567;const rnd=()=>(q=(q*16807)%2147483647)/2147483647;for(let i=0;i<1400;i++){const x=rnd()*256,y=rnd()*256,v=rnd();ctx.fillStyle=v<.5?'rgba(120,96,80,.035)':'rgba(255,255,255,.12)';ctx.fillRect(x,y,v*1.6+.4,.5+rnd()*.6);}} /* 진짜 종이처럼 아주 옅은 결(긁힌 선 아님) */
 for(const [tool,color,width,p] of (pattern?[]:d.strokes)){ctx.globalAlpha=1;ctx.strokeStyle=ctx.fillStyle=block?(color===9?'#ffffff':'#171b21'):C.colors[color];ctx.lineWidth=width;ctx.lineCap=ctx.lineJoin='round';const x=p[0],y=p[1];
  if(tool<=3){if(tool===3)ctx.strokeStyle=ctx.fillStyle=C.colors[d.color];if(tool===1)ctx.globalAlpha=.48;ctx.beginPath();ctx.moveTo(x,y);for(let i=2;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);if(p.length===2){ctx.arc(x,y,width/2,0,7);ctx.fill();}else ctx.stroke();if(tool===2){ctx.globalAlpha=.3;ctx.fillStyle=C.colors[d.color];for(let i=0;i<p.length;i+=2)for(let j=0;j<7;j++){const a=(i*37+j*19)%31;ctx.fillRect(p[i]+Math.sin(a)*width*.4,p[i+1]+Math.cos(a*2)*width*.4,.8,.8);}}}
  else if(tool===4){ctx.fillStyle=C.colors[color];for(const dx of [-26,26]){ctx.beginPath();ctx.ellipse(x+dx,y-5,4,6,0,0,7);ctx.fill();ctx.fillStyle='#fff9ed';ctx.fillRect(x+dx-1,y-8,1.8,2);ctx.fillStyle=C.colors[color];}ctx.lineWidth=2.3;ctx.beginPath();ctx.moveTo(x-9,y+9);ctx.quadraticCurveTo(x-3,y+16,x,y+10);ctx.quadraticCurveTo(x+4,y+16,x+9,y+9);ctx.stroke();}
  else if(tool===5){ctx.globalAlpha=.5;for(const dx of [-37,37]){ctx.beginPath();ctx.ellipse(x+dx,y-5,width*.7,width*.38,-.07,0,7);ctx.fill();}}
  else if(tool===6)star(ctx,x,y,width,block?'#171b21':C.colors[color]);
  else if(tool===7){for(let i=0;i<5;i++){const a=i*6.283/5;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*width*.55,y+Math.sin(a)*width*.55,width*.42,width*.42,0,0,7);ctx.fill();}ctx.fillStyle='#f4d581';ctx.beginPath();ctx.arc(x,y,width*.3,0,7);ctx.fill();}
  else {ctx.beginPath();ctx.moveTo(x,y+width*.7);ctx.bezierCurveTo(x-width*1.5,y-width*.2,x-width*.5,y-width*1.2,x,y-width*.4);ctx.bezierCurveTo(x+width*.5,y-width*1.2,x+width*1.5,y-width*.2,x,y+width*.7);ctx.fill();}
 }
 ctx.globalAlpha=1;
 if(decor&&(pattern||layers)){if(pattern)paperRelief(ctx,pattern);tapeSurface(ctx,layers,back);}
 else {
 let plain=null;if(decor){/* 버튼 스퀴시(block)도 테이프 뒤에 원래 색을 다시 비춰 테이프가 은은하게 */plain=document.createElement('canvas');plain.width=size;plain.height=canvas.height;plain.getContext('2d').drawImage(canvas,0,0);} /* 테이프 붙이기 전 그림 */
 if(decor){
 const shine=ctx.createLinearGradient(45,20,210,220);shine.addColorStop(0,'#ffffff00');shine.addColorStop(.32,'#ffffff08');shine.addColorStop(.37,'#ffffff77');shine.addColorStop(.41,'#ffffff0a');shine.addColorStop(.7,'#ffffff00');shine.addColorStop(.74,'#ffffff44');shine.addColorStop(.78,'#ffffff00');ctx.fillStyle=shine;ctx.fillRect(0,0,256,256);
 /* 11/18 사용자 '테이프가 마지막에는 안 붙어요·왁스에 넣어도 테이프 모양이 안 가요': 붙이는 동안 보이던 띠 5개(위에서 17%부터 13%씩, 폭 9~91%)와 똑같은 자리·모양으로 선명하게 남겨요 */
 for(let i=0;i<5;i++){const y=(17+i*13)*2.56,h=13*2.56;const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#ffffffaa');g.addColorStop(.18,'#ffffff44');g.addColorStop(.8,'#ffffff30');g.addColorStop(1,'#ffffff99');ctx.fillStyle=g;ctx.fillRect(23,y,210,h);ctx.strokeStyle='#ffffffcc';ctx.lineWidth=1;ctx.strokeRect(23.5,y+.5,209,h-1);ctx.fillStyle='#8572821a';ctx.fillRect(24,y+h,208,1.2);
  /* 11/18 '테이프 빤짝빤짝이 왁스에 안 따라와요': 띠마다 비스듬한 반짝 줄 두 개와 작은 별빛을 그림에 굽어요(왁스에서도 그대로 보여요) */
  ctx.save();ctx.beginPath();ctx.rect(23,y,210,h);ctx.clip();for(const [o,w2,al] of [[.22,7,'cc'],[.58,3,'99'],[.8,2,'88']]){const x=23+210*o+i*9%40;const gr=ctx.createLinearGradient(x-w2,y,x+w2+h*.5,y+h);gr.addColorStop(0,'#ffffff00');gr.addColorStop(.5,'#ffffff'+al);gr.addColorStop(1,'#ffffff00');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w2*2,y);ctx.lineTo(x+w2*2-h*.5,y+h);ctx.lineTo(x-h*.5,y+h);ctx.closePath();ctx.fill();}ctx.restore();
  for(let k=0;k<3;k++){const sx=40+((i*61+k*83)%176),sy=y+5+((i*7+k*11)%(Math.max(1,Math.floor(h-10))));star(ctx,sx,sy,2.2+k%2,'#ffffff');}}
 /* 까칠까칠해 보이던 짧은 긁힌 선은 뺐어요(사용자 11/10) */
 if(!block){ /* 진짜 종이 스퀴시처럼: 가장자리 그늘, 모서리에서 안으로 잡힌 부드러운 구김, 테이프에 비친 빛줄기 */
  const ao=ctx.createRadialGradient(128,128,58,128,128,132);ao.addColorStop(0,'rgba(120,96,90,0)');ao.addColorStop(.75,'rgba(120,96,90,0)');ao.addColorStop(1,'rgba(120,96,90,0)'); /* 가장자리 거뭇한 그늘 뺌(사용자 11/11) */ctx.fillStyle=ao;ctx.fillRect(0,0,256,256);
  let q=424242;const rnd=()=>(q=(q*16807)%2147483647)/2147483647;ctx.lineCap='round';
  for(let k=0;k<14;k++){const a=k/14*6.283+rnd()*.3,r0=122,r1=58+rnd()*30,c=Math.cos(a),s2=Math.sin(a),x0=128+c*r0,y0=128+s2*r0,x1=128+c*r1+rnd()*10-5,y1=128+s2*r1+rnd()*10-5;
   const sh=ctx.createLinearGradient(x0,y0,x1,y1);sh.addColorStop(0,'rgba(105,85,82,0)');sh.addColorStop(1,'rgba(105,85,82,0)');ctx.strokeStyle=sh;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
   const hi=ctx.createLinearGradient(x0,y0,x1,y1);hi.addColorStop(0,'rgba(255,255,255,.75)');hi.addColorStop(1,'rgba(255,255,255,0)');ctx.strokeStyle=hi;ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(x0-s2*3,y0+c*3);ctx.lineTo(x1-s2*3,y1+c*3);ctx.stroke();}
  for(const [x,y,l,w,al] of (d.color===9?[[58,52,62,5,.8],[150,196,58,4,.6],[188,70,26,3,.65],[70,170,20,2.5,.55],[96,118,44,3,.6],[40,96,30,2.5,.5],[150,140,50,3.5,.55],[120,60,36,2.5,.5],[176,170,28,2.5,.5],[90,206,40,3,.5]]:[[58,52,62,5,.75],[150,196,58,4,.55],[188,70,26,3,.6],[70,170,20,2.5,.5]])){const g2=ctx.createLinearGradient(x,y,x+l,y-l*.35);g2.addColorStop(0,'rgba(255,255,255,0)');g2.addColorStop(.5,'rgba(255,255,255,'+al+')');g2.addColorStop(1,'rgba(255,255,255,0)');ctx.strokeStyle=g2;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+l*.5,y-l*.28,x+l,y-l*.35);ctx.stroke();}
 }}
 if(plain){ /* 11/25 사용자 '색이 왜 이래': 테이프 빛줄기가 그림을 하얗게 덮어 선이 끊기고 눈이 지워지던 것 — 색과 선을 테이프 밑에서 다시 비치게 */
  ctx.globalAlpha=.8;ctx.drawImage(plain,0,0,256,256);ctx.globalAlpha=1;} /* 칠한 색 그대로 나오게 */
 if(decor){ /* 11/26 사용자 '테이프 붙여 줬는데 테이프는 안 붙여져 있어': 흰 종이에서는 흰 테이프 띠가 안 보이고, 색을 다시 비추면서 띠가 거의 지워졌어요.
   색을 비춘 뒤에 띠의 가장자리(위쪽 흰 줄·아래쪽 옅은 그림자·양 끝)와 비닐 빛만 얇게 한 번 더 그려요(그림 색은 그대로) */
  for(let i=0;i<5;i++){const y=(17+i*13)*2.56,h=13*2.56;ctx.save();ctx.beginPath();ctx.rect(23,y,210,h);ctx.clip();
   const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(140,160,205,.16)');g.addColorStop(.22,'rgba(140,160,205,.03)');g.addColorStop(.78,'rgba(140,130,170,.03)');g.addColorStop(1,'rgba(120,105,150,.17)');ctx.fillStyle=g;ctx.fillRect(23,y,210,h);
   for(const [o,w2,al] of [[.22,7,.5],[.58,3,.38]]){const x=23+210*o+i*9%40;const gr=ctx.createLinearGradient(x-w2,y,x+w2+h*.5,y+h);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,'+al+')');gr.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w2*2,y);ctx.lineTo(x+w2*2-h*.5,y+h);ctx.lineTo(x-h*.5,y+h);ctx.closePath();ctx.fill();}
   ctx.fillStyle='rgba(255,255,255,.9)';ctx.fillRect(23,y+.3,210,1);ctx.fillStyle='rgba(112,96,128,.26)';ctx.fillRect(23,y+h-1.1,210,1.1);ctx.fillStyle='rgba(112,96,128,.16)';ctx.fillRect(23,y,1,h);ctx.fillRect(232,y,1,h);ctx.restore();}}
 }
 if(d.sparkle)for(let i=0;i<24;i++)star(ctx,34+(i*53)%190,34+(i*79)%185,2+i%3,i%2?'#ffffff':'#e0b75b');
 ctx.restore();ctx.restore();return canvas;}
export function preview(d,size=256,block=false,bleed=false){const c=document.createElement('canvas');c.width=c.height=size;draw(d,c,true,block,bleed);return c;}
let CRINKLE=null; /* 비닐 테이프의 구김: 매끈한 접힘(긁힌 선 아님)으로 반짝이 결이 불규칙해져요 */
function crinkleMap(){if(CRINKLE)return CRINKLE;const n=256,h=new Float32Array(n*n);let q=987654;const rnd=()=>(q=(q*16807)%2147483647)/2147483647;for(let k=0;k<26;k++){const a=rnd()*Math.PI,ca=Math.cos(a),sa=Math.sin(a),o=rnd()*n,w=6+rnd()*22,amp=.4+rnd();for(let y=0;y<n;y++)for(let x=0;x<n;x++){const d=((x*ca+y*sa-o)%n+n)%n;h[y*n+x]+=amp*Math.exp(-Math.pow(Math.min(d,n-d)/w,2));}}
 const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),im=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],dy=h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x];let nx=-dx*1.6,ny=-dy*1.6,nz=1;const l=Math.hypot(nx,ny,nz);const i=(y*n+x)*4;im.data[i]=(nx/l*.5+.5)*255;im.data[i+1]=(ny/l*.5+.5)*255;im.data[i+2]=(nz/l*.5+.5)*255;im.data[i+3]=255;}g.putImageData(im,0,0);CRINKLE=new THREE.CanvasTexture(c);CRINKLE.wrapS=CRINKLE.wrapT=THREE.RepeatWrapping;CRINKLE.repeat.set(1.6,1.6);return CRINKLE;}
/* 납작한 가장자리에서 빛 계산이 깨져 검은 점이 찍히던 것: 테두리는 앞·뒤를 똑바로 보게 */
function rimNormals(g,meta){const n=g.attributes.normal,a=n.array;for(let i=0;i<meta.length;i++){const [x,y,,f,side,,jump]=meta[i],s=jump?1:side?-1:1,k=i*3,l=a[k]*a[k]+a[k+1]*a[k+1]+a[k+2]*a[k+2];if(f>.985){const m=Math.hypot(x,y)||1;a[k]=x/m*.4;a[k+1]=y/m*.4;a[k+2]=s*.917;}else if(jump||!(l>.2)||a[k+2]*s<.3){a[k]=x*.2||0;a[k+1]=y*.2||0;a[k+2]=s;}}n.needsUpdate=true;}
const SQ_TONE=0xcccccc; /* 칠한 색이 빛에 하얗게 뜨지 않게 맞춘 값 */
export class Stage{
 constructor(canvas){this.renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});this.renderer.toneMapping=THREE.NeutralToneMapping??THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.08; /* ACES는 흰 종이를 회색으로 만들어요 */this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));this.scene=new THREE.Scene();this.camera=new THREE.PerspectiveCamera(32,1,.1,30);this.camera.position.set(0,-.6,8);this.camera.lookAt(0,0,0);this.scene.add(new THREE.HemisphereLight(0xffffff,0xf3e9ec,1.2)); /* 아래 빛이 분홍이라 흰 종이가 베이지로 보였어요 */for(const [x,y,z,p] of [[-3,4,5,2.5],[4,-1,3,1.0]]){const l=new THREE.DirectionalLight(0xffffff,p);l.position.set(x,y,z);this.scene.add(l);} /* 어두운 방 반사는 뺐어요: 가파른 가장자리에 검은 점이 비쳤어요(사용자 11/11) */
 this.items=[];this.ray=new THREE.Raycaster();this.ndc=new THREE.Vector2();this.resize();
 /* 화면 칸 크기가 바뀌면(교환하기로 들어갈 때 등) 그림판도 다시 재요 — 안 그러면 스퀴시가 늘어나 보여요 */
 if(typeof ResizeObserver==='function'){this.sizeWatch=new ResizeObserver(()=>this.resize());this.sizeWatch.observe(canvas);}}
 setTrade(enabled){this.trading=enabled;this.exchange=0;this.resize();}
 resize(){
 const r=this.renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return;
 this.renderer.setSize(r.width,r.height,false);this.camera.aspect=r.width/r.height;
 if(this.trading){const z=3/(Math.tan(16*Math.PI/180)*this.camera.aspect);this.camera.position.set(0,-z*.24,z);}
 else {this.camera.position.set(0,-.6,this.camera.aspect<1?7.8/Math.max(.65,this.camera.aspect):7.8);}
 this.camera.lookAt(0,0,0);this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
 if(this.trading)this.layoutTrade();this.dirty=true;
 }
 remove(o){this.scene.remove(o.group);o.geometry.dispose();o.material.map.dispose();o.material.dispose();o.seam.geometry.dispose();o.seam.material.dispose();o.shadow.geometry.dispose();o.shadow.material.map.dispose();o.shadow.material.dispose();this.items=this.items.filter(item=>item!==o);this.dirty=true;}
 clear(){for(const o of [...this.items])this.remove(o);this.exchange=0;}
 layoutTrade(){
 if(!this.trading)return;
 // Screen-relative seats keep both rows and the offered pair in view on tall phones.
 const seats={friend:[.29,.50,.30,0],offer:[.71,.50,.30,0],'friend-no':[.22,.17,.24,0],'friend-extra':[.50,.17,.24,0],'friend-yes':[.78,.17,.24,0],no:[.2,.84,.27,0],more:[.5,.84,.27,0],yes:[.8,.84,.27,0]}; // 모두 반듯하게, 좌우 대칭(사용자: 삐뚤빼뚤하지 않게)
 const plane=new THREE.Plane(new THREE.Vector3(0,0,1),0),point=new THREE.Vector3();
 const alone=!this.items.some(o=>o.role==='offer');if(alone)seats.friend=[.5,.5,.34,0]; /* 내 스퀴시를 아직 안 골랐으면 친구 것을 가운데에 */
 try{const lab=document.querySelector('.friend-item');if(lab)lab.style.left=alone?'50%':'29%'}catch(e){}
 for(const o of this.items){const seat=seats[o.role];if(!seat)continue;let [x,y,size,angle]=seat;
 if(o.role==='friend'||o.role==='offer'){
  const t=this.exchange||0,e=t*t*(3-2*t),other=seats[o.role==='friend'?'offer':'friend'];
  x+=(other[0]-x)*e;y+=(other[1]-y)*e;
  y+=Math.sin(t*Math.PI)*(o.role==='friend'?-.10:.10);
 }
 this.ray.setFromCamera(new THREE.Vector2(x*2-1,1-y*2),this.camera);this.ray.ray.intersectPlane(plane,point);o.group.position.copy(point);
 const width=2*this.camera.position.z*Math.tan(16*Math.PI/180)*this.camera.aspect;
 const extent=o.extent;
 o.baseScale=width*size/extent;o.group.scale.setScalar(o.baseScale);o.group.rotation.set(0,0,angle);
 }
 this.dirty=true;
 }
 swapProgress(progress){this.exchange=progress;this.layoutTrade();}
 add(d,{x=0,y=0,scale=1,role='main',flat=false}={}){
 const test=document.createElement('canvas').getContext('2d'),path=outline(d),isBlock=['no','yes','more','friend-no','friend-yes','friend-extra'].includes(role),N=isBlock&&d.shape!==8?64:96,R=isBlock?12:18,verts=[],uv=[],index=[],meta=[];const edge=[],rad=[];
 const pattern=patternOf(d);
 if(pattern){patternMesh(pattern,verts,uv,index,meta);for(let j=0;j<pattern.points.length;j+=2)edge.push([(pattern.points[j]-128)/64,(128-pattern.points[j+1])/64]);}
 else {
 for(let j=0;j<N;j++){const a=j/N*Math.PI*2;let lo=0,hi=126;for(let k=0;k<12;k++){const r=(lo+hi)/2;if(test.isPointInPath(path,128+Math.cos(a)*r,128+Math.sin(a)*r))lo=r;else hi=r;}edge.push([Math.cos(a)*lo/64,-Math.sin(a)*lo/64]);rad.push(lo);}
 /* 11/27 사용자 '옆에가 좀 늘어난거같은': 부푼 높이를 가운데서 잰 비율(f)로 정하면 좁은 모양(병·길쭉한 것)도 넓은 모양만큼 두꺼워져 옆면이 길게 늘어나 보였어요.
  이제 테두리까지 실제 거리(u)로 부풀리고, 좁은 모양은 그만큼 얇게(k) 해요. 넓은 모양은 거의 그대로예요 */
 const segDist=(x,y)=>{let m=1e9;for(let j=0;j<N;j++){const [ax,ay]=edge[j],[bx,by]=edge[(j+1)%N],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));m=Math.min(m,Math.hypot(x-ax-dx*t,y-ay-dy*t));}return m;};
 let dMax=1e-3;const dist=[];for(let r=0;r<=R;r++)for(let j=0;j<N;j++){const f=r/R,v=segDist(edge[j][0]*f,edge[j][1]*f);dist.push(v);if(v>dMax)dMax=v;}
 const thick=isBlock?1:Math.pow(Math.min(1,dMax/1.2),.7);
 for(let side=0;side<2;side++)for(let r=0;r<=R;r++)for(let j=0;j<N;j++){const f=r/R,u=1-Math.min(1,dist[r*N+j]/dMax),[ex,ey]=edge[j],xx=ex*f,yy=ey*f;const z=(side?-1:1)*(isBlock?(.11+.42*Math.pow(Math.max(0,1-f*f),.36)):(f>.985?0:(d.color===9?1.55*(1+f*(.1*Math.sin(Math.atan2(yy,xx)*3+1)+.07*Math.sin(Math.atan2(yy,xx)*5+2))):1)*thick*(.03+.46*Math.pow(Math.max(0,1-Math.pow(u,d.color===9?2.6:3.4)),.5)+.011*Math.sin(Math.atan2(yy,xx)*26+(side?1.3:0))*Math.max(0,(f-.72)/.25)*(1-f)*5+.006*Math.sin(Math.atan2(yy,xx)*7)*f*f)));verts.push(xx,yy,z);uv.push((xx*64+128)/256,(yy*64+128)/256);meta.push([xx,yy,z,f,side,Math.sin(f*82+Math.atan2(yy,xx)*17)*.0018*Math.pow(f,5),(isBlock?side===1:f>.3&&Math.max(Math.abs(rad[j]-rad[(j+1)%N]),Math.abs(rad[j]-rad[(j+N-1)%N]),Math.abs(rad[j]-rad[(j+2)%N])*.6,Math.abs(rad[j]-rad[(j+N-2)%N])*.6)>9)?1:0]);/* 7번째 값: 뒤판이어도 빛 방향을 앞으로 둘 꼭짓점 */if(r<R){const a=side*(R+1)*N+r*N+j,b=side*(R+1)*N+r*N+(j+1)%N,c=a+N,e=b+N;if(!side)index.push(a,b,c,b,e,c);else index.push(a,c,b,b,c,e);}}
 const off=(R+1)*N;if(isBlock)/* 스퀴시는 앞뒤가 테두리에서 바로 만나요(옆면 띠가 검게 나오던 것) */for(let j=0;j<N;j++){const a=R*N+j,b=R*N+(j+1)%N;index.push(a,b,a+off,b,b+off,a+off);}
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(verts,3).setUsage(THREE.DynamicDrawUsage));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(index);geometry.computeVertexNormals();rimNormals(geometry,meta);
 let sheet=preview(d,isBlock?256:512,isBlock,!pattern);
 if(pattern){
   const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=512;
   const g=atlas.getContext('2d');g.fillStyle='#413638';g.fillRect(0,0,1024,512);g.drawImage(sheet,0,0);
   draw(d,sheet,true,false,false,true);g.drawImage(sheet,512,0);sheet=atlas;
 }
 const texture=new THREE.CanvasTexture(sheet);texture.colorSpace=THREE.SRGBColorSpace;const material=new THREE.MeshPhysicalMaterial({map:texture,color:isBlock?0xffffff:SQ_TONE,toneMapped:isBlock,/* 구김 노멀맵은 뺐어요: 옆면에서 계산이 깨져 가장자리에 검은 점이 찍혔어요(사용자 11/11). 구김은 그림에 그려 넣어요 */emissive:isBlock?0x000000:0xffffff,emissiveMap:isBlock?null:texture,emissiveIntensity:isBlock?0:.3,roughness:isBlock?.3:.78, /* 옆면·모서리가 검게 그늘지지 않게 종이 색을 살짝 밝혀요(사용자 11/11) */metalness:0,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:isBlock?.7:1.1,side:isBlock?THREE.DoubleSide:THREE.FrontSide}); if(pattern||wraps(d)){
   const layers=wraps(d);material.roughness=.56-layers*.018;material.clearcoatRoughness=Math.max(.12,.37-layers*.023);
   material.clearcoatNormalMap=crinkleMap();material.clearcoatNormalScale.setScalar(.24+.09*layers);
   material.emissiveIntensity=.09;material.specularIntensity=.48;material.clearcoat=.7;
 } /* 종이(거친 결) 위에 투명 테이프(반들반들) */const mesh=new THREE.Mesh(geometry,material),group=new THREE.Group();group.add(mesh);group.position.set(x,y,0);group.scale.setScalar(scale);group.rotation.set(.08,-.12,role==='main'?-.06:role==='no'?.13:-.12);
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=256;const sc=shadowCanvas.getContext('2d');sc.fillStyle='#806070';sc.shadowColor='#806070';sc.shadowBlur=15;sc.fill(outline(d));const shadowTex=new THREE.CanvasTexture(shadowCanvas);const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4,4),new THREE.MeshBasicMaterial({map:shadowTex,transparent:true,opacity:.24,depthWrite:false}));shadow.position.set(.1,-.2,-.6);group.add(shadow);
 const seam=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(edge.map(([x,y])=>new THREE.Vector3(x,y,0))),new THREE.LineBasicMaterial({color:0xe6dcdc,transparent:true,opacity:.35}));seam.visible=false;group.add(seam); /* 테두리 선은 숨겨요: 옆면과 겹쳐 점선처럼 거뭇하게 보였어요(사용자 11/11) */this.scene.add(group);const o={group,mesh,geometry,material,seam,shadow,meta,isBlock,wrapped:!!wraps(d),baseScale:scale,bounce:0,bounceVelocity:0,extent:Math.max(...edge.map(v=>v[0]))-Math.min(...edge.map(v=>v[0])),role,inflate:flat?0:1,target:flat?0:1,dents:[],d};mesh.userData.item=o;this.items.push(o);this.dirty=true;return o;
 }
 hit(e){const r=this.renderer.domElement.getBoundingClientRect();this.ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.ray.setFromCamera(this.ndc,this.camera);const hit=this.ray.intersectObjects(this.items.map(o=>o.mesh))[0];if(!hit)return null;const p=hit.object.worldToLocal(hit.point.clone());return {item:hit.object.userData.item,x:p.x,y:p.y,side:p.z<0?1:0};} /* 11/26 사용자 '뒷부분은 안 눌리네': 어느 면을 눌렀는지도 같이 */
 dent(hit,id){let d=hit.item.dents.find(x=>x.id===id);if(!d){d={id,x:hit.x,y:hit.y,side:hit.side||0,depth:0,held:true};hit.item.dents.push(d);if(hit.item.dents.length>8)hit.item.dents.shift();}d.x=hit.x;d.y=hit.y;d.side=hit.side||0;d.held=true;}
 release(id){for(const o of this.items)for(const d of o.dents)if(id===undefined||d.id===id)d.held=false;}
 frame(dt,time){let dirty=this.dirty;this.dirty=false;for(const o of this.items){
 if(o.isBlock){const target=o.dents.some(d=>d.held)?.15:0;
 if(target||Math.abs(o.bounce)>.0001||Math.abs(o.bounceVelocity)>.0001){
  o.bounceVelocity+=(target-o.bounce)*180*dt;o.bounceVelocity*=Math.exp(-13*dt);o.bounce+=o.bounceVelocity*dt;
  o.group.scale.set(o.baseScale*(1+o.bounce*.3),o.baseScale*(1+o.bounce*.15),o.baseScale*(1-o.bounce));dirty=true;
 }else o.group.scale.setScalar(o.baseScale);}
 const moving=Math.abs(o.target-o.inflate)>.0005||o.dents.length>0;if(moving||!o.ready){o.ready=true;dirty=true;o.inflate+=(o.target-o.inflate)*Math.min(1,dt*3);for(const d of o.dents)d.depth+=((d.held?.85:0)-d.depth)*Math.min(1,dt*(d.held?12:o.wrapped?1.12:1.9));o.dents=o.dents.filter(d=>d.held||d.depth>.001);const pos=o.geometry.attributes.position;for(let i=0;i<o.meta.length;i++){const [x,y,z,f,side,crinkle]=o.meta[i];let dip=0;for(const d of o.dents)if((d.side||0)===side)dip+=d.depth*Math.exp(-((x-d.x)**2+(y-d.y)**2)/(o.wrapped?.32:.22));if(o.wrapped){
   let pushX=0,pushY=0,flatten=0;
   for(const d of o.dents){const dx=x-d.x,dy=y-d.y,r2=dx*dx+dy*dy;const shoulder=d.depth*Math.exp(-r2/.60);
     pushX+=dx*shoulder*.46;pushY+=dy*shoulder*.42;flatten=Math.max(flatten,d.depth);}
   pos.array[i*3]=x*(1+.047*flatten)+pushX;pos.array[i*3+1]=y*(1-.045*flatten)+pushY;
 }
 pos.array[i*3+2]=z*(.05+.95*o.inflate)+(side?Math.min(-z*1.75,dip*(1-f*.5)) /* 뒷면은 앞쪽(+z)으로 들어가요 */:-Math.min(z*1.75,dip*(1-f*.5)))+crinkle*o.inflate;}pos.needsUpdate=true;o.geometry.computeVertexNormals();rimNormals(o.geometry,o.meta);}
 if(o.d.sparkle&&Math.floor(time/80)!==o.shimmer){o.shimmer=Math.floor(time/80);o.material.roughness=.21+.045*Math.sin(time*.002);dirty=true;}}
 if(dirty)this.renderer.render(this.scene,this.camera);}

 dispose(){this.clear();this.renderer.dispose();this.renderer.forceContextLoss();}
}
