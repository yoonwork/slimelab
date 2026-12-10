/*
 * 오브젝트 장난감 공통 시점 조작기.
 *
 * 사용법:
 *   const orbit = SlimeOrbitZoom.create({
 *     element: canvas,
 *     hitTest: event => 장난감에_닿았는지(event),
 *     onChange: () => { orbit.applyCamera(camera); wake(); }
 *   });
 *   // resize()가 기본 카메라를 놓은 직후 호출해 기본 구도를 기억시킵니다.
 *   orbit.captureCamera(camera, { x: 0, y: 0, z: 0 });
 *   orbit.applyCamera(camera);
 *   // 페이지 프레임에서 관성을 진행합니다. true면 시점이 바뀐 프레임입니다.
 *   orbit.update(dt);
 *
 * 공개 값/API: yaw, pitch, zoom, moving, update(dt), reset(), dispose(),
 * captureCamera(camera, target), applyCamera(camera). 배경 한 손 드래그는 자유 회전,
 * 배경 두 손가락은 0.7~2.2배 줌입니다. 장난감 위에서 시작한 손가락은 무시합니다.
 */
(function (root) {
  'use strict';

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const rotate = (v, axis, angle) => {
    const c = Math.cos(angle), s = Math.sin(angle), d = v.x * axis.x + v.y * axis.y + v.z * axis.z;
    return {
      x: v.x * c + (axis.y * v.z - axis.z * v.y) * s + axis.x * d * (1 - c),
      y: v.y * c + (axis.z * v.x - axis.x * v.z) * s + axis.y * d * (1 - c),
      z: v.z * c + (axis.x * v.y - axis.y * v.x) * s + axis.z * d * (1 - c)
    };
  };
  const unit = v => { const n = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / n, y: v.y / n, z: v.z / n }; };

  function create(options) {
    const el = options.element, hitTest = options.hitTest || (() => false), changed = options.onChange || (() => {});
    const minZoom = options.minZoom || .7, maxZoom = options.maxZoom || 2.2;
    const pointers = new Map();
    let yaw = options.yaw || 0, pitch = options.pitch || 0, zoom = options.zoom || 1;
    let vy = 0, vp = 0, pinching = false, pinchDistance = 0, pinchZoom = 1;
    let locked = !!options.fixed; // fixed: 벽에 붙은 장난감처럼 돌릴 수 없어요
    let top = false, keepLock = false, goal = null, roll = 0, rollGoal = 0; let base = null, lastTap = 0, lastTapX = 0, lastTapY = 0, disposed = false;

    const api = {
      get yaw() { return yaw; }, get pitch() { return pitch; }, get zoom() { return zoom; },
      get moving() { return !!goal || roll !== rollGoal || pointers.size > 0 || Math.abs(vy) > .01 || Math.abs(vp) > .01; },
      captureCamera(camera, target, up) {
        const t = target || { x: 0, y: 0, z: 0 };
        // resize 직전 시점이 뒤집혀 있었어도 기본 카메라의 위쪽을 다시 써서 회전이 겹쳐 쌓이지 않게 합니다.
        base = { camera, target: { x: t.x, y: t.y, z: t.z }, offset: { x: camera.position.x - t.x, y: camera.position.y - t.y, z: camera.position.z - t.z }, up: up || { x: 0, y: 1, z: 0 } };
        return api;
      },
      applyCamera(camera) {
        if (!base) return api; camera = camera || base.camera;
        const yAxis = { x: 0, y: 1, z: 0 }, oy = rotate(base.offset, yAxis, yaw), uy = rotate(base.up, yAxis, yaw);
        const right = unit({ x: uy.y * oy.z - uy.z * oy.y, y: uy.z * oy.x - uy.x * oy.z, z: uy.x * oy.y - uy.y * oy.x });
        const o = rotate(oy, right, pitch), u0 = rotate(uy, right, pitch), u = roll ? rotate(u0, unit(o), roll) : u0, t = base.target;
        camera.position.set(t.x + o.x / zoom, t.y + o.y / zoom, t.z + o.z / zoom);
        if (camera.up && camera.up.set) camera.up.set(u.x, u.y, u.z);
        camera.lookAt(t.x, t.y, t.z); camera.updateMatrixWorld();
        return api;
      },
      update(dt) {
        if (roll !== rollGoal) { roll += (rollGoal - roll) * (1 - Math.exp(-clamp(dt || 0, 0, .05) * 11)); if (Math.abs(rollGoal - roll) < .002) roll = rollGoal; changed(api); if (!goal) return true; }
        if (goal) { const k = 1 - Math.exp(-clamp(dt || 0, 0, .05) * 11); yaw += (goal.yaw - yaw) * k; pitch += (goal.pitch - pitch) * k; if (Math.abs(goal.yaw - yaw) + Math.abs(goal.pitch - pitch) < .002) { yaw = goal.yaw; pitch = goal.pitch; goal = null; } changed(api); return true; }
        if (pointers.size || (!vy && !vp)) return false;
        dt = clamp(dt || 0, 0, .05); yaw += vy * dt; pitch += vp * dt;
        const damp = Math.exp(-dt * 8); vy *= damp; vp *= damp;
        if (Math.abs(vy) < .01) vy = 0; if (Math.abs(vp) < .01) vp = 0;
        changed(api); return true;
      },
      reset() { if (top) setTop(false); if (front) { front = false; paintFront(); } goal = null; yaw = pitch = vy = vp = 0; roll = rollGoal = 0; paintRoll(); zoom = 1; pinching = false; changed(api); return api; },
      dispose() {
        if (disposed) return; disposed = true;
        el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('lostpointercapture', up);
        clearInterval(dodgeT); button.remove(); lockB.remove(); topB.remove(); rollB.remove(); frontB.remove(); removeEventListener('resize', fitButtons); pointers.clear();
      }
    };

    const button = document.createElement('button');
    // 12/07 '앱 안 글자 싫어': 시점 단추(FRONT·TOP·↺·⟳·자물쇠)를 글자 없는 도트 그림으로(12/06 링 색깔 정리에서 먼저 쓴 그림을 모든 3D 장난감에)
    const GLYPH = {
      front: ['.....1111.....', '...11111111...', '.111..11..111.', '11...1111...11', '11...1111...11', '.111..11..111.', '...11111111...', '.....1111.....'],
      top: ['....1111....', '..11111111..', '.111....111.', '.11......11.', '11...11...11', '11..1111..11', '11..1111..11', '11...11...11', '.11......11.', '.111....111.', '..11111111..', '....1111....'],
      reset: ['......11....', '......1111..', '..11....111.', '.1111....11.', '111111....11', '11........11', '11........11', '11........11', '.11......11.', '.111....111.', '..11111111..', '....1111....'],
      roll: ['111111111111', '1..........1', '1..........1', '1.........11', '1.........11', '1..........1', '1..........1', '111111111111'],
      lockOn: ['...111111...', '..11....11..', '..1......1..', '..1......1..', '..1......1..', '111111111111', '111111111111', '11111..11111', '11111..11111', '111111111111', '111111111111'],
      lockOff: ['...111111...', '..11....11..', '..1......1..', '..1.........', '..1.........', '111111111111', '111111111111', '11111..11111', '11111..11111', '111111111111', '111111111111'] };
    const glyph = (el, k) => { const rows = GLYPH[k]; let d = ''; rows.forEach((r, y) => [...r].forEach((v, x) => { if (v === '1') d += 'M' + x + ' ' + y + 'h1v1h-1z'; }));
      const w = rows[0].length, h = rows.length, n = Math.max(w, h) + 2; el.innerHTML = '<svg viewBox="' + (w - n) / 2 + ' ' + (h - n) / 2 + ' ' + n + ' ' + n + '" width="24" height="24" aria-hidden="true" focusable="false" style="display:block;margin:auto;shape-rendering:crispEdges;pointer-events:none"><path d="' + d + '" fill="currentColor"/></svg>'; };
    button.type = 'button'; button.className = 'orbit-reset'; glyph(button, 'reset'); button.setAttribute('aria-label', '시점 초기화');
    button.style.cssText = 'position:fixed;right:16px;bottom:calc(max(14px,env(safe-area-inset-bottom)) + 8px);z-index:6;width:38px;height:38px;padding:0;display:grid;place-items:center;border:3px solid #ae387e;border-radius:0;background:#fff;color:#85255f;box-shadow:inset 2px 2px #ffd1ea,inset -2px -2px #e86fb0,0 3px 0 #c795cb;font:900 21px/1 ui-monospace,monospace;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none';
    button.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); api.reset(); });
    // 시점 고정: 켜면 배경을 밀어도 장난감이 돌지 않아요
    const lockB = document.createElement('button'); lockB.type = 'button'; lockB.className = 'orbit-reset orbit-lock'; const paintLock = () => { if (window.AeroGameCoast) lockB.setAttribute('aria-pressed', String(locked)); glyph(lockB, locked ? 'lockOn' : 'lockOff'); lockB.setAttribute('aria-label', locked ? '시점 고정 풀기' : '시점 고정'); }; paintLock();
    lockB.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); if (top) return; locked = !locked; vy = vp = 0; pointers.clear(); pinching = false; paintLock(); });
    document.body.appendChild(button); lockB.style.cssText = button.style.cssText; lockB.style.bottom = 'calc(max(14px,env(safe-area-inset-bottom)) + 54px)'; lockB.style.fontSize = '16px'; document.body.appendChild(lockB); if (options.fixed) button.style.display = lockB.style.display = 'none';

    // 탑뷰: 누르면 바로 위에서 내려다보고 고정돼요. 다시 누르면 원래 시점으로 돌아와요
    const topB = document.createElement('button'); topB.type = 'button'; topB.className = 'orbit-reset orbit-top'; glyph(topB, 'top'); topB.setAttribute('aria-label', '위에서 보기'); topB.style.cssText = button.style.cssText; topB.style.bottom = 'calc(max(14px,env(safe-area-inset-bottom)) + 100px)'; topB.style.fontSize = '11px'; document.body.appendChild(topB); if (options.fixed) topB.style.display = 'none';
    function topPitch() { if (!base) return 0; const o = base.offset, yAxis = { x: 0, y: 1, z: 0 }, u = base.up, right = unit({ x: u.y * o.z - u.z * o.y, y: u.z * o.x - u.x * o.z, z: u.x * o.y - u.y * o.x }), a = Math.acos(clamp(o.y / Math.hypot(o.x, o.y, o.z), -1, 1)); return rotate(o, right, a).y >= rotate(o, right, -a).y ? a : -a; }
    function setTop(on) { if (window.AeroGameCoast) topB.setAttribute('aria-pressed', String(on)); if (on && front) { front = false; paintFront(); } top = on; vy = vp = 0; pointers.clear(); pinching = false; if (on) { keepLock = locked; locked = true; goal = { yaw: 0, pitch: topPitch() }; } else { locked = keepLock; goal = { yaw: 0, pitch: 0 }; } paintLock(); topB.style.background = on ? '#ff9fd0' : '#fff'; topB.style.color = on ? '#fff' : '#85255f'; changed(api); }
    topB.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); setTop(!top); });

    // 정면 보기(사용자 11/11): 누르면 눈높이에서 똑바로 봐요. 다시 누르면 원래 시점. 고정은 안 해서 그대로 돌려 볼 수 있어요
    let front = false; const frontB = document.createElement('button'); frontB.type = 'button'; frontB.className = 'orbit-reset orbit-front'; glyph(frontB, 'front'); frontB.setAttribute('aria-label', '정면에서 보기'); frontB.style.cssText = button.style.cssText; frontB.style.bottom = 'calc(max(14px,env(safe-area-inset-bottom)) + 192px)'; frontB.style.fontSize = '8px'; document.body.appendChild(frontB); if (options.fixed) frontB.style.display = 'none';
    function paintFront() { if (window.AeroGameCoast) frontB.setAttribute('aria-pressed', String(front)); frontB.style.background = front ? '#ff9fd0' : '#fff'; frontB.style.color = front ? '#fff' : '#85255f'; }
    function setFront(on) { if (on && top) setTop(false); front = on; vy = vp = 0; const tp = topPitch(); goal = { yaw: 0, pitch: on ? tp - (tp < 0 ? -1 : 1) * Math.PI / 2 * .97 : 0 }; paintFront(); changed(api); }
    frontB.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); setFront(!front); });

    // 가로 보기: 장난감 화면을 90도 돌려서 폰을 옆으로 눕혀 들고 놀 수 있어요
    const rollB = document.createElement('button'); rollB.type = 'button'; rollB.className = 'orbit-reset orbit-roll'; glyph(rollB, 'roll'); rollB.setAttribute('aria-label', '가로로 돌리기'); rollB.style.cssText = button.style.cssText; rollB.style.bottom = 'calc(max(14px,env(safe-area-inset-bottom)) + 146px)'; document.body.appendChild(rollB); if (options.fixed || options.noRoll) rollB.style.display = 'none';
    function paintRoll() { const on = rollGoal !== 0; if (window.AeroGameCoast) rollB.setAttribute('aria-pressed', String(on)); rollB.style.background = on ? '#ff9fd0' : '#fff'; rollB.style.color = on ? '#fff' : '#85255f'; }
    rollB.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); rollGoal = rollGoal ? 0 : -Math.PI / 2; paintRoll(); changed(api); });

    // 진짜 가로일 때: 돌리기 버튼은 필요 없고, 폰의 카메라 구멍을 피해 버튼을 안쪽으로 옮겨요
    // 11/19 아래 메뉴(재료 줄·색 칸·다음 버튼 등)와 겹치면 시점 버튼 줄 전체를 그 위로 올려요(슬랑이 껍질 줄·내 키보드 색 칸이 가려지던 것)
    let lift = 0;
    function fitButtons() { const land = innerWidth > innerHeight, side = land && innerHeight < 500 ? '64px' : '16px'; [button, lockB, topB, rollB, frontB].forEach(b => { b.style.right = side; }); const B = x => 'calc(max(14px,env(safe-area-inset-bottom)) + ' + (x + lift) + 'px)'; button.style.bottom = B(8); lockB.style.bottom = B(54); topB.style.bottom = B(100); rollB.style.bottom = B(146); frontB.style.bottom = B(land || options.noRoll ? 146 : 192); if (!options.fixed && !options.noRoll) rollB.style.display = land ? 'none' : 'grid'; if (land && (roll || rollGoal)) { roll = rollGoal = 0; paintRoll(); changed(api); } }
    function dodge() { if (disposed || options.fixed || document.hidden) return; try {
      const mine = [button, lockB, topB, rollB, frontB], H = innerHeight, br = button.getBoundingClientRect(); if (!br.width) return;
      const colL = br.left - 4, colR = br.right + 4, bottom0 = br.bottom + lift; let top = Infinity;
      document.querySelectorAll('button,input,select,.scroll,[role=button],#minebar').forEach(e => { if (mine.indexOf(e) >= 0 || e.closest('.bar,.over,.ko-confirm,dialog,[hidden]')) return; const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.top < H * .45 || r.top > H || r.right < colL || r.left > colR) return; const st = getComputedStyle(e); if (st.visibility === 'hidden' || +st.opacity < .05) return; top = Math.min(top, r.top); });
      let want = top === Infinity ? 0 : Math.max(0, Math.ceil(bottom0 - (top - 8))); const colH = (land() || options.noRoll ? 184 : 230); if (bottom0 - want - colH < 56) want = 0; // 너무 높아지면 그대로(화면 밖으로 나가지 않게)
      if (Math.abs(want - lift) > 1) { lift = want; fitButtons(); }
    } catch (e) {} }
    const land = () => innerWidth > innerHeight;
    const dodgeT = setInterval(dodge, 700); setTimeout(dodge, 120);
    addEventListener('resize', fitButtons); fitButtons();

    function beginPinch() {
      if (pointers.size < 2) { pinching = false; return; }
      const p = [...pointers.values()], dx = p[1].x - p[0].x, dy = p[1].y - p[0].y;
      pinchDistance = Math.max(8, Math.hypot(dx, dy)); pinchZoom = zoom; pinching = true; vy = vp = 0;
    }
    function down(e) {
      if (disposed || locked || e.button != null && e.button !== 0 || hitTest(e)) return;
      e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (err) {}
      const now = performance.now();
      if (now - lastTap < 320 && Math.hypot(e.clientX - lastTapX, e.clientY - lastTapY) < 28) { lastTap = 0; api.reset(); return; }
      lastTap = now; lastTapX = e.clientX; lastTapY = e.clientY;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp || now });
      vy = vp = 0; if (pointers.size === 2) beginPinch(); changed(api);
    }
    function move(e) {
      const p = pointers.get(e.pointerId); if (!p) return; e.preventDefault();
      const now = e.timeStamp || performance.now(), dx = e.clientX - p.x, dy = e.clientY - p.y, dt = Math.max(8, now - p.t) / 1000;
      p.x = e.clientX; p.y = e.clientY; p.t = now;
      if (pointers.size >= 2) {
        if (!pinching) beginPinch(); const a = [...pointers.values()], d = Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y);
        zoom = clamp(pinchZoom * d / pinchDistance, minZoom, maxZoom); vy = vp = 0;
      } else {
        yaw += dx * .006; pitch += dy * .006;
        vy = vy * .55 + dx * .006 / dt * .45; vp = vp * .55 + dy * .006 / dt * .45;
        vy = clamp(vy, -7, 7); vp = clamp(vp, -7, 7);
      }
      changed(api);
    }
    function up(e) {
      if (!pointers.has(e.pointerId)) return; pointers.delete(e.pointerId);
      if (pointers.size < 2) pinching = false; if (pointers.size === 1) { const p = [...pointers.values()][0]; p.t = e.timeStamp || performance.now(); }
      changed(api);
    }
    el.addEventListener('pointerdown', down, { passive: false }); el.addEventListener('pointermove', move, { passive: false });
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    return api;
  }

  root.SlimeOrbitZoom = { create };
})(window);
/* 11/16 사용자 '고칠 거 더': 3D 장난감 옆 버튼(FRONT·TOP·돌리기·잠금)도 스킨 색으로(아쿠아·클래식) */
(function () { var sk; try { sk = localStorage.getItem('slime-skin'); } catch (e) {} if (sk !== '98' && sk !== 'aqua') return;
  var st = document.createElement('style');
  st.textContent = sk === '98'
    ? '.orbit-reset{border:0!important;background:#c0c0c0!important;color:#000!important;box-shadow:inset -1px -1px #000,inset 1px 1px #fff,inset -2px -2px #808080,inset 2px 2px #dfdfdf!important}.orbit-reset[aria-pressed="true"]{box-shadow:inset 1px 1px #000,inset -1px -1px #fff,inset 2px 2px #808080!important}'
    : '.orbit-reset{border:1px solid #1d74b8!important;border-radius:10px!important;background:linear-gradient(180deg,#fff,#d9f1ff)!important;color:#0b4f8a!important;box-shadow:inset 0 1px #fff,0 2px 4px rgba(20,90,160,.25)!important}.orbit-reset[aria-pressed="true"]{background:linear-gradient(180deg,#7fd0ff,#3aa8ea)!important;color:#fff!important}';
  (document.head || document.documentElement).appendChild(st); })();
