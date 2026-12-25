// Each row is a continuous fibre of gel. Its embedded pearls and its wet
// surface share material coordinates, including while the fibres separate.
function createPearlSlime(T,ball,camera,canvas,wake){
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const front=V(0,0,1),inverse=new T.Quaternion();
  const point=V(),world=V(),dummy=new T.Object3D();
  const contacts=new Map(),gel=new T.BufferGeometry();
  const material=new T.MeshPhysicalMaterial({color:0xffb3c9,transparent:true,roughness:.07,transmission:.96,ior:1.347,
    thickness:.072,attenuationColor:0xfa92b6,attenuationDistance:1.35,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:.74});
  material.onBeforeCompile=shader=>{
    // The worktop is CSS behind a transparent canvas. Supply its radiance
    // where the refraction sampler contains no rendered bead.
    const optics=T.ShaderChunk.transmission_pars_fragment.replace(
      'return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );',`
      vec4 sampled=textureLod(transmissionSamplerMap,fragCoord,lod);
      vec3 backing=mix(vec3(.94,.82,.72),sampled.rgb/max(.001,sampled.a),smoothstep(.04,.89,sampled.a));
      return vec4(backing,sampled.a);`).replace(
      'vec3 attenuatedColor = transmittance * transmittedLight.rgb;',
      'vec3 attenuatedColor = mix(transmittance,vec3(1.,.94,.97),.92*smoothstep(.67,.99,transmittedLight.a)) * transmittedLight.rgb;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <transmission_pars_fragment>',optics).replace('#include <opaque_fragment>',`
      vec3 reflected=reflect(-normalize(vViewPosition),normal);
      vec2 box=abs((reflected.xy-vec2(-.46,.55))/vec2(.09,.39));
      float gleam=exp(-box.x*box.x-pow(box.y,4.));
      float blush=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.55);
      outgoingLight=mix(outgoingLight,vec3(.97,.48,.64),.10+.20*blush)+vec3(.67,.65,.68)*gleam;
      material.transmissionAlpha=max(material.transmissionAlpha,.44+.30*blush+.40*gleam);
      #include <opaque_fragment>`);
  };
  const surface=new T.Mesh(gel,material);surface.frustumCulled=false;surface.visible=false;ball.add(surface);
  // A shared surface-net mesh merges touching liquid fibres into one visible
  // boundary. Subsequent gestures deform the mesh in its material coordinates.
  const nx=55,ny=39,nz=39,origin=V(-1.33,-1.01,-1.01);
  const dx=-2*origin.x/(nx-1),dy=-2*origin.y/(ny-1),dz=-2*origin.z/(nz-1);
  const sy=nx,sz=nx*ny,cells=nx*ny*nz;
  const field=new Float32Array(cells),ids=new Int32Array(cells);
  const corners=[0,1,sy,sy+1,sz,sz+1,sz+sy,sz+sy+1];
  const edges=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const maxVerts=cells,rest=new Float32Array(3*maxVerts);
  const pos=new T.BufferAttribute(new Float32Array(rest.length),3).setUsage(T.DynamicDrawUsage);
  const norm=new T.BufferAttribute(new Float32Array(rest.length),3).setUsage(T.DynamicDrawUsage);
  const indices=new T.BufferAttribute(new Uint32Array(cells*9),1).setUsage(T.DynamicDrawUsage);
  gel.setIndex(indices);gel.setAttribute('position',pos);gel.setAttribute('normal',norm);
  let rows=[],pearls=[],source=null,amount=-1,vertexCount=0,indexCount=0;
  const dents=createCrunchDents(T,ball,camera,canvas),offset=V(),site=V(),corner=V();
  let scale=1,low=V(),high=V();
  function clear(){
    contacts.clear();dents.clear();
  }
  function build(s){
    clear();source=s;amount=s.mesh.userData.fillCount??s.count;scale=Math.cbrt(amount/s.count);
    let seed=23467;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const count=Math.max(3,Math.round(18*scale*scale));
    rows=[];pearls=[];
    for(let j=0;j<count;j++){
      let best=null,bestGap=-1;
      for(let k=0;k<36;k++){
        const angle=6.28318*random(),r=.66*Math.sqrt(random());
        const y=r*Math.cos(angle)*.83,z=r*Math.sin(angle);
        let gap=.26*(1-r/.76)+.13;
        for(const row of rows)gap=Math.min(gap,Math.hypot(y-row.y,z-row.z));
        if(gap>bestGap){bestGap=gap;best={y,z,r};}
      }
      const row={...best,phase:6.28318*random(),half:Math.sqrt(1-(best.r/.84)**2)*(.95+.18*random()),
        shift:(random()-.5)*.18,sag:.035+.25*random(),pearls:[]};
      rows.push(row);
    }
    const slots=s.samples.slice().sort((a,b)=>a.slot-b.slot);
    for(let i=0;i<amount;i++){
      const row=rows[i%count],sample=slots[i],p={row,rad:sample.pearlScale*s.size/scale,slot:i,base:V(),world:V()};
      pearls.push(p);row.pearls.push(p);
    }
    for(const row of rows)row.pearls.forEach((p,i,arr)=>{
      p.x=row.shift+row.half*(2*(i+.48+.64*(random()-.5))/arr.length-1)*.95;
    });
    rebuild();
  }
  function centre(row,x,out){
    const u=(x-row.shift)/row.half,rounded=1-.32*Math.min(1,u*u);
    return out.set(x,row.y*rounded+.133*Math.sin(4.3*x+row.phase),
      row.z*rounded+.125*Math.cos(4.1*x+row.phase));
  }
  function rebuild(){
    field.fill(0);
    for(const row of rows){
      for(const p of row.pearls)centre(row,p.x,p.base);
      for(let ix=1;ix<nx-1;ix++){
        const x=origin.x+ix*dx,u=Math.abs(x-row.shift)/row.half;
        if(u>1.14)continue;
        const cap=Math.sqrt(Math.max(0,1-Math.max(0,(u-.85)/.29)**2));
        let radius=(.205+.026*Math.cos(x*5+row.phase))*cap;
        for(const p of row.pearls){
          const delta=x-p.x,r=p.rad+.023;
          if(Math.abs(delta)<r)radius=Math.max(radius,Math.sqrt(r*r-delta*delta));
        }
        if(radius<.012)continue;
        centre(row,x,point);
        const support=1.4143*radius,inv=1/(support*support);
        const y0=Math.max(1,Math.ceil((point.y-support-origin.y)/dy)),y1=Math.min(ny-2,Math.floor((point.y+support-origin.y)/dy));
        const z0=Math.max(1,Math.ceil((point.z-support-origin.z)/dz)),z1=Math.min(nz-2,Math.floor((point.z+support-origin.z)/dz));
        for(let iz=z0;iz<=z1;iz++){
          const offZ=(origin.z+iz*dz-point.z)**2;
          for(let iy=y0;iy<=y1;iy++){
            const d=1-((origin.y+iy*dy-point.y)**2+offZ)*inv;
            if(d>0)field[ix+sy*iy+sz*iz]+=d*d;
          }
        }
      }
    }
    vertexCount=indexCount=0;
    function quad(i,a,b,flip){
      const A=ids[i],B=ids[i-a],C=ids[i-a-b],D=ids[i-b];
      const ar=indices.array;
      ar[indexCount++]=A;ar[indexCount++]=flip?C:B;ar[indexCount++]=flip?B:C;
      ar[indexCount++]=A;ar[indexCount++]=flip?D:C;ar[indexCount++]=flip?C:D;
    }
    for(let iz=0;iz<nz-1;iz++)for(let iy=0;iy<ny-1;iy++)for(let ix=0;ix<nx-1;ix++){
      const i=ix+sy*iy+sz*iz,start=field[i]>.25;
      let mask=0;
      for(let j=0;j<8;j++)if(field[i+corners[j]]>.25)mask|=1<<j;
      if(mask===0||mask===255)continue;
      let x=0,y=0,z=0,n=0;
      for(const [a,b] of edges){
        if(((mask>>a)^(mask>>b))&1){
          const f=field[i+corners[a]],t=(.25-f)/(field[i+corners[b]]-f);
          x+=(a&1)+((b&1)-(a&1))*t;
          y+=((a>>1)&1)+(((b>>1)&1)-((a>>1)&1))*t;
          z+=(a>>2)+((b>>2)-(a>>2))*t;n++;
        }
      }
      ids[i]=vertexCount;const k=3*vertexCount++;
      rest[k]=origin.x+dx*(ix+x/n);rest[k+1]=origin.y+dy*(iy+y/n);rest[k+2]=origin.z+dz*(iz+z/n);
      if(start!==(field[i+1]>.25))quad(i,sy,sz,!start);
      if(start!==(field[i+sy]>.25))quad(i,sz,1,!start);
      if(start!==(field[i+sz]>.25))quad(i,1,sy,!start);
    }
    indices.clearUpdateRanges();indices.addUpdateRange(0,indexCount);indices.needsUpdate=true;
    gel.setDrawRange(0,indexCount);
  }
  function deform(x,y,z,out){
    out.set(x,y,z);
    dents.sample(site.set(x,y,z),offset);
    out.add(offset);
    return out.multiplyScalar(scale);
  }
  function hit(ray,out){
    if(!source)return -1;
    const bead=ray.intersectObject(source.mesh,false)[0],skin=ray.intersectObject(surface,false)[0];
    if(!skin&&!bead)return -1;
    if(bead&&(!skin||bead.distance<skin.distance)){
      const pearl=pearls[bead.instanceId];
      point.copy(bead.point);ball.worldToLocal(point);
      out.subVectors(point,pearl.world).multiplyScalar(1/scale).add(pearl.base);
      return bead.instanceId;
    }
    const {a,b,c}=skin.face,w=skin.barycoord;
    out.fromArray(rest,3*a).multiplyScalar(w.x)
      .addScaledVector(corner.fromArray(rest,3*b),w.y).addScaledVector(corner.fromArray(rest,3*c),w.z);
    point.copy(skin.point);ball.worldToLocal(point);
    let near=Infinity,id=-1;
    for(const p of pearls){const d=p.world.distanceToSquared(point);if(d<near){near=d;id=p.slot;}}
    return id;
  }
  function down(e,id,hitPoint){
    if(contacts.size>=5||!pearls[id])return;
    front.set(0,0,1).applyQuaternion(inverse.copy(ball.quaternion).invert());
    contacts.set(e.pointerId,dents.begin(hitPoint,front,e.pressure||.5,performance.now(),e));
    wake();
  }
  const pearlFrame=new T.Matrix3();
  function move(e,hitTest){
    const mark=contacts.get(e.pointerId);if(!mark)return;
    const stretching=dents.drag(mark,e,2*scale);
    const hitPoint=stretching?null:hitTest(e);
    if(hitPoint)dents.trace(mark,hitPoint);
    mark.pressure=e.pressure||.5;
    wake();
  }
  function release(e){
    const touch=contacts.get(e.pointerId);if(!touch)return;
    dents.release(touch,performance.now());contacts.delete(e.pointerId);
    if(e.type==='pointerup')crunchAudio.water('release',.65);wake();
  }
  function update(s){
    if(source!==s||amount!==(s.mesh.userData.fillCount??s.count))build(s);
    const fading=dents.advance(performance.now());
    dents.frame(pearlFrame.identity().multiplyScalar(scale),1,.16*scale);
    low.setScalar(Infinity);high.setScalar(-Infinity);
    for(let i=0;i<vertexCount;i++){
      const k=3*i;deform(rest[k],rest[k+1],rest[k+2],point);pos.setXYZ(i,point.x,point.y,point.z);
      world.copy(point).applyQuaternion(ball.quaternion);low.min(world);high.max(world);
    }
    const n=norm.array,p=pos.array,idx=indices.array;
    n.fill(0,0,vertexCount*3);
    for(let i=0;i<indexCount;i+=3){
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
      n[a]+=nx;n[a+1]+=ny;n[a+2]+=nz;n[b]+=nx;n[b+1]+=ny;n[b+2]+=nz;n[c]+=nx;n[c+1]+=ny;n[c+2]+=nz;
    }
    for(const a of [pos,norm]){a.clearUpdateRanges();a.addUpdateRange(0,vertexCount*3);a.needsUpdate=true;}
    gel.boundingSphere??=new T.Sphere();gel.boundingSphere.center.set(0,0,0);gel.boundingSphere.radius=4;
    for(const pearl of pearls){
      const {x,y,z}=pearl.base;deform(x,y,z,pearl.world);
      dummy.position.copy(pearl.world);dummy.scale.setScalar(pearl.rad*scale);dummy.updateMatrix();
      s.mesh.setMatrixAt(pearl.slot,dummy.matrix);
    }
    s.mesh.instanceMatrix.needsUpdate=true;s.mesh.boundingSphere=null;
    if(!dents.shaped){
      const w=camera.right-camera.left,h=camera.top-camera.bottom;
      camera.zoom=Math.min(1.27,.91*w/(high.x-low.x),.61*h/(high.y-low.y));
      camera.position.x=(low.x+high.x)/2;camera.position.y=(low.y+high.y)/2;
      camera.updateProjectionMatrix();camera.updateMatrixWorld();
    }
    return {moving:fading,bottom:low.y,left:low.x,right:high.x,spread:0};
  }
  function enable(on){surface.visible=on;if(!on){clear();source=null;}}
  return {clear,enable,update,down,move,release,hit,get contactIds(){return contacts.keys();},get count(){return contacts.size;}};
}
