/* 출석 체크: 하루에 한 번 앱을 켜면 도장을 하나 찍어요. 도장마다 젤리를 줘요(11/22부터, 예전엔 7개째에 '광고 없는 하루').
   하루 빠져도 도장은 그대로예요(사용자 11/11: 처음으로 돌아가면 다시 올 마음이 꺾여요). 매일 선물은 '오늘의 장난감'(index.html SlimeToday: 그날 하루 광고 없이 열리는 장난감 하나)이에요.
   기록은 이 기기에만(localStorage 'slime-checkin'). 프리미엄이면 이미 광고가 없어서 도장만 찍어요. */
(()=>{
 // 11/15 사용자 '출첵도 스킨대로 + 디자인 업데이트': 도장 카드 창(제목 막대·하트 도장·선물 칸), 핑크/클래식/아쿠아마다 다르게
 {const st=document.createElement('style');st.textContent=`
 .checkin-sheet .checkin-card{padding:0!important;overflow:hidden;gap:0!important;border:3px solid #ae387e!important;border-radius:0!important;background:#fff7fb!important;box-shadow:0 6px 0 rgba(122,31,85,.25)!important;max-width:340px}
 .checkin-card>*:not(.ck-bar){margin-left:16px!important;margin-right:16px!important}
 .ck-bar{display:flex;align-items:center;gap:8px;padding:6px 8px;background:linear-gradient(#ff9fd0,#f77bb8);border-bottom:3px solid #ae387e;margin-bottom:12px}
 .ck-bar .premium-title{flex:1;margin:0!important;font-size:15px!important;color:#fff!important;text-shadow:0 1px 0 #b0306f;text-align:left}
 .ck-dots{display:flex;gap:3px}.ck-dots i{width:8px;height:8px;background:#fff;display:block}.ck-dots i:nth-child(2){background:#ffd6ea}.ck-dots i:nth-child(3){background:#e0c6ff}
 .ck-x{width:26px!important;height:24px!important;min-width:0!important;min-height:0!important;padding:0!important;border:2px solid #ae387e!important;border-image:none!important;border-radius:0!important;background:#fff!important;color:#ae387e!important;font-weight:900;line-height:1;box-shadow:none!important;margin:0!important}
 .checkin-card>.checkin-today,.checkin-card>.checkin-ok{width:auto!important;box-sizing:border-box}
 .checkin-stamps i.new{animation:none!important;transform:none!important}
 .ck-x::before,.ck-x::after{display:none!important}.ck-x{filter:none!important;outline:0}
 .checkin-day{font-size:22px!important}
 .checkin-card{grid-template-columns:minmax(0,1fr)!important;min-width:0!important;max-width:calc(100vw - 20px)!important}.checkin-stamps{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:8px!important;margin:6px 16px 4px!important}
 .checkin-stamps i{position:relative;aspect-ratio:1;border:2px dashed #f1b6d8!important;border-radius:12px!important;background:#fff!important}
 .checkin-stamps i u{position:absolute;left:5px;top:3px;text-decoration:none;font-size:10px;color:#d99cc0}
 .checkin-stamps i img{width:62%;image-rendering:pixelated}.checkin-stamps i img.hrt{image-rendering:auto}
 .checkin-stamps i.on{border:2px solid #e0336f!important;background:#ffe9f2!important}
 .checkin-stamps i.big{grid-column:span 2;aspect-ratio:auto;flex-direction:column;border:2px solid #ed328f!important;background:#fff0f7!important}
 .checkin-stamps i.big img{width:40px}.checkin-stamps i.big img.gift{width:44px}.checkin-stamps i.big s{text-decoration:none;font-size:14px;font-weight:900;color:#ed328f}
 .checkin-stamps i.new img{animation:ckStamp .5s cubic-bezier(.2,1.6,.4,1)}
 @keyframes ckStamp{0%{transform:scale(2.4) rotate(-18deg);opacity:0}60%{opacity:1}100%{transform:none}}
 .checkin-today{margin-top:10px!important;position:relative}.checkin-today .ck-go{margin-left:auto;flex:none;font-size:12px;font-weight:900;color:#fff;background:#ed328f;padding:5px 8px}
 .checkin-ok{margin:12px 16px 16px!important}.checkin-x2{margin-bottom:0!important;display:flex!important;align-items:center;justify-content:center;gap:6px}.checkin-x2 img{width:22px;height:22px;object-fit:contain}html:not(.skin98):not(.skinaqua) .checkin-x2{background:#fff!important;color:#ed328f!important;border:2px solid #f39cc6!important;box-shadow:0 3px 0 #f6c7dc!important;text-shadow:none!important}html.skin98 .checkin-x2{font-weight:400}html.skinaqua .checkin-x2{background:linear-gradient(180deg,#fff,#eef8ff)!important}.checkin-hint{margin:10px 16px 14px!important}
 html.skin98 .checkin-sheet .checkin-card{border:0!important;background:#c0c0c0!important;box-shadow:inset -2px -2px #000,inset 2px 2px #fff,inset -4px -4px #808080,inset 4px 4px #dfdfdf,4px 4px 0 rgba(0,0,0,.35)!important;padding:4px!important}
 html.skin98 .ck-bar{background:linear-gradient(90deg,#000080,#1084d0);border:0;margin-bottom:10px}
 html.skin98 .ck-bar .premium-title{text-shadow:none!important;font-family:inherit}
 html.skin98 .ck-x{border:0!important;background:#c0c0c0!important;color:#000!important;box-shadow:inset -1px -1px #000,inset 1px 1px #fff,inset -2px -2px #808080!important}
 html.skin98 .checkin-day,html.skin98 .checkin-gift{color:#000080!important}html.skin98 .checkin-sub,html.skin98 .checkin-hint{color:#333!important}
 html.skin98 .checkin-stamps i{border:0!important;border-radius:0!important;background:#fff!important;box-shadow:inset 1px 1px #808080,inset -1px -1px #fff,inset 2px 2px #000}
 html.skin98 .checkin-stamps i.on{background:#e8f0ff!important}html.skin98 .checkin-stamps i.big{background:#ffffe1!important}html.skin98 .checkin-stamps i.big s{color:#000080}
 html.skin98 .checkin-today{border:0!important;background:#fff!important;box-shadow:inset 1px 1px #808080,inset -1px -1px #fff!important}html.skin98 .checkin-today .ck-go{background:#000080}
 html.skin98 .checkin-ok{border-image:none!important;border:0!important;border-radius:0!important;background:#c0c0c0!important;color:#000!important;text-shadow:none!important;box-shadow:inset -2px -2px #000,inset 2px 2px #fff,inset -4px -4px #808080,inset 4px 4px #dfdfdf!important}
 html.skinaqua .checkin-sheet .checkin-card{border:1px solid rgba(40,120,190,.55)!important;border-radius:18px!important;background:linear-gradient(180deg,rgba(255,255,255,.97),rgba(226,244,255,.95))!important;box-shadow:0 10px 30px rgba(0,60,120,.3),inset 0 1px 0 #fff!important}
 html.skinaqua .ck-bar{background:linear-gradient(180deg,#bfe8ff 0%,#6cc3f2 50%,#3aa8ea 51%,#7fd3ff 100%);border-bottom:1px solid #2a86c8}
 html.skinaqua .ck-bar .premium-title{text-shadow:0 1px 1px rgba(0,60,120,.6)!important}
 html.skinaqua .ck-dots i{border-radius:50%;width:10px;height:10px;background:radial-gradient(circle at 35% 30%,#fff,#ff6b6b 60%)}html.skinaqua .ck-dots i:nth-child(2){background:radial-gradient(circle at 35% 30%,#fff,#ffc23b 60%)}html.skinaqua .ck-dots i:nth-child(3){background:radial-gradient(circle at 35% 30%,#fff,#3fcf5a 60%)}
 html.skinaqua .ck-x{border:1px solid #2a86c8!important;border-radius:50%!important;background:linear-gradient(#fff,#cfeeff)!important;color:#0b4f86!important;width:24px!important}
 html.skinaqua .checkin-day,html.skinaqua .checkin-gift{color:#0b4f86!important}html.skinaqua .checkin-sub,html.skinaqua .checkin-hint{color:#4a7a9c!important}
 html.skinaqua .checkin-stamps i{border:1.5px solid rgba(80,160,220,.5)!important;background:rgba(255,255,255,.8)!important;border-radius:50%!important}
 html.skinaqua .checkin-stamps i.on{background:radial-gradient(circle at 35% 30%,#fff,#cdeeff 70%)!important;border-color:#3aa8ea!important}
 html.skinaqua .checkin-stamps i.big{border-radius:18px!important;background:linear-gradient(#fff,#e2f5ff)!important;border-color:#3aa8ea!important}html.skinaqua .checkin-stamps i.big s{color:#1f8fdc}
 html.skinaqua .checkin-stamps i u{color:#7fb3d6}html.skinaqua .checkin-stamps i:not(.big) u{left:50%;top:7%;transform:translateX(-50%)}html.skinaqua .checkin-stamps i.big u{left:12px;top:6px}
 html.skinaqua .checkin-today{border:1px solid rgba(40,120,190,.4)!important;border-radius:14px!important;background:rgba(255,255,255,.85)!important;box-shadow:0 2px 6px rgba(0,60,120,.15)!important}html.skinaqua .checkin-today .ck-go{background:linear-gradient(#5cc4ff,#1f8fdc);border-radius:999px}
 html.skinaqua .checkin-ok{box-shadow:0 3px 8px rgba(0,60,120,.25)!important;border-image:none!important;border:1px solid #1f78c0!important;border-radius:999px!important;color:#fff!important;text-shadow:0 1px 1px rgba(0,60,120,.6)!important;background:linear-gradient(180deg,#9fdcff 0%,#4fb3ef 48%,#1f8fdc 52%,#5cc4ff 100%)!important}
 /* 11/15 사용자 '출첵도 CD 플레이어처럼'(아쿠아): 같은 제목 막대·도트 글씨·동그란 창 버튼·연한 알약 버튼 */
 html.skinaqua .checkin-sheet .checkin-card{border:0!important;border-radius:14px!important;background:linear-gradient(180deg,rgba(255,255,255,.98),rgba(232,246,255,.97))!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgba(30,110,180,.45),0 10px 24px rgba(0,60,120,.3)!important}
 html.skinaqua .ck-bar{background:linear-gradient(180deg,#bfe9ff 0%,#6fc6f5 48%,#3aa8ea 52%,#7ad2fa 100%)!important;border-bottom:0!important;border-radius:14px 14px 0 0;padding:7px 8px 7px 10px!important;margin-bottom:12px}
 html.skinaqua .ck-bar .premium-title{font:700 15px 'Galmuri11',ui-monospace,monospace!important;letter-spacing:1px;color:#fff!important;text-shadow:0 1px 1px rgba(0,50,100,.55)!important}
 html.skinaqua .ck-dots{width:22px;height:22px;flex:none;background:url(img/home98a/checkin.png) center/contain no-repeat;image-rendering:pixelated}html.skinaqua .ck-dots i{display:none!important}
 html.skinaqua .ck-x{width:22px!important;height:22px!important;border:0!important;border-radius:50%!important;background:radial-gradient(circle at 50% 30%,#fff,#cdeeff 55%,#6cbcf0)!important;box-shadow:0 0 0 1px #2f86c8!important;color:#0b4f8a!important;font:900 13px ui-monospace,monospace!important}
 html.skinaqua .checkin-day{font-family:'Galmuri11',ui-monospace,monospace!important;color:#0b4f8a!important}
 html.skinaqua .checkin-gift{font-family:'Galmuri11',ui-monospace,monospace!important;color:#0b4f8a!important}
 html.skinaqua .checkin-stamps i{border:0!important;background:rgba(255,255,255,.9)!important;box-shadow:inset 0 1px 2px rgba(0,60,120,.25),0 0 0 1px #6ab6e6!important}
 html.skinaqua .checkin-stamps i.on{background:linear-gradient(180deg,#fff 0%,#dff3ff 45%,#b5e1fb 50%,#d9f2ff 100%)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 1px #4a9fd8!important}
 html.skinaqua .checkin-stamps i.big{border-radius:18px!important;background:rgba(255,255,255,.9)!important;box-shadow:inset 0 1px 2px rgba(0,60,120,.25),0 0 0 1px #4a9fd8!important}html.skinaqua .checkin-stamps i.big s{font-family:'Galmuri11',ui-monospace,monospace;color:#1f6fb0}
 html.skinaqua .checkin-today{border:0!important;border-radius:14px!important;background:rgba(255,255,255,.9)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 1px rgba(30,110,180,.35)!important}
 html.skinaqua .checkin-today .ck-go{border-radius:999px;background:linear-gradient(180deg,#7fd0ff,#3aa8ea 50%,#1f8fd8 51%,#5cc6f7)!important;box-shadow:0 0 0 1px #1d74b8;font-family:'Galmuri11',ui-monospace,monospace}
 html.skinaqua .checkin-ok{min-height:0!important;height:50px!important;padding:0!important;border:0!important;border-radius:999px!important;background:linear-gradient(180deg,#fff 0%,#dff3ff 45%,#b5e1fb 50%,#d9f2ff 100%)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 1px #4a9fd8,0 2px 6px rgba(0,60,120,.2)!important;color:#0b4f8a!important;text-shadow:none!important;font:700 17px 'Galmuri11',ui-monospace,monospace!important}
 html.skinaqua .checkin-ok:active{background:linear-gradient(180deg,#7fd0ff,#3aa8ea 50%,#1f8fd8 51%,#5cc6f7)!important;color:#fff!important}
 html.skinaqua .checkin-sub,html.skinaqua .checkin-hint{color:#4a7a9c!important}
 html.skinaqua .checkin-sheet{background:rgba(8,48,110,.45)!important}
 html.skinaqua .checkin-stamps img{filter:hue-rotate(-128deg) saturate(1.15) brightness(1.04)}html.skin98 .checkin-stamps img{filter:hue-rotate(-110deg) saturate(1.4) brightness(.72)}html.skin98 .checkin-stamps i u{color:#808080!important}html.skin98 .checkin-today *:not(.ck-go):not(img){color:#000080!important}html.skin98 .checkin-today img{border-color:#808080!important}html.skin98 .checkin-stamps i.big{background:#fff!important} /* 11/15 아쿠아 세계엔 분홍 없이: 하트·선물 도장도 파랑 */
 html.skinaqua .checkin-today small{color:#1f8fdc!important}html.skinaqua .checkin-today b{color:#0b4f8a!important}html.skinaqua .checkin-today em{color:#4a7a9c!important}html.skinaqua .checkin-today img{border-color:#4a9fd8!important}
 `;document.head.appendChild(st);}
 const KEY='slime-checkin',DAYS=7;
 // 11/22 사용자 '출석에 광고말고 젤리주고': 7일째 '광고 없는 하루' 대신 날마다 젤리(숫자는 임시, 사용자가 정하면 바꾸기)
 const JELLY=[2,2,2,2,2,2,10];
 const day=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
 const today=()=>day(Date.now()),yesterday=()=>{const n=new Date();return day(new Date(n.getFullYear(),n.getMonth(),n.getDate()-1))}; // 앱을 켜 둔 채 자정이 지나도 그날 날짜로(서머타임 날도 정확히)
 let rec={};try{rec=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
 const P=()=>window.SlimePremium;
 const lockedPacks=()=>{const free=P()?.freePacks||new Set();return (window.CRAFT_PACKS||[]).filter(p=>!free.has(p.name))};
 // 오늘 이미 받은 선물은 앱을 다시 켜도 계속 열려 있게
 function apply(){
  if(rec.date!==today()||!P()?.unlock)return;
  const names=rec.gift==='*'?lockedPacks().map(p=>p.name):[rec.gift].filter(Boolean);
  names.forEach(n=>P().unlock('pack:'+n));
 }
 async function stamp(){
   const date = today();
   const next = await IslandLife.claimJelly(KEY, record => {
     if (record.date === date) return;
     const previous = Number.isSafeInteger(record.streak) && record.streak >= 0 ? record.streak : 0;
     const streak = (previous % DAYS) + 1;
     record.previousDouble = record.date && record.j && !record.x2 ? {date:record.date, j:record.j} : null;
     Object.assign(record, {date, streak, gift:'', n:record.n || 0, free:false, j:JELLY[streak-1], x2:false});
     return record.j;
   });
   if (next) rec = next;
   else try { rec = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
   return !!next;
 }
 function show(automatic=false){
  const premium=!!P()?.active,T=s=>window.I18N?.t?window.I18N.t(s):s;
  const d=document.createElement('div');d.className='premium-sheet checkin-sheet';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');
  if(automatic)d.dataset.homeNotice='checkin';
  try{window.SlimeHomeNotices?.mark?.('checkin')}catch(e){} /* 12/10 손님: 출석 창이 뜬 실행에는 '해 보기' 창을 건너뛰어요(home-promo.js) */
  const stamps=Array.from({length:DAYS},(_,i)=>`<i class="${i<rec.streak?'on':''}${i===DAYS-1?' big':''}${i===rec.streak-1?' new':''}"><u>${i+1}</u>${i<rec.streak?(i===DAYS-1?'<img src="img/emo/crown.png" alt="">':'<img class="hrt" src="img/emo/heart-big.png" alt="">'):i===DAYS-1?'<img class="gift" src="img/research/pix/ui/icon-jelly.webp" alt=""><s>+'+JELLY[DAYS-1]+'</s>':''}</i>`).join(''); // 11/15 하트 도장, 11/22 7번째 선물 = 젤리
  const left=DAYS-rec.streak;
  const giftLine=rec.j?T('젤리 {n}개를 받았어요!').replace('{n}',rec.j):T('도장 쾅!');
  const sub=left>0?T('{n}개 더 모으면 젤리 {m}개').replace('{n}',left).replace('{m}',JELLY[DAYS-1]):'';
  let td=null;try{td=window.SlimeToday?.item||null}catch(e){}
  d.innerHTML=`<div class="premium-card checkin-card"><div class="ck-bar"><span class="ck-dots"><i></i><i></i><i></i></span><h2 class="premium-title"></h2><button type="button" class="ck-x" aria-label="닫기">×</button></div><p class="checkin-day"></p><div class="checkin-stamps">${stamps}</div><p class="checkin-gift"></p><p class="checkin-sub"></p>${td?'<button type="button" class="checkin-today"><img alt=""><span><small></small><b></b><em></em></span></button>':''}<button type="button" class="premium-buy checkin-ok checkin-x2" hidden></button><button type="button" class="premium-buy checkin-ok"></button><p class="checkin-hint"></p></div>`;
  d.querySelector('.premium-title').textContent=T('출석 체크');
  {const K='도장 {n}개',K1=K+':one',t1=T(K1);d.querySelector('.checkin-day').textContent=(rec.streak===1&&t1!==K1?t1:T(K)).replace('{n}',rec.streak);} /* 1 stamp / 2 stamps: 단수꼴이 다른 언어는 ':one' 항목 */
  d.querySelector('.checkin-gift').textContent=giftLine;
  d.querySelector('.checkin-sub').textContent=sub;
  d.querySelector('.checkin-ok:not(.checkin-x2)').textContent=T('확인');
  /* 12/13 1.3.9 사용자 '강제 광고보다 스스로 고르는 보상형': 오늘 받은 젤리를 광고 한 번 보고 한 번 더(하루 한 번, 프리미엄·광고 없는 곳은 안 보여요) */
  {const x=d.querySelector('.checkin-x2');let can=false;try{can=!premium&&rec.j>0&&!rec.x2&&rec.date===today()&&!!window.slimeGiftAd&&!!window.slimeAdsAvailable?.()}catch(e){}
   if(can){const rewardDate=rec.date, amount=rec.j; x.hidden=false;x.innerHTML='<img src="img/research/pix/ui/icon-jelly.webp" alt=""><span></span>';x.querySelector('span').textContent=T('광고 보고 젤리 2배');x.addEventListener('click',async e=>{e.stopPropagation();if(x.disabled || rewardDate!==today())return;x.disabled=true;let r='none';try{r=await window.slimeGiftAd(true)}catch(err){}
    const next = r === 'open' && await IslandLife.claimJelly(KEY, record => {
      if (record.date === rewardDate && !record.x2 && record.j === amount) record.x2 = true;
      else if (record.previousDouble?.date === rewardDate && record.previousDouble.j === amount) record.previousDouble = null;
      else return;
      return amount;
    });
    if(next){rec=next;d.querySelector('.checkin-gift').textContent=T('젤리 {n}개를 받았어요!').replace('{n}',amount*2);x.remove()}else x.disabled=false})}}
  d.querySelector('.checkin-hint').remove(); // 앱에 설명 글 넣지 않기
  d.querySelector('.ck-x').addEventListener('click',()=>close());
  /* 12/07 닫기 ×가 26×24로 작아요 → 제목 줄 오른쪽 끝 56px 어디를 눌러도 닫혀요(모양은 그대로) */{const bar=d.querySelector('.ck-bar');if(bar)bar.addEventListener('click',e=>{if(e.target.closest('.ck-x'))return;const r=bar.getBoundingClientRect();if(e.clientX>r.right-56)close()})}
  const close=()=>{d.remove();document.removeEventListener('keydown',esc)},esc=e=>{if(e.key==='Escape')close()};
  if(td){const b=d.querySelector('.checkin-today');b.querySelector('img').src='img/thumb/'+td.img+'.jpg?v=1115';b.querySelector('small').textContent=T('오늘의 장난감');b.querySelector('b').textContent=T(td.name);b.querySelector('em').textContent=premium?T('놀러 가기'):T('오늘 하루 광고 없이 열려요');b.insertAdjacentHTML('beforeend','<strong class="ck-go"></strong>');b.querySelector('.ck-go').textContent=T('놀러 가기')+' ›';b.addEventListener('click',e=>{e.stopPropagation();close();setTimeout(()=>{try{window.SlimeToday.open()}catch(err){}},60)});} // 매일 선물: 오늘의 장난감으로 바로 가기
  d.addEventListener('click',e=>{if(e.target===d||(e.target.closest('.checkin-ok')&&!e.target.closest('.checkin-x2')))close()});document.addEventListener('keydown',esc);
  document.body.append(d);d.querySelector('.checkin-ok:not(.checkin-x2)').focus();
  try{window.Capacitor?.Plugins?.Haptics?.impact?.({style:'LIGHT'})}catch(e){}
 }
 // START를 누른 뒤 오늘 도장이 없으면 찍어요. 앱을 끄지 않고 다음 날 돌아오는 날이 더 많아서, 화면이 다시 보일 때와 켜 둔 채 자정이 지날 때도 봐요
 // (예전엔 START에서만 찍혀서 그런 날은 출석이 안 되고 연속 기록이 끊겼어요). 도장은 바로 찍고, 창은 장난감을 다 놀고 앱 화면으로 돌아왔을 때 띄워요
 let started=false,waiting=false,dayT=0;
 const covered=()=>document.hidden||document.body.classList.contains('ball-open')||window.__toyGalOpen?.()||document.querySelector('.premium-sheet:not([hidden]),.ko-confirm,.privacy-sheet,.sl-inv,.chal-dim,.hs-wdlg,dialog[open]')||window.SlimeHomeNotices?.busy?.(); /* 12/10 손님: 다른 창이 닫히고 6초 뒤에 */
 function showSoon(){
  if(!waiting)return;
  if(window.SlimeHomeNotices.active){
   window.SlimeHomeNotices.request('checkin',()=>{waiting=false;show(true)},0,showSoon);
   return;
  }
  if(covered()){setTimeout(showSoon,1500);return}
  waiting=false;show();
 }
 async function maybe(){if(!started)return;clearTimeout(dayT);const n=new Date();dayT=setTimeout(maybe,new Date(n.getFullYear(),n.getMonth(),n.getDate()+1,0,0,2)-n);if(!document.hidden&&await stamp()&&!waiting){waiting=true;setTimeout(showSoon,500)}}
 document.addEventListener('click',e=>{if(e.target.closest?.('.native-start-button')){started=true;setTimeout(maybe,300)}},true);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)maybe()});
 window.addEventListener('load',apply);
 window.SlimeCheckin={show:async()=>{if(window.SlimeHomeNotices.active&&waiting){window.SlimeHomeNotices.cancel('checkin');waiting=false}if(rec.date!==today()){await stamp();if(rec.date!==today())return;}if(!document.querySelector('.checkin-sheet'))show()},get streak(){return rec.streak||0}};
})();
