import * as T from './three.module.min.js';
import {bedRadius, floorY, roundedBox} from './press3d-machine.js';

const tau=Math.PI*2;
const clayColors=[0xffdb34,0x147dde,0xef5497,0x57cb67,0x58d5e3,0xff7948];
export const samples=[
  {id:'clay',name:'색 클레이 큐브 탑',height:1.86,sound:'clay'},
  {id:'jelly',name:'초록 젤리',height:1.19,sound:'wet'},
  {id:'pudding',name:'주황 젤리 푸딩',height:1.09,sound:'wet'},
  {id:'slime',name:'슬라임 볼',height:1.38,sound:'slime'},
  {id:'crunch',name:'크런치 볼',height:1.49,sound:'crunch'},
  {id:'wax',name:'왁스볼',height:1.46,sound:'wax'},
  {id:'mallow',name:'마시멜로',height:1.33,sound:'foam'},
  {id:'soap',name:'비누',height:.78,sound:'soap'}
];
const bottom=.135;
export {bottom as flatHeight};

function skin(color,shine=35,specular=0x57504b){
  return new T.MeshPhongMaterial({color,shininess:shine,specular});
}
function drip(x,z,y){
  const r=Math.hypot(x,z),over=Math.max(0,r-bedRadius);
  const radius=r-over+Math.min(.27,over*.36);
  return [x*radius/(r||1), y-over*1.48, z*radius/(r||1)];
}
// Bake the soft body and its normals at three depths. Only two GPU weights
// change per draw while the ram is moving.
function shaped(group,g,mat,start,middle,end){
  const p=g.attributes.position, base=p.array.slice(),morph=[],normals=[];
  for(const convert of [start,middle,end]){
    for(let i=0;i<p.count;i++)p.setXYZ(i,...convert(base[3*i],base[3*i+1],base[3*i+2]));
    g.computeVertexNormals();
    if(convert===end){
      const settled=p.array.slice();
      for(let i=0;i<p.count;i++){
        const y=p.getY(i);
        if(y<0)p.setY(i,y*.24);
      }
      g.computeVertexNormals();morph.push(p.clone());normals.push(g.attributes.normal.clone());
      p.array.set(settled);g.computeVertexNormals();
    }
    morph.push(p.clone());normals.push(g.attributes.normal.clone());
  }
  g.setAttribute('position',morph.shift());g.setAttribute('normal',normals.shift());
  g.morphAttributes.position=morph;g.morphAttributes.normal=normals;
  const m=new T.Mesh(g,mat);m.frustumCulled=false;group.add(m);
  return m;
}
function claySkin(color,neighbor,index){
  const mat=skin(color,26,0x493f40);
  const amount={value:0};
  mat.userData.marbling=amount;
  mat.onBeforeCompile=shader=>{
    shader.uniforms.streak= {value:new T.Color(neighbor)};
    shader.uniforms.knead=amount;
    shader.uniforms.offset={value:index*.71};
    shader.vertexShader='varying vec3 clayPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nclayPoint=position;');
    shader.fragmentShader='uniform vec3 streak;uniform float knead,offset;varying vec3 clayPoint;\n'+
      shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 p=clayPoint;
        float lane=p.x*1.65+.21*sin(p.z*7.+offset)+.10*sin(5.*p.y+4.*p.z+offset);
        float vein=abs(fract(lane+.5)-.5);
        float fine=abs(fract(lane+.40)-.5);
        diffuseColor.rgb=mix(diffuseColor.rgb,streak,knead*(.76*(1.-smoothstep(.025,.105,vein))+.42*(1.-smoothstep(.008,.031,fine))));
        diffuseColor.rgb*=.985+.015*cos(31.*p.z+8.*sin(p.y*9.+p.x*7.));
      `);
  };
  return mat;
}
function clay(group){
  return clayColors.map((color,i)=>{
    const side=i%2===0?-1:1,row=Math.floor(i/2),tilt=[-.035,.042,.043,-.044,-.075,.055][i];
    function block(x,y,z,p){
      const noise=.013*Math.sin(6*x+5*y+2*i)*Math.cos(5*z+i);
      const s=1+p*.64, yScale=1-p*(1-bottom/samples[0].height);
      return [(side*(.339+.16*p)+(x*Math.cos(tilt)+z*Math.sin(tilt))*.686*s+noise),
        ((row+.5)*.62+y*.617)*yScale,
        (z*Math.cos(tilt)-x*Math.sin(tilt))*.80*s+.035*Math.sin(1.6*i)+noise];
    }
    function swirl(x,y,z){
      const radius=.015+(z+.50)*1.67;
      const a=(i+.5-x)*tau/6+1.43*(1-radius/1.67)+.15*Math.sin(radius*5.3);
      const r=radius*(1+.10*Math.sin(a*4+.4)+.075*Math.sin(a*7));
      return drip(r*Math.cos(a),r*Math.sin(a),.018+(y+.5)*(.101+.013*Math.cos(a*3)));
    }
    return shaped(group,roundedBox(1,1,1,.15,14),claySkin(color,clayColors[(i+1)%6],i),
      (x,y,z)=>block(x,y,z,0),(x,y,z)=>block(x,y,z,.62),swirl);
  });
}

const tones={
  jelly:[0x7fdb53,75],pudding:[0xffa51e,105],slime:[0x9979ed,110],
  crunch:[0x971924,75],wax:[0xf3a7bb,38],mallow:[0xffe6d8,18],soap:[0x6ccec8,54]
};
function latheShape(k,x,y,z){
  const a=Math.atan2(z,x);
  if(k==='pudding'){
    const t=y*.5+.5,r=(.92-.29*t)*(1+.043*Math.cos(10*a));
    return [x*r,t,z*r];
  }
  if(k==='mallow'){
    const twist=1+.135*Math.cos(a*5+y*2.8);
    return [x*.65*twist,.5+y*.5,z*.65*twist];
  }
  const r=k==='slime'?.77:.70;
  const lobes=k==='slime'?1+.032*Math.sin(3*a+2*y):1;
  return [x*r*lobes,.5+y*.5,z*r*lobes];
}
function profile(points){
  const rings=[];
  points.forEach(([r,y],i)=>{
    if(i){
      const [r0,y0]=points[i-1], steps=Math.ceil(Math.hypot(r-r0,y-y0)/.14);
      for(let j=1;j<steps;j++)rings.push(new T.Vector2(r0+(r-r0)*j/steps,y0+(y-y0)*j/steps));
    }
    rings.push(new T.Vector2(r,y));
  });
  return new T.LatheGeometry(rings,64);
}
function softBody(group,item,half=0){
  const k=item.id, [color,shine]=tones[k], mat=skin(color,shine);
  let g;
  if(k==='soap'||k==='jelly')g=roundedBox(1,1,1,k==='soap'?.25:.18,14);
  else if(k==='pudding')g=profile([[.001,-1],[.85,-1],[.97,-.92],[1,-.78],[1,.21],[.99,.52],[.95,.72],[.83,.91],[.64,.99],[.001,1]]);
  else if(k==='mallow')g=profile([[.001,-1],[.68,-1],[.90,-.88],[.99,-.63],[1,-.3],[1,0],[1,.3],[.99,.64],[.88,.88],[.64,1],[.001,1]]);
  else g=new T.SphereGeometry(1,48,30);
  const colors=[],pos=g.attributes.position,tint=new T.Color(),white=new T.Color(0xfff4e9);
  const swirl=new T.Color(k==='mallow'?0xffb8bd:k==='slime'?0x71dcdf:0xf27812);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),a=Math.atan2(z,x);
    tint.set(color);
    if(k==='mallow')tint.copy(white).lerp(swirl,.78*(.5+.5*Math.cos(a*5+y*2.8)));
    if(k==='slime')tint.lerp(swirl,.76*(.5+.5*Math.sin(y*5.7+2.4*Math.sin(a))));
    if(k==='wax')tint.lerp(white,.47*(.5+.5*Math.sin(12*y+1.4*Math.sin(a*3))));
    if(k==='soap')tint.lerp(white,.42*Math.exp(-230*(y+.16+.10*Math.sin(x*5+z))**2));
    if(k==='pudding')tint.lerp(swirl,.54*(.5+y*.5)**3);
    colors.push(tint.r,tint.g,tint.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));mat.color.set(0xffffff);mat.vertexColors=true;
  if(k==='wax'){
    const open={value:0};mat.userData.crack=open;
    mat.onBeforeCompile=shader=>{
      shader.uniforms.crackOpen=open;
      shader.vertexShader='varying vec3 shellPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nshellPoint=position;');
      shader.fragmentShader='uniform float crackOpen;varying vec3 shellPoint;\n'+
        shader.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec3 p=shellPoint;
          float jag=.053*sin(14.*p.y+2.*p.z)+.025*sin(23.*p.y-4.*p.z);
          float split=min(abs(p.x+.30*p.y-.21+jag),abs(.62*p.x-.46*p.z+.69*p.y+.18+jag));
          float lip=1.-smoothstep(.026*crackOpen,.049*crackOpen+.002,split);
          float core=1.-smoothstep(.013*crackOpen,.035*crackOpen+.001,split);
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.32,.14,.12),vec3(.96,.49,.14),core),lip*crackOpen);
        `);
    };
  }
  const give={jelly:1.12,pudding:1.16,slime:1.26,crunch:1.14,wax:1.14,mallow:1.13,soap:.88}[k];
  function at(x,y,z,p){
    let orig;
    if(k==='soap')orig=[x*1.75,.5+y,z*1.05];
    else if(k==='jelly'){
      const side=(x+half*.5)*.5;
      const seam=(.035*Math.sin(z*13.+y*5.)+.017*Math.cos(y*15.))*(1-Math.abs(side)*2);
      orig=[side*1.32+seam,.5+y,z*1.22];
    }
    else orig=latheShape(k,x,y,z);
    const [ox,oy,oz]=orig,a=Math.atan2(oz,ox);
    const pleat=k==='mallow'?.12*Math.cos(oy*17+a*2):0;
    const spread=1+p*give*(1+.105*Math.sin(a*3+2*k.length)+.081*Math.cos(a*5+oy)+pleat);
    const Y=oy*(item.height*(1-p)+bottom*p);
    const fracture=half*Math.max(0,p-.37)*.56;
    return drip(ox*spread+fracture,oz*spread+fracture*.31,Y);
  }
  return shaped(group,g,mat,(...v)=>at(...v,0),(...v)=>at(...v,.62),(...v)=>at(...v,1));
}

