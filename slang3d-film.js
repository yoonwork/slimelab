import * as T from './three.module.min.js';

const vertexShader = `
attribute vec3 localPos;
uniform vec4 contacts[3]; // resting x/y, depth, direction of the rubbed fold
uniform float squeeze;
varying vec3 vNormal, vLocal, vSurface;
varying vec2 vUv;
varying float vFacing;
float heightAt(vec2 p) {
  float h=0.;
  for(int i=0;i<3;i++){
    vec4 f=contacts[i];
    if(f.z<.001)continue;
    vec2 delta=p-f.xy;
    vec2 axis=vec2(cos(f.w),sin(f.w));
    vec2 q=vec2(dot(delta,axis),dot(delta,vec2(-axis.y,axis.x)));
    q*=vec2(.92,1.12);
    float r=length(q);
    float lip=exp(-18.*(r-.43)*(r-.43));
    float folds=sin(20.*r + 3.5*q.x + 1.6*sin(6.*q.y));
    h+=f.z*(-.78*exp(-9.*dot(q,q)) + lip*(.108+.039*folds)
             +.075*exp(-18.*dot(q-vec2(.40,0),q-vec2(.40,0))));
  }
  return h<-.84 ? -.84-.14*(1.-exp((h+.84)/.14)) : h;
}
void main() {
  vec3 p=position, n=normal;
  float front=smoothstep(-.46,.21,p.z), h=heightAt(p.xy);
  vec2 slope=vec2(heightAt(p.xy+vec2(.007,0))-h,heightAt(p.xy+vec2(0,.007))-h)/.007;
  float zt=clamp((p.z+.46)/.67,0.,1.);
  float dz=max(.12,1.+h*6.*zt*(1.-zt)/.67);
  n=vec3(n.xy-slope*front*n.z/dz,n.z/dz);
  p.z+=h*front;
  vec3 scale=vec3(1.+.28*squeeze,1.-.30*squeeze,1.-.46*squeeze);
  p*=scale;
  vNormal=normalize(n/scale);vFacing=abs(normal.z);
  vLocal=localPos; vSurface=p; vUv=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`;

