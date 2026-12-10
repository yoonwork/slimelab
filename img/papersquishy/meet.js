/* 11/27 사용자: 교환하기 판에 '랜덤으로 만나기' — 모르는 사람과 실시간으로 종이 스퀴시 바꾸기.
   서버: 슬라임랩_실험/스퀴시랜덤상자_1125/server(src/meet.js). 일지(box-client.js)가 물건을 맡아 두어 끊겨도 사라지거나 두 개가 되지 않아요.
   화면은 교환시안_1126 ①누구랑 ②고르기 ③찾는 중 ⑤거래 ⑥바뀌었어요 ⑦상대가 끝냄. 글자·이름·채팅 없음, 상대는 국기만 보여요. 커스텀 스퀴시는 아직 안 보냄(종이만) */
const PS=window.PS,C=PS.C,T=PS.T,Q=new URLSearchParams(location.search);
const PROD='https://slime-lab-swap.slimelab.workers.dev';
/* 서버 주소는 이 한 줄. 시험은 ?swapApi=http://localhost:8831 (이 맥 주소만 받아요). http:로 연 개발 화면은 운영 서버를 부르지 않아요 */
const API=(()=>{const q=Q.get('swapApi');if(q&&/^http:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/.test(q))return q;return location.protocol==='http:'?'':PROD;})();
const W=ms=>new Promise(r=>setTimeout(r,ms)),$=(s,r=document)=>r.querySelector(s);
const hex=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');
async function call(path,body){if(!API)return {ok:false,offline:true};const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),7000);
 try{const r=await fetch(API+path,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:ctl.signal});let j=null;try{j=await r.json();}catch{}return r.status===429?{ok:false,slow:true}:j||{ok:false,error:'http'};}
 catch{return {ok:false,offline:true};}finally{clearTimeout(t);}}
/* 일지가 보관함을 고칠 때도 본앱 보관함(PS.persist)으로 써요 */
const core={read:()=>PS.collection.map(r=>({id:r.id,d:r.d})),write:(S,l)=>{PS.persist(l);return l;},validate:C.validate};
let box=null;function B(){if(!box)box=window.SwapBox.create({core,storage:localStorage,call,onchange(){}});return box;}
function country(){const q=Q.get('cc');if(API!==PROD&&/^[A-Z]{2}$/.test(q||''))return q;const t=[];try{t.push(...navigator.languages);}catch{}try{t.push(Intl.DateTimeFormat().resolvedOptions().locale);}catch{}
 for(const x of t){try{const r=new Intl.Locale(x).region;if(/^[A-Z]{2}$/.test(r||''))return r;}catch{}}return '';}
/* ---------- 도트 그림 ---------- */
const px=(rows,fill='currentColor')=>'<svg class="rt-px" viewBox="0 0 '+rows[0].length+' '+rows.length+'" aria-hidden="true"><path fill="'+fill+'" d="'+rows.map((r,y)=>[...r].map((c,x)=>c==='#'?'M'+x+' '+y+'h1v1h-1z':'').join('')).join('')+'"/></svg>';
const IC={back:px(['....##..','...##...','..##....','.##.....','.##.....','..##....','...##...','....##..'],'#fff'),
 yes:px(['.........#','........##','.......###','......###.','##...###..','###.###...','.#####....','..###.....','...#......'],'#fff'),
 more:px(['...##...','...##...','...##...','########','########','...##...','...##...','...##...'],'#fff'),
 no:px(['##....##','###..###','.######.','..####..','..####..','.######.','###..###','##....##'],'#fff'),
 flag:px(['##......','#.####..','#.######','#.######','#.######','#.####..','#.......','#.......','#.......','#.......'],'#a3245f'),
 arrow:px(['.......#....','.......##...','############','.......##...','..#....#....','.##.........','############','.##.........','..#.........']),
 globe:px(['..####..','.#.##.#.','#..##..#','########','#..##..#','.#.##.#.','..####..'],'#3b8fd0')};
