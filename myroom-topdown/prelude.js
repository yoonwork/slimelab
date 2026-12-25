// 본앱 마이룸(탑다운) 준비: 지금 스킨의 방, 가진 가구만, 예전 아이소 배치 옮겨 오기(예전 저장값은 읽기만).
(() => {
  const ROOM_MB = {aero: 3, aqua: 3, classic: 3, cozy: 3};
  const T = window.TOPDOWN;
  const LS = (() => { try { return window.localStorage; } catch { return null; } })();
  const get = k => { try { return LS?.getItem(k) ?? null; } catch { return null; } };
  const json = k => { try { return JSON.parse(get(k) || 'null'); } catch { return null; } };
  const skinRoom = ({98: 'classic', aqua: 'aqua', aero: 'aero'})[get('slime-skin')] || 'pink';
  const q = new URLSearchParams(location.search).get('room');
  const storeRoom = false; // 아직 그림이 없는 방(wood-cafe·ribbon·boutique)은 열지 않아요
  window.inShopRoom = storeRoom;
  const subTheme = (() => { const v = json('slimelab.house.rooms.v1'), n = Number(new URLSearchParams(location.search).get('sub')) | 0; return !storeRoom && n > 0 && Array.isArray(v) && v[n - 1] && Object.hasOwn(T.rooms, v[n - 1].theme) ? v[n - 1].theme : ''; })();
  const key = subTheme || (storeRoom || Object.hasOwn(T.rooms, q) ? q : MyRoomTheme.active() || skinRoom);
  // 12/15 아이폰: 분홍 말고 다른 테마 그림은 처음 열 때 받아요(와이파이면 앱이 미리 받아 둬요). 팩: tools/앱용량/팩/make_packs.py 'roomaero' 'roomaqua' 'roomclassic' 'roomcozy'
  const pack = {aero: 'roomaero', aqua: 'roomaqua', classic: 'roomclassic', cozy: 'roomcozy'}[key];
  const gateBack = () => { // 받기 화면 ✕: 방의 뒤로가기(island-doors.js)와 같은 곳으로
    const sp = new URLSearchParams(location.search);
    if ((Number(sp.get('sub')) | 0) > 0) return 'index.html?from=room';
    if (sp.get('from') === 'lab') return '../island/lab.html';
    let top = ''; try { top = (window.frameElement && frameElement.getAttribute('src')) || ''; } catch {}
    let yard = sp.get('from') === 'yard'; try { yard = yard || /\/island\/(index\.html)?$/.test(new URL(document.referrer).pathname); } catch {}
    return yard || (top && !/^myroom-topdown\//.test(top)) ? '../island/index.html?at=house' : '';
  };
  if (pack && window.slimePackGate && window.slimePackGate(pack, ROOM_MB[key], gateBack())) { window.roomPackGated = true; return; }
  // 11/24 옆방: ?sub=1..4 — 저장을 따로 쓰고, 산 가구만 놓아요(기본 가구 없음)
  const subRooms = (() => { const v = json('slimelab.house.rooms.v1'); return Array.isArray(v) ? v.filter(r => r && Object.hasOwn(T.rooms, r.theme)).slice(0, 4) : []; })();
  const sub = storeRoom ? 0 : Math.max(0, Math.min(subRooms.length, Number(new URLSearchParams(location.search).get('sub')) | 0));
  window.ROOM_SUB = sub; window.ROOM_SUBS = subRooms.length; window.ROOM_NAME = sub ? String(subRooms[sub - 1].name || '옆방').slice(0, 8) : '';
  const saveKey = sub ? 'slimelab.topdown.sub' + sub + '.v2' : MyRoomTheme.layout(key); if (sub) window.ROOM_SAVE_KEY = saveKey;
  const savedRoom = json(saveKey);
  const preset = window.ApprovedRoomPresets[key] || {pink:window.PinkWinter, classic:window.ClassicStudy, aqua:window.SkyRoom, aero:window.AeroGlass}[key];
  const params = new URLSearchParams(location.search);
  const preview = Boolean(preset) && (params.get('layout-preview') === '1' ||
    (key === 'pink' && params.get('winter-preview') === '1'));
  const updateState = MyRoomUpgrade.status(key);
  const review = !sub && !preview && (updateState === 'review' || (updateState === 'kept' && params.get('update-review') === '1'));
  const fresh = !sub && updateState === 'default';
  const usePreset = preset && (sub || storeRoom || preview || review || fresh || savedRoom?.edition === preset.edition);
  window.reviewingRoomUpdate = Boolean(preset && review);
  window.refreshingRoomDefault = Boolean(preset && fresh);
  window.legacyRoomState = updateState;
  const room = usePreset ? preset.create(T.rooms[key]) : T.rooms[key];
  const accents = !window.ApprovedRoomPresets[key] || !usePreset ? window.RoomAccents[key] : null;
  const showAccents = accents && (key === 'cozy' || usePreset);
  const R = sub ? {...room, items:{}, edition:'sub-room'} : showAccents ? {...room, items:{...room.items, ...accents}} : room;
  if (sub && subRooms[sub - 1].empty === true) R.room = '../island/art/construction/empty-' + key + '.webp';
  window.previewingLayout = preview;
  // 소유: 머지 선물은 받은 것만, 예전 젤리 가구는 산 개수만큼(lg:<id>:1, :2 …)
  const gifts = json('slime-merge-gifts') || [];
  const legacy = json('myroom-decor3');
  const own = {};
  for (const r of Object.values(legacy?.rooms || {})) for (const [id, n] of Object.entries(r.own || {})) own[id] = (own[id] || 0) + (Number(n) || 0);
  const items = {};
  for (const [id, e] of Object.entries(R.items)) {
    if (e.own?.gift) { if (gifts.includes(e.own.gift)) items[id] = e; continue; }
    if (e.own?.legacy) { for (let i = 1; i <= Math.min(24, own[e.own.legacy] || 0); i++) items[id + ':' + i] = {...e}; continue; }
    items[id] = e;
  }
  if (!storeRoom) try { window.SlimeHome?.add(items, json, savedRoom, {sub, main: MyRoomTheme.layout(MyRoomTheme.active() || skinRoom)}); } catch {} // 섬 상점에서 산 가구
  // 예전 아이소 배치 → 탑다운(새 저장 키가 아직 없을 때 한 번)
  if (!get(saveKey) && !usePreset) {
    const old = T.old[key], poses = {};
    if (old.key) Object.assign(poses, json(old.key)?.items || {});
    if (old.prefix) for (const id of Object.keys(items)) { const p = json(old.prefix + id); if (p) poses[id] = p; }
    const fl = R.geo.floor, tw = fl.width / 14, th = fl.height / 14, rec = {version: 2, room: key, migratedFrom: old.key || old.prefix, items: {}};
    for (const [id, p] of Object.entries(poses)) {
      const e = items[id]; if (!e || typeof p?.visible !== 'boolean') continue;
      if (!p.visible) { rec.items[id] = {dx: 0, dy: 0, turn: false, stored: true, product: e.product}; continue; }
      let x, y;
      if (Number.isFinite(p.a) && Number.isFinite(p.b)) {
        const b = (T.bounds[e.product] || {})[p.direction] || Object.values(T.bounds[e.product] || {})[0] || [-.5, -.5, .5, .5];
        x = fl.left + (p.a + (b[0] + b[2]) / 2) * tw;   // 예전 바닥 가운데(가로 칸 a)
        y = fl.top + (p.b + b[3]) * th;                 // 앞 모서리(세로 칸 b) = 탑다운 그림 아래쪽
      } else if (Number.isFinite(p.u) && e.layer === 'wall') {
        x = fl.left + Math.min(1, Math.max(0, p.u / 448)) * fl.width + e.w / 2; y = e.y;
      } else continue;
      rec.items[id] = {dx: Math.round(x - e.x), dy: Math.round(y - e.y), turn: p.direction === 'sw' && e.turnable, stored: false, product: e.product};
    }
    if (Object.keys(rec.items).length) try { LS.setItem(saveKey, JSON.stringify(rec)); if (updateState === 'kept') MyRoomUpgrade.pin(key); } catch {}
  }
  window.ROOMS = {[key]: {...R, items}};
  window.IMAGES = new Proxy({}, {get: (_, k) => k});           // 그림 열쇠 = 파일 주소
  window.AVATAR = T.avatar;
  window.INVENTORY = {};
  window.BORROW_NAMES = {deco: '소품', merge: '머지 선물', legacy: '예전 가구', home: '섬 상점', pink: '마이룸', classic: '클래식', aqua: '아쿠아', aero: '에어로', cozy: '눈 오는 저녁'};
  window.THUMB_KEY = sub ? saveKey+'-thumb' : MyRoomTheme.thumb(key);
  history.replaceState(null, '', '?room=' + key + (sub ? '&sub=' + sub : ''));
})();
