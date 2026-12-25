// All artwork is rendered in tray coordinates and reused as the glass and wax move.
export const R=250;
const TAU=Math.PI*2;
const light=[255,251,243],wine=[141,34,66];
export const colors=[
  ['분홍',[238,168,185]],['하늘',[153,202,229]],['민트',[155,214,192]],
  ['노랑',[241,211,141]],['라벤더',[193,170,222]],['흰',[239,235,229]]
];
export const rgb=(c,a=1)=>'rgba('+c.join(',')+','+a+')';
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
function buffer(w,h=w){
  const c=document.createElement('canvas');c.width=Math.ceil(w);c.height=Math.ceil(h);return c;
}
function disc(g,x,y,r,fill){
  g.beginPath();g.arc(x,y,r,0,TAU);g.fillStyle=fill;g.fill();
}
function gradient(g,x1,y1,x2,y2,stops){
  const grad=g.createLinearGradient(x1,y1,x2,y2);
  for(const [off,col] of stops)grad.addColorStop(off,col);return grad;
}
function bloom(g,x,y,rx,ry,angle,color,alpha){
  g.save();g.translate(x,y);g.rotate(angle);g.scale(rx,ry);
  const v=g.createRadialGradient(0,0,0,0,0,1);
  v.addColorStop(0,rgb(color,alpha));v.addColorStop(.55,rgb(color,alpha*.48));v.addColorStop(1,rgb(color,0));
  disc(g,0,0,1,v);g.restore();
}
export function pathOf(points){
  const path=new Path2D();path.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length;i++)path.lineTo(points[i].x,points[i].y);
  path.closePath();return path;
}
function texture(paint){
  const scale=1.6,c=buffer(2*R*scale),g=c.getContext('2d');
  g.scale(scale,scale);g.translate(R,R);paint(g);return c;
}
export function makeArt(tint){
  const wax=texture(g=>{
    g.fillStyle=gradient(g,-180,-230,190,240,[[0,rgb(mix(tint,light,.63))],[.44,rgb(mix(tint,light,.35))],[.78,rgb(mix(tint,light,.19))],[1,rgb(mix(tint,[182,149,159],.21))]]);
    g.fillRect(-R,-R,2*R,2*R);
    for(let i=0;i<19;i++){
      const x=(Math.random()-.5)*500,y=(Math.random()-.5)*500;
      bloom(g,x,y,35+Math.random()*115,5+Math.random()*22,-.6+Math.random(),i%3?light:mix(tint,wine,.35),.10);
    }
    // Wax bunches up in a few short folds where the pour meets the glass.
    for(const [angle,r,len,d] of [[-.37,233,54,8],[1.71,224,44,9],[2.41,237,41,5],[-1.79,238,61,4],[.98,204,22,4]]){
      g.save();g.rotate(angle);g.translate(r,0);
      const lip=new Path2D();
      lip.moveTo(0,-len);lip.bezierCurveTo(-d*.4,-len*.55,-d*1.8,-len*.13,-d*.80,4);
      lip.bezierCurveTo(d*.50,len*.37,d*.48,len*.78,0,len);
      lip.bezierCurveTo(d*.86,len*.59,d*.68,len*.25,-d*.44,0);
      lip.bezierCurveTo(-d*1.3,-len*.18,-d*.12,-len*.66,0,-len);
      g.fillStyle=gradient(g,-d*1.6,0,d,0,[[0,rgb(mix(tint,wine,.28),.57)],[.30,rgb(light,.65)],[.64,rgb(light,.50)],[1,rgb(tint,.32)]]);
      g.fill(lip);g.restore();
    }
    // Soft pour marks and a handful of tiny air blisters in the wax.
    for(let i=0;i<22;i++){
      const x=(Math.random()-.5)*470,y=(Math.random()-.5)*470,r=1+Math.random()**3*9;
      bloom(g,x+.5*r,y+.45*r,r*1.6,r,0,[157,109,123],.19);
      bloom(g,x-.22*r,y-.34*r,r*1.24,.58*r,-.32,light,.78);
    }
    const rim=g.createRadialGradient(0,0,210,0,0,R);
    for(const [p,c] of [[0,'#ffffff00'],[.73,'#fff4ea10'],[.88,'#fff9ef56'],[1,'#975f792d']])rim.addColorStop(p,c);
    disc(g,0,0,R,rim);
    // Fine grain is baked once per pour.
    const px=g.getImageData(0,0,g.canvas.width,g.canvas.height);
    for(let i=0;i<px.data.length;i+=4){
      const d=(Math.random()-.5)*4.5;
      px.data[i]+=d;px.data[i+1]+=d;px.data[i+2]+=d;
    }
    g.putImageData(px,0,0);
  });
  const milk=texture(g=>{
    const blush=mix(tint,[247,224,229],.58);
    g.fillStyle=gradient(g,-220,-210,230,245,[[0,rgb(mix(blush,light,.75))],[.42,rgb(blush)],[.73,rgb(mix(blush,light,.63))],[1,rgb(mix(blush,[172,138,149],.24))]]);
    g.fillRect(-R,-R,2*R,2*R);
    for(let i=0;i<38;i++){
      const x=(Math.random()-.5)*520,y=(Math.random()-.5)*520;
      bloom(g,x,y,35+Math.random()*74,6+Math.random()*21,-1.15+Math.random()*1.2,
        i%4?light:mix(tint,[182,103,131],.25),i%4?.53:.22);
    }
    for(let i=0;i<24;i++){
      const a=Math.random()*TAU,r=Math.sqrt(Math.random())*R;
      const x=Math.cos(a)*r,y=Math.sin(a)*r,k=1.5+Math.random()**3*5;
      bloom(g,x,y,k*1.5,k,0,[141,96,112],.15);
      bloom(g,x-.4*k,y-.42*k,k,.45*k,-.43,light,.86);
    }
  });
  return {wax,milk,tint};
}
export function backdrop(w,h,cx,cy,unit){
  const c=buffer(w,h),g=c.getContext('2d');
  g.fillStyle=gradient(g,0,0,w,h,[[0,'#faf5f0'],[.46,'#f4eeeb'],[1,'#e8dede']]);
  g.fillRect(0,0,w,h);
  g.translate(cx,cy);g.scale(unit,unit*.965);
  bloom(g,14,21,293,282,.12,[115,86,100],.36);
  g.shadowColor='#75556455';g.shadowBlur=12*unit;g.shadowOffsetY=8*unit;
  disc(g,0,0,266,'#dbd2d3');g.shadowColor='transparent';g.shadowOffsetY=0;
  const glass=g.createRadialGradient(0,0,244,0,0,267);
  for(const [p,col] of [[0,'#e7d8db'],[.23,'#9f939b'],[.33,'#fbf3ef'],[.48,'#c1b7be'],[.67,'#ede6e4'],[.83,'#fffbf6'],[.94,'#bab0b3'],[1,'#aaa0a5']])glass.addColorStop(p,col);
  disc(g,0,0,266,glass);
  for(const [rad,start,end,width,col] of [[262,3.2,4.82,3.3,'#fffdfa'],[258,4.12,5.15,1.3,'#fffdfa'],[256,.34,1.62,2,'#fffaf5dc'],[264,1.87,2.68,1.2,'#95838b97'],[252,2.9,4.4,1,'#fffdfa']]){
    g.beginPath();g.arc(0,0,rad,start,end);g.strokeStyle=col;g.lineWidth=width;g.lineCap='round';g.stroke();
  }
  return c;
}
export function traceArm(g,points,reach){
  if(reach<=0)return;
  g.beginPath();g.moveTo(points[0].x,points[0].y);
  for(let i=1;i<points.length&&reach>0;i++){
    const a=points[i-1],b=points[i],len=Math.hypot(b.x-a.x,b.y-a.y),f=Math.min(1,reach/len);
    g.lineTo(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f);reach-=len;
  }
  g.stroke();
}
export function shadeSkin(g,x,y,force){
  bloom(g,x+4,y+6,48,39,-.32,[134,81,99],force*.23);
  bloom(g,x-9,y-9,32,13,-.45,light,force*.37);
}
export function makeChip(piece,art){
  const {poly,center:p,style}=piece;
  const xs=poly.map(v=>v.x),ys=poly.map(v=>v.y);
  const x=Math.floor(Math.min(...xs))-6,y=Math.floor(Math.min(...ys))-6;
  const w=Math.ceil(Math.max(...xs))-x+8,h=Math.ceil(Math.max(...ys))-y+8,s=1.65;
  const c=buffer(w*s,h*s),g=c.getContext('2d');
  g.scale(s,s);g.translate(-x,-y);
  g.save();g.shadowColor="#84566564";g.shadowBlur=2.4*s;g.shadowOffsetY=1.6*s;g.translate(.9,2.7);g.fillStyle=rgb(mix(art.tint,[142,94,113],.42));g.fill(piece.path);g.restore();
  g.save();g.clip(piece.path);
  g.drawImage(art.wax,-R,-R,2*R,2*R);
  // Some flakes turn their chalky broken face upward, others show the
  // darker wetted underside through a shallow layer of milk.
  if(style<.38){
    g.fillStyle=gradient(g,x,y,x+w,y+h,[[0,rgb(mix(art.tint,[175,81,113],.38),.78)],[.65,rgb(art.tint,.79)],[1,rgb(mix(art.tint,[148,65,96],.61),.90)]]);
  }else{
    g.fillStyle=gradient(g,x,y,x+w,y+h,[[0,rgb(light,.85)],[.52,rgb(light,.58+style*.18)],[1,rgb(art.tint,.30)]]);
  }
  g.fillRect(x,y,w,h);
  g.lineWidth=2.0;g.strokeStyle='#fff9eabb';g.stroke(piece.path);g.restore();
  return {c,x:x-p.x,y:y-p.y,w,h};
}
export function drawLoose(g,p){
  const s=p.sprite;
  g.save();g.translate(p.x,p.y);g.rotate(p.angle);
  g.transform(1,.045*p.tilt,.10*p.tilt,1-.34*Math.abs(p.tilt),0,0);
  g.scale(p.size,p.size);
  g.globalAlpha=1-.32*p.depth;
  g.drawImage(s.c,s.x,s.y,s.w,s.h);
  g.restore();
}
