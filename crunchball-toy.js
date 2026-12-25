(async () => {
  // A classic-script copy lets the same toy open directly from the Files app.
  const T = location.protocol === 'file:' ? await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = './three.file.js';
    script.onload = () => resolve(window.localThree);
    script.onerror = reject;
    document.head.append(script);
  }) : await import('./three.module.min.js');

  let draft = null, art = null, made = null;
  if (new URLSearchParams(location.search).get('mine') === '1') {
    try {
      const saved = JSON.parse(localStorage.getItem('clear-slime-draft'));
      if (saved && Array.isArray(saved.parts)) draft = saved;
    } catch (_) {}
    if (draft) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'crunchball-mine.js';
        script.onload = resolve; script.onerror = reject;
        document.head.append(script);
      });
      art = await loadRoundBallArt(draft.parts);
    }
  }

  const canvas = document.querySelector('#stage');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  const lite=/Android/i.test(navigator.userAgent);
  // 12/23 갤럭시: 반사 그림엔 밉맵이 없어 textureLod 0과 같은 값인데 이 칩은 textureGrad가 아주 느려요. 흐림도 두 단계를 섞지 않고 가까운 한 단계만.
  if(lite&&!T.ShaderChunk.cube_uv_reflection_fragment.includes('nearMip'))T.ShaderChunk.cube_uv_reflection_fragment=T.ShaderChunk.cube_uv_reflection_fragment
    .replace('texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) )','textureLod( envMap, uv, 0. )')
    .replace(/float mipF = fract\( mip \);/,'float nearMip=floor(mip+.5);return vec4(bilinearCubeUV(envMap,sampleDir,nearMip),1.);float mipF = fract( mip );');
  renderer.transmissionResolutionScale = 0.76;
  renderer.transmissionSamples = lite?4:1; /* 갤럭시: 알갱이 테두리 톱니 없애기(이 칩에선 시간 차이 없음) */
  // 부드러운 그림자(한 점에 25번 읽기) 대신 4번만 읽어 섞어요. 젤 너머로만 보여서 차이가 거의 없어요.
  if(lite){
    renderer.shadowMap.type=T.BasicShadowMap;
    if(!T.ShaderChunk.shadowmap_pars_fragment.includes('softStep'))T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replace(
      'shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );',`vec2 softStep=.9/shadowMapSize;
      shadow=.25*(texture2DCompare(shadowMap,shadowCoord.xy+softStep*vec2(-.4,-1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+softStep*vec2(1.,-.4),shadowCoord.z)
        +texture2DCompare(shadowMap,shadowCoord.xy+softStep*vec2(.4,1.),shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy+softStep*vec2(-1.,.4),shadowCoord.z));`);
  }
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 20);
  camera.position.z = 6;
  const ball = new T.Group();
  scene.add(ball);
  const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const tau = Math.PI * 2;
  function seededRandom(seed) {
    return () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  }
  const random = seededRandom(72719);
  function surfaceCanvas(w,h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return [c,c.getContext('2d')];
  }
  function texture(c) {
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  // Broad studio reflections and narrow softboxes give the wet edges a readable highlight.
  const [studio, light] = surfaceCanvas(512,256);
  const sky = light.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#f6e9d8'); sky.addColorStop(.53,'#948477'); sky.addColorStop(1,'#846951');
  light.fillStyle = sky; light.fillRect(0,0,512,256);
  light.fillStyle = '#fffdf7'; light.fillRect(40,35,95,57); light.fillRect(263,72,21,68);
  light.fillStyle = '#463f37'; light.fillRect(329,102,96,45);
  const env = texture(studio);
  env.mapping = T.EquirectangularReflectionMapping;
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(env).texture;
  pmrem.dispose(); env.dispose();
  function lights(s) {
    s.add(new T.HemisphereLight(0xfff9e9,0xb09572,.94));
    const key = new T.DirectionalLight(0xfff8eb,2.55);
    key.position.set(-3.5,5,4);
    key.castShadow = true;
    Object.assign(key.shadow.camera,{left:-1.5,right:1.5,top:1.5,bottom:-1.5,near:.2,far:12});
    key.shadow.mapSize.set(1024,1024);
    key.shadow.bias = -.00035;
    key.shadow.normalBias = .004;
    s.add(key);
    const rim = new T.DirectionalLight(0xffedce,1.1);
    rim.position.set(3,2,-2);
    s.add(rim);
  }
  lights(scene);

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
  const physical = settings => new T.MeshPhysicalMaterial(settings);
  const jelly = {roughness:.21,clearcoat:1,clearcoatRoughness:.105,ior:1.46,thickness:.25,envMapIntensity:1.05};
  const TABA=3,POMEGRANATE=4,DISC_MIX=5,MILK=6,SEQUIN=7,PINK=8,SAND=9,GEM=12,PEARL=13;
  const gelColors=[0x57c8af,0xa083d2,0xef81a8,0x73bce1];

  const logStrain=new Float64Array(9);
  const bulk=new T.Matrix3(),bulkNormal=new T.Matrix3();
  // A shallow corrugation bends a thin sand sheet after the bulk stretch.
  // Its height depends only on in-plane coordinates: the shear is invertible
  // and cannot collapse the gap between the two faces.
  const sheetU=V(),sheetV=V(),sheetLift=V();
  const sheetAxes={u:V(1,0,0),n:V(0,0,1)};
  const tensor=new T.Matrix3(),transpose=new T.Matrix3(),inverseTensor=new T.Matrix3();
  function principalAxis(m,axis){
    const prev=axis.clone(),e=m.elements;
    let col=0;
    for(let j=1;j<3;j++)if(e[j*4]>e[col*4])col=j;
    axis.set(e[3*col],e[3*col+1],e[3*col+2]);
    for(let k=0;k<7;k++)axis.applyMatrix3(m).normalize();
    if(axis.dot(prev)<0)axis.negate();
  }
  function prepareSheet(){
    sheetLift.set(0,0,0);
    if(mode!==SAND&&mode!==GEM)return;
    tensor.multiplyMatrices(bulk,transpose.copy(bulk).transpose());
    const {u,n}=sheetAxes;principalAxis(tensor,u);
    const major=Math.sqrt(u.dot(sheetU.copy(u).applyMatrix3(tensor)));
    if(major<1.22)return;
    principalAxis(inverseTensor.copy(tensor).invert(),n);
    n.addScaledVector(u,-u.dot(n)).normalize();
    sheetV.crossVectors(n,u).normalize();
    const width=Math.sqrt(sheetV.dot(sheetU.copy(sheetV).applyMatrix3(tensor)));
    sheetV.multiplyScalar(1/width);sheetU.copy(u).multiplyScalar(1/major);
    sheetLift.copy(n).multiplyScalar(.63*T.MathUtils.smoothstep(major,1.22,3.4));
  }
  const fieldUniforms={sheetU:{value:sheetU},sheetV:{value:sheetV},sheetLift:{value:sheetLift},bulk:{value:bulk},bulkNormal:{value:bulkNormal}};
  const warpSource=`
    uniform vec3 sheetU,sheetV,sheetLift;uniform mat3 bulk;uniform mat3 bulkNormal;
    vec3 warpMaterial(vec3 p,inout vec3 n){
      n=bulkNormal*n;p=bulk*p;
      if(dot(sheetLift,sheetLift)>0.){
        float u=dot(p,sheetU),v=dot(p,sheetV);
        float a=4.7*v+2.1*u+.7*u*u,b=2.8*v-2.4*u;
        float wa=.49+.18*u,du=.18*sin(a)+wa*cos(a)*(2.1+1.4*u)-.504*cos(b);
        float dv=4.7*wa*cos(a)+.21*2.8*cos(b);
        n-=dot(n,sheetLift)*(du*sheetU+dv*sheetV);
        p+=sheetLift*(wa*sin(a)+.21*sin(b));
      }
      return p;
    }`;
  function mapMaterial(p,out){
    out.copy(p).applyMatrix3(bulk);
    if(sheetLift.lengthSq()){
      const u=out.dot(sheetU),v=out.dot(sheetV);
      out.addScaledVector(sheetLift,(.49+.18*u)*Math.sin(4.7*v+2.1*u+.7*u*u)+.21*Math.sin(2.8*v-2.4*u));
    }
    return out;
  }
  function bindShader(shader){
    Object.assign(shader.uniforms,fieldUniforms);
    shader.vertexShader=warpSource+"\n"+shader.vertexShader.replace('#include <project_vertex>',`
      #ifdef USE_INSTANCING
        vec3 dummyNormal=vec3(0.,0.,1.);
        vec3 warped=warpMaterial((instanceMatrix*vec4(transformed,1.)).xyz,dummyNormal);
        transformed=transpose(mat3(instanceMatrix))*(warped-instanceMatrix[3].xyz)/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
      #endif
      #include <project_vertex>`).replace('#include <defaultnormal_vertex>',`
      #include <defaultnormal_vertex>
      #ifdef USE_INSTANCING
        vec3 materialNormal=mat3(instanceMatrix)*objectNormal;
        warpMaterial((instanceMatrix*vec4(position,1.)).xyz,materialNormal);
        transformedNormal=normalMatrix*materialNormal;
      #endif`);
  }

  // Refract each clear bead into the dyed volume beneath it. The rounded softbox
  // reflections stay in studio space while the cast shadow rolls over the gel.
  const beadGlass=new T.ShaderMaterial({
    uniforms:{...fieldUniforms,dye:{value:new T.Color(gelColors[0])},ruby:{value:0}},
    vertexShader:warpSource+`attribute float opticalDepth;varying float gelDepth;attribute vec3 seatNormal;varying vec3 beadNormal;varying vec3 bodyNormal;varying vec3 beadTint;varying vec2 bubbleUV;
      void main(){
        mat3 axes=mat3(instanceMatrix);
        // Only the bead's seat follows the squeeze; the bead itself stays a round sphere.
        vec3 seatDummy=vec3(0.,0.,1.);
        vec3 centre=warpMaterial(instanceMatrix[3].xyz,seatDummy);
        vec3 mappedNormal=normalize(axes*normal);
        vec3 mapped=centre+axes*position;
        beadNormal=normalMatrix*mappedNormal;
        beadTint=instanceColor;gelDepth=opticalDepth;
        bodyNormal=normalMatrix*seatNormal;
        // A tiny air inclusion is fixed inside the bead, so its parallax follows the roll.
        vec3 offset=position-vec3(.39,.26,-.23);
        bubbleUV=(normalMatrix*axes*offset).xy/length(axes[0]);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(mapped,1.);
      }`,
    fragmentShader:`varying float gelDepth;uniform vec3 dye;uniform float ruby;varying vec3 beadNormal;varying vec3 bodyNormal;varying vec3 beadTint;varying vec2 bubbleUV;
      float softbox(vec3 ray,vec3 axis,vec2 size){
        vec3 right=normalize(cross(vec3(0.,1.,0.),axis)),up=cross(axis,right);
        float forward=dot(ray,axis);
        vec2 q=abs(vec2(dot(ray,right),dot(ray,up))/max(.01,forward))-size;
        float d=length(max(q,0.))+min(max(q.x,q.y),0.);
        return step(.0,forward)*(1.-smoothstep(-.055,.065,d+.02));
      }
      void main(){
        vec3 n=normalize(beadNormal),body=normalize(bodyNormal);
        vec3 incident=vec3(0.,0.,-1.);
        vec3 ray=refract(incident,n,1./1.46),reflection=reflect(incident,n);
        float facing=clamp(n.z,0.,1.);
        float chordLength=-2.*dot(ray,n);
        vec3 exitNormal=normalize(n+ray*chordLength);
        vec3 through=refract(ray,-exitNormal,1.46);
        vec3 lamp=normalize(vec3(-.62,.78,.47));
        float lit=clamp(.62+.36*dot(body,lamp),.18,1.);
        float variation=beadTint.r;
        float focus=pow(max(0.,dot(n,normalize(vec3(.40,-.66,.60)))),8.);
        vec3 tint=mix(vec3(.96,1.,.98),dye*beadTint,.46);
        vec3 gel=pow(max(tint,vec3(.02)),vec3(.40+.76*chordLength));
        float caustic=smoothstep(-.36,.55,dot(through,normalize(vec3(.45,-.77,.23))));
        float contact=smoothstep(-.51,.36,dot(n,body));
        gel*=lit*(.42+.58*caustic+.27*max(0.,dot(n,lamp)))*(.66+.34*contact);
        gel+=vec3(.25,.40,.34)*focus;
        float fresnel=.034+.91*pow(1.-facing,3.3);
        vec3 room=mix(vec3(.024,.048,.055),vec3(.80,.89,.90),smoothstep(.08,.76,reflection.y));
        vec3 glass=mix(gel,room,fresnel);
        // A ruby bead absorbs green light along its longer central chord.
        // Shorter paths near the lower edge transmit the bright red caustic.
        if(ruby>.5){
          float chord=.48+.87*facing+.18*variation;
          vec3 juice=exp(-vec3(1.05,7.2,5.8)*chord)*beadTint;
          glass=juice*(.19+1.40*lit*lit)+vec3(.44,.006,.014)*focus*(.31+lit);
          glass=mix(glass,room,.014+.20*pow(1.-facing,4.));
        }
        if(ruby<-.5){
          vec3 pearl=mix(vec3(1.,.57,.70),vec3(.98,.23,.43),.54*chordLength);
          glass=pearl*(.38+.44*lit+.22*max(0.,dot(n,lamp)))*(.80+.20*contact);
          glass+=vec3(.36,.12,.19)*focus+.12*pow(1.-facing,2.);
        }
        float key=softbox(reflection,normalize(vec3(-.63,.74,.19)),vec2(.43,.19));
        float strip=softbox(reflection,normalize(vec3(.88,.17,-.38)),vec2(.076,.53));
        float bounce=softbox(reflection,normalize(vec3(-.33,-.57,-.72)),vec2(.37,.075));
        glass+=vec3(1.,.995,.95)*((1.25+fresnel)*key+1.05*strip+.70*bounce)*(.65+.35*lit);
        gl_FragColor=vec4(mix(glass,ruby>.5?vec3(.32,.027,.053):dye*.56,.25*gelDepth),1.-.30*gelDepth);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const rubyGlass=beadGlass.clone();
  Object.assign(rubyGlass.uniforms,fieldUniforms);
  rubyGlass.uniforms.ruby.value=1;
  const pinkGlass=beadGlass.clone();
  Object.assign(pinkGlass.uniforms,fieldUniforms);
  pinkGlass.uniforms.ruby.value=-1;pinkGlass.uniforms.dye.value.setHex(0xff96b6);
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
  // One mipmapped, periodic material tile stores grain relief, pigment and a
  // sparse population of mica facets. No per-grain animation or time uniform.
  function sandAtlas(){
    const cells=28,side=256,noise=seededRandom(15473);
    const seeds=Array.from({length:cells*cells},()=>({
      x:.09+.82*noise(),y:.09+.82*noise(),tone:noise(),mica:noise()>.84,angle:noise()*tau
    }));
    const bytes=new Uint8Array(side*side*4);
    for(let y=0;y<side;y++)for(let x=0;x<side;x++){
      const u=x*cells/side,v=y*cells/side,ix=Math.floor(u),iy=Math.floor(v);
      let near=9,nx=0,ny=0,site;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        const seed=seeds[((iy+j+cells)%cells)*cells+(ix+i+cells)%cells];
        const dx=u-ix-i-seed.x,dy=v-iy-j-seed.y,d=dx*dx+dy*dy;
        if(d<near){near=d;site=seed;nx=dx;ny=dy;}
      }
      const c=Math.cos(site.angle),s=Math.sin(site.angle);
      const flake=site.mica&&Math.abs(nx*c+ny*s)<.36&&Math.abs(ny*c-nx*s)<.26;
      const k=4*(y*side+x);
      bytes[k]=128+100*(flake?c:nx);bytes[k+1]=128+100*(flake?s:ny);
      bytes[k+2]=Math.round(255*Math.max(0,.15+.77*site.tone-.30*near));
      bytes[k+3]=flake?255:0;
    }
    const atlas=new T.DataTexture(bytes,side,side,T.RGBAFormat);
    atlas.wrapS=atlas.wrapT=T.RepeatWrapping;atlas.generateMipmaps=true;
    atlas.magFilter=T.LinearFilter;atlas.minFilter=T.LinearMipmapLinearFilter;atlas.needsUpdate=true;
    return atlas;
  }
  const grainAtlas=sandAtlas();
  function sandInclusions(shader){
    shader.uniforms.sandTile={value:grainAtlas};
    shader.vertexShader='varying vec3 grainSeat;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n grainSeat=(instanceMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 grainSeat;uniform sampler2D sandTile;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec4 sandSample=texture2D(sandTile,(grainSeat.xy+vec2(.41,-.63)*grainSeat.z)*1.85);
      vec3 sandFacet=normalize(normal+vec3(sandSample.rg-.5,0.));
      float micaGleam=pow(max(0.,dot(sandFacet,normalize(vec3(-.32,.47,.82)))),12.);
      outgoingLight*=.55+.93*sandSample.b;
      outgoingLight+=sandSample.a*(.17+1.65*micaGleam)*vec3(.89,.81,.98);
      #include <opaque_fragment>`);
  }
  function sandSkinMaterial(){
    return new T.ShaderMaterial({
      uniforms:{grainMap:{value:grainAtlas},amount:{value:1}},
      depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
      blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec3 restDirection;attribute float clarity;
        varying vec3 seat,local,N;varying float dent;
        void main(){seat=restDirection;local=position;N=normalMatrix*normal;dent=clarity;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform sampler2D grainMap;uniform float amount;
        varying vec3 seat,local,N;varying float dent;
        void main(){
          vec3 n=normalize(N),p=normalize(seat),w=pow(abs(p),vec3(6.));
          w/=dot(w,vec3(1.));
          vec4 grains=texture2D(grainMap,p.yz*1.56+.27)*w.x+
                      texture2D(grainMap,p.zx*1.56+.59)*w.y+
                      texture2D(grainMap,p.xy*1.56+.13)*w.z;
          vec2 slope=(grains.rg-.5)*1.9;
          vec3 facet=normalize(n+vec3(slope*.94,0.));
          vec3 lamp=normalize(vec3(-.54,.66,.56));
          float light=.46+.54*max(0.,dot(facet,lamp));
          float restArea=length(cross(dFdx(seat),dFdy(seat)));
          float area=length(cross(dFdx(local),dFdy(local)));
          float density=clamp(restArea/max(.00000001,area),.14,1.)*amount;
          float tone=smoothstep(.07,.91,grains.b);
          vec3 pigment=mix(vec3(.085,.024,.25),vec3(.59,.34,.81),tone);
          vec3 gel=mix(vec3(.78,.61,.88),pigment,.29+.71*density)*light;
          gel*=1.-.34*dent;
          float flash=pow(max(0.,dot(facet,normalize(vec3(-.26,.35,.89)))),12.);
          float bounce=pow(max(0.,dot(facet,normalize(vec3(.55,.15,.82)))),20.);
          gel+=grains.a*(.23+flash*3.7+bounce*2.2)*mix(vec3(.82,.66,1.),vec3(1.,.89,.76),tone);
          gl_FragColor=vec4(gel,clamp(.34+.63*density,0.,1.)*sqrt(amount));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
  }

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
  function polishedFacets(shader){
    shader.vertexShader='varying vec3 gemPoint,gemEye;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      gemPoint=transformed;
      #ifdef USE_INSTANCING
        gemEye=normalize(transpose(mat3(modelViewMatrix)*mat3(instanceMatrix))*vec3(0.,0.,1.));
      #else
        gemEye=normalize(transpose(mat3(modelViewMatrix))*vec3(0.,0.,1.));
      #endif
      #include <project_vertex>`);
    shader.fragmentShader='varying vec3 gemPoint,gemEye;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      // The flat table shows a refracted image of the lower angled cuts.
      vec3 eyeRay=normalize(gemEye);
      vec2 path=gemPoint.xy-eyeRay.xy*(.22+.17*gemPoint.z);
      float sector=atan(path.y,path.x)*1.59155;
      float facetEdge=abs(fract(sector)-.5)*2.;
      float bevel=step(.37+.46*facetEdge,length(path));
      float az=(floor(sector)+.5+.47*bevel)*.628319;
      vec3 wall=normalize(vec3(cos(az),sin(az),.55+.78*bevel));
      vec3 mirror=reflect(-eyeRay,wall);
      float dark=smoothstep(-.46,.52,mirror.y+.38*mirror.x);
      float stripe=1.-smoothstep(.09,.23,abs(mirror.x+.17*mirror.y-.28));
      vec3 ray=reflect(-normalize(vViewPosition),normal);
      float face=.5+.5*dot(normal,normalize(vec3(-.41,.68,.61)));
      float flash=smoothstep(.79,.94,dot(ray,normalize(vec3(-.48,.74,.44))));
      float neutral=smoothstep(.44,.76,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
      vec3 foil=.53+.47*cos(vec3(0.,2.10,4.20)+5.*mirror.x+3.*ray.y);
      vec3 crystal=diffuseColor.rgb*(.085+.76*dark+.94*stripe)*(.37+.79*face);
      crystal+=foil*(.025+.27*neutral)*(.10+.75*stripe);
      outgoingLight=.24*outgoingLight+crystal+vec3(1.,.98,.94)*flash*1.12;
      #include <opaque_fragment>`);
  }

  function nacre(shader){
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 eye=normalize(vViewPosition),reflection=reflect(-eye,normal);
      float angle=clamp(dot(eye,normal),0.,1.);
      float silver=smoothstep(-.38,.68,normal.y-.24*normal.x);
      float orient=sin(6.9*angle+.8*reflection.x);
      vec3 pearlBase=mix(vec3(.27,.21,.24),vec3(.98,.93,.91),silver);
      pearlBase+=vec3(.105,-.009,.045)*orient+.075*vec3(.22,.54,.55)*(1.-orient);
      vec2 window=(reflection.xy-vec2(-.42,.61))/vec2(.22,.15);
      float glint=exp(-dot(window,window));
      float luster=pow(1.-angle,2.)*(.68+.32*reflection.y);
      outgoingLight=.19*outgoingLight+pearlBase*diffuseColor.rgb*(.48+.53*angle)+vec3(.46,.33,.41)*luster+vec3(1.8,1.65,1.66)*glint;
      #include <opaque_fragment>`);
  }

  const pieces=[
    {geo:bananaGeometry(),mat:physical({map:bananaTexture(),vertexColors:true,roughness:.36,clearcoat:.65,clearcoatRoughness:.17,envMapIntensity:.55}),size:.156,count:520,core:0xb99755},
    {geo:cubeGeometry(),mat:physical({...jelly,color:0xc32b24,roughness:.19,clearcoat:.75}),size:.123,count:364,core:0xa71d12},
    {geo:roseGeometry(),mat:physical({...jelly,color:0xb71e32,vertexColors:true,roughness:.23,clearcoat:.78}),size:.163,count:410,core:0x8f0c1a},
    {geo:new T.SphereGeometry(1,16,12),mat:beadGlass,
      size:.084,count:1180,core:gelColors[0]},
    {geo:new T.SphereGeometry(1,12,8),mat:rubyGlass,size:.094,count:960,core:0x65091a},
    {geo:disc,mat:physical({...jelly,color:0xfff9eb,roughness:.26}),size:.176,count:305,core:0xe6bf83},
    {geo:straw,mat:physical({...jelly,color:0xffffff,roughness:.29}),size:.088,count:405,core:0xf6f0df},
    {geo:sequin,mat:physical({color:0xffffff,metalness:.43,roughness:.21,clearcoat:.86,iridescence:.92,iridescenceIOR:1.36,iridescenceThicknessRange:[150,375]}),size:.058,count:870,core:0xfff4df},
    {geo:new T.SphereGeometry(1,14,10),mat:pinkGlass,size:.104,count:825,core:0xf2a5ba},
    {geo:new T.IcosahedronGeometry(1,0),mat:physical({color:0xffffff,roughness:.23,metalness:.16,clearcoat:1}),
      size:.072,count:2304,core:0x8156b0,makerShader:sandInclusions},
    ...[false,true].map(rose=>({loose:true,rose,geo:new T.SphereGeometry(1,24,16),
      mat:waterBeadMaterial(T),size:.217,count:68,core:rose?0xffb9bf:0xece5df})),
    {gems:true,bowlMix:true,geo:gemGeometry(),mat:physical({color:0xffffff,roughness:.105,metalness:.34,clearcoat:1,
      clearcoatRoughness:.065,iridescence:.31,iridescenceIOR:1.47,iridescenceThicknessRange:[130,340]}),
      size:.226,count:124,core:0xf5e8ed,makerShader:polishedFacets},
    {pearls:true,bowlMix:true,geo:new T.SphereGeometry(1,20,14),
      mat:physical({color:0xffffff,roughness:.21,metalness:.32,clearcoat:.75,iridescence:.27,iridescenceIOR:1.30}),
      size:.107,count:147,core:0xffa8c2,makerShader:nacre}
  ];
  const basis=new T.Matrix4();
  function bodyRadius(n){
    const {x,y,z}=n;
    return 1+.023*(x*x-y*y)+.035*Math.sin(3.7*x+1.5*z+.3)*Math.sin(3.1*y-1.9*z+.8)
      +.014*Math.sin(5.1*z-2.8*x+.7)*Math.cos(3.6*x+2.4*y);
  }
  function randomDirection(rng=random){
    const y=2*rng()-1,a=tau*rng(),r=Math.sqrt(1-y*y);
    return V(r*Math.cos(a),y,r*Math.sin(a));
  }
  // Vary the Poisson exclusion distance to leave gel patches and packed clusters.
  function scatter(count){
    const pitch=Math.sqrt(4*Math.PI/count);
    const clearings=Array.from({length:6},()=>({n:randomDirection(),r:pitch*(.68+.45*random())}));
    const clusters=Array.from({length:8},()=>randomDirection());
    const placed=[];
    while(placed.length<count){
      let n,radius,attempt=0;
      do{
        n=randomDirection();
        if(clearings.some(g=>n.distanceToSquared(g.n)<g.r*g.r))continue;
        let proximity=0;
        for(const c of clusters)proximity=Math.max(proximity,1-n.distanceToSquared(c)/.18);
        radius=pitch*(.412-.115*proximity);
        // Ease the exclusion distance locally as the surface fills up.
        const clearance=Math.max(.78,1-attempt++*.0015);
        if(placed.every(other=>n.distanceToSquared(other.n)>=((radius+other.radius)*clearance)**2))break;
      }while(true);
      placed.push({n,radius});
    }
    for(const sample of placed){
      const offset=randomDirection();
      offset.addScaledVector(sample.n,-sample.n.dot(offset));
      sample.n.addScaledVector(offset,pitch*.11*random()).normalize();
    }
    return placed;
  }
  function packVolume(count){
    // Equal-volume radial strata keep the centre filled. Choose direction in
    // 3-D against prior centres, including particles at neighbouring depths.
    const radii=Array.from({length:count},(_,i)=>.96*Math.cbrt((i+random())/count));
    for(let i=count-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [radii[i],radii[j]]=[radii[j],radii[i]];
    }
    const centres=[],samples=[],flat=new Float64Array(3*count);
    for(const radius of radii){
      let best,clearance=-1;
      for(let trial=0;trial<12;trial++){
        const point=randomDirection().multiplyScalar(radius);
        let near=Infinity;
        const px=point.x,py=point.y,pz=point.z;
        for(let k=0,end=3*centres.length;k<end;k+=3){
          const ex=px-flat[k],ey=py-flat[k+1],ez=pz-flat[k+2],d=ex*ex+ey*ey+ez*ez;
          if(d<near){near=d;if(near<=clearance)break;}
        }
        if(near>clearance){best=point;clearance=near;}
      }
      flat[3*centres.length]=best.x;flat[3*centres.length+1]=best.y;flat[3*centres.length+2]=best.z;centres.push(best);
      const tilt=new T.Quaternion().setFromEuler(new T.Euler((random()-.5)*3.8,(random()-.5)*2.8,random()*tau));
      samples.push({n:best.clone().normalize(),tilt,radius,shade:random()});
    }
    // Filament and surface-detail indices refer to this outer prefix.
    return samples.sort((a,b)=>b.radius-a.radius);
  }
  const tints=[
    [0xf1d99d,0xfffcde],[0xffb58b,0xe785ac],[0xe79aa8,0xffc49e],[0xebfff5,0xfff1eb],[0xf2b8e2,0xffdfbe],[0xffffff,0xfff7dc],[0x477934,0x8daf60],[0xff84ab,0xffdc79],[0xffdee7,0xffaac6],[0x7454aa,0xb68bcd],[0xffffff,0xfffbf4],[0xffffff,0xffa0ac],[0xffffff,0xffffff],[0xfff9f4,0xf4e8ee]
  ];
  // The gel refracts an offscreen pass containing the embedded pieces. Only
  // the interface composites them onto the worktop, including at grazing angles.
  function showThroughGel(mesh){
    const count=mesh.isInstancedMesh?mesh.count:mesh.geometry.drawRange.count;
    mesh.onBeforeRender=r=>{
      const visibleCount=r.getRenderTarget()?(mesh.userData.fillCount??count):0;
      if(mesh.isInstancedMesh)mesh.count=visibleCount;
      else mesh.geometry.drawRange.count=visibleCount;
    };
    mesh.onAfterRender=()=>{
      if(mesh.isInstancedMesh)mesh.count=mesh.userData.fillCount??count;
      else mesh.geometry.drawRange.count=count;
    };
  }
  pieces.forEach((s,mode)=>{
    s.samples=mode===SEQUIN?scatter(s.count).map(({n})=>{
      const tilt=new T.Quaternion().setFromUnitVectors(V(0,0,1),n);
      tilt.multiply(new T.Quaternion().setFromEuler(new T.Euler((random()-.5)*.65,(random()-.5)*.65,random()*tau)));
      return {n,tilt,radius:.960+.010*random(),shade:random()};
    }):packVolume(s.count);
    s.surface=s.samples.filter(a=>a.radius>.80);

    s.opticalDepth=new T.InstancedBufferAttribute(new Float32Array(s.samples.length),1).setUsage(T.DynamicDrawUsage);
    s.geo.setAttribute('opticalDepth',s.opticalDepth);
    // 12/23 갤럭시: 겹쳐서 안 보이는 알갱이까지 칠하느라 느렸어요. 맨 앞 깊이만 먼저 그리고 보이는 점만 색칠해요.
    // (three는 재질 번호 순으로 그려서, 본 재질을 나중에 만들어 뒤에 오게 해요.)
    const solid=lite&&mode!==0&&mode!==2&&!s.loose&&mode!==TABA&&mode!==POMEGRANATE&&mode!==PINK;
    let veil=null;
    if(solid){
      veil=new T.MeshBasicMaterial({colorWrite:false,side:s.mat.side,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1});
      if(!s.bowlMix)veil.onBeforeCompile=bindShader;
      s.mat=s.mat.clone();
    }
    if(s.bowlMix)s.mat.onBeforeCompile=s.makerShader;
    else if(!s.loose&&mode!==TABA&&mode!==POMEGRANATE&&mode!==PINK)s.mat.onBeforeCompile=shader=>{
      shader.vertexShader='attribute float opticalDepth;varying float gelDepth;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n gelDepth=opticalDepth;');
      // Light transmitted through the red flesh gathers along rounded edges.
      const scatterLight=mode!==1&&mode!==2?'':`
        float edgeGlow=pow(1.-abs(dot(normal,normalize(vViewPosition))),1.6);
        outgoingLight+=diffuseColor.rgb*vec3(.66,.19,.22)*(.08+edgeGlow*.50);
      `;
      shader.fragmentShader='varying float gelDepth;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
        scatterLight+'outgoingLight=mix(outgoingLight,diffuseColor.rgb*.58+vec3(.25,.19,.16),.32*gelDepth);\n#include <opaque_fragment>\n gl_FragColor.a=1.-.30*gelDepth;');
      bindShader(shader);
    };
    s.mesh=new T.InstancedMesh(s.geo,s.mat,s.samples.length);
    if(veil){s.geo.clearGroups();s.geo.addGroup(0,Infinity,0);s.geo.addGroup(0,Infinity,1);s.mesh.material=[veil,s.mat];}
    if(mode===TABA||mode===POMEGRANATE||mode===PINK){
      s.seatNormals=new T.InstancedBufferAttribute(new Float32Array(3*s.samples.length),3).setUsage(T.DynamicDrawUsage);
      s.geo.setAttribute('seatNormal',s.seatNormals);
    }
    s.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if(mode<TABA){
      const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});depth.onBeforeCompile=bindShader;
      s.mesh.customDepthMaterial=depth;
    }
    s.mesh.castShadow=s.mesh.receiveShadow=mode<TABA;
    s.mesh.frustumCulled=false;
    const [cool,warm]=tints[mode].map(hex=>new T.Color(hex));
    const cubePose=mode===1||s.gems?new T.Mesh(s.geo,s.mat):null;
    // A prefix of the draw buffer spans all depths, even for a half-filled recipe.
    const slots=Array.from({length:s.count},(_,i)=>i),shuffle=seededRandom(501+mode);
    for(let j=slots.length-1;j>0;j--){const k=Math.floor(shuffle()*(j+1));[slots[j],slots[k]]=[slots[k],slots[j]];}
    s.samples.forEach((sample,index)=>{
      const i=sample.slot=slots[index];
      const rng=random;
      const tint=cool.clone().lerp(warm,rng()).multiplyScalar(.91+.10*sample.shade);
      if(mode===SAND&&sample.shade>.88)tint.setHex(sample.shade>.97?0xe7d9fa:0xb9a0da);
      if(mode===DISC_MIX)tint.setHex(discColor(sample.shade)).multiplyScalar(.94+.08*rng());
      if(mode===SEQUIN)tint.setHex(sequinColor(sample.n,sample.shade));
      if(s.loose)tint.setHex(s.rose&&sample.shade>.38?(sample.shade>.78?0xffc4ce:0xffdade):0xfffaf2);
      if(s.pearls)sample.pearlScale=.44+.85*sample.shade**1.45;
      if(s.gems){
        sample.exposed=sample.radius>.80&&i%3!==1;sample.cut=i%4;sample.gemSize=s.size*(.89+.20*rng());
        tint.setHex(gemTones[Math.floor(rng()*gemTones.length)]);
        if(sample.radius>.70){
          sample.tilt.setFromUnitVectors(V(0,0,1),sample.n).multiply(new T.Quaternion().setFromEuler(new T.Euler((rng()-.5)*1.05,(rng()-.5)*.9,rng()*tau)));
        }
      }
      s.mesh.setColorAt(i,tint);
      const mount=new T.Matrix4().makeRotationFromQuaternion(sample.tilt).scale(V(s.size,s.size,s.size));
      // Bind the entire solid, including the most protruding rim or petal, below the skin.
      const offset=V(),radius=mode===SEQUIN?.972:.976;
      const positions=s.geo.attributes.position,morph=s.geo.morphAttributes.position?.[0];
      const influence=mode===1&&rng()<.52?.5+.5*rng():0;
      const target=V();
      for(let j=0;j<positions.count;j++){
        offset.fromBufferAttribute(positions,j);
        if(s.gems&&sample.cut)offset.fromBufferAttribute(s.geo.morphAttributes.position[sample.cut-1],j);
        else if(morph)offset.lerp(target.fromBufferAttribute(morph,j),influence);
        offset.applyMatrix4(mount);
        const reach=sample.n.dot(offset);
        sample.radius=Math.min(sample.radius,Math.sqrt(radius*radius-offset.lengthSq()+reach*reach)-reach);
      }
      if(sample.exposed)sample.radius=.875+.025*rng();
      sample.bind=sample.n.clone().multiplyScalar(sample.radius);
      sample.site=sample.n;sample.seat=V();sample.outward=sample.n.clone();
      s.mesh.setMatrixAt(i,mount.setPosition(sample.bind));
      if(s.seatNormals)s.seatNormals.setXYZ(i,sample.n.x,sample.n.y,sample.n.z);
      if(cubePose){
        if(s.gems)cubePose.morphTargetInfluences.forEach((_,j,weights)=>weights[j]=Number(j+1===sample.cut));
        else cubePose.morphTargetInfluences[0]=influence;
        s.mesh.setMorphAt(i,cubePose);
      }
    });
    s.mesh.instanceMatrix.needsUpdate=true;
    if(cubePose)s.mesh.morphTexture.needsUpdate=true;
    s.mesh.visible=mode===TABA;if(!s.loose&&!s.bowlMix)showThroughGel(s.mesh);ball.add(s.mesh);
  });
  const coreGeo=new T.SphereGeometry(1,64,40);
  const directions=coreGeo.attributes.position.clone();
  const clayVertices=coreGeo.attributes.position.setUsage(T.DynamicDrawUsage);
  const coreClarity=new T.BufferAttribute(new Float32Array(directions.count),1).setUsage(T.DynamicDrawUsage);
  coreGeo.setAttribute('clarity',coreClarity);
  const retainedDensity=new T.BufferAttribute(new Float32Array(directions.count).fill(1),1);
  coreGeo.setAttribute('retainedDensity',retainedDensity);
  // The inner volume supplies the refracted colour sampled through the clear outer beads.
  const gelVolume=new T.Mesh(coreGeo,new T.ShaderMaterial({
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
    blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
    uniforms:{mallow:{value:0},dye:{value:new T.Color(gelColors[0])},gripPlane:{value:new T.Vector4()},drawnSpan:{value:new T.Vector4()},extension:{value:0}},
    vertexShader:`attribute vec3 restDirection;attribute float clarity;attribute float retainedDensity;varying float pigment;uniform vec4 gripPlane;varying float band;varying float clearGel;varying vec3 surface;varying vec3 local;
      void main(){pigment=retainedDensity;clearGel=clarity;surface=normalize(normalMatrix*normal);local=position;band=dot(restDirection,gripPlane.xyz)-gripPlane.w;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float mallow;varying float pigment;uniform vec3 dye;uniform vec4 drawnSpan;uniform vec4 gripPlane;uniform float extension;varying float band;varying float clearGel;varying vec3 surface;varying vec3 local;
      void main(){
        vec3 n=normalize(surface);
        float thickness=sqrt(max(.0,n.z));
        float light=dot(n,normalize(vec3(-.54,.72,.42)));
        float scatter=.5+.5*sin(local.y*7.+local.x*3.+sin(local.z*6.));
        vec3 medium=mix(dye*.44,dye*1.18+.04,.48+.41*light+.08*scatter);
        vec3 rim=mix(dye,vec3(1.,.94,.80),.50);
        float neck=1.-smoothstep(.17,.42,abs(band));
        float span=drawnSpan.w;
        float x=dot(local,drawnSpan.xyz)-gripPlane.w-.5*span;
        float sheet=1.-smoothstep(.22*span,.48*span+.04,abs(x));
        float density=pigment*(1.-max(neck,sheet)*smoothstep(.06,.72,extension))*(1.-.73*clearGel);
        vec3 clay=mix(rim,medium,thickness);
        float sheen=pow(max(0.,dot(n,normalize(vec3(-.32,.48,.82)))),27.);
        clay+=vec3(.35,.32,.27)*sheen;
        gl_FragColor=mallow>.5?vec4(mix(vec3(.48,.37,.34),vec3(1.,.955,.89),smoothstep(-.5,.72,light))*(1.-.31*clearGel)+.14*sheen,1.):vec4(mix(clay,vec3(.65,.53,.45),.25),.19+.20*density);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  coreGeo.setAttribute('restDirection',directions);
  gelVolume.renderOrder=-.5;gelVolume.frustumCulled=false;
  gelVolume.material.side=T.BackSide;gelVolume.material.depthWrite=false;
  showThroughGel(gelVolume);
  ball.add(gelVolume);
  const regularCore=gelVolume.material,sandCore=sandSkinMaterial();
  const coatGeo=new T.SphereGeometry(1,64,40);
  const coatDirections=directions;
  const coatPosition=coatGeo.attributes.position;
  coatPosition.setUsage(T.DynamicDrawUsage);
  const pathLength=new T.BufferAttribute(new Float32Array(coatPosition.count),1);
  coatGeo.setAttribute('gelPath',pathLength);
  const contactShade=new T.BufferAttribute(new Float32Array(coatPosition.count),1).setUsage(T.DynamicDrawUsage);
  coatGeo.setAttribute('contactShade',contactShade);
  function rubberGrain(){
    const [c,g]=surfaceCanvas(512,256),rng=seededRandom(21735);
    g.fillStyle='#505050';g.fillRect(0,0,c.width,c.height);
    for(let i=0;i<1800;i++){
      const lat=Math.asin(2*rng()-1),y=(.5-lat/Math.PI)*c.height,x=rng()*c.width;
      const radius=1.2+2.4*rng(),stretch=1/Math.max(.12,Math.cos(lat));
      const strength=.14+.32*rng();
      for(const offset of [0,x<256?512:-512]){
        if(offset&&Math.min(x,512-x)>radius*stretch)continue;
        g.save();g.translate(x+offset,y);g.scale(stretch,1);
        const grad=g.createRadialGradient(0,0,0,0,0,radius);
        grad.addColorStop(0,'rgba(236,236,236,'+strength+')');grad.addColorStop(1,'rgba(236,236,236,0)');
        g.fillStyle=grad;g.fillRect(-radius,-radius,radius*2,radius*2);g.restore();
      }
    }
    const tex=new T.CanvasTexture(c);tex.wrapS=T.RepeatWrapping;return tex;
  }
  const milkAmount={value:0};
  // 12/23 갤럭시 탭 A7(Adreno 610): material.diffuseColor를 넘기면 칩이 빨강·초록을 0으로 만들어 공이 새파래져요.
  // 이 젤은 metalness가 0이라 diffuseColor.rgb가 같은 값이에요.
  const transmissionStep=T.ShaderChunk.transmission_fragment.replace('material.roughness, material.diffuseColor','material.roughness, diffuseColor.rgb');
  // 12/23 갤럭시 탭 A7: three의 긴 유리 계산이 한 장 시간의 절반 이상 → 안드로이드에선 이 젤에 쓰이는 식만 남겨요.
  // (transmission 1이라 확산광은 안 보이고, 투과·반사·코팅 식은 three와 같아요.)
  const liteChunks={
    lights_physical_fragment:`PhysicalMaterial material;
      material.diffuseColor=diffuseColor.rgb;
      material.roughness=max(roughnessFactor,.0525);
      material.ior=ior;
      material.specularF90=1.;
      material.specularColor=vec3(pow2((ior-1.)/(ior+1.)));
      #ifdef USE_CLEARCOAT
      material.clearcoat=saturate(clearcoat);
      material.clearcoatRoughness=max(clearcoatRoughness,.0525);
      material.clearcoatF0=vec3(.04);
      material.clearcoatF90=1.;
      #endif`,
    lights_fragment_begin:`vec3 geometryViewDir=normalize(vViewPosition);
      vec3 mirrored=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
      float roomMip=floor(clamp(roughnessToMip(material.roughness),cubeUV_m0,CUBEUV_MAX_MIP)+.5);
      vec3 roomLight=bilinearCubeUV(envMap,envMapRotation*mirrored,roomMip)*envMapIntensity;
      vec3 gelMirror=EnvironmentBRDF(normal,geometryViewDir,material.specularColor,1.,material.roughness);
      reflectedLight.indirectSpecular=roomLight*gelMirror;
      #ifdef USE_CLEARCOAT
      vec3 geometryClearcoatNormal=clearcoatNormal;
      clearcoatSpecularIndirect=roomLight*EnvironmentBRDF(clearcoatNormal,geometryViewDir,material.clearcoatF0,1.,material.clearcoatRoughness);
      #endif`,
    lights_fragment_maps:'',lights_fragment_end:'',aomap_fragment:''};
  const liteTransmission=`material.transmissionAlpha=1.;
      material.thickness = thickness;
      material.attenuationColor=attenuationColor;
      vec3 bent=normalize(refract(-geometryViewDir,normal,1./material.ior))*material.thickness*length(modelMatrix[0].xyz);
      vec4 leaving=projectionMatrix*vec4(bent-vViewPosition,1.);
      vec4 seen=getTransmissionSample(leaving.xy/leaving.w*.5+.5,material.roughness,material.ior);
      vec3 tinted=diffuseColor.rgb*volumeAttenuation(length(bent),attenuationColor,attenuationDistance);
      material.transmissionAlpha=1.-(1.-seen.a)*(tinted.r+tinted.g+tinted.b)/3.;
      totalDiffuse=(1.-gelMirror)*tinted*seen.rgb;`;
  // 직접 꾸민 공(색칠된 껍질)은 속이 덜 비쳐서 원래 식을 써요.
  const gelTransmission=lite?'\n#ifdef USE_COLOR\n'+transmissionStep+'\n#else\n'+liteTransmission+'\n#endif\n':transmissionStep;
  const liteGel=code=>{
    if(!lite)return code;
    for(const name in liteChunks)code=code.replace('#include <'+name+'>','\n#ifdef USE_COLOR\n'+T.ShaderChunk[name]+'\n#else\n'+liteChunks[name]+'\n#endif\n');
    return code;
  };
  const wetGel=physical({color:0xffffff,transparent:true,transmission:1,thickness:.185,ior:1.41,
    attenuationColor:0xffeabf,attenuationDistance:1.4,roughness:.054,bumpMap:rubberGrain(),bumpScale:.022,clearcoat:1,
    clearcoatRoughness:.085,envMapIntensity:.86});
  wetGel.onBeforeCompile=shader=>{
    shader.uniforms.milkAmount=milkAmount;
    shader.vertexShader='attribute float contactShade; varying float well; attribute float gelPath; varying float pathScale;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pathScale=gelPath; well=contactShade;');
    shader.fragmentShader=`uniform float milkAmount; varying float well; varying float pathScale;
      float studioStrip(vec3 ray,vec3 axis,vec2 size){
        vec3 across=normalize(cross(vec3(0.,1.,0.),axis));
        vec3 vertical=cross(axis,across);
        vec2 uv=vec2(dot(ray,across),dot(ray,vertical))/max(.01,dot(ray,axis));
        vec2 edge=abs(uv)-size;
        float dist=length(max(edge,0.))+min(max(edge.x,edge.y),0.);
        return step(0.,dot(ray,axis))*(1.-smoothstep(-.025,.05,dist));
      }
`+shader.fragmentShader;
    // Only the outer interface refracts. Its sampler contains all the inclusions.
    const optics=T.ShaderChunk.transmission_pars_fragment.replace(
      'return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );',
      `float depthLod=smoothstep(.50,1.75,pathScale);
       vec4 under=textureLod(transmissionSamplerMap,fragCoord,max(0.,lod-.45)+.83*depthLod);
       if(under.a>.67){
         float depth=clamp((1.-under.a)/.30,0.,1.);
         vec3 diffused=textureLod(transmissionSamplerMap,fragCoord,.15+2.30*depth).rgb;
         vec3 piece=mix(under.rgb,diffused,depth);
         return vec4(mix(piece,vec3(.93,.94,.84),milkAmount*(.22+.77*smoothstep(.0,.43,depth))),1.);
       }
       float backed=clamp(under.a,0.,1.);
       vec3 substrate=under.rgb/max(.001,backed);
       under.rgb=mix(vec3(.91,.83,.68),substrate,smoothstep(.02,.72,backed));
       return vec4(mix(under.rgb,vec3(.93,.94,.84),milkAmount),mix(backed,1.,milkAmount));`);
    shader.fragmentShader=liteGel(shader.fragmentShader)
      .replace('#include <transmission_pars_fragment>',optics)
      .replace('#include <transmission_fragment>',gelTransmission.replaceAll(
        'material.thickness = thickness;', 'material.thickness = thickness * pathScale * (1.-.74*well) * mix(.34,1.,smoothstep(.02,.68,normal.z));'))
      .replace('#include <opaque_fragment>',`
        vec3 ray=reflect(vec3(0.,0.,-1.),normal);
        float window=studioStrip(ray,normalize(vec3(-.63,.81,.52)),vec2(.36,.084));
        float sill=studioStrip(ray,normalize(vec3(-.64,.56,.40)),vec2(.30,.023));
        float edge=studioStrip(ray,normalize(vec3(.89,.12,-.45)),vec2(.045,.56));
        float highlight=(.47*window+.40*sill+.56*edge)*(1.+.25*well);
        float softLight=clamp(.65+.40*dot(normal,normalize(vec3(-.50,.68,.53))),.26,1.);
        outgoingLight*=mix(1.,softLight,milkAmount*.85)*(1.-.33*well);
        outgoingLight+=vec3(1.,.99,.96)*highlight;
        float grazing=1.-smoothstep(.0,.52,abs(normal.z));
        float clearEdge=grazing*(1.-.58*material.transmissionAlpha);
        float reflectedRoom=.5+.5*ray.y;
        outgoingLight=mix(outgoingLight,vec3(.13,.15,.14)+.15*material.attenuationColor+.55*reflectedRoom,.60*clearEdge);
        outgoingLight+=vec3(.94,.98,1.)*clearEdge*(.09+.56*window+.40*edge);
        material.transmissionAlpha=max(material.transmissionAlpha,.18+.58*clearEdge+.58*min(1.,highlight));
        #include <opaque_fragment>`);
  };
  const wrapGeo=coatGeo;
  const coat=new T.Mesh(wrapGeo,wetGel);
  // Exposed slime has one wet interface. The ball has the thicker, continuous
  // clear-rubber rim and a second specular reflection across the contents.
  const bareGel=wetGel.clone();
  bareGel.thickness=.065;bareGel.roughness=.13;bareGel.clearcoat=0;
  bareGel.bumpScale=.013;bareGel.attenuationDistance=2.4;
  bareGel.onBeforeCompile=shader=>{
    wetGel.onBeforeCompile(shader);
    shader.fragmentShader=shader.fragmentShader
      .replace('float clearEdge=grazing*','float clearEdge=.12*grazing*')
      .replace('float highlight=(', 'float highlight=.32*(');
  };
  coatGeo.boundingSphere=new T.Sphere(V(),5.4);wrapGeo.boundingSphere=coatGeo.boundingSphere;
  coat.frustumCulled=false;coat.renderOrder=1;ball.add(coat);
  // Smooth overlapping menisci, cached once per material. Valleys hold more
  // free gel and can well up when the inclusions move apart.
  function coatProfile(index){
    const s=pieces[index];
    if(s.coatProfile)return s.coatProfile;
    const radius=new Float32Array(coatPosition.count),gap=new Float32Array(radius.length);
    const paths=new Float32Array(radius.length);
    const n=V(),pitch=s.size*1.34;
    for(let i=0;i<radius.length;i++){
      n.fromBufferAttribute(directions,i);
      let contact=0,ridge=0;
      for(const a of s.surface){
        if(a.slot>=(s.mesh.userData.fillCount??s.count))continue;
        const d=n.distanceToSquared(a.n)/(pitch*pitch);
        if(d>=1.55)continue;
        const bed=1-T.MathUtils.smoothstep(d,.18,.85);
        contact=Math.max(contact,bed);
        ridge=Math.max(ridge,Math.exp(-((d-.65)**2)/.046));
      }
      // The clay dips under each foot and wells up just beyond its edge.
      radius[i]=bodyRadius(n)-.035*s.size*contact+.016*s.size*ridge;
      gap[i]=1-contact;
      paths[i]=.52+.24*gap[i];
    }
    return s.coatProfile={radius,gap,paths};
  }
  const seamNormal=V(),neighborNormal=V();
  function updateSurfaceNormals(geometry){
    const attribute=geometry.attributes.normal,N=attribute.array,P=geometry.attributes.position.array,I=geometry.index.array;
    N.fill(0);
    for(let q=0;q<I.length;q+=3){
      const a=3*I[q],b=3*I[q+1],c=3*I[q+2],bx=P[b],by=P[b+1],bz=P[b+2];
      const ux=P[c]-bx,uy=P[c+1]-by,uz=P[c+2]-bz,wx=P[a]-bx,wy=P[a+1]-by,wz=P[a+2]-bz;
      const x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx;
      N[a]+=x;N[a+1]+=y;N[a+2]+=z;N[b]+=x;N[b+1]+=y;N[b+2]+=z;N[c]+=x;N[c+1]+=y;N[c+2]+=z;
    }
    for(let k=0;k<N.length;k+=3){const l=1/(Math.sqrt(N[k]*N[k]+N[k+1]*N[k+1]+N[k+2]*N[k+2])||1);N[k]*=l;N[k+1]*=l;N[k+2]*=l;}
    // SphereGeometry duplicates positions along its UV seam and at the poles.
    // Both sides must extrude in the same direction to keep the skin closed.
    const {widthSegments:w,heightSegments:h}=geometry.parameters;
    for(let y=0;y<=h;y++){
      const first=3*y*(w+1),last=first+3*w,step=y===0||y===h?3:3*w;
      let sx=0,sy=0,sz=0;
      for(let k=first;k<=last;k+=step){sx+=N[k];sy+=N[k+1];sz+=N[k+2];}
      const l=1/(Math.sqrt(sx*sx+sy*sy+sz*sz)||1);
      for(let k=first;k<=last;k+=step){N[k]=sx*l;N[k+1]=sy*l;N[k+2]=sz*l;}
    }
    attribute.needsUpdate=true;
  }
  function updateCoat(){
    const profile=coatProfile(mode);
    prepareField();
    dents.frame(bulk,1.03,.16);
    const frameBody=true;
    let xMin=Infinity,xMax=-Infinity,yMin=Infinity,yMax=-Infinity,footX=0;
    for(let i=0;i<coatPosition.count;i++){
      v.fromBufferAttribute(directions,i);
      const contact=dents.sample(v,dentOffset);
      const radius=mode===GEM?.937+.38*(profile.radius[i]-1)+.047*(1-profile.gap[i])+.018*Math.sin(4*v.x+2*v.y)*Math.cos(4*v.z-v.y):1.023+.19*(profile.radius[i]-1)+(.007+.009*contact)*(1-profile.gap[i]);
      mapMaterial(p.copy(v).multiplyScalar(radius).add(dentOffset),p);
      coatPosition.setXYZ(i,p.x,p.y,p.z);
      p.applyQuaternion(ball.quaternion);
      xMin=Math.min(xMin,p.x);xMax=Math.max(xMax,p.x);yMax=Math.max(yMax,p.y);
      if(p.y<yMin){yMin=p.y;footX=p.x;}
      mapMaterial(p.copy(v).multiplyScalar(mode===SEQUIN?.957:.986).add(dentOffset),p);
      clayVertices.setXYZ(i,p.x,p.y,p.z);coreClarity.setX(i,contact);
      pathLength.setX(i,profile.paths[i]);contactShade.setX(i,contact);
    }
    pathLength.needsUpdate=contactShade.needsUpdate=coreClarity.needsUpdate=true;
    clayVertices.needsUpdate=coatPosition.needsUpdate=true;
    updateSurfaceNormals(coatGeo);
    if(lite){coreGeo.attributes.normal.array.set(coatGeo.attributes.normal.array);coreGeo.attributes.normal.needsUpdate=true;}else updateSurfaceNormals(coreGeo); /* 안쪽 면은 껍질과 방향이 거의 같아요 */
    ball.position.y=slime?-.25:-.06;
    // Give the stretched sheet room on a portrait screen; the gesture length
    // is measured in the original view, independent of this temporary framing.
    let zoom=1,panX=0,panY=0;
    if(frameBody&&!dents.shaped){
      const w=camera.right-camera.left,h=camera.top-camera.bottom;
      zoom=Math.min(1,w*.94/(xMax-xMin),h*.66/(yMax-yMin));
      const half=w*.475/zoom,mid=(camera.top+camera.bottom)*.5;
      panX=Math.max(0,xMax-half)+Math.min(0,xMin+half);
      panY=Math.max(0,yMax+ball.position.y-mid-h*.39/zoom)+Math.min(0,yMin+ball.position.y-mid+h*.33/zoom);
    }
    const foot=frameBody?.60*footX+.20*(xMin+xMax):0;
    const bottom=frameBody?yMin+ball.position.y:slime?-.72:-.985;
    softShadow.position.set(.38+foot,bottom+.075,-1.6);
    contactShadow.position.set(.10+foot,bottom+.01,-1.6);
    const separation=slime&&frameBody?(xMax-xMin)*.27*pull.value:0;
    farShadow.position.set(.10+foot+separation,bottom+.01,-1.6);
    farShadow.visible=slime&&pull.value>.02;
    farShadow.material.opacity=.66*pull.value;
    if(dents.shaped)return;
    if(camera.zoom!==zoom){camera.zoom=zoom;camera.updateProjectionMatrix();}
    camera.position.x=panX;camera.position.y=panY;camera.updateMatrixWorld();
  }
  // Two diffuse contact lobes on the worktop.
  const [shadowCanvas,sg]=surfaceCanvas(256,256);
  const falloff=sg.createRadialGradient(128,128,0,128,128,128);
  falloff.addColorStop(0,'rgba(91,59,31,.57)');falloff.addColorStop(.34,'rgba(111,78,41,.38)');
  falloff.addColorStop(.66,'rgba(131,92,45,.16)');falloff.addColorStop(1,'rgba(131,92,45,0)');
  sg.fillStyle=falloff;sg.fillRect(0,0,256,256);
  const shadowTexture=texture(shadowCanvas);
  function shadow(w,h,x,y,opacity,angle){
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity,depthWrite:false,toneMapped:false}));
    mesh.position.set(x,y,-1.6);mesh.rotation.z=angle;scene.add(mesh);return mesh;
  }
  /* 12/19 사용자: 바닥 그림자 없이 */
  const softShadow=shadow(3.13,.75,.38,-.91,.84,.11);
  const contactShadow=shadow(1.78,.32,.10,-.985,.90,.035);
  const farShadow=shadow(1.86,.34,.10,-.72,0,-.025);
  farShadow.visible=false;softShadow.material.visible=contactShadow.material.visible=farShadow.material.visible=false;

  // A continuous cupped rim folds into five sepals. The inner wall returns
  // to the hollow centre, so each lip has a real refracting thickness.
  function calyxGeometry(){
    const positions=[],foldDepth=[],indices=[],segments=80;
    for(let ring=0;ring<10;ring++){
      for(let k=0;k<segments;k++){
        const a=tau*k/segments;
        const fold=.5+.5*Math.cos(5*a+.35*Math.sin(2*a+.4));
        const tip=fold**1.8,edge=.165+.115*tip;
        const height=.116+tip*(.16+.043*Math.sin(a+.7));
        const radii=[.002,.082,.108,.127,edge-.023,edge,edge-.028,.099,.056,.002];
        const levels=[-.052,-.054,-.012,.052,height-.045,height,height-.024,.070,.032,.036];
        const r=radii[ring],y=levels[ring],angle=a+.48*y;
        positions.push(r*Math.cos(angle)+y*.10,y,r*Math.sin(angle));
        foldDepth.push(ring<4?.30:ring<7?.04:ring===7?.64:.96);
        if(ring<9){
          const i=ring*segments+k,j=ring*segments+(k+1)%segments;
          indices.push(i,i+segments,j,j,i+segments,j+segments);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('foldDepth',new T.Float32BufferAttribute(foldDepth,1));
    geo.setAttribute('gelPath',new T.Float32BufferAttribute(new Float32Array(positions.length/3).fill(.72),1));
    geo.setAttribute('contactShade',new T.Float32BufferAttribute(new Float32Array(positions.length/3),1));
    geo.setIndex(indices);geo.computeVertexNormals();return geo;
  }
  const clearCalyx=wetGel.clone();
  clearCalyx.bumpMap=null;clearCalyx.thickness=.105;clearCalyx.attenuationColor.setHex(0xfff7ea);
  clearCalyx.onBeforeCompile=shader=>{
    wetGel.onBeforeCompile(shader);
    shader.vertexShader='attribute float foldDepth;varying float fold;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n fold=foldDepth;');
    shader.fragmentShader='varying float fold;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      // The folded lip reflects the dark side of the room even when the
      // transmitted ray falls entirely on the pale worktop.
      float lip=pow(1.-clamp(abs(normal.z),0.,1.),1.7);
      float foldLight=smoothstep(-.35,.60,dot(ray,normalize(vec3(-.76,.43,.38))));
      vec3 room=mix(vec3(.064,.047,.041),vec3(.97,.94,.87),foldLight);
      outgoingLight=mix(outgoingLight,room,.41+.38*lip);
      outgoingLight*=1.-.43*fold;
      outgoingLight+=vec3(1.,.97,.92)*(.48*window+.53*edge);
      material.transmissionAlpha=max(material.transmissionAlpha,.58+.33*lip);
      #include <opaque_fragment>`);
  };
  const calyx=new T.Mesh(calyxGeometry(),clearCalyx);
  calyx.scale.setScalar(1.16);calyx.visible=false;calyx.renderOrder=2;ball.add(calyx);
  const crownRoot=V(-.18,.77,.61).normalize(),crownAnchor=coatAnchor(crownRoot);
  const crownSide=coatAnchor(crownRoot.clone().add(V(.05,0,0)).normalize());
  const crownFront=coatAnchor(crownRoot.clone().add(V(0,0,.05)).normalize());

  const buttons=[...document.querySelectorAll('.sample')];
  function makeSwatches(warm){
    const swatch=new T.Scene();swatch.environment=scene.environment;lights(swatch);
    const eye=new T.OrthographicCamera(-1.42,1.42,1.42,-1.42,.1,10);eye.position.z=4;
    if(!warm){renderer.setPixelRatio(1);renderer.setSize(128,128,false);}
    pieces.forEach((s,i)=>{
      let item=new T.Mesh(s.geo,s.mat);
      if(s.gems){
        item=new T.InstancedMesh(s.geo,s.mat,3);
        const icon=new T.Object3D(),shape=new T.Mesh(s.geo);
        [[-.29,.30,.05,0,0xd7227d],[.47,-.13,.13,1,0x209f81],[-.37,-.43,.24,2,0xf6a93e]].forEach(([x,y,z,cut,tint],k)=>{
          icon.position.set(x,y,z);icon.scale.setScalar(.64);icon.rotation.set(.03*k,.14*k,.24*k);icon.updateMatrix();
          shape.morphTargetInfluences.forEach((_,j,w)=>w[j]=Number(j+1===cut));
          item.setMorphAt(k,shape);item.setMatrixAt(k,icon.matrix);item.setColorAt(k,new T.Color(tint));
        });
      }else if(s.loose){
        item=new T.InstancedMesh(s.geo,s.mat,7);
        const pose=new T.Object3D(),palette=new T.Color();
        [[0,.53,0],[-.5,.19,.1],[.51,.17,.09],[-.27,-.39,.1],[.35,-.39,0],[0,.13,.51],[.13,-.49,.42]].forEach(([x,y,z],k)=>{
          pose.position.set(x,y,z);pose.scale.setScalar(.44);pose.updateMatrix();item.setMatrixAt(k,pose.matrix);
          item.setColorAt(k,palette.setHex(s.rose&&k%3?0xffabba:0xfffaf2));
        });
      }else if(s.pearls){
        item=new T.Group();
        const base=new T.Mesh(new T.SphereGeometry(.84,24,16),physical({color:0xffafc9,clearcoat:1,roughness:.13}));
        base.scale.set(1.19,.84,.74);item.add(base);
        const beads=new T.InstancedMesh(s.geo,s.mat,18),pose=new T.Object3D();
        s.samples.slice(0,18).forEach((p,j)=>{
          pose.position.set(p.n.x*.90,p.n.y*.62,Math.abs(p.n.z)*.59);
          pose.scale.setScalar(.083+.135*p.shade);pose.updateMatrix();beads.setMatrixAt(j,pose.matrix);
        });
        item.add(beads);
      }else if(i===SAND){
        const geo=new T.SphereGeometry(.97,32,20);
        geo.setAttribute('restDirection',geo.attributes.normal);
        geo.setAttribute('clarity',new T.BufferAttribute(new Float32Array(geo.attributes.position.count),1));
        item=new T.Mesh(geo,sandCore);
      }else if(i>=TABA){
        item=new T.Group();
        item.add(new T.Mesh(new T.SphereGeometry(.86,24,16),new T.MeshStandardMaterial({color:s.core,roughness:.18})));
        const beads=new T.InstancedMesh(s.geo,s.mat,72),dummy=new T.Object3D();
        const iconLayout=scatter(beads.count);
        dummy.scale.setScalar(i===SEQUIN?.14:.177);
        iconLayout.forEach(({n},k)=>{
          dummy.position.copy(n).multiplyScalar(.85*bodyRadius(n));
          dummy.quaternion.setFromUnitVectors(V(0,0,1),n);
          dummy.updateMatrix();beads.setMatrixAt(k,dummy.matrix);
          beads.setColorAt(k,new T.Color(i===DISC_MIX?discColor(s.samples[k].shade):i===MILK?0x82a956:i===SEQUIN?sequinColor(n,s.samples[k].shade):0xf4fff7));
        });
        item.add(beads);
        if(i===POMEGRANATE){
          const top=new T.Mesh(calyx.geometry,calyx.material);
          top.scale.setScalar(1.62);top.position.y=.86;item.add(top);
        }
      }
      item.rotation.set(i===0?.65:.39,i===1?-.57:-.22,i===2?-.14:-.4);
      swatch.add(item);if(warm)return;renderer.render(swatch,eye);buttons[i].firstElementChild.src=canvas.toDataURL();swatch.remove(item);
    });
    return warm&&renderer.compileAsync(swatch,eye);
  }
  /* 안드로이드 저가폰: 단추 그림 재질을 하나씩 준비한 뒤 한꺼번에 그림 (한 번에 하면 화면이 몇 초 멈춤) */
  if(/Android/i.test(navigator.userAgent)){
    const paint=()=>{if(maker?.active){setTimeout(paint,500);return;}makeSwatches();maker?.refreshIcons?.();resize();};
    setTimeout(()=>makeSwatches(true).then(paint,paint),0);
  }else makeSwatches();
  let mode=TABA,slime=false,worldH=4,frame=0,last=0,geometryDirty=true;
  const pointers=new Map(),dents=createCrunchDents(T,ball,camera,canvas),dentOffset=V(),dentSite=V();
  const squeeze={value:0,axis:V(1,0,0),front:V(),mid:V()};
  const pull={value:0,axis:V(1,0,0),selection:V(1,0,0),cut:0,startGap:null};
  const angular=V(),rotationStep=new T.Quaternion(),rotationEuler=new T.Euler();
  const v=V(),dx=V(),dy=V(),p=V(),normal=V();
  const worldUp=V(0,.978,.209).normalize(),slimeUp=V(0,.88,.475).normalize(),floorUp=V(),gravityRotation=new T.Quaternion();
  const pressFront=V();
  const strainMatrix=new T.Matrix3(),term=new T.Matrix3(),restScale=new T.Matrix3();
  function axialStrain(axis,amount){
    const n=[axis.x,axis.y,axis.z];
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)logStrain[i+3*j]+=amount*(1.5*n[i]*n[j]-(i===j?.5:0));
  }
  function prepareField(){
    const grip=squeeze.value,extension=pull.value;
    logStrain.fill(0);
    const viewRotation=inverse.copy(ball.quaternion).invert();
    axialStrain(pressFront.set(0,0,1).applyQuaternion(viewRotation),-.032*dents.depth);
    if(extension>.001)axialStrain(pull.axis,(mode===GEM?.91:mode===SAND?.56:.68)*extension);
    if(mode===SAND){
      // Compress along the sheet normal, leaving material available to widen
      // perpendicular to the pull. Both contributions remain trace-free.
      if(extension>.001)axialStrain(squeeze.front,-1.62*extension);
    }
    if(grip>.001)axialStrain(squeeze.axis,-(mode===SEQUIN?.35:.53)*grip);
    const norm=Math.hypot(...logStrain),maxStrain=mode===GEM?1.32:mode===SAND?2.30:mode===SEQUIN?1.52:1.60;
    if(norm>maxStrain)for(let i=0;i<9;i++)logStrain[i]*=maxStrain/norm;
    // Exponentiating a symmetric trace-free strain preserves volume and bounds
    // each principal stretch even after hundreds of same-direction strokes.
    strainMatrix.fromArray(logStrain);term.identity();bulk.identity();
    for(let k=1;k<=(mode===SAND?12:7);k++){
      term.multiply(strainMatrix).multiplyScalar(1/k);
      for(let j=0;j<9;j++)bulk.elements[j]+=term.elements[j];
    }
    bulk.multiplyScalar(1/Math.cbrt(bulk.determinant()));
    restScale.set(mode===GEM?1.09:slime?1.16:1.025,0,0,0,mode===GEM?.77:slime?.59:.89,0,0,0,slime?1.10:1.025);
    bulk.premultiply(restScale);bulkNormal.copy(bulk).invert().transpose();prepareSheet();
  }
  const gemFrame=new T.Matrix4(),gemRotation=new T.Quaternion(),gemInverse=new T.Matrix3();
  const gemOrigin=V(),gemX=V(),gemY=V(),gemZ=V(),gemProbe=V(),gemRest=V(),gemOffset=V();
  const gemMount=new T.Matrix4(),unitGem=V();
  // Invert the same incompressible map used by the gel. Rigid stones can then
  // slide inward at a fold while the corners stay just under the exposed gel.
  function gemMaterialRadius(point){
    gemProbe.copy(point);
    if(sheetLift.lengthSq()){
      const u=point.dot(sheetU),v=point.dot(sheetV);
      gemProbe.addScaledVector(sheetLift,-((.49+.18*u)*Math.sin(4.7*v+2.1*u+.7*u*u)+.21*Math.sin(2.8*v-2.4*u)));
    }
    gemProbe.applyMatrix3(gemInverse);
    return gemProbe.lengthSq();
  }
  function seatGems(s){
    gemInverse.copy(bulk).invert();
    for(const a of s.samples){
      if(a.slot>=(s.mesh.userData.fillCount??s.count))continue;
      const q=a.bind;
      gemRest.copy(q).clampLength(0,.90);
      mapMaterial(gemRest,gemOrigin);
      mapMaterial(gemProbe.copy(gemRest).addScaledVector(gemXAxis,.013),gemX).sub(gemOrigin).normalize();
      mapMaterial(gemProbe.copy(gemRest).addScaledVector(worldUpAxis,.013),gemY).sub(gemOrigin);
      gemZ.crossVectors(gemX,gemY).normalize();gemY.crossVectors(gemZ,gemX);
      gemRotation.setFromRotationMatrix(gemFrame.makeBasis(gemX,gemY,gemZ)).multiply(a.tilt);
      unitGem.setScalar(a.gemSize);
      const support=s.geo.userData.supports[a.cut];
      for(let pass=0;pass<14;pass++){
        gemMount.compose(gemOrigin,gemRotation,unitGem);
        // Only the crowns of the designated surface stones clear the gel.
        const limit=a.exposed?1.038:.936;
        if(!support.some(p=>gemMaterialRadius(gemOffset.copy(p).applyMatrix4(gemMount))>limit*limit))break;
        gemRest.multiplyScalar(.89);mapMaterial(gemRest,gemOrigin);
      }
      dents.sample(q,dentOffset);gemOrigin.add(dentOffset.applyMatrix3(bulk));
      gemMount.setPosition(gemOrigin);s.mesh.setMatrixAt(a.slot,gemMount);a.seat.copy(gemOrigin);
      a.outward.copy(a.n).applyMatrix3(bulkNormal).normalize();
    }
    s.mesh.instanceMatrix.needsUpdate=true;
  }
  const gemXAxis=V(1,0,0),worldUpAxis=V(0,1,0);

  function updateBoundPieces(){
    if(pieces[mode]===made){made.update();return;}
    if(mode===GEM){seatGems(pieces[mode]);return;}
    const s=pieces[mode],eye=V(0,0,1).applyQuaternion(inverse.copy(ball.quaternion).invert());
    for(let i=0;i<s.samples.length;i++){
      const a=s.samples[i];
      dents.sample(a.bind,dentOffset);
      dentSite.copy(a.bind).add(dentOffset);
      // Translate the seat while preserving the inclusion's original tilt and size.
      const k=16*a.slot+12,m=s.mesh.instanceMatrix.array;
      m[k]=dentSite.x;m[k+1]=dentSite.y;m[k+2]=dentSite.z;
      mapMaterial(dentSite,a.seat);
      mapMaterial(v.copy(dentSite).addScaledVector(a.n,.01),a.outward).sub(a.seat).normalize();
      const facing=a.outward.dot(eye);
      s.opticalDepth.setX(a.slot,T.MathUtils.smoothstep((1-a.radius)/(.42+.58*Math.max(0,facing))+Math.max(0,-facing)*.88,.14,1.08));
      if(s.seatNormals)s.seatNormals.setXYZ(a.slot,a.outward.x,a.outward.y,a.outward.z);
    }
    s.mesh.instanceMatrix.needsUpdate=true;s.opticalDepth.needsUpdate=true;if(s.seatNormals)s.seatNormals.needsUpdate=true;
  }

  const knotRoot=V(-.21,.96,.18).normalize(),knotSeat=coatAnchor(knotRoot);
  const knot=makeLatexKnot(T);knot.scale.setScalar(.46);knot.visible=false;ball.add(knot);
  let maker;
  function updateShape(){
    floorUp.copy(slime?slimeUp:worldUp).applyQuaternion(gravityRotation.copy(ball.quaternion).invert());
    updateCoat();updateBoundPieces();
    const volume=regularCore.uniforms;
    if(mode===SAND)sandCore.uniforms.amount.value=(pieces[mode].mesh.userData.fillCount??pieces[mode].count)/pieces[mode].count;
    volume.gripPlane.value.set(pull.selection.x,pull.selection.y,pull.selection.z,pull.cut);
    volume.drawnSpan.value.set(pull.axis.x,pull.axis.y,pull.axis.z,0);
    volume.extension.value=pull.value;
    knot.visible=Boolean(pieces[mode].handTied);
    if(knot.visible){
      atCoat(knotSeat,knot.position);
      mapMaterial(p.copy(knotRoot).multiplyScalar(.97),p);
      knot.quaternion.setFromUnitVectors(worldUp,normal.copy(knot.position).sub(p).normalize());
    }
    if(calyx.visible){
      atCoat(crownAnchor,calyx.position);
      atCoat(crownSide,dx).sub(calyx.position).normalize();
      atCoat(crownFront,dy).sub(calyx.position).normalize();
      normal.crossVectors(dy,dx).normalize();dy.crossVectors(dx,normal);
      calyx.quaternion.setFromRotationMatrix(basis.makeBasis(dx,normal,dy));
    }
    contactShadow.scale.x=(slime?1.38:1)+.09*squeeze.value+(slime?-.39:.12)*pull.value*Math.abs(pull.axis.x);
  }
  const colors=document.querySelector('#colors');
  const colorButtons=[...colors.querySelectorAll('button')];
  function setDye(index){
    const dye=regularCore.uniforms.dye.value.setHex(gelColors[index]);
    wetGel.attenuationColor.copy(dye).lerp(white,.58);film.attenuationColor.copy(wetGel.attenuationColor);
    bareGel.attenuationColor.copy(wetGel.attenuationColor);
    beadGlass.uniforms.dye.value.copy(dye);
    colorButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    wake();
  }
  colorButtons.forEach((b,i)=>b.addEventListener('click',()=>setDye(i)));

  function wake(){

    if(!frame){frame=requestAnimationFrame(draw)}
  }
  let pixelBudget=1.5,slowFrames=0,moveBudget=1.5;try{moveBudget=T.MathUtils.clamp(+localStorage.crunchMoveRatio||1.5,1,1.5);}catch(e){} /* moveBudget: 안드로이드에서 움직이는 동안만 쓰는 해상도(멈추면 1.5로 선명하게) */
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelBudget));
    renderer.setSize(w,h,false);
    const diameter=slime?Math.min(w*.58,h*.54,590):Math.min(w*.802,h*.57,635); /* 12/19 원래 크기로 */
    worldH=2.16*h/diameter;
    const width=worldH*w/h;
    camera.left=-width/2;camera.right=width/2;
    camera.top=worldH*.455;camera.bottom=camera.top-worldH;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();geometryDirty=true;wake();
  }
  const ray=new T.Raycaster(),ndc=new T.Vector2(),point=V(),inverse=new T.Quaternion();
  function hitAt(x,y,out){
    const rect=canvas.getBoundingClientRect();
    ndc.set((x-rect.left)/rect.width*2-1,1-(y-rect.top)/rect.height*2);
    ray.setFromCamera(ndc,camera);
    ball.updateMatrixWorld(true);
    if(mode===PEARL){waterHit=pearl.hit(ray,out);return waterHit>=0;}
    if(pieces[mode].loose){
      const hit=ray.intersectObject(pieces[mode].mesh,false)[0];waterHit=hit?.instanceId??-1;
      if(hit)water.materialPoint(waterHit,hit.point,out);
      return waterHit>=0;
    }
    const surface=ray.intersectObject(coat,false)[0];
    if(surface){
      const phi=surface.uv.x*tau,theta=(1-surface.uv.y)*Math.PI;
      out.set(-Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta));
      return true;
    }
    return false;
  }
  // Each link has two real piece anchors. A handful of folded sheets and their
  // fine edge filaments share one dynamic mesh, including during a two-finger pull.
  const bridges=[],linkLimit=176,steps=9,sides=8,linkVerts=(steps+1)*sides;
  let gripLinks=[];
  const bridgeGeo=new T.BufferGeometry(),indices=[];
  const bridgePos=new T.BufferAttribute(new Float32Array(linkLimit*linkVerts*3),3);
  const bridgeNormals=new T.BufferAttribute(new Float32Array(bridgePos.count*3),3);
  bridgeGeo.setAttribute('normal',bridgeNormals.setUsage(T.DynamicDrawUsage));
  const section=Array.from({length:sides},(_,k)=>({x:Math.cos(k*tau/sides),y:Math.sin(k*tau/sides)}));
  const strandDiameter=new T.BufferAttribute(new Float32Array(bridgePos.count),1).setUsage(T.DynamicDrawUsage);
  bridgeGeo.setAttribute('position',bridgePos.setUsage(T.DynamicDrawUsage));
  bridgeGeo.setAttribute('gelPath',strandDiameter);
  for(let b=0;b<linkLimit;b++)for(let j=0;j<=steps;j++)for(let k=0;k<sides;k++){
    const i=b*linkVerts+j*sides+k,next=b*linkVerts+j*sides+(k+1)%sides;
    if(j<steps)indices.push(i,next,i+sides,next,next+sides,i+sides);
  }
  bridgeGeo.setIndex(indices);
  const film=wetGel.clone();
  film.bumpMap=null;film.thickness=1;film.roughness=.045;film.clearcoat=.30;
  film.onBeforeCompile=shader=>{
    // Optical path follows the diameter of the strand. The cylindrical
    // normals refract the actual inclusions captured by the transmission pass.
    shader.vertexShader='attribute float gelPath;varying float diameter;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n diameter=gelPath;');
    shader.fragmentShader='varying float diameter;\n'+liteGel(shader.fragmentShader).replace(
      '#include <transmission_fragment>',gelTransmission.replaceAll(
        'material.thickness = thickness;', 'material.thickness = diameter * thickness;'));
  };
  const threads=new T.Mesh(bridgeGeo,film);
  threads.frustumCulled=false;threads.renderOrder=2;ball.add(threads);

  function selectLinks(s,axis=null,cut=0){
    const links=[],used=new Set(),samples=s.surface;
    // Scramble the starting sites independently of the order used to fill gaps.
    const order=samples.map((a,i)=>i).sort((i,j)=>samples[i].shade-samples[j].shade);
    const reach=axis?Math.max(.35,s.size*2.8):s.size*2.65;
    for(const i of order){
      if(used.has(i))continue;
      const a=samples[i],sideA=axis?a.site.dot(axis)-cut:0;
      if(axis&&(sideA>-.035||sideA<-.39))continue;
      let nearest=-1,best=Infinity;
      for(let j=0;j<samples.length;j++){
        if(j===i||used.has(j))continue;
        const n=samples[j].site;
        if(axis&&n.dot(axis)-cut<.045)continue;
        const d=a.site.distanceToSquared(n);
        if(d>reach*reach||d<s.size*s.size*1.5)continue;
        const err=Math.abs(d-(s.size*1.93)**2);
        if(err<best){nearest=j;best=err;}
      }
      if(nearest<0)continue;
      used.add(i);used.add(nearest);
      links.push({i,j:nearest,seed:a.shade,normal:a.site.clone().add(samples[nearest].site).normalize()});
      if(links.length===(axis?27:65))break;
    }
    return links;
  }
  // Bind to the moving outer interface so fresh filaments remain visible even
  // where the nearest inclusion is deep in the clear gel.
  function coatAnchor(n,result={}){
    const {widthSegments:w,heightSegments:h}=coatGeo.parameters;
    const x=((Math.atan2(n.z,-n.x)/tau+1)%1)*w;
    const y=Math.min(h-.000001,Math.acos(T.MathUtils.clamp(n.y,-1,1))*h/Math.PI);
    result.cell=Math.floor(y)*(w+1)+Math.floor(x);result.fx=x%1;result.fy=y%1;return result;
  }
  const corner=V(),surfaceUV={};
  function atCoat(anchor,out){
    out.set(0,0,0);
    const {cell,fx,fy}=anchor,stride=coatGeo.parameters.widthSegments+1;
    for(let y=0;y<=1;y++)for(let x=0;x<=1;x++){
      const idx=cell+y*stride+x,row=y?fy:1-fy,weight=row*(x?fx:1-fx);
      corner.fromBufferAttribute(coatPosition,idx);
      out.addScaledVector(corner,weight);
    }
    return out;
  }
  function releaseGel(hit){
    const s=pieces[mode],sites=s.surface;
    const near=sites.map((a,i)=>i).sort((i,j)=>sites[j].site.dot(hit.normal)-sites[i].site.dot(hit.normal)).slice(0,32);
    const count=4+Number(hit.pressure>.65),used=new Set(),born=performance.now();
    let made=0;
    for(const i of near){
      if(used.has(i))continue;
      const a=sites[i];let next=-1,best=Infinity;
      for(const j of near){
        if(i===j||used.has(j))continue;
        const d=a.site.distanceToSquared(sites[j].site),error=Math.abs(d-(1.85*s.size)**2);
        if(error<best){best=error;next=j;}
      }
      if(next<0)continue;
      const link={i,j:next,seed:a.shade,normal:a.site.clone().add(sites[next].site).normalize()};
      if(bridges.length>=12)bridges.shift();
      bridges.push({link,born,life:690+230*a.shade});
      used.add(i);used.add(next);
      if(++made===count)break;
    }
  }

  const start=V(),end=V(),across=V(),tangent=V(),startEdge=V(),endEdge=V(),spine=V(),filmNormal=V();
  const lips=[.066,.120,.128,.068,.087,.068,.035,.014,.075,.034,0,0,.043];
  const liftVector=V(),curveTangent=V(),sectionSide=V(),sectionNormal=V();
  function updateBridges(now){
    const s=pieces[mode];
    if(!slime&&!bridges.length){threads.visible=false;return;}
    if(slime&&!s.contacts)s.contacts=selectLinks(s);
    let live=0;
    function drawLink(link,tension,lane,fade,release=false,from=0,to=1){
      const {i,j,normal:n,seed}=link;
      const left=s.samples[i],right=s.samples[j];
      if(Math.max(left.slot,right.slot)>=(s.mesh.userData.fillCount??s.count))return;
      n.copy(left.outward).add(right.outward).normalize();
      start.copy(left.seat);end.copy(right.seat);
      tangent.copy(end).sub(start).normalize();
      across.crossVectors(n,tangent).normalize();
      startEdge.copy(tangent).addScaledVector(left.outward,-tangent.dot(left.outward));
      endEdge.copy(tangent).addScaledVector(right.outward,-tangent.dot(right.outward));
      const lip=pieces[mode]===made ? .014 : lips[mode];
      start.addScaledVector(left.outward,lip).addScaledVector(startEdge,s.size*.45);
      end.addScaledVector(right.outward,lip).addScaledVector(endEdge,-s.size*.45);
      if(release||(!lane&&tension===0)){
        atCoat(coatAnchor(v.copy(left.site).lerp(right.site,.20).normalize(),surfaceUV),start);
        atCoat(coatAnchor(v.copy(right.site).lerp(left.site,.20).normalize(),surfaceUV),end);
      }
      const width=fade*(release?.045+.027*seed:lane===0?s.size*(.08+.14*seed)+(.048+.069*seed)*tension:.008);
      liftVector.copy(n).multiplyScalar(release?.044+.14*tension:.022+.048*tension);
      if(slime&&!release)liftVector.addScaledVector(floorUp,-.132*tension);
      if(release)liftVector.addScaledVector(floorUp,(.092+.073*seed)*tension)
        .addScaledVector(across,(seed-.5)*.09*tension);
      for(let j=0;j<=steps;j++){
        const u=from+(to-from)*j/steps,arch=Math.sin(Math.PI*u);
        const neck=1-arch*(.36+.12*tension);
        const drift=lane*s.size*(.12+.22*arch+.14*seed+.14*u)
          +(.5-seed)*.05*arch+.006*tension*arch*Math.sin(5*u+seed);
        spine.lerpVectors(start,end,u).addScaledVector(across,drift)
          .addScaledVector(liftVector,arch).addScaledVector(n,release?-.005:-.011);
        curveTangent.subVectors(end,start).addScaledVector(liftVector,Math.PI*Math.cos(Math.PI*u)).normalize();
        sectionSide.copy(across).addScaledVector(curveTangent,-across.dot(curveTangent)).normalize();
        sectionNormal.crossVectors(curveTangent,sectionSide);
        for(let k=0;k<sides;k++){
          const rim=section[k],height=release?.76-.16*tension:.57-.22*tension;
          p.copy(spine).addScaledVector(sectionSide,width*neck*rim.x)
            .addScaledVector(sectionNormal,width*height*rim.y);
          const at=live*linkVerts+j*sides+k;
          strandDiameter.setX(at,2*width*height);
          bridgePos.setXYZ(at,p.x,p.y,p.z);
          filmNormal.copy(sectionSide).multiplyScalar(height*rim.x).addScaledVector(sectionNormal,neck*rim.y).normalize();
          bridgeNormals.setXYZ(at,filmNormal.x,filmNormal.y,filmNormal.z);
        }
      }
      live++;
    }
    if(slime)for(const link of s.contacts)drawLink(link,0,0,1);
    const tension=T.MathUtils.clamp(pull.value,0,1);
    if(slime&&tension>.015){
      const fade=T.MathUtils.smoothstep(tension,.015,.27);
      for(const link of gripLinks){
        drawLink(link,tension,0,fade);
        if(link.seed>.74)drawLink(link,tension,1,fade);
      }
    }
    for(let i=bridges.length-1;i>=0;i--){
      const b=bridges[i],t=Math.max(0,(now-b.born)/b.life);
      if(t>=1){bridges.splice(i,1);continue;}
      const snap=T.MathUtils.smoothstep(t,.73,1);
      const lift=(.16+.84*T.MathUtils.smoothstep(t,0,.52))*(1-snap);
      if(snap===0)drawLink(b.link,lift,0,1,true);
      else{
        const tail=.5*(1-snap);
        drawLink(b.link,lift,0,1-snap,true,0,tail);
        drawLink(b.link,lift,0,1-snap,true,1-tail,1);
      }
    }
    bridgeGeo.setDrawRange(0,live*steps*sides*6);
    threads.visible=live>0;bridgePos.needsUpdate=true;
    bridgeNormals.needsUpdate=true;strandDiameter.needsUpdate=true;
  }
  const white=new T.Color(0xffffff);
  let lastPress=-Infinity;
  function crunch(hit,strength){
    strength=T.MathUtils.clamp(strength,.12,1);
    if(mode===GEM)crunchAudio.water('clink',strength);
    else crunchAudio.burst(strength);
    navigator.vibrate?.(Math.round(6+10*strength));
    geometryDirty=true;wake();
  }
  function clearEffects(){
    crunchAudio.stop();bridges.length=0;gripLinks=[];threads.visible=false;
  }
  function pressureOf(e){
    if(lite&&e.pointerType==='touch')return .5; /* 갤럭시 손가락 세기 값은 기기마다 달라서 아이폰과 같게 */
    return T.MathUtils.clamp(e.pressure>0?e.pressure:.5,.05,1);
  }
  const water=createWaterCluster(T,ball,camera,canvas,wake);
  let pearl=null;
  function cluster(){return mode===PEARL?pearl:water;}
  let orbit=null,pendingPose=false,waterHit=-1;
  function press(e){
    if(maker?.active)return;
    if((e.pointerType==='mouse'&&e.button!==0)||pointers.size>=5||cluster().count>=5)return;
    const onBody=hitAt(e.clientX,e.clientY,point);
    if(!onBody&&(pointers.size||cluster().count||orbit))return;
    try{canvas.setPointerCapture(e.pointerId);}
    catch(error){if(error.name!=='NotFoundError')throw error;}
    angular.set(0,0,0);
    if(!onBody){
      orbit={id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp};
      return;
    }
    orbit=null;
    crunchAudio.press(pressureOf(e));
    if(pieces[mode].loose||mode===PEARL){cluster().down(e,waterHit,point);return;}

    pendingPose=true;
    const pressure=pressureOf(e),now=e.timeStamp;
    const cadence=Math.exp(-Math.max(0,now-lastPress)/300);
    const front=V(0,0,1).applyQuaternion(inverse.copy(ball.quaternion).invert());
    const hit={x:e.clientX,y:e.clientY,pressure,normal:point.clone(),
      mark:dents.begin(point,front,pressure,performance.now(),e),
      time:now,lastCrunch:now,travel:0,lastPressure:pressure};
    pointers.set(e.pointerId,hit);
    if(slime&&pointers.size===2)beginGrip(...pointers.values());
    crunch(hit,.18+.55*pressure+.27*cadence+(pointers.size===2?.17:0));
    lastPress=now;
  }
  function beginGrip(a,b){
    const x=b.x-a.x,y=a.y-b.y;
    pull.unit=worldH/(canvas.clientHeight*camera.zoom);
    pull.startGap=Math.hypot(x,y)*pull.unit;
    if(pull.startGap>.005)pull.axis.set(x,y,0).normalize().applyQuaternion(inverse.copy(ball.quaternion).invert());
    squeeze.axis.copy(pull.axis);
    squeeze.front.set(0,0,1).applyQuaternion(inverse.copy(ball.quaternion).invert());
    squeeze.mid.copy(a.normal).add(b.normal).multiplyScalar(.5);
    pull.selection.subVectors(b.normal,a.normal);
    if(pull.selection.lengthSq()<.002)pull.selection.copy(pull.axis);
    pull.selection.normalize();
    pull.cut=squeeze.mid.dot(pull.selection);
    gripLinks=slime?selectLinks(pieces[mode],pull.selection,pull.cut):[];
  }
  function clusterHit(e){return hitAt(e.clientX,e.clientY,point)?point:null;}
  function move(e){
    if(orbit&&orbit.id===e.pointerId){
      const unit=worldH/canvas.clientHeight;
      const ax=(e.clientY-orbit.y)*unit,ay=(e.clientX-orbit.x)*unit;
      rotationEuler.set(ax,ay,0,'YXZ');
      ball.quaternion.premultiply(rotationStep.setFromEuler(rotationEuler)).normalize();
      const dt=Math.max(.014,(e.timeStamp-orbit.time)/1000);
      angular.set(T.MathUtils.clamp(ax/dt,-3,3),T.MathUtils.clamp(ay/dt,-3,3),0);
      orbit.x=e.clientX;orbit.y=e.clientY;orbit.time=e.timeStamp;geometryDirty=true;wake();return;
    }
    if(pieces[mode].loose||mode===PEARL){
      if(cluster().count)cluster().move(e,clusterHit);
      return;
    }
    const hit=pointers.get(e.pointerId);if(!hit)return;
    pendingPose=true;
    const elapsed=Math.max(1,e.timeStamp-hit.time);
    const distance=Math.hypot(e.clientX-hit.x,e.clientY-hit.y)*worldH/canvas.clientHeight;
    const speed=distance*1000/elapsed,pressure=pressureOf(e);
    hit.travel+=distance;
    hit.pressure=pressure;
    let squeezing=false;
    if(slime&&pointers.size===2&&!dents.pulling&&!dents.returning(hit.mark,e)){
      const other=[...pointers.values()].find(p=>p!==hit);
      squeezing=Math.hypot(other.x-e.clientX,other.y-e.clientY)*pull.unit<pull.startGap-.04;
    }
    const stretching=!squeezing&&dents.drag(hit.mark,e,2.1);
    if(!stretching&&distance>.012&&mode!==GEM)crunchAudio.rub(Math.min(1,.16*speed+.17*pressure));
    if(!stretching&&hitAt(e.clientX,e.clientY,point)){
      dents.trace(hit.mark,point);hit.normal.copy(point);
    }
    hit.mark.pressure=pressure;
    hit.x=e.clientX;hit.y=e.clientY;hit.time=e.timeStamp;
    const strength=Math.min(1,.1+.42*pressure+.12*Math.min(speed,4)+(pointers.size===2?.16:0));
    if(!stretching&&e.timeStamp-hit.lastCrunch>140-48*strength &&
        (hit.travel>.16 || pressure-hit.lastPressure>.12)){
      crunch(hit,strength);hit.lastCrunch=e.timeStamp;hit.travel=0;hit.lastPressure=pressure;
    }
    wake();
  }
  function release(e){
    if(orbit&&orbit.id===e.pointerId){
      if(e.type!=='pointerup'||e.timeStamp-orbit.time>90)angular.set(0,0,0);
      orbit=null;wake();return;
    }
    if(pieces[mode].loose||mode===PEARL){cluster().release(e);return;}
    const hit=pointers.get(e.pointerId);if(!hit)return;
    if(e.type==='pointerup'){if(slime&&!hit.mark.pull)releaseGel(hit);if(mode===GEM)crunchAudio.water('release',.57);}
    dents.release(hit.mark,performance.now());
    pointers.delete(e.pointerId);
    if(slime&&pointers.size>=2)beginGrip(...pointers.values());
    else pull.startGap=null;
    if(pointers.size||e.timeStamp-hit.time>90||e.type==='pointercancel')angular.set(0,0,0);
    wake();
  }
  canvas.addEventListener('pointerdown',press);
  window.addEventListener('pointermove',move);
  for(const type of ['pointerup','pointercancel'])window.addEventListener(type,release);
  canvas.addEventListener('lostpointercapture',release);
  function endStroke(){
    dents.clear();squeeze.value=0;
    pull.value=0;pull.startGap=null;
    gripLinks=[];pendingPose=false;
  }
  function clearTouches(){
    if(pieces[mode].loose||mode===PEARL)cluster().clear();
    endStroke();pointers.clear();orbit=null;angular.set(0,0,0);geometryDirty=true;wake();
  }
  function releaseTouches(){
    for(const id of [...pointers.keys(),...cluster().contactIds])
      release({pointerId:id,type:'pointercancel',timeStamp:performance.now()});
    orbit=null;angular.set(0,0,0);
  }
  window.addEventListener('blur',releaseTouches);
  function reset(){
    water.clear();pearl?.clear();endStroke();pointers.clear();orbit=null;angular.set(0,0,0);clearEffects();
    ball.rotation.set(.08,-.24,-.10);geometryDirty=true;wake();
  }
  document.querySelector('#reset').addEventListener('click',reset);
  const formButton=document.querySelector('#form');
  formButton.addEventListener('click',()=>{
    releaseTouches();clearEffects();slime=!slime;
    coat.material=pieces[mode].skins?.[Number(slime)] || (slime?bareGel:wetGel);
    formButton.setAttribute('aria-pressed',String(slime));
    canvas.setAttribute('aria-label',slime?'손으로 누르고 늘리는 3D 슬라임':'손으로 누르고 돌리는 3D 슬라임 공');
    document.querySelector('#reset').setAttribute('aria-label',slime?'슬라임 원래대로 돌리기':'공 원래대로 돌리기');
    softShadow.position.y=slime?-.66:-.91;contactShadow.position.y=slime?-.72:-.985;
    softShadow.position.x=.38;contactShadow.position.x=.10;farShadow.visible=false;
    softShadow.scale.set(slime?1.11:1,slime?1.35:1,1);
    geometryDirty=true;resize();
  });
  let formBeforeBowl=false;
  function selectBall(i){
    if(mode===i)return;
    clearTouches();water.enable(!!pieces[i].loose);
    if(i===PEARL&&!pearl)pearl=createPearlSlime(T,ball,camera,canvas,wake);
    pearl?.enable(i===PEARL);
    const leavingBowl=pieces[mode].bowlMix&&!pieces[i].bowlMix;
    if(pieces[i].bowlMix&&!pieces[mode].bowlMix)formBeforeBowl=slime;
    pieces[mode].mesh.visible=false;mode=i;pieces[i].mesh.visible=true;
    clearEffects();
    const shade=i===TABA?beadGlass.uniforms.dye.value:new T.Color(pieces[i].core);
    gelVolume.material=i===SAND?sandCore:regularCore;
    gelVolume.renderOrder=i===SAND?.5:-.5;
    regularCore.uniforms.dye.value.copy(shade);
    milkAmount.value=pieces[i]===made ? (made.clear ? 0 : .78) : i===MILK?1:i===SEQUIN?.10:0;
    regularCore.uniforms.mallow.value=Number(i===SEQUIN);
    regularCore.side=i===SEQUIN?T.FrontSide:T.BackSide;
    regularCore.depthWrite=i===SEQUIN;regularCore.needsUpdate=true;
    wetGel.roughness=i===SEQUIN?.18:.054;
    wetGel.thickness=i===SEQUIN?.07:.185;wetGel.clearcoat=i===SEQUIN?.40:1;
    coat.visible=!pieces[i].loose&&!pieces[i].pearls;gelVolume.visible=!pieces[i].loose&&!pieces[i].bowlMix;
    formButton.hidden=!!pieces[i].bowlMix;
    if((pieces[i].bowlMix&&!slime)||(leavingBowl&&slime!==formBeforeBowl))formButton.click();
    if(i===GEM){bareGel.roughness=.045;bareGel.thickness=.105;bareGel.bumpScale=.003;}
    else{bareGel.roughness=.13;bareGel.thickness=.065;bareGel.bumpScale=.013;}
    knot.visible=false;
    calyx.visible=i===POMEGRANATE;
    wetGel.attenuationColor.copy(shade).lerp(white,i===POMEGRANATE?.97:i===TABA?.58:.41);
    film.attenuationColor.copy(wetGel.attenuationColor);
    bareGel.attenuationColor.copy(wetGel.attenuationColor);
    coat.material=pieces[i].skins?.[Number(slime)] || (slime?bareGel:wetGel);
    colors.hidden=i!==TABA;
    buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    geometryDirty=true;wake();
  }
  buttons.forEach((btn,i)=>btn.addEventListener('click',()=>selectBall(i)));
  function draw(time){
    if(maker?.active){
      frame=0;if(maker.render(time)&&!frame)frame=requestAnimationFrame(draw);return;
    }
    const newContact=pendingPose;
    frame=0;pendingPose=false;
    const dt=T.MathUtils.clamp((time-last)/1000,.001,.20);last=time;
    if(pointers.size||cluster().count||orbit){
      slowFrames=dt>(lite?.03:.022)?slowFrames+1:Math.max(0,slowFrames-1);
      if(lite){
        if(slowFrames>=(dt>.05?3:9)&&moveBudget>1){moveBudget=Math.max(1,moveBudget-(dt>.05?.4:.18));slowFrames=0;try{localStorage.crunchMoveRatio=moveBudget;}catch(e){}}
        useRatio(moveBudget);
      }else if(slowFrames>=9&&pixelBudget>.90){
        pixelBudget=Math.max(.90,renderer.getPixelRatio()-.18);
        renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelBudget));
        slowFrames=0;
      }
    }
    let moving=false,update=geometryDirty||newContact;geometryDirty=false;
    if(!orbit&&!pointers.size&&angular.lengthSq()>.0001){
      rotationEuler.set(angular.x*dt,angular.y*dt,0,'YXZ');
      ball.quaternion.premultiply(rotationStep.setFromEuler(rotationEuler));
      angular.multiplyScalar(Math.exp(-5*dt));moving=true;update=true;
    }
    if(pieces[mode].loose||mode===PEARL){
      const shape=cluster().update(pieces[mode],dt,slime);
      ball.position.set(0,-.06,0);
      softShadow.position.set(.13,shape.bottom,-1.6);
      contactShadow.position.set(shape.left*.43,shape.bottom-.05,-1.6);
      farShadow.position.set(shape.right*.43,shape.bottom-.05,-1.6);
      farShadow.visible=shape.spread>.06;farShadow.material.opacity=.48*Math.min(1,shape.spread);
      renderer.render(scene,camera);if(shape.moving||moving)frame=requestAnimationFrame(draw);return;
    }
    let squeezeTarget=0;
    if(slime&&pointers.size>=2&&!dents.pulling){
      const [a,b]=pointers.values();
      const gap=Math.hypot(b.x-a.x,b.y-a.y)*pull.unit;
      if(pull.startGap===null)beginGrip(a,b);
      const delta=gap-pull.startGap;
      squeezeTarget=T.MathUtils.clamp(-1.52*delta,0,.65);
      if(gap>.03){
        v.set(b.x-a.x,a.y-b.y,0).normalize().applyQuaternion(inverse.copy(ball.quaternion).invert());
        if(v.dot(squeeze.axis)<0)v.negate();
        squeeze.axis.copy(v);pull.axis.copy(v);
      }
    }
    if(dents.count){
      moving=dents.advance(time)||moving;update=true;
    }
    if(squeezeTarget||squeeze.value){
      squeeze.value=T.MathUtils.lerp(squeeze.value,squeezeTarget,1-Math.exp(-9*dt));
      if(Math.abs(squeeze.value-squeezeTarget)<.001)squeeze.value=squeezeTarget;
      update=true;moving ||= squeeze.value!==squeezeTarget;
    }
    if(update)updateShape();
    if(update||bridges.length){updateBridges(time);moving ||= bridges.length>0;}
    renderer.render(scene,camera);
    if(moving)frame=requestAnimationFrame(draw);
    else if(lite&&!pointers.size&&!orbit){clearTimeout(sharpTimer);sharpTimer=setTimeout(()=>{if(!frame&&!pointers.size&&!orbit&&!maker?.active&&useRatio(pixelBudget))wake();},420);}
  }
  let sharpTimer=0;
  function useRatio(value){
    const ratio=Math.min(devicePixelRatio||1,value);
    if(Math.abs(renderer.getPixelRatio()-ratio)<.01)return false;
    renderer.setPixelRatio(ratio);return true;
  }
  maker=createCrunchMaker({
    T,renderer,canvas,environment:scene.environment,pieces,buttons,lights,wake,
    onOpen(){clearTouches();clearEffects();},
    onClose(){geometryDirty=true;wake();},
    onFinish(index,amount){
      buttons[index].click();
      if(slime&&!pieces[index].bowlMix)formButton.click();
      reset();
      const palette=buttons[index].parentElement;
      palette.scrollLeft=buttons[index].offsetLeft-(palette.clientWidth-buttons[index].offsetWidth)/2;
      const filling=pieces[index];
      filling.mesh.userData.fillCount=Math.round(filling.count*amount);
      filling.mesh.count=filling.mesh.userData.fillCount;
      filling.handTied=!filling.loose&&!filling.bowlMix;filling.coatProfile=null;geometryDirty=true;wake();
    }
  });
  if (draft) {
    made = createMadeRoundBall(T, draft, art, coatGeo, wetGel, bareGel, scatter, coatAnchor, atCoat);
    const index = pieces.length;
    ball.add(made.mesh);
    pieces.push(made);
    buttons[0].parentElement.prepend(made.button);
    buttons.push(made.button);
    made.button.addEventListener('click', () => selectBall(index));
  }
  setDye(0);
  if (made) made.button.click();
  reset();resize();new ResizeObserver(resize).observe(canvas);
})();
