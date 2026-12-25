// Keep the two benches independent while the player browses the entrance and album.
const draftPrefix='slimelab.nail.draft.', drafts=new Map();
let draftActive=false, draftDB=null;
const draftLimit=600000, overflow=new Set();
for(const place of ['hand','tips']){
    try{
        const record=JSON.parse(localStorage.getItem(draftPrefix+place));
        if(record?.design?.length===5)drafts.set(place,record);
    }catch{}
}
// Overflow storage for origins whose album has filled the localStorage quota.
try{
    const open=indexedDB.open('slimelab.nail.drafts',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('benches');
    open.onsuccess=()=>{
        draftDB=open.result;
        for(const place of ['hand','tips']){
            const read=draftDB.transaction('benches').objectStore('benches').get(place);
            read.onsuccess=()=>{
                if(read.result)overflow.add(place);
                if(read.result?.design?.length===5 && read.result.time>(drafts.get(place)?.time||0)){
                    drafts.set(place,read.result);
                    if(!draftActive&&document.querySelector('.card.workplace-picker'))chooseWorkplace();
                }
            };
        }
    };
}catch{}
let draftTimer;
function scheduleDraft(){
    if(!draftActive)return;
    clearTimeout(draftTimer);draftTimer=setTimeout(saveDraft,120);
}
function saveDraft(){
    clearTimeout(draftTimer);
    if(!draftActive)return;
    const record={selectedHex:colors[ci],paintSettings:{...paintSettings},portrait:7,time:Date.now(),mode,index,zoomed,group,category,tool,ci,credited,
        selectedPart,partFamilyPage,stoneColor,stoneSize,stoneShape,finishIndex,
        motifIndex,motifInks:motifInks.slice(),motifScale,motifAngle,
        look:copyLook(),beforePhoto,spa:{...spa,peeled:[...spa.peeled]},
        design:set.map(n=>packNail(active?.grab?.n===n ? undos.at(-1)?.[1]||n : n)),order:mode==='order'?orderSet.map(packNail):null};
    drafts.set(workplace,record);
    const key=draftPrefix+workplace,place=workplace,text=JSON.stringify(record);
    // 11/25: 너무 큰 작업은 앱이 같이 쓰는 칸 대신 IndexedDB에(다른 게임 저장이 막히지 않게)
    if(text.length<=draftLimit||!draftDB)try{
        localStorage.setItem(key,text);
        if(overflow.delete(place))draftDB?.transaction('benches','readwrite').objectStore('benches').delete(place);
        return;
    }catch{}
    if(draftDB)try{
        const job=draftDB.transaction('benches','readwrite');
        job.objectStore('benches').put(JSON.parse(text),place);overflow.add(place);
        job.oncomplete=()=>{if(overflow.has(place))try{localStorage.removeItem(key);}catch{}};
    }catch{}
}
function resumeDraft(place){
    const d=drafts.get(place);
    if(!d)return;
    if(d.category===3 && typeof packedCellUrl!=='function'){
        const version=dialogVersion;
        loadArtScript('cell-images.js').then(()=>{if(dialogVersion===version)resumeDraft(place);}).catch(()=>{});
        return;
    }
    for(const k of Object.keys(specialWidths))delete paintSettings[k+"Size"];
    delete paintSettings.beforeErase;
    resetLens();
    // 12/12 아스트라: 반사 재질을 저장하기 전 작품은 기본 유광 병으로 이어 간다.
    Object.assign(paintSettings,{custom:null,partFinish:{},size:1,opacity:.85,bottle:-1,page:0,magnet:0,load:4,wide:.65,resinDepth:1.65,resinWidth:.18,resinTint:false,puffDepth:1.9,puffWidth:.10,bottleInk:null,lastGelHex:null,puff:0,dotWidth:.034,reflection:0},d.paintSettings);
    if(paintSettings.size===3)paintSettings.size=0;
    resetSalon();workplace=place;set=d.design.map(unpackNail);mode=d.mode;
    orderSet=d.order?.map(unpackNail)||order();restoreLook(d.look);
    spa={...freshSpa(),...d.spa,peeled:new Set(d.spa?.peeled||[])};
    // 저장된 시각은 지난번에 켰을 때의 시계라, 다시 열면 모두 지나간 일로 맞춰요
    spa.dip=0;spa.ripples=[];spa.drops=[];spa.peelTimes=[];for(const i of spa.peeled)spa.peelTimes[i]=-1e4;
    if(spa.gloveAt)spa.gloveAt=performance.now()-2000;
    for(const p of [...spa.foam,...spa.ingredients])p.t=-1e4;
    ({beforePhoto,index,zoomed,group,category,tool,ci,credited,selectedPart,partFamilyPage,
        stoneColor,stoneSize,stoneShape,finishIndex}={beforePhoto:'',index:2,zoomed:false,group:1,category:0,tool:'color',ci:0,credited:false,selectedPart:caseFamilies[0][0].id,partFamilyPage:0,stoneColor:0,stoneSize:1,stoneShape:0,finishIndex:0,...d});
    // 12/12 아스트라: 예전 작업대에서 딸기를 집고 있었다면 새 스티커 선반으로 이어 간다.
    if(/^#[0-9a-f]{6}$/i.test(d.selectedHex))ci=MyPolish.register(d.selectedHex);
    if(category===3 && partsById.get(selectedPart)?.flatDecal)category=stickerTab;
    motifIndex=Number.isInteger(d.motifIndex)&&motifDefaults[d.motifIndex]?d.motifIndex:0;
    motifInks=Array.isArray(d.motifInks)&&d.motifInks.length===motifDefaults[motifIndex].length&&d.motifInks.every(v=>/^#[0-9a-f]{6}$/i.test(v))?d.motifInks.slice():motifDefaults[motifIndex].slice();
    motifScale=d.motifScale>=.55&&d.motifScale<=1.8?d.motifScale:1;
    motifAngle=Number.isFinite(d.motifAngle)&&Math.abs(d.motifAngle)<=90?d.motifAngle:0;
    if(d.portrait!==7)beforePhoto='';
    // 11/26: 뺀 놀이(따라 하기·손 관리·길이 연장)가 남은 예전 저장은 마음대로 꾸미기로 열어요
    mode='free';spa.spots=[];for(const n of set)if(n.ext&&n.ext.stage<6)delete n.ext;
    if(d.salon){for(const n of set)delete n.old;tool='color';zoomed=false;} // 12/09 뺀 '손님 받기'로 하던 저장: 옛 젤·손질 도구 없이 보통 손으로 열어요
    draftActive=true;active=chosen=null;placing=0;undos=[];cameraTarget='';flight=null;
    Object.assign(overviewZoom,{scale:1,x:0,y:0});close();
}
function addDraftChoice(row,place){
    const d=drafts.get(place);if(!d)return;
    const b=button(row,(place==='hand'?'손':'팁')+' 계속','',false,()=>resumeDraft(place),'draft-key');
    b.style.gridColumn=place==='hand'?'1':'2';
    let design;
    try{design=d.design.map(unpackNail);}catch{b.remove();drafts.delete(place);return;}
    const tile=surface(180,84),tone=readLook(d.look).hand;
    const paint=()=>specimen(tile,design,tone);
    for(const im of new Set([handArt[tone],...design.flatMap(n=>n.items.map(it=>partImage(it.id)))].filter(Boolean))){
        if(!im.naturalWidth)im.addEventListener('load',paint,{once:true});
    }
    paint();b.append(tile,document.createTextNode('↪'));
}
window.addEventListener('pagehide',saveDraft);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveDraft();});
