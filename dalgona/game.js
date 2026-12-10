(function(){
'use strict';
var $=function(s){return document.querySelector(s);},cvG=$('#gl'),cvF=$('#fx'),fx=cvF.getContext('2d'),bot=$('#bot'),st=$('#st'),dlg=$('#dlg');
var RM=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var KEY='dalgona1125',SV={b:{},cr:0,m:0};try{var s0=JSON.parse(localStorage.getItem(KEY)||'null');if(s0)SV=Object.assign(SV,s0);}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(SV));}catch(e){}}
Snd.setMute(!!SV.m);
if(!GLR.init(cvG)){document.body.innerHTML='<p style="color:#fff;padding:30px">WebGL</p>';return;}
var W=0,H=0,dpr=1,L={},view={z:1,px:0,py:0},mode='home',stage='',T0=0,now=0;
var C=null,mainTex=null,pieces=[],parts=[],dust=document.createElement('canvas'),dx=dust.getContext('2d');dust.width=dust.height=640;
var Q={car:.22,foam:.94,burn:0,thin:.5};
var needGL=true,bgMode=0,bgKey='';
// 11/26 사용자 '따로 해': 만들기와 레벨업은 서로 다른 게임. window.DALGONA_GAME 또는 주소 ?g= 가 'make'·'level'이면 그 게임만 나와요(없으면 고르는 화면)
var GAME=window.DALGONA_GAME||(function(){try{return new URLSearchParams(location.search).get('g')||'';}catch(e){return '';}})();if(GAME!=='make'&&GAME!=='level')GAME='';
var flow=GAME==='level'?'level':'sim',LV=1,LVK=1,LMAX=100,MAKE=['heart','flower','star','paw','moon','berry'],
  ORDER=['heart','drop','leaf','cloud','flower','apple','gem','star','mushroom','fish','house','paw','candy','cat','moon','bunny','clover','crown','berry','bolt'],
  TIER=[{k:1,s:1,r:0},{k:.88,s:.92,r:0},{k:.76,s:1,r:.42},{k:.64,s:.88,r:-.42},{k:.54,s:.84,r:Math.PI}];
function lvInfo(n){var t=TIER[Math.min(TIER.length-1,Math.floor((n-1)/ORDER.length))];return{shape:ORDER[(n-1)%ORDER.length],k:t.k,xf:{s:t.s,r:t.r}};} // 11/26 사용자: 처음부터 하는 시뮬레이션 + 깨기만 하는 레벨업(시간 없음, 잘못 깨지면 끝, 모양이 올라감)
// ---------- 화면 배치
function layout(){dpr=Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cvG.width=cvF.width=Math.round(W*dpr);cvG.height=cvF.height=Math.round(H*dpr);
  var land=W>H&&H<560,top=64,sb=land?0:(mode==='home'?120:108),sr=land?172:0;var x0=0,y0=top,x1=W-sr,y1=H-sb;if(mode==='home'){y0=land?44:150;}
  var sw=x1-x0,sh=y1-y0;L={land:land,cx:x0+sw/2,cy:y0+sh/2,S:Math.min(sw,sh)/2*.98,x0:x0,y0:y0,x1:x1,y1:y1};L.u=L.S*.97;
  if(land){L.cand=[L.cx-L.S*1.0-36,L.cy+L.S*.55];if(L.cand[0]<30)L.cand=[L.cx-L.S*.86,L.cy+L.S*.86];}else L.cand=[L.cx-L.S*.86,L.cy+L.S*.86];
  bgKey='';needGL=true;}
function toS(x,y){return[L.cx+view.px+x*L.u*view.z,L.cy+view.py+y*L.u*view.z];}
function toW(sx,sy){return[(sx-L.cx-view.px)/(L.u*view.z),(sy-L.cy-view.py)/(L.u*view.z)];}
function texOf(wx,wy){return[(wx+1)*C.U,(wy+1)*C.U];}
// ---------- 저장 색
function newCandy(shape,seed,xf){C=Candy.build({shape:shape,seed:seed||((Math.random()*1e9)|0),spacing:mode==='crush'?.12:.14,xf:xf});GLR.del(mainTex);mainTex=GLR.texFrom(C.N,C.N,C.buf);C.dirty=null;C.guardIn=mode!=='crush';
  pieces.forEach(function(p){GLR.del(p.tex);});pieces=[];parts=[];freed=null;dx.clearRect(0,0,640,640);C.area0=0;C.cells.forEach(function(c){C.area0+=c.area;});needGL=true;
  var th=Q.thin;C.edges.forEach(function(e){e.S*=(.75+th*.5)*(1-Q.burn*.35)*(1.05-Math.max(0,Q.foam-.8)*.6)*(mode==='level'?LVK:1);});}
function flush(){if(C&&C.dirty){GLR.upd(mainTex,C.N,C.dirty[0],C.dirty[1],C.buf);C.dirty=null;needGL=true;}}
// ---------- 버튼
function key(t,cls,fn,lab){var b=document.createElement('button');b.className='key '+(cls||'');b.textContent=t;if(lab)b.setAttribute('aria-label',lab);b.addEventListener('click',function(e){Snd.boot();fn(e,b);});return b;}
function bar(list){bot.innerHTML='';list.forEach(function(b){bot.appendChild(b);});}
function stat(h){st.innerHTML=h;}
function sndBtn(b){b.textContent=Snd.mute?'×':'♪';}
['#snd','#snd2'].forEach(function(s){var b=$(s);sndBtn(b);b.addEventListener('click',function(){Snd.boot();Snd.setMute(!Snd.mute);SV.m=Snd.mute?1:0;save();sndBtn($('#snd'));sndBtn($('#snd2'));});});
$('#back').addEventListener('click',function(){go('home');});
// 11/26 앱에 넣으며: ⌂는 앱 홈으로(게임 목록도 닫아요), 앱 소리를 꺼 뒀으면 처음엔 조용히
$('#out').addEventListener('click',function(){save();try{var P=parent;if(P!==window&&typeof P.closeBall==='function'){P.closeBall('home');try{if(P.__toyGalOpen&&P.__toyGalOpen())P.__toyBack&&P.__toyBack();}catch(e){}return;}}catch(e){}location.href='../index.html';});
try{var PS=parent!==window&&parent.SlimeSound;if(PS&&PS.on&&!PS.on()&&!Snd.mute){Snd.setMute(true);sndBtn($('#snd'));sndBtn($('#snd2'));}}catch(e){}
$('#goP').addEventListener('click',function(){Snd.boot();flow='sim';go('cook');});
$('#goL').addEventListener('click',function(){Snd.boot();flow='level';LV=Math.min(LMAX,SV.lv||1);go('level');});
$('#goG').addEventListener('click',function(){Snd.boot();grid(Math.floor((Math.min(LMAX,SV.lv||1)-1)/20));});
if(GAME){var tt=$('#ttl');tt.textContent=GAME==='level'?'달고나 레벨업':'달고나 만들기';tt.classList.add('long');document.title=tt.textContent;$(GAME==='level'?'#goP':'#goL').style.display='none';if(GAME==='level')$('#goG').style.display='';var gp=$('#goP');gp.textContent='시작';gp.classList.add('p');}
function again(){if(flow==='level')go('level');else go('cook');}
$('#goC').addEventListener('click',function(){Snd.boot();go('crush');});
function mmss(s){s=Math.max(0,Math.round(s));return('0'+Math.floor(s/60)).slice(-2)+':'+('0'+s%60).slice(-2);}
function shapeIcon(k){var c=document.createElement('canvas');c.width=c.height=68;var x=c.getContext('2d'),p=Candy.SH[k].f();x.translate(34,34);x.scale(52,52);x.beginPath();p.forEach(function(q,i){i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1]);});x.closePath();
  var g=x.createLinearGradient(-.5,-.5,.5,.5);g.addColorStop(0,'#ffcf6e');g.addColorStop(1,'#c46d1c');x.fillStyle=g;x.fill();x.lineWidth=.07;x.strokeStyle='#7a3d12';x.stroke();return c;}
