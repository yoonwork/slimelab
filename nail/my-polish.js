// 12/12 아스트라: 작품은 색과 재질을 직접 가지고, 내 병 선반은 별도로 관리한다.
const MyPolish = (() => {
    const stockCount=colors.length, shelfKey='slimelab.nail.myPolish.v1';
    const validHex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
    const textures=['cream','sheer','jelly','pearl','glitter'];
    function material(value={}){
        const m={...NailPhoto.defaults};
        for(const k of ['hex','flake'])if(validHex(value[k]))m[k]=value[k].toLowerCase();
        for(const k of ['sheer','gloss','height','area','density','size'])if(Number.isFinite(value[k]))m[k]=NailPhoto.unit(value[k]);
        if(value.gleam&&['x','y','w','h'].every(k=>Number.isFinite(value.gleam[k]))){
            m.gleam=Object.fromEntries(['x','y','w','h'].map(k=>[k,NailPhoto.unit(value.gleam[k])]));
        }
        if(Number.isFinite(value.tint))m.tint=NailPhoto.unit(value.tint);
        if(textures.includes(value.texture))m.texture=value.texture;
        if(['window','line','point'].includes(value.shape))m.shape=value.shape;
        return m;
    }
    let bottles=[];
    try{const saved=JSON.parse(localStorage.getItem(shelfKey));if(Array.isArray(saved))bottles=saved.slice(0,24).map(material);}catch{}
    function persist(next){try{localStorage.setItem(shelfKey,JSON.stringify(next));bottles=next;return true;}catch{return false;}}
    function register(hex){
        const existing=colors.indexOf(hex);if(existing>=0)return existing;
        rgb.push(NailPhoto.fromHex(hex));return colors.push(hex)-1;
    }
    function storedInk(hex){const i=colors.indexOf(hex);return i>=0&&i<stockCount?i:hex;}
    function select(m){
        m=material(m);ci=register(m.hex);paintSettings.custom=m;paintSettings.bottleInk=m.hex;
        paintSettings.bottle=-1;paintSettings.puff=0;paintSettings.load=4;
        if(tool==='resin')paintSettings.resinTint=true;
        else if(tool!=='dot')tool='color';
    }
    const icon={make:'＋',photo:'▧',save:'✓',close:'×',cream:'●',sheer:'◌',jelly:'◒',pearl:'◉',glitter:'✧',gloss:'◩',height:'▥',density:'⁙',sheerness:'◐',window:'▣',line:'╱',point:'•'};
    function makerButton(parent,label,fn){
        return button(parent,label,'<i class="mix-bottle"><b>＋</b></i>',false,fn,'polish mix-slot');
    }
    function shelf(r){
        makerButton(r,'내 색 만들기',()=>open());
        for(const m of bottles){
            const selected=(['dot','color'].includes(tool)||tool==='resin'&&paintSettings.resinTint)&&JSON.stringify(paintSettings.custom)===JSON.stringify(m);
            const b=button(r,'내 병 '+m.hex,bottleMarkup(m.hex,0,m.texture==='glitter'?0:-1,selected),selected,()=>{select(m);update();},'polish personal');
            let timer,x,y;
            b.onpointerdown=e=>{
                x=e.clientX;y=e.clientY;timer=setTimeout(()=>{
                    if(persist(bottles.filter(o=>o!==m))){b.onclick=null;update();}
                },650);
            };
            b.onpointermove=e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>7)clearTimeout(timer);};
            b.onpointerup=b.onpointercancel=b.onpointerleave=()=>clearTimeout(timer);
            b.oncontextmenu=e=>e.preventDefault();
        }
    }
    function hsv(hex){
        const [r,g,b]=NailPhoto.fromHex(hex).map(n=>n/255),v=Math.max(r,g,b),d=v-Math.min(r,g,b);
        const h=!d?0:v===r?(g-b)/d:v===g?(b-r)/d+2:(r-g)/d+4;
        return [(h*60+360)%360,v?d/v:0,v];
    }
    function color(h,s,v){return NailPhoto.hex([5,3,1].map(n=>{const k=(n+h/60)%6;return 255*v*(1-s*Math.max(0,Math.min(k,4-k,1)));}));}
    function open({part=null,ink=null}={}){
        const prior=document.querySelector('.mix-overlay');if(prior)return;
        const origin=document.activeElement;
        const app=document.getElementById('app');const wasInert=app.inert;app.inert=true;
        const selectedItem=part&&chosen?.id===part&&set[index].items.includes(chosen)?chosen:null;
        let m=material((part?(selectedItem?.material||paintSettings.partFinish?.[part]):ink?{hex:ink.value}:paintSettings.custom)||{hex:colors[ci]});
        let [h,s,v]=hsv(m.hex),image=null,session=0;
        const overlay=document.createElement('div');overlay.className='mix-overlay';
        const box=document.createElement('section');box.className='mix-box';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.ariaLabel=part?'파츠 재질':'내 색';
        overlay.append(box);document.body.append(overlay);
        function el(tag,cls,parent=box){const n=document.createElement(tag);n.className=cls;parent.append(n);return n;}
        function key(parent,label,glyph,fn){const b=el('button','mix-key',parent);b.type='button';b.ariaLabel=label;b.textContent=glyph;b.onclick=fn;return b;}
        function closeMix(){session++;image=null;canvas.width=canvas.height=1;overlay.remove();app.inert=wasInert;document.removeEventListener('keydown',onKey);origin?.focus?.();}
        function onKey(e){if(e.key==='Escape'){e.preventDefault();closeMix();}}
        document.addEventListener('keydown',onKey);
        overlay.onclick=e=>{if(e.target===overlay)closeMix();};
        const top=el('div','mix-top');
        const preview=el('i','mix-preview',top);
        const file=el('input','mix-file',top);file.type='file';file.accept='image/*';file.hidden=true;
        const photo=key(top,'사진 스포이트',icon.photo,()=>file.click());
        photo.innerHTML='<i class="mix-photo-icon"></i>';
        const save=key(top,part?'파츠에 적용':ink?'무늬에 적용':'내 병 저장',icon.save,()=>{
            if(part){
                if(selectedItem){remember();selectedItem.material={...m};dirty(set[index]);}
                paintSettings.partFinish={...paintSettings.partFinish,[part]:{...m}};
            }else if(ink){ink.value=m.hex;ink.dispatchEvent(new Event('input',{bubbles:true}));}
            else{if(bottles.length>=24||!persist([m,...bottles]))return;select(m);}
            closeMix();update();
        });
        save.disabled=!part&&!ink&&bottles.length>=24;
        const exit=key(top,'닫기',icon.close,closeMix);exit.focus();
        const body=el('div','mix-body');
        const stage=el('div','mix-stage',body);
        const wheel=el('div','mix-wheel',stage),handle=el('i','hue-mark',wheel);
        const square=el('div','mix-square',wheel),dot=el('i','sv-mark',square);
        function drag(node,action,end){
            let id=null;
            node.onpointerdown=e=>{if(id!==null)return;e.preventDefault();e.stopPropagation();id=e.pointerId;try{node.setPointerCapture(id);}catch{}action(e);};
            node.onpointermove=e=>{if(e.pointerId===id)action(e);};
            node.onpointerup=node.onpointercancel=node.onlostpointercapture=e=>{if(id!==e.pointerId)return;id=null;if(e.type==='pointerup')action(e);end?.(e);};
        }
        function xy(n,e){const b=n.getBoundingClientRect();return [NailPhoto.unit((e.clientX-b.left)/b.width),NailPhoto.unit((e.clientY-b.top)/b.height)];}
        wheel.tabIndex=square.tabIndex=0;wheel.setAttribute('role','slider');wheel.ariaLabel='색상';square.setAttribute('role','group');square.ariaLabel='채도와 밝기';
        function arrows(node,adjust){
            node.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopPropagation();adjust(e.key);m.hex=color(h,s,v);refresh();};
        }
        arrows(wheel,k=>{h=(h+(['ArrowLeft','ArrowDown'].includes(k)?-3:3)+360)%360;});
        arrows(square,k=>{s=NailPhoto.unit(s+(k==='ArrowLeft'?-.025:k==='ArrowRight'?.025:0));v=NailPhoto.unit(v+(k==='ArrowDown'?-.025:k==='ArrowUp'?.025:0));});
        drag(wheel,e=>{const [x,y]=xy(wheel,e);h=(Math.atan2(x-.5,.5-y)*180/Math.PI+360)%360;m.hex=color(h,s,v);refresh();});
        drag(square,e=>{const pos=xy(square,e);s=pos[0];v=1-pos[1];m.hex=color(h,s,v);refresh();});
        const frame=el('div','mix-frame',stage);frame.hidden=true;
        const canvas=el('canvas','mix-image',frame),g=canvas.getContext('2d',{willReadFrequently:true});
        const lens=el('canvas','mix-lens',overlay);lens.width=lens.height=120;lens.hidden=true;
        let magnification=1,focus=[.5,.5];
        const zoom=key(stage,'사진 확대','⊕',()=>{
            magnification=magnification===1?2:magnification===2?4:1;
            canvas.style.transformOrigin=(focus[0]*100)+'% '+(focus[1]*100)+'%';canvas.style.transform='scale('+magnification+')';
        });zoom.classList.add('mix-zoom');zoom.hidden=true;
        const switcher=key(stage,'색판으로 돌아가기','◉',()=>{frame.hidden=true;wheel.hidden=false;zoom.hidden=switcher.hidden=true;});switcher.hidden=true;
        file.onchange=async()=>{
            const blob=file.files?.[0];if(!blob)return;file.value='';
            const token=++session,url=URL.createObjectURL(blob),img=new Image();
            try{
                img.src=url;await img.decode();if(token!==session)return;
                const scale=Math.min(1,1600/Math.max(img.width,img.height));
                canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
                g.drawImage(img,0,0,canvas.width,canvas.height);image=g.getImageData(0,0,canvas.width,canvas.height);
                magnification=1;focus=[.5,.5];canvas.style.transform='';frame.hidden=false;wheel.hidden=true;zoom.hidden=switcher.hidden=false;
            }catch{}finally{URL.revokeObjectURL(url);}
        };
        let candidate=null;
        drag(canvas,e=>{
            if(!image)return;const [u,w]=xy(canvas,e),x=Math.min(canvas.width-1,Math.floor(u*canvas.width)),y=Math.min(canvas.height-1,Math.floor(w*canvas.height));
            // Sample at release as well as while dragging. Only this canvas owns the photo.
            focus=[u,w];candidate=NailPhoto.analyze(image,x,y);
            const lg=lens.getContext('2d');lg.fillStyle=candidate.hex;lg.fillRect(0,0,120,120);lg.imageSmoothingEnabled=false;
            lg.drawImage(canvas,x-10.5,y-10.5,21,21,0,0,120,120);
            for(const [col,lw] of [['#44363d',4],['white',2]]){lg.strokeStyle=col;lg.lineWidth=lw;lg.beginPath();for(const [ax,ay,bx,by] of [[43,60,56,60],[64,60,77,60],[60,43,60,56],[60,64,60,77]]){lg.moveTo(ax,ay);lg.lineTo(bx,by);}lg.stroke();}
            lg.fillStyle=candidate.hex;lg.fillRect(0,95,120,25);
            lens.hidden=false;lens.style.left=Math.min(innerWidth-46,Math.max(46,e.clientX))+'px';lens.style.top=(e.clientY<100?e.clientY+52:e.clientY-57)+'px';
        },e=>{lens.hidden=true;if(e.type==='pointerup'&&candidate){m=candidate;[h,s,v]=hsv(m.hex);refresh();}candidate=null;});
        const controls=el('div','mix-controls',body),types=el('div','mix-types',controls);
        const names=['크림','시어','젤리','펄','글리터'];
        const typeKeys=textures.map((t,i)=>key(types,names[i],icon[t],()=>{
            m.texture=t;m.sheer=[0,.54,.36,.12,.11][i];m.density=[0,0,0,.38,.58][i];m.size=i===4?.72:.2;
            m.height=[.32,.16,.8,.38,.48][i];refresh();
        }));
        const extra=el('div','mix-extra',controls);
        const shape=key(extra,'광 모양',icon[m.shape],()=>{
            const options=['window','line','point'];m.shape=options[(options.indexOf(m.shape)+1)%3];delete m.gleam;refresh();
        });
        const flake=el('input','mix-flake',extra);flake.type='color';flake.ariaLabel='펄과 글리터 색';
        flake.oninput=()=>{m.flake=flake.value;refresh();};
        const bars=[];
        for(const [k,label,glyph] of [['sheer','비침',icon.sheerness],['gloss','광 세기',icon.gloss],['height',part?'파츠 높이':'젤 두께',icon.height],['density','반짝이 밀도',icon.density],['size','반짝이 크기','⠂'],...(part?[['tint','파츠 착색 강도','●']]:[])]){
            const row=el('label','mix-bar',controls),mark=el('i','',row);mark.textContent=glyph;
            const input=el('input','',row);Object.assign(input,{type:'range',min:0,max:1,step:.01,ariaLabel:label});
            input.oninput=()=>{m[k]=+input.value;refresh();};bars.push([k,input,mark]);
        }
        if(ink&&bottles.length){const palette=el('div','mix-inks',controls);for(const b of bottles){const btn=key(palette,b.hex,'',()=>{m=material(b);[h,s,v]=hsv(m.hex);refresh();});btn.style.background=b.hex;}}
        function refresh(){
            shape.textContent=icon[m.shape];flake.value=m.flake;flake.hidden=!m.density;shape.ariaLabel='광 모양';
            box.style.setProperty('--dye',m.hex);wheel.style.setProperty('--hue',h);wheel.setAttribute('aria-valuenow',Math.round(h));wheel.setAttribute('aria-valuemax','360');
            handle.style.transform='rotate('+h+'deg)';dot.style.left=s*100+'%';dot.style.top=(1-v)*100+'%';
            typeKeys.forEach((b,i)=>b.setAttribute('aria-pressed',String(textures[i]===m.texture)));
            for(const [k,input,mark] of bars){input.value=m[k]??1;input.parentNode.hidden=k==='size'&&!m.density;if(k==='gloss'){
                    const finish=NailPhoto.finish(m);mark.textContent=({'무광':'○','새틴':'◐','유광':'✧'})[finish];
                    input.setAttribute('aria-valuetext',finish+' '+Math.round(m.gloss*100)+'%');
                }
                if(k==='height'){const coats=1+Math.round(2*m.height);mark.textContent=['▂','▅','▇'][coats-1];input.setAttribute('aria-valuetext',coats+'겹');}}
            preview.style.setProperty('--light',m.gloss);preview.style.setProperty('--lift',(2+m.height*5)+'px');
        }
        refresh();
    }
    return {stockCount,shelf,open,register,storedInk,select,material,makerButton,get bottles(){return bottles;}};
})();

