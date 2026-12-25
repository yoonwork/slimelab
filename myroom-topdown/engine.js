if (window.roomPackGated) throw new Error('room pack'); // 12/15 아이폰: 테마 그림을 아직 안 받아 받기 화면을 띄웠으면 방을 그리지도 저장하지도 않아요
// 14×14 정면 탑다운 방 엔진(핑크룸-자유배치 room.js·layout.js를 바탕으로 방향 전환·보관함·본앱 ID를 더했어요).
// 저장: slimelab.topdown.<방>.v2 = {version:2, items:{id:{dx,dy,turn,stored}}}
// 본앱 아이소 방 저장(slime-myroom-*, slime-lab.furniture-preview.*)과 시험방 저장은 읽기만 하고 덮어쓰지 않아요.
const params = new URLSearchParams(location.search);
const roomKey = Object.hasOwn(ROOMS, params.get('room')) ? params.get('room') : Object.keys(ROOMS)[0];
const R = ROOMS[roomKey], design = R.geo, config = R.items;
prepareSeatViews(config);
document.documentElement.dataset.room = roomKey;
document.title = '마이룸 · SLIME LAB';
document.querySelector('h1').textContent = window.ROOM_NAME || '마이룸';
const canvas = document.querySelector('#map'), ctx = canvas.getContext('2d');
const hint = document.querySelector('#hint'), picker = document.querySelector('#items'), bagGrid = document.querySelector('#bagGrid');
// Game coordinates always span 384 units. A retina phone draws directly into
// its physical pixels; resizing this backing surface must never move furniture.
const worldWidth = 384 + (window.RoomGrow?.s || 0); // 11/24 방 넓히기(room-size.js)
let renderScale = canvas.width / worldWidth;
function resizeBackingStore() {
  const cssWidth = canvas.getBoundingClientRect().width;
  if (!cssWidth) return;
  const pixels = Math.min(1536, Math.max(1, Math.round(cssWidth * (devicePixelRatio || 1))));
  if (canvas.width === pixels && canvas.height === pixels) return;
  canvas.width = canvas.height = pixels;
  renderScale = pixels / worldWidth;
  wake();
}
function sampleArt(image, worldSize) {
  ctx.imageSmoothingEnabled = image.naturalWidth > worldSize * renderScale + 0.5;
}
const art = {}, cols = 56 + (window.RoomGrow?.cols || 0), rows = 56 + (window.RoomGrow?.rows || 0);
const floor = design.floor, floorRight = floor.left + floor.width, floorBottom = floor.top + floor.height;
const stepX = floor.width / cols, stepY = floor.height / rows;
const gridX = x => Math.floor((x - floor.left) / stepX), gridY = y => Math.floor((y - floor.top) / stepY);
const worldX = c => floor.left + (c + .5) * stepX, worldY = r => floor.top + (r + .5) * stepY;
const ids = Object.keys(config);
const legacyEdition = {pink:'floral-v1', classic:'classic-default-v1', aqua:'aqua-default-v1', aero:'aero-default-v1', cozy:'cozy-default-v1'}[roomKey];
const layerOf = id => config[id].layer || 'floor';
const supportedBy = new Map();
for (const id of ids) {
  const host = config[id].surfaceOf;
  if (host) supportedBy.set(host, [...(supportedBy.get(host) || []), id]);
}
const WALL_ZONE = [floor.left, 2, floorRight, floor.top - 1];

// ---------- 배치 상태 ----------
const HOME = id => ({dx: 0, dy: 0, turn: config[id].views ? 0 : false, stored: Boolean(config[id].stored)});
const snapX = v => Math.round(Math.round(v / stepX) * stepX) || 0;
const snapY = v => Math.round(Math.round(v / stepY) * stepY) || 0;
const same = (a, b) => a.dx === b.dx && a.dy === b.dy && a.turn === b.turn && a.stored === b.stored;
const overlaps = (a, b) => a[0] < b[2] && a[1] < b[3] && a[2] > b[0] && a[3] > b[1];
const inside = (a, b) => a[0] >= b[0] && a[1] >= b[1] && a[2] <= b[2] && a[3] <= b[3];
const geom = {}; // id → {box, foot, zone} (집 자리, 뒤집기 전)
const mirror = (r, cx) => [2 * cx - r[2], r[1], 2 * cx - r[0], r[3]];
function rects(id, p) {
  const g = geom[id], cx = config[id].x;
  const f = p.turn && !config[id].views ? mirror(g.foot, cx) : g.foot, b = p.turn && !config[id].views ? mirror(g.box, cx) : g.box;
  return {foot: [f[0] + p.dx, f[1] + p.dy, f[2] + p.dx, f[3] + p.dy], box: [b[0] + p.dx, b[1] + p.dy, b[2] + p.dx, b[3] + p.dy]};
}
const FIXED = [[0, -250, worldWidth, design.frontWall ?? floor.top]];
function fits(id, p, all) {
  if (p.stored) return true;
  const {foot, box} = rects(id, p);
  if (!inside(box, geom[id].zone)) return false;
  const host = config[id].surfaceOf;
  if (host) {
    const mount = all[host], top = config[host]?.surface;
    if (!mount || mount.stored || !top) return false;
    const [from, to] = config[id].supportSpan || [0, 1];
    const width = box[2] - box[0];
    if (box[0] + from * width < top[0] + mount.dx || box[0] + to * width > top[2] + mount.dx ||
        box[3] < top[1] + mount.dy || box[3] > top[3] + mount.dy) return false;
  }
  // 원래 방에 그려진 그대로(집 자리)끼리는 겹쳐도 돼요(책상 밑 의자 등). 옮긴 가구는 겹치면 안 돼요.
  const atHome = !config[id].borrowed && same(p, HOME(id));
  if (layerOf(id) === 'floor' && !atHome && FIXED.some(o => overlaps(foot, o))) return false;
  for (const o of ids) {
    if (o === id || layerOf(o) !== layerOf(id) || all[o].stored) continue;
    if (atHome && !config[o].borrowed && same(all[o], HOME(o))) continue;
    if (overlaps(foot, rects(o, all[o]).foot)) return false;
  }
  return true;
}
const saveKey = window.ROOM_SAVE_KEY || 'slimelab.topdown.' + roomKey + '.v2';
let storage; try { storage = window.localStorage; } catch {}
const bearId = 'gift:teddy', bearKey = saveKey + '.gift.teddy';
const bearButton = document.querySelector('#room-bear');
function registerBear() {
  if (config[bearId]) return;
  const [name, w, category, iw, ih] = SlimeHome.T['p-11'];
  config[bearId] = {name, w, category, size:[iw, ih], x:192, y:240, product:bearId,
    img:'../island/art/shop/p-11.webp', stored:true, turnable:true};
  ids.push(bearId);
}
try { if (storage?.getItem(bearKey) === '1') registerBear(); } catch {}

