/* 8초 세로 영상: 장난감 화면(캔버스 여러 겹)과 소리(Web Audio)를 함께 녹화해요. 분홍 테두리 없이 화면을 가득 채워요.
   window.SlimeClip.supported()         이 기기에서 되는지
   window.SlimeClip.start(opts)         손가락을 대면 녹화 → 소리 나는 미리보기 → 공유까지 화면 포함
   window.SlimeClip.record(opts)        녹화만. {ok:true,blob,ext,audio,warn,info,stats} 또는 {ok:false,code,message}
   window.SlimeClip.mountButton(opts)   장난감 위에 작은 녹화 버튼(부르기 전에는 아무것도 안 보여요)
   window.SlimeClip.inspect(blob)       mp4 안을 읽어 트랙·프레임 수·길이를 알려줘요
   각 장난감 페이지 head 맨 앞에 넣으면 첫 소리부터 담겨요. 빠뜨린 페이지는 부모 창이 불러 넣어요(그 전에 이어진 소리는 빠질 수 있어요).
   배경음악은 <audio>라서 담기지 않아요. 영상은 사용자가 공유 창에서 고를 때만 밖으로 나가요. */
(() => {
 if (window.SlimeClip) return;
 const T = s => window.I18N?.t ? window.I18N.t(s) : s;
 const KIT_URL = document.currentScript?.src || 'clip-kit.js';
 const MSG = {
  NO_RECORDER: '이 기기에서는 영상을 만들 수 없어요',
  NO_STAGE: '찍을 화면을 찾지 못했어요. 장난감을 연 뒤에 다시 눌러 주세요',
  BUSY: '이미 녹화하고 있어요',
  HIDDEN: '앱을 벗어나서 녹화를 멈췄어요. 다시 찍어 주세요',
  CLOSED: '장난감을 닫아서 녹화를 멈췄어요',
  EMPTY: '영상이 제대로 만들어지지 않았어요. 다시 찍어 주세요',
  REC_ERROR: '녹화 중에 문제가 생겼어요. 다시 찍어 주세요',
  BLANK: '화면이 까맣게 찍혔어요. 이 기기에서는 아직 영상을 만들 수 없어요',
  NO_AUDIO: '소리는 담지 못했어요. 화면만 녹화됐어요',
  SILENT: '소리가 들어가지 않았어요. 소리를 켜고 만지면서 찍어 보세요',
  SHORT: '영상 끝부분이 잘렸어요. 다시 찍어 보세요',
  SHARE: '공유 창을 열지 못했어요. 다시 눌러 주세요'
 };
 const fail = (code, more) => ({ ok: false, code, message: T(MSG[code] || MSG.EMPTY), ...more });

 /* ===== 소리 도청 =====
    창마다 AudioContext가 따로 있어서, destination으로 가는 연결을 보이지 않는 버스(소리 크기 1)로 돌려요.
    녹화할 때 버스만 이으면 되고, 평소에는 소리·지연이 그대로예요. 어떤 문제가 생겨도 원래 연결로 돌아가요. */
 function tapOf(win) {
  if (win.__slimeClipTap) return win.__slimeClipTap;
  const AN = win.AudioNode; if (!AN) return null;
  const conn = AN.prototype.connect, disc = AN.prototype.disconnect, buses = new WeakMap(), ctxs = new Set();
  const noMonitor = () => { try { return win.__slimeClipNoMonitor || win.parent.__slimeClipNoMonitor; } catch (e) { return false; } };
  const tap = { conn, disc, ctxs, onNew: null, busOf(ctx) {
   let b = buses.get(ctx); if (b) return b;
   b = ctx.createGain(); if (!noMonitor()) conn.call(b, ctx.destination); // 시험 페이지에서만 스피커로 안 내요
   buses.set(ctx, b); ctxs.add(ctx); try { tap.onNew?.(ctx); } catch (e) {} return b;
  } };
  const isOut = d => { try { return !!d && !!d.context && d === d.context.destination && !d.context.startRendering; } catch (e) { return false; } }; // OfflineAudioContext는 빼요
  AN.prototype.connect = function (dest) {
   if (!isOut(dest)) return conn.apply(this, arguments);
   let bus = null; try { bus = tap.busOf(dest.context); } catch (e) {}
   if (!bus) return conn.apply(this, arguments);
   const rest = [...arguments]; rest[0] = bus; conn.apply(this, rest); return dest;
  };
  AN.prototype.disconnect = function (dest) {
   if (!isOut(dest)) return disc.apply(this, arguments);
   const rest = [...arguments];
   try { rest[0] = tap.busOf(dest.context); return disc.apply(this, rest); } catch (e) { return disc.apply(this, arguments); } // 버스 전에 이은 것
  };
  win.__slimeClipTap = tap; return tap;
 }
 tapOf(window);

 // 녹화 동안 소리를 한 줄로 모아요. 하나면 그대로, 여럿이거나 아직 없으면 운반용 컨텍스트에 다리를 놓아요.
 function openAudio(win, mode, delay) {
  const tap = tapOf(win), C = win.AudioContext || win.webkitAudioContext; if (!tap || !C) return null;
  const alive = [...tap.ctxs].filter(c => c.state !== 'closed');
  let main = alive.find(c => c.state === 'running') || alive[0], carrier = null;
  if (!main || mode === 'bridge' || mode === 'carrier') { carrier = new C(); main = carrier; }
  try { main.resume?.(); } catch (e) {} // 터치 안에서 바로 불러야 해요
  const sink = main.createMediaStreamDestination(), meter = main.createAnalyser(); meter.fftSize = 512;
  let dest = sink, lag = null; if (delay > 0 && !carrier) { lag = main.createDelay(1); lag.delayTime.value = delay; tap.conn.call(lag, sink); dest = lag; } // 화면이 합성·인코딩을 거쳐 늦는 만큼 소리를 늦춰 맞춰요(다리는 그만큼 이미 늦어요)
  // 아무 소리도 안 나면 녹화기가 소리를 기다리다 영원히 멈춰요(맥 WKWebView에서 확인). 들리지 않는 신호를 계속 흘려요.
  const keep = main.createConstantSource ? main.createConstantSource() : main.createOscillator(), keepG = main.createGain(); keepG.gain.value = 1e-5; tap.conn.call(keep, keepG); tap.conn.call(keepG, sink); keep.start();
  const links = [], buf = new Float32Array(512); let peak = 0;
  const add = ctx => {
   if (ctx === carrier || ctx.state === 'closed') return;
   try {
    const bus = tap.busOf(ctx); try { ctx.resume?.(); } catch (e) {}
    if (ctx === main) { tap.conn.call(bus, dest); tap.conn.call(bus, meter); links.push(() => { tap.disc.call(bus, dest); tap.disc.call(bus, meter); }); return; }
    const d = ctx.createMediaStreamDestination(); tap.conn.call(bus, d);
    const s = main.createMediaStreamSource(d.stream); tap.conn.call(s, dest); tap.conn.call(s, meter);
    links.push(() => { tap.disc.call(bus, d); tap.disc.call(s, dest); tap.disc.call(s, meter); d.stream.getTracks().forEach(t => t.stop()); });
   } catch (e) {}
  };
  if (mode !== 'carrier') { alive.forEach(add); tap.onNew = add; } // 녹화 중에 새로 깨어나는 컨텍스트도 이어요
  const iv = win.setInterval(() => { meter.getFloatTimeDomainData(buf); for (let i = 0; i < 512; i++) { const v = Math.abs(buf[i]); if (v > peak) peak = v; } }, 80);
  return { track: sink.stream.getAudioTracks()[0] || null, mode: carrier ? 'bridge' : 'direct', ctxState: () => main.state, peak: () => peak, stop() {
   win.clearInterval(iv); tap.onNew = null; links.splice(0).forEach(f => { try { f(); } catch (e) {} });
   try { keep.stop(); tap.disc.call(keepG, sink); lag && tap.disc.call(lag, sink); sink.stream.getTracks().forEach(t => t.stop()); } catch (e) {} try { carrier?.close(); } catch (e) {}
  } };
 }

 /* ===== 화면 찾기 ===== 가운데에 보이는 캔버스와, 같은 부모 아래 겹쳐진 캔버스들(왁뿌볼은 bg·gl·fx 3겹)을 찾아요 */
 function findStage(win) {
  const doc = win.document, vw = win.innerWidth, vh = win.innerHeight, cs = e => win.getComputedStyle(e);
  const size = c => { const r = c.getBoundingClientRect(); return Math.max(0, Math.min(r.right, vw) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0)); };
  const vis = c => { const s = cs(c); return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > .01 && c.width > 1 && c.height > 1 && size(c) > 1600; };
  let base = (doc.elementsFromPoint?.(vw / 2, vh / 2) || []).find(e => e.tagName === 'CANVAS' && vis(e));
  if (!base) base = [...doc.querySelectorAll('canvas')].filter(vis).sort((a, b) => size(b) - size(a))[0];
  if (!base) return null;
  const min = size(base) * .3;
  const els = [...base.parentElement.children].filter(e => e.tagName === 'CANVAS' && vis(e) && size(e) >= min)
   .map((el, i) => ({ el, i, z: parseInt(cs(el).zIndex, 10) || 0 })).sort((a, b) => a.z - b.z || a.i - b.i).map(x => x.el);
  return { layers: els, host: base.parentElement };
 }
 // 투명한 캔버스 뒤에 있는 CSS 배경(단색·그라디언트 한 겹)을 한 장으로 그려 둬요. 모눈종이처럼 여러 겹이면 단색만 써요.
 function paintBackdrop(win, host, g, map) {
  for (let e = host; e; e = e.parentElement) {
   const s = win.getComputedStyle(e), img = s.backgroundImage, col = s.backgroundColor, has = col && !/^(transparent|rgba\(.*,\s*0\))$/.test(col);
   const grad = /^(linear|radial)-gradient\(/.test(img || '') ? parseGradient(img) : null;
   if (!has && !grad) continue;
   if (has) { g.fillStyle = col; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }
   if (!grad) return;
   const r = e.getBoundingClientRect(), x = r.left * map.s + map.ox, y = r.top * map.s + map.oy, w = r.width * map.s, h = r.height * map.s;
   g.save();
   let cg;
   if (grad.kind === 'linear') cg = g.createLinearGradient(x, y, x, y + h);
   else { const cx = w * grad.cx, cy = h * grad.cy, rx = Math.max(cx, w - cx) * Math.SQRT2, ry = Math.max(cy, h - cy) * Math.SQRT2; g.translate(x + cx, y + cy); g.scale(1, ry / rx); cg = g.createRadialGradient(0, 0, 0, 0, 0, rx); g.translate(-(x + cx), -(y + cy)); }
   grad.stops.forEach((st, i) => { try { cg.addColorStop(st.at ?? i / Math.max(1, grad.stops.length - 1), st.c); } catch (er) {} });
   g.fillStyle = cg; g.fillRect(x - 1e4, y - 1e4, w + 2e4, h + 2e4); g.restore();
   return;
  }
  g.fillStyle = '#fff'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
 }
 function parseGradient(css) {
  const tops = [], kind = css.startsWith('radial') ? 'radial' : 'linear'; let depth = 0, cur = '';
  for (const ch of css.slice(css.indexOf('(') + 1)) { if (ch === '(') depth++; if (ch === ')') { if (!depth) { tops.push(cur); cur = null; break; } depth--; } if (ch === ',' && !depth) { tops.push(cur); cur = ''; } else cur += ch; }
  if (cur !== null) return null; if (/\)\s*,\s*(linear|radial)-gradient/.test(css)) return null; // 여러 겹은 단색으로
  let cx = .5, cy = .5; const stops = [];
  for (const raw of tops) {
   const t = raw.trim(), c = t.match(/^(rgba?\([^)]*\)|#[0-9a-f]+|[a-z]+)(?:\s+([\d.]+)%)?/i);
   if (!c || /^(to|at|ellipse|circle|closest|farthest)\b/.test(t) || /deg$/.test(t)) { const a = t.match(/at\s+([\d.]+)%\s+([\d.]+)%/); if (a) { cx = a[1] / 100; cy = a[2] / 100; } continue; }
   stops.push({ c: c[1], at: c[2] != null ? c[2] / 100 : null });
  }
  return stops.length ? { kind, cx, cy, stops } : null;
 }

 /* ===== 합성 =====
    WebGL 캔버스는 화면에 나간 뒤에 읽으면 비어 있어요(preserveDrawingBuffer를 켜면 모든 사용자가 느려져요).
    그래서 녹화 동안만 그리기 함수를 감싸서, 장난감이 화면에 그린 직후(같은 프레임 안)에 한 장씩 떠 둬요. */
 function compositor(win, stage, o) {
  const doc = win.document, out = doc.createElement('canvas'); out.width = o.w; out.height = o.h;
  const g = out.getContext('2d', { alpha: false }); g.imageSmoothingQuality = 'medium';
  if (o.attach) { out.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-1'; doc.body.appendChild(out); }
  const stream = out.captureStream(o.reqFrame ? 0 : (o.capFps ?? o.fps)), track = stream.getVideoTracks()[0];
  const layers = stage.layers.map(el => { let gl = false; try { gl = !el.getContext('2d'); } catch (e) { gl = true; } return { el, gl, snap: null, sg: null, r: null, got: false, pend: false, last: 0, alpha: 1, blend: 'source-over' }; });
  const back = doc.createElement('canvas'); back.width = o.w; back.height = o.h;
  let map = null, placed = 0, dead = false, raf = 0, lastOut = -1e9, lastT = 0, snaps = 0, draws = 0, snapSum = 0, snapMax = 0, gotGL = false; const gaps = [], snapTimes = [];
  const place = () => {
   const vw = win.innerWidth, vh = win.innerHeight; let l = 1e9, t = 1e9, r = -1e9, b = -1e9;
   for (const L of layers) { const q = L.el.getBoundingClientRect(); L.q = q; l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom); const s = win.getComputedStyle(L.el); L.alpha = +s.opacity || 1; L.blend = { screen: 'screen', multiply: 'multiply', overlay: 'overlay', lighten: 'lighten', 'soft-light': 'soft-light', 'plus-lighter': 'lighter' }[s.mixBlendMode] || 'source-over'; }
   l = Math.max(l, 0); t = Math.max(t, 0); r = Math.min(r, vw); b = Math.min(b, vh);
   const s = Math.max(o.w / Math.max(1, r - l), o.h / Math.max(1, b - t)), ox = (o.w - (r - l) * s) / 2 - l * s, oy = (o.h - (b - t) * s) / 2 - t * s; // 화면 가득(남는 쪽은 가운데 기준으로 잘라요)
   const key = [s, ox, oy].join();
   if (key !== map?.key) { map = { s, ox, oy, key }; paintBackdrop(win, stage.host, back.getContext('2d'), map); }
   for (const L of layers) L.r = [L.q.left * s + ox, L.q.top * s + oy, L.q.width * s, L.q.height * s];
  };
  const snap = L => {
   if (dead) return;
   const t0 = win.performance.now();
   if (!L.snap) { L.snap = doc.createElement('canvas'); L.snap.width = o.w; L.snap.height = o.h; L.sg = L.snap.getContext('2d'); L.sg.imageSmoothingQuality = 'medium'; }
   if (!L.r) place();
   L.sg.clearRect(0, 0, o.w, o.h); try { L.sg.drawImage(L.el, ...L.r); L.got = true; } catch (e) {}
   const ms = win.performance.now() - t0; snaps++; snapSum += ms; if (ms > snapMax) snapMax = ms; snapTimes.push(ms); L.last = t0; gotGL = true;
  };
  const budget = 1000 / o.fps - 4;
  const touched = c => { const L = layers.find(x => x.el === c); if (!L || L.pend || dead) return; if (win.performance.now() - L.last < budget) return; L.pend = true; win.queueMicrotask(() => { L.pend = false; snap(L); }); };
  // 화면에 그릴 때(프레임버퍼 null)만 떠요. 안쪽 버퍼에 그리는 건 건너뛰어요.
  const undo = [];
  for (const P of [win.WebGLRenderingContext, win.WebGL2RenderingContext]) { if (!P) continue; for (const n of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) { const f = P.prototype[n]; if (!f) continue; undo.push(() => { P.prototype[n] = f; }); P.prototype[n] = function () { const r = f.apply(this, arguments); if (!this.getParameter(this.FRAMEBUFFER_BINDING)) touched(this.canvas); return r; }; } }
  const compose = () => {
   if (dead) return;
   if (!(placed++ % 20)) place();
   g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.drawImage(back, 0, 0);
   for (const L of layers) {
    g.globalAlpha = L.alpha; g.globalCompositeOperation = L.blend;
    try { if (L.gl) { if (L.got) g.drawImage(L.snap, 0, 0); } else g.drawImage(L.el, ...L.r); } catch (e) {}
   }
   if (o.reqFrame) try { track.requestFrame(); } catch (e) {}
   draws++;
  };
  const tick = now => {
   if (dead) return; raf = win.requestAnimationFrame(tick);
   if (lastT) gaps.push(now - lastT); lastT = now;
   if (now - lastOut >= budget) { lastOut = now; compose(); }
  };
  // 멈춰 있는 장난감은 안 그리니, 크기를 살짝 흔들어 한 번 그리게 해요(첫 장면이 비지 않게)
  const nudge = () => { try { win.dispatchEvent(new win.Event('resize')); } catch (e) {} for (const L of layers) if (L.gl) { const s = L.el.style, w = s.width, q = L.el.getBoundingClientRect(); s.width = (q.width + .05) + 'px'; win.requestAnimationFrame(() => { s.width = w; }); } };
  return {
   track, out,
   ready: () => new Promise(res => {
    place(); const any = layers.some(L => L.gl); if (!any) { compose(); return res(); }
    win.setTimeout(() => { compose(); res(); }, 900); // 그리기가 멈춘 창이어도 여기서 묶이지 않게
    let n = 0; const wait = () => { if (dead) return res(); if (gotGL || ++n > 24) { compose(); return res(); } if (n === 6) nudge(); win.requestAnimationFrame(wait); }; win.requestAnimationFrame(wait);
   }),
   run: () => { raf = win.requestAnimationFrame(tick); },
   stop() {
    dead = true; win.cancelAnimationFrame(raf); undo.forEach(f => f());
    try { stream.getTracks().forEach(t => t.stop()); } catch (e) {} if (o.attach) out.remove();
    const s = gaps.slice().sort((a, b) => a - b), sum = gaps.reduce((a, b) => a + b, 0), sn = snapTimes.sort((a, b) => a - b), res = {
     rafFps: sum ? +(gaps.length / sum * 1000).toFixed(1) : 0, frameP95: +(s[Math.floor(s.length * .95)] || 0).toFixed(1), longFrames: gaps.filter(x => x > 34).length,
     drawFps: sum ? +(draws / sum * 1000).toFixed(1) : 0, snaps, snapMs: snaps ? +(snapSum / snaps).toFixed(1) : 0, snapP95: +(sn[Math.floor(sn.length * .95)] || 0).toFixed(1), snapMax: +snapMax.toFixed(1), layers: layers.map(L => L.gl ? 'gl' : '2d').join('+'), glSeen: gotGL
    };
    for (const L of layers) if (L.snap) L.snap.width = L.snap.height = 1; out.width = out.height = 1; back.width = back.height = 1;
    return res;
   }
  };
 }

 /* ===== 녹화 ===== */
 // mp4(H.264+AAC)를 먼저 골라요. 인스타·틱톡·사진첩이 webm은 잘 못 받아요.
 function pickMime(win, list) {
  const MR = win.MediaRecorder; if (!MR) return '';
  return (list || ['video/mp4;codecs="avc1.640028,mp4a.40.2"', 'video/mp4;codecs="avc1.42E01F,mp4a.40.2"', 'video/mp4', 'video/webm;codecs="vp9,opus"', 'video/webm;codecs="vp8,opus"', 'video/webm']).find(t => { try { return MR.isTypeSupported(t); } catch (e) { return false; } }) || '';
 }
 const canRecord = win => { try { return !!(win.MediaRecorder && win.HTMLCanvasElement.prototype.captureStream && win.MediaStream); } catch (e) { return false; } };

 // iOS 26~27 mp4는 잘게 나눠 받지 않으면 영상이 중간에 멈춰요(WebKit 315091). 그래서 slice 기본값이 1000이에요.
 // 멈출 때 마지막 조각이 통째로 빠지기도 해요(맥 WKWebView에서 4초 중 3.1초만 남음). 그래서 tail만큼 더 찍고 flatten에서 정확히 잘라요.
 // 그릴 때마다 한 장씩 담기려고 capFps는 그리는 주기(30)보다 높게 둬요. 30이면 타이머가 어긋나 가끔 장을 잃어요.
 const DEF = { ms: 8000, w: 720, h: 1280, fps: 30, audio: true, slice: 1000, audioMode: 'auto', mime: '', bare: false, attach: false, reqFrame: false, capFps: 60, tail: 1200, bps: 0, audioDelay: .06 };
 function recordHere(opts, ctl) {
  const o = { ...DEF, ...opts }, win = window;
  if (!canRecord(win)) return Promise.resolve(fail('NO_RECORDER'));
  const stage = o.stage || findStage(win); if (!stage || !stage.layers.length) return Promise.resolve(fail('NO_STAGE'));
  let aud = null; if (o.audio) { try { aud = openAudio(win, o.audioMode, o.audioDelay); } catch (e) { aud = null; } } // 터치 안에서 소리를 먼저 깨워요
  let comp; try { comp = compositor(win, stage, o); } catch (e) { aud?.stop(); return Promise.resolve(fail('NO_RECORDER', { detail: String(e) })); }
  return comp.ready().then(() => new Promise(resolve => {
   const tracks = [comp.track]; if (aud?.track) tracks.push(aud.track);
   const stream = new win.MediaStream(tracks), chunks = [];
   let mime = o.mime || pickMime(win), rec = null, done = false, stopTimer = 0, stallT = 0, dog = 0, iv = 0, t0 = 0, startLag = -1, usedBare = false, stopAt = 0; const chunkLog = [];
   const bps = o.bps || (o.w >= 1000 ? 1e7 : 6e6);
   try { if (o.bare) throw 0; rec = new win.MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bps, audioBitsPerSecond: 128e3 }); }
   catch (e) { try { rec = new win.MediaRecorder(stream); usedBare = true; } catch (e2) { comp.stop(); aud?.stop(); return resolve(fail('NO_RECORDER', { detail: String(e2) })); } }
   const end = code => {
    if (done) return; done = true; win.clearTimeout(stopTimer); win.clearTimeout(stallT); win.clearTimeout(dog); win.clearInterval(iv);
    win.document.removeEventListener('visibilitychange', onHide); win.document.removeEventListener('stageleave', onLeave); ctl.abort = null;
    const stats = comp.stop(), peak = aud ? aud.peak() : 0, ctxState = aud ? aud.ctxState() : '', mode = aud ? aud.mode : 'none'; aud?.stop();
    const type = (rec.mimeType || mime || 'video/mp4').split(';')[0], blob = new Blob(chunks, { type }), hadAudio = tracks.length > 1;
    stats.startLagMs = startLag; stats.recMime = rec.mimeType || ''; stats.usedBare = usedBare; stats.audioPeak = +peak.toFixed(4); stats.audioMode = mode; stats.ctxState = ctxState; stats.chunks = chunks.length; stats.stopWatchdog = code === 'DOG'; stats.chunkLog = chunkLog; stats.stopMs = stopAt;
    if (code && code !== 'DOG' && !(code === 'REC_ERROR' && blob.size > 4000)) return resolve(fail(code, { hadAudio, stats }));
    if (blob.size < 4000) return resolve(fail('EMPTY', { hadAudio, stats, bytes: blob.size }));
    resolve({ ok: true, blob, type, hadAudio, stats, ms: o.ms });
   };
   const halt = code => { if (done) return; try { rec.state !== 'inactive' && rec.stop(); } catch (e) {} end(code); };
   const onHide = () => { if (win.document.hidden) halt('HIDDEN'); }, onLeave = () => halt('CLOSED');
   ctl.abort = halt;
   win.document.addEventListener('visibilitychange', onHide); win.document.addEventListener('stageleave', onLeave);
   rec.ondataavailable = e => { if (e.data?.size) { chunks.push(e.data); chunkLog.push([Math.round(win.performance.now() - t0), e.data.size]); } };
   rec.onerror = () => end('REC_ERROR');
   rec.onstart = () => { startLag = Math.round(win.performance.now() - t0); };
   rec.onstop = () => end(null);
   comp.run();
   try { t0 = win.performance.now(); o.slice ? rec.start(o.slice) : rec.start(); } catch (e) { return end('REC_ERROR'); }
   iv = win.setInterval(() => { try { o.onTick?.(Math.min(1, (win.performance.now() - t0) / o.ms)); } catch (e) {} }, 100);
   // 소리 컨텍스트가 안 깨어나면 녹화기가 소리를 기다리다 멈춰요. 끝까지 기다리지 않고 화면만 다시 찍어요
   if (aud) stallT = win.setTimeout(() => { if (!chunks.length && aud.ctxState() !== 'running') halt('STALL'); }, 2500);
   stopTimer = win.setTimeout(() => { stopAt = Math.round(win.performance.now() - t0); try { rec.stop(); } catch (e) { return end('REC_ERROR'); } dog = win.setTimeout(() => end('DOG'), 3000); }, o.ms + o.tail); // 끝이 안 오면(옛 iOS) 모은 조각으로 마쳐요
  }));
 }

 /* ===== mp4 읽기 ===== 사파리 녹화본은 조각 mp4라 머리의 길이가 0이에요. 조각을 직접 세어 진짜 길이·프레임을 알아내요. */
 function parseMp4(buf) {
  const dv = new DataView(buf), u8 = new Uint8Array(buf), m = { brand: '', fragmented: false, broken: false, moofs: 0, tracks: new Map(), headerDur: 0 };
  const cc = p => String.fromCharCode(u8[p], u8[p + 1], u8[p + 2], u8[p + 3]);
  const each = (s, e, fn) => { while (s + 8 <= e) { let sz = dv.getUint32(s), h = 8; if (sz === 1) { sz = Number(dv.getBigUint64(s + 8)); h = 16; } else if (!sz) sz = e - s; if (sz < h || s + sz > e) { m.broken = true; return; } fn(cc(s + 4), s + h, s + sz, s); s += sz; } };
  const tr = id => { let t = m.tracks.get(id); if (!t) { t = { id, kind: '', codec: '', ts: 0, w: 0, h: 0, samples: [], dDur: 0, dSize: 0, dFlags: 0, stsd: null }; m.tracks.set(id, t); } return t; };
  const parseTrak = (s0, e0) => {
   let t = null, sttsAt = 0, stszAt = 0, stcoAt = 0, co64 = false, stscAt = 0, cttsAt = 0, stssAt = 0;
   const walk = (s1, e1) => each(s1, e1, (n, s, e, b) => {
    if (n === 'tkhd') { const v = u8[s], id = dv.getUint32(s + (v ? 20 : 12)); t = tr(id); t.w = dv.getUint32(e - 8) / 65536; t.h = dv.getUint32(e - 4) / 65536; }
    else if (n === 'mdhd') { const v = u8[s]; t.ts = dv.getUint32(s + (v ? 20 : 12)); }
    else if (n === 'hdlr') t.kind = cc(s + 8);
    else if (n === 'stsd') { t.codec = cc(s + 12); t.stsd = u8.subarray(b, e); }
    else if (n === 'stts') sttsAt = s; else if (n === 'stsz') stszAt = s; else if (n === 'stco') stcoAt = s; else if (n === 'co64') { stcoAt = s; co64 = true; } else if (n === 'stsc') stscAt = s; else if (n === 'ctts') cttsAt = s; else if (n === 'stss') stssAt = s;
    else if (n === 'mdia' || n === 'minf' || n === 'stbl') walk(s, e);
   });
   walk(s0, e0); if (!t || !stszAt || !sttsAt) return;
   // 조각이 아닌 보통 mp4도 같은 모양으로 펼쳐요
   const n = dv.getUint32(stszAt + 8), fixed = dv.getUint32(stszAt + 4); if (!n) return;
   let i = 0, time = 0; const ent = dv.getUint32(sttsAt + 4);
   for (let k = 0; k < ent; k++) { const c = dv.getUint32(sttsAt + 8 + k * 8), d = dv.getUint32(sttsAt + 12 + k * 8); for (let j = 0; j < c && i < n; j++, i++) { t.samples.push({ t: time, d, s: fixed || dv.getUint32(stszAt + 12 + i * 4), o: 0, c: 0, sync: !stssAt }); time += d; } }
   if (stcoAt && stscAt) { const chunks = dv.getUint32(stcoAt + 4), rows = dv.getUint32(stscAt + 4); let si = 0; for (let c = 0, r = 0; c < chunks && si < n; c++) { while (r + 1 < rows && dv.getUint32(stscAt + 8 + (r + 1) * 12) <= c + 1) r++; let off = co64 ? Number(dv.getBigUint64(stcoAt + 8 + c * 8)) : dv.getUint32(stcoAt + 8 + c * 4); for (let k = dv.getUint32(stscAt + 12 + r * 12); k > 0 && si < n; k--, si++) { t.samples[si].o = off; off += t.samples[si].s; } } }
   if (cttsAt) { const v = u8[cttsAt], ent2 = dv.getUint32(cttsAt + 4); let q = 0; for (let k = 0; k < ent2; k++) { const c = dv.getUint32(cttsAt + 8 + k * 8), d = v ? dv.getInt32(cttsAt + 12 + k * 8) : dv.getUint32(cttsAt + 12 + k * 8); for (let j = 0; j < c && q < n; j++, q++) t.samples[q].c = d; } }
   if (stssAt) { const ent3 = dv.getUint32(stssAt + 4); for (let k = 0; k < ent3; k++) { const q = dv.getUint32(stssAt + 8 + k * 4) - 1; if (t.samples[q]) t.samples[q].sync = true; } }
  };
  each(0, buf.byteLength, (name, s, e, b) => {
   if (name === 'ftyp') m.brand = cc(s);
   else if (name === 'moov') each(s, e, (n, s2, e2) => {
    if (n === 'mvhd') { const v = u8[s2], ts = dv.getUint32(s2 + (v ? 20 : 12)), d = v ? Number(dv.getBigUint64(s2 + 24)) : dv.getUint32(s2 + 16); m.headerDur = ts ? d / ts : 0; }
    else if (n === 'trak') parseTrak(s2, e2);
    else if (n === 'mvex') each(s2, e2, (k, s3) => { if (k === 'trex') { const t = tr(dv.getUint32(s3 + 4)); t.dDur = dv.getUint32(s3 + 12); t.dSize = dv.getUint32(s3 + 16); t.dFlags = dv.getUint32(s3 + 20); } });
   });
   else if (name === 'moof') {
    m.fragmented = true; m.moofs++;
    each(s, e, (n, s2, e2) => {
     if (n !== 'traf') return;
     let t = null, base = b, dDur = 0, dSize = 0, dFlags = 0, time = null, cursor = null;
     each(s2, e2, (k, s3) => {
      if (k === 'tfhd') {
       const fl = dv.getUint32(s3) & 0xffffff; let p = s3 + 8; t = tr(dv.getUint32(s3 + 4)); dDur = t.dDur; dSize = t.dSize; dFlags = t.dFlags;
       if (fl & 1) { base = Number(dv.getBigUint64(p)); p += 8; } if (fl & 2) p += 4; if (fl & 8) { dDur = dv.getUint32(p); p += 4; } if (fl & 0x10) { dSize = dv.getUint32(p); p += 4; } if (fl & 0x20) { dFlags = dv.getUint32(p); p += 4; }
      } else if (k === 'tfdt') { time = u8[s3] ? Number(dv.getBigUint64(s3 + 4)) : dv.getUint32(s3 + 4); }
      else if (k === 'trun' && t) {
       const v = u8[s3], fl = dv.getUint32(s3) & 0xffffff, n3 = dv.getUint32(s3 + 4); let p = s3 + 8, first = null;
       if (fl & 1) { cursor = base + dv.getInt32(p); p += 4; } else if (cursor == null) cursor = base;
       if (fl & 4) { first = dv.getUint32(p); p += 4; }
       if (time == null) { const l = t.samples[t.samples.length - 1]; time = l ? l.t + l.d : 0; }
       for (let i = 0; i < n3; i++) {
        let d = dDur, sz = dSize, f = i === 0 && first != null ? first : dFlags, c = 0;
        if (fl & 0x100) { d = dv.getUint32(p); p += 4; } if (fl & 0x200) { sz = dv.getUint32(p); p += 4; } if (fl & 0x400) { f = dv.getUint32(p); p += 4; } if (fl & 0x800) { c = v ? dv.getInt32(p) : dv.getUint32(p); p += 4; }
        t.samples.push({ t: time, d, s: sz, o: cursor, c, sync: !(f & 0x10000) }); time += d; cursor += sz;
       }
      }
     });
    });
   }
  });
  return m;
 }
 function summary(m) {
  const tracks = [...m.tracks.values()].filter(t => t.ts).map(t => {
   const n = t.samples.length, last = t.samples[n - 1], start = n ? t.samples[0].t / t.ts : 0, dur = n ? (last.t + last.d) / t.ts - start : 0;
   const out = { kind: t.kind === 'vide' ? 'video' : t.kind === 'soun' ? 'audio' : t.kind, codec: t.codec, n, dur: +dur.toFixed(3), start: +start.toFixed(3) };
   if (t.kind === 'vide') { const ds = t.samples.map(x => x.d / t.ts * 1000).slice(0, -1).sort((a, b) => a - b), med = ds[ds.length >> 1] || 0; out.w = t.w; out.h = t.h; out.fps = dur ? +(n / dur).toFixed(1) : 0; out.medMs = +med.toFixed(1); out.maxGapMs = +(ds[ds.length - 1] || 0).toFixed(1); out.gaps = ds.filter(x => x > 50).length; }
   return out;
  });
  return { brand: m.brand, fragmented: m.fragmented, moofs: m.moofs, broken: m.broken, headerDur: +m.headerDur.toFixed(3), tracks, video: tracks.find(t => t.kind === 'video') || null, audio: tracks.find(t => t.kind === 'audio') || null };
 }
 const looksMp4 = (blob, buf) => /mp4/.test(blob.type) || (buf.byteLength > 12 && new DataView(buf).getUint32(4) === 0x66747970);
 async function inspect(blob) { try { const buf = await blob.arrayBuffer(); return looksMp4(blob, buf) ? summary(parseMp4(buf)) : { brand: 'webm', tracks: [], video: null, audio: null, fragmented: false }; } catch (e) { return null; } }

 /* 조각 mp4 → 보통 mp4로 다시 묶어요(다시 인코딩 안 해요). 머리에 진짜 길이가 들어가서 업로드 도구들이 헷갈리지 않아요. */
 function flatten(buf, trimMs) {
  const m = parseMp4(buf), tracks = [...m.tracks.values()].filter(t => t.ts && t.samples.length && t.stsd);
  if (!tracks.length || m.broken || (!m.fragmented && !trimMs)) return null;
  // 맨 앞 기준으로 trimMs 뒤의 표본은 버려요(뒤에 더 찍어 둔 만큼)
  if (trimMs) { const from = Math.min(...tracks.map(t => t.samples[0].t / t.ts)), end = from + trimMs / 1000; for (const t of tracks) { const keep = t.samples.filter(x => x.t / t.ts < end); if (keep.length) t.samples = keep; } }
  const enc = s => Uint8Array.from(s, c => c.charCodeAt(0));
  const be = (bytes, v) => { const a = new Uint8Array(bytes); for (let i = bytes - 1; i >= 0; i--) { a[i] = v & 255; v = Math.floor(v / 256); } return a; }, u32 = v => be(4, v >>> 0), u16 = v => be(2, v), zero = n => new Uint8Array(n);
  const join = list => { let n = 0; for (const a of list) n += a.length; const o = new Uint8Array(n); n = 0; for (const a of list) { o.set(a, n); n += a.length; } return o; };
  const box = (name, ...p) => { const body = join(p); return join([u32(body.length + 8), enc(name), body]); }, full = (name, v, fl, ...p) => box(name, u32((v << 24 | fl) >>> 0), ...p);
  const MATRIX = join([u32(0x10000), u32(0), u32(0), u32(0), u32(0x10000), u32(0), u32(0), u32(0), u32(0x40000000)]), MS = 1000;
  // 파일 순서대로 표본을 이어 붙여요(소리·화면이 섞인 순서를 그대로 둬요)
  const all = []; for (const t of tracks) for (const s of t.samples) all.push(s); all.sort((a, b) => a.o - b.o);
  let mdatSize = 0; for (const s of all) { if (s.o + s.s > buf.byteLength) return null; s.n = mdatSize; mdatSize += s.s; }
  // 화면이 소리보다 조금 늦게 시작하면 첫 장을 그만큼 늘려요. 0초에 장면이 없으면 썸네일을 못 뽑는 도구가 있어요(AVFoundation이 실패해요).
  const low = Math.min(...tracks.map(t => t.samples[0].t / t.ts));
  for (const t of tracks) if (t.kind === 'vide') { const f = t.samples[0], lead = Math.round((f.t / t.ts - low) * t.ts); if (lead > 0) { f.t -= lead; f.d += lead; } }
  const firsts = tracks.map(t => t.samples[0].t / t.ts), minStart = Math.min(...firsts);
  const build = base => {
   const traks = tracks.map((t, i) => {
    const S = t.samples, n = S.length; if (!S[n - 1].d) S[n - 1].d = S[n - 2]?.d || 1;
    const durTs = S[n - 1].t + S[n - 1].d - S[0].t, durMs = Math.round(durTs / t.ts * MS), lead = Math.round((firsts[i] - minStart) * MS), vid = t.kind === 'vide';
    const stts = []; for (const s of S) { const l = stts[stts.length - 1]; if (l && l[1] === s.d) l[0]++; else stts.push([1, s.d]); }
    const ct = []; let hasCt = false, neg = false; for (const s of S) { if (s.c) hasCt = true; if (s.c < 0) neg = true; const l = ct[ct.length - 1]; if (l && l[1] === s.c) l[0]++; else ct.push([1, s.c]); }
    const sync = S.every(s => s.sync) ? null : S.map((s, k) => s.sync ? k + 1 : 0).filter(Boolean);
    const stbl = box('stbl', t.stsd,
     full('stts', 0, 0, u32(stts.length), ...stts.flatMap(r => [u32(r[0]), u32(r[1])])),
     ...(hasCt ? [full('ctts', neg ? 1 : 0, 0, u32(ct.length), ...ct.flatMap(r => [u32(r[0]), u32(r[1])]))] : []),
     ...(vid && sync ? [full('stss', 0, 0, u32(sync.length), ...sync.map(u32))] : []),
     full('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
     full('stsz', 0, 0, u32(0), u32(n), ...S.map(s => u32(s.s))),
     full('stco', 0, 0, u32(n), ...S.map(s => u32(base + s.n))));
    const minf = box('minf', vid ? full('vmhd', 0, 1, zero(8)) : full('smhd', 0, 0, zero(4)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))), stbl);
    const mdia = box('mdia', full('mdhd', 0, 0, u32(0), u32(0), u32(t.ts), u32(durTs), u16(0x55c4), u16(0)), full('hdlr', 0, 0, u32(0), enc(t.kind), zero(12), enc(vid ? 'VideoHandler\0' : 'SoundHandler\0')), minf);
    const mt = hasCt ? Math.max(0, S[0].c) : 0, edits = [...(lead > 0 ? [[lead, -1]] : []), [durMs, mt]];
    const edts = box('edts', full('elst', 0, 0, u32(edits.length), ...edits.flatMap(e => [u32(e[0]), u32(e[1] < 0 ? 0xffffffff : e[1]), u32(0x10000)])));
    const tkhd = full('tkhd', 0, 3, u32(0), u32(0), u32(t.id), u32(0), u32(durMs + lead), zero(8), u16(0), u16(0), u16(vid ? 0 : 0x100), u16(0), MATRIX, u32(Math.round((t.w || 0) * 65536)), u32(Math.round((t.h || 0) * 65536)));
    return box('trak', tkhd, edts, mdia);
   });
   const total = Math.max(...tracks.map((t, i) => { const S = t.samples, l = S[S.length - 1]; return Math.round((l.t + l.d - S[0].t) / t.ts * MS + (firsts[i] - minStart) * MS); }));
   const next = Math.max(...tracks.map(t => t.id)) + 1;
   return box('moov', full('mvhd', 0, 0, u32(0), u32(0), u32(MS), u32(total), u32(0x10000), u16(0x100), zero(10), MATRIX, zero(24), u32(next)), ...traks);
  };
  const ftyp = box('ftyp', enc('isom'), u32(512), enc('isom'), enc('iso2'), enc('avc1'), enc('mp41'));
  const size = build(0).length, base = ftyp.length + size + 8, moov = build(base), mdat = new Uint8Array(mdatSize), src = new Uint8Array(buf);
  for (const s of all) mdat.set(src.subarray(s.o, s.o + s.s), s.n);
  return new Blob([ftyp, moov, u32(mdatSize + 8), enc('mdat'), mdat], { type: 'video/mp4' });
 }

 // 재생기가 정말 읽는지 보고, 몇 장을 틀어 까맣지 않은지도 봐요(한 장만 보면 아직 안 그려진 장면을 잘못 잡아요)
 function probe(blob, wait = 3000) {
  return new Promise(res => {
   const v = document.createElement('video'), url = URL.createObjectURL(blob), c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d', { willReadFrequently: true }); let fin = false, best = -1, seen = 0;
   v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'auto'; v.style.cssText = 'position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none';
   const info = () => ({ ok: true, dur: Number.isFinite(v.duration) ? +v.duration.toFixed(3) : -1, w: v.videoWidth, h: v.videoHeight, luma: +best.toFixed(1), frames: seen, audioTracks: v.audioTracks ? v.audioTracks.length : -1 });
   const done = r => { if (fin) return; fin = true; clearTimeout(timer); try { v.pause(); } catch (e) {} v.removeAttribute('src'); v.load(); v.remove(); URL.revokeObjectURL(url); res(r); };
   const timer = setTimeout(() => done(v.readyState >= 1 ? info() : { ok: false, why: 'timeout' }), wait);
   const look = () => { try { g.drawImage(v, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += (d[i] + d[i + 1] + d[i + 2]) / 3; best = Math.max(best, s / 256); } catch (e) {} };
   v.onerror = () => done({ ok: false, why: 'error ' + (v.error?.code || '') });
   v.onloadeddata = () => {
    if (!v.requestVideoFrameCallback) return done(info()); // 옛 iOS는 읽기만 확인해요
    const on = () => { seen++; look(); if (fin) return; if (best >= 1.5 || seen >= 15) return done(info()); v.requestVideoFrameCallback(on); };
    v.requestVideoFrameCallback(on); v.play().catch(() => done(info()));
   };
   document.body.appendChild(v); v.src = url; v.load();
  });
 }

 /* ===== 어떤 창을 찍을지 ===== 장난감 iframe이 떠 있으면 그 창, 아니면 지금 창이에요 */
 function targetWin() {
  try {
   const f = document.getElementById('ballFrame'); if (f?.contentWindow) return f.contentWindow;
   const el = document.elementFromPoint(innerWidth / 2, innerHeight / 2); if (el?.tagName === 'IFRAME' && el.contentWindow?.document) return el.contentWindow;
  } catch (e) {}
  return window;
 }
 function ensureKit(win) {
  try { if (win.SlimeClip) return Promise.resolve(win.SlimeClip); } catch (e) { return Promise.resolve(null); }
  return new Promise(res => { const d = win.document, s = d.createElement('script'); s.src = KIT_URL; s.onload = () => res(win.SlimeClip || null); s.onerror = () => res(null); (d.head || d.documentElement).appendChild(s); });
 }
 // 부모 창: 장난감 iframe이 뜨면 바로 소리 도청을 넣어요(스크립트 태그를 빠뜨린 페이지 대비)
 if (window.top === window) {
  const watchFrame = n => {
   // 문서가 바뀌는 순간을 2ms마다 살펴서, 장난감 스크립트가 돌기 전에 도청을 넣어요
   const t0 = Date.now(), iv = setInterval(() => { try { const d = n.contentDocument; if (d && d.URL !== 'about:blank') { tapOf(n.contentWindow); clearInterval(iv); } else if (Date.now() - t0 > 8000) clearInterval(iv); } catch (e) { clearInterval(iv); } }, 2);
   n.addEventListener('load', () => { try { ensureKit(n.contentWindow); } catch (e) {} });
  };
  const hook = () => { if (!document.body) return; new MutationObserver(list => { for (const r of list) for (const n of r.addedNodes) if (n.id === 'ballFrame') watchFrame(n); }).observe(document.body, { childList: true }); };
  document.body ? hook() : document.addEventListener('DOMContentLoaded', hook);
 }

 let recBusy = false;
 async function record(opts = {}) {
  if (recBusy) return fail('BUSY');
  const win = opts.win || targetWin(), frame = (() => { try { return win === window ? null : win.frameElement; } catch (e) { return null; } })(), ms = opts.ms || DEF.ms, ctl = { abort: null };
  let kit = null; try { kit = win.SlimeClip; } catch (e) {} if (!kit) kit = await ensureKit(win);
  if (!kit?._recordHere) return fail('NO_RECORDER');
  recBusy = true;
  // 창이 닫히면 그 안의 타이머도 죽으니, 지키는 일은 부모 창에서 해요
  let watch = 0, onHide = null;
  const closed = new Promise(res => {
   watch = setInterval(() => {
    if (frame && !frame.isConnected) { res(fail('CLOSED')); return; }
    if (document.body?.classList.contains('ad-showing')) { try { ctl.abort?.('HIDDEN'); } catch (e) {} res(fail('HIDDEN')); }
   }, 200);
   onHide = () => { if (document.hidden) { try { ctl.abort?.('HIDDEN'); } catch (e) {} res(fail('HIDDEN')); } };
   document.addEventListener('visibilitychange', onHide);
  });
  const go = o => Promise.race([kit._recordHere(o, ctl), closed]);
  let r, stalled = false;
  try { r = await go(opts); if (!(r.ok || r.status === 0) && r.code === 'STALL') { stalled = true; r = await go({ ...opts, audio: false }); } } catch (e) { r = fail('REC_ERROR', { detail: String(e) }); }
  clearInterval(watch); document.removeEventListener('visibilitychange', onHide); recBusy = false;
  if (!(r.ok || r.status === 0) && frame && !frame.isConnected) r = fail('CLOSED', { stats: r.stats }); // 닫힌 iframe은 '가려짐'으로도 보여요
  if (!(r.ok || r.status === 0)) return r;
  const raw = new Blob([r.blob], { type: r.type }), warn = [];
  let blob = raw, buf = null, info = null, flat = false;
  try { buf = await raw.arrayBuffer(); if (looksMp4(raw, buf)) info = summary(parseMp4(buf)); } catch (e) {}
  // 조각 mp4면 보통 mp4로 묶고, 재생기가 읽을 때만 바꿔요
  let pr = null;
  if (info && opts.flat !== false) { try { const f = flatten(buf, ms); if (f) { const p = await probe(f); if (p.ok && p.w && p.dur > 0) { blob = f; flat = true; pr = p; } } } catch (e) {} }
  if (!pr) pr = await probe(raw);
  if (pr.ok && pr.frames >= 15 && pr.luma >= 0 && pr.luma < 1.5) return fail('BLANK', { stats: r.stats, info, raw, blob, probe: pr });
  // 영상이 짧거나, 소리보다 일찍 끝나면(화면이 중간에 멈춘 파일) 알려요
  if (info?.video && (info.video.dur < ms * .0007 || (info.audio && info.video.dur < info.audio.dur - 1))) warn.push('SHORT');
  const audio = !r.hadAudio || (info && !info.audio) ? 'none' : r.stats.audioPeak < 2e-4 ? 'silent' : 'ok';
  if (opts.audio !== false && audio === 'none') warn.push('NO_AUDIO'); else if (audio === 'silent') warn.push('SILENT');
  r.stats.stalled = stalled;
  const out = { ok: true, blob, raw, flat, type: blob.type, ext: /mp4/.test(blob.type) ? '.mp4' : '.webm', audio, warn, messages: warn.map(c => T(MSG[c])), info, probe: pr, stats: r.stats };
  try { console.log('[SlimeClip] ' + JSON.stringify({ bytes: blob.size, type: blob.type, flat, audio, warn, v: info?.video, a: info?.audio, probe: pr, stats: r.stats })); } catch (e) {}
  return out;
 }

 /* ===== 화면(부모 창에만) ===== */
 const CSS = `
 .sc-pill{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 74px);transform:translateX(-50%);z-index:2600;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 24px);padding:7px 12px;background:rgba(30,18,28,.72);color:#fff;font:800 13px/1.3 ui-monospace,Consolas,"Noto Sans KR",monospace;pointer-events:none;white-space:nowrap}
 .sc-pill i{width:10px;height:10px;background:#ff3b4e;flex:none}.sc-pill.rec i{animation:sc-blink 1s steps(2) infinite}.sc-pill b{font-variant-numeric:tabular-nums}
 .sc-pill button{pointer-events:auto;font:inherit;padding:3px 8px;background:#fff2fa;color:#85255f;border:2px solid #ae387e;border-radius:0;margin-left:2px}
 @keyframes sc-blink{50%{opacity:.25}}
 .sc-bar{position:fixed;left:0;right:0;top:0;height:3px;z-index:2600;pointer-events:none}.sc-bar i{display:block;height:100%;width:0;background:#ff3b4e}
 .sc-rec{position:fixed;right:12px;top:calc(env(safe-area-inset-top,0px) + 74px);z-index:2500;min-width:46px;height:40px;padding:0 8px;display:flex;align-items:center;justify-content:center;gap:5px;font:800 13px ui-monospace,Consolas,"Noto Sans KR",monospace;background:#fff2fa;color:#85255f;border:3px solid #ae387e;border-radius:0}
 .sc-rec[hidden]{display:none}.sc-rec i{width:11px;height:11px;background:#ff3b4e;display:block}
 .sc-view{position:fixed;inset:0;z-index:2147482000;background:#0b0a0c;display:flex;flex-direction:column;align-items:center;justify-content:center;touch-action:none}
 .sc-view video{flex:1;min-height:0;width:100%;object-fit:contain;display:block;background:#000}
 .sc-view .sc-note{position:absolute;left:12px;right:12px;top:calc(env(safe-area-inset-top,0px) + 12px);padding:8px 10px;text-align:center;background:rgba(30,18,28,.82);color:#fff;font:700 13px/1.4 ui-monospace,Consolas,"Noto Sans KR",monospace}
 .sc-view .sc-note[hidden]{display:none}
 .sc-view .sc-acts{flex:none;width:100%;display:flex;gap:8px;padding:10px 12px calc(env(safe-area-inset-bottom,0px) + 10px);box-sizing:border-box}
 .sc-view .sc-acts button{flex:1;min-height:48px;font:800 15px ui-monospace,Consolas,"Noto Sans KR",monospace;background:#fff2fa;color:#85255f;border:3px solid #ae387e;border-radius:0}
 .sc-view .sc-acts .sc-go{background:#ff9fd0;color:#fff;flex:1.4}
 .sc-view .sc-unmute{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:12px 16px;font:800 15px ui-monospace,Consolas,"Noto Sans KR",monospace;background:#fff2fa;color:#85255f;border:3px solid #ae387e;border-radius:0}
 .sc-view .sc-unmute[hidden]{display:none}
 .sc-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 84px);transform:translateX(-50%);z-index:2147482100;width:max-content;max-width:calc(100vw - 32px);padding:9px 12px;text-align:center;background:rgba(30,18,28,.88);color:#fff;font:700 13px/1.4 ui-monospace,Consolas,"Noto Sans KR",monospace;pointer-events:none}`;
 const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
 const addCss = () => { if (document.getElementById('sc-css')) return; const s = el('style'); s.id = 'sc-css'; s.textContent = CSS; document.head.appendChild(s); };
 let toastT = 0;
 function say(text, ms = 3000) { addCss(); document.querySelector('.sc-toast')?.remove(); const t = el('div', 'sc-toast', text); document.body.appendChild(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), ms); }
 // 미리보기 동안 앱 노래를 쉬어요(index.html의 updateBgm이 clip-open을 봐요)
 const quietBgm = on => { document.body.classList.toggle('clip-open', on); try { document.dispatchEvent(new Event('adstate')); } catch (e) {} };

 // blob 재생이 막히면(WKWebView) 캐시 파일로 바꿔서 틀어요
 function loadVideo(v, blob) {
  return new Promise(res => {
   const url = URL.createObjectURL(blob); let fin = false, tmp = null;
   const clean = () => { URL.revokeObjectURL(url); const P = window.Capacitor?.Plugins; if (tmp && P?.Filesystem) P.Filesystem.deleteFile({ path: tmp, directory: 'CACHE' }).catch(() => {}); };
   const ok = via => { if (!fin) { fin = true; clearTimeout(t); res({ ok: true, via, clean }); } };
   const tryFile = async () => {
    const C = window.Capacitor, P = C?.Plugins; if (fin) return;
    if (!C?.isNativePlatform?.() || !P?.Filesystem || !C.convertFileSrc) { fin = true; res({ ok: false, clean }); return; }
    try {
     tmp = 'clip-preview-' + Date.now() + (/mp4/.test(blob.type) ? '.mp4' : '.webm');
     const data = await new Promise((a, b) => { const r = new FileReader(); r.onload = () => a(String(r.result).split(',')[1]); r.onerror = b; r.readAsDataURL(blob); });
     const f = await P.Filesystem.writeFile({ path: tmp, data, directory: 'CACHE' });
     v.onerror = () => { if (!fin) { fin = true; res({ ok: false, clean }); } }; v.onloadedmetadata = () => ok('file');
     v.src = C.convertFileSrc(f.uri); v.load();
    } catch (e) { if (!fin) { fin = true; res({ ok: false, clean }); } }
   };
   const t = setTimeout(tryFile, 2500);
   v.onloadedmetadata = () => ok('blob'); v.onerror = () => { clearTimeout(t); tryFile(); };
   v.src = url; v.load();
  });
 }
 function preview(res) {
  addCss();
  return new Promise(async done => {
   const box = el('div', 'sc-view'), v = el('video'), note = el('div', 'sc-note'), unmute = el('button', 'sc-unmute', T('소리 켜기')), acts = el('div', 'sc-acts');
   const again = el('button', '', T('다시 찍기')), close = el('button', '', T('닫기')), share = el('button', 'sc-go', T('공유'));
   for (const b of [again, close, share, unmute]) b.type = 'button';
   v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.loop = true; v.preload = 'auto';
   v.muted = !!window.__slimeClipNoMonitor;
   note.hidden = !res.messages?.length; note.textContent = (res.messages || []).join(' · '); unmute.hidden = true;
   acts.append(close, again, share); box.append(v, note, unmute, acts); document.body.appendChild(box); quietBgm(true);
   const loaded = await loadVideo(v, res.blob);
   if (!loaded.ok) { note.hidden = false; note.textContent = T('미리보기를 틀지 못했어요. 공유는 그대로 할 수 있어요'); }
   else { // 소리 켠 채로 틀어요. 브라우저가 막으면 소리 끄고 틀고 버튼으로 켜요(앱에서는 막지 않아요)
    v.play().catch(() => { v.muted = true; unmute.hidden = false; v.play().catch(() => {}); });
   }
   console.log('[SlimeClip] preview ' + JSON.stringify({ ok: loaded.ok, via: loaded.via, muted: v.muted, dur: v.duration, w: v.videoWidth, h: v.videoHeight }));
   unmute.onclick = () => { v.muted = false; unmute.hidden = true; v.play().catch(() => {}); };
   v.onclick = () => { if (!unmute.hidden) unmute.onclick(); };
   const finish = act => { try { v.pause(); } catch (e) {} v.removeAttribute('src'); v.load(); loaded.clean?.(); box.remove(); quietBgm(false); done(act); };
   close.onclick = () => finish('close'); again.onclick = () => finish('again');
   share.onclick = async () => { share.disabled = true; const r = await shareClip(res); share.disabled = false; if (r === false) { note.hidden = false; note.textContent = T(MSG.SHARE); } };
  });
 }
 // 공유는 share-video.js의 길(앱: 캐시 파일+공유 시트, 웹: navigator.share)을 그대로 써요
 async function shareClip(res) {
  const sv = window.SlimeVideo;
  if (!sv?.saveBlob) { console.warn('[SlimeClip] SlimeVideo.saveBlob 없음'); return false; }
  try { return await sv.saveBlob(res.blob, 'slime-' + Date.now() + (res.ext || '.mp4')); } catch (e) { console.warn('[SlimeClip] share', e); return false; }
 }

 // 손가락이 닿는 순간 시작해요. 첫 꾹이 영상 맨 앞에 오고, 장난감 소리도 그때 깨어나서 바로 이어져요.
 function arm(win, label) {
  return new Promise(res => {
   const pill = el('div', 'sc-pill'), cancel = el('button', '', T('취소')); cancel.type = 'button';
   pill.append(el('i'), el('b', '', label), cancel); document.body.appendChild(pill);
   let frame = null; try { frame = win === window ? null : win.frameElement; } catch (e) {}
   const fin = v => { clearInterval(iv); win.removeEventListener('pointerdown', onDown, true); pill.remove(); res(v); };
   const onDown = e => { if (e.target?.tagName !== 'CANVAS') return; setTimeout(() => fin('go'), 0); }; // 장난감이 먼저 소리를 깨우게 한 박자 뒤에
   const iv = setInterval(() => { if (frame && !frame.isConnected) fin('cancel'); }, 300);
   cancel.onclick = () => fin('cancel');
   win.addEventListener('pointerdown', onDown, true);
  });
 }
 let uiBusy = false, audioOffNext = false;
 async function start(opts = {}) {
  if (uiBusy) return null; addCss();
  if (!canRecord(window) || !pickMime(window)) { say(T(MSG.NO_RECORDER)); return fail('NO_RECORDER'); }
  uiBusy = true; document.dispatchEvent(new Event('slimeclipstate'));
  const ms = opts.ms || DEF.ms; let last = null;
  try {
   for (;;) {
    const win = opts.win || targetWin(); let stage = null; try { stage = findStage(win); } catch (e) {}
    if (!stage) { say(T(MSG.NO_STAGE)); return (last = fail('NO_STAGE')); }
    if (opts.arm !== false && await arm(win, T('화면을 만지면 8초 녹화가 시작돼요')) !== 'go') return (last = { ok: false, code: 'CANCEL' });
    const pill = el('div', 'sc-pill rec'), secs = el('b', '', String(Math.round(ms / 1000))), bar = el('div', 'sc-bar'), fill = el('i');
    bar.append(fill); pill.append(el('i'), el('b', '', T('녹화 중')), secs); document.body.append(pill, bar); // 이 표시는 영상에 안 찍혀요
    const r = await record({ ...opts, win, ms, audio: opts.audio !== false && !audioOffNext, onTick: p => { fill.style.width = p * 100 + '%'; secs.textContent = String(Math.max(0, Math.ceil((1 - p) * ms / 1000))); if (p >= 1) { pill.classList.remove('rec'); pill.firstChild.nextSibling.textContent = T('영상 만드는 중'); secs.textContent = ''; } } });
    pill.remove(); bar.remove(); last = r;
    if (!(r.ok || r.status === 0)) {
     // 소리까지 넣다가 실패했으면 다음에는 화면만 찍어 봐요
     if (r.hadAudio && (r.code === 'EMPTY' || r.code === 'REC_ERROR')) { audioOffNext = true; say(T(MSG[r.code]) + '. ' + T('다음에는 소리 없이 찍어 볼게요'), 4000); } else say(r.message, 3500);
     return r;
    }
    if ((await preview(r)) !== 'again') return r;
   }
  } finally { uiBusy = false; document.dispatchEvent(new Event('slimeclipstate')); }
 }
 let btn = null;
 function mountButton(opts = {}) {
  if (btn) return btn; addCss();
  btn = el('button', 'sc-rec'); btn.type = 'button'; btn.id = 'slimeClipBtn'; btn.setAttribute('aria-label', T('8초 영상 찍기')); btn.append(el('i'), el('span', '', '8s'));
  let toyOpen = false; document.addEventListener('phototoy', e => { toyOpen = !!(e.detail && e.detail.open); sync(); });
  const when = opts.when || (() => document.body.classList.contains('ball-open') || toyOpen || document.body.dataset.screen === 'play');
  const sync = () => { btn.hidden = uiBusy || !when() || !canRecord(window) || !pickMime(window); };
  btn.onclick = () => start(opts);
  document.addEventListener('slimeclipstate', sync);
  new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-screen'] });
  document.body.appendChild(btn); sync(); return btn;
 }

 window.SlimeClip = { version: 1, supported: () => canRecord(window) && !!pickMime(window), record, start, preview, share: shareClip, inspect, flatten: async (blob, trimMs) => flatten(await blob.arrayBuffer(), trimMs), probe, mountButton, findStage, messages: MSG, _recordHere: recordHere, _ensure: ensureKit, _pickMime: pickMime, _target: targetWin };
})();
