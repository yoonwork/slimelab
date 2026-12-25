(()=>{
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 // Small original bitmap alphabet drawn as vectors: crisp at every display size.
 const glyphs={A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01111'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['111','010','010','010','010','010','111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','11011','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Q:['01110','10001','10001','10001','10101','10010','01101'],X:['10001','10001','01010','00100','01010','10001','10001'],Z:['11111','00001','00010','00100','01000','10000','11111'],'+':['00000','00100','00100','11111','00100','00100','00000']};
 // 한국어 폰: 영어 도트 글씨 대신 한글 도트 글꼴(갈무리)로 한 줄만 써요. 'SLIME LAB' 로고만 영어로 둬요
 const KR=(window.I18N||{}).lang==='ko',KO={'RANK':'세계 랭킹','MY BEST':'내 기록','RADIO':'ASMR 라디오','MAKE SLIME':'슬라임 만들기','MAKE':'만들기','ADD CHARMS':'파츠 넣기','MY BOX':'내 보관함','TOYS':'장난감','GAMES':'게임','SLIME':'슬라임','PUTTY':'퍼티','CLEAR':'비우기','MILKY':'밀키','RAINBOW':'무지개','PLAY':'놀기','UNDO':'되돌리기','SAVE':'저장','RESET':'리셋',' + CHARMS':'+ 파츠','START GAME?':'게임 시작?','START':'시작','LOADING...':'불러오는 중...','READY':'준비 완료','JELLY':'젤리','BUTTER':'버터','CLOUD':'클라우드','CRUNCH':'크런치','GLITTER':'글리터','ICING':'아이싱','GLOW':'글로우','METAL':'메탈릭','MAKING SLIME':'슬라임 만드는 중','MIXING PARTS':'파츠 섞는 중','ADDING GLITTER':'반짝이 넣는 중','SQUISHING':'조물조물','POURING SLIME':'슬라임 붓는 중','MIXING GLITTER':'반짝이 섞는 중','ADDING CHARMS':'파츠 넣는 중','ALMOST READY':'거의 다 됐어요'};
 window.PixelLabel=(el,text)=>label(el,text);function label(el,text){if(!el)return;
  if(KR){let k=KO[text];const pct=!k&&/^(.+) (\d+%)$/.exec(text);if(pct&&KO[pct[1]])k=KO[pct[1]]+' '+pct[2];if(text==='CLEAR'&&el.closest('button[data-finish]'))k='투명';if(el.id==='clearColors')k='없음';if(text==='SLIME'&&el.closest('.native-game-button'))k='슬라임 만들기';if(k){el.setAttribute('aria-label',k);el.innerHTML='<span class="px-kr">'+k+'</span>';return}}
 let x=0,path='';for(const ch of text){const g=glyphs[ch];if(!g){x+=4;continue}g.forEach((row,y)=>[...row].forEach((v,c)=>{if(v==='1')path+=`M${x+c} ${y}h1v1h-1z`}));x+=g[0].length+1}el.setAttribute('aria-label',text);el.innerHTML=`<svg class="pixel-text" viewBox="0 0 ${Math.max(1,x-1)} 7" aria-hidden="true" focusable="false"><path fill="currentColor" d="${path}"/></svg>`}
 glyphs['?']=['01110','10001','00001','00010','00100','00000','00100'];
 glyphs['.']=['0','0','0','0','0','1','1'];
 // Digits, % and X for the loading progress line.
 Object.assign(glyphs,{0:['01110','10001','10011','10101','11001','10001','01110'],1:['00100','01100','00100','00100','00100','00100','01110'],2:['01110','10001','00001','00010','00100','01000','11111'],3:['11110','00001','00001','01110','00001','00001','11110'],4:['00010','00110','01010','10010','11111','00010','00010'],5:['11111','10000','11110','00001','00001','10001','01110'],6:['00110','01000','10000','11110','10001','10001','01110'],7:['11111','00001','00010','00100','01000','01000','01000'],8:['01110','10001','10001','01110','10001','10001','01110'],9:['01110','10001','10001','01111','00001','00010','01100'],'%':['11001','11010','00010','00100','01000','01011','10011'],X:['10001','10001','01010','00100','01010','10001','10001']});
 const heart=()=>'<svg class="pixel-heart" viewBox="0 0 16 15" aria-hidden="true" focusable="false"><path fill="#b62a79" d="M2 0h4v1h1v1h2V1h1V0h4v1h1v1h1v5h-1v2h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1V7H0V2h1V1h1z"/><path fill="currentColor" d="M2 2h4v1h1v1h2V3h1V2h4v1h1v4h-2v2h-2v2H9v2H7v-2H5V9H3V7H1V3h1z"/><path fill="#fff7fc" d="M3 2h3v1H4v2H2V3h1z"/><path fill="#fff7fc" opacity=".35" d="M11 3h2v2h1v2h-2v2h-2V7h1z"/></svg>';
 const sparkle=()=>'<svg viewBox="0 0 13 13" aria-hidden="true" focusable="false"><path fill="currentColor" d="M5 0h3v4h1v1h4v3H9v1H8v4H5V9H4V8H0V5h4V4h1z"/><path fill="#fff" d="M5 4h3v1h1v3H8v1H5V8H4V5h1z"/></svg>';
 const ornaments=()=>'<div class="native-ornaments" aria-hidden="true"><span class="ornament ornament-heart">'+heart()+'</span>'+[1,2,3,4,5].map(i=>'<span class="ornament ornament-star star-'+i+'">'+sparkle()+'</span>').join('')+'<i class="pixel-confetti confetti-one"></i><i class="pixel-confetti confetti-two"></i><i class="pixel-confetti confetti-three"></i></div>';
 const bar=()=>'<div class="pixel-window-bar" aria-hidden="true"><span class="window-hearts">'+heart()+heart()+heart()+'</span><span class="window-sparkle">'+sparkle()+'</span></div>';
 const brandWindow=()=>'<div class="native-brand-window">'+bar()+'<div class="native-brand-body"><span class="brand-twinkle">'+sparkle()+'</span><h1 class="native-brand-title"></h1><span class="brand-twinkle">'+sparkle()+'</span></div><span class="brand-corner-heart" aria-hidden="true">'+heart()+'</span></div>';
 const gameButton=(name,go,description)=>'<button type="button" class="native-game-button" data-go="'+go+'" aria-label="'+name+' — '+description+'"><span class="native-button-plinth" aria-hidden="true"></span><span class="native-button-face"><span class="native-button-label" data-label="'+name+'"></span></span></button>';
 const isAnd=window.Capacitor?.getPlatform?.()==='android';
 const ICO_RANK='<svg viewBox="0 0 24 22" aria-hidden="true"><path fill="currentColor" d="M6 2h12v7a6 6 0 0 1-12 0zM2 3h3v4a2 2 0 0 0 2 2H5a3 3 0 0 1-3-3zM19 3h3v3a3 3 0 0 1-3 3h-2a2 2 0 0 0 2-2zM10 15h4v3h3v3H7v-3h3z"/></svg>',ICO_RADIO='<svg viewBox="0 0 24 22" aria-hidden="true"><path fill="currentColor" d="M5 2l12 4-.6 1.8H21a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9.8a2 2 0 0 1 2-2h.4L4.4 6zM8 11a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM15 11h5v2h-5zM15 15h5v2h-5z"/></svg>';
 const miniTile=(go,name,ico)=>'<button type="button" class="mini-tile" data-go="'+go+'" aria-label="'+name+'">'+ico+'<span class="mt">'+name+'</span></button>';
 const home=$('.hero-copy');home.className='pixel-home native-pixel-home';home.innerHTML='<div class="native-home-scene has-duo">'+ornaments()+brandWindow()+'<div class="premium-crown" aria-label="PREMIUM">👑 PREMIUM</div><div class="native-home-buttons has-duo">'+gameButton('MAKE','makemenu','만들기')+gameButton('TOYS','toys','장난감')+gameButton('GAMES','games','게임')+'<div class="home-mini">'+miniTile('rank',isAnd?'BEST':'RANK',ICO_RANK)+miniTile('radio','RADIO',ICO_RADIO)+'</div>'+'</div></div>';
 label(home.querySelector('h1'),'SLIME LAB');home.querySelectorAll('[data-label]').forEach(el=>label(el,el.dataset.label));
 const version=document.createElement('small');version.className='app-version';version.textContent=(window.Capacitor?.getPlatform?.()==='android'?'v1.3.19':'v1.3.12');home.querySelector('.native-home-scene').append(version);
 // 개인정보처리방침: 홈 맨 아래에서 바로 열려요. 앱 안 사본(www/privacy.html)을 띄워서 인터넷 없이도 보여요.
 // 안드로이드(오프라인·수집 없음)와 아이폰(AdMob·인앱 구매)은 방침이 달라서 ?p= 로 그 플랫폼 부분만 보여 줘요.
 // 링크(a)라서 스크립트가 실패해도 privacy.html로 그대로 이동해요. 앱 단추 스타일(button:not(.art-hit))도 안 받아요.
 const privacyBtn=document.createElement('a');privacyBtn.href='privacy.html';privacyBtn.className='app-privacy-link';privacyBtn.textContent='개인정보처리방침';
 privacyBtn.onclick=ev=>{ev.preventDefault();
  const plat=window.Capacitor?.getPlatform?.(),p=plat==='android'||plat==='ios'?plat:'';
  const sheet=document.createElement('div');sheet.className='privacy-sheet';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','개인정보처리방침');
  sheet.innerHTML='<div class="privacy-sheet-box"><button type="button" class="privacy-sheet-close">닫기</button><iframe title="개인정보처리방침"></iframe></div>';
  sheet.querySelector('iframe').src='privacy.html'+(p?'?p='+p:'');
  const esc=e=>{if(e.key==='Escape')close()},close=()=>{sheet.remove();removeEventListener('keydown',esc);privacyBtn.focus()};
  sheet.querySelector('.privacy-sheet-close').onclick=close;sheet.addEventListener('click',e=>{if(e.target===sheet)close()});addEventListener('keydown',esc);
  document.body.append(sheet);sheet.querySelector('.privacy-sheet-close').focus();
 };
 home.querySelector('.native-home-scene').append(privacyBtn);
 all('.head .eyebrow').forEach(e=>e.hidden=true);
 label($('[data-view="make"] h2'),'MAKE SLIME');label($('[data-view="decorate"] h2'),'ADD CHARMS');label($('[data-view="shelf"] h2'),'MY BOX');
 all('.step').forEach(e=>{if(!e.id)e.hidden=true});
 const back=$('.app-back');back.setAttribute('aria-label','HOME');$('.brand').textContent='SLIME LAB';
 label($('button[data-material="slime"]'),'SLIME');label($('button[data-material="putty"]'),'PUTTY');label($('button[data-finish="clear"]'),'CLEAR');label($('button[data-finish="milky"]'),'MILKY');
 const panel=$('.material-panel');all('.material-panel h3').forEach((e,i)=>{e.textContent=(KR?['바탕','마무리','색']:['BASE','FINISH','COLOR'])[i]||(KR?'색':'COLOR')});panel.querySelector('h3').hidden=true;
 all('.material-panel p').forEach(e=>e.hidden=true);
 const colors={'빨강':'RED','주황':'ORANGE','노랑':'YELLOW','초록':'GREEN','파랑':'BLUE','남색':'INDIGO','보라':'PURPLE','분홍':'PINK','복숭아':'PEACH','라벤더':'LAVENDER','민트':'MINT','크림':'CREAM','하늘':'SKY','내 색':'MY COLOR'};all('[data-pigment]').forEach(b=>{const n=b.dataset.name||b.getAttribute('aria-label');if(n&&colors[n])b.lastChild.textContent=KR?n:colors[n]}); // 칸 이름으로 찾아요(번호로 찾으면 파스텔·내 색 칸 이름이 비었어요)
 label($('#clearColors'),'CLEAR');label($('#rainbowColors'),'RAINBOW');$('.color-strength').firstChild.textContent=KR?'진하기 ':'TINT ';
 label($('.builder-footer button'),'ADD CHARMS');label($('.mixbar .primary'),'PLAY');label($('#clearParts'),'CLEAR');label($('#undoPour'),'UNDO');label($('#saveSlime'),'SAVE');label($('#resetSlime'),'RESET');
 label($('.play-tools button:nth-child(2)'),' + CHARMS');
 $('.pour-amount').firstChild.textContent=KR?'개수 ':'ADD ';$('.part-category-label').firstChild.textContent=KR?'파츠 ':'CHARMS ';$('.part-size-control legend').firstChild.textContent=KR?'크기 ':'SIZE ';
 const parts=$('#parts'),sizes=$('.part-size-control'),pour=$('.pour-amount'),category=$('.part-category-label');parts.after(sizes);sizes.after(pour);
 // CHARMS: 직접 만든 파츠(패키지 시트)만 보여요. 맨 앞 '패키지'는 카드(시트 한 장 = 패키지 하나, 누르면 전부 쏟아짐),
 // 그 뒤로 패키지마다 낱개 파츠를 골라 넣을 수 있어요. AI로 만든 파츠·기본 그림 파츠는 목록에서 뺐어요(저장한 슬라임에 붙은 건 그대로).
 {const select=$('#partCategory'),packs=window.CRAFT_PACKS||[],members=new Set(packs.flatMap(p=>p.ids)),option=document.createElement('option');
  [...select.options].forEach(o=>o.remove());
  option.value='패키지';option.textContent=packs.length?'패키지 · '+packs.length:'패키지';select.append(option);
  packs.forEach(p=>{const o=document.createElement('option');o.value=p.category;o.textContent=p.name.replace(/ 패키지$/,'')+' · '+p.ids.length;select.append(o)});
  select.value='패키지';
  const shelf=document.createElement('div');shelf.className='pack-shelf';shelf.hidden=true;parts.before(shelf);
  if(!packs.length){const empty=document.createElement('p');empty.className='pack-empty';empty.textContent='패키지는 준비 중이에요';shelf.append(empty)}
  let lastGroup='';
  packs.forEach(pack=>{if(pack.group&&pack.group!==lastGroup){lastGroup=pack.group;const h=document.createElement('h4');h.className='pack-group';h.textContent=pack.group;shelf.append(h)}const b=document.createElement('button'),img=document.createElement('img'),name=document.createElement('b'),count=document.createElement('small');b.type='button';b.className='pack-card';b.dataset.pack=pack.name;img.alt='';img.decoding='async';img.loading='lazy';img.src=pack.thumb;name.textContent=pack.name;count.textContent=pack.ids.length+'개';b.append(img,name,count);b.onclick=()=>window.slimePourPack?.(pack.ids,pack.name);shelf.append(b)});
  const sync=()=>{const inPack=select.value==='패키지';shelf.hidden=!inPack;parts.hidden=inPack;all('#parts .part').forEach(p=>{p.hidden=!members.has(p.dataset.part)||p.dataset.category!==select.value})};
  select.addEventListener('change',sync);sync()}
 const makeCanvas=$('#makeStage canvas');makeCanvas.setAttribute('aria-label','Slime base preview');all('#makeStage .stage-label,#makeStage .hint').forEach(e=>e.remove());
 const intro=document.createElement('div');intro.className='pixel-intro native-pixel-intro';intro.setAttribute('role','dialog');intro.setAttribute('aria-modal','true');intro.setAttribute('aria-label','SLIME LAB');intro.innerHTML='<div class="native-start-scene">'+ornaments()+brandWindow()+'<div class="native-start-window">'+bar()+'<div class="native-start-content"><h2 class="start-question"></h2><button type="button" class="native-game-button native-start-button" aria-label="START — 시작하기" disabled><span class="native-button-plinth" aria-hidden="true"></span><span class="native-button-face">'+heart()+'<span class="start-word"></span></span></button><div class="native-boot-progress" role="status"><span class="native-boot-track"><i></i></span><span class="boot-status"></span></div></div></div></div>';
 label(intro.querySelector('h1'),'SLIME LAB');label(intro.querySelector('.start-question'),'START GAME?');label(intro.querySelector('.start-word'),'START');label(intro.querySelector('.boot-status'),'LOADING...');
 intro.style.visibility='hidden'; /* 11/20 사용자 '시작 버튼 빼기': START 화면은 안 보이고 스킨색 로고 로딩(#appBoot)만 보이다가 준비되면 바로 홈 */document.body.append(intro);$('.shell').inert=true;document.body.classList.add('booting');
 // 한국어 사용자: 영어 도트 글씨 밑에 작은 한글 이름을 달아요(영어를 못 읽는 어린 친구도 알아보게)

 document.addEventListener('keydown',e=>{if(e.key==='Tab')document.body.classList.add('keyboard-nav')});
 document.addEventListener('pointerdown',()=>document.body.classList.remove('keyboard-nav'),{passive:true});
 const start=intro.querySelector('button');
 // Real progress while the charm sheets are cut: the bar fills and the line tells what is happening.
 const bootFill=intro.querySelector('.native-boot-track i'),bootStatus=intro.querySelector('.boot-status');let bootShown=-1,bootDone=false;
 document.addEventListener('craftprogress',()=>{if(bootDone)return;const pct=Math.round((window.craftProgress||0)*100);if(pct===bootShown)return;bootShown=pct;
  bootFill.style.animation='none';bootFill.style.transform='none';bootFill.style.width=Math.max(4,pct)+'%';
  label(bootStatus,(pct<25?'POURING SLIME':pct<50?'MIXING GLITTER':pct<75?'ADDING CHARMS':'ALMOST READY')+' '+pct+'%')});
 Promise.race([Promise.allSettled([window.craftReady]),new Promise(r=>setTimeout(r,8000))]).then(()=>{bootDone=true;bootFill.style.cssText='';start.disabled=false;intro.classList.add('ready');label(bootStatus,'READY');setTimeout(()=>{start.click(); /* 11/20 진짜 click으로(출석 도장 등 START 클릭을 기다리는 곳이 있어요) */const b=document.getElementById('appBoot');document.body.classList.remove('ui-loading');if(b){b.style.transition='opacity .25s';b.style.opacity='0';setTimeout(()=>b.remove(),260)}},350)});
 start.onclick=()=>{if(start.disabled)return;start.disabled=true;document.dispatchEvent(new Event('slimestart'));intro.classList.add('leaving');$('.shell').inert=false;document.body.classList.remove('booting');setTimeout(()=>{intro.remove();if(document.body.classList.contains('keyboard-nav'))home.querySelector('button').focus();window.resizeAll()},180)};
 window.resizeAll();
 /* 11/20 #appBoot은 준비 끝나고 홈으로 넘어갈 때 지워요(위) */
})();

