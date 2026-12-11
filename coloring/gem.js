(function(){'use strict';
var $=function(i){return document.getElementById(i)},KEY='gem1125.v1',RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
var DPR=Math.min(2.5,Math.max(1,window.devicePixelRatio||1));
function mk(w,h){var c=document.createElement('canvas');c.width=Math.max(1,w|0);c.height=Math.max(1,h|0);return c}
function hash(i){var x=Math.imul(i+1,0x9E3779B1);x^=x>>>15;x=Math.imul(x,0x85EBCA6B);x^=x>>>13;return (x>>>0)/4294967296}
function rgb(h){return [parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]}
function mix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function css(c,a){return 'rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+(a==null?1:a)+')'}
function lum(c){return (c[0]*.299+c[1]*.587+c[2]*.114)/255}
/* ---------- 저장 ---------- */
var store={};try{store=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){store={}}var appMute=!CL.appSound(),muted=function(){return !!store.mute||appMute};
store.p=store.p||{};
var saveT=0;function saveSoon(){clearTimeout(saveT);saveT=setTimeout(saveNow,400)}
function saveNow(){clearTimeout(saveT);if(cur)store.p[cur.id]={b:pack(cur.placed),r:pack(cur.rolled),d:cur.done?1:0,c:sel};try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}}
function pack(full){var a=cur.fill,n=a.length,s='';for(var i=0;i<n;i+=8){var v=0;for(var k=0;k<8&&i+k<n;k++)if(full[a[i+k]])v|=1<<k;s+=String.fromCharCode(v)}return btoa(s)}
function unpack(d,str){var o=new Uint8Array(d.w*d.h);if(!str)return o;try{var s=atob(str);d.fill.forEach(function(c,i){if(s.charCodeAt(i>>3)>>(i&7)&1)o[c]=1})}catch(e){}return o}
/* ---------- 소리 ---------- */
var AC=null,nb=null,lastTick=0;
function snd(){if(muted())return null;if(!AC){var X=window.AudioContext||window.webkitAudioContext;if(!X)return null;AC=new X();nb=AC.createBuffer(1,AC.sampleRate*.2|0,AC.sampleRate);var d=nb.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(AC.state==='suspended')AC.resume();return AC}
function tone(f,t,g,type,dl){var a=snd();if(!a)return;var o=a.createOscillator(),q=a.createGain(),n=a.currentTime+(dl||0);o.type=type||'sine';o.frequency.value=f;q.gain.setValueAtTime(g,n);q.gain.exponentialRampToValueAtTime(.0001,n+t);o.connect(q);q.connect(a.destination);o.start(n);o.stop(n+t+.02)}
function noise(t,g,f){var a=snd();if(!a)return;var s=a.createBufferSource(),b=a.createBiquadFilter(),q=a.createGain(),n=a.currentTime;s.buffer=nb;b.type='bandpass';b.frequency.value=f;b.Q.value=1.4;q.gain.setValueAtTime(g,n);q.gain.exponentialRampToValueAtTime(.0001,n+t);s.connect(b);b.connect(q);q.connect(a.destination);s.start(n);s.stop(n+t)}
function tick(){var n=performance.now();if(n-lastTick<26)return;lastTick=n;noise(.028,.16,4200);tone(2300+Math.random()*700,.05,.035)}
/* ---------- 보석 그리기 (라운드 브릴리언트·프린세스 컷) ---------- */
var VN=6,HN=8,MS=96;
function poly(x,f){x.beginPath();for(var i=0;i<f.length;i++)i?x.lineTo(f[i][0],f[i][1]):x.moveTo(f[i][0],f[i][1]);x.closePath()}
function outline(x,shape){x.beginPath();if(shape)x.arc(0,0,1,0,7);else{x.moveTo(-.93,-1);x.lineTo(.93,-1);x.quadraticCurveTo(1,-1,1,-.93);x.lineTo(1,.93);x.quadraticCurveTo(1,1,.93,1);x.lineTo(-.93,1);x.quadraticCurveTo(-1,1,-1,.93);x.lineTo(-1,-.93);x.quadraticCurveTo(-1,-1,-.93,-1);x.closePath()}}
function place0(x,shape,v){var flat=v===VN-1,q=hash(v*31+7)-.5;x.translate(.5+(flat?0:q*.022),.5+(flat?0:(hash(v*17+3)-.5)*.022));if(!flat)x.rotate(q*.075);var r=shape?(flat?.488:.478):(flat?.478:.464);x.scale(r,r)}
// 보석 하나 (x는 1칸=1 좌표)
// 12/5 진짜 보석(사용자가 고른 '동그란 다이아'): 라운드 브릴리언트 컷 + 금 받침·발 4개 / 네모는 프린세스 컷
function pol(r,a){return [Math.cos(a)*r,Math.sin(a)*r]}
function fh(n){n=Math.sin(n*127.1+311.7)*43758.5453;return n-Math.floor(n)}
var RB=(function(){var F=[],T=.5,S=.78,o=-Math.PI/8,i;function t(i){return pol(T,o+i*Math.PI/4)}function q(i){return pol(S,o+(i+.5)*Math.PI/4)}function g(i){return pol(1,o+i*Math.PI/8)}
  F.push([0,1,2,3,4,5,6,7].map(t));
  for(i=0;i<8;i++){F.push([t(i),t(i+1),q(i)]);F.push([q(i-1),t(i),q(i),g(2*i)]);F.push([q(i),g(2*i),g(2*i+1)]);F.push([q(i),g(2*i+1),g(2*i+2)])}return F})();
var PC=(function(){var F=[],Q=[[-1,-1],[1,-1],[1,1],[-1,1]],L=[.46,.7,.86,1],k,i;function r(k,i){return Q[i%4].map(function(v){return v*L[k]})}
  F.push([0,1,2,3].map(function(i){return r(0,i)}));
  for(k=0;k<3;k++)for(i=0;i<4;i++){var a=r(k,i),b=r(k,i+1),c=r(k+1,i+1),d=r(k+1,i),m=[(c[0]+d[0])/2,(c[1]+d[1])/2],mi=[(a[0]+b[0])/2,(a[1]+b[1])/2];F.push([a,mi,m,d]);F.push([mi,b,c,m])}return F})();
var FR=[PC,RB],GR=[.98,.93];   // 0 네모, 1 동글 / 받침 안 보석 크기
function cutGem(x,col,shape,ab,v){var F=FR[shape],L=lum(col),deep=mix(col,[20,6,30],.62),lit=mix(col,[255,255,255],.86),tw0=1.3+v;
  F.forEach(function(f,i){var h=fh(i*13.7+v*3.1),tw=.5+.5*Math.sin(tw0*1.7+h*40+v),c;
    if(i===0){var g=x.createLinearGradient(-.5,-.5,.5,.5);g.addColorStop(0,css(mix(col,lit,.35)));g.addColorStop(.45,css(mix(col,deep,.35)));g.addColorStop(.55,css(mix(col,deep,.55)));g.addColorStop(1,css(mix(col,lit,.25)));poly(x,f);x.fillStyle=g;x.fill();return}
    var b=h<.28?-.75:h<.5?-.3:h<.78?.25:.8;c=b>0?mix(col,lit,b*(.55+.45*tw)):mix(col,deep,-b);
    if(h>(ab?.62:.9)){var hu=(h*900+v*40)%360,sp=hsl(hu,.9,.68);c=mix(c,sp,(ab?.4:.55)+.3*tw)}
    poly(x,f);x.fillStyle=css(c);x.fill()});
  F.forEach(function(f){poly(x,f);x.lineWidth=.03;x.strokeStyle='rgba(255,255,255,'+(L>.75?.35:.22)+')';x.stroke()});
  x.beginPath();if(shape)x.arc(0,0,1,0,7);else x.rect(-1,-1,2,2);x.lineWidth=.06;x.strokeStyle=css(mix(col,deep,.5),.9);x.stroke()}
function hsl(h,s2,l){h/=360;function f(n){var k=(n+h*12)%12,a=s2*Math.min(l,1-l);return 255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))}return [f(0),f(8),f(4)]}
function drill(x,col,shape,ab,v){
  x.save();place0(x,shape,v);
  if(shape){x.fillStyle='rgba(90,40,70,.28)';x.beginPath();x.arc(.05,.09,.98,0,7);x.fill();
    var gg=x.createLinearGradient(-1,-1,1,1);gg.addColorStop(0,'#fff1b8');gg.addColorStop(.5,'#c9962f');gg.addColorStop(1,'#7c5716');x.fillStyle=gg;x.beginPath();x.arc(0,0,1.02,0,7);x.fill();
    x.save();x.scale(GR[1],GR[1]);cutGem(x,col,1,ab,v);x.restore();
    [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){x.fillStyle='#f3d36e';x.beginPath();x.arc(q[0]*.69,q[1]*.69,.146,0,7);x.fill();x.fillStyle='#fff6cf';x.beginPath();x.arc(q[0]*.69-.03,q[1]*.69-.03,.052,0,7);x.fill()})}
  else{x.fillStyle='rgba(90,40,70,.28)';x.fillRect(-.94,-.9,2,2);x.save();x.scale(GR[0],GR[0]);cutGem(x,col,0,ab,v);x.restore()}
  x.restore()}
