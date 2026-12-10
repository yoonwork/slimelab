/* 이모지 → 우리 아이콘(img/emo). emoji-art.js가 씁니다 */
window.EMOJI_ART_MAP={"🏆": "trophy", "👑": "crown", "🫧": "bubble", "📺": "tv", "💎": "gem", "🎁": "gift", "🎨": "palette", "🌈": "rainbow", "✨": "sparkle", "💗": "heart", "💕": "hearts", "🎀": "ribbon", "⭐": "star", "🔒": "lock", "🔓": "unlock", "🎧": "headphone", "🗼": "tower", "☀": "sun", "🔥": "fire", "💧": "drop", "🍓": "strawberry", "🫐": "blueberry", "🍅": "tomato", "🍑": "peach", "🍇": "grape", "🍉": "watermelon", "🍎": "apple", "🍊": "orange", "🍌": "banana", "🥝": "kiwi", "🍋": "lemon", "🍒": "cherry", "🥭": "mango", "🍍": "pineapple", "🥑": "avocado", "🥬": "lettuce", "🧅": "onion", "🥟": "dumpling", "🍯": "honey", "🍬": "candy", "🟠": "orangedot", "🐚": "shell", "✋": "hand", "📷": "camera", "🎬": "clapper", "📦": "box", "🐻": "bear", "🦸": "hero", "🗑": "trash", "🔄": "refresh", "📖": "book", "✂": "scissors", "🌿": "leaf", "⌨": "keyboard", "🛠": "tools", "🏖": "beach", "🐾": "paw"};
/* 우리만의 아이콘(사용자 11/14 '앱 이모티콘 쓴 거 우리만의 이모티콘으로'):
   화면 글자 속 이모지를 지피티가 앱 그림체로 그린 작은 그림(img/emo/*.png)으로 바꿔요.
   글자로 된 버튼·알림·토스트를 지켜보다가 새로 생긴 글자도 바꿔요. 캔버스에 직접 그린 글자는 그대로예요. */
(function () {
  'use strict';
  if (window.__emojiArt) return; window.__emojiArt = 1;
  var MAP = window.EMOJI_ART_MAP || {};
  var keys = Object.keys(MAP); if (!keys.length) return;
  keys.sort(function (a, b) { return b.length - a.length; });
  var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
  var RE = new RegExp('(' + keys.map(function (k) { return esc(k) + '\\uFE0F?'; }).join('|') + ')', 'g');
  var css = document.createElement('style');
  css.textContent = 'img.emo{display:inline-block;width:1.25em;height:1.25em;vertical-align:-.22em;object-fit:contain;margin:0 .04em;pointer-events:none;-webkit-user-drag:none}';
  (document.head || document.documentElement).appendChild(css);
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, INPUT: 1, TITLE: 1, CANVAS: 1, svg: 1, OPTION: 1 };
  function fix(node) {
    var t = node.nodeValue; RE.lastIndex = 0; if (!t || !RE.test(t)) return;
    var p = node.parentNode; if (!p || SKIP[p.nodeName] || p.closest && p.closest('[data-noemo],svg')) return; /* SVG 글자 속엔 <img>가 안 보여요: 그대로 둬요 */
    var frag = document.createDocumentFragment(), last = 0; RE.lastIndex = 0; var m;
    while ((m = RE.exec(t))) {
      if (m.index > last) frag.appendChild(document.createTextNode(t.slice(last, m.index)));
      var k = m[0].replace('️', ''), im = document.createElement('img');
      im.className = 'emo'; im.alt = k; im.setAttribute('aria-hidden', 'true'); im.draggable = false; im.src = 'img/emo/' + MAP[k] + '.png';
      frag.appendChild(im); last = m.index + m[0].length;
    }
    if (last < t.length) frag.appendChild(document.createTextNode(t.slice(last)));
    p.replaceChild(frag, node);
  }
  function walk(root) {
    if (root.nodeType === 3) { fix(root); return; }
    if (root.nodeType !== 1 || SKIP[root.nodeName]) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), list = [], n;
    while ((n = w.nextNode())) list.push(n);
    list.forEach(fix);
  }
  function start() {
    walk(document.body);
    new MutationObserver(function (ms) { ms.forEach(function (m) {
      if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(walk);
    }); }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
