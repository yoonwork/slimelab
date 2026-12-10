/* 종이 스퀴시 공방 — 공용 스퀴시 변형 엔진(WebGL)
   어떤 도안이든: 앞·뒷면 텍스처(오린 모양 밖 투명) + 충전재 느낌(feel) + 테이프 코팅 양만 주면
   부푼 모양(가장자리까지 거리로 높이), 누름·꾹 누르기·두 손가락 집기·여러 곳 누르기, 구김, 복원, 뒤집기를 해요. */
(function(){
'use strict';
const D = window.PaperDIY = window.PaperDIY || {};
const NX = 64, NY = 84;

const VS = `
attribute vec2 aUV; attribute vec3 aPos; attribute vec3 aN; attribute vec2 aK; attribute float aZB; attribute vec3 aNB;
uniform vec2 uC; uniform float uS; uniform vec2 uView; uniform float uRot; uniform float uTilt; uniform float uSide;
varying vec2 vUV; varying vec3 vN; varying vec2 vK; varying float vZ;
void main(){
  // 11/28 사용자 '돌려보기로 앞면·옆면 두께·뒷면': 앞 껍질은 +높이, 뒷 껍질은 -높이(가장자리에서 둘이 붙어 있어요)
  float z = uSide > 0.0 ? aPos.z : -aZB;
  vec3 n = uSide > 0.0 ? aN : aNB;
  float c = cos(uRot), s = sin(uRot), ct = cos(uTilt), st = sin(uTilt);
  float x1 = aPos.x * c + z * s, z1 = -aPos.x * s + z * c;
  float y2 = aPos.y * ct - z1 * st, z2 = aPos.y * st + z1 * ct;
  vec3 nr = vec3(n.x * c + n.z * s, n.y, -n.x * s + n.z * c); nr = vec3(nr.x, nr.y * ct - nr.z * st, nr.y * st + nr.z * ct);
  float persp = 1.0 / (1.0 - z2 * 0.0016);
  vec2 sc = uC + vec2(x1, y2) * uS * persp;
  gl_Position = vec4(sc.x / uView.x * 2.0 - 1.0, 1.0 - sc.y / uView.y * 2.0, 0.5 - z2 * 0.0012, 1.0);
  vUV = aUV; vN = nr; vK = aK; vZ = z;
}`;
const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D uF; uniform sampler2D uB; uniform sampler2D uF2; uniform sampler2D uB2; uniform float uMix; uniform float uSide; uniform float uTape; uniform float uSeed; uniform float uFacet; uniform float uFacetSoft;
varying vec2 vUV; varying vec3 vN; varying vec2 vK; varying float vZ;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
// 11/28 완성 사진처럼: 투명 테이프의 각진 잔주름(작은 평면 조각마다 다른 기울기)
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))) + uSeed) * 43758.5453); }
vec3 facets(vec2 p){ // 보로노이 조각: 가장 가까운 점의 무작위 기울기 + 조각 경계(능선)
  vec2 i = floor(p), f = fract(p); float d1 = 9.0, d2 = 9.0; vec2 best = vec2(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++){ vec2 g = vec2(float(x), float(y)), o = h2(i + g), r = g + o - f; float d = dot(r, r);
    if (d < d1){ d2 = d1; d1 = d; best = i + g; } else if (d < d2) d2 = d; }
  vec2 tilt = h2(best * 1.7 + 3.1) - 0.5; return vec3(tilt, sqrt(d2) - sqrt(d1)); }
float crease(vec2 p){ // 접힌 자국: 날카로운 능선
  float a = abs(vn(p*1.0) - .5) + abs(vn(p*2.1 + 7.3) - .5) * .6 + abs(vn(p*4.3 + 3.1) - .5) * .3;
  return 1.0 - a; }