// 움직이는 빛에 켜지는 면(흰빛/오로라)
function flash(x,shape,ab,v){var F=FR[shape];x.save();place0(x,shape,v%VN);x.scale(GR[shape],GR[shape]);if(shape){x.beginPath();x.arc(0,0,.88,0,7)}else outline(x,shape);x.clip();
  for(var i=0;i<F.length;i++){var h=hash(i*19+v*101),tab=i===0;if(h<.62&&!(tab&&v%3===0))continue;poly(x,F[i]);
    var a=tab?.55:.45+.5*hash(i+v*5);
    var m=F[i].reduce(function(s,q){return [s[0]+q[0]/F[i].length,s[1]+q[1]/F[i].length]},[0,0]);
    var g=x.createRadialGradient(m[0]-.12,m[1]-.12,0,m[0],m[1],.72);var hu=(i*67+v*47)%360,c=ab?'hsla('+hu+',100%,74%,':'rgba(255,252,244,';
    g.addColorStop(0,ab?'rgba(255,255,255,'+a+')':c+a+')');g.addColorStop(.45,c+(a*.75)+')');g.addColorStop(1,c+(a*.25)+')');x.fillStyle=g;x.fill()}
  x.restore()}
// 그림판(아틀라스) + 작은 크기들
var mips=null,fmips=null;
function shrink(c){var d=mk(c.width/2,c.height/2),x=d.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(c,0,0,d.width,d.height);return d}
function buildAtlas(){if(!cur)return;var n=cur.pal.length,c=mk(VN*MS,n*MS),x=c.getContext('2d');
  for(var k=0;k<n;k++)for(var v=0;v<VN;v++){x.save();x.translate(v*MS,k*MS);x.scale(MS,MS);drill(x,cur.rgb[k],shape,ab,v);x.restore()}
  mips=[c];for(k=0;k<3;k++)mips.push(shrink(mips[k]));
  c=mk(HN*MS,MS);x=c.getContext('2d');for(v=0;v<HN;v++){x.save();x.translate(v*MS,0);x.scale(MS,MS);flash(x,shape,ab,v);x.restore()}
  fmips=[c];for(k=0;k<3;k++)fmips.push(shrink(fmips[k]))}
function mip(p){var l=0;while(l<3&&(MS>>(l+1))>=p*.98)l++;return l}
function vari(i){return cur.rolled[i]?VN-1:(hash(i)*(VN-1))|0}
function stone(x,k,v,dx,dy,dw,dh){var l=mip(Math.max(dw,dh)),s=MS>>l;x.drawImage(mips[l],v*s,k*s,s,s,dx,dy,dw,dh)}
function fstone(x,i,dx,dy,dw,dh){var l=mip(Math.max(dw,dh)),s=MS>>l;x.drawImage(fmips[l],((hash(i*3+11)*HN)|0)*s,0,s,s,dx,dy,dw,dh)}
var stars=['255,255,255','255,170,225','150,230,255','255,238,150','205,180,255'].map(function(c){var q=mk(64,64),x=q.getContext('2d');x.translate(32,32);x.globalCompositeOperation='lighter';
  var g=x.createRadialGradient(0,0,0,0,0,15);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba('+c+',.75)');g.addColorStop(1,'rgba('+c+',0)');x.fillStyle=g;x.fillRect(-32,-32,64,64);
  [[31,2.2,0],[20,1.5,.785]].forEach(function(a){for(var i=0;i<4;i++){x.save();x.rotate(a[2]+i*Math.PI/2);var l=x.createLinearGradient(0,0,a[0],0);l.addColorStop(0,'rgba(255,255,255,'+(a[2]?.6:1)+')');l.addColorStop(1,'rgba('+c+',0)');x.fillStyle=l;x.beginPath();x.moveTo(0,-a[1]);x.lineTo(a[0],0);x.lineTo(0,a[1]);x.fill();x.restore()}});return q});
/* ---------- 상태 ---------- */
var DS=[],cur=null,sel=0,shape=store.shape===0?0:1,ab=!!store.ab,tool='pen';
var cv=$('cv'),cx=cv.getContext('2d'),A=mk(1,1),B=mk(1,1),ax,bx,SP=mk(1,1),sx,W=0,H=0,s=10,ox=0,oy=0,dirty=true,cheap=false,cheapT=0,av={s:0,ox:0,oy:0};
var anims=[],fx=[],rings=null,pen={x:0,y:0,on:0,down:false,hold:0,rot:0},light={x:0,y:0,tx:0,ty:0,t:-9e9},fly=null,tiles=null,tilesKey='';
fetch('art/gems.json').then(function(r){return r.json()}).then(function(j){DS=j.list;DS.forEach(function(d){
  d.rgb=d.pal.map(rgb);d.grid=new Int8Array(d.w*d.h);d.fill=[];for(var y=0;y<d.h;y++)for(var c=0;c<d.w;c++){var k=d.rows[y].charCodeAt(c)-65;if(k<0||k>25)k=-1;d.grid[y*d.w+c]=k;if(k>=0)d.fill.push(y*d.w+c)}
  var p=store.p[d.id]||{};d.placed=unpack(d,p.b);d.rolled=unpack(d,p.r);d.done=!!p.d;recount(d)});
  gallery();var q=/[?&]d=(\w+)/.exec(location.search);if(q){var d=DS.find(function(z){return z.id===q[1]});if(d)openD(d)}});
function recount(d){d.left=d.pal.map(function(){return 0});d.tot=d.pal.map(function(){return 0});d.fill.forEach(function(i){d.tot[d.grid[i]]++;if(!d.placed[i])d.left[d.grid[i]]++});d.rem=d.left.reduce(function(a,b){return a+b},0)}
/* ---------- 도안 고르기 ---------- */
function gallery(){cur&&saveNow();$('pick').hidden=false;$('play').hidden=true;$('done').hidden=true;stop();
  var L=$('list');L.innerHTML='';DS.forEach(function(d){var b=document.createElement('button');b.className='card';var c=mk(320,320);b.appendChild(c);
    var pc=Math.floor((d.fill.length-d.rem)/d.fill.length*100);b.insertAdjacentHTML('beforeend','<b>'+d.name+'</b><div class="mini"><i style="width:'+pc+'%"></i></div><span dir="ltr">'+(d.fill.length-d.rem)+' / '+d.fill.length+'</span>');
    b.setAttribute('aria-label',(window.I18N?I18N.t(d.name):d.name)+' '+pc+'%');b.onclick=function(){snd();d.done?(cur=d,openD(d),showDone()):openD(d)};L.appendChild(b);thumb(c,d)})}
