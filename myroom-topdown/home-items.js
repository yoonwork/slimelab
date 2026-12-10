// 11/24 사용자: 섬 상점에서 산 집 가구·실내 식물을 내 방에도 놓아요. 산 개수에서 섬·그린하우스에 놓은 개수를 뺀 만큼만 보관함에 나와요.
// 저장은 읽기만 해요(소유 slimelab.island.decor.v1). 방 배치는 방이 쓰던 저장(home:물건:번호)에 그대로.
(function () {
  const T = {"h1-1": ["원목 침대", 74, "bed", 210, 289], "h1-2": ["원목 2인 소파", 86, "seat", 299, 178], "h1-3": ["원목 1인 소파", 62, "seat", 260, 226], "h1-4": ["원목 커피 테이블", 60, "table", 304, 218], "h1-5": ["원목 책상", 74, "table", 304, 279], "h1-6": ["원목 의자", 36, "seat", 145, 206], "h1-7": ["원목 책장", 60, "storage", 220, 234], "h1-8": ["원목 옷장", 62, "storage", 222, 234], "h1-9": ["원목 서랍장", 60, "storage", 272, 306], "h1-10": ["원목 협탁", 34, "table", 148, 229], "h1-11": ["원목 스탠드 조명", 26, "light", 101, 242], "h1-12": ["원목 둥근 러그", 92, "rug", 238, 230], "h1-13": ["원목 네모 러그", 112, "rug", 329, 197], "h1-14": ["원목 식탁", 78, "table", 294, 226], "h1-15": ["원목 TV장", 80, "storage", 297, 212], "h1-16": ["원목 화분", 40, "prop", 197, 220], "h2-1": ["빈티지 침대", 74, "bed", 216, 299], "h2-2": ["빈티지 2인 소파", 86, "seat", 308, 197], "h2-3": ["빈티지 1인 소파", 62, "seat", 260, 226], "h2-4": ["빈티지 커피 테이블", 60, "table", 311, 239], "h2-5": ["빈티지 책상", 74, "table", 311, 298], "h2-6": ["빈티지 의자", 36, "seat", 142, 209], "h2-7": ["빈티지 책장", 60, "storage", 213, 242], "h2-8": ["빈티지 옷장", 62, "storage", 199, 239], "h2-9": ["빈티지 서랍장", 60, "storage", 283, 308], "h2-10": ["빈티지 협탁", 34, "table", 146, 227], "h2-11": ["빈티지 스탠드 조명", 26, "light", 107, 234], "h2-12": ["빈티지 둥근 러그", 92, "rug", 241, 238], "h2-13": ["빈티지 네모 러그", 112, "rug", 308, 188], "h2-14": ["빈티지 식탁", 78, "table", 290, 239], "h2-15": ["빈티지 TV장", 80, "storage", 326, 214], "h2-16": ["빈티지 화분", 40, "prop", 184, 208], "h3-1": ["화이트 침대", 74, "bed", 218, 304], "h3-2": ["화이트 2인 소파", 86, "seat", 295, 186], "h3-3": ["화이트 1인 소파", 62, "seat", 260, 226], "h3-4": ["화이트 커피 테이블", 60, "table", 315, 247], "h3-5": ["화이트 책상", 74, "table", 311, 293], "h3-6": ["화이트 의자", 36, "seat", 143, 198], "h3-7": ["화이트 책장", 60, "storage", 224, 240], "h3-8": ["화이트 옷장", 62, "storage", 179, 238], "h3-9": ["화이트 서랍장", 60, "storage", 289, 312], "h3-10": ["화이트 협탁", 34, "table", 136, 213], "h3-11": ["화이트 스탠드 조명", 26, "light", 92, 223], "h3-12": ["화이트 둥근 러그", 92, "rug", 253, 227], "h3-13": ["화이트 네모 러그", 112, "rug", 292, 187], "h3-14": ["화이트 식탁", 78, "table", 272, 209], "h3-15": ["화이트 TV장", 80, "storage", 303, 205], "h3-16": ["화이트 화분", 40, "prop", 184, 202], "11-1": ["몬스테라", 38, "prop", 230, 200], "11-2": ["극락조화", 40, "prop", 230, 195], "11-3": ["호접란", 36, "prop", 230, 192], "11-4": ["깔라만시", 38, "prop", 215, 200], "11-5": ["레몬 화분", 38, "prop", 213, 200], "11-6": ["부겐빌레아", 40, "prop", 230, 179], "11-7": ["시계꽃", 38, "prop", 221, 200], "11-8": ["만데빌라", 38, "prop", 224, 200], "11-9": ["호야", 38, "prop", 230, 193], "11-10": ["플룸바고", 38, "prop", 230, 189], "11-11": ["보스턴고사리", 42, "prop", 230, 178], "11-12": ["동글 선인장", 28, "prop", 152, 200], "11-13": ["다육이 모음", 44, "prop", 230, 157], "11-14": ["바나나나무", 46, "prop", 230, 178], "11-15": ["망고나무", 44, "prop", 230, 189], "11-16": ["파리지옥", 38, "prop", 230, 192], "12-1": ["화분 선반", 61, "storage", 230, 226], "12-2": ["걸이 화분", 42, "table", 190, 230], "12-3": ["유리 테라리움", 42, "prop", 192, 230], "12-4": ["라탄 안락의자", 48, "seat", 222, 230], "12-5": ["티테이블", 46, "table", 213, 230], "12-6": ["분무기와 의자", 30, "table", 134, 230], "12-7": ["수련 수조", 53, "prop", 230, 203], "12-8": ["덩굴 격자", 44, "prop", 224, 230], "12-9": ["원예 작업대", 61, "storage", 230, 225], "h1-17": ["원목 커튼 창문", 86, "wall", 320, 266], "h1-18": ["원목 풍경 액자", 58, "wall", 320, 219], "h1-19": ["원목 작은 액자 셋", 56, "wall", 251, 176], "h1-20": ["원목 벽시계", 30, "wall", 184, 189], "h1-21": ["원목 벽 선반", 66, "wall", 295, 197], "h1-22": ["원목 둥근 거울", 36, "wall", 191, 195], "h1-23": ["원목 걸이 화분", 32, "wall", 149, 245], "h1-24": ["원목 화장대", 60, "table", 245, 242], "h1-25": ["원목 싱크대", 88, "storage", 313, 223], "h1-26": ["원목 냉장고", 44, "storage", 134, 212], "h1-27": ["원목 찬장", 84, "storage", 303, 226], "h1-28": ["원목 창가 벤치", 92, "seat", 320, 172], "h1-29": ["원목 바구니 수납장", 84, "storage", 311, 151], "h1-30": ["원목 빨래 바구니", 38, "prop", 208, 167], "h1-31": ["원목 동그란 스툴", 28, "seat", 160, 180], "h1-32": ["원목 턴테이블", 48, "prop", 206, 220], "h2-17": ["빈티지 커튼 창문", 86, "wall", 268, 219], "h2-18": ["빈티지 풍경 액자", 58, "wall", 239, 180], "h2-19": ["빈티지 작은 액자 셋", 56, "wall", 250, 188], "h2-20": ["빈티지 벽시계", 30, "wall", 203, 206], "h2-21": ["빈티지 벽 선반", 66, "wall", 315, 189], "h2-22": ["빈티지 둥근 거울", 36, "wall", 198, 203], "h2-23": ["빈티지 걸이 화분", 32, "wall", 164, 228], "h2-24": ["빈티지 화장대", 60, "table", 213, 228], "h2-25": ["빈티지 싱크대", 88, "storage", 320, 221], "h2-26": ["빈티지 냉장고", 44, "storage", 140, 228], "h2-27": ["빈티지 찬장", 84, "storage", 320, 223], "h2-28": ["빈티지 창가 벤치", 92, "seat", 320, 173], "h2-29": ["빈티지 바구니 수납장", 84, "storage", 320, 143], "h2-30": ["빈티지 빨래 바구니", 38, "prop", 204, 170], "h2-31": ["빈티지 동그란 스툴", 28, "seat", 173, 181], "h2-32": ["빈티지 턴테이블", 48, "prop", 231, 205], "h3-17": ["화이트 커튼 창문", 86, "wall", 320, 268], "h3-18": ["화이트 풍경 액자", 58, "wall", 320, 222], "h3-19": ["화이트 작은 액자 셋", 56, "wall", 235, 190], "h3-20": ["화이트 벽시계", 30, "wall", 177, 177], "h3-21": ["화이트 벽 선반", 66, "wall", 291, 184], "h3-22": ["화이트 둥근 거울", 36, "wall", 197, 208], "h3-23": ["화이트 걸이 화분", 32, "wall", 146, 243], "h3-24": ["화이트 화장대", 60, "table", 239, 251], "h3-25": ["화이트 싱크대", 88, "storage", 320, 207], "h3-26": ["화이트 냉장고", 44, "storage", 136, 221], "h3-27": ["화이트 찬장", 84, "storage", 313, 226], "h3-28": ["화이트 창가 벤치", 92, "seat", 320, 181], "h3-29": ["화이트 바구니 수납장", 84, "storage", 296, 148], "h3-30": ["화이트 빨래 바구니", 38, "prop", 186, 164], "h3-31": ["화이트 동그란 스툴", 28, "seat", 154, 168], "h3-32": ["화이트 턴테이블", 48, "prop", 174, 228], "w-1": ["황동 벽등", 34, "wall", 190, 191], "w-2": ["촛불 벽등", 44, "wall", 225, 178], "w-3": ["모자 걸이", 56, "wall", 258, 198], "w-4": ["코르크 보드", 54, "wall", 242, 187], "w-5": ["사진 줄조명", 62, "wall", 258, 150], "w-6": ["마크라메", 38, "wall", 191, 245], "w-7": ["말린 꽃다발", 34, "wall", 175, 240], "w-8": ["벽 기타", 26, "wall", 108, 238], "w-9": ["찻잔 걸이", 58, "wall", 260, 146], "w-10": ["양념 선반", 58, "wall", 260, 194], "w-11": ["벽걸이 TV", 64, "wall", 254, 159], "w-12": ["에어컨", 62, "wall", 260, 102], "w-13": ["꽃 화분 창문", 46, "wall", 212, 238], "w-14": ["장식 접시 셋", 50, "wall", 245, 221], "w-15": ["하트 거울", 38, "wall", 210, 227], "w-16": ["나비 액자", 34, "wall", 212, 181], "w-17": ["아이비 바구니", 44, "wall", 245, 237], "w-18": ["육각 선반", 56, "wall", 260, 206], "w-19": ["수건걸이", 46, "wall", 244, 177], "w-20": ["고양이 그림", 30, "wall", 192, 205], "p-1": ["고무나무", 34, "prop", 155, 210], "p-2": ["산세베리아", 26, "prop", 132, 210], "p-3": ["화분 세 개", 62, "prop", 255, 196], "p-4": ["화분 사다리", 44, "prop", 174, 210], "p-5": ["올리브 화분", 40, "prop", 187, 210], "p-6": ["바닥 쿠션", 50, "prop", 255, 196], "p-7": ["니트 푸프", 34, "prop", 224, 181], "p-8": ["담요 사다리", 34, "prop", 155, 210], "p-9": ["책 더미와 머그", 28, "prop", 232, 191], "p-10": ["잡지꽂이", 38, "prop", 224, 197], "p-11": ["곰 인형", 30, "prop", 189, 210], "p-12": ["고양이 방석", 42, "prop", 255, 181], "p-13": ["뜨개 바구니", 34, "prop", 226, 210], "p-14": ["한지 조명", 28, "light", 143, 210], "p-15": ["가리개", 62, "prop", 255, 206], "p-16": ["코트 걸이", 28, "prop", 115, 210], "p-17": ["트렁크와 꽃", 44, "prop", 191, 210], "p-18": ["양털 러그", 48, "rug", 184, 210], "p-19": ["긴 러그", 36, "rug", 106, 210], "p-20": ["우산꽂이", 20, "prop", 107, 210]};
  window.SlimeHome = { T, add(items, json, saved, where = {}) {
    const st = json('slimelab.island.decor.v1'); if (!st || typeof st !== 'object') return;
    const used = (id) => [].concat(st.put || [], st.gh || []).filter((p) => Array.isArray(p) && p[0] === id).length;
    // 방 차례: 내 방 → 옆방 1~4. 앞 방이 먼저 갖고, 남은 만큼 이 방에(같은 물건을 두 방이 가진다고 적혀 있어도 사라지지 않게)
    const spots = [where.main, 'sub1', 'sub2', 'sub3', 'sub4'].map((k, i) => (i ? json('slimelab.topdown.' + k + '.v2') : k && json(k)) || {}), at = where.sub || 0;
    const claims = (v, id) => Object.keys(v.items || {}).filter((q) => q.startsWith('home:' + id + ':') && v.items[q] && !v.items[q].stored).length;
    const share = (id, all) => { let left = all; for (let i = 0; i < at; i++) left -= Math.min(claims(spots[i], id), left); const mine = Math.min(claims(saved || {}, id), left); let rest = left - mine; for (let i = at + 1; i < spots.length; i++) rest -= Math.min(claims(spots[i], id), rest); return mine + rest; };
    for (const id in T) {
      const own = Number(st.own && st.own[id]) || 0, n = Math.min(24, share(id, Math.max(0, own - used(id)))); if (!(n > 0)) continue;
      const [name, w, category, iw, ih] = T[id], k = Number(id.split('-')[1]), home = id[0] === 'h';
      const e = { name, product: 'home/' + id, art: 'new', w, x: 192, y: 240, img: '../island/art/shop/' + id + '.webp', size: [iw, ih], turnable: true, stored: true, borrowed: 'home', category };
      if (category === 'rug') e.layer = 'rug';
      if (category === 'wall') { e.layer = 'wall'; e.y = 99; e.turnable = false; }
      if (category === 'storage' || home && [5, 24].includes(k) || home && k === 16 || id === 'p-15' || id === 'p-8') e.depth = Math.min(.33, 11 / (w * ih / iw)); // 11/24 사용자: 냉장고·장·책장이 뒷벽에 딱 붙게(발 놓이는 깊이를 얕게)
      if (home && k === 1) { e.bedding = [.5, .42]; e.depth = .6; }
      if (home && (k === 2 || k === 3) || id === '12-4') e.seat = [.5, .7]; if (home && k === 3) { e.seat = [.5, .8]; e.layoutRevision = 1; }
      if (home && (k === 28 || k === 31)) e.seat = [.5, k === 28 ? .7 : .55];
      if (home && k === 6) { e.seat = [.5, .62]; e.facing = 'up'; e.backEdge = [[.06, 0], [.94, 0], [.94, .5], [.06, .5]]; }
      // 방에 놓아 둔 번호부터 쓰고 나머지를 채워요(하나를 섬에 놓아도 방의 것이 사라지지 않게)
      const kept = Object.keys((saved && saved.items) || {}).filter((q) => q.startsWith('home:' + id + ':') && saved.items[q] && !saved.items[q].stored).map((q) => Number(q.split(':')[2])).filter((v) => v > 0 && v < 99).sort((a, b) => a - b).slice(0, n);
      for (let i = 1; kept.length < n; i++) if (!kept.includes(i)) kept.push(i);
      for (const i of kept) items['home:' + id + ':' + i] = { ...e };
    }
  } };
})();