function adHost() { try { return parent !== window ? parent : null; } catch (e) { return null; } }
function adOK() { const P = adHost(); try { return !!P && ((P.SlimePremium && P.SlimePremium.active) || (P.slimeGiftAd && P.slimeAdsAvailable && P.slimeAdsAvailable())); } catch (e) { return false; } }
async function adGet() { const P = adHost(); if (!P) return 'none'; try { if (P.SlimePremium && P.SlimePremium.active) return 'open'; return P.slimeGiftAd ? await P.slimeGiftAd() : 'none'; } catch (e) { return 'none'; } }
let adBusy = false, roomPage = 0;
function syncBear() {
  bearButton.hidden = !draft || !storage || !!config[bearId] || !adOK();
  if (bearButton.hidden) return;
  const host = adHost(), name = SlimeTr('곰 인형');
  const action = host.SlimePremium?.active ? SlimeTr('받기') :
    (host.I18N?.t('광고 보기') || (window.SlimeTrLang === 'ko' ? '광고 보기' : 'AD'));
  bearButton.querySelector('span').textContent = name + ' · ' + action;
  bearButton.disabled = adBusy;
}
bearButton.onclick = async () => {
  syncBear();
  if (bearButton.hidden || adBusy) return;
  const session = editSession, page = roomPage;
  adBusy = bearButton.disabled = true;
  try {
    if (await adGet() !== 'open' || page !== roomPage || !window.frameElement?.isConnected ||
        !draft || session !== editSession || layoutRaw() !== editRaw) return;
    try { storage.setItem(bearKey, '1'); } catch { return; }
    registerBear();
    current[bearId] = HOME(bearId);
    draft[bearId] = HOME(bearId);
    fillLists();
    document.querySelector('#bagCats [data-cat="all"]')?.click();
    bagGrid.querySelector('[data-id="gift:teddy"]')?.focus();
  } finally {
    adBusy = false;
    syncBear();
  }
};
addEventListener('pagehide', () => { roomPage++; });
addEventListener('pageshow', syncBear);
addEventListener('focus', syncBear);
// Search the item's own mounting plane when an older visible sprite no longer fits at its saved anchor.
function nearestLayoutFit(id, desired, all) {
  if (fits(id, desired, all)) return desired;
  const zone = geom[id].zone, box = rects(id, {...desired, dx: 0, dy: 0}).box;
  const x0 = Math.floor((zone[0] - box[0]) / stepX), x1 = Math.ceil((zone[2] - box[2]) / stepX);
  const y0 = Math.floor((zone[1] - box[1]) / stepY), y1 = Math.ceil((zone[3] - box[3]) / stepY);
  let best = null, bestDistance = Infinity;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const dx = snapX(x * stepX), dy = snapY(y * stepY);
    const distance = (dx - desired.dx) ** 2 + (dy - desired.dy) ** 2;
    if (distance >= bestDistance) continue;
    const candidate = {...desired, dx, dy};
    if (!fits(id, candidate, all)) continue;
    best = candidate; bestDistance = distance;
  }
  return best;
}
function layoutRaw() {
  try { return storage?.getItem(saveKey); } catch { return undefined; }
}
function protectedLayout() {
  if (layoutRaw() === undefined) return true;
  if (!window.ROOM_SUB) return MyRoomUpgrade.status(roomKey) === 'protected';
  const raw = storage?.getItem(saveKey);
  if (raw == null) return false;
  const rec = readJSON(saveKey);
  return !rec || rec.version !== 2 || rec.room !== roomKey || !rec.items ||
    typeof rec.items !== 'object' || Array.isArray(rec.items) || (rec.edition && rec.edition !== 'sub-room');
}
let loadedRaw, editRaw, editSession = 0;
function savedRecord(raw) {
  if (window.previewingLayout || window.reviewingRoomUpdate || window.refreshingRoomDefault) return null;
  try { return JSON.parse(raw); } catch { return null; }
}
function readSaved(raw = layoutRaw()) {
  const all = Object.fromEntries(ids.map(id => [id, HOME(id)]));
  const revised = [];
  const rec = savedRecord(raw);
  if (rec && rec.version !== 2) return {all, saved: false, future: rec.version > 2};
  // Manually hidden or moved furniture and named snapshots keep their space.
  const preserveSpacing = rec?.items && (rec.migratedFrom || window.MyRoomUpgrade.status(roomKey) === 'kept' ||
    window.MyRoomUpgrade.isKeptLayout(roomKey) || Object.entries(rec.items).some(([id,p]) =>
      !config[id] || !p || !same({...p, turn:loadSeatTurn(config[id],p.turn)}, HOME(id))));
  if (rec?.items) for (const id of ids) {
    const p = rec.items[id];
    if (!p) {
      // Existing saved designs keep their appearance. Later decorations can be taken out of the bag.
      if (config[id].densityAddition && preserveSpacing) all[id].stored = true;
      continue;
    }
    if (![p.dx, p.dy].every(Number.isSafeInteger)) continue;
    all[id] = {dx: p.dx, dy: p.dy, turn: loadSeatTurn(config[id],p.turn), stored: Boolean(p.stored)};
    if (config[id].layoutRevision && p.layoutRevision !== config[id].layoutRevision && !all[id].stored) {
      const desired = {...all[id]};
      if (config[id].hangerHeight) desired.dy = 0; // The previous vertical offset was measured on the floor.
      if (Number.isFinite(config[id].previousHomeY) && (desired.dx || desired.dy)) {
        desired.dy += Math.round(config[id].previousHomeY - config[id].y);
      }
      revised.push([id, desired]);
      all[id].stored = true;
    }
  }
  // Reserve saved placements first. Admit previously unseen decorations into the remaining space.
  const newcomers = ids.filter(id => config[id].newDefaultDecoration && !rec?.items?.[id] && !all[id].stored);
  for (const id of newcomers) all[id].stored = true;
  for (const id of ids) if (!fits(id, all[id], all)) all[id] = {...all[id], stored: true};
  for (const id of newcomers) {
    const original = HOME(id);
    if (fits(id, original, all)) all[id] = original;
  }
  for (const [id, desired] of revised) {
    const fit = nearestLayoutFit(id, desired, all);
    if (fit) all[id] = fit;
  }
  return {all, saved: Boolean(rec)};
}
let current, draft = null;
const state = id => (draft || current)[id];

