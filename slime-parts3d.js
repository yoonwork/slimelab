// 진짜 3D 파츠: 사진 속 진주·별·조개·돌을 사진에서 그대로 오려 단단한 입체 위에 입혔어요.
// 사진에 그려 둔 파츠는 손가락에 끌리면 물감처럼 뭉개지지만, 이 파츠들은 언제나 모양이 그대로예요(위치·회전만 바뀌어요).
// 빛깔·금박 주름·조개 무늬는 사진 픽셀 그대로라, 가만히 있을 때는 원본 사진과 거의 같게 보여요. 인스턴싱이라 아이폰에서도 가벼워요.
//
// 쓰는 법(jelly.html 장면 기준: 사진 평면 PIW×PIH, 가운데 (0, TH, PZC), +Y가 위, +Z가 사진 아래쪽):
//   import { addSlimeParts, SLIME_BASE } from './slime-parts3d.js';
//   // 사진은 SLIME_BASE[set]의 깨끗한 사진(물체를 지운 것)을 쓰세요. 원본을 쓰면 파츠가 두 겹으로 보여요
//   const parts = addSlimeParts(scene, { set: 'starpearl', width: PIW, height: PIH, axes: 'xz', center: [0, TH, PZC] });
//   parts.ready;                          // 아틀라스가 뜨면 true로 끝나는 Promise(실패하면 false). 그 전에는 파츠가 안 보여요
//   parts.parts[i];                       // { kind, u, v, r }: i번 파츠의 처음 자리(u,v: 0~1, 왼쪽 위가 0,0)와 크기(월드 단위)
//   parts.setPart(i, u, v, lift, rot, sx, sy);  // i번 파츠를 옮겨요. lift: 사진 평면 위 표면 높이(월드), rot: 회전(라디안), sx·sy: 표면 기울기(u쪽·v쪽 높이 변화/월드 거리)
//   parts.carry((u0, v0, i) => [u, v, lift, dRot, sx, sy]);  // 전부 한 번에: 시뮬레이션이 처음 자리를 받아 지금 자리를 돌려줘요
//   parts.press(u, v, radiusU, amount, id); parts.release(id);  // 손가락마다 따로(id). 누른 자리 근처 파츠가 살짝 가라앉아요. release()는 전부 해제
//   parts.setSink(i, 0~1);                // 한 파츠만 직접 가라앉히기
//   parts.update(dt);                     // 매 프레임 한 번. 다시 그려야 하면 true를 돌려줘요(필요할 때만 그리는 화면용)
//   parts.setVisible(on); parts.setShadow(on); parts.dispose();
// 옵션: set 'starpearl'|'glasssea', axes 'xy'(+Z가 위)|'xz'(+Y가 위, jelly.html 장면), width·height·center(사진 평면 전체),
//       scale(크기 배율), quality(1 보통, .5 폴리곤 줄임), density(1 전부, .6이면 작은 별만 40% 줄임), renderOrder, shadow(그림자 세기 배율),
//       sharpen(사진 셰이더와 같은 또렷함 값, jelly.html 지금 값은 .38), depthTest(기본 false: 비탈진 표면에 안 잘려요), base(이미지 경로 앞부분)
import * as THREE from './three.module.min.js';

