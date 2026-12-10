// 직접 만든 슬라임의 '사진': 진짜 사진에서 색을 뺀 결 지도(img/fold-*.jpg)를 고른 물감으로 다시 물들여요. slime-engine.js가 이 그림을 사진처럼 반죽해요.
// 곱하기로 칠하면 회색에 물을 들인 것처럼 보여요. 사진을 재 보니 진짜 슬라임은 ln C = ln S(v) - a*g(v) 였어요(v 결의 밝기, a 물감, g 그 자리에서 빛이 지나는 길이).
// 접힌 곳일수록 빛이 속을 오래 지나서 물감이 더 먹고(그늘이 회색이 아니라 짙은 색), 꼭대기는 덜 먹어서 연해져요. g 표는 tools/make-fold-maps.py가 사진에서 잰 값이에요.
const VMIN = .5, VMAX = 1.08, V0 = .93, MMAX = 1.5; // make-fold-maps.py와 같아야 해요
const lin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
const S0 = lin(V0);
// w,h 지도 크기 / ks,gs 빛이 지나는 길이 g(v) / a 사진 속 물감 흡수 [물감 띠, 바탕 띠] (물감을 안 고르면 사진 색 그대로)
export const FOLDS = {
 butter: { w: 960, h: 1440, ks: [.5, .662, .688, .713, .738, .763, .788, .813, .838, .863, .888, .913, .938, .963, 1, 1.04, 1.08], gs: [3.655, 3.385, 3.3, 2.979, 2.622, 2.325, 2.119, 1.861, 1.673, 1.439, 1.222, 1.085, 1, 1, .92, .46, 0], a: [[.001, .307, 1.454], [.001, .307, 1.454]] },
 icing: { w: 1152, h: 1728, ks: [.5, .612, .637, .662, .688, .713, .738, .763, .788, .813, .838, .863, .888, .913, .938, .963, 1, 1.04, 1.08], gs: [3, 2.701, 2.529, 2.231, 1.975, 1.762, 1.587, 1.45, 1.35, 1.267, 1.202, 1.144, 1.08, 1.029, 1, 1, .92, .46, 0], a: [[.159, 1.205, .951], [.109, .296, .264]] },
 cloud: { w: 960, h: 1440, ks: [.5, .662, .688, .713, .738, .763, .788, .813, .838, .863, .888, .913, .938, .963, 1, 1.04, 1.08], gs: [3, 2.225, 1.975, 1.762, 1.587, 1.45, 1.35, 1.267, 1.267, 1.267, 1.205, 1.096, 1, 1, .92, .46, 0], a: [[1.599, .583, .05], [.17, .089, .001]] },
};
const WHITE = [.012, .008, .002]; // 물감 안 든 슬라임 반죽
const hexA = (hex, f) => [1, 3, 5].map(i => Math.max(0, -Math.log(Math.max(lin(parseInt(hex.slice(i, i + 2), 16) / 255), 1e-3) / S0)) * f);
// 진하기 35(기본)가 미리보기의 '흰색 65% 섞음'과 비슷한 파스텔이 되도록 맞춘 곡선. 100은 고른 색 그대로
const strengthF = s => Math.pow(Math.min(100, Math.max(5, s === undefined || s === null ? 35 : s)) / 100, 1.3);

// 물들인 뒤엔 지도를 내려요(메모리). 시험 페이지만 keep으로 들고 있어요
const packs = new Map();
function loadImg(src) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('fold image: ' + src)); im.src = src; }); }
function pixels(im) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); return g.getImageData(0, 0, im.width, im.height).data; }
export async function loadFold(name, base = 'img/') { if (packs.has(name)) return packs.get(name); const [f, m] = await Promise.all([loadImg(`${base}fold-${name}.jpg`), loadImg(`${base}fold-${name}-m.jpg`)]); const p = { name, relief: f, w: f.width, h: f.height, F: pixels(f), M: pixels(m) }; packs.set(name, p); return p; }

