// Stroke coordinates are nail-local. Seeds keep textures identical through undo and export.
const glitterTypes = ['미세 펄', '청키 글리터', '홀로그램', '반사 글리터', '별 글리터', '하트 글리터'];
const glitterBases = [0, 6, 8, 26];
const media = {
    lacquer: ['컬러 젤', '●'], resin: ['레진 붓', '◉'], penInk: ['컬러 펜', '✎'], crayon: ['크레용', '▧'], air: ['에어브러시', '◌'], spongeInk: ['스펀지', '▦'], erase: ['지우개', '▱'], blend: ['문지르기', '≈'],
    gradient: ['글리터 그라데이션', '⁙'], encase: ['글리터 봉입', '◈'], bloom: ['블루밍 젤', '◎'], marble: ['마블 니들', '≋'], aura: ['오라', '◉'],
    mirror: ['크롬 파우더', '◒'], jelly: ['시럽 레이어', '◍'], crackle: ['크랙 네일', 'ϟ'], velvet: ['벨벳 매트', '▨'], builder: ['빌더 젤', '♒'], drops: ['물방울 젤', '♧'], foilPress: ['포일 전사', '◩'], french: ['프렌치 가이드', '◡'], sugar: ['슈가 파우더', '⁘'], magnet: ['캣아이 자석', '∿'], flash: ['반사광 플래시', '☼']
};
const magnetNames = ['일자', '이중선', '에스 곡선', '하트', '소용돌이', '벨벳'];
const paintSettings = { size: 1, opacity: .85, bottle: -1, page: 0, magnet: 0, wide: .65, resinDepth: 1.65, resinWidth: .18, resinTint: false, puffDepth: 1.9, puffWidth: .10, bottleInk: null };
const lens = { scale: 1, x: 0, y: 0 };
const paintCache = new WeakMap(), materialMotion = new WeakMap();
const broadWidths = [.30, .50, .80];
const specialWidths = {
    penInk: [.10, .22, .45], crayon: [.10, .22, .45], pen: [.015, .035, .065],
    erase: [.22, .40, .75], cotton: [.22, .40, .75], air: [.30, .45, .75]
};
function brushWidths(k) { return specialWidths[k] || broadWidths; }
function brushIndex(k) {
    const i = specialWidths[k] ? paintSettings[k + 'Size'] : paintSettings.size;
    return brushWidths(k)[i] === undefined ? 1 : i;
}
function colorPuff(){return tool==='color' && !!paintSettings.puff && paintSettings.bottle<0;}
function brushWidth(k = tool) {
    // 12/12 아스트라: 도트펜 지름은 붓과 같은 막대에서 별도로 기억한다.
    if(k==='partErase')k='cotton';
    if(k==='color' && colorPuff())return paintSettings.puffWidth;
    if(k==='resin')return paintSettings.resinWidth;
    if(k==='dot')return paintSettings.dotWidth || .034;
    if ((category === 0 || category === 8) && lacquerTool() && !specialWidths[k]) return paintSettings.wide || .65; /* 11/26 사용자: 붓 굵기 조절기 */ return brushWidths(k)[brushIndex(k)]; }