function thumb(c,d){var x=c.getContext('2d'),n=Math.max(d.w,d.h)+1,u=Math.floor(320/n),X=(320-d.w*u)>>1,Y=(320-d.h*u)>>1;x.fillStyle='#fffdf9';x.fillRect(0,0,320,320);weave(x,320,320,3);
  d.fill.forEach(function(i){var k=d.grid[i],a=X+i%d.w*u,b=Y+(i/d.w|0)*u,q=d.rgb[k];
    if(!d.placed[i]){x.fillStyle=css(mix(q,[255,255,255],.60));x.fillRect(a,b,u-.6,u-.6);return}
    var r=u/2,cx2=a+r,cy2=b+r;if(shape){x.fillStyle='#c9962f';x.beginPath();x.arc(cx2,cy2,r*.98,0,7);x.fill()}
    var g=x.createLinearGradient(a,b,a+u,b+u);g.addColorStop(0,css(mix(q,[255,255,255],.55)));g.addColorStop(.5,css(q));g.addColorStop(1,css(mix(q,[20,6,30],.45)));x.fillStyle=g;
    if(shape){x.beginPath();x.arc(cx2,cy2,r*.82,0,7);x.fill()}else x.fillRect(a+.3,b+.3,u-.6,u-.6);
    if(hash(i)>.86){x.fillStyle='#fff';x.fillRect(cx2-r*.45,cy2-r*.45,Math.max(1.5,r*.4),Math.max(1.5,r*.4))}})}
