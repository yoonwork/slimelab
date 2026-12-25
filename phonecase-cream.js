// Piped cream is a replayable list of spaced impressions. Only the active tip
// adds pixels during a drag. The finished surface also supplies the album photo.
window.PhonecaseCream=(()=>{
  const {W,H,canvas}=PhonecaseArt;
  const colors=['#fff7e9','#ec91aa','#ffd0cf','#ffdc70','#ca2746','#835144','#a6dbbd','#c3abd9'];
  const tips=['별 깍지','둥근 방울','조개 물결','리본 프릴'];
  const spacing=[13,14,11,9],size=[29,23,31,30],erase=-1,tiles=new Map();
  const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));

  // Surface height defines both the silhouette and the normal of each fold.
  function height(t,x,y){
    const angle=Math.atan2(y,x),r=Math.hypot(x,y);
    if(t===0){
      const fold=Math.cos(7*(angle+.65*(1-r)));
      return Math.sqrt(Math.max(0,1-(r/(.81+.09*fold))**2))*(.68+.095*fold*Math.min(1,r*2.5));
    }
    if(t===1)return Math.sqrt(Math.max(0,1-(x/.86)**2-(y/.84)**2))*.85;
    if(t===2){
      const fan=Math.cos(32*Math.atan2(y,1.38-x));
      return Math.sqrt(Math.max(0,1-(x/.93)**2-(y/(.68-.21*x+.038*fan))**2))*(.64+.073*fan);
    }
    const wave=Math.cos(6*x+1.9*y+.8*y*y);
    return Math.sqrt(Math.max(0,1-(x/.84)**4-((y-.10*wave)/(.73+.11*wave))**4))*(.50+.16*wave);
  }
  function tipImage(t,color){
    const key=t*8+color;
    if(tiles.has(key))return tiles.get(key);
    const n=96,raw=canvas(n,n),g=raw.getContext('2d'),im=g.createImageData(n,n),base=rgb(colors[color]);
    const delta=2/n;
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const x=(i+.5)*delta-1,y=(j+.5)*delta-1,z=height(t,x,y);
      if(!z)continue;
      const nx=(height(t,x-delta,y)-height(t,x+delta,y))/(2*delta);
      const ny=(height(t,x,y-delta)-height(t,x,y+delta))/(2*delta);
      const len=Math.hypot(nx,ny,1),light=(-.43*nx-.53*ny+.73)/len;
      const shine=Math.pow(Math.max(0,(-.25*nx-.28*ny+.925)/len),20)*.27;
      const off=(j*n+i)*4;
      for(let ch=0;ch<3;ch++){
        const diffuse=base[ch]*(.71+.30*light);
        im.data[off+ch]=diffuse+(255-diffuse)*shine;
      }
      im.data[off+3]=Math.min(255,z*2500);
    }
    g.putImageData(im,0,0);
    const tile=canvas(n,n),ctx=tile.getContext('2d');
    ctx.shadowColor='#542e3359';ctx.shadowBlur=3;ctx.shadowOffsetX=1;ctx.shadowOffsetY=3;
    ctx.drawImage(raw,0,0);tiles.set(key,tile);return tile;
  }
  function unpack(records){
    if(!Array.isArray(records))return [];
    return records.filter(s=>s&&Number.isInteger(s.tip)&&s.tip>=erase&&s.tip<4&&
      Number.isInteger(s.color)&&s.color>=0&&s.color<8&&Array.isArray(s.dots)&&s.dots.length>=3&&s.dots.length%3===0&&
      s.dots.every((n,i)=>Number.isFinite(n)&&(i%3===2?Math.abs(n)<=360:n>=0&&n<=(i%3===0?W:H))))
      .map(s=>({tip:s.tip,color:s.color,dots:s.dots.slice()}));
  }
  function create(){
    const surface=canvas(W*2,H*2),ctx=surface.getContext('2d');
    ctx.scale(2,2);
    const skin=new Path2D();
    PhonecaseArt.rounded(skin,2,2,W-4,H-4,39);PhonecaseArt.rounded(skin,21,21,102,107,23);
    ctx.save();ctx.clip(skin,'evenodd');
    const probe=canvas(Math.ceil(W/4),Math.ceil(H/4)),pg=probe.getContext('2d',{willReadFrequently:true});
    let coverage=null;
    function dot(stroke,x,y,angle){
      if(stroke.tip===erase){
        ctx.save();ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.arc(x,y,14,0,2*Math.PI);ctx.fill();ctx.restore();
      }else{
        const d=size[stroke.tip];
        ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180);
        ctx.drawImage(tipImage(stroke.tip,stroke.color),-d/2,-d/2,d,d);ctx.restore();
      }
      coverage=null;
    }
    function reset(records){
      ctx.restore();ctx.clearRect(0,0,W,H);ctx.save();ctx.clip(skin,'evenodd');
      for(const s of records)for(let i=0;i<s.dots.length;i+=3)dot(s,s.dots[i],s.dots[i+1],s.dots[i+2]);
      coverage=null;
    }
    function hasCream(x,y){
      if(!coverage){
        pg.clearRect(0,0,probe.width,probe.height);pg.drawImage(surface,0,0,W/4,H/4);
        coverage=pg.getImageData(0,0,probe.width,probe.height).data;
      }
      return coverage[(Math.floor(y/4)*probe.width+Math.floor(x/4))*4+3]>70;
    }
    function begin(tip,color){
      return {stroke:{tip,color,dots:[]},last:null,remaining:0};
    }
    function extend(job,p){
      const {stroke,last}=job,dx=last?p.x-last.x:0,dy=last?p.y-last.y:0,length=Math.hypot(dx,dy);
      const gap=stroke.tip===erase?6:spacing[stroke.tip],angle=Math.round(Math.atan2(dy,dx)*180/Math.PI);
      if(last&&!length)return;
      const start=last||p;
      let d=job.remaining;
      for(;d<=length;d+=gap){
        const f=length?d/length:0,x=Math.round((start.x+dx*f)*2)/2,y=Math.round((start.y+dy*f)*2)/2;
        if(x<0||x>W||y<0||y>H||!ctx.isPointInPath(skin,x*2,y*2,'evenodd'))continue;
        stroke.dots.push(x,y,angle);dot(stroke,x,y,angle);
      }
      job.last=p;job.remaining=d-length;
    }
    function border(tip,color){
      const strokes=[];
      for(const [l,t,r,b,rad] of [[9,9,W-9,H-9,33],[15,15,129,134,28]]){
        const job=begin(tip,color);
        for(const [cx,cy,start] of [[r-rad,t+rad,-90],[r-rad,b-rad,0],[l+rad,b-rad,90],[l+rad,t+rad,180]]){
          for(let deg=start;deg<=start+90;deg+=6){
            const a=deg*Math.PI/180;extend(job,{x:cx+rad*Math.cos(a),y:cy+rad*Math.sin(a)});
          }
        }
        extend(job,{x:r-rad,y:t});strokes.push(job.stroke);
      }
      return strokes;
    }
    return {surface,reset,begin,extend,border,hasCream};
  }
  function bag(g,x,y,scale,color){
    g.save();g.translate(x,y);g.rotate(-.99);g.scale(scale,scale);
    function fill(path,stops,top,bottom){
      const shade=g.createLinearGradient(0,top,0,bottom);
      for(const [offset,c] of stops)shade.addColorStop(offset,c);
      g.fillStyle=shade;g.fill(new Path2D(path));
    }
    fill('M 15 -5 Q 67 -26 88 -14 Q 99 -8 100 -3 L 114 -15 L 119 -10 L 113 0 L 121 10 L 116 14 L 100 4 Q 91 23 68 20 Q 44 17 15 5 Z',
      [[0,'#e7bac1'],[.23,'#fff9'],[.42,colors[color]],[.72,colors[color]],[1,'#ae8288']],-18,21);
    g.lineWidth=.9;g.strokeStyle='#a27c777a';
    g.stroke(new Path2D('M 16 -5 Q 70 -26 88 -14 L 100 -3 L 114 -15 M 16 5 Q 80 34 98 5 M 72 -10 L 98 0 L 74 13 M 100 -3 L 99 6'));
    g.strokeStyle='#fffc';g.lineWidth=2;g.stroke(new Path2D('M 28 -5 Q 57 -16 72 -14'));
    fill('M 0 -1.5 L 19 -6.5 L 23 -5.5 L 23 5.5 L 19 6.5 L 0 1.5 Z',
      [[0,'#6f747d'],[.27,'#fff'],[.48,'#b6bec1'],[.68,'#e9eaea'],[1,'#74757c']],-6,6);
    g.restore();
  }
  return {create,colors,tips,tipImage,bag,unpack,erase};
})();
