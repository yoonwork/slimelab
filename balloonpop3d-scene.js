import * as T from './three.module.min.js';
import {membraneGLSL,filmUniforms} from './balloon-touch.js';

const tau=Math.PI*2;
export const balloonShadows=Array.from({length:7},()=>new T.Vector4(0,0,0,0));
export const shadowsGLSL=`
uniform vec4 shades[7];
float contact(vec2 p){
  float s=1.;
  for(int i=0;i<7;i++){
    vec4 b=shades[i]; vec2 d=p-b.xy-vec2(.09,-.10);
    s*=1.-b.w*.54*(1.-smoothstep(.36,1.25,length(d)/max(.01,b.z)));
  }
  return s;
}`;
const output=`
#include <colorspace_fragment>
}`;
function roundedRing(w,h,r){
  const points=[];
  for(let k=0;k<4;k++){
    const a=(k+.5)*Math.PI/2;
    const x=Math.sign(Math.cos(a))*(w-r), y=Math.sign(Math.sin(a))*(h-r);
    for(let i=0;i<=16;i++){
      const theta=(k+i/16)*Math.PI/2;
      points.push([x+r*Math.cos(theta),y+r*Math.sin(theta)]);
    }
  }
  return points;
}
function basinGeometry(){
  // Cross section from the outside foot, over the rolled lip, down to the well.
  const profile=[
    [2.22,3.83,.91,-.57,.67],[2.32,3.94,1.01,-.48,.84],[2.47,4.06,1.11,.40,.91],
    [2.48,4.07,1.12,.54,.97],[2.44,4.03,1.11,.62,1],[2.36,3.96,1.07,.65,1],
    [2.24,3.82,1.02,.64,.99],[2.18,3.76,.99,.59,.96],[2.14,3.72,.98,.50,.90],
    [2.11,3.66,.98,.32,.77],[2.07,3.60,.98,.09,.75],[1.97,3.51,.95,-.06,.83],
    [1.84,3.39,.92,-.10,.91]
  ];
  const pos=[],color=[],idx=[];
  profile.forEach(([w,h,r,z,tint],j)=>{
    const ring=roundedRing(w,h,r),n=ring.length;
    ring.forEach(([x,y],i)=>{
      pos.push(x,y,z);color.push(.99*tint,tint,.975*tint);
      if(j){const a=(j-1)*n+i,b=(j-1)*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n);}
    });
    if(j===profile.length-1)for(let i=1;i<n-1;i++)idx.push(j*n,j*n+i,j*n+i+1);
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function put(parent,geometry,material,x,y,z){
  const mesh=new T.Mesh(geometry,material);
  mesh.position.set(x,y,z);parent.add(mesh);return mesh;
}
const sphere=new T.SphereGeometry(1,24,16);
function oval(group,mat,x,y,z,sx,sy,sz){
  const m=put(group,sphere,mat,x,y,z);m.scale.set(sx,sy,sz);return m;
}
function porcelain(color){
  return new T.MeshPhongMaterial({color,specular:0xfffaf2,shininess:95});
}
function chrome(){
  return new T.ShaderMaterial({vertexShader:`
    varying vec3 n;void main(){n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 n;void main(){vec3 d=normalize(n);
    float stripe=.5+.5*sin(dot(d,vec3(2.,4.2,1.8))+.4);
    vec3 c=mix(vec3(.22,.33,.34),vec3(.80,.90,.9),smoothstep(.18,.72,stripe));
    c+=.64*pow(max(0.,dot(d,normalize(vec3(-.5,.55,.9)))),18.);
    gl_FragColor=vec4(c,1.);`+output});
}
function bathMat(scene){
  const mat=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
    varying vec2 uvMat;void main(){uvMat=uv;vec3 p=position;
      p.z+=.026*cos(p.y*7.+p.x*.8)+.018*sin(15.*p.y)*smoothstep(.9,1.5,abs(p.x));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 uvMat;void main(){
      vec2 p=uvMat;float edge=min(min(p.x,1.-p.x)*3.2,min(p.y,1.-p.y)*1.38);
      if(edge<.016+.007*sin(p.x*700.))discard;
      float end=min(p.x,1.-p.x);float band=1.-smoothstep(.022,.026,abs(end-.091));
      band+=1.-smoothstep(.005,.008,abs(end-.053));band+=1.-smoothstep(.005,.008,abs(end-.133));
      vec3 c=mix(vec3(.91,.68,.63),vec3(.77,.32,.37),min(1.,band));
      float loop=.5+.5*cos(p.x*1400.+1.5*sin(p.y*640.))*cos(p.y*590.);
      c*=.93+.090*loop+.042*cos(p.y*27.+p.x*4.);
      c*=.91+.09*smoothstep(.015,.045,edge);
      gl_FragColor=vec4(c,1.);`+output});
  const cloth=put(scene,new T.PlaneGeometry(3.2,1.38,20,16),mat,2.14,-4.94,-.51);
  cloth.rotation.z=-.28;
}
function beadBed(scene){
  const contour=roundedRing(2.06,3.60,.99);
  const shape=new T.Shape(contour.map(([x,y])=>new T.Vector2(x,y)));
  const material=new T.ShaderMaterial({uniforms:{shades:{value:balloonShadows}},
    vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:shadowsGLSL+`varying vec2 p;
      void main(){vec2 cell=p*9.;vec2 id=floor(cell);
      float seed=fract(sin(dot(id,vec2(86.2,31.7)))*4358.5);
      vec3 c=mix(vec3(.13,.56,.50),vec3(.49,.32,.59),seed);
      vec2 q=fract(cell)-vec2(.48,.48);float edge=dot(q,q);
      c*=.85+.19*cos(edge*11.);
      c+=vec3(.16)*exp(-42.*dot(q+vec2(.15,-.23),q+vec2(.15,-.23)));
      gl_FragColor=vec4(c*contact(p),1.);`+output});
  put(scene,new T.ShapeGeometry(shape),material,0,0,-.034);
}
export function bath(scene){
  const floor=new T.ShaderMaterial({vertexShader:`
    varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;
    float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    void main(){
      vec2 tile=mat2(.994,.105,-.105,.994)*p/1.12+.38;
      vec2 edge=.5-abs(fract(tile)-.5);float lip=min(edge.x,edge.y);
      float variation=hash(floor(tile));
      vec3 glaze=mix(vec3(.39,.67,.62),vec3(.55,.77,.72),variation);
      glaze+=.028*smoothstep(.08,.4,lip)+.027*exp(-pow((lip-.025)/.012,2.));
      vec3 c=mix(vec3(.78,.83,.75),glaze,smoothstep(.008,.026,lip));
      vec2 q=abs(p-vec2(.13,-.17))-vec2(1.36,2.96);
      float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-1.13;
      c*=.99-.30*exp(-3.*max(0.,sd))-.11*exp(-.9*max(0.,sd));
      c*=.98+.07*cos(p.x*.7+p.y*.45);
      gl_FragColor=vec4(c,1.);`+output});
  put(scene,new T.PlaneGeometry(120,120),floor,0,0,-.6);
  put(scene,basinGeometry(),new T.MeshPhongMaterial({vertexColors:true,shininess:85,specular:0x777d73}),0,0,0);
  bathMat(scene);beadBed(scene);
  const metal=chrome(), fittings=new T.Group();scene.add(fittings);
  const pipe=new T.CatmullRomCurve3([[0,3.86,.65],[0,3.86,.90],[0,3.77,1.17],[0,3.52,1.27],[0,3.28,1.19],[0,3.22,1.05]].map(v=>new T.Vector3(...v)));
  put(fittings,new T.TubeGeometry(pipe,26,.091,14,false),metal,0,0,0);
  oval(fittings,metal,0,3.84,.66,.23,.15,.065);
  for(const side of [-1,1]){
    const x=side*.46,y=3.84;
    oval(fittings,metal,x,y,.69,.17,.14,.06);
    oval(fittings,metal,x,y,.79,.095,.09,.12);
    for(let k=0;k<4;k++){
      const a=k*tau/4+.36;
      oval(fittings,metal,x+.087*Math.cos(a),y+.087*Math.sin(a),.88,.125,.059,.059).rotation.z=a;
    }
    oval(fittings,porcelain(side<0?0xf59b9e:0x86cdde),x,y,.928,.066,.066,.032);
  }
  scene.add(new T.HemisphereLight(0xfffcf4,0xb8d2d1,1.39));
  const sun=new T.DirectionalLight(0xfff7e6,1.28);sun.position.set(-4,5,8);scene.add(sun);
}

export function makePin(){
  const group=new T.Group(),pink=porcelain(0xff77aa),light=porcelain(0xffa5c3);
  const gold=porcelain(0xffcd52),dark=porcelain(0x69364a);
  // The short rounded stem ends at the group's origin, the actual contact point.
  const stem=put(group,new T.CylinderGeometry(.042,.016,.56,12),chrome(),0,.26,.02);
  stem.rotation.x=.08;
  oval(group,pink,0,.55,.06,.095,.1,.08);
  for(let i=0;i<5;i++){
    const a=i*tau/5;
    const petal=oval(group,i%2?pink:light,Math.sin(a)*.157,.78+Math.cos(a)*.157,.105,.144,.198,.104);
    petal.rotation.z=-a;
  }
  oval(group,gold,0,.78,.198,.151,.151,.075);
  for(const x of [-.050,.050])oval(group,dark,x,.793,.268,.017,.024,.012);
  const smile=new T.CatmullRomCurve3([[-.038,.752,.269],[0,.731,.274],[.038,.752,.269]].map(p=>new T.Vector3(...p)));
  put(group,new T.TubeGeometry(smile,8,.008,5,false),dark,0,0,0);
  group.rotation.z=-.78;group.scale.setScalar(1.18);
  return group;
}

export function skin(color){
  return new T.ShaderMaterial({uniforms:{...filmUniforms(),tint:{value:new T.Color(color)}},
    vertexShader:membraneGLSL+`
      varying vec3 vN,vP;void main(){vec3 p=position,n=normal;
      softFilm(p,n,normalize(position),1.);vN=normalMatrix*n;vP=p;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform vec3 tint;varying vec3 vN,vP;
      float box(vec2 p,vec2 size,float blur){return 1.-smoothstep(-blur,blur,length(max(abs(p)-size,0.))+min(max(abs(p.x)-size.x,abs(p.y)-size.y),0.));}
      void main(){
        vec3 n=normalize(vN);float facing=clamp(n.z,0.,1.);
        float diffuse=dot(n,normalize(vec3(-.56,.65,.57)));
        float shade=smoothstep(-.67,.91,diffuse);
        vec3 c=tint*mix(vec3(.34,.32,.42),vec3(1.08,1.02,1.),shade);
        c+=.085*pow(tint,vec3(.7))*(1.-smoothstep(.12,.65,facing));
        float grain=fract(sin(dot(floor(vP.xy*500.+vP.z*112.),vec2(48.2,93.1)))*4375.54);
        c+=tint*(grain-.5)*.021;
        c+=vec3(.12,.16,.18)*(1.-facing)*(1.-facing);
        vec2 uv=mat2(.94,-.34,.34,.94)*n.xy;
        vec2 w=uv-vec2(-.43,.41);
        float windowLight=box(w,vec2(.094,.070),.050);
        windowLight*=.68+.32*smoothstep(.005,.020,abs(w.x+.025));
        c+=vec3(1.,.97,.90)*(.60*windowLight+.26*exp(-dot(w,w)*14.));
        c+=vec3(.47,.65,.72)*.23*box(uv-vec2(.72,-.16),vec2(.033,.22),.098);
        c+=vec3(.018)*sin(vP.y*56.)*exp(-pow((vP.z+.81)*12.,2.));
        gl_FragColor=vec4(c,1.);`+output});
}
export function balloonGeometry(){
  const g=new T.SphereGeometry(1,48,40),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const taper=.98-.13*y;
    p.setXYZ(i,x*taper,y*(1.03+.07*y*y),z*taper);
  }
  g.computeVertexNormals();return g;
}
export function balloonKnot(){
  const profile=[[.001,.995],[.054,1.045],[.048,1.085],[.071,1.108],[.082,1.135],[.044,1.16],[.046,1.177],[.125,1.229],[.117,1.249],[.048,1.225],[.016,1.202]];
  const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),24);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
    const fold=1+.12*Math.sin(4*a);
    p.setXYZ(i,x*fold+(y-1)*.28,y+.018*Math.cos(3*a)*Math.max(0,(y-1.16)*10),z*.7*fold);
  }
  g.computeVertexNormals();return g;
}
