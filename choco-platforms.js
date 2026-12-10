// Slime Lab · Chocolate Tower, three.js r170. Local +Y is the landing normal.
import * as T from './three.module.min.js';

const TAU = Math.PI * 2;
function random(seed) {
  return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
}

// A repeatable albedo tile. Each factory owns its texture and can be disposed independently.
export function createDessertTexture(surface = 'chocolate') {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const rng = random(1947);
  const grain = { cookie: 32, powder: 14, sugar: 16, chocolate: 9, shell: 5 }[surface] ?? 5;
  const pixels = ctx.createImageData(256, 256);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const value = 255 - Math.round(rng() * grain);
    pixels.data.set([value, value, value, 255], i);
  }
  ctx.putImageData(pixels, 0, 0);
  if (surface === 'chocolate') {
    for (let i=0; i<260; i++) {
      const x=rng()*256, y=rng()*256;
      ctx.beginPath(); ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+3,y-1,x+4+rng()*12,y-1-rng()*2);
      ctx.strokeStyle='rgba(116,87,68,.08)'; ctx.lineWidth=.3+rng()*.7; ctx.stroke();
    }
  }
  if (surface === 'shell') {
    // Spiral pinstripes end at exactly the same height on both sides of the UV seam.
    for (let i = -3; i < 12; i++) {
      ctx.beginPath();
      for (let x = 0; x <= 256; x += 2) {
        const y = i * 36 + 18 * Math.sin(x / 256 * TAU + i * .15);
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = 'rgba(102,61,36,.31)'; ctx.lineWidth = 4; ctx.stroke();
      ctx.translate(0, -3); ctx.strokeStyle = 'rgba(255,247,222,.6)'; ctx.lineWidth = 2; ctx.stroke(); ctx.translate(0, 3);
    }
  }
  if (['cookie', 'powder', 'sugar'].includes(surface)) {
    const cookie = surface === 'cookie';
    for (let i = 0; i < (cookie ? 1750 : 2300); i++) {
      const x = rng()*256, y = rng()*256, r = .18 + rng()*(cookie ? 1.8 : .85);
      ctx.fillStyle = cookie ? 'rgba(63,39,33,.33)' : 'rgba(134,104,96,.13)';
      ctx.beginPath(); ctx.ellipse(x,y,r*1.25,r,.35,0,TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.72)'; ctx.fillRect(x-r*.6,y+r*.7,r*1.3,.7);
    }
  }
  if (surface === 'bonbon') {
    // Left half carries the shell stripes, the right half carries the caramel's flow lines.
    const stripe=createDessertTexture('shell');
    ctx.drawImage(stripe.image,0,0,128,256); stripe.dispose();
    ctx.save(); ctx.beginPath();ctx.rect(128,0,128,256);ctx.clip();
    for(let j=0;j<44;j++){
      const x=125+rng()*145, y=rng()*270;
      ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x-13,y+18,x+14,y+38,x+5,y+56);
      ctx.strokeStyle='rgba(127,77,37,.09)';ctx.lineWidth=1+rng()*3;ctx.stroke();
    }
    ctx.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

// All parts are appended to one index buffer. Duplicated UV seams have welded normals.
class Pastry {
  constructor() { this.p=[]; this.uv=[]; this.c=[]; this.indices=[]; this.seams=[]; }
  vertex(x,y,z,color,u,v) {
    this.p.push(x,y,z); this.uv.push(u,v); this.c.push(color.r,color.g,color.b);
    return this.p.length/3-1;
  }
  rings(contours, shades, { cap=true, wrap=true, floor=true }={}) {
    const rows=[];
    for (let j=0;j<contours.length;j++) {
      const pts=contours[j], n=pts.length, row=[];
      const shade=new T.Color(Array.isArray(shades)?shades[j]:shades);
      for(let k=0;k<n+(wrap?1:0);k++) {
        const [x,y,z]=pts[k%n];
        row.push(this.vertex(x,y,z,shade,k/(wrap?n:n-1),j/(contours.length-1)));
      }
      if(wrap) this.seams.push([row[0],row.at(-1)]);
      if(j) for(let k=0;k<row.length-1;k++) {
        const a=rows[j-1][k], b=rows[j-1][k+1];
        this.indices.push(a,row[k],b,row[k],row[k+1],b);
      }
      rows.push(row);
    }
    if(cap) this.cap(contours.at(-1),Array.isArray(shades)?shades.at(-1):shades,true);
    if(floor) this.cap(contours[0],Array.isArray(shades)?shades[0]:shades,false);
  }
  cap(points,shade,top) {
    const color=new T.Color(shade);
    const outline=points.map(([x,,z])=>new T.Vector2(x,z));
    const verts=points.map(([x,y,z])=>this.vertex(x,y,z,color,x+.5,z+.5));
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline,[])) {
      this.indices.push(verts[a],verts[top?c:b],verts[top?b:c]);
    }
  }
  finish(surface, options={}, rectangular=false, keep=false) {
    const g=new T.BufferGeometry();
    for(const [name,v,n] of [['position',this.p,3],['color',this.c,3],['uv',this.uv,2]]) {
      g.setAttribute(name,new T.Float32BufferAttribute(v,n));
    }
    g.setIndex(this.indices); g.computeVertexNormals();
    const normals=g.attributes.normal;
    const a=new T.Vector3(),b=new T.Vector3();
    for(const [i,j] of this.seams) {
      a.fromBufferAttribute(normals,i).add(b.fromBufferAttribute(normals,j)).normalize();
      normals.setXYZ(i,a.x,a.y,a.z); normals.setXYZ(j,a.x,a.y,a.z);
    }
    g.computeBoundingBox();
    const box=g.boundingBox.clone(), size=box.getSize(new T.Vector3());
    if(keep) {} else if(rectangular) {
      g.translate(-(box.max.x+box.min.x)/2,-box.max.y,-(box.max.z+box.min.z)/2);
      g.scale(1/size.x,1,1/size.z);
    } else {
      let radius=0;
      for(let i=0;i<this.p.length;i+=3) radius=Math.max(radius,Math.hypot(this.p[i],this.p[i+2]));
      g.translate(0,-box.max.y,0); g.scale(1/radius,1,1/radius);
    }
    g.computeBoundingBox(); g.computeBoundingSphere();
    const map=createDessertTexture(surface);
    const relief={cookie:.011,powder:.012,sugar:.008,chocolate:.002,shell:.001,bonbon:.002}[surface];
    const material=new T.MeshPhysicalMaterial({map,bumpMap:map,bumpScale:relief,vertexColors:true,
      roughness:.35,clearcoat:.25,clearcoatRoughness:.27,...options});
    return {geometry:g,material};
  }
}

