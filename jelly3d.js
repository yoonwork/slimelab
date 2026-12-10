// 진짜 3D 젤리 무대(three.js): 2D 게임은 물리를 그대로 두고, 젤리 하나하나를 투명 젤리 3D 덩어리로 그려요.
// 화면 좌표(CSS px)의 놀이 평면이 z=0에 1:1로 놓이도록 카메라를 맞춰서, 손가락·2D 글자·선은 그대로 맞고 젤리는 진짜 입체예요.
// 앞에서 보지만 원근이 있어서 병 바닥·옆벽이 깊이 있게 보이고, 투과(transmission)로 뒤가 굴절돼 비치고, 두께만큼 색을 먹고(attenuation),
// 스튜디오 창 빛이 또렷이 비치고, 바닥에 그림자와 젤리를 지나 모인 색 빛이 생겨요.
import * as THREE from './three.module.min.js';
export { THREE };
const TAU = Math.PI * 2;

// 둘레 18칸 눌림(d)을 정점에서 휘게 하는 젤리 재질(정면 투영 UV로 과일 무늬를 입혀요)
function jellyMat(o) {
  const m = new THREE.MeshPhysicalMaterial({ color: o.tint || 0xffffff, map: o.map || null, transmission: 1, thickness: o.thickness || 40, ior: o.ior || 1.36, roughness: o.rough ?? .05,
    thicknessMap: o.tmap || null, attenuationColor: new THREE.Color(o.deep), attenuationDistance: o.atten || 30, clearcoat: 1, clearcoatRoughness: .03, specularIntensity: 1, envMapIntensity: o.env ?? 1.15, sheen: o.sheen || 0, sheenColor: new THREE.Color(o.light || '#ffffff'), sheenRoughness: .4, metalness: o.metal || 0, iridescence: o.irid || 0, iridescenceIOR: o.iridIOR || 1.3, iridescenceThicknessRange: o.iridRange || [100, 400] }); // metal·irid: 프리미엄 스킨(골드·다이아·오로라)
  const D = new Float32Array(18); m.userData.d = D; m.userData.ring = !!o.ring; m.userData.sheen0 = o.sheen || 0;
  if (o.ring) { m.onBeforeCompile = sh => { m.userData.shader = sh; sh.uniforms.uD = { value: D }; sh.vertexShader = 'uniform float uD[18];\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = vec3(position);
      { float a = atan(-position.y, position.x); if (a < 0.) a += 6.2831853; float f = a / 6.2831853 * 18.; int i0 = int(floor(f)); i0 = i0 - (i0 / 18) * 18; int i1 = i0 + 1; if (i1 >= 18) i1 = 0;
        float dd = mix(uD[i0], uD[i1], fract(f)); float w = length(position.xy); transformed.xy *= 1. + dd * w; transformed.z *= 1. - .5 * dd * w; }`); };
    m.customProgramCacheKey = () => 'jelly-ring'; }
  return m; }

// 모서리가 둥근 상자(젤리 블록·쌓기 판·네모 물풍선). 크기마다 한 번 만들어요
const RB = {};
function roundBox(w, h, d, r, seg = 6) { const key = [w, h, d, r].map(v => Math.round(v * 100)).join(':'); if (RB[key]) return RB[key];
  const g = new THREE.BoxGeometry(w, h, d, seg * 2, seg * 2, seg * 2), p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(Math.max(-hx, Math.min(hx, v.x)), Math.max(-hy, Math.min(hy, v.y)), Math.max(-hz, Math.min(hz, v.z))); const o = v.clone().sub(c); const L = o.length() || 1; o.multiplyScalar(r / L); p.setXYZ(i, c.x + o.x, c.y + o.y, c.z + o.z); n.setXYZ(i, o.x / r, o.y / r, o.z / r); uv.setXY(i, (c.x + o.x) / w + .5, (c.y + o.y) / h + .5); }
  const u1 = new Float32Array(p.count * 2), band = r * 1.15, ed = (a, half) => .5 + .5 * Math.sign(a) * Math.max(0, Math.min(1, 1 - (half - Math.abs(a)) / Math.min(band, half)));
  for (let i = 0; i < p.count; i++) { u1[i * 2] = ed(p.getX(i), w / 2); u1[i * 2 + 1] = ed(p.getY(i), h / 2); } g.setAttribute('uv1', new THREE.BufferAttribute(u1, 2));
  g.computeVertexNormals(); g.userData.keep = true; return RB[key] = g; }
const sphereGeo = (() => { const g = new THREE.SphereGeometry(1, 24, 16), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * .5 + .5, p.getY(i) * .5 + .5); g.userData.keep = true; return g; })();

// 과일 꼭지·잎·왕관·꽃받침(진짜 입체 조각)
const M = {}; const solid = (c, o = {}) => M[c + JSON.stringify(o)] || (M[c + JSON.stringify(o)] = new THREE.MeshPhysicalMaterial(Object.assign({ color: c, roughness: .35, clearcoat: .6, clearcoatRoughness: .2 }, o)));
const leafGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(.42, .45, 0, 1); s.quadraticCurveTo(-.42, .45, 0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: .04, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -.02); return g; })();
function crown(kind) { const g = new THREE.Group(), stem = (col, len = .26, rad = .045, bend = .15) => { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, -.05, 0), new THREE.Vector3(bend * .3, len * .5, 0), new THREE.Vector3(bend, len, 0)]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 10, rad, 8), solid(col)); g.add(m); return m; },
    leaf = (col, ang, len, tilt = .9, y = .02) => { const m = new THREE.Mesh(leafGeo, solid(col, { side: THREE.DoubleSide })); m.scale.setScalar(len); m.position.y = y; m.rotation.set(0, ang, -tilt, 'YXZ'); g.add(m); return m; };
  if (kind === 'berry') { for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.07, .16, 6), solid('#1c1650')); const a = i / 5 * TAU; m.position.set(Math.cos(a) * .08, .03, Math.sin(a) * .08); m.rotation.set(Math.sin(a) * .7, 0, -Math.cos(a) * .7); g.add(m); } }
  else if (kind === 'straw') { for (let i = 0; i < 7; i++) leaf('#2f8a2c', i / 7 * TAU, .3, 1.45, .0); stem('#3a6b1e', .14, .035, .02); }
  else if (kind === 'orange' || kind === 'lemon') { const m = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), solid(kind === 'lemon' ? '#b59a10' : '#3d7a22')); m.scale.y = .5; g.add(m); if (kind === 'orange') leaf('#3e9a2c', .6, .3, 1.1); }
  else if (kind === 'pine') { for (let i = 0; i < 9; i++) leaf(i % 2 ? '#3f8f3a' : '#2f7a33', i / 9 * TAU, .45 + (i % 3) * .08, .35); }
  else if (kind === 'melon' || kind === 'water') { stem('#5a6b22', .12, .03, .0); }
  else if (kind === 'peach') { leaf('#4c9a2f', .4, .26, 1.0); }
  else if (kind === 'persim') { for (let i = 0; i < 4; i++) leaf('#4f6a1e', i / 4 * TAU + .4, .32, 1.4, -.01); stem('#5b3a1e', .08, .04, 0); }
  else if (kind) { stem('#5b3a1e', .26, .04, .1); if (kind !== 'grape') leaf('#3d9a2f', 1.1, .3, 1.0, .18); }
  g.traverse(o => { o.castShadow = true; }); return g; }

// 바닥에 젤리를 지나 모인 색 빛(가산 원판)
const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.4, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const discGeo = new THREE.PlaneGeometry(1, 1); discGeo.userData.keep = true;
// 두께 지도(64px, 한 번만): 진짜 젤리처럼 얇은 가장자리는 빛이 비쳐 밝고 맑게, 두꺼운 가운데는 색이 진하게(정면 투영 UV 기준)
const thickTex = round => { const n = 64, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = Math.abs((i + .5) / n * 2 - 1), v = Math.abs((j + .5) / n * 2 - 1); let t;
    const r = Math.min(1, round ? Math.hypot(u, v) : Math.pow(Math.pow(u, 4) + Math.pow(v, 4), .25)); t = Math.sqrt(Math.max(0, 1 - r * r));
    const g = Math.round(255 * (.3 + .7 * t)), k = (j * n + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = g; im.data[k + 3] = 255; }
  x.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.NoColorSpace; return tx; };
const TMAP = { box: thickTex(false) }; TMAP.box.channel = 1; // 공(합치기)에는 안 써요: 가장자리가 뿌옇게 바래 보였어요. 상자는 둥근 모서리 폭만큼만 얇아지게(uv1: 크기와 상관없이 같은 폭)

export function create(canvas, o = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.transmissionResolutionScale = o.trs ?? .5;
  const scene = new THREE.Scene(); scene.background = new THREE.Color((window.SlimeSkinColor ? SlimeSkinColor(o.bg || '#f6e7e9') : (o.bg || '#f6e7e9'))); // 11/15 스킨 색 따라가기
  { const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(o.room || '#7a6668'), side: THREE.BackSide })));
    const panel = (w, h, x, y, z, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    panel(7, 4, -4, 5.5, 5, 9); panel(2.6, 6, 8, 1, 4, 5); panel(5, 2, 0, 5.9, -6, 4); panel(10, 1.2, 0, -5.5, 0, 1.6); panel(2.2, 2.2, -9, 1.5, -2, 3); panel(3, 3, 2, 3, 9, 6);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, .02).texture; pm.dispose(); }
  scene.add(new THREE.HemisphereLight(0xffffff, new THREE.Color(o.ground || '#e8c8c4'), .7));
  const dir = new THREE.DirectionalLight(0xffffff, 1.6); dir.castShadow = true; dir.shadow.mapSize.set(1024, 1024); dir.shadow.radius = 6; dir.shadow.bias = -.0008; scene.add(dir, dir.target);
  const camera = new THREE.PerspectiveCamera(o.fov || 24, 1, 1, 10000), root = new THREE.Group(); scene.add(root);
  // 뒤 벽: 파스텔 체크 타일(젤리를 지나며 굴절돼 휘어 보여서 투명한 게 눈에 보여요)
  let wall = null; if (o.checker) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = o.checker[0]; x.fillRect(0, 0, 64, 64); x.fillStyle = o.checker[1]; x.fillRect(0, 0, 32, 32); x.fillRect(32, 32, 32, 32); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter;
    wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: t, roughness: .9 })); wall.receiveShadow = true; scene.add(wall); }
  // 느린 폰이면 스스로 가볍게: 프레임이 오래 걸리면 해상도·투과·그림자를 한 단계씩 낮춰요
  const QUAL = [{ pr: 9, trs: o.trs ?? .5, sh: true }, { pr: 1.25, trs: .35, sh: true }, { pr: 1, trs: .25, sh: false }, { pr: .8, trs: .18, sh: false }]; const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches; let heavy = false, qi = coarse ? 1 : 0, capReq = 1.75, lastT = 0, ema = 16, slow = 0, warm = 0, slowFired = false; const SLOW_MS = 28;
  const setQ = i => { qi = Math.max(0, Math.min(QUAL.length - 1, i)); const q = QUAL[qi]; heavy = qi >= 2; const done = new Set(); items.forEach(it => { const m = it.mat || (it.mesh && it.mesh.material); if (m && m.isMeshPhysicalMaterial && !done.has(m)) { done.add(m); m.clearcoat = heavy ? 0 : 1; m.sheen = heavy ? 0 : (m.userData.sheen0 || 0); m.needsUpdate = true; } if (it.cr) it.cr.visible = !heavy; }); if (poolMesh) poolMesh.visible = !heavy && poolMesh.count > 0; renderer.transmissionResolutionScale = q.trs; renderer.shadowMap.enabled = q.sh; dir.castShadow = q.sh; scene.traverse(m => { if (m.material) [].concat(m.material).forEach(t => { t.needsUpdate = true; }); }); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, capReq, q.pr)); renderer.setSize(W, H, false); };
  let W = 1, H = 1, D = 1000; const items = new Map(), pools = new Map(), shared = new Map(), beadSets = new Map(), poolP = new THREE.Vector3(), poolQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), poolSc = new THREE.Vector3(), poolM4 = new THREE.Matrix4(), poolC = new THREE.Color(); let bd = null, poolMesh = null, poolCap = 0; let frameNo = 0;
  const R = { THREE, renderer, scene, camera, root, dir, get W() { return W; }, get H() { return H; }, get D() { return D; },
    toW(x, y) { return [x - W / 2, H / 2 - y]; },
    resize(w, h, cap = 1.75) { W = w; H = h; capReq = cap; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, cap, QUAL[qi].pr)); renderer.setSize(w, h, false); camera.aspect = w / h; D = (h / 2) / Math.tan(camera.fov * Math.PI / 360);
      camera.position.set(0, 0, D); camera.near = D * .15; camera.far = D * 6; camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
      dir.position.set(-.3 * w, .8 * h, D * .9); dir.target.position.set(0, -h * .1, 0); const sc = dir.shadow.camera; sc.left = -w * .8; sc.right = w * .8; sc.top = h * .8; sc.bottom = -h * .8; sc.near = 1; sc.far = D * 3; sc.updateProjectionMatrix(); if (wall) { const z0 = h * (o.wallZ ?? .35), hh = 2 * (D + z0) * Math.tan(camera.fov * Math.PI / 360), ww = hh * camera.aspect; wall.position.set(0, 0, -z0); wall.scale.set(ww, hh, 1); wall.material.map.repeat.set(ww / (o.tile || 46), hh / (o.tile || 46)); } if (o.onResize) o.onResize(R); },
    begin() { frameNo++; },
    // 공 모양 젤리: d(둘레 18칸 눌림), sx/sy(납작·늘어남), rot(기울기)
    ball(id, q) { let it = items.get(id); if (!it || it.kind !== 'ball' || it.key !== q.key) { if (it) drop(id); const mkey = 'ball:' + q.key; let mat = shared.get(mkey); if (!mat) { mat = jellyMat({ ring: true, map: q.map, deep: q.deep, light: q.light, tint: q.tint, thickness: 1.2, atten: q.r * (q.atten || .9), sheen: q.sheen, metal: q.metal, irid: q.irid, iridIOR: q.iridIOR, iridRange: q.iridRange, rough: q.rough, ior: q.ior, env: q.env }); mat.userData.shared = true; shared.set(mkey, mat); } const mesh = new THREE.Mesh(sphereGeo, mat), deform = new Float32Array(18); mesh.userData.jellyD = deform; mesh.onBeforeRender = rr => { mat.userData.d.set(deform); const pr = rr.properties.get(mat).currentProgram; if (pr) { rr.state.useProgram(pr.program); pr.getUniforms().setValue(rr.getContext(), 'uD', deform); } }; mesh.castShadow = true; root.add(mesh);
        it = { kind: 'ball', key: q.key, mesh, mat, deform }; if (q.crown) { it.cr = crown(q.crown); it.cr.visible = !heavy; mesh.add(it.cr); } items.set(id, it); }
      const { mesh, mat } = it, [X, Y] = R.toW(q.x, q.y), sx = q.sx || 1, sy = q.sy || 1, sz = 1 / Math.sqrt(sx * sy); mesh.position.set(X, Y, q.z || 0); mesh.scale.set(q.r * sx, q.r * sy, q.r * sz); mesh.rotation.set(0, 0, q.rot || 0);
      if (q.d) for (let k = 0; k < 18; k++) it.deform[k] = q.d[k] || 0;
      if (it.cr) { const top = 1 + (q.d ? Math.min(q.d[13] || 0, q.d[14] || 0) : 0); it.cr.position.set(0, top * .97, 0); }
      it.seen = frameNo; mesh.visible = q.visible !== false; if (q.pool !== undefined) pool(id, X, q.pool, q.r, q.light || q.deep, q.poolA ?? .5); return mesh; },
    // 둥근 상자 젤리(블록·판·네모 물풍선)
    box(id, q) { const w = q.w, h = q.h, dz = q.d || Math.min(w, h), rr = Math.min(q.round ?? Math.min(w, h, dz) * .3, Math.min(w, h, dz) * .49); let it = items.get(id); const gkey = [Math.round(w / 2) * 2, Math.round(h / 2) * 2, Math.round(dz / 2) * 2, Math.round(rr)].join(':');
      if (!it || it.kind !== 'box' || it.key !== q.key) { if (it) drop(id); const mkey = 'box:' + q.key; let mat = shared.get(mkey); if (!mat) { mat = jellyMat({ map: q.map, deep: q.deep, light: q.light, tint: q.tint, thickness: Math.min(w, h) * .9, tmap: TMAP.box, atten: Math.min(w, h) * (q.atten || .55), sheen: q.sheen }); mat.userData.shared = true; shared.set(mkey, mat); } /* 같은 색 블록은 재질 하나를 같이 써요 */ const mesh = new THREE.Mesh(roundBox(1, 1, 1, .3), mat); mesh.castShadow = true; root.add(mesh); it = { kind: 'box', key: q.key, mesh, mat, g: '' }; if (q.crown) { it.cr = crown(q.crown); it.cr.visible = !heavy; mesh.add(it.cr); } items.set(id, it); }
      if (it.g !== gkey) { const [a, b, c, e] = gkey.split(':').map(Number); it.mesh.geometry = roundBox(a, b, c, e); it.g = gkey; }
      const { mesh } = it, [X, Y] = R.toW(q.x, q.y), sx = q.sx || 1, sy = q.sy || 1; mesh.position.set(X, Y, q.z || 0); mesh.scale.set(sx, sy, 1 / Math.sqrt(sx * sy)); mesh.rotation.set(q.rx || 0, q.ry || 0, q.rot || 0);
      if (it.cr) { it.cr.position.set(0, h / 2 * .98, 0); it.cr.scale.set(Math.min(w, h) * .55 / sx, Math.min(w, h) * .55 / sy, Math.min(w, h) * .55); }
      it.seen = frameNo; mesh.visible = q.visible !== false; if (q.pool !== undefined) pool(id, X, q.pool, Math.min(w, h) * .55, q.light || q.deep, q.poolA ?? .45); return mesh; },
    // 구슬 여러 개(지렁이 몸): 색마다 InstancedMesh 하나라 그리는 횟수가 아주 적어요. list: [[x, y, r], ...] (화면 좌표)
    beads(key, q, list) { let b = beadSets.get(key); if (!b || b.cap < list.length) { if (b) { root.remove(b.m); b.m.dispose(); } const cap = Math.max(64, Math.ceil(list.length * 1.5)); const mat = b ? b.mat : jellyMat({ deep: q.deep, light: q.light, tint: q.tint, thickness: q.thickness || 24, atten: q.atten || 22 }); const m = new THREE.InstancedMesh(sphereGeo, mat, cap); m.castShadow = true; m.frustumCulled = false; root.add(m); b = { m, mat, cap }; beadSets.set(key, b); }
      const M4 = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), Sc = new THREE.Vector3(); let n = 0; for (const [x, y, r] of list) { const [X, Y] = R.toW(x, y); V.set(X, Y, 0); Sc.set(r, r, r * .9); M4.compose(V, Q, Sc); b.m.setMatrixAt(n++, M4); } b.m.count = n; b.m.instanceMatrix.needsUpdate = true; b.seen = frameNo; },
    // 화면 전체 배경 그림(2D 캔버스)을 젤리 뒤 판으로 깔아요(젤리를 지나 굴절돼 보여요)
    backdrop(canvas, z0 = 24) { if (!bd) { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; bd = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); scene.add(bd); bd.userData.t = t; }
      const hh = 2 * (D + z0) * Math.tan(camera.fov * Math.PI / 360); bd.position.set(0, 0, -z0); bd.scale.set(hh * camera.aspect, hh, 1); if (bd.userData.t.image !== canvas) bd.userData.t.image = canvas; bd.userData.t.needsUpdate = true; },
    end() { for (const b of beadSets.values()) if (b.seen !== frameNo) b.m.count = 0; for (const [id, it] of items) if (it.seen !== frameNo) drop(id); for (const [id, p] of pools) if (p.seen !== frameNo) pools.delete(id); syncPools(); },
    // 화질 낮추기(setQ)는 그리기 전에 해요: 캔버스 크기를 바꾸면 그려 둔 그림이 지워져서, 그린 뒤에 바꾸면 젤리·쟁반이 통째로 사라져 보였어요(움직임이 멈춘 마지막 장면이면 다음 터치까지 빈 화면)
    // 느린 폰이면 3D를 끄고 평면으로: '계속 움직이는 중'(장면 사이가 80ms 안)인 장만 재요. 멈췄다 다시 그리는 사이와 처음 셰이더 만드는 순간은 빼요.
    // 화질 단계를 내릴 때 셰이더를 다시 만들어 0.8초쯤 멈췄고(맥에서 측정), 단계를 내려도 3.6ms까지밖에 안 줄어서(평면은 0.3ms) 단계 대신 바로 평면으로 넘어가요.
    render() { const n = performance.now(), dt = n - lastT; lastT = n; if (dt > 0 && dt < 80) { ema += (dt - ema) * .12; if (++warm > 36) { if (ema > SLOW_MS) slow++; else slow = Math.max(0, slow - 1); if (slow > 20 && !slowFired) { slowFired = true; try { renderer.domElement.dispatchEvent(new CustomEvent('jelly3d-slow', { detail: { ema } })); } catch (e) {} } } } renderer.render(scene, camera); },
    get quality() { return qi; },
    dispose() { for (const id of [...items.keys()]) drop(id); for (const b of beadSets.values()) { root.remove(b.m); b.mat.dispose(); } if (poolMesh) { root.remove(poolMesh); poolMesh.material.dispose(); } for (const m of shared.values()) m.dispose(); if (scene.background?.userData?.coastWidth) scene.background.dispose(); renderer.dispose(); } };
  function pool(id, X, floorY, r, col, a) { let p = pools.get(id); if (!p) { p = {}; pools.set(id, p); } const [, Yf] = R.toW(0, floorY); p.x = X + r * .1; p.y = Yf + .5; p.z = r * .15; p.rx = r * 1.9; p.ry = r * 1.2; p.col = col; p.a = a; p.seen = frameNo; }
  function syncPools() { const n = pools.size; if (n > poolCap) { if (poolMesh) { root.remove(poolMesh); poolMesh.material.dispose(); } poolCap = Math.max(32, Math.ceil(n * 1.5)); const mat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false, vertexColors: true }); poolMesh = new THREE.InstancedMesh(discGeo, mat, poolCap); poolMesh.frustumCulled = false; root.add(poolMesh); }
    if (!poolMesh) return; let i = 0; for (const p of pools.values()) { poolP.set(p.x, p.y, p.z); poolSc.set(p.rx, p.ry, 1); poolM4.compose(poolP, poolQ, poolSc); poolMesh.setMatrixAt(i, poolM4); poolMesh.setColorAt(i++, poolC.set(p.col)); } poolMesh.count = i; poolMesh.visible = !heavy && i > 0; poolMesh.instanceMatrix.needsUpdate = true; if (poolMesh.instanceColor) poolMesh.instanceColor.needsUpdate = true; }
  function drop(id) { const it = items.get(id); if (!it) return; root.remove(it.mesh); if (!it.mat.userData.shared) it.mat.dispose(); if (it.mat.map && it.ownMap) it.mat.map.dispose(); items.delete(id); }
  R.setQuality = setQ; /* 시험·점검용: 화질 단계를 바로 바꿔요 */
  setQ(qi); return R; }

// 캔버스 그림을 젤리 무늬 텍스처로(같은 캔버스면 같은 텍스처를 다시 써요)
const TX = new WeakMap();
export function tex(canvas) { let t = TX.get(canvas); if (!t) { t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; TX.set(canvas, t); } return t; }
// 유리(병·쟁반): 투과 없이 반사로만 보이는 맑은 유리(뒤 젤리를 가리지 않아요)
export function glass(o = {}) { return new THREE.MeshPhysicalMaterial({ color: o.color || '#e9f6fb', roughness: .04, metalness: 0, transparent: true, opacity: o.opacity ?? .18, clearcoat: 1, clearcoatRoughness: .02, specularIntensity: 1, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }); }
export { roundBox };