const PHOTO_W = 1152, PHOTO_H = 1728; // 원본 사진 크기: 자리 표는 이 픽셀 기준이에요
export const SLIME_BASE = { starpearl: 'img/starpearl-base.jpg', glasssea: 'img/glass-sea-base.jpg' }; // 파츠와 짝이 되는 깨끗한 사진
export const SLIME_ATLAS = { starpearl: 'img/starpearl-parts.webp', glasssea: 'img/glass-sea-parts.webp' }; // 오려 낸 파츠 모음(알파에 윤곽 거리)
// 파츠 표: [종류, 가운데x, y, 크기(가운데에서 제일 먼 윤곽까지, 사진 픽셀), 아틀라스x, y, 칸 한 변, 안쪽 최대 거리 비율, 높이(0이면 종류 기본값), 윤곽 흐림(사진에서 잰 픽셀)]
const DATA = {
  starpearl: { size: [1024, 1336], rows: [[1,482,28,36.6,457,601,108,0.93,0.0,1.6],[1,1055,20,28.2,3,924,84,0.937,0.0,1.5],[1,145,201,38.2,733,474,112,0.948,0.0,1.1],[1,1093,196,34.2,322,716,100,0.709,0.0,1.1],[1,166,326,64.3,3,3,188,0.595,0.0,1.1],[1,140,428,55.9,194,3,164,0.66,0.0,1.1],[1,51,464,22.9,299,1011,68,0.862,0.0,1.1],[1,96,323,17.0,168,1151,50,1.0,0.0,1.1],[1,769,309,37.1,118,601,110,0.898,0.0,1.3],[1,424,359,16.9,221,1151,50,1.0,0.0,1.1],[1,798,394,15.0,3,1206,44,1.0,0.0,1.1],[1,491,408,14.3,614,1206,42,1.0,0.0,1.1],[1,1072,440,17.2,912,1086,52,1.0,0.0,1.1],[1,546,468,54.0,361,3,158,0.842,0.0,1.1],[1,336,556,32.9,3,825,96,0.993,0.0,1.1],[1,390,510,17.7,967,1086,52,1.0,0.0,1.1],[1,438,609,19.8,259,1086,58,1.0,0.0,1.1],[1,504,616,23.3,370,1011,68,1.0,0.0,1.1],[1,720,713,25.6,428,924,76,0.932,0.0,1.1],[1,1058,668,27.2,262,924,80,0.955,0.0,1.1],[1,697,666,25.1,586,924,74,0.479,0.0,1.1],[1,252,748,33.8,425,716,100,0.874,0.0,1.2],[1,312,788,19.4,320,1086,58,1.0,0.0,1.1],[1,501,843,16.9,274,1151,50,1.0,0.0,1.1],[1,528,877,15.1,745,1151,46,1.0,0.0,1.1],[1,372,875,14.7,50,1206,44,1.0,0.0,1.1],[1,299,916,48.7,3,194,144,1.0,0.0,1.1],[1,1026,858,19.5,381,1086,58,0.971,0.0,1.1],[1,929,917,43.0,529,341,126,0.924,0.0,1.1],[1,24,1114,36.7,568,601,108,0.913,0.0,1.1],[1,163,1108,16.0,592,1151,48,1.0,0.0,1.1],[1,432,1155,19.4,442,1086,58,1.0,0.0,1.1],[1,619,1116,24.3,894,924,72,0.925,0.0,1.1],[1,588,1154,15.5,794,1151,46,1.0,0.0,1.1],[1,807,1132,38.5,499,474,114,0.929,0.0,1.1],[1,1116,1222,20.6,855,1011,62,1.0,0.0,1.1],[1,508,1278,29.1,854,825,86,0.91,0.0,1.1],[1,316,1310,19.0,564,1086,56,0.979,0.0,1.1],[1,513,1408,43.3,136,341,128,0.89,0.0,1.1],[1,682,1390,24.1,3,1011,72,0.994,0.0,1.1],[1,758,1400,21.6,721,1011,64,0.929,0.0,1.1],[1,1056,1556,18.6,623,1086,56,1.0,0.0,1.1],[1,1130,1584,36.3,790,601,106,0.796,0.0,1.1],[1,28,1486,22.2,583,1011,66,0.916,0.0,1.1],[1,312,1517,20.3,133,1086,60,0.997,0.0,1.1],[1,690,1540,31.8,102,825,94,0.702,0.0,1.3],[1,660,1500,19.2,503,1086,58,1.0,0.0,1.2],[1,594,1578,17.1,327,1151,50,1.0,0.0,1.1],[1,86,1653,24.6,78,1011,72,1.0,0.0,1.1],[1,24,1694,17.7,3,1151,52,0.723,0.0,1.5],[1,610,1710,35.8,899,601,106,0.54,0.0,1.1],[1,261,64,12.8,175,1253,38,1.0,0.0,1.8],[1,314,62,18.0,741,1086,54,0.934,0.0,1.8],[1,438,62,9.6,110,1296,30,0.909,0.0,1.7],[1,534,120,15.0,97,1206,44,1.0,0.0,1.2],[1,555,244,15.2,843,1151,46,1.0,0.0,1.1],[1,524,278,34.6,112,716,102,0.735,0.0,1.1],[1,410,268,13.2,839,1206,40,0.98,0.0,1.4],[1,381,428,14.6,144,1206,44,0.732,0.0,1.7],[1,619,187,16.9,380,1151,50,0.875,0.0,1.4],[1,774,262,14.1,659,1206,42,0.789,0.0,1.1],[1,819,278,13.4,882,1206,40,0.82,0.0,1.1],[1,606,492,12.6,216,1253,38,0.975,0.0,1.4],[1,640,448,9.6,143,1296,30,0.474,0.0,1.1],[1,778,555,12.5,257,1253,38,1.0,0.0,1.1],[1,919,107,27.5,177,924,82,0.773,0.0,1.1],[1,998,42,16.2,643,1151,48,1.0,0.0,1.1],[1,992,286,15.8,694,1151,48,0.822,0.0,1.2],[1,745,982,17.0,433,1151,50,0.686,0.0,1.1],[1,995,1021,15.0,191,1206,44,1.0,0.0,1.1],[1,1028,1056,22.9,441,1011,68,0.901,0.0,1.1],[1,1122,1000,11.7,421,1253,36,1.0,0.0,1.1],[1,27,1172,13.7,925,1206,40,1.0,0.0,1.1],[1,47,1312,11.2,655,1253,34,0.726,0.0,1.1],[1,74,1421,17.8,798,1086,54,0.974,0.0,1.1],[1,364,1489,13.1,968,1206,40,0.762,0.0,1.1],[1,142,1558,12.0,460,1253,36,1.0,0.0,1.1],[1,116,1608,14.5,238,1206,44,0.682,0.0,1.1],[1,159,1652,9.3,176,1296,30,0.555,0.0,1.1],[1,157,1406,28.1,90,924,84,0.373,0.0,1.1],[1,189,1468,11.2,692,1253,34,0.685,0.0,1.1],[1,345,1270,6.2,275,1296,24,0.22,0.0,1.1],[1,724,1352,14.7,285,1206,44,0.836,0.0,1.1],[1,726,1434,13.7,704,1206,42,0.955,0.0,1.1],[1,658,1380,10.1,40,1296,32,0.773,0.0,1.1],[1,991,1578,14.3,749,1206,42,1.0,0.0,1.1],[1,1110,1552,11.3,729,1253,34,0.918,0.0,1.1],[1,755,1619,12.0,499,1253,36,0.956,0.0,1.1],[1,1068,1305,11.5,766,1253,34,0.922,0.0,1.1],[1,616,1186,14.1,794,1206,42,0.689,0.0,1.4],[1,958,1676,13.7,3,1253,40,0.933,0.0,1.1],[1,838,796,9.4,209,1296,30,0.462,0.0,1.1],[1,356,18,31.8,199,825,94,0.878,0.0,1.5],[1,1121,69,48.9,150,194,144,0.834,0.0,1.3],[1,274,218,40.0,257,474,118,0.975,0.0,1.1],[1,858,360,38.3,848,474,112,0.846,0.0,1.1],[1,549,646,30.0,581,825,88,0.919,0.0,1.1],[1,696,576,25.7,507,924,76,0.835,0.0,1.1],[1,1136,585,29.7,672,825,88,0.612,0.0,1.1],[1,904,802,42.2,658,341,124,0.894,0.0,1.1],[1,119,859,38.9,616,474,114,0.938,0.0,1.1],[1,21,852,33.3,631,716,98,0.831,0.0,1.1],[1,60,816,18.5,682,1086,56,1.0,0.0,1.1],[1,418,836,20.6,920,1011,62,1.0,0.0,1.8],[1,425,950,33.5,732,716,98,0.786,0.0,1.1],[1,16,996,22.2,652,1011,66,0.923,0.0,1.1],[1,698,1125,46.5,587,194,136,0.751,0.0,1.1],[1,868,1254,37.1,231,601,110,0.832,0.0,1.1],[1,1054,1246,51.2,522,3,150,0.88,0.0,1.1],[1,590,1374,44.2,3,341,130,0.967,0.0,1.1],[1,1030,1511,31.4,296,825,92,1.0,0.0,1.1],[1,88,604,20.5,196,1086,60,1.0,0.0,1.1],[1,160,1250,37.1,344,601,110,1.0,0.0,1.8],[1,183,372,17.0,486,1151,50,1.0,0.0,1.1],[1,204,1016,14.9,332,1206,44,1.0,0.0,1.1],[1,734,185,20.6,3,1086,62,0.799,0.0,1.1],[1,760,226,17.7,58,1151,52,0.971,0.0,1.1],[1,608,265,14.5,379,1206,44,1.0,0.0,1.3],[1,638,276,14.6,426,1206,44,1.0,0.0,1.3],[1,730,292,11.8,538,1253,36,0.89,0.0,1.1],[1,20,405,17.3,113,1151,52,0.909,0.0,1.4],[1,136,602,14.9,473,1206,44,1.0,0.0,1.1],[1,865,764,11.0,803,1253,34,0.597,0.0,1.1],[1,1000,1184,16.6,539,1151,50,1.0,0.0,1.1],[1,780,1225,21.6,788,1011,64,0.673,0.0,1.1],[1,642,318,18.3,855,1086,54,0.701,0.0,1.4],[1,914,13,13.2,46,1253,40,0.641,0.16,1.2],[1,304,18,10.7,75,1296,32,1.0,0.16,1.8],[1,974,48,12.6,298,1253,38,1.0,0.16,1.1],[1,838,50,12.2,577,1253,36,0.846,0.16,1.1],[1,202,66,12.6,339,1253,38,0.921,0.16,1.5],[1,1140,119,11.2,840,1253,34,0.751,0.16,1.1],[1,1128,162,13.7,89,1253,40,1.0,0.16,1.2],[1,68,374,14.9,520,1206,44,1.0,0.16,1.1],[1,705,370,12.6,380,1253,38,0.956,0.16,1.1],[1,76,410,15.3,892,1151,46,1.0,0.16,1.3],[1,90,572,9.0,242,1296,30,0.806,0.16,1.3],[1,262,677,11.0,877,1253,34,0.884,0.16,1.1],[1,86,784,11.3,914,1253,34,0.896,0.16,1.1],[1,311,854,11.3,951,1253,34,1.0,0.16,1.1],[1,1008,974,15.2,941,1151,46,1.0,0.16,1.1],[1,60,976,12.1,616,1253,36,1.0,0.16,1.1],[1,453,1456,14.5,567,1206,44,0.914,0.16,1.1],[1,194,1636,11.6,3,1296,34,0.815,0.16,1.1],[1,768,1658,13.2,132,1253,40,1.0,0.16,1.8],[0,372,115,43.0,785,341,124,1.0,0.0,5.2],[0,178,2,41.0,378,474,118,1.0,0.0,6.0],[0,16,15,32.0,391,825,92,1.0,0.0,1.2],[0,953,188,24.0,153,1011,70,1.0,0.0,4.3],[0,1044,327,45.0,267,341,128,1.0,0.0,3.8],[0,276,331,51.5,675,3,148,1.0,0.0,2.0],[0,13,340,32.0,486,825,92,1.0,0.0,3.8],[0,481,542,46.5,726,194,134,1.0,0.0,2.9],[0,820,666,45.0,398,341,128,1.0,0.0,3.0],[0,958,625,39.0,3,601,112,1.0,0.0,1.9],[0,1084,500,23.5,512,1011,68,1.0,0.0,1.8],[0,218,815,43.0,3,474,124,1.0,0.0,3.1],[0,1122,920,30.5,763,825,88,1.0,0.0,2.1],[0,602,1006,51.5,826,3,148,1.0,0.0,2.4],[0,947,1060,37.5,679,601,108,1.0,0.0,3.7],[0,1054,1159,37.0,3,716,106,1.0,0.0,3.7],[0,881,1191,24.5,226,1011,70,1.0,0.0,3.6],[0,201,939,21.5,68,1086,62,1.0,0.0,2.0],[0,110,1356,46.5,863,194,134,1.0,0.0,2.1],[0,118,1474,49.5,297,194,142,1.0,0.0,3.7],[0,84,1557,35.5,217,716,102,1.0,0.0,3.5],[0,452,1515,34.5,833,716,98,1.0,0.0,2.6],[0,780,1482,28.0,345,924,80,1.0,0.0,4.6],[0,842,1519,26.0,663,924,74,1.0,0.0,2.0],[0,1070,1442,43.5,130,474,124,1.0,0.0,2.8],[0,910,1644,50.0,442,194,142,1.0,0.0,2.9],[0,730,1672,25.5,740,924,74,1.0,0.0,5.3],[0,156,1707,35.0,528,716,100,1.0,0.0,3.7],[0,1126,1672,25.5,817,924,74,1.0,0.0,3.9]] },
  glasssea: { size: [1024, 736], rows: [[2,1080,1420,34.9,491,555,92,1.0,0.6,1.1],[2,142,800,100.2,312,3,262,1.0,0.42,1.1],[2,263,888,44.7,146,555,118,1.0,0.5,1.1],[2,892,674,117.2,3,3,306,1.0,0.5,1.1],[2,226,1280,98.3,577,3,256,1.0,0.5,1.1],[2,90,1318,53.2,3,555,140,1.0,0.55,1.1],[2,965,1283,61.0,602,312,160,1.0,0.55,1.1],[2,750,1208,91.9,3,312,240,1.0,0.4,1.1],[2,1007,1154,68.6,246,312,180,1.0,0.4,1.1],[2,549,1121,60.9,765,312,160,1.0,0.42,1.1],[2,249,395,45.0,267,555,118,1.0,0.6,1.1],[2,922,1556,65.1,429,312,170,1.0,0.3,1.1],[3,395,825,11.0,957,555,34,1.0,0.85,3.0],[3,530,838,10.0,188,698,32,1.0,0.85,1.1],[3,1034,1096,8.0,328,698,28,1.0,0.85,1.5],[3,70,377,21.0,586,555,62,1.0,0.85,6.0],[3,230,827,14.0,828,555,42,1.0,0.85,2.1],[3,335,943,10.0,223,698,32,1.0,0.85,1.1],[3,187,457,11.0,3,698,34,1.0,0.85,2.4],[3,797,577,18.0,771,555,54,1.0,0.85,4.1],[3,1065,1002,11.0,40,698,34,1.0,0.85,1.8],[3,107,1412,19.0,712,555,56,1.0,0.85,1.8],[3,37,1191,11.0,77,698,34,1.0,0.85,1.8],[3,63,1262,11.0,114,698,34,1.0,0.85,1.7],[3,60,1472,10.0,258,698,32,1.0,0.85,1.6],[3,944,1351,12.0,918,555,36,1.0,0.85,2.2],[3,1001,1231,10.0,293,698,32,1.0,0.85,2.2],[3,817,1598,11.0,151,698,34,1.0,0.85,3.2],[3,726,1674,14.0,873,555,42,1.0,0.85,6.0],[3,438,890,34.0,388,555,100,1.0,0.85,1.1],[3,588,1063,20.0,651,555,58,1.0,0.85,2.9]] },
};