const bits={
  jelly:{count:20,color:[0x72d454,0x9aeb68],size:.16,at:.45},
  pudding:{count:12,color:[0xffa81c,0xffc043],size:.077,at:.61},
  slime:{count:10,color:[0x9c8be6,0x84cddc],size:.088,at:.72},
  crunch:{count:180,color:[0x9b172a,0xcf3330,0xec5743,0xb52028],size:.112,at:.29},
  wax:{count:32,color:[0xf5bac7,0xf289a7,0xffdfc8],size:.145,at:.32},
  soap:{count:32,color:[0x9ddbd0,0x79caba],size:.084,at:.38}
};
// Crunch granules use the ruby jelly cubes from the crunch toy. The same
// instances form its packed surface and scatter as successive seams give way.
function fragments(group,item){
  const cfg=bits[item.id];if(!cfg)return null;
  const crunch=item.id==='crunch', wax=item.id==='wax', soap=item.id==='soap';
  const angular=wax||soap||item.id==='jelly';
  const g=crunch?roundedBox(1.56,1.56,1.25,.25,3):new T.IcosahedronGeometry(1,angular?0:1);
  const mesh=new T.InstancedMesh(g,skin(0xffffff,crunch?95:50),cfg.count);mesh.frustumCulled=false;group.add(mesh);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const transform=new T.Object3D(), pieces=[];
  let seed=4829;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<cfg.count;i++){
    const a=i*2.399963, v=(i+.5)/cfg.count*2-1, ring=Math.sqrt(1-v*v);
    const size=cfg.size*(.72+.54*random());
    pieces.push({a,v,ring,size,threshold:cfg.at+random()*(.93-cfg.at),distance:1.13+1.28*random(),
      speed:.83+.63*random(),spin:random()*5,age:-1,launch:null});
    mesh.setColorAt(i,new T.Color(cfg.color[i%cfg.color.length]));
  }
  let lastDepth=-1,settling=false;
  return (p,dt)=>{
    if(p===lastDepth&&!settling)return false;
    lastDepth=p;
    let moving=false;
    pieces.forEach((b,i)=>{
      let x=Math.cos(b.a)*b.ring*(.665+.62*p),z=Math.sin(b.a)*b.ring*(.665+.62*p);
      let y=(.5+b.v*.445)*(item.height*(1-p)+bottom*p),s=b.size;
      if(b.age<0&&p>=b.threshold){
        b.age=0;
        if(!crunch){x=Math.cos(b.a)*.91;z=Math.sin(b.a)*.91;}
        b.launch=[x,y,z];
      }
      if(b.age>=0){
        b.age=Math.min(1,b.age+dt*b.speed);
        const t=b.age,travel=1-(1-t)**2;
        const tx=b.distance*Math.cos(b.a),tz=b.distance*Math.sin(b.a);
        x=T.MathUtils.lerp(b.launch[0],tx,travel);z=T.MathUtils.lerp(b.launch[2],tz,travel);
        const base=Math.hypot(x,z)<bedRadius?0:Math.abs(x)<1.86&&Math.abs(z+.04)<1.16?-.41:floorY;
        y=Math.max(base+s*.63,b.launch[1]+(1.7+b.speed)*t-6*t*t);
        moving||=t<1;
      }else if(!crunch)s=0;
      transform.position.set(x,y,z);
      transform.scale.set(s*(soap?1.5:1),s*(wax?.31:soap?.43:1),s);
      transform.rotation.set(b.a+b.age*.8,b.spin+b.age*2,b.v+b.age*b.spin);
      transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;settling=moving;return moving;
  };
}

export function createSample(item){
  const group=new T.Group();
  let bodies;
  if(item.id==='clay')bodies=clay(group);
  else if(item.id==='jelly')bodies=[softBody(group,item,-1),softBody(group,item,1)];
  else bodies=[softBody(group,item)];
  const debris=fragments(group,item);
  function pose(depth,flow,dt){
    const middle=Math.min(1,depth/.62),final=Math.max(0,(depth-.62)/.38);
    for(const mesh of bodies){
      if(mesh.material.userData.crack)mesh.material.userData.crack.value=T.MathUtils.smoothstep(depth,.24,.80);
      if(mesh.material.userData.marbling)mesh.material.userData.marbling.value=final;
      mesh.morphTargetInfluences[0]=middle*(1-final);
      mesh.morphTargetInfluences[1]=final*(1-flow);
      mesh.morphTargetInfluences[2]=final*flow;
      // Flow continues just after the die bottoms out.
      mesh.scale.set(1+.038*flow,1,1+.038*flow);
    }
    return debris?.(depth,dt)??false;
  }
  pose(0,0,0);
  return {group,pose,dispose(){group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose();});}};
}
