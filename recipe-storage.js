(function(root){
 'use strict';
 const key='clear-slimes',draftKey='clear-slime-draft',limit=12,shelfLimit=()=>typeof root.slimeShelfLimit==='function'?root.slimeShelfLimit():limit,clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 // 색: 물감 번호(0~6 기본, 7~12 파스텔) 또는 직접 고른 '#rrggbb'. 예전 저장본의 번호는 그대로 읽어요
 const PIGMENTS=13,HEX=/^#[0-9a-f]{6}$/i;
 // 퍼티는 없앴어요(1.3): 예전에 저장한 퍼티도 슬라임으로 열려요
 function clean(recipe,ids,idx){
  if(!recipe||typeof recipe!=='object'||!Array.isArray(recipe.parts))return null;
  // 빠진 파츠는 그 자리 배치와 함께 짝지어 빼요(예전엔 하나만 빠져도 나머지 배치까지 다 지워졌어요)
  const src=recipe.parts.slice(0,5000),hasLayout=Array.isArray(recipe.layout)&&recipe.layout.length>=src.length,keep=[];src.forEach((p,i)=>{if(ids.has(p))keep.push(i)});
  const parts=keep.map(i=>src[i]);
  const layout=hasLayout?keep.map(i=>recipe.layout[i]).map(p=>p&&['x','y','rot','sink','scale'].every(k=>Number.isFinite(p[k]))?{x:+clamp(p.x,0,1).toFixed(4),y:+clamp(p.y,0,1).toFixed(4),rot:+(+p.rot).toFixed(3),sink:+clamp(p.sink,0,1).toFixed(3),scale:+clamp(p.scale,.005,.1).toFixed(4)}:null):[];
  return {id:String(recipe.id||(Number.isInteger(idx)?'old-'+idx:Date.now())).slice(0,80),base:['ocean','crystal','pink','night'].includes(recipe.base)?recipe.base:'crystal',parts,layout,partSize:Number.isInteger(recipe.partSize)?clamp(recipe.partSize,1,recipe.sizeScale===10?10:5):(recipe.sizeScale===10?5:3),sizeScale:recipe.sizeScale===10?10:5,material:'slime',finish:recipe.finish==='clear'?'clear':'milky',texture:['butter','cloud','crunch','glitter','icing'].includes(recipe.texture)?recipe.texture:'jelly',look:['glow','metal','chrome','gold'].includes(recipe.look)?recipe.look:'',colors:Array.isArray(recipe.colors)?[...new Set(recipe.colors.slice(0,16).filter(c=>(Number.isInteger(c)&&c>=0&&c<PIGMENTS)||(typeof c==='string'&&HEX.test(c))).map(c=>typeof c==='string'?c.toLowerCase():c))]:[],colorStrength:clamp(Number(recipe.colorStrength)||35,10,70),date:typeof recipe.date==='string'?recipe.date.slice(0,40):'',thumbnail:typeof recipe.thumbnail==='string'&&recipe.thumbnail.length<180000&&/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(recipe.thumbnail)?recipe.thumbnail:null,
   // 완성 슬라임은 사진이 곧 모습이라 같이 저장해요(없으면 다시 열 때 전혀 다른 슬라임이 나왔어요). 이름은 보관함에서 알아보라고
   ...(typeof recipe.photo==='string'&&/^img\/[\w-]+\.(jpe?g|png|webp)$/.test(recipe.photo)?{photo:recipe.photo}:{}),...(typeof recipe.name==='string'&&recipe.name?{name:recipe.name.slice(0,30)}:{})};
 }
 function create(storage,allowed){
  const ids=new Set(allowed);
  return {limit,
   // 저장된 원본 목록. add/remove는 이 원본을 그대로 다시 써요: 예전에는 정리된(clean) 목록을 다시 써서,
   // 카탈로그에서 빠진 파츠가 있으면 슬라임 하나 저장·삭제할 때 다른 슬라임들의 그 파츠·배치·사진까지 영구히 지워졌어요.
   raw(){const raw=storage.getItem(key);if(!raw)return[];let parsed;try{parsed=JSON.parse(raw)}catch(e){parsed=null}if(Array.isArray(parsed))return parsed;
    /* 목록이 망가졌으면(잘린 JSON 등) 원본을 따로 보관해 두고 빈 보관함으로 다시 시작해요. 예전엔 계속 오류가 나서 보관함 열기·저장·삭제가 영영 막혔어요 */
    const bak=key+'-damaged-'+Date.now();storage.setItem(bak,raw);storage.removeItem(key);return[]},
   read(){return this.raw().map((r,i)=>clean(r,ids,i)).filter(Boolean)}, // id 없는 예전 항목은 자리 번호로 고정 id(old-n)를 줘서 지울 수 있어요 // 망가진 항목 하나 때문에 보관함 전체가 막히지 않게 그것만 건너뛰어요
   add(recipe){const recipes=this.read();if(recipes.length>=shelfLimit())throw Error('SHELF_FULL');const valid=clean(recipe,ids);if(!valid)throw Error('Invalid recipe');storage.setItem(key,JSON.stringify([valid,...this.raw()]));return valid},
   remove(id){this.read();storage.setItem(key,JSON.stringify(this.raw().filter((r,i)=>r&&typeof r==='object'&&String(r.id||'old-'+i).slice(0,80)!==String(id))))},
   // The unsaved slime in progress. It never throws: losing a draft must not break play.
   readDraft(){try{const raw=storage.getItem(draftKey);return raw?clean(JSON.parse(raw),ids):null}catch(error){return null}},
   saveDraft(recipe){try{const valid=clean(recipe,ids);if(valid)storage.setItem(draftKey,JSON.stringify(valid))}catch(error){}},
   // 사진 없는 예전 슬라임: 다시 열었을 때 찍은 사진을 그 항목에만 넣어요(다른 항목은 원본 그대로)
   setThumb(id,thumb){try{if(typeof thumb!=='string'||thumb.length>=180000||!/^data:image\/(png|webp|jpeg)/.test(thumb))return false;const list=this.raw();let hit=false;list.forEach((r,i)=>{if(r&&typeof r==='object'&&!r.thumbnail&&String(r.id||'old-'+i).slice(0,80)===String(id)){r.thumbnail=thumb;hit=true}});if(hit)storage.setItem(key,JSON.stringify(list));return hit}catch(error){return false}},
   clearDraft(){try{storage.removeItem(draftKey)}catch(error){}}
  };
 }
 root.RecipeStorage={create};
})(typeof window==='undefined'?globalThis:window);
