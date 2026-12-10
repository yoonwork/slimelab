'use strict';
const $ = id => document.getElementById(id), modal = $('modal'), canvas = $('board'), ctx = canvas.getContext('2d');
const key = 'slimelab.parcel.v1';
// 깨진 저장이 와도 멈추지 않게 칸마다 확인하고 읽어요
function readSave() {
    let raw;
    try { raw = JSON.parse(localStorage.getItem(key) || '{}'); } catch { }
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) raw = {};
    const best = Math.trunc(Number(raw.bestStage));
    const stars = {};
    if (raw.stars && typeof raw.stars === 'object')
        for (let i = 1; i <= 40; i++) {
            const n = Math.trunc(Number(raw.stars[i]));
            if (n >= 1) stars[i] = Math.min(3, n);
        }
    const postcards = Array.isArray(raw.postcards)
        ? [...new Set(raw.postcards)].filter(i => Number.isInteger(i) && i >= 0 && i < 24) : [];
    return { ...raw, bestStage: best > 0 ? Math.min(40, best) : 0, stars, postcards };
}
const save = readSave();
const img = name => { const i = new Image(); i.src = 'art/' + name + '.webp'; return i; };
const frames=Object.fromEntries(['idle','lift','stretch','happy','squash'].map(pose=>[pose,Array.from({length:12},(_,i)=>img('m5/slime-'+i+'-'+pose))]));
const cargo=frames.idle;
/* 12/4 사용자 '이런 것도 그림으로 → 택배게임': 벨트에는 디저트 슬라임 통 12종이 내려와요(type 0~11 = 통 0~11) */
const jars=Array.from({length:12},(_,i)=>img('jars/jar-'+i));
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const bears = Object.fromEntries(['wave','busy','cheer'].map(pose => [pose,img('bear-'+pose)]));
const reduced = () => motionPreference.matches;
let streak = 0, cheerUntil = 0, goldenOrder, twins, sleeper, polished, paired;

function resetMotion(){
    streak=0; cheerUntil=0; polished=false; paired=false;
    goldenOrder=state.stage % state.total;
    const ordinary=state.stream.filter(it=>!it.kind && it.qty===1);
    const first=ordinary.find(it=>ordinary.some(other=>other.id>it.id && other.id<=it.id+2 && other.type===it.type));
    twins=first?[first,ordinary.find(other=>other.id>first.id && other.type===first.type)]:[];
    sleeper=ordinary.find(it=>!twins.includes(it));
}
function dock(){return {x:wide?W-120:W-49,y:wide?30:52};}
function waveBear(size,beat){
    const im=bears.wave;if(!im.naturalWidth)return;
    // Rotate only the raised paw around the shoulder in the courier artwork.
    ctx.save();ctx.scale(size/im.height,size/im.height);ctx.translate(-im.width/2,-im.height/2);
    const paw=new Path2D();
    paw.moveTo(0,37);paw.lineTo(21,44);paw.lineTo(35,65);paw.lineTo(38,80);
    paw.lineTo(27,96);paw.lineTo(0,95);paw.closePath();
    const body=new Path2D(paw);body.rect(0,0,im.width,im.height);
    ctx.save();ctx.clip(body,'evenodd');ctx.drawImage(im,0,0);ctx.restore();
    ctx.translate(29,84);ctx.rotate(beat*.12);ctx.translate(-29,-84);
    ctx.clip(paw);ctx.drawImage(im,0,0);ctx.restore();
}
function courier(){
    const {x,y}=dock(), dance=now<cheerUntil, busy=state.items.filter(it=>!it.extra).length>=4 || state.shelf.length>=2;
    const beat=reduced()?0:Math.sin(now*(dance?15:3));
    ctx.save();ctx.translate(x-19,y-7-(dance?Math.abs(beat)*6:0));ctx.rotate(beat*(dance?.16:.055));
    const size=wide?40:53;
    if(dance||busy)sprite(bears[dance?'cheer':'busy'],0,0,size);
    else waveBear(size,beat);
    ctx.restore();
    sprite(boat,x,y+13,wide?56:74);
}

function atmosphere(){
    if(reduced())return;
    const season=document.documentElement.dataset.season;
    ctx.save();
    for(let i=0;i<12;i++){
        const phase=now*(skin==='aqua'?9:13)+i*67;
        const x=(i*137+13+Math.sin(phase*.04)*9+W)%W;
        const y=skin==='aqua'?H-phase%H:phase%H;
        const tint={winter:'#fff',spring:'#f8b6cb',summer:'#90d3ec',autumn:'#d89552'}[season];
        ctx.fillStyle=tint || palette.light;
        ctx.globalAlpha=.68;ctx.beginPath();
        if(season==='winter'){ctx.arc(x,y,1.8+i%2,0,tau);ctx.fill();}
        else if(season==='summer'){ctx.fillRect(x,y,1.3,5);}
        else if(skin==='98')ctx.fillRect(Math.round(x),Math.round(y),3,2);
        else if(skin==='aqua'){ctx.arc(x,y,2+i%3,0,tau);ctx.strokeStyle=tint || '#5fadca';ctx.lineWidth=1;ctx.stroke();ctx.fillRect(x-1,y-2,2,1);}
        else{ctx.ellipse(x,y,skin==='aero'?5:3.7,2,Math.sin(phase*.04),0,tau);ctx.fill();}
    }
    const x=wide?38:138,y=wide?H*.5-30:20;
    for(let i=0;i<3;i++){
        const a=(now*.63+i/3)%1;
        ctx.globalAlpha=.5*(1-a);ctx.fillStyle='#fff';ctx.beginPath();
        ctx.ellipse(x+Math.sin(a*5)*5,y-22*a,2+4*a,2+3*a,0,0,tau);ctx.fill();
    }
    ctx.restore();
}

// Eye centers measured in the idle artwork at an 80px longest edge.
const eyes=[[29,52,41],[28,50,34],[17,47,49],[20,42,45],[26,55,30],[26,43,53],
    [25,48,51],[31,52,36],[32,50,38],[18,38,40],[29,52,44],[32,52,34]];
function eyelids(it,size,dizzy){
    const im=cargo[it.type];if(!im.naturalWidth)return;
    const [left,right,row]=eyes[it.type],unit=Math.max(im.width,im.height)/80;
    const scale=size/80;
    ctx.save();ctx.scale(scale,scale);ctx.translate(-im.width/unit/2,-im.height/unit/2);
    ctx.lineWidth=1.9;ctx.lineCap='round';ctx.strokeStyle='#612e20';
    for(const x of [left,right]){
        ctx.drawImage(im,(x-4)*unit,(row-8)*unit,8*unit,2*unit,x-4.5,row-4.5,9,9);
        ctx.beginPath();
        if(dizzy){for(let j=0;j<=20;j++){const a=j*.42,r=.31+j*.16;const px=x+Math.cos(a)*r,py=row+Math.sin(a)*r;j?ctx.lineTo(px,py):ctx.moveTo(px,py);}}
        else{ctx.moveTo(x-3,row);ctx.quadraticCurveTo(x,row+2,x+3,row);}
        ctx.stroke();
    }
    ctx.restore();
}

