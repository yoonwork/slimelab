import {Stage,draw,preview,outline} from './graphics.js';
import {nextAudioTake} from '../../balloon-touch.js';
import {patterns,patternOf,patternDrawing,fillRegion,wraps,setWraps} from './patterns.js';
const C=window.PaperCore,$=id=>document.getElementById(id),T=s=>{const v=window.I18N?.t(s)||s;return window.I18N&&I18N.lang!=='ko'&&/[가-힣]/.test(v)?window.SLIME_STRINGS?.en?.[s]||v:v;}; /* 아직 번역이 없는 말은 한국어 대신 영어로 */
const acEvents=new AbortController(),on=(o,n,f,opts={})=>o.addEventListener(n,f,{...opts,signal:acEvents.signal});
// 사진 모양 고르기 화면에서 새로 쓰는 말(이 장난감 안에서만 보태요. 공용 말 표의 개수는 그대로)
{const rows={'이대로 만들기':['Use this','このままつくる','就这样做','就這樣做','Usar así','Utiliser tel quel','So übernehmen','Usar assim','Pakai ini','Dùng như vậy'],'직접 따라 그리기':['Trace it myself','自分でなぞる','自己描边','自己描邊','Repasarlo yo','Tracer moi-même','Selbst nachzeichnen','Contornar eu mesmo','Telusuri sendiri','Tự tô viền'],'다시 고르기':['Pick again','選びなおす','重新选择','重新選擇','Elegir otra','Choisir à nouveau','Neu wählen','Escolher outra','Pilih lagi','Chọn lại'],'손가락으로 물건 둘레를 따라 그려 주세요':['Trace around the object with your finger','指で物のまわりをなぞってね','用手指沿着物体描一圈','用手指沿著物體描一圈','Repasa el contorno del objeto con el dedo','Trace le contour de l’objet avec ton doigt','Fahre mit dem Finger um den Gegenstand herum','Contorne o objeto com o dedo','Telusuri tepi benda dengan jarimu','Dùng ngón tay tô quanh đồ vật'],'점선 모양으로 만들어져요':['It will be made in the dotted shape','点線の形でできるよ','会按虚线的形状做出来','會按虛線的形狀做出來','Se hará con la forma punteada','Elle prendra la forme en pointillés','Es wird in der gestrichelten Form gemacht','Será feito no formato pontilhado','Akan dibuat sesuai garis putus-putus','Sẽ làm theo hình nét đứt'],'물건을 찾고 있어요…':['Finding the object…','物をさがしているよ…','正在寻找物体…','正在尋找物體…','Buscando el objeto…','Recherche de l’objet…','Gegenstand wird gesucht…','Procurando o objeto…','Mencari benda…','Đang tìm đồ vật…'],'사진 붙이기':['Stick a photo','写真をはる','贴照片','貼照片','Pegar foto','Coller une photo','Foto aufkleben','Colar foto','Tempel foto','Dán ảnh']},langs=['en','ja','zh-Hans','zh-Hant','es','fr','de','pt','id','vi'];
 window.SLIME_STRINGS ||= {};for(const [k,v] of Object.entries(rows))langs.forEach((l,i)=>{const d=window.SLIME_STRINGS[l] ||= {};if(!d[k])d[k]=v[i];});}
for(const el of document.querySelectorAll('[data-t]'))el.textContent=T(el.dataset.t);
PixelIcons.apply($('home'),'home');SlimeSound.button($('sound'));
const thumb=new URLSearchParams(location.search).has('thumb');
let disposed=false,qrReject=null,importJob=0,qrTimer=0,raf=0,lastTime=0,toastTimer=0,tab='make',phase='draw',phaseTime=0,current=C.blank(1,0),fromShelf=false,currentId=null,selectedOffer=null,friendIndex=0,friendDrawing=null,/* 가짜 친구는 없어요(사용자 11/11): 친구 코드를 넣어야 친구 스퀴시가 나와요 */tradeDone=false,tradeBusy=false,storageLocked=false,collection=[],tool=0,ink=8,stroke=null,pointer=null,worker=null,shareBusy=false;
// 12/12 아스트라: 도안은 앞뒷면을 따로 칠하고 손가락이 이동한 거리만큼 감는다.
let back=false,fillHistory=[],pull=null,turnFraction=0,rollBack=false;
const downs=new Map();let stage,tradeReaction=null;
const reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||false;
let tapY=0;on(document,'pointerdown',e=>{tapY=e.clientY;},{capture:true,passive:true});
function tell(s){$('toast').textContent=T(s);$('toast').classList.toggle('top',tapY>innerHeight*.42); /* 아래쪽 단추를 눌렀으면 안내는 위에 띄워요(누른 단추를 가리지 않게) */$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),3500);}
function active(){try{if(parent!==window&&(parent.document.hidden||parent.__slimeNativeActive===false))return false;}catch{}return !disposed&&!document.hidden&&window.__slimeNativeActive!==false&&(!window.slimeAudioActive||window.slimeAudioActive());}
function plugins(){try{return window.Capacitor?.Plugins||window.parent?.Capacitor?.Plugins||{};}catch{return {};}}
let lastHaptic=-1000;function haptic(){if(!active()||thumb||performance.now()-lastHaptic<100)return;lastHaptic=performance.now();try{const h=plugins().Haptics;if(h)h.impact({style:'LIGHT'}).catch(()=>{});else navigator.vibrate?.(8);}catch{}}
// 새 소리를 만들지 않고 실제 바스락 녹음만 작게 틀어요.
const sound=(()=>{
 const groups={wrap:[],paper:[],peel:[],stretch:[]},previous=new Map(),times=new Map();
 const sources=new Set(),abort=new AbortController();
 let ctx=null,started=false;
 function init(){
   if(started||thumb)return;
   started=true;
   try{ctx=new (window.AudioContext||window.webkitAudioContext)();}catch{return;}
   // 12/12 아스트라: 비닐 바스락과 종이 소리에 풍선의 당김·떼기 녹음을 섞는다.
   for(const [group,file,count] of [['wrap','wrap',8],['paper','paper',3],['peel','peel_slime',4],['stretch','lift_slime',6]]){
     for(let i=1;i<=count;i++){
       fetch('sfx/real/'+file+'_0'+i+'.m4a',{signal:abort.signal})
         .then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes))
         .then(buffer=>{if(!abort.signal.aborted)groups[group].push(buffer);}).catch(()=>{});
     }
   }
 }
 function play(power=.55,kind=power<.5?'paper':'wrap'){
   if(!active()||!SlimeSound.on()||thumb)return;
   init();ctx?.resume().catch(()=>{});
   const list=groups[kind],now=performance.now(),gap=kind==='stretch'?185:95;
   if(!list.length||now-(times.get(kind)??-Infinity)<gap||sources.size>=4)return;
   const index=nextAudioTake(list.length,previous.get(kind));
   previous.set(kind,index);times.set(kind,now);
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=list[index];source.playbackRate.value=.9+Math.random()*.2;
   gain.gain.value=Math.min(.9,.22+.6*power);
   source.connect(gain);gain.connect(ctx.destination);sources.add(source);
   source.onended=()=>{sources.delete(source);source.disconnect();gain.disconnect();};
   source.start();
 }
 function stop(){for(const s of sources){try{s.stop();}catch{}}sources.clear();}
 return {init,play,stop,dispose(){abort.abort();stop();ctx?.close().catch(()=>{});}};
})();
const unSound=SlimeSound.onChange(v=>{if(!v)sound.stop();});
try{collection=C.read(localStorage);}catch{storageLocked=true;tell('저장된 보관함을 읽지 못했어요. 기존 데이터는 유지돼요');}
function persist(next){if(storageLocked)throw Error('storage');C.write(localStorage,next);collection=next;}
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
// 보관함 칸: 처음 5칸, 광고를 보면 한 칸씩 늘어요(프리미엄·광고 없는 날은 그냥 늘어요). 최대는 전체 한도(48칸)
const SLOT_KEY='papersquishy-slots';function slots(){let n=5;try{n=Math.max(5,+localStorage.getItem(SLOT_KEY)||5);}catch{}return Math.min(n,C.LIMIT.items);}
let slotBusy=false;async function moreSlot(){if(slotBusy)return false;slotBusy=true;try{const P=window.parent!==window?window.parent:null;let r='open';if(P&&P.slimeRewardAd)r=await P.slimeRewardAd();if(r==='open'||r==='reward'||r===true){try{localStorage.setItem(SLOT_KEY,String(slots()+1));}catch{}tell('보관함이 한 칸 늘었어요!');updateCount();return true;}tell('광고를 끝까지 보면 칸이 늘어요');return false;}catch{return false;}finally{slotBusy=false;}}
function updateCount(){try{$('count').textContent=collection.length+' / '+Math.max(slots(),collection.length);}catch{}}
function markSaved(){try{const on=!!currentId&&collection.some(r=>r.id===currentId),b=$('save');b.classList.toggle('primary',!on);b.textContent=T(on?'보관했어요!':'보관하기');}catch{}}
function save(){try{if(currentId&&collection.some(r=>r.id===currentId)){tell('보관했어요!');return;}if(collection.length>=slots()&&slots()<C.LIMIT.items){if(confirm(T('보관함이 가득 찼어요. 광고를 보고 한 칸 늘릴까요?')))moreSlot().then(ok=>{if(ok)save();});return;}const r={id:uid(),d:C.validate(current)};persist([...collection,r]);currentId=r.id;tell('보관했어요!');$('delete').hidden=false;markSaved();}catch{tell('보관함이 가득 찼거나 저장할 수 없어요');}}
function redraw(){const blankSheet=ownMode&&current.shape!==8; /* 직접 그리기: 아직 모양이 없으면 네모 종이 한 장 */draw(blankSheet?{...current,shape:0}:current,$('paper'),step===4&&(!!patternOf(current)||wraps(current)>0),false,false,step===4?rollBack:back);const c=$('paper'),g=c.getContext('2d');g.save();g.scale(c.width/256,c.height/256);
 if(phase==='draw'&&(!patternOf(current)||step===2)&&!cutDone&&!blankSheet&&!ownStroke){g.setLineDash([7,6]);g.lineWidth=1.6;g.strokeStyle='#c2267a';g.stroke(outline(current));}
 if(ownStroke&&ownStroke.length>=4){g.setLineDash([]);g.lineWidth=2.6;g.lineCap=g.lineJoin='round';g.strokeStyle='#c2267a';g.beginPath();g.moveTo(ownStroke[0],ownStroke[1]);for(let i=2;i<ownStroke.length;i+=2)g.lineTo(ownStroke[i],ownStroke[i+1]);g.stroke();}
 g.restore();$('undo').disabled=patternOf(current)?!fillHistory.length:current.strokes.length===0;}
