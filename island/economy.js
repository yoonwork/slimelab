// Purchase prices are calculated once from the original catalogue rows.
// Level 3 includes the two gift stones and the workbench starter stone.
const IslandEconomy = {
  levelOf(wallet) {
    if ((wallet?.version===1 || wallet?.version===2) && Array.isArray(wallet.tiles)) {
      const bottles=wallet.tiles.filter(tile=>typeof tile==='string' && tile.endsWith('Bottle'));
      return Math.max(1,new Set(bottles).size);
    }
    const n=Number(wallet?.level);
    return Number.isFinite(n) && n>0 ? Math.floor(n) : 1;
  },
  categories: {
    "나무": [5, 45],
    "꽃": [1, 50],
    "길": [1, 45],
    "울타리": [3, 50],
    "쉬는 곳": [2, 55],
    "불빛": [6, 50],
    "소품": [4, 50],
    "물": [7, 50],
    "농장": [4, 50],
    "바닷가": [11, 50],
    "열매나무": [18, 55],
    "온실 식물": [20, 55],
    "온실 가구": [20, 60],
    "내추럴 원목": [8, 100],
    "따뜻한 빈티지": [10, 100],
    "깨끗한 화이트": [12, 100],
    "집 소품": [8, 100],
    "벽장식": [10, 100],
    "꽃씨": [2, 100],
  },
  overrides: {
    "10-7": {level: 18, price: 1200, channel: "shop", unique: true},
  },
  cart: [
    {level: 1, ids: ["05-1", "03-1", "03-12"]},
    {level: 2, ids: ["06-8", "s-1", "s-2"]},
    {level: 3, ids: ["04-1", "05-5"]},
    {level: 4, ids: ["08-2", "09-14", "05-3"]}, // 12/09 밭 흙(05-8)은 이제 팔지 않아요: 풀밭에서 A로 직접 갈아요(가진 것·놓은 것은 그대로 써요)
    {level: 5, ids: ["01-1", "s-4"]},
    {level: 6, ids: ["07-4", "s-6"]},
    {level: 7, ids: ["07-13"]},
    {level: 8, ids: ["h1-3", "p-9"]},
    {level: 9, ids: ["06-1", "01-3"]},
    {level: 10, ids: ["h2-2", "w-7"]},
    {level: 11, ids: ["10-1", "10-4"]},
    {level: 12, ids: ["h3-2", "04-12"]},
  ],
  gifts: {
    "1": {"03-1":3, "05-11":4, "04-1":2, "06-8":1, "05-8":1, "seed:strawberry":1},
    "2": {"s-2":1},
    "3": {"05-1":3, "flower:4":2},
    "4": {"seed:carrot":2, "05-8":6},
    "5": {"04-1":1},
    "6": {"07-4":1},
    "7": {"03-3":1},
    "8": {"p-9":1},
    "9": {"06-8":1},
    "10": {"w-7":1},
    "11": {"10-1":1},
    "12": {"h3-31":1},
    "13": {"08-10":1},
    "14": {"seed:red-pepper":2},
    "15": {"03-4":1},
    "16": {"07-2":1},
    "17": {"09-14":1},
    "18": {"02-1":1},
    "19": {"w-13":1},
    "20": {"11-12":1},
    "21": {"12-2":1},
    "22": {"seed:grape":2},
    "23": {"08-7":1},
    "24": {"04-11":1},
    "25": {"07-15":1},
    "26": {"01-6":1},
    "27": {"h2-18":1},
    "28": {"p-12":1},
    "29": {"12-5":1},
    "30": {"h1-2":1},
  },
  crops: {
    "radish": {id: "radish", name: "무", level: 4, seedPrice: 5, days: 1, harvest: 2, sellEach: 8},
    "carrot": {id: "carrot", name: "당근", level: 4, seedPrice: 6, days: 1, harvest: 2, sellEach: 9},
    "potato": {id: "potato", name: "감자", level: 7, seedPrice: 10, days: 2, harvest: 3, sellEach: 13},
    "tomato": {id: "tomato", name: "토마토", level: 10, seedPrice: 12, days: 2, harvest: 3, sellEach: 15},
    "corn": {id: "corn", name: "옥수수", level: 11, seedPrice: 14, days: 3, harvest: 3, sellEach: 21},
    "cabbage": {id: "cabbage", name: "양배추", level: 12, seedPrice: 15, days: 3, harvest: 2, sellEach: 32},
    "eggplant": {id: "eggplant", name: "가지", level: 13, seedPrice: 13, days: 2, harvest: 3, sellEach: 15},
    "pumpkin": {id: "pumpkin", name: "호박", level: 16, seedPrice: 20, days: 4, harvest: 2, sellEach: 44},
    "strawberry": {id: "strawberry", name: "딸기", level: 5, seedPrice: 7, days: 1, harvest: 3, sellEach: 7},
    "blueberry": {id: "blueberry", name: "블루베리", level: 6, seedPrice: 8, days: 2, harvest: 3, sellEach: 11},
    "wheat": {id: "wheat", name: "밀", level: 7, seedPrice: 6, days: 2, harvest: 3, sellEach: 8},
    "red-pepper": {id: "red-pepper", name: "피망", level: 14, seedPrice: 16, days: 3, harvest: 3, sellEach: 22},
    "watermelon": {id: "watermelon", name: "수박", level: 18, seedPrice: 22, days: 4, harvest: 1, sellEach: 60},
    "pineapple": {id: "pineapple", name: "파인애플", level: 20, seedPrice: 22, days: 4, harvest: 2, sellEach: 34},
    "grape": {id: "grape", name: "포도", level: 22, seedPrice: 20, days: 3, harvest: 3, sellEach: 22},
    "cotton": {id: "cotton", name: "목화", level: 24, seedPrice: 18, days: 3, harvest: 3, sellEach: 20},
  },
  bench: {
    level: 3,
    recipes: [
      {output: "d-1", level: 3, requiresBuilding: null, materials: {"05-1":1, "flower:4":2}, qty: 1, fee: 0},
      {output: "d-2", level: 3, requiresBuilding: null, materials: {"05-1":1, "flower:6":2}, qty: 1, fee: 0},
      {output: "d-3", level: 13, requiresBuilding: "13-7", materials: {"05-1":1, "flower:2":2}, qty: 1, fee: 0},
      {output: "d-4", level: 13, requiresBuilding: "13-7", materials: {"05-1":1, "flower:3":2}, qty: 1, fee: 0},
      {output: "d-5", level: 13, requiresBuilding: "13-7", materials: {"05-1":1, "flower:7":2}, qty: 1, fee: 0},
      {output: "d-6", level: 13, requiresBuilding: "13-7", materials: {"05-1":1, "flower:1":2}, qty: 1, fee: 0},
      {output: "d-7", level: 13, requiresBuilding: "13-7", materials: {"05-1":1, "flower:5":2}, qty: 1, fee: 0},
      {output: "d-8", level: 13, requiresBuilding: "13-7", materials: {"05-1":1, "flower:2":1, "flower:7":1}, qty: 1, fee: 0},
    ]
  },
  favours: [
    {id: "f01", name: "병에서 세 번 꺼내기", event: "generate", qty: 3, level: 1, reward: 10},
    {id: "f02", name: "두 쌍 합치기", event: "merge", qty: 2, level: 1, reward: 12},
    {id: "f03", name: "첫 손님 맞기", event: "serve", qty: 1, level: 1, reward: 12},
    {id: "f04", name: "병에서 여덟 번 꺼내기", event: "generate", qty: 8, level: 1, reward: 14},
    {id: "f05", name: "손님 셋 돕기", event: "serve", qty: 3, level: 1, reward: 16},
    {id: "f06", name: "네 쌍 합치기", event: "merge", qty: 4, level: 1, reward: 15},
    {id: "f07", name: "꽃밭에 물 주기", event: "waterFlower", qty: 1, level: 1, reward: 12},
    {id: "f08", name: "길 한 칸 놓기", event: "placePath", qty: 1, level: 1, reward: 12},
    {id: "f09", name: "화분 자리 정리", event: "placeDecor", qty: 1, level: 1, reward: 12},
    {id: "f10", name: "씨앗 한 알 심기", event: "plantCrop", qty: 1, level: 4, reward: 14},
    {id: "f11", name: "바구니 채우기", event: "harvestPlot", qty: 1, level: 4, reward: 16},
    {id: "f12", name: "점원에게 채소 건네기", event: "sellCropUnit", qty: 2, level: 4, reward: 16},
    {id: "f13", name: "꽃 한 송이 따기", event: "pickFlower", qty: 1, level: 2, reward: 15},
    {id: "f14", name: "모양돌 빚기", event: "craftStone", qty: 1, level: 3, reward: 18},
    {id: "f15", name: "장작 모으기", event: "chopWood", qty: 1, level: 10, reward: 16},
    {id: "f16", name: "카페 들르기", event: "visitCafe", qty: 1, level: 16, reward: 16},
  ],
  favoursPerDay: 3,
  cafe: 36,
  houseMovePrice: 0,
  // 12/09 사용자 "방 넓히기는 없애줘" → 21:40 "토끼 사무실에 방생성 다시 추가 젤리 500개 다른건 없고": 스위치를 나눠요(true/false만 바꾸면 다시 켜고 꺼요). 넓힌 방·만든 곁방은 그대로
  growOff: true, // 방 넓히기 숨김(섬 메뉴·토끼 사무실·고양이 공방·레벨 선물 칸 모두)
  createOff: false, // true면 방 만들기도 다시 숨겨요
  createOfficeOnly: true, // 방 만들기는 '토끼 사무실' 창에서만(섬 메뉴·토끼 옆 단추·고양이 공방·토끼 머리 위 표시엔 안 나와요)
  roomNow: true, // 곁방은 젤리만 내면 바로 생겨요(기다림·레벨 없음). 이미 짓던 공사는 원래 시간대로 끝나요
  signPrice: 10,
  saleUnits: 12,
  saleJelly: 120,
  story: [
    {id: "research", name: "연구실", level: 6, price: 620},
    {id: "shop", name: "상점", level: 10, price: 960},
  ],
  buildings: [
    {id: "13-7", name: "DIY 공방", level: 13, price: 780},
    {id: "13-2", name: "카페", level: 16, price: 1250},
    {id: "13-3", name: "그린하우스", level: 20, price: 1650},
    {id: "13-4", name: "풍차", level: 24, price: 1550},
  ],
  tools: [
    {id: "axe", name: "도끼", level: 1, price: 30}, // 12/10 사용자 '도끼는 상점에서, 젤리로 다들 싸게'
    {id: "shovel", name: "삽", level: 1, price: 20}, // 12/10 사용자 '삽도 팔아줘'
    {id: "hoe", name: "괭이", level: 1, price: 20}, // 12/10 사용자 '밭가는 기구 있어 밭갈게해': 괭이가 있어야 밭 갈기(값은 삽과 같게)
    {id: "bag", name: "가방", level: 10, price: 220},
    {id: "rod1", name: "낚싯대 1", level: 13, price: 100},
    {id: "rod2", name: "낚싯대 2", level: 16, price: 500},
    {id: "rod3", name: "낚싯대 3", level: 20, price: 1500},
  ],
  growth: [ // 12/08 사용자 '방 넓히기·방 만들기도 레벨로': 섬 고칠 곳(Lv1~10) 사이사이에 오게 당겼어요 — 넓히기 4·7·10·14·18, 곁방 8·12·16·20
    {id: "grow1", name: "본채 1단계", level: 4, price: 180},
    {id: "grow2", name: "본채 2단계", level: 7, price: 300},
    {id: "grow3", name: "본채 3단계", level: 10, price: 450},
    {id: "grow4", name: "본채 4단계", level: 14, price: 650},
    {id: "grow5", name: "본채 5단계", level: 18, price: 900},
  ],
  rooms: [ // 12/09 사용자 "젤리 500개 다른건 없고": 곁방 하나에 젤리 500개, 레벨 잠금 없음(옛 값: Lv8·650 / Lv12·950 / Lv16·1350 / Lv20·1800)
    {id: "sub1", name: "곁방 1", level: 1, price: 500},
    {id: "sub2", name: "곁방 2", level: 1, price: 500},
    {id: "sub3", name: "곁방 3", level: 1, price: 500},
    {id: "sub4", name: "곁방 4", level: 1, price: 500},
  ],
};
if (typeof module !== "undefined") module.exports = IslandEconomy;
