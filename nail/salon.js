let quick=false,quickTab='색',brushWide=true,beforePhoto='',fingerDone=new Set(),quickCoverage=new WeakMap();
let quickGesture=null,patternZone='all',patternRepeat=1,patternHue=0,paintStyle='plain',gradientBase=1;
let finishDressing=false;
let patternReveal=null,completedAt=0;
const quickTabs=[['색','lacquer0'],['무늬','prop28'],['스티커','face9'],['보석','prop18'],['반짝이','prop26']];
function resetSalon(){
 finishDressing=false;spa=freshSpa();spaContact=null;quick=false;quickTab='색';fingerDone.clear();quickCoverage=new WeakMap();
 quickGesture=null;patternReveal=null;completedAt=0;beforePhoto='';paintStyle='plain';look.rings.fill(null);look.bracelet=null;
}
function pickHand(kind){
 if(kind==='order'){look.hand=Math.floor(Math.random()*handNames.length);newHand(kind);return;}
 const c=modal('손 고르기');const grid=document.createElement('div');grid.className='picture-grid tone-row';c.append(grid);
 handNames.forEach((label,i)=>button(grid,label,pic('hand'+i),false,()=>{look.hand=i;newHand(kind);},'sample'));
}
function captureBefore(){
 const tile=snap(true,true);
 try{const url=tile.toDataURL('image/jpeg',.76);if(url.startsWith('data:image/'))return url;}catch{}
 return pngURL(tile);
}
function enterQuick(tab='색'){
 quick=true;quickTab=tab;group=tab==='색'?1:2;sub='';page=0;
 tool=({'색':'color','무늬':'pattern','스티커':'sticker','보석':'gem','반짝이':'glitter'})[tab];chosen=null;
}
function railGo(i){
 if(cureUntil)return;
 pendingJewel=null;spaContact=null;chosen=null;page=0;sub='';quick=false;
 if(i===4){group=4;zoomed=false;tool='soap';}
 if(i===0){group=0;tool='clip';}
 if(i===3){group=3;tool=set[index].old?'strip':'extend';}
 if(i===1||i===2){group=i;tool=i===1?'color':'gem';}
 if(i===5){finishPhoto();return;}
 update();
}
function buildRail(){
 const choices=[
  ['케어',toolImages[1].src,[0,3,4].includes(group),()=>pictureMenu('케어',[
   ['손 씻기',spaIcon('스파 볼').src,()=>railGo(4)],['기본 케어',toolImages[1].src,()=>railGo(0)],['연장',toolImages[0].src,()=>railGo(3)]])],
  ['젤',toolImages[10].src,group===1,()=>pictureMenu('젤',[
   ['젤 도구',toolImages[9].src,()=>railGo(1)],['색 묶음',asset('lacquer0'),collections],['램프',toolImages[10].src,()=>{quick=false;group=1;zoomed=true;toolSelect('lamp');update();}]])],
  ['장식',asset('prop18'),group===2,()=>pictureMenu('장식',[
   ['장식 도구',asset('prop18'),()=>railGo(2)],['손·장신구',asset('hand-preview'+look.hand),wardrobe]])]
 ];
 for(const [label,src,on,act] of choices)button($('rail'),label,picture(src),on,act,'tile');
}
function pictureMenu(title,entries){
 const c=modal(title),grid=document.createElement('div');grid.className='picture-grid';c.append(grid);
 for(const [label,src,act] of entries)button(grid,label,src.endsWith('.webp')?picture(src):src,false,()=>{close();act();},'sample');
 modalButton(c,'닫기',close);
}
function deskMenu(){
 const entries=[['전체 / 확대',zoomed?'⤢':'⊕',()=>{zoomed=!zoomed;if(zoomed&&group===4)enterQuick();update();}],
 ['손·장신구',asset('hand-preview'+look.hand),wardrobe],['앨범',asset('prop29'),openAlbum],
 ['완성',asset('camera'),finishPhoto]];
 if(undos.length)entries.push(['되돌리기','↶',undoChange]);
 if(zoomed){
  entries.push(['손톱 선택',asset('nailfan'),fingerPicker]);
  if(chosen&&['gem','sticker'].includes(tool))entries.push(['장식 조절','⟳',()=>{const c=modal('장식 조절');itemHandles(c);modalButton(c,'닫기',close);}]);
 }
 pictureMenu('작업 도구',entries);
}
function fingerPicker(){
 const c=modal('손톱 선택'),grid=document.createElement('div');grid.className='picture-grid';c.append(grid);
 displaySlots.forEach(i=>{const name=fingers[i];const b=button(grid,name,'',index===i,()=>{close();slideFinger(i);},'sample');
 const thumb=surface(156,222);specimen(thumb,[set[i]]);b.append(thumb);if(fingerDone.has(i))b.append('✓');});
 const turn=delta=>{close();slideFinger(index-delta);};
 button(c,'이전 손톱','‹',false,()=>turn(-1),'key');
 button(c,'다음 손톱','›',false,()=>turn(1),'key');
 let startX;grid.ontouchstart=e=>{startX=e.touches[0].clientX;};
 grid.ontouchend=e=>{const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>36){e.preventDefault();turn(dx<0?1:-1);}};
 modalButton(c,'닫기',close);
}
function comparison(c,before,after){
 const pair=document.createElement('div');pair.className='photo-pair';
 for(const [label,node] of [['꾸미기 전',before?imageEl(before):null],['꾸민 후',after]]){
  if(!node)continue;
  if(pair.children.length){const arrow=document.createElement('span');arrow.className='photo-arrow';arrow.textContent='➜';arrow.ariaHidden='true';pair.append(arrow);}
  const fig=document.createElement('figure');fig.setAttribute('aria-label',t(label));fig.append(node);pair.append(fig);
 }c.append(pair);
}
function confetti(c){
 const layer=document.createElement('div');layer.className='petals';layer.ariaHidden='true';
 for(let i=0;i<18;i++){const p=document.createElement('i');p.style.left=(i*37%100)+'%';p.style.animationDelay=-(i*.67)+'s';layer.append(p);}c.append(layer);
}
function quickEntries(){
 if(quickTab==='색'){
  return [['넓은 붓','brush',()=>{brushWide=true;tool='color';paintStyle='plain';}],['가는 붓','pipette',()=>{brushWide=false;tool='color';paintStyle='plain';}],['솜으로 닦기',null,()=>{tool='clean';}],['줄무늬 칠하기','stamp4',()=>{paintStyle='band';set[index].bandIndex=0;tool='color';}],['그라데이션',null,()=>{paintStyle='sponge';tool='sponge';}]].map(([label,img,act])=>({label,src:img?asset(img):spaIcon(label==='그라데이션'?'스펀지':'거품 문지르기').src,act(){act();update();}}));
 }
 if(quickTab==='무늬')return [['tip','팁',10],['half','반쪽',3],['all','전체',0]].map(([zone,label,id])=>({label,src:asset('stamp'+id),selected:patternZone===zone,act(){patternZone=zone;patternDial();}}));
 if(quickTab==='반짝이')return ['glitter','chrome','aurora'].map(k=>({label:names[k],src:detailImages[k].src,selected:k===tool,act(){tool=k;update();}}));
 return [];
}
function patternDial(){
 const c=modal('무늬 색과 크기');c.classList.add('pattern-dialog');
 const wheel=document.createElement('button');wheel.className='round-dial';wheel.ariaLabel=t('무늬 색상');c.append(wheel);
 const marker=document.createElement('i');wheel.append(marker);
 const range=document.createElement('input');range.type='range';range.min=1;range.max=4;range.value=5-patternRepeat;range.ariaLabel=t('무늬 크기');c.append(range);
 const preview=button(c,'무늬 적용','✓',false,()=>{patternRepeat=5-Number(range.value);tool='pattern';close();},'key');
 function show(){const a=patternHue*Math.PI/180;marker.style.left=(50+37*Math.sin(a))+'%';marker.style.top=(50-37*Math.cos(a))+'%';preview.style.color=patternColor();}
 function point(e){const r=wheel.getBoundingClientRect();patternHue=(Math.atan2(e.clientX-r.left-r.width/2,r.top+r.height/2-e.clientY)*180/Math.PI+360)%360;show();}
 wheel.onpointerdown=e=>{wheel.setPointerCapture(e.pointerId);point(e);};wheel.onpointermove=e=>{if(wheel.hasPointerCapture(e.pointerId))point(e);};wheel.onkeydown=e=>{if(e.key.startsWith('Arrow')){patternHue=(patternHue+(e.key==='ArrowLeft'?345:15))%360;show();}};show();
}
function patternColor(){
 const channel=n=>{const k=(n+patternHue/30)%12;return Math.round(255*(.62-.32*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');};
 return '#'+[0,8,4].map(channel).join('');
}
function salonMark(n,q,last,first){
 if(tool==='extend'&&n.ext?.method==='form'&&n.ext.stage===1&&!n.ext.bead){
  if(first&&Math.abs(q.y+.51)<.25){n.ext.bead=true;n.ext.build[5]=n.ext.build[6]=.8;audio('wet');}
  return true;
 }
 if(!quick)return false;
 if(!contains(n,q.x,q.y) && !['color','sponge'].includes(tool))return ['pattern','clean'].includes(tool);
 if(tool==='pattern'){
  if(first||(active&&!active.patternApplied)){if(active)active.patternApplied=true;delete n.old;n.stamp={id:patternZone==='tip'?10:patternZone==='half'?3:0,base:colors[ci],ink:patternColor(),zone:patternZone,repeat:patternRepeat,at:topAt(n)};patternReveal={n,start:performance.now()};audio('tick');}return true;
 }
 if(tool==='clean'){if(first){const clean=fresh(null,index);for(const k of [...fields,'items','marks','effect','color','finish','wet','settle','pull','mag','grains'])n[k]=clean[k];delete n.stamp;delete n.old;quickCoverage.delete(n);dirty(n);audio('wipe');}return true;}
 if(!['color','sponge'].includes(tool))return false;
 if(!first&&Math.hypot(q.x-last.x,q.y-last.y)<.001)return true;
 if(active&&!first)active.travel=(active.travel||0)+Math.hypot(q.x-last.x,q.y-last.y);
 const radius=brushWide?brushWidth()/2:.15, col=rgb[ci],base=rgb[gradientBase];
 const banded=paintStyle==='band',sponge=tool==='sponge';
 const start=Math.max(0,Math.floor((q.y+.5-radius)*GH)),end=Math.min(GH,Math.ceil((q.y+.5+radius)*GH));
 let touched=false;
 for(let y=start;y<end;y++){
  const v=(y+.5)/GH;if(banded&&Math.floor(v*5)!==(n.bandIndex||0))continue;
  for(let x=0;x<GW;x++){
   const u=(x+.5)/GW-.5;
   if(!contains(n,u,v-.5))continue;
   const d=((u-q.x)/radius)**2+((v-.5-q.y)/(sponge?radius*.8:radius))**2;if(d>=1)continue;
   touched=true;
   if(banded&&active)active.bandTouched=true;
   const k=y*GW+x,a=Math.min(1,(1-d)*.76+.08);
   for(const [j,ch] of ['r','g','b'].entries()){const color=sponge?base[j]*(1-v)+col[j]*v:col[j];n[ch][k]+= (color-n[ch][k])*(n.a[k]?a:1);}
   n.a[k]=Math.min(.97,n.a[k]+a*.8);n.height[k]=.35+n.a[k]*.37;
  }
 }
 if(touched){if(active)active.painted=true;if(n.old?.stage>=2)delete n.old;delete n.stamp;applyPolish(n);n.color=ci;n.wet=true;dirty(n);audio('wet');}return true;
}
function finishRub(){
 if(!quick||!active)return;
 const n=set[index];
 if(tool==='color'&&paintStyle==='band'&&active.bandTouched){n.bandIndex=((n.bandIndex||0)+1)%5;ci=(ci+1)%colors.length;}
 if(active.painted&&tool==='color'&&paintStyle==='plain'&&Math.max(active.travel||0,Math.hypot(active.last.x-active.origin.x,active.last.y-active.origin.y))>.22){
  const old=quickCoverage.get(n);const count=(old?.ci===ci?old.count:0)+1;quickCoverage.set(n,{ci,count});
  if(count>= (brushWide?2:3)){delete n.old;n.a.fill(.94);['r','g','b'].forEach((k,j)=>n[k].fill(rgb[ci][j]));dirty(n);react(n,'shine');}
 }
}
function celebrateNail(){
 if(!zoomed||cureUntil)return;
 const spark=document.createElement('i');spark.className='nail-pop';spark.textContent='✦ ♥ ✦';cv.parentElement.append(spark);setTimeout(()=>spark.remove(),650);
 fingerDone.add(index);react(set[index],'shine');audio('ding');
 if(fingerDone.size===5){finishDressing=true;zoomed=false;quick=false;group=2;sub='rings';page=0;completedAt=performance.now();clapUntil=completedAt+2100;update();return;}
 const next=Array.from({length:5},(_,i)=>(index-i+4)%5).find(i=>!fingerDone.has(i));slideFinger(next);
}
function slideFinger(i){selectFinger((5+i)%5);}
function salonControls(){
 syncDipBottle();
 const nav=$('categories');nav.replaceChildren();
 quickTabs.forEach(([label,img])=>button(nav,label,label==='스티커'?picture(cellUrl(familyPictures[3])):label==='보석'?picture(cellUrl(familyPictures[0])):pic(img),quick&&quickTab===label,()=>{enterQuick(label);update();},'cat-key'));
 $('designCard').hidden=false;
 const target=orderSet[index],nail=set[index];
 const match=nail.color===target.color||(target.effect&&nail.effect===target.effect)||target.items.some(a=>nail.items.some(b=>a.id===b.id));
 $('designCard').classList.toggle('matching',mode==='order'&&zoomed&&!!match);
 if(mode==='order'&&zoomed){specimen($('order'),[orderSet[index]]);orderCardSample=null;}
 const action=$('action');
 let label='완성',symbol='✓',act=finishPhoto;
 if(zoomed){label='손톱 완성';act=celebrateNail;}
 else if(spaDesk()){label='건너뛰기';symbol='➜';act=()=>{enterQuick();update();};}
 else if(sub==='rings'||sub==='bracelets'){label='다음 장신구';symbol='➜';act=()=>{if(sub==='rings'){sub='bracelets';pendingJewel=null;page=0;update();}else wardrobe('room');};}
 action.ariaLabel=t(label);action.textContent=symbol;action.onclick=()=>{if(!cureUntil)act();};

 }
function itemHandles(fn){
 button(fn,'삭제','×',false,()=>{remember();set[index].items=set[index].items.filter(it=>it!==chosen);chosen=null;close();},'handle');
 for(const [label,symbol,delta] of [['작게','−',-.08],['크게','+',.08],['돌리기','⟳',0]])button(fn,label,symbol,false,()=>{remember();if(delta)chosen.scale=Math.max(.08,Math.min(1.3,chosen.scale+delta));else chosen.rot+=Math.PI/8;update();},'handle');
}
const ghostTiles=new WeakMap();
function charmGhost(im){
 if(!im?.naturalWidth)return null;
 if(ghostTiles.has(im))return ghostTiles.get(im);
 const tile=surface(72,72),c=tile.getContext('2d');c.drawImage(im,3,3,66,66);c.globalCompositeOperation='source-in';c.fillStyle='#fff9e9';c.fillRect(0,0,72,72);ghostTiles.set(im,tile);return tile;
}
function drawSalonOverlay(t){
 const p=plateFor(set[index],nailsAt[index]),{x,y}=screenPoint(p[0],p[1]),w=p[2]*view.sx,h=p[3]*view.sy;
 ctx.save();ctx.translate(x,y);ctx.rotate(p[4]+(view.rotation||0));ctx.translate(-x,-y);
 if(mode==='order'&&quick&&['sticker','gem'].includes(tool)){
  const q=orderSet[index].items[0]||{x:0,y:.12};const ghost=charmGhost(partImage(q.id??selectedPart));ctx.save();
  if(ghost){ctx.globalAlpha=.42;ctx.drawImage(ghost,x+w*q.x-w*.22,y+h*q.y-w*.22,w*.44,w*.44);ctx.globalAlpha=1;}ctx.setLineDash([4,4]);ctx.lineWidth=2;ctx.strokeStyle='#fff7edcc';ctx.beginPath();ctx.arc(x+w*q.x,y+h*q.y,w*.23,0,7);ctx.stroke();ctx.restore();
 }
 if(quick&&tool==='color'&&paintStyle==='band'){
  const band=set[index].bandIndex||0;ctx.save();ctx.setTransform(ratio,0,0,ratio,0,0);cameraTransform(ctx,view);ctx.translate(p[0],p[1]);ctx.rotate(p[4]);ctx.scale(p[2],p[3]);ctx.clip(platePath(set[index]));ctx.fillStyle='#fffaec29';ctx.fillRect(-.5,-.5+band/5,1,.2);ctx.restore();
 }
 ctx.restore();
 if(quick&&active&&cursor&&['color','sponge','glitter'].includes(tool)){
  const plate=workplace==='tips'&&!placing?tipPlate(index):p;
  ctx.save();cameraTransform(ctx,view);ctx.translate(plate[0],plate[1]);ctx.rotate(plate[4]);
  ctx.scale(plate[2],plate[3]);ctx.clip(platePath(set[index]));
  const q=local(cursor);ctx.fillStyle='#fff8e4aa';
  for(let i=0;i<6;i++){const x=q.x+Math.sin(t*.012+i*14)*.14,y=q.y+Math.cos(t*.008+i*9)*.06;
   ctx.fillRect(x-.015,y,.03,.004);ctx.fillRect(x,y-.01,.006,.02);}
  ctx.restore();
 }
 if(patternReveal&&patternReveal.n===set[index]&&t-patternReveal.start<380){materialDirty=true;scheduleFrame();}
}
// Overview touches share a transaction. Commit the visited nails only after the
// last single pointer lifts, so even a late second contact cannot leave pigment.
function setupOverviewGestures(){
 const contacts=new Map();
 let drag=null,pair=null,multi=false,lastTap=null;
 function cancelTap(){if(lastTap)clearTimeout(lastTap.timer);lastTap=null;}
 function pairStart(){
  const [a,b]=contacts.values();
  pair={x:(a.x+b.x)/2,y:(a.y+b.y)/2,dist:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),camera:{...overviewZoom}};
 }
 function single(p,id){
  if(pendingJewel!==null && ['rings','bracelets'].includes(sub)){
   if(placeJewel(pendingJewel,p))update();
  }else if(spaDesk() && (id<0||tool==='peel'||tool==='spa')){
   spaTouch(p,true);spaContact=null;
  }else if(id>=0){tapReflective(set[id],local(p,id));selectFinger(id);}
 }
 function tap(p,id){
  if(overviewZoom.scale<=1){single(p,id);return;}
  if(lastTap && Math.hypot(lastTap.x-p.x,lastTap.y-p.y)<24){
   cancelTap();Object.assign(overviewZoom,{scale:1,x:0,y:0});requestDraw();return;
  }
  cancelTap();
  lastTap={...p,timer:setTimeout(()=>{lastTap=null;if(!zoomed&&$('dialog').hidden)single(p,id);},260)};
 }
 function visit(p){
  const id=nearest(p);
  if(id<0)return;
  const q=local(p,id),points=drag.nails.get(id);
  if(!isPaintTool() && tool!=='stones'){
   if(!points)drag.nails.set(id,[q]);
  }else if(Math.abs(q.x)<.85&&Math.abs(q.y)<.8){
   if(points)points.push(q);else drag.nails.set(id,[q]);
  }
 }
 function isSwipe(p){
  const distance=Math.hypot(p.x-drag.p.x,p.y-drag.p.y);
  if(distance<=5)return false;
  if(tool!=='color' || drag.id<0 || spaDesk())return true;
  const id=nearest(p);
  return (id>=0 && id!==drag.id) || distance>=Math.max(14,screenPlate(drag.id).w*.55);
 }
 function visitSegment(p){
  const a=drag.last,steps=Math.ceil(Math.hypot(p.x-a.x,p.y-a.y)/4);
  for(let i=1;i<=steps;i++)visit({x:a.x+(p.x-a.x)*i/steps,y:a.y+(p.y-a.y)*i/steps});
  drag.last=p;
 }
 function paint(nails){
  if(!tool)return;
  if(lacquerTool())paintSettings.load=4;
  for(const [id,points] of nails){
   const q=points[0];
   index=id;if(!partToolSelected() && tool!=='stones')remember();const n=set[id];
   if(tool==='clip'){for(let j=0;j<n.wear.length;j++)n.wear[j]=Math.max(n.wear[j],.045);audio('tick');}
   else if(tool==='color'&&!colorPuff()){
    delete n.old;applyPolish(n);
    const topcoat=paintSettings.bottle>=0&&(n.color>=0||n.pattern||n.stamp);
    if(!topcoat){n.paint=[];n.marks=[];delete n.pattern;delete n.stamp;delete n.page;paintCache.delete(n); // 손 전체에서 쓸어 칠하면 그 색으로 싹 덮여요(파츠는 그대로)
    // 12/12 아스트라: 손 전체로 칠할 때도 새 시어 병의 안쪽이 비친다.
    const material=category===0 && paintSettings.bottle<0 ? brushMaterial() : null;
    const slot=material ? PhotoFinish.slot(n,material) : 0;
    const opacity=material ? 1-.74*material.sheer : Math.min(.91,sheerOpacity(ci));
    n.materialId.fill(slot);
    for(const [k,channel] of ['r','g','b'].entries())n[channel].fill(rgb[ci][k]);
    n.a.fill(opacity);
    n.color=ci;}n.wet=true;
    if(paintSettings.bottle<0&&!reducedMotion.matches)
     materialMotion.set(n,{kind:'lacquer',start:performance.now(),stroke:{pts:points.map(p=>[p.x,p.y]),aspect:localAspect(),r:brushWidth()/2}});
    if(paintSettings.bottle>=0){
     const aspect=localAspect(),pts=[];
     for(let j=0;j<=24;j++)for(let i=0;i<=8;i++)pts.push([Math.max(-.5,Math.min(.5,(j%2?4-i:i-4)/8+.03*Math.sin(j*7.3+i*3.1))),j/24-.5+.012*Math.sin(i*5.7+j*2.9)]);
     (n.paint||=[]).push({k:'glitter',kind:Math.floor(paintSettings.bottle/4),...(paintSettings.bottle===0 && colorNames[ci]==='석류 루비'?{pearlDust:true,rubyDust:true}:{}),col:colors[ci],aspect,r:.09,alpha:.85,seed:Math.floor(Math.random()*0x1000000),pts});
    }
    audio('wet');}
   else if(isPaintTool() || tool==='stones'){
    active={origin:q,last:q,start:performance.now()};
    for(let i=0;i<points.length;i++){
     const point=points[i];mark(n,point,active.last,i===0);
     active.last=point;
    }
    if(active.ink&&active.roll>.23)n.stamp={...active.ink,at:topAt(n)};
    finishAtelier();finishGlassStroke({type:'pointerup'});active=null;
   }
   else if(!['extend','strip','stamp'].includes(tool))mark(n,q,q,true);
   dirty(n);
  }
  update();
 }
 cv.addEventListener('pointerdown',e=>{
  if(zoomed||cureUntil)return;
  const p=position(e);contacts.set(e.pointerId,p);cv.setPointerCapture(e.pointerId);
  if(contacts.size>1){
   e.stopImmediatePropagation();cancelTap();multi=true;drag=null;cursor=null;requestDraw();quickGesture=null;spaContact=null;
   if(contacts.size===2)pairStart();return;
  }
  e.stopImmediatePropagation();drag={p,last:p,id:nearest(p),moved:false,nails:new Map()};visit(p);
 },true);
 cv.addEventListener('pointermove',e=>{
  if(!contacts.has(e.pointerId))return;
  const p=position(e);contacts.set(e.pointerId,p);
  if(multi){
   e.stopImmediatePropagation();if(contacts.size!==2||!pair)return;
   const [a,b]=contacts.values(),start=pair.camera;
   const scale=Math.max(1,Math.min(3,start.scale*Math.hypot(a.x-b.x,a.y-b.y)/pair.dist));
   const offset=(mid,anchor,old,size)=>Math.min(0,Math.max(size*(1-scale),mid-(anchor-old)*scale/start.scale));
   Object.assign(overviewZoom,{scale,x:offset((a.x+b.x)/2,pair.x,start.x,W),y:offset((a.y+b.y)/2,pair.y,start.y,H)});
   requestDraw();return;
  }
  if(!drag)return;
  e.stopImmediatePropagation();
  if(!drag.moved && !isSwipe(p))return;
  if(spaDesk()){
   if(!drag.moved)spaTouch(drag.p,true);
   spaTouch(p,false);
  }else {visitSegment(p);phase=Math.max(-1,Math.min(1,(p.x-drag.p.x)/W*3));if(lacquerTool()){cursor=p;requestDraw();}}
  drag.moved=true;
 },true);
 function end(e){
  if(!contacts.delete(e.pointerId))return;
  if(multi){e.stopImmediatePropagation();if(contacts.size===2)pairStart();if(!contacts.size){multi=false;pair=null;}return;}
  if(!drag)return;
  e.stopImmediatePropagation();
  const end=position(e);
  if(e.type==='pointerup'&&!spaDesk()&&(drag.moved||isSwipe(end))){
   visitSegment(end);drag.moved=true;
  }
  const finished=drag;drag=null;cursor=null;requestDraw();
  spaContact=null;
  if(e.type!=='pointerup')return;
  if(finished.moved){if(!spaDesk() && pendingJewel===null && finished.nails.size)paint(finished.nails);}
  else tap(finished.p,finished.id);
  if(finished.moved)scheduleDraft();
 }
 for(const name of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(name,end,true);
}

function setupSalon(){
 $('deskMenu').onclick=()=>{if(!cureUntil)deskMenu();};
 let pinch=null;
 cv.addEventListener('touchstart',e=>{
  if(e.touches.length!==2||!zoomed||!chosen||!['gem','sticker'].includes(tool))return;
  if(active?.grab?.priorIndex>=0)partTrash.finish({type:'pointercancel'},active.grab);
  const addition=active?.grab?.priorIndex<0?active.grab:null;
  if(!addition)remember();
  const [a,b]=e.touches;pinch={addition,item:chosen,dist:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),angle:Math.atan2(b.clientY-a.clientY,b.clientX-a.clientX),rot:chosen.rot,scale:chosen.scale};
  active=null;cursor=null;paintingLayout(false);e.preventDefault();
 },{passive:false});
 cv.addEventListener('touchmove',e=>{
  if(!pinch||e.touches.length!==2)return;e.preventDefault();
  const [a,b]=e.touches,dx=b.clientX-a.clientX,dy=b.clientY-a.clientY;
  const scale=pinch.scale*Math.hypot(dx,dy)/pinch.dist;
  if(!pinch.item.stone){
   const base=partScaleBase(pinch.item);
   pinch.item.k=paintSettings.partK=Math.max(.4,Math.min(1.97,scale/base));
   pinch.item.scale=base*pinch.item.k;
   syncPartSize(true);
  }else pinch.item.scale=Math.min(1.3,Math.max(.08,scale));
  pinch.item.rot=pinch.rot+Math.atan2(dy,dx)-pinch.angle;requestDraw();
 },{passive:false});
 for(const name of ['touchend','touchcancel'])cv.addEventListener(name,()=>{
  if(!pinch)return;
  if(pinch.addition){
   if(name==='touchcancel')partTrash.finish({type:'pointercancel'},pinch.addition);
   else usedPart(pinch.item.id);
  }
  pinch=null;update();
 });
 const stop=e=>e.stopImmediatePropagation();
 cv.addEventListener('pointerdown',e=>{
  if(cureUntil||quickGesture||active)return;
  const p=position(e);
  if(quick&&!isPaintTool()&&Math.abs(local(p).x)>.58){stop(e);cv.setPointerCapture(e.pointerId);quickGesture={kind:'swipe',id:e.pointerId,p};}
 },true);
 function up(e){const g=quickGesture;if(!g||g.id!==e.pointerId)return;stop(e);quickGesture=null;spaContact=null;
  const dx=position(e).x-g.p?.x;if(e.type==='pointerup'&&g.kind==='swipe'&&Math.abs(dx)>W*.13)slideFinger(index+(dx<0?-1:1));
  update();
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(event,up,true);
}