const shapeNames=['사각형','구름','만두','하트','토끼','곰','고양이','별','직접 그린 모양'];
let ownMode=false,ownStroke=null,ownPtr=null,lastOwn=null,ownBtn=null,shapeChosen=false,paperAct=null,photoMode='sticker',photoSrc=null,shapeBeforeCut=null; /* 직접 그리기·사진으로 만들기 상태 */
function selectButtons(id,index){[...$(id).children].forEach((b,i)=>{b.classList.toggle('selected',i===index);b.setAttribute('aria-pressed',String(i===index));});}
// 아이폰: 버튼 속 그림(캔버스)을 누르면 click이 안 와서(바깥 화면이 캔버스 터치를 막아요) 손을 뗄 때 바로 눌러요. 뒤따르는 click은 한 번 거르고요
function button(parent,label,fn){const b=document.createElement('button');b.setAttribute('aria-label',T(label));b.title=T(label);let down=null,lastTap=-1000;on(b,'pointerdown',e=>{down={id:e.pointerId,x:e.clientX,y:e.clientY};});on(b,'pointercancel',()=>{down=null;});on(b,'pointerup',e=>{const d=down;down=null;if(!d||d.id!==e.pointerId||disposed||b.disabled||Math.abs(e.clientX-d.x)+Math.abs(e.clientY-d.y)>14)return;lastTap=performance.now();fn();});b.onclick=()=>{if(disposed||performance.now()-lastTap<700)return;fn();};parent.append(b);return b;}
function leavePattern(){
 if(patternOf(current)){current=C.blank(1,current.color);back=false;fillHistory=[];}
}
for(const pattern of patterns){
 const b=button($('shapes'),pattern.icon,()=>{
   if(phase!=='draw')return;
   current=patternDrawing(pattern,current.color);ownMode=false;ownStroke=null;ownPtr=null;back=false;fillHistory=[];
   shapeChosen=true;photoSrc=shapeBeforeCut=paperAct=null;updateControls();
 });
 b.classList.add('printed');b.append(preview(patternDrawing(pattern),120));
}
for(let i=0;i<8;i++){const b=button($('shapes'),shapeNames[i],()=>{if(phase!=='draw')return;leavePattern();current.shape=i;delete current.outline;ownMode=false;ownStroke=null;ownPtr=null;shapeChosen=true;shapeBeforeCut=null;paperAct=current.photo&&current.photo[4]===1?'frame':null;if(current.photo&&current.photo[4]===2)delete current.photo;selectButtons('shapes',i+patterns.length);showStep();});const c=preview(C.blank(i,1),96);b.append(c);}
// 직접 그리기(사용자 11/11): 종이 위에 손가락으로 한 바퀴 그리면 그게 스퀴시 모양이 돼요
const ownIcon=d=>{const x=C.blank(8,1);x.outline=d;return preview(x,96);};
const SAMPLE_OWN=(()=>{const p=[];for(let i=0;i<64;i++){const a=i/64*6.2832;const r=82+16*Math.sin(a*3+.6)+8*Math.cos(a*2);p.push(128+Math.cos(a)*r,128+Math.sin(a)*r*.9);}return C.outlineFromStroke(p).outline;})();
ownBtn=button($('shapes'),'직접 그리기',()=>{if(phase!=='draw')return;leavePattern();shapeChosen=true;ownMode=true;paperAct='own';shapeBeforeCut=null;if(current.photo&&current.photo[4]===2)delete current.photo;if(lastOwn&&current.shape!==8){current.shape=8;current.outline=lastOwn.slice();}selectButtons('shapes',8+patterns.length);showStep();tell(current.shape===8?'내 모양이 생겼어요! 다시 그려도 돼요':'손가락으로 빙 둘러 모양을 그려요');});
ownBtn.classList.add('draw-own');ownBtn.append(ownIcon(SAMPLE_OWN));{const t=document.createElement('span');t.textContent=T('직접 그리기');ownBtn.append(t);}
function setOwnIcon(o){const old=ownBtn.querySelector('canvas');if(old)old.replaceWith(ownIcon(o||SAMPLE_OWN));}
const OWN_HINT={small:'조금 더 크게 빙 둘러 그려 주세요',cross:'선이 꼬였어요. 겹치지 않게 한 바퀴만 그려 주세요',thin:'조금 더 통통하게 그려 주세요'};
function pointF(e){const r=$('paper').getBoundingClientRect();return [Math.max(0,Math.min(256,(e.clientX-r.left)/r.width*256)),Math.max(0,Math.min(256,(e.clientY-r.top)/r.height*256))];}
const pinch=new Map();let frameF=null;
function frameSync(){const p=current.photo;frameF=p?[p[1],p[2],p[3]]:null;}
function frameApply(){const p=current.photo;if(!p||!frameF)return;frameF[2]=Math.max(64,Math.min(255,frameF[2]));frameF[0]=Math.max(0,Math.min(255,frameF[0]));frameF[1]=Math.max(0,Math.min(255,frameF[1]));p[1]=Math.round(frameF[0]);p[2]=Math.round(frameF[1]);p[3]=Math.round(frameF[2]);redraw();}
on($('paper'),'pointerdown',e=>{if(phase!=='draw'||step!==0)return;
 if(paperAct==='own'&&ownMode){if(ownPtr!==null)return;e.preventDefault();ownPtr=e.pointerId;try{$('paper').setPointerCapture(e.pointerId);}catch{}ownStroke=pointF(e);redraw();sound.init();return;}
 if(paperAct==='frame'&&current.photo&&current.photo[4]===1){e.preventDefault();try{$('paper').setPointerCapture(e.pointerId);}catch{}if(!pinch.size)frameSync();pinch.set(e.pointerId,pointF(e));}});
on($('paper'),'pointermove',e=>{if(phase!=='draw'||step!==0)return;
 if(ownPtr===e.pointerId&&ownStroke){const ce=e.getCoalescedEvents?.(),events=ce&&ce.length?ce:[e];for(const ev of events){const p=pointF(ev),n=ownStroke.length;if(n<4000&&Math.hypot(p[0]-ownStroke[n-2],p[1]-ownStroke[n-1])>=1.5)ownStroke.push(p[0],p[1]);}redraw();return;}
 const pm=pinch.get(e.pointerId);if(!pm||!frameF)return;const np=pointF(e);
 if(pinch.size>=2){const other=[...pinch.entries()].find(([k])=>k!==e.pointerId)[1],d0=Math.hypot(pm[0]-other[0],pm[1]-other[1]),d1=Math.hypot(np[0]-other[0],np[1]-other[1]);if(d0>6)frameF[2]*=d1/d0;frameF[0]+=(np[0]-pm[0])/2;frameF[1]+=(np[1]-pm[1])/2;}
 else{frameF[0]+=np[0]-pm[0];frameF[1]+=np[1]-pm[1];}
 pinch.set(e.pointerId,np);frameApply();});
function ownEnd(e,cancel){if(ownPtr!==e.pointerId)return;const raw=ownStroke;ownPtr=null;ownStroke=null;if(cancel||!raw){redraw();return;}
 const r=C.outlineFromStroke(raw);if(r.ok){current.shape=8;current.outline=r.outline;lastOwn=r.outline.slice();setOwnIcon(lastOwn);sound.play(.5);haptic();tell('내 모양이 생겼어요! 다시 그려도 돼요');}else tell(OWN_HINT[r.reason]||OWN_HINT.small);showStep();}
on($('paper'),'pointerup',e=>{ownEnd(e,false);pinch.delete(e.pointerId);});
for(const n of ['pointercancel','lostpointercapture'])on($('paper'),n,e=>{if(n==='pointercancel')ownEnd(e,true);else if(ownPtr===e.pointerId)ownEnd(e,false);pinch.delete(e.pointerId);});
function colors(id,fn,n){for(let i=0;i<n;i++){const b=button($(id),T('색상 {n}').replace('{n}',String(i+1)),()=>{fn(i);selectButtons(id,i);});b.style.background=C.colors[i];}}
colors('bases',i=>{current.color=i;redraw();},7);colors('colors',i=>{ink=i;},12);{const w=$('colors').children[9];if(w)w.hidden=true;} /* 하얀 펜이 두 개로 보였어요(첫 칸 하양만 둬요) */
for(const [i,label] of ['펜','마커','크레용','지우개'].entries()){const b=button($('tools'),label,()=>{tool=i;selectButtons('tools',i);selectButtons('stickers',-1);});b.textContent=T(label);}
for(const [i,label] of ['눈과 입','볼터치','별 스티커','꽃 스티커','하트 스티커'].entries()){const b=button($('stickers'),label,()=>{tool=i+4;selectButtons('stickers',i);selectButtons('tools',-1);});const d=C.blank(0);d.strokes=[[i+4,i===0?8:i===1?2:i===2?6:3,24,[128,128]]];const c=preview(d,96);b.append(c);}
selectButtons('tools',0);selectButtons('colors',8);
// 만드는 순서(사용자 11/11): 재료 고르기 → 그리기 → 자르기 → 솜 넣기 → 테이프 붙이기
let step=0,cutDone=false,cutSeen=new Set(),stuffN=0;const STEPS=['고르기','그리기','자르기','솜 넣기','테이프'],STUFF_MAX=8,SECT=16;
function resetSteps(){back=false;fillHistory=[];pull=null;turnFraction=0;paintFlow=null;try{$('maker').classList.remove('drawn-in');}catch(e){}step=0;cutDone=false;cutSeen=new Set();stuffN=0;ownMode=false;ownStroke=null;ownPtr=null;paperAct=null;shapeChosen=false;shapeBeforeCut=null;photoSrc=null;pinch.clear();$('paper').style.transform='';showStep();}
function showStep(){
 const pattern=patternOf(current),wrapping=step===4;
 $('desk').classList.toggle('printed',!!pattern);$('desk').classList.toggle('wrapping',wrapping);
 $('maker').classList.toggle('printed',!!pattern);$('paper').classList.toggle('backside',!!pattern&&back&&step===1);
 $('paperSide').lastElementChild.textContent=back?'2 / 2':'1 / 2';
 $('paperSide').setAttribute('aria-label',T('돌려 보기')+' '+(back?'2 / 2':'1 / 2'));$('rollMore').setAttribute('aria-label',T('테이프 붙이기'));
 $('filmPull').hidden=!wrapping;
 if(wrapping){updateRoll();}else{pull=null;turnFraction=0;rollBack=false;}
 const m=$('maker');m.dataset.step=String(step);$('steps').replaceChildren(...STEPS.map((n,i)=>[n,i]).filter(([,i])=>i!==1||pattern).map(([n,i],k)=>{const e=document.createElement('span');e.textContent=(k+1)+' '+T(n);e.className=i===step?'on':i<step?'done':'';return e;}));
 $('prevStep').hidden=step===0;$('nextStep').hidden=step>=2;$('cutBar').style.width=(cutDone?100:cutSeen.size/SECT*100)+'%';$('stuffBar').style.width=(stuffN/STUFF_MAX*100)+'%';
 $('editorWrap').classList.toggle('uncut',!cutDone);{const sp=document.querySelector('.s3.stepbox p');if(sp)sp.textContent=T(current.color===9?'휴지를 뭉쳐서 톡톡 넣어요':'톡톡 눌러서 솜을 넣어요');}photoRow();$('phaseText').textContent=T([ownMode&&paperAct==='own'?'손가락으로 빙 둘러 모양을 그려요':'재료와 모양을 골라요','그림 그리는 종이','점선을 따라 잘라요','솜을 넣어요','테이프를 붙여요'][step]);redraw();}
on($('nextStep'),'click',()=>{if(phase!=='draw'||step>=2)return;if(step===0&&ownMode&&current.shape!==8){tell('먼저 종이에 모양을 그려 주세요');return;}ownStroke=null;ownPtr=null;pinch.clear();endStroke();step++;if(step===1&&!patternOf(current))step=2;if(step===2)back=false; /* 11/27 사용자 '2 그리기 빼주고': 그리기 단계는 건너뛰어요(그림은 그림판에서) */ /* 11/26 사용자 '이미 다 그려 왔기 때문에 안 그려도': 그려 온 그림은 그리기 단계를 건너뛰어요 */showStep();sound.init();sound.play(.3);});
on($('prevStep'),'click',()=>{if(phase!=='draw'||step===0)return;endStroke();if(step===4){setWraps(current,0);turnFraction=0;}step--;if(step===1&&!patternOf(current))step=0;if(step<3){stuffN=0;$('paper').style.transform='';}if(step<2){cutDone=false;cutSeen=new Set();}showStep();});
for(const [i,label] of ['종이','휴지'].entries()){const b=button($('mats'),label,()=>{if(phase!=='draw')return;current.color=i?9:0;if(i&&current.shape===0&&!current.strokes.length)current.shape=2; /* 휴지는 호빵처럼 둥근 모양이 기본 */ selectButtons('mats',i);updateControls();});b.textContent=T(label);}
{const mat=new URLSearchParams(location.search).get('mat'); /* 홈 만들기: 종이 스퀴시 / 휴지 스퀴시 따로(사용자 11/11). 보관함에서 연 게 아닐 때만 재료를 맞춰요 */ if((mat==='tissue'||mat==='paper')&&!currentId){const want=mat==='tissue'?1:0;if((current.color===9?1:0)!==want)setTimeout(()=>{const bs=document.querySelectorAll('#mats button');if(bs[want])bs[want].click();},0);}}
on($('editorWrap'),'pointermove',e=>{if(phase!=='draw'||step!==2||cutDone||!(e.buttons||e.pointerType==='touch'))return;const r=$('editorWrap').getBoundingClientRect(),dx=(e.clientX-r.left)/r.width-.5,dy=(e.clientY-r.top)/r.height-.5;if(Math.hypot(dx,dy)<.2)return;const k=Math.floor((Math.atan2(dy,dx)+Math.PI)/(2*Math.PI)*SECT)%SECT;if(cutSeen.has(k))return;cutSeen.add(k);sound.init();sound.play(.45);haptic();
 if(cutSeen.size>=SECT){cutDone=true;showStep();setTimeout(()=>{if(phase==='draw'&&step===2){step=3;showStep();}},650);}else $('cutBar').style.width=(cutSeen.size/SECT*100)+'%';});
on($('editorWrap'),'pointerdown',e=>{if(phase!=='draw'||step!==3||stuffN>=STUFF_MAX)return;e.preventDefault();stuffN++;sound.init();sound.play(.6);haptic();const w=$('editorWrap'),r=w.getBoundingClientRect(),p=document.createElement('i');p.className='puff';p.style.left=((e.clientX-r.left)/r.width*100)+'%';p.style.top=((e.clientY-r.top)/r.height*100)+'%';w.append(p);setTimeout(()=>p.remove(),520);
 $('paper').style.transform='scale('+(1+stuffN*.006)+')';$('stuffBar').style.width=(stuffN/STUFF_MAX*100)+'%';if(stuffN>=STUFF_MAX)setTimeout(()=>{if(phase==='draw'&&step===3){step=4;showStep();}},450);});
