// Imprints live in material coordinates, so turning the toy also turns its grooves.
function createCrunchDents(T,ball,camera,canvas){
  const marks=[],delta=new T.Vector3(),nearest=new T.Vector3(),side=new T.Vector3();
  // Plastic displacement lives on a small material-space lattice. A thousand
  // completed gestures cost exactly as much to render as the first one.
  const size=11,half=(size-1)/2,field=new Float32Array(size**3*3);
  const centre=new T.Vector3();
  const change=new T.Vector3(),target=new T.Vector3(),displacement=new T.Vector3(),viewPoint=new T.Vector3();
  const toView=new T.Matrix3(),fromView=new T.Matrix3(),rotation=new T.Matrix4();
  let shaped=false,materialRadius=1,minX=0,maxX=0,minY=0,maxY=0;

  function frame(matrix,radius=1,padding=.15){
    materialRadius=radius;
    toView.setFromMatrix4(rotation.makeRotationFromQuaternion(ball.quaternion));
    if(matrix)toView.multiply(matrix);
    fromView.copy(toView).invert();
    const w=(camera.right-camera.left)/camera.zoom,h=(camera.top-camera.bottom)/camera.zoom;
    const cx=camera.position.x+(camera.left+camera.right)/2-ball.position.x;
    const cy=camera.position.y+(camera.top+camera.bottom)/2-ball.position.y;
    minX=cx-w/2+padding;maxX=cx+w/2-padding;
    minY=cy-h/2+padding;maxY=cy+h/2-padding;
  }
  function patch(origin){
    const weights=new Float32Array(size**3),step=materialRadius*1.35/half;
    let i=0;
    for(let z=-half;z<=half;z++)for(let y=-half;y<=half;y++)for(let x=-half;x<=half;x++){
      const d=Math.hypot(x*step-origin.x,y*step-origin.y,z*step-origin.z)/materialRadius;
      {const q=Math.max(0,d-.26)/.3;weights[i++]=q>2.6?0:Math.exp(-q*q);} /* 12/19 종 모양: 원뿔 X, 반죽처럼 둥근 줄기 */
    }
    return weights;
  }
  function pullAt(p,out){
    const scale=half/(1.35*materialRadius);
    const x=T.MathUtils.clamp(half+p.x*scale,0,size-1),ix=Math.min(size-2,Math.floor(x));
    const y=T.MathUtils.clamp(half+p.y*scale,0,size-1),iy=Math.min(size-2,Math.floor(y));
    const z=T.MathUtils.clamp(half+p.z*scale,0,size-1),iz=Math.min(size-2,Math.floor(z));
    displacement.set(0,0,0);
    for(let k=0;k<2;k++)for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const w=(i?x-ix:1-x+ix)*(j?y-iy:1-y+iy)*(k?z-iz:1-z+iz);
      const base=3*(ix+i+size*(iy+j+size*(iz+k)));
      displacement.x+=w*field[base];displacement.y+=w*field[base+1];displacement.z+=w*field[base+2];
    }
    // Bound the assembled shape, including pulls made on opposite sides.
    displacement.add(p).sub(centre).clampLength(0,3.6*materialRadius).add(centre) /* 12/19 사용자 사진: 여러 번 당기면 화면 꽉 찬 네모가 됨 → 한도 줄임 */.sub(p).applyMatrix3(toView);
    viewPoint.copy(p).applyMatrix3(toView);
    const sidePad=.7*materialRadius; /* 12/19 사용자 "옆으로 막힌 기분" → 옆은 화면 밖까지 나가게 */
    const sx=edgeFactor(displacement.x,viewPoint.x,minX-sidePad,maxX+sidePad);
    const sy=edgeFactor(displacement.y,viewPoint.y,minY,maxY);
    out.add(displacement.multiplyScalar(Math.min(sx,sy)).applyMatrix3(fromView));
  }
  function edgeFactor(delta,pos,low,high){
    if(!delta)return 1;
    const room=Math.max(0,delta>0?high-pos:pos-low),length=Math.abs(delta);
    if(length<=.85*room)return 1;
    // Ease into the edge instead of cutting a flat face into the lobe.
    return room*(1-.35*Math.exp(-((length-.85*room)/Math.max(.0001,.15*room))))/length;
  }
  const radius=.22,reach=.62; /* 12/19 사용자: 깊게 눌리되 크게는 X */ /* 12/19 틱톡처럼 손가락 크게 */
  const smooth=t=>t*t*(3-2*t);
  function segment(a,b){
    const axis=b.clone().sub(a);
    return {a,b,axis,inv:1/Math.max(.000001,axis.lengthSq())};
  }
  function begin(point,front,pressure,now,e){
    if(marks.filter(m=>!m.retiring).length>=30){ /* 12/19 사용자 '눌린 건 왜 돌아오나요' → 자국은 그대로 남고, 30개 넘을 때만 가장 오래된 것부터 */
      const oldest=marks.find(m=>m.releaseTime!=null&&!m.retiring);
      if(oldest){
        const previous=marks.findIndex(m=>m.retiring);
        if(previous>=0)marks.splice(previous,1);
        oldest.retiring=true;oldest.releaseTime=now;oldest.releaseDepth=oldest.depth;
      }
    }
    const p=point.clone(),depth=.74+.20*pressure;
    const mark={front:front.clone(),path:[segment(p,p)],min:p.clone(),max:p.clone(),
      origin:p,startX:e.clientX,startY:e.clientY,depth,born:now,pressure,releaseTime:null,retiring:false};
    marks.push(mark);return mark;
  }
  // 12/23 사용자 "비즈 늘렸다가 줄이면 안 줄여져요": 늘어난 살을 잡고 안으로 밀면 반대편을 뽑지 않고 그 살이 되돌아가요.
  function stretchedAt(p,out){
    const scale=half/(1.35*materialRadius),at=v=>Math.round(T.MathUtils.clamp(half+v*scale,0,size-1));
    return out.fromArray(field,3*(at(p.x)+size*(at(p.y)+size*at(p.z))));
  }
  const heldPull=new T.Vector3(),heldMove=new T.Vector3();
  function returning(m,e){
    if(m.pull)return Boolean(m.pull.back);
    if(!shaped)return false;
    const dx=e.clientX-m.startX,dy=e.clientY-m.startY;
    if(Math.hypot(dx,dy)<4)return false;
    const length=stretchedAt(m.origin,heldPull).length();
    if(length<.16*materialRadius)return false;
    heldPull.applyMatrix3(toView);heldPull.z=0;heldMove.set(dx,-dy,0);
    return heldPull.lengthSq()>1e-6&&heldPull.normalize().dot(heldMove.normalize())<-.35;
  }
  function beginReturn(m){
    const along=stretchedAt(m.origin,new T.Vector3()),length=along.length(),weights=new Float32Array(size**3);
    along.divideScalar(length);
    for(let i=0;i<weights.length;i++){
      const amount=displacement.fromArray(field,3*i).length();
      weights[i]=amount?T.MathUtils.smoothstep(displacement.dot(along)/amount,0,.4):0;
    }
    return {along,length,weights,done:0};
  }
  // The contact patch stays attached to the same material even outside the silhouette.
  function drag(m,e,diameter){
    const dx=e.clientX-m.startX,dy=e.clientY-m.startY,distance=Math.hypot(dx,dy);
    if(!m.pull&&distance<18)return false;
    const unit=(camera.top-camera.bottom)/(canvas.clientHeight*camera.zoom);
    if(!m.pull){
      /* 12/19 (Claude 직접) 앞면을 옆으로 끌면 몸 위로 접혀 구겨져요 → 끄는 쪽 가장자리 살을 잡아 뽑아내요 */
      const back=returning(m,e)?beginReturn(m):null;
      const r0=m.origin.length()||materialRadius;
      const pullDir=new T.Vector3(dx,-dy,0).normalize().applyMatrix3(fromView);
      const at=m.origin.clone().normalize().multiplyScalar(.45).add(pullDir).normalize().multiplyScalar(r0);
      m.pull={back,weights:back?null:patch(at),last:new T.Vector3(),time:m.born};m.pulled=true;m.depth=0;
    }
    const g=m.pull;
    target.set(dx*unit,-dy*unit,0).clampLength(0,diameter*2.6)
      .multiplyScalar(T.MathUtils.smoothstep(distance,18,34)).applyMatrix3(fromView);
    change.subVectors(target,g.last);
    const now=performance.now(),speed=change.length()/materialRadius*1000/Math.max(8,now-g.time);
    g.time=now;g.last.copy(target);
    if(change.lengthSq()<1e-10)return true;
    if(g.back){
      const b=g.back,done=T.MathUtils.clamp(-1.08*target.dot(b.along)/b.length,0,.995),keep=(1-done)/(1-b.done);
      b.done=done;centre.set(0,0,0);
      for(let i=0;i<b.weights.length;i++){
        displacement.fromArray(field,3*i).multiplyScalar(1-b.weights[i]*(1-keep)).toArray(field,3*i);
        centre.add(displacement);
      }
      centre.multiplyScalar(1/b.weights.length).clampLength(0,.45*materialRadius);
      crunchAudio.stretch(speed);
      return true;
    }
    centre.set(0,0,0);
    for(let i=0;i<g.weights.length;i++){
      const weight=g.weights[i];
      displacement.fromArray(field,3*i).addScaledVector(change,weight)
        .clampLength(0,3.4*materialRadius).toArray(field,3*i);
      centre.add(displacement);
    }
    centre.multiplyScalar(1/g.weights.length).clampLength(0,.45*materialRadius);
    shaped=true;crunchAudio.stretch(speed);
    return true;
  }
  function trace(m,p){
    const path=m.path,last=path[path.length-1];
    if(last.b.distanceToSquared(p)<.0004)return;
    const end=p.clone();
    if(last.a.distanceToSquared(last.b)<.0064)path[path.length-1]=segment(last.a,end);
    else path.push(segment(last.b,end));
    m.min.min(end);m.max.max(end);
    // Simplify the straightest adjacent pair first, keeping both ends of the stroke.
    if(path.length>24){
      let cost=Infinity,index=0;
      for(let i=0;i<path.length-1;i++){
        const a=path[i],b=path[i+1];
        const error=a.axis.length()+b.axis.length()-a.a.distanceTo(b.b);
        if(error<cost){cost=error;index=i;}
      }
      path.splice(index,2,segment(path[index].a,path[index+1].b));
    }
  }
  function release(m,now){
    m.releaseTime=now;m.releaseDepth=m.depth;
    if(m.pull){
      if(m.pull.back&&!marks.some(mark=>mark!==m&&mark.pull)){
        // 거의 다 되돌아왔으면 남은 자투리까지 없애서 처음 모양으로
        let most=0;for(let i=0;i<field.length;i++)most=Math.max(most,Math.abs(field[i]));
        if(most<.04*materialRadius){field.fill(0);centre.set(0,0,0);shaped=false;}
      }
      m.pull=null;if(!marks.some(mark=>mark.pull))crunchAudio.endStretch();}
  }
  function advance(now){
    let moving=false;
    for(let i=marks.length-1;i>=0;i--){
      const m=marks[i];
      if(m.pulled){m.depth=0;continue;}
      if(m.releaseTime==null){
        const t=Math.min(1,Math.max(0,(now-m.born)/240));
        m.depth=.74+.20*m.pressure+.12*smooth(t);
        moving ||= t<1;
      }else{
        if(!m.retiring)continue; /* 뗀 자국은 그대로 */
        const t=Math.max(0,(now-m.releaseTime)/600);
        if(t>=1){marks.splice(i,1);continue;}
        m.depth=m.releaseDepth*(1-smooth(t));moving=true;
      }
    }
    return moving;
  }
  // Blend overlapping strokes by their deepest impression. Repeated rubbing
  // therefore cannot punch through the shell or add bumps along a drag.
  function sample(p,out){
    let deepest=0;out.set(0,0,0);
    for(const m of marks){
      if(p.x<m.min.x-reach||p.x>m.max.x+reach||p.y<m.min.y-reach||p.y>m.max.y+reach||
         p.z<m.min.z-reach||p.z>m.max.z+reach)continue;
      for(const s of m.path){
        delta.subVectors(p,s.a);
        const t=Math.min(1,Math.max(0,delta.dot(s.axis)*s.inv));
        nearest.copy(delta).addScaledVector(s.axis,-t);
        const z=nearest.dot(m.front);
        side.copy(nearest).addScaledVector(m.front,-z);
        const r2=side.lengthSq()/(radius*radius)+z*z/(reach*reach);
        if(r2>=1)continue;
        const weight=m.depth*(1-smooth(r2));
        if(weight<=deepest)continue;
        deepest=weight;
        out.copy(m.front).multiplyScalar(-.48*weight).addScaledVector(side,.14*weight); /* 12/19 사용자: 보통 손가락으로 누를 때 정도 */
      }
    }
    if(shaped)pullAt(p,out);
    return deepest;
  }
  function clear(){marks.length=0;field.fill(0);centre.set(0,0,0);shaped=false;}
  return {begin,drag,returning,trace,release,advance,sample,frame,clear,get shaped(){return shaped;},
    get pulling(){return marks.some(m=>m.pull);},get depth(){return marks.reduce((max,m)=>Math.max(max,m.depth),0);},
    get count(){return marks.length;}};
}