const QR='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9" shape-rendering="crispEdges"><path fill="#c2267a" d="'+['###.#.###','#.#...#.#','###.#.###','....#....','#.##.##.#','....#....','###.#.#.#','#.#..##..','###.#..##'].map((r,y)=>[...r].map((c,x)=>c==='#'?'M'+x+' '+y+'h1v1h-1z':'').join('')).join('')+'"/></svg>');
const flagOf=c=>/^[A-Z]{2}$/.test(c||'')?String.fromCodePoint(...[...c].map(x=>0x1F1E6+x.charCodeAt(0)-65)):IC.globe;
/* 스퀴시 그림: 교환 판처럼 진짜 3D 종이 스퀴시를 한 번 찍어 둬요(안 되면 2D 그림) */
let snap=null,snapCv=null;const cache=new Map();
function sprite(d,cls){const key=JSON.stringify(d);let m=cache.get(key);
 if(!m){const cv=document.createElement('canvas');cv.width=cv.height=220;let ok=false;
  try{if(!snap){snapCv=document.createElement('canvas');snapCv.style.cssText='position:fixed;left:-600px;top:0;width:220px;height:220px;visibility:hidden;pointer-events:none';document.body.append(snapCv);snap=new PS.Stage(snapCv);}
   snap.clear();snap.add(d,{role:'main'});snap.frame(.016,performance.now());cv.getContext('2d').drawImage(snapCv,0,0,220,220);snap.clear();ok=true;}catch{}
  if(!ok)try{cv.getContext('2d').drawImage(PS.preview(d,220),0,0);}catch{}
  m=cv.toDataURL('image/png');if(cache.size>80)cache.clear();cache.set(key,m);}
 const im=new Image();im.alt='';im.draggable=false;im.className='rt-sq'+(cls?' '+cls:'');im.src=m;return im;}
