const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const partArrivals=new WeakMap(),finishedSweeps=new WeakMap();
function arrivePart(item){if(!reducedMotion.matches)partArrivals.set(item,performance.now());}
function finishSparkle(n){
    if(reducedMotion.matches)return;
    finishedSweeps.set(n,performance.now());
    cheerHosts();
}
// Service state lives on each nail so switching fingers, undo and album restore agree.
const lengths = ['짧게', '중간', '길게'];
const seasons = ['봄', '여름', '가을', '겨울'];
const palettes = [[0, 9, 6, 1], [7, 6, 8, 4], [3, 5, 4, 10], [8, 9, 11, 1]];
const removalSteps = ['표면 갈기', '솜 얹기', '포일 감기', '불리는 중', '밀어내기', '닦기'];
const extensionSteps = ['끝 맞추기', '젤 쌓기', '이음 메우기', '램프 굽기', '끝 자르기', '모양 갈기'];
const reactions = new WeakMap();
const curls = new WeakMap();
function usedPolish(i, hue) {
    return {stage:0, hue, scuffs:[], until:0, cells:Array(48).fill(1)};
}
function plateFor(n,p) {
    if(p.front)return p;
    if(n.tip){
        const h=p[3]*handLength[n.tip.length],shift=(h-p[3])*(typeof n.tip.shape==='number'?.49:.5);
        return [p[0]+Math.sin(p[4])*shift,p[1]-Math.cos(p[4])*shift,p[2]*(n.tip.shape==='flare'?flareWidth:1),h,p[4]];
    }
    if (!n.ext || n.ext.stage < 2) return p;
    const extra = [.10,.23,.37][n.ext.length], shift = p[3]*extra/2;
    return [p[0]+Math.sin(p[4])*shift,p[1]-Math.cos(p[4])*shift,p[2],p[3]*(1+extra),p[4]];
}
function react(n,kind) {
    const now=performance.now(), last=reactions.get(n);
    if(kind==='shine')clapUntil=now+1050;
    if (!last || now-last.start>850) reactions.set(n,{kind,start:now});
}
function oldStage(n) {
    if (n.old?.stage===3 && Date.now()>=n.old.until) n.old.stage=4;
    return n.old?.stage;
}
function cellPos(k) {return {x:(k%8+.5)/8-.5,y:(Math.floor(k/8)+.5)/6-.5};}
function removalStroke(n,q,last,first) {
    const o=n.old, stage=oldStage(n);
    if (!o || active?.serviceStage!==stage) return;
    // A peeling stroke can cross a filed edge and lift its last fragment.
    if(stage<4 ? !contains(n,q.x,q.y) : Math.abs(q.x)>.55 || Math.abs(q.y)>.56) return;
    const dist=Math.hypot(q.x-last.x,q.y-last.y);
    if (stage===0 && dist>.005) {
        o.scuffs.push({x:q.x,y:q.y});
        particles(n,q,1);
        n.dust.at(-1).color=colors[o.hue];
        audio('file');
        if(o.scuffs.length>=32) o.stage++;
    } else if(first && (stage===1 || stage===2)) {
        o.stage++;
        if(stage===2) o.until=Date.now()+2400;
        audio(stage===1?'wet':'foil');
    } else if(dist>.004 && stage>=4) {
        for(let k=0;k<48;k++) {
            const p=cellPos(k);
            if(o.cells[k] && Math.hypot(p.x-q.x,(p.y-q.y)*1.5)<.23) {
                o.cells[k]=0;
                if(stage===4 && k%2===0) {
                    let list=curls.get(n)||[];
                    list.push({x:p.x,y:p.y,t:performance.now(),bend:.65+(k%7)*.09,hue:o.hue,dir:q.x>=last.x?1:-1});
                    curls.set(n,list);
                }
            }
        }
        audio(stage===4?'peel':'wipe');
        if(!o.cells.some(Boolean)) {
            if(stage===4){o.stage=5;o.cells=o.cells.map((_,k)=>k%5===2?1:0);}
            else {delete n.old;curls.delete(n);n.dust=[];audio('ding');}
        }
    }
}
function ellipse(c,x,y,rx,ry,fill) {
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
}
function oldArt(c,n,images) {
    const o=n.old;
    if(!o) return;
    c.save();outline(c,n);c.clip();
    c.beginPath();
    // A shallow arc leaves a crescent of natural bed near the cuticle.
    c.moveTo(-.52,-.52);c.lineTo(.52,-.52);c.lineTo(.52,.18);
    c.bezierCurveTo(.39,.49,-.36,.49,-.52,.19);c.closePath();
    c.clip();
    c.beginPath();c.rect(-.55,-.55,1.1,1.1);
    for(const [x,rx,depth] of [[-.22,.065,.022],[.31,.09,.032]]){
        const edge=edgeAt(x,n);
        c.moveTo(x+rx,edge);c.ellipse(x,edge,rx,depth,0,0,Math.PI*2);
    }
    c.clip('evenodd');
    if(o.stage>=4){
        c.beginPath();
        o.cells.forEach((on,k)=>{if(on){const p=cellPos(k);c.moveTo(p.x+.092,p.y);c.ellipse(p.x,p.y,.092,.115,0,0,Math.PI*2);}});
        c.clip();
    }
    if(o.stage===5) {
        c.fillStyle='#fff3e488';c.fillRect(-.5,-.5,1,1);
    } else {
        c.fillStyle=colors[o.hue];c.fillRect(-.5,-.5,1,1);
        c.save();c.rotate(.14);
        const glint=c.createLinearGradient(-.32,0,-.18,0);
        glint.addColorStop(0,'#ffffff00');glint.addColorStop(.46,'#fff5f5a0');glint.addColorStop(1,'#ffffff00');
        c.fillStyle=glint;c.beginPath();c.ellipse(-.25,-.13,.065,.28,0,0,Math.PI*2);c.fill();c.restore();
        for(let i=0;i<15;i++) {
            const x=(i*.381+n.finger*.13)%1-.5,y=(i*.619)%1*.9-.49;
            ellipse(c,x,y,.025,.014,'#ffe1c788');
        }
        const charm=images[(n.finger+1)%5];
        if(n.finger===1 && charm?.naturalWidth){c.globalAlpha=.69;c.drawImage(charm,-.14,-.1,.31,.19);c.globalAlpha=1;}
        for(const s of o.scuffs){c.fillStyle='#eee0dc88';c.fillRect(s.x-.075,s.y,.15,.007);}
    }
    c.restore();
}
function oldWrap(c,n) {
    const o=n.old;
    if(o && o.stage>=2 && o.stage<=3) {
        ellipse(c,0,-.02,.49,.38,'#debec9');ellipse(c,-.014,-.04,.465,.36,'#fff7ed');
        for(let i=0;i<38;i++) ellipse(c,Math.sin(i*43)*.36,Math.cos(i*17)*.24,.025,.012,'#eadddc');
        if(o.stage===3) {
            const g=c.createLinearGradient(-.51,0,.51,-.1);
            ['#9e3866','#fd89b2','#ffe1f0','#e967a2','#9f345f'].forEach((s,i)=>g.addColorStop(i/4,s));
            c.fillStyle=g;c.fillRect(-.52,-.29,1.04,.56);
            for(let i=0;i<8;i++){c.fillStyle=i%2?'#ffd8eb':'#bc497e';c.fillRect(-.5+i*.132,-.27+(i%3)*.04,.016,.44);}
            for(let i=0;i<10;i++) ellipse(c,Math.sin(i*18)*.39,-.31-((performance.now()*.0002+i*.071)%.2),.025,.015,'#fff1f9');
        }
    }
}
function extension(n,method,len,sh) {
    n.ext={method,length:len,shape:sh,stage:0,ridge:Array(12).fill(1),build:Array(12).fill(0)};
}
function serviceStroke(n,q,last,first) {
    if(tool==='strip'){removalStroke(n,q,last,first);return true;}
    if(tool!=='extend') return false;
    const e=n.ext;
    if(!e || active?.serviceStage!==e.stage) return true;
    const d=Math.hypot(q.x-last.x,q.y-last.y);
    if(e.stage===1 || e.stage===2) {
        const y=e.stage===1?-.54:-.28;
        if(Math.abs(q.y-y)<.17 && d && Math.abs(q.x)<.64) {
            const building=e.stage===1, map=building?e.build:e.ridge;
            for(let i=0;i<map.length;i++){
                const weight=Math.max(0,1-Math.abs((i+.5)/12-.5-q.x)/.24);
                map[i]=Math.max(0,Math.min(1,map[i]+(building?1:-1)*weight*d*6));
            }
            if(map.every(v=>building?v>.90:v<.08)){e.stage++;audio('ding');}
            else audio('wet');
        }
    } else if(e.stage===4 || e.stage===5) {
        const clipping=e.stage===4;
        if(Math.abs(q.x)<.56 && Math.abs(q.y-edgeAt(Math.max(-.5,Math.min(.5,q.x)),n))<.16 && (clipping?first:d>0)) {
            n.wear.forEach((v,i)=>{
                const x=i/40-.5, target=Math.max(0,guideEdge(x,e.shape)-baseEdge(x,n));
                const weight=Math.max(0,1-Math.abs(x-q.x)/(clipping?.45:.25));
                n.wear[i]=Math.min(target,v+weight*(clipping?.055:d*.45));
            });
            particles(n,q,clipping?4:1,clipping);audio(clipping?'tick':'file');
            if(clipping || n.wear.every((v,i)=>guideEdge(i/40-.5,e.shape)-edgeAt(i/40-.5,n)<.025)) e.stage++;
            n.shape=e.shape;dirty(n);
        }
    }
    return true;
}
function extensionOverlay(c,n,working) {
    const e=n.ext;if(!e) return;
    if((e.stage===0 || e.stage>=4) && !working)return;
    if(e.stage<=1){
        const isForm=e.method==='form', follow=working && active?.tip;
        let x=follow?active.last.x:0,y=follow?active.last.y:e.stage===0?-.70:-.48;
        c.save();c.translate(x,y);if(follow)c.rotate(active.angle||0);
        c.fillStyle=isForm?'#ffe5b8':'#fbe8ffae';c.strokeStyle=isForm?'#aa7949':'#b26791';c.lineWidth=.014;
        c.beginPath();c.moveTo(-.41,.09);c.quadraticCurveTo(0,.19,.41,.09);c.lineTo(.34,-.15);c.quadraticCurveTo(0,-.29,-.34,-.15);c.closePath();c.fill();c.stroke();
        if(isForm){c.clip();c.fillStyle='#bc875d';for(let i=-4;i<=4;i++)c.fillRect(i*.095,-.24,.008,.4);for(let i=-3;i<=1;i++)c.fillRect(-.43,i*.07,.86,.005);}
        c.restore();
        if(e.stage===1){c.save();outline(c,n);c.clip();e.build.forEach((v,i)=>{c.fillStyle='rgba(248,183,207,'+v*.93+')';c.fillRect(i/12-.5,-.65,1/12+.002,.24);});c.restore();}
    } else if(e.stage===2) {
        c.save();outline(c,n);c.clip();
        e.ridge.forEach((v,i)=>{c.fillStyle='rgba(166,91,127,'+v*.8+')';c.fillRect(i/12-.5,-.28+Math.cos(i*.55)*.012,.085,.009+v*.015);});c.restore();
    } else if(working && (e.stage===4 || e.stage===5)) {
        c.beginPath();for(let i=0;i<=50;i++)c.lineTo(i/50-.5,guideEdge(i/50-.5,e.shape));c.strokeStyle='#a74b7899';c.lineWidth=.009;c.setLineDash([.027,.022]);c.stroke();c.setLineDash([]);
    }
}
function serviceArt(c,n,t) {
    let move=false;
    if(n.old?.stage===3){
        const interval=Math.floor((n.old.until-Date.now())/550);
        if(oldStage(n)===4){audio('ding');update();}
        else if(n.old.bubble!==interval){n.old.bubble=interval;audio('bubble');}
        move=true;
    }
    const list=(curls.get(n)||[]).filter(s=>t-s.t<800);
    if(list.length){
        curls.set(n,list);move=true;
        for(const s of list){
            const a=Math.max(0,(t-s.t)/800);
            c.save();c.translate(s.x+s.dir*a*.33,s.y-a*.16+a*a*.62);c.rotate((a+s.bend-.85)*s.dir);c.scale(s.bend,1);
            c.globalAlpha=1-a;c.strokeStyle=colors[s.hue];c.lineWidth=.035;c.beginPath();c.moveTo(-.06,0);c.bezierCurveTo(.075,-.075,.14,.044,.055,.038);c.stroke();c.lineWidth=.007;c.strokeStyle='#fff0dccc';c.stroke();c.restore();
        }
    }
    const r=reactions.get(n);
    if(r && t-r.start<650){move=true;if(r.kind==='shine'){
        const u=(t-r.start)/650,x=u-.5;c.fillStyle='#fff6eb';for(const [dx,y] of [[0,-.12],[.13,.06]]){
            const radius=.035*Math.sin(Math.PI*u);c.beginPath();for(let j=0;j<8;j++){const a=j*Math.PI/4,r=j%2?radius*.21:radius;c.lineTo(x+dx+Math.cos(a)*r,y+Math.sin(a)*r*.65);}c.closePath();c.fill();
        }
    }}
    return move;
}
