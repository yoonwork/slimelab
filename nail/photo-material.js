// 12/12 아스트라: 같은 sRGB 픽셀 분석기를 사진 스포이트와 촬영 검증에서 사용한다.
const NailPhoto = (() => {
    const unit = x => Math.min(1, Math.max(0, x));
    const linear = Array.from({length:256}, (_,i) => {
        const v=i/255; return v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
    });
    const hex = rgb => '#'+rgb.map(x=>Math.round(unit(x/255)*255).toString(16).padStart(2,'0')).join('');
    const fromHex = s => [1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
    function lab([r,g,b]) {
        r=linear[r]; g=linear[g]; b=linear[b];
        const f=v=>v>.008856?Math.cbrt(v):7.787*v+16/116;
        const x=f((.4124564*r+.3575761*g+.1804375*b)/.95047);
        const y=f(.2126729*r+.7151522*g+.072175*b);
        const z=f((.0193339*r+.119192*g+.9503041*b)/1.08883);
        return [116*y-16,500*(x-y),200*(y-z)];
    }
    function labHex([l,a,b]) {
        const y=(l+16)/116, inv=v=>v**3>.008856?v**3:(v-16/116)/7.787;
        const X=.95047*inv(y+a/500),Y=inv(y),Z=1.08883*inv(y-b/200);
        return hex([3.2404542*X-1.5371385*Y-.4985314*Z,-.969266*X+1.8760108*Y+.041556*Z,.0556434*X-.2040259*Y+1.0572252*Z].map(v=>255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)));
    }
    const delta=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
    const avg=arr=>arr.reduce((a,b)=>a+b,0)/Math.max(1,arr.length);
    const quant=(sorted,q)=>sorted[Math.floor((sorted.length-1)*q)]||0;
    const defaults={hex:'#d996a4',texture:'cream',sheer:0,gloss:.65,height:.38,shape:'window',area:.042,density:0,size:.2,flake:'#fff4e4'};
    function analyze(image,x,y,region) {
        const {width:w,height:h,data}=image;
        const read=(xx,yy)=>{const k=(Math.max(0,Math.min(h-1,Math.round(yy)))*w+Math.max(0,Math.min(w-1,Math.round(xx))))*4;return [data[k],data[k+1],data[k+2]];};
        const local=[];
        for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++)local.push(lab(read(x+i,y+j)));
        local.sort((a,b)=>a[0]-b[0]);
        const anchor=[0,1,2].map(k=>avg(local.slice(9,40).map(p=>p[k])));
        const radius=Math.max(9,Math.min(w,h)*.067);
        const {cx=x,cy=y,rx=radius,ry=radius*1.55}=region||{};
        const cols=49,rows=65,grid=new Array(cols*rows),base=[],mid=[],rim=[],glints=[],fine=[];
        for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
            const u=(2*i+1)/cols-1,v=(2*j+1)/rows-1,r=u*u+v*v;
            if(r>1)continue;
            const rgb=read(cx+rx*u,cy+ry*v),p=lab(rgb);
            const at=j*cols+i;
            grid[at]={p,rgb};
            if(delta(anchor,p)<7)base.push(p);
            const chroma=Math.hypot(p[1]-anchor[1],p[2]-anchor[2]);
            if(chroma<15 && Math.abs(p[0]-anchor[0])<22)(r>.68?rim:mid).push(p[0]);
            // White specular light moves the body colour toward the illuminant.
            const lift=p[0]-anchor[0],mix=unit(lift/Math.max(12,100-anchor[0]));
            if(lift>Math.max(3.5,(100-anchor[0])*.23) && Math.hypot(p[1]-(1-mix)*anchor[1],p[2]-(1-mix)*anchor[2])<14)glints.push(at);
        }
        const mean=base.length?[0,1,2].map(k=>avg(base.map(v=>v[k]))):anchor;
        const pending=new Set(glints),blobs=[];
        for(const start of glints){
            if(!pending.delete(start))continue;
            const stack=[start],xs=[],ys=[],lights=[];
            while(stack.length){
                const pos=stack.pop(),col=pos%cols,row=Math.floor(pos/cols);
                xs.push(col);ys.push(row);lights.push(grid[pos].p[0]);
                for(const q of [col?pos-1:-1,col<cols-1?pos+1:-1,pos-cols,pos+cols])if(pending.delete(q))stack.push(q);
            }
            // A sparkle has body pigment on several sides. Skip fragments along painted motifs.
            const surround=[-cols-1,-cols+1,cols-1,cols+1,-2,2,-cols*2,cols*2].map(d=>grid[start+d]?.p).filter(Boolean);
            if(xs.length<=6&&surround.filter(v=>delta(v,mean)<11).length>=4)fine.push(start);
            const bw=Math.max(...xs)-Math.min(...xs)+1,bh=Math.max(...ys)-Math.min(...ys)+1;
            const cx=(avg(xs)+.5)/cols,cy=(avg(ys)+.5)/rows;
            const byRow=new Map();
            for(let i=0;i<xs.length;i++){const line=byRow.get(ys[i])||[];line.push(xs[i]);byRow.set(ys[i],line);}
            const centerline=[...byRow].sort((a,b)=>a[0]-b[0]).map(([,v])=>avg(v));
            const bend=centerline.length<5?0:Math.abs((centerline[0]+centerline.at(-1))/2-centerline[Math.floor(centerline.length/2)])/cols;
            // A broad, centrally bounded white field usually belongs to a decal or a French tip.
            if(bw>cols*.47&&bh>rows*.22&&cx>.19&&cx<.81)continue;
            blobs.push({count:xs.length,w:bw,h:bh,cx,cy,bend,brightness:avg(lights)});
        }
        blobs.sort((a,b)=>b.count-a.count);
        const main=blobs[0], count=grid.filter(Boolean).length, area=blobs.reduce((total,b)=>total+b.count,0)/count;
        const aspect=main?main.h*ry/rows/(main.w*rx/cols):1;
        mid.sort((a,b)=>a-b);rim.sort((a,b)=>a-b);
        const shade=Math.max(0,quant(mid,.55)-quant(rim,.23));
        const contrast=main?unit((main.brightness-mean[0])/Math.max(12,100-mean[0])):0;
        const gloss=unit(.065+contrast*.75+Math.min(.23,area*1.8));
        const height=unit(.12+shade/34+Math.min(.22,area)*.8+Math.min(1,(main?.bend||0)*6)*.12);
        const sheer=unit((shade*.034+(quant(mid,.77)-quant(mid,.24))*.019)*(.8+.2*height));
        const density=unit((fine.length-2)/65),size=unit(avg(blobs.filter(b=>b.count<=6).map(b=>b.count))/6);
        const texture=density>.13?(size>.42||mean[0]<35&&density>.15?'glitter':'pearl'):height>.61?'jelly':sheer>.2?'sheer':'cream';
        const flake=fine.length?hex([0,1,2].map(k=>avg(fine.map(i=>grid[i].rgb[k])))):'#fff4e4';
        const gleam=main?{x:main.cx,y:main.cy,w:Math.min(.40,main.w/cols),h:Math.min(.64,main.h/rows)}:null;
        return {hex:labHex(mean),texture,sheer,gloss,height,gleam,shape:aspect>2?'line':main?.count>21?'window':'point',area,density,size,flake};
    }
    const finish=m=>m.gloss<.27?'무광':m.gloss<.56?'새틴':'유광';
    return {unit,hex,fromHex,lab,delta,analyze,defaults,finish};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=NailPhoto;
