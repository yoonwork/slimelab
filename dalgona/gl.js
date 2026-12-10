// 달고나 그리기 (WebGL1): 나무 판·철판·연탄·국자·설탕·달고나 조각
var GLR=(function(){
var gl,cv,P={},quad,bgTex,bgFb,bgW=0,bgH=0,noiseTex,ladleTex;
var VS='attribute vec2 a;uniform vec2 uRes,uC,uE;uniform float uR;varying vec2 vt;void main(){vt=a*.5+.5;vec2 p=a*uE;float c=cos(uR),s=sin(uR);p=vec2(c*p.x-s*p.y,s*p.x+c*p.y)+uC;gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0.,1.);}';
var NOISE='float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}';
var ENV='vec3 env(vec3 n,vec2 q){vec3 r=reflect(vec3(0.,0.,-1.),n);vec2 e=r.xy*.9+(q-.5)*.55;vec3 c=mix(vec3(.30,.22,.16),vec3(.85,.78,.66),smoothstep(-.9,.6,-e.y));vec2 w=(e-vec2(-.30,-.38))/vec2(.22,.15);float win=smoothstep(1.,.55,abs(w.x))*smoothstep(1.,.5,abs(w.y));float mull=smoothstep(.03,.1,abs(w.x))*smoothstep(.04,.12,abs(w.y));c=mix(c,vec3(1.25,1.18,1.04),win*mull*.6);vec2 w2=(e-vec2(.38,-.10))/vec2(.05,.30);c+=vec3(.5,.42,.3)*step(abs(w2.x),1.)*step(abs(w2.y),1.)*.6;return c;}';
var FS_BG='precision highp float;uniform vec2 uRes,uC;uniform float uS,uMode,uDpr;'+NOISE+
'float rr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}'+
'void main(){vec2 f=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y);vec2 w=f/uDpr/150.;'+
'float pl=floor(w.y/0.9);vec2 g=vec2(w.x*.32+pl*7.3,w.y*7.+fbm(w*vec2(.5,3.))*2.);float gr=fbm(g);float ring=sin((w.x+fbm(w*vec2(.8,2.)+pl)*3.)*9.+gr*6.)*.5+.5;'+
'vec3 col=mix(vec3(.42,.24,.12),vec3(.70,.45,.25),gr*.75+ring*.15)*(0.9+0.2*h1(vec2(pl,3.)));'+
'float gap=smoothstep(.015,.0,abs(fract(w.y/0.9)-.0))+smoothstep(.985,1.,fract(w.y/0.9));col*=1.-.55*gap;'+
'vec2 u=f/uRes;col*=mix(.72,1.18,smoothstep(1.2,.0,length(u-vec2(.18,.0))));col+=vec3(.10,.06,.0)*smoothstep(.9,.0,length(u-vec2(.15,.05)));'+
'vec2 p=(f-uC)/uS;'+
'if(uMode<.5){float d=rr(p,vec2(1.),.14);float sh=smoothstep(.10,-.06,rr(p-vec2(.03,.06),vec2(1.),.16));col*=1.-.55*sh*step(0.,d);'+
' if(d<0.){float br=fbm(vec2(p.x*1.6,p.y*70.))*.6+fbm(vec2(p.x*9.,p.y*260.))*.4;vec3 st=vec3(.60,.60,.62)*(.82+.32*br);'+
' st+=vec3(.42,.36,.28)*smoothstep(1.3,.1,length(p-vec2(-.55,-.7)))*.55;st*=mix(1.,.80,smoothstep(.3,1.4,length(p-vec2(-.4,-.5))));'+
' float bev=smoothstep(-.045,0.,d);vec2 nb=normalize(p+1e-4);st+=bev*(.25*clamp(-nb.x-nb.y,-1.,1.));st*=1.-.4*smoothstep(-.012,0.,d);'+
' float sp=step(.996,h1(floor(f/uDpr/1.5)));st=mix(st,vec3(1.,.95,.85),sp*.5);col=st;}}'+
'else{float r=length(p);col*=1.-.5*smoothstep(1.25,1.02,r);'+
' if(r<1.08){vec3 iron=vec3(.16,.13,.12)*(.7+.6*fbm(p*9.));iron+=.12*smoothstep(1.08,1.0,r)*smoothstep(.9,1.04,r);col=iron;}'+
' if(r<.98){vec3 ct=vec3(.19,.18,.18)*(.6+.7*fbm(p*14.));vec2 hp=p/.205;vec2 hq=vec2(hp.x+.5*mod(floor(hp.y),2.),hp.y);vec2 hc=fract(hq)-.5;float hole=length(hc);'+
'  float glow=.6+.6*fbm(floor(hq)*3.1);vec3 hot=mix(vec3(.9,.2,.02),vec3(1.,.72,.25),glow)*glow;col=mix(ct,hot,smoothstep(.27,.20,hole));col+=vec3(.6,.16,.02)*smoothstep(.45,.22,hole)*.35*glow;}}'+
'col*=1.-.35*smoothstep(.55,1.15,length(u-.5)*1.3);gl_FragColor=vec4(col,1.);}';
var FS_BLIT='precision mediump float;varying vec2 vt;uniform sampler2D uT;void main(){gl_FragColor=texture2D(uT,vec2(vt.x,1.-vt.y));}';
var FS_CANDY='precision highp float;varying vec2 vt;uniform sampler2D uA,uN;uniform vec2 uTx,uLd,uDn,uOrg,uSz;uniform float uCar,uFoam,uBurn,uPuff,uK,uWall,uLit,uSp,uDes;uniform vec3 uTint;'+ENV+
'float hg(vec2 t){vec4 a=texture2D(uA,t);vec2 q=uOrg+t*uSz;vec4 n=texture2D(uN,q*2.2);float m=smoothstep(.2,.8,a.a);vec2 c=q*2.-1.;'+
' float pits=smoothstep(.17,.03,n.g)*step(.6,n.b)*(1.-a.g);return m*(a.r*.55+uPuff*max(0.,1.-dot(c,c)*1.25)*.6-a.g*.32-a.b*.12-pits*.06+n.r*.025*(1.-uPuff)+uPuff*n.g*.05);}'+
'void main(){vec4 a=texture2D(uA,vt);vec2 q=uOrg+vt*uSz;float m=smoothstep(.25,.75,a.a);vec4 n=texture2D(uN,q*2.2),n2=texture2D(uN,q*.6+.3);'+
' float wall=0.;if(m<.5){for(int i=1;i<7;i++){float s=texture2D(uA,vt-uDn*uTx*float(i)*uWall).a;if(s>.5&&wall==0.)wall=float(i);}if(wall==0.)discard;}'+
' if(wall>0.){vec4 nb=texture2D(uN,q*6.);vec3 wc=mix(vec3(.97,.78,.42),vec3(.55,.28,.08),uCar*.9)*(.62+.38*smoothstep(.0,.25,nb.g));wc*=mix(.95,.55,wall/6.);gl_FragColor=vec4(wc*uLit,1.);return;}'+
' float e=1.;vec3 nn=normalize(vec3(-(hg(vt+vec2(uTx.x,0.))-hg(vt-vec2(uTx.x,0.)))*uK,-(hg(vt+vec2(0.,uTx.y))-hg(vt-vec2(0.,uTx.y)))*uK,1.));'+
' vec3 L=normalize(vec3(uLd*.75,.8));float dif=clamp(.55+.55*dot(nn,L),0.,1.3);float th=a.r;'+
' vec3 sig=vec3(.28,1.0,3.0)*(.5+uCar*2.0);vec3 tr=exp(-sig*(.25+th*1.15))*vec3(1.08,1.0,.9)*1.18;'+
' float fo=clamp(uFoam*(.35+.8*th)+(n2.r-.5)*.5,0.,.93);vec3 fc=mix(vec3(1.,.83,.48),vec3(.64,.34,.10),uCar)*(.45+.55*dif);'+
' vec4 ib=texture2D(uN,q*5.3+uLd*.006);float bub=smoothstep(.15,.10,ib.g)*smoothstep(.02,.07,ib.g)*step(.4,ib.b);'+
' vec3 col=mix(tr*(.75+.35*dif),fc,fo);col+=bub*(1.-fo*.7)*vec3(.35,.25,.1)*dif;col*=1.-.25*smoothstep(.1,.0,ib.g)*step(.4,ib.b)*(1.-fo);'+
' col*=mix(1.,.45,uBurn*smoothstep(.45,.85,n2.r));col*=.93+.14*n.r;'+
' float pit=smoothstep(.17,.03,n.g)*step(.6,n.b)*(1.-a.g);col*=1.-.45*pit;'+
' float g=a.g;col=mix(col,vec3(1.,.88,.64)*(.72+.45*n.a)*(.7+.3*dif),smoothstep(.3,.9,g)*.38*(1.-uPuff));col*=1.-.38*smoothstep(.55,1.,g);'+
' float c=a.b;col=mix(col,col*1.25+vec3(.10,.08,.04),smoothstep(.12,.5,c)*(1.-smoothstep(.55,.95,c))*.7);col*=1.-.85*smoothstep(.55,.95,c);'+
' float fr=.05+.95*pow(1.-nn.z,4.);vec3 rf=env(nn,q);float gl=mix(.35,.12,fo)*(1.-smoothstep(.3,.9,g)*.8);col=mix(col,rf,clamp(fr+gl*.3,0.,1.)*(1.-c*.8));'+
' vec3 H=normalize(L+vec3(0.,0.,1.));col+=pow(max(dot(nn,H),0.),70.)*uSp*(1.-g);'+
' col=mix(col,vec3(dot(col,vec3(.3,.59,.11))),uDes)*uTint;col*=uLit;gl_FragColor=vec4(col*m,m);}';
var FS_SH='precision mediump float;varying vec2 vt;uniform sampler2D uA;uniform vec2 uTx,uOff;uniform float uAl,uBl;void main(){float s=0.;for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++)s+=texture2D(uA,vt-uOff+vec2(float(i),float(j))*uTx*uBl).a;s/=25.;gl_FragColor=vec4(0.,0.,0.,s*uAl);}';
var FS_LADLE='precision highp float;varying vec2 vt;uniform sampler2D uT,uN;uniform float uTime,uLv,uCar;uniform vec2 uAsp;'+ENV+
'float hb(vec2 p){vec2 a=vec2(.66,.66),b=vec2(3.,3.);vec2 pa=p-a,ba=b-a;float h=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*h)-.085;}'+
'void main(){vec2 p=(vt*2.-1.)*uAsp;float r=length(p);vec3 col;float al=1.;float dh=hb(p);'+
' if(r>1.){ if(dh>0.){float sh=smoothstep(.12,0.,min(r-1.,dh+.02));gl_FragColor=vec4(0.,0.,0.,sh*.45);return;} vec2 ax=normalize(vec2(1.,1.));float s=dot(p-vec2(.66),vec2(-ax.y,ax.x))/.085;vec3 n=normalize(vec3(-ax.y*s,ax.x*s,sqrt(max(0.,1.-s*s))));col=vec3(.5,.5,.52)*(.6+.4*n.z)+env(n,vt)*.55;gl_FragColor=vec4(col,1.);return;}'+
' vec3 n=normalize(vec3(-p*.55,1.));float lip=smoothstep(.90,.97,r);n=normalize(mix(n,normalize(vec3(p*1.4,.5)),lip));'+
' float br=texture2D(uN,vec2(r*3.,atan(p.y,p.x)*.08)).r;vec3 st=vec3(.55,.55,.57)*(.75+.35*br)*(.75+.35*n.z);st=mix(st,env(n,vt*.6+.2),.55);st*=1.-.3*smoothstep(.97,1.,r);'+
' col=st;float R=.80*uLv;'+
' if(uLv>0.&&r<R){vec2 t=p/R*.5+.5;vec4 s=texture2D(uT,t);vec4 nz=texture2D(uN,p*.9+.5),nz2=texture2D(uN,p*2.3);float v=s.r;'+
'  float d=(1.-r*r/(R*R))*.9+.25;vec3 sig=vec3(.15,.55,1.6)*(v*v*5.+.04)+vec3(2.)*smoothstep(.82,1.,v)*4.;vec3 tr=exp(-sig*d);'+
'  vec3 ln=normalize(vec3(-p*.12+(nz.r-.5)*.15,1.));float bid=nz.b;float ph=fract(bid*7.31+uTime*(.35+bid*.4));float bb=smoothstep(.10,.03,nz.g)*step(ph,.35)*smoothstep(.18,.4,v)*(1.-s.a);'+
'  vec3 liq=tr*st*1.35+env(ln,vt)*.08;liq+=bb*vec3(.5,.4,.25)*.8;liq*=1.-bb*.25*smoothstep(.06,.0,nz.g);'+
'  vec3 grn=vec3(.97,.95,.92)*(.72+.3*nz2.a)*(.85+.25*n.z);grn+=step(.985,nz2.a)*.5;'+
'  vec3 fc=mix(vec3(1.,.88,.60),vec3(.72,.42,.13),clamp(v*.95,0.,1.))*(.68+.45*smoothstep(.0,.22,nz2.g))*(.85+.2*n.z);fc+=env(normalize(vec3(-p*.25,1.)),vt)*.1;'+
'  vec3 c=mix(liq,grn,s.g);c=mix(c,fc,s.a);c=mix(c,vec3(.98,.98,.96)*(.85+.2*nz2.a),s.b);'+
'  c*=1.-.35*smoothstep(R-.06,R,r);col=mix(c,col,smoothstep(R-.012,R,r));}'+
' gl_FragColor=vec4(col,al);}';
function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o;}
function prog(fs,vs){var p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs||VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));var u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(var i=0;i<n;i++){var a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name);}return{p:p,u:u};}
function tex(w,h,data,rep,fmt){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,fmt||gl.RGBA,w,h,0,fmt||gl.RGBA,gl.UNSIGNED_BYTE,data||null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);var w2=rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,w2);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,w2);return t;}
function makeNoise(){var N=256,d=new Uint8Array(N*N*4),G=16,cs=N/G,pts=[];
  function rnd(i){var x=Math.sin(i*12.9898+78.233)*43758.5453;return x-Math.floor(x);}
  for(var j=0;j<G;j++)for(var i=0;i<G;i++)pts.push([(i+rnd(i*31+j*7+1))*cs,(j+rnd(i*13+j*57+3))*cs,rnd(i*91+j*17+5)]);
  var V=32,vv=new Float32Array(V*V);for(var k=0;k<V*V;k++)vv[k]=rnd(k*3.7+11);
  function val(x,y,s){var X=x*s/N,Y=y*s/N,i=Math.floor(X),j=Math.floor(Y),fx=X-i,fy=Y-j;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);function g(a,b){a=((a%s)+s)%s;b=((b%s)+s)%s;return vv[(b*V+a)%(V*V)];}return(g(i,j)*(1-fx)+g(i+1,j)*fx)*(1-fy)+(g(i,j+1)*(1-fx)+g(i+1,j+1)*fx)*fy;}
  for(var y=0;y<N;y++)for(var x=0;x<N;x++){var o=(y*N+x)*4;var f=val(x,y,4)*.5+val(x,y,8)*.3+val(x,y,16)*.2;
    var ci=Math.floor(x/cs),cj=Math.floor(y/cs),best=1e9,id=0;for(var b=-1;b<=1;b++)for(var a=-1;a<=1;a++){var ii=(ci+a+G)%G,jj=(cj+b+G)%G,pp=pts[jj*G+ii];var dx=pp[0]+(ci+a-ii)*cs-x,dy=pp[1]+(cj+b-jj)*cs-y,dd=dx*dx+dy*dy;if(dd<best){best=dd;id=pp[2];}}
    d[o]=f*255;d[o+1]=Math.min(255,Math.sqrt(best)/cs*255);d[o+2]=id*255;d[o+3]=Math.random()*255;}
  return tex(N,N,d,true);}