const KINDS = ['pearl', 'star', 'shell', 'bead'];
// z: 높이(크기 배수) / lift: 사진 평면에서 띄우는 높이 / sink: 꾹 눌렀을 때 내려가는 깊이 / off: 그림자 치우침 x,y(크기 배수) / near: 진한 그림자 폭 / str: 그림자 세기
const LOOK = {
  pearl: { z: 1, lift: .02, sink: .28, off: [.05, .07], near: .36, str: .62 },
  star: { z: .24, lift: .02, sink: .1, off: [.03, .05], near: .5, str: .6 },
  shell: { z: .45, lift: .02, sink: .1, off: [.025, .04], near: .42, str: .62 },
  bead: { z: .85, lift: .02, sink: .16, off: [.05, .07], near: .4, str: .62 },
};
const SETLOOK = { starpearl: { env: [.3, .25, .52], shadow: [.03, .015, .09], k: 1 }, glasssea: { env: [.74, .85, .84], shadow: [.2, .22, .16], k: .5 } };

// ── 도형 ─────────────────────────────────
// 진주·구슬: 위쪽 반구(윤곽은 아틀라스가 정해요, 그래서 살짝 크게)
function domeGeo(q) { const g = new THREE.SphereGeometry(1, q > .6 ? 26 : 16, q > .6 ? 9 : 6, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2); g.scale(1.06, 1.06, 1); return slim(g); }
// 별·조개·돌: 격자를 아틀라스의 윤곽 거리만큼 들어 올려요(별은 지붕처럼 각지게, 조개·돌은 둥글게)
function gridGeo(n) { return slim(new THREE.PlaneGeometry(2, 2, n, n)); }
function slim(g) { g.deleteAttribute('uv'); g.deleteAttribute('normal'); return g; }

