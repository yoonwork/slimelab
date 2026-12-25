// 12/12 아스트라: 롤에서 늘린 젤 테이프를 접고, 빨대로 불고, 완성하면 선반에 보관해요.
import * as T from './three.module.min.js';
import {membraneGLSL, filmUniforms, stepFilm, surfaceDirection, balloonAudio, balloonHaptics} from './balloon-touch.js';
const $=id=>document.getElementById(id), canvas=$('work');
const host=parent!==window ? parent : null;
let gl;
try { gl=new T.WebGLRenderer({canvas,antialias:true,alpha:true}); }
catch(err){ if(host?.slimeToyFail) host.slimeToyFail('장난감을 열지 못했어요'); else location.replace('index.html'); throw err; }
gl.setClearColor(0,0); gl.setPixelRatio(Math.min(devicePixelRatio||1,1.7));
const scene=new T.Scene(), cam=new T.OrthographicCamera(-2,2,3,-3,.1,30);
cam.position.z=8;
// 12/14: 만질 때 소리는 진짜 녹음(말랑 폼)으로 바꿨어요 — 만든 소리가 이상하다는 말(사용자 12/14)
const audio=balloonAudio({press:['real/squish_press',3],rub:['real/press_foam',8],release:['real/lift_foam',4]}), Hap=balloonHaptics();
const icons={
  pull:'<path d="M3 10l-3 3 3 3m18-6 3 3-3 3M2 13h5m10 0h5M8 7l8-2v12l-8 2z"/>',
  fold:'<path d="M4 5h14v12H8l-4-4zM4 13h5v5m5-9 5 4 3-5"/>',
  blow:'<path d="M2 8h12c5 0 5-6 1-6m-13 11h17c5 0 5-6 1-6M3 18h10c5 0 5 5 1 5"/>',
  touch:'<path d="M8 12V5a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v3-1a2 2 0 0 1 4 0v5c0 4-2 6-6 6h-2c-2 0-3-1-5-3l-4-5c-1-2 1-4 3-2l2 2z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',clear:'<circle cx="12" cy="12" r="8" fill="#e8eff7"/><path d="M7 10q1-3 4-3" stroke="white"/>',
  glitter:'<path d="m10 3 2 5 4 2-4 2-2 5-2-5-4-2 4-2z" fill="#dbacfb" stroke="#aa83bc"/><circle cx="19" cy="16" r="2" fill="#f7cc68" stroke="none"/>',
  pearls:'<g stroke-width=".7"><circle cx="8" cy="15" r="5" fill="#f0a9bc"/><circle cx="16" cy="16" r="4" fill="#9fcddd"/><circle cx="13" cy="7" r="4" fill="#f5d88c"/></g>'};
