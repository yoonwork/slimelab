// Numeric shape IDs belong to the original five silhouettes in saved albums.
const tipShapes=['round','oval','squoval','square','almond','coffin','stiletto','lipstick','edge','flare'];
const tipNames=['숏 라운드','오벌','스쿼벌','스퀘어','아몬드','코핀','스틸레토','립스틱','에지','덕 플레어'];
const tipLengths=['짧게','중간','길게','아주 길게'];
const baseNames=['투명','프로스트 클리어','밀키 화이트','누드 핑크','커버 베이지','베이비 핑크 젤리','라벤더 젤리','아쿠아 젤리','글리터 클리어','오로라 글라스','핑크 화이트 옴브레','화이트 프렌치','실버 캣아이','토터스셸'];
const surfaceNames=['평평한 표면','곡면','입체 능선','퀼팅'];
const defaultTip=()=>({shape:'almond',length:1,base:0,surface:1});
const handLength=[1.28,1.65,2,2.45];
const flareWidth=1.38;
function validTip(t){
 if(!t||!Number.isInteger(t.length))return false;
 if(Number.isInteger(t.shape))return t.shape>=0&&t.shape<5&&t.length>=0&&t.length<3;
 return tipShapes.includes(t.shape)&&t.length>=0&&t.length<(t.shape==='round'?3:4)&&
  Number.isInteger(t.base)&&!!baseNames[t.base]&&Number.isInteger(t.surface)&&!!surfaceNames[t.surface];
}
// 11/25: 손 그림에서 딴 뿌리선은 양 끝이 뚝 끊겨 팁이 깨진 것처럼 보였어요. 팁은 좌우 대칭의 매끈한 곡선으로(깊이만 손가락에 맞춰요)
const tipShoulder=n=>(tracedEdge(-.5,n,1)+tracedEdge(.5,n,1))/2;
function smoothRoot(x,n){
 const s=tipShoulder(n),u=Math.min(1,Math.abs(x)*2);
 return .5-(.5-s)*(1-Math.sqrt(1-u**4.4));
}
function tipRoot(x,n){
 const t=n.tip;
 if(typeof t.shape==='number')return .25+.25*capRoot(x);
 if(t.shape==='flare'){
  const u=Math.abs(x)*flareWidth;
  if(u>.5){
   const shoulder=.5+(tipShoulder(n)-.5)/handLength[t.length];
   const progress=(u-.5)/((flareWidth-1)/2);
   return shoulder-progress*(shoulder+.49);
  }
  x*=flareWidth;
 }
 return .5+(smoothRoot(x,n)-.5)/handLength[t.length];
}
function silhouette(x,n){
 const t=n.tip,u=Math.min(1,Math.abs(x)*2);
 if(typeof t.shape==='number')return tipEdge(x,t.shape);
 const shoulder=.5+((tracedEdge(-.5,n,1)+tracedEdge(.5,n,1))/2-.5)/handLength[t.length];
 let rise;
 switch(t.shape){
 case 'round':rise=.39*(1-Math.sqrt(1-u*u));break;
 case 'oval':rise=(1-Math.sqrt(1-u*u))*.84;break;
 case 'squoval':rise=.28*(1-Math.sqrt(1-u**4));break;
 case 'square':rise=.035*u**12;break;
 case 'almond':rise=(1-Math.sqrt(1-u**1.5))*.95;break;
 case 'coffin':rise=.018*u*u+.72*Math.max(0,(u-.58)/.42);break;
 case 'stiletto':rise=u*.94;break;
 case 'lipstick':rise=.37*(x+.5)+.025*u**10;break;
 case 'edge':rise=.32*u+.025*u**8;break;
 case 'flare':return -.5+.01*u**6;
 }
 return -.5+(shoulder+.5)*rise;
}
function materialFill(c,colors,coords=[0,-.5,0,.5]){
 const g=c.createLinearGradient(...coords);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
 c.fillStyle=g;c.fillRect(-.51,-.56,1.02,1.12);
}
function tipMaterial(c,t){
 const base=t.base??(t.milk?2:0);
 const solids=['','#fff4f198','#fff8f3ed','#e4a69bac','#d5ad93f5','#ff8daa98','#b28bf39a','#63dcd994'];
 if(solids[base]){c.fillStyle=solids[base];c.fillRect(-.5,-.55,1,1.1);}
 if(base===1||base===8){
  for(let i=0;i<(base===1?190:80);i++){
   const x=((i*.754877+.13)%1)-.5,y=((i*.56984+.37)%1)-.5;
   c.fillStyle=base===1?'#fff6':['#fffce6','#ffc5d4','#d7b57c','#d1efff'][i%4];
   const r=base===1?.004:.005+.007*(i%5)/4;c.fillRect(x,y,r,r*.55);
  }
 }
 if(base===9)materialFill(c,['#ab96dca1','#aee9f2aa','#fff6cda8','#f8aad299','#afc6fc88'],[-.45,-.4,.45,.4]);
 if(base===10)materialFill(c,['#fffffa','#fff3efe0','#efa2b6b0']);
 if(base===11){c.fillStyle='#fff9f1';c.beginPath();c.moveTo(-.53,-.52);c.lineTo(.53,-.52);c.lineTo(.53,.01);c.quadraticCurveTo(0,-.3,-.53,.01);c.fill();}
 if(base===12)materialFill(c,['#58555e','#9993a2','#ece9ee','#9996a3','#68626d'],[-.25,-.09,.25,.09]);
 if(base===13){
  materialFill(c,['#97532c','#e4a04e','#a56b30']);
  for(let i=0;i<28;i++){
   const x=(i*.61803)%1-.5,y=(i*.41421)%1-.5,r=.065+.09*((i*.7548)%1);
   c.save();c.translate(x,y);c.rotate(i);c.scale(1,.55);
   const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#391d13e8');g.addColorStop(.57,'#522715cb');g.addColorStop(1,'#70341400');
   c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
  }
 }
}
function relief(c,t,light){
 if(t.surface===0&&t.shape!=='edge')return;
 if(t.surface===2||t.shape==='edge'){
  const mid=Math.min(.18,Math.max(-.18,light*.13));
  materialFill(c,['#fff0','#fff2','#fff9','#8d596746','#fff0'],[mid-.28,0,mid+.28,0]);
 }
 if(t.surface===3){
  for(const slope of [-.5,.5])for(let i=-5;i<=5;i++){
   const y=i*.19;c.beginPath();c.moveTo(-.5,y-slope*.5);c.lineTo(.5,y+slope*.5);
   c.strokeStyle='#935e743d';c.lineWidth=.018;c.stroke();c.save();c.translate(.006*light,-.009);
   c.beginPath();c.moveTo(-.5,y-slope*.5);c.lineTo(.5,y+slope*.5);c.strokeStyle='rgba(255,255,255,'+(.49+light*slope*.32)+')';c.lineWidth=.011;c.stroke();c.restore();
  }
 }
}
function changeTip(n,t){
 const previous=n.tip,geometry=previous?.shape!==t.shape||previous?.length!==t.length;
 if(!geometry){n.tip={...t};dirty(n);return;}
 const next={...n,tip:t,wear:new Float32Array(41)};
 for(let i=0;i<next.wear.length;i++){
  const x=i/40-.5,span=rootEdge(x,n)-baseEdge(x,n);
  next.wear[i]=n.wear[i]*Math.max(0,rootEdge(x,next)-baseEdge(x,next))/Math.max(.001,span);
 }
 function fitted(x,y){
  x=Math.max(-.49,Math.min(.49,x));
  const a=edgeAt(x,n),b=rootEdge(x,n),p=edgeAt(x,next),q=rootEdge(x,next);
  if(y<a)return p+y-a;
  if(y>b)return q+y-b;
  return p+(y-a)*(q-p)/Math.max(.001,b-a);
 }
 for(const it of [...n.items,...n.marks]){
  it.y=fitted(it.x,it.y);
  if(Number.isFinite(it.ey))it.ey=fitted(it.ex,it.ey);
 }
 // Resample pigment, topcoat and effect maps in the occupied span of each column.
 const maps=fields.filter(k=>n[k].some(Boolean)).map(k=>[n[k],n[k].slice()]);
 for(let i=0;i<GW&&maps.length;i++){
  const x=(i+.5)/GW-.5,a=edgeAt(x,n),b=rootEdge(x,n),p=edgeAt(x,next),q=rootEdge(x,next);
  const first=Math.max(0,Math.min(GH-1,Math.ceil((.5+a)*GH-.5)));
  const last=Math.max(first,Math.min(GH-1,Math.floor((.5+b)*GH-.5)));
  for(let j=0;j<GH;j++){
   const f=((j+.5)/GH-.5-p)/Math.max(.001,q-p);
   const row=Math.max(first,Math.min(last,(.5+a+f*(b-a))*GH-.5));
   const lo=Math.floor(row),offset=row-lo;
   for(const [dst,old] of maps)dst[j*GW+i]=f<0||f>1?0:
    old[lo*GW+i]*(1-offset)+old[Math.min(last,lo+1)*GW+i]*offset;
  }
 }
 n.tip={...t};n.wear=next.wear;dirty(n);
}
function shelfChip(host,t,finger,large=false){
 const w=large?42:32,h=large?80:49,dpr=Math.min(3,devicePixelRatio||1);
 const tile=surface(Math.round(w*dpr),Math.round(h*dpr)),c=tile.getContext('2d');
 tile.style.width=w+'px';tile.style.height=h+'px';tile.ariaHidden='true';host.append(tile);
 const height=h*[.62,.76,.88,.97][t.length],width=Math.min(w*.88,height/[1.45,1.85,2.3,2.75][t.length]);
 c.scale(dpr,dpr);c.translate(w/2,h-2-height/2);c.scale(width*(t.shape==='flare'?1.12:1),height);
 const n={tip:t,finger,wear:new Float32Array(41)};
 outline(c,n);c.clip();glassBed(c,n);
 if(t.surface!==0)curvedGloss(c,n);relief(c,t,.3);
}
function tipShelf(kind){
 const starting=typeof kind==='string',c=modal('팁 진열대');c.classList.add('tip-shelf');
 let finger=starting?2:index,linked=starting;
 const drafts=set.map(n=>({...(!starting&&n.tip?n.tip:defaultTip())}));
 function render(pressed){
  let pickedButton;
  const offsets=[...c.querySelectorAll('.tip-row')].map(el=>el.scrollLeft);
  c.replaceChildren();const t=drafts[finger];
  const preview=document.createElement('div');preview.className='tip-preview';c.append(preview);
  for(const i of (starting?displaySlots:[finger])){
   const b=button(preview,fingers[i],'',!linked&&i===finger,()=>{finger=i;linked=false;pick(fingers[i]);},'preview-nail');
   if(fingers[i]===pressed)pickedButton=b;
   shelfChip(b,drafts[i],i,true);
  }
  function pick(name){
   audio('tick');render(name);
  }
  function modify(key,value,name){
   for(const i of linked?displaySlots:[finger]){
    const tip=drafts[i];tip[key]=value;
    if(tip.shape==='round')tip.length=Math.min(2,tip.length);
    if(typeof tip.shape==='number'&&tip.length===3)tip.shape=['round','almond','square','stiletto','coffin'][tip.shape];
   }
   pick(name);
  }
  function choices(label,key,values,names,host=c){
   const r=document.createElement('div');r.className=host===c?'tip-row':'surface-row';r.setAttribute('role','group');r.ariaLabel=NailLocale.t(label);host.append(r);
   values.forEach((v,j)=>{
    const field=key==='shape'&&typeof t.shape==='number'?['round','almond','square','stiletto','coffin'][t.shape]:t[key];
    const selected=(field??(key==='base'?(t.milk?2:0):1))===v;
    const b=button(r,names[j],'',selected,()=>modify(key,v,names[j]),'sample');
    if(names[j]===pressed)pickedButton=b;
    b.disabled=key==='length'&&v===3&&(t.shape==='round'||t.shape===0);
    const chip=key==='shape'||key==='surface'?{...defaultTip(),base:5}:key==='base'?defaultTip():t;
    shelfChip(b,{...chip,[key]:v},finger);
   });
  }
  choices('모양','shape',tipShapes,tipNames);
  choices('길이','length',[0,1,2,3],tipLengths);
  choices('바탕','base',baseNames.map((_,i)=>i),baseNames);
  const controls=document.createElement('div');controls.className='tip-options';c.append(controls);
  choices('표면','surface',[0,1,2,3],surfaceNames,controls);
  if(starting){
   const b=button(controls,linked?'손가락별 선택':'세트 전체 선택',linked?'<i class="scope-agree"></i>':'<i class="scope-mixed"></i>' ,linked,()=>{
    linked=!linked;if(linked)for(const i of displaySlots)drafts[i]={...t};
    pick(linked?'손가락별 선택':'세트 전체 선택');
   },'key');b.classList.add('scope-key');
   if(pressed===(linked?'손가락별 선택':'세트 전체 선택'))pickedButton=b;
  }
  const foot=document.createElement('div');foot.className='tip-actions';c.append(foot);
  button(foot,'뒤로','‹',false,()=>starting?chooseWorkplace():close(),'key');
  button(foot,'모양 적용','✓',false,()=>{
   audio('tick');if(starting){newHand(kind,drafts);return;}
   remember();changeTip(set[index],t);chosen=null;zoomed=true;close();
  },'key');
  c.querySelectorAll('.tip-row').forEach((r,i)=>r.scrollLeft=offsets[i]||0);
  if(pickedButton){pickedButton.focus({preventScroll:true});pickedButton.classList.add('picked');}
 }
 render();
}
