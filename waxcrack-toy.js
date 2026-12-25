import {createClay} from './waxcrack-clay.js';
import {createTray} from './waxcrack-tray.js';
import * as THREE from './three.module.min.js';
import {floorMaterial,waxMaterial,impressionMaterial,deformation,contactCount} from './waxcrack-materials.js';
import {newShell,coatRadius,membraneRadius} from './waxcrack-fracture.js';
import {unlock,crackle,pressSound,stretchSound,silencePending} from './waxcrack-sound.js';

const canvas=document.querySelector('#toy');
const trayCanvas=document.querySelector('#tray'),trayPalette=document.querySelector('.tray-palette');
const ballPalette=document.querySelector('.palette'),resetButton=document.querySelector('.reset');
let tray=null,ballActive=true;
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
const world=new THREE.Scene(),casters=new THREE.Scene();
const camera=new THREE.OrthographicCamera(-2,2,2,-2,.1,20);
camera.position.z=6;
const lightCamera=new THREE.OrthographicCamera(-4,4,4,-4,.1,12);
lightCamera.position.set(-.46,.53,.713).multiplyScalar(6);
lightCamera.lookAt(0,0,0);lightCamera.updateMatrixWorld();
const shadow=new THREE.WebGLRenderTarget(768,768,{depthTexture:new THREE.DepthTexture(768,768)});
const interior=new THREE.WebGLRenderTarget(1,1,{samples:2});
const palette=[
  {name:'아이보리 겉 · 레몬 속',base:'#fff3dd',under:'#ffe47b',ring:'#c3a654'},
  {name:'연분홍 겉 · 장미분홍 속',base:'#ffdfde',under:'#f38bad',ring:'#c38099'},
  {name:'흰 겉 · 복숭아 속',base:'#fff9f3',under:'#ffae90',ring:'#c88f70'},
  {name:'연민트 겉 · 청록 속',base:'#e4f5e7',under:'#6bcebc',ring:'#80ae9c'}
];
const vec=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const impressions=new THREE.Scene();
function shapeTarget(){
  return new THREE.WebGLRenderTarget(128,65,{depthBuffer:false,wrapS:THREE.RepeatWrapping,
    minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
}
const contactMap=shapeTarget(),savedMap=shapeTarget(),clay=createClay();
renderer.setClearColor(0,0);
const uniforms={
  savedMap:{value:savedMap.texture},shapeMap:{value:savedMap.texture},bonds:{value:null},pieceCount:{value:0},
  interiorImage:{value:interior.texture},viewport:{value:new THREE.Vector2()},
  shadowOffset:{value:new THREE.Vector2()},batch:{value:Math.random()*16},
  extent:{value:new THREE.Vector2()},clayCenter:{value:vec()},shadowShape:{value:vec(1,0,1)},shadowReach:{value:1},
  pose:{value:new THREE.Matrix3()},
  clayMap:{value:clay.texture},pullCenter:{value:clay.center},
  fingers:{value:Array.from({length:contactCount},()=>new THREE.Vector4(0,0,1,0))},
  starts:{value:Array.from({length:contactCount},()=>vec(0,0,1))},
  waxColor:{value:vec()},underColor:{value:vec()},shadowMapWax:{value:shadow.depthTexture},lightSpace:{value:new THREE.Matrix4().multiplyMatrices(lightCamera.projectionMatrix,lightCamera.matrixWorldInverse)}
};
const mesh=(geometry,material,scene)=>{
  const item=new THREE.Mesh(geometry,material);scene.add(item);return item;
};
const mapQuad=new THREE.PlaneGeometry(2,2);
mesh(mapQuad,impressionMaterial(uniforms),impressions).frustumCulled=false;
const bakeScene=new THREE.Scene();
const bakeUniforms={fingers:{value:[new THREE.Vector4()]},starts:{value:[vec()]}};
mesh(mapQuad,impressionMaterial(bakeUniforms,true),bakeScene).frustumCulled=false;
function clearSavedMap(){
  renderer.setRenderTarget(savedMap);
  renderer.clear(true,false,false);
  renderer.setRenderTarget(null);
  uniforms.shapeMap.value=savedMap.texture;
}
clearSavedMap();
function bakeSegment(s){
  bakeUniforms.fingers.value[0].set(s.dir.x,s.dir.y,s.dir.z,s.power);
  bakeUniforms.starts.value[0].copy(s.start);
  // Keep existing texels as the destination of the component-wise MAX blend.
  const autoClear=renderer.autoClear;
  renderer.autoClear=false;
  renderer.setRenderTarget(savedMap);
  renderer.render(bakeScene,lightCamera);
  renderer.setRenderTarget(null);
  renderer.autoClear=autoClear;
}
const floor=mesh(new THREE.PlaneGeometry(40,40),floorMaterial(uniforms),world);
floor.position.z=-1.2;floor.material.depthWrite=false;floor.renderOrder=-2;
let shell=newShell();
const core=mesh(shell.skin,waxMaterial(uniforms,'core'),world);
// Render the contents once, then sample that image through the deformed skin.
const background=mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
  uniforms,depthTest:false,depthWrite:false,
  vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:'varying vec2 v;uniform sampler2D interiorImage;void main(){gl_FragColor=texture2D(interiorImage,v);}'
}),world);
background.frustumCulled=false;background.layers.set(1);background.renderOrder=-1;
const rubber=waxMaterial(uniforms,'film');
const film=mesh(new THREE.SphereGeometry(membraneRadius,96,72),rubber,world);
core.frustumCulled=film.frustumCulled=false;film.renderOrder=2;film.layers.set(1);

