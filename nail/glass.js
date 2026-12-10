let workplace='hand',category=0,placing=0,partFamilyPage=0,stoneColor=0,stoneSize=1,stoneShape=0;
function tipEdge(x,shape){
 const u=Math.min(1,Math.abs(x)*2);
 if(shape===4)return -.5+.014*Math.min(1,u/.6)**4+.736*Math.max(0,(u-.6)/.4);
 const power=[3.2,1.65,13,5.2,1.14][shape];
 return -.5+.75*(1-Math.pow(1-u**power,shape===2?.29:.66));
}
function tipPlate(i){
 const n=set[i],length=n.tip?.length??1,legacy=typeof n.tip?.shape==='number';
 const aspect=(legacy?[1.95,2.45,2.95]:[1.55,2.45,2.95,3.55])[length];
 const side=zoomed&&matchMedia('(orientation:landscape)').matches;
 const aligning=zoomed&&tool==='extend'&&n.ext?.stage<=1;
 const size=zoomed?zoomPlateSize(aspect,aligning):null;
 const h=size?size.h:Math.min(W*.445,H*.48)*(legacy?[.84,1,1.14]:[.74,1,1.14,1.33])[length];
 const w=size?size.w:W*.175;
 const p=size?[size.x,size.y,w,h,side?-Math.PI/2:0]:[W*(.105+(4-i)*.1975),H*(.72-.052*(2-Math.abs(i-2)))-h*.5,w,h,0];
 if(n.tip?.shape==="flare")p[2]*=zoomed?1:1.08;
 p.front=true;return p;
}
function glassBed(c,n){
 const g=c.createLinearGradient(-.5,0,.5,.04);
 for(const [at,col] of [[0,'#a8596c77'],[.035,'#fff5f4cf'],[.095,'#ffdee066'],[.2,'#fff8f270'],[.38,'#ffcfce34'],[.78,'#f6aebe41'],[.925,'#fff9f699'],[1,'#b9647b86']])g.addColorStop(at,col);
 tipMaterial(c,n.tip);
 if(!(n.tip.base??(n.tip.milk?2:0))){
  const edge=c.createLinearGradient(-.5,0,.5,.02);
  for(const [stop,color] of [[0,'#857fab73'],[.08,'#eff9ff78'],[.20,'#f3faff14'],[.72,'#c6d8f018'],[.94,'#919bc24a'],[1,'#f7fbffaf']])edge.addColorStop(stop,color);
  c.fillStyle=edge;c.fillRect(-.51,-.55,1.02,1.1);
  outline(c,n);c.lineWidth=.022;c.strokeStyle='#f6fcffce';c.stroke();
 }
 if(n.tip.surface===0){
  outline(c,n);c.strokeStyle='#fff5f5ac';c.lineWidth=.018;c.stroke();return;
 }
 c.fillStyle=g;c.fillRect(-.51,-.55,1.02,1.1);outline(c,n);c.strokeStyle='#fff3edc4';c.lineWidth=.016;c.stroke();
 c.beginPath();c.moveTo(-.37,.14);c.quadraticCurveTo(-.46,-.13,-.19,-.391);c.quadraticCurveTo(-.37,-.12,-.37,.14);c.fillStyle='#fff4';c.fill();
}
function glassStand(c,x,top,w,h){
 const g=c.createLinearGradient(x-w/2,0,x+w/2,0);
 for(const [a,v] of [[0,'#dca3ae88'],[.035,'#fffaf4dc'],[.12,'#ffe4e665'],[.36,'#fff9f928'],[.74,'#ecb3c647'],[.94,'#fffaf7aa'],[1,'#d08e9f80']])g.addColorStop(a,v);
 const r=Math.min(w*.10,h*.36);
 c.fillStyle=g;c.beginPath();c.moveTo(x-w/2,top);c.ellipse(x,top,w/2,r,0,Math.PI,2*Math.PI);c.lineTo(x+w/2,top+h);c.ellipse(x,top+h,w/2,r,0,0,Math.PI);c.closePath();c.fill();c.strokeStyle='#fff6f3ce';c.lineWidth=1.2;c.stroke();
 c.beginPath();c.ellipse(x,top,w/2,r,0,0,7);c.fillStyle='#fff8f32f';c.fill();c.stroke();
}
function drawTipStands(c){
 if(zoomed){const [x,y,w,h,a]=tipPlate(index);c.save();c.translate(x,y);c.rotate(a);glassStand(c,0,h*.31,w*.20,Math.max(1,(a?W-x:H-y)-h*.31+5));c.restore();return;}
 glassStand(c,W/2,H*.842,W*.97,H*.066);
 for(let i=0;i<5;i++){const [x,y,w,h]=tipPlate(i);glassStand(c,x,y+h*.495,w*1.03,H*.839-y-h*.495);glassStand(c,x,y+h*.35,w*.22,h*.145);}
}
function drawMountedBases(c){
 for(const i of zoomed?[index]:displaySlots){
  const n=set[i];if(!n.tip)continue;
  const [x,y,w,h,a]=tipPlate(i);c.save();c.translate(x,y);c.rotate(a);c.scale(w,h);outline(c,n);c.clip();glassBed(c,n);c.restore();
 }
}
const stoneShapes=['라운드 스톤','스퀘어 스톤','물방울 스톤','별 스톤','하트 스톤','꽃 스톤'];
const stoneGlyphs=['●','◆','♦','★','♥','✿'];
function stonePath(c,s){
 c.beginPath();
 if(s===0)c.arc(0,0,.5,0,Math.PI*2);
 if(s===1)c.rect(-.43,-.43,.86,.86);
 if(s===2){c.moveTo(0,-.55);c.bezierCurveTo(.1,-.33,.51,.04,.36,.31);c.bezierCurveTo(.15,.68,-.51,.48,-.37,.06);c.quadraticCurveTo(-.28,-.18,0,-.55);}
 if(s===3||s===5){const steps=s===3?10:60;for(let i=0;i<steps;i++){const a=i*Math.PI*2/steps-Math.PI/2,r=s===3?(i%2?.23:.5):.37+.13*Math.cos(5*a);c.lineTo(r*Math.cos(a),r*Math.sin(a));}}
 if(s===4)heartPath(c,0,0,.49);c.closePath();
}
function drawStone(c,it,size,img,phase){
 c.save();c.scale(size,size);stonePath(c,it.stone.shape);c.shadowColor='#94566299';c.shadowBlur=2;c.shadowOffsetY=1.5;c.fillStyle='#deae9c';c.fill();c.shadowColor='transparent';c.clip();
 if(img?.naturalWidth){const side=it.stone.shape===0?1.18:1.58;c.drawImage(img,-side/2,-side/2,side,side);}
 c.lineWidth=.045;c.strokeStyle='#fff2cfaa';c.stroke();c.restore();
}
const stoneSizes=[.138,.207,.299];
let stonePlaced=false;
function addStone(n,q,mixed=false){
 if(n.items.length>=64)return;
 const s=[.138,.207,.299][stoneSize],item={kind:'gem',id:'n1_'+(1+(mixed?Math.floor(Math.random()*25):stoneColor)),stone:{shape:mixed?Math.floor(Math.random()*6):stoneShape},x:q.x,y:q.y,scale:s,rot:0};
 if(!mixed){settlePart(n,item);if(n.items.some(it=>it.stone&&Math.hypot(item.x-it.x,(item.y-it.y)*localAspect())<(it.scale+s)*.36))return;} // 가장자리에서 잘리지 않게 안으로, 겹쳐 쌓이지 않게
 stonePlaced=true;arrivePart(item);n.items.push(item);partImage(item.id);return item;
}
function scatter(n){
 const count=8+Math.floor(Math.random()*5),h=localAspect();
 let added=0;
 for(let tries=0;tries<900&&added<count;tries++){
  const q={x:Math.random()*.78-.39,y:Math.random()*.78-.39};
  if(!contains(n,q.x,q.y)||n.items.some(it=>Math.hypot(q.x-it.x,(q.y-it.y)*h)<(it.scale+[.138,.207,.299][stoneSize])*.53))continue;
  if(addStone(n,q,true))added++;else break;
 }
 audio('tick');
}
function localAspect(){const p=screenPlate();return p.h/p.w;}
function glassMark(n,q,last,first){
 if(tool==='motif'){
  if(!active)return true;
  if(!active.motif && contains(n,q.x,q.y)){
   active.origin=q;active.priorPattern=n.pattern;
   const motif=motifSelection(),old=n.pattern;
   const same=old && old.id===motif.id && old.angle===motif.angle && old.scale===motif.scale && String(old.inks)===String(motif.inks);
   active.pass={r:brushWidth()/2,aspect:localAspect(),pts:[]};
   const merge=same&&(old.at??topAt(n))===topAt(n),under=merge?old.under:old?[...(old.under||[]),{...old,under:undefined}].slice(-12):undefined;
   active.motif={...motif,passes:[...(merge?old.passes||[]:[]),active.pass],at:topAt(n),...(merge&&old.swab?{swab:old.swab}:{}),...(under?{under}:{})}; // 먼저 칠한 무늬는 그 아래 그대로
   active.reveal=0;n.pattern=active.motif;audio('wet');
  }
  if(active.motif){
   active.reveal=Math.max(active.reveal,Math.hypot(q.x-active.origin.x,(q.y-active.origin.y)*localAspect()));
   active.pass.pts.push([q.x,q.y]);dirty(n);
  }
  return true;
 }
 if(tool!=='stones')return false;
 if(!active)return true;
 const aspect=localAspect(),dx=q.x-last.x,dy=(q.y-last.y)*aspect,dist=Math.hypot(dx,dy),gap=[.138,.207,.299][stoneSize]*1.22;
 if(first){active.remainder=0;if(contains(n,q.x,q.y)&&addStone(n,q))audio('tick');}
 else if(dist){
  let step=gap-active.remainder;
  while(step<=dist){const f=step/dist,p={x:last.x+dx*f,y:last.y+dy/aspect*f};if(contains(n,p.x,p.y))addStone(n,p);step+=gap;}
  active.remainder=(active.remainder+dist)%gap;
 }
 return true;
}
// 파츠 자리: 손톱 안쪽으로 살짝 당겨요. 손톱에서 멀리 벗어났으면 false(떼어 내기)
function settlePart(n,it){
 const allowance=it.id?.toString().startsWith('n7_')?.25:.065,x=Math.max(-.5,Math.min(.5,it.x));
 if(Math.abs(it.x)>.5+allowance||it.y<edgeAt(x,n)-allowance||it.y>rootEdge(x,n)+allowance)return false;
 if(allowance<.1){
  const half=Math.min(.48,it.scale*.46),aspect=localAspect();
  const edge=it.stone?.515:.53;it.x=Math.max(-edge+half,Math.min(edge-half,it.x));
  const a=Math.max(-.49,it.x-half*.55),b=Math.min(.49,it.x+half*.55);
  const top=Math.max(edgeAt(a,n),edgeAt(b,n)),bottom=Math.min(rootEdge(a,n),rootEdge(b,n));
  const slack=it.stone?.008:.02,lo=top+half/aspect-slack,hi=bottom-half/aspect+slack;
  it.y=lo>hi?(lo+hi)/2:Math.max(lo,Math.min(hi,it.y));
 }
 return true;
}
function finishGlassStroke(e){
 const n=set[index];
 if(active.motif){if(e.type!=='pointerup')n.pattern=active.priorPattern;else{delete n.old;delete n.stamp;audio('tick');}}
 if(chosen&&tool==='gem'&&e.type==='pointerup'&&!settlePart(n,chosen)){n.items=n.items.filter(it=>it!==chosen);chosen=null;audio('wipe');}
}
function pressOffset(i,t){return Math.max(0,1-Math.max(0,t-placing-(4-i)*85)/300)*85;}
const caseFamilies=[...new Set(nailParts.map(p=>p.family))].map(f=>nailParts.filter(p=>p.family===f)).concat(families);
const caseNames=['라운드 보석','커팅 크리스털','미니 장식','젤리 동물','비즈 꽃다발','캔디 단추','매달린 동물','메탈과 원석','레진 참',...familyNames];
const glassTabs=['매니큐어','무늬','라인스톤','파츠','마감','도구','색칠','아트 기법'];
const tabPics=[bottlePath('bottle_closed'),null,'art/parts/n1_2.webp','art/parts/n5_2.webp',bottlePath('flat_gel_brush'),bottlePath('tweezers'),bottlePath('liner_pen'),bottlePath('sponge_tip')];
// 11/26 사용자 '뒤로가기 할 때 전체가 깜빡거려': 버튼 줄을 다시 만들 때마다 그림이 늦게(lazy·async) 그려져 한 번씩 비었어요. 바로 그리게 해요
function photo(src){return '<img decoding="sync" draggable="false" alt="" src="'+src+'">';}
const motifThumbs=new Map();
function motifThumb(i){
 if(!motifThumbs.has(i)){
  const tile=surface(74,118),g=tile.getContext('2d');g.translate(37,59);g.scale(70,112);
  const n={tip:defaultTip(),finger:2,wear:new Float32Array(41)};outline(g,n);g.clip();paintMotif(g,{id:i,scale:1.25,angle:i===1?32:0,inks:motifDefaults[i]});
  g.fillStyle='#ffffff70';g.beginPath();g.ellipse(-.28,-.16,.029,.16,.15,0,7);g.fill();
  motifThumbs.set(i,tile);
 }
 queueMicrotask(()=>{for(const el of document.querySelectorAll('canvas[data-swatch="'+i+'"]')){el.getContext('2d').drawImage(motifThumbs.get(i),0,0);el.removeAttribute('data-swatch');}});
 return '<canvas width="74" height="118" data-swatch="'+i+'" aria-hidden="true"></canvas>';
}
function fillWell(b,p,i){
 let seed=1+(i+1)*7187;
 function random(){seed=seed*16807%2147483647;return seed/2147483647;}
 const count=7+i%3,src=cellUrl(p);
 b.replaceChildren();
 for(let k=0;k<count;k++){
  const im=new Image(),angle=k*2.40+random()*.65;
  const radius=Math.sqrt((count-k-.5)/count);
  im.alt='';im.draggable=false;im.loading='lazy';im.src=src;
  im.style.left=(50+Math.cos(angle)*radius*31+random()*6-3)+'%';
  im.style.top=(51+Math.sin(angle)*radius*29+random()*6-3)+'%';
  im.style.width=(42+random()*12)+'%';
  im.style.transform='translate(-50%,-50%) rotate('+Math.round(random()*86-43)+'deg)';
  b.append(im);
 }
}
function reception(title){
 const c=modal(title);c.classList.add('opening','reception');
 // 12/5 사용자 '네일 살롱도 주변 도트로, 캐릭터 없이 소녀소녀하게'(시안 A): 동물 셋 빼고 도트 살롱 배경만
 return c;
}
function chooseWorkplace(){
 saveDraft();draftActive=false;
 const c=reception('작업대 고르기');c.classList.add('workplace-picker');
 const row=document.createElement('div');row.className='mode-keys';c.append(row);
 button(row,'손에 꾸미기',photo(asset('hand0')),false,()=>chooseMode('hand'),'mode-key hand-choice');
 const tips=button(row,'팁 꾸미기','',false,()=>chooseMode('tips'),'mode-key tips-choice');
 for(const i of [2,0,6]){const chip=document.createElement('span');chip.innerHTML=motifThumb(i);tips.append(chip);}
 const drafts=document.createElement('div');drafts.className='draft-keys';c.append(drafts);
 for(const place of ['hand','tips'])addDraftChoice(drafts,place);
 modalButton(c,'앨범',openAlbum);modalButton(c,'홈',leaveSalon);
}
function chooseMode(place){
 saveDraft();draftActive=false;
 workplace=place;look.hand=0;
 // 11/25 사용자: 따라 하기·마음대로 고르는 화면은 없애고 바로 꾸미기로
 if(place==='tips')tipShelf('free');else tonePicker(()=>newHand('free'),chooseWorkplace);
}
function tonePicker(onPick,onBack=close){
 const c=modal('손 피부색'),row=document.createElement('div');row.className='tone-row';c.append(row);
 if(!draftActive)c.classList.add('new-hand-tones');
 handNames.forEach((s,i)=>button(row,s,pic('hand'+i),look.hand===i,()=>{look.hand=i;onPick();},'sample'));
 modalButton(c,'닫기',onBack);
}
function returnToOverview(){
 resetLens();zoomed=false;chosen=null;update();drawNow();
}
function completeSet(){
 if(zoomed){audio('tick');finishSparkle(set[index]);returnToOverview();return;}
 if(workplace==='hand'){finishPhoto();return;}
 tonePicker(async()=>{
  const token=dialogVersion;await stageReady(handArt[look.hand]);if(token!==dialogVersion)return;
  placing=performance.now();await close();document.body.classList.add('pressing');audio('wet');
  setTimeout(()=>{finishPhoto();placing=0;document.body.classList.remove('pressing');requestDraw();},matchMedia('(prefers-reduced-motion: reduce)').matches?10:740);
 });
}
function shapePicker(){tipShelf();}
function extensionPicker(){
 const c=modal('길이 연장'),r=document.createElement('div');r.className='shape-row';c.append(r);
 for(const opt of serviceEntries()){
  const previous=sub;
  button(r,opt.label,photo(opt.src||toolImages[opt.art].src),opt.selected,()=>{opt.act();if(previous==='method')close();else extensionPicker();},'sample');
 }
 modalButton(c,'닫기',close);
}
function chooseCategory(i){
 if(i===3&&!caseFamilies[partFamilyPage].some(p=>p.id===selectedPart))selectedPart=caseFamilies[partFamilyPage][0].id;
 if(i===8){
  category=8;group=1;tool='color';chosen=null;sub='';
  paintSettings.bottle=Math.max(0,paintSettings.bottle);ci=glitterBases[paintSettings.bottle%4];paintSettings.load=4;audio('click');update();return;
 }
 category=i;tool=[null,'motif','stones','gem','gloss',workplace==='tips'?'pen':'file','penInk','gradient'][i];group=i===5?0:1;chosen=null;sub='';audio('click');update();
}
let lastInk='penInk';
function glassControls(){
 if([4,5,6,7].includes(category)||group===4){category=0;group=1;sub='';if(!lacquerTool()||tool==='matte')tool='color';paintSettings.bottle=-1;}
 finishIndex=0; // 뺀 칸에 있던 예전 저장은 매니큐어로
 paintSettings.load=4;if(tool==='pagePlace'||tool==='pageFill')tool='penInk'; // 11/25 도안은 뺐어요(예전 저장에 붙인 도안은 그대로 보여요)
 const nav=$('categories'),tray=$('tools'),n=set[index];
 document.body.dataset.workplace=placing?'hand':workplace;
 document.body.classList.toggle('macro-view',zoomed);document.body.classList.toggle('stone-case',category===2);
 $('back').onclick=()=>{if(zoomed)returnToOverview();else startScreen();};
 $('undo').onclick=undoChange;$('undo').disabled=!undos.length;
 $('confirm').onclick=completeSet;$('confirm').ariaLabel=t(zoomed?'손톱 완성':'세트 완성');
 $('designCard').hidden=mode!=='order';if(mode==='order')specimen($('order'),[orderSet[index]]);
 const navTop=nav.scrollTop,navScroll=nav.scrollLeft,previous=nav.dataset.category;nav.replaceChildren();
 const navOrder=[0,8,1,2,3,9]; // 11/25 사용자: 마감·도구·색칠·아트 기법 칸은 뺌
 navOrder.forEach(i=>i===9?button(nav,MicroParts.title,MicroParts.jarIcon(0),category===9,MicroParts.open,'category'):button(nav,i===8?'글리터 병 선반':glassTabs[i],i===8?bottleMarkup(colors[8],0,18):i===1?motifThumb(2):photo(tabPics[i]),category===i,()=>chooseCategory(i),'category'));
 nav.scrollTop=navTop;nav.scrollLeft=navScroll;if(previous!==String(category)){const b=nav.children[navOrder.indexOf(category)];if(b)b.scrollIntoView({block:'nearest',inline:'nearest'});nav.dataset.category=category;}
 const scroll=new Map([...tray.children].map(el=>[el.dataset.name,[el.scrollLeft,el.scrollTop]]));
 tray.replaceChildren();
 function row(name,cl=''){const r=document.createElement('div');r.className='case-row '+cl;r.dataset.name=name;r.ariaLabel=t(name);r.setAttribute('role','group');tray.append(r);return r;}
 function selectTool(k){tool=k;chosen=null;if(['penInk','crayon','air','spongeInk'].includes(k))lastInk=k;if(lacquerTool())paintSettings.load=4;
  if(k==='strip'&&!n.old){remember();n.old=usedPolish(index,n.color<0?1:n.color);}
  if(k==='strip')zoomed=true;if(k==='lamp'){cure();return;}update();}
 function palette(){
  const r=row('컬러 칩','chips');
  colors.forEach((col,i)=>button(r,colorNames[i]||'컬러 '+(i+1),'<i style="--chip:'+col+'"></i>',ci===i,()=>{ci=i;if(category===0){tool='color';paintSettings.bottle=-1;paintSettings.load=4;}
   // 색을 골랐는데 색을 안 쓰는 도구(지우개·문지르기·자석 등)면 칠하는 도구로 바꿔 줘요
   else if(category===6&&!['penInk','crayon','air','spongeInk','pageFill','pagePlace'].includes(tool))tool=lastInk;
   else if(category===7&&['magnet','flash','mirror','encase','foilPress','stamp'].includes(tool))tool='gradient';
   if(['penInk','crayon','air','spongeInk'].includes(tool))lastInk=tool;
   update();},'chip'));
 }
 if(category===0||category===8){
  const r=row(category===8?'글리터 병 선반':'매니큐어 선반','bottles');
  function stock(label,k,col,i=-1,glitter=-1){
   const selected=tool===k&&(k!=='color'||ci===i&&paintSettings.bottle===glitter);
   button(r,label,bottleMarkup(col,k==='color'?finishIndex:0,glitter,selected),selected,()=>{
    
    if(i>=0)ci=i;
    tool=k;paintSettings.bottle=glitter;paintSettings.load=4;
    update();
    const vessel=document.querySelector('.polish.on .lacquer-picture');
    const bounds=holderBounds(vessel);
    if(!reducedMotion.matches)vessel.animate([{transform:'translateY(0)'},{transform:'translateY(-4px)'},{transform:'translateY(0)'}],240);
    liftTool(bounds,false,true);
   },'polish coat-'+k+(glitter>=0?' glitter-polish':'')+(k==='base'&&!tool?' invite':''));
  }
  if(category===0){
   stock(names.base,'base',coatTint.base);
   colors.forEach((col,i)=>stock(colorNames[i]||'매니큐어 '+(i+1),'color',col,i));
  }
  glitterTypes.forEach((name,kind)=>glitterBases.forEach((base,j)=>
   stock(name+' '+colorNames[base],'color',colors[base],base,kind*glitterBases.length+j)));
  if(category===0){
   stock(names.gloss,'gloss',coatTint.gloss);
  }

 }else if(category===1){
  const r=row('무늬 샘플','swatches');
  motifNames.forEach((label,i)=>button(r,label,motifThumb(i),i===motifIndex,()=>{motifIndex=i;motifInks=motifDefaults[i].slice();tool='motif';update();},'swatch'));
  const settings=row('무늬 조절','settings');
  motifInks.forEach((col,i)=>{const input=document.createElement('input');input.type='color';input.value=col;input.ariaLabel=t('무늬 색상 '+(i+1));input.style.setProperty('--ink',col);input.oninput=()=>{motifInks[i]=input.value;input.style.setProperty('--ink',input.value);};settings.append(input);});
  for(const [label,min,max,step,value,handler] of [['무늬 크기',.55,1.8,.05,motifScale,v=>motifScale=v],['무늬 각도',-90,90,5,motifAngle,v=>motifAngle=v]]){
   const el=document.createElement('input');el.type='range';Object.assign(el,{min,max,step,value});el.ariaLabel=t(label);el.oninput=()=>handler(+el.value);settings.append(el);
  }
 }else if(category===2||category===3){
  if(category===3&&zoomed){
   const r=row('파츠 종류','families');caseFamilies.forEach((list,i)=>button(r,caseNames[i],photo(cellUrl(list[0])),partFamilyPage===i,()=>{partFamilyPage=i;selectedPart=list[0].id;tool='gem';update();},'family'));
  }
  const wells=row(category===2?'스톤 색상':'파츠 칸 '+partFamilyPage,'wells');
  const browsing=category===3&&!zoomed;
  const list=browsing?caseFamilies.map((family,i)=>family[[1,3,11,2,0,2,12,1,5][i]||0]||family[0]):category===2?caseFamilies[0]:caseFamilies[partFamilyPage];
  for(const [i,p] of list.entries()){
   const b=button(wells,p.label,'',category===2?i===stoneColor:p.id===selectedPart,()=>{stoneColor=i;tool='stones';update();},'well');
   if(browsing){b.ariaLabel=t(caseNames[i]);b.onclick=()=>{partFamilyPage=i;selectedPart=p.id;selectFinger(index);chooseCategory(3);};}
   else if(category===3){bindPart(b,p);b.lastChild.remove();}
   if(!browsing)b.ariaLabel=[t(category===2?'스톤 색상':caseNames[partFamilyPage]),t(p.label),i+1].join(' ');
   fillWell(b,p,i);
  }
  if(category===2){
   const r=row('스톤 설정','settings');
   button(r,'흩뿌리기','<span class="scatter-pic" aria-hidden="true">'+[2,4,9,14,1].map(j=>photo('art/parts/n1_'+j+'.webp')).join('')+'</span>',false,()=>{remember();zoomed=true;scatter(n);update();},'mini scatter');
   ['소형','중형','대형'].forEach((s,i)=>button(r,s,'<i class="size-dot" style="width:'+(10+5*i)+'px"></i>',i===stoneSize,()=>{stoneSize=i;update();},'mini'));
   stoneShapes.forEach((s,i)=>button(r,s,stoneGlyphs[i],i===stoneShape,()=>{stoneShape=i;update();},'mini'));

  }
 }else if(category===4){
  const r=row('탑젤과 효과','instruments');for(const k of ['gloss','matte','glitter','aurora','chrome','line','halo','touch','base'])button(r,names[k],specialtyHeads[k]?potHTML(k):photo(detailImages[k]?.src||toolImages[toolArt[k]].src),tool===k,()=>selectTool(k),'instrument');
  const f=row('젤 질감','settings');finishNames.forEach((s,i)=>button(f,s,bottle(ci,i),finishIndex===i,()=>{finishIndex=i;category=0;tool='color';paintSettings.bottle=-1;paintSettings.load=4;update();},'mini'));
 }else if(category===5){
  const onTips=workplace==='tips',inking=tool==='pen'||tool==='dot',r=row('케어와 연장','instruments');
  const chipIcon=(b,shapeId,length=1,baseId=5)=>{b.innerHTML='';shelfChip(b,{shape:shapeId,length,base:baseId,surface:1},2);};
  const put=(host,k)=>button(host,names[k]||'옛 젤 제거',specialtyHeads[k]?potHTML(k):photo(detailImages[k]?.src||toolImages[toolArt[k]??1].src),tool===k,()=>{if(k==='remover'){removeGel();return;}selectTool(k);},'instrument');
  // 팁에는 손 손질 도구(담그기·푸셔·니퍼·버퍼·수건 등)가 필요 없어서 빼고, 쓰는 순서대로 놓아요
  for(const k of onTips?['pen','dot','cotton','remover','file','clip','dust','lamp']:['soak','towel','push','nip','buffer','file','clip','dust','oil'])put(r,k);
  const opts=inking?r:row('손과 팁','settings');
  if(!onTips)for(const k of ['pen','dot','cotton','remover','lamp'])put(opts,k);
  if(!inking){
   chipIcon(button(opts,'팁 모양','',false,shapePicker,'mini'),'almond');
   if(!onTips){
    chipIcon(button(opts,'길이 연장','',false,()=>{sub='length';extensionPicker();},'mini'),'coffin',3);
    button(opts,'손 피부색',pic('hand'+look.hand),false,()=>tonePicker(close),'mini');
    put(opts,'strip');
    for(const entry of spaEntries())button(opts,entry.label,photo(entry.src||toolImages[entry.art].src),tool===entry.label,()=>{group=4;zoomed=false;entry.act();},'instrument');
   }
  }
  if(tool==='file'&&!onTips)shapes.forEach((label,i)=>chipIcon(button(opts,label+' 파일','',shape===i,()=>{shape=i;update();},'mini'),['oval','almond','squoval','stiletto','coffin'][i]));
  if(tool==='buffer')bufferSides.forEach((label,i)=>button(opts,label,picture(bottlePath('buffer'),label,'hue-rotate('+i*42+'deg)'),bufferSide===i,()=>{bufferSide=i;update();},'mini'));
  if(inking)palette();
 }
 if(category===9)MicroParts.controls(row);else atelierControls(row,palette,selectTool);
 for(const el of tray.children){const [x,y]=scroll.get(el.dataset.name)||[0,0];el.scrollLeft=x;el.scrollTop=y;}
 syncDipBottle();syncBrushWide();refreshBottlePictures();
}
function setupGlass(){
 setupDeskHosts();
 $('tools').addEventListener('click',e=>{
  const button=e.target.closest('.well,.instrument,.material-key,.chip,.swatch,.family,.settings .mini:has(.lacquer-picture)');
  if(!button)return;
  const rect=holderBounds(button);
  queueMicrotask(()=>{if(tool&&!cureUntil&&$('dialog').hidden)liftTool(rect);});
 },true);
 window.addEventListener('deviceorientation',e=>{
  if(document.hidden||!$('dialog').hidden||active||!set.some(n=>n.items.length||n.tip||n.encased||n.paint?.some(s=>s.k==='glitter'))||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const a=Math.max(-1,Math.min(1,(e.gamma||0)/30));
  if(Math.abs(a-phase)>.08){phase=a;requestDraw();}
 },{passive:true});
 $('home').innerHTML='⋯';$('home').onclick=()=>{
  const c=modal('메뉴');modalButton(c,'새 손',startScreen);modalButton(c,'앨범',openAlbum);
  if(workplace==='hand')button(c,'손 피부색',photo(asset('hand'+look.hand)),false,()=>tonePicker(close),'key');
  if(zoomed)button(c,names.remover,photo(detailImages.remover.src),false,()=>{close();removeGel();},'key');
  if(zoomed&&set[index].tip)shelfChip(button(c,'팁 모양','',false,()=>{close();tipShelf();},'key'),{...set[index].tip,base:5},index);
  modalButton(c,sound?'소리 끄기':'소리 켜기',()=>{sound=!sound;close();});modalButton(c,'홈',leaveSalon);modalButton(c,'닫기',close);
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cursor=null;});
}
let glintTimer=0;
function drawGlints(t,tips){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!$('dialog').hidden)return;
 const nails=zoomed?[index]:displaySlots;
 if(!nails.some(i=>set[i].items.length))return;
 const step=Math.floor(t/2100),age=t%2100;
 if(age<620){
  for(const i of nails){
   const n=set[i],it=n.items[step%n.items.length];if(!it)continue;
   const p=tips?tipPlate(i):plateFor(n,nailsAt[i]);
   const dx=(it.x-it.scale*.12)*p[2],dy=it.y*p[3]-it.scale*p[2]*.14;
   const loc=screenPoint(p[0]+dx*Math.cos(p[4])-dy*Math.sin(p[4]),p[1]+dx*Math.sin(p[4])+dy*Math.cos(p[4]));
   const r=Math.sin(age/620*Math.PI)*Math.min(6,it.scale*p[2]*view.sx*.21)*(1+phase*.18);
   ctx.save();cameraTransform(ctx,view);ctx.translate(p[0],p[1]);ctx.rotate(p[4]);ctx.scale(p[2],p[3]);
   outline(ctx,n);ctx.clip();ctx.setTransform(ratio,0,0,ratio,0,0);
   ctx.fillStyle='rgba(255,251,231,.91)';ctx.beginPath();
   for(let k=0;k<8;k++){const a=k*Math.PI/4,l=k%2?r*.2:r;ctx.lineTo(loc.x+Math.cos(a)*l,loc.y+Math.sin(a)*l);}ctx.closePath();ctx.fill();ctx.restore();
  }
  scheduleFrame();
 }else if(!glintTimer)glintTimer=setTimeout(()=>{glintTimer=0;scheduleFrame();},2101-age);
}
function curvedGloss(c,n){
 c.save();
 const matte=n.finish==='matte';c.globalAlpha=matte?.2:1;
 const shade=c.createLinearGradient(-.5,0,.5,.015);
 for(const [t,color] of [[0,'#923f483d'],[.045,'#fff3ee7a'],[.09,'#fff5ef20'],[.24,'#fffdfa09'],[.57,'#ffeded00'],[.88,'#9e52681a'],[.96,'#fff3f158'],[1,'#b173843f']])shade.addColorStop(t,color);
 c.fillStyle=shade;c.fillRect(-.51,-.55,1.02,1.1);
 c.fillStyle='#fffaf548';c.beginPath();c.moveTo(-.418,.16);c.bezierCurveTo(-.426,-.06,-.30,-.36,-.095,-.457);c.bezierCurveTo(-.27,-.305,-.359,-.08,-.418,.16);c.fill();
 c.strokeStyle='#fff6edb3';c.lineWidth=.008;outline(c,n);c.stroke();c.restore();
}

