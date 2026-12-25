// The motif plane is measured in nail widths, so dots remain round at every length.
const motifNames=['물방울','줄무늬','타탄 체크','깅엄','레이스','프렌치','더블 프렌치','하트 프렌치','마블','하트 도트','그라데이션','체커','데이지','호피','시럽 체크'];
const motifDefaults=[
 ['#ef94aa','#fff4dd'],['#f2a5b9','#fff0e3'],['#e7ab94','#94544e','#de7893','#fff3db'],
 ['#fff0e5','#da8b9d'],['#e9abac','#fff7ea'],['#edb6ad','#fff6e7'],['#edbaaf','#6d3840','#fc93ae'],
 ['#eab3a5','#e47e96'],['#f6d9db','#ca8da5','#fff5db','#c89a63'],['#fff0e6','#de8094'],
 ['#fff2e4','#cd627d'],['#fff2dd','#c67b8c'],['#d29aad','#fff7dd','#e9af4f'],['#dfb6a2','#ae7972','#613f48'],['#fff5e7','#b86469']
];
let motifIndex=0,motifScale=1,motifAngle=0,motifInks=motifDefaults[0].slice();
const motifSelection=()=>({id:motifIndex,scale:motifScale,angle:motifAngle,inks:motifInks.slice(),...(motifIndex===14?{crisp:true}:{})});
function validMotif(p){return p&&motifNames[p.id]&&Array.isArray(p.inks)&&p.inks.length>=2&&p.inks.every(c=>/^#[0-9a-f]{6}$/i.test(c))&&p.scale>=.55&&p.scale<=1.8&&Number.isFinite(p.angle);}
function heartPath(c,x,y,r){
 c.beginPath();c.moveTo(x,y+r);c.bezierCurveTo(x-1.8*r,y-r*.23,x-r*.64,y-r*1.52,x,y-r*.46);
 c.bezierCurveTo(x+r*.64,y-r*1.52,x+1.8*r,y-r*.23,x,y+r);c.closePath();
}
// 12/12 아스트라: 시럽 체크는 손톱 너비 단위의 평면에서 돌려 두 축이 직각을 이룬다.
const syrupChecks=new Map();
function syrupCheck(p,aspect){
 const key=[p.inks,p.scale,p.angle,!!p.crisp,Math.round(aspect*100)].join('/');
 if(syrupChecks.has(key))return syrupChecks.get(key);
 const w=256,h=Math.min(640,Math.max(128,Math.round(w*aspect)));
 const tile=surface(w,h),g=tile.getContext('2d'),pixels=g.createImageData(w,h);
 const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const base=channels(p.inks[0]),ink=channels(p.inks[1]);
 const angle=p.angle*Math.PI/180,co=Math.cos(angle),si=Math.sin(angle);
 // 한 주기에 씻겨 나간 굵은 붓질 한 번, 짙은 실 한 올, 옅은 실 한 올.
 const band=new Float32Array(256);
 for(let i=0;i<band.length;i++){
  const x=(i+.5)/256;
  // 12/12 아스트라: 새 체크는 띠 사이를 비우고 픽셀 경계만 매끈하게 한다. 예전 체크는 원래 번짐을 쓴다.
  if(p.crisp){
   const stripe=(left,right)=>Math.max(0,Math.min(1,(x-left)*180,(right-x)*180));
   const broad=.49+.10*Math.cos((x-.355)*12);
   band[i]=broad*stripe(.29,.50)+.49*stripe(.531,.556)+.41*stripe(.586,.610);
   continue;
  }
  const brush=Math.exp(-(((x-.43)/.154)**4))*(.58+.10*Math.cos((x-.43)*28));
  const strand=.26*Math.exp(-(((x-.557)/.018)**2))+.23*Math.exp(-(((x-.641)/.021)**2));
  band[i]=brush+strand;
 }
 const period=t=>Math.floor((t-Math.floor(t))*256);
 for(let j=0;j<h;j++){
  const v=(j+.5)/h-.5;
  for(let i=0;i<w;i++){
   const u=(i+.5)/w-.5;
   const x=(u*co+v*aspect*si)/(.72*p.scale);
   const y=(v*aspect*co-u*si)/(.65*p.scale);
   const vertical=band[period(x+.93)];
   const horizontal=.86*band[period(y+.53)];
   // 12/12 아스트라: 투명 띠가 두 번 포개진 교차점에만 분홍 농도를 더한다.
   const overlap=vertical*horizontal;
   const dye=vertical+horizontal-overlap*(p.crisp?.72:1);
   const o=4*(j*w+i);
   for(let k=0;k<3;k++)pixels.data[o+k]=base[k]+(ink[k]-base[k])*dye;
   pixels.data[o+3]=255;
  }
 }
 g.putImageData(pixels,0,0);
 if(syrupChecks.size>=10)syrupChecks.delete(syrupChecks.keys().next().value);
 syrupChecks.set(key,tile);return tile;
}
// 12/12 아스트라: 프렌치와 테두리는 기존 번호 뒤에 붙이고, 색·각도·크기는 다른 무늬와 같이 저장한다.
const borderSwatches = [
 ['물결 두 줄', ['#fff6e6','#ad1428']],
 ['레이스 세로 띠', ['#b51b2b','#fff9e9','#d98584']],
 ['크림 격자', ['#ad1024','#f2d69c']],
 ['세로 리본 줄', ['#eeeadd','#28416b']],
 ['둥근 배색 프렌치', ['#e0aba0','#841627','#fff2e5']],
 ['체크 프렌치', ['#e1a59e','#e3dec5','#88876a','#f6e8d7']],
 ['사선 물결 프렌치', ['#e6a69e','#fff4e5','#cf9e95']],
 ['레이스 창', ['#e0a79d','#fff5e6','#f8e2d6']],
 ['물결 액자', ['#f4c6bb','#a72337','#fff0dc']],
 ['피크닉 격자', ['#7197ba','#e3b967','#9a2736']],
 ['물결 크림 캡', ['#ae2843','#fff0df','#f8dfbf']],
 ['물결 네 칸', ['#dfa09c','#fff5e6']],
 ['얇은 리본 띠', ['#fff0d9','#e8a79c']],
 ['레이스 가로 띠', ['#dfafa1','#fff4e3']],
 ['진주 배색', ['#c99b98','#fff8ea']],
 ['하트 물결 팁', ['#e2ccba','#7692ad','#debc67']],
 ['우유빛 테두리', ['#f9efdc','#d99994','#fff2e7']],
 ['레이스 체크 캡', ['#efdaa1','#f9ecc7','#fff1d5']],
 ['곡면 겹줄 체크', ['#efe3d3','#853c45']],
 ['레이스 딥 프렌치', ['#c29990','#ede9da','#fbf0dc']],
 ['붓결 깅엄', ['#f5e7d7','#a52c41']],
 ['투톤 교차선', ['#7294ad','#d3b278','#8b1824','#c8b0a5']],
 // 12/12 아스트라: 스캘럽·타탄·고리 레이스는 기존 저장 무늬 뒤의 새 선반 칸이다.
 ['연어빛 점 레이스',['#f4e7e1','#da968b','#fff1e6']],
 ['사선 딸기 스캘럽',['#dc8d83','#f8ece6','#dbafa8']],
 ['진주 스캘럽 팁',['#e18f82','#fff1e9']],
 ['직조 타탄',['#b8ac9c','#406fa3','#e5b94e','#931e30']],
 ['하트 겹물결',['#d5caba','#537ca5','#e2bf67']],
 ['넓은 자수 띠',['#deb5a3','#fff5e7']],
 ['버터 깅엄 고리',['#ecd8a1','#fff8e6','#fffdf0']],
 // 12/12 아스트라: 레이스와 테두리 젤을 따로 얹는 바탕, 손붓 체크와 넓은 딥 프렌치.
 ['누드 창 프렌치',['#b59584','#eee6cd']],
 ['반쪽 버터 체크',['#dfc78b','#fff9ea']],
 ['손붓 겹체크',['#cbbfae','#986b69']],
 ['청색 세로 타탄',['#ae9984','#4c709a','#d0ac59','#8b1724']],
 ['깊은 블루 프렌치',['#bbaba2','#527596','#8da1b5']],
 ['겹하트 프렌치',['#c6c0aa','#5a7a9a','#dbb45e']],
 ['남빛 세 줄',['#d4cec1','#294a65']],
 ['안개빛 살구 테두리',['#dbcdca','#bb867a']],
 ['다섯 고리 세로 레이스',['#aa0b17','#f1e5df','#e0bec1']],
 ['석류 시럽 액자',['#b4988e','#911b29']],
 ['우유 세로 띠',['#a00c12','#e5d9d5']],
 ['파랑 하트 바탕',['#c5bdab','#537597','#e4be66']],
 // 12/12 아스트라: 둥근 석류 테두리와 파란 하트 프렌치를 새 무늬 번호에 둔다.
 ['석류 스캘럽',['#b6988d','#921622']],
 ['하트 골 프렌치',['#c0b9a8','#54739a','#e2c171','#394f75']]
];
for(const [name,inks] of borderSwatches){motifNames.push(name);motifDefaults.push(inks);}

function paintBorderSwatch(c,p,aspect){
 const [base,ink,trim,edge]=p.inks;
 c.fillStyle=base;c.fillRect(-.6,-.6,1.2,1.2);
 c.scale(1,1/aspect);c.rotate(p.angle*Math.PI/180);c.scale(p.scale,p.scale*aspect);
 const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 function seam(fn,color,width){
  c.beginPath();for(let i=0;i<=120;i++){const x=i/60-1;i?c.lineTo(x,fn(x)):c.moveTo(x,fn(x));}
  if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  else{c.lineTo(1,1.6);c.lineTo(-1,1.6);c.closePath();c.fillStyle=color;c.fill();}
 }
 const smile=x=>.19-.75*x*x;
 
 function oval(rx,ry,ripple,color,width){
  c.beginPath();for(let i=0;i<=360;i++){
   const a=i*Math.PI/180,r=1+ripple*Math.cos(16*a);
   const x=rx*r*Math.cos(a),y=ry*r*Math.sin(a);
   i?c.lineTo(x,y):c.moveTo(x,y);
  }
  c.closePath();if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
  else{c.fillStyle=color;c.fill();}
 }
 switch(p.id-15){
 case 41:{
  rect(-1.5,-1.5,3,3,ink);
  // 12/12 아스트라: 안쪽 면의 각 꼭짓점 사이로 붉은 잼이 둥글게 들어온다.
  c.beginPath();c.moveTo(-.210,-.408);
  c.quadraticCurveTo(.005,-.333,.195,-.408);
  c.quadraticCurveTo(.207,-.415,.213,-.404);
  c.quadraticCurveTo(.27,-.324,.372,-.285);
  c.quadraticCurveTo(.382,-.282,.378,-.272);
  c.quadraticCurveTo(.30,-.170,.417,-.084);
  c.quadraticCurveTo(.426,-.077,.420,-.069);
  c.quadraticCurveTo(.338,.012,.443,.114);
  c.quadraticCurveTo(.315,.174,.369,.289);
  c.quadraticCurveTo(.222,.284,.190,.412);
  c.quadraticCurveTo(.062,.364,-.012,.436);
  c.quadraticCurveTo(-.133,.350,-.234,.407);
  c.quadraticCurveTo(-.241,.300,-.394,.280);
  c.quadraticCurveTo(-.314,.160,-.444,.104);
  c.quadraticCurveTo(-.335,.008,-.458,-.075);
  c.quadraticCurveTo(-.327,-.172,-.399,-.272);
  c.quadraticCurveTo(-.404,-.281,-.395,-.285);
  c.quadraticCurveTo(-.269,-.326,-.224,-.405);
  c.quadraticCurveTo(-.219,-.417,-.210,-.408);
  c.closePath();c.fillStyle=base;c.fill();break;}
 case 42:{
  // 12/12 아스트라: 왼쪽 어깨를 높이고 중앙 골과 아래 꼭짓점을 한 하트 윤곽으로 잇는다.
  c.beginPath();c.moveTo(-.54,.17);
  c.bezierCurveTo(-.52,-.06,-.24,-.212,-.06,-.005);
  c.bezierCurveTo(.15,-.140,.32,-.063,.37,.040);
  c.bezierCurveTo(.41,.117,.49,.108,.55,.104);
  c.lineTo(1,1.5);c.lineTo(-1,1.5);c.closePath();c.fillStyle=edge;c.fill();
  c.beginPath();c.moveTo(-.481,.105);
  c.bezierCurveTo(-.482,-.046,-.242,-.190,-.062,.007);
  c.bezierCurveTo(.134,-.120,.287,-.057,.343,.044);
  c.bezierCurveTo(.402,.130,.465,.094,.462,.139);
  c.bezierCurveTo(.438,.241,.195,.393,.006,.467);
  c.bezierCurveTo(-.229,.399,-.452,.227,-.481,.105);
  c.closePath();c.fillStyle=ink;c.fill();
  c.save();c.translate(-.025,.274);c.scale(1,1/aspect);
  heartPath(c,0,0,.116);c.fillStyle=trim;c.fill();c.restore();break;}
 case 39:rect(-.239,-1.5,.478,3,ink);break;
 case 37:{
  for(const sign of [-1,1]){
   for(let j=-3;j<=3;j++){
    c.beginPath();c.ellipse(sign*.29,j*.202,.11,.108,0,0,2*Math.PI);
    c.lineWidth=.033;c.strokeStyle=ink;c.stroke();
   }
  }rect(-.238,-1.5,.476,3,ink);break;}
 case 38:{
  rect(-1.5,-1.5,3,3,ink);oval(.422,.432,.018,base);
  for(const direction of [-1,1]){
   c.beginPath();c.ellipse(0,direction*.485,.245,.105,0,0,Math.PI*2);c.fillStyle=ink;c.fill();
  }break;}
 case 29:{
  rect(-1.5,-1.5,3,3,ink);
  c.beginPath();c.ellipse(0,-.142,.475,.352,0,0,2*Math.PI);c.fillStyle=base;c.fill();break;}
 case 30:{
  c.save();c.beginPath();c.rect(-1,-1,2,1.045);c.clip();
  for(let i=-6;i<=6;i++){
   rect(i*.34-.07,-1,.14,2,ink+'99');rect(-1,i*.145-.028,2,.059,ink+'aa');
  }c.restore();break;}
 case 31:{
  function stripe(x,w,yAxis,alpha){
   c.save();if(yAxis){c.scale(1,1/aspect);c.rotate(Math.PI/2);c.scale(1,aspect);}
   c.translate(x,0);c.transform(1,0,-.024,1,0,0);
   const band=c.createLinearGradient(-w/2,0,w/2,0);
   for(const [t,a] of [[0,0],[.09,.47],[.28,.85],[.72,1],[.94,.63],[1,0]])band.addColorStop(t,ink+Math.round(a*alpha*255).toString(16).padStart(2,'0'));
   rect(-w/2,-1.9,w,3.8,band);c.restore();
  }
  for(let k=-4;k<=4;k++){
   const x=k*.602+.215,y=k*.349-.351;
   stripe(x,.19,false,.93);stripe(x+.122,.049,false,.76);
   seam(u=>y+.028*u+.032*u*u,ink+'55',.088);
   seam(u=>y+.028*u+.032*u*u,ink+'b8',.064);
   seam(u=>y+.063+.044*u+.033*u*u,ink+'b9',.035);
  }break;}
 case 32:{
  rect(-.5,-1.5,.41,3,ink+'8f');
  rect(-.28,-1.5,.109,3,ink);rect(-.09,-1.5,.071,3,ink);
  rect(.045,-1.5,.072,3,trim);
  seam(x=>-.209+.049*x*x,ink+'ba',.052);seam(x=>-.161+.04*x*x,trim,.036);
  seam(x=>.126+.045*x*x,edge,.045);seam(x=>.199+.035*x*x,ink+'cc',.030);break;}
 case 33:{
  const cut=x=>.235-.74*x*x;
  seam(cut,ink);seam(cut,trim,.013);break;}
 case 40:
 case 34:{
  const lobes=x=>.018+.066*Math.cos(x*12)+.11*x*x;
  seam(lobes,ink);if(p.id-15===34)seam(x=>lobes(x)+.084,trim,.031);
  c.save();c.translate(0,.263);c.scale(1,1/aspect);heartPath(c,0,0,.125);c.fillStyle=trim;c.fill();c.restore();break;}
 case 35:{
  for(const x of [-.40,-.032,.32]){
   const g=c.createLinearGradient(x-.088,0,x+.082,0);
   for(const [f,a] of [[0,'14'],[.12,'ac'],[.35,'fa'],[.76,'ff'],[1,'44']])g.addColorStop(f,ink+a);
   rect(x-.088,-1.5,.17,3,g);
  }break;}
 case 36:
  rect(-1.5,-1.5,3,3,ink);oval(.447,.464,.021,base);break;
 case 22:{
  // Travel at nearly constant speed around the inset, so beads and waves turn the corners together.
  rect(-1.5,-1.5,3,3,ink);
  const points=[], lengths=[0];
  for(let i=0;i<=360;i++){
   const a=i*Math.PI/180,co=Math.cos(a),si=Math.sin(a);
   const x=.397*Math.sign(co)*Math.pow(Math.abs(co),.76);
   const y=.414*Math.sign(si)*Math.pow(Math.abs(si),.82);
   if(i)lengths.push(lengths[i-1]+Math.hypot(x-points[i-1][0],(y-points[i-1][1])*aspect));
   points.push([x,y]);
  }
  c.beginPath();
  for(let i=0;i<360;i++){
   const [x,y]=points[i], phase=lengths[i]/lengths[360]*Math.PI*24;
   const swell=1-.063*Math.cos(phase);
   i?c.lineTo(x*swell,y*swell):c.moveTo(x*swell,y*swell);
  }
  c.closePath();c.fillStyle=base;c.fill();
  for(let i=0;i<36;i++){
   const f=i/36,j=lengths.findIndex(v=>v>=f*lengths[360]);
   const [x,y]=points[j],r=1.075-.027*Math.cos(f*24*Math.PI);
   ellipse(c,x*r,y*r,.019,.019/aspect,'#a761552f');
   ellipse(c,x*r,y*r-.002,.017,.017/aspect,trim);
   ellipse(c,x*r-.003,y*r-.004,.006,.006/aspect,'#fffaf0');
  }break;}
 case 23:
 case 24:{
  const diagonal=p.id-15===23,period=diagonal?.36:.34;
  const edgeAt=x=>{
   // Adjacent disks overlap at different heights; the top of each lobe stays round.
   const nearest=Math.round(x/period);
   let top=diagonal?.32-.54*x:.37-.29*x*x;
   for(let k=nearest-1;k<=nearest+1;k++){
    const center=k*period,dx=(x-center)/(period*.64);
    if(Math.abs(dx)>=1)continue;
    const cy=diagonal?.24-.54*center:.36-.29*center*center;
    top=Math.min(top,cy-(diagonal?.163:.071)*Math.sqrt(1-dx*dx));
   }
   return top;
  };
  seam(edgeAt,ink);
  if(diagonal)for(let i=-45;i<=45;i++){
   const x=i*period/6;
   ellipse(c,x,edgeAt(x)+.027,.016,.016/aspect,trim);
  }break;}
 case 25:{
  for(let k=-4;k<=4;k++){
   const x=k*.53-.19;
   rect(x-.097,-1.5,.166,3,ink+'bb');rect(x+.084,-1.5,.023,3,ink);
   rect(x+.14,-1.5,.056,3,trim+'ed');
   const y=k*.34-.19;
   seam(u=>y+.042*u*u,ink+'ab',.054);seam(u=>y+.044+.042*u*u,trim,.026);
   seam(u=>y+.186+.012*Math.sin(4*u),edge,.029);seam(u=>y+.21+.012*Math.sin(4*u),edge+'c9',.009);
  }break;}
 case 26:{
  // Two rounded heart lobes dip into a notch at the center of the blue tip.
  const heart=x=>.026+.09*Math.abs(x)-.112*Math.sqrt(Math.max(0,1-((Math.abs(x)-.215)/.228)**2));
  seam(heart,ink);
  c.beginPath();c.moveTo(0,.055);c.bezierCurveTo(-.23,-.12,-.47,.015,-.41,.165);
  c.bezierCurveTo(-.36,.29,-.15,.398,0,.462);
  c.bezierCurveTo(.18,.398,.39,.27,.42,.154);c.bezierCurveTo(.46,.011,.23,-.11,0,.055);
  c.closePath();c.strokeStyle='#28446c77';c.lineWidth=.033;c.stroke();
  seam(x=>heart(x)+.061,trim,.027);
  c.save();c.translate(-.008,.234);c.scale(1,1/aspect);heartPath(c,0,0,.101);
  c.fillStyle=trim;c.fill();c.restore();break;}
 case 27:{
  rect(-1.5,-.047,3,.094,ink);
  // 12/12 아스트라: 새틴 안쪽의 작은 아일릿은 바탕색이 비치는 두 줄 자수다.
  for(let j=-24;j<=24;j++){
   const x=j*.073;
   for(const sign of [-1,1]){
    const y=sign*.028;
    ellipse(c,x,y,.016,.006,base+'a6');
    c.beginPath();c.moveTo(x-.027,y);c.quadraticCurveTo(x,y+sign*.014,x+.027,y);
    c.lineWidth=.005;c.strokeStyle='#fffefa';c.stroke();
   }
  }
  for(const sign of [-1,1])for(let j=-14;j<=14;j++){
   const x=j*.123;
   c.beginPath();c.ellipse(x,sign*.049,.070,.052,0,0,2*Math.PI);
   c.strokeStyle=ink;c.lineWidth=.012;c.stroke();
   for(let i=0;i<=8;i++){
    const a=i*Math.PI/8;
    ellipse(c,x+.067*Math.cos(a),sign*(.053+.054*Math.sin(a)),.009,.009/aspect,ink);
   }
  }break;}
 case 28:{
  const hem=x=>.005-.24*x*x;
  c.save();c.beginPath();c.moveTo(-1,-1.5);c.lineTo(1,-1.5);
  for(let i=100;i>=-100;i--){const x=i/100;c.lineTo(x,hem(x));}
  c.closePath();c.clip();
  for(let j=-12;j<=12;j++){
   rect(j*.31-.073,-1.5,.149,3,ink+'95');
   rect(-1.5,j*.31/aspect-.07/aspect,3,.149/aspect,ink+'ab');
  }c.restore();
  for(let j=-10;j<=10;j++){
   const x=j*.151;c.beginPath();c.ellipse(x,hem(x)+.018,.076,.030,Math.atan(-.48*x),0,2*Math.PI);
   c.strokeStyle=trim;c.lineWidth=.015;c.stroke();
  }break;}
 case 0:
  for(const h of [-.17,.17])seam(x=>h+.027*Math.cos(x*9),ink,.046);break;
 case 1:
  for(const sign of [-1,1]){
   rect(sign*.36-.09,-1.5,.18,3,trim);
   for(let j=-11;j<=11;j++){c.beginPath();c.ellipse(sign*.3,j*.11,.09,.056,0,0,Math.PI*2);c.strokeStyle=ink;c.lineWidth=.018;c.stroke();}
  }rect(-.245,-1.5,.49,3,ink);break;
 case 2:{
  const ribbon=(offset,width,horizontal)=>{
   c.save();if(horizontal){c.scale(1,1/aspect);c.rotate(Math.PI/2);c.scale(1,aspect);}
   const grad=c.createLinearGradient(offset,0,offset+width,0);
   grad.addColorStop(0,trim||'#c38c4c');grad.addColorStop(.17,ink);grad.addColorStop(.67,ink);grad.addColorStop(1,'#dfb777');
   rect(offset,-2,width,4,grad);c.restore();
  };
  ribbon(-.25,.16,false);ribbon(-.21*aspect,.088*aspect,true);ribbon(.22*aspect,.088*aspect,true);break;}
 case 3:for(const x of [-.39,-.075,.25])rect(x,-1.5,.122,3,ink);break;
 case 4:seam(smile,ink);seam(smile,trim,.013);break;
 case 5:
  seam(smile,ink);c.save();c.clip();c.globalAlpha=.56;
  for(let j=-10;j<=10;j++){rect(j*.32-.07,-1.5,.14,3,trim);rect(-1.5,j*.32/aspect,3,.14/aspect,trim);}
  c.restore();seam(smile,edge,.012);break;
 case 6:{
  const diagonal=x=>.14-.56*x+.057*Math.cos(18*x);
  seam(diagonal,ink);seam(x=>diagonal(x)+.025,trim,.008);break;}
 case 7:
  oval(.46,.46,.022,ink,.026);oval(.411,.427,.063,trim,.015);break;
 case 8:rect(-1.5,-1.5,3,3,ink);oval(.425,.431,.032,base);
  for(let i=0;i<24;i++){const a=i*Math.PI/12;ellipse(c,.462*Math.cos(a),.465*Math.sin(a),.012,.012/aspect,trim);}
  break;
 case 9:
  rect(-.27,-1.5,.18,3,ink);for(const y of [-.22,.15])rect(-1.5,y,3,.085,ink);
  rect(.23,-1.5,.052,3,trim);rect(-1.5,.12,3,.04,trim);break;
 case 10:rect(-1.5,-1.5,3,3,ink);seam(x=>-.19+.027*Math.cos(16*x),base);seam(x=>-.19+.027*Math.cos(16*x),trim,.012);break;
 case 11:
  for(const x of [-.275,.275])for(const y of [-.25,.25]){
   c.save();c.translate(x,y);
   rect(-.21,-.203,.42,.406,ink);
   for(let j=-3;j<=3;j++)for(const sign of [-1,1])
    ellipse(c,sign*.21,j*.061,.041,.036,ink);
   for(let j=-2;j<=2;j++)for(const sign of [-1,1])
    ellipse(c,j*.087,sign*.203,.047,.025,ink);
   c.restore();
  }break;
 case 12:rect(-1.5,-.022,3,.044,ink);break;
 case 13:
  for(const sign of [-1,1])for(let j=-11;j<=11;j++){
   c.beginPath();c.ellipse(j*.138,sign*.031,.071,.045,0,0,Math.PI*2);c.strokeStyle=ink;c.lineWidth=.008;c.stroke();
  }
  rect(-1.5,-.035,3,.07,ink);break;
 case 14:seam(x=>.045-.38*x*x,ink);break;
 case 15:{const wave=x=>-.02+.07*(1-Math.cos(x*10))/2;
  seam(wave,ink);seam(x=>wave(x)+.065,trim,.026);break;}
 case 21:{
  rect(-.04,-1.5,.54,3,edge);
  rect(-.27,-1.5,.075,3,'#526f95');
  rect(-.13,-1.5,.065,3,ink);
  seam(x=>-.21+.065*x*x,ink,.055);seam(x=>.155+.025*x,trim,.062);
  break;}
 case 18:{ // 겹줄의 가는 실과 넓은 띠가 각각 곡면을 따라간다.
  for(let i=-3;i<=3;i++){
   const center=i*.70+.30;
   for(const [delta,width,alpha] of [[0,.174,.20],[0,.149,.35],[0,.116,.77],[.118,.027,.75]]){
    const x=center+delta;c.globalAlpha=alpha;
    c.beginPath();c.moveTo(x-width/2,-.75);c.quadraticCurveTo(x-width/2+.043,0,x-width/2-.025,.75);
    c.lineTo(x+width/2-.025,.75);c.quadraticCurveTo(x+width/2+.043,0,x+width/2,-.75);c.closePath();c.fillStyle=ink;c.fill();
   }
   const y=i*.372-.264;
   for(const [d,width,alpha] of [[0,.108,.22],[0,.086,.39],[0,.066,.68],[.070,.017,.76]]){
    c.globalAlpha=alpha;seam(x=>y+d+.061*x*x+.045*x,ink,width);
   }c.globalAlpha=1;
  }break;}
 case 19:{
  // 딥 프렌치의 누드 창 전체를 따라 한 줄씩 휘는 레이스.
  rect(-1.5,-1.5,3,3,ink);
  function arch(inset,wave,color,width){
   c.beginPath();
   for(let i=0;i<=240;i++){
    const a=2*Math.PI*i/240,s=Math.sin(a),co=Math.cos(a),r=1+wave*Math.cos(15*a);
    const x=(.47-inset)*Math.sign(co)*Math.pow(Math.abs(co),.79)*r;
    const y=-.15+(.342-inset*.6)*s*r;
    i?c.lineTo(x,y):c.moveTo(x,y);
   }
   c.closePath();if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}else{c.fillStyle=color;c.fill();}
  }
  arch(0,0,base);arch(.014,.032,trim,.018);arch(.048,.075,trim,.012);
  break;}
 case 20:{
  const gap=.36;
  function brushBand(x,horizontal){
   c.save();
   if(horizontal){c.scale(1,1/aspect);c.rotate(Math.PI/2);c.scale(1,aspect);}
   const gradient=c.createLinearGradient(x-.085,0,x+.085,0);
   for(const [v,alpha] of [[0,'09'],[.14,'6b'],[.34,'a3'],[.73,'a8'],[.92,'72'],[1,'12']])gradient.addColorStop(v,ink+alpha);
   c.fillStyle=gradient;c.beginPath();c.moveTo(x-.085,-1.5);c.quadraticCurveTo(x-.058,0,x-.09,1.5);
   c.lineTo(x+.083,1.5);c.quadraticCurveTo(x+.099,0,x+.084,-1.5);c.closePath();c.fill();c.restore();
  }
  for(let i=-6;i<=6;i++){brushBand(i*gap+.06,false);brushBand(i*gap+.04,true);}
  break;}
 case 17:
  c.save();c.beginPath();c.rect(-1.4,-1.4,2.8,1.40);c.clip();c.globalAlpha=.62;
  for(let j=-8;j<=8;j++){rect(j*.35,-1.4,.16,2.8,ink);rect(-1.4,j*.35/aspect,2.8,.16/aspect,ink);}c.restore();
  for(let j=-8;j<=8;j++){
   c.beginPath();c.ellipse(j*.15,.004,.077,.032,0,0,2*Math.PI);c.strokeStyle=trim;c.lineWidth=.012;c.stroke();
  }break;
 case 16:rect(-1.5,-1.5,3,3,ink);oval(.424,.445,.021,base);
  for(let i=0;i<32;i++){const a=i*Math.PI/16;ellipse(c,.456*Math.cos(a),.461*Math.sin(a),.013,.013/aspect,trim);}break;
 }
}

function paintMotif(c,p,n){
 const tr=c.getTransform(),aspect=Math.hypot(tr.c,tr.d)/Math.max(.001,Math.hypot(tr.a,tr.b));
 c.save();
 if(p.passes){
  c.beginPath();
  for(const pass of p.passes){
   for(const [x,y] of pass.pts){
    c.moveTo(x+pass.r,y);c.ellipse(x,y,pass.r,pass.r/pass.aspect,0,0,2*Math.PI);
   }
  }
  c.clip();
 }
 if(p.id>=15){paintBorderSwatch(c,p,aspect);c.restore();return;}
 if(p.id===14){
  c.drawImage(syrupCheck(p,aspect),-.5,-.5,1,1);
  c.restore();return;
 }
 const [base,ink,accent,thread]=p.inks;
 c.fillStyle=base;c.globalAlpha=[5,6,7].includes(p.id)?.42:1;c.fillRect(-.55,-.56,1.1,1.13);c.globalAlpha=1;
 c.scale(1,1/aspect);c.rotate(p.angle*Math.PI/180);c.scale(p.scale,p.scale);
 const size=.32,limit=(aspect+1)/p.scale,span=Math.ceil(limit/size);
 const circles=(x,y,r,color)=>ellipse(c,x,y,r,r,color);
 const at=(fn)=>{for(let i=-span;i<=span;i++)for(let j=-span;j<=span;j++)fn(i*size,j*size,i,j);};
 c.fillStyle=ink;
 if([1,2,3].includes(p.id)){
  for(let i=-span;i<=span;i++){
   const z=i*size;
   if(p.id!==1){c.globalAlpha=.61;c.fillStyle=ink;c.fillRect(z,-limit,size*.46,2*limit);}
   c.globalAlpha=p.id===1?1:.55;c.fillStyle=accent||ink;c.fillRect(-limit,z,2*limit,size*.46);
   if(p.id===2){c.globalAlpha=.93;c.fillStyle=thread;for(const d of [.69,.77]){c.fillRect(z+d*size,-limit,.009,2*limit);c.fillRect(-limit,z+d*size,2*limit,.009);}}
  }
 }else if(p.id>=4&&p.id<=7){
  const y=-aspect*.18/p.scale;
  c.fillStyle=ink;c.beginPath();c.moveTo(-limit,-limit);c.lineTo(limit,-limit);c.lineTo(limit,y);
  if(p.id===7){for(let x=limit;x>=-limit;x-=.02)c.lineTo(x,y+.28*Math.exp(-Math.abs(x)*4));}
  else {c.lineTo(.6,y-.12);c.quadraticCurveTo(0,y+.24,-.6,y-.12);c.lineTo(-limit,y);}
  c.closePath();c.fill();
  if(p.id===6){c.beginPath();c.moveTo(-limit,y-.29);c.lineTo(-.6,y-.29);c.quadraticCurveTo(0,y+.06,.6,y-.29);c.lineTo(limit,y-.29);c.strokeStyle=accent;c.lineWidth=.085;c.stroke();c.save();c.translate(0,.15);c.beginPath();c.moveTo(-.65,y-.29);c.quadraticCurveTo(0,y+.06,.65,y-.29);c.lineWidth=.055;c.stroke();c.restore();}
  if(p.id===4){for(let i=-span*2;i<=span*2;i++){const x=i*.13;circles(x,y+.12,.085,ink);circles(x,y+.138,.022,base);}}
 }else if(p.id===8){
  for(let i=-span;i<=span;i++){
   const y=i*.43;c.beginPath();c.moveTo(-limit,y-.65);c.bezierCurveTo(-.4,y+.35,.06,y-.34,limit,y+.7);
   c.strokeStyle=i%3===0?thread:i%3===1?ink:accent;c.lineWidth=i%3===0?.009:.027;c.stroke();
  }
 }else if(p.id===10){
  const g=c.createLinearGradient(0,-aspect*.5/p.scale,0,aspect*.5/p.scale);g.addColorStop(0,base);g.addColorStop(1,ink);c.fillStyle=g;c.fillRect(-limit,-limit,2*limit,2*limit);
 }else at((x,y,i,j)=>{
  if(Math.abs(x)>1.9/p.scale&&p.angle===0)return;
  const cx=x+(Math.abs(j)%2)*size*.5;
  if(p.id===0)circles(cx,y,.067,ink);
  if(p.id===9){heartPath(c,cx,y,.069);c.fillStyle=ink;c.fill();}
  if(p.id===11&&(i+j)%2){c.fillStyle=ink;c.fillRect(x,y,size+.0005,size+.0005);}
  if(p.id===12){for(let k=0;k<6;k++){const a=k*Math.PI/3;ellipse(c,cx+Math.cos(a)*.054,y+Math.sin(a)*.054,.039,.039,ink);}circles(cx,y,.031,accent);}
  if(p.id===13){const a=Math.sin(i*13+j*29);c.save();c.translate(cx,y);c.rotate(a);ellipse(c,0,0,.084,.061,ink);c.strokeStyle=accent;c.lineWidth=.025;c.beginPath();c.ellipse(0,0,.092,.067,0,.42,3.88);c.stroke();circles(.12,.092,.023,accent);c.restore();}
 });
 c.restore();
}
