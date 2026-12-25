// 11/24 사용자: 상점에서 나무·울타리·길·가구를 사서 섬을 꾸며요. 그림은 지피티(art/shop/시트-번호.webp).
// 저장 slimelab.island.decor.v1 = {own:{물건:개수}, put:[[물건,칸x,칸y,돌림]]}. 값은 연구소 젤리.
(function () {
  const KEY = 'slimelab.island.decor.v1';
  // [id, 이름, 값, 너비(세상 크기), 칸 가로, 칸 세로, 종류: g=바닥 n=밟을 수 있음 b=막힘, 돌린 그림]
  const CATS = [
    ['나무', 13, [['01-1', '동그란 초록나무', 60, 78, 1, 1, 'b'], ['01-2', '하트 나무', 100, 78, 1, 1, 'b'], ['01-3', '벚나무', 160, 80, 1, 1, 'b'], ['01-4', '목련', 180, 76, 1, 1, 'b'], ['01-5', '라일락', 180, 74, 1, 1, 'b'], ['01-6', '자작나무', 120, 72, 1, 1, 'b'], ['01-7', '단풍나무', 160, 78, 1, 1, 'b'], ['01-8', '은행나무', 160, 78, 1, 1, 'b'], ['01-9', '수양버들', 220, 84, 1, 1, 'b'], ['01-10', '소나무', 90, 64, 1, 1, 'b'], ['01-11', '올리브나무', 220, 76, 1, 1, 'b'], ['01-12', '야자수', 140, 74, 1, 1, 'b']]],
    ['꽃', 13, [['03-1', '데이지', 15, 26, 1, 1, 'n'], ['03-2', '튤립', 20, 28, 1, 1, 'n'], ['03-3', '라벤더', 30, 28, 1, 1, 'n'], ['03-4', '수국', 45, 34, 1, 1, 'b'], ['03-5', '장미 덤불', 50, 34, 1, 1, 'b'], ['03-6', '블루베리 덤불', 60, 36, 1, 1, 'b'], ['03-7', '딸기 덤불', 40, 32, 1, 1, 'n'], ['03-8', '해바라기', 35, 34, 1, 1, 'b'], ['03-9', '양귀비', 25, 28, 1, 1, 'n'], ['03-10', '은방울꽃', 35, 26, 1, 1, 'n'], ['03-11', '고사리', 25, 32, 1, 1, 'n'], ['03-12', '클로버', 10, 28, 1, 1, 'n']]],
    ['길', 13, [['05-1', '디딤돌', 8, 32, 1, 1, 'g'], ['05-2', '조약돌길', 8, 32, 1, 1, 'g'], ['05-3', '나무 판자길', 10, 32, 1, 1, 'g'], ['05-4', '벽돌길', 12, 32, 1, 1, 'g'], ['05-5', '꽃잎길', 15, 32, 1, 1, 'g'], ['05-6', '분홍 타일', 14, 32, 1, 1, 'g'], ['05-7', '모래길', 5, 32, 1, 1, 'g'], ['05-8', '밭 흙', 12, 32, 1, 1, 'g'], ['05-9', '나무 디딤돌', 10, 32, 1, 1, 'g'], ['05-10', '분홍 디딤돌', 12, 32, 1, 1, 'g'], ['05-11', '꽃무늬 디딤돌', 14, 32, 1, 1, 'g'], ['05-12', '주황 디딤돌', 12, 32, 1, 1, 'g']]],
    ['울타리', 13, [['04-1', '흰 나무 울타리', 12, 40, 1, 1, 'b', '04-2', 12], ['04-3', '통나무 울타리', 12, 34, 1, 1, 'b', '04-4', 13], ['04-5', '산울타리', 20, 36, 1, 1, 'b', '04-6', 20], ['04-7', '낮은 돌담', 20, 36, 1, 1, 'b', '04-8', 20], ['04-9', '철제 레이스 울타리', 26, 36, 1, 1, 'b', '04-10', 9], ['04-11', '작은 문', 60, 32, 1, 1, 'n'], ['04-12', '장미 아치문', 250, 46, 1, 1, 'n'], ['04-13', '덩굴 격자벽', 90, 36, 1, 1, 'b'], ['04-14', '나무 팻말', 40, 26, 1, 1, 'b'], ['04-16', '새 물그릇', 140, 28, 1, 1, 'b']]],
    ['쉬는 곳', 14, [['06-1', '나무 벤치', 120, 54, 2, 1, 'b'], ['06-2', '그네 벤치', 300, 66, 2, 1, 'b'], ['06-3', '피크닉 매트', 90, 62, 2, 1, 'n'], ['06-4', '라탄 테이블', 200, 72, 2, 1, 'b'], ['06-5', '레이스 파라솔', 180, 62, 1, 1, 'b'], ['06-6', '해먹', 250, 78, 2, 1, 'b'], ['06-7', '모닥불', 150, 40, 1, 1, 'b'], ['06-8', '통나무 의자', 50, 24, 1, 1, 'b'], ['06-9', '텐트', 500, 88, 3, 1, 'b'], ['06-10', '정자', 900, 112, 3, 2, 'b'], ['06-11', '버섯 의자', 60, 24, 1, 1, 'b'], ['06-12', '줄무늬 의자', 110, 48, 1, 1, 'b']]],
    ['불빛', 14, [['07-1', '가로등', 120, 22, 1, 1, 'b'], ['07-2', '정원 램프', 60, 26, 1, 1, 'b'], ['07-3', '줄전구', 100, 66, 2, 1, 'n'], ['07-4', '랜턴', 40, 18, 1, 1, 'b'], ['07-5', '버섯등', 80, 30, 1, 1, 'b'], ['07-6', '촛불 기둥', 70, 26, 1, 1, 'b'], ['07-15', '돌 등', 160, 24, 1, 1, 'b']]],
    ['소품', 14, [['08-1', '새집', 70, 26, 1, 1, 'b'], ['08-2', '물뿌리개', 30, 26, 1, 1, 'n'], ['08-3', '과일 상자', 40, 34, 1, 1, 'b'], ['08-4', '꽃수레', 240, 62, 2, 1, 'b'], ['08-5', '분홍 자전거', 200, 58, 2, 1, 'b'], ['08-6', '빨랫줄', 110, 70, 2, 1, 'n'], ['08-7', '바람개비', 50, 22, 1, 1, 'n'], ['08-8', '벌통', 200, 36, 1, 1, 'b'], ['08-9', '장작더미', 40, 44, 1, 1, 'b'], ['08-10', '이끼 돌', 25, 38, 1, 1, 'b'], ['08-11', '작은 책장', 160, 38, 1, 1, 'b'], ['08-12', '꽃 통', 90, 30, 1, 1, 'b']]],
    ['물', 16, [['07-8', '분수', 800, 70, 2, 2, 'b'], ['07-10', '우물', 350, 56, 2, 1, 'b'], ['07-12', '오리 한 쌍', 180, 40, 1, 1, 'b'], ['07-13', '개구리 석상', 150, 28, 1, 1, 'b'], ['07-14', '물 펌프', 120, 30, 1, 1, 'b']]],
    ['농장', 17, [['09-10', '허수아비', 90, 40, 1, 1, 'b'], ['09-11', '스프링클러', 300, 32, 1, 1, 'b'], ['09-12', '퇴비통', 150, 36, 1, 1, 'b'], ['09-14', '채소 바구니', 60, 30, 1, 1, 'b'], ['09-1', '당근', 10, 28, 1, 1, 'n'], ['09-4', '토마토', 14, 26, 1, 1, 'b'], ['09-5', '옥수수', 16, 26, 1, 1, 'b'], ['09-6', '양배추', 14, 30, 1, 1, 'n'], ['09-7', '호박', 25, 34, 1, 1, 'b']]],
    ['바닷가', 18, [['10-1', '조개 장식', 20, 26, 1, 1, 'n'], ['10-2', '모래성', 90, 44, 1, 1, 'b'], ['10-3', '비치 파라솔', 180, 54, 1, 1, 'b'], ['10-4', '유리병 편지', 50, 20, 1, 1, 'n'], ['10-5', '서핑보드', 160, 22, 1, 1, 'b'], ['10-6', '나룻배', 350, 66, 2, 1, 'b'], ['10-8', '불가사리', 30, 30, 1, 1, 'n'], ['10-7', '등대', 3000, 74, 3, 2, 'b']]],
    ['열매나무', 22, [['02-1', '사과나무', 250, 64, 1, 1, 'b'], ['02-2', '복숭아나무', 280, 64, 1, 1, 'b'], ['02-3', '체리나무', 300, 64, 1, 1, 'b'], ['02-4', '오렌지나무', 300, 64, 1, 1, 'b'], ['02-5', '레몬나무', 320, 64, 1, 1, 'b'], ['02-6', '감나무', 280, 64, 1, 1, 'b'], ['02-7', '자두나무', 280, 64, 1, 1, 'b'], ['02-8', '석류나무', 350, 64, 1, 1, 'b'], ['02-9', '무화과나무', 320, 64, 1, 1, 'b'], ['02-10', '살구나무', 260, 64, 1, 1, 'b']]]
  ];
  const GH = [['온실 식물', 22, [['11-1', '몬스테라', 100, 40, 1, 1, 'b'], ['11-2', '극락조화', 180, 42, 1, 1, 'b'], ['11-3', '호접란', 150, 38, 1, 1, 'b'], ['11-4', '깔라만시', 220, 40, 1, 1, 'b'], ['11-5', '레몬 화분', 200, 40, 1, 1, 'b'], ['11-6', '부겐빌레아', 160, 42, 1, 1, 'b'], ['11-7', '시계꽃', 160, 40, 1, 1, 'b'], ['11-8', '만데빌라', 150, 40, 1, 1, 'b'], ['11-9', '호야', 90, 40, 1, 1, 'b'], ['11-10', '플룸바고', 120, 40, 1, 1, 'b'], ['11-11', '보스턴고사리', 70, 44, 1, 1, 'b'], ['11-12', '동글 선인장', 70, 30, 1, 1, 'b'], ['11-13', '다육이 모음', 60, 46, 1, 1, 'b'], ['11-14', '바나나나무', 350, 48, 1, 1, 'b'], ['11-15', '망고나무', 380, 46, 1, 1, 'b'], ['11-16', '파리지옥', 130, 40, 1, 1, 'b']]],
    ['온실 가구', 22, [['12-1', '화분 선반', 120, 64, 2, 1, 'b'], ['12-2', '걸이 화분', 90, 44, 1, 1, 'b'], ['12-3', '유리 테라리움', 180, 44, 1, 1, 'b'], ['12-4', '라탄 안락의자', 160, 50, 1, 1, 'b'], ['12-5', '티테이블', 150, 48, 1, 1, 'b'], ['12-6', '분무기와 의자', 100, 32, 1, 1, 'b'], ['12-7', '수련 수조', 300, 56, 2, 1, 'b'], ['12-8', '덩굴 격자', 110, 46, 1, 1, 'b'], ['12-9', '원예 작업대', 200, 64, 2, 1, 'b']]]];
  // 11/24 사용자: 평범한 집 가구. 집 안·그린하우스·야외 어디에나 놓아요(그림은 코덱스)
  const HOME = [
    ["내추럴 원목", 13, [["h1-1", "원목 침대", 180, 60, 2, 2, "b"], ["h1-2", "원목 2인 소파", 160, 70, 2, 1, "b"], ["h1-3", "원목 1인 소파", 90, 46, 1, 1, "b"], ["h1-4", "원목 커피 테이블", 60, 50, 2, 1, "b"], ["h1-5", "원목 책상", 90, 60, 2, 1, "b"], ["h1-6", "원목 의자", 40, 28, 1, 1, "b"], ["h1-7", "원목 책장", 90, 48, 2, 1, "b"], ["h1-8", "원목 옷장", 110, 50, 2, 1, "b"], ["h1-9", "원목 서랍장", 80, 48, 2, 1, "b"], ["h1-10", "원목 협탁", 40, 28, 1, 1, "b"], ["h1-11", "원목 스탠드 조명", 40, 20, 1, 1, "b"], ["h1-12", "원목 둥근 러그", 50, 66, 2, 2, "r"], ["h1-13", "원목 네모 러그", 60, 90, 3, 2, "r"], ["h1-14", "원목 식탁", 90, 64, 2, 1, "b"], ["h1-15", "원목 TV장", 120, 66, 2, 1, "b"], ["h1-16", "원목 화분", 35, 34, 1, 1, "b"], ["h1-17", "원목 커튼 창문", 90, 67, 2, 1, "w"], ["h1-18", "원목 풍경 액자", 40, 45, 1, 1, "w"], ["h1-19", "원목 작은 액자 셋", 45, 44, 1, 1, "w"], ["h1-20", "원목 벽시계", 30, 23, 1, 1, "w"], ["h1-21", "원목 벽 선반", 50, 51, 2, 1, "w"], ["h1-22", "원목 둥근 거울", 40, 28, 1, 1, "w"], ["h1-23", "원목 걸이 화분", 30, 25, 1, 1, "w"], ["h1-24", "원목 화장대", 120, 47, 1, 1, "b"], ["h1-25", "원목 싱크대", 150, 69, 2, 1, "b"], ["h1-26", "원목 냉장고", 130, 34, 1, 1, "b"], ["h1-27", "원목 찬장", 120, 66, 2, 1, "b"], ["h1-28", "원목 창가 벤치", 110, 72, 2, 1, "b"], ["h1-29", "원목 바구니 수납장", 70, 66, 2, 1, "b"], ["h1-30", "원목 빨래 바구니", 30, 30, 1, 1, "b"], ["h1-31", "원목 동그란 스툴", 25, 22, 1, 1, "b"], ["h1-32", "원목 턴테이블", 80, 37, 1, 1, "b"]]],
    ["따뜻한 빈티지", 13, [["h2-1", "빈티지 침대", 180, 60, 2, 2, "b"], ["h2-2", "빈티지 2인 소파", 160, 70, 2, 1, "b"], ["h2-3", "빈티지 1인 소파", 90, 46, 1, 1, "b"], ["h2-4", "빈티지 커피 테이블", 60, 50, 2, 1, "b"], ["h2-5", "빈티지 책상", 90, 60, 2, 1, "b"], ["h2-6", "빈티지 의자", 40, 28, 1, 1, "b"], ["h2-7", "빈티지 책장", 90, 48, 2, 1, "b"], ["h2-8", "빈티지 옷장", 110, 50, 2, 1, "b"], ["h2-9", "빈티지 서랍장", 80, 48, 2, 1, "b"], ["h2-10", "빈티지 협탁", 40, 28, 1, 1, "b"], ["h2-11", "빈티지 스탠드 조명", 40, 20, 1, 1, "b"], ["h2-12", "빈티지 둥근 러그", 50, 66, 2, 2, "r"], ["h2-13", "빈티지 네모 러그", 60, 90, 3, 2, "r"], ["h2-14", "빈티지 식탁", 90, 64, 2, 1, "b"], ["h2-15", "빈티지 TV장", 120, 66, 2, 1, "b"], ["h2-16", "빈티지 화분", 35, 34, 1, 1, "b"], ["h2-17", "빈티지 커튼 창문", 90, 67, 2, 1, "w"], ["h2-18", "빈티지 풍경 액자", 40, 45, 1, 1, "w"], ["h2-19", "빈티지 작은 액자 셋", 45, 44, 1, 1, "w"], ["h2-20", "빈티지 벽시계", 30, 23, 1, 1, "w"], ["h2-21", "빈티지 벽 선반", 50, 51, 2, 1, "w"], ["h2-22", "빈티지 둥근 거울", 40, 28, 1, 1, "w"], ["h2-23", "빈티지 걸이 화분", 30, 25, 1, 1, "w"], ["h2-24", "빈티지 화장대", 120, 47, 1, 1, "b"], ["h2-25", "빈티지 싱크대", 150, 69, 2, 1, "b"], ["h2-26", "빈티지 냉장고", 130, 34, 1, 1, "b"], ["h2-27", "빈티지 찬장", 120, 66, 2, 1, "b"], ["h2-28", "빈티지 창가 벤치", 110, 72, 2, 1, "b"], ["h2-29", "빈티지 바구니 수납장", 70, 66, 2, 1, "b"], ["h2-30", "빈티지 빨래 바구니", 30, 30, 1, 1, "b"], ["h2-31", "빈티지 동그란 스툴", 25, 22, 1, 1, "b"], ["h2-32", "빈티지 턴테이블", 80, 37, 1, 1, "b"]]],
    ["깨끗한 화이트", 13, [["h3-1", "화이트 침대", 180, 60, 2, 2, "b"], ["h3-2", "화이트 2인 소파", 160, 70, 2, 1, "b"], ["h3-3", "화이트 1인 소파", 90, 46, 1, 1, "b"], ["h3-4", "화이트 커피 테이블", 60, 50, 2, 1, "b"], ["h3-5", "화이트 책상", 90, 60, 2, 1, "b"], ["h3-6", "화이트 의자", 40, 28, 1, 1, "b"], ["h3-7", "화이트 책장", 90, 48, 2, 1, "b"], ["h3-8", "화이트 옷장", 110, 50, 2, 1, "b"], ["h3-9", "화이트 서랍장", 80, 48, 2, 1, "b"], ["h3-10", "화이트 협탁", 40, 28, 1, 1, "b"], ["h3-11", "화이트 스탠드 조명", 40, 20, 1, 1, "b"], ["h3-12", "화이트 둥근 러그", 50, 66, 2, 2, "r"], ["h3-13", "화이트 네모 러그", 60, 90, 3, 2, "r"], ["h3-14", "화이트 식탁", 90, 64, 2, 1, "b"], ["h3-15", "화이트 TV장", 120, 66, 2, 1, "b"], ["h3-16", "화이트 화분", 35, 34, 1, 1, "b"], ["h3-17", "화이트 커튼 창문", 90, 67, 2, 1, "w"], ["h3-18", "화이트 풍경 액자", 40, 45, 1, 1, "w"], ["h3-19", "화이트 작은 액자 셋", 45, 44, 1, 1, "w"], ["h3-20", "화이트 벽시계", 30, 23, 1, 1, "w"], ["h3-21", "화이트 벽 선반", 50, 51, 2, 1, "w"], ["h3-22", "화이트 둥근 거울", 40, 28, 1, 1, "w"], ["h3-23", "화이트 걸이 화분", 30, 25, 1, 1, "w"], ["h3-24", "화이트 화장대", 120, 47, 1, 1, "b"], ["h3-25", "화이트 싱크대", 150, 69, 2, 1, "b"], ["h3-26", "화이트 냉장고", 130, 34, 1, 1, "b"], ["h3-27", "화이트 찬장", 120, 66, 2, 1, "b"], ["h3-28", "화이트 창가 벤치", 110, 72, 2, 1, "b"], ["h3-29", "화이트 바구니 수납장", 70, 66, 2, 1, "b"], ["h3-30", "화이트 빨래 바구니", 30, 30, 1, 1, "b"], ["h3-31", "화이트 동그란 스툴", 25, 22, 1, 1, "b"], ["h3-32", "화이트 턴테이블", 80, 37, 1, 1, "b"]]]];
  for (const c of GH) CATS.push(c); for (const c of HOME) CATS.push(c);
  CATS.push(['집 소품', 13, [["p-1", "고무나무", 45, 27, 1, 1, "b"], ["p-2", "산세베리아", 35, 21, 1, 1, "b"], ["p-3", "화분 세 개", 70, 50, 2, 1, "b"], ["p-4", "화분 사다리", 90, 35, 1, 1, "b"], ["p-5", "올리브 화분", 60, 32, 1, 1, "b"], ["p-6", "바닥 쿠션", 35, 40, 1, 1, "b"], ["p-7", "니트 푸프", 30, 27, 1, 1, "b"], ["p-8", "담요 사다리", 45, 27, 1, 1, "b"], ["p-9", "책 더미와 머그", 15, 22, 1, 1, "b"], ["p-10", "잡지꽂이", 25, 30, 1, 1, "b"], ["p-11", "곰 인형", 40, 24, 1, 1, "b"], ["p-12", "고양이 방석", 80, 34, 1, 1, "b"], ["p-13", "뜨개 바구니", 25, 27, 1, 1, "b"], ["p-14", "한지 조명", 40, 22, 1, 1, "b"], ["p-15", "가리개", 70, 50, 2, 1, "b"], ["p-16", "코트 걸이", 45, 22, 1, 1, "b"], ["p-17", "트렁크와 꽃", 60, 35, 1, 1, "b"], ["p-18", "양털 러그", 45, 38, 2, 2, "r"], ["p-19", "긴 러그", 40, 29, 1, 2, "r"], ["p-20", "우산꽂이", 25, 16, 1, 1, "b"]]]);
  CATS.push(['벽장식', 13, [["w-1", "황동 벽등", 60, 34, 1, 1, "w"], ["w-2", "촛불 벽등", 60, 44, 1, 1, "w"], ["w-3", "모자 걸이", 50, 56, 2, 1, "w"], ["w-4", "코르크 보드", 45, 54, 2, 1, "w"], ["w-5", "사진 줄조명", 50, 62, 2, 1, "w"], ["w-6", "마크라메", 45, 38, 1, 1, "w"], ["w-7", "말린 꽃다발", 30, 34, 1, 1, "w"], ["w-8", "벽 기타", 80, 26, 1, 1, "w"], ["w-9", "찻잔 걸이", 50, 58, 2, 1, "w"], ["w-10", "양념 선반", 60, 58, 2, 1, "w"], ["w-11", "벽걸이 TV", 150, 64, 2, 1, "w"], ["w-12", "에어컨", 140, 62, 2, 1, "w"], ["w-13", "꽃 화분 창문", 80, 46, 1, 1, "w"], ["w-14", "장식 접시 셋", 45, 50, 2, 1, "w"], ["w-15", "하트 거울", 50, 38, 1, 1, "w"], ["w-16", "나비 액자", 35, 34, 1, 1, "w"], ["w-17", "아이비 바구니", 35, 44, 1, 1, "w"], ["w-18", "육각 선반", 60, 56, 2, 1, "w"], ["w-19", "수건걸이", 40, 46, 1, 1, "w"], ["w-20", "고양이 그림", 35, 30, 1, 1, "w"]]]);
  CATS.push(['꽃씨', 13, [["s-1", "튤립 꽃씨", 8, 30, 1, 1, "n"], ["s-2", "데이지 꽃씨", 8, 30, 1, 1, "n"], ["s-3", "라벤더 꽃씨", 10, 30, 1, 1, "n"], ["s-4", "장미 꽃씨", 12, 30, 1, 1, "n"], ["s-5", "양귀비 꽃씨", 10, 30, 1, 1, "n"], ["s-6", "해바라기 꽃씨", 12, 30, 1, 1, "n"], ["s-7", "은방울꽃 꽃씨", 10, 30, 1, 1, "n"]]]);
  for(const c of CATS){const [lv,percent]=IslandEconomy.categories[c[0]];c[1]=lv;for(const row of c[2])row[2]=Math.max(1,Math.round(row[2]*percent/100));}
  const ITEM = new Map(); for (const [cat, lv, L] of CATS) for (const a of L) ITEM.set(a[0], { id: a[0], name: a[1], price: a[2], w: a[3], fw: a[4], fd: a[5], kind: a[6], turn: a[7] || '', tw: a[8] || 0, cat, lv, gh: cat.startsWith('온실') || a[0][0] === 'h' || a[0][0] === 'w' || a[0][0] === 'p' });
  // 11/24 사용자: 건물은 상점이 아니라, 레벨이 되면 사무실에서 지어요
  const sizes={'13-7':[122,4,2],'13-2':[118,4,2],'13-3':[116,4,2],'13-4':[90,3,2]};
  const BUILD=IslandEconomy.buildings.map(b=>[b.id,b.name,b.price,...sizes[b.id],b.level]);
  Object.assign(ITEM.get('10-7'),{lv:IslandEconomy.overrides['10-7'].level,price:IslandEconomy.overrides['10-7'].price});
  ITEM.get('05-8').lv=4;
  for(const c of Object.values(IslandEconomy.crops)) ITEM.set('mark-'+c.id,{id:'mark-'+c.id,name:SlimeTr(c.name)+' · '+SlimeTr('팻말'),price:IslandEconomy.signPrice,w:22,fw:1,fd:1,kind:'n',cat:'농장',lv:c.level});
  for (const a of BUILD) ITEM.set(a[0], { id: a[0], name: a[1], price: a[2], w: a[3], fw: a[4], fd: a[5], kind: 'b', turn: '', tw: 0, cat: '건물', lv: a[6], gh: false });
  ITEM.set('13-1', { id: '13-1', name: '상점', price: 0, w: 124, fw: 4, fd: 2, kind: 'b', turn: '', tw: 0, cat: '건물', lv: 0, gh: false }); // 상점은 사는 물건이 아니라 자리 옮길 때만 써요
  ITEM.set('07-7', { id: '07-7', name: '작은 연못', price: 250, w: 92, fw: 3, fd: 2, kind: 'b', turn: '', tw: 0, cat: '물', lv: 7, gh: false }); // 11/25 연못은 이제 안 팔아요(이미 산 사람 물건만 그대로)
  // 11/24 사용자: 하트돌·별돌은 DIY로. 디딤돌 하나 + 키워서 딴 꽃
  const FLOWER = ['튤립', '데이지', '라벤더', '장미', '양귀비', '해바라기', '은방울꽃'];
  const stoneNames=['하트 돌','별 돌','꽃 돌','달 돌','구름 돌','발바닥 돌','딸기 돌','클로버 돌'];
  const DIY=IslandEconomy.bench.recipes.map((recipe,i)=>[
    recipe.output,stoneNames[i],
    Object.fromEntries(Object.entries(recipe.materials).filter(([key])=>key.startsWith('flower:')).map(([key,n])=>[key.slice(7),n]))
  ]);
  for (const a of DIY) ITEM.set(a[0], { id: a[0], name: a[1], price: 0, w: 32, fw: 1, fd: 1, kind: 'g', turn: '', tw: 0, cat: 'DIY', lv: 0, gh: false });
  // 11/24 사용자: 그날그날 날짜에 맞게 — 심은 날 새싹, 다음 날 봉오리, 그다음 날 활짝. 오늘의 꽃씨는 반값
  const today = () => IslandSeason.day();
  const stage = (p) => Math.max(1, Math.min(3, 1 + today() - (Number.isInteger(p[4]) ? p[4] : today())));
  for(const t of ITEM.values()) if(t.cat==='꽃씨'){
    const base=t.price,deal=()=>t.id==='s-'+(1+(today()*5+3)%7);
    Object.defineProperties(t,{normalPrice:{value:base},deal:{get:deal},price:{get:()=>deal()?Math.ceil(base/2):base}});
  }
  const isBuilding = (id) => id.startsWith('13-') || id === '10-7';
  const ROUND = new Set(['05-1', '05-9', '05-10', '05-11', '05-12', 'd-1', 'd-2', 'd-3', 'd-4', 'd-5', 'd-6', 'd-7', 'd-8']);
  function asset(id){return id.startsWith('mark-')?'art/crops/sign-'+id.slice(5)+'.webp':id.startsWith('field/')?'art/crops/'+id.slice(6)+'.webp':'art/shop/'+id+'.webp';}
  const imgs = {}, pic = (id) => imgs[id] || (imgs[id] = Object.assign(new Image(), { src: asset(id), onload: () => { try { window.SlimeDecor && window.SlimeDecor.onload && window.SlimeDecor.onload(); } catch (e) {} } }));
  const parse = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const ZONE = window.SLIME_DECOR_ZONE === 'gh' ? 'gh' : 'put'; let snapshot, readable, st = load(), cells = null; const here = () => st[ZONE];
  function load() { // 이상한 줄만 버려요
    let v;
    readable = false;
    try {
      snapshot = localStorage.getItem(KEY);
      v = snapshot === null ? {} : JSON.parse(snapshot);
      const record = o => o && typeof o === 'object' && !Array.isArray(o);
      readable = record(v) && (v.own === undefined || record(v.own)) &&
        (v.flowers === undefined || record(v.flowers)) &&
        (v.put === undefined || Array.isArray(v.put)) && (v.gh === undefined || Array.isArray(v.gh));
    } catch (e) {}
    const own = {}, put = [], gh = [], flowers = {};
    if (v && typeof v === 'object') { for (const k in v.own || {}) if (ITEM.has(k) && Number.isSafeInteger(v.own[k]) && v.own[k] > 0) own[k] = k==='05-8'?v.own[k]:Math.min(999, v.own[k]); for (const k in v.flowers || {}) if (/^[1-7]$/.test(k) && Number.isSafeInteger(v.flowers[k]) && v.flowers[k] > 0) flowers[k] = Math.min(999, v.flowers[k]); const used = {}; for (const [key, out] of [['put', put], ['gh', gh]]) for (const p of Array.isArray(v[key]) ? v[key] : []) if (Array.isArray(p) && ITEM.has(p[0]) && Number.isInteger(p[1]) && Number.isInteger(p[2]) && Math.abs(p[1]) < 99 && Math.abs(p[2]) < 99) { used[p[0]] = (used[p[0]] || 0) + 1; if (used[p[0]] <= (own[p[0]] || 0) && ITEM.get(p[0]).kind !== 'w' && (key === 'put' || ITEM.get(p[0]).gh)) out.push(p[0][0] === 's' ? [p[0], p[1], p[2], p[3] ? 1 : 0, Number.isSafeInteger(p[4]) ? p[4] : today()] : [p[0], p[1], p[2], p[3] ? 1 : 0]); } }
    return { own, put, gh, flowers };
  }
  window.addEventListener('storage',e=>{if(e.key===KEY&&!away)window.SlimeDecor.reload();});
  let away = false; // 다른 섬 구경 중: 내 저장은 그대로 두고 보여 주기만
  function save() { cells = null; if (away) return true; if (!readable) return false; try { if(localStorage.getItem(KEY)!==snapshot)return false; const raw=JSON.stringify(st);localStorage.setItem(KEY,raw);snapshot=raw;return true; } catch (e) { return false; } }
  function remaining() {
    const counts = { ...st.own };
    const used = id => { if (counts[id] > 0) counts[id]--; };
    for (const p of st.put) used(p[0]);
    for (const p of st.gh) used(p[0]);
    const theme = parse('slimelab.myroom.theme.v1')?.room || ({98:'classic', aqua:'aqua', aero:'aero'})[localStorage.getItem('slime-skin')] || 'pink';
    for (const room of [theme, 'sub1', 'sub2', 'sub3', 'sub4']) {
      const items = parse('slimelab.topdown.' + room + '.v2')?.items || {};
      for (const [key, item] of Object.entries(items)) {
        const match = /^home:([^:]+):/.exec(key);
        if (match && item && !item.stored) used(match[1]);
      }
    }
    return counts;
  }
  const left = id => remaining()[id] || 0;
  const rect = (p) => { const t = ITEM.get(p[0]), side = p[3] && t.turn; return { c: p[1], r: p[2] - (side ? 0 : t.fd - 1), w: side ? 1 : t.fw, h: side ? 1 : t.fd }; };
  function grid() { if (cells) return cells; cells = { b: new Map(), n: new Map(), g: new Map() }; here().forEach((p, i) => { const R = rect(p), k = ITEM.get(p[0]).kind; for (let a = 0; a < R.w; a++) for (let b = 0; b < R.h; b++) cells[k === 'r' ? 'g' : k].set((R.c + a) + ',' + (R.r + b), i); }); return cells; }
  function buy(id) { if (away || !readable) return false; // 물건을 먼저 적고 젤리를 빼요. 실패하면 둘 다 되돌려요
    const t = ITEM.get(id);
    if (!t || (id!=='05-8'&&(st.own[id]||0)>=999) || (isBuilding(id)&&st.own[id])) return false;
    if(localStorage.getItem(KEY)!==snapshot){st=load();cells=null;return false;}
    st.own[id] = (st.own[id] || 0) + 1;
    const entries=[[KEY,st]];
    if(id==='13-2'){const ledger=IslandLife.state();ledger.cafeBuilt=ledger.day;entries.push(['slimelab.island.life.v1',ledger]);}
    if(IslandLife.changeJelly(-t.price,{records:entries})){snapshot=localStorage.getItem(KEY);return true;}
    if(!--st.own[id])delete st.own[id];return false;
  }
  function fits(p, free, skip) { // free(c,r,막힘) = 섬에서 놓아도 되는 칸인지
    const t = ITEM.get(p[0]), R = rect(p), G = grid();
    for (let a = 0; a < R.w; a++) for (let b = 0; b < R.h; b++) { const c = R.c + a, r = R.r + b, k = c + ',' + r; if (!free(c, r, t.kind === 'b')) return false; const hit = t.kind === 'g' || t.kind === 'r' ? [G.g] : [G.b, G.n]; for (const m of hit) if (m.has(k) && m.get(k) !== skip) return false; }
    return true;
  }
  const seen = (p, v) => !v || (p[1] * 32 < v[0] + v[2] + 150 && p[1] * 32 > v[0] - 180 && p[2] * 32 < v[1] + v[2] + 190 && p[2] * 32 > v[1] - 130); // 15 화면 밖은 안 그려요
  const at = (c, r) => { const G = grid(), k = c + ',' + r; for (const m of [G.b, G.n, G.g]) if (m.has(k)) return m.get(k); return -1; };
  function paint(g, p, alpha, filterSprite) {
    const t = ITEM.get(p[0]), side = p[3] && t.turn, im = pic(p[0][0] === 's' ? 'f' + p[0].slice(2) + '-' + stage(p) : side ? t.turn : t.id); if (!im.naturalWidth) return; if (alpha !== undefined) g.globalAlpha = alpha;
    if (t.kind === 'g' && ROUND.has(t.id)) { // 11/24 사용자: 디딤돌은 한 칸에 동그라미 하나(돌은 칸마다 조금씩 다른 모양)
      const v = t.id === '05-1' ? ['', '', 'b', 'c', 'c', 'd'][((Math.imul(p[1] + 50, 73856093) ^ Math.imul(p[2] + 50, 19349663)) >>> 7) % 6] : '', sm = pic(t.id + v), im2 = sm.naturalWidth ? sm : im, w = 30, h = w * im2.naturalHeight / im2.naturalWidth; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(im2, p[1] * 32 + 16 - w / 2, p[2] * 32 + 16 - h / 2 + 1, w, h); }
    else if(t.id==='05-8' && !away && ZONE==='put'){
      const x=p[1]*32,y=p[2]*32, draw=(id)=>{const a=pic('field/'+id);if(a.naturalWidth)g.drawImage(a,x,y,32,32);};
      draw('rim-inner');
      for(const [dir,dx,dy] of [['n',0,-1],['s',0,1],['e',1,0],['w',-1,0]]){
        const i=grid().g.get((p[1]+dx)+','+(p[2]+dy));if(here()[i]?.[0]!=='05-8')draw('rim-edge-'+dir);
      }
      const plant=window.islandPlants?.[p[1]+','+p[2]];
      if(plant){const a=pic('field/'+plant.id+'-'+IslandLife.stage(plant,window.islandDay));if(a.naturalWidth)g.drawImage(a,x,y-6,32,32);} // 12/10 사용자 '흙 가운데서 자라면': 6 올림
    }
    else if (t.kind === 'g') { g.imageSmoothingEnabled = true; g.drawImage(im, p[1] * 32, p[2] * 32, 32, 32); }
    else { const sprite=filterSprite?filterSprite(im):im; const w = p[0][0] === 's' ? [0, 20, 26, 32][stage(p)] : side ? t.tw : t.w, h = w * (sprite.naturalHeight||sprite.height) / (sprite.naturalWidth||sprite.width), R = rect(p), x = (R.c + R.w / 2) * 32, y = (p[2] + 1) * 32 - 3; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; if (t.kind === 'b') { g.save(); g.globalAlpha = (alpha === undefined ? 1 : alpha) * .2; g.fillStyle = '#1f4a1c'; g.beginPath(); g.ellipse(x, y - 1, Math.min(w * .42, R.w * 15), 4, 0, 0, 7); g.fill(); g.restore(); } if (p[3] && !t.turn) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(sprite, -w / 2, y - h, w, h); g.restore(); } else g.drawImage(sprite, x - w / 2, y - h, w, h); }
    g.globalAlpha = 1; g.imageSmoothingEnabled = false;
  }
  window.SlimeDecor = {
    reload(){st=load();cells=null;}, asset, CATS, BUILD, ITEM, isBuilding, pic, buy, left, remaining, rect, fits, at, paint, get put() { return here(); }, get own() { return st.own; },
    blocks: (c, r) => grid().b.has(c + ',' + r),
    ground(g,v,transform){
      for(const kind of ['g','r'])for(const p of here()){
        if(ITEM.get(p[0]).kind!==kind||!seen(p,v))continue;
        g.save();transform?.(g,p);paint(g,p);g.restore();
      }
    },
    things: (v) => here().filter((p) => seen(p, v) && !['g', 'r'].includes(ITEM.get(p[0]).kind)).map((p) => ({ kind: 'd', p, z: (p[2] + 1) * 32 - (ITEM.get(p[0]).kind === 'n' ? 13 : 6) })),
    add: (p, back) => { if (!back && left(p[0]) < 1) return false; if (p[0][0] === 's' && !Number.isInteger(p[4])) p[4] = today(); here().push(p); return save() || (here().pop(), cells = null, false); },
    DIY, FLOWER, stage, get flowers() { return st.flowers; },
    bloom: (c, r) => here().find((p) => p[0][0] === 's' && p[1] === c && p[2] === r && stage(p) === 3),
    pick: (p) => { const k = p[0].slice(2), d0 = p[4]; if(stage(p)<3)return ''; if((st.flowers[k]||0)>=999)return ''; p[4] = today() - 1; st.flowers[k] = (st.flowers[k] || 0) + 1; if (save()) {IslandLife.record('pickFlower');return FLOWER[k - 1];} p[4] = d0; st.flowers[k]--; return ''; },
    canMake: (id) => { const a = DIY.find((q) => q[0] === id); return !!a && left('05-1') > 0 && Object.keys(a[2]).every((k) => (st.flowers[k] || 0) >= a[2][k]); },
    WOOD: [['05-3', 1], ['04-3', 1], ['08-1', 3], ['06-1', 6]], // 11/24 사용자: 나무를 해서 만드는 것
    makeWood(id) { const a = this.WOOD.find((q) => q[0] === id); if (!a || away || (st.own[id]||0)>=999 || !window.SlimeBag || SlimeBag.wood < a[1]) return false; const n0 = st.own[id] || 0; st.own[id] = n0 + 1; if (save() && SlimeBag.spendWood(a[1])) return true; if (n0) st.own[id] = n0; else delete st.own[id]; save(); return false; },
    make(id) { if (away || !this.canMake(id) || (st.own[id]||0)>=999) return false; const a = DIY.find((q) => q[0] === id), back = JSON.stringify(st); for (const k in a[2]) { st.flowers[k] -= a[2][k]; if (!st.flowers[k]) delete st.flowers[k]; } st.own['05-1']--; if (!st.own['05-1']) delete st.own['05-1']; st.own[id] = (st.own[id] || 0) + 1; if (save()) {IslandLife.record('craftStone');return true;} st = JSON.parse(back); cells = null; return false; },
    visit(list, ok) { away = true; st = { own: {}, put: [], gh: [], flowers: st.flowers }; cells = null; for (const p of list) { if (ITEM.has(p[0]) && ok(p)) { st.put.push(p); const R = rect(p), k = ITEM.get(p[0]).kind, G = grid(); for (let a = 0; a < R.w; a++) for (let b = 0; b < R.h; b++) G[k === 'r' ? 'g' : k].set((R.c + a) + ',' + (R.r + b), st.put.length - 1); } } cells = null; },
    take: (i) => { const p = here().splice(i, 1)[0]; cells = null; return p; }, // 10 끌고 있는 동안엔 저장은 그대로(중간에 꺼져도 안 사라져요)
    flush: () => save(),
    usable: (id) => !!ITEM.get(id) && (ZONE === 'put' || ITEM.get(id).gh) && id !== '13-1' && ITEM.get(id).kind !== 'w', // 벽장식은 내 방에서만
    trees: () => st.put.filter((p) => /나무$/.test(ITEM.get(p[0]).cat)).length
  };
})();
