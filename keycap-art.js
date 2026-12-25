// 키캡 5종의 3D 모델: 사진 없이 점과 재질만으로 만들어요. 과일·꽃·발바닥이 진짜 입체라 어느 각도에서든 빛이 맞게 맺혀요.
import * as THREE from './three.module.min.js';
import { BOARDS } from './keycap-boards.js';

const V3 = THREE.Vector3, TAU = Math.PI * 2;
const C = h => new THREE.Color(h);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const gauss = (d, s) => Math.exp(-(d * d) / (s * s));
const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const hash2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
function vnoise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return (hash2(i, j) * (1 - u) + hash2(i + 1, j) * u) * (1 - v) + (hash2(i, j + 1) * (1 - u) + hash2(i + 1, j + 1) * u) * v; }
const fbm = (x, y, n = 4) => { let a = .5, s = 0, t = 0; for (let i = 0; i < n; i++) { s += a * vnoise(x, y); t += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; a *= .5; } return s / t; };

// ---- 기본 도형 도구 ----
function geo(pos, idx, uv) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return outward(g); }
// 면 방향을 자동으로 바깥으로 맞춰요(뒤집힌 면 때문에 까맣게 보이는 일이 없게)
function outward(g) { const p = g.attributes.position, ix = g.index.array; let cx = 0, cy = 0, cz = 0; for (let i = 0; i < p.count; i++) { cx += p.getX(i); cy += p.getY(i); cz += p.getZ(i); } cx /= p.count; cy /= p.count; cz /= p.count; let sum = 0;
  const a = new V3(), b = new V3(), c = new V3(), ab = new V3(), ac = new V3();
  for (let i = 0; i < ix.length; i += 3) { a.fromBufferAttribute(p, ix[i]); b.fromBufferAttribute(p, ix[i + 1]); c.fromBufferAttribute(p, ix[i + 2]); ab.subVectors(b, a); ac.subVectors(c, a); ab.cross(ac); sum += ab.x * (a.x - cx) + ab.y * (a.y - cy) + ab.z * (a.z - cz); }
  if (sum < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; }
  g.computeVertexNormals(); return g; }
function xf(g, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) { const m = new THREE.Matrix4().compose(new V3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r, 'YXZ')), new V3(...(s.length ? s : [s, s, s]))); g.applyMatrix4(m); return g; }
function paint(g, f) { const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const c = f(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), i); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
const solid = (g, h) => { const c = typeof h === 'string' ? C(h) : h; return paint(g, () => c); };
function merge(list) { let vn = 0, inN = 0; for (const g of list) { vn += g.attributes.position.count; inN += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(vn * 3), N = new Float32Array(vn * 3), K = new Float32Array(vn * 3).fill(1), U = new Float32Array(vn * 2), I = new Uint32Array(inN); let v = 0, j = 0;
  for (const g of list) { const n = g.attributes.position.count; P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); if (g.attributes.color) K.set(g.attributes.color.array, v * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, v * 2);
    if (g.index) { const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[j++] = ix[i] + v; } else for (let i = 0; i < n; i++) I[j++] = i + v; v += n; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.BufferAttribute(N, 3)); o.setAttribute('color', new THREE.BufferAttribute(K, 3)); o.setAttribute('uv', new THREE.BufferAttribute(U, 2)); o.setIndex(new THREE.BufferAttribute(I, 1)); list.forEach(g => g.dispose()); return o; }
function grid(nu, nv, f, wrapV = false) { const pos = [], idx = [], rows = nv + (wrapV ? 0 : 1); for (let i = 0; i <= nu; i++) for (let j = 0; j < rows; j++) pos.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * rows + j, b = i * rows + (j + 1) % rows, c = (i + 1) * rows + (j + 1) % rows, d = (i + 1) * rows + j; idx.push(a, b, d, b, c, d); } return geo(pos, idx); }
function ball(r, sx = 1, sy = 1, sz = 1, nu = 28, nv = 18) { return new THREE.SphereGeometry(r, nu, nv).scale(sx, sy, sz); }

// 관(줄기·수술·초승달): 점들을 따라가는 둥근 몸통, 양 끝은 둥글게 닫아요
function tube(pts, rad, { nr = 12, ns = 24, closed = false, ySquash = 1 } = {}) { const cu = new THREE.CatmullRomCurve3(pts.map(p => new V3(...p)), closed, 'centripetal'), fr = cu.computeFrenetFrames(ns, closed), pos = [], idx = [];
  const ring = closed ? ns : ns + 1; for (let i = 0; i < ring; i++) { const t = i / ns, c = cu.getPointAt(t), r = rad(t), N = fr.normals[i], B = fr.binormals[i]; for (let j = 0; j < nr; j++) { const a = j / nr * TAU, cs = Math.cos(a) * r, sn = Math.sin(a) * r; pos.push(c.x + N.x * cs + B.x * sn, c.y + (N.y * cs + B.y * sn) * ySquash, c.z + N.z * cs + B.z * sn); } }
  for (let i = 0; i < (closed ? ns : ns); i++) for (let j = 0; j < nr; j++) { const a = i * nr + j, b = i * nr + (j + 1) % nr, ni = closed ? (i + 1) % ring : i + 1, c = ni * nr + (j + 1) % nr, d = ni * nr + j; idx.push(a, b, d, b, c, d); }
  if (!closed) { const s = pos.length / 3, c0 = cu.getPointAt(0), c1 = cu.getPointAt(1); pos.push(c0.x, c0.y, c0.z, c1.x, c1.y, c1.z); for (let j = 0; j < nr; j++) { idx.push(s, (j + 1) % nr, j); idx.push(s + 1, ns * nr + j, ns * nr + (j + 1) % nr); } }
  return geo(pos, idx); }

// 닫힌 곡선 제어점 → 극좌표 윤곽(방울 모양을 사진 보며 따라 그릴 수 있게)
function outline(pts) { let cx = 0, cz = 0; for (const p of pts) { cx += p[0]; cz += p[1]; } cx /= pts.length; cz /= pts.length; const cu = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], 0, p[1])), true, 'centripetal'), N = 360, T = new Float32Array(N); const q = new V3();
  for (let i = 0; i < 5000; i++) { cu.getPoint(i / 5000, q); const a = Math.atan2(q.z - cz, q.x - cx), k = (((a / TAU) % 1 + 1) % 1 * N | 0) % N; T[k] = Math.max(T[k], Math.hypot(q.x - cx, q.z - cz)); }
  for (let i = 0; i < N; i++) if (!T[i]) T[i] = T[(i + N - 1) % N] || T[(i + 1) % N];
  return { cx, cz, R(th) { const f = ((th / TAU) % 1 + 1) % 1 * N, a = f | 0, t = f - a; return T[a % N] * (1 - t) + T[(a + 1) % N] * t; } }; }
const ellipse = (cx, cz, a, b, rot = 0) => ({ cx, cz, R(th) { const t = th - rot; return 1 / Math.hypot(Math.cos(t) / a, Math.sin(t) / b); } });
// 방울(레진 한 방울 얹은 모양): 윤곽 + 둥근 지붕. 위로 갈수록 등고선을 둥글게 펴서 윤곽의 꺾임이 능선으로 남지 않아요. disp로 씨앗 자리·골을 파요
function cab(O, { H, e = 1, nr = 26, nt = 72, y0 = 0, disp, soft = 3 }) { const pos = [], uv = [], idx = [], at = (x, y, z) => { pos.push(x, y, z); uv.push(x * 2 + .5, z * 2 + .5); }, RR = [];
  let R0 = new Float32Array(nt); for (let j = 0; j < nt; j++) R0[j] = O.R(j / nt * TAU); RR.push(R0);
  for (let i = 1; i < nr; i++) { let q = RR[i - 1].slice(); for (let k = 0; k < soft; k++) { const t = q.slice(); for (let j = 0; j < nt; j++) q[j] = (t[(j + nt - 1) % nt] + 2 * t[j] + t[(j + 1) % nt]) / 4; } RR.push(q); }
  const rhoOf = i => Math.cos(i / nr * Math.PI / 2), hOf = i => H * Math.pow(Math.sin(i / nr * Math.PI / 2), e);
  for (let i = 0; i < nr; i++) { const rho = rhoOf(i), h = hOf(i); for (let j = 0; j < nt; j++) { const th = j / nt * TAU, r = rho * RR[i][j], x = O.cx + Math.cos(th) * r, z = O.cz + Math.sin(th) * r; at(x, y0 + h + (disp ? disp(x, z, rho, th) : 0), z); } }
  const c = pos.length / 3; at(O.cx, y0 + H + (disp ? disp(O.cx, O.cz, 0, 0) : 0), O.cz);
  for (let i = 0; i < nr - 1; i++) for (let j = 0; j < nt; j++) { const a = i * nt + j, b = i * nt + (j + 1) % nt, d = (i + 1) * nt + j, e2 = (i + 1) * nt + (j + 1) % nt; idx.push(a, b, d, b, e2, d); }
  for (let j = 0; j < nt; j++) idx.push((nr - 1) * nt + j, (nr - 1) * nt + (j + 1) % nt, c);
  const g = geo(pos, idx, uv);
  g.userData.surf = (x, z) => { const th = Math.atan2(z - O.cz, x - O.cx), j = (((th / TAU) % 1 + 1) % 1 * nt | 0) % nt, r = Math.hypot(x - O.cx, z - O.cz); let i = 0; for (; i < nr - 1; i++) if (r >= rhoOf(i + 1) * RR[i + 1][j]) break; const r0 = rhoOf(i) * RR[i][j], r1 = i < nr - 1 ? rhoOf(i + 1) * RR[i + 1][j] : 0, h1 = i < nr - 1 ? hOf(i + 1) : H, t = clamp((r0 - r) / Math.max(1e-5, r0 - r1)); return y0 + hOf(i) + (h1 - hOf(i)) * t + (disp ? disp(x, z, r / O.R(th), th) : 0); }; return g; }
// 잎: 납작한 관처럼 위아래가 이어져 있고, 가운데 잎맥이 파여요. 밑동이 원점, 끝이 +x
function leaf({ L, W, T = .02, lift = 0, droop = 0, rib = .012, base, tip, ribCol }) { const fw = u => W * Math.pow(Math.sin(Math.PI * Math.pow(u, .72)), .82), ft = u => T * Math.pow(Math.sin(Math.PI * clamp(u, .001, .999)), .55);
  const g = grid(36, 22, (u, v) => { const a = v * TAU, cs = Math.cos(a), sn = Math.sin(a), ribv = sn > 0 ? rib * gauss(cs, .16) * sn : 0; return [u * L, lift * Math.sin(u * Math.PI * .75) - droop * u * u + ft(u) * sn - ribv, fw(u) * cs]; }, true);
  return paint(g, (x, y, z) => { const u = x / L, w = fw(clamp(u)) || 1e-3, v = Math.abs(z) / w; return base.clone().lerp(tip, clamp(u * .6 + v * .55)).lerp(ribCol || base, gauss(v, .1) * .55); }); }
// 넓은 잎(포도): 들쭉날쭉한 윤곽의 납작한 방울에 잎맥을 파요. 밑동이 원점, 끝이 ang 방향
function broadLeaf(cx, cz, ang, size, y0, base, tip, ribCol) { const lobes = [[0, .44], [.3, .6], [.62, .5], [.95, .8], [1.28, .62], [1.62, .92], [2.0, .78], [2.5, .98], [2.82, .82], [3.14, 1], [3.46, .82], [3.78, .98], [4.28, .78], [4.66, .92], [5.0, .62], [5.33, .8], [5.66, .5], [5.98, .6]], pts = [];
  for (const [a, r] of lobes) { pts.push([Math.cos(a + ang) * r * size + cx, Math.sin(a + ang) * r * size + cz]); }
  const O = outline(pts), N = (x, z) => { const dx = x - cx, dz = z - cz, cs = Math.cos(ang), sn = Math.sin(ang); return [(dx * cs + dz * sn) / size, (-dx * sn + dz * cs) / size]; };
  const veinOf = (x, z) => { const [u, v] = N(x, z); let d = gauss(v, .045); for (const k of [.1, .28, .46]) for (const sg of [-1, 1]) { const a = u - k - Math.abs(v) * .75; d = Math.max(d, gauss(a, .035) * (sg * v > 0 ? 1 : 0)); } return d; };
  const g = cab(O, { H: .032, e: .45, nr: 22, nt: 150, y0, soft: 1, disp: (x, z, rho) => -.009 * veinOf(x, z) * Math.sqrt(1 - rho * rho) + .03 * (N(x, z)[1] ** 2) });
  return paint(g, (x, y, z) => { const [u, v] = N(x, z); return base.clone().lerp(tip, clamp(.25 + u * .45 + Math.abs(v) * .5)).lerp(ribCol, veinOf(x, z) * .75); }); }

// ---- 재질 ----
// 레진 공통 패치: 손끝에 패이는 말랑함(uDent)과, 얇은 가장자리로 빛이 새는 느낌(uSSS), 안에서 빛나는 금박(uGlow)
function hook(m, U, sss = [0, 0], glow = 0, sat = 1, pit = 0) { const L = { uSSS: { value: new THREE.Vector2(...sss) }, uGlow: { value: glow }, uSat: { value: sat }, uPit: { value: pit } };
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U, L);
    s.vertexShader = 'uniform vec4 uDent;uniform vec2 uDentY;varying vec2 vKP;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        vKP=position.xz;
        { vec2 dd=position.xz-uDent.xy; float dw=smoothstep(uDentY.x,uDentY.y,position.y), de=exp(-dot(dd,dd)/(uDent.w*uDent.w)); objectNormal.xz-=uDent.z*2./(uDent.w*uDent.w)*de*dw*dd; }`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec2 dd=position.xz-uDent.xy; float dw=smoothstep(uDentY.x,uDentY.y,position.y), de=exp(-dot(dd,dd)/(uDent.w*uDent.w)); transformed.y-=uDent.z*de*dw; }`);
    s.fragmentShader = 'uniform vec2 uSSS;uniform float uGlow;uniform float uSink;uniform float uSat;uniform float uPit;uniform vec4 uDent;varying vec2 vKP;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
        if (uPit > 0.) { vec2 dp = vKP - uDent.xy; float ds = dot(dp, dp) / (uDent.w * uDent.w), pw = min(1., uDent.z / .1); gl_FragColor.rgb *= 1. - uPit * pw * (exp(-ds * 1.5) - .55 * exp(-pow((sqrt(ds) - 1.25) / .3, 2.))); } // 파인 자리는 어둑하고 둘레 턱은 밝아요
        gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.3,.59,.11))),gl_FragColor.rgb,uSat);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 kV=normalize(vViewPosition); float kN=dot(normal,kV); if(kN<.08) normal=normalize(normal+kV*(.08-kN)); }`).replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
        { vec3 kV=normalize(vViewPosition); float kN=dot(clearcoatNormal,kV); if(kN<.08) clearcoatNormal=normalize(clearcoatNormal+kV*(.08-kN)); }
        #endif`).replace('#include <aomap_fragment>', `#include <aomap_fragment>
        { float kF=1.-saturate(dot(normal,normalize(vViewPosition))), kQ=vKP.x*.78+vKP.y*.62, kE=-.66+uSink*.62, kA=uSink*(.08+.16*smoothstep(.16,.5,max(abs(vKP.x),abs(vKP.y))))+uSink*.24*(1.-smoothstep(kE-.13,kE+.13,kQ)); // 내려간 만큼 옆 키의 그림자가 빛 반대편(왼쪽 뒤)부터 윗면으로 번져요(너무 시커메지지 않게 반쯤만)
          totalEmissiveRadiance+=diffuseColor.rgb*(uSSS.x+uSSS.y*kF*kF+uGlow)*(1.-kA); reflectedLight.directDiffuse*=1.-kA; reflectedLight.indirectDiffuse*=1.-kA; reflectedLight.indirectSpecular*=1.-kA*.4; material.diffuseColor*=1.-kA; }`);
    if (m.transmission > 0) s.fragmentShader = s.fragmentShader.replace('#include <transmission_pars_fragment>', THREE.ShaderChunk.transmission_pars_fragment.replace('return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );', 'return textureLod( transmissionSamplerMap, fragCoord.xy, 0. );')); }; // 속이 뿌옇지 않게 흐림 없이 바로 읽어요
  m.customProgramCacheKey = () => m.transmission > 0 ? 'kcClear' : 'kcResin'; return m; }
