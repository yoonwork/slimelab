/* 11/28 집안 조작판을 섬처럼: 방향키는 그대로(controls.js가 걷기 처리), X 옷장 · Y 가구 옮기기 · A 앉기/일어나기 · B 달리기 */
(() => {
  'use strict';
  const pad = document.querySelector('#visits'), keys = pad && pad.querySelector('.direction-keys'), map = document.querySelector('#map');
  if (!pad || !keys) return;
  pad.classList.add('console');
  const mid = document.createElement('span'); mid.className = 'dmid'; keys.appendChild(mid);
  const box = document.createElement('div'); box.className = 'abxy'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '버튼');
  const mk = (cls, label, aria) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.setAttribute('aria-label', aria); return b; };
  const X = mk('px', 'X', '미니미 옷장'), Y = mk('py', 'Y', '가구 옮기기'), A = mk('pa', 'A', '앉기'), Bb = mk('pb', 'B', '달리기');
  const hint = document.createElement('small'); hint.className = 'ahint';
  box.append(X, Y, hint, A, Bb); pad.appendChild(box);
  const press = (b, fn) => {
    b.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); b.classList.add('down'); fn(); });
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => b.classList.remove('down'));
    b.addEventListener('click', e => { if (e.detail === 0) fn(); }); // 보이스오버·키보드
  };
  const click = sel => { const el = document.querySelector(sel); if (el) el.click(); };
  press(X, () => click('#room-wardrobe'));
  press(Y, () => click('#edit'));
  press(A, () => click('#seat-action'));          // 앉기/일어나기(가까운 의자·침대)
  press(Bb, () => window.RoomWalkInput?.run?.());  // 걷는 중에 누르면 뛰어요
  let previousStatus;
  const sync = () => {
    const {ready, mode, seat, moving, cell} = map.dataset;
    const status = [ready, mode, seat, moving, cell].join('/');
    if (status === previousStatus) return;
    previousStatus = status;
    hint.textContent = seat ? '일어나기' : '';
    A.setAttribute('aria-label', seat ? '일어나기' : '앉기');
    A.classList.toggle('available', ready === '1' && mode === 'walk' && (seat || (moving !== '1' && nearbyRestTarget(0,0))));
  };
  new MutationObserver(sync).observe(map, {attributes:true, attributeFilter:['data-ready','data-mode','data-seat','data-moving','data-cell']});
  sync();
})();