function beltItem(it,size,onBelt){
    const asleep=(it===sleeper&&!it.awake)||(it.kind==='sleep'&&!it.unwrapped);
    const wobble=fx.find(f=>f.kind==='wobble'&&f.it===it);
    const phase=now*4+(twins.includes(it)?twins[0].id:it.id)*1.7, amount=reduced()?0:1;
    const sway=Math.sin(phase)*(asleep?.022:.05)*amount;
    const hop=wobble?Math.sin(Math.PI*wobble.t/wobble.life)*amount:0;
    ctx.translate(0,-hop*6);
    const turn=clamp((it.p-.32-(it.id%4)*.08)/.052,0,1);
    void turn;
    ctx.rotate((onBelt?Math.sin(it.p*27+it.id)*.05:0)*amount+sway*.5);
    ctx.scale(1+sway*.5,1-sway*.5-(asleep?.05:0));
    renderItem(it,0,0,size,wobble?'squash':'idle');
}
function goldSeal(x,y,size){
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    ctx.fillStyle=polished?'#fff29a':'#f7cb54';ctx.strokeStyle='#9d632c';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.arc(0,0,8,0,tau);ctx.fill();ctx.stroke();
    ctx.fillStyle='#a36932';
    for(const [px,py,r] of [[-3,-2,1.3],[0,-3,1.4],[3,-2,1.3],[0,2,2.6]]){
        ctx.beginPath();ctx.arc(px,py,r,0,tau);ctx.fill();
    }
    ctx.restore();
}
function goldPanel(x,y,w,h){
    rounded(x,y,w,h,h*.17,polished?'#ffdf79':'#eec463','#99652f');
    ctx.fillStyle='#fff0a5';ctx.fillRect(x+w*.1,y+h*.11,w*.48,2);
}
const gilded=new WeakMap();
/* 12/4 아이폰에서 금색 상자가 통째로 안 보이던 것: 합성 모드('color') 대신 픽셀을 직접 금빛으로 바꾸고,
   금빛 그림이 아직 없거나 비었으면 보통 상자라도 그려요(빈 그림은 저장 안 하고 몇 번 다시 해 봐요) */
const gildTries=new WeakMap();
function goldArt(name,x,y,w,h){
    const source=props[name];
    if(!source?.naturalWidth)return;
    let tile=gilded.get(source);
    if(!tile && (gildTries.get(source)||0)<20){
        gildTries.set(source,(gildTries.get(source)||0)+1);
        try{
            const c=document.createElement('canvas');c.width=source.naturalWidth;c.height=source.naturalHeight;
            const brush=c.getContext('2d');brush.drawImage(source,0,0);
            const data=brush.getImageData(0,0,c.width,c.height),px=data.data;
            let seen=false;
            for(let i=0;i<px.length;i+=4){
                if(!px[i+3])continue;seen=true;
                const d=px[i]*.3+px[i+1]*.59+px[i+2]*.11-176.6;
                px[i]=228+d;px[i+1]=172+d;px[i+2]=61+d; // Uint8ClampedArray라 0~255로 알아서 잘려요
            }
            if(seen){brush.putImageData(data,0,0);tile=c;gilded.set(source,tile);}
        }catch(e){}
    }
    if(!tile)return art(name,x,y,w,h);
    const s=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(tile,x,y,w,h);ctx.imageSmoothingEnabled=s;
}
function packedParcel(x,y,size,gold){
    (gold?goldArt:art)('closed',x-size/2,y-size*.42,size,size*.84);
    if(gold)goldPanel(x-size*.44,y-size*.1,size*.88,size*.4);
    if(gold)goldSeal(x+size*.23,y+size*.05,size/54);
    else art('stamp',x+size*.1,y-size*.05,size*.24,size*.24);
}
function dispatchHop(f){
    if(f.t<.89 || reduced())return;
    const k=clamp((f.t-.89)/.43,0,1),from=boxPos(f.lane),to={x:W+30,y:-30}; // 배가 없으니 다 찬 상자는 오른쪽 위 화면 밖으로 날아가요
    const x=from.x+(to.x-from.x)*k,y=from.y+(to.y+4-from.y)*k-(42*Math.sin(k*Math.PI)+(polished && f.box.serial===goldenOrder?14*Math.abs(Math.sin(k*tau)):0));
    ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(k*Math.PI)*.2*from.side);
    packedParcel(0,0,77-55*k,f.box.serial===goldenOrder);ctx.restore();
}
function splash(f){
    if(reduced()||f.t<.15)return;
    const k=(f.t-.15)/.23,{x,y}=boxPos(f.lane);
    ctx.save();ctx.globalAlpha=Math.max(0,1-k);ctx.fillStyle=palette.light;ctx.strokeStyle=palette.ink;ctx.lineWidth=1;
    for(let i=0;i<6;i++){
        const side=i%2?1:-1,j=Math.floor(i/2);
        ctx.beginPath();ctx.ellipse(x+side*(8+(14+j*9)*k),y-24-(19+j*7)*Math.sin(k*Math.PI)+6*k,2.4,3.7,side*.5,0,tau);ctx.fill();ctx.stroke();
    }
    ctx.restore();
}
function parade(){
    if(ending<1.1)return;
    const k=reduced()?.52:clamp((ending-1.1)/.8,0,1);
    const x=(W+130)*k-30,y=H*.54;
    for(let i=0;i<Math.min(5,state.total);i++)packedParcel(x-48-28*i,y+6-(reduced()?0:5*Math.abs(Math.sin(k*12-i))),29,i===goldenOrder);
}

