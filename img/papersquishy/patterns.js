// 12/12 아스트라: 직접 오린 윤곽과 기존 펜 획만 사용하므로 보관함·QR·교환 서버가 같은 그림을 읽는다.
const C = window.PaperCore;
const loop = points => {
  const path = new Path2D();
  const n = points.length / 2;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const x = (points[i*2] + points[j*2]) / 2, y = (points[i*2+1] + points[j*2+1]) / 2;
    if (!i) path.moveTo((points[0]+points[points.length-2])/2, (points[1]+points[points.length-1])/2);
    path.quadraticCurveTo(points[i*2], points[i*2+1], x, y);
  }
  path.closePath();
  return path;
};
const oval = (x,y,rx,ry,angle=0) => {
  const p=new Path2D(); p.ellipse(x,y,rx,ry,angle,0,2*Math.PI); return p;
};
const cell = (path, ink, tint, x, y, width=15) => ({path:typeof path==='string'?new Path2D(path):path,ink,tint,x,y,width});
const bug = [87,92,79,82,80,66,90,51,104,45,96,32,88,32,84,26,86,19,94,16,101,20,103,27,100,31,111,44,129,40,144,43,151,25,147,20,148,11,155,7,164,10,168,16,165,23,157,26,151,46,167,53,177,68,176,82,168,90,184,95,201,110,212,129,218,154,217,180,208,203,191,221,165,233,136,239,109,237,84,230,61,218,45,198,38,178,37,151,43,128,55,109,69,98];
const berry=[102,63,85,51,73,45,77,58,82,68,64,74,48,89,39,111,40,141,53,166,74,194,100,220,121,232,134,234,150,225,180,197,202,168,214,143,217,119,212,98,201,83,181,71,168,67,178,54,184,44,170,46,149,57,147,45,153,29,145,22,134,27,124,47,117,58,104,48,95,45];
const chick=[103,63,98,49,97,40,109,44,120,51,126,34,133,27,138,32,139,48,150,40,161,39,159,47,151,61,172,70,190,87,202,108,207,126,216,142,223,152,219,159,208,161,205,181,194,198,174,212,150,219,142,222,115,223,90,219,71,210,54,195,44,176,41,160,32,159,29,151,40,134,46,120,52,99,67,82,84,70];
const cat=[42,113,42,80,40,48,44,34,52,34,68,43,96,65,111,61,132,59,157,64,182,45,200,35,209,35,213,44,212,71,210,108,221,130,226,153,221,173,208,192,187,208,161,217,128,221,97,218,69,208,47,193,32,172,30,153,33,134];
const patterns=[
 {icon:'🐞',points:bug,cells:[
  cell(loop(bug),8,'#322b31',128,232,17),
  cell('M126 91 Q115 123 119 164 T110 227 Q79 231 54 203 C28 179 34 130 59 108 Q82 85 112 85 Z',10,'#ec1829',76,151,24),
  cell('M132 88 C158 80 187 91 205 114 C228 146 223 189 193 215 Q176 229 151 231 C133 201 139 153 132 88 Z',10,'#dc1425',179,153,24),
  cell('M121 85 Q130 82 136 86 C136 128 133 192 152 230 Q134 239 109 230 C122 211 123 157 121 85Z',8,'#201c22',129,174,12),
  cell(oval(86,120,13,12,-.47),8,'#242124',86,120,24),cell(oval(63,164,14,16,.12),8,'#282328',63,164,24),
  cell(oval(84,204,12,10,.45),8,'#252126',84,204,20),cell(oval(159,111,12,11,.2),8,'#262225',159,111,22),
  cell(oval(193,150,15,17,-.13),8,'#221e22',193,150,24),cell(oval(174,201,14,13,.37),8,'#282328',174,201,24),
  cell('M75 86 C74 28 171 21 181 68 Q184 81 172 90 C150 99 105 102 85 95Z',8,'#302d31',128,70,24),
  cell('M80 12H103L117 45L104 51L81 31Z',8,'#282629',94,25,16),
  cell('M145 2H174V30L151 51L141 44Z',8,'#302d31',157,17,17)]},
 {icon:'🍓',points:berry,cells:[cell(loop(berry),10,'#e84850',127,143,24),
  cell('M71 40Q99 45 116 57L124 22L155 18L149 50L188 40L172 67L190 83Q165 86 148 75Q146 94 134 99L122 78Q106 94 94 91L99 75Q83 78 66 73Z',5,'#559468',129,64,24),
  ...[[76,105],[114,115],[163,102],[189,133],[84,151],[132,149],[160,177],[112,191]].map(([x,y])=>cell(oval(x,y,3.4,6,.25),6,'#ffe5a0',x,y,7))]},
 {icon:'🐥',points:chick,cells:[cell(loop(chick),6,'#ffd769',129,134,24),cell(oval(128,190,44,28),0,'#ffeeb1',128,188,24),
  cell(oval(94,123,6,8),8,'#463537',94,123,12),cell(oval(161,123,6,8),8,'#463537',161,123,12),
  cell('M113 136Q128 125 144 136Q137 149 128 149Q119 147 113 136Z',7,'#eb8848',128,138,15),
  ...[75,181].map(x=>cell(oval(x,143,11,6),1,'#f7a49c',x,143))]},
 {icon:'🐱',points:cat,cells:[cell(loop(cat),0,'#f8e6ca',128,135,24),
  cell('M53 51L86 72L55 94Z',1,'#e8a4a6',62,73),cell('M201 51L172 73L200 93Z',1,'#e8a4a6',191,73),
  cell('M95 62L105 57L119 60Q117 93 110 92Z',7,'#c88c69',109,73),cell('M128 56L148 61Q144 86 135 91Z',7,'#c88c69',137,72),
  ...[88,166].map(x=>cell(oval(x,133,7,8),8,'#423439',x,133)),
  cell('M116 147Q128 141 140 147Q136 156 128 157Q122 157 116 147Z',2,'#d48389',128,150),
  ...[63,191].map(x=>cell(oval(x,153,13,6),1,'#f2b5a8',x,153))]}
];
export {patterns};
const signatures=new Map(patterns.map(p=>[p.points.join(','),p]));
export function patternOf(d){
  if(d.shape!==8||!d.outline)return;
  const p=signatures.get(d.outline.join(','));
  if(!p||d.strokes.length<p.cells.length*2)return;
  // A freely traced outline can coincide with a print. Only our two rows of inks identify a template.
  if(p.cells.every((c,i)=>{const s=d.strokes[i];return s[0]===0&&s[2]===1&&s[3].length===2&&s[3][0]===c.x&&s[3][1]===c.y;}))return p;
}

