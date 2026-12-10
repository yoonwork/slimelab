// Shared pixel scenery for the maze, glass-crate puzzle and jumping game.
(() => {
  if (!document.documentElement.classList.contains('skinaero')) return;
  const coast = document.createElement('canvas');
  coast.width = 0;
  coast.height = 320;

  function paintCoast(width) {
    coast.width = width;
    const c = coast.getContext('2d');
    const rect = (x, y, w, h, color) => {
      c.fillStyle = color;
      c.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const grad = c.createLinearGradient(0, 0, 0, 229);
    grad.addColorStop(0, '#79c9ec');
    grad.addColorStop(.65, '#b9eafa');
    grad.addColorStop(1, '#e4f7f3');
    c.fillStyle = grad;
    c.fillRect(0, 0, width, 230);

    function cloud(x, y, s) {
      rect(x - 11*s, y, 24*s, 2*s, '#b9dfec');
      rect(x - 9*s, y - 2*s, 20*s, 3*s, '#ecf9fb');
      rect(x - 5*s, y - 4*s, 6*s, 4*s, '#f7fcfa');
      rect(x - 3*s, y - 6*s, 4*s, 3*s, '#fff');
      rect(x + 2*s, y - 3*s, 4*s, 3*s, '#fff');
    }
    for (const [x,y,s] of [[.08,63,1],[.28,114,2],[.58,47,1],[.91,83,2],[.72,163,1]]) cloud(x*width, y, s);

    // Distant glass towers and two low green headlands leave the play area quiet.
    const skyline = [[0,5,11],[7,4,17],[13,6,12],[21,5,24],[27,4,21],[33,6,13],[40,4,9],[46,6,7]];
    for (const [offset,w,h] of skyline) {
      const x = Math.round(width*.76) + offset - 31, y = 226 - h;
      rect(x, y, w, h, '#84bacb');
      rect(x, y+1, Math.max(1,w-2), h-2, '#add8e1');
      rect(x+1, y+2, 1, h-3, '#d9f1ef');
      if (h > 18) rect(x+2, y-3, 1, 3, '#a1cbd5');
    }
    for (let x=0; x<width; x+=2) {
      const n = x / width;
      const ridge = Math.max(0, 1-n/.32, (n-.78)/.22);
      const h = Math.round(ridge * (9 + 3*Math.sin(x*.08)));
      if (h > 0) {
        rect(x, 228-h, 2, h, '#81baa0');
        rect(x, 228-h, 2, Math.min(2,h), '#abcf95');
      }
    }
    const water = c.createLinearGradient(0, 228, 0, 320);
    water.addColorStop(0, '#a7dde3');
    water.addColorStop(.12, '#8bd8e3');
    water.addColorStop(1, '#58b5cb');
    c.fillStyle = water;
    c.fillRect(0, 228, width, 92);
    rect(0, 228, width, 1, '#e2f3e8');
    for (let i=0; i<Math.ceil(width*.52); i++) {
      const y = 230 + (i*37)%87, x = (i*73 + Math.floor(i/2)*11)%width;
      rect(x, y, 2 + i%7, 1, i%4 ? '#a8dee3' : '#d2eeec');
    }
  }

  function drawCoast(ctx, width, height, x = 0, y = 0) {
    if (!(width > 0 && height > 0)) return;
    const pixels = Math.max(1, Math.min(1280, Math.round(width / height * coast.height)));
    if (coast.width !== pixels) paintCoast(pixels);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(coast, x, y, width, height);
    ctx.restore();
  }

  window.AeroBoardArt = { drawCoast };
})();
