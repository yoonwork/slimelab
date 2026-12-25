import { Kitchen, quality } from './engine.js';
import {toolFor,destination} from './input.js';
import {snapshot,restore,SAVE_KEY} from './save.js';
const $=id=>document.getElementById(id), game=new Kitchen(), stage=$('stage'), canvas=$('game'), ctx=canvas.getContext('2d');
const aeroKitchen = document.documentElement.classList.contains('skinaero');
const readout = aeroKitchen ? '#123e60' : '#a72652';
const g=ctx;let renderScale=1,raf=0,saveClock=0,disposed=false,dirty=true;
// v3: 앱 번역(i18n.js)을 거쳐요. 번역표에 없는 문구는 한국어 그대로
const T=s=>window.I18N&&I18N.t?I18N.t(s):s;
// v3: 원본 팬케이크 최고 기록 키를 그대로 읽고 써요(예전 실험 키 'pancake-lab-best-v1'은 읽기만, 지우지 않아요)
const BEST_KEY='cook-pancake-best',OLD_BEST='pancake-lab-best-v1';
// v3: 삑 소리 대신 원본 팬케이크 효과음(같은 파일·같은 크기 .45)
const SND={pour:['sfx/pancake/pour_1.m4a','sfx/pancake/pour_2.m4a','sfx/pancake/pour_3.m4a'],sizzle:['sfx/pancake/sizzle_1.m4a','sfx/pancake/sizzle_2.m4a','sfx/pancake/sizzle_3.m4a'],plop:['sfx/real/plop_01.m4a','sfx/real/plop_02.m4a'],place:['sfx/pancake/plate_1.m4a','sfx/pancake/plate_2.m4a','sfx/pancake/plate_3.m4a','sfx/pancake/plate_4.m4a'],syrup:['sfx/foods/honey_01.wav','sfx/foods/honey_04.wav','sfx/foods/honey_05.wav'],paper:['sfx/real/paper_01.m4a','sfx/real/paper_02.m4a']},bufs={};let ac=null,pourT=0,syrT=0,sizT=0,lastOrder;
function sfxInit(){if(ac)return;try{ac=new (window.AudioContext||window.webkitAudioContext)();for(const k in SND){bufs[k]=[];for(const f of SND[k])fetch(f).then(r=>r.arrayBuffer()).then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no))).then(x=>bufs[k].push(x)).catch(()=>{});}}catch{ac=null;}}
function play(k,v=.5,fade=false){try{if(window.slimeAudioActive&&!window.slimeAudioActive())return;if(!sound||!ac||!bufs[k]||!bufs[k].length)return;if(ac.state==='suspended')ac.resume();const src=ac.createBufferSource(),gn=ac.createGain();src.buffer=bufs[k][Math.floor(Math.random()*bufs[k].length)];src.playbackRate.value=.94+Math.random()*.12;const vol=v*.45,t=ac.currentTime,d=src.buffer.duration;if(fade){gn.gain.setValueAtTime(0,t);gn.gain.linearRampToValueAtTime(vol,t+.06);gn.gain.setValueAtTime(vol,t+Math.max(.07,d-.25));gn.gain.linearRampToValueAtTime(0,t+d);}else gn.gain.value=vol;src.connect(gn).connect(ac.destination);src.start();}catch{}}
const cakes={};
function save(){try{localStorage.setItem(SAVE_KEY,snapshot(game));}catch{announce('저장 공간을 사용할 수 없어요. 이 창을 닫으면 진행이 사라질 수 있어요.');}}
const W=836,H=470, images={};let input=null,selected=null,clock=0,last=0,ended=false,sound=true,firstCue=true,cueUntil=0,flight=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const atlas={raw:0,light:1,gold:2,burnt:3,straw:4,blue:5,banana:6,peach:7,butter:8,cream:9,syrup:10,batter:11,syrupJug:12,bag:13,stack:14,star:15};
const labels={batter:'반죽',syrup:'시럽',butter:'버터',straw:'딸기',blue:'블루베리',banana:'바나나',peach:'복숭아',cream:'크림',pan:'팬',plate:'접시',serve:'손님께 내기',trash:'버리기',pause:'일시정지와 도움말'};
// v4: 승인 배치(approved-layout.png 1672×941의 절반 = 836×470)에 맞춘 칸. 왼쪽 4칸 반죽·시럽·버터·생크림, 오른쪽 4칸 과일
const zones={batter:[67,129,113,64],syrup:[67,198,113,63],butter:[67,266,113,55],cream:[67,326,113,57],straw:[657,129,115,64],blue:[657,198,115,63],banana:[657,266,115,55],peach:[657,326,115,57],pan:[293,238,246,150],plate:[280,86,272,130],serve:[567,411,236,50],trash:[72,414,44,44]};
const PAN={x:416,y:299,w:155},PLATE={x:416,y:150},STACKW=192; // 11/19 사용자 '접시 중앙에 딱': y 150 = 접시 안쪽 면 한가운데
const stackBottom=n=>PLATE.y+(Math.max(1,n)-1)*7; // 쌓인 장수가 늘어도 쌓인 덩어리의 가운데가 접시 가운데에
for(const [k,r] of Object.entries(zones)){const b=document.createElement('button');b.className='hit';b.dataset.action=k;b.setAttribute('aria-label',T(labels[k]));b.title=T(labels[k]);b.style.cssText=`left:${r[0]/W*100}%;top:${r[1]/H*100}%;width:${r[2]/W*100}%;height:${r[3]/H*100}%`;b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();keyboard(k);}});$('hitareas').append(b);}
function announce(s){$('live').textContent=T(s);}
function tone(){} // v3: 삑 소리 없앰(효과음은 play)
function setSelected(k){selected=k;document.querySelectorAll('.hit').forEach(b=>{b.classList.toggle('selected',b.dataset.action===k);if(atlas[b.dataset.action]!==undefined)b.setAttribute('aria-pressed',String(b.dataset.action===k));});}
function point(e){const r=stage.getBoundingClientRect();return innerHeight>innerWidth?{x:(e.clientY-r.top)/r.height*W,y:(r.right-e.clientX)/r.width*H}:{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H};}
function hit(p){const scale=parseFloat(stage.style.width)/W,min=44/scale;return destination(p.x,p.y,zones,scale);}
function pourAt(p){const z=hit(p);if(input?.tool==='batter'&&z==='pan'){const was=game.pan.phase;if(game.beginPour()&&was==='empty')play('sizzle',.35);}else if(input?.tool==='syrup'&&z==='plate')game.beginSyrup();else if(game.pouring)game.endPour();}
function capture(){return {stack:game.stack.length,phase:game.pan.phase,tops:{...game.tops}};}
function after(before){if(game.pan.phase==='flip'&&before.phase!=='flip'){play('plop',.5);announce('뒤집었어요. 뒷면도 구워 주세요.');}
  if(game.stack.length>before.stack){flight={t:0,p:game.stack.at(-1)};play('place',.5);announce(`${game.stack.length}장을 접시에 담았어요.`);}
}
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0||input||game.paused||game.over)return;const p=point(e),z=hit(p);if(!z)return;e.preventDefault();stage.setPointerCapture(e.pointerId);sfxInit();
  input={id:e.pointerId,start:p,p,z,tool:toolFor(z,selected,game.pan.phase,Object.keys(atlas)),moved:false,pouring:false};
  if(z==='pause'){input=null;openMenu();return;}
  pourAt(p);input.pouring=!!game.pouring;
});
stage.addEventListener('pointermove',e=>{if(!input||e.pointerId!==input.id)return;input.p=point(e);input.moved ||= Math.hypot(input.p.x-input.start.x,input.p.y-input.start.y)>9;pourAt(input.p);input.pouring ||= !!game.pouring;});
function release(e,cancel=false){
  if(!input||e.pointerId!==input.id)return;const a=input,p=point(e),dest=hit(p),before=capture();game.endPour();input=null;
  if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);if(cancel){setSelected(null);save();return;}
  if(dest==='trash'&&['pan','plate'].includes(a.z)){game.discard(a.z);flight=null;setSelected(null);play('plop',.5);}
  else if(a.tool){
    if(a.pouring)setSelected(null);
    else if(dest==='plate'&&game.topping(a.tool)){play('plop',.45);setSelected(null);announce(`${labels[a.tool]}를 올렸어요.`);}
    else if(!a.moved&&atlas[a.z]!==undefined)setSelected(selected===a.z?null:a.z);
  }else if(dest==='trash'&&['pan','plate'].includes(a.z)){game.discard(a.z);play('plop',.5);}
  else if(a.z==='pan'){setSelected(null);
    if(game.pan.phase==='side1'&&(!a.moved||p.y<a.start.y-15))game.flip();
    else if(game.pan.phase==='side2'&&(!a.moved||dest==='plate'))game.plate();
  }else if(a.z==='serve'&&dest==='serve')serve();
  else if(a.z==='trash'&&!a.moved){game.discard(game.pan.phase==='empty'?'plate':'pan');play('plop',.5);}
  after(before);save();
}
// v4: iOS에서 손가락을 가만히 꾹 누르고 있으면 길게 누르기 동작이 터치를 취소해서(pointercancel) 붓기가 중간에 끊겼어요 → 판 위 터치의 기본 동작을 막아요(포인터 이벤트는 그대로)
['touchstart','touchmove'].forEach(t=>stage.addEventListener(t,e=>{if(e.target.closest&&e.target.closest('.bar'))return;/* 11/29 홈·소리 버튼은 막지 않아요(막으면 손가락으로 눌러도 안 눌려요) */if(e.cancelable)e.preventDefault();},{passive:false}));
stage.addEventListener('pointerup',e=>release(e));stage.addEventListener('pointercancel',e=>release(e,true));
stage.addEventListener('lostpointercapture',()=>{if(input){game.endPour();input=null;setSelected(null);}});
function keyboard(k){if(k==='pause'){openMenu();return;}if(game.paused||game.over)return;const before=capture();if(atlas[k]!==undefined)setSelected(k);else if(k==='pan'){if(selected==='batter'&&game.beginPour()){game.pan.r=.78;game.endPour();setSelected(null);}else if(game.pan.phase==='side1')game.flip();else if(game.pan.phase==='side2')game.plate();}else if(k==='plate'&&selected){if(selected==='syrup'&&game.stack.length)game.tops.syrup=.7;else game.topping(selected);setSelected(null);}else if(k==='serve')serve();else if(k==='trash')game.discard(game.pan.phase==='empty'?'plate':'pan');after(before);}
function serve(){const r=game.serve();if(r){play('paper',.4);announce(`${r.stars}점 별, ${r.earned} 코인. 다음 주문을 준비해요.`);try{const kept=Number(localStorage.getItem(BEST_KEY))||0;if(game.best>kept)localStorage.setItem(BEST_KEY,String(game.best));}catch{}}else announce('주문에 맞게 팬케이크를 먼저 쌓아 주세요.');}
function adHost() { try { return parent !== window ? parent : null; } catch (e) { return null; } }
function adOK() { const P = adHost(); try { return !!P && ((P.SlimePremium && P.SlimePremium.active) || (P.slimeGiftAd && P.slimeAdsAvailable && P.slimeAdsAvailable())); } catch (e) { return false; } }
async function adGet() { const P = adHost(); if (!P) return 'none'; try { if (P.SlimePremium && P.SlimePremium.active) return 'open'; return P.slimeGiftAd ? await P.slimeGiftAd() : 'none'; } catch (e) { return 'none'; } }
let adBusy = false;

