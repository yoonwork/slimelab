import {unlock,crackle,silencePending} from './waxcrack-sound.js';
import {R,colors,rgb,pathOf,makeArt,backdrop,traceArm,shadeSkin,makeChip,drawLoose} from './waxcrack-tray-art.js';

const TAU=2*Math.PI;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
function area(poly){
  return Math.abs(poly.reduce((v,a,i)=>{const b=poly[(i+1)%poly.length];return v+a.x*b.y-a.y*b.x;},0))*.5;
}
function contains(poly,p){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
}
function plate(poly){
  let crossSum=0,x=0,y=0;
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],cross=a.x*b.y-a.y*b.x;
    crossSum+=cross;x+=(a.x+b.x)*cross;y+=(a.y+b.y)*cross;
  }
  const center={x:x/(3*crossSum),y:y/(3*crossSum)};
  // A strongly bent fracture can leave a crescent with its centroid outside.
  if(!contains(poly,center)){
    const lo=poly.reduce((a,b)=>a.x<b.x?a:b),hi=poly.reduce((a,b)=>a.x>b.x?a:b);
    const top=Math.min(...poly.map(p=>p.y)),bottom=Math.max(...poly.map(p=>p.y));
    for(let i=0;i<96;i++){
      const p={x:lo.x+Math.random()*(hi.x-lo.x),y:top+Math.random()*(bottom-top)};
      if(contains(poly,p)){Object.assign(center,p);break;}
    }
  }
  return {poly,center,path:pathOf(poly),area:Math.abs(crossSum)*.5,style:Math.random(),
    readyArea:1300+Math.random()**1.25*2440,cut:null,loose:false};
}
function hitEdge(poly,from,dx,dy){
  let first=null;
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],ex=b.x-a.x,ey=b.y-a.y,den=dx*ey-dy*ex;
    if(Math.abs(den)<1e-7)continue;
    const ax=a.x-from.x,ay=a.y-from.y,t=(ax*ey-ay*ex)/den,u=(ax*dy-ay*dx)/den;
    if(t<=1e-5||u<0||u>1||(first&&t>=first.t))continue;
    first={i,t,p:{x:from.x+t*dx,y:from.y+t*dy}};
  }
  return first;
}
// Walk each crack tip until it meets an existing cut or the lip of the dish.
function arm(poly,start,heading){
  const points=[start],base=heading;let len=0;
  for(let k=0;k<50;k++){
    const from=points[points.length-1],dx=Math.cos(heading),dy=Math.sin(heading);
    const hit=hitEdge(poly,from,dx,dy);if(!hit)return null;
    const step=12+Math.random()*30;
    if(hit.t<step+5){points.push(hit.p);return {points,edge:hit.i,len:len+hit.t};}
    points.push({x:from.x+dx*step,y:from.y+dy*step});len+=step;
    heading=base+(heading-base)*.47+(Math.random()-.5)*.58;
  }
  return null;
}
function side(poly,a,b){
  const points=a.points.slice();
  for(let i=(a.edge+1)%poly.length;i!==(b.edge+1)%poly.length;i=(i+1)%poly.length)points.push(poly[i]);
  return points.concat(b.points.slice(1).reverse());
}
function split(piece,press){
  const p=piece.poly,c=piece.center;
  for(let i=0;i<9;i++){
    const aim=contains(p,press)?press:c;
    const origin=lerp(aim,c,i===0?.006:Math.min(.88,.20+i*.10));
    if(!contains(p,origin))continue;
    const theta=Math.random()*TAU;
    const a=arm(p,origin,theta),b=arm(p,origin,theta+Math.PI+(Math.random()-.5)*.82);
    if(!a||!b||a.edge===b.edge)continue;
    const parts=[side(p,a,b),side(p,b,a)],min=Math.min(...parts.map(area));
    if(min<Math.max(115,piece.area*.085))continue;
    return {arms:[a,b],parts,reach:0,end:Math.max(a.len,b.len),speed:650+Math.random()*290,press};
  }
  return null;
}
export function createTray(canvas,palette){
  const ctx=canvas.getContext('2d',{alpha:false});
  let pieces=[],loose=[],tendrils=[],art,table,selected=0,active=false,frame=0,last=0;
  let W=0,H=0,unit=1,cx=0,cy=0,coat,coatDirty=true,pour=1,audioDelay=0,flowTime=0;
  let quality=1.8,slowFrames=0;
  const fingers=new Map();
  const swatches=colors.map(([name,c],i)=>{
    const b=document.createElement('button');b.className='swatch';b.setAttribute('aria-label',name+' 왁스');
    b.style.setProperty('--wax',rgb(c));b.innerHTML='<span class="tray-dot" aria-hidden="true"></span>';
    b.onclick=()=>{if(i!==selected){selected=i;recolor();wake();}};
    palette.append(b);return b;
  });
  function recolor(){
    art=makeArt(colors[selected][1]);
    swatches.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)));
    for(const p of loose)p.sprite=makeChip(p,art);
    coatDirty=true;
  }
  function reset(animate=true){
    silencePending();releaseAll();
    pieces=[plate(Array.from({length:152},(_,i)=>({x:R*Math.cos(TAU*i/152),y:R*Math.sin(TAU*i/152)})))];
    loose=[];tendrils=[];pour=animate?0:1;audioDelay=flowTime=0;recolor();wake();
  }
  function resize(schedule=true){
    const {width,height}=canvas.getBoundingClientRect();if(!width||!height)return;
    const dpr=Math.min(quality,window.devicePixelRatio||1,Math.sqrt(1750000/(width*height)));
    W=Math.round(width*dpr);H=Math.round(height*dpr);canvas.width=W;canvas.height=H;
    cx=W*.5;cy=H*.51;unit=Math.min(W*.465/266,H*(height<520?.30:.34)/266);
    table=backdrop(W,H,cx,cy,unit);if(schedule)wake();
  }
  function refreshCoat(){
    // All stationary wax is drawn once between breaks; unbroken regions are
    // exactly continuous until a growing crack reaches their common boundary.
    coat??=document.createElement('canvas');
    const res=800;if(coat.width!==res){coat.width=coat.height=res;}
    const g=coat.getContext('2d');
    g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,res,res);
    g.setTransform(res/(2*R),0,0,res/(2*R),res/2,res/2);
    if(!loose.length)g.drawImage(art.wax,-R,-R,R*2,R*2);
    for(const p of pieces){
      if(loose.length){
        g.save();g.clip(p.path);g.drawImage(art.wax,-R,-R,R*2,R*2);g.restore();
      }
      if(pieces.length>1||loose.length){
        g.save();g.translate(-.55,-.65);g.lineWidth=2;g.strokeStyle='#fff2eade';g.stroke(p.path);g.restore();
        g.strokeStyle='#9e2b4d';g.lineJoin='round';g.lineWidth=1.55;g.stroke(p.path);
      }
    }
    coatDirty=false;
  }
  function detach(p,press){
    p.loose=true;p.sprite=makeChip(p,art);
    const d=dist(p.center,press)||1,impulse=18+Math.random()*27;
    p.x=p.center.x;p.y=p.center.y;
    p.vx=(p.x-press.x)/d*impulse;p.vy=(p.y-press.y)/d*impulse;
    p.angle=0;p.spin=(Math.random()-.5)*2.5;p.tilt=0;p.depth=0;p.size=1;
    p.restTilt=(Math.random()-.50)*1.65;p.restDepth=.08+Math.random()**1.4*.64;
    p.radius=Math.max(...p.poly.map(v=>dist(v,p.center)));p.spacing=Math.sqrt(p.area)*.40;flowTime=.7;
    loose.push(p);
  }
  function advanceCuts(dt){
    let moving=false;
    for(let i=pieces.length-1;i>=0;i--){
      const p=pieces[i],cut=p.cut;if(!cut)continue;
      moving=true;cut.reach+=dt*cut.speed;
      if(cut.reach<cut.end)continue;
      const children=cut.parts.map(plate);
      pieces.splice(i,1);
      for(const child of children){
        if(child.area<=child.readyArea)detach(child,cut.press);
        else pieces.push(child);
      }
      coatDirty=true;
    }
    return moving;
  }
  function press(f){
    const radius=48+Math.min(510,f.age*73+f.travel*.13);
    const candidates=pieces.filter(p=>!p.cut).map(p=>({p,d:contains(p.poly,f)?0:dist(p.center,f)}))
      .filter(v=>v.d<=radius).sort((a,b)=>a.d-b.d);
    let starts=0;
    for(const {p} of candidates){
      const cut=split(p,f);if(!cut)continue;
      cut.press={x:f.x,y:f.y};p.cut=cut;starts++;
      if(starts>=1+Math.min(5,Math.floor(f.age*1.8)))break;
    }
    if(starts&&audioDelay<=0){crackle(starts,0);audioDelay=.13;}
  }
  function stir(f,dx,dy){
    const length=Math.hypot(dx,dy);if(length<.1)return;
    const reach=pieces.length?66:79,variance=reach*reach;
    let swept=0;
    for(const p of loose){
      const x=p.x-f.x,y=p.y-f.y,r2=x*x+y*y;
      if(r2>variance*5)continue;
      // A local incompressible flow carries flakes along with the fingertip
      // and brings milk back around the flanks of the stroke.
      const weight=Math.exp(-r2/variance),curl=2*(dx*y-dy*x)/variance;
      p.vx=clamp(p.vx+(dx-y*curl)*weight*3.3,-180,180);
      p.vy=clamp(p.vy+(dy+x*curl)*weight*3.3,-180,180);
      p.spin=clamp(p.spin+weight*(x*dy-y*dx)*.0048,-4.2,4.2);
      p.depth=Math.min(.91,p.depth+weight*length*.009);
      if(weight>.55)swept++;
    }
    if(swept>=2&&length>2&&audioDelay<=0){crackle(0,1);audioDelay=.23;}
    if(loose.length&&length>1){
      tendrils.push({x:f.x,y:f.y,dx,dy,life:1});
      if(tendrils.length>32)tendrils.shift();
    }
  }
  function float(dt){
    let moving=false;
    // A short-range pressure prevents a heap at the glass while allowing
    // partly submerged pieces to pass under one another.
    flowTime=fingers.size?.7:Math.max(0,flowTime-dt);
    if(flowTime>0){
      for(let i=0;i<loose.length;i++)for(let j=i+1;j<loose.length;j++){
        const a=loose[i],b=loose[j],dx=b.x-a.x,dy=b.y-a.y;
        const spread=a.spacing+b.spacing;
        const r2=dx*dx+dy*dy;if(r2>=spread*spread||r2<.0001)continue;
        const d=Math.sqrt(r2),push=(spread-d)*12*dt/d;
        a.vx-=dx*push;a.vy-=dy*push;b.vx+=dx*push;b.vy+=dy*push;
      }
    }
    for(const p of loose){
      let depth=p.restDepth,tilt=p.restTilt;
      for(const f of fingers.values()){
        const k=Math.max(0,1-dist(p,f)/65);
        depth+=k*.58;tilt+=k*.52;
      }
      const f=1-Math.exp(-7*dt),target=Math.min(.96,depth);
      p.depth+=(target-p.depth)*f;p.tilt+=(tilt-p.tilt)*f;
      p.size=1-.20*p.depth;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;
      const radius=Math.hypot(p.x,p.y),limit=Math.max(0,R-p.radius*p.size*.88);
      if(radius>limit){p.x*=limit/radius;p.y*=limit/radius;}
      const damp=Math.exp(-5.3*dt);p.vx*=damp;p.vy*=damp;p.spin*=damp;
      if(Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.spin)>.28||Math.abs(p.depth-target)+Math.abs(p.tilt-tilt)>.003)moving=true;
    }
    return moving;
  }
  function render(){
    if(coatDirty)refreshCoat();
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(table,0,0);
    ctx.setTransform(unit,0,0,unit*.965,cx,cy);
    ctx.save();ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.clip();
    ctx.drawImage(art.milk,-R,-R,R*2,R*2);
    for(const t of tendrils){
      ctx.beginPath();ctx.moveTo(t.x-2.8*t.dx,t.y-2.8*t.dy);
      ctx.quadraticCurveTo(t.x-t.dx-t.dy*.35,t.y-t.dy+t.dx*.35,t.x,t.y);
      ctx.lineCap='round';ctx.lineWidth=1.5+4*t.life;ctx.strokeStyle='rgba(255,250,245,'+(.21*t.life)+')';ctx.stroke();
    }
    if(pieces.length){
      ctx.save();
      if(pour<1){
        ctx.beginPath();ctx.arc(-12*(1-pour),-8*(1-pour),(R+19)*Math.sqrt(pour),0,TAU);ctx.clip();
      }
      ctx.drawImage(coat,-R,-R,R*2,R*2);ctx.restore();
      ctx.strokeStyle='#982747';ctx.lineWidth=1.9;ctx.lineCap='round';ctx.lineJoin='round';
      for(const p of pieces)if(p.cut)for(const a of p.cut.arms)traceArm(ctx,a.points,p.cut.reach);
    }
    for(let layer=3;layer>=0;layer--){
      for(const p of loose)if(Math.floor(p.depth*4)===layer)drawLoose(ctx,p);
    }
    for(const f of fingers.values())shadeSkin(ctx,f.x,f.y,Math.min(1,.4+f.age*2));
    ctx.restore();
  }
  function draw(t){
    frame=0;if(!active||!table)return;
    const elapsed=t-last,dt=clamp(elapsed/1000,0,.045);last=t;audioDelay-=dt;
    slowFrames=fingers.size&&elapsed>24?slowFrames+1:Math.max(0,slowFrames-1);
    if(slowFrames>=12&&quality>1){
      quality=Math.max(1,Math.min(quality,window.devicePixelRatio||1)-.25);slowFrames=0;resize(false);
    }
    pour=Math.min(1,pour+dt*1.55);
    for(const f of fingers.values()){
      f.age+=dt;f.next-=dt;
      if(f.next<=0&&pour>=1){press(f);f.next=.16;}
    }
    const cracking=advanceCuts(dt),drifting=float(dt);
    for(const t of tendrils)t.life-=dt*1.18;
    tendrils=tendrils.filter(t=>t.life>0);
    render();
    if(fingers.size||cracking||drifting||tendrils.length||pour<1)frame=requestAnimationFrame(draw);
  }
  function wake(){if(active&&!frame){last=performance.now();frame=requestAnimationFrame(draw);}}
  function loc(e){
    const r=canvas.getBoundingClientRect();
    return {x:((e.clientX-r.left)*W/r.width-cx)/unit,y:((e.clientY-r.top)*H/r.height-cy)/(unit*.965)};
  }
  function release(id){fingers.delete(id);try{if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);}catch{}wake();}
  function releaseAll(){for(const id of [...fingers.keys()])release(id);}
  canvas.addEventListener('pointerdown',e=>{
    if(!active||e.button!==0||pour<1)return;
    const p=loc(e);if(Math.hypot(p.x,p.y)>=R)return;
    unlock();e.preventDefault();
    const f={...p,age:0,next:.19,travel:0};fingers.set(e.pointerId,f);
    try{canvas.setPointerCapture(e.pointerId);}catch{}
    for(const chip of loose)chip.restDepth=Math.min(.82,chip.restDepth+.15*Math.max(0,1-dist(chip,p)/58));
    press(f);wake();
  });
  canvas.addEventListener('pointermove',e=>{
    const f=fingers.get(e.pointerId);if(!f)return;
    const p=loc(e),r=Math.hypot(p.x,p.y);
    if(r>R){p.x*=R/r;p.y*=R/r;}
    const dx=p.x-f.x,dy=p.y-f.y;f.travel+=Math.hypot(dx,dy);Object.assign(f,p);
    stir(f,dx,dy);wake();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    window.addEventListener(type,e=>{if(fingers.has(e.pointerId))release(e.pointerId);});
  window.addEventListener('blur',releaseAll);
  canvas.addEventListener('keydown',e=>{
    if(!active||![' ','Enter'].includes(e.key)||pour<1)return;
    e.preventDefault();unlock();
    const f={x:0,y:0,age:8,travel:0};
    if(pieces.length)press(f);else stir(f,16,-12);
    wake();
  });
  new ResizeObserver(()=>{if(active)resize();}).observe(canvas);
  return {reset,enable(on){
    active=on;
    if(on){resize();if(!pieces.length&&!art)reset(false);wake();}
    else{releaseAll();cancelAnimationFrame(frame);frame=0;}
  }};
}
