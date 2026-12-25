// 12/12 아스트라: 사과 크런치의 윤곽, 늘어나는 젤, 작업대. 좌표 한 단위는 덩어리의 지름이에요.
import * as THREE from './three.module.min.js';

const sheetSize = 1.20;
const segments = 72;
// 12/12 아스트라: 막 안팎에서 같은 작업대를 샘플링해 맑은 부분에 바닥빛이 이어져요.
const deskShader = `
  float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
  vec3 deskColor(vec2 uv,vec2 pixel){
    float light=1.-.12*length(uv-vec2(.23,.88))+.018*(noise(pixel*.012)-.5);
    return vec3(.967,.902,.838)*light+.010*(hash(pixel)-.5);
  }`;
const vertex = `
uniform vec2 uScale;
uniform vec2 uOffset;
attribute float strain;
attribute vec2 filmUv;
varying vec2 vFilm;
varying vec2 vUv,vSurface;
varying float vStrain;
void main(){
  vUv=uv; vStrain=strain; vFilm=filmUv;
  vSurface=.5+position.xy*uScale;
  gl_Position=vec4(2.*(position.xy+uOffset)*uScale,0.,1.);
}`;

export async function createAppleBody(scene, image) {
  const loader = new THREE.TextureLoader();
  const [ribbon, shade] = await Promise.all(['ribbon','shadow'].map(kind =>
    loader.loadAsync('img/applecrunch-' + kind + '.webp')));
  const mound = new THREE.Texture(image);
  mound.needsUpdate = true;
  const geometry = new THREE.PlaneGeometry(sheetSize, sheetSize, segments, segments);
  const positions = geometry.attributes.position;
  positions.setUsage(THREE.DynamicDrawUsage);
  const rest = positions.array.slice(), previous = rest.slice();
  const strain = new THREE.Float32BufferAttribute(new Float32Array(positions.count), 1);
  strain.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('strain', strain);
  const filmUv = new THREE.Float32BufferAttribute(new Float32Array(positions.count*2), 2);
  filmUv.setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('filmUv', filmUv);
  previous.fill(0);
  const oldStrain = strain.array.slice(), oldFilm = filmUv.array.slice();
  const scale = { value: new THREE.Vector2() };
  // 12/12 아스트라: 500칸 사진 좌표에 실제 큐브의 모서리를 표시해요. 각 면의 크기와 반사가 당긴 젤로 이어져요.
  const surfaceCubes=[
    [103,79,122,74,126,84,108,96,96,97], [166,77,187,78,199,95,177,104,157,93],
    [214,97,234,102,250,101,247,119,224,126,206,116],
    [258,103,295,100,298,128,276,137,255,127], [305,104,333,97,349,112,344,143,313,151,302,134],
    [358,88,379,90,398,105,392,130,370,137,351,119],
    [59,163,86,151,101,164,96,189,74,197], [113,148,141,154,151,169,143,201,123,209,99,195,103,169],
    [153,124,181,116,197,132,193,153,168,168,155,155],
    [203,153,225,144,243,155,246,180,224,199,204,189],
    [251,133,279,124,296,139,291,159,264,170,246,156],
    [313,157,338,151,350,162,340,190,311,185],
    [357,153,386,146,399,158,394,184,366,195,353,181],
    [409,165,427,155,437,173,444,189,423,204,405,196],
    [58,214,84,198,101,214,94,241,76,252,58,241],
    [165,191,183,188,202,209,192,233,174,244,148,228,150,208],
    [208,204,233,190,249,202,261,238,229,251,212,236],
    [274,169,291,164,316,176,311,198,297,218,268,210,261,196],
    [323,207,346,200,356,217,347,236,319,236,309,222],
    [376,218,390,216,407,231,403,256,390,277,364,265,359,253],
    [59,273,80,259,98,271,92,300,77,313,55,295],
    [103,267,124,253,139,269,134,289,113,304,98,292],
    [140,254,170,246,181,260,184,285,168,296,142,293,134,273],
    [186,250,207,231,222,247,233,268,215,284,197,280],
    [269,255,290,249,311,258,309,279,291,297,264,287,258,272],
    [318,265,338,255,353,270,344,291,324,310,300,295],
    [411,252,428,247,438,260,432,280,415,300,401,286],
    [63,325,91,319,102,337,98,353,71,358,61,346],
    [141,311,163,303,176,317,173,345,148,349,137,330],
    [181,318,198,319,204,333,198,352,179,356,174,340],
    [226,295,254,285,278,292,277,317,251,328,226,330,215,313],
    [335,308,349,293,368,305,362,326,348,341,329,328],
    [370,303,392,297,404,309,397,335,368,340,359,328],
    [121,386,135,381,149,394,143,416,126,411,115,399],
    [151,361,171,350,188,363,181,382,168,398,150,390],
    [206,377,230,367,243,379,243,399,223,408,202,399],
    [249,365,268,351,284,364,286,382,265,398,246,386],
    [286,353,310,344,335,352,329,374,315,387,289,378],
    [350,348,374,341,394,353,386,371,370,389,352,376],
    [167,410,193,397,205,405,201,426,178,439,168,431],
  ];
  // 안쪽에 묻힌 조각은 맑은 막이 열릴 때만 보이고, 같은 사진에서 따온 크기와 면을 유지해요.
  const buried=[[212,190,16],[352,120,10],[261,204,24],[310,246,11],[198,365,34],
    [394,204,7],[282,309,15],[226,344,22],[114,330,29]];
  const outlines=surfaceCubes.concat(buried.map(([, ,source])=>surfaceCubes[source]));
  const photoCenters=outlines.map(poly=>{
    let x=0,y=0;
    for(let i=0;i<poly.length;i+=2){x+=poly[i];y+=poly[i+1];}
    return [sheetSize*(2*x/poly.length/500-.5),sheetSize*(.5-2*y/poly.length/500)];
  });
  const embedded=photoCenters.slice(0,surfaceCubes.length)
    .concat(buried.map(([x,y])=>[(x/500-.5)*sheetSize,(.5-y/500)*sheetSize]));
  const cubeSamples=embedded.map(([x,y])=>{
    const col=(.5+x/sheetSize)*segments,row=(.5-y/sheetSize)*segments;
    const ix=Math.floor(col),iy=Math.floor(row),fx=col-ix,fy=row-iy;
    const tl=iy*(segments+1)+ix,tr=tl+1,bl=tl+segments+1,br=bl+1;
    return fx+fy<=1?[tl,tr,bl,1-fx-fy,fx,fy]:[br,bl,tr,fx+fy-1,1-fx,1-fy];
  });
  const raisedCubes=Array.from({length:8},()=>new THREE.Vector3());
  const uniforms = {
    uScale: scale, uOffset: { value: new THREE.Vector2() },
    uRaised: {value:raisedCubes}, uRaisedCount:{value:0},
    uAcross:{value:new THREE.Vector2(0,1)},
    uMound: { value: mound }, uRibbon: { value: ribbon },
    uGrip: { value: new THREE.Vector2() },
    uPress: { value: 0 },
    uField: { value: null }, uFieldOn: { value: 0 },
    uRect: { value: new THREE.Vector4() }, uSimOrg: { value: new THREE.Vector2() },
    uSimLen: { value: new THREE.Vector2(1,1) }
  };
  const bodyMat = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex,
    transparent: true, depthWrite: false, depthTest: false,
    fragmentShader: `
      ${deskShader}
      uniform sampler2D uMound,uRibbon,uField;
      uniform vec2 uAcross;
      uniform int uRaisedCount;
      uniform vec3 uRaised[8];
      uniform vec2 uScale;
      uniform vec2 uGrip,uSimOrg,uSimLen;
      varying vec2 vFilm;
      uniform vec4 uRect;
      uniform float uPress,uFieldOn;
      varying vec2 vUv,vSurface;
      varying float vStrain;
      void main(){
        vec2 p=(vUv-.5)*1.20;
        vec2 world=mix(uRect.xy,uRect.zw,vec2(vSurface.x,1.-vSurface.y));
        vec2 slope=vec2(0.);
        if(uFieldOn>.5) slope=texture2D(uField,(world-uSimOrg)/uSimLen).zw;
        vec2 radial=p-uGrip;
        float d=length(radial);
        float dent=uPress*exp(-d*d/.011);
        vec2 sampleUv=vUv+clamp(slope,vec2(-.6),vec2(.6))*vec2(.008,-.008)+radial*dent*.28;
        float face=0.;
        if(d<.32 && uPress>.01){
          for(int i=0;i<8;i++){
            if(i>=uRaisedCount)break;
            vec2 offset=p-uRaised[i].xy;
            float rise=(1.-smoothstep(.038,.084,length(offset)))*uRaised[i].z;
            sampleUv-=rise*(offset*.28+vec2(.002,-.003));
            face+=rise;
          }
        }
        vec4 photo=texture2D(uMound,sampleUv);
        if(photo.a<.008) discard;
        float clear=smoothstep(.20,1.60,vStrain);
        float fiber=texture2D(uRibbon,vFilm).r;
        float rim=1.-min(texture2D(uMound,vUv+uAcross*.025).a,texture2D(uMound,vUv-uAcross*.025).a);
        float curl=sin(vFilm.x*5.+vFilm.y*9.);
        float strand=sin(vFilm.y*39.+1.8*curl+fiber*2.);
        float fold=sin(vFilm.y*24.-1.1*curl+3.*fiber);
        float shine=.80*rim+.58*pow(max(0.,strand),12.)+.37*smoothstep(.72,.94,fiber);
        vec2 refractPx=uAcross*(2.5*strand+5.*rim);
        vec3 transmitted=deskColor(vSurface+refractPx*.001,gl_FragCoord.xy+refractPx);
        vec3 gel=mix(transmitted*vec3(1.,.983,.967)*(.98-.10*pow(max(0.,fold),3.)),vec3(1.,.993,.976),min(.97,shine));
        vec3 c=mix(photo.rgb,gel,clear);
        float bump=uPress*exp(-pow((d-.16)/.066,2.));
        float light=clamp(dot(slope,vec2(-.65,.55)),-.32,.35);
        c*=1.-.34*dent+.20*light;
        c+=min(face,1.)*.16*smoothstep(.30,.94,c.r)*(.32+c.g)*(1.-clear);
        c+=bump*(.025+.09*smoothstep(.46,.93,c.r))*smoothstep(-.12,.12,dot(radial,vec2(-.6,.8)));
        gl_FragColor=vec4(c,photo.a);
      }` });
  const shadowMat = new THREE.ShaderMaterial({
    uniforms: {uScale:scale,uOffset:{value:new THREE.Vector2(.006,-.024)},uShade:{value:shade}},
    vertexShader: vertex, transparent: true, depthTest: false, depthWrite: false,
    fragmentShader:`uniform sampler2D uShade; varying vec2 vUv; varying float vStrain;
    void main(){vec2 shadow=texture2D(uShade,vUv).rg;
      gl_FragColor=vec4(.33,.19,.16,(.32*shadow.r+.37*shadow.g)/(1.+.7*vStrain));}` });
  const deskGeo = new THREE.PlaneGeometry(2,2);
  const deskMat = new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,.99,1.);}',
    fragmentShader:`
      varying vec2 vUv;
      ${deskShader}
      void main(){gl_FragColor=vec4(deskColor(vUv,gl_FragCoord.xy),1.);}` });
  const desk = new THREE.Mesh(deskGeo,deskMat), shadow = new THREE.Mesh(geometry,shadowMat);
  const body = new THREE.Mesh(geometry,bodyMat);
  desk.renderOrder=-3; shadow.renderOrder=-2; body.renderOrder=-1;
  for (const m of [desk,shadow,body]) { m.frustumCulled=false; scene.add(m); }
  // 12/12 아스트라: 젤보다 두꺼운 큐브도 폭이 잘리지 않도록 같은 재료 좌표에서 따로 그려요.
  function roundCorners(outline){
    const points=[];
    for(let i=0;i<outline.length;i+=2){
      const before=(i+outline.length-2)%outline.length, after=(i+2)%outline.length;
      for(const t of [0,.5,1]){
        const a=.25*(1-t)**2,b=.25*t*t;
        points.push(a*outline[before]+(1-a-b)*outline[i]+b*outline[after],
          a*outline[before+1]+(1-a-b)*outline[i+1]+b*outline[after+1]);
      }
    }
    return points;
  }
  const cubeGeo=new THREE.BufferGeometry();
  const offsets=[], sampleUvs=[], edges=[], indices=[], starts=[];
  for(let k=0;k<outlines.length;k++){
    const poly=roundCorners(outlines[k]), count=poly.length/2, [cx,cy]=photoCenters[k];
    const base=offsets.length/2; starts.push(base);
    function add(x,y,rim){
      offsets.push(x,y); sampleUvs.push(.5+(cx+x)/sheetSize,.5+(cy+y)/sheetSize); edges.push(rim);
    }
    add(0,0,0);
    for(const radius of [.84,1,1.27]){
      for(let i=0;i<count;i++){
        const x=((poly[i*2]/500-.5)*sheetSize-cx)*radius;
        const y=((.5-poly[i*2+1]/500)*sheetSize-cy)*radius;
        add(x,y,radius);
        const next=(i+1)%count;
        if(radius===.84)indices.push(base,base+1+i,base+1+next);
        else{
          const j=base+1+(radius===1?0:count);
          indices.push(j+i,j+i+count,j+next,j+next,j+i+count,j+count+next);
        }
      }
    }
  }
  starts.push(offsets.length/2);
  const stones=new THREE.Float32BufferAttribute(new Float32Array(3*edges.length),3);
  stones.setUsage(THREE.DynamicDrawUsage); cubeGeo.setAttribute('position',stones);
  cubeGeo.setAttribute('offset',new THREE.Float32BufferAttribute(offsets,2));
  cubeGeo.setAttribute('uv',new THREE.Float32BufferAttribute(sampleUvs,2));
  cubeGeo.setAttribute('edge',new THREE.Float32BufferAttribute(edges,1));cubeGeo.setIndex(indices);
  const cubeMat=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,forceSinglePass:true,depthTest:false,depthWrite:false,
    uniforms:{uScale:scale,uMound:{value:mound}},
    vertexShader:`attribute vec2 offset;attribute float edge;uniform vec2 uScale;
      varying vec2 vUv,local;varying float opacity,rim;
      void main(){vUv=uv;local=offset;rim=edge;opacity=position.z;
        gl_Position=vec4(2.*(position.xy+offset)*uScale,0.,1.);}`,
    fragmentShader:`uniform sampler2D uMound;varying vec2 vUv,local;varying float opacity,rim;
      void main(){vec4 sampleColor=texture2D(uMound,vUv);vec3 photo=sampleColor.rgb;
        float lip=smoothstep(.83,1.05,rim);
        float light=smoothstep(-.018,.024,dot(local,vec2(-.6,.8)));
        float depth=clamp(.47-local.y*8.+local.x*5.,0.,1.);
        vec3 flesh=mix(photo,vec3(.92,.36,.34),.11)*(1.-.11*depth);
        vec3 wet=mix(flesh,vec3(1.,.93,.88),.08+lip*(.17+.62*light));
        float bevel=exp(-pow((rim-.84)/.095,2.));
        float facet=smoothstep(-.022,.032,local.y+.22*local.x);
        wet=mix(wet,vec3(1.,.78,.73),.12*facet+.24*bevel*light);
        wet+=vec3(.19,.16,.14)*light*exp(-pow((rim-.93)/.05,2.));
        gl_FragColor=vec4(wet,sampleColor.a*opacity*(1.-smoothstep(.91,1.27,rim)));}`});
  // 12/12 아스트라: 막 아래쪽에 붉은 접촉 그림자와 투과광이 겹쳐 큐브가 젤 안에 잠겨 보여요.
  const contactMat=new THREE.ShaderMaterial({transparent:true,side:THREE.DoubleSide,forceSinglePass:true,
    depthTest:false,depthWrite:false,uniforms:{uScale:scale},
    vertexShader:`attribute vec2 offset;attribute float edge;uniform vec2 uScale;
      varying float rim,opacity;varying vec2 local;
      void main(){rim=edge;opacity=position.z;local=offset;
        vec2 at=position.xy+offset*1.20+vec2(.006,-.009);
        gl_Position=vec4(2.*at*uScale,0.,1.);}`,
    fragmentShader:`varying float rim,opacity;varying vec2 local;
      void main(){float glow=smoothstep(.005,.032,local.x-local.y);
        gl_FragColor=vec4(mix(vec3(.50,.23,.16),vec3(.91,.47,.35),glow),
          .30*opacity*(1.-smoothstep(.67,1.26,rim)));}`});
  const contacts=new THREE.Mesh(cubeGeo,contactMat);
  contacts.renderOrder=-.75;contacts.frustumCulled=false;scene.add(contacts);
  const inclusions=new THREE.Mesh(cubeGeo,cubeMat);
  inclusions.renderOrder=-.5;inclusions.frustumCulled=false;scene.add(inclusions);
  // 알파가 있는 삼각형에서만 잡아요. 돌아오는 동안에도 현재 보이는 자리를 검사해요.
  const mask=document.createElement('canvas'); mask.width=mask.height=192;
  const ctx=mask.getContext('2d'); ctx.drawImage(image,0,0,192,192);
  const alpha=ctx.getImageData(0,0,192,192).data;
  const ray=new THREE.Raycaster(), intersections=[];
  // 12/12 아스트라: 큰 큐브 둘레에는 젤이 조금 더 남아 결이 그 주위를 휘어 돌아요.
  const pockets=new Float32Array(positions.count);
  for(let i=0;i<positions.count;i++){
    for(let k=0;k<embedded.length;k+=2){
      const [cx,cy]=embedded[k], rx=rest[i*3]-cx, ry=rest[i*3+1]-cy;
      pockets[i]=Math.max(pockets[i],Math.exp(-(rx*rx+ry*ry)/.0038));
    }
  }
  const hands=new Map();
  const grab=uniforms.uGrip.value, axis=new THREE.Vector2(1,0);
  const anchor=new THREE.Vector2(), rod=new THREE.Vector2(), offset=new THREE.Vector2();
  const drawnAxis=new THREE.Vector2(), delta=new THREE.Vector2();
  let diameter=1, pressure=0, age=10, dirty=true, rebase=false;
  function resize() {
    diameter=Math.min(innerWidth*.67,innerHeight*.77);
    scale.value.set(diameter/innerWidth,diameter/innerHeight);
    for(const hand of hands.values()) finger(hand.event,hand.at);
    dirty=true;
  }
  function finger(e,out) {return out.set((e.clientX-innerWidth/2)/diameter,(innerHeight/2-e.clientY)/diameter);}
  function changed(){
    previous.set(positions.array); oldStrain.set(strain.array); oldFilm.set(filmUv.array);
    age=0; rebase=true; dirty=true;
  }
  function down(e) {
    if(hands.size===2 || hands.has(e.pointerId))return false;
    const at=finger(e,new THREE.Vector2());
    ray.ray.origin.set(at.x,at.y,1); ray.ray.direction.set(0,0,-1);
    geometry.computeBoundingSphere(); intersections.length=0;
    ray.intersectObject(body,false,intersections);
    const hit=intersections.find(h=>alpha[4*(Math.min(191,Math.floor((1-h.uv.y)*192))*192+
      Math.min(191,Math.floor(h.uv.x*192)))+3]>96);
    let material=hit?.uv.clone().subScalar(.5).multiplyScalar(sheetSize);
    if(!material){
      for(let k=outlines.length-1;k>=0;k--){
        const center=starts[k];
        if(stones.getZ(center)<.3)continue;
        const [cx,cy]=photoCenters[k];
        const x=500*(.5+(cx+at.x-stones.getX(center))/sheetSize);
        const y=500*(.5-(cy+at.y-stones.getY(center))/sheetSize);
        const poly=outlines[k];
        let inside=false;
        for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
          if((poly[i+1]>y)!==(poly[j+1]>y) &&
            x<(poly[j]-poly[i])*(y-poly[i+1])/(poly[j+1]-poly[i+1])+poly[i])inside=!inside;
        }
        if(inside){material=new THREE.Vector2(...embedded[k]);break;}
      }
    }
    if(!material)return false;
    if(hands.size && hands.values().next().value.material.distanceTo(material)<.025)return false;
    hands.set(e.pointerId,{at,material,event:e});
    changed();
    // 첫 이동 이벤트 전에 현재 윤곽과 새 손끝 사이의 차이를 저장해요.
    frame(0,null);
    return true;
  }
  function move(e){
    const hand=hands.get(e.pointerId);
    if(hand){hand.event=e;finger(e,hand.at);}
  }
  function up(id){
    if(hands.delete(id)){changed();if(hands.size)frame(0,null);}
  }
  function release(){if(hands.size){hands.clear();changed();}}
  function frame(dt,sim) {
    if(!dirty && !hands.size)return false;
    age+=dt;
    const [first,second]=hands.values();
    const held=!!first;
    pressure+=((held?1:0)-pressure)*(1-Math.exp(-dt*(held?12:5)));
    // 12/12 아스트라: 한 손은 바닥에 붙은 꼬리에서 젤을 풀고 두 손은 각자 잡은 재료 점을 따라가요.
    let span=1, extension=0;
    if(held){
      const tip=second||first;
      grab.copy(tip.material);
      delta.copy(tip.at).sub(grab);
      if(second){
        anchor.copy(first.material);
        offset.copy(first.at).sub(anchor);
      }else{
        if(delta.lengthSq()>.000001)axis.copy(delta).normalize();
        const tail=Math.max(.24,.33+grab.dot(axis));
        anchor.copy(grab).addScaledVector(axis,-tail);
        if(grab.lengthSq()>.085){
          anchor.copy(grab).normalize().multiplyScalar(-.33);
        }
        const roomX=(.5/scale.value.x+Math.sign(axis.x)*anchor.x)/Math.max(.001,Math.abs(axis.x));
        const roomY=(.5/scale.value.y+Math.sign(axis.y)*anchor.y)/Math.max(.001,Math.abs(axis.y));
        const feed=Math.min(Math.max(0,Math.min(roomX,roomY)-.09),
          Math.max(0,delta.length()-.48)*.87);
        offset.copy(axis).multiplyScalar(-feed);
      }
      rod.copy(grab).sub(anchor);
      span=rod.length();axis.copy(rod).multiplyScalar(1/span);
      drawnAxis.copy(rod).add(delta).sub(offset);
      extension=drawnAxis.length()-span;
      if(drawnAxis.lengthSq()>.000001)drawnAxis.normalize();else drawnAxis.copy(axis);
      uniforms.uAcross.value.set(-axis.y,axis.x);
    }
    const length=Math.max(0,extension);
    const ax=axis.x, ay=axis.y, dx=drawnAxis.x, dy=drawnAxis.y;
    const p=positions.array, s=strain.array, f=filmUv.array;
    const decay=held?Math.exp(-age*6):(1+age*3.2)*Math.exp(-age*3.2);
    for(let i=0,j=0;i<positions.count;i++,j+=3){
      const x=rest[j],y=rest[j+1];
      let px=x,py=y,tension=0,fu=0,fv=0;
      if(held){
        const along=(x-anchor.x)*ax+(y-anchor.y)*ay;
        const across=-(x-anchor.x)*ay+(y-anchor.y)*ax;
        const u=THREE.MathUtils.clamp(along/span,0,1);
        const w=u*u*u*(10+u*(-15+6*u));
        tension=length*30*u*u*(1-u)*(1-u)/span;
        const cap=length/(length+.32);
        const neck=(1-.33*cap)/(1+.34*tension+.115*tension*tension*cap*cap);
        const squeeze=Math.min(0,extension)*u;
        const longitudinal=along+length*w+squeeze-(along-span*u)*cap*.65;
        const bow=Math.sin(Math.PI*u)*cap;
        const pocket=pockets[i]*tension/(1+tension);
        const lateral=across*neck*(1+.65*pocket)
          +bow*(.035*Math.sin(5.1*u+.6)-.12*dx/(1+.65*length));
        const rx=x-grab.x,ry=y-grab.y;
        const bulge=.43*pressure*Math.exp(-(rx*rx+ry*ry)/.060-length*4);
        const squash=.13*pressure*Math.exp(-length*9);
        px=anchor.x+offset.x+dx*longitudinal-dy*lateral+rx*(bulge+squash);
        py=anchor.y+offset.y+dy*longitudinal+dx*lateral+ry*(bulge-squash);
        fu=.08+.84*u;fv=.5+across*1.2+.035*pocket;
      }
      if(rebase){
        previous[j]-=px; previous[j+1]-=py; oldStrain[i]-=tension;
        oldFilm[2*i]-=fu; oldFilm[2*i+1]-=fv;
      }
      p[j]=px+previous[j]*decay; p[j+1]=py+previous[j+1]*decay;
      s[i]=Math.max(0,tension+oldStrain[i]*decay);
      f[2*i]=fu+oldFilm[2*i]*decay; f[2*i+1]=fv+oldFilm[2*i+1]*decay;
    }
    rebase=false;
    // 12/12 아스트라: 누른 자리 주위의 큐브 면이 위로 밀려나면서 확대되고 빛을 받아요.
    let raised=0;
    for(let k=0;k<cubeSamples.length;k++){
      const [a,b,c,wa,wb,wc]=cubeSamples[k];
      const exposure=THREE.MathUtils.smoothstep(s[a]*wa+s[b]*wb+s[c]*wc,.32,1.45);
      const cx=p[a*3]*wa+p[b*3]*wb+p[c*3]*wc;
      const cy=p[a*3+1]*wa+p[b*3+1]*wb+p[c*3+1]*wc;
      if(pressure>.01 && raised<raisedCubes.length){
        const [x,y]=embedded[k];
        const ring=(Math.hypot(x-grab.x,y-grab.y)-.155)/.075;
        const rise=pressure*Math.exp(-ring*ring-length*3);
        if(rise>.08)raisedCubes[raised++].set(x,y,rise);
      }
      const opacity=exposure*(k < surfaceCubes.length ? .94 : .74);
      for(let j=starts[k];j<starts[k+1];j++)stones.setXYZ(j,cx,cy,opacity);
    }
    stones.needsUpdate=true; uniforms.uRaisedCount.value=raised;
    shadowMat.uniforms.uOffset.value.y=-.024+.008*pressure*Math.exp(-length*5);
    positions.needsUpdate=true; strain.needsUpdate=true; filmUv.needsUpdate=true;
    uniforms.uPress.value=pressure;
    if(sim){uniforms.uField.value=sim.U.tC0.value;uniforms.uSimOrg.value=sim.U.uSimOrg.value;
      uniforms.uSimLen.value=sim.U.uSimLen.value;}
    uniforms.uFieldOn.value=sim?1:0;
    dirty=held||pressure>.0002||decay>.0002;
    return true;
  }
  resize();
  return {down,move,up,frame,resize,release,
    view(v){uniforms.uRect.value.set(v.xmin,v.zmin,v.xmax,v.zmax);},
    dispose(){for(const m of [desk,shadow,body,contacts,inclusions])scene.remove(m);
      for(const r of [mound,ribbon,shade,cubeMat,contactMat,cubeGeo,geometry,deskGeo,bodyMat,shadowMat,deskMat])r.dispose();}};
}