// 첫 화면 배경에 작은 픽셀 하트가 천천히 떠오르게 해요.
(function(){
  const colors=['#ff8fc8','#f06aa8','#c9a6ff','#ffb3d9','#ff6fb0'];
  const svg='<svg viewBox="0 0 16 15" aria-hidden="true"><path fill="#b62a79" d="M2 0h4v1h1v1h2V1h1V0h4v1h1v1h1v5h-1v2h-2v2h-2v2H9v2H7v-2H5v-2H3V9H1V7H0V2h1V1h1z"/><path fill="currentColor" d="M2 2h4v1h1v1h2V3h1V2h4v1h1v4h-2v2h-2v2H9v2H7v-2H5V9H3V7H1V3h1z"/><path fill="#fff7fc" d="M3 2h3v1H4v2H2V3h1z"/></svg>';
  document.querySelectorAll('.native-ornaments').forEach(box=>{
    for(let i=0;i<8;i++){
      const h=document.createElement('span');h.className='kk-rise';h.innerHTML=svg;
      h.style.setProperty('--x',(6+i*12+Math.random()*6)+'%');h.style.setProperty('--s',(12+Math.random()*16)+'px');
      h.style.setProperty('--c',colors[i%colors.length]);h.style.setProperty('--d',(7+Math.random()*5)+'s');
      h.style.setProperty('--delay',(-Math.random()*10)+'s');h.style.setProperty('--sway',(Math.random()*40-20)+'px');
      box.appendChild(h);
    }
  });
})();
