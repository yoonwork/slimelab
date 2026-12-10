// 12/06 섬 이야기 장소 — 머지판 젤리로 섬의 낡은 장소를 치우기 → 고치기 → 꾸미기.
// 기획: ~/Documents/Codex/섬스토리_청소리폼_1206/기획.md ('정한 숫자' 표). 그림: 아스트라(섬스토리_1월장소_1206, 숲속카페_처음나중_1206).
// 저장: slimelab.island.places.v1 (머지 저장 slime-starter-trial-v2 는 젤리·타일만 건드리고, 검사 validSave 를 깨는 새 칸은 넣지 않아요)
// 새 장소 더하기: PLACES 끝에 {id, name, art, stages, tasks, pick, ...} 를 채우면 공개일(2027-01-15부터 14일마다 금요일)에 저절로 보여요.
//   tasks 가 비어 있는 장소는 아직 그림·대사가 없는 자리라 보이지 않아요(공개일만 잡아 둠).
(function () {
  const KEY = 'slimelab.island.places.v1', TRIAL = 'slime-starter-trial-v2', DECOR = 'slimelab.island.decor.v1';
  const FIRST = Date.UTC(2027, 0, 15) / 86400000, EVERY = 14; // 첫 공개 2027-01-15(금), 그다음은 14일마다 금요일
  const face = {
    rabbit: 'art/rabbit-talk.png', barista: 'art/barista-talk.webp',
    puppy: 'art/neighbors/portraits/puppy-happy.webp', kitten: 'art/neighbors/portraits/kitten-happy.webp',
    hamster: 'art/neighbors/portraits/hamster-happy.webp', seal: 'art/neighbors/portraits/seal-happy.webp',
    bear: 'art/neighbors/portraits/bear-happy.webp', duckling: 'art/neighbors/portraits/duckling-happy.webp', lamb: 'art/neighbors/portraits/lamb-happy.webp', me: 'art/avatar.png', haesol: 'art/story/haesol.webp'
  };
  // spots: [x, y, r] — 그림(1024×1536) 픽셀 좌표. stage: 이 일을 끝내면 몇 번째 그림이 그 자리에 드러나는지.
  const PLACES = [
    // 12/07 사용자 '직접 가서 고치기': 장소 그림 화면(place.html) 대신 섬 지도 위에서 A로 고쳐요(repair.js). tag = 지도 시안 그림 좌표(그 자리에 젤리 표가 떠요)
    // 12/07 사용자 '섬 전체가 지저분했다가 꾸며지는 것': 섬 지도 곳곳의 낡은 곳(repair.js). clear = 둘레 잡초가 사라짐 · bloom = 둘레에 꽃이 핌 · fix = 그림이 고친 모습으로 (12/07 사용자 '모두에게 돌길이 필요하지 않아' → 곳마다 돌길 잇기는 뺐어요)
    {
      id: 'yard', name: '내 집 마당', map: 1,
      tasks: [
        { n: '잡초 뽑기', cost: 5, clear: 1, say: ['rabbit', '“쓱쓱~ 잡초를 다 뽑았어요!\n마당이 이렇게 넓었네요.”'] },
        { n: '마당 꾸미기', cost: 15, fix: 1, say: ['rabbit', '“울타리에 꽃밭까지!\n소장님 집이 제일 예뻐요~”'] }
      ],
      after: [['rabbit', '“집이 환해졌어요!\n이제 섬도 하나씩 고쳐 볼까요?”']],
      // 12/08 섬 이야기 「여섯 번째 꽃잎」(docs/섬이야기_시안_1207.md): 시작 한 줄(enter) → 다 고치면 단서 쪽지(그림+말) → 다음 장 예고
      note: { img: 'art/story/clue_notebook', say: [['rabbit', '“마당 흙 속에 낡은 수첩이 묻혀 있었어요!\n표지에 꽃잎이… 여섯 장이에요.”'], ['rabbit', '“첫 장에 ‘이 섬을 부탁해요 — 해솔’.\n해솔이 누구지?”'], ['rabbit', '“유리 식물원에 가면\n뭔가 알 수 있을지도 몰라요!”']] }
    },
    {
      id: 'greenhouse', name: '유리 식물원', map: 1, noteAt: 2,
      enter: [['rabbit', '“수첩에 식물원 그림이 있었어요.\n해솔이라는 분이 꽃을 좋아했나 봐요!”']],
      tasks: [
        { n: "덩굴·잡초 걷기", cost: 8, fix: 1, clear: 1, say: ["rabbit", "“덩굴을 걷어 내니까\n유리 집이 보여요!”"] },
        { n: "지붕 유리 끼우기", cost: 8, fix: 1, say: ["rabbit", "“지붕이 반짝반짝!\n햇빛이 쏟아져 들어와요.”"] },
        { n: "벽 유리 끼우기", cost: 10, fix: 1, say: ["hamster", "“벽도 새 유리예요!\n안에 새싹이 보여요~”"], talk: [["hamster", "“어제 분명히 이름표에 꽃이라고 썼는데,\n아침엔 빈 종이예요.”"], ["rabbit", "“혹시 뒤집힌 거 아닐까요?\n문틈으로 바람이 들어와요.”"], ["hamster", "“그럼… 내가 깜빡한 게 아니에요?”"], ["rabbit", "“문까지 고쳐 보면 알겠죠!”"]] },
        { n: "나무 문 고치기", cost: 10, fix: 1, say: ["hamster", "“문이 삐걱 안 해요!\n살살 열어도 돼요.”"], talk: [["hamster", "“이름표가 그대로예요! ‘여섯잎꽃’…\n내 글씨 맞아요. 잊은 게 아니었어요.”"], ["rabbit", "“밑에 작은 글씨도 있어요.\n‘첫 봉투는 이웃에게’.”"], ["hamster", "“그건… 정말 잊었네요.”"], ["rabbit", "“지금 봤으니 딱 제때예요!”"]] },
        { n: "창가 꽃 놓기", cost: 12, fix: 1, bloom: 1, say: ["hamster", "“창가에 꽃이 줄줄이!\n벌써 나비가 왔어요.”"] },
        { n: "문 앞 화분 놓기", cost: 16, fix: 1, say: ["hamster", "“문 앞 화분까지 완성!\n초록 냄새가 솔솔 나요.”"], talk: [["hamster", "“씨를 받으면 문 앞 화분 밑\n서랍에 담을래요. 맨 앞 칸은 이웃 몫!”"], ["bear", "“내 봉투도 맡아 줄래?\n빵을 넣으면 종이가 축축해져.”"], ["hamster", "“빵도 심게요?”"], ["bear", "“자라면 새벽에 좀 더 자겠네.”"]] }
      ],
      after: [['rabbit', '“식물원 완성~!\n초록 냄새가 솔솔 나요.”']],
      note: { img: 'art/story/clue_pot', say: [['hamster', '“화분 하나만 텅 비어 있어요.\n이름표엔 꽃잎 여섯 장짜리 꽃 그림이…”'], ['hamster', '“‘바닷바람 부는 날 심기’래요.\n이런 꽃은 도감에도 없어요!”'], ['rabbit', '“연못 정자에도 옛날 흔적이\n남아 있을까요?”']] }
    },
    {
      // 12/07 사용자 '식물원 내부 예전에 만들어 뒀는데 … 맞아 그거지': 12/5 연구소 식물원(엉성한 방 → 물건 20개를 하나씩 예쁜 것으로)을 섬 식물원 안으로.
      // 그림 = img/research/pix/gh3 를 art/places/greenhouse5/ 로 옮김(낡은 것 -old, 예쁜 것 -new1). 새것은 하나뿐이라 고르기 없이 바로 바뀌어요(one: 1).
      // 예전 나무틀 방(art/places/greenhousein/, id greenhousein)은 그림만 남겨 둠. 저장 칸이 겹치지 않게 id 를 glassin 으로.
      id: 'glassin', name: '유리 식물원 안', inside: 'greenhouse', host: 'hamster', art: 'art/places/greenhouse5/',
      enter: [['hamster', '“어서 오세요, 소장님!\n안은 아직 엉망이에요… 하나씩 예쁘게 바꿔 볼까요?”']], hi: '“어서 오세요, 소장님~!\n오늘은 무슨 꽃이 피었을까요?”',
      tasks: [
        { n: '토마토 통', cost: 10, item: 'bucket', one: 1, say: ['hamster', '“토마토 통 완성!”'] },
        { n: '토마토 상자', cost: 13, item: 'box', one: 1, say: ['hamster', '“짜잔, 토마토 상자예요!”'] },
        { n: '상추 화단', cost: 16, item: 'bed2', one: 1, say: ['hamster', '“상추 화단, 너무 예뻐요~”'] },
        { n: '꽃 책장', cost: 19, item: 'crate', one: 1, say: ['hamster', '“반짝반짝 꽃 책장!”'] },
        { n: '레몬 나무', cost: 22, item: 'twigs', one: 1, say: ['hamster', '“레몬 나무 완성!”'] },
        { n: '토마토 화단', cost: 25, item: 'bed1', one: 1, say: ['hamster', '“짜잔, 토마토 화단예요!”'] },
        { n: '체크무늬 탁자', cost: 28, item: 'chair', one: 1, say: ['hamster', '“체크무늬 탁자, 너무 예뻐요~”'] },
        { n: '수국 울타리', cost: 31, item: 'bottle', one: 1, say: ['hamster', '“반짝반짝 수국 울타리!”'] },
        { n: '딸기 화단', cost: 34, item: 'bed3', one: 1, say: ['hamster', '“딸기 화단 완성!”'] },
        { n: '꽃 온실', cost: 37, item: 'glass', one: 1, say: ['hamster', '“짜잔, 꽃 온실예요!”'] },
        { n: '씨앗 작업대', cost: 40, item: 'table', one: 1, say: ['hamster', '“씨앗 작업대, 너무 예뻐요~”'] },
        { n: '꽃병 서랍장', cost: 43, item: 'drawer', one: 1, say: ['hamster', '“반짝반짝 꽃병 서랍장!”'] },
        { n: '해바라기 화단', cost: 46, item: 'bed4', one: 1, say: ['hamster', '“해바라기 화단 완성!”'] },
        { n: '튤립 화단', cost: 49, item: 'bed5', one: 1, say: ['hamster', '“짜잔, 튤립 화단예요!”'] },
        { n: '맑은 분수', cost: 52, item: 'basin', one: 1, say: ['hamster', '“맑은 분수, 너무 예뻐요~”'] },
        { n: '꽃 울타리', cost: 55, item: 'fence', one: 1, say: ['hamster', '“반짝반짝 꽃 울타리!”'] },
        { n: '라벤더 화단', cost: 58, item: 'bed6', one: 1, say: ['hamster', '“라벤더 화단 완성!”'] },
        { n: '아늑한 소파', cost: 61, item: 'sofa', one: 1, say: ['hamster', '“짜잔, 아늑한 소파예요!”'] },
        { n: '등불 탁자', cost: 64, item: 'lamp', one: 1, say: ['hamster', '“등불 탁자, 너무 예뻐요~”'] },
        { n: '연꽃 연못', cost: 67, item: 'pot', one: 1, say: ['hamster', '“반짝반짝 연꽃 연못!”'] }
      ],
      after: [['hamster', '“짜잔~ 유리 식물원 완성이에요!\n사계절 내내 꽃이 필 거예요.”']]
    },
    {
      id: 'pond', name: '연못과 정자', map: 1, noteAt: 2,
      enter: [['rabbit', '“정자 기둥에 뭔가 새겨져 있대요.\n가 볼까요?”']],
      tasks: [
        { n: "물가 잡초 걷기", cost: 8, fix: 1, clear: 1, say: ["rabbit", "“잡초를 걷으니까\n연못이 이렇게 넓었네요!”"] },
        { n: "연못 물 맑게", cost: 8, fix: 1, say: ["rabbit", "“물이 맑아졌어요!\n바닥 조약돌까지 보여요.”"] },
        { n: "나무 다리 고치기", cost: 10, fix: 1, say: ["rabbit", "“다리가 튼튼해요!\n이제 정자까지 건너가요.”"], talk: [["rabbit", "“차는 늘 두 잔인데,\n앉는 건 늘 한 명이에요.”"], ["puppy", "“정자 지붕이 뚫려서\n다들 그냥 지나갔잖아.”"], ["rabbit", "“그래서 차가 늘 식었구나…”"], ["puppy", "“지붕부터 고치자!\n그다음엔 같이 앉는 거야.”"]] },
        { n: "정자 지붕 고치기", cost: 10, fix: 1, say: ["rabbit", "“지붕이 생겼어요.\n비 와도 앉을 수 있겠다!”"] },
        { n: "정자 기둥·난간 고치기", cost: 12, fix: 1, say: ["puppy", "“난간에 기대니까\n물고기가 보여!”"], talk: [["puppy", "“이제 앉을 수 있겠다.\n오늘은 내가 따를게.”"], ["rabbit", "“앗, 남이 따라 준 차는\n처음이에요.”"], ["puppy", "“맛이 어때?”"], ["rabbit", "“앉아서 마시니까\n턱 밑에 안 흘러요!”"]] },
        { n: "연꽃·물가 꽃 심기", cost: 16, fix: 1, bloom: 1, say: ["rabbit", "“연꽃이 동동!\n연못이 다 살아났어요~”"], talk: [["hamster", "“나도 여기 앉아도 돼요?\n화분 얘기를 누구한테 하고 싶어서.”"], ["rabbit", "“잠깐만요, 잔 하나 더!\n이번엔 나도 앉아서 들을래요.”"], ["hamster", "“발에 흙이 묻었는데요.”"], ["rabbit", "“연꽃 보면서 털면 돼요~”"]] }
      ],
      after: [['rabbit', '“여기 앉으면 바람이 솔솔~\n낮잠 자기 딱 좋아요.”']],
      note: { img: 'art/story/clue_pillar', say: [['rabbit', '“기둥 아래쪽에 키 잰 자국이 있어요.\n옆에 ‘해솔’이라고 쓰여 있어요.”'], ['rabbit', '“제 무릎보다 낮아요…\n아주아주 작은 분이었나 봐요.”'], ['rabbit', '“어? 돌길 쪽으로\n작은 발자국이 이어져 있어요!”']] }
    },
    {
      id: 'path', name: '끊긴 돌길', art: 'art/places/path/', map: 1,
      enter: [['rabbit', '“소장님! 숲속 카페 가는 돌길이 끊겨 있어요.\n어? 돌 위에 분필 점이 콕콕… 이건 뭐지?”']],
      tasks: [
        { n: '낙엽 쓸기', cost: 5, tag: [440, 845], say: ['rabbit', '“사락사락~ 낙엽 밑에\n동글동글 돌이 숨어 있었네요!”'] },
        { n: '잔가지 치우기', cost: 10, tag: [432, 950], say: ['rabbit', '“영차! 이 가지는\n장작으로 쓰면 되겠어요.”'] },
        { n: '디딤돌 놓기', cost: 15, tag: [405, 655], say: ['rabbit', '“첫 칸! 발이 쏙 맞아요.”'] },
        { n: '디딤돌 놓기', cost: 15, tag: [440, 770], say: ['rabbit', '“분필 점이랑 딱 맞는 자리예요.\n누가 미리 재 둔 걸까요?”'] },
        { n: '디딤돌 놓기', cost: 20, tag: [455, 878], say: ['rabbit', '“반쯤 왔어요! 숲 냄새가 나요.”'] },
        { n: '디딤돌 놓기', cost: 20, tag: [455, 972], say: ['rabbit', '“하나만 더! 저 끝이 카페 쪽이에요.”'] },
        { n: '디딤돌 놓기', cost: 25, tag: [360, 1090], say: ['rabbit', '“다 이어졌어요!!!\n소장님, 같이 건너 봐요!”'] }
      ],
      after: [['rabbit', '“콩콩콩… 끝까지 건넜어요!\n이제 숲속 카페도 금방이에요.”']],
      note: { img: 'note_1', say: [['rabbit', '“돌 틈에 쪽지가 끼어 있었어요.\n꽃수레 그림… 꽃잎이 다섯 장이네요.”'], ['rabbit', '“근데 옆에 주인 모를 꽃잎이\n한 장 더 있어요. 누구 거지?”'], ['rabbit', '“여섯 번째 꽃잎…\n숲속 카페에 가면 알 수 있을까요?”']] },
      story: { n: '토끼의 걸음 재기', give: [[0, 2, 2]], jelly: 40, say: ['rabbit', '“제 걸음 재는 데 쓸 슬라임이에요!\n고마워요, 소장님!”'] },
      cal: { id: 'goldbite', n: '금빛 한입', when: 'daily', give: [[-1, 2, 1]], decor: ['03-12', '08-7', '03-9', '08-10', '03-11', '08-2', '03-1'] }
    },
    {
      id: 'cafe', name: '숲속 카페', art: 'art/places/cafe/', map: 1,
      enter: [['barista', '“옛날 단골 자리가 창가였대요.\n카페를 고치면 그 자리도 찾을 수 있겠죠?”']],
      tasks: [
        { n: '나무 치우기', cost: 20, fix: 1, tag: [230, 1078], say: ['rabbit', '“영차, 영차! 쓰러진 나무를 치웠어요.\n이제 문 앞까지 갈 수 있어요!”'] },
        { n: '지붕 고치기', cost: 30, fix: 1, tag: [235, 805], say: ['rabbit', '“새 지붕 완성!\n굴뚝에서 연기도 폴폴 나요.”'] },
        { n: '창문 고치기', cost: 40, fix: 1, tag: [180, 990], say: ['barista', '“판자를 떼니까 볕이 쏟아져요!\n안쪽도 환해졌어요.”'] },
        { n: '문 고치기', cost: 40, fix: 1, tag: [318, 1000], say: ['barista', '“문이 사르르 열려요.\n그 찻잔 손잡이, 늘 왼쪽인 줄 알았어요.”'] },
        { n: '테라스 놓기', cost: 50, fix: 1, tag: [250, 1092], say: ['barista', '“화분까지 놓으니까\n진짜 카페 같아요!”'] }
      ],
      after: [['rabbit', '“우와, 카페가 다 고쳐졌어요!\n안으로 들어가 볼까요?”']],
      note: { img: 'note_2', say: [['barista', '“잔 밑 배 그림 좀 보세요.\n돛에 흐릿한 꽃 무늬가 있어요.”'], ['barista', '“어디서 본 꽃인데…\n꽃잎이 다섯 장보다 많은 것 같아요.”'], ['barista', '“그 단골은 차 한 잔을\n아주아주 천천히 마셨대요.”'], ['barista', '“곰 빵집 할머니가 장부를 꼼꼼히 쓰셨대요.\n거기 이름이 있을지도!”']] },
      story: { n: '창가 두 자리', give: [[0, 3, 2]], jelly: 60, say: ['kitten', '“창가 두 자리 완성!\n한 자리는 해 거야.”'] },
      cal: { id: 'thursday', n: '목요일의 꽃빛', when: 'thu', give: [[-1, 3, 1], [-1, 2, 1]], decor: ['03-4', '03-8', '03-10', '03-3', '03-5', '03-2'] }
    },
    {
      // 12/07 카페 안(cafein.html): 옛 판(art/places/cafein, 저장 칸 cafein)은 백업만. 사용자 '카페 내부는 아직 부족한 듯' → 시안 A(원목)+B(숲)를 아치로 이은 방(아스트라, ~/Documents/Codex/카페안시안_1207)
      // 쓰레기 5개 치우기 → 낡은 가구 18개를 젤리 내고 하나씩 새것으로(고르기 없이 바로). 저장 칸은 새로(woodin)
      id: 'woodin', name: '숲속 카페 안', inside: 'cafe', host: 'barista', hi: '“어서 오세요, 소장님~!\n오늘도 창가 자리 비워 뒀어요.”', art: 'art/places/woodcafe/',
      enter: [['barista', '“어서 오세요, 소장님!\n안은 아직 먼지투성이예요… 같이 치워 볼까요?”']],
      tasks: [
        { n: '왼쪽 거미줄', cost: 5, junk: 'junk-web-left', say: ['barista', '“거미줄 하나 끝!”'] },
        { n: '오른쪽 거미줄', cost: 5, junk: 'junk-web-right', say: ['barista', '“구석까지 반짝반짝~”'] },
        { n: '마른 낙엽', cost: 5, junk: 'junk-leaves-gold', say: ['barista', '“사락사락, 마루가 보여요!”'] },
        { n: '잔가지 더미', cost: 5, junk: 'junk-leaves-twigs', say: ['barista', '“잔가지도 싹~”'] },
        { n: '부서진 의자', cost: 10, junk: 'junk-chair', say: ['barista', '“바닥 청소 끝!\n이제 가구를 하나씩 바꿔 볼까요?”'] },
        { n: '사탕병 수레', cost: 10, item: 'candy-cart', one: 1, say: ['barista', '“사탕병 수레 반짝!”'] },
        { n: '창가 2인 식탁', cost: 13, item: 'window-table', one: 1, say: ['barista', '“창가 자리 생겼어요!”'] },
        { n: '초록 의자 식탁', cost: 16, item: 'green-table', one: 1, say: ['barista', '“초록 의자, 너무 귀여워요~”'] },
        { n: '둥근 러그', cost: 19, item: 'braid-rug', one: 1, say: ['barista', '“발이 폭신폭신~”'] },
        { n: '아치 옆 식탁', cost: 22, item: 'arch-table', one: 1, say: ['barista', '“아치 옆 자리 완성!”'] },
        { n: '오른쪽 원탁', cost: 25, item: 'lemon-table', one: 1, say: ['barista', '“레몬 향이 솔솔~”'] },
        { n: '낮은 책 선반', cost: 28, item: 'low-shelf', one: 1, say: ['barista', '“책 한 권 읽고 가세요!”'] },
        { n: '오른쪽 책장', cost: 31, item: 'bookcase', one: 1, say: ['barista', '“책장이 꽉 찼어요!”'] },
        { n: '꽃무늬 식탁', cost: 34, item: 'flower-table', one: 1, say: ['barista', '“꽃무늬 식탁 예뻐요~”'] },
        { n: '등나무 안락의자', cost: 37, item: 'wicker-chair', one: 1, say: ['barista', '“여기 앉으면 잠이 솔솔~”'] },
        { n: '등나무 소파', cost: 40, item: 'wicker-sofa', one: 1, say: ['barista', '“등나무 소파 완성!”'] },
        { n: '빵 진열장', cost: 43, item: 'bakery-case', one: 1, say: ['barista', '“갓 구운 빵 냄새~”'] },
        { n: '체크보 식탁', cost: 46, item: 'plaid-table', one: 1, say: ['barista', '“체크보 식탁 완성!”'] },
        { n: '긴 나무 식탁', cost: 49, item: 'long-table', one: 1, say: ['barista', '“다 같이 앉을 자리가 생겼어요!”'] },
        { n: '소파와 낮은 탁자', cost: 52, item: 'lounge-sofa', one: 1, say: ['barista', '“푹신한 소파 자리 완성!”'] },
        { n: '난로와 책장', cost: 55, item: 'stove-library', one: 1, say: ['barista', '“따끈따끈 난로 옆 책장!”'] },
        { n: '커피 바', cost: 58, item: 'coffee-bar', one: 1, say: ['barista', '“여기서 커피를 내릴게요!”'] },
        { n: '초록 카운터', cost: 61, item: 'green-counter', one: 1, say: ['barista', '“초록 카운터까지 완성!\n숲속 카페가 다 고쳐졌어요!”'] }
      ],
      after: [['barista', '“짜잔~ 숲속 카페 완성이에요!\n왼쪽은 원목 방, 오른쪽은 숲 방이에요.”']]
    },
    {
      id: 'fountain', name: '꽃밭 분수 광장', map: 1, noteAt: 2,
      tasks: [
        { n: "잡초 뽑기", cost: 16, fix: 1, clear: 1, say: ["rabbit", "“광장 잡초 끝!\n돌바닥이 보여요.”"] },
        { n: "바닥 돌 다듬기", cost: 16, fix: 1, say: ["rabbit", "“울퉁불퉁하던 돌이\n반듯해졌어요!”"] },
        { n: "분수 물 틀기", cost: 20, fix: 1, say: ["rabbit", "“퐁퐁! 분수가 나와요.\n소리만 들어도 시원해요~”"] },
        { n: "벤치 두 개 고치기", cost: 20, fix: 1, say: ["bear", "“벤치가 튼튼해.\n빵 먹고 가기 딱 좋네.”"] },
        { n: "가로등 켜기", cost: 24, fix: 1, say: ["rabbit", "“가로등이 켜졌어요!\n저녁에도 놀러 와요.”"] },
        { n: "꽃 화단 심기", cost: 32, fix: 1, bloom: 1, say: ["rabbit", "“화단에 꽃이 가득!\n광장이 환해졌어요~”"] }
      ],
      after: [['rabbit', '“다 같이 모이는 광장이에요.\n분수 바닥에 꽃잎 여섯 장 무늬가 있어요!”']]
    },
    {
      id: 'playground', name: '놀이터', map: 1, noteAt: 2,
      tasks: [
        { n: "잡초·부서진 판자 치우기", cost: 16, fix: 1, clear: 1, say: ["rabbit", "“부서진 판자를 치웠어요.\n이제 안 다쳐요!”"] },
        { n: "모래 고르기", cost: 16, fix: 1, say: ["rabbit", "“모래가 폭신폭신!\n맨발로 걸어도 돼요.”"] },
        { n: "그네 고치기", cost: 20, fix: 1, say: ["duckling", "“그네 태워 줘요!\n하늘까지 갈래요~”"] },
        { n: "놀이 탑 고치기", cost: 20, fix: 1, say: ["rabbit", "“놀이 탑이 알록달록!\n꼭대기에서 섬이 보여요.”"] },
        { n: "미끄럼틀 고치기", cost: 24, fix: 1, say: ["duckling", "“슈웅~!\n한 번만 더 탈래요!”"] },
        { n: "시소 놓기", cost: 32, fix: 1, say: ["rabbit", "“시소까지 생겼어요!\n둘이 타면 딱이에요~”"] }
      ],
      after: [['rabbit', '“야호! 저 먼저 탈래요~\n모래 속에 작은 거북 발자국이 있었어요!”']]
    },
    {
      id: 'orchard', name: '텃밭과 과수원', map: 1, noteAt: 2,
      tasks: [
        { n: "마른 풀 베기", cost: 16, fix: 1, clear: 1, say: ["rabbit", "“마른 풀을 다 베었어요.\n흙 냄새가 좋아요!”"] },
        { n: "울타리 고치기", cost: 16, fix: 1, say: ["rabbit", "“하얀 울타리 완성!\n토끼도 못 들어가요… 앗, 나는 괜찮아요.”"] },
        // 12/09 사용자 시안 G(울타리 안이 밭, 16칸) · '밭이 열린 뒤 A로 한 칸씩 갈기': 고치는 동안에는 흙 네모·채소를 만들지 않아요.
        //   3 밭 자리 고르기(옅은 자리 표시 16칸) · 4 허수아비 · 5 물통 · 6 나무 살리기(잎만, 열매 없음) → 밭 열림. 값은 예전 그대로.
        { n: "밭 자리 고르기", cost: 20, fix: 1, say: ["rabbit", "“밭 자리를 반듯하게 골랐어요!\n네모가 열여섯 칸이에요.”"] },
        { n: "허수아비 세우기", cost: 20, fix: 1, bloom: 1, say: ["hamster", "“허수아비를 세웠어요!\n새들이 깜짝 놀라겠죠?”"] },
        { n: "물통 놓기", cost: 24, fix: 1, say: ["hamster", "“물통에 물이 찰랑찰랑!\n이제 물 걱정 없어요.”"] },
        { n: "나무 살리기", cost: 32, fix: 1, say: ["rabbit", "“마른 나무에 잎이 돋았어요!\n과수원이 다 살아났어요~”"] }
      ],
      after: [['rabbit', '“그늘이 시원해졌어요~\n과수원 팻말에도 ‘해솔’이라고 써 있어요.”']]
    },
    {
      id: 'bakery', name: '풍차 빵집', map: 1, noteAt: 2,
      enter: [['bear', '“할머니 장부를 찾았어요!\n빵집을 고치면 같이 펼쳐 봐요.”']],
      tasks: [
        { n: "덩굴·잡초 걷기", cost: 16, fix: 1, clear: 1, say: ["rabbit", "“덩굴을 걷으니\n빵집 간판이 보여요!”"] },
        { n: "지붕 고치기", cost: 16, fix: 1, say: ["bear", "“지붕 구멍이 막혔어.\n이제 밀가루가 안 젖겠다.”"] },
        { n: "풍차 날개 고치기", cost: 20, fix: 1, say: ["bear", "“풍차가 빙글빙글!\n밀을 빻을 수 있어.”"], talk: [["bear", "“배에 보낸 빵 말이야,\n봉투에 껍질이 다 붙었대.”"], ["seal", "“어제는 봉투 펼쳐 놓고\n숟가락으로 긁어 먹었어.”"], ["bear", "“왜 여태 말 안 했어?”"], ["seal", "“껍질이 제일 맛있는 데라\n남길 수가 없었지.”"]] },
        { n: "창문·빵 진열", cost: 20, fix: 1, say: ["bear", "“창가에 빵을 줄 세웠어.\n냄새 맡았지?”"], talk: [["bear", "“창가에서 한 김 식혀서 싸 봤어.\n이번 건 네가 열어 봐.”"], ["seal", "“들려? 반으로 가르니까\n바삭! 했어.”"], ["bear", "“한 번만 더 해 봐.”"], ["seal", "“그러다 빵가루만 먹겠다.”"]] },
        { n: "문 고치기", cost: 24, fix: 1, say: ["bear", "“문이 활짝!\n어서 와, 갓 구운 빵 있어.”"] },
        { n: "차양 달기", cost: 32, fix: 1, say: ["bear", "“줄무늬 차양 완성!\n빵집 문 엽니다~”"], talk: [["seal", "“차양 밑이면 비 와도\n봉투가 안 젖겠어.”"], ["bear", "“바닥에 종이 한 장 깔았어.\n어, 거기 고양이 글씨가 있네?”"], ["seal", "“먹고 나서 읽을까?”"], ["bear", "“이번엔 읽고 먹자.”"]] }
      ],
      after: [['rabbit', '“갓 구운 빵 나왔어요~\n하나 드실래요?”']],
      note: { img: 'art/story/clue_ledger', say: [['bear', '“장부 한 줄에 이렇게 쓰여 있어요.\n‘해솔 박사님 — 해초빵 3개’.”'], ['bear', '“박사님이었구나!\n해초빵 좋아하는 박사님…”'], ['bear', '“박사님이 쓴 책이\n서점에 있을지도 몰라요!”']] }
    },
    {
      // 12/07 빵집 안: 옛 판(art/places/bakeryin, 저장 칸 bakeryin)은 백업만. 사용자 '빵집 안도 카페처럼 꽉 차게' → 시안 C(초록 줄이고 아치 없앤 C4, 아스트라 ~/Documents/Codex/빵집안시안_1207)
      // 쓰레기 5개 치우기 → 낡은 가구 18개를 하나씩 새것으로(고르기 없이). 저장 칸은 새로(millin)
      id: 'millin', name: '풍차 빵집 안', inside: 'bakery', host: 'bear', art: 'art/places/millbakery/',
      enter: [['bear', '“어서 와요, 소장님!\n화덕이 식은 지 오래됐어요… 같이 살려 볼까요?”']], hi: '“어서 와요, 소장님~!\n갓 구운 빵 냄새 좋죠?”',
      tasks: [
        { n: '왼쪽 거미줄', cost: 5, junk: 'junk-web-left', say: ['bear', '“거미줄 하나 끝!”'] },
        { n: '오른쪽 거미줄', cost: 5, junk: 'junk-web-right', say: ['bear', '“구석까지 말끔~”'] },
        { n: '쏟아진 밀가루', cost: 5, junk: 'junk-flour', say: ['bear', '“에취! 가루를 다 쓸었어요.”'] },
        { n: '부서진 나무 상자', cost: 5, junk: 'junk-crate', say: ['bear', '“영차! 장작으로 쓸게요.”'] },
        { n: '낙엽 더미', cost: 10, junk: 'junk-leaves', say: ['bear', '“바닥 청소 끝!\n이제 가구를 하나씩 바꿔 볼까요?”'] },
        { n: '밀가루 자루', cost: 10, item: 'flour-sacks', one: 1, say: ['bear', '“밀가루가 든든해요!”'] },
        { n: '우유 통', cost: 13, item: 'milk-cans', one: 1, say: ['bear', '“고소한 우유 준비 끝!”'] },
        { n: '왼쪽 원탁', cost: 16, item: 'round-table-left', one: 1, say: ['bear', '“차 한 잔 하기 딱 좋아요~”'] },
        { n: '오른쪽 원탁', cost: 19, item: 'round-table-right', one: 1, say: ['bear', '“창가 원탁 완성!”'] },
        { n: '등나무 안락의자', cost: 22, item: 'wicker-chair', one: 1, say: ['bear', '“여기 앉으면 잠이 솔솔~”'] },
        { n: '창가 바 자리', cost: 25, item: 'window-bar', one: 1, say: ['bear', '“창밖 보면서 드세요!”'] },
        { n: '바게트 선반', cost: 28, item: 'baguette-rack', one: 1, say: ['bear', '“바게트가 줄줄이~”'] },
        { n: '둥근 러그', cost: 31, item: 'braided-rug', one: 1, say: ['bear', '“발이 폭신폭신~”'] },
        { n: '잼 병 선반', cost: 34, item: 'jam-cabinet', one: 1, say: ['bear', '“딸기잼, 살구잼, 다 있어요!”'] },
        { n: '작은 식탁', cost: 37, item: 'tea-table', one: 1, say: ['bear', '“둘이 앉기 좋은 자리예요.”'] },
        { n: '쿠키 쟁반 탁자', cost: 40, item: 'cookie-table', one: 1, say: ['bear', '“쿠키 하나 집어 가세요~”'] },
        { n: '둥근빵 선반', cost: 43, item: 'loaf-rack', one: 1, say: ['bear', '“둥근빵이 동글동글!”'] },
        { n: '빵 수레', cost: 46, item: 'bread-cart', one: 1, say: ['bear', '“빵 배달 준비 완료!”'] },
        { n: '큰 식탁', cost: 49, item: 'pastry-table', one: 1, say: ['bear', '“다 같이 앉을 자리가 생겼어요!”'] },
        { n: '벽돌 화덕', cost: 52, item: 'oven', one: 1, say: ['bear', '“타닥타닥~\n화덕에 불이 붙었어요!”'] },
        { n: '반죽대', cost: 55, item: 'dough-bench', one: 1, say: ['bear', '“조물조물~\n반죽하기 딱 좋아요.”'] },
        { n: '풍차 맷돌', cost: 58, item: 'mill', one: 1, say: ['bear', '“맷돌이 빙글빙글~\n밀가루가 솔솔 나와요!”'] },
        { n: '원목 카운터', cost: 61, item: 'sales-counter', one: 1, say: ['bear', '“카운터까지 완성!\n풍차 빵집이 다 고쳐졌어요!”'] }
      ],
      after: [['bear', '“짜잔~ 풍차 빵집 문 열었어요!\n왼쪽은 굽는 곳, 오른쪽은 먹는 곳이에요.”']]
    },
    {
      id: 'bookstore', name: '서점', map: 1, noteAt: 2,
      enter: [['kitten', '“맨 꼭대기 칸에\n먼지 쌓인 책이 있어.”']],
      tasks: [
        { n: "터 고르기", cost: 16, fix: 1, clear: 1, say: ["rabbit", "“재료를 정리했어요.\n여기에 서점을 지어요!”"] },
        { n: "기초와 벽 세우기", cost: 16, fix: 1, say: ["rabbit", "“벽이 섰어요!\n벌써 집 모양이에요.”"] },
        { n: "지붕·굴뚝 올리기", cost: 20, fix: 1, say: ["rabbit", "“지붕에 굴뚝까지!\n진짜 집 같아요~”"] },
        { n: "창문과 문 달기", cost: 20, fix: 1, say: ["kitten", "“창문이 생겼어.\n책 꽂을 자리가 보여.”"], talk: [["kitten", "“문을 열었는데…\n다들 책만 살짝 두고 말없이 가.”"], ["bear", "“책 사이에 종이가 끼어 있던데.\n내 빵 봉투에서도 이 종이가 나왔어.”"], ["kitten", "“마음에 안 들었나 봐.”"], ["bear", "“기름 얼룩은 내가 찍은 거고.”"]] },
        { n: "줄무늬 차양·책 간판 달기", cost: 24, fix: 1, say: ["kitten", "“간판 달았어.\n이제 서점이라고 다 알겠지?”"], talk: [["kitten", "“‘배가 돌아오는 쪽을 세 번 읽었어요.’\n이 페이지, 나도 접어 뒀는데.”"], ["bear", "“다 읽고도 그 장으로\n세 번이나 돌아왔네.”"], ["kitten", "“마음에 안 든 게 아니었구나.”"], ["bear", "“말이 없었을 뿐이지.”"]] },
        { n: "책 수레·꽃 화분 놓기", cost: 32, fix: 1, bloom: 1, say: ["kitten", "“책 수레까지 완성.\n한 권 골라 봐.”"], talk: [["kitten", "“책 수레에 한 줄 쪽지 자리를 만들었어.\n내 것도 여기 둘게.”"], ["seal", "“배 나오는 쪽 좀 빌릴래.\n그림 속 상자에 우리 집 표시가 있어.”"], ["kitten", "“읽은 데까지만 살짝 접어 줘.”"], ["seal", "“그 페이지는 벌써 세 번 접혀 있어.”"]] }
      ],
      after: [['rabbit', '“새 책 냄새 좋죠?\n소장님 자리도 있어요~”']],
      note: { img: 'art/story/clue_book', say: [['kitten', '“『작은 슬라임 만드는 법 — 해솔 지음』.\n연구소를 처음 만든 분이야!”'], ['kitten', '“맨 뒤에 한 줄 더 있어.\n‘등대 불이 켜지면 돌아올게.’”'], ['kitten', '“어디로 가셨던 걸까?\n항구 창고에 옛 짐이 남아 있대.”']] }
    },
    {
      id: 'bookstorein', name: '서점 안', inside: 'bookstore', host: 'kitten', art: 'art/places/bookstorein/',
      enter: [['kitten', '“어서 와, 소장님!\n아직 상자뿐이야… 같이 풀어 볼래?”']], hi: '“어서 와, 소장님~!\n새 책 들어왔어.”',
      tasks: [
        { n: '상자 풀기', cost: 10, junk: 'junk-box1', say: ['kitten', '“상자 하나 끝!”'] },
        { n: '상자 풀기', cost: 10, junk: 'junk-box2', say: ['kitten', '“책이 이렇게 많았네~”'] },
        { n: '포장지 치우기', cost: 10, junk: 'junk-paper', say: ['kitten', '“바스락바스락, 다 치웠어.”'] },
        { n: '남은 판자 치우기', cost: 20, junk: 'junk-plank', say: ['kitten', '“영차! 창고에 둘게.”'] },
        { n: '톱밥 쓸기', cost: 20, junk: 'junk-dust', say: ['kitten', '“바닥이 반들반들~\n이제 책장을 채워 볼까?”'] },
        { n: '높은 책장', cost: 50, item: 'tallshelf', say: ['kitten', '“맨 위 칸은 내가 꽂을게!”'] },
        { n: '낮은 책장', cost: 60, item: 'lowshelf', say: ['kitten', '“그림책은 여기야.”'] },
        { n: '계산대', cost: 60, item: 'counter', say: ['kitten', '“딸랑~ 어서 오세요!”'] },
        { n: '읽는 자리', cost: 70, item: 'chair', say: ['kitten', '“푹신푹신~\n여기서 하루 종일 읽을래.”'] },
        { n: '책 탁자', cost: 70, item: 'table', say: ['kitten', '“새 책은 여기 올려 둘게.”'] },
        { n: '스탠드', cost: 80, item: 'lamp', say: ['kitten', '“불빛이 따뜻해.\n책 읽기 딱 좋아!”'] }
      ],
      after: [['kitten', '“짜잔~ 서점 문 열었어!\n소장님 자리는 창가야.”']]
    },
    {
      id: 'camp', name: '캠핑장', map: 1, noteAt: 2,
      tasks: [
        { n: "부러진 가지 치우기", cost: 20, fix: 1, clear: 1, say: ["rabbit", "“가지를 치웠어요.\n텐트 칠 자리가 생겼어요!”"] },
        { n: "왼쪽 텐트 치기", cost: 20, fix: 1, say: ["rabbit", "“하얀 텐트 완성!\n안이 아늑해요.”"] },
        { n: "오른쪽 텐트 치기", cost: 25, fix: 1, say: ["rabbit", "“초록 텐트도 쫙!\n둘이 나란히예요.”"] },
        { n: "통나무 의자 다듬기", cost: 25, fix: 1, say: ["bear", "“통나무 의자가 매끈해.\n앉아서 쉬어 가.”"] },
        { n: "모닥불 피우기", cost: 30, fix: 1, say: ["rabbit", "“모닥불이 타닥타닥!\n손이 따뜻해요~”"] },
        { n: "꼬마전구 줄 달기", cost: 40, fix: 1, say: ["rabbit", "“꼬마전구가 반짝반짝!\n캠핑장 완성이에요.”"] }
      ],
      after: [['rabbit', '“밤에 별 보러 와요.\n누가 별자리 지도를 두고 갔네요?”']]
    },
    {
      id: 'deck', name: '바닷가 쉼터', map: 1, noteAt: 2,
      tasks: [
        { n: "엉킨 밧줄·쓰레기 치우기", cost: 20, fix: 1, clear: 1, say: ["rabbit", "“밧줄을 풀고 쓰레기를 치웠어요.\n바다가 반짝여요!”"] },
        { n: "바닥 판자 고치기", cost: 20, fix: 1, say: ["rabbit", "“구멍 난 판자 끝!\n이제 안 빠져요.”"] },
        { n: "난간 고치기", cost: 25, fix: 1, say: ["puppy", "“난간이 튼튼해!\n바다 쪽으로 기대도 돼.”"], talk: [["puppy", "“배가 뜰 때마다 손을 흔드는데,\n다들 나한테 손만 흔들어 줘.”"], ["rabbit", "“아침마다 반갑다고\n하는 줄 알았어요.”"], ["puppy", "“배 시간을 알려 주려던 건데…”"], ["rabbit", "“양손으로 흔들면 다를까요?”"]] },
        { n: "선베드 두 개 고치기", cost: 25, fix: 1, say: ["puppy", "“선베드에 누우니까\n바다가 다 보여!”"], talk: [["puppy", "“여기 누우면 바다가 다 보여.\n그런데 바다에서도 내가 보일까?”"], ["rabbit", "“음… 강아지는 좀 작아요.”"], ["puppy", "“나보다 큰 게 필요해.”"], ["rabbit", "“크고… 알록달록한 거요!”"]] },
        { n: "파라솔 펴기", cost: 30, fix: 1, say: ["puppy", "“파라솔이 활짝!\n멀리서도 잘 보이겠다.”"], talk: [["puppy", "“파라솔을 펴면 ‘배 나가요’,\n접으면 ‘배 들어와요’!”"], ["rabbit", "“와, 마당에서도 보여요!”"], ["puppy", "“이제 손은 하나 남네.”"], ["rabbit", "“그 손으론 진짜 인사해 줘요~”"]] },
        { n: "꽃 화분 놓기", cost: 40, fix: 1, bloom: 1, say: ["rabbit", "“꽃 화분까지!\n쉼터가 완성됐어요~”"] }
      ],
      after: [['rabbit', '“여기서 보는 바다가 최고예요.\n저 멀리 섬들이 보여요… 누가 살까요?”']]
    },
    {
      id: 'warehouse', name: '항구 창고', map: 1, noteAt: 2,
      enter: [['seal', '“제일 안쪽 상자에\n이름표가 붙어 있어요, 척!”']],
      tasks: [
        { n: "이끼·쓰레기 치우기", cost: 20, fix: 1, clear: 1, say: ["seal", "“이끼가 미끌미끌했는데\n이제 안 미끄러워.”"] },
        { n: "지붕 고치기", cost: 20, fix: 1, say: ["seal", "“지붕 구멍이 막혔어.\n짐이 안 젖겠다!”"] },
        { n: "벽 판자 고치기", cost: 25, fix: 1, say: ["seal", "“벽이 튼튼해.\n바닷바람도 끄떡없어.”"], talk: [["seal", "“다들 자기 짐을 찾아가는데,\n이 상자는 매일 나랑 퇴근해.”"], ["kitten", "“책 속 배에도 이 상자가 있어.\n옆구리에 동그라미 둘, 맞지?”"], ["seal", "“맞아. 집에 오래 뒀더니\n우리 식탁이랑 높이도 같아.”"], ["kitten", "“찻잔 자국은 그래서 생겼구나.”"]] },
        { n: "큰 문 고치기", cost: 25, fix: 1, say: ["seal", "“큰 문이 스르륵!\n배 짐도 쏙 들어가.”"], talk: [["seal", "“문 안쪽에 글씨가 있어.\n‘돌려 씀’.”"], ["puppy", "“아, 돌아오는 배에\n빈 채로 실려 오던 거야.”"], ["seal", "“주인이 없던 게 아니라\n누구나 쓰는 거였구나.”"], ["puppy", "“그럼 첫 짐은 뭘로 할까?”"]] },
        { n: "통·상자 정리", cost: 30, fix: 1, say: ["seal", "“통이랑 상자를 줄 세웠어.\n찾기 쉽다!”"] },
        { n: "그물 걸기", cost: 40, fix: 1, say: ["seal", "“그물까지 걸었어.\n항구 창고 완성!”"], talk: [["hamster", "“씨앗 봉투,\n이 상자에 넣어도 돼요?”"], ["seal", "“좋아. 이번 배가 닿을 곳은\n물때섬이래.”"], ["hamster", "“돌아올 땐 저쪽 씨앗도\n한 알 오려나요?”"], ["seal", "“그물에 걸려 오면\n내가 꼭 챙길게.”"]] }
      ],
      after: [['rabbit', '“이제 배가 와도 걱정 없어요.\n등대만 고치면 돼요!”']],
      note: { img: 'art/story/clue_map', say: [['seal', '“상자 속에 바다 지도가 있었어요.\n한 섬에 여섯잎꽃 표시가!”'], ['seal', '“박사님은 다른 섬들을\n보러 떠나셨던 거예요!”'], ['rabbit', '“등대 불만 켜면…\n박사님이 돌아오실까요?”']] }
    },
    {
      id: 'warehousein', name: '항구 창고 안', inside: 'warehouse', host: 'seal', art: 'art/places/warehousein/',
      enter: [['seal', '“어서 와요, 소장님!\n창고가 엉망이에요… 같이 정리해 볼까요?”']], hi: '“어서 와요, 소장님~!\n오늘 짐도 차곡차곡이에요.”',
      tasks: [
        { n: '거미줄 걷기', cost: 15, junk: 'junk-web1', say: ['seal', '“거미줄 하나 끝!”'] },
        { n: '거미줄 걷기', cost: 15, junk: 'junk-web2', say: ['seal', '“천장이 훤해요~”'] },
        { n: '엉킨 그물 치우기', cost: 15, junk: 'junk-net', say: ['seal', '“으쌰! 그물을 다 걷었어요.”'] },
        { n: '부서진 상자 치우기', cost: 25, junk: 'junk-crate', say: ['seal', '“조각을 다 모았어요.”'] },
        { n: '썩은 밧줄 치우기', cost: 25, junk: 'junk-rope', say: ['seal', '“바닥이 깨끗해졌어요!\n이제 채워 볼까요?”'] },
        { n: '선반', cost: 65, item: 'rack', say: ['seal', '“짐을 칸칸이 올릴게요.”'] },
        { n: '나무통', cost: 80, item: 'barrels', say: ['seal', '“데굴데굴~ 반듯하게 세웠어요.”'] },
        { n: '상자', cost: 80, item: 'crates', say: ['seal', '“차곡차곡 쌓았어요!”'] },
        { n: '작업대', cost: 90, item: 'bench', say: ['seal', '“여기서 뚝딱뚝딱 고칠게요.”'] },
        { n: '작은 배', cost: 90, item: 'boat', say: ['seal', '“이 배로 가까운 바다에 나가요!”'] },
        { n: '등불', cost: 105, item: 'lamp', say: ['seal', '“밤에도 환해요.\n창고 완성이 코앞이에요!”'] }
      ],
      after: [['seal', '“짜잔~ 항구 창고 정리 끝!\n이제 배가 와도 끄떡없어요.”']]
    },
    {
      id: 'lighthouse', name: '항구 등대', map: 1,
      enter: [['puppy', '“불만 켜면 돼요, 소장님!\n박사님이 보시게요!”']],
      tasks: [
        { n: "이끼·바위 정리", cost: 20, fix: 1, clear: 1, say: ["puppy", "“등대를 바로 세웠어요!\n이제 안 기울어요.”"] },
        { n: "아래쪽 벽 칠하기", cost: 20, fix: 1, say: ["puppy", "“빨간 줄무늬가\n선명해졌어요!”"] },
        { n: "위쪽 벽 칠하기", cost: 25, fix: 1, say: ["puppy", "“위쪽까지 칠했어요.\n멀리서도 보이겠죠?”"] },
        { n: "창문 고치기", cost: 25, fix: 1, say: ["puppy", "“창문이 반짝!\n바다가 다 보여요.”"] },
        { n: "꼭대기 지붕 고치기", cost: 30, fix: 1, say: ["puppy", "“꼭대기 지붕 완성!\n이제 불만 켜면 돼요.”"] },
        { n: "등불 켜기", cost: 40, fix: 1, say: ["rabbit", "“반짝! 등대에 불이 들어왔어요.\n멀리서도 우리 섬이 보여요!”"] }
      ],
      after: [['rabbit', '“소장님 덕분에 섬이 다 살아났어요!\n정말 고마워요~!!”']],
      note: { img: 'art/story/ending', end: 1, say: [['rabbit', '“소장님, 저기 봐요!\n돛에 여섯잎꽃이 그려진 배가 와요!”'], ['haesol', '“불빛 보고 왔어요.\n섬을 이렇게 살려 줘서 고마워요, 새 소장님.”'], ['haesol', '“여섯잎꽃 씨앗이에요.\n식물원 빈 화분에 심어 줄래요?”'], ['haesol', '“바다 건너 섬들도 아직 잠들어 있어요.\n다음 섬에서 기다릴게요.”']] }
    },
    {
      id: 'lighthousein', name: '항구 등대 안', inside: 'lighthouse', host: 'puppy', art: 'art/places/lighthousein/',
      enter: [['puppy', '“어서 와요, 소장님!\n등대 안은 모래투성이예요… 같이 치울까요?”']], hi: '“어서 와요, 소장님~!\n오늘 바다는 잔잔해요.”',
      tasks: [
        { n: '거미줄 걷기', cost: 15, junk: 'junk-web1', say: ['puppy', '“거미줄 하나 끝!”'] },
        { n: '거미줄 걷기', cost: 15, junk: 'junk-web2', say: ['puppy', '“벽이 하얘졌어요~”'] },
        { n: '모래 쓸기', cost: 15, junk: 'junk-sand', say: ['puppy', '“사각사각, 마루가 보여요!”'] },
        { n: '유목 치우기', cost: 30, junk: 'junk-wood', say: ['puppy', '“영차! 땔감으로 쓸게요.”'] },
        { n: '빈 병 치우기', cost: 30, junk: 'junk-bottle', say: ['puppy', '“다 치웠어요!\n이제 방을 꾸며 볼까요?”'] },
        { n: '등대 등불', cost: 75, item: 'light', say: ['puppy', '“반짝! 멀리까지 비춰요.”'] },
        { n: '책상', cost: 90, item: 'desk', say: ['puppy', '“여기서 바다 일지를 쓸게요.”'] },
        { n: '잠자리', cost: 90, item: 'bed', say: ['puppy', '“파도 소리 들으며 쿨쿨~”'] },
        { n: '망원경', cost: 105, item: 'scope', say: ['puppy', '“저 멀리 배가 보여요!”'] },
        { n: '둥근 창', cost: 105, item: 'window', say: ['puppy', '“바다가 한눈에 들어와요.”'] },
        { n: '난로', cost: 120, item: 'stove', say: ['puppy', '“따끈따끈~\n등대가 포근해졌어요!”'] }
      ],
      after: [['puppy', '“짜잔~ 등대지기 방 완성!\n밤마다 불을 밝힐게요.”']]
    }
  ];
  // 12/07 inside: '안쪽' 장소(예: 숲속 카페 안)는 공개 순번을 쓰지 않고 바깥 장소와 같은 날 — 바깥을 다 고치고 쪽지를 읽어야 열려요
  let slot = 0;
  PLACES.forEach((p, i) => { p.index = i; const out = p.inside && PLACES.find(q => q.id === p.inside); p.openDay = 0; /* 12/07 사용자: 날짜 잠금 없음 — 앞 곳을 다 고치면 다음이 열려요 */ p.ready = Array.isArray(p.tasks) && p.tasks.length > 0; });
  // 12/08 사용자 '레벨 올라갈수록 정자·카페도 고치기': 고십하버처럼 연구소 레벨이 올라야 다음 곳이 열려요(안쪽 장소는 바깥을 따라가요)
  // 12/10 사용자 '레벨을 두개씩 하는거어때....ㅠㅠ'(섬이 너무 빨리 끝나요): 두 레벨마다 한 곳씩. 예전 표(LV0)로 이미 열린 곳은 그 저장에서 그대로 열어 둬요(load 의 lv1210)
  const LV = { yard: 1, greenhouse: 1, pond: 3, path: 5, cafe: 7, fountain: 9, playground: 11, orchard: 13, bakery: 15, bookstore: 17, camp: 19, deck: 21, warehouse: 23, lighthouse: 25 };
  const LV0 = { yard: 1, greenhouse: 1, pond: 2, path: 3, cafe: 4, fountain: 5, playground: 5, orchard: 6, bakery: 6, bookstore: 7, camp: 8, deck: 8, warehouse: 9, lighthouse: 10 };
  PLACES.forEach((p) => { p.lv = p.inside ? 1 : (LV[p.id] || 1); });

  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  // 시험용 날짜: ?today=2027-01-15 (같은 탭에서는 계속). 앱에서는 쓰지 않아요.
  // 시험 서버(127.0.0.1:포트)에서만 받아요. 앱(capacitor://localhost, http://localhost)에서는 무시해요.
  const TEST = (() => { try { return location.hostname === '127.0.0.1' && !!location.port; } catch (e) { return false; } })();
  function testDay() {
    if (!TEST) return null;
    try {
      const m = /[?&]today=(\d{4})-(\d\d)-(\d\d)/.exec(location.search);
      if (m) { const t = Date.UTC(+m[1], +m[2] - 1, +m[3]), dt = new Date(t); if (dt.getUTCDate() === +m[3] && dt.getUTCMonth() === +m[2] - 1) sessionStorage.setItem('slimelab.today', m[1] + '-' + m[2] + '-' + m[3]); }
      const v = sessionStorage.getItem('slimelab.today'); if (!v) return null;
      const [y, mo, d] = v.split('-').map(Number); return Date.UTC(y, mo - 1, d) / 86400000;
    } catch (e) { return null; }
  }
  function realDay() {
    const t = testDay(); if (t !== null) return t;
    return Math.floor((Date.now() + 9 * 3600000) / 86400000); // 머지판 달력과 같은 한국 시간 하루
  }
  // 시계를 되돌려도 날짜는 뒤로 가지 않아요(저장에 남긴 가장 늦은 날 이상): 완성 장소가 숨거나 달력 보상을 두 번 받는 일 막기
  function day(s) { const st = s || read(KEY); const last = st && Number.isSafeInteger(st.last) ? st.last : 0; return Math.max(realDay(), last); }
  const weekday = (d) => (d + 4) % 7; // 0=일 … 4=목 5=금
  function fresh() { return { v: 1, p: {}, story: {}, cal: {}, st1208: 1, lv1210: 1 }; }
  function load() {
    const s = read(KEY);
    if (!s || typeof s !== 'object' || s.v !== 1) return fresh();
    s.p = s.p && typeof s.p === 'object' ? s.p : {}; s.story = s.story && typeof s.story === 'object' ? s.story : {}; s.cal = s.cal && typeof s.cal === 'object' ? s.cal : {};
    if (!s.st1208) { // 12/08 이야기 쪽지를 새로 붙이기 전에 이미 다 고친 곳은 '읽음'으로(안 그러면 다음 곳이 잠겨요). 쪽지는 이야기 수첩에서 다시 볼 수 있어요. 등대 엔딩은 남겨 둬요
      for (const id of ['yard', 'greenhouse', 'pond', 'bakery', 'bookstore', 'warehouse']) { const o = s.p[id]; if (o && o.fin && !o.note) o.note = 1; }
      s.st1208 = 1; save(s);
    }
    if (!s.ob1208) { // 12/08 물건 하나씩 고치기(일 3~5개 → 물건 6개): 예전에 다 고친 곳은 물건 6개를 다 고친 것으로, 고치는 중이던 곳은 고친 개수 그대로. 이미 지나간 주민 이야기는 '들음'으로(갑자기 뜨지 않게). 젤리·경험치는 다시 계산하지 않아요
      for (const id of ['greenhouse', 'pond', 'fountain', 'playground', 'orchard', 'bakery', 'bookstore', 'camp', 'deck', 'warehouse', 'lighthouse']) {
        const o = s.p[id], q = PLACES.find((k) => k.id === id); if (!o || !q || !Array.isArray(o.done)) continue;
        const n = o.fin ? q.tasks.length : Math.min(o.done.length, q.tasks.length - 1); o.done = []; for (let i = 0; i < n; i++) o.done.push(i);
        o.tk = o.done.filter((t) => q.tasks[t].talk);
      }
      s.ob1208 = 1; save(s);
    }
    if (!s.lv1210) { // 12/10 두 레벨마다로 바꾸기 전 저장: 지금 레벨로 예전 표에서 이미 열려 있던 곳(고치기 전이어도)은 keep 표시 → 레벨 잠금 없이 예전처럼. 나머지는 새 표
      let L = 0; try { if (wallet()) L = effective().lv; } catch (e) { L = 0; } // 연구소 저장을 못 읽으면 이번엔 건너뛰고 다음에 다시(예전에 열린 곳을 잃지 않게)
      if (L >= 1) { for (const id in LV0) if (LV0[id] <= L && (LV[id] || 1) > L) { const o = s.p[id] || (s.p[id] = { done: [] }); o.keep = 1; }
        s.lv1210 = 1; save(s); }
    }
    return s;
  }
  function place(id) { return PLACES.find(p => p.id === id) || null; }
  function ps(s, id) { const o = s.p[id] || (s.p[id] = {}); if (!Array.isArray(o.done)) o.done = []; return o; }
  function finished(s, p) { const o = s.p[p.id]; return !!(o && o.fin); }
  function noted(s, q) { const o = s.p[q.id]; return !!(o && o.note) || !!(s.story[q.id] && s.story[q.id].done) || (!q.note && !!(o && (o.fin || (Array.isArray(o.done) && o.done.length >= noteAt(q))))); } // 12/08 쪽지 없는 곳도 물건 noteAt 개째면 다음 곳이 열려요 // 쪽지가 없는 곳은 다 고치면 바로
  function prev(p) { for (let i = p.index - 1; i >= 0; i--) if (PLACES[i].ready && !PLACES[i].inside) return PLACES[i]; return null; } // 안쪽 장소는 다음 장소를 잠그지 않아요
  // hidden: 아직 공개 전 · locked: 보이지만 앞 장소 이야기 주문 전 · open: 고치는 중 · done: 완성
  function status(p, s = load(), d = day(s)) {
    if (!p.ready || d < p.openDay) return 'hidden';
    if (p.inside && !finished(s, place(p.inside))) return 'hidden'; // 바깥이 완성돼야 안쪽이 보여요
    if (finished(s, p)) return 'done';
    if (lvWait(p, s)) return 'locked'; // 12/08 연구소 레벨이 모자라요(이미 고치기 시작한 곳은 그대로 열어 둬요)
    const q = prev(p); if (q && !noted(s, q)) return 'locked'; // 12/07 사용자: 이야기 주문 빼기 → 앞 장소 쪽지만 읽으면 열려요
    return 'open';
  }
  function labLevel() { return effective().lv; }
  function lvWait(p, s = load()) { const o = s.p[p.id]; if (!p.lv || labLevel() >= p.lv || (o && Array.isArray(o.done) && o.done.length) || (o && o.due) || (o && o.keep)) return 0; return p.lv; } // keep = 12/10 예전 표로 이미 열려 있던 곳
  // 12/08 고칠 때마다 경험치(고십하버 임무처럼). 연구소 저장은 건드리지 않고 따로 모아 두면, 연구소가 열릴 때 레벨에 더해요
  const XPKEY = 'slimelab.island.xp.v1';
  function xpLeft() { const v = read(XPKEY), n = v && Number(v.n); return Number.isSafeInteger(n) && n > 0 ? n : 0; }
  function need(L) { return L <= 2 ? 20 + 10 * L : L <= 5 ? 20 * L : Math.min(400, 100 + 30 * (L - 5)); } // 연구소 StarterGame.needXp 와 같은 값
  function effective() { // 연구소 레벨 + 섬에서 모아 둔 경험치를 미리 더한 레벨(연구소에 가면 진짜로 올라요)
    const v = wallet(); let lv = Math.max(1, Math.floor(Number(v && v.level) || 1)), xp = Math.max(0, Number(v && v.xp) || 0) + xpLeft();
    for (let k = 0; k < 50 && xp >= need(lv); k++) { xp -= need(lv); lv++; } return { lv, xp, need: need(lv) };
  }
  // 12/08 사용자 '고십처럼': 고십하버는 레벨마다 임무 2→3→4개. 그래서 고치기 한 번 = 그 레벨 필요 경험치 ÷ (레벨+1). 건물 안 꾸미기는 그 1/3
  // 12/08 물건 하나씩 고치기(장소마다 6개)로 바뀌어 레벨 하나 = 바깥 물건 3개쯤(아스트라 레벨500 설계: 레벨당 2~3번)
  function xpFor(task, p) { const L = effective().lv, base = Math.ceil(need(L) / 3); return p && p.inside ? Math.max(3, Math.ceil(base / 3)) : base; }
  function addXp(n) { if (!(n > 0)) return 0; try { localStorage.setItem(XPKEY, JSON.stringify({ n: xpLeft() + n })); return n; } catch (e) { return 0; } }
  function visible(s = load(), d = day(s)) { return PLACES.filter(p => status(p, s, d) !== 'hidden'); }
  function wallet() { const v = read(TRIAL); return v && typeof v === 'object' ? v : null; }
  function jelly() { const v = wallet(), n = v && Number(v.jelly); return Number.isSafeInteger(n) && n > 0 ? n : 0; }
  function commit(rows) {
    if (window.IslandLife && IslandLife.commit) return IslandLife.commit(rows);
    const before = rows.map(([k]) => [k, localStorage.getItem(k)]);
    try { for (const [k, v] of rows) localStorage.setItem(k, JSON.stringify(v)); return true; }
    catch (e) { try { for (const [k, b] of before) b === null ? localStorage.removeItem(k) : localStorage.setItem(k, b); } catch (e2) {} return false; }
  }
  function stamp(s) { s.last = Math.max(Number.isSafeInteger(s.last) ? s.last : 0, realDay()); return s; }
  function save(s) { return commit([[KEY, stamp(s)]]); }
  // 다른 탭·머지판과 같은 잠금 안에서 최신 값을 다시 읽어 바꿔요
  function tx(fn) { return Promise.resolve(window.IslandLife && IslandLife.serial ? IslandLife.serial(() => fn()) : fn()); }
  // 12/08 '섬 가는 길': 지금 섬에서 고칠 수 있는 첫 일(홈 카드·연구소 지도 버튼이 써요). 다 했으면 레벨로 잠긴 다음 곳, 그것도 없으면 null
  function todo(s = load(), d = day(s)) {
    const j = jelly(); let lock = null;
    for (const p of PLACES) {
      if (!p.ready || p.inside || !p.tasks || !p.tasks.length) continue;
      const st = status(p, s, d);
      if (st === 'locked') { const lv = lvWait(p, s); if (lv && !lock) lock = { id: p.id, name: p.name, lv, locked: true }; continue; }
      if (st !== 'open') continue;
      const o = s.p[p.id]; if (o && o.due) continue;
      const t = next(p, s); if (t < 0) continue;
      const k = p.tasks[t];
      return { id: p.id, name: p.name, task: k.n, cost: k.cost, jelly: j, can: j >= k.cost };
    }
    return lock;
  }
  // 다음에 할 일 번호(차례대로). 다 했으면 -1
  function next(p, s = load()) { const o = s.p[p.id]; const n = o && Array.isArray(o.done) ? o.done.length : 0; return n < p.tasks.length ? n : -1; }
  // 젤리를 내고 일 하나 끝내기. 장소 저장과 머지 젤리를 한 번에 써요(하나라도 실패하면 둘 다 되돌려요).
  function pay(id, t) {
    const p = place(id), s = load(), d = day(s); if (!p || status(p, s, d) !== 'open') return { ok: false };
    const o = ps(s, id); if (o.due || t !== o.done.length || !p.tasks[t]) return { ok: false };
    const task = p.tasks[t], v = wallet();
    if (!v || !Number.isSafeInteger(v.jelly) || v.jelly < task.cost) return { ok: false, need: task.cost - (v && Number.isSafeInteger(v.jelly) ? v.jelly : 0) };
    if (task.wait) o.due = { t, day: d }; else o.done.push(t);
    o.seen = 1;
    if (!task.wait && o.done.length >= p.tasks.length && !p.pick && !p.tasks.some((k) => k.item)) o.fin = d; // 12/07 검토: 마지막 일과 완성을 한 번에 저장(그 사이에 앱이 꺼져도 다음 곳이 열리게)
    const xp = xpFor(task, p); // 12/08 아스트라 검토: 젤리·장소·경험치를 한 번에 저장(하나라도 실패하면 모두 되돌려요)
    const w = Object.assign({}, v, { jelly: v.jelly - task.cost, revision: Math.max(Date.now(), (Number(v.revision) || 0) + 1) });
    if (!commit([[KEY, stamp(s)], [TRIAL, w], [XPKEY, { n: xpLeft() + xp }]])) return { ok: false };
    return { ok: true, wait: !!task.wait, xp };
  }
  // 하룻밤 두는 일: 다음 날이 되면 끝나요(광고로 당기기 없음)
  function ripen(id) {
    const p = place(id), s = load(), o = s.p[id]; if (!p || !o || !o.due) return false;
    if (day(s) <= o.due.day) return false;
    o.done.push(o.due.t); delete o.due; return save(s);
  }
  function mark(id, field, value = 1) { const s = load(), o = ps(s, id); o[field] = value; return save(s); }
  function choose(id, i, t) {
    const p = place(id), s = load(), o = ps(s, id); if (!p) return false;
    if (Number.isInteger(t)) { const k = p.tasks[t]; if (!k || !k.item || o.done.indexOf(t) < 0 || !(i >= 0 && i < 3)) return false; o.pk = o.pk && typeof o.pk === 'object' ? o.pk : {}; o.pk[t] = i; if (!o.fin && o.done.length >= p.tasks.length && p.tasks.every((q, n) => !q.item || o.pk[n] >= 0)) o.fin = day(s); return save(s); } // 12/07 카페 안: 물건마다 새것 셋 중 하나
    if (!p.pick || i < 0 || i >= p.pick.items.length) return false; o.pick = i; return save(s);
  }
  // 젤리는 냈는데 아직 새것을 안 고른 물건(앱을 닫았다 열어도 이어서 고르게)
  function unpicked(p, s = load()) { const o = s.p[p.id]; if (!o || !Array.isArray(o.done)) return -1; for (const t of o.done) if (p.tasks[t] && p.tasks[t].item && !(o.pk && o.pk[t] >= 0)) return t; return -1; }
  // 다 고치고 고르기까지 하면 완성 → 쪽지 → 이야기 주문 열림
  function finish(id) {
    const p = place(id), s = load(), o = ps(s, id);
    if (!p || o.fin || o.done.length < p.tasks.length || (p.pick && !(o.pick >= 0)) || unpicked(p, s) >= 0) return false;
    o.fin = day(s); return save(s);
  }
  // 쪽지를 끝까지 읽으면 그때 '읽음' + 이야기 주문 열림(한 번에 저장)
  function noteAt(p) { return Math.min(p.tasks.length, p.noteAt || p.tasks.length); } // 12/08 쪽지는 물건 n개째에(다음 곳이 일찍 열려요)
  function noteDue(p, s = load()) { const o = s.p[p.id]; return !!(p.note && o && (o.fin || (Array.isArray(o.done) && o.done.length >= noteAt(p))) && !o.note); }
  // 12/08 주민 고민 이야기: 물건을 고친 뒤 talk 가 있으면 한 번 들려줘요(앱을 닫아도 다음에 이어서)
  function talkDue(p, s = load()) { const o = s.p[p.id]; if (!o || !Array.isArray(o.done)) return -1; const heard = Array.isArray(o.tk) ? o.tk : []; for (const t of o.done) if (p.tasks[t] && p.tasks[t].talk && heard.indexOf(t) < 0) return t; return -1; }
  function heard(id, t) { const s = load(), o = ps(s, id); o.tk = Array.isArray(o.tk) ? o.tk : []; if (o.tk.indexOf(t) < 0) o.tk.push(t); return save(s); }
  function readNote(id) {
    const p = place(id), s = load(), o = ps(s, id); if (!p || !(o.fin || o.done.length >= noteAt(p))) return false;
    o.note = 1; s.story[id] = s.story[id] || { n: 0, done: false }; return save(s);
  }

  // ── 머지판 쪽: 이야기 주문(한 번) · 달력 주문(매일/목요일) ──
  // give: [[줄, 단계, 개수]] — 줄 0 = 분홍(누구나 가진 첫 줄), -1 = 그날 줄(가진 줄 중에서 돌림). 단계 1 = S1 … 6 = S6
  function lineOf(g, lines, d) { return g[0] >= 0 ? g[0] : d % Math.max(1, lines); }
  function kinds(order, families, level, d) {
    const lines = Math.min(level || 1, families.length), out = [];
    for (const g of order.give) { const k = families[lineOf(g, lines, d)][g[1] - 1]; for (let n = 0; n < g[2]; n++) out.push(k); }
    return out;
  }
  // 지금 머지판에 걸 주문 목록
  function orders(families, level, s = load(), d = day(s)) {
    const out = [];
    for (const p of PLACES) {
      if (!p.ready || !p.story) continue;
      const st = s.story[p.id];
      if (false) out.push({ type: 'story', id: p.id, place: p, n: p.story.n, need: kinds(p.story, families, level, d), given: st.n | 0, jelly: p.story.jelly, note: p.note && p.note.img });
      if (noted(s, p) && p.cal && d >= p.openDay) { // 12/07 이야기 주문 없이 쪽지 읽은 뒤부터
        if (p.cal.when === 'thu' && weekday(d) !== 4) continue;
        const c = s.cal[p.cal.id], today = c && c.day === d ? c : { day: d, n: 0 };
        if (today.done) continue;
        out.push({ type: 'cal', id: p.cal.id, place: p, n: p.cal.n, need: kinds(p.cal, families, level, d), given: today.n | 0, decor: p.cal.decor[Math.floor(d / (p.cal.when === 'thu' ? 7 : 1)) % p.cal.decor.length] });
      }
    }
    return out;
  }
  // 주문에 하나 내기: 장소 저장만 바꿔요. 머지판 타일·젤리·소품은 부르는 쪽(머지 화면)이 같은 동작 안에서 바꿔요.
  function give(o, s = load(), d = day(s)) {
    if (o.type === 'story') {
      const st = s.story[o.id]; if (!st || st.done) return null;
      st.n = (st.n | 0) + 1; if (st.n >= o.need.length) { st.done = d; }
      return { s, complete: !!st.done };
    }
    const c = s.cal[o.id] && s.cal[o.id].day === d ? s.cal[o.id] : (s.cal[o.id] = { day: d, n: 0 });
    if (c.done) return null; c.n = (c.n | 0) + 1; if (c.n >= o.need.length) c.done = 1;
    return { s, complete: !!c.done };
  }

  window.IslandPlaces = { KEY, TRIAL, PLACES, labLevel, lvWait, xpLeft, xpFor, addXp, effective, need, face, day, weekday, load, save, stamp, tx, place, status, visible, next, pay, ripen, mark, choose, unpicked, finish, readNote, orders, give, jelly, commit, DECOR, todo, noteAt, noteDue, talkDue, heard };
})();
