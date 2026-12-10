(() => {
  const pieces = {
  "detail-aquarium": {
    "name": "구피가 헤엄치는 원통 수조장",
    "img": "art/aero-room/detail-aquarium.webp",
    "x": 50.067,
    "y": 192.0,
    "w": 78.0861,
    "stored": false,
    "depth": 0.15,
    "turnable": false
  },
  "radio": {
    "name": "은색 CRT와 물방울 오디오 장식장",
    "img": "art/aero-room/radio.webp",
    "x": 110.8517,
    "y": 194.1435,
    "w": 39.1962,
    "stored": false,
    "depth": 0.13,
    "turnable": true
  },
  "reeds": {
    "name": "길쭉한 잎 유리 화병",
    "img": "art/aero-room/reeds.webp",
    "x": 132.8995,
    "y": 146.6794,
    "w": 26.9474,
    "stored": false,
    "layer": "surface",
    "surfaceOf": "desk",
    "turnable": false,
    "supportSpan": [
      0.44,
      0.6
    ]
  },
  "window": {
    "name": "숲을 바라보는 은빛 블라인드 창",
    "img": "art/aero-room/window.webp",
    "x": 75.7895,
    "y": 139.6364,
    "w": 115.445,
    "stored": false,
    "layer": "wall",
    "turnable": false,
    "zone": [
      8,
      1,
      376,
      145
    ],
    "inWall": true
  },
  "shelf": {
    "name": "물방울 오브제와 덩굴을 올린 공중 유리 선반",
    "img": "art/aero-room/shelf.webp",
    "x": 212.3636,
    "y": 112.689,
    "w": 155.866,
    "stored": false,
    "layer": "wall",
    "turnable": false,
    "zone": [
      8,
      0,
      376,
      134
    ]
  },
  "wardrobe": {
    "name": "스모크글라스 새틴 실버 옷장",
    "img": "art/aero-room/wardrobe.webp",
    "x": 332.4019,
    "y": 192.6124,
    "w": 82.3732,
    "stored": false,
    "depth": 0.15,
    "turnable": true
  },
  "desk_computer": {
    "name": "초원 화면 컴퓨터와 물방울 스피커",
    "img": "art/aero-room/desk_computer.webp",
    "x": 203.6364,
    "y": 158.3158,
    "w": 77.1675,
    "stored": false,
    "layer": "surface",
    "surfaceOf": "desk",
    "turnable": false
  },
  "chair": {
    "name": "새싹 무늬 크림 셸 회전의자",
    "img": "art/aero-room/chair.webp",
    "x": 203.9426,
    "y": 221.7033,
    "w": 58.7943,
    "stored": false,
    "depth": 0.16,
    "seat": [
      0.5,
      0.47
    ],
    "facing": "up",
    "deskChair": true,
    "turnable": true,
    "views": {
      "up": "art/aero-room/chair.webp",
      "right": "art/aero-room/chair-right.webp",
      "down": "art/aero-room/chair-down.webp",
      "left": "art/aero-room/chair-left.webp"
    },
    "seatAnchors": {
      "left": [
        0.4,
        0.67
      ],
      "right": [
        0.6,
        0.67
      ]
    },
    "backEdge": [
      [
        0.0,
        0.04
      ],
      [
        0.03,
        0.005
      ],
      [
        0.11,
        0.0
      ],
      [
        0.17,
        0.015
      ],
      [
        0.27,
        0.08
      ],
      [
        0.35,
        0.05
      ],
      [
        0.47,
        0.035
      ],
      [
        0.6,
        0.035
      ],
      [
        0.72,
        0.058
      ],
      [
        0.8,
        0.088
      ],
      [
        0.9,
        0.022
      ],
      [
        0.96,
        0
      ],
      [
        0.99,
        0.012
      ],
      [
        1,
        0.06
      ],
      [
        0.97,
        0.17
      ],
      [
        0.91,
        0.33
      ],
      [
        0.85,
        0.44
      ],
      [
        0.77,
        0.53
      ],
      [
        0.68,
        0.58
      ],
      [
        0.57,
        0.61
      ],
      [
        0.44,
        0.62
      ],
      [
        0.31,
        0.58
      ],
      [
        0.23,
        0.52
      ],
      [
        0.16,
        0.44
      ],
      [
        0.09,
        0.3
      ],
      [
        0.04,
        0.15
      ]
    ]
  },
  "desk": {
    "name": "곡선 유리 상판의 실버 컴퓨터 책상",
    "img": "art/aero-room/desk.webp",
    "x": 211.7512,
    "y": 197.512,
    "w": 161.378,
    "stored": false,
    "depth": 0.16,
    "turnable": false,
    "surface": [
      128.9187,
      137.799,
      290.2967,
      161.0718
    ]
  },
  "bed": {
    "img": "art/aero-room/bed.webp",
    "name": "은빛 프레임의 데이지 침대",
    "stored": false,
    "x": 53.5885,
    "y": 345.11,
    "w": 83.9043,
    "product": "aero/bed",
    "bedding": [
      0.5,
      0.366
    ],
    "depth": 0.49
  },
  "nightstand": {
    "img": "art/aero-room/nightstand.webp",
    "name": "물방울 램프와 유리 협탁",
    "stored": false,
    "x": 115.1388,
    "y": 280.1914,
    "w": 47.1579,
    "depth": 0.18
  },
  "sofa": {
    "img": "art/aero-room/sofa.webp",
    "name": "아쿠아 글라스 이인 소파",
    "stored": false,
    "x": 278.201,
    "y": 277.7416,
    "w": 127.6938,
    "seat": [
      0.5,
      0.83
    ],
    "seatRange": [
      0.27,
      0.72
    ],
    "facing": "down",
    "depth": 0.17
  },
  "plant": {
    "img": "art/aero-room/plant.webp",
    "name": "물빛 유리병의 잎 화분",
    "stored": false,
    "x": 352.4593,
    "y": 268.8612,
    "w": 40.4211,
    "depth": 0.17
  },
  "rug": {
    "img": "art/aero-room/rug.webp",
    "name": "데이지 잎사귀 러그",
    "stored": false,
    "x": 271.311,
    "y": 335.9234,
    "w": 185.5694,
    "layer": "rug",
    "turnable": true
  },
  "tea": {
    "img": "art/aero-room/tea.webp",
    "name": "태블릿과 커피잔이 놓인 유리 티테이블",
    "stored": false,
    "x": 274.067,
    "y": 327.3493,
    "w": 99.8278,
    "depth": 0.21
  },
  "mat": {
    "img": "art/aero-room/mat.webp",
    "name": "새싹 스트라이프 현관 매트",
    "stored": false,
    "x": 188.1722,
    "y": 360.1148,
    "w": 75.0239,
    "layer": "rug",
    "turnable": true
  },
  "cd_cart": {
    "img": "art/aero-room/cd_cart.webp",
    "name": "민트 유리 CD 카트",
    "stored": false,
    "x": 133.2057,
    "y": 325.2057,
    "w": 52.0574,
    "product": "aero/cd-cart",
    "depth": 0.24,
    "turnable": true,
    "newDefaultDecoration": true,
    "densityAddition": true
  }
};
  window.AeroGlass = {
    edition:'aero-room-v1',
    create(previous) {
      const items = {};
      for (const [id, old] of Object.entries(previous.items)) {
        items[id] = {...old, stored:true, newDefaultDecoration:false};
      }
      for (const [id, piece] of Object.entries(pieces)) {
        items[id] = {product:previous.items[id]?.product || 'aero/aero-room-' + id,
          turnable:!piece.surface && !piece.surfaceOf && piece.layer !== 'wall',
          stored:false, ...piece};
      }
      return {...previous, edition:this.edition, items, room:'art/aero-room/room.webp', geo:{"floor": {"left": 10, "top": 178, "width": 364, "height": 197}, "frontWall": 177, "rugTop": 175, "spawn": [186, 357], "sofa": "sofa"}};
    }
  };
})();
