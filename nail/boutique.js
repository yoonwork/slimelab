// Artwork is shared by the live desk and the origin-clean album compositor.
const updatedProps={brush:'cap_brush',tweezers:'tweezers',lacquer0:'bottle_closed',bottle6:'liner_pen'};
const asset = name => updatedProps[name]?'art/bottle/'+updatedProps[name]+'.webp':'art/boutique/'+name+'.webp';
function sprites(name,count){
    const list=new Array(count);
    for(let i=0;i<count;i++)Object.defineProperty(list,i,{configurable:true,get(){
        const im=imageEl(asset(name+i));
        im.addEventListener('load',()=>{if(typeof requestDraw==='function')requestDraw();});
        Object.defineProperty(list,i,{value:im,configurable:true});return im;
    }});
    return list;
}
const handArt=sprites('hand',8), roomArt=sprites('room',8);
const propArt=sprites('prop',30), faceArt=sprites('face',10), stampArt=sprites('stamp',12);
const printArt={},printGems=[];
const charmFaces=faceArt.slice();
charmFaces[4]=imageEl(asset('hamster-charm'));
charmFaces[9]=imageEl('art/tool-14.webp');
const extraGems=[...charmFaces,...propArt.slice(18,27)];
gems.push(...extraGems);
let printReady;
function preparePrint(){
    if(!printReady)printReady=(async()=>{
        await Promise.all([loadArtScript('album-art.js'),loadArtScript('boutique-print.js').then(()=>loadArtScript('pose-print.js'))]);
        for(const [name,url] of Object.entries(printSources))printArt[name]=imageEl(url);
        printGems.splice(0,printGems.length,...thumbArt.slice(1,13),
            ...Array.from({length:10},(_,i)=>printArt[i===4?'hamsterCharm':i===9?'rabbitCharm':'face'+i]),
            ...Array.from({length:9},(_,i)=>printArt['prop'+(18+i)]));
        await Promise.all([...Object.values(printArt),...printGems].map(im=>im.decode()));
    })().catch(error=>{printReady=null;throw error;});
    return printReady;
}
const cleanLook=()=>({toneVersion:2,hand:0,room:0,rings:Array(5).fill(null),bracelet:null});
let look=cleanLook(), collection=0, pendingJewel=null;
const collectionFaces=[9,2,8,5,6,7];
const collectionNames=['토끼 핑크','삼색 고양이','수달 바다','다람쥐 베리','판다 벚꽃','여우 등불'];
const collectionColors=[[1,0,9,2],[10,4,5,11],[7,6,8,10],[2,3,0,5],[10,9,0,6],[5,4,2,3]];
const handNames=['로지 포슬린','아이보리','웜 베이지','골든 베이지','올리브','캐러멜','브라운','딥 브라운'];
const roomNames=['분홍 발자국','섬 해변','벚꽃','등불 밤','카페','실험실','눈 내리는 창','꽃밭'];
const stampNames=['체크','깅엄','물방울','하트','줄무늬','얼룩','젖소','잔꽃','파도','별','프렌치 팁','물결'];
const stampPick={id:0,base:'#ffc6d8',ink:'#b94873'};
const copyLook=()=>JSON.parse(JSON.stringify(look));
function readLook(saved){
    const look=cleanLook();
    if(!saved)return look;
    if(Number.isInteger(saved.hand) && handArt[saved.hand]){
        const previous=[0,2,3,5,6,7], wardrobe=[3,3,5,5,6,6];
        look.hand=saved.toneVersion===2?saved.hand:(saved.toneVersion===1?previous:wardrobe)[saved.hand]??0;
    }
    if(roomArt[saved.room])look.room=saved.room;
    if(Array.isArray(saved.rings)) look.rings=look.rings.map((_,i)=>Number.isInteger(saved.rings[i]) && saved.rings[i]>=0 && saved.rings[i]<10?saved.rings[i]:null);
    if(Number.isInteger(saved.bracelet)&&saved.bracelet>=10&&saved.bracelet<18)look.bracelet=saved.bracelet;
    return look;
}
function restoreLook(saved){look=readLook(saved);}
// 12/6 사용자 '손 화면 뒤도 도트로': 팁 작업대와 같은 도트 살롱 그림을 손 뒤에 깔아요(사진·앨범에도 같이)
const roomScene=typeof salonScene!=='undefined'?salonScene:imageEl('art/tip-salon.webp');
function drawRoom(c,w,h,print=false,appearance=look){
    c.fillStyle='#fce4ef';c.fillRect(0,0,w,h);
    const im=roomScene;
    if(!im.complete||!im.naturalWidth){
        if(!im.dataset.waitRoom){im.dataset.waitRoom='1';im.addEventListener('load',()=>{if(typeof drawNow==='function')drawNow();},{once:true});}
        return;
    }
    const k=Math.max(w/im.naturalWidth,h/im.naturalHeight),dw=im.naturalWidth*k,dh=im.naturalHeight*k;
    c.save();c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(im,(w-dw)/2,(h-dh)*.3,dw,dh);c.restore();
}
// Ring centres and widths measured in the original image, in save-slot order.
const ringAnchors=[[797,703,.10,104],[657,623,.04,114],[514,601,0,130],[353,614,-.045,124],[196,838,-.30,137]];
function ringSite(i){
    const [x,y,a,w]=ringAnchors[i];return {x:x*handUnit,y:y*handUnit,a,w:w*handUnit};
}
const wristSite={x:523*handUnit,y:1240*handUnit,a:-.03,w:493*handUnit};
function drawJewelry(c,print=false,appearance=look){
    function piece(id,site){
        if(id===null)return;
        const im=print?printArt['prop'+id]:propArt[id];
        if(!im?.naturalWidth)return;
        c.save();c.translate(site.x,site.y);c.rotate(site.a);
        if(id<10){
            const h=site.w*.68;
            c.drawImage(im,-site.w/2,-h/2,site.w,h);
        }else{
            // Fit the whole strand and pendant within the portrait.
            const h=site.w*.28;
            c.drawImage(im,-site.w/2,-h/2,site.w,h);
        }
        c.restore();
    }
    appearance.rings.forEach((id,i)=>piece(id,ringSite(i)));piece(appearance.bracelet,wristSite);
}
function actionIcon(s){
    return ({'닫기':'×','계속 작업':'↶','완성 저장':'✓','새 손':pic('hand0'),'앨범':pic('prop29'),'도안':pic('prop28'),
        '다음 도안':'➜','주문 받기':'✓','불러오기':'↗','홈':'<svg class="px-home" viewBox="0 0 11 11" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M5 0h1v1h1v1h1v1h1v1h1v1h1v1h-1v5H7V7H4v4H1V6H0V5h1V4h1V3h1V2h1V1h1z"/></svg>' /* 12/5 '아이콘 다 맞춰줘': 도트 집 */,'소리 끄기':'♫','소리 켜기':'♪'})[s]||'✓';
}
function pic(name){
    if(/^hand[0-7]$/.test(name))name='hand-preview'+name.slice(-1);
    return '<img draggable="false" alt="" src="'+asset(name)+'">';}