// ── 재질: 아틀라스 그대로 그려요(장면 조명·톤매핑과 상관없이 사진과 같은 값). 사진 슬라임 셰이더와 똑같이 값을 그대로 내보내요 ──
const VS_PART = `
uniform sampler2D uAtlas;
attribute vec4 aRect;  // 칸 가운데 u,v / 반폭 u,v
attribute vec4 aShape; // 칸 반폭(크기 배수), 높이, 안쪽 최대 거리, 가장자리 폭(알파 단위)
attribute vec3 aDyn;   // 흔들림 x,y, 가라앉음
varying vec2 vUv; varying vec3 vL; varying vec3 vDyn; varying float vEdge;
void main() {
#ifdef DOME
  vec2 l = position.xy; float z = position.z * aShape.y;
#else
  vec2 l = position.xy * aShape.x;
  float t = clamp((texture2D(uAtlas, aRect.xy + position.xy * aRect.zw).a - .5) * 2. / aShape.z, 0., 1.);
  #ifdef ROUND
  float z = aShape.y * sqrt(1. - (1. - t) * (1. - t));
  #else
  float z = aShape.y * t;
  #endif
#endif
  vUv = aRect.xy + l / aShape.x * aRect.zw;
  vL = vec3(l, z); vDyn = aDyn; vEdge = aShape.w;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(l, z, 1.);
}`;
const FS_PART = `
uniform sampler2D uAtlas; uniform vec3 uEnv; uniform float uGlint; uniform vec2 uTexel; uniform float uSharp;
varying vec2 vUv; varying vec3 vL; varying vec3 vDyn; varying float vEdge;
void main() {
  vec4 t = texture2D(uAtlas, vUv);
  float w = max(fwidth(t.a) * .8, vEdge);
  float a = smoothstep(.5 - w, .5 + w, t.a);
  if (a < .004) discard;
  vec3 c = t.rgb;
#ifdef SHARP
  c += (c - (texture2D(uAtlas, vUv - vec2(uTexel.x, 0.)).rgb + texture2D(uAtlas, vUv + vec2(uTexel.x, 0.)).rgb + texture2D(uAtlas, vUv - vec2(0., uTexel.y)).rgb + texture2D(uAtlas, vUv + vec2(0., uTexel.y)).rgb) * .25) * uSharp;
#endif
  // 끌려서 기울 때만 면에 빛이 스쳐요. 가만히 있으면 사진 그대로예요
  if (abs(vDyn.x) + abs(vDyn.y) > .003) {
#ifdef DOME
    vec3 n0 = normalize(vL);
#else
    vec3 n0 = normalize(cross(dFdx(vL), dFdy(vL))); if (n0.z < 0.) n0 = -n0;
#endif
    vec3 n1 = normalize(n0 + vec3(vDyn.xy, 0.)), h = normalize(vec3(-.3, .45, .84));
    c += uGlint * max(0., pow(max(dot(n1, h), 0.), 36.) - pow(max(dot(n0, h), 0.), 36.));
  }
  // 눌려 가라앉으면 슬라임이 덮어 조금 어둡고 슬라임 색이 배요
  c = mix(c, c * .74 + uEnv * .14, clamp(vDyn.z, 0., 1.));
  gl_FragColor = vec4(clamp(c, 0., 1.), a);
}`;
// 닿은 자리 그림자: 파츠 윤곽 그대로 바깥쪽으로 번져요. 별이면 별 모양 그림자예요
const VS_SHADOW = `
attribute vec4 aRect; attribute vec2 aShadow;
varying vec2 vUv; varying vec2 vS;
void main() { vUv = aRect.xy + position.xy * aRect.zw; vS = aShadow; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position.xy, 0., 1.); }`;
const FS_SHADOW = `
uniform sampler2D uAtlas; uniform vec3 uColor;
varying vec2 vUv; varying vec2 vS;
void main() {
  float d = (texture2D(uAtlas, vUv).a - .5) * 2.; // -1 멀리, 0 윤곽, + 안쪽
  float nearS = smoothstep(-vS.y, .03, d), farS = smoothstep(-1., .05, d);
  float a = (nearS * .74 + farS * farS * .26) * vS.x;
  if (a < .004) discard;
  gl_FragColor = vec4(uColor, a);
}`;

