// 11/24 사용자: 바다에 물고기가 다니고, 낚시하고, 수영복(점프수트)을 입으면 수영해요. 그림은 지피티(art/fish-*.webp).
(function () {
  const FISH = [ // [파일, 이름, 나오는 정도, 크기]
    ['sardine', '은정어리', 26, 22], ['heart', '하트꼬리 물고기', 20, 22], ['stripe', '줄무늬 레몬고기', 18, 22], ['ribbon', '민트고기', 14, 23],
    ['puffer', '동글 복어', 9, 22], ['octopus', '아기 문어', 7, 22], ['jelly', '라일락 해파리', 5, 22], ['gold', '왕관 황금고기', 1, 24],
    // 11/24 사용자: 물고기 더 많이. 다섯째 값 = 나오는 때(밤·낮, 실제 시각)
    ['mackerel', '고등어', 20, 24], ['koi', '꼬리치마 금붕어', 14, 22], ['shrimp', '새우', 14, 18], ['crab', '꽃게', 12, 20], ['star', '불가사리', 10, 18], ['angel', '파랑 줄무늬고기', 10, 22], ['flat', '점박이 가자미', 9, 22], ['box', '노랑 상자복어', 7, 20],
    ['horse', '보라 해마', 5, 16, 'day'], ['rainbow', '무지개 물고기', 4, 23, 'day'], ['turtle', '아기 거북', 4, 25, 'day'], ['manta', '별무늬 가오리', 3, 28, 'night'], ['dolphin', '아기 돌고래', 2, 32, 'day'], ['whale', '아기 고래', 1, 34], ['fairy', '분홍 바다요정', 1, 20, 'night'], ['pearl', '진주 조개', 1, 20, 'night']];
  const hour = () => (window.__islandNow ? new Date(window.__islandNow) : new Date()).getHours(), open = (f) => !f[4] || (f[4] === 'night') === (hour() >= 19 || hour() < 6);
  const KEY = 'slimelab.island.fish.v1', LOOK = 'slimelab.minimi.look.v2', SUIT = 7, BACK = 'slimelab.island.clothes.v1';
  const read = (k) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
  const art = {}, pic = (n) => art[n] || (art[n] = Object.assign(new Image(), { src: 'art/fish-' + n + '.webp' }));
  FISH.forEach((f) => pic(f[0])); ['rod', 'bobber', 'splash', 'ripple'].forEach(pic);
  const look = () => (read(LOOK) || {}).look || {};
  const suited = () => look().outfit === SUIT;
  function wear(on, now) { // 수영복 입기 / 원래 옷으로. now=지금 보이는 차림(예전 저장에서 온 것 포함)
    const l = Object.assign({}, now || {}, look());
    if (on) { if (l.outfit !== SUIT) write(BACK, { outfit: Number.isInteger(l.outfit) ? l.outfit : 0, look: l }); l.outfit = SUIT; } else { const b = read(BACK); l.outfit = b && Number.isInteger(b.outfit) && b.outfit !== SUIT ? b.outfit : 0; }
    return write(LOOK, { version: 2, look: l });
  }
  const caught = () => read(KEY) || {};
  function roll(rod) { // 좋은 낚싯대일수록 귀한 물고기가 더 잘 나와요
    const k = { rod2: 1.8, rod3: 4 }[rod] || 1, w = (f) => open(f) ? f[2] * (f[2] <= 5 ? k : 1) : 0; let n = Math.random() * FISH.reduce((a, f) => a + w(f), 0); for (const f of FISH) { n -= w(f); if (n < 0) return f; } return FISH[0]; }
  function keep(f) { const c = caught(), first = !c[f[0]]; c[f[0]] = (Number(c[f[0]]) || 0) + 1; write(KEY, c); return { first, n: c[f[0]] }; }
  // 바닷가를 따라 헤엄치는 물고기들(시간만으로 정해지는 길이라 가볍고 끊기지 않아요)
  function school(coast) {
    const seg = [], len = coast.map((p, i) => Math.hypot(coast[(i + 1) % coast.length][0] - p[0], coast[(i + 1) % coast.length][1] - p[1])), total = len.reduce((a, b) => a + b, 0);
    const cx = coast.reduce((a, p) => a + p[0] / coast.length, 0), cy = coast.reduce((a, p) => a + p[1] / coast.length, 0);
    const at = (u, off) => { u = ((u % total) + total) % total; let i = 0; while (u > len[i]) u -= len[i++]; const a = coast[i], b = coast[(i + 1) % coast.length], k = u / len[i], px = a[0] + (b[0] - a[0]) * k, py = a[1] + (b[1] - a[1]) * k, d = Math.hypot(px - cx, py - cy) || 1; return [px + (px - cx) / d * off, py + (py - cy) / d * off]; };
    const list = Array.from({ length: 44 }, (_, i) => { const f = FISH[[0, 8, 0, 1, 9, 2, 13, 3, 1, 4, 5, 6, 8, 17, 2, 3, 7, 0, 10, 18, 12, 1, 15, 9, 8, 20, 13, 2][i % 28]]; return { f, u: total * ((i * .618) % 1), dir: i % 2 ? 1 : -1, v: ['jelly', 'octopus'].includes(f[0]) ? 4 : 9 + (i * 7) % 9, off: 46 + (i * 29) % 74, ph: i * 1.7 }; });
    return function draw(g, x, y, w, h, t) {
      for (const s of list) {
        const u = s.u + s.dir * (s.v * t + Math.sin(t * .7 + s.ph) * 10), off = s.off + Math.sin(t * .45 + s.ph) * 14, [px, py] = at(u, off);
        if (px < x - 30 || px > x + w + 30 || py < y - 30 || py > y + h + 30) continue;
        const im = pic(s.f[0]); if (!im.naturalWidth) continue;
        const [qx] = at(u + s.dir * 4, off), right = qx > px, k = s.f[3] / im.naturalWidth, W = s.f[3], H = Math.round(im.naturalHeight * k), still = s.f[0] === 'jelly' || s.f[0] === 'octopus', yy = Math.round(py + Math.sin(t * 2.4 + s.ph) * 1.4);
        g.save(); g.globalAlpha = .3; g.fillStyle = '#2d7d99'; g.beginPath(); g.ellipse(Math.round(px), yy + H * .62, W * .36, 2.4, 0, 0, 7); g.fill();
        g.globalAlpha = .86; g.imageSmoothingEnabled = true; g.translate(Math.round(px), yy); if (right && !still) g.scale(-1, 1); g.drawImage(im, -W / 2, -H / 2, W, H); g.restore();
      }
    };
  }
  window.SlimeBeach = { FISH, pic, suited, wear, caught, roll, keep, school, total: FISH.length };
})();
