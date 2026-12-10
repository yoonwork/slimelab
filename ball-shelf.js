// 왁뿌볼 보관함 저장 (ball.html). 시험: node tools/test/ball-shelf.test.js
// 저장된 글자가 깨져서(JSON 손상) 읽지 못하면 빈 보관함처럼 보여요. 그 상태에서 새 공을 저장하면 예전에는
// 깨진 원본을 그대로 덮어써서 되살릴 길이 없어졌어요. 이제는 쓰기 전에 원본 글자를 백업 키에 옮겨 두고,
// 백업이 안 되면(저장 공간 부족 등) 아예 쓰지 않아요.
(function(root){
 'use strict';
 function create(storage,key){
  const backupKey=key+'-damaged';
  const get=k=>{try{return storage.getItem(k)}catch(e){return undefined}};
  // { ok:false } = 읽지 못하는 손상 데이터
  function parse(raw){
   if(raw==null||raw==='')return{ok:true,list:[]};
   try{const a=JSON.parse(raw);if(Array.isArray(a))return{ok:true,list:a.filter(r=>r&&typeof r==='object'&&r.id)}}catch(e){}
   return{ok:false,list:[]};
  }
  // 깨진 원본을 backupKey, backupKey-1, -2 … 중 빈 칸에 보관해요(같은 글자가 이미 있으면 그대로 둬요).
  function backup(raw){
   try{
    for(let i=0;i<20;i++){
     const k=i?backupKey+'-'+i:backupKey,v=storage.getItem(k);
     if(v===raw)return true;
     if(v==null){storage.setItem(k,raw);return storage.getItem(k)===raw}
    }
   }catch(e){}
   return false;
  }
  return{
   backupKey,
   read(){const raw=get(key);return raw===undefined?[]:parse(raw).list},
   damaged(){const raw=get(key);return raw!==undefined&&!parse(raw).ok},
   write(list){
    const raw=get(key);
    if(raw===undefined)return false;
    if(!parse(raw).ok&&!backup(raw))return false; // 백업 못 하면 깨진 원본을 덮어쓰지 않아요
    try{storage.setItem(key,JSON.stringify(list));return true}catch(e){return false}
   }
  };
 }
 root.BallShelf={create};
})(typeof window==='undefined'?globalThis:window);