function startScreen(){
    chooseWorkplace();
}
function wardrobe(tab='hand'){
    const c=modal('화장대');c.classList.add('dresser');
    const nav=document.createElement('div');nav.className='picture-tabs';c.append(nav);
    for(const [key,img,label] of [['hand','hand'+look.hand,'손'],['room','room'+look.room,'배경'],['rings','prop0','반지'],['bracelets','prop10','팔찌']]){
        button(nav,label,pic(img),key===tab,()=>{
            if(key==='hand'||key==='room'){wardrobe(key);return;}
            zoomed=false;group=2;page=0;sub=key;pendingJewel=null;close();
        },'mini');
    }
    const grid=document.createElement('div');grid.className=tab==='hand'?'picture-grid tone-row':'picture-grid';c.append(grid);
    (tab==='hand'?handNames:roomNames).forEach((name,i)=>button(grid,name,pic(tab+i),look[tab]===i,()=>{if(look[tab]!==i)remember(true);look[tab]=i;close();if(tab==='room'&&finishDressing){finishDressing=false;finishPhoto();}},'sample'));
    modalButton(c,'닫기',close);
}
function jewelryEntries(kind){
    const start=kind==='rings'?0:10,count=start?8:10;
    return Array.from({length:count},(_,i)=>({label:(start?'팔찌 ':'반지 ')+(i+1),src:asset('prop'+(start+i)),selected:pendingJewel===start+i,
        act(){pendingJewel=start+i;update();}}));
}
function placeJewel(id,pos){
    const {x,y}=portraitPoint(pos);
    if(id>=10){
        if(Math.hypot((x-wristSite.x)/1.6,y-wristSite.y)>102)return false;
        remember(true);look.bracelet=id;
    }else{
        const distances=nailsAt.map((_,i)=>{const s=ringSite(i),p=nailsAt[i];return Math.min(Math.hypot(x-s.x,y-s.y),Math.hypot(x-p[0],y-p[1]),Math.hypot(x-(s.x+p[0])/2,y-(s.y+p[1])/2));});
        const best=Math.min(...distances);if(best>74)return false;
        remember(true);look.rings[distances.indexOf(best)]=id;
    }
    pendingJewel=null;audio('tick');requestDraw();return true;
}
function attachJewelryDrag(){
    if(sub!=='rings' && sub!=='bracelets')return;
    [...$('tools').children].forEach((b,i)=>{
        const id=(sub==='rings'?0:10)+page*8+i;
        b.style.touchAction='none';
        b.onpointerdown=e=>{
            b.setPointerCapture(e.pointerId);
            const ghost=imageEl(asset('prop'+id));ghost.className='drag-jewel';document.body.append(ghost);
            const move=ev=>{ghost.style.left=ev.clientX+'px';ghost.style.top=ev.clientY+'px';};move(e);b.onpointermove=move;
            const end=ev=>{
                ghost.remove();b.onpointermove=b.onpointerup=b.onpointercancel=null;
                if(ev.type==='pointerup' && ev.clientY<cv.getBoundingClientRect().bottom && placeJewel(id,position(ev)))update();
            };b.onpointerup=b.onpointercancel=end;
        };
    });
}
function collections(){
    enterQuick('색');update();
}
function validStamp(s){return Number.isInteger(s.id)&&s.id>=0&&s.id<12&&[s.base,s.ink].every(v=>/^#[0-9a-f]{6}$/i.test(v));}
const inkCache=new Map();
function stampInk(s,print){
    const key=[s.id,s.ink,print].join('/');
    if(inkCache.has(key))return inkCache.get(key);
    const im=print?printArt['stamp'+s.id]:stampArt[s.id];if(!im.naturalWidth)return null;
    const tile=surface(im.naturalWidth,im.naturalHeight),c=tile.getContext('2d');c.drawImage(im,0,0);c.globalCompositeOperation='source-in';c.fillStyle=s.ink;c.fillRect(0,0,tile.width,tile.height);
    if(inkCache.size>60)inkCache.clear();inkCache.set(key,tile);return tile;
}
function drawStamp(c,s,print){
    const tile=stampInk(s,print);if(!tile)return;
    c.save();if(s.zone){const top=s.zone==='tip'?-.23:s.zone==='half'?0:.5;c.beginPath();c.rect(-.55,-.55,1.1,top+.55);c.clip();}
    c.fillStyle=s.base;c.fillRect(-.51,-.51,1.02,1.02);c.translate(s.offset||0,0);c.rotate(s.angle||0);c.globalAlpha=.94;const count=s.repeat||1;
    for(let j=0;j<count;j++)for(let i=0;i<count;i++)c.drawImage(tile,-.55+i*1.1/count,-.51+j*1.04/count,1.1/count,1.04/count);c.restore();
}
function stampPlate(){
    const c=modal('무늬 도장');c.classList.add('stamp-box');
    const grid=document.createElement('div');grid.className='engraved';c.append(grid);
    stampNames.forEach((name,i)=>button(grid,name,pic('stamp'+i),stampPick.id===i,()=>{stampPick.id=i;stampPlate();},'etch'));
    const row=document.createElement('div');row.className='ink-row';c.append(row);
    for(const k of ['base','ink']){
        const swatch=button(row,k==='base'?'바탕색':'무늬색','',false,()=>chooseInk(k),'ink-swatch');
        swatch.style.backgroundColor=stampPick[k];

    }
    button(row,'도장 묻히기',pic('prop27'),false,()=>{tool='stamp';zoomed=true;sub='';close();audio('tick');},'mini');modalButton(c,'닫기',close);
}
// A two-dimensional saturation/value pad works in WebViews with a text-only color input.
function chooseInk(channel){
    const c=modal(channel==='base'?'바탕색':'무늬색');
    const rgb=[1,3,5].map(i=>parseInt(stampPick[channel].slice(i,i+2),16)/255);
    const high=Math.max(...rgb),low=Math.min(...rgb),delta=high-low;
    let hue=delta?((rgb[0]===high?(rgb[1]-rgb[2])/delta:rgb[1]===high?2+(rgb[2]-rgb[0])/delta:4+(rgb[0]-rgb[1])/delta)*60+360)%360:0;
    let sat=high?delta/high:0,value=high;
    const pad=document.createElement('div'),marker=document.createElement('i'),bar=document.createElement('input');
    pad.className='colour-pad';pad.append(marker);c.append(pad);
    bar.type='range';bar.className='hue-bar';bar.min=0;bar.max=359;bar.value=Math.round(hue);bar.ariaLabel=t('색상');c.append(bar);
    const confirm=button(c,'색 적용','✓',false,stampPlate,'key');
    function preview(){
        pad.style.backgroundColor='hsl('+hue+' 100% 50%)';
        marker.style.left=sat*100+'%';marker.style.top=(1-value)*100+'%';
        const component=n=>{let k=(n+hue/60)%6;return Math.round(255*value*(1-sat*Math.max(0,Math.min(k,4-k,1)))).toString(16).padStart(2,'0');};
        stampPick[channel]='#'+[5,3,1].map(component).join('');confirm.style.backgroundColor=stampPick[channel];
    }
    function at(e){const r=pad.getBoundingClientRect();sat=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width));value=1-Math.max(0,Math.min(1,(e.clientY-r.top)/r.height));preview();}
    pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);at(e);};pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))at(e);};
    pad.tabIndex=0;pad.setAttribute('role','group');pad.ariaLabel=t('진하기');
    pad.onkeydown=e=>{const steps={ArrowRight:[.025,0],ArrowLeft:[-.025,0],ArrowUp:[0,.025],ArrowDown:[0,-.025]}[e.key];if(steps){e.preventDefault();sat=Math.max(0,Math.min(1,sat+steps[0]));value=Math.max(0,Math.min(1,value+steps[1]));preview();}};
    bar.oninput=()=>{hue=Number(bar.value);preview();};preview();
}
let clapUntil=0;
// Eye locations are relative to each animal in the 440-wide counter painting.
const hostPortraits=[
    [64,61,113,125,[[45,55],[81,54]],'#eba86d'],
    [176,70,102,116,[[33,47],[68,47]],'#f7dec9'],
    [280,57,82,129,[[26,69],[58,70]],'#ffece2']
];
function drawEyelids(g,eyes,fur){
    for(const [ex,ey] of eyes){
        g.fillStyle=fur;g.beginPath();g.ellipse(ex,ey,6,8,0,0,7);g.fill();
        g.strokeStyle='#603327';g.lineWidth=2;g.lineCap='round';g.beginPath();
        g.moveTo(ex-4,ey);g.quadraticCurveTo(ex,ey+3,ex+4,ey);g.stroke();
    }
}
function receptionBlinks(card){
    hostPortraits.forEach(([x,y,w,h,eyes,fur],i)=>{
        const layer=surface(1152,648),g=layer.getContext('2d');
        layer.className='hosts host-eyelids';layer.setAttribute('aria-hidden','true');
        layer.style.animationDelay=(-1.6*i)+'s';
        g.scale(1152/440,1152/440);g.translate(x,y);drawEyelids(g,eyes,fur);card.append(layer);
    });
}
function setupDeskHosts(){
    return; // 11/25: 위에 동물 얼굴만 동그랗게 떠 있던 것 빼기
    const shelf=$('shelf'),image=imageEl('art/salon-hosts.webp');
    image.onload=()=>{
        for(const [x,y,w,h,eyes,fur] of hostPortraits){
            const host=document.createElement('span');shelf.append(host);
            for(let blink=0;blink<2;blink++){
                const canvas=surface(w*2,h*2),g=canvas.getContext('2d');host.append(canvas);
                g.scale(2,2);const scale=image.naturalWidth/440;
                g.drawImage(image,x*scale,y*scale,w*scale,h*scale,0,0,w,h);
                if(blink)drawEyelids(g,eyes,fur);
            }
        }
    };
}
function cheerHosts(){
    for(const [i,host] of [...$('shelf').children].entries())
        host.animate([{transform:'translateY(0)'},{transform:'translateY(-5px) rotate(-5deg)'},{transform:'translateY(0)'},{transform:'translateY(-2px) rotate(3deg)'},{transform:'translateY(0)'}],{duration:520,delay:i*65});
}
function finishFriends(c){
    const row=document.createElement('div');row.className='finish-friends';row.innerHTML=pic('pal3')+'<b>♥</b>'+pic('pal7');c.append(row);
}
function setupBoutique(){
    const names=['레서판다','비버','삼색이','줄무늬 고양이','꽃 햄스터','밀짚모자 다람쥐','판다','여우','수달','토끼','발바닥','당근','도토리','조개 장식','커피잔','등불','물고기','슬라임 방울','젤리 장식'];
    gemNames.push(...names);stickerNames.push(...names);stickerIds.push(...names.map((_,i)=>i+12));


}
