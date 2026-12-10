// 만들기 화면과 3D가 같은 반짝이 색을 써요. 저장 형식은 그대로예요.
(function(root){
  const silver=[.82,.9,1], gold=[1,.67,.16];
  function plan(r,labels={}){
    const colors=[],parts=r.parts||[];
    if(r.look && r.look !== 'glitter' && r.finish !== 'clear')return {amount:0,color:silver,color2:silver,wet:0};
    for(const p of parts){const id=typeof p==='string'?p:p.id,label=labels[id]||(typeof p==='object'&&p.label)||'';
      if(id==='glitter'||/금박|금빛|금별|글리터|오로라/.test(label)){
        const c=/금박|금빛|금별/.test(label)?gold:/보라/.test(label)?[.75,.48,1]:/핑크|분홍/.test(label)?[1,.51,.76]:/파랑|하늘/.test(label)?[.3,.76,1]:silver;
        if(!colors.some(a=>a.every((v,i)=>v===c[i])))colors.push(c);
      }
    }
    return {amount:r.texture==='glitter'||r.look==='glitter'?1:colors.length?.8:0,color:colors[0]||silver,color2:colors[1]||colors[0]||silver,wet:r.texture==='cloud'?.22:r.texture==='butter'?.45:1};
  }
  // 가루는 재료 좌표에 붙고, 빛은 기울기와 보는 방향을 따라 움직여요.
  const shader=`
    uniform float uCraftAmount,uCraftTime,uCraftWet,uCraftQuality;
    uniform vec3 uCraftColor,uCraftColor2;
    float craftHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    vec3 craftFlakes(vec2 p,vec3 N,vec3 V,vec3 L,float seed){
      vec2 cell=floor(p),f=fract(p);float h=craftHash(cell+seed);
      vec2 center=.22+.56*vec2(craftHash(cell+17.+seed),craftHash(cell+53.+seed));
      vec2 q=abs(f-center);float radius=.07+.075*h;
      float aa=max(.025,max(fwidth(p.x),fwidth(p.y))*.65);
      float mask=1.-smoothstep(radius-aa,radius+aa,max(q.x*.85+q.y*.5,q.y));
      float angle=h*6.2831853;
      vec3 fn=normalize(N+vec3(cos(angle),sin(angle),0.)*(.12+.65*craftHash(cell+81.)));
      vec3 H=normalize(L+V);float nh=max(0.,dot(fn,H));
      float flash=pow(nh,72.)*(.35+.65*pow(.5+.5*sin(uCraftTime*1.7+h*31.),3.));
      vec3 tint=mix(uCraftColor,uCraftColor2,step(.5,h));
      return mask*(tint*(.12+.16*h)+mix(tint,vec3(1.),.72)*flash*2.8);
    }
    vec3 craftSpark(vec2 p,vec3 N,vec3 V,vec3 L){
      if(uCraftAmount<.001)return vec3(0.);
      vec3 c=craftFlakes(p*118.,N,V,L,0.);
      if(uCraftQuality>.5)c+=craftFlakes(p*191.+13.7,N,V,L,29.)*.65;
      return c*uCraftAmount;
    }
    float craftGloss(vec3 N,vec3 V,vec3 L){
      vec3 H=normalize(L+V);float d=max(0.,dot(N,H));
      vec3 R=reflect(-V,N);float strip=pow(max(0.,1.-abs(R.x-L.x)*1.8),38.)*pow(max(0.,dot(R,L)),8.);
      return uCraftWet*(pow(d,95.)*.42+pow(d,16.)*.08+strip*.22);
    }
  `;
  function uniforms(THREE,p){return {uCraftAmount:{value:p.amount},uCraftTime:{value:0},uCraftWet:{value:p.wet},uCraftQuality:{value:1},uCraftColor:{value:new THREE.Vector3(...p.color)},uCraftColor2:{value:new THREE.Vector3(...p.color2)}};}
  root.SlimeOptics={plan,shader,uniforms};
})(globalThis);