// 유리(젤리 케이스): 비치되 가장자리와 반사만 또렷해요. 젤리 키 앞을 가리지 않게 맨 나중에 얹어요
function glassLayer(g, side, base, A, spec) { const m = new THREE.MeshPhysicalMaterial({ color: base, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, transparent: true, depthWrite: false, side, ior: 1.52, envMapIntensity: spec });
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
      { float kF=1.-saturate(abs(dot(normal,normalize(vViewPosition)))); gl_FragColor.a=clamp(${A.toFixed(3)}+kF*kF*.72+dot(totalSpecular,vec3(.33))*1.5,0.,1.); }`); }; m.customProgramCacheKey = () => 'kcGlass' + side + A; return new THREE.Mesh(g, m); }
const newU = (y0, y1) => ({ uDent: { value: new THREE.Vector4(0, 0, 0, .24) }, uDentY: { value: new THREE.Vector2(y0, y1) }, uSink: { value: 0 } });
const phys = o => new THREE.MeshPhysicalMaterial(Object.assign({ color: '#fff', roughness: .22, metalness: 0, clearcoat: 1, clearcoatRoughness: .05, vertexColors: true }, o));
// 맑은 레진 껍질 + 안쪽 면의 반사(유리 속에 빛이 한 번 더 맺히는 느낌)
function clearShell(g, U, o) { const { backGlow, rim = .4, ...po } = o, m = hook(phys(Object.assign({ transmission: 1, thickness: .1, ior: 1.46, roughness: .03, clearcoat: 1, clearcoatRoughness: .02, vertexColors: false, specularIntensity: 1 }, po)), U, [0, rim]); // rim: 맑은 수지는 가장자리에 빛이 모여요
  const shell = new THREE.Mesh(g, m); shell.renderOrder = 3;
  const im = new THREE.MeshStandardMaterial({ color: 0, roughness: .06, metalness: 0, side: THREE.BackSide, blending: THREE.AdditiveBlending, transparent: false, depthWrite: false, envMapIntensity: backGlow ?? 1.4 }); hook(im, U);
  const back = new THREE.Mesh(g, im); back.renderOrder = 2; return [back, shell]; }

// 아주 작은 표면결(레몬 구멍·복숭아 솜털): 윤곽은 진짜 점으로 만들고, 그보다 작은 결만 법선으로 입혀 반사가 오돌토돌 깨져요
function grainTex(kind) { const n = 512, H = new Float32Array(n * n).fill(.5), r = rng(kind === 'pore' ? 7 : 11);
  if (kind === 'pore') for (let k = 0; k < 520; k++) { const px = r() * n | 0, py = r() * n | 0, s = 6 + r() * 8, R = Math.ceil(s * 2); /* 폰 화면에서도 보이게 구멍을 크고 성기게(너무 잘면 한 픽셀 안에 묻혀요) */ for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const q = ((py + y + n) % n) * n + (px + x + n) % n; H[q] -= .6 * Math.exp(-(x * x + y * y) / (s * s)); } }
  else for (let i = 0; i < n * n; i++) H[i] += (r() - .5) * .5;
  const c = document.createElement('canvas'); c.width = c.height = n; const cx = c.getContext('2d'), im = cx.createImageData(n, n), d = im.data, k = kind === 'pore' ? 3.2 : 2.2;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (H[y * n + (x + 1) % n] - H[y * n + (x + n - 1) % n]) * k, dy = (H[((y + 1) % n) * n + x] - H[((y + n - 1) % n) * n + x]) * k, l = Math.hypot(dx, dy, 1), q = (y * n + x) * 4; d[q] = (-dx / l * .5 + .5) * 255; d[q + 1] = (-dy / l * .5 + .5) * 255; d[q + 2] = (1 / l * .5 + .5) * 255; d[q + 3] = 255; }
  cx.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t; }

// ---- 키·케이스 몸통: 둥근 네모 고리들을 쌓아 올리고, 법선을 계산으로 구해 계단 줄무늬가 없어요 ----
function loft(rings, { S = 6, Cn = 8 } = {}) { const n = 4 * (S + Cn), pos = [], nor = [], uv = [], idx = [], R = rings.length;
  for (let i = 0; i < R; i++) { const [w, y, r0] = rings[i], a = rings[Math.max(0, i - 1)], b = rings[Math.min(R - 1, i + 1)], dw = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dw, dy) || 1, nr = dy / l, ny = -dw / l, r = Math.min(r0, w), cc = w - r;
    for (let side = 0; side < 4; side++) { const ang = side * Math.PI / 2, cs = Math.round(Math.cos(ang)), sn = Math.round(Math.sin(ang));
      // 변(직선) → 모서리(호) 순서로 돌아요
      for (let j = 0; j < S; j++) { const t = (j / S * 2 - 1) * cc, lx = w, lz = t; const x = lx * cs - lz * sn, z = lx * sn + lz * cs; pos.push(x, y, z); nor.push(nr * cs, ny, nr * sn); uv.push(x + .5, z + .5); }
      for (let j = 0; j < Cn; j++) { const q = j / Cn * Math.PI / 2, ex = Math.cos(q), ez = Math.sin(q), lx = cc + r * ex, lz = cc + r * ez, x = lx * cs - lz * sn, z = lx * sn + lz * cs, ox = ex * cs - ez * sn, oz = ex * sn + ez * cs; pos.push(x, y, z); nor.push(nr * ox, ny, nr * oz); uv.push(x + .5, z + .5); } } }
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n, c = (i + 1) * n + (j + 1) % n, d = (i + 1) * n + j; idx.push(a, d, b, d, c, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.userData.ringN = n; return g; }
// 키 옆선: 아래가 넓고 위로 좁아지다가 둥글게 넘어가 살짝 오목한 윗면(손가락 자리)으로. dish가 음수면 볼록해요
function keyGeo({ KH = .5, w0 = .49, wt = .385, edge = .05, dish = .02, rb = .12, rt = .09, bow = 0, S = 8, Cn = 8, dishN = 12, foot = .03, cap = true }) { /* 바닥을 막아요(사용자 11/12: 아래서 보면 키캡이 뚫려 있어요) */ const r = cap ? [[1e-3, 0, 0]] : [], beta = Math.atan2(w0 - wt - edge * .9, KH - foot - edge * .4), q0 = Math.PI / 2 - beta, ax = wt + edge * Math.sin(q0), ay = KH - edge + edge * Math.cos(q0), rtop = rt + edge * Math.sin(q0) * .7;
  r.push([w0 - foot, 0, rb - foot * .6], [w0 - foot * .3, foot * .12, rb - foot * .25], [w0 - foot * .06, foot * .5, rb - foot * .05], [w0, foot, rb]);
  for (let i = 1; i <= 10; i++) { const t = i / 10; r.push([w0 + (ax - w0) * t - bow * Math.sin(Math.PI * t), foot + (ay - foot) * t, rb + (rtop - rb) * t]); }
  for (let i = 1; i <= 9; i++) { const q = q0 * (1 - i / 9); r.push([wt + edge * Math.sin(q), KH - edge + edge * Math.cos(q), rt + edge * Math.sin(q) * .7]); }
  for (let i = 1; i <= dishN; i++) { const rho = 1 - i / dishN, t = 1 - rho * rho; r.push([Math.max(wt * rho, 1e-4), KH - dish * t * t, rt * rho]); }
  return loft(r, { S, Cn }); }
// 케이스 + 바닥판이 이어진 한 덩어리: 바깥벽 → 둥근 턱 → 안쪽 벽 → 바닥판
function caseGeo({ W, Wi, yB, yL, yP, rO = .42, lip = .08, flare = .03, kr = 1 }) { const r = [], rr = w => Math.max(.03, rO - (W - w) * kr);
  const push = (w, y) => r.push([w, y, rr(w)]);
  push(1e-4, yB); push((W - .05) * .5, yB); /* 케이스 바닥도 막아요(11/12) */
  for (let i = 0; i <= 5; i++) { const q = i / 5 * Math.PI / 2; push(W - .05 + Math.sin(q) * .05, yB + .05 - Math.cos(q) * .05); }
  const yW = yL - lip, wO = W - flare; for (let i = 1; i <= 6; i++) { const t = i / 6; push(W + (wO - W) * t, yB + .05 + (yW - yB - .05) * t); }
  const mid = (wO + Wi) / 2, half = (wO - Wi) / 2; // 둥근 턱(윗부분 전체가 부드러운 아치)
  for (let i = 1; i <= 14; i++) { const q = i / 14 * Math.PI; push(mid + Math.cos(q) * half, yW + Math.sin(q) * lip); }
  const yF = yP + .03; for (let i = 1; i <= 6; i++) push(Wi, yW + (yF - yW) * i / 6);
  for (let i = 1; i <= 4; i++) { const q = i / 4 * Math.PI / 2; push(Wi - .03 * (1 - Math.cos(q)), yF - .03 * Math.sin(q)); }
  for (let i = 1; i <= 6; i++) push((Wi - .03) * (1 - i / 6) + 1e-4, yP);
  return loft(r, { S: 4, Cn: 12 }); }
// 바닥에 번지는 그림자(접촉 그림자는 계산이 비싸서 부드러운 그림으로 깔아 둬요)
function groundShadow(W, s = .32) { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
  const k = n / 8, rw = W * k, cc = n / 2; x.shadowColor = `rgba(70,45,50,${s})`; x.shadowBlur = 22; x.shadowOffsetX = 600; x.shadowOffsetY = 14; x.fillStyle = '#000'; x.beginPath(); x.roundRect ? x.roundRect(cc - rw - 600, cc - rw, rw * 2, rw * 2, W * .36 * k) : x.rect(cc - rw - 600, cc - rw, rw * 2, rw * 2); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.MeshBasicMaterial({ map: t, blending: THREE.MultiplyBlending, transparent: false, toneMapped: false, depthWrite: false }); m.premultipliedAlpha = true;
  const p = new THREE.Mesh(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), m); p.renderOrder = -1; return p; }
// 장식 밑의 접촉 그림자: 윗면에 고운 그늘을 칠해 장식이 떠 보이지 않게 해요
function aoTex(blobs, strength = .5) { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
  for (const [bx, bz, rx, rz, rot = 0, s = strength] of blobs) { x.save(); x.translate((bx + .5) * n, (bz + .5) * n); x.rotate(rot); x.scale(rx * n, rz * n); const g = x.createRadialGradient(0, 0, .62, 0, 0, 1.12); g.addColorStop(0, `rgba(60,30,30,${s})`); g.addColorStop(1, 'rgba(60,30,30,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1.12, 0, TAU); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---- 과일 ----
function strawberry(y0) { const O = outline([[-.01, -.33], [-.2, -.32], [-.315, -.15], [-.285, .03], [-.18, .2], [-.05, .3], [.08, .24], [.235, .07], [.315, -.11], [.25, -.28], [.12, -.335]]);
  const seeds = [], N = 54, gold = Math.PI * (3 - Math.sqrt(5)); for (let i = 0; i < N; i++) { const q = Math.sqrt((i + .55) / N) * .9, th = i * gold, r = q * O.R(th), x = O.cx + Math.cos(th) * r, z = O.cz + Math.sin(th) * r; if (z < -.16 && Math.abs(x) < .23) continue; seeds.push([x, z]); }
  const pit = (x, z) => { let d = 0; for (const s of seeds) d += gauss(Math.hypot(x - s[0], (z - s[1]) * .78), .024); return Math.min(1, d); }; // 합으로 구해야 씨앗 사이에 금이 안 가요
  const body = cab(O, { H: .25, e: .92, nr: 54, nt: 170, y0, disp: (x, z, rho) => -.016 * pit(x, z) * Math.sqrt(1 - rho * rho) });
  const red = C('#e30f1c'), deep = C('#8e0410'), hot = C('#f22a22'), top = C('#c8161f');
  paint(body, (x, y, z) => { const p = pit(x, z); return red.clone().lerp(hot, .45 * fbm(x * 6 + 3, z * 6, 2)).lerp(top, sstep(-.1, -.32, z) * .7).lerp(deep, p * .7); });
  const parts = [body]; const bump = body.userData.surf; const u = new V3(), n = new V3(), t = new V3(), m = new THREE.Matrix4();
  for (const [x, z] of seeds) { const e = .004, y = bump(x, z); n.set(bump(x - e, z) - bump(x + e, z), 2 * e, bump(x, z - e) - bump(x, z + e)).normalize(); t.set(0, 0, 1); t.addScaledVector(n, -t.dot(n)).normalize(); u.crossVectors(n, t);
    const g = new THREE.SphereGeometry(1, 10, 7); m.makeBasis(u.clone().multiplyScalar(.0135), n.clone().multiplyScalar(.008), t.clone().multiplyScalar(.022)); g.applyMatrix4(m); g.translate(x - n.x * .002, y - n.y * .002, z - n.z * .002); solid(g, '#e9a52e'); parts.push(g); }
  const cy = y0 + .2, cz = -.215; const a = C('#125c1e'), b = C('#3f9c30'), rib = C('#74c04a');
  [[-3.05, .25, .055], [-2.3, .2, .05], [2.15, .22, .055], [.62, .25, .055], [-.1, .25, .055], [-.95, .17, .05], [1.35, .2, .055]].forEach(([ang, L, W]) => { const g = leaf({ L, W, T: .026, lift: .028, droop: .08 + .1 * L, rib: .01, base: a, tip: b, ribCol: rib }); xf(g, { p: [0, cy, cz], r: [0, -ang, 0] }); parts.push(g); });
  parts.push(solid(tube([[0, cy - .03, cz], [.004, cy + .03, cz + .002], [.016, cy + .058, cz + .008]], t2 => .016 * (1 - t2 * .25), { ns: 8, nr: 8 }), '#4c9633'));
  return { gloss: parts, ao: [[0, -.015, .34, .36, 0, .6]] }; }
function peach(y0) { const O = outline([[-.005, -.27], [-.17, -.34], [-.33, -.2], [-.365, -.02], [-.27, .17], [-.11, .27], [.03, .285], [.17, .26], [.3, .14], [.355, -.03], [.3, -.21], [.15, -.33]]);
  const xc = z => .012 + .05 * Math.sin((z + .3) * 2.6) - .03 * (z + .1), H = .235;
  const crease = (x, z) => { const zT = sstep(.3, -.28, z); return (.03 + .05 * zT) * gauss(x - xc(z), .016 + .02 * (1 - zT)) * (1 - sstep(.18, .29, z) * .85); };
  const lobes = (x, z) => .03 * gauss(Math.hypot(x + .17, z + .02), .17) + .018 * gauss(Math.hypot(x - .17, z + .03), .16);
  const body = cab(O, { H, e: .82, nr: 46, nt: 140, y0, disp: (x, z, rho) => (lobes(x, z) - crease(x, z)) * Math.sqrt(1 - rho * rho) });
  const cream = C('#ffd5bd'), pink = C('#fb9a9a'), rose = C('#ef5f78'), blush = C('#e8455f');
  paint(body, (x, y, z) => { const rim = Math.hypot(x, z + .03) / .36, n = fbm(x * 5 + 1, z * 5 + 2, 3), w = sstep(.15, .95, rim + (n - .5) * .6 - (x < 0 ? .06 : 0)), cr = gauss(x - xc(z), .045) * sstep(.26, -.1, z); return rose.clone().lerp(pink, w).lerp(cream, sstep(.76, 1.04, rim + (n - .5) * .25 - (z + .1) * .3)).lerp(blush, cr * .7); });
  const a = C('#1e7428'), b = C('#58ad3c'), rib = C('#92d264'), stemY = y0 + H * .62; const leaf1 = leaf({ L: .34, W: .08, T: .022, lift: .06, droop: .07, rib: .01, base: a, tip: b, ribCol: rib });
  xf(leaf1, { p: [.01, stemY + .02, -.285], r: [0, .1, 0] });
  const stem = solid(tube([[-.012, stemY - .07, -.235], [-.018, stemY + .0, -.285], [-.026, stemY + .05, -.335], [-.03, stemY + .082, -.365]], t => .023 - .004 * t, { ns: 10, nr: 10 }), '#6e3f1e');
  return { satin: [body], gloss: [leaf1, stem], ao: [[-.005, -.025, .375, .33, 0, .6]] }; }
function lemon(y0) { const rot = 2.21, O0 = ellipse(0, 0, .29, .226, rot), wrap = t => ((t + Math.PI * 3) % TAU) - Math.PI;
  const O = { cx: -.018, cz: -.03, R: th => O0.R(th) + .082 * gauss(wrap(th - rot), .16) + .012 * gauss(wrap(th - rot), .42) + .026 * gauss(wrap(th - rot - Math.PI), .14) };
  const body = cab(O, { H: .21, e: .76, nr: 44, nt: 150, y0, soft: 2, disp: (x, z, rho) => .005 * (fbm(x * 16, z * 16, 2) - .5) * Math.sqrt(1 - rho * rho) });
  const y = C('#f9d60e'), o = C('#e9ab08'), g2 = C('#b9b61c'), lt = C('#fff07a'), tipDir = new THREE.Vector2(Math.cos(rot), Math.sin(rot));
  paint(body, (x, yy, z) => { const r = Math.hypot(x - O.cx, z - O.cz), al = (x - O.cx) * tipDir.x + (z - O.cz) * tipDir.y; return y.clone().lerp(o, sstep(.2, .31, r) * .5).lerp(g2, sstep(.29, .37, al) * .4).lerp(lt, .4 * gauss(Math.hypot(x + .06, z + .1), .13)); });
  const lf = leaf({ L: .27, W: .075, T: .02, lift: .035, droop: .08, rib: .01, base: C('#1b7a28'), tip: C('#4fa93a'), ribCol: C('#8dd060') });
  xf(lf, { p: [.13, y0 + .085, -.255], r: [0, -.62, 0] });
  const stem = solid(tube([[.125, y0 + .075, -.235], [.118, y0 + .12, -.285], [.1, y0 + .142, -.325]], t => .016, { ns: 8, nr: 8 }), '#634020');
  return { pore: [body], gloss: [lf, stem], ao: [[-.03, -.015, .34, .28, rot, .6]] }; }
function grapes(y0) { const G = [[-.065, -.255, .105, .02], [-.205, -.115, .098, .02], [.165, .03, .118, .03], [-.175, .07, .108, .02], [.0, .165, .107, .03], [-.145, .235, .068, .0], [.125, .185, .056, .0], [-.01, -.075, .128, .07]], parts = [];
  const deep = C('#2f0a66'), mid = C('#6a22a8'), lil = C('#a35ad6'), L = new V3(-.35, .8, .35).normalize();
  const hue = rng(31); for (const [x, z, r, up] of G) { const g = ball(r, 1, .92, 1, 34, 22), tint = C('#ffffff').lerp(hue() > .5 ? C('#ff9ee0') : C('#a0a8ff'), hue() * .35); g.translate(x, y0 + r * .62 + up, z); paint(g, (px, py, pz, nx, ny, nz) => { const f = clamp(nx * L.x + ny * L.y + nz * L.z), rim = 1 - clamp(ny), back = clamp(-(nx * L.x + nz * L.z)); return deep.clone().lerp(mid, sstep(.15, .72, f)).lerp(lil, sstep(.76, 1, f) * .6).lerp(C('#8e3fc8'), sstep(.2, .85, back) * rim * .55).multiply(tint); }); parts.push(g); }
  const stem = solid(tube([[.012, y0 + .16, -.17], [.042, y0 + .19, -.255], [.068, y0 + .195, -.33], [.078, y0 + .19, -.385]], t => .028 - .012 * t, { ns: 10, nr: 10 }), '#6a4120');
  const lf = broadLeaf(.135, -.165, -.42, .2, y0 + .12, C('#176b24'), C('#4ca638'), C('#8fd25f'));
  return { gloss: [...parts, stem, lf], ao: [[-.03, -.03, .33, .35, 0, .6], [.2, -.22, .17, .15, 0, .35]] }; }

// ---- 벚꽃: 진짜 꽃잎 다섯 장과 수술 ----
function sakura(y0, seed, s = 1) { const r = rng(seed), P = [], base = C('#f04a7c'), mid = C('#ff9db8'), pale = C('#fff3f6'), edge = C('#f9a4bf'), vein = C('#ec6f98'); /* 가운데는 진하게, 잎맥은 또렷하게(연분홍 수지 속에서도 꽃이 흐릿하지 않게) */ const A = r() * TAU;
  for (let k = 0; k < 5; k++) { const ang = A + k / 5 * TAU + (r() - .5) * .07, sc = s * (.97 + r() * .06), wv = r() * 6, tiltS = (r() - .5) * .05, O = outline([[.015, 0], [.06, .042], [.14, .105], [.225, .14], [.295, .128], [.334, .075], [.33, .03], [.298, 0], [.33, -.03], [.334, -.075], [.295, -.128], [.225, -.14], [.14, -.105], [.06, -.042]].map(p => [p[0] * sc, p[1] * sc]));
    const g = cab(O, { H: .005, e: .4, nr: 16, nt: 72, y0, soft: 1, disp: (x, z) => { const u = x / (.33 * sc), v = z / (.14 * sc); return .075 * s * Math.sin(u * Math.PI * .58) - .012 * u * u + .022 * v * v * u + tiltS * v + .006 * Math.sin(v * 5 + wv + u * 4) * u; } });
    paint(g, (x, y, z) => { const u = clamp(x / (.33 * sc)), v = z / (.14 * sc); return base.clone().lerp(mid, sstep(.05, .34, u)).lerp(pale, sstep(.3, .62, u)).lerp(edge, sstep(.9, 1.1, u + Math.abs(v) * .14)).lerp(vein, .34 * Math.pow(Math.abs(Math.cos(v * 8.5)), 16) * (1 - sstep(.45, .92, u))); });
    xf(g, { r: [0, -ang, 0] }); P.push(g); }
  const fil = C('#fbb7c8'), an = C('#efae2f'), St = [], Fl = []; const Ns = 16;
  for (let k = 0; k < Ns; k++) { const a = r() * TAU, len = (.085 + r() * .06) * s, h = (.06 + r() * .055) * s, x1 = Math.cos(a) * len, z1 = Math.sin(a) * len, yb = y0 + .025 * s;
    Fl.push(solid(tube([[0, yb, 0], [x1 * .45, yb + h * .72, z1 * .45], [x1, yb + h, z1]], () => .0052 * s, { nr: 6, ns: 8 }), fil)); const b = ball(.0135 * s, 1, .8, 1, 10, 7); b.translate(x1, yb + h + .004, z1); St.push(solid(b, an)); }
  const cup = ball(.036 * s, 1, .5, 1, 16, 10); cup.translate(0, y0 + .03 * s, 0); St.push(solid(cup, '#e13f70'));
  return { petal: P, gloss: [...Fl, ...St] }; }

// ---- 고양이 발바닥: 말랑한 분홍 패드 ----
function paw(y0) { const pads = [], halo = [], P = [[-.125, -.275, .112, .138, .24], [.125, -.275, .112, .138, -.24], [-.298, -.082, .1, .118, .48], [.298, -.082, .1, .118, -.48]];
  const pink = C('#f78ba5'), lo = C('#fbb2c2'), hi = C('#f56f92');
  for (const [x, z, a, b, rot] of P) { const O = ellipse(x, z, a, b, rot + Math.PI / 2 * 0); const g = cab(O, { H: .115, e: .72, nr: 22, nt: 60, y0 }); paint(g, (px, py, pz) => { const d = Math.hypot((px - x) / a, (pz - z) / b); return hi.clone().lerp(pink, sstep(.1, .5, d)).lerp(lo, sstep(.72, 1, d)); }); pads.push(g); }
  const main = outline([[0, -.135], [-.115, -.075], [-.225, .055], [-.268, .15], [-.17, .235], [0, .215], [.17, .235], [.268, .15], [.225, .055], [.115, -.075]]);
  const mg = cab(main, { H: .13, e: .68, nr: 30, nt: 110, y0, disp: (x, z, rho) => .012 * Math.sqrt(1 - rho * rho) * gauss(Math.hypot(x, z - .06), .13) });
  paint(mg, (px, py, pz, nx, ny) => { const d = Math.hypot(px / .27, (pz - .07) / .19); return hi.clone().lerp(pink, sstep(.1, .55, d)).lerp(lo, sstep(.82, 1.14, d)); }); pads.push(mg);
  // 패드를 감싼 맑은 젤 한 겹(사진의 뽀얀 테두리)
  const gel = outline([[-.13, -.45], [-.27, -.3], [-.43, -.2], [-.44, .02], [-.325, .135], [-.335, .25], [-.2, .335], [0, .315], [.2, .335], [.335, .25], [.325, .135], [.44, .02], [.43, -.2], [.27, -.3], [.13, -.45], [0, -.365]]);
  const gg = cab(gel, { H: .062, e: .55, nr: 18, nt: 110, y0: y0 - .012, disp: (x, z, rho) => .012 * (fbm(x * 9, z * 9, 2) - .5) * Math.sqrt(1 - rho * rho) }); const gm = C('#c6e8c8'), gw = C('#ecf7e0'); paint(gg, (x, y, z) => { const th = Math.atan2(z - gel.cz, x - gel.cx), d = Math.hypot(x - gel.cx, z - gel.cz) / gel.R(th); return gw.clone().lerp(gm, sstep(.8, .985, d)); }); halo.push(gg);
  return { gloss: pads, gel: halo, ao: [] }; }

// ---- 우주: 금빛 별·달·행성과 은하 ----
const star5 = (R, r, cz = 0, cx = 0, rot = -Math.PI / 2) => ({ cx, cz, R(th) { const t = ((th - rot) / TAU * 5 % 1 + 1) % 1, d = Math.abs(t - .5) * 2; return r + (R - r) * Math.pow(d, 1.5); } });
function goldPaint(g, s = 3) { const a = C('#ffc200'), b = C('#ffe04a'), c = C('#ffa800'); let y0 = 1e9, y1 = -1e9; const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; } return paint(g, (x, y, z) => { const n = fbm(x * 11 + s, z * 11 + y * 9, 2); return a.clone().lerp(c, sstep(.5, .3, n) * .5).lerp(b, sstep(.42, .72, n) * .5 + sstep(y0 + (y1 - y0) * .4, y1, y) * .5); }); }
function starObj(y, R) { const g = cab(star5(R, R * .5), { H: .072 * R / .23 + .012, e: .6, nr: 22, nt: 180, y0: y, soft: 1 }); const u = g.clone(); xf(u, { p: [0, y * 2, 0], s: [1, -.7, 1] }); u.translate(0, -y * .6, 0); const ix = u.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } u.computeVertexNormals(); return [goldPaint(g, R * 10), goldPaint(u, R * 12)]; }
function moonObj(y) { const pts = []; for (let i = 0; i <= 18; i++) { const t = i / 18, a = -1.05 + t * 3.75; pts.push([Math.cos(a) * .215 - .015, y, Math.sin(a) * .215 - .015]); } return [goldPaint(tube(pts, t => .118 * Math.pow(Math.sin(Math.PI * t), .78) + .003, { ns: 70, nr: 20, ySquash: .5 }), 5)]; }
function planetObj(y) { const s = ball(.165, 1, .9, 1, 42, 28); s.translate(-.01, y, .01); const a = C('#ffbc00'), b = C('#ffe05a'), c = C('#ff9a00'); paint(s, (x, py, z) => { const n = fbm(x * 8 + 2 + (z * 2.4), z * 18, 3); return a.clone().lerp(b, sstep(.45, .75, n)).lerp(c, sstep(.5, .25, n) * .7); });
  const ring = tube(Array.from({ length: 28 }, (_, i) => { const q = i / 28 * TAU; return [Math.cos(q) * .34, 0, Math.sin(q) * .165]; }), () => .019, { closed: true, ns: 120, nr: 10, ySquash: .35 }); xf(ring, { p: [-.01, y + .012, .01], r: [-.22, .34, 0] }); paint(ring, (x, py, z) => C('#ffe07a').lerp(C('#ffa915'), sstep(.1, .34, Math.abs(x)))); return [s, ring]; }
// 은하 무늬는 사진이 아니라 잡음 함수로 그려요(별가루는 따로 진짜 점으로 띄워요)
function nebulaTex() { const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), d = im.data, k0 = [12, 8, 42], k1 = [52, 28, 138], k2 = [122, 72, 232], k3 = [212, 170, 255], k4 = [64, 110, 235]; const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n * 3, v = j / n * 3, wx = fbm(u * 1.4 + 3, v * 1.4, 3) * 1.6, wy = fbm(u * 1.4 + 11, v * 1.4 + 5, 3) * 1.6, f = fbm(u + wx, v + wy, 4), g = fbm(u * 2.3 - wy, v * 2.3 + wx, 3), t = sstep(.3, .74, f);
    let c0 = t < .5 ? lerp3(k0, k1, t * 2) : lerp3(k1, k2, (t - .5) * 2); c0 = lerp3(c0, k4, sstep(.6, .8, g) * .36); c0 = lerp3(c0, k3, sstep(.66, .86, f + (g - .5) * .3) * .75); const q = (i + j * n) * 4; d[q] = c0[0]; d[q + 1] = c0[1]; d[q + 2] = c0[2]; d[q + 3] = 255; }
  x.putImageData(im, 0, 0); const r = rng(5); for (let i = 0; i < 1500; i++) { const a = r(), s = r() * r() * 1.5 + .35; x.fillStyle = a > .55 ? `rgba(255,214,120,${.35 + r() * .65})` : a > .25 ? `rgba(255,255,255,${.3 + r() * .6})` : `rgba(170,190,255,${.3 + r() * .6})`; x.beginPath(); x.arc(r() * n, r() * n, s, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.anisotropy = 4; return t; }
function glowTex() { const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, 'rgba(255,190,70,1)'); g.addColorStop(.5, 'rgba(255,150,40,.5)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.fillStyle = g; x.fillRect(0, 0, n, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }

// ---- 젤리 속 과일 ----
function strawberrySlice(y) { const O = outline([[-.27, .09], [-.29, -.1], [-.17, -.27], [.02, -.32], [.19, -.25], [.3, -.09], [.31, .1], [.24, .23], [.13, .3], [.03, .28], [-.11, .22]]); const dist = (x, z) => { const th = Math.atan2(z - O.cz, x - O.cx); return Math.hypot(x - O.cx, z - O.cz) / O.R(th); };
  const g = cab(O, { H: .095, e: .32, nr: 40, nt: 130, y0: y }); const skin = C('#d31224'), flesh = C('#fb5a5a'), pale = C('#ffe6dc'), core = C('#fff4ec');
  paint(g, (x, py, z, nx, ny) => { const d = dist(x, z), th = Math.atan2(z - O.cz, x - O.cx), rays = Math.pow(Math.abs(Math.cos(th * 9 + fbm(x * 5, z * 5, 2) * 3)), 8); return core.clone().lerp(pale, sstep(.18, .42, d)).lerp(flesh, sstep(.42, .85, d) * (.75 - rays * .35)).lerp(skin, sstep(.8, .95, d)); });
  const out = [g]; const r = rng(4); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + r() * .1, R = O.R(a) * .985, b = ball(.012, 1, .7, 1.5, 8, 6); b.rotateY(-a); b.translate(O.cx + Math.cos(a) * R, y + .03, O.cz + Math.sin(a) * R); out.push(solid(b, '#f1bb4a')); } return out; }
function kiwiSlice(y) { const R = .315, O = { cx: 0, cz: 0, R: th => R * (1 + .018 * Math.sin(th * 3 + 1)) }, g = cab(O, { H: .085, e: .28, nr: 44, nt: 140, y0: y, disp: (x, z) => .006 * (fbm(x * 12, z * 12, 2) - .5) });
  const skin = C('#6a4a22'), green = C('#8fc21d'), lime = C('#c6dc3e'), core = C('#f4eeb4'), bright = C('#b4d82a');
  paint(g, (x, py, z) => { const d = Math.hypot(x, z) / R, th = Math.atan2(z, x), rays = Math.pow(Math.abs(Math.cos(th * 14)), 12); return core.clone().lerp(lime, sstep(.15, .3, d + rays * .03)).lerp(green, sstep(.28, .62, d)).lerp(bright, rays * .55 * sstep(.25, .4, d) * (1 - sstep(.8, .96, d))).lerp(skin, sstep(.955, .99, d)); });
  const out = [g], r = rng(9); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + (r() - .5) * .08, rr = R * (.34 + r() * .16), sd = ball(.019, .62, .62, 1, 10, 8); sd.rotateY(-a + Math.PI / 2); sd.translate(Math.cos(a) * rr, y + .083, Math.sin(a) * rr); out.push(solid(sd, '#1d130c')); } return out; }
function orangeSlice(y) { const O = outline([[-.33, -.13], [-.2, -.2], [0, -.235], [.2, -.2], [.33, -.13], [.3, .05], [.17, .2], [0, .27], [-.17, .2], [-.3, .05]]), hub = [0, -.205];
  const seg = (x, z) => { const th = Math.atan2(z - hub[1], x - hub[0]), s = ((th - .02) / (Math.PI - .04)) * 5, f = ((s % 1) + 1) % 1; return Math.abs(f - .5) * 2; };
  const dist = (x, z) => { const th = Math.atan2(z - O.cz, x - O.cx); return Math.hypot(x - O.cx, z - O.cz) / O.R(th); };
  const g = cab(O, { H: .09, e: .3, nr: 56, nt: 180, y0: y, disp: (x, z) => { const q = seg(x, z), rr = Math.hypot(x - hub[0], z - hub[1]), th = Math.atan2(z - hub[1], x - hub[0]); return -.012 * sstep(.86, 1, q) + .007 * Math.sin(rr * 46 + Math.sin(th * 30) * 2) * Math.sin(th * 42); } });
  const pulp = C('#f57a00'), lite = C('#ffb43a'), mem = C('#fff6d6'), rind = C('#e66a00'); // 주황 수지 너머로도 알갱이·속껍질이 또렷하게 보이게 과육은 진하게, 속껍질은 더 하얗게
  paint(g, (x, py, z) => { const q = seg(x, z), rr = Math.hypot(x - hub[0], z - hub[1]), th = Math.atan2(z - hub[1], x - hub[0]), v = .5 + .5 * Math.sin(rr * 46 + Math.sin(th * 30) * 2) * Math.sin(th * 42), d = dist(x, z); return pulp.clone().lerp(lite, v * .75).lerp(mem, sstep(.82, .97, q) * .9).lerp(mem, sstep(.86, .93, d) * .9).lerp(rind, sstep(.93, .985, d)); });
  return [g]; }
function grapeWhole(y) { const g = ball(.268, 1, .95, 1, 54, 36); g.translate(.015, y, .015); const a = C('#4c0a2e'), b = C('#8b1a4e'), c = C('#b83a70'), L = new V3(.45, .7, .4).normalize(); paint(g, (x, py, z, nx, ny, nz) => { const f = clamp(nx * L.x + ny * L.y + nz * L.z), n = fbm(x * 6, z * 6 + py * 4, 3); return a.clone().lerp(b, sstep(.15, .75, f + (n - .5) * .5)).lerp(c, sstep(.7, 1, f) * .6); }); const sc = ball(.03, 1, .3, 1, 12, 8); sc.translate(-.1, y + .228, -.09); return [g, solid(sc, '#5d4522')]; }

// ---- 조명 환경: 소프트박스 몇 개를 비춘 작은 스튜디오(광택면에 맺히는 네모 반사가 여기서 나와요) ----
function makeEnv(renderer, { sky = '#ffffff', floor = '#d8cfc8', boxes }) { const es = new THREE.Scene(), sg = new THREE.SphereGeometry(30, 32, 16), a = C(sky), b = C(floor), P = sg.attributes.position, K = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const t = sstep(-8, 22, P.getY(i)), c = b.clone().lerp(a, t); K[i * 3] = c.r; K[i * 3 + 1] = c.g; K[i * 3 + 2] = c.b; } sg.setAttribute('color', new THREE.BufferAttribute(K, 3));
  es.add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, toneMapped: false })));
  for (const [x, y, z, w, h, cl, i, soft] of boxes) { const pg = new THREE.PlaneGeometry(w, h, 1, soft ? 16 : 1), col = C(cl).multiplyScalar(i); /* soft: 위아래 가장자리가 천 소프트박스처럼 부드럽게 꺼져요(윗면 반사의 경계가 칼같지 않게) */ if (soft) { const P = pg.attributes.position, K = new Float32Array(P.count * 3); for (let q = 0; q < P.count; q++) { const f = 1 - sstep(.3, 1, Math.abs(P.getY(q)) / (h / 2)); K[q * 3] = col.r * f; K[q * 3 + 1] = col.g * f; K[q * 3 + 2] = col.b * f; } pg.setAttribute('color', new THREE.BufferAttribute(K, 3)); }
    const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial(soft ? { vertexColors: true, side: THREE.DoubleSide, toneMapped: false } : { color: col, side: THREE.DoubleSide, toneMapped: false })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); }
  const pm = new THREE.PMREMGenerator(renderer), rt = pm.fromScene(es, .004, .1, 80); pm.dispose(); es.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); return rt; }
const STUDIO = [[0, 18, 2, 15, 10, '#ffffff', 5], [-14, 10, 7, 4.5, 14, '#fff6ec', 8], [13, 9, 5, 2.4, 13, '#fff4f4', 5], [0, 7, -15, 22, 1.5, '#ffffff', 8], [-3, 8, 16, 13, 1.1, '#ffffff', 5]];
const TOPBOX = k => [0, 15.7, -6, 7, 4.4, '#ffffff', 3.2 * Math.sqrt(k), 1]; // 카메라에서 본 윗면 반사 방향 살짝 뒤에 둔 소프트박스: 오목한 윗면의 뒤쪽 반부터 창문 반사가 걸쳐 광택 수지처럼 보여요(정중앙이면 윗면 전체가 뿌옇게 덮여요)

const BRIGHT = (k, win = 0) => [...STUDIO.map(b => [...b.slice(0, 6), b[6] * k]), TOPBOX(k), ...(win ? [[-8, 14.5, -8.5, 4.6, 1.8, '#ffffff', win]] : [])]; // 맑은 수지는 반사율이 낮아서 조명을 세게 비춰야 또렷한 반사가 맺혀요
// ---- 다섯 종류 조립 ----
function shadeKey(g, KH, top, low, radial = 0, mid) { return paint(g, (x, y, z) => { const v = 1 - sstep(0, KH * .78, y), q = radial ? sstep(.1, .43, Math.max(Math.abs(x), Math.abs(z))) * radial : 0; return mid ? top.clone().lerp(mid, q).lerp(low, v) : top.clone().lerp(low, Math.max(v, q)); }); }
// 둥근 네모를 가운데에서 갈라 벌려요. 모서리 곡선은 그대로라 넓은 키·직사각형 케이스도 찌그러지지 않아요
function stretch(g, ex, ez) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setX(i, x + Math.sign(x) * ex); p.setZ(i, z + Math.sign(z) * ez); } p.needsUpdate = true; if (ex > 0 && ez > 0) { const n = g.userData.ringN, s = p.count - n, id = Array.from(g.index.array); for (let j = 1; j < n - 1; j++) id.push(s, s + j + 1, s + j); g.setIndex(id); } /* 가운데 점이 네모로 벌어지니 뚜껑을 덮어요 */ g.computeBoundingSphere(); return g; }
// 줄마다 키 너비를 적으면 자리를 잡아 줘요. {w, h}는 아랫줄까지 내려오는 세로로 긴 키예요
function layoutRows(rows) { const cells = [], held = []; rows.forEach((row, z) => { let x = 0; const skip = () => { for (const t of held) if (z >= t.z0 && z < t.z1 && x >= t.x0 - 1e-6 && x < t.x1 - 1e-6) { x = t.x1; return true; } return false; }; for (const it of row) { while (skip()); const w = it.w ?? it, h = it.h ?? 1; cells.push({ x, z, w, h }); if (h > 1) held.push({ x0: x, x1: x + w, z0: z + 1, z1: z + h }); x += w; } }); return { cells, cols: Math.max(...cells.map(c => c.x + c.w)), rows: rows.length }; }
function assemble(o) { const { keyOpts, caseOpts, env, light } = o, tex = [], own = t => { if (t && !tex.includes(t)) tex.push(t); return t; }, pitch = o.pitch || 1.055, KH = keyOpts.KH, travel = o.travel, yP = -travel - .03, L = o.layout, Wi = (L ? 0 : pitch / 2) + .5 + .028, W = Wi + caseOpts.lipW, yL = caseOpts.yL, yB = yP - caseOpts.foot, ex = L ? (L.cols - 1) * pitch / 2 : 0, ez = L ? (L.rows - 1) * pitch / 2 : 0;
  const board = new THREE.Group(), g = caseGeo({ W, Wi, yB, yL, yP, rO: caseOpts.rO, lip: caseOpts.lip, flare: caseOpts.flare ?? .03, kr: caseOpts.kr ?? 1 }), cc = C(caseOpts.color), dk = C(caseOpts.plate), wallDk = cc.clone().lerp(dk, .55);
  paint(g, (x, y, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); if (y < yB + .002) return cc.clone().lerp(wallDk, .3); /* 막은 바닥은 바깥벽 색(11/12) */ if (y < yP + .012 && m < Wi) return dk; if (m < Wi + .012 && y < yL - .02) return wallDk.clone().lerp(cc, sstep(yP, yL - .03, y)); return cc.clone().lerp(wallDk, .38 * (1 - sstep(yB, yB + .28, y))); }); // 바깥벽은 바닥 쪽으로 갈수록 살짝 어두워져요(바닥에 놓인 느낌)
  if (L) stretch(g, ex, ez);
  if (caseOpts.glass) { const pl = new THREE.Mesh(loft([[1e-3, yB + .02, 0], [W - .07, yB + .02, caseOpts.rO - .07], [W - .05, yB + .03, caseOpts.rO - .05], [W - .05, yP - .004, caseOpts.rO - .05], [W - .07, yP, caseOpts.rO - .07], [1e-3, yP, 0]], { S: 3, Cn: 10 }), new THREE.MeshBasicMaterial({ color: C(window.__kcBg || caseOpts.plate).lerp(C('#ffffff'), .78), toneMapped: false })); pl.renderOrder = 4; /* 맑은 케이스에도 뿌연 바닥판이 보이게(사용자 11/14 '바닥이 안 막혀 있다'): 위아래 다 막고, 배경보다 밝은 서리 낀 색 */ if (L) stretch(pl.geometry, ex, ez); board.add(pl); /* 맑은 유리 받침이라 뒤 배경과 같은 색이어야 젤리 뒤쪽에 경계선이 안 생겨요 */ const b = glassLayer(g, THREE.BackSide, caseOpts.tint, .02, caseOpts.spec), f = glassLayer(g, THREE.FrontSide, caseOpts.tint, .04, caseOpts.spec); b.renderOrder = 5; f.renderOrder = 6; board.add(b, f); }
  else { const m = new THREE.Mesh(g, caseOpts.mat()); m.receiveShadow = true; m.castShadow = true; board.add(m); }
  const sp = groundShadow(W, caseOpts.shadow ?? .3); sp.position.y = yB - .001; own(sp.material.map); if (o.room) sp.visible = false; if (L) { const sg = new THREE.Group(); sg.scale.set((W + ex) / W, 1, (W + ez) / W); sg.add(sp); board.add(sg); } else board.add(sp);
  const body = keyGeo(keyOpts), a = C(keyOpts.colA || '#ffffff'), b = C(keyOpts.colB || '#ffffff'); shadeKey(body, KH, a, b, keyOpts.radial || 0); const K = [];
  const nK = L ? L.cells.length : 4, sized = new Map(), sizedBody = (w, h) => { const q = w + 'x' + h; if (!sized.has(q)) sized.set(q, stretch(body.clone(), (w - 1) * pitch / 2, (h - 1) * pitch / 2)); return sized.get(q); };
  for (let i = 0; i < nK; i++) { const grp = new THREE.Group(), c = L && L.cells[i], cx = c ? (c.x + c.w / 2 - L.cols / 2) * pitch : (i % 2 ? .5 : -.5) * pitch, cz = c ? (c.z + c.h / 2 - L.rows / 2) * pitch : (i > 1 ? .5 : -.5) * pitch, hw = c ? .5 + (c.w - 1) * pitch / 2 : .5, hz = c ? .5 + (c.h - 1) * pitch / 2 : .5; grp.position.set(cx, 0, cz); const U = newU(KH * .4, KH * .85), mats = [];
    o.makeKey(grp, c ? sizedBody(c.w, c.h) : body, U, i, mats, own, cx, cz); K.push({ g: grp, U, mats, cx, cz, hw, hz }); grp.traverse(m => { if (m.isMesh && !m.userData.noShadow) { m.castShadow = true; m.receiveShadow = true; } }); board.add(grp); }
  if (o.decor) o.decor(board, W + ex, W + ez, yL);
  const soloCase = () => { /* 키 한 칸짜리 케이스(왁뿌 타워 키캡 발판용, 11/12): 같은 벽 두께·색·재질로 키 하나에 꼭 맞게 */ const Wi1 = .5 + .028, W1 = Wi1 + caseOpts.lipW, gs = caseGeo({ W: W1, Wi: Wi1, yB, yL, yP, rO: Math.min(caseOpts.rO, W1 * .55), lip: caseOpts.lip, flare: caseOpts.flare ?? .03, kr: caseOpts.kr ?? 1 }), grp = new THREE.Group();
    paint(gs, (x, y, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); if (y < yB + .002) return cc.clone().lerp(wallDk, .3); if (y < yP + .012 && m < Wi1) return dk; if (m < Wi1 + .012 && y < yL - .02) return wallDk.clone().lerp(cc, sstep(yP, yL - .03, y)); return cc.clone().lerp(wallDk, .38 * (1 - sstep(yB, yB + .28, y))); });
    if (caseOpts.glass) { const b2 = glassLayer(gs, THREE.BackSide, caseOpts.tint, .02, caseOpts.spec), f2 = glassLayer(gs, THREE.FrontSide, caseOpts.tint, .04, caseOpts.spec); b2.renderOrder = 5; f2.renderOrder = 6; grp.add(b2, f2); } else grp.add(new THREE.Mesh(gs, caseOpts.mat()));
    return { group: grp, W: W1 }; };
  return { soloCase, board, keys: K, half: Math.max(W + ex, W + ez), halfX: W + ex, halfZ: W + ez, wide: !!L && !o.upright, upright: !!o.upright, room: !!o.room, grid: !!L, yTop: KH + (o.over || 0), yB, KH, pitch, env, light, makeEnv, dispose() { tex.forEach(t => t.dispose()); const seen = new Set(); board.traverse(m => { if (m.geometry && !seen.has(m.geometry)) { seen.add(m.geometry); m.geometry.dispose(); } if (m.material) m.material.dispose(); }); } }; }
const addParts = (grp, list, mat) => { if (!list || !list.length) return null; const m = new THREE.Mesh(merge(list), mat); grp.add(m); return m; };
const addShell = (grp, body, U, mats, o) => { const [back, shell] = clearShell(body, U, o); back.userData.noShadow = shell.userData.noShadow = true; grp.add(back, shell); mats.push(back.material, shell.material); };

// ---- 고양이 키: 윗면에 얼굴을 그리고(옆면까지 무늬가 이어져요), 귀는 진짜로 솟아요 ----
const CATS = [
  { base: '#f7a95e', ear: ['#f19447', '#f19447'], inner: '#ffc9b0', eye: '#3b2415', draw(x) { x.fillStyle = '#e8853a'; for (const [cx, w] of [[.5, .05], [.39, .04], [.61, .04]]) { x.beginPath(); x.roundRect((cx - w / 2), .02, w, .2, .02); x.fill(); } for (const sd of [-1, 1]) for (const y of [.5, .6]) { x.beginPath(); x.roundRect(sd < 0 ? -.02 : .86, y, .16, .035, .017); x.fill(); } x.fillStyle = '#fff3e4'; x.beginPath(); x.ellipse(.5, .74, .2, .15, 0, 0, TAU); x.fill(); } },
  { base: '#fff8f0', ear: ['#37302f', '#f09a4a'], inner: '#ffc9c0', eye: '#2b2022', draw(x) { x.fillStyle = '#37302f'; x.beginPath(); x.moveTo(-.02, -.02); x.lineTo(.46, -.02); x.bezierCurveTo(.5, .2, .4, .44, .2, .5); x.bezierCurveTo(.1, .54, .03, .5, -.02, .46); x.fill(); x.fillStyle = '#f09a4a'; x.beginPath(); x.moveTo(1.02, -.02); x.lineTo(.56, -.02); x.bezierCurveTo(.52, .18, .62, .4, .8, .47); x.bezierCurveTo(.9, .51, .97, .5, 1.02, .42); x.fill(); } },
  { base: '#38333a', ear: ['#38333a', '#38333a'], inner: '#f6b3bf', eye: '#2b2022', lightEye: '#c8e27a', draw(x) { x.fillStyle = '#fffaf4'; x.beginPath(); x.moveTo(.5, .36); x.bezierCurveTo(.56, .5, .78, .62, .8, 1.04); x.lineTo(.2, 1.04); x.bezierCurveTo(.22, .62, .44, .5, .5, .36); x.fill(); } },
  { base: '#f8ecdc', ear: ['#9a7258', '#9a7258'], inner: '#e9b7a8', eye: '#20304f', lightEye: '#7fb6ea', draw(x) { const g = x.createRadialGradient(.5, .62, .02, .5, .62, .36); g.addColorStop(0, 'rgba(136,98,74,.95)'); g.addColorStop(.62, 'rgba(150,110,86,.62)'); g.addColorStop(1, 'rgba(160,120,96,0)'); x.fillStyle = g; x.fillRect(0, 0, 1, 1); } },
];
function catTex(c) { const n = 1024, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'); x.scale(n, n); x.fillStyle = c.base; x.fillRect(0, 0, 1, 1); c.draw(x);
  const dark = c.base === '#38333a'; // 볼, 눈, 코, 입
  x.fillStyle = 'rgba(255,140,150,.5)'; for (const sd of [-1, 1]) { x.beginPath(); x.ellipse(.5 + sd * .29, .7, .08, .052, 0, 0, TAU); x.fill(); }
  for (const sd of [-1, 1]) { const ex = .5 + sd * .19, ey = .57; if (c.lightEye) { x.fillStyle = c.lightEye; x.beginPath(); x.ellipse(ex, ey, .068, .074, 0, 0, TAU); x.fill(); } x.fillStyle = c.eye; x.beginPath(); x.ellipse(ex, ey, c.lightEye ? .042 : .056, c.lightEye ? .058 : .064, 0, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(ex - .018, ey - .024, .02, 0, TAU); x.arc(ex + .018, ey + .018, .009, 0, TAU); x.fill(); }
  x.fillStyle = '#f07f92'; x.beginPath(); x.moveTo(.47, .645); x.lineTo(.53, .645); x.quadraticCurveTo(.53, .66, .5, .685); x.quadraticCurveTo(.47, .66, .47, .645); x.fill();
  x.strokeStyle = '#4a2f2f'; x.lineWidth = .009; x.lineCap = 'round'; x.beginPath(); x.moveTo(.5, .685); x.quadraticCurveTo(.5, .735, .45, .72); x.moveTo(.5, .685); x.quadraticCurveTo(.5, .735, .55, .72); x.stroke();
  x.strokeStyle = dark ? 'rgba(255,255,255,.6)' : 'rgba(90,60,50,.45)'; x.lineWidth = .006; for (const sd of [-1, 1]) for (const k of [-1, 0, 1]) { x.beginPath(); x.moveTo(.5 + sd * .27, .7 + k * .014); x.lineTo(.5 + sd * .4, .69 + k * .04); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; }
function catEars(y0, c) { const out = []; for (const sd of [-1, 1]) { const P = [[.13, -.37], [.27, -.375], [.385, -.39], [.38, -.25], [.37, -.13], [.24, -.25]].map(([a, b]) => [a * sd, b]), m = [(P[0][0] + P[1][0] + P[2][0]) / 3, (P[0][1] + P[1][1] + P[2][1]) / 3], Q = P.map(([a, b]) => [m[0] + (a - m[0]) * .55, m[1] + (b - m[1]) * .55]);
    out.push(solid(cab(outline(P), { H: .11, e: .75, nr: 16, nt: 60, y0 }), c.ear[sd < 0 ? 0 : 1]), solid(cab(outline(Q), { H: .035, e: .7, nr: 10, nt: 40, y0: y0 + .085 }), c.inner)); } return out; }

// ---- 음식 키링: 맑은 케이스에 키 네 개를 일렬로, 위에 미니어처 음식을 입체로 얹어요 ----
const bump = (g, f) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const d = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, p.getX(i) + n.getX(i) * d, p.getY(i) + n.getY(i) * d, p.getZ(i) + n.getZ(i) * d); } g.computeVertexNormals(); return g; };
const toasted = (g, a, b, c, y0, y1) => paint(g, (x, y, z) => { const t = sstep(y0, y1, y), n = fbm(x * 7 + 3, z * 7 + y * 5, 3); return C(a).lerp(C(b), sstep(.1, .62, t + (n - .5) * .3)).lerp(C(c), sstep(.62, 1, t + (n - .5) * .35)); });
// 음식은 [무광 부분, 윤기 부분] 두 묶음으로 돌려줘요. 표면은 실제로 울퉁불퉁하게 밀어서 빛이 부스러기마다 맺혀요
const ridged = (x, y, z, f) => 1 - Math.abs(fbm(x * f, z * f + y * f * 1.3, 3) * 2 - 1);
function foodBurger(y) { const a = [], b = [], r = rng(5), crumb = (x, py, z) => (fbm(x * 40, z * 40 + py * 40, 2) - .5) * .004; const bot = bump(ball(.33, 1, .34, 1, 64, 28), crumb); bot.translate(0, y + .07, 0); a.push(toasted(bot, '#f2d6a2', '#e4ab62', '#c9843f', y, y + .16));
  const pat = bump(ball(.34, 1, .18, 1, 96, 24), (x, py, z) => (ridged(x, py, z, 16) - .5) * .05 + (fbm(x * 50, z * 50, 2) - .5) * .012); pat.translate(0, y + .17, 0); a.push(paint(pat, (x, py, z) => C('#3c1f12').lerp(C('#7a4526'), sstep(.3, .75, fbm(x * 22, z * 22, 3)))));
  const ch = cab(outline([[-.31, -.3], [.31, -.3], [.31, .3], [-.31, .3]]), { H: .03, e: .6, y0: y + .205, nr: 14, nt: 90 }); { const P = ch.attributes.position; for (let i = 0; i < P.count; i++) { const q = Math.max(Math.abs(P.getX(i)), Math.abs(P.getZ(i))), c = Math.hypot(P.getX(i), P.getZ(i)); P.setY(i, P.getY(i) - sstep(.2, .46, c) * .09 - sstep(.27, .32, q) * .02); } ch.computeVertexNormals(); } b.push(solid(ch, '#f9b93a'));
  const tom = ball(.3, 1, .08, 1, 48, 12); tom.translate(.02, y + .25, -.01); b.push(paint(tom, (x, py, z) => C('#b52a24').lerp(C('#e2553f'), sstep(.1, .3, Math.hypot(x, z)))));
  const le = ball(.375, 1, .06, 1, 160, 16), P = le.attributes.position; for (let i = 0; i < P.count; i++) { const an = Math.atan2(P.getZ(i), P.getX(i)), rr = Math.hypot(P.getX(i), P.getZ(i)) / .375, w = rr * rr * rr; P.setY(i, P.getY(i) + w * (.05 * Math.sin(an * 9) + .03 * Math.sin(an * 21 + 1) + .014 * Math.sin(an * 47))); const k = 1 + w * (.05 * Math.sin(an * 13 + 2) + .025 * Math.sin(an * 31)); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } le.computeVertexNormals(); le.translate(0, y + .285, 0); a.push(paint(le, (x, py, z) => C('#b9d86a').lerp(C('#4f9a2e'), sstep(.18, .4, Math.hypot(x, z) + (fbm(x * 18, z * 18, 2) - .5) * .12))));
  const top = ball(.345, 1, .64, 1, 80, 40); top.translate(0, y + .3, 0); const K = top.attributes.position; for (let i = 0; i < K.count; i++) if (K.getY(i) < y + .29) K.setY(i, y + .29); bump(top, crumb); b.push(toasted(top, '#f7dcab', '#e39a47', '#b4641f', y + .3, y + .52));
  for (let i = 0; i < 34; i++) { const an = r() * TAU, q = Math.sqrt(r()) * .82, n = new V3(Math.cos(an) * q, Math.sqrt(1 - q * q), Math.sin(an) * q), s = ball(.021, 1, .5, 1.65, 12, 8); s.rotateY(r() * 3); s.translate(n.x * .345, y + .3 + n.y * .222, n.z * .345); b.push(paint(s, () => C('#fff0cf').lerp(C('#e9cf9c'), r() * .6))); } return [a, b]; }
function foodChicken(y) { const g = ball(.3, 1.24, .74, .88, 160, 96); bump(g, (x, py, z) => (ridged(x, py, z, 11) - .55) * .05 + (ridged(x + 3, py, z, 27) - .5) * .028 + (fbm(x * 70, z * 70 + py * 70, 2) - .5) * .01); paint(g, (x, py, z) => { const n = ridged(x, py, z, 11) * .6 + fbm(x * 30, z * 30 + py * 30, 2) * .4; return C('#6e350f').lerp(C('#b8691f'), sstep(.3, .6, n)).lerp(C('#efb04e'), sstep(.6, .9, n)); }); g.rotateY(.5); g.translate(-.05, y + .2, .02); const out = [g], r = rng(9); for (let i = 0; i < 70; i++) { const an = r() * TAU, q = r() * .9, c = ball(.012 + r() * .016, 1, .8, 1.2, 8, 6); c.translate(-.05 + Math.cos(an) * q * .36, y + .2 + Math.sqrt(1 - q * q) * .21, .02 + Math.sin(an) * q * .26); out.push(paint(c, () => C('#c9812c').lerp(C('#f0bb5e'), r()))); } const bone = ball(.072, 2.4, .85, .85, 28, 16); bone.rotateY(.5); bone.translate(.3, y + .17, -.14); const k1 = ball(.07, 1, 1, 1, 18, 12); k1.translate(.46, y + .17, -.25); const k2 = ball(.06, 1, 1, 1, 18, 12); k2.translate(.42, y + .19, -.3); return [out, [solid(bone, '#efe2c8'), solid(k1, '#efe2c8'), solid(k2, '#efe2c8')]]; }
function foodToast(y) { const O = outline([[-.33, -.25], [-.24, -.36], [0, -.37], [.24, -.36], [.33, -.25], [.3, -.05], [.27, .3], [.2, .34], [-.2, .34], [-.27, .3], [-.3, -.05]]), s = cab(O, { H: .15, e: .4, nr: 44, nt: 220, y0: y, disp: (x, z) => .012 * (fbm(x * 22, z * 22, 3) - .5) - .012 * sstep(.62, .78, fbm(x * 34 + 4, z * 34, 2)) }); paint(s, (x, py, z) => { const n = fbm(x * 8, z * 8, 3), p = sstep(.6, .76, fbm(x * 34 + 4, z * 34, 2)), e = sstep(.215, .325, Math.max(Math.abs(x), Math.abs(z + .02) * .92)); return C('#f6dfb0').lerp(C('#d9954a'), sstep(.32, .72, n)).lerp(C('#8d5426'), p * .35).lerp(C('#8a4e20'), e); }); const b = cab(outline([[-.13, -.11], [.13, -.1], [.12, .1], [-.11, .11]]), { H: .075, e: .45, y0: y + .14, nr: 14, nt: 70 }); b.rotateY(.5); const m = cab(outline([[-.2, -.13], [0, -.19], [.2, -.1], [.18, .1], [.02, .18], [-.2, .12]]), { H: .012, e: .4, y0: y + .143, nr: 12, nt: 70 }); return [[s], [solid(m, '#f3c552'), solid(b, '#ffe08a')]]; }
function foodEgg(y) { const O = outline([[-.34, -.1], [-.2, -.31], [.05, -.33], [.3, -.22], [.36, .04], [.24, .28], [0, .31], [-.26, .24]]), w = cab(O, { H: .06, e: .5, nr: 36, nt: 240, y0: y, disp: (x, z) => .012 * (fbm(x * 9, z * 9, 3) - .5) }); paint(w, (x, py, z) => { const th = Math.atan2(z - O.cz, x - O.cx), e = sstep(.8, 1, Math.hypot(x - O.cx, z - O.cz) / O.R(th) + (fbm(x * 26, z * 26, 2) - .5) * .25); return C('#fffaf0').lerp(C('#c98a4a'), e * .85); }); const k = ball(.15, 1, .66, 1, 56, 30); k.translate(.02, y + .06, -.01); paint(k, (x, py, z) => C('#f79a1c').lerp(C('#ffc94e'), sstep(.04, .14, Math.hypot(x - .02, z + .01)))); return [[], [w, k]]; }
// ---- 키가 많은 판: 판 전체를 그림 한 장에 그려서 키마다 자기 자리를 입혀요(가로로 눕혀서 놀아요) ----
function boardKit(name, mine) { const B0 = BOARDS[name], B = mine ? Object.assign({}, B0, { case: mine.case, plate: mine.plate || B0.plate, base: B0.base.map((c, i) => mine.keys[i] || '#fff7fb') }) : B0, L = layoutRows(B.rows), KH = .5, pitch = 1.055, Hx = L.cols * pitch / 2, Hz = L.rows * pitch / 2, RISE = .1, WT = .41;
  const tex = new THREE.TextureLoader().load(`img/keycap/${name}.png`, () => dispatchEvent(new Event('kc-tex'))); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false; tex.anisotropy = 8;
  const hb = atob(B.height.data), hW = B.height.w, hH = B.height.h, hAt = (u, v) => hb.charCodeAt(Math.min(hH - 1, Math.max(0, v * hH | 0)) * hW + Math.min(hW - 1, Math.max(0, u * hW | 0))) / 255;
  // 그림 모양대로 부풀린 판: 가장자리는 키 윗면에 묻히고 가운데로 갈수록 솟아요. 윤곽은 그림의 투명 경계로 또렷하게 잘려요
  const raised = (cx, cz, ex, ez) => { const st = pitch / B.height.perUnit, ax = .36 + ex, az = .36 + ez, nx = Math.ceil(2 * ax / st) + 1, nz = Math.ceil(2 * az / st) + 1, id = new Int32Array(nx * nz).fill(-1), pos = [], uv = [], idx = [], hs = new Float32Array(nx * nz), U = x => (cx + x + Hx) / (2 * Hx), W = z => (cz + z + Hz) / (2 * Hz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) hs[j * nx + i] = hAt(U(-ax + i * st), W(-az + j * st));
    const vert = (i, j) => { const q = j * nx + i; if (id[q] >= 0) return id[q]; const x = -ax + i * st, z = -az + j * st, r = Math.min(1, Math.max(Math.abs(x) - ex, Math.abs(z) - ez, 0) / WT), t = 1 - r * r; id[q] = pos.length / 3; pos.push(x, KH + .02 * t * t - .006 + RISE * hs[q], z); uv.push(U(x), W(z)); return id[q]; };
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = j * nx + i; if (hs[q] + hs[q + 1] + hs[q + nx] + hs[q + nx + 1] <= 0) continue; const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1); idx.push(a, d, b, b, d, c); }
    if (!idx.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  return assemble({ layout: L, pitch, travel: .17, over: .1 + RISE, keyOpts: { KH, w0: .49, wt: WT, edge: .085, dish: -.02, colA: '#ffffff', colB: B.keyLow, rb: .17, rt: .14, foot: .04, cap: true },
    caseOpts: { color: B.case, plate: B.plate, yL: .22, foot: .22, lipW: .17, rO: .42, lip: .1, flare: .03, shadow: .24, mat: () => phys({ roughness: .24, clearcoat: 1, clearcoatRoughness: .08 }) },
    env: { sky: B.sky, floor: B.floor, boxes: BRIGHT(1) }, light: { dir: [-4.6, 6.8, -3.4], key: 1.12, fill: .42, hemi: ['#fff6ee', B.hemi, .16], env: .68, shadow: .5 },
    decor(board, hx, hz, yL) { const m = hook(phys({ roughness: .22 }), newU(9, 10), [.05, .1]); if (name === 'pink') { const t = new THREE.Mesh(solid(new THREE.TorusGeometry(.2, .05, 16, 44), B.case), m); t.position.set(0, yL - .1, -hz - .12); board.add(t); } else { const list = []; for (let i = 0; i <= 16; i++) { const a = i / 16, b = ball(.075, 1, 1, 1, 14, 10); b.translate((a - .5) * 1.5, yL - .12 + Math.sin(a * Math.PI) * .13, -hz - .02 - Math.sin(a * Math.PI) * .23); list.push(solid(b, i % 2 ? '#39a84e' : '#7bd05a')); } board.add(new THREE.Mesh(merge(list), m)); } },
    makeKey(grp, body, U, i, mats, own, cx, cz) { own(tex); const c = L.cells[i], ex = (c.w - 1) * pitch / 2, ez = (c.h - 1) * pitch / 2, m = hook(phys({ color: B.base[i], roughness: .3, clearcoat: .85, clearcoatRoughness: .12 }), U, [.08, .1]); grp.add(new THREE.Mesh(body, m)); mats.push(m);
      const g = mine ? null : raised(cx, cz, ex, ez); if (g) { const a = hook(phys({ map: tex, alphaTest: .5, vertexColors: false, roughness: .36, clearcoat: .7, clearcoatRoughness: .22 }), U, [.06, .08]); grp.add(new THREE.Mesh(g, a)); mats.push(a); } } }); }
const KITS = {
  keycap() { // 과일: 크림색 레진 키 + 분홍 케이스, 위에 도톰한 과일 한 방울씩
    const KH = .46, y0 = KH - .022, art = [strawberry(y0), peach(y0), lemon(y0), grapes(y0)]; let fuzz = null, pore = null;
    return assemble({ travel: .2, over: .24, keyOpts: { KH, wt: .372, edge: .055, dish: .022, colA: '#f8efdb', colB: '#d6c09f', rb: .115, rt: .1, cap: true },
      caseOpts: { color: '#f29dba', plate: '#7a2c47', yL: .2, foot: .2, lipW: .2, rO: .46, lip: .1, flare: .02, shadow: .24, mat: () => phys({ roughness: .18, clearcoat: 1, clearcoatRoughness: .04 }) },
      env: { sky: '#d6cdc4', floor: '#cdbba6', boxes: BRIGHT(1) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.75, fill: .72, hemi: ['#fff8f2', '#f0dcc8', .2], env: .95, shadow: .62 },
      makeKey(grp, body, U, i, mats, own) { const m = hook(phys({ roughness: .26, clearcoat: 1, clearcoatRoughness: .06, map: own(aoTex(art[i].ao)) }), U, [.04, .08]); grp.add(new THREE.Mesh(body, m)); mats.push(m); const a = art[i];
        const gl = hook(phys({ roughness: .16, clearcoatRoughness: .03 }), U, [.07, .28], 0, 1.08); addParts(grp, a.gloss, gl); mats.push(gl);
        if (a.satin) { fuzz = fuzz || grainTex('fuzz'); own(fuzz); fuzz.repeat.set(1.6, 1.6); const s = hook(phys({ roughness: .42, specularIntensity: .6, clearcoat: .85, clearcoatRoughness: .12, sheen: .7, sheenColor: C('#ffd9cc'), sheenRoughness: .55, normalMap: fuzz, normalScale: new THREE.Vector2(.5, .5), clearcoatNormalMap: fuzz, clearcoatNormalScale: new THREE.Vector2(.28, .28) }), U, [.08, .26], 0, 1.08); addParts(grp, a.satin, s); mats.push(s); }
        if (a.pore) { pore = pore || grainTex('pore'); own(pore); const s = hook(phys({ roughness: .24, specularIntensity: .45, clearcoat: .8, clearcoatRoughness: .08, normalMap: pore, normalScale: new THREE.Vector2(.42, .42), clearcoatNormalMap: pore, clearcoatNormalScale: new THREE.Vector2(.2, .2) }), U, [.16, .22], 0, 1.3); addParts(grp, a.pore, s); mats.push(s); } } }); },
  'keycap-sakura'() { // 벚꽃: 분홍빛 맑은 레진 속에 꽃이 잠겨 있어요
    const KH = .5, yf = .22, flowers = [sakura(yf, 11, 1.04), sakura(yf, 23, .98), sakura(yf, 37, 1.02), sakura(yf, 53, 1)];
    return assemble({ travel: .13, keyOpts: { KH, wt: .372, edge: .06, dish: .014, colA: '#ffeef2', colB: '#ff7ca2', radial: .6, rb: .12, rt: .1 },
      caseOpts: { color: '#fcf8f6', plate: '#fac0cf', yL: .2, foot: .2, lipW: .17, rO: .34, lip: .09, flare: .012, shadow: .22, mat: () => phys({ roughness: .22, clearcoat: 1, clearcoatRoughness: .07 }) },
      env: { sky: '#d9c8c8', floor: '#b89c9f', boxes: BRIGHT(2.4, 9) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.35, hemi: ['#fff6f4', '#f4d5da', .2], env: .78, shadow: .35 },
      makeKey(grp, body, U, i, mats) { const pm = hook(new THREE.MeshPhysicalMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .48, sheen: .4, sheenColor: C('#ffe6ee'), sheenRoughness: .5 }), U, [.14, .06]); addParts(grp, flowers[i].petal, pm); mats.push(pm); const gl = hook(phys({ roughness: .3, clearcoat: .3 }), U, [.2, 0]); addParts(grp, flowers[i].gloss, gl); mats.push(gl);
        addShell(grp, body, U, mats, { thickness: .07, vertexColors: true, backGlow: .75, rim: .5, ior: 1.52 }); } }); },
  'keycap-paw'() { // 고양이 발바닥: 뽀얀 민트 떡 같은 키 + 분홍 젤 패드
    const KH = .46, y0 = KH + .004, P = [paw(y0), paw(y0), paw(y0), paw(y0)];
    return assemble({ travel: .2, over: .12, keyOpts: { KH, w0: .49, wt: .42, edge: .075, dish: -.018, colA: '#c6e8c8', colB: '#8fc99d', rb: .15, rt: .13, foot: .04, cap: true },
      caseOpts: { color: '#b4e0bc', plate: '#3f8a5a', yL: .22, foot: .22, lipW: .26, rO: .5, lip: .13, flare: .03, shadow: .24, mat: () => phys({ roughness: .22, clearcoat: 1, clearcoatRoughness: .07 }) },
      env: { sky: '#cfd9cc', floor: '#9fb6a2', boxes: BRIGHT(1) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.65, hemi: ['#f8fff4', '#c6e9cc', .18], env: .95, shadow: .5 },
      makeKey(grp, body, U, i, mats) { const m = hook(phys({ roughness: .3, clearcoat: .9, clearcoatRoughness: .1 }), U, [.1, .28]); grp.add(new THREE.Mesh(body, m)); mats.push(m); const g = hook(phys({ roughness: .17, clearcoat: 1, clearcoatRoughness: .06 }), U, [.14, .36]); addParts(grp, P[i].gel, g); /* 젤 테두리는 더 반들반들, 가장자리로 빛이 새게 */ mats.push(g); const gl = hook(phys({ roughness: .15, clearcoatRoughness: .03 }), U, [.1, .3]); addParts(grp, P[i].gloss, gl); mats.push(gl); } }); },
  'keycap-pawkey'() { // 발바닥 키링: 반투명 파스텔 키(라벤더·분홍·하늘·민트) 4개가 한 줄, 복숭아빛 발바닥, 맑은 케이스 아래로 무지개 불빛이 번져요
    const KH = .46, y0 = KH + .004, COL = ['#c9b8ff', '#ffaecb', '#9fcbff', '#a8f0c8'], P = [0, 1, 2, 3].map(() => paw(y0)), pc = C('#ffc7ad'), pl = C('#ffe0cf'), ph = C('#ffb193');
    P.forEach((a, i) => { a.gloss.forEach(g => paint(g, (x, y, z) => ph.clone().lerp(pc, .6).lerp(pl, sstep(.02, .14, y - y0)))); const k = C(COL[i]), kw = C('#ffffff').lerp(k, .35); a.gel.forEach(g => paint(g, () => kw)); });
    return assemble({ layout: { cells: [0, 1, 2, 3].map(x => ({ x, z: 0, w: 1, h: 1 })), cols: 4, rows: 1 }, travel: .2, over: .12, keyOpts: { KH, w0: .49, wt: .42, edge: .075, dish: -.018, colA: '#ffffff', colB: '#f2eefc', rb: .15, rt: .13, foot: .04, cap: true },
      caseOpts: { glass: true, tint: '#dcd6ff', spec: 2.4, color: '#f4f2ff', plate: '#f4f2ff', yL: .22, foot: .2, lipW: .14, rO: .3, lip: .08, flare: .01, shadow: .12 },
      env: { sky: '#6d6890', floor: '#4f4b6e', boxes: BRIGHT(1.5, 2.4) }, light: { dir: [-3.6, 6.4, -2.6], key: 1.15, fill: .55, hemi: ['#f4f0ff', '#b9b0e6', .22], env: .8, shadow: .45 },
      decor(board, hx, hz, yL) { const m = hook(phys({ roughness: .2, metalness: .95, clearcoat: .4, color: '#9a9aa8' }), newU(9, 10), [0, 0]), list = []; for (let i = 0; i < 3; i++) { const t = new THREE.TorusGeometry(.12, .03, 12, 32); if (i % 2) t.rotateX(Math.PI / 2); else t.rotateY(Math.PI / 2); t.translate(-hx - .1 - i * .19, yL - .05, 0); list.push(solid(t, '#c9c9d6')); } board.add(new THREE.Mesh(merge(list), m));
        // 바닥에 번지는 무지개 불빛(키 색 그대로)
        // 불빛 그림(흰색 + 가운데서 바깥으로 옅어지는 투명도)을 숫자로 직접 만들어요. 전에는 그림판의 반투명 그라데이션을 썼는데, 아이폰(웹킷)이 옅은 곳의 색을 깨뜨려서 불빛에 색 점이 지글거렸어요(사용자 11/11 '누를 때마다 밑에가 난리'). 모양과 밝기는 그대로예요
        const N = 64, px = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(i + .5 - N / 2, j + .5 - N / 2) / (N / 2), a = d < .45 ? 1 - d / .45 * .65 : d < 1 ? .35 * (1 - (d - .45) / .55) : 0, o = (j * N + i) * 4; px[o] = px[o + 1] = px[o + 2] = 255; px[o + 3] = Math.round(255 * a); }
        const tx = new THREE.DataTexture(px, N, N, THREE.RGBAFormat); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
        COL.forEach((col, i) => { const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: tx, color: C(col).multiplyScalar(.95), transparent: false, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); sp.rotation.x = -Math.PI / 2; sp.position.set((i - 1.5) * 1.055, -.42, .15); sp.renderOrder = -.5; /* 바닥(-1) 바로 다음, 케이스보다 먼저 그려요: 바닥과 1mm 차이라 폰에서 깊이가 겹쳐 누를 때마다 지글거렸어요(사용자 11/12) */ sp.userData.noShadow = true; board.add(sp); }); },
      makeKey(grp, body, U, i, mats) { const k = C(COL[i]); const m = hook(phys({ color: k, vertexColors: false, roughness: .5, clearcoat: .55, clearcoatRoughness: .3, emissive: k, emissiveIntensity: .42, transmission: .25, thickness: .4 }), U, [.2, .3], .35, 1.05); grp.add(new THREE.Mesh(body, m)); mats.push(m); /* 서리 낀 반투명 키 속에서 불빛이 퍼져요 */
        const g = hook(phys({ roughness: .3, clearcoat: .7, clearcoatRoughness: .12 }), U, [.12, .3]); addParts(grp, P[i].gel, g); mats.push(g); const gl = hook(phys({ roughness: .2, clearcoat: .9, clearcoatRoughness: .06 }), U, [.1, .3]); addParts(grp, P[i].gloss, gl); mats.push(gl); } }); },
  'keycap-ice'() { // 얼음 키캡: 거의 무색으로 맑은 얼음. 가운데는 얼면서 뿌옇게 갇힌 공기, 속엔 반짝이는 금과 기포, 겉엔 녹은 물방울이 맺혀요
    const KH = .5, r = rng(77), jag = (cx, cy, cz, R, n) => { const pts = []; for (let k = 0; k < n; k++) { const a = k / n * TAU, rr = R * (.45 + r() * .7); pts.push(new THREE.Vector2(Math.cos(a) * rr, Math.sin(a) * rr)); } const g = new THREE.ShapeGeometry(new THREE.Shape(pts)); g.rotateX(-Math.PI / 2 + (r() - .5) * 1.6); g.rotateY(r() * TAU); g.rotateZ((r() - .5) * 1.2); g.translate(cx, cy, cz); return g; };
    const parts = [0, 1, 2, 3].map(() => { const bub = [], crack = [], drop = [];
      for (let k = 0; k < 30; k++) { const rad = .006 + Math.pow(r(), 2.6) * .028, g = new THREE.SphereGeometry(rad, 10, 8); g.translate((r() - .5) * .6, .08 + r() * .32, (r() - .5) * .6); bub.push(solid(g, '#ffffff')); }
      for (let k = 0; k < 3; k++) crack.push(solid(jag((r() - .5) * .44, .12 + r() * .26, (r() - .5) * .44, .035 + r() * .06, 11), '#dcebf5'));
      const fog = []; for (let q = 0; q < 140; q++) { const g = (n) => (r() + r() + r() - 1.5) * n, rad = .0035 + r() * .006, s2 = new THREE.SphereGeometry(rad, 6, 4); s2.translate(g(.2), .26 + g(.07), g(.2)); fog.push(solid(s2, '#ffffff')); } /* 얼면서 가운데에 갇힌 아주 작은 공기 방울들이 뿌옇게 보여요 */
      for (let k = 0; k < 7; k++) { const rad = .012 + r() * .022, g = new THREE.SphereGeometry(rad, 12, 8); g.scale(1, .55, 1); g.translate((r() - .5) * .62, KH + .004, (r() - .5) * .62); drop.push(solid(g, '#ffffff')); }
      return { bub: merge(bub), crack: merge(crack), core: merge(fog), drop: merge(drop) }; });
    return assemble({ travel: .13, keyOpts: { KH, wt: .372, edge: .075, dish: .006, colA: '#ffffff', colB: '#e2f1fb', radial: .6, rb: .13, rt: .11 },
      caseOpts: { glass: true, tint: '#dfeef7', spec: 2.4, color: '#f2f9fd', plate: '#f2f9fd', yL: .2, foot: .2, lipW: .17, rO: .34, lip: .09, flare: .012, shadow: .16 },
      env: { sky: '#8fb0c8', floor: '#5f7f99', boxes: BRIGHT(2.6, 9) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.35, fill: .75, hemi: ['#f4fbff', '#cfe4f2', .2], env: 1.05, shadow: .3 },
      makeKey(grp, body, U, i, mats) { const P = parts[i];
        const cm = hook(phys({ color: '#ffffff', roughness: .5, clearcoat: 0 }), U, [0, 0]); grp.add(new THREE.Mesh(P.core, cm)); mats.push(cm); /* 뿌연 가운데 */
        const km = hook(phys({ roughness: .05, metalness: .85, specularIntensity: 1, envMapIntensity: 2 }), U, [0, 0]); grp.add(new THREE.Mesh(P.crack, km)); mats.push(km); /* 반짝이는 금 */
        const bm = hook(phys({ color: '#d6eaf8', roughness: 0, metalness: .55, specularIntensity: 1, envMapIntensity: 1.8 }), U, [0, 0]); grp.add(new THREE.Mesh(P.bub, bm)); mats.push(bm);
        addShell(grp, body, U, mats, { thickness: .05, vertexColors: true, backGlow: .9, rim: .8, ior: 1.31 });
        const dm = hook(phys({ roughness: 0, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: .4, specularIntensity: 1, envMapIntensity: 2.2 }), U, [0, 0]); grp.add(new THREE.Mesh(P.drop, dm)); mats.push(dm); /* 녹아 맺힌 물방울 */ } }); },
  'keycap-cat'() { // 고양이: 네 마리 얼굴 키 + 뽀얀 아이보리 케이스
    const KH = .46, y0 = KH - .012;
    return assemble({ travel: .17, over: .14, keyOpts: { KH, w0: .49, wt: .42, edge: .075, dish: -.012, colA: '#ffffff', colB: '#e9dfd8', rb: .15, rt: .12, foot: .04, cap: true },
      caseOpts: { color: '#fbf5ee', plate: '#d9c8bb', yL: .22, foot: .22, lipW: .22, rO: .46, lip: .12, flare: .03, shadow: .22, mat: () => phys({ roughness: .24, clearcoat: 1, clearcoatRoughness: .08 }) },
      env: { sky: '#e6d9d6', floor: '#d6bfc0', boxes: BRIGHT(1) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.5, fill: .7, hemi: ['#fffaf6', '#f6dfe0', .24], env: .9, shadow: .45 },
      makeKey(grp, body, U, i, mats, own) { const c = CATS[i], g = body.clone(), P = g.attributes.position, N = g.attributes.normal, V = g.attributes.uv; for (let k = 0; k < P.count; k++) { const h = KH - P.getY(k); V.setXY(k, V.getX(k) + N.getX(k) * h * .28, V.getY(k) + N.getZ(k) * h * .28); }
        const m = hook(phys({ roughness: .3, clearcoat: .85, clearcoatRoughness: .12, map: own(catTex(c)) }), U, [.08, .1]); grp.add(new THREE.Mesh(g, m)); mats.push(m); const e = hook(phys({ roughness: .3, clearcoat: .85, clearcoatRoughness: .12 }), U, [.08, .1]); addParts(grp, catEars(y0, c), e); mats.push(e); } }); },
  'keycap-food'() { // 음식 키링: 맑은 케이스 + 버터색 키, 위에 버거·치킨·토스트·달걀
    const KH = .42, y0 = KH - .02, art = [foodBurger(y0), foodChicken(y0), foodToast(y0), foodEgg(y0)];
    return assemble({ layout: { cells: [0, 1, 2, 3].map(z => ({ x: 0, z, w: 1, h: 1 })), cols: 1, rows: 4 }, upright: true, travel: .17, over: .62, keyOpts: { KH, wt: .385, edge: .07, dish: .006, colA: '#fbe7ae', colB: '#e2bd72', rb: .13, rt: .11, foot: .04, cap: true },
      caseOpts: { glass: true, tint: '#e5d8bd', spec: 2.2, color: '#f8f1e0', plate: '#f8f1e0', yL: .24, foot: .16, lipW: .15, rO: .3, lip: .08, flare: .01, shadow: .1 },
      env: { sky: '#d9cdb8', floor: '#b9a789', boxes: BRIGHT(1.5, 2.2) }, light: { dir: [-3.6, 6.4, -2.6], key: 1.25, fill: .5, hemi: ['#fff6ea', '#e6d2ae', .2], env: .78, shadow: .5 },
      decor(board, hx, hz, yL) { const m = hook(phys({ roughness: .22, metalness: .9, clearcoat: .4 }), newU(9, 10), [0, 0]), list = []; for (let i = 0; i < 3; i++) { const t = new THREE.TorusGeometry(.13, .036, 12, 32); if (i % 2) t.rotateY(Math.PI / 2); else t.rotateX(Math.PI / 2); t.translate(0, yL + .02, -hz - .08 - i * .2); list.push(solid(t, '#e3b44a')); } board.add(new THREE.Mesh(merge(list), m)); },
      makeKey(grp, body, U, i, mats) { const m = hook(phys({ roughness: .3, clearcoat: .9, clearcoatRoughness: .1 }), U, [.14, .1]); grp.add(new THREE.Mesh(body, m)); mats.push(m); const f = hook(phys({ roughness: .62, clearcoat: .22, clearcoatRoughness: .45 }), U, [.1, .08]); addParts(grp, art[i][0], f); mats.push(f); const w = hook(phys({ roughness: .24, clearcoat: 1, clearcoatRoughness: .06 }), U, [.12, .08]); addParts(grp, art[i][1], w); mats.push(w); } }); },
  'keycap-frog'() { return boardKit('frog'); },
  'keycap-pink'() { return boardKit('pink'); },
  'keycap-mine'() { /* 11/18 내 키보드 만들기: 분홍 키보드 모양에 그림 없이, 키마다 내가 고른 색. 칠하기를 켜고 누르면 그 키가 바뀌어요 */
    const D = { case: '#f7b8d2', plate: '#b9628a', keys: [] }; let S = D; try { const o = JSON.parse(localStorage.getItem('keycap-mine') || 'null'); if (o && typeof o.case === 'string' && Array.isArray(o.keys)) S = o; } catch (e) {}
    const k = boardKit('pink', S); k.onPress = i => { const c = window.__kcPaint; if (!c || !k.keys[i]) return; const m = k.keys[i].mats[0]; if (m && m.color) m.color.set(c); S.keys[i] = c; try { localStorage.setItem('keycap-mine', JSON.stringify(S)); } catch (e) {} dispatchEvent(new Event('kc-tex')); };
    k.mineSet = all => { k.keys.forEach((K, i) => { const m = K.mats[0]; if (m && m.color) m.color.set(all[i] || '#fff7fb'); }); dispatchEvent(new Event('kc-tex')); }; window.__kcMine = { kit: k, state: S }; return k; },
  'keycap-space'() { // 우주: 맑은 수지 속 은하 + 금빛 별·달·행성
    const KH = .52, yObj = .425, shapes = [starObj(yObj, .235), moonObj(yObj + .005), planetObj(yObj - .012), starObj(yObj, .175)], neb = nebulaTex(), glow = glowTex(), coreG = keyGeo({ KH: .375, w0: .468, wt: .362, edge: .05, dish: 0, rb: .115, rt: .09, S: 4, Cn: 6, dishN: 3 }), halo = [.42, .46, .42, .34], r = rng(21);
    paint(coreG, (x, y) => C('#ffffff').lerp(C('#4a389e'), 1 - sstep(.02, .3, y)));
    { const P = coreG.attributes.position, N = coreG.attributes.normal, UV = coreG.attributes.uv; for (let i = 0; i < P.count; i++) { const h = .375 - P.getY(i); UV.setXY(i, UV.getX(i) + N.getX(i) * h * .9, UV.getY(i) + N.getZ(i) * h * .9); } } // 옆벽에서 무늬가 세로로 늘어나지 않게 펴 줘요
    const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), g = x.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(.28, '#887'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const flare = (() => { const n = 96, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'lighter'; for (const [w, h] of [[n, 2.6], [2.6, n]]) { const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, '#fff'); g.addColorStop(.5, '#a86'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(n / 2 - w / 2, n / 2 - h / 2, w, h); } const g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, 14); g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, n, n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const sprinkle = (grp, mats, tex, n, size, y0, y1, spread) => { const p = new Float32Array(n * 3), kc = new Float32Array(n * 3); for (let k = 0; k < n; k++) { p[k * 3] = (r() - .5) * spread; p[k * 3 + 1] = y0 + r() * (y1 - y0); p[k * 3 + 2] = (r() - .5) * spread; const cc = r() > .35 ? C('#ffcb5e') : C('#d9e4ff'); kc[k * 3] = cc.r; kc[k * 3 + 1] = cc.g; kc[k * 3 + 2] = cc.b; } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); pg.setAttribute('color', new THREE.BufferAttribute(kc, 3)); const pm = new THREE.PointsMaterial({ size, map: tex, vertexColors: true, blending: THREE.AdditiveBlending, transparent: false, depthWrite: false, sizeAttenuation: true }), pts = new THREE.Points(pg, pm); pts.renderOrder = 1; grp.add(pts); mats.push(pm); };
    return assemble({ travel: .3, keyOpts: { KH, wt: .372, edge: .05, dish: .012, rb: .12, rt: .09 },
      caseOpts: { color: '#14152f', plate: '#07071a', yL: .24, foot: .2, lipW: .115, rO: .3, lip: .05, flare: .006, shadow: .34, mat: () => phys({ roughness: .26, clearcoat: 1, clearcoatRoughness: .08 }) },
      env: { sky: '#7f78a0', floor: '#4f4772', boxes: BRIGHT(1.5, 5) }, light: { dir: [-3.8, 6.2, -2.4], key: .75, hemi: ['#f4eeff', '#9e8fd8', .12], env: .75, shadow: .55 },
      makeKey(grp, body, U, i, mats, own) { own(neb); own(glow); own(dot); own(flare); const map = own(neb.clone()); map.needsUpdate = true; map.repeat.set(.92, .92); map.offset.set(.13 + i * .41, .21 + (i % 3) * .37); map.rotation = i * 1.3; const nm = new THREE.MeshBasicMaterial({ map, vertexColors: true }), core = new THREE.Mesh(coreG, nm); core.userData.noShadow = true; grp.add(core); mats.push(nm);
        const gm = hook(phys({ roughness: .2, specularIntensity: .5, clearcoat: .6, clearcoatRoughness: .05, envMapIntensity: .36 }), U, [.02, .12], .5, 1.1); addParts(grp, shapes[i], gm); mats.push(gm);
        const hm = new THREE.MeshBasicMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: false, depthWrite: false }), hl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), hm); hl.scale.setScalar(halo[i] * 2.1); hl.position.y = .378; hl.renderOrder = 1; hl.userData.noShadow = true; grp.add(hl); mats.push(hm);
        sprinkle(grp, mats, dot, 80, .034, .385, .47, .68); sprinkle(grp, mats, flare, 5, .11, .39, .46, .6); // 은하 안의 별가루: 깊이가 제각각이라 키를 누르면 시차가 생겨요
        addShell(grp, body, U, mats, { thickness: .05, backGlow: .6, rim: .25, ior: 1.5 }); } }); },
  'keycap-jelly'() { return jellyKit(); },
  'keycap-honey'() { return honeyKit(); },
  'keycap-full'() { return fullKit('plain'); }, 'keycap-full-wax'() { return fullKit('wax'); }, 'keycap-full-ice'() { return fullKit('ice'); }, 'keycap-full-jelly'() { return fullKit('jelly'); },
  'keycap-wax'() { return waxKit(); },
  'keycap-melon'() { return waxKit(true); },
  'keycap-lift'() { return liftKit(); },
  'keycap-calc'() { return calcKit(); },
  'keycap-calc-break'() { return calcKit(true); },
  'keycap-sand'() { return grainKit('#d8b77c', '#b08a52', '#c9a26c', '#7c5a34'); },
  'keycap-snow'() { return grainKit('#f6f9ff', '#c9d8ec', '#dfe8f4', '#8fa4bf'); },
  'keycap-jelly-big'() { return jellyKit(layoutRows([[1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]])); },
};
// 모래·눈 키: 키가 고운 알갱이 더미라 누른 자리가 푹 파이고 천천히 메워져요. 알갱이마다 색이 달라요
function grainKit(top, low, cas, plate) { const crumbs = [], pads = []; let shell = null; const KH = .5, g = grainTex('pore'), snow = top === '#f6f9ff'; g.repeat.set(5, 5); const sc = document.createElement('canvas'); sc.width = sc.height = 1024; { const x = sc.getContext('2d'), r = rng(3); x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 70000; i++) { const s = r(); x.fillStyle = snow ? (s < .96 ? `rgba(205,220,240,${.1 + r() * .25})` : 'rgba(255,255,255,1)') : s < .34 ? `rgba(255,246,226,${.4 + r() * .5})` : s < .72 ? `rgba(164,126,82,${.3 + r() * .4})` : s < .93 ? `rgba(110,82,56,${.3 + r() * .5})` : 'rgba(46,38,34,.75)'; const d = .8 + r() * 2.4; x.fillRect(r() * 1024, r() * 1024, d, d); } } const speck = new THREE.CanvasTexture(sc); speck.colorSpace = THREE.SRGBColorSpace; speck.wrapS = speck.wrapT = THREE.RepeatWrapping; speck.anisotropy = 8;
  const kit = assemble({ travel: .13, over: .08, keyOpts: { KH, w0: .49, wt: .43, edge: .06, dish: -.05, colA: top, colB: low, rb: .14, rt: .12, foot: .04, cap: true, S: 16, Cn: 10, dishN: 26 },
    caseOpts: { color: cas, plate, yL: .24, foot: .22, lipW: .22, rO: .46, lip: .12, flare: .03, shadow: .24, mat: () => phys({ roughness: .5, clearcoat: .3, clearcoatRoughness: .3 }) },
    env: { sky: '#d9d4cc', floor: '#bdb3a4', boxes: BRIGHT(.8) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.25, fill: .45, hemi: ['#fff8f0', '#e4ddd2', .2], env: .55, shadow: .6 },
    makeKey(grp, body, U, i, mats, own) { own(g); own(speck); const m = hook(new THREE.MeshPhysicalMaterial({ color: '#fff', map: speck, roughness: .96, metalness: 0, vertexColors: true, normalMap: g, normalScale: new THREE.Vector2(1.1, 1.1), sheen: .4, sheenRoughness: .8, sheenColor: C(top) }), U, [.04, .03]); if (!shell) { /* 깊이 파이도록 키 몸체 윗면을 뚫어 벽만 남겨요 */ const p = body.attributes.position, top = v => p.getY(v) > KH - .2 && Math.max(Math.abs(p.getX(v)), Math.abs(p.getZ(v))) < .41, id = body.index.array, keep = []; for (let n = 0; n < id.length; n += 3) if (!(top(id[n]) && top(id[n + 1]) && top(id[n + 2]))) keep.push(id[n], id[n + 1], id[n + 2]); shell = body.clone(); shell.setIndex(keep); /* 옆벽은 둘레를 따라 무늬를 펴서, 모래·눈 알갱이가 세로 줄로 늘어나 보이지 않게 해요 */ const sp = shell.attributes.position, su = shell.attributes.uv; for (let v = 0; v < sp.count; v++) { const x = sp.getX(v), z = sp.getZ(v), a = Math.atan2(z, x) / TAU + .5; su.setXY(v, 1.9 * (1 - Math.abs(2 * a - 1)), sp.getY(v) + .49 - Math.max(Math.abs(x), Math.abs(z))); } } grp.add(new THREE.Mesh(shell, m)); mats.push(m);
      // 키 윗면은 작은 모래판이에요: 칸마다 높이를 기억해서 파이고 쌓여요
      const N = 64, gm = new THREE.PlaneGeometry(.94, .94, N, N).rotateX(-Math.PI / 2), P = gm.attributes.position, base = new Float32Array(P.count), H = new Float32Array(P.count), lim = new Float32Array(P.count); for (let v = 0; v < P.count; v++) { const x = Math.abs(P.getX(v)), z = Math.abs(P.getZ(v)), q = Math.pow(x ** 4 + z ** 4, .25) / .47; base[v] = KH - .05 + .1 * (1 - Math.min(1.25, q) ** 4); lim[v] = -.34 * Math.max(0, Math.min(1, (.9 - q) / .2)); /* 벽 가까이는 얕게, 가운데는 푹 */ P.setY(v, base[v]); } gm.computeVertexNormals(); gm.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.count * 3).fill(1), 3));
      const sm = hook(new THREE.MeshPhysicalMaterial({ color: top, map: speck, roughness: .96, metalness: 0, vertexColors: true, normalMap: g, normalScale: new THREE.Vector2(1.2, 1.2) }), U, [.03, .02]), mesh = new THREE.Mesh(gm, sm); grp.add(mesh); mats.push(sm); pads[i] = { gm, P, base, H, lim, N }; } });
  const R = Math.random, dirty = new Set();
  function dig(pad, lx, lz, rad, depth, acc) { const { N, H, lim } = pad, st = .94 / N, ci = Math.round((lx + .47) / st), cj = Math.round((lz + .47) / st), rc = Math.ceil(rad * 2.4 / st), W = N + 1; let taken = 0, sum = 0; const rim = []; for (let j = Math.max(1, cj - rc); j <= Math.min(N - 1, cj + rc); j++) for (let i = Math.max(1, ci - rc); i <= Math.min(N - 1, ci + rc); i++) { const d = Math.hypot(i - ci, j - cj) * st / rad, o = j * W + i; if (d < 1) { const t = Math.max(lim[o], (acc ? Math.min(H[o], 0) : 0) - depth * (1 - d * d) * (.86 + R() * .28)); if (H[o] > t) { taken += H[o] - t; H[o] = t; } } else if (d < 2.3) { const w = (2.3 - d) ** 2 * (R() < .35 ? 2.2 * R() : R() * .5); rim.push(o, w); sum += w; } } if (sum) for (let n = 0; n < rim.length; n += 2) H[rim[n]] = Math.min(.13, H[rim[n]] + taken * .55 * rim[n + 1] / sum);
    for (let p = 0; p < 2; p++) for (let j = Math.max(1, cj - rc - 2); j <= Math.min(N - 1, cj + rc + 2); j++) for (let i = Math.max(1, ci - rc - 2); i <= Math.min(N - 1, ci + rc + 2); i++) { const o = j * W + i; for (const q of [o + 1, o + W]) { const df = H[o] - H[q]; if (Math.abs(df) > .03) { const m = df * .22; H[o] = Math.max(lim[o], H[o] - m); H[q] = Math.max(lim[q], H[q] + m); } } } /* 너무 가파른 곳은 부슬부슬 무너져요 */ dirty.add(pad); }
  function flush() { dirty.forEach(p => { const c = p.gm.attributes.color; for (let v = 0; v < p.H.length; v++) { p.P.setY(v, p.base[v] + p.H[v]); const t = Math.min(1, Math.max(0, -p.H[v] / .2)); /* 파인 곳은 그늘져요: 눈은 푸르게, 모래는 젖은 듯 어둡게 */ if (snow) c.setXYZ(v, 1 - t * .5, 1 - t * .34, 1 - t * .12); else c.setXYZ(v, 1 - t * .34, 1 - t * .38, 1 - t * .42); } p.P.needsUpdate = c.needsUpdate = true; p.gm.computeVertexNormals(); }); dirty.clear(); }
  // 누르면 말랑 모래처럼 덩어리가 부슬부슬 떨어져요
  const cm = new THREE.MeshStandardMaterial({ color: top, roughness: 1, flatShading: true });
  kit.dig = (k, lx, lz, moved) => { const p = pads[k.i], cl = v => Math.max(-.42, Math.min(.42, v)), x = cl(lx), z = cl(lz); if (!moved) dig(p, x, z, .17, .24, true); else { /* 빠르게 밀어도 끊기지 않게 지난 자리부터 이어서 파요 */ const fx = p.lx ?? x, fz = p.lz ?? z, n = Math.min(14, Math.ceil(Math.hypot(x - fx, z - fz) / .035)); for (let i = 1; i <= n; i++) dig(p, fx + (x - fx) * i / n, fz + (z - fz) * i / n, .12, .17); if (n && R() < .3) kit.spill(k, 2); } p.lx = x; p.lz = z; flush(); };
  kit.renew = () => { pads.forEach(p => { p.H.fill(0); p.lx = p.lz = undefined; dirty.add(p); }); flush(); };
  kit.onPress = (i, k) => kit.spill(k, 14);
  kit.spill = (k, count) => { for (let n = 0; n < count; n++) { const a = R() * TAU, q = .34 + R() * .16, g = new THREE.IcosahedronGeometry(.012 + R() * R() * .05, 0); g.scale(1, .75 + R() * .4, 1); const s = new THREE.Mesh(g, cm); s.position.set(k.cx + Math.cos(a) * q, KH + .02, k.cz + Math.sin(a) * q); s.userData.v = [Math.cos(a) * (.1 + R() * .5), .4 + R() * .8, Math.sin(a) * (.1 + R() * .5), (R() - .5) * 6, (R() - .5) * 6]; s.castShadow = true; kit.board.add(s); crumbs.push(s); } };
  kit.tick = dt => { let live = false; for (let n = crumbs.length - 1; n >= 0; n--) { const s = crumbs[n], v = s.userData.v; v[1] -= 6 * dt; s.position.x += v[0] * dt; s.position.y += v[1] * dt; s.position.z += v[2] * dt; s.rotation.x += v[3] * dt; s.rotation.z += v[4] * dt; if (s.position.y < -.1) { kit.board.remove(s); s.geometry.dispose(); crumbs.splice(n, 1); } else live = true; } return live; };
  return kit; }
// 글자 그림(키 안에 넣어 맑은 수지 속에서 비쳐요)
function legendTex(t, col, size = 84) { const c = document.createElement('canvas'), w = t.length > 2 ? 256 : 128; c.width = w; c.height = 128; const g = c.getContext('2d'); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${size}px "ui-rounded","SF Pro Rounded",-apple-system,sans-serif`; g.fillText(t, w / 2, 70); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m; }
// 꿀 키보드: 키 자체가 호박색 꿀 젤리. 속에 기포가 떠 있고 글자가 하얗게 비쳐요
function honeyKit() { const KH = .58, labels = ['Q', 'W', 'E', 'R', 'T', 'Y', 'A', 'S', 'D', 'F', 'G', 'H', 'Z', 'X', 'C', 'V', 'B', 'N', 'Shift', 'Space', 'Ctrl'], L = layoutRows([[1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1], [1.5, 3, 1.5]]);
  return assemble({ layout: L, travel: .2, pitch: 1.05, over: .05, keyOpts: { KH, w0: .49, wt: .4, edge: .12, dish: .012, colA: '#ffffff', colB: '#ffffff', rb: .2, rt: .17, foot: .05 },
    caseOpts: { glass: true, tint: '#e6d2a4', spec: 2.4, color: '#f6ecd2', plate: '#f6ecd2', yL: .28, foot: .16, lipW: .17, rO: .4, lip: .09, flare: .01, shadow: .2 },
    env: { sky: '#d8c8a4', floor: '#9c7f48', boxes: BRIGHT(1.6, 2.6) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.25, hemi: ['#fff4dc', '#e6c98a', .22], env: .8, shadow: .3 },
    makeKey(grp, body, U, n, mats, own) { const c = L.cells[n], r = rng(n * 17 + 3), ex = (c.w - 1) * 1.05 / 2, ez = 0, g = shadeKey(body.clone(), KH, C('#ffd67a'), C('#cf8410'), .55, C('#eeb23c')); addShell(grp, g, U, mats, { thickness: .2, vertexColors: true, backGlow: .8, rim: .7, roughness: .05, ior: 1.2, attenuationColor: C('#f0b63c'), attenuationDistance: 1.1 });
      const list = []; for (let i = 0, q = 7 + (r() * 5 | 0) + (ex * 5 | 0); i < q; i++) { const b = ball(.016 + r() * r() * .05, 1, 1, 1, 12, 8); b.translate((r() * 2 - 1) * (.34 + ex), .1 + r() * .34, (r() * 2 - 1) * .34); list.push(solid(b, '#ffe7a8')); } const bm = hook(phys({ roughness: .08, clearcoat: 1, clearcoatRoughness: .03 }), U, [.04, .5], 0, 1); addParts(grp, list, bm); mats.push(bm);
      const t = own(legendTex(labels[n], '#ffffff', labels[n].length > 2 ? 70 : 86)), w = labels[n].length > 2 ? .9 : .5, p = new THREE.Mesh(new THREE.PlaneGeometry(w, .5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, alphaTest: .35 })); p.position.y = KH + .012; p.userData.noShadow = true; grp.add(p); } }); }
