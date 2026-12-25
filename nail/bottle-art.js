// The mask isolates pigment. Hard light keeps the original glass highlights and hair texture.
const bottlePath = name => 'art/bottle/' + name + '.webp';
const artWithPigment = ['brush_body','bottle_closed','bottle_open','wet_tuft','cap_brush','flat_gel_brush','fan_brush','sponge_tip','liner_pen','cotton_stick'];
const benchPictures = new Map(), tintedPictures = new Map();
function benchPicture(name) {
    if (!benchPictures.has(name)) {
        const image = imageEl(bottlePath(name));
        image.onload = () => { const done = () => { image.ready = true; refreshBottlePictures(); requestDraw(); }; image.decode ? image.decode().then(done, done) : done(); }; // 아이폰은 다 풀린 뒤에 색을 입혀야 유리가 보여요
        benchPictures.set(name,image);
    }
    return benchPictures.get(name);
}
function tintedPicture(name,colour,small=false,kind=0) {
    const key=[name,colour,small,kind].join('/');
    if(tintedPictures.has(key))return tintedPictures.get(key);
    const image=benchPicture(name);
    if(!artWithPigment.includes(name))return image.naturalWidth?image:null;
    const mask=name==='wet_tuft'?image:benchPicture(name+'_mask');
    if(!image.ready || !mask.ready || !image.naturalWidth || !mask.naturalWidth)return null; // 덜 불러온 그림으로 색을 입히면 유리 없는 네모 병이 남아요
    const h=small?200:image.height,w=Math.round(h*image.width/image.height);
    const pigment=surface(w,h),g=pigment.getContext('2d');
    g.fillStyle=colour;g.fillRect(0,0,w,h);
    if(name==='fan_brush'){
        g.clearRect(0,0,w,h);g.drawImage(image,0,0,w,h);
        const pixels=g.getImageData(0,0,w,h), data=pixels.data;
        const tint=[1,3,5].map(i=>parseInt(colour.slice(i,i+2),16));
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
            const i=(y*w+x)*4, light=(data[i]*.3+data[i+1]*.59+data[i+2]*.11)/255;
            const dye=.9-.5*Math.min(1,y/(h*.38));
            for(let k=0;k<3;k++)data[i+k]=(252*(1-dye)+tint[k]*dye)*(.57+light*.76);
        }
        g.putImageData(pixels,0,0);
    }else if(name==='liner_pen'||name==='flat_gel_brush'){ // 붓털이 원래 빨강이라 고른 색이 안 보였어요: 밝기만 남기고 색을 입혀요
        g.clearRect(0,0,w,h);g.drawImage(image,0,0,w,h);
        const pixels=g.getImageData(0,0,w,h),data=pixels.data,tint=[1,3,5].map(i=>parseInt(colour.slice(i,i+2),16));
        for(let i=0;i<data.length;i+=4){const light=Math.max(data[i],data[i+1],data[i+2])/255;for(let k=0;k<3;k++)data[i+k]=Math.min(255,tint[k]*(.5+light*.62));}
        g.putImageData(pixels,0,0);
    }else{
        g.globalCompositeOperation='hard-light';g.drawImage(image,0,0,w,h);
    }
    g.globalCompositeOperation='destination-in';g.drawImage(mask,0,0,w,h);
    g.globalCompositeOperation='destination-over';g.drawImage(image,0,0,w,h);
    if(name==='fan_brush'){
        const random=seeded(157);
        const flecks=surface(w,h),fg=flecks.getContext('2d');
        for(let i=0;i<190;i++)flake(fg,random()*w,random()*h*.22,1+random()*(kind?7:3),kind,i,colour);
        fg.globalCompositeOperation='destination-in';fg.drawImage(mask,0,0,w,h);
        g.globalCompositeOperation='source-over';g.drawImage(flecks,0,0);
    }
    if(tintedPictures.size>=160)tintedPictures.delete(tintedPictures.keys().next().value);
    tintedPictures.set(key,pigment);
    return pigment;
}
function bottleMarkup(colour,finish=0,glitter=-1,open=false) {
    const name=open?'bottle_open':'bottle_closed';
    return '<span class="lacquer-picture '+name+(glitter>=0?' glitter-vessel':'')+'" aria-hidden="true"><canvas data-vessel="'+name+'" data-colour="'+colour+'" data-finish="'+finish+'" data-glitter="'+glitter+'"></canvas>'+(open?'':'<i class="gold-lid"></i>')+'</span>';
}
// 12/14 아스트라: 낮은 유리 팟의 윗면에 실제로 칠할 색을 담는다.
const gelPots=[
    {name:'버터 노랑 젤',hex:'#fff09d'}, {name:'우유흰 젤',hex:'#fffaf1'},
    {name:'딸기핑크 젤',hex:'#ffb7cd'}, {name:'라벤더 젤',hex:'#d9c6fa'},
    {name:'민트 젤',hex:'#b7efda'}, {name:'하늘 젤',hex:'#bee7ff'},
    {name:'복숭아 젤',hex:'#ffc9b4'}, {name:'투명 젤리',hex:'#edfaff',clear:true}
];
function selectedGelPot(){
    if(!colorPuff())return null;
    return gelPots.find(p=>p.hex===colors[ci] && (p.clear?2:1)===Number(paintSettings.puff));
}
function gelPotMarkup(p){
    return '<span aria-hidden="true" class="gel-jar'+(p.clear?' clear-jelly':'')+'" style="--ink:'+p.hex+'"><i></i><b></b></span>';
}
function refreshBottlePictures() {
    for(const canvas of document.querySelectorAll('canvas[data-vessel]')){
        const {vessel,colour,finish,glitter}=canvas.dataset;
        const im=tintedPicture(vessel,colour,true);
        if(!im)continue;
        canvas.width=im.width;canvas.height=im.height;
        const g=canvas.getContext('2d'),w=im.width,h=im.height;
        g.drawImage(im,0,0);delete canvas.dataset.vessel;
        const y=vessel==='bottle_open'?.33:.50;
        g.translate(w*.12,h*y);g.scale(w*.76,h*(.87-y));
        const f=Number(finish),kind=Number(glitter);
        if(kind>=0||[2,3,7].includes(f)){
            const shape=kind<0?0:Math.floor(kind/4);
            const random=seeded(1729+kind*317),aspect=w*.76/(h*(.87-y));
            g.save();g.scale(1,aspect);
            for(let i=0;i<220;i++){
                const x=.06+random()*.88,b=(.07+random()*.86)/aspect;
                const large=i%5===0;
                const radius=Math.min(.014,(large?.013:.005)*(random()*.65+.72));
                flake(g,x,b,radius,large?shape:0,i,colour);
            }
            g.restore();
        }
        if([1,3,4,5,6,7].includes(f)){
            const shine=g.createLinearGradient(0,.15,.95,.75);
            const highlights=['','#fff5','','#ffdbe99c','#eefbffdf','#ffffd8de','#d9bfc555','#d6edffc9'];
            shine.addColorStop(0,'transparent');shine.addColorStop(.48,highlights[f]);shine.addColorStop(1,'transparent');
            g.fillStyle=shine;g.fillRect(0,0,1,1);
        }
    }
}
const finishedHair=new Map();
function brushHair(pose,colour,finish,kind=-1){
    const key=[pose,colour,finish,kind].join('/');
    if(finishedHair.has(key))return finishedHair.get(key);
    const photo=benchPicture('hair_'+pose);
    if(!photo.ready || !photo.naturalWidth)return null;
    const c=surface(photo.width,photo.height),g=c.getContext('2d'),w=c.width,h=c.height;
    g.fillStyle=colour;g.fillRect(0,0,w,h);
    g.globalCompositeOperation='hard-light';g.drawImage(photo,0,0);
    g.globalCompositeOperation='source-over';
    if([3,4,5,7].includes(finish)){
        const grad=g.createLinearGradient(w*.1,h*.12,w*.94,h*.4);
        const stops=finish===4?['#26364395','#fff7f3eb','#595163b8','#ffe5eb80']:
            finish===7?['#ffb6e48c','#dcfcffb8','#b5a1ff85','#fff0']:['#fff0','#fff4dbab','#ffd9e859','#fff0'];
        stops.forEach((color,i)=>grad.addColorStop([0,.4,.54,1][i],color));
        g.fillStyle=grad;g.fillRect(0,0,w,h);
    }
    if(finish===2||finish===3||finish===7){
        const rand=seeded(73);
        for(let i=0;i<165;i++)dab(g,rand()*w,rand()*h,1+rand()*2,i%3?'#ffebc4c9':'#f8f7ffed');
    }
    if(kind>=0 && pose!=='dry'){ // 글리터 병: 붓털에 반짝이 조각이 묻어 있어요
        const rand=seeded(157),k=w/400;
        for(let i=0;i<150;i++)flake(g,rand()*w,Math.pow(rand(),1.5)*h*.82,(2.2+rand()*(kind?7:3.2))*k,kind,i,colour);
    }
    if(finish===6||pose==='dry'){
        g.globalAlpha=finish===6?.45:.22;g.fillStyle=finish===6?colour:'#b89c83';
        g.fillRect(0,0,w,h);g.globalAlpha=1;
    }
    g.globalCompositeOperation='destination-in';g.globalAlpha=finish===1?.66:1;g.drawImage(photo,0,0);
    if(finishedHair.size>=24)finishedHair.delete(finishedHair.keys().next().value);
    finishedHair.set(key,c);return c;
}
function renderPolishBrush(g,length,width,colour,wet,t){
    const cap=Math.min(90,length*.42);
    const tuft=length*.275,stem=length*.155;
    const body=tintedPicture('brush_body',colour);
    const pressing=!!active, lift=!pressing&&t-brushRelease.at<320;
    const fade=Math.exp(-Math.max(0,t-lastMoveTime)/135);
    const dx=(active?.brushDX||0)*fade,dy=(active?.brushDY||0)*fade;
    const finish=tool==='color'?finishIndex:0;
    const kind=tool==='color'&&paintSettings.bottle>=0?Math.floor(paintSettings.bottle/4):-1;
    const press=pressing?Math.min(1,(t-active.start)/65):0;
    // 11/25 사용자: 칠할 때 납작하게 퍼지는 붓(2번) 별로, 처음 붓(1번) 좋아 → 칠하는 동안에도 같은 붓 모양(살짝 눌리고 기울기만)
    const weights={straight:1};
    g.rotate(-.55+press*Math.max(-.16,Math.min(.16,dx*.22)));
    if(press){g.scale(1+.04*press,1-.06*press);}
    const slider=(category===0||category===8||category===gelTab)&&lacquerTool(); /* 11/26 붓 굵기 조절기: 붓 털도 칠해지는 폭만큼 */
    const wideK=slider?Math.min(1,brushWidth()/.65):1;
    const span=Math.max(width*(slider?.84:.68*400/360),cap*(paintSettings.size===0?.7:.92)*wideK);
    for(const [pose,weight] of Object.entries(weights)){
        if(weight<=.005)continue;
        const hairs=brushHair(pose,colour,finish,kind);
        if(hairs){g.globalAlpha=weight;g.drawImage(hairs,-span/2,0,span,tuft+1);}
    }
    g.globalAlpha=1;
    if(wet===1 && !pressing && !lift && finish!==6){
        g.fillStyle=colour;
        g.beginPath();g.ellipse(0,.4,Math.min(4,width*.035),2.6,0,0,2*Math.PI);g.fill();
        g.fillStyle='#fff9';g.fillRect(-1.4,-1.5,1.6,.8);
    }
    if(body){
        const neck=270;
        g.drawImage(body,0,0,body.width,neck,-cap/2,tuft,cap,stem+1);
        g.drawImage(body,0,neck,body.width,body.height-neck,-cap/2,tuft+stem,cap,length-tuft-stem);
    }
}
function renderBenchTool(g,pos,name,length,width,colour,bend=0,wet=1) {
    g.save();g.translate(pos.x,pos.y);
    if(name==='cap_brush'){
        renderPolishBrush(g,length,width,colour,wet,performance.now());
    }else{
        const im=tintedPicture(name,colour,false,name==='fan_brush'?Math.max(0,Math.floor(paintSettings.bottle/4)):0);
        if(!im){g.restore();return;}
        g.rotate(-.48);
        const fan=name==='fan_brush';
        const compact=['flat_gel_brush','sponge_tip','cotton_stick'].includes(name);
        const h=length*(compact?.75:1);
        const w=fan?Math.min(im.width*h/im.height,zoomed?screenPlate().w*.30:W*.09/.55):im.width*h/im.height;
        const x=-w*.5,y=0;
        if(fan){
            // Keep the fan's spread and the ferrule joint in proportion.
            const joint=161,headHeight=w*joint/im.width;
            g.drawImage(im,0,0,im.width,joint,x,0,w,headHeight);
            g.drawImage(im,0,joint,im.width,im.height-joint,x,headHeight,w,h-headHeight);
        }else if(name==='towel'){const tw=Math.min(length*1.05,W*.42),th=tw*im.height/im.width;g.rotate(.48);g.drawImage(im,-tw*.5,-th*.35,tw,th);}
        else if(name==='buffer'){const bh=length*.62,bw=bh*im.width/im.height;g.drawImage(im,-bw*.5,-bh*.2,bw,bh);}
        else g.drawImage(im,x,y,w,h);
        if(!fan && wet<1 && artWithPigment.includes(name)){
            g.globalAlpha=(1-wet)*.49;
            g.drawImage(benchPicture(name),x,y,w,h);
        }
    }
    g.restore();
}
