/* 11/25 사용자: 말랑이 거래 놀이 — 종이 판 위에서 동물 친구와 X · + · V 로 바꿔요.
   V = 좋아(바꾼다) / + = 하나 더 주면 생각해 볼게(얹어 준 뒤 누른 쪽이 다시 고름) / X = 안 바꿀래(그 판 끝) */
import * as THREE from '../../three.module.min.js';
/* 11/26 거래 끝 글·나가기 글(40개 언어) */
const TXT={"en":["It’s over!","Leave","End the trade?","Yes","No"],"ja":["おしまい！","出る","おわりにする？","はい","いいえ"],"zh-Hans":["结束啦！","离开","要结束吗？","是","否"],"zh-Hant":["結束囉！","離開","要結束嗎？","是","否"],"es":["¡Se terminó!","Salir","¿Terminar el cambio?","Sí","No"],"fr":["C’est terminé !","Quitter","Terminer l’échange ?","Oui","Non"],"de":["Das war’s!","Verlassen","Tausch beenden?","Ja","Nein"],"pt":["Acabou!","Sair","Encerrar a troca?","Sim","Não"],"id":["Selesai!","Keluar","Akhiri pertukaran?","Ya","Tidak"],"vi":["Kết thúc rồi!","Rời đi","Kết thúc trao đổi?","Có","Không"],"fil":["Tapos na!","Umalis","Tapusin na ang palitan?","Oo","Hindi"],"th":["จบแล้ว!","ออก","จบการแลกไหม?","ใช่","ไม่"],"ru":["Обмен окончен!","Выйти","Закончить обмен?","Да","Нет"],"tr":["Bitti!","Çık","Takas bitsin mi?","Evet","Hayır"],"it":["È finita!","Esci","Terminare lo scambio?","Sì","No"],"ms":["Tamat!","Keluar","Tamatkan pertukaran?","Ya","Tidak"],"hi":["खत्म हो गया!","बाहर जाएँ","अदला-बदली खत्म करें?","हाँ","नहीं"],"pl":["Koniec!","Wyjdź","Zakończyć wymianę?","Tak","Nie"],"nl":["Afgelopen!","Verlaten","Ruil beëindigen?","Ja","Nee"],"uk":["Обмін завершено!","Вийти","Завершити обмін?","Так","Ні"],"sv":["Slut!","Lämna","Avsluta bytet?","Ja","Nej"],"cs":["Konec!","Odejít","Ukončit výměnu?","Ano","Ne"],"ro":["S-a terminat!","Ieși","Închei schimbul?","Da","Nu"],"el":["Τέλος!","Έξοδος","Τέλος ανταλλαγής;","Ναι","Όχι"],"hu":["Vége!","Kilépés","Befejezed a cserét?","Igen","Nem"],"bn":["শেষ হয়ে গেছে!","বের হও","বদল শেষ করবে?","হ্যাঁ","না"],"ar":["انتهى التبادل!","خروج","هل تنهي التبادل؟","نعم","لا"],"he":["נגמר!","יציאה","לסיים את ההחלפה?","כן","לא"],"da":["Slut!","Forlad","Afslut byttet?","Ja","Nej"],"fi":["Se loppui!","Poistu","Lopetetaanko vaihto?","Kyllä","Ei"],"nb":["Slutt!","Gå ut","Avslutte byttet?","Ja","Nei"],"fa":["تمام شد!","خروج","مبادله تمام شود؟","بله","نه"],"ur":["ختم ہو گیا!","باہر جائیں","تبادلہ ختم کریں؟","ہاں","نہیں"],"ta":["முடிந்தது!","வெளியேறு","பரிமாற்றத்தை முடிக்கவா?","ஆம்","இல்லை"],"te":["ముగిసింది!","బయటకు","మార్పిడి ముగించాలా?","అవును","కాదు"],"mr":["संपलं!","बाहेर पडा","अदलाबदल संपवायची?","हो","नाही"],"sk":["Koniec!","Odísť","Ukončiť výmenu?","Áno","Nie"],"hr":["Gotovo!","Izađi","Završiti zamjenu?","Da","Ne"],"ca":["S’ha acabat!","Surt","Acabar l’intercanvi?","Sí","No"]},TX=i=>{const l=window.I18N&&I18N.lang||'ko';return l==='ko'?['종료됩니다!','나가기','종료하시겠습니까?','네','아니요'][i]:(TXT[l]||TXT.en)[i];};
const PS=window.PS,{C,T,Stage,preview}=PS,RM=PS.reducedMotion;
const W=ms=>new Promise(r=>setTimeout(r,RM?Math.min(ms,90):ms)),rnd=a=>a[(Math.random()*a.length)|0];
const FRIENDS=[ /* k: 내 쪽 값이 친구 쪽 값×k 이상이어야 좋아해요 */
 {id:'bear',k:1.15,fur:'#fff3e2',line:'#c9a184'},      /* 욕심쟁이 */
 {id:'duckling',k:.8,fur:'#ffe58a',line:'#d9a441'},   /* 후한 친구 */
 {id:'kitten',k:0,fur:'#ffe9d2',line:'#d59a72'},       /* 변덕(그때그때 달라요) */
 {id:'rabbit',k:1,fur:'#fff7fa',line:'#e3a9bd'}];      /* 딱 맞아야 좋아해요 */
const MARK={x:'<svg viewBox="0 0 100 100"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M24 22Q52 44 78 80M79 20Q50 50 21 79" stroke="#e3285a" stroke-width="19"/><path d="M27 24q7 5 11 10M70 24q4-3 7-5" stroke="#fff" stroke-width="4" opacity=".8"/></g></svg>',
 p:'<svg viewBox="0 0 100 100"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M50 15Q52 50 50 85M15 51Q50 48 85 50" stroke="#2b68d8" stroke-width="20"/><path d="M46 17q-1 8 0 14M18 47q7-1 13-1" stroke="#fff" stroke-width="4" opacity=".8"/></g></svg>',
 v:'<svg viewBox="0 0 100 100"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M18 50Q32 60 41 80Q58 44 85 20" stroke="#3fa535" stroke-width="19"/><path d="M68 30q7-6 13-9M21 50q4 2 7 5" stroke="#fff" stroke-width="4" opacity=".8"/></g></svg>'};
