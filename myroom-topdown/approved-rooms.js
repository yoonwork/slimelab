// Room-specific geometry remains in 384-unit space. Sprite pixels use the approved composition's grid.
(() => {
  const scenes = {
 "cozy": {
  "name": "눈 오는 저녁",
  "title": "눈 오는 저녁",
  "room": "art/approved-v1/cozy/room.webp",
  "preview": "art/approved-v1/cozy/preview.webp",
  "edition": "approved-rooms-v1",
  "geo": {
   "floor": {
    "left": 5,
    "top": 95,
    "width": 374,
    "height": 282
   },
   "frontWall": 94,
   "rugTop": 0,
   "spawn": [
    218,
    317
   ],
   "sofa": "sofa"
  },
  "items": {
   "rug": {
    "name": "손뜨개 울 러그",
    "product": "cozy/rug",
    "img": "art/approved-v1/cozy/rug.webp",
    "w": 173,
    "h": 124.661765,
    "x": 95.0,
    "y": 329,
    "rasterBox": [
     8.574163,
     204.248804,
     173.014354,
     124.631579
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "runner": {
    "name": "입구 눈꽃 자수 매트",
    "product": "cozy/runner",
    "img": "art/approved-v1/cozy/runner.webp",
    "w": 74,
    "h": 28.003425,
    "x": 195.0,
    "y": 372,
    "rasterBox": [
     158.009569,
     343.885167,
     74.105263,
     27.866029
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "mug-shelf": {
    "name": "벙어리장갑과 머그 선반",
    "product": "cozy/mug-shelf",
    "img": "art/approved-v1/cozy/mug-shelf.webp",
    "w": 61,
    "h": 51.552189,
    "x": 235.0,
    "y": 70,
    "rasterBox": [
     204.555024,
     18.373206,
     60.937799,
     51.444976
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "window": {
    "name": "눈 내리는 저녁의 체크 커튼 창",
    "product": "cozy/window",
    "img": "art/approved-v1/cozy/window.webp",
    "w": 122,
    "h": 96.793388,
    "x": 74.0,
    "y": 103,
    "rasterBox": [
     12.861244,
     6.124402,
     121.875598,
     96.76555
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     104
    ]
   },
   "painting": {
    "name": "눈 덮인 전나무 풍경화",
    "product": "cozy/painting",
    "img": "art/approved-v1/cozy/painting.webp",
    "w": 61,
    "h": 43.426593,
    "x": 304.0,
    "y": 51,
    "rasterBox": [
     273.454545,
     7.655502,
     60.937799,
     43.483254
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "woodstove": {
    "name": "크림 법랑 장작 난로",
    "product": "cozy/woodstove",
    "img": "art/approved-v1/cozy/woodstove.webp",
    "w": 49,
    "h": 107.490991,
    "x": 172.0,
    "y": 126,
    "rasterBox": [
     147.598086,
     18.373206,
     48.995215,
     107.483254
    ],
    "category": "light",
    "turnable": true,
    "footprint": [
     153.87,
     105.58,
     191.11,
     124.93
    ],
    "shade": "art/approved-v1/cozy/woodstove-shade.webp",
    "shadeBox": [
     149.435407,
     118.813397,
     45.320574,
     10.717703
    ]
   },
   "nightstand": {
    "name": "겨울 유리등 침대 협탁",
    "product": "cozy/nightstand",
    "img": "art/approved-v1/cozy/nightstand.webp",
    "w": 37,
    "h": 53.869732,
    "x": 246.0,
    "y": 134,
    "rasterBox": [
     227.521531,
     80.229665,
     37.052632,
     53.894737
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     230.46,
     124.84,
     261.54,
     134.0
    ],
    "shade": "art/approved-v1/cozy/nightstand-shade.webp",
    "shadeBox": [
     228.746411,
     126.77512,
     34.909091,
     10.717703
    ]
   },
   "basket": {
    "name": "담요와 장작 바구니",
    "product": "cozy/basket",
    "img": "art/approved-v1/cozy/basket.webp",
    "w": 39,
    "h": 32.76,
    "x": 208.0,
    "y": 148,
    "rasterBox": [
     188.631579,
     115.138756,
     38.889952,
     32.76555
    ],
    "category": "prop",
    "turnable": true,
    "footprint": [
     190.06,
     140.79,
     225.55,
     147.02
    ],
    "shade": "art/approved-v1/cozy/basket-shade.webp",
    "shadeBox": [
     189.856459,
     140.861244,
     36.746411,
     10.717703
    ]
   },
   "bench": {
    "name": "니트 방석 창가 벤치",
    "product": "cozy/bench",
    "img": "art/approved-v1/cozy/bench.webp",
    "w": 111,
    "h": 77.275654,
    "x": 74.0,
    "y": 154,
    "rasterBox": [
     18.373206,
     76.861244,
     110.851675,
     77.167464
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     26.27,
     141.64,
     121.73,
     154.0
    ],
    "shade": "art/approved-v1/cozy/bench-shade.webp",
    "shadeBox": [
     25.416268,
     146.985646,
     97.37799,
     10.411483
    ]
   },
   "linen-chest": {
    "name": "누비이불 삼나무 궤짝",
    "product": "cozy/linen-chest",
    "img": "art/approved-v1/cozy/linen-chest.webp",
    "w": 46,
    "h": 35.60274,
    "x": 236.0,
    "y": 180,
    "rasterBox": [
     213.129187,
     144.535885,
     45.933014,
     35.521531
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     215.3,
     171.1,
     256.7,
     179.64
    ],
    "shade": "art/approved-v1/cozy/linen-chest-shade.webp",
    "shadeBox": [
     214.966507,
     172.708134,
     42.564593,
     10.717703
    ]
   },
   "bed": {
    "name": "단풍 조각 싱글 침대",
    "product": "cozy/bed",
    "img": "art/approved-v1/cozy/bed.webp",
    "w": 83,
    "h": 119.29582,
    "x": 315.0,
    "y": 177,
    "rasterBox": [
     273.454545,
     57.569378,
     82.985646,
     119.425837
    ],
    "category": "bed",
    "turnable": true,
    "footprint": [
     280.14,
     124.51,
     349.86,
     175.81
    ],
    "bedding": [
     0.5,
     0.35
    ],
    "shade": "art/approved-v1/cozy/bed-shade.webp",
    "shadeBox": [
     278.354067,
     169.952153,
     73.799043,
     10.717703
    ]
   },
   "sofa": {
    "name": "세이지 코듀로이 2인 소파",
    "product": "cozy/sofa",
    "img": "art/approved-v1/cozy/sofa.webp",
    "w": 125,
    "h": 85.365854,
    "x": 74.0,
    "y": 240,
    "rasterBox": [
     11.636364,
     154.641148,
     124.937799,
     85.435407
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     21.5,
     225.49,
     126.5,
     239.15
    ],
    "shade": "art/approved-v1/cozy/sofa-shade.webp",
    "shadeBox": [
     19.598086,
     232.727273,
     109.014354,
     10.717703
    ]
   },
   "standing-lamp": {
    "name": "꿀빛 황동 독서등",
    "product": "cozy/standing-lamp",
    "img": "art/approved-v1/cozy/standing-lamp.webp",
    "w": 30,
    "h": 68.282209,
    "x": 209.0,
    "y": 228,
    "rasterBox": [
     194.143541,
     159.84689,
     30.009569,
     68.287081
    ],
    "category": "light",
    "turnable": true,
    "footprint": [
     202.4,
     223.22,
     215.6,
     228.0
    ],
    "shade": "art/approved-v1/cozy/standing-lamp-shade.webp",
    "shadeBox": [
     194.449761,
     220.784689,
     29.397129,
     10.717703
    ]
   },
   "armchair": {
    "name": "크랜베리 1인 독서의자",
    "product": "cozy/armchair",
    "img": "art/approved-v1/cozy/armchair.webp",
    "w": 61,
    "h": 64.8125,
    "x": 164.0,
    "y": 259,
    "rasterBox": [
     133.511962,
     194.143541,
     60.937799,
     64.91866
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     138.38,
     248.63,
     189.62,
     258.35
    ],
    "shade": "art/approved-v1/cozy/armchair-shade.webp",
    "shadeBox": [
     136.574163,
     251.712919,
     55.119617,
     10.717703
    ]
   },
   "tea-table": {
    "name": "책을 펼친 참나무 찻상",
    "product": "cozy/tea-table",
    "img": "art/approved-v1/cozy/tea-table.webp",
    "w": 85,
    "h": 55.788114,
    "x": 92.0,
    "y": 307,
    "rasterBox": [
     49.607656,
     251.100478,
     85.129187,
     55.732057
    ],
    "category": "table",
    "turnable": true,
    "footprint": [
     58.0,
     293.05,
     126.0,
     304.77
    ],
    "shade": "art/approved-v1/cozy/tea-table-shade.webp",
    "shadeBox": [
     54.507177,
     299.789474,
     75.330144,
     10.717703
    ]
   },
   "secretary": {
    "name": "편지 서랍이 있는 호두나무 뷰로",
    "product": "cozy/secretary",
    "img": "art/approved-v1/cozy/secretary.webp",
    "w": 104,
    "h": 135.627397,
    "x": 319.0,
    "y": 316,
    "rasterBox": [
     267.023923,
     180.363636,
     104.114833,
     135.655502
    ],
    "category": "table",
    "turnable": true,
    "footprint": [
     274.28,
     291.59,
     363.72,
     314.64
    ],
    "shade": "art/approved-v1/cozy/secretary-shade.webp",
    "shadeBox": [
     273.454545,
     308.976077,
     91.253589,
     10.717703
    ]
   },
   "desk-chair": {
    "name": "크림 방석 글쓰기 의자",
    "product": "cozy/desk-chair",
    "img": "art/approved-v1/cozy/desk-chair.webp",
    "w": 42,
    "h": 54.06383,
    "x": 323.0,
    "y": 355,
    "rasterBox": [
     301.933014,
     301.014354,
     41.952153,
     54.200957
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     305.78,
     345.81,
     340.22,
     354.46
    ],
    "shade": "art/approved-v1/cozy/desk-chair-shade.webp",
    "shadeBox": [
     303.464115,
     347.866029,
     39.196172,
     10.717703
    ]
   },
   "fir": {
    "name": "작은 전나무 화분",
    "product": "cozy/fir",
    "img": "art/approved-v1/cozy/fir.webp",
    "w": 28,
    "h": 44.957746,
    "x": 363.0,
    "y": 369,
    "rasterBox": [
     349.090909,
     323.980861,
     27.866029,
     45.014354
    ],
    "category": "prop",
    "turnable": true,
    "footprint": [
     356.0,
     362.71,
     369.72,
     369.0
    ],
    "shade": "art/approved-v1/cozy/fir-shade.webp",
    "shadeBox": [
     349.397129,
     361.952153,
     27.559809,
     10.717703
    ]
   },
   "boots": {
    "name": "털부츠와 장갑 현관 정리대",
    "product": "cozy/boots",
    "img": "art/approved-v1/cozy/boots.webp",
    "w": 78,
    "h": 56.430168,
    "x": 62.0,
    "y": 372,
    "rasterBox": [
     22.966507,
     315.712919,
     78.086124,
     56.344498
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     25.34,
     358.46,
     98.66,
     372.0
    ],
    "shade": "art/approved-v1/cozy/boots-shade.webp",
    "shadeBox": [
     27.253589,
     364.708134,
     69.511962,
     10.717703
    ]
   }
  }
 },
 "wood-cafe": {
  "name": "우드 카페",
  "title": "우드 카페",
  "room": "art/approved-v1/wood-cafe/room.webp",
  "preview": "art/approved-v1/wood-cafe/preview.webp",
  "edition": "approved-rooms-v1",
  "geo": {
   "floor": {
    "left": 5,
    "top": 96,
    "width": 374,
    "height": 281
   },
   "frontWall": 95,
   "rugTop": 0,
   "spawn": [
    191,
    355
   ],
   "sofa": "loveseat"
  },
  "items": {
   "wall-sconce": {
    "name": "호박 유리 벽등",
    "product": "wood-cafe/wall-sconce",
    "img": "art/approved-v1/wood-cafe/wall-sconce.webp",
    "w": 17,
    "h": 25.753191,
    "x": 15.5,
    "y": 48,
    "rasterBox": [
     7.043062,
     22.354067,
     17.148325,
     25.722488
    ],
    "category": "light",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "ceramic-shelf": {
    "name": "도자기와 허브 벽선반",
    "product": "wood-cafe/ceramic-shelf",
    "img": "art/approved-v1/wood-cafe/ceramic-shelf.webp",
    "w": 62,
    "h": 26.89404,
    "x": 179.0,
    "y": 58,
    "rasterBox": [
     147.904306,
     31.23445,
     61.856459,
     26.947368
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "brass-clock": {
    "name": "황동 벽시계",
    "product": "wood-cafe/brass-clock",
    "img": "art/approved-v1/wood-cafe/brass-clock.webp",
    "w": 27.25,
    "h": 32.497466,
    "x": 228.625,
    "y": 49,
    "rasterBox": [
     214.966507,
     16.535885,
     27.253589,
     32.45933
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "coffee-menu": {
    "name": "카페 칠판 메뉴",
    "product": "wood-cafe/coffee-menu",
    "img": "art/approved-v1/wood-cafe/coffee-menu.webp",
    "w": 78,
    "h": 46.931092,
    "x": 286.0,
    "y": 65,
    "rasterBox": [
     247.119617,
     18.066986,
     78.086124,
     46.851675
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "coffee-print": {
    "name": "커피 농장 그림 액자",
    "product": "wood-cafe/coffee-print",
    "img": "art/approved-v1/wood-cafe/coffee-print.webp",
    "w": 40,
    "h": 29.061224,
    "x": 353.0,
    "y": 52,
    "rasterBox": [
     332.861244,
     22.966507,
     40.114833,
     29.090909
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "lounge-rug": {
    "name": "카페 라운지 체크 러그",
    "product": "wood-cafe/lounge-rug",
    "img": "art/approved-v1/wood-cafe/lounge-rug.webp",
    "w": 184,
    "h": 88.783217,
    "x": 102.0,
    "y": 304,
    "rasterBox": [
     10.105263,
     215.272727,
     184.038278,
     88.803828
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "bistro-rug": {
    "name": "세이지 비스트로 체크 러그",
    "product": "wood-cafe/bistro-rug",
    "img": "art/approved-v1/wood-cafe/bistro-rug.webp",
    "w": 141.78,
    "h": 59.765223,
    "x": 301.59,
    "y": 257.5,
    "rasterBox": [
     230.583732,
     197.818182,
     141.779904,
     59.712919
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "door-runner": {
    "name": "줄무늬 카페 발매트",
    "product": "wood-cafe/door-runner",
    "img": "art/approved-v1/wood-cafe/door-runner.webp",
    "w": 56.96,
    "h": 17.741639,
    "x": 191.57999999999998,
    "y": 361.5,
    "rasterBox": [
     163.215311,
     343.885167,
     56.956938,
     17.760766
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "window-bench": {
    "name": "커피나무 창가 벤치",
    "product": "wood-cafe/window-bench",
    "img": "art/approved-v1/wood-cafe/window-bench.webp",
    "w": 106,
    "h": 59.352415,
    "x": 64.0,
    "y": 136.5,
    "rasterBox": [
     11.023923,
     77.167464,
     105.952153,
     59.406699
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     15.24,
     122.25542,
     112.76,
     135.312952
    ],
    "shade": "art/approved-v1/wood-cafe/window-bench-shade.webp",
    "shadeBox": [
     11.636364,
     78.698565,
     105.952153,
     59.406699
    ]
   },
   "bakery-hutch": {
    "name": "빵 진열 찬장",
    "product": "wood-cafe/bakery-hutch",
    "img": "art/approved-v1/wood-cafe/bakery-hutch.webp",
    "w": 71,
    "h": 75.687042,
    "x": 160.5,
    "y": 142,
    "rasterBox": [
     124.937799,
     66.449761,
     71.043062,
     75.636364
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     129.26,
     126.105721,
     191.74,
     141.24313
    ],
    "shade": "art/approved-v1/wood-cafe/bakery-hutch-shade.webp",
    "shadeBox": [
     125.550239,
     67.674641,
     71.043062,
     75.636364
    ]
   },
   "espresso-counter": {
    "name": "에스프레소 머신과 케이크 카운터",
    "product": "wood-cafe/espresso-counter",
    "img": "art/approved-v1/wood-cafe/espresso-counter.webp",
    "w": 173,
    "h": 63.784348,
    "x": 287.5,
    "y": 146,
    "rasterBox": [
     200.880383,
     82.066986,
     173.014354,
     63.69378
    ],
    "category": "table",
    "turnable": true,
    "footprint": [
     203.595,
     129.41607,
     371.405,
     144.724313
    ],
    "shade": "art/approved-v1/wood-cafe/espresso-counter-shade.webp",
    "shadeBox": [
     201.492823,
     83.598086,
     173.014354,
     63.69378
    ]
   },
   "loveseat": {
    "name": "올리브 가죽 2인 소파",
    "product": "wood-cafe/loveseat",
    "img": "art/approved-v1/wood-cafe/loveseat.webp",
    "w": 116.67,
    "h": 83.698043,
    "x": 73.83500000000001,
    "y": 236,
    "rasterBox": [
     15.617225,
     152.191388,
     116.669856,
     83.598086
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     24.8336,
     214.238509,
     122.8364,
     234.326039
    ],
    "shade": "art/approved-v1/wood-cafe/loveseat-shade.webp",
    "shadeBox": [
     15.923445,
     153.722488,
     116.669856,
     83.598086
    ]
   },
   "bistro-chair-east": {
    "name": "비스트로 등나무 의자 · 오른쪽",
    "product": "wood-cafe/bistro-chair-east",
    "img": "art/approved-v1/wood-cafe/bistro-chair-east.webp",
    "w": 35.22,
    "h": 50.438519,
    "x": 257.61,
    "y": 247,
    "rasterBox": [
     240.076555,
     196.593301,
     35.215311,
     50.526316
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     246.6918,
     232.37283,
     270.9936,
     245.486844
    ],
    "shade": "art/approved-v1/wood-cafe/bistro-chair-east-shade.webp",
    "shadeBox": [
     240.382775,
     197.818182,
     35.215311,
     50.526316
    ]
   },
   "bistro-chair-west": {
    "name": "비스트로 등나무 의자 · 왼쪽",
    "product": "wood-cafe/bistro-chair-west",
    "img": "art/approved-v1/wood-cafe/bistro-chair-west.webp",
    "w": 35.22,
    "h": 50.438519,
    "x": 345.61,
    "y": 247,
    "rasterBox": [
     327.961722,
     196.593301,
     35.215311,
     50.526316
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     332.2264,
     232.37283,
     356.5282,
     245.486844
    ],
    "shade": "art/approved-v1/wood-cafe/bistro-chair-west-shade.webp",
    "shadeBox": [
     328.574163,
     197.818182,
     35.215311,
     50.526316
    ]
   },
   "bistro-table": {
    "name": "꽃 한 송이 비스트로 테이블",
    "product": "wood-cafe/bistro-table",
    "img": "art/approved-v1/wood-cafe/bistro-table.webp",
    "w": 63,
    "h": 54.349593,
    "x": 301.6,
    "y": 247.5,
    "rasterBox": [
     270.086124,
     193.22488,
     63.08134,
     54.200957
    ],
    "category": "table",
    "turnable": true,
    "footprint": [
     290.89,
     231.738618,
     312.31,
     246.413008
    ],
    "shade": "art/approved-v1/wood-cafe/bistro-table-shade.webp",
    "shadeBox": [
     270.698565,
     194.449761,
     63.08134,
     54.200957
    ]
   },
   "coffee-table": {
    "name": "케이크와 책이 놓인 커피 테이블",
    "product": "wood-cafe/coffee-table",
    "img": "art/approved-v1/wood-cafe/coffee-table.webp",
    "w": 82.37,
    "h": 55.879146,
    "x": 73.485,
    "y": 294,
    "rasterBox": [
     32.15311,
     238.239234,
     82.373206,
     55.732057
    ],
    "category": "table",
    "turnable": true,
    "footprint": [
     40.537,
     277.236256,
     106.433,
     292.323626
    ],
    "shade": "art/approved-v1/wood-cafe/coffee-table-shade.webp",
    "shadeBox": [
     32.76555,
     239.464115,
     82.373206,
     55.732057
    ]
   },
   "armchair": {
    "name": "담요를 걸친 가죽 독서 의자",
    "product": "wood-cafe/armchair",
    "img": "art/approved-v1/wood-cafe/armchair.webp",
    "w": 60.75,
    "h": 70.730357,
    "x": 151.175,
    "y": 301,
    "rasterBox": [
     120.650718,
     230.277512,
     60.631579,
     70.736842
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     127.4825,
     279.780893,
     174.8675,
     300.292696
    ],
    "shade": "art/approved-v1/wood-cafe/armchair-shade.webp",
    "shadeBox": [
     121.263158,
     231.808612,
     60.631579,
     70.736842
    ]
   },
   "pastry-cart": {
    "name": "아침 빵 카트",
    "product": "wood-cafe/pastry-cart",
    "img": "art/approved-v1/wood-cafe/pastry-cart.webp",
    "w": 49,
    "h": 62.375,
    "x": 38.5,
    "y": 368,
    "rasterBox": [
     14.086124,
     305.607656,
     48.995215,
     62.4689
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     19.88,
     351.15875,
     57.12,
     366.7525
    ],
    "shade": "art/approved-v1/wood-cafe/pastry-cart-shade.webp",
    "shadeBox": [
     14.392344,
     307.138756,
     48.995215,
     62.4689
    ]
   },
   "magazine-rack": {
    "name": "여행 잡지 진열대",
    "product": "wood-cafe/magazine-rack",
    "img": "art/approved-v1/wood-cafe/magazine-rack.webp",
    "w": 50,
    "h": 53.170029,
    "x": 96.6,
    "y": 367,
    "rasterBox": [
     71.655502,
     313.875598,
     49.913876,
     53.282297
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     75.1,
     352.644092,
     118.1,
     365.936599
    ],
    "shade": "art/approved-v1/wood-cafe/magazine-rack-shade.webp",
    "shadeBox": [
     71.961722,
     315.100478,
     49.913876,
     53.282297
    ]
   },
   "rubber-plant": {
    "name": "카페 고무나무 화분",
    "product": "wood-cafe/rubber-plant",
    "img": "art/approved-v1/wood-cafe/rubber-plant.webp",
    "w": 35,
    "h": 47.888514,
    "x": 148.5,
    "y": 365,
    "rasterBox": [
     131.062201,
     317.244019,
     34.909091,
     47.770335
    ],
    "category": "prop",
    "turnable": true,
    "footprint": [
     141.15,
     354.943412,
     156.2,
     364.521115
    ],
    "shade": "art/approved-v1/wood-cafe/rubber-plant-shade.webp",
    "shadeBox": [
     131.368421,
     318.4689,
     34.909091,
     47.770335
    ]
   },
   "record-console": {
    "name": "턴테이블과 레코드 수납장",
    "product": "wood-cafe/record-console",
    "img": "art/approved-v1/wood-cafe/record-console.webp",
    "w": 133.3,
    "h": 90.342857,
    "x": 303.15,
    "y": 370,
    "rasterBox": [
     236.401914,
     279.578947,
     133.205742,
     90.334928
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     243.165,
     350.124571,
     363.135,
     368.193143
    ],
    "shade": "art/approved-v1/wood-cafe/record-console-shade.webp",
    "shadeBox": [
     237.014354,
     281.110048,
     133.205742,
     90.334928
    ]
   }
  }
 },
 "ribbon": {
  "name": "딸기 리본 하우스",
  "title": "딸기 리본 하우스",
  "room": "art/approved-v1/ribbon/room.webp",
  "preview": "art/approved-v1/ribbon/preview.webp",
  "edition": "approved-rooms-v1",
  "geo": {
   "floor": {
    "left": 5,
    "top": 96,
    "width": 374,
    "height": 281
   },
   "frontWall": 95,
   "rugTop": 0,
   "spawn": [
    192,
    354
   ],
   "sofa": "sofa"
  },
  "items": {
   "bed-rug": {
    "name": "이층침대 레이스 러그",
    "product": "ribbon/bed-rug",
    "img": "art/approved-v1/ribbon/bed-rug.webp",
    "w": 146,
    "h": 52.622699,
    "x": 81.0,
    "y": 218.622699,
    "rasterBox": [
     7.961722,
     165.971292,
     146.066986,
     52.669856
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "atelier-rug": {
    "name": "민트 체크 재봉실 러그",
    "product": "ribbon/atelier-rug",
    "img": "art/approved-v1/ribbon/atelier-rug.webp",
    "w": 158,
    "h": 56.49697,
    "x": 298.0,
    "y": 336.49697,
    "rasterBox": [
     218.947368,
     279.885167,
     158.009569,
     56.650718
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "parlor-rug": {
    "name": "장미 정원 티 러그",
    "product": "ribbon/parlor-rug",
    "img": "art/approved-v1/ribbon/parlor-rug.webp",
    "w": 160,
    "h": 92.573018,
    "x": 91.0,
    "y": 353.573018,
    "rasterBox": [
     11.023923,
     260.899522,
     159.84689,
     92.784689
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "runner": {
    "name": "딸기 리본 복도 러너",
    "product": "ribbon/runner",
    "img": "art/approved-v1/ribbon/runner.webp",
    "w": 42,
    "h": 112.159091,
    "x": 193.0,
    "y": 363.159091,
    "rasterBox": [
     172.095694,
     251.100478,
     41.952153,
     112.076555
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "window": {
    "name": "딸기 체크 커튼 창문",
    "product": "ribbon/window",
    "img": "art/approved-v1/ribbon/window.webp",
    "w": 100,
    "h": 95.744681,
    "x": 172.0,
    "y": 101.744681,
    "rasterBox": [
     121.875598,
     6.124402,
     100.133971,
     95.54067
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     102.74
    ]
   },
   "thread-shelf": {
    "name": "실타래와 리본 벽선반",
    "product": "ribbon/thread-shelf",
    "img": "art/approved-v1/ribbon/thread-shelf.webp",
    "w": 77,
    "h": 59.871102,
    "x": 279.5,
    "y": 66.871102,
    "rasterBox": [
     240.995215,
     7.043062,
     76.861244,
     59.712919
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "sampler": {
    "name": "꽃십자수 액자",
    "product": "ribbon/sampler",
    "img": "art/approved-v1/ribbon/sampler.webp",
    "w": 23,
    "h": 32.642612,
    "x": 108.5,
    "y": 40.642612,
    "rasterBox": [
     97.07177,
     7.961722,
     22.966507,
     32.76555
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "sconce": {
    "name": "꽃잎 벽등",
    "product": "ribbon/sconce",
    "img": "art/approved-v1/ribbon/sconce.webp",
    "w": 20,
    "h": 23.232323,
    "x": 360.0,
    "y": 31.232323,
    "rasterBox": [
     350.009569,
     7.961722,
     19.904306,
     23.272727
    ],
    "category": "light",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "memo": {
    "name": "리본 메모 보드",
    "product": "ribbon/memo",
    "img": "art/approved-v1/ribbon/memo.webp",
    "w": 35,
    "h": 24.216467,
    "x": 25.5,
    "y": 32.216467,
    "rasterBox": [
     7.961722,
     7.961722,
     34.909091,
     24.191388
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "bunk": {
    "name": "딸기 자수 이층침대",
    "product": "ribbon/bunk",
    "img": "art/approved-v1/ribbon/bunk.webp",
    "w": 100,
    "h": 203.012048,
    "x": 58.0,
    "y": 225.012048,
    "rasterBox": [
     7.961722,
     22.047847,
     100.133971,
     203.023923
    ],
    "category": "bed",
    "turnable": true,
    "footprint": [
     11.0,
     113.355,
     103.0,
     220.952
    ],
    "bedding": [
     0.48,
     0.3
    ],
    "shade": "art/approved-v1/ribbon/bunk-shade.webp",
    "shadeBox": [
     6.736842,
     176.995215,
     103.808612,
     52.363636
    ]
   },
   "hutch": {
    "name": "레이스 원단 수납장",
    "product": "ribbon/hutch",
    "img": "art/approved-v1/ribbon/hutch.webp",
    "w": 51,
    "h": 100.148515,
    "x": 351.5,
    "y": 145.148515,
    "rasterBox": [
     326.124402,
     45.014354,
     50.832536,
     100.133971
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     329.06,
     123.116,
     374.45,
     143.146
    ],
    "shade": "art/approved-v1/ribbon/hutch-shade.webp",
    "shadeBox": [
     324.287081,
     126.77512,
     55.425837,
     22.966507
    ]
   },
   "bench": {
    "name": "리본 자수 창가 벤치",
    "product": "ribbon/bench",
    "img": "art/approved-v1/ribbon/bench.webp",
    "w": 112,
    "h": 51.045576,
    "x": 179.0,
    "y": 147.045576,
    "rasterBox": [
     123.100478,
     96.15311,
     111.770335,
     50.832536
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     125.24,
     127.138,
     231.64,
     145.004
    ],
    "shade": "art/approved-v1/ribbon/bench-shade.webp",
    "shadeBox": [
     123.406699,
     135.961722,
     112.688995,
     15.617225
    ]
   },
   "strawberry-pot": {
    "name": "딸기 화분",
    "product": "ribbon/strawberry-pot",
    "img": "art/approved-v1/ribbon/strawberry-pot.webp",
    "w": 37,
    "h": 42.081928,
    "x": 253.5,
    "y": 130.081928,
    "rasterBox": [
     234.870813,
     87.885167,
     37.052632,
     42.258373
    ],
    "category": "prop",
    "turnable": true,
    "footprint": [
     241.29,
     117.037,
     265.71,
     129.24
    ],
    "shade": "art/approved-v1/ribbon/strawberry-pot-shade.webp",
    "shadeBox": [
     233.033493,
     120.344498,
     41.645933,
     14.086124
    ]
   },
   "nightstand": {
    "name": "딸기 침대 협탁",
    "product": "ribbon/nightstand",
    "img": "art/approved-v1/ribbon/nightstand.webp",
    "w": 39,
    "h": 56.875,
    "x": 128.5,
    "y": 177.875,
    "rasterBox": [
     109.014354,
     120.956938,
     38.889952,
     56.956938
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     110.56,
     160.812,
     146.05,
     175.6
    ],
    "shade": "art/approved-v1/ribbon/nightstand-shade.webp",
    "shadeBox": [
     107.177033,
     165.971292,
     43.483254,
     16.229665
    ]
   },
   "quilt-crate": {
    "name": "패치워크 누빔 천 상자",
    "product": "ribbon/quilt-crate",
    "img": "art/approved-v1/ribbon/quilt-crate.webp",
    "w": 47,
    "h": 22.753968,
    "x": 178.5,
    "y": 163.753968,
    "rasterBox": [
     154.947368,
     140.861244,
     47.157895,
     22.966507
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     155.94,
     148.054,
     200.59,
     163.526
    ],
    "shade": "art/approved-v1/ribbon/quilt-crate-shade.webp",
    "shadeBox": [
     153.722488,
     157.090909,
     50.526316,
     11.023923
    ]
   },
   "dress-form": {
    "name": "리본 드레스 마네킹",
    "product": "ribbon/dress-form",
    "img": "art/approved-v1/ribbon/dress-form.webp",
    "w": 44,
    "h": 85.621622,
    "x": 304.0,
    "y": 193.621622,
    "rasterBox": [
     282.028708,
     108.095694,
     44.095694,
     85.435407
    ],
    "category": "prop",
    "turnable": true,
    "footprint": [
     292.56,
     173.072,
     314.56,
     192.765
    ],
    "shade": "art/approved-v1/ribbon/dress-form-shade.webp",
    "shadeBox": [
     282.334928,
     183.425837,
     42.564593,
     14.392344
    ]
   },
   "thread-cart": {
    "name": "원단과 실 카트",
    "product": "ribbon/thread-cart",
    "img": "art/approved-v1/ribbon/thread-cart.webp",
    "w": 48,
    "h": 49.939394,
    "x": 351.0,
    "y": 190.939394,
    "rasterBox": [
     327.043062,
     140.861244,
     48.076555,
     50.220096
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     329.4,
     168.467,
     372.12,
     189.941
    ],
    "shade": "art/approved-v1/ribbon/thread-cart-shade.webp",
    "shadeBox": [
     325.511962,
     180.057416,
     51.751196,
     15.311005
    ]
   },
   "slippers": {
    "name": "체크 실내화",
    "product": "ribbon/slippers",
    "img": "art/approved-v1/ribbon/slippers.webp",
    "w": 21,
    "h": 19.66791,
    "x": 118.5,
    "y": 204.66791,
    "rasterBox": [
     108.095694,
     184.956938,
     20.822967,
     19.598086
    ],
    "category": "prop",
    "turnable": true,
    "layer": "floor-prop"
   },
   "floor-lamp": {
    "name": "빈티지 재봉실 스탠드",
    "product": "ribbon/floor-lamp",
    "img": "art/approved-v1/ribbon/floor-lamp.webp",
    "w": 42,
    "h": 74.649635,
    "x": 28.0,
    "y": 245.649635,
    "rasterBox": [
     7.043062,
     170.870813,
     41.952153,
     74.717703
    ],
    "category": "light",
    "turnable": true,
    "footprint": [
     8.26,
     233.706,
     32.2,
     244.903
    ],
    "shade": "art/approved-v1/ribbon/floor-lamp-shade.webp",
    "shadeBox": [
     3.980861,
     236.401914,
     33.684211,
     13.473684
    ]
   },
   "sofa": {
    "name": "리본 체크 2인 소파",
    "product": "ribbon/sofa",
    "img": "art/approved-v1/ribbon/sofa.webp",
    "w": 135,
    "h": 80.795455,
    "x": 103.5,
    "y": 288.795455,
    "rasterBox": [
     36.133971,
     207.923445,
     134.736842,
     80.842105
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     40.05,
     249.206,
     165.6,
     284.756
    ],
    "shade": "art/approved-v1/ribbon/sofa-shade.webp",
    "shadeBox": [
     37.052632,
     273.454545,
     134.736842,
     19.904306
    ]
   },
   "tea-table": {
    "name": "딸기 케이크 티 테이블",
    "product": "ribbon/tea-table",
    "img": "art/approved-v1/ribbon/tea-table.webp",
    "w": 86,
    "h": 62.829016,
    "x": 105.0,
    "y": 336.829016,
    "rasterBox": [
     61.856459,
     274.066986,
     86.047847,
     62.77512
    ],
    "category": "table",
    "turnable": true,
    "footprint": [
     67.16,
     300.388,
     143.7,
     334.316
    ],
    "shade": "art/approved-v1/ribbon/tea-table-shade.webp",
    "shadeBox": [
     61.550239,
     323.980861,
     88.191388,
     17.454545
    ]
   },
   "desk": {
    "name": "딸기 자수 재봉 작업대",
    "product": "ribbon/desk",
    "img": "art/approved-v1/ribbon/desk.webp",
    "w": 151,
    "h": 119.60396,
    "x": 298.5,
    "y": 309.60396,
    "rasterBox": [
     222.92823,
     189.856459,
     150.966507,
     119.732057
    ],
    "category": "table",
    "turnable": true,
    "footprint": [
     226.02,
     247.41,
     370.98,
     306.016
    ],
    "shade": "art/approved-v1/ribbon/desk-shade.webp",
    "shadeBox": [
     224.15311,
     288.15311,
     150.354067,
     26.028708
    ]
   },
   "chair": {
    "name": "라즈베리색 재봉 회전의자",
    "product": "ribbon/chair",
    "img": "art/approved-v1/ribbon/chair.webp",
    "w": 44,
    "h": 49.505882,
    "x": 292.0,
    "y": 340.505882,
    "rasterBox": [
     270.086124,
     290.909091,
     43.789474,
     49.607656
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     274.84,
     317.238,
     309.6,
     338.526
    ],
    "shade": "art/approved-v1/ribbon/chair-shade.webp",
    "shadeBox": [
     268.248804,
     329.799043,
     48.382775,
     15.311005
    ]
   },
   "basket": {
    "name": "리본 손잡이 재봉 바구니",
    "product": "ribbon/basket",
    "img": "art/approved-v1/ribbon/basket.webp",
    "w": 39,
    "h": 39.818182,
    "x": 351.5,
    "y": 354.818182,
    "rasterBox": [
     331.942584,
     315.100478,
     39.196172,
     39.808612
    ],
    "category": "prop",
    "turnable": true,
    "footprint": [
     337.46,
     335.307,
     367.1,
     353.624
    ],
    "shade": "art/approved-v1/ribbon/basket-shade.webp",
    "shadeBox": [
     330.105263,
     345.416268,
     43.483254,
     13.779904
    ]
   },
   "low-console": {
    "name": "도안집과 리본 낮은 책장",
    "product": "ribbon/low-console",
    "img": "art/approved-v1/ribbon/low-console.webp",
    "w": 76,
    "h": 49.579399,
    "x": 48.0,
    "y": 379.579399,
    "rasterBox": [
     10.105263,
     330.105263,
     75.942584,
     49.607656
    ],
    "category": "storage",
    "turnable": true,
    "zone": [
     5,
     3,
     379,
     381
    ],
    "footprint": [
     12.28,
     354.79,
     83.72,
     377.596
    ],
    "shade": "art/approved-v1/ribbon/low-console-shade.webp",
    "shadeBox": [
     9.186603,
     368.688995,
     78.698565,
     15.311005
    ]
   },
   "pattern-chest": {
    "name": "바느질 도안 보관함",
    "product": "ribbon/pattern-chest",
    "img": "art/approved-v1/ribbon/pattern-chest.webp",
    "w": 64,
    "h": 33.529637,
    "x": 299.0,
    "y": 378.529637,
    "rasterBox": [
     267.023923,
     345.110048,
     64.0,
     33.37799
    ],
    "category": "storage",
    "turnable": true,
    "zone": [
     5,
     3,
     379,
     381
    ],
    "footprint": [
     268.92,
     359.082,
     329.08,
     377.188
    ],
    "shade": "art/approved-v1/ribbon/pattern-chest-shade.webp",
    "shadeBox": [
     265.799043,
     370.220096,
     67.368421,
     12.861244
    ]
   },
   "fabric-bin": {
    "name": "꽃무늬 원단 바구니",
    "product": "ribbon/fabric-bin",
    "img": "art/approved-v1/ribbon/fabric-bin.webp",
    "w": 35,
    "h": 46.936842,
    "x": 241.5,
    "y": 375.936842,
    "rasterBox": [
     224.15311,
     328.880383,
     34.909091,
     47.157895
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     226.1,
     353.407,
     255.85,
     374.998
    ],
    "shade": "art/approved-v1/ribbon/fabric-bin-shade.webp",
    "shadeBox": [
     222.009569,
     365.626794,
     39.808612,
     14.698565
    ]
   }
  }
 },
 "boutique": {
  "name": "가방 부티크",
  "title": "가방 부티크",
  "room": "art/approved-v1/boutique/room.webp",
  "preview": "art/approved-v1/boutique/preview.webp",
  "edition": "approved-rooms-v1",
  "geo": {
   "floor": {
    "left": 5,
    "top": 101,
    "width": 374,
    "height": 276
   },
   "frontWall": 100,
   "rugTop": 0,
   "spawn": [
    217,
    331
   ],
   "sofa": "bench"
  },
  "items": {
   "rug": {
    "name": "버건디 오뷔송 라운지 러그",
    "product": "boutique/rug",
    "img": "art/approved-v1/boutique/rug.webp",
    "w": 162,
    "h": 80.411622,
    "x": 295.0,
    "y": 283,
    "rasterBox": [
     214.047847,
     202.411483,
     161.990431,
     80.535885
    ],
    "category": "rug",
    "turnable": true,
    "layer": "rug"
   },
   "fashion-print": {
    "name": "가방 공방 금장 액자",
    "product": "boutique/fashion-print",
    "img": "art/approved-v1/boutique/fashion-print.webp",
    "w": 66,
    "h": 38.96861,
    "x": 152.0,
    "y": 67,
    "rasterBox": [
     118.813397,
     28.172249,
     66.143541,
     38.889952
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "sconce-2": {
    "name": "샴페인 실크 두 등 벽등",
    "product": "boutique/sconce",
    "img": "art/approved-v1/boutique/sconce-2.webp",
    "w": 24,
    "h": 18.089936,
    "x": 101.0,
    "y": 52,
    "rasterBox": [
     89.110048,
     33.990431,
     23.885167,
     18.066986
    ],
    "category": "light",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "sconce-3": {
    "name": "샴페인 실크 두 등 벽등",
    "product": "boutique/sconce",
    "img": "art/approved-v1/boutique/sconce-3.webp",
    "w": 24,
    "h": 18.089936,
    "x": 202.0,
    "y": 52,
    "rasterBox": [
     190.162679,
     33.990431,
     23.885167,
     18.066986
    ],
    "category": "light",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "wall-shelf": {
    "name": "금빛 가방 컬렉션 벽선반",
    "product": "boutique/wall-shelf",
    "img": "art/approved-v1/boutique/wall-shelf.webp",
    "w": 73,
    "h": 34.536178,
    "x": 250.0,
    "y": 74,
    "rasterBox": [
     213.435407,
     39.502392,
     72.880383,
     34.602871
    ],
    "category": "wall",
    "turnable": false,
    "layer": "wall",
    "zone": [
     3,
     0,
     381,
     100
    ]
   },
   "armoire": {
    "name": "민트 가죽가방 진열장",
    "product": "boutique/armoire",
    "img": "art/approved-v1/boutique/armoire.webp",
    "w": 78,
    "h": 107.313725,
    "x": 49.0,
    "y": 140,
    "rasterBox": [
     10.105263,
     32.76555,
     78.086124,
     107.177033
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     14.5,
     127,
     83.5,
     140
    ],
    "shade": "art/approved-v1/boutique/armoire-shade.webp",
    "shadeBox": [
     11.636364,
     129.5311,
     75.636364,
     15.617225
    ]
   },
   "wrap": {
    "name": "에메랄드 선물 포장대",
    "product": "boutique/wrap",
    "img": "art/approved-v1/boutique/wrap.webp",
    "w": 106,
    "h": 70.052174,
    "x": 150.0,
    "y": 152,
    "rasterBox": [
     97.07177,
     81.760766,
     105.952153,
     70.124402
    ],
    "category": "table",
    "turnable": true,
    "footprint": [
     102.0,
     135,
     198.0,
     152
    ],
    "shade": "art/approved-v1/boutique/wrap-shade.webp",
    "shadeBox": [
     99.521531,
     139.330144,
     101.971292,
     17.760766
    ]
   },
   "fitting": {
    "name": "와인 벨벳 피팅룸",
    "product": "boutique/fitting",
    "img": "art/approved-v1/boutique/fitting.webp",
    "w": 85,
    "h": 138.935743,
    "x": 329.0,
    "y": 161,
    "rasterBox": [
     286.315789,
     22.047847,
     85.129187,
     139.023923
    ],
    "category": "prop",
    "turnable": true,
    "footprint": [
     291.5,
     139,
     366.5,
     161
    ],
    "shade": "art/approved-v1/boutique/fitting-shade.webp",
    "shadeBox": [
     288.76555,
     145.760766,
     81.454545,
     20.210526
    ]
   },
   "mirror": {
    "name": "금테 전신 거울",
    "product": "boutique/mirror",
    "img": "art/approved-v1/boutique/mirror.webp",
    "w": 45,
    "h": 77.727273,
    "x": 252.0,
    "y": 163,
    "rasterBox": [
     229.358852,
     85.129187,
     45.014354,
     77.779904
    ],
    "category": "prop",
    "turnable": true,
    "footprint": [
     233.0,
     155,
     271.0,
     163
    ],
    "shade": "art/approved-v1/boutique/mirror-shade.webp",
    "shadeBox": [
     230.583732,
     155.253589,
     43.789474,
     12.861244
    ]
   },
   "bench": {
    "name": "루비 벨벳 2인 라운지 벤치",
    "product": "boutique/bench",
    "img": "art/approved-v1/boutique/bench.webp",
    "w": 115,
    "h": 55.804989,
    "x": 295.0,
    "y": 239,
    "rasterBox": [
     237.320574,
     183.119617,
     115.138756,
     55.732057
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     243.5,
     226,
     346.5,
     239
    ],
    "shade": "art/approved-v1/boutique/bench-shade.webp",
    "shadeBox": [
     240.995215,
     228.440191,
     109.014354,
     15.617225
    ]
   },
   "showcase": {
    "name": "황동 곡면 유리 가방 쇼케이스",
    "product": "boutique/showcase",
    "img": "art/approved-v1/boutique/showcase.webp",
    "w": 146,
    "h": 85.586207,
    "x": 103.0,
    "y": 260,
    "rasterBox": [
     30.009569,
     174.545455,
     146.066986,
     85.435407
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     36.5,
     238,
     169.5,
     260
    ],
    "shade": "art/approved-v1/boutique/showcase-shade.webp",
    "shadeBox": [
     33.684211,
     244.669856,
     139.636364,
     20.210526
    ]
   },
   "fitting-stool": {
    "name": "황동 구둣주걱과 피팅 스툴",
    "product": "boutique/fitting-stool",
    "img": "art/approved-v1/boutique/fitting-stool.webp",
    "w": 32,
    "h": 27.029126,
    "x": 326.0,
    "y": 281,
    "rasterBox": [
     310.200957,
     254.162679,
     31.84689,
     26.947368
    ],
    "category": "seat",
    "turnable": true,
    "footprint": [
     313.0,
     275,
     339.0,
     281
    ],
    "shade": "art/approved-v1/boutique/fitting-stool-shade.webp",
    "shadeBox": [
     310.507177,
     274.373206,
     31.84689,
     11.636364
    ]
   },
   "silk-chest": {
    "name": "실크 스카프와 가죽 장갑 서랍장",
    "product": "boutique/silk-chest",
    "img": "art/approved-v1/boutique/silk-chest.webp",
    "w": 90,
    "h": 38.522402,
    "x": 70.0,
    "y": 304,
    "rasterBox": [
     25.110048,
     265.492823,
     90.028708,
     38.583732
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     29.0,
     294,
     111.0,
     304
    ],
    "shade": "art/approved-v1/boutique/silk-chest-shade.webp",
    "shadeBox": [
     26.641148,
     295.196172,
     87.885167,
     13.779904
    ]
   },
   "pedestal": {
    "name": "퀼팅 가방 2단 타원 진열대",
    "product": "boutique/pedestal",
    "img": "art/approved-v1/boutique/pedestal.webp",
    "w": 55,
    "h": 59.381868,
    "x": 339.0,
    "y": 343,
    "rasterBox": [
     311.425837,
     283.559809,
     55.119617,
     59.406699
    ],
    "category": "table",
    "turnable": true,
    "footprint": [
     316.0,
     332,
     362.0,
     343
    ],
    "shade": "art/approved-v1/boutique/pedestal-shade.webp",
    "shadeBox": [
     313.263158,
     333.779904,
     52.363636,
     14.392344
    ]
   },
   "topiary": {
    "name": "청록 화기의 월계수 토피어리",
    "product": "boutique/topiary",
    "img": "art/approved-v1/boutique/topiary.webp",
    "w": 31,
    "h": 51.263415,
    "x": 286.0,
    "y": 347,
    "rasterBox": [
     270.392344,
     295.808612,
     30.92823,
     51.138756
    ],
    "category": "prop",
    "turnable": true,
    "footprint": [
     276.0,
     340,
     296.0,
     347
    ],
    "shade": "art/approved-v1/boutique/topiary-shade.webp",
    "shadeBox": [
     273.148325,
     339.904306,
     26.641148,
     12.248804
    ]
   },
   "shoe-console": {
    "name": "트래버틴 슈즈 콘솔",
    "product": "boutique/shoe-console",
    "img": "art/approved-v1/boutique/shoe-console.webp",
    "w": 103,
    "h": 43.913772,
    "x": 111.0,
    "y": 357,
    "rasterBox": [
     59.406699,
     313.263158,
     102.889952,
     43.789474
    ],
    "category": "storage",
    "turnable": true,
    "footprint": [
     64.0,
     347,
     158.0,
     357
    ],
    "shade": "art/approved-v1/boutique/shoe-console-shade.webp",
    "shadeBox": [
     61.550239,
     348.172249,
     99.827751,
     13.779904
    ]
   }
  }
 }
};
  const seatTheme = {cozy:'snow','wood-cafe':'cafe',ribbon:'ribbon',boutique:'boutique'};
  const presets = {};
  for (const [key, scene] of Object.entries(scenes)) {
    presets[key] = {
      edition: scene.edition,
      items: scene.items,
      preview: scene.preview,
      create(oldRoom = {}) {
        const items = {};
        for (const [id, item] of Object.entries(oldRoom.items || {})) {
          items[id] = {...item, stored:true, newDefaultDecoration:false};
        }
        for (const [id, item] of Object.entries(scene.items)) {
          items[id] = {...item, stored:false};
        }
        const room = {...oldRoom, ...scene, items};
        window.ApprovedRoomSeats.apply(seatTheme[key], room);
        return room;
      }
    };
  }
  window.ApprovedRoomPresets = presets;
})();

