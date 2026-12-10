// Library IDs are stored directly in nail.items. Numeric IDs still address the original artwork.
const familyNames=['보석','진주와 금박','하트·별·메탈·레진','동물','디저트와 사탕','과일과 젤리','바다','꽃','단추와 조약돌'];
const polishNames=['밀키·누드','핑크','레드·체리','오렌지·옐로','그린·민트','블루·네이비','라벤더·퍼플','무채색·브라운'];
const finishNames=['크림','시럽 젤리','글리터','진주 쉬머','미러 크롬','캣아이','매트','오로라'];
const polishEffects=['','jelly','glitter','pearl','chrome','line','matte','aurora'];
const parts=CRAFT_PARTS;
const partsById=new Map(parts.map(p=>[p.id,p]));
function partFamily({category:c,label:s}){
    if(/단추|조약돌/.test(c))return 8;
    if(/꽃 패키지/.test(c))return 7;
    if(/바다|해변/.test(c))return 6;
    if(/과일|곰젤리/.test(c))return 5;
    if(/디저트|도넛|캔디/.test(c))return 4;
    if(/동물/.test(c))return 3;
    if(/금박|우주볼/.test(c))return 1;
    if(/보석/.test(c))return 0;
    if(/조개|거북/.test(s))return 6;
    if(/꽃/.test(s))return 7;
    if(/아이스크림|사탕|케이크/.test(s))return 4;
    if(/체리|딸기/.test(s))return 5;
    if(/오리|곰돌이|토끼/.test(s))return 3;
    return /진주|금박/.test(s)?1:2;
}
// Lead each tray with its representative pack, keeping catalog order within each pack.
const coverCells=[634,859,40,709,734,179,884,784,456];
const familyPictures=coverCells.map(cell=>parts.find(p=>p.cell===cell));
const familyParts=familyPictures.map(()=>[]);
for(const p of parts)familyParts[partFamily(p)].push(p);
const families=familyPictures.map((cover,i)=>{
    const list=familyParts[i];
    return list.sort((a,b)=>Number(b.category===cover.category)-Number(a.category===cover.category));
});
const cellUrl=p=>p.family?'art/parts/'+p.id+'.webp':packedCellUrl(p.cell);
for(const part of nailParts)partsById.set(part.id,part);
const partImages=new Map();
function partImage(id){
    const p=partsById.get(id);if(!p)return null;
    if(!partImages.has(id)){
        if(partImages.size>=64)partImages.delete(partImages.keys().next().value);
        const im=new Image();partImages.set(id,im);
        im.onload=()=>{orderCardSample=null;specimen($('order'),[orderSet[zoomed?index:1]]);requestDraw();};
        im.src=cellUrl(p);
    }
    return partImages.get(id);
}
let polishFamily=1,finishIndex=0,partTab=0,selectedPart=families[0][0].id;
let recentParts=[];
try{recentParts=JSON.parse(localStorage.getItem('slimelab.nail.recents')||'[]').filter(id=>partsById.has(id)).slice(0,12);}catch{}
function usedPart(id){
    recentParts=[id,...recentParts.filter(k=>k!==id)].slice(0,12);
    try{localStorage.setItem('slimelab.nail.recents',JSON.stringify(recentParts));}catch{}
}
function partWidth(id){
    const p=partsById.get(id);
    const widths={jelly_heads:.62,hugging_animals:.75,candy_buttons:.5,bead_bouquets:.70,mini_studs:.35,rhinestones:.18};
    return .82 * (widths[p?.family]??(/동물/.test(p?.category)?.62:/단추/.test(p?.category)?.50:.38));
}
// 화면에서의 파츠 크기(놓았을 때 그대로)
function partSize(im,id,plateWidth){
    const k=partWidth(id)*plateWidth/(im.naturalWidth*(partsById.get(id)?.artWidth||1));
    return [im.naturalWidth*k,im.naturalHeight*k];
}
function putPart(n,q,id){
    if(n.items.length>=40)return false;
    chosen={kind:tool,id,x:q.x,y:q.y,rot:0,widthBased:true,scale:partWidth(id)};arrivePart(chosen);n.items.push(chosen);usedPart(id);audio('tick');return true;
}
function editPart(n,q,first){
    if(first){
        const hit=n.items.findLastIndex(it=>Math.hypot(q.x-it.x,(q.y-it.y)*localAspect())<it.scale*.52);
        chosen=null;
        if(hit>=0){chosen=n.items.splice(hit,1)[0];n.items.push(chosen);}
        else if(contains(n,q.x,q.y))putPart(n,q,selectedPart);
        if(chosen&&active)active.grab={x:chosen.x-q.x,y:chosen.y-q.y};
    }else if(chosen){chosen.x=q.x+(active?.grab?.x||0);chosen.y=q.y+(active?.grab?.y||0);if(!chosen.stone)settlePart(n,chosen);}
}
function bottle(i,f=finishIndex){
    queueMicrotask(refreshBottlePictures);return bottleMarkup(colors[i],f);
}
function applyPolish(n){
    const fx=polishEffects[finishIndex],finish=fx==='matte'?'matte':'gloss';
    if(n.effect===fx&&n.finish===finish)return;
    n.effect=fx;n.finish=finish;n.top.fill(fx==='matte'?-1:0);
    n.fx.fill(['glitter','chrome','pearl','aurora'].includes(fx)?.88:0);
    n.mag=fx==='line'?.92:0;dirty(n);
}
let libraryScrollKey='';
function bindPart(b,p){
    b.dataset.part=p.id;
    const im=document.createElement('img');im.alt='';im.draggable=false;
    im.dataset.src=cellUrl(p);b.append(im);
    b.onpointerdown=e=>{
        const x=e.clientX,y=e.clientY,row=b.parentNode,start=row.scrollLeft,top=row.scrollTop;let ghost,scroll=false;
        b.setPointerCapture(e.pointerId);
        b.onpointermove=m=>{
            const dx=m.clientX-x,dy=m.clientY-y;
            const sideways=matchMedia('(orientation:landscape)').matches;
            const towardStage=sideways&&dx < -12 && m.clientX<cv.getBoundingClientRect().right+10;
            if(!towardStage&&!ghost&&(sideways?Math.abs(dy)>8&&Math.abs(dy)>Math.abs(dx):Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)))scroll=true;
            if(towardStage)scroll=false;
            if(scroll){if(e.pointerType!=='touch'){if(sideways)row.scrollTop=top-dy;else row.scrollLeft=start-dx;}return;}
            if(!ghost&&!towardStage&&(sideways||dy>=-9))return;
            if(!ghost){ghost=imageEl(cellUrl(p));ghost.className='drag-jewel';document.body.append(ghost);}
            place(m);
        };
        // 손가락 바로 위에, 놓일 크기와 기울기 그대로 들려요
        const lift=e.pointerType==='touch'?34:0;
        function target(m){const pos=position(m);pos.y-=lift;const i=zoomed?index:nearest(pos);return {pos,i};}
        function place(m){
            const {i}=target(m),plate=screenPlate(i>=0?i:index);
            ghost.style.left=m.clientX+'px';ghost.style.top=(m.clientY-lift)+'px';
            if(ghost.naturalWidth){const [w,h]=partSize(ghost,p.id,plate.w);ghost.style.width=w+'px';ghost.style.height=h+'px';}
            ghost.style.transform='translate(-50%,-50%) rotate('+plate.angle+'rad)';
        }
        b.onpointerup=b.onpointercancel=b.onlostpointercapture=end=>{
            b.onpointermove=b.onpointerup=b.onpointercancel=b.onlostpointercapture=null;
            if(!ghost&&!scroll)return;
            b.onclick=ev=>{ev.preventDefault();};setTimeout(()=>{b.onclick=()=>select();},0);
            ghost?.remove();if(!ghost||end.type!=='pointerup')return;
            const {pos,i}=target(end);if(pos.y<0||pos.y>H||i<0)return;
            const q=local(pos,i),x=Math.max(-.5,Math.min(.5,q.x));
            if(!contains(set[i],q.x,q.y)&&(Math.abs(q.x)>.6||q.y<edgeAt(x,set[i])-.08||q.y>rootEdge(x,set[i])+.08))return;
            // 살짝 밖에 놓아도 손톱 안으로(살 위에 걸려 잘려 보이던 것)
            q.x=Math.max(-.45,Math.min(.45,q.x));q.y=Math.max(edgeAt(q.x,set[i])+.02,Math.min(rootEdge(q.x,set[i])-.02,q.y));
            if(set[i].items.length>=40)return;
            index=i;remember();selectedPart=p.id;
            if(putPart(set[i],q,p.id)&&!settlePart(set[i],chosen)){set[i].items=set[i].items.filter(it=>it!==chosen);chosen=null;undos.pop();}
            $('undo').disabled=!undos.length;update();
        };
    };
    function select(){selectedPart=p.id;chosen=null;update();}
    b.onclick=select;
}
function libraryTray(tray,type,extras){
    const key=type+(type==='parts'?partTab:polishFamily);
    const offsets=new Map();
    if(key===libraryScrollKey)for(const row of tray.children)offsets.set(row.className,row.scrollLeft);
    libraryScrollKey=key;
    tray.replaceChildren();tray.className='library';
    document.querySelector('.pager').hidden=true;
    function row(label,kind){
        const el=document.createElement('div');el.className='lib-row '+kind;el.setAttribute('role','group');el.ariaLabel=t(label);tray.append(el);return el;
    }
    function partButtons(el,list){
        for(const p of list){const b=button(el,p.label,'',p.id===selectedPart,()=>{},'lib-key');bindPart(b,p);}
    }
    if(type==='parts'){
        if(recentParts.length)partButtons(row('최근 사용','recents'),recentParts.map(id=>partsById.get(id)));
        const tabs=row('파츠 종류','families');
        families.forEach((list,i)=>button(tabs,familyNames[i],picture(cellUrl(familyPictures[i]||list[0])),partTab===i,()=>{partTab=i;selectedPart=list[0].id;chosen=null;update();},'lib-key'));
        partButtons(row(familyNames[partTab],'part-cells'),families[partTab]);
    }else{
        const tabs=row('색상 계열','families');
        polishFamilies.forEach((ids,i)=>button(tabs,polishNames[i],bottle(ids[3],0),polishFamily===i,()=>{polishFamily=i;update();},'lib-key'));
        const paint=row('컬러 젤','colors');
        for(const id of polishFamilies[polishFamily])button(paint,colorNames[id],bottle(id),id===ci,()=>{
            gradientBase=ci;ci=id;if(!['pen','dot'].includes(sub))tool=paintStyle==='sponge'&&quick?'sponge':'color';
            bottleAt=performance.now();audio('bubble');update();
        },'lib-key');
        const fx=row('질감','finishes');
        finishNames.forEach((name,i)=>button(fx,name,bottle(ci,i),finishIndex===i,()=>{finishIndex=i;update();},'lib-key'));
        if(extras.length){const tools=row('도구','extras');for(const e of extras)button(tools,e.label,picture(e.src||toolImages[e.art].src),e.selected,e.act,'lib-key');}
    }
    [...tray.children].forEach(row=>{
        row.scrollLeft=offsets.get(row.className)||0;
        if(!row.firstChild?.dataset.part)return;
        function loadVisible(){
            const width=row.firstChild.getBoundingClientRect().width;
            if(!width)return;
            const end=Math.min(row.children.length,Math.ceil((row.scrollLeft+row.clientWidth)/width));
            for(let j=Math.max(0,Math.floor(row.scrollLeft/width));j<end;j++){
                const image=row.children[j].firstChild;
                if(!image.hasAttribute('src'))image.src=image.dataset.src;
            }
        }
        row.onscroll=loadVisible;
        loadVisible();
    });
}
const sheets=new Map();
function bottleSheet(i){
    if(!sheets.has(i))sheets.set(i,imageEl('art/polish/'+i+'.webp'));
    return sheets.get(i);
}
