/* Integer-grid interface icons; no font glyphs or bitmap enlargement. */
(()=>{
 const glyphs={
  back:['00010000000','00110000000','01111111110','11111111110','01111111110','00110000000','00010000000'],
  home:['00000100000','00001110000','00011111000','00111111100','01111111110','11111111111','00111111100','00110001100','00110001100','00110001100','00110001100'],
  sound:['00000111110','00000111110','00000100010','00000100010','00000100010','00000100010','00011100110','00111101110','00111001100','00000000000','00000000000'],
  muted:['00000100001','00001100011','00011100110','11111101100','11111011000','11110110000','11101100000','11011000000','00110100000','01101100000','11000100000'],
  // 파츠 소리 켬(꽉 찬 보석) / 끔(빈 보석)
  gem:['00111111100','01101010110','11111111111','01111111110','00111111100','00011111000','00001110000','00000100000'],
  gemOff:['00111111100','01100000110','11000000011','01100000110','00110001100','00011011000','00001110000','00000100000'],
  // 동그라미 쫀득볼(반짝이는 동그란 공)
  ball:['00011111000','00111111100','01100111110','01001111110','11111111111','11111111111','11111111111','01111111110','01111111110','00111111100','00011111000']
 };
 function apply(el,name){if(!el)return;const rows=glyphs[name]||glyphs.sound;let path='',x0=99,x1=-1,y0=99,y1=-1;rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1'){path+=`M${x} ${y}h1v1h-1z`;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}}));
  // Frame the drawn pixels themselves so every glyph sits optically centred in its button.
  const size=Math.max(x1-x0,y1-y0)+3,vx=(x0+x1+1-size)/2,vy=(y0+y1+1-size)/2;el.innerHTML=`<svg class="pixel-icon" viewBox="${vx} ${vy} ${size} ${size}" width="26" height="26" aria-hidden="true" focusable="false" style="display:block;margin:auto;shape-rendering:crispEdges"><path d="${path}" fill="currentColor"/></svg>`}
 window.PixelIcons=Object.freeze({apply});
})();
