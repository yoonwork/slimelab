import * as T from './three.module.min.js';
import {shapes,makeShape,disposeShape} from './slang3d-shapes.js';
import {film} from './slang3d-film.js';
import {drawTable} from './slang3d-table.js';

const canvas=document.getElementById('toy'),table=document.createElement('canvas');
const nav=document.querySelector('nav'),scene=new T.Scene();
const camera=new T.OrthographicCamera(-2,2,2,-2,.1,20);
camera.position.z=7;
const backdrop=new T.CanvasTexture(table);
backdrop.colorSpace=T.SRGBColorSpace;
backdrop.generateMipmaps=false;backdrop.minFilter=T.LinearFilter;
scene.background=backdrop;
let renderer;
try{
  renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'low-power'});
}catch(error){
  if(parent!==window && parent.slimeToyFail)parent.slimeToyFail('3D 화면을 열 수 없어요');
  else location.replace('index.html');
  throw error;
}
renderer.setClearColor(0xf5e8d9);
const uniforms={
  tabletop:{value:backdrop},resolution:{value:new T.Vector2()},
  contacts:{value:Array.from({length:3},()=>new T.Vector4())},
  squeeze:{value:0}
};
const ray=new T.Raycaster(),pointer=new T.Vector2();
const fingers=new Map(),traces=[];
let model,shapeIndex=-1,width,height,cx,cy,unit,pairSpan=0,raf=0,last=0,disposed=false;
let pixelRatio=Math.min(devicePixelRatio||1,1.75),slowFrames=0,samples=0;
const shadow=new T.Mesh(new T.PlaneGeometry(3.8,3.2),new T.ShaderMaterial({
  uniforms:{tint:{value:new T.Color()},squeeze:uniforms.squeeze},transparent:true,depthWrite:false,
  vertexShader:'varying vec2 q; void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 q;uniform float squeeze;uniform vec3 tint;void main(){
    vec2 p=(q-vec2(.054,-.136))*vec2(3.35/(1.+.24*squeeze),3.4/(1.-.16*squeeze));
    float d=dot(p,p);
    float a=.33*exp(-1.25*d)+.23*(1.-smoothstep(.55,1.16,d));
    gl_FragColor=vec4(tint,a);
  }`
}));
shadow.position.z=-1.8;shadow.renderOrder=-1;scene.add(shadow);
function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight;
  cx=width*.5;
  const bottom=nav.getBoundingClientRect().top;
  const top=height<480?8:48;
  cy=(top+bottom)*.5;
  unit=Math.min(width*.286,(bottom-top)*.302,220);
  camera.left=-cx/unit;camera.right=(width-cx)/unit;
  camera.top=cy/unit;camera.bottom=-(height-cy)/unit;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  renderer.setPixelRatio(pixelRatio);renderer.setSize(width,height,false);
  renderer.getDrawingBufferSize(uniforms.resolution.value);
  drawTable(table,width,height,cx,cy,unit);backdrop.needsUpdate=true;wake();
}
function select(kind){
  if(kind===shapeIndex)return;
  clearFingers();traces.length=0;
  if(model){scene.remove(model);disposeShape(model);}
  uniforms.contacts.value.forEach(u=>u.set(0,0,0,0));uniforms.squeeze.value=0;
  shapeIndex=kind;model=makeShape(kind,(k,part)=>film(k,part,uniforms));
  scene.add(model);
  shadow.material.uniforms.tint.value.setRGB(.38,.25,.20);
  shadow.scale.set(kind===4?1.15:1,(kind===5 || kind===6) ? .78 : 1,1);
  canvas.setAttribute('aria-label',shapes[kind]+' 슬랑이');
  Array.from(nav.children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===kind)));
  wake();
}
shapes.forEach((label,i)=>{
  const b=document.createElement('button'),icon=document.createElement('i');
  b.type='button';b.setAttribute('aria-label',label);icon.setAttribute('aria-hidden','true');
  icon.style.backgroundPosition=(i*100/6)+'% center';b.append(icon);b.onclick=()=>select(i);nav.append(b);
});
function local(e){
  const k=uniforms.squeeze.value;
  return {x:(e.clientX-cx)/unit/(1+.28*k),y:(cy-e.clientY)/unit/(1-.30*k)};
}
function hit(p){
  pointer.set(p.x*unit/width*2,(p.y*unit+height*.5-cy)/height*2);
  ray.setFromCamera(pointer,camera);
  return ray.intersectObjects(model.children,false).length>0;
}
function span(){
  const [a,b]=fingers.values();
  return Math.hypot(a.cx-b.cx,a.cy-b.cy)/unit;
}
function down(e){
  if(disposed || fingers.size>=2 || (e.pointerType==='mouse'&&e.button!==0))return;
  const p=local(e);
  if(!hit(p))return;
  e.preventDefault();canvas.setPointerCapture(e.pointerId);
  const f={...p,cx:e.clientX,cy:e.clientY,id:e.pointerId,pressure:e.pressure,age:0,depth:.07,angle:.4,drag:0,down:true};
  fingers.set(e.pointerId,f);traces.push(f);
  if(fingers.size===2)pairSpan=span();
  SoftSound.down(e);SoftSound.press(fingers.size===2 ? .96 : .70,fingers.size===2);wake();
}
function move(e){
  const f=fingers.get(e.pointerId);if(!f)return;
  const p=local(e),dx=p.x-f.x,dy=p.y-f.y,dist=Math.hypot(dx,dy);
  // Leave a low, slowly rising imprint behind a finger that slides over the film.
  if(dist>.004){
    f.drag+=dist;
    if(f.drag>.25 && fingers.size===1){
      traces.push({x:f.x,y:f.y,depth:f.depth*.61,angle:f.angle,down:false});f.drag=0;
    }
    f.angle=Math.atan2(dy,dx);
    f.x=Math.max(-1.55,Math.min(1.55,p.x));f.y=Math.max(-1.4,Math.min(1.4,p.y));
    SoftSound.move(e);
  }
  f.cx=e.clientX;f.cy=e.clientY;f.pressure=e.pressure;wake();
}
function release(e){
  const f=fingers.get(e.pointerId);if(!f)return;
  f.down=false;fingers.delete(e.pointerId);SoftSound.up(e);
  if(e.type==='pointerup'&&f.age>.16)SoftSound.press(.39+f.depth*.18,true);
  if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
  wake();
}
function clearFingers(){
  for(const id of [...fingers.keys()])release({pointerId:id});
  SoftSound.quiet();pairSpan=0;
}
function wake(){
  if(!disposed&&!document.hidden&&!raf){last=performance.now();raf=requestAnimationFrame(frame);}
}
let squeezeClick=false;
function frame(now){
  raf=0;
  if(disposed||document.hidden)return;
  const interval=now-last,dt=Math.min(.08,Math.max(.001,interval/1000));last=now;
  const pair=fingers.size===2;
  const target=pair?Math.min(1,.46+.96*Math.max(0,pairSpan-span())):0;
  let k=uniforms.squeeze.value;
  k+=(target-k)*(1-Math.exp(-dt*(pair?9:2.15)));
  uniforms.squeeze.value=k<.001?0:k;
  if(pair&&k>.72&&!squeezeClick){SoftSound.press(.75,true);squeezeClick=true;}
  if(!pair || k<.56)squeezeClick=false;
  for(let i=traces.length-1;i>=0;i--){
    const f=traces[i];
    if(f.down){
      f.age+=dt;
      const aim=Math.min(1,.24+.55*(1-Math.exp(-3.8*f.age))+.32*f.pressure);
      f.depth+=(aim-f.depth)*(1-Math.exp(-dt*12));
    }else{
      f.depth*=Math.exp(-dt*1.65);
      if(f.depth<.002)traces.splice(i,1);
    }
  }
  // Keep both active contacts, then the strongest residual print.
  traces.sort((a,b)=>Number(!!b.down)-Number(!!a.down)||b.depth-a.depth);
  traces.length=Math.min(3,traces.length);
  uniforms.contacts.value.forEach((u,i)=>{
    const f=traces[i];if(f)u.set(f.x,f.y,f.depth,f.angle);else u.z=0;
  });
  renderer.render(scene,camera);
  if(fingers.size && interval>0 && interval<100){
    samples++;if(interval>22)slowFrames++;
    if(samples===45){
      if(slowFrames>16 && pixelRatio>1){pixelRatio=Math.max(1,pixelRatio-.25);renderer.setPixelRatio(pixelRatio);renderer.getDrawingBufferSize(uniforms.resolution.value);}
      samples=slowFrames=0;
    }
  }
  if(traces.length || uniforms.squeeze.value)raf=requestAnimationFrame(frame);
}
canvas.addEventListener('pointerdown',down);
canvas.addEventListener('pointermove',move);
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,release);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('resize',resize);
addEventListener('blur',clearFingers);
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearFingers();cancelAnimationFrame(raf);raf=0;}else wake();});
canvas.addEventListener('webglcontextrestored',()=>{if(!disposed)wake();});
window.slimeDispose=()=>{
  if(disposed)return;
  disposed=true;clearFingers();cancelAnimationFrame(raf);removeEventListener('resize',resize);
  disposeShape(model);shadow.geometry.dispose();shadow.material.dispose();backdrop.dispose();SoftSound.close();renderer.dispose();renderer.forceContextLoss();
};
addEventListener('pagehide',e=>{if(!e.persisted)window.slimeDispose();});
SoftSound.setup({level:.76});
select(0);resize();