/* ---------- 소리 ---------- */
let ac=null;function audio(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{});}catch{}}
const soundOn=()=>{try{return !window.SlimeSound||window.SlimeSound.on()}catch{return true}};
function tone(f,t0,dur,vol,type='sine'){if(!ac||!soundOn())return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+t0;o.type=type;o.frequency.setValueAtTime(f,t);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur+.02);}catch{}}
const S={tick(){tone(520,0,.07,.1,'triangle');},chime(){[1047,1319,1568,2093].forEach((f,i)=>tone(f,i*.07,.35,.06));},no(){tone(260,0,.14,.07,'triangle');},press(){try{PS.sound.play(.8);PS.haptic();}catch{}}};
/* ---------- 상태 ---------- */
let root=null,scr='menu',offer=null,seek=null,mt=null,last=null,pickMode='offer',pickSel=null,codesOpen=false,asking=false,active=false;
const sendable=()=>PS.collection.filter(r=>B().canSend(r.d));
function offerRow(){const l=sendable();return l.find(r=>r.id===offer)||l[0]||null;}
const myItems=m=>m.mine||(box&&box.meet&&box.meet.room===m.room?box.meet.items:[]);
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e;}
function btn(cls,label,fn,html){const b=el('button',cls,html);b.type='button';if(label&&!html)b.textContent=label;if(label)b.setAttribute('aria-label',label);b.addEventListener('click',e=>{audio();S.press();fn(e,b);});return b;}
function win(title,body){const w=el('div','rt-win'),t=el('div','rt-wt');t.append(el('span',null,''),el('i',null,'<b></b><b></b><b></b>'));t.firstChild.textContent=title;const b=el('div','rt-wb');b.append(...body);w.append(t,b);return w;}
function top(title,back){const t=el('div','rt-top');if(back)t.append(btn('rt-back',T('닫기'),back,IC.back));else t.append(el('i','rt-pad'));const b=el('b');b.textContent=title;t.append(b);return t;}
function go(s){scr=s;draw();}
/* ---------- 그리기 ---------- */
function draw(){if(!root)return;root.dataset.scr=scr;const body=el('div','rt-body');let head=null;
 if(scr==='menu'){const r=offerRow(),mine=btn('rt-mine',T('내가 낼 스퀴시'),()=>openPick('offer'),' ');mine.textContent='';if(r)mine.append(sprite(r.d));else mine.append(el('span','rt-slot','?'));mine.append(el('span',null,''));mine.lastChild.textContent=T('내가 낼 스퀴시');
  const kRand=btn('rt-key p',T('랜덤으로 만나기'),startSeek,' ');kRand.innerHTML='<i class="rt-em"><i class="rt-globe"></i></i><span></span>';kRand.querySelector('span').append(T('랜덤으로 만나기'),el('small'));kRand.querySelector('small').textContent=T('세계 어딘가의 친구');kRand.dataset.k='random';
  const kAni=btn('rt-key',T('동물 친구랑 하기'),animal,' ');kAni.innerHTML='<i class="rt-em"><img alt="" src="island/art/motion/kitten-stand-front1.webp"></i><span></span>';kAni.querySelector('span').textContent=T('동물 친구랑 하기');kAni.dataset.k='animal';
  const kCode=btn('rt-key',T('코드로 바꾸기'),()=>{codesOpen=!codesOpen;draw();},' ');kCode.innerHTML='<i class="rt-em"><img alt="" src="'+QR+'"></i><span></span>';kCode.querySelector('span').textContent=T('코드로 바꾸기');kCode.dataset.k='code';
  const codes=el('div','rt-codes');codes.hidden=!codesOpen;codes.append(btn('rt-btn',T('내 코드 보여주기'),()=>{const r=offerRow()||PS.collection[0];if(r)PS.showCode(r.id);}),btn('rt-btn p',T('친구 코드 넣기'),()=>{const s=document.getElementById('importStatus');if(s)s.textContent='';document.getElementById('importDialog').showModal();}));
  const w=win(T('누구랑 바꿀까?'),[kRand,kAni,kCode,codes]);w.style.flex='0 1 auto';body.append(mine,w);}
 else if(scr==='pick'){head=top(T('내 스퀴시 고르기'),pickBack);const g=el('div','rt-grid'),laid=new Set(mt?myItems(mt).map(x=>x.id):[]);
  for(const r of PS.collection){if(laid.has(r.id))continue;const ok=B().canSend(r.d),c=btn('rt-cell'+(r.id===pickSel?' on':''),T('저장된 스퀴시'),()=>{pickSel=r.id;draw();},' ');c.textContent='';c.append(sprite(r.d));c.disabled=!ok;c.dataset.id=r.id;g.append(c);}
  const w=win(T('내 보관함'),[g]);w.style.flex='1 1 auto';const go_=btn('rt-btn p',T('이걸로 할래'),pickDone);go_.disabled=!pickSel;go_.dataset.k='pick';const row=el('div','rt-btns');row.append(go_);body.append(w,row);}
 else if(scr==='search'){head=top(T('랜덤으로 만나기'),stopToMenu);const c=el('div','rt-center'),r=offerRow(),t=el('div','rt-big');t.textContent=T('친구를 찾고 있어요');c.append(el('i','rt-globe spin'),t,el('div','rt-dots','<i></i><i></i><i></i>'));if(r)c.append(sprite(r.d));
  const row=el('div','rt-btns');row.append(btn('rt-btn',T('그만하기'),stopToMenu));if(seek&&seek.fb){const a=btn('rt-btn m',T('동물 친구랑 하기'),()=>{stopSeek();animal();});a.classList.add('blink');row.append(a);}body.append(c,row);}
 else if(scr==='board'||scr==='ended'){const m=scr==='board'?(mt||last):last;head=top(T('바꿀까?'),scr==='board'?()=>leave():stopToMenu);if(m)body.append(...boardEls(m,scr==='ended'));}
 else if(scr==='done'){const m=last;head=top(T('바뀌었어요!'),stopToMenu);body.classList.add('rt-done');const c=el('div','rt-center'),s=el('div','rt-swap'),a=el('div','rt-grp n'+Math.max(1,m.gaveItems.length)),b=el('div','rt-grp got n'+Math.max(1,m.got.length));
  m.gaveItems.forEach(x=>a.append(sprite(x.d)));m.got.forEach(d=>b.append(sprite(d)));s.append(a,el('i','rt-arrow',IC.arrow),b);const t=el('div','rt-big');t.textContent=T('보관함에 쏙!');c.append(s,t);
  const r1=el('div','rt-btns'),r2=el('div','rt-btns');r1.append(btn('rt-btn p',T('또 하기'),()=>openPick('again')),btn('rt-btn',T('그만하기'),stopToMenu));r2.append(btn('rt-btn m',T('다른 사람이랑'),startSeek));body.append(c,r1,r2);}
 root.replaceChildren(...(head?[head]:[]),body);}
