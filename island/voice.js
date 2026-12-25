// 섬 대사 표시와 녹음 효과음.
(function (root) {
  function render(text) {
    const chars = Array.from(text), at = [];
    let t = .02;
    chars.forEach((c, i) => {
      at.push(t);
      if (/[가-힣ㄱ-ㅣぁ-ヿ一-鿿A-Za-z0-9]/.test(c)) t += /[A-Za-z]/.test(c) ? .04 : .078;
      else if (c === ' ') t += .05;
      else if (/[.!?…~,\n]/.test(c)) t += /[.!?…~,\n]/.test(chars[i+1] || '') ? .04 : c === '\n' ? .06 : .18;
    });
    return {at, chars, total:t+.2};
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { render }; return; }

  const clipBase = new URL('../sfx/real/', document.currentScript.src);
  let ctx = null, raf = 0, run = 0;
  const mutedQuery = search => {
    const query = new URLSearchParams(search);
    return query.has('mute') && query.get('mute') !== '0';
  };
  const on = () => {
    try {
      if (mutedQuery(location.search) || (parent !== root && mutedQuery(parent.location.search))) return false;
      const setting = root.SlimeSound || (parent !== root && parent.SlimeSound);
      return setting ? setting.on() : localStorage.getItem('slime-lab-sound') !== '0';
    } catch (e) { return false; }
  };
  function audio() { try { if (!ctx) ctx = new (root.AudioContext || root.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch (e) {} return ctx; }
  addEventListener('pointerdown', () => { if (on()) audio(); }, { capture: true, passive: true });
  function stop() { run++; clearTimeout(raf); }
  const buffers = new Map(), playing = new Set();
  function playRecording(file, volume = .4) {
    if (document.hidden || !on()) return null;
    const ac = audio();
    if (!ac || ac.state !== 'running') return null;
    if (!buffers.has(file)) {
      const loaded = fetch(new URL(file, clipBase)).then(r => r.arrayBuffer())
        .then(bytes => ac.decodeAudioData(bytes)).catch(() => { buffers.delete(file); return null; });
      buffers.set(file, loaded);
    }
    let source;
    const clip = { pause() {
      if (!playing.delete(clip)) return;
      if (source) source.stop();
    } };
    playing.add(clip);
    buffers.get(file).then(buffer => {
      if (!buffer || !playing.has(clip) || document.hidden || !on() || ac.state !== 'running') return playing.delete(clip);
      source = ac.createBufferSource();
      source.buffer = buffer;
      const gain = ac.createGain();
      gain.gain.value = volume;
      source.connect(gain).connect(ac.destination);
      source.onended = () => { playing.delete(clip); source.disconnect(); gain.disconnect(); };
      source.start();
    }).catch(() => playing.delete(clip));
    return clip;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const clip of playing) clip.pause();
  });
  function speak(el, text) {
    if (root.SlimeTr) text = root.SlimeTr(text);
    const plain = String(text).replace(/^\s*[“”"]+|[“”"]+\s*$/g, ''); if (!/[“”"]/.test(plain)) text = plain; // 대사 양 끝에 남은 따옴표 빼기
    // 앱 언어로 바꾼 뒤 한 글자씩
    stop(); const me = run, v = render(text), t0 = performance.now(); el.setAttribute('aria-label', text);
    el.style.minHeight='';el.textContent=text;
    el.style.boxSizing='border-box';el.style.minHeight=el.getBoundingClientRect().height+'px';el.textContent='';
    let shown = -1;
    const tick = () => {
      if (me !== run || !el.isConnected) return;
      const t = (performance.now() - t0) / 1000; let k = shown; while (k + 1 < v.chars.length && v.at[k + 1] <= t) k++;
      if (k !== shown) { shown = k; el.textContent = v.chars.slice(0, k + 1).join(''); }
      if (shown < v.chars.length - 1) raf = setTimeout(tick, 24);
    };
    tick();
  }
  function pop() { playRecording('plop_01.m4a'); }
  root.SlimeVoice = { speak, stop, pop, audio, playRecording };
})(typeof window !== 'undefined' ? window : globalThis);
