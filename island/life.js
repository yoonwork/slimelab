// Calendar, mailbox, field inventory and receipts. Read the current record for every action.
const IslandLife = (() => {
  const E=IslandEconomy, key='slimelab.island.life.v1', journal='slimelab.island.transaction.v1';
  const wallet='slime-starter-trial-v2', decor='slimelab.island.decor.v1';
  const valid=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
  const read=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}};
  const counts=(obj,accept)=>Object.fromEntries(Object.entries(obj||{}).filter(([k,n])=>accept(k)&&valid(n,999)&&n));
  const crop=id=>Object.hasOwn(E.crops,id);
  // 12/09 사용자 '어려운 거 말고 돌을 가져다줘·잡초 줘 · 돌은 계속 생기고 · 꽃게 잡아 달라': 섬에서 바로 하는 쉬운 부탁.
  // 돌·잡초·꽃게는 섬 바닥에서 A로 주워요(favours.js IslandGather). 젤리는 다른 부탁과 같은 크기.
  const EASY=[
    {id:'f17',name:'돌 3개 가져다주기',event:'pickStone',qty:3,level:1,reward:12},
    {id:'f18',name:'잡초 3개 뽑아 주기',event:'pullWeed',qty:3,level:1,reward:12},
    {id:'f19',name:'꽃게 한 마리 잡아 주기',event:'catchCrab',qty:1,level:1,reward:14}];
  const pool=E.favours.concat(EASY.filter(f=>!E.favours.some(q=>q.id===f.id)));
  const definitions=new Map(pool.map(f=>[f.id,f]));
  const LAB={generate:1,merge:1,serve:1},EASYEV={pickStone:1,pullWeed:1,catchCrab:1};
  const FIELD_CELLS=16; // 12/09 텃밭 안 밭 칸 수(repair.js FIELD.plots 와 같게)
  // 12/09 지금 할 수 있는 부탁만 내요: 씨앗·밭·핀 꽃·도끼·카페처럼 아직 없는 것이 있어야 하는 부탁은 생길 때까지 안 나와요.
  // 연구소 창에서 날이 바뀌어도 여기서 고르므로 섬 화면 없이 저장만 읽어요.
  function doable(f,s,day=IslandSeason.day(),lv=1){
    const ev=f.event;if(LAB[ev]||EASYEV[ev])return true;
    const d=read(decor)||{},list=k=>Array.isArray(d[k])?d[k].filter(p=>Array.isArray(p)&&typeof p[0]==='string'):[],put=list('put'),gh=list('gh');
    const own=d.own&&typeof d.own==='object'?d.own:{},fl=d.flowers&&typeof d.flowers==='object'?d.flowers:{};
    const placed=id=>put.filter(p=>p[0]===id).length+gh.filter(p=>p[0]===id).length,spare=id=>valid(own[id])&&own[id]>placed(id);
    const has=id=>put.some(p=>p[0]===id),plants=s?.plants||{};
    const farm=()=>{const o=read('slimelab.island.places.v1')?.p?.orchard;return !!o&&!!o.fin&&o.farm===1;};
    if(ev==='waterFlower')return has('03-1')||spare('03-1');
    if(ev==='placePath')return Object.keys(own).some(id=>/^05-\d+$/.test(id)&&spare(id));
    if(ev==='placeDecor')return Object.keys(own).some(id=>!/^(w-|13-1$)/.test(id)&&spare(id));
    if(ev==='plantCrop')return Object.values(s?.seeds||{}).some(n=>n>0)&&(put.some(p=>p[0]==='05-8'&&!plants[p[1]+','+p[2]])||spare('05-8')||farm()&&(read('slimelab.island.bag.v1')?.tool?.hoe?Object.keys(plants).filter(k=>fieldAt(k)>=0).length<FIELD_CELLS:(read('slimelab.island.places.v1')?.p?.orchard?.till||[]).some(i=>!plants['99,'+i]))); // 12/10 괭이가 없으면 갈아 둔 빈 칸만
    if(ev==='harvestPlot')return Object.entries(plants).some(([pos,p])=>day-p.day>=E.crops[p.id].days&&(fieldAt(pos)>=0?farm():has('05-8')&&put.some(q=>q[0]==='05-8'&&q[1]+','+q[2]===pos)));
    if(ev==='sellCropUnit')return Object.values(s?.produce||{}).reduce((a,n)=>a+n,0)>=f.qty;
    if(ev==='pickFlower')return put.some(p=>/^s-\d$/.test(p[0])&&Number.isInteger(p[4])&&day-p[4]>=2);
    if(ev==='craftStone')return (own['05-1']||0)>placed('05-1')&&E.bench.recipes.some(r=>r.level<=lv&&(!r.requiresBuilding||has(r.requiresBuilding))&&Object.entries(r.materials).every(([k,n])=>!k.startsWith('flower:')||(fl[k.slice(7)]||0)>=n));
    if(ev==='chopWood')return !!read('slimelab.island.bag.v1')?.tool?.axe&&put.some(p=>/^0[12]-/.test(p[0]));
    if(ev==='visitCafe')return has('13-2');
    return true;
  }
  // 날마다 정해진 순서로 섞어요(같은 날엔 늘 같은 부탁)
  const rank=(id,day,salt)=>{let h=Math.imul(day*374761393+salt*668265263+(parseInt(id.slice(1),10)||0)*982451653|0,1274126177);h=Math.imul(h^h>>>13,1103515245);return (h^h>>>16)>>>0;};
  const mix=(list,day,salt)=>list.slice().sort((a,b)=>rank(a.id,day,salt)-rank(b.id,day,salt));
  // 하루 3개: 쉬운 섬 부탁(돌·잡초·꽃게) 하나는 꼭, 다른 섬 부탁 하나, 연구소 부탁(꺼내기·합치기·손님)은 많아야 하나. 같은 일은 하루에 한 번만
  function plan(day,level,s){
    const ok=pool.filter(f=>f.level<=level&&(!s||doable(f,s,day,level)));
    const easy=mix(ok.filter(f=>EASYEV[f.event]),day,1),isle=mix(ok.filter(f=>!EASYEV[f.event]&&!LAB[f.event]),day,2),lab=mix(ok.filter(f=>LAB[f.event]),day,3);
    return [easy[0],isle[0],lab[0],easy[1],isle[1],easy[2],...isle.slice(2)].filter(Boolean);
  }
  function offers(day,level,s) {
    const out=[],used=new Set();
    for(const f of plan(day,level,s)){if(out.length>=E.favoursPerDay)break;if(used.has(f.event))continue;used.add(f.event);out.push(f.id);}
    return out;
  }
  // 12/09 옛 저장: 오늘 이미 받은 부탁 중 손대지 않은 것만 한 번 다시 골라요 — 못 하는 것은 할 수 있는 것으로, 연구소 부탁은 하나만, 쉬운 섬 부탁이 없으면 하나 넣어요.
  // 하는 중(n>0)이거나 다 받은 부탁은 그대로 둬요.
  function refit(s,day,level){
    const ids=Object.keys(s.tasks),def=id=>definitions.get(id),fresh=id=>s.tasks[id].n===0&&!s.tasks[id].claimed;
    const drop=new Set(ids.filter(id=>fresh(id)&&!doable(def(id),s,day,level)));
    const kept=()=>ids.filter(id=>!drop.has(id)),labs=()=>kept().filter(id=>LAB[def(id).event]);
    for(const id of labs().reverse())if(labs().length>1&&fresh(id))drop.add(id);
    if(!drop.size&&!kept().some(id=>EASYEV[def(id).event])){const k=kept().filter(fresh).sort((a,b)=>!!LAB[def(b).event]-!!LAB[def(a).event])[0];if(k)drop.add(k);}
    if(!drop.size)return false;
    const events=new Set(kept().map(id=>def(id).event)),lab=labs().length>0;
    const next=plan(day,level,s).filter(f=>!s.tasks[f.id]&&!(lab&&LAB[f.event]));
    const tasks={};let changed=false;
    for(const id of ids){
      if(!drop.has(id)){tasks[id]=s.tasks[id];continue;}
      const f=next.find(q=>!events.has(q.event)&&!tasks[q.id]);
      if(f){tasks[f.id]={n:0,claimed:false};events.add(f.event);changed=true;}else{tasks[id]=s.tasks[id];events.add(def(id).event);}
    }
    if(changed)s.tasks=tasks;
    return changed;
  }
  function readable(){
    return localStorage.getItem(key)===null||read(key)?.version===1;
  }
  function load() {
    let s=read(key); if(s?.version!==1) s={};
    const tasks={};
    for(const [id,v] of Object.entries(s.tasks||{})) if(definitions.has(id)&&valid(v?.n)&&typeof v.claimed==='boolean') tasks[id]={n:Math.min(v.n,definitions.get(id).qty),claimed:v.claimed};
    const plants={};
    for(const [pos,v] of Object.entries(s.plants||{})) if(/^-?\d{1,2},-?\d{1,2}$/.test(pos)&&crop(v?.id)&&valid(v.day)) plants[pos]={id:v.id,day:v.day,minute:valid(v.minute,1439)?v.minute:0};
    return {version:1,starter:s.starter===true,orders:Array.isArray(s.orders)?s.orders.filter(o=>typeof o?.id==='string'&&valid(o.day)&&valid(o.qty,999)&&o.qty):[],recent:Array.isArray(s.recent)?s.recent.filter(id=>typeof id==='string'):[],claimed:Array.isArray(s.claimed)?s.claimed.filter(n=>valid(n,30)&&n):[],seeds:counts(s.seeds,crop),produce:counts(s.produce,crop),plants,
      legacyGreenhouse:s.legacyGreenhouse===true || (s.version!==1 && read('slimelab.island.v1')?.shopAt>0 && read(wallet)?.level>=22),
      day:valid(s.day)?s.day:0,tasks,swapped:s.swapped===true,units:valid(s.units, E.saleUnits)?s.units:0,sales:valid(s.sales,E.saleJelly)?s.sales:0,
      cafeBuilt:valid(s.cafeBuilt)?s.cafeBuilt:null,cafePaid:s.cafePaid===true,fit:valid(s.fit)?s.fit:0};
  }
  // A readwrite IndexedDB transaction on the same store is exclusive across
  // windows. Run the synchronous localStorage action in its request callback.
  let lockDatabase;
  function openLockDatabase() {
    if (!lockDatabase) {
      lockDatabase = new Promise((resolve, reject) => {
        const open = indexedDB.open('slimelab.island.locks', 1);
        open.onupgradeneeded = () => open.result.createObjectStore('economy');
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      }).catch(error => { lockDatabase = null; throw error; });
    }
    return lockDatabase;
  }
  function serial(action) {
    const run = () => migrate() && action();
    const locks = globalThis.navigator?.locks;
    if (locks) return locks.request('slimelab.island.economy', run);
    return openLockDatabase().then(db => new Promise((resolve, reject) => {
      const tx = db.transaction('economy', 'readwrite');
      const request = tx.objectStore('economy').get('lock');
      let result;
      request.onsuccess = () => {
        try { result = run(); } catch (error) { reject(error); }
      };
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
    })).catch(() => false);
  }
  function recover() {
    const j=read(journal);
    if(!j||j.version!==1||!Array.isArray(j.rows)){ // 12/08 아스트라 검토: 읽을 수 없는 거래 일지가 남아 있으면 이후 거래가 계속 막혔어요 → 따로 옮겨 두고 지워요
      try{const raw=localStorage.getItem(journal);if(raw!==null){localStorage.setItem(journal+'.bad',raw);localStorage.removeItem(journal);}}catch{return false;}
      return true;}
    const keys=[key,decor,wallet,'slime-mission','slime-checkin','slime-jelly','slime-key-rewards','slime-merge-v2','slimelab.island.bag.v1','slimelab.house.lab.v1','slimelab.island.xp.v1','slimelab.house.rooms.v1','slimelab.house.grow.v1','slimelab.house.construction.v1','slimelab.island.story.v2','slimelab.island.v1','slimelab.myroom.theme.v1','slimelab.island.places.v1'];
    try{
      for(const row of j.rows){
        if(!Array.isArray(row))continue;
        const [k,before,after]=row;
        if (!keys.includes(k) || typeof after !== 'string') continue;
        const current = localStorage.getItem(k);
        if (current === before) localStorage.setItem(k, after);
        else if (k === 'slime-mission' && current !== after) {
          const paid = JSON.parse(after), latest = JSON.parse(current);
          if (latest?.date === paid.date) {
            latest.got = {...latest.got, ...paid.got};
            if (paid.bonus) latest.bonus = 1;
            localStorage.setItem(k, JSON.stringify(latest));
          }
        }
      }
      localStorage.removeItem(journal);return true;
    }catch{return false;}
  }
  function commit(entries) {
    if(localStorage.getItem(journal)!==null){recover();return false;}
    if(entries.some(([k])=>k===key) && !readable())return false;
    if(entries.some(([k,v])=>k===wallet && !valid(v?.jelly)))return false;
    const rows=entries.map(([k,v])=>[k,localStorage.getItem(k),JSON.stringify(k===wallet ? checkpoint(v) : v)]);
    let written=0;
    try {
      localStorage.setItem(journal,JSON.stringify({version:1,rows}));
      for(const [k,,v] of rows){localStorage.setItem(k,v);written++;}
      localStorage.removeItem(journal);return true;
    }catch{
      try{
        for(const [k,b] of rows.slice(0,written).reverse()) b===null?localStorage.removeItem(k):localStorage.setItem(k,b);
        localStorage.removeItem(journal);
      }catch{} // Keep the journal if recovery must finish on reopening.
      return false;
    }
  }
  function reset(s,today,level) {
    if(today<=s.day)return;
    Object.assign(s,{day:today,units:0,sales:0,cafePaid:false,swapped:false,fit:today,tasks:Object.fromEntries(offers(today,level,s).map(id=>[id,{n:0,claimed:false}]))});
  }
  function state() {
    if(!recover())return load();
    const s=load(),day=IslandSeason.day();
    if(day>s.day&&readable()){reset(s,day,E.levelOf(read(wallet)));commit([[key,s]]);}
    else if(day===s.day&&s.fit!==day&&readable()){refit(s,day,E.levelOf(read(wallet)));s.fit=day;commit([[key,s]]);} // 12/09 옛 저장은 오늘 한 번만
    return s;
  }
  function progress(s,event,n=1) {
    for(const [id,row] of Object.entries(s.tasks)){const f=definitions.get(id);if(f.event===event&&!row.claimed)row.n=Math.min(f.qty,row.n+n);}
  }
  function transact(fn) {
    if(!readable())return false;
    const s=state(), extra=[],change=fn(s,extra);
    if(!Number.isSafeInteger(change))return false;
    if(change){
      const entry=walletEntry(change);
      if(!entry)return false;
      extra.push(entry);
    }
    const ok=commit([[key,s],...extra]);if(ok&&extra.some(([k])=>k===decor))SlimeDecor.reload();return ok;
  }
  function initialWallet(){
    return {version:3,level:1,xp:0,served:0,energy:100,jelly:8,boxV:1,diamonds:0,tiles:Array.from({length:63},(_,i)=>i===24||i===31?'pinkP2':''),items:2,tut:1,active:[ // 12/3 새 아이템: 생산기는 부품을 합쳐 만들어요
      {id:0,guest:'doctor',kind:'pinkS2',qty:1,reward:4},{id:1,guest:'squirrel',kind:'pinkS1',qty:2,reward:4},{id:2,guest:'cat',kind:'pinkS4',qty:1,reward:15}]};
  }
  const level=()=>E.levelOf(read(wallet));
  const shopLevel = () => globalThis.IslandPlaces?.labLevel() ?? level();
  const pending=(s=state())=>{if(!readable())return [];const lv=level();return Object.keys(E.gifts).map(Number).filter(l=>l<=lv&&(!s.claimed.includes(l)||l===1&&!s.starter));};
  function contents(lv,s){return lv===1&&s.claimed.includes(1)?{'05-8':1,'seed:strawberry':1}:E.gifts[lv];}
  function gifts() {
    return transact((s,entries)=>{
      const raw=read(decor);if(localStorage.getItem(decor)!==null&&(!raw||typeof raw!=='object'||Array.isArray(raw)))return; // 12/08 아스트라 검토: 꾸미기 기록을 못 읽으면 선물을 미뤄요(덮어써서 원본이 사라지지 않게)
      const d=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
      for(const field of ['own','flowers'])if(!d[field]||typeof d[field]!=='object'||Array.isArray(d[field]))d[field]={};
      const pockets=globalThis.SlimeBag?.slots?.(),space=pockets?new Set(pockets.map(o=>o.k+':'+o.id)):null;
      let changed=false;
      for(const lv of pending(s)){
        const lines=Object.entries(contents(lv,s)).map(([id,n])=>id.startsWith('seed:')?[s.seeds,id.slice(5),n]:id.startsWith('flower:')?[d.flowers,id.slice(7),n]:[d.own,id,n]);
        for(const [bag,id] of lines)if(!valid(bag[id]))delete bag[id];
        if(lines.some(([bag,id,n])=>id!=='05-8'&&(bag[id]||0)+n>999))continue;
        if(space){
          const newSlots=lines.filter(([bag,id])=>bag!==d.own&&!space.has((bag===s.seeds?'seed:':'flower:')+id));
          if(newSlots.length && space.size+newSlots.length>SlimeBag.cap())continue;
          for(const [bag,id] of newSlots)space.add((bag===s.seeds?'seed:':'flower:')+id);
        }
        for(const [bag,id,n] of lines)bag[id]=(bag[id]||0)+n;
        s.recent=[...Object.keys(contents(lv,s)),...s.recent].filter((id,i,a)=>a.indexOf(id)===i);changed=true;if(lv===1)s.starter=true;if(!s.claimed.includes(lv))s.claimed.push(lv);
      }
      if(changed){entries.push([decor,d]);return 0;}
    });
  }
  const todayOK=s=>s.day===IslandSeason.day();
  const record=(event,n=1)=>transact(s=>{if(todayOK(s)&&Object.keys(s.tasks).some(id=>definitions.get(id).event===event)){progress(s,event,n);return 0;}});
  const addTask=id=>transact(s=>{if(todayOK(s)&&definitions.has(id)&&!s.tasks[id]){s.tasks[id]={n:0,claimed:false};return 0;}});   // 12/10 섬 문자 부탁: 오늘 부탁에 하나 더 넣어요
  const claim=id=>transact(s=>{const f=definitions.get(id),v=s.tasks[id];if(todayOK(s)&&f&&v&&!v.claimed&&v.n>=f.qty){v.claimed=true;return f.reward;}});
  const swap=(id,watered=false)=>transact(s=>{if(todayOK(s)&&!s.swapped&&!s.tasks.f07&&s.tasks[id]&&!s.tasks[id].claimed){delete s.tasks[id];s.tasks.f07={n:watered?1:0,claimed:false};s.swapped=true;return 0;}});
  const buySeed=id=>transact(s=>{const c=E.crops[id];if(c&&c.level<=shopLevel()&&(s.seeds[id]||0)<999&&(!globalThis.SlimeBag||SlimeBag.room('seed',id))){s.seeds[id]=(s.seeds[id]||0)+1;return -c.seedPrice;}});
  // 12/09 사용자 '밭 다 고치고 나서 뭐 심을 수 있게 · 밭 고치기가 끝나면 씨앗 주고 작물 자라게 · 흙 칸 하나에 하나씩 · 밭 갈면 네모가 하나씩':
  // 텃밭과 과수원(places.js orchard)을 다 고치면 문 앞 땅을 한 칸씩 갈아 밭으로 쓸 수 있어요(칸 자리·그림·움직임은 repair.js FIELD).
  // 심은 것은 마당 밭과 같은 plants 에 적고, 자리 이름만 '99,0' '99,1' …(= 밭 표의 몇 번째 칸. 섬에 없는 칸이라 마당 밭·꾸미기 물건과 안 겹치고, 밭 자리를 옮겨도 그대로 따라가요).
  // 장소 저장(slimelab.island.places.v1 → p.orchard)에 적는 것: farm = 밭이 열렸다고 알려 줌 · gift = 씨앗 선물 받음 · till = 갈아 둔 칸 번호들.
  // FIELD_SEEDS = 밭이 열릴 때 한 번 주는 씨앗(종류: 개수) ← 개수는 여기서 바꿔요.
  const FIELD_SEEDS={carrot:2,tomato:2,cabbage:2};
  const fieldPos=i=>'99,'+i, fieldAt=pos=>{const m=/^99,(\d{1,2})$/.exec(pos);return m?Number(m[1]):-1;};
  const orchard=()=>{try{const P=globalThis.IslandPlaces;if(!P)return null;const ps=P.load(),o=ps.p.orchard;return o&&o.fin?[P,ps,o]:null;}catch{return null;}};
  // 밭 열기(한 번) + 씨앗 선물(한 번 — 예전에 이미 다 고친 사람도 여기서 받아요). 가방에 씨앗 칸이 모자라면 선물만 다음으로 미뤄요.
  // 돌려주는 값: {opened: 이번에 열렸나, got: 이번에 받은 씨앗 {종류: 개수} 또는 null}. 바뀐 게 없으면 false
  const fieldOpen=()=>{
    let out=null;
    return transact((s,extra)=>{
      out={opened:false,got:null};const found=orchard();if(!found)return;
      const [P,ps,o]=found;
      if(!o.farm){o.farm=1;out.opened=true;}
      if(!o.gift){
        const pockets=globalThis.SlimeBag?.slots?.(),have=pockets?new Set(pockets.map(q=>q.k+':'+q.id)):null;
        const fresh=have?Object.keys(FIELD_SEEDS).filter(id=>!have.has('seed:'+id)).length:0;
        if(!(fresh&&have.size+fresh>SlimeBag.cap())&&Object.entries(FIELD_SEEDS).every(([id,n])=>crop(id)&&(s.seeds[id]||0)+n<=999)){
          for(const [id,n] of Object.entries(FIELD_SEEDS))s.seeds[id]=(s.seeds[id]||0)+n;
          o.gift=1;out.got={...FIELD_SEEDS};
        }
      }
      if(!out.opened&&!out.got)return;
      extra.push([P.KEY,P.stamp(ps)]);return 0;
    })&&out;
  };
  // 밭 칸은 열린 뒤 갈아 둔 칸에만 심고 거둘 수 있어요
  const soil=pos=>{const i=fieldAt(pos);if(i<0)return SlimeDecor.put.some(p=>p[0]==='05-8'&&pos===p.slice(1,3).join(','));const f=orchard();return !!f&&f[2].farm===1&&Array.isArray(f[2].till)&&f[2].till.includes(i);};
  function canRefillSeeds(s, pos) {
    return !s.seeds.strawberry && !s.plants[pos] && soil(pos) && SlimeBag.room('seed', 'strawberry');
  }
  const refillSeeds = pos => transact(s => {
    if (!canRefillSeeds(s, pos)) return;
    s.seeds.strawberry = 3;
    return 0;
  });
  const plant=(pos,id)=>transact(s=>{if(soil(pos)&&todayOK(s)&&s.seeds[id]>0&&!s.plants[pos]){s.seeds[id]--;s.plants[pos]={id,day:s.day,minute:IslandSeason.minute()};progress(s,'plantCrop');return 0;}});
  function stage(plant, day) {
    const days=E.crops[plant.id].days,elapsed=day-plant.day;
    if(elapsed>=days)return 3;
    // One-day crops show their middle sprite before the next local midnight.
    if(days===1 && elapsed===0)return IslandSeason.minute()>=(1440+plant.minute)/2?2:1;
    return elapsed*2>=days?2:1;
  }
  // 12/09 검토 고침: 넓어진 텃밭 그림 아래(또는 텃밭 문 칸)에 깔린 꾸미기 물건을 치워요 — 꾸미기 저장과 심은 것 저장을 한 번에 바꿔요.
  //   drop=[[물건,가로,세로]] 가방으로 돌려줌 · moves=[[가로,세로,새 가로,새 세로]] 밭 흙을 심은 것(종류·심은 날 그대로)과 함께 옮김.
  //   옮길 자리가 없으면(새 자리 없음) 심은 것은 다 익었으면 수확물로, 아니면 씨앗으로 가방에 넣고 흙도 가방으로. 가방이 꽉 찼으면 그대로 둬요(절대 잃지 않게).
  const clearUnder=(drop,moves)=>{let out=null;return transact((s,extra)=>{
    const d=read(decor);if(!d||!Array.isArray(d.put))return;out={bag:0,moved:0,kept:0};
    const at=(id,c,r)=>d.put.findIndex(p=>Array.isArray(p)&&p[0]===id&&p[1]===c&&p[2]===r);
    for(const [c,r,tc,tr] of moves||[]){const i=at('05-8',c,r),from=c+','+r;if(i<0)continue;const pl=s.plants[from];
      if(Number.isInteger(tc)&&Number.isInteger(tr)&&!s.plants[tc+','+tr]&&!d.put.some(p=>Array.isArray(p)&&p[1]===tc&&p[2]===tr)){d.put[i][1]=tc;d.put[i][2]=tr;if(pl){s.plants[tc+','+tr]=pl;delete s.plants[from];}out.moved++;continue;}
      if(pl){const crop=E.crops[pl.id];
        if(crop&&stage(pl,IslandSeason.day())>=3&&(s.produce[pl.id]||0)+crop.harvest<=999&&SlimeBag.room('crop',pl.id))s.produce[pl.id]=(s.produce[pl.id]||0)+crop.harvest;
        else if(crop&&(s.seeds[pl.id]||0)<999&&SlimeBag.room('seed',pl.id))s.seeds[pl.id]=(s.seeds[pl.id]||0)+1;
        else if(crop){out.kept++;continue;}
        delete s.plants[from];}
      d.put.splice(i,1);out.bag++;}
    for(const [id,c,r] of drop||[]){const i=at(id,c,r);if(i<0)continue;if(id==='05-8'&&s.plants[c+','+r]){out.kept++;continue;}d.put.splice(i,1);out.bag++;}
    if(!out.bag&&!out.moved)return;
    extra.push([decor,d]);return 0;})&&out;};
  const harvest=pos=>transact(s=>{const p=s.plants[pos];if(!p||!soil(pos)||stage(p,IslandSeason.day())<3)return;const n=(s.produce[p.id]||0)+E.crops[p.id].harvest;if(n>999||!SlimeBag.room('crop',p.id))return;s.produce[p.id]=n;delete s.plants[pos];if(todayOK(s))progress(s,'harvestPlot');return 0;});
  const saleQty=(s,id)=>Math.max(0,Math.min(s.produce[id]||0,E.saleUnits-s.units,Math.floor((E.saleJelly-s.sales)/E.crops[id].sellEach)));
  const eat=id=>transact(s=>{if(!(s.produce[id]>0))return;s.produce[id]--;return 0;}); // 12/10 체력: 가방의 작물 하나 먹기(stamina.js)
  const sell=id=>transact(s=>{const n=saleQty(s,id);if(!todayOK(s)||!n)return;const amount=n*E.crops[id].sellEach;s.produce[id]-=n;s.units+=n;s.sales+=amount;progress(s,'sellCropUnit',n);return amount;});
  // Reverse only a transaction whose affected records still match its receipt.
  function receipt(){
    const keys=[key,wallet,decor],before=keys.map(k=>localStorage.getItem(k));
    return ()=>{
      const after=keys.map(k=>localStorage.getItem(k)),changed=keys.map((_,i)=>i).filter(i=>before[i]!==after[i]);
      return ()=>{
        if(!changed.length||changed.some(i=>localStorage.getItem(keys[i])!==after[i]))return false;
        const entries=changed.map(i=>[keys[i],before[i]===null?(keys[i]===wallet?initialWallet():{}):JSON.parse(before[i])]);
        const w=entries.find(([k])=>k===wallet);
        if(w)w[1].revision=Math.max(Date.now(),(read(wallet)?.revision||0)+1);
        const ok=commit(entries);if(ok)SlimeDecor.reload();return ok;
      };
    };
  }
  function order(id) {
    return transact(s=>{
      const seed=id.startsWith('seed:'),sign=id.startsWith('mark:'),item=id.slice(5);
      const c=E.crops[item],row=E.cart.find(row=>row.ids.includes(id));
      if(!todayOK(s)||(seed||sign ? !c||c.level>shopLevel() : !row||row.level>shopLevel()))return;
      const price=seed?c.seedPrice:sign?E.signPrice:(SlimeDecor.ITEM.get(id).normalPrice||SlimeDecor.ITEM.get(id).price);
      const prev=s.orders.find(o=>o.id===id&&o.day===IslandSeason.localDay()+1);
      if(prev&&prev.qty>=999)return;
      if(prev)prev.qty++;else s.orders.push({id,day:IslandSeason.localDay()+1,qty:1});
      return -price;
    });
  }
  function collect() {
    return transact((s,entries)=>{
      if(localStorage.getItem(decor)!==null){const r=read(decor);if(!r||typeof r!=='object'||Array.isArray(r))return false;} // 12/08 제미나이 검토: 꾸미기 기록이 깨졌으면 덮어쓰지 않아요
      const d=read(decor)||{};d.own||={};let delivered=false;
      const slots=SlimeBag.slots?new Set(SlimeBag.slots().map(o=>o.k+':'+o.id)):null;
      for(const o of s.orders){
        if(o.day>IslandSeason.localDay())continue;
        const seed=o.id.startsWith('seed:'),id=seed?o.id.slice(5):o.id.replace('mark:','mark-');
        if(seed && (slots?!slots.has('seed:'+id)&&slots.size>=SlimeBag.cap():!SlimeBag.room('seed',id)))continue;
        const bag=seed?s.seeds:d.own,n=Math.min(o.qty,id==='05-8'?o.qty:999-(bag[id]||0));
        if(n<=0)continue;
        bag[id]=(bag[id]||0)+n;o.qty-=n;delivered=true;if(seed&&slots)slots.add('seed:'+id);
        if(!seed)s.recent=[id,...s.recent.filter(k=>k!==id)];
      }
      if(delivered){s.orders=s.orders.filter(o=>o.qty);entries.push([decor,d]);return 0;}
    });
  }
  function cafe(built=false) {
    return transact(s=>{
      if(s.cafeBuilt===null)s.cafeBuilt=built?s.day:s.day-1;
      if(built)return 0;
      if(!todayOK(s))return;
      progress(s,'visitCafe');
      if(s.cafePaid||s.day<=s.cafeBuilt)return 0;
      s.cafePaid=true;
      return E.cafe;
    });
  }
  // The balance, migration flag and purchase IDs travel together in every lab save.
  // Old keys are retained so a failed write can be retried without losing either balance.
  function readWallet(raw = localStorage.getItem(wallet)) {
    return raw === null ? {...initialWallet(), jellyStarterOnly:true} : JSON.parse(raw);
  }
  function checkpoint(s) {
    return {...s,jellyCheckpoint:[s.revision,s.jelly]};
  }
  function savedBalance(s) {
    if (valid(s?.jelly)) return s.jelly;
    const copy = s?.jellyCheckpoint;
    return Array.isArray(copy) && copy[0] === s.revision && valid(copy[1]) ? copy[1] : 0;
  }
  function walletRecord(s = readWallet(), inputs = walletInputs()) {
    if (!valid(s?.jelly)) throw new Error('Unreadable jelly wallet');
    const oldReceipts = JSON.parse(inputs[3] || '[]');
    if (!Array.isArray(oldReceipts)) throw new Error('Unreadable home receipts');
    const pending = JSON.parse(inputs[2]);
    let home = inputs[1] === null ? s.jellyLegacyBalance || 0 : Number(inputs[1]);
    if (!valid(home)) home = s.jellyLegacyBalance || 0;
    if (pending?.tx && valid(pending.target) && !oldReceipts.includes(pending.tx)) {
      home = Math.max(home, pending.target);
      oldReceipts.push(pending.tx);
    }
    const receipts = new Set(s.jellyReceipts || []);
    // Older merged wallets have no cursor. Start tracking at today's legacy
    // balance, since the amount already included cannot be reconstructed.
    const baseline = s.jellyMerged ? (s.jellyLegacyBalance ?? home) : 0;
    let legacyChange = home - baseline;
    const amounts = new Map(s.jellyNewPayments || []);
    // A pre-cursor merged save may have missed an old payment. Its receipt
    // contains no amount. Keep it payable when the store supplies the amount.
    const unpriced = new Set(s.jellyUnpricedReceipts || []);
    if (s.jellyMerged && s.jellyLegacyBalance === undefined) {
      for (const id of oldReceipts) if (!receipts.has(id)) unpriced.add(id);
    }
    for (const id of oldReceipts) {
      if (amounts.has(id)) {
        legacyChange -= amounts.get(id);
        amounts.delete(id);
      }
      if (!unpriced.has(id)) receipts.add(id);
    }
    // An already-running old view can also spend its local balance. Apply the
    // net change once, including purchases already credited by the new view.
    const total = s.jelly + legacyChange;
    if (!Number.isSafeInteger(total)) throw new Error('Invalid jelly total');
    s.jelly = Math.max(0,total);
    s.jellyMerged = true;
    s.jellyReceipts = [...receipts];
    s.jellyLegacyBalance = home;
    s.jellyNewPayments = [...amounts];
    if (unpriced.size) s.jellyUnpricedReceipts = [...unpriced];
    return s;
  }
  const walletInputs = () => [wallet,'slime-ad-pass','slime-jelly-pending','slime-jelly-receipts'].map(k=>localStorage.getItem(k));
  let cachedInputs, cachedCount;
  function jellyCount() {
    try {
      const inputs = walletInputs();
      if (!cachedInputs || inputs.some((v,i)=>v!==cachedInputs[i])) {
        const record = readWallet(inputs[0]);
        cachedCount = valid(record?.jelly) ? walletRecord(record,inputs).jelly : savedBalance(record);
        cachedInputs = inputs;
      }
      return cachedCount;
    } catch { return 0; }
  }
  function walletEntry(delta, receipt) {
    try {
      const inputs = walletInputs();
      const s = walletRecord(readWallet(inputs[0]),inputs);
      if (receipt && s.jellyReceipts.includes(receipt)) delta = 0;
      else if (receipt) {
        s.jellyReceipts.push(receipt);
        if (s.jellyUnpricedReceipts?.includes(receipt)) {
          s.jellyUnpricedReceipts = s.jellyUnpricedReceipts.filter(id=>id!==receipt);
        } else s.jellyNewPayments.push([receipt,delta]);
      }
      if (!Number.isSafeInteger(delta) || !valid(s.jelly + delta)) return null;
      s.jelly += delta;
      s.revision = Math.max(Date.now(), (s.revision || 0) + 1);
      const latestInputs = walletInputs();
      if (!inputs.every((v,i)=>v===latestInputs[i])) return null;
      return [wallet,s];
    } catch { return null; }
  }
  function changeJelly(delta, options = {}) {
    if (!recover()) return false;
    const entry = walletEntry(delta, options.receipt);
    if (!entry) return false;
    const records = options.record ? [options.record] : options.records || [];
    if (!commit([entry,...records])) return false;
    if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('slimejelly', {detail: {count: jellyCount()}}));
    return true;
  }
  // prepare mutates a fresh reward record and returns its payout (undefined = ineligible).
  function claimJelly(key, prepare) {
    return serial(() => {
      if (!recover()) return false;
      let record;
      const raw = localStorage.getItem(key);
      try { record = JSON.parse(raw || '{}'); } catch {}
      if (!record || typeof record !== 'object' || Array.isArray(record)) {
        if (key !== 'slime-checkin') return false;
        try { localStorage.setItem(key+'.bad',raw); } catch { return false; }
        record = {};
      }
      const n = prepare(record);
      return valid(n) && changeJelly(n, {record: [key, record]}) && record;
    });
  }
  let syncedInputs;
  function migrate() {
    if (!recover()) return false;
    const inputs = walletInputs();
    if (syncedInputs && inputs.every((v,i)=>v===syncedInputs[i])) return true;
    const [raw,pass,pending] = inputs;
    let existing;
    try { existing = JSON.parse(raw); } catch { return true; }
    // Let the lab repair a damaged record under this same lock.
    if (raw !== null && !valid(existing?.jelly)) return true;
    if (raw !== null || pass !== null || pending !== null) {
      try {
        if (JSON.stringify(walletRecord(readWallet(raw),inputs)) !== JSON.stringify(existing) && !changeJelly(0)) return false;
      } catch { return false; }
    }
    syncedInputs = [localStorage.getItem(wallet), ...inputs.slice(1)];
    return true;
  }
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    const syncWallet = () => serial(() => true);
    syncWallet();
    window.addEventListener('storage', e => {
      if (['slime-jelly-receipts','slime-ad-pass','slime-jelly-pending'].includes(e.key)) syncWallet();
    });
  }
  return {walletEntry,walletRecord,checkpoint,savedBalance,jellyCount,changeJelly,claimJelly,readable,serial,commit,recover,state,load,offers,doable,refit,reset,progress,definitions,pending,contents,gifts,record,claim,addTask,swap,buySeed,canRefillSeeds,refillSeeds,plant,harvest,stage,sell,saleQty,receipt,order,collect,cafe,eat,initialWallet,fieldSeeds:FIELD_SEEDS,fieldPos,fieldAt,fieldOpen,clearUnder};
})();
if(typeof module!=='undefined')module.exports=IslandLife;
