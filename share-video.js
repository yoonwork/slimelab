/* 영상 공유 + 슬라임 선물: 플레이 화면 캔버스를 6~10초 세로 영상(720x1280, 9:16)으로 녹화해 공유 시트를 열어요.
   window.SlimeVideo.record(canvas,{ms,onTick}) → Blob, window.SlimeVideo.share(canvas,opts) → 녹화 후 공유(실패하면 false)
   window.SlimeGift.link(recipe) → 선물 링크, share(recipe) → 공유, read(text|hash) → 레시피 또는 null */
(()=>{
 const W=720,H=1280,PINK='#ffb1db',DEEP='#ae387e',INK='#85255f',APP='https://apps.apple.com/app/id6817754472',PLAY='https://play.google.com/store/apps/details?id=com.clearslimelab.app';
 const store=()=>window.Capacitor?.getPlatform?.()==='android'?PLAY:APP; // 안드로이드에서 보내면 Play 주소로(받는 사람 폰은 알 수 없어 보내는 쪽 기준이에요)
 const MIN_BYTES=4000;
 const T=s=>window.I18N?.t?window.I18N.t(s):s;
 const font=(px,w=800)=>`${w} ${px}px ui-rounded,"Nunito","Apple SD Gothic Neo",system-ui,sans-serif`;
 const P=()=>window.Capacitor?.Plugins,native=()=>window.Capacitor?.isNativePlatform?.();
 // WKWebView(iOS)는 mp4, 그 밖에는 webm이 되는 경우가 많아서 되는 것부터 골라요
 // 소리를 같이 담을 땐 영상 코덱만 못 박은 형식을 피해요(아이폰에서 소리 코덱을 못 고르면 녹화가 실패할 수 있어요)
 function mime(withAudio){
  if(typeof MediaRecorder==='undefined')return '';
  return (withAudio?['video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm']:['video/mp4;codecs=avc1','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']).find(t=>{try{return MediaRecorder.isTypeSupported(t)}catch(e){return false}})||'';
 }
 function frame(g,src,t){
  const bg=g.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#fff0f9');bg.addColorStop(1,'#ffd9ee');g.fillStyle=bg;g.fillRect(0,0,W,H);
  g.fillStyle=PINK;g.fillRect(0,0,W,84);
  g.fillStyle='#fff';g.font=font(40,900);g.textAlign='center';g.textBaseline='middle';g.fillText('SLIME LAB',W/2,44);
  const x=30,y=110,w=W-60,h=H-110-170;
  g.fillStyle=DEEP;g.fillRect(x-6,y-6,w+12,h+12);g.fillStyle='#fff';g.fillRect(x-2,y-2,w+4,h+4);
  if(src&&src.width){const r=w/h,sr=src.width/src.height;let sw=src.width,sh=src.height,sx=0,sy=0;
   if(sr>r){sw=sh*r;sx=(src.width-sw)/2}else{sh=sw/r;sy=(src.height-sh)/2}
   g.drawImage(src,sx,sy,sw,sh,x,y,w,h)}
  g.fillStyle=INK;g.font=font(36,900);g.fillText(T(CAP.title||'내가 만든 슬라임'),W/2,H-110);
  g.fillStyle='#b0688f';g.font=font(26,700);g.fillText(T('슬라임랩 앱에서 만들었어요'),W/2,H-62);
 }
 let CAP={}; // 11/18 장난감 자랑하기: 영상 아래 큰 글씨를 바꿔요(없으면 '내가 만든 슬라임')
 let noAudio=false; // 소리와 같이 녹화하다 실패한 기기는 이번 실행 동안 영상만 찍어요
 function record(src,{ms=8000,onTick,audio}={}){
  return new Promise((ok,fail)=>{
   const sound=audio&&!noAudio?audio.getAudioTracks():[],type=mime(sound.length>0);
   if(!type||!HTMLCanvasElement.prototype.captureStream)return fail(Error('NO_RECORDER'));
   ms=Math.max(6000,Math.min(10000,ms));
   const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
   let rec,raf,t0=0,stream=null,done=false;const chunks=[];
   // 끝나거나 실패하거나 화면을 떠나면 한 곳에서 정리해요: 녹화기·스트림·그리기를 멈추고 캔버스를 비워 인코더 메모리를 놓아 줘요
   const cleanup=()=>{cancelAnimationFrame(raf);try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(e){}c.width=c.height=1;document.removeEventListener('stageleave',abort);document.removeEventListener('ballclosed',abort);document.removeEventListener('visibilitychange',onHide)};
   const finish=(err,b)=>{if(done)return;done=true;cleanup();err?fail(err):ok(b)};
   const abort=()=>{if(done)return;try{rec&&rec.state!=='inactive'&&rec.stop()}catch(e){}finish(Error('ABORTED'))};
   const onHide=()=>{if(document.hidden)abort()};
   try{stream=c.captureStream(30);sound.forEach(t=>stream.addTrack(t));rec=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:3e6,...(sound.length?{audioBitsPerSecond:128e3}:{})})}catch(e){done=true;try{stream&&stream.getTracks().forEach(t=>t.stop())}catch(x){}c.width=c.height=1;return fail(e)}
   document.addEventListener('stageleave',abort);document.addEventListener('ballclosed',abort);document.addEventListener('visibilitychange',onHide); // 11/18 장난감을 닫으면(ballclosed) 녹화도 멈춰요(예전엔 8초 뒤 홈에서 공유 창이 떴어요)
   rec.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data)};
   rec.onerror=e=>finish(e?.error||Error('REC_ERROR'));
   rec.onstop=()=>{const b=new Blob(chunks,{type:type.split(';')[0]});b.size>MIN_BYTES?finish(null,b):finish(Error('EMPTY '+b.size))};
   const loop=now=>{t0=t0||now;const t=now-t0;frame(g,src,t);onTick?.(Math.min(1,t/ms));
    if(done)return;if(t>=ms){try{rec.stop()}catch(e){finish(e)}return}raf=requestAnimationFrame(loop)};
   try{rec.start(500)}catch(e){return finish(e)}raf=requestAnimationFrame(loop);
  });
 }
 const toB64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(blob)});
 const cancelled=e=>e?.name==='AbortError'||/cancel|dismiss|abort/i.test(String(e?.message||e||''));
 async function saveBlob(blob,name){
  if(native()&&P()?.Filesystem&&P()?.Share){
   const f=await P().Filesystem.writeFile({path:name,data:await toB64(blob),directory:'CACHE'});
   try{await P().Share.share({title:'SLIME LAB',files:[f.uri]});return true}catch(e){if(cancelled(e))return null;throw e}
   finally{setTimeout(()=>{try{P().Filesystem.deleteFile({path:name,directory:'CACHE'}).catch(()=>{})}catch(e){}},60000)} // 공유가 끝나면 임시 영상 파일을 지워요(쌓이지 않게)
  }
  const file=new File([blob],name,{type:blob.type});
  if(navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file],title:'SLIME LAB'});return true}catch(e){if(cancelled(e))return null;throw e}
  }
  // 앱(WKWebView)에서는 다운로드가 조용히 사라져서 성공으로 치지 않아요. 일반 브라우저만 파일 저장으로 대신해요
  if(native())throw Error('NO_SHARE');
  const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3e4);return true;
 }
 // 성공 true, 사용자가 닫으면 null, 나가서 멈췄으면 'stopped', 실패하면 false(토스트는 호출한 쪽에서 '영상을 만들 수 없어요' 같은 문구로)
 async function share(src,opts={}){
  CAP={title:opts.title||''};try{
   let b;
   try{b=await record(src,opts)}catch(e){if(e?.message==='ABORTED'||!opts.audio||noAudio)throw e;noAudio=true;b=await record(src,opts)} // 소리 때문에 실패했을 수 있어서 영상만 한 번 더
   opts.onRecorded?.();return await saveBlob(b,'slime-'+Date.now()+(b.type==='video/mp4'?'.mp4':'.webm'));
  }catch(e){return e?.message==='ABORTED'?'stopped':false}
 }
 window.SlimeVideo={supported:()=>!!mime()&&!!HTMLCanvasElement.prototype.captureStream,record,share};

 /* 슬라임 선물: 레시피를 줄여서 URL 해시(#gift=…)에 담아요. 서버가 없어서 링크 자체가 레시피예요. */
 const b64u={enc:s=>btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),
  dec:s=>decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))))};
 function pack(r){
  const runs=[];for(const p of r.parts||[]){const l=runs[runs.length-1];l&&l[0]===p?l[1]++:runs.push([p,1])}
  return {v:2,b:r.base,r:runs,s:r.partSize,z:r.sizeScale,f:r.finish,t:r.texture,c:r.colors,k:r.colorStrength,l:r.look||undefined}; // v2: 글로우·메탈릭(look)도 담아요
 }
 function unpack(o,key){ // key: 링크 내용에서 나온 값. 같은 링크는 같은 id라서 두 번 들어가지 않아요
  if(!o||(o.v!==1&&o.v!==2)||!Array.isArray(o.r))return null; // v1(예전 링크)도 읽어요
  const parts=[];for(const [p,n] of o.r.slice(0,2000)){for(let i=0;i<Math.min(+n||0,5000)&&parts.length<5000;i++)parts.push(p)}
  return {id:'gift-'+key,base:o.b,parts,layout:[],partSize:o.s,sizeScale:o.z,material:'slime',finish:o.f,texture:o.t,colors:o.c,colorStrength:o.k,look:o.l||undefined,date:new Date().toLocaleDateString(window.I18N?.locale||'ko-KR'),thumbnail:null};
 }
 function code(recipe){return b64u.enc(JSON.stringify(pack(recipe)))}
 function link(recipe){return store()+'#gift='+code(recipe)}
 // 링크만 보내면 스토어만 열리고 선물은 안 들어와서, 받는 방법을 같이 적어요
 const giftText=recipe=>T('내 슬라임을 선물해요')+'\n'+T('받는 방법: 앱을 설치하고 이 메시지를 복사한 뒤, 앱의 내 보관함에서 선물 받기를 눌러 주세요')+'\n'+link(recipe);
 // 링크·코드·해시 어느 것이든 받아서 레시피로 돌려줘요(RecipeStorage가 한 번 더 걸러요). 아니면 null
 function read(text){
  try{let t=String(text||'');try{t=decodeURIComponent(t)}catch(e){}
   const m=t.match(/gift=([A-Za-z0-9_-]+)/),c=m?m[1]:(/^[A-Za-z0-9_-]{20,}$/.test(t.trim())?t.trim():'');
   if(!c)return null;let h=2166136261;for(let i=0;i<c.length;i++)h=Math.imul(h^c.charCodeAt(i),16777619);
   return unpack(JSON.parse(b64u.dec(c)),(h>>>0).toString(36))}catch(e){return null}
 }
 async function giftShare(recipe){
  try{const text=giftText(recipe);
   if(native()&&P()?.Share){await P().Share.share({title:'SLIME LAB',text});return true}
   if(navigator.share){await navigator.share({title:'SLIME LAB',text});return true}
   return copyText(text)?'copied':false}
  catch(e){if(cancelled(e))return null;try{return copyText(giftText(recipe))?'copied':false}catch(e2){return false}}
 }
 // 공유 창이 안 열리면 링크를 복사해 둬요(메신저에 붙여 넣으면 돼요)
 function copyText(text){try{navigator.clipboard?.writeText(text).catch(()=>{})}catch(e){}
  try{const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:0;left:0;opacity:0';document.body.append(ta);ta.select();ta.setSelectionRange(0,text.length);const ok=document.execCommand('copy');ta.remove();return ok||!!navigator.clipboard}catch(e){return !!navigator.clipboard}}
 window.SlimeGift={code,link,read,share:giftShare};
})();