function boardEls(m,ended){const v=m.v,n=Math.max(1,v.need||1),tb=el('div','rt-table'),fs=el('div','rt-side rt-peer'),ms=el('div','rt-side rt-me');
 const who=el('div','rt-who');who.append(el('span','rt-fl',flagOf(m.cc)));fs.append(who);
 const peer=(v.peer||[]).slice(0,m.shown);for(let i=0;i<n;i++){if(peer[i])fs.append(sprite(peer[i],m.popAt===i?'pop':''));else fs.append(el('span','rt-slot','?'));}
 if(m.shown&&!ended){const f=btn('rt-rep',T('신고'),askReport,IC.flag);fs.append(f);}
 const mw=el('div','rt-who');mw.append(el('span','rt-fl',flagOf(country())));const me=el('span');me.textContent=T('나');mw.append(me);ms.append(mw);
 const its=myItems(m);for(let i=0;i<n;i++){if(its[i])ms.append(sprite(its[i].d));else ms.append(el('span','rt-slot','+'));}
 const fl=m.flash,aF=el('div','rt-ans'),aM=el('div','rt-ans');
 if(fl){aF.className='rt-ans hit '+fl.peer;aF.innerHTML=IC[fl.peer]||'';aM.className='rt-ans hit '+fl.me;aM.innerHTML=IC[fl.me]||'';}
 else{if(v.phase==='answer'&&v.peerReady){aF.className='rt-ans wait';aF.innerHTML='<i></i>';}else aF.hidden=true;
  const say=m.say&&m.say.round===v.round?m.say.ans:null;if(say){aM.className='rt-ans '+say;aM.innerHTML=IC[say];}else aM.hidden=true;}
 fs.append(aF);ms.append(aM);tb.append(fs,ms);
 const bar=el('i','rt-time');bar.dataset.end=v.endAt||'';tb.append(bar);
 const yn=el('div','rt-yn'),can=!ended&&!m.done&&v.phase==='answer'&&m.shown>=n&&!m.say&&!fl;
 for(const [k,l] of [['yes','좋아'],['more','하나 더'],['no','싫어']]){const b=btn('',T(l),()=>answer(k),IC[k]);b.dataset.k=k;b.disabled=k==='no'?(ended||m.done):(!can||(k==='more'&&!v.canMore));if(m.say&&m.say.ans===k&&m.say.round===v.round)b.classList.add('sel');yn.append(b);}
 const out=[tb,yn];
 if(ended){const d=el('div','rt-dim'),c=el('div','rt-card'),t=el('div');t.textContent=T('상대방이 교환을 끝냈어요');const r=el('div','rt-btns');r.append(btn('rt-btn m',T('다른 친구 찾기'),startSeek),btn('rt-btn',T('그만하기'),stopToMenu));c.append(t,r);d.append(c);tb.append(d);}
 else if(asking){const d=el('div','rt-dim'),c=el('div','rt-card'),t=el('div');t.textContent=T('신고할까요?');if(peer[0])c.append(sprite(peer[0]));const r=el('div','rt-btns');r.append(btn('rt-btn',T('취소'),()=>{asking=false;draw();}),btn('rt-btn p',T('신고'),doReport));c.prepend(t);c.append(r);d.append(c);tb.append(d);}
 return out;}
setInterval(()=>{const b=root&&root.querySelector('.rt-time');if(!b||!b.dataset.end||!mt)return;const k=Math.max(0,Math.min(1,(+b.dataset.end-Date.now()-(mt.off||0))/60000));b.style.transform='scaleX('+k+')';},250);
/* ---------- ② 고르기 ---------- */
function openPick(mode){pickMode=mode;const l=sendable(),laid=new Set(mt?myItems(mt).map(x=>x.id):[]);pickSel=mode==='offer'&&offerRow()?offerRow().id:(l.find(r=>!laid.has(r.id))||{}).id||null;
 if(!l.filter(r=>!laid.has(r.id)).length){PS.tell('보낼 수 있는 스퀴시가 없어요');if(mode==='lay')leave();return;}go('pick');}
function pickBack(){if(pickMode==='lay'||pickMode==='more'){leave();return;}go(pickMode==='again'?'done':'menu');}
function pickDone(){if(!pickSel)return;if(pickMode==='lay'||pickMode==='more'){const m=mt;if(!m||m.done){go('menu');return;}layNow(m,pickSel);go('board');return;}offer=pickSel;if(pickMode==='again'){startSeek();return;}go('menu');}
/* ---------- ③ 찾기 ---------- */
function startSeek(){if(seek||mt&&!mt.done)return;const r=offerRow();if(!r){PS.tell('보낼 수 있는 스퀴시가 없어요');go('menu');return;}offer=r.id;
 if(B().meet){B().pump().then(()=>{if(active)startSeek();});return;} /* 지난번 만남이 정리될 때까지 */
 last=null;asking=false;seek={req:hex(),t0:Date.now(),fb:false,warned:false};S.chime();go('search');seekLoop(seek);}