// 물감 한 벌(colors)로 지도를 물들여 ImageData에 넣어요. A: 물감별 흡수 [[r,g,b],...] (0번이 사진의 물감 띠, 1번이 바탕 띠)
function paint(pack, A, out) {
 const def = FOLDS[pack.name], F = pack.F, M = pack.M, D = out.data, N = A.length, n = pack.w * pack.h;
 const G = new Float32Array(256), S = new Float32Array(256);
 for (let u = 0, k = 0; u < 256; u++) { const v = VMIN + u / 255 * (VMAX - VMIN); while (k < def.ks.length - 2 && v > def.ks[k + 1]) k++; const t = Math.max(0, Math.min(1, (v - def.ks[k]) / (def.ks[k + 1] - def.ks[k]))); G[u] = def.gs[k] + (def.gs[k + 1] - def.gs[k]) * t; S[u] = lin(Math.min(1, v)); }
 const EK = 227, EXP = new Float32Array(2048), ENC = new Uint8ClampedArray(4097), K = new Float32Array(256);
 for (let i = 0; i < 2048; i++) EXP[i] = Math.exp(-i / EK);
 for (let i = 0; i <= 4096; i++) { const c = i / 4096; ENC[i] = 255 * (c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055) + .5; }
 for (let i = 0; i < 256; i++) { const t = Math.max(0, Math.min(1, (i / 255 - .44) / .12)); K[i] = t * t * (3 - 2 * t); } // 띠 나누기 경계는 좁게 번져요
 const a0 = A[0], a1 = A[1 % N], a2 = A[2 % N], k8 = 1 / 255, BN = N > 3 ? N : 0;
 const r0 = a0[0], g0 = a0[1], b0 = a0[2], r1 = a1[0], g1 = a1[1], b1 = a1[2], r2 = a2[0], g2 = a2[1], b2 = a2[2];
 for (let i = 0, p = 0; i < n; i++, p += 4) {
  const u = F[p], g = G[u], s = S[u], m = M[p] * k8 * MMAX, nb = M[p + 1], dd = M[p + 2];
  let ar, ag, ab;
  if (N === 1) { ar = r0; ag = g0; ab = b0; }
  else {
   const w = m < 1 ? m : 1, st = nb + (dd - 128) * (BN ? .05 : .14) | 0, ki = K[st < 0 ? 0 : st > 255 ? 255 : st];
   if (BN) { // 4색 이상: 결을 따라 끌린 무늬를 색 수만큼 나눠요. 사진의 띠 경계에서 한 번 건너뛰어 진짜 접힘처럼
    const t = (st * k8 + .37 * w) * BN + 64 * BN, ii = t | 0, fr = t - ii, c0 = A[ii % BN], c1 = A[(ii + 1) % BN], e = fr < .86 ? 0 : (fr - .86) / .14, e2 = e * e * (3 - 2 * e);
    ar = c0[0] + (c1[0] - c0[0]) * e2; ag = c0[1] + (c1[1] - c0[1]) * e2; ab = c0[2] + (c1[2] - c0[2]) * e2;
   } else {
    const x = N === 2 ? r1 : r2 + (r1 - r2) * ki, y = N === 2 ? g1 : g2 + (g1 - g2) * ki, z = N === 2 ? b1 : b2 + (b1 - b2) * ki, dn = m > 1 ? m : 1;
    ar = x + (r0 * dn - x) * w; ag = y + (g0 * dn - y) * w; ab = z + (b0 * dn - z) * w;
   }
  }
  // 물감은 고르게 안 섞여요: 결 따라 잔줄과 큰 얼룩으로 살짝 진하고 연해요
  const dens = 1 + (dd - 128) * .0006 + (nb - 128) * .0009; ar *= dens; ag *= dens; ab *= dens;
  // 물감이 아주 진하면 빛이 깊이 못 들어가서 접힌 곳도 덜 어두워져요(g의 효과를 줄임)
  const gm = g - 1, er = ar * (1 + gm * (ar < 1.4 ? 1 : 1 / (1 + .9 * (ar - 1.4)))), eg = ag * (1 + gm * (ag < 1.4 ? 1 : 1 / (1 + .9 * (ag - 1.4)))), eb = ab * (1 + gm * (ab < 1.4 ? 1 : 1 / (1 + .9 * (ab - 1.4))));
  const ir = er * EK | 0, ig = eg * EK | 0, ib = eb * EK | 0;
  D[p] = ENC[s * EXP[ir > 2047 ? 2047 : ir] * 4096 | 0]; D[p + 1] = ENC[s * EXP[ig > 2047 ? 2047 : ig] * 4096 | 0]; D[p + 2] = ENC[s * EXP[ib > 2047 ? 2047 : ib] * 4096 | 0]; D[p + 3] = 255;
 }
}