const fragmentShader = `
varying vec3 vNormal,vLocal,vSurface;
varying vec2 vUv;
varying float vFacing;
uniform sampler2D tabletop;
uniform vec2 resolution;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*4375.5453);}
float boxLight(vec3 n,vec3 halfAngle,vec3 axis,float width,float lengthwise){
  vec3 h=normalize(halfAngle),t=normalize(axis-h*dot(axis,h)),b=cross(h,t);
  vec2 q=vec2(dot(n,t)/lengthwise,dot(n,b)/width);
  float d=pow(abs(q.x),3.)+pow(abs(q.y),3.);
  return exp(-1.8*d)*smoothstep(.65,.92,dot(n,h));
}
void main(){
  vec3 n=normalize(vNormal), p=vLocal;
  vec3 base;
  float bump=0., matte=1.;
  #if PART == 1
    float vein=exp(-abs(vUv.x-.5)*28.);
    float strokes=sin(54.*vUv.y-15.*abs(vUv.x-.5));
    base=mix(vec3(.18,.49,.19),vec3(.57,.77,.28),.23+.36*vUv.y+.31*vein+.055*strokes);
    if(n.z<0.)n=-n;
    matte=.72;
  #elif PART == 2
    base=vec3(.33,.54,.19);
  #elif SHAPE == 0
    float row=floor(vUv.y*10.);
    float count=floor(8.+12.*sin((row+.5)*.31416));
    float col=floor(vUv.x*count+mod(row,2.)*.5);
    vec2 cell=vec2(mod(col,count),row);
    vec2 q=vec2(fract(vUv.x*count+mod(row,2.)*.5)-.5,fract(vUv.y*10.)-.5);
    q+=.15*(vec2(hash(cell),hash(cell+34.))- .5);
    q.x+=q.y*.15*sin(row+col);
    float d=length(q*vec2(1.32,.88));
    float depression=exp(-32.*d*d);
    float seed=1.-smoothstep(.091,.134,length((q-vec2(.006,-.022))*vec2(1.42,.85)));
    float middle=mix(.12,.70,smoothstep(-1.,.8,p.y))+.05*sin(p.x*6.+p.y*4.);
    base=mix(vec3(.73,.045,.114),vec3(.98,.21,.215),middle);
    base*=1.-.19*depression;
    base=mix(base,vec3(.98,.57,.32),seed*.81);
    bump=-.034*depression+.026*seed;
  #elif SHAPE == 1
    base=mix(vec3(1.,.73,.45),vec3(.96,.35,.43),smoothstep(-1.,.72,p.x+.35*p.y+.09*sin(p.y*8.)));
  #elif SHAPE == 2
    float band=1.-smoothstep(.012,.023,abs(p.y+.55+.15*p.x)-.125);
    float roof=smoothstep(.38,.40,p.y);
    base=mix(vec3(.99,.95,.84),vec3(.40,.70,.82),max(roof,band));
    vec2 q=(p.xy-vec2(0.,-.03))/vec2(.29,.31);
    float drop=length(vec2(q.x*(1.+.63*clamp(q.y,-.2,1.)),q.y));
    base=mix(base,vec3(.37,.66,.79),(1.-smoothstep(.93,1.,drop))*step(.4,p.z));
  #elif SHAPE == 3
    base=mix(vec3(.88,.18,.39),vec3(1.,.53,.61),.5+.35*p.y);
  #elif SHAPE == 4
    base=mix(vec3(.66,.78,.96),vec3(1.,.97,.91),smoothstep(-.65,.38,p.y+.13*p.x));
  #elif SHAPE == 5
    base=mix(vec3(.99,.69,.19),vec3(1.,.90,.49),.56+.26*p.y+.12*sin(p.x*3.+p.z));
  #else
    float m=abs(p.y);
    float cream=1.-smoothstep(.101,.138,m+.014*sin(21.*p.x+12.*p.z));
    float foot=exp(-330.*(m-.205)*(m-.205));
    base=mix(vec3(.74,.54,.81),vec3(.91,.70,.91),smoothstep(-.5,.53,p.y));
    base*=1.-foot*(.10+.06*sin(58.*p.x-23.*p.z));
    base=mix(base,vec3(1.,.88,.68),cream);
  #endif
  #if PART == 0
    // A faint overlap where two sheets of tape meet; both edges catch the light.
    float seam=p.x-.62-.085*sin(p.y*3.+p.z);
    bump+=.008*exp(-abs(seam)*76.);
    base+=.016*exp(-abs(seam)*39.);
  #endif
  // Convert the embossed film height to a normal in the deformed tangent plane.
  vec3 sx=dFdx(vSurface),sy=dFdy(vSurface),a=cross(sy,n),b=cross(n,sx);
  float det=dot(sx,a);
  if(abs(det)>.00000001)n=normalize(n-sign(det)*(dFdx(bump)*a+dFdy(bump)*b)/abs(det));
  float lit=dot(n,normalize(vec3(-.48,.68,.63)));
  float rim=pow(1.-clamp(n.z,0.,1.),2.5);
  vec3 color=base*(.73+.27*lit)+base*vec3(.10,.047,.015)*rim;
  color=mix(color,vec3(1.,.81,.69),.18*rim);
  vec3 h=normalize(vec3(-.42,.56,.76));
  color+=vec3(.99,.88,.79)*(.106*pow(max(dot(n,h),0.),5.)+
    matte*(.57*boxLight(n,h,vec3(.97,.22,0),.10,.41)+
    .20*boxLight(n,vec3(-.44,.69,.65),vec3(.97,.22,0),.033,.29)+
    .25*boxLight(n,vec3(.72,.30,.58),vec3(.2,.92,0),.052,.36)));
  color+=vec3(.76,.84,1.)*.18*pow(max(dot(n,normalize(vec3(-.77,-.42,.32))),0.),12.);
  #if PART == 0
    // Along the edge the clear folded tape extends beyond the pigmented filling.
    float edge=1.-smoothstep(.025,.33,vFacing);
    vec2 transmitted=gl_FragCoord.xy/resolution-.018*n.xy;
    vec3 behind=pow(texture2D(tabletop,transmitted).rgb,vec3(1./2.2));
    color=mix(color,behind*(.84+.16*base),edge*(.19+.24*edge));
  #endif
  gl_FragColor=vec4(clamp(color,0.,1.),1.);
}`;

export function film(kind,part,uniforms){
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{SHAPE:kind,PART:part},side:part===1?T.DoubleSide:T.FrontSide});
}
