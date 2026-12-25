/* Fourth skin: register the illustrated home on the existing SLIME LAB home controller. */
(function () {
  'use strict';
  const width = 863, height = 1823;
  function place(element, [x, y, w, h]) {
    element.style.left = (100 * x / width) + '%';
    element.style.top = (100 * y / height) + '%';
    element.style.width = (100 * w / width) + '%';
    element.style.height = (100 * h / height) + '%';
    return element;
  }
  const icons = [
    ['make','만들기',[501,396,169,240],[512,571,151,58]],
    ['toys','장난감',[677,396,177,240],[680,571,167,58]],
    ['games','게임',[500,642,172,224],[509,802,153,55]],
    ['shelf','내 보관함',[678,642,178,224],[687,802,160,55]], /* 11/26 카메라 자리 → 내 보관함 */
    ['mission','미션',[13,890,271,129],[135,925,95,57]],
    ['checkin','출석 체크',[24,1480,204,156],[45,1584,178,47]],
    ['rank','랭킹',[228,1480,198,156],[245,1584,176,47]],
    ['jelly','젤리',[426,1480,198,156],[437,1584,176,47]],
    ['settings','소리',[624,1480,215,156],[634,1584,175,47]],
    ['start','메뉴',[12,1690,250,105],[94,1720,106,60]]
  ];
  const time = ms => {
    const seconds = Math.max(0, Math.floor(ms / 1000) || 0);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  };

  window.createApprovedAero = function (home, translate) {
    const stage = document.createElement('div');
    stage.className = 'aero-stage';
    stage.hidden = true;
    stage.setAttribute('role','group');
    stage.setAttribute('aria-label','SLIME LAB');
    const scene = home.closest('.native-home-scene');
    const menu = home.querySelector('.hs-menu');
    const oldStart = home.querySelector('.hs-start');
    const controls = home.querySelector('.hs-cd');
    const oldKind = controls.querySelector('.ksel');
    const oldSong = controls.querySelector('.rsel');
    function layer(tag, className, rect) {
      const e = document.createElement(tag);
      e.className = className;
      stage.append(place(e,rect));
      return e;
    }
    function button(label, rect, action) {
      const e = layer('button','aero-key',rect);
      e.type = 'button';
      e.setAttribute('aria-label',translate(label));
      e.addEventListener('click',event => {
        event.stopPropagation();
        action();
        sync();
      });
      return e;
    }
    function caption(text,rect) {
      const e = layer('span','aero-caption',rect);
      e.setAttribute('aria-hidden','true');
      e.textContent = text;
      return e;
    }
    const art = new Image();
    art.className = 'aero-art';
    art.alt = '';
    stage.prepend(art);
    // On an alternate wallpaper, display only the artwork belonging to the widgets.
    // All paths use the approved artwork's original pixel coordinates.
    const svgNS = 'http://www.w3.org/2000/svg';
    const mask = document.createElementNS(svgNS,'svg');
    mask.setAttribute('width','0');
    mask.setAttribute('height','0');
    mask.setAttribute('aria-hidden','true');
    mask.style.position='absolute';
    const clip = document.createElementNS(svgNS,'clipPath');
    clip.id = 'aero-hardware-mask';
    clip.setAttribute('clipPathUnits','objectBoundingBox');
    const hardware = document.createElementNS(svgNS,'path');
    hardware.setAttribute('transform','scale('+(1/width)+' '+(1/height)+')');
    hardware.setAttribute('d',[
      'M49 104Q40 67 75 48Q91 34 117 56L126 40Q117 16 138 21Q160 24 146 46L135 61Q148 73 136 84L150 90L157 56Q161 41 182 43L414 41Q442 40 442 66Q476 64 471 82Q458 114 340 115L290 113L285 99L145 99Q123 123 65 114Z',
      'M20 279Q22 236 45 211Q81 163 166 137Q222 119 253 130Q285 137 258 165Q343 151 475 157L728 158Q811 159 831 195Q858 240 842 334Q838 376 795 377L144 376Q65 374 40 352Q15 332 20 279Z',
      'M10 437Q12 407 46 404L443 402Q482 403 488 440L488 827Q488 871 453 878L49 872Q10 870 8 832Z',
      'M521 538Q513 513 516 476Q516 455 540 450L540 438Q540 427 555 425L566 423L566 417Q575 402 590 411L594 423Q630 421 634 435L633 448Q659 458 658 478L658 535Q659 563 632 572Q652 575 652 597Q652 626 627 626L544 626Q518 627 518 599Q518 578 535 573Q521 570 521 538Z',
      'M698 551Q684 543 693 521L710 494Q696 483 705 459Q689 444 702 425Q718 406 739 419Q765 407 787 417Q810 405 826 422Q843 446 826 460Q839 482 821 497Q845 531 834 553Q823 570 797 573Q831 574 832 598Q831 626 804 626L719 626Q693 626 693 599Q692 578 714 572Z',
      'M504 777Q500 747 518 712Q530 685 552 688Q556 657 578 651Q610 644 617 667L628 665Q653 670 640 688L623 691Q649 702 665 743Q678 790 653 799Q634 803 619 788L605 779L558 779Q542 805 520 798Z M534 803H630Q659 803 658 827Q656 851 630 852H542Q511 851 511 828Q511 804 534 803Z',
      'M715 803H814Q841 805 841 829Q839 852 814 852H713Q689 851 688 827Q689 808 715 803Z',
      'M28 921L50 912L51 901L68 899Q82 883 98 900L114 901L119 920L235 919Q274 918 278 950Q282 983 251 994L122 994L119 1004L45 1017Z',
      'M17 1558Q28 1484 87 1481Q255 1472 388 1484Q436 1489 481 1485Q665 1467 773 1478Q831 1480 846 1547L852 1577Q862 1640 794 1645L78 1640Q11 1640 17 1590Z',
      'M0 1728Q1 1680 67 1683Q130 1684 198 1734Q245 1772 321 1777L560 1777Q636 1778 694 1727Q763 1673 839 1693Q861 1701 863 1730L863 1752Q858 1797 818 1797L45 1797Q4 1797 0 1757Z' /* 11/22 사용자 '밑에 네모 없애줘': 막대 아래 파란 띠까지 네모로 잘라 오던 것을 막대 아랫가장자리(둥근 모서리)에 맞춤 */
    ].join(' '));
    clip.append(hardware);
    mask.append(clip);
    stage.append(mask);
    const localize = window.I18N && window.I18N.lang && window.I18N.lang !== 'ko';
    const buttons = {};
    for (const [key,label,rect,textRect] of icons) {
      buttons[key] = button(label,rect,() => {
        if (key === 'start') oldStart.click();
        else {
          menu.hidden = true;
          oldStart.classList.remove('on');
          window.__homeGo(key);
        }
      });
      buttons[key].dataset.aeroAction = key;
      const originalLabel = home.querySelector('.hs-ic[data-hs="' + key + '"] .lb')?.textContent;
      const best = key === 'rank' && originalLabel === 'BEST';
      if (key === 'shelf') { /* 11/26 카메라 자리 → 내 보관함: 그림에서 카메라를 지우고 서랍장 아이콘과 이름표를 얹어요 */ const pic = layer('span','aero-caption',[690,648,156,150]); pic.setAttribute('aria-hidden','true'); pic.style.setProperty('background','url(img/home98a/shelf.png?v=1126) center/contain no-repeat','important'); pic.style.pointerEvents = 'none'; caption(translate(label),textRect); }
      else if (localize || best) caption(best ? 'BEST' : translate(label),textRect);
      if (best) buttons[key].setAttribute('aria-label','BEST');
    }
    /* 11/25 사용자: 홈에 슬라임 연구소·택배(에어로는 그림 위에 작은 아이콘으로) */
    for (const [key,label,rect,textRect] of [['slimelab-research','슬라임 연구소',[325,868,118,118],[296,988,170,50]]]) { /* 12/08 사용자: 택배·미스터리는 게임 안에만 */
      const b = button(label,rect,() => { menu.hidden = true; oldStart.classList.remove('on'); window.__homeGo(key); });
      b.dataset.aeroAction = key; b.classList.add('aero-pic'); b.style.setProperty('background-image','url(img/homeaero/' + key + '.png)','important');
      caption(translate(label),textRect);
    }
    menu.id = 'slime-home-menu';
    buttons.start.setAttribute('aria-controls',menu.id);
    buttons.start.setAttribute('aria-haspopup','true');
    const menuItems = [...menu.querySelectorAll('li[data-hs]')];
    function onMenuKey(event) {
      if (!active || menu.hidden) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        oldStart.click();
        buttons.start.focus();
        sync();
      } else if (event.target.matches('li[data-hs]') && ['Enter',' '].includes(event.key)) {
        event.preventDefault();
        event.target.click();
      }
    }
    home.addEventListener('keydown',onMenuKey);
    /* 11/19 검토: 에어로 홈에서도 마이룸에 들어가요(전엔 그림만 있고 못 눌렀어요). 그림 자리 위에 새 유리정원 방 그림을 올려요 */
    const roomPic = layer('span','aero-room-pic',[22,406,457,457]); /* 11/19 칸 아래 끝까지 덮어 옛 그림이 이름표 뒤로 비치지 않게 */
    roomPic.setAttribute('aria-hidden','true');
    /* 12/23 다른 스킨처럼 섬 그림이면 이름도 '마이 아일랜드', 누르면 섬으로(전엔 섬 그림인데 마이룸으로 갔어요). 마이룸은 메뉴에 */
    const roomName = '마이 아일랜드';
    const roomTag = layer('span','aero-room-tag',[22,797,330,66]);
    roomTag.setAttribute('aria-hidden','true');
    roomTag.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.8V20h13V9.8"/></svg><b></b>';
    roomTag.querySelector('b').textContent = translate(roomName);
    const room = button(roomName,[7,394,479,479],() => {
      menu.hidden = true;
      oldStart.classList.remove('on');
      window.__homeGo('island');
    });
    room.dataset.aeroAction = 'island';
    /* 12/23 '이어서 만지기': 바다 위 빈자리에 유리 카드 한 장(마지막에 연 장난감이 있을 때만) */
    const last = button('이어하기',[222,1074,420,124],() => { menu.hidden = true; oldStart.classList.remove('on'); window.__openLastToy?.(); });
    last.classList.add('aero-last'); last.hidden = true; last.dataset.aeroAction = 'last';
    last.innerHTML = '<span class="th"></span><b class="nm"></b><i class="go"></i>';
    /* 12/23 이번 주 대회 카드: 혼자면 가운데, '이어서 만지기'가 있으면 나란히 */
    const contest = button('이번 주 대회',[142,1074,580,124],() => {});
    contest.classList.add('aero-contest'); contest.hidden = true; contest.dataset.aeroAction = 'contest'; window.SlimeContest?.homeCard?.();
    window.__aeroLast = d => { last.hidden = !d; home.classList.toggle('aero-two',!!d); if (!d) return; const name = translate(d.name); last.setAttribute('aria-label',translate('이어하기') + ': ' + name); last.querySelector('.nm').textContent = name; last.querySelector('.th').style.setProperty('background-image','url("' + (d.cover || 'img/thumb/' + d.img + '.jpg?v=1223') + '")','important'); };
    /* 12/23 이번 주 대회 남은 날 딱지: 글자는 contest.js가 넣어요 */
    const dday = layer('span','aero-dday hs-dday',[372,1466,72,40]); dday.hidden = true; dday.setAttribute('aria-hidden','true');
    const jelly = layer('span','aero-notice',[567,1496,22,22]);
    jelly.setAttribute('aria-hidden','true');
    const muted = caption('×',[742,1513,32,32]);
    muted.classList.add('aero-muted');
    const play = button('재생',[289,259,101,108],() => commands.play.click());
    const pauseSymbol = caption('Ⅱ',[317,289,48,50]);
    pauseSymbol.classList.add('aero-pause');
    const commands = Object.fromEntries([...controls.querySelectorAll('[data-c]')].map(el=>[el.dataset.c,el]));
    button('정지',[391,259,104,108],()=>commands.stop.click());
    // Disc opens the normal radio panel. The third transport key restarts the selected track.
    button('크게 보기',[26,125,276,204],()=>commands.open.click());
    button(localize ? '다시 하기' : '처음부터',[497,259,103,108],() => {
      const radio = window.SlimeRadio;
      if (radio) radio.play(radio.state.on ? radio.state.idx : Number(song.value),{quiet:true});
    });
    button('이전',[602,259,100,108],()=>commands.prev.click());
    button('다음',[705,259,108,108],()=>commands.next.click());
    const kind = layer('select','aero-select aero-kind',[310,165,69,67]);
    kind.setAttribute('aria-label',translate('종류'));
    for (const item of oldKind.options) kind.add(new Option(item.text,item.value));
    const song = layer('select','aero-select aero-song',[379,165,269,68]);
    song.setAttribute('aria-label',translate('곡'));
    const name = layer('span','aero-value aero-track',[384,177,272,52]);
    const elapsed = layer('span','aero-value aero-elapsed',[651,225,146,33]);
    const progress = layer('div','aero-progress',[327,235,308,17]);
    const fill = document.createElement('i');
    progress.append(fill);
    // In the clean plate the clock glyph ends at x=716. Reserve its full area at every scale.
    const clock = layer('span','aero-value aero-clock',[729,1725,101,56]);
    let browsingKind = false;
    function selectKind(value) {
      oldKind.value = value;
      oldKind.dispatchEvent(new Event('change'));
    }
    kind.addEventListener('change',() => {
      selectKind(kind.value);
      browsingKind = false;
      copyOptions();
      browsingKind = Boolean(window.SlimeRadio?.state.on);
      if (browsingKind) {
        // Keep the channel list open on this genre while the old track keeps playing.
        song.add(new Option(translate('곡'),''),0);
        song.value = '';
      }
      showSelection();
    });
    song.addEventListener('change',() => {
      const value = song.value;
      if (!value) return;
      selectKind(kind.value);
      oldSong.value = value;
      oldSong.dispatchEvent(new Event('change'));
      browsingKind = false;
      song.dataset.signature = '';
      copyOptions();
      showSelection();
    });
    function copyOptions() {
      if (browsingKind) return;
      const signature = oldKind.value + ':' + oldSong.options.length;
      if (song.dataset.signature !== signature) {
        song.replaceChildren(...[...oldSong.options].map(item=>new Option(item.text,item.value)));
        song.dataset.signature = signature;
      }
      kind.value = oldKind.value;
      song.value = oldSong.value;
    }
    function write(el,text) {
      if (el.textContent !== text) el.textContent = text;
    }
    function showSelection() {
      write(name,song.selectedOptions[0]?.text || translate('버블껌 슈즈'));
    }
    let disposeWater,active=false,ready=false,wall=0;
    function sync() {
      if (!active) return;
      copyOptions();
      showSelection();
      const state = window.SlimeRadio?.state;
      const running = Boolean(state?.on && !state.paused);
      pauseSymbol.hidden = !running;
      play.setAttribute('aria-label',translate(running?'일시정지':'재생'));
      play.setAttribute('aria-pressed',String(running));
      const on = !!state?.on;
      const total = on ? state.total : 0;
      write(elapsed,on ? time(state.elapsed)+' / '+time(total) : '0:00');
      fill.style.width = (total ? Math.max(0,Math.min(100,state.elapsed/total*100)) : 0)+'%';
      const now = new Date();
      write(clock,String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'));
      jelly.hidden = home.querySelector('.hs-ic[data-hs="jelly"] .dot')?.hidden !== false;
      const soundOn = window.SlimeSound?.on() !== false;
      muted.hidden = soundOn;
      buttons.settings.setAttribute('aria-pressed',String(soundOn));
      buttons.start.setAttribute('aria-expanded',String(!menu.hidden));
    }
    /* 12/23 독일어·일본어·타밀어 등에서 이름표 글자가 양옆으로 잘렸어요 → 칸에 들어갈 만큼만 글자를 줄여요 */
    function fitCaptions() {
      const range = document.createRange();
      for (const e of stage.querySelectorAll('.aero-caption')) {
        if (!e.textContent || e.hidden) continue;
        e.style.removeProperty('font-size');
        range.selectNodeContents(e);
        const room = e.clientWidth - 4, need = range.getBoundingClientRect().width;
        if (room > 0 && need > room) e.style.setProperty('font-size',Math.max(5.6,parseFloat(getComputedStyle(e).fontSize)*room/need).toFixed(2)+'px','important');
      }
    }
    function measure() {
      if (!active) return;
      const box = home.getBoundingClientRect();
      const scale = Math.min(box.width/width,box.height/height);
      if (scale > 0) {
        stage.style.width = Math.round(width*scale)+'px';
        stage.style.height = Math.round(height*scale)+'px';
        fitCaptions();
      }
    }
    const resizer = new ResizeObserver(measure);
    resizer.observe(home);
    function update() {
      const wants = document.documentElement.classList.contains('skinaero');
      if (wants && !art.getAttribute('src')) art.src = 'img/aero/approved-home.webp';
      const next = wants && ready;
      scene.classList.toggle('aero-custom-wall',next && wall !== 0);
      if ((!next || wall) && disposeWater) { disposeWater(); disposeWater = null; }
      if (next === active) {
        if (active && !wall && !disposeWater) disposeWater = window.mountAeroOcean?.(stage);
        return;
      }
      active = next;
      stage.hidden = !active;
      for (const item of menuItems) {
        if (active) {
          item.tabIndex = 0;
          item.setAttribute('role','button');
        } else {
          item.removeAttribute('tabindex');
          item.removeAttribute('role');
        }
      }
      home.classList.toggle('aero-on',active);
      scene.classList.toggle('aero-on',active);
      if (active) {
        measure();
        if (!wall) disposeWater = window.mountAeroOcean?.(stage);
        sync();
      } else {
        disposeWater?.();
        disposeWater = null;
      }
    }
    art.onload = ()=>{ready=true;update()};
    home.prepend(stage);
    try { wall = Number(localStorage.getItem('slime-wallpaper')) || 0; } catch {}
    update();
    return {sync,update,wallChanged(index,background){
      wall=index;
      if (background) scene.style.setProperty('--aero-selected-wall',background);
      update();
    }};
  };
})();
