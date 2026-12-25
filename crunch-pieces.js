// 크런치볼 알갱이 14가지 + 타바 색 4가지 (12/20): crunchball-toy.js의 알갱이 모양을 그대로 가져와 새 주무르기 엔진(mineslime.js)에서 써요
export function crunchPieces(T, renderer) {
  const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z), tau = Math.PI * 2;
  let seed = 72719; const random = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  const surfaceCanvas = (w,h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c,c.getContext('2d')]; };
  const texture = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  const physical = s => new T.MeshPhysicalMaterial(s);
  function bananaTexture() {
    const [c,g] = surfaceCanvas(512,512);
    const flesh = g.createRadialGradient(253,246,5,256,256,255);
    flesh.addColorStop(0,'#c8a05c'); flesh.addColorStop(.16,'#e2c780');
    flesh.addColorStop(.52,'#f0dda4'); flesh.addColorStop(.83,'#f8eaba');
    flesh.addColorStop(.94,'#e8ce87'); flesh.addColorStop(1,'#c7a360');
    g.fillStyle=flesh; g.fillRect(0,0,512,512);
    g.translate(256,256);
    const oval = (x,y,rx,ry,angle,color) => {
      g.fillStyle=color; g.beginPath(); g.ellipse(x,y,rx,ry,angle,0,tau); g.fill();
    };
    for(let i=0;i<840;i++){
      const a=random()*tau,r=Math.sqrt(random())*250;
      oval(Math.cos(a)*r,Math.sin(a)*r,2+random()*12,.5+random()*1.4,a+(random()-.5)*.9,
        random()>.5?'rgba(255,251,210,.24)':'rgba(152,115,56,.085)');
    }
    // Three seed chambers, each with two rows of tiny tapered ovules.
    for(let arm=0;arm<3;arm++){
      g.save(); g.rotate(arm*tau/3+.25);
      g.beginPath(); g.moveTo(2,-4); g.bezierCurveTo(55,-48,109,-35,161,-12);
      g.bezierCurveTo(108,-5,58,17,2,4); g.fillStyle='rgba(183,151,75,.24)'; g.fill();
      for(let row of [-1,1]){
        for(let i=0;i<3;i++){
          const a=row*(.20+i*.31),len=59+random()*22-i*4;
          g.save();g.rotate(a);
          const x=17+i*6;
          g.beginPath();g.moveTo(x,row*4);
          g.bezierCurveTo(x+14,row*17,x+len*.7,row*20,x+len+16,row*9);
          g.bezierCurveTo(x+len*.7,row*5,x+25,-row*3,x,row*4);
          g.fillStyle='rgba(142,113,44,.56)';g.fill();
          oval(x+len*.57,row*10,len*.34,5.8,-row*.02,'#876a31');
          oval(x+len*.58,row*9,len*.21,3.1,-row*.02,'#6e542c');
          g.restore();
        }
      }
      g.beginPath(); g.moveTo(7,1);g.quadraticCurveTo(67,10,159,-12);
      g.strokeStyle='rgba(255,237,165,.8)';g.lineWidth=4;g.stroke();
      g.restore();
    }
    oval(0,0,13,10,.3,'#f4dfa5');
    const tex=texture(c); tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());return tex;
  }
  function bananaGeometry() {
    const positions=[],uv=[],colors=[],indices=[];
    const profile=[[.001,-.22,.72],[.83,-.22,.83],[.95,-.195,.87],[1,-.12,.95],[1,.115,.99],[.975,.185,1],[.91,.217,1],[.68,.238,1],[.35,.231,1],[.001,.21,1]];
    const steps=26;
    for(let j=0;j<profile.length;j++){
      const [r,z,shade]=profile[j];
      for(let i=0;i<steps;i++){
        const a=i*tau/steps;
        const edge=1+.046*Math.cos(3*a+.42)+.027*Math.sin(2*a+.4)+.017*Math.sin(5*a);
        positions.push(r*edge*Math.cos(a),r*edge*Math.sin(a)*.94,1.25*z+.019*r*Math.sin(3*a));
        uv.push(.5+.49*r*Math.cos(a),.5+.49*r*Math.sin(a));
        colors.push(shade,shade,shade);
        if(j>0){
          const b=(j-1)*steps+i,n=(j-1)*steps+(i+1)%steps;
          indices.push(b,n,b+steps,n,n+steps,b+steps);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);geo.computeVertexNormals();return geo;
  }
  function cubeGeometry(){
    const geo=new T.BoxGeometry(2,2,1.6,6,6,4);
    const pos=geo.attributes.position, normal=geo.attributes.normal;
    const p=V(),inner=V(),n=V();
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i);
      inner.set(T.MathUtils.clamp(p.x,-.68,.68),T.MathUtils.clamp(p.y,-.68,.68),T.MathUtils.clamp(p.z,-.48,.48));
      n.copy(p).sub(inner).normalize();p.copy(inner).addScaledVector(n,.32);
      pos.setXYZ(i,p.x,p.y,p.z);normal.setXYZ(i,n.x,n.y,n.z);
    }
    // Indent one top corner while keeping the base and footprint of every cube.
    const dented=pos.clone(),dentedNormals=normal.clone();
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i);n.fromBufferAttribute(normal,i);
      const x=p.x-.53,y=p.y+.36,mark=Math.exp(-1.8*(x*x+y*y));
      const height=1-.15*mark,z=height*p.z-.12*mark;
      const slope=3.6*mark*(.15*p.z+.12);
      n.z/=height;n.x-=slope*x*n.z;n.y-=slope*y*n.z;
      n.normalize();
      dented.setXYZ(i,p.x,p.y,z);
      dentedNormals.setXYZ(i,n.x,n.y,n.z);
    }
    geo.morphAttributes.position=[dented];
    geo.morphAttributes.normal=[dentedNormals];
    return geo;
  }
  function roseGeometry(){
    const pos=[],rgb=[],idx=[];
    // A cupped underside holds the overlapping spiral of individually folded petals.
    const cup=new T.SphereGeometry(1,16,8);
    cup.scale(.78,.78,.37);cup.translate(0,0,-.13);
    pos.push(...cup.attributes.position.array);idx.push(...cup.index.array);
    for(let i=0;i<cup.attributes.position.count;i++)rgb.push(.73,.67,.68);
    const rings=[[5,.61,.44,.76,-.31,.40],[4,.42,.39,.94,-.10,.53],[3,.245,.30,1.16,.04,.61],[2,.095,.21,1.66,.22,.65],[1,.015,.125,2.70,.35,.68]];
    rings.forEach(([count,base,flare,span,bottom,top],ring)=>{
      for(let petal=0;petal<count;petal++){
        const a0=petal*tau/count+ring*1.47,offset=pos.length/3,nu=6,nv=6;
        for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
          const s=i/nu*2-1,crown=1-s*s;
          // Roll over the fleshy lip and down the inside of each petal.
          const t=[0,.55,.89,1,.97,.75,.22][j];
          const fold=[0,.026,.038,.018,-.027,-.070,-.056][j]*(.2+.8*crown);
          const angle=a0+s*span+.22*t+.12*s*t;
          const radius=base + flare*(.22*t+.78*t*t)*(.52+.48*crown) + .055*s + fold;
          const z=bottom + (top-bottom)*t - .27*s*s*t + .060*Math.sin(s*3+.6)*t;
          pos.push(radius*Math.cos(angle),radius*Math.sin(angle),z);
          const v=.60+.30*t+.10*crown;
          rgb.push(v,.67+.33*t,.72+.28*t);
          const k=offset+j*(nu+1)+i;
          if(i&&j)idx.push(k-nu-2,k-nu-1,k-1,k-nu-1,k,k-1);
        }
      }
    });
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));geo.setIndex(idx);geo.computeVertexNormals();return geo;
  }
  // Rounded tablet with a pressed-in face; the short straw has an open bore.
  function spunPiece(profile,segments){
    return new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),segments).rotateX(Math.PI/2);
  }
  const disc=spunPiece([[0,-.42],[.76,-.42],[.94,-.36],[1,-.24],[1,.27],[.94,.38],[.84,.42],
    [.73,.42],[.66,.37],[.62,.29],[.48,.26],[0,.26]],24);
  const straw=spunPiece([[.20,-1.05],[.30,-1.05],[.34,-.99],[.34,.99],[.30,1.05],
    [.20,1.05],[.17,.99],[.17,-.99],[.20,-1.05]],12);
  const sequin=spunPiece([[.14,-.06],[.76,-.06],[1,-.015],[1,.025],[.72,.10],[.14,.07],[.14,-.06]],8);
  function sequinColor(n,seed){
    const patch=Math.sin(4*n.x+2*n.y-1.8*n.z)+.7*Math.sin(4.6*n.z-2.4*n.y);
    return seed>.82?0xfff4ec:patch+(seed-.5)*1.65>.27?0xff79ad:patch<-.48?0xffde68:0xffc7af;
  }
  const discPalette=[0xfff3d6,0xffcc39,0x894d33];
  function discColor(seed){return discPalette[seed<.50?0:seed<.83?1:2];}
  // Corresponding crown, girdle and pavilion triangles allow each instance to
  // select a complete cut, including its flat normals, in a single draw call.
  function gemGeometry(){
    const faces=[],supports=[],segments=20;
    for(let cut=0;cut<4;cut++){
      const ringPoint=(j,scale,z)=>{
        const t=tau*j/segments,s=Math.sin(t),c=Math.cos(t);
        let x=c,y=s;
        if(cut===1){ // Heart, with a recessed cleft and a pointed pavilion.
          x=-s*s*s;y=(13*c-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t)+2)/17;
        }else if(cut===2){
          const k=j%4,r=k===0?1.08:k===2?.47:.71;
          x=r*Math.cos(t+Math.PI/2);y=r*Math.sin(t+Math.PI/2);
        }else if(cut===3){
          const limit=Math.min(.80/Math.max(.001,Math.abs(c)),1/Math.max(.001,Math.abs(s)),1.52/(Math.abs(c)+Math.abs(s)));
          x=c*limit;y=s*limit;
        }
        return V(x*scale,y*scale,z);
      };
      const outer=[],lower=[],table=[],pavilion=[],vertices=[];
      for(let j=0;j<segments;j++){
        outer.push(ringPoint(j,1,.045));lower.push(ringPoint(j,.99,-.045));
        const p=ringPoint(j,cut===3?.69:.58,cut===3?.25:.36);
        if(cut===0)p.applyAxisAngle(V(0,0,1),Math.PI/segments);
        table.push(p);pavilion.push(ringPoint(j,.53,-.35));
      }
      const top=V(0,0,table[0].z),tip=V(0,0,-.56);
      const face=(a,b,c)=>vertices.push(...a.toArray(),...b.toArray(),...c.toArray());
      for(let i=0;i<segments;i++){
        const j=(i+1)%segments;
        face(top,table[i],table[j]);face(table[i],outer[i],outer[j]);face(table[i],outer[j],table[j]);
        face(outer[i],lower[i],lower[j]);face(outer[i],lower[j],outer[j]);
        face(lower[i],pavilion[i],pavilion[j]);face(lower[i],pavilion[j],lower[j]);face(tip,pavilion[j],pavilion[i]);
      }
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();
      faces.push(g);supports.push([...outer,...table,...lower,...pavilion,tip]);
    }
    const base=faces[0];
    for(const key of ['position','normal'])base.morphAttributes[key]=faces.slice(1).map(g=>g.attributes[key]);
    base.userData.supports=supports;return base;
  }
  const gemTones=[0xda256a,0xf490c4,0xab0b92,0x179e72,0xb9d839,0xd92b37,0xf68b23,0xcbd0da,0xe8e1ed];
  function polishedFacets(shader){ // 보석: 앞면으로 들어간 빛이 뒤쪽 깎인 면에서 두 번 튕겨 나와요
    shader.vertexShader='varying vec3 gemPoint,gemEye;varying mat3 gemTurn;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      gemPoint=transformed;
      #ifdef USE_INSTANCING
        gemTurn=mat3(modelViewMatrix)*mat3(instanceMatrix);
      #else
        gemTurn=mat3(modelViewMatrix);
      #endif
      gemTurn[0]=normalize(gemTurn[0]);gemTurn[1]=normalize(gemTurn[1]);gemTurn[2]=normalize(gemTurn[2]);gemEye=transpose(gemTurn)*vec3(0.,0.,1.);
      #include <project_vertex>`);
    shader.fragmentShader='varying vec3 gemPoint,gemEye;varying mat3 gemTurn;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eyeIn=-normalize(gemEye),cutN=normalize(cross(dFdx(gemPoint),dFdy(gemPoint)));if(dot(cutN,eyeIn)>0.)cutN=-cutN;
      vec3 go=refract(eyeIn,cutN,.64);vec3 hit=gemPoint+go*(.42+.5*max(0.,gemPoint.z));
      float seg=floor(atan(hit.y,hit.x)*1.59155)+.5,deepCut=step(.50,length(hit.xy));float az=(seg+.25*(1.-deepCut))*.628319;
      vec3 w1=normalize(vec3(cos(az),sin(az),-1.10+.45*deepCut)),w2=normalize(vec3(-cos(az+.31),-sin(az+.31),-.86));
      vec3 back=reflect(reflect(go,w1),w2);if(back.z<0.)back.z=-back.z*.6;
      vec3 sparkle=vec3(0.);
      #ifdef ENVMAP_TYPE_CUBE_UV
        for(int k=0;k<3;k++){vec3 o=normalize(vec3(back.xy*(1.42+.16*float(k)),back.z));vec3 c=textureCubeUV(envMap,inverseTransformDirection(normalize(gemTurn*o),viewMatrix),.04).rgb;sparkle+=k==0?vec3(c.r,0.,0.):k==1?vec3(0.,c.g,0.):vec3(0.,0.,c.b);}
      #else
        sparkle=vec3(.9);
      #endif
      float facet=.5+.5*sin(dot(back,vec3(8.3,11.7,4.1))+seg*2.4+deepCut*1.9);float lum=dot(sparkle,vec3(.3333));sparkle=mix(sparkle,vec3(lum),.4)*mix(.22,1.9,facet*facet)*mix(.7,1.2,smoothstep(.35,1.5,lum));
      float clearGem=smoothstep(.44,.76,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
      float tilt=.5+.5*dot(normal,normalize(vec3(-.41,.68,.61)));float fres=.05+.95*pow(1.-clamp(dot(cutN,-eyeIn),0.,1.),5.);
      vec3 deepTone=mix(pow(diffuseColor.rgb,vec3(1.15)),diffuseColor.rgb,clearGem);
      vec3 rimRay=reflect(-normalize(vViewPosition),normal);float flash=smoothstep(.80,.93,dot(rimRay,normalize(vec3(-.48,.74,.44))));
      outgoingLight=.20*outgoingLight+deepTone*(.26+1.42*min(sparkle,vec3(2.6)))*(.66+.60*tilt)+.34*smoothstep(1.2,2.4,lum*2.*facet)+vec3(.9)*fres*.5+vec3(1.,.99,.97)*flash*1.25;
      #include <opaque_fragment>`);
  }

  function jewelStarGeometry(){ // 보석 별: 가운데가 솟고 끝마다 날이 선 아크릴 별 (앞면 열 조각, 옆면, 납작한 뒷면)
    const v=[],pt=(i,k,z)=>{const a=i*Math.PI/5+Math.PI/2,q=(i%2?.49:1.10)*k;return[q*Math.cos(a),q*Math.sin(a),z];},f=(...p)=>p.forEach(q=>v.push(...q));
    for(let i=0;i<10;i++){const j=i+1,A=pt(i,1,.05),B=pt(j,1,.05),a=pt(i,.97,-.10),b=pt(j,.97,-.10);f([0,0,.34],A,B);f(A,a,b);f(A,b,B);f([0,0,-.10],b,a);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g;
  }
  function jewelStar(shader){ // 뒤에 은박을 댄 투명 아크릴: 면마다 밝기가 다르고, 속 은박이 자글자글, 날 선 모서리는 하얗게
    shader.vertexShader='varying vec3 starP;\n'+shader.vertexShader.replace('#include <project_vertex>','starP=transformed;\n#include <project_vertex>');
    shader.fragmentShader='varying vec3 starP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 lookJ=normalize(vViewPosition),nJ=normal*sign(dot(normal,lookJ)+1e-4),bounceJ=reflect(-lookJ,nJ);
      float seen=clamp(dot(lookJ,nJ),0.,1.),lean=dot(nJ,normalize(vec3(-.52,.66,.54)));
      vec2 inner=starP.xy-.26*nJ.xy/max(.35,nJ.z);float ang=atan(inner.y,inner.x);
      float pane=smoothstep(-.10,.95,lean);
      float mirrorJ=sin(dot(bounceJ,vec3(4.1,6.3,2.1))+2.6*inner.x-1.9*inner.y);float foilJ=smoothstep(-.35,.95,mirrorJ);
      float streak=smoothstep(.80,1.,sin(9.*dot(inner,normalize(vec2(.7,1.)))+5.*lean));
      vec3 tone=diffuseColor.rgb;float bright=min(tone.r,min(tone.g,tone.b)),plain=smoothstep(.45,.75,bright);
      vec3 deepJ=mix(pow(tone,vec3(1.5))*.34,vec3(.20,.21,.27),plain),lightJ=mix(tone*1.45+.05,vec3(1.08,1.09,1.12),plain);
      float starR=length(starP.xy),ridge=(1.-smoothstep(.012,.04,abs(sin(5.*(atan(starP.y,starP.x)-1.5708)))*starR*.2))*step(.051,starP.z);
      float rimJ=smoothstep(.11,.055,starP.z)*smoothstep(-.02,.05,starP.z);
      float flareJ=smoothstep(.88,.985,dot(bounceJ,normalize(vec3(-.46,.60,.66))));
      vec3 glintJ=.5+.5*cos(6.2832*(mirrorJ*.55+lean+vec3(.0,.33,.67)));
      outgoingLight=mix(deepJ,lightJ,clamp(.12+.60*pane*foilJ+.34*pane,0.,1.))+mix(tone,vec3(1.),.55)*streak*.30*pane+glintJ*(.05+.13*plain)*foilJ+vec3(.34)*ridge*(.25+.75*pane)+(tone*.45+.16)*rimJ+vec3(1.)*flareJ*.95+.16*pow(1.-seen,3.);
      #include <opaque_fragment>`);
  }
  function foilStar(shader){ // 은박 별: 기울기에 따라 무지갯빛이 돌고, 빛을 받은 별만 하얗게 번쩍여요
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 lookS=normalize(vViewPosition),flip=normal*sign(dot(normal,lookS)+1e-4);vec3 bounce=reflect(-lookS,flip);
      vec3 rainbow=.5+.5*cos(6.2832*(dot(flip,vec3(1.9,1.3,.6))+vec3(0.,.33,.67)));
      float band=.5+.5*sin(dot(bounce,vec3(7.1,9.3,3.7)));float flare=smoothstep(.62,.97,dot(bounce,normalize(vec3(-.45,.55,.70))));
      vec3 foilHue=mix(diffuseColor.rgb,diffuseColor.rgb*(.55+.9*rainbow),.45);
      outgoingLight=foilHue*(.50+.72*band*band)+.10*rainbow+.12*outgoingLight+vec3(1.15,1.12,1.08)*flare*.85;
      #include <opaque_fragment>`);
  }

  function nacre(shader){ // 진주: 또렷한 빛점, 둘레의 은은한 윤, 아래로 확 어두워졌다가 가장자리에 되비친 빛
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 nP=normalize(normal);float lit=dot(nP,normalize(vec3(-.36,.50,.79))),edgeP=1.-clamp(nP.z,0.,1.);
      float turn=smoothstep(-.42,.50,lit),top=smoothstep(.30,.95,lit),away=.5+.5*dot(normalize(nP.xy+1e-4),vec2(.58,-.81));
      vec3 shadeP=mix(mix(vec3(.18,.098,.104),vec3(.60,.455,.452),turn),vec3(.97,.90,.882),top);
      shadeP+=vec3(.034,-.004,.016)*sin(5.2*lit+1.4*nP.x)+vec3(-.035,.022,.065)*smoothstep(.10,.70,edgeP)*(.5+.5*nP.x);
      float spot=smoothstep(.948,.976,lit),bloom=pow(max(lit,0.),14.)*.40;
      float low=smoothstep(.30,.62,edgeP)*(1.-smoothstep(.72,.96,edgeP))*pow(away,2.5);
      outgoingLight=shadeP*diffuseColor.rgb+vec3(1.,.98,.97)*bloom+vec3(.40,.33,.35)*low+vec3(2.8)*spot;
      #include <opaque_fragment>`);
  }

  // 맑은 알: 빛이 왼쪽 위에서 들어와 오른쪽 아래에 모여요
  const bead = (color, glow, opacity) => { const m = physical({ color, roughness: .07, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: .8, transparent: opacity < 1, opacity });
    m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      float focus=pow(max(0.,dot(normal,normalize(vec3(.42,-.62,.60)))),5.),edgeB=1.-clamp(normal.z,0.,1.);
      outgoingLight=outgoingLight*(.62+.38*(1.-edgeB))+diffuseColor.rgb*focus*${glow.toFixed(2)};
      vec2 pane=(normal.xy-vec2(-.40,.46));pane=vec2(pane.x*.8+pane.y*.6,pane.y*.8-pane.x*.6);
      float shineB=(1.-smoothstep(.13,.20,abs(pane.x)))*(1.-smoothstep(.07,.12,abs(pane.y)));outgoingLight+=shineB*.85;
      ${opacity < 1 ? 'diffuseColor.a=clamp(.16+.62*pow(edgeB,1.7)+focus*.5+shineB,0.,1.);' : ''}
      #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'bead' + glow + (opacity < 1); return m; };
  const jelly = { roughness: .2, clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: .9 };
  const shiny = (m, fn) => { m.onBeforeCompile = fn; return m; };
  const PERLER = [0xf2413f, 0xffc62e, 0x3fae5a, 0x35a7e6, 0x8f5bd0, 0xff6fa8, 0xffffff, 0xff8a3c];
  const tubeBead = () => new T.LatheGeometry([[.36, -.82], [.6, -.9], [.72, -.8], [.72, .8], [.6, .9], [.36, .82], [.36, -.82]].map(([x, y]) => new T.Vector2(x, y)), 14);
  // 12/20 유튜브·핀터레스트에서 배워 온 속재료 여덟 가지
  const lumpy = (g, amp, f) => { const p = g.attributes.position, q = V(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const k = 1 + amp * (Math.sin(q.x * f + 1.3) * Math.sin(q.y * f * .9 + .4) + .6 * Math.sin(q.z * f * 1.3 + 2 * q.x)); p.setXYZ(i, q.x * k, q.y * k, q.z * k); } g.computeVertexNormals(); return g; };
  const block = (x, y, z) => { const g = cubeGeometry(); g.morphAttributes = {}; return g.scale(x, y, z); };
  const starGeometry = () => { const shape = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 + Math.PI / 2, r = i % 2 ? .41 : 1.06; shape[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } shape.closePath(); const g = new T.ExtrudeGeometry(shape, { depth: .04, bevelEnabled: true, bevelThickness: .05, bevelSize: .06, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, -.02); return g; };
  function sliceTexture() { // 과일 단면: 껍질·흰 테두리·여덟 조각 (색은 조각마다 입혀요)
    const [c, g] = surfaceCanvas(256, 256), disk = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(128, 128, r, 0, tau); g.fill(); };
    g.fillStyle = '#dcdcdc'; g.fillRect(0, 0, 256, 256); disk(116, '#ffffff'); for (let i = 0; i < 9; i++) { g.save(); g.translate(128, 128); g.rotate(i * tau / 9); g.beginPath(); g.moveTo(14, 0); g.quadraticCurveTo(60, -34, 96, -29); g.quadraticCurveTo(108, 0, 96, 29); g.quadraticCurveTo(60, 34, 14, 0); const q = g.createLinearGradient(14, 0, 104, 0); q.addColorStop(0, '#d2d2d2'); q.addColorStop(1, '#b4b4b4'); g.fillStyle = q; g.fill(); g.strokeStyle = '#ffffff66'; g.lineWidth = 2; for (let k = -1; k < 2; k++) { g.beginPath(); g.moveTo(34, k * 5); g.lineTo(92, k * 14); g.stroke(); } g.restore(); }
    const t = texture(c); t.anisotropy = 4; return t;
  }
  function noodleGeometry() { // 라면땅: 꼬불꼬불 짧은 면 세 가닥
    const parts = []; for (let n = 0; n < 3; n++) { class Wave extends T.Curve { getPoint(t, o = V()) { const x = 2 * t - 1; return o.set(x, (n - 1) * .46 + .17 * Math.sin(x * 9 + n * 2.1), .20 * Math.cos(x * 9 + n * 2.1)); } } parts.push(new T.TubeGeometry(new Wave(), 22, .19, 7, false)); }
    const pos = [], idx = []; for (const g of parts) { const at = pos.length / 3; pos.push(...g.attributes.position.array); for (const i of g.index.array) idx.push(i + at); g.dispose(); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const oneOf = list => () => list[random() * list.length | 0], holo = { metalness: .35, roughness: .16, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.5, iridescenceThicknessRange: [160, 420] };
  // float 물에 넣었을 때: 1 동동 뜨고, 0 떠다니고, -1 가라앉아요
  // size 크기, gap 사이 거리(크기의 몇 배), sink 살에 잠긴 만큼, lay 놓인 모양(free 제멋대로·flat 납작하게·side 눕혀서)
  const make = {
    banana: () => ({ geo: bananaGeometry(), mat: physical({ map: bananaTexture(), vertexColors: true, roughness: .36, clearcoat: .65, clearcoatRoughness: .17, envMapIntensity: .55 }), size: .15, high: .42, gap: 1.5, sink: -.02, lay: 'flat', tilt: .62, tone: () => random() < .5 ? 0xfff6d2 : 0xffeeb4 }),
    apple: () => ({ geo: (() => { const q = cubeGeometry(); q.morphAttributes = {}; return q; })(), high: .9, mat: physical({ ...jelly, color: 0xff4a42 }), size: .108, gap: 1.75, sink: .3, lay: 'free', tone: () => random() < .5 ? 0xffffff : 0xffc9bd }),
    rose: () => ({ geo: roseGeometry(), mat: physical({ ...jelly, color: 0xf24a63, vertexColors: true }), size: .145, high: .6, gap: 1.6, sink: .02, lay: 'flat', tilt: .42, tone: () => random() < .6 ? 0xffffff : 0xffc2cc }),
    taba: c => ({ geo: new T.SphereGeometry(1, 18, 13), mat: bead(c, 1.0, 1), size: .084, gap: 2, sink: .1, lay: 'free', tone: () => [0xffffff, 0xf0f0f0, 0xe2e6e6][random() * 3 | 0] }),
    mini: c => ({ geo: new T.SphereGeometry(1, 16, 11), mat: bead(c, .9, 1), mini: 1, size: .066, gap: 2, sink: .1, lay: 'free', tone: () => 0xffffff }), // 비즈 슬랑이: 색은 자리마다(slang-fruits.js)
    pome: () => ({ geo: new T.SphereGeometry(1, 16, 12), mat: bead(0xc8102c, 1.5, 1), size: .092, gap: 2, sink: .1, lay: 'free', tone: () => [0xffffff, 0xffd6d6, 0xe8b0b0][random() * 3 | 0] }),
    tapa: () => ({ geo: disc, mat: physical({ ...jelly, color: 0xffffff }), size: .125, high: .5, gap: 1.75, sink: 0, lay: 'flat', tilt: .7, tone: () => discColor(random()) }),
    milk: () => ({ geo: straw, mat: physical({ ...jelly, color: 0xffffff }), size: .08, high: .5, gap: 1.62, sink: .02, lay: 'side', tone: () => random() < .5 ? 0x6fa65c : 0x9cc77f }),
    sequin: () => ({ geo: sequin, mat: physical({ color: 0xffffff, metalness: .3, roughness: .21, clearcoat: .86, iridescence: .9, iridescenceIOR: 1.36, iridescenceThicknessRange: [150, 375] }), size: .064, most: 2200, high: .15, gap: 1.66, sink: -.1, lay: 'flat', tilt: .35, tone: n => sequinColor(n, random()) }),
    pink: () => ({ geo: new T.SphereGeometry(1, 16, 12), mat: bead(0xff8fb4, .9, 1), size: .1, gap: 2, sink: .1, lay: 'free', tone: () => random() < .5 ? 0xffffff : 0xffe2ea }),
    // 펄러비즈: 구멍 뚫린 짧은 대롱. 색을 섞거나 한 가지만
    perler: c => ({ geo: tubeBead(), mat: physical({ color: 0xffffff, roughness: .3, clearcoat: .7, clearcoatRoughness: .2, envMapIntensity: .8 }), size: .072, gap: 1.72, sink: .12, lay: 'free', tone: () => c === 'mix' ? PERLER[random() * PERLER.length | 0] : random() < .8 ? c : new T.Color(c).lerp(new T.Color(0xffffff), .22).getHex() }),
    // 스톤: 납작하고 매끈한 유리돌
    stone: c => ({ geo: new T.SphereGeometry(1, 26, 18).scale(1, .86, .62), mat: bead(c, 1.25, .88), size: .19, vary: .22, high: .62, gap: 1.62, sink: .05, lay: 'flat', tilt: .35, tone: () => [0xffffff, 0xd2e0ee, 0x9fbcd8][random() * 3 | 0] }),
    sand: () => ({ geo: new T.IcosahedronGeometry(1, 0), mat: physical({ color: 0xffffff, flatShading: true, roughness: .16, metalness: .25, clearcoat: 1 }), size: .042, most: 2600, pack: [[1, 0, 400], [.8, 0, 500]], gap: 1.75, sink: .1, lay: 'free', tone: () => { const q = random(); return q > .95 ? 0xffffff : q > .86 ? 0xe2ccff : q > .5 ? 0x9a6be0 : 0x7446c4; } }),
    water: c => ({ geo: new T.SphereGeometry(1, 26, 18), mat: bead(c, .6, .5), size: .2, gap: 1.75, sink: .1, lay: 'free', tone: () => c === 0xffffff || random() < .5 ? 0xffffff : 0xff9fb0 }),
    gem: () => ({ geo: gemGeometry(), cuts: 4, mat: shiny(physical({ color: 0xffffff, roughness: .105, metalness: .34, clearcoat: 1, clearcoatRoughness: .065, iridescence: .31, iridescenceIOR: 1.47, iridescenceThicknessRange: [130, 340] }), polishedFacets), size: .155, high: .55, gap: 1.5, sink: -.05, lay: 'flat', tilt: .6, tone: () => gemTones[random() * gemTones.length | 0] }),
    pearl: () => ({ geo: new T.SphereGeometry(1, 24, 16), mat: shiny(physical({ color: 0xffffff, roughness: .21, metalness: .32, clearcoat: .75, iridescence: .27, iridescenceIOR: 1.30 }), nacre), size: .104, vary: .16, gap: 2, firm: 1, sink: .15, lay: 'free', tone: oneOf([0xfffcfb, 0xfffaf6, 0xfff7f7, 0xfffdfd]) }),
    rock: () => ({ geo: lumpy(new T.SphereGeometry(1, 24, 16).scale(1, .84, .68), .07, 2.6), mat: physical({ color: 0xffffff, roughness: .34, clearcoat: .75, clearcoatRoughness: .22, envMapIntensity: .8 }), size: .17, vary: .42, high: .68, gap: 1.6, sink: .05, lay: 'flat', tilt: .5, tone: oneOf([0x2c3038, 0x20242b, 0x3a4049, 0x282a30, 0x4c525c]) }),
    soap: () => ({ geo: lumpy(block(1, .8, .62), .05, 3.1), mat: physical({ color: 0xffffff, roughness: .42, clearcoat: .35, clearcoatRoughness: .4, envMapIntensity: .7 }), size: .125, vary: .5, high: .7, gap: 1.62, sink: .12, lay: 'free', tone: oneOf([0xffffff, 0xfff6ee, 0xffc9dc, 0xc4ecdf, 0xd9cdf8]) }),
    ice: () => ({ geo: block(1, .92, 1.1), mat: bead(0xe6f5ff, .8, .6), size: .125, vary: .3, high: .9, gap: 1.75, sink: .15, lay: 'free', tone: oneOf([0xffffff, 0xeaf6ff, 0xcfe6f8]) }),
    star: () => ({ geo: starGeometry(), mat: shiny(physical({ color: 0xffffff, ...holo, metalness: .08, roughness: .22 }), foilStar), size: .105, vary: .45, most: 1500, high: .12, gap: 1.5, sink: -.05, lay: 'flat', tilt: .5, tone: oneOf([0xff9ccb, 0x8fc4ff, 0xffdd66, 0xc3a0ff, 0x8eecd0]) }),
    jstar: () => ({ geo: jewelStarGeometry(), mat: shiny(physical({ color: 0xffffff, roughness: .2, clearcoat: 1, flatShading: true }), jewelStar), size: .185, vary: .34, most: 900, high: .45, face: 2.1, gap: 1.28, sink: -.10, lay: 'flat', tilt: .95, pack: [[1, 0, 600], [.84, 0, 700], [.70, 0, 900], [.74, 1, 900], [.62, 1, 600]], tone: oneOf([0xd8101f, 0xd8101f, 0x1c34c4, 0x1c34c4, 0xe9edf5, 0xe9edf5, 0xe9edf5, 0xe8a81c, 0x0b9a66, 0x7a2fb4, 0xf268a6, 0x38b4ea]) }),
    slice: () => ({ geo: (() => { const g = new T.CylinderGeometry(1, 1, .3, 26), u = g.attributes.uv, m = g.attributes.normal; for (let i = 0; i < u.count; i++) if (Math.abs(m.getY(i)) < .5) u.setXY(i, .5, .992); return g.rotateX(Math.PI / 2).rotateZ(.3); })(), mat: physical({ map: sliceTexture(), color: 0xdedede, roughness: .55, clearcoat: .25, clearcoatRoughness: .35, envMapIntensity: .6 }), size: .14, high: .25, gap: 1.6, sink: 0, lay: 'flat', tilt: .6, tone: oneOf([0xffa02e, 0xffdf3a, 0xa8dd4a, 0xff6f7a]) }),
    nansa: () => ({ geo: straw, mat: physical({ color: 0xffffff, ...holo, roughness: .1 }), size: .052, most: 1900, high: .5, gap: 1.8, sink: .05, lay: 'side', tone: oneOf([0xffffff, 0xf6ecff, 0xdff2ff, 0xffe6f2, 0xfffbe6]) }),
    snack: () => ({ geo: noodleGeometry(), mat: physical({ color: 0xffffff, roughness: .52, clearcoat: .3, clearcoatRoughness: .4, envMapIntensity: .6 }), size: .13, vary: .3, high: .6, gap: 1.5, sink: .05, lay: 'free', tone: oneOf([0xf2b24c, 0xe89d38, 0xf7c568, 0xdb8a2c]) }),
    foam: () => ({ geo: new T.SphereGeometry(1, 12, 9), mat: physical({ color: 0xffffff, roughness: .85, envMapIntensity: .7 }), size: .054, most: 2100, vary: .3, gap: 1.92, sink: .1, lay: 'free', tone: oneOf([0xffffff, 0xffb3d0, 0xfff0a0, 0xa9e3ff, 0xc9b4ff, 0xb5f0cf]) }),
  };
  const FLOAT = { foam: 1, perler: .7, ice: .85, snack: .5, banana: .3, slice: .35, milk: .5, nansa: -.12, star: 0, sequin: 0, pearl: -.35, taba: .25, pink: .25, pome: -.3, apple: -.2, rose: .1, tapa: .3, soap: -.25, water: -.1, sand: -.45, gem: -.8, jstar: -.5, stone: -.9, rock: -1 };
  const NEST = { gem: [-.46, .06, .78], jstar: [-.50, .14, .85], pearl: [-.46, .22, .95, .7], star: [-.55, .25, .75], slice: [-.60, .30, .8], sequin: [-.6, .1, .6], tapa: [-.6, .3, .8], banana: [-.5, .3, .8], rose: [-.4, .45, .85], nansa: [-.5, .4, .8] };
  const shaded = (m, [lo, hi, how, warm = 0] = [-.42, .74, 1]) => { const was = m.onBeforeCompile, name = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = (sh, r) => { if (was) was.call(m, sh, r);
    sh.vertexShader = 'attribute vec4 rise;varying vec2 nestV;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
        {vec3 off=mat3(instanceMatrix)*transformed;float big=max(1e-5,length(instanceMatrix[0].xyz));nestV=vec2(dot(off/big,rise.xyz),rise.w);}
      #else
        nestV=vec2(0.);
      #endif
      #include <project_vertex>`);
    sh.fragmentShader = 'varying vec2 nestV;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      #ifdef SOLID
        {float rimG=1.-clamp(normal.z,0.,1.);vec3 body=pow(clamp(diffuseColor.rgb,0.,1.),vec3(1.+2.6*rimG));float pool=pow(max(0.,dot(normal,normalize(vec3(.34,-.60,.66)))),3.2);float roof=smoothstep(-.1,.95,normal.y);
        vec2 pw=normal.xy-vec2(-.36,.46);pw=vec2(pw.x*.8+pw.y*.6,pw.y*.8-pw.x*.6);float pane=(1.-smoothstep(.10,.17,abs(pw.x)))*(1.-smoothstep(.05,.10,abs(pw.y)));
        outgoingLight=body*(.64+.62*pool-.26*roof)+.20*pool*vec3(1.)+.12*min(outgoingLight,vec3(1.))+pane*vec3(1.1)+.16*pow(rimG,3.);}
      #endif
      {float open=smoothstep(${lo.toFixed(2)},${hi.toFixed(2)},nestV.x);vec3 hue=diffuseColor.rgb/max(.05,max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)));vec3 shade=mix(mix(vec3(.13),vec3(.36,.21,.215),${warm.toFixed(2)})*mix(vec3(1.),hue,.7),vec3(1.04),open);outgoingLight*=mix(vec3(1.),shade,nestV.y*${how.toFixed(2)});}
      #include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'nest' + name + m.type + (was ? was.name : ''); return m; };
  return (kind, color) => { const g = make[kind] && make[kind](color); if (g) { g.float = FLOAT[kind] ?? 0; shaded(g.mat, NEST[kind]).customProgramCacheKey = () => 'nest-' + kind + (g.mat.transparent ? '-t' : ''); } return g; };
}
// 속살 색(colors), 질감(feel), 알갱이(piece), 소리(sound), 고무공에 담겨 시작하는지(gum), 버튼 구슬 색(icon: 밝은·가운데·어두운·알갱이들)
export const FILLS = [
  { id: 'spike', name: '뾰족별', loose: 1, goo: 1, colors: ['#e8e8f0', '#d6d8e4'], piece: ['jstar'], sound: 'gem', icon: ['#ffffff', '#e9edf5', '#6d6480', '#d8101f', '#1c34c4'] }, // 12/20 사용자 '유튜브 뾰족별': 투명 아크릴 별로 꽉 찬 크런치, 고무 없이
  { id: 'perler', name: '펄러비즈', loose: 1, colors: ['#8a5a70', '#7a4c62'], piece: ['perler', 'mix'], sound: 'crunch', gum: 1, icon: ['#ffffff', '#ffe9c9', '#e7b3c4', '#f2413f', '#35a7e6'] },
  { id: 'stone', name: '파랑 스톤', colors: ['#1f68cf', '#1450ac'], feel: 'clear', piece: ['stone', 0x2a7cf0], sound: 'gem', gum: 1, icon: ['#a9d4ff', '#3f8ff0', '#1c53ad', '#d9eeff', '#6fb2fa'] },
  { id: 'stone2', name: '민트 스톤', colors: ['#38b5a9', '#24978d'], feel: 'clear', piece: ['stone', 0x4fd2c4], sound: 'gem', gum: 1, icon: ['#d4fbf5', '#6fd8cc', '#2f9e94', '#effffc', '#a2ebe2'] },
  { id: 'banana', name: '바나나 슬라이스', colors: ['#f3d488', '#e9c069'], piece: ['banana'], sound: 'crunch', gum: 1, icon: ['#fff1bd', '#f6d77f', '#d8ac4c', '#fffbe0', '#c98f3c'] },
  { id: 'apple', name: '사과 젤리 큐브', colors: ['#e8382f', '#c81f22'], piece: ['apple'], sound: 'crunch', gum: 1, icon: ['#ff9a8c', '#f0473f', '#b81f26', '#ffc9bd', '#ff6a5c'] },
  { id: 'rose', name: '장미 젤리', colors: ['#d92c4b', '#b81738'], piece: ['rose'], sound: 'crunch', gum: 1, icon: ['#ff8fa6', '#dd3557', '#97173a', '#ffb6c5', '#f2617f'] },
  { id: 'taba', name: '타바 민트', colors: ['#4fc9ad', '#35ab92'], piece: ['taba', 0x66d9bf], sound: 'bead', gum: 1, icon: ['#c9f7ea', '#75d6bd', '#3aa68c', '#effffa', '#a6ecd9'] },
  { id: 'taba2', name: '타바 보라', colors: ['#9c7ad8', '#8260c4'], piece: ['taba', 0xb08cf0], sound: 'bead', gum: 1, icon: ['#e9dcff', '#b395e3', '#7d5cba', '#f8f2ff', '#d3bdf8'] },
  { id: 'taba3', name: '타바 핑크', colors: ['#f07aa2', '#dc5c89'], piece: ['taba', 0xff8db4], sound: 'bead', gum: 1, icon: ['#ffdbe7', '#f598b7', '#cf5f88', '#fff3f7', '#ffc0d4'] },
  { id: 'taba4', name: '타바 하늘', colors: ['#5db8e6', '#4199cc'], piece: ['taba', 0x7accf6], sound: 'bead', gum: 1, icon: ['#d8f1ff', '#85c9eb', '#4690ba', '#f2fbff', '#b5e1f8'] },
  { id: 'pome', name: '석류', colors: ['#8e0a1c', '#6c0614'], piece: ['pome'], sound: 'bead', gum: 1, icon: ['#ff8d95', '#cf1c36', '#7a0a1e', '#ffd0d0', '#ee4a5c'] },
  { id: 'tapa', name: '타파 믹스', colors: ['#f2d596', '#e6bf78'], piece: ['tapa'], sound: 'crunch', gum: 1, icon: ['#fff6da', '#f7dd9c', '#c79a52', '#ffcc39', '#894d33'] },
  { id: 'milk', name: '우유 슬라임', colors: ['#fdfaf0', '#f3efe0'], piece: ['milk'], sound: 'crunch', gum: 1, icon: ['#ffffff', '#f6f3e4', '#cfcbb4', '#6fa65c', '#8dbb74'] },
  { id: 'sequin', name: '스팽글 마시멜로', colors: ['#fff6ea', '#ffeedd'], piece: ['sequin'], sound: 'sequin', gum: 1, icon: ['#ffffff', '#fff0e2', '#e0c4b2', '#ff79ad', '#ffcf48'] },
  { id: 'pink', name: '분홍 젤리 구슬', colors: ['#ff8fb2', '#f4759d'], piece: ['pink'], sound: 'bead', gum: 1, icon: ['#ffd3e0', '#ff9dbc', '#d9658c', '#fff0f5', '#ffbfd2'] },
  { id: 'sand', name: '보라 반짝 모래', colors: ['#8a5fd0', '#6a3fb4'], feel: 'sand', piece: ['sand'], sound: 'sand', gum: 1, icon: ['#cdb0f5', '#8f66d1', '#553092', '#f0e2ff', '#b795ee'] },
  { id: 'water', name: '투명 워터비즈', colors: ['#e9f2f4', '#dcebef'], feel: 'clear', piece: ['water', 0xffffff], sound: 'water', icon: ['#ffffff', '#e3eef2', '#a9bfc8', '#ffffff', '#c9dde5'] },
  { id: 'water2', name: '연분홍 워터비즈', colors: ['#ffdbe1', '#ffc7d0'], feel: 'clear', piece: ['water', 0xffc4cd], sound: 'water', icon: ['#fff2f4', '#ffd0d7', '#e095a2', '#ffffff', '#ffb4c0'] },
  { id: 'gem', name: '보석 슬라임', colors: ['#f6eaf2', '#efe0ee'], feel: 'clear', piece: ['gem'], sound: 'gem', icon: ['#ffffff', '#f3e3ee', '#b99ab0', '#e0348a', '#2bb07f'] },
  { id: 'pearl', name: '진주 슬라임', colors: ['#ffb7cb', '#ff9fba'], feel: 'clear', piece: ['pearl'], sound: 'gem', icon: ['#ffe9ef', '#ffbccd', '#df87a0', '#ffffff', '#f6ecf0'] },
];
// 만들기: 반죽 색과 숟가락으로 부을 알갱이(hue는 완성 단추의 점 색)
// 속 네 가지 (12/20 사용자 '네 가지로'): 비즈만 · 슬라임(투명하고 말랑, 천천히 돌아와요) · 클레이(자국이 남아요) · 물(출렁, 알갱이가 떠다녀요)
const TINTS = [['하양', '#fffaf6', '#f3e9e4'], ['분홍', '#ffa3c4', '#ff86b0'], ['빨강', '#ee4650', '#cf2c3c'], ['주황', '#ffa45c', '#f98a3c'], ['노랑', '#ffe07a', '#ffcf52'], ['연두', '#bfe67e', '#a2d45e'], ['민트', '#86dfc8', '#62cbb0'], ['하늘', '#8fd0f5', '#6bbdec'], ['파랑', '#4c7fe6', '#3565cf'], ['보라', '#b494ee', '#9a76de'], ['초코', '#8a5436', '#6f3f26']];
const CLEAR = [['투명', '#e9f2f4', '#dcebef'], ['분홍', '#ffb6d0', '#ff9cc0'], ['빨강', '#f76a74', '#ea4d5c'], ['주황', '#ffb87c', '#ffa05c'], ['노랑', '#ffe896', '#ffdc6c'], ['연두', '#c9ec92', '#b2e070'], ['민트', '#9fe8d5', '#7edac4'], ['하늘', '#a6dcfa', '#84ccf4'], ['파랑', '#6f9cf2', '#527fe4'], ['보라', '#c4a8f6', '#ad8cec']];
export const CORES = [['bead', '비즈만', ['#ffffff', '#f4eef3', '#d9c6d4', '#f2413f', '#35a7e6']], ['slime', '슬라임', ['#ffe3ee', '#ffb6d0', '#f48fb4', '#ffffff', '#ffd3e2']], ['clay', '클레이', ['#fff0b4', '#ffdc7a', '#eebc4e']], ['water', '물', ['#e6f7ff', '#8fd3f8', '#4ea6e0', '#ffffff', '#c6ecff']]].map(([id, name, icon]) => ({ id, name, icon }));
export const CLAYS = [{ core: 'bead', name: '비즈만', colors: ['#f4eef3', '#e4d6df'], loose: 1 }, ...CLEAR.map(([name, a, b]) => ({ core: 'slime', name, colors: [a, b], feel: 'jelly' })), ...TINTS.map(([name, a, b]) => ({ core: 'clay', name, colors: [a, b], feel: 'clay' })), ...CLEAR.map(([name, a, b]) => ({ core: 'water', name, colors: [a, b], feel: 'aqua' }))];
export const TOPS = [
  ['보석', 'gem', null, 'gem', '#e0348a'], ['진주', 'pearl', null, 'gem', '#ffffff'], ['뾰족별', 'jstar', null, 'gem', '#d8101f'], ['검은 돌', 'rock', null, 'gem', '#343943'], ['비누 조각', 'soap', null, 'crunch', '#ffd3e2'], ['얼음', 'ice', null, 'gem', '#d8eefb'], ['별 반짝이', 'star', null, 'sequin', '#ffe08a'], ['과일 조각', 'slice', null, 'crunch', '#ffa02e'], ['난사비즈', 'nansa', null, 'sequin', '#f0e6ff'], ['라면땅', 'snack', null, 'crunch', '#eda83f'], ['폼볼', 'foam', null, 'bead', '#ffb3d0'],
  ['빨강 펄러비즈', 'perler', 0xf2413f, 'crunch', '#f2413f'], ['노랑 펄러비즈', 'perler', 0xffc62e, 'crunch', '#ffc62e'], ['초록 펄러비즈', 'perler', 0x3fae5a, 'crunch', '#3fae5a'], ['하늘 펄러비즈', 'perler', 0x35a7e6, 'crunch', '#35a7e6'], ['보라 펄러비즈', 'perler', 0x8f5bd0, 'crunch', '#8f5bd0'], ['분홍 펄러비즈', 'perler', 0xff5f9e, 'crunch', '#ff5f9e'],
  ['바나나', 'banana', null, 'crunch', '#ffe9a0'], ['젤리 큐브', 'apple', null, 'crunch', '#ff5a4e'], ['장미', 'rose', null, 'crunch', '#f24a63'], ['타파', 'tapa', null, 'crunch', '#894d33'], ['초록 대롱', 'milk', null, 'crunch', '#6fa65c'], ['스팽글', 'sequin', null, 'sequin', '#ff79ad'],
  ['민트 구슬', 'taba', 0x66d9bf, 'bead', '#66d9bf'], ['보라 구슬', 'taba', 0xb08cf0, 'bead', '#b08cf0'], ['분홍 구슬', 'taba', 0xff8db4, 'bead', '#ff8db4'], ['하늘 구슬', 'taba', 0x7accf6, 'bead', '#7accf6'], ['석류알', 'pome', null, 'bead', '#c8102c'],
  ['파랑 스톤', 'stone', 0x2a7cf0, 'gem', '#2a7cf0'], ['민트 스톤', 'stone', 0x4fd2c4, 'gem', '#4fd2c4'], ['워터비즈', 'water', 0xffffff, 'water', '#e6f4fa'], ['분홍 워터비즈', 'water', 0xffc4cd, 'water', '#ffb4c0'], ['반짝 모래', 'sand', null, 'sand', '#9a6be0'],
].map(([name, kind, color, sound, hue]) => ({ name, piece: color === null ? [kind] : [kind, color], sound, hue }));