let resultVersion = 0;
const extraTime = $('extraTime');
function canContinueCooking() { return !disposed && game.over && !game.extraTimeUsed && menuOpen(); }
function showExtraTime() {
  extraTime.hidden = !canContinueCooking() || !adOK();
  extraTime.disabled = adBusy;
  if (!extraTime.hidden) {
    const premium = adHost().SlimePremium?.active;
    extraTime.textContent = (premium ? T('이어하기') : T('📺 광고 보고 이어하기')) + ' +30' + T('초');
  }
}
window.addEventListener('focus', showExtraTime);
async function continueCooking() {
  showExtraTime();
  if (adBusy || extraTime.hidden) return;
  const version = resultVersion;
  adBusy = true;
  extraTime.disabled = true;
  const result = await adGet();
  adBusy = false;
  if (result === 'open' && version === resultVersion && canContinueCooking()) {
    game.extraTimeUsed = true;
    game.time = 30;
    game.over = false;
    game.paused = false;
    ended = false;
    last = 0;
    closeMenu();
    save();
  }
  showExtraTime();
}
extraTime.onclick = continueCooking;
const menuOpen=()=>$('menu').classList.contains('on');function closeMenu(){resultVersion++;const ae=document.activeElement;if(ae&&ae!==document.body&&($('menu').contains(ae)||ae.classList?.contains('hit')))ae.blur();$('menu').classList.remove('on');dirty=true;} /* v4: 닫힐 때 눌렀던 버튼의 포커스를 풀어 테두리 잔상이 안 남게 */
function openMenu(resumeOnly=false,home=false){$('menu').classList.toggle('home-only',home&&!game.over);$('menu').classList.toggle('end-only',game.over);$('menu').classList.remove('retry-only','next-only');$('retry').classList.toggle('primary',game.over);$('menu').classList.toggle('resume-only',resumeOnly&&!game.over);$('resume').textContent=T('이어서 하기');$('retry').hidden=resumeOnly&&!game.over;if(input&&stage.hasPointerCapture(input.id))stage.releasePointerCapture(input.id);input=null;setSelected(null);game.pause();save();$('menuTitle').textContent=T('팬케이크 굽기');$('resume').hidden=game.over;$('next').hidden=true;$('result').hidden=!game.over;if(game.over){const nb=game.coins>0&&game.coins>=game.best&&game.coins>game.bestBefore;$('result').innerHTML=`<div class="rl">${T('점수')}</div><div class="sc">${game.coins}</div>`+(nb?`<div class="nb">${T('새 기록!')}</div>`:`<div class="bs">${T('최고')} ${game.best}</div>`);} /* 11/18 날짜 대신 이번 판 점수 + 최고 기록 */$('instructions').hidden=true /* 12/09 사용자 규칙: 앱 안에 사용법 글 금지 — 숨겨요(원래: game.over) */;dirty=true;if(!menuOpen()){$('menu').classList.add('on');}showExtraTime();}
$('resume').onclick=()=>{game.paused=false;last=0;closeMenu();save();};
$('retry').onclick=async()=>{if(!game.over&&!$('menu').classList.contains('end-only')){closeMenu();if(!await koConfirm(T('진행 중인 하루를 다시 시작할까요?'),T('다시 하기'),T('취소'))){openMenu();return;}}if(game.over){try{parent!==window&&parent.slimeAdBreak&&parent.slimeAdBreak('retry')}catch(e){}}game.retry();flight=null;ended=false;firstCue=true;closeMenu();save();};
$('next').onclick=()=>{game.next();flight=null;ended=false;firstCue=true;closeMenu();save();};
PixelIcons.apply($('back'),'home');SlimeSound.button($('snd'));sound=SlimeSound.on();SlimeSound.onChange(v=>sound=v);
// v3: 홈 → '이어서 하기 / 나가기' 작은 창(사용자 11/18). 하루가 끝난 화면에서는 바로 나가요
function exitGame(){resultVersion++;game.pause();save();try{if(parent!==window&&parent.closeBall){parent.closeBall('home');return;}}catch{}if(history.length>1)history.back();else openMenu(true);}
$('back').onclick=()=>{if(game.over){exitGame();return;}openMenu(false,true);};$('exit').onclick=exitGame;