// ---------- 단계
var cook=null;
function go(m){mode=m;dlg.classList.remove('on','mid');$('#home').classList.toggle('on',m==='home');$('#top').style.display=m==='home'?'none':'flex';view={z:1,px:0,py:0};layout();
  if(m==='home'){stage='home';Q={car:.22,foam:.94,burn:0,thin:.5};newCandy('heart',4242);bar([]);homeDeco();}
  if(m==='cook'){stage='cook';startCook();}
  if(m==='level')startLevel();
  if(m==='home'){var gl=$('#goL');gl.textContent=GAME?'시작':'레벨업';if(GAME||(SV.lv||0)>1){var sm=document.createElement('small');sm.textContent='Lv.'+Math.min(LMAX,SV.lv||1);gl.appendChild(sm);}}
  if(m==='pick'){stage='stamp';Q={car:.19+Math.random()*.07,foam:.94,burn:0,thin:.5};newCandy(null);stampUI();} // 11/26 사용자: 끓이기 없이 모양 고르고 바로 긁기
  if(m==='crush'){stage='crush';Q={car:.19+Math.random()*.09,foam:.94,burn:0,thin:.5};var ks=Object.keys(Candy.SH);newCandy(ks[(Math.random()*ks.length)|0]); /* 11/28: 깨기도 늘 모양이 찍힌 달고나 */crushUI();}
}
function homeDeco(){var t=now;// 홈: 몇 군데 금
  for(var k=0;k<3;k++){var e=C.edges[(C.rng()*C.edges.length)|0];}flush();}
function startCook(){cook={n:64,T:new Float32Array(4096),G:new Float32Array(4096).fill(1),B:new Float32Array(4096),A:new Float32Array(4096),hot:new Float32Array(4096),fire:true,soda:0,t:0,lv:.0,data:new Uint8Array(4096*4),stir:0,burnt:0};
  for(var i=0;i<4096;i++){var x=i%64-31.5,y=(i/64|0)-31.5,r=Math.hypot(x,y)/32;cook.hot[i]=(1.15-r*.65)*(.75+.5*Math.random());cook.T[i]=0;}
  for(var it=0;it<3;it++)blurA(cook.hot,.8);cook.lv=0;
  var bG=key('설탕','p',function(){addSugar();}),bF=key('불','p on',function(e,b){cook.fire=!cook.fire;b.classList.toggle('on',cook.fire);}),bS=key('소다','',function(){addSoda();}),bP=key('붓기','p',function(){pour();});
  bF.classList.add('w');cook.bG=bG;cook.bS=bS;cook.bP=bP;cook.sugar=0;bG.classList.add('ready');bS.classList.add('wait');bP.disabled=true;bar([bG,bF,bS,bP]);stat(dots(0));}
/* 11/28 사용자 '설탕 넣기부터': 빈 국자에서 시작해 설탕을 부어요 */
function addSugar(){if(!cook||cook.sugar)return;cook.sugar=1;cook.lv=0;Snd.prick&&Snd.prick();for(var k=0;k<70;k++)parts.push({k:'pw',sx:L.cook[0]+(Math.random()-.5)*L.cook[2]*.5,sy:L.cook[1]-L.cook[2]*1.1-Math.random()*60,vx:0,vy:260+Math.random()*220,life:.8,ty:L.cook[1]+(Math.random()-.5)*L.cook[2]*.3});cook.bG.disabled=true;cook.bG.classList.remove('ready');}
function dots(k){var h='';for(var i=0;i<5;i++)h+='<i class="'+(i<=k?'on':'')+'"></i>';return h;}
function blurA(a,w){var n=64,b=new Float32Array(a);for(var y=1;y<n-1;y++)for(var x=1;x<n-1;x++){var i=y*n+x;a[i]=b[i]*(1-w)+w*(b[i-1]+b[i+1]+b[i-n]+b[i+n])/4;}}
function addSoda(){if(!cook||cook.soda)return;if(!cook.sodaOk){if(!cook.sugar){var g=cook.bG;g.classList.remove('nope');void g.offsetWidth;g.classList.add('nope');}var b=cook.bS;b.classList.remove('nope');void b.offsetWidth;b.classList.add('nope');Snd.prick&&Snd.prick();return;} /* 11/28 사용자 '소다가 안 돼': 설탕이 다 녹기 전엔 흔들리기만 해요 */cook.soda=1;Snd.fizz();for(var i=0;i<4096;i++){var x=i%64-31.5,y=(i/64|0)-31.5;var d=Math.hypot(x-3,y+2);if(d<9)cook.B[i]=Math.min(1,cook.B[i]+(1-d/9)*1.4);}
  for(var k=0;k<40;k++)parts.push({k:'pw',sx:L.cook[0]+L.cook[2]*.1+(Math.random()-.5)*14,sy:L.cook[1]-L.cook[2]*1.1-Math.random()*20,vx:0,vy:300+Math.random()*200,life:.5,ty:L.cook[1]+L.cook[2]*.05});
  cook.bS.disabled=true;stat(dots(2));}
function pour(){var m=0,car=0,bu=0,n=0;for(var i=0;i<4096;i++){var x=i%64-31.5,y=(i/64|0)-31.5;if(Math.hypot(x,y)>31)continue;n++;m+=cook.A[i];car+=cook.T[i];if(cook.T[i]>.86)bu++;}
  m/=n;car/=n;Q.car=Math.max(.05,Math.min(1,(car-.2)*1.7));Q.foam=.45+.5*Math.min(1,m*1.2);Q.burn=Math.min(1,bu/n*3);newCandy(null);Snd.thunk();
  stage='pour';pourT=0;press={d:0,down:false,y:0,v:0,done:false};stat(dots(3));bar([]);layout();}
var pourT=0,press=null,cutter=null;
function stampUI(){stat('');var ks=MAKE;bar(ks.map(function(k){var s=Candy.SH[k],b=document.createElement('button');b.className='key shp';b.setAttribute('aria-label',s.n);b.appendChild(shapeIcon(k));var sp=document.createElement('span');for(var i=0;i<s.lv;i++)sp.appendChild(document.createElement('b'));b.appendChild(sp);
  var be=SV.b[k];if(be){b.style.color='#d88b00';}b.addEventListener('click',function(){Snd.boot();cutter={k:k,t:0,dn:0};bot.querySelectorAll('.shp').forEach(function(x){x.classList.toggle('on',x===b);});if(stage==='stamp')doStamp();});return b;}));}
function doStamp(){var k=cutter.k,seed=C.seedUsed||((Math.random()*1e9)|0);var q={car:Q.car};newCandy(k,seed);Snd.thunk();cutter.dn=now;stage='carve';T0=0;heat=0;
  setTimeout(function(){cutter=null;},420);carveUI();}
function startLevel(){LV=Math.max(1,Math.min(LMAX,LV));var I=lvInfo(LV),k=I.shape;LVK=I.k;if(LV>(SV.lv||1)){SV.lv=LV;save();}
  Q={car:.19+Math.random()*.07,foam:.94,burn:0,thin:.5};newCandy(k,0,I.xf);Snd.thunk();cutter={k:k,t:0,dn:now,poly:C.poly};var c0=cutter;setTimeout(function(){if(cutter===c0)cutter=null;},420);stage='carve';T0=0;heat=0;bar([]);stat('<span>Lv.'+LV+'</span>');}
