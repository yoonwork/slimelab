import * as T from './three.module.min.js';
import {waterBeads} from './balloonpop3d-beads.js';

const tau=2*Math.PI;
const pose=new T.Object3D();
function confine(p,margin){
  // Rounded rectangle shared by the bead bed, rolling beads and rubber fragments.
  const x=Math.max(-1.07,Math.min(1.07,p.x)),y=Math.max(-2.61,Math.min(2.61,p.y));
  const dx=p.x-x,dy=p.y-y,r=.99-margin,d2=dx*dx+dy*dy;
  if(d2<=r*r)return true;
  const inv=1/Math.sqrt(d2),nx=dx*inv,ny=dy*inv;
  p.x=x+r*nx;p.y=y+r*ny;
  const out=p.vx*nx+p.vy*ny;
  if(out>0){p.vx-=1.36*out*nx;p.vy-=1.36*out*ny;}
  return false;
}
function strip(){
  // A curled, uneven patch of latex, with a torn edge.
  const g=new T.PlaneGeometry(2,1,6,3),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i);
    p.setXYZ(i,x,y*(.68+.28*Math.cos(3*x)+.22*Math.sin(9*x+4*y)),.45*x*x+.12*Math.sin(5*x+2*y));
  }
  g.computeVertexNormals();return g;
}


export function fillings(scene){
  const beads=waterBeads(scene,confine),fragments=[],limit=180;
  const mesh=new T.InstancedMesh(strip(),new T.MeshPhongMaterial({side:T.DoubleSide,shininess:65}),limit);
  mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
  let cursor=0;
  function burst(x,y,z,size,latex,palette){
    beads.pour(x,y,z,size,palette);
    const color=new T.Color(latex);
    for(let i=0;i<Math.round(13*(.7+.36*size));i++){
      const angle=Math.random()*tau,r=Math.sqrt(Math.random())*size*.88;
      const speed=(.35+Math.random()*2.5)*1.65,radius=size*(.21+.18*Math.random());
      const slot=fragments.length<limit?fragments.length:cursor++%limit;
      fragments[slot]={x:x+Math.cos(angle)*r,y:y+Math.sin(angle)*r,z:z+(.14+Math.random()*.68)*size,
        radius,initial:radius,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,vz:.7+Math.random()*3.4,
        spin:(Math.random()-.5)*12,tilt:Math.random()*2,angle,active:true,age:0};
      mesh.setColorAt(slot,color);
    }
    mesh.count=fragments.length;mesh.instanceColor.needsUpdate=true;
  }
  function update(dt){
    const drag=Math.exp(-8*dt);let changed=false;
    for(let i=0;i<fragments.length;i++){
      const p=fragments[i];if(!p.active)continue;
      p.x+=p.vx*dt;p.y+=p.vy*dt;confine(p,Math.min(.23,p.radius*.8));
      p.vz-=dt*10.8;p.z+=p.vz*dt;
      p.age+=dt;p.radius=p.initial*(.35+.65*Math.exp(-3.1*p.age));
      if(p.z<=.238){
        p.z=.238;p.vz=0;p.vx*=drag;p.vy*=drag;p.tilt*=drag;
        p.active=Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.tilt)>.035;
      }else{p.tilt+=p.spin*dt;p.angle+=p.spin*dt*.6;}
      pose.rotation.set(p.tilt,0,p.angle);pose.scale.setScalar(p.radius);
      pose.position.set(p.x,p.y,p.z);pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);changed=true;
    }
    if(changed)mesh.instanceMatrix.needsUpdate=true;
    return beads.update(dt);
  }
  function stir(x,y,dx,dy){
    const scale=Math.min(1,.65/(Math.hypot(dx,dy)||1));dx*=scale;dy*=scale;
    for(const p of fragments){
      const dist=Math.hypot(p.x-x,p.y-y);
      if(dist>.76||p.z>.65)continue;
      const push=12*(1-dist/.76);
      p.vx=T.MathUtils.clamp(p.vx+push*dx,-4,4);p.vy=T.MathUtils.clamp(p.vy+push*dy,-4,4);
      p.active=true;
    }
    return beads.stir(x,y,dx,dy);
  }
  function reset(){fragments.length=mesh.count=cursor=0;beads.reset();}
  return {reset,update,burst,stir};
}
