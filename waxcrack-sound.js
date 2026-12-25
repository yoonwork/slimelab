const files=[
  ...Array.from({length:5},(_,i)=>'crack_'+String(i+1).padStart(2,'0')),
  ...Array.from({length:9},(_,i)=>'crunch_cookie_'+String(i+1).padStart(2,'0'))
];
const numbered=(name,n)=>Array.from({length:n},(_,i)=>'real/'+name+'_'+String(i+1).padStart(2,'0'));
const presses=[...numbered('press_slime',8),...numbered('squish_press',3)];
const stretches=[...['goo1','goo2','goo3','jel1','jel3','jel4','jel5'].map(f=>'stretch/'+f),
  ...numbered('peel_slime',4),...numbered('lift_slime',6)];
const sfxFetch=u=>{const abs=new URL(u,location.href).href;let f=window.fetch.bind(window);try{if(window.parent!==window&&window.parent.fetch)f=window.parent.fetch.bind(window.parent);}catch(e){}return f(abs);}; /* 12/19 아이폰 앱 안 창(iframe)에선 fetch가 상태 0·빈 내용으로 와서 소리 파일을 못 읽어요 → 앱 본창(parent)의 fetch로 읽어요 */
const buffers=new Map(),requests=new Map();
let lastPress='',lastStretch='',nextStretch=0,textureLoading;
function load(file){
  if(!requests.has(file))requests.set(file,(async()=>{
    try{
      const response=await sfxFetch('sfx/'+file+'.m4a');
      if(response.ok||response.status===0)buffers.set(file,await context.decodeAudioData(await response.arrayBuffer()));
    }catch{}
  })());
  return requests.get(file);
}
function choose(files,last){
  const options=files.filter(file=>file!==last);
  return options[Math.floor(Math.random()*options.length)];
}
function playTexture(file,volume,maxDuration){
  const player=context.createBufferSource(),gain=context.createGain(),now=context.currentTime;
  player.buffer=buffers.get(file);
  player.playbackRate.value=.95+.10*Math.random();
  const duration=Math.min(maxDuration,player.buffer.duration/player.playbackRate.value);
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(volume,now+Math.min(.008,duration*.2));
  gain.gain.setValueAtTime(volume,now+duration*.75);
  gain.gain.linearRampToValueAtTime(0,now+duration);
  player.connect(gain).connect(context.destination);
  voices.add(player);
  player.onended=()=>{voices.delete(player);player.disconnect();gain.disconnect();};
  player.start(now);player.stop(now+duration);
  return duration;
}
export async function pressSound(){
  if(!context)return;
  const epoch=generation,file=choose(presses,lastPress);
  lastPress=file;
  const ready=load(file);
  textureLoading??=Promise.all([...presses,...stretches].map(load));
  await ready;
  if(context.state!=='running')await awakening;
  if(epoch===generation && context.state==='running' && buffers.has(file))
    playTexture(file,.5,1); /* 12/19 사용자 '만질 때 소리 안 나요' → 폰 스피커에서 들리게 크게 */
}
export function stretchSound(speed){
  if(!context || context.state!=='running' || speed<.07 || context.currentTime<nextStretch)return;
  const file=choose(stretches.filter(f=>buffers.has(f)),lastStretch);
  if(!file)return;
  lastStretch=file;
  const energy=Math.min(1,speed/3);
  const duration=playTexture(file,.3+.3*energy,.34);
  nextStretch=context.currentTime+duration*.8+.03+.18*(1-energy);
}
// 왁스에 퐁당 담글 때: 진짜 물방울 녹음('plop')과 끈적하게 떼는 소리('lift')
export async function dipSound(kind){
  if(!context)return;
  const epoch=generation,file=kind==='lift'?choose(numbered('lift_slime',6),''):choose(numbered('plop',2),'');
  await load(file);
  if(context.state!=='running')await awakening;
  if(epoch===generation&&context.state==='running'&&buffers.has(file))playTexture(file,kind==='drop'?.16:.6,1.4);
}
let context,loading,last='',generation=0,nextAt=0,awakening,pendingCrack=0;
const voices=new Set();
export function unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  context??=new Audio();
  // Resume inside every gesture, including the first touch after an iOS interruption.
  awakening=context.resume().catch(()=>{});
  loading??=Promise.all(files.map(file=>load('real/'+file)));
}
export function silencePending(){
  generation++;nextAt=nextStretch=0;
  for(const source of voices)source.stop();
  voices.clear();
}
export async function crackle(coarse,fine){
  if(!context||!loading)return;
  const epoch=generation,request=++pendingCrack;
  if(!files.some(f=>buffers.has('real/'+f)))await loading;
  if(context.state!=='running')await awakening;
  if(request!==pendingCrack)return;
  if(epoch!==generation||context.state!=='running')return;
  const count=Math.min(3,1+Math.floor((coarse+fine)/4));
  for(let i=0;i<count;i++){
    if(nextAt>context.currentTime+.19)break;
    let choices=files.filter(f=>f!==last&&buffers.has('real/'+f)&&f.startsWith((i===0&&coarse)?'crack_':'crunch_'));
    if(!choices.length)choices=files.filter(f=>buffers.has('real/'+f)&&f!==last);
    if(!choices.length)return;
    last=choices[Math.floor(Math.random()*choices.length)];
    const player=context.createBufferSource(),gain=context.createGain();
    player.buffer=buffers.get('real/'+last);player.playbackRate.value=(coarse ? .88 : 1.06)+Math.random()*.18;
    gain.gain.value=(.42+Math.min(.35,(coarse+fine)*.043))/(1+i*.64);
    player.connect(gain).connect(context.destination);
    voices.add(player);
    player.onended=()=>{voices.delete(player);player.disconnect();gain.disconnect();};
    const start=Math.max(context.currentTime,nextAt);
    player.start(start);nextAt=start+.062;
  }
}