// ---------- 그리기 ----------
const items = {}, hitMasks = {};
let walker, avatarImage, selected, selectedSeat = null, selectedSeatFraction = null, drag = null;
let frame = 0, previous = 0, poseSince = 0, previousPose = 'stand', ambientTimer = 0, sceneTime = 0;
const animated = ids.filter(id => config[id].animation?.assets?.length);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const playAmbient = () => animated.length > 0 && !draft && !reduced.matches && !document.hidden;
const placed = () => ids.filter(id => !state(id).stored);
function itemBox(id) {
  const c = config[id], img = art[c.img], p = state(id);
  const h = c.h ?? (c.w * img.naturalHeight / img.naturalWidth), bottom = c.y + p.dy;
  return {x: c.x - c.w / 2 + p.dx, y: bottom - h, w: c.w, h, bottom};
}
const backLayer = id => config[id].inWall ? -3 : ({wall:-2, rug:-1}[layerOf(id)] ?? 0);
function drawDepth(id) {
  const host = config[id].surfaceOf;
  return host ? itemBox(host).bottom + .02 : itemBox(id).bottom;
}
let orderLayout, walkOrder;
function sorted() {
  if (!draft && current === orderLayout && walkOrder) return walkOrder;
  const order = placed().sort((a,b) => backLayer(a) - backLayer(b) || drawDepth(a) - drawDepth(b));
  if (!draft) { orderLayout = current; walkOrder = order; }
  return order;
}
const footprint = id => rects(id, state(id)).foot;
function obstacleBounds() {
  return placed().filter(id => !config[id].layer).map(footprint);
}
function blocked(col, row, bounds) {
  if (col < 0 || row < 0 || col >= cols || row >= rows) return true;
  const x = worldX(col), y = worldY(row);
  if (x < floor.left + 4 || x > floorRight - 4 || y > floorBottom - 3 || y < floor.top + 2) return true;
  return (bounds || obstacleBounds()).some(([l,t,r,b]) => {
    return x >= l - 2 && x <= r + 2 && y >= t - 1 && y <= b + 1;
  });
}
function nearestCell(px, py) {
  let best = null, bd = Infinity;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const d = (worldX(c) - px) ** 2 + (worldY(r) - py) ** 2;
    if (d < bd && !blocked(c, r)) { bd = d; best = [c, r]; }
  }
  return best;
}
function resetWalker(x, y) {
  const at = nearestCell(x, y); if (!at) return false;
  // One tile takes 400 ms walking or 229 ms running, both longer than a short tap.
  walker = createWalker({grid: {cols, rows, blocked}, initial: at, speed: 2.5,
    onDirectionalStep: (state, dx, dy) => window.checkRoomDoor?.(state, dx, dy)});
  selectedSeat = null; previousPose = 'stand'; return true;
}
function imageFor(id) {
  const c = config[id], p = state(id);
  if (c.views) return {img:art[c.views[displaySeatDirection(id)]],flip:false};
  let img = art[c.img];
  if (c.animation && playAmbient()) {
    const i = Math.floor(sceneTime / c.animation.intervalMs) % (c.animation.assets.length + 1);
    if (i > 0) img = art[c.animation.assets[i - 1]];
  }
  if (p.turn && c.turnImg) return {img: art[c.turnImg], flip: false};
  return {img, flip: p.turn};
}
function placeFurniture(id, overlay) {
  const b = itemBox(id), {img, flip} = overlay || imageFor(id);
  const piece = config[id], pose = state(id);
  if (piece.rasterBox && !overlay) {
    const drawAt = (bitmap, bounds, mirrored) => {
      const [left, top, width, height] = bounds;
      ctx.save();
      ctx.translate(pose.dx + (mirrored ? piece.x * 2 : 0), pose.dy);
      if (mirrored) ctx.scale(-1, 1);
      sampleArt(bitmap, width);
      ctx.drawImage(bitmap, left, top, width, height);
      ctx.restore();
    };
    if (piece.shade) drawAt(art[piece.shade], piece.shadeBox, Boolean(flip));
    if (img === art[piece.img]) {
      drawAt(img, piece.rasterBox, Boolean(flip));
      return;
    }
  }
  const x = Math.round(b.x * renderScale) / renderScale, y = Math.round(b.y * renderScale) / renderScale;
  sampleArt(img, b.w);
  const rise = config[id].hangerHeight;
  if (rise && !overlay) {
    const pinX = Math.round(x + b.w / 2), pinY = Math.round(y - rise + 1);
    ctx.save(); ctx.strokeStyle = '#87523d'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + b.w * .25, y + 1); ctx.lineTo(pinX, pinY); ctx.lineTo(x + b.w * .75, y + 1); ctx.stroke();
    ctx.fillStyle = '#b68541'; ctx.fillRect(pinX - 1, pinY - 1, 2, 2);
    ctx.fillStyle = '#ffe2a1'; ctx.fillRect(pinX - .5, pinY - .5, 1, 1); ctx.restore();
  }
  if (!flip) { ctx.drawImage(img, x, y, b.w, b.h); return; }
  ctx.save(); ctx.translate(x + b.w, y); ctx.scale(-1, 1); ctx.drawImage(img, 0, 0, b.w, b.h); ctx.restore();
}
const turned = id => !config[id].views && state(id).turn;
function seatDirection(id) {
  const f = config[id].facing || (id === 'chair' ? 'up' : 'down');
  if(config[id].views) return chairDirections[(chairDirections.indexOf(f) + Number(state(id).turn)) % 4];
  return turned(id) ? ({left: 'right', right: 'left'}[f] || f) : f;
}
const seatX = id => config[id].views ? 0.5 : turned(id) ? 1 - config[id].seat[0] : config[id].seat[0];
function drawChairBack(id) {
  const b = itemBox(id), mir = turned(id) && !config[id].turnImg;
  const edge = config[id].backEdge || [[0,.33],[.04,.276],[.09,.245],[.18,.229],[.30,.226],[.47,.245],[.59,.235],[.74,.221],[.84,.232],[.93,.254],[1,.335],[1,1],[0,1]];
  ctx.save(); ctx.beginPath();
  edge.forEach(([u, v], i) => { const x = b.x + (mir ? 1 - u : u) * b.w, y = b.y + v * b.h; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.closePath(); ctx.clip(); placeFurniture(id); ctx.restore();
}
function drawGrid() {
  ctx.save(); ctx.strokeStyle = 'rgba(90,70,80,.22)'; ctx.lineWidth = .5; ctx.beginPath();
  for (let c = 0; c <= cols; c++) {
    const x = floor.left + c * stepX;
    ctx.moveTo(x, floor.top); ctx.lineTo(x, floorBottom);
  }
  for (let r = 0; r <= rows; r++) {
    const y = floor.top + r * stepY;
    ctx.moveTo(floor.left, y); ctx.lineTo(floorRight, y);
  }
  ctx.stroke(); ctx.restore();
}
// For unobstructed walking, restore just the previous sprite from the room bitmap.
let walkingScene, sceneLayout, sceneSignature, lastAvatar;
function draw(now, showGuide = true) {
  sceneTime = now;
  const s = walker.state;
  const wx = worldX(s.x), wy = worldY(s.y);
  const foreground = !draft && s.pose === 'stand' && window.__noHide?.depth(wx, wy, wy) === Infinity;
  const signature = foreground && [canvas.width, showGuide && canvas.dataset.guide, window.roomDoorRevision,
    ...animated.map(id => playAmbient() && !state(id).stored && Math.floor(now / config[id].animation.intervalMs))].join('/');
  ctx.setTransform(renderScale, 0, 0, renderScale, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  if (foreground && sceneLayout === current && sceneSignature === signature && lastAvatar) {
    ctx.save();
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(...lastAvatar);
    ctx.drawImage(walkingScene, ...lastAvatar, ...lastAvatar);
    ctx.restore();
    drawStandingAvatar(wx, wy, s);
  } else {
    lastAvatar = null;
    drawRoom(now, showGuide, foreground, signature);
  }
  canvas.dataset.pose = s.pose; canvas.dataset.moving = s.moving ? '1' : '0';
  canvas.dataset.cell = [Math.round(s.x), Math.round(s.y)].join(','); canvas.dataset.mode = draft ? 'edit' : 'walk';
  canvas.dataset.seat = selectedSeat && s.pose !== 'stand' ? selectedSeat : '';
}
function drawStandingAvatar(x,y,s) {
  ctx.fillStyle = roomKey === 'pink' ? '#693a3c35' : '#4a303035';
  ctx.beginPath(); ctx.ellipse(x,y-1,6,1.7,0,0,2*Math.PI); ctx.fill();
  paintAvatar(ctx, Math.round(x), Math.round(y), s.dir, s.phase, s.moving, s.pose);
  const l = Math.max(0, Math.floor((x - spriteWidth * avatarScale / 2 - 2) * renderScale));
  const t = Math.max(0, Math.floor((y - baseline * avatarScale - 2) * renderScale));
  const r = Math.min(canvas.width, Math.ceil((x + spriteWidth * avatarScale / 2 + 2) * renderScale));
  const b = Math.min(canvas.height, Math.ceil((y + (spriteHeight - baseline) * avatarScale + 2) * renderScale));
  lastAvatar = [l,t,r-l,b-t];
}
function drawRoom(now, showGuide, foreground, signature) {
  sampleArt(art[R.room], worldWidth);
  ctx.drawImage(art[R.room], 0, 0, worldWidth, worldWidth);
  window.__roomSideEntry?.(ctx, art[R.room]); // 11/24 연구실로 가는 옆 입구
  const order = sorted();
  for (const id of order) if (backLayer(id) < 0) placeFurniture(id);
  if (showGuide && (draft || canvas.dataset.guide === 'on')) drawGrid();
  for (const id of order) {
    if (config[id].layer || config[id].rasterBox) continue;
    const b = itemBox(id), p = footprint(id);
    ctx.fillStyle = roomKey === 'pink' ? 'rgba(115,60,42,.14)' : 'rgba(80,50,40,.13)'; ctx.beginPath();
    ctx.ellipse((p[0] + p[2]) / 2, b.bottom - 2, (p[2] - p[0]) * .53, Math.min(5, (p[3] - p[1]) * .19), 0, 0, 2 * Math.PI); ctx.fill();
  }
  const s = walker.state;
  if (s.pose !== previousPose) { previousPose = s.pose; poseSince = now; }
  const seated = selectedSeat && s.pose !== 'stand';
  let x = worldX(s.x), y = worldY(s.y), z = y;
  if (seated) {
    const b = itemBox(selectedSeat), f = Math.min(1, (now - poseSince) / 175);
    if (s.pose !== 'lie') {
      const anchor = seatedAvatarAnchor(selectedSeat, b);
      x += (anchor.x - x) * f; y += (anchor.y - y) * f;
    }
    z = b.bottom + .04;
  }
  const list = order.filter(id => backLayer(id) === 0).map(id => ({id, z: drawDepth(id)}));
  if (!draft) {
    const depth = seated ? z : foreground ? Infinity : window.__noHide?.depth?.(x, y, z) ?? z;
    const index = list.findIndex(piece => piece.z > depth);
    list.splice(index < 0 ? list.length : index, 0, {id:null, z:depth});
  }
  for (const e of list) {
    if (e.id) { placeFurniture(e.id); continue; }
    if (seated && s.pose === 'lie') { paintInBed(selectedSeat); continue; }
    if (foreground) {
      walkingScene ||= document.createElement('canvas');
      if (walkingScene.width !== canvas.width || walkingScene.height !== canvas.height) {
        walkingScene.width = canvas.width; walkingScene.height = canvas.height;
      }
      const brush = walkingScene.getContext('2d');
      brush.globalCompositeOperation = 'copy'; brush.drawImage(canvas, 0, 0);
      sceneLayout = current; sceneSignature = signature;
      drawStandingAvatar(x,y,s); continue;
    }
    if (!seated) { ctx.fillStyle = roomKey === 'pink' ? '#693a3c35' : '#4a303035'; ctx.beginPath(); ctx.ellipse(x, y - 1, 6, 1.7, 0, 0, 2 * Math.PI); ctx.fill(); }
    paintAvatar(ctx, Math.round(x), Math.round(y), s.dir, s.phase, s.moving, s.pose);
    if (seated) drawSeatForeground(selectedSeat);
  }
  if (!draft && !seated && !foreground) window.__noHide?.ghost?.(x, y, s);
  if (draft && selected && !state(selected).stored) {
    const b = itemBox(selected);
    ctx.save(); ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent'); ctx.lineWidth = 1;
    for (const [cx, cy, mx, my] of [[b.x, b.y, 1, 1], [b.x + b.w, b.y, -1, 1], [b.x, b.bottom, 1, -1], [b.x + b.w, b.bottom, -1, -1]]) {
      ctx.beginPath(); ctx.moveTo(cx + 4 * mx, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + 4 * my); ctx.stroke();
    }
    ctx.restore();
  }

}
function loop(now) {
  frame = 0; if (document.hidden) return;
  if (!draft) {
    walker.tick((previous ? Math.min(.05, (now - previous) / 1000) : 0) * (walker.running ? 1.75 : 1));
    if (walker.state.moving) window.SlimeFeet?.walk('floor', walker.running);
  }
  previous = now; draw(now);
  const s = walker.state;
  if (!draft && (s.moving || (s.pose !== 'stand' && now - poseSince < 185))) wake();
  else {
    previous = 0;
    if (!draft && !s.moving && s.pose !== 'stand' && selectedSeat)
      hint.textContent = config[selectedSeat].name + (s.pose === 'lie' ? '에 누웠어요.' : '에 앉았어요.');
    if (playAmbient()) {
      const delay = Math.min(...animated.map(id => config[id].animation.intervalMs - now % config[id].animation.intervalMs));
      ambientTimer = setTimeout(wake, Math.max(16, delay));
    }
  }
}
function wake() { clearTimeout(ambientTimer); ambientTimer = 0; if (current && walker && !frame && !document.hidden) frame = requestAnimationFrame(loop); }
reduced.addEventListener('change', wake);

// ---------- 걷기·앉기 ----------
function visit(id, x = worldX(walker.state.x), nearby = false) {
  const bed = bedSpec(id);
  if (draft || (!config[id]?.seat && !bed) || state(id).stored) return false;
  if (walker.state.moving && selectedSeat) {
    walker.stopAfterTile();
    selectedSeat = null;
    selectedSeatFraction = null;
  }
  if (!bed) return visitSeat(id, x, nearby);
  const b = itemBox(id), foot = footprint(id), cx = b.x + b.w * .5;
  const [vx,vy] = [worldX(walker.state.x) < cx ? -1 : 1, 0];
  const tx=vx<0?foot[0]-stepX:vx>0?foot[2]+stepX:cx, ty=vy<0?foot[1]-stepY:vy>0?foot[3]+stepY:(foot[1]+foot[3])/2;
  const options = [];
  for (let r = Math.max(0, gridY(foot[1]) - 2); r <= Math.min(rows - 1, gridY(foot[3]) + 3); r++)
    for (let c = Math.max(0, gridX(foot[0]) - 2); c <= Math.min(cols - 1, gridX(foot[2]) + 2); c++) {
      if (blocked(c, r)) continue;
      const xx = worldX(c), yy = worldY(r);
      options.push({c, r, d: (xx - tx) ** 2 + (yy - ty) ** 2});
    }
  options.sort((a, b) => a.d - b.d);
  const pose = 'lie';
  for (const p of options) if (walker.go(p.c, p.r, pose)) { selectedSeat = id; hint.textContent = config[id].name + ' 쪽으로 걸어가요.'; wake(); return true; }
  hint.textContent = '이 자리까지 가는 길이 막혀 있어요.'; return false;
}
let restMarker, markerTimer;
function markUnavailableSeat(id, x) {
  const b = itemBox(id), k = canvas.offsetWidth / worldWidth;
  restMarker ||= document.createElement('span');
  restMarker.className = 'seat-unavailable';
  restMarker.setAttribute('aria-hidden', 'true');
  const left = Math.min(b.x + b.w, Math.max(b.x, x)) - stepX;
  restMarker.style.left = canvas.offsetLeft + left * k + 'px';
  restMarker.style.top = canvas.offsetTop + (b.bottom - stepY) * k + 'px';
  restMarker.style.width = 2 * stepX * k + 'px';
  restMarker.style.height = 2 * stepY * k + 'px';
  canvas.after(restMarker);
  clearTimeout(markerTimer);
  markerTimer = setTimeout(() => restMarker.remove(), 750);
}
function walkTo(x, y) {
  if (!walker.go(gridX(x), gridY(y))) { hint.textContent = '걸어갈 수 있는 빈 바닥을 눌러 주세요.'; return false; }
  selectedSeat = null; hint.textContent = '바닥을 누르면 걸어가요.'; wake(); return true;
}

// ---------- 소유(본앱 저장값을 읽기만) ----------
function readJSON(k) { try { return JSON.parse(storage?.getItem(k) || 'null'); } catch { return null; } }
function missingOwned() {
  const gifts = readJSON('slime-merge-gifts') || [], legacy = readJSON('myroom-decor3');
  const legacyOwn = new Set(Object.values(legacy?.rooms || {}).flatMap(r => Object.entries(r.own || {}).filter(([, n]) => n > 0).map(([k]) => k)));
  return Object.values(INVENTORY).filter(r => r.status !== 'converted' && (
    r.grant.startsWith('기본') || (r.grant === '머지 선물' && gifts.includes(r.id.split('/')[1])) || (r.grant === '젤리 구매' && legacyOwn.has(r.id))));
}
// ---------- 편집 ----------
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const label = id => config[id].name + (config[id].borrowed ? ' · ' + (ROOMS[config[id].borrowed]?.name || globalThis.BORROW_NAMES?.[config[id].borrowed] || '') : '');
function fillLists() {
  const keep = selected;
  picker.replaceChildren(...placed().map(id => new Option(label(id), id)));
  const stored = ids.filter(id => state(id).stored);
  // 보관함 썸네일 = 방에 놓일 때와 같은 그림(같은 그림 열쇠)
  const buttons = new Map(Array.from(bagGrid.children, b => [b.dataset.id, b]));
  for (const [id, button] of buttons) if (!state(id).stored) button.remove();
  let cursor = bagGrid.firstElementChild;
  for (const id of stored) {
    if (buttons.has(id)) { cursor = buttons.get(id).nextElementSibling; continue; }
    const b = document.createElement('button'), im = document.createElement('img'), t = document.createElement('span');
    b.type = 'button'; b.dataset.id = id; b.dataset.product = config[id].product; b.setAttribute('role', 'listitem');
    im.loading = 'lazy'; im.src = IMAGES[config[id].img]; im.alt = ''; im.dataset.asset = config[id].img; t.textContent = label(id);
    b.append(im, t); b.onclick = () => takeOut(id); bagGrid.insertBefore(b, cursor);
  }
  document.querySelector('#bagCount').textContent = stored.length + '개';
  // 가진 것 중 아직 탑다운 그림이 없는 가구(이름만 보여 줘요, 소유는 그대로)
  const miss = missingOwned();
  const mp = document.querySelector('#bagMissing'); mp.hidden = !miss.length;
  mp.textContent = '그림 준비 중 ' + miss.length + '개: ' + miss.map(r => r.name).join(', ');
  if (keep && !state(keep).stored) picker.value = keep; else selected = picker.value || null;
  syncTools();
}
function syncTools() {
  const ok = selected && !state(selected).stored;
  for (const b of document.querySelectorAll('[data-dx],[data-dy]')) b.disabled = !ok;
  document.querySelector('#turn').disabled = !ok || !config[selected].turnable;
  document.querySelector('#store').disabled = !ok;
}
function select(id) { selected = id; picker.value = id; syncTools(); wake(); }
function setState(id, p, okMsg, failMsg) {
  if (!draft || !fits(id, p, draft)) { hint.textContent = failMsg; return false; }
  const next = {...draft, [id]:p};
  const children = supportedBy.get(id) || [];
  for (const child of children) {
    const prev = draft[child];
    next[child] = {...prev, dx:prev.dx + p.dx - draft[id].dx, dy:prev.dy + p.dy - draft[id].dy};
  }
  if (children.some(child => !fits(child, next[child], next))) { hint.textContent = failMsg; return false; }
  draft = next; hint.textContent = okMsg; wake(); return true;
}
function moveItem(dx, dy) {
  const p = state(selected);
  return setState(selected, {...p, dx: snapX(dx), dy: snapY(dy)}, config[selected].name + ' 위치를 바꿨어요.',
    layerOf(selected) === 'wall' ? '벽 장식은 벽 안의 빈 곳에 놓아 주세요.' : '가구가 겹치거나 방 밖으로 나가는 자리예요.');
}
function nudge(dx, dy) { if (!draft || !selected || state(selected).stored) return; const p = state(selected); moveItem(p.dx + dx * stepX, p.dy + dy * stepY); }
function turnItem(id = selected) {
  if (!config[id].turnable) { hint.textContent = '이 가구는 방향이 하나예요.'; return false; }
  return setState(id, {...state(id), turn: config[id].views ? (Number(state(id).turn)+1)%4 : !state(id).turn}, config[id].name + ' 방향을 바꿨어요.', '돌리면 옆 가구와 겹쳐요. 조금 옮긴 뒤 돌려 주세요.');
}
function storeItem(id = selected) {
  if (!draft) return false;
  draft = {...draft, [id]:{...state(id), stored:true}};
  for (const child of supportedBy.get(id) || []) draft[child] = {...draft[child], stored:true};
  if (selectedSeat === id) selectedSeat = null;
  hint.textContent = josa(config[id].name, '을', '를') + ' 보관함에 넣었어요.'; selected = null; fillLists(); wake(); return true;
}
// 꺼낼 때: 예전 자리 → 안 되면 방 가운데에서 가까운 빈 자리
function takeOut(id) {
  if (!draft || !id || !state(id)?.stored) return false;
  if (!geom[id]) {
    const session = editSession;
    return loadPiece(id).then(() => draft && session === editSession ? takeOut(id) : false)
      .catch(() => { if (draft && session === editSession) hint.textContent = '방 그림을 불러오지 못했어요. 다시 열어 주세요.'; return false; });
  }
  const c = config[id], g = geom[id], p0 = {...state(id), stored: false};
  if (c.surfaceOf && state(c.surfaceOf).stored) {
    hint.textContent = config[c.surfaceOf].name + '을 먼저 꺼내 주세요.'; return false;
  }
  const tries = [p0];
  if (c.surfaceOf) {
    const mount = state(c.surfaceOf);
    tries.push({...p0, dx:mount.dx, dy:mount.dy});
  } else tries.push({...p0, dx:0, dy:0});
  const boxes = ids.filter(o => o !== id && !draft[o].stored && layerOf(o) === layerOf(id))
    .map(o => rects(o, draft[o]).box);
  const clear = t => { const box = rects(id, t).box; return !boxes.some(other => overlaps(box, other)); };
  function place(t) {
    if (!setState(id, t, '', '')) return false;
    selected = id; fillLists(); picker.value = id;
    hint.textContent = josa(c.name, '을', '를') + ' 꺼냈어요. 끌어서 자리를 잡아 주세요.'; wake(); return true;
  }
  for (const t of tries) if (clear(t) && place(t)) return true;
  const target = layerOf(id) === 'wall' ? [(floor.left + floorRight) / 2, floor.top - 8] : design.spawn;
  const cand = [];
  const box = rects(id, {...p0, dx:0, dy:0}).box;
  const x0 = Math.floor((g.zone[0] - box[0]) / stepX), x1 = Math.ceil((g.zone[2] - box[2]) / stepX);
  const y0 = Math.floor((g.zone[1] - box[1]) / stepY), y1 = Math.ceil((g.zone[3] - box[3]) / stepY);
  for (let dy = y0; dy <= y1; dy++) for (let dx = x0; dx <= x1; dx++) {
    const x = dx * stepX, y = dy * stepY;
    cand.push({...p0, dx:snapX(x), dy:snapY(y), distance:(c.x + x - target[0]) ** 2 + (c.y + y - target[1]) ** 2});
  }
  cand.sort((a,b) => a.distance - b.distance);
  const attempt = ({distance, ...pose}) => place(pose);
  for (const t of cand) if (clear(t) && attempt(t)) return true;
  for (const t of tries) if (place(t)) return true;
  for (const t of cand) if (attempt(t)) return true;
  hint.textContent = '방에 빈 자리가 없어요. 다른 가구를 보관한 뒤 꺼내 주세요.'; return false;
}
function hitMask(im) {
  if (hitMasks[im.dataset.key]) return hitMasks[im.dataset.key];
  const maskCanvas = document.createElement('canvas');
  const maskCtx = maskCanvas.getContext('2d', {willReadFrequently:true});
  const scale = Math.min(1, 512 / Math.max(im.width, im.height));
  const w = maskCanvas.width = Math.max(1, Math.round(im.width * scale));
  const h = maskCanvas.height = Math.max(1, Math.round(im.height * scale));
  maskCtx.drawImage(im, 0, 0, w, h);
  const rgba = maskCtx.getImageData(0, 0, w, h).data;
  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[4 * i + 3];
  maskCanvas.width = maskCanvas.height = 1;
  return hitMasks[im.dataset.key] = {data:alpha, width:w, height:h};
}
function pick(x, y) {
  return sorted().slice().reverse().find(id => {
    const b = itemBox(id), {img, flip} = imageFor(id);
    let u = (x - b.x) / b.w; const v = (y - b.y) / b.h;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    if (flip) u = 1 - u;
    const m = hitMask(img);
    return m.data[Math.floor(v * m.height) * m.width + Math.min(m.width - 1, Math.floor(u * m.width))] > 40;
  });
}
const point = e => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) * worldWidth / b.width, (e.clientY - b.top) * worldWidth / b.height]; };
canvas.onpointerdown = e => {
  if (!walker) return; canvas.focus({preventScroll: true});
  const [x, y] = point(e), id = pick(x, y);
  if (!draft) {
    const host = config[id]?.surfaceOf;
    const target = host && config[host]?.seat ? host : id;
    if (target && (config[target].seat || bedSpec(target))) {
      if (!visit(target, x)) markUnavailableSeat(target, x);
    }
    else walkTo(x, y);
    return;
  }
  if (id) { select(id); drag = {id, pointer: e.pointerId, x, y, ...state(id)}; try { canvas.setPointerCapture(e.pointerId); } catch {} hint.textContent = '원하는 자리로 끌어 놓으세요.'; }
};
canvas.onpointermove = e => { if (!drag || drag.pointer !== e.pointerId) return; const [x, y] = point(e); moveItem(drag.dx + x - drag.x, drag.dy + y - drag.y); };
const release = e => { if (drag?.pointer === e.pointerId) drag = null; };
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release;
function setEdit(on) {
  syncBear();
  restMarker?.remove();
  document.querySelector('#home').disabled = on;
  document.querySelector('#keep-layout').hidden = on || !!window.ROOM_SUB;
  document.querySelector('#edit').hidden = on; document.querySelector('#actions').hidden = !on;
  document.querySelector('#visits').hidden = on; document.querySelector('#tools').hidden = !on; canvas.dataset.mode = on ? 'edit' : 'walk';
  if (!on) syncVisits(); wake();
}
function beginEdit() {
  if (!walker || draft || window.reviewingRoomUpdate || protectedLayout()) return;
  editRaw = storage?.getItem(saveKey);
  if (editRaw !== loadedRaw) { location.reload(); return; }
  editSession++;
  draft = Object.fromEntries(ids.map(id => [id, {...current[id]}]));
  if (!selected || state(selected).stored) selected = placed().find(id => config[id].seat) || placed()[0];
  fillLists(); select(selected); setEdit(true); hint.textContent = '';
}
function finishEdit(msg) { drag = null; draft = null; resetWalker(worldX(walker.state.x), worldY(walker.state.y)); setEdit(false); hint.textContent = msg; }
function save() {
  if (!draft) return false;
  if (protectedLayout() || storage?.getItem(saveKey) !== editRaw) {
    hint.textContent = '저장된 배치가 바뀌어 편집 중인 배치를 열어 뒀어요.'; return false;
  }
  if (!ids.every(id => fits(id, draft[id], draft))) { hint.textContent = '겹친 가구가 있어요. 옮긴 뒤 저장해 주세요.'; return false; }
  const rec = {version: 2, room: roomKey, edition:R.edition, items: {},
    usesDefaultLayout: ids.every(id => same(draft[id], HOME(id)))};
  if (!rec.edition) rec.edition = legacyEdition;
  for (const id of ids) if (config[id].densityAddition || !same(draft[id], HOME(id)) || config[id].borrowed && !draft[id].stored)
    rec.items[id] = {...draft[id], product: config[id].product, layoutRevision: config[id].layoutRevision};
  try {
    if (window.previewingLayout) MyRoomUpgrade.backup(roomKey);
    if (!R.edition && legacyEdition) MyRoomUpgrade.pin(roomKey, JSON.stringify(rec));
    storage.setItem(saveKey, JSON.stringify(rec));
    if (window.previewingLayout) storage.removeItem(THUMB_KEY);
  } catch { hint.textContent = '이 브라우저에 배치를 저장할 수 없어요. 편집 중인 배치는 열어 뒀어요.'; return false; }
  window.previewingLayout = false; window.refreshingRoomDefault = false;
  loadedRaw = JSON.stringify(rec);
  if (ids.some(id => !same(current[id], draft[id]))) { current = draft; window.__noHide?.invalidate(); }
  finishEdit('가구 배치를 저장했어요.'); saveThumb(); return true;
}
// Both previews use a freshly rendered room without editor guides. When the
// home image exceeds the storage quota, retain the small fallback on retries.
function captureRoom(side) {
  const preview = document.createElement('canvas');
  preview.width = preview.height = Math.min(side, canvas.width);
  const brush = preview.getContext('2d');
  brush.imageSmoothingQuality = 'high';
  draw(performance.now(), false);
  brush.drawImage(canvas, 0, 0, preview.width, preview.height);
  wake();
  return preview;
}
let thumbFormat, thumbRequest = 0;
function thumbAppearance() {
  return JSON.stringify([R.edition || legacyEdition, window.RoomWardrobe?.look, window.RoomGrow?.n || 0,
    storage.getItem('slimelab.island.wear.v1'), storage.getItem('slimelab.house.rooms.v1'),
    storage.getItem('slimelab.house.lab.v1'), storage.getItem('slimelab.house.construction.v1'),
    placed()]);
}
async function saveThumb(reuse = false) {
  if (!globalThis.THUMB_KEY || !current || draft || window.reviewingRoomUpdate || window.previewingLayout || protectedLayout() || loadedRaw !== storage?.getItem(saveKey)) return;
  const request = ++thumbRequest, raw = loadedRaw;
  const appearance = thumbAppearance();
  const signatureKey = THUMB_KEY + '.appearance';
  if (reuse === true && storage.getItem(signatureKey) === appearance && storage.getItem(THUMB_KEY) &&
      (window.ROOM_SUB ? storage.getItem(THUMB_KEY + '.revision') === MyRoomUpgrade.thumbSignature(roomKey, saveKey, THUMB_KEY)
        : MyRoomUpgrade.currentThumb(roomKey))) return;
  for (const side of [720, 384]) {
    try {
      const preview = captureRoom(side);
      if (!thumbFormat) {
        const probe = document.createElement('canvas');
        probe.width = probe.height = 1;
        thumbFormat = probe.toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';
      }
      const quality = thumbFormat === 'image/webp' ? .9 : .86;
      const url = preview.toBlob ? await new Promise((resolve,reject) => {
        preview.toBlob(blob => {
          if (!blob) { reject(Error('preview')); return; }
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result); reader.onerror = reject;
          reader.readAsDataURL(blob);
        }, thumbFormat, quality);
      }) : preview.toDataURL(thumbFormat, quality);
      if (request !== thumbRequest || draft || raw !== storage.getItem(saveKey) || protectedLayout()) return;
      storage.setItem(THUMB_KEY, url);
      if (window.ROOM_SUB) storage.setItem(THUMB_KEY + '.revision', MyRoomUpgrade.thumbSignature(roomKey, saveKey, THUMB_KEY));
      else MyRoomUpgrade.markThumb(roomKey, R.edition || legacyEdition);
      storage.setItem(signatureKey, appearance);
      return;
    } catch { /* Try a smaller preview; the saved layout lives separately. */ }
  }
}
// 앉기 버튼: 이 방의 대표 소파·의자(보관 중이면 숨김)
const sofaId = design.sofa in config ? design.sofa : ids.find(id => config[id].seat && !config[id].borrowed);
if (R.edition === 'approved-rooms-v1') {
  const list = document.querySelector('#seat-shortcuts > div');
  const bed = document.querySelector('#visit-bed');
  const seats = ids.filter(id => config[id].rasterBox && config[id].seat);
  const buttons = seats.map(id => {
    const button = document.createElement('button');
    button.type = 'button'; button.dataset.visit = id;
    button.textContent = config[id].name + '에 앉기';
    return button;
  });
  list.replaceChildren(...buttons, bed);
} else {
const chairId = 'chair' in config ? 'chair' : ids.find(id => config[id].seat && config[id].facing === 'up' && !config[id].borrowed);
document.querySelector('[data-visit="sofa"]').dataset.visit = sofaId;
document.querySelector('[data-visit="chair"]').dataset.visit = chairId;
if (R.sofaLabel) document.querySelector(`[data-visit="${sofaId}"]`).textContent = R.sofaLabel;
if (R.chairLabel) document.querySelector(`[data-visit="${chairId}"]`).textContent = R.chairLabel;
}
function syncVisits() {
  const bed = placed().find(id => bedSpec(id));
  document.querySelector('#visit-bed').dataset.visit = bed || '';
  document.querySelectorAll('[data-visit]').forEach(b => { b.hidden = !config[b.dataset.visit] || state(b.dataset.visit).stored; });
}

