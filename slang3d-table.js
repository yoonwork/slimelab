// The glazed plate is drawn only on resize; touches redraw just the WebGL toy.
export function drawTable(canvas,w,h,cx,cy,unit){
  const ratio=Math.min(devicePixelRatio||1,1.5);
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  const c=canvas.getContext('2d');
  c.scale(ratio,ratio);
  c.fillStyle='#f5e8d9';c.fillRect(0,0,w,h);
  c.fillStyle='#d78e9547';
  for(let x=0;x<w;x+=36)c.fillRect(x,0,18,h);
  for(let y=0;y<h;y+=36)c.fillRect(0,y,w,18);
  c.fillStyle='#94666110';
  for(let x=0;x<w;x+=3)c.fillRect(x,0,.9,h);
  for(let y=0;y<h;y+=3)c.fillRect(0,y,w,.8);
  const light=c.createLinearGradient(0,0,w,h);
  light.addColorStop(0,'#fff9dc44');light.addColorStop(.5,'#fff1dd0a');light.addColorStop(1,'#88494912');
  c.fillStyle=light;c.fillRect(0,0,w,h);
  c.translate(cx,cy);
  const r=unit*1.65;
  c.scale(r,r*.91);
  function rim(radius,wave){
    c.beginPath();
    for(let i=0;i<=720;i++){
      const a=i*Math.PI/360, s=radius+wave*Math.cos(18*a);
      const x=Math.cos(a)*s,y=Math.sin(a)*s;
      if(!i)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.closePath();
  }
  function ring(radius,wave,color,width){
    rim(radius,wave);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function glaze(){
    const g=c.createLinearGradient(-.8,-.85,.75,.95);
    g.addColorStop(0,'#fffff4');g.addColorStop(.45,'#fff6df');
    g.addColorStop(.87,'#e4dac4');g.addColorStop(1,'#c4b79f');
    return g;
  }
  c.save();
  c.translate(.028,.075);c.shadowColor='#694f4a77';c.shadowBlur=r*.105*ratio;
  rim(.983,.013);c.fillStyle='#b4a08e';c.fill();c.restore();
  rim(1,.014);c.fillStyle=glaze();c.fill();
  ring(.994,.014,'#b9a69b',.012);
  ring(.980,.014,'#fffdf0',.012);
  ring(.956,.013,'#53748a',.009);
  ring(.936,.012,'#9aafa9',.005);
  const well=c.createRadialGradient(-.11,-.12,.14,0,0,.87);
  well.addColorStop(0,'#fffbed');well.addColorStop(.76,'#f7eedb');well.addColorStop(.90,'#eee3cd');
  well.addColorStop(.965,'#e7dcc6');well.addColorStop(1,'#fff7e3');
  rim(.865,0);c.fillStyle=well;c.fill();
  ring(.859,0,'#c5c5ad',.005);
  ring(.835,0,'#79919a',.005);
  // Small underglaze blossoms, with their leaves following the curve of the rim.
  const leaf=(x,y,rx,ry,angle,color)=>{
    c.beginPath();c.ellipse(x,y,rx,ry,angle,0,Math.PI*2);c.fillStyle=color;c.fill();
  };
  for(let i=0;i<18;i++){
    const a=(i+.5)*Math.PI/9;
    c.save();c.rotate(a);c.translate(0,-.901);
    c.strokeStyle='#66878a';c.lineWidth=.0045;c.lineCap='round';
    c.beginPath();c.moveTo(-.076,.011);c.quadraticCurveTo(-.026,.005,0,-.002);
    c.quadraticCurveTo(.040,.012,.076,.004);c.stroke();
    leaf(-.040,.000,.020,.006,.39,'#6e908d');leaf(.041,.015,.021,.006,-.26,'#8aa19a');
    for(let j=0;j<5;j++){
      const b=j*2*Math.PI/5;
      leaf(.012*Math.sin(b),.012*Math.cos(b),.008,.013,-b,i%3===0?'#b66e70':'#55798b');
    }
    leaf(0,0,.006,.006,0,'#e9bc76');
    c.restore();
  }
}