on($('goTrade'),'click',()=>changeTab('trade'));
// ---- 사진 넣기(그리기 단계): 폰 사진을 골라 기기 안에서만 작게(긴 쪽 192) 줄여 종이에 인쇄하듯 넣어요. 끌어서 옮기고 굵기로 크기를 바꿔요(사용자 11/11) ----
const photoIn=document.createElement('input');photoIn.type='file';photoIn.accept='image/*';photoIn.hidden=true;document.body.append(photoIn);let photoDrag=null;
const photoBtn=button($('tools'),'사진 붙이기',()=>{if(phase!=='draw')return;if(current.photo&&tool!==9){tool=9;selectButtons('tools',4);selectButtons('stickers',-1);$('width').value=String(Math.round(2+(current.photo[3]-24)/231*20));tell('사진을 끌어서 옮기고, 굵기로 크기를 바꿔요');return;}photoMode='sticker';photoIn.value='';try{photoIn.click();}catch{}});photoBtn.textContent=T('사진 붙이기');
// 큰 사진(48MP 같은)을 통째로 풀면 아이폰 웹뷰가 메모리 때문에 꺼질 수 있어서 처음부터 작게(가로 192) 풀어요. 줄여 풀기를 못 하는 기기(iOS 15)는 25MB 넘는 사진을 받지 않아요
let bmpRsz=null;const canBmpResize=()=>bmpRsz||(bmpRsz=new Promise(res=>{try{if(typeof createImageBitmap!=='function'){res(false);return;}const c=document.createElement('canvas');c.width=c.height=8;createImageBitmap(c,{resizeWidth:2,resizeHeight:2,resizeQuality:'high'}).then(b=>{const ok=b.width===2&&b.height===2;try{b.close();}catch{}res(ok);},()=>res(false));}catch{res(false);}}));
function imgDims(f){return f.slice(0,262144).arrayBuffer().then(b=>{const u=new Uint8Array(b),n=u.length,be16=i=>u[i]<<8|u[i+1],be32=i=>(u[i]<<24|u[i+1]<<16|u[i+2]<<8|u[i+3])>>>0,le16=i=>u[i]|u[i+1]<<8,le24=i=>u[i]|u[i+1]<<8|u[i+2]<<16;
 if(n>24&&u[0]===0x89&&u[1]===0x50)return[be32(16),be32(20)];
 if(n>10&&u[0]===0x47&&u[1]===0x49)return[le16(6),le16(8)];
 if(n>30&&u[0]===0x52&&u[8]===0x57){const t=String.fromCharCode(u[12],u[13],u[14],u[15]);if(t==='VP8X')return[le24(24)+1,le24(27)+1];if(t==='VP8 ')return[le16(26)&0x3fff,le16(28)&0x3fff];if(t==='VP8L')return[1+((u[22]<<8|u[21])&0x3fff),1+(((u[24]&0xf)<<10)|u[23]<<2|(u[22]&0xc0)>>6)];}
 if(n>4&&u[0]===0xff&&u[1]===0xd8){let i=2;while(i+9<n){if(u[i]!==0xff){i++;continue;}const m=u[i+1];if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc)return[be16(i+7),be16(i+5)];if(m===0xd8||m===0x01||(m>=0xd0&&m<=0xd7)){i+=2;continue;}i+=2+be16(i+2);}}
 return null;}).catch(()=>null);}
function loadPhotoSmall(f,max,ok,bad){ /* 큰 사진도 메모리를 넘지 않게: 먼저 머리말에서 가로·세로를 읽고, 줄여서 풀 수 있으면 가로·세로를 둘 다 정해 줄여서 풀어요. 못 줄이는 폰(iOS 15)은 1600만 화소가 넘으면 안내만 해요 */
 const viaImg=(w,h)=>{if(w&&h?w*h>16e6:f.size>8*1024*1024){bad();return;}let url;try{url=URL.createObjectURL(f);}catch(e){bad();return;}const im=new Image();im.onload=()=>{try{URL.revokeObjectURL(url);}catch(e){}try{ok(im,im.naturalWidth,im.naturalHeight);}catch(e){bad();}im.onload=im.onerror=null;im.src='';};im.onerror=()=>{try{URL.revokeObjectURL(url);}catch(e){}bad();};im.src=url;};
 imgDims(f).then(d=>{const w=d&&d[0],h=d&&d[1];if(!(w>0&&h>0)){viaImg(0,0);return;}
  canBmpResize().then(can=>{if(!can){viaImg(w,h);return;}const k=Math.min(1,max/Math.max(w,h)),rw=Math.max(1,Math.round(w*k)),rh=Math.max(1,Math.round(h*k));
   createImageBitmap(f,{resizeWidth:rw,resizeHeight:rh,resizeQuality:'high'}).then(b=>{try{ok(b,b.width,b.height);}catch(e){bad();}try{b.close();}catch(e){}},()=>viaImg(w,h));},()=>viaImg(w,h));});}

on(photoIn,'change',()=>{const f=photoIn.files&&photoIn.files[0];if(!f)return;if(photoMode==='fill'){loadPhotoSmall(f,512,fillPhoto,()=>tell('사진을 불러오지 못했어요'));return;}
 loadPhotoSmall(f,384,(im,w,h)=>{const k=Math.min(1,384/Math.max(w,h,1)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);stickerPhoto(c);},()=>tell('사진을 불러오지 못했어요'));});
on($('paper'),'pointerdown',e=>{if(phase!=='draw'||step!==1||tool!==9||!current.photo)return;e.preventDefault();e.stopImmediatePropagation();const p=point(e);photoDrag={id:e.pointerId,dx:current.photo[1]-p[0],dy:current.photo[2]-p[1]};try{$('paper').setPointerCapture(e.pointerId);}catch{}},{capture:true});
on($('paper'),'pointermove',e=>{if(!photoDrag||photoDrag.id!==e.pointerId||!current.photo)return;const p=point(e);current.photo[1]=Math.max(0,Math.min(255,Math.round(p[0]+photoDrag.dx)));current.photo[2]=Math.max(0,Math.min(255,Math.round(p[1]+photoDrag.dy)));redraw();});
for(const n of ['pointerup','pointercancel'])on($('paper'),n,e=>{if(photoDrag&&photoDrag.id===e.pointerId)photoDrag=null;});
on($('width'),'input',()=>{if(tool===9&&current.photo){current.photo[3]=Math.max(24,Math.min(255,Math.round(24+(Number($('width').value)-2)/20*231)));redraw();}});
on(window,'paperphoto',()=>{if(disposed)return;redraw();if(phase==='play'&&stage&&current.photo){stage.clear();stage.add(current);}});
// ---- 사진으로 만들기(사용자 11/11): 고른 사진이 종이 한 장을 꽉 채워요. 네모 안에 넣기(고른 모양 안을 채우고 끌기·두 손가락·크게/작게로 맞춰요) 또는 사진 모양대로(배경을 빼고 물건 모양으로 잘라요). 사진은 기기 안에만 있고 공유 코드에는 안 실려요 ----
function jpegUnder(c,limit=60000){let cv=c;for(let t=0;t<4;t++){for(const q of [.8,.7,.6,.5]){const u=cv.toDataURL('image/jpeg',q);if(u.length<=limit)return u;}const n=document.createElement('canvas');n.width=Math.max(1,Math.round(cv.width*.75));n.height=Math.max(1,Math.round(cv.height*.75));n.getContext('2d').drawImage(cv,0,0,n.width,n.height);cv=n;}return null;}
function fillPhoto(im,w,h){const k=Math.min(1,384/Math.max(1,Math.min(w,h)),512/Math.max(1,w,h)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*k));c.height=Math.max(1,Math.round(h*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);if(patternOf(current)){leavePattern();shapeChosen=false;}photoSrc=c;applyFill(true);if(frameAfter){frameAfter=false;cutPhoto();}else setTimeout(()=>{try{$('photoFill').scrollIntoView({block:'center',behavior:'smooth'});}catch{}},60);} /* 사진 단추(네모 안에 넣기·사진 모양대로·작게·크게)가 화면에 보이게 */
function applyFill(fresh){if(!photoSrc)return false;const u=jpegUnder(photoSrc);if(!u){tell('사진을 불러오지 못했어요');return false;}
 if(shapeBeforeCut){current.shape=shapeBeforeCut[0];if(shapeBeforeCut[1])current.outline=shapeBeforeCut[1].slice();else delete current.outline;ownMode=current.shape===8;shapeBeforeCut=null;}
 else if(fresh&&!shapeChosen&&current.shape!==8){current.shape=0;delete current.outline;} /* 처음엔 네모 */
 current.photo=[u,128,128,136,1];paperAct='frame';ownStroke=null;ownPtr=null;tool=0;selectButtons('tools',0);updateControls();tell('사진을 끌어서 자리를 맞추고, 두 손가락이나 크게·작게로 크기를 맞춰요');return true;}
// 배경 빼기: 사진 가장자리 띠의 색(완만한 그라데이션까지)과 다른 곳을 물건으로 보고, 가장 큰 덩어리의 바깥선을 따라가요(커스텀 스퀴시와 같은 방법)
function photoMask(img,M){const c=document.createElement('canvas');c.width=c.height=M;const g=c.getContext('2d',{willReadFrequently:true});const w=img.width,h=img.height,sc=M/Math.max(w,h),dw=w*sc,dh=h*sc,ox=(M-dw)/2,oy=(M-dh)/2;g.drawImage(img,ox,oy,dw,dh);
 const d=g.getImageData(0,0,M,M).data,n=M*M;for(let pass=0;pass<2;pass++){const t=Uint8ClampedArray.from(d);for(let y=1;y<M-1;y++)for(let x=1;x<M-1;x++)for(let ch=0;ch<3;ch++){let s2=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)s2+=t[((y+dy)*M+x+dx)*4+ch];d[(y*M+x)*4+ch]=s2/9;}}
 const ob=new Uint8Array(n),X0=Math.ceil(ox)+2,X1=Math.floor(ox+dw)-3,Y0=Math.ceil(oy)+2,Y1=Math.floor(oy+dh)-3,S=new Float64Array(9),R=[new Float64Array(3),new Float64Array(3),new Float64Array(3)],ring=[];
 for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){if(x>X0+2&&x<X1-2&&y>Y0+2&&y<Y1-2)continue;const u=x/M-.5,v=y/M-.5,o=(y*M+x)*4,f=[1,u,v];ring.push(o,u,v);for(let a=0;a<3;a++){for(let b=0;b<3;b++)S[a*3+b]+=f[a]*f[b];for(let ch=0;ch<3;ch++)R[ch][a]+=f[a]*d[o+ch];}}
 const det3=m=>m[0]*(m[4]*m[8]-m[5]*m[7])-m[1]*(m[3]*m[8]-m[5]*m[6])+m[2]*(m[3]*m[7]-m[4]*m[6]),D=det3(S)||1e-9,coef=R.map(r=>[0,1,2].map(j=>{const m=S.slice();for(let a=0;a<3;a++)m[a*3+j]=r[a];return det3(m)/D;})),bgAt=(u,v,ch)=>coef[ch][0]+coef[ch][1]*u+coef[ch][2]*v;
 const res=[];for(let i=0;i<ring.length;i+=3){let e=0;for(let ch=0;ch<3;ch++)e+=(d[ring[i]+ch]-bgAt(ring[i+1],ring[i+2],ch))**2;res.push(Math.sqrt(e));}res.sort((a,b)=>a-b);const rs=res.length?res[Math.floor(res.length*.95)]:0,th=Math.min(64,Math.max(30,rs*1.3+8));
 // 배경 색 모음: 가장자리 띠에 자주 나오는 색들(식탁보 무늬·나뭇결·손이 걸친 곳). 이 색들과 비슷하면 배경이에요
 const bins=new Map(),nR=ring.length/3;for(let i=0;i<ring.length;i+=3){const o=ring[i],kk=(d[o]>>5)<<6|(d[o+1]>>5)<<3|d[o+2]>>5;let b=bins.get(kk);if(!b)bins.set(kk,b=[0,0,0,0]);b[0]+=d[o];b[1]+=d[o+1];b[2]+=d[o+2];b[3]++;}
 const pal=[];if(rs*1.3+8>38)bins.forEach(b=>{if(b[3]>=Math.max(4,nR*.015))pal.push(b[0]/b[3],b[1]/b[3],b[2]/b[3]);});const palD=o=>{let mm=1e9;for(let j=0;j<pal.length;j+=3){const a=d[o]-pal[j],b=d[o+1]-pal[j+1],c2=d[o+2]-pal[j+2],q=a*a+b*b+c2*c2;if(q<mm)mm=q;}return Math.sqrt(mm);};
 for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const o=(y*M+x)*4,u=x/M-.5,v=y/M-.5;let e=0,pb=0,bb=0;for(let ch=0;ch<3;ch++){const bv=bgAt(u,v,ch);e+=(d[o+ch]-bv)**2;pb+=d[o+ch]*bv;bb+=bv*bv;}if(Math.sqrt(e)>th&&palD(o)<36){ob[y*M+x]=0;continue;}let sh=false;if(Math.sqrt(e)>th){const k=pb/(bb||1);if(k>.45&&k<.97){let f=0;for(let ch=0;ch<3;ch++)f+=(d[o+ch]-k*bgAt(u,v,ch))**2;sh=Math.sqrt(f)<13;}}ob[y*M+x]=Math.sqrt(e)>th&&!sh?1:0;}
 let m=mainBlob(ob,M);
 for(let pass=0;pass<3;pass++){const o=new Uint8Array(n);for(let y=1;y<M-1;y++)for(let x=1;x<M-1;x++){let s2=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)s2+=m[(y+dy)*M+x+dx];o[y*M+x]=pass<2?(s2>=5?1:0):(s2===9?1:0);}m=o;}
 let cnt=0;for(let i=0;i<n;i++)cnt+=m[i];return {m,frac:cnt/(dw*dh)};}