// 수박 껍질: 연두 바탕에 짙은 초록 물결 줄무늬
let rindT = null; function rindTex() { if (rindT) return rindT; const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#b7dc8a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#235a26'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { g.lineWidth = 7 + (i % 3) * 5; g.beginPath(); for (let y = 0; y <= 256; y += 8) { const x = i * 30 + 6 + Math.sin(y * .08 + i * 2) * 9 + Math.sin(y * .23 + i) * 4; y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; rindT = t; return t; }
// 왁뿌볼 키보드: 키마다 뽀얀 왁스를 씌웠어요. 톡톡 치면 금이 가고 세 번째에 조각나 떨어져요. 다 벗기면 다시 씌워요
function waxKit(melon) { const KH = .46, L = layoutRows([[1, 1, 1, 1, 1], [1, 1, 1, 1, 1], [1, 1, 1, 1, 1]]), COL = melon ? ['#5fae4e', '#4f9e44', '#6ab858', '#57a64a', '#4a9640'] : ['#f5a3b5', '#9fd9c4', '#fbd27a', '#b3a6ec', '#96c8f2'], rnd = rng(77), tex = [0, 1, 2, 1, 2, 1, 2, 1, 2].map(st => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); if (melon) g.clearRect(0, 0, 512, 512); else { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); } g.strokeStyle = melon ? '#5e0f18' : '#8d7a68'; g.lineCap = 'round'; const ox = 256 + (rnd() - .5) * 240, oy = 256 + (rnd() - .5) * 240; for (let k = 0, q = st * (3 + (rnd() * 4 | 0)); k < q; k++) { let x = ox + (rnd() - .5) * 90, y = oy + (rnd() - .5) * 90, a = rnd() * TAU; g.lineWidth = 2 + rnd() * 2.5; g.beginPath(); g.moveTo(x, y); for (let i = 0; i < 9; i++) { a += (rnd() - .5) * 1.1; const L = 18 + rnd() * 34; x += Math.cos(a) * L; y += Math.sin(a) * L; g.lineTo(x, y); } g.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.userData = { cracks: c }; return t; }), caps = [], shards = [], stage = new Int8Array(15);
  const kit = assemble({ layout: L, travel: melon ? .25 : .16, over: .14, keyOpts: { KH, w0: .49, wt: .4, edge: .08, dish: -.02, colA: '#ffffff', colB: '#d9d2cc', rb: .16, rt: .13, foot: .04, cap: true, S: 16, Cn: 10, dishN: 26 },
    caseOpts: { color: '#efe7dc', plate: '#a99c8e', yL: .22, foot: .22, lipW: .17, rO: .42, lip: .1, flare: .03, shadow: .24, mat: () => phys({ roughness: .3, clearcoat: .8, clearcoatRoughness: .14 }) },
    env: { sky: '#ddd5ca', floor: '#c4b8a8', boxes: BRIGHT(.9) }, light: { dir: [-4.2, 6.6, -3], key: 1.2, fill: .45, hemi: ['#fff8f0', '#e6dccd', .18], env: .7, shadow: .5 },
    makeKey(grp, body, U, n, mats, own) { tex.forEach(own);
      if (melon) { const m = hook(phys({ color: '#ffffff', map: own(rindTex()), roughness: .36, clearcoat: 1, clearcoatRoughness: .08 }), U, [.08, .1]); grp.add(new THREE.Mesh(body, m)); mats.push(m); const cg = body.clone(), P = cg.attributes.position, V = cg.attributes.uv; for (let k = 0; k < P.count; k++) { V.setXY(k, (P.getX(k) + .5) * .42 + (n % 4) * .19, (P.getZ(k) + .5) * .42 + (n >> 2) * .17); P.setXYZ(k, P.getX(k) * 1.07, P.getY(k) * 1.06 + .035, P.getZ(k) * 1.07); } const w = hook(phys({ color: '#fff', map: tex[0], roughness: .3, clearcoat: .7, clearcoatRoughness: .22, vertexColors: false }), U, [.1, .06], 0, 1, .55); grp.add(new THREE.Mesh(cg, w)); mats.push(w); caps[n] = { w, parts: [] }; return; }
      // 왁뿌볼: 색 공 위에 왁스 껍질. 껍질은 처음부터 판 여러 장으로 나뉘어 있어서, 금이 가면 판이 한 장씩 떨어져요
      const core = solid(ball(.41, 1, .86, 1, 40, 28), COL[n % 5]); core.translate(0, .3, 0); addShell(grp, core, U, mats, { thickness: .5, vertexColors: true, backGlow: 1, rim: .8, roughness: .08, ior: 1.3, attenuationColor: C(COL[n % 5]), attenuationDistance: .7 }); { const r2 = rng(n * 5 + 2), gl = []; for (let i = 0; i < 26; i++) { const a = r2() * TAU, q = r2() * .3, b = ball(.012 + r2() * .012, 1, 1, 1, 8, 6); b.translate(Math.cos(a) * q, .2 + r2() * .24, Math.sin(a) * q); gl.push(solid(b, '#fff6e6')); } const gm = hook(phys({ roughness: .12, clearcoat: 1 }), U, [0, .3]); addParts(grp, gl, gm); mats.push(gm); }
      const sh = ball(.47, 1, .9, 1, 56, 36).toNonIndexed(), P = sh.attributes.position, N = sh.attributes.normal, V = sh.attributes.uv, r = rng(n * 31 + 7), seeds = []; const nS = 6 + (r() * 6 | 0); for (let i = 0; i < nS; i++) { const a = r() * TAU, y = i < nS - 2 ? .1 + r() * .9 : -.2 - r() * .6, q = Math.sqrt(Math.max(0, 1 - y * y)); seeds.push([Math.cos(a) * q, y, Math.sin(a) * q]); } const bins = seeds.map(() => ({ p: [], n: [], u: [] }));
      for (let t = 0; t < P.count; t += 3) { const cx = (P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3 / .47, cy = (P.getY(t) + P.getY(t + 1) + P.getY(t + 2)) / 3 / .423, cz = (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3 / .47, wv = (.1 + .1 * (n % 3)) * Math.sin(cx * (7 + n % 5) + cz * (5 + n % 4) + n) * Math.cos(cy * 8 + n); let b = 0, bd = -9; seeds.forEach((q, i) => { const d = q[0] * cx + q[1] * cy + q[2] * cz + (i % 2 ? wv : -wv); if (d > bd) { bd = d; b = i; } }); const o = bins[b]; for (let k = t; k < t + 3; k++) { o.p.push(P.getX(k), P.getY(k) + .3, P.getZ(k)); o.n.push(N.getX(k), N.getY(k), N.getZ(k)); o.u.push(P.getX(k) + .5, P.getZ(k) + .5); } } sh.dispose();
      const w = hook(phys({ color: '#f8f1e6', map: tex[0], side: THREE.DoubleSide, roughness: .5, clearcoat: .45, clearcoatRoughness: .34, vertexColors: false }), U, [.1, .06]); mats.push(w); caps[n] = { w, parts: bins.filter(o => o.p.length).map(o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); const q = new THREE.Mesh(g, w); q.userData.home = grp; grp.add(q); return q; }) }; } });
  const crackFor = (i, st) => st ? tex[(st === 1 ? 1 : 2) + ((i * 7 + 3) % 4) * 2] : tex[0];
  const fly = (q, k) => { q.parent.remove(q); kit.board.add(q); const R = Math.random; q.position.set(k.cx, 0, k.cz); q.userData.v = [(R() - .5) * 2.2, .8 + R() * 1.6, .3 + R() * 1.6, (R() - .5) * 7, (R() - .5) * 7]; shards.push(q); };
  const chunk = k => { const R = Math.random, g = solid(cab(outline([[-.08 - R() * .1, -.07], [0, -.1 - R() * .08], [.09 + R() * .08, -.04], [.05, .09 + R() * .08], [-.09, .08]]), { H: .07 + R() * .05, e: .7, nr: 8, nt: 40 }), '#e23a48'), s = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .34, clearcoat: .8 })); s.position.set(k.cx + (R() - .5) * .5, .6, k.cz + (R() - .5) * .5); s.userData.v = [(R() - .5) * 2.6, 1.2 + R() * 1.8, (R() - .2) * 2.2, (R() - .5) * 9, (R() - .5) * 9]; kit.board.add(s); shards.push(s); };
  const juice = k => { const R = Math.random, s = new THREE.Mesh(solid(ball(.03 + R() * .04, 1, 1.2, 1, 10, 8), '#d92a3a'), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .15, clearcoat: 1 })); s.position.set(k.cx + (R() - .5) * .5, .62, k.cz + (R() - .5) * .5); s.userData.v = [(R() - .5) * 2, 1.6 + R() * 1.6, (R() - .5) * 2, 0, 0]; kit.board.add(s); shards.push(s); };
  kit.onPress = (i, key) => { if (melon) { stage[i] = (stage[i] + 1) % 4; kit.stageNow = stage[i] || 3; caps[i].w.map = crackFor(i, Math.min(2, stage[i])); caps[i].w.needsUpdate = true; for (let n = 0; n < 5; n++) juice(key); for (let n = 0; n < (stage[i] ? stage[i] + 1 : 5); n++) chunk(key); return; } kit.stageNow = 0; const c = caps[i]; if (stage[i] >= 3) { if (stage.every(v => v >= 3)) { stage.fill(0); caps.forEach(q => { q.w.map = tex[0]; q.w.needsUpdate = true; q.parts.forEach(m => { m.visible = true; if (m.parent !== m.userData.home) { const n = shards.indexOf(m); if (n >= 0) shards.splice(n, 1); kit.board.remove(m); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.userData.home.add(m); } }); }); } return; } stage[i]++; kit.stageNow = stage[i]; if (stage[i] < 3) { c.w.map = crackFor(i, stage[i]); c.w.needsUpdate = true; } if (stage[i] === 2) c.parts.filter(q => q.parent === q.userData.home).sort(() => Math.random() - .5).slice(0, 2 + (Math.random() * 3 | 0)).forEach(q => fly(q, key)); if (stage[i] === 3) c.parts.filter(q => q.parent === q.userData.home).forEach(q => fly(q, key)); };
  kit.tick = dt => { let live = false; for (let n = shards.length - 1; n >= 0; n--) { const s = shards[n], v = s.userData.v; v[1] -= 7 * dt; s.position.x += v[0] * dt; s.position.y += v[1] * dt; s.position.z += v[2] * dt; s.rotation.x += v[3] * dt; s.rotation.z += v[4] * dt; if (s.position.y < -3.2) { kit.board.remove(s); shards.splice(n, 1); if (s.userData.home) { s.position.set(0, 0, 0); s.rotation.set(0, 0, 0); s.visible = false; s.userData.home.add(s); } else { s.geometry.dispose(); s.material.dispose(); } } else live = true; } return live; };
  if (melon) { const raw = tex.map(t => { const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(t.userData.cracks, 0, 0); return c; }), im = new Image(); im.onload = () => { tex.forEach((t, i) => { const c = t.userData.cracks, g = c.getContext('2d'); c.width = c.height = 1024; g.drawImage(im, 0, 0, 1024, 1024); g.drawImage(raw[i], 0, 0, 1024, 1024); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.dispose(); t.needsUpdate = true; }); dispatchEvent(new Event('kc-tex')); }; im.src = 'img/keycap/melon.jpg'; }
  kit.waxy = true; return kit; }
