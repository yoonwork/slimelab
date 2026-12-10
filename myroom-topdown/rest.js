// Pillow center and upper edge of the quilt, measured in each bed sprite.
const bedding = {
  'pink/bed':[.50,.46], 'classic/bed':[.50,.39], 'aqua/bed':[.50,.51],
  'merge/bed15':[.50,.57], a2_bed:[.50,.50], a2_doublebed:[.50,.52],
  a2_kidsbunkdesk:[.43,.27], c2_bed:[.50,.51], c2_canopybed:[.50,.69],
  p2_bed:[.50,.51], p2_loftbed:[.40,.24], p2_singlebed:[.50,.46]
};
// 11/24 사용자: 누울 때 머리가 베개 위에. 침대 그림마다 잰 베개 가운데 높이(그림 위에서부터 비율)
const pillowY = {
  'pink-winter/bed':.27, 'classic-study/bed':.167, 'sky-room/bed':.23, 'aero-room/bed':.23, 'cozy/bed':.185, 'new_classic_bed_classic_bed':.30,
  'a2_bed':.31, 'a2_doublebed':.30, 'aqua__bed':.30, 'c2_bed':.30, 'c2_canopybed':.51, 'classic__bed':.30, 'merge__bed15':.42,
  'p2_bed':.27, 'p2_singlebed':.26, 'pink__bed':.27, 'ribbon/bunk':.215, 'h1-1':.27, 'h2-1':.25, 'h3-1':.25
};
const imgKey = id => String(config[id].img || '').replace(/\.\w+(\?.*)?$/, '');
// 이층 침대(매트리스가 옆으로 놓인 것): 머리를 왼쪽 베개에 두고 옆으로 누워요. [베개 가로, 베개 세로, 난간 위 끝]
const sideways = {'a2_kidsbunkdesk':[.19,.16,.30], 'p2_loftbed':[.27,.11,.235], 'ribbon-bunk':[.21,.10,.215]};
const sideOf = id => { const k = Object.keys(sideways).find(k => imgKey(id).endsWith(k)); return k && sideways[k]; };
const pillowOf = id => {
  const img = imgKey(id), key = Object.keys(pillowY).find(k => img === k || img.endsWith('/' + k));
  return key ? pillowY[key] : bedSpec(id)[1] * .62;
};
const sleeper = new Image();
sleeper.src = 'art/minimi-rest.png';
const bedSpec = id => config[id]?.bedding || bedding[config[id]?.product];

function paintInBed(id) {
  const b = itemBox(id), [pillow] = bedSpec(id);
  const cx = b.x + b.w * (state(id).turn ? 1-pillow : pillow);
  const image = window.RoomWardrobe?.sleeper(sleeper) || sleeper;
  if (!image.width || !image.height) return;
  const aspect = image.height / image.width;
  const side = sideOf(id);
  if (side) { // 11/24 사용자: 이층 침대는 옆으로 누워요
    const long = Math.min(91 * avatarScale, b.w * .6), thick = long / aspect, flip = state(id).turn;
    const head = b.x + b.w * (flip ? 1 - side[0] : side[0]), mid = b.y + b.h * side[1];
    ctx.save(); ctx.beginPath(); ctx.rect(b.x - 4, b.y - 40, b.w + 8, 40 + b.h * side[2]); ctx.clip();
    ctx.translate(Math.round(head), Math.round(mid)); ctx.scale(flip ? -1 : 1, 1); ctx.rotate(-Math.PI / 2);
    sampleArt(image, thick); ctx.drawImage(image, -thick / 2, -long * .27, thick, long); ctx.restore(); return;
  }
  // 11/24 사용자: 이불 속에 들어가지 않고 침대 위에 그대로 누워요. 서 있을 때와 같은 크기, 머리는 베개 쪽
  const width = Math.min(64 * avatarScale, b.w * .62);
  const height = width * aspect;
  const top = Math.max(b.y - 3, b.y + b.h * pillowOf(id) - height * .27); // 머리 가운데가 베개 가운데에
  ctx.save();
  ctx.fillStyle = 'rgba(80,40,50,.16)';
  ctx.beginPath(); ctx.ellipse(cx, top + height * .74, width * .34, height * .24, 0, 0, 2 * Math.PI); ctx.fill();
  sampleArt(image, width);
  ctx.drawImage(image, Math.round(cx-width/2), Math.round(top), width, height);
  ctx.restore();
}

function nearbyRestTarget(dx, dy) {
  const x = worldX(walker.state.x), y = worldY(walker.state.y);
  let best = null, distance = Infinity;
  for (const id of placed()) {
    if (!config[id].seat && !bedSpec(id)) continue;
    if (config[id].seat && !bedSpec(id)) {
      const target = seatTarget(id,x);
      if (!target) continue;
      const allowed = seatApproaches(id,target.fraction).some(p => canMountNearby(id,p,dx,dy));
      if (!allowed) continue;
    }
    const [l,t,r,b] = footprint(id);
    const gapX = Math.max(0,l-x,x-r)/stepX, gapY = Math.max(0,t-y,y-b)/stepY;
    const d = Math.hypot(gapX,gapY);
    if (d > 2.35 || d >= distance) continue;
    if ((dx > 0 && x >= l) || (dx < 0 && x <= r) || (dy > 0 && y >= t) || (dy < 0 && y <= b)) continue;
    if ((dx && gapY > .6) || (dy && gapX > .6)) continue;
    best = id; distance = d;
  }
  return best;
}

window.RoomRestInput = {
  stand: standFromSeat,
  activate(dx, dy) {
    if (!walker || draft || walker.state.pose !== 'stand' || Math.abs(dx)+Math.abs(dy)!==1) return false;
    const id = nearbyRestTarget(dx,dy);
    return id ? visit(id, worldX(walker.state.x), true) : false;
  },
  act() {
    if (!walker || draft) return false;
    if (standFromSeat()) return true;
    const id = nearbyRestTarget(0,0);
    return id ? visit(id, worldX(walker.state.x), true) : false;
  }
};
