/* 사진 공유: 플레이 화면의 슬라임을 예쁜 카드(1080x1350, 인스타 세로 비율)로 만들어 공유 시트를 열어요.
   공유 시트에서 '이미지 저장'(사진첩), 인스타·카톡 등으로 바로 보낼 수 있어요.
   window.SlimeShare.card(canvas) → PNG data URL, window.SlimeShare.share(canvas) → 공유 */
(()=>{
 const W=1080,H=1350,PINK='#ffb1db',DEEP='#ae387e',INK='#85255f';
 const font=(px,w=800)=>`${w} ${px}px ui-rounded,"Nunito","Apple SD Gothic Neo",system-ui,sans-serif`;
 function heart(g,x,y,s,c){g.save();g.fillStyle=c;g.translate(x,y);g.scale(s/16,s/16);
  // 픽셀 하트(앱 아이콘과 같은 모양)
  [[2,0,4,1],[10,0,4,1],[1,1,6,1],[9,1,6,1],[0,2,16,5],[1,7,14,2],[3,9,10,2],[5,11,6,2],[7,13,2,2]].forEach(([a,b,w,h])=>g.fillRect(a,b,w,h));g.restore()}
 function card(src){
  const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#fff0f9');bg.addColorStop(1,'#ffd9ee');g.fillStyle=bg;g.fillRect(0,0,W,H);
  // 바깥 픽셀 테두리
  g.fillStyle=DEEP;g.fillRect(24,24,W-48,10);g.fillRect(24,H-34,W-48,10);g.fillRect(24,24,10,H-48);g.fillRect(W-34,24,10,H-48);
  g.fillStyle=PINK;g.fillRect(40,40,W-80,96);
  heart(g,64,64,48,'#fff');heart(g,124,64,48,'#ffe1f1');heart(g,184,64,48,'#ffd0ea');
  g.fillStyle='#fff';g.font=font(54,900);g.textAlign='right';g.textBaseline='middle';g.fillText('SLIME LAB',W-70,90);
  // 슬라임 사진(가운데를 정사각형보다 살짝 세로로 잘라서)
  const x=70,y=170,w=W-140,h=H-170-200;
  g.fillStyle=DEEP;g.fillRect(x-8,y-8,w+16,h+16);g.fillStyle='#fff';g.fillRect(x-2,y-2,w+4,h+4);
  if(src&&src.width){const r=w/h,sr=src.width/src.height;let sw=src.width,sh=src.height,sx=0,sy=0;
   if(sr>r){sw=sh*r;sx=(src.width-sw)/2}else{sh=sw/r;sy=(src.height-sh)/2}
   g.drawImage(src,sx,sy,sw,sh,x,y,w,h)}
  // 아래 글씨
  const T=s=>window.I18N?.t?window.I18N.t(s):s;
  g.fillStyle=INK;g.textAlign='center';g.font=font(46,900);g.fillText(T('내가 만든 슬라임'),W/2,H-135);
  g.fillStyle='#b0688f';g.font=font(32,700);g.fillText(T('슬라임랩 앱에서 만들었어요'),W/2,H-80);
  return c.toDataURL('image/png');
 }
 async function share(src){
  const url=card(src),b64=url.split(',')[1],name='slime-'+Date.now()+'.png';
  const P=window.Capacitor?.Plugins,isNative=window.Capacitor?.isNativePlatform?.();
  if(isNative&&P?.Filesystem&&P?.Share){
   const f=await P.Filesystem.writeFile({path:name,data:b64,directory:'CACHE'});
   try{await P.Share.share({title:'SLIME LAB',files:[f.uri]})}catch(e){/* 사용자가 닫음 */}
   return;
  }
  try{const blob=await (await fetch(url)).blob(),file=new File([blob],name,{type:'image/png'});
   if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:'SLIME LAB'});return}}catch(e){if(e?.name==='AbortError')return}
  const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();
 }
 window.SlimeShare={card,share};
})();
