import * as THREE from './three.module.min.js';

const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const P=(x,y)=>new THREE.Vector2(x,y);
export const coreRadius=.934, coatRadius=.951, membraneRadius=1.022;
const R=coatRadius, thickness=.038;
const random=(a,b)=>a+(b-a)*Math.random();

// Clip in the tangent plane. A straight bisector projects back to a great circle.
function clip(poly,a,b,c){
  const out=[];
  for(let i=0;i<poly.length;i++){
    const p=poly[i],q=poly[(i+1)%poly.length];
    const h=p.x*a+p.y*b+c,k=q.x*a+q.y*b+c;
    if(h>=0)out.push(p);
    if((h<0)!==(k<0))out.push(p.clone().lerp(q,h/(h-k)));
  }
  return out;
}
function center(poly){
  return poly.reduce((v,p)=>v.add(p),P(0,0)).divideScalar(poly.length);
}
// Long chord cuts leave a mix of broad plates and narrow, pointed offcuts.
function divide(poly,axis,fraction){
  const values=poly.map(p=>axis.dot(p));
  const low=Math.min(...values),high=Math.max(...values),d=low+(high-low)*fraction;
  return [clip(poly,axis.x,axis.y,-d),clip(poly,-axis.x,-axis.y,d)];
}
// Adjacent cells can split at different points on the same great-circle edge.
// Include their shared cut ends before subdivision so the clay stays watertight.
function edgeSamples(a,b,corners){
  const normal=a.clone().cross(b).normalize(),forward=normal.clone().cross(a);
  const angle=Math.atan2(forward.dot(b),a.dot(b)),cuts=[{t:0,n:a},{t:angle,n:b}];
  for(const n of corners){
    if(Math.abs(n.dot(normal))>1e-7)continue;
    const t=Math.atan2(forward.dot(n),a.dot(n));
    if(t>1e-7&&t<angle-1e-7)cuts.push({t,n});
  }
  cuts.sort((u,v)=>u.t-v.t);
  const samples=[a];
  for(let j=1;j<cuts.length;j++){
    const lo=cuts[j-1],hi=cuts[j],arc=hi.t-lo.t;
    if(arc<1e-7)continue;
    const steps=Math.ceil(arc/.066);
    for(let k=1;k<=steps;k++)samples.push(lo.n.clone().lerp(hi.n,k/steps).normalize());
  }
  return samples;
}