const px=(rows,col)=>'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+rows[0].length+' '+rows.length+'" shape-rendering="crispEdges">'+rows.map((r,y)=>[...r].map((c,x)=>c==='#'?'<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+col+'"/>':'').join('')).join('')+'</svg>');
const QR=px(['###.#.###','#.#...#.#','###.#.###','....#....','#.##.##.#','....#....','###.#.#.#','#.#..##..','###.#..##'],'#c2267a'),CAM=px(['..###....','#########','#..###..#','#.#...#.#','#.#...#.#','#..###..#','#########'],'#c2267a');
const DICE=px(['.#######.','#########','##.###.##','#########','####.####','#########','##.###.##','#########','.#######.'],'#c2267a');
const HEART=px(['.##.##.','#######','#######','.#####.','..###..','...#...'],'#ff9cc8'),STAR=px(['...#...','...#...','#######','.#####.','.##.##.','#.....#'],'#ffd24a');
let revealed=0,signF,signM,holes,beat,root,desk,mat,fz,mz,mid,paw,cap,capMe,over,ask,tray,chip,S=null,gen=0,friendAt=0,capTimer=0,capMeTimer=0,rejudge=0,st=null,built=false;
/* ---------- 소리(톡 · 반짝). 종이 구겨지는 소리는 본앱 녹음을 그대로 써요 ---------- */
let ac=null;function audio(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{});}catch{}}
const soundOn=()=>{try{return !window.SlimeSound||window.SlimeSound.on()}catch{return true}};
function tone(f,t0,dur,vol,type='sine'){if(!ac||!soundOn())return;try{const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+t0;o.type=type;o.frequency.setValueAtTime(f,t);if(type==='triangle')o.frequency.exponentialRampToValueAtTime(f*.5,t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+dur+.02);}catch{}}
const tick=()=>tone(520,0,.07,.12,'triangle'),chime=()=>[1047,1319,1568,2093].forEach((f,i)=>tone(f,i*.07,.35,.07)),crinkle=p=>{try{PS.sound.play(p);PS.haptic();}catch{}};
/* ---------- 스퀴시 그림: 진짜 3D 종이 스퀴시를 한 번 찍어서 써요(정사각 그림이라 늘어나지 않아요) ---------- */
let snap=null,snapCv=null;const cache=new Map();
function sprite(d,tilt,blockRole){const key=(tilt?'t':'')+(blockRole||'')+JSON.stringify(d);let m=cache.get(key);
 if(!m){m=document.createElement('canvas');m.width=m.height=220;let ok=false;
  try{if(!snap){snapCv=document.createElement('canvas');snapCv.style.cssText='position:fixed;left:-600px;top:0;width:220px;height:220px;visibility:hidden;pointer-events:none';document.body.append(snapCv);snap=new Stage(snapCv);}
   snap.clear();{const o=snap.add(d,{role:blockRole||'main'});if(blockRole){o.material.emissive.set(0xffffff);o.material.emissiveMap=o.material.map;o.material.emissiveIntensity=.42;o.group.rotation.set(0,0,0);o.group.scale.setScalar(.92);o.baseScale=.92;}if(tilt){if(o.shadow)o.shadow.visible=false;o.group.rotation.set(-.5,.3,-.1);o.group.scale.setScalar(o.baseScale*.94);}}snap.frame(.016,performance.now());m.getContext('2d').drawImage(snapCv,0,0,220,220);snap.clear();ok=true;}catch{}
  if(!ok)m.getContext('2d').drawImage(preview(d,220,!!blockRole),0,0);m=m.toDataURL('image/png');cache.set(key,m);}
 const im=new Image();im.alt='';im.draggable=false;im.src=m;return im;}
/* ---------- 버튼 스퀴시: ❌ ➕ 는 이모지 모양 그대로 부푼 스퀴시, ✅ 는 초록 둥근 네모에 흰 체크 ---------- */
function crossOutline(rot){const w=31,L=104,P=[[-w,-L],[w,-L],[w,-w],[L,-w],[L,w],[w,w],[w,L],[-w,L],[-w,w],[-L,w],[-L,-w],[-w,-w]],c=Math.cos(rot),s=Math.sin(rot),out=[];for(let i=0;i<12;i++){const a=P[i],b=P[(i+1)%12];for(let k=0;k<4;k++){const t=k/4,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;out.push(Math.round(128+x*c-y*s),Math.round(128+x*s+y*c));}}return out;}
const box=(color,strokes)=>{const d=C.blank(0,5);d.color=color;d.strokes=strokes;return d;}; /* 11/25 사용자: 플러스·엑스도 체크처럼 박스 안에 */
const BLK={x:()=>box(10,[[0,9,26,[84,84,172,172]],[0,9,26,[172,84,84,172]]]),p:()=>box(11,[[0,9,26,[128,76,128,180]],[0,9,26,[76,128,180,128]]]),v:()=>{const d=C.blank(0,5);d.strokes=[[0,9,26,[70,132,110,174,188,84]]];return d;}};
let bst=null,glCv=null,loopOn=false,lastT=0;const blocks={};
function placeBlocks(){if(!bst||!glCv)return;const cr=glCv.getBoundingClientRect();if(!cr.width||!cr.height)return;const plane=new THREE.Plane(new THREE.Vector3(0,0,1),0),at=(px,py)=>{const v=new THREE.Vector3();bst.ray.setFromCamera(new THREE.Vector2((px-cr.left)/cr.width*2-1,1-(py-cr.top)/cr.height*2),bst.camera);bst.ray.ray.intersectPlane(plane,v);return v;};
 for(const [key,o] of Object.entries(blocks)){const cell=key[0]==='f'?fmark(key[1]):mmark(key[1]),r=cell.getBoundingClientRect(),w=Math.min(r.width*.8,r.height*.82),cx=r.left+r.width/2,cy=r.top+r.height/2,c0=at(cx,cy);o.group.position.copy(c0);o.baseScale=at(cx-w/2,cy).distanceTo(at(cx+w/2,cy))/o.extent;o.group.scale.setScalar(o.baseScale);o.group.rotation.set(0,0,0);}
 bst.dirty=true;}