// 엔진의 FEEL.gam(눌린 자리가 채널마다 어두워지는 정도)은 사진 색에 맞춘 값이라, 고른 색에 맞게 다시 계산해요.
// 버터 [.6,1,2.4]·아이싱 [.5,1.3,1.15]를 이 식이 거의 그대로 내요(사진의 물감을 넣으면 [.6,.98,2.4]·[.6,1.36,1.19]). 안 바꾸면 파란 슬라임을 버터 값으로 눌러 그늘이 초록빛으로 더러워져요
function gamFor(A) { const e = [0, 1, 2].map(c => A.reduce((t, a) => t + a[c], 0) / A.length), lo = Math.min(...e), g = e.map(x => .6 + 1.24 * (x - lo)), mean = (g[0] + g[1] + g[2]) / 3, k = mean < 1 ? 1 / mean : 1; return g.map(x => +Math.min(2.8, x * k).toFixed(3)); }

// 맑은 젤은 클리어 사진, 크림은 결 지도로 물들여요.
// src: 사진 슬라임과 같은 길로 가려고 쓰는 이름표. 파일을 읽지는 않고, jelly.html이 여기서 슬라임 이름(FEEL·PHOTO_FEEL 키)을 뽑아요
export function tintPlan(r) {
 if (!r) return null;
 const tex = r.texture || 'jelly', opaque = tex === 'butter' || tex === 'cloud' || tex === 'icing' || tex === 'crunch' || r.material === 'putty';
 if (!opaque && r.finish !== 'milky') return { fold: 'clear', feel: 'clear', colors: (r.colors || []).slice(), strength: r.strength, src: 'img/clear-slime.jpg' };
 if (r.look && r.look !== 'glitter') return null;
 const colors = (r.colors || []).slice(), N = colors.length, milk = !opaque; // 밀키: 매끈한 크림 결(아이싱 지도)에 고른 색만, 흰 띠 없이
 // 크런치: 알갱이를 사진에 그리면 만질 때 납작하게 늘어나고 기포처럼 보여서 안 그려요. 잔결이 많은 아이싱 결 + 소리로만 구분해요
 const fold = milk ? 'icing' : r.material === 'putty' ? 'butter' : tex === 'crunch' ? 'icing' : tex, feel = milk || tex === 'crunch' ? 'chocovanilla' : fold;
 // 물감이 없으면 2D 미리보기 색과 같게: 사진 색이 미리보기와 같은 버터(노랑)·아이싱·크런치(분홍)만 사진 색, 클라우드·밀키·퍼티는 흰 반죽(클라우드 사진은 파란 띠가 있어요)
 const own = (fold === 'butter' && tex === 'butter') || (fold === 'icing' && (tex === 'icing' || tex === 'crunch'));
 return { fold, feel, colors, strength: r.strength, swirl: N === 1 && !milk && fold !== 'butter', raw: !N && !own ? [WHITE] : null, src: `img/${feel}-slime.jpg` };
}

