// 비즈 슬랑이 (12/20 사용자 '장난감에 있는 슬랑이를 비즈 슬랑이마냥', '하트 슬랑이랑 딸기랑 합쳐'): 딸기·복숭아·우유팩·하트·구름·버터·마카롱 모양과 비즈 색, 딸기 잎
export const SHAPES = [['strawberry', '딸기'], ['peach', '복숭아'], ['milk', '우유팩'], ['heart', '하트'], ['cloud', '구름'], ['butter', '버터'], ['macaron', '마카롱']];
export const TILT = { strawberry: [.34, 0, -.16], peach: [.16, -.1, .08], milk: [.22, -.5, 0], butter: [.42, -.42, -.08], macaron: [.36, 0, -.1] };
const ss = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const box = (x, y, z, a, b, c, p) => Math.pow(Math.abs(x / a) ** p + Math.abs(y / b) ** p + Math.abs(z / c) ** p, -1 / p);
const make = {
  strawberry(x, y, z) { const a = Math.atan2(x, z), w = 1.04 + .30 * y - .10 * y * y, r = 1 + .012 * Math.cos(5 * a + .7) * Math.hypot(x, z), dip = .16 * Math.exp(-(x * x + z * z) / .10) * Math.max(0, y); return [x * w * r * .92, (1.10 * y - .06 * y * y - dip) * .92 - .06, z * w * r * .84]; },
  peach(x, y, z) { const cleft = Math.exp(-x * x / .06) * ss(-.35, .5, z) * .085, dip = .17 * Math.exp(-(x * x + z * z) / .14) * Math.max(0, y), tip = .07 * Math.exp(-(x * x + z * z) / .05) * Math.max(0, -y); return [1.0 * x * (1 + .06 * y), .93 * y - dip - tip, z * .92 - cleft]; },
  milk(x, y, z) { const t = box(x, y, z, .66, .98, .60, 9); x *= t; y *= t; z *= t; const roof = ss(.36, .92, y); return [x, y - .02, z * (1 - .70 * roof)]; },
  butter(x, y, z) { const t = box(x, y, z, 1.02, .52, .62, 8); return [x * t, y * t, z * t]; },
  macaron(x, y, z) { const r = Math.hypot(x, z), t = Math.pow((r / 1.0) ** 3 + Math.abs(y / .62) ** 3, -1 / 3), h = Math.abs(y * t), k = 1 - .075 * (1 - ss(.10, .24, h)); return [x * t * k, y * t, z * t * k]; },
};
export function fruit(name, pts) { // 공의 점들을 그 모양으로, 살짝 기울여서
  const f = make[name]; if (!f) return null; const out = new Float32Array(pts.length); for (let i = 0; i < pts.length; i += 3) out.set(lean(name, f(pts[i], pts[i + 1], pts[i + 2]), 1), i); return out;
}
export function lean(name, [x, y, z], way) { // 기울이기(1)·되돌리기(-1)
  const [a, b, c] = TILT[name] || [0, 0, 0]; let s, k, t; const X = q => { s = Math.sin(q); k = Math.cos(q); t = y * k - z * s; z = y * s + z * k; y = t; }, Y = q => { s = Math.sin(q); k = Math.cos(q); t = x * k + z * s; z = z * k - x * s; x = t; }, Z = q => { s = Math.sin(q); k = Math.cos(q); t = x * k - y * s; y = x * s + y * k; x = t; };
  if (way > 0) { Y(b); X(a); Z(c); } else { Z(-c); X(-a); Y(-b); } return [x, y, z];
}
// 자리마다 비즈 색
const mix = (a, b, t) => { t = Math.max(0, Math.min(1, t)); let o = 0; for (const s of [16, 8, 0]) o |= Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return o; };
export const HUE = {
  strawberry: (x, y, z, r) => { const row = (y + 1.1) / .27, j = Math.floor(row), w = Math.hypot(x, z), n = Math.max(3, Math.round(6.2832 * w / .36)), c = (Math.atan2(x, z) / 6.2832 + 1) * n + (j % 2) * .5, d = Math.hypot((row - j - .5) * .27, (c - Math.floor(c) - .5) * 6.2832 * w / n); return d < .062 && y < .62 ? 0xffd56a : mix(0xe0102f, 0xff5f5a, .62 * ss(.1, 1, y) + .35 * r); },
  peach: (x, y, z, r) => mix(mix(0xff6f7d, 0xffa07a, ss(-.2, .6, -x * .7 - y * .5)), 0xffd98f, ss(.1, .95, -x * .55 - y * .75 + .3 * r)),
  milk: (x, y, z, r) => { if (y > .40 || Math.abs(y + .70) < .11) return mix(0x3ea2ec, 0x8accff, r * .7); const u = x / .27, v = (y + .14) / .32, drop = z > .3 && Math.hypot(u * (1 + .6 * Math.max(0, v)), v) < 1.12; return drop ? mix(0x2f8fe0, 0x5fb2f5, r) : mix(0xfffaf0, 0xffffff, r); },
  heart: (x, y, z, r) => r > .93 ? 0xffffff : mix(0xf0286e, 0xff8fb8, .55 * ss(-.8, .8, y) + .42 * r),
  cloud: (x, y, z, r) => mix(0x9fc8ff, 0xffffff, ss(-.62, .22, y + .22 * r)),
  butter: (x, y, z, r) => mix(0xffc21f, 0xffec9a, .45 * ss(-.4, .5, y) + .5 * r),
  macaron: (x, y, z, r) => { const h = Math.abs(y); return h < .15 ? mix(0xfff0cf, 0xfffaf0, r) : h < .24 ? mix(0xa878e0, 0xb98cf0, r) : mix(0xb68cf0, 0xdcc2ff, .5 * ss(-.5, .6, y) + .45 * r); },
};
const BODY = { strawberry: '#8a0a1e', peach: '#c86a50', milk: '#b8c8d8', heart: '#a81a50', cloud: '#8aa8d8', butter: '#c08a18', macaron: '#7a52b0' };
const own = {}; // 모양마다 제 색 비즈가 가득
export const OWN = s => own[s] ||= { id: 'own', own: s, name: '비즈', feel: 'crunch', gum: 1, colors: [BODY[s], BODY[s]], mix: Array(6).fill(['mini', 0xffffff]), sound: 'bead', icon: { strawberry: ['#ff9a94', '#f0324a', '#a80f2a', '#ffd56a', '#ff6f6a'], peach: ['#ffd98f', '#ffa07a', '#f0707a', '#ffe6b0', '#ff8f80'], milk: ['#ffffff', '#f4f8ff', '#8accff', '#3ea2ec', '#ffffff'], heart: ['#ffc2d8', '#ff6fa4', '#e02a6c', '#ffffff', '#ff9ac0'], cloud: ['#ffffff', '#e4f0ff', '#9fc8ff', '#ffffff', '#c4dcff'], butter: ['#fff2b8', '#ffd84f', '#f0b020', '#fff6cc', '#ffe480'], macaron: ['#ecdcff', '#c9a4f6', '#9a6edc', '#fff0cf', '#b68cf0'] }[s] };
// 하트 슬랑이(슬랑이 공방)에 있던 맑은 젤 속 파츠들
const gel = (id, name, colors, mix, icon) => ({ id, name, core: 'slime', feel: 'jelly', gum: 1, colors, mix, sound: 'gem', icon });
export const GELS = [
  gel('gel-peach', '복숭아 젤', ['#ffb6d0', '#ff9cc0'], [['gem'], ['pearl'], ['star'], ['rose'], ['gem'], ['pearl']], ['#ffe9f1', '#ffb6d0', '#f58fb4', '#e0348a', '#ffffff']),
  gel('gel-sea', '바다 유리', ['#9fe8e0', '#7edad4'], [['stone', 0x4fd2c4], ['pearl'], ['ice'], ['stone', 0x2a7cf0], ['pearl'], ['star']], ['#e0fffa', '#9fe8e0', '#58bdb8', '#2a7cf0', '#ffffff']),
  gel('gel-lav', '라벤더 반짝', ['#c4a8f6', '#ad8cec'], [['star'], ['gem'], ['nansa'], ['star'], ['pearl'], ['sequin']], ['#f0e6ff', '#c4a8f6', '#946ad8', '#ffe08a', '#ffffff']),
  gel('gel-fruit', '과일 젤', ['#ffe896', '#ffdc6c'], [['slice'], ['slice'], ['pome'], ['slice'], ['pearl'], ['banana']], ['#fff8d4', '#ffe588', '#eebb44', '#ff7a3c', '#58a83a']),
];
// 딸기 꼭지 잎 일곱 장과 줄기, 복숭아 잎 한 장. 꼭지 자리를 원점으로 만들어요
export function leaves(T, name) {
  if (name !== 'strawberry' && name !== 'peach') return null; const P = [], C = [], I = [], c = new T.Color(), lo = new T.Color(0x2f8a34), hi = new T.Color(0xa6dc62);
  const sheet = (fn, w, h, round) => { const at = P.length / 3; for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) { const u = i / w, v = j / h; P.push(...fn(u, v)); const vein = round ? .3 : Math.exp(-Math.abs(u - .5) * 22); c.copy(lo).lerp(hi, Math.min(1, .16 + .42 * v + .34 * vein + (round ? 0 : .05 * Math.sin(40 * v - 16 * Math.abs(u - .5))))); C.push(c.r, c.g, c.b); if (i < w && j < h) { const k = at + i + j * (w + 1); I.push(k, k + 1, k + w + 1, k + 1, k + w + 2, k + w + 1); } } };
  const leaf = (dir, len, wide, rise) => sheet((u, v) => { const s = u * 2 - 1, half = wide * Math.pow(Math.sin(Math.PI * Math.min(1, .06 + .94 * v)), .8) * (1 + .08 * Math.cos(v * 30)), r = .02 + len * v, a = dir + .18 * v * v * Math.sin(dir * 3), y = rise(v) + .05 * s * s * half / wide - .02 * (1 - Math.abs(s)); return [Math.sin(a) * r + Math.cos(a) * s * half, y, Math.cos(a) * r - Math.sin(a) * s * half]; }, 8, 16);
  const stem = (tall, bend) => sheet((u, v) => { const a = u * 6.2832, r = (.052 - .014 * v) * Math.min(1, (1.001 - v) * 14); return [Math.sin(a) * r + bend * v * v, -.04 + tall * v, -Math.cos(a) * r]; }, 12, 10, true);
  if (name === 'strawberry') { for (let i = 0; i < 7; i++) leaf(i * .8976 + .2, .60 + .10 * Math.sin(i * 3.4 + .9), .145, v => .075 + .10 * Math.sin(v * 2.4) - .20 * v * v + .10 * v ** 6); stem(.30, .07); }
  else { leaf(1.15, .78, .20, v => .10 + .34 * Math.sin(v * 2.3) - .10 * v * v); stem(.24, -.05); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