document.querySelector('#edit').onclick = beginEdit;
document.querySelector('#keep-layout').onclick = async () => {
  if (draft || !current || protectedLayout() || window.reviewingRoomUpdate || window.ROOM_SUB) return;
  const items = {};
  for (const id of ids) {
    const piece = config[id];
    items[id] = {...current[id], product:piece.product, layoutRevision:piece.layoutRevision};
  }
  try {
    const thumb = captureRoom(384);
    const edition = R.edition || legacyEdition;
    const saved = await MyRoomSlotsUI.save({room:roomKey, layout:{version:2,room:roomKey,edition,items}, preview:thumb.toDataURL('image/jpeg', .85)});
    if (saved) hint.textContent = '보관한 마이룸에서 이 배치를 다시 열 수 있어요.';
  } catch { hint.textContent = '배치를 보관할 수 없어요. 다시 시도해 주세요.'; }
};
document.querySelector('#original-layout').onclick = async () => {
  if (!draft) return;
  const session = editSession, before = draft;
  const missing = ids.filter(id => !config[id].stored && !geom[id]);
  if (missing.length) {
    try { await Promise.all(missing.map(loadPiece)); }
    catch { hint.textContent = '방 그림을 불러오지 못했어요. 다시 열어 주세요.'; return; }
    if (session !== editSession || draft !== before) return;
  }
  draft = Object.fromEntries(ids.map(id => [id, HOME(id)]));
  fillLists();
  hint.textContent = '원래 방 배치를 보고 있어요. 마음에 들면 배치 저장을 눌러 주세요.';
  wake();
};
document.querySelector('#save').onclick = save;
const presetButton = document.querySelector('#winter-layout');
presetButton.hidden = !legacyEdition || Boolean(R.edition) || window.legacyRoomState === 'protected';
if (roomKey === 'classic') presetButton.textContent = '일자 책상 배치 보기';
if (roomKey === 'aqua') presetButton.textContent = '하늘색 체크 침대 배치 보기';
if (roomKey === 'aero') presetButton.textContent = '물빛 유리 방 배치 보기';
presetButton.onclick = () => location.replace('?room=' + roomKey + '&layout-preview=1');
document.querySelector('#cancel').onclick = () => {
  if (window.previewingLayout) location.replace('?room=' + roomKey);
  else finishEdit('저장된 배치로 돌아왔어요.');
};
document.querySelector('#turn').onclick = () => turnItem();
document.querySelector('#store').onclick = () => storeItem();
picker.onchange = () => select(picker.value);
document.querySelectorAll('[data-dx],[data-dy]').forEach(b => b.onclick = () => nudge(Number(b.dataset.dx || 0), Number(b.dataset.dy || 0)));
document.querySelectorAll('[data-visit]').forEach(b => b.onclick = () => visit(b.dataset.visit));
addEventListener('keydown', e => {
  const dir = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.key];
  if (!walker || !draft || !selected || !dir || e.target.tagName === 'SELECT' || window.MyroomStore?.isOpen || e.metaKey || e.altKey || e.ctrlKey) return;
  e.preventDefault();
  nudge(...dir);
});
document.addEventListener('visibilitychange', () => { if (frame) cancelAnimationFrame(frame); frame = 0; previous = 0; wake(); });