function init(c){cv=c;gl=c.getContext('webgl',{premultipliedAlpha:true,alpha:false,antialias:false,preserveDrawingBuffer:false});if(!gl)return false;
  P.bg=prog(FS_BG,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}');P.blit=prog(FS_BLIT);P.candy=prog(FS_CANDY);P.sh=prog(FS_SH);P.ladle=prog(FS_LADLE);
  quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  noiseTex=makeNoise();ladleTex=tex(64,64,new Uint8Array(64*64*4));gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);return true;}
function use(p){gl.useProgram(p.p);return p.u;}
function bg(mode,cx,cy,S,dpr){var W=cv.width,H=cv.height;if(!bgTex||bgW!==W||bgH!==H){if(bgTex)gl.deleteTexture(bgTex);bgTex=tex(W,H,null);if(!bgFb)bgFb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,bgFb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,bgTex,0);bgW=W;bgH=H;}
  gl.bindFramebuffer(gl.FRAMEBUFFER,bgFb);gl.viewport(0,0,W,H);gl.disable(gl.BLEND);var u=use(P.bg);gl.uniform2f(u.uRes,W,H);gl.uniform2f(u.uC,cx*dpr,cy*dpr);gl.uniform1f(u.uS,S*dpr);gl.uniform1f(u.uMode,mode);gl.uniform1f(u.uDpr,dpr);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
