// Read each selected picture once and pack the visible charms into one draw call.
async function loadRoundBallArt(ids) {
  const starter = ['shell', 'pearl', 'star', 'glitter', 'starfish'];
  let catalog;
  try { catalog = parent.CRAFT_PARTS; } catch (_) {}
  if (ids.length && !catalog) {
    await new Promise(done => {
      const script = document.createElement('script');
      script.src = 'craft-catalog.js';
      script.onload = script.onerror = done;
      document.head.append(script);
    });
    catalog = window.CRAFT_PARTS;
  }
  const cells = new Map((catalog || []).map(p => [p.id, p.cell === undefined ? 'parts/' + p.filename : 'cells/' + p.cell + '.webp']));
  const unique = [...new Set(ids)].filter(id => cells.has(id) || starter.includes(id)).slice(0, 64);
  const columns = Math.max(1, Math.ceil(Math.sqrt(unique.length)));
  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = columns * 96;
  const ctx = atlas.getContext('2d');
  function load(src) {
    return new Promise(done => {
      const img = new Image();
      img.onload = () => done(img);
      img.onerror = () => done(null);
      img.src = src;
    });
  }
  const sheet = unique.some(id => starter.includes(id)) && await load('slime-parts.png');
  const slots = new Map();
  for (let base = 0; base < unique.length; base += 8) {
    await Promise.all(unique.slice(base, base + 8).map(async (id, j) => {
      const slot = base + j, index = starter.indexOf(id);
      const img = index >= 0 ? sheet : await load(cells.get(id));
      if (!img) return;
      const size = index >= 0 ? img.width / 5 : img.width;
      const height = index >= 0 ? size : img.height;
      ctx.drawImage(img, Math.max(0, index) * size, (img.height - height) / 2, size, height,
        slot % columns * 96 + 2, Math.floor(slot / columns) * 96 + 2, 92, 92);
      slots.set(id, slot);
    }));
  }
  return {atlas, columns, slots: ids.filter(id => slots.has(id)).map(id => slots.get(id))};
}

