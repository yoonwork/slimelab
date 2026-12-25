// 12/13 아스트라: 흰 타일에 인쇄할 젤리 캐릭터 원화. 같은 원화를 목표 표시에도 쓴다.
'use strict';
const JellyTileArt = (() => {
  const ink = '#493647';
  const motifs = [
    { name:'슬라임', colors:['#ceffb4','#79d99c','#42aba4'], edge:'#427e67',
      path:'M11 74 C8 64 17 55 21 47 C24 36 30 30 42 28 C48 26 52 16 48 12 C61 11 71 18 68 30 C81 34 84 47 86 55 C88 62 96 70 90 78 C84 87 70 85 62 83 C48 88 36 83 30 84 C16 88 9 83 11 74Z', face:[50,57,1.02] },
    { name:'딸기', colors:['#ffa4b0','#ff6885','#d94167'], edge:'#a44466',
      path:'M18 46 C20 32 34 27 51 31 C70 25 87 36 85 51 C82 66 65 85 54 90 C44 91 22 72 18 55Z', face:[52,54,.91] },
    { name:'곰젤리', colors:['#ffda93','#f8ae55','#df8646'], edge:'#975f49',
      path:'M21 43 C10 37 13 18 26 17 C34 16 40 22 41 26 Q51 23 60 26 C65 13 80 13 86 23 C90 31 86 39 80 43 C86 53 85 64 80 71 C72 84 33 86 22 74 C14 65 15 53 21 43Z', face:[50,53,1] },
    { name:'우유', colors:['#fffdf1','#edf6ff','#9acbe9'], edge:'#567992',
      path:'M27 18 L61 16 L74 23 L72 31 L80 40 L78 82 L38 89 L21 80 L21 39 L27 29Z', face:[50,60,.83] },
    { name:'포도 푸딩', colors:['#ecd3ff','#b99af0','#886ccc'], edge:'#82629d',
      path:'M15 67 Q21 49 24 32 C27 19 70 17 76 29 Q81 48 87 65 C100 86 3 91 15 67Z', face:[51,54,.95] },
    { name:'하트젤리', colors:['#ffc3de','#ff82b2','#e75492'], edge:'#ac577a',
      path:'M50 34 C30 8 3 30 14 55 C20 69 39 83 49 89 C60 85 85 64 89 46 C94 20 68 12 50 34Z', face:[51,50,.92] },
    { name:'귤', colors:['#fff289','#ffb64b','#f18340'], edge:'#b57548',
      path:'M48 30 C72 24 89 40 87 59 C86 80 70 87 50 87 C27 88 13 77 13 59 C13 41 27 31 48 30Z', face:[51,57,1] },
    { name:'소다 젤리', colors:['#bbf9ff','#71d6f1','#579cde'], edge:'#4b809f',
      path:'M19 34 Q18 28 27 25 L61 16 Q65 15 70 18 L82 26 Q86 29 86 37 L83 69 Q82 74 77 76 L42 86 Q36 88 31 84 L18 76 Q15 74 15 67Z', face:[55,54,.92] },
    { name:'블루베리', colors:['#d7dbff','#989de0','#7169bd'], edge:'#686498',
      path:'M48 28 C67 19 87 33 87 55 C89 76 73 87 52 88 C28 89 13 77 14 57 C13 39 28 27 48 28Z', face:[51,58,1] }
  ];
  function draw(motif, id) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 200;
    const g = canvas.getContext('2d');
    g.scale(2,2);
    g.lineJoin = g.lineCap = 'round';
    function path(d, fill, stroke, width = 2) {
      const p = new Path2D(d);
      if (fill) { g.fillStyle = fill; g.fill(p); }
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(p); }
    }
    function oval(x,y,rx,ry,color,angle = 0) {
      g.fillStyle = color; g.beginPath(); g.ellipse(x,y,rx,ry,angle,0,Math.PI*2); g.fill();
    }
    const grad = g.createLinearGradient(25,20,64,87);
    motif.colors.forEach((c,i) => grad.addColorStop(i*.5,c));
    // Pad-printed outline, translucent lower lip and a softbox reflection on the dome.
    g.save(); g.shadowColor = '#724c5047'; g.shadowBlur = 3; g.shadowOffsetY = 3;
    path(motif.path,grad,motif.edge,2.8); g.restore();
    g.save(); g.clip(new Path2D(motif.path)); g.translate(-2,-4);
    path(motif.path,null,'#fff7d970',3); g.restore();
    if (id === 0) {
      path('M47 26 Q57 21 55 17',null,'#eeffcd',3);
      oval(71,73,5,2.5,'#469f8c55'); oval(23,72,3,1.6,'#469f8c55');
    } else if (id === 1) {
      path('M46 33 Q34 32 29 24 Q40 23 47 27 Q40 20 44 15 Q52 17 55 25 Q62 16 72 18 Q68 27 60 30 Q70 28 75 35 Q64 39 55 36 Q52 44 47 45 Q44 40 46 33Z','#85c68c','#568565',2);
      [[27,46],[32,65],[47,76],[60,78],[74,59],[68,45]].forEach(([x,y])=>oval(x,y,1.4,2.4,'#ffe9a0',.35));
    } else if (id === 2) {
      oval(27,29,6,5,'#e88e61',-.4); oval(75,28,6,5,'#e88e61',.35);
      oval(50,60,13,9,'#ffe1a6');
    } else if (id === 3) {
      path('M27 18 L61 16 L74 23 L37 27 L26 24Z','#a5d9ef',motif.edge,1.6);
      path('M22 40 L37 47 L79 39 L72 31 L35 37 L27 29Z','#b3def1',motif.edge,1.6);
      path('M23 42 L36 48 L37 86 L23 79Z','#acd0e7');
      path('M38 78 L78 70 L78 81 L39 87Z','#8abce2');
    } else if (id === 4) {
      path('M25 32 C27 20 71 20 75 30 C79 41 23 44 25 32Z','#e7c9ff',motif.edge,1.7);
      path('M24 42 L20 61 M77 44 L82 61',null,'#e8c4ff',3);
      oval(53,27,7,4,'#d18cba'); oval(50,26,2.7,1.4,'#ffe3f2');
    } else if (id === 5) {
      path('M24 61 Q31 71 40 76',null,'#ffb0ce',2.5);
    } else if (id === 6 || id === 8) {
      if (id === 6) path('M48 31 Q45 15 61 13 Q68 24 51 30 Q60 25 68 29', '#8dbb71','#648660',2);
      else path('M39 28 L44 21 L50 25 L57 19 L60 27 L67 28 L58 34 L47 35Z','#797ba9',motif.edge,1.8);
      [[26,68],[31,72],[72,71]].forEach(([x,y])=>oval(x,y,1.2,1,'#fff6d8'));
    } else if (id === 7) {
      path('M21 33 L37 42 L82 30 M37 42 L34 78',null,'#e1fcff',2.8);
      oval(73,45,3,4,'#ccf6ff'); oval(67,72,4,2,'#c7f5ff');
    }
    const [x,y,s] = motif.face;
    g.save(); g.translate(x,y); g.scale(s,s);
    for (const side of [-1,1]) {
      oval(17*side,5,5,2.9,'#ee8397cf',side*.13);
      oval(10.5*side,-1,2.7,3.5,ink);
      oval(10.5*side-.6,-2.1,.85,.95,'#fffdf4');
    }
    if (id === 2) {
      path('M-3 3 Q0 1 3 3 Q3 5 0 6 Q-3 5 -3 3Z',ink);
      path('M0 6 Q-2 10 -5 7 M0 6 Q2 10 5 7',null,ink,1.6);
    } else path('M-3 4 Q0 9 4 3',null,ink,2.05);
    g.restore();
    const shines = [[32,39],[28,41],[35,36],[45,22],[39,28],[29,31],[31,41],[39,30],[30,40]];
    const [hx,hy] = shines[id]; oval(hx,hy,6.2,3.1,'#fffff4d9',-.46); oval(hx-7,hy+6,2,1.7,'#fffaf4c0');
    return canvas.toDataURL();
  }
  return motifs.map((m,i) => ({name:m.name, tint:m.colors[0], color:m.colors[1], image:draw(m,i)}));
})();
