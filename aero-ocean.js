/* Pixel swimmers on the Frutiger Aero home art. Coordinates use its native 863 × 1823 grid. */
(() => {
  'use strict';
  const installations = new WeakMap();
  const waterTop = 1174;
  const waterHeight = 255;
  const spriteWidth = 208;
  const spriteHeight = 128;
  const atlasUrl = new URL('img/aero/ocean-swimmers.png', document.currentScript.src).href;
  const swimmers = [
    { x: 168, y: 1227, amplitude: 42, period: 19.6, left: false, strokeRate: 8 },
    { x: 459, y: 1241, amplitude: 52, period: 25.4, left: true, strokeRate: 6.5 }
  ];

  // 11/19 클로드: 도는 순간 몸 전체를 얇게 누르지 않고 '돌아서는 자세'로 그려요.
  // 머리 쪽은 거의 그대로, 몸통·꼬리 쪽만 머리 뒤로 접혀 들어가요 → 정면에 가까운 둥근 실루엣(최소 폭 약 55%)으로 이어져요.
  // 그림 묶음에서 머리 위치: 흰동가리(0줄)는 오른쪽, 블루탱(1줄)은 왼쪽. split = 머리/몸통 나누는 x(칸 안 좌표)
  const poses = [{ headRight: true, left: 25, right: 186, split: 136, body: '#f7920a', line: '#3a1c0c', stripes: true }, { headRight: false, left: 14, right: 196, split: 92, body: '#0d9bfd', line: '#053c6e' }];
  // 뒤에 까는 몸 실루엣은 무늬 없이 몸 색 한 가지 + 테두리(흰동가리 줄무늬가 두 겹으로 보이지 않게)
  const shade = document.createElement('canvas'); shade.width = spriteWidth; shade.height = spriteHeight;
  const sctx = shade.getContext('2d'); sctx.imageSmoothingEnabled = false;
  function silhouette(atlas, sx, sy, pose, w, h, color) {
    sctx.globalCompositeOperation = 'source-over'; sctx.clearRect(0, 0, spriteWidth, spriteHeight);
    sctx.drawImage(atlas, sx + pose.left, sy, pose.right - pose.left, spriteHeight, 0, 0, w, h);
    sctx.globalCompositeOperation = 'source-in'; sctx.fillStyle = color; sctx.fillRect(0, 0, w, h);
    sctx.globalCompositeOperation = 'source-over';
    return shade;
  }
  function drawFish(ctx, atlas, fish, row, seconds) {
    const phase = seconds * 2 * Math.PI / fish.period;
    const facing = Math.cos(phase);
    const dx = fish.amplitude * Math.sin(phase) * (fish.left ? -1 : 1);
    const dy = 7 * Math.sin(phase * 2) + 2 * Math.sin(phase * 4);
    const column = Math.floor(seconds * fish.strokeRate) % 8;
    const sx = column * spriteWidth, sy = row * spriteHeight;
    const turn = 1 - Math.min(1, Math.abs(facing) * 3.2); // 0 = 옆모습, 1 = 뒤집히는 순간
    ctx.save();
    ctx.translate(Math.round(fish.x + dx + spriteWidth / 2), Math.round(fish.y + dy - waterTop));
    ctx.scale(facing < 0 ? -1 : 1, 1);
    if (turn <= 0) {
      ctx.drawImage(atlas, sx, sy, spriteWidth, spriteHeight, -spriteWidth / 2, 0, spriteWidth, spriteHeight);
      ctx.restore();
      return;
    }
    const pose = poses[row], t = turn * turn * (3 - 2 * turn); // 부드럽게
    const headW = pose.headRight ? pose.right - pose.split : pose.split - pose.left;
    const tailW = pose.headRight ? pose.split - pose.left : pose.right - pose.split;
    const hw = Math.round(headW * (1 - .26 * t));          // 머리: 74%까지
    const tw = Math.round(tailW * (1 - .68 * t));          // 몸통·꼬리: 32%까지 접힘
    const th = Math.round(spriteHeight * (1 - .14 * t));   // 뒤쪽은 조금 작게(멀어 보이게)
    const tuck = Math.round(tailW * .1 * t);                // 꼬리가 머리 뒤로 조금 겹쳐 숨음
    const total = hw + tw - tuck;
    const x0 = -Math.round(total / 2), ty = Math.round((spriteHeight - th) / 2);
    // 맨 뒤: 몸 전체를 접힌 폭으로 한 장 깔아 머리 자른 면이 곧은 선으로 보이지 않게(실제 몸 윤곽이 뒤를 둥글게 이어 줌)
    silhouette(atlas, sx, sy, pose, total, th, pose.line);
    for (const [ox, oy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) ctx.drawImage(shade, 0, 0, total, th, x0 + ox, ty + oy, total, th);
    silhouette(atlas, sx, sy, pose, total, th, pose.body);
    ctx.drawImage(shade, 0, 0, total, th, x0, ty, total, th);
    if (pose.headRight) {
      if (!(pose.stripes && t > .8)) ctx.drawImage(atlas, sx + pose.left, sy, tailW, spriteHeight, x0, ty, tw, th); // 꼬리(뒤). 흰동가리는 많이 돌면 줄무늬 꼬리 대신 몸 색 실루엣만
      ctx.drawImage(atlas, sx + pose.split, sy, headW, spriteHeight, x0 + tw - tuck, 0, hw, spriteHeight); // 머리(앞)
    } else {
      ctx.drawImage(atlas, sx + pose.split, sy, tailW, spriteHeight, x0 + hw - tuck, ty, tw, th);
      ctx.drawImage(atlas, sx + pose.left, sy, headW, spriteHeight, x0, 0, hw, spriteHeight);
    }
    ctx.restore();
  }

  function bubbleStamp(radius) {
    const stamp = document.createElement('canvas');
    const size = radius * 2 + 2;
    stamp.width = stamp.height = size;
    const ctx = stamp.getContext('2d');
    const center = size / 2;
    // Place facets individually on a pixel grid. Keep most of the centre transparent.
    for (let y = 0; y < size; y += 2) {
      for (let x = 0; x < size; x += 2) {
        const dx = (x + 1 - center) / radius;
        const dy = (y + 1 - center) / radius;
        const d = Math.hypot(dx, dy);
        if (d > 1) continue;
        if (d > .84) ctx.fillStyle = dx + dy < 0 ? '#d6fcff' : '#84dcf4';
        else if (Math.hypot(dx + .38, dy + .46) < .22) ctx.fillStyle = '#f6ffff';
        else if (dy > .45 && dx > 0) ctx.fillStyle = 'rgba(196,250,255,.47)';
        else ctx.fillStyle = 'rgba(108,205,248,.16)';
        ctx.fillRect(x, y, 2, 2);
      }
    }
    return stamp;
  }

  function mountAeroOcean(stage) {
    if (installations.has(stage)) return installations.get(stage);
    const canvas = document.createElement('canvas');
    canvas.className = 'aero-ocean-motion';
    canvas.width = 863;
    canvas.height = waterHeight;
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'absolute', left: '0', top: (waterTop / 1823 * 100) + '%',
      width: '100%', height: (waterHeight / 1823 * 100) + '%',
      pointerEvents: 'none', zIndex: '1', imageRendering: 'pixelated'
    });
    stage.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    if (!ctx) { canvas.remove(); return () => {}; }
    ctx.imageSmoothingEnabled = false;
    const bubbles = [
      { x: 412, at: 1219, rise: 12, stamp: bubbleStamp(22) },
      { x: 392, at: 1265, rise: 9, stamp: bubbleStamp(13) },
      { x: 424, at: 1305, rise: 13, stamp: bubbleStamp(10) }
    ];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const atlas = new Image();
    let raf = 0, elapsed = 0, lastTime = null, lastPaint = -100, visible = true, disposed = false;

    function paint(seconds) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      swimmers.forEach((fish, row) => drawFish(ctx, atlas, fish, row, seconds));
      for (const bubble of bubbles) {
        const bottom = 1390, span = 191;
        const distance = (bottom - bubble.at + seconds * bubble.rise) % span;
        const x = bubble.x + 5 * Math.sin(seconds * .7 + bubble.rise) - 5 * Math.sin(bubble.rise);
        ctx.globalAlpha = Math.min(1, distance / 15, (span - distance) / 17);
        ctx.drawImage(bubble.stamp, Math.round(x - bubble.stamp.width / 2),
          Math.round(bottom - distance - waterTop - bubble.stamp.height / 2));
      }
      ctx.globalAlpha = 1;
    }

    function step(now) {
      raf = 0;
      if (lastTime !== null) elapsed += Math.min(100, now - lastTime);
      lastTime = now;
      if (elapsed - lastPaint >= 1000 / 30) { paint(elapsed / 1000); lastPaint = elapsed; }
      raf = requestAnimationFrame(step);
    }

    function refresh() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; lastTime = null;
      if (disposed || !atlas.naturalWidth) return;
      paint(reduce.matches ? 0 : elapsed / 1000);
      if (!document.hidden && visible && !reduce.matches) raf = requestAnimationFrame(step);
    }

    const viewport = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
      visible = entries[0].isIntersecting;
      refresh();
    }) : null;
    viewport?.observe(stage);
    const detach = new MutationObserver(() => { if (!stage.isConnected) dispose(); });
    detach.observe(document.documentElement, { childList: true, subtree: true });

    function dispose() {
      if (disposed) return;
      disposed = true;
      if (raf) cancelAnimationFrame(raf);
      atlas.onload = null;
      detach.disconnect();
      viewport?.disconnect();
      document.removeEventListener('visibilitychange', refresh);
      reduce.removeEventListener('change', refresh);
      canvas.remove();
      installations.delete(stage);
    }
    installations.set(stage, dispose);
    document.addEventListener('visibilitychange', refresh);
    reduce.addEventListener('change', refresh);
    atlas.onload = refresh;
    atlas.src = atlasUrl;
    return dispose;
  }
  window.mountAeroOcean = mountAeroOcean;
})();
