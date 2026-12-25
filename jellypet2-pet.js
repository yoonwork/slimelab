// 젤리펫 새판의 펫(12/20): 아스트라 도트 그림(pets.png)에 눈·입을 따로 얹고, 몸 전체를 눌리고 기울고 늘어나게 비틀어 그려요. 도트 한 칸 = 화면 한 칸.
(() => {
const W = 180, H = 220, N = W * H, META = window.JELLYPET2_PETS || {};
const hex = s => { const n = parseInt(s.slice(1), 16); return (255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16); };
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d'), img = cx.createImageData(W, H), buf = new Uint32Array(img.data.buffer);
let SH = null, SW = 0;                                                          // 그림판의 색 칸
const ready = new Promise(r => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = SW = i.width; c.height = i.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0); SH = new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer.slice(0)); r(); }; i.onerror = () => r(); i.src = 'img/jellypet2/pets.png'; });
// 말랑이 친구마다: 테두리 색, 눈·입 선 색, 손 색
const KIND = { bread: { line: '#743310', ink: '#4a2012', iris: '#a85a24', glow: '#f0a35a', paw: '#fbb957' }, dumpling: { line: '#6b3a1c', ink: '#4a2012', iris: '#a0582c', glow: '#eda56c', paw: '#ffe9cc' }, peach: { line: '#5c0f28', ink: '#3d0c14', iris: '#b83a5e', glow: '#ff8fae', paw: '#ffd071' }, bear: { line: '#0c5a55', ink: '#12302f', iris: '#12897a', glow: '#6ff0cf', paw: '#7df0cf' }, milk: { line: '#0d3f96', ink: '#33191c', iris: '#2a6fd0', glow: '#7cc4ff', paw: '#bfe9ff' }, cheese: { line: '#7d3206', ink: '#4a2008', iris: '#b5600f', glow: '#ffb238', paw: '#ffd42e' } };
for (const k in KIND) for (const c in KIND[k]) KIND[k][c] = hex(KIND[k][c]);
const LEAF = hex('#2d4504'), STAGES = ['drop', 'baby', 'child', 'adult'], LV = [1, .75, .5], FORMS = {};
for (const k in KIND) for (const s of STAGES) { const m = META[k + '_' + s], b = m && (m.body || m.drop); FORMS[k + '_' + s] = { kind: k, stage: s, a: b ? b[0][2] / 2 : 25, h: b ? b[0][3] : 44 }; }

const set = (x, y, c) => { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) buf[y * W + x] = c; };
function disc(cx0, cy, rx, ry, c, on) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx0 - rx); x <= cx0 + rx; x++) { const u = (x + .5 - cx0) / rx, v = (y + .5 - cy) / ry; if (u * u + v * v <= 1 && (!on || (x >= 0 && y >= 0 && x < W && y < H && buf[y * W + x]))) set(x, y, c); } }

