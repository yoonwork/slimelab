// All spa contacts use the same 333-unit hand coordinates as the nail plates.
const washSteps=[
 ['soap','비누 펌프'],['foam','거품 문지르기'],['scrub','부드러운 솔'],['rinse','샤워기'],['dry','수건'],
 ['cream','크림'],['glove','마스크 장갑'],['peel','장갑 벗기기'],['spa','스파 볼']
];
const spaPictures=new Map([...washSteps,['salt','소금'],['rose','장미'],['lemon','레몬'],['candle','촛불'],['tube','튜브'],['sponge','스펀지']].map(([id,label])=>[label,imageEl('art/spa/'+id+'.webp')]));
function spaIcon(label){return spaPictures.get(label);}
function freshSpa(){
 const spots=[];
 for(let i=0;i<5;i++){
  const [x,y,w,h,a]=nailsAt[i%5], along=h*(.72+(i*37%83)/55), across=Math.sin(i*21)*w*.24;
  spots.push({x:x+Math.cos(a)*across-Math.sin(a)*along,y:y+Math.cos(a)*along+Math.sin(a)*across,r:1.15+(i%3)*.35,kind:i%3,angle:i*1.37});
 }
 return {spots,foam:[],wet:[],cream:[],peeled:new Set(),gloveAt:0,peelTimes:[],glow:false,ingredients:[],ripples:[],drops:[],dip:0};
}
let spa=freshSpa(), spaContact=null;
const spaDesk=()=>group===4&&!zoomed;
function spaEntries(){
 const entries=washSteps.map(([k,label])=>({label,src:spaIcon(label).src,selected:tool===k,act(){
  tool=k;page=0;
  if(k==='soap'){spa.foam.push({x:153,y:245,r:13});tool='foam';audio('bubble');}
  if(k==='glove'){spa.peeled.clear();spa.peelTimes=[];spa.gloveAt=performance.now();spa.glow=false;tool='peel';audio('foil');}
  update();
 }}));
 if(tool==='spa')return [...['장미','소금','레몬','촛불'].map((label,i)=>({label,src:spaIcon(label).src,act(){
  spa.ingredients.push({name:label,x:45+(spa.ingredients.length*71)%245,y:150+(i*49)%138,t:performance.now()});spa.ingredients=spa.ingredients.slice(-20);audio('bubble');requestDraw();
 }})),{label:'스파 볼에 손 담그기',art:3,act(){spa.dip=performance.now();audio('wet');requestDraw();}},{label:'손 씻기',src:spaIcon('비누 펌프').src,act(){tool='soap';update();}}];
 return entries;
}
function drawBasin(c){
 c.save();c.translate(view.x,view.y);c.scale(view.sx,view.sy);
 for(const [x,y,rx,ry,col] of [[167,202,179,194,'#aa6477'],[167,194,177,194,'#f9a3b9'],[167,186,175,189,'#fff0d6'],[167,186,160,173,'#ce8d9e'],[167,190,156,167,'#80c2c8'],[167,196,152,157,'#b9e6de']])ellipse(c,x,y,rx,ry,col);
 for(let i=0;i<46;i++){const a=i*2*Math.PI/46;ellipse(c,167+168*Math.cos(a),186+180*Math.sin(a),3,3,i%2?'#eba5b9':'#fff9ed');}
 for(let j=0;j<7;j++){
  const a=(j+1)*.39+3.15,x=167+168*Math.cos(a),y=186+180*Math.sin(a);
  for(let k=0;k<5;k++)ellipse(c,x+Math.cos(k*1.257)*4,y+Math.sin(k*1.257)*4,3.5,3.5,'#fda8bc');
  ellipse(c,x,y,2.4,2.4,'#ffdd96');
 }
 c.restore();
}
function drawSpaSkin(c){
 for(const s of spa.spots){
  c.save();c.translate(s.x,s.y);c.rotate(s.angle);c.scale(s.r*1.65,s.r);
  const dab=['#f58db3','#75d7bd','#bb9ce9'][s.kind];
  ellipse(c,0,0,1.15,.69,dab+'b8');ellipse(c,-.28,-.19,.42,.14,'#fffb');
  c.fillStyle='#fff9';c.fillRect(.4,-.64,.12,.5);c.fillRect(.2,-.46,.52,.1);
  c.restore();
 }
 if(spa.glow){for(const [x,y,w,h,a] of nailsAt)ellipse(c,x-Math.sin(a)*h-2,y+Math.cos(a)*h,2,7,'#fff7e566');}
}
// Follow each gap to its web, then continue that division across the lower hand.
const fingerWebs=[[271,883,-.20],[434,675,-.03],[590,681,.018],[723,758,.065]];
function gloveEdges(y){
 return [0,...fingerWebs.map(([x,webY,slope])=>x*handUnit+Math.max(0,webY*handUnit-y)*slope),333];
}
const gloveFinger=(x,y)=>gloveEdges(y).slice(1,-1).filter(edge=>x>=edge).length;
const spaLayer=surface(666,Math.ceil(handBox[3]*2));
const foamBubble=surface(48,48);
{
 const g=foamBubble.getContext('2d'),rim=g.createRadialGradient(18,15,1,24,24,23);
 rim.addColorStop(0,'#fff9ffc7');rim.addColorStop(.53,'#ffeaf7a8');
 rim.addColorStop(.82,'#cae3f2c4');rim.addColorStop(.94,'#fffaffee');rim.addColorStop(1,'#dec2da00');
 ellipse(g,24,24,23,23,rim);ellipse(g,16,13,5,2.8,'#ffffffeb');ellipse(g,31,34,2.5,1.6,'#fffd');
}
function glovePanel(g,i,t){
 const peelAge=t-spa.peelTimes[i];
 if(spa.peeled.has(i)&&peelAge>=290)return;
 g.save();
 g.beginPath();
 const rows=[0,...fingerWebs.map(p=>p[1]*handUnit).sort((a,b)=>a-b),handBox[3]];
 for(const y of rows)g.lineTo(gloveEdges(y)[i],y);
 for(const y of rows.slice().reverse())g.lineTo(gloveEdges(y)[i+1],y);
 g.closePath();g.clip();
 const bottom=handBox[3]-Math.max(0,1-(t-spa.gloveAt)/570)*handBox[3]-(spa.peeled.has(i)?peelAge*1.8:0);
 g.beginPath();g.moveTo(0,0);g.lineTo(333,0);g.lineTo(333,bottom);g.quadraticCurveTo(152,bottom-12,0,bottom);g.closePath();g.clip();
 const glaze=g.createLinearGradient(40,80,235,355);
 glaze.addColorStop(0,'#e6fcf872');glaze.addColorStop(.53,'#d3efe97a');glaze.addColorStop(1,'#c1dce68a');
 g.fillStyle=glaze;g.fillRect(0,0,333,handBox[3]);
 // Loose folds run diagonally across the palm and meet the wrist hem.
 for(let j=0;j<4;j++){
  const v=281+j*23;g.beginPath();g.moveTo(65,v);g.bezierCurveTo(94,v+3,135,v+28,187,v+19);
  g.quadraticCurveTo(136,v+34,65,v);g.fillStyle='#ffffff55';g.fill();
 }
 const [x,y,w,h,a]=nailsAt[displaySlots[i]];g.save();g.translate(x,y);g.rotate(a);
 const silk=g.createRadialGradient(0,0,0,0,0,1);
 silk.addColorStop(0,'#ffffff9c');silk.addColorStop(.65,'#fff9fb55');silk.addColorStop(1,'#fff9fb00');
 g.save();g.translate(-w*.38,h*.66);g.scale(w*.21,h*1.2);ellipse(g,0,0,1,1,silk);g.restore();
 if(t-spa.gloveAt<1450){const v=h*(1.6-(t-spa.gloveAt)/1450);g.fillStyle='#fffdec';g.fillRect(-3,v,6,1.2);g.fillRect(-.6,v-2.4,1.2,6);}
 for(let j=0;j<4;j++){const v=h*(1.16+j*.22),left=-w*(.65-j*.06);
  g.beginPath();g.moveTo(left,v);g.quadraticCurveTo(-w*.12,v+5,w*.53,v-3);g.quadraticCurveTo(0,v+9,left,v+1);
  g.fillStyle=j%2?'#fff9f38a':'#b5789c46';g.fill();
 }
 g.restore();
 g.beginPath();g.moveTo(0,bottom-5);g.quadraticCurveTo(152,bottom-17,333,bottom-5);g.strokeStyle='#fff7f2bd';g.lineWidth=3;g.stroke();g.restore();
}
function drawSpa(c,t){
 drawSpaSkin(c);
 if(!spaDesk())return false;
 const g=spaLayer.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,333,handBox[3]+1);
 g.save();g.beginPath();g.moveTo(0,0);g.lineTo(333,0);g.lineTo(333,handBox[3]);g.quadraticCurveTo(151,handBox[3]-11,0,handBox[3]);g.closePath();g.clip();
 for(const p of spa.wet)ellipse(g,p.x,p.y,4,9,'#e2fcffad');
 if(!spa.gloveAt)for(const p of spa.cream)ellipse(g,p.x,p.y,p.r,p.r*.84,'#fff9f0dc');
 for(const p of spa.foam){
  const growth=Math.min(1,Math.max(0,(t-(p.t??t-250))/220));
  const r=p.r*(.18+.82*growth);g.drawImage(foamBubble,p.x-r,p.y-r,r*2,r*2);
 }
 if(spa.gloveAt)for(let i=0;i<5;i++)glovePanel(g,i,t);
 g.restore();g.globalCompositeOperation='destination-in';
 const skin=handArt[look.hand];if(skin.naturalWidth)g.drawImage(skin,...handBox);
 g.globalCompositeOperation='source-over';c.drawImage(spaLayer,0,0,333,spaLayer.height/2);
 if(tool==='spa'){
  spa.ingredients.forEach(p=>{let im=spaIcon(p.name);if(im.naturalWidth)c.drawImage(im,p.x-17,p.y-15-Math.max(0,1-(t-p.t)/400)*80,35,35);});
  if(spa.dip && t-spa.dip<2300){
   const v=Math.sin(Math.PI*Math.max(0,t-spa.dip)/2300);ellipse(c,155,210,147,116,'rgba(136,220,223,'+v*.48+')');
   for(let i=0;i<20;i++){let y=240-(t*.055+i*17)%125;ellipse(c,28+i*14+Math.sin(t*.003+i)*6,y,2+i%4,3+i%4,'#fff9');}
   for(let j=0;j<4;j++){c.beginPath();c.strokeStyle='#fff9';c.lineWidth=3;c.moveTo(70+j*55,152);c.quadraticCurveTo(55+j*55,132,70+j*55+Math.sin(t*.004)*8,108);c.stroke();}
  }
 }
 spa.ripples=spa.ripples.filter(p=>t-p.t<680);
 for(const p of spa.ripples){const a=Math.max(0,(t-p.t)/680);c.strokeStyle='rgba(255,255,255,'+(1-a)+')';c.beginPath();c.ellipse(p.x,p.y,5+a*42,3+a*20,0,0,7);c.stroke();}
 spa.drops=spa.drops.filter(p=>t-p.t<480);
 for(const p of spa.drops){const a=Math.max(0,(t-p.t)/480);ellipse(c,p.x,p.y+a*78,3,5,'rgba(235,252,255,'+(1-a)+')');}
 if(spaContact){
  const {x,y}=spaContact;
  if(tool==='rinse')for(let i=0;i<6;i++){c.strokeStyle='#d5fcffe8';c.lineWidth=2;c.beginPath();c.moveTo(x+24+i*2,y-46);c.lineTo(x-13+i*5,y+Math.sin(t*.025+i)*5);c.stroke();}
  const label=washSteps.find(s=>s[0]===tool)?.[1];
  if(['rinse','scrub','dry','cream'].includes(tool)){const im=spaIcon(label);if(im.naturalWidth)c.drawImage(im,x+(tool==='rinse'?3:-20),y-(tool==='rinse'?80:37),68,68);}
 }
 return !!(t-spa.foam.at(-1)?.t<230||spa.peelTimes.some(v=>t-v<300)||spaContact||spa.ripples.length||spa.drops.length||t-spa.gloveAt<1450||t-spa.dip<2300||spa.ingredients.some(p=>t-p.t<450));
}
function spaTouch(pos,first){
 const {x,y}=portraitPoint(pos),now=performance.now();
 if(!first&&spaContact&&Math.hypot(x-spaContact.x,y-spaContact.y)<3)return;
 spaContact={x,y};const near=(p,r)=>Math.hypot(x-p.x,y-p.y)<r;
 if(tool==='soap'){tool='foam';audio('bubble');update();}
 if(tool==='foam'){for(let i=0;i<6;i++)spa.foam.push({x:x+(Math.random()-.5)*28,y:y+(Math.random()-.5)*28,r:1.3+Math.random()**2*9,t:now});spa.foam=spa.foam.slice(-380);audio('wet');}
 if(tool==='scrub'){spa.spots=spa.spots.filter(p=>!near(p,36));audio('wipe');}
 if(tool==='rinse'){
  spa.foam=spa.foam.filter(p=>{if(!near(p,45))return true;spa.drops.push({...p,t:now});return false;});spa.wet.push({x,y});spa.wet=spa.wet.slice(-240);audio('wet');
 }
 if(tool==='dry'){spa.wet=spa.wet.filter(p=>!near(p,45));audio('wipe');}
 if(tool==='cream'){spa.cream.push({x,y,r:25});spa.cream=spa.cream.slice(-300);audio('wet');}
 if(tool==='peel'&&spa.gloveAt&&now-spa.gloveAt>1250&&y<335){
  const i=gloveFinger(x,y);
  if(!spa.peeled.has(i)){spa.peeled.add(i);spa.peelTimes[i]=now;spa.cream=spa.cream.filter(p=>gloveFinger(p.x,p.y)!==i);audio('peel');}
  if(spa.peeled.size===5){spa.gloveAt=0;spa.cream=[];spa.glow=true;spa.spots=[];audio('ding');update();}
 }
 if(tool==='spa'){spa.ripples.push({x,y,t:now});spa.ripples=spa.ripples.slice(-15);audio('wet');}
 scheduleFrame();
}