var FAB='#fffdfb',fabG=null; // 12/5 "배경 화이트": 판·책상 모두 흰색
function fabric(x,X,Y,w,h){var g=x.createLinearGradient(X,Y,X+w,Y+h);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#fbf6f8');return g}
function goldFrame(x,X,Y,w,h,lw){var g=x.createLinearGradient(X,Y,X+w,Y+h);g.addColorStop(0,'#fff1b8');g.addColorStop(.3,'#d6a640');g.addColorStop(.6,'#f6dc84');g.addColorStop(1,'#8a6218');x.strokeStyle=g;x.lineWidth=lw;x.strokeRect(X+lw/2,Y+lw/2,w-lw,h-lw)}
function weave(x,w,h,u){x.save();x.globalAlpha=.05;x.fillStyle='#7a5a60';for(var y=0;y<h;y+=u)x.fillRect(0,y,w,1);for(var q=0;q<w;q+=u)x.fillRect(q,0,1,h);x.restore()}
/* ---------- 판 열기 ---------- */
function openD(d){cur=d;var p=store.p[d.id]||{};sel=p.c||0;if(!d.left[sel]){var k=nextColor(sel);if(k>=0)sel=k}
  $('pick').hidden=true;$('done').hidden=true;$('play').hidden=false;$('name').textContent=d.name;tool=d.rem?'pen':'roller';anims=[];fx=[];rings=null;pen.on=0;
  buildAtlas();buildTray();ui();resize();fit();start()}
function ui(){document.querySelectorAll('[data-tool]').forEach(function(b){b.classList.toggle('on',b.dataset.tool===tool);b.setAttribute('aria-pressed',b.dataset.tool===tool)});
  $('shape').textContent=shape?'동글':'네모';$('ab').classList.toggle('on',ab);document.querySelectorAll('[data-mute]').forEach(function(b){b.textContent=muted()?'소리 끔':'소리';b.classList.toggle('on',!muted())});prog()}
function prog(){if(!cur)return;var v,n=cur.fill.length;if(cur.rem)v=(n-cur.rem)/n;else{var r=0;cur.fill.forEach(function(i){r+=cur.rolled[i]});v=r/n}
  $('pI').style.width=(v*100)+'%';$('pS').textContent=(cur.rem?'':(window.I18N?I18N.t('롤러'):'롤러')+' ')+(cur.rem?(Math.floor(v*1000)/10):Math.floor(v*100))+'%'}
function buildTray(){var T=$('tray');T.innerHTML='';cur.pots=cur.pal.map(function(c,k){var b=document.createElement('button');b.className='pot';b.innerHTML='<u>'+(k+1)+'</u><em></em>';var q=mk(116,100);b.insertBefore(q,b.firstChild);b.onclick=function(){snd();pick(k)};T.appendChild(b);return {b:b,c:q,em:b.querySelector('em'),k:-1}});cur.pots.forEach(function(_,k){pot(k,true)});pots()}
function pot(k,force){var P=cur.pots[k],left=cur.left[k],bk=left?1+Math.ceil(left/cur.tot[k]*9):0;P.em.textContent=left?left:'✓';P.b.classList.toggle('end',!left);P.b.setAttribute('aria-label','#'+(k+1)+' · '+left);
  if(P.bk===bk&&!force)return;P.bk=bk;var x=P.c.getContext('2d');x.clearRect(0,0,116,100);
  // 투명 플라스틱 통
  x.save();x.beginPath();x.moveTo(10,22);x.lineTo(106,22);x.lineTo(98,90);x.quadraticCurveTo(97,96,90,96);x.lineTo(26,96);x.quadraticCurveTo(19,96,18,90);x.closePath();
  x.fillStyle='rgba(120,60,100,.18)';x.save();x.translate(0,3);x.fill();x.restore();var g=x.createLinearGradient(0,20,0,96);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(233,222,240,.95)');x.fillStyle=g;x.fill();x.save();x.clip();
  var n=bk*6,u=19,i;for(i=0;i<n;i++){var row=(i/7)|0,r1=hash(i*7+k*131),r2=hash(i*13+k*57);var px=22+(i%7)*12.0+(r1-.5)*9+(row%2)*4,py=88-row*6.4+(r2-.5)*6;x.save();x.translate(px,py);x.rotate((hash(i*5+k)-.5)*2.6);x.drawImage(mips[1],((r1*VN)|0)*48,k*48,48,48,-u/2,-u/2,u,u);x.restore()}
  if(n){var top=88-((n-1)/7|0)*6.4;x.globalCompositeOperation='lighter';for(i=0;i<Math.min(8,2+bk);i++){var sx2=24+hash(i*29+k*7)*68,sy2=top+hash(i*31+k*3)*(90-top),z=9+hash(i*11+k)*9;x.drawImage(stars[ab?1+(i%4):0],sx2-z/2,sy2-z/2,z,z)}x.globalCompositeOperation='source-over'}
  x.restore();x.lineWidth=2.5;x.strokeStyle='rgba(176,120,158,.85)';x.stroke();
  x.beginPath();x.moveTo(6,20);x.lineTo(110,20);x.lineTo(108,27);x.lineTo(8,27);x.closePath();x.fillStyle='rgba(255,255,255,.88)';x.fill();x.lineWidth=1.6;x.stroke();
  x.fillStyle='rgba(255,255,255,.55)';x.beginPath();x.moveTo(19,32);x.lineTo(27,32);x.lineTo(33,88);x.lineTo(27,88);x.fill();x.fillStyle='rgba(255,255,255,.3)';x.beginPath();x.moveTo(88,32);x.lineTo(93,32);x.lineTo(88,88);x.lineTo(84,88);x.fill();x.restore()}
function pots(){cur.pots.forEach(function(P,k){P.b.classList.toggle('on',k===sel)})}
function pick(k,quiet){sel=k;pots();dirty=true;if(tool!=='pen'&&tool!=='pen3'&&cur.rem){tool='pen';ui()}if(!quiet)tone(1200,.06,.03);var b=cur.pots[k].b,T=$('tray');if(T.scrollWidth>T.clientWidth+4){T.scrollTo({left:b.offsetLeft-T.clientWidth/2+b.offsetWidth/2,behavior:RM?'auto':'smooth'})}else if(T.scrollHeight>T.clientHeight+4)T.scrollTo({top:b.offsetTop-T.offsetTop-T.clientHeight/2+30,behavior:RM?'auto':'smooth'});saveSoon()}
function nextColor(k){for(var i=1;i<=cur.pal.length;i++){var q=(k+i)%cur.pal.length;if(cur.left[q])return q}return -1}
/* ---------- 화면 ---------- */
function resize(){var r=$('stage').getBoundingClientRect();if(r.width<2)return;var w=Math.round(r.width*DPR),h=Math.round(r.height*DPR);if(w===W&&h===H)return;W=w;H=h;[cv,A,B].forEach(function(c){c.width=W;c.height=H});ax=A.getContext('2d');bx=B.getContext('2d');sx=SP.getContext('2d');dirty=true;light.x=light.tx=W*.4;light.y=light.ty=H*.4}
// 화면 좌표는 전부 기기 픽셀
function fitS(){return Math.min(W/(cur.w+2.4),H/(cur.h+2.4))}
function fit(){s=fitS();ox=(W-cur.w*s)/2;oy=(H-cur.h*s)/2;dirty=true}
function clampV(){var mn=fitS()*.75,mx=Math.max(52*DPR,mn);s=Math.min(mx,Math.max(mn,s));var bw=cur.w*s,bh=cur.h*s,mgx=W*.4,mgy=H*.4;ox=Math.min(W-mgx,Math.max(mgx-bw,ox));oy=Math.min(H-mgy,Math.max(mgy-bh,oy))}
function zoomAt(px,py,k){var o=s;s*=k;clampV();var q=s/o;ox=px-(px-ox)*q;oy=py-(py-oy)*q;clampV();moved()}
function moved(){cheap=true;cheapT=performance.now();dirty=true}
function mkTiles(){var p=Math.max(2,Math.ceil(s)),key=cur.id+p+'|'+sel;if(key===tilesKey)return;tilesKey=key;var n=cur.pal.length;tiles=mk(p*2,p*n);var x=tiles.getContext('2d');x.textAlign='center';x.textBaseline='middle';
  for(var k=0;k<n;k++){var c=cur.rgb[k],L=lum(c);
    // 흐린 칸
    x.fillStyle=css(mix(mix(c,[L*255,L*255,L*255],.28),[255,255,255],.62));x.fillRect(0,k*p,p,p);
    x.fillStyle='rgba(120,90,110,.28)';x.fillRect(p-1,k*p,1,p);x.fillRect(0,k*p+p-1,p,1);
    if(p>=11){x.font='700 '+Math.round(p*(k>8?.44:.52))+'px Galmuri11,sans-serif';x.fillStyle=css(mix(c,[70,35,60],.62),.62);x.fillText(k+1,p/2,k*p+p*.54)}
    // 고른 색 칸
    x.fillStyle=css(mix(c,[255,255,255],.22));x.fillRect(p,k*p,p,p);x.fillStyle='rgba(255,255,255,.95)';var e=Math.max(1,p*.07);x.fillRect(p,k*p,p,e);x.fillRect(p,k*p,e,p);x.strokeStyle='rgba(226,40,111,.75)';x.lineWidth=e;x.strokeRect(p+e*1.5,k*p+e*1.5,p-e*3,p-e*3);
    if(p>=11){x.font='700 '+Math.round(p*(k>8?.5:.6))+'px Galmuri11,sans-serif';x.fillStyle=L>.55?'#4a1233':'#fff';x.fillText(k+1,p*1.5,k*p+p*.54)}}}
function px(c){return Math.round(ox+c*s)}function py(r){return Math.round(oy+r*s)}
function isAnim(i){for(var q=0;q<anims.length;q++)if(anims[q].i===i&&anims[q].add)return true;return false}
function cell(i,animSet){var d=cur,c=i%d.w,r=(i/d.w)|0,k=d.grid[i],x0=px(c),y0=py(r),w=px(c+1)-x0,h=py(r+1)-y0,p=Math.max(2,Math.ceil(s));
  if(d.placed[i]&&!(animSet&&animSet.has(i))){ax.fillStyle=fabG||FAB;ax.fillRect(x0,y0,w,h);stone(ax,k,vari(i),x0,y0,w,h);fstone(bx,i,x0,y0,w,h)}
  else ax.drawImage(tiles,k===sel&&cur.rem?p:0,k*p,p,p,x0,y0,w,h)}
function stamp(i){var c=i%cur.w,r=(i/cur.w)|0,x0=px(c),y0=py(r);bx.clearRect(x0,y0,px(c+1)-x0,py(r+1)-y0);var S=null;if(isAnim(i))S=new Set([i]);cell(i,S)}
function redraw(){mkTiles();av={s:s,ox:ox,oy:oy};ax.setTransform(1,0,0,1,0,0);ax.imageSmoothingEnabled=true;ax.imageSmoothingQuality=s>26?'high':'medium';bx.imageSmoothingEnabled=true;
  // 책상
  ax.fillStyle='#ffffff';ax.fillRect(0,0,W,H);var u=Math.round(22*DPR);ax.fillStyle='#fbf7f9';for(var y=0;y<H;y+=u)for(var x=((y/u)&1)*u;x<W;x+=u*2)ax.fillRect(x,y,u,u);
  bx.clearRect(0,0,W,H);
  // 끈끈이 원단
  var m=s*1.15,X=ox-m,Y=oy-m,ww=cur.w*s+m*2,hh=cur.h*s+m*2;ax.save();ax.shadowColor='rgba(120,50,90,.35)';ax.shadowBlur=14*DPR;ax.shadowOffsetY=5*DPR;fabG=fabric(ax,X,Y,ww,hh);ax.fillStyle=fabG;ax.fillRect(X,Y,ww,hh);ax.restore();
  ax.save();ax.beginPath();ax.rect(X,Y,ww,hh);ax.clip();ax.translate(Math.max(0,X),Math.max(0,Y));weave(ax,Math.min(W,ww),Math.min(H,hh),Math.max(3,Math.round(3*DPR)));ax.restore();
  goldFrame(ax,X,Y,ww,hh,Math.max(3*DPR,s*.28));
  var S=new Set();anims.forEach(function(a){if(a.add)S.add(a.i)});
  var c0=Math.max(0,Math.floor(-ox/s)),c1=Math.min(cur.w-1,Math.floor((W-ox)/s)),r0=Math.max(0,Math.floor(-oy/s)),r1=Math.min(cur.h-1,Math.floor((H-oy)/s));
  for(var r=r0;r<=r1;r++)for(var c=c0;c<=c1;c++){var i=r*cur.w+c;if(cur.grid[i]>=0)cell(i,S)}
  dirty=false}
/* ---------- 붙이기 ---------- */
function at(x,y){var c=Math.floor((x-ox)/s),r=Math.floor((y-oy)/s);return c<0||r<0||c>=cur.w||r>=cur.h?-1:r*cur.w+c}
function put(i){if(i<0||cur.grid[i]!==sel||cur.placed[i])return false;cur.placed[i]=1;cur.left[sel]--;cur.rem--;if(stk)stk.l.push(i);
  if(RM){stamp(i)}else{anims.push({i:i,t:performance.now(),add:true,k:sel});stamp(i)}
  tick();if(navigator.vibrate&&!muted())try{navigator.vibrate(6)}catch(e){}
  pot(sel);prog();saveSoon();
  if(!cur.left[sel]){tone(1568,.18,.05,'sine',.02);tone(2093,.25,.05,'sine',.1);var done=sel;cur.fill.forEach(function(q){if(cur.grid[q]===done)fx.push({i:q,t:performance.now()+hash(q)*420,c:0,z:2.2})});
    var n=nextColor(sel);if(n>=0)setTimeout(function(){if(cur&&!cur.left[sel]&&cur.left[n])pick(n,true)},260);
    else{tool='roller';ui();dirty=true;[1047,1319,1568,2093].forEach(function(f,q){tone(f,.3,.05,'sine',.15+q*.09)});fit()}}
  return true}
function unstroke(){if(!stk)return;var L=stk.l;stk=null;if(!L.length||L.length>4)return;L.forEach(function(i){if(!cur.placed[i])return;var k=cur.grid[i];cur.placed[i]=0;cur.left[k]++;cur.rem++;anims=anims.filter(function(a){return a.i!==i});stamp(i);pot(k)});if(tool==='roller'&&cur.rem){tool='pen';ui()}prog();saveSoon();dirty=true}
function brush(i,first){if(i<0)return;if(tool==='pen3'){var c=i%cur.w;[-1,0,1].forEach(function(d){if(c+d>=0&&c+d<cur.w)put(i+d)});return}
  if(tool==='pen'){if(!put(i)&&first&&cur.grid[i]>=0&&!cur.placed[i]){rings={i:i,t:performance.now(),bad:1};noise(.06,.10,700)}return}
  if(tool==='tweezer'&&cur.placed[i]&&first!==null){cur.placed[i]=0;cur.rolled[i]=0;cur.done=false;var k=cur.grid[i];cur.left[k]++;cur.rem++;anims=anims.filter(function(a){return a.i!==i});anims.push({i:i,t:performance.now(),add:false,k:k});stamp(i);pot(k);prog();tone(900,.06,.04);saveSoon()}}
/* 12/5 "스쳐가도 채워지면": 펜으로 문지르면 손가락 폭 안의 같은 색 칸을 다 붙여요 */
function sweep(x,y){var R=Math.min(s*4,Math.max(s*.8,13*DPR)),R2=R*R,c0=Math.max(0,Math.floor((x-R-ox)/s)),c1=Math.min(cur.w-1,Math.floor((x+R-ox)/s)),r0=Math.max(0,Math.floor((y-R-oy)/s)),r1=Math.min(cur.h-1,Math.floor((y+R-oy)/s));
  for(var r=r0;r<=r1;r++)for(var c=c0;c<=c1;c++){var dx=ox+(c+.5)*s-x,dy=oy+(r+.5)*s-y;if(dx*dx+dy*dy<=R2)put(r*cur.w+c)}}
function roll(x,y){var rw=64*DPR,rh=20*DPR,n=0,now=performance.now(),c0=Math.floor((x-rw-ox)/s),c1=Math.floor((x+rw-ox)/s),r0=Math.floor((y-rh-oy)/s),r1=Math.floor((y+rh-oy)/s);
  for(var r=Math.max(0,r0);r<=Math.min(cur.h-1,r1);r++)for(var c=Math.max(0,c0);c<=Math.min(cur.w-1,c1);c++){var i=r*cur.w+c;if(cur.placed[i]&&cur.grid[i]>=0){if(!cur.rolled[i]){cur.rolled[i]=1;n++;stamp(i);fx.push({i:i,t:now+hash(i)*120,c:ab?1+(hash(i*5)*4|0):0,z:1.9+hash(i)})}else if(hash(i+(now/60|0))>.985)fx.push({i:i,t:now,c:ab?2:0,z:1.6})}}
  if(n){noise(.05,.05,1800);prog();saveSoon();if(!cur.rem&&!cur.done){var t=0;cur.fill.forEach(function(q){t+=cur.rolled[q]});if(t>=cur.fill.length*.94){cur.fill.forEach(function(q){cur.rolled[q]=1;if(hash(q)>.5)fx.push({i:q,t:now+((q%cur.w)+(q/cur.w|0))*9,c:ab?1+(hash(q)*4|0):0,z:3})});cur.done=true;dirty=true;prog();saveNow();[1047,1319,1568,2093,2637].forEach(function(f,q){tone(f,.5,.06,'sine',q*.1)});setTimeout(function(){if(cur&&cur.done&&!$('play').hidden)showDone()},RM?300:1500)}}}}
/* ---------- 손가락 ---------- */
var P=new Map(),g0=null,mode=null,last=null,pend=null,stk=null;
function pos(e){var r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height}}
cv.addEventListener('pointerdown',function(e){e.preventDefault();snd();try{cv.setPointerCapture(e.pointerId)}catch(_){}var q=pos(e);P.set(e.pointerId,q);fly=null;
  if(P.size===1){mode=null;stk=null;clearTimeout(pend&&pend.h);var b=q;pend={q:q,h:setTimeout(function(){pend&&begin(b)},70)};lit(q);pen.x=q.x;pen.y=q.y}
  else{if(pend){clearTimeout(pend.h);pend=null}if(stk&&performance.now()-stk.t<260)unstroke();stk=null;mode='pinch';pen.down=false;pen.on=Math.min(pen.on,.3);g0=gest()}});