function setupGL(){if(bst)return;try{glCv=el('canvas','tt-gl');glCv.setAttribute('aria-hidden','true');desk.insertBefore(glCv,paw);bst=new Stage(glCv);bst.trading=true;bst.layoutTrade=placeBlocks;
  for(const [k,fr,mr] of [['x','friend-no','no'],['p','friend-extra','more'],['v','friend-yes','yes']]){blocks['f'+k]=bst.add(BLK[k](),{role:fr});blocks['m'+k]=bst.add(BLK[k](),{role:mr});}
  for(const o of Object.values(blocks)){o.material.emissive.set(0xffffff);o.material.emissiveMap=o.material.map;o.material.emissiveIntensity=.42;o.material.needsUpdate=true;} /* 옆면·아랫면이 검게 그늘지지 않게 */
  bst.resize();root.classList.add('gl');}catch(e){try{console.warn(e)}catch{}bst=null;if(glCv)glCv.remove();glCv=null;}}
function loop(t){if(!S||!bst){loopOn=false;return;}const dt=Math.min(.05,Math.max(.001,(t-lastT)/1000));lastT=t;if(!document.hidden)bst.frame(dt,t);requestAnimationFrame(loop);}
function startLoop(){if(bst&&!loopOn){loopOn=true;lastT=performance.now();requestAnimationFrame(loop);}}
/* 손가락(또는 앞발)이 닿은 자리가 꾹 들어가요 */
function dentBlock(key,e,id){const o=blocks[key];if(!bst||!o)return;const h=e&&bst.hit(e);if(h&&h.item===o)bst.dent(h,id);else{o.dents=o.dents.filter(d=>d.id!==id);o.dents.push({id,x:0,y:.12,depth:0,held:true});}}
/* ---------- 값어치 ---------- */
export function value(d){return 10+(d.sparkle?10:0)+([0,2,2,4,5,5,5,4,7][d.shape]||0)+Math.min(6,d.strokes.length)+(d.photo?3:0)+((d.color===8||d.color===9)?2:0);}
const sum=a=>a.reduce((n,it)=>n+value(it.d),0);
function goods(){const d=C.preset((Math.random()*8)|0,Math.random()<.2);d.shape=(Math.random()*8)|0;d.color=rnd([0,1,2,3,4,5,6,7,9]);if(Math.random()<.4)d.strokes=d.strokes.slice(0,2+((Math.random()*2)|0));return C.validate(d);}
/* ---------- 화면 ---------- */
function el(tag,cls,html){const e=document.createElement(tag);if(cls)e.className=cls;if(html)e.innerHTML=html;return e;}
function build(){if(built)return;built=true;
 root=el('div');root.id='tt';desk=el('div','tt-desk');mat=el('div','tt-mat');
 const frow=el('div','tt-row tt-frow');for(const k of ['x','p','v']){const m=el('i','tt-mk',MARK[k]);m.dataset.f=k;frow.append(m);}
 mid=el('div','tt-mid');fz=el('div','tt-zone tt-fz');mz=el('div','tt-zone tt-mz');mid.append(fz,mz);
 for(const [src,l,t] of [[HEART,'3%','4%'],[STAR,'88%','40%'],[STAR,'4%','56%'],[HEART,'88%','90%']]){const i=el('img','tt-dot');i.src=src;i.alt='';i.style.left=l;i.style.top=t;mid.append(i);}
 const mrow=el('div','tt-row tt-mrow');for(const [k,label] of [['v','좋아'],['p','하나 더'],['x','아니']]){const b=el('button','tt-mk',MARK[k]);b.type='button';b.dataset.m=k;b.setAttribute('aria-label',T(label));
  b.addEventListener('pointerdown',e=>{audio();b.classList.add('down');crinkle(.9);dentBlock('m'+k,e,e.pointerId);try{b.setPointerCapture(e.pointerId)}catch{}});b.addEventListener('pointermove',e=>{if(b.classList.contains('down')&&bst){const h=bst.hit(e);if(h&&h.item===blocks['m'+k])bst.dent(h,e.pointerId);}});
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,e=>{b.classList.remove('down');if(bst)bst.release(e.pointerId);});
  b.addEventListener('click',()=>press(k,b));mrow.append(b);}
 mat.append(frow,mid,mrow);paw=el('div','tt-paw');cap=el('div','tt-cap');capMe=el('div','tt-cap');cap.setAttribute('role','status');signF=el('div','tt-sign');signM=el('div','tt-sign');holes={f:el('div','tt-hole'),m:el('div','tt-hole')};beat=el('div','tt-beat','<i></i><i></i><i></i>');
 chip=el('button','tt-friend','<img alt="">');chip.type='button';chip.setAttribute('aria-label',T('친구'));chip.addEventListener('click',()=>{if(S&&!S.lock)round(true);});
 over=el('div','tt-over');over.setAttribute('role','status');const out=el('button','tt-exit','<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><path fill="#c26a98" d="M2 1h8v4H8V3H4v10h4v-2h2v4H2z"/><path fill="#7a1250" d="M10 4h2v2h2v2h1v1h-1v1h-2v2h-2v-2H6V7h4z"/></svg>');out.type='button';out.setAttribute('aria-label',TX(1));out.addEventListener('click',()=>{if(quitting)return;audio();tick();ask.hidden=false;});
 ask=el('div','tt-ask');ask.hidden=true;ask.setAttribute('role','dialog');ask.setAttribute('aria-label',TX(2));ask.innerHTML='<div><b></b><p><button type="button"></button><button type="button" class="y"></button></p></div>';ask.querySelector('b').textContent=TX(2);{const[n,y]=ask.querySelectorAll('button');n.textContent=TX(4);y.textContent=TX(3);n.addEventListener('click',()=>{ask.hidden=true;});y.addEventListener('click',()=>{ask.hidden=true;quit();});}
 desk.append(mat,holes.f,holes.m,paw,beat,signF,signM,cap,capMe,chip,out,over,ask);
 const bar=el('div','tt-bar');tray=el('div','tt-tray');const code=el('div','tt-code'),b0=el('button','tt-dice','<img alt="" src="'+DICE+'">'),b1=el('button'),b2=el('button');b0.type=b1.type=b2.type='button';b0.setAttribute('aria-label','🎲');b0.addEventListener('click',()=>{audio();randomPick(b0);});b1.setAttribute('aria-label',T('내 코드 보여주기'));b2.setAttribute('aria-label',T('친구 코드 넣기'));b1.innerHTML='<img alt="" src="'+QR+'">';b2.innerHTML='<img alt="" src="'+CAM+'">';
 b1.addEventListener('click',()=>{const r=(S&&S.m[0])||PS.collection[0];if(r)PS.showCode(r.id);});b2.addEventListener('click',()=>{const s=document.getElementById('importStatus');if(s)s.textContent='';document.getElementById('importDialog').showModal();});
 code.append(b0,b1,b2);bar.append(tray,code);root.append(desk,bar);document.getElementById('workspace').append(root);root.addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('pointermove',move,{passive:false});addEventListener('pointerup',up);addEventListener('pointercancel',cancel);
 setupGL();
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>layout(true)).observe(desk);else addEventListener('resize',()=>layout(true));
}
const rel=r=>{const d=desk.getBoundingClientRect();return {x:r.left-d.left,y:r.top-d.top,w:r.width,h:r.height};};
/* 판 위 스퀴시 크기: 판 너비의 24%를 넘지 않고, 여러 개면 조금 작게 겹쳐 놓아요 */
function sizeFor(n=1){const m=mat.getBoundingClientRect(),z=fz.getBoundingClientRect();let s=Math.min(m.width*.24,z.height*.82);if(n>=3)s*=.9;if(n>=5)s*=.88;return Math.max(30,Math.round(s));}
function put(it){it.el.style.width=it.el.style.height=it.s+'px';it.el.style.transform='translate('+Math.round(it.x)+'px,'+Math.round(it.y)+'px) rotate('+it.rot+'deg)';}
function layout(instant=false){if(!desk)return;if(!S){placeBlocks();return;}
 for(const [zone,items] of [[fz,S.f],[mz,S.m]]){const z=rel(zone.getBoundingClientRect()),n=items.length;if(!n)continue;const s=sizeFor(n),step=n>1?Math.min(s*.98,(z.w*.92-s)/(n-1)):0,x0=z.x+z.w/2-step*(n-1)/2-s/2,y0=z.y+(z.h-s)/2;
  items.forEach((it,i)=>{it.s=s;it.x=x0+step*i;it.y=y0+(n>1?(i%2?3:-3):0);if(it.hold)return;if(instant){it.el.style.transition='none';put(it);void it.el.offsetWidth;it.el.style.transition='';}else put(it);});}
 paw.style.setProperty('--pw',Math.round(sizeFor()*.62)+'px');placeBlocks();}
