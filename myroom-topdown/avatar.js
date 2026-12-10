// Every pose in the atlas uses the same scale and a shared baseline at row 97.
const spriteWidth = 80;
const spriteHeight = 100;
const baseline = 97;
const avatarScale = 5 / 8;

function paintAvatar(ctx, x, y, dir, phase, moving, pose) {
  const seated = Object.hasOwn(seatDirectionByPose, pose);
  const facing = seated ? seatDirectionByPose[pose] : dir;
  const side = facing === 'left' || facing === 'right';
  const column = side ? 1 : facing === 'up' ? 2 : 0;
  const beat = moving ? Math.floor(phase * 4) : 0;
  const row = seated ? 2 : beat % 2;
  // 11/24 사용자: 앞·옆·뒤 모두 자연스럽게 — 팔과 다리를 번갈아, 발이 모일 때 몸이 살짝 올라가요
  const strides = moving && !seated && ((window.__room?.walker?.running && window.RoomWardrobe?.runStrides) || window.RoomWardrobe?.strides); // 12/09 뛸 땐 털코트 뛰는 그림
  if (strides) {
    const step = Math.floor(phase * 8) % 8, view = side ? 1 : facing === 'up' ? 2 : 0;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    ctx.translate(x, y);
    ctx.scale(facing === 'right' ? -avatarScale : avatarScale, avatarScale);
    ctx.drawImage(strides, step * spriteWidth, view * spriteHeight, spriteWidth, spriteHeight, -spriteWidth/2, -baseline, spriteWidth, spriteHeight);
    ctx.restore(); return;
  }
  const image = window.RoomWardrobe?.atlas(avatarImage) || avatarImage;
  const sx = column * spriteWidth;
  const sy = row * spriteHeight;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y - (!seated && row === 1 ? avatarScale : 0));
  ctx.scale(facing === 'right' ? -avatarScale : avatarScale, avatarScale);
  // Alternate the leading leg while keeping the part in her hair on the same side.
  if (!side && !seated && beat === 3) {
    const hem = 78;
    ctx.drawImage(image, sx, sy, spriteWidth, hem, -spriteWidth/2, -baseline, spriteWidth, hem);
    ctx.scale(-1, 1);
    ctx.drawImage(image, sx, sy+hem, spriteWidth, spriteHeight-hem,
      -spriteWidth/2, hem-baseline, spriteWidth, spriteHeight-hem);
  } else {
    ctx.drawImage(image, sx, sy, spriteWidth, spriteHeight,
      -spriteWidth/2, -baseline, spriteWidth, spriteHeight);
  }
  ctx.restore();
}
