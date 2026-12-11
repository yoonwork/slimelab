// 12/10 사용자 핀 참고('모양 이렇게 픽셀로, 움직이기도'): 굵은 도트(한 칸 = 액정 4×4) 말랑 슬라임.
// 옛 고운 그림(sprites.js)의 펫 칸을 덮어써요. 숨 쉬듯 '@1 납작·@2 통통' 칸도 만들어요.
(function () {
  const SPR = window.JELLYPET_SPR; if (!SPR) return;
  const S = 4;                                            // 한 칸 크기(액정 4×4)
  const key = (x, y) => x + ',' + y;
  // 몸: 아래는 평평, 옆은 둥근 떡(슈퍼타원), 위 오른쪽에 슬라임 뾰족이
  function body(a, h) {
    const on = new Set(), A = Math.round(a), tops = {};
    for (let x = -A; x <= A; x++) {
      const t = Math.max(1, Math.round(h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / (a + .5), 2.6)), 1 / 2.6)));
      tops[x] = t; const y0 = Math.abs(x) === A ? 1 : 0;   // 아래 모서리 둥글게
      for (let y = y0; y < t; y++) on.add(key(x, y));
    }
    const nx = Math.max(1, Math.round(a * .3)); on.add(key(nx, tops[nx])); on.add(key(nx + 1, tops[nx + 1] || tops[nx]));   // 뾰족이
    return { on, A, top: tops[0] };
  }
  function grid(b) {                                      // 바깥 선만 남기기
    const out = new Set();
    for (const k of b.on) { const [x, y] = k.split(',').map(Number); if (!b.on.has(key(x + 1, y)) || !b.on.has(key(x - 1, y)) || !b.on.has(key(x, y + 1)) || !b.on.has(key(x, y - 1))) out.add(k); }
    return out;
  }
  function face(px, b, h, a, kind, eat) {
    const ey = Math.round(h * .55), ex = Math.max(2, Math.round(a * .42)), my = Math.max(2, ey - 3);
    const eye = (s, x) => {
      if (s === 'dot') px(x, ey);
      else if (s === 'happy') { px(x - 1, ey); px(x, ey + 1); px(x + 1, ey); }
      else if (s === 'shut') { px(x - 1, ey); px(x, ey); px(x + 1, ey); }
      else if (s === 'x') { px(x - 1, ey + 1); px(x + 1, ey + 1); px(x, ey); px(x - 1, ey - 1); px(x + 1, ey - 1); }
      else if (s === 'sad') { px(x, ey); px(x + (x < 0 ? -1 : 1), ey + 1); }
    };
    const mouth = s => {
      if (s === 'o') { px(-1, my); px(1, my); px(0, my + 1); px(0, my - 1); }
      else if (s === 'O') { for (const [x, y] of [[0, my + 2], [-1, my + 1], [1, my + 1], [-1, my], [1, my], [0, my - 1]]) px(x, y); }
      else if (s === 'v') { px(-2, my + 1); px(-1, my); px(0, my); px(1, my); px(2, my + 1); }   // 이어진 미소(점 두 개가 눈처럼 보이지 않게)
      else if (s === '.') px(0, my);
      else if (s === '~') { px(-1, my); px(0, my + 1); px(1, my); }
      else if (s === '-') { px(-1, my); px(0, my); px(1, my); }
    };
    const E = { base: 'dot', happy: 'happy', hungry: 'sad', sleepy: 'shut', dirty: 'dot', sick: 'sad', sleep: 'shut', eat: 'happy', play: 'happy' }[kind] || 'dot';
    const M = { base: 'v', happy: 'v', hungry: 'O', sleepy: '.', dirty: '~', sick: '~', sleep: '.', eat: eat ? 'O' : '-', play: 'v' }[kind] || 'o';
    const ex2 = E === 'happy' || E === 'x' ? Math.max(2, ex - 1) : ex; mouth(M);   // 12/10 사용자 규칙: 슬라임엔 눈을 그리지 않아요(표정은 몸 모양·입·둘레 기호로)
    if (kind === 'hungry') { px(2, my - 2); px(2, my - 3); }                       // 침
  }
  // 둘레 장식(펫 바깥): 반짝·냄새·z·땀
  function deco(px, b, h, a, kind) {
    const A = b.A, T = b.top;
    if (kind === 'happy' || kind === 'play') { const x = -A - 2, y = T + 1; px(x, y); px(x - 1, y); px(x + 1, y); px(x, y + 1); px(x, y - 1); }
    if (kind === 'sleep') { const x = A - 2, y = T; for (const [dx, dy] of [[0, 3], [1, 3], [2, 3], [3, 3], [2, 2], [1, 1], [0, 0], [1, 0], [2, 0], [3, 0]]) px(x + dx, y + dy); }
    if (kind === 'dirty') { for (const x of [-A + 1, A - 1]) for (const [dx, dy] of [[0, 0], [1, 1], [0, 2], [1, 3]]) px(x + dx, T + 1 + dy); }
    if (kind === 'sick' || kind === 'sleepy') { const x = -A - 1, y = T - 1; px(x, y + 2); px(x, y + 1); px(x - 1, y); px(x + 1, y); px(x, y - 1); }
  }
  function make(a, h, kind, opt = {}) {
    const b = body(a, h), cells = grid(b);
    const add = (x, y) => cells.add(key(Math.round(x), Math.round(y)));
    const inside = (x, y) => b.on.has(key(x, y)) && !grid(b).has(key(x, y));
    const fx = (x, y) => { if (inside(Math.round(x), Math.round(y))) add(x, y); };
    face(fx, b, h, a, kind, opt.eat); deco(add, b, h, a, kind);
    return cells;
  }
  function toRows(cells, pad) {                            // 가운데 맞춤 + 바닥 0 → 글자 줄(×S)
    let x0 = 1e9, x1 = -1e9, y1 = 0;
    for (const k of cells) { const [x, y] = k.split(',').map(Number); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    const M = Math.max(-x0, x1, pad || 0), W = 2 * M + 1, H = y1 + 1, rows = [];
    for (let r = H - 1; r >= 0; r--) { let s = ''; for (let x = -M; x <= M; x++) s += cells.has(key(x, r)) ? '#' : '.'; const big = s.replace(/./g, c => c.repeat(S)); for (let k = 0; k < S; k++) rows.push(big); }
    return rows;
  }
  const STAGE = { baby: [6, 8], child: [7.5, 10], adult: [9, 11] };
  const FR = [[1, 1], [1.12, .84], [.93, 1.1]];         // 보통·납작·통통
  const put = (name, a, h, kind, opt) => FR.forEach(([sa, sh], i) => { const rows = toRows(make(a * sa, Math.round(h * sh), kind, opt), Math.round(a + 4)); SPR[i ? name + '@' + i : name] = rows; });
  for (const st of ['baby', 'child', 'adult']) put(st, ...STAGE[st], 'base');
  // 아기 기분 그림(옛 이름 그대로)
  for (const k of ['happy', 'hungry', 'sleepy', 'dirty', 'sick', 'sleep', 'play']) put(k, ...STAGE.baby, k);
  put('eat', ...STAGE.baby, 'eat', { eat: 1 });
  put('sleep_child', ...STAGE.child, 'sleep'); put('sleep_adult', ...STAGE.adult, 'sleep');   // 어린이·어른도 잘 땐 눈 감고 z
  // 알: 굵은 도트 달걀 + 점박이
  { const c = new Set(), A = 4.6, B = 5.8;
    for (let y = 0; y <= 11; y++) for (let x = -5; x <= 5; x++) { const yy = y - 5.4, bb = yy > 0 ? B * .92 : B; if ((x * x) / (A * A) + (yy * yy) / (bb * bb) <= 1) c.add(key(x, y)); }
    const o = grid({ on: c }); for (const [x, y] of [[-2, 8], [2, 3], [1, 7]]) o.add(key(x, y));   // 점박이는 흩어진 한 칸씩(얼굴처럼 안 보이게)
    SPR.egg = toRows(o, 6); }
  // 메뉴 아이콘도 굵은 도트(큰 것 ×3, 위 알림용 작은 것 ×2)
  { const up = (rows, k) => { const o = []; for (const r of rows) { const b = r.replace(/./g, c => c.repeat(k)); for (let i = 0; i < k; i++) o.push(b); } return o; };
    const IC = {
      food: ['..####..', '.#.#.##.', '########', '#......#', '.#....#.', '..####..'],
      play: ['..####..', '.#..#.#.', '#..#...#', '####...#', '#...####', '#...#..#', '.#.#..#.', '..####..'],
      bath: ['...##...', '..#..#..', '.#....#.', '#......#', '#.#....#', '#..#...#', '.#....#.', '..####..'],
      sleep: ['..####..', '.##.....', '##....#.', '##...###', '##....#.', '.##.....', '..####..'],
      med: ['..####..', '########', '#..##..#', '#.####.#', '#..##..#', '########'],
      clean: ['.......#', '......#.', '.....#..', '..###...', '.####...', '#####...', '#.#.#...'],
      heart: ['.##..##.', '########', '########', '.######.', '..####..', '...##...'],
      light: ['..####..', '.#....#.', '.#....#.', '..#..#..', '..####..', '..####..'],
      // 12/10 새 놀이(지피티와 상의): 추억 별·음표·젤리 방울·타이밍 막대·돌아가기
      star: ['...##...', '...##...', '########', '.######.', '..####..', '.##..##.', '##....##'],
      note: ['...####', '...#..#', '...#..#', '...#..#', '.###.##', '####.##', '.##....'],
      drop: ['...#....', '...#....', '..###...', '.#####..', '.#####..', '#######.', '.#####..', '..###...'],
      timing: ['.....#..', '########', '#....#.#', '#....#.#', '########', '.....#..'],
      back: ['..#.....', '.##.....', '#######.', '.##....#', '..#....#', '.......#', '..#####.'] };
    for (const k in IC) { SPR['i_' + k] = up(IC[k], 3); SPR['i_' + k + '_m'] = up(IC[k], 2); }
    SPR.heart_full = up(['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'], 2);
    SPR.heart_empty = up(['.##.##.', '#..#..#', '#.....#', '.#...#.', '..#.#..', '...#...'], 2); }
  // 응가: 굵은 도트 + 김 두 칸(번갈아 흔들림)
  { const pile = ['...#...', '..###..', '.#####.', '#######'];
    const steam = [['.#.....', '..#....', '.#..#..', '.....#.', '....#..'], ['..#....', '.#.....', '..#.#..', '....#..', '.....#.']];
    const S2 = 2, oh = SPR.poop.length;
    [0, 1].forEach(i => { const rows = []; for (const r of steam[i].concat(pile)) { const big = r.replace(/./g, ch => ch.repeat(S2)); for (let k = 0; k < S2; k++) rows.push(big); }
      while (rows.length < oh) rows.unshift('.'.repeat(rows[0].length)); SPR[i ? 'poop@1' : 'poop'] = rows; }); }
})();