// Review a new edition in the live renderer. Opening it never writes into the
// previous layout or its thumbnail. Choosing it saves a separate rollback copy.
function showUpdateChoice() {
  const notice = document.querySelector('#room-update');
  const note = document.querySelector('#room-update-note');
  const open = () => location.replace('?room=' + roomKey);
  function action(id, change) {
    const button = document.querySelector('#' + id);
    button.hidden = false;
    button.onclick = () => {
      try {
        if (protectedLayout() || storage.getItem(saveKey) !== loadedRaw) throw Error('layout changed');
        change();
      } catch { note.textContent = '배치를 저장할 수 없어요. 기존 배치를 유지했어요.'; return; }
      open();
    };
    notice.hidden = false;
  }
  if (window.reviewingRoomUpdate) {
    note.textContent = '새 기본방 미리보기예요. 이전에 꾸민 배치도 보관돼요.';
    action('use-updated-room', () => {
      MyRoomUpgrade.backup(roomKey);
      storage.setItem(saveKey, JSON.stringify({version:2, room:roomKey, edition:R.edition, items:{}}));
      storage.removeItem(THUMB_KEY);
    });
    action('keep-previous-room', () => MyRoomUpgrade.pin(roomKey));
    document.querySelector('#keep-layout').disabled = true;
    document.querySelector('#edit').disabled = true;
    document.querySelector('#room-bag').disabled = true;
  } else if (!window.previewingLayout && window.legacyRoomState === 'kept' && !R.edition && legacyEdition) {
    note.textContent = '이전에 꾸민 방을 사용하고 있어요.';
    const again = document.querySelector('#review-updated-room');
    again.hidden = false; notice.hidden = false;
    again.onclick = () => location.replace('?room=' + roomKey + '&update-review=1');
  } else if (!window.previewingLayout && R.edition && MyRoomUpgrade.hasBackup(roomKey)) {
    note.textContent = '업데이트 전 배치를 보관하고 있어요.';
    let confirmed = false;
    const back = document.querySelector('#restore-previous-room');
    back.hidden = false; notice.hidden = false;
    back.onclick = () => {
      if (!confirmed) {
        note.textContent = '현재 방을 따로 보관하려면 먼저 배치 보관을 눌러 주세요.';
        back.textContent = '이전 배치로 돌아가기'; confirmed = true; return;
      }
      try {
        if (protectedLayout() || storage.getItem(saveKey) !== loadedRaw) throw Error('layout changed');
        MyRoomUpgrade.restore(roomKey);
      } catch { note.textContent = '이전 배치를 복원할 수 없어요.'; return; }
      open();
    };
  }
}