function circle(n,fn) {return Array.from({length:n},(_,i)=>fn(TAU*i/n,i));}
function rectangle(w,d,r,segments=4) {
  r=Math.min(r,w/2-.00001,d/2-.00001);
  const pts=[];
  for(let c=0;c<4;c++) {
    const cx=(c===0||c===3?1:-1)*(w/2-r), cz=(c<2?1:-1)*(d/2-r);
    for(let k=0;k<=segments;k++) {
      const t=(c+k/segments)*Math.PI/2;
      pts.push([cx+r*Math.cos(t),cz+r*Math.sin(t)]);
    }
  }
  return pts;
}
// Each profile row is [height, width multiplier, depth multiplier].
function pillow(m,x,z,w,d,r,profile,colors,angle=0,segments=4) {
  const cs=Math.cos(angle), sn=Math.sin(angle);
  m.rings(profile.map(([y,s,t=s])=>rectangle(w*s,d*t,r*Math.min(s,t),segments).map(([a,b])=>
    [x+a*cs-b*sn,y,z+a*sn+b*cs])),colors);
}

export function createChocolateBar({broken=false}={}) {
  const m=new Pastry();
  for(let half=0;half<2;half++) {
    const sign=half*2-1;
    const x=sign*(broken?.257:.25), dz=broken?sign*.018:0, angle=broken?sign*.024:0;
    if(broken) {
      // Fracture face follows an irregular path through the central groove.
      const path=[[0,-.49],[.47,-.49],[.49,-.46],[.49,.46],[.47,.49],[0,.49],
        [.013,.32],[-.012,.22],[.017,.08],[-.012,-.05],[.012,-.22],[-.008,-.34]];
      const rows=[[-.215,.98],[-.196,1],[-.095,1],[-.073,.98]].map(([y,s])=>
        path.map(([a,b])=>[sign*(a*s+.018),y,sign*b*s+dz]));
      m.rings(rows,['#d2c7c1','#e5dcd6','#f0e7e1','#d8cac4']);
    } else if(half===0) {
      pillow(m,0,0,1,1,.043,[[-.215,.965],[-.198,1],[-.105,1],[-.084,.983]],['#d9d0cb','#f1e9e4','#faf4f0','#e8ddd8']);
    }
    for(let col=0;col<2;col++) for(let row=0;row<2;row++) {
      pillow(m,x+(col-.5)*.246,dz+(row-.5)*.492,.243,.483,.034,
        [[-.112,1],[-.081,1],[-.026,.904],[-.009,.85],[-.002,.775],[0,.68]],['#dfd3cc','#eee5df','#fffaf7','#fffaf4','#fffdf9','#fffdf9'],angle);
    }
  }
  return m.finish('chocolate',{roughness:.29,clearcoat:.34},true);
}