const specialtyHeads={
 magnet:'magnet',glitter:'cap_brush',gradient:'sponge_tip',encase:'cap_brush',chrome:'sponge_tip',aurora:'sponge_tip',mirror:'sponge_tip',sugar:'sponge_tip',spongeInk:'sponge_tip',
 base:'flat_gel_brush',gloss:'flat_gel_brush',matte:'flat_gel_brush',dot:'dotting_pen',cotton:'cotton_stick',erase:'cotton_stick',builder:'flat_gel_brush',jelly:'flat_gel_brush',bloom:'flat_gel_brush',pen:'liner_pen',penInk:'liner_pen',
 marble:'dotting_pen',line:'magnet',halo:'magnet',crackle:'flat_gel_brush',velvet:'sponge_tip',blend:'sponge_tip',aura:'sponge_tip',crayon:'liner_pen',
 clip:'clipper',dust:'duster',push:'pusher',nip:'nipper',buffer:'buffer',towel:'towel'
};
function potHTML(k){
 const head=specialtyHeads[k];
 if(['cotton_stick','dotting_pen','liner_pen','magnet','clipper','duster','pusher','nipper','buffer','towel'].includes(head))return photo(bottlePath(head));
 const col={fan_brush:'#dabf88',cap_brush:'#dabf88',sponge_tip:'#c5b7cb',flat_gel_brush:'#dea4c2',liner_pen:'#b69caa'}[head];
 return '<span class="tool-pot" style="--medium:'+col+'">'+photo(bottlePath(head))+'</span>';
}
const coatTint={base:'#efdadd',gloss:'#e3edf2',matte:'#eedfe9'};
function lacquerTool(){return tool==='color'||tool in coatTint;}
function syncBrushWide(){
 const box=$('brushWide'),input=box.querySelector('input');
 box.hidden=!((category===0||category===8)&&lacquerTool());
 if(box.hidden)return;
 if(document.activeElement!==input)input.value=paintSettings.wide||.65;
 input.oninput=()=>{paintSettings.wide=+input.value;requestDraw();};
 input.onchange=()=>saveDraft();
}
function syncDipBottle(){
 const bottle=$('dipBottle');
 bottle.hidden=!lacquerTool();
 if(bottle.hidden)return;
 const markup=bottleMarkup(coatTint[tool]||colors[ci],finishIndex,tool==='color'?paintSettings.bottle:-1,true);if(bottle.dataset.markup!==markup){bottle.dataset.markup=markup;bottle.innerHTML=markup;} /* 같은 병이면 다시 그리지 않아요(깜빡임 줄이기) */
 bottle.onclick=()=>{
  audio('bubble');liftTool(bottle.getBoundingClientRect(),true);
  paintSettings.load=4;saveDraft();
 };
}
function positionDipBottle(){
 const bottle=$('dipBottle');
 if(bottle.hidden)return;
 const w=Math.round(macroFrame().w*.17),h=w*900/587,margin=5;
 const side=innerWidth>innerHeight;
 /* 12/5 아이패드 손 화면에서 병이 왼쪽 끝에 반쯤 잘리던 것: 엄지 옆에 자리가 없으면 더 위 빈자리로 올려요 */
 const tops=side?[Math.max(58,(H-h)*.59)]:[H-h-margin,(H-h)*.62,(H-h)*.42,macroFrame().top+margin];
 let top=tops[0],left=margin;
 for(const t of tops){const l=dipLeft(t);if(l>=margin){top=t;left=margin;break}if(t===tops[0]||l>left){top=t;left=l}}
 function dipLeft(top){
 let left=margin;
 // Check silhouette scanlines so the bottle can tuck under a rounded corner.
 const slots=zoomed?[index]:displaySlots;
 for(const i of slots){
  const p=workplace==='tips'?tipPlate(i):plateFor(set[i],nailsAt[i]);
  const co=Math.cos(p[4]),si=Math.sin(p[4]);
  function point(x,y){
   const px=p[0]+x*p[2]*co-y*p[3]*si,py=p[1]+x*p[2]*si+y*p[3]*co;
   return workplace==='tips'?{x:px,y:py}:screenPoint(px,py);
  }
  for(let j=0;j<=40;j++){
   const x=j/40-.5,a=point(x,edgeAt(x,set[i])),b=point(x,rootEdge(x,set[i]));
   if(Math.max(a.y,b.y)<top-6||Math.min(a.y,b.y)>top+h+6)continue;
   // Clip the segment to the height of the jar, including straight tip sidewalls.
   const at=y=>a.x+(b.x-a.x)*Math.max(0,Math.min(1,(y-a.y)/(b.y-a.y)));
   const near=Math.abs(b.y-a.y)<.01?Math.min(a.x,b.x):Math.min(at(top-6),at(top+h+6));
   left=Math.min(left,near-w-7);
  }
 }
 return left;}
 const x=Math.floor(left);
 Object.assign(bottle.style,{width:w+'px',height:h+'px',top:top+'px',left:x+'px'});

}
// Old embedded WebKit reports zoomed furniture bounds in local CSS pixels.
function holderBounds(button){
 const r=button.getBoundingClientRect();
 const zoom=uiScale();
 const factor=button.offsetWidth*zoom/r.width;
 return {left:r.left*factor,top:r.top*factor,width:r.width*factor,height:r.height*factor};
}
let pickupCanvas=null,pickupFrame=null;
function liftTool(rect,dip=false,unscrew=false){
 wakeBrush();
 pickupCanvas?.remove();pickupCanvas=pickupFrame=null;
 if(!tool||matchMedia('(prefers-reduced-motion:reduce)').matches){requestDraw();return;}
 const sheet=surface(innerWidth,innerHeight),g=sheet.getContext('2d');
 sheet.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:4';
 document.body.append(sheet);pickupCanvas=sheet;
 const start=performance.now(),selected=tool,initialLoad=paintSettings.load;
 function finish(){sheet.remove();pickupCanvas=pickupFrame=null;requestDraw();}
 function tick(now){
  if(pickupCanvas!==sheet||selected!==tool||active||!$('dialog').hidden){finish();return;}
  const elapsed=Math.max(0,now-start),hold=unscrew?350:0;
  const t=Math.min(1,elapsed/(hold+370)),travel=Math.min(1,Math.max(0,(elapsed-hold)/370)),ease=travel*travel*(3-2*travel);
  const pos=restingTip(),box=cv.getBoundingClientRect(),x=rect.left+rect.width*.5,y=rect.top+(unscrew?0:rect.height*.55);
  g.clearRect(0,0,sheet.width,sheet.height);g.save();
  const endX=box.left+pos.x,endY=box.top+pos.y;
  // Keep the transient pickup surface behind the stage's navigation controls.
  const bar=document.querySelector('header'),barBox=holderBounds(bar);
  g.beginPath();g.rect(0,0,sheet.width,sheet.height);
  g.rect(barBox.left,barBox.top,barBox.width,barBox.height);g.clip('evenodd');
  if(dip){
   const v=t<.5?1-2*t:2*t-1,e=v*v*(3-2*v);
   const rim=rect.top+rect.height*.025;
   if(v<.32){g.beginPath();g.rect(0,0,sheet.width,rim+2);g.clip();}
   g.translate(x+(endX-x)*e,rim+rect.height*.12+(endY-rim-rect.height*.12)*e);
   g.rotate((1-e)*(Math.PI+.55));g.scale(.32+.68*e,.32+.68*e);
  }else{
   const len=Math.max(90,macroFrame().h*.31); /* 11/26 손톱을 줄인 만큼 붓도 */
   const startScale=unscrew?rect.width*.53/Math.min(106,Math.max(68,len*.46)):.26;
   const loosen=Math.min(1,elapsed/350);
   const lift=unscrew?(1-loosen)*len*startScale*.58:0;
   if(unscrew && travel<.06){g.beginPath();g.rect(0,0,sheet.width,y+3);g.clip();}
   g.translate(x+(endX-x)*ease,y+(endY-y)*ease+lift-Math.sin(t*Math.PI)*rect.height*.28);
   g.rotate((1-ease)*(Math.PI+.55+Math.sin(loosen*Math.PI*2)*.13));
   const scale=startScale+(1-startScale)*ease;g.scale(scale,scale);
  }
  g.translate(-pos.x,-pos.y);drawHeldTool(now,g,pos,dip&&t<.5?initialLoad:paintSettings.load);g.restore();
  if(unscrew && travel>.12 && travel<.67){
   const fall=(travel-.12)/.55;
   bead(g,x+(endX-x)*.04,y-rect.height*.19*(1-fall*fall),2.1*(1-.5*fall),coatTint[tool]||colors[ci]);
  }
  if(dip && t>.40){
   const phase=Math.min(1,(t-.40)/.35),rim=rect.top+rect.height*.035;
   g.save();g.globalAlpha=1-phase;g.strokeStyle='#ffe3dcc9';g.lineWidth=1;
   g.beginPath();g.ellipse(x,rim,2+rect.width*.16*phase,1+2*phase,0,0,2*Math.PI);g.stroke();g.restore();
   if(t>.65){
    const drop=(t-.65)/.35;
    bead(g,x+2,rim-rect.height*.23*(1-drop*drop),2.3,coatTint[tool]||colors[ci]);
   }
  }
  if(t<1)scheduleFrame();else finish();
 }
 pickupFrame=tick;requestDraw();
}
