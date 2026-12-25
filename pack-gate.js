/* 12/15 나중에 받는 게임 그림 (아이폰·안드로이드 앱). 게임 화면 <head> 맨 첫 줄에:
   <script src="pack-gate.js" data-pack="clean" data-mb="25"></script>
   앱이 window.__slimePacks(쓸 수 있는 팩 이름)를 넣어 줘요. 거기 없으면 화면을 멈추고 '받기' 단추만 보여 줘요.
   웹은 __slimePacks 가 없어서 아무 일도 안 해요. 팩 목록·서버: tools/앱용량/팩/make_packs.py
   12/16 화면: 시안 A '젤리 병'(병에 분홍 젤리가 차오르고 젤리 친구가 물결 위에서 둥실). 글은 숫자·기호만. */
(function () {
  var s = document.currentScript;
  var JELLY = 'data:image/webp;base64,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'; // 젤리 친구 그림(176px, 받기 전에도 보여야 해서 파일 안에)
  // 12/15 마이룸처럼 고른 테마에 따라 팩이 다른 화면은 window.slimePackGate(팩, MB, 닫으면 갈 곳) 을 불러요. 막았으면 true
  window.slimePackGate = gate;
  if (s && s.dataset.pack) gate(s.dataset.pack, s.dataset.mb, s.dataset.back);
  function gate(P, MB, BACK) {
  var L = window.__slimePacks;
  if (!P || !Array.isArray(L) || L.indexOf(P) >= 0) return false;
  // 나머지 화면은 안 읽게 멈춰요. 안드로이드 크롬은 window.stop() 하면 이 화면을 아예 안 그려서(빈 분홍 화면),
  // 뒤를 통째로 안 보이는 글 칸(plaintext)에 넣어요: 그림·스크립트를 하나도 안 열고 화면은 정상으로 그려져요
  var droid = /Android/i.test(navigator.userAgent) && document.readyState === 'loading' && !!document.currentScript;
  if (droid) document.write('<plaintext hidden style="display:none!important">'); else try { window.stop(); } catch (e) {}
  MB = MB || ''; BACK = BACK || ''; var reloading = false, closed = false, hs = [];
  // 12/21 가장 위 창의 연결을 써요. 안드로이드는 iframe 안에도 Capacitor 가 있지만 대답은 맨 위 창으로만 와서, 안쪽 것을 쓰면 영영 안 끝나요
  function cap() { var w = window, c = null; for (var i = 0; i < 6 && w; i++) { try { if (w.Capacitor && w.Capacitor.Plugins && w.Capacitor.Plugins.SlimePack) c = w.Capacitor; } catch (e) {} if (w === w.parent) break; w = w.parent; } return c; }
  // 리스너는 부모 화면의 플러그인에 붙어서, 이 화면을 닫아도 남아요. 닫거나 다시 열 때 다 떼고, 늦게 붙은 것도 바로 떼요
  function drop() { hs.forEach(function (x) { try { x.remove(); } catch (e) {} }); hs = []; }
  function keep(p) { Promise.resolve(p).then(function (x) { if (!x) return; if (reloading || closed) { try { x.remove(); } catch (e) {} } else hs.push(x); }, function () {}); }
  function reload() { if (reloading || closed) return; reloading = true; drop(); location.reload(); }
  window.addEventListener('pagehide', function () { closed = true; drop(); });
  // 뒤로 가기로 같은 화면이 되살아나면(리스너가 다 떨어진 채) 새로 열어요
  window.addEventListener('pageshow', function (e) { if (e.persisted) location.reload(); });
  function close() { closed = true; drop(); if (BACK) { location.href = BACK; return; } /* 12/16 청소 메뉴에서 연 게임은 청소 판 고르기로(게임 안 '뒤로' 단추와 같게) */ if (/[?&]from=clean/.test(location.search)) { location.replace('clean.html?pick' + (/[?&]mute/.test(location.search) ? '&mute' : '')); return; } /* 섬 건물 안처럼 섬 화면 안에서 열린 곳은 그 화면으로 */ try { if (parent !== window && typeof parent.closeBall === 'function') return parent.closeBall(); } catch (e) {} try { history.back(); } catch (e) {} }
  function build() {
    if (document.getElementById('__pk')) return;
    var d = document, root = d.documentElement;
    // window.stop() 이 viewport 줄보다 먼저 멈추면 화면이 980px 폭으로 작아져요. 없으면 넣어요
    if (!d.querySelector('meta[name="viewport"]')) { var vm = d.createElement('meta'); vm.name = 'viewport'; vm.content = 'width=device-width,initial-scale=1,viewport-fit=cover'; (d.head || root).appendChild(vm); }
    var b = d.body || root.appendChild(d.createElement('body'));
    var st = d.createElement('style');
    // 병 200x250: 뚜껑 34, 유리 210(테두리 4). 젤리 물 높이 22px(빈 병)~160px(다 받음)
    st.textContent = '#__pk{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(120% 70% at 50% 0%,#ffe3ef 0%,#fbe9f6 45%,#efe6ff 100%);font:800 21px/1.2 ui-rounded,"SF Pro Rounded",-apple-system,system-ui,sans-serif;color:#7a2e52;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
      '#__pk *{box-sizing:border-box;margin:0;padding:0}' +
      '#__pk .dt{position:absolute;inset:0;background-image:radial-gradient(#fff 1.6px,transparent 1.8px);background-size:26px 26px;opacity:.55;pointer-events:none}' +
      '#__pk .c{position:relative;display:flex;flex-direction:column;align-items:center;gap:34px}' +
      '#__pk .jar{position:relative;width:200px;height:250px}' +
      '#__pk .lid{position:absolute;left:38px;top:0;width:124px;height:34px;border-radius:14px;background:linear-gradient(#ffc7dc,#f7a3c4);box-shadow:inset 0 -5px 0 rgba(200,80,130,.18),0 4px 0 #e98bb3}' +
      '#__pk .lid:after{content:"";position:absolute;left:12px;right:12px;top:7px;height:6px;border-radius:6px;background:rgba(255,255,255,.55)}' +
      '#__pk .gl{position:absolute;left:0;top:40px;width:200px;height:210px;border-radius:46px 46px 64px 64px;background:rgba(255,255,255,.55);border:4px solid rgba(255,255,255,.95);box-shadow:0 18px 40px -14px rgba(230,120,170,.45),inset 0 0 0 2px rgba(247,170,205,.35);overflow:hidden;-webkit-mask-image:-webkit-radial-gradient(white,black)}' +
      '#__pk .lq{position:absolute;left:0;right:0;bottom:0;height:22px;background:linear-gradient(#ffb3d1,#f58ab6);transition:height .45s cubic-bezier(.3,1.4,.5,1)}' +
      '#__pk .wv{position:absolute;left:0;top:-15px;width:400px;height:16px;animation:__pkw 2.4s linear infinite}' +
      '#__pk .bb{position:absolute;bottom:-14px;border-radius:50%;background:rgba(255,255,255,.6);opacity:0}' +
      '#__pk.busy .bb{animation:__pkb 2.2s ease-in infinite}' +
      '#__pk .sh{position:absolute;left:18px;top:24px;width:14px;height:120px;border-radius:10px;background:rgba(255,255,255,.7);z-index:2}' +
      '#__pk .pc{position:absolute;left:0;right:0;text-align:center;font-size:34px;color:#fff;text-shadow:0 2px 0 rgba(200,70,120,.35);visibility:hidden;z-index:3;transition:bottom .45s cubic-bezier(.3,1.4,.5,1)}' +
      '#__pk.busy .pc{visibility:visible}#__pk .pc.lo{color:#e0679b;text-shadow:0 2px 0 #fff}' +
      '#__pk .jl{position:absolute;left:62px;width:76px;height:76px;top:178px;transition:top .45s cubic-bezier(.3,1.4,.5,1),filter .3s}' +
      '#__pk .jl img{display:block;width:76px;height:76px;image-rendering:pixelated;animation:__pkj 2.6s ease-in-out infinite;transform-origin:50% 80%}' +
      '#__pk.fail .jl{filter:saturate(.7)}' +
      // 게임 화면의 button·img 규칙(최소 크기·테두리·그림자 등)이 덮개 안까지 오지 않게 막아요
      '#__pk button{font:inherit;color:inherit;border:0;border-radius:0;background:none;box-shadow:none;min-width:0;min-height:0;max-width:none;max-height:none;cursor:pointer;transform:none;outline:0}' +
      '#__pk button:focus-visible{outline:3px solid #f37aab;outline-offset:3px}' +
      '#__pk img{max-width:none;max-height:none;border:0;pointer-events:none}' +
      '#__pk .go{display:flex;align-items:center;justify-content:center;gap:10px;min-width:190px;height:60px;padding:0 30px;border-radius:999px;background:linear-gradient(#ff9cc4,#f37aab);color:#fff;box-shadow:0 7px 0 #db5f92,0 14px 24px -6px rgba(240,110,160,.55)}' +
      '#__pk .go:active{transform:translateY(4px);box-shadow:0 3px 0 #db5f92,0 8px 16px -6px rgba(240,110,160,.55)}' +
      '#__pk .ch{display:none;align-items:center;height:40px;margin:10px 0;padding:0 18px;border-radius:999px;background:rgba(255,255,255,.8);color:#c25b8a;font-size:17px;font-variant-numeric:tabular-nums}' +
      '#__pk.busy .go{display:none}#__pk.busy .ch{display:flex}' +
      '#__pk .x{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));right:calc(14px + env(safe-area-inset-right,0px));width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.85);color:#a0577c;font:700 20px/44px system-ui;text-align:center;box-shadow:0 4px 14px rgba(200,110,150,.18);z-index:5}' +
      '@keyframes __pkw{to{transform:translateX(-200px)}}' +
      '@keyframes __pkj{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-5px) rotate(3deg)}}' +
      '@keyframes __pkb{0%{transform:translateY(0);opacity:0}15%{opacity:1}100%{transform:translateY(-150px);opacity:0}}' +
      '@media (max-height:520px){#__pk .c{transform:scale(.72)}}' +
      '@media (prefers-reduced-motion:reduce){#__pk .wv,#__pk .jl img,#__pk.busy .bb{animation:none}#__pk .lq,#__pk .jl,#__pk .pc{transition:none}}';
    b.appendChild(st);
    var w = d.createElement('div'); w.id = '__pk';
    var arrow = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>';
    var wave = '<svg class="wv" viewBox="0 0 400 16" preserveAspectRatio="none"><path d="M0 9Q25 1 50 9T100 9T150 9T200 9T250 9T300 9T350 9T400 9V16H0Z" fill="#ffb3d1"/></svg>';
    var bub = '<i class="bb" style="left:40px;width:12px;height:12px;animation-delay:0s"></i><i class="bb" style="left:130px;width:8px;height:8px;animation-delay:.8s"></i><i class="bb" style="left:96px;width:10px;height:10px;animation-delay:1.5s"></i>';
    w.innerHTML = '<div class="dt"></div><button class="x" aria-label="close">&#10005;</button><div class="c">' +
      '<div class="jar"><div class="lid"></div><div class="gl"><div class="sh"></div><div class="lq">' + wave + bub + '</div><div class="pc lo">0%</div></div>' +
      '<div class="jl"><img alt="" src="' + JELLY + '"></div></div>' +
      '<button class="go">' + arrow + '<span>' + MB + 'MB</span></button><div class="ch">0 / ' + MB + 'MB</div></div>';
    b.appendChild(w);
    var go = w.querySelector('.go'), lab = go.querySelector('span'), lq = w.querySelector('.lq'), pc = w.querySelector('.pc'), jl = w.querySelector('.jl'), ch = w.querySelector('.ch');
    var busy = false, finished = false, failed = false, level = 0, bytes = null;
    var mbf = function (n) { return (n / 1e6).toFixed(1); };
    // p(0~100)만큼 젤리 물을 채우고, 젤리 친구를 물결 위에 띄워요
    function fill(p) {
      level = p; var h = Math.round(22 + p * 1.38);
      lq.style.height = h + 'px'; jl.style.top = (246 - h - 46) + 'px';
      pc.textContent = p + '%';
      // 물이 낮으면 숫자는 물 위(유리 안)에 분홍색, 높아지면 물 안에 흰색
      if (h >= 70) { pc.className = 'pc'; pc.style.bottom = (h - 60) + 'px'; } else { pc.className = 'pc lo'; pc.style.bottom = (h + 54) + 'px'; }
      // 칩 숫자는 앱이 알려 준 바이트 그대로(아직 모르면 0 / 적어 둔 MB)
      ch.textContent = bytes ? mbf(bytes[0]) + ' / ' + mbf(bytes[1]) + 'MB' : (p ? '' : '0 / ') + MB + 'MB';
    }
    // 다 받으면(download 끝 · done 알림 중 먼저 온 것) 병을 끝까지 채우고, 물이 다 오른 뒤 열어요
    function finish() { if (finished || closed) return; finished = true; busy = true; w.className = 'busy'; if (bytes) bytes[0] = bytes[1]; fill(100); setTimeout(reload, 520); }
    w.querySelector('.x').onclick = close;
    // 홈 화면의 '불러오는 중' 덮개는 게임 화면 load 를 기다려요. 멈춘 화면은 load 가 안 와서 직접 알려 줘요
    try { var fe = window.frameElement; if (fe) fe.dispatchEvent(new Event('load')); } catch (e) {}
    // 12/15 와이파이면 앱이 뒤에서 미리 받아요. 이 게임 팩을 받는 중이면 단추를 안 눌러도 진행을 보여 주고, 다 되면 바로 열어요
    var C0 = cap();
    if (C0) {
      var SP0 = C0.Plugins.SlimePack;
      try { keep(SP0.addListener('done', function (e) { if (e && e.pack === P) finish(); })); } catch (e) {}
      // 진행 알림은 처음부터 들어요. 화면을 연 뒤에 미리 받기가 시작돼도 같은 받기에 합류해요(앱이 같은 팩은 한 번만 받아요)
      try { keep(SP0.addListener('progress', function (e) {
        if (finished || closed || !e || e.pack !== P || !e.total) return;
        bytes = [e.done, e.total];
        // 끊긴 뒤에는 저절로 다시 받지 않아요(↻ 를 눌러야 해요)
        if (!busy) { if (failed) return; go.onclick(); }
        fill(Math.min(100, Math.floor(e.done * 100 / e.total)));
      })); } catch (e) {}
      // 이 화면이 뜨는 사이에 다 받았으면 바로 열고, 받는 중이면 진행을 보여 줘요
      try { SP0.status().then(function (r) { if (!r) return; if (r.available && r.available.indexOf(P) >= 0) return finish(); if (r.busy && r.busy.indexOf(P) >= 0 && !busy) go.onclick(); }, function () {}); } catch (e) {}
    }
    go.onclick = function () {
      if (busy || finished || closed) return;
      var C = cap(); if (!C) { lab.textContent = '!'; return; }
      busy = true; failed = false; w.className = 'busy'; fill(level);
      C.Plugins.SlimePack.download({ pack: P }).then(finish, function () {
        if (finished || closed) return; busy = false; failed = true;
        // 끊기면 물은 그대로 두고 젤리 친구 색만 살짝 빼요. 다시 누르면 받은 것은 건너뛰어요
        w.className = 'fail'; lab.textContent = '↻ ' + MB + 'MB'; go.querySelector('svg').style.display = 'none';
      });
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
  // window.stop() 뒤엔 DOMContentLoaded 가 안 올 수 있어요
  setTimeout(function () { if (!document.getElementById('__pk')) build(); }, 0);
  return true;
  }
})();