// 흰 반사광은 남기고, 빛이 통과하는 몸체에만 물감을 넣어요.
export function paintClear(im, colors = [], strength) {
 const valid = colors.filter(h => /^#[0-9a-f]{6}$/i.test(h));
 if (!valid.length) return im;
 const A = valid.map(h => hexA(h, strengthF(strength) * 1.65)), D = im.data, W = im.width, H = im.height;
 const enc = c => 255 * (c <= .0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - .055);
 const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
 const absorb = new Float32Array(256), base = new Float32Array(256);
 for (let k = 0; k < 256; k++) { const l = k / 255; absorb[k] = (1 - smooth((l - .84) / .145)) * (.55 + (1 - l) * 1.8); base[k] = lin(l); }
 for (let y = 0; y < H; y++) {
  const v = y / H, wave = .26 * Math.sin(v * Math.PI * 2 - .6) + .075 * Math.sin(v * Math.PI * 4 + .8);
  for (let x = 0; x < W; x++) {
   const p = (y * W + x) * 4, l = Math.round(D[p] * .3 + D[p + 1] * .55 + D[p + 2] * .15);
   // 사진의 S자 접힘과 잔결을 따라 파스텔 띠가 흘러요.
   const band = (x / W + wave + .12 * (l / 255 - .8) + 2) * A.length * 1.15;
   const n = Math.floor(band), f = smooth((band - n - .15) / .7), a = A[n % A.length], b = A[(n + 1) % A.length];
   // 색유리처럼 빛을 먹이되 밝기는 거의 되살려요(안 그러면 연노랑이 올리브색, 분홍이 탁한 자주가 돼요)
   const t0 = Math.exp(-(a[0] + (b[0] - a[0]) * f) * absorb[l] * 1.3), t1 = Math.exp(-(a[1] + (b[1] - a[1]) * f) * absorb[l] * 1.3), t2 = Math.exp(-(a[2] + (b[2] - a[2]) * f) * absorb[l] * 1.3);
   const k = 1.06 / Math.max(.2, .2126 * t0 + .7152 * t1 + .0722 * t2), bl = base[l];
   D[p] = enc(Math.min(1, bl * t0 * k)); D[p + 1] = enc(Math.min(1, bl * t1 * k)); D[p + 2] = enc(Math.min(1, bl * t2 * k));
  }
 }
 return im;
}
let clearImage;
async function makeClear(plan, opts) {
 const t0 = performance.now(), src = (opts.base || 'img/') + 'clear-slime.jpg';
 if (!clearImage || clearImage.src !== src) clearImage = { src, promise: loadImg(src) };
 let im;
 try { im = await clearImage.promise; } catch (e) { clearImage = null; throw e; }
 const c = document.createElement('canvas'), scale = Math.min(1, (opts.maxSize || 1152) / im.width);
 c.width = Math.round(im.width * scale); c.height = Math.round(im.height * scale);
 const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
 const d = g.getImageData(0, 0, c.width, c.height); paintClear(d, plan.colors, plan.strength); g.putImageData(d, 0, 0);
 return { canvas: c, relief: im, over: { gam: [1,1,1], beer: [0,0,0], floor: .92, ceil: 1.1, ao: .35, gloss: .58, rough: 95, lens: .065, relief: .12, wA: .012 }, ms: performance.now() - t0 };
}

// 물들인 그림을 만들어요. { canvas 엔진의 tPhoto가 될 그림, relief 결 계산용 원본 결 지도, over FEEL 덮어쓰기, ms 걸린 시간 }
// relief를 엔진 image로 넘기면 마블 색 띠를 굴곡으로 착각할 일이 없고, 어떤 색이든 눌러 보면 똑같은 결이 살아나요
export async function makeTinted(plan, opts = {}) {
 if (plan.fold === 'clear') return makeClear(plan, opts);
 const pack = await loadFold(plan.fold, opts.base), t0 = performance.now(), def = FOLDS[plan.fold], f = strengthF(plan.strength);
 const raw = plan.raw || (plan.colors && plan.colors.length ? null : def.a); // 물감을 안 고르면 사진 색 그대로
 const A = raw ? raw.map(a => a.slice()) : plan.colors.map(h => hexA(h, f));
 if (plan.swirl && A.length === 1) A.push(WHITE);
 const c = document.createElement('canvas'); c.width = pack.w; c.height = pack.h;
 const g = c.getContext('2d', { willReadFrequently: true }), im = g.createImageData(pack.w, pack.h);
 paint(pack, A, im); g.putImageData(im, 0, 0);
 const res = { canvas: c, relief: pack.relief, over: { gam: gamFor(A), gloss: plan.fold === 'cloud' ? .42 : .55, rough: 85, lens: .055 }, ms: performance.now() - t0 };
 if (!opts.keep) packs.delete(plan.fold);
 return res;
}