// Read one covered pixel only on touch-down. It gives the material point on
// the current silhouette, even on a stretched tip or a deep thumbprint.
const pickScene=new THREE.Scene(),pickCamera=camera.clone(),pickPixel=new Uint8Array(4);
const pickTarget=new THREE.WebGLRenderTarget(1,1);
const pickMaterial=new THREE.ShaderMaterial({uniforms,vertexShader:`
  ${deformation}
  varying vec3 materialDir;
  void main(){materialDir=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(squeeze(position),1.);}`,
  fragmentShader:`varying vec3 materialDir;void main(){gl_FragColor=vec4(.5+.5*normalize(materialDir),1.);}`});
mesh(film.geometry,pickMaterial,pickScene).frustumCulled=false;
function pickContact(e){
  const r=canvas.getBoundingClientRect();
  pickCamera.copy(camera);pickCamera.layers.set(0);
  pickCamera.setViewOffset(r.width,r.height,Math.floor(e.clientX-r.left),Math.floor(e.clientY-r.top),1,1);
  renderer.setRenderTarget(pickTarget);renderer.render(pickScene,pickCamera);
  renderer.readRenderTargetPixels(pickTarget,0,0,1,1,pickPixel);renderer.setRenderTarget(null);
  if(!(pickPixel[0]||pickPixel[1]||pickPixel[2]))return null;
  return vec(...pickPixel.subarray(0,3)).multiplyScalar(2/255).subScalar(1).normalize();
}
// The folded, sealed neck shares the skin's pose and pressure field.
const profile=[[.065,-.009],[.073,.004],[.054,.025],[.032,.037],[.039,.063],[.068,.087],[.067,.098],[.049,.105],[.030,.081],[.021,.044]];
const neck=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,membraneRadius+h)),32);
const neckVertices=neck.attributes.position;
for(let i=0;i<neckVertices.count;i++){
  const x=neckVertices.getX(i),h=neckVertices.getY(i)-membraneRadius,z=neckVertices.getZ(i);
  const theta=Math.atan2(z,x),fold=1+.12*Math.cos(4*theta+.4);
  neckVertices.setXYZ(i,x*fold+.23*h,membraneRadius+h+.07*h*Math.sin(3*theta),z*fold*.82);
}
neck.computeVertexNormals();
neck.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(vec(0,1,0),vec(.23,.94,.25).normalize()));
const seal=mesh(neck,waxMaterial(uniforms,'seal'),world);
seal.frustumCulled=false;seal.renderOrder=3;seal.layers.set(1);
function bindPieces(){
  uniforms.bonds.value=shell.bonds;uniforms.pieceCount.value=shell.count;
}
bindPieces();
const wax=mesh(shell.geo,waxMaterial(uniforms),world);
const caster=mesh(shell.geo,waxMaterial(uniforms,'depth'),casters);
wax.frustumCulled=caster.frustumCulled=false;
const pristine=mesh(new THREE.SphereGeometry(coatRadius,72,48),waxMaterial(uniforms,'whole'),world);
wax.visible=caster.visible=core.visible=false;

