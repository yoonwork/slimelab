import * as T from './three.module.min.js';

const tau = Math.PI * 2;
export const bedRadius = 1.36;
export const homeHeight = 2.46;
export const floorY = -1.04;

export function roundedBox(w,h,d,r,detail=8) {
  const g=new T.BoxGeometry(w,h,d,detail,detail,detail);
  const p=g.attributes.position, n=g.attributes.normal;
  const half=[w/2-r,h/2-r,d/2-r], point=new T.Vector3(), inner=new T.Vector3(), normal=new T.Vector3();
  for(let i=0;i<p.count;i++){
    point.fromBufferAttribute(p,i);
    inner.set(...half.map((extent,k)=>T.MathUtils.clamp(point.getComponent(k),-extent,extent)));
    normal.subVectors(point,inner).normalize();
    point.copy(inner).addScaledVector(normal,r);
    p.setXYZ(i,point.x,point.y,point.z);n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  return g;
}

function surface(fragment, uniforms={}) {
  return new T.ShaderMaterial({uniforms,vertexShader:`
    varying vec3 P,N;varying vec2 tex;
    void main(){P=position;N=normalMatrix*normal;tex=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 P,N; varying vec2 tex;
    `+fragment+`
    #include <colorspace_fragment>
    }`});
}

export function buildMachine(scene) {
  const metal=surface(`
    uniform float striped;
    float shine(float x){return exp(-x*x);}
    void main(){
      vec3 n=normalize(N); vec3 r=reflect(vec3(0.,0.,-1.),n);
      float angle=atan(r.x,r.z);
      float panels=.46+.22*sin(3.*angle+.55)+.13*cos(6.*angle-.4);
      panels+=.51*shine((angle+.64)*5.)+.44*shine((angle-1.25)*6.);
      panels*=.55+.45*smoothstep(-.78,.37,r.y);
      float band=smoothstep(-.17,.16,r.y+.16*sin(angle*2.));
      vec3 c;
      float glint=shine((angle+.40)*14.)+.72*shine((angle-1.22)*20.);
      c=mix(vec3(.044,.067,.077),vec3(.91,.95,.96),smoothstep(.14,.90,panels))*(.77+.23*band)+.24*glint;
      if(abs(n.y)>.86){
        float radial=length(P.xz),az=atan(P.z,P.x);
        c=vec3(.43,.49,.50)+(.09+.12*cos(az*2.+.62))*(.68+.32*cos(az*4.-.5));
        c+=.018*sin(radial*510.)+.055*shine(sin(az+.42)*5.);
      }
      float brush=.014*sin(P.y*780.+1.3*sin(P.x*85.+P.z*62.));
      c+=brush;
      if(striped>.5){
        float phase=fract(atan(P.z,P.x)*.63662+P.y*1.46);
        vec3 enamel=mix(vec3(.021,.030,.030),vec3(.99,.59,.045),smoothstep(.485,.502,phase));
        c=enamel*(.54+.65*panels)+vec3(.22)*pow(panels,4.)+brush*.3;
      }
      gl_FragColor=vec4(c,1.);`,{striped:{value:0}});
  const stripes=metal.clone();stripes.uniforms.striped.value=1;
  const enamel=(color,shine=60)=>new T.MeshPhongMaterial({color,specular:0x789591,shininess:shine});
  const frame=enamel(0x447b78), lip=enamel(0x699590), dark=enamel(0x263c3d), brass=enamel(0xc59b58),black=enamel(0x262f30);
  function put(parent,g,m,x,y,z) {
    const o=new T.Mesh(g,m);o.position.set(x,y,z);parent.add(o);return o;
  }
  function box(parent,w,h,d,r,m,x,y,z) {return put(parent,roundedBox(w,h,d,r,5),m,x,y,z);}
  function cyl(parent,rt,rb,h,m,x,y,z,sides=64){
    return put(parent,new T.CylinderGeometry(rt,rb,h,sides),m,x,y,z);
  }
  function facing(parent,r,length,m,x,y,z,n=36){
    const o=cyl(parent,r,r,length,m,x,y,z,n);o.rotation.x=Math.PI/2;return o;
  }
  scene.add(new T.HemisphereLight(0xfffaf0,0x9badac,1.45));
  const key=new T.DirectionalLight(0xfff3d9,1.95);key.position.set(-3,6,4);scene.add(key);
  const fill=new T.DirectionalLight(0xd9faff,1.04);fill.position.set(3,3,-3);scene.add(fill);

  const wall=surface(`
    void main(){
      vec2 grid=fract(P.xy/1.48+.32);vec2 edge=min(grid,1.-grid);
      float grout=1.-smoothstep(.004,.012,min(edge.x,edge.y));
      float light=.5+.5*cos(.45*P.x+.18*P.y);
      float stipple=fract(sin(dot(floor(P.xy*180.),vec2(127.1,311.7)))*43758.54);
      vec3 c=mix(vec3(.39,.53,.46),vec3(.71,.78,.66),light);
      c+=.055*clamp(P.y*.28,-1.,1.)+.009*stipple;
      gl_FragColor=vec4(mix(c,c*.86,grout),1.);`);
  put(scene,new T.PlaneGeometry(80,45),wall,0,0,-3.2);
  const bench=surface(`
    void main(){
      vec2 p=P.xy;float grain=fract(sin(dot(floor(p*230.),vec2(127.1,311.7)))*43758.54);
      float shadow=exp(-1.55*pow(length((p+vec2(.12,.02))*vec2(.48,.76)),3.));
      vec3 c=mix(vec3(.67,.72,.65),vec3(.34,.43,.39),shadow);
      gl_FragColor=vec4(c+.018*grain+.012*sin(.8*p.y),1.);`);
  put(scene,new T.PlaneGeometry(90,90),bench,0,floorY,0).rotation.x=-Math.PI/2;

  for(const x of [-1.50,1.50]){
    box(scene,.58,.16,1.56,.065,black,x,-.96,-.02);
    box(scene,.39,5.44,.49,.12,frame,x,1.88,-.79);
    box(scene,.18,4.98,.06,.025,lip,x-.03,1.81,-.536);
  }
  box(scene,3.82,.47,2.40,.17,frame,0,-.67,-.04);
  box(scene,3.72,.075,2.34,.032,lip,0,-.449,-.04);
  function bolt(parent,x,y,z){
    facing(parent,.105,.055,dark,x,y,z,18);
    facing(parent,.086,.065,metal,x,y,z+.014,6);
    facing(parent,.034,.009,black,x,y,z+.048,6);
  }
  for(const x of [-1.55,1.55])bolt(scene,x,-.68,1.17);
  cyl(scene,1.22,1.20,.10,dark,0,-.377,0);
  cyl(scene,bedRadius,1.25,.07,metal,0,-.294,0);
  cyl(scene,bedRadius,bedRadius,.23,metal,0,-.146,0);
  cyl(scene,bedRadius+.001,bedRadius+.001,.018,dark,0,-.209,0);
  cyl(scene,bedRadius-.021,bedRadius,.032,metal,0,-.016,0);

  // A shallow contact shadow stays on the die under the specimen.
  const shadowMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
    varying vec2 p;void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 p;void main(){gl_FragColor=vec4(.025,.049,.049,.43*(1.-smoothstep(.46,1.,length(p))));}`});
  const shadow=put(scene,new T.PlaneGeometry(1,1),shadowMaterial,0,.002,.02);shadow.rotation.x=-Math.PI/2;

  const crown=new T.Group();scene.add(crown);crown.position.y=.62;
  box(crown,3.83,.69,1.40,.17,frame,0,3.61,-.46);
  box(crown,3.67,.085,1.31,.035,lip,0,3.94,-.46);
  for(const x of [-1.64,1.64])bolt(crown,x,3.56,.251);
  cyl(crown,.68,.64,.47,dark,0,3.64,.01);
  cyl(crown,.60,.66,.11,metal,0,3.30,.01);
  cyl(crown,.49,.49,.16,black,0,3.20,.01);
  cyl(crown,.48,.47,.10,metal,0,3.10,.01);
  // The hose and crimp collars connect the fixed cylinder to the frame.
  const path=new T.CatmullRomCurve3([
    new T.Vector3(-.37,3.96,-.2),new T.Vector3(-.54,4.34,-.24),
    new T.Vector3(-1.12,4.38,-.45),new T.Vector3(-1.30,4.02,-.46)
  ]);
  put(crown,new T.TubeGeometry(path,28,.058,9,false),black,0,0,0);
  for(const x of [-1.30,-.38])cyl(crown,.102,.10,.155,brass,x,4.00,x<-1?-.46:-.2,6);

  const dial=new T.Group();crown.add(dial);dial.position.set(1.14,3.90,.34);
  facing(dial,.358,.15,dark,0,0,0);facing(dial,.336,.15,metal,0,0,.055);
  const face=surface(`
    void main(){vec2 d=tex*2.-1.;float r=length(d);
      float a=atan(d.x,d.y);float ticks=abs(fract(a*5.09296+.5)-.5);
      float major=abs(fract(a*1.27324+.5)-.5);
      vec3 c=vec3(.91,.88,.75);
      if(r>.70&&r<.90&&a>1.28&&a<2.25)c=vec3(.77,.22,.10);
      if(abs(a)<2.45&&((r>.71&&r<.89&&ticks<.07)||(r>.58&&r<.90&&major<.027)))c=vec3(.039,.071,.072);
      gl_FragColor=vec4(c*(1.-.14*pow(r,4.)),1.);`);
  put(dial,new T.CircleGeometry(.285,64),face,0,0,.134);
  const needle=new T.Group();dial.add(needle);needle.position.z=.145;
  const pointer=new T.Shape();pointer.moveTo(-.018,-.053);pointer.lineTo(.018,-.053);pointer.lineTo(.005,.222);pointer.closePath();
  put(needle,new T.ShapeGeometry(pointer),enamel(0xaa422a),0,0,0);
  facing(dial,.037,.013,dark,0,0,.159);

  const ram=new T.Group();scene.add(ram);
  cyl(ram,.97,.94,.055,metal,0,.0275,0);
  cyl(ram,.98,.98,.235,metal,0,.1725,0);
  cyl(ram,.981,.981,.013,dark,0,.247,0);
  cyl(ram,.905,.98,.06,metal,0,.32,0);
  cyl(ram,.475,.52,.10,dark,0,.40,0);
  cyl(ram,.435,.465,.10,metal,0,.485,0);
  cyl(ram,.409,.409,.82,stripes,0,.93,0);
  cyl(ram,.427,.427,.065,metal,0,1.35,0);
  cyl(ram,.345,.345,3.00,metal,0,2.88,0);
  const rod=ram.children[ram.children.length-1];
  // Use actual telescoping length so the shaft never sticks through the crosshead.
  function pose(height,load,width){
    ram.position.y=height;
    const length=Math.max(.02,4.30-height-1.378);
    rod.scale.y=length/3;rod.position.y=1.378+length/2;
    needle.rotation.z=2.21-load*4.38;
    shadow.scale.set(width,width*.84,1);
  }
  return {pose};
}