// 물건 덩어리: 가장자리와 이어진 빈 곳만 배경(안쪽 구멍은 메워요) → 가장 큰 덩어리 + 그 바로 옆(3칸 안)에 붙은 조각(살짝 떨어진 머그 손잡이·귀 같은 것) → 틈을 메워 한 덩어리로
function mainBlob(ob,M){const n=M*M,bg=new Uint8Array(n),st=[];for(let i=0;i<M;i++)st.push(i,n-M+i,i*M,i*M+M-1);while(st.length){const i=st.pop();if(bg[i]||ob[i])continue;bg[i]=1;const x=i%M;if(x>0)st.push(i-1);if(x<M-1)st.push(i+1);if(i>=M)st.push(i-M);if(i<n-M)st.push(i+M);}
 const lab=new Int32Array(n),size=[0];let best=0,bestN=0,L=0;for(let i=0;i<n;i++){if(bg[i]||lab[i])continue;L++;let cnt=0;st.push(i);lab[i]=L;while(st.length){const j=st.pop();cnt++;const x=j%M;for(const q of [x>0?j-1:-1,x<M-1?j+1:-1,j-M,j+M])if(q>=0&&q<n&&!bg[q]&&!lab[q]){lab[q]=L;st.push(q);}}size.push(cnt);if(cnt>bestN){bestN=cnt;best=L;}}
 const m=new Uint8Array(n);if(!best)return m;for(let i=0;i<n;i++)m[i]=lab[i]===best?1:0;if(L<2)return m;
 const R=3,grow=(a,v)=>{const t=new Uint8Array(n),o=new Uint8Array(n);for(let y=0;y<M;y++)for(let x=0;x<M;x++){let h=1-v;for(let d=-R;d<=R&&h!==v;d++){const xx=x+d;if(xx>=0&&xx<M&&a[y*M+xx]===v)h=v;}t[y*M+x]=h;}for(let y=0;y<M;y++)for(let x=0;x<M;x++){let h=1-v;for(let d=-R;d<=R&&h!==v;d++){const yy=y+d;if(yy>=0&&yy<M&&t[yy*M+x]===v)h=v;}o[y*M+x]=h;}return o;}; /* v=1 넓히기, v=0 좁히기 */
 const near=grow(m,1),keep=new Uint8Array(L+1),minN=Math.max(10,bestN*.015);let add=false;for(let i=0;i<n;i++){const l=lab[i];if(l&&l!==best&&near[i]&&size[l]>=minN&&!keep[l]){keep[l]=1;add=true;}}
 if(!add)return m;for(let i=0;i<n;i++)if(keep[lab[i]])m[i]=1;const c=grow(grow(m,1),0);for(let i=0;i<n;i++)if(c[i])m[i]=1;return m;}
function traceMask(m,M){let s0=-1;for(let i=0;i<M*M;i++)if(m[i]){s0=i;break;}if(s0<0)return null;const DX=[1,1,0,-1,-1,-1,0,1],DY=[0,1,1,1,0,-1,-1,-1],at=(x,y)=>x>=0&&y>=0&&x<M&&y<M&&m[y*M+x];const sx=s0%M,sy=s0/M|0;let cx=sx,cy=sy,bd=4;const out=[cx+.5,cy+.5];
 for(let it=0;it<40000;it++){let mv=-1;for(let k=1;k<=8;k++){const d=(bd+k)%8;if(at(cx+DX[d],cy+DY[d])){mv=d;break;}}if(mv<0)break;cx+=DX[mv];cy+=DY[mv];bd=mv%2?(mv+5)%8:(mv+6)%8;if(cx===sx&&cy===sy)break;out.push(cx+.5,cy+.5);}return out.length>24?out:null;}
// 사진 붙이기 = 인쇄 스티커(11/11 테스트: 사진 네모·베이지 배경이 통째로 붙었어요): 사진 속 물건만 오려(폰 앱이면 기기의 피사체 오려 내기, 아니면 배경 빼기) 하얀 테두리 스티커로. 물건을 못 찾으면 하얀 테두리 사진 카드로. 사진은 기기 밖으로 안 나가요
let stickJob=0;
function stickerPhoto(c0){const SM=128,job=++stickJob;let auto=null;try{const K=photoMask(c0,SM);auto=K.frac>.03&&K.frac<.85?traceMask(K.m,SM):null;}catch{auto=null;}
 const finish=flat=>{if(job!==stickJob||phase!=='draw')return;const w0=c0.width,h0=c0.height,sc=SM/Math.max(w0,h0),ox=(SM-w0*sc)/2,oy=(SM-h0*sc)/2;let cx0=0,cy0=0,cw=w0,ch=h0,cut=null;
  if(flat){const pts=smoothPts(flatPts(flat),72,2).map(q=>[(q[0]-ox)/sc,(q[1]-oy)/sc]);let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of pts){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
   const pad=Math.max(x1-x0,y1-y0)*.03;cx0=Math.max(0,Math.floor(x0-pad));cy0=Math.max(0,Math.floor(y0-pad));cw=Math.min(w0,Math.ceil(x1+pad))-cx0;ch=Math.min(h0,Math.ceil(y1+pad))-cy0;
   if(cw>8&&ch>8){cut=[];for(const q of pts)cut.push(Math.max(0,Math.min(255,Math.round((q[0]-cx0)/cw*255))),Math.max(0,Math.min(255,Math.round((q[1]-cy0)/ch*255))));}else{cx0=cy0=0;cw=w0;ch=h0;}}
  const k=Math.min(1.5,192/Math.max(cw,ch)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(cw*k));c.height=Math.max(1,Math.round(ch*k));c.getContext('2d').drawImage(c0,cx0,cy0,cw,ch,0,0,c.width,c.height);
  const u=jpegUnder(c,40000);if(!u){tell('사진을 불러오지 못했어요');return;}
  current.photo=cut?[u,128,128,120,3,cut]:[u,128,128,120,4];tool=9;selectButtons('tools',4);selectButtons('stickers',-1);$('width').value=String(Math.round(2+(120-24)/231*20));redraw();tell('사진을 끌어서 옮기고, 굵기로 크기를 바꿔요');};
 const P=cutPlugin();if(!P){finish(auto);return;}
 tell('물건을 찾고 있어요…');let fin=false;const done=np=>{if(fin)return;fin=true;clearTimeout(to);finish(np||auto);},to=setTimeout(()=>done(null),6000);
 try{Promise.resolve(P.cutout({image:c0.toDataURL('image/jpeg',.9)})).then(r=>{if(!r||!r.ok||typeof r.mask!=='string'){done(null);return;}const mi=new Image();mi.onload=()=>{let np=null;try{const K=alphaMask(mi,SM);np=K.frac>.01&&K.frac<.92?traceMask(K.m,SM):null;}catch{np=null;}done(np);};mi.onerror=()=>done(null);mi.src=r.mask;},()=>done(null));}catch{done(null);}}
// 사진 모양대로(사용자 11/11 "사진 넣으면 그 사진 모양대로"): 사진을 크게 띄우고 찾은 물건 둘레를 점선으로 보여 줘요. 이대로 만들기 / 직접 따라 그리기 / 다시 고르기
// 폰 앱이면 기기의 '피사체 오려 내기'(아이폰 iOS 17+, 안드로이드 ML Kit)를 먼저 써요. 못 찾으면 바로 손가락으로 따라 그리기. 사진은 기기 밖으로 안 나가요
const FM=160;let FR=null,frJob=0,frameAfter=false;
/* 11/26 사용자 '이미 그렸는데 왜 다시 그려·모양 바꾸는 것도 이상하고·종이랑 휴지 앞에서 골랐는데': 그림판에서 넘어온 그림은 모양이 잡히는 대로 바로 넘어가요.
   quick(만들기 화면에서 재료까지 골랐을 때)이면 자르기·솜·테이프도 건너뛰어 바로 완성. 어느 길로 모양이 잡혔든(자동·이대로 만들기·따라 그리기) 여기로 와요 */
let paintFlow=null;
function paintDone(){if(!paintFlow||FR)return;if(!(current.photo&&current.photo[4]===2)){paintFlow=null;return;} /* 11/26 검토: 모양을 못 만들었으면 다음 사진에 남지 않게 */const q=paintFlow.quick;paintFlow=null;$('maker').classList.add('drawn-in');if(q){cutDone=true;stuffN=STUFF_MAX;step=4;showStep();setTimeout(()=>{if(!disposed&&phase==='draw'&&step===4){setWraps(current,4);inflate();}},700);}}
function cutPlugin(){try{const P=window.parent!==window?window.parent:null,Cp=(P&&P.Capacitor)||window.Capacitor;if(!Cp||!Cp.isNativePlatform||!Cp.isNativePlatform())return null;return (Cp.Plugins&&Cp.Plugins.SlimeCutout)||(Cp.registerPlugin?Cp.registerPlugin('SlimeCutout'):null);}catch{return null;}}
function alphaMask(img,M){const c=document.createElement('canvas');c.width=c.height=M;const g=c.getContext('2d',{willReadFrequently:true}),w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,sc=M/Math.max(w,h);g.drawImage(img,(M-w*sc)/2,(M-h*sc)/2,w*sc,h*sc);const d=g.getImageData(0,0,M,M).data,n=M*M,ob=new Uint8Array(n);for(let i=0;i<n;i++)ob[i]=d[i*4+3]>128?1:0;
 const m=mainBlob(ob,M);let cnt=0;for(let i=0;i<n;i++)cnt+=m[i];return {m,frac:cnt/(w*sc*h*sc)};}
