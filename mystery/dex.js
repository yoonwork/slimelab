'use strict';
/* 12/4 사용자 '도감 슬라임 많이, 레어·전설, 검정 슬라임': 이 파일은 슬라임랩_실험/미스터리_도감_1204/도감만들기.py 가 만들어요(손으로 고치지 말고 거기서).
   재료(색 c·촉감 t·향 s·반짝이 g)가 조건에 다 맞는 슬라임 중 조건이 가장 좁은(구체적인) 것이 나와요. 그림 art/dex/NN.webp */
const LabDex = (() => {
  const series = [{"id": "dessert", "ko": "디저트", "en": "Desserts", "color": "#ff9fbf"}, {"id": "fruit", "ko": "과일·젤리", "en": "Fruit & Jelly", "color": "#7fd36a"}, {"id": "sky", "ko": "바다·하늘", "en": "Sea & Sky", "color": "#6cc8ff"}, {"id": "honey", "ko": "꽃·꿀", "en": "Flower & Honey", "color": "#ffd23f"}, {"id": "night", "ko": "밤하늘·보석", "en": "Night Sky & Gems", "color": "#4b2f7a"}];
  const list = [
{
"ko": "초코칩 쿠키 크림 슬라임",
"en": "Choco Chip Cookie Cream Slime",
"series": "dessert",
"rarity": "normal",
"base": 3,
"plain": true,
"cond": {
"c": [
9,
10
]
},
"color": "#f3e3cf"
},
{
"ko": "사과파이 슬라임",
"en": "Apple Pie Slime",
"series": "dessert",
"rarity": "normal",
"base": 4,
"plain": true,
"cond": {
"c": [
4,
9
],
"t": [
1,
4
]
},
"color": "#f0a85a"
},
{
"ko": "바나나 딸기 선데 슬라임",
"en": "Banana Berry Sundae Slime",
"series": "dessert",
"rarity": "normal",
"base": 1,
"plain": true,
"cond": {
"c": [
0,
1
],
"t": [
1,
5
]
},
"color": "#ffc6d6"
},
{
"ko": "말차 쿠키 크림 슬라임",
"en": "Matcha Cookie Cream Slime",
"series": "dessert",
"rarity": "normal",
"base": 3,
"plain": false,
"cond": {
"c": [
5
],
"t": [
3,
4,
5
]
},
"color": "#bfe09a"
},
{
"ko": "딸기 쿠키 크림 슬라임",
"en": "Strawberry Cookie Cream Slime",
"series": "dessert",
"rarity": "normal",
"base": 3,
"plain": false,
"cond": {
"c": [
0,
6
],
"t": [
3,
4
]
},
"color": "#ffc4d4"
},
{
"ko": "민트초코 쿠키 슬라임",
"en": "Mint Choco Cookie Slime",
"series": "dessert",
"rarity": "normal",
"base": 3,
"plain": false,
"cond": {
"c": [
8
],
"t": [
3,
4
],
"s": [
5
]
},
"color": "#b8f0dd"
},
{
"ko": "고구마 파이 슬라임",
"en": "Sweet Potato Pie Slime",
"series": "dessert",
"rarity": "normal",
"base": 4,
"plain": false,
"cond": {
"c": [
3,
11
],
"t": [
1,
4
]
},
"color": "#b98ad8"
},
{
"ko": "체리 파이 슬라임",
"en": "Cherry Pie Slime",
"series": "dessert",
"rarity": "normal",
"base": 4,
"plain": false,
"cond": {
"c": [
0
],
"t": [
1
]
},
"color": "#ff6f86"
},
{
"ko": "블루베리 선데 슬라임",
"en": "Blueberry Sundae Slime",
"series": "dessert",
"rarity": "normal",
"base": 1,
"plain": false,
"cond": {
"c": [
2,
3
],
"t": [
5,
1
]
},
"color": "#a8a0ff"
},
{
"ko": "카라멜 파이 슬라임",
"en": "Caramel Pie Slime",
"series": "dessert",
"rarity": "normal",
"base": 4,
"plain": false,
"cond": {
"c": [
9
],
"t": [
1
]
},
"color": "#c98a4e"
},
{
"ko": "딸기 젤리 큐브 슬라임",
"en": "Strawberry Jelly Cube Slime",
"series": "fruit",
"rarity": "normal",
"base": 7,
"plain": true,
"cond": {
"c": [
0,
6
]
},
"color": "#ff7fa6"
},
{
"ko": "포도 젤리 큐브 슬라임",
"en": "Grape Jelly Cube Slime",
"series": "fruit",
"rarity": "normal",
"base": 7,
"plain": false,
"cond": {
"c": [
3
]
},
"color": "#b77cf0"
},
{
"ko": "블루베리 젤리 큐브 슬라임",
"en": "Blueberry Jelly Cube Slime",
"series": "fruit",
"rarity": "normal",
"base": 7,
"plain": false,
"cond": {
"c": [
2,
7
],
"t": [
0,
2
]
},
"color": "#6f9dff"
},
{
"ko": "망고 젤리 큐브 슬라임",
"en": "Mango Jelly Cube Slime",
"series": "fruit",
"rarity": "normal",
"base": 7,
"plain": false,
"cond": {
"c": [
1,
4
],
"t": [
0,
2
]
},
"color": "#ffc040"
},
{
"ko": "멜론 젤리 큐브 슬라임",
"en": "Melon Jelly Cube Slime",
"series": "fruit",
"rarity": "normal",
"base": 7,
"plain": false,
"cond": {
"c": [
5,
8
],
"t": [
0,
2
]
},
"color": "#9be07a"
},
{
"ko": "라임 셔벗 슬라임",
"en": "Lime Sorbet Slime",
"series": "fruit",
"rarity": "normal",
"base": 2,
"plain": true,
"cond": {
"c": [
5
]
},
"color": "#b5e86e"
},
{
"ko": "레몬 셔벗 슬라임",
"en": "Lemon Sorbet Slime",
"series": "fruit",
"rarity": "normal",
"base": 2,
"plain": false,
"cond": {
"c": [
1
],
"t": [
3,
5
]
},
"color": "#ffe35c"
},
{
"ko": "오렌지 셔벗 슬라임",
"en": "Orange Sorbet Slime",
"series": "fruit",
"rarity": "normal",
"base": 2,
"plain": false,
"cond": {
"c": [
4
]
},
"color": "#ffa24a"
},
{
"ko": "자몽 셔벗 슬라임",
"en": "Grapefruit Sorbet Slime",
"series": "fruit",
"rarity": "normal",
"base": 2,
"plain": false,
"cond": {
"c": [
0,
6
],
"t": [
3,
5
]
},
"color": "#ff9aa6"
},
{
"ko": "바다 구름 슬라임",
"en": "Ocean Cloud Slime",
"series": "sky",
"rarity": "normal",
"base": 5,
"plain": true,
"cond": {
"c": [
2,
7
]
},
"color": "#7cc8ff"
},
{
"ko": "고무오리 거품목욕 슬라임",
"en": "Rubber Duck Bubble Bath Slime",
"series": "sky",
"rarity": "normal",
"base": 6,
"plain": true,
"cond": {
"c": [
2,
7
],
"t": [
0
]
},
"color": "#86d4ff"
},
{
"ko": "노을 솜사탕 구름 슬라임",
"en": "Sunset Cotton Candy Slime",
"series": "sky",
"rarity": "normal",
"base": 5,
"plain": false,
"cond": {
"c": [
6,
0
],
"t": [
3
]
},
"color": "#ffb3d6"
},
{
"ko": "라벤더 구름 슬라임",
"en": "Lavender Cloud Slime",
"series": "sky",
"rarity": "normal",
"base": 5,
"plain": false,
"cond": {
"c": [
3,
11
],
"t": [
3
]
},
"color": "#c8a8ff"
},
{
"ko": "민트 바다 슬라임",
"en": "Mint Sea Slime",
"series": "sky",
"rarity": "normal",
"base": 5,
"plain": false,
"cond": {
"c": [
8
]
},
"color": "#86f0cf"
},
{
"ko": "딸기 거품목욕 슬라임",
"en": "Strawberry Bubble Bath Slime",
"series": "sky",
"rarity": "normal",
"base": 6,
"plain": false,
"cond": {
"c": [
0,
6
],
"t": [
0
]
},
"color": "#ffb0cc"
},
{
"ko": "라벤더 거품목욕 슬라임",
"en": "Lavender Bubble Bath Slime",
"series": "sky",
"rarity": "normal",
"base": 6,
"plain": false,
"cond": {
"c": [
3
],
"t": [
0
]
},
"color": "#c2a2ff"
},
{
"ko": "민트 거품목욕 슬라임",
"en": "Mint Bubble Bath Slime",
"series": "sky",
"rarity": "normal",
"base": 6,
"plain": false,
"cond": {
"c": [
8
],
"t": [
0
]
},
"color": "#8ff0d4"
},
{
"ko": "진주 바다 구름 슬라임",
"en": "Pearl Sea Cloud Slime",
"series": "sky",
"rarity": "rare",
"base": 5,
"plain": false,
"cond": {
"c": [
2,
7
],
"t": [
3
],
"g": [
0
]
},
"color": "#bfe6ff"
},
{
"ko": "꿀벌 벌집 꿀 슬라임",
"en": "Honeycomb Bee Slime",
"series": "honey",
"rarity": "normal",
"base": 0,
"plain": true,
"cond": {
"c": [
1
]
},
"color": "#f6b21b"
},
{
"ko": "벚꽃 꿀 슬라임",
"en": "Cherry Blossom Honey Slime",
"series": "honey",
"rarity": "normal",
"base": 0,
"plain": false,
"cond": {
"c": [
6
]
},
"color": "#ffb6cf"
},
{
"ko": "라벤더 꿀 슬라임",
"en": "Lavender Honey Slime",
"series": "honey",
"rarity": "normal",
"base": 0,
"plain": false,
"cond": {
"c": [
3,
11
],
"s": [
7
]
},
"color": "#c3a3f2"
},
{
"ko": "오렌지 꽃 꿀 슬라임",
"en": "Orange Blossom Honey Slime",
"series": "honey",
"rarity": "normal",
"base": 0,
"plain": false,
"cond": {
"c": [
4
],
"s": [
1
]
},
"color": "#ff9a3c"
},
{
"ko": "민트 꿀 슬라임",
"en": "Mint Honey Slime",
"series": "honey",
"rarity": "normal",
"base": 0,
"plain": false,
"cond": {
"c": [
8
],
"s": [
1,
4
]
},
"color": "#9eeacb"
},
{
"ko": "황금 꿀 슬라임",
"en": "Golden Honey Slime",
"series": "honey",
"rarity": "rare",
"base": 0,
"plain": false,
"cond": {
"c": [
1
],
"s": [
1
],
"g": [
2
]
},
"color": "#ffcf3a"
},
{
"ko": "밤보라 구름 슬라임",
"en": "Night Violet Cloud Slime",
"series": "night",
"rarity": "normal",
"base": 5,
"plain": false,
"cond": {
"c": [
11
]
},
"color": "#7a5bc4"
},
{
"ko": "흑임자 쿠키 크림 슬라임",
"en": "Black Sesame Cookie Slime",
"series": "night",
"rarity": "rare",
"base": 3,
"plain": false,
"cond": {
"c": [
11,
9
],
"t": [
4
]
},
"color": "#4a4450"
},
{
"ko": "별빛 거품 슬라임",
"en": "Starlight Bubble Slime",
"series": "night",
"rarity": "rare",
"base": 6,
"plain": false,
"cond": {
"c": [
11
],
"t": [
0
]
},
"color": "#4b3a8a"
},
{
"ko": "오로라 바다 슬라임",
"en": "Aurora Sea Slime",
"series": "night",
"rarity": "rare",
"base": 5,
"plain": false,
"cond": {
"c": [
7,
8
],
"g": [
1,
3
]
},
"color": "#2f8f90"
},
{
"ko": "밤하늘 은하 슬라임",
"en": "Night Sky Galaxy Slime",
"series": "night",
"rarity": "legend",
"base": 5,
"plain": false,
"cond": {
"c": [
11
],
"t": [
3
],
"g": [
1
]
},
"color": "#2a1c4a"
},
{
"ko": "블랙 오닉스 젤리 슬라임",
"en": "Black Onyx Jelly Slime",
"series": "night",
"rarity": "legend",
"base": 7,
"plain": false,
"cond": {
"c": [
11,
9
],
"t": [
0,
2
],
"g": [
5
]
},
"color": "#26222c"
},
{
"ko": "무지개 오로라 젤리 슬라임",
"en": "Rainbow Aurora Jelly Slime",
"series": "night",
"rarity": "legend",
"base": 7,
"plain": false,
"cond": {
"t": [
0,
2
],
"s": [
0,
1
],
"g": [
6
]
},
"color": "#ff9ad5"
}
];
  function pick(r) {
    const val = {c: r[0], t: r[1], s: r[2], g: r[3]};
    // 12/4: 조건이 '좁을수록' 이겨요(재료 하나만 허락하는 칸이 여럿 허락하는 칸보다 강함) — 그래야 41마리 모두 나올 수 있어요
    const size = {c: 12, t: 6, s: 8, g: 9};
    let best = -1, score = -1;
    list.forEach((d, i) => {
      const keys = Object.keys(d.cond);
      if (!keys.every(k => d.cond[k].includes(val[k]))) return;
      const sc = keys.reduce((a, k) => a + Math.log(size[k] / d.cond[k].length), 0);
      if (sc > score + 1e-9) { score = sc; best = i; }
    });
    return best < 0 ? 0 : best;
  }
  return {series, list, pick};
})();
