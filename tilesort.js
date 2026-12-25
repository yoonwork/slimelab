// 12/13 아스트라: 바닥이 배열의 0번, 손이 닿는 쪽이 마지막이다. 음수는 뒤집힌 타일.
'use strict';
(() => {
  const KEY = 'slime-tilesort-v1';
  const face = tile => tile < 0 ? ~tile : tile;
  const laneCount = level => Math.min(10,4 + Math.floor((level - 1) / 2));
  const capacity = level => Math.round(laneCount(level) * 1.5);
  const full = (row, cap) => row.length === cap && row.every(tile => tile === row[0] && tile >= 0);

  function deal(level) {
    const n = laneCount(level), cap = capacity(level);
    let seed = (Math.imul(level,2654435761) ^ 0x52af041) >>> 0;
    const random = max => { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return Math.floor(seed / 4294967296 * max); };
    function shuffled(values) {
      for (let i = values.length - 1; i > 0; i--) {
        const j = random(i + 1);
        [values[i],values[j]] = [values[j],values[i]];
      }
      return values;
    }
    const state = {level, rows:[], usedUndo:false, last:null};
    if (level === 1) {
      state.rows = [[0,0,0,0,0,1],[1,1,2,2,1],[2,2,1,1,2],[~2,0]];
      return state;
    }
    const ids = shuffled([0,1,2,3,4,5,6,7,8]).slice(0,n - 1);
    const rows = ids.map(id => Array(cap).fill(id));
    const spare = [];
    const transfer = (from,to,amount) => { for (let i=0; i<amount; i++) to.push(from.pop()); };
    // 완성판에서 실제 한 장 이동만 거꾸로 한다. 섞은 순서를 반대로 따라가면 항상 풀린다.
    for (let round = 0; round < 4; round++) {
      const order = shuffled(rows.slice());
      const depth = Math.min(cap - 1, 2 + round + random(2));
      transfer(order[0],spare,depth);
      for (let i = 1; i < order.length; i++) transfer(order[i],order[i-1],depth);
      transfer(spare,order[order.length-1],depth);
    }
    const ends = shuffled(rows.slice());
    transfer(ends[0],spare,1 + random(2));
    transfer(ends[1],spare,1 + random(2));
    spare[0] = ~spare[0];
    rows.push(spare);
    state.rows = rows;
    return state;
  }

  function restore() {
    let s;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch {}
    if (!s || !Number.isSafeInteger(s.level) || s.level < 1) return deal(1);
    const n = laneCount(s.level), cap = capacity(s.level);
    if (!Array.isArray(s.rows) || s.rows.length < n || s.rows.length > Math.min(n+1,10)) return deal(s.level);
    const counts = new Map();
    for (const row of s.rows) {
      if (!Array.isArray(row) || row.length > cap) return deal(s.level);
      for (const [i,tile] of row.entries()) {
        if (!Number.isInteger(tile) || tile < -9 || tile > 8 || (tile < 0 && (i !== 0 || row.length < 2))) return deal(s.level);
        counts.set(face(tile),1 + (counts.get(face(tile)) || 0));
      }
    }
    if (counts.size !== n-1 || [...counts.values()].some(count => count !== cap)) return deal(s.level);
    if (s.rows.every(row => !row.length || full(row,cap))) return deal(s.level + 1);
    s.usedUndo = s.usedUndo === true;
    const m = s.last;
    if (s.usedUndo || !m || !Number.isInteger(m.from) || !Number.isInteger(m.to) || m.from === m.to ||
        !s.rows[m.to]?.length || !Array.isArray(s.rows[m.from]) || s.rows[m.from].length >= cap) s.last = null;
    return s;
  }

  let state = restore(), selected = -1, gesture = null, ghost = null, locked = false, disposed = false;
  let finishTimer = 0, audio = null;
  const $ = id => document.getElementById(id);
  const stage = $('stage'), tray = $('tray'), lanes = $('lanes');
  const sideways = matchMedia('(orientation:landscape) and (min-aspect-ratio:6/5)');
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const t = key => { try { return (window.I18N || parent.I18N)?.t(key) || key; } catch { return key; } };
  const save = () => { try { localStorage.setItem(KEY,JSON.stringify(state)); } catch {} };
  const clips = {};
  const recordings = Object.entries({pick:'sfx/popit/pop_02.wav',set:'sfx/real/key_01.m4a'}).map(([kind,url]) =>
    fetch(url).then(r=>(r.ok||r.status===0) ? r.arrayBuffer() : null).then(data=>({kind,data})).catch(()=>null));
  function feedback(kind) {
    if (disposed || document.hidden) return;
    try {
      const cap = parent.Capacitor;
      if (cap?.isNativePlatform?.()) cap.Plugins?.Haptics?.impact({style:kind === 'win' || kind === 'row' ? 'MEDIUM':'LIGHT'}).catch(()=>{});
    } catch {}
    if (!SlimeSound.on() || window.slimeAudioActive?.() === false) return;
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      if (!audio) {
        audio = new Context();
        for (const recording of recordings) recording.then(async clip=>{
          if (clip?.data && !disposed) clips[clip.kind] = await audio.decodeAudioData(clip.data);
        }).catch(()=>{});
      }
      if (audio.state !== 'running') audio.resume().catch(()=>{});
      const tone = (delay,start,end,duration,volume,wave) => {
        const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + delay;
        o.type = wave; o.frequency.setValueAtTime(start,at); o.frequency.exponentialRampToValueAtTime(end,at+duration);
        g.gain.setValueAtTime(.0001,at); g.gain.exponentialRampToValueAtTime(volume,at+.003);
        g.gain.exponentialRampToValueAtTime(.0001,at+duration);
        o.connect(g).connect(audio.destination); o.start(at); o.stop(at+duration+.01);
        o.addEventListener('ended',()=>g.disconnect(),{once:true});
      };
      if (clips[kind]) {
        const source = audio.createBufferSource(), gain = audio.createGain();
        source.buffer = clips[kind]; source.playbackRate.value = .96 + Math.random()*.06;
        gain.gain.value = kind === 'set' ? .27 : .21;
        source.connect(gain).connect(audio.destination); source.start();
        source.addEventListener('ended',()=>gain.disconnect(),{once:true});
      } else if (kind === 'pick') {
        tone(0,330,730,.058,.11,'sine'); tone(.006,165,260,.045,.045,'triangle');
      } else if (kind === 'set') {
        tone(0,1120,410,.024,.095,'triangle'); tone(.013,490,180,.052,.09,'sine');
      } else {
        const notes = kind === 'win' ? [523,659,784,1047] : [740,988];
        notes.forEach((hz,i)=>tone(.05+i*.09,hz,hz*.998,.28,.052,'sine'));
      }
    } catch {}
  }
  function layout() {
    const n = state.rows.length, cap = capacity(state.level);
    const cross = sideways.matches ? stage.clientHeight : stage.clientWidth;
    const along = sideways.matches ? stage.clientWidth : stage.clientHeight;
    const pad = n > 6 ? 6 : 11, gap = n > 6 ? 3 : 5;
    const length = Math.max(70,along - 145);
    const width = Math.min(cross*.974,27 + n*92, n*(length/cap*1.16+4) + (n-1)*gap + 2*pad);
    const lane = (width-2*pad-(n-1)*gap-2)/n;
    const step = Math.min(length/cap,lane*.98);
    for (const [k,v] of Object.entries({width,pad,gap,step})) tray.style.setProperty('--'+k,v+'px');
    tray.style.setProperty('--n',n); tray.style.setProperty('--cap',cap);
  }
  function tileNode(value,slot) {
    const el = document.createElement('div'), decal = document.createElement('div');
    el.className = 'tile'; decal.className = 'decal'; el.style.setProperty('--slot',slot);
    if (value < 0) {
      el.classList.add('covered'); const q = document.createElement('b'); q.textContent = '?'; decal.append(q);
    } else {
      const art = JellyTileArt[value], image = new Image();
      image.src = art.image; image.alt = ''; image.draggable = false;
      decal.style.setProperty('--wash',art.tint+'5c'); decal.append(image);
    }
    el.append(decal); return el;
  }
  function renderRow(index) {
    const row = state.rows[index], lane = lanes.children[index];
    const well = lane.querySelector('.well');
    well.replaceChildren(...row.map(tileNode));
    lane.classList.toggle('done',full(row,capacity(state.level)));
    const top = row[row.length-1];
    lane.setAttribute('aria-label',String(index+1)+' · '+row.length+'/'+capacity(state.level)+(row.length ? ' · '+t(JellyTileArt[face(top)].name) : ''));
  }
  function controls() {
    const cap = capacity(state.level);
    [...lanes.children].forEach((lane,i)=>{
      const held = selected === i;
      lane.setAttribute('aria-pressed',String(held));
      lane.classList.toggle('target',selected >= 0 && !held && state.rows[i].length < cap);
      lane.querySelector('.tile:last-child')?.classList.toggle('held',held);
    });
    $('undo').disabled = locked || !state.last || state.usedUndo;
    $('charges').textContent = state.usedUndo ? '0':'1';
    $('extra').disabled = locked;
    $('extra').hidden = state.rows.length >= 10 || state.rows.length > laneCount(state.level);
    const done = new Set(state.rows.filter(r => full(r,cap)).map(r=>r[0]));
    for (const goal of $('goals').children) goal.classList.toggle('on',done.has(+goal.dataset.face));
  }
  function render() {
    $('level').textContent = String(state.level).padStart(2,'0');
    lanes.replaceChildren();
    state.rows.forEach((row,i)=>{
      const lane = document.createElement('div');
      lane.className = 'lane'; lane.setAttribute('role','button'); lane.tabIndex = 0; lane.dataset.index = i;
      lane.innerHTML = '<div class="number">'+(i+1)+'</div><div class="well"></div>';
      lanes.append(lane); renderRow(i);
    });
    $('goals').replaceChildren();
    const types = [...new Set(state.rows.flat().map(face))].sort((a,b)=>a-b);
    for (const id of types) {
      const goal = document.createElement('span'), img = new Image();
      goal.className = 'goal'; goal.dataset.face = id; img.alt = t(JellyTileArt[id].name); img.src = JellyTileArt[id].image;
      goal.append(img); $('goals').append(goal);
    }
    layout(); controls();
  }
  function sparkle(index) {
    const lane = lanes.children[index];
    for (let i = 0; i < 7; i++) {
      const el = document.createElement('i'); el.className = 'twinkle'; el.textContent = '✦'; el.setAttribute('aria-hidden','true');
      el.style.cssText = 'left:'+(i%2 ? 67 : 3)+'%;top:'+(10+i*12)+'%;font-size:'+(15+i%3*4)+'px;animation-delay:'+i*.027+'s';
      lane.append(el); el.addEventListener('animationend',()=>el.remove(),{once:true});
    }
  }
  function pick(i) {
    selected = i;
    if (i >= 0) feedback('pick');
    controls();
  }
  function floating(tile,rect) {
    const copy = tile.cloneNode(true);
    copy.className = 'tile ghost';
    Object.assign(copy.style,{width:rect.width+'px',height:rect.height+'px',left:rect.left+'px',top:rect.top+'px'});
    // Ghost lives outside the rotated tray and its art stays upright.
    document.body.append(copy); return copy;
  }
  function move(from,to,travel) {
    const src = state.rows[from], dest = state.rows[to], cap = capacity(state.level);
    if (!src.length || from === to || dest.length >= cap) return false;
    const oldTile = lanes.children[from].querySelector('.tile:last-child');
    const start = travel?.getBoundingClientRect() || oldTile.getBoundingClientRect();
    const flyer = travel || floating(oldTile,start);
    dest.push(src.pop());
    const revealed = src.length === 1 && src[0] < 0;
    if (revealed) src[0] = face(src[0]);
    state.last = state.usedUndo ? null : {from,to,revealed};
    selected = -1; renderRow(from); renderRow(to);
    if (revealed && !reduced.matches) lanes.children[from].querySelector('.decal').animate([{transform:'scaleX(.08)'},{transform:'scaleX(1)'}],230);
    const placed = lanes.children[to].querySelector('.tile:last-child');
    const end = placed.getBoundingClientRect();
    const won = state.rows.every(r=>!r.length || full(r,cap));
    const complete = full(dest,cap);
    if (won) locked = true;
    save(); controls();
    if (complete) sparkle(to);
    const duration = reduced.matches ? 0 : 145;
    placed.classList.add('invisible');
    Object.assign(flyer.style,{left:start.left+'px',top:start.top+'px'});
    const dx = end.left-start.left, dy = end.top-start.top;
    const flight = flyer.animate([
      {transform:'translate(0,0) scale(1.06)'},
      {transform:'translate('+dx*.55+'px,'+(dy*.55-8)+'px) scale(1.06)',offset:.55},
      {transform:'translate('+dx+'px,'+dy+'px) scale(1)'}
    ],{duration,easing:'ease-out'});
    flight.onfinish = () => {
      flyer.remove(); placed.classList.remove('invisible');
      if (!disposed) { feedback('set'); if (complete) feedback(won ? 'win':'row'); }
    };
    if (won) finishTimer = setTimeout(()=>{state = deal(state.level+1); locked = false; save(); render();},1300);
    return true;
  }
  function act(i) {
    if (locked) return;
    if (selected === i) { pick(-1); return; }
    if (selected >= 0 && move(selected,i)) return;
    if (state.rows[i].length) pick(i);
  }
  const laneAt = node => node?.closest?.('.lane');
  lanes.addEventListener('pointerdown',e=>{
    const lane = laneAt(e.target);
    if (locked || gesture || !lane || e.button !== 0 || !e.isPrimary) return;
    const i = +lane.dataset.index, previous = selected;
    if (selected < 0 && state.rows[i].length) pick(i);
    gesture = {id:e.pointerId,i,x:e.clientX,y:e.clientY,previous};
    lanes.setPointerCapture(e.pointerId);
  });
  lanes.addEventListener('pointermove',e=>{
    const g = gesture;
    if (!g || e.pointerId !== g.id || !state.rows[g.i].length) return;
    if (!ghost && Math.hypot(e.clientX-g.x,e.clientY-g.y) > 7) {
      if (selected !== g.i) pick(g.i);
      const tile = lanes.children[g.i].querySelector('.tile:last-child');
      ghost = floating(tile,tile.getBoundingClientRect()); tile.classList.add('invisible'); g.tile = tile;
    }
    if (ghost) { ghost.style.left = e.clientX-ghost.offsetWidth/2+'px'; ghost.style.top = e.clientY-ghost.offsetHeight/2+'px'; }
  });
  function release() {
    gesture?.tile?.classList.remove('invisible');
    ghost?.remove(); ghost = null; gesture = null;
  }
  lanes.addEventListener('pointerup',e=>{
    const g = gesture;
    if (!g || e.pointerId !== g.id) return;
    const hit = laneAt(document.elementFromPoint(e.clientX,e.clientY));
    if (ghost && hit && move(g.i,+hit.dataset.index,ghost)) ghost = null;
    else if (!ghost && hit && +hit.dataset.index === g.i && g.previous >= 0) act(g.i);
    else if (ghost || !hit) pick(-1);
    release();
  });
  lanes.addEventListener('lostpointercapture',()=>{if (gesture) { release(); pick(-1); }});
  lanes.addEventListener('pointercancel',()=>{release(); pick(-1);});
  lanes.addEventListener('click',e=>{const lane = laneAt(e.target); if (e.detail === 0 && lane) act(+lane.dataset.index);});
  lanes.addEventListener('keydown',e=>{
    const lane = laneAt(e.target);
    if (lane && !e.repeat && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); act(+lane.dataset.index); }
  });
  $('undo').onclick = () => {
    if (locked || state.usedUndo || !state.last) return;
    release(); const {from,to,revealed} = state.last;
    const row = state.rows[from];
    if (revealed && row.length === 1) row[0] = ~row[0];
    row.push(state.rows[to].pop()); state.usedUndo = true; state.last = null;
    selected = -1; save(); render(); feedback('set');
  };
  $('extra').onclick = async () => {
    if (locked || state.rows.length >= 10 || state.rows.length > laneCount(state.level)) return;
    release(); selected = -1; locked = true; controls();
    try {
      const outcome = parent.slimeRewardAd ? await parent.slimeRewardAd() : 'open';
      if (!disposed && outcome === 'open') { state.rows.push([]); save(); render(); feedback('set'); }
    } catch {} finally { if (!disposed) { locked = false; controls(); } }
  };
  $('back').onclick = () => { if (parent !== window && parent.closeBall) parent.closeBall('home'); else location.assign('index.html'); };
  PixelIcons.apply($('back'),'home'); SlimeSound.button($('snd'));
  document.querySelector('h1').textContent = t('젤리 정리판');
  window.slimeDispose = () => { disposed = true; locked = true; clearTimeout(finishTimer); release(); window.slimeAudioDispose?.(); };
  new ResizeObserver(layout).observe(stage);
  render(); save();
})();