const flatPts=f=>{const p=[];for(let i=0;i+1<f.length;i+=2)p.push([f[i],f[i+1]]);return p;};
function maskPoly(K,lo){const f=K&&K.frac>lo&&K.frac<.92?traceMask(K.m,FM):null;return f?flatPts(f):null;}
const frEl=document.createElement('div');frEl.hidden=true;frEl.setAttribute('role','dialog');frEl.style.cssText='position:fixed;inset:0;z-index:60;background:#fff7fb;display:flex;flex-direction:column;align-items:center;gap:8px;padding:calc(max(14px,env(safe-area-inset-top)) + 8px) 12px calc(max(12px,env(safe-area-inset-bottom)) + 4px)';
{const st=document.createElement('style');st.textContent='html{background:#fff1fa;min-height:100%}body{min-height:100vh;box-sizing:border-box}/* 아래쪽 배경이 끊기지 않게 */#finished>p{display:none}/* 같은 안내가 종이 아래에도 있어서 두 번 보였어요 */#maker .actions{position:sticky;bottom:calc(env(safe-area-inset-bottom) + 6px);z-index:5;background:#fff;padding:8px 0 2px;margin-top:10px;box-shadow:0 -10px 10px -8px #c2267a40}/* 다음 단추가 늘 화면 아래에 보여요(작은 폰에서 아이가 다음을 못 찾았어요) */.ps-frame[hidden]{display:none!important}.ps-frame .fh{font-weight:700;font-size:14px;line-height:1.3;text-align:center;background:#fff;border:2px solid #c2267a;border-radius:10px;padding:6px 12px;max-width:92vw;color:#7a1f52}.ps-frame canvas{flex:1 1 auto;width:100%;min-height:0;touch-action:none;display:block}.ps-frame .fr{display:flex;gap:6px;width:100%;max-width:520px}.ps-frame .fr button{flex:1 1 0;min-width:0;min-height:46px;font-size:14px;line-height:1.2;word-break:keep-all}.ps-frame .fr button.selected{outline:3px solid #c2267a}.ps-frame .fr button:disabled{opacity:.45}';(document.head||document.body).append(st);}
/* 12/06 겹침 검사: 아래에 붙은 '다음' 띠가 처음 화면에서 모양 둘째 줄·직접 그리기를 덮어서, 띠 위 내용을 칸 하나(ps-scroll)에 담고 칸이 띠 바로 위에서 끝나게 해요(넘치는 건 칸 안에서 스크롤, 띠는 그대로 아래) */{const mk=document.getElementById('maker'),act=mk&&[...mk.children].find(e=>e.classList.contains('actions'));if(act){const sc=document.createElement('div');sc.className='ps-scroll';sc.style.cssText='overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch';while(mk.firstChild&&mk.firstChild!==act)sc.appendChild(mk.firstChild);mk.insertBefore(sc,act);const fit=()=>{const st=sc.scrollTop;sc.style.maxHeight='';if(mk.hidden||!mk.offsetParent)return;sc.style.height='3000px';const de=document.documentElement,y=scrollY,r=sc.getBoundingClientRect(),below=de.scrollHeight-(r.bottom+y);sc.style.height='';const h=Math.floor(innerHeight-(r.top+y)-below);if(h>0&&h<sc.scrollHeight){sc.style.maxHeight=Math.max(h,120)+'px';sc.scrollTop=st;}};let q=0;const later=()=>{if(!q){q=1;requestAnimationFrame(()=>{q=0;fit();});}};addEventListener('resize',later);addEventListener('load',later);if(window.ResizeObserver){const ro=new ResizeObserver(later);[act,document.querySelector('.desk'),document.querySelector('.top'),document.querySelector('.heading'),document.querySelector('.tabs')].forEach(e=>e&&ro.observe(e));}const mo=new MutationObserver(later);mo.observe(document.querySelector('main')||document.body,{attributes:true,attributeFilter:['hidden','data-step'],subtree:true});mo.observe(document.body,{attributes:true,attributeFilter:['class']});later();}}
frEl.className='ps-frame';const frHint=document.createElement('div');frHint.className='fh';const frc=document.createElement('canvas'),frRow=document.createElement('div');frRow.className='fr';frEl.append(frHint,frc,frRow);document.body.append(frEl);const frg=frc.getContext('2d');
const frBtns=[['이대로 만들기',()=>{if(FR&&FR.poly){frameMake(FR.poly);paintDone();}}],['직접 따라 그리기',()=>{if(!FR)return;FR.mode='trace';FR.pts=[];frameUI();}],['다시 고르기',()=>{paintFlow=null;frameClose();frameAfter=true;photoMode='fill';photoIn.value='';try{photoIn.click();}catch{}}]].map(([ko,fn])=>{const b=button(frRow,ko,fn);b.textContent=T(ko);return b;});
function cutPhoto(){if(phase!=='draw'||!photoSrc)return;const fp=photoSrc;let poly=null;try{poly=maskPoly(photoMask(fp,FM),.04);}catch{poly=null;}
 const job=++frJob;FR={fp,poly,mode:poly?'view':'trace',pts:[],drawing:false,rect:[0,0,1,1]};frEl.hidden=false;frameUI();
 const P=cutPlugin();if(!P)return;FR.mode='busy';frameUI();
 let fin=false;const done=np=>{if(fin)return;fin=true;if(!FR||frJob!==job)return;if(np)FR.poly=np;if(FR.mode==='busy')FR.mode=FR.poly?'view':'trace';frameUI();},to=setTimeout(()=>done(null),9000);
 try{Promise.resolve(P.cutout({image:fp.toDataURL('image/jpeg',.9)})).then(r=>{clearTimeout(to);if(!r||!r.ok||typeof r.mask!=='string'){done(null);return;}const mi=new Image();mi.onload=()=>{let np=null;try{np=maskPoly(alphaMask(mi,FM),.01);}catch{np=null;}done(np);};mi.onerror=()=>done(null);mi.src=r.mask;},()=>{clearTimeout(to);done(null);});}catch{clearTimeout(to);done(null);}}
function frameClose(){frJob++;FR=null;frEl.hidden=true;}
function frameUI(){if(!FR)return;frHint.textContent=T(FR.mode==='busy'?'물건을 찾고 있어요…':FR.mode==='trace'?'손가락으로 물건 둘레를 따라 그려 주세요':'점선 모양으로 만들어져요');frBtns[0].disabled=!FR.poly||FR.mode==='busy';frBtns[1].classList.toggle('selected',FR.mode==='trace');frameDraw();}
function frMap(){const fp=FR.fp,s=FM/Math.max(fp.width,fp.height),ox=(FM-fp.width*s)/2,oy=(FM-fp.height*s)/2,[rx,ry,rw,rh]=FR.rect;return {toS:q=>[rx+(q[0]-ox)/(fp.width*s)*rw,ry+(q[1]-oy)/(fp.height*s)*rh],toM:(x,y)=>[ox+Math.max(0,Math.min(1,(x-rx)/rw))*fp.width*s,oy+Math.max(0,Math.min(1,(y-ry)/rh))*fp.height*s]};}
function smoothPts(p,n,k){const L=[0];for(let i=1;i<=p.length;i++){const a=p[i-1],b=p[i%p.length];L.push(L[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));}const tot=L[p.length]||1;let q=[],j=0;for(let t=0;t<n;t++){const want=tot*t/n;while(L[j+1]<want)j++;const a=p[j],b=p[(j+1)%p.length],u=(want-L[j])/((L[j+1]-L[j])||1);q.push([a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u]);}for(let t=0;t<k;t++)q=q.map((v,i)=>{const a=q[(i+n-1)%n],b=q[(i+1)%n];return [(a[0]+2*v[0]+b[0])/4,(a[1]+2*v[1]+b[1])/4];});return q;}
function frameDraw(){if(!FR)return;const d=Math.min(2,devicePixelRatio||1),cw=frc.clientWidth,ch=frc.clientHeight;if(frc.width!==Math.round(cw*d)||frc.height!==Math.round(ch*d)){frc.width=Math.round(cw*d);frc.height=Math.round(ch*d);}
 const g=frg,fp=FR.fp,k=Math.min((cw-8)/fp.width,(ch-8)/fp.height),rw=fp.width*k,rh=fp.height*k;FR.rect=[(cw-rw)/2,(ch-rh)/2,rw,rh];g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,cw,ch);g.drawImage(fp,FR.rect[0],FR.rect[1],rw,rh);
 const mp=frMap(),line=(pts,closed)=>{g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));if(closed)g.closePath();};g.lineCap=g.lineJoin='round';
 if(FR.mode!=='trace'&&FR.poly){const sp=smoothPts(FR.poly,160,2).map(mp.toS);g.save();g.beginPath();g.rect(FR.rect[0],FR.rect[1],rw,rh);sp.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fillStyle='rgba(255,247,251,.55)';g.fill('evenodd');g.restore();line(sp,true);g.strokeStyle='#fff';g.lineWidth=6;g.stroke();g.setLineDash([9,7]);g.strokeStyle='#c2267a';g.lineWidth=3;g.stroke();g.setLineDash([]);}
 if(FR.mode==='trace'&&FR.pts.length>1){line(FR.pts,!FR.drawing);g.strokeStyle='#fff';g.lineWidth=9;g.stroke();g.strokeStyle='#ff7fbf';g.lineWidth=5;g.stroke();}}
on(frc,'pointerdown',e=>{if(!FR||FR.mode!=='trace')return;e.preventDefault();const R=frc.getBoundingClientRect();FR.drawing=true;FR.pts=[[e.clientX-R.left,e.clientY-R.top]];try{frc.setPointerCapture(e.pointerId);}catch{}frameDraw();sound.init();});
on(frc,'pointermove',e=>{if(!FR||!FR.drawing)return;e.preventDefault();const R=frc.getBoundingClientRect(),x=e.clientX-R.left,y=e.clientY-R.top,l=FR.pts[FR.pts.length-1];if(Math.hypot(x-l[0],y-l[1])>3&&FR.pts.length<3000){FR.pts.push([x,y]);frameDraw();}});
function frEnd(){if(!FR||!FR.drawing)return;FR.drawing=false;const mp=frMap(),px=FR.pts;let why=px.length<8?'small':null;if(!why)why=frameMake(px.map(q=>mp.toM(q[0],q[1])),true);if(!why)paintDone();if(why&&FR){frHint.textContent=T(OWN_HINT[why]||OWN_HINT.small);FR.pts=[];frameDraw();haptic();}}
on(frc,'pointerup',frEnd);on(frc,'pointercancel',frEnd);
for(const n of ['touchstart','touchmove','touchend'])on(frc,n,ev=>ev.preventDefault(),{passive:false});
on(window,'resize',()=>{if(FR)frameDraw();});
// 모양 만들기: 물건 윤곽(subj, 모양 칸 점)을 종이 여백만큼 살짝 넓혀 자르고, 사진은 물건 윤곽 안에만(바깥 여백은 종이 색) 그려요
function frameMake(subj,traced){if(phase!=='draw'||!photoSrc)return 'small';const sm=smoothPts(subj,200,2),k256=256/FM;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;for(const q of sm){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]);}
 const pad=Math.max(1.5,Math.max(x1-x0,y1-y0)*(traced?.015:.035)),mc=document.createElement('canvas');mc.width=mc.height=FM;const mg=mc.getContext('2d',{willReadFrequently:true});mg.beginPath();sm.forEach((q,i)=>i?mg.lineTo(q[0],q[1]):mg.moveTo(q[0],q[1]));mg.closePath();mg.fillStyle=mg.strokeStyle='#000';mg.lineJoin='round';mg.lineWidth=pad*2;mg.fill();mg.stroke();
 const id=mg.getImageData(0,0,FM,FM).data,m=new Uint8Array(FM*FM);for(let i=0;i<m.length;i++)m[i]=id[i*4+3]>127?1:0;const out=traceMask(m,FM);
 let r=out?C.outlineFromStroke(out.map(v=>v*k256)):null;if(!r||!r.ok)r=C.outlineFromStroke([].concat(...sm.map(q=>[q[0]*k256,q[1]*k256])));if(!r.ok)return r.reason||'small';
 const [k,cx,cy,ox,oy]=r.tf,N=384,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),w=photoSrc.width,h=photoSrc.height,sc=256/Math.max(w,h); /* 마스크와 같은 자리(종이 256칸에 맞춘 사진)를 모양과 똑같이 옮겨 그려요 */
 g.fillStyle=C.colors[current.color];g.fillRect(0,0,N,N);g.setTransform(N/256*k,0,0,N/256*k,N/256*(128-cx*k+ox),N/256*(128-cy*k+oy));g.save();g.beginPath();sm.forEach((q,i)=>i?g.lineTo(q[0]*k256,q[1]*k256):g.moveTo(q[0]*k256,q[1]*k256));g.closePath();g.clip();g.drawImage(photoSrc,(256-w*sc)/2,(256-h*sc)/2,w*sc,h*sc);g.restore();
 const u=jpegUnder(c);if(!u){tell('사진을 불러오지 못했어요');return null;}
 if(!shapeBeforeCut)shapeBeforeCut=[current.shape,current.shape===8&&current.outline?current.outline.slice():null];
 frameClose();current.shape=8;current.outline=r.outline;current.photo=[u,128,128,255,2];ownMode=true;paperAct=null;ownStroke=null;ownPtr=null;updateControls();sound.play(.5);haptic();tell('사진 속 물건 모양으로 잘랐어요');return null;}
