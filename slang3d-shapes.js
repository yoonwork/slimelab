import * as T from './three.module.min.js';

export const shapes = ['딸기','복숭아','우유팩','하트','구름','노랑 버터 덩어리','마카롱'];
const TAU = Math.PI * 2;
const rotations = [
  [.51,-.21,-.27],[-.20,.15,.16],[.21,-.38,-.12],[-.20,-.13,-.14],
  [-.18,.12,.08],[.38,-.30,-.16],[.33,-.08,-.16]
];
const absPow = (x,p) => Math.sign(x) * Math.pow(Math.abs(x),p);

// The same continuous surface supplies the shell, its normals and its hit area.
function body(kind,u,v) {
  const a=(u-.5)*TAU, b=(v-.5)*Math.PI;
  const y=Math.sin(b), r=Math.cos(b), x=r*Math.sin(a), z=r*Math.cos(a);
  switch(kind) {
    case 0: {
      const width=1.08+.34*y-.07*y*y;
      const ripple=1+.014*Math.cos(5*a+.7)*r+.012*Math.sin(3*a+2*b);
      return [x*width*ripple,1.13*y-.10*y*y+.035*x,z*width*.84*ripple];
    }
    case 1: {
      const cleft=Math.exp(-x*x/.014)*Math.max(0,z+.32);
      return [1.05*x*(1+.11*y),y*(1-.16*Math.exp(-x*x/.08)*Math.max(0,y)),.88*z-.12*cleft+.055*x];
    }
    case 2: {
      const h=absPow(y,.64), roof=Math.max(0,(h-.49)/.51);
      const width=.73*absPow(r,.18);
      return [width*absPow(Math.sin(a),.17),h*1.15,.63*absPow(r,.20)*absPow(Math.cos(a),.20)*(1-.90*roof)];
    }
    case 3: {
      const top=Math.max(0,y), middle=Math.exp(-x*x/.060);
      return [x*(1.04+.40*y),y*.98+.27*Math.abs(x)-.41*middle*top*top,z*.61];
    }
    case 4: {
      // Sample the radial envelope of overlapping pillows and round their joins.
      const angle=Math.atan2(y,x), dx=Math.cos(angle),dy=Math.sin(angle);
      let sum=0;
      for(const [cx,cy,radius] of cloudPuffs) {
        const proj=dx*cx+dy*cy, disc=radius*radius-cx*cx-cy*cy+proj*proj;
        if(disc>0)sum+=Math.exp(14*(proj+Math.sqrt(disc)));
      }
      const rim=Math.log(Math.max(1,sum))/14;
      return [x*rim,y*rim,.59*z*(1+.05*Math.cos(3*angle)*Math.min(1,3*(x*x+y*y)))];
    }
    case 5: {
      const lump=1+.032*Math.sin(3*a+.5)*r+.018*Math.cos(5*b-2*a);
      return [1.07*absPow(r,.57)*absPow(Math.sin(a),.38)*lump,.64*absPow(y,.43)+.035*x,.69*absPow(r,.55)*absPow(Math.cos(a),.39)*lump];
    }
    default: {
      const h=absPow(y,.77), mid=Math.abs(h);
      const edge=1-.09*Math.exp(-Math.pow((mid-.18)/.063,2))+.024*Math.sin(a*22+4*h)*Math.exp(-Math.pow((mid-.33)/.105,2));
      const width=1.07*Math.pow(r,.67)*edge;
      return [width*Math.sin(a),h*.72,width*Math.cos(a)*.92];
    }
  }
}
const cloudPuffs=[[-.78,-.08,.44],[-.43,.12,.49],[.02,.24,.54],[.54,.13,.46],[.83,-.15,.40],[.38,-.22,.40],[-.16,-.22,.43],[-.58,-.22,.35]];

function patch(sample,columns,rows,rotation) {
  const positions=[], normals=[], coords=[], uvs=[], indices=[];
  const vec=(p)=>new T.Vector3(...p);
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const u=i/columns,v=j/rows,p=vec(sample(u,v));
    const s=.0004, vn=Math.min(1-s,Math.max(s,v));
    const tangent=vec(sample(Math.min(1,u+s),vn)).sub(vec(sample(Math.max(0,u-s),vn)));
    const across=vec(sample(u,Math.min(1,vn+s))).sub(vec(sample(u,Math.max(0,vn-s))));
    const n=tangent.cross(across).normalize().applyEuler(rotation);
    coords.push(...p.toArray()); positions.push(...p.applyEuler(rotation).toArray());
    normals.push(...n.toArray()); uvs.push(u,v);
    if(i<columns && j<rows){const k=i+j*(columns+1);indices.push(k,k+1,k+columns+1,k+1,k+columns+2,k+columns+1);}
  }
  const g=new T.BufferGeometry();
  for(const [key,data,size] of [['position',positions,3],['normal',normals,3],['localPos',coords,3],['uv',uvs,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,size));
  g.setIndex(indices);
  return g;
}

// Each sepal curves over the shoulder, then lifts away from the tape at its tip.
function sepal(index,u,v) {
  const a=index*TAU/7+.18, length=.71+.12*Math.sin(index*3.4+.9);
  const radial=.035+length*v, side=(u*2-1)*(.012+.16*Math.pow(Math.sin(Math.PI*v),.72))*(1+.10*Math.sin(v*27));
  const angle=a+.23*v*v*Math.sin(index+1);
  const y=1.058-.17*v*v+.065*Math.pow(v,7)+.055*Math.sin(v*Math.PI)*(1-Math.abs(2*u-1));
  return [Math.sin(angle)*radial+Math.cos(angle)*side,y,Math.cos(angle)*radial-Math.sin(angle)*side];
}

export function makeShape(kind,makeMaterial){
  const group=new T.Group(), rotation=new T.Euler(...rotations[kind]);
  const add=(sample,w,h,style)=>{
    group.add(new T.Mesh(patch(sample,w,h,rotation),makeMaterial(kind,style)));
  };
  add((u,v)=>body(kind,u,v),88,58,0);
  if(kind===0){
    for(let i=0;i<7;i++)add((u,v)=>sepal(i,u,v),8,15,1);
    add((u,v)=>{
      const a=u*TAU, radius=(.060-.027*v)*Math.min(1,(1-v)*18);
      return [Math.sin(a)*radius-.072*v,1.035+.22*v,Math.cos(a)*radius+.04*v*v];
    },14,8,2);
  }
  return group;
}
export function disposeShape(group){
  for(const part of group.children){part.geometry.dispose();part.material.dispose();}
}