function levelUp(){if(LV>=LMAX){SV.done=1;save();allClear();return;}LV++;startLevel();var e=st.firstChild;if(e&&!RM)e.classList.add('pop');}
function lvDlg(mid,btns){var h='<div class="win pop"><div class="bar">♥ '+Candy.SH[C.shape].n+'<u><b></b><b></b></u></div><div class="in">'+mid+'<div class="row"></div></div></div>';dlg.innerHTML=h;var r=dlg.querySelector('.row');btns.forEach(function(b){r.appendChild(b);});dlg.classList.add('on');}
function gameOver(){lvDlg('<div class="num">Lv.'+LV+'<small>BEST Lv.'+(SV.lv||LV)+'</small></div>',[key('깨기','',function(){toCrush();}),key('다시','p',function(){again();})]);}
function allClear(){lvDlg('<div class="stars"><b>★</b><b>★</b><b>★</b></div><div class="num">Lv.'+LMAX+'<small>CLEAR</small></div>',[key('깨기','',function(){toCrush();}),key('레벨','p',function(){dlg.classList.remove('on');go('home');grid(4);})]);}
// 레벨 고르기: 20개씩 5쪽. 깬 레벨은 노랗게, 아직 못 간 레벨은 흐리게(못 눌러요)
function grid(pg){pg=Math.max(0,Math.min(4,pg));var top=Math.min(LMAX,SV.lv||1),h='<div class="win pop lvw"><div class="bar">♥ Lv.'+(pg*20+1)+' - '+(pg*20+20)+'<u><b></b><b></b></u></div><div class="in"><div class="lvg"></div><div class="row"></div></div></div>';dlg.innerHTML=h;
  var g=dlg.querySelector('.lvg');for(var i=1;i<=20;i++){(function(n){var b=document.createElement('button');b.className='lvb'+(n<top||(n===LMAX&&SV.done)?' c':'')+(n===top&&!(n===LMAX&&SV.done)?' n':'');b.textContent=n;if(n>top)b.disabled=true;b.addEventListener('click',function(){Snd.boot();flow='level';LV=n;go('level');});g.appendChild(b);})(pg*20+i);}
  var r=dlg.querySelector('.row'),bp=key('◀','',function(){grid(pg-1);},'앞쪽'),bn=key('▶','',function(){grid(pg+1);},'뒤쪽');if(pg===0)bp.disabled=true;if(pg===4)bn.disabled=true;r.appendChild(bp);r.appendChild(key('×','p',function(){dlg.classList.remove('on');},'닫기'));r.appendChild(bn);dlg.classList.add('on','mid');}
function carveUI(){stat('');bar([key('다시','',function(){again();}),key('깨기','p',function(){toCrush();})]);}
function crushUI(){mode='crush';stage='crush';var bt=key('바늘','on',function(e,b){tool=0;b.classList.add('on');bk.classList.remove('on');}),bk=key('쾅','',function(e,b){tool=1;b.classList.add('on');bt.classList.remove('on');});tool=0;
  bar([bt,bk,key('새 달고나','p',function(){go('crush');})]);crushN=0;T0=0;stat('0%');}
var tool=0,crushN=0,heat=0;
function toCrush(){dlg.classList.remove('on');if(C)C.guardIn=false;crushUI();// 지금 판 그대로 깨기
  pieces.forEach(function(p){p.sleep=false;});}
// ---------- 결과
function win(stars,t){if(mode==='level'){levelUp();return;}var k=C.shape,b=SV.b[k],nb=!b||stars>b[0];if(nb||t<b[1]){SV.b[k]=[Math.max(stars,b?b[0]:0),Math.round(b?Math.min(t,b[1]):t)];save();}
  var h='<div class="win pop"><div class="bar">♥ '+Candy.SH[k].n+'<u><b></b><b></b></u></div><div class="in"><div class="stars">'+[0,1,2].map(function(i){return i<stars?'<b>★</b>':'★';}).join('')+'</div>'+(nb?'<div class="num"><small>NEW</small></div>':'')+'<div class="row"></div></div></div>';
  dlg.innerHTML=h;var r=dlg.querySelector('.row');r.appendChild(key('다시','',function(){again();}));r.appendChild(key('깨기','p',function(){toCrush();}));dlg.classList.add('on');}
function lose(){if(mode==='level'){gameOver();return;}var h='<div class="win pop"><div class="bar">♥ '+Candy.SH[C.shape].n+'<u><b></b><b></b></u></div><div class="in"><div class="stars">★★★</div><div class="row"></div></div></div>';dlg.innerHTML=h;var r=dlg.querySelector('.row');r.appendChild(key('다시','',function(){again();}));r.appendChild(key('깨기','p',function(){toCrush();}));dlg.classList.add('on');}
// ---------- 입력
var ptrs=new Map(),pin=null,ndl={on:false,x:0,y:0,tx:0,ty:0,hold:0,v:0,lx:0,ly:0,touch:false,f:0,pr:-1},lastSmash=0;
cvF.addEventListener('pointerdown',function(e){Snd.boot();try{cvF.setPointerCapture(e.pointerId);}catch(_){}ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(ptrs.size===2&&(stage==='carve'||stage==='crush')){var a=Array.from(ptrs.values());pin={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),z:view.z,px:view.px,py:view.py,mx:(a[0].x+a[1].x)/2,my:(a[0].y+a[1].y)/2};ndl.on=false;return;}
  if(ptrs.size>1)return;var x=e.clientX,y=e.clientY;
  if(stage==='cook'){stir={x:x,y:y,lx:x,ly:y};}
  else if(stage==='pour'&&pourT>1){press.down=true;}
  else if(stage==='stamp'&&cutter&&!cutter.dn){var w=toW(x,y);if(Math.hypot(w[0],w[1])<.9)doStamp();}
  else if(stage==='carve'){ndl.on=true;ndl.x=x;ndl.y=y;ndl.ox=0;ndl.oy=0;ndl.tx=x;ndl.ty=y;ndl.lx=x;ndl.ly=y;pokeAt(x,y,1);}
  else if(stage==='crush'){if(!tool){ndl.on=true;ndl.x=ndl.tx=x;ndl.y=ndl.ty=y;ndl.kick=1;Snd.prick();}hit(x,y,tool?1:.35);lastSmash=now;} /* 11/27 사용자: 바늘로 깨기 */
});
cvF.addEventListener('pointermove',function(e){var p=ptrs.get(e.pointerId);if(!p)return;p.x=e.clientX;p.y=e.clientY;
  if(pin&&ptrs.size>=2){var a=Array.from(ptrs.values()),d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),z=Math.max(1,Math.min(3.2,pin.z*d/pin.d)),mx=(a[0].x+a[1].x)/2,my=(a[0].y+a[1].y)/2;
    var wx=(pin.mx-L.cx-pin.px)/(L.u*pin.z),wy=(pin.my-L.cy-pin.py)/(L.u*pin.z);view.z=z;view.px=mx-L.cx-wx*L.u*z;view.py=my-L.cy-wy*L.u*z;if(z===1){view.px=view.py=0;}needGL=true;return;}
  if(stage==='cook'&&stir){stir.x=e.clientX;stir.y=e.clientY;}
  if(stage==='carve'&&ndl.on){ndl.x=e.clientX;ndl.y=e.clientY;if(ndl.pr>=0&&e.pressure>0)ndl.pr=e.pressure;}
  if(stage==='crush'&&!tool&&ndl.on){ndl.x=ndl.tx=e.clientX;ndl.y=ndl.ty=e.clientY;}
  if(stage==='crush'&&now-lastSmash>.11&&ptrs.size===1){if(!tool)ndl.kick=1;hit(e.clientX,e.clientY,tool?.8:.25);lastSmash=now;}
});
function up(e){ptrs.delete(e.pointerId);if(ptrs.size<2)pin=null;if(ptrs.size===0){ndl.on=false;stir=null;if(press)press.down=false;Snd.scratch(0,0);}}
cvF.addEventListener('pointerup',up);cvF.addEventListener('pointercancel',up);
cvF.addEventListener('wheel',function(e){if(stage!=='carve'&&stage!=='crush')return;e.preventDefault();var z=Math.max(1,Math.min(3.2,view.z*Math.exp(-e.deltaY*.002)));var w=toW(e.clientX,e.clientY);view.z=z;view.px=e.clientX-L.cx-w[0]*L.u*z;view.py=e.clientY-L.cy-w[1]*L.u*z;if(z===1)view.px=view.py=0;needGL=true;},{passive:false});
var stir=null;
// ---------- 조각
function spawnPiece(P,vx,vy,vz,z){var tex=GLR.texFrom(P.w,P.h,P.d);var cx=(P.ox+P.w/2)/C.U-1,cy=(P.oy+P.h/2)/C.U-1;
  var p={tex:tex,w:P.w,h:P.h,d:P.d,ox:P.ox,oy:P.oy,area:P.area,x:cx,y:cy,rot:0,vx:vx,vy:vy,vz:vz,z:z||0,vr:(Math.random()-.5)*4,sleep:false,born:now};pieces.push(p);return p;}
