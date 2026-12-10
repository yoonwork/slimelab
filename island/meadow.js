// 12/07 사용자 "진짜 에셋으로 꾸며야지", "같은 나무로", "오브젝트 하나하나로":
// 아스트라가 만든 낱개 그림(art/places/meadow)과 섬에 원래 있던 나무를 집 둘레에 하나씩 놓아요.
// 바닥에 붙는 것(풀무늬·그늘·흙길·연못)은 바닥에, 서 있는 것(나무·덤불·꽃)은 사람·건물과 앞뒤를 맞춰 그려요.
// 자리 = meadow-data.js (집 왼쪽 위가 (204,45)일 때 섬 좌표). 집을 옮기면 같이 따라가요.
(() => {
  const D = window.MEADOW_DATA; if (!D) return;
  const HX = 204, HY = 45;
  let api = null, pics = null, cache = null, at = 0;
  // 12/07 사용자 '겨울인데': 겨울(눈 오는 계절)엔 같은 자리에 눈 쌓인 겨울판(win-*) 그림을 써요. 없으면 가을 그림 그대로.
  const winter = () => { try { return /^(winter)$/.test(IslandSeason.current().name); } catch (e) { return false; } };
  const winName = (n) => /^tree-aut-/.test(n) ? n.replace('tree-aut-', 'tree-win-') : /^aut-/.test(n) ? n.replace(/^aut-/, 'win-') : /^gd-/.test(n) ? n.replace(/^gd-/, 'gdw-') : ''; // gd-* 쉬는 정원·소풍 자리 → gdw-*
  let wpics = null;
  const pic = (i) => { const w = wpics && winter() && wpics[i]; return w && w.naturalWidth ? w : pics[i]; };
  const isTree = (i) => /^(game-01-|tree-|neon-tree-)/.test(D.names[i]);
  const isGreen = (i) => /^(game-|tree|bush|grass|floor|shade|reed|hydr|fern|moss)/.test(D.names[i]);
  function off() { const h = api && api.buildings.find((b) => b.id === 'house'); return h ? [h.x - HX, h.y - HY] : [0, 0]; }
  // 서 있는 것이 건물·고칠 곳·놓은 물건·길 위에 겹치면 빼요
  function boxes() {
    const out = []; for (const b of api.buildings) out.push([b.x - 6, b.y - 4, b.x + b.w + 6, b.y + b.h + 14]);
    try { const inf = window.IslandRepair && IslandRepair.info(); if (inf) for (const s of inf.spots) if (s.B) out.push([s.B[0] - 8, s.B[1] - 6, s.B[0] + s.B[2] + 8, s.B[1] + s.B[3] + 16]); } catch (e) {}
    return out;
  }
  function list() {
    const now = performance.now(); if (cache && now - at < 700) return cache; at = now;
    const [dx, dy] = off(), bx = boxes(), flat = [], up = [], cells = new Set(), solid = new Set();
    for (const it of D.items) {
      const [n, x0, y0, w, flip, stand, back] = it, x = x0 + dx, y = y0 + dy, c = Math.floor(x / 32), r = Math.floor((y - 6) / 32);
      const o = { n, x, y, w, flip, up: !!stand };
      if (!stand) { flat.push(o); continue; }
      if (!back && bx.some((b) => x > b[0] && x < b[2] && y > b[1] && y < b[3])) continue; // back=1: 집 바로 뒤 나무·벽 밑 덤불은 집 칸 안이어도 그려요
      if (window.SlimeDecor && SlimeDecor.at(c, r) >= 0) continue;
      if (window.IslandRepair && IslandRepair.onPath && IslandRepair.onPath(c, r)) continue;
      if (!back && api.onGround && !api.onGround(c, r)) continue;
      up.push(o); cells.add(c + ',' + r);
      if (isTree(n) && !back) solid.add(c + ',' + r);
    }
    return (cache = { flat, up, cells, solid, area: area(dx, dy) });
  }
  function area(dx, dy) { let a = [1e9, 1e9, -1e9, -1e9]; for (const it of D.items) { a[0] = Math.min(a[0], it[1]); a[1] = Math.min(a[1], it[2]); a[2] = Math.max(a[2], it[1]); a[3] = Math.max(a[3], it[2]); } return [a[0] + dx, a[1] + dy, a[2] + dx, a[3] + dy]; }
  function put(g, o) {
    let im = pic(o.n); if (!im || !im.naturalWidth) return;
    if (api.tint && isGreen(o.n)) { const nm = D.names[o.n]; if (/^game-01-/.test(nm)) im = api.treeTint(im) || im; else if (!o.up) im = api.tint(im) || im; } // 바닥 무늬만 풀밭 계절 색, 새 나무·덤불은 아스트라 색 그대로(밝은 연두)
    const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, w = o.w, h = w * ih / iw;
    if (o.flip) { g.save(); g.translate(o.x, 0); g.scale(-1, 1); g.drawImage(im, -w / 2, o.y - h, w, h); g.restore(); }
    else g.drawImage(im, o.x - w / 2, o.y - h, w, h);
  }
  function see(vb, o, m) { if (!vb) return true; const [vw, vh] = api.view(); return o.x > vb[0] - m && o.x < vb[0] + vw + m && o.y > vb[1] - 20 && o.y < vb[1] + vh + m * 2; }
  function ground(g, vb) { if (!api || !pics) return; const L = list(); g.save(); g.imageSmoothingEnabled = false; for (const o of L.flat) if (see(vb, o, 140)) put(g, o); g.restore(); }
  function things(vb) { if (!api || !pics) return []; const out = []; for (const o of list().up) if (see(vb, o, 140)) out.push({ kind: 'meadow', z: o.y, o }); return out; }
  function paint(g, q) { g.imageSmoothingEnabled = false; put(g, q.o); }
  function mount(a) {
    api = a;
    pics = D.names.map((n) => Object.assign(new Image(), { src: 'art/places/meadow/' + n + '.webp', onload: () => { try { api.draw(); } catch (e) {} } }));
    if (winter()) wpics = D.names.map((n) => { const w = winName(n); return w ? Object.assign(new Image(), { src: 'art/places/meadow/' + w + '.webp', onload: () => { try { api.draw(); } catch (e) {} }, onerror: () => {} }) : null; });
    const g0 = SlimeDecor.ground;
    SlimeDecor.ground = function (g, vb) { try { ground(g, vb); } catch (e) { console.warn('meadow ground', e); } return g0.apply(this, arguments); };
  }
  window.IslandMeadow = {
    mount, things, paint, relayout: () => { cache = null; }, debug: () => ({ off: off(), boxes: boxes(), up: list().up.length }),
    // 이 둘레엔 섬의 아무렇게 난 나무·돌을 두지 않아요(같은 자리 겹침 방지)
    covers: (c, r) => { if (!api) return false; const a = list().area, x = c * 32 + 16, y = r * 32 + 26; return x > a[0] && x < a[2] && y > a[1] && y < a[3]; },
    blocks: (c, r) => !!(api && pics && list().solid.has(c + ',' + r)),
  };
})();
