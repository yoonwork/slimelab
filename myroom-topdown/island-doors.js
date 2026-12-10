// Island entrances use house coordinates; subroom save keys retain their purchase-order index.
(function () {
  // 11/24 사용자 화면: 방향키를 길게 누르면 아이폰이 글자 선택(파란 칠·돋보기)을 띄워서 막아요
  (function () {
    const pad = document.querySelector('.direction-keys'); if (pad) pad.addEventListener('touchstart', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    document.addEventListener('selectstart', (e) => { const t = e.target, el = t && t.nodeType === 1 ? t : t && t.parentElement; if (!el || !el.closest || !el.closest('input,textarea,select,[contenteditable="true"]')) e.preventDefault(); });
  })();
  if (window.inShopRoom) return;
  try { if (parent !== window && parent.slimeOrient) parent.slimeOrient(true); } catch (e) {} // 마당에서 돌아오면 방은 원래처럼 가로도
  const map = document.getElementById('map'); if (!map) return;
  const labBuilt = () => !!record('slimelab.house.lab.v1')?.built;
  function record(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  const W=typeof worldWidth==='number'?worldWidth:384, SUB=window.ROOM_SUB||0;
  let destinations={},signature='';
  function readDoors(){
    const rows=record('slimelab.house.rooms.v1')||[],pending=record('slimelab.house.construction.v1');
    const list=[{floor:0,x:0},...(Array.isArray(rows)?rows:[]).map((r,i)=>r?.at||{floor:0,x:-i-1})];
    const here=list[SUB]||list[0], result={};
    function connect(p,target){
      if(!p)return;
      if(p.floor===here.floor&&Math.abs(p.x-here.x)===1)result[p.x<here.x?'left':'right']=target;
      if(p.x===here.x&&Math.abs(p.floor-here.floor)===1)result.stairs=target;
    }
    list.forEach((p,i)=>connect(p,i?'index.html?sub='+i:'index.html?from=room'));
    if(!SUB&&labBuilt())result.right='../island/lab.html?from=room';
    if(pending?.kind==='room'&&!pending.ready)connect(pending.at,'closed');
    if(!SUB&&pending?.kind==='grow'&&!pending.ready)result.extension='closed';
    destinations=result;
    return JSON.stringify(result);
  }
  signature=readDoors();
  const built=()=>!!destinations.right;
  let leaving = false;
  const editing = () => { try { return !!draft || map.dataset.mode === 'edit'; } catch (e) { return map.dataset.mode === 'edit'; } };
  const go = (url) => { if (leaving || editing()) return; // 가구 옮기는 중엔 문이 안 열려요(저장 안 한 배치를 잃지 않게)
    leaving = true; try { window.RoomWalkInput && window.RoomWalkInput.release(); } catch (e) {} location.href = url; };
  /* 12/09 갤럭시 뒤로가기(홈 slimeBack이 불러요): 열린 창 → 꾸미기 끝(저장, 미리보기면 취소) → 옆방이면 앞 방 → 섬·연구소에서 연 방이면 마당. 홈에서 연 방은 false → 홈이 '한 번 더' */
  window.slimeBackSoft = () => {
    const here = (u) => new URL(u, location.href).href; // 홈(부모)이 부르면 상대 주소가 홈 기준으로 풀려서 이 방 주소 기준으로 바꿔요
    const d = [...document.querySelectorAll('dialog[open]')].pop();
    if (d) { if (d.dispatchEvent(new Event('cancel', { cancelable: true }))) d.close(); return true; }
    if (editing()) { const b = document.querySelector(window.previewingLayout ? '#cancel' : '#save'); if (b) { if (window.previewingLayout) setTimeout(() => b.click(), 0); else b.click(); return true; } } // 미리보기 취소는 '?room=' 주소로 가서 한 박자 뒤에
    if (leaving) return true;
    if (SUB) { go(here('index.html?from=room')); return true; }
    let top = ''; try { top = (window.frameElement && frameElement.getAttribute('src')) || ''; } catch (e) {}
    let fromYard = false; try { fromYard = /\/island\/(index\.html)?$/.test(new URL(document.referrer).pathname); } catch (e) {} // 12/09 홈에서 연 방이라도 마당 집 문으로 들어왔으면 마당으로
    if (fromYard || (top && !/^myroom-topdown\//.test(top))) { go(here('../island/index.html?at=house')); return true; }
    return false;
  };
  try {
    const state=JSON.parse(localStorage.getItem('slimelab.island.story.v2'));
    const trial=JSON.parse(localStorage.getItem('slime-starter-trial-v2'));
    if(state?.flower&&!trial?.served){
      const start=document.createElement('button');start.type='button';start.textContent='첫 슬라임 만들기';
      start.onclick=()=>go('../slimeresearch.html?from=myroom');document.querySelector('#visits')?.append(start);
    }
  }catch{}
  const toYard=()=>{if(!SUB&&!editing())clear(front)?go('../island/index.html?at=house'):ask(front);};
  function through(which,key){
    if(editing()||!destinations[key]||destinations[key]==='closed')return;
    clear(which)?go(destinations[key]):ask(which);
  }
  const toLab=()=>through(side,'right'),toNext=()=>through(left,'left');
  // 문 그림(방 위에 얹는 작은 도트 조각)
  const css = document.createElement('style');
  css.textContent = `
.rh-door{position:absolute;z-index:4;border:0;padding:0;margin:0;background:transparent;cursor:pointer;-webkit-tap-highlight-color:transparent}
.rh-door i{position:absolute;inset:0;image-rendering:pixelated}
.rh-front i{background:repeating-linear-gradient(90deg,#e7799f 0 3px,#f6b3c9 3px 6px);border:2px solid #9b3d63;border-radius:3px;box-shadow:0 2px 0 #7a2f4f}
.rh-side i{background:repeating-linear-gradient(0deg,#e7799f 0 3px,#f6b3c9 3px 6px);border:2px solid #9b3d63;border-radius:3px;box-shadow:2px 0 0 #7a2f4f}
.rh-door.boarded i{background:repeating-linear-gradient(#c4976a 0 5px,#976747 5px 7px);border:2px solid #856046}.rh-door.boarded:after{content:'🪣';position:absolute;left:-4px;top:25%;font-size:12px}
.rh-door[hidden]{display:none!important}
#map[data-mode="edit"] ~ .rh-door{pointer-events:none;opacity:.85}
.rh-say{position:absolute;z-index:6;max-width:72%;padding:7px 11px;border:2px solid #c45b86;border-radius:12px;background:#fff;color:#6b1f43;font:700 13px/1.45 Galmuri11,system-ui,sans-serif;text-align:center;word-break:keep-all;pointer-events:none;transition:opacity .25s}
.rh-say[hidden]{display:none}`;
  document.head.appendChild(css);
  if (getComputedStyle(map.parentElement).position === 'static') map.parentElement.style.position = 'relative';
  const mk = (cls, label, fn) => { const b = document.createElement('div'); b.tabIndex = 0; b.setAttribute('role', 'button'); b.className = 'rh-door ' + cls; b.setAttribute('aria-label', label); b.innerHTML = '<i aria-hidden="true"></i>'; b.onclick = fn; b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(); } }; map.insertAdjacentElement('afterend', b); return b; }; // 방 화면의 버튼 꾸밈(44px 키캡)이 안 씌워지게 div로
  const extension=mk('rh-side boarded','공사 중',()=>go('../island/index.html?builder=1'));
  const front = mk('rh-front', '현관 · 마당으로 나가기', toYard);
  const side = mk('rh-side', SUB ? '앞 방으로 가기' : '옆문 · 연구실로 가기', toLab);
  const stairs=mk('rh-stairs','계단',()=>through(stairs,'stairs'));
  const sign=mk('rh-sign','토끼 사무실',()=>go('../island/index.html?builder=1'));sign.textContent='🏠';
  const left = mk('rh-side', '다음 방으로 가기', () => toNext());
  // 11/24 사용자: 문 앞에 가구가 있으면 치워 달라고 해요
  const note = document.createElement('p'); note.className = 'rh-say'; note.hidden = true; note.setAttribute('role', 'status'); note.style.margin = 0; map.parentElement.appendChild(note);
  let noteT = 0, noteAt = 0;
  function ask(which) {
    const now = performance.now(); if (now - noteAt < 1800 && !note.hidden) return; noteAt = now;
    const m = map.getBoundingClientRect(), p = map.parentElement.getBoundingClientRect(), k = m.width / W, g = geo();
    note.textContent = '문 앞에 가구가 있어요! 치워 주세요~'; note.hidden = false; note.style.opacity = 1;
    const x = which === side ? g.r - 8 : which === left ? g.l + 8 : window.RoomGrow?.frontX ?? (g.l + g.r) / 2, y = which === side || which === left ? sideY(g) - 34 : g.b - 30;
    const w = note.offsetWidth, h = note.offsetHeight; note.style.left = Math.max(6, Math.min(m.width - w - 6, x * k - w / 2)) + (m.left - p.left) + 'px'; note.style.top = Math.max(4, y * k - h) + (m.top - p.top) + 'px';
    clearTimeout(noteT); noteT = setTimeout(() => { note.style.opacity = 0; noteT = setTimeout(() => { note.hidden = true; }, 260); }, 2400);
  }
  // Pick the nearest usable step at either back corner. Use the engine's
  // no-hide walk grid so a cupboard can never double as a staircase.
  let stairSeat=null;
  function locateStairs(g){
    if(!current)return null;
    const corners=[g.l+30,g.r-30];let best=null,score=Infinity;
    try{
      for(let r=0;r<rows;r++){
        const y=worldY(r);if(y>g.t+56)break;
        for(let c=0;c<cols;c++){
          const x=worldX(c),dx=Math.min(...corners.map(cx=>Math.abs(cx-x)));
          const distance=dx*dx+(y-g.t-16)**2;
          if(dx<=42&&distance<score&&!blocked(c,r)){score=distance;best={x,y};}
        }
      }
    }catch{}
    return best;
  }
  function stairPoint(g){return stairSeat||{x:g.l+30,y:g.t+16};}
  const clear = (which) => { try {
    if(which===stairs)return !!locateStairs(geo());
    const n = window.__noHide && window.__noHide.check && window.__noHide.check(); return !n || (which === side ? n.sideClear : which === left ? n.leftClear : n.frontClear) !== false; } catch (e) { return true; } };

  // 11/24 사용자: 문 그림 말고 아래 입구처럼 벽이 트인 모양. 방 그림의 아래 입구를 옆으로 돌려서 오른쪽 벽에 그대로 얹어요(engine.js draw)
  window.__roomSideEntry = (ctx, img) => {
    if (!img || !img.width) return; const g = geo(), k = img.width / W, cx = window.RoomGrow?.frontX ?? (g.l + g.r) / 2, half = 40, deep = 17, y = sideY(g);
    if(SUB){ // 현관 없는 옆방: 문기둥까지 왼쪽 바닥·벽을 같은 크기로 옮겨 덮어요(방마다 바닥 무늬가 이어지는 간격)
      const shift={pink:95,classic:120,aqua:94,aero:110,cozy:117}[Object.keys(window.ROOMS||{})[0]]||95,x0=Math.round(cx)-46,tall=36;
      ctx.drawImage(img,(x0-shift)*k,(W-tall)*k,92*k,tall*k,x0,W-tall,92,tall);
    }
    if (destinations.left) { ctx.save(); ctx.translate(0, y); ctx.rotate(Math.PI / 2); ctx.drawImage(img, (cx - half) * k, (W - deep) * k, half * 2 * k, deep * k, -half, -deep, half * 2, deep); ctx.restore(); }
    if (!built()) return;
    ctx.save(); ctx.translate(W, y); ctx.rotate(-Math.PI / 2); ctx.drawImage(img, (cx - half) * k, (W - deep) * k, half * 2 * k, deep * k, -half, -deep, half * 2, deep); ctx.restore();
  };
  function geo() { // 엔진 전역(floor·floorRight·floorBottom)을 그대로 써요
    try { return { l: floor.left, t: floor.top, r: floorRight, b: floorBottom }; } catch (e) { return { l: 10, t: 126, r: 374, b: 375 }; }
  }
  const sideY = (g) => window.__noHide?.sideY ?? g.t + (g.b - g.t) * 0.5; // 가구에 안 가린 오른쪽 벽 자리(no-hide.js)
  let shownY = null, seat = '';
  const moved = () => { const m = map.getBoundingClientRect(), p = map.parentElement.getBoundingClientRect(); return m.width && seat !== m.left - p.left + ',' + (m.top - p.top) + ',' + m.width; };
  function place() {
    const m = map.getBoundingClientRect(), p = map.parentElement.getBoundingClientRect(); if (!m.width) return;
    const k = m.width / W, g = geo(), ox = m.left - p.left, oy = m.top - p.top;
    const cx = window.RoomGrow?.frontX ?? (g.l + g.r) / 2;
    Object.assign(left.style, { left: ox + (g.l - 7) * k + 'px', top: oy + (sideY(g) - 22) * k + 'px', width: 10 * k + 'px', height: 44 * k + 'px' }); left.hidden = !destinations.left;
    Object.assign(front.style, { left: ox + (cx - 22) * k + 'px', top: oy + (g.b - 7) * k + 'px', width: 44 * k + 'px', height: 10 * k + 'px' });
    const my = sideY(g);
    Object.assign(side.style, { left: ox + (g.r - 3) * k + 'px', top: oy + (my - 22) * k + 'px', width: 10 * k + 'px', height: 44 * k + 'px' });
    front.hidden=!!SUB;sign.hidden=!!SUB;stairs.hidden=!destinations.stairs;
    stairSeat=destinations.stairs?locateStairs(g):null;
    const at=stairPoint(g);
    Object.assign(stairs.style,{left:ox+(at.x-16)*k+'px',top:oy+(at.y-28)*k+'px',width:32*k+'px',height:32*k+'px',background:'url(../island/art/room-stairs.png) center/contain no-repeat'});
    Object.assign(sign.style,{left:ox+(cx+29)*k+'px',top:oy+(g.b-22)*k+'px',fontSize:17*k+'px',background:'#ffe6b8',border:'1px solid #9a7657'});
    for(const [door,key] of [[side,'right'],[left,'left'],[stairs,'stairs']]){
      door.classList.toggle('boarded',destinations[key]==='closed');
      door.setAttribute('aria-label',SlimeTr(destinations[key]==='closed'?'공사 중':key==='stairs'?'계단':destinations[key]?.includes('lab')?'연구실':'옆방'));
    }
    extension.hidden=!destinations.extension;
    Object.assign(extension.style,{left:ox+(g.r-10)*k+'px',top:oy+(my-64)*k+'px',width:14*k+'px',height:31*k+'px'});
    side.hidden = !built(); shownY = my; seat = m.left - p.left + ',' + (m.top - p.top) + ',' + m.width;
  }
  place();
  function refreshDoors(){const next=readDoors();if(next!==signature){signature=next;place();if(typeof wake==='function')wake();}}
  addEventListener('storage',refreshDoors);addEventListener('pageshow',refreshDoors);
  // A direct room visit can be the first view to recover a purchase.
  // Also watch for a job started while this room is open in another tab.
  let accounting=null, jobTimer=0;
  function loadAccounting(){
    return accounting||=(async()=>{
      for(const file of ['economy','season','life','state']){
        await new Promise((resolve,reject)=>{
          const script=document.createElement('script');script.src='../island/'+file+'.js';
          script.onload=resolve;script.onerror=reject;document.head.append(script);
        });
      }
    })();
  }
  async function watchJob(){
    await loadAccounting();
    await IslandLife.serial(()=>{
      const j=SlimeIsland.progressJob();
      SlimeIsland.migrateRooms();refreshDoors();
      const resizeRoom=!SUB&&(window.RoomGrow?.n||0)<SlimeIsland.growN();
      if(resizeRoom&&!editing()){location.reload();return;}
      if((j&&!j.ready)||resizeRoom){
        if(!jobTimer)jobTimer=setInterval(()=>{if(!document.hidden)watchJob();},2000);
      }else{clearInterval(jobTimer);jobTimer=0;}
    });
  }
  function checkHouse(){
    if(record('slimelab.house.construction.v1')||record('slimelab.house.rooms.v1')?.length||record('slimelab.island.transaction.v1')){
      watchJob().catch(()=>{accounting=null;});
    }
  }
  checkHouse();
  addEventListener('storage',e=>{if(e.key==='slimelab.house.construction.v1')checkHouse();});
  addEventListener('resize', place); addEventListener('orientationchange', () => setTimeout(place, 200));
  if (window.ResizeObserver) new ResizeObserver(place).observe(map);
  addEventListener('storage', (e) => { if (e.key === 'slimelab.house.lab.v1') place(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) place(); });

  // 미니미가 문 쪽으로 걸어가 벽에 닿으면 문을 지나가요
  let held = null, wasEdit = false;
  const wrap = () => {
    const w = window.RoomWalkInput; if (!w || w.__door) return !!w;
    const h = w.hold, r = w.release;
    w.hold = function (dx, dy) { held = [dx, dy]; checkThreshold(); return leaving ? false : h.apply(this, arguments); };
    w.release = function () { held = null; return r.apply(this, arguments); };
    w.__door = 1; return true;
  };
  if (!wrap()) document.addEventListener('DOMContentLoaded', wrap);
  setInterval(() => {
    if (document.hidden) return;
    if (wasEdit!==editing() || (destinations.stairs&&!stairSeat) || moved() || (built() && shownY !== sideY(geo()))) place(); // 안내가 떠서 방이 내려가거나 가구를 옮기면 문 자리도 다시
    const ed = editing(); if (wasEdit && !ed) setTimeout(() => { if (editing() || leaving) return; if (!SUB&&!clear(front)) ask(front); else if (built() && !clear(side)) ask(side); else if (destinations.left && !clear(left)) ask(left); }, 500); wasEdit = ed;
    checkThreshold();
  }, 120);
  function checkThreshold(){
    if (leaving || !held || document.hidden) return;
    let s, px, py;
    try { if (!walker || typeof draft !== 'undefined' && draft) return; s = walker.state; px = worldX(s.x); py = worldY(s.y); } catch (e) { return; }
    if (s.pose !== 'stand') return;
    const g = geo(), cx = window.RoomGrow?.frontX ?? (g.l + g.r) / 2;
    if (held[0] === -1 && destinations.left && Math.abs(py - sideY(g)) <= 26 && px <= g.l + (clear(left) ? 26 : 60)) toNext();
    else if(held[1]===-1&&destinations.stairs&&Math.abs(px-stairPoint(g).x)<=18&&Math.abs(py-stairPoint(g).y)<=18)through(stairs,'stairs');
    else if (!SUB && held[1] === 1 && Math.abs(px - cx) <= 26 && py >= g.b - 26) toYard();
    else if (held[0] === 1 && built() && Math.abs(py - sideY(g)) <= 26 && px >= g.r - (clear(side) ? 26 : 60)) toLab();
  }
})();