function begin(q){pend=null;var i=at(q.x,q.y),m=s*1.2,inS=q.x>ox-m&&q.y>oy-m&&q.x<ox+cur.w*s+m&&q.y<oy+cur.h*s+m;last=q;
  if(tool==='hand'||!inS&&tool!=='roller'){mode='pan';return}
  mode=tool==='roller'?'roll':'draw';stk=mode==='draw'&&tool!=='tweezer'?{t:performance.now(),l:[]}:null;pen.down=true;pen.on=1;pen.x=q.x;pen.y=q.y;if(mode==='roll')roll(q.x,q.y);else brush(i,true)}
function gest(){var a=Array.from(P.values());return {x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)||1}}
cv.addEventListener('pointermove',function(e){var q=pos(e);if(!P.has(e.pointerId)){if(e.pointerType==='mouse')lit(q);return}P.set(e.pointerId,q);
  if(mode==='pinch'){if(P.size<2)return;var g=gest();ox+=g.x-g0.x;oy+=g.y-g0.y;zoomAt(g.x,g.y,g.d/g0.d);g0=g;return}
  lit(q);if(pend){if(Math.hypot(q.x-pend.q.x,q.y-pend.q.y)>5*DPR){clearTimeout(pend.h);begin(pend.q)}else return}
  if(mode==='pan'){ox+=q.x-last.x;oy+=q.y-last.y;clampV();moved();last=q;return}
  if(mode==='draw'||mode==='roll'){var n=Math.max(1,Math.ceil(Math.hypot(q.x-last.x,q.y-last.y)/(mode==='roll'?14*DPR:s*.45)));if(n>400)n=400;for(var k=1;k<=n;k++){var X=last.x+(q.x-last.x)*k/n,Y=last.y+(q.y-last.y)*k/n;if(mode==='roll')roll(X,Y);else if(tool==='pen')sweep(X,Y);else brush(at(X,Y),false)}pen.rot+=q.y-last.y;pen.x=q.x;pen.y=q.y;last=q}});
function up(e){if(!P.has(e.pointerId))return;P.delete(e.pointerId);if(!P.size)stk=null;if(pend){clearTimeout(pend.h);var q=pend.q;if(e.type==='pointerup')begin(q);pend=null}pen.down=false;if(mode!=='pinch'||!P.size)mode=P.size?mode:null}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',function(e){e.preventDefault();var q=pos(e);zoomAt(q.x,q.y,Math.exp(-e.deltaY*.0016))},{passive:false});
['touchstart','touchmove','gesturestart'].forEach(function(n){$('stage').addEventListener(n,function(e){e.preventDefault()},{passive:false})});
function lit(q){light.tx=q.x;light.ty=q.y;light.t=performance.now()}
/* ---------- 버튼 ---------- */
document.querySelectorAll('[data-tool]').forEach(function(b){b.onclick=function(){tool=b.dataset.tool;pen.on=0;ui();tone(1000,.05,.025)}});
$('back').onclick=gallery;$('dback').onclick=gallery;
$('shape').onclick=function(){shape=shape?0:1;store.shape=shape;again2()};$('ab').onclick=function(){ab=!ab;store.ab=ab?1:0;again2()};
function again2(){buildAtlas();cur.pots.forEach(function(_,k){pot(k,true)});dirty=true;ui();saveSoon();tone(1400,.06,.03)}
function slMusic(on){try{parent!==window&&typeof parent.slimeGameMusic==='function'&&parent.slimeGameMusic(on)}catch(e){}}addEventListener('pagehide',function(){slMusic(true)});slMusic(!muted());document.querySelectorAll('[data-mute]').forEach(function(b){b.onclick=function(){if(muted()){appMute=false;store.mute=0}else store.mute=1;slMusic(!muted());ui();saveSoon();if(!cur)try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}}});ui();
$('find').onclick=function(){if(!cur.rem)return;if(!cur.left[sel]){var n=nextColor(sel);if(n>=0)pick(n,true)}var best=-1,bd=1e9,mx=(W/2-ox)/s,my=(H/2-oy)/s;cur.fill.forEach(function(i){if(cur.grid[i]!==sel||cur.placed[i])return;var d=Math.hypot(i%cur.w+.5-mx,(i/cur.w|0)+.5-my);if(d<bd){bd=d;best=i}});if(best<0)return;
  var ts=Math.max(s,20*DPR),tx=W/2-(best%cur.w+.5)*ts,ty=H/2-((best/cur.w|0)+.5)*ts;rings={i:best,t:performance.now()+(RM?0:340)};tone(1760,.12,.04);
  if(RM){s=ts;ox=tx;oy=ty;clampV();dirty=true}else fly={t:performance.now(),a:[s,ox,oy],b:[ts,tx,ty]}};