// 12/12 아스트라: 조명은 색층 위에 독립적으로 놓고, 실측한 바탕이 보이는 창을 남긴다.
const PhotoFinish=(()=>{
    const cache=new WeakMap(), sprites=new Map(), parts=new WeakMap(), highlights=new WeakMap();
    function slot(n,m){
        const list=n.materials||=([]),key=JSON.stringify(m);
        let i=list.findIndex(o=>JSON.stringify(o)===key);
        if(i<0){
            i=list.length;
            if(i>=255){
                const used=new Set(n.materialId);i=list.findIndex((_,j)=>!used.has(j+1));
                if(i>=0)list[i]=m;
                else {
                    const target=NailPhoto.lab(NailPhoto.fromHex(m.hex));
                    let nearest=Infinity;
                    list.forEach((v,j)=>{
                        const d=NailPhoto.delta(target,NailPhoto.lab(NailPhoto.fromHex(v.hex)));
                        if(d<nearest){i=j;nearest=d;}
                    });
                }
            }
            else list.push(m);
        }
        return i+1;
    }
    function sprite(m,coat,wet){
        const key=JSON.stringify(m)+coat+wet;
        if(sprites.has(key))return sprites.get(key);
        const tile=surface(256,448),g=tile.getContext('2d'),w=tile.width,h=tile.height;
        g.scale(w,h);
        // 12/14 아스트라: 매니큐어 광택은 병 색 위에 흰 반사광만 얹는다.
        let shape=m.shape;
        if([7,11,15].includes(coat))shape='line';
        if([6,9,13].includes(coat))shape='window';
        if(coat===8)shape='point';
        const power=m.gloss*(wet?.83:1)*(coat<0?.14:1);
        const scale=Math.min(2.5,Math.max(.36,Math.sqrt(Math.max(.001,m.area)/.035)));
        function gleam(x,y,rx,ry,rot,level,rect=false){
            g.save();g.translate(x,y);g.rotate(rot);g.scale(rx,ry);
            const fade=g.createRadialGradient(0,0,0,0,0,1);
            fade.addColorStop(0,'rgba(255,255,255,'+level+')');fade.addColorStop(.60,'rgba(255,255,255,'+level*.78+')');fade.addColorStop(1,'#ffffff00');
            g.fillStyle=fade;g.fillRect(-1,-1,2,2);
            if(rect){g.fillStyle='rgba(255,255,255,'+level*.45+')';g.fillRect(-.65,-.61,1.3,1.22);}
            g.restore();
        }
        if(m.gleam){
            const p=m.gleam;
            // Coordinates describe a light source in the selected nail region. Only its shape is retained.
            const x=.5+(p.x-.5)*.88,y=.5+(p.y-.5)*.92;
            gleam(x,y,Math.max(.013,p.w*.49),Math.max(.012,p.h*.53),-.09,power,shape==='window');
        }
        else if(shape==='window')gleam(.30,.16,.105*scale,.086*scale,-.14,power,true);
        else if(shape==='point')gleam(.29,.20,.06*scale,.037*scale,.1,power);
        else if(shape==='line')gleam(.22,.31,.033*scale,.19*scale,.12,power);
        gleam(.84,.65,.016+.025*m.height,.12+.09*m.height,.12,power*.64);
        if(sprites.size>=64)sprites.delete(sprites.keys().next().value);
        sprites.set(key,tile);return tile;
    }
    function drawGrains(g,m){
        const random=seeded(2371), pearl=m.texture==='pearl', count=Math.round(m.density*(pearl?2100:970));
        for(let i=0;i<count;i++){
            const x=random(),y=random(),r=(.0016+m.size*.005)*(1+random());
            g.fillStyle=i%5?m.flake:'#fff';g.globalAlpha=(pearl?.12:.34)+random()*(pearl?.24:.59);
            g.beginPath();g.ellipse(x,y,r,r*256/448,-.4,0,7);g.fill();
        }
    }
    function highlightMap(n,m,coat){
        const kind=coat>0?reflectionMapKind(coat):({window:13,line:15,point:12})[m.shape];
        const original=reflectionSurface(n,kind);if(!original)return null;
        if(!highlights.has(original)){
            const tile=surface(original.width,original.height),g=tile.getContext('2d');
            g.drawImage(original,0,0);
            let pixels;
            try{pixels=g.getImageData(0,0,tile.width,tile.height);}
            catch(error){
                if(error.name!=='SecurityError')throw error;
                // 12/14 아스트라: 로컬 사진을 읽을 수 없으면 기본 창빛을 쓴다.
                highlights.set(original,null);return null;
            }
            const d=pixels.data;
            for(let i=0;i<d.length;i+=4){
                const strength=Math.max(0,d[i+3]-38)/217*Math.max(0,d[i]-135)/120;
                d[i+3]=255*Math.min(1,strength*1.7);d[i]=d[i+1]=d[i+2]=255;
            }
            g.putImageData(pixels,0,0);highlights.set(original,tile);
        }
        return highlights.get(original);
    }
    let ordinaryLight,lightPass,lightMask;
    function lights(c,n,legacy){
        // 12/14 아스트라: 레진 아래의 조명만 낮추고 병 색과 펄은 그대로 둔다.
        const baseLight=1-.93*Math.sqrt((n.thickness||0)/3);
        if(!n.materials?.length && baseLight===1){legacy(c);return;}
        // Separate masks preserve ordinary polish and different top coats on the same plate.
        let entry=cache.get(n);
        if(!entry||entry.dirty||entry.wet!==n.wet||entry.version!==reflectionImageVersion){
            const masks=new Map(),covered=entry?.covered||surface(GW,GH),cg=covered.getContext('2d'),cover=cg.createImageData(GW,GH);
            for(let i=0;i<NN;i++){
                const id=n.materialId[i],m=n.materials?.[id-1];if(!m)continue;
                const coat=n.top[i]<-.05?-1:n.top[i]>.05?n.reflect[i]:0,code=id*32+coat+1;
                if(!masks.has(code))masks.set(code,{m,coat,data:cg.createImageData(GW,GH)});
                masks.get(code).data.data[i*4+3]=cover.data[i*4+3]=255;
            }

            cg.putImageData(cover,0,0);
            const pass=lightPass ||= surface(320,560),p=pass.getContext('2d'),mask=lightMask ||= surface(GW,GH),mc=mask.getContext('2d');
            entry ||= {covered};
            entry.dirty=false;entry.wet=n.wet;entry.version=reflectionImageVersion;
            for(const layer of ['gleam','grains','map'])entry[layer]?.getContext('2d').clearRect(0,0,320,560);
            function bake(layer){
                const dst=entry[layer] ||= surface(320,560);
                p.globalCompositeOperation='destination-in';p.drawImage(mask,0,0,320,560);p.globalCompositeOperation='source-over';
                dst.getContext('2d').drawImage(pass,0,0);p.clearRect(0,0,320,560);
            }
            for(const {m,coat,data} of masks.values()){
                mc.putImageData(data,0,0);
                p.drawImage(sprite(m,coat,n.wet),0,0,320,560);bake('gleam');
                if(m.density){
                    p.save();p.scale(320,560);drawGrains(p,m);p.restore();bake('grains');
                }
                const map=highlightMap(n,m,coat);
                if(map){p.globalAlpha=m.gloss*(coat<0?.10:.88);p.drawImage(map,0,0,320,560);p.globalAlpha=1;bake('map');}
            }
            cache.set(n,entry);
        }
        if(!entry.gleam && baseLight===1){legacy(c);return;}
        const ordinary=ordinaryLight ||= surface(320,560),g=ordinary.getContext('2d');
        g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,320,560);g.save();g.setTransform(320,0,0,560,160,280);
        legacy(g);g.restore();g.globalCompositeOperation='destination-out';g.drawImage(entry.covered,0,0,320,560);g.globalCompositeOperation='source-over';
        c.save();c.globalAlpha*=baseLight;c.drawImage(ordinary,-.5,-.5,1,1);
        if(entry.gleam)c.drawImage(entry.gleam,-.5,-.5,1,1);
        c.restore();
        if(entry.grains)c.drawImage(entry.grains,-.5,-.5,1,1);
        if(entry.map){c.save();c.globalAlpha*=baseLight;c.drawImage(entry.map,-.5,-.5,1,1);c.restore();}
    }
    function partImage(img,m){
        let row=parts.get(img);if(!row){row=new Map();parts.set(img,row);}
        const key=JSON.stringify(m);if(row.has(key))return row.get(key);
        const factor=Math.min(1,400/Math.max(img.width,img.height)),cv=surface(Math.round(img.width*factor),Math.round(img.height*factor));
        const g=cv.getContext('2d');g.drawImage(img,0,0,cv.width,cv.height);
        let pixels;
        try{pixels=g.getImageData(0,0,cv.width,cv.height);}
        catch(error){
            if(error.name!=='SecurityError')throw error;
            // 12/14 아스트라: 로컬 그림도 실루엣과 음영을 살려 병 색으로 물들인다.
            g.fillStyle=m.hex;g.fillRect(0,0,cv.width,cv.height);
            g.globalCompositeOperation='multiply';g.filter='grayscale(1) brightness(1.08)';
            g.drawImage(img,0,0,cv.width,cv.height);
            if(m.tint<1){
                g.globalCompositeOperation='source-over';g.filter='none';g.globalAlpha=1-m.tint;
                g.drawImage(img,0,0,cv.width,cv.height);
            }
            g.globalCompositeOperation='destination-in';g.filter='none';
            g.globalAlpha=1-.36*m.sheer;g.drawImage(img,0,0,cv.width,cv.height);
        }
        if(pixels){
            const d=pixels.data,base=NailPhoto.fromHex(m.hex);
            let sum=0,weight=0;
            for(let i=0;i<d.length;i+=4){sum+=(d[i]*.213+d[i+1]*.715+d[i+2]*.072)*d[i+3];weight+=d[i+3];}
            const mean=sum/(weight||1);
            // Keep the existing alpha cutout. Its sloping rim catches a separate window reflection.
            const alpha=new Uint8Array(cv.width*cv.height);
            for(let i=0;i<alpha.length;i++)alpha[i]=d[i*4+3];
            const step=Math.max(1,Math.round(cv.width*(.003+.008*m.height)));
            for(let i=0;i<d.length;i+=4){
                const y=d[i]*.213+d[i+1]*.715+d[i+2]*.072,shadow=Math.max(0,mean-y)/Math.max(24,mean),light=Math.max(0,y-mean)/Math.max(26,255-mean);
                const pixel=i/4,x=pixel%cv.width,ypos=Math.floor(pixel/cv.width);
                const upstream=alpha[Math.max(0,ypos-step)*cv.width+Math.max(0,x-step)];
                const bevel=Math.max(0,(alpha[pixel]-upstream)/255)*(.22+.65*m.height)*(.40+.60*m.gloss);
                const gleam=Math.min(1,(1-(1-light)**(1+m.gloss))* (.49+.51*m.gloss)+bevel);
                for(let j=0;j<3;j++){
                    const dyed=base[j]*(1-shadow*(.52+.45*m.height))+(255-base[j])*gleam;
                    const tint=m.tint??1;d[i+j]=d[i+j]*(1-tint)+dyed*tint;
                }
                d[i+3]*=1-.36*m.sheer*(1-gleam);
            }
            g.putImageData(pixels,0,0);
        }
        if(row.size>=8)row.delete(row.keys().next().value);row.set(key,cv);return cv;
    }
    return {slot,lights,partImage,invalidate(n){const entry=cache.get(n);if(entry)entry.dirty=true;}};
})();
