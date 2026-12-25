// 12/14 아스트라: 레진은 칠한 자리의 높이와 빛만 더한다.
const ResinBrush = (() => {
    const resolution = 384;
    let preview;

    function opaque(s){return s.k==='lacquer' && s.puff && !s.jelly;}
    function raised(s){return s.k==='resin'||opaque(s)||(s.k==='lacquer' && s.jelly && s.depth!=null);}
    function depthOf(s){return s.depth??Math.min(1,.42+.17*(s.puff||1));}
    function support(n, aspect) {
        if (!n.paint?.some(raised)) return null;
        const w = 144, h = Math.round(w * aspect);
        const g = surface(w, h).getContext('2d', {willReadFrequently:true});
        g.translate(w / 2, h / 2);
        for (const s of n.paint) {
            if (!raised(s) && s.k !== 'erase') continue;
            g.save();
            g.scale(w, h / s.aspect);
            const pts = s.pts.map(([x,y]) => [x,y*s.aspect]);
            if (s.k === 'erase') {
                if (s.soft) softRibbon(g, pts, s.r*2, '#000');
                else ribbon(g, pts, s.r*2, '#000');
            } else {
                g.globalCompositeOperation = 'lighter';
                const step = Math.round((.12 + .88*depthOf(s))*18);
                const ink = 'rgb('+step+' '+step+' '+step+')';
                for (const width of [1,.95,.84,.68,.44]) ribbon(g,pts,s.r*2*width,ink);
            }
            g.restore();
        }
        const data = g.getImageData(0,0,w,h).data;
        return (x,y) => {
            const i = Math.floor((x+.5)*w), j = Math.floor((y+.5)*h);
            return i<0 || j<0 || i>=w || j>=h ? 0 : data[4*(j*w+i)];
        };
    }

    function draw(c, s) {
        const w = resolution, h = Math.round(w*s.aspect), solid=opaque(s), depth=depthOf(s);
        if (!preview || preview.h !== h) {
            const tile = surface(w,h), g = tile.getContext('2d');
            const sample = surface(w,h).getContext('2d',{willReadFrequently:true});
            preview = {h,tile,g,sample,image:g.createImageData(w,h),score:new Float32Array(w*h),
                nx:new Float32Array(w*h),ny:new Float32Array(w*h),rise:new Float32Array(w*h)};
        }
        const p = preview;
        if (p.stroke !== s || p.target !== c.canvas || p.cured !== s.cured || p.count > s.pts.length) {
            // 12/14 아스트라: 붓 아래의 칠을 한 번 떠서 곡면 가장자리에서 살짝 굴절시킨다.
            if(!solid){
                p.sample.clearRect(0,0,w,h);
                p.sample.drawImage(c.canvas,0,0,w,h);
                p.under=p.sample.getImageData(0,0,w,h).data;
            }
            p.score.fill(0); p.image.data.fill(0); p.g.clearRect(0,0,w,h);
            Object.assign(p,{stroke:s,target:c.canvas,cured:s.cured,count:0,left:w,top:h,right:0,bottom:0});
        }
        const point = i => {
            const [x,y] = s.pts[i], base = (s.support?.[i] || 0)/255;
            const rise = .13 + .80*depth + 1.45*base;
            const r = w*s.r*(1+.13*base)*(s.cured?1:1.025);
            return {x:(x+.5)*w-r*.065*rise, y:(y+.5)*h-r*.14*rise, r, rise};
        };
        let left=w, top=h, right=0, bottom=0;
        for (let i=p.count; i<s.pts.length; i++) {
            const a=point(Math.max(0,i-1)), b=point(i);
            const dx=b.x-a.x, dy=b.y-a.y, length2=dx*dx+dy*dy;
            const pad=Math.max(a.r,b.r)*1.32+1;
            const x0=Math.max(0,Math.floor(Math.min(a.x,b.x)-pad)), x1=Math.min(w,Math.ceil(Math.max(a.x,b.x)+pad));
            const y0=Math.max(0,Math.floor(Math.min(a.y,b.y)-pad)), y1=Math.min(h,Math.ceil(Math.max(a.y,b.y)+pad));
            left=Math.min(left,x0); right=Math.max(right,x1); top=Math.min(top,y0); bottom=Math.max(bottom,y1);
            for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
                const ax=x+.5-a.x, ay=y+.5-a.y;
                const t=length2?Math.max(0,Math.min(1,(ax*dx+ay*dy)/length2)):0;
                const r=a.r+t*(b.r-a.r), nx=(ax-t*dx)/r, ny=(ay-t*dy)/r;
                const score=1.32**2-nx*nx-ny*ny, j=y*w+x;
                if(score<=p.score[j])continue;
                p.score[j]=score; p.nx[j]=nx; p.ny[j]=ny; p.rise[j]=a.rise+t*(b.rise-a.rise);
            }
        }
        p.count=s.pts.length;
        if(right>left && bottom>top) {
            const rgb=NailPhoto.fromHex(s.col), data=p.image.data, shadowInk=[150,72,98];
            for(let y=top;y<bottom;y++) for(let x=left;x<right;x++) {
                const j=y*w+x;
                if(!p.score[j])continue;
                const nx=p.nx[j], ny=p.ny[j], rise=p.rise[j], d=Math.hypot(nx,ny);
                const light=-(nx*.62+ny*.78), k=j*4;
                // 12/14 아스트라: 그림자는 바깥쪽에, 굴절광은 맑은 테두리에 둔다.
                const edge=Math.min(1,Math.max(0,(1-d)*w*s.r+.5));
                const shade=Math.min(1,Math.max(0,-light))*.26*Math.min(1,rise)*
                    Math.max(0,1-Math.max(0,d-1)/(.07+.11*rise))**2;
                const z=Math.sqrt(Math.max(.001,1-d*d));
                const tilt=rise/(z+.34);
                const reflection=light*tilt;
                const stripe=(reflection-.56)/(s.cured ? .075 : .093);
                // 12/14 아스트라: 창빛은 붓이 닿은 곳에 짧게 맺히고 획을 따라 옅어진다.
                const along=((x/w-.5-s.pts[0][0])*.62+(y/h-.5-s.pts[0][1])*s.aspect*.78)/(s.r+.038);
                const pane=.16+.84*Math.exp(-along*along*.68);
                const glint=.44*pane*Math.exp(-stripe*stripe)*Math.min(1,Math.max(0,.79-ny*.45))*Math.min(1,rise+.22);
                const softbox=.027*pane*Math.exp(-stripe*stripe*.18);
                const caustic=.065*Math.exp(-(((d-.80)/.095)**2))*Math.max(0,-light);
                const rim=Math.exp(-(((d-.935)/.040)**2))*(.026+.13*Math.max(0,-light));
                // 12/14 아스트라: 색 젤은 둥근 옆면만 그늘지고 가운데는 병 색을 유지한다.
                if(solid){
                    const curve=Math.min(1,tilt);
                    const dark=curve*(.13*Math.max(0,-light)+.055*(1-z));
                    const pearl=Math.min(.29,.14*curve*Math.max(0,light)+(s.cured?.60:.30)*glint);
                    const shadow=shade*(1-edge),alpha=edge+shadow;
                    for(let ch=0;ch<3;ch++){
                        const body=rgb[ch]*(1-dark);
                        const lit=body+(255-body)*pearl;
                        data[k+ch]=alpha?(lit*edge+shadowInk[ch]*shadow)/alpha:0;
                    }
                    data[k+3]=255*alpha;
                    continue;
                }
                const body=s.tinted ? .12+.16*Math.min(1.5,rise)*z : 0;
                const white=Math.min(.46,glint+softbox+caustic+rim);
                const tint=body*(1-white), shadow=shade*(1-edge);
                const bend=s.r*w*.27*Math.min(1.6,rise)*z;
                const sx=Math.max(0,Math.min(w-1,Math.round(x-nx*bend)));
                const sy=Math.max(0,Math.min(h-1,Math.round(y-ny*bend))), src=4*(sy*w+sx);
                const under=p.under;
                const refracts=under[k+3]>224 && under[src+3]>224 &&
                    (under[src]!==under[k] || under[src+1]!==under[k+1] || under[src+2]!==under[k+2]);
                const lens=refracts ? .72*(1-white-tint)*edge : 0;
                const alpha=(white+tint)*edge+shadow+lens;
                if(alpha<=0){data[k+3]=0;continue;}
                for(let ch=0;ch<3;ch++)
                    data[k+ch]=((255*white+rgb[ch]*tint)*edge+shadowInk[ch]*shadow+under[src+ch]*lens)/alpha;
                data[k+3]=255*alpha;
            }
            p.g.putImageData(p.image,0,0,left,top,right-left,bottom-top);
            p.left=Math.min(p.left,left); p.right=Math.max(p.right,right);
            p.top=Math.min(p.top,top); p.bottom=Math.max(p.bottom,bottom);
        }
        const width=p.right-p.left, height=p.bottom-p.top;
        if(width>0 && height>0)c.drawImage(p.tile,p.left,p.top,width,height,p.left/w-.5,p.top/w-h/(2*w),width/w,height/w);
    }
    return {draw,support,raised,invalidate(){preview=null;}};
})();
