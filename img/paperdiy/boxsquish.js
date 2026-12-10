/* 종이 스퀴시 공방 — 상자 스퀴시 놀기(3D, three.js)
   칠한 전개도의 여섯 면을 붙인 상자가 솜으로 통통하게 부풀어요.
   모서리는 둥글게, 면 가운데는 베개처럼, 테이프는 반질반질(구김 자국 + 반사), 꾹 누르면 오목하게 들어갔다 튕겨 나와요.
   11/28 사용자: '통통하고 말랑말랑', '진짜처럼', '진짜는 갈색 선이 없음' */
(function(){
'use strict';
const D = window.PaperDIY = window.PaperDIY || {};

D.BoxSquish = function(cv, shadowCv, opt){
  const self = {onPress:null, onMove:null, onRelease:null};
  let alive = true, raf = 0, R = null, scene, cam, mesh, base, shadow, info, THREE;
  let puff = 0, puffTo = 1, press = 0, pressV = 0, pressing = false, spin = 0, flipA = 0, flipTo = 0, dragX = 0, ptr = null;
  const hit = {x:0, z:0};
  const box = opt.box, feel = opt.feel || {vol:1, rec:6, soft:1};
  if (shadowCv) shadowCv.style.display = 'none';

  /* 테이프 구김(범프 맵) */
  function crinkleTex(seed){ const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512);
    let x = seed; const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 160; i++){ const a = rnd() * 512, b = rnd() * 512, l = 30 + rnd() * 110, an = rnd() * 6.28; g.strokeStyle = rnd() > .5 ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.45)'; g.lineWidth = 1 + rnd() * 2.2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + Math.cos(an) * l / 2 + (rnd() - .5) * 30, b + Math.sin(an) * l / 2 + (rnd() - .5) * 30, a + Math.cos(an) * l, b + Math.sin(an) * l); g.stroke(); }
    for (let i = 0; i < 10; i++){ const y = rnd() * 512; g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y, 512, 2 + rnd() * 3); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
  /* 면마다 테이프 접힌 골 */
  const CRE = {};
  function creases(key){ if (CRE[key]) return CRE[key]; let x = 97 + [...key].reduce((a, c) => a + c.charCodeAt(0) * 31, 7) + (opt.seed || 0); const rnd = () => (x = (x * 16807) % 2147483647) / 2147483647;
    const L = []; for (let i = 0; i < 14; i++){ const an = rnd() * Math.PI, l = .25 + rnd() * .7; L.push([rnd() * 2 - 1, rnd() * 2 - 1, Math.cos(an) * l, Math.sin(an) * l, .4 + rnd() * .6]); } return CRE[key] = L; }
  function crease(L, p, q){ let d = 0; for (const [ax, ay, bx, by, s] of L){ const t = Math.max(0, Math.min(1, ((p - ax) * bx + (q - ay) * by) / (bx * bx + by * by))), dx = p - ax - bx * t, dy = q - ay - by * t; d += s * Math.exp(-(dx * dx + dy * dy) / .006); } return d; }
  const hsh = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };

  function deform(){
    if (!mesh) return; const p = mesh.geometry.attributes.position, a = p.array, W = info.W, H = info.H, Dd = info.D, hx = W / 2, hy = H / 2, hz = Dd / 2, m = Math.min(hx, hy, hz);
    const vol = (feel.vol || 1) * puff, bul = Math.min(W, H, Dd) * .30 * vol, r = m * .10 + bul * .55, amp = m * .22 * vol, thin = m;
    for (let i = 0; i < a.length; i += 3){
      let x = base[i], y = base[i + 1], z = base[i + 2]; const u = x / hx, v = y / hy, w = z / hz;
      const ix = Math.max(-hx + r, Math.min(hx - r, x)), iy = Math.max(-hy + r, Math.min(hy - r, y)), iz = Math.max(-hz + r, Math.min(hz - r, z)), dx = x - ix, dy = y - iy, dz = z - iz, L = Math.hypot(dx, dy, dz);
      if (L > 1e-4){ x = ix + dx / L * r; y = iy + dy / L * r; z = iz + dz / L * r; }
      const sh = q => Math.cos(Math.min(1, Math.abs(q)) * Math.PI / 2), fx = Math.pow(Math.max(0, sh(v) * sh(w)), .7), fy = Math.pow(Math.max(0, sh(u) * sh(w)), .7), fz = Math.pow(Math.max(0, sh(u) * sh(v)), .7);
      x += Math.sign(u) * bul * fx * Math.min(1, hx / thin * .8); y += Math.sign(v) * bul * fy * Math.min(1, hy / thin * .8); z += Math.sign(w) * bul * fz * Math.min(1, hz / thin * .8);
      // 가장자리 주름(모서리 선 위에서는 0이라 면끼리 안 벌어져요)
      const ex = 1 - Math.abs(u), ey = 1 - Math.abs(v), ez = 1 - Math.abs(w), e = Math.min(ex, ey, ez, 1);
      const along = (ex <= ey && ex <= ez) ? (Math.abs(v) > Math.abs(w) ? w : v) : (ey <= ez ? (Math.abs(u) > Math.abs(w) ? w : u) : (Math.abs(u) > Math.abs(v) ? v : u));
      const ph = hsh(Math.round(u * 2), Math.round(v * 2), Math.round(w * 2)) * 6.28;
      const wr = amp * Math.sin(along * Math.PI * 11 + ph + Math.sin(along * 13) * 1.3) * Math.sqrt(Math.max(0, e)) * Math.exp(-e / .16);
      const au = Math.abs(u), av = Math.abs(v), aw = Math.abs(w), mx = Math.max(au, av, aw);
      x += wr * Math.sign(u) * (au >= mx ? 1 : .3); y += wr * Math.sign(v) * (av >= mx ? 1 : .3); z += wr * Math.sign(w) * (aw >= mx ? 1 : .3);
      // 테이프 접힘
      { let k, p2, q2; if (au >= av && au >= aw){ k = 'x' + Math.sign(u); p2 = v; q2 = w; } else if (av >= aw){ k = 'y' + Math.sign(v); p2 = u; q2 = w; } else { k = 'z' + Math.sign(w); p2 = u; q2 = v; }
        const c = crease(creases(k), p2, q2) * amp * .9 * Math.min(1, e * 6); if (k[0] === 'x') x -= Math.sign(u) * c; else if (k[0] === 'y') y -= Math.sign(v) * c; else z -= Math.sign(w) * c; }
      // 꾹: 위아래로 눌리고 옆으로 퍼짐 + 누른 자리 오목
      const s = press * (feel.soft || 1); y *= 1 - .24 * s; x *= 1 + .11 * s; z *= 1 + .11 * s;
      if (s > 0){ const dd = Math.hypot(x - hit.x, z - hit.z), f = Math.exp(-(dd * dd) / (2 * (Math.min(W, Dd) * .3) ** 2)); if (y > 0) y -= f * s * (H + bul) * .22; }
      a[i] = x; a[i + 1] = y; a[i + 2] = z;
    }
    p.needsUpdate = true; mesh.geometry.computeVertexNormals();
    if (shadow){ shadow.scale.set(W * 1.7 * (1 + .12 * press), Dd * 1.9 + H * .3, 1); shadow.position.y = -(H / 2 + bul * .55) * (1 - .24 * press) - 2; }
  }

  function layout(){ if (!R) return; const r = cv.parentElement.getBoundingClientRect(); R.setSize(r.width, r.height, false); cam.aspect = r.width / Math.max(1, r.height); cam.updateProjectionMatrix(); aim(); }
  function aim(){ if (!info) return; const W = info.W, H = info.H, Dd = info.D, S = Math.max(W, H, Dd), t = Math.tan(cam.fov * Math.PI / 360);
    const need = Math.max((Math.hypot(W, Dd) * 1.65 / 2) / (t * cam.aspect), (H + Dd) * 1.9 / 2 / t), dir = new THREE.Vector3(.3, .26, 1).normalize();
    cam.position.copy(dir.multiplyScalar(need + S * .5)); cam.lookAt(0, -S * .04, 0); }

  function loop(now){
    if (!alive) return; const dt = Math.min(.05, (now - (loop.last || now)) / 1000); loop.last = now;
    puff += (puffTo - puff) * Math.min(1, dt * 5);
    const k = (feel.rec || 6) * 30, damp = 10 / Math.max(.4, feel.damp || 1);
    pressV += ((pressing ? 1 : 0) - press) * k * dt - pressV * damp * dt; press = Math.max(-.25, Math.min(1.15, press + pressV * dt));
    flipA += (flipTo - flipA) * Math.min(1, dt * 6);
    if (!ptr) spin += dt * .35;
    if (mesh){ mesh.rotation.y = -.55 + Math.sin(spin) * .25 + flipA + dragX; mesh.rotation.x = .05; deform(); }
    R.render(scene, cam); raf = requestAnimationFrame(loop);
  }

  async function init(){
    THREE = await import('../../three.module.min.js');
    if (!alive) return;
    R = new THREE.WebGLRenderer({canvas:cv, antialias:true, alpha:true, preserveDrawingBuffer:true});
    R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NeutralToneMapping;
    scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(30, 1, 1, 6000);
    { const es = new THREE.Scene(); es.background = new THREE.Color('#f3dde6'); const pl = (w, h, x, y, z, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color:c, side:THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
      pl(6, 3, -4, 6, 5, '#ffffff'); pl(3, 8, 7, 2, -2, '#fff4f8'); pl(10, 2, 0, -6, 0, '#d9b3c3'); pl(4, 4, -6, 1, -6, '#ffe9f1'); pl(2, 2, 3, 5, 6, '#ffffff');
      const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(es, .02).texture; }
    scene.add(new THREE.HemisphereLight('#fff7fb', '#e9b6c8', .9));
    const key = new THREE.DirectionalLight('#ffffff', 1.6); key.position.set(-420, 300, 160); scene.add(key);
    const rim = new THREE.DirectionalLight('#ffd6e6', 1.0); rim.position.set(300, 120, -300); scene.add(rim);
    const sc = document.createElement('canvas'); sc.width = sc.height = 128; { const g = sc.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(150,70,110,.35)'); gr.addColorStop(1, 'rgba(150,70,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
    shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc), transparent:true, depthWrite:false})); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
    const {W, H, D: Dd} = box; info = {W, H, D:Dd};
    const seg = 96, geo = new THREE.BoxGeometry(W, H, Dd, seg, Math.max(12, Math.round(seg * H / W)), Math.max(10, Math.round(seg * Dd / W)));
    const bump = crinkleTex(11 + (opt.seed || 0));
    const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const F = opt.faces, order = [F.right, F.left, F.top, F.bottom, F.front, F.back];
    const gloss = Math.min(1, opt.tape == null ? 1 : opt.tape);
    const mats = order.map(c => new THREE.MeshPhysicalMaterial({map:tex(c), roughness:.75, metalness:0, clearcoat:gloss, clearcoatRoughness:.06, bumpMap:bump, bumpScale:4, envMapIntensity:1.1, specularIntensity:.6}));
    mesh = new THREE.Mesh(geo, mats); scene.add(mesh); base = geo.attributes.position.array.slice();
    layout(); raf = requestAnimationFrame(loop);
  }

  // 손가락: 누르기(꾹), 옆으로 밀면 돌려 보기
  const toHit = e => { const r = cv.getBoundingClientRect(); hit.x = ((e.clientX - r.left) / r.width - .5) * (info ? info.W * .7 : 0); hit.z = 0; };
  const down = e => { if (!info) return; cv.setPointerCapture && cv.setPointerCapture(e.pointerId); ptr = {x:e.clientX, y:e.clientY, t0:performance.now(), moved:0, dx0:dragX}; pressing = true; toHit(e); self.onPress && self.onPress(1); };
  const move = e => { if (!ptr) return; const d = Math.hypot(e.clientX - ptr.x, e.clientY - ptr.y); const step = d - ptr.moved; ptr.moved = d; dragX = ptr.dx0 + (e.clientX - ptr.x) / 160; toHit(e); if (step > 0) self.onMove && self.onMove(step); };
  const up = () => { if (!ptr) return; const p = ptr; ptr = null; pressing = false; self.onRelease && self.onRelease(p); };
  cv.addEventListener('pointerdown', down); cv.addEventListener('pointermove', move); cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  self.layout = layout;
  self.flip = () => { flipTo = Math.cos(flipTo) > 0 ? Math.PI : 0; };
  self.setRot = a => { flipTo = a; };
  self.isBack = () => Math.cos(flipTo) < 0;
  self.puff = from => { puff = Math.max(0, Math.min(1, from || 0)); puffTo = 1; };
  self.fake = (id, x, y, on) => { pressing = !!on; };
  self.depthMax = () => Math.max(0, press) * (info ? info.H * .3 : 0) + puff * 10;
  self.crumpleTotal = () => puff;
  self.destroy = () => { alive = false; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up); cv.removeEventListener('pointercancel', up);
    if (shadowCv) shadowCv.style.display = ''; try { R && R.dispose(); R && R.forceContextLoss(); } catch(e){} };
  self.ready = init().catch(e => { console.warn(e); throw e; });
  return self;
};
})();
