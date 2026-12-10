// 11/24 사용자: 바다를 도트로, 파도가 치게. 점 하나 = 세상 4칸. 파도가 모래로 밀려왔다 쓸려 나가고, 물마루가 바닷가로 들어와요.
(function () {
  const P = 4, C = (h) => { const n = parseInt(h.slice(1), 16); return 255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16; };
  const K = { deep: C('#63b7cf'), deep2: C('#6dbfd5'), mid: C('#7fcbdb'), shal: C('#9cdde2'), thin: C('#bdebe6'), foam: C('#ffffff'), foam2: C('#e2f7f3'), shade: C('#57a9c4'), glint: C('#a9e0e8'), wet: C('#dcbb85'), wet2: C('#e7ca96'), sand: C('#f4dca8'), sand2: C('#f9e6bd'), sand3: C('#ebce94') };
  window.SlimeSea = async function (coast, X0, Y0, size) {
    const N = Math.ceil(size / P), W1 = new Float32Array(N * N), W2 = new Float32Array(N * N);
    const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    const noise = (a, b) => { const i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, f = (t) => t * t * (3 - 2 * t), p = hash(i, j), q = hash(i + 1, j), r = hash(i, j + 1), s = hash(i + 1, j + 1), U = f(u), V = f(v); return p + (q - p) * U + (r - p) * V + (p - q - r + s) * U * V; };
    // The shipped Float32 distances are lossless. Validate the full geometry before reuse.
    let D;
    try {
      const response = await fetch('art/shore-v1.bin');
      const bytes = new Uint8Array(await response.arrayBuffer());
      const offset = bytes.indexOf(10) + 1;
      if (offset && bytes.length - offset === N * N * 4 &&
          new TextDecoder().decode(bytes.subarray(0, offset - 1)) === JSON.stringify([coast, X0, Y0, size])) {
        D = new Float32Array(bytes.slice(offset).buffer);
      }
    } catch { /* File URLs and custom terrains can build the same grid locally. */ }
    if (!D) {
      D = new Float32Array(N * N);
      const edges=coast.map(([x,y],i)=>{
        const end=coast[(i+1)%coast.length],vx=end[0]-x,vy=end[1]-y;
        return {x,y,vx,vy,length2:vx*vx+vy*vy};
      });
      function distance2(edge,x,y){
        const dx=x-edge.x,dy=y-edge.y;
        const t=Math.max(0,Math.min(1,(dx*edge.vx+dy*edge.vy)/edge.length2));
        const ex=dx-edge.vx*t,ey=dy-edge.vy*t;
        return ex*ex+ey*ey;
      }
      // Across a short row, distance to any edge changes by at most half the row width.
      // An edge farther than nearest + the row width at its centre cannot win anywhere in it.
      let deadline = performance.now() + 6;
      for(let r=0;r<N;r++){
        if (performance.now() >= deadline) {
          await new Promise(resolve => setTimeout(resolve, 0));
          deadline = performance.now() + 6;
        }
        const y=Y0+(r+.5)*P;
        const crossings=edges.filter(e=>(e.y>y)!==(e.y+e.vy>y))
          .map(e=>e.x+e.vx*(y-e.y)/e.vy).sort((a,b)=>a-b);
        let crossed=0;
        for(let start=0;start<N;start+=24){
          const end=Math.min(N,start+24),centre=X0+(start+end)*P/2;
          const distances=edges.map(e=>distance2(e,centre,y));
          const bound=Math.sqrt(Math.min(...distances))+(end-start)*P;
          const nearby=edges.filter((_,i)=>distances[i]<=bound*bound);
          for(let c=start;c<end;c++){
            const x=X0+(c+.5)*P,k=r*N+c;
            while(crossed<crossings.length && crossings[crossed]<=x)crossed++;
            let m=1e9;
            for(let i=0;i<nearby.length;i++)m=Math.min(m,distance2(nearby[i],x,y));
            D[k]=(crossed%2?-1:1)*Math.sqrt(m)+(noise(x/46,y/46)-.5)*20+(noise(x/17+9,y/17)-.5)*7;
          }
        }
      }
    }
    const waveReady = new Uint8Array(N * N);
    const buf = document.createElement('canvas'), bg = buf.getContext('2d'); let key = '', lastImg = null; // lastImg: 지금 buf에 들어 있는 바다 그림(새로 그릴 때마다 새 ImageData라 나중에 바뀌지 않아요)
    // 바다+젖은 모래를 (cx,cy)부터 w×h만큼 g에. t=초
    function draw(g, cx, cy, w, h, t) {
      const c0 = Math.max(0, Math.floor((cx - X0) / P)), r0 = Math.max(0, Math.floor((cy - Y0) / P)), c1 = Math.min(N, Math.ceil((cx + w - X0) / P) + 1), r1 = Math.min(N, Math.ceil((cy + h - Y0) / P) + 1), nw = c1 - c0, nh = r1 - r0; if (nw < 1 || nh < 1) return;
      const id = [c0, r0, nw, nh, t].join();
      if (id !== key) { key = id; if (buf.width !== nw || buf.height !== nh) { buf.width = nw; buf.height = nh; } const img = bg.createImageData(nw, nh), px = new Uint32Array(img.data.buffer);
        for (let r = r0, o = 0; r < r1; r++) for (let c = c0; c < c1; c++, o++) {
          const k = r * N + c, d = D[k]; if (d < -22) { px[o] = K.sand; continue; }
          if (d < 120 && !waveReady[k]) {
            const x = X0 + (c + .5) * P, y = Y0 + (r + .5) * P;
            W1[k] = noise(x / 90 + 40, y / 90) * 6.28 * 1.6;
            W2[k] = noise(x / 34 + 80, y / 34 + 5);
            waveReady[k] = 1;
          }
          const ph = W1[k], s = Math.sin(t * 1.15 + ph), f = -5 + s * 7.5 + (W2[k] - .5) * 5, back = Math.cos(t * 1.15 + ph) > 0; let v; // f = 지금 물이 닿는 선, back = 쓸려 나가는 중
          if (d < f) v = d < -15 + (W2[k] - .5) * 4 ? K.sand : d > f - 4 && back ? K.wet2 : K.wet;
          else if (d < f + 4.2) v = K.foam; else if (d < f + 8.5) v = back || W2[k] > .42 ? K.foam2 : K.thin; else if (d < f + 17) v = K.thin;
          else {
            v = d < 34 ? K.shal : d < 66 + (W2[k] - .5) * 14 ? K.mid : K.deep;
            if (d < 120) { // 바닷가로 밀려오는 물마루 두 줄
              const span = 46, q = (d + t * 8.5 + ph * 3.2 + 1000) % span, n = Math.floor((d + t * 8.5 + ph * 3.2 + 1000) / span), seg = Math.sin(W1[k] * 5.5 + n * 2.3) + (W2[k] - .5) * 1.1;
              if (seg > .12 && d > 15) { if (q < 4.2) v = d < 80 ? K.foam : K.foam2; else if (q < 8.4 && seg > .4) v = K.foam2; else if (q > span - 4.4) v = d < 34 ? K.mid : K.shade; }
            }
            if (d > 60) { // 먼바다 잔물결: 점 다섯 개짜리 ~ 무늬가 켜졌다 꺼졌다
              const gx = Math.floor(c / 15), gy = Math.floor(r / 8), z = hash(gx, gy), life = (t * .22 + z * 7) % 1, a = c - gx * 15 - 2 - Math.floor(hash(gy, gx) * 6) - Math.floor(life * 3), b = r - gy * 8 - 3;
              if (z > .3 && life < .62 && ((b === 0 && (a === 0 || a === 1 || a === 4 || a === 5)) || (b === 1 && (a === 2 || a === 3)))) v = life > .1 && life < .5 ? K.glint : K.deep2;
            }
          }
          px[o] = v;
        }
        bg.putImageData(img, 0, 0); lastImg = img; }
      g.imageSmoothingEnabled = false; g.drawImage(buf, X0 + c0 * P, Y0 + r0 * P, nw * P, nh * P);
    }
    // Keep one immutable canvas per mask. Rebuilds for season changes reuse the pixels.
    // 11/25 아이폰 웹뷰: 같은 가림막 캔버스를 다시 쓰면 앞에 그린 것까지 바뀌어요
    const maskOf = () => {
      const mask = document.createElement('canvas');
      mask.width = mask.height = N;
      return mask;
    };
    const edge = -180 /* 11/26 사용자 '해변 모래가 너무 짧아' -30 → -74, '더 더더 넓게' → -180(섬 바닷가를 바깥으로 키워서 풀밭은 그대로) */, rim = C('#8fbf73'), ochre = C('#c7a868');
    const masks = Array.from({length:3}, () => {
      const canvas = maskOf(), ctx = canvas.getContext('2d');
      const image = ctx.createImageData(N, N);
      return {canvas, ctx, image, pixels:new Uint32Array(image.data.buffer)};
    });
    const [grass, sand, fringe] = masks;
    let deadline = performance.now() + 6, c0 = N, c1 = -1, r0 = N, r1 = -1; // 땅(모래까지)이 있는 네모
    for (let r = 0; r < N; r++) {
      for (let k = r * N; k < (r + 1) * N; k++) {
        const d = D[k];
        if (d < -20) { const c = k - r * N; if (c < c0) c0 = c; if (c > c1) c1 = c; if (r < r0) r0 = r; if (r > r1) r1 = r; }
        if (d < edge) {
          grass.pixels[k] = 0xff000000;
          if (d >= edge - 3.6) fringe.pixels[k] = rim;
        } else if (d < -20) {
          sand.pixels[k] = d < edge + 3.5 ? ochre : hash(k, 3) > .955 ? K.sand3 : hash(k, 7) > .93 ? K.sand2 : K.sand;
        }
      }
      if (performance.now() >= deadline) {
        await new Promise(resolve => setTimeout(resolve, 0));
        deadline = performance.now() + 6;
      }
    }
    for (const mask of masks) {
      mask.ctx.putImageData(mask.image, 0, 0);
      mask.image = mask.pixels = null;
    }
    function land(paintGrass, flowers=true) {
      // 11/26 바다를 넓히면서: 땅 그림은 섬이 있는 네모만 만들어요(ox·oy = 그 네모의 시작점)
      const ox = Math.max(0, c0 - 2) * P, oy = Math.max(0, r0 - 2) * P;
      const cv = document.createElement('canvas'); cv.width = Math.max(4, Math.min(N, c1 + 3) * P - ox); cv.height = Math.max(4, Math.min(N, r1 + 3) * P - oy); cv.ox = ox; cv.oy = oy;
      const g = cv.getContext('2d');
      g.translate(-ox, -oy);
      g.imageSmoothingEnabled = false;
      paintGrass(g); g.imageSmoothingEnabled = false;
      g.globalCompositeOperation = 'destination-in'; g.drawImage(grass.canvas, 0, 0, N * P, N * P);
      g.globalCompositeOperation = 'destination-over'; g.drawImage(sand.canvas, 0, 0, N * P, N * P);
      g.globalCompositeOperation = 'source-over';
      // 잔디에 드문드문 작은 꽃, 모래에 조개(늘 같은 자리)
      const dot = (x, y, c, w, h) => { g.fillStyle = c; g.fillRect(x, y, w || 2, h || 2); };
      for (let r = 2; r < N - 4; r += 5) for (let c = 2; c < N - 4; c += 5) { const z = hash(c, r * 3 + 1), d = D[r * N + c], x = c * P, y = r * P, group = noise(c / 22, r / 22);
        if (flowers && d < edge - 14 && z < (group > .58 ? .3 : .025)) { const col = ['#ffffff', '#ffd3e4', '#ffb3cf', '#fff0a8'][Math.floor(hash(r, c) * 4)], ox = Math.floor(hash(c, 9 + r) * 12), oy = Math.floor(hash(r, 5 + c) * 12), X = x + ox, Y = y + oy; dot(X, Y + 6, '#2f7d2c', 2, 4); dot(X - 2, Y + 2, col); dot(X + 2, Y + 2, col); dot(X, Y, col); dot(X, Y + 4, col); dot(X, Y + 2, col === '#fff0a8' ? '#f0a24a' : '#f2c14e'); }
        else if (d > edge + 6 && d < -19 && z > .9) { const col = z > .95 ? '#ffc9cf' : '#fff4dc', ol = '#c98f8a'; dot(x, y, ol, 8, 6); dot(x + 2, y - 2, ol, 4, 2); dot(x + 2, y, col, 4, 4); } }
      g.globalAlpha = .55; g.drawImage(fringe.canvas, 0, 0, N * P, N * P); g.globalAlpha = 1;
      return cv;
    }
    return { draw, image: () => lastImg, land, dist: (x, y) => { const c = Math.floor((x - X0) / P), r = Math.floor((y - Y0) / P); return D[Math.max(0, Math.min(N - 1, r)) * N + Math.max(0, Math.min(N - 1, c))]; } };
  };
})();