void main(){
  bool back = uSide < 0.0;
  vec2 uv = back ? vec2(1.0 - vUV.x, vUV.y) : vUV;
  vec4 col = back ? mix(texture2D(uB, uv), texture2D(uB2, uv), uMix) : mix(texture2D(uF, uv), texture2D(uF2, uv), uMix);
  if (col.a < 0.5) discard;
  vec3 n = normalize(vN);
  if (uTape > 0.01){ // 테이프 잔주름: 조각마다 살짝 다른 방향 + 능선은 더 꺾임
    // 길쭉한 구김 조각(테이프 필름이 접힌 모양): 서로 다른 방향으로 늘인 두 겹
    vec2 ua = mat2(0.88, 0.47, -0.47, 0.88) * vUV, ub = mat2(0.62, -0.78, 0.78, 0.62) * vUV;
    vec3 fa = facets(ua * vec2(8.0, 18.0)); vec3 fb = facets(ub * vec2(20.0, 8.5) + 9.0);
    vec2 tl = (fa.xy * 0.75 + fb.xy * 0.38) * (0.12 + 0.88 * smoothstep(0.0, 14.0, abs(vZ))) * uFacet; float ridge = (1.0 - smoothstep(0.0, 0.06, fa.z)) * 0.35; // 납작할 땐 주름도 얌전히
    n = normalize(n + vec3(tl * (0.5 + ridge), 0.0) * uTape * (n.z > 0.0 ? 1.0 : -1.0));
  }
  // 구김(눌린 만큼 남는 주름)
  float k = vK.x;
  if (k > 0.01){
    vec2 q = vUV * vec2(9.0, 12.0); float e = .02;
    float c0 = crease(q), cx = crease(q + vec2(e, 0)), cy = crease(q + vec2(0, e));
    n = normalize(n + vec3(-(cx - c0) / e, -(cy - c0) / e, 0.0) * k * 0.09);
  }
  vec3 L = normalize(vec3(-0.45, -0.55, 1.0)), V = vec3(0, 0, 1);
  float pf = 1.0 - 0.6 * uFacetSoft; // 사진 지도를 쓰는 도안은 빛·반사를 얌전히(사진 속 종이 느낌)
  float dif = mix(0.6 + 0.4 * max(dot(n, L), 0.0), 0.8 + 0.24 * max(dot(n, L), 0.0), uFacetSoft);
  float ao = mix(0.93, 1.0, smoothstep(0.0, 8.0, abs(vZ) + 1.0));
  vec3 R = reflect(-L, n);
  vec3 L2 = normalize(vec3(0.5, -0.35, 1.0)); vec3 R2 = reflect(-L2, n);
  float plump = 0.3 + 0.7 * smoothstep(0.0, 14.0, abs(vZ)); // 납작한 종이일 땐 번쩍임도 얌전히
  float sp = pf * (plump * pow(max(dot(R, V), 0.0), 110.0) * (0.15 + 1.4 * uTape) + plump * pow(max(dot(R2, V), 0.0), 140.0) * 0.9 * uTape + pow(max(dot(R, V), 0.0), 10.0) * 0.08 * uTape);
  float grain = (h(floor(vUV * vec2(600.0, 800.0))) - .5) * 0.035;
  // 테이프: 살짝 반사되는 막
  float fres = pow(1.0 - abs(n.z), 3.0) * 0.07 * uTape; // 가장자리 반사는 아주 살짝(하얀 띠가 안 생기게)
  vec3 c = col.rgb * dif * ao + grain + vec3(sp + fres);
  // 앞뒤 종이를 테이프로 붙인 접합선(바깥 가장자리·구멍 둘레): 살짝 진하고, 테이프 가장자리가 반짝
  float seam = 1.0 - smoothstep(0.0, 2.2, abs(vZ));
  c = mix(c, c * 1.03 + vec3(0.035), seam * 0.8); // 접합선: 테이프가 겹쳐 살짝 밝게(검은 테두리처럼 보이지 않게)
  gl_FragColor = vec4(c, 1.0);
}`;

function sh(gl, t, src){ const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }

D.Squish = function(canvas, shadowCanvas, opts){
  const gl = canvas.getContext('webgl', {alpha:true, antialias:true, premultipliedAlpha:true, preserveDrawingBuffer:true});
  if (!gl) throw new Error('webgl');
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl, gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl, gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  const U = n => gl.getUniformLocation(pr, n), A = n => gl.getAttribLocation(pr, n);
  const self = {}; let W = opts.W, H = opts.H; let feel = opts.feel, tape = opts.tape || 0;
  const N = NX * NY;
  const uv = new Float32Array(N * 2), base = new Float32Array(N * 2), h0 = new Float32Array(N), inside = new Uint8Array(N);
  const pz = new Float32Array(N), vz = new Float32Array(N), lx = new Float32Array(N), ly = new Float32Array(N), vlx = new Float32Array(N), vly = new Float32Array(N), crk = new Float32Array(N);
  const tz = new Float32Array(N), tzB = new Float32Array(N), tlx = new Float32Array(N), tly = new Float32Array(N); // tzB: 뒷 껍질을 누른 깊이
  const pos = new Float32Array(N * 3), nrm = new Float32Array(N * 3), kk = new Float32Array(N * 2), zb = new Float32Array(N), nrmB = new Float32Array(N * 3), pzB = new Float32Array(N), vzB = new Float32Array(N);
  const BACK_K = .8; // 뒷면은 앞면보다 살짝 덜 부풀어요(바닥에 놓인 쪽)
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){ const k = j * NX + i; uv[k*2] = i / (NX - 1); uv[k*2+1] = j / (NY - 1); base[k*2] = (uv[k*2] - .5) * W; base[k*2+1] = (uv[k*2+1] - .5) * H; }
  // 삼각형
  const idx = []; for (let j = 0; j < NY - 1; j++) for (let i = 0; i < NX - 1; i++){ const a = j*NX+i; idx.push(a, a+1, a+NX, a+1, a+NX+1, a+NX); }
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  const mk = (arr, name, size, dyn) => { const b = gl.createBuffer(), l = A(name); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, dyn ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0); return b; };
  const uv0 = uv.slice(), bUV = mk(uv, 'aUV', 2, 1); const bP = mk(pos, 'aPos', 3, 1), bN = mk(nrm, 'aN', 3, 1), bK = mk(kk, 'aK', 2, 1), bZB = mk(zb, 'aZB', 1, 1), bNB = mk(nrmB, 'aNB', 3, 1);
  function tex(unit, img){ const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }
  let tF, tB, tF2, tB2, mixV = opts.front2 ? 0 : 1;

  // 부푼 높이: 오린 모양 안쪽으로 가장자리까지 거리
  function shape(front){
    const c = document.createElement('canvas'); c.width = NX; c.height = NY; const x = c.getContext('2d');
    x.drawImage(front, 0, 0, NX, NY); const a = x.getImageData(0, 0, NX, NY).data;
    const dist = new Float32Array(N), BIG = 1e9;
    for (let k = 0; k < N; k++){ inside[k] = a[k*4+3] > 100 ? 1 : 0; dist[k] = inside[k] ? BIG : 0; }
    const cw = W / (NX - 1), chh = H / (NY - 1), dg = Math.hypot(cw, chh);
    for (let pass = 0; pass < 2; pass++){
      for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){ const k = j*NX+i; if (!inside[k]) continue; let d = dist[k];
        if (i > 0) d = Math.min(d, dist[k-1] + cw); if (j > 0) d = Math.min(d, dist[k-NX] + chh);
        if (i > 0 && j > 0) d = Math.min(d, dist[k-NX-1] + dg); if (i < NX-1 && j > 0) d = Math.min(d, dist[k-NX+1] + dg); dist[k] = d; }
      for (let j = NY-1; j >= 0; j--) for (let i = NX-1; i >= 0; i--){ const k = j*NX+i; if (!inside[k]) continue; let d = dist[k];
        if (i < NX-1) d = Math.min(d, dist[k+1] + cw); if (j < NY-1) d = Math.min(d, dist[k+NX] + chh);
        if (i < NX-1 && j < NY-1) d = Math.min(d, dist[k+NX+1] + dg); if (i > 0 && j < NY-1) d = Math.min(d, dist[k+NX-1] + dg); dist[k] = d; }
    }
    let dMax = 1; for (let k = 0; k < N; k++) if (inside[k]) dMax = Math.max(dMax, dist[k]);
    self.dMax = dMax; self.dist = dist; makePleats(); puffUp(1); wrapUV();
  }
  /* 11/28 사용자 '울퉁불퉁한 가장자리·찌그러짐·주름은 솜을 넣어 부풀리는 과정에서 생긴 모습': 가장자리 가까운 점마다 주름 골(안쪽으로 당김)과 볼록을 미리 정해 두고, 부푼 만큼만 보여요 */
  const pdx = new Float32Array(N), pdy = new Float32Array(N), pv = new Float32Array(N);
  function makePleats(){
    const cw = W / (NX - 1), chh = H / (NY - 1), dist = self.dist, A = 4.2, BAND = 16;
    const hs = (k) => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){ const n = j*NX+i; pdx[n] = pdy[n] = pv[n] = 0; if (!inside[n]) continue; const d = dist[n]; if (d > BAND) continue;
      let gx = (i < NX-1 && inside[n+1] ? dist[n+1] : d) - (i > 0 && inside[n-1] ? dist[n-1] : d), gy = (j < NY-1 && inside[n+NX] ? dist[n+NX] : d) - (j > 0 && inside[n-NX] ? dist[n-NX] : d); const gl_ = Math.hypot(gx, gy) || 1; gx /= gl_; gy /= gl_;
      const x = base[n*2], y = base[n*2+1], r = Math.hypot(x, y), th = Math.atan2(y, x), lobes = r < Math.min(W, H) * .28 ? 8 : 11;
      // 주름 골: 고르지 않게(골마다 깊이·위치 조금씩 달라요)
      const seg = (th / (Math.PI * 2) + .5) * lobes, k = Math.floor(seg), f = seg - k, jit = hs(k + lobes * 7) * .35, depth = .55 + .9 * hs(k + 3.3 + lobes);
      const valley = Math.pow(Math.max(0, 1 - Math.abs(f - .5 - (jit - .17)) * 2.2), 3) * depth;
      const fall = Math.exp(-d / 7);
      pv[n] = valley * fall; pdx[n] = gx * A * valley * fall; pdy[n] = gy * A * valley * fall; }
  }
  /* 11/28 완성 사진처럼: 가장자리 바깥 띠(지운 테두리 자리 + 빵 띠)는 옆면 가장자리로 감겨 들어가요.
     가장자리 a 단위 안에서는 wrap 단위만큼의 그림을 압축해서 보이고, 그 안쪽은 천천히 원래대로 → 앞 그림이 옆면 두께의 절반쯤까지 보여요 */
  function wrapUV(){
    const wrap = opts.wrap || 0; uv.set(uv0); if (wrap <= 0){ gl.bindBuffer(gl.ARRAY_BUFFER, bUV); gl.bufferSubData(gl.ARRAY_BUFFER, 0, uv); return; }
    const a = 5, Tn = wrap * 2.5, dist = self.dist;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){ const n = j*NX+i; if (!inside[n]) continue; const d = dist[n];
      const sh = d < a ? wrap * d / a : wrap * Math.max(0, 1 - (d - a) / Tn); if (sh <= 0) continue;
      const gx = (i < NX-1 && inside[n+1] ? dist[n+1] : d) - (i > 0 && inside[n-1] ? dist[n-1] : d), gy = (j < NY-1 && inside[n+NX] ? dist[n+NX] : d) - (j > 0 && inside[n-NX] ? dist[n-NX] : d), gl_ = Math.hypot(gx, gy);
      if (gl_ < 1e-6) continue; uv[n*2] += gx / gl_ * sh / W; uv[n*2+1] += gy / gl_ * sh / H; }
    gl.bindBuffer(gl.ARRAY_BUFFER, bUV); gl.bufferSubData(gl.ARRAY_BUFFER, 0, uv);
  }
  let puffK = 1;
  function puffUp(k){
    puffK = k;
    const amt = Math.min(1.25, feel.amount / 100), Hh = (16 + 68 * amt) * feel.vol * k /* 11/28 완성 사진처럼 두께 = 지름의 1/3쯤 */, Dd = Math.min(self.dMax, 85);
    const e0 = Math.hypot(W / (NX - 1), H / (NY - 1)) * .9; // 맨 가장자리 줄은 높이 0 — 앞뒤 껍질이 붙은 접합선
    /* 11/28 완성 사진처럼: 테이프로 붙인 가장자리 띠(flange)는 납작하게 남고(앞에서 보면 얇은 테두리, 옆에서 보면 가운데 얇은 선), 그 안쪽만 베개처럼 부풀어요 */
    const F = Math.max(e0, opts.flange || 0), D2 = Math.max(10, Math.min(self.dMax - F, 85)), PL = (opts.pleat == null ? .5 : opts.pleat) * Math.min(1, k);
    for (let n = 0; n < N; n++){ if (!inside[n]){ h0[n] = 0; continue; } const d = self.dist[n];
      if (d < F){ const t = Math.max(0, (d - e0 * 1.6) / Math.max(1, F - e0 * 1.6)); h0[n] = Hh * .22 * k * t * t; continue; } // 맨 바깥 두 줄은 높이 0: 옆에서 봐도 앞뒤 사이 틈이 없어요
      const u = Math.min(1, (d - F) / D2), q = 1 - (1 - u) * (1 - u); h0[n] = Hh * (.22 * k + (1 - .22 * k) * (Math.sqrt(q) * .75 + q * .25)) * (1 - .35 * PL * Math.min(1, pv[n] * 1.6)); } // 11/28 가장자리 띠가 옆면을 덜 차지하게(사진: 옆에서 보면 앞 그림이 두께의 절반)
  }
  self.setFeel = (f, t) => { feel = f; if (t != null) tape = t; puffUp(puffK); };
  /* 11/28 솜 넣기 단계: 0 = 납작한 종이, 1 = 다 부푼 모양 */
  self.setPuff = k => puffUp(Math.max(0, k));
  self.getPuff = () => puffK;
  self.setTape = t => { tape = t; };
  self.setTextures = (front, back, front2, back2) => { tF = tex(0, front); tB = tex(1, back); tF2 = front2 ? tex(2, front2) : tF; tB2 = back2 ? tex(3, back2) : tB; shape(front); };
  self.setMix = v => { mixV = Math.max(0, Math.min(1, v)); };
  self.setTextures(opts.front, opts.back, opts.front2, opts.back2);

  // 화면 배치
  let view = {w:1, h:1, s:1, cx:0, cy:0}, flip = 0, flipTo = 0, seed = Math.random() * 100; // flip = Y축 돌린 각도
  self.layout = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = r.width * dpr; canvas.height = r.height * dpr;
    view = {w:canvas.width, h:canvas.height, dpr, s:Math.min(r.width * .78 / W, r.height * .8 / H) * dpr, cx:canvas.width / 2, cy:canvas.height / 2};
    gl.viewport(0, 0, canvas.width, canvas.height); drawShadow();
  };
  function drawShadow(){ // 바닥에 둥근 그림자(돌려도 자연스럽게)
    if (!shadowCanvas) return; const r = shadowCanvas.getBoundingClientRect(), d = view.dpr || 1;
    shadowCanvas.width = r.width * d; shadowCanvas.height = r.height * d; const x = shadowCanvas.getContext('2d');
    const w = (Math.abs(Math.cos(flip)) * W + Math.abs(Math.sin(flip)) * 70) * view.s / d * d * .5, cy = shadowCanvas.height / 2 + H * view.s * .5 + 6 * d;
    const g = x.createRadialGradient(0, 0, 1, 0, 0, 1); g.addColorStop(0, 'rgba(150,70,110,.28)'); g.addColorStop(1, 'rgba(150,70,110,0)');
    x.clearRect(0, 0, shadowCanvas.width, shadowCanvas.height); x.save(); x.translate(shadowCanvas.width / 2, cy); x.scale(Math.max(20, w), 22 * d); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore();
  }


  // 손가락
  const ptr = new Map();
  /* 11/28: 옆·뒤로 돌린 채 눌러도 손가락 밑 그 자리가 눌리게 — 지금 돌린 모양(앞·뒤 껍질 높이 포함)을 화면에 비춰 보고
     손가락에 가장 가까우면서 제일 앞에 보이는 점을 골라요. 없으면 null(빈 곳·구멍) */
  const pick = e => { const r = canvas.getBoundingClientRect(), d = view.dpr || 1, sx = (e.clientX - r.left) * d, sy = (e.clientY - r.top) * d;
    const c = Math.cos(flip), s = Math.sin(flip), tl = .05 + .25 * Math.abs(s), ct = Math.cos(tl), st = Math.sin(tl);
    const rad = Math.max(W / (NX - 1), H / (NY - 1)) * view.s * 1.25, r2 = rad * rad; let best = null, bz = -1e9, bd = 1e9;
    for (let n = 0; n < N; n++){ if (!inside[n]) continue; const x = pos[n*3], y = pos[n*3+1];
      for (const sd of (c >= 0 ? [1, -1] : [-1, 1])){ const z = sd > 0 ? pos[n*3+2] : -zb[n], x1 = x * c + z * s, z1 = -x * s + z * c, y2 = y * ct - z1 * st, z2 = y * st + z1 * ct, pr = 1 / (1 - z2 * .0016);
        const X = view.cx + x1 * view.s * pr, Y = view.cy + y2 * view.s * pr, dd = (X - sx) * (X - sx) + (Y - sy) * (Y - sy); if (dd > r2) continue;
        if (z2 > bz + 2 || (Math.abs(z2 - bz) <= 2 && dd < bd)){ bz = z2; bd = dd; best = {x:base[n*2], y:base[n*2+1], side:sd}; } } }
    return best; };
  self.pick = pick;
  self.onPress = null; self.onMove = null; self.onRelease = null;
  /* 11/28 사용자 '360도 다 돌아가면서 만져보게': 손가락으로 옆으로 휙 밀면(또는 바깥·구멍에서 끌면) 빙글 돌고, 떼면 조금 더 돌다 멈춰요.
     꾹 누르고 있으면 그 자리가 눌리고(앞·옆·뒤 어디서든), 누른 채 문지르면 지금처럼 문질러져요 */
  const gest = new Map(), SPIN_PX = 12, SPIN_PX_ON = 20, SPIN_MS = 320, REPICK_PX = 4; let spinV = 0;
  const angPerPx = () => Math.PI / Math.max(120, canvas.getBoundingClientRect().width * .55);
  const spinning = () => { for (const g of gest.values()) if (g.spin) return true; return false; };
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch (_) {} spinV = 0; const t = performance.now(), on = pick(e); /* 11/28 검토: 도넛 구멍·바깥을 누르면 안 눌려요(대신 돌려요) */
    for (const g of gest.values()) g.multi = true; /* 두 번째 손가락이 닿으면 먼저 닿은 손가락은 이제 돌리기로 바뀌지 않아요(검토: 한꺼번에 휙 도는 것) */
    gest.set(e.pointerId, {sx:e.clientX, sy:e.clientY, lx:e.clientX, lt:t, t0:t, spin:false, press:!!on, multi:gest.size > 0, px:0});
    if (on){ ptr.set(e.pointerId, {x:on.x, y:on.y, side:on.side, cx:e.clientX, cy:e.clientY, t0:t, s:0, travel:0}); self.onPress && self.onPress(ptr.size, on); } });
  canvas.addEventListener('pointermove', e => { const g = gest.get(e.pointerId); if (!g) return; const t = performance.now();
    if (!g.spin && !g.multi && gest.size === 1){ const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
      if (Math.abs(dx) > (g.press ? SPIN_PX_ON : SPIN_PX) && Math.abs(dx) > Math.abs(dy) * .8 && (!g.press || t - g.t0 < SPIN_MS)){ g.spin = true; g.lx = g.sx; g.lt = g.t0; if (g.press){ g.press = false; ptr.delete(e.pointerId); } } }
    if (g.spin){ const px = e.clientX - g.lx, da = px * angPerPx(), ms = Math.max(8, t - g.lt); g.px += Math.abs(px); flip += da; flipTo = flip; spinV = Math.max(-14, Math.min(14, spinV * .4 + da / ms * 1000 * .6)); g.lx = e.clientX; g.lt = t; drawShadow(); self.onSpin && self.onSpin(flip, da); return; }
    const p = ptr.get(e.pointerId); if (!p) return;
    if (Math.hypot(e.clientX - p.cx, e.clientY - p.cy) < REPICK_PX) return; /* 검토: 가만히 누른 손가락의 작은 떨림엔 눌린 자리를 다시 고르지 않아요(자리 떨림·바스락 소리) */
    const m = pick(e); if (!m) return; /* 문지르다 빈 곳으로 나가면 마지막 자리 그대로 */ p.cx = e.clientX; p.cy = e.clientY; const d = Math.hypot(m.x - p.x, m.y - p.y); p.travel += d; p.x = m.x; p.y = m.y; p.side = m.side; self.onMove && self.onMove(d, p); });
  const up = e => { const g = gest.get(e.pointerId); gest.delete(e.pointerId); if (g && g.spin && (performance.now() - g.lt > 90 || g.px < 30)) spinV = 0; /* 멈췄다 떼거나 아주 조금 밀었으면 그 자리에 */
    const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId); self.onRelease && self.onRelease(p, ptr.size); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  self.pointers = ptr;
  /* 돌린 각도는 끝없이 쌓여요(360도 넘게 돌아도 돼요). 뒤집기·막대는 지금 각도에서 가까운 쪽으로 가요 */
  self.flip = () => { spinV = 0; const k = Math.round(flipTo / Math.PI); flipTo = (flipTo >= k * Math.PI ? k + 1 : k - 1) * Math.PI; };
  self.setRot = a => { spinV = 0; flipTo = a + Math.PI * 2 * Math.round((flipTo - a) / (Math.PI * 2)); };
  self.snapRot = a => { spinV = 0; flip = flipTo = a; drawShadow(); };
  /* 도안 좌표(가장자리 높이 0) → 캔버스 안 화면 좌표(CSS px): 입구 표시·솜 날리기용 */
  self.project = (px, py) => { const c = Math.cos(flip), s = Math.sin(flip), tl = .05 + .25 * Math.abs(s), ct = Math.cos(tl), st = Math.sin(tl);
    const x = px - W / 2, y = py - H / 2, x1 = x * c, z1 = -x * s, y2 = y * ct - z1 * st, z2 = y * st + z1 * ct, pr = 1 / (1 - z2 * .0016), d = view.dpr || 1;
    return {x:(view.cx + x1 * view.s * pr) / d, y:(view.cy + y2 * view.s * pr) / d}; };
  self.interactive = on => { canvas.style.pointerEvents = on ? '' : 'none'; };
  self.getRot = () => flip;
  self.isBack = () => Math.cos(flipTo) < 0;
  // 시험용: 가상 손가락
  self.fake = (id, x, y, on) => { if (on) ptr.set(id, {x, y, t0:performance.now(), s:0, travel:0}); else ptr.delete(id); };

  let last = performance.now(), raf = 0, alive = true;
  function step(dt){
    const now = performance.now();
    tz.fill(0); tzB.fill(0); tlx.fill(0); tly.fill(0); const facingB0 = Math.cos(flip) < 0;
    const soft = feel.soft, R = 46 + 22 * soft, R2 = R * R;
    const list = [...ptr.values()];
    for (const p of list){
      const held = (now - p.t0) / 1000;
      p.s = Math.min(1, held / .18) * (.72 + .28 * Math.min(1, Math.max(0, held - .25) / .9)); // 꾹 누르면 더 깊이
      for (let n = 0; n < N; n++){ if (!inside[n]) continue;
        const dx = base[n*2] - p.x, dy = base[n*2+1] - p.y, d2 = dx*dx + dy*dy; if (d2 > R2 * 4) continue;
        const d = Math.sqrt(d2), w = Math.exp(-d2 / (2 * (R * .5) * (R * .5)));
        const T = (p.side == null ? !facingB0 : p.side > 0) ? tz : tzB, hh = T === tz ? h0[n] : h0[n] * BACK_K; // 손가락이 닿은 껍질(앞·뒤)
        const depth = p.s * w * (hh * .95 + 4);
        if (depth > T[n]) T[n] = depth;
        const ring = Math.exp(-Math.pow((d - R * .95) / (R * .35), 2)) * p.s * soft;
        T[n] -= ring * hh * .14; // 주변이 살짝 볼록
        const push = p.s * w * 5 * soft; if (d > .1){ tlx[n] += dx / d * push * (d / R); tly[n] += dy / d * push * (d / R); }
      }
    }
    // 두 손가락 집기: 사이를 가운데로 모아요
    if (list.length >= 2){
      for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++){
        const A_ = list[a], B_ = list[b], mx = (A_.x + B_.x) / 2, my = (A_.y + B_.y) / 2, ax = B_.x - A_.x, ay = B_.y - A_.y, L = Math.hypot(ax, ay); if (L < 20 || L > 360) continue;
        const ux = ax / L, uy = ay / L, s = Math.min(A_.s, B_.s);
        for (let n = 0; n < N; n++){ if (!inside[n]) continue; const rx = base[n*2] - mx, ry = base[n*2+1] - my, along = rx * ux + ry * uy, perp = Math.abs(-rx * uy + ry * ux);
          if (Math.abs(along) > L / 2 + 30 || perp > 90) continue;
          const f = s * (1 - perp / 90) * Math.max(0, 1 - Math.abs(along) / (L / 2 + 30));
          tlx[n] -= ux * along * .32 * f; tly[n] -= uy * along * .32 * f;
          { const bk = (A_.side == null ? facingB0 : A_.side < 0) && (B_.side == null ? facingB0 : B_.side < 0); (bk ? tzB : tz)[n] -= (bk ? h0[n] * BACK_K : h0[n]) * .35 * f * (1 - Math.abs(along) / (L / 2 + 30)); } // 가운데가 위로 불룩(집은 껍질 쪽)
          crk[n] = Math.min(1, crk[n] + dt * feel.crk * 1.6 * f);
        } }
    }
    // 스프링(누를 땐 빨리, 놓으면 충전재대로)
    const kRel = feel.rec * 9, dRel = 2 * Math.sqrt(kRel) * feel.damp * .9;
    for (let n = 0; n < N; n++){ if (!inside[n]) continue;
      { const t = tzB[n], presB = t > pzB[n] + .1, kb = presB ? 900 : kRel, cb = presB ? 60 : dRel; vzB[n] += (kb * (t - pzB[n]) - cb * vzB[n]) * dt; pzB[n] += vzB[n] * dt; }
      const pressing = tz[n] > pz[n] + .1;
      const k = pressing ? 900 : kRel, c = pressing ? 2 * Math.sqrt(900) : dRel;
      vz[n] += (k * (tz[n] - pz[n]) - c * vz[n]) * dt; pz[n] += vz[n] * dt;
      vlx[n] += (k * .8 * (tlx[n] - lx[n]) - c * vlx[n]) * dt; lx[n] += vlx[n] * dt;
      vly[n] += (k * .8 * (tly[n] - ly[n]) - c * vly[n]) * dt; ly[n] += vly[n] * dt;
      if (h0[n] > 0 && pz[n] > h0[n] * .45) crk[n] = Math.min(1, crk[n] + dt * feel.crk * 2.2 * (pz[n] / (h0[n] + 1)));
      else crk[n] = Math.max(0, crk[n] - dt * feel.crkDecay * (1 - crk[n] * .5));
    }
  }
  function upload(){
    const cw = W / (NX - 1), chh = H / (NY - 1);
    const PL = (opts.pleat == null ? .5 : opts.pleat) * Math.min(1, Math.pow(Math.max(0, puffK), 1.3));
    for (let n = 0; n < N; n++){ let z = inside[n] ? Math.max(-2, h0[n] - pz[n]) : 0, b = inside[n] ? Math.max(-2, h0[n] * BACK_K - pzB[n]) : 0;
      // 11/28: 두 장이 서로 뚫고 지나가지 않게(누르면 구멍 둘레·가장자리에 뒷장 빵색이 톱니처럼 비쳤어요). 눌린 쪽이 다른 장 위에 얹혀요
      if (z < -b){ if (pz[n] >= pzB[n]) z = -b; else b = -z; }
      pos[n*3] = base[n*2] + lx[n] + pdx[n] * PL; pos[n*3+1] = base[n*2+1] + ly[n] + pdy[n] * PL; pos[n*3+2] = z; kk[n*2] = crk[n]; zb[n] = b; }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++){ const n = j*NX+i;
      const zl = pos[(i > 0 ? n-1 : n)*3+2], zr = pos[(i < NX-1 ? n+1 : n)*3+2], zu = pos[(j > 0 ? n-NX : n)*3+2], zd = pos[(j < NY-1 ? n+NX : n)*3+2];
      let nx = -(zr - zl) / (2 * cw), ny = -(zd - zu) / (2 * chh), nz = 1; const l = Math.hypot(nx, ny, nz); nrm[n*3] = nx / l; nrm[n*3+1] = ny / l; nrm[n*3+2] = nz / l;
      const bl = zb[i > 0 ? n-1 : n], br = zb[i < NX-1 ? n+1 : n], bu = zb[j > 0 ? n-NX : n], bd = zb[j < NY-1 ? n+NX : n]; let mx = -(br - bl) / (2 * cw), my = -(bd - bu) / (2 * chh); const lb = Math.hypot(mx, my, 1); nrmB[n*3] = mx / lb; nrmB[n*3+1] = my / lb; nrmB[n*3+2] = -1 / lb; }
    gl.bindBuffer(gl.ARRAY_BUFFER, bP); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pos);
    gl.bindBuffer(gl.ARRAY_BUFFER, bN); gl.bufferSubData(gl.ARRAY_BUFFER, 0, nrm);
    gl.bindBuffer(gl.ARRAY_BUFFER, bK); gl.bufferSubData(gl.ARRAY_BUFFER, 0, kk);
    gl.bindBuffer(gl.ARRAY_BUFFER, bZB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, zb); gl.bindBuffer(gl.ARRAY_BUFFER, bNB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, nrmB);
  }
  function draw(){
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.uniform2f(U('uC'), view.cx, view.cy); gl.uniform1f(U('uS'), view.s); gl.uniform2f(U('uView'), view.w, view.h);
    gl.uniform1f(U('uRot'), flip); gl.uniform1f(U('uTilt'), .05 + .25 * Math.abs(Math.sin(flip))); gl.uniform1f(U('uTape'), tape); gl.uniform1f(U('uSeed'), seed); gl.uniform1f(U('uFacet'), opts.facet == null ? 1 : opts.facet); gl.uniform1f(U('uFacetSoft'), opts.facet == null ? 0 : 1);
    gl.uniform1i(U('uF'), 0); gl.uniform1i(U('uB'), 1); gl.uniform1i(U('uF2'), 2); gl.uniform1i(U('uB2'), 3); gl.uniform1f(U('uMix'), mixV);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tF); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tB); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, tF2); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tB2);
    for (const sd of (Math.cos(flip) >= 0 ? [-1, 1] : [1, -1])){ gl.uniform1f(U('uSide'), sd); gl.drawElements(gl.TRIANGLES, (NX - 1) * (NY - 1) * 6, gl.UNSIGNED_SHORT, 0); }
  }
  self.tick = (dt) => {
    dt = Math.min(dt, 1 / 30); const sub = 3; for (let i = 0; i < sub; i++) step(dt / sub);
    if (spinV && ptr.size) spinV = 0; // 검토: 다른 손가락으로 누르고 있으면 돌던 게 멈춰요(눌린 자리가 손가락 밑에서 미끄러지지 않게)
    if (spinV && !spinning()){ const da = spinV * dt; flip += da; flipTo = flip; spinV *= Math.exp(-dt * 2.4); if (Math.abs(spinV) < .1) spinV = 0; drawShadow(); self.onSpin && self.onSpin(flip, da); }
    else if (flip !== flipTo){ const d = flipTo - flip; flip += Math.sign(d) * Math.min(Math.abs(d), dt * 5); drawShadow(); }
    if (Math.abs(flip) > 60 * Math.PI && !spinning()){ const k = Math.PI * 2 * Math.round(flip / (Math.PI * 2)); flip -= k; flipTo -= k; }
    upload(); draw();
  };
  self.puff = (from) => { let t = 0; const go = () => { t += .016; puffUp(Math.min(1, from + (1 - from) * (1 - Math.pow(1 - Math.min(1, t / .7), 3)) + Math.sin(Math.min(1, t / .7) * Math.PI) * .08)); if (t < .7) requestAnimationFrame(go); else puffUp(1); }; go(); };
  self.crumpleTotal = () => { let s = 0, c = 0; for (let n = 0; n < N; n++) if (inside[n]){ s += crk[n]; c++; } return s / c; };
  self.depthMax = () => { let m = 0; for (let n = 0; n < N; n++) m = Math.max(m, pz[n], pzB[n]); return m; }; // 앞·뒤 껍질 중 더 깊이 눌린 곳
  function loop(){ if (!alive) return; const now = performance.now(); self.tick((now - last) / 1000); last = now; raf = requestAnimationFrame(loop); }
  self.layout(); last = performance.now(); loop();
  self.destroy = () => { alive = false; cancelAnimationFrame(raf); const ext = gl.getExtension('WEBGL_lose_context'); ext && ext.loseContext(); };
  return self;
};
})();