// 밟으면 칸마다 쩍 갈라지는 판 초콜릿(12/06): 조각 8개는 따로 움직이고, 밑에는 캐러멜이 깔려 틈으로 보여요.
// 좌표는 통째 판 초콜릿과 같아요(윗면 y=0, 가로·세로 1).
export function createChocolateBreak() {
  const chunks=[]; let material=null;
  const slab=[[-.215,.955],[-.196,1],[-.095,1],[-.08,.975]], slabC=['#d2c7c1','#e5dcd6','#f0e7e1','#d8cac4'];
  const cell=[[-.112,1],[-.081,1],[-.026,.904],[-.009,.85],[-.002,.775],[0,.68]], cellC=['#dfd3cc','#eee5df','#fffaf7','#fffaf4','#fffdf9','#fffdf9'];
  for(let col=0;col<4;col++) for(let row=0;row<2;row++) {
    const m=new Pastry();
    pillow(m,0,0,.246,.488,.02,slab,slabC);
    pillow(m,0,0,.236,.478,.034,cell,cellC);
    const r=m.finish('chocolate',{roughness:.29,clearcoat:.34},true,true);
    if(!material) material=r.material; else { r.material.map?.dispose(); r.material.dispose(); }
    chunks.push({geometry:r.geometry,cx:(col-1.5)*.2475,cz:(row-.5)*.492});
  }
  const c=new Pastry();
  pillow(c,0,0,.93,.93,.06,[[-.205,.98],[-.195,1],[-.13,1],[-.118,.97]],['#7a3510','#a9561a','#d98b32','#eaa448']);
  for(const x of [-.2475,0,.2475]) pillow(c,x,0,.07,.9,.03,[[-.125,1],[-.08,.85],[-.055,.55]],['#c97624','#eba446','#ffc967']);
  pillow(c,0,0,.9,.07,.03,[[-.125,1],[-.08,.85],[-.055,.55]],['#c97624','#eba446','#ffc967']);
  const caramel=c.finish('chocolate',{roughness:.16,clearcoat:.95,clearcoatRoughness:.08,emissive:0x6a3200,emissiveIntensity:.35},true,true);
  return {chunks,material,caramel};
}

