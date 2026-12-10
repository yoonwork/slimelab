// 소리: 지글·톡·사각·와그작 (WebAudio, 첫 터치 뒤)
var Snd=(function(){
  var C=null,out=null,nb=null,siz=null,scr=null,mute=false,lastT=0;
  function boot(){
    if(C){if(C.state==='suspended')C.resume();return;}
    var A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    C=new A();out=C.createGain();out.gain.value=mute?0:.5;
    var cp=C.createDynamicsCompressor();out.connect(cp);cp.connect(C.destination);
    var n=C.sampleRate*2;nb=C.createBuffer(1,n,C.sampleRate);var d=nb.getChannelData(0);for(var i=0;i<n;i++)d[i]=Math.random()*2-1;
    siz=loop(3800,.8);scr=loop(5200,1.6);
  }
  function loop(f,q){
    var s=C.createBufferSource();s.buffer=nb;s.loop=true;var b=C.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;
    var g=C.createGain();g.gain.value=0;s.connect(b);b.connect(g);g.connect(out);s.start(0,Math.random());return{g:g,b:b,v:0};
  }
  function burst(t,f,q,v,dur,rate){
    var s=C.createBufferSource();s.buffer=nb;s.playbackRate.value=rate||1;var b=C.createBiquadFilter();b.type='bandpass';b.frequency.value=f;b.Q.value=q;
    var g=C.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);
    s.connect(b);b.connect(g);g.connect(out);s.start(t,Math.random()*1.5,dur+.02);
  }
  function tone(t,f0,f1,v,dur,type){
    var o=C.createOscillator();o.type=type||'sine';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+dur);
    var g=C.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(out);o.start(t);o.stop(t+dur+.02);
  }
  function on(){return C&&!mute&&C.state==='running';}
  return{
    boot:boot,
    get mute(){return mute;},
    setMute:function(m){mute=m;if(C)out.gain.value=m?0:.5;},
    hold:function(h){if(!C)return;if(h)C.suspend();else C.resume();},
    sizzle:function(v){if(!siz)return;var t=C.currentTime;siz.v+=(v-siz.v)*.15;siz.g.gain.setTargetAtTime(siz.v*(.5+Math.random()*.9)*.2,t,.02);siz.b.frequency.setTargetAtTime(3000+Math.random()*2600,t,.03);},
    scratch:function(v,deep){if(!scr)return;var t=C.currentTime;scr.g.gain.setTargetAtTime(v*(.5+Math.random()*.8)*.28,t,.015);scr.b.frequency.setTargetAtTime(6200-deep*2600+Math.random()*900,t,.02);},
    tok:function(v){if(!on())return;var t=C.currentTime;v=v||1;burst(t,3200+Math.random()*900,3,.5*v,.035);tone(t,1500+Math.random()*500,620,.2*v,.05,'triangle');},
    prick:function(){if(!on())return;burst(C.currentTime,5200,4,.28,.03);},
    crack:function(v){if(!on())return;var t=C.currentTime;v=v||1;for(var i=0;i<3;i++)burst(t+i*.012+Math.random()*.01,2400+Math.random()*3200,5,.4*v,.03+Math.random()*.03);tone(t,900+Math.random()*300,240,.12*v,.06,'square');},
    crunch:function(v){if(!on())return;var t=C.currentTime;if(t-lastT<.04)return;lastT=t;v=v||1;var n=7+Math.round(v*9);
      tone(t,150,52,.34*v,.13);
      for(var i=0;i<n;i++){var d=Math.pow(Math.random(),1.6)*.26;burst(t+d,1100+Math.random()*4600,3+Math.random()*5,(.5-.9*d)*v*.7,.02+Math.random()*.045,.7+Math.random()*.7);}},
    thunk:function(){if(!on())return;var t=C.currentTime;tone(t,190,60,.5,.16);burst(t,800,1,.3,.08);},
    ting:function(i){if(!on())return;var t=C.currentTime;tone(t,[1047,1319,1568,2093][i%4],[1047,1319,1568,2093][i%4],.14,.5,'sine');tone(t,[2094,2638,3136,4186][i%4],[2094,2638,3136,4186][i%4],.05,.35,'sine');},
    fizz:function(){if(!on())return;var t=C.currentTime;for(var i=0;i<18;i++)burst(t+i*.045+Math.random()*.03,4500+Math.random()*2500,2,.13,.05);}
  };
})();