const props=Object.fromEntries('chute box-back box-front cart basket roller segment tag stamp lid tape'.split(' ').map(name=>[name,img('m5/'+name)]));
/* 12/4 사용자 '진짜 택배 박스면 좋겠고': 골판지 상자(열림·닫힘)와 분홍 수레, 모든 테마 공통 */
for(const name of ['open','closed'])props[name]=img('cardboard/'+name);
props.dolly=img('cardboard/cart');
const boat=img('boat'), guests=Array.from({length:9},(_,i)=>img('guest-'+i));
let state, fx = [], now = 0, last = 0, quiet = false, audio, noise, ending = 0, cardIndex = 0;
// 앱 전체 소리 설정은 하나예요(이 창은 sound-setting.js를 안 부르니 앱 쪽 것을 봐요)
function soundHost() { try { return window.SlimeSound || parent.SlimeSound || null; } catch { return null; } }
function muted() { const host = soundHost(); return host?.on ? host.on() === false : quiet; }
function silent() {
    if (muted()) return true;
    try { return (window.slimeAudioActive || parent.slimeAudioActive)?.() === false; } catch { return false; }
}
function sound(kind) {
    if (silent())
        return;
    try {
        if (!audio || audio.state === 'closed')
            return;
        const t = audio.currentTime;
        const tone = (freq, end, delay, dur, type = 'sine', vol = .08) => {
            const o = audio.createOscillator(), g = audio.createGain();
            o.type = type;
            o.frequency.setValueAtTime(freq, t + delay);
            o.frequency.exponentialRampToValueAtTime(end, t + delay + dur);
            g.gain.setValueAtTime(vol, t + delay);
            g.gain.exponentialRampToValueAtTime(.001, t + delay + dur);
            o.connect(g).connect(audio.destination);
            o.start(t + delay);
            o.stop(t + delay + dur);
        };
        if (kind === 'tape' || kind === 'splash') {
            const n = audio.createBufferSource(), g = audio.createGain(), filter = audio.createBiquadFilter();
            n.buffer = noise;
            filter.type = 'bandpass';
            filter.frequency.value = kind === 'tape' ? 3200 : 950;
            g.gain.setValueAtTime(.17, t);
            g.gain.exponentialRampToValueAtTime(.001, t + .27);
            n.connect(filter).connect(g).connect(audio.destination);
            n.start();
            n.stop(t + .28);
        }
        else if (kind === 'plop')
            tone(340 * 2**(Math.min(8,streak)/12), 78 * 2**(Math.min(8,streak)/12), 0, .15, 'sine', .17);
        else if (kind === 'stamp')
            tone(115, 38, 0, .14, 'triangle', .25);
        else if (kind === 'gull') {
            tone(1300, 2100, 0, .13, 'sine', .035);
            tone(1950, 940, .14, .22, 'sine', .035);
        }
        else if (kind === 'wrap') {
            tone(660, 220, 0, .065);
            tone(920, 340, .09, .08);
        }
        else
            tone(kind === 'miss' ? 210 : 520, kind === 'miss' ? 120 : 820, 0, .11, 'sine');
    }
    catch { }
}
function arm() { try {
    if (!silent()) {
        if (!audio || audio.state === 'closed') {
            audio = new (window.AudioContext || window.webkitAudioContext)();
            noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .3), audio.sampleRate);
            const d = noise.getChannelData(0);
            for (let i = 0; i < d.length; i++)
                d[i] = Math.random() * 2 - 1;
        }
        if (audio.state !== 'running')
            audio.resume().catch(() => { });
    }
}
catch { } }
document.addEventListener('pointerdown', arm, { passive: true });
window.addEventListener('pagehide', e => { if (!e.persisted) try { audio?.close().catch(() => { }); } catch { } });
let railPath;
let H=620, W=400, wide=false, path=[], drag=null;
let palette, skin;
function applyTheme(){
    const selected=readValue('slime-skin');
    skin=['98','aqua','aero'].includes(selected)?selected:'pink';
    const root=document.documentElement;
    root.dataset.skin=skin;
    root.style.setProperty('--room','url("art/'+skin+'/'+(skin==='pink'?'warehouse':'room')+'.webp")'); /* 12/4 분홍은 택배 물류센터 배경 */
    const css=getComputedStyle(root);
    palette=Object.fromEntries(['ink','rail','shine','belt','light'].map(k=>[k,css.getPropertyValue('--'+k).trim()]));
    for(const name of ['chute','roller','cart','segment','lid','tape','tag','tray','box'])props[name]=img(skin+'/'+name);
    root.dataset.season=readValue('slimelab.parcel.season')==='on'?(d=>d.getMonth()===10&&d.getDate()>=15?'winter':['winter','spring','summer','autumn'][Math.floor(((d.getMonth()+1)%12)/3)])(new Date()):'off';
}
applyTheme();
window.addEventListener('storage',e=>{if(!e.key || ['slime-skin','slimelab.parcel.season'].includes(e.key))applyTheme();});
const tau=Math.PI*2;
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function rounded(x,y,w,h,r,fill,stroke) {
    ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.lineWidth=1.7;ctx.strokeStyle=stroke;ctx.stroke();}
}
function poly(points, fill, stroke) {
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.7;ctx.stroke();}
}
function sprite(im,x,y,size) {
    if(!im.complete || !im.naturalWidth)return;
    const k=size/Math.max(im.naturalWidth,im.naturalHeight);
    ctx.drawImage(im,x-im.naturalWidth*k/2,y-im.naturalHeight*k/2,im.naturalWidth*k,im.naturalHeight*k);
}
function boxPos(i) {
    const n=state.queues.length, flip=state.level%4===0;
    const side=(i%2===0)!==flip?-1:1;
    const count=Math.ceil(n/2), row=Math.floor(i/2);
    if(wide){
        /* 가로 화면: 위 줄은 주문 칸이 상자 위, 아래 줄은 상자 아래 — 벨트와 화면 끝에 안 닿게 */
        const left=87,right=W-140,ws=wideScale();
        return {x:left+(right-left)*(row+.5)/count,y:side<0?4+(80+(state.twist==='pair'?65:43))*ws:H/2+BELT/2+4+80*ws,side};
    }
    /* 12/4 시안: 상자는 양옆 같은 줄에, 상자 밑 주문 칸까지 한 묶음으로 화면 아래까지 고르게 */
    const L=boxLayout();
    return {x:side<0?75:325,y:L.top+L.per*row+L.per/2-L.mid*L.scale,side};
}
function boxLayout(){
    /* 한 묶음 = 상자 위 덮개(-80)부터 상자 밑 주문 칸 끝(+111, 두 줄이면 +133)까지 */
    const pair=state.twist==='pair', count=Math.ceil(state.queues.length/2), tall=pair?216:192;
    const top=100, per=(H-6-top)/count, scale=Math.min(1.12,per/tall);
    return {top,per,scale,mid:pair?27:16};
}
function wideScale(){
    const count=Math.ceil(state.queues.length/2);
    return Math.min(1.04,(H/2-BELT/2-8)/(state.twist==='pair'?214:192),(W-213)/(count*138));
}
/* 12/4 사용자 '컨베이어 구불구불 싫어, 일자로 처음부터 끝까지': 기계 밑에서 화면 아래 밖까지 곧게 */
function beltSize(){ /* 촘촘한 판에서 병끼리 안 겹치게 */
    const a=path[0],b=path.at(-1);if(!a||!b)return 64;
    return clamp(state.speed*state.interval*Math.hypot(b.x-a.x,b.y-a.y)*1.05,50,64);
}
function buildPath(){
    const start=84,end=H+46;
    path=[];railPath=new Path2D();
    for(let i=0;i<=220;i++){
        const t=i/220;
        let x=200, y=start+(end-start)*t;
        if(wide){y=H*.5;x=70+(W+46-70)*t;}
        if(i)railPath.lineTo(x,y);else railPath.moveTo(x,y);
        const prev=path.at(-1);
        path.push({x,y,l:prev?prev.l+Math.hypot(x-prev.x,y-prev.y):0});
    }
}
function pos(it){
    const i=state.shelf.indexOf(it);
    if(i>=0)return basket(i);
    const l=it.p*path.at(-1).l;
    return path.find(q=>q.l>=l)||path.at(-1);
}
function basket(i){const q=wide?{x:W-42,y:H*(.17+i*.22)}:{x:64+91*i,y:H-44};
    if(!reduced() && state.status==='lost' && ending>.35){
        const t=ending-.35;
        q.x+=Math.sin(t*57)*5*Math.max(0,1-t/.45);
    }
    return q;}