const pointers=new Map();
const slots=uniforms.fingers.value.map((finger,i)=>({
  stroke:null,dir:vec(0,0,1),power:0,start:uniforms.starts.value[i],finger
}));
let compression=0,frame=0,lastFrame=0,animateUntil=0,selected=0;
function startSegment(stroke,point,power){
  const slot=slots.find(s=>!s.stroke);
  if(!slot)return null;
  slot.stroke=stroke;
  slot.start.copy(point);slot.dir.copy(point);slot.power=power;
  stroke.tip=slot;
  return slot;
}
const turn=new THREE.Quaternion(),spin=vec();
const rotation=new THREE.Matrix4(),stretch=new THREE.Matrix3();
function updatePose(){
  // A light overall give leaves the fingertip hollows to carry the pressure.
  const width=1+.018*compression, height=1+.012*compression, depth=1/(width*height);
  stretch.set(width,0,0,0,height,0,0,0,depth);
  uniforms.pose.value.setFromMatrix4(rotation.makeRotationFromQuaternion(turn)).premultiply(stretch);
  uniforms.clayCenter.value.z=depth-1;
  uniforms.shadowShape.value.set(1/(width*width),0,1/(height*height));
  uniforms.shadowReach.value=depth;
}
function rotate(delta,at){
  const r=at.length(),outside=Math.min(1,Math.max(0,(r-1.05)/.55)),inside=(1-.58*outside)*1.15;
  const twist=outside*(at.x*delta.y-at.y*delta.x)/Math.max(.2,r*r);
  const step=vec(-delta.y*inside,delta.x*inside,twist),angle=step.length();
  if(angle<1e-6)return step;
  turn.premultiply(new THREE.Quaternion().setFromAxisAngle(step.clone().divideScalar(angle),angle)).normalize();
  return step;
}
// Buzz only once the browser has seen a real touch; scripted events must not call vibrate.
const buzz=ms=>{
  if(!navigator.vibrate||(navigator.userActivation&&!navigator.userActivation.hasBeenActive))return;
  try{navigator.vibrate(ms);}catch{}
};
const seconds=()=>performance.now()/1000;
function wake(duration=.35){
  if(!ballActive)return;
  animateUntil=Math.max(animateUntil,seconds()+duration);
  if(!frame){lastFrame=performance.now();frame=requestAnimationFrame(draw);}
}
function clearTouches(){
  for(const id of pointers.keys()){
    try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}
  }
  pointers.clear();

  spin.set(0,0,0);
}
function fresh(){
  clearTouches();silencePending();
  clay.reset();clearSavedMap();
  wax.visible=caster.visible=core.visible=false;pristine.visible=true;
  shell.bonds.dispose();shell.geo.dispose();shell.skin.dispose();
  shell=newShell();bindPieces();core.geometry=shell.skin;caster.geometry=wax.geometry=shell.geo;
  uniforms.batch.value=Math.random()*16;
  turn.identity();compression=0;updatePose();
  for(const s of slots){s.stroke=null;s.power=s.finger.w=0;}
  wake(.9);
}
const buttons=palette.map((p,i)=>{
  const b=document.createElement('button');b.className='swatch';b.setAttribute('aria-label',p.name);
  for(const [k,color] of Object.entries({body:p.base,inner:p.under,ring:p.ring}))b.style.setProperty('--'+k,color);
  const orb=document.createElement('span');orb.className='marble';b.append(orb);
  b.addEventListener('click',()=>{if(selected!==i){setColor(i);wake(.12);}});
  ballPalette.append(b);return b;
});
function setColor(i){
  selected=i;
  const rgb=hex=>[1,3,5].map(o=>parseInt(hex.slice(o,o+2),16)/255);
  uniforms.waxColor.value.set(...rgb(palette[i].base));uniforms.underColor.value.set(...rgb(palette[i].under));
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j?'true':'false'));
}
setColor(selected);
resetButton.addEventListener('click',()=>(go => { try { const P = window.parent; if (P !== window && P.slimeAgain) return P.slimeAgain(go); } catch (e) {} go(); })(()=>{if(ballActive)fresh();else tray.reset();}));
const modes=document.querySelectorAll('[data-mode]');
for(const button of modes)button.addEventListener('click',()=>{
  const nextBall=button.dataset.mode==='ball';
  if(nextBall===ballActive)return;
  if(ballActive){
    for(const id of [...pointers.keys()])release(id);
    cancelAnimationFrame(frame);frame=0;
  }else tray.enable(false);
  silencePending();ballActive=nextBall;
  canvas.hidden=ballPalette.hidden=!nextBall;trayCanvas.hidden=trayPalette.hidden=nextBall;
  for(const b of modes)b.setAttribute('aria-pressed',String(b===button));
  resetButton.setAttribute('aria-label',nextBall?'새 왁스로 다시 하기':'새 왁스 붓기');
  if(nextBall)resize();
  else{tray??=createTray(trayCanvas,trayPalette);tray.enable(true);}
});
let qualityLimit=1.65,slowFrames=0;
function setResolution(width,height){
  const dpr=Math.min(window.devicePixelRatio||1,qualityLimit,Math.sqrt(2100000/(width*height)));
  renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);
  const size=renderer.getDrawingBufferSize(uniforms.viewport.value);
  interior.setSize(size.x,size.y);
}
function resize(){
  const width=canvas.clientWidth,height=canvas.clientHeight;
  if(!ballActive||!width||!height)return;
  const halfH=Math.max(1.86,1.33*height/width),halfW=halfH*width/height; /* 12/19 원래 공 크기로(넓게 퍼지기 빼면서) */
  uniforms.extent.value.set(halfW,halfH);
  camera.left=-halfW;camera.right=halfW;camera.top=halfH;camera.bottom=-halfH;camera.updateProjectionMatrix();
  setResolution(width,height);
  wake(.16);
}
new ResizeObserver(resize).observe(canvas);resize();

