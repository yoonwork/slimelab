// 12/12 아스트라: 두 장난감이 같은 손끝 변형과 녹음 묶음을 사용해요.
import * as THREE from './three.module.min.js';

export const membraneGLSL = `
uniform vec4 uFingerA, uFingerB, uPull;
void fingertip(vec3 n, vec4 finger, inout float radius, inout vec3 slope) {
  float d = max(0., 1. - dot(n, finger.xyz));
  float core = exp(-d * 30.), shoulder = exp(-d * 9.);
  radius += finger.w * (.21 * shoulder - .53 * core);
  slope += finger.w * (1.89 * shoulder - 15.9 * core) * (finger.xyz - n * dot(n, finger.xyz));
}
void softFilm(inout vec3 p, inout vec3 normal, vec3 n, float r) {
  float radius = 1.; vec3 slope = vec3(0.);
  fingertip(n, uFingerA, radius, slope); fingertip(n, uFingerB, radius, slope);
  p += n * r * (radius - 1.);
  normal = normalize(normal - slope / max(.4, radius));
  float along = 1. + uPull.w, across = inversesqrt(along);
  p = across * p + (along - across) * dot(p, uPull.xyz) * uPull.xyz;
  normal = normalize(normal / across + (1./along - 1./across) * dot(normal, uPull.xyz) * uPull.xyz);
}`;
export function filmUniforms() {
  return Object.fromEntries(['uFingerA','uFingerB','uPull'].map(k => [k, {value:new THREE.Vector4(1,0,0,0)}]));
}
export function stepFilm(material, contacts, axis, stretch, dt) {
  const state = material.userData;
  if (!state.speeds) state.speeds = [0,0,0];
  const prev=state.fingers || [null,null];
  const slots=prev.map(key=>contacts.find(c=>(c.key||c)===key));
  for(const c of contacts) if(!slots.includes(c)){
    const free=slots.findIndex(v=>!v);
    if(free>=0) slots[free]=c;
  }
  state.fingers=slots.map(c=>c?.key||c||null);
  const uniforms = material.uniforms;
  [uniforms.uFingerA.value, uniforms.uFingerB.value, uniforms.uPull.value].forEach((v,i) => {
    const c = slots[i], dir = i === 2 ? axis : c?.dir;
    const target = i === 2 ? stretch : c?.force || 0;
    if (dir) v.set(dir.x,dir.y,dir.z,v.w);
    const speed = (state.speeds[i] + (target-v.w)*200*dt) * Math.exp(-(target ? 17 : 7.8)*dt);
    state.speeds[i] = speed;
    v.w = THREE.MathUtils.clamp(v.w + speed*dt, i===2 ? -.38 : -.23, i===2 ? .7 : 1.2);
  });
}
const localRay = new THREE.Ray(), inverse = new THREE.Matrix4(), unit = new THREE.Sphere(new THREE.Vector3(),1);
export function surfaceDirection(mesh, ray, radius, target) {
  mesh.updateWorldMatrix(true,false);
  localRay.copy(ray).applyMatrix4(inverse.copy(mesh.matrixWorld).invert());
  unit.radius = radius;
  if (!localRay.intersectSphere(unit,target)) localRay.closestPointToPoint(unit.center,target);
  return target.normalize();
}

const groups = {
  press:['real/press_slime',8], stretch:['real/lift_slime',6], peel:['real/peel_slime',4],
  bond:['real/touch_slime',7], rub:['balloon/rub',5], release:['balloon/release',5],
  stick:['balloon/stick',5], blow:['balloon/blow',5], pop:['balloon/pop',6],
  wrap:['real/wrap',8]
};
// 12/12 아스트라: 종이 테이프와 풍선 모두 직전 녹음을 건너뛰어 고른다.
export function nextAudioTake(count,previous){
  if(count<2)return 0;
  if(previous===undefined)return Math.floor(Math.random()*count);
  return (previous+1+Math.floor(Math.random()*(count-1)))%count;
}
export function balloonAudio(swap = {}, enabledGroups) {
  const buffers = {}, previous = {}, gates = {}, playing = new Set();
  let ac, master, closed = false;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain();
    master.gain.value = SlimeSound.on() ? .52 : 0;
    const low = ac.createBiquadFilter(); low.type='lowpass'; low.frequency.value=4200;
    master.connect(low).connect(ac.destination);
    for (const [key,[path,count]] of Object.entries({...groups,...swap})) {
      if(enabledGroups && !enabledGroups.includes(key)) continue;
      buffers[key]=[];
      for(let i=1;i<=count;i++) {
        fetch('sfx/'+path+'_'+String(i).padStart(2,'0')+'.m4a').then(r=>r.arrayBuffer())
          .then(b=>ac.decodeAudioData(b)).then(b=>{if(!closed) buffers[key].push(b);}).catch(()=>{});
      }
    }
  } catch {}
  const resume = () => { if (!closed && ac?.state==='suspended') ac.resume().catch(()=>{}); };
  document.addEventListener('pointerdown',resume,true);
  const off = SlimeSound.onChange(on=>{if(master && !closed) master.gain.setTargetAtTime(on ? .52 : 0,ac.currentTime,.012);});
  function play(key,rate=1,gain=.6,delay=0) {
    const list=buffers[key];
    if(closed || !ac || !SlimeSound.on() || !list?.length || playing.size>=7) return;
    resume();
    const i=nextAudioTake(list.length,previous[key]);
    previous[key]=i;
    const s=ac.createBufferSource(), g=ac.createGain();
    s.buffer=list[i]; s.playbackRate.value=rate*(.94+.12*Math.random());
    g.gain.value=Math.min(.8,gain)*(.88+.12*Math.random());
    s.connect(g).connect(master); playing.add(s);
    s.onended=()=>{playing.delete(s);s.disconnect();g.disconnect();};
    s.start(ac.currentTime+delay);
  }
  function gesture(key,force=.55,speed=0,size=.5) {
    const now=performance.now(), gap={rub:165,stretch:195,blow:690}[key]||45;
    if(now-(gates[key]??-Infinity)<gap) return;
    gates[key]=now;
    const v=Math.min(1,Math.abs(speed)), p=Math.min(1,Math.max(.1,force));
    play(key,1.12-.28*Math.min(1,size)+v*.13, .22+.30*p+.12*v);
  }
  return {context:ac,play,gesture,close(){closed=true;off();document.removeEventListener('pointerdown',resume,true);ac?.close().catch(()=>{});}};
}
export function balloonHaptics() {
  let h, last=-Infinity;
  try { h=parent.Capacitor?.isNativePlatform?.() && parent.Capacitor.Plugins?.Haptics; } catch {}
  return {hit(style='LIGHT',gap=65){const n=performance.now();if(h && n-last>=gap){last=n;h.impact({style}).catch(()=>{});}}};
}
