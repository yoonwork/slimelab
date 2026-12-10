// Pixel effects use world coordinates. DOM flights are compositor transforms.
// Starting cells in the six-column, 48px effects atlas.
const YardFrame=Object.freeze({
  sun:0,cloud:1,rain:2,snow:3,wind:4,moon:5,mail:6,heart:7,awning:8,
  butterfly:10,flag:16,smoke:19,dust:23,umbrella:26,scarf:27,drop:28,
  flake:29,leaf:30,petal:31,sparkle:32,chip:33
});
function yardMotion(reduced,atlas){
  const effects=[], flights=new Set();
  let pausedAt=0,pausedTotal=0,drop=null,door=null;
  const now=()=>(pausedAt||performance.now())-pausedTotal;
  const enabled=()=>!reduced.matches&&!document.hidden;
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){pausedAt=performance.now();for(const a of flights)a.pause();}
    else{if(pausedAt)pausedTotal+=performance.now()-pausedAt;pausedAt=0;for(const a of flights)a.play();}
  });
  reduced.addEventListener('change',()=>{if(reduced.matches)for(const a of flights)a.cancel();});
  function sprite(g,frame,x,y,w,h){
    if(!atlas.naturalWidth)return;
    g.drawImage(atlas,frame%6*48,Math.floor(frame/6)*48,48,48,Math.round(x),Math.round(y),w,h);
  }
  function puff(x,y,large=false){if(enabled()){effects.push({x,y,start:now(),large});if(effects.length>12)effects.shift();}}
  function placed(p,wiggle){if(enabled()){drop={wiggle,key:p.slice(0,3).join(),start:now()};puff((p[1]+.5)*32,(p[2]+1)*32,true);}}
  const shook=new Map(); // 12/10 사용자 '아무 나무나 잘라도 흔들리게': 찍거나 흔든 꾸미기 나무가 밑동을 축으로 흔들흔들
  function shakeItem(p){if(enabled())shook.set(p.slice(0,3).join(),now());}
  function itemTransform(g,p){
    const sk=shook.get(p.slice(0,3).join());if(sk!==undefined){const t=(now()-sk)/420;if(t>=1)shook.delete(p.slice(0,3).join());else{const x=(p[1]+.5)*32,y=(p[2]+1)*32-3;g.translate(x,y);g.rotate(Math.sin(t*Math.PI*3)*(1-t)*.1);g.translate(-x,-y);}}
    if(!drop||drop.key!==p.slice(0,3).join()||!enabled())return;
    const t=Math.min(1,(now()-drop.start)/(drop.wiggle?680:390));
    if(t===1){drop=null;return;}
    const x=(p[1]+.5)*32,y=(p[2]+1)*32,k=Math.sin(Math.max(0,(t-.55)/.45)*Math.PI);
    g.translate(x,y-20*Math.max(0,1-t/.55)**2);if(drop.wiggle)g.rotate(Math.sin(t*Math.PI*2)*(1-t)*.32);g.scale(1+.16*k,1-.14*k);g.translate(-x,-y);
  }
  function dust(g){
    const time=now();for(let i=effects.length-1;i>=0;i--){
      const e=effects[i],t=(time-e.start)/420;if(t>=1){effects.splice(i,1);continue;}
      const size=e.large?34:19;
      g.save();g.globalAlpha*=1-t*.8;sprite(g,YardFrame.dust+Math.floor(t*3),e.x-size/2,e.y-size*.65-t*5,size,size*.7);g.restore();
    }
  }
  function animate(el,frames,options,done){
    if(!enabled()||!el.animate){done?.();return;}
    const a=el.animate(frames,options);flights.add(a);
    a.onfinish=a.oncancel=()=>{flights.delete(a);done?.();};
  }
  let blinkAt=0;
  function fly(src,x,y,target,delay=0){
    if(!target||target.hidden)return;
    if(!enabled()){ // 12/10 검토: '동작 줄이기'를 켠 폰은 날아가지 않고 가방·지갑만 살짝 깜빡해 받은 걸 알려요
      if(reduced.matches&&!document.hidden&&target.animate)setTimeout(()=>{const t=performance.now();if(t-blinkAt<300)return;blinkAt=t;try{target.animate([{opacity:1},{opacity:.35},{opacity:1}],{duration:360});}catch(e){}},delay);
      return;
    }
    const r=target.getBoundingClientRect(),dx=r.left+r.width/2-x,dy=r.top+r.height/2-y,C='translate(-50%,-50%) ';
    const el=document.createElement(src?'img':'i');if(src)el.src=src;
    el.className='yard-flight'+(src?'':' jel');el.style.left=x+'px';el.style.top=y+'px';document.body.append(el);
    // 12/10 사용자 '머리 위에 생기는 거 뭐니? 그냥 가방으로 들어가줘': 머리 위로 붕 뜨지 않고(위로 40→12), 끝까지 보이게 가방 속으로 쏙 + 가방이 통
    animate(el,[{transform:C+'scale(.7)',opacity:0},{offset:.1,transform:C+'translate(0,-6px) scale(1)',opacity:1},
      {offset:.5,transform:C+'translate('+dx*.42+'px,'+(dy*.42-12)+'px) scale(1)',opacity:1},
      {offset:.9,transform:C+'translate('+dx+'px,'+dy+'px) scale(.62)',opacity:1},
      {transform:C+'translate('+dx+'px,'+dy+'px) scale(.3)',opacity:0}],{duration:520,delay,easing:'cubic-bezier(.4,0,.8,1)',fill:'both'},()=>{el.remove();if(target.id==='bagBtn'||target.id==='purse')pop(target);});
  }
  function pop(el){animate(el,[{transform:'scale(.84)'},{transform:'scale(1.17)'},{transform:'scale(1)'}],{duration:300});}
  function openDoor(id,enter){if(!enabled())return enter();if(door)return;door={id,start:now()};const tick=()=>{
    if(now()-door.start<155)return requestAnimationFrame(tick);door=null;enter();
  };requestAnimationFrame(tick);}
  function building(g,b,im,x,y,w,h){
    const t=now()/1000;
    g.drawImage(im,x,y,w,h);
    // 11/25 사용자: 꽃수레 그림에 지붕이 이미 있어서 펄럭이는 지붕을 겹쳐 그리지 않아요
    if(reduced.matches)return;
    if(b.id==='house'){
      for(let i=0;i<3;i++){
        const u=(t*.53+i/3)%1,px=Math.round(x+w*.73+Math.sin(u*4+t)*3+u*8),py=Math.round(y-u*22);
        g.save();g.globalAlpha*=.76*(1-u);const size=8+u*9;
        sprite(g,YardFrame.smoke+Math.floor(u*4),px-size/2,py-size/2,size,size);g.restore();
      }
    }
    if(b.id==='cart'||b.id==='booth'){
      sprite(g,YardFrame.flag+Math.floor(t*5)%3,x+w*.84,y+h*.1-17,17,21);
    }
    if(door?.id===b.id){
      const u=Math.min(1,(now()-door.start)/155),dw=w*.13,dh=h*.23,dx=x+w*.5-dw/2,dy=y+h*.96-dh;
      g.fillStyle='#553c3e';g.fillRect(dx,dy,dw,dh);
      g.drawImage(im,im.width*.435,im.height*.73,im.width*.13,im.height*.23,dx,dy,Math.max(1,dw*Math.cos(u*Math.PI/2)),dh);
    }
  }
  const butterflies=new Map();
  function garden(g,season,spots,px,py){
    if(!enabled())return;dust(g);
    if(season==='winter')return;
    const t=now()/1000;
    for(const [i,[x,y]] of spots.entries()){
      if(Math.abs(px-x)>350||Math.abs(py-y)>350)continue;
      const near=Math.hypot(px-x,py-y)<44,last=butterflies.get(i);
      if(near&&last==null)butterflies.set(i,t);
      if(!near&&last!=null&&t-last>3)butterflies.delete(i);
      const u=last==null?0:Math.min(1,(t-last)/1.15);
      if(u===1)continue;
      const bx=Math.round(x+Math.sin(t*1.6+i)*9+u*55),by=Math.round(y+Math.cos(t*1.9)*5-u*42);
      sprite(g,YardFrame.butterfly+(i%2)*3+Math.floor(t*8)%3,bx-6,by-6,12,12);
    }
  }
  function weather(g,kind){
    sprite(g,YardFrame[kind]??YardFrame.sun,0,0,48,48);
  }
  return {sprite,weather,now,enabled,dust,puff,placed,shakeItem,itemTransform,fly,pop,building,openDoor,garden};
}
