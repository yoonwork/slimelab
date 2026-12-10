// The island owns construction; room layout keys always follow purchase order.
function constructionOffice({overlay,close,go,art,btn,purse,normal,board,refresh,moveHome,roomTypes,roomPicture,savedRoomPicture}) {
  const I=SlimeIsland, tr=SlimeTr, main={floor:0,x:0};
  const themes=roomTypes.map(row=>row[1]);
  const progressLines=['기초를 단단히 다지고 있어요!','벽을 세우고 있어요!','벽지를 바르고 있어요!','마지막 손질만 하면 돼요!'];
  const same=(a,b)=>a&&b&&a.x===b.x&&a.floor===b.floor;
  const picture=t=>roomPicture(I.themes.includes(t)?t:'pink');
  const empty=t=>'art/construction/empty-'+t+'.webp';
  const homeTheme=I.homeTheme;
  const all=()=>[{at:main,name:'본채',theme:homeTheme()},...I.rooms()];
  const enter=index=>go('../myroom-topdown/index.html?from=yard'+(index?'&sub='+index:''));
  const el=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text)e.textContent=text;return e;};
  const img=(src)=>{const e=el('img');e.alt='';e.src=src;e.draggable=false;return e;};
  const asset=name=>'art/construction/'+name+'.webp';
  function icon(name){const e=img(asset(name));e.className='build-icon';return e;}
  function pips(count,max){const row=el('span','build-pips');for(let i=0;i<max;i++)row.append(icon(i<count?'filled':'empty'));return row;}
  function avatar(){const c=el('canvas','preview-girl');c.width=80;c.height=100;if(art.avatar.width)c.getContext('2d').drawImage(art.avatar,0,0,80,100,0,0,80,100);return c;}
  function page(title){const p=overlay('');p.parentNode.classList.add('construction');p.parentNode.setAttribute('aria-label',tr(title));
    const header=el('header');header.append(img('art/rabbit-talk.png'),el('h2','',tr(title)));p.append(header);return p;}
  function action(parent,label,fn,src,primary=false){const b=btn(tr(label),fn,primary);if(src)b.prepend(img(src));parent.append(b);return b;}
  function choicePicture(button,kind){
    if(kind!=='house'&&kind!=='widen')return;
    const group=el('span','build-choice '+kind),room=button.querySelector('img');
    room.replaceWith(group);room.src=asset('house');group.append(room);
    group.append(room.cloneNode());
    const time=img(kind==='widen'&&!I.growN()?asset('clock'):'art/motion/sun.webp');
    time.className='choice-time';group.append(time);
    if(kind==='house'&&IslandEconomy.roomNow){time.remove();button.removeAttribute('title');return;} // 12/09 곁방은 기다림 없이 바로 생겨요: 해(다음 날) 표시 안 해요
    button.title=tr(kind==='widen'&&!I.growN()?'10분':'다음 날 · 최소 8시간');
  }
  function menu(){
    if(I.job())return status();
    const E=IslandEconomy; // 12/09 사용자 "방 넓히기는 없애줘" → "토끼 사무실에 방생성 다시 추가": 넓히기는 숨기고 방 만들기만 여기서 보여요
    const first=!E.growOff&&!E.createOff&&I.level()>=3&&!I.story().builderIntro; // 첫 대사는 '넓히거나 새로 지어' 둘 다 말하니 둘 다 켜졌을 때만
    const p=page(first?'젤리가 모이면 불러 주세요! 방을 넓히거나 새로 지어 드릴게요~':'토끼 사무실');
    if(first)I.setStory({builderIntro:true});
    if(!E.growOff)choicePicture(action(p,'방 넓히기',grow,asset('widen')),'widen');
    if(!E.createOff)choicePicture(action(p,'방 만들기',create,asset('house')),'house');
    action(p,'집 옮기기',moveHome,asset('move')); /* 12/09 사용자 "방 꾸미기는 집에서도 할수 있으니까 안해도 될 것 같아": 토끼 사무실에서 '방 꾸미러 가기' 뺌 */
    action(p,'이야기하기',normal);if(!window.SLIME_FAV_OFF)action(p,'오늘의 부탁',board); // 12/10 사용자 '오늘의 부탁 같은 거 없어'
  }
  function floorplan(parent,selected,theme,onPick,j){
    const list=all(),open=(I.rooms().length<4?I.spots(list.slice(1)):[]).filter(at=>!IslandEconomy.createOff||j&&same(at,j.at)),lab={at:{floor:0,x:1},name:'연구실'}; // 12/09 방 만들기를 끈 동안엔 빈 + 칸 안 보임(짓는 중인 칸만)
    const cells=[...list,lab,...open.map(at=>({at}))],low=Math.min(...cells.map(r=>r.at.x));
    const model=el('div','dollhouse'),plan=el('div','house-plan');
    model.style.setProperty('--columns',2-low);model.style.setProperty('--entry',1-low);
    model.append(el('div','model-roof'),plan);
    const base=el('div','model-base');base.append(icon('door'));model.append(base);parent.append(model);
    plan.style.gridTemplateColumns='repeat('+ (2-low) +',minmax(0,1fr))';
    for(const r of cells){
      const active=same(r.at,selected),ghost=j&&!j.ready&&same(r.at,j.at);
      const cell=el(r.name||!onPick?'div':'button','plan-tile'+(!r.name?' free':'')+(active?' selected':'')+(ghost?' blueprint':''));
      cell.style.gridArea=(2-r.at.floor)+' / '+(1+r.at.x-low);
      if(r.name||active||ghost){
        const index=list.indexOf(r);
        const src=r===lab?'art/lab-room.webp':active||ghost&&j.kind==='room'?empty(ghost?j.theme:theme):
          savedRoomPicture(r.theme,index)||(r.empty?empty(r.theme):index>0?roomPicture(r.theme,false):picture(r.theme));
        cell.append(img(src));
      }
      if(!r.name&&onPick){cell.onclick=()=>onPick(r.at);cell.setAttribute('aria-label',(r.at.floor+1)+'F · '+r.at.x+' +');}
      if(r.name){
        const label=el('span','room-label',tr(r.name));
        const base=r.name.replace(/ \d+$/,'');
        if(list.filter(q=>q.name?.replace(/ \d+$/,'')===base).length>1){
          const mark=el('i','room-position');
          mark.style.gridTemplateColumns='repeat('+(2-low)+',3px)';
          for(const occupied of [...list,lab]){
            const dot=el('i',same(occupied.at,r.at)?'here':'');
            dot.style.gridArea=(2-occupied.at.floor)+' / '+(1+occupied.at.x-low);mark.append(dot);
          }
          label.prepend(mark);
        }
        cell.append(label);
      }else if(!ghost)cell.append(icon('plus'));
      if(ghost){const ring=el('b','progress-ring');ring.append(icon('hammer'));ring.style.setProperty('--progress',Math.round(fraction(j)*360)+'deg');cell.append(ring);}
      plan.append(cell);
    }
    if(!IslandEconomy.createOff){const capacity=el('small','capacity');capacity.append(pips(I.rooms().length,I.ROOM_STEPS.length),I.rooms().length+' / '+I.ROOM_STEPS.length);parent.append(capacity);} // 12/09 방 만들기를 끈 동안엔 곁방 칸 수(0/4) 안 보임
  }
  function cost(p,kind,submit){
    const q=I.quote(kind);if(!q)return;
    const now=kind==='room'&&IslandEconomy.roomNow; // 12/09 사용자 "젤리 500개 다른건 없고": 레벨·기다림 표시 없이 젤리만
    const price=el('div','build-cost');price.innerHTML='<i class="jel"></i>';price.append(q.price+'');if(q.level>1)price.append(' ',icon('star'),' Lv.'+q.level);p.append(price);
    if(!now){const duration=el('small','build-duration');duration.append(icon('clock'),tr(kind==='grow'&&!I.growN()?'10분':'다음 날 · 최소 8시간'));p.append(duration);}
    const dj=Math.max(0,q.price-I.jelly()),dl=Math.max(0,q.level-I.level());
    if(dj||dl){const need=el('div','missing',tr('더 필요해요'));if(dj){need.append('　',el('i','jel'),' '+dj);}if(dl)need.append(' ',icon('star'),' Lv. +'+dl);p.append(need);}
    action(p,kind==='grow'?'방 넓히기':'여기에 만들기',submit,null,true).disabled=!!(dj||dl);
  }
  function start(ok){if(!ok){if(I.job())return status();const p=page('저장할 수 없어요.');action(p,'다시 고르기',menu);return;}if(IslandEconomy.roomNow&&I.job()?.kind==='room')I.progressJob();/* 12/09 바로 생기는 곁방은 여기서 완성 처리: 뚝딱 중 X로 닫아도 00:00 시계가 안 떠요 */purse();refresh();const p=page('뚝딱뚝딱!');p.append(workScene());setTimeout(()=>{if(p.isConnected)status();},1500);}
  function grow(){
    if(IslandEconomy.growOff)return; // 12/09 사용자 "방 넓히기는 없애줘"
    if(I.job())return status();
    const p=page('방 넓히기'),n=I.growN(),view=el('div','compare'),after=el('div','after');
    const theme=homeTheme(),url=picture(theme);
    view.style.setProperty('--tiles',9+n*2);view.style.setProperty('--ring',(100/(11+n*2))+'%');view.style.backgroundImage='url('+url+')';after.style.backgroundImage='url('+url+')';after.style.setProperty('--tiles',11+n*2);view.append(after);p.append(view);
    const slider=el('input');slider.type='range';slider.value=50;slider.setAttribute('aria-label',tr('확장 전후'));slider.oninput=()=>after.style.clipPath='inset(0 '+(100-slider.value)+'% 0 0)';slider.oninput();p.append(slider);
    p.append(pips(n,I.GROW_MAX));
    if(!I.quote('grow'))p.append(el('p','',tr('가장 넓은 방이에요!')));
    cost(p,'grow',()=>start(I.growRoom()));
  }
  function create(){
    if(IslandEconomy.createOff)return; // 12/09 끄면(createOff:true) 안 열려요
    if(I.job())return status();
    const p=page(I.quote('room')?'어디에 방을 생성할까요?':'방을 모두 지었어요!');let at=null,k=Math.max(0,I.themes.indexOf(homeTheme())),name='침실';
    const content=el('section');p.append(content);
    function draw(direction=0){
      p.classList.toggle('choosing',!!at);
      content.replaceChildren();const theme=I.themes[k];
      floorplan(content,at,theme,spot=>{at=spot;draw();});
      if(!at)return;
      const preview=el('div','live-room');preview.append(img(empty(theme)),avatar(),el('span','nameplate',tr(name)));
      if(direction && !matchMedia('(prefers-reduced-motion: reduce)').matches){
        preview.classList.add('sliding');preview.style.setProperty('--slide',direction*100+'%');
        const previous=img(empty(I.themes[(k-direction+themes.length)%themes.length]));
        previous.className='leaving-room';preview.firstChild.after(previous);
        previous.addEventListener('animationend',()=>previous.remove(),{once:true});
      }
      for(const r of all()){
        if(r.at.floor===at.floor&&Math.abs(r.at.x-at.x)===1)preview.append(el('i',r.at.x<at.x?'door-l':'door-r'));
        if(r.at.floor!==at.floor&&r.at.x===at.x){const stairs=img('art/room-stairs.png');stairs.className='preview-stairs';preview.append(stairs);}
      }
      const details=el('div','room-options');content.append(preview,details);let x;
      preview.onpointerdown=e=>{x=e.clientX;if(e.buttons)preview.setPointerCapture(e.pointerId);};
      preview.onpointerup=e=>{if(Math.abs(e.clientX-x)>24)change(e.clientX<x?1:-1);};
      function change(d){k=(k+d+themes.length)%themes.length;draw(d);}
      const nav=el('div','theme-nav');action(nav,'◀',()=>change(-1)).setAttribute('aria-label',tr('이전 방'));nav.append(el('b','',tr(themes[k])));action(nav,'▶',()=>change(1)).setAttribute('aria-label',tr('다음 방'));details.append(nav);
      const chips=el('div','name-chips');for(const label of Object.keys(I.roomNames))action(chips,label,()=>{name=label;draw();},null,name===label);details.append(chips);
      cost(details,'room',()=>start(I.addRoom(name,theme,at)));action(details,'다시 고르기',()=>{at=null;draw();p.scrollTop=0;});
    }
    draw();
  }
  const jobTime=j=>Math.max(Date.now(),j.lastAt||j.startAt);
  function remaining(j){const m=Math.max(0,Math.ceil((j.readyAt-jobTime(j))/60000));return [Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':');}
  function fraction(j){return Math.max(0,Math.min(1,(jobTime(j)-j.startAt)/Math.max(1,j.readyAt-j.startAt)));}
  function workScene(){
    const scene=el('div','work-scene');
    scene.dataset.stage='0';
    scene.append(el('i','working-frame'));
    return scene;
  }
  function status(thanks=false){
    const j=I.progressJob();refresh();if(!j)return menu();
    if(j.ready)return welcome(j,thanks);
    const p=page(progressLines[0]);p.dataset.progress='1';
    floorplan(p,null,j.theme,null,j);
    p.append(workScene());
    const meter=el('div','build-meter'),bar=el('progress');bar.max=100;bar.setAttribute('aria-label',tr('방 만들기'));
    meter.append(icon('clock'),el('b','timer'),bar);p.append(meter);
    const helpers=el('div','helpers');p.append(helpers);
    for(const [id,label] of [['water','물 갖다주기'],['nails','못 건네기']]){
      const b=action(helpers,label,()=>status(I.helpJob(id)?id:false),asset(id));b.disabled=j.help.includes(id);
      if(thanks===id)b.classList.add('thanks');
    }
    action(p,'이야기하기',normal);updateProgress(j);
  }
  function updateProgress(j){
    const p=document.querySelector('.construction [data-progress]');if(!p||!j)return;
    if(j.ready)return welcome(j);
    const progress=fraction(j);
    p.querySelector('.timer').textContent=remaining(j);
    p.querySelector('progress').value=progress*100;
    const stage=Math.min(2,Math.floor(progress*3));
    p.querySelector('.work-scene').dataset.stage=stage;
    p.querySelector('h2').textContent=tr(progressLines[progress>=.9?3:stage]);
    p.querySelector('.progress-ring')?.style.setProperty('--progress',Math.round(progress*360)+'deg');
  }
  function welcome(j,thanks=false){
    const p=page(j.kind==='grow'?'방이 넓어졌어요! 보러 갈래요?':'방은 어떠신가요?????');
    const scene=el('div','opening live-room');scene.append(img(j.kind==='room'?empty(j.theme):picture(j.theme)),...(j.kind==='room'?[avatar()]:[])); // 꾸민 방 그림엔 주인공이 이미 있어요. 12/09 사용자 "문 안열려도대": 문 열림 장면 뺌
    const cast=el('div','enter-together');cast.append(img('art/rabbit-talk.png'));if(thanks)cast.firstChild.classList.add('gift-hop');scene.append(cast);p.append(scene);
    if(j.kind==='room'){
      const replies=el('div','name-chips');
      for(const [label,response] of [['정말 마음에 들어!','야호! 같이 고르길 잘했어요!'],['아늑해!','포근한 꿈을 꾸시겠어요!'],['내가 더 꾸밀래!','우와! 어떻게 꾸밀지 기대돼요!']]){
        action(replies,label,()=>{p.querySelector('h2').textContent=tr(response);replies.remove();});
      }
      p.append(replies);
    }
    const gift=el('div','warming');gift.append(img(SlimeDecor.asset(j.gift)),tr('집들이 선물'));p.append(gift);
    const accept=()=>{if(I.claimJob()){refresh();enter(j.kind==='room'?j.index:0);}};
    action(p,'보러 가기',accept,null,true);action(p,'나중에',close);
  }
  return {choicePicture,avatar,menu,grow,create,status,remaining,updateProgress};
}