function item(d,side,id){const e=el('div','tt-it');e.append(sprite(d));const it={d,el:e,side,id,x:0,y:0,s:sizeFor(),rot:((Math.random()*10)|0)-5,hold:false};
 e.addEventListener('pointerdown',ev=>{audio();e.classList.add('sq');crinkle(.5);if(side==='m'&&S&&!S.lock){ev.preventDefault();try{e.setPointerCapture(ev.pointerId)}catch{}st={kind:'table',id:ev.pointerId,x:ev.clientX,y:ev.clientY,it,drag:false};}});
 for(const ev of ['pointerup','pointercancel','pointerleave'])e.addEventListener(ev,()=>e.classList.remove('sq'));
 desk.append(e);return it;}
function say(text){cap.textContent=text;}
const ROLE={v:'yes',p:'more',x:'no'};
/* 누른 쪽 앞에 그 표시가 통통 튀어나왔다 사라져요(친구는 위쪽 절반, 나는 아래쪽 절반) */
function sign(side,k,mode='pop'){const e=side==='f'?signF:signM,z=rel((side==='f'?fz:mz).getBoundingClientRect()),sz=Math.round(Math.min(z.h*.86,sizeFor()*1.45));e.replaceChildren(sprite(BLK[k](),false,ROLE[k]));e.style.width=e.style.height=sz+'px';e.style.left=Math.round(z.x+z.w/2-sz/2)+'px';e.style.top=Math.round(z.y+z.h/2-sz/2)+'px';e.style.setProperty('--dy',Math.round((side==='f'?1:-1)*Math.max(0,(z.h-sz*.8)/2))+'px');e.className='tt-sign';void e.offsetWidth;e.classList.add(mode);}
/* 빈 자리(점선 동그라미): 친구 쪽·내 쪽 따로 깜빡여요 */
function holeOn(side){const h=holes[side],z=rel((side==='f'?fz:mz).getBoundingClientRect()),items=side==='f'?S.f:S.m,n=items.length,s=sizeFor(n+1),last=items[n-1];let x=last?last.x+last.s*.98:z.x+z.w/2-s/2;x=Math.min(x,z.x+z.w-s-4);h.style.width=h.style.height=Math.round(s*.8)+'px';h.style.left=Math.round(x+s*.1)+'px';h.style.top=Math.round(z.y+z.h/2-s*.4)+'px';h.className='tt-hole show';}
function holeOff(side,nope){if(!holes)return;for(const k of side?[side]:['f','m']){const h=holes[k];if(nope&&h.classList.contains('show')){h.className='tt-hole show nope';setTimeout(()=>{if(h.classList.contains('nope'))h.className='tt-hole';},520);}else h.className='tt-hole';}}
/* 하나 · 둘 · 셋: 글자 없이 점 세 개가 톡톡톡 켜져요 */
function beatOn(i){const m=rel(mid.getBoundingClientRect());beat.style.left=Math.round(m.x+m.w/2)+'px';beat.style.top=Math.round(m.y+m.h/2)+'px';beat.classList.add('show');[...beat.children].forEach((d,j)=>d.classList.toggle('on',j<=i));tone(i===2?990:660,0,.09,.11,'triangle');try{PS.haptic()}catch{}}
function beatOff(){beat.classList.remove('show');for(const d of beat.children)d.classList.remove('on');}
function sayMe(text){capMe.textContent=text;}
function pawTo(x,y,quick){paw.classList.remove('hold');paw.classList.toggle('poke',!!quick);paw.style.setProperty('--px',Math.round(x)+'px');paw.style.setProperty('--py',Math.round(y)+'px');return W(quick?150:430);}
function pawHome(){paw.classList.remove('poke','hold');paw.style.setProperty('--py','-40px');}
const pawW=()=>parseFloat(getComputedStyle(paw).getPropertyValue('--pw'))||50;
/* 친구 앞발이 물건을 쥐고(가려진 채) 판 위쪽 구석에서 기다려요 */
function pawWait(){const row=rel(mat.querySelector('.tt-frow').getBoundingClientRect()),c=rel(fmark('x').getBoundingClientRect()),pw=pawW(),free=c.x-row.x;paw.classList.remove('poke');paw.style.setProperty('--px',Math.round(free>pw*.8?row.x+free/2:row.x+pw*.5)+'px');paw.style.setProperty('--py',Math.round(row.y+row.h+pw*.18)+'px');paw.classList.add('hold');}
const fmark=k=>mat.querySelector('[data-f="'+k+'"]'),mmark=k=>mat.querySelector('[data-m="'+k+'"]');
function clearOn(){for(const m of mat.querySelectorAll('.tt-mk.on'))m.classList.remove('on');}
/* 셋에 맞춰 친구 앞발이 고른 표시를 콕 짚어요 */
function pokeF(k){const m=fmark(k),r=rel(m.getBoundingClientRect()),pw=pawW();paw.classList.remove('hold');paw.classList.add('poke');paw.style.setProperty('--px',Math.round(r.x+r.w/2)+'px');paw.style.setProperty('--py',Math.round(r.y+r.h*.5+pw*.25)+'px');m.classList.add('down','on');dentBlock('f'+k,null,-20);crinkle(.9);setTimeout(()=>{m.classList.remove('down');if(bst)bst.release(-20);},320);}
/* 친구 앞발이 물건을 올려놓아요. wait=쥐고 기다리던 걸 내 것과 같이 '짠' 하고 놓기 */
async function bring(d,wait){const g=gen,it=item(d,'f');S.f.push(it);layout();const tx=it.x,ty=it.y,s=it.s;
 it.el.style.transition='none';
 if(wait){const px0=parseFloat(paw.style.getPropertyValue('--px'))||tx,py0=parseFloat(paw.style.getPropertyValue('--py'))||0;it.x=px0-s/2;it.y=py0-s*.95;put(it);void it.el.offsetWidth;it.el.style.transition='';it.el.style.transitionDuration='.2s';}
 else{it.x=tx;it.y=-s*1.3;put(it);paw.style.transition='none';paw.classList.remove('hold');paw.style.setProperty('--px',Math.round(tx+s/2)+'px');paw.style.setProperty('--py',Math.round(-s*.6)+'px');void it.el.offsetWidth;it.el.style.transition='';paw.style.transition='';}
 it.y=ty;it.x=tx;put(it);layout();await pawTo(it.x+s/2,ty+s*.62,!!wait);if(wait){await W(60);it.el.style.transitionDuration='';}if(g!==gen)return;tick();it.el.classList.add('sq');setTimeout(()=>it.el.classList.remove('sq'),120);await W(140);pawHome();await W(wait?120:220);}