// The back inks sit under the front ink. A legacy reader draws the same silhouette and a brushed front.
const fallbackPaths=new Map();
function brushLayout(pattern){
 if(fallbackPaths.has(pattern))return fallbackPaths.get(pattern);
 const ctx=document.createElement('canvas').getContext('2d');
 const strokes=pattern.cells.map(c=>{
   const width=Math.min(17,c.width),points=[];
   for(let y=4+width/2;y<250;y+=width*.72){
     const row=[];
     for(let x=3;x<254;x+=2){
       if(ctx.isPointInPath(c.path,x,y)&&ctx.isPointInPath(c.path,x-width*.28,y)&&ctx.isPointInPath(c.path,x+width*.28,y))row.push(x);
     }
     if(row.length){const ends=[row[0],Math.round(y),row[row.length-1],Math.round(y)];if(points.length%8)points.push(ends[2],ends[3],ends[0],ends[1]);else points.push(...ends);}
   }
   return [0,c.ink,width,points.length?points:[c.x,c.y]];
 });
 fallbackPaths.set(pattern,strokes);return strokes;
}
export function patternDrawing(p,color=0){
 const d=C.blank(8,color);d.outline=p.points.slice();
 d.strokes=p.cells.map(c=>[0,c.ink,1,[c.x,c.y]]);
 for(const [tool,ink,width,pts] of brushLayout(p))d.strokes.push([tool,ink,width,pts.slice()]);
 return d;
}
export function regionStroke(d,p,i,back){return d.strokes[(back?0:p.cells.length)+i];}
export function fillRegion(d,p,back,x,y,ink,ctx){
  if(!ctx.isPointInPath(p.cells[0].path,x,y))return;
  for(let i=p.cells.length-1;i>=0;i--)if(ctx.isPointInPath(p.cells[i].path,x,y)){
    const s=regionStroke(d,p,i,back);
    if(!s||s[1]===ink)return;
    const old=s[1];s[1]=ink;return {s,old};
  }
}
export function paintPattern(g,d,p,back){
  for(const [i,c] of p.cells.entries()){
    const ink=regionStroke(d,p,i,back)?.[1]??c.ink;
    g.fillStyle=ink===c.ink?c.tint:C.colors[ink];g.fill(c.path);
  }
  if(p===patterns[3]){
    g.strokeStyle='#745953';g.lineWidth=2;g.lineCap='round';
    g.stroke(new Path2D('M128 155Q126 170 116 164M128 155Q131 170 140 164M45 143L66 147M43 158L65 155M188 146L211 141M188 155L212 159'));
  }
}
// An invisible tape tail in the paper margin stores turns in its pen width. It survives legacy PSQ1 point thinning.
const isTail=s=>s?.[0]===1&&s[1]===9&&s[3].length===4&&s[3][0]===0&&s[3][1]===0&&s[3][2]===1&&s[3][3]===0;
export function wraps(d){const s=d.strokes[d.strokes.length-1];return isTail(s)?s[2]:0;}
export function setWraps(d,n){
  if(wraps(d))d.strokes.pop();
  if(n)d.strokes.push([1,9,n,[0,0,1,0]]);
}