async function seekLoop(s){while(seek===s){const r=await B().call('/meet/join',{req:s.req,country:country()});if(seek!==s)return;
  if(r.ok&&r.room&&r.phase==='lay'){seek=null;start(r);return;}
  if(r.ok&&r.phase&&r.phase!=='queue')s.req=hex(); /* 끝난 방이 돌아왔으면 새로 찾기 */
  if(r.error==='banned'||r.error==='daily'){stopSeek();PS.tell(r.error==='daily'?'오늘은 여기까지예요':'지금은 만날 수 없어요');go('menu');return;}
  if(r.offline&&!s.warned){s.warned=true;PS.tell('인터넷에 연결되지 않았어요');}
  if(!s.fb&&Date.now()-s.t0>10000){s.fb=true;if(scr==='search')draw();} /* 아무도 없으면 동물 친구 버튼 */
  await W(1500);}}
function stopSeek(){if(!seek)return;const r=seek.req;seek=null;B().call('/meet/quit',{req:r});}
function stopToMenu(){stopSeek();if(mt&&!mt.done){leave();return;}last=null;asking=false;go('menu');}
/* ---------- ⑤ 거래 ---------- */
function start(v){const b=B();S.chime();mt={room:v.room,v,cc:v.cc,shown:0,seen:0,say:null,done:false,off:(v.now||Date.now())-Date.now(),flash:null,popAt:-1};b.meetLive(v.room);
 const r=offerRow();if(r)layNow(mt,r.id);go('board');pollLoop(mt);}
function layNow(m,id){const b=B();if(!b.meetLay(m.room,id)){S.no();return false;}const i=myItems(m).length-1;if(m.v.phase==='lay'&&m.v.laid===i)sendLay(m,i);return true;}
async function sendLay(m,i){const it=myItems(m)[i];if(!it||m.done)return;const more=sendable().length>0;const v=await B().call('/meet/lay',{room:m.room,n:i+1,item:it.d,more});if(v.ok)feed(m,v);}
async function sendSay(m){const s=m.say;if(!s||m.done)return;const v=await B().call('/meet/say',{room:m.room,round:s.round,ans:s.ans});if(v.ok)feed(m,v);}
async function pollLoop(m){while(mt===m&&!m.done){await W(1100);if(mt!==m||m.done)return;const v=await B().call('/meet/poll',{room:m.room});if(mt!==m||m.done)return;if(v.ok)feed(m,v);
  if(v.ok&&!m.done){const its=myItems(m);
   if(v.phase==='lay'&&its.length>v.laid&&v.laid<v.need)await sendLay(m,v.laid);
   else if(v.phase==='lay'&&its.length<v.need&&scr==='board')openPick('lay'); /* 둘 다 ➕: 하나 더 올리기 */
   else if(v.phase==='answer'&&m.say&&m.say.round===v.round&&!v.meReady)await sendSay(m);}}}
function feed(m,v){if(m.done||mt!==m)return;if(v.now)m.off=v.now-Date.now();
 const fin=v.phase==='swap'||v.phase==='end'||v.phase==='none';
 if(v.last&&v.last.round>m.seen){m.seen=v.last.round;m.say=null;m.flash={me:v.last.me,peer:v.last.peer};
  if(v.last.me!==v.last.peer){S.no();const t=root&&root.querySelector('.rt-table');if(t){t.classList.remove('shake');void t.offsetWidth;t.classList.add('shake');}}else S.tick();
  if(!fin)setTimeout(()=>{if(mt===m&&m.flash){m.flash=null;if(scr==='board')draw();}},1300);}
 if(fin){m.done=true;m.mine=myItems(m).slice();v.room=m.room;const b=B();try{b.meetEnd(v);}catch(e){console.warn(e);}b.meetLive('');m.v={...m.v,phase:v.phase,why:v.why};finish(m,v);return;}
 if(v.shown>m.shown){m.popAt=v.shown-1;m.shown=v.shown;S.tick();}else m.popAt=-1;
 m.v=v;if(scr==='board'&&!asking)draw();}
