/* 12/10 사용자 '안내창에 게임 해보라고 떠야 하긴 하겠다 … 오늘의 인기 게임!!! … 랜덤으로 슬라임을 만들어 봐요, 새로운 게임 네일을 해 봐요'
   홈에 '해 보기' 창 하나. 앱을 켤 때 한 장씩(하루 두 번까지, 4시간 넘게 띄워서), 인기 게임 → 랜덤 슬라임 → 새 게임 차례로 돌아요.
   홈 팝업 줄(home-notices.js 'promo')로만 띄워서 출석 체크·챌린지·섬 초대장·게임 화면 위에는 안 떠요. 첫 슬라임을 만지기 전(처음 켠 날 첫 화면)에는 안 떠요.
   12/09 사용자 '홈화면에 이거 안 해도 된다'(섬 고칠 일) → 섬 카드는 안 넣어요. 홈의 '오늘의 추천 게임' 칸(HOME_DAILY_OFF)도 그대로 꺼 둬요.
   모양은 챌린지 창(.chal-pop)을 그대로 써서 핑크·클래식·아쿠아·에어로 스킨을 따라가요. */
(() => {
  // 새로 쓴 짧은 말 번역(i18n-139.js 와 같은 방식). 순서: 인기 / 랜덤 / 새 게임 / 해 보기
  const keys = ['오늘의 인기 게임', '랜덤으로 슬라임을 만들어 봐요', '새로운 게임이 나왔어요', '해 보기'];
  const rows = {
    en: ["Today's popular game", 'Make a random slime!', 'A new game is here!', 'Play'],
    ja: ['今日の人気ゲーム', 'ランダムでスライムを作ろう', '新しいゲームが登場！', 'やってみる'],
    'zh-Hans': ['今日热门游戏', '随机做一个史莱姆吧', '新游戏上线啦！', '试试看'],
    'zh-Hant': ['今日熱門遊戲', '隨機做一個史萊姆吧', '新遊戲上線囉！', '試試看'],
    es: ['Juego popular de hoy', '¡Haz un slime al azar!', '¡Hay un juego nuevo!', 'Jugar'],
    fr: ['Jeu populaire du jour', 'Crée un slime au hasard !', 'Un nouveau jeu est là !', 'Essayer'],
    de: ['Beliebtes Spiel heute', 'Mach einen Zufallsschleim!', 'Ein neues Spiel ist da!', 'Los geht’s'],
    pt: ['Jogo popular de hoje', 'Faça um slime aleatório!', 'Chegou um jogo novo!', 'Jogar'],
    id: ['Game populer hari ini', 'Yuk buat slime acak!', 'Ada game baru!', 'Coba'],
    vi: ['Trò chơi hot hôm nay', 'Làm slime ngẫu nhiên nào!', 'Có trò chơi mới!', 'Thử ngay'],
    fil: ['Sikat na laro ngayon', 'Gumawa ng random na slime!', 'May bagong laro!', 'Subukan'],
    th: ['เกมยอดนิยมวันนี้', 'ลองทำสไลม์แบบสุ่มกัน!', 'มีเกมใหม่มาแล้ว!', 'ลองเลย'],
    ru: ['Популярная игра дня', 'Сделай случайный слайм!', 'Новая игра!', 'Играть'],
    tr: ['Günün popüler oyunu', 'Rastgele bir slime yap!', 'Yeni oyun geldi!', 'Dene'],
    it: ['Gioco popolare di oggi', 'Crea uno slime a caso!', 'È arrivato un nuovo gioco!', 'Prova'],
    ms: ['Permainan popular hari ini', 'Jom buat slime rawak!', 'Ada permainan baharu!', 'Cuba'],
    hi: ['आज का लोकप्रिय गेम', 'रैंडम स्लाइम बनाओ!', 'नया गेम आ गया!', 'खेलें'],
    pl: ['Popularna gra dnia', 'Zrób losowego glutka!', 'Nowa gra już jest!', 'Zagraj'],
    nl: ['Populair spel van vandaag', 'Maak een willekeurige slijm!', 'Er is een nieuw spel!', 'Proberen'],
    uk: ['Популярна гра дня', 'Зроби випадковий слайм!', 'Нова гра!', 'Грати'],
    sv: ['Dagens populära spel', 'Gör ett slumpat slime!', 'Ett nytt spel är här!', 'Testa'],
    cs: ['Populární hra dne', 'Udělej náhodný sliz!', 'Je tu nová hra!', 'Zkusit'],
    ro: ['Jocul popular de azi', 'Fă un slime la întâmplare!', 'A apărut un joc nou!', 'Încearcă'],
    el: ['Δημοφιλές παιχνίδι της ημέρας', 'Φτιάξε ένα τυχαίο σλάιμ!', 'Ήρθε νέο παιχνίδι!', 'Δοκίμασε'],
    hu: ['A nap népszerű játéka', 'Készíts véletlen nyálkát!', 'Itt egy új játék!', 'Kipróbálom'],
    bn: ['আজকের জনপ্রিয় গেম', 'এলোমেলো স্লাইম বানাও!', 'নতুন গেম এসেছে!', 'খেলুন'],
    ar: ['اللعبة الأكثر شعبية اليوم', 'اصنع سلايم عشوائيًا!', 'وصلت لعبة جديدة!', 'جرّب'],
    he: ['המשחק הפופולרי היום', 'צרו סליים אקראי!', 'יש משחק חדש!', 'לנסות'],
    da: ['Dagens populære spil', 'Lav et tilfældigt slim!', 'Der er et nyt spil!', 'Prøv'],
    fi: ['Päivän suosittu peli', 'Tee satunnainen lima!', 'Uusi peli on täällä!', 'Kokeile'],
    nb: ['Dagens populære spill', 'Lag et tilfeldig slim!', 'Et nytt spill er her!', 'Prøv'],
    fa: ['بازی محبوب امروز', 'یک اسلایم تصادفی بساز!', 'بازی جدید آمد!', 'امتحان کن'],
    ur: ['آج کا مقبول گیم', 'رینڈم سلائم بنائیں!', 'نیا گیم آگیا!', 'کھیلیں'],
    ta: ['இன்றைய பிரபல விளையாட்டு', 'சீரற்ற ஸ்லைம் செய்யுங்கள்!', 'புதிய விளையாட்டு வந்துவிட்டது!', 'விளையாடு'],
    te: ['ఈరోజు పాపులర్ గేమ్', 'రాండమ్ స్లైమ్ చేయండి!', 'కొత్త గేమ్ వచ్చింది!', 'ఆడండి'],
    mr: ['आजचा लोकप्रिय गेम', 'रँडम स्लाइम बनवा!', 'नवीन गेम आला!', 'खेळा'],
    sk: ['Populárna hra dňa', 'Urob náhodný sliz!', 'Je tu nová hra!', 'Skúsiť'],
    hr: ['Popularna igra dana', 'Napravi nasumičnu sluz!', 'Stigla je nova igra!', 'Probaj'],
    ca: ["Joc popular d'avui", "Fes un slime a l'atzar!", 'Hi ha un joc nou!', 'Provar']
  };
  const lang = window.I18N?.lang, dict = lang && window.SLIME_STRINGS?.[lang];
  if (dict && rows[lang]) keys.forEach((k, i) => { if (!dict[k]) dict[k] = rows[lang][i]; });
  const T = s => { try { return window.I18N ? I18N.t(s) : s; } catch (e) { return s; } };

  const KEY = 'slime-home-promo', DAY = 864e5, GAP = 4 * 36e5, PER_DAY = 2;
  const KINDS = ['popular', 'random', 'new'];
  // 12/10 새로 들어온 것(앞이 먼저). 이미 열어 본 건 건너뛰어요
  const NEW = ['candle', 'nail', 'slimeescape', 'stairbottle', 'hohoballoon', 'reform'];
  // 순위가 아직 없을 때(처음·오프라인) 날마다 돌아가며 보여 줄 게임
  const PICKS = ['jellymerge', 'slimeescape', 'stairbottle', 'jellymatch', 'sortroom', 'waterstack', 'nyamface', 'keyfit', 'jellystack', 'jellymahjong'];
  // 랜덤 슬라임 카드 그림(완성 슬라임 사진 중 하나)
  const SLIMES = ['pastelglitter-slime', 'glitter-slime', 'ocean-slime', 'cloud-slime', 'starpearl-slime', 'glass-sea-slime', 'strawmilk-slime', 'lavender-slime'];
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const save = st => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const dayNo = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY); };
  const info = id => { try { return window.slimeToyInfo?.(id) || null; } catch (e) { return null; } };
  const usable = d => d && !d.hidden && (!window.SlimeUnlock || SlimeUnlock.open(d.id));

  // 첫 슬라임을 만지거나(놀기) 보관함에 저장한 뒤부터만
  function ready() {
    try { if (localStorage.getItem('slime-touched')) return true; const a = JSON.parse(localStorage.getItem('clear-slimes') || '[]'); return Array.isArray(a) && a.length > 0; } catch (e) { return false; }
  }
  function popularCard() {
    // 이번 주(또는 지난주) 실제로 많이 한 게임 순위(discovery.js가 받아 둔 것). 없으면 정해 둔 목록에서 날마다 하나
    const weeks = read('slime-discovery-weeks', {}), ids = [];
    Object.keys(weeks).sort().reverse().forEach(w => (weeks[w]?.games || []).slice(0, 3).forEach(id => { if (!ids.includes(id)) ids.push(id); }));
    const ranked = ids.map(info).filter(usable).slice(0, 3);
    const list = ranked.length ? ranked : PICKS.map(info).filter(usable);
    const d = list[dayNo() % (list.length || 1)];
    return d && {kind: 'popular', tag: '오늘의 인기 게임', title: d.name, item: d};
  }
  function newCard(st) {
    const opened = read('slime-game-last-open', {}), shown = Array.isArray(st.seenNew) ? st.seenNew : [];
    const list = NEW.map(info).filter(usable).filter(d => !(d.id in opened));
    const d = list.find(x => !shown.includes(x.id)) || list[0];
    return d && {kind: 'new', tag: '새로운 게임이 나왔어요', title: d.name, item: d};
  }
  function randomCard() {
    if (typeof window.slimeRandomMake !== 'function') return null;
    return {kind: 'random', title: '랜덤으로 슬라임을 만들어 봐요', img: 'img/thumb/' + SLIMES[dayNo() % SLIMES.length] + '.jpg?v=1223'};
  }
  function pickCard(st) {
    const at = KINDS.indexOf(st.next) >= 0 ? KINDS.indexOf(st.next) : 0;
    for (let i = 0; i < KINDS.length; i++) {
      const kind = KINDS[(at + i) % KINDS.length];
      const c = kind === 'popular' ? popularCard() : kind === 'random' ? randomCard() : newCard(st);
      if (c) return c;
    }
    return null;
  }
  function cover(d) {
    const aero = document.documentElement.classList.contains('skinaero');
    const thumb = d.cover || 'img/thumb/' + d.img + '.jpg?v=1223';
    return {src: aero && d.grp === 'game' ? 'img/aero/games/' + d.id + '.webp' : thumb, thumb};
  }

  let el = null;
  function close() { if (!el) return; el.remove(); el = null; document.removeEventListener('keydown', onKey); }
  function onKey(e) { if (e.key === 'Escape') close(); }
  function show(card) {
    if (el) return;
    const dim = document.createElement('div');
    dim.className = 'chal-dim promo-dim'; dim.dataset.homeNotice = 'promo';
    dim.innerHTML = '<div class="chal-pop promo-pop" role="dialog" aria-modal="true" aria-labelledby="promoH"><div class="chal-bar"><span aria-hidden="true">SLIME LAB</span><button type="button" class="chal-x"></button></div><div class="chal-body"><img class="chal-ic" alt=""><span class="promo-tag" hidden></span><h2 id="promoH"></h2><div class="chal-btns"><button type="button" class="chal-go"></button></div></div></div>';
    const x = dim.querySelector('.chal-x'); x.textContent = '×'; x.setAttribute('aria-label', T('닫기'));
    const img = dim.querySelector('.chal-ic');
    if (card.item) { const c = cover(card.item); img.onerror = () => { img.onerror = null; img.src = c.thumb; }; img.src = c.src; } else img.src = card.img;
    if (card.tag) { const tag = dim.querySelector('.promo-tag'); tag.textContent = T(card.tag); tag.hidden = false; }
    dim.querySelector('h2').textContent = T(card.title);
    dim.querySelector('.chal-go').textContent = T('해 보기');
    x.onclick = close;
    dim.addEventListener('click', e => { if (e.target === dim) close(); });
    dim.querySelector('.chal-go').onclick = () => {
      close();
      try { window.Capacitor?.Plugins?.Haptics?.impact?.({style: 'LIGHT'}); } catch (e) {}
      if (card.kind === 'random') window.slimeRandomMake?.();
      else window.slimeOpenToy?.(card.item.id);
    };
    document.addEventListener('keydown', onKey);
    document.body.append(dim); el = dim;
    try { window.SlimeHomeNotices?.mark?.('promo'); } catch (e) {}
    setTimeout(() => { try { dim.querySelector('.chal-go').focus({preventScroll: true}); } catch (e) {} }, 50);
  }

  // 섬 초대장이 이번 실행에 아직 안 떴으면 그게 먼저예요(invitation.js가 홈이 한가할 때 띄워요)
  function invitePending() {
    try {
      if (document.querySelector('.sl-inv')) return true;
      const I = window.SlimeIsland; if (!I || I.story().accepted) return false;
      return sessionStorage.getItem('slimelab.island.invite.session') !== '1';
    } catch (e) { return false; }
  }
  function allowed(st) {
    return ready() && !(st.day === today() && (st.n || 0) >= PER_DAY) && !(Date.now() - (st.last || 0) < GAP);
  }
  let queued = false, tries = 0, runAt = 0;
  function queue(delay) {
    const N = window.SlimeHomeNotices; if (!N || queued || !allowed(read(KEY, {}))) return;
    queued = true;
    N.request('promo', () => {
      queued = false;
      const st = read(KEY, {});
      if (!allowed(st) || el) return;
      // 12/10 손님: 이번 실행에 출석·챌린지 창이 이미 떴으면 '해 보기' 창은 건너뛰어요(창이 줄줄이 뜨지 않게)
      if (document.querySelector('.checkin-sheet') || N.lastShown?.('checkin') > runAt - 6e4 || N.lastShown?.('challenge') > runAt - 6e4) return;
      // 다른 창(초대장·챌린지)이 있거나 곧 뜰 차례면 조금 뒤에 다시(최대 2분)
      if (invitePending() || document.querySelector('.chal-dim,.checkin-sheet,.sl-inv')) { if (tries++ < 40) queue(3000); return; }
      const card = pickCard(st); if (!card) return;
      if (st.day !== today()) { st.day = today(); st.n = 0; }
      st.n = (st.n || 0) + 1; st.last = Date.now();
      st.next = KINDS[(KINDS.indexOf(card.kind) + 1) % KINDS.length];
      if (card.kind === 'new') st.seenNew = [...new Set([...(st.seenNew || []), card.item.id])];
      save(st); show(card);
    }, delay);
  }
  // 앱을 켤 때(START 뒤) 한 번, 그리고 30분 넘게 나갔다가 돌아왔을 때 한 번 더 기회
  document.addEventListener('slimestart', () => { tries = 0; runAt = Date.now(); queue(2600); });
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 30 * 6e4 && !document.body.classList.contains('booting')) { tries = 0; runAt = Date.now(); queue(2600); }
    hiddenAt = 0;
  });
  // 안드로이드 뒤로가기: 이 창부터 닫아요
  const hook = () => { const back = window.slimeBack; if (typeof back !== 'function' || back.__promo) return; const f = function () { if (el) { close(); return true; } return back.apply(this, arguments); }; f.__promo = 1; window.slimeBack = f; };
  if (document.readyState === 'complete') hook(); else window.addEventListener('load', hook);

  const css = document.createElement('style');
  css.textContent = '.promo-pop .chal-ic{width:128px;height:128px}.promo-pop h2{font-size:22px}.promo-pop .chal-btns{margin-top:18px}.promo-pop .chal-go{min-height:54px;font-size:18px}'
    + '.promo-tag{display:inline-block;margin:0 0 8px;padding:4px 12px;background:#ff5fa8;color:#fff;font:800 13px/1.25 Galmuri11,ui-monospace,monospace;border:2px solid #ae387e}'
    + 'html.skin98 .promo-tag{background:#000080;border:0;color:#fff}'
    + 'html.skinaqua .promo-tag,html.skinaero .promo-tag{background:linear-gradient(#5cc4ff,#1f8fdc);border:1px solid #1f78c0;border-radius:999px;color:#fff}'
    + 'html.skinaero .promo-pop .chal-go,html.skinaqua .promo-pop .chal-go{font-weight:800}'
    + '.promo-tag[hidden]{display:none}';
  document.head.append(css);
  window.SlimeHomePromo = {show: kind => { const st = read(KEY, {}); if (kind) st.next = kind; const c = pickCard(st); if (c) show(c); return c; }, close};
})();
