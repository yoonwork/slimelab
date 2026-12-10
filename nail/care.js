// Material is removed independently along the free edge, with a rounded file contact patch.
const shapes = ['라운드', '아몬드', '스퀘어', '스틸레토', '발레리나'];
const bufferSides = ['거친 면', '고운 면', '정리 면', '광택 면'];
let bufferSide = 0, strokeSpeed = 0, lastMoveTime = 0;
const guideEdge = (x, shape) => {
    const u = Math.abs(2 * x);
    return [-.33 + .17 * (1 - capRoot(x)), -.34 + .23 * u ** 1.7, -.255 + .022 * u ** 8,
        -.37 + .36 * u, -.30 + .23 * Math.max(0, (u - .48) / .52)][shape];
};
function naturalPlate(c, n) {
    // The buff map is interpolated before compositing, so the contact patch stays local.
    const map = polishMap(n);
    c.drawImage(map, -.5, -.5, 1, 1);
    c.fillStyle = 'rgba(118,80,77,' + n.dirt * .55 + ')';
    for (let i = 0; i < 9; i++) {
        const x = Math.sin(i * 19 + n.finger) * .41;
        c.fillRect(x, edgeAt(x, n) + .032 + (i % 3) * .009, .009, .006);
    }
}
const polishCache = new WeakMap();
function polishMap(n) {
    let m = polishCache.get(n);
    if (m)
        return m;
    m = surface(120, 180);
    let c = m.getContext('2d'), d = c.createImageData(120, 180);
    for (let y = 0; y < 180; y++)
        for (let x = 0; x < 120; x++) {
            let b = n.buff[Math.floor(y / 5) * 24 + Math.floor(x / 5)], u = x / 120, v = y / 180;
            let ridge = (.5 + .5 * Math.sin(u * 91 + Math.sin(v * 5) * .6)) ** 5;
            let highlight = Math.exp(-((u - .29 - .05 * Math.cos(v * 4)) ** 2) / .0017);
            let k = (y * 120 + x) * 4, light = b * highlight;
            d.data[k] = light > .08 ? 255 : 170;
            d.data[k + 1] = light > .08 ? 252 : 120;
            d.data[k + 2] = light > .08 ? 247 : 133;
            d.data[k + 3] = 255 * (light * .91 + ridge * (1 - b) * .018);
        }
    c.putImageData(d, 0, 0);
    polishCache.set(n, m);
    return m;
}
const foldTints=['#f8b9a8','#edb7a0','#d69e89','#c48c65','#af805f','#a06a50','#80503f','#5f3b34'];
function cuticleArt(c,n,tone){
    const tint=foldTints[tone];
    // The painted hand already contains the cuticle fold. Only draw editable details.
    n.tags.forEach((on, i) => {
        if (on) {
            let x = [-.47, .47, -.4][i], y = rootEdge(x,n);
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x + Math.sign(x) * .045, y - .036);
            c.lineTo(x + .012, y + .018);
            c.fillStyle = tint;
            c.fill();
        }
    });
    for (let d of n.drops) {
        c.beginPath();
        c.ellipse(d.x, d.y, d.r, d.r * .62, 0, 0, 7);
        c.fillStyle = '#ffd87d99';
        c.fill();
        c.strokeStyle = '#fff8cc';
        c.lineWidth = .009;
        c.stroke();
    }
}
function particles(n, q, count, chip = false) {
    for (let i=0;i<count;i++) {
        const side=Math.abs(q.x)>.13?Math.sign(q.x):(Math.random()<.5?-1:1);
        const spread=(Math.random()+Math.random()-1)*.20;
        const landing=side*(.84+spread);
        n.dust.push({x:q.x,y:q.y,startX:q.x,startY:q.y,landing,age:0,
            floor:.39+Math.abs(spread)*.31+Math.random()*.055,
            duration:.42+Math.random()*.36,r:(chip?.008:.0028)+Math.random()*.006,chip});
    }
    if (n.dust.length > 300)
        n.dust.splice(0, n.dust.length - 300);
}
function tipFileLimit(n,x,clip){
    return Math.max(0,(rootEdge(x,n)-baseEdge(x,n))*(clip?.45:.3));
}
function careStroke(n, q, last, first) {
    let { x, y } = q, dist = Math.hypot(x - last.x, y - last.y), contact = Math.abs(x) <= .58 && Math.abs(y - edgeAt(Math.max(-.5, Math.min(.5, x)), n)) < .15;
    if (tool === 'clip' || tool === 'file') {
        let clip = tool === 'clip';
        if (contact && (clip ? first : dist > 0)) {
            n.wear.forEach((v, i) => {
                let u = i / 40 - .5, weight = Math.max(0, 1 - ((x - u) / (clip ? .29 : .20)) ** 2);
                const limit = n.tip ? tipFileLimit(n,u,clip) : clip ? .44 : Math.max(0, guideEdge(u,shape)-baseEdge(u,n));
                n.wear[i] = Math.max(v, Math.min(limit, v + weight ** 2 * (clip ? .094 : dist * .075)));
            });
            n.file = Math.min(1, n.file + (clip ? .12 : dist * .15));
            n.shape = shape;
            particles(n, q, clip ? 11 : 6, clip);
            audio(clip ? 'tick' : 'file');
            dirty(n);
        }
    }
    else if (tool === 'dust' || tool === 'towel') {
        for (const d of n.dust) {
            if (!d.sweep && Math.hypot(d.x-x,d.y-y)<.34) {
                d.sweep=.001; d.vx=(Math.sign(x-last.x)||Math.sign(d.x)||1)*(.4+Math.random());
            }
        }
        if (contains(n, x, y) || y > .3)
            n.dirt = Math.max(0, n.dirt - dist * .9);
        if (tool === 'towel') {
            n.drops = [];
            n.oil *= .98;
        }
        audio('wipe');
    }
    else if (tool === 'soak') {
        if (first) {
            n.soaked = Math.max(.01, n.soaked);
            n.soakStart = performance.now();
            audio('wet');
        }
    }
    else if (tool === 'push') {
        if (y > .12 && Math.abs(x) < .6)
            n.push = Math.min(1, n.push + dist * (n.soaked >= .95 ? 2.4 : 1.5));
        audio('wet');
    }
    else if (tool === 'nip') {
        {
            [-.47, .47, -.4].forEach((u, i) => { if (n.tags[i] && Math.hypot(x - u, y - rootEdge(u,n)) < .24) {
                n.tags[i] = false;
                particles(n, q, 1, true);
                audio('tick');
            } });
        }
    }
    else if (tool === 'buffer') {
        if (dist && contains(n, x, y)) {
            for (let j = 0; j < 36; j++)
                for (let i = 0; i < 24; i++) {
                    let d = ((i / 23 - .5 - x) / .27) ** 2 + ((j / 35 - .5 - y) / .16) ** 2;
                    if (d < 1)
                        n.buff[j * 24 + i] = Math.max(n.buff[j * 24 + i], Math.min([.27, .51, .76, 1][bufferSide], n.buff[j * 24 + i] + dist * (1 - d) * (.65 + bufferSide * .33)));
                }
            polishCache.delete(n);
            audio('file');
        }
    }
    else if (tool === 'oil') {
        if (first && contains(n, x, y) && n.drops.length < 8)
            n.drops.push({ x, y, r: .075 });
        for (const d of n.drops)
            if (Math.hypot(x - d.x, y - d.y) < .27) {
                d.r -= dist * .11;
                n.oil = Math.min(1, n.oil + dist * .5);
            }
        n.drops = n.drops.filter(d => d.r > .012);
        audio('wet');
    }
    else
        return false;
    return true;
}
const powderGrain=surface(24,24);
{
    const g=powderGrain.getContext('2d'),wash=g.createRadialGradient(11,10,1,12,12,12);
    wash.addColorStop(0,'#fff5de');wash.addColorStop(.5,'#ffe0cfce');wash.addColorStop(1,'#e6b9b400');
    g.fillStyle=wash;g.fillRect(0,0,24,24);
}
function drawCare(c, n, t, dt) {
    let moving = false;
    if ((tool === 'file' || tool === 'clip') && typeof active !== 'undefined' && active) { // 안내선은 갈고 깎는 동안에만
        c.beginPath();
        for (let i = 0; i <= 60; i++) {
            let x = i / 60 - .5;
            c.lineTo(x,n.tip?baseEdge(x,n)+tipFileLimit(n,x,tool==='clip'):guideEdge(x,shape));
        }
        c.setLineDash([.023, .025]);
        c.lineWidth = .012;
        c.strokeStyle = '#994b7799';
        c.stroke();
        c.setLineDash([]);
    }
    for (const d of n.dust) {
        if(d.sweep){
            d.sweep+=dt;d.x+=d.vx*dt;d.y-=dt*.32;
            moving=true;
        } else {
            if(d.landing===undefined){
                d.startX=d.x;d.startY=d.y;d.age=0;d.duration=.5;
                d.landing=(Math.sign(d.x)||1)*(.76+Math.random()*.19);d.floor=.42+Math.random()*.05;
            }
            d.age=Math.min(d.duration,d.age+dt);
            const f=d.age/d.duration;
            d.x=d.startX+(d.landing-d.startX)*(1-(1-f)**2);
            d.y=d.startY+(d.floor-d.startY)*f*f-.12*Math.sin(f*Math.PI);
            moving=moving || f<1;
        }
        const r=Math.max(.002,Math.min(.014,d.r))*(d.sweep?1.7+d.sweep*5:1.65);
        c.globalAlpha=.88*Math.max(0,1-(d.sweep||0)/.42);
        c.drawImage(powderGrain,d.x-r,d.y-r*.6,2*r,1.2*r);
    }
    c.globalAlpha=1;
    if(n.dust.some(d=>d.sweep>=.42)) n.dust=n.dust.filter(d=>!(d.sweep>=.42));
    if (tool === 'soak' && n.soaked) {
        const soak = Math.min(1, (performance.now() - (n.soakStart || 0)) / 1100);
        if (soak > n.soaked) {
            n.dirt = Math.max(0, n.dirt - (soak - n.soaked) * .55);
            n.soaked = soak;
        }
        moving = true;
    }
    return moving;
}

