// 늘어나는 과일: 알갱이 700개가 서로 끈끈하게 붙어 있고(늘리면 가늘어지고 다시 닿으면 합쳐짐), 알갱이마다 사진의 제자리를 기억해 사진째 늘어나요
(() => {
const NK = window.NK ?? 1.8, GR = window.GR ?? .31, TN = .006, CO = window.CO ?? .26, RING = 15, H = .165, HR = .52, FR = window.FR ?? .5, ST = window.ST ?? .0015; // FR·ST=바닥에 붙는 힘 // H=이웃 거리, HR=끈이 끊어지는 거리
class Goo {
  constructor() {
    const P = [0, 0]; for (let k = 1; k <= RING; k++) for (let i = 0; i < k * 6; i++) { const a = (i + k * .37) / (k * 6) * 6.28318, q = k / RING * .955; P.push(Math.cos(a) * q, Math.sin(a) * q); }
    const n = this.n = P.length / 2, F = () => new Float32Array(n);
    this.hx = Float32Array.from({ length: n }, (_, i) => P[i * 2]); this.hy = Float32Array.from({ length: n }, (_, i) => P[i * 2 + 1]);
    this.x = F(); this.y = F(); this.px = F(); this.py = F(); this.vx = F(); this.vy = F(); this.r = F(); this.m = F(); this.dent = F(); this.fr = F(); this.rho = F(); this.near = F();
    this.has = new Uint8Array(n * n); this.max = n * 26; this.si = new Uint16Array(this.max); this.sj = new Uint16Array(this.max); this.sl = new Float32Array(this.max); this.ns = 0;
    this.pi = new Uint16Array(n * 160); this.pj = new Uint16Array(n * 160); this.pq = new Float32Array(n * 160); this.np = 0;
    this.hold = F(); this.lam = F(); this.gx = F(); this.gy = F(); this.g2 = F(); this.cx = F(); this.cy = F(); this.touch = new Map(); this.B = [-2, -2, 2, 2]; this.snap = 0; this.flow = 0; this.reset();
  }
  reset() { const n = this.n; this.x.set(this.hx); this.y.set(this.hy); this.vx.fill(0); this.vy.fill(0); this.m.fill(0); this.dent.fill(0); this.fr.fill(1); this.r.fill(1); this.has.fill(0); this.ns = 0; this.touch.clear(); this.pairs(); this.link(1); this.density(); let s = 0, c = 0; for (let i = 0; i < n; i++) if (this.hx[i] ** 2 + this.hy[i] ** 2 < .5) { s += this.rho[i]; c++; } this.rho0 = s / c; this.still = 0; }
  pairs() { const { n, x, y } = this, cs = H, G = this.grid || (this.grid = new Map()); G.clear(); let k = 0; const lim = this.pi.length;
    for (let i = 0; i < n; i++) { const key = (Math.floor(x[i] / cs) + 500) * 1000 + Math.floor(y[i] / cs) + 500; let c = G.get(key); if (!c) G.set(key, c = []); c.push(i); }
    for (const [key, a] of G) for (const o of [0, 1, 999, 1000, 1001]) { const b = o ? G.get(key + o) : a; if (!b) continue; for (let p = 0; p < a.length; p++) for (let q = o ? 0 : p + 1; q < b.length; q++) { const i = a[p], j = b[q], dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy; if (d2 < H * H && k < lim) { this.pi[k] = i; this.pj[k] = j; this.pq[k++] = Math.sqrt(d2) / H; } } }
    this.np = k; }
  density() { const { rho, near, pi, pj, pq, np } = this; rho.fill(0); near.fill(0); for (let k = 0; k < np; k++) { const q = 1 - pq[k], a = q * q, b = a * q, i = pi[k], j = pj[k]; rho[i] += a; rho[j] += a; near[i] += b; near[j] += b; } }
  link(all) { const { n, has, pi, pj, pq, np, rho, rho0 } = this; for (let k = 0; k < np && this.ns < this.max; k++) { if (!all && (pq[k] > .66 || rho[pi[k]] > rho0 * (this.rel > 0 ? 2.2 : 1.2))) continue; let i = pi[k], j = pj[k]; if (i > j) { const t = i; i = j; j = t; } if (has[i * n + j]) continue; has[i * n + j] = 1; this.si[this.ns] = i; this.sj[this.ns] = j; this.sl[this.ns++] = Math.max(pq[k] * H, .05); } }
  down(id, x, y) { const { n } = this, w = []; let R = GR; for (const o of this.touch.values()) { const D = Math.hypot(o.x - x, o.y - y); if (D < .8) { R = Math.max(.15, D * .38); if (o.mv < .1) o.w = o.w.filter(q => Math.hypot(q[1], q[2]) < R); } } for (let i = 0; i < n; i++) { const dx = this.x[i] - x, dy = this.y[i] - y, d = Math.hypot(dx, dy); if (d < R) w.push([i, dx, dy, (1 - (d / R) ** 2) ** 1.2]); } this.touch.set(id, { x, y, ox: x, oy: y, sx: x, sy: y, t: 0, mv: 0, w }); return w.length > 3; }
  move(id, x, y) { const t = this.touch.get(id); if (!t) return; t.mv += Math.hypot(x - t.x, y - t.y); t.x = x; t.y = y; this.still = 0; }
  up(id) { const t = this.touch.get(id); this.touch.delete(id); return t; }
  hit(x, y) { let b = 9; for (let i = 0; i < this.n; i++) { const d = (this.x[i] - x) ** 2 + (this.y[i] - y) ** 2; if (d < b) b = d; } return Math.sqrt(b); }
  step(dt) { const { n, x, y, px, py, vx, vy, m, dent, fr, r, rho, near, B } = this, drag = Math.exp(-dt * 9); this.flow = 0; this.snap = 0;
    let vm = 0; for (let i = 0; i < n; i++) { px[i] = x[i]; py[i] = y[i]; vx[i] *= drag; vy[i] *= drag; x[i] += vx[i] * dt; y[i] += vy[i] * dt; }
    const hold = this.hold; hold.fill(0); for (const t of this.touch.values()) { t.t += dt; const f = 1 - Math.exp(-dt * 26); t.sx += (t.x - t.sx) * f; t.sy += (t.y - t.sy) * f; const g = Math.max(.8, 1 - t.t * .25), pr = Math.min(1, t.t * 5) * Math.max(0, 1 - t.mv * 2.2);
      for (const [i, dx, dy, w] of t.w) { hold[i] = Math.max(hold[i], Math.min(1, w * 2) * Math.min(1, t.mv * 9)); const k = Math.min(1, w * 1.5) * .7; x[i] += (t.sx + dx * g - x[i]) * k * Math.min(1, t.mv * 9); y[i] += (t.sy + dy * g - y[i]) * k * Math.min(1, t.mv * 9); }
      for (let i = 0; i < n; i++) { const dx = x[i] - t.sx, dy = y[i] - t.sy, d2 = dx * dx + dy * dy; if (d2 < .09) { const q = 1 - d2 / .09, z = q * q; dent[i] += (z - dent[i]) * (z > dent[i] ? 1 - Math.exp(-dt * 14) : 0); fr[i] *= 1 - z * dt * 5; if (pr > .01) { const d = Math.sqrt(d2) + 1e-4; x[i] += dx / d * pr * q * dt * .16; y[i] += dy / d * pr * q * dt * .16; } } } }
    // 늘어난 만큼 옆구리가 두 손가락을 잇는 선으로 모여요(부피가 그대로니까)
    if (this.touch.size) { const T = [...this.touch.values()], a = T[0]; let bx, by; if (T[1]) { bx = T[1].sx; by = T[1].sy; } else { bx = by = 0; for (let i = 0; i < n; i++) { bx += x[i]; by += y[i]; } bx /= n; by /= n; } const ax = bx - a.sx, ay = by - a.sy, l = Math.hypot(ax, ay), key = this.touch.size; if (this.lk === key && l > .35) { const st = Math.min(.06, Math.max(0, l - this.ll) / l) * NK; if (st > 0) for (let i = 0; i < n; i++) { const X = x[i] - a.sx, Y = y[i] - a.sy, u = (X * ax + Y * ay) / l / l; if (u <= 0 || u >= 1) continue; const p = (-X * ay + Y * ax) / l, m2 = p * st * Math.sin(u * 3.1416); x[i] += ay / l * m2; y[i] -= ax / l * m2; } } this.ll = l; this.lk = key; } else this.lk = 0;
    // 놓으면 가운데로 탱글하게 돌아와요
    if (this.rel > 0) { let bx = 0, by = 0; for (let i = 0; i < n; i++) { bx += x[i]; by += y[i]; } bx /= n; by /= n; const q = dt * 2.2 * Math.min(1, this.rel * 3); for (let i = 0; i < n; i++) { const dx = bx - x[i], dy = by - y[i], l = Math.hypot(dx, dy); if (l > .1) { const w = q * Math.min(1, l) * Math.max(0, l - .1) / l; x[i] += dx * w; y[i] += dy * w; } } }
    // 끈: 천천히 당기면 그대로 늘어나고, 빨리 당기면 조금 돌아와요
    const { si, sj, sl, has, rho0 } = this, back = this.rel > 0 ? .9 : .05; this.rel = Math.max(0, (this.rel || 0) - dt); let ns = this.ns;
    for (let z = 0; z < 2; z++) for (let k = 0; k < ns; k++) { const i = si[k], j = sj[k], dx = x[j] - x[i], dy = y[j] - y[i], d = Math.sqrt(dx * dx + dy * dy) + 1e-6, L = sl[k]; if (d <= L) continue; const f = (d - L) / d * .3; x[i] += dx * f; y[i] += dy * f; x[j] -= dx * f; y[j] -= dy * f; }
    for (let k = 0; k < ns; k++) { const i = si[k], j = sj[k], dx = x[j] - x[i], dy = y[j] - y[i], d = Math.sqrt(dx * dx + dy * dy) + 1e-6; let L = sl[k];
      if (d > L * 1.05) L += dt * 9 * Math.max(.04, 1 - L / .30) * (d - L * 1.05); else if (d < L * .9) L -= Math.min(.5, dt * 6) * (L * .9 - d); if (L > .12) L -= dt * back * (L - .12); sl[k] = L;
      if (d > HR || L > HR * .95) { has[i * n + j] = 0; ns--; si[k] = si[ns]; sj[k] = sj[ns]; sl[k] = sl[ns]; k--; this.snap++; continue; }
      const f = (d - L) / d * (d > L ? .3 : .16); x[i] += dx * f; y[i] += dy * f; x[j] -= dx * f; y[j] -= dy * f; }
    this.ns = ns;
    for (let i = 0; i < n; i++) { const dx = x[i] - px[i], dy = y[i] - py[i], d = Math.sqrt(dx * dx + dy * dy), h = (1 - hold[i]) * (this.rel > 0 ? .45 : 1) * Math.min(1, rho[i] / rho0 * 1.1), k = Math.max(0, 1 - ST * h / (d + 1e-9)) * (1 - FR * h), q = d * k > .16 ? .16 / d : k; x[i] = px[i] + dx * q; y[i] = py[i] + dy * q; }
    this.pairs(); this.density(); this.link(0); this.str = (this.str || 0) + ((this.touch.size ? 1 : 0) - (this.str || 0)) * Math.min(1, dt * 3);
    // 부피 지키기: 빽빽하면 서로 밀고 성기면 살짝 당겨요(알갱이마다 이웃 수로 나눠서 터지지 않게)
    const { pi, pj, pq, np, lam, gx, gy, g2, cx, cy } = this, KG = 2 / (H * rho0);
    // 겉면이 안으로 오므라드는 힘: 늘리면 구멍 대신 허리가 가늘어져요
    { gx.fill(0); gy.fill(0); for (let k = 0; k < np; k++) { const i = pi[k], j = pj[k], q = 1 - pq[k], dx = (x[j] - x[i]) * q, dy = (y[j] - y[i]) * q; gx[i] += dx; gy[i] += dy; gx[j] -= dx; gy[j] -= dy; } const str = Math.min(1, this.str || 0); for (let i = 0; i < n; i++) { const g = Math.sqrt(gx[i] ** 2 + gy[i] ** 2), w = Math.min(1, Math.max(0, g - .12) * 4) * TN * str * (1 - hold[i]); if (w > 0) { x[i] += gx[i] / g * w; y[i] += gy[i] / g * w; } } }
    for (let it = 0; it < 4; it++) { rho.fill(0); gx.fill(0); gy.fill(0); g2.fill(0); cx.fill(0); cy.fill(0);
      for (let k = 0; k < np; k++) { const i = pi[k], j = pj[k], dx = x[j] - x[i], dy = y[j] - y[i], d = Math.sqrt(dx * dx + dy * dy) + 1e-6, q = 1 - d / H; if (q <= 0) continue; rho[i] += q * q; rho[j] += q * q; const g = KG * q / d, a = g * dx, b = g * dy; gx[i] += a; gy[i] += b; gx[j] -= a; gy[j] -= b; const z = (KG * q) ** 2; g2[i] += z; g2[j] += z; }
      for (let i = 0; i < n; i++) { const c = rho[i] / rho0 - 1; lam[i] = (c > 0 ? c : Math.max(-.6, c) * CO) / (g2[i] + gx[i] * gx[i] + gy[i] * gy[i] + 30); }
      for (let k = 0; k < np; k++) { const i = pi[k], j = pj[k]; let dx = x[j] - x[i], dy = y[j] - y[i]; const d = Math.sqrt(dx * dx + dy * dy) + 1e-6, q = 1 - d / H; if (q <= 0) continue; if (d < 1e-4) { dx = ((i * 7 + j) % 13 - 6) * 1e-5; dy = ((i + j * 5) % 11 - 5) * 1e-5; } const f = ((lam[i] + lam[j]) * KG * q + Math.max(0, .042 - d) * .12) / d; cx[i] -= dx * f; cy[i] -= dy * f; cx[j] += dx * f; cy[j] += dy * f; }
      for (let i = 0; i < n; i++) { const d = Math.sqrt(cx[i] ** 2 + cy[i] ** 2), w = d > .03 ? .03 / d : 1; x[i] += cx[i] * w; y[i] += cy[i] * w; if (x[i] < B[0]) x[i] = B[0]; if (x[i] > B[2]) x[i] = B[2]; if (y[i] < B[1]) y[i] = B[1]; if (y[i] > B[3]) y[i] = B[3]; } }
    for (let k = 0; k < np; k++) { const i = pi[k], j = pj[k], q = 1 - pq[k], c = dt * 1.4 * q * q * Math.min(1, rho0 / Math.max(rho[i], rho[j])), a = (m[j] - m[i]) * c; m[i] += a; m[j] -= a; const b = (dent[j] - dent[i]) * c * 1.6; dent[i] += b; dent[j] -= b; const z = c * 5, u = (vx[j] - vx[i]) * z, v = (vy[j] - vy[i]) * z; vx[i] += u; vy[i] += v; vx[j] -= u; vy[j] -= v; }
    const e = Math.exp(-dt * .55); let live = 0;
    for (let i = 0; i < n; i++) { if (x[i] < B[0]) x[i] = B[0]; if (x[i] > B[2]) x[i] = B[2]; if (y[i] < B[1]) y[i] = B[1]; if (y[i] > B[3]) y[i] = B[3];
      let dx = x[i] - px[i], dy = y[i] - py[i], s = Math.sqrt(dx * dx + dy * dy); if (s > .16) { const q = .16 / s; dx *= q; dy *= q; x[i] = px[i] + dx; y[i] = py[i] + dy; s = .16; }
      if (s < .00012) { x[i] = px[i]; y[i] = py[i]; dx = dy = 0; } vx[i] = vx[i] * .35 + dx / dt * .65; vy[i] = vy[i] * .35 + dy / dt * .65; this.flow += s; live += s; m[i] = Math.min(1, m[i] + Math.max(0, s - .002) * .16); fr[i] = Math.max(0, fr[i] - s * 1.6); dent[i] *= e;
      const c = Math.max(.08, rho[i] / rho0), R = Math.min(2.8, Math.max(1, Math.pow(c, -.5))); r[i] += (R - r[i]) * Math.min(1, dt * 14); }
    this.flow = live / n / dt; }
}

const VS = `#version 300 es
in vec2 q;in vec2 p;in vec2 h;in vec4 d;uniform vec4 V;uniform float R;out vec2 k;out vec2 uv;out vec4 e;
void main(){k=q;uv=h;e=d;gl_Position=vec4((p+q*R*d.x)*V.xy+V.zw,0,1);}`;
const FS = `#version 300 es
precision highp float;in vec2 k;in vec2 uv;in vec4 e;layout(location=0)out vec4 a;layout(location=1)out vec4 b;
void main(){float z=1.-dot(k,k);if(z<=0.)discard;float w=z*z*.19*pow(e.x,-1.02);a=vec4(uv*w,w,e.z*w);b=vec4(e.y*w,e.w*w,0,w);}`;
const VQ = `#version 300 es
in vec2 q;out vec2 t;void main(){t=q*.5+.5;gl_Position=vec4(q,0,1);}`;
const FB = `#version 300 es
precision highp float;in vec2 t;uniform sampler2D A;uniform vec2 s;uniform float sel;out vec4 o;
void main(){vec4 c=vec4(0);float W=0.;for(int i=-6;i<=6;i++){float f=float(i),g=exp(-f*f/14.);vec4 v=texture(A,t+s*f);if(sel>.5)v=vec4(min(v.z,1.6),v.w,0,0);c+=v*g;W+=g;}o=c/W;}`;
const FS2 = `#version 300 es
precision highp float;in vec2 t;uniform sampler2D A;uniform vec2 s;out vec4 o;
void main(){o=texture(A,t)*.196+(texture(A,t+s*1.41)+texture(A,t-s*1.41))*.297+(texture(A,t+s*3.29)+texture(A,t-s*3.29))*.095+(texture(A,t+s*5.2)+texture(A,t-s*5.2))*.01;}`;
const FC = `#version 300 es
precision highp float;in vec2 t;uniform sampler2D A,B,G,F,T;uniform vec2 px,asp;uniform vec3 avg;uniform float ice;out vec4 o;
const float C=.27;
float hh(vec2 p){vec4 a=texture(A,p);float w=a.z;float bl=texture(G,p).x;float f=1.-exp(-1.7*max(w-C,0.));return f*.62+smoothstep(.0,1.15,bl)*.62-a.w/max(w,.05)*.5*min(1.,w);}
float box(vec2 p,vec2 c,vec2 s,float b,float r){float x=cos(r),y=sin(r);p-=c;p=vec2(p.x*x+p.y*y,-p.x*y+p.y*x);vec2 d=abs(p)-s;return 1.-smoothstep(-b,b,length(max(d,0.))+min(max(d.x,d.y),0.)-.05);}
void main(){vec4 a=texture(A,t),b=texture(B,t);float w=a.z,aa=max(fwidth(w)*.8,.012),cov=smoothstep(C-aa,C+aa,w);
 vec2 sh=vec2(-.028,.04)*asp;float s1=texture(G,t+sh).x,s2=texture(G,t+sh*2.4).x;float sa=(smoothstep(.02,.95,s1)*.3+smoothstep(.0,.9,s2)*.13);vec3 sc=mix(vec3(.42,.16,.27),avg*.62,.55);vec4 S=vec4(sc*sa,sa);
 if(cov<.002){o=S;return;}
 vec2 uv=a.xy/max(w,1e-4);float m=smoothstep(.02,.62,b.x/max(b.w,1e-3)),fr=b.y/max(b.w,1e-3);vec2 u1=uv*FRUIT+.5;vec3 f=texture(F,u1).rgb,g=texture(T,uv*.4+.5+vec2(.0)).rgb;vec3 c=mix(f,g,m);
 vec2 e=px*3.;float hx=hh(t+vec2(e.x,0))-hh(t-vec2(e.x,0)),hy=hh(t+vec2(0,e.y))-hh(t-vec2(0,e.y));vec2 gr=vec2(hx,hy)*GS;vec3 n=normalize(vec3(-gr,1.));
 float K=mix(.3,1.,max(m,clamp(a.w/w*1.6,0.,1.)));vec3 L=normalize(vec3(-.45,.62,.72));float df=dot(n,L)-L.z;
 float thin=1.-smoothstep(C,1.05,w);
 c=mix(c,c*c*1.1,.12*m*(1.-thin));                       // 두꺼운 곳은 더 진하게
 c*=1.+clamp(df,-.55,.4)*.62*K;                                          // 빛 받는 쪽은 밝게
 c+=avg*pow(max(dot(n.xy,normalize(vec2(.55,-.75))),0.),1.6)*.42*K; // 반대쪽 끝은 속으로 빛이 비쳐요
 c=mix(c,c*1.12+avg*.1,thin*.7);
 c=mix(c,vec3(.97,.965,.98),fr*.13*(1.-m));
 float sp=box(n.xy,vec2(-.40,.47),vec2(.1,.17),.07,.62)*.82+box(n.xy,vec2(-.16,.2),vec2(.015,.03),.05,.62)*.22+box(n.xy,vec2(.56,-.5),vec2(.03,.16),.09,.7)*.24;float ph=pow(max(dot(reflect(vec3(0,0,-1),n),L),0.),70.)*.6;
 c+=vec3(1.,.985,.97)*(sp+ph)*K;
 c=min(c,1.);float al=cov*mix(.86,1.,smoothstep(C,.8,w));o=vec4(c*al,al)+S*(1.-al);}`;

class View {
  constructor(cv, goo) { this.cv = cv; this.goo = goo; const gl = this.gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl) throw new Error('nogl'); this.fl = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('EXT_float_blend'); gl.getExtension('OES_texture_half_float_linear'); this.tex = {}; this.init(); }
  prog(v, f) { const gl = this.gl, p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } ['q', 'p', 'h', 'd'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); const u = {}; for (const n of ['V', 'R', 'A', 'B', 'G', 'F', 'T', 's', 'sel', 'px', 'asp', 'avg']) u[n] = gl.getUniformLocation(p, n); return { p, u }; }
  init() { const gl = this.gl; this.P1 = this.prog(VS, FS); this.P2 = this.prog(VQ, FB); this.P4 = this.prog(VQ, FS2); this.P3 = this.prog(VQ, FC.replace('FRUIT', '(' + (1 / (2 * this.U || 2.16)).toFixed(4) + ')').replace('GS', '4.6')); this.q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); this.ib = gl.createBuffer(); this.dat = new Float32Array(this.goo.n * 8);
    this.va = gl.createVertexArray(); gl.bindVertexArray(this.va); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferData(gl.ARRAY_BUFFER, this.dat.byteLength, gl.DYNAMIC_DRAW); [[1, 2, 0], [2, 2, 8], [3, 4, 16]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 32, o); gl.vertexAttribDivisor(l, 1); });
    this.vq = gl.createVertexArray(); gl.bindVertexArray(this.vq); gl.bindBuffer(gl.ARRAY_BUFFER, this.q); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); }
  tx(w, h) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; }
  fb(ts) { const gl = this.gl, f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); ts.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(ts.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f; }
  size(w, h, dpr, S, cx, cy) { const gl = this.gl, W = Math.round(w * dpr), Hh = Math.round(h * dpr); this.cv.width = W; this.cv.height = Hh; this.w = w; this.h = h; for (const t of this.ts || []) gl.deleteTexture(t); for (const f of this.fs || []) gl.deleteFramebuffer(f);
    const a = this.aw = Math.round(w * 1.1), b = this.ah = Math.round(h * 1.1), c = this.bw = Math.round(w / 5), d = this.bh = Math.round(h / 5), A = this.tx(a, b), B = this.tx(a, b), G1 = this.tx(c, d), G2 = this.tx(c, d), A2 = this.tx(a, b); this.ts = [A, B, G1, G2, A2]; this.fs = [this.fb([A, B]), this.fb([G1]), this.fb([G2]), this.fb([A2]), this.fb([A])]; this.V = [2 * S / w, -2 * S / h, 2 * cx / w - 1, 1 - 2 * cy / h]; this.asp = [2 * S / w / 2, 2 * S / h / 2]; }
  image(name, im) { const gl = this.gl, t = this.tex[name] || (this.tex[name] = gl.createTexture()); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D); const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT); }
  bind(P, o) { const gl = this.gl; let i = 0; for (const [k, t] of Object.entries(o)) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(P.u[k], i++); } gl.activeTexture(gl.TEXTURE0); }
  draw(fruit) { const gl = this.gl, g = this.goo, D = this.dat; if (gl.isContextLost()) return; const { n, x, y, cx, cy, g2, pi, pj } = g; g.pairs(); for (let i = 0; i < n; i++) { cx[i] = x[i]; cy[i] = y[i]; g2[i] = 1; } for (let k = 0; k < g.np; k++) { const i = pi[k], j = pj[k], q = 1 - g.pq[k]; cx[i] += x[j] * q; cy[i] += y[j] * q; g2[i] += q; cx[j] += x[i] * q; cy[j] += y[i] * q; g2[j] += q; }
    for (let i = 0, k = 0; i < n; i++) { D[k++] = x[i] * .3 + cx[i] / g2[i] * .7; D[k++] = y[i] * .3 + cy[i] / g2[i] * .7; D[k++] = g.hx[i]; D[k++] = g.hy[i]; D[k++] = g.r[i]; D[k++] = g.m[i]; D[k++] = g.dent[i]; D[k++] = g.fr[i]; }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.ib); gl.bufferSubData(gl.ARRAY_BUFFER, 0, D); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs[0]); gl.viewport(0, 0, this.aw, this.ah); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(this.P1.p); gl.uniform4fv(this.P1.u.V, this.V); gl.uniform1f(this.P1.u.R, .165); gl.bindVertexArray(this.va); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, g.n); gl.disable(gl.BLEND);
    gl.bindVertexArray(this.vq); gl.useProgram(this.P4.p); for (const [f, t, a, b] of [[3, 0, 1.25 / this.aw, 0], [4, 4, 0, 1.25 / this.ah]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs[f]); this.bind(this.P4, { A: this.ts[t] }); gl.uniform2f(this.P4.u.s, a, b); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.useProgram(this.P2.p); gl.viewport(0, 0, this.bw, this.bh); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs[1]); this.bind(this.P2, { A: this.ts[0] }); gl.uniform2f(this.P2.u.s, 1.15 / this.bw, 0); gl.uniform1f(this.P2.u.sel, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fs[2]); this.bind(this.P2, { A: this.ts[2] }); gl.uniform2f(this.P2.u.s, 0, 1.15 / this.bh); gl.uniform1f(this.P2.u.sel, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.cv.width, this.cv.height); gl.useProgram(this.P3.p); this.bind(this.P3, { A: this.ts[0], B: this.ts[1], G: this.ts[3], F: this.tex[fruit.k], T: this.tex[fruit.k + '-goo'] }); gl.uniform2f(this.P3.u.px, 1 / this.aw, 1 / this.ah); gl.uniform2fv(this.P3.u.asp, this.asp); gl.uniform3fv(this.P3.u.avg, fruit.avg); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}
window.Goo = Goo; window.GooView = View;
})();