function begin(){var W=cv.width,H=cv.height;gl.viewport(0,0,W,H);gl.disable(gl.BLEND);var u=use(P.blit);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bgTex);gl.uniform1i(u.uT,0);gl.uniform2f(u.uRes,W,H);gl.uniform2f(u.uC,W/2,H/2);gl.uniform2f(u.uE,W/2,H/2);gl.uniform1f(u.uR,0);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);}
// o: {tex,tw,th,org:[x,y],sz:[w,h],cx,cy (device px), ext:[px,px], rot, z, car,foam,burn,puff,lit}
function piece(o,dpr,shadowOnly){var W=cv.width,H=cv.height,u;
  if(shadowOnly!==false){u=use(P.sh);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,o.tex);gl.uniform1i(u.uA,0);gl.uniform2f(u.uRes,W,H);var z=o.z||0;gl.uniform2f(u.uC,o.cx+(3+z*30)*dpr,o.cy+(5+z*50)*dpr);gl.uniform2f(u.uE,o.ext[0]*1.06,o.ext[1]*1.06);gl.uniform1f(u.uR,o.rot||0);gl.uniform2f(u.uTx,1/o.tw,1/o.th);gl.uniform2f(u.uOff,0,0);gl.uniform1f(u.uAl,.42/(1+z*3));gl.uniform1f(u.uBl,1.5+z*6+(o.ext[0]/dpr)/120);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);if(shadowOnly)return;}
  u=use(P.candy);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,o.tex);gl.uniform1i(u.uA,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noiseTex);gl.uniform1i(u.uN,1);
  gl.uniform2f(u.uRes,W,H);gl.uniform2f(u.uC,o.cx,o.cy);gl.uniform2f(u.uE,o.ext[0],o.ext[1]);var r=o.rot||0;gl.uniform1f(u.uR,r);gl.uniform2f(u.uTx,1/o.tw,1/o.th);
  var lx=-.55,ly=-.75,c=Math.cos(-r),s=Math.sin(-r);gl.uniform2f(u.uLd,c*lx-s*ly,s*lx+c*ly);gl.uniform2f(u.uDn,-s,c);gl.uniform2f(u.uOrg,o.org[0],o.org[1]);gl.uniform2f(u.uSz,o.sz[0],o.sz[1]);
  var pxPerTex=o.ext[0]*2/o.tw;gl.uniform1f(u.uWall,Math.max(.5,(1.3+(o.z||0)*3)/pxPerTex*dpr*.9)*.7);gl.uniform1f(u.uK,o.k||15);gl.uniform1f(u.uSp,.12);gl.uniform1f(u.uDes,.25);gl.uniform3f(u.uTint,1,.9,.74); /* 11/27 꿀색(시안 C): 덜 반짝, 덜 쨍하게 */
  gl.uniform1f(u.uCar,o.car);gl.uniform1f(u.uFoam,o.foam);gl.uniform1f(u.uBurn,o.burn);gl.uniform1f(u.uPuff,o.puff||0);gl.uniform1f(u.uLit,o.lit||1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
function ladle(cx,cy,R,data,lv,time,dpr){var W=cv.width,H=cv.height;gl.bindTexture(gl.TEXTURE_2D,ladleTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,64,64,gl.RGBA,gl.UNSIGNED_BYTE,data);
  var u=use(P.ladle);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,ladleTex);gl.uniform1i(u.uT,0);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noiseTex);gl.uniform1i(u.uN,1);
  var ex=R*2.4;gl.uniform2f(u.uRes,W,H);gl.uniform2f(u.uC,(cx+R*.9)*dpr,(cy+R*.9)*dpr);gl.uniform2f(u.uE,ex*dpr,ex*dpr);gl.uniform1f(u.uR,0);gl.uniform2f(u.uAsp,ex/R,ex/R);gl.uniform1f(u.uTime,time);gl.uniform1f(u.uLv,lv);
  // 국자 중심을 (cx,cy)에 두기 위해 쿼드를 옮겨서 그림: 좌표 보정
  gl.uniform2f(u.uC,cx*dpr,cy*dpr);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);}
function texFrom(w,h,data){return tex(w,h,data);}
function upd(t,w,y0,y1,data){gl.bindTexture(gl.TEXTURE_2D,t);gl.texSubImage2D(gl.TEXTURE_2D,0,0,y0,w,y1-y0,gl.RGBA,gl.UNSIGNED_BYTE,data.subarray(y0*w*4,y1*w*4));}
function del(t){if(t)gl.deleteTexture(t);}
return{init:init,bg:bg,begin:begin,piece:piece,ladle:ladle,texFrom:texFrom,upd:upd,del:del,get gl(){return gl;}};
})();