// The back shell, finger, then water and front shell are composited in depth order.
function immersion(n,t) {
    return n.soakStart ? Math.max(0,Math.min(1,(t-n.soakStart)/550)) : 0;
}
function drawBowl(c,n,front,t) {
    const im=toolImages[3];
    if(!im.naturalWidth)return;
    const dip=immersion(n,t);
    c.save();
    c.translate(-1.01,-.85+.16*dip);c.scale(2.02,.74);
    c.imageSmoothingEnabled=true;
    if(!front){ c.globalAlpha=.6;c.drawImage(im,0,0,1,1);c.restore();return; }
    // 옆에서 본 유리 볼: 물이 담긴 만큼 옅은 하늘색, 잔물결과 물방울
    c.save();c.beginPath();c.moveTo(.085,.36);c.lineTo(.915,.36);c.bezierCurveTo(.88,.72,.80,.93,.69,.95);c.lineTo(.31,.95);c.bezierCurveTo(.20,.93,.12,.72,.085,.36);c.closePath();
    const water=c.createLinearGradient(0,.36,0,.95);water.addColorStop(0,'#bdeefa8c');water.addColorStop(1,'#7fd3ea78');c.fillStyle=water;c.fill();c.clip();
    for(let i=0;i<12;i++){const travel=(t*.0004+i*.193)%1,x=.5+.33*Math.sin(i*13.7)+.01*Math.sin(travel*6+i);c.beginPath();c.arc(x,.9-.5*travel,.006+(i%4)*.003,0,7);c.strokeStyle='#ffffffb0';c.lineWidth=.004;c.stroke();}
    c.restore();
    const wave=(t/1800)%1;
    c.beginPath();c.ellipse(.5,.36,.415,.05,0,0,7);c.fillStyle='#e3f9ff9c';c.fill();
    c.beginPath();c.ellipse(.5,.36,.10+.30*wave,.012+.036*wave,0,0,7);c.strokeStyle='rgba(255,255,255,'+(.9-wave*.8)+')';c.lineWidth=.006;c.stroke();
    c.globalAlpha=.88;c.drawImage(im,0,0,1,1);
    c.restore();
}