// A strip goes all the way round. Curved margins, gathered ends and narrow reflected folds stay registered on both faces.
export function tapeSurface(g,turns,back=false){
  for(let i=0;i<turns;i++){
    g.save(); g.translate(128,128); g.rotate((back?-1:1)*[-.15,-.10,-.17,-.12,.20,.14,.18,.12][i%8]);
    const y=[-124,-55,1,56,-86,-29,32,74][i%8],h=i%8===0?96:70;
    const strip=new Path2D();strip.moveTo(-160,y+4);strip.bezierCurveTo(-71,y-6,17,y+10,160,y+3);
    strip.lineTo(160,y+h);strip.bezierCurveTo(79,y+h-8,4,y+h+6,-160,y+h+2);strip.closePath();
    g.clip(strip);
    const sheen=g.createLinearGradient(-112,y,108,y+22);
    for(const [s,a] of [[0,.035],[.14,.15],[.24,.024],[.36,.10],[.46,.012],[.75,.018],[.92,.09],[1,.02]])
      sheen.addColorStop(s,'rgba(255,252,248,'+a+')');
    g.fillStyle=sheen;g.fillRect(-160,y-8,320,h+16);
    g.strokeStyle='rgba(255,248,238,.18)';g.lineWidth=.85;g.stroke(strip);
    let seed=7103+7919*i+(back?291:0);
    const rand=()=>(seed=seed*16807%2147483647)/2147483647;
    for(let j=0;j<90;j++){
      const x=(rand()-.5)*218,top=y-4+rand()*24,len=12+rand()*49,bend=(rand()-.5)*9;
      const lean=-x*.10+(rand()-.5)*9,w=.14+rand()**2*.83;
      g.beginPath();g.moveTo(x,top);g.bezierCurveTo(x+bend,top+len*.26,x+lean-bend,top+len*.7,x+lean,top+len);
      g.quadraticCurveTo(x+lean-bend+w*2,top+len*.65,x+w,top+len*.38);g.closePath();
      const gloss=g.createLinearGradient(x,top,x+lean,top+len);gloss.addColorStop(0,'#fff0');gloss.addColorStop(.32,'rgba(255,255,252,'+(.14+rand()*.54)+')');gloss.addColorStop(.71,'rgba(99,62,60,.13)');gloss.addColorStop(1,'#fff0');g.fillStyle=gloss;g.fill();
    }
    g.restore();
  }
}

