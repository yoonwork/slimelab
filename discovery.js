// Rank weeks follow the server's UTC Monday. Daily picks use the local calendar date.
window.createSlimeDiscovery = function ({items, open, changed, notice, lockMark}) {
  const dayMs = 86400000;
  const aliases = {'nail-salon':'nail', 'slime-parcel':'parcel', 'mystery-slime':'mystery',
    'slime-island':'island', 'slime-research':'slimeresearch'};
  const byId = new Map(items.map(item => [item.id, item]));
  const games = items.filter(item => item.grp === 'game' && !item.hidden && item.id !== 'squishytrade');
  const t = key => window.I18N.t(key);
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  function save(key, data) {
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
  }
  function period(date) {
    const day = (date.getUTCDay() + 6) % 7;
    const monday = date.getTime() - day * dayMs;
    const week = offset => new Date(monday + offset * 7 * dayMs).toISOString().slice(0,10);
    return {current:week(0), selected:week(day < 3 ? -1 : 0), previous:week(day < 3 ? -2 : -1)};
  }
  const cacheKey = 'slime-discovery-weeks', pickKey = 'slime-discovery-pick', opensKey = 'slime-game-last-open';
  let ranking, comparison, pending, fetched = 0, activeWeek = '', generation = 0;
  function normalize(response, week) {
    if (!response?.ok || response.week !== week || !Array.isArray(response.toys)) return null;
    const groups = {games:[], toys:[]}, seen = new Set();
    for (const row of response.toys.filter(r => r && Number.isSafeInteger(r.users) && r.users >= 10)
                                   .sort((a,b) => b.users - a.users)) {
      const item = byId.get(aliases[row.toy] || row.toy);
      if (!item || item.hidden || seen.has(item.id)) continue;
      seen.add(item.id);
      if (item.grp === 'game') groups.games.push(item.id);
      else if (['slime','char','key','gadget','cut'].includes(item.grp)) groups.toys.push(item.id);
    }
    return groups;
  }
  function message(id) {
    const item = byId.get(id);
    return item && t('이번 주 인기 게임은 {game}!').replace('{game}', t(item.name));
  }
  function cachedMessage(date) {
    const week = period(date).selected;
    return message(read(cacheKey)[week]?.games?.[0]);
  }
  function announce(current) {
    const key = 'slime-discovery-announced';
    if (!ranking?.games.length || read(key) === current) return;
    window.SlimeHomeNotices?.request('popular', () => {
      if (!ranking?.games.length || !navigator.onLine || period(new Date()).current !== current || read(key) === current) return;
      notice(message(ranking.games[0]));
      save(key, current);
    }, 800);
  }
  async function refresh() {
    const p = period(new Date());
    if (!navigator.onLine || !window.SlimeRank) return;
    if (pending && activeWeek === p.selected) return pending;
    if (activeWeek === p.selected && Date.now()-fetched < (ranking ? 1800000 : 60000)) return;
    activeWeek = p.selected;
    const token = ++generation;
    const request = async (arg, week) => {
      try { return normalize(await SlimeRank.toyPopular(arg), week); } catch { return null; }
    };
    pending = (async () => {
      const live = p.selected === p.current;
      const previousWeek = live ? p.previous : p.selected;
      const [current, last] = await Promise.all([
        request(undefined, p.current), request('last', previousWeek)
      ]);
      const stored = read(cacheKey);
      const selected = live ? current : last;
      const previous = live ? last : stored[p.previous]?.final ? stored[p.previous] : null;
      if (token !== generation) return;
      ranking = selected; comparison = previous; fetched = Date.now(); pending = null;
      const cache = read(cacheKey);
      for (const week of Object.keys(cache)) if (week < p.previous) delete cache[week];
      if (current) cache[p.current] = current;
      if (last) cache[previousWeek] = {...last, final:true};
      const before = read(cacheKey);
      save(cacheKey, cache); changed(); announce(p.current);
      if ([p.current, previousWeek].some(w => before[w]?.games?.[0] !== cache[w]?.games?.[0])) {
        document.dispatchEvent(new Event('slime-discovery-ranking'));
      }
    })();
    return pending;
  }
  window.addEventListener('offline', () => { generation++; pending = null; ranking = null; fetched = 0; changed(); });
  window.addEventListener('online', refresh);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { refresh(); changed(); } });
  function dayNumber() {
    const d = new Date();
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / dayMs;
  }
  function rollover() {
    const now = new Date(), local = new Date(now), utc = new Date(now);
    local.setHours(24,0,0,0); utc.setUTCHours(24,0,0,0);
    setTimeout(() => {
      if (!document.hidden) { refresh(); changed(); document.dispatchEvent(new Event('slime-discovery-day')); }
      rollover();
    }, Math.min(local,utc) - now + 50);
  }
  rollover();
  function record(id) {
    const history = read(opensKey);
    history[id] = dayNumber(); save(opensKey, history);
  }
  function daily() {
    const day = dayNumber(), eligible = games.filter(g => window.SlimeUnlock.open(g.id));
    const saved = read(pickKey), history = read(opensKey);
    if (saved.day === day && eligible.some(g => g.id === saved.id)) return byId.get(saved.id);
    const offset = day % games.length;
    let used = Array.isArray(saved.used) ? saved.used : [];
    const available = games.slice(offset).concat(games.slice(0,offset)).filter(g => eligible.includes(g));
    if (!available.length) return;
    if (available.every(g => used.includes(g.id))) used = [];
    const remaining = available.filter(g => !used.includes(g.id) && !(saved.day === day-1 && g.id === saved.id));
    const pick = remaining.find(g => !(history[g.id] >= day-14)) || remaining[0] || available.find(g => g.id !== saved.id);
    if (pick) save(pickKey, {day, id:pick.id, used:[...used,pick.id]});
    return pick;
  }
  function el(tag, cls, value) {
    const node = document.createElement(tag); node.className = cls;
    if (value) node.textContent = value;
    return node;
  }
  function picture(src, cls, alt='') {
    const node = el('img', cls); node.src = src; node.alt = alt; return node;
  }
  function cover(item) {
    return item.cover || 'img/thumb/' + item.img + '.jpg';
  }
  function button(item, cls) {
    const node = el('button', cls); node.type = 'button';
    node.dataset.discoveryId = item.id;
    node.onclick = () => open(item);
    return node;
  }
  // 광고를 봐야 열리는 것은 아래 카드와 같은 AD 표시
  function adMark(node, item) {
    const mark = lockMark?.(item);
    if (mark) { const tag = el('span','discovery-ad'); tag.innerHTML = mark; node.append(tag); }
  }
  // 추천 칸을 다시 만들어야 하는지(날짜·연구소 레벨이 바뀌면)
  function dailySig() {
    let lv = 0; try { const r = JSON.parse(localStorage.getItem('slime-starter-trial-v2')); lv = (r && r.level >= 3 ? 3 : (r && r.level) || 0) + (r && r.served >= 1 ? 's' : ''); } catch {}
    return new Date().toDateString() + '|' + lv;
  }
  const DAILY_OFF = true; /* 12/09 사용자 '추천게임 없애줘 ,,홈에서' → 사진 보내며 '이거지워줘': '오늘의 추천 게임' 칸은 홈·게임 목록 어디에도 안 만들어요(다시 켜려면 false) */
  function dailyCard() {
    if (DAILY_OFF) return null;
    /* 12/7 처음 5분: 연구소를 아직 안 키운 사람(Lv.3 미만)에겐 추천 칸이 연구소 입구 — 홈에서 연구소에 들어가는 사람이 27%뿐이었어요.
       예전 모양 저장(v1·v2)은 이미 하던 사람이라 빼고, 연구소를 보여 줄 땐 daily() 를 안 불러 추천 이력이 안 쌓여요 */
    let item;
    try { const lab = byId.get('slimeresearch'), r = JSON.parse(localStorage.getItem('slime-starter-trial-v2')); if (lab && !(r && (r.level >= 3 || (r.version || 0) < 3))) item = lab; } catch {}
    /* 12/09 사용자 '홈화면에 이거 안 해도 된다': 섬 고칠 일은 홈 추천 칸에 안 띄워요(섬 안에서만) */
    item = item || daily();
    if (!item) return;
    const node = button(item, 'discovery-daily'), bubble = el('span','discovery-bubble');
    bubble.append(el('small','',t('오늘의 추천 게임')), el('strong','',t(item.name)));
    node.append(picture('img/discovery/rabbit.webp','discovery-rabbit'), bubble, picture(cover(item),'discovery-cover'));
    adMark(node, item);
    return node;
  }
  function mount(grid, game) {
    const section = el('section','discovery'), group = game ? 'games' : 'toys';
    const ids = navigator.onLine && activeWeek === period(new Date()).selected && ranking?.[group];
    if (ids?.length) {
      const heading = el('h2','',t('이번 주 인기')), strip = el('div','discovery-strip');
      ids.slice(0,10).forEach((id, index) => { /* 12/13 사용자 '인기 10까지' */
        const item = byId.get(id), node = button(item,'discovery-rank');
        node.append(picture(cover(item),'discovery-photo'), picture('img/discovery/rank-'+(index+1)+'.png','discovery-medal',String(index+1)),el('strong','',t(item.name)));
        adMark(node, item);
        if (comparison?.[group]?.indexOf(id) > index) node.append(el('small','discovery-rise','↑ '+(I18N.lang==='ko'?'NEW':t('순위 상승'))));
        strip.append(node);
      });
      section.append(heading,strip);
    }
    if (game) { const card = dailyCard(); if (card) section.append(card); }
    if (section.childElementCount) {
      const tabs = grid.querySelector('.tg-gsub');
      if (tabs) tabs.after(section); else grid.prepend(section);
    }
  }
  const rankedToy = id => navigator.onLine && activeWeek === period(new Date()).selected && ranking?.toys.includes(id);
  return {refresh, mount, record, dailyCard, dailySig, cachedMessage, rankedToy};
};
