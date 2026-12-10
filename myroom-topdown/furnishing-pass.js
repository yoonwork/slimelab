// Theme-specific moveable decorative furniture. Anchors are the bottom centre
// of each sprite, in the same 384-unit space used by the original room art.
(() => {
  window.TOPDOWN.rooms.cozy.room = 'art/cozy-density/room-hd.webp';
  const collections = {
    classic: [
      ['printer', '연속 용지 도트 프린터', 237, 265, 41],
      ['diskettes', '플로피 디스크 보관함', 236, 318, 33],
      ['computer-print', '90년대 컴퓨터 포스터', 239, 44, 34, 'wall'],
      ['cassette', '카세트 오디오', 202, 194, 31],
    ],
    pink: [
      ['sewing', '장미 자수 바구니', 94, 188, 26],
      ['clock', '딸기 진자시계', 38, 36, 18, 'wall'],
      ['postcards', '편지와 엽서 수납장', 146, 338, 26],
      ['slippers', '분홍 리본 슬리퍼', 230, 339, 21],
    ],
    aqua: [
      ['boombox', '투명 아쿠아 라디오', 146, 287, 37],
      ['discs', '조개빛 CD 스탠드', 260, 167, 24],
      ['orbit', '유리 궤도 시계', 44, 45, 23, 'wall'],
      ['headset', '크롬 헤드폰 거치대', 169, 361, 24],
    ],
    aero: [
      ['aquarium', '물빛 구피 어항', 237, 345, 42],
      ['seedlings', '새싹 온실장', 267, 170, 34],
      ['daisy', '데이지 일기예보 벽장식', 86, 97, 15, 'wall'],
      ['watering', '물방울 정원 도구대', 135, 360, 35],
    ],
    cozy: [
      ['tea-cabinet', '겨울 찻잔 수납장', 328, 234, 48],
      ['yarn', '뜨개실 바구니', 62, 354, 37],
      ['winter-print', '눈 덮인 숲 풍경화', 159, 48, 34, 'wall'],
      ['reading-stand', '랜턴과 책 받침대', 343, 366, 34],
    ],
  };
  for (const [theme, pieces] of Object.entries(collections)) {
    const room = window.TOPDOWN.rooms[theme];
    for (const [nameKey, name, x, y, w, layer] of pieces) {
      const id = 'detail-' + nameKey;
      room.items[id] = {
        name, x, y, w,
        ...(layer ? {layer} : {}),
        img: 'art/furnishing-pass/' + theme + '-' + nameKey + '.webp',
        product: theme + '/' + id,
        isNew: true,
        newDefaultDecoration: true,
        art: 'original',
        turnable: false,
      };
    }
  }
})();