// Clip a shared triangular grid to the actual outline. The two free antenna tips cannot be built with radial rings.
export function patternMesh(p,verts,uv,index,meta){
  const g=document.createElement('canvas').getContext('2d'),path=p.cells[0].path;
  const inside=(x,y)=>g.isPointInPath(path,x,y);
  const nodes=[],grid=[],cuts=new Map(),faces=[],rim=[];
  const stride=4,n=65;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)grid.push({x:x*stride,y:y*stride,in:inside(x*stride,y*stride),id:y*n+x});
  function vertex(v){if(v.k===undefined){v.k=nodes.length;nodes.push(v);}return v.k;}
  function crossing(a,b){
    const key=Math.min(a.id,b.id)*grid.length+Math.max(a.id,b.id);
    let v=cuts.get(key);if(v)return v;
    let lo=0,hi=1;for(let i=0;i<8;i++){const t=(lo+hi)/2;if(inside(a.x+t*(b.x-a.x),a.y+t*(b.y-a.y))===a.in)lo=t;else hi=t;}
    const t=(lo+hi)/2;v={x:a.x+t*(b.x-a.x),y:a.y+t*(b.y-a.y),edge:true};cuts.set(key,v);rim.push(v);return v;
  }
  function triangle(tri){
    const poly=[];for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3];if(a.in)poly.push(vertex(a));if(a.in!==b.in)poly.push(vertex(crossing(a,b)));}
    for(let j=1;j<poly.length-1;j++)faces.push(poly[0],poly[j],poly[j+1]);
  }
  for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){
    const i=y*n+x,a=grid[i],b=grid[i+1],c=grid[i+n],e=grid[i+n+1];
    triangle([a,c,b]);triangle([b,c,e]);
  }
  const heights=nodes.map(v=>{
    let ds=1e6;for(const r of rim)ds=Math.min(ds,(v.x-r.x)**2+(v.y-r.y)**2);
    const distance=Math.sqrt(ds);
    let depth=.56*Math.sqrt(1-Math.exp(-distance/19));
    if(p===patterns[0]){
      const pinch=Math.exp(-(((v.y-92)/7)**2)); // head seam and the separate stuffed wings
      depth*=1-.49*pinch-.33*Math.exp(-(((v.x-128)/8)**2))*Math.min(1,Math.max(0,(v.y-93)/22));
      if(v.y<45)depth*=.45;
    }
    return [depth,Math.exp(-distance/26)];
  });
  for(let side=0;side<2;side++){
    for(const [i,v] of nodes.entries()){
      const x=(v.x-128)/64,y=(128-v.y)/64,[depth,f]=heights[i],z=side?-depth:depth;
      verts.push(x,y,z);uv.push((side+v.x/256)/2,1-v.y/256);meta.push([x,y,z,f,side,0,0]);
    }
    for(let i=0;i<faces.length;i+=3){const offset=side*nodes.length;index.push(offset+faces[i],offset+faces[i+(side?2:1)],offset+faces[i+(side?1:2)]);}
  }
}
// A soft value change around each paper panel and pinched little folds at the taped perimeter.
const reliefCache=new Map();
export function paperRelief(g,p){
 let sheet=reliefCache.get(p);
 if(!sheet){
   sheet=document.createElement('canvas');sheet.width=sheet.height=512;
   const c=sheet.getContext('2d');c.scale(2,2);c.clip(p.cells[0].path);
   function dome(path,x,y,rx,ry){
     c.save();c.clip(path);c.translate(x,y);c.scale(rx,ry);
     const light=c.createRadialGradient(-.28,-.38,.04,0,0,1.05);
     for(const [t,color] of [[0,'#fff5ea1b'],[.38,'#fff6f309'],[.63,'#330d2000'],[.81,'#38132316'],[.95,'#300f2340'],[1,'#2b112366']])light.addColorStop(t,color);
     c.fillStyle=light;c.fillRect(-4,-4,8,8);c.restore();
   }
   dome(p.cells[0].path,128,144,95,93);
   if(p===patterns[0]){
     dome(p.cells[1].path,87,156,51,77);dome(p.cells[2].path,172,156,49,78);dome(p.cells[10].path,127,71,51,31);
   }
   let seed=99291;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
   for(let i=0;i<p.points.length;i+=2){
     const j=(i+2)%p.points.length,x=p.points[i],y=p.points[i+1],dx=p.points[j]-x,dy=p.points[j+1]-y,d=Math.hypot(dx,dy);
     for(let k=0;k<d/2.6;k++){
       const t=rnd(),sx=x+dx*t,sy=y+dy*t,nx=-dy/(d||1),ny=dx/(d||1),l=3+rnd()**2*18;
       const bend=(rnd()-.5)*3,ex=sx+nx*l+bend,ey=sy+ny*l,w=.3+rnd()*1.25;
       const grad=c.createLinearGradient(sx,sy,ex,ey);grad.addColorStop(0,'#1b0e2255');grad.addColorStop(.40,'#34122528');grad.addColorStop(1,'#33112200');
       c.fillStyle=grad;c.beginPath();c.moveTo(sx,sy);c.quadraticCurveTo(sx+nx*l*.4+bend,sy+ny*l*.45,ex,ey);c.lineTo(sx+dx/d*w,sy+dy/d*w);c.closePath();c.fill();
       c.strokeStyle='rgba(255,244,227,'+(.07+rnd()*.17)+')';c.lineWidth=.34;c.beginPath();c.moveTo(sx+1,sy);c.quadraticCurveTo(sx+nx*l*.3+bend+1,sy+ny*l*.35,ex,ey);c.stroke();
     }
   }
   if(p===patterns[0]){
     // Crimped paper bunches up where a wing meets the head and along each curved lower edge.
     function gather(cell,x0,x1,edgeY,direction,count){
       c.save();c.clip(cell.path);
       for(let i=0;i<count;i++){
         const t=rnd(),x=x0+(x1-x0)*t,y=edgeY(t)+(rnd()-.5)*5;
         const length=direction*(4+rnd()**1.6*30),lean=(.5-t)*length*.35+(rnd()-.5)*6;
         const width=.25+rnd()**1.4*1.25,bend=(rnd()-.5)*3;
         const crease=new Path2D();crease.moveTo(x,y);crease.bezierCurveTo(x+bend,y+length*.24,x+lean-bend,y+length*.65,x+lean,y+length);
         const shade=c.createLinearGradient(x,y,x+lean,y+length);shade.addColorStop(0,'#251a2450');shade.addColorStop(.5,'#20171e33');shade.addColorStop(1,'#33182200');
         c.strokeStyle=shade;c.lineWidth=width*1.5;c.stroke(crease);
         const gleam=c.createLinearGradient(x,y,x+lean,y+length);gleam.addColorStop(0,'#fff7e912');gleam.addColorStop(.25,'rgba(255,245,229,'+(.16+rnd()*.41)+')');gleam.addColorStop(.76,'#fff5eb19');gleam.addColorStop(1,'#fff0');
         c.save();c.translate(width*.65,0);c.lineWidth=width*.66;c.strokeStyle=gleam;c.stroke(crease);c.restore();
       }
       c.restore();
     }
     gather(p.cells[10],78,178,t=>86+9*Math.sin(t*Math.PI),-1,145);
     for(const [i,x0,x1] of [[1,38,124],[2,136,217]]){
       gather(p.cells[i],x0,x1,t=>181+49*Math.sin((i===1?t:1-t)*Math.PI*.52),-1,112);
       gather(p.cells[i],x0,x1,t=>86+38*(i===1?(1-t)**2:t*t),1,86);
     }
   }
   reliefCache.set(p,sheet);
 }
 g.drawImage(sheet,0,0,256,256);
}