function sparks(){const m=rel(mid.getBoundingClientRect());for(let i=0;i<14;i++){const s=el('img','tt-spark');s.src=i%2?STAR:HEART;s.alt='';s.style.left=(m.x+m.w/2-7)+'px';s.style.top=(m.y+m.h/2-7)+'px';const a=i/14*6.283;s.style.setProperty('--dx',Math.round(Math.cos(a)*m.w*.42)+'px');s.style.setProperty('--dy',Math.round(Math.sin(a)*m.h*.4)+'px');desk.append(s);setTimeout(()=>s.remove(),950);}}
/* ---------- 보관함 줄 ---------- */
function renderTray(fresh=[]){tray.replaceChildren();const out=new Set(S?S.m.map(it=>it.id):[]);
 for(const r of PS.collection){const b=el('div','tt-slot'+(out.has(r.id)?' out':'')+(fresh.includes(r.id)?' new':''));b.dataset.id=r.id;b.setAttribute('role','button');b.setAttribute('aria-label',T('저장된 스퀴시'));b.append(sprite(r.d));
  b.addEventListener('pointerdown',e=>{audio();if(!S||S.lock||b.classList.contains('out'))return;st={kind:'tray',id:e.pointerId,x:e.clientX,y:e.clientY,r,slot:b,drag:false,mouse:e.pointerType==='mouse'};});
  tray.append(b);}
 if(fresh.length){const f=tray.querySelector('.new');if(f)try{tray.scrollLeft=Math.max(0,f.offsetLeft-tray.clientWidth/2);}catch{}}}