function art(name,x,y,w,h){
    const im=props[name];
    if(im?.naturalWidth){const s=ctx.imageSmoothingEnabled;ctx.imageSmoothingEnabled=false;ctx.drawImage(im,x,y,w,h);ctx.imageSmoothingEnabled=s;} /* 12/4 사용자 '박스도': 상자·뚜껑·이름표는 도트 그림이라 흐리게 늘리지 않고 또렷하게 */
}
function belt(ctx){
    ctx.save();ctx.lineJoin='round';
    function ribbon(dx,dy,width,color){
        ctx.save();ctx.translate(dx,dy);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke(railPath);ctx.restore();
    }
    ribbon(1,6,72,'#a46d8770');ribbon(0,2,71,palette.ink);ribbon(0,0,69,palette.rail);ribbon(0,-1,64,palette.shine);ribbon(0,0,60,palette.belt);
    const tile=props.segment;
    if(tile.naturalWidth){
        // Use the generated enamel as a continuous material inside the curved rails.
        const material=ctx.createLinearGradient(0,0,0,H);
        material.addColorStop(0,palette.belt);material.addColorStop(.5,palette.light);material.addColorStop(1,palette.belt);
        ribbon(0,0,59,material);
        const offset=reduced()?0:state.elapsed*state.speed*path.at(-1).l;
        ctx.save();ctx.lineCap='butt';ctx.lineDashOffset=-offset;
        ctx.setLineDash([25,25]);ctx.globalAlpha=.17;ctx.strokeStyle=palette.ink;ctx.lineWidth=58;ctx.stroke(railPath);
        ctx.setLineDash([2,23]);ctx.globalAlpha=.75;ctx.strokeStyle=palette.shine;ctx.lineWidth=56;ctx.stroke(railPath);
        ctx.restore();
    }
    const rotation=reduced()?0:state.elapsed*state.speed*path.at(-1).l/7;
    for(const t of [.19,.43,.68,.87]){
        const idx=Math.round(t*(path.length-1)),q=path[idx],next=path[idx+1];
        const angle=Math.atan2(next.y-q.y,next.x-q.x);
        ctx.save();ctx.translate(q.x-Math.sin(angle)*33,q.y+Math.cos(angle)*33);
        ctx.rotate(angle);ctx.scale(1,.8);
        ctx.fillStyle=palette.rail;ctx.strokeStyle=palette.ink;ctx.lineWidth=1.3;
        ctx.beginPath();ctx.arc(0,0,6.6,0,tau);ctx.fill();ctx.stroke();
        ctx.rotate(rotation);ctx.strokeStyle=palette.shine;
        for(let i=0;i<3;i++){ctx.beginPath();ctx.moveTo(1.8,0);ctx.lineTo(5.2,0);ctx.stroke();ctx.rotate(tau/3);}
        ctx.restore();
    }
    if(!wide&&props.roller?.naturalWidth)ctx.drawImage(props.roller,156,H-108,88,28);
    ctx.restore();
}
/* 12/4 일자 롤러 벨트: 분홍 레일 + 회색 롤러가 아래로 흘러요(정수 칸이라 또렷) */
const BELT=96;
function rollerBelt(){
    const a=path[0],b=path.at(-1),len=Math.hypot(b.x-a.x,b.y-a.y);
    ctx.save();ctx.translate(a.x,a.y);ctx.rotate(Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2);
    const half=BELT/2,rail=9,inner=half-rail;
    ctx.fillStyle='#4a2a4a33';ctx.fillRect(-half-3,8,BELT+10,len);
    ctx.fillStyle=palette.ink;ctx.fillRect(-half-2,-2,BELT+4,len+4);
    ctx.fillStyle='#6f6a86';ctx.fillRect(-inner,0,inner*2,len);
    const pitch=13,shift=reduced()?0:(state.elapsed*state.speed*len)%pitch;
    for(let y=-pitch+shift;y<len;y+=pitch){
        const yy=Math.round(y);
        ctx.fillStyle='#e9eaf3';ctx.fillRect(-inner+2,yy,inner*2-4,3);
        ctx.fillStyle='#c3c4d4';ctx.fillRect(-inner+2,yy+3,inner*2-4,4);
        ctx.fillStyle='#9b9bb2';ctx.fillRect(-inner+2,yy+7,inner*2-4,2);
        ctx.fillStyle='#57536e';ctx.fillRect(-inner+2,yy+9,inner*2-4,2);
    }
    for(const side of [-1,1]){
        const x=side<0?-half:inner;
        ctx.fillStyle=palette.rail;ctx.fillRect(x,0,rail,len);
        ctx.fillStyle=palette.shine;ctx.fillRect(x+2,0,2,len);
        ctx.fillStyle=palette.ink;ctx.fillRect(side<0?x+rail-1:x,0,1,len);
        for(let y=40;y<len;y+=112){
            const on=reduced()||Math.sin(now*3+y*.05+side)>-.3;
            ctx.fillStyle=palette.ink;ctx.fillRect(x+1,y-1,rail-2,18);
            ctx.fillStyle=on?'#fff3a0':'#f3cf68';ctx.fillRect(x+2,y,rail-4,16);
            if(on){ctx.fillStyle='#fffbe0';ctx.fillRect(x+3,y+2,2,8);}
        }
    }
    ctx.restore();
}
/* 11/28 사용자 '컨베이어도 도트로': 레일을 1/4 크기 캔버스에 그린 뒤 흐림 없이 키워서 또렷한 도트로 */
const beltPx={c:document.createElement('canvas'),k:4};
function beltPixel(){
    const k=beltPx.k,c=beltPx.c,w=Math.ceil(W/k),h=Math.ceil(H/k);
    if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    const g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.setTransform(1/k,0,0,1/k,0,0);g.imageSmoothingEnabled=false;
    belt(g);
    ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(c,0,0,w*k,h*k);ctx.restore();
}
function parcelBox(b,i){
    if(!b)return;
    const {x,y,side}=boxPos(i),dispatch=fx.find(f=>f.kind==='dispatch'&&f.lane===i);
    const closing=dispatch?.box.serial===b.serial, age=closing?dispatch.t:0;
    const scale=wide?wideScale():boxLayout().scale;
    const inbound=fx.filter(f=>f.kind==='pack'&&f.box.serial===b.serial);
    const pending=inbound.reduce((n,f)=>n+(f.t<.20?f.it.qty:0),0),packed=b.fill-pending;
    ctx.save();ctx.translate(x,y);
    if(closing && age>=.89){ctx.restore();return;}
    if(dispatch && !reduced()){
        const move=closing?clamp((age-.89)/.29,0,1):1-clamp((dispatch.t-1.12)/.23,0,1);
        ctx.translate(side*move*165,0);
    }
    ctx.scale(scale,scale);
    const shake=fx.find(f=>f.kind==='shake'&&f.lane===i);
    if(shake && !reduced())ctx.translate(Math.sin(shake.t*55)*4,0);
    const open=drag?.moved && drag.lane===i && Parcel.accepts(state,drag.it,i);
    if(open){ctx.shadowColor='#ff55a6';ctx.shadowBlur=12;ctx.rotate(side*.035);}
    if(skin==='pink')art('dolly',-62,-2,124,66);else art('cart',-62,-2,124,64);
    const fold=closing?(reduced()?Number(age>.4):clamp((age-.4)/.18,0,1)):0;
    const lift=(open?7:0)+Math.max(0,b.cap-3)*1.5;
    const cartonArt=b.serial===goldenOrder?goldArt:art;
    /* 골판지 상자: 몸통 폭 102, 바닥이 수레 위(y=28)에 앉아요. 다 차면 닫힌 상자로 바뀌어요 */
    if(fold<1){
        ctx.save();ctx.globalAlpha*=1-fold*.85;cartonArt('open',-67.4,-71.3-lift,135,99.3);ctx.restore();
        const spacing=Math.min(30,96/Math.max(1,packed));
        ctx.save();ctx.globalAlpha*=1-fold;
        for(let j=0;j<packed;j++)
            sprite(jars[b.contents[j]],(j-(packed-1)/2)*spacing,-38-lift,Math.min(31,spacing+3));
        for(const f of inbound){
            if(f.t<.13||f.t>=.20)continue;
            const k=(f.t-.13)/.07;
            ctx.save();ctx.translate(0,-62+k*22-lift);ctx.scale(1,k<.45?1:.9);sprite(jars[f.packedType],0,0,38-k*8);ctx.restore();
        }
        ctx.restore();
    }
    if(closing&&age>.4){
        ctx.save();ctx.globalAlpha*=fold;cartonArt('closed',-51,-57.5,102,85.5);ctx.restore();
    }
    ctx.shadowBlur=0;
    /* 12/4 사용자 '이름표에 있지 말고 박스 아래 3개': 상자 밑 크림색 칸에 넣어야 할 통을 하나씩.
       아직 안 들어온 건 흐리게, 들어오면 진하게 + 초록 체크 */
    const need=[];b.wants.forEach(want=>{
        const arrived=want.filled-inbound.reduce((n,f)=>n+(f.t<.20&&f.packedType===want.type?f.it.qty:0),0);
        for(let j=0;j<want.count;j++)need.push({type:want.type,done:j<arrived});
    });
    const tagWidth=84;
    if(!closing){
        const perRow=Math.min(3,need.length), rows=Math.ceil(need.length/perRow), icon=rows>1?25:31, gap=icon+5;
        const pillW=perRow*gap+12, pillH=rows*(icon+3)+9, orderTop=wide&&side<0?-80-pillH:68;
        rounded(-pillW/2,orderTop,pillW,pillH,Math.min(14,pillH/2),'#fff6ecf0','#c590a2');
        need.forEach((n,k)=>{
            const r=Math.floor(k/perRow), inRow=Math.min(perRow,need.length-r*perRow), c=k-r*perRow;
            const cx=(c-(inRow-1)/2)*gap, cy=orderTop+5+r*(icon+3)+icon/2;
            ctx.save();ctx.globalAlpha=n.done?1:.42;sprite(jars[n.type],cx,cy,icon);ctx.restore();
            if(n.done){
                const qx=cx+icon*.3,qy=cy+icon*.28;
                ctx.beginPath();ctx.arc(qx,qy,6.5,0,tau);ctx.fillStyle='#57c06a';ctx.fill();
                ctx.lineWidth=1.3;ctx.strokeStyle='#2c6f3b';ctx.stroke();
                ctx.beginPath();ctx.moveTo(qx-3.2,qy);ctx.lineTo(qx-1,qy+2.4);ctx.lineTo(qx+3.4,qy-2.8);
                ctx.lineWidth=2;ctx.lineCap='round';ctx.strokeStyle='#fff';ctx.stroke();ctx.lineCap='butt';
            }
        });
    }
    if(closing && age>.39){
        const pop=reduced()?1:clamp((age-.39)/.13,0,1);
        ctx.save();ctx.translate(0,12);ctx.scale(pop,pop);
        rounded(-tagWidth/2,-18,tagWidth,50,9,'#fff6df','#ad7156');
        sprite(guests[b.guest],0,5,44);
        for(const side of [-1,1]){
            const dx=side*(26+pop*4);
            poly([[dx,-14],[dx+2,-9],[dx+6,-7],[dx+2,-5],[dx,0],[dx-2,-5],[dx-6,-7],[dx-2,-9]],'#ffda75','#c98657');
        }
        ctx.restore();
    }
    if(drag?.moved && drag.lane===i && !closing){
        rounded(34,-48,24,22,6,palette.shine,palette.ink);
        ctx.fillStyle=palette.ink;ctx.textAlign='center';ctx.font='bold 19px system-ui';
        ctx.fillText(open?'✓':'×',46,-31);
    }
    if(b.serial===goldenOrder){
        goldPanel(-56,-31,25,20);
        goldSeal(-43,-21,1);
    }
    if(age>.74){
        const impact=reduced()?0:1-clamp((age-.74)/.065,0,1);
        art('stamp',20-impact*5,-26-impact*24,25+impact*10,25+impact*10);
    }
    if(!closing)boxClock(b,i,lift,side,scale);
    ctx.restore();
}
/* 12/4 사용자 '박스 위에 시간 각각': 상자 위에 남은 시간. 10초 안 남으면 빨갛게 콩닥 */
const clockBadge={normal:img('clock-badge'),late:img('clock-badge-late')};
function boxClock(b,i,lift,side,scale){
    if(b.deadline==null || state.elapsed<state.gates[i] || !['ready','run','lost'].includes(state.status))return;
    const left=Math.max(0,b.deadline-state.elapsed),secs=Math.ceil(left);
    const text=Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0');
    const late=left<10,beat=late&&!reduced()?1+.12*Math.max(0,Math.sin(now*9)):1;
    /* 상자 위 빈 곳이 좁은 판(위 상자 주문 칸과 겹침)·가로 위 줄은 상자 왼쪽 위 날개 위에 얹어요. 작은 상자에선 시계만 덜 작게 */
    const cramped=!wide&&boxLayout().per/scale<235, k=Math.max(1,.8/scale)*beat;
    const [x,y]=wide&&side<0?[78,-44]:cramped?[-38,-62-lift]:[0,-90-lift];
    ctx.save();ctx.translate(x,y);ctx.scale(k,k);
    /* 12/5 사용자 '아직 투박해'→'지피티에서 만들어 오기': 지피티 도트 배지(시계 그림 포함)를 세 토막(왼쪽 시계·가운데 늘림·오른쪽 끝)으로 숫자 길이에 맞춰 그려요. 숫자는 게임 도트 글씨(Galmuri) */
    const bi=late?clockBadge.late:clockBadge.normal,H=26;
    ctx.font='13px Galmuri, monospace';ctx.textAlign='left';ctx.textBaseline='alphabetic';
    const tw=Math.ceil(ctx.measureText(text.replace(/\d/g,'0')).width),m=ctx.measureText('0'),asc=m.actualBoundingBoxAscent||9,desc=m.actualBoundingBoxDescent||0;
    if(bi.complete&&bi.naturalWidth){
        const k=H/bi.naturalHeight,L=218,MID=424,R0=673,sw=bi.naturalWidth,tx=137*k+4,w=Math.max(tx+tw+9,(L+sw-R0)*k+2),x0=-w/2,y0=-H/2;
        const lw=L*k,rw=(sw-R0)*k;
        ctx.drawImage(bi,0,0,L,bi.naturalHeight,x0,y0,lw,H);
        ctx.drawImage(bi,MID,0,1,bi.naturalHeight,x0+lw-.5,y0,w-lw-rw+1,H);
        ctx.drawImage(bi,R0,0,sw-R0,bi.naturalHeight,x0+w-rw,y0,rw,H);
        ctx.fillStyle=late?'#fff':'#713a47';
        ctx.fillText(text,Math.round(x0+tx),Math.round((asc-desc)/2-1));
    }else{
        rounded(-(tw+34)/2,-13,tw+34,26,13,late?'#ff5a6e':'#fff6ec',late?'#a0182c':'#c590a2');
        ctx.fillStyle=late?'#fff':'#7a3150';ctx.fillText(text,-(tw+34)/2+26,(asc-desc)/2);
    }
    ctx.restore();ctx.textAlign='start';ctx.textBaseline='alphabetic';
}
function renderItem(it,x,y,size=64,pose="idle"){
    const sx=pose==='squash'?1.08:pose==='stretch'?.94:1, sy=pose==='squash'?.92:pose==='stretch'?1.08:1;
    ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);
    sprite(jars[it.type],0,0,it.qty===2?size*.78:size);
    if(it.qty===2)sprite(jars[it.type],17,9,size*.52);
    ctx.restore();
    if(it.kind==='glass' && !it.unwrapped){
        rounded(x-size*.39,y+2,size*.78,12,4,'#e8fffaac','#84aea5');
        for(let j=-2;j<3;j++)poly([[x+j*8,y+5],[x+j*8+3,y+8],[x+j*8,y+11],[x+j*8-3,y+8]],'#93c8be');
    }
    const mark=parcelIcons[it.kind];
    if(mark && !it.unwrapped){
        rounded(x+12,y-30,21,19,5,'#fff9e8','#a24b71'); const pi=window.pxImage?.(it.kind); if(pi?.complete&&pi.naturalWidth){ const ih=pi.naturalHeight/pi.naturalWidth*13; ctx.imageSmoothingEnabled=false; ctx.drawImage(pi,x+15.5,y-20.5-ih/2,13,ih); } else { ctx.font='bold 15px sans-serif';ctx.fillStyle='#a24b71';ctx.textAlign='center';ctx.fillText(mark,x+22,y-16);ctx.textAlign='start'; }
    }
}
function newFx(f){fx.push({...f,t:0});}
/* 12/4 하트 3개: 아래 줄에 ♥♥♥, 통을 놓치면 하나씩 빈 하트가 돼요 */
function showHearts(hit){
    const el=$('hearts');if(!el||!state)return;
    const n=state.hearts??3;
    el.replaceChildren(...Array.from({length:3},(_,i)=>pxIcon(i<n?'heart':'heartEmpty')));
    el.ariaLabel='♥ '+n+'/3';
    if(hit){el.classList.remove('heart-hit');void el.offsetWidth;el.classList.add('heart-hit');}
}
function drain(){
    if(state.events.length)showCount();
    for(const e of state.events){
        if(e.kind==='pack'){
            state.delivered=true;
            streak++; if(e.full || streak>=2)cheerUntil=now+(streak>=2?.95:.55);
            newFx({...e,from:e.it.origin||pos(e.it),life:.38});sound('plop');
            if(e.full)newFx({...e,kind:'dispatch',life:1.35});
        }else if(e.kind==='miss'||e.kind==='gone'){if(e.kind==='miss'){streak=0;showHearts(true);sound('miss');}fx=fx.filter(f=>f.it!==e.it);if(drag?.it===e.it)drag=null;}
        else if(e.kind==='timeup'){cancelDrag();newFx({kind:'shake',lane:e.lane,life:.8});continue;}
        else if(e.kind==='heartout'){cancelDrag();continue;}
        delete e.it.origin;
    }
    state.events.length=0;
    if(state.status==='done')recordWin(state);
}
function firstDeliveryHint(){
    if(state.stage!==1 || state.endless || state.delivered || modal.open ||
        !['ready','run'].includes(state.status))return;
    let nearest=Infinity,from,to;
    const boxes=Parcel.active(state);
    for(const item of [...state.items,...state.shelf]){
        const p=drag?.it===item && drag.moved ? {x:drag.x,y:drag.y-36} : pos(item);
        boxes.forEach((box,i)=>{
            if(!box || !Parcel.accepts(state,item,i))return;
            const q=boxPos(i),distance=Math.hypot(q.x-p.x,q.y-p.y);
            if(distance<nearest){nearest=distance;from=p;to=q;}
        });
    }
    if(!to || nearest<54)return;
    ctx.save();
    ctx.translate(from.x,from.y);
    ctx.rotate(Math.atan2(to.y-from.y,to.x-from.x));
    ctx.beginPath();ctx.moveTo(25,0);ctx.lineTo(nearest-25,0);
    ctx.setLineDash([1,7]);ctx.lineCap='round';ctx.lineWidth=3;
    ctx.strokeStyle=palette.ink;ctx.globalAlpha=.54;ctx.stroke();
    ctx.restore();
}
function drawScene(){
    ctx.imageSmoothingQuality="high";ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0);ctx.clearRect(0,0,W,H);
    atmosphere();rollerBelt(); // 12/4 사용자 '곰돌이랑 배 없애줘': courier()(곰+배) 안 그려요
    const preview=state.stream.slice(state.cursor,state.cursor+3);
    if(wide){
        art('chute',2,H*.5-45,88,76);
        preview.forEach((it,i)=>sprite(jars[it.type],19+i*22,H*.5-3,21));
    }else{
        art('chute',110,-32,180,137);
        preview.forEach((it,i)=>sprite(jars[it.type],157+i*44,50,31));
    }
    for(let i=0;i<2;i++){
        const x=wide?12+i*55:130+i*140,y=wide?H*.5-19:30;
        ctx.beginPath();ctx.arc(x,y,3.4,0,tau);
        ctx.fillStyle=reduced()||Math.sin(now*3+i*2)>.2?'#ffefa9':palette.rail;ctx.fill();
        ctx.strokeStyle=palette.ink;ctx.lineWidth=1;ctx.stroke();
    }
    Parcel.active(state).forEach((b,i)=>{
        const close=fx.find(f=>f.kind==='dispatch'&&f.lane===i);
        if(close&&close.t<1.18)parcelBox(close.box,i);
        if(!close||close.t>1.12)parcelBox(b,i);
    });
    firstDeliveryHint();
    if(state.stage===1 && !state.endless && state.status==='ready'){
        const exit=path[0],x=exit.x-26,y=wide?exit.y+34:exit.y+13;
        rounded(x,y,52,5,2,palette.shine,palette.ink);
        ctx.fillStyle=palette.ink;
        ctx.fillRect(x+1,y+1,50*Math.min(1,(state.idle||0)/state.startDelay),3);
    }
    if(false){
        const q=basket(3);
        ctx.save();
        rounded(q.x-11,q.y-19,22,22,7,'#fff5de','#822f35');
        ctx.fillStyle='#822f35';ctx.font='bold 18px system-ui';ctx.textAlign='center';
        ctx.fillText('!',q.x,q.y-2);ctx.restore();
    }
    for(const it of [...state.items,...state.shelf]){
        if(drag?.it===it||fx.some(f=>f.it===it&&['return','stow'].includes(f.kind)))continue;
        const p=pos(it);ctx.save();ctx.translate(p.x,p.y);
        const onBelt=!state.shelf.includes(it);beltItem(it,onBelt?beltSize():44,onBelt);ctx.restore();
    }
    for(const f of fx){
        if(f.kind==='pack')splash(f);
        if(f.kind==='dispatch'){
            dispatchHop(f);
            if(f.t>.60&&!f.taped){sound('tape');f.taped=true;}
            if(f.t>.78&&!f.stamped){sound('stamp');f.stamped=true;}
        }
        if(!['pack','return','stow'].includes(f.kind))continue;
        const packing=f.kind==='pack',k=clamp(f.t/(packing?.13:f.life),0,1);
        if(packing&&f.t>=.13)continue;
        const to=packing?boxPos(f.lane):pos(f.it),ease=reduced()?1:1-(1-k)**2;
        ctx.save();ctx.translate(f.from.x+(to.x-f.from.x)*ease,f.from.y+(to.y-f.from.y)*ease-(reduced()?0:f.dizzy?35:9)*Math.sin(k*Math.PI)-(packing?32*k:0));
        if(f.dizzy&&!reduced())ctx.rotate(Math.sin(k*tau)*.3);
        ctx.scale(1+(packing?.32*k:0),1-(packing?.58*k:0));renderItem(f.it,0,0,64-(packing?26:0)*k);ctx.restore();
    }
    if(drag){
        const stretch=reduced()?0:Math.min(.24,Math.hypot(drag.vx,drag.vy)*.095)*Math.exp(-8*drag.rest);
        ctx.save();ctx.translate(drag.x,drag.y-36);
        if(!reduced())ctx.rotate(drag.lean);
        if(drag.moved && stretch){
            const angle=Math.atan2(drag.vy,drag.vx);
            ctx.rotate(angle);ctx.scale(1+stretch,1-stretch*.65);ctx.rotate(-angle);
        }
        renderItem(drag.it,0,0,64,drag.moved?'stretch':'squash');ctx.restore();
    }
    if(state.status==='done')parade();
}
function resize(){
    const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,3); /* 12/4 사용자 '화질이 왜 이리 안 좋지': 아이폰(3배)에서 2배로 그리고 늘려 흐렸어요 → 3배까지 */
    if(!r.width||!r.height)return;
    const landscape=matchMedia("(orientation: landscape)").matches;
    if(landscape!==wide)cancelDrag();
    wide=landscape;W=wide?780:400;
    canvas.width=Math.round(r.width*d);canvas.height=Math.round(r.height*d);H=r.height*W/r.width;
    if(state){state.speed=Parcel.beltSpeed(state,!wide);buildPath();drawScene();}
}
new ResizeObserver(resize).observe(canvas);
function point(e){
    const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
}
function nearby(p){
    let best=null,score=Infinity;
    Parcel.active(state).forEach((b,i)=>{
        if(!b || state.elapsed<state.gates[i])return;
        /* 상자 크기 따라: 상자 위 ~ 주문 칸 아래까지 놓기 허용 (가로 위줄은 주문 칸이 상자 위) */
        const q=boxPos(i),k=wide?wideScale():boxLayout().scale,above=wide&&q.side<0;
        const top=q.y-(above?150:90)*k,bottom=q.y+(above?20:125)*k;
        const dx=Math.abs(p.x-q.x),dy=Math.max(top-p.y,p.y-bottom,0);
        const d=Math.hypot(dx,(q.y-p.y)*.8);
        if(dx<=72*k&&dy<=20&&d<score){best=i;score=d;}
    });return best;
}
function cancelDrag(){
    if(!drag)return;
    const d=drag;drag=null;d.it.held=false;
    if(canvas.hasPointerCapture?.(d.id))canvas.releasePointerCapture(d.id);
    if(d.moved)newFx({kind:'return',it:d.it,from:{x:d.x,y:d.y-36},life:.29});
}
canvas.onpointerdown=e=>{
    if(drag||modal.open||e.button!==0||!['ready','run'].includes(state.status))return;
    const p=point(e),live=[...state.items,...state.shelf];
    const it=live.sort((a,b)=>distance(a)-distance(b))[0];
    function distance(it){const q=pos(it);return Math.hypot(p.x-q.x,p.y-q.y);}
    if(!it||distance(it)>38){
        const lane=nearby(p);
        if(lane!==null && state.queues[lane][0]?.serial===goldenOrder){
            polished=true;cheerUntil=now+.55;sound('tap');
        }
        return;
    }
    if(it===sleeper)it.awake=true;
    if(it.kind==='sleep')it.unwrapped=true;
    if(twins.includes(it)){
        const sibling=twins.find(other=>other!==it);
        if(live.includes(sibling))newFx({kind:'wobble',it:sibling,life:.4});
    }
    it.held=true;
    fx=fx.filter(f=>f.it!==it||!['return','stow'].includes(f.kind));
    drag={it,id:e.pointerId,...p,start:p,moved:false,rest:0,lean:0,lane:null,time:e.timeStamp,vx:0,vy:0};
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    e.preventDefault();
};
function move(e){
    const d=drag,p=point(e),dt=Math.max(8,e.timeStamp-d.time);
    if(p.x!==d.x || p.y!==d.y){
        d.rest=0;d.vx=(p.x-d.x)/dt;d.vy=(p.y-d.y)/dt;d.time=e.timeStamp;
        d.lean=clamp((p.x-d.x)*.009,-.2,.2);
    }
    Object.assign(d,p);d.moved ||= Math.hypot(p.x-d.start.x,p.y-d.start.y)>6;
    if(d.moved && ['sleep','glass'].includes(d.it.kind))d.it.unwrapped=true;
    d.lane=nearby(p);
}
canvas.onpointermove=e=>{if(drag?.id===e.pointerId)move(e);};
canvas.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    move(e);const d=drag;drag=null;d.it.held=false;
    if(!d.moved){
        if(twins.includes(d.it))paired=true;
        newFx({kind:'wobble',it:d.it,life:.32});return;}
    const from={x:d.x,y:d.y-36};
    d.it.origin=from;
    let lane=d.lane;
    if(lane===null && e.timeStamp-d.time<90 && Math.hypot(d.vx,d.vy)>.48){
        lane=nearby({x:d.x+clamp(d.vx*55,-40,40),y:d.y+clamp(d.vy*55,-40,40)});
    }
    const order=state.queues[lane]?.[0];
    if(lane!==null && Parcel.drop(state,d.it,lane)){
        if(paired && twins.includes(d.it)){
            const other=twins.find(it=>it!==d.it);
            if(order===state.queues[lane][0] && (state.items.includes(other)||state.shelf.includes(other)) && Parcel.accepts(state,other,lane)){
                other.origin=pos(other);Parcel.drop(state,other,lane);
            }
            paired=false;
        }
        drain();
    }else{
        if(lane!==null){streak=0;cheerUntil=0;newFx({kind:'shake',lane,life:.3});sound('miss');}
        newFx({kind:'return',it:d.it,from,dizzy:lane!==null,life:lane!==null?.43:.29});
    }
    delete d.it.origin;
};
canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(drag?.id===e.pointerId)cancelDrag();};
window.addEventListener('blur',cancelDrag);
function showJelly(value){
    const el=$('jelly');
    el.hidden=!Number.isSafeInteger(value)||value<0;
    el.lastElementChild.textContent=el.hidden?'':String(value);
}
if(window.parent!==window){
    try{showJelly(parent.jelly);}catch{}
    window.addEventListener('message',e=>{
        if(e.source===parent&&e.data?.type==='parcel-jelly')showJelly(e.data.jelly);
    });
}
/* 12/4 사용자 '레벨 없애봐': 판을 고르지 않고 한 번에 쭉 해요. 항로 하나(상자 몇 개)를 다 보내면 결과창 없이 다음 항로가 이어서 오고,
   하트·보낸 상자 수는 그대로 이어져요. 하트나 시간이 다 되면 끝, 최고 기록(save.bestRun)만 남아요.
   40번째 항로 뒤로는 제일 어려운 항로(33~40) 난이도로 계속 섞어서 나와요. */