async function finish(m,v){mt=null;last=m;
 if(v.phase==='swap'){m.gaveItems=m.mine.slice(0,v.gave);m.got=(v.got||[]).map(d=>C.validate(d));try{PS.dropCurrent(m.gaveItems.map(x=>x.id));}catch{}if(scr==='board'){draw();await W(900);}S.chime();if(active&&last===m&&(scr==='board'||scr==='pick'))go('done');return;}
 if(m.iLeft||!active){if(active&&(scr==='board'||scr==='pick'))go('menu');return;}
 S.no();asking=false;if(scr==='board'||scr==='pick')go('ended');}
function answer(k){const m=mt;if(!m||m.done)return;if(k==='no'){leave();return;}if(m.say||m.v.phase!=='answer'||m.flash)return;if(k==='more'&&!m.v.canMore){S.no();return;}
 m.say={round:m.v.round,ans:k};draw();sendSay(m);}
async function leave(){const m=mt;if(!m||m.done){go('menu');return;}m.iLeft=true;asking=false;const v=await B().call('/meet/leave',{room:m.room});
 if(v.ok&&!m.done)feed(m,v);if(!m.done){m.done=true;mt=null;B().meetLive('');B().pump();go('menu');}} /* 끊겼으면 일지가 다음에 정리해요 */
function askReport(){if(!mt||!mt.shown)return;asking=true;draw();}
async function doReport(){const m=mt;asking=false;if(!m||m.done){draw();return;}m.iLeft=true;await B().call('/meet/report',{room:m.room});const v=await B().call('/meet/poll',{room:m.room});if(v.ok)feed(m,v);if(!m.done)leave();}
/* ---------- 동물 친구(기존 교환 판) ---------- */
function animal(){stopSeek();document.body.classList.remove('rt-on');active=false;if(window.PSTrade)window.PSTrade.enter();}
/* ---------- 들어오기·나가기 ---------- */
function build(){if(root)return;root=el('div');root.id='rt';document.getElementById('workspace').append(root);root.addEventListener('contextmenu',e=>e.preventDefault());
 if(window.PSTrade&&!window.PSTrade.__rt){const rf=window.PSTrade.realFriend;window.PSTrade.realFriend=d=>{document.body.classList.remove('rt-on');active=false;rf(d);};window.PSTrade.__rt=1;}}
window.PSMeet={
 enter(){build();if(!PS.collection.length){try{PS.persist([0,2,3].map(i=>({id:PS.uid()+i,d:C.preset(i,i===3)})));}catch{}}
  try{window.PSTrade&&window.PSTrade.leave();}catch{}active=true;document.body.classList.add('rt-on');
  try{const b=B();if(b.meet&&!mt)b.pump().then(()=>{if(active&&scr==='menu')draw();});}catch(e){console.warn(e);}
  if(!mt&&!seek&&scr!=='done'&&scr!=='ended')scr='menu';draw();},
 home(){if(active)return;scr='menu';last=null;window.PSMeet.enter();}, /* 동물 친구 판에서 '교환하기'를 다시 누르거나 나가면 ①로 */
 leave(){active=false;stopSeek();if(mt&&!mt.done)leave();asking=false;codesOpen=false;if(scr!=='board')scr='menu';document.body.classList.remove('rt-on');},
 api:API,get state(){return {scr,api:API,offer,seek:!!seek,room:mt&&mt.room,phase:mt&&mt.v.phase,shown:mt&&mt.shown,need:mt&&mt.v.need,say:mt&&mt.say,last:last&&{phase:last.v.phase,why:last.v.why},journal:box?box.meet:null,n:PS.collection.length,ids:PS.collection.map(r=>r.id)};}};
/* 일지에 남은 만남(꺼졌다 켜짐)은 교환하기를 열 때 정리하고, 그 뒤에도 남아 있으면 가끔 다시 해 봐요 */
setInterval(()=>{if(box&&box.meet&&!mt&&!document.hidden)box.pump();},15000);
addEventListener('pagehide',()=>{if(mt&&!mt.done&&API)try{fetch(API+'/meet/leave',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({installId:B().installId(),room:mt.room})}).catch(()=>{});}catch{}});
if(document.body.classList.contains('trade-view'))window.PSMeet.enter();
