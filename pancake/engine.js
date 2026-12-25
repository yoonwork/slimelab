// Isolated experiment: original timing, cooking quality and day progression retained.
export const TOPS = ['syrup','butter','straw','blue','cream','banana','peach'];
export const quality = v => v < .7 ? 'raw' : v < .85 ? 'good' : v <= 1.5 ? 'perfect' : v < 1.75 ? 'good' : v < 2.15 ? 'brown' : 'burnt';
const POINTS = {raw:1,good:2,perfect:3,brown:1,burnt:0};
const emptyPan = () => ({phase:'empty',r:0,c1:0,c2:0,flipT:0});
export class Kitchen {
  constructor(random = Math.random) { this.random=random; this.total=0; this.best=0; this.combo=0; this.resetDay(1); }
  resetDay(day) { this.extraTimeUsed=false; this.bestBefore=this.best; this.day=day; this.coins=0; this.made=0; this.served=0; this.time=150; this.pan=emptyPan(); this.stack=[]; this.tops={}; this.paused=false; this.over=false; this.orderWait=0; this.feedback=null; this.pouring=null; this.newOrder(); }
  get heat(){return 1+Math.min(this.day-1,6)*.1;}
  get goal(){return 60+(this.day-1)*30;}
  get passed(){return this.coins>=this.goal;}
  newOrder(){
    this.orderWait=0;
    const rand=this.random;
    // First order mirrors the approved three-cell ticket; later orders include every original topping.
    let n=this.day===1?2:Math.min(4,2+Math.floor(rand()*Math.min(this.day,3)));
    let needs=this.served===0&&this.day===1?{straw:2,banana:1}:{};
    if(!Object.keys(needs).length){
      const options=[...TOPS];
      const a=options.splice(Math.floor(rand()*options.length),1)[0], b=options[Math.floor(rand()*options.length)];
      needs[a]=a==='syrup'?1:a==='straw'||a==='banana'?2:1; needs[b]=1;
    }
    const max=Math.max(18+n*9,26+n*13-this.day*1.5)*1.45;
    this.order={n,needs,t:max,max,customer:Math.floor(rand()*4)};
  }
  signal(kind){this.feedback={kind,t:1.3}; return false;}
  beginPour(){if(this.over||this.paused||!['empty','pour'].includes(this.pan.phase))return false; if(this.pan.phase==='empty')this.pan={...emptyPan(),phase:'pour',r:.06};this.pouring='batter';return true;}
  endPour(){this.pouring=null;if(this.pan.phase==='pour'){this.pan.phase='side1';this.pan.sizeOk=Math.abs(this.pan.r-.78)<=.22;} }
  beginSyrup(){if(this.paused||this.over||!this.stack.length)return false;this.pouring='syrup';return true;}
  flip(){if(this.over||this.paused||this.pan.phase!=='side1')return false;this.pan.phase='flip';this.pan.flipT=0;return true;}
  plate(){if(this.over||this.paused||!['side1','side2'].includes(this.pan.phase))return false;
    if(this.stack.length >= (this.order?.n||4))return this.signal('full');
    const p={...this.pan};if(p.phase==='side1')p.c2=0;this.stack.push(p);this.pan=emptyPan();return true;}
  topping(k){if(this.over||this.paused||!this.stack.length||!TOPS.includes(k)||k==='syrup')return this.signal('empty');const cap=['straw','banana','blue','peach'].includes(k)?4:1;this.tops[k]=Math.min(cap,(this.tops[k]||0)+1);return true;}
  discard(target='pan'){if(this.over||this.paused)return false;this.pouring=null;if(target==='plate'){this.stack=[];this.tops={};}else this.pan=emptyPan();return true;}
  serve(){
    if(this.over||this.paused||!this.order||!this.stack.length)return this.signal('empty');
    if(this.stack.length<this.order.n)return this.signal('more');
    let pts=0,miss=0,extra=0;for(const p of this.stack)pts+=Math.max(0,Math.min(POINTS[quality(p.c1)],POINTS[quality(p.c2)])-(p.sizeOk?0:1));
    for(const k of TOPS){const have=k==='syrup'?((this.tops[k]||0)>=.45?1:0):(this.tops[k]||0);const want=this.order.needs[k]||0;miss+=Math.max(0,want-have);extra+=Math.max(0,have-want);}
    const burnt=this.stack.some(p=>quality(p.c1)==='burnt'||quality(p.c2)==='burnt');
    const stars=burnt||miss>1?1:pts/(3*this.order.n)>.85&&!miss?3:2;
    this.combo=stars===3?this.combo+1:0;
    const earned=Math.max(1,Math.round(pts*4+(Object.keys(this.order.needs).length-Math.min(miss,2))*3+5*this.order.t/this.order.max-extra))+ (this.combo>1?Math.min(this.combo-1,5)*2:0);
    this.coins+=earned;this.total+=earned;this.made+=this.stack.length;this.served++;this.best=Math.max(this.best,this.coins); // 11/18 사용자 '날짜 대신 점수': 최고 기록 = 한 판 점수 최고
    this.lastResult={stars,earned,miss,extra};this.feedback={kind:'served',stars,earned,t:1.6};this.stack=[];this.tops={};this.order=null;this.orderWait=1.6;return this.lastResult;
  }
  tick(dt){
    if(this.paused||this.over)return;dt=Math.max(0,Math.min(dt,.05));
    if(this.feedback){this.feedback.t-=dt;if(this.feedback.t<=0)this.feedback=null;}
    this.time=Math.max(0,this.time-dt);if(!this.time){this.over=true;this.endPour();return;}
    const p=this.pan;
    if(this.pouring==='batter'&&p.phase==='pour')p.r=Math.min(1,p.r+dt*.55);
    if(this.pouring==='syrup'&&this.stack.length)this.tops.syrup=Math.min(1.6,(this.tops.syrup||0)+dt*.9);
    if(p.phase==='side1')p.c1+=dt/4.6*this.heat;
    else if(p.phase==='flip'){p.flipT+=dt/.5;if(p.flipT>=1){p.phase='side2';p.c2=0;}}
    else if(p.phase==='side2')p.c2+=dt/3.6*this.heat;
    if(this.order){this.order.t-=dt;if(this.order.t<=0){this.order=null;this.orderWait=1.5;this.feedback={kind:'timeout',t:1.3};}}
    else{this.orderWait-=dt;if(this.orderWait<=0&&this.time>8)this.newOrder();}
  }
  pause(){this.endPour();this.paused=true;}
  retry(){this.total=Math.max(0,this.total-this.coins);this.combo=0;this.resetDay(1);} // 다시 하기는 늘 같은 난이도의 새 판
  next(){if(!this.over||!this.passed)return false;this.resetDay(this.day+1);return true;}
}
