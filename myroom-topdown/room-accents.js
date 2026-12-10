window.RoomAccents = {
  "pink": {
    "embroidery_stand": {
      "product": "pink/winter-embroidery-stand",
      "name": "겨울새와 딸기 자수틀",
      "img": "art/pink-density/embroidery_stand.webp",
      "x": 33.0,
      "y": 363.0,
      "w": 35.0,
      "depth": 0.16,
      "turnable": true,
      "stored": false,
      "newDefaultDecoration": true,
      "densityAddition": true
    }
  },
  "cozy": {
    "winter_woodbox": {
      "name": "세이지 담요와 장갑이 놓인 호두나무 장작장",
      "img": "art/cozy-density/winter_woodbox.webp",
      "product": "cozy/winter-woodbox",
      "x": 46.0,
      "y": 243.0,
      "w": 63.0,
      "depth": 0.24,
      "stored": false,
      "turnable": true,
      "newDefaultDecoration": true,
      "densityAddition": true
    }
  }
};

// Bottom-center anchors in the same 384-unit world as the approved room art.
// Each addition is its own inventory piece, including its displayed accessories.
(() => {
  const accents = {
    pink: ['strawberry-slippers', '딸기 자수 실내화 한 켤레', 217, 162, 25, .24, 'prop'],
    classic: ['magazine-rack', '90년대 PC 잡지꽂이', 108, 275, 34, .25, 'storage'],
    aqua: ['cd-boombox', '하늘빛 CD 플레이어 수납장', 146, 201, 34, .22, 'storage'],
    aero: ['water-garden', '물빛 유리 수경 정원', 313, 362, 63, .29, 'prop'],
    cozy: ['winter-boot-bench', '털부츠와 벙어리장갑 정리대', 114, 371, 61, .25, 'storage'],
  };
  for (const [room, [id, name, x, y, w, depth, category]] of Object.entries(accents)) {
    const items = window.RoomAccents[room] ||= {};
    items[id] = {
      name, product: room + '/' + id, img: 'art/home-detail/' + id + '.webp',
      x, y, w, depth, category, stored: false, turnable: true,
      newDefaultDecoration: true, densityAddition: true,
    };
  }
})();
