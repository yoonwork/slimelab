/* 합치기 게임(젤리·붕어빵·슬라임)의 말랑한 그림 층. 물리·점수는 하나도 모르고, 받은 자리에 눌린 모양으로 그리기만 해요.
   그림 한 장을 11x11 그물로 나눠서 바닥·벽·옆 친구에 닿은 쪽은 납작하게, 부딪히면 눌렸다 튀어나오게, 합쳐질 때는 두 덩어리가 끈적하게 이어지게 그려요.
   WebGL 을 못 쓰는 폰에서는 create 가 null 을 돌려주고, 게임은 예전 평면 그림으로 돌아가요. */
(function () {
  const G = 11, NV = G * G, MAX = 160, FL = 9, DN = 32, PI2 = Math.PI * 2;
  const DX = new Float32Array(DN), DY = new Float32Array(DN), C2 = new Float32Array(DN), S2 = new Float32Array(DN), SHD = new Float32Array(DN);
  for (let k = 0; k < DN; k++) { const a = k / DN * PI2; DX[k] = Math.cos(a); DY[k] = Math.sin(a); C2[k] = Math.cos(2 * a); S2[k] = Math.sin(2 * a); }
  const PX = new Float32Array(NV), PY = new Float32Array(NV), RHO = new Float32Array(NV), TH = new Float32Array(NV);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const n = j * G + i, x = i / (G - 1) * 2 - 1, y = j / (G - 1) * 2 - 1; PX[n] = x; PY[n] = y; RHO[n] = Math.hypot(x, y); TH[n] = ((Math.atan2(y, x) / PI2 + 1) % 1) * DN; }
  const VS = 'attribute vec2 p,uv;attribute vec4 c;attribute float gl;uniform vec4 v;varying vec2 u;varying vec4 k;varying float w;void main(){u=uv;k=c;w=gl;gl_Position=vec4(p.x*v.x-1.+v.z,1.-p.y*v.y-v.w,0.,1.);}';
  const FS = 'precision mediump float;uniform sampler2D t;varying vec2 u;varying vec4 k;varying float w;void main(){vec4 c=texture2D(t,u);c.rgb=mix(c.rgb*k.rgb,vec3(c.a),w);gl_FragColor=c*k.a;}';
  const VG = 'attribute vec2 p;uniform vec4 v;varying vec2 q;void main(){q=p;gl_Position=vec4(p.x*v.x-1.+v.z,1.-p.y*v.y-v.w,0.,1.);}';
  const FG = ['precision highp float;uniform sampler2D t;uniform vec3 A,B,body,lite,nw;uniform vec4 box;uniform float K,al,px,mx;varying vec2 q;',
    'vec3 skin(vec3 o){vec2 d=(q-o.xy)/o.z;float l=length(d);if(l>.9)d*=.9/l;vec4 c=texture2D(t,d*.5+.5);return c.rgb+body*(1.-c.a);}',
    'void main(){float a=length(q-A.xy)-A.z,b=length(q-B.xy)-B.z,h=clamp(.5+.5*(b-a)/K,0.,1.),d=mix(b,a,h)-K*h*(1.-h);',
    'd=max(d,max(max(box.x-q.x,q.x-box.y),q.y-box.z));float neck=1.-abs(h*2.-1.);vec3 c=mix(skin(B),skin(A),smoothstep(.35,.65,h));',
    'c=mix(c,body,neck*.75);float e=smoothstep(-A.z*.3,0.,d);c=mix(c,body*.62,e*.35);c=mix(c,nw*(1.-e*.25),mx);',
    'c+=lite*neck*.28*smoothstep(-A.z*.1,-A.z*.42,d);float o=smoothstep(.8,-.8,d*px)*al;gl_FragColor=vec4(c*o,o);}'].join('\n');
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  function create(cv) {
    let g; try { g = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); } catch (e) {} if (!g) return null;
    const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(o) || 'shader'); return o; };
    const prog = (v, f, at, un) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, v)); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); at.forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error('link'); const o = { p }; un.forEach(n => { o[n] = g.getUniformLocation(p, n); }); return o; };
    let P, Q; try { P = prog(VS, FS, ['p', 'uv', 'c', 'gl'], ['v', 't']); Q = prog(VG, FG, ['p'], ['v', 't', 'A', 'B', 'body', 'lite', 'box', 'K', 'al', 'px', 'nw', 'mx']); } catch (e) { console.warn('jellymerge-soft', e); return null; }
    const vb = g.createBuffer(), ib = g.createBuffer(), qb = g.createBuffer(), V = new Float32Array(MAX * NV * FL), I = new Uint16Array(MAX * (G - 1) * (G - 1) * 6), TRI = (G - 1) * (G - 1) * 6; let n = 0;
    for (let b = 0; b < MAX; b++) for (let j = 0; j < G - 1; j++) for (let i = 0; i < G - 1; i++) { const a = b * NV + j * G + i; I[n++] = a; I[n++] = a + 1; I[n++] = a + G; I[n++] = a + 1; I[n++] = a + G + 1; I[n++] = a + G; }
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); g.bufferData(g.ELEMENT_ARRAY_BUFFER, I, g.STATIC_DRAW); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bufferData(g.ARRAY_BUFFER, V.byteLength, g.DYNAMIC_DRAW);
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.disable(g.DEPTH_TEST);
    const T = [], tex = (src, size) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; src(x, size); const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); c.width = c.height = 1; return t; };
    const DOT = tex((x, s) => { const r = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.5, 'rgba(255,255,255,.4)'); r.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = r; x.fillRect(0, 0, s, s); }, 64);
    let W = 1, H = 1, dpr = 1, nb = 0, cmds = [], view = [0, 0, 0, 0], lost = false; const R = new Float32Array(DN), F = new Float32Array(DN);
    const cmd = t => { const l = cmds[cmds.length - 1]; if (l && l.t === t) l.n++; else cmds.push({ t, at: nb, n: 1 }); nb++; };
    const self = {
      resize(w, h, d) { W = w; H = h; dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d); },
      image(i, im, big) { T[i] = tex((x, s) => x.drawImage(im, 1, 1, s - 2, s - 2), big ? 512 : 256); }, has: i => !!T[i],
      begin(dx, dy) { nb = 0; cmds = []; view = [2 / W, 2 / H, dx * 2 / W, dy * 2 / H]; },
      /* 바닥에 비친 색 그림자 */
      glow(x, y, rx, ry, col, a) { if (nb >= MAX) return; const c = rgb(col); let o = nb * NV * FL; for (let v = 0; v < NV; v++, o += FL) { V[o] = x + PX[v] * rx; V[o + 1] = y + PY[v] * ry; V[o + 2] = PX[v] * .5 + .5; V[o + 3] = PY[v] * .5 + .5; V[o + 4] = c[0]; V[o + 5] = c[1]; V[o + 6] = c[2]; V[o + 7] = a; V[o + 8] = 0; } cmd(DOT); },
      /* i 그림, r 그림 반지름, a·b 눌림(가로세로·대각선), lx·ly 속이 늦게 따라오는 만큼, pl 닿은 면 [nx,ny,거리]..., np 면 숫자의 개수, hard 눌리는 정도 0~1, ao 닿은 면이 어두워지는 정도 */
      ball(i, x, y, r, o) { const t = T[i]; if (!t || nb >= MAX) return; const { a = 0, b = 0, rot = 0, lx = 0, ly = 0, pl = null, np = 0, hard = 0, al = 1, gl = 0, sh = 1, ao = 0 } = o;
        const m0 = .1 * Math.hypot(a, b); /* 높이가 너비보다 조금 더 눌려요 */ for (let k = 0; k < DN; k++) { const f = 1 + a * C2[k] + b * S2[k] - m0; F[k] = f; SHD[k] = 0; let q = r * f; if (hard > 0) { const q0 = q; for (let j = 0; j < np; j += 3) { const c = DX[k] * pl[j] + DY[k] * pl[j + 1]; if (c < .2) continue; const lim = pl[j + 2] / c, sk = r * .09, h = Math.max(0, sk - Math.abs(q - lim)) / sk; const q1 = q; q = Math.min(q, lim) - h * h * sk * .25; SHD[k] = Math.max(SHD[k], Math.min(1, (q1 - lim) / (r * .07))); } if (q < r * .5) q = r * .5; q = q0 + (q - q0) * hard; } R[k] = q / (r * f); }
        const cr = Math.cos(rot), sr = Math.sin(rot), rk = rot / PI2 * DN; let O = nb * NV * FL;
        for (let v = 0; v < NV; v++, O += FL) { const rho = RHO[v], q = ((TH[v] + rk) % DN + DN) % DN, k0 = q | 0, k1 = (k0 + 1) % DN, m = q - k0, w = rho < 1 ? rho * rho : 1, s = r * (F[k0] + (F[k1] - F[k0]) * m) * (1 + (R[k0] + (R[k1] - R[k0]) * m - 1) * w), iw = rho < 1 ? 1 - rho * rho : 0;
          V[O] = x + (PX[v] * cr - PY[v] * sr) * s + lx * iw; V[O + 1] = y + (PX[v] * sr + PY[v] * cr) * s + ly * iw; V[O + 2] = PX[v] * .5 + .5; V[O + 3] = PY[v] * .5 + .5; V[O + 4] = V[O + 5] = V[O + 6] = sh * (1 - (SHD[k0] + (SHD[k1] - SHD[k0]) * m) * ao * w * w); V[O + 7] = al; V[O + 8] = gl; }
        cmd(t); },
      /* 합쳐지는 두 덩어리: 가운데 목이 끈적하게 이어져요 */
      goo(i, A, B, K, body, lite, box, al, nw, mx) { if (!T[i]) return; cmds.push({ goo: 1, t: T[i], A, B, K, body: rgb(body), lite: rgb(lite), box, al, nw: rgb(nw), mx }); },
      end() { if (lost || g.isContextLost()) return false; g.viewport(0, 0, cv.width, cv.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT);
        g.bindBuffer(g.ARRAY_BUFFER, vb); if (nb) g.bufferSubData(g.ARRAY_BUFFER, 0, V.subarray(0, nb * NV * FL)); let mode = 0;
        for (const c of cmds) { if (c.goo) { if (mode !== 2) { mode = 2; g.useProgram(Q.p); g.bindBuffer(g.ARRAY_BUFFER, qb); g.enableVertexAttribArray(0); g.disableVertexAttribArray(1); g.disableVertexAttribArray(2); g.disableVertexAttribArray(3); g.uniform4fv(Q.v, view); g.uniform1i(Q.t, 0); g.uniform1f(Q.px, dpr); }
            const m = c.K * .3 + 2, x0 = Math.min(c.A[0] - c.A[2], c.B[0] - c.B[2]) - m, x1 = Math.max(c.A[0] + c.A[2], c.B[0] + c.B[2]) + m, y0 = Math.min(c.A[1] - c.A[2], c.B[1] - c.B[2]) - m, y1 = Math.max(c.A[1] + c.A[2], c.B[1] + c.B[2]) + m;
            g.bufferData(g.ARRAY_BUFFER, new Float32Array([x0, y0, x1, y0, x0, y1, x1, y1]), g.STREAM_DRAW); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); g.bindTexture(g.TEXTURE_2D, c.t); g.uniform3fv(Q.A, c.A); g.uniform3fv(Q.B, c.B); g.uniform3fv(Q.body, c.body); g.uniform3fv(Q.lite, c.lite); g.uniform4fv(Q.box, c.box); g.uniform3fv(Q.nw, c.nw); g.uniform1f(Q.mx, c.mx); g.uniform1f(Q.K, c.K); g.uniform1f(Q.al, c.al); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); continue; }
          if (mode !== 1) { mode = 1; g.useProgram(P.p); g.bindBuffer(g.ARRAY_BUFFER, vb); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ib); [[0, 2, 0], [1, 2, 8], [2, 4, 16], [3, 1, 32]].forEach(([l, s, o]) => { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, s, g.FLOAT, false, FL * 4, o); }); g.uniform4fv(P.v, view); g.uniform1i(P.t, 0); }
          g.bindTexture(g.TEXTURE_2D, c.t); g.drawElements(g.TRIANGLES, c.n * TRI, g.UNSIGNED_SHORT, c.at * TRI * 2); }
        return true; },
      dispose() { lost = true; try { g.getExtension('WEBGL_lose_context').loseContext(); } catch (e) {} } };
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; self.onlost && self.onlost(); });
    return self; }
  window.JellySoft = { create };
})();
