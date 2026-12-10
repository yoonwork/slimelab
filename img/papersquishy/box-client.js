/* 11/27 앱으로 옮김(슬라임랩_실험/스퀴시랜덤상자_1125/web/box-client.js, canSend만 넓힘). 랜덤 상자: 물건이 사라지거나 두 개가 되지 않게 하는 일지(화면 없음). 네트워크 일은 한 줄로 세워 하나씩만 해요. */
(function(root,f){var a=f();if(typeof module==='object'&&module.exports)module.exports=a;else root.SwapBox=a;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
var GOT=/^s[wm]-[0-9a-f]{32}(-[0-2])?$/,KEY='papersquishy-swapbox-v1',ID='slime-rank-id';
function hex(){var b=new Uint8Array(16);crypto.getRandomValues(b);return Array.prototype.map.call(b,function(x){return x.toString(16).padStart(2,'0');}).join('');}
/* 보낼 수 있는 것(11/26 서버 rules.js와 같게): 사진만 빼고 다(직접 그린 모양·그림 포함). 선·점 한도는 앱(core.js)과 서버가 같아요 */
function canSend(d){if(!d||d.photo||!Array.isArray(d.strokes)||d.strokes.length>96)return false;if(d.shape===8&&!(Array.isArray(d.outline)&&d.outline.length>=48&&d.outline.length<=192))return false;var n=0;for(var i=0;i<d.strokes.length;i++)n+=d.strokes[i][3].length/2;return n<=2400;}
function create(o){ /* o: {core, storage, call(path,body)->Promise(json|{offline:true}), onchange(kind,data)} */
 var C=o.core,S=o.storage,tell=o.onchange||function(){},J=null,chain=Promise.resolve(),meetLive='',info={left:null,banned:0,offline:false,expired:false};
 function load(){try{J=JSON.parse(S.getItem(KEY)||'null');}catch(e){J=null;}if(!J||J.v!==1)J={v:1,cur:null,acks:[],reps:[],hid:[],meet:null};}
 function save(){S.setItem(KEY,JSON.stringify(J));}
 function list(){return C.read(S);}
 function drop(id){var l=list();if(l.some(function(r){return r.id===id;}))C.write(S,l.filter(function(r){return r.id!==id;}));}
 function add(id,d){var l=list();if(!l.some(function(r){return r.id===id;}))C.write(S,l.concat([{id:id,d:d}]));}
 function installId(){var id=S.getItem(ID);if(!/^[0-9a-f]{32}$/.test(id||'')){id=hex();S.setItem(ID,id);}return id;}
 /* 켤 때: 일지대로 보관함을 맞춰요(여러 번 해도 같음) */
 function boot(){load();J.hid.forEach(function(h){drop(h.id);});if(J.cur){if(J.cur.ph==='got'||J.cur.ph==='home')settle();else drop(J.cur.id);}if(J.meet){if(J.meet.ph!=='live')meetDone();else J.meet.items.forEach(function(x){drop(x.id);});}}
 /* 받은 것/되찾은 것을 보관함에 넣기: 먼저 일지에 적고 → 보관함에 넣고 → 일지를 지움. 자리가 없으면 상자에 그대로 있어요 */
 function settle(){var c=J.cur;if(!c||(c.ph!=='got'&&c.ph!=='home'))return false;
  if(c.ph==='got')drop(c.id);
  try{add(c.ph==='got'?'sw-'+c.req:c.id,c.ph==='got'?c.got:c.d);}catch(e){if(e&&e.crash)throw e;info.full=true;return false;}
  info.full=false;if(J.acks.indexOf(c.req)<0)J.acks.push(c.req);J.cur=null;save();return true;}
 function receive(item){J.cur.ph='got';J.cur.got=C.validate(item);save();var c=J.cur;var ok=settle();tell('got',{id:'sw-'+c.req,d:c.got,gave:c.d,stored:ok});}
 function restore(){J.cur.ph='home';save();var c=J.cur;settle();tell('home',{id:c.id,d:c.d,why:c.why});}
 /* 만남: 낸 물건은 끝날 때까지 일지에 맡겨 두고, 서버의 마지막 모습(swap/end)대로만 정리해요 */
 function meetEnd(v){var m=J.meet;if(!m||m.ph!=='live'||m.room!==v.room)return false;if(v.phase==='swap'){m.ph='got';m.got=v.got.map(function(d){return C.validate(d);});m.gave=v.gave;}else if(v.phase==='end'||v.phase==='none'){m.ph='home';}else return false;save();return meetDone();}
 function meetDone(){var m=J.meet;if(!m||m.ph==='live')return false;try{
  if(m.ph==='got'){m.items.forEach(function(x){drop(x.id);});m.got.forEach(function(d,i){add('sm-'+m.room+'-'+i,d);});m.items.slice(m.gave).forEach(function(x){add(x.id,x.d);});}
  else m.items.forEach(function(x){add(x.id,x.d);});
  }catch(e){if(e&&e.crash)throw e;info.full=true;return false;}info.full=false;J.meet=null;save();return true;}
 function q(f){var p=chain.then(f);chain=p.catch(function(){});return p;}
 function net(r){info.offline=!!(r&&r.offline);if(r&&r.left!=null)info.left=r.left;}
 function call(path,b){b.installId=installId();return o.call(path,b).then(function(r){net(r);return r;},function(){net({offline:true});return {ok:false,offline:true};});}
 async function sendPut(){var c=J.cur,r=await call('/swap/put',{req:c.req,item:c.d});
  if(r.ok){if(r.state==='swapped')receive(r.item);else if(r.state==='back')restore();else {c.ph='wait';c.since=r.since;c.until=r.until;save();tell('wait');}}
  else if(/^(banned|daily|busy|bad_item|req_reused)$/.test(r.error||'')){if(r.error==='banned')info.banned=r.until;if(r.error==='daily')info.left=0;c.ph='cancel';c.why=r.error;save();await sendCancel();} /* 거절되어도 되찾기를 남긴 뒤 돌려놓아요(늦게 온 같은 요청이 들어가지 못하게) */
 }
 async function sendCancel(){var c=J.cur,r=await call('/swap/cancel',{req:c.req});if(!r.ok)return;if(r.state==='swapped')receive(r.item);else if(r.state==='back')restore();}
 async function sync(){
  var a=J.acks.slice(),c=J.cur,r=await call('/swap/check',{ack:a,req:c&&c.ph==='wait'?[c.req]:[]});
  if(r.ok){info.banned=r.banned||0;if(a.length){J.acks=J.acks.filter(function(x){return a.indexOf(x)<0;});save();}
   for(var i=0;i<r.items.length;i++){var it=r.items[i];
    if(J.cur&&J.cur.req===it.req){if(J.cur.ph!=='wait')continue;
     if(it.state==='swapped')receive(it.item);else if(it.state==='back'||it.state==='none')restore();else {info.expired=it.state==='expired';J.cur.until=it.until;}}
    else if(!J.cur&&J.acks.indexOf(it.req)<0&&it.state!=='none'){ /* 일지에 없는 내 것(앱을 다시 깐 경우) */
     if(it.state==='swapped'){J.cur={req:it.req,id:'sb-'+it.req,d:it.item,ph:'wait'};receive(it.item);}
     else if(it.mine){J.cur={req:it.req,id:'sb-'+it.req,d:C.validate(it.mine),ph:'wait',since:it.since,until:it.until};if(it.state==='back')restore();else {save();tell('wait');}}}
   }}
  for(var k=J.reps.slice(),n=0;n<k.length&&!info.offline;n++){var rr=await (k[n].slice(0,2)==='m:'?call('/meet/report',{room:k[n].slice(2)}):call('/swap/report',{req:k[n]}));if(rr.ok||rr.error==='none'||rr.error==='bad_req'){J.reps=J.reps.filter(function(x){return x!==k[n];});save();}}
  return r;}
 async function pump(){settle();meetDone();
  if(J.meet&&J.meet.ph==='live'&&meetLive!==J.meet.room){var mr=J.meet.room,v=await call('/meet/leave',{room:mr});if(v.ok){v.room=mr;meetEnd(v);}} /* 만나다 꺼졌으면 나가기로 결과를 확인 */
  if(J.cur&&J.cur.ph==='put')await sendPut();if(J.cur&&J.cur.ph==='cancel')await sendCancel();await sync();tell('state');}
 boot();
 return {
  info:info,list:list,canSend:canSend,installId:installId,
  get cur(){return J.cur;},get pending(){return J.acks.length+J.reps.length;},get hidden(){return J.hid;},
  isGot:function(id){return GOT.test(id);},
  put:function(id){if(J.cur)return false;var r=list().find(function(x){return x.id===id;});if(!r||!canSend(r.d))return false;
   J.cur={req:hex(),id:id,d:r.d,ph:'put'};save();drop(id);tell('put');return true;},
  cancel:function(){if(!J.cur||(J.cur.ph!=='put'&&J.cur.ph!=='wait'))return false;J.cur.ph='cancel';save();tell('state');return true;},
  report:function(id){var r=list().find(function(x){return x.id===id;});if(!r||!GOT.test(id))return false;var rp=id[1]==='m'?'m:'+id.slice(3,35):id.slice(3);
   J.hid=J.hid.filter(function(h){return h.id!==id;}).concat([{id:id,d:r.d}]).slice(-20);if(J.reps.indexOf(rp)<0)J.reps.push(rp);save();drop(id);tell('state');return true;},
  call:call,get meet(){return J.meet;},
  meetLive:function(room){meetLive=room||'';},
  meetLay:function(room,id){if(J.meet&&(J.meet.room!==room||J.meet.ph!=='live'))return null;var r=list().find(function(x){return x.id===id;});if(!r||!canSend(r.d))return null;
   var m=J.meet||{room:room,ph:'live',items:[]};m.items=m.items.concat([{id:id,d:r.d}]);J.meet=m;save();drop(id);return r;},
  meetEnd:meetEnd,
  pump:function(){return q(pump);}
 };
}
return {create:create,canSend:canSend,KEY:KEY};
});