function settle(){var cs=Candy.comps(C);if(!cs.length)return;var main=null;
  /* 11/28 사용자 '모양대로 깨는 거야': 모양 선이 다 끊겨 떨어진 바깥(모양 없는 덩어리)은 큰 조각 몇 개로만 갈라져요 */
  if(C.inA){var cut=false;cs.forEach(function(g){if(g.inA===0&&g.area>C.area0*.12){Candy.ringCut(C,g,Math.max(2,Math.min(5,Math.round(g.area/C.area0*6))));cut=true;}});if(cut){Snd.crack(.8);cs=Candy.comps(C);}}
  if(mode==='crush'&&!C.inA){cs.forEach(function(g){if(!main||g.area>main.area)main=g;});}else cs.forEach /* 11/28: 깨기에서도 모양 덩어리가 제자리에 남고 바깥 조각이 밀려나요 */(function(g){if(!main||g.inA>main.inA||(g.inA===main.inA&&g.area>main.area))main=g;});
  var sc=C.inA?Candy.shapeC(C):[C.N/2,C.N/2];cs.forEach(function(g){if(g===main)return;var gx=0,gy=0,ga=0;g.cells.forEach(function(ci){var c=C.cells[ci];gx+=c.cx*c.area;gy+=c.cy*c.area;ga+=c.area;});var P=Candy.detach(C,g),cx=(P.ox+P.w/2)/C.U-1,cy=(P.oy+P.h/2)/C.U-1,ddx=ga?(gx/ga-sc[0])/C.U:cx,ddy=ga?(gy/ga-sc[1])/C.U:cy,d=Math.hypot(ddx,ddy)||1; /* 11/28: 조각은 모양 가운데에서 멀어지는 쪽으로 */
    var ring=C.inA&&g.inA===0&&P.area>C.area0*.06; /* 11/28: 깨기에서 떨어진 바깥 큰 조각은 모양 위로 날아오지 않고 바깥쪽으로 살짝 벌어져요 */var soft=ring&&mode==='crush',sp=soft?.18+Math.random()*.12:(mode==='crush'?.5+Math.random()*.6:.6+Math.random()*.35),jt=ring?.06:.3;var p=spawnPiece(P,ddx/d*sp+(Math.random()-.5)*jt,ddy/d*sp+(Math.random()-.5)*jt,soft?.5+Math.random()*.3:1.2+Math.random(),.02);p.fall=mode!=='crush';p.fx=ddx/d;p.fy=ddy/d;if(ring){p.vr*=.12;p.ring=true;} /* 큰 바깥 조각은 거의 안 돌아요(돌면 끝이 모양 위로 올라와요) */
    Snd.tok(Math.min(1.2,.5+P.area/8000));puff(cx,cy,10+Math.min(30,P.area/300));});
  if(mode==='crush'&&main&&main.area<C.area0*.10){var P=Candy.detach(C,main);spawnPiece(P,0,0,.5,.01);}
  // 11/26 사용자 '잘못 깨지면 게임오버': 금이 모양 안쪽으로 한 칸쯤 가면(조각이 안 떨어져도) 끝
  if(mode!=='crush'&&stage==='carve'){var inner=0;C.edges.forEach(function(e){if(e.br&&!e.ct&&C.cells[e.a].inside&&C.cells[e.b].inside)inner+=e.len||0;});if(inner>=40){C.why='inner '+Math.round(inner);stage='broken';Snd.crunch(1);setTimeout(lose,700);flush();return;}}
  if(mode!=='crush'&&stage==='carve'&&main){var fr=main.inA/C.inA;
    if(fr<.80){C.why='fr '+fr.toFixed(2);stage='broken';Snd.crunch(1);setTimeout(lose,700);}
    else if(main.out===0){stage='freed';var t=(now-T0);var stars=fr>.985?3:fr>.94?2:1;freed={t:0,fr:fr};Snd.ting(0);setTimeout(function(){Snd.ting(1);},120);setTimeout(function(){Snd.ting(2);},240);for(var i=0;i<26;i++)spark();setTimeout(function(){win(stars,t);},1300);}}
  flush();}
var freed=null;
function puff(x,y,n){if(RM)n=Math.min(n,6);for(var i=0;i<n;i++){var a=Math.random()*6.28,s=.1+Math.random()*.5;parts.push({k:'d',x:x,y:y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,z:.02,vz:.6+Math.random()*1.2,life:1.5,sz:.6+Math.random()*1.6});}}
function spark(){var a=Math.random()*6.28,r=.2+Math.random()*.5;parts.push({k:'s',x:Math.cos(a)*r*.6,y:Math.sin(a)*r*.6,vx:Math.cos(a)*.15,vy:Math.sin(a)*.15-.1,z:0,vz:0,life:1+Math.random()*.6,sz:2+Math.random()*3});}
function hit(sx,sy,pow){var w=toW(sx,sy),r=pow>.6?.17:.055,hitAny=false;
  for(var i=pieces.length-1;i>=0;i--){var p=pieces[i];if(p.z>.15)continue;var dx=w[0]-p.x,dy=w[1]-p.y,c=Math.cos(-p.rot),s=Math.sin(-p.rot),lx=(c*dx-s*dy)*C.U+p.w/2,ly=(s*dx+c*dy)*C.U+p.h/2;
    var inside=lx>=0&&ly>=0&&lx<p.w&&ly<p.h&&p.d[((ly|0)*p.w+(lx|0))*4+3]>90;var near=Math.hypot(dx,dy)<r+Math.sqrt(p.area)/C.U*.3;if(!inside&&!(pow>.6&&near))continue;
    hitAny=true;breakPiece(i,inside?lx:p.w/2,inside?ly:p.h/2,w,pow);if(pow<=.6)break;}
  if(C){var t=texOf(w[0],w[1]),ii=((t[1]|0)*C.N+(t[0]|0));if(t[0]>0&&t[1]>0&&t[0]<C.N&&t[1]<C.N&&C.buf[ii*4+3]>100&&(!hitAny||pow>.6)){var n=Candy.smash(C,t[0],t[1],pow,now*1000);if(n){Snd.crunch(.6+pow*.5);settle();hitAny=true;crushN++;}puff(w[0],w[1],8);}}
  if(hitAny){shake=RM?0:3+pow*5;needGL=true;}}
