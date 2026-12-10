// 11/24 사용자: 배를 타고 다른 꾸며진 섬에 놀러 가요. 섬마다 꾸민 모습은 여기서 만들어요(저장 안 함, 구경만).
// 묶음(8×5칸) 여러 개를 길 양옆에 놓는 방식. 안 맞는 물건은 decor 쪽 검사에서 빠져요.
(function () {
  const V = {
    field: (a) => (p, x, y) => { for (let c = 0; c < 8; c++) for (let r = 0; r < 4; r++) p(a[(r + (c >> 2)) % a.length], x + c, y + r); for (let c = 0; c < 8; c++) if (c !== 3 && c !== 4) p('04-1', x + c, y + 4); p('08-7', x + 3, y + 4); },
    orchard: (a) => (p, x, y) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 2; r++) p(a[(c + r) % a.length], x + c * 2 + (r ? 1 : 0), y + 1 + r * 2); p('08-3', x + 1, y + 4); p('08-3', x + 5, y + 4); p('03-12', x + 3, y + 4); p('09-14', x + 7, y + 4); },
    farm: (a) => (p, x, y) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { p('05-8', x + 1 + c, y + 1 + r); p(a[r % a.length], x + 1 + c, y + 1 + r); } for (let c = 0; c < 8; c++) p('04-3', x + c, y); p('09-10', x + 7, y + 3); p('09-11', x, y + 2); p('09-12', x + 7, y + 1); p('09-14', x, y + 4); p('08-2', x + 2, y + 4); p('07-14', x + 5, y + 4); },
    water: (t) => (p, x, y) => { p('07-8', x + 2, y + 2); p('07-12', x + 5, y + 2); p('07-13', x + 1, y + 2); for (const [c, r, i] of [[0, 1, 0], [7, 1, 1], [6, 0, 0]]) p(t[i % t.length], x + c, y + r); p('06-1', x + 2, y + 4); p('08-10', x, y + 3); p('03-4', x + 7, y + 3); p('03-11', x + 6, y + 3); p('03-10', x + 1, y + 4); p('07-2', x + 5, y + 4); },
    picnic: (t) => (p, x, y) => { p('06-3', x + 2, y + 2); p('06-3', x + 5, y + 3); p('06-5', x + 4, y + 1); p('08-3', x + 1, y + 3); p(t[0], x, y + 1); p(t[1 % t.length], x + 7, y + 1); p('08-12', x + 7, y + 3); p('03-1', x + 1, y + 1); p('03-12', x + 3, y + 4); p('03-1', x + 6, y + 1); p('08-5', x, y + 4); },
    fountain: (f) => (p, x, y) => { for (let c = 1; c < 7; c++) for (let r = 0; r < 5; r++) p('05-6', x + c, y + r); p('07-8', x + 3, y + 2); p('06-1', x + 1, y + 4); p('06-1', x + 5, y + 4); for (const c of [0, 7]) for (let r = 0; r < 5; r++) p(f[r % f.length], x + c, y + r); p('07-1', x + 1, y); p('07-1', x + 6, y); },
    camp: (t) => (p, x, y) => { p('06-9', x, y + 1); p('06-9', x + 5, y + 1); p('06-7', x + 3, y + 3); p('06-8', x + 2, y + 3); p('06-8', x + 4, y + 3); p('08-9', x, y + 3); p('07-4', x + 1, y + 4); p('07-4', x + 6, y + 3); p(t[0], x + 3, y); p(t[1 % t.length], x + 7, y + 4); p('08-10', x, y + 4); p('07-3', x + 3, y + 1); },
    gazebo: (f) => (p, x, y) => { p('06-10', x + 2, y + 2); for (let c = 0; c < 8; c++) if (c < 2 || c > 5) { p(f[c % f.length], x + c, y + 3); p(f[(c + 1) % f.length], x + c, y + 1); } p('04-12', x + 3, y + 4); p('05-5', x + 3, y + 3); p('05-5', x + 4, y + 3); p('07-5', x, y + 4); p('07-5', x + 7, y + 4); p('08-1', x + 6, y + 4); },
    hammock: (t) => (p, x, y) => { p('06-6', x + 3, y + 2); p(t[0], x + 2, y + 1); p(t[1 % t.length], x + 5, y + 1); p('06-4', x + 5, y + 4); p('06-12', x + 2, y + 4); p('08-11', x + 1, y + 3); p('07-6', x + 7, y + 3); p('03-11', x, y + 2); p('08-12', x + 7, y + 1); },
    lanterns: (t) => (p, x, y) => { for (let c = 0; c < 8; c += 2) { p('07-15', x + c, y + 1); p(c % 4 ? '03-10' : '03-11', x + c + 1, y + 1); p('07-4', x + c, y + 4); p('08-10', x + c + 1, y + 4); } p('06-11', x + 2, y + 3); p('06-11', x + 5, y + 3); p('06-7', x + 3, y + 2); for (let c = 0; c < 8; c++) p('05-9', x + c, y + 3); p(t[0], x, y); p(t[1 % t.length], x + 7, y); },
    beach: () => (p, x, y) => { p('10-3', x + 1, y + 1); p('10-2', x + 3, y + 2); p('10-1', x + 5, y + 1); p('10-5', x + 6, y + 2); p('10-6', x + 2, y + 4); p('10-8', x + 4, y + 3); p('10-4', x + 6, y + 4); p('10-1', x, y + 3); }
  };
  const HOLD = (s) => s.split(' ');
  const ISLES = [
    { id: 'berry', name: '딸기 농장섬', host: '다람쥐', say: ['“어서 와요~! 멀리서 오셨죠?\n딸기 향 나죠, 킁킁!”', '“저 사과나무는 제가 심었어요!\n도토리 다음으로 소중해요~”', '“소장님 섬도 예쁘다고 소문났어요!\n저도 꼭 놀러 갈래요~”'],
      path: '05-4', edge: HOLD('03-7 03-1 03-12'), lamp: '07-2', trees: HOLD('02-1 02-3 01-1 02-2 01-6'), blocks: [V.farm(HOLD('09-1 09-6 03-7')), V.orchard(HOLD('02-1 02-3')), V.field(HOLD('03-7 03-1')), V.water(HOLD('01-1 02-4')), V.farm(HOLD('09-7 09-4 09-5')), V.picnic(HOLD('02-2 02-5')), V.orchard(HOLD('02-4 02-5')), V.field(HOLD('03-8 03-9')), V.hammock(HOLD('01-1 02-1')), V.orchard(HOLD('02-2 02-10')), V.beach()] },
    { id: 'blossom', name: '벚꽃 산책섬', host: '판다', say: ['“안녕하세요, 소장님…!\n꽃잎이 하늘하늘 떨어지죠~”', '“분수 옆 벤치가 제일 좋아요.\n가만히 앉아 보세요, 네?”', '“오늘 와 주셔서 기뻐요!\n또 오실 거죠…? 헤헤”'],
      path: '05-10', edge: HOLD('03-2 03-3 03-10'), lamp: '07-1', trees: HOLD('01-3 01-4 01-5 01-3 01-9'), blocks: [V.water(HOLD('01-3 01-9')), V.fountain(HOLD('03-5 03-4')), V.gazebo(HOLD('03-4 03-5')), V.field(HOLD('03-2 03-3')), V.picnic(HOLD('01-3 01-4')), V.orchard(HOLD('01-3 01-5')), V.gazebo(HOLD('03-3 03-2')), V.water(HOLD('01-4 01-3')), V.field(HOLD('03-10 03-2')), V.hammock(HOLD('01-3 01-5')), V.beach()] },
    { id: 'lantern', name: '등불 캠핑섬', host: '여우', say: ['“왔구나, 소장님! 여긴 밤에\n불빛이 정말 예쁘답니다~”', '“모닥불 옆에서 이야기 나눠요.\n따끈따끈하죠? 후후”', '“낙엽 밟는 소리 들리세요?\n바스락바스락~!”'],
      path: '05-9', edge: HOLD('03-11 03-12 07-4'), lamp: '07-15', trees: HOLD('01-7 01-8 01-10 01-7 01-6'), blocks: [V.camp(HOLD('01-7 01-10')), V.lanterns(HOLD('01-8 01-7')), V.hammock(HOLD('01-7 01-8')), V.water(HOLD('01-10 01-7')), V.camp(HOLD('01-8 01-10')), V.orchard(HOLD('01-7 01-8')), V.lanterns(HOLD('01-10 01-6')), V.camp(HOLD('01-7 01-6')), V.picnic(HOLD('01-8 01-7')), V.gazebo(HOLD('03-11 03-4')), V.beach()] }
  ];
  // 놓을 물건 줄을 차례대로: 길 → 묶음 → 길가 → 바닷가 나무
  function plan(isle) {
    const L = [], p = (id, c, r) => L.push([id, c, r, 0]), path = isle.path;
    for (let r = 6; r <= 26; r++) for (const c of [10, 11]) p(path, c, r);
    for (const r of [10, 16, 22]) for (let c = -9; c <= 28; c++) if (c < 10 || c > 11) p(path, c, r);
    for (let c = 6; c < 10; c++) p(path, c, 6);
    const spots = []; for (const y of [17, 11, 23, -2, -8, 3]) for (const x of [1, 13, -8, 22]) spots.push([x, y]);
    spots.filter(([x, y]) => !(y === 3 && x > -5 && x < 22) && !(y === 23 && (x < 0 || x > 20))).forEach(([x, y], i) => isle.blocks[i % isle.blocks.length](p, x, y));
    for (let r = 7; r <= 25; r++) if (![10, 16, 22].includes(r)) for (const c of [9, 12]) p(r % 4 === 0 ? isle.lamp : isle.edge[(r + c) % isle.edge.length], c, r);
    for (const r of [10, 16, 22]) for (let c = -8; c <= 27; c += 6) p(isle.lamp, c, r - 1);
    for (let r = -12; r <= 31; r++) for (let c = -12; c <= 31; c++) if ((Math.imul(c + 40, 73856093) ^ Math.imul(r + 40, 19349663)) >>> 3 & 1 && (c + r * 2) % 5 === 0) p(isle.trees[((c * 7 + r * 3) % 5 + 5) % 5], c, r);
    for (let r = -12; r <= 31; r++) for (let c = -12; c <= 31; c++) if (((Math.imul(c + 11, 83492791) ^ Math.imul(r + 71, 29349667)) >>> 5) % 9 === 0) p(isle.edge[((c + r) % 3 + 3) % 3], c, r);
    return L;
  }
  window.SlimeIsles = { list: ISLES, get: (id) => ISLES.find((q) => q.id === id), plan, FARE: 500 };
})();
