import {balloonAudio} from './balloon-touch.js';

// A short recording of pouring grains supplies the rustle. Layer irregular,
// damped taps over it as the individual wet beads hit the bath and roll.
function taps(ac,count){
  const buffer=ac.createBuffer(1,Math.ceil(.17*ac.sampleRate),ac.sampleRate);
  const samples=buffer.getChannelData(0);
  for(let i=0;i<count;i++){
    const start=Math.floor((i+Math.random())/count*.134*ac.sampleRate);
    const frequency=820+Math.random()*1650,decay=.004+.005*Math.random();
    const amp=(.07+.095*Math.random())*(1-.36*i/count);
    const end=Math.min(samples.length-start,Math.ceil(decay*5*ac.sampleRate));
    for(let j=0;j<end;j++){
      const t=j/ac.sampleRate,phase=2*Math.PI*frequency*(t+.0008*(1-Math.exp(-t/.0018)));
      const attack=Math.min(1,t/.0006),body=Math.sin(phase)+.22*Math.sin(phase*1.91);
      samples[start+j]+=amp*attack*Math.exp(-t/decay)*body;
    }
  }
  return buffer;
}

export function beadAudio(){
  const audio=balloonAudio({rustle:['real/sugar',6]},['pop','rub','rustle']);
  const ac=audio.context,output=ac?.createGain();
  const clips=ac?[6,12,21].map(count=>taps(ac,count)):[];
  if(output){
    output.gain.value=SlimeSound.on() ? .65 : 0;
    output.connect(ac.destination);
  }
  const off=SlimeSound.onChange(on=>{if(output)output.gain.setTargetAtTime(on ? .65 : 0,ac.currentTime,.008);});
  let next=0;
  function rattle(strength){
    if(!ac||!SlimeSound.on()||ac.currentTime<next)return;
    const level=strength>15?2:strength>5?1:0;
    next=ac.currentTime+.095+.018*Math.random();
    const source=ac.createBufferSource();source.buffer=clips[level];
    source.playbackRate.value=.88+Math.random()*.29;source.connect(output);
    source.onended=()=>source.disconnect();source.start();
    audio.play('rustle',1.06+level*.13,.09+level*.065);
  }
  return {...audio,rattle,close(){off();output?.disconnect();audio.close();}};
}