var shake=0;
function breakPiece(i,lx,ly,w,pow){var p=pieces[i];pieces.splice(i,1);GLR.del(p.tex);
  if(p.area<300){crumb(p);Snd.crunch(.35);crushN++;return;}
  var sub=Candy.split(p,lx,ly,Math.random);Snd.crunch(.4+Math.min(.8,p.area/6000)+pow*.3);crushN++;
  sub.forEach(function(q){if(q.area<70){return;}var c=Math.cos(p.rot),s=Math.sin(p.rot),ox=(q.lx-p.w/2)/C.U,oy=(q.ly-p.h/2)/C.U;var wx=p.x+c*ox-s*oy,wy=p.y+s*ox+c*oy,dx=wx-w[0],dy=wy-w[1],d=Math.hypot(dx,dy)||1,sp=.25+pow*.7*Math.random();
    var n=spawnPiece(q,dx/d*sp,dy/d*sp,.6+pow*1.4*Math.random(),.01);n.x=wx;n.y=wy;n.rot=p.rot;});
  puff(w[0],w[1],10+pow*14);
  while(pieces.length>170){var k=0;for(var j=1;j<pieces.length;j++)if(pieces[j].area<pieces[k].area)k=j;var q=pieces.splice(k,1)[0];GLR.del(q.tex);crumb(q);}}
function crumb(p){for(var k=0;k<(RM?4:12);k++){parts.push({k:'c',x:p.x+(Math.random()-.5)*Math.sqrt(p.area)/C.U*.8,y:p.y+(Math.random()-.5)*Math.sqrt(p.area)/C.U*.8,vx:(Math.random()-.5)*.6,vy:(Math.random()-.5)*.6,z:.01,vz:.4+Math.random(),life:9,sz:1+Math.random()*2.2,col:Math.random()});}puff(p.x,p.y,6);}
// ---------- 갱신
var lastF=0,ctime=0;
function frame(ts){raf=requestAnimationFrame(frame);var t=ts/1000,dt=Math.min(.05,lastF?t-lastF:.016);lastF=t;now=t;ctime+=dt;
  if(stage==='cook')updCook(dt);
  if(stage==='pour')updPour(dt);
  if(stage==='carve'||stage==='freed')updCarve(dt);
  else if(stage==='crush')ndl.kick=Math.max(0,(ndl.kick||0)-dt*7);
  if(C&&C.pend.length){var n=Candy.step(C,now*1000);if(n){Snd.crack(.6);settle();}}
  if(stage==='carve'&&T0===0)T0=now;
  updPieces(dt);flush();
  
  if(mode==='crush'&&C){var a=0;C.cells.forEach(function(c){if(c.alive)a+=c.area;});pieces.forEach(function(p){if(p.area>=300)a+=p.area*Math.min(1,p.area/(C.area0*.06));});var pc=Math.round((1-a/C.area0)*100);stat(pc+'%');if(pc>=98&&!crushDone){crushDone=true;SV.cr=Math.max(SV.cr||0,crushN);save();setTimeout(crushWin,600);}}
  drawGL();drawFX(dt);}
var crushDone=false;
function crushWin(){var h='<div class="win pop"><div class="bar">♥ 깨기<u><b></b><b></b></u></div><div class="in"><div class="num">'+crushN+'<small>'+(SV.cr||0)+'</small></div><div class="row"></div></div></div>';dlg.innerHTML=h;var r=dlg.querySelector('.row');r.appendChild(key('새 달고나','p',function(){crushDone=false;go('crush');}));r.appendChild(key('다시','',function(){again();}));dlg.classList.add('on');}
function updCook(dt){var c=cook,n=64;c.t+=dt;L.cook=[L.cx-L.S*.08,L.cy-L.S*.1,L.S*.62];if(!c.sugar){c.lv=0;c.sodaOk=false;return;}c.lv=Math.min(1,c.lv+dt*1.2);
  var T=c.T,G=c.G,B=c.B,A=c.A,sum=0,cnt=0,ba=0,foam=0;
  for(var i=0;i<4096;i++){if(c.fire){var h=c.hot[i]*dt*(A[i]>.3?.018:.040);T[i]=Math.min(1,T[i]+h*(1+(T[i]>.6?.6:0)));}if(T[i]>.12&&G[i]>0)G[i]=Math.max(0,G[i]-dt*(T[i]-.1)*2.4);}
  blurA(T,.06);
  if(c.soda){c.mix=Math.min(1,(c.mix||0)+dt*.07+(stir?Math.hypot(stir.x-stir.lx,stir.y-stir.ly)/L.cook[2]*.12:0));for(var i=0;i<4096;i++){var tg=c.mix*(.75+.35*c.hot[i]);if(A[i]<tg)A[i]=Math.min(1,A[i]+dt*1.5);B[i]=Math.max(0,B[i]-dt*.4*c.mix);}blurA(A,.25);}
  if(stir){var R=L.cook[2]*.8,wx=(stir.x-L.cook[0])/R,wy=(stir.y-L.cook[1])/R,vx=(stir.x-stir.lx)/R,vy=(stir.y-stir.ly)/R;stir.lx=stir.x;stir.ly=stir.y;var sp=Math.hypot(vx,vy);
    if(Math.hypot(wx,wy)<1.05&&sp>.002){c.stir+=sp;var gx=(wx*.5+.5)*n,gy=(wy*.5+.5)*n,rad=9;var arrs=[T,G,B,A],cp=arrs.map(function(a){return new Float32Array(a);});
      for(var y=Math.max(1,gy-rad|0);y<Math.min(n-1,gy+rad);y++)for(var x=Math.max(1,gx-rad|0);x<Math.min(n-1,gx+rad);x++){var d=Math.hypot(x-gx,y-gy)/rad;if(d>1)continue;var w=(1-d)*.6,sx=Math.round(x-vx*n*.5*2),sy=Math.round(y-vy*n*.5*2);sx=Math.max(0,Math.min(n-1,sx));sy=Math.max(0,Math.min(n-1,sy));
        for(var k=0;k<4;k++){var a=arrs[k],b=cp[k],i=y*n+x;var av=(b[i-1]+b[i+1]+b[i-n]+b[i+n])/4;a[i]=b[i]*(1-w)+w*(.5*b[sy*n+sx]+.5*av);}
        if(B[y*n+x]>0&&G[y*n+x]<.3){var m=B[y*n+x]*w*.5;B[y*n+x]-=m;A[y*n+x]=Math.min(1,A[y*n+x]+m*2);}}}}
  var gsum=0;for(var i=0;i<4096;i++){var x=i%n-31.5,y=(i/n|0)-31.5;if(x*x+y*y>31*31)continue;cnt++;sum+=T[i];gsum+=G[i];foam+=A[i];if(T[i]>.86)ba++;}
  var mt=sum/cnt,mg=gsum/cnt,mf=foam/cnt;c.lvF=.80+.22*Math.min(1,mf*1.1);
  var d=c.data;for(var i=0;i<4096;i++){d[i*4]=T[i]*255;d[i*4+1]=G[i]*255;d[i*4+2]=Math.min(1,B[i])*255;d[i*4+3]=A[i]*255;}
  c.sodaOk=mg<.08&&mt>.28;c.bS.disabled=!!c.soda;c.bS.classList.toggle('ready',c.sodaOk&&!c.soda);c.bS.classList.toggle('wait',!c.sodaOk&&!c.soda);c.bP.disabled=!(c.soda&&mf>.5);if(c.soda&&mf>.5)stat(dots(3));else if(mg<.08&&!c.soda)stat(dots(1));
  c.burnt=ba/cnt;Snd.sizzle(c.fire?Math.min(1,.25+mt*1.2)*(G[0]>-1?1:0):0);
  if(c.fire&&Math.random()<dt*(2+c.burnt*30))parts.push({k:'sm',sx:L.cook[0]+(Math.random()-.5)*L.cook[2],sy:L.cook[1]+(Math.random()-.5)*L.cook[2]*.6,vx:(Math.random()-.5)*10,vy:-30-Math.random()*30,life:2.2,dark:c.burnt>.08});
  needGL=true;}
