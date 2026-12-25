// One bank of real recordings serves all five fillings.
const sfxFetch=u=>{const abs=new URL(u,location.href).href;let f=window.fetch.bind(window);try{if(window.parent!==window&&window.parent.fetch)f=window.parent.fetch.bind(window.parent);}catch(e){}return f(abs);}; /* 12/19 아이폰 앱 안 창(iframe)에선 fetch가 상태 0·빈 내용으로 와서 소리 파일을 못 읽어요 → 앱 본창(parent)의 fetch로 읽어요 */
const crunchAudio = (() => {
  const names = [['crunch_cookie', 9], ['crack', 5]].flatMap(([prefix, count]) =>
    Array.from({ length: count }, (_, i) => prefix + '_' + String(i + 1).padStart(2, '0') + '.m4a'));
  let context, output, loading, lastClip;
  const timers = new Set();
  const voices = new Set();
  let generation = 0, bankReady = [], nextRub = 0;

  function readFiles() {
    if (location.protocol === 'file:') {
      // file:// pages cannot fetch neighboring audio files in many browsers.
      return new Promise(resolve => {
        const script = document.createElement('script');
        script.src = './sfx/recordings.file.js';
        script.onload = () => {
          const clips = names.map(name => Uint8Array.from(atob(window.localCrunchRecordings[name]), c => c.charCodeAt(0)).buffer);
          delete window.localCrunchRecordings;
          resolve(clips);
        };
        script.onerror = () => resolve([]);
        document.head.append(script);
      });
    }
    return Promise.all(names.map(async name => {
      try {
        const response = await sfxFetch('./sfx/real/' + name);
        return (response.ok || response.status === 0) ? await response.arrayBuffer() : null; /* 12/19 앱 안(아이폰)에선 상태가 0으로 와요 */
      } catch { return null; }
    }));
  }

  const files = readFiles();
  function prepareClip(buffer) {
    const data = buffer.getChannelData(0);
    const step = Math.max(1, Math.round(buffer.sampleRate * .004));
    const levels = [];
    let peak = 0;
    for (let start = 0; start < data.length; start += step) {
      let sum = 0;
      const end = Math.min(start + step, data.length);
      for (let i = start; i < end; i++) {
        sum += data[i] * data[i];
        peak = Math.max(peak, Math.abs(data[i]));
      }
      levels.push(Math.sqrt(sum / (end - start)));
    }
    const floor = Math.max(...levels) * .25;
    const first = levels.findIndex(level => level >= floor);
    const attacks = [Math.max(0, (first - 1) * step / buffer.sampleRate)];
    for (let i = first + 6; i < levels.length - 3; i++) {
      const t = (i - 1) * step / buffer.sampleRate;
      if (levels[i] > floor && levels[i] > levels[i-2] * 1.9 && t - attacks.at(-1) > .045) attacks.push(t);
    }
    return { buffer, attacks, peak };
  }

  function prepare() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!context) {
      context = new Audio({ latencyHint: 'interactive' });
      output = context.createDynamicsCompressor();
      output.threshold.value = -9;
      output.ratio.value = 5;
      output.connect(context.destination);
      if(location.protocol!=='file:')for(const url of [...pressClips,...stretchClips])loadWet(url);
      loading = files.then(bytes => Promise.all(bytes.map(async data => {
        if (!data) return null;
        try { return prepareClip(await context.decodeAudioData(data)); } catch { return null; }
      }))).then(bank => (bankReady = bank.filter(Boolean)));
    }
  }
  function unlock() {
    prepare();
    if (context && context.state !== 'running') context.resume().catch(() => {});
  }
  // 12/23 갤럭시: 손이 닿은 뒤에 소리를 풀면 첫 소리가 0.2~0.5초 늦어서 미리 풀어 둬요.
  if(/Android/i.test(navigator.userAgent))setTimeout(prepare,900);
  for (const event of ['pointerdown', 'pointerup', 'keydown'])
    document.addEventListener(event, unlock, { capture: true, passive: true });

  function grain(bank, strength, first) {
    const eligible = bank.filter(clip => clip !== lastClip);
    if (!eligible.length || context.state !== 'running') return;
    const clip = eligible[Math.floor(Math.random() * eligible.length)];
    lastClip = clip;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const now = context.currentTime;
    const rate = .92 + Math.random() * .17;
    const offset = clip.attacks[Math.floor(Math.random() * clip.attacks.length)];
    const duration = Math.min(clip.buffer.duration - offset, (first ? .105 : .055) + Math.random() * .065);
    const end = now + duration / rate;
    const level = Math.min(2.4, .69 / Math.max(.08, clip.peak)) * (.32 + .48 * strength) * (first ? 1 : .75);
    source.buffer = clip.buffer;
    source.playbackRate.value = rate;
    source.connect(gain); gain.connect(output);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(level, now + .0015);
    gain.gain.setValueAtTime(level, Math.max(now + .002, end - .015));
    gain.gain.exponentialRampToValueAtTime(.0001, end);
    source.onended = () => { voices.delete(source); source.disconnect(); gain.disconnect(); };
    voices.add(source);
    source.start(now, offset, duration);
  }

  async function burst(strength) {
    if (!loading) return;
    const ticket = generation;
    const bank = await loading;
    if (context.state !== 'running') {
      try { await context.resume(); } catch { return; }
    }
    if (ticket !== generation || document.hidden || !bank.length) return;
    const grains = 2 + Math.round(strength * 4);
    grain(bank, strength, true);
    let delay = 0;
    for (let i = 1; i < grains; i++) {
      delay += (30 + Math.random() * 39) * (1 - .38 * strength);
      const timer = setTimeout(() => {
        timers.delete(timer);
        if (!document.hidden) grain(bank, strength, false);
      }, delay);
      timers.add(timer);
    }
  }
  // Many simultaneous contacts share one short, rate-limited recorded grain.
  function rub(strength) {
    if (!bankReady.length || document.hidden || context.state !== 'running') return;
    const now = context.currentTime;
    if (now < nextRub || voices.size >= 5) return;
    nextRub = now + .16 - .065 * strength;
    grain(bankReady, .52 * strength, false);
  }
  let nextClink=0;
  const wetFiles={clink:'key',press:'press_slime',pull:'peel_slime',release:'slosh',snap:'plop',pour:'slosh'};
  const wetBuffers=new Map(),wetElements=new Map(),lastWet=new Map();
  let nextWet=0;
  const realSet=(name,n)=>Array.from({length:n},(_,i)=>
    './sfx/real/'+name+'_'+String(i+1).padStart(2,'0')+'.m4a');
  const pressClips=[...realSet('press_slime',8),...realSet('squish_press',3)];
  // goo3 is the CC0 recording in the stretch bank.
  const stretchClips=['./sfx/stretch/goo3.m4a',...realSet('peel_slime',4),...realSet('lift_slime',6)];
  const previous=new Map();
  let nextGesture=0,gestureTicket=0,gestureVoice=null,gestureBank=null;

  function loadWet(url){
    if(!wetBuffers.has(url))wetBuffers.set(url,sfxFetch(url).then(r=>{
      if(!r.ok&&r.status!==0)throw Error(r.status);
      return r.arrayBuffer();
    }).then(bytes=>context.decodeAudioData(bytes)).catch(()=>null));
    return wetBuffers.get(url);
  }
  async function gesture(bank,level,duration,gap){
    if(!context||document.hidden)return;
    const now=performance.now();
    if(bank===stretchClips&&now<nextGesture)return;
    const ticket=++gestureTicket;
    gestureBank=bank;
    const choices=bank.filter(url=>url!==previous.get(bank));
    const url=choices[Math.floor(Math.random()*choices.length)];
    previous.set(bank,url);
    nextGesture=now+(duration+gap)*1000;
    const rate=.95+.1*Math.random();
    const clip=await loadWet(url);
    if(ticket!==gestureTicket||document.hidden||(bank===stretchClips&&performance.now()-now>400))return;
    if(context.state!=='running'){try{await context.resume();}catch{}}
    if(gestureVoice){gestureVoice();gestureVoice=null;}
    if(!clip){
      // Direct Files previews cannot fetch adjacent assets on some browsers.
      if(location.protocol!=='file:')return;
      let el=wetElements.get(url);
      if(!el){el=new Audio(url);wetElements.set(url,el);}
      el.volume=level;el.playbackRate=rate;el.currentTime=0;
      el.play().catch(()=>{});
      const timer=setTimeout(()=>el.pause(),duration*1000);
      gestureVoice=()=>{clearTimeout(timer);el.pause();};
      return;
    }
    if(context.state!=='running')return;
    const source=context.createBufferSource(),gain=context.createGain(),t=context.currentTime;
    const length=Math.min(duration,clip.duration/rate);
    source.buffer=clip;source.playbackRate.value=rate;source.connect(gain);gain.connect(output);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.linearRampToValueAtTime(level,t+Math.min(.009,length/2));
    gain.gain.setValueAtTime(level,t+length*.68);
    gain.gain.linearRampToValueAtTime(.0001,t+length);
    const cancel=()=>source.stop();gestureVoice=cancel;
    source.onended=()=>{if(gestureVoice===cancel)gestureVoice=null;source.disconnect();gain.disconnect();};
    source.start(t,0);source.stop(t+length);
    nextGesture=performance.now()+(length+gap)*1000;
  }
  function endStretch(){
    if(gestureBank!==stretchClips)return;
    gestureTicket++;
    // A playing grain already has a short fade-out. Discard any pending decode.
  }
  function press(strength){gesture(pressClips,.45+.15*strength,.4,.025);} /* 12/19 사용자 '소리 안 나요' → 크게·길게 */
  function stretch(speed){
    if(speed<.09)return;
    const amount=Math.min(1,speed/4);
    gesture(stretchClips,.28+.25*amount,.32,.12-.1*amount);
  }
  async function water(kind,strength){
    unlock();if(!context||document.hidden||!wetFiles[kind])return;
    const now=context.currentTime;
    if(kind==='clink'){if(now<nextClink)return;nextClink=now+.095;}
    if(kind==='pour'&&now<nextWet)return;
    nextWet=now+.16;
    const group=wetFiles[kind],variant=lastWet.get(group)===1?2:1;
    lastWet.set(group,variant);
    const url='./sfx/real/'+group+'_0'+variant+'.m4a',ticket=generation;
    if(location.protocol==='file:'){
      let el=wetElements.get(url);
      if(!el){el=new Audio(url);wetElements.set(url,el);}
      el.volume=.31+.37*strength;el.playbackRate=.93+Math.random()*.12;
      el.currentTime=0;el.play().catch(()=>{});return;
    }
    const clip=await loadWet(url);
    if(!clip||ticket!==generation||document.hidden||voices.size>=6)return;
    const source=context.createBufferSource(),gain=context.createGain(),t=context.currentTime;
    const length=Math.min(clip.duration*.88,kind==='clink'?.115:kind==='pull'?.52:kind==='snap'?.14:.34);
    source.buffer=clip;source.playbackRate.value=(kind==='clink'?1.45:.94)+Math.random()*.13;
    source.connect(gain);gain.connect(output);
    gain.gain.setValueAtTime(.004,t);gain.gain.linearRampToValueAtTime(.55+.4*strength,t+.012);
    gain.gain.exponentialRampToValueAtTime(.002,t+length);
    source.onended=()=>{voices.delete(source);gain.disconnect();source.disconnect();};
    voices.add(source);source.start(t,0);source.stop(t+length);
  }
  function stop() {
    gestureTicket++;nextGesture=0;
    if(gestureVoice){gestureVoice();gestureVoice=null;}
    for(const el of wetElements.values())el.pause();
    generation++;
    for (const timer of timers) clearTimeout(timer);
    timers.clear();
    for (const source of voices) source.stop();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  return { burst, rub, stop, water, press, stretch, endStretch };
})();
