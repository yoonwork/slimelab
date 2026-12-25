import * as T from './three.module.min.js';
import {buildMachine,homeHeight} from './press3d-machine.js';
import {samples,createSample,flatHeight} from './press3d-materials.js';
import {balloonAudio} from './balloon-touch.js';

const canvas=document.querySelector('#stage'), tray=document.querySelector('#materials');
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,70);
const machine=buildMachine(scene);
const tracks={clay:['real/sand_press',2],wet:['real/squish_press',2],slime:['real/press_slime',2],
  crunch:['real/crunch_cookie',3],wax:['real/crack',3],foam:['real/press_foam',2],soap:['real/sand_grain',2]};
const audio=balloonAudio(tracks,Object.keys(tracks));
let motor,volume,filter,lfo,flutter;
const ac=audio.context;
if(ac){
  motor=ac.createOscillator();motor.type='sawtooth';motor.frequency.value=54;
  filter=ac.createBiquadFilter();filter.type='lowpass';filter.frequency.value=255;
  volume=ac.createGain();volume.gain.value=0;
  lfo=ac.createOscillator();lfo.frequency.value=8.4;
  flutter=ac.createGain();flutter.gain.value=2.3;
  lfo.connect(flutter).connect(motor.frequency);motor.connect(filter).connect(volume).connect(ac.destination);
  motor.start();lfo.start();
}
function motorSound(direction,pressure){
  if(!ac||ac.state==='closed')return;
  const now=ac.currentTime;
  volume.gain.setTargetAtTime(direction&&SlimeSound.on()?(.057+.047*pressure):0,now,.043);
  motor.frequency.setTargetAtTime(direction>0?64-20*pressure:87,now,.08);
  filter.frequency.setTargetAtTime(direction>0?320-96*pressure:360,now,.08);
}
const unmute=SlimeSound.onChange(()=>motorSound(0,0));

let item,object,head=homeHeight,depth=0,flow=0,shake=0,soundStep=-1;
let held=null,raf=0,previous=0,disposed=false,slowFrames=0;
function redraw(){if(!raf&&!disposed&&!document.hidden){previous=0;raf=requestAnimationFrame(frame);}}
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h;
  const span=Math.max(aspect>1.4?7.25:6.40,4.55/aspect);
  camera.left=-span*aspect/2;camera.right=-camera.left;
  camera.top=span/2;camera.bottom=-span/2;
  camera.position.set(2.05,4.18,13);
  camera.lookAt(0,1.52,0);camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6,Math.sqrt(1000000/(w*h))));
  renderer.setSize(w,h,false);redraw();
}
function select(index){
  release();
  if(object){scene.remove(object.group);object.dispose();}
  item=samples[index];object=createSample(item);scene.add(object.group);
  head=homeHeight;depth=flow=shake=0;soundStep=-1;
  [...tray.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
  redraw();
}
samples.forEach(({name},i)=>{
  const button=document.createElement('button'),icon=document.createElement('i');
  button.type='button';button.setAttribute('aria-label',name);icon.setAttribute('aria-hidden','true');
  icon.style.backgroundPositionX=(i*100/(samples.length-1))+'%';button.append(icon);tray.append(button);
  button.addEventListener('click',()=>select(i));
});
function press(token){
  if(held!==null)return;
  held=token;
  if(ac?.state==='suspended')ac.resume().catch(()=>{});
  redraw();
}
function release(token){
  if(token!==undefined&&held!==token)return;
  held=null;motorSound(0,0);redraw();
}
canvas.addEventListener('pointerdown',e=>{
  if(e.button!==0||held!==null)return;
  e.preventDefault();canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId);press(e.pointerId);
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>release(e.pointerId));
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('keydown',e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(!e.repeat)press(e.code);}});
canvas.addEventListener('keyup',e=>release(e.code));canvas.addEventListener('blur',()=>release());
window.addEventListener('blur',()=>release());
document.querySelector('#reset').addEventListener('click',()=>(go => { try { const P = window.parent; if (P !== window && P.slimeAgain) return P.slimeAgain(go); } catch (e) {} go(); })(()=>select(samples.indexOf(item))));

function frame(now){
  raf=0;
  if(disposed||document.hidden)return;
  const elapsed=previous?now-previous:1000/60;
  const dt=Math.min(.05,elapsed/1000);previous=now;
  slowFrames=elapsed>22?slowFrames+1:Math.max(0,slowFrames-1);
  if(slowFrames>=16&&renderer.getPixelRatio()>1){
    renderer.setPixelRatio(Math.max(1,renderer.getPixelRatio()*.80));slowFrames=0;
  }
  const last=head,holding=held!==null;
  const oldTop=item.height-(item.height-flatHeight)*depth;
  const speed=head>oldTop+.012?1.8:.57+item.height*.12;
  head=holding?Math.max(flatHeight,head-dt*speed):Math.min(homeHeight,head+dt*2.42);
  const crush=T.MathUtils.clamp((item.height-head)/(item.height-flatHeight),0,1);
  const advanced=crush>depth+.000001;
  depth=Math.max(crush,depth);
  const load=holding&&head<=oldTop+.014?.16+.84*depth:0;
  if(advanced){
    const step=Math.floor(depth*(item.id==='crunch'?9:5));
    if(step>soundStep){audio.play(item.sound,1.03-depth*.24,.48+depth*.25);soundStep=step;}
    if(item.id==='jelly'||item.id==='wax'||item.id==='crunch')shake=Math.max(shake,depth>.35?.012:0);
  }
  if(depth>.998)flow=Math.min(1,flow+dt*1.35);
  const particles=object.pose(depth,flow,dt);
  shake=Math.max(0,shake-dt*.035);
  object.group.position.x=Math.sin(now*.076)*shake;
  machine.pose(head,load,Math.min(2.68,(item.id==='clay'?1.72:1.63)+1.25*depth));
  motorSound(last===head?0:holding?1:-1,load);
  renderer.render(scene,camera);
  if(head!==(holding?flatHeight:homeHeight)||particles||shake>0||(depth>.998&&flow<1))raf=requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
  release();cancelAnimationFrame(raf);raf=0;
  if(!document.hidden)redraw();
});
window.addEventListener('resize',resize);
canvas.addEventListener('webglcontextrestored',redraw);
window.slimeDispose=()=>{
  if(disposed)return;disposed=true;cancelAnimationFrame(raf);unmute();
  motor?.stop();lfo?.stop();audio.close();
  scene.remove(object.group);object.dispose();
  const resources=new Set();scene.traverse(o=>{if(o.geometry)resources.add(o.geometry);if(o.material)resources.add(o.material);});
  resources.forEach(r=>r.dispose());renderer.dispose();
};
window.addEventListener('pagehide',e=>{if(!e.persisted)window.slimeDispose();});
select(0);resize();