// 몸 그림 한 장에 눈·입을 얹은 판
const body = new Uint32Array(140 * 140); let tile = body, tw = 0, th = 0;
const dot = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < tw && y < th) tile[y * tw + x] = c; };
function paste(s, ox, oy) { for (let y = 0; y < s[3]; y++) for (let x = 0; x < s[2]; x++) { const c = SH[(s[1] + y) * SW + s[0] + x]; if (c >>> 24) dot(ox + x, oy + y, c); } }
// 눈·입은 몸이 눌려도 찌그러지지 않게, 옮겨 간 자리에 그대로 그려요(at2: 그림 좌표 → 화면)
// 초롱초롱한 눈: k 눈동자, w 반짝임, i·l 아래쪽 비치는 빛. 크기 세 가지(1·.75·.5)
const WHITE = hex('#ffffff'), EYE = {"baby":["..kkkk..|.kkkkkk.|kwwwkkkk|kwwwkkkk|kwwkkkkk|kkkkkkwk|kkiiiikk|.killik.|..kkkk..",".kkkk.|kwwkkk|kwwkkk|kkkkkk|kkiiwk|.killk|..kkk.",".kk.|wwkk|wkkk|kkik|.kk."],"child":["..kkkkkk..|.kkkkkkkk.|kkwwwkkkkk|kwwwwkkkkk|kwwwwkkkkk|kkwwkkkkkk|kkkkkkkwwk|kkkiiiiwwk|kkiilliikk|.kiilliik.|..kkiikk..","..kkk..|.kkkkk.|kwwwkkk|kwwwkkk|kkwkkkk|kkkkkwk|kkiiikk|.kilik.|..kkk..",".kkk.|kwwkk|kwwkk|kkkkk|kiiwk|.kkk."],"adult":["....kkkkk....|..kkkkkkkkk..|.kkkkkkkkkkk.|.kkwwwwkkkkk.|kkwwwwwwkkkkk|kkwwwwwwkkkkk|kkwwwwwwkkkkk|kkkwwwwkkkkkk|kkkkkkkkkkkkk|kkkkkkkkkwwkk|kkkiiiiiiwwkk|.kkiiilliiik.|.kkiilllliik.|..kkiilliik..|....kkkkk....","..kkkkkk..|.kkkkkkkk.|kkwwwkkkkk|kwwwwkkkkk|kwwwwkkkkk|kkwwkkkkkk|kkkkkkkwwk|kkkiiiiwwk|kkiilliikk|.kiilliik.|..kkiikk..","..kkk..|.kkkkk.|kwwwkkk|kwwwkkk|kkwkkkk|kkkkkwk|kkiiikk|.kilik.|..kkk.."]}; const LID = { happy: ['..kkkkk..|.kkkkkkk.|kkk...kkk|kk.....kk', '..kkk..|.kkkkk.|kk...kk', '.kkk.|k...k'], shut: ['kk....|.kkk..|...kkk|.kkk..|kk....', 'kk..|.kk.|..kk|.kk.|kk..', 'k..|.kk|k..'] }; for (const S of [EYE, LID]) for (const k in S) S[k] = S[k].map(p => p.split('|'));
function eyes(m, l, o, K, lx, ly, at2, st) { 
  for (const n of ['eL', 'eR']) { const e = o.eye === 'wink' ? (n === 'eL' ? 'dot' : 'happy') : o.eye || 'dot', big = e === 'big'; const s = m[n][l], [x, y] = at2(s[4] + lx, s[5] + ly).map(Math.round), side = n === 'eL' ? -1 : 1;
    if (e === 'dot' || big) { const p = EYE[st][l], w = p[0].length, ox = x - (w >> 1), oy = y - (p.length >> 1) - (l < 2 ? 1 : 0) - (big ? 1 : 0); for (let j = 0; j < p.length; j++) for (let i = 0; i < w; i++) { const c = p[j][i]; if (c !== '.') dot(ox + i, oy + j, c === 'k' ? K.ink : c === 'w' ? WHITE : c === 'i' ? K.iris : K.glow); } continue; }
    const z = l === 0 && st !== 'baby' ? 0 : l === 2 || (l === 1 && st === 'baby') ? 2 : 1, p = LID[e === 'shut' ? 'shut' : 'happy'][z], w = p[0].length, n2 = p.length;   // 웃는 눈·감은 눈(뒤집기)·질끈
    for (let j = 0; j < n2; j++) for (let i = 0; i < w; i++) if (p[e === 'sleep' ? n2 - 1 - j : j][e === 'shut' && side > 0 ? w - 1 - i : i] === 'k') dot(x - (w >> 1) + i, y - (n2 >> 1) + j, K.ink); } }
function mouth(m, l, o, K, lx, ly, at2) { const s = m.mo[l], mo = o.mouth || 'w', [x, y] = at2(s[4] + lx, s[5] + ly).map(Math.round), k = Math.max(2, Math.round(s[2] * .42));
  const hole = (w, h, y0) => { for (let j = 0; j <= h; j++) for (let i = -w; i <= w; i++) { const u = Math.abs(i) / (w + .4), v = j / h; if (u ** 2.6 + v ** 3 > 1) continue; dot(x + i, y0 + j, (u / .7) ** 2 + ((v - 1) / .55) ** 2 < 1 ? hex('#ff8fa8') : hex('#8e1f3f')); } };
  if (mo === 'w' || mo === 'smile') return paste(s, Math.round(x - s[2] / 2), Math.round(y - s[3] / 2));   // 원본 그림의 부드러운 입 그대로
  if (mo === 'sad') { for (let i = -k; i <= k; i++) dot(x + i, y + Math.round((i / k) ** 2 * k * .6), K.ink); return; }
  if (mo === 'chew') { for (let i = -k + 1; i < k; i++) dot(x + i, y, K.ink); dot(x - k, y - 1, K.ink); dot(x + k, y - 1, K.ink); return; }
  if (mo === 'o') return hole(Math.max(1, k - 2), Math.max(2, k), y - 1);
  hole(mo === 'wide' ? k + 1 : Math.max(2, k), Math.round(k * (mo === 'wide' ? 2 : 1.35)) + 1, y - 1); }