function location(e){
  const r=canvas.getBoundingClientRect(),extent=uniforms.extent.value;
  return new THREE.Vector2(((e.clientX-r.left)/r.width*2-1)*extent.x,(1-(e.clientY-r.top)/r.height*2)*extent.y);
}
function fracture(s,intensity){
  const {coarse,fine}=shell.crack(s.dir,intensity);
  if(coarse+fine){
    pristine.visible=false;wax.visible=caster.visible=core.visible=true;
    crackle(coarse,fine);
    buzz(Math.min(24,7+2*coarse+fine));
    wake(1.2);
  }
}
canvas.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  unlock();
  const p=location(e),t=seconds(),contact=pickContact(e);
  if(!contact){
    if(pointers.size)return;
    e.preventDefault();spin.set(0,0,0);
    pointers.set(e.pointerId,{mode:'spin',current:p,moved:t});
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    wake(.3);return;
  }
  for(const [id,entry] of [...pointers])if(entry.mode==='spin')release(id);
  const stroke={mode:'press',tip:null,start:p,last:p.clone(),
    clientStart:new THREE.Vector2(e.clientX,e.clientY),contact,
    origin:contact.clone().applyQuaternion(turn),at:t,lastCrack:t,hold:0,pressure:e.pressure};
  const s=startSegment(stroke,contact,.83);
  if(!s)return;
  e.preventDefault();spin.set(0,0,0);
  pointers.set(e.pointerId,stroke);
  try{canvas.setPointerCapture(e.pointerId);}catch{}
  pressSound();
  fracture(s,pointers.size>1 ? .80 : .44);
  wake(.6);
});
canvas.addEventListener('pointermove',e=>{
  const entry=pointers.get(e.pointerId);if(!entry)return;
  const p=location(e),now=seconds();
  if(entry.mode==='spin'){
    const step=rotate(p.clone().sub(entry.current),p),dt=Math.max(.008,now-entry.moved);
    spin.lerp(step.divideScalar(dt),.55);
    entry.current.copy(p);entry.moved=now;
    wake(.3);return;
  }
  entry.pressure=e.pressure;
  const dragPx=Math.hypot(e.clientX-entry.clientStart.x,e.clientY-entry.clientStart.y);
  if(entry.pull || dragPx>27){
    if(!entry.pull){
      /* 12/19 사용자 '옆으로 하면 왜 깨지지, 클레이 같은 느낌이 안 들어' (Claude 직접):
         앞면을 옆으로 끌면 앞면이 몸 위로 접혀 구겨졌어요 → 끄는 쪽 가장자리 살을 잡아 그쪽으로 뽑아내요 */
      const pullDir=vec(p.x-entry.start.x,p.y-entry.start.y,0).normalize().applyQuaternion(turn.clone().invert());
      const gripAt=entry.contact.clone().multiplyScalar(.45).add(pullDir).normalize();
      entry.pull={weights:clay.grip(gripAt),offset:vec(),moved:now};
    }
    const pull=entry.pull;
    const offset=vec(p.x-entry.start.x,p.y-entry.start.y,0).multiplyScalar(1.25).clampLength(0,3.2); /* 12/19 사용자: 잡는 곳은 작게, 늘어나는 건 더더 길게 */
    offset.multiplyScalar(THREE.MathUtils.smoothstep(dragPx,27,48));
    // Lift the broad pad slightly when dragging across the face.
    offset.z=.04*offset.length();
    const delta=offset.clone().sub(pull.offset);
    const speed=delta.length()/Math.max(.012,now-pull.moved);
    if(delta.lengthSq()>0){
      clay.move(pull.weights,delta.applyQuaternion(turn.clone().invert()));
      stretchSound(speed);
    }
    pull.offset.copy(offset);pull.moved=now;
    wake(.2);return; /* 당길 땐 왁스를 더 깨지 않아요(클레이처럼 한 덩어리로 늘어나요) */
  }
  // Project motion onto the resting sphere, relative to the picked point.
  const x=entry.origin.x+(p.x-entry.start.x)/membraneRadius;
  const y=entry.origin.y+(p.y-entry.start.y)/membraneRadius;
  const hit=vec(x,y,Math.sqrt(Math.max(0,1-x*x-y*y))).normalize()
    .applyQuaternion(turn.clone().invert());
  const s=entry.tip;
  const previous=s.dir.clone().sub(s.start),next=hit.clone().sub(s.dir);
  if(previous.lengthSq()>.09 || (previous.lengthSq()>.0036 && next.dot(previous)<.75*next.length()*previous.length())){
    bakeSegment(s);
    s.start.copy(s.dir);
  }
  s.dir.copy(hit);
  if(p.distanceTo(entry.last)>.18 && now-entry.lastCrack>.11){
    fracture(s,.36);entry.last.copy(p);entry.lastCrack=now;
  }
  wake(.2);
});
function finishSegment(s){
  bakeSegment(s);
  s.stroke=null;s.power=s.finger.w=0;
}
function release(id){
  const entry=pointers.get(id);if(!entry)return;
  if(entry.mode==='spin'){
    pointers.delete(id);
    if(seconds()-entry.moved>.09)spin.set(0,0,0);
    wake(.5);return;
  }
  pointers.delete(id);finishSegment(entry.tip);
  wake(1.3);
}
window.addEventListener('pointerup',e=>{
  if(pointers.has(e.pointerId))unlock();
  release(e.pointerId);
});
window.addEventListener('touchend',e=>{if(e.touches.length===0)for(const id of [...pointers.keys()])release(id);},{passive:true});
window.addEventListener('touchcancel',()=>{for(const id of [...pointers.keys()])release(id);},{passive:true});
for(const event of ['pointercancel','lostpointercapture'])window.addEventListener(event,e=>release(e.pointerId));
window.addEventListener('blur',()=>{for(const id of [...pointers.keys()])release(id);spin.set(0,0,0);});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('keydown',e=>{
  if(e.repeat||![' ','Enter'].includes(e.key))return;
  e.preventDefault();unlock();
  if(pointers.size)return;
  const s=startSegment({},vec(0,0,1).applyQuaternion(turn.clone().invert()),.95);
  pressSound();fracture(s,.6);finishSegment(s);wake(1.3);
});
function updateGrip(t,dt){
  let load=0, moving=false;
  for(const s of slots){
    const g=s.stroke;
    if(!g)continue;
    if(g.pull){s.power=0;s.finger.w=0;s.finger.set(s.dir.x,s.dir.y,s.dir.z,0);continue;} /* 12/19 사용자 '여긴 왜 들어가 있죠': 당긴 끝에 누른 자국 X */
    const age=Math.max(0,t-g.at);
    const target=Math.min(1,.88+.12*(1-Math.exp(-3*age))+.12*Math.max(0,g.pressure-.5));
    s.power+=(target-s.power)*(1-Math.exp(-17*dt));
    load+=s.power;
    if(!g.pull && age>.48+g.hold*.40&&g.hold<3&&t-g.lastCrack>.22){
      fracture(s,target);g.lastCrack=t;g.hold++;
    }
    s.finger.set(s.dir.x,s.dir.y,s.dir.z,s.power);
    moving=true;
  }
  const target=Math.min(1,load);
  compression+=(target-compression)*(1-Math.exp(-8*dt));
  if(!load&&compression<.0005)compression=0;
  if(moving){
    renderer.setRenderTarget(contactMap);renderer.render(impressions,lightCamera);
    renderer.setRenderTarget(null);
  }
  uniforms.shapeMap.value=moving?contactMap.texture:savedMap.texture;
  return moving;
}
function draw(ms){
  if(pointers.size && renderer.getPixelRatio()>1 && ms-lastFrame>23)slowFrames++;
  else slowFrames=Math.max(0,slowFrames-1);
  if(slowFrames>=12){
    qualityLimit=Math.max(1,renderer.getPixelRatio()-.25);slowFrames=0;
    setResolution(canvas.clientWidth,canvas.clientHeight);
  }
  const t=ms/1000,dt=Math.min(.033,Math.max(.001,(ms-lastFrame)/1000));lastFrame=ms;
  const fragmentsMoving=shell.step(dt),contactsMoving=updateGrip(t,dt);
  if(![...pointers.values()].some(entry=>entry.mode==='spin')){
    const angle=spin.length()*dt;
    if(angle>1e-6)turn.premultiply(new THREE.Quaternion().setFromAxisAngle(spin.clone().normalize(),angle)).normalize();
    spin.multiplyScalar(Math.exp(-2.3*dt));
    if(spin.length()<.03)spin.set(0,0,0);
  }
  updatePose();
  renderer.setRenderTarget(shadow);renderer.render(casters,lightCamera);
  camera.layers.set(0);renderer.setRenderTarget(interior);renderer.render(world,camera);
  camera.layers.set(1);renderer.setRenderTarget(null);renderer.render(world,camera);
  frame=contactsMoving||fragmentsMoving||t<animateUntil||compression||spin.length()?requestAnimationFrame(draw):0;
}
