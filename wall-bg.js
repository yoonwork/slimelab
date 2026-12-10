// 11/15 바탕화면 하나로: 홈에서 고른 바탕화면(slime-wallpaper)을 3D 장난감 뒤에도 깔아요.
// SlimeWall.list  : [이름, CSS 배경]
// SlimeWall.idx() : 고른 번호(없으면 0)
// SlimeWall.css(i): CSS 배경 문자열
// SlimeWall.canvas(size, tiles, done): 바탕화면을 정사각 캔버스에 그려 줘요(사진은 다 읽힌 뒤 done 한 번 더)
(function () {
  const SPARK = 'data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27120%27 height=%27120%27 shape-rendering=%27crispEdges%27%3E%3Cg fill=%27%23f5ecff%27%3E%3Crect x=%2718%27 y=%2716%27 width=%272%27 height=%272%27/%3E%3Crect x=%2790%27 y=%2734%27 width=%272%27 height=%272%27/%3E%3Crect x=%2754%27 y=%2788%27 width=%272%27 height=%272%27/%3E%3Cpath d=%27M100 90h2v3h3v2h-3v3h-2v-3h-3v-2h3z%27/%3E%3Cpath d=%27M30 60h2v3h3v2h-3v3h-2v-3h-3v-2h3z%27/%3E%3C/g%3E%3C/svg%3E';
  const list = [
    ['분홍 반짝이', '#fadbe8 url("' + SPARK + '") repeat'],
    ['분홍 구름', 'url(img/home/wall.jpg) 50% 0/cover no-repeat #e9b8f0'],
    ['도트 하늘', 'url(img/mk/home-sky.webp) 50% 50%/cover no-repeat #e9d9fb'],
    ['딸기 체크', 'repeating-linear-gradient(0deg,rgba(255,255,255,.45) 0 14px,transparent 14px 28px),repeating-linear-gradient(90deg,rgba(255,255,255,.45) 0 14px,transparent 14px 28px) #f7a8c9'],
    ['민트 바둑판', 'conic-gradient(#d8f3ea 25%,#bfe9dc 0 50%,#d8f3ea 0 75%,#bfe9dc 0) 0 0/36px 36px #cdeee3'],
    ['보라 반짝이', '#cdb3ee url("' + SPARK + '") repeat'],
  ];
  const idx = () => { try { const v = +localStorage.getItem('slime-wallpaper'); return v >= 0 && v < list.length ? v | 0 : 0; } catch (e) { return 0; } };
  const skinOf = () => { try { return localStorage.getItem('slime-skin') || 'pink'; } catch (e) { return 'pink'; } }, skin98 = () => skinOf() === '98', aqua = () => skinOf() === 'aqua';
  const AQ = 'radial-gradient(circle at 82% 18%,rgba(255,255,255,.6) 0 5%,rgba(255,255,255,.18) 5.6%,transparent 6.4%),radial-gradient(circle at 12% 64%,rgba(255,255,255,.55) 0 3.5%,rgba(255,255,255,.15) 4%,transparent 4.8%),radial-gradient(130% 90% at 50% 0%,#effaff 0%,#a6defc 42%,#45afe9 100%)';
  const css = i => { i = i == null ? idx() : i; return i === 0 && skin98() ? '#3a6ea5 url("' + SPARK + '") repeat' : i === 0 && aqua() ? AQ : list[i][1]; };
  // tiles: 캔버스 한 장에 무늬가 몇 칸 들어갈지(장난감마다 크기를 맞춰요)
  function canvas(size, tiles, done) {
    const i = idx(), c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), u = size / tiles;
    const img = (src, base, draw) => { g.fillStyle = base; g.fillRect(0, 0, size, size); const im = new Image(); im.onload = () => { draw(im); done && done(c); }; im.src = src; };
    if (i === 0 && aqua()) { const gr = g.createLinearGradient(0, 0, 0, size); gr.addColorStop(0, '#effaff'); gr.addColorStop(.45, '#a6defc'); gr.addColorStop(1, '#45afe9'); g.fillStyle = gr; g.fillRect(0, 0, size, size); for (let k = 0; k < 18; k++) { const x = (k * 137) % size, y = (k * 251) % size, r = u * (.12 + (k % 4) * .06); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(x - r * .35, y - r * .35, r * .25, 0, 7); g.fill(); } }
    else if (i === 0 || i === 5) img(SPARK, i ? '#cdb3ee' : skin98() ? '#3a6ea5' : '#fadbe8', im => { g.imageSmoothingEnabled = false; for (let y = 0; y < size; y += u) for (let x = 0; x < size; x += u) g.drawImage(im, x, y, u, u); });
    else if (i === 1 || i === 2) img(i === 1 ? 'img/home/wall.jpg' : 'img/mk/home-sky.webp', i === 1 ? '#e9b8f0' : '#e9d9fb', im => { const s = Math.max(size / im.width, size / im.height); g.drawImage(im, (size - im.width * s) / 2, (size - im.height * s) / 2, im.width * s, im.height * s); });
    else if (i === 3) { g.fillStyle = '#f7a8c9'; g.fillRect(0, 0, size, size); g.fillStyle = 'rgba(255,255,255,.45)'; for (let k = 0; k < tiles; k++) { g.fillRect(0, k * u, size, u / 2); g.fillRect(k * u, 0, u / 2, size); } }
    else { for (let y = 0; y < tiles; y++) for (let x = 0; x < tiles; x++) { g.fillStyle = (x + y) % 2 ? '#bfe9dc' : '#d8f3ea'; g.fillRect(x * u, y * u, u, u); } }
    done && done(c); return c;
  }
  window.SlimeWall = { list, idx, css, canvas, photo: () => idx() === 1 || idx() === 2 };
})();
