// 12/13 아스트라: 작업 중인 스티커는 손을 놓아야 원본 시트·케이스 상태에 반영된다.
(() => {
  'use strict';
  const A=PhonecaseArt, {W,H,PAD}=A, $=id=>document.getElementById(id);
  const KEY='slime-phonecase-work-v1', initialAngle=0;
  const field=$('field'),scene=$('scene'),held=$('held'),g=scene.getContext('2d'),hg=held.getContext('2d');
  const sizeBar=$('sizeBar'),sizeInput=sizeBar.querySelector('input');
  const T=s=>window.I18N?.t?.(s)||s, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const hasIndex=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
  // Keep the original four pages in order so saved peel masks still match their slots.
  const picnicPages=[
    [0,1,2,3,4,5,8,6,7,13,12,18],
    [6,7,8,9,10,11,12,15,16,20,3,17],
    [12,13,14,15,16,17,6,7,11,19,2,23],
    [18,19,20,21,22,23,0,13,8,16,17,11]
  ];
  const groups=['피크닉','리본과 보석','정원과 바다','디저트와 음료','투명 젤리','큐빅',...A.extraSheets.map(s=>s.label)];
  const {firstStone,isStone}=A;
  const isPave=type=>type>=firstStone+12&&type<firstStone+24;
  let brushEnabled=true,brushType=firstStone+1;
  const hiddenSheet=s=>!!A.extraSheets[s-6]?.hidden;
  // 12/16 숨긴 칸(글자·기호 시트의 숫자): 쪽·칸 번호는 그대로 두고(저장된 used 비트가 안 밀리게) 시트에 안 보이고 꽉 채우기에도 안 써요
  const skipped=(sheet,type)=>!!A.extraSheets[sheet-6]?.skip?.includes(type-A.starts[sheet]);
  const pages=groups.flatMap((_,sheet)=>{
    const first=A.starts[sheet],count=A.counts[sheet];
    const rows=sheet===0?picnicPages:Array.from({length:Math.ceil(count/12)},(_,p)=>Array.from({length:Math.min(12,count-p*12)},(_,i)=>first+p*12+i));
    return rows.map((types,i)=>({sheet,types,number:i+1,total:rows.length}));
  });
  const C=PhonecaseCream,cream=C.create(),partsSheet=A.firstDecoden/24;
  let pipeOn=false,creamTip=0,creamColor=0,erasing=false;
  const visibleMask=n=>pages[n].types.reduce((m,t,i)=>skipped(pages[n].sheet,t)?m:m|1<<i,0); // 시트에 보이는 칸 비트
  const blank=()=>({color:0,finish:1,page:0,used:pages.map(()=>0),angle:initialAngle,stickers:[],cream:[]});
  function unpack(value){
    const v=value||{},s=blank();
    for(const [key,max] of [['color',6],['finish',3],['page',pages.length]])if(hasIndex(v[key],max))s[key]=v[key];
    if(hiddenSheet(pages[s.page].sheet))s.page=pages.findIndex(p=>p.sheet===pages[s.page].sheet-1);
    /* 12/14 케이스는 항상 똑바로 */
    if(Array.isArray(v.used))s.used=s.used.map((_,i)=>hasIndex(v.used[i],4096)?v.used[i]:0);
    s.used=s.used.map((u,i)=>{const f=visibleMask(i);return f&&(u&f)===f?u&~f:u;}); // 보이는 칸을 다 쓴 채 저장된 쪽은 새로 채워요(숫자 칸을 숨긴 뒤 옛 저장본)
    if(Array.isArray(v.stickers))s.stickers=v.stickers.filter(p=>p&&hasIndex(p.type,A.tiles.length)&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.angle)&&p.x>=0&&p.x<=W&&p.y>=0&&p.y<=H).map(({type,x,y,angle,k,fromFill})=>({type,x,y,angle,k:Number.isFinite(k)?clamp(k,+sizeInput.min,+sizeInput.max):1,...(fromFill===true?{fromFill:true}:{})}));
    s.cream=C.unpack(v.cream);
    return s;
  }
  let state=blank();
  try{state=unpack(JSON.parse(localStorage.getItem(KEY)));}catch{}
  cream.reset(state.cream);
  function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch{signalError($('camera'));}}
  function signalError(btn){btn.animate([{opacity:.25},{opacity:1},{opacity:.25},{opacity:1}],{duration:550});btn.setAttribute('aria-label',T('저장하지 못했어요'));}
  const icons={
    pipe:'<path d="m3 21 2-6 4 4-6 2Zm3-8c1-4 4-10 8-9l5 5c0 4-5 7-8 9zM15 4l4-2-1 3 4-1-2 4M9 12l4-5"/>',
    border:'<rect x="5" y="2" width="14" height="20" rx="4" stroke-dasharray="1.5 3"/><rect x="8" y="5" width="4" height="5" rx="1.5"/>',
    camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
    album:'<path d="M3 7h7l2 2h9v11H3z"/><path d="M5 7V4h13v5"/>',
    clear:'<path d="m4 14 9-10 7 6-9 10H8zM8 10l7 6M11 20h10"/>',
    bin:'<path d="M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7"/>',
    fill:'<rect x="3" y="3" width="7" height="7" rx="2"/><circle cx="17" cy="6.5" r="3.5"/><circle cx="6.5" cy="17" r="3.5"/><path d="m17 12 5 5-5 5-5-5z"/>',
    undo:'<path d="m9 4-6 6 6 5M4 10h10a6 6 0 0 1 0 12" transform="translate(0 -1)"/>',
    check:'<path d="m4 12 5 5L20 6"/>'
  };
  const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true">'+icons[k]+'</svg>';
  PixelIcons.apply($('home'),'home');SlimeSound.button($('sound'));
  for(const k of ['camera','album','clear','bin'])$(k).innerHTML=icon(k);
  for(const el of document.querySelectorAll('[aria-label]'))el.setAttribute('aria-label',T(el.getAttribute('aria-label')));
  $('cancel').textContent=T('취소');$('erase').textContent=T('모두 지우기');
  let audio=null,lastHap=0;
  function wakeAudio(){
    if(!SlimeSound.on())return;
    try{
      audio||=new (window.AudioContext||window.webkitAudioContext)();
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{}
  }
  function sound(kind){
    if(!SlimeSound.on())return;
    try{
      wakeAudio();if(!audio)return;
      const start=audio.currentTime+.004,rand=.89+Math.random()*.22;
      const peel=kind==='peel',place=kind==='place',duration=(peel?.16:place?.11:.09)*rand;
      const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate), channel=buf.getChannelData(0);
      let last=0,phase=0;
      for(let i=0;i<channel.length;i++){
        const t=i/channel.length,noise=Math.random()*2-1;
        last=.55*last+.45*noise;
        phase+=Math.PI*2*(peel?950:place?285-195*t:360-145*Math.sin(Math.PI*t))*rand/audio.sampleRate;
        const wave=peel?(.72*(noise-last)+.2*last)*(.16+.84*Math.pow(Math.abs(Math.sin(t*30*rand+t*t*37)),5)):(Math.sin(phase)*.72+last*(place?.9:.22));
        channel[i]=wave*Math.min(1,t*(peel?18:80))*Math.pow(1-t,peel?1.2:2.8)*(peel?.19:place?.14:.068);
      }
      const node=audio.createBufferSource();node.buffer=buf;node.connect(audio.destination);node.onended=()=>node.disconnect();node.start(start);
    }catch{}
  }
  function feel(kind){
    sound(kind);const t=performance.now();if(t-lastHap<35)return;lastHap=t;
    try{const c=parent.Capacitor;if(c?.isNativePlatform?.())c.Plugins.Haptics?.impact({style:'LIGHT'}).catch(()=>{});}catch{}
  }

  const names=[
    '주먹밥','계란 프라이','식빵','팬케이크','크루아상','새우튀김','딸기','체리','아보카도','레몬','브로콜리','복숭아','딸기 케이크','마카롱','멜론 소다','푸딩','도넛','우유','토끼','곰','고양이','개구리','강아지','오리',
    '분홍 리본','분홍 하트','노란 별','진주','하늘빛 보석','무지개 구름','보라 나비','파란 리본 배지','누빔 하트','물방울 보석','리본 달','민트 구슬꽃',
    '하트 자물쇠','파란 보석','금빛 방울','비눗방울','하트 편지','바람개비','손거울','분홍 구슬꽃','음표','웃는 해','진주 팔찌','하늘빛 구름',
    '데이지','튤립','물망초','해바라기','팬지','양귀비','몬스테라 잎','새싹','네잎클로버','점박이 버섯','도토리','수련',
    '가리비','소라','불가사리','청록 물고기','해파리','꽃게','고래','해마','바다거북','문어','산호','파도',
    '버블티','딸기 아이스크림','초코칩 쿠키','젤리곰','줄무늬 사탕','블루베리 아이스바','민트 초콜릿','하트 와플','롤리팝','코코아','멜론 소다 병','마시멜로',
    '캐러멜 팝콘','포도 젤리','초콜릿 딸기','프레첼','샌드 비스킷','파란 슬러시','오렌지 플로트','에클레어','말차 아이스크림','떡꼬치','체리 파이','웨이퍼 롤',
    '연보라 리본','우유빛 곰','하늘빛 토끼 얼굴','우유빛 구름','연분홍 하트','유리 물방울','투명 별','고양이 발바닥','진주 데이지','유리 나비','물방울 구슬','연분홍 리본',
    '맑은 곰 얼굴','하늘빛 토끼','겹하트','노란 초승달 날개','유리 클로버','연분홍 튤립','우유빛 고양이','유리 조개','보랏빛 리본','연분홍 벚꽃','진주꽃','유리 하트 보석',
    ...['큐빅','작은 큐빅'].flatMap(size=>['투명','연분홍','진분홍','연보라','AB 오로라','루비'].map(color=>color+' '+size)),
    '은빛 큐빅 하트','분홍 큐빅 하트','진분홍 큐빅 하트','보라 큐빅 하트','은빛 큐빅 리본','진분홍 큐빅 리본',
    '보라 큐빅 리본','긴 분홍 큐빅 리본','은빛 큐빅 왕관','루비 큐빅 왕관','보라 큐빅 왕관','오로라 큐빅 왕관',
    ...A.extraSheets.flatMap(s=>s.names)
  ];
  const swatches=['노랑','분홍','하늘','민트','라벤더','크림'];
  const finishes=['반짝이 투명','클리어','펄'];
  const surfaces=['repeating-conic-gradient(#ddd9e1 0% 25%,#fffced 0% 50%) 0 0/3px 3px','linear-gradient(125deg,transparent 30%,#fffd 34%,transparent 49%),repeating-conic-gradient(#d3aba46b 0% 25%,#f4e7da 0% 50%) 0 0/9px 9px','linear-gradient(125deg,#dbbcd7,#fceadb,#c6e2df,#fae3f5)'];
  function swatchRow(id,values,labels,key){
    values.forEach((paint,i)=>{
      const b=document.createElement('button');b.className='swatch';b.setAttribute('aria-label',T(labels[i]));b.style.setProperty('--paint',paint);b.append(document.createElement('span'));
      b.onclick=()=>{if(operation)return;state[key]=i;updatePalette();base=null;save();redraw();};$(id).append(b);
    });
  }
  swatchRow('colors',A.colors.map(c=>'linear-gradient(140deg,#fff5,transparent 75%),'+c),swatches,'color');
  swatchRow('finishes',surfaces,finishes,'finish');
  function updatePalette(){
    for(const [id,key] of [['colors','color'],['finishes','finish']])Array.from($(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',i===state[key]));
  }
  function sprite(type){
    const span=document.createElement('span');span.className='sprite';
    const {image,col,row}=A.tiles[type];
    span.style.setProperty('--sheet','url("'+image.getAttribute('src')+'")');
    const rows=A.tiles[type].rows||4;
    if(rows!==4)span.style.setProperty('--bs','600% '+rows*100+'%');
    span.style.setProperty('--pos',(col*20)+'% '+(row*100/(rows-1))+'%');return span;
  }
  const typeAt=(page,slot)=>pages[page].types[slot];
  const tabStrip=$('tabs');
  let tabDrag=null,suppressTabClick=false;
  tabStrip.addEventListener('pointerdown',e=>{
    suppressTabClick=false;
    if(e.pointerType==='mouse'&&e.button===0)tabDrag={id:e.pointerId,x:e.clientX,left:tabStrip.scrollLeft};
  });
  tabStrip.addEventListener('pointermove',e=>{
    if(!tabDrag||tabDrag.id!==e.pointerId||!e.buttons)return;
    const dx=e.clientX-tabDrag.x;
    if(Math.abs(dx)>5){
      tabStrip.setPointerCapture(e.pointerId);suppressTabClick=true;
      tabStrip.scrollLeft=tabDrag.left-dx;
    }
  });
  window.addEventListener('pointerup',()=>{tabDrag=null;});
  tabStrip.addEventListener('pointercancel',()=>{tabDrag=null;});
  tabStrip.addEventListener('click',e=>{
    if(suppressTabClick&&e.detail){e.stopPropagation();suppressTabClick=false;}
  },true);
  groups.forEach((name,i)=>{
    const first=pages.findIndex(p=>p.sheet===i);
    const b=document.createElement('button');b.className='tab';b.setAttribute('aria-label',T(name));b.style.setProperty('--tab',A.extraSheets[i-6]?.tint||['#f6d995','#ecc2bd','#c8ddcb','#d5cbe4','#d0dee4','#e5b1ca'][i%6]);b.dataset.type=typeAt(first,0);b.append(sprite(typeAt(first,0)));if(A.extraSheets[i-6]?.hidden)b.hidden=true;b.onclick=()=>{if(!operation)turnPage(first);};$('tabs').append(b);
  });
  function drawSheet(){
    const page=pages[state.page];
    $('brush').hidden=!isStone(page.types[0]);
    $('brush').setAttribute('aria-pressed',brushEnabled);
    const tabs=tabStrip;
    Array.from(tabs.children).forEach((b,i)=>b.setAttribute('aria-pressed',page.sheet===i));
    const selected=tabs.children[page.sheet];
    if(selected.offsetLeft<tabs.scrollLeft)tabs.scrollLeft=selected.offsetLeft-6;
    else if(selected.offsetLeft+selected.offsetWidth>tabs.scrollLeft+tabs.clientWidth)
      tabs.scrollLeft=selected.offsetLeft+selected.offsetWidth-tabs.clientWidth+6;
    $('counter').textContent=page.number+' / '+page.total;$('slots').replaceChildren();
    for(let i=0;i<12;i++){
      if(i>=page.types.length||skipped(page.sheet,page.types[i])||!A.sheetOk(page.sheet)){ /* 못 불러온 시트는 서랍 칸을 비워서 안 보이는 스티커를 못 집게 */const gap=document.createElement('i');gap.className='slot';gap.style.visibility='hidden';$('slots').append(gap);continue;}
      const b=document.createElement('button'),type=typeAt(state.page,i);
      b.className='slot';b.dataset.slot=i;b.setAttribute('aria-label',T(names[type]));b.setAttribute('data-no-onetap','');b.style.setProperty('--tilt',([-7,3,-3,5,-4,6][(i+state.page)%6])+'deg');b.append(sprite(type));$('slots').append(b);
      if(isStone(type)){
        b.classList.toggle('pin-stone',type>=firstStone+6);
        b.onclick=()=>{if(brushEnabled&&!operation){brushType=type;markSlots();}};
      }
    }
    markSlots();
  }
  function markSlots(){
    updateFillButton();
    for(const b of $('slots').children){
      if(!b.dataset.slot)continue;
      const i=+b.dataset.slot,type=typeAt(state.page,i);
      const swatch=brushEnabled&&isStone(type);
      if(swatch)b.setAttribute('aria-pressed',type===brushType);
      else b.removeAttribute('aria-pressed');
      const empty=!swatch&&(!!(state.used[state.page]&(1<<i))||(operation?.kind==='sheet'&&operation.peeled&&operation.slot===i));
      b.classList.toggle('empty',empty);b.setAttribute('aria-disabled',empty);
    }
  }
  // 숨긴 숫자 탭·못 불러온 시트(A.sheetOk)는 넘어가요. 한 바퀴 돌아도 없으면 그대로
  const usable=n=>!hiddenSheet(pages[n].sheet)&&A.sheetOk(pages[n].sheet);
  function okPage(n,dir=1){n=(n+pages.length)%pages.length;for(let k=0;k<pages.length;k++){if(usable(n))return n;n=(n+dir+pages.length)%pages.length;}return -1;}
  function turnPage(n,dir=1){
    n=okPage(n,dir);if(n<0)return; // 쓸 수 있는 쪽이 하나도 없으면 안 넘겨요
    state.page=n;
    if(pipeOn&&pages[state.page].sheet!==partsSheet)setPiping(false);
    drawSheet();save();
    $('slots').animate([{opacity:.45,transform:'translateX(5px)'},{opacity:1,transform:'none'}],{duration:150});
  }
  $('prev').onclick=()=>{if(!operation)turnPage(state.page-1,-1);};$('next').onclick=()=>{if(!operation)turnPage(state.page+1);};
  $('brush').onclick=()=>{if(!operation){brushEnabled=!brushEnabled;pickSize(null);drawSheet();}};

  $('pipe').innerHTML=icon('pipe');$('creamBorder').innerHTML=icon('border');$('creamErase').innerHTML=icon('clear');
  function creamOption(row,label,choose){
    const b=document.createElement('button');b.setAttribute('aria-label',T(label));
    b.onclick=()=>{if(!operation){choose();updateCreamTools();redraw();}};
    $(row).append(b);return b;
  }
  C.tips.forEach((name,i)=>{
    const b=creamOption('creamTips',name,()=>{creamTip=i;erasing=false;});
    b.append(A.canvas(64,64));
  });
  ['흰 크림','분홍 크림','딸기우유 크림','노랑 크림','빨강 크림','초코 크림','민트 크림','라벤더 크림'].forEach((name,i)=>{
    const b=creamOption('creamColors',name,()=>{creamColor=i;erasing=false;});
    b.style.setProperty('--cream',C.colors[i]);b.append(document.createElement('span'));
  });
  function updateCreamTools(){
    $('creamTools').hidden=!pipeOn;$('pipe').setAttribute('aria-pressed',pipeOn);
    $('creamErase').setAttribute('aria-pressed',erasing);
    Array.from($('creamTips').children).forEach((b,i)=>{
      b.setAttribute('aria-pressed',!erasing&&i===creamTip);
      const ctx=b.firstChild.getContext('2d');ctx.clearRect(0,0,64,64);ctx.drawImage(C.tipImage(i,creamColor),0,0,64,64);
    });
    Array.from($('creamColors').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===creamColor));
  }
  function setPiping(on){
    pipeOn=on;erasing=false;pickSize(null);updateCreamTools();measure();
  }
  $('pipe').onclick=()=>{
    if(!ready||operation)return;
    if(!pipeOn&&pages[state.page].sheet!==partsSheet)turnPage(pages.findIndex(p=>p.sheet===partsSheet));
    setPiping(!pipeOn);
  };
  $('creamErase').onclick=()=>{if(!operation){erasing=!erasing;updateCreamTools();redraw();}};
  $('creamBorder').onclick=()=>{
    if(!ready||operation)return;
    state.cream.push(...cream.border(creamTip,creamColor));erasing=false;
    layer=null;updateCreamTools();save();redraw();
  };

  let frame=0,base=null,layer=null,operation=null,press=null,bounce=null,ready=false;
  let view={x:0,y:0,scale:1,w:0,h:0},heldDirty=false;
  const points=new Map();
  function redraw(){if(!frame)frame=requestAnimationFrame(paint);}
  function measure(){
    const r=field.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2.5);
    for(const [cv,w,h] of [[scene,r.width,r.height],[held,innerWidth,innerHeight]]){
      cv.width=Math.max(1,Math.round(w*dpr));cv.height=Math.max(1,Math.round(h*dpr));cv.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
    }
    view={x:r.width*.485,y:r.height*.485,scale:1,w:r.width,h:r.height,left:r.left,top:r.top};fit();redraw();
  }
  function fit(){
    const c=Math.abs(Math.cos(state.angle)),s=Math.abs(Math.sin(state.angle));
    view.scale=Math.min((view.w-17)/(W*c+H*s+16),(view.h-14)/(H*c+W*s+12),A.RES>2?2.6:1.4); // 아이패드는 케이스가 화면을 꽉 채워요
  }
  function local(x,y){
    const u=(x-view.left-view.x)/view.scale,v=(y-view.top-view.y)/view.scale,c=Math.cos(state.angle),s=Math.sin(state.angle);
    return {x:W/2+c*u+s*v,y:H/2-s*u+c*v};
  }
  function screen(x,y){
    const c=Math.cos(state.angle),s=Math.sin(state.angle),u=x-W/2,v=y-H/2;
    return {x:view.left+view.x+view.scale*(c*u-s*v),y:view.top+view.y+view.scale*(s*u+c*v)};
  }
  function body(g){
    if(!base)base=A.casing(state.color,state.finish);
    g.drawImage(base,-PAD,-PAD,W+2*PAD,H+2*PAD);
    if(state.cream.length||operation?.kind==='cream')g.drawImage(cream.surface,0,0,W,H);
  }
  function drawSticker(ctx,s,sx=1,sy=1){
    const seated=s.type>=A.firstDecoden&&s.type<A.firstDecoden+24&&state.cream.length&&cream.hasCream(s.x,s.y);
    A.sticker(ctx,s,sx,sy,seated);
  }
  function decals(){
    if(layer)return layer;
    layer=A.canvas(W*A.RES,H*A.RES);const ctx=layer.getContext('2d');ctx.scale(A.RES,A.RES);
    for(const s of state.stickers){if(s!==press&&s!==bounce?.item&&s!==operation?.item)drawSticker(ctx,s);}
    return layer;
  }
  function paint(now){
    frame=0;g.clearRect(0,0,view.w,view.h);
    if(!ready)return;
    // The tool rests on the cloth with the tip beside the case.
    if(!operation?.peeled&&operation?.kind!=='cream'){
      const edge=screen(W,H*.38),sc=Math.min(view.scale*.9,1.1);
      g.save();g.shadowColor='#795f5347';g.shadowBlur=4;g.shadowOffsetX=2;g.shadowOffsetY=4;
      if(pipeOn)C.bag(g,edge.x-view.left+6,edge.y-view.top+54*sc,sc,creamColor);
      else A.tweezers(g,Math.min(view.w-16,edge.x-view.left+18*sc),edge.y-view.top+54*sc,sc,-1.38,.8);
      g.restore();
    }
    g.save();g.translate(view.x,view.y);g.rotate(state.angle);g.scale(view.scale,view.scale);g.translate(-W/2,-H/2);
    body(g);g.drawImage(decals(),0,0,W,H);
    if(press&&!operation?.peeled)drawSticker(g,press,1.065,.90);
    if(bounce){
      const t=clamp((now-bounce.start)/250,0,1),p=Math.cos(t*9)*Math.exp(-t*5);
      drawSticker(g,bounce.item,1+.095*p,1-.14*p);
      if(t<1)redraw();else{bounce=null;layer=null;}
    }
    g.restore();
    if(heldDirty){hg.clearRect(0,0,innerWidth,innerHeight);heldDirty=false;}
    if(operation?.kind==='cream'){
      const p=operation.path.last,cursor=screen(p.x,p.y);
      if(erasing){
        hg.beginPath();hg.arc(cursor.x,cursor.y,14*view.scale,0,2*Math.PI);
        hg.strokeStyle='#9b677a';hg.lineWidth=1.5;hg.stroke();
      }else C.bag(hg,cursor.x,cursor.y,view.scale*.88,creamColor);
      heldDirty=true;
    }
    if(operation?.peeled){
      const o=operation,t=clamp((now-o.start)/225,0,1),p={x:o.x+o.dx,y:o.y+o.dy};
      const dragX=p.x-(o.sx+o.dx),dragY=p.y-(o.sy+o.dy);
      const d=A.sizes[o.type]*(o.k||1)*view.scale*1.16,bend=Math.sin(t*Math.PI);
      hg.save();hg.translate(p.x,p.y);hg.rotate(o.angle+state.angle);
      if(t===1){
        hg.shadowColor='#704f4b62';hg.shadowBlur=4;hg.shadowOffsetX=2;hg.shadowOffsetY=3;
        A.drawTile(hg,o.type,-d/2,-d/2,d,d);
      }else{
        // Each strip shares its endpoints with the next, so a quick drag still curls one continuous film.
        const a=o.angle+state.angle,lag=Math.min(1,d*.36/(Math.hypot(dragX,dragY)||1))*(1-t)*(1-t);
        const lx=(dragX*Math.cos(a)+dragY*Math.sin(a))*lag,ly=(-dragX*Math.sin(a)+dragY*Math.cos(a))*lag;
        const yAt=u=>-bend*d*.20*u*u-ly*(1-u);
        for(let i=0;i<8;i++){
          const u=i/8,x=(u-.5)*d-lx*(1-u),y=yAt(u);
          hg.save();hg.transform(1+lx/d,(yAt(u+1/8)-y)/(d/8),0,1-.08*bend*u,x,y);
          A.drawTile(hg,o.type,0,-d/2,d/8+.2,d,u,1/8);hg.restore();
        }
      }
      hg.restore();
      const a=o.angle+state.angle,rx=d*.36,ry=d*.05;
      A.tweezers(hg,p.x+rx*Math.cos(a)-ry*Math.sin(a),p.y+rx*Math.sin(a)+ry*Math.cos(a)-bend*d*.15,clamp(view.scale*1.1,.65,1.35),-.32,.3);
      heldDirty=true;if(t<1)redraw();
    }
  }
  function roundedDistance(x,y,cx,cy,w,h,r){
    const dx=Math.abs(x-cx)-w/2+r,dy=Math.abs(y-cy)-h/2+r;
    return Math.hypot(Math.max(dx,0),Math.max(dy,0))+Math.min(Math.max(dx,dy),0)-r;
  }
  function legal(p,type,k){
    const rad=A.sizes[type]*(isStone(type)?.48:.41)*k;
    return roundedDistance(p.x,p.y,W/2,H/2,W-12,H-12,34)<=-rad&&roundedDistance(p.x,p.y,72,76,124,133,32)>=rad;
  }
  // 12/13 사용자 '스티커 끼리 안겹치게': 원화 알파로 만든 모양 격자끼리 겹치면 가까운 빈자리로 옮기고, 없으면 안 붙인다.
  const MG=40,masks=[];
  const maskCanvas=A.canvas(176,176),maskContext=maskCanvas.getContext('2d',{willReadFrequently:true});
  let readableMasks=true;
  function maskFor(t){
    if(masks[t])return masks[t];
    const g=maskContext;
    g.clearRect(0,0,176,176);A.drawTile(g,t,8,7,160,160);
    // Include clear jelly interiors. A slightly inset footprint lets the raised rims overlap.
    let a;
    if(readableMasks)try{a=g.getImageData(0,0,176,176).data;}catch{readableMasks=false;}
    const grid=new Uint8Array(MG*MG),pts=[],d=A.sizes[t]*1.1*.90,cell=176/MG;
    for(let y=0;y<MG;y++)for(let x=0;x<MG;x++){
      let on=!a&&Math.hypot(x+.5-MG/2,y+.5-MG/2)<MG*.45;
      if(a)for(let yy=0;yy<cell&&!on;yy+=2)for(let xx=0;xx<cell;xx+=2)if(a[((Math.floor(y*cell+yy))*176+Math.floor(x*cell+xx))*4+3]>28){on=1;break;}
      if(on){grid[y*MG+x]=1;pts.push([((x+.5)/MG-.5)*d,((y+.5)/MG-.5)*d]);}
    }
    let r=0;for(const [x,y] of pts)r=Math.max(r,Math.hypot(x,y));
    return masks[t]={pts,grid,d,r:r+d/MG};
  }
  function updateFillButton(){
    const busy=operation?.kind==='fill',undo=busy||state.stickers.some(s=>s.fromFill);
    const button=$('fill'),symbol=undo?'undo':'fill';
    if(button.dataset.symbol!==symbol){
      button.dataset.symbol=symbol;button.innerHTML=icon(symbol);
      button.setAttribute('aria-label',T(undo?'꽉 채우기 취소':'꽉 채우기'));
    }
    button.setAttribute('aria-pressed',String(undo));
    button.setAttribute('aria-busy',String(busy));
  }
  // A padded 2-unit occupancy map keeps the cost of a trial independent of
  // the number of stickers. Cache each trial silhouette for the whole pass.
  function* packSheet(sheet,added,aligned){
    const step=2,cols=Math.ceil(W/step),rows=Math.ceil(H/step);
    const pad=Math.ceil(Math.max(...A.sizes)*1.8/step)+2,stride=cols+2*pad;
    const occupied=new Uint8Array(stride*(rows+2*pad)).fill(1);
    const at=(x,y)=>(pad+y)*stride+pad+x;
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
      const px=x*step,py=y*step;
      if(roundedDistance(px,py,W/2,H/2,W-16,H-16,34)<0&&roundedDistance(px,py,72,76,124,133,32)>1)
        occupied[at(x,y)]=0;
    }
    function footprint(type,k,angle){
      const mask=maskFor(type),span=mask.d*k/step,r=Math.ceil(mask.r*k/step)+1;
      const co=Math.cos(angle)*MG/span,si=Math.sin(angle)*MG/span,offsets=[];
      for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
        const u=Math.floor(MG/2+x*co+y*si),v=Math.floor(MG/2-x*si+y*co);
        if(u>=0&&v>=0&&u<MG&&v<MG&&mask.grid[v*MG+u])offsets.push(y*stride+x);
      }
      return offsets;
    }
    let painted=0;
    for(const s of state.stickers){
      const center=at(Math.round(s.x/step),Math.round(s.y/step));
      for(const offset of footprint(s.type,s.k/.90,s.angle))occupied[center+offset]=1;
      if(++painted%16===0)yield;
    }
    function stamp(x,y,{type,k,angle,offsets,mark}){
      const center=at(x,y);
      if(occupied[center]||!offsets.length||offsets.some(d=>occupied[center+d]))return false;
      for(const d of mark||offsets)occupied[center+d]=1;
      occupied[center]=1;
      added.push({x:x*step,y:y*step,type,k,angle,fromFill:true});
      return true;
    }
    if(aligned){
      const pitch=11,diameter=pitch*step;
      const variants=[];
      for(let i=0;i<A.counts[sheet];i++){
        if(skipped(sheet,A.starts[sheet]+i))continue; // 숨긴 숫자 칸은 꽉 채우기에도 안 써요
        const type=A.starts[sheet]+i,k=clamp(diameter/(.94*A.sizes[type]),+sizeInput.min,+sizeInput.max);
        variants.push({type,k,angle:0,offsets:footprint(type,k,0)});
        if(i%6===5)yield;
      }
      // Center the lattice between the rims. Try other silhouettes near the camera.
      const margin=n=>Math.floor((n%pitch+pitch)/2);
      for(let i=variants.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[variants[i],variants[j]]=[variants[j],variants[i]];}
      let next=0;
      for(let y=margin(rows);y<rows-4;y+=pitch){
        for(let x=margin(cols);x<cols-4;x+=pitch){
          const first=next++%variants.length;
          for(let i=0;i<variants.length;i++)if(stamp(x,y,variants[(first+i)%variants.length]))break;
        }
        yield;
      }
      return;
    }
    // 12/16 사용자 "다른거로 채우던데", "막 붙이는 게 아니고 모양에 맞춰서": 핀터레스트 폰꾸처럼
    // 같은 스티커는 되도록 한 번씩, 위에서부터 한 장씩 옆 스티커 모양에 딱 맞닿게(퍼즐처럼) 붙여요.
    // 색깔 톤 시트면 고른 톤 24개를 먼저 쓰고, 모자라면 다른 톤 시트에서 안 쓴 것으로 이어 붙여요.
    const fileOf=n=>A.extraSheets[n-6]?.file||'',tones=[];
    for(let n=6;n<6+A.extraSheets.length;n++)if(fileOf(n).startsWith('tone-')&&n!==sheet&&A.sheetOk(n))tones.push(n);
    const shuffled=list=>{for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}return list;};
    const own=shuffled(Array.from({length:A.counts[sheet]},(_,i)=>A.starts[sheet]+i).filter(t=>!skipped(sheet,t)));
    const others=fileOf(sheet).startsWith('tone-')?shuffled(tones.flatMap(n=>Array.from({length:A.counts[n]},(_,i)=>A.starts[n]+i))):[];
    const used=new Map(),spots=[];
    let top=0,checks=0;
    function* nestle(type,diameter){
      const k=clamp(Math.round(100*diameter*(.94+Math.random()*.12)/A.sizes[type])/100,+sizeInput.min,+sizeInput.max);
      const angle=(Math.random()-.5)*.5,offsets=footprint(type,k*.86,angle); // 12/16 "더 빼곡히": 가장자리는 살짝 겹쳐 붙어요(겹겹이 붙인 폰꾸처럼)
      if(!offsets.length)return false;
      const variant={type,k,angle,offsets,mark:footprint(type,k*.93,angle)};
      // 맨 위 빈자리부터 한 칸씩 내려가며, 처음 들어맞는 곳에 붙여요(옆 스티커 윤곽에 바짝 붙게 됨).
      for(let y=top;y<rows;y++){
        let free=false;
        for(let x=0;x<cols;x++){
          if(occupied[at(x,y)])continue;
          free=true;
          if(++checks%1500===0)yield;
          if(spots.some(s=>s.type===type&&Math.abs(s.x-x)+Math.abs(s.y-y)<44))continue;
          if(stamp(x,y,variant)){used.set(type,(used.get(type)||0)+1);spots.push({type,x,y});return true;}
        }
        if(!free&&y===top)top++;
      }
      return false;
    }
    // 1) 고른 시트 + 다른 톤에서 안 쓴 것: 비슷한 크기로 위에서부터 빽빽하게
    for(const type of own.concat(others)){yield* nestle(type,42);if(top>=rows)break;}
    // 톤 시트가 아니면 24개뿐이라, 한 바퀴 돌아도 하나도 안 붙을 때까지 다시 돌려 케이스 끝까지 채워요.
    for(let placed=!others.length;placed&&top<rows;){placed=false;for(const type of shuffled(own.slice()))if(yield* nestle(type,42))placed=true;}
    // 2) 남은 작은 틈: 작은 크기로, 같은 것끼리는 떨어뜨려서(톤 시트는 한 스티커 2장까지)
    for(const diameter of [30,22,15]){
      top=0;
      for(let placed=true;placed;){placed=false;for(const type of shuffled(own.concat(others)))if((others.length?(used.get(type)||0)<3:true)&&(yield* nestle(type,diameter)))placed=true;if(others.length)break;}
    }
  }
  function fillSheet(aligned){
    if(operation?.kind==='fill'){cancel();return;}
    if(!ready||operation)return;
    pickSize(null);bounce=null;layer=null;
    if(state.stickers.some(s=>s.fromFill)){
      state.stickers=state.stickers.filter(s=>!s.fromFill);
      updateFillButton();save();redraw();return;
    }
    const job=operation={kind:'fill'},added=[],work=packSheet(pages[state.page].sheet,added,aligned);
    updateFillButton();
    function advance(){
      if(operation!==job)return;
      const deadline=performance.now()+6;
      do{
        if(work.next().done){
          state.stickers.push(...added);operation=null;layer=null;
          updateFillButton();save();redraw();return;
        }
      }while(performance.now()<deadline);
      requestAnimationFrame(advance);
    }
    requestAnimationFrame(advance);
  }
  const fillButton=$('fill');
  let fillHold=null,skipFillClick=false;
  function endFillHold(){
    if(fillHold)clearTimeout(fillHold.timer);
    fillHold=null;
  }
  fillButton.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    endFillHold();skipFillClick=false;
    fillHold={id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
      skipFillClick=true;fillSheet(true);
    },500)};
  });
  fillButton.addEventListener('pointermove',e=>{
    if(fillHold?.id===e.pointerId&&Math.hypot(e.clientX-fillHold.x,e.clientY-fillHold.y)>10){
      skipFillClick=true;endFillHold();
    }
  });
  for(const event of ['pointerup','pointercancel','pointerleave']){
    fillButton.addEventListener(event,e=>{if(fillHold?.id===e.pointerId)endFillHold();});
  }
  window.addEventListener('blur',endFillHold);
  fillButton.oncontextmenu=e=>e.preventDefault();
  fillButton.onclick=e=>{
    if(!skipFillClick||!e.detail)fillSheet(false);
    skipFillClick=false;
  };
  function clash(a,b){
    // The large pavé pieces can sit on top of a field of stones.
    if(isPave(a.type)&&isStone(b.type))return false;
    const dx=a.x-b.x,dy=a.y-b.y,dist2=dx*dx+dy*dy;
    const ma=maskFor(a.type),mb=maskFor(b.type);
    if((isStone(a.type)&&isStone(b.type))||!ma||!mb){
      const radius=.45*(A.sizes[a.type]*a.k+A.sizes[b.type]*b.k);
      return dist2<radius*radius;
    }
    const radius=ma.r*a.k+mb.r*b.k;
    if(dist2>=radius*radius)return false;
    const ca=Math.cos(a.angle)*a.k,sa=Math.sin(a.angle)*a.k,cb=Math.cos(-b.angle),sb=Math.sin(-b.angle);
    const width=mb.d*b.k;
    for(const [px,py] of ma.pts){
      const wx=dx+px*ca-py*sa,wy=dy+px*sa+py*ca,lx=wx*cb-wy*sb,ly=wx*sb+wy*cb;
      const u=Math.floor((lx/width+.5)*MG),v=Math.floor((ly/width+.5)*MG);
      if(u>=0&&v>=0&&u<MG&&v<MG&&mb.grid[v*MG+u])return true;
    }
    return false;
  }
  // Expand each occupied cell by the moving piece's radius once per gesture.
  // A stamp then needs just one bucket lookup, even on a fully covered case.
  function placementIndex(type,k,skip){
    const cell=32,cols=Math.ceil(W/cell),rows=Math.ceil(H/cell);
    const buckets=Array.from({length:cols*rows},()=>[]);
    const radius=t=>Math.max(maskFor(t).r,A.sizes[t]*.5);
    const margin=radius(type)*k;
    function add(s){
      const pad=margin+radius(s.type)*s.k;
      const x0=Math.max(0,Math.floor((s.x-pad)/cell)),x1=Math.min(cols-1,Math.floor((s.x+pad)/cell));
      const y0=Math.max(0,Math.floor((s.y-pad)/cell)),y1=Math.min(rows-1,Math.floor((s.y+pad)/cell));
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)buckets[y*cols+x].push(s);
    }
    for(const s of state.stickers)if(s!==skip)add(s);
    return {add,free(s){
      if(!legal(s,s.type,s.k))return false;
      const nearby=buckets[Math.floor(s.y/cell)*cols+Math.floor(s.x/cell)];
      return !nearby.some(other=>clash(s,other));
    }};
  }
  function nest(p,type,skip,angle,k){
    const index=placementIndex(type,k,skip);
    const available=q=>index.free({x:q.x,y:q.y,type,angle,k});
    if(available(p))return p;
    // 손 놓은 곳에서 가까운 순서로 빈자리를 찾는다(최대 스티커 두 개 거리).
    const lim=A.sizes[type]*k*2.2;
    for(let r=2;r<=lim;r+=2){
      const n=Math.max(8,Math.round(r*1.2));
      for(let k=0;k<n;k++){
        const a=k/n*Math.PI*2;let q={x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r};
        if(!available(q))continue;
        // 찾은 빈자리에서 놓은 곳 쪽으로 최대한 당겨 이웃에 딱 붙인다.
        let lo=0,hi=1;for(let i=0;i<6;i++){const m=(lo+hi)/2,t={x:q.x+(p.x-q.x)*m,y:q.y+(p.y-q.y)*m};if(available(t))lo=m;else hi=m;}
        return {x:q.x+(p.x-q.x)*lo,y:q.y+(p.y-q.y)*lo};
      }
    }
    return null;
  }
  function hit(p){
    for(let i=state.stickers.length-1;i>=0;i--){
      const s=state.stickers[i];if(!A.typeOk(s.type))continue;if(Math.hypot(p.x-s.x,p.y-s.y)<A.sizes[s.type]*.49*s.k)return s;
    }
    return null;
  }
  function inBin(x,y){const r=$('bin').getBoundingClientRect();return x>=r.left-4&&x<=r.right+4&&y>=r.top-4&&y<=r.bottom+4;}
  function peel(o){
    if(o.peeled)return;o.peeled=true;o.start=performance.now();press=null;layer=null;feel('peel');
    if(o.kind==='sheet'){
      markSlots();const paper=$('paper');paper.classList.remove('lift');void paper.offsetWidth;paper.style.setProperty('--origin',(o.sx/view.w*100)+'%');paper.classList.add('lift');
    }else $('bin').hidden=false;
    redraw();
  }
  function placeStone(o,x,y){
    const stone={type:o.type,x:Math.round(x*100)/100,y:Math.round(y*100)/100,k:1,angle:0};
    if(!o.index.free(stone))return;
    A.sticker(o.ctx,stone);
    state.stickers.push(stone);
    o.index.add(stone);
    redraw();
  }
  function brushTo(o,x,y){
    const p=local(x,y),last=o.last;
    if(!last){
      if(!legal(p,o.type,1))return;
      placeStone(o,p.x,p.y);
      o.last=p;
      return;
    }
    const dx=p.x-last.x,dy=p.y-last.y,len=Math.hypot(dx,dy);
    if(!len)return;
    let d=o.remaining;
    for(;d<=len;d+=o.spacing)placeStone(o,last.x+dx*d/len,last.y+dy*d/len);
    o.remaining=d-len;
    o.last=p;
  }
  function startBrush(e,slot){
    if(slot){brushType=typeAt(state.page,+slot.dataset.slot);markSlots();}
    if(bounce){bounce=null;layer=null;}
    pickSize(null);
    const spacing=A.sizes[brushType]*.95;
    const o=operation={kind:'brush',primary:e.pointerId,type:brushType,last:null,spacing,remaining:spacing,
      startCount:state.stickers.length,index:placementIndex(brushType,1),ctx:decals().getContext('2d')};
    try{(slot||scene).setPointerCapture(e.pointerId);}catch{}
    if(!slot)brushTo(o,e.clientX,e.clientY);
    e.preventDefault();
  }
  function begin(e){
    if(!ready||!$('modal').hidden||e.button>0)return;
    const point={x:e.clientX,y:e.clientY};
    if(operation){
      if(operation.kind==='brush'||operation.kind==='fill'||operation.kind==='cream')return;
      if(!e.target.closest('#scene,#book')||points.size!==1||operation.kind==='page')return;
      points.set(e.pointerId,point);
      const o=operation,a=points.get(o.primary);
      if(o.kind==='case'||o.kind==='placed'||o.kind==='sheet'){
        if(o.kind!=='case')peel(o);
        o.second=e.pointerId;o.rotation=Math.atan2(point.y-a.y,point.x-a.x);o.startAngle=o.kind==='case'?state.angle:o.angle;
      }
      e.preventDefault();return;
    }
    const slot=e.target.closest('.slot');
    if(!slot&&!e.target.closest('#scene,#paper'))return;
    if(e.target.closest('#pagebar')||e.target.closest('#sizeBar'))return;
    if(pipeOn&&e.target===scene){
      if(erasing&&!state.cream.length)return;
      pickSize(null);
      const path=cream.begin(erasing?C.erase:creamTip,creamColor);
      operation={kind:'cream',primary:e.pointerId,path};
      try{scene.setPointerCapture(e.pointerId);}catch{}
      cream.extend(path,local(e.clientX,e.clientY));redraw();e.preventDefault();return;
    }
    if(brushEnabled&&!$('brush').hidden&&(slot||e.target===scene)){startBrush(e,slot);return;}
    const p=local(point.x,point.y),item=e.target===scene?hit(p):null;
    const kind=slot&&slot.getAttribute('aria-disabled')==='false'?'sheet':e.target.closest('#paper')?'page':item?'placed':'case';
    let dx=0,dy=0;
    if(item){const pos=screen(item.x,item.y);dx=pos.x-point.x;dy=pos.y-point.y;}
    const o=operation={kind,primary:e.pointerId,slot:slot?+slot.dataset.slot:-1,type:item?.type??(slot?typeAt(state.page,+slot.dataset.slot):0),angle:item?.angle??-state.angle,
      item,k:item?.k||1,sx:point.x,sy:point.y,...point,dx,dy,peeled:false};
    points.set(e.pointerId,point);
    try{(e.target.closest('button')||e.target).setPointerCapture(e.pointerId);}catch{}
    if(kind==='placed'||kind==='sheet')wakeAudio();
    if(kind==='placed'){
      bounce=null;press=item;layer=null;feel('press');redraw();
    }else if(kind==='sheet'){
      const r=slot.getBoundingClientRect();o.dx=r.left+r.width/2-point.x;o.dy=r.top+r.height/2-point.y;
      if(Math.hypot(o.dx,o.dy)>r.width)o.dx=o.dy=0; // 옛 iOS에서 zoom 좌표가 어긋나면 손가락 가운데로
      o.timer=setTimeout(()=>{if(operation===o)peel(o);},165);
    }
    e.preventDefault();
  }
  function move(e){
    const o=operation;
    if(o?.kind==='cream'){
      if(e.pointerId===o.primary){
        const samples=e.getCoalescedEvents?.();
        for(const p of samples||[])cream.extend(o.path,local(p.clientX,p.clientY));
        cream.extend(o.path,local(e.clientX,e.clientY));redraw();e.preventDefault();
      }
      return;
    }
    if(o?.kind==='brush'){
      if(e.pointerId===o.primary){brushTo(o,e.clientX,e.clientY);e.preventDefault();}
      return;
    }
    if(!o||!points.has(e.pointerId))return;
    const p={x:e.clientX,y:e.clientY};points.set(e.pointerId,p);
    if(o.second!=null){
      const a=points.get(o.primary),b=points.get(o.second);
      const angle=o.startAngle+Math.atan2(b.y-a.y,b.x-a.x)-o.rotation;
      if(o.kind==='case'){/* 12/14 케이스는 돌리지 않아요 */}
      else o.angle=angle;
    }
    if(e.pointerId===o.primary){
      o.x=p.x;o.y=p.y;const dx=p.x-o.sx,dy=p.y-o.sy;
      if(!o.peeled&&(o.kind==='sheet'||o.kind==='page')&&Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)*1.55){clearTimeout(o.timer);o.kind='page';}
      if((o.kind==='placed'||(o.kind==='sheet'&&Math.abs(dy)>=Math.abs(dx)*.65))&&Math.hypot(dx,dy)>5)peel(o);
      if(o.kind==='placed')$('bin').classList.toggle('hot',inBin(o.x,o.y));
    }
    redraw();e.preventDefault();
  }
  function cancel(){
    if(!operation)return;
    if(operation.kind==='cream')cream.reset(state.cream);
    if(operation.kind==='brush')state.stickers.length=operation.startCount;
    clearTimeout(operation.timer);operation=null;points.clear();press=null;layer=null;$('bin').hidden=true;$('bin').classList.remove('hot');markSlots();redraw();
  }
  function end(e){
    const o=operation;
    if(o?.kind==='cream'){
      if(o.primary!==e.pointerId)return;
      if(e.type==='pointercancel'){cancel();return;}
      cream.extend(o.path,local(e.clientX,e.clientY));
      if(o.path.stroke.dots.length){
        state.cream.push(o.path.stroke);
        if(state.stickers.some(s=>s.type>=A.firstDecoden&&s.type<A.firstDecoden+24))layer=null;
        save();
      }
      operation=null;redraw();e.preventDefault();return;
    }
    if(o?.kind==='brush'){
      if(e.pointerId!==o.primary)return;
      if(e.type==='pointercancel'){cancel();return;}
      brushTo(o,e.clientX,e.clientY);
      operation=null;
      if(state.stickers.length>o.startCount){feel('place');save();}
      e.preventDefault();return;
    }
    if(!o||!points.has(e.pointerId))return;
    if(e.type==='pointercancel'){cancel();return;}
    if(o.second!=null){
      const remaining=e.pointerId===o.primary?o.second:o.primary;
      points.delete(e.pointerId);const other=points.get(remaining);
      if(remaining!==o.primary){o.dx+=o.x-other.x;o.dy+=o.y-other.y;}
      o.primary=remaining;o.x=other.x;o.y=other.y;o.second=null;redraw();return;
    }
    o.x=e.clientX;o.y=e.clientY;clearTimeout(o.timer);
    if(o.kind==='page'&&Math.abs(o.x-o.sx)>25){const dir=o.x<o.sx?1:-1,next=state.page+dir;cancel();turnPage(next,dir);return;}
    let attached=null;
    if(o.peeled&&o.kind==='placed'&&inBin(o.x,o.y)){state.stickers.splice(state.stickers.indexOf(o.item),1);feel('place');}
    else if(o.peeled){
      let p=local(o.x+o.dx,o.y+o.dy);
      const q=nest(p,o.type,o.item,o.angle%(Math.PI*2),o.k);
      if(q){
        p=q;attached={...p,type:o.type,angle:o.angle%(Math.PI*2),k:o.k||1};
        if(o.kind==='placed'){
          if(o.item.fromFill)attached.fromFill=true;
          state.stickers.splice(state.stickers.indexOf(o.item),1);
        }
        else state.used[state.page]|=1<<o.slot;
        state.stickers.push(attached);feel('place');
      }
    }else if(o.kind==='placed')attached=o.item;
    cancel();
    const full=visibleMask(state.page); // 보이는 칸만 다 썼는지
    if((state.used[state.page]&full)===full){
      const page=pages[state.page];
      state.used[state.page]&=~full;
      turnPage(page.number===page.total ? state.page+1-page.total : state.page+1);
    }
    if(attached){bounce={item:attached,start:performance.now()};layer=null;}
    pickSize(attached&&state.stickers.includes(attached)?attached:null);
    save();markSlots();redraw();e.preventDefault();
  }
  // 12/14 사용자: 스티커를 누르면 크기 줄이고 키우는 막대
  let sizing=null;
  function pickSize(s){sizing=s;sizeBar.hidden=!s;if(s)sizeInput.value=s.k||1;}
  sizeInput.addEventListener('input',()=>{if(!sizing)return;sizing.k=+sizeInput.value;layer=null;redraw();});
  sizeInput.addEventListener('change',()=>save());
  window.addEventListener('pointerdown',begin);window.addEventListener('pointermove',move,{passive:false});window.addEventListener('pointerup',end);window.addEventListener('pointercancel',end);
  window.addEventListener('blur',cancel);

  function photo(){
    const c=A.canvas(650,900),ctx=c.getContext('2d');
    ctx.fillStyle='#f9e9df';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#dcb2aa44';
    for(let i=0;i<900;i+=52){ctx.fillRect(i,0,26,900);ctx.fillRect(0,i,650,26);}
    const a=state.angle,co=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a));
    const sc=Math.min(570/(W*co+H*si),810/(W*si+H*co));
    ctx.translate(325,440);ctx.rotate(a);ctx.scale(sc,sc);ctx.translate(-W/2,-H/2);body(ctx);
    for(const s of state.stickers)drawSticker(ctx,s);
    return c;
  }
  let shooting=false;
  $('camera').onclick=async()=>{
    if(!ready||shooting||operation)return;shooting=true;
    try{
      const c=photo(),small=A.canvas(130,180);small.getContext('2d').drawImage(c,0,0,130,180);
      const design=unpack(state), t=Date.now(),blob=await PhonecaseAlbum.imageBlob(c,.9);
      await PhonecaseAlbum.save({id:t,t,blob,thumb:await PhonecaseAlbum.thumbnail(small),caseDesign:design});
      field.animate([{opacity:.35},{opacity:1}],{duration:280});$('camera').innerHTML=icon('check');setTimeout(()=>$('camera').innerHTML=icon('camera'),650);
    }catch{signalError($('camera'));$('panelTitle').textContent=T('저장하지 못했어요');$('gallery').replaceChildren();$('confirm').hidden=true;$('modal').hidden=false;}
    finally{shooting=false;}
  };
  function restore(v){
    cancel();bounce=null;pickSize(null);state=unpack(v);state.page=Math.max(0,okPage(state.page));cream.reset(state.cream);
    if(pipeOn&&pages[state.page].sheet!==partsSheet)setPiping(false);
    base=null;layer=null;updatePalette();drawSheet();fit();save();redraw();
  }
  function closeModal(){$('modal').hidden=true;}
  $('close').onclick=$('cancel').onclick=closeModal;
  $('modal').onclick=e=>{if(e.target===$('modal'))closeModal();};
  async function shelf(){
    cancel();$('panelTitle').textContent=T('내 보관함');$('confirm').hidden=true;$('gallery').replaceChildren();$('modal').hidden=false;
    try{
      const records=await PhonecaseAlbum.list();
      for(const r of records){
        const cell=document.createElement('div'),open=document.createElement('button'),img=new Image(),del=document.createElement('button');
        img.src=r.thumb;img.alt=T('폰케이스 스티커 꾸미기');open.append(img);open.onclick=()=>{restore(r.caseDesign);closeModal();};
        del.className='del';del.innerHTML=icon('bin');del.setAttribute('aria-label',T('삭제'));del.onclick=async()=>{try{await PhonecaseAlbum.remove(r.id);cell.remove();}catch{signalError(del);}};
        cell.append(open,del);$('gallery').append(cell);
      }
    }catch{signalError($('album'));}
  }
  $('album').onclick=shelf;
  $('clear').onclick=()=>{cancel();if(!state.stickers.length&&!state.cream.length)return;$('panelTitle').textContent=T('모두 지우기');$('gallery').replaceChildren();$('confirm').hidden=false;$('modal').hidden=false;};
  $('erase').onclick=()=>{restore({...state,stickers:[],cream:[]});closeModal();};
  function back(){
    if(!$('modal').hidden){closeModal();return true;}cancel();save();
    if(parent!==window&&parent.closeBall)parent.closeBall('home');else location.href='index.html';return true;
  }
  $('home').onclick=back;window.slimeBack=back;
  window.slimeDispose=()=>{cancel();save();if(frame)cancelAnimationFrame(frame);if(audio&&audio.state!=='closed')audio.close().catch(()=>{});};
  window.addEventListener('pagehide',()=>{cancel();save();});document.addEventListener('visibilitychange',()=>{if(document.hidden){cancel();save();}});
  window.addEventListener('resize',()=>{cancel();measure();});
  updatePalette();drawSheet();measure();
  A.ready.then(async()=>{
    // 12/16 원본이 깨져 반 크기로 바꾼 시트는 처음 그린 탭·서랍 그림이 빈칸이라 다시 그려요. 끝내 못 불러온 시트 탭은 숨겨요
    Array.from(tabStrip.children).forEach((b,i)=>{const s=b.querySelector('.sprite');if(s&&b.dataset.type)s.replaceWith(sprite(+b.dataset.type));if(!A.sheetOk(i))b.hidden=true;});
    state.page=Math.max(0,okPage(state.page));
    drawSheet();
    const id=new URLSearchParams(location.search).get('photo');
    if(id)try{
      const r=await PhonecaseAlbum.get(+id);if(r?.caseDesign)restore(r.caseDesign);
      const url=new URL(location.href);url.searchParams.delete('photo');history.replaceState(null,'',url);
    }catch{}
    ready=true;redraw();
  });
})();
