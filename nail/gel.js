function imageEl(url) {
    let im = new Image();
    im.alt = '';
    im.src = url;
    return im;
}
// Nail-local coordinates use the nail width and length as separate units.
const colors = ['#f05a8c', '#ffa9bb', '#e0203f', '#8a1f63', '#ff8764', '#f2b22e', '#6ecfa4', '#5fb9ee', '#6f7fe6', '#b67fe0', '#e8c09a', '#3d3247'];
const colorNames = ['딸기 시럽', '복숭아', '체리', '자두', '살구', '꿀빛', '민트', '소다', '블루베리', '라일락', '밀크티', '흑진주'];
colors.push(...["#fff2da", "#fae6e2", "#deb4a9", "#ba917a", "#95766d", "#ffd4e5", "#e48da6", "#ff61ad", "#c52f82", "#ff495c", "#ce252b", "#a62342", "#701d37", "#481b30", "#fff09d", "#ffd338", "#ff912b", "#c35936", "#dceba6", "#b7f2dc", "#9ac835", "#258a73", "#205943", "#c4e7fd", "#229bac", "#3359b6", "#21345b", "#ece0fa", "#c8abe5", "#9262ba", "#693e91", "#fcfcf6", "#b9bcc4", "#737683", "#875544", "#201d22"]);
colorNames.push(...["오트 크림", "밀크 베일", "누드 로즈", "아몬드", "토프", "발레 핑크", "장미", "버블검", "푸시아", "석류", "스칼렛", "크랜베리", "버건디", "블랙체리", "레몬 크림", "해바라기", "귤", "테라코타", "피스타치오", "아이스 민트", "라임", "비취", "숲", "안개 하늘", "청록", "코발트", "네이비", "라벤더 밀크", "등나무", "제비꽃", "포도", "백설", "실버 그레이", "슬레이트", "코코아", "잉크 블랙"]);
const polishFamilies = [[12, 13, 14, 10, 15, 16], [17, 1, 18, 0, 19, 20], [21, 2, 22, 23, 24, 25], [26, 27, 5, 4, 28, 29], [30, 31, 6, 32, 33, 34], [35, 7, 36, 8, 37, 38], [39, 40, 9, 41, 42, 3], [43, 44, 45, 46, 11, 47]];
const fingers = ['소지', '약지', '중지', '검지', '엄지'];
// Storage order is little through thumb. Screens follow the drawing from left to right.
const displaySlots = [4,3,2,1,0];
const handUnit = 333 / 1024;
const handBox = [0,0,333,1536*handUnit];
const handPlates = [[820.732608, 375.097365, 61.470208, 119.742142, 2], [673.8313, 178.664941, 71.815326, 134.8256, 0], [520.818009, 88.768946, 77.93217, 140.111282, 1], [350.469221, 167.747295, 73.19387, 134.571158, 1], [127.986576, 658.0786, 77.978178, 149.700341, -18]];
const nailsAt = handPlates.map(([x,y,w,h,a]) => [x*handUnit,y*handUnit,w*handUnit,h*handUnit,a*Math.PI/180]);
const profileSteps=256;
const plateProfiles=handContours.map(points=>{
    const top=[],bottom=[];
    for(let i=0;i<=profileSteps;i++){
        const x=-.5*Math.cos(Math.PI*i/profileSteps);
        const hits=[];
        for(let k=0;k<points.length;k++){
            const [ax,ay]=points[k],[bx,by]=points[(k+1)%points.length];
            if(ax!==bx && x>=Math.min(ax,bx) && x<=Math.max(ax,bx))
                hits.push(ay+(by-ay)*(x-ax)/(bx-ax));
        }
        if(!hits.length)hits.push(points.reduce((p,q)=>Math.abs(q[0]-x)<Math.abs(p[0]-x)?q:p)[1]);
        top.push(Math.min(...hits));bottom.push(Math.max(...hits));
    }
    return [top,bottom];
});
const GW = 56, GH = 96, NN = GW * GH, fields = ['height', 'r', 'g', 'b', 'a', 'fx', 'top'];
const rgb = colors.map(s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)));
const gems = Array.from({ length: 12 }, (_, i) => {
    let im = new Image();
    im.src = 'art/charm-' + i + '.webp';
    return im;
});
function surface(w, h) {
    let c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
}
function fresh(_, finger = 2) {
    let n = {
        finger, wear: new Float32Array(41), buff: new Float32Array(24 * 36),
        soaked: 0, tags: [true, true, true], dust: [], dirt: 1, drops: [],
        shape: 1, oval: true,
        file: 0,
        push: 0,
        wet: false,
        finish: '',
        oil: 0,
        effect: '',
        angle: -.6,
        mx: 0,
        my: 0,
        mag: 0,
        color: -1,
        coat: 1,
        items: [],
        marks: [],
        settle: 0,
        grains: null,
        pull: 0
    };
    for (const k of fields)
        n[k] = new Float32Array(NN);
    return n;
}
function clone(n) {
    let c = { ...n, grains: n.grains?.slice() || null };
    for (let k of [...fields, "wear", "buff", "tags"])
        c[k] = n[k].slice();
    for (let k of ['items', 'marks', 'dust', 'drops'])
        c[k] = n[k].map(o => ({ ...o }));
    for (const key of ['old','ext','page','paint','pole'])
        if (n[key]) c[key] = JSON.parse(JSON.stringify(n[key]));
    return c;
}
const capRoot = x => Math.sqrt(Math.max(0, 1 - (x / .5) ** 2));
function tracedEdge(x,n,side) {
    const samples=plateProfiles[n.finger][side];
    const t=Math.acos(Math.max(-1,Math.min(1,-2*x)))*profileSteps/Math.PI;
    const i=Math.min(profileSteps-1,Math.floor(t));
    return samples[i]+(samples[i+1]-samples[i])*(t-i);
}
function baseEdge(x,n){return n.tip?silhouette(x,n):tracedEdge(x,n,0);}
function edgeAt(x, n) {
    const k=Math.min(40,Math.max(0,(x+.5)*40)),i=Math.floor(k),t=k-i,u=1-t;
    // A cubic B-spline blends adjacent file contacts without overshooting their depths.
    const wear=(u**3*n.wear[Math.max(0,i-1)]+(3*t**3-6*t*t+4)*n.wear[i]+
        (1+3*t+3*t*t-3*t**3)*n.wear[Math.min(40,i+1)]+t**3*n.wear[Math.min(40,i+2)])/6;
    const edge=baseEdge(x,n)+wear;
    return n.tip&&wear>0?Math.min(rootEdge(x,n),edge):edge;
}
function rootEdge(x,n){
    if(n.tip)return tipRoot(x,n);
    const y=tracedEdge(x,n,1);
    return n.ext?.stage>=2?.5+(y-.5)/(1+[.10,.23,.37][n.ext.length]):y;
}
const rootColumns=plateProfiles.map((_,finger)=>Array.from({length:GW},(_,i)=>rootEdge((i+.5)/GW-.5,{finger})));
const naturalPaths=handContours.map(points=>{
    const path=new Path2D();for(const [x,y] of points)path.lineTo(x,y);
    path.closePath();return path;
});
const nailHitContext=surface(1,1).getContext('2d');
const shapedPaths=new WeakMap();
function platePath(n){
    const filed=n.wear.some(Boolean);
    if(!n.tip && !(n.ext?.stage>=2) && !filed)return naturalPaths[n.finger];
    const key=[n.finger,n.tip?.shape,n.tip?.length,n.ext?.stage,n.ext?.length,filed?n.wear.join(','):''].join('/');
    let saved=shapedPaths.get(n);
    if(saved?.key!==key){
        const path=new Path2D();tracePlate(path,n);
        saved={path,key};shapedPaths.set(n,saved);
    }
    return saved.path;
}
function contains(n,x,y){
    return Math.abs(x)<=.5 && Math.abs(y)<=.56 && nailHitContext.isPointInPath(platePath(n),x,y);
}
function tracePlate(c,n,width=1,lip=0){
    if(!n.tip){
        const points=handContours[n.finger],shaped=n.ext?.stage>=2||n.wear.some(Boolean);
        for(let i=0;i<points.length;i++){
            const [x,y]=points[i];
            let v=y;
            if(shaped){
                const top=tracedEdge(x,n,0),root=tracedEdge(x,n,1);
                const fraction=Math.min(1,Math.max(0,(y-top)/Math.max(.00001,root-top)));
                if(n.ext?.stage>=2){
                    // Lengthen only the free edge. In hand space every point below
                    // the shoulder stays on the original fold, including the lunula.
                    const extra=[.10,.23,.37][n.ext.length];
                    const crown=Math.min(1,Math.max(0,(-.22-y)/.28));
                    v=.5+(y-.5-extra*crown)/(1+extra);
                    v=Math.max(v,Math.min(edgeAt(x,n),rootEdge(x,n)));
                }else v=y+(edgeAt(x,n)-top)*(1-fraction);
            }
            if(i===0)c.moveTo(x*width,v*(1+2*lip));
            else c.lineTo(x*width,v*(1+2*lip));
        }
        c.closePath();return;
    }
    for (let i = 0; i <= 256; i++) {
        let x = -.5 * Math.cos(Math.PI * i / 256);
        c.lineTo(x*width, edgeAt(x,n)-lip);
    }
    for (let i = 256; i >= 0; i--) {
        let x = -.5 * Math.cos(Math.PI * i / 256);
        c.lineTo(x*width, rootEdge(x,n)+lip);
    }
    c.closePath();
}
function outline(c,n){
    c.beginPath();
    tracePlate(c,n);
}
// Keep vector ink editable. Each existing layer owns its swab contacts so later ink
// can cover the erased area. Contacts are quantized to bound the size of saved layers.
function eraseInk(n,x,y){
    const r=brushWidth(active?.eraserTool||'cotton')/2, ry=r/localAspect();
    const col=Math.round((x+1)*32),row=Math.round((y+1)*48),cell=row*65+col;
    function wipe(layer){
        if(!layer || layer.swab?.some(v=>Array.isArray(v)&&v[0]===cell&&v[1]>=r&&v[2]>=ry))return layer;
        return {...layer,swab:[...(layer.swab||[]),[cell,r,ry]]};
    }
    if(n.pattern){n.pattern=wipe(n.pattern);if(n.pattern.under)n.pattern={...n.pattern,under:n.pattern.under.map(wipe)};}
    if(n.stamp)n.stamp=wipe(n.stamp);
    // 11/25: 선은 지운 자리만큼 잘라 내요(선마다 지운 자국을 쌓으면 저장이 몇백만 자로 불어나요)
    const kept=[];let changed=false;
    for(const m of n.marks){
        const ex=m.dot?m.x:m.ex,ey=m.dot?m.y:m.ey,pad=m.size;
        if(x<Math.min(m.x,ex)-r-pad || x>Math.max(m.x,ex)+r+pad || y<Math.min(m.y,ey)-ry-pad || y>Math.max(m.y,ey)+ry+pad){kept.push(m);continue;}
        if(m.dot){
            if(((m.x-x)/r)**2+((m.y-y)/ry)**2<1 || (m.swab?.length||0)>=24){changed=true;continue;}
            const dot=wipe(m);if(dot!==m)changed=true;kept.push(dot);continue;
        }
        const rx=r+m.size*.5,rv=ry+m.size*.5,ax=(m.x-x)/rx,ay=(m.y-y)/rv,dx=(ex-m.x)/rx,dy=(ey-m.y)/rv;
        const A=dx*dx+dy*dy,C=ax*ax+ay*ay-1,half=ax*dx+ay*dy;
        if(A<1e-9){if(C<0)changed=true;else kept.push(m);continue;}
        const D=half*half-A*C;
        if(D<=0){kept.push(m);continue;}
        const t0=(-half-Math.sqrt(D))/A,t1=(-half+Math.sqrt(D))/A;
        if(t1<=0 || t0>=1){kept.push(m);continue;}
        changed=true;
        const at=u=>[inkRound(m.x+(ex-m.x)*u),inkRound(m.y+(ey-m.y)*u)];
        if(t0>.02){const [px,py]=at(t0);kept.push({...m,ex:px,ey:py});}
        if(t1<.98){const [px,py]=at(t1);kept.push({...m,x:px,y:py});}
    }
    if(changed)n.marks=kept;
}
function inkRound(v){return Math.round(v*1e4)/1e4;}
function clipSwab(c,layer){
    for(const entry of layer.swab){
        const [cell,r,ry]=Array.isArray(entry)?entry:[entry,.24,.144];
        c.beginPath();c.rect(-2,-2,4,4);
        c.moveTo(cell%65/32-1+r,Math.floor(cell/65)/48-1);
        c.ellipse(cell%65/32-1,Math.floor(cell/65)/48-1,r,ry,0,0,2*Math.PI);
        c.clip('evenodd');
    }
}
function deposit(n, x, y, tool, ci, coat) {
    const widthTool=tool==='cotton' ? active?.eraserTool || tool : tool;
    const firstBead=tool==='color' && active?.stroke?.k==='lacquer' && active.stroke.pts.length===1;
    let rad=tool==='oil' ? .25 : brushWidth(widthTool)/2*(firstBead?.28:1);
    const vector = tool === 'color' && ['lacquer','glitter'].includes(active?.stroke?.k);
    if (vector) rad *= .84; // 또렷한 붓 자국 안쪽에만 칠해서 네모난 칸이 삐져나오지 않게
    const ry = rad / localAspect();
    const full = !vector && rad === .5;
    if(full && Math.abs(x)<.5)x=0;
    let col = rgb[ci], touched = false;
    const firstRow=Math.max(0,Math.floor((y+.5-ry)*GH)),lastRow=Math.min(GH,Math.ceil((y+.5+ry)*GH));
    for(let i=Math.max(0,Math.floor((x+.5-rad)*GW));i<Math.min(GW,(x+.5+rad)*GW);i++){
        const xx=(i+.5)/GW-.5,edge=edgeAt(xx,n),root=rootEdge(xx,n),dx=Math.abs(xx-x)/rad;
        for(let j=firstRow;j<lastRow;j++){
            const yy=(j+.5)/GH-.5;
            if(yy<edge || yy>root)continue;
            const dy=Math.abs(yy-y)/ry;
            let q=full ? 1-Math.max(dx**12,dy**4) : vector ? 1-dx*dx-dy*dy : 1-dx**4-dy**4;
            if (q <= 0)
                continue;
            // At a sidewall or crown, carry a little wet pigment into the last covered cell.
            if(tool==='color'){
                const wall=Math.min(.5-Math.abs(xx),(yy-edge)*1.65,(root-yy)*1.65);
                q=Math.min(1,q*(1+.65*Math.max(0,1-wall/.045)));
            }
            q=Math.min(1,.65+q);
            let k = j * GW + i, d = q * .22;
            if (tool === 'color' && active?.stroke?.k === 'glitter' && (n.a[k] > .3 || n.pattern || n.stamp)) { touched = true; continue; } // 칠한 위에는 반짝이만 얹어요
            touched = true;
            if (tool === 'cotton') {
                for (const field of fields) n[field][k] = 0;
                continue;
            }
            if (tool === 'color') {
                const a=n.a[k];
                // 글리터 병도 다른 색 위에 바르면 그 색으로 바뀌어요(반씩 섞이면 회색으로 탁해져요). 같은 색이면 천천히 진해져요
                const same=Math.abs(n.r[k]-col[0])+Math.abs(n.g[k]-col[1])+Math.abs(n.b[k]-col[2])<36;
                const suspension=active?.stroke?.k==='glitter'?(same||a<.02?(1-a)**2:1.25):1;
                let mix = suspension*q * (.53 + coat * .13) * ((active?.stroke?.load??4)<=1?.24:1), add = (1 - a) * mix, weight = a * (1 - mix);
                n.r[k] = (n.r[k] * weight + col[0] * mix) / (weight + mix || 1);
                n.g[k] = (n.g[k] * weight + col[1] * mix) / (weight + mix || 1);
                n.b[k] = (n.b[k] * weight + col[2] * mix) / (weight + mix || 1);
                n.a[k] = Math.max(a, Math.min([0, .85, .94, 1][coat], a + add));
            }
            if (tool === 'gloss' || tool === 'matte')
                n.top[k] += ((tool === 'gloss' ? 1 : -1) - n.top[k]) * Math.min(1, d * 2.8);
            if (['chrome', 'aurora', 'glitter'].includes(tool))
                n.fx[k] = Math.min(1, n.fx[k] + d);
            else
                n.height[k] = Math.min(1.8, n.height[k] + d * (.77 + .45 * Math.max(0,yy+.1)));
        }
    }
    if (!touched) return false;
    n.settle = 12;
    if (tool === 'color' && !(active?.stroke?.k === 'glitter' && n.color >= 0))
        n.color = ci;
    return true;
}
function level(n) {
    if (!n.settle)
        return;
    let a = n.height, b = a.slice();
    const edge=Array.from({length:GW},(_,i)=>edgeAt((i+.5)/GW-.5,n)),root=n.tip||n.ext?.stage>=2?Array.from({length:GW},(_,i)=>rootEdge((i+.5)/GW-.5,n)):rootColumns[n.finger];
    for (let y = 1; y < GH - 1; y++)
        for (let x = 1; x < GW - 1; x++) {
            let i = y * GW + x;
            if ((y+.5)/GH-.5>=edge[x] && (y+.5)/GH-.5<=root[x])
                a[i] = b[i] * .72 + (b[i - 1] + b[i + 1] + b[i - GW] * 1.12 + b[i + GW] * .88) * .07;
        }
    n.settle--;
}
function smear(n, x, y, dx, dy) {
    const ox = Math.sign(dx), oy = Math.sign(dy);
    if (!ox && !oy)
        return;
    for (const f of ['r', 'g', 'b', 'a', 'height', 'fx']) {
        const a = n[f], b = a.slice();
        for (let j = Math.max(1, Math.floor((y + .32) * GH)); j < Math.min(GH - 1, (y + .68) * GH); j++)
            for (let i = Math.max(1, Math.floor((x + .22) * GW)); i < Math.min(GW - 1, (x + .78) * GW); i++) {
                let k = j * GW + i;
                a[k] = b[k] * .6 + b[k - ox - oy * GW] * .4;
            }
    }
}
// Each flake retains its resting position. Dragging the pole pulls it onto a line or ring.
function initGrains(n) {
    let a = n.grains = new Float32Array(720 * 4);
    let seed = 9743 + n.finger;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 - .5; };
    for (let i = 0; i < a.length; i += 4) {
        a[i] = a[i + 2] = random();
        a[i + 1] = a[i + 3] = random();
    }
}
function pullGrains(n) {
    if (!n.grains)
        initGrains(n);
    const a = n.grains, co = Math.cos(n.angle), si = Math.sin(n.angle);
    for (let i = 0; i < a.length; i += 4) {
        let x = a[i + 2] - n.mx, y = (a[i + 3] - n.my) * 1.7, jitter = Math.sin(31.7 * i) * .034, tx, ty;
        if (n.effect === 'halo') {
            let d = Math.hypot(x, y) || 1;
            tx = n.mx + x / d * (.32 + jitter);
            ty = n.my + y / d * (.32 + jitter) / 1.7;
        }
        else {
            let d = x * co + y * si - jitter;
            tx = a[i + 2] - d * co;
            ty = a[i + 3] - d * si / 1.7;
        }
        a[i] += (tx - a[i]) * .20;
        a[i + 1] += (ty - a[i + 1]) * .20;
    }
    n.pull = Math.max(0, n.pull - 1);
}
const cache = new WeakMap();
function texture(n) {
    let entry = cache.get(n);
    if (!entry) {
        let cv = surface(GW, GH), ctx = cv.getContext('2d');
        entry = { cv, ctx, pix: ctx.createImageData(GW, GH), dirty: true };
        cache.set(n, entry);
    }
    if (!entry.dirty)
        return entry.big;
    let dat = entry.pix.data;
    // Extend the outermost pigment cells up to the continuous traced boundary.
    // Otherwise bilinear sampling mixes the last painted row with transparent skin.
    const path=platePath(n);
    if(entry.path!==path){
        const firstRow=Array.from({length:GW},(_,i)=>Math.ceil((edgeAt((i+.5)/GW-.5,n)+.5)*GH-.5));
        const lastRow=Array.from({length:GW},(_,i)=>Math.floor((rootEdge((i+.5)/GW-.5,n)+.5)*GH-.5));
        const cell=(i,j)=>Math.max(0,Math.min(GH-1,Math.max(firstRow[i],Math.min(lastRow[i],j))))*GW+i;
        entry.cells=new Uint16Array(NN*3);
        for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){
            const k=cell(i,j),row=Math.floor(k/GW),left=Math.max(0,i-1),o=(j*GW+i)*3;
            entry.cells[o]=k;entry.cells[o+1]=cell(left,row);entry.cells[o+2]=cell(left,row-1);
        }
        entry.path=path;
    }
    for (let j = 0; j < GH; j++) {
        let y = (j + .5) / GH - .5;
        for (let i = 0; i < GW; i++) {
            const offset=(j*GW+i)*3,k=entry.cells[offset],o=(j*GW+i)*4,x=(i+.5)/GW-.5;
            let a = n.a[k], h = n.height[k], fx = n.fx[k], curve = Math.sqrt(Math.max(0, 1 - (x / .51) ** 2)), z = Math.min(1, Math.max(Math.min(1,a*1.1), h * .18, fx * .94, n.mag * .68));
            if (z < .005) {
                dat[o + 3] = 0;
                continue;
            }
            const shade=.84+curve*.16+(h-n.height[entry.cells[offset+1]])*.05;
            const ridge=h-n.height[entry.cells[offset+2]];
            const light=Math.max(-4,Math.min(7,ridge*11))+(n.top[k]<0?-n.top[k]*12:n.top[k]*6);
            const coverage=Math.min(1,a*1.53);
            for (let ch = 0; ch < 3; ch++) {
                let base = ch === 0 ? 232 : ch === 1 ? 157 : 164;
                let v = base + ((ch === 0 ? n.r : ch === 1 ? n.g : n.b)[k] - base) * coverage;
                if (n.effect === 'chrome') {
                    let t = .55 + .43 * Math.sin((x * .85 + y * .4 + .4) * 8.7);
                    v = v * (1 - fx * .55 + fx * t * .44) + 122 * t ** 3 * fx;
                }
                if(n.effect==='pearl')v+=(35+30*Math.cos(x*9+y*4))*fx;
                if (n.effect === 'aurora')
                    v += Math.sin(x * 5 + y * 5 + ch * 2) * fx * 28 + fx * 12;
                if (n.mag && (n.effect === 'line' || n.effect === 'halo'))
                    v *= 1 - .1 * n.mag;
                dat[o+ch]=v*shade+light;
            }
            dat[o + 3] = 255 * z * (n.effect==='jelly'?.53:1);
        }
    }
    entry.ctx.putImageData(entry.pix, 0, 0);
    // 칸(56×96)이 보이지 않게 4배로 키우며 부드럽게 섞어요
    const big = entry.big ||= surface(GW * 4, GH * 4), bc = big.getContext('2d');
    bc.clearRect(0, 0, big.width, big.height); bc.imageSmoothingEnabled = true; bc.imageSmoothingQuality = 'high';
    [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].forEach(([ox, oy], i) => { bc.globalAlpha = 1 / (i + 1); bc.drawImage(entry.cv, 0, 0, GW, GH, ox, oy, GW * 4, GH * 4); });
    bc.globalAlpha = 1;
    entry.dirty = false;
    return big;
}
const veilCache=new WeakMap();
function drawEffectVeil(c,n){
    let e=veilCache.get(n);
    if(!e){e={cv:surface(GW,GH)};veilCache.set(n,e);}
    if(e.effect!==n.effect||e.dirty!==false){
        const g=e.cv.getContext('2d'),im=g.createImageData(GW,GH),d=im.data;
        for(let j=0;j<GH;j++)for(let i=0;i<GW;i++){
            const k=j*GW+i,o=k*4,fx=n.fx[k];if(fx<.02)continue;
            const x=(i+.5)/GW-.5,y=(j+.5)/GH-.5;
            if(n.effect==='aurora'){for(let ch=0;ch<3;ch++)d[o+ch]=196+59*Math.sin(x*5+y*5+ch*2);d[o+3]=255*fx*.38;}
            else if(n.effect==='chrome'){const t=.55+.43*Math.sin((x*.85+y*.4+.4)*8.7),v=96+150*t;d[o]=v;d[o+1]=v*.98;d[o+2]=Math.min(255,v*1.03);d[o+3]=255*fx*.55;}
            else{const v=Math.max(0,Math.cos(x*9+y*4));d[o]=255;d[o+1]=248;d[o+2]=252;d[o+3]=255*fx*(.12+.3*v);}
        }
        g.putImageData(im,0,0);e.effect=n.effect;e.dirty=false;
    }
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(e.cv,-.5,-.5,1,1);c.restore();
}
function dirty(n) {
    const veil=veilCache.get(n);if(veil)veil.dirty=true;
    let e = cache.get(n);
    if (e)
        e.dirty = true;
}
// Rasterize the stationary bed and salon window once at the physical plate resolution.
const materialLayers={};
function drawMaterialLayer(c,name,key,map,paint){
    const transform=c.getTransform();
    const width=Math.min(1536,Math.max(1,Math.ceil(Math.hypot(transform.a,transform.b)))),height=Math.min(2048,Math.max(1,Math.ceil(Math.hypot(transform.c,transform.d))));
    let layer=materialLayers[name];
    if(!layer || layer.image.width!==width || layer.image.height!==height){
        layer=materialLayers[name]={image:surface(width,height)};
    }
    if(layer.key!==key || layer.map!==map){
        const g=layer.image.getContext('2d');
        g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,width,height);
        g.setTransform(width,0,0,height,width/2,height/2);
        g.save();paint(g);g.restore();layer.key=key;layer.map=map;
    }
    c.drawImage(layer.image,0,0,width,1,-.5,-.56,1,.061);
    c.drawImage(layer.image,-.5,-.5,1,1);
}
function drawBed(c,n,tone,images){
    const source=images===printGems?printArt['hand'+tone]:handArt[tone];
    const [x,y,w,h,a]=nailsAt[n.finger];
    if(source.naturalWidth){
        c.save();c.scale(1/w,1/h);c.rotate(-a);c.translate(-x,-y);
        c.drawImage(source,...handBox);c.restore();
    }
}
function drawLight(c,n,phase,gloss,standalone){
    if (n.color >= 0) {
        c.globalAlpha = .2;
        c.drawImage(polishMap(n), -.5, -.5, 1, 1);
        c.globalAlpha = 1;
    }
    if(n.color>=0){
        const depth=c.createLinearGradient(0,-.48,0,.5);
        depth.addColorStop(0,'#fff0ff0a');depth.addColorStop(.5,'#a3175611');depth.addColorStop(1,'#ffebed69');
        c.fillStyle=depth;c.fillRect(-.5,-.56,1,1.06);
    }
    let gl = c.createLinearGradient(-.5, -.15, .5, .05);
    gl.addColorStop(0, '#72405528');
    gl.addColorStop(.16, '#ffffff08');
    gl.addColorStop(.27 + phase * .028, '#fff9');
    gl.addColorStop(.34 + phase * .028, '#fff2');
    gl.addColorStop(.62, '#fff0');
    gl.addColorStop(.91, '#ffd9e633');
    gl.addColorStop(1, '#7a41524d');
    c.globalAlpha = gloss * (n.color >= 0 ? .40 : .08); // 11/26 사용자: 빛이 너무 세서 낮춤
    c.fillStyle = gl;
    c.fillRect(-.5, -.56, 1, 1.06);
    c.globalAlpha = 1;
    // Curved window reflection, narrow side light and the soft lower rim.
    c.save();
    c.globalAlpha=(n.finish==='matte'?.08:n.color>=0?.30:n.wet||n.finish?.12:.06);
    c.translate(phase*.012,0);
    c.fillStyle='#fffaf8';
    c.beginPath();c.moveTo(-.35,-.18);
    c.bezierCurveTo(-.345,-.32,-.27,-.414,-.195,-.414);
    c.bezierCurveTo(-.148,-.413,-.172,-.372,-.195,-.333);
    c.bezierCurveTo(-.24,-.25,-.245,-.14,-.29,-.122);
    c.bezierCurveTo(-.334,-.102,-.357,-.123,-.35,-.18);c.fill();
    c.beginPath();c.ellipse(-.337,-.071,.022,.028,.16,0,7);c.fill();
    c.translate(-phase*.012,0);
    const rim=c.createLinearGradient(0,-.38,0,.48);
    rim.addColorStop(0,'#fff2ed00');rim.addColorStop(.65,'#fff2ed30');rim.addColorStop(1,'#fff2ed8c');
    outline(c,n);c.lineWidth=.016;c.strokeStyle='#72405528';c.stroke();
    c.lineWidth=.007;c.strokeStyle=rim;c.stroke();c.restore();
    // Two softbox reflections follow the dome and the free edge.
    if (n.color >= 0 || n.finish || n.wet || standalone) {
        c.save();
        c.globalAlpha = gloss * (n.color >= 0 ? .38 : .14);
        let shine = c.createRadialGradient(0, 0, 0, 0, 0, 1);
        shine.addColorStop(0, '#fffffff0');
        shine.addColorStop(.36, '#ffffff99');
        shine.addColorStop(1, '#fff0');
        c.translate(.16 + phase * .05, -.29);
        c.rotate(.10);
        c.scale(.048, .14);
        c.fillStyle = shine;
        c.fillRect(-1, -1, 2, 2);
        c.restore();
        c.save();
        c.strokeStyle = 'rgba(255,239,243,' + gloss * .20 + ')';
        c.lineWidth = .006;
        outline(c,n);
        c.stroke();
        c.restore();
    }
}
const magnetTiles={line:surface(256,4),halo:surface(512,512)};
for(const [kind,tile] of Object.entries(magnetTiles)){
    const g=tile.getContext('2d');
    const shine=kind==='halo'?g.createRadialGradient(256,256,59,256,256,256):g.createLinearGradient(0,0,256,0);
    shine.addColorStop(0,'#ffe1c300');shine.addColorStop(.32,'#ffcecf30');
    shine.addColorStop(.5,'#ffead599');shine.addColorStop(.68,'#ffcecf30');shine.addColorStop(1,'#ffe1c300');
    g.fillStyle=shine;g.fillRect(0,0,tile.width,tile.height);
}
let mixingTile,wetDisplay,wetPath,wetQuality=1,wetSlow=0;
function displayWetTile(n,target){
    if(!wetDisplay){
        wetDisplay=document.createElement('div');wetDisplay.className='wet-plate';
        plateLayer.before(wetDisplay);
    }
    if(mixingTile.parentNode!==wetDisplay)wetDisplay.replaceChildren(mixingTile);
    const path=platePath(n);
    if(wetPath!==path){
        const vertices=[];
        const point=(x,y)=>vertices.push((50+100*x)+'% '+(50+100*y)+'%');
        tracePlate({moveTo:point,lineTo:point,closePath(){}},n);
        wetDisplay.style.clipPath='polygon('+vertices.join(',')+')';wetPath=path;
    }
    const m=target.getTransform(),w=Math.hypot(m.a,m.b)/ratio,h=Math.hypot(m.c,m.d)/ratio;
    wetDisplay.style.width=w+'px';wetDisplay.style.height=h+'px';
    wetDisplay.style.transform='matrix('+[m.a/(w*ratio),m.b/(w*ratio),m.c/(h*ratio),m.d/(h*ratio),
        (m.e-(m.a+m.c)/2)/ratio,(m.f-(m.b+m.d)/2)/ratio].join(',')+')';
    wetDisplay.hidden=false;
}
function renderNail(c, n, p, phase = 0, standalone = false, images = gems, liveCache=false,tone=look.hand,exportPlate=false) {
    const plate=plateFor(n,p), [cx,cy,w,h,ang]=plate;
    c.save();
    c.translate(cx, cy);
    c.rotate(ang);
    c.scale(w, h);
    c.globalAlpha = 1;
    // Flatten the translucent materials before blending their antialiased edge onto a photo.
    // Raised parts and cuticle oil are drawn separately in the original coordinate system.
    const photo=exportPlate?c:null;
    const desk=liveCache && active?.drawing===n?c:null;
    let left,topEdge;
    if(desk){
        // Mix the wet material at brush-texture resolution. Composite it through
        // the native-resolution outline exactly once, including during a drag.
        // 11/25: 칠하는 동안에도 폰 화면 해상도 그대로(예전 320픽셀이라 흐리고 깨져 보였어요)
        const tm=desk.getTransform(),width=Math.max(320,Math.min(960,Math.round(Math.hypot(tm.a,tm.b)*wetQuality))),height=Math.max(1,Math.round(width*Math.hypot(tm.c,tm.d)/Math.max(1,Math.hypot(tm.a,tm.b))));
        if(!mixingTile||mixingTile.height!==height||mixingTile.width!==width)mixingTile=surface(width,height);
        c=mixingTile.getContext('2d');c.setTransform(1,0,0,1,0,0);
        c.clearRect(0,0,width,height);c.setTransform(width,0,0,height,width/2,height/2);
    }
    if(photo){
        const m=photo.getTransform(),rx=.57*(Math.abs(m.a)+Math.abs(m.c)),ry=.57*(Math.abs(m.b)+Math.abs(m.d));
        left=Math.floor(m.e-rx)-1;topEdge=Math.floor(m.f-ry)-1;
        const tile=surface(Math.ceil(2*rx)+4,Math.ceil(2*ry)+4);
        c=tile.getContext('2d');c.setTransform(m.a,m.b,m.c,m.d,m.e-left,m.f-topEdge);
    }
    c.save();
    if(!desk){outline(c,n);c.clip();}
    if(n.tip){if(!p.front)glassBed(c,n);}
    else if(standalone || n.ext?.stage>=2)drawBed(c,n,tone,images);
    if(n.buff.some(Boolean)||n.dirt<1)naturalPlate(c,n);
    oldArt(c,n,images);
    const pigment=texture(n);
    // The traced physical tip may extend a fraction beyond the simulation rectangle.
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(pigment,0,0,pigment.width,4,-.5,-.56,1,.061);
    c.drawImage(pigment, -.5, -.5, 1, 1);
    const pieces=[];
    if(n.page)pieces.push({at:n.page.at,z:0,draw(){drawPage(c,n.page);},after(){drawPage(c,n.page,'line');}});
    if(n.pattern)for(const p of [...(n.pattern.under||[]),n.pattern])pieces.push({at:p.at,z:1,draw(){
        c.save();if(p.swab)clipSwab(c,p);
        paintMotif(c,p,n);c.restore();
    }});
    if(n.stamp)pieces.push({at:n.stamp.at,z:2,draw(){
        c.save();
        if(n.stamp.swab)clipSwab(c,n.stamp);
        if(!standalone && n===patternReveal?.n){const a=Math.min(1,(performance.now()-patternReveal.start)/330);c.beginPath();c.rect(-.51,-.51,1.02*Math.max(0,a),1.02);c.clip();}
        drawStamp(c,n.stamp,images!==gems);c.restore();
    }});
    const groups=new Map();
    for(const m of n.marks){if(!groups.has(m.at))groups.set(m.at,[]);groups.get(m.at).push(m);}
    for(const [at,list] of groups)pieces.push({at,z:3,draw(){
      for (let m of list) {
        if(m.swab){c.save();clipSwab(c,m);}
        c.strokeStyle = c.fillStyle = m.color;
        c.lineWidth = m.size;
        c.lineCap = 'round';
        c.beginPath();
        if (m.dot) {
            c.ellipse(m.x, m.y, m.size, m.size * w / h, 0, 0, 7);
            c.fill();
        }
        else {
            c.moveTo(m.x, m.y);
            c.lineTo(m.ex, m.ey);
            c.stroke();
        }
        if(m.swab)c.restore();
      }
    }});
    drawLayers(c,n,phase,pieces);
    if(['aurora','chrome','pearl'].includes(n.effect)&&(n.paint?.length||pieces.length))drawEffectVeil(c,n); // 칠 위에 바른 마감도 보이게
    if(standalone||exportPlate)movingGlitter(c,n,phase);
    if(!standalone && typeof active!=='undefined' && n===set[index] && active?.ink && active.roll){
        c.save();c.beginPath();c.rect(active.reverse?.5-active.roll:-.5,-.5,active.roll,1);c.clip();
        drawStamp(c,active.ink,false);c.restore();
    }
    MicroParts.draw(c,n,h/w,exportPlate||standalone);
    const top=n.top[Math.floor(GH*.37)*GW+Math.floor(GW*.63)];
    const gloss=Math.max(.16,.82+top*(top<0?.72:.34));
    const lacquer=n.color>=0||n.finish||n.wet||standalone;
    function reflections(g){
        if(n.tip?.surface!==0&&(n.tip||n.pattern))curvedGloss(g,n);
        if(lacquer)drawLight(g,n,liveCache?0:phase,gloss,standalone);
    }
    if(lacquer||n.tip||n.pattern){
        if(liveCache){
            const key=[n.tip?.shape,n.tip?.length,n.tip?.surface,n.ext?.stage,n.ext?.length,n.finger,!!n.pattern,n.color>=0,n.finish,n.wet,Math.round(gloss*24),n.wear.join(',')].join('/');
            drawMaterialLayer(c,desk?'wetLight':'light',key,polishMap(n),reflections);
        }else reflections(c);
    }
    if(n.tip)relief(c,n.tip,phase);
    if (n.effect === 'glitter') {
        // 11/25: 칠한 색 위에서도 또렷하게(작은 조각 + 군데군데 반짝 별)
        // 11/26: 반짝이는 칠한 색을 따라가요(예전엔 어떤 색이든 같은 흰·노랑·분홍·하늘·보라 조각)
        const gc=n.glitterCol||(n.color>=0?colors[n.color]:null);
        const gm=(t,a)=>'#'+[1,3,5].map(i=>Math.round(parseInt(gc.slice(i,i+2),16)*(1-a)+t*a).toString(16).padStart(2,'0')).join('');
        const tints=gc?['#ffffff',gm(255,.4),gc,gm(255,.7),gm(0,.2)]:['#ffffff','#ffe9a8','#ffb7e0','#c9f1ff','#e6ccff'];
        for (let i = 0; i < 1500; i++) {
            let u = (i * .754877666 + .41) % 1, v = (i * .569840296 + .17) % 1;
            let density = n.fx[Math.floor(v * GH) * GW + Math.floor(u * GW)];
            if (density > .04) {
                const r=(i%11===0?.0135:i%4===0?.0085:.005),y=v-.5,x=u-.5,k=w/h;
                c.fillStyle = tints[i % 5];
                c.globalAlpha = Math.min(1, density * (.72 + .28 * Math.sin(i * 1.7 + phase * 3)));
                c.beginPath();c.moveTo(x,y-r*k);c.lineTo(x+r*.8,y);c.lineTo(x,y+r*k);c.lineTo(x-r*.8,y);c.closePath();c.fill();
                if(i%61===0){c.fillStyle='#fff';const g=r*2.4;c.beginPath();c.moveTo(x,y-g*k);c.lineTo(x+g*.14,y-g*.14*k);c.lineTo(x+g,y);c.lineTo(x+g*.14,y+g*.14*k);c.lineTo(x,y+g*k);c.lineTo(x-g*.14,y+g*.14*k);c.lineTo(x-g,y);c.lineTo(x-g*.14,y-g*.14*k);c.closePath();c.fill();}
            }
        }
        c.globalAlpha = 1;
    }
    if (n.mag && ['line', 'halo'].includes(n.effect)) {
        // Evaluate the magnetic highlight on the device-pixel canvas. Its edge and
        // moving flakes remain independent of the pigment simulation's cell size.
        c.save();
        c.translate(n.mx, n.my);
        c.scale(1, 1 / 1.7);
        c.globalAlpha=n.mag;
        if(n.effect==='halo'){
            c.drawImage(magnetTiles.halo,-.52,-.52,1.04,1.04);
        } else {
            c.rotate(n.angle);
            c.drawImage(magnetTiles.line,-.20,-1.7,.40,3.4);
        }
        c.restore();
        if (!n.grains) {
            initGrains(n);
            for (let i = 0; i < 18; i++)
                pullGrains(n);
        }
        c.fillStyle = '#ffefde';
        const flecks=[new Path2D(),new Path2D(),new Path2D(),new Path2D()];
        for(let i=0;i<n.grains.length;i+=4){
            const bin=Math.min(3,Math.floor(Math.abs(Math.sin(phase+i))*4));
            flecks[bin].rect(n.grains[i],n.grains[i+1],.003+(i%3)*.001,.002);
        }
        for(let i=0;i<flecks.length;i++){
            c.globalAlpha=n.mag*(.33+.12*i);c.fill(flecks[i]);
        }
    }
    c.globalAlpha = 1;
    c.restore();
    if(desk){
        movingGlitter(c,n,phase,reducedMotion.matches?0:performance.now()*.00085);
        c=desk;displayWetTile(n,c);
    }
    if(photo){
        c.globalCompositeOperation='destination-in';
        outline(c,n);c.fillStyle='#fff';c.fill();
        const tile=c.canvas;c=photo;c.save();c.setTransform(1,0,0,1,0,0);
        c.drawImage(tile,left,topEdge);c.restore();
    }
    MicroParts.edgeRelief(c,n,h/w);
    oldWrap(c,n);
    extensionOverlay(c,n,false);
    if(n.push || n.drops.length || (!standalone && tool==='nip')){
        c.save();outline(c,n);c.clip();cuticleArt(c,n,tone);c.restore();
    }
    if (n.oil) {
        c.save();outline(c,n);c.clip();
        outline(c, n);
        c.strokeStyle = 'rgba(255,244,215,' + n.oil * .65 + ')';
        c.lineWidth = .029;
        c.stroke();c.restore();
    }

    for (let it of n.items) {
        c.save();
        if(it.kind==='sticker'){outline(c,n);c.clip();}
        else {
            // Keep a small bevel beyond the plate, proportional to the part's depth.
            const lip=Math.min(.013,it.scale*.035)*(1-(it.depth||0)*.65);
            c.beginPath();tracePlate(c,n,1.12+2*lip,.06+lip*w/h);c.clip(); // 살짝 넘친 장식이 칼로 자른 듯 잘리지 않게
        }
        c.translate(it.x, it.y);
        { const m=c.getTransform(); c.scale(1, Math.hypot(m.a,m.b)/(Math.hypot(m.c,m.d)||1)||w/h); } // 손톱 확대가 가로세로 다르게 늘어나도 파츠는 동그란 그대로
        c.rotate(it.rot);
        if(!standalone&&!exportPlate&&partArrivals.has(it)){
            const u=Math.min(1,(performance.now()-partArrivals.get(it))/230);
            if(u<1){
                const squash=Math.sin(Math.PI*u)*.09;
                c.translate(0,-it.scale*.18*(1-u)**3);c.scale(1+squash,1-squash);
                materialDirty=true;scheduleFrame();
            }else partArrivals.delete(it);
        }
        let s = it.scale;
        const catalog=typeof it.id==='string';
        const img=catalog?(images===printGems?null:partImage(it.id)):images[it.kind==='gem'?it.id:stickerIds[it.id]];
        if(it.stone){drawStone(c,it,s,img,phase);}else if(img?.naturalWidth){
            if(catalog||it.kind==='gem'){
                c.shadowColor = '#6b3a5377';
                let depth = it.depth || 0;
                c.shadowBlur = 2.4 - depth * 1.6;
                c.shadowOffsetY = 2 - depth * 1.6;
                c.scale(1 - .045 * depth, 1 - .045 * depth);
            }
            const scale=s/(it.widthBased?img.naturalWidth*(partsById.get(it.id)?.artWidth||1):Math.max(img.naturalWidth,img.naturalHeight));
            const width=img.naturalWidth*scale,height=img.naturalHeight*scale;
            c.drawImage(img,-width/2,-height/2,width,height);
            if(catalog){c.shadowColor='transparent';c.fillStyle='#fff6';c.beginPath();c.ellipse(-width*.13,-height*.17,width*.052,height*.019,-.55,0,7);c.fill();}
        }
        c.restore();
    }
    c.restore();
}
function specimen(c, design, tone=look.hand) {
    let x = c.getContext('2d');
    x.clearRect(0, 0, c.width, c.height);
    for (let i = 0; i < design.length; i++) {
        let gap = c.width / design.length;
        renderNail(x, design[design.length-1-i], [(i + .5) * gap, c.height * .59, gap * .72, Math.min(gap * 1.55, c.height * .66), 0], 0, true,gems,false,tone);
    }
}
function sample(ci, fx, gem) {
    let n = fresh();
    n.buff.fill(1);
    n.push = 1;
    n.tags.fill(false);
    n.dirt = 0;
    n.color = ci;
    n.a.fill(.83);
    n.height.fill(.6);
    for (let [j, k] of ['r', 'g', 'b'].entries())
        n[k].fill(rgb[ci][j]);
    n.effect = fx;
    if (['line', 'halo'].includes(fx))
        n.mag = 1;
    else if (fx)
        n.fx.fill(.8);
    if (gem >= 0)
        n.items.push({ kind: 'gem', id: gem, x: 0, y: .22, rot: 0, scale: .55 });
    return n;
}
