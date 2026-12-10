/* 11/21 키캡 누적 보상(요청서 '키캡 10만 클릭 보상').
   - 키캡을 누를 때마다(ToyCount 'key') 이 파일의 카운터가 같이 올라가요. 다시 깔면 0부터예요(중간 보상을 여러 번 받지 못하게, 서버 기록으로 되채우지 않아요).
   - 중간 보상(젤리·24시간·특별 스킨)은 아래 STEPS 설정값으로 이 기기에서 줘요. 한 번 받은 단계는 다시 안 줘요(slime-key-rewards).
   - 100,000번 '장난감 일반 광고 영구 제거'만 서버가 검증한 횟수로 줘요(/key/sync, /key/status). 같은 설치 ID면 다시 깔아도 돌려받아요.
   - 광고 제거 범위: 장난감·슬라임 잠금(보고 여는 광고)만. 게임·이어하기·다시 뽑기 같은 스스로 보는 보상형 광고와 머지·베이킹은 그대로.
   SlimeKeyRewards.toyAdFree() → 지금 장난감 광고가 꺼져 있는지 */
(() => {
  'use strict';
  if (window.SlimeKeyRewards) return;
  const STEPS = [ // 확정은 100000만. 나머지는 바꿀 수 있는 설정값(요청서 제안 그대로)
    {at: 1000, kind: 'jelly', n: 5},
    {at: 5000, kind: 'jelly', n: 15},
    {at: 10000, kind: 'toyAdFree24h'},
    // 30000 특별 키캡 스킨: 아직 스킨이 없어서 쉬어요(11/25 출시 점검)
    {at: 100000, kind: 'toyAdFreeForever', server: true},
  ];
  const K = 'slime-key-rewards', FOREVER = 'slime-toy-adfree', UNTIL = 'slime-toy-adfree-until', SKIN = 'slime-keycap-skin-special';
  const read = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  let st = Object.assign({n: 0, done: [], vt: 0}, read());
  const save = () => { try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {} };
  const T = s => window.I18N?.t ? window.I18N.t(s) : s;
  const fmt = n => n.toLocaleString('ko-KR');
  function toast(msg) {
    try { const t = document.createElement('div'); t.className = 'jelly-toast'; t.setAttribute('role', 'status'); t.textContent = msg; document.body.appendChild(t);
      setTimeout(() => t.classList.add('on'), 20); setTimeout(() => { t.classList.remove('on'); setTimeout(() => t.remove(), 300); }, 2800); } catch (e) {}
  }
  const forever = () => { try { return localStorage.getItem(FOREVER) === '1'; } catch (e) { return false; } };
  const until = () => { try { return +localStorage.getItem(UNTIL) || 0; } catch (e) { return 0; } };
  const toyAdFree = () => forever() || (Date.now() < until() && until() - Date.now() <= 24 * 3600e3 + 6e4); // 시계를 돌려도 24시간 넘게는 안 돼요
  const refreshLocks = () => { try { window.slimeMarkLocks?.(); window.slimeRefreshToyLocks?.(); document.dispatchEvent(new Event('slimetoyadfree')); } catch (e) {} };
  function grant(s) {
    if (st.done.includes(s.at)) return;
    if (s.server) return; // 영구 보상은 서버 확인 뒤(applyServer)
    st.done.push(s.at); save();
    if (s.kind === 'jelly') { try { window.SlimeJelly?.add(s.n); } catch (e) {} toast(T('키캡 {n}번!').replace('{n}', fmt(s.at)) + ' ' + T('젤리 {n}개').replace('{n}', s.n)); }
    else if (s.kind === 'toyAdFree24h') { try { localStorage.setItem(UNTIL, String(Math.max(until(), Date.now()) + 24 * 3600e3)); } catch (e) {} refreshLocks(); toast(T('키캡 {n}번!').replace('{n}', fmt(s.at)) + ' ' + T('24시간 장난감 광고 없음')); }
    else if (s.kind === 'keycapSkin') { try { localStorage.setItem(SKIN, '1'); } catch (e) {} toast(T('키캡 {n}번!').replace('{n}', fmt(s.at)) + ' ' + T('특별 키캡 스킨')); }
  }
  function applyServer(r) {
    if (!r || !r.ok) return;
    if (Number.isFinite(r.total)) { st.vt = r.total; save(); }
    if (Array.isArray(r.ent) && r.ent.includes('toy_adfree') && !forever()) {
      try { localStorage.setItem(FOREVER, '1'); } catch (e) {}
      if (!st.done.includes(100000)) { st.done.push(100000); save(); toast(T('키캡 100,000번!') + ' ' + T('장난감 광고 영원히 끝')); }
      refreshLocks();
    }
  }
  // 서버로 보낼 묶음: 누른 횟수, 실제 누른 시간(쉰 시간은 한 번에 2초까지만), 간격 흩어짐·가장 짧은 간격(자동 누르기 판별용)
  let b = null, last = 0, sendT = 0, sending = false;
  function tap() {
    const now = performance.now();
    st.n++; if (!(st.n % 25)) save();
    for (const s of STEPS) if (st.n >= s.at && !st.done.includes(s.at)) grant(s);
    if (!b) b = {n: 0, ms: 0, s1: 0, s2: 0, k: 0, min: 1e9};
    if (last && now - last < 2000) { const d = now - last; b.ms += d; b.s1 += d; b.s2 += d * d; b.k++; b.min = Math.min(b.min, d); } else if (last) b.ms += 2000;
    b.n++; last = now;
    if (b.n >= 200) send(); else { clearTimeout(sendT); sendT = setTimeout(send, 20000); }
  }
  // 못 보낸 묶음은 기기에 남겨 두고(앱을 꺼도) 1분 뒤 다시 보내요. 한 번에 3000번까지만 보내고 나머지는 다음에.
  const PEND = 'slime-key-pend', MAXB = 3000;
  const loadPend = () => { try { const p = JSON.parse(localStorage.getItem(PEND)); return p && p.n > 0 ? p : null; } catch (e) { return null; } };
  const savePend = p => { try { p && p.n > 0 ? localStorage.setItem(PEND, JSON.stringify(p)) : localStorage.removeItem(PEND); } catch (e) {} };
  let pend = loadPend(), retryT = 0;
  function merge(a, c) { if (!a) return c; if (!c) return a; return {n: Math.min(100000, a.n + c.n), ms: a.ms + c.ms, s1: a.s1 + c.s1, s2: a.s2 + c.s2, k: a.k + c.k, min: Math.min(a.min, c.min)}; }
  async function send() {
    clearTimeout(sendT);
    const R = window.SlimeRank; if (sending || !R?.keySync) return;
    pend = merge(pend, b); b = null; savePend(pend);
    if (!pend) return;
    const all = pend, n = Math.min(MAXB, all.n), f = n / all.n; // 3000번 넘게 쌓였으면 비율대로 나눠 보내요
    const out = {n, ms: all.ms * f, s1: all.s1 * f, s2: all.s2 * f, k: Math.round(all.k * f), min: all.min};
    sending = true;
    const mean = out.k ? out.s1 / out.k : 0, sd = out.k > 1 ? Math.sqrt(Math.max(0, out.s2 / out.k - mean * mean)) : 99;
    let keep = true, wait = 60000;
    try { const r = await R.keySync({n: out.n, ms: Math.round(out.ms), sd: Math.round(sd * 10) / 10, min: out.min < 1e9 ? Math.round(out.min) : 999});
      if (r && r.ok) { applyServer(r); keep = false; }
      else if (r && /^bad_/.test(r.error || '')) keep = false; // 서버가 받을 수 없는 묶음은 버려요
      else if (r && r.error === 'not_found') wait = 30 * 60000; // 서버에 아직 새 길이 없어요(배포 전): 30분에 한 번만 다시
    } catch (e) {} finally { sending = false; }
    if (!keep) { const rest = all.n - n; pend = rest > 0 ? {n: rest, ms: all.ms - out.ms, s1: all.s1 - out.s1, s2: all.s2 - out.s2, k: all.k - out.k, min: all.min} : null; savePend(pend); if (pend) { clearTimeout(retryT); retryT = setTimeout(send, 3000); } }
    else { clearTimeout(retryT); retryT = setTimeout(send, wait); } // 인터넷 안 됨·서버 바쁨·아직 새 서버 전: 1분 뒤 다시
  }
  // ToyCount.add('key')가 불릴 때 같이 세요(키캡 화면의 진짜 터치만 ToyCount로 와요: index.html 키캡 iframe pointerdown isTrusted)
  function hook() {
    const TC = window.ToyCount; if (!TC || TC.__keyHook) return !!TC;
    const add = TC.add.bind(TC); TC.add = (g, n = 1) => { add(g, n); if (g === 'key') for (let i = 0; i < n; i++) tap(); }; TC.__keyHook = 1; return true;
  }
  if (!hook()) addEventListener('load', hook);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); send(); } });
  addEventListener('pagehide', save);
  setTimeout(() => { try { window.SlimeRank?.keyStatus?.().then(applyServer).catch(() => {}); } catch (e) {} }, 3000);
  const endWatch = () => { const u = until() - Date.now(); if (u > 0 && u < 24 * 3600e3 + 6e4) setTimeout(() => { refreshLocks(); }, u + 500); }; endWatch(); document.addEventListener('slimetoyadfree', () => setTimeout(endWatch, 100));
  setTimeout(send, 5000); // 지난번에 못 보낸 묶음 // 켤 때 서버 권한 다시 확인(다시 깐 경우 돌려받기)
  window.SlimeKeyRewards = {
    STEPS, toyAdFree, forever, get count() { return st.n; }, get verified() { return st.vt; },
    next() { return STEPS.find(s => !st.done.includes(s.at)) || null; },
    get done() { return st.done.slice(); }
  };
})();
