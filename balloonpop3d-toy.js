import * as T from './three.module.min.js';
import {beadAudio} from './balloonpop3d-sound.js';
import {balloonHaptics} from './balloon-touch.js';
import {balloonGeometry,balloonKnot,balloonShadows,bath,makePin,skin} from './balloonpop3d-scene.js';
import {fillings} from './balloonpop3d-fill.js';

const canvas=document.getElementById('toy');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,5,-5,.1,90);
bath(scene);
const fill=fillings(scene),haptics=balloonHaptics();
const audio=beadAudio();
const pin=makePin();scene.add(pin);
const pinRest=new T.Vector3(.58,-.81,2.76),pinTarget=pinRest.clone();
pin.position.copy(pinRest);
const geometry=balloonGeometry(),neck=balloonKnot();
// x, y, radius, latex, neck direction, tilt toward viewer, bead palette
const layout=[
  [-.36,-.19,1.47,'#c5a3ed', .92,.92,'purple'],
  [-1.03,1.99,.89,'#f28dbd',-.82,.37,'pink'],
  [.57,2.61,.73,'#e74763', .52,.31,'coral'],
  [.64,1.37,.60,'#323444',-.32,.26,'rainbow'],
  [1.36,.44,.63,'#ffcc45',-1.15,.46,'green'],
  [-.94,-2.35,.88,'#70cef0',2.27,.56,'blue'],
  [.91,-2.14,.83,'#fff6e7',-2.46,.69,'lagoon']
];
const balloons=layout.map(([x,y,r,color,angle,tilt,palette],i)=>{
  const body=new T.Mesh(geometry,skin(color));
  const knot=new T.Mesh(neck,skin(new T.Color(color).multiplyScalar(.76)));
  // Give the tied end its own folds while keeping its attachment to the skin.
  body.add(knot);body.rotation.order='ZXY';body.rotation.set(tilt,0,angle,'ZXY');scene.add(body);
  const b={x,y,r,color,angle,tilt,palette,body,knot,index:i,phase:i*1.81};
  body.userData.balloon=b;knot.userData.balloon=b;return b;
});
let time=0,nextWave=Infinity,pinUntil=0,pointer=null,ratio=1,lastTime=0,frame=0,closed=false;
function wave(drop){
  balloons.forEach((b,i)=>{
    b.state=drop?'fall':'float';b.age=drop?-i*.12:0;
    b.body.visible=!drop;b.body.material.uniforms.uFingerA.value.w=0;
    position(b,0);
  });
  pinTarget.copy(pinRest);nextWave=Infinity;
}
function position(b,pressure){
  const phase=time*.97+b.phase,r=b.r;
  let x=b.x+.046*Math.sin(phase*.92),y=b.y+.052*Math.sin(phase*.77),z=.19+r*.76+.036*Math.sin(phase*1.26);
  let squash=0;
  if(b.state==='fall'){
    const age=Math.max(0,b.age);
    // Enter from beyond the rim, rebound, then settle on the bed.
    const flight=Math.max(0,1-(age/.62)**2);
    x+=flight*5*entryDirection.x;y+=flight*5*entryDirection.y;z+=flight*3.8;
    if(age>.62){const t=age-.62;z+=.58*Math.abs(Math.sin(t*11))*Math.exp(-4*t);squash=.095*Math.cos(t*22)*Math.exp(-5*t);}
  }
  b.body.position.set(x,y,z);
  b.body.rotation.set(b.tilt+.034*Math.sin(phase),.055*Math.cos(phase*.82),b.angle+.037*Math.sin(phase*.71),'ZXY');
  b.body.scale.set(r*(1+.035*pressure+squash),r*(1-.07*pressure-squash),r*.95);
  balloonShadows[b.index].set(b.body.position.x,y,r,b.body.visible?Math.min(1,1.6*r/z):0);
}
function burst(b){
  b.state='gone';b.body.visible=false;balloonShadows[b.index].w=0;
  const {x,y,z}=b.body.position;
  fill.burst(x,y,z,b.r,b.color,b.palette);
  audio.play('pop',1.15-b.r*.20,.8);
  audio.play('rustle',1.12,.38,.05);
  haptics.hit('MEDIUM',0);
  if(balloons.every(item=>item.state==='gone'))nextWave=time+1.45;
}
function press(b,point){
  b.state='press';b.age=0;
  const local=b.body.worldToLocal(point.clone()).normalize();
  b.body.material.uniforms.uFingerA.value.set(local.x,local.y,local.z,0);
  pinTarget.copy(point);pinUntil=time+.62;
  pin.position.copy(point).addScaledVector(cameraDirection,.25);
  audio.gesture('rub',.35,0,b.r*.6);
}
const ray=new T.Raycaster(),screen=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,0,1),-.19);
const at=new T.Vector3(),previous=new T.Vector3(),cameraDirection=new T.Vector3(),entryDirection=new T.Vector3();
function aim(e){
  const r=canvas.getBoundingClientRect();
  screen.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);
  ray.setFromCamera(screen,camera);
  ray.ray.intersectPlane(plane,at);
}
function underPin(){
  // A pressed balloon still occludes its neighbours until its membrane opens.
  for(const hit of ray.intersectObjects(sceneBalloons,true)){
    const b=hit.object.userData.balloon;
    if(b?.body.visible)return hit;
  }
}
const sceneBalloons=balloons.map(b=>b.body);
canvas.addEventListener('pointerdown',e=>{
  if(pointer!==null||e.button!==0)return;
  pointer=e.pointerId;canvas.setPointerCapture(pointer);
  aim(e);previous.copy(at);
  const hit=underPin(),b=hit?.object.userData.balloon;
  if(b?.state==='float')press(b,hit.point);
  else if(!hit){pinTarget.copy(at);pinUntil=time+.32;}
});
canvas.addEventListener('pointermove',e=>{
  if(pointer!==null&&e.pointerId!==pointer)return;
  aim(e);
  if(pointer!==null){
    const dx=at.x-previous.x,dy=at.y-previous.y;
    if(Math.abs(dx)+Math.abs(dy)>.004){
      const count=fill.stir(at.x,at.y,dx,dy);
      if(count)audio.rattle(Math.min(18,count*Math.hypot(dx,dy)));
      previous.copy(at);
    }
  }
  const hit=underPin();
  pinTarget.copy(hit?hit.point:at).addScaledVector(cameraDirection,.08);
  pinUntil=time+(pointer===null?1.2:.45);
});
function release(e){if(e.pointerId===pointer)pointer=null;}
canvas.addEventListener('pointerup',release);canvas.addEventListener('lostpointercapture',release);canvas.addEventListener('pointercancel',release);
document.getElementById('reset').onclick=()=>(go => { try { const P = window.parent; if (P !== window && P.slimeAgain) return P.slimeAgain(go); } catch (e) {} go(); })(()=>{fill.reset();wave(true);});
canvas.addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&!e.repeat){
    e.preventDefault();const b=balloons.find(b=>b.state==='float');if(!b)return;
    audio.context?.resume().catch(()=>{});
    press(b,b.body.position.clone().addScaledVector(cameraDirection,b.r*.9));
  }
});
function fit(){
  const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h,wide=aspect>1.18;
  camera.position.set(0,-6.1,18);camera.up.set(0,1,0);camera.lookAt(0,0,.38);
  camera.rotateZ(wide?-1.40:-.085);camera.updateMatrixWorld();
  camera.getWorldDirection(cameraDirection).negate();
  entryDirection.setFromMatrixColumn(camera.matrixWorld,1);entryDirection.z=0;entryDirection.normalize();
  const height=wide?Math.max(5.98,9.36/aspect):Math.max(9.38,5.86/aspect);
  camera.left=-height*aspect/2;camera.right=-camera.left;camera.top=height/2;camera.bottom=-camera.top;
  camera.updateProjectionMatrix();ratio=Math.min(window.devicePixelRatio||1,1.65,1600/Math.max(w,h));
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
}
let budgetTime=0,budgetFrames=0;
function tick(now){
  if(closed)return;
  frame=requestAnimationFrame(tick);
  if(document.hidden){lastTime=0;return;}
  const delta=lastTime?(now-lastTime)/1000:1/60;
  const dt=Math.min(.045,delta);lastTime=now;time+=dt;
  budgetTime+=Math.min(delta,.10);budgetFrames++;
  if(budgetFrames>=100){
    if(budgetTime/budgetFrames>.0185 && ratio>.82){ratio=Math.max(.82,ratio*.85);renderer.setPixelRatio(ratio);}
    budgetFrames=0;budgetTime=0;
  }
  if(time>=nextWave)wave(true);
  for(const b of balloons){
    if(b.state==='gone')continue;
    b.age+=dt;let pressure=0;
    if(b.state==='fall'){
      b.body.visible=b.age>=0;if(b.age>1.43)b.state='float';
    }else if(b.state==='press'){
      pressure=Math.min(1,b.age/(b.r>1 ? .235 : .125));
      b.body.material.uniforms.uFingerA.value.w=pressure*(b.r>1 ? .84 : .52);
      if(pressure>=1){burst(b);continue;}
    }
    position(b,pressure);
  }
  if(time>pinUntil&&pointer===null)pinTarget.copy(pinRest);
  pin.position.lerp(pinTarget,1-Math.exp(-dt*16));
  pin.rotation.z=-.78+.04*Math.sin(time*1.28);
  const impacts=fill.update(dt);
  if(impacts)audio.rattle(impacts);
  renderer.render(scene,camera);
}
function dispose(){
  if(closed)return;closed=true;cancelAnimationFrame(frame);audio.close();
  window.removeEventListener('resize',fit);
  const resources=new Set();
  scene.traverse(m=>{if(m.geometry)resources.add(m.geometry);if(m.material){resources.add(m.material);for(const u of Object.values(m.material.uniforms||{}))if(u.value?.isTexture)resources.add(u.value);}if(m.isInstancedMesh)m.dispose();});
  resources.forEach(r=>r.dispose());renderer.dispose();
}
window.slimeDispose=dispose;window.addEventListener('pagehide',e=>{if(!e.persisted)dispose();});
window.addEventListener('resize',fit);fit();wave(false);frame=requestAnimationFrame(tick);
