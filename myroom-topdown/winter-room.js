(() => {
  const pieces = {
  "window": {
    "img": "art/pink-winter/window.webp",
    "name": "겨울 벚나무 창문",
    "x": 108.09569,
    "y": 111.46411,
    "w": 128.61244,
    "stored": false,
    "layer": "wall",
    "turnable": false,
    "zone": [
      9,
      2,
      375,
      124
    ]
  },
  "bench": {
    "img": "art/pink-winter/bench.webp",
    "name": "곰돌이 체크 창가 벤치",
    "x": 107.94258,
    "y": 143.311,
    "w": 115.44498,
    "stored": false,
    "seat": [
      0.532,
      0.78
    ],
    "facing": "down",
    "depth": 0.27,
    "turnable": false
  },
  "upper_bookcase": {
    "img": "art/pink-winter/upper_bookcase.webp",
    "name": "원목 랜턴 책장",
    "x": 29.85646,
    "y": 144.84211,
    "w": 37.05263,
    "stored": false,
    "depth": 0.14
  },
  "vanity": {
    "img": "art/pink-winter/vanity.webp",
    "name": "작약꽃 레이스 화장대",
    "x": 205.7799,
    "y": 140.86124,
    "w": 64.30622,
    "stored": false,
    "depth": 0.2
  },
  "upper_night": {
    "img": "art/pink-winter/upper_night.webp",
    "name": "딸기갓 조명 협탁",
    "x": 346.64115,
    "y": 135.04306,
    "w": 37.97129,
    "stored": false,
    "depth": 0.18
  },
  "wall_roseprint": {
    "img": "art/pink-winter/wall_roseprint.webp",
    "name": "딸기 한 알 식물화",
    "x": 190.4689,
    "y": 58.79426,
    "w": 30.00957,
    "stored": false,
    "layer": "wall",
    "turnable": false
  },
  "wall_sprig": {
    "img": "art/pink-winter/wall_sprig.webp",
    "name": "두 송이 딸기 식물화",
    "x": 245.12919,
    "y": 58.79426,
    "w": 29.70335,
    "stored": false,
    "layer": "wall",
    "turnable": false
  },
  "sconce": {
    "img": "art/pink-winter/sconce.webp",
    "name": "황동 꽃잎 벽등",
    "x": 217.72249,
    "y": 41.95215,
    "w": 20.21053,
    "stored": false,
    "layer": "wall",
    "turnable": false
  },
  "frame2": {
    "img": "art/pink-winter/frame2.webp",
    "name": "딸기 자수 액자",
    "x": 295.19617,
    "y": 51.44498,
    "w": 50.2201,
    "stored": false,
    "layer": "wall",
    "turnable": false
  },
  "wall_posy": {
    "img": "art/pink-winter/wall_posy.webp",
    "name": "작은 타원 꽃 액자",
    "x": 332.09569,
    "y": 51.13876,
    "w": 15.00478,
    "stored": false,
    "layer": "wall",
    "turnable": false
  },
  "frame1": {
    "img": "art/pink-winter/frame1.webp",
    "name": "금장 타원 카메오",
    "x": 347.71292,
    "y": 37.05263,
    "w": 16.84211,
    "stored": false,
    "layer": "wall",
    "turnable": false
  },
  "upper_chest": {
    "img": "art/pink-winter/upper_chest.webp",
    "name": "체크 보물함",
    "x": 285.55024,
    "y": 168.72727,
    "w": 39.50239,
    "stored": false,
    "depth": 0.32
  },
  "upper_basket": {
    "img": "art/pink-winter/upper_basket.webp",
    "name": "리본 린넨 바구니",
    "x": 326.58373,
    "y": 172.70813,
    "w": 32.15311,
    "stored": false,
    "depth": 0.28
  },
  "bed": {
    "img": "art/pink-winter/bed.webp",
    "name": "딸기 패치워크 침대",
    "x": 285.70335,
    "y": 161.07177,
    "w": 79.61722,
    "stored": false,
    "depth": 0.43
  },
  "upper_rug": {
    "img": "art/pink-winter/upper_rug.webp",
    "name": "들꽃 레이스 침대 러그",
    "x": 280.3445,
    "y": 177.91388,
    "w": 141.7799,
    "stored": false,
    "layer": "rug",
    "turnable": true
  },
  "lounge_shelf": {
    "name": "랜턴이 있는 오크 책장",
    "img": "art/pink-winter/lounge_shelf.webp",
    "x": 26.947,
    "y": 249.263,
    "w": 24.498,
    "depth": 0.15
  },
  "lounge_lamp": {
    "name": "딸기 주름갓 황동 스탠드",
    "img": "art/pink-winter/lounge_lamp.webp",
    "x": 60.325,
    "y": 247.12,
    "w": 42.871,
    "depth": 0.07,
    "footprint": [
      39.5,
      240,
      51,
      247.12
    ]
  },
  "sofa": {
    "name": "딸기 자수와 레이스 소파",
    "img": "art/pink-winter/sofa.webp",
    "x": 102.737,
    "y": 255.388,
    "w": 116.67,
    "depth": 0.2,
    "seat": [
      0.5,
      0.85
    ],
    "facing": "down"
  },
  "lounge_tea": {
    "name": "두 잔의 차와 책이 놓인 찻상",
    "img": "art/pink-winter/lounge_tea.webp",
    "x": 101.053,
    "y": 298.871,
    "w": 86.967,
    "depth": 0.22
  },
  "lounge_pouf": {
    "name": "딸기우유 체크 푸프",
    "img": "art/pink-winter/lounge_pouf.webp",
    "x": 31.388,
    "y": 282.029,
    "w": 30.316,
    "depth": 0.26,
    "seat": [
      0.5,
      0.64
    ]
  },
  "lounge_cart": {
    "name": "편지와 엽서가 있는 분홍 카트",
    "img": "art/pink-winter/lounge_cart.webp",
    "x": 181.282,
    "y": 233.952,
    "w": 33.072,
    "depth": 0.15
  },
  "flower_pedestal": {
    "name": "들꽃을 꽂은 둥근 협탁",
    "img": "art/pink-winter/flower_pedestal.webp",
    "x": 150.354,
    "y": 205.78,
    "w": 29.397,
    "depth": 0.12
  },
  "strawberry_runner": {
    "name": "딸기 열매 복도 러너",
    "img": "art/pink-winter/strawberry_runner.webp",
    "x": 191.388,
    "y": 332.555,
    "w": 35.522,
    "layer": "rug",
    "turnable": true
  },
  "study_runner": {
    "name": "딸기 세 송이 발매트",
    "img": "art/pink-winter/study_runner.webp",
    "x": 191.541,
    "y": 362.871,
    "w": 54.813,
    "layer": "rug",
    "turnable": true
  },
  "lounge_console": {
    "name": "선물 포장지 작업대",
    "img": "art/pink-winter/lounge_console.webp",
    "x": 101.359,
    "y": 373.282,
    "w": 99.215,
    "depth": 0.2
  },
  "study_yarn": {
    "name": "딸기 담요 바구니",
    "img": "art/pink-winter/study_yarn.webp",
    "x": 261.206,
    "y": 373.282,
    "w": 51.445,
    "depth": 0.35
  },
  "strawberry_gifts": {
    "name": "핑크 리본 선물 상자",
    "img": "art/pink-winter/strawberry_gifts.webp",
    "x": 304.23,
    "y": 373.282,
    "w": 32.766,
    "depth": 0.23
  },
  "study_trunk": {
    "name": "황동 손잡이 오크 수납함",
    "img": "art/pink-winter/study_trunk.webp",
    "x": 346.488,
    "y": 372.976,
    "w": 48.689,
    "depth": 0.29
  },
  "desk": {
    "name": "편지 서랍과 책꽂이가 있는 원목 책상",
    "img": "art/pink-winter/desk.webp",
    "x": 292.593,
    "y": 320.306,
    "w": 154.029,
    "depth": 0.13,
    "surface": [
      231,
      252,
      360,
      274
    ],
    "turnable": false
  },
  "desk_computer": {
    "name": "노을 화면의 분홍 컴퓨터",
    "img": "art/pink-winter/desk_computer.webp",
    "x": 303.923,
    "y": 268.861,
    "w": 68.9,
    "surfaceOf": "desk",
    "turnable": false,
    "layer": "surface"
  },
  "chair": {
    "name": "분홍 회전의자",
    "img": "art/pink-winter/chair.webp",
    "x": 300.402,
    "y": 331.33,
    "w": 43.483,
    "depth": 0.2,
    "seat": [
      0.5,
      0.44
    ],
    "facing": "up",
    "deskChair": true,
    "views": {
      "up": "art/pink-winter/chair.webp",
      "down": "art/chair-views/pink-office-down.webp",
      "left": "art/chair-views/pink-office-left.webp",
      "right": "art/chair-views/pink-office-right.webp"
    },
    "backEdge": [
      [
        0,
        0.29
      ],
      [
        0.115,
        0.23
      ],
      [
        0.15,
        0.12
      ],
      [
        0.21,
        0.065
      ],
      [
        0.28,
        0.048
      ],
      [
        0.43,
        0.06
      ],
      [
        0.65,
        0.065
      ],
      [
        0.81,
        0.052
      ],
      [
        0.87,
        0.09
      ],
      [
        0.92,
        0.17
      ],
      [
        0.932,
        0.27
      ],
      [
        1,
        0.31
      ],
      [
        1,
        1
      ],
      [
        0,
        1
      ]
    ]
  },
  "rug": {
    "name": "아이보리 손뜨개 레이스 러그",
    "img": "art/pink-winter/rug.webp",
    "x": 98.45,
    "y": 312.344,
    "w": 139.33,
    "layer": "rug",
    "turnable": true
  },
  "study_daisyrug": {
    "name": "장미 꽃잎 의자 매트",
    "img": "art/pink-winter/study_daisyrug.webp",
    "x": 299.33,
    "y": 336.842,
    "w": 65.225,
    "layer": "rug",
    "turnable": true
  }
};
  const edition = 'winter-window-v1';
  window.PinkWinter = {
    edition,
    create(oldRoom) {
      const items = {};
      for (const [id, item] of Object.entries(oldRoom.items)) {
        items[id] = {...item, stored:true, newDefaultDecoration:false};
      }
      for (const [id, piece] of Object.entries(pieces)) {
        const old = oldRoom.items[id];
        items[id] = {
          product:old?.product || 'pink/winter-' + id,
          turnable:piece.turnable ?? (piece.layer !== 'wall'),
          stored:false,
          ...piece
        };
      }
      return {...oldRoom, edition, items, room:'art/pink-winter/room.webp',
        geo:{floor:{left:9,top:125,width:366,height:251},frontWall:123,rugTop:91,
          spawn:[191,355],sofa:'sofa'}};
    }
  };
})();