const svg=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[k]+'</svg>';
const steps=['pull','fold','blow','touch'], actions=['늘리기','붙이기','후~ 불기','새로 만들기'];
const tr=s=>window.I18N?.t(s)||s;
$('back').onclick=()=>host?.closeBall ? host.closeBall('home') : history.back();
PixelIcons.apply($('back'),'home'); SlimeSound.button($('snd'));
$('steps').innerHTML=steps.map(k=>'<i>'+svg(k)+'</i>').join('');
const styles=['clear','glitter','pearls'];
const colors=[0xe9a1bb,0x91cfcc,0xf3d38a,0xbda7e1,0xf3eadb];
let stage=0, pull=0, fold=0, air=0, style='pearls', seed=Math.random(), selected=null;
let hold=false, live=true, last=0, raf=0, time=0, tilt=0, kick=0, popping=-1, tapAt=-Infinity;
const storageKey='slime-nanotape-shelf-v1';
let shelf=[];
try {const saved=JSON.parse(localStorage.getItem(storageKey)||'[]');if(Array.isArray(saved)) shelf=saved.filter(x=>x && styles.includes(x.style) && Number.isFinite(x.seed) && typeof x.id==='string');}catch{}
function shelfUI(){
  const tray=$('shelf'); tray.replaceChildren();
  for(const item of shelf){
    const b=document.createElement('button'), circle=document.createElement('i'); circle.className='orb';
    if(item.style!=='clear') circle.style.setProperty('--fill',item.style==='pearls'?'radial-gradient(circle at 65% 72%,#99cbd7 11%,transparent 15%),radial-gradient(circle at 42% 71%,#f4c498 14%,transparent 17%),linear-gradient(145deg,#fff,#e2c5dd)':'linear-gradient(135deg,#f8efbd,#def3f2,#dab7eb)');
    b.append(circle); b.setAttribute('aria-label',tr('테이프 풍선 말랑이')+' '+(tray.children.length+1)); b.classList.toggle('active',item.id===selected);
    b.onclick=()=>{resetTouches();style=item.style;seed=item.seed;selected=item.id;air=Number.isFinite(item.air)?clamp(item.air,.28,1):1;stage=3;placeFilling();updateUI();shelfUI();audio.gesture('release');};
    tray.append(b);
  }
}
function updateUI(){
  [...$('steps').children].forEach((el,i)=>el.className=i===stage?'current':i<stage?'done':'');
  $('act').innerHTML=svg(stage===3?'plus':steps[stage]); $('act').setAttribute('aria-label',tr(actions[stage]));
  styles.forEach(k=>{$(k).hidden=stage===3;$(k).setAttribute('aria-pressed',String(style===k));});
}
function fresh(){
  resetTouches();stage=0;pull=fold=air=0;style='pearls';seed=Math.random();selected=null;
  placeFilling();updateUI();shelfUI();
}
function finish(){
  stage=3;hold=false;$('act').classList.remove('hold');selected=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  shelf.push({id:selected,style,seed,air});try{localStorage.setItem(storageKey,JSON.stringify(shelf));}catch{}
  audio.gesture('stick');Hap.hit('MEDIUM');kick=.75;updateUI();shelfUI();$('shelf').lastElementChild?.scrollIntoView({block:'nearest',inline:'nearest'});
}
styles.forEach(k=>{const b=$(k);b.innerHTML=svg(k);b.setAttribute('aria-label',tr(b.getAttribute('aria-label')));b.onclick=()=>{style=k;placeFilling();audio.gesture('bond');Hap.hit();updateUI();};});

