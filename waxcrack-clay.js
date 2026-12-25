import * as THREE from './three.module.min.js';

// Material-space offsets stay attached to the wax through turns and re-grabs.
// The fixed grid costs the same after the hundredth gesture as after the first.
const width=64,height=33;
export function createClay(){
  const offsets=new Float32Array(width*height*4);
  const pixels=new Uint16Array(offsets.length);
  const texture=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat,THREE.HalfFloatType);
  texture.wrapS=THREE.RepeatWrapping;
  texture.minFilter=texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  const directions=[],areas=[];
  const center=new THREE.Vector3();
  let area=0;
  for(let y=0;y<height;y++){
    const lat=(y/(height-1)-.5)*Math.PI;
    for(let x=0;x<width;x++){
      const lon=((x+.5)/width-.5)*2*Math.PI;
      areas.push(Math.cos(lat));area+=Math.cos(lat);
      directions.push(new THREE.Vector3(Math.cos(lat)*Math.cos(lon),Math.sin(lat),Math.cos(lat)*Math.sin(lon)));
    }
  }
  function grip(contact){
    // Translate the whole pad near the finger. Blend out to a wide shoulder
    // across 42% of the sphere, preserving curvature at the tip.
    return directions.map(n=>{const w=Math.exp(-(1-n.dot(contact))/.11);return w<.004?0:w;}); /* 12/19 종 모양으로 부드럽게: 원뿔 옆선 X, 반죽처럼 둥근 줄기 */
  }
  function move(weights,delta){
    let dx=0,dy=0,dz=0;
    for(let i=0;i<weights.length;i++){
      const w=weights[i];
      if(!w)continue;
      const k=4*i;
      const x=offsets[k]+w*delta.x,y=offsets[k+1]+w*delta.y,z=offsets[k+2]+w*delta.z;
      const scale=1/Math.max(1,Math.sqrt(x*x+y*y+z*z)/3.2);
      dx+=(x*scale-offsets[k])*areas[i];
      dy+=(y*scale-offsets[k+1])*areas[i];
      dz+=(z*scale-offsets[k+2])*areas[i];
      offsets[k]=x*scale;offsets[k+1]=y*scale;offsets[k+2]=z*scale;
      for(let j=k;j<k+3;j++)pixels[j]=THREE.DataUtils.toHalfFloat(offsets[j]);
    }
    // Center the diameter limit on the displaced mass, allowing a one-sided pull.
    center.x+=dx/area;center.y+=dy/area;center.z+=dz/area;
    texture.needsUpdate=true;
  }
  function reset(){
    center.set(0,0,0);offsets.fill(0);pixels.fill(0);texture.needsUpdate=true;
  }
  return {texture,center,grip,move,reset};
}