window.addEventListener('pagehide',()=>{resultVersion++;game.pause();save();});
window.slimeDispose=()=>{game.pause();save();disposed=true;cancelAnimationFrame(raf);try{ac?.close();}catch{}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!game.over)openMenu(true);});
window.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(!menuOpen())openMenu();else if(!game.over){game.paused=false;last=0;closeMenu();save();}});
function resize(){const cs=getComputedStyle(document.body),availW=Math.max(innerWidth,innerHeight)-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight),availH=Math.min(innerWidth,innerHeight)-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom),s=Math.min(availW/W,availH/H);stage.style.width=`${W*s}px`;stage.style.height=`${H*s}px`;const dpr=Math.min(devicePixelRatio||1,3);canvas.width=Math.round(W*s*dpr);canvas.height=Math.round(H*s*dpr);renderScale=canvas.width/W;ctx.imageSmoothingEnabled=false;document.querySelectorAll('.hit').forEach(b=>{const r=zones[b.dataset.action],w=Math.max(44,r[2]*s),h=Math.max(44,r[3]*s);b.style.left=`${(r[0]+r[2]/2)*s-w/2}px`;b.style.top=`${(r[1]+r[3]/2)*s-h/2}px`;b.style.width=`${w}px`;b.style.height=`${h}px`;});}
window.addEventListener('resize',()=>{resize();dirty=true;});
function sprite(name,x,y,w,h=w){if(!images.food)return;if(['raw','light','gold','burnt'].includes(name)&&cakes[name]){g.drawImage(cakes[name],Math.round(x-w/2),Math.round(y-w/3),Math.round(w),Math.round(w*2/3));return;}const n=atlas[name],cw=images.food.width/4,ch=images.food.height/4;g.drawImage(images.food,(n%4)*cw,Math.floor(n/4)*ch,cw,ch,Math.round(x-w/2),Math.round(y-h/2),Math.round(w),Math.round(h));}
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
// Small bitmap font: numbers remain on the same grid as the game, without font antialiasing.
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
function number(s,x,y,scale=4,color=readout){for(const c of String(s)){if(c===':'){box(x,y+scale,scale,scale,color);box(x,y+scale*3,scale,scale,color);x+=scale*2;continue;}if(c==='×'){box(x,y+scale,scale,scale,color);box(x+2*scale,y+scale,scale,scale,color);box(x+scale,y+2*scale,scale,scale,color);box(x,y+3*scale,scale,scale,color);box(x+2*scale,y+3*scale,scale,scale,color);}else{const a=digits[+c];if(a)for(let j=0;j<15;j++)if(a[j]==='1')box(x+j%3*scale,y+Math.floor(j/3)*scale,scale,scale,color);}x+=scale*4;}}
function coin(x,y){g.fillStyle='#bb782c';g.beginPath();g.ellipse(x,y,12,13,0,0,Math.PI*2);g.fill();g.fillStyle='#ffdf70';g.beginPath();g.ellipse(x,y-1,9,10,0,0,Math.PI*2);g.fill();box(x-1,y-7,2,12,'#cb8b39');}
function triangle(x,y,c){g.fillStyle='#4a1d33';g.beginPath();g.moveTo(x-11,y-1);g.lineTo(x+11,y-1);g.lineTo(x,y+14);g.closePath();g.fill();g.fillStyle=c;g.beginPath();g.moveTo(x-8,y+1);g.lineTo(x+8,y+1);g.lineTo(x,y+11);g.closePath();g.fill();}
function customer(x,y){const colors=['#e5ae74','#9792a3','#e5bfa8','#f3d6b4'],c=colors[game.order?.customer||0];box(x-13,y-13,8,13,c);box(x+5,y-13,8,13,c);box(x-15,y-5,30,22,c);box(x-11,y-1,3,3,'#5a3c49');box(x+8,y-1,3,3,'#5a3c49');box(x-2,y+6,4,2,'#a74a6d');box(x-12,y+6,4,2,'#f18aaa');box(x+8,y+6,4,2,'#f18aaa');}
function draw(){
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);g.setTransform(renderScale,0,0,canvas.height/H,0,0);g.imageSmoothingEnabled=false;g.drawImage(images.kitchen,0,0,images.kitchen.width,images.kitchen.height,0,0,W,H); /* v4: 빈 조리대 전체(음식·숫자는 아래에서 상태대로 그려요) */
  // Discreet controls use the two unused left corners, preserving the approved three/four-slot layout.
  
  
  // User removed the small customer badge; order logic remains unchanged.
  const o=game.order;
  const CELL=[144,266,394],numW=(t,sc)=>{let w=0;for(const c of String(t))w+=c===':'?sc*2:sc*4;return w-sc;};
  if(o){const cells=[['stack',o.n],...Object.entries(o.needs)];cells.forEach(([k,n],i)=>{const t='×'+n,gw=52+8+numW(t,4),x0=CELL[i]-gw/2;sprite(k==='cream'?'bag':k==='syrup'?'syrupJug':k,x0+26,42,54,48);number(t,x0+60,32,4);const have=i===0?game.stack.length:k==='syrup'?(game.tops.syrup>=.45?1:0):(game.tops[k]||0);if(have>=n){box(CELL[i]+50,50,4,3,'#72a686');box(CELL[i]+54,46,3,7,'#72a686');}});box(88,60,372,2,aeroKitchen?'#a5c6cb':'#e9d9d5');box(88,60,372*Math.max(0,o.t/o.max),2,aeroKitchen?'#248975':'#e78daa');}
  const seconds=Math.ceil(game.time),tt=`${Math.floor(seconds/60).toString().padStart(2,'0')}:${(seconds%60).toString().padStart(2,'0')}`;number(tt,546-numW(tt,5)/2,30,5);
  {const cw=24+9+numW(game.coins,5),x0=691-cw/2;coin(x0+12,42);number(game.coins,x0+33,30,5);}
  // Stack is built from actual cooked discs; topping counts and ticket counts share the same state.
  for(let i=0;i<game.stack.length-(flight?1:0);i++){const p=game.stack[i],q=quality(Math.min(p.c1,p.c2));sprite(q==='burnt'?'burnt':q==='raw'?'raw':'gold',PLATE.x,stackBottom(game.stack.length)-i*14,STACKW,STACKW*2/3);}
  const ty=stackBottom(game.stack.length)-Math.max(0,game.stack.length-1)*14-16;
  if(game.stack.length){if(game.tops.syrup){const f=Math.min(1,game.tops.syrup/.45);sprite('syrup',PLATE.x,ty,150*f,90*f);}if(game.tops.cream)sprite('cream',PLATE.x,ty-18,58);if(game.tops.butter)sprite('butter',PLATE.x+12,ty-16,38);
    let n=0;for(const k of ['straw','blue','banana','peach'])for(let j=0;j<(game.tops[k]||0);j++){const angle=n*2.4;sprite(k,PLATE.x+Math.cos(angle)*44,ty+Math.sin(angle)*15+2,58,53);n++;}} /* 11/19 과일도 맨 위 팬케이크 가운데에 */
  const p=game.pan,cur=p.phase==='side2'?p.c2:p.c1;
  if(p.phase!=='empty'){
    const frame=cur<.7?'raw':cur<.85?'light':cur<2.15?'gold':'burnt';let y=PAN.y,sy=1;
    if(p.phase==='flip'&&!reduced){y-=Math.sin(p.flipT*Math.PI)*52;sy=Math.cos(p.flipT*Math.PI*2);}
    const w=PAN.w*Math.max(.06,p.r/.78);g.save();g.translate(PAN.x,y);g.scale(1,sy);sprite(frame,0,0,w,w*.83);g.restore();
    if(['side1','side2'].includes(p.phase)&&cur>.55){for(let i=0;i<5;i++){const xx=PAN.x-46+i*22,yy=PAN.y-30+(i%2)*20,rr=2+((clock*2+i)%2);box(xx,yy,rr,rr,cur>=1.8?'#5e403f':'#fff2c6');}}
    if(['side1','side2'].includes(p.phase)){const gx=281+Math.min(cur/2.15,1)*240,good=cur>=.85&&cur<=1.5;triangle(gx,404,good?'#3fbf4a':'#793c52');} /* v4: 좋은 때만 포인터가 초록 */
    
    
  }
  if(flight){if(flight.t<.28&&!reduced){const t=flight.t/.28;sprite(quality(Math.min(flight.p.c1,flight.p.c2))==='burnt'?'burnt':'gold',PAN.x+(PLATE.x-PAN.x)*t,PAN.y+(stackBottom(game.stack.length)-(game.stack.length-1)*14-PAN.y)*t,PAN.w+(STACKW-PAN.w)*t,100);}else flight=null;}
  if(input?.tool&&input.moved){const k=input.tool==='syrup'?'syrupJug':input.tool==='cream'?'bag':input.tool;g.save();g.translate(input.p.x,input.p.y);if(game.pouring)g.rotate(-.35);sprite(k,0,-13,70,70);g.restore();if(game.pouring){const c=game.pouring==='batter'?'#ffedbb':'#d98b28';box(input.p.x-20,input.p.y+10,4,22,c);}}
  const f=game.feedback;if(f){if(f.kind==='served'){for(let i=0;i<f.stars;i++){const age=1.6-f.t-i*.08,pop=reduced?1:age<0?0:age<.18?.5+age/.18*.7:age<.32?1.2-(age-.18)/.14*.2:1;if(pop>0)sprite('star',PLATE.x-26+i*26,PLATE.y-64,28*pop);}number(f.earned,PLATE.x+48,PLATE.y-72,3); /* v4: 별이 하나씩 톡 튀어나와요(글자 없이) */}else{g.strokeStyle='#de6686';g.lineWidth=3;g.beginPath();g.ellipse(PLATE.x,151,136,64,0,0,Math.PI*2);g.stroke();}}
  
  canvas.dataset.ready=String(['side1','side2'].includes(game.pan.phase)&&cur>=.85&&cur<=1.5);canvas.dataset.time=String(Math.ceil(game.time));canvas.dataset.day=String(game.day);canvas.dataset.paused=String(game.paused);canvas.dataset.phase=game.pan.phase;canvas.dataset.stack=String(game.stack.length);canvas.dataset.coins=String(game.coins);canvas.dataset.cook=cur.toFixed(2);canvas.dataset.toppings=JSON.stringify(game.tops);canvas.dataset.order=JSON.stringify(game.order?.needs||{});
}
function frame(t){if(disposed)return;const dt=last?Math.min((t-last)/1000,.05):0;last=t;const active=!game.paused&&!game.over;if(active){clock+=dt;if(flight)flight.t+=dt;saveClock+=dt;if(saveClock>=1){saveClock=0;save();}
  if(game.pouring==='batter'&&clock-pourT>.95){pourT=clock;play('pour',.7,true);}if(game.pouring==='syrup'&&clock-syrT>.34){syrT=clock;play('syrup',.4,true);}if(['side1','side2'].includes(game.pan.phase)&&clock-sizT>1.5){sizT=clock;play('sizzle',.2,true);}if(game.order&&lastOrder!==undefined&&game.order!==lastOrder)play('paper',.35);lastOrder=game.order;}
  game.tick(dt);if(active||dirty||flight){draw();dirty=false;} /* v3: 쉬는 중엔 다시 그리지 않아요 */if(game.over&&!ended){ended=true;openMenu();}raf=requestAnimationFrame(frame);}
