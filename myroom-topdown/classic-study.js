(() => {
  const pieces = {
  "clock": {
    "name": "참나무 테두리 벽시계",
    "img": "art/classic-study/clock.webp",
    "x": 151.1196,
    "y": 40.1148,
    "w": 27.2536,
    "stored": false,
    "layer": "wall",
    "turnable": false
  },
  "frame2": {
    "name": "파란 하늘 비행기 포스터",
    "img": "art/classic-study/frame2.webp",
    "x": 202.7177,
    "y": 52.6699,
    "w": 54.5072,
    "stored": false,
    "layer": "wall",
    "turnable": false
  },
  "frame1": {
    "name": "카세트와 여행 엽서 코르크보드",
    "img": "art/classic-study/frame1.webp",
    "x": 299.3301,
    "y": 55.7321,
    "w": 100.7464,
    "stored": false,
    "layer": "wall",
    "turnable": false
  },
  "wardrobe": {
    "name": "황동 손잡이 참나무 양문 옷장",
    "img": "art/classic-study/wardrobe.webp",
    "x": 163.3684,
    "y": 144.8421,
    "w": 66.4498,
    "stored": false,
    "depth": 0.13,
    "turnable": true
  },
  "window": {
    "name": "오후 햇살이 드는 블라인드 창",
    "img": "art/classic-study/window.webp",
    "x": 73.4928,
    "y": 105.0335,
    "w": 105.3397,
    "stored": false,
    "layer": "wall",
    "zone": [
      8,
      2,
      376,
      111
    ],
    "turnable": false,
    "inWall": true
  },
  "bench_cushion": {
    "name": "포레스트 타탄 벤치 쿠션",
    "img": "art/classic-study/bench_cushion.webp",
    "x": 103.8086,
    "y": 116.0574,
    "w": 31.2344,
    "stored": false,
    "surfaceOf": "bench",
    "layer": "surface",
    "turnable": false
  },
  "bench": {
    "name": "초록 코듀로이 서랍 벤치",
    "img": "art/classic-study/bench.webp",
    "x": 71.3493,
    "y": 141.7799,
    "w": 109.6268,
    "stored": false,
    "seat": [
      0.39,
      0.63
    ],
    "facing": "down",
    "depth": 0.27,
    "turnable": false,
    "surface": [
      18.067,
      108.0957,
      124.6316,
      120.0383
    ]
  },
  "desk_computer": {
    "name": "베이지 CRT 컴퓨터와 키보드",
    "img": "art/classic-study/desk_computer.webp",
    "x": 286.9282,
    "y": 114.8325,
    "w": 85.1292,
    "stored": false,
    "surfaceOf": "desk",
    "layer": "surface",
    "turnable": false
  },
  "desk": {
    "name": "프린터가 놓인 일자 원목 컴퓨터 책상",
    "img": "art/classic-study/desk.webp",
    "x": 285.8565,
    "y": 157.3971,
    "w": 164.4402,
    "stored": false,
    "depth": 0.13,
    "turnable": false,
    "surface": [
      228.7464,
      93.7033,
      335.311,
      115.7512
    ]
  },
  "chair": {
    "name": "포레스트 그린 컴퓨터 회전의자",
    "img": "art/classic-study/chair.webp",
    "x": 280.9569,
    "y": 170.2584,
    "w": 35.2153,
    "stored": false,
    "depth": 0.22,
    "seat": [
      0.5,
      0.47
    ],
    "facing": "up",
    "deskChair": true,
    "turnable": true,
    "views": {
      "down": "art/classic98/new_classic_chair_classic_chair@down.webp",
      "left": "art/classic98/new_classic_chair_classic_chair@left.webp",
      "right": "art/classic98/new_classic_chair_classic_chair@right.webp",
      "up": "art/classic-study/chair.webp"
    },
    "seatAnchors": {
      "left": [
        0.41,
        0.67
      ],
      "right": [
        0.59,
        0.67
      ]
    },
    "backEdge": [
      [
        0.08,
        0.26
      ],
      [
        0.1,
        0.14
      ],
      [
        0.16,
        0.075
      ],
      [
        0.25,
        0.035
      ],
      [
        0.43,
        0.01
      ],
      [
        0.69,
        0.01
      ],
      [
        0.86,
        0.07
      ],
      [
        0.93,
        0.13
      ],
      [
        0.935,
        0.26
      ],
      [
        1,
        0.29
      ],
      [
        1,
        0.38
      ],
      [
        0.95,
        0.4
      ],
      [
        0.93,
        0.53
      ],
      [
        0.84,
        0.6
      ],
      [
        0.64,
        0.64
      ],
      [
        0.54,
        0.66
      ],
      [
        0.5,
        0.69
      ],
      [
        0.45,
        0.66
      ],
      [
        0.27,
        0.63
      ],
      [
        0.14,
        0.6
      ],
      [
        0.05,
        0.52
      ],
      [
        0.04,
        0.4
      ],
      [
        0,
        0.38
      ],
      [
        0,
        0.3
      ]
    ]
  },
  "telephone-rack": {
    "name": "1998 전화기와 게임 잡지대",
    "product": "classic/study-dial-zine-rack",
    "img": "art/classic-study/telephone-rack.webp",
    "x": 150.5,
    "y": 194.5,
    "w": 39.5,
    "depth": 0.21,
    "stored": false,
    "turnable": true,
    "newDefaultDecoration": true,
    "densityAddition": true
  },
  "plant": {
    "img": "art/classic-study/plant.webp",
    "name": "아이보리 도자기 화분",
    "x": 26.6411,
    "y": 315.7129,
    "w": 32.4593,
    "depth": 0.2
  },
  "nightstand": {
    "img": "art/classic-study/nightstand.webp",
    "name": "탁상시계와 주름갓 조명 협탁",
    "x": 104.5742,
    "y": 218.3349,
    "w": 43.177,
    "depth": 0.24
  },
  "bed": {
    "img": "art/classic-study/bed.webp",
    "name": "남색 타탄 이불 원목 침대",
    "x": 50.8325,
    "y": 298.2584,
    "w": 78.3923,
    "depth": 0.57
  },
  "sofa": {
    "img": "art/classic-study/sofa.webp",
    "name": "초록 타탄 담요 소파",
    "x": 234.7177,
    "y": 259.3684,
    "w": 126.4689,
    "depth": 0.2,
    "seat": [
      0.38,
      0.82
    ],
    "facing": "down"
  },
  "tea": {
    "img": "art/classic-study/tea.webp",
    "name": "휴대용 게임기와 머그 찻상",
    "x": 225.2249,
    "y": 299.4833,
    "w": 82.3732,
    "depth": 0.23
  },
  "stereo": {
    "img": "art/classic-study/stereo.webp",
    "name": "헤드폰과 음반 오디오장",
    "x": 333.933,
    "y": 268.2488,
    "w": 59.1005,
    "depth": 0.2
  },
  "cubby": {
    "img": "art/classic-study/cubby.webp",
    "name": "문구와 테이프 칸칸 수납장",
    "x": 66.4498,
    "y": 364.4019,
    "w": 66.756,
    "depth": 0.2
  },
  "backpack": {
    "img": "art/classic-study/backpack.webp",
    "name": "머스터드색 캔버스 책가방",
    "x": 115.445,
    "y": 362.5646,
    "w": 34.2967,
    "depth": 0.25
  },
  "runner": {
    "img": "art/classic-study/runner.webp",
    "name": "오크색 줄무늬 현관 매트",
    "x": 190.4689,
    "y": 357.6651,
    "w": 56.9569,
    "layer": "rug",
    "turnable": true
  },
  "phone": {
    "img": "art/classic-study/phone.webp",
    "name": "담쟁이와 비디오테이프 낮은 장",
    "x": 302.3923,
    "y": 363.7895,
    "w": 137.4928,
    "depth": 0.19
  },
  "rug": {
    "img": "art/classic-study/rug.webp",
    "name": "황금 테두리 직조 타탄 러그",
    "x": 232.8804,
    "y": 309.5885,
    "w": 187.7129,
    "layer": "rug",
    "turnable": true
  }
};
  window.ClassicStudy = {
    edition:'classic-study-v1',
    create(previous) {
      const items = {};
      for (const [id, old] of Object.entries(previous.items)) {
        items[id] = {...old, stored:true, newDefaultDecoration:false};
      }
      for (const [id, piece] of Object.entries(pieces)) {
        items[id] = {product:previous.items[id]?.product || 'classic/study-' + id,
          turnable:!piece.surface && !piece.surfaceOf && piece.layer !== 'wall',
          stored:false, ...piece};
      }
      return {...previous, edition:this.edition, items, room:'art/classic-study/room.webp', geo:{"floor": {"left": 8, "top": 126, "width": 368, "height": 250}, "frontWall": 124, "rugTop": 120, "spawn": [191, 355], "sofa": "sofa"}};
    }
  };
})();