export function newShell(){
  const parts=[],vertices=[],normals=[],faces=[],ids=[],anchors=[],bands=[],waxFaces=[],skinFaces=[];
  const bondDirection=V(random(-.40,.40),random(-.36,.36),1).normalize();
  const sites=Array.from({length:42},(_,i)=>{
    const z=1-2*(i+random(.15,.85))/42,r=Math.sqrt(1-z*z),a=2.399963*i+random(-.18,.18);
    return V(r*Math.cos(a),r*Math.sin(a),z);
  });
  function vertex(n,r,normal,face,part,band=0){
    vertices.push(n.x*r,n.y*r,n.z*r);normals.push(normal.x,normal.y,normal.z);
    faces.push(face);ids.push(part.id);part.center.toArray(anchors,anchors.length);bands.push(band);
    return ids.length-1;
  }
  for(const site of sites){
    const u=V(0,Math.abs(site.y)<.9?1:0,Math.abs(site.y)<.9?0:1).cross(site).normalize(),v=site.clone().cross(u);
    const project=p=>site.clone().addScaledVector(u,p.x).addScaledVector(v,p.y).normalize();
    let outline=[P(-1,-1),P(1,-1),P(1,1),P(-1,1)];
    for(const other of sites){
      if(other===site||other.dot(site)<.40)continue;
      const d=site.clone().sub(other);outline=clip(outline,u.dot(d),v.dot(d),site.dot(d));
    }
    const angle=random(0,Math.PI),axis=P(Math.cos(angle),Math.sin(angle));
    let polygons=[outline];
    if(Math.random()<.91)polygons=divide(outline,axis,random(.29,.63));
    if(polygons.length===2&&Math.random()<.73){
      const cross=angle+random(.65,1.96);
      polygons.push(...divide(polygons.shift(),P(Math.cos(cross),Math.sin(cross)),random(.32,.70)));
    }
    if(Math.random()<.55){
      const cut=angle+random(.8,2.4);
      polygons.push(...divide(polygons.pop(),P(Math.cos(cut),Math.sin(cut)),random(.18,.32)));
    }
    for(const poly of polygons){
      const mid=center(poly),n=project(mid),corners=poly.map(project);
      const inPatch=Math.abs(n.dot(bondDirection))>.889;
      const bonded=inPatch||Math.random()<.22;
      parts.push({
        id:parts.length,center:n,corners,reach:Math.max(...corners.map(c=>c.distanceTo(n))),
        strength:random(.72,1.50),yieldLoad:bonded?random(1.8,3.6):random(.45,1.45),
        maxOpening:bonded?random(.24,.55):random(.72,1),load:0,opening:0,target:0
      });
    }
  }
  const corners=parts.flatMap(p=>p.corners);
  for(const part of parts){
    const n=part.center;
    const top=vertex(n,R,n,0,part),bottom=vertex(n,R-thickness,n.clone().negate(),1,part);
    const rings=Math.max(2,Math.ceil(part.reach/.064));
    for(let i=0;i<part.corners.length;i++){
      const a=part.corners[i],b=part.corners[(i+1)%part.corners.length];
      const side=b.clone().cross(a).normalize();
      let last=null;
      for(const edge of edgeSamples(a,b,corners)){
        const rowTop=[top],rowBottom=[bottom];
        for(let j=1;j<=rings;j++){
          const dir=n.clone().lerp(edge,j/rings).normalize();
          rowTop.push(vertex(dir,R,dir,0,part));
          rowBottom.push(vertex(dir,R-thickness,dir.clone().negate(),1,part));
        }
        const wall=[vertex(edge,R,side,.72,part),vertex(edge,R-thickness,side,.93,part)];
        // The buried skin uses the wax face's exact vertices and triangles.
        // The exposed strip joins that skin to the common seam between plates.
        const strip=[rowTop[rings]];
        for(const band of [.24,.59,1])strip.push(vertex(edge,R,edge,0,part,band));
        if(last){
          for(let j=0;j<rings;j++){
            const face=[last.top[j],last.top[j+1],rowTop[j+1]];
            if(j)face.push(last.top[j],rowTop[j+1],rowTop[j]);
            skinFaces.push(...face);waxFaces.push(...face);
            waxFaces.push(last.bottom[j],rowBottom[j+1],last.bottom[j+1]);
            if(j)waxFaces.push(last.bottom[j],rowBottom[j],rowBottom[j+1]);
          }
          waxFaces.push(last.wall[0],last.wall[1],wall[1],last.wall[0],wall[1],wall[0]);
          for(let j=0;j<strip.length-1;j++)
            skinFaces.push(last.strip[j],last.strip[j+1],strip[j+1],last.strip[j],strip[j+1],strip[j]);
        }
        last={top:rowTop,bottom:rowBottom,wall,strip};
      }
    }
  }
  const geo=new THREE.BufferGeometry(),skin=new THREE.BufferGeometry();
  for(const [key,data,size] of [['position',vertices,3],['normal',normals,3],['cutFace',faces,1],
    ['pieceId',ids,1],['anchor',anchors,3],['band',bands,1]]){
    const attribute=new THREE.Float32BufferAttribute(data,size);
    geo.setAttribute(key,attribute);skin.setAttribute(key,attribute);
  }
  geo.setIndex(waxFaces);skin.setIndex(skinFaces);
  // XYZ is the initial fracture direction per unit patch width. W is
  // the persistent opening of the crack. Plates have no separate rigid pose.
  const data=new Float32Array(parts.length*4),active=new Set();
  const bonds=new THREE.DataTexture(data,1,parts.length,THREE.RGBAFormat,THREE.FloatType);
  bonds.needsUpdate=true;
  function crack(point,power){
    let coarse=0,fine=0;
    for(const p of parts){
      const dist=p.center.distanceTo(point),radius=.42+p.reach*.62+power*.25;
      if(dist>=radius||p.target>=p.maxOpening-.001)continue;
      if(!p.load){
        const tilt=point.clone().addScaledVector(p.center,-point.dot(p.center));
        if(tilt.lengthSq()<1e-6)tilt.copy(p.corners[0]).addScaledVector(p.center,-p.corners[0].dot(p.center));
        tilt.normalize().multiplyScalar(1/Math.max(.08,p.reach)).toArray(data,4*p.id);
      }
      const previous=p.load;
      p.load+=(.39+.80*power)*(1-dist/radius)**.67/p.strength;
      p.target=p.maxOpening*(1-Math.exp(-.80*(p.load/p.yieldLoad)**1.7));
      if(previous<p.yieldLoad&&p.load>=p.yieldLoad)fine++;
      else coarse++;
      active.add(p);
    }
    return {coarse,fine};
  }
  function step(dt){
    if(!active.size)return false;
    const follow=1-Math.exp(-20*dt);
    for(const p of active){
      p.opening+=(p.target-p.opening)*follow;
      if(p.target-p.opening<.0004){p.opening=p.target;active.delete(p);}
      data[4*p.id+3]=p.opening;
    }
    bonds.needsUpdate=true;
    return active.size>0;
  }
  return {geo,skin,crack,step,bonds,count:parts.length};
}
