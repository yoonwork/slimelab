// The atlas order is part of the draft format. Append new variants after existing ranges.
const MicroParts = (() => {
    const title = '자잘한 파츠';
    const jars = '캐비어 비즈|작은 진주|원형 스톤|컷 스톤|하트·별·달|스팽글|꽃과 잎|나비와 클로버|작은 과일|곰과 발바닥|메탈 포일|조개와 오팔|체인과 스터드|거품과 구름'.split('|');
    const counts = [16,6,12,48,18,16,14,10,9,9,24,11,12,10];
    const starts = counts.map((_, i) => counts.slice(0,i).reduce((a,b) => a+b,0));
    const atlas=new Image();
    let atlasLoad;
    function prepareAtlas(){
        if(!atlasLoad)atlasLoad=(async()=>{
            if(location.protocol==='file:'){
                await loadArtScript('art/micro/print.js');atlas.src=microPrintAtlas;
            }else atlas.src='art/micro/parts.webp';
            await atlas.decode();
        })().catch(error=>{atlasLoad=null;throw error;});
        return atlasLoad;
    }
    function atlasReady(){
        if(!atlasLoad)prepareAtlas().catch(()=>{});
        return atlas.naturalWidth>0;
    }
    const tiles = new WeakMap(), drops = new WeakMap(), sprites = [];
    const points = new Map();
    let jar = 0, mode = 0, gesture = null, recent = [], variant = null, cueTimer;
    try {
        const ids = JSON.parse(localStorage.getItem('slimelab.micro.recent'));
        if (Array.isArray(ids)) recent = [...new Set(ids.filter(i => Number.isInteger(i) && jars[i]))];
        jar = recent[0] ?? 0;
    } catch {}
    const order = () => [...new Set([...recent,...jars.keys()])];
    const jarIcon = i => '<i aria-hidden="true" class="micro-jar" style="background-position:'+((i%7)*100/6)+'% '+(i<7?0:100)+'%"></i>';
    function useJar(i) {
        tool='micro';jar = i; variant = null;
        recent = [i,...recent.filter(x => x!==i)];
        try { localStorage.setItem('slimelab.micro.recent',JSON.stringify(recent)); } catch {}
        update();
        document.querySelector('.micro-jars')?.scrollTo(0,0);
    }
    function controls(row) {
        const shelf = row(title,'bottles micro-jars');
        order().forEach(i => button(shelf,jars[i],jarIcon(i),jar===i,()=>useJar(i),'micro-pot'));
        mode = 0; // 11/26 사용자: 무슨 뜻인지 모를 도구 줄은 빼고 뿌리기만(되돌리기로 지워요)
    }
    // Quantized positions and sizes use 1/4096 nail width/length. Rotation is one byte.
    // Seed determines the default angle, mixed size and variation; exact edits are retained.
    const unit = 4096, tau = 2*Math.PI;
    const quant = value => Math.round(value*unit);
    function read(saved) {
        if(!Array.isArray(saved?.p) || !Number.isInteger(saved.seed))return;
        const p=saved.p.slice(0,400).filter(a=>Array.isArray(a)&&(a.length===5||a.length===6&&a[5]>=80&&a[5]<=246)&&a.every(Number.isInteger)
            &&a[0]>=0&&a[0]<215&&Math.abs(a[1])<=unit&&Math.abs(a[2])<=unit&&a[3]>=40&&a[3]<=400&&a[4]>=0&&a[4]<256);
        return {seed:saved.seed>>>0,p};
    }
    function sprite(id) {
        if(!sprites[id]){
            const tile=surface(80,80), c=tile.getContext('2d');
            c.drawImage(atlas,id%16*80,Math.floor(id/16)*80,80,80,0,0,80,80);
            sprites[id]=tile;
        }
        return sprites[id];
    }
    function stamp(g,p,aspect,fall=0) {
        const [id,x,y,width,angle]=p, size=width/unit;
        g.save();g.translate(x/unit,y/unit-fall/aspect);g.scale(1,1/aspect);
        g.rotate(angle*tau/256);
        g.drawImage(sprite(id),-size/2,-size/2,size,size);
        g.restore();
    }
    function pickAt(n,q,aspect,visible){
        if(!n.micro?.p.length||!atlasReady()||!contains(n,q.x,q.y))return;
        return n.micro.p.findLast(p=>Math.hypot(p[1]/unit-q.x,(p[2]/unit-q.y)*aspect)<=p[3]/unit*.71
            && visible(g=>stamp(g,p,aspect)));
    }
    function draw(g,n,aspect,still) {
        if(!n.micro?.p.length||!atlasReady())return;
        const p=n.micro.p, now=performance.now();
        const flying=still?null:drops.get(n);
        if(flying)for(const [item,at] of flying)if(now-at>=220)flying.delete(item);
        const airborne=flying?.size||0;
        const selected=!still && g.canvas===plateLayer && gesture?.n===n ? gesture.selected : -1;
        // Exports use the settled list even while the live surface animates.
        let cache=tiles.get(n);
        const transform=g.getTransform();
        const desired=Math.hypot(transform.a,transform.b);
        const w=desired>1100?1600:desired>480?1024:desired>240?512:256;
        if(!cache || cache.tile.width<w || Math.abs(cache.aspect/aspect-1)>.015){
            cache={aspect,tile:surface(w,Math.round(w*aspect)),list:null,baked:new Set()};
            tiles.set(n,cache);
        }
        if(cache.list!==p || cache.airborne!==airborne || cache.selected!==selected){
            const tile=cache.tile, c=tile.getContext('2d');
            c.setTransform(tile.width,0,0,tile.height,tile.width/2,tile.height/2);
            const settled=new Set(p.filter((item,i)=>i!==selected && !flying?.has(item)));
            // Appending or landing only stamps new sprites. Erasing invalidates the old layer.
            for(const item of cache.baked)if(!settled.has(item)){
                c.clearRect(-.5,-.5,1,1);cache.baked.clear();break;
            }
            for(const item of settled)if(!cache.baked.has(item))stamp(c,item,aspect);
            cache.baked=settled;cache.list=p;cache.airborne=airborne;cache.selected=selected;
        }
        g.drawImage(cache.tile,-.5,-.5,1,1);
        if(airborne){
            for(const [item,at] of flying){
                const t=Math.min(1,(now-at)/220);
                const height=t<.7?.09*(1-(t/.7)**2):.014*Math.sin((t-.7)*Math.PI/.3);
                stamp(g,item,aspect,height);
            }
            requestDraw();
        }
    }
    // Only the narrow sidewall of a raised part can show beyond the plate.
    function edgeRelief(g,n,aspect) {
        const cache=tiles.get(n);
        if(!cache || !n.micro?.p.length)return;
        g.save();
        outline(g,n);g.rect(-.57,-.58,1.14,1.16);g.clip('evenodd');
        g.translate(.0018,.003/aspect);outline(g,n);g.clip();
        g.globalAlpha*=.68;g.drawImage(cache.tile,-.5,-.5,1,1);
        g.restore();
    }
    function accepts(n,p,aspect,skip) {
        const x=p[1]/unit,y=p[2]/unit;
        if(!contains(n,x,y))return false;
        // Bounding circles limit linear overlap to 30% of the smaller diameter.
        return !n.micro?.p.some((a,i)=>i!==skip && Math.hypot(a[1]-p[1],(a[2]-p[2])*aspect)<
            (a[3]+p[3])*.5-.30*Math.min(a[3],p[3]));
    }
    function commit(list,overlayOnly=false) {
        const g=gesture;
        if(!g.changed){remember();g.changed=true;}
        g.n.micro={seed:g.seed,p:list};
        if(overlayOnly)scheduleFrame();else requestDraw();
    }
    function add(q,sprinkle=false) {
        const g=gesture, n=g.n, list=n.micro?.p||[];
        if(list.length>=400)return -1;
        const rand=seeded(g.seed), r=sprinkle?Math.sqrt(rand())*.085:0, theta=rand()*tau;
        const id=mode===1&&variant!==null?variant:starts[jar]+Math.floor(rand()*counts[jar]);
        const base=jar<=1?.022:jar<=3?.028:.039;
        const size=base+rand()*(jar<=1?.012:jar<=3?.024:.021);
        const p=[id,quant(q.x+Math.cos(theta)*r),quant(q.y+Math.sin(theta)*r/g.aspect),quant(size),Math.floor(rand()*256)];
        g.seed=(Math.imul(1664525,g.seed)+1013904223)>>>0;
        if(!accepts(n,p,g.aspect))return -1;
        if(sprinkle){
            const x=Math.max(0,Math.min(GW-1,Math.floor((p[1]/unit+.5)*GW)));
            const y=Math.max(0,Math.min(GH-1,Math.floor((p[2]/unit+.5)*GH)));
            const cell=y*GW+x;

        }
        commit([...list,p]);
        if(sprinkle&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
            if(!drops.has(n))drops.set(n,new Map());
            drops.get(n).set(p,performance.now());
        }
        return list.length;
    }
    function hit(q){
        let best=-1, distance=Infinity;
        for(const [i,p] of (gesture.n.micro?.p||[]).entries()){
            const d=Math.hypot(p[1]/unit-q.x,(p[2]/unit-q.y)*gesture.aspect);
            if(d<=p[3]/unit*.6+.012 && d<distance){distance=d;best=i;}
        }
        return best;
    }
    function sweep(q){
        const g=gesture,p=g.n.micro?.p||[];
        const rest=p.filter(a=>Math.hypot(a[1]/unit-q.x,(a[2]/unit-q.y)*g.aspect)>.09);
        if(rest.length!==p.length)commit(rest);
    }
    function apply(q){
        if(mode===0){for(let j=0;j<3;j++)add(q,true);}
        if(mode===2)add(q);
        if(mode===4)sweep(q);
    }
    function travel(q){
        const g=gesture,dx=q.x-g.last.x,dy=q.y-g.last.y,length=Math.hypot(dx,dy*g.aspect);
        // Carry the unused arc length across pointer samples, including tight curves.
        const step=mode===2?.066:.045;
        for(let d=step-g.remainder;d<=length;d+=step)
            apply({x:g.last.x+dx*d/length,y:g.last.y+dy*d/length});
        g.remainder=(g.remainder+length)%step;g.last=q;
    }
    function replace(p){
        const g=gesture,list=g.n.micro?.p;
        if(!list||!accepts(g.n,p,g.aspect,g.selected))return;
        const next=list.slice();next[g.selected]=p;commit(next,true);
    }
    function pair(){
        const [a,b]=points.values(),dx=b.x-a.x,dy=b.y-a.y;
        return {d:Math.max(1,Math.hypot(dx,dy)),a:Math.atan2(dy,dx)};
    }
    function wetCue(){
        const el=$('cue');el.classList.add('micro-wet');el.hidden=false;el.textContent=t('젖은 젤 위에 뿌려 주세요');
        clearTimeout(cueTimer);cueTimer=setTimeout(()=>{el.classList.remove('micro-wet');refreshCue();},1600);
    }
    function down(e){
        if(category!==9||tool==='partErase'||cureUntil||placing||!$('dialog').hidden)return;
        const pos=position(e),i=zoomed?index:nearest(pos);
        if(!gesture&&i<0)return;
        e.stopImmediatePropagation();cv.setPointerCapture(e.pointerId);
        if(points.size>=2)return;
        points.set(e.pointerId,pos);
        if(gesture){
            if(mode===1&&gesture.selected>=0&&points.size===2){
                gesture.pinch={...pair(),p:gesture.n.micro.p[gesture.selected]};
            }
            return;
        }
        index=i;
        const q=local(pos,i),n=set[i],p=screenPlate(i);
        gesture={n,i,primary:e.pointerId,aspect:p.h/p.w,last:q,remainder:0,selected:-1,
            seed:n.micro?.seed??(Math.random()*4294967296)>>>0,changed:false};
        // 11/25: 마른 손톱·맨손톱에도 뿌려져요(안내 글 없이)
        if(mode===1){
            let selected=hit(q);
            if(selected<0)selected=add(q);
            gesture.selected=selected;requestDraw();
            if(selected>=0){
                const item=n.micro.p[selected];
                gesture.offset={x:item[1]/unit-q.x,y:item[2]/unit-q.y};
            }
        }else if(mode===3){
            const at=hit(q);
            if(at>=0)commit(n.micro.p.filter((_,i)=>i!==at));
        }else apply(q);
    }
    function move(e){
        if(!points.has(e.pointerId)||!gesture)return;
        e.stopImmediatePropagation();
        const g=gesture,pos=position(e);points.set(e.pointerId,pos);
        if(g.dry||category!==9)return;
        if(g.pinch&&points.size<2)return;
        const q=local(pos,g.i);
        if(g.pinch&&points.size===2){
            const m=pair(),s=g.pinch,p=s.p.slice();
            const base=p[5]??p[3];p[5]=base;
            p[3]=Math.round(Math.max(base*.6,Math.min(base*1.6,s.p[3]*m.d/s.d)));
            p[4]=(Math.round(s.p[4]+(m.a-s.a)*256/tau)+512)%256;replace(p);
        }else if(e.pointerId===g.primary){
            if(mode===1&&g.selected>=0){
                const p=g.n.micro.p[g.selected].slice();
                p[1]=quant(q.x+g.offset.x);p[2]=quant(q.y+g.offset.y);replace(p);
            }else if(mode!==3)travel(q);
        }
    }
    function held(c,pos){
        if(!gesture || ![1,3,4].includes(mode))return;
        renderBenchTool(c,points.get(gesture.primary)||pos,mode===4?'fan_brush':'tweezers',
            Math.min(150,W*.33),14,'#f2cbd5',0,1);
    }
    function end(e){
        if(!points.has(e.pointerId))return;
        e.stopImmediatePropagation();
        if(e.type==='pointerup'&&points.size===1&&gesture?.primary===e.pointerId)move(e);
        points.delete(e.pointerId);
        if(points.size)return;
        if(gesture?.changed){
            drops.get(gesture.n)?.forEach((_,p,m)=>{if(!gesture.n.micro.p.includes(p))m.delete(p);});
            $('undo').disabled=false;saveDraft();
        }
        gesture=null;requestDraw();
    }
    function setup(){
        cv.addEventListener('pointerdown',down,true);cv.addEventListener('pointermove',move,true);
        for(const name of ['pointerup','pointercancel','lostpointercapture'])cv.addEventListener(name,end,true);
        atlas.addEventListener('load',requestDraw);
    }
    function open(){atlasReady();category=9;group=1;tool='micro';sub='';chosen=null;audio('click');update();}
    // Fixed flakes stay in the pigment. Only exposed surface facets need a live pass.
    function exposed(n){return !(n.pattern||n.stamp||n.page||n.items.length||n.marks.length);}
    function surfaceLight(c,n,p,tilt,shimmer){
        const item=gesture?.n===n && gesture.selected>=0 ? n.micro?.p[gesture.selected] : null;
        const light=shimmer && exposed(n) && surfaceGlints(n).length;
        if(!light&&!item)return;
        const [x,y,w,h,a]=plateFor(n,p);
        c.save();c.translate(x,y);c.rotate(a);c.scale(w,h);outline(c,n);c.clip();
        if(light)glints(c,n,tilt);
        if(item && atlas.naturalWidth)stamp(c,item,h/w);
        c.restore();
    }
    function glints(c,n,tilt){
        const time=performance.now()*.0007;
        for(const p of surfaceGlints(n)){
            const facet=p.spin+tilt*2.6+.24*Math.sin(time+p.spin);
            const flash=Math.max(0,Math.cos(facet))**14;
            c.save();c.translate(p.x+tilt*p.depth*.002,p.y);c.scale(1,1/p.aspect);c.rotate(p.spin*.25);
            if(p.kind===2){
                c.globalAlpha=.23+.17*flash;c.fillStyle='hsl('+((190+p.spin*28+tilt*37)%360)+' 70% 81%)';
                c.fillRect(-.004,-.003,.008,.006);
            }
            c.globalAlpha=.15+.78*flash;
            flake(c,0,0,p.kind>=4?.013:.004+p.depth*.004,p.kind||0,Math.floor(p.spin*2),p.col);
            if(flash>.5 && p.depth>.48){c.globalAlpha=flash*.9;crossGlint(c,0,0,.005+.009*flash);}
            c.restore();
        }
    }
    return {title,jarIcon,open,prepareAtlas,controls,setup,draw,read,glints,held,exposed,surfaceLight,edgeRelief,pickAt,stamp};
})();
