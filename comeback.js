/* "한번 와서 놀자!" reminders: local notifications (no server).
   Every time the app opens or goes to the background, the reminders are pushed back:
   one a day at 7 pm for the 60 days after the last visit (20 rotating messages). Coming back cancels them and starts over.
   Permission is asked on the second launch, not the first, so the very first open is not interrupted. */
(()=>{
 const cap=window.Capacitor,LN=cap?.isNativePlatform?.()?cap.Plugins.LocalNotifications:null;
 if(!LN)return;
 // One reminder a day at 7 pm for the next 7 days, a different message each day.
 // Opening the app reschedules them from tomorrow; after a week away they stop on their own.
 const MESSAGES=[
  {title:'슬라임이 기다려요 🫧',body:'한번 놀러 오세요! 조물조물 말랑말랑'},
  {title:'왁뿌볼 왁스가 다 굳었어요 💗',body:'와자작 깨러 오세요!'},
  {title:'말랑말랑 장난감 꾹 💕',body:'오늘도 꾹꾹 눌러 보세요!'},
  {title:'반짝이 파츠가 기다려요 ✨',body:'슬라임에 와르르 넣어 보세요!'}, // 새 파츠가 없는데 '도착했어요'라고 하지 않게
  {title:'오늘 하루 수고했어요 🫧',body:'슬라임 만지면서 쉬어 가세요'},
  {title:'바삭바삭 소리 듣고 싶지 않으세요? 🎧',body:'왁뿌볼이 기다리고 있어요!'},
  {title:'오랜만이에요 💕',body:'한번 놀러 오세요! 슬라임이 보고 싶어 해요'},
  {title:'말랑이가 심심해해요 🫧',body:'꾹 한 번만 눌러 주세요!'},
  {title:'왁뿌 타워에 올라가 볼까요? 🗼',body:'밟을 때마다 와자작 소리가 나요'},
  {title:'종이 스퀴시 만들 시간이에요 ✂️',body:'그리고, 자르고, 솜 넣고, 테이프!'},
  {title:'유리 과일을 썰어 볼까요? 🍓',body:'또각또각 잘리는 소리가 좋아요'},
  {title:'키캡 딸깍딸깍 ⌨️',body:'오늘은 몇 번 누를 수 있을까요?'},
  {title:'새 슬라임 섞을 시간 🎨',body:'색을 섞어서 나만의 슬라임을 만들어요'},
  {title:'잠깐 쉬어 갈까요? 🌿',body:'말랑한 소리 들으면서 1분만'},
  {title:'물풍선이 출렁출렁 🫐',body:'반짝이 가득한 말랑이를 꾹 눌러 보세요'},
  {title:'젤리 게임 한 판 어때요? 🍬',body:'내 최고 기록을 깨러 오세요'},
  {title:'슬라임이 살짝 굳었어요 💧',body:'조물조물 다시 말랑하게 해 주세요'},
  {title:'모래를 사각사각 🏖️',body:'썰고 뭉치고, 소리가 시원해요'},
  {title:'하루에 한 번 말랑 타임 🫧',body:'오늘의 말랑이를 만나러 오세요'},
  {title:'뽁뽁이 터뜨릴 시간 🫧',body:'하나씩 뽁뽁, 스트레스가 풀려요'}
 ];
 // 키캡 챌린지 홍보(11/12 사용자·코덱스 의견): 5일에 한 번만, 장난감 알림보다 먼저. 순서대로 돌려요
 const KEYCAP=[{title:'키캡 세계랭킹 도전 ⌨️',body:'오늘은 몇 위까지 올라갈 수 있을까요?'},{title:'내 기록을 깨볼까요? 🔥',body:'키캡 챌린지에서 최고 기록에 도전하세요'},{title:'내 키캡 순위는? 🏆',body:'랭킹이 바뀌었을지도 몰라요. 확인해 보세요'}];
 // 기기 언어로(i18n.js). 한국어거나 번역이 없으면 그대로.
 const tr=s=>{try{return window.I18N?.t?window.I18N.t(s):s}catch(e){return s}};
 // 안 온 날은 매일(사용자 11/11): 오늘 앱을 열었으면 오늘 것은 건너뛰고, 내일부터 60일 동안 매일 저녁 7시에 한 번.
 // 아이폰은 예약을 64개까지만 받아서 60일이 사실상 최대예요. 앱을 열 때마다 다시 60일로 채워요.
 const DAYS=53,IDS=Array.from({length:DAYS},(_,i)=>7201+i),NOON_IDS=Array.from({length:7},(_,i)=>7301+i),OLD_IDS=[7101,7102,7103,7104,7105,7106,7107,...Array.from({length:7},(_,i)=>7254+i)]; /* 하루 두 번(사용자 11/12): 처음 7일은 낮 12시 반 + 저녁 7시, 그 뒤 46일은 저녁 7시만 = 예약 60개(아이폰 한도 64). 너무 많다는 사용자 걱정(11/12)에 첫 주만 두 번 */ // 옛 7일짜리 알림 번호(지워요)
 const KEY='slime-launches';
 let launches=0;try{launches=(+localStorage.getItem(KEY)||0)+1;localStorage.setItem(KEY,launches)}catch(e){}

 function at(days,h=19,m=0){const d=new Date();d.setDate(d.getDate()+days);d.setHours(h,m,0,0);return d}
 let alreadyAllowed = false;
 async function allowed(mayAsk){
  try{
   let p=(await LN.checkPermissions()).display;
   alreadyAllowed = p === 'granted';
   if(p==='prompt'||p==='prompt-with-rationale'){if(!mayAsk||launches<2)return false;p=(await LN.requestPermissions()).display}
   return p==='granted';
  }catch(e){return false}
 }
 // 왁뿌볼 왁스가 다 굳는 시각(ball.html tellCuring이 window.parent.slimeWaxCuring(시각, 'wax'|'brulee')로 알려요). 안 깬 공마다 알림 하나.
 // 앱을 쓰는 동안 뜨지 않게 앱을 내릴 때만 잡고, 돌아오면 지워요. 시각은 적어 둬서 앱을 다시 켜도 이어져요
 const WAX_KEY='slime-wax-ready',WAX_ID={wax:7120,brulee:7121};
 let wax={};try{const w=JSON.parse(localStorage.getItem(WAX_KEY)||'{}');if(w&&typeof w==='object')wax=w}catch(e){}
 const saveWax=()=>{try{localStorage.setItem(WAX_KEY,JSON.stringify(wax))}catch(e){}};
 async function reschedule(mayAsk=true){
  await LN.cancel({notifications:[...IDS,...NOON_IDS,...OLD_IDS,...Object.values(WAX_ID)].map(id=>({id}))}).catch(()=>{});
  const now=Date.now();let gone=false;for(const k in wax)if(!WAX_ID[k]||!(wax[k]>now)){delete wax[k];gone=true}if(gone)saveWax();
  if(!(await allowed(mayAsk)))return;
  const waxN=document.visibilityState==='hidden'?Object.keys(wax).filter(k=>wax[k]>now+60e3).map(k=>({id:WAX_ID[k],title:tr(MESSAGES[1].title),body:tr(MESSAGES[1].body),schedule:{at:new Date(wax[k]),allowWhileIdle:true}})):[];
  const day0=Math.floor(Date.now()/864e5); /* 날마다 다른 문구부터: 같은 순서가 반복되지 않게 */
  // 이틀에 한 번은 그날의 '오늘의 장난감'(index.html SlimeToday: 그날 하루 광고 없이 열리는 장난감)을 알려요. 프리미엄처럼 이미 다 열린 사람에겐 보통 문구만
  const toyOf=i=>{try{const S=window.SlimeToday;return S&&S.free&&S.forDate&&i%2===0?S.forDate(at(i+1)):null}catch(e){return null}};
  // Reuse one evening slot per week, and only while the cached ranking fits its delivery date.
  const weeklyKey = 'slime-discovery-reminder';
  let lastSlot = 0;
  try { lastSlot = Number(localStorage.getItem(weeklyKey)); } catch {}
  const mondayOf = date => {
    const start = new Date(date);
    start.setHours(0,0,0,0); start.setDate(start.getDate() - (start.getDay()+6)%7);
    return start.getTime();
  };
  let weeklyAt = 0;
  await LN.schedule({notifications:[...IDS.map((id,i)=>{
    const date = at(i+1);
    const delivered = lastSlot > 0 && lastSlot <= now && mondayOf(new Date(lastSlot)) === mondayOf(date);
    const body = alreadyAllowed && !weeklyAt && !delivered && window.SlimeDiscovery?.cachedMessage(date);
    if(body) {
      weeklyAt = date.getTime();
      return {id, title:tr('이번 주 인기'), body, schedule:{at:date,allowWhileIdle:true}};
    }
    const kc=(day0+i)%5===0?KEYCAP[Math.floor((day0+i)/5)%KEYCAP.length]:null,toy=kc?null:toyOf(i),m=kc||MESSAGES[(day0+i)%MESSAGES.length];return toy?{id,title:tr('오늘의 장난감')+': '+tr(toy.name),body:tr('오늘 하루 광고 없이 열려요'),schedule:{at:at(i+1),allowWhileIdle:true}}:{id,title:tr(m.title),body:tr(m.body),schedule:{at:at(i+1),allowWhileIdle:true}}}),...NOON_IDS.map((id,i)=>{const m=MESSAGES[(day0+i+7)%MESSAGES.length];return{id,title:tr(m.title),body:tr(m.body),schedule:{at:at(i+1,12,30),allowWhileIdle:true}}}),...waxN]});
  if(weeklyAt) try { localStorage.setItem(weeklyKey, String(weeklyAt)); } catch {}
 }
 // 차례대로 처리해요: 내렸다가 바로 돌아오면 예약이 취소보다 늦게 끝나 옛 알림이 남을 수 있어요
 let queue=Promise.resolve();const run=()=>{queue=queue.then(reschedule).catch(()=>{})};
 document.addEventListener('slime-discovery-ranking',()=>{
   if(alreadyAllowed) queue=queue.then(()=>reschedule(false)).catch(()=>{});
 });
 window.slimeWaxCuring=(when,kind)=>{const k=WAX_ID[kind]?kind:'wax';if(Number.isFinite(when)&&when>Date.now())wax[k]=when;else delete wax[k];saveWax();run()}; // null이면(깼거나 담았어요) 알림을 지워요
 // Ask a little after start (not over the splash), and push the reminders back whenever the app is left.
 // 돌아올 때도 다시 잡아요: 내릴 때 잡아 둔 오늘 7시 알림이 앱을 쓰는 중에 뜨지 않게(새 예약은 내일부터예요)
 setTimeout(run,4000);
 document.addEventListener('visibilitychange',run);
})();
