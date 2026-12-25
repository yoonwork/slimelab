/* 노래 젤리·고양이의 3D 몸(12/21 사용자 "완전히 똑같아 해줘 … 모양말이야").
   동그란 달걀 머리 + 가는 목 + 목 앞의 까만 터치 줄. 머리는 가운데가 빙 둘러 갈라져 있고, 볼을 쥐면 뒤쪽을 축으로 위아래 껍질이 쩍 벌어져요.
   얼굴은 우리 젤리·고양이 그대로(다른 회사 캐릭터·이름은 안 씀). 화면 px = 3D 단위라서 손가락 자리와 그림이 딱 맞아요 */
import * as THREE from './three.module.min.js';
const TONE = {
  pink: { body: '#ff8fbb', lip: '#ffb3d2', in: '#e2356c', deep: '#8e1440', core: '#ff6f9b', blush: '#ff5b95' },
  soda: { body: '#7fcdf6', lip: '#b4e6ff', in: '#2f86c4', deep: '#0f3f6b', core: '#5db4ea', blush: '#ff9cc0' },
  grape: { body: '#b795f2', lip: '#d8c4ff', in: '#7a4bc8', deep: '#35196e', core: '#9d74e6', blush: '#ff8fc4' },
  cat: { body: '#fbf6f6', lip: '#ffffff', in: '#f0708f', deep: '#8a2f4b', core: '#ff9db6', blush: '#ffa3bd' }
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const RN = .17, SEAM = .02, ZH = -.3, PHM = 1.5, UP = .47, DN = .42, TH = .1, HK = 1.07;   // 목 굵기, 갈라진 선 높이, 벌어지는 축, 갈라진 폭, 위·아래 벌어지는 각
const open = { v: 0 };
/* 껍질 위의 한 점: 위/아래(sgn), 방향 ph(0=앞), 높이 각 e, 바깥 0 / 안쪽 1 */
function base(sgn, e, inner) {
  const k = 1 - TH * inner;
  if (sgn > 0) { let r = Math.pow(Math.cos(e), .94) * k, y = SEAM + Math.sin(e) * 1.0 * k; if (!inner) r = Math.pow(Math.pow(Math.max(r, 0), 3.2) + Math.pow(RN, 3.2), 1 / 3.2); return [r, y]; }
  const r = Math.pow(Math.max(0, Math.cos(e)), .8) * k, y = SEAM - Math.sin(e) * 1.0 * k; return [r, Math.max(y, -.965 * k + .0)];
}
function bend(o, sgn, ph, r, y, w) {   // 뒤쪽 축으로 돌려 벌리기
  const a = Math.abs(ph) / PHM, W = a >= 1 ? 0 : Math.pow(Math.cos(a * Math.PI / 2), .62), th = sgn * open.v * (sgn > 0 ? UP : DN) * W * w;
  const x = Math.sin(ph) * r, z = Math.cos(ph) * r, dy = y - SEAM, dz = z - ZH, c = Math.cos(th), s = Math.sin(th);
  o[0] = x * (1 - .05 * open.v * w); o[1] = SEAM + dy * c + dz * s; o[2] = ZH + dz * c - dy * s; return o;
}
const wOut = (sgn, e) => sgn > 0 ? Math.pow(1 - ss(.15, 1.45, e), 1) : Math.pow(1 - ss(.1, 1.35, e), 1);
const T0 = [0, 0, 0], T1 = [0, 0, 0], T2 = [0, 0, 0];
const surf = (o, sgn, ph, e, lift = 0) => { const [r, y] = base(sgn, e, 0); return bend(o, sgn, ph, r + Math.cos(e) * lift, y + sgn * Math.sin(e) * lift, wOut(sgn, e)); };
function frameAt(m, sgn, ph, e, lift) {   // 껍질 위에 얹는 것(눈·코·귀)의 자리와 방향
  surf(T0, sgn, ph, e, lift); surf(T1, sgn, ph + .02, e, lift); surf(T2, sgn, ph, e + .02, lift);
  const X = new THREE.Vector3(T1[0] - T0[0], T1[1] - T0[1], T1[2] - T0[2]).normalize(), Y = new THREE.Vector3(T2[0] - T0[0], T2[1] - T0[1], T2[2] - T0[2]).normalize(), Z = new THREE.Vector3().crossVectors(X, Y).normalize(); Y.crossVectors(Z, X);
  m.matrix.makeBasis(X, Y, Z).setPosition(T0[0], T0[1], T0[2]); m.matrixAutoUpdate = false; m.matrixWorldNeedsUpdate = true;
}
class Shell {   // 갈라진 껍질 반쪽: 안쪽 면 → 둥근 입술 → 바깥 면
  constructor(sgn) { this.sgn = sgn; const M = this.M = 96, rows = this.rows = [];
    for (let i = 10; i >= 1; i--) rows.push({ e: i / 10 * 1.15, inner: 1, c: i });                       // 안쪽
    for (let i = 0; i <= 6; i++) rows.push({ lip: Math.PI - i / 6 * Math.PI, c: 0 });                    // 입술(두께)
    for (let i = 1; i <= 30; i++) rows.push({ e: Math.pow(i / 30, 1.08) * Math.PI / 2, c: -1 });
    if (sgn > 0) for (let i = 1; i <= 2; i++) rows.push({ up: i * .05, c: -1 });
    const n = rows.length * (M + 1), g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(n * 3); this.nor = new Float32Array(n * 3); this.col = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    const ix = []; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < M; i++) { const a = j * (M + 1) + i, b = a + 1, c = a + M + 1, d = c + 1; sgn > 0 ? ix.push(a, b, c, b, d, c) : ix.push(a, c, b, b, c, d); } g.setIndex(ix);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3); }
  point(o, row, ph) { const s = this.sgn;
    if (row.lip != null) { const q = TH / 2, r = 1 - q + q * Math.cos(row.lip), y = SEAM + s * .028 * (1 - Math.sin(row.lip)); return bend(o, s, ph, r, y, 1); }
    if (row.up) { const [r, y] = base(s, Math.PI / 2, 0); return bend(o, s, ph, r, y + row.up, 0); }
    const [r, y] = base(s, row.e, row.inner || 0); return bend(o, s, ph, r, y + (row.e < .2 ? s * .028 * (1 - row.e / .2) : 0), wOut(s, row.e)); }
  update() { const { M, rows, pos, nor } = this, o = [0, 0, 0]; let k = 0;
    for (const row of rows) for (let i = 0; i <= M; i++) { this.point(o, row, -Math.PI + i / M * Math.PI * 2); pos[k++] = o[0]; pos[k++] = o[1]; pos[k++] = o[2]; }
    this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals(); const w = (M + 1) * 3, N = this.g.attributes.normal.array;
    for (let j = 0; j < rows.length; j++) { const a = j * w, b = a + M * 3; let x = N[a] + N[b], y = N[a + 1] + N[b + 1], z = N[a + 2] + N[b + 2]; const l = Math.hypot(x, y, z) || 1; N[a] = N[b] = x / l; N[a + 1] = N[b + 1] = y / l; N[a + 2] = N[b + 2] = z / l; } }
  paint(t) { const A = new THREE.Color(t.body), L = new THREE.Color(t.lip), I = new THREE.Color(t.in), D = new THREE.Color(t.deep), c = new THREE.Color(), { M, rows, col } = this; let k = 0;
    for (const row of rows) { if (row.c < 0) c.copy(A); else if (row.lip != null) c.copy(row.lip > 2.2 ? I : L).lerp(A, row.lip < 1 ? .6 : 0); else c.copy(I).lerp(D, Math.pow(row.c / 10, .8) * .75); const back = row.lip > .9 || row.c > 0; for (let i = 0; i <= M; i++) { const q = back && row.lip != null && Math.abs(i / M * 2 - 1) * Math.PI > PHM ? I : c; col[k++] = q.r; col[k++] = q.g; col[k++] = q.b; } }
    this.g.attributes.color.needsUpdate = true; }
}
const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
class Patch {   // 껍질에 딱 붙는 그림(볼 터치·웃는 눈)
  constructor(ph, e, a, b, mat, lift = .006) { Object.assign(this, { ph, e, a, b, lift }); this.g = new THREE.PlaneGeometry(1, 1, 12, 12); this.uv = this.g.attributes.uv.array.slice(); this.mesh = new THREE.Mesh(this.g, mat); this.mesh.frustumCulled = false; }
  update() { const p = this.g.attributes.position, o = [0, 0, 0], ce = Math.cos(this.e); for (let i = 0; i < p.count; i++) { surf(o, 1, this.ph + (this.uv[i * 2] - .5) * this.a / ce, this.e + (this.uv[i * 2 + 1] - .5) * this.b, this.lift); p.setXYZ(i, o[0], o[1], o[2]); } p.needsUpdate = true; this.g.computeVertexNormals(); }
}
export function createBody(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); R.setClearColor(0, 0); R.toneMapping = THREE.NoToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(16, 1, 10, 20000);
  let envRT = null; const buildEnv = () => { const s = new THREE.Scene(), b = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff2f6').multiplyScalar(.95), side: THREE.BackSide })));
    b('#ffffff', 5, -6, 8, 7, 6, 4); b('#ffffff', 1.6, 9, 3, 4, 3, 8); b('#ffe3ec', 1.5, 0, -9, 4, 16, 10); b('#ffffff', 1.4, 0, 11, -2, 10, 6);
    const p = new THREE.PMREMGenerator(R); if (envRT) envRT.dispose(); envRT = p.fromScene(s, .035); scene.environment = envRT.texture; p.dispose(); s.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } }); }; buildEnv();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => { try { buildEnv(); } catch (e) {} });
  const key = new THREE.DirectionalLight('#ffffff', 1.15); key.position.set(-.5, .9, .9); scene.add(key); scene.environmentIntensity = .78;
  const world = new THREE.Group(), head = new THREE.Group(), neck = new THREE.Group(); world.add(head, neck); scene.add(world);
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .52, clearcoat: .16, clearcoatRoughness: .42, sheen: .25, sheenRoughness: .6, sheenColor: '#ffffff' }), U = new Shell(1), D = new Shell(-1);
  for (const s of [U, D]) { const m = new THREE.Mesh(s.g, skin); m.frustumCulled = false; head.add(m); }
  // 속통: 가로로 난 소리 구멍
  const grille = tex(512, 256, (q, w, h) => { q.fillStyle = '#fff'; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(60,8,30,.82)'; for (let r = 0; r < 5; r++) for (const x of [-1, 0, 1]) { q.beginPath(); q.roundRect(w * .25 + x * 34 - 14, 34 + r * 15, 28, 7, 3.5); q.fill(); } });
  const coreM = new THREE.MeshPhysicalMaterial({ roughness: .55 }), wallM = new THREE.MeshPhysicalMaterial({ map: grille, roughness: .6 });
  { const pts = [new THREE.Vector2(.01, -.8), new THREE.Vector2(.5, -.76)]; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(.66 + Math.cos(a) * .1, -.24 + Math.sin(a) * .1)); } pts.push(new THREE.Vector2(.01, -.1));
    const floor = new THREE.Mesh(new THREE.LatheGeometry(pts, 48), coreM); floor.rotation.x = .1; floor.position.z = -.06; head.add(floor);
    const wall = new THREE.Mesh(new THREE.SphereGeometry(.72, 48, 32), wallM); wall.scale.set(1, .92, .42); wall.position.set(0, .12, -.3); head.add(wall); }
  // 얼굴
  const face = { jelly: new THREE.Group(), cat: new THREE.Group() }, ride = [], patches = []; head.add(face.jelly, face.cat);
  const black = new THREE.MeshPhysicalMaterial({ color: '#0d080c', roughness: .16, clearcoat: 1, clearcoatRoughness: .05 });
  // 젤리 눈: 작고 까만 콩눈(12/21 사용자가 네 가지 중 1번 고름)
  for (const s of [-1, 1]) { const g = new THREE.Group(), e = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), black); e.scale.set(.066, .07, .036); g.add(e); face.jelly.add(g); ride.push({ m: g, ph: s * .36, e: .36, lift: .002 }); }
  const blushT = tex(128, 128, (q, w) => { const g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.45, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, w, w); });
  const blushM = new THREE.MeshBasicMaterial({ map: blushT, transparent: true, depthWrite: false, opacity: .6 }), eyeT = tex(256, 192, (q, w, h) => { q.lineCap = 'round'; q.strokeStyle = '#33242b'; q.lineWidth = 30; q.beginPath(); q.arc(w / 2, h * .72, 78, Math.PI * 1.1, Math.PI * 1.9); q.stroke(); });
  const smileM = new THREE.MeshPhysicalMaterial({ map: eyeT, transparent: true, depthWrite: false, roughness: .4 });
  for (const s of [-1, 1]) { const p = new Patch(s * .56, .22, .34, .24, blushM); head.add(p.mesh); patches.push(p); const q = new Patch(s * .33, .46, .3, .22, smileM, .008); face.cat.add(q.mesh); patches.push(q); }
  { const g = new THREE.Group(), n = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.MeshPhysicalMaterial({ color: '#ff8fb0', roughness: .25, clearcoat: .8 })); n.scale.set(.055, .038, .035); g.add(n); face.cat.add(g); ride.push({ m: g, ph: 0, e: .3, lift: .004 }); }
  { const sh = k => { const p = new THREE.Shape(); p.moveTo(-.21 * k, -.12); p.quadraticCurveTo(-.17 * k, .16 * k, -.035 * k, .3 * k); p.quadraticCurveTo(0, .335 * k, .035 * k, .3 * k); p.quadraticCurveTo(.17 * k, .16 * k, .21 * k, -.12); p.closePath(); return p; };
    const g1 = new THREE.ExtrudeGeometry(sh(1), { depth: .05, bevelEnabled: true, bevelThickness: .045, bevelSize: .04, bevelSegments: 6, curveSegments: 16 }), g2 = new THREE.ExtrudeGeometry(sh(.62), { depth: .02, bevelEnabled: true, bevelThickness: .02, bevelSize: .015, bevelSegments: 4, curveSegments: 12 }), m1 = new THREE.MeshPhysicalMaterial({ color: TONE.cat.body, roughness: .4, clearcoat: .35 }), m2 = new THREE.MeshPhysicalMaterial({ color: '#ffaec4', roughness: .5 });
    for (const s of [-1, 1]) { const g = new THREE.Group(), a = new THREE.Mesh(g1, m1), b = new THREE.Mesh(g2, m2); a.position.z = -.05; b.position.set(0, .005, .075); g.add(a, b); g.position.set(s * .62, .86, .02); g.rotation.set(-.08, s * .18, -s * .5); face.cat.add(g); } }
  // 목 + 까만 줄
  const neckM = new THREE.MeshPhysicalMaterial({ roughness: .46, clearcoat: .25, clearcoatRoughness: .35 }), stripM = new THREE.MeshPhysicalMaterial({ color: '#17141a', roughness: .5, clearcoat: .25, clearcoatRoughness: .4 }), rimM = new THREE.MeshPhysicalMaterial({ roughness: .5 });
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), neckM), rim = new THREE.Mesh(new THREE.BufferGeometry(), rimM), strip = new THREE.Mesh(new THREE.BufferGeometry(), stripM); neck.add(tube, rim, strip);
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blushT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); neck.add(spot);
  const rr = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
  let G = null, tone = '', last = -1, W = 0, H = 0;
  function layout(w, h, dpr, g) { W = w; H = h; G = g; R.setPixelRatio(Math.min(2, dpr, Math.sqrt(2.6e6 / (w * h || 1)))); R.setSize(w, h, false); cam.aspect = w / h; cam.position.set(0, 0, h / 2 / Math.tan(8 * Math.PI / 180)); cam.updateProjectionMatrix();
    const q = g.headW / 2, r0 = RN * q, len = g.neckBot - g.neckTop, r1 = r0 * .92, pts = [new THREE.Vector2(r0, 0)];
    pts.push(new THREE.Vector2(r1, len - r1 * .7)); for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new THREE.Vector2(Math.max(.01, r1 * Math.pow(Math.cos(a), .6)), len - r1 * .7 + Math.sin(a) * r1 * .7)); }
    tube.geometry.dispose(); tube.geometry = new THREE.LatheGeometry(pts, 40);
    const sh = (g.stem.bot - g.stem.top) / 2, sw = r1 * .6, mid = g.neckBot - (g.stem.top + g.stem.bot) / 2, ex = d => ({ depth: d, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 3, curveSegments: 6 });
    rim.geometry.dispose(); rim.geometry = new THREE.ExtrudeGeometry(rr(sw + 2, sh + 3.5, sw * .8), ex(2)); rim.position.set(0, mid, r0 * 1.0 - 3); strip.geometry.dispose(); strip.geometry = new THREE.ExtrudeGeometry(rr(sw - .6, sh, sw * .7), ex(2)); strip.position.set(0, mid, r0 * 1.0 - 1.4); spot.position.z = r0 + 5; G.spotW = sw * 3.6; G.mid = mid; }
  function setTone(k) { if (k === tone) return; tone = k; const t = TONE[k]; U.paint(t); D.paint(t); neckM.color.set(t.body); rimM.color.set(t.lip); coreM.color.set(t.core); wallM.color.set(t.in); blushM.color.set(t.blush); face.cat.visible = k === 'cat'; face.jelly.visible = k !== 'cat'; }
  function render(s) { if (!G) return; setTone(s.tone); const o = clamp(s.open, 0, 1.08);
    if (Math.abs(o - last) > .002) { last = o; open.v = o; U.update(); D.update(); ride.forEach(r => frameAt(r.m, 1, r.ph, r.e, r.lift)); patches.forEach(p => p.update()); }
    const q = G.headW / 2, X = G.headC.x - W / 2, F = H / 2 - G.floorY;
    world.position.set(X, F, 0); world.rotation.set(0, 0, -s.rot); head.scale.set(q * s.sx, q * HK * s.sy, q * s.sx); head.position.set(0, q * HK * .965 * s.sy, 0); head.rotation.y = -.16 + s.sway * .35;
    neck.position.set(0, q * HK * (.965 + SEAM + 1.04) * s.sy, 0); neck.rotation.set(0, head.rotation.y, s.swayV * .006);
    spot.visible = s.touch != null; if (spot.visible) { spot.scale.set(G.spotW, G.spotW * 1.25, 1); spot.position.y = G.neckBot - s.touch; spot.material.color.set(TONE[s.tone].body); }
    R.render(scene, cam); }
  return { layout, render, dispose() { scene.traverse(m => { if (m.geometry) m.geometry.dispose(); }); R.dispose(); try { R.forceContextLoss(); } catch (e) {} }, info: () => R.info.render };
}
