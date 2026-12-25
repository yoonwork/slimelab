/* 슬라임랩 웹 서비스워커 (build_web.sh 가 __VER__·__SHELL__ 을 채워요)
   - 설치할 때: 홈 화면에 필요한 파일(SHELL)만 미리 받아요 — 380MB 전부 받지 않아요
   - 페이지·코드(html/js/css/json): 인터넷 먼저, 안 되면 저장본(오프라인에서도 열림)
   - 그림·소리·모델: 저장본 먼저(한 번 받은 건 다시 안 받음). 새 빌드에서 바뀐 파일만 sw-assets.json 해시로 골라 지워요
   - Range 요청(<audio> 스트리밍)은 건드리지 않아요 */
const VER = "b49b3d1099";
const SHELL = 'slime-shell-' + VER, RT = 'slime-rt', META = 'slime-meta';
const SHELL_FILES = ["index.html","os.html","os.css","os.js","os-games.js","manifest.webmanifest","web-icons/icon-192.png","web-platform.js","web-icons/icon-180.png","web.css","compat.js","i18n-strings.js","i18n.js","i18n-138.js","i18n-139.js","discovery.css","popup-skin.css?v=8","aero-skin.css?v=1","aero-approved.css?v=5","aero-gallery.css","sound-setting.js","audio-unmute.js","web-late.css","recipe-storage.js","ball-shelf.js","phonecase-album.js","craft-catalog.js","recipe-preview.js","pixel-icons.js","slime-optics.js","gel-renderer.js","app-shell.css","material.css","princess.css","smooth-shell.css","pixel-ui.css","ios-safe-area.css","i18n.css","premium.css","jelly-skin.css","keycap-btn.css","pixel-ui.js","motion-bg.js","wall-bg.js","aero-ocean.js?v=2","aero-approved.js?v=5","myroom-topdown/theme-choice.css?v=1223","myroom-topdown/theme-choice.js","myroom-topdown/room-slots.js","myroom-topdown/layout-updates.js","homescreen.js?v=room49","home-notices.js","island/economy.js","island/season.js","island/life.js","monetization.js","energy-store.js","ko-confirm.js","checkin.js","jelly.js","mission.js","slime-rank.js","stats.js","game-center.js","toy-count.js","key-rewards.js","winter.js","make-challenge.js","contest.js","restore-bests.js","review-ask.js","share-card.js","share-video.js","feel-audio.js?v=1225g","discovery.js","home-promo.js","photo-toy.js","sand-toy.js","comeback.js","radio.js","emoji-art.js","island/state.js","island/places.js","island/lang.js?only=.sl-inv","island/invitation.js","web-ads.js"];
const CODE = /\.(html?|m?js|css|json|webmanifest)$/i;
const MAX_RT = 3000;

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(SHELL);
    await Promise.all(SHELL_FILES.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    try { const r = await fetch('sw-assets.json', { cache: 'reload' }); if (r.ok) await (await caches.open(META)).put('next-assets', r); } catch (e) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('slime-shell-') && k !== SHELL) await caches.delete(k);
    // 바뀐 그림·소리만 저장본에서 빼요
    try {
      const m = await caches.open(META), nx = await m.match('next-assets');
      if (nx) {
        const next = await nx.clone().json(), prevR = await m.match('assets'), prev = prevR ? await prevR.json() : null;
        if (prev) {
          const rt = await caches.open(RT);
          for (const req of await rt.keys()) {
            const p = decodeURIComponent(new URL(req.url).pathname).replace(/^\//, '').normalize('NFC');
            if (prev[p] !== next[p]) await rt.delete(req);
          }
        }
        await m.put('assets', nx);
      }
    } catch (e) {}
    await self.clients.claim();
  })());
});

let puts = 0;
async function trim() {
  if (++puts % 50) return;
  const rt = await caches.open(RT), keys = await rt.keys();
  for (let i = 0; i < keys.length - MAX_RT; i++) await rt.delete(keys[i]);
}
async function save(req, res) {
  if (!res || res.status !== 200 || res.type !== 'basic') return;
  try { await (await caches.open(RT)).put(req, res); trim(); } catch (e) {}
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.endsWith('/sw.js') || url.pathname.endsWith('/sw-assets.json')) return;
  const code = req.mode === 'navigate' || CODE.test(url.pathname);
  e.respondWith((async () => {
    if (code) {
      try {
        const res = await fetch(req);
        if (res.ok) e.waitUntil(save(req, res.clone()));
        return res;
      } catch (err) {
        const hit = await caches.match(req) || await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        throw err;
      }
    }
    const hit = await caches.match(req) || await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const res = await fetch(req);
    if (res.ok) e.waitUntil(save(req, res.clone()));
    return res;
  })());
});
