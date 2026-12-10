/* 12/3 사용자(지피티와 정리한 기획): 식물원 — 토끼 박사가 주워 온 물건으로 혼자 꾸민 엉성한 식물원을
   머지로 만든 아이템을 건네서 하나씩 예쁜 물건으로 바꿔요.
   12/5 사용자 "딱 이대로, 하나하나 제작": 사용자가 준 엉망/꾸민 그림을 보고 지피티가 빈 방(room.webp)과 물건 20개를
   낡은 것·예쁜 것 따로 그렸어요(pix/gh3/old-*.webp, new-*.webp). 자리·크기는 원래 그림에서 찾아 맞췄어요(o/n = 왼쪽%, 위%, 폭%).
   진행 저장: lab.gh = {v:2, done:[id...], intro:1, gift, fin}. 예전 8개 id는 그대로 써서 저장이 이어져요. */
(() => {
  const H = window.__srGH, root = document.getElementById('slime-research');
  if (!H || !root) return;
  const tr = (t) => (H.tr ? H.tr(t) : t);
  const G = 'img/research/pix/gh3/', S = 'island/art/shop/';
  const MISSIONS = [
    { id: "bucket", old: "빈 나무통", neu: "토마토 통", o: [4.47, 46.97, 8.61], n: [3.99, 46.17, 8.93],
      need: [["pinkS2", 2]], ask: "통이 텅 비었어요… 뭐라도 담아 볼까요?", done: "토마토가 한가득이에요!" },
    { id: "box", old: "낡은 나무 상자", neu: "토마토 상자", o: [4.15, 60.61, 11.96], n: [2.55, 58.05, 11.64],
      need: [["pinkS2", 1], ["pinkT1", 1]], ask: "나무 상자가 비뚤어졌어요. 판자도 빠졌고요…", done: "튼튼한 상자에 토마토까지 담겼어요!" },
    { id: "bed2", old: "새싹 화단", neu: "상추 화단", o: [40.19, 39.71, 19.94], n: [40.03, 39.23, 18.98],
      need: [["waterS2", 1], ["pinkS2", 1]], ask: "새싹이 세 개만 났어요. 더 키워 봐요!", done: "상추가 동글동글 자랐어요!" },
    { id: "crate", old: "거미줄 책장", neu: "꽃 책장", o: [2.87, 12.76, 25.84], n: [3.67, 11.16, 24.56],
      need: [["pinkS3", 1], ["waterS2", 1]], ask: "책장에 거미줄이 잔뜩이에요… 화분도 텅 비었고요.", done: "책이랑 꽃이 가득한 책장이 됐어요!" },
    { id: "twigs", old: "막대기 화분", neu: "레몬 나무", o: [44.34, 21.26, 11.96], n: [44.66, 19.94, 11.64],
      need: [["greenS2", 2]], ask: "마른 막대기를 꽂아 뒀는데… 나무처럼 보일까요?", done: "레몬 나무예요! 레몬이 주렁주렁~" },
    { id: "bed1", old: "시든 화단", neu: "토마토 화단", o: [18.18, 39.55, 18.66], n: [18.02, 38.92, 19.78],
      need: [["greenS3", 1], ["pinkS3", 1]], ask: "왼쪽 화단은 다 시들어 버렸어요.", done: "토마토가 빨갛게 익었어요!" },
    { id: "chair", old: "낡은 탁자", neu: "체크무늬 탁자", o: [4.15, 68.58, 28.23], n: [3.35, 69.22, 28.23],
      need: [["nightS2", 1], ["pinkS3", 1]], ask: "탁자에 낡은 천만 덮어 뒀어요. 화분도 깨졌고요…", done: "체크 식탁보에 책이랑 화분까지! 예뻐요." },
    { id: "bottle", old: "잡초 울타리", neu: "수국 울타리", o: [1.91, 90.57, 35.89], n: [1.91, 89.16, 35.89],
      need: [["cloudS2", 1], ["greenS3", 1]], ask: "울타리에 잡초만 무성해요.", done: "수국이 몽글몽글 피었어요!" },
    { id: "bed3", old: "마른 화단", neu: "딸기 화단", o: [61.24, 39.55, 20.26], n: [61.56, 39.23, 19.62],
      need: [["pinkS4", 1], ["honeyS2", 1]], ask: "오른쪽 화단은 잎이 다 말라 버렸어요.", done: "딸기가 송골송골 열렸어요!" },
    { id: "glass", old: "금 간 유리장", neu: "꽃 온실", o: [29.51, 16.59, 14.67], n: [29.67, 16.59, 14.67],
      need: [["blossomS2", 1], ["greenS3", 1]], ask: "작은 온실 유리가 깨지고 거미줄까지 쳤어요…", done: "꽃이 가득한 작은 온실이에요!" },
    { id: "table", old: "먼지 쌓인 작업대", neu: "씨앗 작업대", o: [55.82, 17.07, 27.59], n: [55.82, 18.82, 27.59],
      need: [["candyS3", 1], ["nightS3", 1]], ask: "작업대에 먼지가 수북해요. 칠판 그림도 엉망이고요…", done: "씨앗 작업대! 새싹 모판도 생겼어요." },
    { id: "drawer", old: "낡은 서랍장", neu: "꽃병 서랍장", o: [83.81, 18.34, 12.12], n: [84.45, 15.63, 12.12],
      need: [["lemonS2", 1], ["cloudS3", 1]], ask: "서랍장에 낡은 천을 덮어 뒀더니 더 지저분해요…", done: "서랍장 위에 꽃병이 생겼어요!" },
    { id: "bed4", old: "시든 화단", neu: "해바라기 화단", o: [20.1, 54.94, 15.63], n: [19.3, 53.67, 17.22],
      need: [["lemonS3", 1], ["honeyS3", 1]], ask: "아랫줄 화단도 시들시들해요.", done: "해바라기가 활짝 피었어요!" },
    { id: "bed5", old: "새싹 화단", neu: "튤립 화단", o: [41.63, 54.78, 16.27], n: [39.87, 54.31, 19.94],
      need: [["forestS2", 1], ["blossomS3", 1]], ask: "여기도 새싹 몇 개뿐이에요.", done: "튤립이 쏙쏙 올라왔어요!" },
    { id: "basin", old: "이끼 낀 분수", neu: "맑은 분수", o: [38.28, 68.1, 22.81], n: [35.41, 67.15, 27.27],
      need: [["shellS3", 1], ["waterS4", 1]], ask: "분수에 이끼가 껴서 물이 안 나와요.", done: "졸졸졸~ 분수 소리 좋아요." },
    { id: "fence", old: "잡초 울타리", neu: "꽃 울타리", o: [61.4, 90.33, 35.89], n: [61.4, 89.4, 35.89],
      need: [["sunsetS3", 1], ["forestS3", 1]], ask: "이쪽 울타리도 잡초투성이예요.", done: "꽃 울타리가 됐어요!" },
    { id: "bed6", old: "마른 화단", neu: "라벤더 화단", o: [63.8, 54.78, 17.54], n: [62.36, 54.15, 19.62],
      need: [["snowS3", 1], ["blossomS4", 1]], ask: "이 화단은 완전히 말라 버렸어요.", done: "보랏빛 라벤더! 향기 좋아요~" },
    { id: "sofa", old: "해진 소파", neu: "아늑한 소파", o: [67.46, 71.13, 18.18], n: [65.55, 70.18, 20.26],
      need: [["candyS4", 1], ["sunsetS3", 1]], ask: "소파 천이 다 해졌어요. 쉬고 싶은데…", done: "푹신한 소파! 고양이가 벌써 낮잠 자네요." },
    { id: "lamp", old: "거미줄 등불 탁자", neu: "등불 탁자", o: [82.93, 73.21, 13.08], n: [82.93, 72.25, 12.76],
      need: [["nightS4", 1], ["snowS3", 1]], ask: "등불 탁자에 거미줄이… 책도 바닥에 굴러다녀요.", done: "등불이 따뜻하게 켜졌어요!" },
    { id: "pot", old: "흐린 연못", neu: "연꽃 연못", o: [81.66, 37.96, 16.43], n: [81.02, 37.0, 17.54],
      need: [["rainbowS3", 1], ["shellS4", 1]], ask: "연못 물이 흐리고 잡초투성이예요.", done: "연꽃이 피었어요!" },
  ];
  /* 12/5 사용자 '토마토 통 바꾸는 거 그런 거 말고, 젤리로 해줘'(식물원에서 새 걸로 교체하는 것): 안쪽도 마당처럼 젤리로 사요.
     슬라임 건네기(need)는 안 써요. 값은 임시값(40부터 10씩, 합 2700) — 사용자가 정해 주면 바꿔요 */
  MISSIONS.forEach((m, i) => { m.price = 40 + i * 10; });
  const N = MISSIONS.length, BY = Object.fromEntries(MISSIONS.map((m) => [m.id, m]));
  const INTRO = ['짜잔! 제가 식물원을 꾸며 봤어요!', '주변에 있는 물건들을 모아서 꾸몄는데요…', '음… 뭔가 조금 이상하죠?', '우리 함께 예쁜 식물원으로 만들어 볼래요?'];
  // ── 12/5 밖(마당): 사용자 "식물원 밖은 집처럼 위에서 본 야외", "전체를 하나씩 바꿔 주는 걸로", "지피티로 하나하나".
  // 지피티가 그린 방치된 마당과 깨끗한 마당(yard/yard.webp)의 다른 부분만 구역 13개로 오려 낡은 조각(yard/old-out-<id>.webp)을 만들고,
  // 새 물건은 지피티가 하나씩 따로 그렸어요. o = 낡은 조각 [왼쪽%, 위%, 폭%], n = [[그림, 가운데%, 바닥%, 폭%], ...].
  // 값은 연구소 젤리(임시값, 합 2980). 진행 저장: lab.gh.out = [id...], 처음 나가 봤는지 lab.gh.yi
  const Y = G + 'yard/';
  const YARD = [
    { id: "house", old: "덩굴 덮인 온실", neu: "깨끗한 온실", price: 100, o: [7.72, 0.68, 87.85], n: [["winbox", 31.0, 28.27, 14.42], ["winbox", 69.1, 28.27, 14.42]],
      ask: "온실이 덩굴이랑 먼지로 뒤덮였어요. 먼저 깨끗이 닦아 볼까요?", done: "온실이 반짝반짝해졌어요!" },
    { id: "bedL", old: "깨진 화분", neu: "장미 수국 꽃밭", price: 120, o: [0.0, 4.32, 35.02], n: [["bedRose", 20.6, 33.83, 25.75]],
      ask: "문 옆에 깨진 화분이 굴러다녀요.", done: "장미랑 수국이 피었어요!" },
    { id: "bedR", old: "낡은 나무상자", neu: "튤립 꽃밭", price: 140, o: [56.85, 5.19, 41.4], n: [["bedTulip", 79.3, 33.83, 25.75]],
      ask: "오른쪽엔 낡은 상자랑 잡초뿐이에요.", done: "튤립이 줄지어 피었어요!" },
    { id: "treeL", old: "휑한 흙바닥", neu: "벚나무", price: 160, o: [0.0, 32.47, 22.66], n: [["cherry", 9.78, 44.44, 20.6]],
      ask: "왼쪽 흙바닥이 너무 휑해요.", done: "벚꽃이 활짝 폈어요!" },
    { id: "treeR", old: "잡초 덤불", neu: "사과나무", price: 180, o: [82.8, 33.09, 17.2], n: [["apple", 90.63, 44.44, 19.57]],
      ask: "여기는 잡초가 무성해요.", done: "사과가 주렁주렁 열렸어요!" },
    { id: "benchL", old: "잡초", neu: "나무 벤치", price: 200, o: [25.95, 45.93, 18.85], n: [["benchWood", 24.2, 48.77, 18.02]],
      ask: "앉아서 쉴 곳이 없네요.", done: "나무 벤치에서 쉬어 가요!" },
    { id: "benchR", old: "잡초", neu: "하얀 벤치", price: 220, o: [61.48, 40.25, 19.36], n: [["benchWhite", 75.7, 48.77, 18.54]],
      ask: "이쪽에도 벤치가 있으면 좋겠어요.", done: "하얀 벤치가 예뻐요!" },
    { id: "lamps", old: "어두운 길", neu: "가로등 돌길", price: 240, o: [33.68, 33.15, 29.87], n: [["lamp", 39.65, 46.91, 4.74], ["lamp", 60.25, 46.91, 4.74], ["stone", 49.95, 34.88, 6.39], ["stone", 49.95, 39.81, 6.39], ["stone", 49.95, 44.75, 6.39]],
      ask: "밤에는 길이 깜깜하겠어요.", done: "가로등이 길을 밝혀 줘요!" },
    { id: "lav", old: "울퉁불퉁 길", neu: "라벤더 길", price: 260, o: [39.34, 55.06, 27.39], n: [["lavender", 40.68, 55.86, 10.71], ["lavender", 59.22, 55.86, 10.71], ["lavender", 40.68, 62.35, 10.71], ["lavender", 59.22, 62.35, 10.71], ["stone", 49.95, 49.69, 6.39], ["stone", 49.95, 54.63, 6.39], ["stone", 49.95, 59.57, 6.39], ["stone", 49.95, 64.51, 6.39]],
      ask: "길이 울퉁불퉁하고 심심해요.", done: "라벤더 향기가 나요!" },
    { id: "fount", old: "흙구덩이", neu: "분수", price: 300, o: [0.0, 56.05, 31.62], n: [["fountain", 23.17, 71.91, 22.14]],
      ask: "왼쪽에 흙구덩이가 파여 있어요.", done: "분수에서 물이 퐁퐁 솟아요!" },
    { id: "para", old: "마른 흙밭", neu: "파라솔 쉼터", price: 320, o: [60.97, 58.02, 39.03], n: [["parasol", 77.24, 71.91, 20.6]],
      ask: "오른쪽 흙밭은 햇볕이 뜨거워요.", done: "파라솔 아래서 차 한잔해요!" },
    { id: "flow", old: "잡초 길", neu: "꽃 덤불 길", price: 340, o: [41.3, 68.09, 26.98], n: [["bush", 12.36, 79.63, 9.27], ["bush", 35.02, 78.4, 8.24], ["bush", 64.88, 78.4, 8.24], ["bush", 88.05, 79.63, 9.27], ["sign", 27.81, 83.02, 6.39], ["stone", 49.95, 69.44, 6.39], ["stone", 49.95, 74.38, 6.39], ["stone", 49.95, 79.32, 6.39]],
      ask: "길가가 잡초투성이예요.", done: "꽃길이 됐어요!" },
    { id: "gate", old: "쓰러진 울타리", neu: "장미 아치문", price: 400, o: [0.0, 78.58, 99.38], n: [["fence", 9.78, 90.74, 13.18], ["fence", 22.86, 90.74, 13.18], ["fence", 35.94, 90.74, 13.18], ["fence", 63.95, 90.74, 13.18], ["fence", 77.03, 90.74, 13.18], ["fence", 90.11, 90.74, 13.18], ["arch", 49.95, 91.67, 24.2], ["stone", 49.95, 84.26, 6.39], ["stone", 49.95, 95.37, 6.39], ["stone", 49.95, 100.0, 6.39]],
      ask: "울타리가 다 쓰러졌어요. 마지막이에요!", done: "장미 아치문이 생겼어요!" },
  ];
  const NY = YARD.length, YBY = Object.fromEntries(YARD.map((m) => [m.id, m]));
  const YINTRO = '밖도 엉망이죠? 젤리로 한 군데씩 예쁘게 바꿔 봐요!';
  const game = () => H.getGame(), st = () => game().state;
  const gh = () => { const g = st().lab?.gh; return g && g.v === 2 ? g : { v: 2, done: [] }; };
  const isDone = (id) => gh().done.includes(id);
  const current = () => MISSIONS.find((m) => !isDone(m.id));
  const yDone = (id) => (gh().out || []).includes(id);
  const yCur = () => YARD.find((m) => !yDone(m.id));
  const jelly = () => st().jelly || 0;
  const have = (k) => { const s = st(); return s.tiles.filter((x) => x === k).length + (s.store || []).filter((x) => x === k).length; };
  const ready = (m) => (st().jelly || 0) >= m.price;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const itemName = (k) => (H.names && H.names[k]) || k;
  const itemPic = (k) => (H.art && H.art[k]) || '';

  const css = el('style');
  css.textContent = `
#srGhKey{position:absolute;z-index:20;margin:0;padding:0;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}
#srGhKey:active{transform:translateY(2px)}
#srGhKey::after{content:"";position:absolute;inset:-5px;background:url(${S}13-3.webp) center/contain no-repeat}
#srGhKey.can::before{content:"";position:absolute;right:-3px;top:-3px;width:9px;height:9px;border-radius:50%;background:#ff4f7e;box-shadow:0 0 0 2px #fff;z-index:2}
.gh-over{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;box-sizing:border-box;
 padding:max(12px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(14px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));
 background:linear-gradient(#fde7ec,#f9d6df 45%,#f6ccd8);color:#7a1f3f;font:700 15px/1.35 Galmuri11,sans-serif}
.gh-over[hidden]{display:none}
.gh-over *{box-sizing:border-box}
.gh-head{width:100%;max-width:460px;display:flex;align-items:center;gap:8px}
.gh-head h2{flex:1;margin:0;font-size:19px}
.gh-frame{border:solid transparent;border-width:8px;border-image:url(img/research/pix/ui/frame.webp) 30 fill / 8px stretch}
.gh-x{width:46px;height:44px;padding:0;color:#7a1f3f;font:inherit;font-size:18px;background:none;cursor:pointer}
.gh-x:active{transform:translateY(2px)}
.gh-bar{width:100%;max-width:460px;display:flex;align-items:center;gap:8px;font-size:13px}
.gh-bar span{flex:1;height:12px;border-radius:7px;background:#fff6f8;box-shadow:inset 0 0 0 2px #c45b86;overflow:hidden}
.gh-bar span b{display:block;height:100%;background:linear-gradient(#9fe08a,#5fbf5a);transition:width .5s}
.gh-scene{position:relative;width:min(100%,460px,calc(100dvh - 340px));aspect-ratio:1;flex:none;border-radius:6px;overflow:hidden;box-shadow:0 0 0 3px #95536d,0 6px 0 rgba(0,0,0,.1);background:#e9d6c8}
.gh-scene .room{position:absolute;inset:0;width:100%;height:100%}
.gh-scene button.o{position:absolute;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:filter .2s}
.gh-scene button.o img{display:block;width:100%;height:auto;pointer-events:none}
.gh-scene button.o.on{filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 4px #ffcf47) drop-shadow(0 0 2px #ffcf47)}
.gh-scene button.o.now::after{content:"!";position:absolute;left:50%;top:-14px;margin-left:-10px;width:20px;height:20px;border-radius:50%;background:#ff4f7e;color:#fff;font:700 14px/20px Galmuri11,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff;animation:ghBob 1s ease-in-out infinite}
.gh-scene button.o.fixed{cursor:default}
.gh-scene button.o.fixed::after{content:none}
@keyframes ghBob{50%{transform:translateY(-4px)}}
.gh-scene button.o.out{animation:ghOut .45s ease-in forwards}
.gh-scene button.o.pop{animation:ghPop .6s cubic-bezier(.3,1.6,.5,1)}
@keyframes ghOut{to{opacity:0;transform:scale(.3) rotate(-10deg)}}
@keyframes ghPop{0%{opacity:0;transform:scale(.3)}100%{opacity:1;transform:scale(1)}}
.gh-scene .spark{position:absolute;width:7%;aspect-ratio:1;background:url(img/research/pix/fx/sparkle.webp) 0 0/400% 100% no-repeat;animation:ghSpark .8s ease-out forwards;pointer-events:none;z-index:200}
@keyframes ghSpark{0%{opacity:0;transform:scale(.3)}30%{opacity:1}100%{opacity:0;transform:translateY(-20px) scale(1.3)}}
.gh-scene[hidden]{display:none}
.gh-tabs{display:flex;gap:4px}
.gh-tab{min-width:54px;height:40px;padding:0 8px 2px;color:#7a1f3f;font:inherit;font-size:15px;background:none;cursor:pointer;opacity:.5}
.gh-tab.on{opacity:1}
.gh-tab:active{transform:translateY(2px)}
.gh-tab[disabled]{cursor:default}
.gh-scene.yard{aspect-ratio:971/1620;width:min(100%,460px,calc((100dvh - 320px) * .6));background:#b5d65f;cursor:pointer}
.gh-scene .yo{position:absolute;height:auto;pointer-events:none}
.gh-scene .yo[hidden],.gh-scene .ni[hidden]{display:none}
.gh-scene .yo.out{animation:ghOut .45s ease-in forwards;transform-origin:50% 100%}
.gh-scene .yo.on{filter:drop-shadow(0 0 2px #fff) drop-shadow(0 0 4px #ffcf47)}
.gh-scene .ni{position:absolute;height:auto;transform:translate(-50%,-100%);transform-origin:50% 100%;pointer-events:none}
.gh-scene .ni.pop{animation:ghPopY .6s cubic-bezier(.3,1.6,.5,1)}
@keyframes ghPopY{0%{opacity:0;transform:translate(-50%,-100%) scale(.3)}100%{opacity:1;transform:translate(-50%,-100%) scale(1)}}
.gh-scene .ymark{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;background:#ff4f7e;color:#fff;font:700 14px/20px Galmuri11,sans-serif;text-align:center;box-shadow:0 0 0 2px #fff;animation:ghBob 1s ease-in-out infinite;pointer-events:none;z-index:900}
.gh-scene .ymark[hidden]{display:none}
.gh-price{display:inline-flex;align-items:center;gap:2px;margin-top:3px;padding:1px 6px 1px 2px;border-radius:7px;background:#fff6f8;box-shadow:inset 0 0 0 2px #6cc26a;color:#2f7a35;font-size:12px}
.gh-price.poor{box-shadow:inset 0 0 0 2px #e8a9c0;color:#a8336a}
.gh-price img{width:22px;height:22px;object-fit:contain}
.gh-talk{width:100%;max-width:460px;display:flex;align-items:center;gap:8px;min-height:64px}
.gh-talk img{width:60px;height:60px;object-fit:contain;flex:none;image-rendering:pixelated}
.gh-talk p{flex:1;margin:0;padding:6px 10px;font-size:14px;line-height:1.4;word-break:keep-all;white-space:pre-line}
.gh-task{width:100%;max-width:460px;display:flex;align-items:center;gap:8px;padding:4px 6px;min-height:76px}
.gh-task[hidden]{display:none}
.gh-swap{flex:none;display:flex;align-items:center;gap:2px}
.gh-swap img{width:40px;height:40px;object-fit:contain}
.gh-swap i{font-style:normal;font-size:13px;color:#a8336a}
.gh-mid{flex:1;min-width:0}
.gh-mid b{display:block;font-size:14px;word-break:keep-all}
.gh-need{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}
.gh-need span{display:flex;align-items:center;gap:2px;padding:1px 5px 1px 2px;border-radius:7px;background:#fff6f8;box-shadow:inset 0 0 0 2px #e8a9c0;font-size:12px}
.gh-need span.ok{box-shadow:inset 0 0 0 2px #6cc26a;color:#2f7a35}
.gh-need img{width:24px;height:24px;object-fit:contain}
.gh-go{flex:none;min-width:96px;height:52px;border:0;padding:0 10px 4px;color:#fff;font:inherit;font-size:16px;text-shadow:0 2px 0 #9b2c55;
 background:url(img/research/pix/ui/btn-complete.webp) center/100% 100% no-repeat;image-rendering:pixelated;cursor:pointer}
.gh-go:active{background-image:url(img/research/pix/ui/btn-complete-down.webp)}
.gh-go[disabled]{filter:grayscale(.85) opacity(.6)}
`;
  document.head.append(css);

  // 홈 단추 바로 아래(위 줄은 레벨이 오르면 단추가 많아져 번개 칸을 가려요)
  let key;
  function addKey() {
    const home = document.getElementById('srHome'), play = root.querySelector('.play');
    if (!home || !play || !home.getBoundingClientRect().width) return false;
    if (!key) {
      key = el('button'); key.id = 'srGhKey'; key.type = 'button'; key.setAttribute('aria-label', tr('식물원'));
      key.onclick = () => open(false); play.append(key);
      new ResizeObserver(fit).observe(play);
    }
    fit(); return true;
  }
  function fit() {
    const home = document.getElementById('srHome'), play = root.querySelector('.play');
    if (!home || !key) return;
    const h = home.getBoundingClientRect(), p = play.getBoundingClientRect(), cs = getComputedStyle(home);
    Object.assign(key.style, { left: (h.left - p.left) + 'px', top: (h.bottom - p.top + 6) + 'px', width: h.width + 'px', height: h.height + 'px',
      borderStyle: 'solid', borderColor: 'transparent', borderWidth: cs.borderTopWidth + ' ' + cs.borderRightWidth + ' ' + cs.borderBottomWidth + ' ' + cs.borderLeftWidth,
      borderImage: cs.borderImage, background: cs.backgroundColor === 'rgba(0, 0, 0, 0)' ? 'none' : cs.background, boxShadow: cs.boxShadow });
  }

  // 화면
  const over = el('div', 'gh-over'); over.hidden = true; over.setAttribute('role', 'dialog'); over.setAttribute('aria-label', tr('식물원'));
  const head = el('div', 'gh-head'), title = el('h2', '', tr('식물원')), x = el('button', 'gh-x gh-frame', '✕');
  x.type = 'button'; x.setAttribute('aria-label', tr('닫기')); x.onclick = () => close();
  const tabs = el('div', 'gh-tabs'), tIn = el('button', 'gh-tab gh-frame', tr('안')), tOut = el('button', 'gh-tab gh-frame', tr('밖'));
  tIn.type = tOut.type = 'button'; tIn.onclick = () => setSide('in'); tOut.onclick = () => setSide('out'); tabs.append(tIn, tOut);
  head.append(title, tabs, x);
  const bar = el('div', 'gh-bar'), track = el('span'), fill = el('b'), count = el('em');
  count.style.fontStyle = 'normal'; track.append(fill); bar.append(track, count);
  const scene = el('div', 'gh-scene'), room = el('img', 'room'); room.alt = '';
  scene.append(room);
  const talk = el('div', 'gh-talk'), face = el('img'), line = el('p', 'gh-frame');
  face.src = 'img/research/pix/chars/doctor.webp'; face.alt = ''; talk.append(face, line);
  const task = el('div', 'gh-task gh-frame');
  const yard = el('div', 'gh-scene yard'), ybg = el('img', 'room'); ybg.alt = ''; yard.hidden = true; yard.append(ybg);
  const ymark = el('i', 'ymark', '!'); ymark.hidden = true; yard.append(ymark);
  over.append(head, bar, scene, yard, talk, task);
  document.body.append(over);

  const objs = {};
  for (const m of MISSIONS) {
    const b = el('button', 'o'); b.type = 'button'; const im = el('img'); im.alt = ''; im.decoding = 'async'; b.append(im);
    b.onclick = () => { if (mode === 'intro' || isDone(m.id)) return; pick = m.id; said = ''; render(); };
    scene.append(b); objs[m.id] = b;
  }
  const yOld = {}, yNew = {};
  for (const m of YARD) {
    const o = el('img', 'yo'); o.alt = ''; o.decoding = 'async'; yard.append(o); yOld[m.id] = o;
    yNew[m.id] = m.n.map(() => { const n = el('img', 'ni'); n.alt = ''; n.decoding = 'async'; yard.append(n); return n; });
  }
  // 누른 곳에서 가장 가까운 '아직 안 바꾼 자리'를 골라요(낡은 조각 그림은 투명한 곳이 많아서 그림으로는 못 골라요)
  yard.onclick = (e) => {
    if (busy) return; const r = yard.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * 100, py = (e.clientY - r.top) / r.height * 100;
    let best = null, bd = 1e9;
    for (const m of YARD) { if (yDone(m.id)) continue; const a = spot(m), d = (a[0] - px) ** 2 + ((a[1] - py) * 1.67) ** 2; if (d < bd) { bd = d; best = m; } }
    if (best) { pick = best.id; said = ''; render(); }
  };
  // 물건이 놓일 자리(첫 물건의 가운데)
  function spot(m) {
    const [, x, y, w] = m.n[0], im = yNew[m.id][0], r = im.naturalWidth ? im.naturalHeight / im.naturalWidth : .8;
    return [x, y - w * r * (971 / 1620) / 2];
  }
  function paintYard() {
    if (!ybg.getAttribute('src')) { ybg.src = Y + 'yard.webp'; for (const m of YARD) { yOld[m.id].src = Y + 'old-out-' + m.id + '.webp'; yOld[m.id].onload = paintYard; m.n.forEach((q, i) => { yNew[m.id][i].src = Y + q[0] + '.webp'; yNew[m.id][i].onload = paintYard; }); } }
    const c = yCur(), sel = YBY[pick] && !yDone(pick) ? YBY[pick] : c;
    for (const m of YARD) {
      const d = yDone(m.id), o = yOld[m.id], r = o.naturalWidth ? o.naturalHeight / o.naturalWidth : 0;
      if (!o.classList.contains('out')) o.hidden = d;
      Object.assign(o.style, { left: m.o[0] + '%', top: m.o[1] + '%', width: m.o[2] + '%', zIndex: String(Math.round((m.o[1] + m.o[2] * r * (971 / 1620)) * 10)) });
      o.classList.toggle('on', side === 'out' && sel === m && YBY[pick] === m);
      m.n.forEach(([nm, x, yy, w], i) => { const n = yNew[m.id][i]; n.hidden = !d; Object.assign(n.style, { left: x + '%', top: yy + '%', width: w + '%', zIndex: nm === 'stone' ? '1' : String(Math.round(yy * 10)) }); });
    }
    if (sel) { const a = spot(sel); ymark.hidden = false; ymark.style.left = a[0] + '%'; ymark.style.top = a[1] + '%'; } else ymark.hidden = true;
    const n = (gh().out || []).length; fill.style.width = (Math.min(n, NY) / NY * 100) + '%'; count.textContent = Math.min(n, NY) + ' / ' + NY;
  }
  function ySparkle(m) {
    const a = spot(m);
    for (let i = 0; i < 5; i++) {
      const sp = el('i', 'spark'); sp.style.left = `calc(${a[0]}% + ${(i - 2) * 4}% - 3.5%)`; sp.style.top = `calc(${a[1]}% + ${(i % 2) * 4 - 4}%)`; sp.style.width = '11%';
      sp.style.animationDelay = (i * 0.1) + 's'; yard.append(sp);
      let f = 0; const t = setInterval(() => { sp.style.backgroundPosition = (f / 3 * 100) + '% 0'; if (++f > 3) clearInterval(t); }, 90);
      setTimeout(() => sp.remove(), 1300);
    }
  }
  function renderYard() {
    paintYard(); task.replaceChildren();
    const c = yCur();
    if (!c) {
      say(said || '마당까지 다 예뻐졌어! 고마워.');
      const sw = el('div', 'gh-swap'), im = el('img'); im.src = Y + 'arch.webp'; im.alt = ''; sw.append(im);
      const mid = el('div', 'gh-mid'); mid.append(el('b', '', tr('마당 완성')));
      const go = el('button', 'gh-go', tr('연구소로')); go.type = 'button'; go.onclick = () => close();
      task.append(sw, mid, go); return;
    }
    const m = YBY[pick] && !yDone(pick) ? YBY[pick] : c;
    say(said || m.ask);
    const sw = el('div', 'gh-swap'), a = el('img'), b = el('img'); a.src = Y + 'old-out-' + m.id + '.webp'; b.src = Y + m.n[0][0] + '.webp'; a.alt = b.alt = ''; sw.append(a, el('i', '', '▶'), b);
    const mid = el('div', 'gh-mid'); mid.append(el('b', '', tr(m.neu)));
    const ok = jelly() >= m.price, pr = el('span', 'gh-price' + (ok ? '' : ' poor')), ic = el('img'); ic.src = 'img/research/pix/ui/icon-jelly.webp'; ic.alt = '';
    pr.setAttribute('aria-label', tr('젤리') + ' ' + m.price); pr.append(ic, document.createTextNode(String(m.price))); mid.append(el('div', '', null)); mid.lastChild.append(pr);
    const go = el('button', 'gh-go', tr('바꾸기')); go.type = 'button'; go.disabled = busy || !ok; go.onclick = () => swapYard(m);
    task.append(sw, mid, go);
  }
  async function swapYard(m) {
    if (busy || yDone(m.id) || jelly() < m.price) return;
    busy = true; render();
    await H.act(() => {
      const s = st(); if ((s.jelly || 0) < m.price) return { ok: false, message: '' };
      const g = s.lab.gh && s.lab.gh.v === 2 ? s.lab.gh : (s.lab.gh = { v: 2, done: [], intro: 1 });
      g.out = Array.isArray(g.out) ? g.out : [];
      if (!g.out.includes(m.id)) { s.jelly -= m.price; g.out.push(m.id); }
      return { ok: true, event: 'greenhouse', message: '' };
    });
    if (yDone(m.id)) {
      const o = yOld[m.id]; o.classList.remove('on'); ymark.hidden = true; o.classList.add('out');
      await new Promise((r) => setTimeout(r, 430));
      o.classList.remove('out'); o.hidden = true;
      for (const n of yNew[m.id]) { n.hidden = false; n.classList.remove('pop'); void n.offsetWidth; n.classList.add('pop'); setTimeout(() => n.classList.remove('pop'), 650); }
      ySparkle(m);
      face.src = 'img/research/pix/chars/doctor-happy.webp'; setTimeout(() => { face.src = 'img/research/pix/chars/doctor.webp'; }, 1500);
      const nx = yCur(); pick = null;
      said = tr(m.done) + '\n' + (nx ? tr(nx.ask) : tr('우리 마당이 완성됐어요!'));
    }
    busy = false; render(); updateKey();
  }
  let side = 'in';
  function setSide(k) {
    if (mode === 'intro' || busy || side === k) return;
    side = k; pick = null; said = '';
    if (k === 'out' && !gh().yi) { said = YINTRO; H.act(() => { const s = st(); const g = s.lab.gh && s.lab.gh.v === 2 ? s.lab.gh : (s.lab.gh = { v: 2, done: [], intro: 1 }); g.yi = 1; return { ok: true, event: 'greenhouse', message: '' }; }); }
    render();
  }
  const pic = (m, d) => G + (d ? 'new-' : 'old-') + m.id + '.webp';
  function paintObj(m) {
    const b = objs[m.id], d = isDone(m.id), p = d ? m.n : m.o;
    if (room.getAttribute('src')) { const src = pic(m, d); if (b.firstChild.getAttribute('src') !== src) b.firstChild.src = src; }
    Object.assign(b.style, { left: p[0] + '%', top: p[1] + '%', width: p[2] + '%' });
    b.style.transformOrigin = '50% 100%';
    b.classList.toggle('fixed', d); b.setAttribute('aria-label', tr(d ? m.neu : m.old));
  }
  // 물건끼리 겹칠 때 아래쪽(앞)에 있는 게 위로 오게: 그림 비율로 바닥 위치를 구해요
  function zOrder() {
    for (const m of MISSIONS) { const b = objs[m.id], im = b.firstChild; const p = isDone(m.id) ? m.n : m.o; const r = im.naturalWidth ? im.naturalHeight / im.naturalWidth : 1; b.style.zIndex = String(Math.round((p[1] + p[2] * r) * 10)); }
  }
  function paint() {
    const c = current();
    for (const m of MISSIONS) { paintObj(m); objs[m.id].classList.toggle('now', mode !== 'intro' && c === m && !(BY[pick] && !isDone(pick))); objs[m.id].classList.toggle('on', mode !== 'intro' && pick === m.id && !isDone(m.id)); }
    if (BY[pick] && !isDone(pick)) objs[pick].classList.add('now');
    zOrder();
    const n = gh().done.length; fill.style.width = (Math.min(n, N) / N * 100) + '%'; count.textContent = Math.min(n, N) + ' / ' + N;
  }
  function sparkle(m) {
    const p = m.n;
    for (let i = 0; i < 5; i++) {
      const sp = el('i', 'spark'); sp.style.left = `calc(${p[0] + p[2] / 2}% + ${(i - 2) * 4}% - 3.5%)`; sp.style.top = `calc(${p[1]}% + ${(i % 2) * 6 + 2}%)`;
      sp.style.animationDelay = (i * 0.1) + 's'; scene.append(sp);
      let f = 0; const t = setInterval(() => { sp.style.backgroundPosition = (f / 3 * 100) + '% 0'; if (++f > 3) clearInterval(t); }, 90);
      setTimeout(() => sp.remove(), 1300);
    }
  }

  let mode = 'normal', introStep = 0, pick = null, busy = false, said = '';
  // 12/5 사용자: 토끼가 말할 때 섬처럼 '뽁뽁' 소리와 함께 한 글자씩. 같은 말을 다시 그리면(2초마다) 처음부터 다시 말하지 않아요
  let spoken = '';
  function say(t) {
    const s = tr(t); if (s === spoken && line.getAttribute('aria-label') === s) return; spoken = s;
    if (window.SlimeVoice && !over.hidden) SlimeVoice.speak(line, s); else { line.textContent = s; line.setAttribute('aria-label', s); }
  }
  function render() {
    tIn.classList.toggle('on', side === 'in'); tOut.classList.toggle('on', side === 'out'); tIn.disabled = tOut.disabled = mode === 'intro';
    tIn.setAttribute('aria-pressed', String(side === 'in')); tOut.setAttribute('aria-pressed', String(side === 'out'));
    scene.hidden = side !== 'in'; yard.hidden = side !== 'out';
    if (side === 'out') return renderYard();
    paint(); task.replaceChildren();
    if (mode === 'intro') {
      say(INTRO[introStep]);
      const sp = el('div', 'gh-mid'); const go = el('button', 'gh-go', tr(introStep < INTRO.length - 1 ? '다음' : '좋아!')); go.type = 'button';
      go.onclick = () => { if (introStep < INTRO.length - 1) { introStep++; render(); } else { mode = 'normal'; markIntro(); pick = null; render(); } };
      task.append(sp, go); return;
    }
    const c = current();
    if (!c) {
      say(said || '고마워요! 이제 이 식물원에서 꽃이랑 허브를 키워 봐요.');
      const sw = el('div', 'gh-swap'), im = el('img'); im.src = S + '13-3.webp'; im.alt = ''; sw.append(im);
      const mid = el('div', 'gh-mid'); mid.append(el('b', '', tr('식물원 완성')));
      const go = el('button', 'gh-go', tr('연구소로')); go.type = 'button'; go.onclick = () => close();
      task.append(sw, mid, go); return;
    }
    const m = BY[pick] && !isDone(pick) ? BY[pick] : c;
    say(said || m.ask);
    const sw = el('div', 'gh-swap'), a = el('img'), b = el('img'); a.src = G + 'old-' + m.id + '.webp'; b.src = G + 'new-' + m.id + '.webp'; a.alt = b.alt = ''; sw.append(a, el('i', '', '▶'), b);
    const mid = el('div', 'gh-mid'); mid.append(el('b', '', tr(m.neu)));
    const ok = ready(m), pr = el('span', 'gh-price' + (ok ? '' : ' poor')), ic = el('img'); ic.src = 'img/research/pix/ui/icon-jelly.webp'; ic.alt = '';
    pr.setAttribute('aria-label', tr('젤리') + ' ' + m.price); pr.append(ic, document.createTextNode(String(m.price))); mid.append(el('div', '', null)); mid.lastChild.append(pr);
    const go = el('button', 'gh-go', tr('바꾸기')); go.type = 'button'; go.disabled = busy || !ready(m); go.onclick = () => swap(m);
    task.append(sw, mid, go);
  }
  async function swap(m) {
    if (busy || isDone(m.id) || !ready(m)) return;
    busy = true; render();
    await H.act(() => {
      const s = st(); if ((s.jelly || 0) < m.price) return { ok: false, message: '' };
      const g = s.lab.gh && s.lab.gh.v === 2 ? s.lab.gh : (s.lab.gh = { v: 2, done: [], intro: 1 });
      if (!g.done.includes(m.id)) { s.jelly -= m.price; g.done.push(m.id); }
      if (MISSIONS.every((x) => g.done.includes(x.id)) && !g.fin && !g.gift) { g.fin = 1; s.diamonds += 10; if (!s.lab.decorDue) { s.lab.decorDue = '13-3'; g.gift = 2; } else g.gift = 1; }
      return { ok: true, event: 'greenhouse', message: '' };
    });
    busy = false;
    if (isDone(m.id)) {
      const b = objs[m.id]; b.classList.remove('on', 'now'); b.classList.add('out');
      await new Promise((r) => setTimeout(r, 430));
      b.classList.remove('out'); paintObj(m); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); sparkle(m);
      setTimeout(() => b.classList.remove('pop'), 650);
      face.src = 'img/research/pix/chars/doctor-happy.webp'; setTimeout(() => { face.src = 'img/research/pix/chars/doctor.webp'; }, 1500);
      const nx = current(); pick = null;
      said = tr(m.done) + '\n' + (nx ? tr(nx.ask) : tr('우리 식물원이 완성됐어요!'));
    }
    render(); updateKey();
  }
  function markIntro() {
    if (gh().intro) return;
    H.act(() => { const s = st(); const g = s.lab.gh && s.lab.gh.v === 2 ? s.lab.gh : { v: 2, done: [] }; g.intro = 1; s.lab.gh = g; return { ok: true, event: 'greenhouse', message: '' }; });
  }
  function open(intro) {
    mode = intro ? 'intro' : 'normal'; introStep = 0; pick = null; said = ''; if (intro) side = 'in';
    if (gh().gift === 1 && !st().lab.decorDue) H.act(() => { const s = st(); s.lab.decorDue = '13-3'; s.lab.gh.gift = 2; return { ok: true, event: 'greenhouse', message: '' }; });
    if (!room.getAttribute('src')) { room.src = G + 'room.webp'; for (const m of MISSIONS) { const im = objs[m.id].firstChild; im.onload = zOrder; } } // 그림은 처음 열 때 불러와요
    over.hidden = false; spoken = ''; render();
  }
  function close() { over.hidden = true; said = ''; spoken = ''; if (window.SlimeVoice) SlimeVoice.stop(); if (!gh().intro) markIntro(); updateKey(); }
  function updateKey() { if (key) key.classList.toggle('can', MISSIONS.some((m) => !isDone(m.id) && ready(m)) || YARD.some((m) => !yDone(m.id) && jelly() >= m.price)); }
  window.__gh = { open, close, swap: (id) => swap(BY[id]), swapYard: (id) => swapYard(YBY[id]), setSide, yard: YARD, missions: MISSIONS, state: () => gh(), over };

  const boot = () => {
    if (!addKey()) return setTimeout(boot, 300);
    // 12/5: 새로 시작하면 식물원 이야기가 튜토리얼(병 합치기) 위에 떠서 가렸어요 → 튜토리얼이 끝난 뒤에 한 번만 띄워요
    const introReady = () => !gh().intro && !st().tut && over.hidden;
    updateKey(); setInterval(() => { updateKey(); if (!over.hidden && !busy && mode !== 'intro') render(); if (introReady()) open(true); }, 2000);
    if (introReady()) open(true); // 처음 들어오면 박사의 엉성한 식물원 이야기부터
  };
  boot();
})();
