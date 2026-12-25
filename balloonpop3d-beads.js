import * as T from './three.module.min.js';
import {balloonShadows,shadowsGLSL} from './balloonpop3d-scene.js';

const tau=Math.PI*2;
const palettes={
  bed:['#ef88a2','#f6bd7d','#f4d579','#9dd682','#69cbb5','#6bc9e9','#819edc','#bf97dc'],
  rainbow:['#fc6985','#ffa45a','#ffda56','#9ede70','#3ad4bd','#49cafa','#6994f1','#be86eb'],
  coral:['#ff866b','#f56391','#ffa574','#ffc997','#fa86ae'],
  lagoon:['#6fc7f7','#77ddc5','#a8dfad','#b2b4f9','#77bbdd'],
  pink:['#ff87aa','#ffb4c8','#ef5d92','#f49bc5','#ffa48c'],
  blue:['#44c3ea','#87e0f4','#5797e7','#72c9fb','#36c6ce'],
  purple:['#ae78ed','#d398f1','#9466dd','#db8cd3','#8492ef','#c2a0fc'],
  green:['#6ccda0','#a4e478','#5ac4ae','#c5e778','#85dbbb']
};
for(const colors of Object.values(palettes)){
  for(let i=0;i<colors.length;i++)colors[i]=new T.Color(colors[i]);
}
const capacity=4400,columns=32,rows=54,cellSize=.15;
const randomRadius=()=>.064+Math.random()*.020;
const pick=colors=>colors[Math.floor(Math.random()*colors.length)];

// Draw 32 quads per instance. Packing the tiny quads avoids one GPU setup per
// bead while retaining independent positions, rotations, sizes and colours.
const perInstance=32,textureWidth=128;
function beadGeometry(){
  const positions=[],indices=[];
  for(let n=0;n<perInstance;n++){
    positions.push(-1,-1,n, 1,-1,n, -1,1,n, 1,1,n);
    const v=4*n;indices.push(v,v+1,v+2,v+2,v+1,v+3);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);return geometry;
}
function gelMaterial(state){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:true,uniforms:{shades:{value:balloonShadows},state:{value:state},used:{value:0}},
    vertexShader:shadowsGLSL+`
      uniform highp sampler2D state;uniform int used;
      varying vec2 disc,rolled;varying vec3 tint;varying float shade;
      void main(){
        int id=gl_InstanceID*${perInstance}+int(position.z);
        if(id>=used){gl_Position=vec4(2.,2.,2.,1.);return;}
        ivec2 texel=ivec2((2*id)%${textureWidth},(2*id)/${textureWidth});
        vec4 sphere=texelFetch(state,texel,0),surface=texelFetch(state,texel+ivec2(1,0),0);
        vec3 center=sphere.xyz;float radius=sphere.w;
        vec2 axis=vec2(cos(surface.w),sin(surface.w));
        disc=position.xy;rolled=mat2(axis.x,axis.y,-axis.y,axis.x)*disc;
        tint=surface.rgb;shade=mix(.84*contact(center.xy),1.,smoothstep(.12,1.,center.z));
        vec4 mv=modelViewMatrix*vec4(center,1.);mv.xy+=disc*radius;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec2 disc,rolled;varying vec3 tint;varying float shade;
      void main(){
        float r2=dot(disc,disc);if(r2>=1.)discard;
        float z=sqrt(1.-r2),rim=1.-z;
        float focus=exp(-12.*dot(disc-vec2(.24,-.50),disc-vec2(.24,-.50)));
        float glint=exp(-77.*dot(disc-vec2(-.35,.48),disc-vec2(-.35,.48)));
        float bend=sin(rolled.x*3.+rolled.y*1.2+1.8*z);
        float light=dot(vec3(disc,z),normalize(vec3(-.48,.58,.66)));
        vec3 c=tint*(.47+.34*z+.24*light+.085*bend)+vec3(.35,.42,.31)*focus;
        c*=1.-.25*exp(-pow((r2-.71)/.20,2.));
        c=mix(c,vec3(.60,.76,.73),.40*rim*rim);
        c=mix(c,vec3(1.,.99,.95),glint*.95);
        float alpha=.54+.15*z+.21*rim+.20*glint;
        gl_FragColor=vec4(c*shade,min(1.,alpha)*(1.-smoothstep(.96,1.,r2)));
        #include <colorspace_fragment>
      }`
  });
}

