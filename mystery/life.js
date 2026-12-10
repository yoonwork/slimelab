'use strict';
const LabLife = (() => {
  const $ = id => document.getElementById(id);
  const reduced = matchMedia('(prefers-reduced-motion:reduce)');
  const motions = new WeakMap();
  function animate(el, poses, duration) {
    motions.get(el)?.cancel();
    if (reduced.matches) return;
    const a = el.animate(poses.map(transform => ({transform})), {duration, easing:'ease-in-out'});
    motions.set(el,a);
    return a;
  }
  const neutral = 'translate(0,0)';
  function arrive() {
    animate($('guest'), ['translateX(-110%) rotate(-7deg)','translateX(-65%) translateY(-6%) rotate(5deg)','translateX(-30%) rotate(-4deg)',neutral], 650);
  }
  function depart() {
    const el = $('guest').firstElementChild;
    if (!el || reduced.matches) return;
    const copy = el.cloneNode();
    copy.className = 'walkingAway';
    const r = el.getBoundingClientRect();
    Object.assign(copy.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
    document.body.append(copy);
    const a = animate(copy,[neutral,'translate(-25%,-6%) rotate(5deg)','translate(-65%,0) rotate(-4deg)','translate(-150%,-4%)'],450);
    a.onfinish = () => copy.remove();
    a.oncancel = () => copy.remove();
  }
  function look(x) {
    const r = $('guest').getBoundingClientRect();
    const sign = x < r.left+r.width/2 ? -1 : 1;
    $('guest').style.setProperty('--lean',sign*8+'deg');
    $('guest').classList.add('watch');
  }
  let dialTimer;
  function dose(c,v,match,wild) {
    $('guest').classList.remove('watch');
    const poses = c===2 ? [neutral,'translateY(-5%) rotate(5deg)',neutral,'translateY(-4%) rotate(4deg)'] : [neutral];
    if (match) poses.push('translateY(-14%) rotate(-7deg)','scale(1.07,.95)','translateY(-7%) rotate(4deg)');
    poses.push(neutral);
    animate($('guest'),poses,c===2?1000:650);
    const dial = $('dial');
    dial.style.backgroundImage='url('+Paint.item(5,(c+v)%6)+')';
    dial.classList.remove('respond');
    void dial.offsetWidth;
    dial.classList.add('respond');
    clearTimeout(dialTimer);
    dialTimer=setTimeout(()=>dial.classList.remove('respond'),1200);
    if (wild) animate($('vessel'),[neutral,'rotate(-1.6deg)','rotate(1.8deg)','rotate(-1deg)',neutral],460);
  }
  function traits(duplicate) {
    return {size:duplicate ? .88+Math.random()*.22 : 1, freckles:duplicate ? Math.floor(Math.random()*6) : 0,
      expression:duplicate && Math.random()<.4 ? Math.floor(Math.random()*6) : null,
      shimmer:Math.floor(Math.random()*15)===0};
  }
  let grip, courier, dx=0, dy=0;
  function resetDesk() {
    grip=null; dx=dy=0;
    courier?.remove(); courier=null;
    $('hatch').classList.remove('embrace');
    const el=$('slime');
    el.style.translate=''; el.style.transformOrigin=''; el.classList.remove('pressed');
    motions.get(el)?.cancel();
  }
  function desk(texture, sound) {
    const el=$('slime');
    const poke=()=>{
      const t=texture();
      Paint.poke(t===2?7:t===4?2.8:4.6);
      sound(1,t);
      if(t===4) animate(el,[neutral,'rotate(3deg)','rotate(-3deg)','rotate(2deg)',neutral],230);
      if(t===3 && !reduced.matches) {
        const mist=document.createElement('i');
        mist.className='puff';
        mist.style.translate=el.style.translate;
        $('chamber').append(mist);
        setTimeout(()=>mist.remove(),650);
      }
    };
    el.onpointerdown=e=>{
      if(grip || e.button>0) return;
      grip={id:e.pointerId,x:e.clientX,y:e.clientY,dx,dy,rect:el.getBoundingClientRect()};
      try{el.setPointerCapture(e.pointerId)}catch{}
      motions.get(el)?.cancel();
      el.classList.add('pressed'); poke();
    };
    el.onpointermove=e=>{
      if(grip?.id!==e.pointerId)return;
      const r=grip.rect, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
      dx=grip.dx+clamp(e.clientX-grip.x,-r.left-r.width*.18,innerWidth-r.right+r.width*.18);
      dy=grip.dy+clamp(e.clientY-grip.y,-r.top+r.height*.1,innerHeight*.87-r.bottom);
      el.style.translate=dx+'px '+dy+'px';
      if (texture()===4 && Math.hypot(dx-(grip.rattleX??grip.dx),dy-(grip.rattleY??grip.dy))>24) {
        grip.rattleX=dx; grip.rattleY=dy;
        sound(1,4,.45); Paint.poke(2.4);
      }
    };
    el.onpointercancel=el.onpointerup=el.onlostpointercapture=e=>{
      if(grip?.id!==e.pointerId)return;
      grip=null; el.classList.remove('pressed'); Paint.poke(texture()===2 ? 7 : 3);
    };
    el.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();poke()}};
  }
  function play() {
    const guest=$('resultGuest').querySelector('img');
    if (!guest || grip) return;
    const r=guest.getBoundingClientRect(), b=$('slime').getBoundingClientRect();
    const x=(r.left+r.width/2-b.left-b.width/2)*.48;
    const y=(r.top+r.height/2-b.top-b.height/2)*.42;
    animate(guest,[neutral,'rotate(6deg)','translateY(-8%) rotate(-6deg)',neutral],1000);
    animate($('slime'),[neutral,'scale(1.08,.91)','translate('+x+'px,'+y+'px) rotate(-6deg) scale(.86)',neutral],1000);
  }
  function hug(portraitSlime) {
    const guest=$('resultGuest').querySelector('img'), el=$('slime');
    if(!guest || reduced.matches)return 0;
    motions.get(guest)?.cancel();
    motions.get(el)?.cancel();
    el.style.transformOrigin='50% 65%';
    const r=guest.getBoundingClientRect(), b=el.getBoundingClientRect();
    courier=document.createElement('div');
    courier.className='courier';
    Object.assign(courier.style,{left:r.x+'px',top:r.y+'px',width:r.width+'px',height:r.height+'px'});
    const paws=guest.cloneNode();
    paws.className='arms';
    courier.append(guest.cloneNode(),portraitSlime(),paws);
    document.body.append(courier);
    const x=r.left+r.width*.5-b.left-b.width*.5, y=r.top+r.height*.71-b.top-b.height*.65;
    const scale=Math.min(r.width*.58/b.width,r.height*.55/b.height);
    const pose='translate('+x+'px,'+y+'px) scale('+scale+')';
    const flight=animate(el,[neutral,pose],340);
    flight.effect.updateTiming({fill:'forwards'});
    $('hatch').classList.add('embrace');
    courier.animate([{transform:neutral,offset:0},{transform:'rotate(-5deg) scale(1.04,.96)',offset:.48},
      {transform:neutral,offset:.72},{transform:'translate(-110vw,-4%) rotate(-4deg)'}],
      {duration:1200,easing:'ease-in-out',fill:'forwards'});
    return 1200;
  }
  return {arrive,depart,look,dose,traits,desk,resetDesk,play,hug};
})();
