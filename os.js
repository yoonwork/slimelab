/* SLIME LAB OS — 웹사이트 화면(웹 빌드 전용). 놀이는 플레이어 창 안에 진짜 앱(index.html?app=1)을 띄우고
   그 앱의 카드·아이콘을 대신 눌러서 열어요. 그래서 저장·소리·잠금은 앱과 똑같이 움직여요. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var SHOT = /[?&]shot\b/.test(location.search); // 캡처용: 플레이어에 앱 대신 그림
  var ALL = (window.OS_GAMES || []).filter(function (g) { return g.img; });
  var BY = {}; ALL.forEach(function (g) { BY[g.id] = g; });
  var I = 'img/home98/';
  var CATS = [
    { id: 'make', name: '슬라임 만들기', icon: I + 'make.png', ext: '.SLIME', hs: 'make' },
    { id: 'toy', name: 'ASMR 장난감', icon: I + 'toys.png', ext: '.TOY', hs: 'toys' },
    { id: 'game', name: '게임', icon: I + 'games.png', ext: '.GAME', hs: 'games' },
    { id: 'island', name: '마이 아일랜드', icon: I + 'myroom.png', ext: '.ISLAND', hs: 'island', solo: 1 },
    { id: 'lab', name: '연구소', icon: I + 'slimelab-research.png', ext: '.LAB', hs: 'slimelab-research', solo: 1 }
  ];
  var CAT = {}; CATS.forEach(function (c) { CAT[c.id] = c; });
  var POP = ['foodtteok', 'bubbleslime', 'jellymerge', 'nail', 'phonecase', 'tilesort', 'keycap-sakura', 'foodmala', 'slimeshop', 'cloud', 'jellypet', 'balloonpop'];
  var NEW = ['foodtteok', 'foodmochi', 'fooddish', 'foodmala', 'foodegg', 'fooddango', 'orangepeel', 'candle', 'press', 'balloonpop', 'tilesort', 'phonecase', 'keycap-switch', 'crunchball', 'nanotape'];
  var inCat = function (c) { return ALL.filter(function (g) { return g.grp === c; }); };
  var thumb = function (g) { return 'img/thumb/' + g.img + '.jpg'; };
  var extOf = function (g) { return (CAT[g.grp] || CAT.toy).ext; };
  var catName = function (g) { return (CAT[g.grp] || CAT.toy).name; };

  var BT = '<span class="bt" aria-hidden="true"><b>_</b><b>□</b><b>×</b></span>';
  function tb(icon, title) { return '<div class="tb"><img src="' + icon + '" alt=""><span class="t">' + esc(title) + '</span>' + BT + '</div>'; }
  var HEART = 'img/emo/heart.png';
  function fileIcon(g, i) {
    var isNew = NEW.indexOf(g.id) >= 0;
    return '<a class="f" href="#play=' + encodeURIComponent(g.id) + '" title="' + esc(g.name) + '"><span class="ico"><span class="pic"><img src="' + thumb(g) + '" alt="" loading="lazy"></span>' + (isNew || i % 4 === 0 ? '<i class="heart"></i>' : '') + '</span><b>' + esc(g.name) + '</b>' + (isNew ? '<small class="k">NEW!</small>' : '') + '<small>' + extOf(g) + '</small></a>';
  }
  var href = function (c) { return c.solo ? '#play=' + c.id : '#dir=' + c.id; };
  function folderIcon(c) {
    return '<a class="f" href="' + href(c) + '"><span class="ico"><img src="' + c.icon + '" alt=""></span><b>' + c.name + '</b><small>' + (c.solo ? '바로 열기' : inCat(c.id).length + '개') + '</small></a>';
  }
  var LINKS = CATS.concat([{ id: 'shelf', name: '내 보관함', icon: I + 'shelf.png', solo: 1 }, { id: 'rank', name: '순위', icon: I + 'rank.png', solo: 1 }]);
  function deskIcons() {
    return '<nav class="dicons" aria-label="바로 가기"><a href="#"><img class="logo" src="img/mk/ps-logo2.png" alt="SLIME LAB"></a>' + LINKS.map(function (c) { return '<a class="dic" href="' + href(c) + '"><img src="' + c.icon + '" alt=""><span>' + c.name + '</span></a>'; }).join('') + '</nav>';
  }
  var APPLE = '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.1-1.7-2.9-1.9-3.5-1.9-1.5-.2-2.9.9-3.7.9-.8 0-1.9-.9-3.2-.8-1.6 0-3.1 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8 1.5 0 1.9.8 3.2.8 1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8-.1 0-2.4-.9-2.4-3.9zM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4z"/></svg>';
  var PLAY = '<svg viewBox="0 0 24 24" width="15" height="15"><path d="M4 2.8v18.4c0 .4.4.6.7.4L20.5 12.4c.3-.2.3-.6 0-.8L4.7 2.4c-.3-.2-.7 0-.7.4z" fill="#e47c9f"/><path d="M4 2.8 13.6 12 4 21.2z" fill="#9fd8ff"/></svg>';
  var IOS = 'https://apps.apple.com/app/id6817754472', AND = 'https://play.google.com/store/apps/details?id=com.clearslimelab.app';
  function smenu() {
    var li = function (h, ic, t, ext) { return '<li><a href="' + h + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '><img src="' + ic + '" alt="">' + t + '</a></li>'; };
    return '<div class="smenu" id="smenu" hidden><div class="sd">SLIME LAB</div><ul>' + LINKS.map(function (c) { return li(href(c), c.icon, c.name); }).join('') +
      '<hr>' + li(IOS, I + 'phone.png', 'App Store', 1) + li(AND, I + 'phone.png', 'Google Play', 1) + li('privacy.html', I + 'privacy.png', '개인정보처리방침') + '</ul></div>';
  }
  function taskbar(tasks) {
    return smenu() + '<footer class="task"><button class="start" id="start" aria-expanded="false"><img src="' + HEART + '" alt="">메뉴</button><div class="tasks">' + tasks + '</div>' +
      '<div class="tray"><img src="' + I + 'radio.png" alt="" class="tx"><a class="tx" href="privacy.html">개인정보처리방침</a><span class="tx">© 2026 SLIME LAB</span><span class="clk" id="clk"></span></div></footer>';
  }
  var STORE = '<a class="btn" href="' + IOS + '" target="_blank" rel="noopener">' + APPLE + 'App Store</a><a class="btn" href="' + AND + '" target="_blank" rel="noopener">' + PLAY + 'Google Play</a>';

  // ── CD 플레이어(앱 홈 라디오와 같은 노래) ──
  var SONGS = [['러블리 오르골', 'bgm-home-musicbox.m4a', 'img/thumb/cloud-slime.jpg'], ['오르골 산책', 'bgm-island-musicbox.m4a', 'island/art/isle-blossom.webp'], ['꽃길 오르골', 'bgm-island-mb-01.m4a', 'island/art/places/meadow/gd-wildflowers.webp'], ['바닷가 오르골', 'bgm-island-mb-02.m4a', 'island/art/harbor-boat.webp'], ['구름 낮잠 오르골', 'bgm-island-mb-03.m4a', 'island/art/isle-berry.webp'], ['소풍 오르골', 'bgm-island-mb-04.m4a', 'island/art/places/meadow/gd-picnicmat.webp'], ['빗방울 오르골', 'bgm-island-mb-05.m4a', 'island/art/places/pond-nolotus.webp'], ['빵집 오르골', 'bgm-island-mb-06.m4a', 'island/art/places/map/bakery-new.webp'], ['별빛 오르골', 'bgm-island-mb-07.m4a', 'island/art/isle-lantern.webp'], ['티타임 오르골', 'bgm-island-mb-08.m4a', 'island/art/places/meadow/gd-teatable.webp'], ['젤리 오르골', 'bgm-island-mb-09.m4a', 'island/art/fish-jelly.webp'], ['바람개비 오르골', 'bgm-island-mb-10.m4a', 'island/art/places/map/playground-new.webp'],
    ['버블껌 슈즈', 'bgm-bubblegum-shoes.m4a', 'img/thumb/jelly-press.jpg', 1], ['젤리 카페', 'bgm-game-1.m4a', 'img/thumb/jelly-merge.jpg', 1], ['젤리 카페 2', 'bgm-game-2.m4a', 'img/thumb/jelly-fall.jpg', 1], ['젤리 놀이터', 'bgm-game-3.m4a', 'img/thumb/jelly-jump.jpg', 1], ['젤리 놀이터 2', 'bgm-game-4.m4a', 'img/thumb/jelly-mole.jpg', 1], ['몽글 수족관', 'bgm-game-5.m4a', 'img/thumb/jelly-fish.jpg', 1], ['몽글 수족관 2', 'bgm-game-6.m4a', 'img/thumb/jelly-maze.jpg', 1]];
  var KINDS = ['오르골', '젤리 노래'];
  var cd = { i: 0, au: null, mix: false };
  function cdWin() {
    var s = SONGS[cd.i], k = s[3] ? 1 : 0;
    return '<section class="win cd' + (cd.au && !cd.au.paused ? ' on' : '') + (cd.mix ? ' mix' : '') + '" id="cd">' + tb(I + 'radio.png', 'CD 플레이어') +
      '<div class="cdb"><div class="art"><img id="cdArt" src="' + s[2] + '" alt=""><i class="disc"></i></div><div class="cdt">' +
      '<label class="r"><span>종류:</span><select id="cdK">' + KINDS.map(function (n, j) { return '<option value="' + j + '"' + (j === k ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select></label>' +
      '<label class="r"><span>곡:</span><select id="cdS"></select></label>' +
      '<div class="sk" id="cdSk"><i></i></div>' +
      '<div class="cbs"><b data-c="prev" title="이전 곡">◀◀</b><b data-c="next" title="다음 곡">▶▶</b><b data-c="play" title="재생">▶</b><b data-c="stop" title="멈춤">■</b><b data-c="mix" title="섞어 듣기">●</b></div>' +
      '</div></div></section>';
  }
  function cdFill() {
    var k = +$('#cdK').value, sel = $('#cdS');
    sel.innerHTML = SONGS.map(function (s, j) { return (s[3] ? 1 : 0) === k ? '<option value="' + j + '">' + s[0] + '</option>' : ''; }).join('');
    if ((SONGS[cd.i][3] ? 1 : 0) === k) sel.value = String(cd.i);
  }
  function cdSync() {
    var w = $('#cd'); if (!w) return;
    w.classList.toggle('on', !!(cd.au && !cd.au.paused)); w.classList.toggle('mix', cd.mix);
    $('#cdArt').src = SONGS[cd.i][2];
    var k = SONGS[cd.i][3] ? 1 : 0; if (+$('#cdK').value !== k) { $('#cdK').value = String(k); }
    cdFill();
    var t = cd.au && cd.au.duration ? cd.au.currentTime / cd.au.duration : 0;
    $('#cdSk i').style.left = (t * 100) + '%';
  }
  function cdPlay(i) {
    if (i != null) {
      cd.i = (i + SONGS.length) % SONGS.length;
      if (cd.au) { cd.au.pause(); cd.au = null; }
    }
    if (!cd.au) {
      cd.au = new Audio(SONGS[cd.i][1]); cd.au.volume = .6;
      cd.au.addEventListener('timeupdate', cdSync);
      cd.au.addEventListener('ended', function () { cdPlay(cd.mix ? Math.floor(Math.random() * SONGS.length) : cd.i + 1); });
    }
    var p = cd.au.play(); if (p && p.catch) p.catch(function () {});
    cdSync();
  }
  function cdWire() {
    if (!$('#cd')) return;
    cdFill();
    $('#cdK').onchange = function () { var k = +this.value; for (var j = 0; j < SONGS.length; j++) if ((SONGS[j][3] ? 1 : 0) === k) { cdPlay(j); break; } };
    $('#cdS').onchange = function () { cdPlay(+this.value); };
    $('#cdSk').onclick = function (e) { if (!cd.au || !cd.au.duration) return; var r = this.getBoundingClientRect(); cd.au.currentTime = cd.au.duration * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); cdSync(); };
    $('#cd .cbs').onclick = function (e) {
      var c = e.target.getAttribute('data-c');
      if (c === 'play') cdPlay(); else if (c === 'stop') { if (cd.au) { cd.au.pause(); cd.au.currentTime = 0; } cdSync(); }
      else if (c === 'prev') cdPlay(cd.i - 1); else if (c === 'next') cdPlay(cd.mix ? Math.floor(Math.random() * SONGS.length) : cd.i + 1);
      else if (c === 'mix') { cd.mix = !cd.mix; cdSync(); }
    };
    cdSync();
  }

  // ── 홈(탐색기) ──
  function home(dir) {
    var c = dir && CAT[dir];
    var title, path, count, body = '';
    if (c) {
      var list = inCat(c.id); title = c.name; path = 'C:\\SLIME LAB\\' + c.name + '\\'; count = list.length;
      body = '<div class="grp"><img src="' + c.icon + '" alt="">' + c.name + ' · ' + list.length + '개</div><div class="grid">' + list.map(fileIcon).join('') + '</div>';
    } else {
      title = '놀이'; path = 'C:\\SLIME LAB\\놀이\\';
      var pop = POP.map(function (id) { return BY[id]; }).filter(Boolean);
      var gm = inCat('game').slice(0, 12);
      count = CATS.length + pop.length + gm.length;
      body = '<div class="grp">폴더</div><div class="grid">' + CATS.map(folderIcon).join('') + '</div>' +
        '<div class="grp"><img src="' + HEART + '" alt="">요즘 인기</div><div class="grid">' + pop.map(fileIcon).join('') + '</div>' +
        '<div class="grp"><img src="' + I + 'games.png" alt="">젤리 게임</div><div class="grid">' + gm.map(fileIcon).join('') + '</div>';
    }
    var tree = '<a href="#" class="' + (c ? '' : 'on') + '"><img src="' + I + 'jelly.png" alt="">놀이</a><div class="sub">' +
      LINKS.map(function (k) { return '<a href="' + href(k) + '" class="' + (c === k ? 'on' : '') + '"><img src="' + k.icon + '" alt="">' + k.name + (k.solo ? '' : '<small>' + inCat(k.id).length + '</small>') + '</a>'; }).join('') + '</div>';
    var ex = '<section class="win explorer">' + tb(c ? c.icon : I + 'jelly.png', 'SLIME LAB : [ ' + title + ' ]') +
      '<div class="menu"><span><u>파</u>일</span><span><u>편</u>집</span><span><u>보</u>기</span><span class="hide"><u>즐</u>겨찾기</span><span class="hide"><u>도</u>움말</span></div>' +
      '<div class="tools"><a class="btn' + (c ? '' : ' off') + '" href="#">◀ <span class="hide">뒤로</span></a><a class="btn' + (c ? '' : ' off') + '" href="#">▲ 위로</a><i class="tsep hide"></i>' +
      '<a class="btn hide" href="#play=shelf"><img src="' + I + 'shelf.png" alt="">내 보관함</a><a class="btn hide" href="#play=rank"><img src="' + I + 'rank.png" alt="">순위</a><span class="sp"></span></div>' +
      '<div class="addr"><label>주소</label><span class="box field"><img src="' + (c ? c.icon : I + 'jelly.png') + '" alt="">' + esc(path) + '</span></div>' +
      '<div class="ebody"><nav class="tree field" aria-label="폴더">' + tree + '</nav><div class="files field">' + body + '</div></div>' +
      '<div class="status"><span>' + count + '개 개체</span><span class="sp">SLIME LAB OS</span><span>♥</span></div></section>';
    var side = '<aside class="side home-side"><section class="win hero">' + tb(I + 'make.png', '오늘의 슬라임.JPG') +
      '<div class="ph"><img src="img/cloud-slime.jpg" alt="구름몽글 슬라임" style="object-position:50% 45%"></div>' +
      '<h1>말랑한 슬라임,<br><em>지금 바로</em> 만들어요</h1><div class="cta"><a class="btn pk" href="#play=make">바로 만들기</a><a class="btn" href="#play=toy">놀러 가기</a></div></section>' +
      cdWin() +
      '<section class="win isle">' + tb(I + 'myroom.png', '♥ 마이 아일랜드') + '<a class="pc" href="#play=island"><img src="os-img/island.jpg" alt="마이 아일랜드"><img class="cat" src="img/console/sprites/cat_sit.png" alt=""><img class="bun" src="img/console/sprites/bun_sit.png" alt=""></a>' +
      '<div class="go"><a class="btn pk" href="#play=island">섬에 놀러 가기</a><a class="btn" href="#play=lab"><img src="' + I + 'slimelab-research.png" alt="">연구소</a></div></section>' +
      '<section class="win dlg">' + tb(I + 'phone.png', '앱 설치') + '<div class="row"><img src="web-icons/icon-192.png" alt=""><span><b>폰에서는 앱으로 더 말랑하게</b>만든 슬라임과 섬을 저장하고 이어서 놀아요</span></div><div class="st">' + STORE + '</div></section></aside>';
    return '<div class="desk' + (c ? ' indir' : '') + '">' + deskIcons() + ex + side + '</div>' + taskbar('<a class="tk on" href="#"><img src="' + I + 'jelly.png" alt=""><span>SLIME LAB : [ ' + esc(title) + ' ]</span></a>');
  }

  // ── 플레이어 ──
  var cur = null; // {kind:'cat'|'item', id, name, icon}
  function target(id) {
    if (CAT[id]) return { kind: 'cat', id: id, name: CAT[id].name, icon: CAT[id].icon, hs: CAT[id].hs, pic: id === 'island' ? 'os-img/island.jpg' : id === 'lab' ? 'img/thumb/slime-research.jpg' : 'img/cloud-slime.jpg' };
    if (id === 'shelf') return { kind: 'cat', id: id, name: '내 보관함', icon: I + 'shelf.png', hs: 'shelf', pic: 'img/cloud-slime.jpg' };
    if (id === 'rank') return { kind: 'cat', id: id, name: '순위', icon: I + 'rank.png', hs: 'rank', pic: 'img/cloud-slime.jpg' };
    var g = BY[id]; if (!g) return null;
    return { kind: 'item', id: id, g: g, name: g.name, icon: thumb(g), pic: thumb(g) };
  }
  function wideOn() { try { return localStorage.getItem('os-wide') !== '0'; } catch (e) { return true; } }
  function player(t) {
    var g = t.g;
    var rel = (g ? inCat(g.grp) : inCat(t.id === 'island' || t.id === 'lab' ? 'game' : t.id === 'toy' ? 'toy' : 'make')).filter(function (x) { return x.id !== t.id; }).slice(0, 9);
    var screen = SHOT ? '<img class="shot" src="' + (window.OS_SHOT || t.pic) + '" alt="">' : '<iframe id="app" title="' + esc(t.name) + '" src="index.html?app=1" allow="autoplay; fullscreen; clipboard-read; clipboard-write; camera; microphone"></iframe>';
    var ext = g ? extOf(g) : (CAT[t.id] || {}).ext || '';
    // 12/10 PC에서는 모든 놀이를 화면 가득(폰 크기 버튼으로 바꿀 수 있어요)
    var wideOk = true, wide = wideOn(); // 12/10 사용자: 슬라임·말랑이·게임 전부 화면 가득
    var p = '<div class="pstage"><section class="win player" aria-label="플레이어">' + tb(t.kind === 'item' ? (CAT[g.grp] || CAT.toy).icon : t.icon, 'SLIME 플레이어 - ' + t.name) +
      '<div class="menu"><span><u>파</u>일</span><span><u>보</u>기</span><span><u>놀</u>이</span><span><u>도</u>움말</span></div>' +
      '<div class="screen"><div class="bg" style="background-image:url(\'' + t.pic + '\')"></div>' + screen + '</div>' +
      '<div class="pbar"><span class="lcd"><i></i><span id="rd">준비됨</span><span class="sp"></span><small>' + esc(t.name) + ' ' + esc(ext) + '</small></span></div>' +
      '<div class="pctl"><button class="btn" id="bPrev" title="이전 놀이"><i>◀◀</i></button><button class="btn pk play" id="bPlay"><i>▶</i> 놀기</button><button class="btn" id="bRe" title="처음부터"><i>■</i> <span class="hide">처음부터</span></button><button class="btn" id="bNext" title="다음 놀이"><i>▶▶</i></button>' +
      '<button class="btn" id="bSnd" title="소리"><img src="' + I + 'radio.png" alt=""><span class="hide">소리</span></button><button class="btn hide" id="bFull" title="크게 보기"><i>□</i> 크게</button>' + (wideOk ? '<button class="btn hide" id="bWide" title="화면 크기"><i>' + (wide ? '▢' : '▣') + '</i> ' + (wide ? '폰 크기' : '넓게') + '</button>' : '') + '</div>' +
      '</section></div>';
    var info = '<aside class="side"><section class="win info">' + tb(I + 'mission.png', '정보.TXT') + '<div class="ib"><div class="hd"><span class="pic"><img src="' + t.pic + '" alt=""></span><span><h2>' + esc(t.name) + '</h2><span class="tag">' + esc(g ? catName(g) + ' ' + extOf(g) : ext) + '</span></span></div>' + (g && g.desc ? '<p>' + esc(g.desc) + '</p>' : '') + '</div></section>' +
      '<section class="win rel">' + tb(HEART, '비슷한 놀이') + '<div class="files field"><div class="grid">' + rel.map(fileIcon).join('') + '</div></div>' +
      '<div class="status"><span>' + rel.length + '개 개체</span><span class="sp">SLIME LAB OS</span></div></section>' +
      '<section class="win dlg">' + tb(I + 'phone.png', '앱 설치') + '<div class="st">' + STORE + '</div></section></aside>';
    return '<div class="desk play' + (wide ? ' wide' : '') + '">' + deskIcons() + p + info + '</div>' +
      taskbar('<a class="tk" href="#"><img src="' + I + 'jelly.png" alt=""><span>SLIME LAB : [ 놀이 ]</span></a><a class="tk on" href="#play=' + encodeURIComponent(t.id) + '"><img class="th" src="' + t.icon + '" alt=""><span>' + esc(t.name) + '</span></a>');
  }

  // 플레이어 안 앱에서 열기
  function launch(t, tries) {
    var f = $('#app'), w, d; tries = tries || 0;
    try { w = f.contentWindow; d = f.contentDocument; } catch (e) { return; }
    var rd = $('#rd');
    var ready = w && d && d.readyState === 'complete' && (t.kind === 'cat' ? d.querySelector('.hs [data-hs]') : w.openToys);
    if (!ready) { if (tries < 80) setTimeout(function () { launch(t, tries + 1); }, 150); return; }
    if (tries < 200) { setTimeout(function () { launch(t, 200); }, 700); return; } // 앱이 막 켜진 뒤 잠깐 기다렸다 눌러요
    try {
      if (t.kind === 'cat') {
        var hit = function () { var b = d.querySelector('.hs [data-hs="' + t.hs + '"]'); if (b) b.click(); };
        hit();
        // 섬·연구소처럼 새 창이 떠야 하는 건, 앱이 아직 바빠 안 떴으면 한 번 더 눌러요
        if (/^(island|slimelab-research|rank)$/.test(t.hs)) setTimeout(function () { if (!d.getElementById('ballFrame')) hit(); }, 1500);
      } else {
        w.openToys('all');
        setTimeout(function () {
          var card = d.querySelector('.tg-card[data-id="' + t.id + '"]');
          if (card) card.click(); else if (t.g.url) w.openBall(t.g.url);
        }, 500); // 앱은 갤러리를 연 뒤 0.35초 안의 누름은 무시해요
      }
      if (rd) rd.textContent = '노는 중';
    } catch (e) { if (rd) rd.textContent = '준비됨'; }
  }
  function sibling(dir) {
    if (!cur || !cur.g) return null;
    var l = inCat(cur.g.grp), i = l.findIndex(function (x) { return x.id === cur.id; });
    return l[(i + dir + l.length) % l.length];
  }
  function wire() {
    var f = $('#app');
    if (f) f.addEventListener('load', function () { launch(cur); });
    var on = function (id, fn) { var e = $(id); if (e) e.onclick = fn; };
    on('#bPlay', function () { if (f) { f.focus(); launch(cur); } });
    on('#bRe', function () { if (f) { f.src = 'index.html?app=1&r=' + Date.now(); } });
    on('#bPrev', function () { var s = sibling(-1); if (s) location.hash = 'play=' + s.id; });
    on('#bNext', function () { var s = sibling(1); if (s) location.hash = 'play=' + s.id; });
    on('#bFull', function () { var el = $('.screen'); try { (el.requestFullscreen || el.webkitRequestFullscreen).call(el); } catch (e) {} });
    on('#bWide', function () {
      var dk = $('.desk.play'), w = !dk.classList.contains('wide');
      dk.classList.toggle('wide', w); try { localStorage.setItem('os-wide', w ? '1' : '0'); } catch (e) {}
      this.innerHTML = '<i>' + (w ? '▢' : '▣') + '</i> ' + (w ? '폰 크기' : '넓게');
    });
    on('#bSnd', function () { try { f.contentWindow.SlimeSound.toggle(); this.classList.toggle('off'); } catch (e) {} });
  }
  function startMenu() {
    var b = $('#start'), m = $('#smenu'); if (!b || !m) return;
    var set = function (o) { m.hidden = !o; b.classList.toggle('on', o); b.setAttribute('aria-expanded', o); };
    b.onclick = function (e) { e.stopPropagation(); set(m.hidden); };
    m.onclick = function () { set(false); };
    document.onclick = function (e) { if (!m.hidden && !m.contains(e.target)) set(false); };
  }
  function clock() { var e = $('#clk'); if (!e) return; var d = new Date(), h = d.getHours(); e.textContent = (h < 12 ? '오전 ' : '오후 ') + ((h % 12) || 12) + ':' + String(d.getMinutes()).padStart(2, '0'); }

  function route() {
    var h = decodeURIComponent(location.hash.slice(1)), m;
    var root = $('#os');
    if ((m = /^play=(.+)$/.exec(h)) && (cur = target(m[1]))) {
      if (cd.au) cd.au.pause(); // 놀이 소리와 겹치지 않게 CD는 멈춰요
      root.innerHTML = player(cur); document.title = cur.name + ' — SLIME LAB'; wire();
    } else {
      cur = null; m = /^dir=(.+)$/.exec(h);
      root.innerHTML = home(m && m[1]); document.title = 'SLIME LAB — 슬라임 만들기 · ASMR 장난감 · 미니게임';
    }
    cdWire(); startMenu(); clock(); window.scrollTo(0, 0);
  }
  addEventListener('hashchange', route);
  setInterval(clock, 15000);
  route();
})();
