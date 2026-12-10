// 11/24 사용자: 방 넓히기(다섯 번까지, 한 번에 한 칸 테두리). 저장 slimelab.house.grow.v1 = {n}. 옆방은 넓히지 않아요.
// 방 그림은 바닥·벽의 오른쪽/아래쪽 한 부분을 거울처럼 이어 붙여서 늘려요(이음새 없이). 가구 자리는 그대로예요.
(function () {
  if (window.inShopRoom || window.ROOM_SUB) return;
  let n = 0; try { n = Math.max(0, Math.min(5, Number((JSON.parse(localStorage.getItem('slimelab.house.grow.v1') || 'null') || {}).n) || 0)) | 0; } catch (e) {}
  if (!n) return;
  const key = Object.keys(window.ROOMS)[0], R = window.ROOMS[key], f = R.geo.floor, s = n * 26, frontX = f.left + f.width / 2;
  const G = window.RoomGrow = { n, s, frontX, cols: Math.round(s / (f.width / 56)), rows: Math.round(s / (f.height / 56)) };
  window.ROOMS[key] = { ...R, geo: { ...R.geo, floor: { ...f, width: f.width + s, height: f.height + s } } };
  G.image = (img) => {
    const S = img.naturalWidth / 384, add = Math.round(s * S), W = img.naturalWidth, c = document.createElement('canvas'); c.width = c.height = W + add; const g = c.getContext('2d');
    const stretch = (src, sw, sh, split, horiz) => { // split 바로 앞 add/2 만큼을 거울+그대로 이어 붙이기
      const o = document.createElement('canvas'); o.width = horiz ? sw + add : sw; o.height = horiz ? sh : sh + add; const q = o.getContext('2d'), p1 = Math.floor(add / 2), p2 = add - p1;
      const part = (from, len, to, flip) => { q.save(); if (horiz) { q.translate(flip ? to + len : to, 0); if (flip) q.scale(-1, 1); q.drawImage(src, from, 0, len, sh, 0, 0, len, sh); } else { q.translate(0, flip ? to + len : to); if (flip) q.scale(1, -1); q.drawImage(src, 0, from, sw, len, 0, 0, sw, len); } q.restore(); };
      part(0, split, 0, false); part(split - p1, p1, split, true); part(split - p2, p2, split + p1, false); part(split, (horiz ? sw : sh) - split, split + add, false); return o;
    };
    const x = Math.round((f.left + f.width - 14) * S), y = Math.round((f.top + f.height - 34) * S);
    g.drawImage(stretch(stretch(img, W, W, x, true), W + add, W, y, false), 0, 0); c.naturalWidth = c.naturalHeight = W + add; c.dataset.key = img.dataset.key || ''; return c;
  };
})();