// 엘리베이터 패널: 층 버튼을 누르면 불이 들어오고, 층이 하나씩 바뀌다 도착하면 띵 하고 불이 꺼져요
function liftKit() { const KH = .3, labels = ['10', '11', '12', '7', '8', '9', '4', '5', '6', '1', '2', '3', '◀▶', '▶◀', '★'], L0 = layoutRows([[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]]), TOP = 1.5, L = { cols: 3, rows: 5 + TOP, cells: L0.cells.map(c => ({ ...c, z: c.z + TOP })) };
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 320; const x = cv.getContext('2d'), scr = new THREE.CanvasTexture(cv); scr.colorSpace = THREE.SRGBColorSpace; scr.anisotropy = 8; let cur = 1, dir = 0, t = 0; const want = new Set(), rings = [], off = C('#c2c6cb'), on = C('#ffd27a');
  const paint = () => { x.fillStyle = '#070506'; x.fillRect(0, 0, 768, 320); x.fillStyle = '#e8261c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 230px "SF Mono",Menlo,ui-monospace,monospace'; x.fillText(String(cur), 440, 172); x.font = '700 150px "SF Mono",Menlo,ui-monospace,monospace'; if (dir) x.fillText(dir > 0 ? '▲' : '▼', 170, 165); scr.needsUpdate = true; }; paint();
  const floorOf = i => /^\d+$/.test(labels[i]) ? +labels[i] : 0, light = (i, v) => { rings[i].material.color.copy(v ? on : off); };
  const steel = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), r = rng(4); g.fillStyle = '#c4c8cd'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 2600; i++) { const v = 170 + r() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.28)`; g.fillRect(r() * 512, r() * 512, 40 + r() * 180, 1); } const t2 = new THREE.CanvasTexture(c); t2.colorSpace = THREE.SRGBColorSpace; t2.wrapS = t2.wrapT = THREE.RepeatWrapping; return t2; })();
  const kit = assemble({ layout: L, upright: true, room: true, travel: .035, over: .1, keyOpts: { KH, wt: .372, edge: .05, dish: 0, rb: .12, rt: .09 },
    caseOpts: { color: '#a4a9af', plate: '#b4b8be', yL: .03, foot: .02, lipW: .1, rO: .1, lip: .02, flare: 0, shadow: .1, mat: () => phys({ map: steel, metalness: .75, roughness: .4, clearcoat: .15, clearcoatRoughness: .4, vertexColors: false }) },
    env: { sky: '#d5d8dc', floor: '#6e7379', boxes: BRIGHT(1.1, 2) }, light: { dir: [-3.2, 6.8, -2.4], key: 1.05, fill: .45, hemi: ['#ffffff', '#b8bcc2', .2], env: 1.1, shadow: .5 },
    decor(board, hx, hz, yL) { const brushed = steel.clone(); brushed.center.set(.5, .5); brushed.rotation = Math.PI / 2; brushed.needsUpdate = true; const f = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2 - .1, hz * 2 - .1), new THREE.MeshBasicMaterial({ map: brushed, color: '#d6d9dd', toneMapped: false })); f.rotation.x = -Math.PI / 2; f.position.y = yL - .004; f.userData.noShadow = true; board.add(f); /* 세로 결 스테인리스 판 */ const m = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2 - .5, 1.05), new THREE.MeshBasicMaterial({ map: scr, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.set(0, yL + .004, -hz + .82); m.userData.noShadow = true; board.add(m); },
    makeKey(grp, body, U, i, mats, own) { own(steel); const pts = [[0, .17], [.3, .17], [.37, .16], [.4, .13], [.41, .06], [.43, 0]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), g = solid(new THREE.LatheGeometry(pts, 64), '#aeb3b9'), m = hook(phys({ metalness: 1, roughness: .32, clearcoat: .3, clearcoatRoughness: .3 }), U, [0, 0]); grp.add(new THREE.Mesh(g, m)); mats.push(m);
      const ring = new THREE.Mesh(new THREE.CircleGeometry(.3, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: steel, color: off, toneMapped: false })); ring.position.y = .173; ring.userData.noShadow = true; grp.add(ring); rings[i] = ring;
      const t3 = own(legendTex(labels[i], '#1b1e23', labels[i].length > 1 ? 66 : 84)), p = new THREE.Mesh(new THREE.PlaneGeometry(labels[i].length > 2 ? .66 : .46, .46).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t3, alphaTest: .4 })); p.position.y = .176; p.userData.noShadow = true; grp.add(p); } });
  kit.floor = () => cur; kit.onPress = i => { if (labels[i] === '◀▶') { kit.door && kit.door(true); return; } if (labels[i] === '▶◀') { kit.door && kit.door(false); return; } const f = floorOf(i); if (!f || f === cur || want.has(f)) return; kit.door && kit.door(false); want.add(f); light(i, true); if (!dir) { dir = f > cur ? 1 : -1; t = 0; paint(); } };
  kit.tick = dt => { if (!dir) return false; kit.hum && kit.hum(true); t += dt; if (t < .85) return true; t = 0; cur += dir; if (want.has(cur)) { want.delete(cur); labels.forEach((l, i) => { if (+l === cur) light(i, false); }); kit.arrive && kit.arrive(); } const more = [...want].filter(f => (f - cur) * dir > 0).length; if (!more) dir = want.size ? -dir : 0; if (!dir && kit.hum) kit.hum(false); paint(); return true; };
  const d0 = kit.dispose; kit.dispose = () => { scr.dispose(); d0(); }; return kit; }
// 유리구슬 계산기: 맑은 구슬 키 속에 글자가 비치고, 누르면 진짜로 계산해요
function calcKit(breakable) { const KH = .42, labels = ['C', '←', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '='], rows = [[1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1]], L0 = layoutRows(rows), TOP = 1.75, L = { cols: 4, rows: 5 + TOP, cells: L0.cells.map(c => ({ ...c, z: c.z + TOP })) };
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 384; const x = cv.getContext('2d'), scr = new THREE.CanvasTexture(cv); scr.colorSpace = THREE.SRGBColorSpace; scr.anisotropy = 8; let cur = '0', acc = null, op = null, fresh = true;
  const paintScr = () => { x.fillStyle = '#e9f0ec'; x.fillRect(0, 0, 1024, 384); const g = x.createLinearGradient(0, 0, 0, 384); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(120,140,135,.14)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 384); x.fillStyle = '#26332f'; x.textAlign = 'right'; x.textBaseline = 'middle'; const s = cur.length > 11 ? cur.slice(0, 11) : cur; x.font = '300 190px "ui-monospace","SF Mono",Menlo,monospace'; x.fillText(s, 980, 215); x.font = '500 62px "ui-monospace","SF Mono",Menlo,monospace'; x.textAlign = 'left'; x.fillStyle = '#5a6b66'; if (op) x.fillText(op, 44, 72); scr.needsUpdate = true; }; paintScr();
  const fmt = v => { if (!isFinite(v)) return 'ERROR'; const r = +v.toPrecision(10), t = String(r); return t.length > 11 ? r.toExponential(4) : t; }, calc = (a, b, o) => o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : a / b;
  const onPress = i => { const k = labels[i]; if (/^[0-9]$/.test(k)) { if (fresh || cur === '0') cur = k; else if (cur.length < 11) cur += k; fresh = false; } else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (!cur.includes('.')) cur += '.'; } else if (k === 'C') { cur = '0'; acc = null; op = null; fresh = true; } else if (k === '←') { if (!fresh) cur = cur.length > 1 ? cur.slice(0, -1) : '0'; } else if (k === '%') { cur = fmt(+cur / 100); fresh = true; } else if (k === '=') { if (op !== null && acc !== null) { cur = fmt(calc(acc, +cur, op)); acc = null; op = null; } fresh = true; } else { if (op !== null && acc !== null && !fresh) cur = fmt(calc(acc, +cur, op)); acc = +cur; op = k; fresh = true; } paintScr(); };
  const glyph = t => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f2f6fb'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 84px "ui-rounded","SF Pro Rounded",-apple-system,sans-serif'; g.fillText(t, 64, 70); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = 4; return m; };
  const balls = [], rk = rng(19), crackT = [0, 1, 2].map(() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.clip(); g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineCap = 'round'; const ox = 128 + (rk() - .5) * 50, oy = 128 + (rk() - .5) * 50; const ends = []; for (let k = 0; k < 13; k++) { let x = ox, y = oy, a = k / 13 * TAU + rk() * .3; g.lineWidth = .7 + rk() * 1.4; g.beginPath(); g.moveTo(x, y); const row = []; for (let i = 0; i < 6; i++) { a += (rk() - .5) * .22; const l = 9 + rk() * 13; x += Math.cos(a) * l; y += Math.sin(a) * l; g.lineTo(x, y); row.push([x, y]); } g.stroke(); ends.push(row); } g.lineWidth = .7; for (let r = 1; r < 5; r += 1 + (rk() * 2 | 0)) for (let k = 0; k < 13; k++) { if (rk() < .3) continue; const p = ends[k][r], q = ends[(k + 1) % 13][r]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); } /* 거미줄처럼 방사선 사이를 잇는 금 */ const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; });
  const kit = assemble({ layout: L, upright: true, travel: .1, over: .42, keyOpts: { KH, wt: .372, edge: .05, dish: 0, rb: .12, rt: .09 },
    caseOpts: { color: '#c5cfda', plate: '#3e4a59', yL: .2, foot: .2, lipW: .12, rO: .24, lip: .06, flare: .01, shadow: .24, mat: () => phys({ roughness: .3, clearcoat: .8, clearcoatRoughness: .2 }) },
    env: { sky: '#c3ced9', floor: '#7f8d9c', boxes: BRIGHT(.8) }, light: { dir: [-3.4, 6.6, -2.8], key: 1.1, fill: .4, hemi: ['#f4f8ff', '#b7c3d0', .2], env: .95, shadow: .42 },
    decor(board, hx, hz, yL) { const own = new THREE.MeshBasicMaterial({ map: scr, toneMapped: false }), m = new THREE.Mesh(new THREE.PlaneGeometry(hx * 2 - .42, 1.32), own); m.rotation.x = -Math.PI / 2 + .1; m.position.set(0, yL + .1, -hz + .98); m.userData.noShadow = true; board.add(m); },
    makeKey(grp, body, U, i, mats, own, cx, cz) { const c = L.cells[i], ex = (c.w - 1) * 1.055 / 2, g = ball(.47, 1, 1, 1, 40, 26); if (ex) stretch(g, ex, 0); g.translate(0, .3, 0); solid(g, '#ffffff'); const n0 = grp.children.length; addShell(grp, g, U, mats, { thickness: .16, vertexColors: true, backGlow: 1, rim: 1.1, roughness: .02, ior: 1.2, attenuationColor: C('#dbe9f7'), attenuationDistance: 1.4 }); balls[i] = { shell: grp.children.slice(n0), hits: 0 }; const ck = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: crackT[i % 3], transparent: true, depthWrite: false, opacity: .95 })); ck.position.y = .78; ck.visible = false; ck.userData.noShadow = true; grp.add(ck); balls[i].ck = ck; const t = own(glyph(labels[i])), p = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, alphaTest: .4, color: '#ffffff' })); p.position.y = .3; p.userData.noShadow = true; grp.add(p); balls[i].shell.push(p); } });
  const shards = [], rests = [], glassM = new THREE.MeshPhysicalMaterial({ color: '#f4f9ff', roughness: 0, metalness: 0, transparent: true, opacity: .34, clearcoat: 1, clearcoatRoughness: 0, ior: 1.5, specularIntensity: 1, envMapIntensity: 2.4, flatShading: true, side: THREE.DoubleSide, depthWrite: false }), hit = (i, k) => { const b = balls[i]; if (b.hits >= 2) return; b.hits++; kit.stageNow = b.hits; if (b.hits === 1) { b.ck.visible = true; return; } b.ck.visible = false; b.shell.forEach(m => { m.visible = false; }); const R = Math.random; for (let n = 0; n < 34; n++) { const big = n < 12, g = new THREE.TetrahedronGeometry(big ? .1 + R() * .13 : .025 + R() * .05); g.scale(1, .1 + R() * .12, .45 + R() * .8); const s = new THREE.Mesh(g, glassM); const a = R() * TAU, q = .1 + R() * .36; s.position.set(k.cx + Math.cos(a) * q, .12 + R() * .55, k.cz + Math.sin(a) * q); s.rotation.set(R() * 3, R() * 3, R() * 3); const stay = n % 3 === 0; s.userData.v = [Math.cos(a) * (stay ? .5 : 1 + R() * 2.2), stay ? .4 : 1 + R() * 2.4, Math.sin(a) * (stay ? .5 : 1 + R() * 2.2), (R() - .5) * 13, (R() - .5) * 13]; s.userData.rest = stay ? -.03 + R() * .06 : null; s.userData.own = true; kit.board.add(s); shards.push(s); } };
  kit.hammer = !!breakable; kit.breakable = !!breakable; kit.renew = () => { rests.splice(0).forEach(s => { kit.board.remove(s); s.geometry.dispose(); }); balls.forEach(b => { b.hits = 0; b.ck.visible = false; b.shell.forEach(m => { m.visible = true; }); }); }; kit.setHammer = v => { kit.hammer = v; if (!v) balls.forEach(b => { b.hits = 0; b.ck.visible = false; b.shell.forEach(m => { m.visible = true; }); }); };
  kit.onPress = (i, k) => { kit.stageNow = 0; if (kit.hammer) hit(i, k); else if (balls[i].hits < 2) onPress(i); };
  kit.tick = dt => { let live = false; for (let n = shards.length - 1; n >= 0; n--) { const s = shards[n], v = s.userData.v; v[1] -= 8 * dt; s.position.x += v[0] * dt; s.position.y += v[1] * dt; s.position.z += v[2] * dt; s.rotation.x += v[3] * dt; s.rotation.z += v[4] * dt; if (s.userData.rest !== null && s.position.y < s.userData.rest && Math.abs(s.position.x) < kit.halfX - .1 && Math.abs(s.position.z) < kit.halfZ - .1) { s.position.y = s.userData.rest; shards.splice(n, 1); rests.push(s); } else if (s.position.y < -3.4) { kit.board.remove(s); s.geometry.dispose(); shards.splice(n, 1); } else live = true; } return live; };
  const d0 = kit.dispose; kit.dispose = () => { scr.dispose(); d0(); }; return kit; }
// 젤리: 말캉한 젤 안에 과일 조각. 케이스는 맑은 유리. layout을 주면 키가 많은 가로판이 돼요
function jellyKit(layout) {
    const KH = .56, FR = [() => strawberrySlice(.25), () => kiwiSlice(.24), () => orangeSlice(.24), () => grapeWhole(.27)], rots = [.15, -.2, .05, 0], T = [['#ffe0e4', '#ff6078', '#f23a58'], ['#f2f9c8', '#bfe048', '#93c022'], ['#fff0c4', '#ffb030', '#f79000'], ['#f4eaff', '#c09aee', '#9a6ade']];
    return assemble({ layout, travel: .21, pitch: 1.05, keyOpts: { KH, w0: .49, wt: .4, edge: .13, dish: -.03, rb: .22, rt: .2, foot: .05 },
      caseOpts: { glass: true, tint: '#d8cfbd', spec: 2.6, color: '#f8f1e0', plate: '#f8f1e0', yL: .28, foot: .16, lipW: .19, rO: .42, lip: .09, flare: .01, shadow: .2 },
      env: { sky: '#dcd4c8', floor: '#b9ad9a', boxes: BRIGHT(2.4, 3.6) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.5, hemi: ['#fffaf4', '#efe2cc', .25], env: .8, shadow: .3 },
      makeKey(grp, body, U, n, mats) { const i = n % 4, m = hook(phys({ roughness: .28, specularIntensity: .6, clearcoat: .8, clearcoatRoughness: .05 }), U, [.1, .08], 0, 1.22), f = new THREE.Mesh(merge(FR[i]()), m); f.rotation.y = rots[i] + (n >> 2) * .9; grp.add(f); mats.push(m); const g = shadeKey(body.clone(), KH, C(T[i][0]), C(T[i][2]), .85, C(T[i][1]));
        addShell(grp, g, U, mats, { thickness: .085, vertexColors: true, backGlow: .7, rim: .55, roughness: .05 }); } }); }
// 전체 키보드(75% 배열, 키 76개): 같은 판에 재질만 바꿔요 — plain(그냥 키보드)·wax(왁뿌: 왁스 껍질이 금 가고 조각나 떨어져요)·ice(얼음)·jelly(젤리)
const FULL_ROWS = [[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2], [1.5, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.5], [1.75, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.25], [2.25, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2.75], [1.5, 1.25, 1.5, 6.5, 1.5, 1.25, 1.5]];
const FULL_LAB = ['Esc', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F8', 'F9', 'F10', 'F11', 'F12', 'Ins', 'Del', '`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '=', '⌫', 'Tab', 'Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', '[', ']', '\\', 'Caps', 'A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', ';', "'", 'Enter', 'Shift', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', ',', '.', '/', 'Shift', 'Ctrl', 'Win', 'Alt', '', 'Alt', 'Fn', 'Ctrl'];
function fullKit(mat) { const L = layoutRows(FULL_ROWS), pitch = 1.055, isMod = n => FULL_LAB[n].length > 1 || FULL_LAB[n] === '', accent = n => ['Esc', 'Enter', ''].includes(FULL_LAB[n]);
  const legend = (grp, n, own, col, y, size) => { const t = FULL_LAB[n]; if (!t) return null; const tx = own(legendTex(t, col, size || (t.length > 3 ? 56 : t.length > 1 ? 64 : 84))), w = t.length > 2 ? .9 : .5, p = new THREE.Mesh(new THREE.PlaneGeometry(w, .5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, alphaTest: .35 })); p.position.y = y; p.userData.noShadow = true; grp.add(p); return p; };
  const cellX = n => (L.cells[n].w - 1) * pitch / 2;
  if (mat === 'ice') { // 얼음: 거의 무색으로 맑고, 가운데는 아주 작은 공기 방울이 뿌옇게, 겉엔 녹은 물방울
    const KH = .5, cache = new Map(), parts = (n, ex) => { const q = Math.round(ex * 4) + ':' + (n % 5); if (cache.has(q)) return cache.get(q); const r = rng(n % 5 * 31 + Math.round(ex * 7) + 5), bub = [], fog = [], drop = [];
      for (let k = 0, m = 9 + (ex * 8 | 0); k < m; k++) { const g = new THREE.SphereGeometry(.007 + Math.pow(r(), 2.4) * .028, 8, 6); g.translate((r() - .5) * (.6 + 2 * ex), .08 + r() * .3, (r() - .5) * .6); bub.push(solid(g, '#ffffff')); }
      for (let k = 0, m = 90 + (ex * 80 | 0); k < m; k++) { const gs = s2 => (r() + r() + r() - 1.5) * s2, g = new THREE.SphereGeometry(.0028 + r() * .0042, 4, 3); g.translate(gs(.2 + ex * .9), .25 + gs(.07), gs(.2)); fog.push(solid(g, '#ffffff')); }
      for (let k = 0, m = (n % 3 ? 0 : 2) + (ex * 2 | 0); k < m; k++) { const g = new THREE.SphereGeometry(.012 + r() * .02, 10, 6); g.scale(1, .55, 1); g.translate((r() - .5) * (.6 + 2 * ex), KH + .004, (r() - .5) * .6); drop.push(solid(g, '#ffffff')); }
      const o = { inner: merge([...fog, ...bub]), drop: drop.length ? merge(drop) : null }; cache.set(q, o); return o; };
    return assemble({ layout: L, pitch, travel: .13, keyOpts: { S: 5, Cn: 6, dishN: 7, KH, wt: .372, edge: .075, dish: .006, colA: '#ffffff', colB: '#f4fbff', radial: .6, rb: .13, rt: .11 },
      caseOpts: { mat: () => phys({ roughness: .12, clearcoat: 1, clearcoatRoughness: .04, sheen: .3, sheenColor: C('#ffffff') }), color: '#6a8aa3', plate: '#4d6a82', yL: .2, foot: .2, lipW: .17, rO: .34, lip: .09, flare: .012, shadow: .16 },
      env: { sky: '#7f9bb3', floor: '#4f6b82', boxes: BRIGHT(3.4, 9) } /* 반사에 비치는 방이 밝아야 얼음 면에 검은 쐐기가 안 생겨요 */, light: { dir: [-3.8, 6.2, -2.4], key: 1.4, fill: .55, hemi: ['#f4fbff', '#9fbfd8', .12], env: 1.15, shadow: .35 },
      makeKey(grp, body, U, n, mats, own) { const P = parts(n, cellX(n));
         const im = hook(phys({ color: '#f2f8fc', roughness: .2, metalness: .4, clearcoat: 0, specularIntensity: 1, envMapIntensity: 1.7, vertexColors: false }), U, [0, 0]), inner = new THREE.Mesh(P.inner, im); inner.userData.noShadow = true; grp.add(inner); mats.push(im); /* 가운데 뿌연 잔기포 구름 + 테두리가 반짝이는 큰 기포를 한 번에 그려요 */ /* 갇힌 공기: 가운데 뿌연 잔기포 + 반짝이는 큰 기포를 한 번에 그려요 */
        
        legend(grp, n, own, '#1d4a72', .3); /* 글자가 맑은 얼음 속에 얼어 있어요 */ /* 글자가 뿌연 속 위에 얼어 있어요 */
        const sm = hook(phys({ transmission: 1, thickness: .035, ior: 1.1, roughness: 0, clearcoat: 1, clearcoatRoughness: 0, vertexColors: false, specularIntensity: 1, envMapIntensity: 1.7, attenuationColor: C('#b6dcff'), attenuationDistance: .75, dispersion: .2 }), U, [0, .9]); const shell = new THREE.Mesh(body, sm); shell.renderOrder = 3; shell.userData.noShadow = true; grp.add(shell); mats.push(sm); /* 맑은 얼음: 두께만큼 굴절하고 아주 옅은 하늘빛만 돌아요(뒷면 덧그림은 빼서 가벼워요) */
        if (P.drop) { const dm = hook(phys({ roughness: 0, clearcoat: 1, clearcoatRoughness: 0, transparent: true, opacity: .45, specularIntensity: 1, envMapIntensity: 2.4 }), U, [0, 0]); grp.add(new THREE.Mesh(P.drop, dm)); mats.push(dm); } } }); }
  if (mat === 'jelly') { // 젤리: 무지개 파스텔 젤리 키. 두꺼운 곳일수록 색이 짙고, 글자는 하얗게 떠 있어요
    const KH = .56, HUE = [['#ffe0e8', '#ff8fb0', '#f25f8a'], ['#fff0d8', '#ffbe6a', '#f59a2a'], ['#fbf8d0', '#f2e25a', '#d9c21c'], ['#e4f8dc', '#8ede72', '#56c043'], ['#dcf3fb', '#7fd0f0', '#3aaee0'], ['#ece4ff', '#b49af0', '#8a6ae0']];
    return assemble({ layout: L, pitch: 1.05, travel: .21, keyOpts: { S: 5, Cn: 6, dishN: 7, KH, w0: .49, wt: .4, edge: .13, dish: -.03, rb: .22, rt: .2, foot: .05 },
      caseOpts: { glass: true, tint: '#d8cfbd', spec: 2.6, color: '#f8f1e0', plate: '#f8f1e0', yL: .28, foot: .16, lipW: .19, rO: .42, lip: .09, flare: .01, shadow: .2 },
      env: { sky: '#dcd4c8', floor: '#b9ad9a', boxes: BRIGHT(2.4, 3.6) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.5, hemi: ['#fffaf4', '#efe2cc', .25], env: .8, shadow: .3 },
      makeKey(grp, body, U, n, mats, own) { const c = L.cells[n], h = HUE[Math.min(5, Math.floor((c.x + c.w / 2) / 15 * 6))], g = shadeKey(body.clone(), KH, C(h[0]), C(h[2]), .85, C(h[1]));
        legend(grp, n, own, '#' + C(h[2]).multiplyScalar(.72).getHexString(), KH + .034);
        addShell(grp, g, U, mats, { thickness: .085, vertexColors: true, backGlow: .7, rim: .55, roughness: .05, attenuationColor: C(h[1]), attenuationDistance: .9 }); } }); }
  if (mat === 'wax') { // 왁뿌: 파스텔 사탕 키에 뽀얀 왁스를 씌웠어요. 톡톡 치면 금이 가고, 세 번째에 껍질이 조각나 떨어져요. 다 벗기면 다시 씌워요
    const KH = .46, COL = ['#ff7c9c', '#4fcfa4', '#ffbf2e', '#9a82f4', '#4fa9f2'], rnd = rng(77), tex = [0, 1, 2, 1, 2, 1, 2, 1, 2].map(st => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.lineCap = 'round'; g.lineJoin = 'round'; const ox = 128 + (rnd() - .5) * 120, oy = 128 + (rnd() - .5) * 120; for (let k = 0, q = st * (3 + (rnd() * 4 | 0)); k < q; k++) { let x = ox + (rnd() - .5) * 45, y = oy + (rnd() - .5) * 45, a = rnd() * TAU; const pts = [[x, y]]; for (let i = 0; i < 9; i++) { a += (rnd() - .5) * 1.1; const Ls = 9 + rnd() * 17; x += Math.cos(a) * Ls; y += Math.sin(a) * Ls; pts.push([x, y]); } const lw = 1.4 + rnd() * 1.4; for (const [col, w] of [['rgba(255,255,255,.9)', lw + 5], ['#5a4433', lw]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); } } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }), caps = [], shards = [], stage = new Int8Array(L.cells.length);
    const kit = assemble({ layout: L, pitch, travel: .16, over: .14, keyOpts: { S: 5, Cn: 6, dishN: 7, KH, w0: .49, wt: .4, edge: .08, dish: -.02, colA: '#ffffff', colB: '#d9d2cc', rb: .16, rt: .13, foot: .04, cap: true },
      caseOpts: { color: '#efe7dc', plate: '#a99c8e', yL: .22, foot: .22, lipW: .17, rO: .42, lip: .1, flare: .03, shadow: .24, mat: () => phys({ roughness: .3, clearcoat: .8, clearcoatRoughness: .14 }) },
      env: { sky: '#ddd0bd', floor: '#a99a86', boxes: BRIGHT(.8) }, light: { dir: [-4.6, 6.2, -2.2], key: 1.85, fill: .28, hemi: ['#fff8f0', '#efe4d4', .12], env: .45, shadow: .7 },
      makeKey(grp, body, U, n, mats, own) { tex.forEach(own); const m = hook(phys({ color: COL[n % 5], roughness: .2, clearcoat: 1, clearcoatRoughness: .04 }), U, [.02, .06]); const core = new THREE.Mesh(body, m); grp.add(core); mats.push(m); const lg = legend(grp, n, own, '#ffffff', KH + .026);
        // 왁스 껍질: 키보다 살짝 크게, 처음부터 판 여러 장으로 나뉘어 있어요(금 간 자리대로 떨어져요)
        const ex = cellX(n), sh = body.clone().toNonIndexed(), P = sh.attributes.position, N = sh.attributes.normal, r = rng(n * 31 + 7), seeds = []; for (let i = 0, ns = 5 + (r() * 4 | 0) + (ex * 3 | 0); i < ns; i++) seeds.push([(r() - .5) * (1 + 2 * ex), r() * KH, (r() - .5) * 1]);
        const bins = seeds.map(() => ({ p: [], n: [], u: [] })), all = { p: [], n: [], u: [] };
        for (let t = 0; t < P.count; t += 3) { const cx = (P.getX(t) + P.getX(t + 1) + P.getX(t + 2)) / 3, cy = (P.getY(t) + P.getY(t + 1) + P.getY(t + 2)) / 3, cz = (P.getZ(t) + P.getZ(t + 1) + P.getZ(t + 2)) / 3, wv = .06 * Math.sin(cx * 9 + cz * 7 + n); let b = 0, bd = 1e9; seeds.forEach((q, i) => { const d = (q[0] - cx) ** 2 + (q[1] - cy) ** 2 * .5 + (q[2] - cz) ** 2 + (i % 2 ? wv : -wv); if (d < bd) { bd = d; b = i; } }); const o = bins[b]; for (let k = t; k < t + 3; k++) { const nx = N.getX(k), ny = N.getY(k), nz = N.getZ(k); for (const z of [o, all]) { const px0 = P.getX(k), py0 = P.getY(k), pz0 = P.getZ(k), lump = .012 * Math.sin(px0 * 23 + n * 1.7) * Math.cos(pz0 * 19 + py0 * 11) + .008 * Math.sin(px0 * 51 + pz0 * 47), sag = .018 * (1 - Math.min(1, py0 / KH)); z.p.push(px0 * 1.05 + nx * (.04 + lump + sag), py0 * 1.03 + ny * (.045 + lump) + .004, pz0 * 1.05 + nz * (.04 + lump + sag)); z.n.push(nx, ny, nz); z.u.push((P.getX(k) + .5 + ex) / (1 + 2 * ex) * (1 + ex), P.getZ(k) + .5); } } } sh.dispose();
        { const dr = rng(n * 13 + 5), nd = 2 + (dr() * 3 | 0) + (ex * 3 | 0); for (let d = 0; d < nd; d++) { const side = dr() * 4 | 0, t = (dr() - .5) * .8, len = .06 + dr() * .11, rad = .022 + dr() * .016, g = new THREE.SphereGeometry(1, 8, 6); g.scale(rad, len, rad); const hx = .5 + ex + .03, hz = .53; const bx = side < 2 ? (side ? hx : -hx) : t * (1 + 2 * ex), bz = side < 2 ? t : (side === 2 ? hz : -hz); g.translate(bx * 1.02, .12 - len * .3, bz * 1.02); const gn = g.toNonIndexed(), GP = gn.attributes.position, GN = gn.attributes.normal; let b = 0, bd = 1e9; seeds.forEach((q, i) => { const dd = (q[0] - bx) ** 2 + (q[1] - .12) ** 2 + (q[2] - bz) ** 2; if (dd < bd) { bd = dd; b = i; } }); for (let v = 0; v < GP.count; v++) for (const z of [bins[b], all]) { z.p.push(GP.getX(v), GP.getY(v), GP.getZ(v)); z.n.push(GN.getX(v), GN.getY(v), GN.getZ(v)); z.u.push(.5, .5); } g.dispose(); gn.dispose(); } } /* 흘러내리다 굳은 왁스 방울 */
        const w = hook(phys({ color: C('#fff8ec').lerp(C(COL[n % 5]), .2), map: tex[0], side: THREE.DoubleSide, roughness: .48, clearcoat: .35, clearcoatRoughness: .35, vertexColors: false, sheen: .55, sheenColor: C('#fffaf0'), sheenRoughness: .6 }), U, [0, .05]); w.userData.wet = 1; /* 굳은 파라핀: 불투명한 상아색, 가장자리만 살짝 비쳐요. 처음엔 막 담근 듯 반들거리다 굳어요 */ mats.push(w);
        const geo = o => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(o.u, 2)); return g; }, geoIdx = o => { /* 같은 점을 한 번만(통 껍질은 점이 6분의 1로 줄어요: 렉 줄이기 11/12) */ const H = new Map(), P = [], Nn = [], Uu = [], I = []; for (let v = 0, n3 = o.p.length / 3; v < n3; v++) { const k = Math.round(o.p[3 * v] * 1e4) + ',' + Math.round(o.p[3 * v + 1] * 1e4) + ',' + Math.round(o.p[3 * v + 2] * 1e4) + ',' + Math.round(o.n[3 * v] * 1e3) + ',' + Math.round(o.n[3 * v + 1] * 1e3) + ',' + Math.round(o.n[3 * v + 2] * 1e3) + ',' + Math.round(o.u[2 * v] * 1e4) + ',' + Math.round(o.u[2 * v + 1] * 1e4); let j = H.get(k); if (j === undefined) { j = P.length / 3; H.set(k, j); P.push(o.p[3 * v], o.p[3 * v + 1], o.p[3 * v + 2]); Nn.push(o.n[3 * v], o.n[3 * v + 1], o.n[3 * v + 2]); Uu.push(o.u[2 * v], o.u[2 * v + 1]); } I.push(j); } const g = geo({ p: P, n: Nn, u: Uu }); g.setIndex(I); return g; }, whole = new THREE.Mesh(geoIdx(all), w); whole.userData.noShadow = true; grp.add(whole); { let on = true; Object.defineProperty(whole, 'visible', { get: () => on, set: v => { on = v; core.visible = !v; if (lg) lg.visible = !v; } }); whole.visible = true; } /* 렉 줄이기(사용자 11/12): 왁스가 통째로 덮여 있으면 속 사탕 키와 글자는 안 보여요. 그때는 그리지 않고, 껍질이 깨져 떨어질 때 다시 그려요(키 75개 x 2번 덜 그려요) */ /* 깨지기 전엔 껍질 한 덩어리로 그려요(그리기 호출을 줄여요) */
        caps[n] = { w, whole, parts: bins.filter(o => o.p.length).map(o => { const q = new THREE.Mesh(geo(o), w); q.userData.home = grp; q.userData.noShadow = true; q.visible = false; grp.add(q); return q; }) }; } });
    const crackFor = (i, st) => st ? tex[(st === 1 ? 1 : 2) + ((i * 7 + 3) % 4) * 2] : tex[0];
    const fly = (q, k) => { q.parent.remove(q); kit.board.add(q); const R = Math.random; q.position.set(k.cx, 0, k.cz); q.userData.v = [(R() - .5) * 2.2, .8 + R() * 1.6, .3 + R() * 1.6, (R() - .5) * 7, (R() - .5) * 7]; shards.push(q); };
    kit.onPress = (i, key) => { kit.stageNow = 0; const c = caps[i]; if (stage[i] >= 3) { if (stage.every(v => v >= 3)) { stage.fill(0); caps.forEach(q => { q.w.map = tex[0]; q.w.userData.wet = 1; q.w.needsUpdate = true; q.whole.visible = true; q.parts.forEach(m => { m.visible = false; if (m.parent !== m.userData.home) { const n = shards.indexOf(m); if (n >= 0) shards.splice(n, 1); kit.board.remove(m); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.userData.home.add(m); } }); }); } return; } stage[i]++; kit.stageNow = stage[i]; if (stage[i] < 3) { c.w.map = crackFor(i, stage[i]); c.w.needsUpdate = true; } if (stage[i] >= 2 && c.whole.visible) { c.whole.visible = false; c.parts.forEach(q => { q.visible = true; }); } if (stage[i] === 2) c.parts.filter(q => q.parent === q.userData.home).sort(() => Math.random() - .5).slice(0, 2 + (Math.random() * 2 | 0)).forEach(q => fly(q, key)); if (stage[i] === 3) c.parts.filter(q => q.parent === q.userData.home).forEach(q => fly(q, key)); };
    kit.tick = dt => { let live = false; for (const c of caps) { const m = c && c.w; if (!m || m.userData.wet <= 0) continue; m.userData.wet = Math.max(0, m.userData.wet - dt / 2.6); const e = m.userData.wet; m.roughness = .48 - .4 * e; m.clearcoat = .35 + .65 * e; m.clearcoatRoughness = .35 - .31 * e; live = true; } /* 젖은 왁스가 굳으며 무광이 돼요 */ for (let n = shards.length - 1; n >= 0; n--) { const sd = shards[n], v = sd.userData.v; v[1] -= 7 * dt; sd.position.x += v[0] * dt; sd.position.y += v[1] * dt; sd.position.z += v[2] * dt; sd.rotation.x += v[3] * dt; sd.rotation.z += v[4] * dt; if (sd.position.y < -3.2) { kit.board.remove(sd); shards.splice(n, 1); sd.position.set(0, 0, 0); sd.rotation.set(0, 0, 0); sd.visible = false; sd.userData.home.add(sd); } else live = true; } return live; };
    kit.waxy = true; return kit; }
  // 그냥 키보드: 크림색 글자 키 + 라벤더 기능키 + 분홍 포인트(Esc·Enter·Space), 또렷한 딸깍
  const KH = .5;
  return assemble({ layout: L, pitch, travel: .2, over: .1, keyOpts: { S: 5, Cn: 6, dishN: 7, KH, w0: .49, wt: .41, edge: .085, dish: -.02, colA: '#ffffff', colB: '#d9d0c4', rb: .17, rt: .14, foot: .04, cap: true },
    caseOpts: { color: '#f4eef8', plate: '#8f86a8', yL: .22, foot: .22, lipW: .17, rO: .42, lip: .1, flare: .03, shadow: .24, mat: () => phys({ roughness: .26, clearcoat: 1, clearcoatRoughness: .08 }) },
    env: { sky: '#dcd6e4', floor: '#b9b0c8', boxes: BRIGHT(1) }, light: { dir: [-4.6, 6.8, -3.4], key: 1.15, fill: .45, hemi: ['#fff8f4', '#e2dcef', .16], env: .7, shadow: .5 },
    makeKey(grp, body, U, n, mats, own) { const col = accent(n) ? '#ffaecb' : isMod(n) ? '#d6cdf3' : '#fbf6ec', m = hook(phys({ color: col, roughness: .34, clearcoat: .8, clearcoatRoughness: .14 }), U, [.08, .1]); grp.add(new THREE.Mesh(body, m)); mats.push(m); legend(grp, n, own, accent(n) ? '#a23a66' : '#6a5a78', KH + .026); } }); }
