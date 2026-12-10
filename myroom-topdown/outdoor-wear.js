// 12/09 사용자 '집안옷도 외부옷으로 해주고': 섬에서 마지막으로 입은 겨울 털코트(island/art/me-winter)를 방에서도 입어요.
// 섬이 'slimelab.island.wear.v1' = {coat:'a'|'b'|'c'|null} 로 적어 두고, 여기선 읽기만 해요. 앉기·뛰기는 a(크림 털코트)만 그림이 있어요(a-sit, a-run).
(() => {
  const W = window.RoomWardrobe; if (!W) return;
  let coat = null, wear = {}; try { wear = JSON.parse(localStorage.getItem('slimelab.island.wear.v1') || 'null') || {}; coat = wear.coat; } catch (e) {}
  const season = ['spring', 'summer', 'autumn', 'winter'].includes(wear.season) ? wear.season : 'winter', old = !wear.season && coat === 'a'; // 12/10 계절 옷: 예전 기록({coat:'a'})은 겨울 a 그대로
  if (!['a', 'b', 'c'].includes(coat)) return;
  const pic = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  let stand = null, walk = null, run = null, sit = null, made = null, madeFrom = null;
  const M = '../island/art/me-' + season + '/' + coat;
  Promise.all([pic(M + '-stand.png'), pic(M + '-walk.png'), wear.run || old ? pic(M + '-run.png') : null, wear.sit || old ? pic(M + '-sit.png') : null]).then(([s, w, r, t]) => {
    if (!s || !w) return; stand = s; sit = t; made = null;
    if (r) { const q = document.createElement('canvas'); q.width = r.width; q.height = r.height; q.getContext('2d').drawImage(r, 0, 0); run = q; }
    const c = document.createElement('canvas'); c.width = w.width; c.height = w.height; c.getContext('2d').drawImage(w, 0, 0); walk = c;
    try { if (window.__room?.walker) window.__room.walker.wake?.(); } catch (e) {}
  });
  const atlas = W.atlas.bind(W), desc = Object.getOwnPropertyDescriptor(W, 'strides');
  W.atlas = (base) => {
    const from = atlas(base); if (!stand) return from;
    if (made && madeFrom === from) return made;
    const c = document.createElement('canvas'); c.width = 240; c.height = 300; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    g.drawImage(stand, 0, 0, 240, 100, 0, 0, 240, 100); g.drawImage(stand, 0, 0, 240, 100, 0, 100, 240, 100);   // 서기·걷기 중간
    if (sit) g.drawImage(sit, 0, 0, 240, 100, 0, 200, 240, 100); else if (from) g.drawImage(from, 0, 200, 240, 100, 0, 200, 240, 100);   // 앉기: 털코트 앉은 그림(없으면 원래 옷)
    made = c; madeFrom = from; return c;
  };
  Object.defineProperty(W, 'runStrides', { configurable: true, get() { return run; } });
  Object.defineProperty(W, 'strides', { configurable: true, get() { return walk || (desc && desc.get ? desc.get.call(W) : null); } });
})();
