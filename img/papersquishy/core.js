/* 종이 그림은 작고 안전한 숫자로만 보관해요. */
(function(root,factory){const api=factory();if(typeof module==='object')module.exports=api;else root.PaperCore=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const shapes=['square','cloud','bun','heart','bunny','bear','cat','star','custom']; /* 8 = 직접 그린 모양: outline에 점(0..255)이 들어 있어요 */
 const colors=['#fffdf9','#ffc5d6','#f37eaa','#bca6ed','#91cfe2','#b7d9a1','#f4d581','#bd846d','#2f2730','#ffffff','#fa545f','#30bbbc'];
 const LIMIT={strokes:96,points:2400,code:1800,raw:6000,items:48,storage:600000};
 const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 const OUT={min:24,max:96,area:1200}; /* 11/11: 48→96점(머그 손잡이처럼 가는 곳도 남게). 옛 코드(48점 이하)도 그대로 읽혀요 */
 // 직접 그린 모양 검사: 선끼리 겹치지 않는 한 바퀴(이웃이 아닌 두 변이 만나면 안 돼요)
 function cross(ax,ay,bx,by,cx,cy,dx,dy){const o=(px,py,qx,qy,rx,ry)=>(qx-px)*(ry-py)-(qy-py)*(rx-px);const d1=o(cx,cy,dx,dy,ax,ay),d2=o(cx,cy,dx,dy,bx,by),d3=o(ax,ay,bx,by,cx,cy),d4=o(ax,ay,bx,by,dx,dy);return ((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0));}
 function selfCrossing(p){const n=p.length/2;for(let i=0;i<n;i++){const i2=(i+1)%n;for(let j=i+2;j<n;j++){const j2=(j+1)%n;if(j2===i)continue;if(cross(p[2*i],p[2*i+1],p[2*i2],p[2*i2+1],p[2*j],p[2*j+1],p[2*j2],p[2*j2+1]))return true;}}return false;}
 function area(p){let a=0;const n=p.length/2;for(let i=0;i<n;i++){const j=(i+1)%n;a+=p[2*i]*p[2*j+1]-p[2*j]*p[2*i+1];}return Math.abs(a)/2;}
 function inside(p,x,y){let c=false;const n=p.length/2;for(let i=0,j=n-1;i<n;j=i++){const xi=p[2*i],yi=p[2*i+1],xj=p[2*j],yj=p[2*j+1];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c;}return c;}
 function checkOutline(o){if(!Array.isArray(o)||o.length%2||o.length<OUT.min*2||o.length>OUT.max*2||o.some(v=>!integer(v,0,255))||area(o)<OUT.area||selfCrossing(o)||!inside(o,128,128))throw Error('invalid');return o.slice();}
 /* 손가락으로 그린 한 줄(0..256 좌표 [x,y,...])을 매끈한 닫힌 모양으로 바꿔요. 너무 작거나 꼬이면 이유를 알려 줘요 */
 function outlineFromStroke(raw){
  let pts=[];for(let i=0;i+1<raw.length;i+=2){const x=+raw[i],y=+raw[i+1];if(!isFinite(x)||!isFinite(y))continue;const l=pts[pts.length-1];if(!l||Math.hypot(x-l[0],y-l[1])>=1)pts.push([x,y]);}
  if(pts.length<8)return {ok:false,reason:'small'};
  const box=a=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const [x,y] of a){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return [x0,y0,x1,y1];};
  let b=box(pts);if(Math.max(b[2]-b[0],b[3]-b[1])<56||Math.min(b[2]-b[0],b[3]-b[1])<24)return {ok:false,reason:'small'};
  // 끝이 시작점을 지나쳐 겹쳤으면 겹친 곳에서 잘라 한 바퀴만 남겨요
  {const n=pts.length,head=Math.max(2,Math.floor(n*.35)),tail=Math.min(n-2,Math.floor(n*.65));let cut=null;
   for(let j=n-2;j>=tail&&!cut;j--)for(let i=0;i<head&&i<j-1;i++){const [ax,ay]=pts[i],[bx,by]=pts[i+1],[cx,cy]=pts[j],[dx,dy]=pts[j+1];if(cross(ax,ay,bx,by,cx,cy,dx,dy)){const d=(bx-ax)*(dy-cy)-(by-ay)*(dx-cx),t=((cx-ax)*(dy-cy)-(cy-ay)*(dx-cx))/d;cut=[i,j,[ax+(bx-ax)*t,ay+(by-ay)*t]];break;}}
   if(cut)pts=[cut[2],...pts.slice(cut[0]+1,cut[1]+1)];}
  if(pts.length<6)return {ok:false,reason:'small'};
  // 같은 간격 192점으로 다시 찍고(닫힌 길) 살짝만 다듬어요(가는 손잡이가 뭉개지지 않게)
  const M=192,seg=[];let L=0;for(let i=0;i<pts.length;i++){const a=pts[i],c=pts[(i+1)%pts.length],l=Math.hypot(c[0]-a[0],c[1]-a[1]);seg.push(l);L+=l;}
  if(L<150)return {ok:false,reason:'small'};
  let q=[];{let i=0,acc=0;for(let k=0;k<M;k++){const want=k*L/M;while(i<pts.length-1&&acc+seg[i]<want){acc+=seg[i];i++;}const a=pts[i],c=pts[(i+1)%pts.length],t=seg[i]?(want-acc)/seg[i]:0;q.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);}}
  const flat=a=>a.reduce((o,p)=>(o.push(p[0],p[1]),o),[]);
  for(let pass=0;pass<12;pass++){q=q.map((p,i)=>{const a=q[(i+M-1)%M],c=q[(i+1)%M];return [(a[0]+2*p[0]+c[0])/4,(a[1]+2*p[1]+c[1])/4];});if(pass>=1&&(pass>=11||!selfCrossing(flat(q))))break;} /* 꼬인 곳이 있으면 조금 더 다듬어 봐요 */
  if(selfCrossing(flat(q)))return {ok:false,reason:'cross'};
  let A=area(flat(q)),P=0;{let w=q;for(let pass=0;pass<4;pass++)w=w.map((p,i)=>{const a=w[(i+M-1)%M],c=w[(i+1)%M];return [(a[0]+2*p[0]+c[0])/4,(a[1]+2*p[1]+c[1])/4];});for(let i=0;i<M;i++){const a=w[i],c=w[(i+1)%M];P+=Math.hypot(c[0]-a[0],c[1]-a[1]);}} /* 통통한지는 옛날만큼 다듬은 둘레로 재요(삐죽한 손떨림은 빼고) */
  if(A<2000)return {ok:false,reason:'small'};if(4*Math.PI*A/(P*P)<.12)return {ok:false,reason:'thin'};
  b=box(q);const k=180/Math.max(b[2]-b[0],b[3]-b[1]),cx=(b[0]+b[2])/2,cy=(b[1]+b[3])/2;
  // 덜 중요한 점부터 빼요(곧은 곳은 적게, 굽은 곳·뾰족한 끝·가는 손잡이는 많이 남아요): 종이 위에서 거의 안 보이는 점은 빼고, 많아도 96점까지
  const tri=(a,p,c)=>Math.abs((p[0]-a[0])*(c[1]-a[1])-(p[1]-a[1])*(c[0]-a[0]))/2;
  const thin=(src,cap,eps)=>{const r=src.slice();const lim=eps/(k*k);while(r.length>24){let best=0,bv=Infinity;for(let i=0;i<r.length;i++){const v=tri(r[(i+r.length-1)%r.length],r[i],r[(i+1)%r.length]);if(v<bv){bv=v;best=i;}}if(r.length<=cap&&bv>=lim)break;r.splice(best,1);}return r;};
  const place=(qq,ox,oy)=>flat(qq.map(([x,y])=>[Math.round(128+(x-cx)*k)+ox,Math.round(128+(y-cy)*k)+oy]));
  const centre=out=>{/* 가운데가 비어 있으면 무게중심으로 맞춰 봐요 */let sx=0,sy=0,sa=0;const n=out.length/2;for(let i=0;i<n;i++){const j=(i+1)%n,c=out[2*i]*out[2*j+1]-out[2*j]*out[2*i+1];sa+=c;sx+=(out[2*i]+out[2*j])*c;sy+=(out[2*i+1]+out[2*j+1])*c;}return sa?[Math.round(128-sx/(3*sa)),Math.round(128-sy/(3*sa))]:[0,0];};
  let why='cross';
  for(const [cap,eps] of [[OUT.max,2],[64,4],[40,Infinity]]){ /* 정수로 반올림하다 꼬이면 점을 줄여 다시 해요(옛날처럼 40점까지) */
   const qq=thin(q,cap,eps);let ox=0,oy=0,out=place(qq,0,0);
   if(!inside(out,128,128)){[ox,oy]=centre(out);out=place(qq,ox,oy);}
   out=out.map(v=>Math.max(0,Math.min(255,v)));
   if(!inside(out,128,128)){why='thin';continue;}
   if(selfCrossing(out)){why='cross';continue;}
   try{return {ok:true,outline:checkOutline(out),tf:[k,cx,cy,ox,oy]};} /* tf: 그린 자리 → 종이 자리(128+(x-cx)*k+ox): 사진도 똑같이 옮겨요 */catch{why='cross';}
  }
  return {ok:false,reason:why};
 }
 function validate(d){
  if(!d||typeof d!=='object'||Object.keys(d).some(k=>!['v','shape','color','sparkle','strokes','photo','outline'].includes(k))||d.v!==1||!integer(d.shape,0,8)||(d.shape===8)!==(d.outline!==undefined)||!integer(d.color,0,11)||!integer(d.sparkle,0,1)||!Array.isArray(d.strokes)||d.strokes.length>LIMIT.strokes)throw Error('invalid');
  let total=0;const strokes=d.strokes.map(s=>{if(!Array.isArray(s)||s.length!==4||!integer(s[0],0,8)||!integer(s[1],0,11)||!integer(s[2],1,24)||!Array.isArray(s[3])||s[3].length<2||s[3].length%2||s[3].length>1200)throw Error('invalid');total+=s[3].length/2;if(total>LIMIT.points||s[3].some(p=>!integer(p,0,255)))throw Error('invalid');return [s[0],s[1],s[2],s[3].slice()];});
  const out={v:1,shape:d.shape,color:d.color,sparkle:d.sparkle,strokes};if(d.shape===8)out.outline=checkOutline(d.outline);
  /* 사진 넣기(기기 안에서만, 작은 jpeg): [사진, 가운데 x, y, 긴 변 크기(, 1=사진으로 만들기: 모양 안을 꽉 채워요 / 2=사진 모양대로: 종이 한 장 크기 사진 / 3=사진 붙이기 스티커: 물건만 오린 윤곽 점(사진 안 0..255) / 4=사진 붙이기 카드: 물건을 못 찾아 하얀 테두리 사진 카드)]. 공유 코드에는 안 실려요 */
  if(d.photo!==undefined){const p=d.photo;const cutOk=c=>Array.isArray(c)&&c.length>=24&&c.length<=192&&!(c.length%2)&&c.every(v=>integer(v,0,255));if(!Array.isArray(p)||!(p.length===4||(p.length===5&&(p[4]===1||p[4]===2||p[4]===4))||(p.length===6&&p[4]===3&&cutOk(p[5])))||typeof p[0]!=='string'||!p[0].startsWith('data:image/jpeg;base64,')||p[0].length>60000||!integer(p[1],0,255)||!integer(p[2],0,255)||!integer(p[3],24,255))throw Error('invalid');out.photo=p.slice();if(p.length===6)out.photo[5]=p[5].slice();}
  return out;
 }
 function blank(shape=1,color=0){return {v:1,shape,color,sparkle:0,strokes:[]};}
 function preset(n=0,rare=false){const d=blank([1,5,6,4,7,3,2,0][n%8],[0,6,3,1,4,1,0,5][n%8]);d.sparkle=+rare;d.strokes=[[4,8,16,[128,139]],[5,2,18,[128,157]],[6,n%2?2:6,17,[78,85]],[7,3,12,[175,91]]];return d;}
 function crc(a){let c=0xffffffff;for(const x of a){c^=x;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);}return (c^0xffffffff)>>>0;}
 // LZSS: 풀린 길이를 먼저 확인해서 큰 입력도 막아요.
 function pack(a){const out=[];for(let i=0;i<a.length;){let flags=0,chunk=[];for(let b=0;b<8&&i<a.length;b++){let best=0,off=0;for(let j=Math.max(0,i-1024);j<i;j++){let n=0;while(n<18&&i+n<a.length&&a[j+n]===a[i+n])n++;if(n>best){best=n;off=i-j;}}if(best>=3){flags|=1<<b;const v=((off-1)<<4)|(best-3);chunk.push(v>>8,v&255);i+=best;}else chunk.push(a[i++]);}out.push(flags,...chunk);}return Uint8Array.from(out);}
 function unpack(a,len){if(!integer(len,4,LIMIT.raw))throw Error('invalid');const out=[];let i=0;while(i<a.length&&out.length<len){const flags=a[i++];for(let b=0;b<8&&out.length<len;b++){if(flags&(1<<b)){if(i+1>=a.length)throw Error('invalid');const v=(a[i++]<<8)|a[i++],off=(v>>4)+1,n=(v&15)+3;if(off>out.length||out.length+n>len)throw Error('invalid');for(let j=0;j<n;j++)out.push(out[out.length-off]);}else {if(i>=a.length)throw Error('invalid');out.push(a[i++]);}}}if(out.length!==len||i!==a.length)throw Error('invalid');return Uint8Array.from(out);}
 function binary(d){const out=[d.shape,d.color,d.sparkle,d.strokes.length];if(d.shape===8)out.push(d.outline.length/2,...d.outline); /* 직접 그린 모양: 점 개수 + 점들(옛 코드에는 없어서 옛 코드는 그대로 읽혀요) */for(const [t,c,w,p] of d.strokes){out.push(t,c,w,p.length/2>>8,p.length/2&255,...p);}return Uint8Array.from(out);}
 function fromBinary(a){if(a.length<4)throw Error('invalid');let i=4;const d={v:1,shape:a[0],color:a[1],sparkle:a[2],strokes:[]};if(a[3]>LIMIT.strokes)throw Error('invalid');if(a[0]===8){const n=a[i++];if(!integer(n,OUT.min,OUT.max)||i+2*n>a.length)throw Error('invalid');d.outline=Array.from(a.slice(i,i+2*n));i+=2*n;}for(let n=0;n<a[3];n++){if(i+5>a.length)throw Error('invalid');const t=a[i++],c=a[i++],w=a[i++],len=((a[i++]<<8)|a[i++])*2;if(!len||len>1200||i+len>a.length)throw Error('invalid');d.strokes.push([t,c,w,Array.from(a.slice(i,i+len))]);i+=len;}if(i!==a.length)throw Error('invalid');return validate(d);}
 function encode(d){d=validate(d);for(let stride=1;stride<=32;stride++){const copy=validate(d);for(const s of copy.strokes){if(s[0]>3)continue;const p=s[3],q=[];for(let i=0;i<p.length;i+=2*stride)q.push(p[i],p[i+1]);if(q[q.length-2]!==p[p.length-2]||q[q.length-1]!==p[p.length-1])q.push(...p.slice(-2));s[3]=q;}const raw=binary(copy),z=pack(raw),sum=crc(raw).toString(16).padStart(8,'0');const code='PSQ1.'+raw.length.toString(36)+'.'+sum+'.'+btoa(String.fromCharCode(...z)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');if(code.length<=LIMIT.code)return {code,drawing:copy,simplified:stride>1};}throw Error('large');}
 function decode(code){if(typeof code!=='string'||code.length>LIMIT.code+20)throw Error('invalid');code=code.trim();const m=/^PSQ1\.([0-9a-z]{1,3})\.([0-9a-f]{8})\.([A-Za-z0-9_-]+)$/.exec(code);if(!m||code.length>LIMIT.code)throw Error('invalid');const len=parseInt(m[1],36);const z=Uint8Array.from(atob(m[3].replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));const raw=unpack(z,len);if(crc(raw)!==parseInt(m[2],16))throw Error('invalid');return fromBinary(raw);}
 function read(storage){const raw=storage.getItem('papersquishy-v1');if(!raw)return [];if(raw.length>LIMIT.storage)throw Error('storage');const list=JSON.parse(raw);if(!Array.isArray(list)||list.length>LIMIT.items)throw Error('storage');const ids=new Set();return list.map(r=>{if(!r||typeof r.id!=='string'||!/^[a-z0-9-]{1,60}$/.test(r.id)||ids.has(r.id))throw Error('storage');ids.add(r.id);return {id:r.id,d:validate(r.d)};});}
 function write(storage,list){if(list.length>LIMIT.items)throw Error('full');const raw=JSON.stringify(list.map(r=>({id:r.id,d:validate(r.d)})));if(raw.length>LIMIT.storage)throw Error('full');storage.setItem('papersquishy-v1',raw);return list;}
 return {shapes,colors,LIMIT,validate,outlineFromStroke,blank,preset,encode,decode,read,write,pack,unpack,crc};
});
