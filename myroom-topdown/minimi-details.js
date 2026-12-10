// Draw on one native-size pose before the room scales or mirrors the character.
(() => {
  'use strict';
  const choices = {
    face: ['기본 얼굴', '동그란 볼', '갸름한 턱'],
    eyes: ['기본 눈매', '반짝이는 눈', '나른한 눈매'],
    expression: ['기본 표정', '활짝 웃기', '수줍은 미소', '깜짝 놀람'],
    accessory: ['장식 없음', '데이지 핀', '체리 핀', '동그란 안경', '새틴 리본']
  };

  // Coordinates are measured in the original, unflipped pose. Each entry is
  // [left eye x/y, right eye x/y, mouth x/y, eye half-width, eye half-height].
  const originalFront = [
    [31,41,49,41,40,47,5,5], [30,39,48,39,39,45,5,5], [30,43,48,43,39,48,5,5]
  ];
  const originalSide = [
    [25,40,0,0,20,48,3,5], [24,40,0,0,19,48,3,5], [25,43,0,0,20,51,3,5]
  ];
  const originalSleep = [23,35,40,35,31,40,5,3];
  function landmark(mode) {
    const profile=mode.view===1, asleep=mode.view===3, row=mode.pose || 0;
    const p=asleep ? originalSleep : (profile ? originalSide : originalFront)[row];
    return {eyes:profile ? [[p[0],p[1]]] : [[p[0],p[1]],[p[2],p[3]]],
      mouth:[p[4],p[5]],rx:p[6],ry:p[7],profile,asleep};
  }

  // Move pixels from the existing drawing so the skin, fringe and lash colours
  // of the approved doll stay intact under every hairstyle.
  function warp(ctx, rect, sample) {
    const width=ctx.canvas.width, height=ctx.canvas.height;
    const left=Math.max(0,Math.floor(rect[0])), right=Math.min(width,Math.ceil(rect[2]));
    const top=Math.max(0,Math.floor(rect[1])), bottom=Math.min(height,Math.ceil(rect[3]));
    if (left>=right || top>=bottom) return;
    const original=ctx.getImageData(0,0,width,height), result=ctx.createImageData(right-left,bottom-top);
    const source=original.data, target=result.data;
    for(let y=top;y<bottom;y++) for(let x=left;x<right;x++) {
      const [sx,sy]=sample(x,y);
      // Sampling on the native pixel grid retains the original pixel clusters.
      const from=4*(Math.min(height-1,Math.max(0,Math.round(sy)))*width+Math.min(width-1,Math.max(0,Math.round(sx))));
      const dest=4*((y-top)*(right-left)+x-left);
      for(let channel=0;channel<4;channel++) target[dest+channel]=source[from+channel];
    }
    ctx.putImageData(result,left,top);
  }

  function shapeCheeks(ctx,l,face) {
    if(!face)return;
    const [mx,my]=l.mouth, eye=l.eyes[0];
    const radius=l.profile ? 11 : (l.eyes[1][0]-eye[0])*.5+8;
    const cx=l.profile ? mx+7 : mx;
    const cy=(eye[1]+my)/2+2, end=my+8;
    const changes=face===1 ? [2.5,1.5] : [-2.8,-1.3];
    warp(ctx,[cx-radius-4,eye[1],cx+radius+4,end+2],(x,y)=>{
      const u=(x-cx)/radius;
      const vertical=y<=cy ? (y-eye[1])/(cy-eye[1]) : (end-y)/(end-cy);
      const cheek=Math.max(0,Math.min(1,vertical))*Math.max(0,1-Math.abs(Math.abs(u)-.77)/.48);
      const chin=Math.max(0,1-Math.abs(y-(my+2))/7)*Math.max(0,1-Math.abs(u)*1.4);
      return [x-Math.sign(u)*changes[0]*cheek,y-changes[1]*chin];
    });
  }
  function styleEyes(ctx,l,style) {
    if(!style || l.asleep)return;
    for(const [cx,cy] of l.eyes) {
      const rx=l.rx+1.5, ry=l.ry+1.5;
      warp(ctx,[cx-rx,cy-ry,cx+rx+1,cy+ry+1],(x,y)=>{
        const u=(x-cx)/rx,v=(y-cy)/ry;
        const envelope=Math.max(0,1-u*u)*Math.max(0,1-v*v);
        const vertical=style===1 ? -.46 : .96;
        return [x-(style===1?.28:.10)*(x-cx)*envelope,y+vertical*(y-cy)*envelope];
      });
      if(style===1) {
        const x=cx-(l.profile?0:1);
        dot(ctx,x,cy-1,'#fff9eb');
        if(l.rx>=4){dot(ctx,x+1,cy-2,'#fff1d5');dot(ctx,cx+2,cy+2,'#d38878');}
      }
    }
  }
  function dot(g,x,y,c,w=1,h=1) {g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);}
  const mouthPaint=[
    [],
    ['.ssss.','scddcs','.cttc.','..cc..'],
    ['s...s','.scs.'],
    ['.ss.','sdds','spts','.ss.']
  ];
  const ink={s:'#b67566',c:'#995758',d:'#723a40',p:'#ffc6b2',t:'#e99890'};
  function brush(g,x,y,pattern,palette) {
    pattern.forEach((row,j)=>Array.from(row).forEach((letter,i)=>{if(palette[letter])dot(g,x+i,y+j,palette[letter]);}));
  }
  function expression(ctx,l,mood) {
    if(!mood)return;
    const [cx,cy]=l.mouth;
    // Sleep poses keep their hand-drawn closed eyes and resting mouth.
    // A soft blush can still be visible above the duvet.
    if(mood===2) {
      const points=l.profile?[[l.eyes[0][0]+2,l.eyes[0][1]+4]]:l.eyes.map(([x,y],i)=>[x+(i?2:-2),y+4]);
      for(const [x,y] of points){
        dot(ctx,x-2,y,'rgba(221,111,110,.52)',4,2);
        dot(ctx,x-3,y+1,'rgba(239,153,135,.66)',5,1);
        dot(ctx,x-1,y,'#ffc7ad');
      }
    }
    if(l.asleep)return;
    if(l.profile) {
      // The nose and lip share the left face silhouette in profile; preserve
      // its outline and add expression just inside the existing contour.
      const x=Math.round(cx+1);
      if(mood===1){dot(ctx,x,cy,'#b36c65',3,1);dot(ctx,x,cy+1,'#df9986',2,1);}
      if(mood===3){dot(ctx,x,cy-1,'#b47367',2,3);dot(ctx,x+1,cy,'#7e4246');}
      return;
    }
    const radius=l.rx>=4?4:3;
    const left=Math.round(cx-radius), t=Math.round(cy-1);
    const pixels=ctx.getImageData(0,0,ctx.canvas.width,ctx.canvas.height);
    const sample=(x,y)=>{
      const i=(y*pixels.width+x)*4;
      return [pixels.data[i],pixels.data[i+1],pixels.data[i+2],pixels.data[i+3]];
    };
    // Replace the original mouth first. Skin samples on its two sides retain
    // the local highlight, including the warmer complexion of wardrobe faces.
    for(let row=0;row<3;row++){
      const a=sample(left-1,t+row), b=sample(left+2*radius+1,t+row);
      for(let col=0;col<=2*radius;col++){
        const k=col/(2*radius), c=a.slice(0,3).map((v,i)=>Math.round(v*(1-k)+b[i]*k));
        dot(ctx,left+col,t+row,'rgb('+c.join(',')+')');
      }
    }
    const pattern=mouthPaint[mood];
    brush(ctx,cx-Math.floor(pattern[0].length/2),cy-1,pattern,ink);
  }

  // Pixel outlines, rim shadows and off-centre highlights match the small
  // specular clusters already painted on the room doll's two hair ribbons.
  const pins=[
    null,
    {pixels:['...ss....','..swws...','.sswwss..','swcggwws.','swwGgwws.','.ssccss..','..swws...','...ss....'],palette:{s:'#a56d64',w:'#fff3d8',c:'#e7c6ae',g:'#deb44a',G:'#ffe68c'}},
    {pixels:['.....ggs.','....gGg..','...gg.s..','..s..s...','.rrs.rrs.','rRrrrRrrs','rrrrsrrrs','.rrs.rrs.'],palette:{g:'#668249',G:'#b3c873',s:'#774444',r:'#d15369',R:'#ffac9e'}},
    null,
    {pixels:['ss.....ss.','sRrs.srRss','srRrsrRrss','.srGcGrss.','..sssrs...','..rs.rs...','.rRs.sRs..','.ss...ss..'],palette:{s:'#804761',R:'#ffc3cf',r:'#d985a1',G:'#f2c39a',c:'#a85d78'}}
  ];
  function glasses(ctx,l) {
    const big=l.rx>=4;
    const rw=big?7:5,rh=big?5:4;
    for(const [cx,cy] of l.eyes) {
      const x=Math.round(cx),y=Math.round(cy), edge='#966b58', glint='#fce6ae', shade='#ba956d';
      dot(ctx,x-rw+2,y-rh,edge,rw*2-3);
      dot(ctx,x-rw+1,y-rh+1,glint,2);dot(ctx,x+rw-2,y-rh+1,edge,2);
      dot(ctx,x-rw,y-rh+2,edge,1,rh*2-3);dot(ctx,x+rw,y-rh+2,edge,1,rh*2-3);
      dot(ctx,x-rw+1,y+rh-1,shade,2);dot(ctx,x+rw-2,y+rh-1,edge,2);
      dot(ctx,x-rw+2,y+rh,shade,rw*2-3);
      dot(ctx,x-rw+2,y-rh+2,'#fff3dd');
    }
    const [a,b]=l.eyes;
    if(b){
      const from=Math.round(a[0])+rw, to=Math.round(b[0])-rw;
      for(let x=from;x<=to;x++){
        const y=a[1]+(b[1]-a[1])*(x-from)/Math.max(1,to-from);
        dot(ctx,x,y-1,'#90644f');
      }
    }else{
      const [x,y]=a;dot(ctx,x+rw+1,y-1,'#795b4c',3,1);dot(ctx,x+rw+4,y-2,'#a17f5a',4,1);
    }
  }
  function decorate(ctx,l,mode,id){
    if(!id)return;
    if(id===3){if(mode.view!==2 && !l.asleep)glasses(ctx,l);return;}
    const pin=pins[id];if(!pin)return;
    const [eyeX,eyeY]=l.eyes[0],rear=mode.view===2;
    let x,y;
    if(rear){
      const neck=[40,[53,52,62][mode.pose||0]];
      x=neck[0]+16;y=neck[1]-34;
    }else if(l.profile){x=eyeX+10;y=eyeY-13;}
    else{x=eyeX-7;y=eyeY-13;}
    // Both the current left sheet and its rightward mirror use this same pin.
    brush(ctx,x-3,y-2,pin.pixels,pin.palette);
  }
  function paint(ctx,look,mode) {
    if(!(look.face || look.eyes || look.expression || look.accessory))return;
    const l=landmark(mode);
    if(mode.view!==2) {
      styleEyes(ctx,l,look.eyes||0);
      expression(ctx,l,look.expression||0);
      shapeCheeks(ctx,l,look.face||0);
    }
    decorate(ctx,l,mode,look.accessory||0);
  }
  const hairs=['리본 양갈래','턱선 단발','리본 반묶음','밤톨 쇼트'];
  const hairFiles=new URL('art/wardrobe/native-cuts/',document.currentScript.src);
  let hairMaps, pendingMaps;
  function ready() {
    if(!pendingMaps) pendingMaps=Promise.all([1,2,3].map(async cut=>{
      const image=new Image();image.src=new URL('cut-'+cut+'.webp',hairFiles).href;
      await image.decode();return image;
    })).then(maps=>{hairMaps=maps;}).catch(error=>{pendingMaps=undefined;throw error;});
    return pendingMaps;
  }
  // The input canvas contains only the approved character's dyed head. Each
  // alternative keeps the original face in exactly the same pose registration.
  function paintHair(ctx,look,{view,pose=0}) {
    const cut=Number(look.hair)||0;if(!cut)return;
    const image=hairMaps?.[cut-1];
    if(!image)throw new Error('미니미 머리 그림을 불러오지 못했어요.');
    const sleep=view===3, w=sleep?64:80, h=sleep?91:100;
    const x=(look.color||0)*240+(sleep?0:view*80), y=sleep?300:pose*100;
    ctx.clearRect(0,0,w,h);ctx.drawImage(image,x,y,w,h,0,0,w,h);
  }
  window.MinimiDetails={choices,paint,hairs,ready,paintHair};
})();