// Hand-drawn confectioner's lettering, including inset counters for A/B/D.
function letter(m,char,cx,cz,angle,top) {
  const s=new T.Shape();
  const hole=(draw)=>{const h=new T.Path();draw(h);s.holes.push(h);};
  if(char==='A') {
    [[0,0],[.35,1],[.65,1],[1,0],[.73,0],[.64,.27],[.36,.27],[.27,0]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));
    hole(h=>{h.moveTo(.43,.47);h.lineTo(.57,.47);h.lineTo(.5,.74);h.closePath();});
  } else if(char==='B') {
    s.moveTo(.06,0);s.lineTo(.06,1);s.lineTo(.54,1);s.bezierCurveTo(.99,1,1.05,.66,.75,.53);
    s.bezierCurveTo(1.1,.42,1.03,0,.55,0);s.closePath();
    for(const y of [.19,.61]) hole(h=>{h.moveTo(.34,y);h.lineTo(.52,y);h.bezierCurveTo(.76,y,.78,y+.2,.52,y+.2);h.lineTo(.34,y+.2);h.closePath();});
  } else if(char==='C') {
    s.moveTo(.96,.83);s.bezierCurveTo(.61,1.21,-.01,1.02,.02,.5);s.bezierCurveTo(.01,-.06,.65,-.19,.97,.16);
    s.lineTo(.78,.34);s.bezierCurveTo(.48,.12,.29,.27,.29,.5);s.bezierCurveTo(.28,.76,.53,.89,.78,.68);s.closePath();
  } else {
    s.moveTo(.05,0);s.lineTo(.05,1);s.lineTo(.47,1);s.bezierCurveTo(1.14,1,1.15,0,.47,0);s.closePath();
    hole(h=>{h.moveTo(.33,.2);h.lineTo(.48,.2);h.bezierCurveTo(.84,.2,.84,.8,.48,.8);h.lineTo(.33,.8);h.closePath();});
  }
  const g=new T.ExtrudeGeometry(s,{depth:.035,bevelEnabled:true,bevelSize:.018,bevelThickness:.008,bevelSegments:1,curveSegments:4});
  const p=g.attributes.position, color=new T.Color('#fff1c3'), base=m.p.length/3;
  for(let i=0;i<p.count;i++) {
    const a=(p.getX(i)-.5)*.145,b=(.5-p.getY(i))*.31;
    m.vertex(cx+a*Math.cos(angle)-b*Math.sin(angle),top+p.getZ(i)*.42,cz+a*Math.sin(angle)+b*Math.cos(angle),color,p.getX(i),p.getY(i));
    m.indices.push(base+i);
  }
  g.dispose();
}
export function createAlphabetBlocks() {
  const m=new Pastry();
  pillow(m,0,0,1,.91,.07,[[-.48,.95],[-.46,1],[-.398,1],[-.38,.96]],['#542d24','#714031','#8a5141','#714032']);
  for(let i=0;i<4;i++) {
    const x=(i-1.5)*.242,z=[.105,-.115,.09,-.1][i],rot=[.052,-.055,.045,-.03][i], top=[-.025,0,-.018,-.01][i];
    pillow(m,x,z,.235,.63,.048,[[-.39,.94],[-.35,1],[top-.045,1],[top-.012,.922],[top,.846]],
      ['#4a2822','#734031','#874b36','#975b41','#8e523a'],rot);
    letter(m,'ABCD'[i],x,z,rot,top);
  }
  return m.finish('chocolate',{roughness:.38},true);
}

export function createChocoDome({broken=false}={}) {
  const m=new Pastry(), n=40;
  const heights=[-.90,-.865,-.77,-.64,-.48,-.33,-.20,-.11,-.052,-.018,0];
  function point(j,k,inner=false) {
    const y=heights[j], h=(y+.88)/.88;
    const r=(j===0?.962:Math.sqrt(Math.max(.00015,1-Math.max(0,h)**2)))*(inner?.91:1);
    const wobble=[0,.04,-.04,.09,-.07,.05,-.08,.06,-.04,.02,0][j];
    const t=broken ? (1.13+wobble)+(TAU-1.23-2*wobble)*k/n : TAU*k/n;
    return [r*Math.cos(t),inner?-.895+(y+.9)*.9:y,r*Math.sin(t)];
  }
  const rows=heights.map((_,j)=>Array.from({length:broken?n+1:n},(_,k)=>point(j,k)));
  m.rings(rows,broken?'#82472e':'#ffffff',{wrap:!broken,cap:!broken,floor:!broken});
  if(broken) {
    // Visible caramel fills the missing sector. Raised shell edges remain proud of the filling.
    for(let i=0;i<m.uv.length;i+=2)m.uv[i]=.009+.482*m.uv[i];
    const fillingStart=m.uv.length;
    const caramel=heights.map((_,j)=>Array.from({length:15},(_,k)=>{
      const a=point(j,0,true), b=point(j,n,true);
      const t=Math.atan2(b[2],b[0])+(Math.atan2(a[2],a[0])-Math.atan2(b[2],b[0]))*k/14;
      const r=Math.hypot(a[0],a[2])*(1+.026*Math.sin(k*.8+j*.58)*Math.sin(k/14*Math.PI));
      return [r*Math.cos(t),a[1],r*Math.sin(t)];
    }));
    m.rings(caramel,heights.map((_,j)=>j<3?'#ac511b':j<7?'#c8762c':'#dc934a'),{wrap:false,cap:false,floor:false});
    for(const [k,edge] of [[0,14],[n,0]]) {
      const bridge=heights.map((_,j)=>{
        const a=point(j,k), c=caramel[j][edge];
        const outside=[a[0]*.969,a[1]-.008,a[2]*.969];
        return k===0?[c,outside,a]:[a,outside,c];
      });
      m.rings(bridge,'#946047',{wrap:false,cap:false,floor:false});
    }
    // Close both boundaries, including the recessed part of the filling visible from below.
    m.cap([...rows[0],...caramel[0]],'#71432e',false);
    m.cap([...rows.at(-1),...caramel.at(-1)],'#7b4833',true);
    for(let i=fillingStart;i<m.uv.length;i+=2)m.uv[i]=.51+.48*m.uv[i];
  }
  return m.finish(broken?'bonbon':'shell',broken?{color:0xffffff,side:T.DoubleSide,roughness:.29}:{roughness:.245,clearcoat:.48});
}