function updPour(dt){pourT+=dt;needGL=true;if(pourT<1.0&&Math.random()<.5)Snd.sizzle(.5);else Snd.sizzle(0);
  if(press.down&&pourT>1){press.d=Math.min(1,press.d+dt*1.1);if(press.d>.98&&!press.done){}}
  else if(press.d>0&&!press.down){if(press.d>.35&&!press.done){press.done=true;Q.thin=Math.min(1,press.d);setTimeout(function(){stage='stamp';stampUI();},500);}}
}
var lastCarve=0;
function pokeAt(sx,sy,pw){if(stage!=='carve'||!C)return;var w=toW(sx,sy),t=texOf(w[0],w[1]);if(t[0]<1||t[1]<1||t[0]>=C.N-1||t[1]>=C.N-1)return;var ii=(t[1]|0)*C.N+(t[0]|0);if(C.buf[ii*4+3]<128)return;
  var r=Candy.poke(C,t[0],t[1],pw,now*1000);Snd.prick();ndl.kick=1;needGL=true;dustAt(w[0],w[1],pw>.8?4:2);if(r.b){Snd.crack(.5);settle();}}
function updCarve(dt){if(freed){freed.t+=dt;needGL=true;}heat=0;ndl.f=0;ndl.kick=Math.max(0,(ndl.kick||0)-dt*7);if(!ndl.on||stage!=='carve')return;
  ndl.tx=ndl.x;ndl.ty=ndl.y;if(Math.hypot(ndl.x-ndl.lx,ndl.y-ndl.ly)>=12){ndl.lx=ndl.x;ndl.ly=ndl.y;pokeAt(ndl.x,ndl.y,.3);} /* 끌면 약하게 이어서 콕(툭툭 찌르는 쪽이 훨씬 빨라요) */}
function dustAt(x,y,n){for(var k=0;k<n;k++){var a=Math.random()*6.28,d=Math.random()*.03;var px=(x+Math.cos(a)*d+1.6)/3.2*640,py=(y+Math.sin(a)*d+1.6)/3.2*640;dx.fillStyle=Math.random()<.5?'rgba(255,240,206,.55)':'rgba(226,186,120,.6)';var s=Math.random()<.8?1:2;dx.fillRect(px,py,s,s);}
  if(Math.random()<.4)parts.push({k:'d',x:x,y:y,vx:(Math.random()-.5)*.2,vy:(Math.random()-.5)*.2,z:.01,vz:.2+Math.random()*.3,life:.8,sz:.5+Math.random()});}
function updPieces(dt){var pl=L.S*.96-10; /* 11/27 사용자: 조각이 판 밖 나무 위로 나가 떠 보였어요 → 은색 판 안에서만 */var bx0=(Math.max(L.x0+8,L.cx-pl)-L.cx-view.px)/(L.u*view.z),bx1=(Math.min(L.x1-8,L.cx+pl)-L.cx-view.px)/(L.u*view.z),by0=(Math.max(L.y0+8,L.cy-pl)-L.cy-view.py)/(L.u*view.z),by1=(Math.min(L.y1-8,L.cy+pl)-L.cy-view.py)/(L.u*view.z);
  pieces.forEach(function(p){if(p.sleep)return;needGL=true;p.vz-=6*dt;p.z+=p.vz*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;
    if(p.fall){var fd=Math.hypot(p.x,p.y)||1,ux=p.fx==null?p.x/fd:p.fx,uy=p.fy==null?p.y/fd:p.fy;if(fd<.95&&now-p.born<1.2){p.vx+=ux*3*dt;p.vy+=uy*3*dt;}else p.fall=false;} /* 11/28: 모양에서 멀어지는 쪽으로 밀어요 */ /* 11/27: 달고나 위에서 계속 튕겨 떠 있던 것 → 옆으로 미끄러져 내려앉게 */
    if(p.z<=0){p.z=0;if(p.vz<-.6)Snd.tok(Math.min(.5,-p.vz*.15));p.vz=-p.vz*.3;if(Math.abs(p.vz)<.15)p.vz=0;var fr=Math.exp(-7*dt);p.vx*=fr;p.vy*=fr;p.vr*=fr;}
    var hw=Math.sqrt(p.area)/C.U*(p.ring?.2:.45); /* 11/28: 바깥 고리 조각은 휘어 있어서 판 끝까지 가도 돼요 */if(p.x<bx0+hw){p.x=bx0+hw;p.vx=Math.abs(p.vx)*.4;p.fall=false;}if(p.x>bx1-hw){p.x=bx1-hw;p.vx=-Math.abs(p.vx)*.4;p.fall=false;}if(p.y<by0+hw){p.y=by0+hw;p.vy=Math.abs(p.vy)*.4;p.fall=false;}if(p.y>by1-hw){p.y=by1-hw;p.vy=-Math.abs(p.vy)*.4;p.fall=false;}
    if(p.z===0&&p.vz===0&&Math.hypot(p.vx,p.vy)<.01&&now-p.born>.4)p.sleep=true;});}
// ---------- 그리기
function drawGL(){var mBg=stage==='cook'?1:0;var k=mBg+'|'+W+'|'+H+'|'+L.S;if(k!==bgKey){bgKey=k;if(mBg)GLR.bg(1,L.cx-L.S*.08,L.cy-L.S*.1,L.S*.62*1.22,dpr);else GLR.bg(0,L.cx,L.cy,L.S*.96,dpr);needGL=true;}
  if(!needGL&&!shake)return;needGL=false;GLR.begin();
  if(stage==='cook'){GLR.ladle(L.cook[0],L.cook[1],L.cook[2],cook.data,Math.min(1.1,cook.lv*(cook.lvF||.8)/.8),ctime,dpr);return;}
  var sk=shake?(Math.random()-.5)*shake:0;shake=Math.max(0,shake-1);
  var c=toS(0,0),sc=1,puff=0,ext=L.u*view.z;
  if(stage==='pour'){var a=Math.min(1,pourT/1.0);a=1-Math.pow(1-a,3);var pd=press?press.d:0;sc=.30+a*.42+pd*.28;puff=Math.max(0,1-pd*1.05);}
  if(C){var o={tex:mainTex,tw:C.N,th:C.N,org:[0,0],sz:[1,1],cx:(c[0]+sk)*dpr,cy:(c[1]+sk*.6)*dpr,ext:[ext*sc*dpr,ext*sc*dpr],rot:0,z:freed?Math.min(.25,freed.t*.4):0,car:Q.car,foam:Q.foam,burn:Q.burn,puff:puff,k:26,lit:1};
    var top=!!freed;if(!top&&(stage!=='pour'||pourT>.05))GLR.piece(o,dpr);}
  pieces.slice().sort(function(a,b){return a.z-b.z;}).forEach(function(p){var s=toS(p.x,p.y),e=[p.w/2/C.U*L.u*view.z*(1+p.z*.5),p.h/2/C.U*L.u*view.z*(1+p.z*.5)];
    GLR.piece({tex:p.tex,tw:p.w,th:p.h,org:[p.ox/C.N,p.oy/C.N],sz:[p.w/C.N,p.h/C.N],cx:(s[0]+sk)*dpr,cy:(s[1]-p.z*40)*dpr,ext:[e[0]*dpr,e[1]*dpr],rot:p.rot,z:p.z,car:Q.car,foam:Q.foam,burn:Q.burn,puff:0,k:26,lit:1},dpr);});
  if(C&&freed&&o){GLR.piece(o,dpr);}}