const clamp=T.MathUtils.clamp;
scene.add(new T.HemisphereLight(0xfff5ec,0xba9dc6,2));
const key=new T.DirectionalLight(0xfffaf0,2.5);key.position.set(-3,5,4);scene.add(key);
const rim=new T.DirectionalLight(0xb3ecff,2);rim.position.set(4,-1,2);scene.add(rim);
function mesh(parent,geometry,material){const m=new T.Mesh(geometry,material);parent.add(m);return m;}
function solid(color){return new T.MeshStandardMaterial({color,roughness:.25,metalness:.12});}
const work=new T.Group();scene.add(work);
const roll=new T.Group();work.add(roll);
const profile=[[.37,-.31],[.64,-.31],[.68,-.27],[.68,.27],[.64,.31],[.37,.31],[.37,-.31]];
const lathe=(pts,mat)=>mesh(roll,new T.LatheGeometry(pts.map(([r,h])=>new T.Vector2(r,h)),80),mat);
roll.rotation.set(1.02,-.10,-.42);roll.position.set(-.91,-.02,0);
const gelMat=solid(0xc6dfe1);gelMat.transparent=true;gelMat.opacity=.8;gelMat.side=T.DoubleSide;
lathe(profile,gelMat);
lathe([[.34,-.315],[.375,-.315],[.375,.315],[.34,.315],[.34,-.315]],solid(0xffebda));
for(let i=0;i<13;i++){const hoop=mesh(roll,new T.TorusGeometry(.386+i*.021,.004,5,84),solid(i%3===0?0xc9b6d3:0xf8f2e8));hoop.rotation.x=Math.PI/2;hoop.position.y=.307;}
const sheet=new T.PlaneGeometry(1,1,52,12);
const ribbonMaterial=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 st;varying vec3 N;void main(){st=uv;N=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;varying vec3 N;void main(){
    vec3 n=normalize(N);float edge=1.-smoothstep(0.,.034,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
    float sweep=n.y+.24*n.x+.08*sin(6.*st.x)-.21;
    float flash=exp(-pow(sweep/.086,2.)), glint=exp(-pow((sweep-.11)/.014,2.));
    vec3 film=.5+.5*cos(6.283*(vec3(.12,.45,.78)+n.x*.78+st.y*.23));
    vec3 col=mix(vec3(.69,.77,.85),film,.25);
    col=mix(col,vec3(1.,.98,.95),min(.96,flash*.65+glint*.7+edge));
    gl_FragColor=vec4(col,.31+edge*.35+flash*.25+glint*.13);
  }`});
const ribbon=mesh(work,sheet,ribbonMaterial);
const rails=[];
for(let j=0;j<2;j++){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(53*3),3));const line=new T.Line(g,new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.93}));work.add(line);rails.push(line);}
function shapeStrip(t){
  const pos=sheet.attributes.position;
  for(let j=0;j<=12;j++) for(let i=0;i<=52;i++){
    const u=i/52,v=j/12-.5, lift=Math.sin(u*Math.PI);
    const x=-.71+u*(1.63+.88*pull);
    const y=.29-.62*u+.37*lift+v*(.82-.23*pull)+.27*u*u+Math.sin(u*5+t*1.2)*u*.036;
    const z=.16+lift*(.69-.41*pull)+u*.38+v*(.32-.73*u)+v*v*.27;
    pos.setXYZ(j*53+i,x,y,z);
    if(j===0||j===12)rails[j===0?0:1].geometry.attributes.position.setXYZ(i,x,y,z);
  }
  pos.needsUpdate=true; sheet.computeVertexNormals();
  rails.forEach(l=>l.geometry.attributes.position.needsUpdate=true);
}
// 12/12 아스트라: 납작한 접착 테두리 안쪽만 두꺼워져 투명 주머니가 돼요.
const body=new T.Group();work.add(body);
const film=new T.ShaderMaterial({
  uniforms:{...filmUniforms(),uAir:{value:0},uFold:{value:1},uTear:{value:-1},uTearAt:{value:new T.Vector3(0,0,1)}},
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:membraneGLSL+`
    uniform float uAir,uFold; varying vec3 vN,vBase;
    void main(){
      vec3 p=position;
      float power=mix(.57,.81,uAir);
      vec3 q=sign(p)*pow(abs(p),vec3(power));
      float seam=exp(-90.*p.z*p.z);
      q.xy*=1.+.042*seam;
      vec3 n=normalize(sign(p)*pow(abs(p),vec3(2.-power)));
      // 12/12 아스트라: 접기 전에는 윗장을 들고, 눌러 붙인 만큼 접착선이 닫혀요.
      float hinge=smoothstep(-.60,.88,q.y), face=smoothstep(-.10,.36,p.z);
      float flap=(1.-uFold)*face;
      q.z+=flap*hinge*2.8;
      q.y-=flap*hinge*.32;
      n.y-=flap*.63*hinge; n=normalize(n);
      softFilm(q,n,p,1.);
      vec4 mv=modelViewMatrix*vec4(q,1.);
      vN=normalize(normalMatrix*n);vBase=p;
      gl_Position=projectionMatrix*mv;
    }`,
  fragmentShader:`
    uniform float uAir,uTear; uniform vec3 uTearAt;
    varying vec3 vN,vBase;
    float box(vec2 p,vec2 b,float blur){vec2 d=abs(p)-b;return 1.-smoothstep(-blur,blur,length(max(d,0.))+min(max(d.x,d.y),0.));}
    void main(){
      if(uTear>=0. && acos(clamp(dot(normalize(vBase),uTearAt),-1.,1.))<uTear)discard;
      vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;
      vec3 v=vec3(0.,0.,1.),r=reflect(-v,n);
      float fres=pow(1.-abs(n.z),1.75);
      float light=box(r.xy-vec2(-.43,.55+.07*r.x),vec2(.18,.043),.035)*smoothstep(-.24,.4,r.z)
                 +.74*box(r.xy-vec2(.74,.31),vec2(.025,.24),.029)*smoothstep(-.4,.3,r.z);
      float ribbon=exp(-pow((r.y+.47+.13*sin(r.x*3.))/.082,2.))*.66;
      vec3 rainbow=.5+.5*cos(6.283*(vec3(.04,.37,.7)+.59*n.x+.29*n.y+.73*fres));
      vec3 tint=mix(vec3(.75,.87,.94),rainbow,.29+.30*fres);
      float weld=1.-smoothstep(.024,.113,abs(vBase.z));
      vec3 col=mix(tint,vec3(.98,.88,.96),.22)+.22*ribbon;
      float caustic=exp(-pow((r.y+.68-.21*r.x*r.x)/.045,2.));
      col+=caustic*(vec3(.22,.14,.08)+.27*rainbow);
      col=mix(col,vec3(.50,.38,.60),fres*.52);
      col=mix(col,vec3(1.,.99,.96),min(1.,light+ribbon*.65+weld*.45));
      float a=.115+.08*(1.-uAir)+.54*fres+.81*light+.34*ribbon+.25*weld;
      gl_FragColor=vec4(col,min(.97,a));
    }`
});
const balloon=mesh(body,new T.SphereGeometry(1,96,64),film);balloon.renderOrder=5;
const fillRoot=new T.Group();body.add(fillRoot);
const beads=[], sparkle=[];
const beadGeo=new T.SphereGeometry(1,18,12), glitterGeo=new T.CircleGeometry(1,6);
const fillingDirection=new T.Vector3();
const beadMats=colors.map(c=>new T.MeshPhysicalMaterial({color:c,roughness:.18,metalness:.2,clearcoat:1}));
const foilMats=colors.map(c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));
for(let i=0;i<32;i++)beads.push(mesh(fillRoot,beadGeo,beadMats[i%5]));
for(let i=0;i<74;i++)sparkle.push(mesh(fillRoot,glitterGeo,foilMats[i%5]));
function placeFilling(){
  let bits=Math.floor(seed*0x7fffffff);
  function rand(){bits=(Math.imul(bits,1664525)+1013904223)>>>0;return bits/4294967296;}
  for(const [i,b] of [...beads,...sparkle].entries()){
    const pearl=i<beads.length;
    const x=(rand()*2-1)*.79, z=(rand()*2-1)*.37;
    const y=-Math.sqrt(Math.max(.04,1-x*x-z*z))*(.49+rand()*.38);
    b.userData.rest=new T.Vector3(x,y,z);b.position.copy(b.userData.rest);
    b.scale.setScalar(pearl ? .067+.043*rand() : .012+.027*rand());
    b.rotation.z=rand()*6.28;
    b.visible=pearl ? style==='pearls' : style==='glitter'||(style==='pearls' && i%5===0);
  }
}
const straw=new T.Group();work.add(straw);
const strawLen=1.35;
const barrel=mesh(straw,new T.CylinderGeometry(.062,.062,strawLen,28,1,true),solid(0xf8f1d8));barrel.material.side=T.DoubleSide;barrel.position.y=strawLen/2;
for(let i=0;i<7;i++){
  const pts=[];for(let j=0;j<=42;j++){const a=j/42*2*Math.PI;pts.push(new T.Vector3(.0625*Math.cos(a),.065+i*.18+j/42*.18,.0625*Math.sin(a)));}
  mesh(straw,new T.TubeGeometry(new T.CatmullRomCurve3(pts),42,.017,6,false),solid(0x89cdc1));
}
const lip=mesh(straw,new T.TorusGeometry(.054,.009,8,32),solid(0xf9eedb));lip.rotation.x=Math.PI/2;lip.position.y=strawLen;
straw.rotation.z=-.70;
const ray=new T.Raycaster(), ndc=new T.Vector2(), contacts=new Map(), axis=new T.Vector3(), quat=new T.Quaternion();
let pairSpan=0, pressSpeed=0, buttonStage=null;
function setRay(x,y){ndc.set(x/innerWidth*2-1,1-y/innerHeight*2);ray.setFromCamera(ndc,cam);}
function resetTouches(){contacts.clear();hold=false;popping=-1;tapAt=-Infinity;pressSpeed=0;buttonStage=null;kick=tilt=0;$('act').classList.remove('hold');film.uniforms.uTear.value=-1;
  for(const k of ['uFingerA','uFingerB','uPull'])film.uniforms[k].value.w=0;
  film.userData.speeds=[0,0,0];fillRoot.scale.setScalar(1);
}
const spacing=([a,b])=>Math.hypot(a.x-b.x,a.y-b.y);
function stageNext(){
  if(stage===0){pull=1;stage=1;fold=0;audio.gesture('peel',.78);Hap.hit('MEDIUM');}
  else if(stage===1){fold=1;stage=2;audio.gesture('stick',.85);Hap.hit('MEDIUM');}
  else return;
  hold=false;updateUI();
}
function advance(delta){
  if(stage===0){pull=clamp(pull+delta,0,1);audio.gesture('stretch',.5,delta*6);}
  if(stage===1){fold=clamp(fold+delta,0,1);audio.gesture('stick',.55,delta*5);}
}
// 12/12 아스트라: 끊어서 당겨도 늘린 길이가 남고, 두 손가락은 간격으로 당김을 정해요.
canvas.addEventListener('pointerdown',e=>{
  if(!live || popping>=0 || contacts.size===2)return;
  setRay(e.clientX,e.clientY);
  const hits=ray.intersectObjects(stage===0?[ribbon,...roll.children]:stage===2?[balloon,...straw.children]:[balloon],false);
  if(!hits.length)return;
  const t={x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,pressure:e.pressure||.5,force:.55,
    at:performance.now(),moved:0,dir:new T.Vector3(),straw:stage===2 && straw.children.includes(hits[0].object),stage};
  if(stage!==0)surfaceDirection(balloon,ray.ray,1,t.dir);
  contacts.set(e.pointerId,t);canvas.setPointerCapture?.(e.pointerId);
  if(contacts.size===2){const ps=[...contacts.values()];pairSpan=spacing(ps);ps.forEach(p=>p.paired=true);tapAt=-Infinity;}
  if(stage===0)audio.gesture('peel',t.pressure);
  if(stage===1)audio.gesture('stick',t.pressure);
  if(stage===2)hold=true;
  if(stage===3)audio.gesture('press',t.pressure,0,air);
  Hap.hit();
});
canvas.addEventListener('pointermove',e=>{
  const t=contacts.get(e.pointerId);if(!t)return;
  const dx=e.clientX-t.x,dy=e.clientY-t.y,n=performance.now(),speed=Math.hypot(dx,dy)/Math.max(8,n-(t.last||t.at));
  t.x=e.clientX;t.y=e.clientY;t.last=n;t.moved=Math.max(t.moved,Math.hypot(t.x-t.sx,t.y-t.sy));t.pressure=e.pressure||.5;
  if(t.stage!==stage)return;
  const wide=Math.min(innerWidth,innerHeight);
  if(stage===0){
    let amount=Math.abs(dx)/(.32*wide);
    if(contacts.size===2){const span=spacing([...contacts.values()]);amount=Math.max(0,span-pairSpan)/(.28*wide);pairSpan=span;}
    advance(amount);
  }else if(stage===1)advance(Math.hypot(dx,dy)/(.33*wide));
  else if(stage===3 && t.moved>3){
    pressSpeed=speed;tilt=clamp(tilt+dx/wide*2,-.28,.28);
    audio.gesture(contacts.size===2?'stretch':'rub',t.pressure,speed,air);
    if(speed>.18)Hap.hit('LIGHT',240);
  }
});
function end(e){
  const t=contacts.get(e.pointerId);if(!t)return; contacts.delete(e.pointerId);
  if(t.stage!==stage)return;
  if(stage===2){
    hold=contacts.size>0;
    if(e.type==='pointerup' && t.straw && t.moved>24 && air>=.28)finish();
    return;
  }
  if(e.type!=='pointerup')return;
  if(stage<2){if(stage===0 && pull>=.84 || stage===1 && (fold>=.72 || t.moved<7))stageNext();return;}
  if(!t.paired && t.moved<9 && performance.now()-t.at<260){
    if(performance.now()-tapAt<350){popping=0;film.uniforms.uTearAt.value.copy(t.dir);audio.gesture('pop',.85,.4,air);Hap.hit('MEDIUM');tapAt=-Infinity;return;}
    tapAt=performance.now();
  }
  kick=.75;audio.gesture('release',t.force,pressSpeed,air);Hap.hit();
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,end);
const act=$('act');
act.addEventListener('pointerdown',e=>{buttonStage=stage;if(stage===3)return;hold=true;act.classList.add('hold');act.setPointerCapture(e.pointerId);Hap.hit();if(!stage)audio.gesture('peel');});
act.addEventListener('click',e=>{if(stage===3){if(buttonStage===3 || buttonStage===null)fresh();}else if(stage<2)stageNext();else if(e.detail===0){air=Math.min(1,air+.22);audio.gesture('blow');}buttonStage=null;});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])act.addEventListener(ev,()=>{hold=false;act.classList.remove('hold');});

function resize(){
  const a=innerWidth/innerHeight, h=a>1 ? 2.07 : 1.97/a;
  cam.left=-h*a;cam.right=h*a;cam.top=h;cam.bottom=-h;cam.updateProjectionMatrix();
  gl.setSize(innerWidth,innerHeight,false);
}
function frame(now){
  raf=0;if(!live||document.hidden)return;
  const dt=Math.min(.04,(now-(last||now-16))/1000);last=now;time+=dt;
  if(hold){
    if(stage<2){advance(dt*.83);}
    else if(stage===2){air=Math.min(1,air+dt*.39);audio.gesture('blow',.45+air*.35,0,air);}
  }
  if(stage===2 && air>=1){finish();}
  roll.visible=ribbon.visible=stage===0;rails.forEach(l=>l.visible=stage===0);
  body.visible=stage>0;straw.visible=stage===2;
  if(!stage){roll.rotation.y=-.1+pull*.45;roll.position.x=-.91-.15*pull;shapeStrip(time);}
  else{
    const a=air, f=stage===1 ? fold : 1;
    const width=1.04+.40*a+.23*(1-f), height=.74+.62*a-.14*(1-f), depth=.15+.83*a;
    kick*=Math.exp(-dt*4);tilt*=Math.exp(-dt*2.6);pressSpeed*=Math.exp(-dt*5);
    const wob=kick*Math.sin(time*15)*.038;
    body.position.set(0,.10+(stage===3?.043*Math.sin(time*1.4):0),0);
    body.scale.set(width*(1+wob),height*(1-wob),depth);
    body.rotation.set(-.19-.20*(1-a),-.12+tilt,-.13+.17*(1-f)+tilt*.40);
    body.updateWorldMatrix(true,true);
    const ps=[...contacts.values()].filter(t=>t.stage===stage);
    for(const t of ps){setRay(t.x,t.y);surfaceDirection(balloon,ray.ray,1,t.dir);t.force=.35+t.pressure*.55+.25*Math.min(1,(now-t.at)/250);}
    let stretch=0;
    if(ps.length===2 && stage===3){
      axis.set(ps[0].x-ps[1].x,ps[1].y-ps[0].y,0).normalize().applyQuaternion(body.getWorldQuaternion(quat).invert());
      stretch=clamp((spacing(ps)/Math.max(12,pairSpan)-1)*.78,-.34,.65);
    }
    stepFilm(film,ps,ps.length===2?axis:null,stretch,dt);
    film.uniforms.uAir.value=a;film.uniforms.uFold.value=f;
    fillRoot.rotation.z=tilt*.55+wob;
    const pullField=film.uniforms.uPull.value, across=1/Math.sqrt(1+pullField.w);
    for(const pieces of [beads,sparkle])for(const b of pieces){
      if(!b.visible)continue;
      const r=b.userData.rest;
      fillingDirection.copy(r);
      for(const field of [film.uniforms.uFingerA.value,film.uniforms.uFingerB.value]){
        const dx=r.x-field.x,dy=r.y-field.y;
        const weight=Math.max(0,field.w)*Math.exp(-(dx*dx+dy*dy)*6);
        fillingDirection.x+=dx*weight*.48;fillingDirection.y+=dy*weight*.38;
        fillingDirection.z-=weight*.18;
      }
      fillingDirection.x+=.06*tilt;
      fillingDirection.y+=.035*kick*Math.sin(time*16+r.x*5);
      const along=fillingDirection.dot(pullField);
      fillingDirection.multiplyScalar(across).addScaledVector(pullField,along*(1+pullField.w-across));
      b.position.lerp(fillingDirection,1-Math.exp(-dt*14));
    }
    straw.position.copy(body.localToWorld(axis.set(.77,.64,0)));
    if(popping>=0){popping+=dt;film.uniforms.uTear.value=popping*17;fillRoot.scale.setScalar(Math.max(.01,1-popping*5));if(popping>.21){fillRoot.scale.setScalar(1);fresh();}}
  }
  gl.render(scene,cam);raf=requestAnimationFrame(frame);
}
function kickFrame(){if(live && !raf){last=0;raf=requestAnimationFrame(frame);}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){resetTouches();cancelAnimationFrame(raf);raf=0;}else kickFrame();});
function dispose(){
  if(!live)return;live=false;cancelAnimationFrame(raf);audio.close();contacts.clear();
  const objects=new Set();scene.traverse(o=>{if(o.geometry)objects.add(o.geometry);if(o.material)objects.add(o.material);});objects.forEach(o=>o.dispose());gl.dispose();
}
window.slimeDispose=dispose;addEventListener('pagehide',e=>{if(!e.persisted)dispose();});
addEventListener('resize',resize);resize();placeFilling();shelfUI();updateUI();kickFrame();
host?.slimeToyReady?.();