export function createMarshmallow() {
  const m=new Pastry();
  const profile=[[-.80,.73],[-.783,.86],[-.735,.945],[-.65,.988],[-.48,1],[-.28,.991],[-.166,.968],[-.095,.928],[-.045,.83],[-.021,.64],[-.022,.39],[-.036,.15]];
  const rows=profile.map(([y,r],j)=>circle(44,t=>{
    const f=1+.024*Math.sin(3*t+.8+j*.09)+.016*Math.sin(2*t-.6)-.062*Math.max(0,Math.cos(t+.48))**8;
    const lift=.046*Math.sin(t+.55)*r+.018*Math.sin(3*t+.2)*r;
    return [Math.cos(t)*r*f+.070*(y+.4),y+lift*Math.sin(Math.PI*j/(profile.length-1)),Math.sin(t)*r*f*.975];
  }));
  m.rings(rows,profile.map((_,j)=>j<3?'#e5d5cd':j<7?'#f6e9df':'#fffaf1'));
  return m.finish('powder',{roughness:.88,clearcoat:0,sheen:.3,sheenRoughness:.92,sheenColor:0xffe8de});
}

export function createGummy() {
  const m=new Pastry(), rng=random(818);
  const profile=[[-.72,.77],[-.69,.91],[-.62,.985],[-.48,1],[-.29,.96],[-.145,.88],[-.068,.765],[-.022,.56],[0,.31],[-.012,.10]];
  function spot(y,r,t) {
    const f=r*(1+.045*Math.cos(t*7+.5)+.026*Math.sin(t*3-.3));
    return [f*Math.cos(t),y+.012*Math.sin(t*3)*r,f*Math.sin(t)*.96];
  }
  m.rings(profile.map(([y,r])=>circle(56,t=>spot(y,r,t))),['#d9a38d','#f3c4a5','#ffdeba','#ffe4c8','#ffe9d2','#ffefda','#fff4df','#fff6e5','#ffefdb','#ffe5c0']);
  // Low relief sugar grains catch the light individually, even with one material.
  for(let i=0;i<230;i++) {
    const j=2+Math.floor(rng()*6), v=rng(), a=profile[j], b=profile[j+1],t=rng()*TAU;
    const [x,y,z]=spot(a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v,t);
    const r=.009+.012*rng(), up=j>5?.85:.26, normal=new T.Vector3(Math.cos(t)*(1-up),up,Math.sin(t)*(1-up)).normalize();
    const center=new T.Vector3(x,y,z), tangent=new T.Vector3(-Math.sin(t),0,Math.cos(t)), bitangent=new T.Vector3().crossVectors(normal,tangent);
    const col=new T.Color(i%4?'#fff7eb':'#fff').multiplyScalar(1.85+rng()*.8), ids=[];
    for(const [s,h] of [[1,0],[0,1],[-1,0],[0,-1]]) {
      const p=center.clone().addScaledVector(tangent,s*r).addScaledVector(bitangent,h*r*.78);
      ids.push(m.vertex(p.x,p.y,p.z,col,.5,.5));
    }
    const q=center.addScaledVector(normal,.006+r*.35), tip=m.vertex(q.x,q.y,q.z,col,.5,.5);
    for(let k=0;k<4;k++) m.indices.push(ids[k],ids[(k+1)%4],tip);
  }
  return m.finish('sugar',{roughness:.26,clearcoat:.62,clearcoatRoughness:.18,transmission:.39,thickness:.65,ior:1.42});
}

