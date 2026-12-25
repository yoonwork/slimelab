import * as THREE from './three.module.min.js';
import {coatRadius,coreRadius} from './waxcrack-fracture.js';

export const contactCount=12;

const noise = `
float hash(vec3 p){
  p=fract(p*.3183099+vec3(.11,.72,.43)); p*=17.;
  return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
}
float noise3(vec3 p){
  vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+1.),f.x),f.y),f.z);
}
`;

// Evaluate contact kernels once on the material sphere, shared by every layer.
export function impressionMaterial(uniforms,bake=false){
  const count=bake?1:contactCount;
  return new THREE.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
    blending:bake?THREE.CustomBlending:THREE.NoBlending,
    blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
    ${bake?'':'uniform sampler2D savedMap;'}
    uniform vec4 fingers[${count}];
    uniform vec3 starts[${count}];
    void main(){
      float lat=((gl_FragCoord.y-.5)/64.-.5)*3.14159265;
      float lon=(gl_FragCoord.x/128.-.5)*6.2831853;
      vec3 dir=vec3(cos(lat)*cos(lon),sin(lat),cos(lat)*sin(lon));
      float dent=0.,rim=0.;
      for(int i=0;i<${count};i++){
        float power=fingers[i].w;
        if(power<=0.)continue;
        vec3 span=fingers[i].xyz-starts[i];
        float along=clamp(dot(dir-starts[i],span)/max(dot(span,span),.00001),0.,1.);
        vec3 delta=dir-normalize(starts[i]+along*span);
        float r2=dot(delta,delta);
        float bowl=max(0.,1.-r2/.05); /* 12/19 사용자: 깊게 눌리되 크게(넓게)는 X */
        dent=max(dent,power*bowl*bowl);
        float edge=1.-smoothstep(.006,.030,abs(r2-.044));
        rim=max(rim,power*edge);
      }
      vec2 field=vec2(dent,rim);
      ${bake?'':'field=max(field,texture2D(savedMap,gl_FragCoord.xy/vec2(128.,65.)).rg);'}
      gl_FragColor=vec4(field,0.,1.);
    }`});
}
export const deformation=`
uniform mat3 pose;
uniform vec3 clayCenter,pullCenter;
uniform vec2 extent;
uniform sampler2D clayMap,shapeMap;
vec2 sphereUV(vec3 n){
  return vec2(atan(n.z,n.x)*.15915494+.5,asin(clamp(n.y,-1.,1.))*.31830989+.5);
}
vec4 impression(vec3 n){
  vec2 uv=sphereUV(n);
  return texture2D(shapeMap,vec2(uv.x,(uv.y*64.+.5)/65.));
}
// Gradually shorten only the part approaching a boundary so the end stays round.
float softLimit(float v,float start,float limit){
  float extra=max(0.,abs(v)-start);
  return sign(v)*(min(abs(v),start)+extra/(1.+extra/(limit-start)));
}
vec3 squeeze(vec3 p){
  vec2 uv=sphereUV(normalize(p));
  vec4 field=texture2D(shapeMap,vec2(uv.x,(uv.y*64.+.5)/65.));
  vec3 shift=texture2D(clayMap,vec2(uv.x,(uv.y*32.+.5)/33.)).xyz;
  vec3 q=clayCenter+pose*(p*(1.-.28*field.r+.02*field.g)+shift);
  vec3 center=pose*pullCenter;
  vec3 radial=q-center;
  float r=length(radial);
  if(r>3.4)q=center+radial*(softLimit(r,3.4,3.9)/r); /* 12/19 사용자: 맨 위 꼭대기까지 */
  q.x=softLimit(q.x,extent.x+.05,extent.x+.75); /* 12/19 사용자 "옆으로 막힌 기분" → 옆은 화면 밖까지 */
  q.y=softLimit(q.y,extent.y-.22,extent.y-.025);
  return q;
}
void surface(vec3 p,vec3 n,out vec3 q,out vec3 corrected){
  vec3 t=normalize(cross(n,abs(n.y)>.85?vec3(1,0,0):vec3(0,1,0)));
  q=squeeze(p);
  corrected=normalize(cross(squeeze(p+.018*t)-q,squeeze(p+.018*cross(n,t))-q));
}
`;
const lighting=`
const vec3 KEY=vec3(-.46,.53,.713);
uniform sampler2D shadowMapWax;
uniform mat4 lightSpace;
float occlusion(vec3 p,float spread,float bias,float range){
  vec3 uv=(lightSpace*vec4(p,1.)).xyz*.5+.5;
  float shade=0.;
  for(int i=0;i<8;i++){
    float angle=float(i)*2.39996;
    vec2 stepUV=vec2(cos(angle),sin(angle))*sqrt((float(i)+.5)/8.)*spread;
    float z=texture2D(shadowMapWax,uv.xy+stepUV).r;
    float dz=uv.z-z;
    shade+=smoothstep(bias,bias+.002,dz)*(1.-smoothstep(range*.35,range,dz));
  }
  return shade/8.;
}
`;
export function floorMaterial(uniforms){
  return new THREE.ShaderMaterial({uniforms,vertexShader:`
    varying vec2 world; void main(){world=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    varying vec2 world;
    uniform vec2 extent,shadowOffset; uniform vec3 waxColor,shadowShape; uniform float shadowReach;
    float reach(vec2 c){return sqrt(max(dot(c,vec2(shadowShape.x*c.x+shadowShape.y*c.y,shadowShape.y*c.x+shadowShape.z*c.y)),0.));}
    void main(){
      vec2 p=world;
      // Calm matte tabletop: warm white, lit from the upper left.
      vec3 col=vec3(.966,.955,.946);
      float lightSide=smoothstep(-2.6,2.6,p.y*.8-p.x*.6);
      col*=.955+.065*lightSide;
      col=mix(col,vec3(.985,.93,.915),.16*smoothstep(.2,2.4,length(p/extent)*1.55));
      float grain=fract(sin(dot(floor(gl_FragCoord.xy),vec2(41.17,19.31)))*4375.23)-.5;
      float fibre=fract(sin(dot(floor(gl_FragCoord.xy*vec2(.33,1.)),vec2(12.9,78.2)))*43758.5)-.5;
      col+=grain*.011+fibre*.006;
      // 12/19 사용자: 바닥 그림자 없이
      gl_FragColor=vec4(col,1.);
    }`});
}


export function waxMaterial(uniforms,kind='pieces'){
  const pieces=kind==='pieces'||kind==='depth';
  const defines=pieces?{PIECES:1}:kind==='core'?{CORE:1}:kind==='film'?{FILM:1}:kind==='seal'?{FILM:1,SEAL:1}:{};
  return new THREE.ShaderMaterial({uniforms,defines,transparent:kind==='seal',depthWrite:kind!=='seal',
    side:THREE.FrontSide,vertexShader:`
    ${deformation}
    #if defined(PIECES) || defined(CORE)
    attribute float cutFace,pieceId,band;
    attribute vec3 anchor;
    uniform sampler2D bonds;
    uniform float pieceCount;
    #endif
    varying vec3 raw,vNormal,worldPos;
    varying float face,contactShade;
    void main(){
      raw=position;face=0.;contactShade=0.;
      #if defined(PIECES) || defined(CORE)
      vec4 bond=texture2D(bonds,vec2(.5,(pieceId+.5)/pieceCount));
      vec3 ray=normalize(position),hub=anchor;
      float slope=clamp(1.25*dot(ray-hub,bond.xyz),-1.,1.);
      vec4 grip=impression(hub);
      float yielding=smoothstep(.38,.95,bond.w)*(.55*grip.r+.34*grip.g);
      // The wax and the skin directly under it use the same material patch.
      // Only the bordering strip stretches open as the local shell fractures.
      float opening=clamp(bond.w*(.22+.19*slope)+yielding*(.34+.23*slope),0.,.78);
      vec3 dir=normalize(mix(ray,hub,opening*(1.-band)));
      float contact=bond.w*(1.-band);
      float seat=${coreRadius}+.024*impression(dir).g+contact*(.020*slope-.013);
      // Clay squeezed out of the shallow seat forms a lip along the cut.
      seat+=.034*bond.w*sin(3.14159265*band)*(1.-band)*(1.-band);
      vec3 n=normalize(dir-.025*contact*bond.xyz);
      #ifdef PIECES
      face=cutFace;
      float thickness=${coatRadius}-length(position);
      float bedded=yielding*smoothstep(.05,.80,-slope);
      float exposed=.017+bond.w*(.003+.010*slope)-.016*bedded;
      float radius=seat+exposed-thickness;
      if(face>.99)n=-n;
      else if(face>.5)n=normal;
      surface(dir*radius,n,worldPos,vNormal);
      #else
      contactShade=.40*bond.w*exp(-5.8*band);
      surface(dir*seat,n,worldPos,vNormal);
      #endif
      #else
      surface(position,normal,worldPos,vNormal);
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*vec4(worldPos,1.);
    }`,fragmentShader:kind==='depth'?'void main(){gl_FragColor=vec4(1.);}':`
    uniform vec3 waxColor,underColor;uniform float batch;
    #ifdef FILM
    uniform sampler2D interiorImage;uniform vec2 viewport,extent;
    #endif
    varying vec3 raw,vNormal,worldPos;varying float face,contactShade;
    ${noise}${lighting}
    void main(){
      vec3 n=normalize(vNormal);
      #ifdef FILM
      vec3 r=reflect(vec3(0,0,-1),n);
      float facing=clamp(n.z,0.,1.);
      float rim=pow(1.-facing,2.6);
      vec2 uv=mat2(.94,-.342,.342,.94)*(r.xy-vec2(-.37,.54));
      vec2 box=abs(uv)-vec2(.230,.068)+.042;
      float rect=length(max(box,0.))+min(max(box.x,box.y),0.)-.042;
      float lamp=(1.-smoothstep(-.018,.065,rect))*smoothstep(.08,.50,r.z);
      float fill=exp(-pow((r.x-.61)/.11,2.)-pow((r.y+.28)/.21,2.))*smoothstep(-.15,.4,r.z);
      float strip=exp(-pow((r.x+.84)/.055,2.)-pow((r.y+.01)/.40,2.))*smoothstep(-.5,-.08,r.z);
      float grazing=exp(-pow((facing-.18)/.075,2.));
      vec3 reflected=mix(vec3(.43,.51,.55),vec3(.94,.97,.965),smoothstep(-.6,.7,r.y-r.x*.5));
      float shoulder=exp(-pow((r.x+.65+.18*r.y)/.12,2.)-pow((r.y-.12)/.48,4.))*smoothstep(.05,.50,r.z);
      float glint=clamp(.83*lamp+.21*shoulder+.64*strip+.39*fill+.45*grazing,0.,1.);
      float alpha=.028+.60*rim;
      vec3 reflectedLight=mix(reflected,vec3(1.,.999,.986),glint/(alpha+glint));
      float reflection=min(.94,alpha+glint);
      #ifdef SEAL
      gl_FragColor=vec4(reflectedLight,reflection);
      #else
      vec2 bend=n.xy*(.006+.021*(1.-facing))/(2.*extent);
      vec3 transmitted=texture2D(interiorImage,gl_FragCoord.xy/viewport-bend).rgb;
      gl_FragColor=vec4(mix(transmitted,reflectedLight,reflection),1.);
      #endif
      #else
      float milk=noise3(raw*5.+vec3(batch,.3,.8));
      vec3 base=mix(waxColor,vec3(1.,.995,.978),.05+.10*milk);
      #if defined(PIECES) || defined(CORE)
      vec3 facet=normalize(cross(dFdx(worldPos),dFdy(worldPos)));
      n=normalize(mix(n,facet,.34));
      #endif
      #ifdef CORE
      // Broad swirls in the butter slime follow its material coordinates.
      float fold=noise3(raw*2.7+vec3(batch,milk,0.));
      float ribbon=noise3(vec3(raw.x*3.+fold*3.,raw.y*9.+fold*4.,raw.z*3.));
      float cream=smoothstep(.29,.72,ribbon);
      base=mix(underColor,vec3(1.,.982,.92),.09+.35*cream);
      float striation=sin(28.*raw.y+11.*fold+6.*ribbon);
      base*=(.985+.015*striation)*(1.-contactShade);
      #endif
      base=mix(base,mix(waxColor,vec3(1.,.98,.93),.50),face*.85);
      float diffuse=smoothstep(-.87,.97,dot(n,KEY));
      vec3 col=base*mix(vec3(.67,.65,.68),vec3(1.01,.995,.975),diffuse);
      col+=.020*pow(max(dot(n,normalize(KEY+vec3(0,0,1))),0.),9.);
      float grain=noise3(raw*126.)-.5;
      col+=grain*(.012+.024*face);
      #ifdef CORE
      col*=1.-.31*occlusion(worldPos+n*.003,.0019,.00045,.050);
      #else
      col*=1.-(.24+.10*face)*smoothstep(-.12,.35,dot(n,KEY))*occlusion(worldPos+n*.020,.003,.0035,.068);
      #endif
      gl_FragColor=vec4(col,1.);
      #endif
    }`});
}