/* ---------- 그리기 순환 ---------- */
var raf=0,penImg=null,fT=0,frames=0,fps=0;
function start(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function stop(){cancelAnimationFrame(raf);raf=0}
document.addEventListener('visibilitychange',function(){if(document.hidden){saveNow();stop()}else if(cur&&$('pick').hidden)start()});addEventListener('pagehide',saveNow);
addEventListener('resize',function(){DPR=Math.min(2.5,Math.max(1,window.devicePixelRatio||1));if(!cur||$('play').hidden)return;var cxs=cur&&W?[(W/2-ox)/s,(H/2-oy)/s,s/fitS()]:null;resize();if(cxs){s=fitS()*cxs[2];ox=W/2-cxs[0]*s;oy=H/2-cxs[1]*s;clampV()}dirty=true});
function frame(t){raf=requestAnimationFrame(frame);if(!$('done').hidden){drawDone(t);return}if($('play').hidden)return;
  if(fly){var u=Math.min(1,(t-fly.t)/340);u=Math.max(0,u);var e=1-Math.pow(1-u,3);s=fly.a[0]*Math.pow(fly.b[0]/fly.a[0],e);var cxx=function(v){return ((W/2-v[1])/v[0])},cyy=function(v){return ((H/2-v[2])/v[0])};var qx=cxx(fly.a)+(cxx(fly.b)-cxx(fly.a))*e,qy=cyy(fly.a)+(cyy(fly.b)-cyy(fly.a))*e;ox=W/2-qx*s;oy=H/2-qy*s;moved();if(u>=1)fly=null}
  // 확대 중에는 만들어 둔 그림을 늘려 쓰고, 멈추면 다시 그린다
  if(dirty&&(!cheap||t-cheapT>70||t-fT>150)){redraw();fT=t;cheap=false}
  cx.setTransform(1,0,0,1,0,0);
  if(dirty&&cheap){var z=s/av.s;cx.fillStyle='#ffdfeb';cx.fillRect(0,0,W,H);cx.drawImage(A,ox-av.ox*z,oy-av.oy*z,W*z,H*z)}else cx.drawImage(A,0,0);
  // 빛
  if(!RM&&t-light.t>1600){light.tx=ox+cur.w*s*(.5+.42*Math.sin(t*.00052));light.ty=oy+cur.h*s*(.5+.40*Math.sin(t*.00037+1.3))}
  light.x+=(light.tx-light.x)*.14;light.y+=(light.ty-light.y)*.14;
  if(!(dirty&&cheap)){spot(light.x,light.y,Math.max(110*DPR,Math.min(W,H)*.40));glints(t)}
  cx.globalCompositeOperation='source-over';
  // 붙는 동작
  var keep=[];for(var q=0;q<anims.length;q++){var a=anims[q],dt=(t-a.t)/(a.add?210:320),c=a.i%cur.w,r=(a.i/cur.w)|0,x0=ox+c*s,y0=oy+r*s;if(dt<0)dt=0;
    if(dt>=1){a.end=1;continue}keep.push(a);
    if(a.add){var k1=dt<.5?1.55-1.10*dt:(dt<.72?.90:.90+.10*(dt-.72)/.28);if(dt<.5)k1=1.55-dt*1.3;var lift=dt<.5?(1-dt*2)*s*.55:0;
      cx.globalAlpha=.28;cx.fillStyle='#3a1030';if(dt<.5){cx.beginPath();cx.ellipse(x0+s*.55,y0+s*.62,s*.42,s*.36,0,0,7);cx.fill()}cx.globalAlpha=1;
      stone(cx,a.k,vari(a.i),x0+s*(1-k1)/2,y0+s*(1-k1)/2-lift,s*k1,s*k1);
      if(dt>.45){var f=Math.sin((dt-.45)/.55*Math.PI),z2=s*2.1*f;cx.globalCompositeOperation='lighter';cx.globalAlpha=f;cx.drawImage(stars[ab?1+(hash(a.i)*4|0):0],x0+s*.32-z2/2,y0+s*.30-z2/2,z2,z2);cx.globalAlpha=1;cx.globalCompositeOperation='source-over'}}
    else{cx.globalAlpha=1-dt;stone(cx,a.k,0,x0-s*.1*dt,y0-s*1.6*dt,s*(1+.3*dt),s*(1+.3*dt));cx.globalAlpha=1}}
  if(keep.length!==anims.length){var fin=anims.filter(function(a){return a.end&&a.add});anims=keep;if(!dirty)fin.forEach(function(a){stamp(a.i)})}
  // 반짝
  if(fx.length){cx.globalCompositeOperation='lighter';fx=fx.filter(function(f){var d=(t-f.t)/420;if(d<0)return true;if(d>1)return false;var m=Math.sin(d*Math.PI),z3=s*f.z*m,xx=ox+(f.i%cur.w+.38)*s,yy=oy+((f.i/cur.w|0)+.36)*s;cx.globalAlpha=m;cx.drawImage(stars[f.c],xx-z3/2,yy-z3/2,z3,z3);return true});cx.globalAlpha=1;cx.globalCompositeOperation='source-over'}
  if(rings){var rd=(t-rings.t)/(rings.bad?260:1500);if(rd>1)rings=null;else if(rd>=0){var rx=ox+(rings.i%cur.w+.5)*s,ry=oy+((rings.i/cur.w|0)+.5)*s;
    if(rings.bad){var sh=Math.sin(rd*18)*s*.12*(1-rd);cx.globalAlpha=1-rd;cx.strokeStyle='#8a2d55';cx.lineWidth=Math.max(2,s*.1);cx.strokeRect(rx-s/2+sh,ry-s/2,s,s);cx.globalAlpha=1}
    else for(var w=0;w<2;w++){var ww=((rd*3+w*.5)%1);cx.globalAlpha=1-ww;cx.strokeStyle=w?'#fff':'#e2286f';cx.lineWidth=3*DPR;cx.beginPath();cx.arc(rx,ry,s*(.7+ww*1.6),0,7);cx.stroke()}cx.globalAlpha=1}}
  if(!pen.down)pen.on=Math.max(0,pen.on-.045);if(pen.on>0){cx.globalAlpha=Math.min(1,pen.on*1.6);tool==='roller'?drawRoller():drawPen();cx.globalAlpha=1}
  frames++;
}
function spot(lx,ly,R){var x0=Math.max(0,Math.floor(lx-R)),y0=Math.max(0,Math.floor(ly-R)),x1=Math.min(W,Math.ceil(lx+R)),y1=Math.min(H,Math.ceil(ly+R)),w=x1-x0,h=y1-y0;if(w<2||h<2)return;if(SP.width<w||SP.height<h){SP.width=Math.max(w,SP.width);SP.height=Math.max(h,SP.height);sx=SP.getContext('2d')}
  sx.globalCompositeOperation='copy';sx.drawImage(B,x0,y0,w,h,0,0,w,h);sx.globalCompositeOperation='destination-in';var g=sx.createRadialGradient(lx-x0,ly-y0,0,lx-x0,ly-y0,R);g.addColorStop(0,'rgba(0,0,0,.85)');g.addColorStop(.35,'rgba(0,0,0,.5)');g.addColorStop(1,'rgba(0,0,0,0)');sx.fillStyle=g;sx.fillRect(0,0,w,h);
  cx.globalCompositeOperation='lighter';cx.drawImage(SP,0,0,w,h,x0,y0,w,h)}
function glints(t){var d=cur,F=d.fill,n=F.length,lxx=light.x/DPR*.021,lyy=light.y/DPR*.017,tm=RM?0:t*.0011;cx.globalCompositeOperation='lighter';
  for(var q=0;q<n;q++){var i=F[q];if(!d.placed[i])continue;var x=ox+(i%d.w+.36)*s,y=oy+((i/d.w|0)+.34)*s;if(x<0||y<0||x>W||y>H)continue;var h=hash(i*7+3),v=Math.sin(h*6283+tm*(1+h)+lxx*(1+hash(i)*2)+lyy);if(v<.988)continue;var m=(v-.988)/.012,z=s*(1.2+hash(i*11)*1.3)*m;if(z<3)continue;cx.globalAlpha=m*.95;cx.drawImage(stars[ab?1+(h*4|0):0],x-z/2,y-z/2,z,z)}cx.globalAlpha=1}
function drawPen(){if(!penImg){penImg=mk(120,360);var x=penImg.getContext('2d');var m=function(y0,y1,w0,w1,st){var g=x.createLinearGradient(60-w1,0,60+w1,0);st.forEach(function(q){g.addColorStop(q[0],q[1])});x.fillStyle=g;x.beginPath();x.moveTo(60-w0,y0);x.lineTo(60+w0,y0);x.lineTo(60+w1,y1);x.lineTo(60-w1,y1);x.closePath();x.fill()};
    // 왁스 + 금속 촉 + 분홍 투명 몸통
    m(340,352,9,6,[[0,'#d8587f'],[.4,'#ffa9c4'],[1,'#b93c66']]);
    m(292,342,18,9,[[0,'#8f8a9b'],[.25,'#fff'],[.5,'#c4bfd0'],[.75,'#f6f3fb'],[1,'#7d788c']]);
    m(270,292,25,18,[[0,'#b8a6b6'],[.3,'#fff'],[.6,'#d7cbd8'],[1,'#94839a']]);
    m(40,270,28,25,[[0,'rgba(226,86,142,.92)'],[.18,'rgba(255,190,216,.95)'],[.3,'rgba(255,245,250,.98)'],[.42,'rgba(255,164,200,.92)'],[.75,'rgba(238,106,158,.92)'],[1,'rgba(184,52,108,.95)']]);
    for(var k=0;k<5;k++){x.fillStyle='rgba(170,40,96,.35)';x.fillRect(34,214+k*10,52,3);x.fillStyle='rgba(255,255,255,.45)';x.fillRect(34,217+k*10,52,2)}
    m(14,40,20,28,[[0,'#f3a6c5'],[.3,'#fff3f8'],[1,'#c04d82']])}
  var L=150*DPR,w=L/3;cx.save();cx.translate(pen.x,pen.y);cx.rotate(.62);var lift=anims.length?Math.max(0,1-(performance.now()-anims[anims.length-1].t)/160)*5*DPR:0;cx.translate(0,-lift);
  cx.save();cx.globalAlpha*=.16;cx.translate(10*DPR,12*DPR);cx.fillStyle='#5a1a40';cx.fillRect(-w*.2,-L*.92,w*.4,L*.9);cx.restore();
  cx.drawImage(penImg,-w/2,-L*.975,w,L);cx.restore();
  if(tool!=='tweezer'&&cur.left[sel]){var u=Math.max(11*DPR,Math.min(s*.8,20*DPR));cx.save();cx.translate(pen.x,pen.y-lift);cx.rotate(.2);stone(cx,sel,0,-u/2,-u/2,u,u);cx.restore()}}
function drawRoller(){var w=128*DPR,h=40*DPR,x=pen.x-w/2,y=pen.y-h/2;cx.save();cx.fillStyle='rgba(90,26,64,.25)';cx.beginPath();cx.roundRect(x+3*DPR,y+8*DPR,w,h,9*DPR);cx.fill();
  // 손잡이
  var g=cx.createLinearGradient(pen.x-9*DPR,0,pen.x+9*DPR,0);g.addColorStop(0,'#e0719d');g.addColorStop(.35,'#fff0f6');g.addColorStop(1,'#bf4a7c');cx.strokeStyle='#b9a9bd';cx.lineWidth=5*DPR;cx.lineJoin='round';cx.beginPath();cx.moveTo(x-5*DPR,pen.y);cx.lineTo(x-5*DPR,y+h+16*DPR);cx.lineTo(x+w+5*DPR,y+h+16*DPR);cx.lineTo(x+w+5*DPR,pen.y);cx.stroke();cx.strokeStyle='rgba(255,255,255,.7)';cx.lineWidth=1.6*DPR;cx.stroke();
  cx.fillStyle=g;cx.beginPath();cx.roundRect(pen.x-10*DPR,y+h+16*DPR,20*DPR,66*DPR,9*DPR);cx.fill();
  g=cx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#c65c8c');g.addColorStop(.2,'#ffc0d8');g.addColorStop(.34,'#fff6fa');g.addColorStop(.5,'#ff9fc3');g.addColorStop(.8,'#e26b9d');g.addColorStop(1,'#a83c70');cx.fillStyle=g;cx.beginPath();cx.roundRect(x,y,w,h,9*DPR);cx.fill();
  cx.save();cx.clip();cx.fillStyle='rgba(255,255,255,.20)';for(var k=-1;k<4;k++){var ph=(((pen.rot/(h*1.2)+k*.33)%1)+1)%1,yy=y+h*(.5-.5*Math.cos(ph*Math.PI));cx.fillRect(x,yy,w,h*.06*Math.sin(ph*Math.PI))}cx.restore();
  cx.strokeStyle='rgba(140,40,90,.6)';cx.lineWidth=1.4*DPR;cx.beginPath();cx.roundRect(x,y,w,h,9*DPR);cx.stroke();cx.restore()}
/* ---------- 완성: 액자 ---------- */
var dc=$('dc'),dx=dc.getContext('2d'),DA=null,DB=null,dk=null;
function board(u,pad){var m=Math.round(u*(pad==null?2:pad)),a=mk(cur.w*u+m*2,cur.h*u+m*2),b=mk(a.width,a.height),x=a.getContext('2d'),y=b.getContext('2d');x.fillStyle=fabric(x,0,0,a.width,a.height);x.fillRect(0,0,a.width,a.height);weave(x,a.width,a.height,4);
  cur.fill.forEach(function(i){var X=m+i%cur.w*u,Y=m+(i/cur.w|0)*u;stone(x,cur.grid[i],VN-1,X,Y,u,u);fstone(y,i,X,Y,u,u)});return [a,b,m,u]}
function showDone(){$('done').hidden=false;$('play').hidden=true;$('pick').hidden=true;dk=null;$('again').textContent='다시';$('again').dataset.armed='';start()}
function frameArt(x,X,Y,w,h,f){ // 분홍 나무 액자 + 흰 매트
  x.save();x.shadowColor='rgba(110,40,80,.45)';x.shadowBlur=f*.9;x.shadowOffsetY=f*.45;x.fillStyle='#d9799f';x.fillRect(X-f,Y-f,w+f*2,h+f*2);x.restore();
  var S=[[[X-f,Y-f],[X+w+f,Y-f],[X+w,Y],[X,Y],'#ffd3e3','#f29abf'],[[X-f,Y-f],[X,Y],[X,Y+h],[X-f,Y+h+f],'#ffc3d9','#ec8db4'],[[X+w+f,Y-f],[X+w+f,Y+h+f],[X+w,Y+h],[X+w,Y],'#e98bb2','#c9608f'],[[X-f,Y+h+f],[X,Y+h],[X+w,Y+h],[X+w+f,Y+h+f],'#dd7aa5','#b94f80']];
  S.forEach(function(q,n){var vert=n===1||n===2,g=vert?x.createLinearGradient(n===1?X-f:X+w,0,n===1?X:X+w+f,0):x.createLinearGradient(0,n?Y+h:Y-f,0,n?Y+h+f:Y);g.addColorStop(0,q[4]);g.addColorStop(.35,n===0||n===1?'#fff2f8':q[4]);g.addColorStop(.55,q[5]);g.addColorStop(1,q[4]);x.fillStyle=g;x.beginPath();x.moveTo(q[0][0],q[0][1]);for(var i=1;i<4;i++)x.lineTo(q[i][0],q[i][1]);x.closePath();x.fill();x.strokeStyle='rgba(120,40,85,.35)';x.lineWidth=Math.max(1,f*.03);x.stroke()});
  x.strokeStyle='#ffe9b8';x.lineWidth=f*.12;x.strokeRect(X-f*.12,Y-f*.12,w+f*.24,h+f*.24);x.strokeStyle='rgba(150,100,40,.5)';x.lineWidth=Math.max(1,f*.03);x.strokeRect(X-f*.19,Y-f*.19,w+f*.38,h+f*.38)}
function inner(x,X,Y,w,h,f){var g=x.createLinearGradient(0,Y,0,Y+f*.6);g.addColorStop(0,'rgba(80,20,60,.35)');g.addColorStop(1,'rgba(80,20,60,0)');x.fillStyle=g;x.fillRect(X,Y,w,f*.6);g=x.createLinearGradient(X,0,X+f*.5,0);g.addColorStop(0,'rgba(80,20,60,.28)');g.addColorStop(1,'rgba(80,20,60,0)');x.fillStyle=g;x.fillRect(X,Y,f*.5,h)}
function drawDone(t){var r=dc.getBoundingClientRect(),w=Math.round(r.width*DPR),h=Math.round(r.height*DPR);if(w<4||h<4)return;if(dc.width!==w||dc.height!==h||!dk){dc.width=w;dc.height=h;var f=Math.min(w,h)*.055,u=Math.max(3,Math.floor(Math.min((w-f*4)/(cur.w+4),(h-f*4)/(cur.h+4))));var b=board(u);DA=b[0];DB=b[1];dk={t:t,X:Math.round((w-DA.width)/2),Y:Math.round((h-DA.height)/2),f:f,u:u,m:b[2]};
    dk.bg=mk(w,h);var x=dk.bg.getContext('2d');x.fillStyle='#ffffff';x.fillRect(0,0,w,h);var q=Math.round(26*DPR);x.fillStyle='#fbf7f9';for(var yy=0;yy<h;yy+=q)for(var xx=((yy/q)&1)*q;xx<w;xx+=q*2)x.fillRect(xx,yy,q,q);frameArt(x,dk.X,dk.Y,DA.width,DA.height,f);x.drawImage(DA,dk.X,dk.Y);inner(x,dk.X,dk.Y,DA.width,DA.height,f);
    dk.sp=mk(DA.width,DA.height)}
  dx.globalCompositeOperation='source-over';dx.globalAlpha=1;dx.drawImage(dk.bg,0,0);
  var el=t-dk.t,ph=RM?.45:((el/2600)%1.6),sp=dk.sp.getContext('2d'),bw=dk.sp.width,bh=dk.sp.height,L=bw+bh,c=ph*L;sp.globalCompositeOperation='copy';sp.drawImage(DB,0,0);sp.globalCompositeOperation='destination-in';
  var gx=sp.createLinearGradient(0,0,(bw+bh)/2,(bw+bh)/2),k=Math.min(1,Math.max(0,c/L)),st=function(v){return Math.min(1,Math.max(0,v))};gx.addColorStop(0,'rgba(0,0,0,.12)');gx.addColorStop(st(k-.22),'rgba(0,0,0,.14)');gx.addColorStop(st(k),'rgba(0,0,0,.95)');gx.addColorStop(st(k+.22),'rgba(0,0,0,.14)');sp.fillStyle=gx;sp.fillRect(0,0,bw,bh);
  dx.globalCompositeOperation='lighter';dx.drawImage(dk.sp,dk.X,dk.Y);
  cur.fill.forEach(function(i){var hh=hash(i*7+3),cc=i%cur.w,rr=(i/cur.w)|0,near=1-Math.min(1,Math.abs((cc+rr)/(cur.w+cur.h)-k)/.14),v=RM?(hh>.975?1:0):Math.sin(hh*6283+t*.0016*(1+hh));var th=.992-near*.10;if(v<th)return;var m=RM?1:Math.min(1,(v-th)/.02),z=dk.u*(1.6+hash(i*11)*2.2)*m;dx.globalAlpha=m;dx.drawImage(stars[ab?1+(hh*4|0):0],dk.X+dk.m+(cc+.36)*dk.u-z/2,dk.Y+dk.m+(rr+.34)*dk.u-z/2,z,z)});dx.globalAlpha=1;dx.globalCompositeOperation='source-over'}
function photo(){var u=26,b=board(u),f=64,c=mk(b[0].width+f*2+70,b[0].height+f*2+70),x=c.getContext('2d'),X=f+35,Y=f+30;x.fillStyle='#ffffff';x.fillRect(0,0,c.width,c.height);frameArt(x,X,Y,b[0].width,b[0].height,f);x.drawImage(b[0],X,Y);x.globalCompositeOperation='lighter';x.globalAlpha=.30;x.drawImage(b[1],X,Y);x.globalAlpha=1;cur.fill.forEach(function(i){var h=hash(i*7+3);if(h<.982)return;var z=u*(2+hash(i)*2.2);x.drawImage(stars[ab?1+(hash(i*3)*4|0):0],X+b[2]+(i%cur.w+.36)*u-z/2,Y+b[2]+((i/cur.w|0)+.34)*u-z/2,z,z)});x.globalCompositeOperation='source-over';inner(x,X,Y,b[0].width,b[0].height,f);return c}
$('photo').onclick=function(){var c=photo(),n='gem-'+cur.id+'.png';c.toBlob(function(bl){if(!bl)return;var file=null;try{file=new File([bl],n,{type:'image/png'})}catch(e){}
  CL.share(bl,n).then(function(ok){if(ok)return;var a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href)},4000)})},'image/png')};
