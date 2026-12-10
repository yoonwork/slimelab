// 11/24 슬라임섬 이야기(코덱스 시제품 work/invitation-popup + 최신 마당 slime-island-fine-meadow)를 앱에 붙인 공용 상태.
// 저장: slimelab.island.v1 = {accepted, arrived}  /  slimelab.house.lab.v1 = {read, built} (이전 임시판과 같은 키, 그대로 이어요)
// 11/24 1막: 연구실은 연구소(머지) 젤리 LAB_PRICE개로 지어요. 연구소 젤리(slime-starter-trial-v2)만 쓰고, 앱 젤리·가구·방 배치는 건드리지 않아요.
(function () {
  const ISLAND = 'slimelab.island.v1', HOUSE = 'slimelab.house.lab.v1', TRIAL = 'slime-starter-trial-v2', LAB_PRICE = IslandEconomy.story[0].price;
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const level = () => (window.IslandPlaces && IslandPlaces.effective) ? IslandPlaces.effective().lv : IslandEconomy.levelOf(read(TRIAL)); // 12/08 섬에서 고쳐 모은 경험치까지 더한 레벨
  const served = () => { try { const n = Number((JSON.parse(localStorage.getItem(TRIAL) || 'null') || {}).served); return Number.isFinite(n) && n > 0 ? n : 0; } catch (e) { return 0; } };
  const trial = () => { try { const v = JSON.parse(localStorage.getItem(TRIAL) || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const jelly = () => { const v = trial(), n = v && Number(v.jelly); return Number.isSafeInteger(n) && n > 0 ? n : v ? 0 : 8; }; // 아직 안 해 봤으면 처음 젤리 8개
  // 11/24 2막: 상점. 젤리를 내면 짓기 시작하고 SHOP_WAIT 뒤에 열려요
  const SHOP_PRICE = IslandEconomy.story[1].price, SHOP_WAIT = 10 * 60 * 1000;
  function buildShop() {
    const s = read(ISLAND); if (s.shopAt) return true; if(!read(HOUSE).built || level()<IslandEconomy.story[1].level)return false; const v = trial(); if (!v || !Number.isSafeInteger(v.jelly) || v.jelly < SHOP_PRICE) return false;
    const before = localStorage.getItem(ISLAND);
    try { localStorage.setItem(ISLAND, JSON.stringify(Object.assign(s, { shop: 'built', shopAt: Date.now() + SHOP_WAIT }))); localStorage.setItem(TRIAL, JSON.stringify(Object.assign({}, v, { jelly: v.jelly - SHOP_PRICE, revision: Math.max(Date.now(), (Number(v.revision) || 0) + 1) }))); return true; }
    catch (e) { try { before === null ? localStorage.removeItem(ISLAND) : localStorage.setItem(ISLAND, before); } catch (e2) {} return false; }
  }
  // Construction uses the existing economy steps and leaves furniture in its purchase-order slot.
  const GROW = 'slimelab.house.grow.v1', ROOMS = 'slimelab.house.rooms.v1', GROW_MAX = IslandEconomy.growth.length, ROOM_STEPS = IslandEconomy.rooms.map(r=>[r.level,r.price]);
  const growN = () => { const n = Number(read(GROW).n); return Number.isInteger(n) ? Math.max(0, Math.min(GROW_MAX, n)) : 0; };
  const JOB = 'slimelab.house.construction.v1', DECOR = 'slimelab.island.decor.v1';
  const HOUR = 3600000, main = {floor:0,x:0};
  const same = (a,b) => a && b && a.floor === b.floor && a.x === b.x;
  function spots(list) {
    const ground = [main,...list.map(r=>r.at)].filter(p=>p.floor===0);
    const free = [];
    for (const {x} of ground) for (const p of [{floor:0,x:x-1},{floor:0,x:x+1},{floor:1,x}]) {
      if (same(p,{floor:0,x:1}) || same(p,main) || list.some(r=>same(p,r.at)) || free.some(q=>same(p,q))) continue;
      free.push(p);
    }
    return free;
  }
  function rooms() {
    const raw=read(ROOMS), list=[];
    if (Array.isArray(raw)) for (const r of raw.slice(0,ROOM_STEPS.length)) {
      const choices=spots(list), at=choices.find(p=>same(p,r?.at ?? {floor:0,x:-list.length-1})) || choices[0];
      list.push({...r,at});
    }
    return list;
  }
  function migrateRooms() {
    const raw=read(ROOMS),list=rooms();
    if(Array.isArray(raw) && raw.some((r,i)=>!same(r?.at,list[i]?.at))) write(ROOMS,list);
  }
  const roomNames={'침실':'p-6','거실':'h1-4','부엌':'h1-31','욕실':'h3-22','서재':'h1-7','정원방':'p-3','드레스룸':'h1-8','취미방':'h2-32'};
  const themes=['pink','classic','aqua','aero','cozy'];
  const job=()=>{ // 값이 빠진 공사 저장은 기본값으로 채워요(사무실이 멈추지 않게)
    const j=read(JOB);if(!['grow','room'].includes(j.kind))return null;
    if(!Array.isArray(j.help))j.help=[];
    if(!Number.isFinite(j.startAt))j.startAt=Date.now();
    if(!Number.isFinite(j.readyAt))j.readyAt=j.startAt;
    if(j.kind==='room'){if(!themes.includes(j.theme))j.theme=themes[0];if(typeof j.name!=='string'||!j.name)j.name=Object.keys(roomNames)[0];if(typeof j.gift!=='string')j.gift=roomNames[j.name.split(' ')[0]]||'p-1';}
    return j;
  };
  function quote(kind){if(kind==='grow'?IslandEconomy.growOff:IslandEconomy.createOff)return null; /* 12/09 사용자 "방 넓히기는 없애줘": 끈 공사는 새로 안 받아요 */return kind==='grow'?IslandEconomy.growth[growN()]:IslandEconomy.rooms[rooms().length];}
  function midnightAfter(day,now){
    let lo=now, hi=Math.max(now+2*24*HOUR,(day+2)*24*HOUR);
    while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(IslandSeason.day(mid)>day)hi=mid;else lo=mid;}
    return hi;
  }
  function start(kind,name,theme,at) {
    IslandLife.recover();
    const step=quote(kind), w=trial();
    if(job() || !step || level()<step.level || !w || jelly()<step.price)return false;
    const list=rooms(),index=kind==='grow'?growN()+1:list.length+1;
    if(kind==='room' && (!themes.includes(theme)||!Object.hasOwn(roomNames,name)))return false;
    const gift=roomNames[name]||'p-1';
    const count=list.filter(r=>r?.name===name||String(r?.name||'').startsWith(name+' ')).length;
    if(kind==='room'&&count)name+=' '+(count+1);
    const now=Date.now(), day=Math.max(IslandSeason.day(now),IslandLife.load().day);
    const readyAt=kind==='room'&&IslandEconomy.roomNow?now:kind==='grow'&&index===1?now+600000:Math.max(midnightAfter(day,now),now+8*HOUR); // 12/09 곁방은 젤리 500개만 내면 바로(다른 조건 없음)
    const j={kind,index,at:kind==='grow'?main:spots(list).find(p=>same(p,at))||spots(list)[0],theme,name,gift,startAt:now,readyAt,day,help:[]};
    return IslandLife.commit([[JOB,j],[TRIAL,{...w,jelly:w.jelly-step.price,revision:Math.max(now,(w.revision||0)+1)}]]);
  }
  function progressJob(){
    IslandLife.recover();
    const j=job();if(!j||j.ready)return j;
    const now=Math.max(Date.now(),j.lastAt||j.startAt),high=IslandLife.load().day;
    const deadlineDay=IslandSeason.day(j.readyAt);
    const crossed=high>deadlineDay || high===deadlineDay && high>IslandSeason.day(now) && IslandSeason.day(j.readyAt-1)<deadlineDay;
    if(now<j.readyAt && !crossed){
      const at=j.kind==='room' && spots(rooms());
      const repaired=at&&!at.some(p=>same(p,j.at));
      if(repaired)j.at=at[0];
      if(repaired || now-(j.lastAt||j.startAt)>=60000){
        j.lastAt=now;write(JOB,j);
      }
      return j;
    }
    const list=rooms(),entries=[];
    if(j.kind==='room'){
      j.at=spots(list).find(p=>same(p,j.at))||spots(list)[0];
      entries.push([ROOMS,list.concat({name:j.name,theme:j.theme,at:j.at,empty:true})]);
    }else entries.push([GROW,{n:j.index}]);
    j.ready=true;
    return IslandLife.commit([...entries,[JOB,j]])?j:job();
  }
  function helpJob(action){
    const j=progressJob();
    if(!j||j.ready||!['water','nails'].includes(action)||j.help.includes(action))return false;
    j.readyAt=Math.max(j.startAt,j.readyAt-HOUR);j.help.push(action);
    return IslandLife.commit([[JOB,j]]);
  }
  function claimJob(){
    const j=progressJob();if(!j?.ready)return false;
    const d=read(DECOR),own={...d.own};
    const gift=[j.gift,...Object.values(roomNames),'p-1','p-2'].find(id=>(own[id]||0)<999);
    if(!gift)return false;
    own[gift]=(own[gift]||0)+1;
    if(!IslandLife.commit([[DECOR,{...d,own}],[JOB,null]]))return false;
    window.SlimeDecor?.reload();return {...j,gift};
  }
  const homeTheme=()=>read('slimelab.myroom.theme.v1').room||({98:'classic',aqua:'aqua',aero:'aero'})[localStorage.getItem('slime-skin')]||'pink';
  const growRoom=()=>start('grow','본채',homeTheme(),main);
  const addRoom=(name,theme,at)=>start('room',name,theme,at);
  const payFare = (n) => { const v = trial(); if (!v || !Number.isSafeInteger(v.jelly) || v.jelly < n) return false; try { localStorage.setItem(TRIAL, JSON.stringify(Object.assign({}, v, { jelly: v.jelly - n, revision: Math.max(Date.now(), (Number(v.revision) || 0) + 1) }))); return true; } catch (e) { return false; } };
  // 젤리를 내고 연구실을 지어요. 저장이 안 되면 아무것도 안 바꿔요(젤리만 사라지는 일이 없게 연구실 먼저 적고, 실패하면 되돌려요).
  function buildLab() {
    const h = read(HOUSE); if (h.built) return true; if(level()<IslandEconomy.story[0].level)return false;
    const v = trial(); if (!v || !Number.isSafeInteger(v.jelly) || v.jelly < LAB_PRICE) return false;
    const before = localStorage.getItem(HOUSE), next = Object.assign({}, v, { jelly: v.jelly - LAB_PRICE, revision: Math.max(Date.now(), (Number(v.revision) || 0) + 1) });
    try {
      localStorage.setItem(HOUSE, JSON.stringify(Object.assign(h, { built: Date.now(), read: h.read || Date.now(), paid: LAB_PRICE })));
      localStorage.setItem(TRIAL, JSON.stringify(next)); return true;
    } catch (e) { try { before === null ? localStorage.removeItem(HOUSE) : localStorage.setItem(HOUSE, before); } catch (e2) {} return false; }
  }
  window.SlimeIsland = {
    spots, quote, homeTheme, job, progressJob, helpJob, claimJob, roomNames, themes, migrateRooms,
    LAB_PRICE,
    level,
    xp: () => (window.IslandPlaces && IslandPlaces.effective) ? IslandPlaces.effective().xp : Math.max(0,Number(trial()?.xp)||0),
    served,
    jelly,
    buildLab,
    SHOP_PRICE,
    get GROW_PRICE(){return IslandEconomy.growth[growN()]?.price||0;}, GROW_MAX, ROOM_STEPS, growN, growRoom, rooms, addRoom, payFare,
    buildShop,
    shopAt: () => Number(read(ISLAND).shopAt) || 0,
    shopOpen: () => { const a = Number(read(ISLAND).shopAt) || 0; return a > 0 && Date.now() >= a; },
    story: () => read(ISLAND),
    setStory: (patch) => { const s = Object.assign(read(ISLAND), patch); write(ISLAND, s); return s; },
    house: () => read(HOUSE),
    setHouse: (patch) => { const s = Object.assign(read(HOUSE), patch); write(HOUSE, s); return s; },
    built: () => !!read(HOUSE).built,
    canBuild: () => !read(HOUSE).built && level()>=IslandEconomy.story[0].level && jelly() >= LAB_PRICE,
    letterWaiting: () => { const h = read(HOUSE); return !h.built && !h.read && level()>=IslandEconomy.story[0].level && read(ISLAND).quest === 'asked' && jelly() >= LAB_PRICE; } // 다 모으면 우편함에 편지
  };
  // 이미 연구실을 지은 사람은 섬 첫 도착 이야기를 다시 하지 않아요
  if (read(HOUSE).built && !read(ISLAND).accepted) write(ISLAND, Object.assign(read(ISLAND), { accepted: 1, arrived: 1, migrated: 1 }));
})();