function seeded(seed) { return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; }
function dab(c, x, y, r, color) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = color; c.fill(); }
function ribbon(c, points, width, color) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++)
        c.lineTo(...points[i]);
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = color;
    c.lineWidth = width;
    if (points.length === 1)
        dab(c, ...points[0], width / 2, color);
    else
        c.stroke();
}
function bareShare(n) {
    let total = 0, bare = 0;
    for (let j = 0; j < GH; j += 2) for (let i = 0; i < GW; i += 2) if (contains(n, (i + .5) / GW - .5, (j + .5) / GH - .5)) { total++; if (n.a[j * GW + i] <= .3) bare++; }
    return total ? bare / total : 0;
}
function softRibbon(c, pts, full, ink) { // 11/25 사용자: 칼로 자른 듯한 가장자리 별로 → 살짝 번지게
    const base = c.globalAlpha;
    for (const [wide, a] of [[1.085, .07], [1.07, .09], [1.055, .12], [1.04, .16], [1.025, .22], [1.01, .3], [.995, .42], [.975, .6], [.95, 1]]) { c.globalAlpha = base * a; ribbon(c, pts, full * wide, ink); }
    c.globalAlpha = base;
}
function shadeHex(hex, t) { // t>0 흰색 쪽, t<0 검은색 쪽
    const v = parseInt(String(hex).slice(1, 7), 16);
    if (isNaN(v)) return hex;
    const ch = [v >> 16, v >> 8 & 255, v & 255].map(x => Math.round(t > 0 ? x + (255 - x) * t : x * (1 + t)));
    return '#' + ch.map(x => x.toString(16).padStart(2, '0')).join('');
}
let jellyScratch = null;
function jellyRibbon(c, pts, r, col, layers = 1, cured = true) { // 12/12 "더 똑같이": 투명 하트·젤리 리본처럼 속이 비치는 입체 젤(가장자리만 진하고 가운데는 맑게)
    const full = r * (pts.length === 1 ? 1.3 : 2) * (cured ? 1 : 1.05), base = c.globalAlpha, h = .55 + .45 * layers, at = (dx, dy) => pts.map(([x, y]) => [x + dx * full, y + dy * full]);
    c.globalAlpha = base * Math.min(.3, .1 + .05 * layers); ribbon(c, at(.08 * h, .16 * h), full * 1.06, '#4a1830');
    const src = c.canvas, o = jellyScratch ||= document.createElement('canvas');
    if (o.width !== src.width || o.height !== src.height) { o.width = src.width; o.height = src.height; }
    const g = o.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, o.width, o.height); g.setTransform(c.getTransform());
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (let i = layers; i >= 1; i--) ribbon(g, at(.035 * i, .06 * i), full, shadeHex(col, -.42));
    ribbon(g, pts, full, shadeHex(col, -.26));
    g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .82; ribbon(g, at(-.02, -.03), full * .7, '#000');
    g.globalCompositeOperation = 'source-over';
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = base * .5; c.drawImage(o, 0, 0); c.restore();
    c.globalAlpha = base * .2; ribbon(c, pts, full * .9, col);
    c.globalAlpha = base * .2; ribbon(c, at(.06, .1), full * .36, shadeHex(col, -.35));
    c.globalAlpha = base * .95; ribbon(c, at(-.18, -.24), full * .17, '#ffffff');
    c.globalAlpha = base * .5; ribbon(c, at(.2, .22), full * .08, '#ffffff');
    c.globalAlpha = base;
    if (pts.length > 2) for (let i = 3; i < pts.length; i += 9) dab(c, pts[i][0] - full * .2, pts[i][1] - full * .26, full * .08, '#ffffff');
    else dab(c, pts[0][0] - full * .2, pts[0][1] - full * .24, full * .1, '#ffffff');
}
function softDot(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + '00');
    dab(c, x, y, r, g);
}
const flakeSheets=new Map();
function flake(c,x,y,r,kind,i,col) {
    const key=kind+col, cell=48;
    let sheet=flakeSheets.get(key);
    if(!sheet){
        sheet=surface(cell*8,cell*2);
        const g=sheet.getContext('2d');
        const lemon=col.toLowerCase()==='#fff09d';
        // 11/26 사용자: 병마다 반짝이 색이 다 똑같아 보였어요(6개 중 5개가 늘 같은 크림·연보라·하늘색) → 고른 색의 밝고 어두운 조각으로
        const mixTo=(t,a)=>'#'+[1,3,5].map(i=>Math.round(parseInt(col.slice(i,i+2),16)*(1-a)+t*a).toString(16).padStart(2,'0')).join('');
        const palette=lemon?['#c98a1e','#fff7b0','#ffd342','#ffe783','#e9b43a','#fffbe0']:
            [mixTo(255,.45),col,mixTo(255,.8),mixTo(0,.22),col,mixTo(255,.25)];
        const [cr,cg,cb]=[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)/255),cmx=Math.max(cr,cg,cb),cd=cmx-Math.min(cr,cg,cb);
        const hue=cd?Math.round(60*(cmx===cr?((cg-cb)/cd+6)%6:cmx===cg?(cb-cr)/cd+2:(cr-cg)/cd+4)):45;
        for(let j=0;j<16;j++){
            g.save();g.translate((j%8+.5)*cell,(Math.floor(j/8)+.5)*cell);
            g.rotate(kind>=4?Math.sin(j*4)*.62:j*2.4);
            g.scale(.78+.21*Math.sin(j*1.7),1);
            g.beginPath();
            if(kind===5){
                g.moveTo(0,16);g.bezierCurveTo(-28,-2,-13,-24,0,-10);
                g.bezierCurveTo(13,-24,28,-2,0,16);
            }else{
                const sides=kind===4?10:kind===3?4:6;
                for(let a=0;a<sides;a++){
                    const radius=kind===4&&a%2?7:17, angle=a*2*Math.PI/sides-Math.PI/2;
                    g.lineTo(radius*Math.cos(angle),radius*Math.sin(angle));
                }
            }
            g.closePath();
            const metal=g.createLinearGradient(-10,-15,10,16);
            const tone=kind===2?'hsl('+((hue+(j*47)%140-70+360)%360)+' 83% 67%)':palette[j%6]; // 홀로그램도 병 색 근처 무지개로
            metal.addColorStop(0,'#fff9e5');metal.addColorStop(.42,tone);
            metal.addColorStop(.46,j%3?'#fff1d6':tone);metal.addColorStop(1,tone);
            g.fillStyle=metal;g.fill();g.lineWidth=1;
            g.strokeStyle='#ffffff70';g.stroke();g.restore();
        }
        if(flakeSheets.size>=80)flakeSheets.delete(flakeSheets.keys().next().value);
        flakeSheets.set(key,sheet);
    }
    const j=i&15;
    c.drawImage(sheet,j%8*cell,Math.floor(j/8)*cell,cell,cell,x-r*1.4,y-r*1.4,r*2.8,r*2.8);
}
function crossGlint(c,x,y,r){
    c.beginPath();
    for(let i=0;i<8;i++){
        const a=i*Math.PI/4, size=i%2?r*.18:r;
        c.lineTo(x+size*.78*Math.cos(a),y+size*Math.sin(a));
    }
    c.closePath();c.fillStyle='#fffced';c.fill();
}
// Only surface flakes move. The seeded lower layers are baked into the paint tile.
const glintCache=new WeakMap(), reflectiveTaps=new WeakMap();
function tapReflective(n,q){
    if(contains(n,q.x,q.y)&&n.paint?.some(s=>s.k==='glitter'&&s.kind===3))
        reflectiveTaps.set(n,performance.now());
}
function surfaceGlints(n){
    const strokes=n.paint||[],last=strokes.at(-1);
    let cache=glintCache.get(n);
    if(cache&&cache.last===last&&cache.count===strokes.length)return cache.points;
    const points=[];
    for(let i=strokes.length-1;i>=0&&points.length<48;i--){
        const s=strokes[i];
        if(!['glitter','gradient','encase'].includes(s.k))break;
        if(s.pearlDust)continue;
        const random=seeded(s.seed),count=Math.min(12,2+Math.ceil(s.pts.length/4));
        for(let j=0;j<count;j++){
            const [x,y]=s.pts[Math.floor(random()*s.pts.length)],angle=random()*6.283,d=random()*s.r*.82;
            points.push({x:x+Math.cos(angle)*d,y:y+Math.sin(angle)*d/s.aspect,
                aspect:s.aspect,kind:s.kind,col:s.col,depth:random(),spin:random()*6.283});
        }
    }
    glintCache.set(n,{last,count:strokes.length,points});return points;
}
function movingGlitter(c,n,tilt,time=0){
    for(const p of surfaceGlints(n)){
        const angle=tilt+.29*Math.sin(time+p.spin),wave=(1+Math.sin(time*2+p.spin+tilt*2))*.5;
        const x=p.x+angle*p.depth*.021;
        c.save();c.translate(x,p.y+angle*p.depth*.005);c.scale(1,1/p.aspect);
        c.globalAlpha=wave**5*.96;
        crossGlint(c,0,0,.009+.026*wave*p.depth);
        c.restore();
    }
}
function bead(c, x, y, r, col) {
    const g = c.createRadialGradient(x - r * .38, y - r * .49, 0, x, y, r);
    for (const [v, k] of [[0, '#fffdf8'], [.19, '#ffffffb8'], [.33, col + '4d'], [.75, col + '88'], [.88, '#9f628b88'], [1, '#fff7e9cd']])
        g.addColorStop(v, k);
    dab(c, x + r * .055, y + r * .1, r, '#824d692f');
    dab(c, x, y, r, g);
}
function lacquerTracks(c,pts,r,col,load,progress){
    const [x,y]=pts[0];
    if(progress<1){
        const bead=c.createRadialGradient(x-r*.06,y-r*.08,0,x,y,r*.22);
        bead.addColorStop(0,'#fff5ed6b');bead.addColorStop(.32,col+'80');bead.addColorStop(1,col+'00');
        dab(c,x,y,r*.22,bead);
    }
    // 11/25: 붓 가장자리 선과 붓결 선은 기스처럼 보여서 뺐어요
}
// One bit per sample in each 16x16 tile. Keep the union of flake faces
// below 55%, independently of stroke order batching and animation frames.
function copyBudget(source){
    return new Map(Array.from(source,([key,b])=>[key,{bits:b.bits.slice(),area:b.area,dust:b.dust}]));
}
function budgetTile(budget,x,y){
    const key=(y+1024)*2048+x;
    let tile=budget.get(key);
    if(!tile){tile={bits:new Uint16Array(16),area:0,dust:0};budget.set(key,tile);}
    return tile;
}
const faceMasks=new Map();
function flakeFace(kind,variant){
    const key=kind*16+variant;
    if(!faceMasks.has(key)){
        const tile=surface(32,32),g=tile.getContext('2d');
        flake(g,16,16,16/1.4,kind,variant,'#ffffff');
        faceMasks.set(key,g.getImageData(0,0,32,32).data);
    }
    return faceMasks.get(key);
}
function reserveFace(budget,x,y,r,kind,variant,aspect){
    const resolution=192, rx=r*1.4*resolution,ry=rx/aspect;
    const cx=x*resolution,cy=y/aspect*resolution;
    const mask=flakeFace(kind,variant),edits=[];
    let last,tile,added;
    for(let ty=Math.floor((cy-ry)/16);ty<=Math.floor((cy+ry)/16);ty++){
        for(let tx=Math.floor((cx-rx)/16);tx<=Math.floor((cx+rx)/16);tx++){
            tile=budgetTile(budget,tx,ty);added=0;last=edits.length;
            for(let j=0;j<16;j++){
                const v=Math.floor(((ty*16+j+.5-cy)/ry+1)*16);
                if(v<0||v>=32)continue;
                let bits=0;
                for(let i=0;i<16;i++){
                    const u=Math.floor(((tx*16+i+.5-cx)/rx+1)*16);
                    if(u<0||u>=32||mask[(v*32+u)*4+3]<64||tile.bits[j]&(1<<i))continue;
                    bits|=1<<i;added++;
                }
                if(bits)edits.push([tile,j,bits]);
            }
            if(tile.area+added>140)return false;
            if(edits.length>last)edits.push([tile,-1,added]);
        }
    }
    if(!edits.length)return false;
    for(const [t,j,b] of edits){if(j<0)t.area+=b;else t.bits[j]|=b;}
    return true;
}
// Append the newly sampled portion while dragging. Replaying a saved stroke uses
// the same per-sample seed and spacing independent of the animation frame rate.
function drawBudgetedFlake(c,budget,x,y,r,s,kind,variant,hero){
    if(kind>=0&&reserveFace(budget,x,y,r,kind,variant&15,s.aspect)){
        flake(c,x,y,r,kind,variant,s.col);
        if(hero)crossGlint(c,x,y,.011+.0005*(variant&15));
    }else{
        const tile=budgetTile(budget,Math.floor(x*12),Math.floor(y/s.aspect*12));
        if(tile.dust>=64)return; // 자잘한 반짝이(11/25): 한 칸에 이만큼까지
        tile.dust++;
        flake(c,x,y,Math.min(r,.0086),0,variant,s.col);
        if(hero&&kind<0&&s.kind===0)crossGlint(c,x,y,.009+.0004*(variant&15));
    }
}
function scatterGlitter(c,s,run,budget){
    c.save();
    if(s.base&&run.next<s.pts.length){c.globalCompositeOperation='destination-over';c.globalAlpha=1;{const line=s.pts.map(([x,v])=>[x,v*s.aspect]);for(const [wide,a] of [[.95,1],[.975,.5],[1,.3],[1.03,.16],[1.06,.08]]){c.globalAlpha=a;ribbon(c,line,s.r*2*wide,s.col);}}c.globalCompositeOperation='source-over';}
    c.globalAlpha=s.alpha;
    for(;run.next<s.pts.length;run.next++){
        const j=run.next,[x,v]=s.pts[j],y=v*s.aspect;
        if(run.last&&Math.hypot(x-run.last[0],y-run.last[1])<.036)continue;
        run.last=[x,y];
        const random=seeded((s.seed^Math.imul(j+1,2654435761))>>>0);
        // 12/12 아스트라: 펄은 작은 은백색 입자와 드문 반짝임만 얹는다.
        if(s.pearlDust){
            for(let i=0;i<Math.max(3,Math.round(s.r*(s.fineGrain?(s.rubyDust?28:46):46)));i++){
                const a=random()*Math.PI*2,d=Math.sqrt(random())*s.r;
                const px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;
                const bright=random(),r=(bright>.94?.0058:.0018+random()*.0023)*(s.fineGrain?(s.rubyDust?.79:.92):1);
                const area=budgetTile(budget,Math.floor(px*12),Math.floor(py/s.aspect*12));
                if(area.dust>=(s.fineGrain?(s.rubyDust?6:8):s.rubyDust?17:11))continue;
                area.dust++;
                c.globalAlpha=.20+bright*.58;
                if(s.rubyDust){
                    c.globalAlpha=.48+bright*.49;
                    dab(c,px,py,r*1.15,bright>.94?'#fff4dd':bright>.69?'#ef8382':'#bd2339');
                    if(bright>.991)crossGlint(c,px,py,.011);
                }else dab(c,px,py,r,bright>.52?'#fffdf7':'#e9dddd');
            }
            continue;
        }
        const count=s.kind===0?64:52;
        for(let i=0;i<count;i++){
            const a=random()*Math.PI*2,d=Math.sqrt(random())*s.r;
            const X=x+Math.cos(a)*d,Y=y+Math.sin(a)*d;
            const face=s.kind>0&&i%6===0,hero=i===0&&j%5===0;
            const size=face?[.008,.0135,.0125,.0125,.0155,.0145][s.kind]:.003+Math.pow(random(),2)*.0075;
            const r=Math.min(.014,size*(.72+random()*.5));
            c.globalAlpha=face?1:i%3?.95:.7;
            const variant=Math.floor(random()*16);
            drawBudgetedFlake(c,budget,X,Y,r,s,face?s.kind:-1,variant,hero);
        }
    }
    c.restore();
}
function renderStroke(c, s, progress = 1, budget) {
    if(ResinBrush.raised(s)){ResinBrush.draw(c,s);return;}
    if(s.k==='glitter'){scatterGlitter(c,s,{next:0},budget||new Map());return;}
    const h = s.aspect, pts = s.pts.map(([x, y]) => [x, y * h]), r = s.r, col = s.col, rand = seeded(s.seed), k = s.k;
    c.save();
    c.globalAlpha = s.alpha;
    if (k === 'erase')
        c.globalCompositeOperation = 'destination-out';
    const smooth = ['lacquer', 'penInk', 'jelly', 'erase', 'builder', 'marble', 'mirror', 'velvet', 'crackle', 'sugar'];
    if (smooth.includes(k)) {
        let ink = col;
        if (k === 'mirror') {
            ink = c.createLinearGradient(-.5, -h / 2, .5, h / 2);
            for (const [v, a] of [[0, '#765f85'], [.28, '#f4d6ed'], [.46, '#fff'], [.49, '#8b7c9b'], [.57, '#4f415d'], [.75, '#ead1e5'], [1, '#867f95']])
                ink.addColorStop(v, a);
        }
        if (k === 'mirror')
            c.globalAlpha *= .22 + .78 * Math.min(1, pts.length / 12);
        if(k==='lacquer' && s.material && !s.puff){
            // 12/14 아스트라: 크림색은 첫 겹만 살짝 비치고 덧칠하면 바탕을 덮는다.
            if(s.material.texture==='cream')c.globalAlpha=Math.min(c.globalAlpha,.94);
            ribbon(c,pts,r*(pts.length===1?.56:2),col);c.restore();return;
        }
        if(k==='lacquer' && s.load<=1)c.globalAlpha*=.62;
        if (k === 'lacquer' && s.puff) jellyRibbon(c, pts, r, col, s.puff, !!s.cured);
        else if(k==='erase'&&s.soft)softRibbon(c,pts,r*2,ink);
        else if (k === 'lacquer' && s.alpha > .9) { // 매니큐어는 가장자리가 살짝 번지듯 부드럽게(계단·칼선 없이)
            softRibbon(c, pts, r * (pts.length === 1 ? .56 : 2), ink);
        } else ribbon(c, pts, r * (k==='lacquer'&&pts.length===1?.56:2), ink);
        if(k==='lacquer')lacquerTracks(c,pts,r,col,s.load??4,progress);
        if (k === 'builder') {
            ribbon(c, pts.map(([x, y]) => [x - r * .19, y - r * .26]), r * .43, '#fff6');
        }
    }
    if (k === 'crayon') {
        c.save();
        c.globalAlpha *= .62;
        ribbon(c, pts, r * 1.72, col);
        c.restore();
    }
    if (k === 'spongeInk') {
        c.save();
        c.globalAlpha *= .5;
        ribbon(c, pts, r * 1.35, col);
        c.restore();
    }
    if (k === 'marble') {
        for (let i = 0; i < 4; i++)
            ribbon(c, pts.map(([x, y], j) => [x + Math.sin(j * .22 + i) * r * .6, y + i * r * .17]), .003 + i * .001, i % 2 ? '#fff7ed' : col);
    }
    const single = ['bloom', 'aura', 'drops', 'french'].includes(k);
    let last = null;
    for (let j = 0; j < pts.length; j++) {
        const [x, y] = pts[j];
        if (last && Math.hypot(x - last[0], y - last[1]) < (single ? .20 : .022))
            continue;
        last = [x, y];
        if (k === 'air' || k === 'aura')
            softDot(c, x, y, k === 'air' ? r * 1.4 : r * 3, col + (k === 'air' ? '55' : 'd9'));
        if (k === 'gradient' && j % 2 === 0)
            softDot(c, x, y, r * 1.5, col + Math.round(24 + 66 * Math.max(0, Math.min(1, .5 - y / h))).toString(16).padStart(2, '0'));
        if (k === 'bloom') {
            for (let ring = 4; ring > 0; ring--) {
                const radius = r * (.38 + ring * .37) * (.6 + .4 * progress);
                c.beginPath();
                for (let a = 0; a <= 48; a++) {
                    const t = a * Math.PI / 24, l = radius * (1 + .085 * Math.sin(5 * t + s.seed) + .05 * Math.cos(3 * t + j));
                    c.lineTo(x + l * Math.cos(t), y + l * Math.sin(t));
                }
                c.closePath();
                c.fillStyle = col + (ring % 2 ? '55' : '28');
                c.fill();
                c.lineWidth = .004;
                c.strokeStyle = col + '70';
                c.stroke();
            }
        }
        if (k === 'drops')
            bead(c, x, y, r * .78, col);
        if (k === 'french') {
            c.save();
            c.beginPath();
            c.moveTo(-.55, -h * .55);
            c.lineTo(.55, -h * .55);
            c.lineTo(.55, y - .21 * h);
            c.quadraticCurveTo(0, y + .14 * h, -.55, y - .21 * h);
            c.closePath();
            c.fillStyle = col;
            c.fill();
            c.restore();
            break;
        }
        if (k === 'crackle' && progress > .18) {
            for (let z = 0; z < 3; z++) {
                const a = rand() * 6, X = x + Math.cos(a) * r * .7, Y = y + Math.sin(a) * r * .7;
                ribbon(c, [[X, Y], [X + .018, Y - .012], [X + .013, Y - .027], [X + .027, Y - .039]], .003, '#724f67bb');
            }
        }
        const texture = ['crayon', 'spongeInk', 'sugar', 'velvet', 'gradient', 'encase', 'foilPress'];
        if (!texture.includes(k))
            continue;
        const count = k === 'gradient' ? Math.round(4 + 26 * (.5 - y / h) ** 2) : k === 'foilPress' ? 5 : k === 'velvet' ? 36 : 21;
        for (let i = 0; i < count; i++) {
            const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * r, X = x + Math.cos(a) * d, Y = y + Math.sin(a) * d;
            if (k === 'gradient' || k === 'encase' || k === 'foilPress') {
                const kind = k === 'gradient' ? Math.max(0, s.kind) : k === 'foilPress' ? 1 : 2;
                const large=i%8===0, size=large?[.013,.055,.034,.034,.055,.052][kind]:.002+rand()*.009;
                const radius=size*(.58+rand()*.72);
                drawBudgetedFlake(c,budget||=new Map(),X,Y,radius,s,large?kind:-1,j*19+i,large&&i===0&&j%4===0);

            }
            else if (k === 'sugar')
                bead(c, X, Y, .002 + rand() * .005, col);
            else if (k === 'velvet')
                ribbon(c, [[X, Y], [X + .003, Y - .007]], .0015, '#ffeedc6b');
            else
                dab(c, X, Y, (k === 'crayon' ? .006 : .017) * (.4 + rand()), col + (k === 'crayon' ? 'e6' : 'b8'));
        }
    }
    c.restore();
}
function strokeOnTile(g, tile, s, tilt = 0, progress = 1, budget) {
    g.save();
    g.translate(tile.width / 2, tile.height / 2);
    g.scale(tile.width, tile.height / s.aspect);
    if (s.k === 'encase')
        g.translate(tilt * .025, tilt * .007);
    if(s.k==='erase'&&budget){
        for(const [px,py] of s.pts){
            const rx=s.r,ry=rx/s.aspect;
            for(let y=Math.floor((py-ry)*12);y<=Math.floor((py+ry)*12);y++)
                for(let x=Math.floor((px-rx)*12);x<=Math.floor((px+rx)*12);x++){
                    const tile=budget.get((y+1024)*2048+x);
                    if(!tile)continue;
                    for(let j=0;j<16;j++)for(let i=0;i<16;i++){
                        if(!(tile.bits[j]&(1<<i)))continue;
                        const dx=(x*16+i+.5)/192-px,dy=((y*16+j+.5)/192-py)*s.aspect;
                        if(dx*dx+dy*dy<rx*rx){tile.bits[j]&=~(1<<i);tile.area--;}
                    }
                    if(!tile.area)tile.dust=0;
                }
        }
    }
    renderStroke(g, s, progress,budget);
    g.restore();
}
// 11/25: 칠한 순서대로 쌓여요. 무늬·도장·도안·선보다 나중에 칠한 붓질은 그 위에 보여요(구간마다 그림 한 장씩)
let lacquerMask=null,liveTile = null, liveOwner = null; // 칠하는 중 그림은 한 번에 하나라 한 장만 써요(메모리)
function liveFor(cache) {
    if (!liveTile || liveTile.width !== cache.tile.width || liveTile.height !== cache.tile.height) liveTile = surface(cache.tile.width, cache.tile.height);
    if (liveOwner !== cache) { if (liveOwner) liveOwner.run = null; liveOwner = cache; }
    return liveTile;
}
const topAt = n => (n.paint || []).length;
function paintLayer(n, tilt, current, from = 0, to = (n.paint || []).length) {
    const strokes = n.paint || [], open = to >= strokes.length, aspect = strokes[0]?.aspect || current?.aspect || 1.8;
    const motion = materialMotion.get(n), age = motion ? performance.now() - motion.start : Infinity;
    const drying = open && strokes.length > from && !reducedMotion.matches && age < 800 && motion.stroke === strokes.at(-1) && ['bloom', 'crackle'].includes(motion.kind);
    const count = strokes.length - (drying ? 1 : 0), bucket = n.encased ? Math.round(tilt * 16) : 0;
    let caches = paintCache.get(n);
    if (!caches) paintCache.set(n, caches = new Map());
    let cache = caches.get(from);
    if (!cache || cache.count > count || cache.aspect !== aspect || cache.bucket !== bucket || cache.to !== to && cache.count > Math.min(cache.to, to)) {
        // Keep the first closed intervals hot and reuse the last buffer for overflow.
        if(!cache && caches.size>=8){
            const spill=[...caches.keys()].at(-1);
            cache=caches.get(spill);caches.delete(spill);
        }
        const tile = cache?.aspect === aspect ? cache.tile : surface(760, Math.round(760 * aspect));
        tile.getContext('2d').clearRect(0, 0, tile.width, tile.height);
        cache = { tile, count: from, aspect, bucket, budget: new Map() };
        caches.set(from, cache);
    }
    cache.to = to;
    const g = cache.tile.getContext('2d');
    for (; cache.count < count; cache.count++)
        if (cache.count < to || strokes[cache.count].k === 'erase')
            strokeOnTile(g, cache.tile, strokes[cache.count], bucket / 16,1,cache.budget);
    if(current?.k==='lacquer' && current.material && !current.puff && !drying){
        const tile=liveFor(cache);
        if(cache.run?.stroke!==current){
            cache.run={stroke:current,next:0};
            if(!lacquerMask || lacquerMask.width!==tile.width || lacquerMask.height!==tile.height)
                lacquerMask=surface(tile.width,tile.height);
            const g=lacquerMask.getContext('2d');g.setTransform(1,0,0,1,0,0);
            g.clearRect(0,0,tile.width,tile.height);
        }
        const run=cache.run,len=current.pts.length;
        if(run.next!==len){
            const mask=lacquerMask.getContext('2d');
            mask.setTransform(tile.width,0,0,tile.height/current.aspect,tile.width/2,tile.height/2);
            const points=current.pts.slice(Math.max(0,run.next-1)).map(([x,y])=>[x,y*current.aspect]);
            ribbon(mask,points,current.r*(len===1?.56:2),current.col);
            run.next=len;
            const g=tile.getContext('2d');
            g.clearRect(0,0,tile.width,tile.height);g.drawImage(cache.tile,0,0);
            g.globalAlpha=current.material.texture==='cream'?Math.min(.94,current.alpha):current.alpha;
            g.drawImage(lacquerMask,0,0);g.globalAlpha=1;
        }
        return tile;
    }
    if(current?.k==='glitter'&&!drying){
        if(liveOwner!==cache||cache.run?.stroke!==current){
            const tile=liveFor(cache);
            const ctx=tile.getContext('2d');
            ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,tile.width,tile.height);
            ctx.drawImage(cache.tile,0,0);
            cache.run={stroke:current,next:0,budget:copyBudget(cache.budget)};
        }
        const ctx=liveTile.getContext('2d');
        ctx.save();ctx.translate(liveTile.width/2,liveTile.height/2);
        ctx.scale(liveTile.width,liveTile.height/current.aspect);
        scatterGlitter(ctx,current,cache.run,cache.run.budget);ctx.restore();return liveTile;
    }
    if (!current && !drying)
        return cache.tile;
    const live = liveFor(cache), ctx = live.getContext('2d');
    ctx.clearRect(0, 0, live.width, live.height);
    ctx.drawImage(cache.tile, 0, 0);
    if (drying)
        strokeOnTile(ctx, live, motion.stroke, tilt, Math.min(1,age / 800));
    if (current)
        strokeOnTile(ctx, live, current, tilt, current.k==='lacquer'?0:Math.min(1, .24 + (performance.now() - active.start) / 800),['gradient','encase','foilPress','glitter','erase'].includes(current.k)?copyBudget(cache.budget):undefined);
    return live;
}
function drawLayers(c, n, tilt, pieces, widthToHeight) {
    const strokes = n.paint || [], total = strokes.length, current = typeof active !== 'undefined' && active?.drawing === n ? active.stroke : null;
    const lay = pieces.map(p => ({ ...p, at: Math.min(p.at ?? total, total) })).sort((a, b) => a.at - b.at || a.z - b.z);
    let from = 0, after = null;
    const stretch = (a, b) => {
        const live = b >= total && lay.every(l => l.at <= a) || current?.k === 'erase' ? current : null;
        if (b > a || live) c.drawImage(paintLayer(n, tilt, live, a, b), -.5, -.5, 1, 1);
    };
    // Flatten closed paint-and-dot intervals in their original compositing order.
    if(lay.length>7 && lay.every(l=>l.z===3) && current?.k!=='erase' && !['crackle','bloom'].includes(materialMotion.get(n)?.kind)){
        const end=lay.at(-1).at;
        const lastErase=strokes.findLastIndex(s=>s.k==='erase');
        const bucket=n.encased?Math.round(tilt*16):0;
        let caches=paintCache.get(n);
        if(!caches)paintCache.set(n,caches=new Map());
        let prefix=caches.dotPrefix;
        if(!prefix || prefix.marks!==n.marks || prefix.length!==n.marks.length || prefix.end!==end ||
           prefix.lastErase!==lastErase || prefix.bucket!==bucket || prefix.ratio!==widthToHeight){
            const aspect=strokes[0]?.aspect||1.8;
            const tile=prefix?.tile||surface(760,Math.round(760*aspect)),g=tile.getContext('2d');
            g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,tile.width,tile.height);
            g.setTransform(tile.width,0,0,tile.height,tile.width/2,tile.height/2);
            for(const l of lay){
                if(l.at>from)g.drawImage(paintLayer(n,tilt,null,from,l.at),-.5,-.5,1,1);
                l.draw(g);from=l.at;
            }
            for(const key of caches.keys())if(key<end)caches.delete(key);
            prefix=caches.dotPrefix={tile,marks:n.marks,length:n.marks.length,end,lastErase,bucket,ratio:widthToHeight};
        }
        c.drawImage(prefix.tile,-.5,-.5,1,1);from=end;
        stretch(from,total);drawAtelier(c,n,tilt);return;
    }
    for (const l of lay) {
        if (l.at > from) { stretch(from, l.at); from = l.at; }
        after?.(); after = l.after || null;
        l.draw();
    }
    stretch(from, total);
    after?.();
    drawAtelier(c, n, tilt);
}
function drawAtelier(c, n, tilt) {
    const strokes = n.paint || [], current = typeof active !== 'undefined' && active?.drawing === n ? active.stroke : null;
    if(c.canvas!==plateLayer || !MicroParts.exposed(n))MicroParts.glints(c,n,tilt);
    if (current) {
        if (current.k === 'french' || current.k === 'foilPress') {
            const [x, y] = current.pts.at(-1);
            c.fillStyle = current.k === 'french' ? '#e7abc7bb' : '#e5b482aa';
            c.beginPath();
            c.moveTo(x - .15, y);
            c.quadraticCurveTo(x, y + .045, x + .15, y);
            c.lineTo(x + .17, y + .075);
            c.quadraticCurveTo(x, y + .12, x - .15, y + .065);
            c.fill();
        }
        if (['lacquer', 'jelly', 'builder', 'glitter'].includes(current.k)) {
            const tail = current.pts.slice(-5).map(([x, y]) => [x - current.r * .35, y * current.aspect - current.r * .35]);
            c.save();
            c.scale(1, 1 / current.aspect);
            ribbon(c, tail, current.r * .15, '#fff7');
            c.restore();
        }
    }
    if (n.pole) {
        const { x, y, shape, angle } = n.pole, attract = materialMotion.get(n), lag = attract?.kind === 'attract' ? Math.exp(-(performance.now() - attract.start) / 120) : 0;
        c.save();
        c.translate(x + tilt * .022 + (attract?.dx || 0) * lag, y + (attract?.dy || 0) * lag);
        c.scale(1, .58);
        c.rotate(angle);
        const rnd = seeded(95);
        for (let j = 0; j < 460; j++) {
            const t = rnd() * 2 - 1, b = (rnd() + rnd() + rnd() - 1.5) * .052;
            let X = t, Y = b;
            if (shape === 1)
                Y += j % 2 ? .085 : -.085;
            if (shape === 2)
                Y += Math.sin(t * 6) * .13;
            if (shape === 3) {
                X = .26 * Math.sin(t * Math.PI) ** 3;
                Y = -.017 * (13 * Math.cos(t * Math.PI) - 5 * Math.cos(2 * t * Math.PI) - 2 * Math.cos(3 * t * Math.PI) - Math.cos(4 * t * Math.PI)) + b;
            }
            if (shape === 4) {
                X = Math.cos(t * 8) * (t + 1) * .19;
                Y = Math.sin(t * 8) * (t + 1) * .19 + b;
            }
            if (shape === 5)
                Y = b * 4 + .07 * Math.sin(t * 5);
            dab(c, X, Y, .002 + rnd() * .006, j % 3 ? '#fff2d2ab' : '#ffd1ebae');
        }
        c.restore();
    }
    const motion = materialMotion.get(n), age = motion ? performance.now() - motion.start : Infinity;
    const flashAge=Math.min(motion?.kind==='flash'?age:Infinity,performance.now()-(reflectiveTaps.get(n)??-Infinity));
    if (flashAge < 500) {
        c.save();
        c.globalAlpha = (1 - flashAge / 500);
        c.fillStyle = '#fff9e930';
        c.fillRect(-.5, -.5, 1, 1);
        for (const s of strokes.filter(s => s.k === 'glitter' && s.kind === 3)) {
            const random = seeded(s.seed);
            for (const [x, y] of s.pts) {
                const X = x + (random() - .5) * s.r, Y = y + (random() - .5) * s.r / s.aspect;
                softDot(c, X, Y, .024, '#fffdec');
                c.fillStyle = '#fff';
                c.fillRect(X - .014, Y, .028, .002);
                c.fillRect(X, Y - .01, .003, .02);
            }
        }
        c.restore();
    }
    if (motion?.kind === 'peeling' && age < 430) {
        const u = age / 430, [x, y] = motion.end;
        c.save();
        c.globalAlpha = 1 - u;
        c.translate(x + u * .23, y - u * .18);
        c.rotate(u * .8);
        c.fillStyle = '#eed4bdbd';
        c.beginPath();
        c.moveTo(-.13, 0);
        c.quadraticCurveTo(0, -u * .14, .15, -.03);
        c.lineTo(.14, .026);
        c.quadraticCurveTo(0, .06 - u * .14, -.13, .05);
        c.fill();
        c.restore();
    }
    if (n.encased) {
        c.save();
        c.translate(tilt * .022, 0);
        c.strokeStyle = '#fff9';
        c.lineWidth = .009;
        c.beginPath();
        c.ellipse(-.3, -.12, .036, .20, .16, 0, 7);
        c.stroke();
        c.restore();
    }
}
function pullWetInk(n, q, last, radius) {
    let changed = false;
    for (const stroke of n.paint || []) {
        if((stroke.k==='resin'||stroke.puff)&&stroke.cured)continue;
        for (const p of stroke.pts) {
            const distance = Math.hypot(p[0] - q.x, (p[1] - q.y) * stroke.aspect);
            if (distance >= radius)
                continue;
            const weight = (1 - distance / radius) * .78;
            p[0] += (q.x - last.x) * weight;
            p[1] += (q.y - last.y) * weight;
            changed = true;
        }
    }
    if (changed){ResinBrush.invalidate();paintCache.delete(n);glintCache.delete(n);}
}
function brushMaterial(){
    const selected=paintSettings.custom;
    if(selected?.hex===colors[ci])return selected;
    const sheer=1-sheerOpacity(ci);
    return MyPolish.material({hex:colors[ci],texture:sheer?'sheer':'cream',sheer,height:sheer?.22:.38});
}
function atelierMark(n, q, last, first) {
    let k = tool === 'partErase' || (tool === 'cotton' && n.paint?.length) ? 'erase' : tool === 'color' ? (paintSettings.bottle >= 0 ? 'glitter' : 'lacquer') : tool;
    if (k === 'pagePlace' || k === 'pageFill') {
        if (!active || k === 'pagePlace' && !contains(n, q.x, q.y))
            return true;
        if (k === 'pagePlace') {
            if (first) {
                n.page = { id: paintSettings.page, x: q.x, y: q.y, size: .78, aspect: localAspect(), inks: [], at: topAt(n) };
                audio('tick');
            }
            return true;
        }
        if (first) active.pagePen = !fillPage(n, q); // 그림 밖에서 시작하면 펜으로 그려요
        else if (!active.pagePen) fillPage(n, q);
        if (!active.pagePen)
            return true;
        k = 'penInk';
    }
    if (!media[k] && k !== 'glitter')
        return false;
    if (tool === 'glitter')
        return false;
    if (!active)
        return true;
    if (k === 'flash') {
        if (first) {
            materialMotion.set(n, { kind: 'flash', start: performance.now() });
            audio('fxFlash');
        }
        return true;
    }
    if (Math.abs(q.x) > .7 || Math.abs(q.y) > .65)
        return true;
    if (k === 'magnet') {
        const old = n.pole;
        n.pole = { x: q.x, y: q.y, shape: paintSettings.magnet, angle: first ? (n.pole?.angle || 0) : Math.atan2((q.y - last.y) * localAspect(), q.x - last.x) };
        materialMotion.set(n, { kind: 'attract', start: performance.now(), dx: (old?.x ?? q.x + .12) - q.x, dy: (old?.y ?? q.y + .06) - q.y });
        if (first)
            audio('fxmagnet' + paintSettings.magnet);
        return true;
    }
    if (k === 'blend') {
        smear(n, q.x, q.y, q.x - last.x, q.y - last.y);
        if (!first)
            pullWetInk(n, q, last, .19);
        if (first)
            audio('fxblend');
        dirty(n);
        return true;
    }
    let s = active.stroke;
    if (!s) {
        if(tool==='color' && active.id!==undefined){
            if(!nailContact(q,index))return true;
            remember();
        }
        const aspect = localAspect(), size = brushWidth(tool === 'pageFill' ? 'penInk' : tool) / 2;
        s = active.stroke = { k, col: colors[ci], kind: Math.floor(paintSettings.bottle / 4), aspect, r: k === 'air' ? size / 1.4 : k === 'marble' ? .035 : size, alpha: k === 'erase' ? 1 : k === 'jelly' ? .46 : k === 'lacquer' ? (finishIndex === 1 ? .27 : 1) : paintSettings.opacity, seed: Math.floor(Math.random() * 65000), pts: [] };
        // 12/12 아스트라: 새 시럽은 반투명으로, 새 미세 펄은 은빛 가루로 저장한다.
        if(k==='lacquer' && sheerOpacity(ci)<1 && !paintSettings.puff)s.alpha=sheerOpacity(ci);
        if(k==='lacquer'&&category===0&&!paintSettings.puff){
            s.material=brushMaterial();
            s.materialSlot=PhotoFinish.slot(n,s.material);
            s.coats=1+Math.round(2*s.material.height);
            s.alpha=1-.8*s.material.sheer;
        }
        if(k==='glitter' && s.kind===0){
            s.pearlDust=true;
            // 12/12 아스트라: 새 루비 펄 붓질에만 붉은 박편과 작은 흰 섬광을 저장한다.
            if(['석류 루비','가넷 시럽'].includes(colorNames[ci]))s.rubyDust=true;
            // 12/12 아스트라: 고운 유리 미분은 새 병으로 찍은 붓질에만 밀도를 저장한다.
            if(['유리 로즈','가넷 시럽'].includes(colorNames[ci]))s.fineGrain=true;
        }
        if(k==='resin'||colorPuff()){
            s.depth=(k==='resin'?paintSettings.resinDepth:paintSettings.puffDepth)/3;
            if(k==='resin')s.tinted=paintSettings.resinTint;
            else if(paintSettings.puff===2)s.tinted=!selectedGelPot()?.clear;
            s.cured=false;
            active.resinBase=ResinBrush.support(n,s.aspect);
        }
        if(k==='lacquer')s.load=paintSettings.load??4;
        if(k==='lacquer'&&paintSettings.puff){s.puff=1;if(paintSettings.puff===2)s.jelly=1;} // 입체 젤: 1층부터, 굳은 젤 위를 지나면 그 위로 한 층씩(최대 4층)
        if(k==='glitter'&&!n.pattern&&!n.stamp&&(!s.pearlDust||n.color<0||n.color===ci)&&bareShare(n)>.06)s.base=true; // 안 칠해진 자리가 남아 있으면 그 자리엔 바탕색부터
        active.drawing = n;
        if(tool==='partErase')s.soft=true;
        else if (k !== 'lacquer' && k !== 'glitter' && k !== 'resin') audio('fx' + k);
    }
    const prev = s.pts[s.pts.length - 1];
    if (prev && Math.hypot(q.x - prev[0], (q.y - prev[1]) * s.aspect) < .009)
        return true;
    if(active.resinBase){
        const height=active.resinBase(q.x,q.y);
        if(height)(s.support ||= [])[s.pts.length]=height;
    }
    if (k === 'lacquer' || k === 'glitter' || k === 'resin') audio('wet');
    s.pts.push([+q.x.toFixed(4), +q.y.toFixed(4)]);
    if (k === 'marble' && !first) {
        smear(n, q.x, q.y, q.x - last.x, q.y - last.y);
        pullWetInk(n, q, last, .11);
    }
    if (k === 'erase') {
        active.eraserTool=tool;
        if (deposit(n, q.x, q.y, 'cotton', ci, coat))
            eraseInk(n, q.x, q.y);
    }
    if ((k === 'lacquer' && !s.puff) || k === 'glitter') {
        if (deposit(n, q.x, q.y, 'color', ci, coat)) {
            delete n.old;
            n.wet = true;
            applyPolish(n);
        }
    }
    if (k === 'velvet') {
        n.finish = 'matte';
        deposit(n, q.x, q.y, 'matte', ci, coat);
    }
    if (k === 'encase')
        n.encased = true;
    if (k === 'builder' || k === 'bloom' || k === 'drops' || k === 'jelly') {
        n.wet = true;
        deposit(n, q.x, q.y, 'base', ci, coat);
    }
    dirty(n);
    return true;
}
function needsLamp(s){return (s.puff||s.k==='resin')&&!s.cured;}
function finishAtelier() {
    const n = active?.drawing, s = active?.stroke;
    if (!n || !s?.pts.length)
        return;
    (n.paint ||= []).push(s);
    if (needsLamp(s) && typeof syncCureBtn === 'function') syncCureBtn();
    if (s.k === 'french' || s.k === 'foilPress') {
        materialMotion.set(n, { kind: 'peeling', start: performance.now(), end: s.pts.at(-1) });
        audio('peel');
    }
    if (['bloom','crackle','lacquer'].includes(s.k))
        materialMotion.set(n, { kind: s.k, start: performance.now(), stroke: s });
    if (s.k === 'glitter' && s.kind === 3 && s.pts.length < 3)
        materialMotion.set(n, { kind: 'flash', start: performance.now() });
    if (s.k === 'lacquer' || s.k === 'glitter') {
        let total = 0, covered = 0;
        for (let j = 0; j < GH; j += 2)
            for (let i = 0; i < GW; i += 2)
                if (contains(n, (i + .5) / GW - .5, (j + .5) / GH - .5)) {
                    total++;
                    if (n.a[j * GW + i] > .35)
                        covered++;
                }
        if (covered / total > .90 && !n.covered) {
            n.covered = true;
            react(n, 'shine');
            audio('ding');
            finishSparkle(n);
        }
    }
}
function pageIcon(i) {
    const tile = surface(72, 72), c = tile.getContext('2d');
    c.translate(36, 36);
    c.scale(72, 72);
    drawPage(c, { id: i, x: 0, y: 0, size: .97, aspect: 1, inks: [] });
    return tile;
}
const pageIcons = coloringPages.map((_, i) => pageIcon(i));
function atelierControls(row, palette, selectTool) {
    function shelf(title, keys) {
        const r = row(title, 'atelier-shelf');
        for (const k of keys) {
            const [name] = media[k];
            const b = button(r, name, '', tool === k, () => selectTool(k), 'material-key m-' + k);
            if(specialtyHeads[k]&&!['crayon','aura','crackle','velvet','blend','marble'].includes(k))b.innerHTML=potHTML(k);else b.append(materialIcon(k));
        }
    }
    function sizes(r) {
        const widths = brushWidths(tool);
        const buttons = widths.map((width,i)=>({width,i})).sort((a,b)=>a.width-b.width).map(({width,i}) => button(r, '붓 너비 ' + Math.round(width * 100) + '%',
            '<i class="size-dot" style="width:' + (9 + width * 38) + 'px"></i>', brushIndex(tool) === i,
            () => { paintSettings[specialWidths[tool] ? tool + 'Size' : 'size'] = i; update(); }, 'mini brush-size'));
        r.prepend(...buttons);

    }
    if(category===0||category===8){ // 병만 보여요(아래 색 줄·붓 크기 줄 뺌, 붓은 손톱 폭 65%)
        return;
    }
    if (category === 1 || category === 4 || category === 5 && ['pen','cotton'].includes(tool))
        sizes(document.querySelector('.chips') || document.querySelector('.settings'));
    if (category === 6) {
        shelf('채색 도구', ['penInk', 'crayon', 'air', 'spongeInk', 'erase', 'blend']);
        palette();
        const settings = row('채색 설정','settings');
        sizes(settings);
        const opacity = document.createElement('input');
        opacity.type = 'range';
        opacity.min = .1;
        opacity.max = 1;
        opacity.step = .05;
        opacity.value = paintSettings.opacity;
        opacity.ariaLabel = t('채색 불투명도');
        opacity.oninput = () => paintSettings.opacity = +opacity.value;
        settings.append(opacity);
    }
    if (category === 7) {
        shelf('아트 기법', Object.keys(media).slice(Object.keys(media).indexOf('gradient')).filter(k => k !== 'flash'));
        const r = row('기법 조절', 'settings');
        if (tool === 'magnet')
            magnetNames.forEach((v, i) => button(r, v + ' 자석', ['╱', '∥', '∿', '♡', '◎', '░'][i], paintSettings.magnet === i, () => { paintSettings.magnet = i; update(); }, 'mini'));
        else
            sizes(r);
        button(r, '무늬 도장', photo(asset('prop27')), tool === 'stamp', stampPlate, 'mini');
        palette();
    }
}
function paintingLayout(on) {
    // 11/25: 칠하거나 놓을 때마다 서랍이 접혔다 펴지며 배경이 움찔해서, 화면을 그대로 둬요
}
function macroFrame() {
    const {w,h}=active?.frameSize || {w:W,h:H};
    const top=Math.min(h*.25,58*uiScale());
    return {w,h,centerY:(h+top)/2,top};
}
// Use the same stage rectangle for the drawn hand, mounted tips and hit testing.
function zoomPlateSize(aspect,aligning=false) {
    const frame=macroFrame(),side=innerWidth>innerHeight;
    const lane=side?frame.w*.17+10:0;
    const room=side?frame.w-lane:frame.h-frame.top;
    // 11/26 사용자 '네일 너무 큰 것 같아': 확대했을 때 손톱이 화면보다 넓게 꽉 차던 것을 줄였어요(가로 74% → 52%, 길이 94% → 72%). 더 크게 보고 싶으면 두 손가락으로 벌리면 돼요
    const lengthLimit=room*(aligning?.59:.72);
    const target=side?Math.min(frame.h*.62,frame.h-frame.top-6):frame.w*.52;
    // 12/5 아이패드 "확대하면 눌려": 길이를 자르면서 폭은 그대로 둬서 손톱이 납작해졌어요. 비율은 그대로, 길면 폭을 줄여요
    const w=Math.min(target,lengthLimit/aspect);
    const h=w*aspect;
    return {w:w*lens.scale,h:h*lens.scale,
        x:lane+(frame.w-lane)*(side&&aligning?.61:.5)+lens.x,
        y:frame.centerY+(!side&&aligning?frame.h*.08:0)+lens.y};
}
function resetLens() { Object.assign(lens, { scale: 1, x: 0, y: 0 }); }
function setupMacroGestures() {
    const points = new Map();
    let start = null, blocked = false, eraseTap = null;
    function startWipe(e,pos){
        const tap=eraseTap;
        if(!tap||tap.id!==e.pointerId||Math.hypot(pos.x-tap.pos.x,pos.y-tap.pos.y)<=8)return;
        eraseTap=null;
        if(!zoomed||tool!=='partErase'||tap.n!==set[index]||cureUntil||active)return;
        const n=tap.n;
        const painted=n.paint?.length||n.pattern||n.stamp||n.marks.length||[n.a,n.fx,n.height,n.top].some(map=>map.some(Boolean));
        if(!painted)return;
        // 12/14 아스트라: 문지르기 시작할 때만 솜 획과 실행 취소를 만든다.
        const q=local(tap.pos);
        remember();active={id:tap.id,origin:q,last:q,start:performance.now()};
        cursor=tap.pos;lastMoveTime=performance.now();mark(tap.n,q,q,true);
    }
    function pair() { const [a, b] = points.values(); return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }; }
    cv.addEventListener('pointerdown', e => {
        if (!zoomed || cureUntil || chosen && ['gem', 'sticker'].includes(tool))
            return;
        points.set(e.pointerId, position(e));
        if (points.size === 2) {
            eraseTap=null;
            if (active) {
                const prior = tool==='color' && !active.stroke || tool==='stones' && !active.addedStone ? null : undos.pop();
                if (prior?.[1])
                    set[index] = prior[1];
                active = cursor = null;
                paintingLayout(false);
            }
            start = { ...pair(), ...{ scale: lens.scale, ox: lens.x, oy: lens.y } };
            blocked = true;
            cv.setPointerCapture(e.pointerId);
            e.stopImmediatePropagation();
            requestDraw();
        }else if(tool==='partErase'&&!blocked){
            eraseTap={id:e.pointerId,n:set[index],pos:position(e)};
            cv.setPointerCapture(e.pointerId);e.stopImmediatePropagation();
        }
    }, true);
    cv.addEventListener('pointermove', e => {
        if (!points.has(e.pointerId))
            return;
        const pos=position(e);points.set(e.pointerId,pos);
        if(eraseTap)startWipe(e,pos);
        if (!blocked)
            return;
        e.stopImmediatePropagation();
        if (points.size !== 2)
            return;
        const p = pair(), scale = Math.max(1, Math.min(5, start.scale * p.d / start.d)) /* 12/12 미세하게 그리기: 최대 확대 3 → 5배 */, z = scale / start.scale;
        function offset(mid, old, center, pan, extent) { const bound = (scale - 1) * extent * .5; return Math.max(-bound, Math.min(bound, mid - center - (old - center - pan) * z)); }
        lens.x = offset(p.x, start.x, W * .5, start.ox, W);
        lens.y = offset(p.y, start.y, H * .5, start.oy, H);
        lens.scale = scale;
        requestDraw();
    }, true);
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
        cv.addEventListener(type, e => { if (!points.delete(e.pointerId))
            return;
            if(eraseTap&&type==='pointerup')startWipe(e,position(e));
            if(eraseTap?.id===e.pointerId){
                const tap=eraseTap,pos=position(e);eraseTap=null;
                if(type==='pointerup'&&tool==='partErase'&&tap.n===set[index]&&Math.hypot(pos.x-tap.pos.x,pos.y-tap.pos.y)<=8)
                    erasePartAt(tap.n,local(pos));
                e.stopImmediatePropagation();return;
            }
            if (blocked) {
            e.stopImmediatePropagation();
            if (!points.size) {
                start = null;
                blocked = false;
            }
        } }, true);
}
const materialIcons = new Map();
function materialIcon(k) {
    const tile = surface(72, 82), g = tile.getContext('2d');
    if (materialIcons.has(k)) {
        g.drawImage(materialIcons.get(k), 0, 0);
        return tile;
    }
    const pics = { penInk: bottlePath('liner_pen'), erase: bottlePath('cotton_stick'), blend: bottlePath('sponge_tip'), marble: bottlePath('dotting_pen'), magnet: 'art/tool-12.webp', spongeInk: bottlePath('sponge_tip'), flash: 'art/detail-15.webp' };
    if (pics[k]) {
        const img = new Image();
        img.alt = '';
        img.src = pics[k];
        return img;
    }
    g.translate(36, 40);
    g.scale(51, 48);
    g.beginPath();
    g.moveTo(0, -.73);
    g.bezierCurveTo(.46, -.71, .48, -.09, .42, .5);
    g.bezierCurveTo(.39, .82, -.39, .82, -.42, .5);
    g.bezierCurveTo(-.48, -.09, -.46, -.71, 0, -.73);
    g.closePath();
    g.strokeStyle = '#d39eaf';
    g.lineWidth = .025;
    g.stroke();
    g.clip();
    const grad = g.createLinearGradient(-.5, 0, .5, .1);
    grad.addColorStop(0, '#a87b91');
    grad.addColorStop(.24, '#f9dce0');
    grad.addColorStop(.7, '#dfacc8');
    grad.addColorStop(1, '#c98a9f');
    g.fillStyle = grad;
    g.fillRect(-.5, -1, 1, 2);
    const pts = Array.from({ length: 50 }, (_, i) => [.19 * Math.sin(i * .105), -.33 + i * .013]);
    const s = { k, pts, aspect: 1.5, r: .13, col: ['mirror', 'foilPress', 'gradient'].includes(k) ? '#e9ba70' : ['bloom', 'drops', 'builder'].includes(k) ? '#a075bc' : '#cd668b', kind: 2, alpha: .96, seed: 26 };
    renderStroke(g, s);
    g.strokeStyle = '#fff9';
    g.lineWidth = .03;
    g.beginPath();
    g.moveTo(-.34, -.19);
    g.quadraticCurveTo(-.34, -.55, -.17, -.63);
    g.stroke();
    materialIcons.set(k, tile);
    return tile;
}
