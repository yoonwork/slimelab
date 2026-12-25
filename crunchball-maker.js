// A tied latex neck is also used on the playable ball, in material coordinates.
function makeLatexKnot(T){
  const group=new T.Group();
  const latex=new T.MeshPhysicalMaterial({color:0xffd7dd,roughness:.21,clearcoat:.85,
    transparent:true,opacity:.80,side:T.DoubleSide});
  const loop=new T.Mesh(new T.TorusGeometry(.085,.039,8,22),latex);
  loop.position.y=.065;loop.rotation.set(1.12,.33,-.46);group.add(loop);
  const tip=new T.Mesh(new T.LatheGeometry([[.049,0],[.042,.07],[.069,.16],[.124,.215],[.134,.236],[.108,.234],[.054,.17]]
    .map(([r,y])=>new T.Vector2(r,y)),20),latex);
  tip.position.set(.009,.07,0);tip.rotation.z=-.32;tip.scale.z=.55;group.add(tip);
  return group;
}

function createCrunchMaker({T,renderer,canvas,environment,pieces,buttons,lights,wake,onOpen,onClose,onFinish}){
  const $=id=>document.getElementById(id);
  const panel=$('maker'),action=$('makerAction'),next=$('makerNext'),samples=$('makerSamples'),hint=$('makerHint');
  const steps=[...$('makerSteps').children],main=canvas.parentNode;
  const previews=buttons.map((button,i)=>{
    const choice=document.createElement('button');
    choice.setAttribute('aria-label',button.getAttribute('aria-label'));
    choice.append(button.firstElementChild.cloneNode());samples.append(choice);
    choice.onclick=()=>{selected=i;loadFilling();sync();wake();};return choice;
  });
  const scene=new T.Scene();scene.environment=environment;lights(scene);
  const camera=new T.OrthographicCamera(-2,2,4,-4,.1,30);
  camera.position.set(0,3.35,9);camera.lookAt(0,.15,0);camera.updateMatrixWorld();
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const clamp=T.MathUtils.clamp,TAU=2*Math.PI;
  const mat=(color,settings={})=>new T.MeshPhysicalMaterial({color,roughness:.26,clearcoat:.48,...settings});
  const glass=mat(0xfff7f2,{metalness:.16,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide,roughness:.10,clearcoat:1});
  const rim=mat(0xffe9e3,{metalness:.28,transparent:true,opacity:.72,roughness:.14});
  const pinkCeramic=mat(0xeeb5ba),bronze=mat(0x8a5941,{metalness:.58,roughness:.30});
  const brass=mat(0xdbac75,{metalness:.69}),blue=mat(0x275c97,{metalness:.38}),chrome=mat(0xc7c9ca,{metalness:.85});
  const ink=mat(0x413c42),plum=mat(0xbc7389);
  function mesh(parent,geo,material,x=0,y=0,z=0){
    const o=new T.Mesh(geo,material);o.position.set(x,y,z);parent.add(o);return o;
  }
  function group(parent){const o=new T.Group();parent.add(o);return o;}
  function lathe(profile){return new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),64);}
  function ring(parent,r,t,y,m){
    const o=mesh(parent,new T.TorusGeometry(r,t,10,56),m,0,y);o.rotation.x=Math.PI/2;return o;
  }
  function tube(parent,points,width,material){
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    return mesh(parent,new T.TubeGeometry(curve,26,width,8,false),material);
  }
  function cyl(parent,r,h,y,m){return mesh(parent,new T.CylinderGeometry(r,r,h,36),m,0,y);}
  const bench=group(scene),bowl=group(bench),station=group(bench);
  const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=96;
  const ctx=shadowCanvas.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,47);
  g.addColorStop(0,'#805b4d95');g.addColorStop(.65,'#88675740');g.addColorStop(1,'#88675700');
  ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
  const shadow=mesh(bench,new T.PlaneGeometry(3.45,2.65),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(shadowCanvas),transparent:true,depthWrite:false,toneMapped:false}),.09,-1.29,.07);
  shadow.rotation.x=-Math.PI/2;
  mesh(bowl,lathe([[0,-.77],[.45,-.77],[.72,-.59],[.95,-.31],[1.08,-.02],[1.09,.047],[1.04,.055],
    [1.015,-.01],[.90,-.28],[.69,-.52],[.42,-.68],[0,-.68]]),bronze);
  ring(bowl,1.068,.025,.047,brass);ring(bowl,.44,.033,-.76,brass);
  bowl.position.y=-.19;bowl.scale.setScalar(1.31);
  mesh(station,lathe([[0,-1.25],[.88,-1.25],[1.12,-1.22],[1.26,-1.13],[1.31,-1.02],[1.28,-.975],
    [1.18,-.994],[1.06,-1.078],[.80,-1.13],[0,-1.13]]),pinkCeramic);
  ring(station,1.29,.027,-1.01,mat(0xf8d1cd));
  const mixingBowl=group(station),stirrer=group(station);
  mesh(mixingBowl,lathe([[0,-1.10],[.49,-1.10],[.74,-.96],[.96,-.66],[1.09,-.29],[1.10,-.17],
    [1.06,-.17],[1.04,-.29],[.92,-.65],[.70,-.92],[.46,-1.06],[0,-1.06]]),glass).renderOrder=6;
  ring(mixingBowl,1.08,.031,-.165,rim);ring(mixingBowl,.45,.022,-1.075,rim);
  const handle=mat(0xe3b698,{roughness:.28}),paddle=mat(0xf2c3cc,{roughness:.36});
  tube(stirrer,[[0,.09,0],[.065,.48,0],[.13,.93,0],[.18,1.22,0]],.049,handle);
  const blade=mesh(stirrer,new T.SphereGeometry(1,20,12),paddle);blade.scale.set(.13,.28,.045);
  let mixAngle=0,lastMixSound=0;
  const bag=group(station),skinMat=glass.clone();skinMat.opacity=.175;skinMat.color.setHex(0xffe5eb);
  // Open at the top. The last four rings become the gathered neck when tied.
  const profile=[[.01,-1.13],[.31,-1.10],[.52,-1.00],[.69,-.81],[.79,-.55],[.815,-.31],
    [.80,-.08],[.73,.17],[.61,.37],[.46,.51],[.37,.62],[.36,.81],[.39,.85]];
  function smoothProfile(p){
    const c=new T.SplineCurve(p.map(([r,y])=>new T.Vector2(r,y)));
    return c.getPoints(52).map(v=>[v.x,v.y]);
  }
  const wall=smoothProfile(profile),floor=-1.13,shoulder=.615;
  const body=mesh(bag,lathe(wall),skinMat);body.renderOrder=5;
  const skin=body.geometry.attributes.position,rest=skin.array.slice();
  const mouth=ring(bag,.38,.032,.846,rim);mouth.renderOrder=6;
  const neckKnot=makeLatexKnot(T);neckKnot.position.y=.653;bag.add(neckKnot);
  const jaws=group(station);
  for(const sign of [-1,1]){
    tube(jaws,[[-1.51,.38,.42],[-1.22,.48,.40],[-.94,.57,.29*sign],[-.68,.65,.34*sign],[-.29,.80,.26*sign]],.050,blue);
    tube(jaws,[[-.54,.70,.31*sign],[-.30,.79,.265*sign],[-.18,.85,.29*sign],[-.12,.83,.315*sign]],.026,chrome);
  }
  const hinge=mesh(jaws,new T.SphereGeometry(.078,16,10),chrome,-.98,.57,.16);hinge.scale.z=.45;
  const cup=group(station);
  mesh(cup,lathe([[0,0],[.27,0],[.30,.045],[.36,.77],[.366,.84],[.35,.855],[.337,.83],[.275,.075],[0,.075]]),glass).renderOrder=5;
  ring(cup,.354,.016,.843,rim);ring(cup,.286,.016,.042,rim);
  const syringe=group(station);syringe.rotation.z=-.13;syringe.position.set(.01,1.01,.015);
  mesh(syringe,lathe([[.045,0],[.055,.18],[.18,.21],[.193,.26],[.193,1.06],[.18,1.09],[.169,1.06],[.169,.27],[.045,.20]]),glass).renderOrder=5;
  ring(syringe,.19,.013,.25,rim);ring(syringe,.193,.015,1.07,rim);
  const flange=cyl(syringe,.29,.041,1.08,rim);flange.scale.z=.65;
  for(let i=0;i<9;i++)mesh(syringe,new T.BoxGeometry(i%2?.067:.114,.012,.011),ink,-.039,.33+i*.079,.181);
  const plunger=group(syringe);
  cyl(plunger,.166,.103,0,ink);ring(plunger,.16,.012,.042,plum);
  cyl(plunger,.054,.73,.383,rim);
  const thumb=cyl(plunger,.236,.063,.77,plum);thumb.scale.z=.82;
  const liquid=mat(0xb0cbdc,{transparent:true,opacity:.83,roughness:.07,clearcoat:1,depthWrite:false});
  const dose=cyl(syringe,.157,1,0,liquid);
  const jet=mesh(station,lathe([[.084,-.5],[.070,-.47],[.048,-.30],[.041,.18],[.047,.5]]),liquid);
  jet.renderOrder=4;jet.position.x=.012;jet.position.z=.014;
  const gelRows=25,gelColumns=48;
  const gelGeometry=new T.LatheGeometry(Array.from({length:gelRows},(_,i)=>new T.Vector2(1,i)),gelColumns);
  const meniscus=mesh(bag,gelGeometry,mat(0xc7c3e0,{transparent:true,opacity:.16,depthWrite:false,roughness:.07,clearcoat:1,side:T.FrontSide}));
  function wallRadius(y){
    let i=1;while(i<wall.length-1&&wall[i][1]<y)i++;
    const [r0,h0]=wall[i-1],[r1,h1]=wall[i];
    return T.MathUtils.lerp(r0,r1,clamp((y-h0)/(h1-h0),0,1));
  }
  // Integrating cross-sectional area makes a fraction of a cup a fraction
  // of the actual vessel volume, including its tapered shoulder.
  function capacity(bottom,top,radiusAt){
    const bands=128,dy=(top-bottom)/bands,radii=[],volumes=[0];
    for(let i=0;i<=bands;i++){
      const r=radiusAt(bottom+i*dy);radii.push(r);
      if(i)volumes.push(volumes[i-1]+(r*r+radii[i-1]**2)*dy/2);
    }
    return fraction=>{
      const target=clamp(fraction,0,1)*volumes[bands];
      let lo=0,hi=bands;
      while(hi-lo>1){const mid=(hi+lo)>>1;if(volumes[mid]<target)lo=mid;else hi=mid;}
      const t=(target-volumes[lo])/(volumes[hi]-volumes[lo]||1);
      return {y:bottom+(lo+t)*dy,r:T.MathUtils.lerp(radii[lo],radii[hi],t)};
    };
  }
  const fillHeight=capacity(floor,shoulder,wallRadius);
  const wetLevel={value:floor},wetDose={value:0},bedLevel={value:floor};
  // A glossy path spreads from the nozzle, meeting the rising gel in the gaps.
  function shadeWetPieces(shader){
    Object.assign(shader.uniforms,{wetLevel,wetDose,bedLevel});
    shader.vertexShader='varying vec3 fillingPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n fillingPoint=(instanceMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 fillingPoint;uniform float wetLevel,wetDose,bedLevel;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      float track=length(fillingPoint.xz-vec2(.06*sin(fillingPoint.y*10.),.03));
      float plume=(1.-smoothstep(.06,.19+.44*wetDose,track))*smoothstep(bedLevel-.08-1.65*wetDose,bedLevel-.01-1.65*wetDose,fillingPoint.y);
      float wick=.044*sin(fillingPoint.x*12.+fillingPoint.z*7.)+.032*sin(fillingPoint.z*16.-fillingPoint.x*9.);
      float wet=max(plume,1.-smoothstep(wetLevel-.12,wetLevel+.09,fillingPoint.y+wick))*smoothstep(0.,.05,wetDose);
      roughnessFactor=mix(roughnessFactor,.065,wet);`).replace('#include <opaque_fragment>',`
      float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      float gleam=pow(max(0.,dot(normal,normalize(vec3(-.39,.62,.68)))),35.);
      outgoingLight=mix(outgoingLight,outgoingLight*.82+vec3(.080,.079,.105)+vec3(.53,.55,.63)*(edge*.35+gleam),wet);
      #include <opaque_fragment>`);
  }
  function packBag(s){
    if(s.makerBed)return s.makerBed;
    const scale=s.size*.85;
    // Erode the balloon by each piece's bounding sphere before seating its centre.
    s.geo.computeBoundingSphere();
    const g=s.geo.boundingSphere,r=(g.radius+g.center.length())*scale;
    const inner=capacity(floor+r+.006,shoulder-r-.004,y=>{
      let width=Infinity;
      for(let k=0;k<=20;k++){
        const dy=r*(k/10-1);
        width=Math.min(width,wallRadius(y+dy)-Math.sqrt(Math.max(0,r*r-dy*dy)));
      }
      return Math.max(0,width-.006);
    });
    const centres=[],reach=2.4*r;
    for(let i=0;i<s.count;i++){
      const {y,r:width}=inner((i+random())/s.count);
      let bestX=0,bestZ=0,best=-1;
      for(let k=0;k<14;k++){
        const angle=random()*TAU,dist=width*Math.sqrt(random()),x=dist*Math.cos(angle),z=dist*Math.sin(angle);
        let nearest=reach*reach;
        for(let j=i-1;j>=0;j--){
          const q=centres[j],dy=y-q.y;if(dy>reach)break;
          nearest=Math.min(nearest,(x-q.x)**2+dy*dy+(z-q.z)**2);
          if(nearest<=best)break;
        }
        if(nearest>best){bestX=x;bestZ=z;best=nearest;}
      }
      centres.push(V(bestX,y,bestZ));
    }
    s.makerBed=centres;return centres;
  }
  function fillGel(){
    bedLevel.value=fillHeight(poured).y;
    // A full dose wets all the way up a full bed; a smaller bed retains headspace.
    wetLevel.value=fillHeight(injected*(poured+.30*(1-poured))).y;
    wetDose.value=injected;
    skinMat.clearcoat=.55+.45*injected;skinMat.roughness=.14-.08*injected;
    meniscus.visible=(injected>0||filling?.bowlMix&&poured>.01)&&!filling?.loose;
    if(!meniscus.visible||meniscus.userData.level===injected&&meniscus.userData.poured===poured)return;
    const level=filling?.bowlMix?fillHeight(Math.min(1,poured*(.67+.33*injected))).y:wetLevel.value;
    if(filling?.bowlMix){meniscus.scale.set(1.14,.48,1.14);meniscus.position.y=-.50;}
    else{meniscus.scale.set(1,1,1);meniscus.position.y=0;}
    const pos=gelGeometry.attributes.position;
    for(let i=0;i<=gelColumns;i++){
      const phi=TAU*i/gelColumns;
      for(let j=0;j<gelRows;j++){
        const cap=j>=gelRows-2,layer=Math.min(1,j/(gelRows-3));
        const ripple=.032*Math.sin(5*phi+4*level)+.018*Math.sin(9*phi-3*level);
        const h=floor+.008+(level-floor-.008)*layer+ripple*layer**4*Math.sin(Math.PI*injected);
        const r=wallRadius(h)*.992*(j===gelRows-1?.001:cap?.91:1);
        pos.setXYZ(i*gelRows+j,r*Math.sin(phi),h-(cap?.011:0),r*Math.cos(phi));
      }
    }
    pos.needsUpdate=true;gelGeometry.computeVertexNormals();meniscus.userData.level=injected;meniscus.userData.poured=poured;
  }
  // Softbox reflections on the continuous liquid skin span several beads.
  meniscus.material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      vec2 u=(ray.xy-vec2(-.49,.49))/vec2(.075,.33);
      float strip=exp(-u.x*u.x-u.y*u.y*u.y*u.y);
      vec2 v=(ray.yx-vec2(.77,.05))/vec2(.047,.48);
      float arc=exp(-v.x*v.x-v.y*v.y*v.y*v.y);
      float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      outgoingLight+=vec3(.96,.94,1.)*(strip+.64*arc+.26*rim);
      diffuseColor.a+=.46*strip+.32*arc+.14*rim;
      #include <opaque_fragment>`);
  };
  meniscus.renderOrder=3;
  const dummy=new T.Object3D(),color=new T.Color(),target=V(),lip=V();
  let selected=8,step=-1,poured=0,injected=0,tilt=0,aim=0,tie=0,tying=false,contact=null,lastTime=0,clock=0,nextDrop=0;
  let stream=[],filling=null,material=null,balls={},sites={},seed=28419;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function instances(parent,geometry,n){
    const o=new T.InstancedMesh(geometry,material,n);
    if(geometry.morphAttributes.position)o.morphTargetInfluences=geometry.morphAttributes.position.map(()=>0);
    o.frustumCulled=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);parent.add(o);return o;
  }
  let gemShape=null;
  function paint(o,i,entry,point,size){
    if(entry.cut!==undefined){
      gemShape.morphTargetInfluences.forEach((_,j,w)=>w[j]=Number(j+1===entry.cut));
      o.setMorphAt(i,gemShape);o.morphTexture.needsUpdate=true;
    }
    dummy.position.copy(point);dummy.quaternion.copy(entry.tilt);dummy.scale.setScalar(size*entry.scale);
    dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);o.setColorAt(i,entry.color);
  }
  const adhesiveGeo=lathe([[.69,-.5],[.31,-.31],[.22,0],[.31,.31],[.69,.5]]);
  const adhesiveMat=mat(0xffe0e5,{transparent:true,opacity:.48,roughness:.075,clearcoat:1,depthWrite:false});
  let adhesive=null,gluedAt=[];
  function buildAdhesive(s){
    if(adhesive){adhesive.removeFromParent();adhesive.dispose();adhesive=null;}
    gluedAt=[];if(!s.loose)return;
    const pairs=[],r=s.size*.85;
    for(let j=1;j<sites.bag.length;j++)for(let i=j-1;i>=0;i--){
      const a=sites.bag[i].p,b=sites.bag[j].p;
      if(b.y-a.y>2.45*r)break;
      const distance=a.distanceTo(b);
      if(distance>1.5*r&&distance<2.45*r){pairs.push([a,b,distance]);gluedAt.push(j);}
    }
    adhesive=new T.InstancedMesh(adhesiveGeo,adhesiveMat,pairs.length);adhesive.frustumCulled=false;
    const up=V(0,1,0);
    pairs.forEach(([a,b,length],i)=>{
      dummy.position.lerpVectors(a,b,.5);
      dummy.quaternion.setFromUnitVectors(up,target.subVectors(b,a).normalize());
      dummy.scale.set(r*.6,length*.52,r*.6);dummy.updateMatrix();adhesive.setMatrixAt(i,dummy.matrix);
    });
    bag.add(adhesive);adhesive.count=0;
  }
  function loadFilling(){
    for(const o of Object.values(balls)){o.removeFromParent();o.dispose();}
    balls.bag?.material.dispose();material?.dispose();
    const s=pieces[selected];
    material=s.loose?waterBeadMaterial(T):s.mat.isShaderMaterial?mat(0xffffff,{roughness:.16,clearcoat:1}):s.mat.clone();
    if(s.makerShader)material.onBeforeCompile=s.makerShader;
    const base=selected===8?0xff9dbb:selected===4?0xab1836:selected===3?0x79d4bd:0xffffff;
    const baseColor=new T.Color(base);
    meniscus.material.color.setHex(s.pearls?0xff94b9:0xc7c3e0);
    meniscus.material.opacity=s.pearls?.38:.16;
    meniscus.userData.level=null;
    gemShape=s.gems?new T.Mesh(s.geo,s.mat):null;
    sites={bowl:[],bag:[],cup:[]};
    const centres=packBag(s);
    for(const a of s.samples){
      s.mesh.getColorAt(a.slot,color);
      const entry={scale:a.pearlScale??1,cut:a.cut,tilt:a.tilt,color:color.clone().multiply(baseColor),p:a.bind.clone()};
      const seat=centres[sites.bag.length];
      sites.bag.push({...entry,p:s.bowlMix?V(seat.x*1.14,seat.y*.48-.50,seat.z*1.14):seat});
      sites.bowl.push({...entry,p:V(1.015*a.bind.x,-.024+a.bind.y*(a.bind.y>0?.42:.68),1.015*a.bind.z)});
    }

    // Layer the small tumbler from bottom to lip so only its upper grains leave.
    const cell=s.size*.99,rows=Math.min(9,Math.floor(.71/cell));
    for(let j=0;j<rows;j++){
      const y=.09+(j+.47)*.69/rows,r=.257+.060*y/.82-cell*.56;
      const count=Math.max(5,Math.ceil(2.75*(r/cell)**2));
      const phase=random()*TAU;
      for(let k=0;k<count;k++){
        const angle=phase+k*2.39996,dist=r*Math.sqrt((k+.4)/count),e=sites.bag[(j*17+k*19)%s.count];
        sites.cup.push({...e,p:V(Math.cos(angle)*dist,y+(random()-.5)*.025,Math.sin(angle)*dist)});
      }
    }
    balls={bowl:instances(bowl,s.geo,s.count),bag:instances(bag,s.geo,s.count),
      cup:instances(cup,s.geo,sites.cup.length),drops:instances(station,s.geo,40)};
    if(s.gems)balls.drops.setMorphAt(0,gemShape);
    balls.bag.material=material.clone();balls.bag.material.onBeforeCompile=shader=>{
      if(s.loose)return;
      shadeWetPieces(shader);s.makerShader?.(shader);
    };
    balls.bag.material.customProgramCacheKey=()=>s.loose?'water-beads':s.gems?'wet-gems':s.pearls?'wet-pearls':s.makerShader?'wet-micrograins':'wet-pieces';
    for(const key of ['bowl','bag','cup']){
      const o=balls[key];sites[key].forEach((e,i)=>paint(o,i,e,e.p,s.size*(key==='bowl'?.89:key==='cup'?.60:.85)));
      o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true;
    }
    balls.drops.count=0;filling=s;buildAdhesive(s);
  }
  function sync(){
    main.classList.toggle('making',step>=0);panel.hidden=step<0;
    next.classList.toggle('pour-step',step===1);
    samples.hidden=step!==0;next.hidden=step>1;next.disabled=step===1&&poured<.08;
    action.hidden=step<1;hint.hidden=step<1||contact!==null||tying;
    if(filling?.bowlMix&&step===2)action.setAttribute('aria-label','그릇 안을 저어 클리어 슬라임 섞기');
    else action.setAttribute('aria-label',['','컵을 기울여 붓기','주사기를 길게 눌러 채우기','풍선 입구 묶기'][step]||'');
    previews.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    if(!steps[2].dataset.original)steps[2].dataset.original=steps[2].innerHTML;
    const glyph=filling?.bowlMix?'<path d="m10 13 8-10 2 2-8 10M3 13c0 6 4 8 9 8s9-3 9-8M3 13c2-2 6-2 8-2m5 0c2 0 4 1 5 2"/>':steps[2].dataset.original;
    if(steps[2].innerHTML!==glyph)steps[2].innerHTML=glyph;
    steps.forEach((el,i)=>{el.style.display=i===3&&(filling?.loose||filling?.bowlMix)?'none':'';el.classList.toggle('current',i===step);el.classList.toggle('done',i<step);});
    bowl.visible=step===0;station.visible=step>0;jaws.visible=step===1&&!filling?.loose&&!filling?.bowlMix;
    mixingBowl.visible=step>0&&!!filling?.bowlMix;stirrer.visible=step===2&&!!filling?.bowlMix;
    body.visible=mouth.visible=!filling?.loose&&!filling?.bowlMix;
    cup.visible=step===1;syringe.visible=step===2&&!filling?.bowlMix;neckKnot.visible=tying;jet.visible=false;
  }
  function stopContact(){contact=null;aim=0;sync();wake();}
  function close(finished=false){
    stopContact();step=-1;stream=[];tying=false;sync();crunchAudio.stop();
    if(finished)onFinish(selected,poured);onClose();$('make').focus({preventScroll:true});
  }
  function advance(){
    if(step===2&&injected>=1&&(filling.loose||filling.bowlMix)){close(true);return;}
    if(step===0||step===1&&poured>=.08||step===2&&injected>=1){
      contact=null;aim=tilt=0;stream=[];step++;sync();wake();
      action.focus({preventScroll:true});
    }
  }
  $('make').onclick=()=>{
    onOpen();selected=8;poured=injected=tilt=aim=tie=0;contact=null;tying=false;stream=[];
    step=0;mixAngle=0;lastTime=0;loadFilling();sync();wake();previews[selected].focus({preventScroll:true});
  };
  $('makerBack').onclick=()=>close();next.onclick=advance;
  function start(e){
    if(step<1||contact!==null||tying)return;
    if(e.pointerType==='mouse'&&e.button!==0)return;
    e.preventDefault();contact={id:e.pointerId,x:e.clientX,y:e.clientY};
    try{action.setPointerCapture(e.pointerId);}catch(err){if(err.name!=='NotFoundError')throw err;}
    if(step===3){tying=true;crunchAudio.burst(.22);}
    sync();wake();
  }
  action.addEventListener('pointerdown',start);
  action.addEventListener('pointermove',e=>{
    if(!contact||contact.id!==e.pointerId)return;
    if(step===2&&filling.bowlMix){
      const dx=(e.clientX-contact.x)/canvas.clientWidth,dy=(e.clientY-contact.y)/canvas.clientWidth;
      const travel=Math.hypot(dx,dy);contact.x=e.clientX;contact.y=e.clientY;
      if(travel>.001){
        mixAngle+=Math.sign(Math.abs(dx)>Math.abs(dy)?dx:dy)*Math.min(.55,travel*7);
        injected=Math.min(1,injected+Math.min(.18,travel*.70));
        if(performance.now()-lastMixSound>180){
          if(filling.gems)crunchAudio.water('clink',.5);
          crunchAudio.water('press',.50);lastMixSound=performance.now();
        }
        wake();
      }
      return;
    }
    if(step!==1)return;
    const dist=Math.hypot(e.clientX-contact.x,e.clientY-contact.y);
    aim=clamp(dist/(Math.min(canvas.clientHeight,canvas.clientWidth)*.28),0,1);wake();
  });
  for(const k of ['pointerup','pointercancel','lostpointercapture'])action.addEventListener(k,e=>{if(contact?.id===e.pointerId)stopContact();});
  // Native button activation provides the same operation for switch/keyboard input.
  action.addEventListener('click',e=>{
    if(e.detail||step<1||tying)return;
    if(step===1){
      poured=Math.min(1,poured+.19);
      if(filling.pearls)crunchAudio.water('pour',.48);else crunchAudio.burst(.43);
    }
    if(step===2){
      if(filling.pearls){mixAngle+=.85;crunchAudio.water('press',.50);}
      injected=Math.min(1,injected+.25);if(injected===1)advance();
    }
    else if(step===3){tying=true;crunchAudio.burst(.22);}
    sync();wake();
  });
  window.addEventListener('blur',()=>{if(step>=0)stopContact();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&step>=0)stopContact();});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&step>=0)close();});
  function positionControl(point,w,h){
    point.project(camera);
    const x=(point.x+1)*canvas.clientWidth/2,y=(1-point.y)*canvas.clientHeight/2;
    action.style.left=x+'px';action.style.top=y+'px';action.style.width=w+'px';action.style.height=h+'px';
    hint.style.left=(x+w*.22)+'px';hint.style.top=(y+h*.23)+'px';
  }
  function shapeNeck(amount){
    for(let i=0;i<skin.count;i++){
      const j=i*3,y=rest[j+1],t=T.MathUtils.smoothstep(y,shoulder,.846);
      const r=1-.91*amount*t;
      skin.setXYZ(i,rest[j]*r,y-.19*t*amount,rest[j+2]*r);
    }
    skin.needsUpdate=true;body.geometry.computeVertexNormals();
    mouth.scale.setScalar(1-.90*amount);mouth.position.y=.846-.19*amount;
  }
  function render(time){
    const dt=clamp((time-lastTime)/1000,0,.055);lastTime=time;clock+=dt;
    const cw=canvas.clientWidth,ch=canvas.clientHeight;
    const span=Math.max(3.68,5.4*cw/ch),height=span*ch/cw;
    camera.left=-span/2;camera.right=span/2;camera.top=height/2;camera.bottom=-height/2;camera.updateProjectionMatrix();
    const unit=cw/span;
    if(step===1){
      tilt+=(aim-tilt)*(1-Math.exp(-12*dt));if(Math.abs(aim-tilt)<.001)tilt=aim;
      cup.rotation.z=.08+1.99*tilt;
      // The remaining beads collect against the lowest wall of the tilted cup.
      // The bag uses a separate, immutable fill order.
      const bucket=Math.round(cup.rotation.z*15);
      if(balls.cup.userData.bucket!==bucket){
        const angle=bucket/15,upX=Math.sin(angle),upY=Math.cos(angle);
        sites.cup.sort((a,b)=>(a.p.x-b.p.x)*upX+(a.p.y-b.p.y)*upY);
        sites.cup.forEach((e,i)=>paint(balls.cup,i,e,e.p,filling.size*.60));
        balls.cup.instanceMatrix.needsUpdate=balls.cup.instanceColor.needsUpdate=true;
        balls.cup.userData.bucket=bucket;
      }
      lip.set(-.34,.84,0).applyQuaternion(cup.quaternion);
      cup.position.set(.60-.54*tilt-lip.x,1.39-.30*tilt-lip.y,-.045);
      const flow=T.MathUtils.smoothstep(tilt,.26,.91);
      if(poured<1&&flow>0&&contact){
        poured=Math.min(1,poured+dt*flow*.49);
        if(clock>=nextDrop){
          nextDrop=clock+.061-.039*flow;
          if(filling.gems)crunchAudio.water('clink',flow);else if(filling.loose||filling.pearls)crunchAudio.water('pour',flow);else crunchAudio.rub(.38+.62*flow);
          const origin=lip.clone().add(cup.position);
          const batch=flow>.65&&random()>.38?2:1;
          for(let i=0;i<batch&&stream.length<40;i++)stream.push({
            x:origin.x+(random()-.5)*.13,y:origin.y+(random()-.5)*.045,z:origin.z+(random()-.5)*.14,
            t:0,vx:-.18-.41*random(),vz:(random()-.5)*.31,spin:random()*TAU
          });
        }
      }
      next.disabled=poured<.08;
      next.style.setProperty('--pour',Math.round(poured*360)+'deg');
      next.classList.toggle('cup-full',poured===1);
      positionControl(target.set(.03,.44,.06).applyQuaternion(cup.quaternion).add(cup.position),unit*.91,unit*1.20);
    }else if(step===2){
      if(filling.bowlMix){
        stirrer.position.set(.47*Math.sin(mixAngle),-.37,.39*Math.cos(mixAngle));stirrer.rotation.z=-.30+.16*Math.sin(mixAngle);
        positionControl(target.set(0,-.42,.16),unit*2.18,unit*1.70);
        if(injected===1){advance();return false;}
      }else{
      if(contact)injected=Math.min(1,injected+dt*.56);
      plunger.position.y=1.01-.69*injected;
      dose.scale.y=Math.max(.02,.72*(1-injected));dose.position.y=.255+dose.scale.y/2;
      jet.visible=!!contact&&injected<1;
      const surface=Math.max(fillHeight(poured).y,fillHeight(injected*(poured+.30*(1-poured))).y);
      const height=syringe.position.y-surface+.04;
      jet.position.y=syringe.position.y-height/2;jet.scale.y=height;
      syringe.updateMatrixWorld(true);
      positionControl(syringe.localToWorld(target.set(0,plunger.position.y+.55,.04)),unit*.91,unit*1.35);
      if(injected===1){advance();if(step<0)return false;}
      }
    }else if(step===3){
      if(tying)tie=Math.min(1,tie+dt*1.6);
      positionControl(target.set(0,.72,0),unit,unit*.86);
    }
    const gather=step===3?.33+.67*T.MathUtils.smoothstep(tie,0,.72):0;
    if(body.userData.gather!==gather){shapeNeck(gather);body.userData.gather=gather;}
    neckKnot.scale.setScalar(.01+T.MathUtils.smoothstep(tie,.28,.82)*1.26);
    balls.cup.count=Math.round(sites.cup.length*(1-poured));balls.bag.count=Math.round(filling.count*poured);
    if(filling.bowlMix&&step===2&&balls.bag.userData.angle!==mixAngle){
      sites.bag.forEach((entry,i)=>{
        const twist=mixAngle*(.37+.19*(1-entry.p.length())),sn=Math.sin(twist),cs=Math.cos(twist);
        target.set(entry.p.x*cs+entry.p.z*sn,entry.p.y,entry.p.z*cs-entry.p.x*sn);
        paint(balls.bag,i,entry,target,filling.size*.85);
        dummy.rotateY(twist);dummy.updateMatrix();balls.bag.setMatrixAt(i,dummy.matrix);
      });
      balls.bag.instanceMatrix.needsUpdate=true;balls.bag.userData.angle=mixAngle;
    }
    fillGel();
    if(adhesive){
      const front=balls.bag.count*injected;
      let n=0;while(n<gluedAt.length&&gluedAt[n]<front)n++;
      adhesive.count=n;
    }
    let count=0;
    for(const drop of stream){
      drop.t+=dt;const t=drop.t;
      const stop=filling.bowlMix?bedLevel.value*.48-.50:bedLevel.value;
      target.set(drop.x+drop.vx*t,drop.y-.38*t-3.6*t*t,drop.z+drop.vz*t);
      if(target.y<stop){drop.finished=true;continue;}
      const entry=sites.bag[Math.floor(drop.spin/TAU*(sites.bag.length-1))];
      paint(balls.drops,count++,entry,target,filling.size*.68);
    }
    stream=stream.filter(d=>!d.finished);balls.drops.count=count;
    if(count){balls.drops.instanceMatrix.needsUpdate=balls.drops.instanceColor.needsUpdate=true;}
    renderer.render(scene,camera);
    if(tying&&tie===1){close(true);return false;}
    return !!contact||tilt!==aim||stream.length>0||tying;
  }
  return {get active(){return step>=0;},render,refreshIcons(){previews.forEach((c,i)=>{c.firstElementChild.src=buttons[i].firstElementChild.src;});}};
}