$('out').onclick=function(){CL.out()};window.CLback=function(){if(!$('pick').hidden)return false;gallery();return true};
$('look').onclick=function(){$('done').hidden=true;$('play').hidden=false;W=0;resize();fit()};
$('again').onclick=function(){if(!this.dataset.armed){this.dataset.armed='1';this.textContent='한 번 더';return}this.dataset.armed='';cur.placed.fill(0);cur.rolled.fill(0);cur.done=false;recount(cur);sel=0;saveNow();openD(cur)};
if(/[?&]dev/.test(location.search))window.__gem={get cur(){return cur},get v(){return {s:s,ox:ox,oy:oy,W:W,H:H,DPR:DPR,sel:sel,tool:tool,anims:anims.length,frames:frames}},setView:function(a,b,c){s=a;ox=b;oy=c;dirty=true},fill:function(p,only){cur.fill.forEach(function(i){if(hash(i*3)<p&&(only==null||cur.grid[i]===only))cur.placed[i]=1});recount(cur);cur.pots.forEach(function(_,k){pot(k)});if(!cur.rem){tool='roller';ui()}prog();dirty=true},redraw:redraw,done:showDone,photo:photo,xy:function(i){var r=cv.getBoundingClientRect();return [r.left+(ox+(i%cur.w+.5)*s)/DPR,r.top+(oy+((i/cur.w|0)+.5)*s)/DPR]}};
})();
