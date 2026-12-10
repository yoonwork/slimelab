// 11/24 사용자: 토끼가 말할 때 말랑한 '뽁뽁' 소리(사용자가 고른 5번). 녹음이 아니라 여기서 직접 만들어요. 글자 하나에 뽁 한 번.
// 앱의 소리 끄기(SlimeSound)를 따라요.
(function (root) {
  const SR = 24000, STEP = [0, 2, 4, 7, 9, 12];
  function render(text, audible=true) {
    const chars = Array.from(text), at = [], pops = []; let t = .02, n = 0;
    chars.forEach((c, i) => { at[i] = t; const next = chars[i + 1] || '';
      if (/[가-힣ㄱ-ㅣぁ-ヿ一-鿿A-Za-z0-9]/.test(c)) { if (!/[A-Za-z]/.test(c) || n % 2 === 0) pops.push([t, 660 * Math.pow(2, STEP[(c.charCodeAt(0) * 7 + n) % 6] / 12)]); t += /[A-Za-z]/.test(c) ? .04 : .078; n++; }
      else if (c === ' ') t += .05; else if (/[.!?…~,\n]/.test(c)) t += /[.!?…~,\n]/.test(next) ? .04 : c === '\n' ? .06 : .18; });
    const total = t + .2;
    if(!audible)return {at,chars,total};
    const pcm = new Float32Array(Math.ceil(total * SR));
    for (const [s, f] of pops) { const L = .1 * SR | 0, k = s * SR | 0; let ph = 0; for (let j = 0; j < L && k + j < pcm.length; j++) { const u = j / SR; ph += 2 * Math.PI * f * (1 + .45 * Math.exp(-u * 70)) / SR; pcm[k + j] += (Math.sin(ph) + .22 * Math.sin(2 * ph)) * Math.exp(-u * 34) * Math.min(1, u / .003) * Math.min(1, (L - j) / 200) * .46; } }
    return { pcm, at, chars, total, rate: SR };
  }
  if (typeof module !== 'undefined' && module.exports) { module.exports = { render }; return; }

  // ── 말하기(글자가 소리에 맞춰 나와요) ──
  let ctx = null, node = null, raf = 0, run = 0;
  const on = () => { try { const S = root.SlimeSound || (parent !== root && parent.SlimeSound); return S ? S.on() : true; } catch (e) { return true; } };
  function audio() { try { if (!ctx) ctx = new (root.AudioContext || root.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume().catch(() => {}); } catch (e) {} return ctx; }
  addEventListener('pointerdown', () => { if (on()) audio(); }, { capture: true, passive: true });
  function quiet() { if (node) { const n = node; node = null; try { n.g.gain.setTargetAtTime(0, ctx.currentTime, .015); n.s.stop(ctx.currentTime + .08); } catch (e) {} } }
  function stop() { run++; clearTimeout(raf); quiet(); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) quiet(); });
  function sound(v) {
    quiet(); if (!on() || document.hidden) return; const c = audio(); if (!c) return;
    try { const b = c.createBuffer(1, v.pcm.length, v.rate); b.getChannelData(0).set(v.pcm); const s = c.createBufferSource(), g = c.createGain(); g.gain.value = .5; s.buffer = b; s.connect(g); g.connect(c.destination); s.start(); node = { s, g }; s.onended = () => { if (node && node.s === s) node = null; }; root.__voiceCount = (root.__voiceCount || 0) + 1; } catch (e) {}
  }
  function speak(el, text) {
    if (root.SlimeTr) text = root.SlimeTr(text);
    const plain = String(text).replace(/^\s*[“”"]+|[“”"]+\s*$/g, ''); if (!/[“”"]/.test(plain)) text = plain; // 대사 양 끝에 남은 따옴표 빼기
    // 앱 언어로 바꾼 뒤 한 글자씩
    stop(); const me = run, v = render(text,on()&&!document.hidden), t0 = performance.now(); el.setAttribute('aria-label', text);
    el.style.minHeight='';el.textContent=text;
    el.style.boxSizing='border-box';el.style.minHeight=el.getBoundingClientRect().height+'px';el.textContent='';
    let shown = -1, started = false;
    const tick = () => {
      if (me !== run || !el.isConnected) { if (me === run) quiet(); return; }
      if (!started) { started = true; if(v.pcm)sound(v); }
      if(node&&!on())quiet();
      const t = (performance.now() - t0) / 1000; let k = shown; while (k + 1 < v.chars.length && v.at[k + 1] <= t) k++;
      if (k !== shown) { shown = k; el.textContent = v.chars.slice(0, k + 1).join(''); }
      if (shown < v.chars.length - 1) raf = setTimeout(tick, 24);
    };
    tick();
  }
  function pop(){
    if(!on()||document.hidden)return;
    const c=audio();if(!c)return;
    const tone=c.createOscillator(),gain=c.createGain(),t=c.currentTime;
    tone.frequency.setValueAtTime(620,t);tone.frequency.exponentialRampToValueAtTime(330,t+.09);
    gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.07,t+.008);
    gain.gain.exponentialRampToValueAtTime(.001,t+.09);
    tone.connect(gain);gain.connect(c.destination);tone.start(t);tone.stop(t+.1);
  }
  root.SlimeVoice = { speak, stop, pop, audio };
})(typeof window !== 'undefined' ? window : globalThis);