const fillBtn=button($('photoFill'),'사진으로 만들기',()=>{if(phase!=='draw')return;photoMode='fill';photoIn.value='';try{photoIn.click();}catch{}});fillBtn.textContent=T('사진으로 만들기');fillBtn.className='photo-main';
const inBoxBtn=button($('photoFill'),'네모 안에 넣기',()=>{if(phase!=='draw'||!photoSrc)return;if(current.photo&&current.photo[4]===1){paperAct='frame';showStep();return;}applyFill(false);});inBoxBtn.textContent=T('네모 안에 넣기');
const cutBtn=button($('photoFill'),'사진 모양대로',()=>cutPhoto());cutBtn.textContent=T('사진 모양대로');
const zoomRow=document.createElement('div');zoomRow.className='photo-zoom';$('photoFill').append(zoomRow);
for(const [label,f] of [['작게',1/1.15],['크게',1.15]]){const b=button(zoomRow,label,()=>{if(phase!=='draw'||!current.photo||current.photo[4]!==1)return;paperAct='frame';frameSync();frameF[2]*=f;frameApply();});b.textContent=T(label);}
function photoRow(){const m=current.photo&&(current.photo[4]===1||current.photo[4]===2)?current.photo[4]:0; /* 3·4 = 사진 붙이기 스티커 */inBoxBtn.hidden=cutBtn.hidden=!photoSrc||!m;zoomRow.hidden=m!==1;inBoxBtn.classList.toggle('selected',m===1);cutBtn.classList.toggle('selected',m===2);}
// ---- 왁스에 넣기: 지금 스퀴시(모양·그림·사진)를 왁스 만들기로 넘겨 그 모양 그대로 담갔다 깨요 ----
on($('toWax'),'click',()=>{const saved=!!currentId&&collection.some(r=>r.id===currentId);if(!saved){if(collection.length<slots()){save();markSaved();}else if(slots()<C.LIMIT.items){if(confirm(T('보관함이 가득 찼어요. 광고를 보고 한 칸 늘릴까요?'))){moreSlot().then(ok=>{if(ok)save();markSaved();toWaxGo();});return;}}}toWaxGo();});
function toWaxGo(){try{const c=document.createElement('canvas');c.width=c.height=512;draw(current,c,true);localStorage.setItem('papersquishy-wax',JSON.stringify({img:c.toDataURL('image/png'),hex:C.colors[current.color],t:Date.now()}));}catch{}
 const url='waxdip3d.html?from=paper',P=window.parent!==window?window.parent:null;try{if(P&&P.openBall){try{P.ToyCount?.flush();}catch{}P.openBall(url);return;}}catch{}location.href=url;}
on($('addSlot'),'click',()=>{if(slots()>=C.LIMIT.items){tell('보관함이 이미 가장 커요');return;}moreSlot();});
function updateControls(){const pattern=patternOf(current);if(!pattern&&current.shape===8&&current.outline){ownMode=true;lastOwn=current.outline.slice();setOwnIcon(lastOwn);}selectButtons('shapes',pattern?patterns.indexOf(pattern):patterns.length+(ownMode?8:current.shape));selectButtons('bases',current.color);selectButtons('mats',current.color===9?1:0);showStep();}
function point(e){const r=$('paper').getBoundingClientRect();return [Math.max(0,Math.min(255,Math.round((e.clientX-r.left)/r.width*256))),Math.max(0,Math.min(255,Math.round((e.clientY-r.top)/r.height*256)))];}
function pointCount(){return current.strokes.reduce((n,s)=>n+s[3].length/2,0);}
on($('paper'),'pointerdown',e=>{if(phase!=='draw'||pointer!==null||step!==1)return;const p=point(e);
 const pattern=patternOf(current);if(pattern){
   e.preventDefault();const entry=fillRegion(current,pattern,back,back?256-p[0]:p[0],p[1],ink,$('paper').getContext('2d'));
   if(entry){fillHistory.push(entry);if(fillHistory.length>96)fillHistory.shift();redraw();sound.play(.32);haptic();}return;
 }if(!$('paper').getContext('2d').isPointInPath(outline(current),...p))return;if(current.strokes.length>=C.LIMIT.strokes||pointCount()>=C.LIMIT.points){tell('그림을 충분히 그렸어요! 되돌리기로 공간을 만들 수 있어요');return;}e.preventDefault();sound.init();pointer=e.pointerId;$('paper').setPointerCapture(pointer);stroke=[tool,tool===4?8:ink,tool>=4?18:Number($('width').value),p];current.strokes.push(stroke);redraw();haptic();});
