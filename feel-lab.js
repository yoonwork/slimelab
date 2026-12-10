/* 숨은 손맛 조절 화면. 일반 사용자에게는 없어요: 네이티브가 '개발용 설치'라고 답할 때만 열려요(출시판은 아무것도 안 만들어요).
   여는 법: 화면 위쪽 가운데를 4초 안에 5번 톡톡톡톡톡.
   슬라이더를 움직이면 바로 적용돼요. 위쪽 판이나 뒤의 장난감을 문질러 보고, 마음에 들면 저장해요. 다시 빌드할 필요가 없어요.
   저장한 값은 이 폰에만 있어요. 출시판에 넣으려면 '값 복사'로 복사해서 feel-materials.js에 옮겨 적어요. */
(function () {
  'use strict';
  if (window.SlimeFeelLab || window.parent !== window) return;
  const S = window.SlimeFeel, M = window.FeelMaterials;
  if (!S || !M || !S.ready) return;
  const TUNE_KEY = 'slime-feel-tune-v1';

  S.ready.then(info => {
    if (!info.debug) return; // 출시판은 여기서 끝이에요
    let root = null, knocks = [], tune = { materials: {} }, name = 'jelly', dirty = false, raf = 0, detachPad = null;

    const copyTune = t => JSON.parse(JSON.stringify(M.sanitize(t)));
    const MODE_NAME = { core: '끊기지 않는 진동', ticks: '짧은 톡톡(세기 조절 안 되는 폰)', haptics: '옛 진동(새 플러그인 없음)', vibrate: '브라우저 진동', none: '이 기기는 진동 없음', pending: '준비 중' };
    const css = `
#feelLab{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;pointer-events:none;font:13px/1.35 -apple-system,system-ui,sans-serif;color:#f6f2fa;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
#feelLab *{box-sizing:border-box}
#feelLab .fl-pad{flex:1 1 auto;min-height:120px;margin:calc(env(safe-area-inset-top) + 6px) 10px 8px;border:2px dashed rgba(255,255,255,.55);border-radius:18px;background:rgba(20,16,25,.45);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;pointer-events:auto;touch-action:none}
#feelLab.pass .fl-pad{display:none}
#feelLab.pass .fl-panel{margin-top:auto}
#feelLab .fl-pad b{font-size:15px;font-weight:600}
#feelLab .fl-pad small{opacity:.7}
#feelLab .fl-panel{flex:0 0 auto;height:min(62vh,560px);display:flex;flex-direction:column;background:rgba(22,18,28,.96);border-radius:16px 16px 0 0;pointer-events:auto;padding:8px 12px calc(env(safe-area-inset-bottom) + 8px)}
#feelLab.fold .fl-panel{height:auto}
#feelLab.fold .fl-body{display:none}
#feelLab .fl-head{display:flex;align-items:center;gap:6px;min-height:36px}
#feelLab .fl-head b{font-size:14px;margin-right:auto}
#feelLab .fl-dirty{color:#ffcf6e;font-size:12px}
#feelLab button,#feelLab select{font:inherit;color:#f6f2fa;background:#3a3345;border:0;border-radius:9px;min-height:34px;padding:0 10px}
#feelLab button:active{background:#5a5068}
#feelLab button[aria-pressed=true]{background:#d9649b;color:#fff}
#feelLab .fl-body{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:7px}
#feelLab .fl-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
#feelLab .fl-row select{flex:1 1 120px;min-width:0}
#feelLab .fl-seg{display:flex;gap:3px}
#feelLab .fl-meters{flex:0 0 auto;display:grid;grid-template-columns:auto 1fr 40px auto 1fr 40px;gap:3px 6px;align-items:center;font-size:11px;font-variant-numeric:tabular-nums}
#feelLab .fl-meters output{text-align:right}
#feelLab .fl-mode{grid-column:1/7;opacity:.75}
#feelLab .fl-meters i{display:block;height:7px;border-radius:4px;background:#3a3345;overflow:hidden;position:relative}
#feelLab .fl-meters i u{position:absolute;left:0;top:0;bottom:0;width:0;background:#7ee0c0}
#feelLab .fl-list{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding-right:22px}
#feelLab .fl-s{display:grid;grid-template-columns:1fr auto;gap:0 8px;padding:5px 0;border-top:1px solid rgba(255,255,255,.08)}
#feelLab .fl-s output{font-variant-numeric:tabular-nums;opacity:.85}
#feelLab .fl-s input{grid-column:1/3;width:100%;height:30px;margin:0;accent-color:#d9649b;touch-action:pan-y}
#feelLab .fl-tap{flex:0 0 auto;display:flex;gap:5px;overflow-x:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x;padding-bottom:2px}
#feelLab .fl-tap button{flex:0 0 auto;min-height:30px;padding:0 9px;font-size:12px}
#feelLab .fl-foot{flex:0 0 auto;display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
#feelLab .fl-foot button{padding:0 3px;font-size:12px}
#feelLab .fl-foot .fl-save{background:#d9649b;color:#fff}
#feelLab textarea{width:100%;height:96px;background:#0f0c13;color:#cfe;border:0;border-radius:8px;font:11px/1.3 ui-monospace,Menlo,monospace;padding:6px;-webkit-user-select:text;user-select:text}
#feelLabFlash{position:fixed;inset:0;background:#fff;z-index:2147483001;pointer-events:none}`;

    function mark(on) { dirty = on; const d = root && root.querySelector('.fl-dirty'); if (d) d.textContent = on ? '저장 안 됨' : ''; }
    function say(text) { const d = root.querySelector('.fl-dirty'); d.textContent = text; setTimeout(() => { if (root) mark(dirty); }, 1400); }
    function apply() { S._tuneAll(tune); }

    function fmt(v, step) { return step >= 1 ? String(Math.round(v)) : v.toFixed(step < .01 ? 3 : 2); }
    function renderSliders() {
      const list = root.querySelector('.fl-list'), now = M.get(name, tune), base = M.get(name, null);
      list.textContent = '';
      M.PARAMS.forEach(([k, label, lo, hi, step]) => {
        const row = document.createElement('label'); row.className = 'fl-s';
        const title = document.createElement('span'); title.textContent = label;
        const val = document.createElement('output'); val.textContent = fmt(now[k], step);
        const inp = document.createElement('input'); inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = step; inp.value = now[k]; inp.setAttribute('aria-label', label);
        inp.addEventListener('input', () => {
          const v = +inp.value; val.textContent = fmt(v, step);
          const one = tune.materials[name] = tune.materials[name] || {};
          if (Math.abs(v - base[k]) < step / 2) delete one[k]; else one[k] = v;
          apply(); mark(true);
        });
        row.append(title, val, inp); list.append(row);
      });
    }
    function syncLevel() { root.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.level === S.level()))); }

    // 움직임을 숫자로 보여 줘요(손으로 느낀 것과 맞춰 볼 수 있게)
    function meters() {
      if (!root) { raf = 0; return; }
      const st = S._busiest() || S._state(), q = sel => root.querySelector(sel);
      const set = (id, frac, text) => { q('#fl' + id + ' u').style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%'; q('#fl' + id + 'V').textContent = text; };
      set('Sp', st.speed / 2000, String(Math.round(st.speed))); set('Pr', st.press, st.press.toFixed(2));
      set('In', st.i, st.i.toFixed(3)); set('Sh', st.s, st.s.toFixed(2));
      q('#flMode').textContent = (MODE_NAME[st.mode] || st.mode) + ' · 지금 재질: ' + M.MATERIALS[st.material].name + ' · 빠르기 단위 pt/초';
      raf = requestAnimationFrame(meters);
    }

    function setPass(on) { root.classList.toggle('pass', on); root.querySelector('[data-a=pad]').textContent = on ? '연습판 쓰기' : '장난감 직접'; }

    function pick(n) { name = M.resolve(n); root.querySelector('#flMat').value = name; S.use(name); if (detachPad) detachPad(); detachPad = S.attach(root.querySelector('.fl-pad'), name); renderSliders(); }

    function syncTest() {
      // 슬로모션 촬영용: 소리, 번쩍임, 진동을 같은 순간에 내요. 찍어서 시간차를 재요.
      try {
        const AC = window.AudioContext || window.webkitAudioContext, ac = window.__feelLabAudio || (window.__feelLabAudio = new AC());
        if (ac.resume) ac.resume();
        const buf = ac.createBuffer(1, Math.ceil(ac.sampleRate * .004), ac.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (i % 2 ? 1 : -1) * (1 - i / d.length);
        const src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination); src.start();
      } catch (e) {}
      const f = document.createElement('div'); f.id = 'feelLabFlash'; document.body.append(f); setTimeout(() => f.remove(), 70);
      S.tap('keyDown');
    }

    function exportText() {
      const box = root.querySelector('.fl-list'), text = JSON.stringify(M.sanitize(tune), null, 1);
      let area = box.querySelector('textarea');
      if (!area) { area = document.createElement('textarea'); area.readOnly = true; box.prepend(area); }
      area.value = text; box.scrollTop = 0;
      try { navigator.clipboard.writeText(text).then(() => say('복사했어요'), () => say('위 글자를 복사해 주세요')); } catch (e) { say('위 글자를 복사해 주세요'); }
    }

    function act(a) {
      if (a === 'fold') { const on = root.classList.toggle('fold'); root.querySelector('[data-a=fold]').textContent = on ? '펴기' : '접기'; }
      else if (a === 'close') lab.close();
      else if (a === 'pad') setPass(!root.classList.contains('pass'));
      else if (a === 'save') { try { localStorage.setItem(TUNE_KEY, JSON.stringify(M.sanitize(tune))); mark(false); say('저장했어요'); } catch (e) { say('저장 못 했어요'); } }
      else if (a === 'reset') { delete tune.materials[name]; apply(); renderSliders(); mark(true); }
      else if (a === 'copy') exportText();
      else if (a === 'sync') syncTest();
    }

    function build() {
      if (!document.getElementById('feelLabCss')) { const st = document.createElement('style'); st.id = 'feelLabCss'; st.textContent = css; document.head.append(st); }
      root = document.createElement('div'); root.id = 'feelLab';
      const mats = Object.keys(M.MATERIALS).map(k => '<option value="' + k + '">' + M.MATERIALS[k].name + '</option>').join('');
      const levels = M.LEVEL_ORDER.map(l => '<button type="button" data-level="' + l + '">' + ({ off: '끄기', weak: '약', strong: '강' })[l] + '</button>').join('');
      const pats = Object.keys(M.PATTERNS).map(p => '<button type="button" data-pat="' + p + '">' + M.PATTERNS[p].name + '</button>').join('');
      root.innerHTML = '<div class="fl-pad"><b>여기를 문질러 보세요</b><small>천천히, 빠르게, 꾹 누르고 멈춰 보기</small></div>'
        + '<div class="fl-panel"><div class="fl-head"><b>손맛 조절</b><span class="fl-dirty"></span><button type="button" data-a="fold">접기</button><button type="button" data-a="close">닫기</button></div>'
        + '<div class="fl-body"><div class="fl-row"><select id="flMat" aria-label="재질">' + mats + '</select><div class="fl-seg">' + levels + '</div></div>'
        + '<div class="fl-meters"><span>빠르기</span><i id="flSp"><u></u></i><output id="flSpV"></output><span>누름</span><i id="flPr"><u></u></i><output id="flPrV"></output><span>세기</span><i id="flIn"><u></u></i><output id="flInV"></output><span>결</span><i id="flSh"><u></u></i><output id="flShV"></output><span id="flMode" class="fl-mode"></span></div>'
        + '<div class="fl-list"></div><div class="fl-tap"><button type="button" data-a="sync" aria-label="소리, 번쩍임, 진동을 한 번에(슬로모션 촬영용)">동시 시험</button>' + pats + '</div>'
        + '<div class="fl-foot"><button type="button" class="fl-save" data-a="save">저장</button><button type="button" data-a="reset">되돌리기</button><button type="button" data-a="pad">장난감 직접</button><button type="button" data-a="copy">값 복사</button></div></div></div>';
      document.body.append(root);
      root.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.a) act(b.dataset.a);
        else if (b.dataset.level) { S.setLevel(b.dataset.level); syncLevel(); }
        else if (b.dataset.pat) S.tap(b.dataset.pat);
      });
      root.querySelector('#flMat').addEventListener('change', e => pick(e.target.value));
      syncLevel();
    }

    const lab = window.SlimeFeelLab = {
      knock(x, y, w) {
        if (root || y > 110 || Math.abs(x - w / 2) > 90) { knocks = []; return; }
        const t = performance.now(); knocks = knocks.filter(k => t - k < 4000); knocks.push(t);
        if (knocks.length >= 5) { knocks = []; lab.open(); }
      },
      open() {
        if (root) return true;
        tune = copyTune(S._tune()); build();
        let cur = 'jelly'; try { cur = window.__feelMaterial || cur; } catch (e) {}
        pick(cur); mark(false);
        // 장난감이 열려 있으면 연습판을 치우고 진짜 장난감을 문질러요
        const toy = document.getElementById('ballFrame'); setPass(!!toy);
        if (!raf) raf = requestAnimationFrame(meters);
        return true;
      },
      close() {
        if (!root) return;
        if (dirty) {
          let keep = false; try { keep = window.confirm('저장하지 않은 값이 있어요. 저장할까요?'); } catch (e) {}
          if (keep) act('save');
          else { try { tune = copyTune(JSON.parse(localStorage.getItem(TUNE_KEY) || 'null')); } catch (e) { tune = copyTune(null); } apply(); }
        }
        if (detachPad) { detachPad(); detachPad = null; }
        root.remove(); root = null; dirty = false;
      },
    };
  });
})();