// v3: iOS WKWebView에서 ctx.filter가 안 될 수 있어서, 굽기 색 4가지를 시작할 때 한 번 픽셀로 미리 만들어요(예전 필터와 같은 채도·밝기 값)
function bakeCakes(){const src=images['pancake-gold'],cw=Math.min(768,src.width),ch=Math.round(cw*src.height/src.width),base=document.createElement('canvas');base.width=cw;base.height=ch;const bg=base.getContext('2d');bg.drawImage(src,0,0,cw,ch);const data=bg.getImageData(0,0,cw,ch).data;
  const make=(sat,bri)=>{const c=document.createElement('canvas');c.width=cw;c.height=ch;const x=c.getContext('2d'),out=x.createImageData(cw,ch),a=out.data;for(let i=0;i<data.length;i+=4){const r=data[i],gg=data[i+1],b=data[i+2],l=.2126*r+.7152*gg+.0722*b;a[i]=(l+(r-l)*sat)*bri;a[i+1]=(l+(gg-l)*sat)*bri;a[i+2]=(l+(b-l)*sat)*bri;a[i+3]=data[i+3];}x.putImageData(out,0,0);return c;};
  cakes.raw=make(.35,1.3);cakes.light=make(.7,1.12);cakes.gold=base;cakes.burnt=make(1.3,.43);delete images['pancake-gold'];}
async function boot(){resize(); /* v4: 그림을 받기 전에 판 크기부터 잡아서 '불러오는 중…'이 바로 보여요 */try{await Promise.all(['kitchen','food','pancake-gold'].map(k=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{images[k]=im;resolve();};im.onerror=()=>reject(new Error(k));im.src=(k==='kitchen'&&aeroKitchen)?'img/aero/pancake-brunch.webp':`pancake/assets/${k}.png`;})));bakeCakes();try{game.best=Math.max(Number(localStorage.getItem(BEST_KEY))||0,Number(localStorage.getItem(OLD_BEST))||0);}catch{}let recovered=false;try{recovered=restore(game,localStorage.getItem(SAVE_KEY));}catch{}$('loading').hidden=true;resize();raf=requestAnimationFrame(frame);if(recovered)openMenu(true);announce('반죽을 팬으로 끌어 부어 주세요.');}catch(e){$('loading').textContent=T('그림을 불러오지 못했어요. 새로고침해 주세요.');console.error(e);}}
if(/[?&]test=1\b/.test(location.search))window.__pk=game; // 시험용(주소에 ?test=1일 때만)
boot();
