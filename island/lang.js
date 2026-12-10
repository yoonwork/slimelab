// 11/24 사용자: 섬·연구소 글자도 앱 언어를 따라요. 한국어면 아무것도 안 해요. 번역표는 island/lang/<언어>.js(없는 언어는 영어).
// 화면에 들어오는 글자(글·버튼·이름표)를 표에서 찾아 바꿔요. {1} {2} 자리는 숫자나 물건 이름.
(function () {
  const HAVE = ['en', 'ja', 'zh-Hans', 'zh-Hant', 'es', 'pt-BR', 'fr', 'de', 'id', 'vi', 'th', 'ru', 'it', 'tr', 'pl', 'ar', 'hi', 'nl', 'sv', 'da', 'nb', 'fi', 'hu', 'cs', 'sk', 'ro', 'hr', 'el', 'uk', 'ms', 'fil', 'bn', 'mr', 'ta', 'te', 'fa', 'he', 'ur', 'ca'], H = /[가-힣]/, me = document.currentScript && document.currentScript.src || '', base = me.replace(/lang\.js.*$/, 'lang/'), ONLY = (/only=([^&]+)/.exec(me) || [])[1] || '';
  const lang = (() => {
    let f = null; try { f = new URLSearchParams(location.search).get('lang') || localStorage.getItem('slime-lang'); } catch (e) {}
    for (const raw of f ? [f] : navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']) { const l = String(raw).toLowerCase(); if (l.startsWith('ko')) return 'ko'; if (l.startsWith('zh')) return /hant|tw|hk|mo/.test(l) ? 'zh-Hant' : 'zh-Hans'; const b = ({ pt: 'pt-BR', in: 'id', no: 'nb', nn: 'nb', iw: 'he', tl: 'fil' })[l.split('-')[0]] || l.split('-')[0]; return HAVE.includes(b) ? b : 'en'; }
    return 'en';
  })();
  window.SlimeTr = (s) => s; window.SlimeTrLang = lang; if (lang === 'ko') return;
  if (ONLY) try { if ((JSON.parse(localStorage.getItem('slimelab.island.v1') || 'null') || {}).accepted) return; } catch (e) {} // 홈 화면: 초대장을 볼 일이 없으면 번역표를 안 읽어요
  if (!ONLY) document.documentElement.lang = lang;
  const load = (l) => { try { const x = new XMLHttpRequest(); x.open('GET', base + l + '.json', false); x.send(); if (x.status === 0 || x.status === 200) return JSON.parse(x.responseText); } catch (e) {} return null; };
  const D = load(lang) || load('en'); if (!D) return;
  if (!ONLY) Object.assign(D,load('../yard-'+lang));
  const trim = (s) => s.split('\n').map((x) => x.trim()).join('\n').trim(), esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  let RX = null; const rx = () => RX || (RX = Object.keys(D).filter((k) => k.includes('{1}')).sort((a, b) => b.replace(/\{\d\}/g, '').length - a.replace(/\{\d\}/g, '').length).map((k) => [new RegExp('^' + esc(k).replace(/\\\{\d\\\}/g, /^\{1\}(개|마리)$/.test(k) ? '([\\d,]+)' : k === '{1} {2}개' ? '(\\d+(?=개)|.+(?= ))' : '([^\\n]*?)') + '$'), D[k]]));
  const name = () => { try { return String((JSON.parse(localStorage.getItem('slimelab.island.v1') || 'null') || {}).name || '').trim(); } catch (e) { return ''; } };
  const memo = new Map();
  function find(t, deep) {
    if (Object.prototype.hasOwnProperty.call(D, t) && D[t]) return D[t]; if (deep > 3) return null;
    for (const [re, v] of rx()) { const m = re.exec(t); if (!m || !m[0]) continue; let ok = true; const parts = m.slice(1).map((p) => { if (!H.test(p) || p === name()) return p; const q = find(p, deep + 1) || find(p.replace(/[을를이가]$/, ''), deep + 1) || find(p.replace(/ [0-9]+$/, ''), deep + 1); if (!q) ok = false; else if (/ [0-9]+$/.test(p) && !/[0-9]$/.test(q)) return q + p.match(/ [0-9]+$/)[0]; return q; }); if (ok) return v.replace(/\{(\d)\}/g, (a, n) => parts[n - 1]); }
    return null;
  }
  const BOSS = { ja: '所長さん', 'zh-Hans': '所长', 'zh-Hant': '所長' }[lang] || 'Director';
  function tr(s) {
    if (!s || !H.test(s)) return s; if (memo.has(s)) return memo.get(s);
    const n = name(); let t = trim(s), out = find(t, 0), named = false;
    if (!out && n && H.test(t)) { const back = t.replace(n + ' 연구소장님', '연구소장님').replace(n + ' 소장님', '소장님'); if (back !== t) { out = find(back, 0); named = !!out; } }
    if (!out) { const m = /^(.*?)([ ]?)(\d+)$/.exec(t); if (m && H.test(m[1])) { const q = find(m[1].trim(), 0); if (q) out = q + ' ' + m[3]; } }
    if (out && named && !out.includes(n)) out = out.replace(new RegExp('(the )?' + BOSS, 'i'), BOSS === 'Director' ? 'Director ' + n : n + BOSS);
    if (!out && t.includes(' · ')) { const q = t.split(' · ').map((p) => H.test(p) ? find(p, 0) || (/^(.*?) ?(\d+)$/.exec(p) ? tr(p) : '') : p); if (q.every((p) => p && !H.test(p))) out = q.join(' · '); }
    if (!out) { if (window.SlimeTrMiss) window.SlimeTrMiss.add(t); return s; }
    out = s.match(/^\s*/)[0].replace(/\n\s*/g, '') + out + s.match(/\s*$/)[0].replace(/\n\s*/g, ''); memo.set(s, out); if (memo.size > 1500) memo.clear(); return out;
  }
  window.SlimeTr = tr; if (new URLSearchParams(location.search).get('langmiss')) window.SlimeTrMiss = new Set();
  const ATTR = ['aria-label', 'alt', 'title', 'placeholder'], SKIP = { SCRIPT: 1, STYLE: 1, INPUT: 1, TEXTAREA: 1 };
  const text = (n) => { const p = n.parentNode; if (p && SKIP[p.nodeName]) return; const a = n.nodeValue; if (a && H.test(a)) { if (p && p.closest && p.closest('[data-notr]')) return; const b = tr(a); if (b !== a) n.nodeValue = b; } };
  const attrs = (e) => { if (e.nodeName !== 'SCRIPT') for (const k of ATTR) { const a = e.getAttribute(k); if (a && H.test(a)) { const b = tr(a); if (b !== a) e.setAttribute(k, b); } } };
  const inside = (n) => !ONLY || (n.nodeType === 1 ? n : n.parentElement)?.closest?.(decodeURIComponent(ONLY));
  function walk(n) { if (!inside(n)) return; if (n.nodeType === 3) return text(n); if (n.nodeType !== 1 || SKIP[n.nodeName]) return n.nodeType === 1 ? attrs(n) : undefined; attrs(n); for (let c = n.firstChild; c; c = c.nextSibling) walk(c); }
  new MutationObserver((L) => { for (const m of L) { if (m.type === 'childList') m.addedNodes.forEach(walk); else if (inside(m.target)) m.type === 'characterData' ? text(m.target) : attrs(m.target); } }).observe(document, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
  if (!ONLY) walk(document.documentElement);
})();