function drawFX(dt){var g=fx;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
  if(stage==='cook')fxCook(g,dt);
  if(C&&stage!=='cook'&&stage!=='home'){var a=toS(-1.6,-1.6),sz=3.2*L.u*view.z;g.globalAlpha=.6;g.drawImage(dust,a[0],a[1],sz,sz);g.globalAlpha=1;}
  if(stage==='pour')fxPress(g);
  if(stage==='stamp'||(cutter&&cutter.dn))fxCutter(g);
  if(stage==='carve'||stage==='freed'||(stage==='crush'&&!tool)){fxNeedle(g);}
  if(stage==='freed'&&freed){var c=toS(0,0);g.save();g.globalCompositeOperation='lighter';var r=L.u*view.z*.7;var gr=g.createRadialGradient(c[0],c[1],0,c[0],c[1],r);var al=Math.max(0,.35-Math.abs(freed.t-.4)*.4);gr.addColorStop(0,'rgba(255,230,160,'+al+')');gr.addColorStop(1,'rgba(255,200,120,0)');g.fillStyle=gr;g.fillRect(c[0]-r,c[1]-r,r*2,r*2);g.restore();}
  for(var i=parts.length-1;i>=0;i--){var p=parts[i];p.life-=dt;if(p.life<=0){parts.splice(i,1);continue;}
    if(p.k==='sm'){p.sx+=p.vx*dt;p.sy+=p.vy*dt;p.vx+=(Math.random()-.5)*40*dt;var a=Math.min(1,p.life/2.2)*(1-Math.min(1,p.life/2.2))*4;var rr=10+(2.2-p.life)*22;var gr=g.createRadialGradient(p.sx,p.sy,0,p.sx,p.sy,rr);var cc=p.dark?'70,60,55':'255,250,240';gr.addColorStop(0,'rgba('+cc+','+(.10*a)+')');gr.addColorStop(1,'rgba('+cc+',0)');g.fillStyle=gr;g.fillRect(p.sx-rr,p.sy-rr,rr*2,rr*2);continue;}
    if(p.k==='pw'){p.sy+=p.vy*dt;if(p.sy>p.ty){p.life=0;continue;}g.fillStyle='rgba(255,255,255,.9)';g.fillRect(p.sx,p.sy,2,2);continue;}
    p.vz-=5*dt;p.z+=p.vz*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.z<0){p.z=0;p.vz=-p.vz*.3;p.vx*=.5;p.vy*=.5;}
    var s=toS(p.x,p.y);s[1]-=p.z*40;
    if(p.k==='d'){g.fillStyle='rgba(255,244,215,'+Math.min(1,p.life*1.5)*.85+')';var z=p.sz*view.z;g.fillRect(s[0],s[1],z,z);}
    else if(p.k==='c'){var z=p.sz*view.z;g.fillStyle=p.col<.5?'rgba(214,140,52,.95)':'rgba(240,184,92,.95)';g.fillRect(s[0],s[1],z+1,z);g.fillStyle='rgba(255,240,200,.8)';g.fillRect(s[0],s[1],1,1);if(p.z===0&&p.life<8.5)p.vx=p.vy=0;}
    else if(p.k==='s'){var a=Math.min(1,p.life);var z=p.sz;g.fillStyle='rgba(255,247,200,'+a+')';g.fillRect(s[0]-z/2,s[1]-.5,z,1.5);g.fillRect(s[0]-.5,s[1]-z/2,1.5,z);}}
  if(parts.length)needGL=needGL;}
function fxCook(g,dt){var c=cook,cx=L.cook[0],cy=L.cook[1],R=L.cook[2];
  if(c.fire){g.save();g.globalCompositeOperation='lighter';var gr=g.createRadialGradient(cx,cy,R*.95,cx,cy,R*1.35);var fl=.18+.06*Math.sin(ctime*13)+.05*Math.sin(ctime*7.3);gr.addColorStop(0,'rgba(255,120,30,'+fl+')');gr.addColorStop(1,'rgba(255,80,10,0)');g.fillStyle=gr;g.beginPath();g.arc(cx,cy,R*1.4,0,7);g.fill();g.restore();}
  // 젓가락
  var sx,sy;if(stir){sx=stir.x;sy=stir.y;}else{sx=cx+R*.35;sy=cy-R*.45;}
  g.save();g.lineCap='round';var ex=sx+R*.9,ey=sy-R*1.25;[[0,0],[7,3]].forEach(function(o){var lg=g.createLinearGradient(sx,sy,ex,ey);lg.addColorStop(0,'#c99a61');lg.addColorStop(1,'#e8c79a');g.strokeStyle='rgba(60,30,10,.35)';g.lineWidth=8;g.beginPath();g.moveTo(sx+o[0]+5,sy+o[1]+7);g.lineTo(ex+o[0]+12,ey+o[1]+14);g.stroke();g.strokeStyle=lg;g.lineWidth=6;g.beginPath();g.moveTo(sx+o[0],sy+o[1]);g.lineTo(ex+o[0],ey+o[1]);g.stroke();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=1.5;g.beginPath();g.moveTo(sx+o[0]-1.5,sy+o[1]-1);g.lineTo(ex+o[0]-1.5,ey+o[1]-1);g.stroke();});g.restore();
  // 소다 통
  /* 11/28 사용자 '국자 옆 소다 없어도 될 듯': 소다 상자 그림 뺌(소다는 아래 버튼으로) */}
function drawJar(g,x,y){g.save();g.fillStyle='rgba(40,20,8,.35)';g.beginPath();g.ellipse(x+4,y+30,24,8,0,0,7);g.fill();var lg=g.createLinearGradient(x-22,0,x+22,0);lg.addColorStop(0,'rgba(235,240,245,.55)');lg.addColorStop(.3,'rgba(255,255,255,.9)');lg.addColorStop(1,'rgba(200,210,220,.5)');g.fillStyle='#fbfbf8';g.fillRect(x-19,y-14,38,40);g.fillStyle=lg;g.fillRect(x-21,y-16,42,44);g.fillStyle='#f6f3ec';g.fillRect(x-17,y,34,24);g.fillStyle='#e05d8f';g.fillRect(x-22,y-24,44,10);g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x-20,y-23,40,3);g.fillStyle='#fff';g.font='700 11px Galmuri11,sans-serif';g.textAlign='center';g.fillStyle='#b24273';g.fillText((window.I18N&&I18N.t?I18N.t('소다'):'소다'),x,y+16,42);g.restore();}
function fxPress(g){if(pourT<1)return;var c=toS(0,0),r=L.u*.80,d=press.d,lift=(1-d)*(press.down?1:1)*(L.u*.25)+ (press.done?Math.min(L.u,(pourT)*0):0);
  if(press.done){press.up=(press.up||0)+.04;lift+=press.up*L.u*2;}
  var y=c[1]-lift,al=press.done?Math.max(0,1-press.up*1.4):1;if(al<=0)return;g.save();g.globalAlpha=al;
  g.fillStyle='rgba(30,15,5,'+(.25+.25*d)+')';g.beginPath();g.ellipse(c[0]+8+lift*.15,c[1]+12+lift*.2,r*(1+lift/L.u*.2),r*(1+lift/L.u*.2),0,0,7);g.fill();
  var bg=g.createRadialGradient(c[0]-r*.25,y-r*.3,r*.05,c[0],y,r);bg.addColorStop(0,'#e9eaee');bg.addColorStop(.6,'#b9bcc4');bg.addColorStop(.93,'#9a9ea8');bg.addColorStop(1,'#6e727c');g.fillStyle=bg;g.beginPath();g.arc(c[0],y,r,0,7);g.fill();g.lineWidth=1;for(var k=0;k<46;k++){var rr=r*(.3+.66*k/46),q=Math.sin(k*12.9898)*43758.5453;q=q-Math.floor(q);g.strokeStyle=q>.5?'rgba(255,255,255,'+(.04+.06*q)+')':'rgba(40,44,52,'+(.03+.05*q)+')';g.beginPath();g.arc(c[0],y,rr,0,7);g.stroke();}g.lineWidth=r*.06;g.strokeStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(c[0],y,r*.95,Math.PI*.95,Math.PI*1.65);g.stroke();
  var sh=g.createLinearGradient(c[0]-r,y-r,c[0]+r,y+r);sh.addColorStop(0,'rgba(255,255,255,.45)');sh.addColorStop(.45,'rgba(255,255,255,0)');sh.addColorStop(1,'rgba(0,0,0,.25)');g.fillStyle=sh;g.beginPath();g.arc(c[0],y,r,0,7);g.fill();g.strokeStyle='rgba(60,60,70,.7)';g.lineWidth=2;g.stroke();
  var hr=r*.28;var hg=g.createRadialGradient(c[0]-hr*.3,y-hr*.4,2,c[0],y,hr);hg.addColorStop(0,'#d9a46a');hg.addColorStop(1,'#7c4a22');g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.arc(c[0]+4,y+5,hr,0,7);g.fill();g.fillStyle=hg;g.beginPath();g.arc(c[0],y,hr,0,7);g.fill();
  g.restore();}
