// 11/24 슬라임섬 초대장(코덱스 시제품 modal.js 대사). 홈 화면이 준비되면 아직 수락 안 한 사람에게 한 번 띄워요.
// 닫으면 이번 실행에서는 다시 안 떠요(다음에 앱을 켜면 또 와요). 「슬라임섬으로 출발!」 → 마당 첫 도착.
// 이미 연구실을 지은 사람(state.js가 accepted로 옮겨 둠)에게는 안 떠요.
(function () {
  const I = window.SlimeIsland; if (!I) return;
  const SEEN = 'slimelab.island.invite.session';
  const shownNow = () => { try { return sessionStorage.getItem(SEEN) === '1'; } catch (e) { return false; } };
  const markNow = () => { try { sessionStorage.setItem(SEEN, '1'); } catch (e) {} };
  // 12/10 사용자 '왜 여기에도 편지가 있징': 12/09 폰 시험판(초대장 다시 보기)이 '받음' 기록만 지워 둬서 섬에 이미 와 본 사람에게도 켤 때마다 떴어요.
  // 섬에 도착한 적(arrived)이 있으면 받은 걸로 되돌리고, 시험판이 남긴 표시도 치워요.
  try { const s0 = I.story(); if (!s0.accepted && s0.arrived) I.setStory({ accepted: s0.arrived }); localStorage.removeItem('slimelab.devreinvite.wait'); } catch (e) {}
  if (I.story().accepted || shownNow()) return;
  // 12/09 사용자: 그동안 하던 사람은 수고하셨다·숨은 공간 많더라·함께 고쳐 나가자 / 처음 온 사람은 안녕하세요·새 소장님 소식·저는 토끼·망가진 곳 많지만 소장님 집은 괜찮으니 걱정 마세요 → GPT 두 판. 옛 글 www/백업/초대장두판_1209/
  // 판은 이 스크립트가 페이지를 처음 불러올 때 한 번 정해서 저장해요(출석·젤리·만들던 슬라임은 첫 실행에서도 몇 초 뒤에 생겨서, 편지가 뜰 때 재면 새 사람도 'old'로 나와요).
  function veteran() { // 이 실행 '전'부터 쓰던 흔적(읽기만)
    try {
      const g = (k) => localStorage.getItem(k);
      if ((+g('slime-launches') || 0) >= 2) return true; // 폰 앱 켠 횟수: comeback.js가 먼저 지금 것까지 세서 처음이면 1
      if (['slime-checkin', 'slime-jelly', 'slime-touched', 'clear-slime-draft', 'clear-slimes'].some((k) => g(k) !== null)) return true; // 지난번 실행에서만 생기는 기록
      let r = null; try { r = JSON.parse(g('slime-review') || 'null'); } catch (e) {}
      const today = new Date().toISOString().slice(0, 10); // review-ask.js와 같은 UTC 날짜
      return !!(r && ((Array.isArray(r.days) && r.days.some((d) => d !== today)) || +r.closes > 0)); // 다른 날 켠 적·장난감 놀고 돌아온 적
    } catch (e) { return false; }
  }
  const KIND = 'slimelab.invite.kind';
  const kind = (() => { // 'old' 그동안 하던 사람 | 'new' 처음 온 사람. 한 번 정하면 그대로
    let k = null; try { k = localStorage.getItem(KIND); } catch (e) {}
    if (k === 'old' || k === 'new') return k;
    k = veteran() ? 'old' : 'new';
    try { localStorage.setItem(KIND, k); } catch (e) {}
    return k;
  })();
  // 줄 글자는 island/lang/<언어>.json 키와 똑같아야 번역돼요
  const LETTER = {
    old: { title: '소장님, 차는 두 잔이에요', paras: [
      ['그동안 슬라임 만드느라 수고하셨어요.', '저는 분홍 귀가 제일 긴 토끼예요.'],
      ['제가 우리 섬을 둘러봤어요.', '숨어 있던 곳이 참 많더라고요.', '풀숲 뒤엔 반짝이는 연못이 있었어요.', '연못가 나무 다리는 조금 내려앉았어요.'],
      ['우리 함께 하나씩 고쳐 나가요.', '다 고치면 정자에서 나란히 차 마셔요.', '오시는 날엔 제가 마중 갈게요.', '제 귀부터 보일 거예요!']], ps: null },
    new: { title: '창가에 켜 둔 등불', paras: [
      ['안녕하세요, 새 소장님!', '곧 오신다고 햄스터가 알려 줬어요.', '저는 분홍 귀가 제일 긴 토끼예요.'],
      ['여기는 슬라임섬이에요.', '오랫동안 아무도 섬을 돌보지 않았어요.', '그래서 여기저기 망가진 곳이 많아요.'],
      ['하지만 소장님 집은 튼튼해요.', '걱정 마세요. 창가에 등불도 켰어요.', '오시는 날엔 제가 마중 갈게요.', '그 불빛까지 나란히 걸어요.']], ps: null },
  };

  const css = document.createElement('style');
  css.textContent = `
.sl-inv{position:fixed;inset:0;z-index:2147482500;display:grid;place-items:center;background:rgba(80,30,55,.45);padding:max(16px,env(safe-area-inset-top)) 16px max(16px,env(safe-area-inset-bottom));box-sizing:border-box;font-family:Galmuri11,system-ui,sans-serif}
.sl-inv .env{all:unset;display:block;width:min(86vw,360px);cursor:pointer;animation:slInvBob 1.6s ease-in-out infinite;-webkit-tap-highlight-color:transparent}
.sl-inv .env::before,.sl-inv .env::after{display:none!important;content:none!important}
.sl-inv .env,.sl-inv .env:focus,.sl-inv .env:focus-visible{outline:none!important;box-shadow:none!important} /* 11/24 사용자: 하얀 테두리 지우기 */
.sl-inv .env img{width:100%;display:block;image-rendering:pixelated}
@keyframes slInvBob{50%{transform:translateY(-6px)}}
.sl-inv .win{width:min(92vw,380px);max-height:86dvh;overflow:auto;background:#fffaf3;border:3px solid #95536d;border-radius:8px;box-shadow:0 6px 0 rgba(0,0,0,.15);color:#6b1f43}
.sl-inv .tb{display:flex;align-items:center;justify-content:space-between;background:#f4a6c3;padding:6px 8px 6px 12px;font-weight:700}
.sl-inv .tb button{width:38px;height:38px;border:0;border-radius:8px;background:#fff6f0;color:#a8336a;font:700 16px system-ui;box-shadow:0 0 0 2px #ae387e}
.sl-inv .body{padding:16px 16px 18px;display:flex;flex-direction:column;gap:10px;font-size:14px;line-height:1.6;word-break:keep-all}
.sl-inv h2{margin:0 0 2px;font-size:17px;color:#a8336a}
.sl-inv p{margin:0}
.sl-inv p.ps{margin-top:2px;padding:8px 10px;border:2px dashed #e7a3bf;border-radius:8px;background:#fff1f6;font-size:13px;color:#8a2a57;text-wrap:balance}.sl-inv p.ps>span{display:block;text-wrap:balance}html:lang(ja) .sl-inv .body,html:lang(zh) .sl-inv .body{word-break:normal;line-break:strict}.sl-inv .body{overflow-wrap:anywhere} /* 12/09 일본어 편지가 칸 밖으로 30px 넘침: keep-all은 한국어만 */ /* 12/09 폰 사진: '있어요.'·'주실래요?'가 혼자 떨어져서 줄을 고르게 */
.sl-inv .go{align-self:center;margin-top:6px;min-height:48px;padding:0 22px;border-radius:14px;border:3px solid #a8336a;background:#e0457b;color:#fff;font:700 16px Galmuri11,system-ui,sans-serif;box-shadow:0 4px 0 #a8336a}
.sl-inv .go:active{transform:translateY(2px);box-shadow:0 2px 0 #a8336a}
/* 12/09 키 작은 폰(아이폰 SE·작은 갤럭시)에서 긴 언어(독일어 등)도 '출발' 단추까지 한 화면에 보이게 조금 촘촘하게 */
@media (max-height:740px){.sl-inv .body{padding:12px 14px 14px;gap:7px;font-size:13px;line-height:1.48}.sl-inv h2{font-size:15px}.sl-inv p.ps{font-size:12px;padding:6px 8px}.sl-inv .go{min-height:44px;margin-top:2px}.sl-inv .tb{padding:4px 6px 4px 10px}.sl-inv .tb button{width:34px;height:34px}}
@media (max-height:660px){.sl-inv .body{gap:5px;padding:10px 12px 12px;line-height:1.4}.sl-inv h2{font-size:14px}.sl-inv p.ps{margin-top:0}.sl-inv .go{min-height:42px}}`;
  document.head.appendChild(css);

  let el = null;
  function close() { if (el) { el.remove(); el = null; } }
  function envelope() {
    el = document.createElement('div'); el.className = 'sl-inv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '슬라임섬에서 초대장이 도착했어요!');
    // 홈 화면의 버튼 꾸밈(분홍 테두리·그림자)이 봉투에 씌워지지 않게 버튼 대신 그림 칸으로 만들어요
    const b = document.createElement('div'); b.className = 'env'; b.tabIndex = 0; b.setAttribute('role', 'button'); b.setAttribute('aria-label', '초대장 펼치기');
    b.innerHTML = '<img src="island/art/envelope.webp" alt="분홍 슬라임 봉인과 딸기 우표가 붙은 도트 봉투">';
    b.onclick = (e) => { e.stopPropagation(); letter(); };
    b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); letter(); } };
    el.onclick = (e) => { if (e.target === el) close(); };
    el.append(b); document.body.append(el); b.focus({ preventScroll: true });
  }
  function letter() {
    el.replaceChildren();
    const L = LETTER[kind] || LETTER.new;
    const w = document.createElement('article'); w.className = 'win'; w.setAttribute('aria-labelledby', 'sl-inv-t');
    w.innerHTML = '<div class="tb"><strong id="sl-inv-t">♥ 토끼의 초대장</strong><button type="button" aria-label="초대장 닫기">×</button></div>' +
      /* 옛 한 판 편지(새 연구소장님께·소문이 배를 타고…·추신 숨은 공간)는 www/백업/초대장두판_1209/island/invitation.js */
      '<div class="body"><h2>' + L.title + '</h2>' +
      L.paras.map((p) => '<p>' + p.join('<br>') + '</p>').join('') +
      (L.ps ? '<p class="ps">' + L.ps.map((t) => '<span>' + t + '</span>').join('') + '</p>' : '') +
      '<button type="button" class="go">슬라임 연구소 가기</button></div>'; /* 12/09 사용자 '슬라임 섬으로 가는게 아니라 슬라임 연구소로 가야할꺼같아' (번역 있는 기존 문구) */
    w.querySelector('.tb button').onclick = close;
    w.querySelector('.go').onclick = () => {
      I.setStory({ accepted: I.story().accepted || Date.now() });
      close();
      if (typeof window.openBall === 'function') window.openBall('slimeresearch.html');
      else location.href = 'slimeresearch.html'; // 섬 첫 도착 이야기는 나중에 섬에 처음 들어갈 때 그대로 나와요(index.html !arrived)
    };
    el.append(w); w.querySelector('.go').focus({ preventScroll: true });
  }

  // 홈 화면이 다 뜨고, 다른 창(게임·출석 체크 등)이 없을 때 한 번
  function homeFree() { // home-notices.js 와 같은 기준: 다른 창·장난감·광고·메뉴가 없을 때만
    const b = document.body; if (document.hidden || (b.dataset.screen && b.dataset.screen !== 'home') || b.matches('.booting, .ball-open, .ad-showing') || document.getElementById('ballFrame')) return false;
    try { if (window.__toyGalOpen && window.__toyGalOpen()) return false; } catch (e) {}
    try { if (window.SlimeHomeNotices?.busy?.()) return false; } catch (e) {} /* 12/10 손님: 다른 창이 닫히고 6초 뒤에(한 번에 창 하나) */
    return !Array.from(document.querySelectorAll('.premium-sheet, .ko-confirm, .privacy-sheet, .hs-wdlg, .hs-menu, [role="dialog"], [role="alertdialog"], dialog[open]')).some((e) => e.getClientRects().length);
  }
  let calm = 0;
  const tick = setInterval(() => { // 한가한 홈일 때만 세요(게임을 하고 돌아와도 놓치지 않게)
    if (I.story().accepted || shownNow()) { clearInterval(tick); return; }
    calm = homeFree() ? calm + 1 : 0; if (calm < 2) return;
    clearInterval(tick); markNow(); envelope();
  }, 1500);
  // 뒤로가기·Esc로 닫기
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && el) close(); });
  const back = window.slimeBack; if (typeof back === 'function') window.slimeBack = function () { if (el) { const shown = el.isConnected; close(); if (shown) return true; } return back.apply(this, arguments); }; // 12/09 홈이 초대장을 먼저 지웠으면(섬 타일) 뒤로가기를 삼키지 않아요
})();