const inMid=(x,y)=>{const r=mid.getBoundingClientRect();return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom;};
function move(e){if(!st||st.id!==e.pointerId)return;const dx=e.clientX-st.x,dy=e.clientY-st.y;
 if(!st.drag){if(S&&(S.lock||S.dropping)){return;}
  if(st.kind==='tray'){if(!(st.mouse?Math.hypot(dx,dy)>8:(dy<-8&&Math.abs(dy)>Math.abs(dx))))return;st.drag=true;try{st.slot.setPointerCapture(e.pointerId)}catch{}const s=sizeFor(S.m.length+1);st.s=s;st.ghost=el('div','tt-ghost');st.ghost.style.width=st.ghost.style.height=s+'px';st.ghost.append(sprite(st.r.d,true));st.lx=e.clientX;st.tilt=0;document.body.append(st.ghost);st.slot.classList.add('out');}
  else{if(Math.hypot(dx,dy)<8)return;st.drag=true;st.it.hold=true;st.it.el.classList.add('drag');st.it.el.replaceChildren(sprite(st.it.d,true));st.lx=e.clientX;st.tilt=0;}}
 e.preventDefault();
 st.tilt=(st.tilt||0)*.8+Math.max(-16,Math.min(16,(e.clientX-(st.lx??e.clientX))*1.6))*.2;st.lx=e.clientX;const rot=' rotate('+st.tilt.toFixed(1)+'deg)';
 if(st.kind==='tray')st.ghost.style.transform='translate('+Math.round(e.clientX-st.s/2)+'px,'+Math.round(e.clientY-st.s*.62)+'px)'+rot;
 else{const d=desk.getBoundingClientRect(),it=st.it;it.el.style.transform='translate('+Math.round(e.clientX-d.left-it.s/2)+'px,'+Math.round(e.clientY-d.top-it.s*.62)+'px)'+rot;}}
function up(e){if(!st||st.id!==e.pointerId)return;const s=st;st=null;
 if(s.kind==='tray'){if(s.ghost)s.ghost.remove();
  if(s.drag){if(inMid(e.clientX,e.clientY))place(s.r,e.clientX,e.clientY);else s.slot.classList.remove('out');} /* 판 밖에 놓으면 도로 들어가요 */
  else if(Math.hypot(e.clientX-s.x,e.clientY-s.y)<8)place(s.r);}
 else if(s.drag){const it=s.it;it.hold=false;it.el.classList.remove('drag');it.el.replaceChildren(sprite(it.d));if(inMid(e.clientX,e.clientY))layout();else takeBack(it);}}
function cancel(e){if(!st||st.id!==e.pointerId)return;const s=st;st=null;if(s.kind==='tray'){if(s.ghost)s.ghost.remove();if(s.drag)s.slot.classList.remove('out');}else if(s.drag){s.it.hold=false;s.it.el.classList.remove('drag');s.it.el.replaceChildren(sprite(s.it.d));layout();}}
function place(r,cx,cy){if(!S||S.lock)return;if(S.m.some(it=>it.id===r.id))return;if(S.m.length>=5){const z=tray.querySelector('[data-id="'+r.id+'"]');if(z)z.classList.remove('out');return;}
 const it=item(r.d,'m',r.id),d=desk.getBoundingClientRect(),s=sizeFor(S.m.length+1);it.s=s;
 if(cx===undefined){const z=tray.querySelector('[data-id="'+r.id+'"]'),zr=z?z.getBoundingClientRect():d;cx=zr.left+zr.width/2;cy=d.bottom;}
 it.el.style.transition='none';it.x=cx-d.left-s/2;it.y=cy-d.top-s*.62;put(it);void it.el.offsetWidth;it.el.style.transition='';
 S.m.push(it);layout();tick();renderTray();changed(true);}
/* 주사위: 보관함이 쉬리릭 섞이다가 하나 뽑혀서 판에 올라가요 */
async function randomPick(btn){const slots=S&&!S.lock&&!S.dropping&&!S.shuffling&&S.m.length<5?[...tray.querySelectorAll('.tt-slot:not(.out)')]:[];
 if(!slots.length){btn.classList.remove('nope');void btn.offsetWidth;btn.classList.add('nope');return;}
 const g=gen,pick=slots[(Math.random()*slots.length)|0],steps=RM?3:9+((Math.random()*4)|0);let i=(Math.random()*slots.length)|0;S.shuffling=true;btn.classList.add('roll');
 for(let n=0;n<steps;n++){for(const x of slots)x.classList.remove('pick');const cur=n===steps-1?pick:slots[i++%slots.length];cur.classList.add('pick');try{tray.scrollLeft=Math.max(0,cur.offsetLeft-tray.clientWidth/2+cur.offsetWidth/2);}catch{}tone(640+n*45,0,.04,.07,'triangle');await new Promise(r=>setTimeout(r,RM?80:55+n*n*3));if(g!==gen){btn.classList.remove('roll');return;}}
 await new Promise(r=>setTimeout(r,200));btn.classList.remove('roll');pick.classList.remove('pick');if(g!==gen||!S)return;S.shuffling=false;if(S.lock)return;const r=PS.collection.find(r=>r.id===pick.dataset.id);if(r)place(r);}
function takeBack(it){if(!S)return;S.m=S.m.filter(o=>o!==it);it.el.remove();tick();layout();renderTray();changed(false);}
/* 친구가 쥐고 있던 물건은 내가 올리는 순간 같이 놓여요 */
async function dropPending(){const g=gen,d=S.pending;S.pending=null;S.dropping=true;holeOff('f');await bring(d,true);if(g!==gen)return;S.dropping=false;}
function cheapest(){return S.friend.bag.slice().sort((a,b)=>value(a)-value(b))[0];}
function takeBag(c){S.friend.bag.splice(S.friend.bag.indexOf(c),1);return c;}
function giftSoon(){if(!S||S.real)return;const g=gen;clearTimeout(rejudge);rejudge=setTimeout(async()=>{if(g!==gen||!S||S.lock||S.dropping||S.pending||S.f.length>=3)return;const c=cheapest();if(!c||sum(S.m)<(sum(S.f)+value(c))*S.k*.8)return;S.lock=true;await bring(takeBag(c));if(g!==gen)return;say(T('이것도 줄게'));S.lock=false;},900);}
function changed(added){if(!S)return;clearTimeout(rejudge);if(added){holeOff('m');if(S.pending){dropPending().then(giftSoon);return;}giftSoon();}}
/* ---------- 친구의 답: 내 답과 상관없이(내 답을 받지 않는 함수) 정해요. 두 답이 같을 때만 적용돼요 ---------- */
function friendAnswer(){if(S.real)return S.lastMine==='x'?'x':'v';
 const r=sum(S.m)/(sum(S.f)*S.k);
 if(S.miss>=3)return r>=1?'v':'x'; /* 세 번 어긋나면 ❌ 쪽으로 기울어요 */
 if(S.lastMine==='x')return 'x'; /* 지난번에 내가 싫다고 한 걸 봤어요 */
 if(!S.m.length)return 'p';
 if(r>=.82)return 'v';if(S.plusN>=2)return r>=.7?'v':'x';return 'p';}