// ---- 스킨 키링(사용자 11/12): 키 네 개짜리 키링 하나에 윗면 스킨을 갈아 끼워요. ?kind=keycap-skin&skin=creampaw|ribbon|toast|macaron ----
export const SKIN_BG = { creampaw: '#f5ecdb', ribbon: '#fde8ee', toast: '#f4ead7', macaron: '#f1ece7', goldcrown: '#fdebe0' };
function skinKit(sk) {
  const id = SKIN_BG[sk] ? sk : 'creampaw', KH = .44, y0 = KH + .004, CELLS = { cells: [0, 1, 2, 3].map(z => ({ x: 0, z, w: 1, h: 1 })), cols: 1, rows: 4 };
  const glassCase = { glass: true, tint: '#efe6cf', spec: 2.2, color: '#f8f1e0', plate: '#f8f1e0', yL: .24, foot: .16, lipW: .15, rO: .3, lip: .08, flare: .01, shadow: .1 };
  const warm = { env: { sky: '#e6dcc6', floor: '#c9b999', boxes: BRIGHT(1.5, 2.2) }, light: { dir: [-3.6, 6.4, -2.6], key: 1.25, fill: .5, hemi: ['#fff6ea', '#e6d2ae', .2], env: .78, shadow: .5 } };
  const bright = (sky, floor, h2) => ({ env: { sky, floor, boxes: BRIGHT(1) }, light: { dir: [-3.8, 6.2, -2.4], key: 1.75, fill: .72, hemi: ['#fff8f6', h2, .2], env: .95, shadow: .62 } });
  const rings = col => (board, hx, hz, yL) => { const m = hook(phys({ roughness: .22, metalness: .9, clearcoat: .4, color: '#b9b9c6' }), newU(9, 10), [0, 0]), list = []; for (let i = 0; i < 3; i++) { const t = new THREE.TorusGeometry(.13, .036, 12, 32); if (i % 2) t.rotateY(Math.PI / 2); else t.rotateX(Math.PI / 2); t.translate(0, yL + .02, -hz - .08 - i * .2); list.push(solid(t, col)); } board.add(new THREE.Mesh(merge(list), m)); };
  const opts = (o, extra) => Object.assign({ KH, w0: .49, wt: .42, edge: .075, dish: -.018, rb: .15, rt: .13, foot: .04, cap: true }, o, extra);
  const matKey = (m, U, grp, mats, sss) => { const h = hook(m, U, sss || [.14, .1]); return h; };
  if (id === 'creampaw') {
    const P = [0, 1, 2, 3].map(() => paw(y0)), pk = C('#f49ab8'), pl = C('#fbc4d4'), ph = C('#f7adc6');
    P.forEach(a => { a.gloss.forEach(g => paint(g, (x, y, z) => ph.clone().lerp(pk, .5).lerp(pl, sstep(.02, .14, y - y0)))); a.gel.forEach(g => paint(g, () => C('#fff0f4'))); });
    return assemble({ layout: CELLS, upright: true, travel: .17, over: .12, keyOpts: opts({ colA: '#fff7e0', colB: '#ecd9a8' }), caseOpts: glassCase, ...warm, decor: rings('#d9d9e2'),
      makeKey(grp, body, U, i, mats) { const m = hook(phys({ roughness: .36, clearcoat: .7, clearcoatRoughness: .16 }), U, [.14, .1]); grp.add(new THREE.Mesh(body, m)); mats.push(m);
        const g = hook(phys({ roughness: .4, clearcoat: .55, clearcoatRoughness: .25 }), U, [.12, .3]); addParts(grp, P[i].gel, g); mats.push(g); const gl = hook(phys({ roughness: .28, clearcoat: .9, clearcoatRoughness: .1 }), U, [.1, .3]); addParts(grp, P[i].gloss, gl); mats.push(gl); } }); }
  if (id === 'ribbon') {
    const red = '#ec4f78', dark = '#cf3a63', bows = [0, 1, 2, 3].map(k => { const list = [], y = y0 + .035, sq = .62, rot = [.12, -.1, .08, -.14][k];
      for (const s of [-1, 1]) { const pts = []; for (let t = 0; t < 8; t++) { const a = t / 8 * TAU; pts.push([s * (.17 - .17 * Math.cos(a)), y + .02 * Math.sin(a / 2) + (t % 4 === 2 ? .012 : 0), .115 * Math.sin(a) * (s > 0 ? 1 : 1)]); } list.push(solid(tube(pts, () => .03, { nr: 10, ns: 40, closed: true, ySquash: sq }), red)); }
      for (const s of [-1, 1]) list.push(solid(tube([[s * .03, y - .004, .03], [s * .08, y - .006, .15], [s * .15, y - .01, .27]], t => .03 * (1 - t * .25), { nr: 10, ns: 24, ySquash: .45 }), dark));
      const kn = ball(.058, 1, .72, .92, 24, 14); kn.translate(0, y + .012, 0); list.push(solid(kn, dark)); list.forEach(g => { g.rotateY(rot); g.translate(0, 0, -.05); }); return list; });
    return assemble({ layout: CELLS, upright: true, travel: .17, over: .14, keyOpts: opts({ colA: '#ffffff', colB: '#fbe3ea' }), caseOpts: { color: '#f7a9c0', plate: '#c75a7c', yL: .22, foot: .2, lipW: .17, rO: .34, lip: .09, flare: .012, shadow: .22, mat: () => phys({ roughness: .22, clearcoat: 1, clearcoatRoughness: .07 }) }, ...bright('#e9d9de', '#d9bcc6', '#f4d4de'), decor: rings('#cfcfd8'),
      makeKey(grp, body, U, i, mats) { const m = hook(phys({ roughness: .26, clearcoat: .9, clearcoatRoughness: .1 }), U, [.1, .1]); grp.add(new THREE.Mesh(body, m)); mats.push(m); const r = hook(phys({ roughness: .24, clearcoat: 1, clearcoatRoughness: .06 }), U, [.12, .2], 0, 1.06); addParts(grp, bows[i], r); mats.push(r); } }); }
  if (id === 'toast') { // 사진처럼(사용자 11/12): 키 자체가 빵. 윗면 가운데는 노릇한 갈색, 가장자리·옆면 아래로 갈수록 크림색, 고운 점무늬, 수지처럼 반짝
    const TK = .5, cream = C('#fff3e0'), gold = C('#c3925c'), deep = C('#8c5a30'), spot = C('#6a3812');
    return assemble({ layout: CELLS, upright: true, travel: .17, over: .05, keyOpts: { KH: TK, w0: .49, wt: .44, edge: .13, dish: -.05, dishN: 40, S: 14, Cn: 12, colA: '#fff5e6', colB: '#fff5e6', rb: .2, rt: .2, foot: .04, cap: true }, caseOpts: glassCase, ...warm, decor: rings('#d9d9e2'),
      makeKey(grp, body, U, i, mats) { const g = body.clone();
        paint(g, (x, y, z) => { const h = sstep(TK * .5, TK * 1.02, y - z * .04), d = Math.hypot(x, z * 1.05 + .03) / .44, b = h * (1 - .5 * sstep(.62, 1.25, d)); return cream.clone().lerp(gold, sstep(.06, .6, b)).lerp(deep, sstep(.62, 1, b) * .45 * (1 - sstep(.1, .7, d))); }); /* 노릇한 색이 윗면 가장자리를 넘어 옆면 위쪽까지 흘러내려요(아래쪽 절반은 크림색) */ /* 사진처럼 뿌린 듯 매끈한 색 변화(무늬를 넣으면 털처럼 지글거려요) */
        const m = hook(phys({ roughness: .32, clearcoat: .7, clearcoatRoughness: .18 }), U, [.08, .05]); grp.add(new THREE.Mesh(g, m)); mats.push(m); } }); }
  if (id === 'goldcrown') { // 12/23 이번 주 키캡 대회 선물: 황금 키캡 위에 도톰한 분홍 왕관, 끝마다 금구슬
    const shape = new THREE.Shape(), P = [[-.27, .19], [-.3, -.13], [-.145, .015], [0, -.235], [.145, .015], [.3, -.13], [.27, .19]]; // x, z(위쪽이 -)
    P.forEach(([x, z], i) => i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)); shape.closePath();
    const crowns = [0, 1, 2, 3].map(() => { const g = new THREE.ExtrudeGeometry(shape, { depth: .035, bevelEnabled: true, bevelThickness: .034, bevelSize: .034, bevelSegments: 6, curveSegments: 4 }); g.rotateX(-Math.PI / 2); g.translate(0, y0 + .02, 0);
      const pink = [solid(g, '#f5317f')], gold = []; [[-.3, -.15], [0, -.26], [.3, -.15]].forEach(([x, z], i) => { const b = ball(i === 1 ? .062 : .052, 1, .8, 1, 20, 14); b.translate(x, y0 + .062, z); gold.push(solid(b, '#ffd34d')); });
      [[-.13, .115, .036], [0, .105, .046], [.13, .115, .036]].forEach(([x, z, r]) => { const b = ball(r, 1, .7, 1, 18, 12); b.translate(x, y0 + .088, z); gold.push(solid(b, '#fff3d6')); }); return { pink, gold }; });
    return assemble({ layout: CELLS, upright: true, travel: .17, over: .14, keyOpts: opts({ colA: '#ffd43c', colB: '#e09a12' }), caseOpts: { color: '#ffb3d1', plate: '#c75a8c', yL: .22, foot: .2, lipW: .17, rO: .34, lip: .09, flare: .012, shadow: .22, mat: () => phys({ roughness: .2, clearcoat: 1, clearcoatRoughness: .06 }) }, ...bright('#efdfe0', '#e2bfa8', '#f6dcc0'), decor: rings('#e8c25a'),
      makeKey(grp, body, U, i, mats) { const m = hook(phys({ roughness: .19, metalness: .6, clearcoat: 1, clearcoatRoughness: .05 }), U, [.03, .03]); grp.add(new THREE.Mesh(body, m)); mats.push(m);
        const r = hook(phys({ roughness: .22, clearcoat: 1, clearcoatRoughness: .05 }), U, [.12, .22], 0, 1.05); addParts(grp, crowns[i].pink, r); mats.push(r); const g = hook(phys({ roughness: .18, metalness: .35, clearcoat: 1, clearcoatRoughness: .05 }), U, [.06, .08]); addParts(grp, crowns[i].gold, g); mats.push(g); } }); }
  const MAC = ['#d8e6a8', '#f4bccf', '#a9d2c6', '#a6c8e8'];
  return assemble({ layout: CELLS, upright: true, travel: .17, over: .03, keyOpts: opts({ colA: '#ffffff', colB: '#efefef', wt: .43, edge: .1, rb: .2, rt: .18, dish: -.006 }), caseOpts: { color: '#eeeae6', plate: '#c9c1ba', yL: .22, foot: .2, lipW: .17, rO: .34, lip: .09, flare: .012, shadow: .22, mat: () => phys({ roughness: .5, clearcoat: .3, clearcoatRoughness: .3 }) }, ...bright('#e6e0da', '#d2c8bf', '#f0e2d8'), decor: rings('#c9c9d2'),
    makeKey(grp, body, U, i, mats) { const m = hook(phys({ color: MAC[i], vertexColors: false, roughness: .62, clearcoat: .12, clearcoatRoughness: .5 }), U, [.16, .1]); grp.add(new THREE.Mesh(body, m)); mats.push(m); } }); }
