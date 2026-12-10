const chairCatalog={"classic/chair":{"views":{"down":"art/classic98/new_classic_chair_classic_chair@down.webp","up":"art/classic98/new_classic_chair_classic_chair@up.webp","left":"art/classic98/new_classic_chair_classic_chair@left.webp","right":"art/classic98/new_classic_chair_classic_chair@right.webp"},"facing":"up"},"aqua/chair":{"views":{"down":"art/theme-defaults/546584275e51e9d1e9e772dc.webp","up":"art/theme-defaults/f51ed04b58b92e2b6091c08a.webp","left":"art/theme-defaults/22b0752a63c8d3e35ed5a172.webp","right":"art/theme-defaults/f98cb7523a123b62e631ab8d.webp"},"facing":"up"},"aero/chair":{"views":{"down":"art/theme-defaults/15eddba64075b766689cc10a.webp","up":"art/theme-defaults/93f0a6cffa209c4126cafc2b.webp","left":"art/theme-defaults/ac507a6b6a10be6e32041b46.webp","right":"art/theme-defaults/23622a133dffbe19ee2fcf1c.webp"},"facing":"up"},"aero/pod":{"views":{"down":"art/theme-defaults/735718cf0b4640ad22a98838.webp","up":"art/theme-defaults/8a2ed64781c2acfe835f81ff.webp","left":"art/theme-defaults/6b0bfa1eaf7fdf8bad86721c.webp","right":"art/theme-defaults/f20969d7a21f75e9618dfd14.webp"},"facing":"down"},"a2_diningchair":{"views":{"down":"art/chair-views/a2_diningchair-down.webp","up":"art/chair-views/a2_diningchair-up.webp","left":"art/chair-views/a2_diningchair-left.webp","right":"art/chair-views/a2_diningchair-right.webp"},"facing":"down"},"a2_rockingchair":{"views":{"down":"art/chair-views/a2_rockingchair-down.webp","up":"art/chair-views/a2_rockingchair-up.webp","left":"art/chair-views/a2_rockingchair-left.webp","right":"art/chair-views/a2_rockingchair-right.webp"},"facing":"down"},"c2_armchair":{"views":{"down":"art/chair-views/c2_armchair-down.webp","up":"art/chair-views/c2_armchair-up.webp","left":"art/chair-views/c2_armchair-left.webp","right":"art/chair-views/c2_armchair-right.webp"},"facing":"down"},"c2_rockingchair":{"views":{"down":"art/chair-views/c2_rockingchair-down.webp","up":"art/chair-views/c2_rockingchair-up.webp","left":"art/chair-views/c2_rockingchair-left.webp","right":"art/chair-views/c2_rockingchair-right.webp"},"facing":"down"},"p2_armchair":{"views":{"down":"art/chair-views/p2_armchair-down.webp","up":"art/chair-views/p2_armchair-up.webp","left":"art/chair-views/p2_armchair-left.webp","right":"art/chair-views/p2_armchair-right.webp"},"facing":"down"},"p2_deskchair":{"views":{"down":"art/chair-views/p2_deskchair-down.webp","up":"art/chair-views/p2_deskchair-up.webp","left":"art/chair-views/p2_deskchair-left.webp","right":"art/chair-views/p2_deskchair-right.webp"},"facing":"up"},"pink/chair":TOPDOWN.rooms.pink.items.chair};
'use strict';
const chairDirections = ['up','right','down','left'];
const seatVectors = {up:[0,-1], right:[1,0], down:[0,1], left:[-1,0]};
function prepareSeatViews(items) {
  for (const item of Object.values(items)) {
    const chair = chairCatalog[item.product];
    if (!chair) continue;
    if (!item.views) item.views = chair.views;
    item.facing ||= chair.facing;
    item.seat ||= [0.50, 0.80];
    item.turnable = true;
    item.img = item.views[item.facing];
  }
}
function loadSeatTurn(c, raw) {
  if (!c.views) return Boolean(raw);
  // Old saves used a boolean toggle (the opposite view, or a mirrored profile).
  if (raw === true) return 2;
  return Number.isInteger(raw) ? (raw % 4 + 4) % 4 : 0;
}
function seatOverlayAssets(c) {
  return typeof c.frontOverlay === 'string' ? [c.frontOverlay] : Object.values(c.frontOverlay || {});
}
// A swivel chair can turn toward its workstation as the player sits down. The
// empty chair keeps its saved orientation, including when walking past it.
function mountedSeatDirection(id) {
  const c = config[id], facing = seatDirection(id);
  const desk = c.swivelDesk;
  if (facing !== 'down' || !desk || !config[desk] || state(desk).stored) return facing;
  const host = itemBox(desk), b = itemBox(id), cx = b.x + b.w / 2;
  const gap = b.y + b.h * .5 - host.bottom;
  return cx >= host.x + host.w*.12 && cx <= host.x + host.w*.88 && gap >= -22 && gap <= 24 ? 'up' : facing;
}
function displaySeatDirection(id) {
  return walker && selectedSeat === id && walker.state.pose !== 'stand' ? mountedSeatDirection(id) : seatDirection(id);
}
function drawSeatForeground(id) {
  const c = config[id], dir = mountedSeatDirection(id);
  const overlay = typeof c.frontOverlay === 'string' ? c.frontOverlay : c.frontOverlay?.[dir];
  if (overlay && art[overlay]) {
    placeFurniture(id, {img: art[overlay], flip: !c.views && !c.turnImg && turned(id)});
  } else if (dir === 'up' || (!c.views && c.backEdge)) drawChairBack(id);
}
function cushionRange(id) {
  const c = config[id];
  if (c.views || !['down', 'up'].includes(seatDirection(id))) return null;
  let range = c.seatRange;
  if (!range && (id === 'sofa' || id === design.sofa || id === 'bench')) {
    range = id === 'bench' && R.edition === 'winter-window-v1' ? [.44, .84] : [.2, .8];
  }
  if (!range) return null;
  return turned(id) ? [1 - range[1], 1 - range[0]] : range;
}
function seatedAvatarAnchor(id, box) {
  const c = config[id], direction = mountedSeatDirection(id);
  const fixed = c.seatAnchors?.[direction];
  if (fixed) return {x: box.x + box.w * fixed[0], y: box.y + box.h * fixed[1]};
  if (c.product === 'pink/chair' && (direction === 'left' || direction === 'right')) {
    // Anchor the seated hips on the cushion surface. The pose atlas uses a shoe baseline;
    // its side-view hip is 7 px behind, 15 px above that origin in the source atlas.
    const facing = direction === 'right' ? 1 : -1;
    return {x: box.x + box.w * (.5 + facing * .024) + facing * 7 * avatarScale,
            y: box.y + box.h * .52 + 15 * avatarScale};
  }
  let seatY = box.h * c.seat[1];
  if (c.views) seatY = direction === 'up' ? Math.min(26, seatY) : box.h * .81;
  return {x: box.x + box.w * (selectedSeatFraction ?? seatX(id)), y: box.y + seatY};
}
function standFromSeat() {
  if (!walker || draft || !selectedSeat || walker.state.pose === 'stand') return false;
  // The logical player stays on the accessible approach tile while seated.
  const c=Math.round(walker.state.x), r=Math.round(walker.state.y);
  if (!blocked(c,r)) walker.go(c,r); else if (!resetWalker(worldX(c),worldY(r))) return false;
  selectedSeat=null; hint.textContent='일어났어요.'; wake(); return true;
}
// First walkable-grid center beyond our own collision margin. Only this
// column (or row for a profile chair) can lead to the chosen seat position.
function seatApproaches(id, fraction) {
  const b = itemBox(id), [l,t,r,bottom] = footprint(id), dir = mountedSeatDirection(id);
  const [vx, vy] = seatVectors[dir];
  const x = b.x + b.w * fraction, y = (t + bottom) / 2;
  const left = gridX(l - 2), right = gridX(r + 2), top = gridY(t - 1), lower = gridY(bottom + 1);
  const frontCol = vx < 0 ? left - (worldX(left) >= l - 2 ? 1 : 0)
                 : vx > 0 ? right + (worldX(right) <= r + 2 ? 1 : 0) : gridX(x);
  const frontRow = vy < 0 ? top - (worldY(top) >= t - 1 ? 1 : 0)
                 : vy > 0 ? lower + (worldY(lower) <= bottom + 1 ? 1 : 0) : gridY(y);
  if (config[id].allowSideMount) {
    // A coffee table or blanket chest can occupy only part of a long seat's
    // front edge. Reach the nearest free part of the same edge, then sit on
    // the cushion actually tapped; never route through the blocking table.
    const cells = [{c:frontCol,r:frontRow}];
    if (config[id].seatRange && vy) {
      for (let col=gridX(l+2); col<=gridX(r-2); col++) {
        if (col !== frontCol) cells.push({c:col,r:frontRow});
      }
      cells.sort((a,b)=>Math.abs(a.c-frontCol)-Math.abs(b.c-frontCol));
    }
    if (config[id].deskChair && dir === 'up') {
      cells.push({c:left-(worldX(left)>=l-2?1:0),r:gridY(y)},
                 {c:right+(worldX(right)<=r+2?1:0),r:gridY(y)});
    }
    return cells.filter(p=>!blocked(p.c,p.r));
  }
  if (!blocked(frontCol, frontRow)) return [{c:frontCol, r:frontRow}];
  // At a computer desk the tabletop may physically cover the chair front.
  // Mount the same chair from one of its two adjacent sides.
  if (!(config[id].deskChair || chairCatalog[config[id].product]?.facing === 'up') || dir !== 'up') return [];
  const sides = [left - (worldX(left) >= l-2 ? 1 : 0), right + (worldX(right) <= r+2 ? 1 : 0)];
  return sides.map(c => ({c, r:gridY(y)})).filter(p => !blocked(p.c,p.r))
    .sort((a,b) => Math.abs(walker.state.x - a.c) - Math.abs(walker.state.x - b.c));
}
function seatTarget(id, worldPosition) {
  const b = itemBox(id), dir = mountedSeatDirection(id), range = cushionRange(id);
  if (!range) return {fraction: config[id].seatAnchors?.[dir]?.[0] ?? seatX(id), continuous:false};
  const f = (worldPosition - b.x) / b.w;
  // The approved winter bench has a bear permanently on its left cushion.
  if (id === 'bench' && R.edition === 'winter-window-v1' &&
      (turned(id) ? f > range[1] : f < range[0])) return null;
  return {fraction: Math.min(range[1], Math.max(range[0], f)), continuous:true};
}
function canMountNearby(id, cell, dx = 0, dy = 0) {
  const {x,y} = walker.state;
  if (Math.abs(cell.c - x) + Math.abs(cell.r - y) > 1.1) return false;
  const [l,t,r,b] = footprint(id);
  const wx = worldX(x), wy = worldY(y);
  const cx = worldX(cell.c), cy = worldY(cell.r);
  // A character standing behind a thin chair must not mount through its back.
  const fromX = cx < l ? 1 : cx > r ? -1 : 0, fromY = cy < t ? 1 : cy > b ? -1 : 0;
  if ((fromX > 0 && wx >= l) || (fromX < 0 && wx <= r) ||
      (fromY > 0 && wy >= t) || (fromY < 0 && wy <= b)) return false;
  return !(dx || dy) || (dx === fromX && dy === fromY);
}
function visitSeat(id, position, nearby) {
  const target = seatTarget(id, position);
  if (!target) {
    hint.textContent = '곰돌이 옆의 빈 방석을 눌러 주세요.';
    return false;
  }
  for (const p of seatApproaches(id, target.fraction)) {
    if (nearby && !canMountNearby(id,p)) continue;
    if (!walker.go(p.c, p.r, seatPoseByDirection[mountedSeatDirection(id)])) continue;
    selectedSeat = id;
    selectedSeatFraction = target.continuous ? target.fraction : null;
    hint.textContent = config[id].name + ' 쪽으로 걸어가요.';
    wake();
    return true;
  }
  hint.textContent = '이 자리 바로 앞에 설 공간과 걸어갈 길이 필요해요.';
  return false;
}
window.RoomSeatInput = {
  act() { return window.RoomRestInput.act(); },
  approach(dx,dy) { return window.RoomRestInput.activate(dx,dy); },
  enter(dx,dy) { return window.RoomRestInput.activate(dx,dy); },
  stand:standFromSeat,
  get seated() { return Boolean(walker && selectedSeat && walker.state.pose !== 'stand'); }
};
