/* An original pixel coast, shared by the flat and WebGL jelly games. */
(() => {
  if (!document.documentElement.hasAttribute('data-aero-game')) return;
  const landscape = document.createElement('canvas');
  const pixels = landscape.getContext('2d');
  const horizon = 122;
  let currentWidth = 0, currentSurface = '';

  function coast(width, height, surface = 'sea') {
    const w = Math.min(640, Math.max(64, Math.round(200 * width / Math.max(1, height))));
    if (w === currentWidth && surface === currentSurface) return landscape;
    currentSurface = surface;
    currentWidth = landscape.width = w;
    landscape.height = 200;
    const rect = (x, y, rw, rh, colour) => {
      pixels.fillStyle = colour;
      pixels.fillRect(Math.round(x), Math.round(y), rw, rh);
    };

    const sky = pixels.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#79c9eb'); sky.addColorStop(.7, '#c9edf5'); sky.addColorStop(1, '#edf8ed');
    rect(0, 0, w, horizon, sky);
    function cloud(x, y, size) {
      [[0,4,5,2],[2,2,6,4],[4,0,4,5],[8,2,4,4],[12,4,3,2]].forEach(([dx,dy,cw,ch]) =>
        rect(x + dx * size, y + dy * size, cw * size, ch * size, '#eefbfc'));
      rect(x + size, y + size * 6, 13 * size, size, '#c5e8f2');
    }
    cloud(w * .06, 32, 1); cloud(w * .76, 48, 1); cloud(w * .34, 81, 1);
    // The islands stay at the two sides so the player can read the board in the centre.
    for (let x = 0; x < w; x += 2) {
      const position = x / w;
      const edge = Math.max(0, 1 - position * 3.8, (position - .65) / .35);
      const lift = Math.round(edge * (9 + 3 * Math.sin(x / 8) + 2 * Math.cos(x / 11)));
      if (lift < 1) continue;
      rect(x, horizon - lift, 2, lift, '#77b99b');
      rect(x, horizon - lift, 2, 2, '#b6d680');
      if (lift > 4) rect(x, horizon - 2, 2, 2, '#4f9a94');
    }
    const water = pixels.createLinearGradient(0, horizon, 0, 200);
    water.addColorStop(0, '#9cdbdf'); water.addColorStop(.45, '#b8e8e6'); water.addColorStop(1, '#9ad8d9');
    rect(0, horizon, w, 200 - horizon, water);
    rect(0, horizon, w, 1, '#e6f5e7');
    for (let i = 0; i < 24; i++) {
      const x = (i * 43 + 7) % w, y = horizon + 4 + (i * 19) % 70;
      rect(x, y, 2 + (i % 4), 1, '#d2eeea');
    }
    // A single distant tangerine sail gives the scene an orange accent.
    const boat = Math.round(w * .14);
    for (let i = 0; i < 4; i++) rect(boat + 3 - i, horizon + i, i + 1, 1, '#eeac70');
    rect(boat - 1, horizon + 5, 7, 1, '#518a95');
    if (surface === 'bench') {
      // The worktop sits under the egg bowl and mechanical keys, in front of the window.
      const counterTop = 138;
      const glass = pixels.createLinearGradient(0, counterTop, 0, 200);
      glass.addColorStop(0, '#c4e7e7'); glass.addColorStop(1, '#a0cbd4');
      rect(0, counterTop, w, 200 - counterTop, glass);
      rect(0, counterTop, w, 2, '#f2faf7');
      rect(0, counterTop + 2, w, 1, '#88b3bd');
      rect(0, 181, w, 1, '#b3d9df');
      rect(0, 183, w, 1, '#deeff0');
    }
    return landscape;
  }

  function paint(ctx, width, height) {
    const image = coast(width, height);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(image, 0, 0, width, height);
    ctx.restore();
  }

  function setScene(view, surface = 'sea') {
    const image = coast(view.W, view.H, surface);
    const { THREE, scene } = view;
    if (scene.background?.isCanvasTexture && scene.background.userData.coastWidth === image.width &&
        scene.background.userData.coastSurface === surface) return;
    if (scene.background?.isCanvasTexture) scene.background.dispose();
    const texture = new THREE.CanvasTexture(image);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = texture.magFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.userData.coastWidth = image.width;
    texture.userData.coastSurface = surface;
    scene.background = texture;
  }

  window.AeroGameCoast = { paint, setScene };
})();