function createMadeRoundBall(T, recipe, art, coatGeo, wetGel, bareGel, scatter, coatAnchor, atCoat) {
  const clear = recipe.finish === 'clear';
  const pigments = ['#ef4561','#ff963c','#f5d842','#56bd79','#46a7ee','#6663ce','#b579e3',
    '#ffb3c6','#ffcba4','#c9b6f0','#b5ecd4','#fff1b8','#bfe3ff'];
  const colors = (Array.isArray(recipe.colors) ? recipe.colors : [])
    .map(c => pigments[c] || c).filter(c => /^#[a-f\d]{6}$/i.test(c)).map(c => new T.Color(c));
  if (!colors.length) colors.push(new T.Color(clear ? '#e1f3fa' : '#fffafa'));
  const white = new T.Color(0xffffff);
  const strength = T.MathUtils.clamp((recipe.colorStrength ?? 75) / 100, 0, 1);
  colors.forEach(color => color.lerp(white, clear ? .12 * (1 - strength) : 1 - strength * .76));
  const normals = coatGeo.attributes.normal;
  const color = new T.Color(), rgb = new Float32Array(normals.count * 3);
  for (let i = 0; i < normals.count; i++) {
    const x = normals.getX(i), y = normals.getY(i), z = normals.getZ(i);
    const wave = .5 + .5 * Math.sin(3.2*y + 2*x + 2.4*Math.sin(1.8*z + 1.2*x));
    const band = wave * (colors.length - 1), k = Math.floor(band);
    color.copy(colors[k]).lerp(colors[Math.min(k + 1, colors.length - 1)], T.MathUtils.smoothstep(band-k, 0, 1));
    color.toArray(rgb, i * 3);
  }
  coatGeo.setAttribute('color', new T.BufferAttribute(rgb, 3));
  const skins = [wetGel, bareGel].map(base => {
    const skin = base.clone();
    skin.onBeforeCompile = base.onBeforeCompile;
    skin.vertexColors = true;
    skin.transmission = clear ? .87 : .23;
    skin.roughness = clear ? .085 : .23;
    skin.attenuationColor.copy(colors[0]).lerp(white, .74);
    return skin;
  });

  const {atlas, columns, slots} = art;
  const tex = new T.CanvasTexture(atlas);
  tex.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshStandardMaterial({map:tex, side:T.DoubleSide, alphaTest:.32, roughness:.31});
  const samples = [], anchors = [], uv = [], indices = [];
  const up = new T.Vector3(), right = new T.Vector3(), n = new T.Vector3();
  const corners = [[0,0],[-1,-1],[1,-1],[1,1],[-1,1]];
  // Four corners and a raised centre follow the same moving skin as a fingertip.
  for (const {n:site} of scatter(slots.length ? 255 : 0)) {
    const i = samples.length, shade = (i * .618033989) % 1;
    const inside = i >= 204, depth = inside ? -.09 - .16 * shade : .0025;
    const sample = {slot:i, n:site, site, seat:site.clone(), outward:site.clone(), shade, depth};
    samples.push(sample);
    up.set(0,1,0);
    if (Math.abs(site.y) > .98) up.set(0,0,1);
    right.crossVectors(up, site).normalize().applyAxisAngle(site, shade * Math.PI * 2);
    up.crossVectors(site, right);
    const size = .055 + .035 * shade, slot = slots[i % slots.length];
    corners.forEach(([x,y], j) => {
      n.copy(site).addScaledVector(right,x*size).addScaledVector(up,y*size).normalize();
      anchors.push({...coatAnchor(n), offset:depth + (j === 0 ? .016 : 0)});
      uv.push((slot % columns + .5 + .49*x)/columns, 1-(Math.floor(slot/columns) + .5 - .49*y)/columns);
      if (j) indices.push(i*5, i*5+j, i*5+1+j%4);
    });
  }
  const geo = new T.BufferGeometry();
  const positions = new T.BufferAttribute(new Float32Array(anchors.length*3),3).setUsage(T.DynamicDrawUsage);
  const lighting = new T.BufferAttribute(new Float32Array(anchors.length*3),3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position',positions); geo.setAttribute('normal',lighting);
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2)); geo.setIndex(indices);
  const mesh = new T.Mesh(geo, material);
  mesh.frustumCulled = false;
  const point = new T.Vector3();
  function update() {
    for (let i=0; i<anchors.length; i++) {
      const a=anchors[i];
      n.fromBufferAttribute(normals,a.cell);
      atCoat(a,point).addScaledVector(n,a.offset);
      positions.setXYZ(i,point.x,point.y,point.z);
      lighting.setXYZ(i,n.x,n.y,n.z);
      if (i%5 === 0) {
        const sample=samples[i/5];
        sample.seat.copy(point); sample.outward.copy(n);
      }
    }
    positions.needsUpdate = lighting.needsUpdate = true;
  }
  const button=document.createElement('button');
  button.className='sample'; button.setAttribute('aria-label',recipe.name || '내 슬라임');
  button.title=button.getAttribute('aria-label');
  const icon=document.createElement('canvas');
  icon.width=icon.height=64;
  const ctx=icon.getContext('2d');
  if (slots.length) {
    const first=slots[0];
    ctx.drawImage(atlas, first%columns*96, Math.floor(first/columns)*96,96,96,0,0,64,64);
  } else {
    const gradient=ctx.createRadialGradient(22,17,1,33,33,30);
    gradient.addColorStop(0,'#fff'); gradient.addColorStop(.5,'#'+colors[0].getHexString());
    gradient.addColorStop(1,'#'+colors[colors.length-1].clone().multiplyScalar(.75).getHexString());
    ctx.fillStyle=gradient; ctx.beginPath(); ctx.arc(32,32,28,0,2*Math.PI); ctx.fill();
  }
  icon.style.cssText='width:38px;height:38px'; button.append(icon);
  return {core:colors[0].getHex(), clear, skins, mesh, samples, surface:samples.filter(s=>s.depth>0),
    count:samples.length, size:.082, update, button};
}
