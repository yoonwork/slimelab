/* 12/5 컬러링을 앱에 넣으며: 앱(부모 창)과 이어 주는 것만 모았어요 — 나가기·소리·사진 저장 */
(function () {
  var P = null; try { if (parent !== window) P = parent; } catch (e) {}
  window.CL = {
    // 앱 소리를 꺼 뒀으면 처음엔 조용히(달고나와 같아요)
    appSound: function () { try { var S = P && P.SlimeSound; if (S && S.on && !S.on()) return false; } catch (e) {} return true; },
    // 나가기: 게임 목록으로 돌아가요
    out: function () { try { if (P && typeof P.closeBall === 'function') { P.closeBall(); return; } } catch (e) {} location.href = '../index.html'; },
    // 다 칠한 그림을 사진으로: 앱이면 공유 창(사진에 저장), 아니면 브라우저 공유. 못 하면 false
    share: function (blob, name) {
      return new Promise(function (ok) {
        var C = (P && P.Capacitor) || window.Capacitor, Pl = C && C.Plugins, done = false, fin = function (v) { if (!done) { done = true; ok(v); } }; var tm = 0; // 앱 쪽(부모) 플러그인을 써요 — 응답이 안 오면 10초 뒤 그림 창으로
        if (C && C.isNativePlatform && C.isNativePlatform() && Pl && Pl.Filesystem && Pl.Share) {
          tm = setTimeout(function () { fin(false); }, 10000);
          var r = new FileReader();
          r.onload = function () {
            var b64 = String(r.result).split(',')[1];
            Pl.Filesystem.writeFile({ path: name, data: b64, directory: 'CACHE' }).then(function (f) { clearTimeout(tm); // 파일만 써지면 공유 창은 사용자가 닫을 때까지 기다려요
              return Pl.Share.share({ title: 'SLIME LAB', files: [f.uri] }).catch(function () {});
            }).then(function () { fin(true); }, function () { fin(false); });
          };
          r.onerror = function () { fin(false); };
          r.readAsDataURL(blob); return;
        }
        var file = null; try { file = new File([blob], name, { type: 'image/png' }); } catch (e) {}
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file], title: 'SLIME LAB' }).then(function () { ok(true); }, function (e) { ok(!!(e && e.name === 'AbortError')); });
          return;
        }
        ok(false);
      });
    }
  };
  // 번역된 글자가 칸보다 길면 글자 크기만 줄여요(7px까지) — 한국어는 그대로
  function fit(sel) {
    if ((document.documentElement.lang || 'ko').indexOf('ko') === 0) return;
    document.querySelectorAll(sel).forEach(function (el) {
      el.style.fontSize = ''; if (!el.offsetWidth) return;
      var f = parseFloat(getComputedStyle(el).fontSize) || 12, n = 0;
      while (el.scrollWidth > el.clientWidth && f > 7 && n++ < 20) { f -= .5; el.style.fontSize = f + 'px'; }
    });
  }
  var fitSel = '#tools span,#tools .key,.bar .key';
  CL.fit = function () { fit(fitSel); };
  var ft = 0; function later() { clearTimeout(ft); ft = setTimeout(CL.fit, 120); }
  addEventListener('resize', later); addEventListener('load', later); try { document.fonts && document.fonts.ready.then(later); document.fonts && document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', later); } catch (e) {}
  try { new MutationObserver(later).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] }); } catch (e) {}
  window.slimeBackSoft = function () { return !!(window.CLback && window.CLback()); }; // 앱 뒤로가기: 칠하는 화면이면 그림 목록부터
})();
