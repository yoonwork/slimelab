'use strict';
const $ = id => document.getElementById(id), cv = $('scene'), ctx = cv.getContext('2d');
const names = { clip: '다듬기', file: '파일', dust: '먼지솔', soak: '손 담그기', push: '푸셔', nip: '니퍼', buffer: '버퍼', oil: '오일', towel: '수건', base: '베이스', color: '컬러 젤', line: '막대 자석', halo: '원형 자석', chrome: '크롬', glitter: '글리터', aurora: '오로라', pen: '세필', dot: '도트', sticker: '스티커', gem: '파츠', lamp: '램프', gloss: '유광 탑젤', matte: '무광 탑젤', cotton: '면봉', touch: '손끝', remover: '리무버' };
const toolArt = { clip: 0, file: 1, dust: 2, soak: 3, push: 4, nip: 5, buffer: 6, oil: 7, towel: 8, base: 9, color: 9, gloss: 9, matte: 9, lamp: 10, sticker: 11, gem: 11, line: 12, halo: 12, pen: 13, dot: 13, chrome: 11, glitter: 11, aurora: 11, touch: 7, cotton: 4, remover: 7 };
const details = { chrome: 5, glitter: 6, aurora: 7, dot: 8, cotton: 9, remover: 10, gloss: 11, matte: 12, halo: 15 };
const toolImages = Array.from({ length: 16 }, (_, i) => imageEl('art/tool-' + i + '.webp'));
const detailImages = Object.fromEntries(Object.entries(details).map(([k, i]) => [k, imageEl('art/detail-' + i + '.webp')]));
for(const [i,name] of [[0,'clipper'],[1,'file'],[3,'soak_bowl'],[4,'pusher'],[5,'nipper'],[6,'buffer'],[8,'towel'],[9,'cap_brush'],[10,'lamp'],[11,'tweezers'],[13,'liner_pen']])toolImages[i]=benchPicture(name);
for(const [k,name] of Object.entries({cotton:'cotton_stick',dot:'dotting_pen',gloss:'flat_gel_brush',matte:'flat_gel_brush',glitter:'fan_brush',chrome:'sponge_tip',aurora:'sponge_tip',remover:'remover'}))detailImages[k]=benchPicture(name);
toolImages[2]=benchPicture('duster');
const gemNames = ['진주', '하트', '꽃진주', '곰돌이', '별', '조개', '달', '체리', '구슬', '꽃', '수정', '젤리'];
const stickerIds = [1, 4, 7, 2, 9, 5, 6, 3], stickerNames = stickerIds.map(i => gemNames[i]);
const groups = [['clip', 'file', 'dust', 'soak', 'push', 'nip', 'buffer', 'oil', 'towel', 'cotton', 'remover'], [...colors.map((_, i) => 'c' + i), 'base', 'lamp', 'gloss', 'matte', 'line', 'halo', 'chrome', 'glitter', 'aurora', 'touch'], ['gem', 'sticker', 'pen', 'dot', 'line', 'halo', 'glitter', 'aurora', 'chrome']];
const categories = ['케어', '젤', '장식', '시술'];
let page = 0, sub = '', orderCardSample = null;
let set = Array.from({length:5},fresh), index = 2, group = 1, tool = 'color', ci = 0, coat = 1, shape = 0, gem = 0, sticker = 0, chosen = null, zoomed = false, mode = 'free', orderSet = null, undos = [], sound = true, cureUntil = 0, frame = 0, active = null, phase = 0, W = 0, H = 0, ratio = 1, view = { s: 1, x: 0, y: 0 }, cursor = null;
let lengthPick=1, shapePick=0, ordersDone=0, credited=false;
try {ordersDone=Math.max(0,Number(localStorage.getItem('slimelab.orders'))||0);} catch {}
let album = [];
const albumKey = 'slimelab.nail.v1';
try {
    const a = JSON.parse(localStorage.getItem(albumKey) || '[]');
    if (Array.isArray(a))
        album = a.map(v => typeof v === 'string' ? { url: v } : v).filter(v => v && typeof v.url === 'string' && /^data:image\/(jpeg|webp|png);base64,/.test(v.url)).slice(0, 24);
}
catch { }
// No recorded nail effects are bundled yet.
function audio() {}
function remember(appearance = false) {
    undos.push(appearance ? [index,null,copyLook()] : [index,clone(set[index])]);
    if (undos.length > 24)
        undos.shift();
}
let materialDirty=true, frameTimeout=0, timerDeadline=0;
function requestDraw() {
    materialDirty=true;
    scheduleFrame();
}
function scheduleFrame() {
    if(frame||document.hidden)return;
    frame=requestAnimationFrame(t=>{timerDeadline=0;draw(t);});
    // A visible file tab or offscreen WebView can defer its first animation frame.
    frameTimeout=setTimeout(()=>{
        cancelAnimationFrame(frame);
        const now=performance.now();
        timerDeadline=timerDeadline&&now-timerDeadline<1000/60?timerDeadline+1000/60:now+1000/60;
        draw(now);
    },timerDeadline?Math.max(0,timerDeadline-performance.now()):80);
}
/* 12/5 아이패드에서 다 2배로 커지던 것: 폰보다 큰 화면은 천천히만 키워요(834→1.48). 화면 단추·손 위치·붓 잡는 자리 모두 이 값 하나를 써요 */
function uiScale(){const m=Math.min(innerWidth,innerHeight)/402;return m<=1?m:Math.min(1.6,1+(m-1)*.45);}
function scaleFurniture(){
 document.documentElement.style.setProperty('--ui',uiScale());
}
scaleFurniture();window.addEventListener('resize',scaleFurniture);
function size() {
    let b = cv.getBoundingClientRect();
    W = b.width;
    H = b.height;
    ratio = Math.min(3,devicePixelRatio || 1);
    const width=Math.round(W*ratio), height=Math.round(H*ratio);
    if(cv.width!==width || cv.height!==height){
        if(frame) cancelAnimationFrame(frame);
        cv.width=width; cv.height=height;
        for(const row of document.querySelectorAll('.lib-row'))row.onscroll?.();
        draw(performance.now());
    }
    requestDraw();
}
// Bounds are in portrait units. Include the rotated square of every raised charm.
function portraitBounds(design){
    let left=82*handUnit,right=866*handUnit,top=17*handUnit;
    design.forEach((n,i)=>{
        const [x,y,w,h,a]=plateFor(n,nailsAt[i]),sin=Math.sin(a),cos=Math.cos(a);
        top=Math.min(top,y-h*.5-Math.abs(sin)*w*.5);
        if(n.tip){
            const radius=(Math.abs(cos)*w+Math.abs(sin)*h)/2;
            left=Math.min(left,x-radius);right=Math.max(right,x+radius);
        }
        for(const item of n.items){
            if(item.kind!=='gem')continue;
            const cx=x+item.x*w*cos-item.y*h*sin,cy=y+item.x*w*sin+item.y*h*cos;
            const rotation=a+item.rot,r=w*item.scale*(Math.abs(Math.cos(rotation))+Math.abs(Math.sin(rotation)))/2;
            left=Math.min(left,cx-r);right=Math.max(right,cx+r);top=Math.min(top,cy-r);
        }
    });
    return {left,right,top};
}
function overviewCamera(width,height) {
    const rail=width*.92;
    const {left,right,top}=portraitBounds(set);
    const scale=rail/(right-left);
    const inset=58*uiScale();
    const sy=Math.min(scale,(height-inset)/(745*handUnit-top));
    return {sx:scale,sy,x:(width-rail)/2-left*scale,
        y:Math.max(inset-top*sy,height-handBox[3]*sy+1)};
}
const overviewZoom={scale:1,x:0,y:0};
let cameraTarget='',flight=null;
function camera(t) {
    const base=overviewCamera(W,H), z=overviewZoom;
    let dest={sx:base.sx*z.scale,sy:base.sy*z.scale,x:base.x*z.scale+z.x,y:base.y*z.scale+z.y};
    if(zoomed){
        const [x,y,w,h,angle]=plateFor(set[index],nailsAt[index]);
        // Fit the cross-section first and keep both ends reachable on short stages.
        const side=innerWidth>innerHeight;
        const size=zoomPlateSize(h/w,tool==='extend' && set[index].ext?.stage<=1);
        const cross=size.w/w,along=size.h/h;
        const sx=side?along:cross,sy=side?cross:along;
        const rotation=-angle-(side?Math.PI/2:0),co=Math.cos(rotation),si=Math.sin(rotation);
        dest={sx,sy,rotation,x:size.x-(x*co-y*si)*sx,y:size.y-(x*si+y*co)*sy};
    }
    const key=zoomed?'finger'+index:'overview';
    if(key!==cameraTarget){
        flight=cameraTarget&&!matchMedia('(prefers-reduced-motion: reduce)').matches?{from:{...view},start:t}:null;
        cameraTarget=key;
    }
    if(!flight)return dest;
    const u=Math.min(1,Math.max(0,(t-flight.start)/350)), k=u*u*(3-2*u);
    if(u===1){flight=null;return dest;}
    scheduleFrame();
    const from=flight.from, scale=from.sx*(dest.sx/from.sx)**k;
    const blend=dest.sx===from.sx?k:(scale-from.sx)/(dest.sx-from.sx);
    const rotation=(from.rotation||0)*(1-k)+(dest.rotation||0)*k;
    const cx=W*.5,cy=H*.485,anchor={x:cx,y:cy};
    const a=portraitPoint(anchor,from),b=portraitPoint(anchor,dest);
    const travel=blend*dest.sx/scale;
    const x=a.x+(b.x-a.x)*travel,y=a.y+(b.y-a.y)*travel;
    const sy=from.sy*(dest.sy/from.sy)**k;
    return {sx:scale,sy,rotation,
        x:cx-scale*(x*Math.cos(rotation)-y*Math.sin(rotation)),
        y:cy-sy*(x*Math.sin(rotation)+y*Math.cos(rotation))};
}
function cameraTransform(c,v){
    c.translate(v.x,v.y);c.scale(v.sx,v.sy);c.rotate(v.rotation||0);
}
function screenPoint(x,y,v=view){
    const co=Math.cos(v.rotation||0),si=Math.sin(v.rotation||0);
    return {x:v.x+v.sx*(x*co-y*si),y:v.y+v.sy*(x*si+y*co)};
}
function portraitPoint(pos,v=view){
    const x=(pos.x-v.x)/v.sx,y=(pos.y-v.y)/v.sy,co=Math.cos(v.rotation||0),si=Math.sin(v.rotation||0);
    return {x:x*co+y*si,y:y*co-x*si};
}
// Source-pixel bounds. Four pixels of encoded gutter support bicubic sampling at each join.
const macroStrips=[[728,895,260],[588,728,70],[443,588,0],[278,443,65],[60,278,540]];
const macroImages=new Map();
function visibleMacro(v,t){
    const weight=Math.min(1,Math.max(0,(v.sx*handUnit-.60)/.60));
    if(!weight)return [];
    const corners=[[0,0],[W,0],[W,H],[0,H]].map(([x,y])=>portraitPoint({x,y},v));
    const xs=corners.map(p=>p.x/handUnit),ys=corners.map(p=>p.y/handUnit);
    const tiles=[];
    macroStrips.forEach(([l,r,top],slot)=>{
        if(r<Math.min(...xs)||l>Math.max(...xs)||top>Math.max(...ys)||1120<Math.min(...ys))return;
        const key=look.hand+'-'+slot;
        let entry=macroImages.get(key);
        if(!entry){
            for(const name of macroImages.keys())if(!name.startsWith(look.hand+'-'))macroImages.delete(name);
            const im=new Image();
            entry={im,ready:null};macroImages.set(key,entry);
            im.onload=()=>{entry.ready=performance.now();requestDraw();};
            im.src='art/macro/'+key+'.webp';
        }
        if(entry.ready===null)return;
        const fade=Math.min(1,Math.max(0,(t-entry.ready)/150));
        if(fade<1)scheduleFrame();
        tiles.push({im:entry.im,l,r,top,weight:weight*fade});
    });
    return tiles;
}
function traceFiledEdge(c,n,i){
    if(n.tip||!n.wear.some(Boolean)||n.ext?.stage>=2)return;
    const [x,y,w,h,a]=nailsAt[i];
    c.save();c.translate(x,y);c.rotate(a);c.scale(w,h);
    const original=handContours[i];
    c.moveTo(...original[0]);
    for(let j=1;j<original.length;j++)c.lineTo(...original[j]);
    c.closePath();tracePlate(c,n);c.restore();
}
function drawOverviewSkin(c,source,design=set,tiles=[]){
    c.save();
    c.beginPath();c.rect(-4,-4,341,handBox[3]+8);
    design.forEach((n,i)=>traceFiledEdge(c,n,i));
    c.clip('evenodd');
    if(!tiles.length){c.drawImage(source,...handBox);c.restore();return;}
    c.scale(handUnit,handUnit);
    c.save();c.beginPath();c.rect(0,0,1024,1536);
    for(const {l,r,top,weight} of tiles)if(weight===1)c.rect(l,top,r-l,1120-top);
    c.clip('evenodd');c.drawImage(source,0,0,1024,1536);c.restore();
    for(const {im,l,r,top,weight} of tiles){
        c.globalAlpha=weight;
        c.drawImage(im,16,Math.min(4,top)*4,(r-l)*4,(1120-top)*4,l,top,r-l,1120-top);
    }
    c.restore();
}
function sceneArt(c,v,source,tiles){
    if(!source.naturalWidth)return;
    c.save();cameraTransform(c,v);drawOverviewSkin(c,source,set,tiles);c.restore();
}
const backdrop = $('backdrop'), plateLayer=$('material'), plateCtx=plateLayer.getContext('2d');
let backKey = '', lastDraw = 0, wetBackdropKey='';
function draw(t) {
    clearTimeout(frameTimeout);
    frame = 0;
    if (!W || !H)
        return;
    const tips=workplace==='tips'&&!placing;
    if(wetDisplay&&(!active?.drawing||!zoomed||flight))wetDisplay.hidden=true;
    if(active?.stroke?.k==='bloom')materialDirty=true;
    if(tips){view={sx:1,sy:1,x:0,y:0};flight=null;cameraTarget='';}
    else view=camera(t);
    const source=handArt[look.hand];
    const tiles=tips?[]:visibleMacro(view,t);
    const reaction=zoomed && reactions.get(set[index]), age=reaction?t-reaction.start:1000;
    const twitch=reaction?.kind==='twitch' && age<380 ? Math.sin(age*.048)*2*(1-age/380):0;
    const dipping=spaDesk()&&tool==='spa'&&spa.dip>0&&t-spa.dip<2300;
    const mobileFinger=dipping||zoomed && (tool==='soak' || (reaction?.kind==='twitch' && age<380));
    const key = [tips,tips?set.map(n=>n.tip&&[n.tip.shape,n.tip.length,n.tip.milk,n.tip.base,n.tip.surface].join()).join('|'):'',tips&&zoomed?[lens.scale,lens.x,lens.y,macroFrame().w,macroFrame().h].join():0,view.rotation,tiles.map(v=>v.l+':'+v.weight).join(','),spaDesk(),mobileFinger,cv.width, cv.height, zoomed, index, view.x,view.sx,view.y, look.hand,look.room,roomArt[look.room].naturalWidth,source.naturalWidth,set.map(n=>(n.color>=0)+"/"+n.wear.join()+"/"+(n.ext?.stage??"")).join("|")].join('/');
    if (key !== backKey) {
        materialDirty=true;
        if(backdrop.width!==cv.width || backdrop.height!==cv.height){
            plateLayer.width=backdrop.width=cv.width;plateLayer.height=backdrop.height=cv.height;
        }
        const bg=backdrop.getContext('2d');
        bg.setTransform(ratio,0,0,ratio,0,0);bg.clearRect(0,0,W,H);
        bg.imageSmoothingQuality='high';
        if(tips){drawTipStands(bg);drawMountedBases(bg);}else drawRoom(bg,W,H);
        if(spaDesk())drawBasin(bg);
        if(!tips&&!mobileFinger)sceneArt(bg,view,source,tiles);
        backKey = key;
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.imageSmoothingQuality='high';
    ctx.clearRect(0,0,W,H);
    ctx.translate(twitch,0);
    if (!tips && zoomed && tool === 'soak') {
        view.y -= immersion(set[index],t)*.16*nailsAt[index][3]*view.sy;
        ctx.save();
        const center=screenPoint(...nailsAt[index].slice(0,2));ctx.translate(center.x,center.y);
        ctx.rotate(nailsAt[index][4]+(view.rotation||0));
        ctx.scale(nailsAt[index][2]*view.sx, nailsAt[index][3]*view.sy);
        drawBowl(ctx, set[index], false, t);
        ctx.restore();
    }
    if(dipping)view.y+=Math.sin(Math.PI*(t-spa.dip)/2300)*H*.065;
    if(mobileFinger&&!tips)sceneArt(ctx,view,source,tiles);
    ctx.save();
    cameraTransform(ctx,view);
    let moving = false, dt = Math.min(.045, Math.max(.001, (t - lastDraw) / 1000));
    if(active?.drawing&&wetQuality>.5&&performance.now()-lastMoveTime<60){const gap=t-lastDraw;wetSlow=gap>25&&gap<200?wetSlow+1:Math.max(0,wetSlow-1);if(wetSlow>14){wetQuality=wetQuality>.7?.65:.45;wetSlow=0;}} // 느린 폰은 칠하는 동안만 조금 낮춰요
    lastDraw = t;
    const shimmer=$('dialog').hidden && !document.hidden && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
        (zoomed?surfaceGlints(set[index]).length:set.some(n=>surfaceGlints(n).length));
    moving=!!shimmer;
    const flashing=t-(reflectiveTaps.get(set[index])??-Infinity)<520;
    moving ||= flashing;
    const refreshMaterial=materialDirty||flashing;
    materialDirty=false;
    const refreshOverview=refreshMaterial||set.some(n=>(n.wet&&(n.settle||n.pull))||n.old?.stage===3);
    // During a macro stroke the wet surface is a separate composited layer.
    // Keep the full-resolution material canvas intact until its contents change.
    const wetNail=zoomed&&!flight&&active?.drawing;
    const fixedBackdrop=wetNail&&!wetNail.thickness&&!wetNail.items.length&&!wetNail.ext&&!wetNail.old&&!wetNail.oil&&
        !wetNail.push&&!wetNail.drops.length && !mobileFinger;
    const reuseBackdrop=fixedBackdrop&&wetBackdropKey===key;
    wetBackdropKey=fixedBackdrop?key:'';
    if(refreshOverview&&!reuseBackdrop){plateCtx.setTransform(1,0,0,1,0,0);plateCtx.clearRect(0,0,plateLayer.width,plateLayer.height);}
    for (let i = 0; i < 5; i++) {
        if(tips&&zoomed&&i!==index)continue;
        let n = set[i], p = tips?tipPlate(i):nailsAt[i];
        if(placing){const offset=pressOffset(i,t);p=[p[0],p[1]-offset,p[2],p[3],p[4]];}
        if (n.wet && n.settle) {
            level(n);
            dirty(n,false);
            moving = true;
        }
        if (n.wet && n.pull) {
            pullGrains(n);
            moving = true;
        }
        const bounds=plateFor(n,p),angle=bounds[4]+(view.rotation||0);
        const center=screenPoint(bounds[0],bounds[1]),cs=Math.abs(Math.cos(angle)),sn=Math.abs(Math.sin(angle));
        const rx=.62*view.sx*(bounds[2]*cs+bounds[3]*sn),ry=.62*view.sy*(bounds[2]*sn+bounds[3]*cs);
        if(center.x < -rx || center.x>W+rx || center.y < -ry || center.y>H+ry)continue;
        if(mobileFinger)renderNail(ctx,n,p,phase);
        else if(refreshOverview&&(!reuseBackdrop||n===wetNail)){
            plateCtx.setTransform(ratio,0,0,ratio,0,0);cameraTransform(plateCtx,view);
            renderNail(plateCtx,n,p,phase,false,gems,zoomed && i===index && !flight);
        }
        if(!mobileFinger)MicroParts.surfaceLight(ctx,n,p,phase,shimmer);
        const wet=materialMotion.get(n),wetAge=t-(wet?.start??-Infinity);
        const sheen=!reducedMotion.matches && wet?.kind==='lacquer' && wetAge>=0 && wetAge<800;
        if(sheen&&!(wetNail===n&&!mobileFinger)){
            const [x,y,w,h,angle]=plateFor(n,p);
            ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(w,h);ctx.clip(platePath(n));
            if(sheen){
                const u=wetAge/800,pts=wet.stroke.pts,step=u*(pts.length-1),j=Math.floor(step);
                const [ax,ay]=pts[j],[bx,by]=pts[Math.min(j+1,pts.length-1)];
                ctx.scale(1,1/wet.stroke.aspect);ctx.globalAlpha=(1-u)*.58;
                softDot(ctx,ax+(bx-ax)*(step-j),(ay+(by-ay)*(step-j))*wet.stroke.aspect,wet.stroke.r*.44,'#fff9f0');
                moving=true;
            }
            ctx.restore();
        }
        const age=t-(finishedSweeps.get(n)??-Infinity);
        if(age>=0 && age<760 && !reducedMotion.matches){
            const [cx,cy,w,h,angle]=plateFor(n,p),u=age/760;
            ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);ctx.scale(w,h);ctx.clip(platePath(n));
            ctx.translate(-.66+1.32*u,0);ctx.rotate(.22);
            const shine=ctx.createLinearGradient(-.1,0,.1,0);
            shine.addColorStop(0,'#fff0');shine.addColorStop(.5,'#fff8');shine.addColorStop(1,'#fff0');
            ctx.fillStyle=shine;ctx.fillRect(-.1,-.65,.2,1.3);
            ctx.fillStyle='#fffaf0';crossGlint(ctx,0,-.2+.38*u,.047*Math.sin(Math.PI*u));
            ctx.restore();moving=true;
        }
        if (zoomed && i===index && !flight) {
            ctx.save();
            const pp=plateFor(n,p);
            ctx.translate(pp[0], pp[1]);ctx.rotate(pp[4]);
            ctx.scale(pp[2], pp[3]);
            if(active?.grab && partTrash.lifted)drawNailPart(ctx,n,active.grab.item,gems,pp[2]/pp[3],false,false);
            if(tool==="extend" && (n.ext?.stage===0 || n.ext?.stage>=4)) extensionOverlay(ctx,n,true);
            if(n.old||curls.has(n)||reactions.has(n)){
                ctx.save();ctx.clip(platePath(n));
                moving=serviceArt(ctx,n,t)||moving;ctx.restore();
            }
            moving = drawCare(ctx,n,t,dt) || moving;
            if(n.mag>0 && ['line','halo'].includes(n.effect)){
                // A moving pinpoint on the magnetic band, above the settled flakes.
                const drift=Math.sin(t*.0016)*.14;
                const x=n.mx+(n.effect==='halo'?.29*Math.cos(t*.0013):-Math.sin(n.angle)*drift);
                const y=n.my+(n.effect==='halo'?.17*Math.sin(t*.0013):Math.cos(n.angle)*drift*.57);
                if(contains(n,x,y) && !n.old){
                    outline(ctx,n);ctx.clip();
                    ctx.fillStyle='#fffaeac4';ctx.fillRect(x-.008,y,.016,.002);ctx.fillRect(x-.001,y-.005,.003,.011);
                }
                moving=true;
            }
            ctx.restore();
            if (tool === 'soak') {
                ctx.save();
                ctx.translate(p[0], p[1]);ctx.rotate(p[4]);
                ctx.scale(p[2], p[3]);
                drawBowl(ctx,n,true,t);
                ctx.restore();
                moving = true;
            }
        }
    }
    if (!zoomed&&!tips){
        moving=drawSpa(ctx,t)||moving;

        if(completedAt&&t-completedAt<1700){moving=true;const a=(t-completedAt)/1700;ctx.fillStyle='#e74787';ctx.font='22px sans-serif';for(const [x,y] of nailsAt)ctx.fillText('♥',x-8,y-27-28*a);}
        const focused=[...cv.children].indexOf(document.activeElement);
        if(focused>=0){
            const [x,y,w,h,a]=nailsAt[displaySlots[focused]];ctx.strokeStyle='#842957';ctx.lineWidth=2;
            ctx.beginPath();ctx.ellipse(x,y,w*.59,h*.57,a,0,Math.PI*2);ctx.stroke();
        }
    }
    if(zoomed&&!tips)drawSpaSkin(ctx);
    if(!tips)drawJewelry(ctx);ctx.restore();
    if(!tips&&zoomed && !flight)drawSalonOverlay(t);
    if(placing){materialDirty=true;scheduleFrame();}
    positionDipBottle();
    if(pickupFrame)pickupFrame(t);
    const brushOnLayer=zoomed&&active?.drawing && lacquerTool() && !flight && !pickupCanvas && !cureUntil;
    if(brushOnLayer)drawDraggedBrush(t);
    else{
        if(brushLayer)brushLayer.hidden=true;
        if((zoomed||tool==='micro'||lacquerTool()||specialtyHeads[tool]||['stones','gem'].includes(tool)) && !pickupCanvas && !flight && tool!=='soak' && !cureUntil)drawHeldTool(t);
    }
    drawGlints(t,tips);
    const motion=materialMotion.get(set[index]);
    if(motion&&motion.kind!=='lacquer'&&t-motion.start<820&&!reducedMotion.matches){materialDirty=true;moving=true;}
    if (moving || active) scheduleFrame();
}
const brushRelease={at:-Infinity,point:null};
let brushIdleAt=Infinity,brushIdleTimer;
function wakeBrush(){
    brushIdleAt=performance.now()+4000;
    clearTimeout(brushIdleTimer);
    brushIdleTimer=setTimeout(()=>scheduleFrame(),4002);
}
document.addEventListener('pointerdown',wakeBrush,true);
function heldPoint(t){
    if(cursor)return cursor;
    const rest=restingTip(),age=t-brushRelease.at;
    if(brushRelease.point && age<320 && lacquerTool()){
        const mix=age/320;
        scheduleFrame();
        return {x:brushRelease.point.x*(1-mix)+rest.x*mix,y:brushRelease.point.y*(1-mix)+rest.y*mix-9*Math.sin(Math.PI*mix)};
    }
    if(t>=brushIdleAt && lacquerTool() && !$('dipBottle').hidden){
        const rim=$('dipBottle').getBoundingClientRect(),stage=cv.getBoundingClientRect();
        const f=Math.min(1,(t-brushIdleAt)/260);
        if(f<1)scheduleFrame();
        return {x:rest.x*(1-f)+(rim.left+rim.width*.55-stage.left)*f,y:rest.y*(1-f)+(rim.top+rim.height*.034-stage.top)*f};
    }
    return rest;
}
const workingArt={pipette:imageEl(asset('pipette'))};
const toolContact={nip:[.96,.03],halo:[.61,.24],stamp:[.5,.91]};
function restingTip(){
 const p=workplace==='tips'?tipPlate(index):plateFor(set[index],nailsAt[index]);
 const center=workplace==='tips'?{x:p[0],y:p[1]}:screenPoint(p[0],p[1]);
 const plate=screenPlate();
 return {x:center.x+Math.min(plate.w,plate.h)*.18,y:center.y+Math.min(plate.w,plate.h)*.17};
}
// Move the full-resolution approved brush as a small composited surface.
let brushLayer;
function drawDraggedBrush(t){
    const point=heldPoint(t),length=Math.max(90,macroFrame().h*.31);
    const half=Math.max(55,screenPlate().w*brushWidth()*.62);
    const left=Math.ceil(half+6),top=Math.ceil(half*.6+8);
    const w=Math.ceil(left+Math.max(half+length*.16,45+length*.53)+8);
    const h=Math.ceil(top+Math.max(length*.86+24,length*.28+half*.6)+8);
    if(!brushLayer){
        brushLayer=surface(1,1);brushLayer.className='moving-brush';cv.after(brushLayer);
    }
    if(brushLayer.width!==Math.ceil(w*ratio)||brushLayer.height!==Math.ceil(h*ratio)){
        brushLayer.width=Math.ceil(w*ratio);brushLayer.height=Math.ceil(h*ratio);
        brushLayer.style.width=w+'px';brushLayer.style.height=h+'px';
    }
    const g=brushLayer.getContext('2d');
    g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h);
    g.translate(left-point.x,top-point.y);drawHeldTool(t,g,point);
    brushLayer.style.transform='translate3d('+(point.x-left)+'px,'+(point.y-top)+'px,0)';
    brushLayer.hidden=false;
}
function drawHeldTool(t,context=cv.getContext('2d'),pos=heldPoint(t),load=paintSettings.load){
    if(tool==='micro')return MicroParts.held(context,pos);
    const ctx=context;
    const n=set[index];
    let k=({resin:'brush',gradient:'sponge',encase:'brush',bloom:'oil',marble:'push',aura:'sponge',mirror:'buffer',jelly:'brush',crackle:'brush',velvet:'sponge',builder:'brush',drops:'oil',foilPress:'tweezers',french:'tweezers',sugar:'brush',magnet:'line',flash:'halo',pagePlace:'tweezers',pageFill:'brush',penInk:'brush',crayon:'brush',air:'oil',spongeInk:'sponge',blend:'sponge',erase:'cotton'})[tool]||tool;
    if(k==='strip') k=['file','cotton','towel',null,'push','towel'][oldStage(n)];
    if(k==='extend') k=[null,n.ext?.bead?'brush':'tube','brush',null,'clip','file'][n.ext?.stage];
    if(!k || k==='lamp' || k==='soak')return;
    const paint=['motif','color','base','gloss','matte','brush','chrome','glitter','aurora'].includes(k);
    if(paint && !zoomed && !pickupCanvas && !cursor)return; // 11/25 사용자: 손 전체 화면에 떠 있던 작은 붓은 치우고, 칠하는 동안에만 크게
    const pinch=k==='tweezers'||k==='gem'||k==='sticker'||k==='stones';
    if(!active&&!pickupCanvas&&((k==='gem'||k==='sticker')&&(chosen||document.querySelector('.drag-jewel'))||k==='stones'&&stonePlaced))return; // 놓고 나면 집게가 손톱을 가리지 않게
    const overview=!zoomed && workplace==='hand';
    const toolScale=overview&&!paint?.55:1;
    if(overview&&!paint)pos={x:pos.x+screenPlate().w*.55,y:pos.y+screenPlate().h*.13};
    ctx.save();ctx.translate(pos.x,pos.y);ctx.scale(toolScale,toolScale);ctx.translate(-pos.x,-pos.y);
    const len=Math.max(90,macroFrame().h*.31); /* 11/26 손톱을 줄인 만큼 붓도 */
    const head=specialtyHeads[tool] || (['push','towel','clip','nip','buffer','dust'].includes(k)?specialtyHeads[k]:null) || (tool==='extend'&&k==='brush'?'flat_gel_brush':pinch?'tweezers':k==='file'?'file':
        k==='cotton'||k==='clean'?'cotton_stick':k==='sponge'?'sponge_tip':paint?'cap_brush':null);
    if(head){
        const wet=lacquerTool()?Math.min(1,(load??4)/4):1;
        const bend=(active?.bend||0)*Math.exp(-(performance.now()-lastMoveTime)/100);
        const width=Math.min(260,screenPlate().w*brushWidth()); // 칠할 때도 쉴 때와 같은 크기
        ctx.save();
        if(head==='cap_brush' && !active && !pickupCanvas && brushRelease.point && t-brushRelease.at<190 && wet>.2){
            const contact=brushRelease.point,age=(t-brushRelease.at)/190;
            const distance=Math.hypot(pos.x-contact.x,pos.y-contact.y);
            if(distance<36){
                ctx.save();
                const transform=ctx.getTransform(),p=workplace==='tips'?tipPlate(index):plateFor(n,nailsAt[index]);
                cameraTransform(ctx,view);ctx.translate(p[0],p[1]);ctx.rotate(p[4]);ctx.scale(p[2],p[3]);
                ctx.clip(platePath(n));ctx.setTransform(transform);
                ctx.globalAlpha=(1-age)*.78;ctx.lineWidth=1.7*(1-age)+.45;
                ctx.strokeStyle=colors[ci];ctx.beginPath();ctx.moveTo(contact.x,contact.y);
                ctx.quadraticCurveTo((pos.x+contact.x)/2,(pos.y+contact.y)/2+2*age,pos.x,pos.y);ctx.stroke();
                ctx.restore();
            }
        }
        if(!active && !pickupCanvas && lacquerTool() && t>=brushIdleAt){
            const turn=Math.min(1,(t-brushIdleAt)/260);
            ctx.translate(pos.x,pos.y);ctx.rotate(-1.75*turn);ctx.translate(-pos.x,-pos.y);
        }
        renderBenchTool(ctx,pos,head,overview&&head==='fan_brush'?Math.min(len,W*.20/toolScale):len,width,tool==='resin'&&!paintSettings.resinTint?'#e3f5fc':coatTint[tool]||colors[ci],bend,wet);
        ctx.restore();
        if(pinch && k!=='tweezers' && !active){ // 집은 크기 = 놓일 크기
            const item=partImage(k==='stones'?'n1_'+(stoneColor+1):selectedPart),plate=screenPlate().w/toolScale;
            if(item?.naturalWidth){
                ctx.save();ctx.translate(pos.x,pos.y);
                if(k==='stones')drawStone(ctx,{stone:{shape:stoneShape}},stoneSizes[stoneSize]*plate,item,phase);
                else{
                    const [iw,ih]=partSize(item,selectedPart,plate),p=partsById.get(selectedPart);
                    const dye=p?.bottleTint && pickedPartMaterial(p);
                    ctx.drawImage(dye?PhotoFinish.partImage(item,dye):item,-iw/2,-ih/2,iw,ih);
                }
                ctx.restore();
            }
        }
        ctx.restore();return;
    }
    const im=k==='oil'?workingArt.pipette:k==='tube'?spaIcon('튜브'):
        k==='stamp'?propArt[27]:detailImages[k]||toolImages[toolArt[k]];
    if(!im?.naturalWidth){ctx.restore();return;}
    const scale=len/Math.max(im.width,im.height),w=Math.max(60,im.width*scale),h=Math.max(60,im.height*scale);
    ctx.save();
    ctx.translate(pos.x+(pos.x>W*.63?-4:4),pos.y-16);
    if(cursor && pos.x>W*.63)ctx.scale(-1,1);
    if(k==='nip'||k==='halo')ctx.rotate(Math.PI);
    ctx.rotate((paint||pinch||k==='oil'?.53:.06)+(cursor?Math.sin(t*.018)*.021:0));
    const [ax,ay]=paint||pinch||k==='oil' ? [.5,.985] : toolContact[k] || [.13,.87];
    ctx.drawImage(im,-ax*w,-ay*h,w,h);
    

    ctx.restore();ctx.restore();
}
function local(pos, i = index) {
    const tips=workplace==='tips'&&!placing,point=tips?pos:portraitPoint(pos), p = tips?tipPlate(i):plateFor(set[i],nailsAt[i]), x = point.x-p[0], y = point.y-p[1], co = Math.cos(p[4]), si = Math.sin(p[4]);
    return { x: (x * co + y * si) / p[2], y: (-x * si + y * co) / p[3] };
}
function position(e) {
    let b = cv.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
}
function screenPlate(i=index) {
    const tips=workplace==='tips'&&!placing;
    const p=tips?tipPlate(i):plateFor(set[i],nailsAt[i]);
    const a=p[4]+(view.rotation||0);
    return {w:p[2]*Math.hypot(view.sx*Math.cos(a),view.sy*Math.sin(a)),
        h:p[3]*Math.hypot(view.sx*Math.sin(a),view.sy*Math.cos(a)),angle:a};
}
// Project to the closest segment of the same traced silhouette used by the painter.
function nailContact(q,i) {
    const n=set[i];
    if(contains(n,q.x,q.y))return {q,d:0};
    const {w,h}=screenPlate(i);
    if(Math.abs(q.x)>.5+14/w || Math.abs(q.y)>.54+14/h)return null;
    let best=Infinity,hit;
    for(const x of [-.5,.5]){
        const y=Math.max(edgeAt(x,n),Math.min(rootEdge(x,n),q.y));
        const d=Math.hypot((x-q.x)*w,(y-q.y)*h);
        if(d<best){best=d;hit={x:x*.999,y};}
    }
    for(const edge of [edgeAt,rootEdge]){
        let x=-.5,y=edge(x,n);
        for(let j=1;j<=80;j++){
            const u=j/80-.5,v=edge(u,n), dx=(u-x)*w,dy=(v-y)*h;
            const t=Math.max(0,Math.min(1,((q.x-x)*w*dx+(q.y-y)*h*dy)/(dx*dx+dy*dy)));
            const a=x+(u-x)*t,b=y+(v-y)*t,d=Math.hypot((a-q.x)*w,(b-q.y)*h);
            if(d<best){best=d;hit={x:a*.999,y:b*.998};}
            x=u;y=v;
        }
    }
    return best<=14.05?{q:hit,d:best}:null;
}
function nearest(pos) {
    let best=Infinity,id=-1;
    for(let i=0;i<5;i++){
        const hit=nailContact(local(pos,i),i);
        if(hit && hit.d<best){best=hit.d;id=i;}
    }
    return id;
}
function isPaintTool(){
    return tool in media || ['partErase','pagePlace','pageFill','color','base','gloss','matte','chrome','aurora','glitter','pen','dot','motif','pattern','stamp','sponge','cotton'].includes(tool);
}
function mark(n, q, last, first) {
    if(active&&!active.usedLacquer&&lacquerTool()&&nailContact(q,index))active.usedLacquer=true;
    if(atelierMark(n,q,last,first))return;
    if(glassMark(n,q,last,first))return;
    if(tool==='gem'||tool==='sticker'){editPart(n,q,first);return;}
    if(salonMark(n,q,last,first))return;
    let { x, y } = q, dx = x - last.x, dy = y - last.y, inside = contains(n, x, y), near = Math.abs(x) < 1.05 && Math.abs(y) < .83;
    if (!near && tool !== 'line' && tool !== 'halo')
        return;
    if(tool==='stamp'){
        if (inside && active && !active.ink) {
            active.ink={...stampPick,angle:(Math.random()-.5)*.065,offset:(Math.random()-.5)*.032};
            active.origin=q;
        }
        if(!first && active?.ink){
            active.roll=Math.max(active.roll||0,Math.min(1,Math.hypot(x-active.origin.x,y-active.origin.y)*2.8));
            active.reverse=x<active.origin.x;
        }
        return;
    }
    if (serviceStroke(n,q,last,first)) return;
    if ((tool==='push' && n.push>.9 && y>.26) || (tool==='buffer' && inside && n.buff[Math.min(35,Math.max(0,Math.floor((y+.5)*36)))*24+Math.min(23,Math.max(0,Math.floor((x+.5)*24)))]>.94)) react(n,'twitch');
    if(tool==='gloss' && inside && n.finish!=='gloss') react(n,'shine');
    if(tool==='buffer' && bufferSide===3 && inside && n.buff.some(v=>v>.84) && !n.shone){react(n,'shine');n.shone=true;}
    if (careStroke(n, q, last, first))
        return;
    if (tool === 'cotton') {
        if(deposit(n,x,y,tool,ci,coat))eraseInk(n,x,y);
        audio('wipe');
    }
    else if (tool === 'line' || tool === 'halo') {
        if (Math.hypot(x, y) > 1.65)
            return;
        n.effect = tool;
        n.wet = true;
        n.pull = 18;
        n.mag = Math.min(1, n.mag + .09);
        n.mx += ((Math.max(-.5, Math.min(.5, x)) * .62) - n.mx) * .34;
        n.my += (Math.max(-.45, Math.min(.45, y)) * .73 - n.my) * .34;
        if (Math.hypot(dx, dy) > .015)
            n.angle = Math.atan2(dy * 1.7, dx) + Math.PI / 2;
        audio('wet');
    }
    else if (['color', 'base', 'chrome', 'aurora', 'glitter', 'gloss', 'matte', 'oil'].includes(tool)) {
        if (!deposit(n, x, y, tool, ci, coat)) return;
        if (['chrome', 'aurora', 'glitter'].includes(tool)) n.effect = tool;
        if (tool === 'glitter') n.glitterCol = colors[ci];
        if (['gloss', 'matte'].includes(tool)) n.finish = tool;
        if (tool === 'oil') n.oil = Math.min(1, n.oil + .07);
        else n.wet = true;
        if (tool === 'color') {
            if (n.old?.stage >= 2) delete n.old;
            applyPolish(n);
        }
        audio('wet');
    }
    else if (tool === 'touch' && n.wet && inside) {
        smear(n, x, y, dx, dy);
        audio('wet');
    }
    // 12/12 아스트라: 도트펜은 닿는 순간에만 현재 색과 지름으로 한 점을 남긴다.
    else if ((tool === 'pen' || tool === 'dot') && near) {
        if(tool==='dot' && (!first || !inside))return;
        if (n.marks.length < 2400)
            n.marks.push({ x: inkRound(last.x), y: inkRound(last.y), ex: inkRound(x), ey: inkRound(y), size: tool === 'pen' ? brushWidth() : inkRound(brushWidth()/2), color: colors[ci], dot: tool === 'dot' || first, at: topAt(n) });
        n.wet = true;
        audio('wet');
    }
    dirty(n);
}
function positionLamp(p){
    const lamp=$('lamp'),w=Math.min(W*.60,H*.52),h=w*668/900;
    const top=p.y>H/2?p.y-h-8:p.y+8;
    Object.assign(lamp.style,{width:w+'px',height:h+'px',
        left:Math.max(w/2+2,Math.min(W-w/2-2,p.x))+'px',
        top:Math.max(macroFrame().top,Math.min(H-h,top))+'px'});
}
function cure() {
    if (cureUntil)
        return;
    remember();
    const n = set[index];
    zoomed = true;
    cureUntil = performance.now() + 2000;
    $('lamp').hidden = false;positionLamp({x:W*.5,y:H*.6});
    cv.parentElement.classList.add('lit');
    audio('hum');
    update();
    setTimeout(() => {
        n.wet = false;
        n.thicknessWet = false;
        // 12/12 아스트라: 같은 램프로 붙임 젤과 표면을 굳힌다.
        for(const it of n.items)if(it.gelSet===false)it.gelSet=true;
        dirty(n);
        if(n.paint?.some(needsLamp)){
            for(const stroke of n.paint)if(needsLamp(stroke))stroke.cured=1;
            paintCache.delete(n);react(n,'shine');
        }
        if(n.ext?.stage===3) n.ext.stage=4;
        if(n.finish==='gloss')react(n,'shine');
        n.settle = 0;
        cureUntil = 0;
        $('lamp').hidden = true;
        cv.parentElement.classList.remove('lit');
        audio('ding');
        update();
    }, 2000);
}
function selectFinger(id){
    if(cureUntil)return;resetLens();
    if(group===4){group=1;tool='color';category=0;}
    if(set[id].firstShelf){if(!tool){category=0;group=1;}delete set[id].firstShelf;} // 이미 고른 도구는 다음 손톱에서도 그대로
    index=id;zoomed=true;chosen=null;audio('click');update();
}
cv.onpointerdown = e => {
    if(cureUntil){cv.setPointerCapture(e.pointerId);positionLamp(position(e));return;}
    if (active || cureUntil)
        return;
    let pos = position(e);
    if (!zoomed) {
        let id = nearest(pos);
        if (id < 0)
            return;
        selectFinger(id);
        return;
    }
    tapReflective(set[index],local(pos));
    if(!tool){requestDraw();return;}
    if (tool==='extend' && set[index].ext?.stage===3 && Math.abs(local(pos).x)<.4 && contains(set[index],local(pos).x,local(pos).y)){
        cure();return;
    }
    if (tool === 'lamp') {
        cure();
        return;
    }
    let q = local(pos);
    if(isPaintTool())q=nailContact(q,index)?.q || q;
    if (!isPaintTool() && (Math.abs(q.x) > 1.65 || Math.abs(q.y) > 1.2))
        return;
    cv.setPointerCapture(e.pointerId);
    if(!partToolSelected() && tool!=='color' && tool!=='stones')remember();
    active = { id: e.pointerId, origin:q, serviceStage:tool==='strip'?oldStage(set[index]):set[index].ext?.stage, tip:tool==='extend' && set[index].ext?.stage===0 && Math.abs(q.x)<.5 && Math.abs(q.y+.70)<.19, last: q, start: performance.now() };
    lastMoveTime = performance.now();
    cursor = pos;
    paintingLayout(true);
    mark(set[index], q, q, true);
    if(active?.grab)partTrash.start(e,active.grab);
    if(partToolSelected()&&!chosen)active=cursor=null;
    requestDraw();
};
cv.onpointermove = e => {
    if(cureUntil&&e.buttons){positionLamp(position(e));return;}
    if (!active || active.id !== e.pointerId){
        if(zoomed&&set[index].encased&&!active){phase=Math.max(-1,Math.min(1,position(e).x/W*2-1));requestDraw();}return;
    }
    let pos = position(e), q = local(pos), a = active.last;
    let now = performance.now();
    strokeSpeed = Math.min(1, Math.hypot(q.x - a.x, q.y - a.y) * 85 / Math.max(1, now - lastMoveTime));
    const elapsed=Math.max(4,now-lastMoveTime);
    const response=1-Math.exp(-elapsed/38);
    active.brushDX=(active.brushDX||0)*(1-response)+(pos.x-cursor.x)/elapsed*response;
    active.brushDY=(active.brushDY||0)*(1-response)+(pos.y-cursor.y)/elapsed*response;
    lastMoveTime = now;
    const spacing = Math.ceil(Math.hypot(q.x-a.x,(q.y-a.y)*1.65)/.065);
    const count = Math.max(1,Math.min(isPaintTool()?512:26,spacing));
    let last = a;
    for (let i = 1; i <= count; i++) {
        let b = { x: a.x + (q.x - a.x) * i / count, y: a.y + (q.y - a.y) * i / count };
        mark(set[index], b, last, false);
        last = b;
    }
    if(active.tip && Math.abs(q.y-active.origin.y)>.025) active.angle=Math.atan2((q.x-active.origin.x)*.55,q.y-active.origin.y);
    phase = Math.max(-1, Math.min(1, q.x));
    active.bend=Math.max(-8,Math.min(8,((cursor.x-pos.x)*.85-(cursor.y-pos.y)*.52)*.25));
    cursor = pos;
    active.last = q;
    if(active.grab && e.type==='pointermove')partTrash.move(e);
    requestDraw();
};
function release(e) {
    if (!active || active.id !== e.pointerId)
        return;
    if(tool==='partErase'&&e.type!=='pointerup'){
        active=cursor=null;undoChange();return;
    }
    if (e.type==='pointerup' && (isPaintTool()||active.grab)) {
        const end=local(position(e));
        if(Math.hypot(end.x-active.last.x,end.y-active.last.y)>.001)cv.onpointermove(e);
    }
    const handledGrab=active.grab && partTrash.finish(e,active.grab);
    if(!handledGrab && active.grab?.priorIndex<0)usedPart(active.grab.item.id);
    if(tool==='stamp' && active.ink && active.roll>.23 && e.type==='pointerup'){
        set[index].stamp={...active.ink,at:topAt(set[index])};audio('tick');
    }
    if(active.tip && e.type!=='pointercancel' && Math.abs(active.last.x)<.20 && Math.abs(active.last.y+.46)<.105 && Math.abs(active.angle??Math.PI)<.48){
        const ext=set[index].ext;
        ext.stage=ext.method==='tip'?2:1;
        set[index].wear.fill(0);dirty(set[index]);
        audio('tick');
    }
    // 12/12 아스트라: 젖은 손톱에도 평면 스티커는 젤을 누르거나 파고들지 않는다.
    if (!handledGrab && tool === 'gem' && chosen && !partsById.get(chosen.id)?.flatDecal && set[index].wet) {
        chosen.depth = Math.min(1, .32 + (performance.now() - active.start) / 900);
        deposit(set[index], chosen.x, chosen.y, 'base', ci, coat);
        dirty(set[index]);
    }
    if(e.type==='pointerup'&&active.usedLacquer){
        brushRelease.at=performance.now();brushRelease.point=cursor;wakeBrush();
        paintSettings.load=4; // 11/25: 몇 번 칠하면 붓이 부스스 마르던 것 뺌(늘 촉촉한 처음 붓)
    }
    finishAtelier();
    if(tool==='pagePlace'&&set[index].page){tool='pageFill';glassControls();}
    if(!handledGrab)finishGlassStroke(e);
    if(handledGrab||tool==='gloss'||tool==='gem')syncCureBtn(); // 12/12 아스트라: 붓을 떼면 램프를 표시한다.
    if(e.type==='pointerup')finishRub();
    paintingLayout(false);
    active = null;
    cursor = null;
    $('undo').disabled=!undos.length;scheduleDraft();requestDraw();
}
cv.onpointerup = cv.onpointercancel = cv.onlostpointercapture = release;
function button(parent, label, html, selected, fn, cl = 'tool') {
    let b = document.createElement('button');
    b.className = cl + (selected ? ' on' : '');
    b.ariaLabel = t(label);
    b.setAttribute('aria-pressed', String(!!selected));
    b.innerHTML = html;
    b.onclick = () => {
        if (cureUntil)
            return;
        fn();
    };
    parent.append(b);
    return b;
}
// 11/25: 손가락을 떼는 순간 바로 눌려요. 아이폰은 빠르게 이어 누르면 두 번째 클릭을 빼먹어서 색이 안 바뀌었어요
(() => {
    let down = null, fired = null, scrolled = 0;
    document.addEventListener('scroll', () => { scrolled = performance.now(); }, true);
    document.addEventListener('pointerdown', e => {
        const b = e.target.closest?.('button');
        down = e.pointerType === 'touch' && e.isPrimary && b ? { id: e.pointerId, b, x: e.clientX, y: e.clientY, at: performance.now(), moving: performance.now() - scrolled < 90 } : null;
    }, true);
    document.addEventListener('pointercancel', () => { down = null; }, true);
    document.addEventListener('pointerup', e => {
        const d = down; down = null;
        if (!d || d.id !== e.pointerId || d.moving || scrolled > d.at || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return;
        if (!d.b.isConnected || d.b.disabled || document.elementFromPoint(e.clientX, e.clientY)?.closest('button') !== d.b) return;
        fired = { x: e.clientX, y: e.clientY, at: performance.now() };
        d.b.click();
    });
    addEventListener('click', e => {
        if (!e.isTrusted || !fired || performance.now() - fired.at > 600 || Math.hypot(e.clientX - fired.x, e.clientY - fired.y) > 30) return;
        fired = null; e.preventDefault(); e.stopImmediatePropagation();
    }, true);
})();
function picture(src, label, filter = '') {
    return '<img draggable="false" alt="" src="' + src + '" style="filter:' + filter + '">';
}
function groupSelect(i) { quick=false;group = i; sub = ''; page = 0; update(); }
function toolSelect(k) {
    if (k === 'remover') {
        removeGel();
        return;
    }
    if(!['clip','color','base','glitter','gloss','matte'].includes(k))zoomed=true;
    tool = k;
    sub = '';
    if (['file', 'buffer', 'gem', 'sticker', 'pen', 'dot'].includes(k)) {
        sub = k;
        page = 0;
    }
    if (k === 'lamp') {
        cure();
        return;
    }
    audio('click');
    update();
}
function serviceEntries() {
    const n=set[index];
    const entry=(label,art,act,selected=false)=>({label,art,act,selected});
    if(sub==='length')return lengths.map((label,i)=>({label,src:'art/detail-'+[0,1,3][i]+'.webp',selected:i===lengthPick,act(){lengthPick=i;sub='shape';update();}}));
    if(sub==='shape')return shapes.map((label,i)=>({label,src:'art/detail-'+i+'.webp',selected:i===shapePick,act(){shapePick=i;sub='method';update();}}));
    if(sub==='method')return ['네일 팁','빌더 폼'].map((label,i)=>entry(label,i?9:0,()=>{remember();delete n.old;extension(n,i?'form':'tip',lengthPick,shapePick);tool='extend';sub='';zoomed=true;update();}));
    const out=[];
    if(n.old || (n.color<0 && !n.items.length && !n.ext))out.push(entry('옛 네일',1,()=>{
        if(!n.old){remember();n.old=usedPolish(index,(index+3)%colors.length);}
        tool='strip';zoomed=true;update();
    },tool==='strip'));
    out.push(entry('길이 연장',9,()=>{if(n.ext && n.ext.stage<6){tool='extend';zoomed=true;}else sub='length';update();},tool==='extend'));
    return out;
}
function refreshCue(){
    const n=set[index], el=$('cue');
    const label=group!==3||sub?'':tool==='strip'?removalSteps[oldStage(n)]||'제거 완료':tool==='extend'&&n.ext?extensionSteps[n.ext.stage]||'연장 완료':'';
    el.hidden=!zoomed || !label;el.textContent=t(label);
}
function trayEntries() {
    if(sub==='collection')return [];
    if(sub==='rings'||sub==='bracelets') return jewelryEntries(sub);
    if(group===4)return spaEntries();
    if(group===3)return serviceEntries();
    if (sub === 'file')
        return shapes.map((label, i) => ({ label, src: 'art/detail-' + i + '.webp', selected: i === shape, act() { shape = i; update(); } }));
    if (sub === 'buffer')
        return bufferSides.map((label, i) => ({ label, art: 6, filter: 'hue-rotate(' + i * 34 + 'deg)', selected: i === bufferSide, act() { bufferSide = i; update(); } }));
    if(sub==='gem'||sub==='sticker')return [];
    const keys = sub==='pen'||sub==='dot'?[]:group===1?groups[1].slice(colors.length):groups[group];
    let out = keys.map(k => {
        return { label: names[k], art: toolArt[k], src: k==='gem'?charmFaces[9].src:k==='sticker'?asset('prop19'):k==='pen'?asset('bottle6'):k==='dust'?asset('bottle7'):detailImages[k]?.src || toolImages[toolArt[k]]?.src, selected: tool === k, act: () => toolSelect(k) };
    });
    if (group === 1 && !sub)
        for (let i = 1; i <= 3; i++)
            out.push({ label: ['', '얇게', '보통', '두껍게'][i], art: 9, selected: tool === 'color' && coat === i, act() { coat = i; tool = 'color'; update(); } });

    if(group===2 && !sub) out.unshift({label:'무늬 도장',src:asset('prop28'),act:stampPlate});
    return out;
}
function update() {
    if(workplace==='hand'||placing)view=camera(performance.now());
    stonePlaced=false;orderSet ||= order();
    for(const key of cv.children)key.hidden=zoomed;
    glassControls();
    scheduleDraft();
    requestDraw();
}

function leaveSalon() {
    saveDraft();
    try {
        if (parent !== window && typeof parent.closeBall === 'function') {
            const P = parent;
            P.closeBall('home');
            // 11/26: 게임 목록에서 열면 '홈'을 눌러도 목록이 남았어요 → 목록까지 닫아 진짜 홈으로
            try { if (P.__toyGalOpen?.()) P.__toyBack?.(); } catch {}
            return;
        }
    } catch {}
    location.href = '../index.html';
}
$('home').onclick = () => {
    if (cureUntil)
        return;
    let c = modal('네일');
    modalButton(c, sound ? '소리 끄기' : '소리 켜기', () => { sound = !sound; close(); });
    modalButton(c, '도안', $('designCard').onclick);
    modalButton(c,'새 손',startScreen);
    modalButton(c, '앨범', openAlbum);
    modalButton(c, '홈', leaveSalon);
    modalButton(c, '닫기', close);
};
function undoChange(){
    if (cureUntil || !undos.length)
        return;
    let [i,n,appearance]=undos.pop();
    index=i;
    if(appearance)restoreLook(appearance);
    else set[i]=n;
    chosen = null;
    update();
};
function removeGel() {
    remember();
    let n = set[index], clean = fresh(null, index);
    for (let k of ['oval', 'wear', 'buff', 'soaked', 'tags', 'dust', 'dirt', 'drops', 'shape', 'file', 'push', 'oil','ext','tip'])
        clean[k] = n[k];
    set[index] = clean;
    chosen = null;
    audio('wipe');
    zoomed = true;
    update();
}
function seasonNow(){return Math.floor(((new Date().getMonth()+10)%12)/3);}
function order(){
    const season=seasonNow(), tier=Math.min(3,Math.floor(ordersDone/4));
    const variant=ordersDone%24, sh=(variant+tier)%5, len=tier?variant%3:0;
    const fx=tier?['glitter','line','chrome','halo','aurora'][variant%5]:'';
    return Array.from({length:5},(_,i)=>{
        const accent=i===1||i===3, color=polishFamilies[(ordersDone+season+(accent?1:0))%8][(Math.floor(ordersDone/8)+i)%6];
        const n=sample(color,accent?fx:'',-1);
        if(accent){const list=families[(ordersDone+season+i)%families.length];n.items.push({kind:'gem',id:list[(ordersDone*13+i)%list.length].id,x:0,y:.1,rot:0,scale:.38});}
        n.finger=i;
        n.finish=tier && variant%3===0?'matte':'gloss';n.top.fill(n.finish==='gloss'?1:-1);
        n.shape=sh;if(len){extension(n,'tip',len,sh);n.ext.stage=6;}
        n.wear=n.wear.map((_,j)=>Math.max(0,guideEdge(j/40-.5,sh)-baseEdge(j/40-.5,n)));
        return n;
    });
}
async function newHand(kind,tips){
    const version=dialogVersion;
    if(!await keepDraft(workplace)){if(version===dialogVersion)chooseWorkplace();return;}
    if(version!==dialogVersion)return;
    paintSettings.size=1;paintSettings.bottle=-1;paintSettings.bottleInk=null;paintSettings.lastGelHex=null;paintSettings.custom=null;paintSettings.partFinish={};
    for(const k of Object.keys(specialWidths))delete paintSettings[k+'Size'];
    resetLens();draftActive=true;mode=kind;set=Array.from({length:5},fresh);
    resetSalon();placing=0;look.room=0;
    if(workplace==='tips')for(const n of set)n.tip={...(tips?.[n.finger]||defaultTip())};
    if(kind==='free'||workplace==='tips')spa.spots=[];
    else for(const n of set)n.old=usedPolish(n.finger,n.finger===1?9:1);
    orderSet=order();credited=false;undos=[];index=2;chosen=null;zoomed=false;
    Object.assign(overviewZoom,{scale:1,x:0,y:0});cameraTarget='';flight=null;
    for(const n of set)n.firstShelf=true;
    category=0;group=1;tool=null;paintSettings.load=4;page=0;sub='';close();
}
let dialogVersion=0;
const salonScene=imageEl('art/tip-salon.webp');
const decodedStageArt=new WeakSet();
async function stageReady(image){
    if(decodedStageArt.has(image))return;
    await image.decode();
    decodedStageArt.add(image);
}
function drawNow(){
    if(frame)cancelAnimationFrame(frame);
    backKey='';materialDirty=true;draw(performance.now());
}
function modal(title) {
    dialogVersion++;
    $('dialog').hidden = false;
    let c = $('card');
    c.replaceChildren();
    let h = document.createElement('h2');
    c.className='card';c.setAttribute('aria-label',t(title));
    h.textContent = t(title);
    c.append(h);
    return c;
}
async function close() {
    if(!draftActive){startScreen();return;}
    const token=++dialogVersion;
    const image=workplace==='tips'&&!placing?salonScene:handArt[look.hand];
    if(!decodedStageArt.has(image)){
        try{await stageReady(image);}catch{
            if(token===dialogVersion){const c=modal('그림을 불러올 수 없어요');modalButton(c,'다시 시도',close);}
            return;
        }
    }
    if(token!==dialogVersion)return;
    update();drawNow();
    $('dialog').hidden = true;
}
function modalButton(c, s, fn, pink = false) {
    return button(c, s, actionIcon(s), false, fn, 'key' + (pink ? ' pink' : ''));
}
$('designCard').onclick=()=>{
    const c=modal(seasons[seasonNow()]+' 도안'),pic=surface(500,170);
    specimen(pic,orderSet);pic.style.width='100%';c.append(pic);
    const n=orderSet[1], key=document.createElement('div');
    for(const [name,src] of [[shapes[n.shape],'art/detail-'+n.shape+'.webp'],[lengths[n.ext?.length||0],'art/detail-'+[0,1,3][n.ext?.length||0]+'.webp'],[n.finish==='matte'?'무광':'유광','art/detail-'+(n.finish==='matte'?12:11)+'.webp']]){
        const im=imageEl(src);im.alt=t(name);key.append(im);
    }
    key.className='order-symbols';c.append(key);
    modalButton(c,'닫기',close);
};
function snap(thumbnail = false, overview = false, design=set, appearance=look, liveParts=false, aspect=H/W) {
    const width=thumbnail?224:Math.round(W*ratio);
    const c=surface(width,Math.round(width*aspect)),x=c.getContext('2d');
    drawRoom(x,c.width,c.height,thumbnail,appearance);
    const {left,right,top}=portraitBounds(design);
    const bottom=1440*handUnit;
    const scale=Math.min((width-20*width/W)/(right-left),c.height*.92/(bottom-top));
    const centered=(c.height-(top+bottom)*scale)/2;
    x.translate((width-(left+right)*scale)/2,Math.max(centered,c.height-handBox[3]*scale+1));
    x.scale(scale,scale);
    drawOverviewSkin(x,thumbnail?printArt['hand'+appearance.hand]:handArt[appearance.hand],design);
    design.forEach((n,i)=>renderNail(x,n,nailsAt[i],0,false,thumbnail&&!liveParts?printGems:gems,false,appearance.hand,true));
    if(overview)drawSpaSkin(x);
    drawJewelry(x,thumbnail,appearance);
    return c;
}
function score() {
    let total = 0;
    for (let i = 0; i < 5; i++) {
        let n = set[i], o = orderSet[i], want = rgb[o.color], match = 0, count = 0;
        for (let j = 0; j < GH; j += 2)
            for (let x = 0; x < GW; x += 2) {
                if (!contains(n, (x + .5) / GW - .5, (j + .5) / GH - .5))
                    continue;
                let k = j * GW + x;
                match += (1 - Math.min(1, Math.hypot(n.r[k] - want[0], n.g[k] - want[1], n.b[k] - want[2]) / 220)) * Math.min(1, n.a[k] / .6);
                count++;
            }
        const error = n.tip ? 0 : n.wear.reduce((sum, v, j) => sum + Math.abs(edgeAt(j / 40 - .5, n) - guideEdge(j / 40 - .5, o.shape)), 0) / 41;
        const shine = n.buff.reduce((a, b) => a + b, 0) / n.buff.length;
        total += .22 * Math.max(0, 1 - error / .11) + .07 * shine + .07 * (!!n.tip||(n.ext?.length||0)===(o.ext?.length||0)) + .07 * (n.finish===o.finish) + .32 * match / count + .14 * (n.effect === o.effect) + .11 * (o.items.length ? n.items.some(it => it.id === o.items[0].id) : !n.items.some(it => it.kind === 'gem'));
    }
    return 1 + (total / 5 >= .43) + (total / 5 >= .79);
}
// Uncompressed PNG fallback for WebViews without a native JPEG encoder.
function pngURL(c) {
    const w = c.width, h = c.height, rgba = c.getContext('2d').getImageData(0, 0, w, h).data;
    const raw = [], bytes = [137, 80, 78, 71, 13, 10, 26, 10], u32 = n => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
    for (let y = 0; y < h; y++) {
        raw.push(0);
        for (let x = 0; x < w; x++) {
            let i = (y * w + x) * 4;
            raw.push(rgba[i], rgba[i + 1], rgba[i + 2]);
        }
    }
    function chunk(type, data) {
        bytes.push(...u32(data.length));
        let crc = -1;
        for (let value of [...type].map(c => c.charCodeAt(0)).concat(data)) {
            bytes.push(value);
            crc ^= value;
            for (let i = 0; i < 8; i++)
                crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
        }
        bytes.push(...u32(~crc));
    }
    chunk('IHDR', [...u32(w), ...u32(h), 8, 2, 0, 0, 0]);
    let z = [120, 1], a = 1, b = 0;
    for (let pos = 0; pos < raw.length;) {
        let len = Math.min(65535, raw.length - pos);
        z.push(pos + len === raw.length ? 1 : 0, len & 255, len >> 8, (~len) & 255, ((~len) >> 8) & 255);
        for (let end = pos + len; pos < end; pos++) {
            let v = raw[pos];
            z.push(v);
            a = (a + v) % 65521;
            b = (b + a) % 65521;
        }
    }
    z.push(...u32(b * 65536 + a));
    chunk('IDAT', z);
    chunk('IEND', []);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 8192)
        bin += String.fromCharCode(...bytes.slice(i, i + 8192));
    return 'data:image/png;base64,' + btoa(bin);
}
// New entries carry an editable set alongside the original album's image URLs.
// Empty fields cost no storage. Pigment and height maps use one byte per cell.
const mapScale = { height: 128, r: 1, g: 1, b: 1, a: 255, fx: 255, top: 127, reflect: 1, materialId: 1 };
// 11/25: 같은 값이 이어지는 칸은 묶어서(PackBits) 담아요. '~0'은 그대로, '~1'은 윗줄과의 차이. 옛 저장(접두어 없음)도 읽어요.
const mapStep = { height: 4, r: 4, g: 4, b: 4, a: 3, fx: 5, top: 4, reflect: 1, materialId: 1 };
function packBits(bytes) {
    const out = [];
    for (let i = 0; i < bytes.length;) {
        let run = 1;
        while (run < 128 && bytes[i + run] === bytes[i]) run++;
        if (run > 2) { out.push(257 - run, bytes[i]); i += run; continue; }
        const at = out.push(0) - 1;
        let len = 0;
        while (i < bytes.length && len < 128 && !(bytes[i] === bytes[i + 1] && bytes[i] === bytes[i + 2])) { out.push(bytes[i++]); len++; }
        out[at] = len - 1;
    }
    return out;
}
function unpackBits(text, size) {
    const out = new Uint8Array(size);
    let at = 0;
    for (let i = 0; i < text.length;) {
        const c = text.charCodeAt(i++);
        if (c < 128) for (let j = 0; j <= c && i < text.length; j++) out[at++] = text.charCodeAt(i++);
        else { const v = text.charCodeAt(i++); for (let j = 257 - c; j > 0; j--) out[at++] = v; }
    }
    if (at !== size) throw Error('Invalid nail map');
    return out;
}
function packMap(bytes) {
    const plain = packBits(bytes), rows = bytes.map((v, i) => i < GW ? v : (v - bytes[i - GW]) & 255), delta = packBits(rows);
    const best = delta.length < plain.length ? delta : plain;
    return (best === delta ? '~1' : '~0') + btoa(String.fromCharCode(...best));
}
function unpackMap(saved) {
    const raw = atob(saved[0] === '~' ? saved.slice(2) : saved);
    if (saved[0] === '~') {
        const bytes = unpackBits(raw, NN);
        if (saved[1] === '1') for (let j = GW; j < NN; j++) bytes[j] += bytes[j - GW];
        return bytes;
    }
    if (raw.length !== NN) throw Error('Invalid nail map');
    return Uint8Array.from(raw, c => c.charCodeAt(0));
}
const packedPaths=new WeakMap();
function packPoints(pts) {
    const prior=packedPaths.get(pts);
    if(prior?.points.length===pts.length*2 && pts.every(([x,y],i)=>x===prior.points[2*i] && y===prior.points[2*i+1]))return prior.text;
    const a = new Int16Array(pts.length * 2);
    pts.forEach(([x, y], i) => { a[i * 2] = Math.max(-32000, Math.min(32000, Math.round(x * 1e4))); a[i * 2 + 1] = Math.max(-32000, Math.min(32000, Math.round(y * 1e4))); });
    const bytes = new Uint8Array(a.buffer);
    let text = '';
    for (let i = 0; i < bytes.length; i += 4096) text += String.fromCharCode(...bytes.subarray(i, i + 4096));
    const encoded=btoa(text);
    packedPaths.set(pts,{text:encoded,points:Float64Array.from(pts.flat())});
    return encoded;
}
function unpackPoints(saved) {
    if (typeof saved !== 'string') return saved;
    const a = new Int16Array(Uint8Array.from(atob(saved), c => c.charCodeAt(0)).buffer), pts = [];
    for (let i = 0; i + 1 < a.length; i += 2) pts.push([a[i] / 1e4, a[i + 1] / 1e4]);
    return pts;
}
const roundAll = o => { const c = { ...o }; for (const k in c) if (typeof c[k] === 'number') c[k] = inkRound(c[k]); return c; };
const packedMaps=new WeakMap();
function packedField(values,key,step){
    const old=packedMaps.get(values);
    if(old?.step===step){
        let i=0;
        while(i<values.length && old.values[i]===values[i])i++;
        if(i===values.length)return old.text;
    }
    const text=values.some(Boolean)?packMap(Array.from(values,v=>key==='top'
        ? Math.trunc(v*127/step)*step+128
        : Math.max(0,Math.min(255,Math.round(v*mapScale[key]/step)*step)))):undefined;
    packedMaps.set(values,{step,values:values.slice(),text});
    return text;
}
function packNail(n) {
    const copy = { ...n, grains: null };
    if(n.color>=MyPolish.stockCount){copy.colorHex=colors[n.color];copy.color=-1;}
    if (n.wear.some(Boolean)) copy.wear = Array.from(n.wear, inkRound); else delete copy.wear;
    if (n.buff.some(Boolean)) copy.buff = Array.from(n.buff, v => Math.round(v * 255)); else delete copy.buff;
    for (const k of fields) {
        const step=n.materials?.length && ['r','g','b','a'].includes(k)?1:mapStep[k];
        const text=packedField(n[k],k,step);
        if(text===undefined)delete copy[k];
        else copy[k]=text;
    }
    copy.items = n.items.map(roundAll);
    copy.dust = n.dust.slice(-120).map(roundAll);
    copy.marks = n.marks.map(m => [Math.round(m.x * 1e4), Math.round(m.y * 1e4), Math.round(m.ex * 1e4), Math.round(m.ey * 1e4), inkRound(m.size), MyPolish.storedInk(m.color), m.dot ? 1 : 0, m.swab || 0, m.at ?? topAt(n)]);
    if (n.paint) copy.paint = n.paint.map(s => {
        const stroke={...s,pts:packPoints(s.pts)};
        if(stroke.materialSlot && n.materials?.[stroke.materialSlot-1]===s.material)delete stroke.material;
        return stroke;
    });
    const packMotif = p => ({ ...p, ...(p.passes ? { passes: p.passes.map(q => ({ ...q, pts: packPoints(q.pts) })) } : {}), ...(p.under ? { under: p.under.map(packMotif) } : {}) });
    if (n.pattern) copy.pattern = packMotif(n.pattern);
    return copy;
}
function readMark(v) {
    if (!Array.isArray(v)) return v;
    const [x, y, ex, ey, size, color, dot, swab, at] = v;
    return { x: x / 1e4, y: y / 1e4, ex: ex / 1e4, ey: ey / 1e4, size, color: colors[color] || color, dot: !!dot, ...(swab ? { swab } : {}), ...(Number.isInteger(at) ? { at } : {}) };
}
function unpackNail(saved, i) {
    const n = fresh(null, i);
    if(saved.micro)n.micro=MicroParts.read(saved.micro);
    if(saved.firstShelf===true)n.firstShelf=true;
    n.oval=saved.oval===true;
    if(Number.isFinite(saved.thickness)&&saved.thickness>=0&&saved.thickness<=3)n.thickness=saved.thickness;
    n.thicknessWet=n.thickness>0 && saved.thicknessWet===true;
    for (const key of ['shape', 'file', 'push', 'wet', 'finish', 'oil', 'effect', 'angle', 'mx', 'my', 'mag', 'color', 'coat', 'settle', 'pull', 'dirt', 'soaked']) {
        if (typeof saved[key] === typeof n[key])
            n[key] = saved[key];
    }
    if(/^#[0-9a-f]{6}$/i.test(saved.colorHex))n.color=MyPolish.register(saved.colorHex);
    if(Array.isArray(saved.materials))n.materials=saved.materials.slice(0,255).map(MyPolish.material);
    for (const k of ['items', 'marks', 'tags', 'dust', 'drops'])
        if (Array.isArray(saved[k]))
            n[k] = k === 'marks' ? saved[k].map(readMark).filter(m => m && !(m.swab?.length > 24)).map(m => ({ ...m })) : saved[k].map(v => typeof v === 'object' ? { ...v } : v);
    for (const k of ['buff', 'wear'])
        if (saved[k]?.length === n[k].length)
            n[k].set(saved[k].map(v => +v / (k === 'buff' ? 255 : 1)));
    for (const k of fields)
        if (typeof saved[k] === 'string') {
            const bytes = unpackMap(saved[k]);
            for (let j = 0; j < NN; j++)
                n[k][j] = (bytes[j] - (k === 'top' ? 128 : 0)) / mapScale[k];
        }
    for(const k of ['paint','page','pole','encased','covered'])if(saved[k]!=null)n[k]=JSON.parse(JSON.stringify(saved[k]));
    if(n.paint)n.paint=n.paint.map(s=>({...s,pts:unpackPoints(s.pts),
        ...(s.materialSlot?{material:s.material||n.materials?.[s.materialSlot-1]}:{})}));
    if(validTip(saved.tip))n.tip={...saved.tip};
    const readMotif=p=>({...p,...(Array.isArray(p.passes)?{passes:p.passes.map(q=>({...q,pts:unpackPoints(q.pts)}))}:{}),under:Array.isArray(p.under)?p.under.filter(validMotif).map(readMotif):undefined});
    if(validMotif(saved.pattern))n.pattern=readMotif(saved.pattern);
    if(Number.isInteger(saved.bandIndex)&&saved.bandIndex>=0&&saved.bandIndex<5)n.bandIndex=saved.bandIndex;
    if(saved.stamp && validStamp(saved.stamp)) n.stamp={...saved.stamp};
    for(const m of [n.page,n.pattern,n.stamp,...n.marks])if(m&&!Number.isInteger(m.at))m.at=topAt(n); // 예전 저장은 지금 보이는 순서 그대로
    if(saved.old && saved.old.cells?.length===48 && Array.isArray(saved.old.scuffs) && Number.isInteger(saved.old.stage) && saved.old.stage>=0 && saved.old.stage<=5) n.old=JSON.parse(JSON.stringify(saved.old));
    if(saved.ext && saved.ext.ridge?.length===12 && saved.ext.build?.length===12 && lengths[saved.ext.length] && shapes[saved.ext.shape]) n.ext=JSON.parse(JSON.stringify(saved.ext));
    return n;
}
// Keep up to 24 album slots and move older designs to durable overflow storage when needed.
const albumLimit=24, albumBudget=1000000;
function slimEntry(entry){
    if(entry.design?.length!==5||!entry.design.some(n=>Array.isArray(n.buff)&&!n.buff.some(Boolean)||fields.some(k=>typeof n[k]==='string'&&n[k][0]!=='~')))return entry;
    try{return {...entry,design:entry.design.map(unpackNail).map(packNail)};}catch{return entry;}
}
// 덜어 낸 고치기 데이터는 IndexedDB에(열쇠 'album:'+id) 남겨 두어 계속 불러올 수 있어요
function albumStore(mode) {
    try { return draftDB?.transaction('benches', mode).objectStore('benches') || null; } catch { return null; }
}
let albumWrites=Promise.resolve();
const temporaryEntries=new WeakSet();
function writeAlbum(change){
    const pending=albumWrites.then(async()=>{
        const list=change(album),next=list.slice(0,albumLimit).map(slimEntry);
        let text=JSON.stringify(next);
        for(let i=next.length-1;i>0 && text.length>albumBudget;i--){
            const entry=next[i];
            if(!entry.design)continue;
            const id=entry.id||Date.now().toString(36)+Math.random().toString(36).slice(2);
            const kept=await new Promise(resolve=>{
                const store=albumStore('readwrite');
                if(!store){resolve(false);return;}
                try{
                    store.transaction.oncomplete=()=>resolve(true);
                    store.transaction.onabort=()=>resolve(false);
                    store.put(entry.design,'album:'+id);
                }catch{resolve(false);}
            });
            if(!kept)break;
            next[i]={...entry,id,kept:true,mark:entryMark(entry),design:undefined};
            text=JSON.stringify(next);
        }
        try{localStorage.setItem(albumKey,text);}
        catch{
            // Keep new photos available for this session and preserve the durable album.
            if(list.length>album.length){temporaryEntries.add(list[0]);album=list;}
            return false;
        }
        album=next;
        for(const entry of album)temporaryEntries.delete(entry);
        return true;
    });
    albumWrites=pending.catch(()=>false);
    return albumWrites;
}
function entryMark(e){return e.design?.length===5?artMark(e.design):e.mark;}
function artMark(design){
    // Compare packed, restorable artwork. Ignore transient settling counters.
    const text=JSON.stringify(design,(k,v)=>['grains','settle','pull','firstShelf'].includes(k)?undefined:v);
    let h=2166136261;
    for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619)>>>0;
    return 'v2-'+h.toString(36)+'-'+text.length;
}
function hasArt(design) {
    return design.some(n => n.thickness || n.color >= 0 || n.pattern || n.stamp || n.page || n.items?.length || n.paint?.length || n.marks?.length || n.micro?.p?.length || n.ext);
}
async function storePicture(design, appearance, place, before, glow, saved) {
    // Freeze the exact work selected for this asynchronous export.
    const packed=saved||JSON.parse(JSON.stringify(design.map(packNail)));
    design=design.map(clone);
    appearance=readLook(appearance);
    await preparePrint();
    if(design.some(n=>n.micro?.p.length))await MicroParts.prepareAtlas();
    const hasParts=design.some(n=>n.items.some(it=>partsById.has(it.id)));
    const aspect=$('app').clientHeight/$('app').clientWidth;
    let thumb = snap(true,false,design,appearance,false,aspect), url, bakedParts=false;
    if(hasParts&&design.every(n=>n.items.every(it=>!partsById.has(it.id)||partImage(it.id)?.naturalWidth))){
        try{
            url=snap(true,false,design,appearance,true,aspect).toDataURL('image/jpeg',.88);
            bakedParts=url.startsWith('data:image/');
        }catch{}
    }
    try {
        if(!bakedParts)url = thumb.toDataURL('image/jpeg',.88);
    }
    catch { }
    if (!url?.startsWith('data:image/'))
        url = pngURL(thumb);
    const entry={ workplace:place, portrait:7, bakedParts, aspect, url, before, skinGlow:glow, look:JSON.parse(JSON.stringify(appearance)), design: packed };
    return writeAlbum(list=>[entry,...list]);
}
async function savePicture() {
    return await storePicture(set,look,workplace,beforePhoto,spa.glow).catch(()=>false) ? '앨범 저장' : '임시 보관';
}
// 덮이게 될 작업은 먼저 앨범에 담아 둬요(이미 같은 작품이 있으면 그대로)
const archivingDrafts=new WeakMap();
async function keepDraft(place){
    const d=drafts.get(place);
    if(!d||!hasArt(d.design))return true;
    if(archivingDrafts.has(d))return archivingDrafts.get(d);
    try{
        const mark=artMark(d.design);
        if(album.some(e=>!temporaryEntries.has(e)&&e.workplace===place&&entryMark(e)===mark&&JSON.stringify(readLook(e.look))===JSON.stringify(readLook(d.look))))return true;
        const pending=storePicture(d.design.map(unpackNail),readLook(d.look),place,d.portrait===7?d.beforePhoto||'':'',!!d.spa?.glow,d.design).catch(()=>false);
        archivingDrafts.set(d,pending);return await pending;
    }catch{return false;}finally{archivingDrafts.delete(d);}
}
function finishPhoto(){
    if (cureUntil)
        return;
    let c = modal('완성 네일'), photo = snap(false,false,set,look,true,$('app').clientHeight/$('app').clientWidth);
    c.classList.add('beauty-result');
    c.style.setProperty('--photo-height',H+'px');
    const print=document.createElement('div');print.className='finish-print';print.append(photo);
    for(const [x,y] of [[25,26],[52,16],[66,35]]){
        const heart=document.createElement('i');heart.textContent='✦';heart.ariaHidden='true';
        heart.style.left=x+'%';heart.style.top=y+'%';print.append(heart);
    }
    photo.setAttribute('role','img');photo.setAttribute('aria-label',t('완성 손 사진'));
    c.append(print);
    let hearts = mode === 'order' ? score() : 3;
    let label = document.createElement('div');
    label.className = 'hearts';
    label.textContent = '♥'.repeat(hearts) + '♡'.repeat(3 - hearts);
    if(mode==='order')c.append(label);
    modalButton(c, '계속 작업', close);
    const save=modalButton(c, '완성 저장', async () => {
        save.disabled=true;
        const result=await savePicture();
        if(!save.isConnected)return;
        window.parent?.postMessage({ type: 'nail-done', hearts }, '*');
        let box = modal(result);box.classList.add('saved-photo');box.append(print);
        modalButton(box, '계속 작업', close);
        if(mode==='order' && !credited){credited=true;ordersDone++;saveDraft();try{localStorage.setItem('slimelab.orders',String(ordersDone));}catch{}}
        modalButton(box,'새 손',startScreen,true);

    }, true);
};
function albumImage(entry){
    const current=entry.portrait===7;
    const hasParts=entry.design?.some(n=>n.items?.some(it=>partsById.has(it.id)));
    if(current && (entry.bakedParts||!hasParts))return imageEl(entry.url);
    // Image-only originals remain downloadable. Their flattened pixels have no nail mask.
    if(entry.design?.length!==5 || !printGems.length)return imageEl(entry.url);
    let design;
    try {design=entry.design.map(unpackNail);} catch {return imageEl(asset('prop29'));}
    const appearance=readLook(entry.look),aspect=entry.aspect||H/W;
    const canvas=surface(224,Math.round(224*aspect));
    const materials=hasParts?gems:printGems;
    const images=new Set([printArt['hand'+appearance.hand],...materials]);
    for(const id of [...appearance.rings,appearance.bracelet])if(id!==null)images.add(printArt['prop'+id]);
    for(const n of design){
        if(n.stamp)images.add(hasParts?stampArt[n.stamp.id]:printArt['stamp'+n.stamp.id]);
        for(const it of n.items)if(partsById.has(it.id))images.add(partImage(it.id));
    }
    const paint=()=>canvas.getContext('2d').drawImage(snap(true,false,design,appearance,hasParts,aspect),0,0);
    for(const im of images)if(im&&!im.complete)im.addEventListener('load',paint,{once:true});
    if(design.some(n=>n.micro?.p.length))MicroParts.prepareAtlas().then(paint).catch(()=>{});
    paint();return canvas;
}
const trashIcon='<svg class="trash" viewBox="0 0 24 24" aria-hidden="true"><g class="lid"><path d="M4 6.5h16M9.5 6V4h5v2"/></g><path d="M6 8.5l1 11.5h10l1-11.5M10 11.5v5.5M14 11.5v5.5"/></svg>';
async function openAlbum(){
    const version=dialogVersion;
    if(album.some(entry=>entry.design?.length===5 && (entry.portrait!==7 || !entry.bakedParts && entry.design.some(n=>n.items?.some(it=>partsById.has(it.id)))))){
        try{await preparePrint();}catch{}
        if(version!==dialogVersion)return;
    }
    if (cureUntil)
        return;
    let c = modal('네일 앨범'), box = document.createElement('div');
    c.classList.add('book');box.className = 'gallery';
    c.append(box);
    if (!album.length)
        box.innerHTML = '<img alt="'+t('빈 앨범')+'" class="emptybook" src="'+asset('prop29')+'">';
    for (let entry of album) {
        const before=entry.portrait===7?entry.before:null;
        let b = document.createElement('button');
        b.ariaLabel = t('네일 사진');
        b.append(albumImage(entry));
        b.onclick = () => {
            let v = modal('네일 사진');
            comparison(v,before,albumImage(entry));
            const offer = saved => modalButton(v, '불러오기', async () => {
                    try {
                        const restored = saved.map(unpackNail);
                        saveDraft();if(!await keepDraft(entry.workplace==='tips'?'tips':'hand')||!bin.isConnected)return;
                        Object.assign(overviewZoom,{scale:1,x:0,y:0});cameraTarget='';flight=null;
                        draftActive=true;workplace=entry.workplace==='tips'?'tips':'hand';category=0;placing=0;resetSalon();beforePhoto=before||'';set = restored;restoreLook(entry.look);spa.spots=[];spa.glow=!!entry.skinGlow;
                        mode='free';group=1;page=0;sub='';tool='color';
                        chosen = null;
                        undos = [];
                        zoomed = false;
                        close();
                    }
                    catch {
                        let c = modal('사진 앨범');
                        modalButton(c, '닫기', close);
                    }
                }, true);
            if (entry.design?.length === 5) offer(entry.design);
            else if (entry.kept && entry.id) {
                const read = albumStore('readonly')?.get('album:' + entry.id);
                if (read) read.onsuccess = () => { if (v.contains(bin) && read.result?.length === 5) v.insertBefore(offer(read.result), bin); };
            }
            if(entry.design?.length!==5&&!entry.kept){
                const download=document.createElement('a');
                download.href=entry.url;
                const type=entry.url.slice(11,entry.url.indexOf(';'));
                download.download=t('네일 사진')+'.'+(type==='jpeg'?'jpg':type);
                download.className='original-photo';
                download.ariaLabel=t('원본 사진 저장');download.textContent='↓';
                v.append(download);
            }
            const bin=button(v,'삭제',trashIcon,false,async()=>{
                if(!bin.classList.contains('armed')){bin.classList.add('armed');setTimeout(()=>bin.classList.remove('armed'),2600);audio('tick');return;}
                await writeAlbum(list=>list.filter(e=>e!==entry));if(bin.isConnected)openAlbum();
            },'key trash-key');
            modalButton(v, '앨범', openAlbum);
        };
        box.append(b);
    }
    modalButton(c, '닫기', draftActive?close:startScreen);
};
$('dialog').onclick = e => {
    if (e.target === $('dialog') && !$('card').classList.contains('opening'))
        close();
};
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        clearTimeout(frameTimeout);
        if (frame)
            cancelAnimationFrame(frame);
        frame = 0;
    }
    else
        requestDraw();
});
Object.values(workingArt).forEach(im=>im.addEventListener('load',requestDraw));
let orderPreviewFrame = 0;
gems.forEach(im => im.onload = () => {
    if (orderSet && !$('designCard').hidden && !orderPreviewFrame) orderPreviewFrame = requestAnimationFrame(() => {
        orderPreviewFrame = 0;
        specimen($('order'), [orderSet[1]]);
    });
    requestDraw();
});
displaySlots.forEach(i=>{const name=fingers[i];
    const key=document.createElement('button');key.ariaLabel=t(name+' 손톱');key.onclick=()=>selectFinger(i);
    key.onfocus=key.onblur=requestDraw;cv.append(key);
});
matchMedia('(orientation:landscape)').addEventListener('change',()=>{
    if(active)release({type:'pointercancel',pointerId:active.id});
    flight=null;cameraTarget='';size();
});
MicroParts.setup();setupMacroGestures();setupOverviewGestures();setupBoutique();setupSalon();setupGlass();
new ResizeObserver(size).observe(cv);
startScreen();
size();
update();

// 12/14 사용자 "뭐 선택할 때마다 깜빡깜빡": 판을 새로 그릴 때 같은 그림(img)은 원래 것을 다시 써서 빈 칸이 안 보이게
update=(inner=>function(){
    const pool=new Map();
    for(const box of [document.getElementById('tools'),document.getElementById('categories')])if(box)for(const im of box.querySelectorAll('img')){const k=im.getAttribute('src');if(k&&im.complete&&im.naturalWidth){(pool.get(k)||pool.set(k,[]).get(k)).push(im);}}
    const out=inner.apply(this,arguments);
    if(pool.size)for(const box of [document.getElementById('tools'),document.getElementById('categories')])if(box)for(const im of box.querySelectorAll('img')){
        const list=pool.get(im.getAttribute('src'));if(!list||!list.length||im.complete&&im.naturalWidth)continue;
        const old=list.pop();old.className=im.className;old.style.cssText=im.style.cssText;old.alt=im.alt;im.replaceWith(old);
    }
    return out;
})(update);
