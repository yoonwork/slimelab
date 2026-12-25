/* 슬라임 젤리 (사용자 11/13): 광고 한 번을 건너뛰는 쿠폰이에요. 1개 = 보상형 광고 한 번.
   잔액은 연구소·섬과 같은 지갑(IslandLife)에 저장해요.
   받는 방법: 처음 켤 때 선물 · 친구 초대(서로, 친구 10명까지) · 3시간마다 +1(하루 3번). (알림 켜기 보상은 앱 심사 위험 때문에 뺐어요 — 사용자 11/14)
   숫자는 서버 /config 에서 가져와요(앱 심사 없이 바꿔요). 서버를 못 가져오면 아래 기본값. 초대 코드만 서버(랭킹 서버 /invite/*)가 맡고 나머진 이 기기에만 저장해요('slime-jelly'). */
(() => {
 'use strict';
 if (window.SlimeJelly) return;
 const KEY = 'slime-jelly', CFG_KEY = 'slime-jelly-cfg';
 const cap = window.Capacitor, native = !!cap?.isNativePlatform?.(), SHARE = native ? cap.Plugins?.Share : null;
 const API = (() => { try { if (location.protocol === 'http:' && /^(127\.0\.0\.1|localhost)$/.test(location.hostname) && localStorage.getItem('slime-jelly-api')) return localStorage.getItem('slime-jelly-api'); } catch (e) {} return 'https://slime-lab-ranking.slimelab.workers.dev'; })();
 const DEF = { welcome: 10, inviteReward: 10, inviteMax: 10, giftN: 3, giftGapHours: 3, giftReward: 1 };
 const T = s => { try { return window.I18N && I18N.t ? I18N.t(s) : s; } catch (e) { return s; } };
 const ptn = (s, o) => Object.keys(o || {}).reduce((r, k) => r.split('{' + k + '}').join(o[k]), T(s));
 const dayKey = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
 const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
 const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
 let rec = lsGet(KEY, {}) || {};
 const clamp = o => { const r = {}; Object.keys(DEF).forEach(k => { const v = Math.floor(+(o && o[k])); r[k] = Number.isFinite(v) && v >= 0 ? Math.min(v, k === 'giftGapHours' ? 24 : 100) : DEF[k]; }); if (!r.inviteMax) r.inviteMax = DEF.inviteMax; return r; };
 let cfg = clamp((lsGet(CFG_KEY, {}) || {}).jelly);

 // ── 지갑 ──
 const count = IslandLife.jellyCount;
 const add = n => Number.isSafeInteger(n) && n > 0 && IslandLife.serial(() => IslandLife.changeJelly(n));
 const spend = n => Number.isSafeInteger(n) && n > 0 && IslandLife.serial(() => IslandLife.changeJelly(-n));
 document.addEventListener('slimejelly', refresh);
 window.addEventListener('storage', e => {
   if (e.key === 'slime-starter-trial-v2') {
     let previous;
     try { previous = JSON.parse(e.oldValue); } catch {}
     if (previous?.jelly !== count()) document.dispatchEvent(new CustomEvent('slimejelly', {detail: {count: count()}}));
   }
   if (e.key === KEY) { rec = lsGet(KEY, {}); refresh(); }
 });
 async function award(prepare) {
   const next = await IslandLife.claimJelly(KEY, prepare);
   if (next) { rec = next; refresh(); }
   return !!next;
 }

 // ── 작은 알림 글자 ──
 function toast(msg) { try { const t = document.createElement('div'); t.className = 'jelly-toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.classList.add('on'), 20); setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 300); }, 2400); } catch (e) {} }

 // ── 서버 ──
 async function call(path, body) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 8000);
  try { const r = await fetch(API + path, body === undefined ? { signal: ctl.signal } : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal }); return await r.json(); }
  catch (e) { return { ok: false, error: 'offline' }; } finally { clearTimeout(to); }
 }
 const installId = () => { try { return window.SlimeRank && window.SlimeRank.installId ? window.SlimeRank.installId() : ''; } catch (e) { return ''; } };
 async function loadCfg() { // 하루에 한 번만 가져와요
  const c = lsGet(CFG_KEY, {}) || {}; if (c.t && Date.now() - c.t < 864e5) return;
  const r = await call('/config'); if (r && r.ok && r.jelly) { cfg = clamp(r.jelly); lsSet(CFG_KEY, { t: Date.now(), jelly: cfg }); }
  if (r && r.ok) try { if (r.ads && typeof r.ads === 'object') localStorage.setItem('slime-ad-remote', JSON.stringify(r.ads)); else localStorage.removeItem('slime-ad-remote'); } catch (e) {} /* 12/13 광고 종류별 원격 켜고 끄기(monetization.js remoteOn) */
 }

 // ── 3시간마다 선물 ──
 const gapMs = () => cfg.giftGapHours * 3600e3;
 function giftState(record = rec) {
  const g = record.gift || {}, today = dayKey(Date.now()), n = g.day === today ? (g.n || 0) : 0, at = (g.at && g.at <= Date.now()) ? g.at : 0, left = Math.max(0, at + gapMs() - Date.now());
  return { n, left, ready: n < cfg.giftN && left <= 0 };
 }
 async function claimGift() {
   if (await award(record => {
     const s = giftState(record);
     if (!s.ready) return;
     record.gift = { day: dayKey(Date.now()), n: s.n + 1, at: Date.now() };
     return cfg.giftReward;
   })) toast(ptn('젤리 {n}개를 받았어요!', { n: cfg.giftReward }));
 }

 // ── 11/26 스스로 광고 보고 젤리 받기(11/13에 정한 +2, 하루 5번) ──
 const PREM_DAY = 10, AD_JELLY = 2; let adBusy = false; /* 11/26 사용자: 광고는 하루 한도 없이 계속, 프리미엄은 광고 없이 하루 10번 */
 const isPrem = () => { try { return !!(window.SlimePremium && SlimePremium.active); } catch (e) { return false; } }, volOK = () => { try { return !!(window.slimeVoluntaryAd && window.slimeVoluntaryAdsAvailable && window.slimeVoluntaryAdsAvailable()); } catch (e) { return false; } }, vol = () => isPrem() && adUsed() >= PREM_DAY && volOK() /* 11/26 프리미엄이 하루 10번을 다 쓰면: 본인이 누를 때만 광고 보고 더 받기 */, adLeft = () => !isPrem() || adUsed() < PREM_DAY || volOK();
 const legacyPremium = isPrem();
 const adUsed = (record = rec) => { const a = record.ad || {}; return a.day === dayKey(Date.now()) ? (a.free ?? (legacyPremium ? a.n || 0 : 0)) : 0; };
 const adsOn = () => { try { return !!(window.slimeGiftAd && window.slimeAdsAvailable && window.slimeAdsAvailable()); } catch (e) { return false; } };
 // 젤리 팩(돈으로 사기): 스토어에 상품이 등록돼 있을 때만 나와요
 let packKey = '', buying = false, packRetry = null, lastStoreQuery = Date.now();
 function storeUpdated() { lastStoreQuery = Date.now(); }
 document.addEventListener('visibilitychange', () => { if (!document.hidden) storeUpdated(); });
 window.addEventListener('online', storeUpdated);
 function retryEmptyStore() {
   const store = window.SlimeStore;
   if (!store || store.jellyPacks().length || packRetry || Date.now() - lastStoreQuery < 15000) return;
   storeUpdated();
   packRetry = store.refresh().then(render).finally(() => { packRetry = null; });
 }
 function renderPacks() {
  const box = sheet && sheet.querySelector('.jelly-packs'); if (!box) return;
  let packs = []; try { packs = window.SlimeStore && SlimeStore.jellyPacks ? SlimeStore.jellyPacks() : []; } catch (e) {}
  const key = JSON.stringify([packs, buying]); if (key === packKey) return; packKey = key;
  box.hidden = !packs.length; box.replaceChildren(...packs.map(p => {
   const r = document.createElement('div'), d = document.createElement('div'), b = document.createElement('b'), k = document.createElement('button');
   r.className = 'jelly-row'; b.style.cssText = 'display:flex;align-items:center;gap:6px'; b.innerHTML = ICO_JELLY.replace('<svg ', '<svg width="22" height="20" '); b.append(T('슬라임 젤리') + ' ' + p.amount); d.append(b);
   k.className = 'jelly-btn'; k.type = 'button'; k.textContent = p.price; k.disabled = buying || SlimeStore.limited(); k.onclick = () => buyPack(p); r.append(d, k); return r; }));
 }
 async function buyPack(p) {
  if (buying) return; buying = true; render();
  try { const r = await SlimeStore.buyEnergy(p.id); if (r && r.ok) toast(ptn('젤리 {n}개를 받았어요!', { n: p.amount })); else if (!(r && (r.cancelled || r.pending))) toast(T('잠시 후 다시 해 주세요')); }
  catch (e) { toast(T('잠시 후 다시 해 주세요')); }
  buying = false; render();
 }
 async function adGift() {
  if (adBusy || !adLeft() || !adsOn()) return; adBusy = true; render();
  const voluntary = vol(), freePremium = isPrem() && !voluntary;
  try {
    const r = await (voluntary ? window.slimeVoluntaryAd() : window.slimeGiftAd(!freePremium));
    if (r === 'open') {
      let amount;
      if (await award(record => {
        const day = dayKey(Date.now()), used = adUsed(record);
        if (freePremium && !isPrem()) return;
        const units = freePremium ? PREM_DAY - used : 1;
        if (units <= 0) return;
        const total = record.ad?.day === day ? record.ad.n || 0 : 0;
        record.ad = {day, n:total + units, free:freePremium ? PREM_DAY : used};
        amount = units * AD_JELLY;
        return amount;
      })) toast(ptn('젤리 {n}개를 받았어요!', { n: amount }));
    } else if (r === 'none') toast(T('잠시 후 다시 해 주세요'));
  } catch {} finally { adBusy = false; render(); }
 }

 // ── 친구 초대 ──
 let inv = null; // {code, used, max, redeemed}
 // 코드를 넣은 보상은 어느 길(코드 넣기 성공 · 이미 넣었다는 응답 · 서버 기록 확인)로 와도 한 번만 줘요
 async function grantRedeem(n) {
   if (!await award(record => { if (!record.redeemed) { record.redeemed = true; return n; } })) return false;
   toast(ptn('젤리 {n}개를 받았어요!', { n })); return true;
 }
 async function loadInvite() {
  const id = installId(); if (!id) return null;
  const r = await call('/invite/code', { installId: id });
  if (r && r.ok) {
   inv = r;
   if (r.redeemed) await grantRedeem(cfg.inviteReward); /* 서버엔 코드를 넣은 기록이 있는데 이 기기는 아직 못 받았다면(응답이 끊겼던 경우) 한 번 지급 */
   // 내 코드를 넣은 친구 몫: 서버가 '지금까지 몇 명'만 알려 주고, 받은 만큼은 이 기기가 기억해요(응답이 끊겨도 다음에 다시 받아요)
   let n;
   if (await award(record => {
     const fresh = (r.used || 0) - (record.invClaimed || 0);
     if (fresh <= 0) return;
     record.invClaimed = r.used; n = fresh * cfg.inviteReward; return n;
   })) toast(ptn('젤리 {n}개를 받았어요!', { n }));
  }
  return inv;
 }
 const ERR = { bad_code: '코드를 찾지 못했어요', own_code: '내 코드는 넣을 수 없어요', already_redeemed: '이미 코드를 넣었어요', code_full: '이 코드는 친구가 다 찼어요', offline: '인터넷에 연결해 주세요', slow_down: '잠시 후 다시 해 주세요', daily_limit: '오늘은 더 넣을 수 없어요. 내일 다시 해 주세요', bad_install: '잠시 후 다시 해 주세요' };
 let redeemBusy = false;
 async function redeem(code) {
  if (redeemBusy) return false; redeemBusy = true;
  try {
   const id = installId(); if (!id) { toast(T('잠시 후 다시 해 주세요')); return false; }
   const r = await call('/invite/redeem', { installId: id, code });
   if (r && r.ok) { await grantRedeem(r.reward || cfg.inviteReward); return true; }
   if (r && r.error === 'already_redeemed') { if (await grantRedeem(cfg.inviteReward)) return true; } // 서버는 처리했는데 응답이 끊겼던 경우(이 기기에선 아직 못 받음)
   toast(T(ERR[r && r.error] || '잠시 후 다시 해 주세요')); return false;
  } finally { redeemBusy = false; }
 }
 async function shareCode(code) {
  const url = cap?.getPlatform?.() === 'android' ? 'https://play.google.com/store/apps/details?id=com.clearslimelab.app' : 'https://apps.apple.com/app/id6817754472';
  const text = ptn('친구가 내 코드를 넣으면 서로 +{n}', { n: cfg.inviteReward }) + '\n' + T('내 초대 코드') + ': ' + code + '\n' + url;
  try { if (SHARE && SHARE.share) { await SHARE.share({ text }); return; } if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (/cancel|abort/i.test(String((e && (e.message || e.name)) || e))) return; }
  try { await navigator.clipboard.writeText(text); toast(T('코드를 복사했어요')); } catch (e) { toast(code); }
 }

 // ── 화면 ──
 const css = '.jelly-pill{position:fixed;left:max(12px,env(safe-area-inset-left,0px));top:calc(env(safe-area-inset-top,0px) - 3px);z-index:60;display:flex;align-items:center;gap:5px;padding:2px 8px 2px 6px;font:800 13px/1 "Galmuri11",system-ui,sans-serif;color:#a52770;background:#fff0f9;border:3px solid #ed328f;box-shadow:0 3px 0 #c795cb;cursor:pointer}' +
  '.jelly-pill.in-bar{position:absolute;left:auto;right:54px;top:11px;z-index:3;padding:4px 11px 4px 9px;font-size:15px;gap:6px}.jelly-pill.in-bar svg{width:22px;height:18px}.jelly-pill[hidden]{display:none}.jelly-pill i{font-style:normal}.jelly-pill b{position:absolute;right:-6px;top:-6px;width:12px;height:12px;border-radius:50%;background:#ff3b6b;border:2px solid #fff}.jelly-pill b[hidden]{display:none}' +
  '.jelly-card{width:min(100%,380px);display:grid;grid-template-columns:minmax(0,1fr);gap:10px;text-align:start;box-sizing:border-box}.jelly-card>*,.jelly-row,.jelly-bal,.jelly-invite,.jelly-enter{min-width:0;box-sizing:border-box}.jelly-card h2{margin:6px 0 0;text-align:center;color:#d4287f}.jelly-sub{margin:0;text-align:center;font-weight:700;font-size:13px;color:#a52770}' +
  '.jelly-bal{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#fff;border:3px solid #f1b6d8;font-weight:800;color:#a52770}.jelly-bal b{font-size:22px;color:#ed328f}' +
  '.jelly-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;background:#fff;border:3px solid #f1b6d8}.jelly-row div{display:grid;gap:2px;min-width:0}.jelly-row b{font-size:15px;color:#85255f}.jelly-row small{font-weight:600;color:#a9729a;font-size:12px}' +
  '.jelly-btn{flex:none;min-width:64px;min-height:40px;padding:6px 12px;font:800 14px "Galmuri11",system-ui,sans-serif;color:#fff;background:#ed328f;border:3px solid #ae387e;box-shadow:0 3px 0 #c795cb;cursor:pointer}.jelly-btn:disabled{background:#e9d7e2;border-color:#c9aebf;color:#a9729a;box-shadow:none}' +
  '.jelly-invite{display:grid;gap:8px;padding:10px 12px;background:#fff;border:3px solid #f1b6d8}.jelly-code .jelly-ttl{font-size:16px;color:#85255f}.jelly-code small{font-weight:600;color:#a9729a;font-size:12px}.jelly-code{display:grid;gap:6px;justify-items:center;text-align:center}.jelly-code strong{font:800 28px/1 ui-monospace,Menlo,monospace;letter-spacing:6px;color:#d4287f;padding:6px 10px;background:#fff8fc;border:3px dashed #f1b6d8}' +
  '.jelly-enter{display:flex;gap:8px}.jelly-enter input{flex:1 1 0;width:0;min-width:0;box-sizing:border-box;padding:8px 10px;font:800 16px ui-monospace,Menlo,monospace;letter-spacing:2px;text-transform:uppercase;border:3px solid #f1b6d8;color:#85255f;background:#fff8fc}' +
'html .jelly-sheet .premium-card.jelly-card{background:#f7e7ef!important;border:0!important;border-radius:0!important;padding:5px 5px 14px!important;gap:9px!important;box-shadow:inset -2px -2px 0 #8a5a76,inset 2px 2px 0 #fff,inset -4px -4px 0 #c9a3b8,inset 4px 4px 0 #fdf4f8,5px 5px 0 rgba(122,31,85,.28)!important}' +
  '.jelly-card>:not(.jw-tb){margin-inline:9px}.jelly-card h2{display:none}.jelly-card .jelly-sub{margin-top:2px;color:#5a2a48;font-size:13px}' +
  '.jw-tb{display:flex;align-items:center;gap:8px;height:34px;padding:0 5px 0 8px;background:linear-gradient(90deg,#e47c9f,#f8c4d8);color:#fff;text-shadow:1px 1px 0 #b85a7c;font:800 16px/1 "Galmuri11",monospace;letter-spacing:.5px}.jw-tb svg{width:22px;height:20px;flex:none;filter:drop-shadow(1px 1px 0 rgba(122,31,85,.35))}.jw-tb span{flex:1;text-align:start;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.jw-tb i{direction:ltr}.jw-tb i b[data-act]{position:relative}.jw-tb i b[data-act]:after{content:"";position:absolute;inset:-9px}' +
  '.jw-tb i{display:flex!important;gap:3px!important;font-style:normal}.jw-tb i b{width:24px!important;height:22px!important;background:#f7e7ef!important;color:#5a2a48!important;text-shadow:none!important;font:700 13px/22px monospace!important;text-align:center!important;box-shadow:inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff,inset -2px -2px 0 #c9a3b8}.jw-tb i b:nth-child(1):before{content:"_"}.jw-tb i b:nth-child(2):before{content:"□"}.jw-tb i b:nth-child(3):before{content:"×"}.jw-tb i b[data-act]{cursor:pointer}.jw-tb i b[data-act]:active{box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff}' +
  'html .jelly-card .jelly-bal,html .jelly-card .jelly-row,html .jelly-card .jelly-invite{background:#fff;border:0;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff,inset 2px 2px 0 #c9a3b8,inset -2px -2px 0 #fdf4f8}html .jelly-card .jelly-bal{color:#5a2a48}html .jelly-card .jelly-bal b{color:#c2267a}html .jelly-card .jelly-row b,html .jelly-card .jelly-code .jelly-ttl{color:#3a1438}html .jelly-card small{color:#8a5a76}' +
  'html .jelly-card .jelly-btn{color:#3a1438!important;background:#efe3ea!important;border:0!important;border-radius:0!important;box-shadow:inset -1px -1px 0 #8a5a76,inset 1px 1px 0 #fff,inset -2px -2px 0 #c9a3b8!important;font-weight:800}html .jelly-card .jelly-btn:active{box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff}html .jelly-card .jelly-btn[data-act=gift]:not(:disabled),html .jelly-card .jelly-btn[data-act=share]{color:#c2267a}html .jelly-card .jelly-btn:disabled{background:#efe3ea!important;color:#b99aad!important;box-shadow:inset -1px -1px 0 #c9a3b8,inset 1px 1px 0 #fff}' +
  'html .jelly-card .jelly-code strong{background:#fff;border:0;color:#c2267a;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff,inset 2px 2px 0 #c9a3b8}html .jelly-card .jelly-enter input{border:0;border-radius:0;background:#fff;color:#3a1438;box-shadow:inset 1px 1px 0 #8a5a76,inset -1px -1px 0 #fff,inset 2px 2px 0 #c9a3b8}' +
  'html.skin98 .jelly-sheet .premium-card.jelly-card{background:#c0c0c0!important;box-shadow:inset -1px -1px 0 #000,inset 1px 1px 0 #fff,inset -2px -2px 0 #808080,inset 2px 2px 0 #dfdfdf,3px 3px 0 rgba(0,0,0,.3)!important}html.skin98 .jw-tb{background:linear-gradient(90deg,#000080,#1084d0)!important;text-shadow:none}html.skin98 .jw-tb i b,html.skin98 .jelly-card .jelly-btn,html.skin98 .jelly-card .jelly-btn:disabled{background:#c0c0c0!important;color:#000!important;box-shadow:inset -1px -1px 0 #000,inset 1px 1px 0 #fff,inset -2px -2px 0 #808080,inset 2px 2px 0 #dfdfdf}html.skin98 .jelly-card .jelly-btn:disabled{color:#808080!important;text-shadow:1px 1px 0 #fff}' +
  'html.skin98 .jelly-card .jelly-bal,html.skin98 .jelly-card .jelly-row,html.skin98 .jelly-card .jelly-invite,html.skin98 .jelly-card .jelly-code strong,html.skin98 .jelly-card .jelly-enter input{box-shadow:inset 1px 1px 0 #808080,inset -1px -1px 0 #fff,inset 2px 2px 0 #000,inset -2px -2px 0 #dfdfdf}html.skin98 .jelly-card .jelly-sub,html.skin98 .jelly-card .jelly-bal,html.skin98 .jelly-card .jelly-row b,html.skin98 .jelly-card .jelly-code .jelly-ttl{color:#000}html.skin98 .jelly-card small{color:#404040}html.skin98 .jelly-card .jelly-bal b,html.skin98 .jelly-card .jelly-code strong,html.skin98 .jelly-card .jelly-btn[data-act=gift]:not(:disabled),html.skin98 .jelly-card .jelly-btn[data-act=share]{color:#000080}' +
  'html.skinaqua .jelly-sheet .premium-card.jelly-card{background:rgba(255,255,255,.88)!important;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-radius:14px!important;padding:0 0 14px!important;overflow:hidden;box-shadow:inset 0 1px 0 rgba(255,255,255,.95),inset 0 0 0 1px rgba(255,255,255,.55),0 0 0 1px rgba(30,110,180,.45),0 10px 28px rgba(0,60,120,.3)!important}html.skinaqua .jw-tb{background:linear-gradient(180deg,#bfe9ff 0%,#6fc6f5 48%,#3aa8ea 52%,#7ad2fa 100%);text-shadow:0 1px 1px rgba(0,50,100,.55);height:36px;padding:0 10px}' +
  'html.skinaqua .jw-tb i b{width:18px!important;height:18px!important;border-radius:50%!important;background:radial-gradient(circle at 50% 30%,#fff 0,#cdeeff 55%,#6cbcf0 100%)!important;box-shadow:0 0 0 1px #2f86c8!important;color:#0b4f8a!important;font-size:10px!important;line-height:18px}html.skinaqua .jelly-card .jelly-bal,html.skinaqua .jelly-card .jelly-row,html.skinaqua .jelly-card .jelly-invite{border-radius:12px!important;box-shadow:inset 0 1px 3px rgba(0,60,120,.18),0 0 0 1px #9fd2f2}html.skinaqua .jelly-card .jelly-sub,html.skinaqua .jelly-card .jelly-bal,html.skinaqua .jelly-card .jelly-row b,html.skinaqua .jelly-card .jelly-code .jelly-ttl{color:#0b4f8a}html.skinaqua .jelly-card small{color:#3f7aa8}' +
  'html.skinaqua .jelly-card .jelly-btn{background:linear-gradient(180deg,#ffffff 0%,#dff3ff 45%,#b5e1fb 50%,#d9f2ff 100%)!important;box-shadow:inset 0 1px 0 #fff,0 0 0 1px #4a9fd8,0 2px 4px rgba(0,60,120,.25)!important;border-radius:999px!important;color:#0b4f8a!important;text-shadow:0 1px 0 #fff}html.skinaqua .jelly-card .jelly-btn:disabled{opacity:.55}html.skinaqua .jelly-card .jelly-bal b,html.skinaqua .jelly-card .jelly-code strong,html.skinaqua .jelly-card .jelly-btn[data-act=gift]:not(:disabled),html.skinaqua .jelly-card .jelly-btn[data-act=share]{color:#1f6fb8}html.skinaqua .jelly-card .jelly-code strong,html.skinaqua .jelly-card .jelly-enter input{border-radius:10px!important;box-shadow:inset 0 1px 3px rgba(0,60,120,.2),0 0 0 1px #9fd2f2}' +
  '.jelly-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 90px);transform:translate(-50%,10px);opacity:0;z-index:99999;padding:10px 16px;background:#85255f;color:#fff;font:800 14px "Galmuri11",system-ui,sans-serif;border:3px solid #ffd0ea;transition:.25s;max-width:86vw;text-align:center}.jelly-toast{word-break:keep-all}.jelly-toast.on{opacity:1;transform:translate(-50%,0)}';
 let pill = null, sheet = null, tick = 0;
 function injectCss() { if (document.getElementById('jelly-css')) return; const s = document.createElement('style'); s.id = 'jelly-css'; s.textContent = css; document.head.appendChild(s); }
 function dot() { return giftState().ready; }
 const ICO_JELLY = '<svg viewBox="0 0 24 22" aria-hidden="true"><path fill="#ff8cc6" stroke="#b8266d" stroke-width="2" d="M5 20h14l2-6-3-9H6L3 14z"/><path fill="#fff4fa" d="M7 8h3v2H7z"/></svg>', ICO_CROWN = '<svg viewBox="0 0 24 22" aria-hidden="true"><path fill="currentColor" d="M2 6l5 4 5-7 5 7 5-4-2 12H4zM4 19h16v2H4z"/></svg>';
 function miniTiles(row) {
  let jt = row.querySelector('.mini-jelly');
  if (!jt) { jt = document.createElement('button'); jt.type = 'button'; jt.className = 'mini-tile mini-jelly'; jt.setAttribute('aria-label', T('슬라임 젤리')); jt.innerHTML = ICO_JELLY + '<span class="mt"></span><b class="mdot" hidden></b>'; jt.onclick = () => open(); row.appendChild(jt); }
  const label = T('젤리') + ' ' + count();
  if (jt.querySelector('.mt').textContent !== label) { jt.querySelector('.mt').textContent = label; jt.setAttribute('aria-label', label); } { const md = jt.querySelector('.mdot'), h = !dot(); if (md.hidden !== h) md.hidden = h; } /* 11/16 같은 값이면 안 건드려요(홈 지켜보기와 맞물려 멈추지 않게) */
  const pm = document.querySelector('.native-home-buttons .premium-home');
  if (pm && !row.querySelector('.mini-pm')) { const t = document.createElement('button'); t.type = 'button'; t.className = 'mini-tile mini-pm'; t.setAttribute('aria-label', 'PREMIUM'); t.innerHTML = ICO_CROWN + '<span class="mt">PREMIUM</span>'; t.onclick = () => pm.click(); row.appendChild(t); }
 }
 function refresh() {
  if (pill) { pill.querySelector('span').textContent = count(); pill.setAttribute('aria-label', T('슬라임 젤리') + ' ' + count() + (dot() ? ' •' : '')); pill.querySelector('b').hidden = !dot(); pill.hidden = document.body.dataset.screen !== 'home' || !!document.querySelector('.premium-sheet:not([hidden])');
   const row = document.body.dataset.screen === 'home' ? document.querySelector('.home-mini') : null; /* 홈: 맨 아래 작은 칸 줄에 젤리·PREMIUM 칸을 같이 둬요(위쪽 알약은 숨김) */
   if (row) { pill.hidden = true; miniTiles(row); }
   if (!row && pill.parentElement !== document.body) { document.body.appendChild(pill); pill.classList.remove('in-bar', 'in-row'); } }
  if (sheet) render();
 }
 const fmt = ms => { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return h + ':' + String(m).padStart(2, '0') + ':' + String(x).padStart(2, '0'); };
 function renderGift() {
  if (!sheet) return;
  const g = giftState(), q = s => sheet.querySelector(s);
  const gb = q('[data-act=gift]'); gb.disabled = !g.ready; gb.textContent = g.ready ? '+' + cfg.giftReward : T('받기');
  q('[data-row=gift] small').textContent = g.n >= cfg.giftN ? ptn('하루 {n}번까지', { n: cfg.giftN }) : g.ready ? ptn('하루 {n}번까지', { n: cfg.giftN }) + ' · ' + g.n + '/' + cfg.giftN : ptn('{t} 뒤에 받아요', { t: fmt(g.left) });
  clearTimeout(tick);
  const midnight = new Date(); midnight.setHours(24, 0, 0, 0);
  const untilMidnight = Math.max(1, midnight.getTime() - Date.now());
  const waiting = g.n < cfg.giftN && g.left > 0 && untilMidnight > 1000;
  tick = waiting ? setTimeout(renderGift, 1000) : setTimeout(render, untilMidnight);
 }
 function render() {
  if (!sheet) return;
  const q = s => sheet.querySelector(s);
  q('.jelly-bal b').textContent = count();
  renderGift();
  { const row = q('[data-row=ad]'), n = adUsed(); row.hidden = !adsOn(); row.querySelector('span').textContent = T('슬라임 젤리'); const pr = isPrem() && !vol(), im = row.querySelector('img'), src = 'img/emo/' + (pr ? 'crown' : 'tv') + '.png'; if (im.getAttribute('src') !== src) { im.src = src; im.alt = pr ? '광고 없애기' : 'AD'; } row.querySelector('small').textContent = pr ? ptn('하루 {n}번까지', { n: PREM_DAY }) + ' · ' + n + '/' + PREM_DAY : ''; const ab = q('[data-act=ad]'); ab.textContent = '+' + (pr ? Math.max(0, PREM_DAY - n) : 1) * AD_JELLY; ab.disabled = adBusy || !adLeft(); }
  renderPacks();
  const iv = q('.jelly-invite'); iv.hidden = !installId();
  if (inv) { q('.jelly-code strong').textContent = inv.code; q('.jelly-used').textContent = ptn('초대한 친구 {n}/{m}명', { n: inv.used, m: inv.max || cfg.inviteMax }); }
  q('.jelly-enter').hidden = !!rec.redeemed;
 }
 function open() {
  injectCss(); if (sheet) return; loadCfg().then(() => { if (sheet) render(); });
  sheet = document.createElement('div'); sheet.className = 'premium-sheet jelly-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', T('슬라임 젤리'));
  sheet.innerHTML = '<div class="premium-card jelly-card"><div class="jw-tb">' + ICO_JELLY + '<span></span><i><b aria-hidden="true"></b><b aria-hidden="true"></b><b data-act="close" role="button" tabindex="0" aria-label="close"></b></i></div><h2></h2><p class="jelly-sub"></p><div class="jelly-bal"><span></span><b>0</b></div>' +
   '<div class="jelly-row" data-row="gift"><div><b></b><small></small></div><button class="jelly-btn" data-act="gift"></button></div>' +
   '<div class="jelly-row" data-row="ad" hidden><div><b style="display:flex;align-items:center;gap:6px"><img src="img/emo/tv.png" alt="AD" style="width:22px;height:22px;image-rendering:pixelated"><span></span></b><small></small></div><button class="jelly-btn" data-act="ad"></button></div>' +
   '<div class="jelly-packs" hidden style="display:grid;gap:9px"></div>' +
   '<div class="jelly-invite"><div class="jelly-code"><div><b class="jelly-ttl"></b><br><small class="jelly-desc"></small><br><small class="jelly-used"></small></div><strong>------</strong></div>' +
   '<button class="jelly-btn" data-act="share" style="width:100%"></button><div class="jelly-enter"><input size="6" maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false"><button class="jelly-btn" data-act="redeem"></button></div></div>' +
   '<button class="jelly-btn jw-close" data-act="close"></button></div>';
  packKey = ''; retryEmptyStore();
  const q = s => sheet.querySelector(s);
  q('h2').textContent = T('슬라임 젤리'); q('.jw-tb span').textContent = T('슬라임 젤리'); q('.jw-tb [data-act=close]').setAttribute('aria-label', T('닫기')); q('.jelly-sub').textContent = ''; q('.jelly-sub').style.display = 'none'; /* 12/16: 12/01부터 젤리로 광고 건너뛰기가 없어서 틀린 설명을 숨김 */ q('.jelly-bal span').textContent = T('내 젤리');
  q('[data-row=gift] b').textContent = T('3시간마다 선물');
  q('.jelly-ttl').textContent = T('친구 초대'); q('.jelly-desc').textContent = ptn('친구가 내 코드를 넣으면 서로 +{n}', { n: cfg.inviteReward });
  q('[data-act=share]').textContent = T('친구에게 보내기'); q('.jelly-enter input').placeholder = T('친구 코드 6글자'); q('.jelly-enter input').setAttribute('aria-label', T('친구 코드 6글자')); q('[data-act=redeem]').textContent = T('코드 넣기'); q('.jw-close').textContent = T('닫기');
  const close = () => { clearTimeout(tick); sheet.remove(); sheet = null; document.removeEventListener('keydown', esc); refresh(); try { pill && pill.focus({ preventScroll: true }); } catch (e) {} }, esc = e => { if (e.key === 'Escape') close(); };
  sheet.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('.jw-tb [data-act=close]')) { e.preventDefault(); close(); } });
  sheet.addEventListener('click', async e => {
   if (e.target === sheet) return close();
   const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return;
   if (a === 'close') close();
   else if (a === 'gift') { claimGift(); render(); }
   else if (a === 'ad') adGift();
   else if (a === 'share') { if (inv) shareCode(inv.code); else toast(T('인터넷에 연결해 주세요')); }
   else if (a === 'redeem') { const v = q('.jelly-enter input').value.trim(); if (v.length === 6 && await redeem(v)) { q('.jelly-enter input').value = ''; render(); } else if (v.length !== 6) toast(T('코드를 찾지 못했어요')); }
  });
  document.addEventListener('keydown', esc); document.body.append(sheet); render(); try { (q('[data-act=gift]:not(:disabled)') || q('.jw-close')).focus({ preventScroll: true }); } catch (e) {}
  loadInvite().then(() => render());
  try { cap?.Plugins?.Haptics?.impact?.({ style: 'LIGHT' }); } catch (e) {}
 }
 function buildPill() {
  if (pill || !document.body) return; injectCss();
  pill = document.createElement('button'); pill.type = 'button'; pill.className = 'jelly-pill'; pill.setAttribute('aria-label', T('슬라임 젤리'));
  pill.innerHTML = '<i><svg viewBox=\"0 0 12 10\" width=\"17\" height=\"14\" shape-rendering=\"crispEdges\" aria-hidden=\"true\"><rect x="2" y="0" width="1" height="1" fill="#b8266d"/><rect x="3" y="0" width="1" height="1" fill="#b8266d"/><rect x="4" y="0" width="1" height="1" fill="#b8266d"/><rect x="5" y="0" width="1" height="1" fill="#b8266d"/><rect x="6" y="0" width="1" height="1" fill="#b8266d"/><rect x="7" y="0" width="1" height="1" fill="#b8266d"/><rect x="8" y="0" width="1" height="1" fill="#b8266d"/><rect x="9" y="0" width="1" height="1" fill="#b8266d"/><rect x="1" y="1" width="1" height="1" fill="#b8266d"/><rect x="2" y="1" width="1" height="1" fill="#ff8cc6"/><rect x="3" y="1" width="1" height="1" fill="#ff8cc6"/><rect x="4" y="1" width="1" height="1" fill="#ff8cc6"/><rect x="5" y="1" width="1" height="1" fill="#ff8cc6"/><rect x="6" y="1" width="1" height="1" fill="#ff8cc6"/><rect x="7" y="1" width="1" height="1" fill="#ff8cc6"/><rect x="8" y="1" width="1" height="1" fill="#ff8cc6"/><rect x="9" y="1" width="1" height="1" fill="#ff8cc6"/><rect x="10" y="1" width="1" height="1" fill="#b8266d"/><rect x="0" y="2" width="1" height="1" fill="#b8266d"/><rect x="1" y="2" width="1" height="1" fill="#ff8cc6"/><rect x="2" y="2" width="1" height="1" fill="#fff4fa"/><rect x="3" y="2" width="1" height="1" fill="#fff4fa"/><rect x="4" y="2" width="1" height="1" fill="#ff8cc6"/><rect x="5" y="2" width="1" height="1" fill="#ff8cc6"/><rect x="6" y="2" width="1" height="1" fill="#ff8cc6"/><rect x="7" y="2" width="1" height="1" fill="#ff8cc6"/><rect x="8" y="2" width="1" height="1" fill="#ff8cc6"/><rect x="9" y="2" width="1" height="1" fill="#ff8cc6"/><rect x="10" y="2" width="1" height="1" fill="#ff8cc6"/><rect x="11" y="2" width="1" height="1" fill="#b8266d"/><rect x="0" y="3" width="1" height="1" fill="#b8266d"/><rect x="1" y="3" width="1" height="1" fill="#ff8cc6"/><rect x="2" y="3" width="1" height="1" fill="#fff4fa"/><rect x="3" y="3" width="1" height="1" fill="#ff8cc6"/><rect x="4" y="3" width="1" height="1" fill="#ff8cc6"/><rect x="5" y="3" width="1" height="1" fill="#ff8cc6"/><rect x="6" y="3" width="1" height="1" fill="#ff8cc6"/><rect x="7" y="3" width="1" height="1" fill="#ff8cc6"/><rect x="8" y="3" width="1" height="1" fill="#ff8cc6"/><rect x="9" y="3" width="1" height="1" fill="#ff8cc6"/><rect x="10" y="3" width="1" height="1" fill="#ff8cc6"/><rect x="11" y="3" width="1" height="1" fill="#b8266d"/><rect x="0" y="4" width="1" height="1" fill="#b8266d"/><rect x="1" y="4" width="1" height="1" fill="#ff8cc6"/><rect x="2" y="4" width="1" height="1" fill="#ff8cc6"/><rect x="3" y="4" width="1" height="1" fill="#ff8cc6"/><rect x="4" y="4" width="1" height="1" fill="#ff8cc6"/><rect x="5" y="4" width="1" height="1" fill="#ff8cc6"/><rect x="6" y="4" width="1" height="1" fill="#ff8cc6"/><rect x="7" y="4" width="1" height="1" fill="#ff8cc6"/><rect x="8" y="4" width="1" height="1" fill="#ff8cc6"/><rect x="9" y="4" width="1" height="1" fill="#ff8cc6"/><rect x="10" y="4" width="1" height="1" fill="#e85fa5"/><rect x="11" y="4" width="1" height="1" fill="#b8266d"/><rect x="0" y="5" width="1" height="1" fill="#b8266d"/><rect x="1" y="5" width="1" height="1" fill="#ff8cc6"/><rect x="2" y="5" width="1" height="1" fill="#ff8cc6"/><rect x="3" y="5" width="1" height="1" fill="#ff8cc6"/><rect x="4" y="5" width="1" height="1" fill="#ff8cc6"/><rect x="5" y="5" width="1" height="1" fill="#ff8cc6"/><rect x="6" y="5" width="1" height="1" fill="#ff8cc6"/><rect x="7" y="5" width="1" height="1" fill="#ff8cc6"/><rect x="8" y="5" width="1" height="1" fill="#ff8cc6"/><rect x="9" y="5" width="1" height="1" fill="#ff8cc6"/><rect x="10" y="5" width="1" height="1" fill="#e85fa5"/><rect x="11" y="5" width="1" height="1" fill="#b8266d"/><rect x="0" y="6" width="1" height="1" fill="#b8266d"/><rect x="1" y="6" width="1" height="1" fill="#ff8cc6"/><rect x="2" y="6" width="1" height="1" fill="#ff8cc6"/><rect x="3" y="6" width="1" height="1" fill="#ff8cc6"/><rect x="4" y="6" width="1" height="1" fill="#ff8cc6"/><rect x="5" y="6" width="1" height="1" fill="#ff8cc6"/><rect x="6" y="6" width="1" height="1" fill="#ff8cc6"/><rect x="7" y="6" width="1" height="1" fill="#ff8cc6"/><rect x="8" y="6" width="1" height="1" fill="#ff8cc6"/><rect x="9" y="6" width="1" height="1" fill="#e85fa5"/><rect x="10" y="6" width="1" height="1" fill="#e85fa5"/><rect x="11" y="6" width="1" height="1" fill="#b8266d"/><rect x="0" y="7" width="1" height="1" fill="#b8266d"/><rect x="1" y="7" width="1" height="1" fill="#ff8cc6"/><rect x="2" y="7" width="1" height="1" fill="#ff8cc6"/><rect x="3" y="7" width="1" height="1" fill="#ff8cc6"/><rect x="4" y="7" width="1" height="1" fill="#ff8cc6"/><rect x="5" y="7" width="1" height="1" fill="#ff8cc6"/><rect x="6" y="7" width="1" height="1" fill="#ff8cc6"/><rect x="7" y="7" width="1" height="1" fill="#ff8cc6"/><rect x="8" y="7" width="1" height="1" fill="#e85fa5"/><rect x="9" y="7" width="1" height="1" fill="#e85fa5"/><rect x="10" y="7" width="1" height="1" fill="#e85fa5"/><rect x="11" y="7" width="1" height="1" fill="#b8266d"/><rect x="1" y="8" width="1" height="1" fill="#b8266d"/><rect x="2" y="8" width="1" height="1" fill="#ff8cc6"/><rect x="3" y="8" width="1" height="1" fill="#ff8cc6"/><rect x="4" y="8" width="1" height="1" fill="#ff8cc6"/><rect x="5" y="8" width="1" height="1" fill="#ff8cc6"/><rect x="6" y="8" width="1" height="1" fill="#e85fa5"/><rect x="7" y="8" width="1" height="1" fill="#e85fa5"/><rect x="8" y="8" width="1" height="1" fill="#e85fa5"/><rect x="9" y="8" width="1" height="1" fill="#e85fa5"/><rect x="10" y="8" width="1" height="1" fill="#b8266d"/><rect x="2" y="9" width="1" height="1" fill="#b8266d"/><rect x="3" y="9" width="1" height="1" fill="#b8266d"/><rect x="4" y="9" width="1" height="1" fill="#b8266d"/><rect x="5" y="9" width="1" height="1" fill="#b8266d"/><rect x="6" y="9" width="1" height="1" fill="#b8266d"/><rect x="7" y="9" width="1" height="1" fill="#b8266d"/><rect x="8" y="9" width="1" height="1" fill="#b8266d"/><rect x="9" y="9" width="1" height="1" fill="#b8266d"/></svg></i><span>0</span><b hidden></b>'; pill.addEventListener('click', open); document.body.appendChild(pill);
  new MutationObserver(refresh).observe(document.body, { attributes: true, attributeFilter: ['data-screen', 'class'], childList: true });
  setInterval(refresh, 15000); setTimeout(refresh, 1500); setTimeout(refresh, 4000); refresh();
 }
 // 처음 켰을 때 선물 한 번(이 버전을 처음 연 모든 사람에게). 홈이 보이면 알려요
 async function welcome() { if (rec.welcome || !await award(record => { if (!record.welcome) { record.welcome = true; return cfg.welcome; } })) return; setTimeout(() => toast(ptn('젤리 {n}개를 선물로 받았어요!', { n: cfg.welcome })), 1200); }
 function init() { buildPill(); loadCfg().then(() => { welcome(); refresh(); }); }
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
 // 산 젤리 넣기: 영수증마다 한 번만(중간에 꺼져도 이어서)
 function creditReceipt(tx, n) {
   return typeof tx === 'string' && !!tx.trim() && Number.isSafeInteger(n) && n > 0 &&
     IslandLife.serial(() => IslandLife.changeJelly(n, {receipt: tx}));
 }
 window.SlimeJelly = { creditReceipt, get count() { return count(); }, add, spend, open, get cfg() { return cfg; } };
})();