const loadingArt = new Map();
function loadArt(key) {
  if (art[key]) return Promise.resolve();
  if (!loadingArt.has(key)) {
    const im = new Image();
    im.src = IMAGES[key];
    loadingArt.set(key, im.decode().then(() => { im.dataset.key = key; art[key] = im; })
      .finally(() => loadingArt.delete(key)));
  }
  return loadingArt.get(key);
}
async function loadPiece(id) {
  const piece = config[id];
  await Promise.all([piece.img, piece.turnImg, piece.shade, ...Object.values(piece.views || {}),
    ...seatOverlayAssets(piece), ...(piece.animation?.assets || [])].filter(Boolean).map(loadArt));
  const c = config[id], im = art[c.img], h = c.h ?? (c.w * im.naturalHeight / im.naturalWidth), l = c.x - c.w / 2, t = c.y - h;
  const box = [l, t - (c.hangerHeight || 0), l + c.w, c.y], inset = c.w * (c.inset ?? .08);
  const floorTop = Math.min(c.y - 2, Math.max(design.frontWall ?? -Infinity, c.y - h * (c.depth ?? .33)));
  geom[id] = {box, foot: c.footprint || (c.layer ? box : [l + inset, floorTop, l + c.w - inset, c.y]),
    zone: c.zone || (c.layer === 'wall' ? WALL_ZONE : [floor.left, c.layer === 'rug' ? (design.rugTop ?? floor.top) : 3, floorRight, floorBottom])};
}

