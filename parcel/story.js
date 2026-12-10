'use strict';
const regionIds = [
  "acorn-planter",
  "harbor-lantern",
  "bread-sign",
  "star-mobile",
  "cloud-postbox"
];
const keepsakeKey='slimelab.parcel.keepsakes.v1', unlockKey='slimelab.parcel.unlock.v1';
function readValue(key) { try { return localStorage.getItem(key); } catch { return null; } }
function readIds() { try { const a=JSON.parse(readValue(keepsakeKey)); return Array.isArray(a)?a:[]; } catch { return []; } }
const earned=new Set(readIds());
function award(id){
    for(const id of readIds()) earned.add(id);
    earned.add(id);
    try { localStorage.setItem(keepsakeKey,JSON.stringify([...earned])); } catch {}
}
let hostUnlock;
function unlocked(value){return value===true || value==='true' || value==='1' || value===1;}
window.SlimeParcel=Object.freeze({get unlocked(){return hostUnlock ?? unlocked(readValue(unlockKey));}});
window.addEventListener('message',e=>{
    if(parent!==window && e.source===parent && e.data?.type===unlockKey) hostUnlock=unlocked(e.data.unlocked);
});
function portrait(panel,pose){
    const im=document.createElement('img');im.className='portrait';im.alt=strings.bear;
    im.src='art/bear-'+pose+'.webp';panel.append(im);
}
function departure(){
    // 12/07 사용자 '이것좀 없애줘' → '시작 버튼 누르면 시작해': 곰 편지(도착·지역 이야기) 대신 시작 버튼만. 편지는 편지함에서 그대로 읽어요
    btn(actions(page(strings.title)),strings.dispatch,close);
}
function letter(region,back,label){
    const p=page(region.name),panel=block(p,'comic');portrait(panel,'letter');
    const speech=block(panel,'speech');block(speech,'line').textContent=region.letter;
    btn(actions(p),label,back);
}
function letters(){
    const p=page(strings.book),list=block(p,'letter-list');
    const collected=strings.regions.filter((_, i)=>earned.has(regionIds[i]));
    for(const region of collected)btn(list,region.name,()=>letter(region,letters,strings.book));
    btn(actions(p),parcelIcons.close,close);
}