on($('paper'),'pointermove',e=>{if(pointer!==e.pointerId||!stroke||stroke[0]>3)return;const ce=e.getCoalescedEvents?.(),events=ce&&ce.length?ce:[e];for(const ev of events){const p=point(ev),a=stroke[3];if(a.length>=1200||pointCount()>=C.LIMIT.points)break;if(Math.hypot(p[0]-a[a.length-2],p[1]-a[a.length-1])>=1.5)a.push(...p);}redraw();});
function endStroke(){stroke=null;pointer=null;}
on($('paper'),'pointerup',endStroke);on($('paper'),'pointercancel',endStroke);on($('paper'),'lostpointercapture',endStroke);
on($('paperSide'),'click',()=>{back=!back;showStep();haptic();});
on($('undo'),'click',()=>{if(patternOf(current)){const entry=fillHistory.pop();if(entry)entry.s[1]=entry.old;}else current.strokes.pop();redraw();});
function ensureStage(){if(stage)return true;try{stage=new Stage($('stage'));return true;}catch{tell('장난감을 열지 못했어요');return false;}}
function showStage(){ $('editorWrap').hidden=true;$('stage').hidden=false;if(!ensureStage())return false;stage.resize();return true;}
function showFinished(d=current,id=currentId){setTimeout(markSaved,0);stage?.setTrade(false);$('desk').classList.remove('trading');if(!showStage())return;phase='play';current=C.validate(d);currentId=id;stage.clear();stage.add(current);$('desk').classList.toggle('printed',!!patternOf(current));$('desk').classList.remove('wrapping');$('desk').classList.toggle('wrapped',!!wraps(current));$('maker').hidden=true;$('finished').hidden=false;$('tradePanel').hidden=true;$('friendBubble').hidden=true;$('tradeButtons').hidden=true;$('phaseText').textContent=T('종이 스퀴시');$('deskNote').textContent=T('꾹 누르고 천천히 놓아 보세요');$('delete').hidden=!currentId;$('backShelf').hidden=!(fromShelf&&currentId);}
function makeNew(){fromShelf=false;resetSteps();if(current.strokes.length&&!currentId&&!confirm(T('새 그림을 만들까요? 보관하지 않은 그림은 사라져요')))return;{const pattern=patternOf(current);const n=pattern?patternDrawing(pattern,current.color):C.blank(current.shape,current.color);if(current.shape===8&&current.outline)n.outline=current.outline.slice();current=n;}currentId=null;phase='draw';changeTab('make');updateControls();}
function makeView(){$('desk').classList.remove('wrapped');stage?.setTrade(false);$('desk').classList.remove('trading');if(phase==='play'){showFinished();return;}$('editorWrap').hidden=false;$('stage').hidden=true;$('maker').hidden=false;$('finished').hidden=true;$('tradePanel').hidden=true;$('friendBubble').hidden=true;$('tradeButtons').hidden=true;$('phaseText').textContent=T('그림 그리는 종이');$('deskNote').textContent=T('나만의 작은 종이 친구');updateControls();}
function changeTab(next){if(next==='trade'&&tab==='trade'){try{window.PSMeet&&window.PSMeet.home()}catch(e){}return;}if(phase==='inflate')return;pull=null;endStroke();stage?.release();downs.clear();tradeReaction=null;tradeBusy=false;tab=next;document.body.classList.toggle('trade-view',next==='trade');$('tradeSceneLabels').hidden=next!=='trade';document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('selected',b.dataset.tab===next);b.setAttribute('aria-pressed',String(b.dataset.tab===next));});$('collection').hidden=next!=='collection';$('workspace').hidden=next==='collection';if(next!=='trade'){try{window.PSTrade&&window.PSTrade.leave()}catch(e){}try{window.PSMeet&&window.PSMeet.leave()}catch(e){}}if(next==='make')makeView();else if(next==='collection')shelf();else{/* 시안 11/25: 말랑이 거래 놀이 */$('maker').hidden=true;$('finished').hidden=true;/* 11/27 먼저 '누구랑 바꿀까?'(랜덤으로 만나기·동물 친구·코드) */if(window.PSMeet)window.PSMeet.enter();else if(window.PSTrade)window.PSTrade.enter();else window.PSTradeWant=1;}}
// 11/15 사용자 '스퀴시 만들기에서 가지고 노는 탭이 없다': '가지고 놀기'는 마지막에 보관한 스퀴시를 바로 꾹꾹(보관함에서 다른 걸 고를 수도 있어요)
function playTab(){if(phase==='inflate')return;if(phase==='draw'&&(patternOf(current)?fillHistory.length||step>0:current.strokes.length)&&tab==='make'){changeTab('collection');return;} /* 그리던 그림은 지우지 않고, 보관함에서 골라 놀게 해요 */if(!collection.length){tell('먼저 하나 만들어서 보관해 주세요');changeTab('make');return;}const r=collection[collection.length-1];current=C.validate(r.d);currentId=r.id;phase='play';fromShelf=true;changeTab('make');document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('selected',b.dataset.tab==='play');b.setAttribute('aria-pressed',String(b.dataset.tab==='play'));});}
for(const b of document.querySelectorAll('[data-tab]'))on(b,'click',()=>b.dataset.tab==='play'?playTab():b.dataset.tab==='make'&&tab==='make'&&phase==='play'?makeNew() /* 11/26 완성 화면에서 '새로 만들기' 버튼을 뺐으니, 완성된 걸 보는 중에 '만들기' 탭을 누르면 새로 만들어요 */:changeTab(b.dataset.tab));
on($('new'),'click',makeNew);
on($('backShelf'),'click',()=>{if(phase!=='play')return;fromShelf=false;stage?.release();current=C.blank(1,current.color===9?9:0);currentId=null;phase='draw';resetSteps();changeTab('collection');}); /* 보관함으로: 목록으로 돌아가고 만들기는 빈 종이로 */on($('save'),'click',save);
// 12/12 아스트라: 릴과 종이 사이의 테이프가 손을 따라 팽팽해지고, 한 바퀴마다 막 한 겹이 남는다.
function updateRoll(){
 const canvas=$('filmPull'),g=canvas.getContext('2d'),turns=wraps(current);
 g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,256,256);
 const x=pull?pull.x:211,y=pull?pull.y:174;
 const anchorX=136+26*Math.sin(turnFraction*Math.PI*2),anchorY=76+(turns%4)*30;
 const dx=x-anchorX,dy=y-anchorY,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 g.save();g.beginPath();g.moveTo(anchorX+nx*8,anchorY+ny*8);g.lineTo(x+nx*10,y+ny*10);
 g.lineTo(x-nx*10,y-ny*10);g.quadraticCurveTo((x+anchorX)/2-nx*9,(y+anchorY)/2-ny*9+(pull?0:8),anchorX-nx*8,anchorY-ny*8);g.closePath();
 const shine=g.createLinearGradient(anchorX,anchorY,x+.01,y);for(const [t,col] of [[0,'#ffffff22'],[.42,'#e9f7ff55'],[.48,'#ffffffd0'],[.55,'#effaff36'],[1,'#fffafa80']])shine.addColorStop(t,col);
 g.fillStyle=shine;g.fill();g.strokeStyle='#8695b188';g.lineWidth=.8;g.stroke();g.restore();
 g.save();g.translate(x,y);g.rotate(-.5+turnFraction*.13);g.scale(.73,1);
 function ring(oy,outer,inner,color){g.beginPath();g.arc(0,oy,outer,0,2*Math.PI);g.arc(0,oy,inner,0,2*Math.PI,true);g.fillStyle=color;g.fill('evenodd');}
 for(let j=10;j>0;j--)ring(j,19,9,j%3?'#c7c3ab':'#dddccd');
 ring(0,19,9,'#f4efdb');for(let r=11;r<19;r+=1.6){g.beginPath();g.arc(0,0,r,0,6.29);g.strokeStyle='#a69d7d52';g.lineWidth=.45;g.stroke();}
 g.beginPath();g.arc(0,0,9,0,6.29);g.strokeStyle='#94795f';g.lineWidth=2;g.stroke();g.restore();
 $('wrap').textContent=turns?'✓':'↻';$('wrap').setAttribute('aria-label',T(turns?'다음':'테이프 붙이기'));
 $('rollMore').disabled=turns>=maxWraps;$('rollCount').textContent=String(turns);$('rollProgress').value=turnFraction;
 const angle=pull?turnFraction*2*Math.PI:0,cos=Math.cos(angle),reverse=cos<0;
 if(reverse!==rollBack){rollBack=reverse;redraw();}
 const across=Math.sqrt(cos*cos+.16*Math.sin(angle)**2);
 $('paper').style.transform='scale('+(1.035*across*(reverse?-1:1))+',1.035) skewY('+(3*Math.sin(angle))+'deg)';
}
const maxWraps=12;
function addTurn(){
 const turns=wraps(current);
 if(turns>=maxWraps)return;
 setWraps(current,turns+1);redraw();sound.play(.85);haptic();$('rollMore').disabled=turns+1>=maxWraps;
}
function rollPoint(e){
 const r=$('editorWrap').getBoundingClientRect();
 return [(e.clientX-r.left)*256/r.width,(e.clientY-r.top)*256/r.height];
}
on($('editorWrap'),'pointerdown',e=>{
 if(step!==4||phase!=='draw'||pull||wraps(current)>=maxWraps)return;
 const [x,y]=rollPoint(e);pull={id:e.pointerId,x,y};e.preventDefault();
 try{$('editorWrap').setPointerCapture(e.pointerId);}catch{}
 sound.play(.55,'peel');updateRoll();
});
on($('editorWrap'),'pointermove',e=>{
 if(pull?.id!==e.pointerId)return;
 const [x,y]=rollPoint(e),dist=Math.hypot(x-pull.x,y-pull.y);
 if(dist<1)return;
 pull.x=x;pull.y=y;turnFraction+=Math.min(dist,100)/245;
 if(turnFraction>=1){turnFraction-=1;addTurn();}else if(dist>2)sound.play(.42,'stretch');
 if(wraps(current)>=maxWraps){pull=null;turnFraction=0;}updateRoll();
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])on($('editorWrap'),event,e=>{
 if(pull?.id!==e.pointerId)return;pull=null;sound.play(.46,'peel');updateRoll();
});
on($('rollMore'),'click',()=>{if(phase==='draw'&&step===4){turnFraction=0;addTurn();updateRoll();}});
function inflate(){
 $('tape').replaceChildren();pull=null;
 if(!showStage()){$('editorWrap').hidden=false;$('stage').hidden=true;$('maker').inert=false;phase='draw';return;}
 stage.clear();stage.add(current,{flat:true}).target=1;phase='inflate';phaseTime=0;
 $('maker').inert=true;$('phaseText').textContent=T('폭신하게 부풀어요…');
}
on($('wrap'),'click',()=>{if(phase!=='draw'||step!==4)return;
 if(!wraps(current)){addTurn();updateRoll();}else inflate();
});
function shelf(){const root=$('shelf');root.replaceChildren();$('count').textContent=collection.length+' / '+Math.max(slots(),collection.length);$('empty').hidden=collection.length>0;for(const r of collection){const b=button(root,'저장된 스퀴시',()=>{current=C.validate(r.d);currentId=r.id;phase='play';fromShelf=true;changeTab('make');}); /* 보관함에서 누르면 바로 꾹 누르는 화면(사용자 11/11) */b.append(preview(r.d));const s=document.createElement('small');s.textContent=r.d.sparkle?'✦ '+T('희귀 반짝이'):patternOf(r.d)?.icon||T(shapeNames[r.d.shape]);b.append(s);}}
on($('delete'),'click',()=>{if(!currentId||!confirm(T('이 스퀴시를 삭제할까요?')))return;try{persist(collection.filter(r=>r.id!==currentId));fromShelf=false;currentId=null;current=C.blank();phase='draw';resetSteps();changeTab('collection');}catch{tell('보관함이 가득 찼거나 저장할 수 없어요');}});
function check(){const d=C.blank(0,5);d.strokes=[[0,8,22,[74,130,112,170,184,88]]];return d;} /* 초록 V = 좋아 (사용자 참고 사진처럼 X · + · V) */
function sign(yes){const d=C.blank(0,yes?11:10);d.strokes=yes?[[0,8,21,[128,78,128,177]],[0,8,21,[78,128,178,128]]]:[[0,8,21,[85,85,173,173]],[0,8,21,[85,173,173,85]]];return d;}
function showMyCode(){const sel=selectedSquishy();if(!sel){tell('보관함에 먼저 스퀴시를 보관해 주세요');return;}const keep=current;current=sel.d;try{buildCard();$('shareDialog').showModal();}catch{tell('잘못되었거나 너무 큰 코드예요');}finally{current=keep;}}
function selectedSquishy(){return collection.find(r=>r.id===selectedOffer);}
function showOffer(){
 const old=stage.items.find(o=>o.role==='offer');if(old)stage.remove(old);
 const selected=selectedSquishy();if(selected)stage.add(selected.d,{role:'offer'});
 stage.layoutTrade();$('myItemLabel').hidden=!selected;
}
function trade(){
 $('desk').classList.add('trading');if(!showStage())return;
 tradeReaction=null;tradeDone=false;tradeBusy=false;stage.setTrade(true);
 $('offers').inert=false;$('maker').hidden=true;$('finished').hidden=true;if(tradeWasDone){friendDrawing=null;tradeWasDone=false;}$('tradePanel').hidden=false;$('friendBubble').hidden=false;$('tradeButtons').hidden=!friendDrawing;
 $('phaseText').textContent=T('교환하기');$('deskNote').textContent='';$('friendName').textContent=T('친구');
 $('friendWords').textContent=T(friendDrawing?'이거랑 이거 바꿀래?':'친구 코드를 넣으면 친구 스퀴시가 여기 나와요');$('friendWords').classList.toggle('empty',!friendDrawing);$('friendBubble').classList.remove('answer','declined','complete');$('rare').hidden=!(friendDrawing&&friendDrawing.sparkle);
 stage.clear();if(friendDrawing){stage.add(friendDrawing,{role:'friend'});
 stage.add(sign(false),{role:'friend-no'});stage.add(check(),{role:'friend-yes'});stage.add(sign(true),{role:'friend-extra'});
 stage.add(sign(false),{role:'no'});stage.add(sign(true),{role:'more'});stage.add(check(),{role:'yes'});}
 if(!selectedSquishy())selectedOffer=collection[0]?.id||null;showOffer();
 const root=$('offers');root.replaceChildren();
 for(const r of collection){const b=button(root,T('저장된 스퀴시')+' · '+T(shapeNames[r.d.shape]),()=>{
  if(tradeDone||tradeBusy)return;selectedOffer=r.id;showOffer();
  for(const q of root.children){q.classList.toggle('selected',q===b);q.setAttribute('aria-pressed',String(q===b));}
 });b.append(preview(r.d,128));b.classList.toggle('selected',r.id===selectedOffer);b.setAttribute('aria-pressed',String(r.id===selectedOffer));}
 $('yes').disabled=!selectedOffer||!friendDrawing;$('no').disabled=!friendDrawing;$('nextFriend').disabled=false;
 $('tradeHint').textContent=T(collection.length?'내가 줄 스퀴시를 골라 주세요':'교환하려면 내 스퀴시를 먼저 만들어야 해요');{const none=!collection.length;$('makeFirst').hidden=!none;$('nextFriend').hidden=none;document.querySelector('#tradePanel .receive').hidden=none;if(none)$('friendWords').textContent=T('내 스퀴시를 먼저 만들어 주세요');} /* 내 스퀴시가 없으면 만들기부터(사용자 11/11) */
 $('stage').setAttribute('aria-describedby','tradeDescription');
}
function pressBlock(role,held=false){
 const o=stage?.items.find(o=>o.role===role);if(!o)return;
 if(!held){o.bounce=.12;o.bounceVelocity=.5;}
 o.dents=o.dents.filter(d=>d.id!==-10);o.dents.push({id:-10,x:0,y:0,depth:held ? .18 : .65,held});
}
function choose(yes){
 if(tab!=='trade'||tradeDone||tradeBusy||!friendDrawing)return;
 if(yes&&!selectedOffer){tell('보관함에 먼저 스퀴시를 보관해 주세요');return;}
 tradeBusy=true;const accepted=yes;/* 진짜 친구 코드라서 내가 좋다고 하면 바꿔요 */
 pressBlock(yes?'yes':'no');sound.play(.9);haptic();
 // Commit once before visual feedback; an interrupted animation cannot duplicate a trade.
 if(accepted){try{
  const i=collection.findIndex(r=>r.id===selectedOffer);if(i<0)throw Error();
  const next=collection.slice();next[i]={id:uid(),d:C.validate(friendDrawing)};if(bonus&&next.length<C.LIMIT.items)next.push({id:uid(),d:C.preset((Math.random()*8)|0,Math.random()<.12)});persist(next);
  if(currentId===selectedOffer){current=C.validate(friendDrawing);currentId=next[i].id;phase='play';}
 }catch{tradeBusy=false;tell('보관함이 가득 찼거나 저장할 수 없어요');return;}}
 tradeDone=true;tradeReaction={elapsed:0,accepted,responded:false};
 $('yes').disabled=$('no').disabled=true;$('offers').inert=true;$('nextFriend').disabled=true;
}
function animateTrade(dt){
 if(!tradeReaction)return;const r=tradeReaction;r.elapsed+=dt;
 if(!r.responded&&r.elapsed>=.22){
  r.responded=true;pressBlock(r.accepted?'friend-yes':'friend-no');sound.play(.8);haptic();
  $('friendWords').textContent=T(r.accepted?'나도 좋아!':'싫어~');$('friendBubble').classList.add('answer');$('friendBubble').classList.toggle('declined',!r.accepted);
 }
 if(r.accepted&&r.elapsed>=.65)stage.swapProgress(reducedMotion?1:Math.min(1,(r.elapsed-.65)/.85));
 if(r.elapsed>=(reducedMotion ? .7 : 1.65)){
  if(r.accepted){$('friendWords').textContent=T(bonus?'하나 더 받았어요!':'조아조아');$('friendBubble').classList.add('complete');tell('교환했어요!');}
  if(r.accepted)tradeWasDone=true;else tradeDone=false,$('yes').disabled=!selectedOffer,$('no').disabled=false,$('offers').inert=false;tradeBusy=false;tradeReaction=null;$('nextFriend').disabled=false;
 }
}
on($('yes'),'click',()=>choose(true));on($('no'),'click',()=>choose(false));
let bonus=false,bonusAsked=false,tradeWasDone=false; /* + 블록: '하나 더 줘!' — 친구가 좋다고 하면 교환할 때 스퀴시를 하나 더 받아요 */
function askMore(){if(tab!=='trade'||tradeBusy||tradeDone||!friendDrawing)return;pressBlock('more');sound.play(.8);haptic();{tell('하나 더는 친구한테 직접 부탁해 보세요');return;}if(bonusAsked){tell(bonus?'벌써 하나 더 주기로 했어요!':'이게 다래요~');return;}bonusAsked=true;bonus=Math.random()<.6;setTimeout(()=>{if(tab!=='trade')return;pressBlock(bonus?'friend-extra':'friend-no');sound.play(.7);$('friendWords').textContent=T(bonus?'좋아, 하나 더 줄게!':'이게 다야~');$('friendBubble').classList.add('answer');$('friendBubble').classList.toggle('declined',!bonus);},260);}
on($('more'),'click',askMore);
for(const role of ['yes','no','more']){
 const b=$(role);on(b,'pointerdown',e=>{if(b.disabled||tradeDone||tradeBusy)return;b.setPointerCapture(e.pointerId);pressBlock(role,true);sound.play(.8);haptic();});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])on(b,event,()=>stage?.release(-10));
}
on($('nextFriend'),'click',()=>{if(!tradeBusy)showMyCode();});on($('makeFirst'),'click',()=>changeTab('make'));
// 360도 돌려 보기: '돌리기'를 켜거나 스퀴시 바깥을 끌면 스퀴시가 손가락을 따라 돌아요
let spinMode=false,spin=null;const mainItem=()=>stage?.items.find(o=>o.role==='main');
on($('spin'),'click',()=>{spinMode=!spinMode;$('spin').classList.toggle('selected',spinMode);if(!spinMode){const m=mainItem();if(m){m.group.rotation.set(.08,-.12,-.06);stage.dirty=true;}}});
on($('stage'),'pointermove',e=>{if(!spin||spin.id!==e.pointerId||!stage)return;const m=mainItem();if(!m)return;m.group.rotation.y+=(e.clientX-spin.x)*.012;m.group.rotation.x=Math.max(-1.3,Math.min(1.3,m.group.rotation.x+(e.clientY-spin.y)*.012));spin.x=e.clientX;spin.y=e.clientY;stage.dirty=true;});
for(const ev of ['pointerup','pointercancel'])on($('stage'),ev,e=>{if(spin&&spin.id===e.pointerId)spin=null;});
on($('stage'),'pointerdown',e=>{if(phase==='inflate'||!stage||downs.size>=4)return;const hit=stage.hit(e);if(tab==='make'&&phase==='play'&&(spinMode||!hit)){e.preventDefault();try{$('stage').setPointerCapture(e.pointerId);}catch{}spin={id:e.pointerId,x:e.clientX,y:e.clientY};return;}if(!hit)return;e.preventDefault();$('stage').setPointerCapture(e.pointerId);downs.set(e.pointerId,{role:hit.item.role,start:performance.now()});stage.dent(hit,e.pointerId);sound.play(.8);haptic();});
on($('stage'),'pointermove',e=>{if(!downs.has(e.pointerId)||!stage)return;const hit=stage.hit(e);if(hit){stage.dent(hit,e.pointerId);sound.play(.35);}});
function release(e,cancel=false){const d=downs.get(e.pointerId);stage?.release(e.pointerId);downs.delete(e.pointerId);if(!d)return;sound.play(.43,tab==='make'&&wraps(current)?'peel':undefined);if(!cancel&&tab==='trade'){const h=stage.hit(e);if(h&&h.item.role===d.role&&(d.role==='yes'||d.role==='no'))choose(d.role==='yes');else if(h&&h.item.role===d.role&&d.role==='more')askMore();}}
on($('stage'),'pointerup',e=>release(e));on($('stage'),'pointercancel',e=>release(e,true));on($('stage'),'lostpointercapture',e=>release(e,true));
on($('stage'),'keydown',e=>{if((e.key===' '||e.key==='Enter')&&stage?.items[0]){e.preventDefault();stage.items[0].dents.push({id:-2,x:0,y:0,depth:.55,held:false});sound.play();haptic();}});
function buildCard(){const {code,drawing}=C.encode(current);$('outCode').value=code;const qr=qrcode(0,'M');qr.addData(code,'Byte');qr.make();const n=qr.getModuleCount(),scale=Math.floor(720/(n+8)),side=(n+8)*scale,lines=code.match(/.{1,96}/g);const cv=$('card');cv.width=1000;cv.height=1160+lines.length*17;const x=cv.getContext('2d');x.fillStyle='#fff9f0';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#eac8d7';x.fillRect(0,0,1000,18);x.fillStyle='#865a71';x.font='bold 28px Galmuri11, sans-serif';x.textAlign='center';x.fillText(T('종이 스퀴시'),500,68);x.font='14px Galmuri11, sans-serif';x.fillText('SLIME LAB  ✦  '+T('공유 카드'),500,102);x.save();x.shadowColor='#9b758a44';x.shadowBlur=15;x.shadowOffsetY=8;x.drawImage(preview(drawing,512),350,115,300,260);x.restore();const left=Math.floor((1000-side)/2),top=340;x.fillStyle='#ffffff';x.fillRect(left,top,side,side);x.fillStyle='#251d2a';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(qr.isDark(r,c))x.fillRect(left+(c+4)*scale,top+(r+4)*scale,scale,scale);x.font='12px monospace';x.textAlign='left';lines.forEach((s,i)=>x.fillText(s,60,1130+i*17));return code;}
on($('shareCard'),'click',()=>{try{buildCard();$('shareDialog').showModal();}catch{tell('잘못되었거나 너무 큰 코드예요');}});
for(const b of document.querySelectorAll('.close'))on(b,'click',()=>b.closest('dialog').close());
on($('importDialog'),'close',()=>{importJob++;clearTimeout(qrTimer);worker?.terminate();worker=null;qrReject?.(Error('closed'));qrReject=null;});
for(const b of document.querySelectorAll('.receive'))on(b,'click',()=>{$('importStatus').textContent='';$('importDialog').showModal();});
function downloadCard(){const a=document.createElement('a');a.href=$('card').toDataURL('image/png');a.download='slime-lab-paper-squishy.png';a.click();}
on($('download'),'click',downloadCard);
on($('copy'),'click',async()=>{try{await navigator.clipboard.writeText($('outCode').value);tell('복사했어요!');}catch{$('outCode').focus();$('outCode').select();if(document.execCommand('copy'))tell('복사했어요!');}});
on($('nativeShare'),'click',async()=>{if(shareBusy)return;shareBusy=true;const p=plugins();try{const data=$('card').toDataURL('image/png');if(p.Share&&p.Filesystem){const name='paper-'+Date.now()+'.png';const f=await p.Filesystem.writeFile({path:name,data:data.split(',')[1],directory:'CACHE'});try{await p.Share.share({title:T('종이 스퀴시'),files:[f.uri]});}finally{await p.Filesystem.deleteFile({path:name,directory:'CACHE'}).catch(()=>{});}return;}const blob=await new Promise(resolve=>$('card').toBlob(resolve,'image/png'));const file=new File([blob],'paper-squishy.png',{type:'image/png'});if(navigator.canShare?.({files:[file]})){await navigator.share({title:T('종이 스퀴시'),files:[file]});return;}if(p.Share){await p.Share.share({title:T('종이 스퀴시'),text:$('outCode').value});return;}downloadCard();}catch(e){if(e?.name!=='AbortError'&&!/cancel/i.test(e?.message||''))tell('공유하지 못했어요. 카드를 저장하거나 코드를 복사해 주세요');}finally{shareBusy=false;}});
function receive(code){let d;try{d=C.decode(code);}catch{$('importStatus').textContent=T('잘못되었거나 너무 큰 코드예요');return false;}if(tab==='trade'){$('importDialog').close();window.PSTrade.realFriend(d);return true;}try{const r={id:uid(),d};persist([...collection,r]);current=d;currentId=r.id;phase='play';$('importDialog').close();changeTab('make');tell('보관했어요!');return true;}catch{$('importStatus').textContent=T('보관함이 가득 찼거나 저장할 수 없어요');return false;}}
on($('importCode'),'click',()=>receive($('inCode').value));on($('photo'),'click',()=>$('photoFile').click());
function imageDimensions(a){const v=new DataView(a);if(v.byteLength>24&&v.getUint32(0)===0x89504e47&&v.getUint32(4)===0x0d0a1a0a)return [v.getUint32(16),v.getUint32(20)];if(v.byteLength>4&&v.getUint16(0)===0xffd8){let i=2;while(i+9<v.byteLength){if(v.getUint8(i)!==255)throw Error();const marker=v.getUint8(i+1);if(marker===0xda||marker===0xd9)break;const len=v.getUint16(i+2);if(len<2)throw Error();if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker))return [v.getUint16(i+7),v.getUint16(i+5)];i+=len+2;}}throw Error();}
on($('photoFile'),'change',async()=>{const file=$('photoFile').files[0];$('photoFile').value='';if(!file||worker)return;const photoJob=++importJob;let bitmap,url;const photoButton=$('photo');photoButton.disabled=true;try{if(file.size>12*1024*1024)throw Error();const [w,h]=imageDimensions(await file.arrayBuffer());if(w<21||h<21||w*h>16000000||w>10000||h>10000)throw Error();$('importStatus').textContent=T('그림 준비 중…');if(window.createImageBitmap)bitmap=await createImageBitmap(file);else{url=URL.createObjectURL(file);bitmap=new Image();bitmap.src=url;await bitmap.decode();}if(disposed)return;const bw=bitmap.width,bh=bitmap.height,ratio=Math.min(1,1600/Math.max(bw,bh)),cv=document.createElement('canvas');cv.width=Math.round(bw*ratio);cv.height=Math.round(bh*ratio);const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(bitmap,0,0,cv.width,cv.height);const pixels=ctx.getImageData(0,0,cv.width,cv.height);const code=await new Promise((resolve,reject)=>{qrReject=reject;worker=new Worker('img/papersquishy/qr-worker.js');const timer=qrTimer=setTimeout(()=>{worker?.terminate();worker=null;qrReject=null;reject(Error());},8000);worker.onmessage=e=>{clearTimeout(timer);worker?.terminate();worker=null;qrReject=null;e.data?resolve(e.data):reject(Error());};worker.onerror=()=>{clearTimeout(timer);worker?.terminate();worker=null;qrReject=null;reject(Error());};worker.postMessage({pixels:pixels.data,width:cv.width,height:cv.height},[pixels.data.buffer]);});if(!disposed&&photoJob===importJob)receive(code);}catch{if(!disposed&&photoJob===importJob)$('importStatus').textContent=T('사진에서 QR을 찾지 못했어요');}finally{bitmap?.close?.();if(url)URL.revokeObjectURL(url);photoButton.disabled=false;}});
function suspend(){pull=null;if(step===4&&phase==='draw')updateRoll();stage?.release();downs.clear();endStroke();sound.stop();cancelAnimationFrame(raf);raf=0;lastTime=0;}
function wake(){if(active()&&!raf)raf=requestAnimationFrame(frame);else if(!active())suspend();}
function frame(time){raf=0;if(!active())return;const dt=Math.min(.04,lastTime?(time-lastTime)/1000:1/60);lastTime=time;
 if(phase==='inflate'){phaseTime+=dt;if(phaseTime>1.65){$('maker').inert=false;showFinished();haptic();}}
 if(tab==='trade')animateTrade(dt);
 if(stage&&!$('stage').hidden&&!$('workspace').hidden)stage.frame(dt,time);raf=requestAnimationFrame(frame);
}
on(document,'visibilitychange',wake);on(document,'slimeappstate',wake);try{if(parent!==window){on(parent.document,'visibilitychange',wake);on(parent.document,'slimeappstate',wake);}}catch{}
on(window,'resize',()=>stage?.resize());
on($('stage'),'webglcontextlost',e=>{e.preventDefault();tell('장난감을 열지 못했어요');});on($('stage'),'webglcontextrestored',()=>{if(stage)stage.dirty=true;wake();});
on(window,'pagehide',e=>{if(e.persisted)suspend();else dispose();});on(window,'pageshow',wake);
function dispose(){if(disposed)return;disposed=true;suspend();clearTimeout(toastTimer);clearTimeout(qrTimer);worker?.terminate();worker=null;qrReject?.(Error('disposed'));qrReject=null;unSound();acEvents.abort();sound.dispose();stage?.dispose();window.slimeAudioDispose?.();}
window.slimeDispose=dispose;
on($('home'),'click',()=>{dispose();try{if(parent!==window&&parent.closeBall){parent.closeBall('home');return;}}catch{}location.href='index.html';});
window.PS={changeTab,C,T,preview,Stage,sound,haptic,tell,persist,uid,reducedMotion,get collection(){return collection},showCode(id){selectedOffer=id;showMyCode();},dropCurrent(ids){if(currentId&&ids.includes(currentId)){current=C.blank(1,0);currentId=null;phase='draw';fromShelf=false;try{resetSteps()}catch(e){}}}};
if(thumb){document.body.classList.add('thumb');showStage();phase='play';stage?.clear();stage?.add(C.preset(0,true),{y:.45,scale:1.12});stage?.add(sign(false),{x:-1.25,y:-1.5,scale:.48,role:'no'});stage?.add(sign(true),{x:1.25,y:-1.5,scale:.48,role:'yes'});}else {const entry=new URLSearchParams(location.search);if(!entry.has('from')&&entry.get('mat')!=='tissue')current=patternDrawing(patterns[0]);updateControls();sound.init();if(new URLSearchParams(location.search).get('tab')==='collection')setTimeout(()=>{try{changeTab('collection')}catch(e){}},0); /* 11/26 홈 '내 보관함'에서 바로 */
if(new URLSearchParams(location.search).get('tab')==='trade')setTimeout(()=>{try{changeTab('trade')}catch(e){}},0);}
wake();
/* 그림판에서 넘어온 그림: 사진으로 만들기와 같은 길(사진 모양대로 오려서 종이 한 장으로)로 열어요 */
if(new URLSearchParams(location.search).get('from')==='paint')try{const d=JSON.parse(localStorage.getItem('slime-paint-handoff')||'null');if(d&&typeof d.flat==='string'&&d.flat.startsWith('data:image/png')){const im=new Image();im.onload=()=>{if(disposed||phase!=='draw')return;try{photoMode='fill';frameAfter=true;fillPhoto(im,im.naturalWidth||im.width,im.naturalHeight||im.height);{paintFlow={quick:/[?&]mat=(paper|tissue)/.test(location.search)};let tried=null;const t0=performance.now(),tick=()=>{if(disposed||phase!=='draw'||!paintFlow)return;if(!FR){paintDone();return;}if(FR.poly&&FR.poly!==tried){tried=FR.poly;frameMake(FR.poly);paintDone();if(!paintFlow)return;}if(FR&&FR.mode==='busy'&&performance.now()-t0<11000)setTimeout(tick,120);};tick();}}catch(e){tell('사진을 불러오지 못했어요');}};im.onerror=()=>tell('사진을 불러오지 못했어요');im.src=d.flat;try{localStorage.removeItem('slime-paint-handoff')}catch(e){}}}catch(e){}
// 테스트는 같은 공개 화면을 통해 동작해요.
if(new URLSearchParams(location.search).has('test'))window.PaperTest={get state(){return {phase,tab,current:C.validate(current),currentId,collection:collection.map(r=>({id:r.id,d:C.validate(r.d)})),tradeDone,stage:stage?.items.map(o=>({role:o.role,inflate:o.inflate,dents:o.dents.length}))};},receive,buildCard,imageDimensions,dispose};