export function addSlimeParts(scene, opts = {}) {
  const set = opts.set || 'starpearl', data = DATA[set];
  if (!data) throw new Error('slime-parts3d: 모르는 set ' + set);
  const W = opts.width || 7.2, H = opts.height || W * PHOTO_H / PHOTO_W, axes = opts.axes || 'xy', S = opts.scale || 1;
  const q = opts.quality === undefined ? 1 : opts.quality, look = SETLOOK[set];
  const C = opts.center ? (opts.center.isVector3 ? opts.center.clone() : new THREE.Vector3(...opts.center)) : new THREE.Vector3();
  const order = opts.renderOrder === undefined ? 5 : opts.renderOrder, shadowK = (opts.shadow === undefined ? 1 : opts.shadow) * look.k, depthTest = !!opts.depthTest;
  const unit = W / PHOTO_W, asp = H / W; // 사진 1픽셀의 월드 크기
  // 사진 면의 방향: right(u+), down(v+), up(법선)
  const right = new THREE.Vector3(1, 0, 0), down = axes === 'xz' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, -1, 0), up = axes === 'xz' ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
  const basisQ = axes === 'xz' ? new THREE.Quaternion().setFromAxisAngle(right, -Math.PI / 2) : new THREE.Quaternion();

  let rows = data.rows;
  const keep = opts.density === undefined ? 1 : opts.density;
  if (keep < 1) { let n = 0; rows = rows.filter(r => !(r[0] === 1 && r[3] < 16) || (n++ * 7 % 10) / 10 < keep); } // 폰이 버거우면 작은 별부터 줄여요

  const group = new THREE.Group(); group.name = 'slime-parts'; group.visible = false; scene.add(group);
  const atlas = new THREE.TextureLoader();
  let wantVisible = true, needRender = false;
  const uAtlas = { value: null }, uEnv = { value: new THREE.Vector3(...look.env) }, uGlint = { value: set === 'glasssea' ? .22 : .4 };
  const [AW, AH] = data.size;
  const ready = new Promise(res => { const t = atlas.load((opts.base || '') + SLIME_ATLAS[set], tx => { group.visible = wantVisible; needRender = true; res(true); }, undefined, () => { console.warn('slime-parts3d: 아틀라스를 못 읽었어요', set); res(false); });
    t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = opts.anisotropy || 4; uAtlas.value = t; });

  const byKind = {}; rows.forEach(r => { const k = KINDS[r[0]]; (byKind[k] = byKind[k] || []).push(r); });
  const parts = [], meshes = {}, disposables = [];
  const total = rows.length;
  // 그림자는 한 묶음(파츠 전부)
  const shGeo = slim(new THREE.PlaneGeometry(2, 2)), shRect = new Float32Array(total * 4), shVal = new THREE.InstancedBufferAttribute(new Float32Array(total * 2), 2).setUsage(THREE.DynamicDrawUsage);
  shGeo.setAttribute('aShadow', shVal); shGeo.setAttribute('aRect', new THREE.InstancedBufferAttribute(shRect, 4));
  const shMat = new THREE.ShaderMaterial({ vertexShader: VS_SHADOW, fragmentShader: FS_SHADOW, uniforms: { uAtlas, uColor: { value: new THREE.Vector3(...look.shadow) } }, transparent: true, depthWrite: false, depthTest, toneMapped: false });
  const shMesh = new THREE.InstancedMesh(shGeo, shMat, total); shMesh.frustumCulled = false; shMesh.renderOrder = order - 1; shMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(shMesh); disposables.push(shGeo, shMat);

  const sharp = +opts.sharpen || 0;
  let shIdx = 0;
  for (const kind of KINDS) { const arr = byKind[kind]; if (!arr) continue;
    const dome = kind === 'pearl' || kind === 'bead', n = arr.length, L = LOOK[kind];
    const geo = dome ? domeGeo(q) : gridGeo(kind === 'star' ? (q > .6 ? 8 : 5) : (q > .6 ? 18 : 10));
    const rect = new Float32Array(n * 4), shape = new Float32Array(n * 4), dyn = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aRect', new THREE.InstancedBufferAttribute(rect, 4)); geo.setAttribute('aShape', new THREE.InstancedBufferAttribute(shape, 4)); geo.setAttribute('aDyn', dyn);
    const defines = {}; if (dome) defines.DOME = 1; if (kind === 'shell') defines.ROUND = 1; if (sharp) defines.SHARP = 1;
    const mat = new THREE.ShaderMaterial({ vertexShader: VS_PART, fragmentShader: FS_PART, defines, uniforms: { uAtlas, uEnv, uGlint, uTexel: { value: new THREE.Vector2(1 / AW, 1 / AH) }, uSharp: { value: sharp } }, transparent: true, depthWrite: false, depthTest, toneMapped: false });
    const mesh = new THREE.InstancedMesh(geo, mat, n); mesh.frustumCulled = false; mesh.renderOrder = dome ? order + 1 : order; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); group.add(mesh);
    meshes[kind] = mesh; disposables.push(geo, mat);
    arr.forEach(([, cx, cy, R, ax, ay, s, tmax, z, edge], i) => {
      const B = s / 2, D = Math.max(B - R, 2), cu = (ax + B) / AW, cv = 1 - (ay + B) / AH, hu = B / AW, hv = B / AH, sh = shIdx++;
      rect.set([cu, cv, hu, hv], i * 4); shRect.set([cu, cv, hu, hv], sh * 4);
      shape.set([B / R, z || L.z, tmax, edge / (2 * D)], i * 4);
      const u0 = cx / PHOTO_W, v0 = cy / PHOTO_H, sc = R * unit * S;
      parts.push({ kind, i, sh, u0, v0, r: sc, shK: 1 / (1 + (edge - 1.1) * .6), box: B / R, pad: D / R, u: u0, v: v0, lift: 0, rot: 0, rot0: 0, sx: 0, sy: 0, sinkM: 0, sink: 0, sinkV: 0, wx: 0, wy: 0, wvx: 0, wvy: 0, lx: u0, ly: v0, dirty: true }); });
  }

  // 파츠 한 개의 강체 변환: 위치·회전만. 찌그러뜨리는 값은 어디에도 없어요(배율은 처음 크기 그대로)
  const m = new THREE.Matrix4(), pos = new THREE.Vector3(), qt = new THREE.Quaternion(), qr = new THREE.Quaternion(), qs = new THREE.Quaternion(), qw = new THREE.Quaternion(), scl = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1), nrm = new THREE.Vector3(), axis = new THREE.Vector3();
  function place(p) {
    const K = p.kind, L = LOOK[K], x = (p.u - .5) * W, y = (p.v - .5) * H, g = meshes[K].geometry;
    const lifted = p.lift + L.lift * p.r - L.sink * p.r * p.sink;
    pos.copy(C).addScaledVector(right, x).addScaledVector(down, y).addScaledVector(up, lifted);
    qr.setFromAxisAngle(zAxis, p.rot);
    // 표면 기울기를 따라 눕혀요. v는 사진 아래쪽이라 법선 y에 부호가 반대로 들어가요
    qs.identity(); if (p.sx || p.sy) qs.setFromUnitVectors(zAxis, nrm.set(-p.sx, p.sy, 1).normalize());
    const wa = Math.hypot(p.wx, p.wy); qw.identity(); if (wa > 1e-4) qw.setFromAxisAngle(axis.set(-p.wy / wa, p.wx / wa, 0), wa);
    qt.copy(basisQ).multiply(qs).multiply(qw).multiply(qr);
    m.compose(pos, qt, scl.setScalar(p.r)); meshes[K].setMatrixAt(p.i, m); meshes[K].instanceMatrix.needsUpdate = true;
    g.attributes.aDyn.setXYZ(p.i, p.wx, p.wy, p.sink); g.attributes.aDyn.needsUpdate = true;
    // 그림자: 살짝 오른쪽 아래. 가라앉으면 더 붙어서 옅어져요
    const off = 1 - p.sink * .7, ox = L.off[0] * p.r * off, oy = L.off[1] * p.r * off;
    pos.copy(C).addScaledVector(right, x + ox).addScaledVector(down, y + oy).addScaledVector(up, p.lift + W * .0006);
    qt.copy(basisQ).multiply(qs).multiply(qr); m.compose(pos, qt, scl.setScalar(p.r * p.box)); shMesh.setMatrixAt(p.sh, m); shMesh.instanceMatrix.needsUpdate = true;
    shVal.setXY(p.sh, L.str * shadowK * p.shK * (1 - .3 * p.sink), L.near); // 초점 밖 파츠는 그림자도 옅어요 shVal.needsUpdate = true;
  }
  parts.forEach(place);
  const fingers = new Map();

  const api = {
    group, count: parts.length, set, ready,
    parts: parts.map(p => ({ kind: p.kind, u: p.u0, v: p.v0, r: p.r })), // 처음 자리와 크기(월드 단위)
    // 한 파츠를 옮겨요. 값이 안 바뀌면 건드리지 않아요
    setPart(i, u, v, lift = 0, rot, sx = 0, sy = 0) { const p = parts[i]; if (!p) return; if (p.u === u && p.v === v && p.lift === lift && p.sx === sx && p.sy === sy && (rot === undefined || p.rot === rot)) return; p.u = u; p.v = v; p.lift = lift; p.sx = Math.max(-.8, Math.min(.8, sx)); p.sy = Math.max(-.8, Math.min(.8, sy)); if (rot !== undefined) p.rot = rot; p.dirty = true; },
    // 전부 옮겨요: fn(원래u, 원래v, i) → [u, v, lift, 처음에서 더 돈 각도, sx, sy]
    carry(fn) { for (let i = 0; i < parts.length; i++) { const p = parts[i], o = fn(p.u0, p.v0, i); if (o) api.setPart(i, o[0], o[1], o[2] === undefined ? 0 : o[2], o[3] === undefined ? undefined : p.rot0 + o[3], o[4] || 0, o[5] || 0); } },
    setSink(i, amount) { const p = parts[i]; if (p) p.sinkM = Math.min(1, Math.max(0, amount)); },
    // 손가락마다 따로 기억해요. 파츠는 자기를 제일 세게 누르는 손가락만큼 가라앉아요
    press(u, v, radiusU = .12, amount = 1, id = 0) { fingers.set(id, { u, v, r: radiusU, a: amount }); },
    release(id) { if (id === undefined) fingers.clear(); else fingers.delete(id); },
    // 매 프레임: 가라앉음 스프링·흔들림을 풀고 바뀐 파츠만 다시 놓아요. 다시 그려야 하면 true
    update(dt = 1 / 60) { const h = Math.min(dt, .05); let moved = needRender; needRender = false;
      for (const p of parts) {
        const dx = p.u - p.lx, dy = p.v - p.ly; p.lx = p.u; p.ly = p.v;
        if ((dx || dy) && p.kind !== 'pearl' && p.kind !== 'bead') { p.wvx -= dx * 22; p.wvy += dy * 22; } // 끌리면 윗면이 살짝 뒤처지며 기울어요(면 빛이 반짝, 단단한 물체 느낌)
        if (p.wx || p.wy || p.wvx || p.wvy) { p.wvx += (-90 * p.wx - 9 * p.wvx) * h; p.wvy += (-90 * p.wy - 9 * p.wvy) * h; p.wx = Math.max(-.16, Math.min(.16, p.wx + p.wvx * h)); p.wy = Math.max(-.16, Math.min(.16, p.wy + p.wvy * h)); if (Math.abs(p.wx) + Math.abs(p.wy) + Math.abs(p.wvx) + Math.abs(p.wvy) < 1e-3) { p.wx = p.wy = p.wvx = p.wvy = 0; } p.dirty = true; }
        let t = p.sinkM; for (const f of fingers.values()) { const d = Math.hypot(p.u - f.u, (p.v - f.v) * asp) / f.r; if (d < 1) t = Math.max(t, f.a * (1 - d * d) * (1 - d * d)); }
        if (t !== p.sink || p.sinkV) { p.sinkV += ((t - p.sink) * 180 - 18 * p.sinkV) * h; p.sink += p.sinkV * h; if (Math.abs(t - p.sink) < .002 && Math.abs(p.sinkV) < .02) { p.sink = t; p.sinkV = 0; } p.sink = Math.max(-.1, Math.min(1.1, p.sink)); p.dirty = true; }
        if (p.dirty) { place(p); p.dirty = false; moved = true; }
      }
      return moved; },
    setVisible(on) { wantVisible = on; group.visible = on && !!(uAtlas.value && uAtlas.value.image); needRender = true; },
    setShadow(on) { shMesh.visible = on; needRender = true; },
    dispose() { scene.remove(group); disposables.forEach(d => d.dispose()); Object.values(meshes).forEach(mh => mh.dispose()); shMesh.dispose(); if (uAtlas.value) uAtlas.value.dispose(); },
  };
  return api;
}