function unhold(){if(bst){bst.release(-30);bst.release(-20);}clearOn();}
/* 가위바위보처럼: 내가 누르면 내 버튼은 눌린 채 기다리고, 하나·둘·셋에 맞춰 두 답이 동시에 나와요 */
async function press(k,b){if(!S||S.lock||S.dropping||!S.f.length){b.classList.remove('nope');void b.offsetWidth;b.classList.add('nope');return;}
 const g=gen;clearTimeout(rejudge);S.lock=true;const fa=friendAnswer(); /* 친구 답은 여기서 먼저 정해 둬요(내 답 k를 쓰지 않아요) */
 if(fa==='p')S.plusN++;holeOff();b.classList.add('on');dentBlock('m'+k,null,-30);sayMe(k==='v'?'✅':k==='p'?'➕':'❌');
 {const row=rel(mat.querySelector('.tt-frow').getBoundingClientRect());pawTo(row.x+row.w/2,row.y+row.h*.3);} /* 앞발이 버튼 줄 위를 덮고 있어요(뭘 고를지 안 보여요) */
 await W(260);if(g!==gen)return;beatOn(0);await W(340);if(g!==gen)return;beatOn(1);await W(340);if(g!==gen)return;beatOn(2);
 pokeF(fa);S.last={mine:k,friend:fa,same:fa===k};revealed++;
 if(fa===k&&k==='v'){setTimeout(beatOff,300);return complete();} /* 둘 다 ✅: 더 누를 것 없이 바로 주인이 바뀌어요 */
 sign('f',fa,fa===k&&k==='p'?'pop':'wob');sign('m',k,fa===k&&k==='p'?'pop':'wob');if(fa!==k){desk.classList.remove('tt-shake');void desk.offsetWidth;desk.classList.add('tt-shake');setTimeout(()=>desk.classList.remove('tt-shake'),1300);for(const n of [0,150,290,430])setTimeout(()=>{if(g===gen){tick();try{PS.haptic()}catch{}}},300+n);} await W(420);beatOff();pawHome();if(g!==gen)return;
 if(fa===k&&k==='x'){say('❌');await W(300);if(g!==gen)return;return endRound();} /* 둘 다 ❌: 그 판 끝 */
 if(fa===k){say('➕');await W(300);if(g!==gen)return;unhold(); /* 둘 다 ➕: 빈 자리 두 개가 깜빡이고, 내가 올리는 순간 친구 것도 같이 놓여요 */
  const c=cheapest(),canMe=S.m.length<5&&PS.collection.length>S.m.length;
  if(S.pending&&canMe){pawWait();holeOn('f');holeOn('m');}else if(canMe&&!S.real&&c&&S.f.length<3){S.pending=takeBag(c);pawWait();holeOn('f');holeOn('m');}else if(canMe)holeOn('m');
  S.lock=false;return;}
 /* 답이 다르면 아무 일도 안 일어나요: 두 표시가 흔들리고 다시 골라요 */
 say('↻');S.miss++;S.lastMine=k;await W(900);if(g!==gen)return;unhold();
 if(S.miss>=5)return endRound(); /* 계속 어긋나면 친구가 물건을 도로 가져가요 */
 if(k==='p'&&!S.real&&!S.pending){const c=cheapest();if(c&&S.f.length<3&&sum(S.m)>=(sum(S.f)+value(c))*S.k*.8){await bring(takeBag(c));if(g!==gen)return;}else{holeOn('f');holeOff('f',true);}} /* 내가 ➕였으면 친구가 성격에 따라 하나 더 얹어요 */
 if(fa==='p'&&S.m.length<5&&PS.collection.length>S.m.length)holeOn('m'); /* 친구가 ➕였으면 내가 얹을 빈 자리가 깜빡여요 */
 if(S.pending){pawWait();holeOn('f');}
 S.lock=false;}
/* 둘 다 ✅: 먼저 저장하고(중간에 꺼도 이미 바뀌어 있어요) 움직임을 보여 줘요. 내 것은 위로 올라가 친구 앞발이 짧게 내려와 쥐고, 친구 것은 내 보관함으로 쏙 */
async function complete(){const g=gen;S.lock=true;clearTimeout(rejudge);const give=S.m.map(it=>it.id),got=S.f.map(it=>({id:PS.uid(),d:C.validate(it.d)}));
 try{PS.persist(PS.collection.filter(r=>!give.includes(r.id)).concat(got));PS.dropCurrent(give);}catch{PS.tell('보관함이 가득 찼거나 저장할 수 없어요');unhold();pawHome();S.lock=false;return;}
 if(!S.real)S.friend.bag.push(...S.m.map(it=>it.d));
 say('✅');holeOff();sign('f','v','hit');sign('m','v','hit');chime();setTimeout(sparks,RM?0:360);const d=rel(desk.getBoundingClientRect()),z=rel(fz.getBoundingClientRect());
 await W(620);if(g!==gen)return;unhold();
 const n=S.m.length;S.m.forEach((it,i)=>{it.x=z.x+z.w/2-it.s/2+(i-(n-1)/2)*it.s*.45;it.y=z.y+4;put(it);});for(const it of S.f){it.y=d.h+10;put(it);it.el.classList.add('gone');}
 await W(330);if(g!==gen)return;const s0=S.m[0]?S.m[0].s:sizeFor();await pawTo(z.x+z.w/2,z.y+4+s0*.6,true);if(g!==gen)return;await W(90);
 for(const it of S.m){it.y=-it.s*1.5;put(it);}pawHome();
 await W(420);if(g!==gen)return;for(const it of [...S.m,...S.f])it.el.remove();S.m=[];S.f=[];renderTray(got.map(r=>r.id));await W(800);if(g!==gen)return;round(Math.random()<.4);}
