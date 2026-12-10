'use strict';
// Geometry is measured in screen coordinates. The same anchors drive the artwork,
// magnetic targets, pointer gestures and the accessible demonstration.
function PourStation(canvas, vat, commit, sound, recipe) {
  const ctx = canvas.getContext('2d'), tau = Math.PI * 2;
  const gauge = document.getElementById('gaugeMood');
  const socket = document.getElementById('bulbSocket'), bulb = socket.firstElementChild;
  let displayedMood, seatedMood;
  const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);
  let hand, partial, drain, drop, imprint, afterBurst, time = 0, dirty = true;
  // 11/28 사용자 '향은 스프레이 말고 그냥 따르는 거, 기분은 표정 말고 비커': 향 병·기분 비커도 색처럼 기울여 따라요
  const pours = a => a.c < 2 || a.c === 2 || a.c === 5, liquidOf = a => a.c === 0 || a.c === 2 || a.c === 5 || (a.c === 1 && a.v === 0);
  const SCENT = ['#ff9cc4', '#f2b443', '#f7e25c', '#b98ef2', '#f4e7cb', '#8f5b3d', '#a9e27c', '#c7a8f2'],
        MOODC = ['#63e05c', '#ffd94c', '#52d9f1', '#f261d1', '#f3586c', '#a76ef3'];
  const fillColor = a => a.c === 0 ? LabRules.palette[a.v] : a.c === 2 ? SCENT[a.v] : a.c === 5 ? MOODC[a.v] :
                                     ['#83cefc', '#ffe288', '#fa64a7', '#ede4ff', '#ffe4ba', '#ffaecf'][a.v];
  function opening(a) {
    const wide = a.c === 1 || a.c === 5 || (a.c === 0 && [4, 5, 8, 9, 11].includes(a.v));
    return {side: a.w * 1.25 * (wide ? .38 : .14), neck: a.h * 1.25 * (a.c === 1 ? .38 : a.c === 2 ? .40 : .46)}; // 11/28 향은 실험실 유리병(지피티 그림) 목에서 나와요
  }
  function measure(c) {
    const r = vat.getBoundingClientRect(), x = r.left + .472 * r.width, y = r.top + .10 * r.height; // 비커 입구
    return {
      r,
      x,
      y,
      tx: x,
      ty: c === 4 ? r.top + .61 * r.height : y
    };
  }
  function nodeFor(a) {
    return document.querySelector('[data-cat="' + a.c + '"][aria-pressed="true"]') &&
        document.querySelector('.item[data-v="' + a.v + '"]');
  }
  function releaseShelf(a) {
    nodeFor(a)?.classList.remove('lifted');
  }
  function reset() {
    if (hand) releaseShelf(hand);
    hand = partial = drop = drain = imprint = afterBurst = null;
    Paint.preview(null);
    dirty = true;
  }
  function begin(c, v, button, x, y, auto = false) {
    if (hand?.stage === 'trigger') returnHome(hand, true); // 뿌리다 만 병은 선반으로 보내고 새로 집어요
    if (hand && hand.stage !== 'return' && hand.stage !== 'refill') return false;
    if (hand) releaseShelf(hand);
    const im = button.querySelector('img'), b = im.getBoundingClientRect();
    const ratio = im.naturalWidth / im.naturalHeight || .74;
    const h = Math.min(b.height, b.width / ratio), w = h * ratio;
    const p =
        partial && partial.c === c && partial.v === v && performance.now() < partial.until ? partial.p : 0;
    drain = partial = null;
    hand = {
      c,
      v,
      w,
      h,
      ox: b.left + b.width / 2,
      oy: b.top + b.height / 2,
      p,
      age: 0,
      stage: auto ? 'auto' : 'held',
      near: false,
      tilt: 0,
      flow: 0,
      burst: 0,
      beat: Math.round(p * 3),
      travel: 0,
      lastX: x,
      lastY: y,
      direction: 0,
      pulse: 0,
      ...measure(c)
    };
    // measure's x,y describe the mouth. Keep the finger independent of that anchor.
    hand.fx = x;
    hand.fy = y;
    hand.cx = hand.ox;
    hand.cy = hand.oy;
    button.classList.add('lifted');
    if (pours({c})) sound(6, 0, .65);
    Paint.preview(hand);
    return true;
  }
  function auto() {
    if (hand?.stage === 'held') {
      hand.stage = 'auto';
      hand.age = 0;
    }
  }
  function burst(a) {
    a.burst = 1;
    sound(a.c, a.v, .75);
  }
  function aim(x, y) {
    const a = hand;
    if (!a || a.stage !== 'held') return;
    const dx = x - a.lastX, dy = y - a.lastY;
    const radius = Math.max(39, Math.min(100, a.r.width * .23));
    const near = Math.hypot((x - a.tx) * .82, y - a.ty) < radius * (a.near ? 1.35 : 1);
    if (a.near && !near && a.flow > .1 && liquidOf(a)) lastDrop(a);
    const justEntered = near && !a.near;
    a.near = near;
    a.fx = x;
    a.fy = y;
    if (near && !justEntered && a.c === 3 && Math.abs(dx) > 1) {
      const dir = Math.sign(dx);
      if (dir !== a.direction) {
        a.travel = 0;
        a.direction = dir;
        a.shaken = false;
      }
      a.travel += Math.abs(dx);
      if (!a.shaken && a.travel > Math.max(6, radius * .12)) {
        a.shaken = true;
        a.shakes = Math.min(1, (a.shakes ?? a.p) + .25);
        burst(a);
      }
    }
    if (near && a.c === 4 && dy > 0) a.travel += Math.min(dy, radius);
    a.lastX = x;
    a.lastY = y;
  }
  function lastDrop(a) {
    drop = {x: a.x, y: a.y - 13, end: a.y, t: 0, color: fillColor(a) || '#d9faff'};
  }
  function returnHome(a, keep) {
    a.startX = a.cx;
    a.startY = a.cy;
    a.startTilt = a.tilt;
    a.stage = 'return';
    a.age = 0;
    a.flow = 0;
    if (keep && a.p > 0 && a.p < 1) {
      partial = {c: a.c, v: a.v, p: a.p, until: performance.now() + 4000};
    }
    Paint.preview(partial);
  }
  function release(cancelled = false) {
    const a = hand;
    if (!a || a.stage !== 'held') return;
    if (a.flow && pours(a)) lastDrop(a);
    returnHome(a, true);
  }
  function trigger(x, y) {
    const a = hand;
    if (a?.stage !== 'trigger' || Math.hypot(x - a.cx, y - a.cy) > Math.max(44, a.h * .85)) return false;
    a.stage = 'held';
    a.near = true;
    a.pulse = 0;
    a.beat++;
    a.p = Math.min(1, a.beat / 3);
    burst(a);
    if (a.p === 1) finish(a);
    return true;
  }
  function empty(c, v) {
    reset();
    drain = {c, v, p: 1, t: 0, ...measure(c)};
    Paint.preview(drain);
  }
  function finish(a) {
    if (a.c === 4) imprint = {...a, life: 1.1};
    if (a.c === 3) afterBurst = {...a, burst: 1};
    commit(a.c, a.v);
    nodeFor(a)?.classList.add('lifted');
    returnHome(a, false);
  }
  function update(dt) {
    time += dt;
    if (partial && performance.now() >= partial.until) {
      partial = null;
      Paint.preview(null);
      dirty = true;
    }
    if (afterBurst && (afterBurst.burst -= dt * 2.35) <= 0) {
      afterBurst = null;
      dirty = true;
    }
    if (imprint && (imprint.life -= dt) <= 0) {
      imprint = null;
      dirty = true;
    }
    if (drop && (drop.t += dt) > .23) {
      drop = null;
      dirty = true;
    }
    if (drain) {
      drain.t += dt;
      drain.p = clamp(1 - drain.t / .8);
      if (!drain.p) {
        drain = null;
        Paint.preview(null);
        dirty = true;
      }
    }
    const a = hand;
    if (!a) return;
    a.age += dt;
    a.burst = Math.max(0, a.burst - dt * 2.35);
    if (a.stage === 'return' || a.stage === 'refill') {
      const t = ease(clamp(a.age / .45));
      if (a.stage === 'return') {
        a.cx = lerp(a.startX, a.ox, t);
        a.cy = lerp(a.startY, a.oy, t) - Math.sin(t * Math.PI) * a.h * .16;
        a.tilt = a.startTilt * (1 - t);
        if (t === 1) {
          a.stage = 'refill';
          a.age = 0;
          a.used = a.p;
        }
      } else {
        a.p = a.used * (1 - ease(clamp(a.age / 1.45)));
        if (a.age >= 1.45) {
          releaseShelf(a);
          hand = null;
          dirty = true;
        }
      }
      return;
    }
    const automatic = a.stage === 'auto', wasNear = a.near;
    if (automatic) a.near = a.age > .22;
    let angle = 0, x = a.fx, y = a.fy - a.h * .16;
    const large = a.h * 1.25, reach = automatic ? ease(clamp(a.age / .26)) : 1;
    const bias = automatic ? .7 : clamp(.42 + (a.fx - a.tx + a.fy - a.ty) / Math.max(60, a.r.width * .36));
    a.flow = a.near && a.stage !== 'trigger' ? .72 + .38 * bias : 0;
    if (a.near || automatic) {
      const lift = pours(a) ? large * .18 : large * .26;
      angle = pours(a) ? 1.30 + .79 * bias :
          a.c === 3   ? .18 + Math.sin(time * 19) * a.burst * .25 :
                        0;
      const mouth = pours(a) ? opening(a) : {side: 0, neck: 0};
      x = a.tx - Math.sin(angle) * mouth.neck - Math.cos(angle) * mouth.side;
      if (pours(a)) x -= a.r.width * .045;
      y = a.ty + Math.cos(angle) * mouth.neck - Math.sin(angle) * mouth.side - lift;
      if (a.c === 3) {
        x -= large * .21;
        x += (automatic ? Math.sin(a.age * 19) * large * .09 : clamp(a.fx - a.tx, -18, 18));
        y -= large * .54;
      }
      if (a.c === 4) y = a.ty - (1 - a.p) * large * .27;
      if (automatic) {
        x = lerp(a.ox, x, reach);
        y = lerp(a.oy, y, reach);
        angle *= reach;
      }
    }
    const smooth = automatic ? 1 : 1 - Math.exp(-dt * 28);
    a.cx = lerp(a.cx, x, smooth);
    a.cy = lerp(a.cy, y, smooth);
    a.tilt = lerp(a.tilt, angle, smooth);
    if (a.stage === 'trigger') {
      if (a.age > 4) returnHome(a, true);
      return;
    }
    if (!a.near) return;
    if (a.c === 3) {
      if (automatic && a.age > .25 + (a.beat + 1) * .30) {
        a.beat++;
        a.shakes = clamp((a.shakes ?? a.p) + .25);
        burst(a);
      }
      a.p = Math.min(a.shakes ?? a.p, a.p + dt / .99);
    } else {
      const rate = 1;
      const press = a.c === 4 && !automatic ? clamp(.74 + a.travel / 36, .74, 1.3) : 1;
      a.p = Math.max(a.p, Math.min(rate, 1, a.p + dt * a.flow * press / 1.32));
      const beat = Math.floor(a.p * (a.c === 1 && a.v === 4 ? 8 : 3));
      if (beat > a.beat) {
        a.beat = beat;
        burst(a);
      }
    }
    if (a.p >= 1) finish(a);
  }
  function ellipse(x, y, rx, ry, fill, stroke) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(.01, rx), Math.max(.01, ry), 0, 0, tau);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }
  }
  function gradient(x, y, x2, y2, stops) {
    const g = ctx.createLinearGradient(x, y, x2, y2);
    stops.forEach(([p, col]) => g.addColorStop(p, col));
    return g;
  }
  function picture(src, x, y, w, h) {
    const im = Paint.image(src);
    if (im.complete && im.naturalWidth) ctx.drawImage(im, x, y, w, h);
  }
  const profiles = new Map(), probe = document.createElement('canvas').getContext('2d');
  function glass(a, w, h) {
    // Work in vessel-local coordinates. Counter-rotate inside the glass clip
    // so gravity and the meniscus remain in screen space as the flask turns.
    const jar = a.c === 1, beaker = !jar && [4, 5, 8, 9, 11].includes(a.v);
    const neck = jar ? .44 : beaker ? .38 : .14, top = jar ? -.38 : -.46;
    ctx.save();
    ctx.scale(w, h);
    const shape = new Path2D();
    shape.moveTo(-neck, top);
    if (jar || beaker) {
      shape.bezierCurveTo(-neck, -.26, -.47, -.32, -.47, -.19);
      shape.lineTo(-.47, .37);
      shape.quadraticCurveTo(-.48, .48, 0, .47);
      shape.quadraticCurveTo(.48, .48, .47, .37);
      shape.lineTo(.47, -.19);
      shape.bezierCurveTo(.47, -.32, neck, -.26, neck, top);
    } else {
      shape.lineTo(-neck, -.22);
      if (a.v === 0) {
        shape.lineTo(-.46, .32);
        shape.quadraticCurveTo(-.56, .49, 0, .47);
        shape.quadraticCurveTo(.56, .49, .46, .32);
        shape.lineTo(neck, -.22);
      } else {
        shape.bezierCurveTo(-.18, -.09, -.51, -.08, -.48, .22);
        shape.bezierCurveTo(-.45, .56, .44, .58, .48, .21);
        shape.bezierCurveTo(.52, -.07, .18, -.09, neck, -.22);
      }
      shape.lineTo(neck, top);
    }
    shape.closePath();
    ctx.fillStyle = gradient(-.5, 0, .5, 0, [
      [0, '#fff5ffdb'], [.085, '#bfb1d1cc'], [.17, '#f5ffff80'], [.35, '#d1c6dc77'], [.66, '#b6c0dd77'],
      [.88, '#f8ffffaa'], [1, '#ad9abb']
    ]);
    ctx.save();
    ctx.shadowColor = '#57425f80';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 2;
    ctx.fill(shape);
    ctx.restore();
    ctx.lineWidth = .031;
    ctx.strokeStyle = '#82748eb0';
    ctx.stroke(shape);
    ctx.save();
    ctx.clip(shape);
    ctx.scale(1 / w, 1 / h);
    ctx.rotate(-a.tilt);
    const color = fillColor(a), remaining = 1 - a.p;
    const depth = (Math.abs(Math.cos(a.tilt)) * h + Math.abs(Math.sin(a.tilt)) * w) * .49;
    // Estimate filled area across this silhouette, rather than using its upright
    // bounding box (a tipped conical flask would look empty too early).
    const profileKey = (jar ? 'jar' : beaker ? 'beaker' : a.v === 0 ? 'cone' : 'round');
    if (!profiles.has(profileKey)) {
      const points = [];
      for (let i = 0; i < 20; i++)
        for (let j = 0; j < 22; j++) {
          const px = (i + .5) / 20 - 0.5, py = (j + .5) / 22 - 0.5;
          if (probe.isPointInPath(shape, px, py)) points.push([px, py]);
        }
      profiles.set(profileKey, points);
    }
    const dx = Math.sin(a.tilt) * w, dy = Math.cos(a.tilt) * h;
    const heights = profiles.get(profileKey).map(([px, py]) => dx * px + dy * py).sort((l, r) => l - r);
    const line =
        heights[Math.min(heights.length - 1, Math.floor(heights.length * (1 - remaining * .62)))] ?? depth;

    if (a.c === 1 && a.v > 0) {
      const size = Math.min(w * .86, h * .75);
      const single = a.v === 1 || a.v === 2;
      const shown = single && a.near && ['auto', 'held'].includes(a.stage) ? clamp(1 - a.p * 3.6) : remaining;
      picture(Paint.item(1, a.v).replace('item', 'hint'), -size * .5, depth - size * shown, size, size);
    } else if (remaining > .001) {
      ctx.fillStyle =
          gradient(0, line, 0, line + h * .85, [[0, '#ffffff'], [.035, color], [.62, color], [1, '#83619c']]);
      ctx.fillRect(-h - w, line, 2 * (h + w), h + w);
      ellipse(0, line, w * .65, h * .026, '#fff8dfb3');
      for (let i = 0; i < 9; i++) {
        const radius = w * (.014 + i % 3 * .007), bx = ((i * .618) % 1 - .5) * w * .82,
              by = line + ((i * .371 + .15) % 1) * h * .65;
        ctx.lineWidth = .8;
        ellipse(bx, by, radius, radius, '#ffffff31', '#fffaff90');
      }
    }
    ctx.restore();
    const shine = gradient(-.5, 0, .5, 0, [
      [0, '#8c758e80'], [.085, '#fff8ffbb'], [.13, '#ffffff00'], [.3, '#ffffff10'], [.72, '#ffffff00'],
      [.82, '#fffffd80'], [.89, '#ffffff00'], [1, '#ddd0fbd0']
    ]);
    ctx.fillStyle = shine;
    ctx.fill(shape);
    ctx.lineWidth = .018;
    ctx.strokeStyle = '#f9ecff';
    ctx.stroke(shape);
    ctx.lineWidth = .016;
    const rim = gradient(
        -neck, 0, neck, 0,
        [[0, '#78667e'], [.18, '#fff5e6'], [.44, '#aaa0b1'], [.71, '#fff8ee'], [1, '#a396aa']]);
    ellipse(0, top, neck + .025, .036, rim, '#fff7ff');
    ellipse(0, top - .002, neck * .86, .020, '#574b66', '#cec5d5');
    ctx.restore();
  }
  function vessel(a) {
    const returned = a.stage === 'refill',
          lift = returned    ? 0 :
        a.stage === 'return' ? 1 - clamp(a.age / .45) :
                               clamp(a.age / .12);
    const scale = 1 + .25 * lift, w = a.w * scale, h = a.h * scale;
    const im = Paint.image(Paint.item(a.c, a.v));
    // The detached cap belongs to the shelf, including while the jar travels home.
    if (a.c < 2 && !returned) {
      const bounce = Math.sin(clamp(a.age / .27) * Math.PI) * a.h * .13;
      const x = a.ox + a.w * .26, y = a.oy + a.h * .38 - bounce;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-.13);
      if (a.c === 1 && im.naturalWidth)
        ctx.drawImage(
            im, 0, 0, im.naturalWidth, im.naturalHeight * .27, -a.w * .34, -a.h * .13, a.w * .68, a.h * .18);
      else if (a.c === 2 && im.naturalWidth) // 향 병 유리 마개(그림 위쪽)를 선반에 내려 둬요
        ctx.drawImage(
            im, im.naturalWidth * .3, 0, im.naturalWidth * .4, im.naturalHeight * .2, -a.w * .2, -a.h * .08, a.w * .4, a.h * .2); // 선반 위에 놓여요
      else {
        ctx.fillStyle = gradient(
            -a.w * .09, 0, a.w * .09, 0, [[0, '#98653e'], [.3, '#edc89d'], [.7, '#c69764'], [1, '#85593b']]);
        ctx.fillRect(-a.w * .09, -a.h * .08, a.w * .18, a.h * .10);
        ellipse(0, -a.h * .08, a.w * .09, a.h * .02, '#f1d5b0');
      }
      ctx.restore();
    }
    ctx.save();
    ctx.translate(a.cx, a.cy);
    ctx.rotate(a.tilt);
    if (a.c === 1 && a.v === 5) ctx.scale(1 - .07 * Math.sin(a.p * 12), 1 + .04 * Math.sin(a.p * 12));
    if (a.c < 2)
      glass(a, w, h);
    else {
      if (a.c === 4) ctx.scale(1 + .08 * a.p, 1 - .14 * a.p);
      if (a.c === 3 && a.p > 0) {
        if (a.c === 3) {
          ellipse(0, h * .07, w * .48, h * .38, '#b7b1c9c9', '#f2dfef');
          ellipse(0, -h * .03, w * .46, h * .30, '#897f9d88', '#fff8ff');
        } else {
          ctx.globalAlpha = .55;
          picture(Paint.item(a.c, a.v), -w / 2, -h / 2, w, h);
          ctx.globalAlpha = 1;
        }
        ctx.save();
        ctx.beginPath();
        ctx.rect(-w / 2, h * (a.p - .5), w, h * (1 - a.p));
        ctx.clip();
        picture(Paint.item(a.c, a.v), -w / 2, -h / 2, w, h);
        ctx.restore();
      } else
        picture(Paint.item(a.c, a.v), -w / 2, -h / 2, w, h);
    }
    ctx.restore();
  }
  function ring(a) {
    const big = a.c < 4 || a.c === 5, rx = a.r.width * (big ? .165 : .083), ry = big ? a.r.height * .036 : rx * .65;
    ctx.lineWidth = Math.max(2, a.r.width * .009);
    ctx.lineCap = 'round';
    ellipse(a.tx, a.ty, rx, ry, null, '#5b4a6988');
    ctx.beginPath();
    ctx.ellipse(a.tx, a.ty, rx, ry, 0, -Math.PI / 2, -Math.PI / 2 + tau * Math.max(.009, a.p));
    ctx.strokeStyle = '#9bfff2';
    ctx.stroke();
  }
  function ribbon(x, y, ex, ey, color, width, wave) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + wave, y + (ey - y) * .35, ex - wave, ey - (ey - y) * .26, ex, ey);
    ctx.lineCap = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.lineWidth = width * .27;
    ctx.strokeStyle = '#fff9decf';
    ctx.stroke();
  }
  function actionEffect(a) {
    const r = a.r, w = r.width, s = Math.max(3, w * .016), surf = r.y + r.height * Paint.surface();
    if (pours(a)) {
      const color = fillColor(a), liquid = liquidOf(a);
      const mouth = opening(a);
      const x = a.cx + Math.sin(a.tilt) * mouth.neck + Math.cos(a.tilt) * mouth.side;
      const y = a.cy - Math.cos(a.tilt) * mouth.neck + Math.sin(a.tilt) * mouth.side;
      if (liquid || a.v === 5) {
        const swirl = a.v === 5 && a.c === 1 ? Math.sin(time * 19) * s * 2 : 0;
        ribbon(x, y, a.x + swirl, a.y, color, s * 1.24, swirl + s * .2);
        ribbon(a.x + swirl, a.y - 1, a.x + swirl * .4, surf, color, s * 1.05, swirl + s * .2);
        if (a.c === 1 && a.v === 5) {
          ctx.beginPath();
          for (let i = 0; i <= 70; i++) {
            const f = i / 70, angle = f * Math.PI * 8 * a.p, rad = s * (1 + 3 * f) * a.p;
            const px = a.x + Math.cos(angle) * rad, py = surf + Math.sin(angle) * rad * .32 - f * s * 1.3;
            if (i)
              ctx.lineTo(px, py);
            else
              ctx.moveTo(px, py);
          }
          ctx.lineWidth = s * 1.15;
          ctx.strokeStyle = '#ffa0bf';
          ctx.stroke();
          ctx.lineWidth = s * .35;
          ctx.strokeStyle = '#ffe9db';
          ctx.stroke();
        }
      } else {
        const count = [0, 1, 1, 4, 10][a.v] || 1;
        for (let i = 0; i < count; i++) {
          const f = (a.p * (count === 1 ? 1.02 : 2) + i / count) % 1;
          const ey = f < .43 ? lerp(y, a.y, f / .43) : lerp(r.y + r.height * .305, surf, (f - .43) / .57);
          const ex = lerp(x, a.x, clamp(f / .43)) + Math.sin(i * 5 + f * 6) * s * (a.v === 4 ? 1.8 : .5);
          if (a.v === 4) {
            ellipse(ex, ey, s * .6, s * .63, '#f3d397', '#fff2cf');
            ellipse(ex - s * .16, ey - s * .17, s * .15, s * .12, '#fff');
          } else {
            const sz = s * (a.v === 3 ? 2.9 : 5.6), wob = a.v === 2 ? Math.sin(f * 21) * .14 : 0;
            picture(
                Paint.item(1, a.v).replace('item', 'hint'), ex - sz / 2, ey - sz * .44, sz * (1 + wob),
                sz * (.85 - wob));
          }
        }
      }
      const f = (time * 2.7) % 1;
      ctx.globalAlpha = .7 * (1 - f);
      ctx.lineWidth = 1.6;
      ellipse(a.x, surf, s * (1 + 5 * f), s * (.4 + 1.25 * f), null, '#fff9ea');
      for (let i = 0; i < 4; i++) {
        const u = (f + i * .24) % 1;
        ellipse(
            a.x + (i % 2 ? 1 : -1) * s * u * (2 + i), surf - s * Math.sin(u * Math.PI) * (1 + i * .45),
            s * .27, s * .40, color);
      }
      ctx.globalAlpha = 1;
    } else if (a.c === 3 && a.burst > 0) {
      const f = 1 - a.burst;
      for (let i = 0; i < 16; i++) {
        const t = clamp(f * 1.4 + i * .021),
              x = lerp(a.cx + a.w * .3, a.x, t) + Math.sin(i * 4) * s * 2.6 * (1 - t),
              y = lerp(a.cy + a.h * .32, a.y, t * t);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(i + t * 5);
        ctx.fillStyle = ['#ffeda5', '#fff9fd', '#ef98dd', '#a0edff'][i % 4];
        ctx.fillRect(-s * .34, -s * .22, s * .68, s * .44);
        ctx.restore();
      }
    } else if (a.c === 4) {
      ctx.save();
      ctx.globalAlpha = .3 + .6 * a.p;
      ctx.shadowBlur = s * 3;
      ctx.shadowColor = '#fff3a8';
      picture(Paint.item(4, a.v), a.tx - a.w * .45, a.ty - a.h * .35, a.w * .9, a.h * .8);
      ctx.restore();
    }
  }
  function draw() {
    const mood = recipe()[5]; // 11/28: 기분은 비커로 따라요 — 램프 꽂이는 숨겨 둬요(style.css)
    if (!bulb.hidden) bulb.hidden = true;
    if (mood !== displayedMood) {
      gauge.hidden = true; // 11/25 사용자: 기기에 표정이 있는 건 싫어
      displayedMood = mood;
    }
    if (!hand && !partial && !drain && !drop && !imprint && !afterBurst && !dirty) return;
    const d = 1 / 3, w = canvas.clientWidth, h = canvas.clientHeight; // 11/28 사용자 '다 도트로': 붓는 물도 1/3 크기로 그려 도트처럼 크게 키워요(CSS pixelated)
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.clearRect(0, 0, w, h);
    dirty = false;
    const a = hand;
    if (drain) {
      const r = drain.r;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(r.x + .058 * r.width, r.y + .125 * r.height);
      ctx.quadraticCurveTo(
          r.x + .03 * r.width, r.y + .15 * r.height, r.x + .028 * r.width, r.y + .4 * r.height);
      ctx.lineTo(r.x + .028 * r.width, r.y + .94 * r.height);
      ctx.strokeStyle = (liquidOf(drain) ? fillColor(drain) : '#ff9cce');
      ctx.lineWidth = r.width * .018;
      ctx.setLineDash([8, 5]);
      ctx.lineDashOffset = -drain.t * r.height;
      ctx.globalAlpha = Math.min(1, drain.p * 3);
      ctx.stroke();
      ctx.restore();
    }
    if (imprint) {
      const m = imprint;
      ctx.save();
      ctx.globalAlpha = Math.min(.85, m.life);
      ctx.shadowColor = '#fff5ab';
      ctx.shadowBlur = 12;
      picture(Paint.item(4, m.v), m.tx - m.w * .48, m.ty - m.h * .39, m.w * .96, m.h * .78);
      ctx.restore();
    }
    if (partial) {
      ring({...partial, ...measure(partial.c)});
    }
    if (a) {
      if (a.near && ['auto', 'held', 'trigger'].includes(a.stage)) {
        ring(a);
        if (pours(a) && a.flow || a.c === 4) actionEffect(a);
      }
      if (a.stage === 'return' && a.p === 1 && a.age < .30) {
        ctx.globalAlpha = 1 - a.age / .30;
        ring(a);
        ctx.globalAlpha = 1;
      }
      vessel(a);
      if (a.near && a.burst > 0 && (a.stage === 'held' || a.stage === 'auto' || a.stage === 'trigger') &&
          a.c === 3)
        actionEffect(a);
    }
    if (afterBurst) actionEffect(afterBurst);
    if (drop) {
      const f = clamp(drop.t / .23);
      ellipse(drop.x, lerp(drop.y, drop.end, f * f), 2.6, 3.5, drop.color);
    }
  }
  function leaveShelf() {
    if (hand) {
      if (hand.stage === 'held' || hand.stage === 'trigger') returnHome(hand, true);
      releaseShelf(hand);
      hand = null;
      Paint.preview(partial);
      dirty = true;
    }
  }
  return {
    leaveShelf,
    begin,
    aim,
    release,
    auto,
    trigger,
    update,
    draw,
    reset,
    empty,
    get busy() {
      return !!hand && (hand.stage === 'held' || hand.stage === 'auto');
    }
  };
}