let run = 0; // 이번 판에서 앞 항로들까지 보낸 상자 수
function legState(n){ return n<=40 ? Parcel.create(n,false) : Parcel.create(25+(n-41)%8+32*Math.floor((n-41)/8),true); }
function showCount(){ const n=run+(state?.packed||0); $('count').replaceChildren(pxIcon('box'),' '+n); $('count').ariaLabel='📦 '+n; }
function saveBest(){ const n=run+(state?.packed||0); if(n>(save.bestRun||0)){ save.bestRun=n; try { localStorage.setItem(key, JSON.stringify(save)); } catch { } } }
function start(n = 1, endless = false, island=false, replay=false, carry=null) { cancelDrag(); modal.close(); void endless;
    state = legState(n); state.leg = n; fx = []; ending = 0; resetMotion(); resize();
    if (carry) { state.misses = state.missBase = carry.misses; state.hearts = carry.hearts; } else run = 0;
    $('route').textContent=format(strings.routeNumber,{route:strings.route,n:String(n).padStart(2,'0')});
    $('region').textContent=strings.regions[Math.min(strings.regions.length-1,Math.floor((n-1)/8))].short;
    showCount();
    showHearts(false);
    if(!replay && !carry)departure(); // 다음 항로로 이어질 땐 버튼 없이 바로
}
function newRun(){ if(state)saveBest(); start(1,false,false,true); } // 검토: 하던 판 기록도 저장
/* 항로를 다 보냈어요: 기록하고 바로 다음 항로. 8번째 항로마다 지역 편지를 받고 다음 지역으로 가요 */
function nextLeg(){
    const s=state; if(s.status!=='done')return;
    s.status='result'; recordWin(s); saveBest(); run+=s.total; // 검토: saveBest가 state.packed를 더하니 run에 넣기 전에 저장
    const carry={misses:s.misses||0,hearts:s.hearts??3}, go=()=>start(s.leg+1,false,false,false,carry);
    go(); // 12/07: 지역 끝 편지 창도 띄우지 않아요(편지함에 모여요)
}
function frame(t) {
    const dt = clamp((t - (last || t)) / 1000, 0, .1);
    last = t;
    if (!modal.open && !document.hidden) {
        now += dt;
        if(drag){drag.lean *= Math.exp(-8*dt);drag.rest+=dt;}
        let beltDt=dt;
        if(state.status==='ready'){
            state.idle=(state.idle||0)+dt;
            beltDt=Math.max(0,state.idle-state.startDelay);
            if(state.idle>=state.startDelay)state.status='run';
        }
        Parcel.step(state, beltDt);
        drain();
        fx.forEach(f => f.t += dt);
        fx = fx.filter(f => f.t < f.life);
        if (state.status === 'done') {
            ending += dt;
            if (ending >= 1.9)
                nextLeg();
        }
        if (state.status === 'lost') {
            ending+=dt;
            if(ending>=.9)lost();
        }
        drawScene();
    }
    requestAnimationFrame(frame);
}
function page(title, name = labels[title]) {
    cancelDrag();
    const paper = $('paper'), heading = document.createElement('h2');
    heading.id = 'page-title';
    heading.textContent = title;
    if (name) heading.setAttribute('aria-label', name);
    paper.replaceChildren(heading);
    if (!modal.open) modal.showModal();
    return paper;
}
function block(root, cls) { const e = document.createElement('div'); e.className = cls; root.append(e); return e; }
const labels = Object.fromEntries(['resume','retry','map','album','soundOn','soundOff','endless','close'].map(k => [parcelIcons[k], strings[k]]));
function btn(root, text, fn, disabled = false) { let b = document.createElement('button'); b.className = 'key'; b.textContent = text; if(labels[text])b.setAttribute('aria-label', labels[text]); b.disabled = disabled; b.onclick = fn; const pn=Object.keys(parcelIcons).find(k=>window.pxHas?.(k)&&text.startsWith(parcelIcons[k])); if(pn){ if(pn==='retry')b.classList.add('pink'); const t=text.slice(parcelIcons[pn].length).trim(); b.replaceChildren(pxIcon(pn)); if(t){ const w=document.createElement('span'); w.className='rt'; w.textContent=t; b.append(w); } } root.append(b); return b; } // 12/4 '다시 시작 버튼 이상해': ↻ 글자 대신 도트 화살표
function card(root, id, cls) { let e = block(root, cls + ' post'); e.style.backgroundPosition = (id % 6 * 20) + '% ' + (Math.floor(id / 6) * 100 / 3) + '%'; return e; }
function actions(root) { return block(root, 'actions'); }
function close() { modal.close(); last = 0; }
function pause() { // 12/4 사용자 '다시 시작만': 계속하기(▶)와 다시 시작만 남겨요
    const a=actions(page(strings.pause));
    btn(a,parcelIcons.resume,close);btn(a,parcelIcons.retry+' '+strings.retry,newRun);
}
function routes() {
    const p = page(parcelIcons.map), g = block(p, 'grid');
    for (let i = 1; i <= 40; i++)
        btn(g, i + (save.stars[i] ? parcelIcons.star : ''), () => start(i), i > save.bestStage + 1);
    const a = actions(p);
    btn(a, parcelIcons.endless, () => start(1, true), save.bestStage < 10);
    btn(a, parcelIcons.close, close);
}
function album() {
    const count = icon => format(strings.albumCount, {icon, n:save.postcards.length});
    const p = page(count(parcelIcons.album), count(strings.album)), g = block(p, 'grid album');
    for (let i = 0; i < 24; i++) {
    if (save.postcards.includes(i)) {
        const e = card(g, i, 'tile');
        e.tabIndex = 0;
        e.role = 'button';
        e.ariaLabel = strings.ports[i];
        e.onclick = () => { const q = page(parcelIcons.album, strings.ports[i]); card(q, i, 'bigcard'); btn(actions(q), parcelIcons.album, album); };
        e.onkeydown = ev => { if (ev.key === 'Enter')
            e.click(); };
    }
    else {
        block(g, 'tile').textContent = parcelIcons.album;
    }
} btn(actions(p), parcelIcons.close, close); }
function clockTime(seconds){
    const hundredths=Math.round(seconds*100);
    const whole=Math.floor(hundredths/100);
    const fraction=hundredths%100;
    return Math.floor(whole/60)+':'+String(whole%60).padStart(2,'0')+
        (fraction ? '.'+String(fraction).padStart(2,'0') : '');
}
function resultRow(root,stars,values){
    const row=block(root,'result-row');
    block(row,'rule-stars').textContent=stars;
    for(const [icon,value] of values){
        const metric=block(row,'metric');
        if(icon==='jar'){ /* 놓쳐서 다시 돌아온 통 수 */
            const image=document.createElement('img');
            image.src=jars[0].src;image.alt='';image.style.cssText='width:18px;height:18px;object-fit:contain;vertical-align:-3px';metric.append(image,'↩');
        }else if({'♥':1,'⏱':1,'📦':1,'🏆':1}[icon]){ const i=pxIcon({'♥':'heart','⏱':'timer','📦':'box','🏆':'trophy'}[icon]); i.removeAttribute('aria-hidden'); i.setAttribute('role','img'); i.setAttribute('aria-label',icon); metric.append(i); }
        else metric.append(icon);
        metric.append(' '+value);
    }
}
// 마지막 상자를 싼 순간 한 번만 적어요(연출 중에 나가도 깬 기록이 남게)
function recordWin(s) {
    if (s.recorded) return;
    s.recorded = true;
    const id = (s.stage - 1) % 24;
    if (!s.endless) {
        save.bestStage = Math.max(save.bestStage, s.stage);
        save.stars[s.stage] = Math.max(save.stars[s.stage] || 0, s.stars);
    }
    if (!save.postcards.includes(id))
        save.postcards.push(id);
    try {
        localStorage.setItem(key, JSON.stringify(save));
    }
    catch { }
    if (!s.endless && s.stage % 8 === 0) award(regionIds[s.stage / 8 - 1]);
    parent?.postMessage({ type: 'parcel-done', stage: s.stage, stars: s.stars }, '*');
}
function victory() {
    const s = state;
    recordWin(s);
    cardIndex = (s.stage - 1) % 24;
    const p = page(parcelIcons.album,strings.result);
    card(p, cardIndex, 'bigcard');
    block(p, 'stars').textContent = parcelIcons.star.repeat(s.stars) + parcelIcons.emptyStar.repeat(3 - s.stars);
    resultRow(p,'',[['⏱',clockTime(s.elapsed)],['♥',s.hearts+'/3']]);
    const rules=block(p,'star-rules');
    resultRow(rules,'★',[['📦',s.total+'/'+s.total]]);
    resultRow(rules,'★★',[['♥','≥2']]);
    resultRow(rules,'★★★',[['♥','3'],['⏱','≤'+clockTime(s.starTime)]]);
    const a = actions(p);
    btn(a, parcelIcons.retry, () => start(s.stage, s.endless, false, true));
    const lastRoute = s.stage === 40 && !s.endless;
    const next = btn(a, lastRoute ? parcelIcons.map : parcelIcons.resume,
        lastRoute ? routes : () => start(s.stage + 1, s.endless));
    next.ariaLabel = lastRoute ? strings.map : strings.next;
    s.status = 'result';
    if(!s.endless && s.stage%8===0){
        const region=strings.regions[s.stage/8-1];
        const resultNodes=[...p.childNodes];
        letter(region,()=>p.replaceChildren(...resultNodes),strings.result);
    }
}
function lost() {
    const n=run+state.packed, old=save.bestRun||0; saveBest();
    const p=page(parcelIcons.retry, strings.retry); $('page-title').replaceChildren(pxIcon('retry','big')); // 12/4 제목의 ↻ 글자도 도트 화살표로
    resultRow(p,'',[state.lostBy==='hearts'?['♥','0/3']:['⏱','0:00'],['📦',n],['🏆',Math.max(n,old)]]); /* 하트·시간 중 뭐로 끝났는지, 이번에 보낸 상자, 최고 기록 */
    if(n>old && old>0){ const i=pxIcon('star','big'); i.removeAttribute('aria-hidden'); i.setAttribute('role','img'); i.setAttribute('aria-label','🎉'); block(p,'stars').replaceChildren(i); } // 새 최고 기록
    btn(actions(p),parcelIcons.retry+' '+strings.retry,newRun);
    state.status='retry';
}
$('home').onclick = () => { try { if(state)saveBest(); } catch {} try {
    if (typeof parent.closeBall === 'function') {
        parent.closeBall('home');
        return;
    }
}
catch { } history.back(); };
$('pause').onclick = pause;
$('letters').onclick=letters;
modal.addEventListener('cancel', e => { if (['result', 'retry'].includes(state.status))
    e.preventDefault(); });
document.addEventListener('visibilitychange', () => {
    last = 0;
    if (!document.hidden) return;
    try { if (audio?.state === 'running') audio.suspend().catch(() => { }); } catch { }
    if (state.status === 'run' && !modal.open) pause();
});
for(let i=0;i<strings.regions.length;i++)if(save.bestStage>=(i+1)*8)award(regionIds[i]);
{ const island=new URLSearchParams(location.search).get('from')==='island'; start(1,false,island,!island && ((save.bestRun||0)>0 || (save.bestStage||0)>0)); } // 처음 하는 사람만 곰 인사, 그다음부터는 바로 시작
Promise.allSettled([...Object.values(frames).flat(), ...Object.values(props), ...Object.values(bears), ...guests, boat, ...jars].map(image => image.decode())).then(resize);
requestAnimationFrame(frame);