/* 11/26 사용자 '나가기 하면 나가지는 거, 종료됩니다! 하면서': 한쪽만 나가도 바로 끝나요. 물건은 각자에게 돌아가요 */
function showOver(){if(!over)return;over.textContent=TX(0);over.classList.remove('show');void over.offsetWidth;over.classList.add('show');}
let quitting=false;
async function quit(){if(quitting)return;quitting=true;audio();const g=++gen;if(S){S.lock=true;clearTimeout(rejudge);unhold();holeOff();beatOff();if(st&&st.ghost)st.ghost.remove();st=null;pawHome();const d=desk.getBoundingClientRect();for(const it of S.f){it.y=-it.s*1.4;put(it);}for(const it of S.m){it.y=d.height+10;put(it);it.el.classList.add('gone');}}
 showOver();tick();await W(1400);over.classList.remove('show');quitting=false;if(g!==gen)return;if(document.body.classList.contains('trade-view')){if(window.PSMeet)window.PSMeet.home();else PS.changeTab('collection');}} /* 11/27 나가면 '누구랑 바꿀까?'(①)로 */
/* 둘 다 ❌(또는 계속 어긋남): 물건은 각자에게 돌아가고 새 판 */
async function endRound(){const g=gen;S.lock=true;showOver();clearTimeout(rejudge);unhold();holeOff();beatOff();const d=rel(desk.getBoundingClientRect()),fc=S.f[0];
 if(fc)await pawTo(fc.x+fc.s/2,fc.y+fc.s*.62);if(g!==gen)return;
 for(const it of S.f){it.y=-it.s*1.4;put(it);}pawHome();for(const it of S.m){it.y=d.h+10;put(it);it.el.classList.add('gone');}
 if(!S.real){S.friend.bag.push(...S.f.map(it=>it.d));if(S.pending){S.friend.bag.push(S.pending);S.pending=null;}}
 await W(480);if(g!==gen)return;for(const it of [...S.m,...S.f])it.el.remove();S.m=[];S.f=[];renderTray();await W(600);if(g!==gen)return;over.classList.remove('show');round(Math.random()<.35);}
function setFriend(i,hop){friendAt=(i+FRIENDS.length)%FRIENDS.length;const f=FRIENDS[friendAt];if(!f.bag)f.bag=[];while(f.bag.length<5)f.bag.push(goods());
 chip.firstChild.src='island/art/motion/'+f.id+'-stand-front1.webp';paw.style.setProperty('--fur',f.fur);paw.style.setProperty('--line',f.line);if(hop){chip.classList.remove('hop');void chip.offsetWidth;chip.classList.add('hop');}return f;}
/* 새 판: 판은 비어서 시작해요. 친구(또는 다음 친구)는 물건을 쥐고 기다리다가 내가 놓는 순간 같이 놓아요 */
async function round(nextFriend,real){const g=++gen;clearTimeout(rejudge);
 if(S){for(const it of [...S.m,...S.f])it.el.remove();if(!S.real){S.friend.bag.push(...S.f.map(it=>it.d));if(S.pending)S.friend.bag.push(S.pending);}}
 const f=setFriend(real?friendAt:friendAt+1+((Math.random()*(FRIENDS.length-1))|0),!real);
 S={friend:f,k:f.k||(.75+Math.random()*.5),f:[],m:[],pending:null,dropping:false,shuffling:false,miss:0,lastMine:null,last:null,plusN:0,lock:true,real:!!real};unhold();holeOff();beatOff();pawHome();say('');renderTray();startLoop();
 await W(real?200:450);if(g!==gen)return;
 S.pending=real||f.bag.splice((Math.random()*f.bag.length)|0,1)[0];pawWait();holeOn('f');holeOn('m');S.lock=false;say('');}
window.PSTrade={
 enter(){build();if(!PS.collection.length){try{PS.persist([0,2,3].map(i=>({id:PS.uid()+i,d:C.preset(i,i===3)})));}catch{}} /* 보관함이 비어 있으면 미리 만든 6개로 시작 */
  round(false);},
 leave(){gen++;quitting=false;if(over){over.classList.remove('show');ask.hidden=true;}clearTimeout(rejudge);if(S){for(const it of [...S.m,...S.f])it.el.remove();if(!S.real){S.friend.bag.push(...S.f.map(it=>it.d));if(S.pending)S.friend.bag.push(S.pending);}S=null;}if(beat)beatOff();if(holes)holeOff();if(st&&st.ghost)st.ghost.remove();st=null;},
 realFriend(d){build();round(false,d);}, /* 진짜 친구 코드: 친구 스퀴시가 판에 올라와요 */
 get state(){return S&&{gl:!!bst,friend:S.friend.id,k:+S.k.toFixed(2),f:S.f.map(it=>value(it.d)),m:S.m.map(it=>value(it.d)),miss:S.miss,last:S.last,rev:revealed,pending:!!S.pending,dropping:S.dropping,lock:S.lock,size:[...S.f,...S.m].map(it=>it.s),cap:cap.textContent,n:PS.collection.length};},value};
if(window.PSTradeWant||document.body.classList.contains('trade-view'))window.PSTrade.enter();

addEventListener('pagehide',e=>{if(!e.persisted&&ac)try{ac.close()}catch{}});
