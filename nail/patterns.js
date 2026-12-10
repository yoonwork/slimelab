// The motif plane is measured in nail widths, so dots remain round at every length.
const motifNames=['물방울','줄무늬','타탄 체크','깅엄','레이스','프렌치','더블 프렌치','하트 프렌치','마블','하트 도트','그라데이션','체커','데이지','호피'];
const motifDefaults=[
 ['#ef94aa','#fff4dd'],['#f2a5b9','#fff0e3'],['#e7ab94','#94544e','#de7893','#fff3db'],
 ['#fff0e5','#da8b9d'],['#e9abac','#fff7ea'],['#edb6ad','#fff6e7'],['#edbaaf','#6d3840','#fc93ae'],
 ['#eab3a5','#e47e96'],['#f6d9db','#ca8da5','#fff5db','#c89a63'],['#fff0e6','#de8094'],
 ['#fff2e4','#cd627d'],['#fff2dd','#c67b8c'],['#d29aad','#fff7dd','#e9af4f'],['#dfb6a2','#ae7972','#613f48']
];
let motifIndex=0,motifScale=1,motifAngle=0,motifInks=motifDefaults[0].slice();
const motifSelection=()=>({id:motifIndex,scale:motifScale,angle:motifAngle,inks:motifInks.slice()});
function validMotif(p){return p&&motifNames[p.id]&&Array.isArray(p.inks)&&p.inks.length>=2&&p.inks.every(c=>/^#[0-9a-f]{6}$/i.test(c))&&p.scale>=.55&&p.scale<=1.8&&Number.isFinite(p.angle);}
function heartPath(c,x,y,r){
 c.beginPath();c.moveTo(x,y+r);c.bezierCurveTo(x-1.8*r,y-r*.23,x-r*.64,y-r*1.52,x,y-r*.46);
 c.bezierCurveTo(x+r*.64,y-r*1.52,x+1.8*r,y-r*.23,x,y+r);c.closePath();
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
