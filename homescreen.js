/* 홈을 '폰 홈화면'처럼(11/15 사용자: 홈화면처럼 앱을 꾸며도 되겠다 → 해봐).
   지피티가 그린 도트 배경(img/home/wall.jpg)과 앱 아이콘(img/home/*.png) 위에 위젯 2개(라디오·마이룸) + 아이콘 + 아래 독.
   예전 홈(로고·큰 버튼 3개·작은 칸)은 숨기기만 해요: 오늘의 장난감·젤리·프리미엄 같은 원래 기능은 그 버튼을 대신 눌러서 그대로 써요. */
(function () {
  'use strict';
  if (window.__homeScreen) return; window.__homeScreen = 1;
  const T = s => (window.I18N && I18N.lang !== 'ko' && I18N.t) ? I18N.t(s) : s;
  const isAnd = window.Capacitor?.getPlatform?.() === 'android';
  const css = document.createElement('style');
  css.textContent = [
    'html body[data-screen="home"],html body .native-pixel-home,html body .native-pixel-home .native-home-scene{background:#e9b8f0 url(img/home/wall.jpg) 50% 0/cover no-repeat!important}',
    '.native-pixel-home .native-home-scene>*:not(.hs):not(.app-privacy-link):not(.app-version):not(.mbg){display:none!important}',
    '.native-pixel-home .native-home-scene{justify-content:flex-start!important;gap:0!important;padding:calc(env(safe-area-inset-top) + 14px) 14px calc(env(safe-area-inset-bottom) + 10px)!important}',
    '.hs{width:min(100%,430px);margin:0 auto;display:flex;flex-direction:column;gap:14px;font-family:"Galmuri11",ui-monospace,monospace;color:#7a1f55;flex:1}',
    '.hs-logo{height:clamp(44px,7dvh,64px);background:url(img/mk/ps-logo2.png) 50% 50%/contain no-repeat;image-rendering:pixelated}',
    '.hs [role=button]{box-sizing:border-box;user-select:none;-webkit-user-select:none;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
    '.hs [role=button]:active{transform:scale(.94)}',
    /* 라디오 위젯: 옛날 CD 플레이어 창 */
    '.hs-radio{display:flex;flex-direction:column;border-radius:18px;overflow:hidden;background:#efe9f2;box-shadow:0 4px 0 rgba(122,31,85,.25),0 0 0 2px #fff inset}',
    '.hs-radio .tb{display:flex;align-items:center;gap:6px;height:24px;padding:0 10px;background:linear-gradient(90deg,#c86fd6,#ff8fc6);color:#fff;font-size:11px;letter-spacing:1px}.hs-radio .tb i{margin-left:auto;display:flex;gap:4px}.hs-radio .tb i b{width:12px;height:10px;background:#fbe3f6;border:1px solid #fff;display:block}',
    '.hs-radio .bd{display:flex;gap:10px;align-items:center;padding:9px 10px}.hs-radio .art{flex:none;width:58px;height:58px;border-radius:8px;background:#fde9f3 url(img/home98/radio.png?v=pk4) center/80% no-repeat;image-rendering:pixelated}',
    '.hs-radio .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}.hs-radio .row{display:flex;gap:6px;align-items:center;font-size:10px;color:#9a6a8f}.hs-radio .row span{flex:1;background:#fff;border:1px solid #d9c7de;padding:3px 6px;font-size:11px;color:#5a2a55;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.hs-radio .ctl{display:flex;gap:6px}.hs-radio .ctl b{flex:1;height:18px;border:1px solid #c9b5cf;background:linear-gradient(#fff,#e7dcea);display:flex;align-items:center;justify-content:center;font-size:9px;color:#7a1f55}',
    /* 마이룸 위젯 + 아이콘 2x2 */
    '.hs-mid{display:grid;grid-template-columns:1fr 1fr;gap:14px}',
    '.hs-room{position:relative;aspect-ratio:1;border-radius:22px;overflow:hidden;background:#fbd6ea url(myroom-topdown/art/preview-pink.jpg) 50% 50%/cover no-repeat;image-rendering:pixelated;box-shadow:0 4px 0 rgba(122,31,85,.25),0 0 0 3px #fff inset}',
    '.hs-room .fr{position:absolute;bottom:16%;width:14%;aspect-ratio:1;background:center bottom/contain no-repeat;image-rendering:pixelated;animation:hsBob 1.6s steps(2) infinite}',
    '.hs-room .fr.c{left:37%;background-image:url(img/console/sprites/cat_sit.png)}.hs-room .fr.b{left:53%;background-image:url(img/console/sprites/bun_sit.png);animation-delay:.8s}',
    '@keyframes hsBob{50%{transform:translateY(-3%)}}',
    '.hs-room .lb,.hs-ic .lb{position:absolute;left:0;right:0;bottom:-20px;text-align:center;font-size:11px;color:#fff;text-shadow:0 1px 0 #a3245f,0 0 3px #a3245f;white-space:nowrap}',
    '.hs-room .lb{bottom:6px}',
    '.hs-room.hs-isle .tb{white-space:nowrap!important;overflow:hidden!important;letter-spacing:-.3px!important;gap:3px!important}.hs-room.hs-isle .tb i{flex:none}.hs-room .tb .tbt{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media (max-width:440px){.hs-room .tb i b:nth-child(-n+2){display:none!important}}', /* 12/08 마이 아일랜드: 제목 한 줄 */
    '@media (max-width:340px){.hs-room.hs-isle .tb{letter-spacing:-1px!important;padding-left:3px!important;padding-right:2px!important;gap:2px!important}}@media (min-width:600px) and (max-width:699px){.native-pixel-home .native-home-scene{width:100%!important}}', /* 12/10 갤럭시 확인: 폭 320(화면 크게 설정)에서 '마이 아일…' 잘림 → 글자 사이·여백만 줄여 다 보이게 · 폴드 펼침(600~699)에서 홈 바탕이 620까지만 깔려 양옆에 진한 띠 → 끝까지 */
    '.hs-quad{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:0 12px;justify-items:center}.hs-quad .hs-ic{width:74%;align-self:start}',
    '.hs-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:22px 12px;padding-bottom:16px}',
    '.hs-ic{position:relative;display:block;aspect-ratio:1;border-radius:22%;background:center/100% 100% no-repeat;image-rendering:pixelated;filter:drop-shadow(0 3px 0 rgba(122,31,85,.25))}',
    '.hs-ic .dot{position:absolute;right:-3px;top:-3px;width:12px;height:12px;border-radius:50%;background:#ff3d8b;border:2px solid #fff}',
    '.hs-dock{margin-top:auto;display:flex;justify-content:space-around;gap:10px;padding:12px 14px 22px;border-radius:26px;background:rgba(255,255,255,.35);box-shadow:inset 0 0 0 1px rgba(255,255,255,.6)}',
    '.hs-dock .hs-ic{width:clamp(54px,15vw,66px)}',
    '.native-pixel-home .app-version{display:none!important}.native-pixel-home .app-privacy-link{position:static!important;display:block;margin:8px auto 0!important;font-size:10px!important;opacity:.75;text-align:center;width:max-content}',
    /* 11/15 사용자 '깔끔하고 가독성 있게': 아이콘 크기 하나로 통일(--ic), 이름표는 흰 알약 위 진한 글씨, 라디오 위젯 글씨 줄이고 단순하게, 배경 구름 위에 얇은 흰 막 */
    '.native-pixel-home .native-home-scene{--ic:clamp(58px,16vw,70px)}',
    '.native-pixel-home .native-home-scene:before{content:"";position:absolute;inset:0;background:rgba(255,255,255,.18);pointer-events:none}',
    '.hs{position:relative;gap:18px}',
    '.hs .hs-ic{width:var(--ic)!important;justify-self:center}',
    '.hs-quad{gap:26px 0!important;align-content:start}',
    '.hs-grid{gap:30px 0!important;justify-items:center;padding-bottom:22px}',
    '.hs-room .lb,.hs-ic .lb{bottom:-22px;left:50%;right:auto;transform:translateX(-50%);font-size:12px;font-weight:700;color:#7a1f55;text-shadow:none;background:rgba(255,255,255,.88);padding:2px 8px;border-radius:9px;box-shadow:0 1px 0 rgba(163,36,95,.18)}',
    '.hs-room .lb{bottom:8px}',
    '.hs-dock{padding:12px 10px 28px!important;background:rgba(255,255,255,.55)!important}',
    '.hs-radio .row span{font-size:12px!important}.hs-radio .row{font-size:11px!important}',
    /* 11/15 사용자 '윈도우 98 느낌': 위젯은 옛날 컴퓨터 창(입체 테두리·제목 막대·_ □ × 단추), 아이콘 이름은 창에서 고른 듯한 분홍 네모 이름표, 아래는 '시작' 단추·시계가 있는 작업 표시줄(분홍 톤, 회사 로고·이름 없음) */
    '.hs-win{background:#f7e7ef!important;border-radius:0!important;box-shadow:inset -2px -2px 0 #8a5a76,inset 2px 2px 0 #fff,inset -4px -4px 0 #c9a3b8,inset 4px 4px 0 #fdf4f8,0 3px 0 rgba(122,31,85,.18)!important;padding:4px!important;overflow:visible!important}',
    '.hs-win .tb{height:22px!important;margin:0 0 4px!important;padding:0 4px 0 6px!important;background:linear-gradient(90deg,#e47c9f,#f8c4d8)!important;color:#fff!important;text-shadow:1px 1px 0 #b85a7c!important;font-size:11px!important;font-weight:700;letter-spacing:.5px;border-radius:0!important;display:flex;align-items:center;gap:6px}',
    '.hs-win .tb i{margin-left:auto;display:flex!important;gap:2px}.hs-win .tb i b{width:16px!important;height:14px!important;background:#f7e7ef!important;border:0!important;box-shadow:inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff,inset -2px -2px 0 #c9a3b8;color:#5a2a48;font:700 9px/14px monospace;text-align:center;display:block}',
    '.hs-win .tb i b:nth-child(1):before{content:"_"}.hs-win .tb i b:nth-child(2):before{content:"□"}.hs-win .tb i b:nth-child(3):before{content:"×"}',
    '.hs-radio.hs-win .bd{background:#fff;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff;padding:8px!important}',
    '.hs-radio.hs-win .ctl b{border-radius:0!important;background:#f7e7ef!important;border:0!important;box-shadow:inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff,inset -2px -2px 0 #c9a3b8!important;height:22px!important;font-size:11px!important}',
    '.hs-room.hs-win{align-self:start;width:100%;min-width:0;aspect-ratio:auto!important;height:auto!important;background:#f7e7ef!important;display:grid;grid-template-rows:auto auto}.hs-room.hs-win .pic{position:relative;justify-self:stretch;width:100%;height:auto;max-width:100%;aspect-ratio:1;background:#fbd6ea url(myroom-topdown/art/preview-pink.jpg) center/cover no-repeat;image-rendering:pixelated;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff}',
    '.hs-room.hs-win .lb{display:none}',
    '.hs-room .fr{bottom:20%!important}',
    'html.skinaqua .hs-start img{filter:hue-rotate(-128deg) saturate(1.15) brightness(1.04)}html.skin98 .hs-start img{filter:hue-rotate(-110deg) saturate(1.4) brightness(.72)}', /* 11/16 메뉴 하트도 스킨 색 */ /* 11/16 사용자 '마이룸 애들 너무 커': 작게, 바닥 가운데 */
    'html.skinaqua .hs-room .fr.c{background-image:url(img/console/sprites/cat_sit_aqua.png)}html.skinaqua .hs-room .fr.b{background-image:url(img/console/sprites/bun_sit_aqua.png)}html.skin98 .hs-room .fr.c{background-image:url(img/console/sprites/cat_sit_98.png)}html.skin98 .hs-room .fr.b{background-image:url(img/console/sprites/bun_sit_98.png)}',
    '.hs-ic .lb{border-radius:0!important;background:#e47c9f!important;color:#fff!important;box-shadow:none!important;padding:1px 6px!important;font-weight:400!important;outline:1px dotted #ffd1e6;outline-offset:-2px}',
    /* 작업 표시줄 */
    '.hs-dock{position:fixed!important;left:0;right:0;bottom:0;margin:0!important;border-radius:0!important;padding:4px 6px calc(4px + env(safe-area-inset-bottom))!important;background:#f2dbe7!important;box-shadow:inset 0 2px 0 #fff,0 -1px 0 #c9a3b8!important;display:flex!important;align-items:center;justify-content:flex-start!important;gap:6px!important;z-index:5}',
    '.hs-start{display:flex;align-items:center;gap:5px;height:34px;padding:0 10px;background:#f7e7ef;box-shadow:inset -2px -2px 0 #8a5a76,inset 2px 2px 0 #fff,inset -3px -3px 0 #c9a3b8;font:700 14px "Galmuri11",monospace;color:#5a1a40}',
    '.hs-start.on{box-shadow:inset 2px 2px 0 #8a5a76,inset -2px -2px 0 #fff}.hs-start img{width:20px;height:20px;image-rendering:pixelated}',
    '.hs-tray{margin-left:auto;display:flex;align-items:center;gap:8px;height:34px;padding:0 8px;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff;font:12px "Galmuri11",monospace;color:#5a1a40}',
    '.hs-tray [role=button]{width:24px;height:24px;background:center/contain no-repeat;image-rendering:pixelated;position:relative}.hs-tray .dot{position:absolute;right:-3px;top:-3px;width:8px;height:8px;border-radius:50%;background:#ff3d8b;border:1px solid #fff}',
    '.hs-menu{position:fixed;left:6px;bottom:calc(46px + env(safe-area-inset-bottom));z-index:6;width:220px;background:#f7e7ef;box-shadow:inset -2px -2px 0 #8a5a76,inset 2px 2px 0 #fff,inset -3px -3px 0 #c9a3b8,4px 4px 0 rgba(90,26,64,.2);display:flex;padding:3px}',
    '.hs-menu[hidden]{display:none}.hs-menu .side{width:26px;background:linear-gradient(0deg,#e47c9f,#f39ac6);color:#fff;writing-mode:vertical-rl;transform:rotate(180deg);font:700 13px "Galmuri11",monospace;padding:8px 0;text-align:right;letter-spacing:1px}',
    '.hs-menu ul{list-style:none;margin:0;padding:2px;flex:1}.hs-menu li{display:flex;align-items:center;gap:10px;padding:6px 8px;font:13px "Galmuri11",monospace;color:#3a1030}.hs-menu li img{width:26px;height:26px;image-rendering:pixelated}.hs-menu li:active,.hs-menu li:hover{background:#e47c9f;color:#fff}.hs-menu hr{border:0;border-top:1px solid #c9a3b8;border-bottom:1px solid #fff;margin:3px 2px}',
    '.hs{padding-bottom:calc(56px + env(safe-area-inset-bottom))}','.native-pixel-home .app-privacy-link{position:absolute!important;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none}',
    /* 11/15 사용자 레퍼런스(보라 옛날 컴퓨터 바탕화면): 판판한 연보라 바탕 + 작은 반짝이, 아이콘은 타일 없이 옛날 도트 아이콘, 이름표는 글씨만 */
    'html body[data-screen="home"],html body .native-pixel-home,html body .native-pixel-home .native-home-scene{background:#fadbe8 url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27120%27 height=%27120%27 shape-rendering=%27crispEdges%27%3E%3Cg fill=%27%23f5ecff%27%3E%3Crect x=%2718%27 y=%2716%27 width=%272%27 height=%272%27/%3E%3Crect x=%2790%27 y=%2734%27 width=%272%27 height=%272%27/%3E%3Crect x=%2754%27 y=%2788%27 width=%272%27 height=%272%27/%3E%3Cpath d=%27M100 90h2v3h3v2h-3v3h-2v-3h-3v-2h3z%27/%3E%3Cpath d=%27M30 60h2v3h3v2h-3v3h-2v-3h-3v-2h3z%27/%3E%3C/g%3E%3C/svg%3E") repeat!important}',
    '.native-pixel-home .native-home-scene:before{display:none}',
    '.hs .hs-ic{background-size:contain!important;border-radius:0!important;filter:none!important}',
    '.hs-ic .lb{background:none!important;outline:none!important;color:#3a1438!important;font-size:12px!important;font-weight:700!important;padding:0!important;bottom:-20px!important;text-shadow:0 1px 0 rgba(255,255,255,.7)!important}',
    '.hs-ic:active .lb,.hs-ic:focus .lb{background:#e47c9f!important;color:#fff!important;outline:1px dotted #fff!important;padding:0 4px!important}',
    '.hs-dock2{margin-top:auto;display:grid;grid-template-columns:repeat(5,1fr);justify-items:center;padding:14px 0 30px;border-top:2px solid rgba(255,255,255,.5);background:rgba(255,255,255,.18)}',
    '.hs-ic .dot{position:absolute;right:2px;top:2px;width:12px;height:12px;border-radius:50%;background:#ff3d8b;border:2px solid #fff}',
    '.hs-radio .rsel{flex:1;min-width:0;width:100%;height:28px;font:12px "Galmuri11",monospace;color:#3a1438;background:#fff;border:0;border-radius:0;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff,inset 2px 2px 0 #c9a3b8;padding:0 24px 0 6px;-webkit-appearance:none;appearance:none}',
    '.hs-radio .row{position:relative}.hs-radio .row:after{content:"▼";position:absolute;right:3px;top:3px;width:20px;height:22px;display:flex;align-items:center;justify-content:center;font-size:9px;color:#5a2a48;background:#f7e7ef;box-shadow:inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff;pointer-events:none}',
    '.hs-wdlg{position:fixed;inset:0;z-index:2700;display:flex;align-items:center;justify-content:center;background:rgba(60,20,60,.25)}.hs-wdlg .hs-win{width:min(88vw,340px)}.hs-wdlg .wl{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:10px;background:#fff;box-shadow:inset 1px 1px 0 #8a5a76}',
    '.hs-wdlg [data-s]{display:flex;flex-direction:column;align-items:center;gap:4px;font:12px "Galmuri11",monospace;color:#3a1438}.hs-wdlg [data-s] i{display:block;width:100%;aspect-ratio:3/4;box-shadow:inset 0 0 0 2px #8a5a76}.hs-wdlg [data-s]:active i{outline:2px dotted #e47c9f}',
    '.hs-wdlg [data-w]{display:flex;flex-direction:column;align-items:center;gap:4px;font:11px "Galmuri11",monospace;color:#3a1438}.hs-wdlg [data-w] i{display:block;width:100%;aspect-ratio:3/4;box-shadow:inset 0 0 0 2px #8a5a76}.hs-wdlg [data-w]:active i{outline:2px dotted #e47c9f}',
    /* 11/15 사용자 레퍼런스: 라디오 창 = 옛날 CD 플레이어(앨범 그림·종류/곡 고르기·진행 막대·버튼 줄), 홈에서 바로 재생 */
    '.hs-cd .tb img{width:16px;height:16px;image-rendering:pixelated}',
    /* 11/15 사용자: 동물 대신 CD가 돌아가게. 가운데 동그라미엔 지금 곡 그림 */
    '.hs-cd .art{display:flex;align-items:center;justify-content:center}.hs-cd .art i.c,.hs-cd .art i.b{display:none}',
    '.hs-cd .art i.disc,#radioPod i.disc{position:relative;display:block!important;left:auto;right:auto;bottom:auto;height:auto;width:86%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,transparent 0 7%,#e8e8f0 7.5% 9%,#b8b8c8 9.5% 10.5%,transparent 11%),repeating-radial-gradient(circle,rgba(255,255,255,.18) 0 2px,rgba(0,0,0,.03) 2px 4px),conic-gradient(from 20deg,#f4f4fa,#cfe8ff,#ffd3ea,#fff4c2,#d2ffe6,#e9e2ff,#f4f4fa,#cfe8ff,#ffd3ea,#fff4c2,#f4f4fa);box-shadow:inset 0 0 0 2px #b9b9cc,0 2px 4px rgba(0,0,0,.18);animation:cdSpin 2.4s linear infinite;animation-play-state:paused}',
    '.disc .lab{position:absolute;left:31%;top:31%;width:38%;height:38%;border-radius:50%;background:#ffd3ea center/cover;box-shadow:0 0 0 2px #fff,0 0 0 3px #c9c9d9;-webkit-mask:radial-gradient(circle,transparent 0 17%,#000 18%);mask:radial-gradient(circle,transparent 0 17%,#000 18%)}',
    '.disc:after{content:"";position:absolute;left:12%;top:8%;width:40%;height:22%;border-radius:50%;background:linear-gradient(rgba(255,255,255,.7),rgba(255,255,255,0));transform:rotate(-30deg)}',
    '.hs-cd.playing .art i.disc,#radioPod:not(.paused) i.disc{animation-play-state:running!important}@keyframes cdSpin{to{transform:rotate(360deg)}}',
    '@media (prefers-reduced-motion:reduce){.disc{animation:none}}',
    'html.skin98 .hs-radio .art{background-image:url(img/home98c/radio.png?v=pk4)!important}','html.skinaqua .hs-radio .art{background-image:url(img/home98a/radio.png?v=pk4)!important}',
    '.hs-cd .cdb{display:flex;gap:8px;padding:8px;background:#efe3ea;box-shadow:inset 1px 1px 0 #fff}',
    '.hs-cd .art{position:relative;flex:none;width:92px;height:92px;background:#f6c4da;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff;overflow:hidden}',
    '.hs-cd .art i{position:absolute;bottom:4px;width:46px;height:58px;background:center bottom/contain no-repeat;image-rendering:pixelated}.hs-cd .art .c{left:2px;background-image:url(img/console/sprites/cat_sit.png)}.hs-cd .art .b{right:2px;background-image:url(img/console/sprites/bun_sit.png)}',
    '.hs-cd.playing .art .c{background-image:url(img/console/sprites/cat_happy.png);animation:hsBob .6s steps(2) infinite}.hs-cd.playing .art .b{background-image:url(img/console/sprites/bun_happy.png);animation:hsBob .6s steps(2) infinite .3s}',
    '.hs-cd .tx{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}',
    '.hs-cd .r{display:flex;align-items:center;gap:4px;font:11px "Galmuri11",monospace;color:#3a1438;position:relative}.hs-cd .r span{min-width:39px;flex:none;white-space:nowrap}',
    'html body .hs-cd select{flex:1;min-width:0;height:24px;font:12px Galmuri11,monospace!important;font-weight:400!important;color:#3a1438!important;background:#fff!important;border:0!important;border-radius:0!important;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff,inset 2px 2px 0 #c9a3b8!important;padding:0!important;padding-inline:5px 22px!important;-webkit-appearance:none;appearance:none;margin:0!important}',
    '.hs-cd .r:after{content:"▼";position:absolute;inset-inline-end:2px;top:2px;width:18px;height:20px;display:flex;align-items:center;justify-content:center;font-size:8px;color:#3a1438;background:#efe3ea;box-shadow:inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff;pointer-events:none}',
    '.hs-cd .sk{position:relative;height:10px;margin:2px 4px}.hs-cd .sk:before{content:"";position:absolute;left:0;right:0;top:4px;height:2px;background:#5a2a48;box-shadow:0 1px 0 #fff}.hs-cd .sk i{position:absolute;top:-3px;left:0;width:10px;height:16px;margin-left:-5px;background:#efe3ea;box-shadow:inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff,inset -2px -2px 0 #c9a3b8}',
    '.hs-cd .cb{display:flex;gap:3px}.hs-cd .cb b{flex:1;height:22px;display:flex;align-items:center;justify-content:center;font:10px monospace;color:#3a1438;background:#efe3ea;box-shadow:inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff,inset -2px -2px 0 #c9a3b8;cursor:pointer}.hs-cd .cb b:active{box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff}.hs-cd .cb b[data-c="open"]{color:#c2267a}',
    '.hs-cd.playing .cb b[data-c="play"]{box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff;color:#c2267a}',
    '.hs .today{position:absolute;left:50%;top:-10px;transform:translateX(-50%);background:#fff;color:#e0348c;font-size:9px;padding:1px 5px;border-radius:6px;white-space:nowrap;box-shadow:0 1px 0 #e7a9c7}',
    '@media (orientation:landscape) and (max-height:600px){.hs{width:min(100%,760px);display:grid;grid-template-columns:1fr 1.2fr;grid-auto-rows:min-content;column-gap:18px}.hs-logo{grid-column:1/-1}.hs-dock{grid-column:1/-1;margin-top:6px}}',
  ].join('');
  document.head.appendChild(css);

  /* 11/15 사용자 '윈도우 98 느낌 스킨도 고르게': 클래식 스킨 = 회색 입체 창·남색 제목줄·청록 바탕(회사 로고·이름 없음). html.skin98 일 때만 */
  const css98 = document.createElement('style');
  const F = '#c0c0c0', B3 = 'inset -1px -1px 0 #000,inset 1px 1px 0 #fff,inset -2px -2px 0 #808080,inset 2px 2px 0 #dfdfdf', IN = 'inset 1px 1px 0 #808080,inset -1px -1px 0 #fff,inset 2px 2px 0 #000,inset -2px -2px 0 #dfdfdf', P = 'html.skin98 ';
  css98.textContent = [
    P + '.hs-win{background:' + F + '!important;box-shadow:' + B3 + ',2px 2px 0 rgba(0,0,0,.25)!important}',
    P + '.hs-win .tb{background:linear-gradient(90deg,#000080,#1084d0)!important;text-shadow:none!important;font-family:"Galmuri11",monospace!important}',
    P + '.hs-win .tb i b{background:' + F + '!important;box-shadow:' + B3 + '!important;color:#000!important}',
    P + '.hs-cd .cdb{background:' + F + '!important;box-shadow:none!important}',
    P + '.hs-cd .art{background:#fff!important;box-shadow:' + IN + '!important}',
    P + '.hs-cd .r{color:#000!important}',
    P + '.hs-cd select{color:#000!important;box-shadow:' + IN + '!important}',
    P + '.hs-cd .r:after,' + P + '.hs-cd .sk i,' + P + '.hs-cd .cb b{background:' + F + '!important;box-shadow:' + B3 + '!important;color:#000!important}',
    P + '.hs-cd .sk:before{background:#808080!important}',
    P + '.hs-cd .cb b:active,' + P + '.hs-cd.playing .cb b[data-c="play"]{box-shadow:' + IN + '!important}',
    P + '.hs-cd .cb b[data-c="open"],' + P + '.hs-cd.playing .cb b[data-c="play"]{color:#000080!important}',
    P + '.hs-room.hs-win .pic{box-shadow:' + IN + '!important}',
    P + '.hs-ic .lb{color:#fff!important;text-shadow:1px 1px 0 #000!important;font-weight:400!important}',
    P + '.hs-ic:active .lb,' + P + '.hs-ic:focus .lb{background:#000080!important;outline-color:#ff0!important}',
    P + '.hs-dock2{background:rgba(0,0,0,.08)!important;border-top-color:rgba(255,255,255,.35)!important}',
    P + '.hs-dock{background:' + F + '!important;box-shadow:inset 0 1px 0 #dfdfdf,inset 0 2px 0 #fff!important}',
    P + '.hs-start{background:' + F + '!important;box-shadow:' + B3 + '!important;color:#000!important}',
    P + '.hs-start.on{box-shadow:' + IN + '!important}',
    P + '.hs-tray{box-shadow:inset 1px 1px 0 #808080,inset -1px -1px 0 #fff!important;color:#000!important}',
    P + '.hs-menu{background:' + F + '!important;box-shadow:' + B3 + ',3px 3px 0 rgba(0,0,0,.3)!important}',
    P + '.hs-menu .side{background:linear-gradient(0deg,#000080,#1084d0)!important}',
    P + '.hs-menu li{color:#000!important}',
    P + '.hs-menu li:active,' + P + '.hs-menu li:hover{background:#000080!important;color:#fff!important}',
    P + '.hs-menu hr{border-top-color:#808080!important}',
    P + '.hs-wdlg .wl{box-shadow:' + IN + '!important}',
    P + '.hs-wdlg [data-w],' + P + '.hs-wdlg [data-s]{color:#000!important}',
    P + '.hs-logo{background-image:url(img/mk/ps-logo2-98.png)!important}',
    /* 라디오 플레이어도 회색 기계 */
    /* 장난감·게임 목록도 클래식 */
    P + '#toyGallery{background:#3a6ea5!important;background-image:none!important}',
    P + '#toyGallery .tg-title{background:linear-gradient(90deg,#000080,#1084d0)!important;color:#fff!important;border:0!important;box-shadow:' + B3 + '!important;font-family:"Galmuri11",monospace!important}',
    P + '#toyGallery .tg-title:before{color:#ff0!important}',
    P + '#toyGallery button{border-image:none!important;border:0!important;border-radius:0!important;background:' + F + '!important;box-shadow:' + B3 + '!important;color:#000!important;text-shadow:none!important}',
    P + '#toyGallery button.on,' + P + '#toyGallery button:active{box-shadow:' + IN + '!important;background:#dfdfdf!important;color:#000080!important}',
    P + '#toyGallery .tg-gsub{background:#3a6ea5!important}',
    P + '#toyGallery .tg-card{border:0!important;border-image:none!important;border-radius:0!important;background:' + F + '!important;box-shadow:' + B3 + ',2px 2px 0 rgba(0,0,0,.3)!important}',
    P + '#toyGallery .tg-card:before,' + P + '#toyGallery .tg-card:after{background:linear-gradient(90deg,#000080,#1084d0)!important;border-color:#000!important}',
    P + '#toyGallery .tg-card img{border:0!important;box-shadow:' + IN + '!important;background:#fff!important}',
    P + '#toyGallery .tg-card span,' + P + '#toyGallery .tg-card b,' + P + '#toyGallery .tg-card .nm{border-radius:0!important;border-color:#000!important;background:#fff!important;color:#000!important;box-shadow:' + IN + '!important}',
    P + '#toyGallery .tg-h{color:#fff!important;text-shadow:1px 1px 0 #000!important}',
    P + '#toyGallery .tg-h *{color:#fff!important}',
    P + '#toyGallery .tg-gsub button,' + P + '#toyGallery .tg-tabs button{border-image:none!important;border-image-source:none!important;border:0!important;background:' + F + '!important;box-shadow:' + B3 + '!important;color:#000!important;text-shadow:none!important;transform:none!important}',
    P + '#toyGallery .tg-gsub button.on,' + P + '#toyGallery .tg-tabs button.on{border-image:none!important;border-image-source:none!important;border:0!important;box-shadow:' + IN + '!important;background:#dfdfdf!important;color:#000080!important}',
  ].join('');
  document.head.appendChild(css98);
  // 11/16 스킨에 맞춰 홈 화면 앱 아이콘도(아이폰만: 갤럭시는 아이콘을 바꾸면 업데이트 때 홈 아이콘이 사라질 수 있어 분홍 그대로). 같은 아이콘이면 네이티브가 아무것도 안 해요
  const setAppIcon = sk => { try { const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform() || C.getPlatform() !== 'ios') return; const P = C.Plugins && C.Plugins.AppIcon; if (!P || !P.set) return; P.set({ name: sk === 'aqua' ? 'AppIcon-Aqua' : sk === '98' ? 'AppIcon-Classic' : '' }).catch(() => {}); } catch (e) {} };
  const SKIN_KEY = 'slime-skin', SKINS = { pink: 'img/home98/', '98': 'img/home98c/', aqua: 'img/home98a/', aero: 'img/homeaero/' };
  const skinRoom = () => ({ '98': 'classic', aqua: 'aqua', aero: 'aero' })[getSkin()] || 'pink'; /* 11/19 스킨 → 마이룸 */
  const getSkin = () => { try { const v = localStorage.getItem(SKIN_KEY); return SKINS[v] ? v : 'pink'; } catch (e) { return 'pink'; } };
  const AQUA_SKY = 'radial-gradient(circle at 82% 18%,rgba(255,255,255,.6) 0 5%,rgba(255,255,255,.18) 5.6%,transparent 6.4%),radial-gradient(circle at 12% 64%,rgba(255,255,255,.55) 0 3.5%,rgba(255,255,255,.15) 4%,transparent 4.8%),radial-gradient(circle at 66% 82%,rgba(255,255,255,.5) 0 2.5%,transparent 3.2%),radial-gradient(circle at 30% 30%,rgba(255,255,255,.45) 0 1.6%,transparent 2.2%),radial-gradient(130% 90% at 50% 0%,#effaff 0%,#a6defc 42%,#45afe9 100%)';
  { const T = window.SLIME_SKIN_CLASS || { '98': 'skin98', aqua: 'skinaqua' }; Object.keys(T).forEach(k => document.documentElement.classList.toggle(T[k], getSkin() === k)); } // 스킨 클래스 표는 index.html 맨 위 하나(SLIME_SKIN_CLASS)
  /* 11/15 사용자 '프루티거 스킨': 아쿠아 = 하늘 유리창·비눗방울·반짝이는 파란 아이콘(회사 제품·이름 없음) */
  // 11/15 홈 마이룸 그림도 스킨에 맞는 다 꾸며진 방으로
  { const r = document.createElement('style'); r.textContent = 'html.skin98 .hs-room:not(.hs-win),html.skin98 .hs-room.hs-win .pic{background-image:url(myroom-topdown/art/preview-classic.jpg)!important;background-color:#dfe3ea!important}'
    + 'html.skinaqua .hs-room:not(.hs-win),html.skinaqua .hs-room.hs-win .pic{background-image:url(myroom-topdown/art/preview-aqua.jpg)!important;background-color:#d6f0ff!important}'; document.head.appendChild(r); }
  const cssA = document.createElement('style'), A = 'html.skinaqua ';
  const GL = 'inset 0 1px 0 rgba(255,255,255,.95),inset 0 0 0 1px rgba(255,255,255,.55),0 0 0 1px rgba(30,110,180,.45),0 6px 16px rgba(0,60,120,.22)';
  const BTN = 'background:linear-gradient(180deg,#ffffff 0%,#dff3ff 45%,#b5e1fb 50%,#d9f2ff 100%)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 1px #4a9fd8,0 2px 4px rgba(0,60,120,.25)!important;border-radius:999px!important;color:#0b4f8a!important;border:0!important;border-image:none!important;text-shadow:0 1px 0 #fff!important';
  const BTN_ON = 'background:linear-gradient(180deg,#7fd0ff 0%,#3aa8ea 50%,#1f8fd8 51%,#5cc6f7 100%)!important;color:#fff!important;text-shadow:0 1px 1px rgba(0,40,90,.6)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 0 0 1px #1d74b8!important';
  const TB = 'background:linear-gradient(180deg,#bfe9ff 0%,#6fc6f5 48%,#3aa8ea 52%,#7ad2fa 100%)!important;color:#fff!important;text-shadow:0 1px 1px rgba(0,50,100,.55)!important';
  cssA.textContent = [
    A + '.hs-logo{background-image:url(img/mk/ps-logo2-aqua.png)!important}',
    A + '.hs-win{background:rgba(255,255,255,.6)!important;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border-radius:12px!important;box-shadow:' + GL + '!important;overflow:hidden!important}',
    A + '.hs-win .tb{' + TB + ';border-radius:9px 9px 0 0!important}',
    A + '.hs-win .tb i b{border-radius:50%!important;width:15px!important;height:15px!important;background:radial-gradient(circle at 50% 30%,#fff 0,#cdeeff 55%,#6cbcf0 100%)!important;box-shadow:0 0 0 1px #2f86c8!important;color:#0b4f8a!important;font-size:8px!important;line-height:15px!important}',
    A + '.hs-cd .cdb{background:transparent!important;box-shadow:none!important}',
    A + '.hs-cd .art{background:rgba(255,255,255,.8)!important;border-radius:10px!important;box-shadow:inset 0 0 0 1px rgba(30,110,180,.35)!important}',
    A + '.hs-cd .r{color:#0b4f8a!important}',
    A + '.hs-cd select{border-radius:999px!important;box-shadow:inset 0 1px 2px rgba(0,60,120,.25),0 0 0 1px #6ab6e6!important;color:#0b4f8a!important;padding-left:10px!important}',
    A + '.hs-cd .r:after,' + A + '.hs-cd .sk i{' + BTN + '}',
    A + '.hs-cd .sk:before{background:#6ab6e6!important;height:4px!important;border-radius:2px;box-shadow:none!important}',
    A + '.hs-cd .cb b{' + BTN + '}',
    A + '.hs-cd .cb b:active,' + A + '.hs-cd.playing .cb b[data-c="play"]{' + BTN_ON + '}',
    A + '.hs-room.hs-win .pic{border-radius:0 0 8px 8px;box-shadow:none!important}',
    A + '.hs-ic .lb{color:#fff!important;text-shadow:0 1px 2px rgba(0,50,110,.85),0 0 6px rgba(0,90,170,.5)!important}',
    A + '.hs-ic:active .lb,' + A + '.hs-ic:focus .lb{background:#3aa8ea!important;border-radius:6px!important;outline:none!important}',
    A + '.hs-ic{filter:drop-shadow(0 4px 6px rgba(0,60,120,.25))!important}',
    A + '.hs-dock2{background:rgba(255,255,255,.28)!important;border-top:0!important;border-radius:18px;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 0 0 1px rgba(255,255,255,.4)}',
    A + '.hs-dock{background:linear-gradient(180deg,rgba(255,255,255,.82),rgba(205,236,255,.8) 40%,rgba(160,214,248,.82))!important;padding-top:7px!important;padding-bottom:calc(7px + env(safe-area-inset-bottom))!important;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:inset 0 1px 0 #fff,0 -1px 0 rgba(30,110,180,.4)!important}',
    A + '.hs-start{' + BTN_ON + ';border-radius:999px!important;padding:0 14px!important}',
    A + '.hs-start.on{filter:brightness(.92)}',
    A + '.hs-tray{border-radius:999px;box-shadow:inset 0 1px 2px rgba(0,60,120,.3),0 0 0 1px rgba(255,255,255,.7)!important;color:#0b4f8a!important;background:rgba(255,255,255,.45)}',
    A + '.hs-menu{background:rgba(255,255,255,.82)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-radius:14px;box-shadow:' + GL + '!important;overflow:hidden}',
    A + '.hs-menu .side{' + TB + '}',
    A + '.hs-menu li{color:#0b3a66!important;border-radius:8px}',
    A + '.hs-menu li:active,' + A + '.hs-menu li:hover{background:linear-gradient(180deg,#8fd6ff,#3aa8ea)!important;color:#fff!important}',
    A + '.hs-menu hr{border-top-color:rgba(30,110,180,.3)!important}',
    A + '.hs-wdlg .wl{background:rgba(255,255,255,.85)!important;box-shadow:none!important;border-radius:0 0 10px 10px}',
    A + '.hs-wdlg [data-w],' + A + '.hs-wdlg [data-s]{color:#0b3a66!important}',
    /* 장난감·게임 목록 */
    A + '#toyGallery{background:' + AQUA_SKY + '!important;background-attachment:fixed!important}',
    A + '#toyGallery .tg-title{' + TB + ';border:0!important;border-radius:999px!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 0 0 1px #1d74b8!important;font-family:"Galmuri11",monospace!important}',
    A + '#toyGallery .tg-title:before{color:#fff!important}',
    A + '#toyGallery button:not(.tg-card),' + A + '#toyGallery .tg-gsub button,' + A + '#toyGallery .tg-tabs button{' + BTN + ';transform:none!important}',
    A + '#toyGallery button.on:not(.tg-card),' + A + '#toyGallery .tg-gsub button.on,' + A + '#toyGallery .tg-tabs button.on,' + A + '#toyGallery button:not(.tg-card):active{' + BTN_ON + ';border-image:none!important;border:0!important;border-radius:999px!important}', // 11/16 눌린 칸이 흰 네모 테두리로 보이던 것(키캡 테두리 폭이 남음) → 아쿠아 눌린 알약 버튼
    A + '#toyGallery .tg-gsub{background:transparent!important}',
    A + '#toyGallery .tg-card{border:0!important;border-image:none!important;border-radius:16px!important;background:rgba(255,255,255,.6)!important;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:' + GL + '!important}',
    A + '#toyGallery .tg-card:before,' + A + '#toyGallery .tg-card:after{background:linear-gradient(180deg,#bfe9ff,#6fc6f5 48%,#3aa8ea 52%,#7ad2fa)!important;border-color:transparent!important}',
    A + '#toyGallery .tg-card img{border:0!important;border-radius:10px!important;box-shadow:0 0 0 1px rgba(30,110,180,.25)!important}',
    A + '#toyGallery .tg-card span,' + A + '#toyGallery .tg-card b,' + A + '#toyGallery .tg-card .nm{border-radius:999px!important;border-color:#6ab6e6!important;background:#fff!important;color:#0b4f8a!important;box-shadow:none!important}',
    A + '#toyGallery .tg-h,' + A + '#toyGallery .tg-h *{color:#fff!important;text-shadow:0 1px 2px rgba(0,50,110,.8)!important}',
  ].join('');
  document.head.appendChild(cssA);

  /* 11/17 사용자 '아이패드에서 화면이 꽉 차지 않네': 폭 700px 이상(아이패드)에서는 폰 폭(430px) 열을 넓히고 위젯·아이콘을 키워요. 폰은 그대로예요. */
  const cssT = document.createElement('style');
  cssT.textContent = [
    '.hs-radio{zoom:.88}.hs-mid{grid-template-columns:.8fr 1.2fr!important}',
    'body.has-banner .hs-dock{bottom:calc(var(--ad-h,50px) + env(safe-area-inset-bottom) + 18px)!important;padding-bottom:4px!important}body.has-banner .hs{padding-bottom:calc(76px + var(--ad-h,50px) + env(safe-area-inset-bottom))!important}body.has-banner[data-screen="home"] .shell{padding-bottom:0!important}body.has-banner .hs-menu{bottom:calc(46px + var(--ad-h,50px) + env(safe-area-inset-bottom) + 18px)}', /* 12/14 배너가 있으면 메뉴 아래(광고 개인정보 설정)가 배너에 가려져서 독처럼 올려요 */
    /* 12/08 사용자 '모든 폰에서 잘 정렬되게', '메뉴 판이랑도 떨어져 있는데 전체적으로 살짝 내릴까': 폰(폭 700 미만)은 화면 높이에 맞춰 단계별로 줄이고(fit1~3), 남는 자리는 칸 사이에 고르게(아래 fitHome). 출석 줄은 메뉴 줄에 가깝게 */
    '@media (max-width:699px){.hs-menu{max-height:calc(100dvh - 64px - env(safe-area-inset-bottom) - env(safe-area-inset-top) - 12px)}body.has-banner .hs-menu{max-height:calc(100dvh - 82px - var(--ad-h,50px) - env(safe-area-inset-bottom) - env(safe-area-inset-top) - 12px)}.hs-menu ul{min-height:0;overflow-y:auto;overscroll-behavior:contain}}@media (max-width:699px) and (max-height:760px){.hs-menu li{padding:3px 8px!important;gap:8px!important}.hs-menu li img{width:24px!important;height:24px!important}.hs-menu hr{margin:2px 0!important}}@media (max-width:699px){.hs-dock2{padding:12px 0 20px!important}.hs-quad{gap:28px 0!important}',
    '.hs.fit1{--ic:54px}.hs.fit1 .hs-radio{zoom:.8}.hs.fit1 .hs-logo{height:40px}.hs.fit1 .hs-quad{gap:25px 0!important}.hs.fit1 .hs-dock2{padding:8px 0 19px!important}',
    '.hs.fit2{--ic:48px;gap:12px!important}.hs.fit2 .hs-radio{zoom:.7}.hs.fit2 .hs-logo{height:32px}.hs.fit2 .hs-quad{gap:24px 0!important}.hs.fit2 .hs-dock2{padding:6px 0 18px!important}',
    '.hs.fit3{--ic:44px;gap:8px!important}.hs.fit3 .hs-logo{display:none}.hs.fit3 .hs-radio{zoom:.64}}', /* 12/08 홈 맨 아래 배너: 메뉴 줄을 배너 위로(8px 띄워 잘못 누르지 않게) */
    '.hs-quad{grid-template-rows:none!important;grid-auto-rows:auto}.hs-room.hs-win{align-self:center!important}', /* 12/08 사용자 '마이 아일랜드 줄여줘': 세 줄 높이로 늘이지 않고 정사각 창, 가운데 */ /* 12/06 사용자 '폰이든 아이패드든 둘 다 줄여야': CD 플레이어·마이룸 작게 */
    '@media (min-width:700px){',
    '.native-pixel-home .native-home-scene{width:100%!important}',
    '.native-pixel-home .native-home-scene{--ic:clamp(92px,11.5vw,124px)!important}',
    '.hs{width:min(100%,880px)!important;gap:10px!important;padding-bottom:calc(56px + env(safe-area-inset-bottom))!important}',
    'body.has-banner .hs{padding-bottom:calc((66px + var(--ad-h,50px) + env(safe-area-inset-bottom)) * 1.3)!important}', /* 12/14 사용자 '밑에 가려지면 안 돼': 태블릿은 작업표시줄이 1.3배라 배너가 있을 때 아이콘 이름(출석 체크·랭킹…)이 가려졌어요 → 비워 두는 자리도 1.3배 */
    '.hs-logo{height:clamp(52px,6dvh,80px)!important}',
    '.hs-radio{zoom:.95}',
    /* 12/06 사용자 \'미니룸 줄여서, CD 플레이어도 너무 크다\': 마이룸 칸을 좁히고 아래 아이콘 이름이 추천 줄에 안 가리게 */
    
    '.hs-mid{gap:22px!important}',
    '.hs-room .tb,.hs-win .tb{zoom:1.35}',
    '.hs-ic .lb{font-size:16px!important;bottom:-26px!important}',
    '.hs-grid,.hs-quad{gap:22px 0!important}.hs-grid{padding-bottom:4px!important}',
    '.hs-dock2{zoom:1.1;padding:10px 0 14px!important}',
    '.hs-dock{zoom:1.3}',
    '.hs-menu{zoom:1.3;max-height:calc((100dvh - 12px - env(safe-area-inset-top)) / 1.3 - 46px - env(safe-area-inset-bottom))}body.has-banner .hs-menu{max-height:calc((100dvh - 12px - env(safe-area-inset-top)) / 1.3 - 64px - var(--ad-h,50px) - env(safe-area-inset-bottom))}.hs-menu ul{min-height:0;overflow-y:auto;overscroll-behavior:contain}',
    '}',
    '@media (min-width:700px) and (orientation:landscape){',
    '.hs{width:min(100%,1180px)!important;display:grid!important;grid-template-columns:1fr 1fr;grid-template-rows:auto auto 1fr auto;column-gap:32px!important;row-gap:14px!important;align-content:start}',
    '.hs-logo{grid-column:1/-1;height:clamp(52px,8dvh,80px)!important}',
    '.hs-radio{grid-column:1;grid-row:2;align-self:start;zoom:1}',
    '.hs-mid{grid-column:2;grid-row:2/4;gap:20px!important}',
    '.hs-grid{grid-column:1;grid-row:3;gap:24px 0!important;padding-bottom:6px!important;align-self:start;justify-items:start!important;padding-left:24px}',
    '.hs-dock2{grid-column:2;grid-row:4;align-self:end}',
    '.native-pixel-home .native-home-scene{--ic:clamp(70px,9vw,100px)!important}',
    '}',
    /* 12/10 아이패드 확인: 세로는 아이콘 이름(아래 26px)이 다음 줄 아이콘에 닿고 아래가 240px 비어서 줄 간격 넓히고 가운데로 · 가로는 왼쪽 아래가 비고 섬 창이 가운데 떠 있어서 왼쪽 = CD+섬, 오른쪽 = 아이콘+아래 줄(폭 700 미만 폰은 그대로) */
    '@media (min-width:700px) and (max-height:900px){.hs-menu li{padding:2px 8px!important;gap:8px!important}.hs-menu li img{width:22px!important;height:22px!important}.hs-menu hr{margin:2px 0!important}}', /* 12/14 가로 아이패드: 메뉴 끝 항목까지 스크롤 없이 */
    '@media (min-width:700px) and (orientation:landscape){body.has-banner .hs{row-gap:6px!important}body.has-banner .hs-logo{height:clamp(36px,5dvh,56px)!important}body.has-banner .hs-dock2{zoom:.85!important;padding-top:2px!important;padding-bottom:4px!important}}', /* 12/14 가로 아이패드+배너: 아래 줄 이름이 작업표시줄에 가려져서 조금 줄임 */
    '@media (min-width:700px) and (orientation:portrait){.hs-quad{gap:48px 0!important}.hs-mid{margin-top:auto!important;margin-bottom:auto!important}}',
    '@media (min-width:700px) and (min-height:650px) and (orientation:landscape){.hs-mid{display:contents!important}.hs .hs-room.hs-win{grid-column:1;grid-row:3;justify-self:center;align-self:center!important;width:min(250px,30dvh)!important;max-width:100%}.hs-quad{grid-column:2;grid-row:2/4;align-self:center;gap:34px 0!important}.hs-grid{grid-row:4!important}}'
  ].join('');
  document.head.appendChild(cssT);

  let approvedAero;
  const LAST_KEY = 'slimelab.last.v1';
    /* 12/23 사용자 '홈화면에 대회?!!': CD 플레이어 바로 아래 이번 주 대회 카드. 내용은 contest.js(homeCard)가 채워요 */
    { const st = document.createElement('style'); st.textContent = '.hs-ct.hs-win{position:relative;cursor:pointer;box-sizing:border-box;min-width:0}.hs-ct[hidden]{display:none!important}.hs-ct .tb .dd{font-style:normal;margin-inline-start:auto;padding:0 5px;height:15px;line-height:16px;background:#fff;color:#e0287c;font-weight:700;letter-spacing:0;text-shadow:none;direction:ltr}'
      + '.hs-ct .bd{display:flex;align-items:center;gap:9px;padding:5px 6px;background:#fff6fb}.hs-ct .th{flex:none;width:44px;height:44px;background:#fff center/cover no-repeat;box-shadow:inset 1px 1px 0 rgba(60,20,50,.55),inset -1px -1px 0 #fff;display:grid;place-items:center}'
      + '.hs-ct .rt{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.hs-ct .nm{font-size:14px;font-weight:700;line-height:1.2;color:#5a1f45;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;word-break:keep-all;overflow-wrap:anywhere}'
      + '.hs-ct .pz{display:flex;align-items:center;gap:5px;font-size:12px;font-weight:700;line-height:1;color:#c2267a;white-space:nowrap}.hs-ct .go{flex:none;width:52px;height:40px;display:flex;align-items:center;justify-content:center;background:#ff6fa8;box-shadow:inset -2px -2px 0 #b8437a,inset 2px 2px 0 #ffc0d8}.hs-ct .go:before{content:"";border-left:12px solid #fff;border-top:8px solid transparent;border-bottom:8px solid transparent;margin-left:3px}.hs-ct .go:active{box-shadow:inset 2px 2px 0 #b8437a,inset -2px -2px 0 #ffc0d8}'
      + '.hs-ct.slim .bd{padding:3px 5px;gap:7px}.hs-ct.slim .th{width:32px;height:32px}.hs-ct.slim .rt{flex-direction:row;align-items:center;gap:8px}.hs-ct.slim .nm{flex:1;min-width:0;font-size:12px}.hs-ct.slim .go{width:44px;height:30px}.hs-ct.slim .tb{height:18px!important;margin-bottom:2px!important}'
      + '@media (min-width:700px){.hs-ct .tb .dd{line-height:15px}.hs-ct .th{width:64px;height:64px}.hs-ct .bd{padding:8px 10px;gap:14px}.hs-ct .nm{font-size:19px}.hs-ct .pz{font-size:15px}.hs-ct .go{width:76px;height:54px}.hs-ct .go:before{border-left-width:16px;border-top-width:10px;border-bottom-width:10px}}'
      + '@media (min-width:700px) and (min-height:650px) and (orientation:landscape){.hs .hs-ct.hs-win{grid-column:2;grid-row:2;align-self:start}.hs.has-ct .hs-quad{grid-row:2/4!important;margin-top:112px;padding-bottom:26px;gap:clamp(30px,5.5dvh,48px) 0!important;align-self:center}.hs.has-ct{--ic:clamp(56px,9dvh,84px)}.hs .hs-ct .bd{padding:5px 8px}.hs .hs-ct .th{width:54px;height:54px}}@media (orientation:landscape) and (max-height:649px){.hs-ct.hs-win{display:none!important}}'
      + 'html.skin98 .hs-ct .bd{background:#fff}html.skin98 .hs-ct .nm{color:#101018}html.skin98 .hs-ct .pz,html.skin98 .hs-ct .tb .dd{color:#000080}html.skin98 .hs-ct .go{background:#c0c0c0;box-shadow:inset -2px -2px 0 #6d6d6d,inset 2px 2px 0 #fff}html.skin98 .hs-ct .go:before{border-left-color:#000080}'
      + 'html.skinaqua .hs-ct .bd{background:rgba(255,255,255,.72);border-radius:0 0 9px 9px}html.skinaqua .hs-ct .nm{color:#134a7c}html.skinaqua .hs-ct .pz,html.skinaqua .hs-ct .tb .dd{color:#0b66ad}html.skinaqua .hs-ct .tb .dd{border-radius:8px}html.skinaqua .hs-ct .th{border-radius:9px}html.skinaqua .hs-ct .go{border-radius:12px;background:linear-gradient(#8ed4ff,#3f9fee 55%,#2f8bdc);box-shadow:inset 0 1px 1px rgba(255,255,255,.85),0 1px 2px rgba(20,80,140,.35)}'; document.head.append(st); }
  { const st = document.createElement('style'); st.textContent = '.hs-last{display:none}'
      + '.hs-mid.has-last{grid-template-rows:auto minmax(0,1fr);row-gap:8px!important}.hs-mid.has-last .hs-quad{grid-column:2;grid-row:1/3}.hs-mid.has-last .hs-room.hs-win{grid-column:1;grid-row:1;align-self:start!important}'
      + '.hs-mid.has-last .hs-last{display:block;grid-column:1;grid-row:2;align-self:start;box-sizing:border-box;width:100%;min-width:0;height:100%;min-height:58px;max-height:76px;cursor:pointer;position:relative;container-type:size}'
      + '.hs-last .th{position:absolute;inset-inline-start:7px;top:7px;width:calc(100cqh - 6px);height:calc(100cqh - 6px);background:#fff center/cover no-repeat;box-shadow:inset 1px 1px 0 rgba(60,20,50,.55),inset -1px -1px 0 #fff}'
      + '.hs-last .rt{position:absolute;top:8px;bottom:7px;inset-inline-end:7px;inset-inline-start:calc(100cqh + 7px);display:flex;flex-direction:column;justify-content:space-between;gap:3px;min-width:0}'
      + '.hs-last .nm{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font-size:11px;font-weight:700;line-height:1.2;color:#5a1f45;word-break:keep-all;overflow-wrap:anywhere}'
      + '.hs-last .go{flex:0 0 20px;display:flex;align-items:center;justify-content:center;background:#ff6fa8;box-shadow:inset -2px -2px 0 #b8437a,inset 2px 2px 0 #ffc0d8}.hs-last .go:before{content:"";border-left:8px solid #fff;border-top:5px solid transparent;border-bottom:5px solid transparent;margin-left:2px}.hs-last:active .go{box-shadow:inset 2px 2px 0 #b8437a,inset -2px -2px 0 #ffc0d8}'
      + '@container (max-height:54px){.hs-last .nm{font-size:10px;line-height:1.15}.hs-last .go{flex-basis:17px}.hs-last .rt{top:7px;gap:2px}}' /* 작은 폰: 이름 두 줄이 다 보이게 */
      + '@media (min-width:700px){.hs-mid.has-last .hs-last{height:86px;min-height:86px;max-height:none}.hs-last .rt{flex-direction:row;align-items:center;gap:10px;inset-inline-end:10px;inset-inline-start:calc(100cqh + 12px)}.hs-last .nm{flex:1;min-width:0;font-size:15px}.hs-last .go{flex:0 0 46px;height:46px}.hs-last .go:before{border-left-width:13px;border-top-width:8px;border-bottom-width:8px;margin-left:3px}html.skinaqua .hs-last .go{border-radius:50%}}'
      + '@media (min-width:700px) and (min-height:650px) and (orientation:landscape){.hs .hs-mid.has-last .hs-room.hs-win{grid-row:3;align-self:center!important}.hs-mid.has-last .hs-quad{grid-row:2/4}.hs-mid.has-last .hs-last{grid-row:4;justify-self:center;align-self:start;width:min(250px,30dvh)}}' /* 눕힌 아이패드: 섬 창 바로 아래 빈 칸 */
      + 'html.skin98 .hs-last .nm{color:#101018}html.skin98 .hs-last .go{background:#c0c0c0;box-shadow:inset -2px -2px 0 #6d6d6d,inset 2px 2px 0 #fff}html.skin98 .hs-last .go:before{border-left-color:#000080}'
      + 'html.skinaqua .hs-last .nm{color:#134a7c}html.skinaqua .hs-last .go{background:linear-gradient(#8ed4ff,#3f9fee 55%,#2f8bdc);border-radius:10px;box-shadow:inset 0 1px 1px rgba(255,255,255,.85),0 1px 2px rgba(20,80,140,.35)}html.skinaqua .hs-last .th{border-radius:9px;box-shadow:0 0 0 1px rgba(255,255,255,.9),0 1px 3px rgba(20,80,140,.3)}'; document.head.append(st); }
  const ICON = (k, label, extra = '') => '<div role="button" tabindex="0" class="hs-ic" data-hs="' + k + '" style="background-image:url(img/home98/' + k + '.png?v=pk4)" aria-label="' + label + '">' + extra + '<span class="lb">' + label + '</span></div>';
  function build() {
    const scene = document.querySelector('.native-pixel-home .native-home-scene'); if (!scene || scene.querySelector('.hs')) return !!scene;
    const hasPm = !!scene.querySelector('.mini-pm') && !isAnd;
    const hs = document.createElement('div'); hs.className = 'hs';
    hs.innerHTML = '<div class="hs-logo" aria-label="SLIME LAB"></div>'
      + '<div class="hs-radio hs-win hs-cd" aria-label="' + T('라디오') + '"><span class="tb"><img src="img/home98/radio.png?v=pk4" alt="">' + T('CD 플레이어') + '<i><b></b><b></b><b></b></i></span><div class="cdb"><div class="art"><i class="disc"><b class="lab"></b></i></div><div class="tx"><label class="r"><span>' + T('종류') + ':</span><select class="ksel" aria-label="' + T('종류') + '"><option value="노래">' + T('노래') + '</option><option value="ASMR 소리">' + T('ASMR 소리') + '</option></select></label><label class="r"><span>' + T('곡') + ':</span><select class="rsel" aria-label="' + T('곡') + '"></select></label><div class="sk"><i></i></div><div class="cb"><b data-c="prev" aria-label="이전">◀◀</b><b data-c="next" aria-label="다음">▶▶</b><b data-c="play" aria-label="재생">▶</b><b data-c="stop" aria-label="정지">■</b><b data-c="open" aria-label="크게 보기">●</b></div></div></div></div>'
      + '<div class="hs-ct hs-win" role="button" tabindex="0" hidden></div>'
      + '<div class="hs-mid"><div role="img" class="hs-room hs-win" aria-label="' + T('마이룸') + '"><span class="tb">♥ ' + T('마이룸') + '<i><b></b><b></b><b></b></i></span><span class="pic"><i class="fr c"></i><i class="fr b"></i></span></div>'
      + '<div class="hs-quad">' + ICON('make', T('만들기')) + ICON('toys', T('ASMR 장난감')) + ICON('games', T('게임')) + ICON('shelf', T('내 보관함')) + ICON('mission', T('미션')) + ICON('slimelab-research', T('슬라임 연구소')) + '</div></div>' /* 12/08 사용자 '미션이랑 슬라임 연구소 정리': 택배·미스터리가 빠져 둘만 남은 줄을 오른쪽 묶음(2×3)으로 */ /* 11/26 사용자: 카메라는 장난감 안(분홍 디카)에 두고, 그 자리에 내 보관함 */
      + '<div class="hs-grid">' /* 11/24 사용자: 홈에 슬라임 연구소 · 12/08 사용자 '슬라임 택배랑 미스터리는 게임 안에': 홈 아이콘은 빼고 게임 목록에서만 */ + (hasPm ? ICON('premium', T('광고 없애기')) : '') /* 12/09 이름만 광고 없애기 */ + '</div>' /* 11/16 오늘의 미션 */ /* 11/16 사용자: 홈에 폰은 빼요(장난감 칸에는 그대로) */
      + '<div class="hs-dock2">' + ICON('checkin', T('출석 체크')) + ICON('rank', isAnd ? 'BEST' : T('랭킹'), '<i class="hs-dday" hidden></i>') + ICON('jelly', T('젤리'), '<i class="dot" hidden></i>') + ICON('settings', T(window.SlimeSound?.on() === false ? '소리 끔' : '소리')) + ICON('review', T('별점 남기기')) + '</div>'
      + '<div class="hs-dock"><div role="button" tabindex="0" class="hs-start" data-hs="start"><img src="img/emo/heart.png" alt="">' + T('메뉴') + '</div><div class="hs-tray"><span class="clk"></span></div></div>'
      + '<div class="hs-menu" hidden><div class="side">SLIME LAB</div><ul>' + [['make','만들기'],['toys','ASMR 장난감'],['games','게임'],['shelf','내 보관함'],['myroom','마이룸'],null,['rank','랭킹'],['settings','소리 켜기·끄기'],['review','별점 남기기'],['skin','스킨 바꾸기'],['roomtheme','마이룸 테마 바꾸기'],['roomslots','보관한 마이룸'],['wall','바탕화면 바꾸기'],['privacy','개인정보처리방침']].map(x => x ? '<li data-hs="' + x[0] + '">' + '<img src="img/home98/' + x[0] + '.png?v=pk4" alt="">' + T(x[1]) + '</li>' : '<hr>').join('') + '</ul></div>';
    scene.insertBefore(hs, scene.firstChild);
    // Float inside existing empty space: measuring the card must never push the dock down.
    const grid = hs.querySelector('.hs-grid'), dock = hs.querySelector('.hs-dock2');
    if (!grid.children.length) grid.style.display = 'none'; else if (grid.children.length < 4) grid.style.gridTemplateColumns = 'repeat(' + grid.children.length + ',1fr)'; // 12/08 남은 아이콘(프리미엄)만 가운데로, 없으면 줄을 접어요
    const icons = grid.children.length ? grid : hs.querySelector('.hs-mid');
    let dailyWidget, widgetDay; const HOME_DAILY_OFF = true;
    function ensureDaily() {
      if (HOME_DAILY_OFF) return false; /* 12/09 사용자 '추천게임 없애줘 ,,홈에서': 홈의 '오늘의 추천 게임' 칸은 안 만들어요(게임 목록 안의 추천 칸은 그대로). 다시 켜려면 false로 */
      const day = window.SlimeDiscovery?.dailySig ? SlimeDiscovery.dailySig() : new Date().toDateString(); /* 12/08 섬 일이 생기면 추천 칸 새로 */
      if (!window.SlimeDiscovery || !hs.offsetWidth) return false;
      if (widgetDay !== day || !dailyWidget) {
        dailyWidget?.remove();
        dailyWidget = SlimeDiscovery.dailyCard();
        if (!dailyWidget) return false;
        widgetDay = day;
        hs.append(dailyWidget);
      }
      return true;
    }
    function fitDaily(center) {
      if (!ensureDaily()) return;
      dailyWidget.style.display = 'none';
      const row = icons.getBoundingClientRect(), end = dock.getBoundingClientRect();
      if (!row.width || !end.width || end.top <= row.bottom) return;
      const lbB = [...icons.querySelectorAll('.lb')].reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), row.bottom); /* 12/06 아이콘 이름이 추천 줄에 가려지지 않게 */
      let top = lbB + 12, left = row.left, width = row.width, bottom = end.top - 12; /* 12/08 사용자 '출석 체크 칸이랑 위에 것들이 너무 붙어 있다': 위아래로 12px씩 띄우고, 자리가 모자라면 추천 칸은 쉬어요 */
      const last = icons.lastElementChild.getBoundingClientRect();
      if (icons.children.length === 5 && last.width && last.top > row.top + 12) {
        top = last.top; bottom = last.bottom;
        if(document.documentElement.dir === 'rtl') width = last.left - left - 8;
        else {left = last.right + 8; width = row.right - left;}
      }
      if (width < 175 || bottom - top < 48) return;
      dailyWidget.style.display = 'flex';
      dailyWidget.style.width = width + 'px';
      const parent = dailyWidget.offsetParent.getBoundingClientRect();
      dailyWidget.style.left = (left - parent.left) + 'px';
      if (center === true) top += Math.max(0, (bottom - top - dailyWidget.offsetHeight) / 2); /* 빈자리 한가운데 */
      dailyWidget.style.top = (top - parent.top) + 'px';
      if (dailyWidget.getBoundingClientRect().bottom > Math.min(bottom,innerHeight) + .5) dailyWidget.style.display='none';
    }
    /* 12/08 사용자 '모든 폰에서 잘 정렬되게': 폰에서는 ① 화면 높이에 안 들어가면 단계별로 줄이고(fit1: 조금 → fit3: 로고 숨김) ② 남는 자리는 로고·CD·아이콘·출석 줄 사이에 고르게 나눠요.
       배너까지 넣을 자리가 끝내 없으면 이 폰에서는 홈 배너를 쉬어요(window.__noHomeBanner → monetization.js homeClear) */
    const ctEl = hs.querySelector('.hs-ct'), radioEl = hs.querySelector('.hs-radio'), midEl = hs.querySelector('.hs-mid'), barEl = hs.querySelector('.hs-dock');
    const lbBot = (box) => [...box.querySelectorAll('.lb')].reduce((m, e) => Math.max(m, e.getBoundingClientRect().bottom), box.getBoundingClientRect().bottom);
    let fitting = false;
    function fitHome() {
      if (fitting || !hs.offsetWidth) return; fitting = true;
      try {
        const phone = innerWidth < 700 && innerHeight > innerWidth && !document.documentElement.classList.contains('skinaero') && radioEl && midEl && barEl;
        radioEl && (radioEl.style.marginTop = ''); midEl && (midEl.style.marginTop = ''); const ctOn = !!ctEl.innerHTML; ctEl.style.marginTop = ''; ctEl.hidden = !ctOn; ctEl.classList.remove('slim'); hs.classList.toggle('has-ct', ctOn);
        if (!phone) { hs.classList.remove('fit1', 'fit2', 'fit3'); fitDaily(); return; }
        let wh = 0; if (ensureDaily()) { dailyWidget.style.display = 'flex'; dailyWidget.style.width = midEl.getBoundingClientRect().width + 'px'; wh = dailyWidget.offsetHeight; dailyWidget.style.display = 'none'; }
        const at = (lv) => { hs.classList.toggle('fit1', lv >= 1); hs.classList.toggle('fit2', lv >= 2); hs.classList.toggle('fit3', lv >= 3);
          const g = dock.getBoundingClientRect().top - lbBot(midEl); return { lv, g, tail: barEl.getBoundingClientRect().top - lbBot(dock) >= 6 }; };
        const fitsW = (r) => wh > 0 && r.g >= wh + 24;
        /* 그대로(0단계)가 넉넉하면 그대로. 빡빡하거나(여유 16px 미만), 한 단계만 줄이면 '오늘의 추천' 칸이 들어가는 폰이면 1단계. 그래도 안 되면 2·3단계 */
        let pick, ok; const choose = () => {
        const a = at(0), aOk = a.tail && a.g >= 34; pick = a; ok = aOk;
        if (!aOk || !fitsW(a)) { const b = at(1), bOk = b.tail && b.g >= 16;
          if (bOk && (!aOk || fitsW(b))) { pick = b; ok = true; }
          else if (!aOk) { ok = false; for (let lv = 2; lv <= 3 && !ok; lv++) { pick = at(lv); ok = pick.tail && pick.g >= 16; } } } };
        choose(); if (ctOn && (!ok || pick.lv > 1)) { ctEl.classList.add('slim'); choose(); if (!ok || pick.lv > 2) { ctEl.hidden = true; choose(); } } /* 대회 카드: 자리가 모자라면 얇게, 그래도 안 되면 이 폰에서는 쉬어요 */
        const gap = at(pick.lv).g;
        if (!ok && document.body.classList.contains('has-banner')) window.__noHomeBanner = true; /* 배너를 빼면 다시 맞춰져요(크기가 바뀌면 다시 재요) */
        const useW = wh > 0 && gap >= wh + 24, spare = Math.max(0, useW ? gap - wh - 24 : gap - 18), ctShow = ctOn && !ctEl.hidden, part = Math.floor(spare / ((useW ? 4 : 3) + (ctShow ? 1 : 0)));
        if (part > 0) { radioEl.style.marginTop = part + 'px'; midEl.style.marginTop = part + 'px'; if (ctShow) ctEl.style.marginTop = part + 'px'; }
        fitDaily(true);
      } finally { fitting = false; }
    }
    let fitRaf = 0; const fitSoon = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(fitHome); };
    window.__homeFit = fitSoon; window.SlimeContest?.homeCard?.();
    window.addEventListener('resize', () => { window.__noHomeBanner = false; });
    new MutationObserver(fitSoon).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    const fitObserver = new ResizeObserver(fitSoon);
    [hs,icons,dock].forEach(el=>fitObserver.observe(el));
    window.addEventListener('resize',fitSoon);
    document.addEventListener('visibilitychange',fitSoon);
    document.addEventListener('slime-discovery-day',fitSoon);
    document.addEventListener('slimestart',()=>fitSoon());
    setTimeout(fitHome,800);
    setInterval(()=>{try{if(dailyWidget&&!document.hidden&&window.SlimeDiscovery?.dailySig&&SlimeDiscovery.dailySig()!==widgetDay)fitHome();}catch(e){}},3000);
    /* 11/19 딸기우유 창가 마이룸: 개발 빌드(앱 밖 미리보기 포함)에서만 홈의 마이룸 창을 눌러 열어요. 출시 빌드는 지금처럼 그림만 */
    { const room = hs.querySelector('.hs-room'); if (room) { room.setAttribute('role', 'button'); room.tabIndex = 0; room.dataset.hs = 'myroom';
      const pic = room.querySelector('.pic');
      let checked = '', checkedSkin = '', valid = false, version = 0;
      /* 12/08 사용자 '마이룸을 야외로, 마이 아일랜드로': 섬 초대를 받은 사람은 이 창이 내 섬(섬에서 나올 때 찍은 모습). 마이룸은 메뉴·섬의 내 집에서 */
      const tb0 = room.querySelector('.tb'); let tbText = tb0.firstChild; if (tbText && tbText.nodeType === 3) { const sp = document.createElement('span'); sp.className = 'tbt'; tb0.insertBefore(sp, tbText); sp.appendChild(tbText); tbText = sp; } /* 12/09 갤럭시 노트10: 좁은 폰에서 제목 글자가 _ □ × 단추를 밀어냈어요 → 제목만 줄여(…) 단추는 늘 보이게 */
      function islandMode() { return !!window.SlimeIsland; } /* 12/08 사용자 '섬에 안 가 본 사람도 섬으로': 누구나 마이 아일랜드(초대 전이면 누르면 바로 출발) */
      function setPic() {
        if (islandMode()) {
          room.dataset.hs = 'island'; room.setAttribute('aria-label', T('마이 아일랜드')); tbText.textContent = '♥ ' + T('마이 아일랜드'); room.classList.add('hs-isle');
          let u = ''; try { u = localStorage.getItem('slimelab.island.homethumb') || ''; } catch {}
          const url = /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(u) ? u : 'island/art/home-start.jpg', image = 'url("' + url + '")';
          pic.style.setProperty('background-image', image, 'important'); pic.style.setProperty('background-size', 'cover', 'important');
          pic.style.setProperty('background-repeat', 'no-repeat', 'important'); pic.style.setProperty('background-position', 'center', 'important'); pic.style.setProperty('image-rendering', url.length < 40 || url.length > 60000 ? 'auto' : 'pixelated'); /* 12/23 크게 찍은 그림(720)은 부드럽게, 예전에 저장된 작은 그림(260)은 도트로 */
          pic.querySelectorAll('.fr').forEach(f => { f.hidden = true; f.style.display = 'none'; });
          hs.style.setProperty('--aero-room-pic', image); checked = '\u0000isle'; return;
        }
        if (room.dataset.hs === 'island') { room.dataset.hs = 'myroom'; room.setAttribute('aria-label', T('마이룸')); tbText.textContent = '♥ ' + T('마이룸'); room.classList.remove('hs-isle'); }
        const sk = MyRoomTheme.active() || skinRoom(), fallback = 'myroom-topdown/art/' + MyRoomTheme.previewPath(sk);
        let saved = '';
        try {
          const cached = localStorage.getItem(MyRoomTheme.thumb(sk));
          if (cached) {
            const hasLayout = localStorage.getItem(MyRoomTheme.layout(sk)) !== null;
            const keepSavedView = hasLayout && !MyRoomUpgrade.prefersUpdatedThumb(sk);
            if (keepSavedView || MyRoomUpgrade.currentThumb(sk)) saved = cached;
          }
        } catch {}
        function paint(url) {
          const image = 'url("' + url + '")';
          pic.style.setProperty('background-image', image, 'important');
          pic.style.setProperty('background-size', 'cover', 'important'); // 11/23 사용자: 방 그림이 창에 딱 맞게(빈 여백 없이)
          pic.style.setProperty('image-rendering', 'auto');
          pic.style.setProperty('background-repeat', 'no-repeat', 'important');
          pic.style.setProperty('background-position', 'center', 'important');
          pic.querySelectorAll('.fr').forEach(f => { f.hidden = true; f.style.display = 'none'; });
          hs.style.setProperty('--aero-room-pic', image);
        }
        if (checked === saved && checkedSkin === sk) { paint(valid ? saved : fallback); return; }
        checked = saved; checkedSkin = sk; valid = false;
        const revision = ++version;
        paint(fallback);
        if (!/^data:image\/(?:jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(saved)) return;
        const img = new Image();
        img.onload = () => {
          if (revision !== version) return;
          // Old and interrupted saves can contain a decodable but empty canvas.
          const c = document.createElement('canvas'); c.width = c.height = 12;
          const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, 12, 12);
          const rgb = ctx.getImageData(0, 0, 12, 12).data;
          const colors = new Set();
          for(let i=0;i<rgb.length;i+=4) if(rgb[i+3]>127) colors.add((rgb[i]<<16)|(rgb[i+1]<<8)|rgb[i+2]);
          if (colors.size >= 4) { valid = true; paint(saved); }
        };
        img.src = saved;
      }
      window.__hsSetPic = setPic; setPic();
      addEventListener('storage', e => {
        if (!e.key || e.key === SKIN_KEY || e.key === MyRoomTheme.key || e.key === MyRoomTheme.layout(MyRoomTheme.active() || skinRoom()) || /thumb$/.test(e.key) || e.key === 'slimelab.island.v1') setPic();
      });
      document.addEventListener('ballclosed', setPic);
      addEventListener('pageshow', setPic);
      document.addEventListener('visibilitychange', setPic); } }
    const cd = hs.querySelector('.hs-cd'), ksel = cd.querySelector('.ksel'), rsel = cd.querySelector('.rsel'), R = () => window.SlimeRadio;
    const fill = () => { const ch = R()?.channels || []; const cur = rsel.value; rsel.innerHTML = ch.map((c, k) => c.kind === ksel.value ? '<option value="' + k + '">' + T(c.name) + '</option>' : '').join(''); if ([...rsel.options].some(o => o.value === cur)) rsel.value = cur; };
    const sync = () => { const st = R()?.state; if (!st) return; if (!R().channels) return; if (!rsel.options.length) fill(); if (st.on) { if (ksel.value !== st.kind) { ksel.value = st.kind; fill(); } rsel.value = String(st.idx); } cd.classList.toggle('playing', !!(st.on && !st.paused));  cd.querySelector('.sk i').style.left = (st.on ? Math.min(100, st.elapsed / st.total * 100) : 0) + '%'; approvedAero?.sync(); };
    setTimeout(sync, 600); setInterval(() => { if (document.body.dataset.screen === 'home' && !document.hidden) sync(); }, 1000);
    ksel.addEventListener('change', () => { fill(); });
    rsel.addEventListener('change', () => { R()?.play(+rsel.value, { quiet: true }).then(sync); });
    cd.querySelector('.cb').addEventListener('click', async e => { const b = e.target.closest('[data-c]'); if (!b) return; e.stopPropagation(); try { window.Capacitor?.Plugins?.Haptics?.impact?.({ style: 'LIGHT' }); } catch (x) {} const r = R(); if (!r) return; const c = b.dataset.c, st = r.state;
      if (c === 'play') { if (!st.on) await r.play(+(rsel.value || 0), { quiet: true }); else r.togglePause(); }
      else if (c === 'stop') r.stop(); else if (c === 'next') { if (st.on) r.next(); } else if (c === 'prev') { if (st.on) r.prev(); } else if (c === 'open') { if (!st.on) await r.play(+(rsel.value || 0)); else r.openPlayer(); } sync(); });
    ['click', 'pointerdown'].forEach(t => cd.addEventListener(t, e => { if (e.target.closest('select')) e.stopPropagation(); }));
    hs.addEventListener('click', e => { if (e.target.closest('.hs-cd')) return; const b = e.target.closest('[data-hs]'); const menu = hs.querySelector('.hs-menu'), st = hs.querySelector('.hs-start'); if (!b) { menu.hidden = true; st.classList.remove('on'); return; } e.stopPropagation(); if (b.dataset.hs === 'start') { menu.hidden = !menu.hidden; st.classList.toggle('on', !menu.hidden); return; } menu.hidden = true; st.classList.remove('on'); go(b.dataset.hs); });
    const clk = hs.querySelector('.clk'), tick = () => { const d = new Date(); const h = d.getHours(), hm = (h % 12 || 12) + ':' + String(d.getMinutes()).padStart(2, '0'); clk.textContent = (window.I18N && I18N.lang && I18N.lang !== 'ko') ? hm + (h < 12 ? ' AM' : ' PM') : (h < 5 ? '새벽 ' : h < 12 ? '오전 ' : h < 18 ? '오후 ' : h < 22 ? '저녁 ' : '밤 ') + hm; }; /* 12/7 사용자 '저녁엔 저녁으로': 한국어는 새벽·오전·오후·저녁·밤 */ tick(); setInterval(tick, 30000);
    if (hasPm) {
      const entry = document.createElement('li');
      entry.className = 'aero-extra';
      entry.dataset.hs = 'premium';
      entry.textContent = T('광고 없애기'); // 12/09 이름만 광고 없애기
      hs.querySelector('.hs-menu ul').append(entry);
    }
    { /* 12/14 유럽 동의(UMP): 동의를 바꿀 수 있는 '광고 개인정보 설정'을 메뉴에 둬요. 동의가 필요한 지역에서만 보여요(monetization.js가 켜요). 홈의 원래 단추는 새 홈에서 1px로 숨겨져 있었어요 */
      const ap = document.createElement('li'); ap.dataset.hs = 'adprivacy'; ap.className = 'ad-privacy-item';
      const ic = document.createElement('img'); ic.src = 'img/home98/settings.png?v=pk4'; ic.alt = ''; ap.append(ic, T('광고 개인정보 설정'));
      if (!document.querySelector('.ad-privacy-link')) ap.style.display = 'none';
      hs.querySelector('.hs-menu ul').append(ap);
    }
    /* 12/23 사용자 '이어서 만지기'(2번: 섬 아래 작은 카드): 마지막에 연 장난감·게임을 기억했다가 섬 창 아래에서 바로 다시 열어요. 한 번도 안 열었으면 카드가 없어요 */
    { const room = hs.querySelector('.hs-room'), last = document.createElement('div'); last.className = 'hs-last hs-win'; last.hidden = true; last.setAttribute('role', 'button'); last.tabIndex = 0;
      last.innerHTML = '<span class="th"></span><span class="rt"><b class="nm"></b><i class="go"></i></span>'; room.after(last);
      let shown = '';
      const setLast = () => { let d = null; try { d = window.slimeToyInfo?.(localStorage.getItem(LAST_KEY) || ''); } catch (e) {} if (d && (d.hidden || d.id === window.SlimeContest?.game?.().toy)) d = null; /* 이번 주 대회 게임은 위 대회 카드에 있어요 */
        const key = d ? d.id : ''; if (key === shown) return; shown = key; last.hidden = !d; midEl.classList.toggle('has-last', !!d);
        if (d) { last.dataset.toy = d.id; last.querySelector('.th').style.setProperty('background-image', 'url("' + (d.cover || 'img/thumb/' + d.img + '.jpg?v=1223') + '")', 'important'); last.querySelector('.nm').textContent = T(d.name); last.setAttribute('aria-label', T('이어하기') + ': ' + T(d.name)); }
        window.__aeroLast?.(d); fitSoon(); };
      const open = e => { e.stopPropagation(); const menu = hs.querySelector('.hs-menu'); menu.hidden = true; hs.querySelector('.hs-start').classList.remove('on'); window.__openLastToy(); };
      last.addEventListener('click', open); last.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(e); } });
      window.__openLastToy = () => { const id = last.dataset.toy; if (!id || last.hidden) return; try { window.Capacitor?.Plugins?.Haptics?.impact?.({ style: 'LIGHT' }); } catch (e) {} window.slimeOpenToy?.(id); };
      window.__setLastToy = setLast; ['ballclosed', 'slimestart', 'visibilitychange'].forEach(n => document.addEventListener(n, setLast)); addEventListener('pageshow', setLast); setTimeout(setLast, 0); }
    approvedAero = window.createApprovedAero?.(hs,T);
    try {
      const selectedWall = +localStorage.getItem('slime-wallpaper') || 0;
      approvedAero?.wallChanged(selectedWall,WALLS[selectedWall]?.[1]);
    } catch {}
    syncDots(); iconSkin(); locks(); return true;
  }

  // 11/15 바탕화면 고르기(시작 메뉴 → 바탕화면 바꾸기): 5가지, 이 폰에만 저장
  const WALLS = (window.SlimeWall ? window.SlimeWall.list : [['분홍 반짝이', null]]).map((w, k) => [w[0], k ? w[1] : null]); // 목록은 wall-bg.js 하나에서
  const wallCss = document.createElement('style'); document.head.appendChild(wallCss);
  function setWall(i) { i = Math.max(0, Math.min(WALLS.length - 1, i | 0)); try { localStorage.setItem('slime-wallpaper', i); } catch (e) {} approvedAero?.wallChanged(i,WALLS[i][1]); const sk = getSkin(), w = i === 0 && sk === '98' ? '#3a6ea5' : i === 0 && sk === 'aqua' ? AQUA_SKY + ' fixed' : i === 0 && sk === 'aero' ? '#0367c4 url(img/aero/wallpaper.webp) center top / 100% 100% no-repeat fixed' : WALLS[i][1], p = sk === 'aero' ? 'html.skinaero ' : 'html '; wallCss.textContent = w ? p + 'body[data-screen="home"],' + p + 'body .native-pixel-home,' + p + 'body .native-pixel-home .native-home-scene{background:' + w + '!important}' : ''; }
  try { setWall(+localStorage.getItem('slime-wallpaper') || 0); } catch (e) { setWall(0); }
  // 클래식 스킨이면 아이콘도 90년대 컴퓨터 아이콘(img/home98c)으로 바꿔요
  function iconSkin() {
    const sk = getSkin(), to = SKINS[sk];
    Object.values(SKINS).forEach(from => { if (from === to) return;
      document.querySelectorAll('.hs [style*="' + from + '"]').forEach(e => { e.setAttribute('style', e.getAttribute('style').split(from).join(to)); });
      document.querySelectorAll('.hs img[src*="' + from + '"]').forEach(e => { e.src = e.getAttribute('src').split(from).join(to); }); });
    document.documentElement.classList.toggle('skin98', sk === '98'); document.documentElement.classList.toggle('skinaqua', sk === 'aqua'); document.documentElement.classList.toggle('skinaero', sk === 'aero');
    approvedAero?.update();
  }
  function skinDlg() {
    const d = document.createElement('div'); d.className = 'hs-wdlg';
    const prev = (bg, win, tb) => '<i style="background:' + bg + ';position:relative"><b style="position:absolute;left:14%;right:14%;top:22%;bottom:30%;background:' + win + ';box-shadow:inset -1px -1px 0 #000,inset 1px 1px 0 #fff"></b><b style="position:absolute;left:14%;right:14%;top:22%;height:12%;background:' + tb + '"></b></i>';
    d.innerHTML = '<div class="hs-win"><span class="tb">' + T('스킨 바꾸기') + '<i><b></b><b></b><b data-x></b></i></span><div class="wl" style="grid-template-columns:1fr 1fr">'
      + '<div role="button" tabindex="0" data-s="pink">' + prev('#fadbe8', '#f7e7ef', 'linear-gradient(90deg,#e47c9f,#f8c4d8)') + '<span>' + T('핑크') + '</span></div>'
      + '<div role="button" tabindex="0" data-s="98">' + prev('#3a6ea5', '#c0c0c0', 'linear-gradient(90deg,#000080,#1084d0)') + '<span>' + T('클래식') + '</span></div>'
      + '<div role="button" tabindex="0" data-s="aqua">' + prev('linear-gradient(#effaff,#7cc8f2)', 'rgba(255,255,255,.75)', 'linear-gradient(#bfe9ff,#3aa8ea)') + '<span>' + T('아쿠아') + '</span></div>'
      + '<div role="button" tabindex="0" data-s="aero">' + prev('url(img/aero/wallpaper.webp) center/cover', 'rgba(224,252,255,.65)', 'linear-gradient(#eaffff,#00a8f0)') + '<span>' + T('에어로') + '</span></div></div></div>';
    d.querySelector('[data-s="' + getSkin() + '"]').setAttribute('aria-current','true');
    d.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b) { const old = getSkin(); let wi = 0; try { wi = +localStorage.getItem('slime-wallpaper') || 0; if (b.dataset.s === 'aero' && old !== 'aero') { localStorage.setItem('slime-wallpaper-before-aero', wi); wi = 0; } else if (old === 'aero' && b.dataset.s !== 'aero') { wi = +localStorage.getItem('slime-wallpaper-before-aero') || 0; localStorage.removeItem('slime-wallpaper-before-aero'); } localStorage.setItem(SKIN_KEY, b.dataset.s); } catch (x) {} setAppIcon(b.dataset.s); iconSkin(); setWall(wi); d.remove(); try { window.__hsSetPic && __hsSetPic(); setTimeout(() => window.__hsSetPic && __hsSetPic(), 600); } catch (x) {} return; } if (e.target === d || e.target.closest('[data-x]')) d.remove(); });
    document.body.appendChild(d);
  }
  // 11/26 사용자 '내 보관함이라고 따로 만들어 둬야': 보관해 둔 슬라임·스퀴시·왁뿌를 홈에서 바로 열어요
  // 12/10 사용자 '처음부터 나눠져 있지 않고 들어가서 나눠져 있는 거 어때 가구처럼': 창 하나에 전부 보이고, 안에서 종류 탭(전체·슬라임·종이 스퀴시·커스텀 스퀴시·왁뿌볼)으로 나눠요(마이룸 가구 보관함처럼). 누르면 그 놀이에서 바로 그 물건을 열어요
  let shelfTab = 'all', paperDraw = null;
  function shelfDlg() {
    const sk = (k, pic) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return Array.isArray(v) ? v : []; } catch (e) { return []; } };
    const isPic = s => typeof s === 'string' && s.startsWith('data:image/');
    const ob = (u, pic) => window.openBall && window.openBall(u, pic);
    // 열린 놀이 화면(같은 출처 iframe) 안에서 그 물건 칸을 찾아 눌러요. 못 찾으면(5초) 보관함 화면에 그대로 둬요
    const poke = (f, find) => { if (!f || !f.addEventListener) return; let t0 = 0; const tick = () => { if (!f.isConnected || Date.now() - t0 > 6000) return; let el = null; try { el = find(f.contentDocument); } catch (e) {} if (el) { el.click(); return; } setTimeout(tick, 150); }; f.addEventListener('load', () => { t0 = Date.now(); setTimeout(tick, 250); }, { once: true }); };
    const KINDS = [['slime', '슬라임', 'cloud-slime'], ['paper', '종이 스퀴시', 'paper-squishy'], ['custom', '커스텀 스퀴시', 'custom-squishy-3d'], ['wax', '왁뿌볼', 'waxdip-3d']];
    const tile = k => 'img/thumb/' + KINDS.find(x => x[0] === k)[2] + '.jpg?v=1223';
    const items = [];
    // 슬라임: 슬라임 보관함 화면과 같은 목록(같은 순서)이에요. 사진(thumbnail) → 완성 슬라임 사진 → 도트 미리보기
    try { const raw = sk('clear-slimes'), ids = new Set(); raw.forEach(r => r && Array.isArray(r.parts) && r.parts.forEach(p => ids.add(p)));
      (window.RecipeStorage ? RecipeStorage.create(localStorage, ids).read() : []).forEach((r, i) => {
        let src = r.thumbnail || (r.photo ? r.photo.replace(/^img\//, 'img/thumb/') : ''), px = false; if (!src) { try { src = window.RecipePreview?.create(r) || ''; px = !!src; } catch (e) {} }
        items.push({ k: 'slime', src, px, name: r.name, open() { click('[data-go="shelf"]'); const t0 = Date.now(), tick = () => { const b = document.querySelectorAll('#shelf > article.jar')[i]?.querySelector('button.primary'); if (b && document.body.dataset.screen === 'shelf') return b.click(); if (Date.now() - t0 < 2000) setTimeout(tick, 80); }; setTimeout(tick, 60); } }); }); } catch (e) {}
    // 종이 스퀴시: 그림 기록만 있어서(사진 없음) 종이 스퀴시 그림 함수로 그려요. 공방(도안)으로 만든 것도 같은 칸
    let paper = []; try { paper = window.PaperCore ? PaperCore.read(localStorage) : sk('papersquishy-v1').filter(r => r && typeof r.id === 'string' && r.d); } catch (e) { paper = []; }
    paper.forEach((r, i) => items.push({ k: 'paper', d: r.d, open() { let tab = 0; poke(ob('papersquishy.html'), doc => { const sh = doc.getElementById('shelf'), col = doc.getElementById('collection'); if (sh && col && !col.hidden && sh.children[i]) return sh.children[i]; if (col && col.hidden && !tab) { tab = 1; doc.querySelector('[data-tab="collection"]')?.click(); } return null; }); } }));
    sk('paperdiy.works.v1').filter(w => w && w.done && w.id).forEach(w => items.push({ k: 'paper', src: isPic(w.thumb) ? w.thumb : '', fit: 'contain', open() { ob('paperdiy.html?play=' + encodeURIComponent(w.id)); } }));
    // 커스텀 스퀴시: 칸마다 작은 사진(th). 보관함을 열고 그 칸을 눌러요
    sk('customsquishy-v1').filter(x => x && typeof x.id === 'string').forEach((r, i) => items.push({ k: 'custom', src: isPic(r.th) ? r.th : '', open() { poke(ob('customsquishy3d.html?shelf=1', 'custom-squishy-3d'), doc => { const s = doc.getElementById('shelf'); return s && !s.hidden ? doc.querySelectorAll('#shelfGrid .it')[i]?.querySelector('button.open') : null; }); } }));
    // 왁뿌볼: 3D 왁뿌(사진 + ?open=id 로 바로 열림)와 옛 왁뿌볼(ball.html 보관함)
    sk('waxdip-saved-v1').filter(r => r && r.v === 1 && isPic(r.thumb) && r.src && typeof r.src.k === 'string').forEach(r => items.push({ k: 'wax', src: r.thumb, open() { ob('waxdip3d.html?open=' + encodeURIComponent(r.id)); } }));
    try { (window.BallShelf ? BallShelf.create(localStorage, 'waxball-shelf').read() : []).forEach((r, i) => items.push({ k: 'wax', src: isPic(r.thumb) ? r.thumb : '', open() { let on = 0; poke(ob('ball.html'), doc => { const it = doc.querySelectorAll('#shelfGrid .open')[i], o = doc.getElementById('shelfOpen'); if (!it && o && !on) { on = 1; o.click(); } return it || null; }); } })); } catch (e) {}
    const cnt = { all: items.length }; items.forEach(x => cnt[x.k] = (cnt[x.k] || 0) + 1);
    if (!document.getElementById('hsShelfCss')) { const st = document.createElement('style'); st.id = 'hsShelfCss';
      const B = 'inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff,inset -2px -2px 0 #c9a3b8', IN = 'inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #ffd1e6', G = 'html.skin98 .hs-shelf ', Q = 'html.skinaqua .hs-shelf ', E = 'html.skinaero .hs-shelf ';
      const B98 = 'inset -1px -1px 0 #000,inset 1px 1px 0 #fff,inset -2px -2px 0 #808080,inset 2px 2px 0 #dfdfdf', IN98 = 'inset 1px 1px 0 #808080,inset -1px -1px 0 #fff,inset 2px 2px 0 #000,inset -2px -2px 0 #dfdfdf';
      st.textContent = [
        '.hs-wdlg.hs-shelf .hs-win{width:min(94vw,440px);max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px - env(safe-area-inset-top) - env(safe-area-inset-bottom));display:flex;flex-direction:column;box-sizing:border-box}',
        '.hs-shelf .wl{display:flex!important;flex-direction:column;gap:8px;padding:8px!important;min-height:0;flex:1 1 auto}',
        '.hs-shelf .cats{display:flex;flex-wrap:wrap;gap:5px;flex:none;padding:2px}.hs-shelf [data-cat],.hs-shelf .it{box-sizing:border-box;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;outline-offset:1px}',
        '.hs-shelf .cats [data-cat]{flex:none;display:flex;align-items:center;gap:4px;height:32px;padding:0 10px;border:0;border-radius:0;background:#f7e7ef;box-shadow:' + B + ';font:12px "Galmuri11",ui-monospace,monospace;color:#3a1438;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}',
        '.hs-shelf .cats [data-cat] small{font-size:11px;opacity:.75}.hs-shelf .cats [data-cat][aria-pressed=true]{background:#e47c9f;color:#fff;box-shadow:' + IN + '}.hs-shelf .cats [data-cat][aria-pressed=true] small{opacity:.95}',
        '.hs-shelf .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(70px,1fr));gap:8px;align-content:start;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;height:min(360px,calc(100vh - 190px));height:min(360px,calc(100dvh - 190px));min-height:150px;padding:2px}',
        '.hs-shelf .it{display:flex;flex-direction:column;align-items:center;gap:3px;padding:4px;border:0;background:#fff;box-shadow:0 0 0 1px #d9b3c7;cursor:pointer;min-width:0;-webkit-tap-highlight-color:transparent;touch-action:manipulation;font:11px "Galmuri11",ui-monospace,monospace;color:#3a1438}',
        '.hs-shelf .it:active{transform:scale(.95)}.hs-shelf .it img,.hs-shelf .it canvas{display:block;width:100%;aspect-ratio:1;height:auto;object-fit:cover;background:#fdf1f6}.hs-shelf .it img.fit{object-fit:contain}.hs-shelf .it img.px{image-rendering:pixelated;object-fit:contain}',
        '.hs-shelf .it span{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.3}.hs-shelf .grid:not([data-cat=all]) .it span{display:none}',
        G + '.cats [data-cat]{background:#c0c0c0;box-shadow:' + B98 + ';color:#000}' + G + '.cats [data-cat][aria-pressed=true]{background:#dfdfdf;box-shadow:' + IN98 + ';color:#000080}' + G + '.it{background:#fff;box-shadow:' + IN98 + ';color:#000;padding:5px}' + G + '.it img,' + G + '.it canvas{background:#fff}',
        Q + '.cats [data-cat]{background:linear-gradient(180deg,#fff 0%,#dff3ff 45%,#b5e1fb 50%,#d9f2ff 100%);box-shadow:inset 0 1px 0 #fff,0 0 0 1px #4a9fd8;border-radius:999px;color:#0b4f8a;margin:1px}' + Q + '.cats [data-cat][aria-pressed=true]{background:linear-gradient(180deg,#7fd0ff 0%,#3aa8ea 50%,#1f8fd8 51%,#5cc6f7 100%);color:#fff;text-shadow:0 1px 1px rgba(0,40,90,.6);box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 0 0 1px #1d74b8}' + Q + '.it{border-radius:12px;background:rgba(255,255,255,.9);box-shadow:0 0 0 1px rgba(30,110,180,.3);color:#0b4f8a}' + Q + '.it img,' + Q + '.it canvas{border-radius:8px;background:#eef8ff}',
        E + '.cats [data-cat]{background:linear-gradient(#fff,#b8edff 52%,#6cc9f5);box-shadow:inset 0 1px 0 #fff,0 0 0 1px #368ac5;border-radius:999px;color:#07528d;margin:1px}' + E + '.cats [data-cat][aria-pressed=true]{background:linear-gradient(180deg,#8fe0ff,#1d9be6 52%,#0a7fd0);color:#fff;text-shadow:0 1px 1px rgba(0,40,90,.6);box-shadow:inset 0 1px 0 rgba(255,255,255,.8),0 0 0 1px #0a63a8}' + E + '.it{border-radius:12px;background:rgba(255,255,255,.88);box-shadow:0 0 0 1px #5bb6dd;color:#06477d}' + E + '.it img,' + E + '.it canvas{border-radius:8px;background:#e8fbff}',
      ].join(''); document.head.appendChild(st); }
    const d = document.createElement('div'); d.className = 'hs-wdlg hs-shelf';
    d.innerHTML = '<div class="hs-win" role="dialog" aria-label="' + T('내 보관함') + '"><span class="tb">' + T('내 보관함') + '<i><b></b><b></b><b data-x role="button" aria-label="×"></b></i></span><div class="wl"><div class="cats" role="group"></div><div class="grid" role="list"></div></div></div>';
    const cats = d.querySelector('.cats'), grid = d.querySelector('.grid');
    if (!cnt[shelfTab] && shelfTab !== 'all') shelfTab = 'all';
    [['all', '전체']].concat(KINDS).forEach(([k, n]) => { const b = document.createElement('div'); b.setAttribute('role', 'button'); b.tabIndex = 0; b.dataset.cat = k; b.append(T(n)); const s = document.createElement('small'); s.textContent = cnt[k] || 0; b.append(s); cats.append(b); });
    // 사진은 화면에 보일 때만 붙여요(많아도 빠르게). 종이 스퀴시는 보일 때 그려요
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); show(e.target); } }), { root: grid, rootMargin: '120px' }) : null;
    function show(el) { const x = items[+el.dataset.i]; if (x.d) { drawPaper(x, el); return; } const im = el.querySelector('img'); if (im && !im.src) im.src = im.dataset.src; }
    function drawPaper(x, el) { const cv = el.querySelector('canvas'); if (!cv) return; paperDrawer().then(g => { if (!g) { cv.replaceWith(Object.assign(new Image(), { src: tile('paper'), alt: '' })); return; } try { cv.width = cv.height = 160; g.draw(x.d, cv, true); cv.dataset.done = '1'; } catch (e) { cv.replaceWith(Object.assign(new Image(), { src: tile('paper'), alt: '' })); } }); }
    function render() {
      grid.dataset.cat = shelfTab; grid.replaceChildren(); grid.scrollTop = 0;
      cats.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.cat === shelfTab)));
      const frag = document.createDocumentFragment();
      items.forEach((x, i) => { if (shelfTab !== 'all' && x.k !== shelfTab) return; const b = document.createElement('div'); b.tabIndex = 0; b.className = 'it'; b.dataset.i = i; b.setAttribute('role', 'listitem'); const kn = T(KINDS.find(q => q[0] === x.k)[1]); b.setAttribute('aria-label', x.name || kn);
        if (x.d) b.append(document.createElement('canvas')); else { const im = new Image(); im.alt = ''; im.decoding = 'async'; im.dataset.src = x.src || tile(x.k); if (x.fit) im.className = 'fit'; else if (x.px) im.className = 'px'; b.append(im); }
        const s = document.createElement('span'); s.textContent = x.name || kn; b.append(s); frag.append(b); });
      grid.append(frag);
      grid.querySelectorAll('.it').forEach(el => io ? io.observe(el) : show(el));
    }
    cats.addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b || b.dataset.cat === shelfTab) return; shelfTab = b.dataset.cat; render(); try { window.Capacitor?.Plugins?.Haptics?.impact?.({ style: 'LIGHT' }); } catch (x) {} });
    let photoRaf = 0; const onPhoto = () => { if (!d.isConnected) { close(); return; } if (photoRaf) return; photoRaf = requestAnimationFrame(() => { photoRaf = 0; grid.querySelectorAll('canvas[data-done]').forEach(cv => { const x = items[+cv.parentNode.dataset.i]; if (x && x.d && x.d.photo && (+cv.dataset.re || 0) < 3) { cv.dataset.re = (+cv.dataset.re || 0) + 1; drawPaper(x, cv.parentNode); } }); }); }; /* 사진이 다 불러지면 그 칸만 다시(뒤로 가기로 창이 사라졌으면 정리) */
    const close = () => { d.remove(); io?.disconnect(); window.removeEventListener('paperphoto', onPhoto); };
    window.addEventListener('paperphoto', onPhoto);
    d.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.it,[data-cat]')) { e.preventDefault(); e.target.click(); } else if (e.key === 'Escape') close(); });
    d.addEventListener('click', e => { const b = e.target.closest('.it'); if (b) { const x = items[+b.dataset.i]; close(); try { window.ToyCount?.flush(); } catch (y) {} try { x.open(); } catch (y) {} return; }
      if (e.target === d || e.target.closest('[data-x]')) close(); });
    document.body.appendChild(d); render();
  }
  // 종이 스퀴시 그림 함수(img/papersquishy/graphics.js의 draw)만 빌려 써요: 그 파일은 3D(three.js)도 불러서 통째로 열면 홈이 무거워져요 → 2D 그림 부분(preview까지)만 잘라 써요. 안 되면 종이 스퀴시 타일 그림
  function paperDrawer() {
    return paperDraw || (paperDraw = (async () => {
      if (!window.PaperCore) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'img/papersquishy/core.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      const src = await (await fetch('img/papersquishy/graphics.js')).text(), p = src.indexOf('export function preview('), e = src.indexOf('\n', p);
      if (p < 0) return null;
      const body = src.slice(0, e < 0 ? src.length : e).replace(/^\s*import\s[^\n]*\n/gm, '').replace(/\bexport\s+(?=function|const|let|class)/g, '').replace('PHOTOS.size>8', 'PHOTOS.size>64'); /* 사진 많은 종이 스퀴시: 9장마다 비우면 다시 불러오기가 끝없이 돌아요 */
      return new Function('THREE', body + '\nreturn {draw:draw};')({});
    })().catch(() => null).then(g => { if (!g) paperDraw = null; return g; }));
  }
  function wallDlg() {
    const d = document.createElement('div'); d.className = 'hs-wdlg';
    d.innerHTML = '<div class="hs-win"><span class="tb">' + T('바탕화면 바꾸기') + '<i><b></b><b></b><b data-x></b></i></span><div class="wl">' + WALLS.map((w, k) => '<div role="button" tabindex="0" data-w="' + k + '"><i style="background:' + (w[1] || '#fadbe8') + '"></i><span>' + T(w[0]) + '</span></div>').join('') + '</div></div>';
    if (getSkin() === 'aero') {
      const first = d.querySelector('[data-w="0"]');
      first.querySelector('i').style.background = 'url(img/aero/approved-home.webp) center 70%/cover';
      first.querySelector('span').textContent = T('에어로');
    }
    d.addEventListener('click', e => { const w = e.target.closest('[data-w]'); if (w) { setWall(+w.dataset.w); d.remove(); return; } if (e.target === d || e.target.closest('[data-x]')) d.remove(); });
    document.body.appendChild(d);
  }
  const click = sel => { const el = document.querySelector(sel); if (el) { el.click(); return true; } return false; };
  function go(k) {
    try { window.Capacitor?.Plugins?.Haptics?.impact?.({ style: 'LIGHT' }); } catch (e) {}
    const ob = u => window.openBall && window.openBall(u);
    switch (k) {
      case 'make': return click('.native-game-button[data-go="makemenu"]') || ob('make.html');
      case 'toys': return click('.native-game-button[data-go="toys"]') || window.openToys?.();
      case 'games': return click('.native-game-button[data-go="games"]') || window.openToys?.('game');
      case 'cook': return window.openToys?.('cook');
      case 'rank': return click('.mini-tile[data-go="rank"]') || ob('rank.html');
      case 'radio': return window.SlimeRadio?.start();
      case 'jelly': return click('.mini-jelly');
      case 'checkin': return window.SlimeCheckin?.show();
      case 'premium': return click('.mini-pm');
      case 'settings': { window.SlimeSound?.toggle(); const l = document.querySelector('.hs [data-hs="settings"] .lb'); if (l) l.textContent = T(window.SlimeSound?.on() ? '소리 켬' : '소리 끔'); return; }
      case 'mission': return window.SlimeMission && SlimeMission.show();
      case 'slimelab-research': return ob('slimeresearch.html');
      case 'island': { let first = false; try { const I = window.SlimeIsland; if (I && !I.story().accepted) { I.setStory({ accepted: Date.now() }); first = true; } } catch (e) {} document.querySelector('.sl-inv')?.remove(); return ob(first ? 'island/index.html?arrive=1' : 'island/index.html'); }
      case 'parcel': return ob('parcel/slimeparcel.html');
      case 'mystery': return ob('mystery/mystery.html');
      case 'myroom': {
        const enter = r => ob('myroom-topdown/index.html?room=' + r);
        const current = MyRoomTheme.active();
        return current ? enter(current) : pickMyRoomTheme(enter);
      }
      case 'roomslots': return MyRoomSlotsUI.open(r => ob('myroom-topdown/index.html?room=' + r));
      case 'roomtheme': return pickMyRoomTheme(r => ob('myroom-topdown/index.html?room=' + r));
      case 'camera': return ob('photocam.html');
      case 'shelf': return shelfDlg();
      case 'paint': return ob('paint.html');
      case 'phone': return ob('pinkphone3d.html');
      case 'privacy': return click('.app-privacy-link');
      case 'adprivacy': return click('.ad-privacy-link');
      case 'wall': return wallDlg();
      case 'skin': return skinDlg();
      case 'review': return window.slimeOpenReview && window.slimeOpenReview();
    }
  }
  // 젤리 칸의 빨간 점(받을 젤리 있음)을 아이콘에도
  // 11/16 고침: 같은 값을 또 넣으면(숨김→숨김) 'hidden' 변화가 생겨서 아래 지켜보기가 다시 불려요 → 끝없이 돌며 시작 화면에서 앱이 멈췄어요(선물을 받아 점이 숨겨진 날). 다를 때만 바꿔요
  function syncDots() {
    const icon = document.querySelector('.hs [data-hs="jelly"]');
    if (icon && window.SlimeJelly) {
      const label = T('젤리') + ' ' + SlimeJelly.count;
      if (icon.getAttribute('aria-label') !== label) {
        icon.setAttribute('aria-label', label);
        icon.querySelector('.lb').textContent = T('젤리'); /* 12/19 사용자: 젤리 숫자는 안 써도 돼 */
      }
    }
    const src = document.querySelector('.mini-jelly .mdot'), dst = document.querySelector('.hs [data-hs="jelly"] .dot'); if (src && dst && dst.hidden !== src.hidden) dst.hidden = src.hidden; }
  const mo = new MutationObserver(() => { if (build()) syncDots(); });
  // 11/16 검토: 'hidden' 속성은 더 지켜보지 않아요(속성을 바꾸는 코드와 맞물리면 앱이 멈출 수 있어요). 화면 조각이 붙을 때만 지켜보고, 점은 젤리 소식·1초마다 맞춰요
  const watch = () => { build(); mo.observe(document.body, { childList: true, subtree: true }); document.addEventListener('slimejelly', syncDots); setInterval(() => { if (!document.hidden) syncDots(); }, 1000); };
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
  // 11/25 사용자: 택배·미스터리는 연구소 레벨이 오르면 풀려요. 잠겨 있으면 흐리게 + Lv.
  function locks() {
    const U = window.SlimeUnlock; if (!U || document.hidden || document.body.classList.contains('ball-open')) return;
    for (const k of ['parcel', 'mystery']) document.querySelectorAll('.hs-ic[data-hs="' + k + '"],.aero-pic[data-aero-action="' + k + '"]').forEach(e => {
      const open = U.open(k); if (e.dataset.lv === String(open)) return; e.dataset.lv = String(open); e.classList.toggle('hs-locked', !open);
      let m = e.querySelector('.hs-lv'); if (!m) { m = document.createElement('em'); m.className = 'hs-lv'; e.append(m); } m.hidden = open; m.textContent = 'Lv.' + U.NEED[k];
    });
  }
  { const st = document.createElement('style'); st.textContent = '.hs-lv{position:absolute;right:-4px;bottom:4px;z-index:3;padding:0 5px;border-radius:8px;background:#7a1f55;color:#fff;font:700 10px/1.5 Galmuri11,system-ui,sans-serif;font-style:normal;pointer-events:none;text-shadow:none;white-space:nowrap}html.skinaero .hs-lv,html.skinaqua .hs-lv{background:#1f5f97}html.skin98 .hs-lv{background:#3b3b6d}.hs-lv[hidden]{display:none!important}.hs-ic.hs-locked{filter:none}.hs-ic.hs-locked::before{content:"";position:absolute;inset:0;background:inherit;filter:grayscale(1) opacity(.55)}.aero-pic.hs-locked{opacity:.75!important}'; document.head.append(st); }
  document.addEventListener('ballclosed', locks);
  document.addEventListener('DOMContentLoaded', locks);
  window.addEventListener('storage', e => {
    if (!e.key || e.key === 'slime-starter-trial-v2' || e.key === 'slimelab.unlock.v1') locks();
  });
  document.addEventListener('visibilitychange', locks);
  window.addEventListener('pageshow', locks);
  {
    const style = document.createElement('style');
    style.textContent = '@media (max-width:350px){.hs-quad .hs-ic .lb,.hs .hs-ic .lb{font-size:10px!important;width:calc(100% + 10px);white-space:normal!important;word-break:keep-all;line-height:1.1;top:100%;bottom:auto!important}}html:not([lang=ko]) .hs-ic .lb{top:100%;bottom:auto!important;width:100%;box-sizing:border-box;white-space:normal;overflow-wrap:anywhere;line-height:1.08}@media (min-width:351px){html:not([lang=ko]) .hs-ic .lb{width:132%}}';
    document.head.append(style);
  }
  window.__homeGo = go;
})();