export function createIceCreamBar() {
  const m=new Pastry();
  pillow(m,.293,0,.435,.217,.10,[[-.154,.94,.9],[-.146,1],[-.099,1],[-.09,.96,.92]],['#b17a4f','#c3915c','#daa66e','#e5ba83']);
  // Fine grain in the exposed birch handle.
  for(let i=0;i<5;i++){
    const z=(i-2)*.028;
    pillow(m,.387+i%2*.017,z,.105-(i%3)*.013,.004,.001,[[-.092,1],[-.089,1]],'#cda572',.02*(i-2),1);
  }
  pillow(m,-.135,0,.747,1,.234,[[-.255,.86,.79],[-.24,.932,.91],[-.205,.985,.98],[-.15,1],[-.083,.995],[-.039,.964,.945],[-.018,.895,.832],[-.012,.80,.69]],
    ['#502d23','#5f362b','#6c3d2e','#754231','#7d4935','#87503b','#915a43','#90563c'],0,7);
  // Raised ribbons follow the curved shoulder of the coating.
  for(let k=0;k<3;k++) {
    const rows=Array.from({length:23},(_,j)=>{
      const z=-.455+j*.91/22, x=-.27+k*.085+.15*z+.018*Math.sin(z*6+k*.25);
      const y=-.012-Math.max(0,Math.abs(z)-.32)**2*2.55;
      return circle(8,t=>[x+Math.cos(t)*.0105,y+Math.sin(t)*.0105,z]).reverse();
    });
    m.rings(rows,'#784433',{cap:false,floor:false});
  }
  const rng=random(628);
  for(let k=0;k<22;k++){
    const x=-.13+rng()*.26,z=(rng()-.5)*.58,r=.006+.009*rng(),t=rng()*TAU;
    m.rings([[-.014,r],[.001+r*.25,r*.62]].map(([y,rr])=>circle(5,a=>
      [x+rr*Math.cos(t+a),y,z+rr*1.4*Math.sin(t+a)])),k%4?'#704331':'#b1845a',{floor:false});
  }
  return m.finish('chocolate',{roughness:.34},true);
}

export function createSandwichCookie() {
  const m=new Pastry(), n=48;
  function biscuit(y) {
    const p=[[0,.89],[.012,.954],[.036,.991],[.073,1],[.114,.988],[.141,.947],[.151,.885],[.147,.84]];
    m.rings(p.map(([h,r])=>circle(n,(t,i)=>{
      const f=r*(1+.016*Math.cos(24*t)+.004*Math.sin(5*t+.6));
      return [f*Math.cos(t),y+h+.002*Math.sin(i*1.34),f*Math.sin(t)];
    })),['#281c19','#382523','#442e29','#4c332d','#543730','#654238','#593a30','#482d27']);
  }
  biscuit(-.46);
  m.rings([[-.328,.85],[-.312,.919],[-.285,.936],[-.25,.923],[-.207,.935],[-.181,.906],[-.167,.84]].map(([y,r])=>circle(36,t=>{
    const f=r*(1+.017*Math.sin(5*t+.4)+.012*Math.sin(3*t));
    return [Math.cos(t)*f,y+.008*Math.sin(3*t+.25),Math.sin(t)*f];
  })),['#e3c7a5','#f0d8b8','#fff0d1','#fff6dc','#ffedcc','#f1dbbd','#dfc4a5']);
  biscuit(-.19);
  // A six-petal cocoa blossom. Each petal tapers at the root and leans clockwise.
  for(let k=0;k<6;k++) {
    const theta=k*TAU/6;
    const make=(scale,height)=>circle(12,t=>{
      const l=Math.cos(t), a=.40+scale*.307*l, b=.074*l+scale*.151*Math.sin(t)*(.9+.3*l);
      return [a*Math.cos(theta)-b*Math.sin(theta),height+.008*Math.sin(t)*scale,a*Math.sin(theta)+b*Math.cos(theta)];
    });
    m.rings([make(1,-.047),make(.96,-.026),make(.81,-.01),make(.54,-.012)],['#38231c','#58372c','#794c3b','#674032'],{floor:false});
  }
  m.rings([[-.043,.146],[-.014,.139],[0,.101]].map(([y,r])=>circle(20,t=>[r*Math.cos(t),y,r*Math.sin(t)])),['#613a31','#95604e','#a06b51'],{floor:false});
  for(let k=0;k<18;k++){
    const a=k*TAU/18, x=.786*Math.cos(a),z=.786*Math.sin(a);
    m.rings([[-.044,.029],[-.026,.021]].map(([y,r])=>circle(6,t=>
      [x+r*Math.cos(t),y,z+r*Math.sin(t)])),['#593b30','#78513e'],{floor:false});
  }
  return m.finish('cookie',{roughness:.86,clearcoat:0});
}
