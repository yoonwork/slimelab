// 12/15 사용자: 아이패드에선 마이룸이 폰 크기로 가운데 작게 떠요 → 방·단추·조이패드를 통째로 화면에 맞게 키워요.
// transform 으로 키우면 engine.js 가 getBoundingClientRect 로 크기를 재서 방 그림도 선명하게 다시 그리고, 누른 자리 계산도 맞아요.
// 팝업(옷장·테마·보관함)은 body 에 붙어서 영향 없어요. 폰(짧은 변 700px 미만)은 그대로예요.
(function () {
  const main = document.querySelector('main'); if (!main) return;
  let last = 0;
  function fit() {
    const W = innerWidth, H = innerHeight;
    if (Math.min(W, screen.width, screen.height) < 700) { if (last) { main.style.transform = ''; last = 0; } return; }
    const w = main.offsetWidth, h = main.offsetHeight; if (!w || !h) return;
    const k = Math.max(1, Math.min(2.4, (W - 24) / w, (H - 12) / h));
    if (Math.abs(k - last) < 0.01) return;
    last = k;
    main.style.transformOrigin = 'top center';
    main.style.transform = k > 1.01 ? 'scale(' + k.toFixed(3) + ')' : '';
    dispatchEvent(new Event('resize'));
  }
  addEventListener('resize', () => requestAnimationFrame(fit));
  try { new ResizeObserver(() => requestAnimationFrame(fit)).observe(main); } catch (e) {}
  fit(); setTimeout(fit, 300);
})();
