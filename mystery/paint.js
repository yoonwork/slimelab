'use strict';
const Paint = (() => {
  const cache = new Map(), composed = new Map(), offsets = [0, 12, 18, 26, 34, 42];
  function image(src) {
    if (!cache.has(src)) {
      const i = new Image();
      i.src = src;
      cache.set(src, i)
    }
    return cache.get(src)
  }
  const item = (c, v) => 'art/item' + (offsets[c] + v) + '.webp';
  /* 12/5 '렉 안 걸리게': 물 색 단계 줄이기를 CSS SVG 필터(filter:url(#posterize))에서 여기로 옮겼어요.
     아이폰 사파리는 SVG 필터를 매 프레임 CPU로 화면 크기(약 94만 점)만큼 계산해요 — 여기선 작은 캔버스(약 1만 점)만 봐요. 단계는 원래 필터와 같아요 */
  const POSTER = (() => { const lv = [0, .2, .4, .6, .75, .87, 1], o = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) o[i] = Math.round(lv[Math.min(6, Math.floor(i / 255 * 7))] * 255); return o; })();
  function posterize(canvas, g) {
    if (canvas.id !== 'fluid') return;
    const w = canvas.width, h = canvas.height, im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; d[i] = POSTER[d[i]]; d[i + 1] = POSTER[d[i + 1]]; d[i + 2] = POSTER[d[i + 2]]; }
    g.putImageData(im, 0, 0)
  }
  function fitted(canvas) {
    const d = canvas.id === 'fluid' ? 1 / 3 : Math.min(devicePixelRatio || 1, 2), w = Math.max(1, Math.round(canvas.clientWidth * d)), // 11/28 '다 도트로': 비커 속 물은 1/3 크기로 그려 도트처럼
          h = Math.max(1, Math.round(canvas.clientHeight * d));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h
    }
    return canvas.getContext('2d', canvas.id === 'fluid' ? {willReadFrequently: true} : undefined)
  }
  // Mix lights and shadows in perceptual OKLab, then encode for sRGB canvas.
  function pigment(hex) {
    const [r, g, b] = hex.slice(1).match(/../g).map(pair => {
      const c = parseInt(pair, 16) / 255;
      return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4
    });
    const l = Math.cbrt(.41222147 * r + .53633254 * g + .05144599 * b);
    const m = Math.cbrt(.2119035 * r + .68069955 * g + .10739696 * b);
    const s = Math.cbrt(.08830246 * r + .28171884 * g + .6299787 * b);
    return [
      .21045426 * l + .79361779 * m - .00407205 * s, 1.9779985 * l - 2.4285922 * m + .4505937 * s,
      .025904 * l + .7827718 * m - .8086758 * s
    ]
  }
  function mix(a, b, f) {
    return a.map((v, i) => v + (b[i] - v) * f)
  }
  function rgb([L, a, b]) {
    const l = (L + .39633778 * a + .21580376 * b) ** 3, m = (L - .10556135 * a - .06385417 * b) ** 3,
          s = (L - .08948418 * a - 1.29148555 * b) ** 3;
    const channel = v =>
        Math.round(255 * Math.min(1, Math.max(0, v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)));
    return 'rgb(' +
        [
          4.07674166 * l - 3.30771159 * m + .23096993 * s, -1.268438 * l + 2.6097574 * m - .3413194 * s,
          -.00419609 * l - .70341861 * m + 1.7076147 * s
        ].map(channel)
            .join(',') +
        ')'
  }
  const butter = pigment('#ffedcf');
  const water = pigment('#9cd8ec'), white = pigment('#fff9fa'), shadow = pigment('#332038'),
        viscosity = [.8, 1.9, 1.2, 1.6, 1.35, 2.2], pigments = LabRules.palette.map(pigment);
  let previous = water, target = water, transition = 1, stirred = 0, angle = 0, impulse = 0, clock = 0,
      surfaceFraction = 252/477, whirl = 0, event = null, preview = null, spring = 0, velocity = 0;
  const current = () => mix(previous, target, transition * transition * (3 - 2 * transition));
  function add(c, v, r, poured = false) {
    if (c === 0) {
      previous = current();
      target = pigments[v] || water;
      transition = poured ? 1 : 0;
      stirred = 0
    }
    if (c === 1 && (v === 1 || v === 5)) stirred = 0;
    event = {c, v, age: 0, origin, src: v >= 0 ? item(c, v) : null};
    impulse = .8
  }
  let foam = 0;
  function stir(delta, r) {
    angle += delta;
    stirred = Math.min(1, stirred + Math.abs(delta) / ((viscosity[r[1]] || 1) * 6));
    impulse = Math.min(1, impulse + Math.abs(delta) * .4)
  }
  function clear(r) {
    previous = target = pigments[r[0]] || water;
    transition = 1;
    stirred = r[0] >= 0 ? 1 : 0;
    foam = 0;
    angle = 0;
    event = null;
    impulse = 0
  }
  const circle = (g, x, y, rx, ry) => {
    g.beginPath();
    g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2)
  };
  const masks = {}, plates = new Map();
  for (const name of ['swirl', 'surface', 'highlight', 'caustic', 'bubble'])
    masks[name] = image('art/fluid-' + name + '.webp');
  function tintedMask(name, color) {
    const im = masks[name], key = name + color;
    if (!im.naturalWidth || !im.complete) return null;
    if (plates.has(key)) return plates.get(key);
    // A source canvas is sealed after tinting. WebKit can defer its drawImage reads.
    const plate = document.createElement('canvas');
    plate.width = im.naturalWidth;
    plate.height = im.naturalHeight;
    const ctx = plate.getContext('2d');
    ctx.drawImage(im, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, plate.width, plate.height);
    if (plates.size >= 20) plates.delete(plates.keys().next().value);
    plates.set(key, plate);
    return plate
  }
  function liquid(canvas, r, dt, reduced) {
    const g = fitted(canvas), t = reduced ? 0 : clock;
    const dose = preview?.p || 0, colorDose = preview?.c === 0 ? dose : 0;
    const colored = r[0] >= 0 || colorDose > 0, texture = r[1];
    const cream = texture === 1 || texture === 5;
    const wet = colorDose ? mix(current(), pigments[preview.v], colorDose) : current();
    const base = cream ? mix(wet, butter, .35) : wet;
    const tint = (v) => rgb(mix(base, v < 0 ? shadow : white, Math.abs(v)));
    // 11/25 비커: 재료를 넣을수록 눈금을 따라 올라와요
    const level = 252 - (r.filter(v => v >= 0).length + (preview && r[preview.c] < 0 ? dose : 0)) * 15;
    const jelly = texture === 2 ? Math.sin(t * 5) * (.9 + impulse * 6) : 0;
    const surfaceY = level + jelly, bottom = 368;
    surfaceFraction = surfaceY / 477;
    const strength = colorDose ? (1-stirred)*(1-colorDose)+colorDose : colored || cream ? 1-stirred : 0;
    const presence = r[0] >= 0 || cream ? 1 : colorDose;
    g.setTransform(canvas.width / 522, 0, 0, canvas.height / 477, 0, 0);
    g.clearRect(0, 0, 522, 477);
    g.save();
    g.filter = 'blur(2.2px)'; // 11/28 도트 물: 잔무늬를 뭉개서 큰 색 덩어리로(작게 그려 키움 + 색 단계 줄임)
    g.beginPath();
    g.moveTo(74, 60);
    g.lineTo(74, 338);
    g.bezierCurveTo(74, 356, 150, 369, 246, 369);
    g.bezierCurveTo(342, 369, 418, 356, 418, 338);
    g.lineTo(418, 60);
    g.closePath();
    g.clip();
    g.beginPath();
    g.ellipse(246, surfaceY, 172, 21, 0, Math.PI, 2 * Math.PI);
    g.lineTo(420, bottom + 2);
    g.lineTo(72, bottom + 2);
    g.closePath();
    g.clip();
    const body = g.createLinearGradient(0, level - 21, 0, bottom);
    for (const [pos, light] of [
             [0, -.23], [.22, -.14], [.32, 0], [.74, .19], [.87, .03], [.98, .62], [1, -.25]])
      body.addColorStop(pos, tint(light));
    g.globalAlpha = colored || cream ? (r[0] < 0 && !cream ? .52 + .46 * colorDose : .98) : .52;
    g.fillStyle = body;
    g.fillRect(70, level - 22, 352, 330);
    const sides = g.createLinearGradient(74, 0, 418, 0);
    for (const [pos, color] of [
             [0, '#ffffffc9'], [.035, '#ffffff18'], [.11, '#281b4125'], [.33, 'transparent'],
             [.67, 'transparent'], [.93, '#33203c3d'], [1, '#fff8ffcb']])
      sides.addColorStop(pos, color);
    g.globalAlpha = 1;
    g.fillStyle = sides;
    g.fillRect(70, level - 23, 352, 330);
    // Pan the periodic cylinder texture by exactly one period per crank turn.
    const period = 680, shift = ((angle / (2 * Math.PI) % 1 + 1) % 1) * period;
    function layer(name, color, alpha, offset) {
      if (alpha < .005) return;
      const mask = tintedMask(name, color);
      if (!mask) return;
      g.globalAlpha = alpha;
      for (let x = 74 - offset; x < 419; x += period)
        g.drawImage(mask, x, surfaceY, period, bottom - surfaceY);
      g.globalAlpha = 1
    }
    // Keep the immutable artwork cache small while the pour colour interpolates.
    const materialPigment = colorDose ? pigments[preview.v] : target;
    const material = cream ? mix(materialPigment, butter, .35) : materialPigment;
    layer(
        'swirl', rgb([material[0] - .16, material[1] * 1.32, material[2] * 1.32]),
        strength * presence * .92 * transition, shift);
    layer(
        'highlight', rgb(mix(material, white, .79)),
        (.16 + .84 * strength) * presence * transition, shift);
    layer('caustic', rgb(mix(material, white, .88)), colored ? .52 : .27, shift * .35);
    const surface = g.createLinearGradient(0, surfaceY - 21, 0, surfaceY + 21);
    surface.addColorStop(0, tint(.68));
    surface.addColorStop(.31, tint(-.22));
    surface.addColorStop(.70, tint(.14));
    surface.addColorStop(1, tint(.65));
    circle(g, 246, surfaceY, 171, 21);
    g.globalAlpha = colored || cream ? .98 : .67;
    g.fillStyle = surface;
    g.fill();
    g.strokeStyle = '#f8ffffdc';
    g.lineWidth = 1.5;
    g.stroke();
    g.globalAlpha = 1;
    g.save();
    g.translate(246, surfaceY);
    g.scale(1, .125);
    g.rotate(angle);
    const sheen = tintedMask('surface', rgb(mix(material, white, .91)));
    if (sheen) {
      g.globalAlpha = colored || cream ? .34 + strength * .64 : .26;
      g.drawImage(sheen, -170, -165, 340, 330)
    }
    g.restore();
    g.globalAlpha = 1;
    if (whirl > .01) { // 11/29 섞일 때 옆면에 깔때기처럼 도는 줄무늬
      g.save();
      g.filter = 'none';
      g.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const u = ((i / 6 + angle * .09) % 1 + 1) % 1, x = 82 + u * 330, front = Math.sin(u * Math.PI);
        const bx = 246 + (x - 246) * .25;
        g.beginPath();
        g.moveTo(x, surfaceY + 6);
        g.quadraticCurveTo(x + (x - 246) * .1, (surfaceY + bottom) / 2, bx, bottom - 18);
        g.globalAlpha = whirl * (.35 + .45 * front);
        g.strokeStyle = i % 2 ? tint(-.45) : rgb(mix(material, white, .8));
        g.lineWidth = 22 + 12 * front;
        g.stroke()
      }
      g.restore();
      g.save();
      g.filter = 'none';
      g.translate(246, surfaceY);
      g.scale(1, .13);
      g.rotate(angle * 1.3);
      g.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        for (let i = 0; i <= 36; i++) {
          const f = i / 36, rr = 10 + f * 158, th = k * 2.094 + f * 4.6;
          i ? g.lineTo(Math.cos(th) * rr, Math.sin(th) * rr) : g.moveTo(Math.cos(th) * rr, Math.sin(th) * rr)
        }
        g.globalAlpha = .8 * whirl;
        g.strokeStyle = k === 1 ? tint(-.35) : rgb(mix(material, white, .82));
        g.lineWidth = 34;
        g.stroke()
      }
      const dip = g.createRadialGradient(0, 0, 0, 0, 0, 70);
      dip.addColorStop(0, tint(-.55));
      dip.addColorStop(1, 'transparent');
      g.globalAlpha = whirl;
      g.fillStyle = dip;
      g.fillRect(-70, -70, 140, 140);
      g.restore();
      g.globalAlpha = 1
    }
    const bubble = tintedMask('bubble', rgb(mix(material, white, .93)));
    const bead = texture === 4, pearls = r[3] === 0 || r[3] === 4;
    for (let i = 0; i < (bead || pearls ? 47 : colored ? 21 : 13); i++) {
      const f = (i * .618 + t * (bead ? .027 : .065) / (viscosity[texture] || 1)) % 1;
      const x = 84 + (i * 101.73) % 323 + Math.sin(i + angle + t * .54) * 4;
      const y = bottom - 5 - f * (bottom - surfaceY - 8), radius = (2 + i % 5) * (colored ? 1 : .63);
      if ((bead || pearls) && i % 2 === 0) {
        const light = g.createRadialGradient(x - radius * .35, y - radius * .45, 0, x, y, radius);
        light.addColorStop(0, '#fff');
        light.addColorStop(.38, pearls ? '#ffeace' : tint(.42));
        light.addColorStop(1, pearls ? '#997892' : tint(-.38));
        circle(g, x, y, radius, radius);
        g.fillStyle = light;
        g.fill()
      } else if (bubble)
        g.drawImage(bubble, x - radius, y - radius, radius * 2, radius * 2)
    }
    const foamCount = (texture === 3 || texture === 5 ? 108 : 0) + Math.floor(foam);
    if (foamCount) {
      for (let i = 0; i < foamCount; i++) {
        const x = 80 + (i * 73.7) % 331, rad = 3 + (i % 6);
        const y =
            surfaceY + Math.sin(i * 8 + t * .6) * 17 * Math.sqrt(Math.max(0, 1 - ((x - 246) / 169) ** 2));
        circle(g, x, y, rad, rad * .72);
        g.fillStyle = i % 3 === 0 ? tint(.63) : tint(.90);
        g.fill();
        if (bubble) g.drawImage(bubble, x - rad, y - rad, rad * 2, rad * 2)
      }
    }
    if (r[3] > 0 && r[3] !== 4) {
      for (let i = 0; i < 27; i++) {
        const y = surfaceY + ((i * .618 + t * .045) % 1) * (bottom - surfaceY);
        g.fillStyle = ['#fffad8', '#ffd2ef', '#bcfbff'][i % 3];
        g.font = (6 + i % 7) + 'px serif';
        g.fillText(['', '✦', '◆', '❄', '', '◇', '✧', '❀'][r[3]], 85 + (i * 94.3) % 322, y)
      }
    }
    if (event && (event.c === 1 || event.c === 3) && event.v >= 0 && event.age < 1.7) {
      const im = image(item(event.c, event.v).replace('item', 'hint'));
      if (im.complete && im.naturalWidth) {
        g.globalAlpha = .85 * (1 - event.age / 1.7);
        for (let i = 0; i < 4; i++) {
          const x = 240 + Math.sin(i * 1.8 + event.age * 2) * (12 + event.age * 49);
          g.drawImage(im, x, surfaceY + event.age * (17 + i * 8), 12, 12)
        }
        g.globalAlpha = 1
      }
    }
    // 바닥에서 도는 자석 막대 — 손잡이를 돌린 만큼 함께 돌아요
    {
      const half = 8 + 40 * Math.abs(Math.cos(angle)), lean = Math.sin(angle) * 7;
      for (const [lw, color, dy] of [[17, '#3b2a4a3d', 5], [15, '#8f7f9d', 1.4], [13, '#f6f2f7', 0], [4, '#ffffff', -3.4]]) {
        g.beginPath();
        g.moveTo(246 - half + (lw === 4 ? 5 : 0), 343 - lean + dy);
        g.lineTo(246 + half - (lw === 4 ? 9 : 0), 343 + lean + dy);
        g.lineCap = 'round';
        g.lineWidth = lw;
        g.strokeStyle = color;
        g.stroke()
      }
      circle(g, 246, 343, 4.5, 7.5);
      g.fillStyle = '#7fd8c9';
      g.fill()
    }
    const led = g.createRadialGradient(246, 372, 0, 246, 372, 120);
    led.addColorStop(0, '#efffff73');
    led.addColorStop(1, '#d5ffff00');
    g.save();
    g.translate(0, 372);
    g.scale(1, .16);
    g.translate(0, -372);
    g.fillStyle = led;
    g.fillRect(120, 240, 252, 260);
    g.restore();
    g.restore();
    posterize(canvas, g)
  }
  function face(g, m, x, y, s) {
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.lineWidth = 3;
    g.strokeStyle = g.fillStyle = '#4c2930';
    g.lineCap = 'round';
    for (const side of [-1, 1]) {
      const xx = side * 20;
      if (m === 1 || m === 2 || m === 6 || m === 5 && side === 1) {
        g.beginPath();
        g.moveTo(xx - 5, 0);
        g.quadraticCurveTo(xx, m === 2 || m === 6 ? 6 : -8, xx + 5, 0);
        g.stroke()
      } else {
        circle(g, xx, 0, m === 4 ? 3.8 : 4.7, m === 3 ? 7 : 5.8);
        g.fill();
        circle(g, xx - 1.2, -2, 1.4, 1.6);
        g.fillStyle = '#fff';
        g.fill();
        g.fillStyle = '#4c2930'
      }
      circle(g, xx * 1.3, 8, 6, 3);
      g.fillStyle = '#f58b967d';
      g.fill();
      g.fillStyle = '#4c2930'
    }
    g.beginPath();
    if (m === 3 || m === 6) {
      circle(g, 0, 9, 4, 5);
      g.fill()
    } else if (m === 1) {
      g.moveTo(-7, 6);
      g.quadraticCurveTo(0, 25, 7, 6);
      g.closePath();
      g.fill();
    } else {
      g.moveTo(-5, 7);
      g.quadraticCurveTo(0, m === 4 ? 3 : 15, 5, 7);
      g.stroke()
    }
    g.restore()
  }
  const faces = Array.from({length: 7}, (_, i) => {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 74;
    face(c.getContext('2d'), i, 80, 28, 2);
    return c
  });
  function sprite(r, traits, yawning = false) {
    const b = LabRules.body(r), mood = yawning ? 6 : traits?.expression ?? r[5], key = [b,r[0],r[3],mood,traits?.freckles,traits?.shimmer].join('/');
    if (composed.has(key)) return composed.get(key);
    const img = image('art/body' + b + '.webp');
    if (!img.complete || !img.naturalWidth) return null;
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const mask = image('art/mask' + b + '.webp');
    if (!mask.complete || !mask.naturalWidth) return null;
    const tint = document.createElement('canvas');
    tint.width = c.width;
    tint.height = c.height;
    const tg = tint.getContext('2d');
    tg.drawImage(mask, 0, 0);
    tg.globalCompositeOperation = 'source-in';
    tg.fillStyle = LabRules.palette[r[0]];
    tg.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'color';
    g.drawImage(tint, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = .28;
    g.drawImage(tint, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    if (r[3] >= 0) {
      g.save();
      g.globalCompositeOperation = 'source-atop';
      for (let i = 0; i < 18; i++) {
        g.font = (6 + (i % 4) * 2) + 'px serif';
        g.fillStyle = i % 2 ? '#fff9bd' : '#fff4ef';
        g.fillText(['•', '✦', '◆', '❄', '○', '◇', '✧', '❀'][r[3]], (i * 67) % c.width, (i * 37) % c.height)
      }
      g.restore()
    }
    if (traits?.shimmer) {
      g.save();
      g.globalCompositeOperation = 'source-atop';
      const sheen = g.createLinearGradient(0,c.height,c.width,0);
      ['#c5aaff18','#baffec88','#fff9dd44','#ffb9df88','#a4dfff33'].forEach((color,i)=>sheen.addColorStop(i/4,color));
      g.fillStyle = sheen;
      g.fillRect(0,0,c.width,c.height);
      g.restore();
    }
    if (traits?.freckles) {
      g.fillStyle='#995869aa';
      for(let i=0;i<traits.freckles;i++) for(const side of [-1,1]) {
        circle(g,c.width*(.5+side*(.12+.012*(i%3))),c.height*(.66+.016*Math.sin(i*2)),c.width*.007,c.width*.005);
        g.fill();
      }
    }
    const f = faces[mood], w = c.width * .46;
    g.drawImage(f, (c.width - w) / 2, c.height * .61 - w * .18, w, w * f.height / f.width);
    if (composed.size > 64) composed.clear();
    composed.set(key, c);
    return c
  }
  function slime(canvas, r, dt, reduced, traits, wake=3) {
    const g = fitted(canvas), w = canvas.width, h = canvas.height;
    g.clearRect(0, 0, w, h);
    const im = sprite(r,traits,!reduced && wake>1 && wake<2.1);
    if (!im) return;
    velocity += (-spring * (r[1]===2 ? 135 : 95) - velocity * (r[1]===2 ? 5 : 11)) * dt;
    spring += velocity * dt;
    const fit = Math.min(w * .81 / im.width, h * .81 / im.height) * (traits?.size || 1), sw = im.width * fit,
          sh = im.height * fit;
    const pulse = reduced ? 0 : spring + Math.sin(clock * 2.5) * .029;
    g.shadowColor = '#ffcda45c';
    g.shadowBlur = 6;
    const strips = 32;
    for (let i = 0; i < strips; i++) {
      const sy = i * im.height / strips, v = i / strips,
            wide = sw * (1 + pulse * Math.sin(v * Math.PI) * .8), high = sh * (1 - pulse * .45);
      g.drawImage(
          im, 0, sy, im.width, im.height / strips, (w - wide) / 2, h - high + v * high, wide,
          high / strips + .7);
      g.shadowBlur = 0
    }
    if (traits?.shimmer && !reduced) {
      const x = ((clock % 4) / 4 * 2 - .5) * w;
      const glint = g.createLinearGradient(x, h*.3, x+w*.2, h*.35);
      glint.addColorStop(0,'transparent');
      glint.addColorStop(.5,'rgba(229,255,250,.45)');
      glint.addColorStop(1,'transparent');
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = glint;
      g.fillRect(0,0,w,h);
      g.restore();
    }
  }
  function time(dt) {
    clock += dt;
    foam = Math.max(0,foam-dt*1.8);
    transition = Math.min(1, transition + dt*2.4);
    if (event) event.age += dt;
    impulse = Math.max(0, impulse - dt * .6)
  }
  return {
    item, image, liquid, slime, sprite, stir, clear, add, time, surface: () => surfaceFraction, preview: value => preview = value,
                                                                               foam: () => foam = Math.min(65,foam+12), poke: (force=4.6) => velocity = force, whirl: v => whirl = v
  }
})();
