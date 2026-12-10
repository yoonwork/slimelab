// The saved appearance is shared across top-down rooms. Each pose keeps the game's native pixel size.
(() => {
  'use strict';
  const key = 'slimelab.minimi.look.v2';
  const legacyKey = 'slime-myroom-minimi-v1';
  const choices = {
    ...MinimiDetails.choices,
    hair: ['기본 양갈래','턱선 단발','반묶음','밤톨 쇼트'],
    color: ['기본','다크초코','허니','로즈'],
    outfit: ['분홍 원피스','딸기 체크','클래식 조끼','아쿠아 재킷','딸기 블루종','올리브 셔츠','하늘색 셔츠','수영 점프수트','분홍 패딩']
  };
  const necks = [[[40,53],[41,53],[40,53],[40,52],[41,52],[40,52],[41,61],[44,61],[39,63]],[[40,53],[42,53],[40,53],[40,52],[42,52],[40,52],[40,61],[45,61],[40,63]],[[40,53],[41,53],[40,53],[40,52],[41,52],[40,52],[40,61],[45,61],[40,63]],[[40,53],[42,53],[40,53],[40,52],[42,52],[40,52],[40,61],[44,61],[40,63]],[[40,53],[40,53],[40,53],[40,52],[40,52],[40,52],[40,61],[45,61],[40,63]],[[40,53],[43,53],[40,53],[40,52],[43,52],[40,52],[40,61],[45,61],[40,63]],[[40,53],[43,53],[40,53],[40,52],[43,52],[40,52],[40,61],[45,61],[40,63]],[[40,53],[40,53],[40,53],[40,52],[40,52],[40,52],[40,62],[46,62],[40,62]]];
  const valid = (n, length) => Number.isInteger(n) && n >= 0 && n < length;
  const clean = source => Object.fromEntries(Object.keys(choices).map(k => [k,valid(source?.[k],choices[k].length) ? source[k] : 0]));
  const defaultLook = clean({});
  const isDefault = look => Object.keys(defaultLook).every(k=>look[k]===0);
  function record(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch { return null; }
  }
  function read() {
    const current = record(key);
    if (current?.version === 2) return clean(current.look);
    const old = record(legacyKey);
    // 1.3.7에서 바꿔 입힌 미니미는 이어받고, 한 번도 안 바꿨으면 새 기본 모습이에요
    if (!old || !(old.topdownWorn || old.hair || old.outfit || old.style || old.color)) return {...defaultLook};
    const hair = valid(old.hair,9) ? old.hair : 0;
    const outfit = valid(old.outfit,3) ? old.outfit : 0;
    return clean({hair:[1,1,1,3,3,3,0,2,2][hair],outfit:outfit+(old.style===1?3:0)+1,color:old.color});
  }
  const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const bitmaps=new Map();
  function load(file) {
    if (!bitmaps.has(file)) {
      const im=new Image(); im.src='art/'+file;
      bitmaps.set(file, im.decode().then(()=>im).catch(err=>{bitmaps.delete(file);throw err;}));
    }
    return bitmaps.get(file);
  }
  async function images() {
    await MinimiDetails.ready();
    const names = ['wardrobe/bodies.webp','wardrobe/approved-heads.webp','wardrobe/approved-bodies.webp',
      'wardrobe/approved-sleep-heads.webp','wardrobe/approved-sleep-body.webp'];
    return Promise.all(names.map(load));
  }
  const frame = (g,im,sx,sy,w,h,dx=0,dy=0) => g.drawImage(im,sx,sy,w,h,dx,dy,w,h);
  // 11/26 사용자 '서는 옆모습이 이상하다': 갈아입은 옷의 옆모습이 막대기처럼 얇아서, 안쪽 세로줄 다섯 개를 한 번씩 더 그려 도톰하게(외곽선은 그대로). 옆걸음도 같이
  function plump(im,sx,sy) {
    const c=canvas(80,100),g=c.getContext('2d');g.imageSmoothingEnabled=false;
    for(const [y,h,cols,shift] of [[0,78,[36,39,41,43,45],-1],[78,22,[38,41,44],0]]){ // 몸통은 다섯 줄, 다리는 세 줄
      let from=0,d=shift;
      for(const x of [...cols,79]){g.drawImage(im,sx+from,sy+y,x-from+1,h,from+d,y,x-from+1,h);from=x;d++;}
    }
    return c;
  }
  const HEM=78; // 치마·바지 끝. 이 아래가 다리
  function paint(look, pose, view, maps, step='') {
    const sleep = view === 3, w=sleep?64:80, h=sleep?91:100;
    const output=canvas(w,h), g=output.getContext('2d',{willReadFrequently:true});
    const seq=pose*3+view, sx=view*80, sy=pose*100;
    const [bodies,originalHeads,originalBodies,sleepHeads,sleepBody]=maps;
    const outfit=look.outfit-1;
    const originalNeck=sleep?MinimiOriginalNecks.sleep:MinimiOriginalNecks.frames[seq];
    const neck=outfit<0 ? originalNeck : sleep?[32,52]:necks[outfit][seq];
    if (step) { // 11/24 걷기: 머리는 그대로 두고 몸만. other=반대쪽 발·팔, mid=다리를 모으는 중간
      const im=outfit<0?originalBodies:bodies, at=p=>outfit<0?[sx,p*100]:[(p*3+view)*80,outfit*100];
      const part=(p,y0,y1,flip)=>{const [bx,by]=at(p),cx=(outfit<0?MinimiOriginalNecks.frames[p*3+view]:necks[outfit][p*3+view])[0]+(view===1?3:0);
        g.save();g.imageSmoothingEnabled=false;g.translate(cx,0);g.scale(flip?-1:1,1);g.drawImage(im,bx,by+y0,80,y1-y0,-cx,y0,80,y1-y0);g.restore();};
      if(step==='other'){ if(view===1){part(1,HEM,100,false);part(1,0,HEM,true);} else part(1,0,100,true); }
      else { // 벌린 두 다리를 굵기 그대로 안쪽으로 모아요
        const [bx,by]=at(1),cx=(outfit<0?MinimiOriginalNecks.frames[3+view]:necks[outfit][3+view])[0]+3;
        for(const [x0,x1,d] of [[cx,80,-5],[0,cx,5]]) g.drawImage(im,bx+x0,by+HEM,x1-x0,100-HEM,x0+d,HEM,x1-x0,100-HEM);
        part(0,0,HEM,false); }
    } else if (outfit<0) {
      if(sleep) g.drawImage(sleepBody,0,0); else frame(g,originalBodies,sx,sy,80,100);
    } else if (sleep) {
      frame(g,bodies,0,outfit*100+50,80,50,-8,49);
    } else if(view===1 && pose===0) g.drawImage(plump(bodies,80,outfit*100),0,0);
    else frame(g,bodies,seq*80,outfit*100,80,100);
    const head=canvas(w,h), face=head.getContext('2d',{willReadFrequently:true});
    if (sleep) frame(face,sleepHeads,0,look.color*91,64,91);
    else frame(face,originalHeads,sx,look.color*300+sy,80,100);
    const angle={view,pose,original:true,neck:originalNeck};
    MinimiDetails.paintHair(face,look,angle);
    MinimiDetails.paint(face,look,angle);
    g.drawImage(head,neck[0]-originalNeck[0],neck[1]-originalNeck[1]);
    return output;
  }
  async function sample(look,view=0,pose=0) {
    const l=clean(look);
    if(isDefault(l)){
      const a=await load(view===3?'minimi-rest.png':'minimi.png');
      if(view===3)return a;
      const c=canvas(80,100);frame(c.getContext('2d'),a,view*80,pose*100,80,100);return c;
    }
    return paint(l,pose,view,await images(l));
  }
  async function compose(look) {
    if(isDefault(look))return null;
    const maps=await images(look), sheet=canvas(240,300), g=sheet.getContext('2d');
    for(let row=0;row<3;row++)for(let col=0;col<3;col++)g.drawImage(paint(look,row,col,maps),col*80,row*100);
    return {sheet,sleep:paint(look,0,3,maps)};
  }
  // 11/24 사용자 '옆으로 걸을 때 이상하다' → 옷 여덟 벌의 옆걸음(몸만, 코덱스). 몸통은 그대로 서 있고 다리·팔만 번갈아, 머리는 서 있을 때 자리에 얹어요
  async function sideRow(g,look,maps) {
    const body=await load('wardrobe/side-walk.webp'),outfit=look.outfit-1,o=MinimiOriginalNecks.frames[1],n=outfit<0?o:necks[outfit][1];
    const head=canvas(80,100),f=head.getContext('2d',{willReadFrequently:true}); frame(f,maps[1],80,look.color*300,80,100);
    const angle={view:1,pose:0,original:true,neck:o}; MinimiDetails.paintHair(f,look,angle); MinimiDetails.paint(f,look,angle);
    g.save();g.beginPath();g.rect(0,100,640,100);g.clip();
    for(let i=0;i<8;i++){const up=i%4===2?1:0; if(outfit<0)g.drawImage(body,i*80,look.outfit*100,80,100,i*80,100-up,80,100);else g.drawImage(plump(body,i*80,look.outfit*100),i*80,100-up); g.drawImage(head,i*80+n[0]-o[0],100-up+n[1]-o[1]);}
    g.restore();
  }
  // 걷는 그림 한 장: 가로 = 여덟 박자(서기·중간·왼발·중간·서기·중간·오른발·중간), 세로 = 앞·옆·뒤
  // 몸·머리 층을 따로(걷기 만들 때): paint()와 같은 그림을 합치지 않은 채로
  function layers(look,pose,view,maps){
    const seq=pose*3+view,sx=view*80,sy=pose*100,[bodies,originalHeads,originalBodies]=maps,outfit=look.outfit-1;
    const originalNeck=MinimiOriginalNecks.frames[seq],neck=outfit<0?originalNeck:necks[outfit][seq];
    const body=canvas(80,100),g=body.getContext('2d',{willReadFrequently:true});
    if(outfit<0)frame(g,originalBodies,sx,sy,80,100);else frame(g,bodies,seq*80,outfit*100,80,100);
    const head=canvas(80,100),face=head.getContext('2d',{willReadFrequently:true});frame(face,originalHeads,sx,look.color*300+sy,80,100);
    const angle={view,pose,original:true,neck:originalNeck};MinimiDetails.paintHair(face,look,angle);MinimiDetails.paint(face,look,angle);
    const placed=canvas(80,100),p=placed.getContext('2d',{willReadFrequently:true});p.drawImage(head,neck[0]-originalNeck[0],neck[1]-originalNeck[1]);
    const px=c=>c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,80,100).data;
    return {body:px(body),head:px(placed),neck};
  }
  /* walk-gen:start — 앞·뒤 걷기 여덟 장을 만드는 함수(도구로 따로 만들어 시험한 것을 그대로 붙여요. 고칠 땐 scratchpad/walk 시험 도구로) */
// Walk cycle (8 frames) for the front / back views of the minimi.
//
// The standing headless body is cut into parts by its own shape and colours (nothing is hard-coded per outfit):
//   - two legs   : everything below the hem, split along the gap (or the dark line) between the legs
//   - two arms   : the skin blob hanging at each side + its outline (a whole bare arm, or just the hand under a sleeve)
//   - torso      : the rest (a flared skirt also gets a separate hem band)
//   - head layer : skull (rigid) + the hair hanging below the chin, cut into 1-3 horizontal bands
// and posed with one table: contact, down, passing, up, then the same with the sides swapped.
//   legs  : one foot is always on the standing ground line.  The other one is lifted and, while it is the far one,
//           leans in from the hip until it sits half behind the standing leg (one shared outline, never two side by
//           side) and is a row or two shorter.  Just before it lands it is drawn in front, beside the standing leg.
//   body  : contact 0, down +1, passing 0, up -1 px (the standing leg gives / stretches by one row), hips 1 px over
//           the standing foot on down + passing
//   arms  : opposite to the legs - back-swing = longer and away from the body, fore-swing = shorter
//   hair  : follows the head softly (it settles a frame late and never hops up); long hair also swings sideways
//           after the hips, tips last and widest
//   skirt : the hem follows the body the same soft way
// Only whole pixels are moved / repeated / dropped.  Where a part moves away, what it uncovers is erased only if it
// is open to the outside (otherwise the old pixel stays), an outline shared with the body stays on the body, and a
// light pixel that ends up facing the background gets the outline colour of its part (hard-outlined art only).
// The second half of the loop mirrors the MOTION (never the pixels), so the face and the hair parting never flip.
// Anything that cannot be found simply stays still; a sprite that cannot be read at all gets a plain 1 px bob.
function buildWalk(input) {
  var W = input.W | 0, H = input.H | 0, N = W * H * 4;
  var TH = 40;                       // alpha above this = "solid" pixel
  var bodyS = input.bodyS, head = input.head;

  function blank() { return new Uint8ClampedArray(N); }
  function al(buf, x, y) { return (x < 0 || y < 0 || x >= W || y >= H) ? 0 : buf[(y * W + x) * 4 + 3]; }
  function lum(buf, x, y) { var i = (y * W + x) * 4; return 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2]; }

  // true alpha "over" (used for head-on-body, exactly like the game does)
  function over(dst, src, dx, dy) {
    for (var y = 0; y < H; y++) {
      var sy = y - dy; if (sy < 0 || sy >= H) continue;
      for (var x = 0; x < W; x++) {
        var sx = x - dx; if (sx < 0 || sx >= W) continue;
        var s = (sy * W + sx) * 4, a = src[s + 3]; if (!a) continue;
        var d = (y * W + x) * 4;
        if (a === 255 || dst[d + 3] === 0) { dst[d] = src[s]; dst[d + 1] = src[s + 1]; dst[d + 2] = src[s + 2]; dst[d + 3] = a === 255 ? 255 : a; }
        else {
          var da = dst[d + 3], ia = 255 - a, oa = a + da * ia / 255;
          dst[d] = (src[s] * a + dst[d] * da * ia / 255) / oa;
          dst[d + 1] = (src[s + 1] * a + dst[d + 1] * da * ia / 255) / oa;
          dst[d + 2] = (src[s + 2] * a + dst[d + 2] * da * ia / 255) / oa;
          dst[d + 3] = oa;
        }
      }
    }
  }
  // body-part paint: a nearly opaque pixel REPLACES what is below (no colour bleeding from a hidden part),
  // soft edge pixels blend.
  function put(dst, src, dx, dy) {
    for (var y = 0; y < H; y++) {
      var sy = y - dy; if (sy < 0 || sy >= H) continue;
      for (var x = 0; x < W; x++) {
        var sx = x - dx; if (sx < 0 || sx >= W) continue;
        var s = (sy * W + sx) * 4, a = src[s + 3]; if (!a) continue;
        var d = (y * W + x) * 4, da = dst[d + 3];
        if (a >= 200 || da === 0) { dst[d] = src[s]; dst[d + 1] = src[s + 1]; dst[d + 2] = src[s + 2]; dst[d + 3] = a; }
        else {
          var ia = 255 - a, oa = a + da * ia / 255;
          dst[d] = (src[s] * a + dst[d] * da * ia / 255) / oa;
          dst[d + 1] = (src[s + 1] * a + dst[d + 1] * da * ia / 255) / oa;
          dst[d + 2] = (src[s + 2] * a + dst[d + 2] * da * ia / 255) / oa;
          dst[d + 3] = oa;
        }
      }
    }
  }

  // like put(), but only source rows ya..yb; with `skip`, pixels identical to the same pixel of `skip` are left out
  function putRows(dst, src, dx, dy, ya, yb, skip) {
    for (var sy = ya; sy <= yb; sy++) {
      var y = sy + dy; if (y < 0 || y >= H) continue;
      for (var sx = 0; sx < W; sx++) {
        var s = (sy * W + sx) * 4, a = src[s + 3]; if (!a) continue;
        if (skip && skip[s + 3] === a && skip[s] === src[s] && skip[s + 1] === src[s + 1] && skip[s + 2] === src[s + 2]) continue;
        var x = sx + dx; if (x < 0 || x >= W) continue;
        var d = (y * W + x) * 4, da = dst[d + 3];
        if (a >= 200 || da === 0) { dst[d] = src[s]; dst[d + 1] = src[s + 1]; dst[d + 2] = src[s + 2]; dst[d + 3] = a; }
        else {
          var ia = 255 - a, oa = a + da * ia / 255;
          dst[d] = (src[s] * a + dst[d] * da * ia / 255) / oa;
          dst[d + 1] = (src[s + 1] * a + dst[d + 1] * da * ia / 255) / oa;
          dst[d + 2] = (src[s + 2] * a + dst[d + 2] * da * ia / 255) / oa;
          dst[d + 3] = oa;
        }
      }
    }
  }

  // ---------- safe fallback (never garbage): plain bob ----------
  function fallback() {
    var out = [], B = [0, 1, 0, 0, 0, 1, 0, 0];
    for (var i = 0; i < 8; i++) { var o = blank(); over(o, bodyS, 0, B[i]); over(o, head, 0, B[i]); out.push(o); }
    return out;
  }

  function build() {
    var x, y, i, c;
    // ---------- body bbox ----------
    var top = H, bottom = -1;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (al(bodyS, x, y) > TH) { if (y < top) top = y; if (y > bottom) bottom = y; }
    if (bottom < 0 || bottom - top < 20) return fallback();
    var cx = input.mirrorX | 0; if (!(cx > 8 && cx < W - 8)) cx = W >> 1;

    // ---------- legs: split column + top row ----------
    function solidNear(xx, yy, dir) { for (var k = 1; k <= 10; k++) if (al(bodyS, xx + dir * k, yy) > TH) return true; return false; }
    function isGap(xx, yy) { return al(bodyS, xx, yy) <= TH && solidNear(xx, yy, -1) && solidNear(xx, yy, 1); }
    function isSep(xx, yy) {
      if (al(bodyS, xx, yy) <= TH) return false;
      for (var k = 2; k <= 3; k++) if (al(bodyS, xx - k, yy) <= TH || al(bodyS, xx + k, yy) <= TH) return false;
      var l = (lum(bodyS, xx - 2, yy) + lum(bodyS, xx - 3, yy)) / 2, r = (lum(bodyS, xx + 2, yy) + lum(bodyS, xx + 3, yy)) / 2;
      return lum(bodyS, xx, yy) + 22 < Math.min(l, r);
    }
    var y0 = Math.max(top + 10, bottom - 28), sxc = cx, legTop = -1, bestG = 0, g;
    for (c = cx - 3; c <= cx + 3; c++) {
      g = 0; for (y = y0; y < bottom; y++) if (isGap(c, y)) g++;
      g -= Math.abs(c - cx) * 0.01;
      if (g > bestG) { bestG = g; sxc = c; }
    }
    function rowExt(yy) { var a = -1, b = -1; for (var xx = 0; xx < W; xx++) if (al(bodyS, xx, yy) > TH) { if (a < 0) a = xx; b = xx; } return [a, b]; }
    if (bestG >= 1.9) {
      for (y = y0; y < bottom - 6; y++) if (isGap(sxc, y) && (isGap(sxc, y + 1) || isGap(sxc, y + 2))) { legTop = y; break; }
      if (legTop > 0) {          // rows just above the gap where the two thighs touch (dark line between them) are still legs
        var e0 = rowExt(legTop), e1 = rowExt(legTop + 1), exA = Math.min(e0[0], e1[0]), exB = Math.max(e0[1], e1[1]);
        for (y = legTop - 1; y > y0; y--) {
          var ee = rowExt(y);
          if (ee[0] < exA || ee[1] > exB) break;
          if (!(isGap(sxc, y) || isSep(sxc, y) || isSep(sxc - 1, y) || isSep(sxc + 1, y))) break;
          legTop = y;
        }
      }
    }
    if (legTop < 0) {            // legs touch all the way (trousers / fused socks): follow the dark line between them
      var bestRun = 0;
      for (c = cx - 3; c <= cx + 3; c++) {
        var runTop = -1, run = 0, hole = 0;
        for (y = y0; y <= bottom; y++) {
          if (isSep(c, y) || isGap(c, y)) { if (run === 0) runTop = y; run += 1 + hole; hole = 0; }
          else if (run > 0 && hole < 1) hole++;
          else { if (run > bestRun + (c === cx ? 0 : 0.5)) { bestRun = run; sxc = c; legTop = runTop; } run = 0; hole = 0; }
        }
        if (run > bestRun + (c === cx ? 0 : 0.5)) { bestRun = run; sxc = c; legTop = runTop; }
      }
      if (bestRun < 5) { legTop = -1; sxc = cx; }
    }
    if (legTop < 0 || legTop > bottom - 9) legTop = bottom - 14;
    if (legTop < bottom - 26) legTop = bottom - 26;
    // a dark line right across the first row is the garment's hem, not leg: it stays with the body
    for (i = 0; i < 2 && legTop < bottom - 10; i++) {
      var nHem = 0, nAll = 0;
      for (x = 0; x < W; x++) if (al(bodyS, x, legTop) >= 200 && al(bodyS, x, legTop + 1) >= 200) { nAll++; if (lum(bodyS, x, legTop) < 125 && lum(bodyS, x, legTop) + 45 < lum(bodyS, x, legTop + 1)) nHem++; }
      if (nAll >= 6 && nHem >= 0.6 * nAll) legTop++; else break;
    }

    var lx0 = W, rx1 = -1;
    for (y = Math.max(legTop, bottom - 9); y <= bottom; y++) for (x = 0; x < W; x++) if (al(bodyS, x, y) > TH) { if (x < sxc && x < lx0) lx0 = x; if (x > sxc && x > rx1) rx1 = x; }
    if (lx0 >= sxc || rx1 <= sxc) return fallback();

    // ---------- cut: torso / left leg / right leg ----------
    var T = blank(), LL = blank(), LR = blank();
    function cp(dst, xx, yy) { var p = (yy * W + xx) * 4; dst[p] = bodyS[p]; dst[p + 1] = bodyS[p + 1]; dst[p + 2] = bodyS[p + 2]; dst[p + 3] = bodyS[p + 3]; }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      if (!al(bodyS, x, y)) continue;
      if (y < legTop || x < lx0 - 2 || x > rx1 + 2) { cp(T, x, y); continue; }
      if (x < sxc) cp(LL, x, y);
      else if (x > sxc) cp(LR, x, y);
      else {                       // the column between the legs: shared outline unless one side is open
        var gl = al(bodyS, x - 1, y) <= TH, gr = al(bodyS, x + 1, y) <= TH;
        if (gl && !gr) cp(LR, x, y); else if (gr && !gl) cp(LL, x, y); else { cp(LL, x, y); cp(LR, x, y); }
      }
    }

    // ---------- tiny specks floating beside the body (leftovers in some body drawings) would read as stray pixels
    // once things move: drop detached bits of 4 px or less (and their faint halo) from the torso layer ----------
    (function () {
      var seen = new Uint8Array(W * H), st, comp, q0, q1, xx, yy, ox, oy, k2, p2;
      for (yy = 0; yy < H; yy++) for (xx = 0; xx < W; xx++) {
        if (seen[yy * W + xx] || al(bodyS, xx, yy) <= TH) continue;
        st = [yy * W + xx]; comp = []; seen[yy * W + xx] = 1;
        while (st.length) {
          q0 = st.pop(); comp.push(q0); q1 = q0 % W; q0 = (q0 / W) | 0;
          for (oy = -1; oy <= 1; oy++) for (ox = -1; ox <= 1; ox++) {
            if (q0 + oy < 0 || q0 + oy >= H || q1 + ox < 0 || q1 + ox >= W) continue;
            p2 = (q0 + oy) * W + q1 + ox;
            if (!seen[p2] && bodyS[p2 * 4 + 3] > TH) { seen[p2] = 1; st.push(p2); }
          }
        }
        if (comp.length <= 4) for (k2 = 0; k2 < comp.length; k2++) {
          q1 = comp[k2] % W; q0 = (comp[k2] / W) | 0;
          for (oy = -1; oy <= 1; oy++) for (ox = -1; ox <= 1; ox++) {
            if (q0 + oy < 0 || q0 + oy >= H || q1 + ox < 0 || q1 + ox >= W) continue;
            p2 = ((q0 + oy) * W + q1 + ox) * 4;
            if ((!ox && !oy) || bodyS[p2 + 3] <= TH) T[p2 + 3] = 0;
          }
        }
      }
    })();

    // ---------- legs: geometry for posing ----------
    // Where the two feet were drawn touching, the cut edge has no outline of its own: give each leg one there
    // (the leg's own outer outline colour), so a foot that is seen alone or in front of the other is closed.
    // LL0 / LR0 keep the drawn pixels for the places where the leg still leans against the other one.
    var LL0 = new Uint8ClampedArray(LL), LR0 = new Uint8ClampedArray(LR);
    function lumP(buf, q) { return 0.299 * buf[q] + 0.587 * buf[q + 1] + 0.114 * buf[q + 2]; }
    (function () {
      var rows = [], yy, xx, k, p2, q2, leg, dir;
      for (yy = legTop; yy <= bottom; yy++) { p2 = (yy * W + sxc) * 4; if (LL[p2 + 3] >= 200 && LR[p2 + 3] >= 200) rows.push(yy); }
      for (k = 0; k < rows.length; k++) for (dir = -1; dir <= 1; dir += 2) {
        leg = dir < 0 ? LL : LR; yy = rows[k]; p2 = (yy * W + sxc) * 4; q2 = -1;
        for (xx = dir < 0 ? 0 : W - 1; xx !== sxc; xx -= dir) if (leg[(yy * W + xx) * 4 + 3] >= 200) { q2 = (yy * W + xx) * 4; break; }
        if (q2 < 0 || Math.abs(q2 - p2) < 12 || lumP(leg, q2) >= 110) continue;
        if (lumP(leg, p2) > lumP(leg, q2) + 8) { leg[p2] = leg[q2]; leg[p2 + 1] = leg[q2 + 1]; leg[p2 + 2] = leg[q2 + 2]; }
      }
    })();
    // How far the lifted leg has to lean in so that its inner outline disappears behind the standing leg
    // (two outlines side by side would read as a thick dark bar): the widest gap between the shins + 1.
    var LEN = bottom - legTop + 1, nFoot = Math.max(4, Math.min(8, Math.round(LEN * 0.42)));
    var TUCK = 0, inL, inR;
    for (y = legTop; y <= bottom - nFoot; y++) {
      inL = -1; inR = -1;
      for (x = sxc; x >= 0; x--) if (al(LL, x, y) > TH) { inL = x; break; }
      for (x = sxc; x < W; x++) if (al(LR, x, y) > TH) { inR = x; break; }
      if (inL >= 0 && inR >= 0 && inR - inL > TUCK) TUCK = inR - inL;
    }
    if (TUCK > 3) TUCK = TUCK === 4 ? 2 : 3;        // legs far apart: stay clear of each other instead (never just touching)
    if (TUCK < 1) TUCK = 1;
    // The most redundant rows of each leg (a row with the same shape as both its neighbours and nearly the same
    // shading as one of them).  Dropping them makes the far leg a little shorter; doubling one stretches the standing leg.
    function rowDiff(leg, r1, r2) {                   // same shape required; then how much the shading differs
      var d = 0, xx, a, b, t1, t2;
      for (xx = 0; xx < W; xx++) {
        a = (r1 * W + xx) * 4; b = (r2 * W + xx) * 4; t1 = leg[a + 3] > TH; t2 = leg[b + 3] > TH;
        if (t1 !== t2) return 1e6;
        if (t1) d += Math.abs(leg[a] - leg[b]) + Math.abs(leg[a + 1] - leg[b + 1]) + Math.abs(leg[a + 2] - leg[b + 2]);
      }
      return d;
    }
    function bestRow(leg, ya, yb, lim, not) {
      var best = -1, bc = lim, r, c1, c2;
      for (r = yb; r >= ya; r--) {
        if (not >= 0 && Math.abs(r - not) < 2) continue;
        c1 = rowDiff(leg, r, r - 1); c2 = rowDiff(leg, r, r + 1);
        if (c1 < 1e6 && c2 < 1e6 && Math.min(c1, c2) < bc) { bc = Math.min(c1, c2); best = r; }
      }
      return best;
    }
    function legInfo(leg, leg0, right) {
      var G = { px: leg, px0: leg0, right: right, edge: [], d1: -1, d2: -1 }, r, xx, q;
      G.d1 = bestRow(leg, legTop + 2, bottom - nFoot - 1, 400, -1);              // shin
      G.d2 = bestRow(leg, bottom - nFoot + 2, bottom - 2, 520, -1);              // foot
      if (G.d1 < 0) { G.d1 = G.d2; G.d2 = -1; }
      else if (G.d2 < 0) G.d2 = bestRow(leg, legTop + 2, bottom - nFoot - 1, 400, G.d1);
      for (r = 0; r < H; r++) {                         // the outline colour of each row (its outermost opaque pixel, if that is dark)
        G.edge[r] = -1;
        for (xx = right ? W - 1 : 0; xx !== sxc; xx += right ? -1 : 1) { q = (r * W + xx) * 4; if (leg[q + 3] >= 200) { if (lumP(leg, q) < 110) G.edge[r] = q; break; } }
      }
      return G;
    }
    var GL = legInfo(LL, LL0, 0), GR = legInfo(LR, LR0, 1);
    var maxDrop = Math.min((GL.d1 >= 0) + (GL.d2 >= 0), (GR.d1 >= 0) + (GR.d2 >= 0));     // both legs shorten by the same amount
    var own = new Int32Array(W * H);                    // per frame: which leg pixel a frame pixel came from
    // Draw one leg.  lift: how high the foot is; nDrop: 0-2 rows left out (far leg); dup: one row is doubled
    // (the leg is one row longer at the top); the rows from frame row yHem down lean from dxTop to dxFoot, 1 px per row.
    function drawLeg(dst, G, lift, nDrop, dup, dxTop, dxFoot, yHem) {
      var off = -lift, r, sg = dxFoot > dxTop ? 1 : -1, span = Math.abs(dxFoot - dxTop), src = G.px, inn = G.right ? -1 : 1;
      function row(r2, y2) {
        if (y2 < 0 || y2 >= H) return;
        var dx2 = y2 <= yHem ? dxTop : dxTop + sg * Math.min(span, y2 - yHem), sx, x2, sq, d, a, da, ia, oa, c;
        for (sx = 0; sx < W; sx++) {
          sq = (r2 * W + sx) * 4; a = src[sq + 3]; if (!a) continue;
          x2 = sx + dx2; if (x2 < 1 || x2 >= W - 1) continue;
          d = (y2 * W + x2) * 4; da = dst[d + 3]; c = src;
          // the closed cut edge is opened again where it would sit right next to the other leg's outline
          if (sx === sxc && src[sq] !== G.px0[sq] && dst[d + inn * 4 + 3] >= 200 && lumP(dst, d + inn * 4) < 110) c = G.px0;
          if (a >= 200 || da === 0) { dst[d] = c[sq]; dst[d + 1] = c[sq + 1]; dst[d + 2] = c[sq + 2]; dst[d + 3] = a; own[y2 * W + x2] = c === src ? (r2 * W + sx) * 2 + G.right : -1; }
          else {
            ia = 255 - a; oa = a + da * ia / 255;
            dst[d] = (c[sq] * a + dst[d] * da * ia / 255) / oa; dst[d + 1] = (c[sq + 1] * a + dst[d + 1] * da * ia / 255) / oa; dst[d + 2] = (c[sq + 2] * a + dst[d + 2] * da * ia / 255) / oa; dst[d + 3] = oa;
          }
        }
      }
      if (nDrop > maxDrop) nDrop = maxDrop;
      for (r = H - 1; r >= legTop; r--) {
        if (nDrop > 0 && (r === G.d1 || (nDrop > 1 && r === G.d2))) { off++; continue; }
        row(r, r + off);
        if (dup && r === (G.d1 >= 0 && G.d1 < bottom - nFoot ? G.d1 : legTop)) { off--; row(r, r + off); }
      }
    }
    // Light pixels of a leg that now face the background where they used to face another pixel (the other leg, a row
    // that leaned away) get the leg's outline colour; the same for the hem's last row where a leg no longer closes it.
    function sealLegs(o, hdx, yHem) {
      var todo = [], xx, yy, q, v, G, sq, p2, e, dd, k, DX = [1, -1, 0, 0], DY = [0, 0, 1, -1], n;
      for (yy = Math.max(1, legTop - 8); yy < H - 1; yy++) for (xx = 1; xx < W - 1; xx++) {
        q = yy * W + xx; v = own[q]; if (v < 0) continue;
        G = v & 1 ? GR : GL; sq = (v >> 1) * 4; p2 = q * 4; e = G.edge[((v >> 1) / W) | 0];
        if (e < 0 || o[p2 + 3] < 200 || o[p2] !== G.px[sq] || o[p2 + 1] !== G.px[sq + 1] || o[p2 + 2] !== G.px[sq + 2]) continue;   // covered, or soft-edged art
        if (lumP(o, p2) <= lumP(G.px, e) + 40) continue;
        for (dd = 0; dd < 4; dd++) {
          if (o[(q + DY[dd] * W + DX[dd]) * 4 + 3] > TH) continue;
          n = (v >> 1) + DY[dd] * W + DX[dd];
          if (bodyS[n * 4 + 3] > TH) { todo.push(p2, G.px[e], G.px[e + 1], G.px[e + 2]); break; }
        }
      }
      yy = yHem - 1;
      if (yy > 0 && yy < H - 1) for (xx = 1; xx < W - 1; xx++) {
        p2 = (yy * W + xx) * 4;
        if (o[p2 + 3] < 200 || o[p2 + W * 4 + 3] > TH || xx - hdx < 0 || xx - hdx >= W || bodyS[(legTop * W + xx - hdx) * 4 + 3] <= TH) continue;
        e = -1;
        for (k = xx < cx ? 0 : W - 1; k !== cx; k += xx < cx ? 1 : -1) if (T[((legTop - 1) * W + k) * 4 + 3] >= 200) { e = ((legTop - 1) * W + k) * 4; break; }
        if (e >= 0 && lumP(T, e) < 100 && lumP(o, p2) > lumP(T, e) + 40) todo.push(p2, T[e], T[e + 1], T[e + 2]);
      }
      for (k = 0; k < todo.length; k += 4) { o[todo[k]] = todo[k + 1]; o[todo[k] + 1] = todo[k + 2]; o[todo[k] + 2] = todo[k + 3]; }
    }

    // ---------- hands / bare arms (the skin blob that hangs at each side) ----------
    function detectArm(dir, handOnly) {
      var yLo = top + 6, yHi = legTop - 1, ext = dir < 0 ? W : -1, rows = [], xx, yy, k;
      var xoRow = {};
      for (yy = yLo; yy <= yHi; yy++) {
        var xo = -1;
        if (dir < 0) { for (xx = 0; xx < cx; xx++) if (al(T, xx, yy) > TH) { xo = xx; break; } }
        else { for (xx = W - 1; xx > cx; xx--) if (al(T, xx, yy) > TH) { xo = xx; break; } }
        if (xo < 0) continue;
        xoRow[yy] = xo;
        if (dir < 0 ? xo < ext : xo > ext) { ext = xo; rows = [yy]; } else if (xo === ext) rows.push(yy);
      }
      if (!rows.length) return null;
      var ys = rows[rows.length >> 1], seed = null, cand = [[2, 0], [3, 0], [2, -1], [2, 1], [1, 0]];
      // a skin tone: light skin first; if there is none, any warm tone down to dark brown (everything below scales with it)
      function skinTone(p, strict) {
        var l = 0.299 * T[p] + 0.587 * T[p + 1] + 0.114 * T[p + 2];
        return T[p + 3] > TH && T[p] > T[p + 1] && T[p + 1] > T[p + 2] && T[p] - T[p + 2] >= (strict ? 40 : 0.2 * l) && l >= (strict ? 150 : 60);
      }
      for (i = 1; i >= 0 && !seed; i--) for (k = 0; k < cand.length && !seed; k++) { xx = ext - dir * cand[k][0]; yy = ys + cand[k][1]; if (xx >= 0 && xx < W && skinTone((yy * W + xx) * 4, i)) seed = [xx, yy]; }
      if (!seed) return null;
      var sp = (seed[1] * W + seed[0]) * 4, Ls = lum(T, seed[0], seed[1]), rg = T[sp] - T[sp + 1], gb = T[sp + 1] - T[sp + 2];
      var ks = Math.min(1, Ls / 180), DK = Ls - 90 * ks;                       // tolerances shrink with a darker skin; DK = "dark outline" level
      function isSkin(x2, y2) {
        if (al(T, x2, y2) <= TH) return false;
        var p = (y2 * W + x2) * 4, l = 0.299 * T[p] + 0.587 * T[p + 1] + 0.114 * T[p + 2];
        return l >= Ls - 95 * ks && l <= Ls + 45 * ks && Math.abs(T[p] - T[p + 1] - rg) <= 30 * ks && Math.abs(T[p + 1] - T[p + 2] - gb) <= 18 * ks;
      }
      var xa = dir < 0 ? ext - 1 : ext - 10, xb = dir < 0 ? ext + 10 : ext + 1, ya = Math.max(top + 4, ys - 9), yb = ys + 6;
      var mark = {}, stack = [seed], B = [], q;
      mark[seed[1] * W + seed[0]] = 1;
      while (stack.length) {
        q = stack.pop(); B.push(q);
        var nb = [[q[0] + 1, q[1]], [q[0] - 1, q[1]], [q[0], q[1] + 1], [q[0], q[1] - 1]];
        for (k = 0; k < 4; k++) { xx = nb[k][0]; yy = nb[k][1]; if (xx < xa || xx > xb || yy < ya || yy > yb || mark[yy * W + xx]) continue; if (isSkin(xx, yy)) { mark[yy * W + xx] = 1; stack.push([xx, yy]); } }
      }
      if (B.length < 6 || B.length > 260) return null;
      var M = B.slice(), n0 = B.length;
      // the hand's own dark edge is a darker skin tone or a neutral outline - a cool (teal, navy, green) pixel next to it is cloth
      function warm(x2, y2) { var p = (y2 * W + x2) * 4; return T[p] + 12 >= T[p + 1] && T[p] + 12 >= T[p + 2]; }
      for (i = 0; i < n0; i++) for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {   // dark outline ring
        xx = B[i][0] + ox; yy = B[i][1] + oy; if (mark[yy * W + xx] || al(T, xx, yy) <= TH) continue;
        if (lum(T, xx, yy) <= DK && warm(xx, yy)) { mark[yy * W + xx] = 2; M.push([xx, yy]); }
      }
      var nr = M.length, d4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], dd, d2, r1Bot = -1;
      for (i = 0; i < nr; i++) if (M[i][1] > r1Bot) r1Bot = M[i][1];
      for (i = n0; i < nr; i++) for (dd = 0; dd < 4; dd++) {                                          // 2nd outline layer on the silhouette
        xx = M[i][0] + d4[dd][0]; yy = M[i][1] + d4[dd][1]; if (yy > r1Bot || mark[yy * W + xx] || al(T, xx, yy) <= TH || lum(T, xx, yy) > DK || !warm(xx, yy)) continue;
        var edge = false; for (d2 = 0; d2 < 4; d2++) if (al(T, xx + d4[d2][0], yy + d4[d2][1]) <= TH) edge = true;
        if (edge) { mark[yy * W + xx] = 2; M.push([xx, yy]); }
      }
      var n1 = M.length;
      for (i = 0; i < n1; i++) for (oy = -1; oy <= 1; oy++) for (ox = -1; ox <= 1; ox++) {           // faint halo
        xx = M[i][0] + ox; yy = M[i][1] + oy; if (xx < 0 || yy < 0 || xx >= W || yy >= H || mark[yy * W + xx]) continue;
        var a2 = al(T, xx, yy); if (a2 > 0 && a2 <= TH) { mark[yy * W + xx] = 3; M.push([xx, yy]); }
      }
      var yBot = -1; for (i = 0; i < n1; i++) if (M[i][1] > yBot) yBot = M[i][1];
      // where the hand starts: the row under the cuff (the outline steps in by 2+ px there); a bare arm has no such step
      var ysplit = ys - 4, sleeve = false, stepRow = -1, mov = [];
      var e3 = [xoRow[ys - 1], ext, xoRow[ys + 1]], extH = ext;                 // typical edge of the hand (ignore a 1-row thumb)
      if (e3[0] !== undefined && e3[2] !== undefined && e3[0] === e3[2]) extH = e3[0];
      for (yy = ys - 1; yy >= ys - 4; yy--) if (xoRow[yy] === undefined || (xoRow[yy] - extH) * -dir >= 2) { ysplit = yy + 1; sleeve = true; stepRow = yy; break; }
      if (ysplit > yBot - 2) ysplit = yBot - 2;
      var cntB = {}; for (i = 0; i < n0; i++) cntB[B[i][1]] = (cntB[B[i][1]] || 0) + 1;
      // a bare arm: skin all the way up (and, if the outline steps in, it keeps stepping = a slanted arm, not a cuff)
      var bare = true, pivot, cntS = {}, pp, ll;
      for (i = 0; i < n0; i++) {                                               // clearly-skin pixels per row (a cream sleeve only has a few)
        pp = (B[i][1] * W + B[i][0]) * 4; ll = 0.299 * T[pp] + 0.587 * T[pp + 1] + 0.114 * T[pp + 2];
        if (ll >= Ls - 45 * ks && Math.abs(T[pp] - T[pp + 1] - rg) <= 14 * ks && Math.abs(T[pp + 1] - T[pp + 2] - gb) <= 9 * ks) cntS[B[i][1]] = (cntS[B[i][1]] || 0) + 1;
      }
      for (yy = ys - 2; yy >= ys - 5; yy--) if ((cntS[yy] || 0) < 3) bare = false;
      if (handOnly) bare = false;
      if (bare && sleeve && !(xoRow[stepRow - 3] !== undefined && (xoRow[stepRow - 3] - xoRow[stepRow]) * -dir >= 2)) bare = false;
      if (bare) {
        pivot = ys - 5; while (pivot > ya + 1 && (cntB[pivot - 1] || 0) >= 3) pivot--;
        pivot++;                                                                // the row under the shoulder / cuff stays put
        ysplit = ys - 3;
      } else {
        var need = Math.max(3, 0.6 * (cntS[ys] || 0));                        // the row that gets repeated must be clean skin, not the cuff edge
        while (ysplit < yBot - 2 && (cntS[ysplit] || 0) < need) ysplit++;
        for (yy = ysplit + 1; yy <= yBot - 2; yy++) if ((cntB[yy] || 0) >= (cntB[ysplit] || 0)) ysplit = yy;  // ...the widest palm row, away from the cuff and its shadow
        pivot = ysplit;
      }
      // no pixel inside the arm may be left behind: take every solid pixel between the arm's two edges on each row
      var rmin = {}, rmax = {};
      for (i = 0; i < n1; i++) { yy = M[i][1]; if (rmin[yy] === undefined || M[i][0] < rmin[yy]) rmin[yy] = M[i][0]; if (rmax[yy] === undefined || M[i][0] > rmax[yy]) rmax[yy] = M[i][0]; }
      for (yy = pivot; yy <= yBot; yy++) if (rmin[yy] !== undefined) for (xx = rmin[yy] + 1; xx < rmax[yy]; xx++) if (!mark[yy * W + xx] && al(T, xx, yy) > 0) { mark[yy * W + xx] = 1; M.push([xx, yy]); }
      for (i = 0; i < M.length; i++) if (M[i][1] >= pivot) mov.push(M[i]);
      if (mov.length < 4 || yBot - ysplit < 2) return null;
      var handPix = []; for (i = 0; i < n1; i++) if (M[i][1] >= ys - 1) handPix.push(M[i]);
      // a bare arm whose hand hangs free (a see-through gap between it and the body): it gets longer / shorter inside
      // that free part, so the rows that are joined to the body never slide along it
      var yf = yBot + 1, free = false, xo2, body = {}, g2;
      if (bare) {
        for (yy = yBot; yy >= pivot; yy--) {
          xo2 = -1;                                                           // outermost arm pixel of the row, then walk in
          for (i = 0; i < mov.length; i++) if (mov[i][1] === yy && mark[yy * W + mov[i][0]] !== 3 && (xo2 < 0 || (mov[i][0] - xo2) * dir > 0)) xo2 = mov[i][0];
          if (xo2 < 0) break;
          for (xx = xo2; mark[yy * W + xx] && al(T, xx, yy) > TH; xx -= dir) { }
          if (al(T, xx, yy) > TH) break;                                      // reached the body without a gap
          yf = yy;
          for (g2 = 0; g2 < 6 && al(T, xx, yy) <= TH; g2++) xx -= dir;        // what lies beyond the gap is body, not arm
          for (; mark[yy * W + xx]; xx -= dir) body[yy * W + xx] = 1;
        }
        if (yBot - yf >= 1 && yf > pivot + 1) {
          free = true;
          for (i = mov.length - 1; i >= 0; i--) if (body[mov[i][1] * W + mov[i][0]]) { mark[mov[i][1] * W + mov[i][0]] = 0; mov.splice(i, 1); }
        }
      }
      // the outline colour of this arm (most common opaque colour of its dark ring); none = soft-edged art
      var rl = [], ring = null;
      for (i = n0; i < nr; i++) { pp = (M[i][1] * W + M[i][0]) * 4; if (T[pp + 3] >= 200) rl.push([0.299 * T[pp] + 0.587 * T[pp + 1] + 0.114 * T[pp + 2], pp]); }
      if (rl.length >= 8 && rl.length >= 0.7 * (nr - n0)) { rl.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); pp = rl[rl.length >> 1][1]; ring = [T[pp], T[pp + 1], T[pp + 2]]; }
      var box = [W, H, -1, -1];
      for (i = 0; i < mov.length; i++) { if (mov[i][0] < box[0]) box[0] = mov[i][0]; if (mov[i][0] > box[2]) box[2] = mov[i][0]; if (mov[i][1] < box[1]) box[1] = mov[i][1]; if (mov[i][1] > box[3]) box[3] = mov[i][1]; }
      return { box: box, mov: mov, hand: handPix, ysplit: ysplit, pivot: pivot, yBot: yBot, dir: dir, bare: bare, mark: mark, dark: DK, free: free, yf: yf, maxUp: yBot - yf - 1, ring: ring };
    }
    // returns a copy of torso `src` with the arm posed: e px longer (e>0, hand lower) or shorter (e<0, hand higher),
    // and swung `out` px sideways at the hand (out>0 away from the body, out<0 over the body).  A bare arm swings from
    // the shoulder (each row a little further), a hand under a sleeve just slides.
    function armApply(src, arm, e, out) {
      if (arm && arm.free && out < 0) out = 0;             // a free hand never half-closes its gap to the body
      if (arm && arm.bare && !arm.free && e > 1) e = 1;    // an arm lying along a skirt: keep it off the hem
      if (arm) arm.map = null;                             // (which source pixel each posed arm pixel came from)
      if (!arm || (!e && !out)) return src;
      var fm = arm.free && e >= -arm.maxUp;                // long enough to stretch / shrink inside the free part
      var dst = new Uint8ClampedArray(src), mov = arm.mov, ys = fm ? arm.yf : arm.ysplit, pv = arm.pivot, k, p, xx, yy, old = {}, j, from = {};
      var span = fm ? Math.max(1, ys - pv) : (arm.bare ? Math.max(1, arm.yBot + e - 3 - pv) : 1), ao = Math.abs(out), so = (out < 0 ? -1 : 1) * arm.dir;   // the hand itself (last rows) stays in one piece
      function sh(d) { var t = arm.bare ? (d - pv) / span : 1; if (t < 0) t = 0; if (t > 1) t = 1; return so * Math.floor(ao * t + 0.5); }
      for (k = 0; k < mov.length; k++) { p = (mov[k][1] * W + mov[k][0]) * 4; old[mov[k][1] * W + mov[k][0]] = 1; dst[p + 3] = 0; }
      function draw(sx2, sy2, dy2) {
        var dx2 = sx2 + sh(dy2);
        if (dy2 < 0 || dy2 >= H || dx2 < 0 || dx2 >= W) return;
        var s = (sy2 * W + sx2) * 4, d = (dy2 * W + dx2) * 4, a = src[s + 3];
        if (a <= TH && dst[d + 3] > 0) return;
        dst[d] = src[s]; dst[d + 1] = src[s + 1]; dst[d + 2] = src[s + 2]; dst[d + 3] = a;
        if (old[dy2 * W + dx2]) old[dy2 * W + dx2] = 2;
        from[dy2 * W + dx2] = sy2 * W + sx2;
      }
      for (k = 0; k < mov.length; k++) {
        xx = mov[k][0]; yy = mov[k][1];
        if (yy < ys) draw(xx, yy, yy);
        else if (e >= 0) { if (yy === ys) for (j = 0; j < e; j++) draw(xx, yy, yy + j); draw(xx, yy, yy + e); }
        else if (yy + e >= ys) draw(xx, yy, yy + e);
      }
      // left-over pixels of the old arm: open to the outside -> erase, enclosed -> keep the old pixel
      var rem = [], open = {}, changed = true, key;
      for (key in old) if (old[key] === 1) rem.push(key | 0);
      function emptyAt(xx2, yy2) { return al(dst, xx2, yy2) <= TH && old[yy2 * W + xx2] !== 1; }
      for (k = 0; k < rem.length; k++) { xx = rem[k] % W; yy = (rem[k] / W) | 0; if (emptyAt(xx + 1, yy) || emptyAt(xx - 1, yy) || emptyAt(xx, yy + 1) || emptyAt(xx, yy - 1)) open[rem[k]] = 1; }
      while (changed) {
        changed = false;
        for (k = 0; k < rem.length; k++) { if (open[rem[k]]) continue; if (open[rem[k] + 1] || open[rem[k] - 1] || open[rem[k] + W] || open[rem[k] - W]) { open[rem[k]] = 1; changed = true; } }
      }
      // ...except an outline pixel that the arm shared with the body next to it: that one stays as the body's own outline
      function staticAt(xx2, yy2) {       // body fill (not itself a dark outline) that would be left without an edge
        var kk = yy2 * W + xx2; return xx2 >= 0 && xx2 < W && yy2 >= 0 && yy2 < H && src[kk * 4 + 3] > TH && !arm.mark[kk] && lum(src, xx2, yy2) > arm.dark;
      }
      var kept = [];
      for (k = 0; k < rem.length; k++) {
        xx = rem[k] % W; yy = (rem[k] / W) | 0;
        if (!open[rem[k]] || (arm.mark[rem[k]] === 2 && (staticAt(xx - arm.dir, yy) || (!arm.ring && staticAt(xx, yy + 1))))) {
          p = rem[k] * 4; if (src[p + 3] > TH) { dst[p] = src[p]; dst[p + 1] = src[p + 1]; dst[p + 2] = src[p + 2]; dst[p + 3] = src[p + 3]; if (arm.mark[rem[k]] === 2) kept.push(rem[k]); }
        }
      }
      // the area that was touched
      arm.map = from;
      var x0 = W, x1 = -1, y0b = H, y1b = -1, key2, seal = [], d4x = [1, -1, 0, 0], d4y = [0, 0, 1, -1], q0, sq, dd;
      for (key2 in old) { xx = (key2 | 0) % W; yy = ((key2 | 0) / W) | 0; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0b) y0b = yy; if (yy > y1b) y1b = yy; }
      for (key2 in from) { xx = (key2 | 0) % W; yy = ((key2 | 0) / W) | 0; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0b) y0b = yy; if (yy > y1b) y1b = yy; }
      x0 = Math.max(1, x0 - 1); x1 = Math.min(W - 2, x1 + 1); y0b = Math.max(1, y0b - 1); y1b = Math.min(H - 2, y1b + 1);
      // a single pixel left floating on its own (a bit of soft edge the hand moved away from) goes
      for (yy = y0b; yy <= y1b; yy++) for (xx = x0; xx <= x1; xx++) {
        q0 = yy * W + xx; if (dst[q0 * 4 + 3] <= TH) continue;
        for (dd = 0, k = 0; dd < 9 && !k; dd++) if (dd !== 4 && dst[(q0 + ((dd / 3) | 0) * W - W + dd % 3 - 1) * 4 + 3] > TH) k = 1;
        if (!k) dst[q0 * 4 + 3] = 0;
      }
      if (!arm.ring) return dst;
      // hard-outlined art only: tidy the outline around the posed arm
      function lumD(q) { return 0.299 * dst[q * 4] + 0.587 * dst[q * 4 + 1] + 0.114 * dst[q * 4 + 2]; }
      // 1) the body kept its outline and the moved arm brought its own copy to within 2 px of it: one line is enough,
      //    the copy becomes arm fill.  The same where the arm's outline came to lie right on an outline that did not move.
      var dk = 0.299 * arm.ring[0] + 0.587 * arm.ring[1] + 0.114 * arm.ring[2] + 30;      // "as dark as the outline"
      function movedAt(q) { return from[q] !== undefined && dst[q * 4 + 3] >= 200; }
      function inkAt(q) { return from[q] === undefined && dst[q * 4 + 3] >= 200 && lumD(q) <= dk; }   // an outline pixel that did not move
      function fillFrom(q, c) { dst[q * 4] = dst[c * 4]; dst[q * 4 + 1] = dst[c * 4 + 1]; dst[q * 4 + 2] = dst[c * 4 + 2]; }
      for (k = 0; k < kept.length; k++) {
        var run = [], c2;
        for (j = 1; j <= 4; j++) {
          c2 = kept[k] + j * arm.dir;
          if (dst[c2 * 4 + 3] < 200) break;
          if (from[c2] === undefined) { if (run.length || j > 2) break; continue; }      // an old pixel that stayed in between
          if (lumD(c2) <= dk) { if (run.length < 2) run.push(c2); else break; }
          else { for (dd = 0; dd < run.length; dd++) fillFrom(run[dd], c2); break; }
        }
      }
      for (yy = y0b; yy <= y1b; yy++) for (xx = x0; xx <= x1; xx++) {
        q0 = yy * W + xx; if (!movedAt(q0) || lumD(q0) > dk) continue;
        if (inkAt(q0 - arm.dir) && movedAt(q0 + arm.dir) && lumD(q0 + arm.dir) > dk) fillFrom(q0, q0 + arm.dir);
        // (below: only inside a horizontal run, never where it would let arm fill touch the body's fill)
        else if (inkAt(q0 + W) && movedAt(q0 - W) && lumD(q0 - W) > dk && movedAt(q0 + arm.dir) && (movedAt(q0 - arm.dir) || inkAt(q0 - arm.dir))) fillFrom(q0, q0 - W);
      }
      // 2) a light pixel that now faces the background where it used to face another pixel gets the outline colour
      for (yy = y0b; yy <= y1b; yy++) for (xx = x0; xx <= x1; xx++) {
        q0 = yy * W + xx; if (dst[q0 * 4 + 3] < 200 || lumD(q0) <= arm.dark) continue;
        sq = from[q0] !== undefined ? from[q0] : q0;
        for (dd = 0; dd < 4; dd++) {
          if (dst[(q0 + d4y[dd] * W + d4x[dd]) * 4 + 3] > TH) continue;
          var sn = sq + d4y[dd] * W + d4x[dd];
          if (src[sn * 4 + 3] > TH) { seal.push(q0); break; }
        }
      }
      for (k = 0; k < seal.length; k++) { p = seal[k] * 4; dst[p] = arm.ring[0]; dst[p + 1] = arm.ring[1]; dst[p + 2] = arm.ring[2]; }
      return dst;
    }
    var armL = detectArm(-1, false), armR = detectArm(1, false);
    if (armL && armR && armL.bare !== armR.bare) { armL = detectArm(-1, true); armR = detectArm(1, true); }   // both arms the same way
    // does hair hang over this hand in the standing sprite?
    function hairOver(arm) {
      if (!arm) return false;
      var n = 0, k2;
      for (k2 = 0; k2 < arm.hand.length; k2++) if (al(head, arm.hand[k2][0], arm.hand[k2][1]) > TH) n++;
      return n >= 3;
    }
    if (armL) armL.cov = hairOver(armL);
    if (armR) armR.cov = hairOver(armR);

    // ---------- a flared skirt: its hem (the rows below the hands) follows the body softly, a frame late sideways ----------
    var hemTop = Math.max(legTop - 6, Math.max(armL ? armL.yBot + 1 : 0, armR ? armR.yBot + 1 : 0)), flare = 0;
    if (legTop - hemTop >= 3) {
      var hx0 = W, hx1 = -1;
      for (y = hemTop; y < legTop; y++) for (x = 0; x < W; x++) if (al(T, x, y) > TH) { if (x < hx0) hx0 = x; if (x > hx1) hx1 = x; }
      flare = (hx1 - hx0) - (rx1 - lx0);
    }
    var skirt = flare >= 8;
    if (skirt) {       // the hem band starts on the plainest row (the one most like its two neighbours): that row is doubled when the hem hangs behind
      var hBest = 1e12, hRow = hemTop, hd2, hk2;
      for (y = Math.max(legTop - 8, Math.max(armL ? armL.yBot + 1 : 0, armR ? armR.yBot + 1 : 0)); y <= legTop - 3; y++) {
        hd2 = 0;
        for (hk2 = -1; hk2 <= 1; hk2 += 2) for (x = 0; x < W; x++) { i = (y * W + x) * 4; c = i + hk2 * W * 4; hd2 += (T[i + 3] > TH) !== (T[c + 3] > TH) ? 120 : Math.abs(T[i] - T[c]) + Math.abs(T[i + 1] - T[c + 1]) + Math.abs(T[i + 2] - T[c + 2]); }
        if (hd2 < hBest) { hBest = hd2; hRow = y; }
      }
      hemTop = hRow;
    }

    // ---------- head: skull (rigid) + free hair bands that follow softly ----------
    // Everything below the chin line in the head layer is hair that hangs free.  It is cut into horizontal bands;
    // each band has its own (smaller, later) bob and the lower ones swing sideways after the hips.  Where a band
    // hangs lower than the one above, its first row is repeated - a join never opens.
    var neckY = (input.neckS && input.neckS[1]) | 0, hb = -1;
    for (y = H - 1; y >= 0 && hb < 0; y--) for (x = 0; x < W; x++) if (al(head, x, y) > TH) { hb = y; break; }
    // bands: [firstRow, lastRow, bob table, sideways mode (0 none, 1 = hips one frame late, 2 = tips: wider and later,
    //         8 / 9 = pendulum middle / tips for the back view)]
    var HSET = [0, 1, 0, 0], HLATE = [0, 1, 1, 0];       // the head goes 0,+1,0,-1: hair near it does not hop up, lower hair also settles a frame late
    var yA = neckY - 1, free = hb - yA, bands = [];
    if (!(neckY > 10) || free < 4) { yA = hb; free = 0; }
    else if (free >= 15) {
      var t1 = yA + Math.round(free / 3), t2 = yA + Math.round(free * 2 / 3);
      // seen from behind, long hair is nearly the whole picture: let it swing like a pendulum (tips 2 px, middle 1 px)
      bands = (input.view | 0) === 2 ? [[yA + 1, t1, HSET, 0], [t1 + 1, t2, HLATE, 8], [t2 + 1, hb, HLATE, 9]] : [[yA + 1, t1, HSET, 0], [t1 + 1, t2, HLATE, 1], [t2 + 1, hb, HLATE, 2]];
    }
    else if (free >= 8) { var t3 = yA + (free >> 1); bands = [[yA + 1, t3, HSET, 0], [t3 + 1, hb, HLATE, 1]]; }
    else bands = [[yA + 1, hb, HLATE, 0]];
    var PEND = [-2, -1, 0, 1, 2, 1, 0, -1], PENH = [-1, -1, 0, 1, 1, 1, 0, -1];   // tips / middle; times the side of the first weight shift
    // A one-pixel hole in the hanging hair would show a different bit of body in every frame (a blinking dot):
    // the walk uses a copy of the head layer with those few holes closed (darkest hair colour next to them).
    var hair = head, hq, hn, hb2, hl, hk;
    for (y = Math.max(1, yA + 1); y < Math.min(H - 1, hb); y++) for (x = 1; x < W - 1; x++) {
      hq = (y * W + x) * 4; if (head[hq + 3] > TH) continue;
      hn = [hq - 4, hq + 4, hq - W * 4, hq + W * 4]; hb2 = -1; hl = 1e9;
      for (hk = 0; hk < 4; hk++) { if (head[hn[hk] + 3] < 200) { hb2 = -1; break; } c = 0.299 * head[hn[hk]] + 0.587 * head[hn[hk] + 1] + 0.114 * head[hn[hk] + 2]; if (c < hl) { hl = c; hb2 = hn[hk]; } }
      if (hb2 < 0) continue;
      if (hair === head) hair = new Uint8ClampedArray(head);
      hair[hq] = head[hb2]; hair[hq + 1] = head[hb2 + 1]; hair[hq + 2] = head[hb2 + 2]; hair[hq + 3] = head[hb2 + 3];
    }
    function headFrame(f, BOBT, SWT) {
      var o = blank();
      function rows(a, b, dx, dy, dupTop) {
        for (var yy = b; yy >= a - dupTop; yy--) {
          var sy = yy < a ? a : yy, ty = yy + dy; if (ty < 0 || ty >= H) continue;
          for (var xx = 0; xx < W; xx++) {
            var s = (sy * W + xx) * 4, a1 = hair[s + 3]; if (!a1) continue;
            var tx = xx + dx; if (tx < 0 || tx >= W) continue;
            var d = (ty * W + tx) * 4; if (a1 < o[d + 3]) continue;
            o[d] = hair[s]; o[d + 1] = hair[s + 1]; o[d + 2] = hair[s + 2]; o[d + 3] = a1;
          }
        }
      }
      var d0 = BOBT[f], s1 = SWT[(f + 7) & 7], s2 = SWT[(f + 6) & 7];
      for (var k = bands.length - 1; k >= 0; k--) {
        var bd = bands[k], dy = bd[2][f & 3], dyUp = k ? bands[k - 1][2][f & 3] : d0, m = bd[3];
        rows(bd[0], bd[1], m >= 8 ? (m === 9 ? PEND : PENH)[f] * SWT[1] : (m === 2 ? s1 + s2 : (m ? s1 : 0)), dy, Math.max(0, dy - dyUp));
      }
      rows(0, yA, 0, d0, 0);
      return o;
    }

    // ---------- 1-pixel see-through dots that the posing opened (between a hand and the body, two legs, hair and a
    // shoulder...) are closed with the darkest neighbour = they become outline.  Dots the standing sprite already has
    // are part of the drawing and stay.
    var stand = blank(), standHole = {};
    over(stand, bodyS, 0, 0); over(stand, head, 0, 0);
    function isHole(buf, xx, yy) { return buf[(yy * W + xx) * 4 + 3] <= TH && buf[(yy * W + xx - 1) * 4 + 3] > TH && buf[(yy * W + xx + 1) * 4 + 3] > TH && buf[((yy - 1) * W + xx) * 4 + 3] > TH && buf[((yy + 1) * W + xx) * 4 + 3] > TH; }
    for (y = 1; y < H - 1; y++) for (x = 1; x < W - 1; x++) if (isHole(stand, x, y)) standHole[y * W + x] = 1;
    function closePinholes(buf) {
      var todo = [], xx, yy, k, ox, oy, keep;
      for (yy = 1; yy < H - 1; yy++) for (xx = 1; xx < W - 1; xx++) {
        if (!isHole(buf, xx, yy)) continue;
        keep = false;
        for (oy = -2; oy <= 2 && !keep; oy++) for (ox = -2; ox <= 2; ox++) if (standHole[(yy + oy) * W + xx + ox]) { keep = true; break; }
        if (!keep) todo.push([xx, yy]);
      }
      for (k = 0; k < todo.length; k++) {
        xx = todo[k][0]; yy = todo[k][1];
        var nb = [yy * W + xx - 1, yy * W + xx + 1, (yy - 1) * W + xx, (yy + 1) * W + xx], best = -1, bl = 1e9, q, l2;
        for (q = 0; q < 4; q++) { l2 = 0.299 * buf[nb[q] * 4] + 0.587 * buf[nb[q] * 4 + 1] + 0.114 * buf[nb[q] * 4 + 2]; if (buf[nb[q] * 4 + 3] >= 200 && l2 < bl) { bl = l2; best = nb[q]; } }
        if (best < 0) continue;
        var d = (yy * W + xx) * 4; buf[d] = buf[best * 4]; buf[d + 1] = buf[best * 4 + 1]; buf[d + 2] = buf[best * 4 + 2]; buf[d + 3] = buf[best * 4 + 3];
      }
    }

    // ---------- hair over a hand: an outline with no hand next to it ----------
    // When the hair slides a pixel or two over a hand it can uncover just the hand's dark outline (a bar under the
    // hair tips).  Such outline pixels - no visible skin beside them, not leaning on anything else - are left out.
    function hideOrphans(o, tor, arm, hd, ox, oy) {
      var map = arm.map, vis = {}, list = [], xx, yy, t, c, k, j, ok, t2, bb = arm.box;
      function armAt(q) { return map ? map[q] !== undefined : arm.mark[q] > 0; }
      for (yy = Math.max(1, bb[1] - 4); yy <= Math.min(H - 2, bb[3] + 4); yy++) for (xx = Math.max(1, bb[0] - 4); xx <= Math.min(W - 2, bb[2] + 4); xx++) {
        t = yy * W + xx; if (tor[t * 4 + 3] <= TH || !armAt(t)) continue;
        if (xx + ox < 1 || xx + ox >= W - 1 || yy + oy < 1 || yy + oy >= H - 1) continue;
        c = (yy + oy) * W + xx + ox; if (hd[c * 4 + 3] > TH) continue;
        k = arm.mark[map ? map[t] : t];
        if (k === 1) vis[c] = 1; else if (k === 2) list.push(t);
      }
      for (k = 0; k < list.length; k++) {
        t = list[k]; c = t + oy * W + ox; ok = false;
        for (j = 0; j < 9 && !ok; j++) if (vis[c + ((j / 3) | 0) * W - W + j % 3 - 1]) ok = true;
        for (j = 0; j < 4 && !ok; j++) { t2 = t + (j === 0 ? 1 : j === 1 ? -1 : j === 2 ? W : -W); if (tor[t2 * 4 + 3] > TH && !armAt(t2)) ok = true; }
        if (!ok) o[c * 4 + 3] = 0;
      }
    }

    // ---------- the walk table ----------
    // frames: 0 contact, 1 down, 2 passing, 3 up, then the same with sides swapped.
    // Side A = right of the picture.  Arms are opposite to the legs: the arm on the side of the leading leg hangs long,
    // the other one is raised/short.  Seen from behind the feet swap one frame later (the far foot lands high on the
    // screen and only then takes the weight on the ground line), exactly like the hand-drawn reference.
    var back = (input.view | 0) === 2;
    var BOB = [0, 1, 0, -1, 0, 1, 0, -1];
    var ARMB = [2, 2, 1, 0, -1, -1, 0, 1], OUTB = [2, 2, 1, 0, -1, -1, 0, 1];    // bare arm: swings from the shoulder
    var ARMH = [2, 2, 1, 0, -1, -1, 0, 1], OUTH = [1, 1, 1, 0, -1, -1, 0, 0];    // little hand under a sleeve
    var TOPL = Math.max(5, Math.min(7, Math.floor(LEN * 0.38)));                 // highest lift, by leg length
    var LIFT = back ? [TOPL - 2, 2, TOPL - 1, TOPL] : [3, TOPL - 1, TOPL, TOPL - 3];   // height of the foot that is off the ground line
    var SFRONT = back ? [0, 1, 0, 0] : [0, 0, 0, 1];     // is it nearer to the camera than the standing leg?
    var DROP = back ? [2, 0, 1, 2] : [1, 2, 2, 0];       // rows the far leg is shorter by
    var HEMB = [0, 1, 1, 0];                             // a skirt hem follows the bob softly (like the hair)
    var SW = [], gs = [];                                // hips: 1 px towards the foot that carries the weight (down, passing)
    for (i = 0; i < 8; i++) { var hA = i < 4 ? 1 : -1, ph0 = i & 3; gs[i] = back ? (ph0 === 0 ? hA : -hA) : hA; SW[i] = (ph0 === 1 || ph0 === 2) ? gs[i] : 0; }
    // A hand that hair hangs over must not be posed so that only crumbs of it peek out: a pose is taken only if it
    // shows at least about as much of the hand as the standing sprite does, or hides it completely.  (At rest the
    // swaying hair uncovers and covers such a hand by itself.)
    var ps0;
    function visOf(arm, hd, dx, dy) { // [visible skin pixels, visible pixels of any kind] of the hand moved by dx,dy under head layer hd
      var n = 0, m = 0, k2, hx, hy, r0 = H, r1 = -1;
      for (k2 = 0; k2 < arm.hand.length; k2++) {
        hx = arm.hand[k2][0]; hy = arm.hand[k2][1];
        if (al(hd, hx + dx, hy + dy) <= TH && al(bodyS, hx, hy) > TH) { m++; if (arm.mark[hy * W + hx] === 1) { n++; if (hy < r0) r0 = hy; if (hy > r1) r1 = hy; } }
      }
      return [n, m, r1 - r0 + 1];       // ...and over how many rows the visible skin spreads (a 1-2 row sliver reads as a stray bar)
    }
    function okVis(arm, hd, dx, dy) { var v = visOf(arm, hd, dx, dy); return v[1] === 0 || (v[0] >= arm.vis0 && (v[2] >= 3 || v[2] >= arm.rows0)); }
    if (armL) { ps0 = visOf(armL, head, 0, 0); armL.vis0 = ps0[0]; armL.rows0 = ps0[2]; }
    if (armR) { ps0 = visOf(armR, head, 0, 0); armR.vis0 = ps0[0]; armR.rows0 = ps0[2]; }
    // Decide a whole swing (all frames of the back-swing, all of the fore-swing) at once, so a hand never pops out
    // from under the hair for a single frame.  off = 0 for the right arm, 4 for the left (it is half a cycle behind).
    var HD = [];
    for (i = 0; i < 8; i++) HD.push(headFrame(i, BOB, SW));
    function poseAt(arm, off, f, sgn) {       // the pose of frame f if it belongs to the back-swing (sgn 1) / fore-swing (sgn -1)
      var t = (f + off) & 7, e = (arm.bare ? ARMB : ARMH)[t], q = (arm.bare ? OUTB : OUTH)[t];
      if (!((sgn > 0 && (e > 0 || q > 0)) || (sgn < 0 && (e < 0 || q < 0)))) return null;
      if (arm.free && q < 0) q = 0;                        // (what armApply really draws)
      if (((arm.bare && !arm.free) || arm.cov) && e > 1) e = 1;   // (...and under hair a long hand would come out as a box)
      return [e, q];
    }
    function swingOk(arm, off) {              // [whole back-swing ok, sideways-only back-swing ok, the same for the fore-swing]
      var ok = [true, true, true, true], f, k2, p;
      if (arm && arm.cov) for (k2 = 0; k2 < 2; k2++) for (f = 0; f < 8; f++) {
        p = poseAt(arm, off, f, k2 ? -1 : 1); if (!p) continue;
        if (!okVis(arm, HD[f], arm.dir * p[1] + SW[f], p[0] + BOB[f])) ok[k2 * 2] = false;
        if (p[1] && !okVis(arm, HD[f], arm.dir * p[1] + SW[f], BOB[f])) ok[k2 * 2 + 1] = false;
      }
      return ok;
    }
    function armPoses(arm, off, ok) {
      var res = [], f, k2, p;
      for (f = 0; f < 8; f++) res.push([0, 0]);
      if (arm) for (k2 = 0; k2 < 2; k2++) for (f = 0; f < 8; f++) {
        p = poseAt(arm, off, f, k2 ? -1 : 1); if (!p) continue;
        res[f] = ok[k2 * 2] ? p : (ok[k2 * 2 + 1] ? [0, p[1]] : [0, 0]);
      }
      return res;
    }
    var okL = swingOk(armL, 4), okR = swingOk(armR, 0);
    // hair over both hands: the two arms do the same thing (never one hand peeking out and the other not)
    if (armL && armR && armL.cov && armR.cov) for (i = 0; i < 4; i++) okL[i] = okR[i] = okL[i] && okR[i];
    var PL = armPoses(armL, 4, okL), PR = armPoses(armR, 0, okR);
    var out = [];
    for (i = 0; i < 8; i++) {
      var ph = i & 3, g = gs[i];                           // g: side of the foot on the ground line (+1 = right)
      var legP = g > 0 ? GR : GL, legS = g > 0 ? GL : GR;
      var bob = BOB[i];
      var tor = T;
      var hd = HD[i];
      if (armL) tor = armApply(tor, armL, PL[i][0], PL[i][1]);
      var torL = tor;
      if (armR) tor = armApply(tor, armR, PR[i][0], PR[i][1]);
      var o = blank();
      for (x = 0; x < W * H; x++) own[x] = -1;
      var pi = (i + 7) & 7, hdy = skirt ? HEMB[ph] : bob, hdx = skirt ? SW[pi] : SW[i];   // what hangs right above the legs
      var yHem = legTop + hdy;
      if (!SFRONT[ph]) drawLeg(o, legS, LIFT[ph], DROP[ph], false, hdx, g * TUCK, yHem);
      drawLeg(o, legP, 0, 0, hdy < 0, hdx, 0, yHem);
      if (SFRONT[ph]) drawLeg(o, legS, LIFT[ph], 0, false, hdx, 0, yHem);   // coming down to land: beside the standing leg again, in front
      if (skirt) {
        putRows(o, T, hdx, hdy, hemTop, H - 1, null);                       // the hem, late
        if (hdy > bob) putRows(o, T, hdx, bob, hemTop, hemTop, null);       // stretched by a row when it hangs behind
        putRows(o, tor, SW[i], bob, 0, hemTop - 1, null);                   // body
        putRows(o, tor, SW[i], bob, hemTop, H - 1, T);                      // a long hand hanging in front of the hem
      } else put(o, tor, SW[i], bob);
      sealLegs(o, hdx, yHem);
      if (armL && armL.cov) hideOrphans(o, torL, armL, hd, SW[i], bob);
      if (armR && armR.cov) hideOrphans(o, tor, armR, hd, SW[i], bob);
      over(o, hd, 0, 0);
      closePinholes(o);
      out.push(o);
    }
    return out;
  }

  try { var r = build(); if (r && r.length === 8) return r; } catch (e) {}
  return fallback();
}
  /* walk-gen:end */
  const WALK_DY=[-1,0,-1,-1,-1,0,-1,-1];
  const WALK_SHEETS={0:{file:'minimi-walk-body.png',dy:{0:WALK_DY,2:WALK_DY}},8:{file:'wardrobe/winter-walk.png',dy:{0:[0,0,-1,-1,0,0,0,0],2:[-1,0,0,-1,0,0,-1,0]}}};
  async function walking(look) {
    if(isDefault(look)){const [im,maps]=await Promise.all([load('minimi-walk.png'),images()]),c=canvas(640,300),g=c.getContext('2d');g.drawImage(im,0,0);g.clearRect(0,100,640,100);await sideRow(g,look,maps);return c;} // 기본 옷은 지피티가 그린 8박자
    const maps=await images(), sheet=canvas(640,300), g=sheet.getContext('2d');
    const plain=(pose,view)=>paint(look,pose,view,maps);
    await sideRow(g,look,maps);
    /* 11/28 사용자 '다른 게임은 어떻게 하는지 배워와': 게임들은 서 있는 그림을 밀어서 걷기를 만들지 않고, 그린 팔다리 위에 머리만 붙여 옮겨요.
       기본 원피스를 입으면(머리·색·얼굴이 달라도) 좋아하신 지피티 걷기의 몸(머리 뺀 그림, art/minimi-walk-body.png)을 그대로 쓰고
       머리는 흔들지 않고 통째로 [위1, 제자리, 위1, 위1, 위1, 제자리, 위1, 위1]만 움직여요(기본 걷기에서 잰 값). */
    /* 11/28 사용자 '겨울옷도 그려줘, 지피티에서': 분홍 패딩은 지피티가 앞·뒤 걷기 여덟 장을 직접 그렸어요(wardrobe/winter-walk.png).
       머리 높이는 그 그림의 목 높이에 맞춘 표예요(몸이 한 칸 높은 장면만 -1). */
    const ws=WALK_SHEETS[look.outfit]; let wb=null; if(ws){try{wb=await load(ws.file);}catch(e){wb=null;}}
    for(const view of [0,2]){
      if(wb){const S=layers(look,0,view,maps),hc=canvas(80,100),dy=ws.dy[view];hc.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(S.head),80,100),0,0);
        for(let i=0;i<8;i++){g.drawImage(wb,i*80,view*100,80,100,i*80,view*100,80,100);g.drawImage(hc,i*80,view*100+dy[i]);}continue;}
      /* 11/28 사용자 '아직 어색해, 최고로 자연스럽게': 몸과 머리를 따로 받아 여덟 장을 만들어요(buildWalk). 실패하면 서 있는 그림으로 */
      const S=layers(look,0,view,maps),K=layers(look,1,view,maps);let frames=null;
      try{frames=buildWalk({view,W:80,H:100,bodyS:S.body,bodyW:K.body,head:S.head,headW:K.head,neckS:S.neck.slice(),neckW:K.neck.slice(),mirrorX:K.neck[0]});}catch(e){console.warn(e);}
      if(Array.isArray(frames)&&frames.length===8&&frames.every(f=>f&&f.length===32000))frames.forEach((f,i)=>g.putImageData(new ImageData(new Uint8ClampedArray(f),80,100),i*80,view*100));
      else{const stand=plain(0,view);for(let i=0;i<8;i++)g.drawImage(stand,i*80,view*100);}
    }
    return sheet;
  }
  // 11/26 섬 수영: 몸 없이 머리만 세 칸(앞·옆·뒤)과 목 자리
  async function headSheet(look) {
    const l=clean(look),maps=await images(),sheet=canvas(240,100),g=sheet.getContext('2d'),outfit=l.outfit-1,at=[];
    for(let view=0;view<3;view++){
      const o=MinimiOriginalNecks.frames[view],n=outfit<0?o:necks[outfit][view],head=canvas(80,100),f=head.getContext('2d',{willReadFrequently:true});
      frame(f,maps[1],view*80,l.color*300,80,100);
      const angle={view,pose:0,original:true,neck:o};MinimiDetails.paintHair(f,l,angle);MinimiDetails.paint(f,l,angle);
      g.drawImage(head,view*80,0);at.push(o);
    }
    return {sheet,neck:at};
  }
  let selected=read(), rendered=null, revision=0, strides=null;
  function wakeRoom() { if (window.__room?.walker) wake(); }
  async function refresh() {
    const token=++revision, look=selected, next=await compose(look);
    if(token===revision){rendered=next;strides=null;wakeRoom();}
    const steps=await walking(look); if(token===revision){strides=steps;wakeRoom();}
  }
  async function apply(candidate) {
    const look=clean(candidate), token=++revision;
    const next=await compose(look);
    if(token!==revision) throw Error('다른 창에서 미니미를 바꿨어요. 다시 골라 주세요.');
    localStorage.setItem(key,JSON.stringify({version:2,look}));
    selected=look;rendered=next;strides=null;wakeRoom();
    walking(look).then(steps=>{if(token===revision){strides=steps;wakeRoom();}}).catch(console.warn);
    if(window.__room?.walker) saveThumb();
  }
  window.RoomWardrobe={
    choices, sample, apply, headSheet, get look(){return {...selected};},
    open(){window.MinimiCloset.open();}, get isOpen(){return Boolean(window.MinimiCloset?.isOpen);},
    atlas:base=>rendered?.sheet || base,get strides(){return strides;},sleeper:base=>rendered?.sleep || base,
    /* 12/5 사용자 '겨울용 옷 만들어줘': 섬이 겨울이면 저장은 그대로 두고 그림만 다른 옷(분홍 패딩)으로 만들어 줘요 */
    async dress(over){const l=clean({...selected,...over});const [next,walk]=await Promise.all([compose(l),walking(l)]);return {sheet:next.sheet,walk,look:l};}
  };
  window.MinimiRoom={get ready(){return Boolean(window.__room?.walker);},
    setWardrobeOpen(open){if(open){window.RoomWalkInput?.release();window.__room?.walker?.stopAfterTile();}else wakeRoom();}};
  addEventListener('storage',e=>{if(e.key===key || e.key===null || (e.key===legacyKey && !record(key))){
    selected=read();refresh().catch(console.warn);
  }});
  refresh().catch(console.warn);
})();