function fxCutter(g){if(!cutter)return;var p=cutter.poly||Candy.SH[cutter.k].f(),c=toS(0,0),u=L.u*view.z,t=cutter.dn?Math.min(1,(now-cutter.dn)/.4):0,lift=cutter.dn?(t<.3?(1-t/.3)*14:((t-.3)/.7)*90):14+Math.sin(now*3)*3,al=cutter.dn?1-Math.max(0,(t-.4)/.6):1;
  g.save();g.globalAlpha=al;function path(dx,dy,s){g.beginPath();p.forEach(function(q,i){var x=c[0]+dx+q[0]*u*s,y=c[1]+dy+q[1]*u*s;i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();}
  g.lineJoin='round';path(lift*.25+3,lift*.5+4,1);g.strokeStyle='rgba(30,15,5,.35)';g.lineWidth=7;g.stroke();
  for(var k=0;k<5;k++){path(0,-lift-k*1.2,1);var v=120+k*22;g.strokeStyle='rgb('+v+','+v+','+(v+8)+')';g.lineWidth=5-k*.6;g.stroke();}path(-.8,-lift-6.5,1);g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1;g.stroke();g.restore();}
function fxCandle(g){var x=L.cand[0],y=L.cand[1];g.save();g.fillStyle='rgba(40,20,8,.35)';g.beginPath();g.ellipse(x+4,y+16,22,7,0,0,7);g.fill();
  var lg=g.createLinearGradient(x-16,0,x+16,0);lg.addColorStop(0,'#e9dcc4');lg.addColorStop(.35,'#fff8ea');lg.addColorStop(1,'#d6c4a4');g.fillStyle=lg;g.beginPath();g.roundRect(x-15,y-28,30,44,4);g.fill();g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.ellipse(x,y-28,15,4,0,0,7);g.fill();
  g.strokeStyle='#3a2a1a';g.lineWidth=1.6;g.beginPath();g.moveTo(x,y-28);g.lineTo(x+.5,y-34);g.stroke();
  var fl=1+.08*Math.sin(ctime*17)+.05*Math.sin(ctime*31),fy=y-34;g.globalCompositeOperation='lighter';var gr=g.createRadialGradient(x,fy-8,0,x,fy-8,40);gr.addColorStop(0,'rgba(255,190,90,.35)');gr.addColorStop(1,'rgba(255,140,40,0)');g.fillStyle=gr;g.fillRect(x-40,fy-48,80,80);
  g.beginPath();g.moveTo(x,fy-22*fl);g.bezierCurveTo(x+7,fy-10,x+6,fy,x,fy+1);g.bezierCurveTo(x-6,fy,x-7,fy-10,x,fy-22*fl);var f2=g.createLinearGradient(0,fy-22,0,fy);f2.addColorStop(0,'rgba(255,240,180,.95)');f2.addColorStop(.6,'rgba(255,170,60,.9)');f2.addColorStop(1,'rgba(80,120,255,.7)');g.fillStyle=f2;g.fill();g.restore();
  if(heat>.02){g.save();g.fillStyle='#fff3d6';g.fillRect(x-17,y+22,34,5);g.fillStyle='#f0613a';g.fillRect(x-17,y+22,34*heat,5);g.restore();}}
function fxNeedle(g){var tx=ndl.tx,ty=ndl.ty;if(!ndl.on){tx=L.cand[0]+L.S*.32;ty=L.cand[1]-8;}
  var ang=-0.85,len=Math.min(150,L.S*.75),hx=tx+Math.cos(ang+Math.PI)*-len*.62,hy=ty+len*.78;g.save();
  var kk=(ndl.kick||0)*5;hx+=kk*.6;hy+=kk;
  g.lineCap='round';g.strokeStyle='rgba(20,10,0,.3)';g.lineWidth=3;g.beginPath();g.moveTo(tx+6,ty+8);g.lineTo(hx+12,hy+16);g.stroke();
  var lg=g.createLinearGradient(tx,ty,hx,hy);var hc=heat>.05?'rgb('+(200+55*heat)+','+(150-60*heat)+','+(120-90*heat)+')':'#d8dce2';lg.addColorStop(0,hc);lg.addColorStop(.25,'#c8ccd3');lg.addColorStop(1,'#8d939c');g.strokeStyle=lg;g.lineWidth=2.6;g.beginPath();g.moveTo(tx,ty);g.lineTo(hx,hy);g.stroke();
  g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=.8;g.beginPath();g.moveTo(tx+.6,ty-.4);g.lineTo(hx+.6,hy-.4);g.stroke();
  if(heat>.05){g.globalCompositeOperation='lighter';var gr=g.createRadialGradient(tx,ty,0,tx,ty,9);gr.addColorStop(0,'rgba(255,120,40,'+heat*.7+')');gr.addColorStop(1,'rgba(255,80,20,0)');g.fillStyle=gr;g.fillRect(tx-9,ty-9,18,18);g.globalCompositeOperation='source-over';}
  // 나무 손잡이
  var bx=hx+(hx-tx)/len*30,by=hy+(hy-ty)/len*30;var wg=g.createLinearGradient(hx-6,hy,hx+6,hy);wg.addColorStop(0,'#8a5a2b');wg.addColorStop(.4,'#d9a066');wg.addColorStop(1,'#6a3f1c');g.strokeStyle=wg;g.lineWidth=10;g.beginPath();g.moveTo(hx,hy);g.lineTo(bx,by);g.stroke();g.restore();}
// ---------- 시작
var raf=0;document.addEventListener('visibilitychange',function(){if(document.hidden){cancelAnimationFrame(raf);raf=0;Snd.hold(true);}else{Snd.hold(false);lastF=0;needGL=true;if(!raf)raf=requestAnimationFrame(frame);}});
window.addEventListener('resize',function(){layout();});
window.__dg={lvInfo:lvInfo,grid:grid,get SV(){return SV;},get LV(){return LV;},get LVK(){return LVK;},setLV:function(n){LV=n;startLevel();},get C(){return C;},get stage(){return stage;},get pieces(){return pieces;},go:go,pour:function(){pour();},addSoda:addSoda,cook:function(){return cook;},Q:Q,toCrush:toCrush,get L(){return L;},stamp:function(k){cutter={k:k,t:0,dn:0};doStamp();},setStage:function(s){stage=s;},skip:function(){Q={car:.22,foam:.94,burn:0,thin:.5};newCandy(null);stage='stamp';stampUI();}};
go('home');raf=requestAnimationFrame(frame);
})();
