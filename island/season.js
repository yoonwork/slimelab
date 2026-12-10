// Climate follows the selected region. Accounting always follows the original island timezone.
const IslandSeason = (() => {
  const key = 'slimelab.island.climate.v1';
  const modes = ['auto','north','south','tropical','evergreen'];
  const groups = {
    south: 'AU NZ AR CL UY ZA LS SZ FK',
    tropical: 'SG ID MY TH VN PH BN IN LK KH MM BD MV BR CO VE PE EC BO CR PA CU JM HT DO TT NG GH KE UG TZ AE FJ PG',
    north: 'KR KP JP CN TW HK MO US CA MX GB FR DE IT ES PT IE NL BE DK FI NO SE CH AT PL CZ UA RU GR TR IL MA EG'
  };
  function detect(zone, tags = []) {
    try {zone=new Intl.DateTimeFormat('en',{timeZone:zone}).resolvedOptions().timeZone;}catch{}
    if (zone === 'Australia/Darwin' || /^(Asia\/(Singapore|Calcutta|Kolkata|Bangkok|Jakarta|Manila|Kuala_Lumpur|Ho_Chi_Minh)|Singapore|America\/(Manaus|Bogota)|Pacific\/(Honolulu|Fiji|Guam)|Asia\/(Colombo|Dhaka|Kathmandu|Yangon|Rangoon|Phnom_Penh|Vientiane|Makassar|Jayapura|Saigon|Brunei)|Africa\/(Lagos|Nairobi|Kampala|Accra)|America\/(Caracas|Panama|Costa_Rica|Guayaquil))$/.test(zone)) return 'tropical';
    if (/^(Australia\/|Pacific\/(Auckland|Chatham)|NZ$|America\/(Argentina\/|Santiago|Montevideo)|Africa\/Johannesburg)/.test(zone)) return 'south';
    if (/^(Europe\/|Asia\/(Seoul|Tokyo|Shanghai|Taipei|Hong_Kong)|America\/(New_York|Chicago|Denver|Los_Angeles|Toronto|Vancouver)|US\/|Japan$|ROK$)/.test(zone)) return 'north';
    for (const tag of tags) { try { const region = new Intl.Locale(tag).region; for (const [mode,list] of Object.entries(groups)) if (list.split(' ').includes(region)) return mode; } catch {} }
    return 'north';
  }
  function validZone(zone) { try { return typeof zone === 'string' && !!new Intl.DateTimeFormat('en',{timeZone:zone}); } catch { return false; } }
  let config;
  function settings() {
    if (config) return config;
    let v, zone='UTC';
    try { zone=Intl.DateTimeFormat().resolvedOptions().timeZone; v=JSON.parse(localStorage.getItem(key)); } catch {}
    if (!v || v.version!==1) v={};
    config={version:1, zone:validZone(v.zone)?v.zone:zone, profile:['north','south','tropical'].includes(v.profile)?v.profile:detect(zone,globalThis.navigator?.languages), mode:modes.includes(v.mode)?v.mode:'auto', wetOct:typeof v.wetOct==='boolean'?v.wetOct:/Darwin|Singapore|Jakarta/.test(zone)};
    config.visualZone=validZone(v.visualZone)?v.visualZone:config.zone;
    if(Number.isSafeInteger(v.changed)&&['spring','summer','autumn','winter','wet','dry','evergreen'].includes(v.from)){
      config.changed=v.changed;config.from=v.from;
    }
    try {localStorage.setItem(key,JSON.stringify(config));} catch {}
    return config;
  }
  let formatter, cachedTime, cachedDay;
  function localDay(now=Date.now()){
    const date=new Date(now);return Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000;
  }
  function day(now=Date.now()) {
    if (cachedTime===now) return cachedDay;
    let m,d,y;
    try {
      formatter ||= new Intl.DateTimeFormat('en-US',{timeZone:settings().zone,year:'numeric',month:'2-digit',day:'2-digit'});
      [m,d,y]=formatter.format(new Date(now)).split('/').map(Number);
    }catch{const local=new Date(now);m=local.getMonth()+1;d=local.getDate();y=local.getFullYear();}
    cachedTime=now;return cachedDay=Date.UTC(y,m-1,d)/86400000;
  }
  let minuteFormat,minuteStamp,minuteValue;
  function minute(now=Date.now()){
    const stamp=Math.floor(now/60000);
    if(stamp===minuteStamp)return minuteValue;
    try{
      minuteFormat ||= new Intl.DateTimeFormat('en-GB',{timeZone:settings().zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
      const [h,m]=minuteFormat.format(new Date(now)).split(':').map(Number);
      minuteValue=(h%24)*60+m;
    }catch{const t=new Date(now);minuteValue=t.getHours()*60+t.getMinutes();}
    minuteStamp=stamp;return minuteValue;
  }
  function current(ordinal=day(),cfg=settings()) {
    const mode=cfg.mode==='auto'?cfg.profile:cfg.mode;
    function at(n) {
      const date=new Date(n*86400000), m=date.getUTCMonth();
      if(mode==='evergreen') return mode;
      if(mode==='tropical' && cfg.mode==='auto' && /Singapore/.test(cfg.visualZone))return m===1?'dry':m===10||m===11||m===0?'wet':'summer';
      if(mode==='tropical') return ((m>=3&&m<9)!==cfg.wetOct)?'wet':'dry';
      const shifted=(m+(mode==='south'?6:0))%12;
      if(shifted===10 && date.getUTCDate()>=15)return 'winter'; // 11/26 사용자 '한국은 겨울이야': 11월 15일부터 겨울(남반구는 5월 15일)
      return ['winter','spring','summer','autumn'][Math.floor(((shifted+1)%12)/3)];
    }
    const name=at(ordinal), previous=at(ordinal-3);
    if(cfg.from && ordinal>=cfg.changed && ordinal-cfg.changed<3)return {name,previous:cfg.from,blend:(ordinal-cfg.changed+1)/3};
    // 새 계절 첫 사흘 동안 조금씩 바뀌어요
    const since=[1,2].filter(k=>at(ordinal-k)===name).length+1;
    return {name,previous,blend:previous===name?1:since/3};
  }
  function select(mode,wetOct=settings().wetOct) {
    if(!modes.includes(mode)) return false;
    const cfg=settings(),next={...cfg,mode,wetOct};
    if(mode==='auto'){
      try{next.visualZone=Intl.DateTimeFormat().resolvedOptions().timeZone;next.profile=detect(next.visualZone,navigator.languages);}catch{}
    }
    const was=current();delete next.from;delete next.changed;
    if(current(day(),next).name!==was.name){next.from=was.name;next.changed=day();}
    else if(cfg.from){next.from=cfg.from;next.changed=cfg.changed;}
    try {localStorage.setItem(key,JSON.stringify(next));config=next;return true;}catch{return false;}
  }
  return {settings,day,localDay,minute,current,detect,select,modes};
})();
if(typeof module!=='undefined') module.exports=IslandSeason;
