(() => {
  const pieces = {
  "hanging_vine": {
    "name": "은빛 화분에 심은 행잉 포토스",
    "img": "art/sky-room/hanging_vine.webp",
    "x": 29.8565,
    "y": 96.4593,
    "w": 37.6651,
    "stored": false,
    "layer": "wall",
    "turnable": false,
    "zone": [
      8,
      2,
      376,
      122
    ],
    "footprint": [
      24,
      3,
      36,
      11
    ]
  },
  "window": {
    "name": "구름이 보이는 진주 테두리 원형 창",
    "img": "art/sky-room/window.webp",
    "x": 75.4833,
    "y": 110.5455,
    "w": 92.1722,
    "stored": false,
    "layer": "wall",
    "turnable": false,
    "zone": [
      8,
      2,
      376,
      122
    ],
    "inWall": true
  },
  "wave_shelf": {
    "name": "물결 선반과 투명 구슬",
    "img": "art/sky-room/wave_shelf.webp",
    "x": 198.1244,
    "y": 70.7368,
    "w": 124.9378,
    "stored": false,
    "layer": "wall",
    "turnable": false,
    "zone": [
      8,
      2,
      376,
      103
    ]
  },
  "bench": {
    "name": "별과 하트 쿠션을 둔 하늘색 벤치",
    "img": "art/sky-room/bench.webp",
    "x": 68.4402,
    "y": 169.9522,
    "w": 116.0574,
    "stored": false,
    "depth": 0.22,
    "turnable": false,
    "seat": [
      0.58,
      0.56
    ],
    "facing": "down"
  },
  "wardrobe": {
    "name": "펄 블루 양문 옷장",
    "img": "art/sky-room/wardrobe.webp",
    "x": 345.8756,
    "y": 163.2153,
    "w": 57.2632,
    "stored": false,
    "depth": 0.12,
    "turnable": true
  },
  "media": {
    "name": "스테레오를 올린 CD 진열장",
    "img": "art/sky-room/media.webp",
    "x": 291.9809,
    "y": 163.2153,
    "w": 52.9761,
    "stored": false,
    "depth": 0.13,
    "turnable": true
  },
  "desk_computer": {
    "name": "파란 이퀄라이저 CRT와 키보드",
    "img": "art/sky-room/desk_computer.webp",
    "x": 201.3397,
    "y": 131.9809,
    "w": 69.512,
    "stored": false,
    "layer": "surface",
    "surfaceOf": "desk",
    "turnable": false
  },
  "desk": {
    "name": "진주빛 서랍 컴퓨터 책상",
    "img": "art/sky-room/desk.webp",
    "x": 199.1962,
    "y": 166.89,
    "w": 135.6555,
    "stored": false,
    "depth": 0.14,
    "turnable": false,
    "surface": [
      165.0526,
      117.5885,
      240.0766,
      133.8182
    ]
  },
  "chair": {
    "name": "하늘색 쿠션 회전의자",
    "img": "art/sky-room/chair.webp",
    "x": 199.1962,
    "y": 185.8756,
    "w": 43.7895,
    "stored": false,
    "depth": 0.18,
    "seat": [
      0.5,
      0.46
    ],
    "facing": "up",
    "turnable": true,
    "deskChair": true,
    "views": {
      "up": "art/sky-room/chair.webp",
      "right": "art/sky-room/chair-right.webp",
      "down": "art/sky-room/chair-down.webp",
      "left": "art/sky-room/chair-left.webp"
    },
    "seatAnchors": {
      "left": [
        0.4,
        0.66
      ],
      "right": [
        0.6,
        0.66
      ]
    },
    "backEdge": [
      [
        0.01,
        0.29
      ],
      [
        0.02,
        0.18
      ],
      [
        0.09,
        0.1
      ],
      [
        0.18,
        0.047
      ],
      [
        0.31,
        0.014
      ],
      [
        0.49,
        0
      ],
      [
        0.65,
        0.014
      ],
      [
        0.81,
        0.053
      ],
      [
        0.92,
        0.11
      ],
      [
        0.98,
        0.2
      ],
      [
        1,
        0.29
      ],
      [
        0.96,
        0.39
      ],
      [
        0.86,
        0.46
      ],
      [
        0.72,
        0.52
      ],
      [
        0.57,
        0.55
      ],
      [
        0.55,
        0.58
      ],
      [
        0.44,
        0.58
      ],
      [
        0.41,
        0.55
      ],
      [
        0.26,
        0.52
      ],
      [
        0.13,
        0.46
      ],
      [
        0.05,
        0.39
      ],
      [
        0.01,
        0.32
      ]
    ]
  },
  "pearl-compact": {
    "name": "진주 조개 향수 화장대",
    "product": "aqua/sky-room-pearl-compact",
    "img": "art/sky-room/pearl-compact.webp",
    "x": 130.5,
    "y": 364,
    "w": 46.5,
    "depth": 0.22,
    "stored": false,
    "turnable": true,
    "newDefaultDecoration": true,
    "densityAddition": true
  },
  "crystal-synth": {
    "name": "스카이블루 미니 신시사이저",
    "product": "aqua/sky-room-crystal-synth",
    "img": "art/sky-room/crystal-synth.webp",
    "x": 292,
    "y": 369,
    "w": 69,
    "depth": 0.24,
    "stored": false,
    "turnable": true,
    "newDefaultDecoration": true,
    "densityAddition": true
  },
  "bed": {
    "img": "art/sky-room/bed.webp",
    "name": "구름 자수 하늘 체크 침대",
    "x": 55.2727,
    "y": 349.3971,
    "w": 87.2727,
    "depth": 0.53
  },
  "nightstand": {
    "img": "art/sky-room/nightstand.webp",
    "name": "턴테이블과 꽃병 구름 협탁",
    "x": 128.3062,
    "y": 284.1722,
    "w": 60.0191,
    "depth": 0.19
  },
  "sofa": {
    "img": "art/sky-room/sofa.webp",
    "name": "물결 자수 하늘 소파",
    "x": 269.6268,
    "y": 256.0,
    "w": 145.4545,
    "depth": 0.19,
    "seat": [
      0.52,
      0.8
    ],
    "facing": "down",
    "seatRange": [
      0.22,
      0.79
    ]
  },
  "lamp": {
    "img": "art/sky-room/lamp.webp",
    "name": "빛방울 스탠드",
    "x": 344.0383,
    "y": 243.445,
    "w": 32.7656,
    "depth": 0.1
  },
  "tea": {
    "img": "art/sky-room/tea.webp",
    "name": "투명 물결 CD 플레이어 테이블",
    "x": 245.4354,
    "y": 307.445,
    "w": 101.9713,
    "depth": 0.19
  },
  "loungechair": {
    "img": "art/sky-room/loungechair.webp",
    "name": "하늘 체크 크롬 라운지 의자",
    "x": 334.6986,
    "y": 312.6507,
    "w": 61.244,
    "depth": 0.19,
    "seat": [
      0.4879,
      0.7049
    ],
    "facing": "left",
    "turnable": true,
    "frontOverlay": "art/sky-room/loungechair-front.webp"
  },
  "rug": {
    "img": "art/sky-room/rug.webp",
    "name": "구름 니트 타원 러그",
    "x": 272.2297,
    "y": 338.067,
    "w": 200.8804,
    "layer": "rug",
    "turnable": true
  }
};
  window.SkyRoom = {
    edition:'sky-room-v1',
    create(previous) {
      const items = {};
      for (const [id, old] of Object.entries(previous.items)) {
        items[id] = {...old, stored:true, newDefaultDecoration:false};
      }
      for (const [id, piece] of Object.entries(pieces)) {
        items[id] = {product:previous.items[id]?.product || 'aqua/sky-room-' + id,
          turnable:!piece.surface && !piece.surfaceOf && piece.layer !== 'wall',
          stored:false, ...piece};
      }
      return {...previous, edition:this.edition, items, room:'art/sky-room/room.webp', geo:{"floor": {"left": 8, "top": 147, "width": 368, "height": 228}, "frontWall": 146, "rugTop": 145, "spawn": [191, 351], "sofa": "sofa"}};
    }
  };
})();
