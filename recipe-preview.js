/* Original 64px recipe portraits. Canvas rectangles keep the shelf pixel-crisp. */
(() => {
  const pigments = ['#ef4561', '#ff963c', '#f5d842', '#56bd79', '#46a7ee', '#6663ce', '#b579e3', '#ffb3c6', '#ffcba4', '#c9b6f0', '#b5ecd4', '#fff1b8', '#bfe3ff']; // index.html의 물감과 같은 순서(7~12 파스텔). 직접 고른 색은 '#rrggbb' 글자로 와요
  const bases = { ocean: '#95eee5', crystal: '#e5f9fb', pink: '#f7d4ed', night: '#d2cdf7' };
  const shapes = {
    star: ['0001000', '0011100', '1111111', '0111110', '0011100', '0110110', '0100010'],
    heart: ['0110110', '1111111', '1111111', '1111111', '0111110', '0011100', '0001000'],
    gem: ['0011100', '0111110', '1111111', '1111111', '0111110', '0011100', '0001000'],
    pearl: ['0011100', '0111110', '1111111', '1111111', '1111111', '0111110', '0011100'],
    moon: ['0001110', '0011100', '0111000', '1110000', '1110001', '0111111', '0011110'],
    flower: ['0011100', '0011100', '1111111', '1111111', '1111111', '0011100', '0011100'],
    bear: ['1100011', '1111111', '0111110', '0011100', '1111111', '0111110', '0110110'],
    bow: ['1100011', '1110111', '1111111', '0111110', '0011100', '0110110', '0100010'],
    cherry: ['0000110', '0001100', '0010100', '0110110', '1111111', '1111111', '0100010'],
    shell: ['0011100', '0111110', '1111111', '1111111', '1111111', '0111110', '0001000'],
    butterfly: ['1100011', '1110111', '1111111', '0111110', '1111111', '1110111', '0100010']
  };
  function rgb(hex) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); }
  function blend(a, b, amount) {
    const first = rgb(a), second = rgb(b);
    return '#' + first.map((c, i) => Math.round(c + (second[i] - c) * amount).toString(16).padStart(2, '0')).join('');
  }
  function charmStyle(id) {
    const label = window.CRAFT_PARTS?.find(part => part.id === id)?.label || id;
    let shape = 'gem';
    for (const [pattern, candidate] of [[/별|star/, 'star'], [/하트|heart/, 'heart'], [/달|moon/, 'moon'], [/곰|토끼|bear/, 'bear'], [/리본|bow/, 'bow'], [/체리|cherr/, 'cherry'], [/꽃|클로버|flower/, 'flower'], [/나비|butterfly/, 'butterfly'], [/조개|shell/, 'shell'], [/진주|스팽글|pearl|glitter/, 'pearl']]) {
      if (pattern.test(label)) { shape = candidate; break; }
    }
    let color = '#b79ee3';
    for (const [pattern, tint] of [[/실버|은빛|크리스탈|crystal/, '#abbcd8'], [/핑크|로즈|마젠타|하트|heart/, '#e778b5'], [/빨강|레드|루비|체리/, '#d94271'], [/노랑|골드|금빛|앰버/, '#e7bc56'], [/초록|라임|그린/, '#71bd88'], [/아쿠아|블루|파랑|사파이어|하늘/, '#6ab7d8'], [/보라|라벤더/, '#ad83cf'], [/진주|크림|pearl/, '#e9dcc9']]) {
      if (pattern.test(label)) { color = tint; break; }
    }
    return { pattern: shapes[shape], color };
  }
  function create(recipe = {}) {
    recipe = recipe && typeof recipe === 'object' ? recipe : {};
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const rect = (x, y, width, height, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, width, height); };
    const colors = Array.isArray(recipe.colors) ? recipe.colors.filter(i => (Number.isInteger(i) && i >= 0 && i < pigments.length) || (typeof i === 'string' && /^#[0-9a-f]{6}$/i.test(i))).map(i => typeof i === 'string' ? i.toLowerCase() : pigments[i]) : [];
    const clear = recipe.finish === 'clear', putty = recipe.material === 'putty';
    const strength = Math.max(10, Math.min(70, Number(recipe.colorStrength) || 35));
    const tones = colors.length ? colors : [bases[recipe.base] || bases.crystal];
    const parts = Array.isArray(recipe.parts) ? recipe.parts.filter(id => typeof id === 'string') : [];

    // Soft stationery backdrop, stepped glass jar and a tiny lavender drop shadow.
    rect(0, 0, 64, 64, '#fff7fc');
    for (let y = 0; y < 64; y += 8) for (let x = 0; x < 64; x += 8) {
      if ((x + y) % 16 === 0) rect(x, y, 8, 8, '#fffafd');
    }
    rect(15, 55, 36, 2, '#edd5e9'); rect(11, 53, 42, 2, '#e4c8e4');
    rect(10, 15, 44, 34, '#916184'); rect(12, 49, 40, 4, '#916184'); rect(15, 53, 34, 1, '#916184');
    rect(12, 17, 40, 31, '#fff6fd'); rect(14, 48, 36, 3, '#fff6fd');

    // The liquid is square inside its jar. Putty has a higher, thicker central fold.
    for (let y = 18; y <= 49; y++) for (let x = 14; x <= 49; x++) {
      const top = putty ? 22 - (x > 22 && x < 42 ? 4 : 0) : 22 + (Math.floor(x / 7) % 2);
      if (y < top || (y > 47 && (x < 16 || x > 47))) continue;
      const tone = tones[Math.min(tones.length - 1, Math.floor((x - 14) / 36 * tones.length))];
      let tint = blend('#fffaff', tone, colors.length ? .3 + strength / 120 : .73);
      if (!clear) tint = blend(tint, '#ffffff', .23);
      if (y > 44) tint = blend(tint, '#b881b6', clear ? .14 : .2);
      if (clear && ((x + 2 * y) % 23 < 2)) tint = blend(tint, '#ffffff', .44);
      rect(x, y, 1, 1, tint);
    }

    // A small, even sample represents the chosen pieces without drawing thousands.
    const count = Math.min(9, parts.length);
    for (let i = 0; i < count; i++) {
      const id = parts[Math.floor(i * parts.length / count)], style = charmStyle(id);
      const x = 16 + (i % 3) * 11 + (i % 2), y = 25 + Math.floor(i / 3) * 8;
      style.pattern.forEach((row, yy) => [...row].forEach((filled, xx) => {
        if (filled !== '1') return;
        const color = yy > 4 ? blend(style.color, '#775477', .24) : style.color;
        rect(x + xx, y + yy, 1, 1, color);
      }));
      rect(x + 2, y + 1, 1, 2, '#fffafd');
      if (i % 3 === 2) rect(x + 4, y + 3, 1, 1, '#fefaff');
    }

    // Pixel reflections sit over the pieces, preserving the filled-glass impression.
    rect(14, 19, 2, 24, '#ffffff'); rect(16, 19, 2, 3, '#ffffff');
    rect(48, 22, 2, 23, clear ? '#fffaff' : '#edd3eb');
    rect(18, 47, 26, 1, clear ? '#f9fbff' : '#e4c5e0');
    if (putty) {
      rect(21, 22, 6, 2, '#fff8ff'); rect(27, 20, 13, 2, '#fff8ff');
      rect(37, 22, 4, 2, '#fff8ff'); rect(24, 39, 14, 1, '#fceafa');
    } else {
      rect(19, 22, 11, 1, '#ffffff'); rect(30, 23, 10, 1, '#ffffff');
    }
    rect(8, 12, 48, 6, '#aa598c'); rect(10, 11, 44, 2, '#aa598c');
    rect(10, 13, 44, 2, '#ffc9e7'); rect(11, 12, 41, 1, '#fff5fc');
    rect(10, 16, 44, 1, '#dc85b5');
    rect(5, 28, 1, 5, '#eab0d8'); rect(3, 30, 5, 1, '#eab0d8');
    rect(58, 41, 1, 3, '#d2bee9'); rect(57, 42, 3, 1, '#d2bee9');
    return canvas.toDataURL('image/png');
  }
  window.RecipePreview = Object.freeze({ create });
})();
