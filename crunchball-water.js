// Each bead refracts through its entrance and exit surfaces. Four nearby beads
// behind it supply a second optical layer without a framebuffer pass per bead.
function waterBeadMaterial(T){
  return new T.ShaderMaterial({
    uniforms:{layers:{value:null},overlap:{value:0}},
    vertexShader:`varying vec3 N,offset,tint;varying float radius;flat varying int row;
      void main(){
        mat3 axes=mat3(instanceMatrix);
        vec3 lengths=vec3(length(axes[0]),length(axes[1]),length(axes[2]));
        N=normalMatrix*axes*(normal/(lengths*lengths));
        offset=mat3(modelViewMatrix)*axes*position;
        #ifdef USE_INSTANCING_COLOR
          tint=instanceColor;
        #else
          tint=vec3(1.);
        #endif
        radius=pow(lengths.x*lengths.y*lengths.z,1./3.);
        row=gl_InstanceID;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`uniform highp sampler2D layers;uniform float overlap;
      varying vec3 N,offset,tint;varying float radius;flat varying int row;
      float panel(vec3 r,vec3 c,vec2 size){
        vec3 h=normalize(cross(vec3(0.,1.,0.),c)),v=cross(c,h);
        vec2 uv=abs(vec2(dot(r,h),dot(r,v)))/max(.01,dot(c,r));
        vec2 d=(uv-size)/.045;
        return (1.-smoothstep(-1.,1.,max(d.x,d.y)))*step(0.,dot(c,r));
      }
      vec3 reflected(vec3 r){
        vec3 sky=mix(vec3(.30,.23,.20),vec3(.93,.87,.77),smoothstep(-.42,.69,r.y));
        sky*=1.-.54*panel(r,normalize(vec3(.50,-.14,-.8)),vec2(.34,.45));
        sky+=vec3(2.2)*panel(r,normalize(vec3(-.45,.71,.54)),vec2(.32,.14));
        return sky+vec3(1.6)*panel(r,normalize(vec3(.64,.36,-.54)),vec2(.046,.37));
      }
      void main(){
        vec3 n=normalize(N),inc=vec3(0.,0.,-1.),inside=refract(inc,n,1./1.336);
        float chord=-2.*dot(inside,n);
        vec3 exitN=normalize(n+chord*inside),ray=refract(inside,-exitN,1.336);
        if(dot(ray,ray)<.1)ray=reflect(inside,-exitN);
        vec3 origin=offset+radius*chord*inside;
        // A curved bead images both the pale tabletop and the darker studio
        // beyond its edge. The neighbouring bead has its own optical path.
        float horizon=smoothstep(.22,.55,ray.y+.20*ray.x);
        vec3 light=mix(vec3(.96,.91,.81),vec3(.28,.29,.32),horizon);
        light+=vec3(.26,.28,.31)*exp(-9.*abs(ray.y+.44));
        float nearest=20.,pink=0.,crossings=0.;vec3 backN=vec3(0.);
        float ambient=1.;
        if(overlap>.5){
          ambient=texelFetch(layers,ivec2(4,row),0).w;
          for(int i=0;i<4;i++){
            vec4 bead=texelFetch(layers,ivec2(i,row),0);vec3 d=bead.xyz-origin;
            float along=dot(d,ray),disc=bead.w*bead.w-dot(d,d)+along*along;
            if(abs(bead.w)<.001||disc<=0.||along<.0)continue;
            crossings+=1.;float t=along-sqrt(disc);
            if(t<nearest){nearest=t;backN=normalize(ray*t-d);pink=step(bead.w,0.);}
          }
        }
        if(nearest<19.){
          float face=abs(dot(backN,-ray)),rim=pow(1.-face,1.55);
          vec3 under=mix(light,vec3(.57,.56,.56),.18);
          under*=mix(vec3(.97,.95,.93),vec3(.98,.70,.76),pink);
          light=mix(under,reflected(reflect(ray,backN)),.14+.65*rim);
          light*=.78+.22*face;
          light+=vec3(.48)*pow(max(0.,dot(backN,normalize(vec3(-.43,.69,.62)))),19.);
        }
        vec3 R=reflect(inc,n);
        float edge=1.-max(0.,n.z),fres=.035+.84*pow(edge,3.4);
        vec3 wet=light*pow(tint,vec3(.25+.52*chord))*ambient/(1.+.049*crossings);
        wet*=.85+.15*dot(n,normalize(vec3(-.36,.61,.70)));
        // The focus and its shadow travel around the bottom of the lens.
        float crescent=length(n.xy+vec2(.13,.40));
        wet*=1.-.28*exp(-15.*abs(crescent-.64))*(1.-smoothstep(-.1,.65,n.y));
        wet+=vec3(.54,.48,.43)*exp(-24.*abs(crescent-.60))*(1.-smoothstep(-.25,.4,n.y));
        wet=mix(wet,reflected(R),fres);
        wet+=vec3(1.,.99,.97)*(1.55*panel(R,normalize(vec3(-.44,.70,.55)),vec2(.30,.105))
          +.80*panel(R,normalize(vec3(.68,.49,.34)),vec2(.046,.19))
          +.43*panel(R,normalize(vec3(-.41,-.65,-.65)),vec2(.33,.039)));
        gl_FragColor=vec4(wet,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

function createWaterCluster(T,ball,camera,canvas,wake){
  const V=()=>new T.Vector3(),up=V().set(0,1,0),axis=V().set(1,0,0);
  const group=new T.Group();ball.add(group);
  const contacts=new Map(),dummy=new T.Object3D(),inverse=new T.Quaternion();
  const a=V(),c=V(),d=V(),vertical=V(),front=V();
  const dents=createCrunchDents(T,ball,camera,canvas),offset=V(),site=V();
  let material,beads=[],bonds=[],startGap=0,unit=1;
  let squeezeGoal=0;
  let pixels=null,layers=null,source=null,amount=-1;
  const segments=14,sides=7,maxTubes=390,verts=(segments+1)*sides;
  const geometry=new T.BufferGeometry(),indices=[];
  const positions=new T.BufferAttribute(new Float32Array(maxTubes*verts*3),3).setUsage(T.DynamicDrawUsage);
  const normals=new T.BufferAttribute(new Float32Array(positions.array.length),3).setUsage(T.DynamicDrawUsage);
  for(let k=0;k<maxTubes;k++)for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){
    const p=k*verts+i*sides+j,q=k*verts+i*sides+(j+1)%sides;
    indices.push(p,q,p+sides,q,q+sides,p+sides);
  }
  geometry.setAttribute('position',positions);geometry.setAttribute('normal',normals);geometry.setIndex(indices);
  const threadMat=new T.MeshPhysicalMaterial({color:0xffeef1,roughness:.075,metalness:.05,clearcoat:1,
    transparent:true,opacity:.53,side:T.DoubleSide,depthWrite:false,envMapIntensity:1.4});
  threadMat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      float ribbon=pow(max(0.,dot(normal,normalize(vec3(-.31,.77,.55)))),9.);
      outgoingLight=mix(vec3(.50,.41,.42),outgoingLight,.37)+vec3(.75,.74,.72)*ribbon;
      diffuseColor.a=.24+.46*grazing+.28*ribbon;
      #include <opaque_fragment>`);
  };
  const strands=new T.Mesh(geometry,threadMat);strands.frustumCulled=false;strands.renderOrder=2;group.add(strands);
  const ring=Array.from({length:sides},(_,j)=>[Math.cos(j*2*Math.PI/sides),Math.sin(j*2*Math.PI/sides)]);
  const side=V(),normal=V(),tangent=V(),spine=V(),left=V(),right=V();
  let tubes=0;
  function tube(start,end,r){
    if(tubes>=maxTubes)return;
    tangent.subVectors(end,start);
    if(tangent.lengthSq()<.00001)return;
    side.crossVectors(tangent,vertical);
    if(side.lengthSq()<.00001)side.crossVectors(tangent,axis);
    side.normalize();
    for(let i=0;i<=segments;i++){
      const t=i/segments,bow=4*t*(1-t);
      spine.lerpVectors(start,end,t);
      normal.crossVectors(side,tangent).normalize();
      const width=r*(1+.80*(1-bow)**3);
      for(let j=0;j<sides;j++){
        const [x,y]=ring[j],k=tubes*verts+i*sides+j;
        c.copy(side).multiplyScalar(x).addScaledVector(normal,y);
        positions.setXYZ(k,spine.x+c.x*width,spine.y+c.y*width,spine.z+c.z*width);
        normals.setXYZ(k,c.x,c.y,c.z);
      }
    }
    tubes++;
  }
  function clear(){
    contacts.clear();dents.clear();squeezeGoal=0;
  }
  function load(s){
    clear();source=s;amount=s.mesh.userData.fillCount??s.count;
    material=s.mat;pixels=new Float32Array(amount*20);layers?.dispose();
    layers=new T.DataTexture(pixels,5,amount,T.RGBAFormat,T.FloatType);material.uniforms.layers.value=layers;
    material.uniforms.overlap.value=1;
    beads=s.samples.filter(p=>p.slot<amount).sort((p,q)=>p.slot-q.slot).map(sample=>{
      const seed=sample.shade,rad=s.size*(.87+.25*seed);
      return {base:sample.bind.clone().multiplyScalar(Math.cbrt(amount/s.count)*.97),p:V(),view:V(),
        rad,seed,pink:s.rose&&sample.shade>.38,sign:1,flatten:0};
    });
    // Settle contacts once in material coordinates; no collision loop runs at rest.
    for(let k=0;k<44;k++){
      for(const bead of beads)bead.base.multiplyScalar(.992);
      for(let i=0;i<amount;i++)for(let j=0;j<i;j++){
        const m=beads[i],n=beads[j];a.subVectors(m.base,n.base);const dist=a.length(),touch=(m.rad+n.rad)*.96;
        if(dist>0&&dist<touch){a.multiplyScalar((touch-dist)*.5/dist);m.base.add(a);n.base.sub(a);}
      }
    }
    bonds=[];
    for(let i=0;i<amount;i++)for(let j=0;j<i;j++)
      if(beads[i].base.distanceTo(beads[j].base)<1.18*(beads[i].rad+beads[j].rad))bonds.push([i,j]);
  }
  function down(e,slot,hitPoint){
    if(!beads[slot]||contacts.size>=5)return;
    if(!contacts.size){unit=(camera.top-camera.bottom)/(canvas.clientHeight*camera.zoom);}
    front.set(0,0,1).applyQuaternion(inverse.copy(ball.quaternion).invert());
    const touch={x:e.clientX,y:e.clientY,mark:dents.begin(hitPoint,front,e.pressure||.5,performance.now(),e)};
    contacts.set(e.pointerId,touch);
    if(contacts.size===2){
      const [l,r]=contacts.values();startGap=Math.hypot(l.x-r.x,l.y-r.y);
      axis.set(r.x-l.x,l.y-r.y,0).normalize().applyQuaternion(inverse.copy(ball.quaternion).invert());
    }
    wake();
  }
  function move(e,hitTest){
    const t=contacts.get(e.pointerId);if(!t)return;
    t.x=e.clientX;t.y=e.clientY;
    let gapChange=0;
    if(contacts.size===2&&!dents.pulling){
      const [l,r]=contacts.values();
      gapChange=(Math.hypot(l.x-r.x,l.y-r.y)-startGap)*unit;
    }
    const stretching=(gapChange>=-.04||dents.returning(t.mark,e))&&dents.drag(t.mark,e,2*Math.cbrt(amount/source.count));
    const hitPoint=stretching?null:hitTest(e);
    if(hitPoint)dents.trace(t.mark,hitPoint);
    t.mark.pressure=e.pressure||.5;
    squeezeGoal=Math.min(1.05,Math.max(0,-1.45*gapChange));
    wake();
  }
  function release(e){
    const touch=contacts.get(e.pointerId);if(!touch)return;
    dents.release(touch.mark,performance.now());contacts.delete(e.pointerId);
    squeezeGoal=0;
    if(contacts.size){
      if(contacts.size>=2){
        const [l,r]=contacts.values();startGap=Math.hypot(l.x-r.x,l.y-r.y);
        axis.set(r.x-l.x,l.y-r.y,0).normalize().applyQuaternion(inverse.copy(ball.quaternion).invert());
      }
    }
    if(e.type==='pointerup')crunchAudio.water('release',.54);
    wake();
  }
  function update(s,dt,slime){
    if(source!==s||amount!==(s.mesh.userData.fillCount??s.count))load(s);
    const fading=dents.advance(performance.now()),compress=.08*squeezeGoal;
    inverse.copy(ball.quaternion).invert();vertical.copy(up).applyQuaternion(inverse);
    front.set(0,0,1).applyQuaternion(inverse);
    dents.frame(null,Math.cbrt(amount/s.count),s.size*1.25);
    const width=1+.014*dents.depth,depthScale=1/(width*width);
    for(const m of beads){
      const k=m.base.dot(axis);
      m.p.copy(m.base).addScaledVector(axis,-compress*k);
      if(slime)m.p.addScaledVector(vertical,-.28*m.base.dot(vertical));
      const depth=m.p.dot(front);
      m.p.multiplyScalar(width).addScaledVector(front,depth*(depthScale-width));
      const local=dents.sample(m.base,offset);
      m.p.add(offset);m.flatten=.18*local;
      m.axis??=V();m.axis.copy(front);
    }
    tubes=0;
    for(const [i,j] of bonds){
      const m=beads[i],n=beads[j];
      d.subVectors(n.p,m.p);const dist=d.length();
      if(dist<.001||dist<.80*(m.rad+n.rad))continue;
      d.divideScalar(dist);
      left.copy(m.p).addScaledVector(d,m.rad*.82);
      right.copy(n.p).addScaledVector(d,-n.rad*.82);
      tube(left,right,.037);
    }
    geometry.setDrawRange(0,tubes*segments*sides*6);positions.needsUpdate=normals.needsUpdate=true;
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(let i=0;i<amount;i++){
      const m=beads[i],height=1-m.flatten,width=1/Math.sqrt(height);
      dummy.position.copy(m.p);dummy.scale.set(m.rad*width,m.rad*height,m.rad*width);
      dummy.quaternion.setFromUnitVectors(up,m.axis);dummy.updateMatrix();s.mesh.setMatrixAt(i,dummy.matrix);
      m.view.copy(m.p).applyQuaternion(ball.quaternion);
      minX=Math.min(minX,m.view.x-m.rad*width);maxX=Math.max(maxX,m.view.x+m.rad*width);
      minY=Math.min(minY,m.view.y-m.rad*width);maxY=Math.max(maxY,m.view.y+m.rad*width);
    }
    for(let i=0;i<amount;i++){
      const m=beads[i],ids=[-1,-1,-1,-1],scores=[Infinity,Infinity,Infinity,Infinity];
      for(let j=0;j<amount;j++){
        const n=beads[j];if(n.view.z>=m.view.z-.025)continue;
        a.subVectors(n.view,m.view);const score=a.x*a.x+a.y*a.y+.13*a.z*a.z;
        if(score>=scores[3])continue;
        let k=3;while(k>0&&score<scores[k-1]){ids[k]=ids[k-1];scores[k]=scores[k-1];k--;}
        ids[k]=j;scores[k]=score;
      }
      a.copy(m.base).normalize().applyQuaternion(ball.quaternion);
      pixels[20*i+19]=.79+.19*a.y-.09*a.x+.12*a.z;
      for(let k=0;k<4;k++){
        const n=beads[ids[k]],idx=20*i+4*k;
        if(n){
          a.subVectors(n.view,m.view);pixels[idx]=a.x;pixels[idx+1]=a.y;pixels[idx+2]=a.z;
          pixels[idx+3]=n.pink?-n.rad:n.rad;
        }
        else pixels.fill(0,idx,idx+4);
      }
    }
    layers.needsUpdate=true;s.mesh.instanceMatrix.needsUpdate=true;
    s.mesh.boundingSphere=null; // Recompute only when a new pointer actually raycasts.
    if(!dents.shaped){
      const w=camera.right-camera.left,h=camera.top-camera.bottom;
      camera.zoom=Math.min(1,.89*w/(maxX-minX),.62*h/(maxY-minY));camera.updateProjectionMatrix();
      camera.position.x=(minX+maxX)/2;camera.position.y=(minY+maxY)/2;
      camera.updateMatrixWorld();
    }
    return {moving:fading,bottom:minY,left:minX,right:maxX,spread:0};
  }
  function materialPoint(slot,worldPoint,out){
    const m=beads[slot];
    site.copy(worldPoint);ball.worldToLocal(site);
    out.subVectors(site,m.p).add(m.base);
  }
  function enable(on){group.visible=on;if(!on){clear();source=null;}}
  enable(false);
  return {materialPoint,update,enable,clear,down,move,release,get contactIds(){return contacts.keys();},get count(){return contacts.size;}};
}