KITS['keycap-skin'] = () => skinKit(window.__kcSkin || new URLSearchParams(location.search).get('skin') || (() => { try { return localStorage.getItem('keycap-skin-last'); } catch (e) { return ''; } })()); // 12/23 화면이 정한 스킨을 그대로(아직 못 받은 황금 왕관은 화면이 걸러요)
// 12/13 아스트라: 사진의 아크릴 컵 안에 고정 접점과 움직이는 청축을 따로 조립해요.
function switchKit() {
  const board = new THREE.Group(), carriage = new THREE.Group();
  board.add(carriage);
  const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    part.receiveShadow = !material.transmission;
    part.castShadow = part.receiveShadow;
    parent.add(part);
    return part;
  };
  const plastic = (color, roughness, extra) => new THREE.MeshPhysicalMaterial({
    color, roughness, ...extra
  });
  const acrylic = plastic('#ffffff', .027, { transmission: 1, thickness: .125, ior: 1.49,
    clearcoat: .12, clearcoatRoughness: .04 });
  const guide = acrylic.clone();
  guide.thickness = .065;
  const ivory = plastic('#f7f4e7', .33);
  const blue = plastic('#186baf', .28);
  const silver = plastic('#d3d1ca', .16, { metalness: 1 });
  const brass = plastic('#c9ab67', .21, { metalness: .88 });
  const cellSeam = plastic('#514f52', .32, { metalness: .76 });

  // 12/13 아스트라 2차: 돔 안팎의 곡면이 얇은 아래 테두리에서 이어진다.
  const capY = .48, KH = 1.54, yB = -1.38;
  // 12/13 사용자 실물 윗면 사진: 모서리 둥근 네모 + 윗면 가운데가 오목한 접시(돔 아님)
  const contour = [
    [0,1.29],[.22,1.295],[.42,1.31],[.57,1.32],[.65,1.29],[.71,1.20],[.76,1.02],[.80,.80],[.845,.53],
    [.86,.49],[.883,.48],[.905,.49],[.912,.512],[.90,.66],[.88,.86],
    [.85,1.06],[.81,1.24],[.77,1.36],[.72,1.425],[.66,1.448],[.56,1.432],[.40,1.41],[.20,1.396],[0,1.392]
  ];
  const curve = new THREE.SplineCurve(contour.map(([r,y]) => new THREE.Vector2(r,y)));
  const domeRings = curve.getPoints((contour.length-1)*4).map(({x:r,y}) => {
    const w = Math.max(.0001,r);
    const t = Math.min(1, Math.max(0, (y-.6)/(1.45-.6)));
    return [w, y, w*(.30+.22*t)]; /* 12/13 사용자 '키캡이 네모났지 않아': 아래는 모서리 둥근 네모, 위로 갈수록 둥글게 */
  });
  const capBody = loft(domeRings, { S: 4, Cn: 20 });
  const uv = capBody.attributes.uv, pos = capBody.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const radial = Math.hypot(x,z);
    const scale = .67 * (1 + .76*(KH-pos.getY(i))/Math.max(.05,radial));
    uv.setXY(i, x*scale, z*scale);
  }
  const grain = grainTex('grain');
  const capMat = plastic('#a6d6f3', .255, { normalMap: grain,
    normalScale: new THREE.Vector2(.28,.28), clearcoat: .39, clearcoatRoughness: .22, ior:1.49 });
  const cap = add(carriage, capBody, capMat);
  const spill = { value:new THREE.Color() }, strength = { value:0 };
  const penetration = { value:3.2 };
  // 12/13 아스트라 2차: 같은 LED 색과 잔광을 재질별 산란 거리로 돔과 바닥에 전달한다.
  function lightShader(material, lighting) {
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { spill, strength, penetration });
      shader.vertexShader = 'varying vec3 partPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\npartPos = position;');
      shader.fragmentShader = 'varying vec3 partPos; uniform vec3 spill; uniform float strength; uniform float penetration;\n' +
        shader.fragmentShader.replace('#include <opaque_fragment>', lighting + '\n#include <opaque_fragment>');
    };
    material.customProgramCacheKey = () => lighting;
  }
  const BRIGHT = 1.6;
  lightShader(capMat, `
    float rise = max(0.,partPos.y-.48);
    float pool = exp(-1.8*dot(partPos.xz-vec2(.08,.35),partPos.xz-vec2(.08,.35)));
    float scatter = strength * exp(-penetration*rise) * (.49+.51*pool);
    float lip = exp(-22.*rise) * (.32+.68*pool) * strength;
    outgoingLight = mix(outgoingLight, spill*(.79+.19*pool), min(scatter*.83,.92)) + spill*(scatter*.31+lip*.27);
  `);
  const finishes = [
    {id:'sky', label:'하늘', color:'#a6d6f3'},
    {id:'clear', label:'투명', color:'#ffffff'},
    {id:'white', label:'하양', color:'#fffaf3'},
    {id:'yellow', label:'노랑', color:'#f6de91'},
    {id:'pink', label:'핑크', color:'#f5b5c8'},
    {id:'lavender', label:'연보라', color:'#c9b7ee'},
    {id:'mint', label:'민트', color:'#a6dfc9'}
  ];
  function setFinish(finish) {
    const clear = finish.id === 'clear', milk = finish.id === 'white';
    capMat.color.set(finish.color);
    capMat.transmission = clear ? 1 : milk ? .35 : 0;
    capMat.thickness = clear ? .11 : .42;
    capMat.roughness = clear ? .067 : milk ? .40 : .255;
    capMat.normalScale.setScalar(clear ? .007 : milk ? .13 : .28);
    capMat.clearcoatRoughness = clear ? .045 : .22;
    capMat.depthWrite = !clear;
    socketGlints.visible = clear;
    cap.castShadow = !clear;
    cap.receiveShadow = !clear;
    penetration.value = clear ? 1.65 : milk ? .95 : 3.2;
  }

  const shell = add(board, caseGeo({ W: 1, Wi: .875, yB, yL: -.07, yP: -1.185,
    rO: .088, lip: .025, flare: .006, kr: .42 }), acrylic);
  shell.renderOrder = 2;
  // 평평한 면은 무색으로 투과시키고, 모따기와 두꺼운 바닥에 색이 모이게 한다.
  lightShader(acrylic, `
    vec2 sides = abs(partPos.xz);
    float corners = smoothstep(.72,.97,min(sides.x,sides.y));
    float base = exp(-14.*abs(partPos.y+1.30));
    float lip = exp(-6.*abs(partPos.y+.09));
    float glint = exp(-50.*abs(partPos.y+1.33)) * (.18+.82*corners);
    float reflection = .09 + .34*lip + base*(.23+.40*corners) + .12*corners + .36*glint;
    float tint = strength*reflection;
    outgoingLight = mix(outgoingLight,spill,min(tint*.76,.9)) + spill*tint*.39;
  `);
  acrylic.depthWrite = false;
  const frame = (parent, outer, inner, y, height, radius, mat) => {
    const b = .018;
    return add(parent, loft([
      [inner,y,radius*.55], [outer-b,y,radius], [outer,y+b,radius],
      [outer,y+height-b,radius], [outer-b,y+height,radius],
      [inner+b,y+height,radius*.55], [inner,y+height-b,radius*.55],
      [inner,y+b,radius*.55], [inner,y,radius*.55]
    ]), mat);
  };
  // 안쪽 바닥의 사출 턱은 좁은 두 모따기에서만 주변 빛을 되비춘다.
  const baseLip = glassLayer(loft([[.858,-1.196,.059],[.939,-1.21,.073],
    [.954,-1.227,.078],[.958,-1.314,.078],[.948,-1.331,.075],[.925,-1.335,.068],
    [.912,-1.32,.066],[.912,-1.238,.066],[.858,-1.211,.059],[.858,-1.196,.059]]),
    THREE.FrontSide,'#f3f6f8',.028,1.18);
  baseLip.renderOrder = 4; board.add(baseLip);
  const post = loft([[.001,0,0],[.077,.012,.018],[.077,.98,.018],[.066,1.01,.014],[.001,1.01,0]]);
  for (const x of [-.86,.86]) for (const z of [-.85,.85]) {
    const rib = glassLayer(post,THREE.FrontSide,'#ffffff',.017,.7);
    rib.position.set(x,-1.18,z); rib.renderOrder = 4; board.add(rib);
  }
  frame(board,.851,.483,-.235,.18,.08,ivory);
  frame(board,.617,.476,-.058,.075,.054,ivory);
  const box = (parent, mat, w,h,d,x,y,z) => add(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  for (const x of [-.69,.69]) for (const z of [-.67,.67]) {
    const latch = loft([[.001,0,0],[.095,.006,.035],[.132,.043,.04],
      [.151,.19,.044],[.15,.31,.044],[.001,.31,0]]);
    add(board,latch,ivory,x,-.51,z);
    box(board,guide,.17,.11,.29,x,-.49,z);
  }

  // 투명 가이드와 파란 재킷이 키캡을 따라 흰 틀 안으로 들어가요.
  const stem = frame(carriage,.452,.341,-.15,.74,.072,guide);
  const insideGuide = glassLayer(stem.geometry, THREE.BackSide, '#bbd2db', .12, 1.4);
  guide.depthWrite = false;
  insideGuide.renderOrder = 3; carriage.add(insideGuide);
  for (const x of [-.118,.118]) {
    const rail = loft([[.001,0,0],[.029,.017,.007],[.029,.47,.008],[.021,.49,.005],[.001,.49,0]]);
    const face = glassLayer(rail,THREE.FrontSide,'#b7c3ca',.16,1.4);
    face.position.set(x,.004,.454); face.renderOrder = 4; carriage.add(face);
  }
  for (const x of [-.37,.37]) {
    box(carriage,guide,.081,.53,.12,x,.17,.41);
  }
  add(carriage,new THREE.CylinderGeometry(.15,.14,.52,32),ivory,0,.14,0);
  frame(carriage,.342,.235,.275,.16,.043,blue);
  // 맑은 캡을 통해 보이는 십자 스템과 돔 안쪽의 결합 소켓.
  box(carriage,blue,.235,.34,.081,0,.565,0);
  box(carriage,blue,.081,.34,.235,0,.565,0);
  const socketProfile = [[.13,.61],[.161,.61],[.176,.63],[.169,.85],
    [.155,1.20],[.205,1.255],[.217,1.292],[.118,1.292], /* 12/13: 접시 윗면에 맞춰 낮춤 */[.124,.635],[.13,.61]];
  const socket = add(carriage,new THREE.LatheGeometry(socketProfile.map(([r,y]) =>
    new THREE.Vector2(r,y)),48),guide);
  socket.renderOrder = 1;
  const socketGlints = glassLayer(socket.geometry,THREE.FrontSide,'#f0f5f8',.034,.8);
  socketGlints.renderOrder = 4; socketGlints.visible = false; carriage.add(socketGlints);
  for (const x of [-.274,.274]) box(carriage,blue,.11,.22,.36,x,.23,0);
  const cyl = (parent, mat, top, bottom, h, y) =>
    add(parent,new THREE.CylinderGeometry(top,bottom,h,72),mat,0,y,0);
  cyl(carriage,ivory,.20,.18,.64,-.23);
  cyl(carriage,ivory,.34,.31,.055,-.495);
  cyl(board,silver,.727,.699,.104,-1.126);
  cyl(board,ivory,.151,.196,.43,-.76);
  add(board,ball(.189,1,.61,1,36,20),ivory,0,-.911,0);
  cyl(board,cellSeam,.709,.709,.024,-1.066);
  cyl(board,silver,.674,.716,.047,-1.037);
  const rolled = add(board,new THREE.TorusGeometry(.686,.019,10,80),silver,0,-1.023,0);
  rolled.rotation.x = Math.PI / 2;
  const cellRim = silver.clone();
  lightShader(cellRim, `
    float reflection = strength * smoothstep(-.48,.47,partPos.y) * (.55+.45*cos(partPos.x*5.));
    outgoingLight = mix(outgoingLight,spill,reflection*.8) + spill*reflection*.58;
  `);
  for (const radius of [.62,.659]) {
    const rim = add(board,new THREE.TorusGeometry(radius,.008,8,72),cellRim,0,-1.011,0);
    rim.rotation.x = Math.PI / 2;
  }
  const baseY = -.997, coilHeight = .63;
  cyl(carriage,silver,.28,.25,.035,-.36);
  const coilPath = [];
  for (let i = 0; i <= 100; i++) {
    const t = i/100, a = t * TAU * 4.25;
    coilPath.push([.257*Math.cos(a),coilHeight*t,.257*Math.sin(a)]);
  }
  const coil = add(board,tube(coilPath, () => .018, { nr: 8, ns: 170 }),silver,0,baseY,0);
  // 얇은 판을 절곡한 접점과 원판 테두리까지 이어지는 앞쪽 다리.
  const leaf = (path, width, depth, mat) => {
    const pts = path.map(p => new V3(...p));
    for (let i = 1; i < pts.length; i++) {
      const delta = pts[i].clone().sub(pts[i-1]), mid = pts[i].clone().lerp(pts[i-1],.5);
      const strip = box(board,mat,width,delta.length()+.008,depth,mid.x,mid.y,mid.z);
      strip.quaternion.setFromUnitVectors(new V3(0,1,0),delta.normalize());
    }
  };
  leaf([[-.51,-1.01,.28],[-.59,-.91,.29],[-.54,-.51,.27],[-.36,-.35,.21]],.067,.021,brass);
  leaf([[.06,-1.12,.702],[.08,-1.01,.705],[.075,-.57,.53],[.065,-.38,.47]],.043,.024,silver);
  box(board,silver,.82,.033,.12,0,-.427,.42);

  // 옆면의 아크릴 귀에는 구멍을 뚫고 작은 연결 링과 겹고리를 걸어요.
  const ear = new THREE.Shape();
  ear.moveTo(-.035,-.16); ear.lineTo(.175,-.16); ear.quadraticCurveTo(.32,-.16,.32,0);
  ear.quadraticCurveTo(.32,.16,.175,.16); ear.lineTo(-.035,.16); ear.closePath();
  const hole = new THREE.Path(); hole.absarc(.167,0,.077,0,TAU,true); ear.holes.push(hole);
  const tab = new THREE.ExtrudeGeometry(ear,{ depth:.093, bevelEnabled:true, bevelThickness:.012, bevelSize:.012, bevelSegments:3, curveSegments:24 });
  tab.rotateX(-Math.PI/2); add(board,tab,acrylic,.97,-.44,-.14);
  const link = add(board,new THREE.TorusGeometry(.112,.019,10,48),silver,1.15,-.48,-.14);
  link.rotation.y = .52;
  const ringPts = [];
  for (let i=0;i<=96;i++) {
    const t=i/96, a=TAU*1.72*t + 1.86;
    ringPts.push([.29*Math.cos(a),.35*Math.sin(a),.056*t]);
  }
  const ring = add(board,tube(ringPts,()=>.023,{nr:10,ns:120}),silver,1.23,-.89,-.14);
  ring.rotation.y = -.72; ring.rotation.z = .17;

  const lens = plastic('#e7edf0', .2, { clearcoat:.65 });
  const amberBlend = { value:0 };
  lens.onBeforeCompile = shader => {
    shader.uniforms.amberBlend = amberBlend;
    shader.vertexShader = 'varying float lensX;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nlensX = position.x;');
    shader.fragmentShader = 'varying float lensX; uniform float amberBlend;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
       totalEmissiveRadiance = mix(totalEmissiveRadiance, vec3(.49,1.,.12),amberBlend * smoothstep(.03,.45,-lensX));`);
  };
  frame(board,.566,.457,-.055,.139,.094,lens);
  const diffuser = frame(board,.668,.561,-.058,.107,.108,guide);
  diffuser.renderOrder = 1;
  const lamp = new THREE.PointLight(0xffffff,0,2.65,2);
  lamp.position.set(.12,.128,.57); board.add(lamp);
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = haloCanvas.height = 64;
  const brush = haloCanvas.getContext('2d'), bloom = brush.createRadialGradient(32,32,0,32,32,32);
  bloom.addColorStop(0,'rgba(255,255,255,.92)');
  bloom.addColorStop(.22,'rgba(255,255,255,.55)');
  bloom.addColorStop(.6,'rgba(255,255,255,.16)');
  bloom.addColorStop(1,'rgba(255,255,255,0)');
  brush.fillStyle = bloom; brush.fillRect(0,0,64,64);
  const haloMap = new THREE.CanvasTexture(haloCanvas);
  const haloMat = new THREE.SpriteMaterial({ map:haloMap, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending });
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(.06,.016,.697); halo.scale.set(.95,.25,1);
  halo.renderOrder = 5; board.add(halo);
  const die = plastic('#dbdcdc',.21);
  const diode = box(board,die,.24,.045,.085,.055,.014,.641);
  diode.castShadow = false;
  const shadow = groundShadow(.95,.32); shadow.position.y = yB-.004; board.add(shadow);
  const backdrop = document.createElement('canvas');
  backdrop.width = 256; backdrop.height = 512;
  const bg = backdrop.getContext('2d'), wash = bg.createLinearGradient(35,0,235,512);
  wash.addColorStop(0,'#d3d9df'); wash.addColorStop(.57,'#ede7e0'); wash.addColorStop(1,'#d5c9c2');
  bg.fillStyle = wash; bg.fillRect(0,0,256,512);
  const background = new THREE.CanvasTexture(backdrop);
  background.colorSpace = THREE.SRGBColorSpace;
  ivory.onBeforeCompile = shader => {
    shader.uniforms.spill = spill; shader.uniforms.strength = strength;
    shader.vertexShader = 'varying vec3 switchPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nswitchPos = (modelMatrix * vec4(transformed,1.)).xyz;');
    shader.fragmentShader = 'varying vec3 switchPos; uniform vec3 spill; uniform float strength;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float falloff = strength * exp(-1.18*abs(switchPos.y+.06) - .72*length(switchPos.xz-vec2(.08,.37)));
        diffuseColor.rgb *= mix(vec3(1.),spill,falloff*.94);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += spill * falloff * .4;');
  };
  const colors = ['#62caff','#5844ff','#11dfc3','#ff862c'].map(C);
  let index = -1, energy = 0, after = 0, activeKey, holdT = 0, nextT = 0; const tgt = new THREE.Color(); /* 12/13 사용자 '꾹 누르고 있으면 불빛 바뀌게' */
  return {
    finishes, setFinish, board, background, half:1.55, halfZ:1, KH, yB, yTop:KH, viewAngle:74, targetY:.015,
    keys:[{ g:carriage, U:newU(0,KH), mats:[capMat], cx:0, cz:0, hw:.91, hz:.91, hitMinY:capY-.42 }],
    light:{ dir:[-3.8,5.4,3.2], key:1.35, fill:.34, hemi:['#f0f6ff','#c9b7ac',.36], env:.9, shadow:.45 },
    env:{ sky:'#b2b6b9', floor:'#79716b', boxes:[...STUDIO, [9,0,9,2,19,'#ffffff',3],
      [-6,5,12,3.4,7.2,'#fffefa',4.8,1],[-8,0,8,3.5,12,'#201e20',1],[-9,-2,2,4,8,'#fff3da',2.4],[3,-3,11,6,1.1,'#ffffff',3.5]] },
    makeEnv,
    onPress(i, k) {
      activeKey=k; index=(index+1)%colors.length; energy=1; after=.12;
      lamp.color.copy(colors[index]); tgt.copy(lamp.color); lens.emissive.copy(lamp.color); holdT=0; nextT=.6;
    },
    tick(dt) {
      if (!activeKey) return false;
      coil.scale.y = Math.max(.1,1-activeKey.d/coilHeight);
      const fading = energy > 0 && !activeKey.fingers;
      const holding = !!activeKey.fingers && energy > 0;
      if (holding) { holdT+=dt; if (holdT>=nextT) { nextT+=.45; index=(index+1)%colors.length; tgt.copy(colors[index]); } lamp.color.lerp(tgt, 1-Math.exp(-dt*9)); lens.emissive.copy(lamp.color); }
      if (fading) { after-=dt; if (after<=0) energy=Math.max(0,energy-dt*3.8); }
      const glow=energy*energy;
      amberBlend.value=index===3 ? glow : 0;
      spill.value.copy(lamp.color); strength.value=glow*BRIGHT; /* 12/13 사용자 '불빛 더 밝게': 1.6배 */
      baseLip.material.emissive.copy(lamp.color).multiplyScalar(glow*.55*BRIGHT);
      socketGlints.material.emissive.copy(lamp.color).multiplyScalar(glow*.8*BRIGHT);
      haloMat.color.copy(lamp.color); haloMat.opacity=Math.min(1,glow*.82*BRIGHT);
      die.emissive.copy(lamp.color).multiplyScalar(glow*3.4*BRIGHT);
      lens.color.set('#e7edf0').lerp(lamp.color,glow*.94);
      lens.emissiveIntensity=glow*1.45*BRIGHT; lamp.intensity=glow*1.25*BRIGHT*1.4;
      return fading || holding;
    },
    dispose() {
      grain.dispose(); shadow.material.map.dispose(); haloMap.dispose(); background.dispose();
      const geometries = new Set(), materials = new Set();
      board.traverse(p => {
        if (p.isMesh) geometries.add(p.geometry);
        if (p.material) materials.add(p.material);
      });
      geometries.forEach(g => g.dispose()); materials.forEach(m => m.dispose()); lamp.dispose();
    }
  };
}
KITS['keycap-switch'] = switchKit;
export const buildKit = kind => (KITS[kind] || KITS.keycap)();
