'use strict';
const LabRules = (() => {
  const sizes = [12, 6, 8, 8, 8, 6], start = [4, 3, 3, 2, 3, 3];
  const palette = [
    '#ff7595', '#ffcd54', '#45d0ee', '#aa85f3', '#ff9750', '#87d66d', '#ffabd4', '#5ca6ff', '#7ce1bd',
    '#d5b29b', '#f9e4c3', '#7168ab'
  ];
  const strings = {
    ko: {
      title: '주문 제작 미스터리 슬라임',
      cats: ['색', '촉감', '향', '반짝이', '모양', '기분'],
      items: [
        [
          '딸기 분홍', '꿀 노랑', '하늘 파랑', '포도 보라', '귤 주황', '새잎 초록', '벚꽃 분홍',
          '바다 파랑', '민트', '밀크초코', '크림', '밤보라'
        ],
        ['물', '버터', '탱글', '구름', '바삭', '아이싱'],
        ['딸기', '꿀', '레몬', '포도', '바닐라', '초콜릿', '멜론', '라벤더'],
        ['진주', '별가루', '금박', '눈꽃', '유리알', '은빛 조각', '무지개 가루', '꽃잎'],
        ['구름', '동글', '별', '네모', '동물', '꽃', '조개', '물방울'],
        ['방긋', '신남', '졸림', '놀람', '새침', '윙크']
      ],
      bodies: [
        '딸기 구름',   '꿀벌',        '레몬 타르트',   '오로라 젤리',       '무지개 구름', '유니콘',
        '초코 롤',     '복숭아 토끼', '블루베리 큐브', '피스타치오 고양이', '진주별',      '오렌지 곰',
        '체리 젤리',   '멜론 거북이', '슈크림 강아지', '포도송이',          '민트 공룡',   '캐러멜 푸딩',
        '망고 병아리', '물방울 물범', '산딸기 마카롱', '키위 개구리',       '진주조개',    '라벤더 양'
      ],
      guests: ['토끼', '곰', '강아지', '고양이', '햄스터', '양', '물범', '병아리'],
      home: '홈',
      book: '도감',
      bell: '주문 받기',
      free: '자유 실험',
      prev: '이전',
      next: '다음',
      close: '닫기',
      send: '보내기',
      again: '다시',
      lever: '레버 당기기',
      stir: '손잡이 돌리기',
      remove: '빼기',
      empty: '빈칸',
      unknown: '숨은 재료',
      locked: '잠김',
      heart: '하트',
      sound: '소리',
      poke: '슬라임 누르기',
      page: '재료 선반',
      perfect: '완벽한 주문',
      newItem: '새 재료',
      none: '없음',
      reactor: '반응기'
    }
  };
  // Each mould has three recognisable families, with scent and consistency anchors.
  // Tuple order is mould, scent, feel. Array order follows the illustrated collection.
  const anchors = [
    [0, 0, 3], [1, 1, 2], [2, 2, 1], [7, 3, 0], [0, 4, 3], [2, 7, 5], [3, 5, 1], [4, 0, 2],
    [3, 3, 0], [4, 6, 1], [2, 4, 0], [1, 2, 2], [7, 0, 2], [6, 6, 4], [5, 4, 5], [5, 3, 2],
    [3, 6, 4], [6, 1, 2], [1, 4, 1], [7, 4, 0], [5, 0, 5], [4, 2, 0], [6, 4, 0], [0, 7, 5]
  ];
  const flavor = [0, 1, 0, 0, 1, 1, 0, 2], texture = [0, 1, 0, 2, 3, 2];
  function body(r) {
    let best = Infinity, index = 0;
    anchors.forEach(([shape, scent, feel], i) => {
      const distance = (r[4] === shape ? 0 : 20) +
          (r[2] === scent                     ? 0 :
               flavor[r[2]] === flavor[scent] ? 3 :
                                                6) +
          (r[1] === feel                       ? 0 :
               texture[r[1]] === texture[feel] ? 1 :
                                                 2);
      if (distance < best) {
        best = distance;
        index = i;
      }
    });
    return index;
  }
  function counts(hearts) {
    return sizes.map(
        (n, c) => start[c] + Math.min(n - start[c], Math.floor(Math.max(0, hearts) * (n - start[c]) / 25)));
  }
  function order(serial, hearts, seed) {
    let s = (Math.imul(serial + 7, 2654435761) ^ seed) >>> 0;
    const rand = n => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return Math.floor(s / 4294967296 * n);
    };
    const pool = [0, 1, 2, 3, 4, 5], n = counts(hearts), hidden = serial < 4 ? 0 : 1 + rand(2);
    return {
      serial,
      guest: serial === 1 ? 1 : rand(8),
      hints: Array.from(
          {length: 3},
          (_, i) => {
            const c = pool.splice(rand(pool.length), 1)[0];
            return {c, v: rand(n[c]), hidden: i >= 3 - hidden};
          })
    };
  }
  const matches = (r, o) => o.hints.filter(h => r[h.c] === h.v).length;
  const reward = (recipe, order) => order ? Math.max(1, matches(recipe, order)) : 0;
  const ready = r =>
      r.length === 6 && r.every((v, c) => Number.isInteger(v) && v < sizes[c] && v >= (c === 3 ? -1 : 0));
  return {sizes, start, palette, strings, anchors, body, counts, order, matches, reward, ready};
})();
if (typeof module !== 'undefined') module.exports = LabRules;
