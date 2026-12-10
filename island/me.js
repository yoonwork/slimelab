// 11/24 사용자: 지도에 점 말고 '나'로. 옷장에서 고른 머리·옷 그림(myroom-topdown/wardrobe.js)을 그대로 빌려 와요.
// 옷장 코드가 그림을 'art/…' 로 찾아서, 방 폴더를 기준으로 하는 숨은 창에서 만들고 그림만 가져온 뒤 닫아요. 저장은 읽기만 해요.
(function () {
  window.SlimeMe = { load(over) { return new Promise((done) => {
    let f = null, n = 0, t = 0; const end = (v) => { clearInterval(t); if (f) f.remove(); done(v); };
    try {
      f = document.createElement('iframe'); f.hidden = true; f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
      const base = new URL('../myroom-topdown/', location.href === 'about:srcdoc' ? document.baseURI : location.href).href;
      f.srcdoc = '<!doctype html><base href="' + base + '"><script src="minimi-neck.js"><\/script><script src="minimi-details.js"><\/script><script src="wardrobe.js"><\/script>';
      document.body.appendChild(f);
      t = setInterval(() => {
        n++; let W = null; try { W = f.contentWindow.RoomWardrobe; } catch (e) {}
        if (W && W.strides) { const copy = (s) => { if (!s) return null; const c = document.createElement('canvas'); c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); return c; }; clearInterval(t); W.headSheet(W.look).catch(() => null).then((h) => (over && W.dress ? W.dress(over).catch(() => null) : Promise.resolve(null)).then((d) => end({ sheet: copy(d ? d.sheet : W.atlas(null)), walk: copy(d ? d.walk : W.strides), look: W.look, dressed: !!d, head: copy(h && h.sheet), neck: h && h.neck.map((v) => [v[0], v[1]]) }))); return; }
        if (n > 100) end(null);
      }, 80);
    } catch (e) { end(null); }
  }); } };
})();
