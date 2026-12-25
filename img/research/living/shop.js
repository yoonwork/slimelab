function createLivingShop({root,q,role,cells,board,getGame,getCards,Game,picture,names,tr,act,showLevel,playClip}){
  const dir='img/research/living/',media=matchMedia('(prefers-reduced-motion: reduce)');
  const hero=q('.hero'),play=q('.play'),state=()=>getGame().state;
  const el=(tag,cls,text)=>Object.assign(document.createElement(tag),{className:cls,textContent:text||''});
  function button(parent,cls,label,fn){
    const b=el('button',cls);b.type='button';b.setAttribute('aria-label',label);b.onclick=fn;parent.append(b);return b;
  }
  const pixDir='img/research/pix/chars/',srcOf=file=>((window.__pixChars||[]).includes(file.split('-')[0])?pixDir:dir)+file+'.webp'; // 12/2 딸기우유 픽셀 손님이 있으면 그 그림
  function sprite(file){const im=new Image();im.src=srcOf(file);im.alt='';return im;}
  function motion(node,name,frames,duration,delay=0){
    if(media.matches||!node)return;
    const a=node.animate(frames,{duration,delay,easing:'ease-out',fill:'backwards'});a.id=name;return a;
  }
  function temporary(node,duration){node.dataset.labEffect='';setTimeout(()=>node.remove(),duration+60);return node;}
  function center(node){const r=node.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];}
  function floating(node,x,y,size){
    node.classList.add('living-fx');Object.assign(node.style,{left:x+'px',top:y+'px',width:size+'px',height:size+'px',marginLeft:-size/2+'px',marginTop:-size/2+'px'});
    document.body.append(node);return node;
  }
  function arc(node,from,to,size,name,time,delay=0){
    const [x,y]=from,dx=to[0]-x,dy=to[1]-y;
    floating(temporary(node,time+delay),x,y,size);
    const frames=Array.from({length:9},(_,n)=>{
      const t=n/8,lift=4*t*(1-t);
      return {offset:t,opacity:n===0?0:n===8?.65:1,
        transform:'translate('+dx*t+'px,'+(dy*t-size*.85*lift)+'px) scale('+(.7+.33*lift)+')'};
    });
    motion(node,name,frames,time,delay);
  }
  const palette=['#f390aa','#70bbed','#94c971','#b89cde','#a5cfe1','#ecb44d','#f394a8','#d6a0d9','#e9c846','#adac63','#dca9bb','#e59183','#b3d8ea','#dca6cc'];
  function splash(cell,kind,hearts=false,delay=0){
    const [x,y]=center(cell),i=Game.lines.findIndex(line=>line.includes(kind));
    for(let n=0;n<8;n++){
      const a=n*Math.PI/4,p=el('i',hearts?'pixel-heart':'pixel-drop');
      p.style.backgroundColor=hearts?'#df6786':palette[Math.max(0,i)%14];
      floating(temporary(p,delay+360),x,y,hearts?8:5);
      motion(p,hearts?'heart':'splash',[{opacity:0},{offset:.08,opacity:1},{transform:'translate('+Math.cos(a)*27+'px,'+(Math.sin(a)*20-(hearts?22:0))+'px) scale(.6)',opacity:0}],360,delay);
    }
  }
  const squash=[{transform:'scale(1.16,.74)'},{offset:.45,transform:'translateY(-8px) scale(.9,1.1)'},{transform:'none'}];
  const wiggle=[{rotate:'0deg'},{rotate:'-8deg'},{rotate:'7deg'},{rotate:'-4deg'},{rotate:'0deg'}];
  const windowPane=el('i','living-window'),steam=el('i','flask-steam'),fruit=el('i','living-berry');
  const shelf=el('div','living-shelf');
  hero.prepend(windowPane,shelf,steam,fruit); // 11/25 사용자: 불 들어오는 것·돌아다니는 벌레는 빼기
  const controls=el('div','living-controls');hero.append(controls);
  const gold=button(controls,'gold-key',tr('황금 주문'),openGold);gold.textContent='✦';
  const offer=button(controls,'moment-key','',openMoment);
  const gift=button(controls,'level-key',tr('레벨 선물'),()=>showLevel(state().noticeLevel));gift.append(picture('gardenGift'));
  controls.append(q('.encounter'));
  // 12/7: 손님 카드가 단추 줄에 끼어 자리를 먹으면 ✦·주문 단추가 20px로 찌그러지고 번개 칸을 덮었어요 → 손님은 줄 바로 아래(방 안)에 따로 떠요
  {const en=q('.encounter');for(const [k,v] of [['position','absolute'],['left','0'],['top','calc(100% + 30px)'],['height','100%']])en.style.setProperty(k,v,'important');}
  // 12/6: 작은 단추가 셋 이상 뜨면 번개 숫자칸과 겹쳤어요 → 겹치는 만큼만 단추 폭을 줄여요(한 줄 정렬은 그대로)
  function fitControls(){
    const hud=q('.hud');if(!hud)return;
    const kids=[...controls.children].filter(k=>!k.hidden&&!k.classList.contains('encounter'));
    for(const k of kids){k.style.removeProperty('min-width');k.style.removeProperty('width');k.style.removeProperty('padding');}
    if(!kids.length||!controls.offsetWidth)return;
    const over=controls.getBoundingClientRect().right-(hud.getBoundingClientRect().left-3);
    if(over<=0)return;
    const w=Math.max(22,Math.floor(kids[0].getBoundingClientRect().width-over/kids.length));
    for(const k of kids){k.style.setProperty('padding','0','important');k.style.setProperty('min-width',w+'px','important');k.style.setProperty('width',w+'px','important');}
  }
  addEventListener('resize',()=>requestAnimationFrame(fitControls));
  if(window.ResizeObserver&&q('.hud'))new ResizeObserver(()=>requestAnimationFrame(fitControls)).observe(q('.hud')); /* 번개 숫자가 길어지면 다시 맞춰요 */
  const panel=el('dialog','living-panel');root.append(panel);
  let clock,roundTimer,activeMoment,focusReturn,sceneTimer,walletToken=0;
  function close(){panel.close();}
  panel.addEventListener('close',()=>{if(panel.open)return;clearInterval(clock);clearTimeout(roundTimer);activeMoment=null;focusReturn?.focus({preventScroll:true});});
  function page(title,theme=''){
    panel.dataset.theme=theme;
    clearInterval(clock);clearTimeout(roundTimer);panel.replaceChildren();
    if(!panel.open)focusReturn=document.activeElement;
    const head=el('header','');head.append(el('strong','',title));button(head,'scene-key key-close',tr('닫기'),close);panel.append(head);
    if(!panel.open)panel.showModal();
  }
  function openGold(){
    const g=state().lab.gold,line=Game.families[g.family],id=getGame().goldDecor();
    page(tr('황금 주문'),'gold');const scene=el('div','gold-board');panel.append(scene);const row=el('div','gold-line');
    for(let n=0;n<3;n++){
      const k=line[n+1],b=button(row,'',names[k],()=>act(()=>{
        const game=getGame();if(game.state.lab.gold.day!==g.day||game.state.lab.gold.step!==n)return {ok:false};
        return game.goldOrder();
      }));
      b.append(picture(k),el('small','',n<g.step?'✓':names[k]));b.disabled=n!==g.step||!state().tiles.includes(k);
    }
    scene.append(row);
    const prize=el('div','gold-prize'),im=new Image();im.src='island/'+SlimeDecor.asset(id);const plinth=el('div','plinth'),label=el('b','prize-name',tr(SlimeDecor.ITEM.get(id).name));plinth.append(im);prize.append(plinth,label);scene.append(prize);
    if(g.step===3){
      label.append(' ✓');prize.classList.add('gold-complete');
      motion(im,'gold-decor',[{scale:'.45',rotate:'-12deg'},{scale:'1.24',rotate:'5deg'},{scale:'1'}],840);
      for(let i=0;i<10&&!media.matches;i++){
        const star=el('i','gold-star','✦');plinth.append(temporary(star,900));
        const angle=i*Math.PI/5;
        motion(star,'gold-star',[{opacity:1},{transform:'translate('+Math.cos(angle)*68+'px,'+Math.sin(angle)*34+'px)',opacity:0}],800);
      }
    }
  }
  const momentNames=['비눗방울 톡톡','슬라임 줄 세우기','상자 속 친구'];
  function openMoment(){
    const v=state().lab.shop.offer;if(!v)return;
    page(tr(momentNames[v.type]),'moment-'+v.type);activeMoment=v.id;
    const stage=el('div','moment-stage'),meter=el('b','moment-meter');panel.querySelector('header').insertBefore(meter,panel.querySelector('.key-close'));panel.append(stage); // 11/25 앱에 설명 글 넣지 않기
    button(panel.querySelector('header'),'scene-key moment-skip',tr('건너뛰기'),()=>finish(false));
    let hits=0,round=0,next=0,deadline=performance.now()+12000,done=false;
    function finish(won){
      if(done||activeMoment!==v.id)return;done=true;clearInterval(clock);
      let prize='';
      if(won)activeMoment=null; // 보상을 보여 주는 동안은 새로 그려도 닫지 않아요
      const saving=act(()=>{const r=getGame().finishMoment(v.id,won);prize=r.prize;return r;});
      if(!won){close();return;}
      // 11/25 끝나면 뭘 받았는지 보여 주고 닫아요
      stage.replaceChildren();stage.classList.add('moment-prize');meter.hidden=true;
      Promise.resolve(saving).then(()=>{
        if(!stage.isConnected)return;
        if(state().lab.shop.offer?.id===v.id){close();return;} // 저장이 안 됐으면 상을 보여 주지 않아요
        const k=prize||'paperGift'; // 판이 꽉 차 보관함·대기로 가도 받은 것을 그대로 보여 줘요
        const im=picture(k,names[k]||'');im.className='moment-won';stage.append(im);
        motion(im,'moment-won',[{transform:'scale(.2) rotate(-14deg)',opacity:0},{transform:'scale(1.28) rotate(5deg)',opacity:1,offset:.6},{transform:'none',opacity:1}],520);
        for(let j=0;j<12&&!media.matches;j++){
          const star=el('i','gold-star','✦');stage.append(temporary(star,900));
          const t=j*Math.PI/6;star.style.left='50%';star.style.top='50%';star.style.position='absolute';
          motion(star,'gold-star',[{opacity:1,transform:'none'},{transform:'translate('+Math.cos(t)*120+'px,'+Math.sin(t)*70+'px)',opacity:0}],850);
        }
        playClip('foods/marble_02');
        stage.onclick=close;roundTimer=setTimeout(close,1700);
      },close);
    }
    function toy(k,fn){const b=button(stage,'toy',names[k.replace(/^visitor-/,'')],fn);b.append(picture(k));return b;}
    let spawned=0;
    function bubble(lane,initial=false){
      const k=Game.families[spawned++%Game.families.length][spawned%3];
      function replace(){
        b.remove();
        if(panel.open && stage.isConnected && activeMoment===v.id && !done)bubble(lane);
      }
      const b=toy(k,()=>{
        if(performance.now()>=deadline)return finish(hits>0);
        hits++;updateMeter();playClip('popit/pop_03');replace();
      });
      b.classList.add('bubble-toy');b.style.left=(2+lane*16)+'%';
      const lead=initial?[1.1,2.6,1.8,3.4,.85,2.2][lane]:.65;
      b.style.setProperty('--delay',-lead+'s');
      if(media.matches)b.style.bottom=(12+lane*17%65)+'%';
      b.onanimationend=replace;
    }
    function updateMeter(){
      const remain=Math.max(0,Math.ceil((deadline-performance.now())/1000));
      meter.textContent=remain+' s · '+hits;
      if(!remain)finish(hits>0);
    }
    function line(){
      if(round===4){finish(true);return;}
      stage.replaceChildren();stage.className='moment-stage lineup';meter.textContent=(round+1)+'/4';next=0;
      const indices=[0,1,2,3];for(let n=3;n>0;n--){const j=Math.floor(Math.random()*(n+1));[indices[n],indices[j]]=[indices[j],indices[n]];}
      indices.forEach((rank,slot)=>{
        const b=toy(Game.families[round][rank],()=>{
          if(rank!==next){motion(b,'wobble',wiggle,220);return;}
          const origin=center(b);
          b.disabled=true;b.style.setProperty('--slot',rank);b.style.setProperty('--rank',rank);
          const dest=center(b),dx=origin[0]-dest[0],dy=origin[1]-dest[1];
          motion(b,'stage-hop',[
            {transform:'translate('+dx+'px,'+dy+'px)'},
            {offset:.55,transform:'translate('+dx*.4+'px,'+(Math.min(0,dy)-22)+'px)'},
            {transform:'scale(1.08,.92)'},{transform:'none'}
          ],380);
          playClip('foods/glass_01');next++;
          if(next===4)roundTimer=setTimeout(()=>{round++;line();},media.matches?0:440);
        });
        b.style.setProperty('--slot',slot);b.firstChild.style.width=(44+rank*17)+'%';
      });
    }
    let hole=-1;
    function peek(){const old=hole;hole=(old+1+Math.floor(Math.random()*3))%4;
      [...stage.children].forEach((b,i)=>{b.firstChild.style.visibility=i===hole?'visible':'hidden';b.classList.toggle('peeking',i===hole);});meter.textContent=hits+'/8';}
    if(v.type===0){for(let lane=0;lane<6;lane++)bubble(lane,true);updateMeter();clock=setInterval(updateMeter,200);}
    if(v.type===1)line();
    if(v.type===2){stage.classList.add('holes');for(let i=0;i<4;i++)toy(['visitor-doctor','kitten','visitor-fox','visitor-courier'][i],()=>{if(i!==hole)return;playClip('popit/pop_03');if(++hits===8)finish(true);else peek();});peek();clock=setInterval(peek,1450);}
  }
  const shelfNames=['등불','물약병','화분','탁상시계','토끼 초상화','꽃 상자','오르골','딸기 주전자','망원경','조각 이불','그림책','유리 종','찻잔','실 바구니','나무 오리','종이배'];
  const keepsakes=[
    1,12,15,4,7, 'forest1','blossom2','pinkT3','forest3','greenLeaf',
    9,'nightStar',3,'cloudBottle',12, 'nightT1','pinkT4','nightT2','nightT3',7,
    4,'blossomT4',4,10,'forest3', 15,'waterBubble','parcel',12,0,
    2,10,12,'waterBubble','waterBaby', 'pinkT2','cloud1','paperGift',6,'gardenGift'
  ];
  function keepsake(index){
    const id=keepsakes[index];
    if(typeof id==='string')return picture(id,names[id]);
    const im=sprite('prop-'+id);im.alt=tr(shelfNames[id]);return im;
  }
  function story(guest,heart,automatic=false){
    const index=Game.guests.indexOf(guest)*5+heart-1,lines=window.shopStories[index];
    const box=el('div','friend-scene'),art=sprite(guest+'-happy');
    box.append(art,el('p','',tr(lines[0])),el('p','',tr(lines[1])),keepsake(index));
    if(automatic){clearTimeout(sceneTimer);hero.querySelector('.friend-scene')?.remove();hero.append(box);sceneTimer=setTimeout(()=>box.remove(),4500);}
    else{page(names[guest]+' · '+'♥'.repeat(heart));panel.append(box);}
  }
  function weather(){
    const m=IslandSeason.minute(),date=new Date(window.__islandNow||Date.now()),hour=date.getHours()+date.getMinutes()/60;windowPane.dataset.sky=IslandCalendar.weather(IslandSeason.day(),m,IslandSeason.current().name);
    windowPane.classList.toggle('night',hour<5.8||hour>18.7);
  }
  weather();setInterval(weather,60000);
  function render(){
    const s=state(),v=s.lab.shop;
    gold.hidden=s.level<3; // 12/07 황금 주문은 Lv.3부터
    offer.hidden=!v.offer;if(v.offer){offer.textContent=['◌','♟','▣'][v.offer.type];offer.dataset.type=v.offer.type;offer.setAttribute('aria-label',tr(momentNames[v.offer.type]));}
    gift.hidden=!s.noticeLevel;
    fitControls();
    if(activeMoment!=null && v.offer?.id!==activeMoment && panel.open)close();
    const unlocked=Math.min(16,Math.floor(s.served/5));
    // 11/25 사용자: 하다 보면 판이 내려오는 것 → 선반은 늘 한 줄(가장 새로 받은 8개)이라 판 자리가 안 바뀌어요
    hero.dataset.shelves='side'; // 12/1 시안 A: 선반 소품 줄을 안 보여서 방 배치가 늘 같게
    const firstProp=Math.max(0,unlocked-8);
    if(shelf.dataset.from!==String(firstProp)){shelf.replaceChildren();shelf.dataset.from=String(firstProp);}
    while(shelf.children.length>unlocked-firstProp)shelf.lastChild.remove();
    while(shelf.children.length<unlocked-firstProp){
      const col=shelf.children.length,i=firstProp+col,row=0;
      const b=button(shelf,'shelf-prop',tr(shelfNames[i]),()=>{motion(b,'shelf-touch',wiggle,630);playClip('foods/glass_01');});
      b.style.left=(row?5.4+col*11.2:13+col*10.7)+'%';
      b.style.top=(row?32.5:15.3)+'%';b.append(sprite('prop-'+i));
    }
    getCards().forEach(({card},i)=>{
      const o=s.active[i],guest=o.guest,portrait=card.querySelector('.portrait'),n=Math.floor((v.friends[guest]||0)/4);
      portrait.style.setProperty('--phase',(-i*1.3)+'s');portrait.dataset.guest=guest;
      const prev=slots[i];slots[i]={id:o.id,guest};
      if(prev&&(prev.id!==o.id||prev.guest!==guest))setTimeout(()=>{if(!slots[i].served&&portrait.isConnected)changeGuest(portrait,prev.guest,false);},0);
      let b=card.querySelector('.friend-key');
      if(!b){b=button(card,'friend-key','',()=>{page(names[guest]);const row=el('div','friend-pages');panel.append(row);
        const hearts=Math.floor((state().lab.shop.friends[guest]||0)/4);
        for(let h=1;h<=5;h++){const key=button(row,'',names[guest]+' '+h,()=>story(guest,h));key.textContent=h<=hearts?'♥':'♡';key.disabled=h>hearts;
          if(h<=hearts)key.append(keepsake(Game.guests.indexOf(guest)*5+h-1));}
      });b.style.left=([4,37,70][i])+'%';}
      b.textContent=(n?'♥':'♡')+n;b.setAttribute('aria-label',names[guest]+' '+n+'/5');
    });

  }
  // 11/25 사용자: 다른 동물 나오는 것도 더 자연스럽게 → 온 손님은 옆으로 걸어 나가고, 새 손님이 같은 쪽에서 걸어 들어와요(발걸음마다 통통)
  const slots=[];
  function steps(from,to,n,hop){ // 걸음: 좌우로 기울며 통통
    const out=[];
    for(let k=0;k<=n*2;k++){const u=k/(n*2),x=from+(to-from)*u,mid=k%2;
      out.push({offset:u,translate:x.toFixed(1)+'% '+(mid?-hop:0)+'%',rotate:(mid?(k%4===1?-4:4):0)+'deg',easing:mid?'ease-in':'ease-out'});}
    return out;
  }
  function changeGuest(p,from,happy){
    if(media.matches)return;
    if(!p.getBoundingClientRect().width)return; // 12/3 손님 한 명만 보일 때 숨은 자리는 움직이지 않아요
    const gone=happy?sprite(from+'-happy'):picture('visitor-'+from),st=getComputedStyle(p),box=p.getBoundingClientRect(),area=hero.getBoundingClientRect();
    hero.querySelectorAll('.departing').forEach(d=>{if(d.style.left===p.style.left)d.remove();}); // 같은 자리에서 먼저 가던 손님은 바로 비켜요
    gone.className='departing portrait';gone.style.cssText=p.style.cssText;gone.style.top=st.top;gone.style.height=st.height;gone.style.animation='none';
    const mid=box.x+box.width/2-area.x,side=mid<area.width*.4?-1:mid>area.width*.6?1:1; // 가까운 쪽으로(가운데는 오른쪽 손님 뒤로) 나가요
    const far=(side<0?mid+box.width*.6:area.width-mid+box.width*.6)/box.width*100,n=Math.max(2,Math.round(far/75));
    const bow=happy?540:160,walk=170*n,ms=bow+walk; // 고마워서 폴짝폴짝 한 뒤 걸어가요
    p.after(temporary(gone,ms+60));
    const first=happy?[{offset:0,translate:'0 0'},{offset:.16,translate:'0 -9%'},{offset:.34,translate:'0 0'},{offset:.5,translate:'0 -6%'},{offset:.66,translate:'0 0'},{offset:1,translate:'0 0'}]:[{translate:'0 0'},{translate:'0 0'}];
    motion(gone,'guest-bye',first,bow);
    const a=gone.animate(steps(0,side*far,n,6),{duration:walk,delay:bow,fill:'forwards'});a.id='guest-walk';a.onfinish=()=>gone.remove();
    const wait=ms-120; // 앞 손님이 거의 나갔을 때 새 손님이 들어와요
    const b=p.animate(steps(side*far,0,n,6),{duration:walk,delay:wait,fill:'backwards'});b.id='guest-hi';
    b.onfinish=()=>motion(p,'guest-arrive',[{scale:'1.04 .95'},{scale:'.98 1.03'},{scale:'1'}],260);
  }
  let nextGuest=0;
  const visible=()=>!document.hidden&&!play.hidden&&!root.querySelector('dialog[open]');
  function pose(p,file,ms){
    if(!p)return;
    const src=p.src,who=p.dataset.guest;p.src=srcOf(file);setTimeout(()=>{if(p.isConnected&&p.dataset.guest===who&&p.src.endsWith('/'+file+'.webp'))p.src=src;},ms);
  }
  setInterval(()=>{
    if(!visible()||media.matches)return;
    const card=getCards()[nextGuest++%3]?.card,p=card?.querySelector('.portrait');
    if(p){pose(p,p.dataset.guest+'-blink',p.dataset.guest==='cat'?650:180);
      motion(p,p.dataset.guest==='cat'?'cat-yawn':'guest-blink',[{rotate:'0deg'},{rotate:'2deg'},{rotate:'0deg'}],360);}
    const slimes=root.querySelectorAll('.living-tile:not(.looking)');
    const blink=slimes[nextGuest%Math.max(1,slimes.length)];
    if(blink){const im=blink.firstChild;face(blink,'blink');setTimeout(()=>{if(blink.firstChild===im&&!blink.classList.contains('looking'))face(blink,0);},155);}
  },1800);
  let hintTimer;
  function scheduleHint(){
    clearTimeout(hintTimer);
    hintTimer=setTimeout(()=>{scheduleHint();if(!visible()||media.matches||dragSprite||getGame().state.tut)return;
      const game=getGame(),seen=new Map();
      for(const [i,c] of cells.entries()){
        const k=c.dataset.kind,box=game.giftKind(k);
        if(!k)continue;
        let partner;
        for(const [other,j] of seen){
          const same=k===other&&(game.nextSlime(k)||Game.bonus.some(line=>line.includes(k)&&line.indexOf(k)<line.length-1));
          if(same||(box && box!==Game.gifts.at(-1) && box===game.giftKind(other))||game.wildPair(k,other)||game.wildPair(other,k)){partner=j;break;}
        }
        if(partner!==undefined){[partner,i].forEach(j=>motion(cells[j].firstChild,'idle-pair',wiggle,650));break;}
        seen.set(k,i);
      }
    },6000);
  }
  root.addEventListener('pointerdown',scheduleHint,true);root.addEventListener('keydown',scheduleHint,true);root.addEventListener('click',scheduleHint,true);scheduleHint();
  const faceCache=new Map();
  function face(cell,mode){
    const im=cell.firstElementChild,k=cell.dataset.kind;
    if(!im||!shopEyes[k]||!im.naturalWidth)return;
    let layer=cell.querySelector('.eye-pose');
    if(!mode){layer?.remove();im.style.visibility='';return;}
    if(layer?.dataset.mode===String(mode))return;
    const key=k+mode;
    if(!faceCache.has(key)){
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
      const ratio=Math.min(1,150/Math.max(im.naturalWidth,im.naturalHeight));
      const w=canvas.width=Math.round(im.naturalWidth*ratio),h=canvas.height=Math.round(im.naturalHeight*ratio);
      ctx.drawImage(im,0,0,w,h);
      for(const [left,y,right] of shopEyes[k]){
        const radius=Math.max(2,Math.round((right-left)*w*.25));
        for(const eye of [left,right]){
          const x=Math.round(eye*w),cy=Math.round(y*h),d=radius*2;
          ctx.save();ctx.beginPath();ctx.ellipse(x,cy,radius,radius*1.15,0,0,Math.PI*2);ctx.clip();
          ctx.drawImage(im,(x-radius)/ratio,(cy-radius*1.9)/ratio,d/ratio,1/ratio,x-radius,cy-radius*1.2,d,d*1.3);
          if(mode==='blink'){
            ctx.strokeStyle='#713748';ctx.lineWidth=Math.max(1,radius*.42);ctx.beginPath();ctx.moveTo(x-radius*.77,cy);ctx.quadraticCurveTo(x,cy+radius*.6,x+radius*.77,cy);ctx.stroke();
          }else{
            const shift=Math.sign(mode)*Math.max(1,radius*.42);
            ctx.drawImage(im,(x-radius)/ratio,(cy-radius)/ratio,d/ratio,d/ratio,x-radius+shift,cy-radius,d,d);
          }
          ctx.restore();
        }
      }
      faceCache.set(key,canvas);
    }
    const src=faceCache.get(key);
    if(!layer){layer=document.createElement('canvas');layer.className='eye-pose';layer.style.cssText=im.style.cssText;cell.append(layer);}
    layer.width=src.width;layer.height=src.height;layer.getContext('2d').drawImage(src,0,0);
    layer.dataset.mode=mode;im.style.visibility='hidden';
  }
  let gazeFrame=0,dragSprite;
  function release(){dragSprite?.remove();dragSprite=null;root.querySelectorAll('.lifted').forEach(c=>c.classList.remove('lifted'));cancelAnimationFrame(gazeFrame);gazeFrame=0;root.querySelectorAll('.looking').forEach(c=>{if(c.classList.contains('living-tile'))face(c,0);c.classList.remove('looking');c.style.removeProperty('--look');});}
  function look(i,x,y){
    if(media.matches||gazeFrame)return;
    gazeFrame=requestAnimationFrame(()=>{gazeFrame=0;
      if(!dragSprite){dragSprite=floating(picture(cells[i].dataset.kind),0,0,cells[i].clientWidth*.96);dragSprite.classList.add('drag-sprite');cells[i].classList.add('lifted');dragSprite._x=x;dragSprite._y=y;} /* 12/25 집은 자리는 흐리게, 든 것은 조금 크게 + 움직이는 쪽으로 늦게 기울며 늘어나요 */
      if('translate' in dragSprite.style){const vx=x-dragSprite._x,vy=y-dragSprite._y,k=Math.min(.16,Math.hypot(vx,vy)*.006),up=Math.abs(vy)>Math.abs(vx);dragSprite._x=x;dragSprite._y=y;dragSprite.style.rotate=Math.max(-16,Math.min(16,-vx*1.4))+'deg';dragSprite.style.scale=up?(1-k)+' '+(1+k):(1+k)+' '+(1-k);clearTimeout(dragSprite._t);const d=dragSprite;d._t=setTimeout(()=>{d.style.rotate='0deg';d.style.scale='1 1';},70);}
      if('translate' in dragSprite.style)dragSprite.style.translate=x+'px '+y+'px';else dragSprite.style.transform='translate('+x+'px,'+y+'px)'; // rotate·scale 이 자리를 밀지 않게 따로
      for(const c of [...root.querySelectorAll('.living-tile'),...root.querySelectorAll('.portrait')]){
      const [cx,cy]=center(c),same=c.dataset.kind===cells[i].dataset.kind;
      if(c.classList.contains('living-tile'))face(c,Math.sign(x-cx));
      c.style.setProperty('--look',Math.sign(x-cx)*(same?9:3)+'deg');c.classList.add('looking');
    }});
  }
  function effect(r,old,deliveryOrigin){
    if(r.event==='gold'&&panel.open){openGold();playClip('foods/marble_02');}
    if(r.scene)setTimeout(()=>story(r.guest,r.scene,true),media.matches?0:700);
    const c=cells[r.index],kind=c?.dataset.kind;
    const discovered=state().lab.shop.seen.filter(k=>!(old.lab.shop.seen||old.lab.album).includes(k));
    if(discovered.length){
      const first=discovered.includes(kind)?kind:discovered[0],cell=cells[state().tiles.indexOf(first)];
      /* 11/25 사용자: 위에 뜨던 이름표도 뺌 */
      if(cell){
        const light=el('i','discovery-halo');cell.append(temporary(light,940));
        motion(light,'spotlight',[{opacity:.3,scale:'.82'},{offset:.28,opacity:1},{opacity:0,scale:'1.1'}],940);
      }
    }
    if(r.event==='serve'){

      if(Math.floor(state().served/5)>Math.floor(old.served/5)&&state().served<=80){
        motion(shelf.lastChild,'prop-drop',[{translate:'0 -90%',opacity:0},{offset:.55,translate:'0 0',opacity:1},{offset:.75,translate:'0 -18%'},{translate:'0 0'}],720);
        for(const {card} of getCards())motion(card.querySelector('.portrait'),'look-up',[{transform:'none'},{offset:.35,transform:'translateY(-3px) rotate(-6deg)'},{offset:.75,transform:'translateY(-3px) rotate(-6deg)'},{transform:'none'}],950);
      }
    }
    if(media.matches&&deliveryOrigin){
      const portrait=getCards()[r.slot].portrait;
      slots[r.slot].served=true;
      pose(portrait,r.guest+'-happy',800);
    }
    if(media.matches)return;
    if(r.event==='generate'){
      motion(cells[r.source].firstChild,'bottle-shake',[{rotate:'-7deg'},{rotate:'8deg',scale:'1.12 .88'},{rotate:'-4deg'},{rotate:'0deg'}],270);
      arc(picture(kind),center(cells[r.source]),center(c),c.clientWidth*.76,'bottle-arc',330,80);
      motion(c.firstChild,'birth',[{opacity:0,offset:0},{opacity:0,offset:.8},{opacity:1}],430);splash(c,kind,false,350);
    }
    if(r.event==='land'||r.event==='merge')motion(c,'tile-land',squash,380);
    if(r.event==='merge'){
      const ring=el('i','merge-ring');c.append(temporary(ring,400));motion(ring,'flash-ring',[{scale:'.35',opacity:1},{scale:'1.15',opacity:0}],275,70);
      splash(c,kind,false,130);/* 11/25 사용자: 합칠 때마다 나오던 얼굴 말풍선 뺌 */
      if(performance.now()-lastFusion<=2000)motion(q('.paper'),'chain-bounce',[{scale:'1.008 .992'},{scale:'.996 1.004'},{scale:'1'}],260);lastFusion=performance.now();
    }
    if(r.event==='serve'){
      const p=getCards()[r.slot].card.querySelector('.portrait'),hand=center(p);hand[1]+=p.clientHeight*.31;
      slots[r.slot].served=true;changeGuest(p,r.guest,true);
      if(deliveryOrigin?.width){
        const {x,y,width,height}=deliveryOrigin;
        arc(picture(r.kind),[x+width/2,y+height/2],hand,width,'delivery',370);
      }else{
        r.supplies.forEach(i=>arc(picture(old.tiles[i]),center(cells[i]),hand,30,'delivery',370));
      }
      splash(p,null,true,deliveryOrigin?370:260);
      const wallet=role('jelly'),total=state().jelly,token=++walletToken,n=Math.min(6,r.income),destination=center(wallet);
      wallet.textContent=total-r.income;
      for(let j=1;j<=n;j++){
        const im=new Image();im.src='img/research/jelly.webp';const delay=j*Math.min(44,Math.floor(540/n));
        arc(im,hand,destination,18,'coin-hop',300,delay);
        setTimeout(()=>{if(token===walletToken&&state().jelly===total)wallet.textContent=total-r.income+Math.round(r.income*j/n);},300+delay);
      }
    }
    if(r.levelUp){const glow=el('i','level-glow');play.append(temporary(glow,900));motion(glow,'shop-light',[{opacity:0},{offset:.3,opacity:.7},{opacity:0}],900);}
  }
  let lastFusion=-Infinity;
  media.addEventListener('change',()=>{if(media.matches){release();document.querySelectorAll('[data-lab-effect]').forEach(n=>n.remove());root.getAnimations?.({subtree:true}).forEach(a=>a.cancel());}});
  function memories(section){
    const album=section(tr('단골들의 선물'),'friend-album');
    for(const [i,guest] of Game.guests.entries()){
      const hearts=Math.floor((state().lab.shop.friends[guest]||0)/4);
      const row=el('div','keepsakes');row.append(picture('visitor-'+guest,names[guest]));
      for(let h=1;h<=5;h++){
        const gift=keepsake(i*5+h-1),b=button(row,'',names[guest]+' · '+(h<=hearts?gift.alt:h+'/5'),()=>story(guest,h));
        if(h<=hearts)b.append(gift);else{b.textContent='♡';b.disabled=true;}
      }
      album.append(row);
    }
  }
  return {render,effect,look,release,memories};
}