/* o: {form, x, y(바닥), k(크기 1·.75·.5 근처), sx, sy, lean, jig(윗몸 출렁), dent:{x,d}(손가락 자국), pull:{x,y,ax,ay}, eye, mouth, look, pose('jump'|'sleep'), arms:[[x,y]..], foam, dirt(0~1), sil(실루엣 색)} */
function draw(ctx, o) {
  const F = FORMS[o.form], m = META[o.form], kind = F.kind, K = KIND[kind], k = o.k || 1, l = k > .87 ? 0 : k > .62 ? 1 : 2, r = k / LV[l], drop = F.stage === 'drop', a = F.a * k, h = F.h * k;
  const sx = (o.sx || 1) * r, sy = (o.sy || 1) * r, lean = o.lean || 0, bx = Math.round(o.x), by = Math.round(o.y), el = (drop ? 0 : o.jig || 0) * 26 * LV[l], dn = o.dent && o.dent.d > .01 ? o.dent : null, lk = o.look || [0, 0];
  const pose = drop ? 'drop' : o.pose && m[o.pose] ? o.pose : 'body', s = m[pose][l]; tw = s[2]; th = s[3]; const A2 = a / r;
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) body[y * tw + x] = SH[(s[1] + y) * SW + s[0] + x];
  if (o.arms && m.nub) m.nub.forEach((n, side) => { const y0 = Math.max(0, Math.floor(n[0] * th) - 3), y1 = Math.min(th - 1, Math.ceil(n[1] * th) + 1), ed = y => { if (side) { for (let x = tw - 1; x >= 0; x--) if (body[y * tw + x]) return x; } else for (let x = 0; x < tw; x++) if (body[y * tw + x]) return x; return 0; }, a0 = ed(y0), a1 = ed(y1); for (let y = y0 + 1; y < y1; y++) { const e = Math.round(a0 + (a1 - a0) * (y - y0) / (y1 - y0)); for (let x = side ? e + 1 : 0; x < (side ? tw : e); x++) body[y * tw + x] = 0; const n0 = s[2] * .14, dk = c => (c & 255) + ((c >> 8) & 255) + ((c >> 16) & 255) < 455; at0 = i => body[y0 * tw + a0 + (side ? -i : i)], ln = l ? 1 : 2; let ok = 0; for (let i = ln; i < 20 && !ok; i++) if (at0(i) && !dk(at0(i))) ok = at0(i); for (let i = 0; i < n0; i++) { let c = at0(i); if (i >= ln) { if (!c || dk(c)) c = ok; else ok = c; } body[y * tw + e + (side ? -i : i)] = c; } } });   // 깃발 들 때는 옆손을 떼고 움직이는 손을 그려요
  const pull = o.pull;
  const b0 = (m.body || m.drop)[l], f = LV[l], mo = m.mo ? m.mo[l] : [0, 0, 4, 4, tw / 2, th * .7], lx = Math.round(lk[0] * 2 * f), ly = Math.round(-lk[1] * 1.4 * f);
  buf.fill(0); tile = body;
  // 몸 좌표(X: 가운데 0, Y: 바닥 0, 그림 칸 단위) ↔ 화면
  const PX = (X, Y) => bx + (X / r + lean * Y / r) * sx, PY = Y => by - Y / r * sy, LX = (x, y) => ((x - bx) / sx - lean * (by - y) / sy) * r, LY = y => (by - y) / sy * r;
  const at = (x, y) => { let Y = (by - y) / sy; const X0 = (x - bx) / sx - lean * Y; if (dn) { const q = (X0 * r - dn.x) / (F.a * k * .5); Y /= 1 - dn.d * Math.exp(-q * q); } const q = Y / th, X = X0 - el * q * q, u = Math.floor(X + tw / 2), v = Math.floor(th - Y); return u >= 0 && v >= 0 && u < tw && v < th ? tile[v * tw + u] : 0; };
  // 잡아당긴 곳: 그림 자체가 당긴 쪽으로 쭉 늘어나요(잡은 줄 가운데가 제일 많이, 옆으로 갈수록 덜)
  let src = at, ext = 0, fwd = null;
  if (pull) { if (!pull.e) { const cy0 = by - h * .42, vx = pull.ax - bx, vy = pull.ay - cy0, v = Math.hypot(vx, vy) || 1; let d = a * .4; for (let i = d; i < a * 1.3 + 8; i++) if (at(bx + vx / v * i, cy0 + vy / v * i)) d = i; pull.e = [vx / v * (d - 2), cy0 - by + vy / v * (d - 2)]; }   // 잡은 자리 = 몸 가장자리
    // 찹쌀떡처럼: 잡은 볼살이 통째로 따라 나오고(끝은 둥글게), 목은 살짝 잘록, 멀수록 덜 끌려가요. L이 음수면(놓은 뒤 출렁) 안으로 들어가요
    const gx = bx + pull.e[0], gy = by + pull.e[1], dx = pull.x - gx, dy = pull.y - gy, D = Math.hypot(dx, dy) || 1, ux = pull.u ? pull.u[0] : dx / D, uy = pull.u ? pull.u[1] : dy / D, L = pull.u ? pull.L : D; pull.now = [ux, uy, L]; ext = Math.max(0, L) + 6;
    const side = Math.abs(ux), R0 = (a * side + h * .4 * (1 - side)) * 1.12, sg = (h * .47 * side + a * .62 * (1 - side)), sag = L * .07 * side;
    const cub = (u, d0, d1) => { const u2 = u * u, u3 = u2 * u; return (u3 - 2 * u2 + u) * d0 + (3 * u2 - 2 * u3) + (u3 - u2) * d1; };
    const par = Lt => { const A = R0 + Lt; let d0 = A / R0, d1 = d0 * .72; const k = Math.hypot(d0, d1); if (k > 2.9) { d0 *= 2.9 / k; d1 *= 2.9 / k; } return [A, d0, d1]; }, nar = (u, Lt) => { const v = Math.min(1, u / .7), e = v * v * (3 - 2 * v), w = Math.max(0, (u - .7) / .3); return 1 - Math.max(-.35, Math.min(.36 + .1 * (1 - side), Lt / (Lt + R0) * .7)) * e * (1 - .5 * w * w); }, pw = t0 => Math.exp(-Math.pow(Math.abs(t0 / sg), 3.4));
    src = (x, y) => { let ex = x - gx, ey = y - gy, q = ex * ux + ey * uy; if (q <= -R0) return at(x, y); ey -= sag * Math.sin(Math.min(1, (q + R0) / (R0 + Math.max(1, L))) * Math.PI); q = ex * ux + ey * uy; if (q <= -R0) return at(x, y); const t = ey * ux - ex * uy; let t0 = t, n = 0; for (let i = 0; i < 4; i++) { const Lt = L * pw(t0), [A, d0, d1] = par(Lt), u = (q + R0) / A; if (u > 1) { n = q - Lt; t0 = t / nar(1, Lt); } else { n = cub(u, d0, d1) * R0 - R0; t0 = (t0 + t / nar(u, Lt)) / 2; } } return at(gx + n * ux - t0 * uy, gy + n * uy + t0 * ux); };
    fwd = (x, y) => { const ex = x - gx, ey = y - gy, n = ex * ux + ey * uy, t0 = ey * ux - ex * uy; if (n <= -R0) return [x, y]; const Lt = L * pw(t0), [A, d0, d1] = par(Lt); let lo = 0, hi = 1; for (let i = 0; i < 12; i++) { const m2 = (lo + hi) / 2; cub(m2, d0, d1) * R0 - R0 < n ? lo = m2 : hi = m2; } const q = lo * A - R0, t = t0 * nar(lo, Lt); return [gx + q * ux - t * uy, gy + q * uy + t * ux + sag * Math.sin(lo * Math.PI)]; }; }
  const R = tw / 2 * sx + Math.abs(lean) * th * sy + Math.abs(el) + 3, x0 = Math.max(1, Math.floor(bx - R - ext)), x1 = Math.min(W - 2, Math.ceil(bx + R + ext)), y0 = Math.max(1, Math.floor(by - th * sy - 8 - ext)), y1 = Math.min(H - 2, Math.ceil(by + 6 + ext));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) buf[y * W + x] = src(x + .5, y + .5);
  const rim = c => kind === 'peach' && (c >> 8 & 255) > (c & 255) + 8 ? LEAF : K.line;                 // 복숭아 잎 테두리는 초록 그대로
  if (pull) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (buf[i] && buf[i] !== K.line && (x - bx - pull.e[0]) ** 2 + (y - by - pull.e[1]) ** 2 < (ext + 14) ** 2 && (!buf[i - 1] || !buf[i + 1] || !buf[i - W] || !buf[i + W])) buf[i] = rim(buf[i]); }
  else if (o.arms || dn || sy < .88 * r || Math.abs(el) > 1.5) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (buf[i] && (!buf[i - 1] || !buf[i + 1] || !buf[i - W] || !buf[i + W])) buf[i] = rim(buf[i]); }   // 눌려도 테두리가 끊기지 않게
  // 얼룩
  if (o.dirt > .02) { const col = hex('#b98a76'), DD = [[-.5, .3, 5, 3], [.42, .16, 6, 3], [.12, .8, 4, 3], [-.16, .1, 5, 3], [.55, .42, 4, 3]]; DD.forEach((d, i) => { const q = Math.max(0, Math.min(1, o.dirt * 5 - i)); if (q > 0) disc(PX(d[0] * a, d[1] * h), PY(d[1] * h), d[2] * k * q + .5, d[3] * k * q + .5, col, 1); }); }
  if (pose === 'body' && m.eL) { const at2 = (u, v) => { const X = u - tw / 2, Y = th - v, q = Y / th; let yy = Y; const X0 = X + el * q * q; if (dn) { const z = (X0 * r - dn.x) / (F.a * k * .5); yy *= 1 - dn.d * Math.exp(-z * z); } return [bx + (X0 + lean * yy) * sx, by - yy * sy]; }; tile = buf; tw = W; th = H; const S2 = [s[2], s[3]]; const p2 = (u, v) => { tw = S2[0]; th = S2[1]; const p = at2(u, v); tw = W; th = H; return fwd ? fwd(p[0], p[1]) : p; }; eyes(m, l, o, K, lx, ly, p2, F.stage); mouth(m, l, o, K, lx, ly, p2); [tw, th] = S2; tile = body; }
  // 손
  if (o.arms) for (const A of o.arms) if (A) { const q = 5.5 * Math.max(.8, k); disc(A[0], A[1], q, q, K.line); disc(A[0], A[1], q - 1.2, q - 1.2, K.paw); }
  // 거품
  if (o.foam && o.foam.length) { const pt = o.foam.map(f => [PX(f[0], f[1]), PY(f[1]), f[2]]); for (const p of pt) disc(p[0], p[1], p[2] + 1.2, p[2] + 1.2, hex('#7cb8ea')); for (const p of pt) disc(p[0], p[1], p[2], p[2], hex('#d4ecff')); for (const p of pt) disc(p[0] - .7, p[1] - .9, p[2] - 1.2, p[2] - 1.2, hex('#ffffff')); }
  if (o.sil) { const c = hex(o.sil); for (let i = 0; i < N; i++) if (buf[i]) buf[i] = c; }
  cx.putImageData(img, 0, 0); ctx.drawImage(cv, 0, 0);
  const my = (b0[3] - mo[5]) * r, mX = (mo[4] - b0[2] / 2 + lx) * r;
  return { PX, PY, a, h, top: PY(h), mouth: [PX(mX, my), PY(my) + 3], LX, LY };
}
// 이불 위로 내민 손
const css = c => `rgb(${c & 255},${(c >> 8) & 255},${(c >> 16) & 255})`;
function paw(ctx, form, x, y, q) { const K = KIND[FORMS[form].kind]; for (const [R, c] of [[q, K.line], [q - 1.2, K.paw]]) { ctx.fillStyle = css(c); for (let j = -Math.ceil(R); j <= R; j++) { const w = Math.round(Math.sqrt(Math.max(0, R * R - j * j))); if (w) ctx.fillRect(Math.round(x) - w, Math.round(y) + j, w * 2, 1); } } }
window.JellyPetArt = { draw, paw, FORMS, W, H, ready };
})();
