// 한국어 확인창(시스템 confirm은 버튼이 "Cancel / Ok" 영어로 나와요). koConfirm(메시지).then(ok => ...)
window.koConfirm = (msg, yes = '삭제', no = '취소') => new Promise(res => {
  const d = document.createElement('div'); d.className = 'ko-confirm';
  d.style.cssText = 'position:fixed;inset:0;z-index:99999;display:grid;place-items:center;background:#5a1f4766;padding:24px;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none';
  d.innerHTML = '<div style="width:min(300px,100%);background:#fff0f9;border:3px solid #ae387e;box-shadow:0 6px 0 #853779;padding:18px 16px;display:grid;gap:14px;text-align:center;font:800 15px ui-monospace,\'Noto Sans KR\',monospace;color:#85255f"><p style="margin:0;line-height:1.5"></p><div style="display:flex;gap:8px"><button data-v="0" style="flex:1;padding:11px 6px;font:inherit;border:3px solid #ae387e;background:#fff2fa;color:#85255f;border-radius:0"></button><button data-v="1" style="flex:1;padding:11px 6px;font:inherit;border:3px solid #a52770;background:linear-gradient(120deg,#ffb1db,#f573bf);color:#fff;border-radius:0"></button></div></div>';
  d.querySelector('p').textContent = msg; d.querySelector('[data-v="0"]').textContent = no; d.querySelector('[data-v="1"]').textContent = yes;
  const done = v => { d.remove(); document.removeEventListener('keydown', key, true); res(v); };
  const key = e => { if (e.key === 'Escape') { e.stopPropagation(); done(false); } }; // Esc·안드로이드 뒤로 = 취소
  const shownAt = performance.now(); // 뜬 뒤 0.35초는 탭을 안 받아요: 톡톡 두 번 누른 두 번째 탭이 질문을 읽기도 전에 '지우기'·'열기'를 눌러 버렸어요
  d.addEventListener('click', e => { if (performance.now() - shownAt < 350) return; const b = e.target.closest('button'); if (!b && e.target !== d) return; done(!!b && b.dataset.v === '1'); });
  document.addEventListener('keydown', key, true);
  d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
  document.body.appendChild(d); d.querySelector('[data-v="0"]').focus();
});