// Recheck the live draft under the same lock used for yard and greenhouse drops.
document.addEventListener('DOMContentLoaded',()=>{
  const room=window.__room;
  if(!room||window.inShopRoom)return;
  const original=room.save;
  function commit(){
    const read=k=>JSON.parse(localStorage.getItem(k)||'null');
    const main=MyRoomTheme.layout(MyRoomTheme.active()||({98:'classic',aqua:'aqua',aero:'aero'})[localStorage.getItem('slime-skin')]||'pink');
    const layouts=new Set([main,...[1,2,3,4].map(i=>'slimelab.topdown.sub'+i+'.v2')]);
    layouts.delete(room.saveKey);
    const used={}, count=id=>used[id]=(used[id]||0)+1;
    try{
      const decor=read('slimelab.island.decor.v1')||{};
      for(const p of [...decor.put||[],...decor.gh||[]])count(p[0]);
      for(const k of layouts)for(const [key,p] of Object.entries(read(k)?.items||{}))
        if(key.startsWith('home:')&&p&&!p.stored)count(key.split(':')[1]);
      for(const key of Object.keys(room.config)){
        if(!key.startsWith('home:')||room.state(key)?.stored)continue;
        const id=key.split(':')[1];
        if(count(id)>(decor.own?.[id]||0))throw Error();
      }
    }catch{
      document.getElementById('hint').textContent=SlimeTr('가구 수량이 바뀌었어요. 다른 곳에 놓인 가구를 보관해 주세요.');
      return false;
    }
    return original();
  }
  room.save=()=>navigator.locks?navigator.locks.request('slimelab.island.economy',commit):commit();
  document.getElementById('save').onclick=room.save;
});