async function start() {
  resizeBackingStore();
  new ResizeObserver(resizeBackingStore).observe(canvas);
  window.addEventListener('resize', resizeBackingStore);
  avatarImage = new Image(); avatarImage.src = AVATAR;
  loadedRaw = layoutRaw();
  const saved = savedRecord(loadedRaw);
  const needed = ids.filter(id => {
    const pose = saved?.version === 2 && saved.items?.[id];
    return pose && [pose.dx,pose.dy].every(Number.isSafeInteger) ? !pose.stored : !config[id].stored;
  });
  await Promise.all([sleeper.decode(), avatarImage.decode(), loadArt(R.room), ...needed.map(loadPiece)]);
  if (window.RoomGrow) art[R.room] = window.RoomGrow.image(art[R.room]);
  current = readSaved(loadedRaw).all;
  resetWalker(...design.spawn);
  selected = sofaId; syncVisits();
  document.querySelector('#edit').disabled = document.querySelector('#keep-layout').disabled = protectedLayout(); if (window.ROOM_SUB) document.querySelector('#keep-layout').hidden = true; canvas.dataset.ready = '1';
  hint.textContent = ''; wake();
  if (!window.ROOM_SUB && !protectedLayout()) showUpdateChoice();
  if (window.previewingLayout) {
    beginEdit();
    hint.textContent = '새 배치를 보고 있어요. 배치 저장을 누르면 이 배치를 사용해요.';
  } else setTimeout(() => {
    if (window.requestIdleCallback) requestIdleCallback(() => saveThumb(true), {timeout: 400});
    else saveThumb(true);
  }, 300);
}
// 시험용 손잡이(화면 동작과 같은 함수를 불러요)
window.__room = {key: roomKey, config, state, visit, walkTo, beginEdit, save, cancel: () => finishEdit(''), turnItem, storeItem, takeOut,
  moveTo: (id, dx, dy) => { selected = id; return moveItem(dx, dy); }, itemBox, footprint, fits: (id, p) => fits(id, p, draft || current),
  get walker() { return walker; }, get seat() { return selectedSeat; }, saveKey, readSaved, missingOwned, frame: now => { walker.tick(.05); draw(now || performance.now()); }};
start().catch(err => { console.error(err); hint.textContent = '방 그림을 불러오지 못했어요. 다시 열어 주세요.'; });
