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
        if(partImages.size>=64){
            const used=new Set([...set,...(orderSet||[])].flatMap(n=>n.items.map(it=>it.id)));
            for(const key of partImages.keys()){
                if(!used.has(key))partImages.delete(key);
                if(partImages.size<64)break;
            }
        }
        const im=new Image();partImages.set(id,im);
        im.onload=()=>{
            orderCardSample=null;
            if(mode==='order' && orderSet && !orderPreviewFrame)orderPreviewFrame=requestAnimationFrame(()=>{
                orderPreviewFrame=0;specimen($('order'),[orderSet[zoomed?index:1]]);
            });
            requestDraw();
        };
        if(p.family || typeof packedCellUrl==='function')im.src=cellUrl(p);
        else loadArtScript('cell-images.js').then(()=>{im.src=cellUrl(p);}).catch(()=>partImages.delete(id));
    }
    return partImages.get(id);
}
function pickedPartMaterial(p){
    const finish=paintSettings.partFinish?.[p?.id];
    if(finish)return finish;
    const hex=paintSettings.bottleInk;
    return p?.bottleTint && hex && hex!=='#fff09d'?MyPolish.material({hex,gloss:.18,height:.36}):null;
}
function partPreview(p){
    const material=p.bottleTint && pickedPartMaterial(p);
    if(!material)return imageEl(cellUrl(p));
    const img=partImage(p.id), preview=surface(1,1);
    function draw(){
        const dyed=PhotoFinish.partImage(img,material);
        preview.width=dyed.width;preview.height=dyed.height;
        preview.getContext('2d').drawImage(dyed,0,0);
    }
    if(img.naturalWidth)draw();
    else img.addEventListener('load',draw,{once:true});
    return preview;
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
    if(p?.size)return .82*p.size; // 12/12 입체 파츠: 파츠마다 놓일 크기
    const widths={jelly_heads:.62,hugging_animals:.75,candy_buttons:.5,bead_bouquets:.70,mini_studs:.35,rhinestones:.18};
    return .82 * (widths[p?.family]??(/동물/.test(p?.category)?.62:/단추/.test(p?.category)?.50:.38));
}
// 화면에서의 파츠 크기(놓았을 때 그대로)
function partSize(im,id,plateWidth){
    // 12/12 아스트라: 집게와 드래그 미리보기에도 현재 크기 막대 값을 쓴다.
    const k=partWidth(id)*(paintSettings.partK||1)*plateWidth/(im.naturalWidth*(partsById.get(id)?.artWidth||1));
    return [im.naturalWidth*k,im.naturalHeight*k];
}
function partScaleBase(item){
    if(item.widthBased)return partWidth(item.id);
    const img=partsById.has(item.id)?partImage(item.id):gems[item.kind==='gem'?item.id:stickerIds[item.id]];
    const factor=img?.naturalWidth?img.naturalWidth*(partsById.get(item.id)?.artWidth||1)/Math.max(img.naturalWidth,img.naturalHeight):1;
    return partWidth(item.id)/factor;
}
function partToolSelected(){return tool==='gem'||tool==='sticker';}
function putPart(n,q,id,kind=tool){
    if(partsById.get(id)?.family==='gold_charms'&&!goldOpen()){update();return false;}
    if(n.items.length>=40){
        const shift=reducedMotion.matches?1:2;
        cv.parentElement.animate([0,-shift,shift,0].map(x=>({translate:x+'px 0'})),{duration:145});
        return false;
    }
    remember();
    const k=paintSettings.partK||1;chosen={kind,id,x:q.x,y:q.y,rot:0,widthBased:true,scale:partWidth(id)*k,...(k!==1?{k}:{})};
    // 12/12 아스트라: 새로 붙인 입체 젤만 램프 대기 상태로 저장한다.
    if(partsById.get(id)?.family==="gel_3d")chosen.gelSet=false;
    const material=pickedPartMaterial(partsById.get(id));
    if(material)chosen.material={...material};
    if(!partsById.get(id)?.flatDecal)arrivePart(chosen);
    n.items.push(chosen);if(!active)usedPart(id);audio('tick');return true;
}
function partShapeHit(it,q,aspect){
    const part=partsById.get(it.id),dx=q.x-it.x,dy=(q.y-it.y)*aspect;
    const a=it.rot||0,u=dx*Math.cos(a)+dy*Math.sin(a),v=dy*Math.cos(a)-dx*Math.sin(a);
    const rx=it.scale/2,ry=rx*(part?.artHeight&&part?.artWidth?part.artHeight/part.artWidth:1);
    if(part?.hitPath){
        // 12/14 아스트라: 로컬에서도 리본 고리의 빈 곳을 누르면 아래 장식을 잡는다.
        partHitContext.resetTransform();
        const contour=part.hitContour ||= new Path2D(part.hitPath);
        return partHitContext.isPointInPath(contour,64*(1+u/rx),Math.round(128*part.artHeight)*(1+v/ry)/2,'evenodd');
    }
    return (u/rx)**2+(v/ry)**2<1;
}
function grabPartAt(n,q){
    if((!n.items.length&&!n.micro?.p.length)||!contains(n,q.x,q.y))return {};
    const hit=frontPartAt(n,q);
    if(hit.item||hit.micro)return hit;
    const aspect=localAspect();
    return {item:n.items.findLast(it=>{
        if(it.scale<.25 && Math.hypot(q.x-it.x,(q.y-it.y)*aspect)<.13)return true;
        return !partImage(it.id)?.naturalWidth && partShapeHit(it,q,aspect);
    })};
}
function editPart(n,q,first){
    if(first){
        const priorUndos=undos.slice();
        const {item:hit,micro}=grabPartAt(n,q);
        chosen=null;
        if(micro)return;
        const priorIndex=hit?n.items.indexOf(hit):-1;
        if(hit){
            partReturns.delete(hit);
            remember();n.items.splice(priorIndex,1);n.items.push(hit);chosen=hit;
            if(!hit.stone)paintSettings.partK=Math.min(1.97,Math.max(.4,hit.scale/partScaleBase(hit)));
        }else if(contains(n,q.x,q.y))putPart(n,q,selectedPart);
        if(chosen&&active)active.grab={priorUndos,item:chosen,n,priorIndex,homeX:chosen.x,homeY:chosen.y,x:chosen.x-q.x,y:chosen.y-q.y};
        if(typeof syncPartSize==='function')syncPartSize();
    }else if(chosen){chosen.x=q.x+(active?.grab?.x||0);chosen.y=q.y+(active?.grab?.y||0);}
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
    let suppressClick=false;
    b.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0||cureUntil)return;
        suppressClick=false;partImage(p.id);
        const row=b.parentNode,sideways=matchMedia('(orientation:landscape)').matches;
        const x=e.clientX,y=e.clientY,start=sideways?row.scrollTop:row.scrollLeft;
        const lift=e.pointerType==='touch'?34:0;
        let ghost,scrolled=false;
        b.setPointerCapture(e.pointerId);
        function target(m){
            const finger=position(m),raised={x:finger.x,y:finger.y-lift};
            // 12/14 아스트라: 손끝이 닿은 손톱을 먼저 보고, 밖에서는 미리보기도 받는다.
            const candidates=lift?[finger,raised]:[finger];
            let near=null;
            for(const pos of candidates){
                if(pos.x<0||pos.x>W||pos.y<0||pos.y>H)continue;
                const i=zoomed?index:nearest(pos);
                if(i<0)continue;
                const hit=nailContact(local(pos,i),i);
                if(hit?.d===0)return {pos,i,q:hit.q};
                if(hit && (!near||hit.d<near.d))near={pos,i,q:hit.q,d:hit.d};
            }
            return near||{pos:raised,i:-1};
        }
        b.onpointermove=m=>{
            if(m.pointerId!==e.pointerId)return;
            const dx=m.clientX-x,dy=m.clientY-y,toward=sideways?-dx:-dy,along=sideways?dy:dx;
            const stage=cv.getBoundingClientRect();
            const overStage=sideways?m.clientX<=stage.right:m.clientY<=stage.bottom;
            if(!ghost){
                if(toward>8&&(overStage||toward>Math.abs(along))){
                    ghost=partPreview(p);ghost.className='drag-jewel';document.body.append(ghost);
                }else{
                    if(Math.abs(along)>8||scrolled){
                        scrolled=true;
                        if(sideways)row.scrollTop=start-along;else row.scrollLeft=start-along;
                    }
                    return;
                }
            }
            const {pos,i}=target(m),plate=screenPlate(i>=0?i:index);
            ghost.style.left=stage.left+pos.x+'px';ghost.style.top=stage.top+pos.y+'px';
            const original=partImage(p.id);
            if(original?.naturalWidth){const [w,h]=partSize(original,p.id,plate.w);ghost.style.width=w+'px';ghost.style.height=h+'px';}
            ghost.style.transform='translate(-50%,-50%) rotate('+plate.angle+'rad)';
        };
        b.onpointerup=b.onpointercancel=b.onlostpointercapture=end=>{
            if(end.pointerId!==e.pointerId)return;
            b.onpointermove=b.onpointerup=b.onpointercancel=b.onlostpointercapture=null;
            suppressClick=!!ghost||scrolled||end.type!=='pointerup';
            ghost?.remove();
            if(end.type!=='pointerup'||cureUntil)return;
            if(!ghost){
                const pos=position(end);
                if(Math.hypot(end.clientX-x,end.clientY-y)<=10||pos.x<0||pos.x>W||pos.y<0||pos.y>H)return;
            }
            let {i,q,pos}=target(end);
            if(i<0&&ghost&&pos.x>=0&&pos.x<=W&&pos.y>=0&&pos.y<=H){
                // 12/14 아스트라: 중심이 밖이어도 손톱에 걸친 그림은 그 자리에 붙인다.
                for(const finger of zoomed?[index]:displaySlots){
                    const point=local(pos,finger);
                    const preview={kind:'gem',id:p.id,...point,rot:0,widthBased:true,scale:partWidth(p.id)*(paintSettings.partK||1)};
                    if(partOverlapsNail(set[finger],preview,finger)){i=finger;q=point;break;}
                }
            }
            if(i<0)return;
            // 12/14 아스트라: 선반에서 끌어온 장식은 겹쳐도 새로 붙인다.
            const previous=index;
            index=i;
            if(!putPart(set[i],q,p.id,'gem')){index=previous;return;}
            tool='gem';selectedPart=p.id;update();
        };
    };
    function select(){
        const sameShelf=zoomed && category===3 && tool==='gem' && b.classList.contains('well');
        if(tool==='partErase')tool='gem';
        selectedPart=p.id;chosen=null;
        if(!sameShelf){update();return;}
        for(const cell of b.parentElement.querySelectorAll('[data-part]')){
            const selected=cell===b;
            cell.classList.toggle('on',selected);cell.setAttribute('aria-pressed',String(selected));
        }
        syncPartSize();scheduleDraft();requestDraw();
    }
    b.onclick=ev=>{if(!suppressClick||ev.detail===0)select();};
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
