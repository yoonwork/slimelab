/* 앱 안 평가(사용자 11/11, 11/12 고침): 애플·구글이 주는 별점 창을 기분 좋은 순간 뒤에 띄워요.
   조건: 장난감을 20초 넘게 갖고 논 게 3번(첫날이어도 돼요), 또는 왁뿌볼 PERFECT 같은 신나는 순간 뒤 한 번 더 놀고 홈으로 돌아왔을 때.
   한 번 물으면 120일 동안 다시 안 물어요. 실제로 창이 뜰지는 애플·구글이 정해요(1년에 3번까지). 웹·토스에서는 아무 일도 안 해요. */
(() => {
  const K = 'slime-review'; let s = {};
  try { s = JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch (e) { s = {}; }
  const save = () => { try { localStorage.setItem(K, JSON.stringify(s)); } catch (e) {} };
  const today = new Date().toISOString().slice(0, 10);
  s.days = Array.isArray(s.days) ? s.days : []; if (!s.days.includes(today)) { s.days.push(today); s.days = s.days.slice(-5); }
  if (!s.first) s.first = (s.days.length > 1 || +s.closes > 0) ? 1 : Date.now(); /* 12/10 손님: 처음 켠 첫 10분은 안 물어요(예전부터 쓰던 사람은 1) */
  s.closes = +s.closes || 0; s.good = +s.good || 0; save();
  let openAt = 0;
  document.addEventListener('slimeframe', e => { if (e.detail && e.detail.open) openAt = performance.now(); });
  window.slimeHappy = () => { s.happy = 1; save(); }; // 장난감 화면이 신나는 순간에 불러요(왁뿌볼 PERFECT 등)
  window.slimeReviewMoment = () => {
    s.closes++; if (openAt && performance.now() - openAt > 20000) s.good++; openAt = 0; save();
    const C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return false;
    const P = C.Plugins && C.Plugins.InAppReview; if (!P || !P.requestReview) return false;
    if (Date.now() - s.first < 10 * 6e4) return false;
    if (!(s.good >= 3 || s.happy || (s.days.length >= 2 && s.closes >= 3))) return false; // 11/15 리뷰가 안 들어와서 조금 더 일찍(창을 실제로 띄울지는 애플·구글이 정해요) · 12/10 손님: 맨 위 설명대로 3번
    if (s.asked && Date.now() - s.asked < 60 * 864e5) return false;
    if (document.body.classList.contains('ad-showing')) return false; /* 광고가 떠 있을 땐 묻지 않아요 */
    try { if (window.SlimeHomeNotices?.busy?.()) return false; } catch (e) {} /* 12/10 손님: 다른 창 바로 뒤에는 안 물어요 */
    s.asked = Date.now(); save();
    try { window.SlimeHomeNotices?.mark?.('review', 12000); } catch (e) {} /* 별점 창(앱 밖 창) 동안 홈 창들은 기다려요 */
    setTimeout(() => { try { const r = P.requestReview(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }, 900);
    return true;
  };
  // 11/15 시작 메뉴 '별점 남기기': 스토어 리뷰 화면을 바로 열어요(묻는 말·보상 없이 — 스토어 규칙)
  window.slimeOpenReview = () => {
    const C = window.Capacitor, plat = C && C.getPlatform && C.getPlatform();
    const url = plat === 'android' ? 'https://play.google.com/store/apps/details?id=com.clearslimelab.app' : 'https://apps.apple.com/app/id6817754472?action=write-review';
    s.asked = Date.now(); save();
    try { const w = window.open(url, '_blank'); if (!w) location.href = url; } catch (e) { location.href = url; }
  };
})();
