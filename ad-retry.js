/* 게임 끝 화면의 "다시 하기": 보상형 광고를 끝까지 보면 다시 해요(프리미엄·광고 없는 곳은 바로).
   사용자 11/19: 게임마다 하루 3판까지는 광고 없이 다시 해요(버튼에 "다시 하기 (무료 N)"). 그다음부터 젤리·광고.
   AdRetry.wire(버튼, 다시하기함수) — 버튼 글자를 "📺 광고 보고 다시 하기"로 바꾸고, 광고를 안 끝까지 보면 다시 하지 않아요 */
(function () {
  const P = window.parent !== window ? window.parent : window, T = s => (window.I18N && I18N.lang !== 'ko' && I18N.t) ? I18N.t(s) : s;
  const free = () => true; /* 11/19 사용자 '광고 크게 풀기': 다시 하기는 늘 광고 없이 */
  const freeOld = () => { try { return !P.slimeRewardAd || (P.SlimePremium && P.SlimePremium.active) || !!(P.slimeGoldDay && P.slimeGoldDay()); } catch (e) { return true; } };
  // 하루 무료 횟수: 게임(파일 이름)마다 따로, 기기 날짜 기준으로 세요
  const FREE_PER_DAY = 3, game = (location.pathname.split('/').pop() || 'game').replace(/\.html$/, ''), KEY = 'slime-retry-free';
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  const used = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '{}'); return v && v.day === today() ? (+v[game] || 0) : 0; } catch (e) { return 0; } };
  const use = () => { try { let v = JSON.parse(localStorage.getItem(KEY) || '{}'); if (!v || v.day !== today()) v = { day: today() }; v[game] = (+v[game] || 0) + 1; localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {} };
  const freeLeft = () => Math.max(0, FREE_PER_DAY - used());
  function wire(btn, again) { if (!btn) return; const pass = () => { try { return P.slimeAdPass ? P.slimeAdPass.count : 0; } catch (e) { return 0; } }, label = () => { const n = pass(), f = freeLeft(); btn.textContent = free() ? T('다시 하기') : f > 0 ? T('다시 하기') + ' (' + T('무료') + ' ' + f + ')' : n > 0 ? '🫧 ' + T('젤리로 다시 하기') + ' (' + n + ')' : '📺 ' + T('광고 보고 다시 하기'); }; label(); btn.addEventListener('pointerenter', label); window.addEventListener('focus', label); /* 무료 판 → 젤리 → 광고 차례 */
    new MutationObserver(() => { if (btn.offsetParent) label(); }).observe((btn.parentElement && btn.parentElement.closest('[id]')) || document.body, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] }); /* 끝 화면이 뜰 때 남은 무료 횟수로 다시 써요 */
    let busy = false;
    btn.onclick = async () => { if (busy) return; if (free()) { const frame = window.frameElement; busy = true; try { const ad = P !== window && P.slimeAdBreak?.('retry', true); if (ad?.then) await ad; } catch (e) {} finally { busy = false; } if (btn.isConnected && (!frame || frame.isConnected)) again(); return; } /* 12/6 다시 하기는 쉬는 자리(40초 넘게 논 판만, 나머지 광고 규칙 그대로) */ if (freeLeft() > 0) { use(); again(); label(); return; } busy = true; btn.disabled = true; let r = 'open'; try { r = await P.slimeRewardAd(); } catch (e) { r = 'open'; } busy = false; btn.disabled = false;
      if (r === 'open') { again(); label(); } else if (r === 'busy') { label(); } else { btn.textContent = T('광고를 끝까지 보면 다시 할 수 있어요'); setTimeout(label, 2200); } }; }
  window.AdRetry = { wire, freeLeft };
})();