export function waterBeads(scene,confine){
  const height=Math.ceil(2*capacity/textureWidth);
  const data=new Float32Array(textureWidth*height*4);
  const state=new T.DataTexture(data,textureWidth,height,T.RGBAFormat,T.FloatType);
  state.needsUpdate=true;
  const mesh=new T.InstancedMesh(beadGeometry(),gelMaterial(state),Math.ceil(capacity/perInstance));
  mesh.name='waterBeads';mesh.count=0;mesh.frustumCulled=false;scene.add(mesh);
  const beads=[],streams=[];
  // Each floor cell caches one contact and a local pile depth. A landing nudges
  // real neighbours without checking every airborne bead against the whole bath.
  const contact=new Int16Array(columns*rows),occupancy=new Uint16Array(columns*rows);
  let bedCount=0,cursor=0,moving=false,frame=0;
  function cell(p){
    const col=Math.floor((p.x+2.35)/cellSize),row=Math.floor((p.y+3.95)/cellSize);
    return row*columns+col;
  }
  function write(i,p){
    const offset=i*8;
    data[offset]=p.x;data[offset+1]=p.y;data[offset+2]=p.z;data[offset+3]=p.radius;
    data[offset+7]=p.angle;
  }
  function add(p,color){
    // Preserve the original bed across automatic refills; recycle old spills first.
    const i=beads.length<capacity?beads.length:bedCount+(cursor++%(capacity-bedCount));
    beads[i]=p;color.toArray(data,i*8+4);write(i,p);
    mesh.count=Math.ceil(beads.length/perInstance);
    mesh.material.uniforms.used.value=beads.length;
  }
  function reset(){
    beads.length=streams.length=cursor=bedCount=0;moving=false;
    for(let j=0;j<56;j++)for(let i=0;i<32;i++){
      const radius=randomRadius(),p={
        x:(i-15.7+(j%2)*.5)*.134+(Math.random()-.5)*.074,
        y:(j-27.5)*.132+(Math.random()-.5)*.074,z:radius+.03*Math.random(),
        radius,angle:Math.random()*tau,vx:0,vy:0,vz:0,active:false
      };
      if(confine(p,radius))add(p,pick(palettes.bed));
    }
    bedCount=beads.length;
    state.needsUpdate=true;
  }
  function emit(s,n){
    for(let i=0;i<n;i++){
      // Uniformly sample the volume of the deflating balloon. The first layer
      // scatters widely; the last beads run out together with individual speeds.
      const progress=s.emitted/s.total,azimuth=Math.random()*tau,height=2*Math.random()-1;
      const r=Math.cbrt(Math.random())*s.size*(1-.62*progress),ring=Math.sqrt(1-height*height)*r;
      const angle=azimuth+(Math.random()-.5)*.9,speed=.45+2.3*Math.random();
      const jet=progress*(.5+Math.random()*1.6),radius=randomRadius();
      const p={x:s.x+Math.cos(azimuth)*ring,y:s.y+Math.sin(azimuth)*ring,
        z:Math.max(.2,s.z*(1-.64*progress)+height*r*.73),radius,angle,
        vx:Math.cos(angle)*speed+s.dx*jet,vy:Math.sin(angle)*speed+s.dy*jet,
        vz:(1-progress)*(.25+2.1*Math.random())-.8*progress,active:true};
      confine(p,radius);add(p,pick(s.colors));s.emitted++;
    }
    state.needsUpdate=true;moving=true;
  }
  function pour(x,y,z,size,palette){
    const angle=Math.random()*tau;
    const s={x,y,z,size,colors:palettes[palette],dx:Math.cos(angle),dy:Math.sin(angle),
      total:Math.round(130+220*size*size),emitted:0,age:0,duration:.28+.12*size};
    emit(s,Math.ceil(s.total*.45));streams.push(s);
  }
  function bump(p,j){
    const q=beads[j];
    if(!q||p===q||Math.abs(p.z-q.z)>.18)return;
    const dx=q.x-p.x,dy=q.y-p.y,d2=dx*dx+dy*dy,gap=p.radius+q.radius;
    if(d2>=gap*gap||d2<.000001)return;
    const d=Math.sqrt(d2),nx=dx/d,ny=dy/d;
    const closing=(p.vx-q.vx)*nx+(p.vy-q.vy)*ny;
    if(closing<.10)return;
    const kick=.54*closing+.5*(gap-d);
    p.vx-=nx*kick;p.vy-=ny*kick;
    q.vx+=nx*kick;q.vy+=ny*kick;q.active=true;
  }
  function update(dt){
    for(let i=streams.length-1;i>=0;i--){
      const s=streams[i];s.age+=dt;
      const due=Math.round(s.total*(.45+.55*Math.min(1,s.age/s.duration)))-s.emitted;
      if(due>0)emit(s,due);
      if(s.emitted===s.total)streams.splice(i,1);
    }
    if(!moving)return 0;
    contact.fill(-1);occupancy.fill(0);frame++;
    for(let i=0;i<beads.length;i++){
      const p=beads[i];if(p.z>.48)continue;
      const k=cell(p);occupancy[k]++;
      if(contact[k]<0||!p.active)contact[k]=i;
    }
    moving=false;let impacts=0;
    const drag=Math.exp(-3.15*dt);
    for(let i=0;i<beads.length;i++){
      const p=beads[i];if(!p.active)continue;
      p.x+=p.vx*dt;p.y+=p.vy*dt;confine(p,p.radius);
      p.vz-=12.6*dt;p.z+=p.vz*dt;
      const k=cell(p),crowd=occupancy[k]+occupancy[k-1]+occupancy[k+1]+occupancy[k-columns]+occupancy[k+columns];
      const ground=p.radius+Math.min(.24,Math.max(0,crowd-4)*.012);
      if(p.z<=ground){
        p.z=ground;
        if(p.vz<-.92){
          impacts++;p.vz=-p.vz*(.31+.20*p.radius/.084);
          const scatter=.13*p.vz;
          p.vx+=(Math.random()-.5)*scatter;p.vy+=(Math.random()-.5)*scatter;
        }else p.vz=0;
        if((frame+i)%3===0){
          bump(p,contact[k]);bump(p,contact[k+(p.vx<0?-1:1)]);
          bump(p,contact[k+(p.vy<0?-columns:columns)]);
        }
        p.vx*=drag;p.vy*=drag;
        p.active=Math.abs(p.vx)+Math.abs(p.vy)+p.vz>.065;
      }
      p.angle+=(p.vx+.63*p.vy)*dt/p.radius;
      write(i,p);
      moving=true;
    }
    if(moving)state.needsUpdate=true;
    return impacts;
  }
  function stir(x,y,dx,dy){
    let hits=0;
    for(const p of beads){
      const rx=p.x-x,ry=p.y-y,d2=rx*rx+ry*ry;
      if(d2>.60||p.z>.65)continue;
      const dist=Math.sqrt(d2),weight=1-dist/.78;
      const drift=1.6*Math.hypot(dx,dy)/Math.max(.08,dist);
      p.vx=T.MathUtils.clamp(p.vx+weight*(12*dx+rx*drift),-4.5,4.5);
      p.vy=T.MathUtils.clamp(p.vy+weight*(12*dy+ry*drift),-4.5,4.5);
      p.active=true;hits++;
    }
    if(hits)moving=true;
    return hits;
  }
  reset();return {pour,update,stir,reset};
}
