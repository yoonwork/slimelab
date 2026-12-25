/* 12/23 이번 주 대회: 주마다 게임 하나로 겨뤄요(ORDER 차례로 돌아요). 월요일 00:00(UTC, 한국 09:00)에 0부터 다시.
   세는 일은 toy-count.js(이번 주 칸: 키캡·계란은 횟수, 쌓기 둘은 한 판 최고 점수)가 하고, 여기는 선물·남은 날·지난주 결과 창을 맡아요.
   누구나: 정해진 만큼 하면 젤리 3, 젤리 7, 황금 왕관 키캡(이미 있으면 젤리 10).
   세계 1등은 7일, 2·3등은 3일 동안 광고 없음(사용자 '1등은 일주일동안 광고 없기'). 끝난 뒤 서버 등수로 정하고, monetization.js slimeSetNoAds 가 끝나는 시각을 기억해요.
   받은 기록: slimelab.contest.v1 = { g: { 주: [받은 칸] }, crown: 1, cw: 왕관 받은 주, p: { 주: 등수 선물 받음 }, seen: 결과 창을 본 주 } */
(() => {
  const keys = ['이번 주 대회', '키캡 대회', '황금 왕관'];
  const rows = {
    en: ['Weekly contest', 'Keycap Contest', 'Gold crown'], ja: ['今週の大会', 'キーキャップ大会', '金の王冠'],
    'zh-Hans': ['本周比赛', '键帽大赛', '金色皇冠'], 'zh-Hant': ['本週比賽', '鍵帽大賽', '金色皇冠'],
    es: ['Concurso semanal', 'Concurso de teclas', 'Corona dorada'], fr: ['Concours de la semaine', 'Concours de touches', 'Couronne dorée'],
    de: ['Wochenwettbewerb', 'Tasten-Wettbewerb', 'Goldkrone'], pt: ['Desafio da semana', 'Concurso de teclas', 'Coroa dourada'],
    id: ['Lomba minggu ini', 'Lomba Keycap', 'Mahkota emas'], vi: ['Cuộc thi tuần này', 'Cuộc thi keycap', 'Vương miện vàng'],
    fil: ['Paligsahan ngayong linggo', 'Paligsahan sa Keycap', 'Gintong korona'], th: ['การแข่งขันสัปดาห์นี้', 'แข่งกดคีย์แคป', 'มงกุฎทอง'],
    ru: ['Конкурс недели', 'Конкурс кейкапов', 'Золотая корона'], tr: ['Haftanın yarışması', 'Tuş yarışması', 'Altın taç'],
    it: ['Gara della settimana', 'Gara di tasti', "Corona d'oro"], ms: ['Pertandingan minggu ini', 'Pertandingan Keycap', 'Mahkota emas'],
    hi: ['इस हफ़्ते की प्रतियोगिता', 'कीकैप प्रतियोगिता', 'सोने का ताज'], pl: ['Konkurs tygodnia', 'Konkurs klawiszy', 'Złota korona'],
    nl: ['Wedstrijd van de week', 'Toetsenwedstrijd', 'Gouden kroon'], uk: ['Конкурс тижня', 'Конкурс кейкапів', 'Золота корона'],
    sv: ['Veckans tävling', 'Tangenttävling', 'Guldkrona'], cs: ['Soutěž týdne', 'Soutěž kláves', 'Zlatá koruna'],
    ro: ['Concursul săptămânii', 'Concurs de taste', 'Coroană de aur'], el: ['Διαγωνισμός εβδομάδας', 'Διαγωνισμός πλήκτρων', 'Χρυσό στέμμα'],
    hu: ['A hét versenye', 'Billentyűverseny', 'Aranykorona'], bn: ['এই সপ্তাহের প্রতিযোগিতা', 'কীক্যাপ প্রতিযোগিতা', 'সোনার মুকুট'],
    ar: ['مسابقة الأسبوع', 'مسابقة المفاتيح', 'التاج الذهبي'], he: ['תחרות השבוע', 'תחרות מקשים', 'כתר זהב'],
    da: ['Ugens konkurrence', 'Tastekonkurrence', 'Guldkrone'], fi: ['Viikon kilpailu', 'Näppäinkisa', 'Kultakruunu'],
    nb: ['Ukens konkurranse', 'Tastekonkurranse', 'Gullkrone'], fa: ['مسابقهٔ هفته', 'مسابقهٔ کلیدها', 'تاج طلایی'],
    ur: ['اس ہفتے کا مقابلہ', 'کی کیپ مقابلہ', 'سنہری تاج'], ta: ['இந்த வாரப் போட்டி', 'கீகேப் போட்டி', 'தங்க கிரீடம்'],
    te: ['ఈ వారం పోటీ', 'కీక్యాప్ పోటీ', 'బంగారు కిరీటం'], mr: ['या आठवड्याची स्पर्धा', 'कीकॅप स्पर्धा', 'सोन्याचा मुकुट'],
    sk: ['Súťaž týždňa', 'Súťaž kláves', 'Zlatá koruna'], hr: ['Natjecanje tjedna', 'Natjecanje tipki', 'Zlatna kruna'],
    ca: ['Concurs de la setmana', 'Concurs de tecles', "Corona d'or"]
  };
  const lang = window.I18N?.lang || 'ko', KO = lang === 'ko', dict = !KO && window.SLIME_STRINGS?.[lang];
  if (dict && rows[lang]) keys.forEach((k, i) => { if (!dict[k]) dict[k] = rows[lang][i]; });
  const T = s => { let t = s; try { t = window.I18N ? I18N.t(s) : s; if (t === s && !KO && window.parent !== window && window.parent.SlimeContest) t = window.parent.SlimeContest.T(s); } catch (e) {} return t; }; // 랭킹 화면에 없는 말('해 보기')은 앱 화면 것을 써요

  /* 도트 키캡: 위에서 비스듬히 본 모양(그림 파일 없이 네모로 그려요) */
  const PAL = {
    pink: { o: '#85255f', d: '#e86fb0', dd: '#c94f93', m: '#ff9fd0', o2: '#f07fb8', t: '#ffd1ea', h: '#fff', a: '#ed328f', w: '#fff' },
    gold: { o: '#7a4a05', d: '#d99a1e', dd: '#b57a10', m: '#ffc93c', o2: '#e3a51f', t: '#ffe98a', h: '#fffbe0', a: '#ed328f', w: '#fff' },
    lilac: { o: '#4c2f8f', d: '#9a74ea', dd: '#7d57cf', m: '#b99bff', o2: '#9d7bf0', t: '#e4d8ff', h: '#fff', a: '#7a4fd6', w: '#fff' }
  };
  const MARK = { heart: ['.aa..aa..', 'awaaaaaa.', 'aaaaaaaa.', '.aaaaaa..', '..aaaa...', '...aa....'], crown: ['....aa....', 'a...aa...a', 'aa.aaaa.aa', 'aaaaaaaaaa', 'awaaaaaaaa', 'aaaaaaaaaa'] };
  const drawn = {};
  function cap(size, color, mark) {
    const key = color + mark;
    if (!drawn[key]) {
      const p = PAL[color], G = Array.from({ length: 24 }, () => Array(24).fill(''));
      const box = (x0, y0, x1, y1, c, r = 0) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (Math.min(x - x0, x1 - x) + Math.min(y - y0, y1 - y) >= r) G[y][x] = c; };
      box(1, 1, 22, 22, p.o, 3); box(2, 2, 21, 21, p.d, 3); box(2, 2, 21, 17, p.m, 3); box(4, 3, 19, 15, p.o2, 2); box(5, 4, 18, 14, p.t, 2);
      box(6, 4, 16, 4, p.h); box(5, 6, 5, 11, p.h); box(3, 19, 20, 19, p.dd);
      MARK[mark].forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') G[y + 6][x + 7] = p[c]; }));
      let s = ''; G.forEach((r, y) => { for (let x = 0; x < 24;) { const c = r[x]; let w = 1; while (x + w < 24 && r[x + w] === c) w++; if (c) s += `<rect x="${x}" y="${y}" width="${w + .03}" height="1.03" fill="${c}"/>`; x += w; } });
      drawn[key] = s;
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true" style="display:block">${drawn[key]}</svg>`;
  }
  const jellyPic = size => `<img src="img/research/pix/ui/icon-jelly.webp" alt="" width="${size}" height="${size}" style="image-rendering:pixelated;display:block">`;
  const num = n => Number(n || 0).toLocaleString();
  const taps = n => num(n) + (lang === 'ar' ? ' ' : '') + T('번');
  const rankTxt = n => KO ? n + '등' : '#' + n;
  const goTxt = () => KO ? (gameId() === 'key' ? '누르러 가기' : '하러 가기') : T('해 보기');
  const getTxt = () => KO ? '선물 받기' : T('받기');

  const DAY = 864e5, PRIZE = { 1: 7, 2: 3, 3: 3 };
  // 게임 차례: 서버 server/ranking/src/rules.js 의 CONTEST_ORDER 와 꼭 같아야 해요. at: 선물 받는 세 칸(12/23 실제 점수 분포로 정함), low: 이보다 적게 한 사람에겐 결과 창을 안 띄워요
  const FROM = '2026-12-28', SEASON = ['bread', 'snow', 'gam', 'bmerge'], ORDER = ['smerge', 'key', 'stack', 'egg', 'water', 'fish', 'merge'], SPECIAL = [...SEASON, 'smerge'] /* 목록에 없고 광고 보고 들어가는 게임(winter.js items 와 같은 차례) */, GAMES = {
    bread: { board: 'contest_bread', toy: 'breadfish', name: '붕어빵 물고기', at: [150, 1000, 3000], low: 20, img: 'img/thumb/bread-fish.jpg?v=1223' },
    snow: { board: 'contest_snow', toy: 'snowball', name: '눈덩이 굴리기', at: [50, 120, 250], low: 15, img: 'img/thumb/snow-ball.jpg?v=1223' },
    gam: { board: 'contest_gam', toy: 'gameat', name: '곶감 먹기', at: [100, 400, 1000], low: 30, img: 'img/thumb/gam-eat.jpg?v=1223' },
    bmerge: { board: 'contest_bmerge', toy: 'breadmerge', name: '붕어빵 합치기', at: [1200, 3000, 5000], low: 200, img: 'img/thumb/bread-merge.jpg?v=1223' },
    smerge: { board: 'contest_smerge', toy: 'slimemerge', name: '슬라임 합치기', at: [1200, 3000, 5000], low: 200, img: 'img/thumb/slime-merge.jpg?v=1223' },
    fish: { board: 'contest_fish', toy: 'jellyfish', name: '젤리 물고기', at: [150, 1000, 3000], low: 20, img: 'img/thumb/jelly-fish.jpg?v=1223' },
    merge: { board: 'contest_merge', toy: 'jellymerge', name: '젤리 합치기', at: [1200, 3000, 5000], low: 200, img: 'img/thumb/jelly-merge.jpg?v=1223' },
    key: { board: 'contest_key', toy: 'keycapmany', name: '키캡 대회', at: [500, 2000, 5000], low: 50, taps: 1 },
    stack: { board: 'contest_stack', toy: 'jellystack', name: '젤리 쌓기', at: [10, 25, 50], low: 3, img: 'img/thumb/jelly-stack.jpg?v=1223' },
    egg: { board: 'contest_egg', toy: 'eggtap', name: '계란 깨기', at: [300, 1000, 3000], low: 45, taps: 1, img: 'img/thumb/egg-tap.jpg?v=1223' },
    water: { board: 'contest_water', toy: 'waterstack', name: '물풍선 쌓기', at: [5, 15, 30], low: 2, img: 'img/thumb/water-stack.jpg?v=1223' }
  };
  const week = (t = Date.now()) => { const d = new Date(t); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - (d.getUTCDay() + 6) % 7)).toISOString().slice(0, 10); };
  const left = () => Math.max(0, Date.parse(week() + 'T00:00:00Z') + 7 * DAY - Date.now());
  const gameId = (wk = week()) => { const i = Math.max(0, Math.round((Date.parse(wk) - Date.parse(FROM)) / (7 * DAY))), n = SEASON.length; return i < n ? SEASON[i] : ORDER[(i - n) % ORDER.length]; /* 겨울 게임 네 주 먼저, 그다음은 늘 있는 게임 */ };
  const game = wk => GAMES[gameId(wk)];
  const OPEN = Date.UTC(2026, 11, 30), open = () => Date.now() >= OPEN; // 12/25 사용자 '수요일부터 하까': 첫 대회만 12월 30일 수요일 09:00(한국)에 열고, 다음부터는 월요일마다 바뀌어요. 그 전에는 카드·딱지·대회 탭·선물이 없어요(winter.js OPEN 과 같아야 해요)
  const score = (n, wk) => game(wk).taps ? taps(n) : num(n) + (KO ? '점' : ''); // 횟수 대회는 '번', 쌓기 대회는 '점'
  const days = () => Math.floor(left() / DAY); // 대회 화면의 '4일 16:32:10'과 같은 숫자
  const dayTxt = d => { if (KO) return d + '일'; try { return new Intl.NumberFormat(lang, { style: 'unit', unit: 'day', unitDisplay: 'short' }).format(d); } catch (e) { return d + 'd'; } };
  const clock = () => { const s = Math.floor(left() / 1000), d = Math.floor(s / 86400), p = n => String(n).padStart(2, '0'); return (d ? dayTxt(d) + ' ' : '') + p(Math.floor(s / 3600) % 24) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60); };
  // 도트 '광고 없음' 표: AD 글자에 X 딱지
  const AD = ['...........wxxxxxxx', '...........wxwxxxwx', '...........wxxwxwxx', '.oooooooooowxxxwxxx', 'ooooooooooowxxwxwxx', 'ooooooooooowxwxxxwx', 'ooowwwoowwwwxxxxxxx', 'oowwowwowwowwwwwwww', 'oowwowwowwowwooo...', 'oowwwwwowwowwooo...', 'oowwowwowwowwooo...', 'oowwowwowwwwoooo...', 'oooooooooooooooo...', '.oooooooooooooo....'];
  const noAd = size => { let s = ''; const C = { o: '#85255f', w: '#fff', x: '#ed328f' }; AD.forEach((r, y) => { for (let x = 0; x < 19;) { const c = r[x]; let w = 1; while (x + w < 19 && r[x + w] === c) w++; if (c !== '.') s += `<rect x="${x}" y="${y}" width="${w + .03}" height="1.03" fill="${C[c]}"/>`; x += w; } }); return `<svg class="noad" width="${size}" height="${size * 14 / 19}" viewBox="0 0 19 14" shape-rendering="crispEdges" aria-hidden="true" style="display:block">${s}</svg>`; };
  const prizeHtml = (rank, size) => PRIZE[rank] ? noAd(size) + '<b>' + dayTxt(PRIZE[rank]) + '</b>' : '';
  // 대회 규칙(12/23): 애플 심사 5.3.2 — 선물 있는 대회는 앱 안에 규칙과 'Apple은 후원·관련 없음'을 적어야 해요. 아이폰에서만 ⓘ 단추로 보여요
  const RULES = {
    ko: ["매주 {d}에 새로 시작", "참가는 무료, 세계 순위로 정해요", "끝나고 7일 안에 앱을 열면 선물을 받아요", "SLIME LAB이 여는 대회예요. Apple은 후원하지 않으며 관련이 없어요."],
    en: ["A new round starts every week: {d}", "Free to enter, decided by world ranking", "Open the app within 7 days after it ends to get your prize", "This contest is run by SLIME LAB. Apple is not a sponsor and is not involved in any way."],
    ja: ["毎週スタート：{d}", "参加は無料、世界ランキングで決まります", "終了後7日以内にアプリを開くと賞品がもらえます", "この大会はSLIME LABが主催します。Appleは後援しておらず、一切関係ありません。"],
    "zh-Hans": ["每周开始时间：{d}", "免费参加，按世界排名决定", "结束后7天内打开应用即可领取奖品", "本比赛由SLIME LAB举办。Apple不是赞助商，也未以任何方式参与。"],
    "zh-Hant": ["每週開始時間：{d}", "免費參加，按世界排名決定", "結束後7天內打開 App 即可領取獎品", "本比賽由SLIME LAB舉辦。Apple 不是贊助商，也未以任何方式參與。"],
    es: ["Empieza cada semana: {d}", "Participar es gratis; decide la clasificación mundial", "Abre la app en los 7 días siguientes al final para recibir tu premio", "Concurso organizado por SLIME LAB. Apple no lo patrocina ni participa de ningún modo."],
    fr: ["Nouvelle manche chaque semaine : {d}", "Participation gratuite, selon le classement mondial", "Ouvre l'app dans les 7 jours après la fin pour recevoir ton prix", "Concours organisé par SLIME LAB. Apple n'en est pas le sponsor et n'y participe en aucune façon."],
    de: ["Start jede Woche: {d}", "Teilnahme kostenlos, die Weltrangliste entscheidet", "Öffne die App innerhalb von 7 Tagen nach dem Ende, um den Preis zu erhalten", "Veranstalter ist SLIME LAB. Apple ist kein Sponsor und in keiner Weise beteiligt."],
    pt: ["Começa toda semana: {d}", "Participação grátis, decidida pelo ranking mundial", "Abra o app em até 7 dias após o fim para receber o prêmio", "Concurso organizado pelo SLIME LAB. A Apple não patrocina nem participa de forma alguma."],
    id: ["Mulai setiap minggu: {d}", "Gratis ikut, ditentukan peringkat dunia", "Buka aplikasi dalam 7 hari setelah selesai untuk menerima hadiah", "Lomba ini diadakan oleh SLIME LAB. Apple bukan sponsor dan tidak terlibat dengan cara apa pun."],
    vi: ["Bắt đầu mỗi tuần: {d}", "Tham gia miễn phí, xét theo bảng xếp hạng thế giới", "Mở ứng dụng trong 7 ngày sau khi kết thúc để nhận quà", "Cuộc thi do SLIME LAB tổ chức. Apple không tài trợ và không liên quan dưới bất kỳ hình thức nào."],
    fil: ["Nagsisimula linggo-linggo: {d}", "Libre ang pagsali, batay sa ranking sa buong mundo", "Buksan ang app sa loob ng 7 araw matapos ang laban para makuha ang premyo", "Ang SLIME LAB ang nag-oorganisa nito. Hindi sponsor at walang kinalaman ang Apple."],
    th: ["เริ่มใหม่ทุกสัปดาห์: {d}", "เข้าร่วมฟรี ตัดสินจากอันดับโลก", "เปิดแอปภายใน 7 วันหลังจบเพื่อรับรางวัล", "การแข่งขันนี้จัดโดย SLIME LAB โดย Apple ไม่ได้เป็นผู้สนับสนุนและไม่มีส่วนเกี่ยวข้องใด ๆ"],
    ru: ["Начало каждую неделю: {d}", "Участие бесплатное, победителей определяет мировой рейтинг", "Откройте приложение в течение 7 дней после окончания, чтобы получить приз", "Конкурс проводит SLIME LAB. Apple не является спонсором и никак в нём не участвует."],
    tr: ["Her hafta başlar: {d}", "Katılım ücretsiz, dünya sıralaması belirler", "Ödülü almak için bitişten sonraki 7 gün içinde uygulamayı aç", "Yarışmayı SLIME LAB düzenler. Apple sponsor değildir ve hiçbir şekilde ilgisi yoktur."],
    it: ["Inizia ogni settimana: {d}", "Partecipazione gratuita, decide la classifica mondiale", "Apri l'app entro 7 giorni dalla fine per ricevere il premio", "Gara organizzata da SLIME LAB. Apple non è sponsor e non è coinvolta in alcun modo."],
    ms: ["Bermula setiap minggu: {d}", "Penyertaan percuma, ditentukan kedudukan dunia", "Buka aplikasi dalam 7 hari selepas tamat untuk menerima hadiah", "Pertandingan ini dianjurkan oleh SLIME LAB. Apple bukan penaja dan tidak terlibat dalam apa cara sekalipun."],
    hi: ["हर हफ़्ते शुरू: {d}", "भाग लेना मुफ़्त है, फ़ैसला विश्व रैंकिंग से", "ख़त्म होने के 7 दिन के अंदर ऐप खोलें और इनाम पाएँ", "यह प्रतियोगिता SLIME LAB की है। Apple प्रायोजक नहीं है और किसी भी तरह शामिल नहीं है।"],
    pl: ["Start co tydzień: {d}", "Udział jest darmowy, decyduje ranking światowy", "Otwórz aplikację w ciągu 7 dni od zakończenia, aby odebrać nagrodę", "Konkurs organizuje SLIME LAB. Apple nie jest sponsorem i w żaden sposób w nim nie uczestniczy."],
    nl: ["Start elke week: {d}", "Meedoen is gratis, de wereldranglijst beslist", "Open de app binnen 7 dagen na afloop om je prijs te krijgen", "Georganiseerd door SLIME LAB. Apple is geen sponsor en is op geen enkele manier betrokken."],
    uk: ["Початок щотижня: {d}", "Участь безкоштовна, переможців визначає світовий рейтинг", "Відкрийте застосунок протягом 7 днів після завершення, щоб отримати приз", "Конкурс проводить SLIME LAB. Apple не є спонсором і жодним чином не бере участі."],
    sv: ["Startar varje vecka: {d}", "Gratis att delta, världsrankningen avgör", "Öppna appen inom 7 dagar efter slutet för att få priset", "Tävlingen ordnas av SLIME LAB. Apple är inte sponsor och är inte inblandat på något sätt."],
    cs: ["Začíná každý týden: {d}", "Účast je zdarma, rozhoduje světový žebříček", "Otevři aplikaci do 7 dnů po skončení a získej cenu", "Soutěž pořádá SLIME LAB. Apple není sponzorem a nijak se nepodílí."],
    ro: ["Începe în fiecare săptămână: {d}", "Participare gratuită, decide clasamentul mondial", "Deschide aplicația în 7 zile de la final pentru a primi premiul", "Concurs organizat de SLIME LAB. Apple nu este sponsor și nu este implicat în niciun fel."],
    el: ["Ξεκινά κάθε εβδομάδα: {d}", "Δωρεάν συμμετοχή, αποφασίζει η παγκόσμια κατάταξη", "Άνοιξε την εφαρμογή μέσα σε 7 ημέρες από τη λήξη για να πάρεις το δώρο", "Διοργανώνεται από το SLIME LAB. Η Apple δεν είναι χορηγός και δεν εμπλέκεται με κανέναν τρόπο."],
    hu: ["Minden héten indul: {d}", "A részvétel ingyenes, a világranglista dönt", "A díjhoz nyisd meg az appot a vége után 7 napon belül", "A versenyt a SLIME LAB szervezi. Az Apple nem szponzor, és semmilyen módon nem vesz részt benne."],
    bn: ["প্রতি সপ্তাহে শুরু: {d}", "অংশ নেওয়া বিনামূল্যে, বিশ্ব র‍্যাঙ্কিং অনুযায়ী ফল", "শেষ হওয়ার ৭ দিনের মধ্যে অ্যাপ খুলে পুরস্কার নিন", "এই প্রতিযোগিতা SLIME LAB আয়োজন করে। Apple স্পনসর নয় এবং কোনোভাবেই জড়িত নয়।"],
    ar: ["تبدأ كل أسبوع: {d}", "المشاركة مجانية ويحددها الترتيب العالمي", "افتح التطبيق خلال 7 أيام من الانتهاء لاستلام جائزتك", "تنظم SLIME LAB هذه المسابقة. شركة Apple ليست راعية ولا تشارك فيها بأي شكل."],
    he: ["מתחיל בכל שבוע: {d}", "ההשתתפות חינם, לפי הדירוג העולמי", "פתחו את האפליקציה תוך 7 ימים מהסיום כדי לקבל את הפרס", "התחרות מאורגנת על ידי SLIME LAB. ‏Apple אינה נותנת חסות ואינה מעורבת בשום אופן."],
    da: ["Starter hver uge: {d}", "Gratis at deltage, verdensranglisten afgør", "Åbn appen inden for 7 dage efter slut for at få din præmie", "Arrangeret af SLIME LAB. Apple er ikke sponsor og er ikke involveret på nogen måde."],
    fi: ["Alkaa joka viikko: {d}", "Osallistuminen on ilmaista, maailmanlista ratkaisee", "Avaa sovellus 7 päivän kuluessa päättymisestä ja saat palkinnon", "Kilpailun järjestää SLIME LAB. Apple ei ole sponsori eikä osallistu siihen millään tavalla."],
    nb: ["Starter hver uke: {d}", "Gratis å delta, verdensrangeringen avgjør", "Åpne appen innen 7 dager etter slutt for å få premien", "Arrangeres av SLIME LAB. Apple er ikke sponsor og er ikke involvert på noen måte."],
    fa: ["شروع هر هفته: {d}", "شرکت رایگان است و رتبه‌بندی جهانی تعیین می‌کند", "تا ۷ روز پس از پایان، برنامه را باز کنید و جایزه بگیرید", "این مسابقه را SLIME LAB برگزار می‌کند. Apple حامی نیست و هیچ دخالتی ندارد."],
    ur: ["ہر ہفتے شروع: {d}", "شرکت مفت ہے، فیصلہ عالمی درجہ بندی سے", "ختم ہونے کے 7 دن کے اندر ایپ کھول کر انعام لیں", "یہ مقابلہ SLIME LAB کا ہے۔ Apple اسپانسر نہیں اور کسی طرح شامل نہیں۔"],
    ta: ["ஒவ்வொரு வாரமும் தொடக்கம்: {d}", "பங்கேற்பு இலவசம், உலகத் தரவரிசை முடிவு செய்யும்", "முடிந்த 7 நாட்களுக்குள் ஆப்பைத் திறந்து பரிசைப் பெறுங்கள்", "இந்தப் போட்டியை SLIME LAB நடத்துகிறது. Apple ஆதரவாளர் அல்ல, எந்த வகையிலும் தொடர்பில்லை."],
    te: ["ప్రతి వారం మొదలు: {d}", "పాల్గొనడం ఉచితం, ప్రపంచ ర్యాంకింగ్ నిర్ణయిస్తుంది", "ముగిసిన 7 రోజుల్లో యాప్ తెరిచి బహుమతి పొందండి", "ఈ పోటీని SLIME LAB నిర్వహిస్తుంది. Apple స్పాన్సర్ కాదు, ఏ విధంగానూ సంబంధం లేదు."],
    mr: ["दर आठवड्याला सुरू: {d}", "सहभाग मोफत, निर्णय जागतिक क्रमवारीनुसार", "संपल्यानंतर 7 दिवसांत ॲप उघडा आणि बक्षीस मिळवा", "ही स्पर्धा SLIME LAB घेते. Apple प्रायोजक नाही आणि कोणत्याही प्रकारे सहभागी नाही."],
    sk: ["Začína každý týždeň: {d}", "Účasť je zadarmo, rozhoduje svetový rebríček", "Otvor aplikáciu do 7 dní po skončení a získaj cenu", "Súťaž organizuje SLIME LAB. Apple nie je sponzorom a nijako sa nezúčastňuje."],
    hr: ["Počinje svaki tjedan: {d}", "Sudjelovanje je besplatno, odlučuje svjetska ljestvica", "Otvori aplikaciju u roku od 7 dana nakon kraja i preuzmi nagradu", "Natjecanje organizira SLIME LAB. Apple nije sponzor i ni na koji način nije uključen."],
    ca: ["Comença cada setmana: {d}", "Participar és gratis; decideix la classificació mundial", "Obre l'app dins dels 7 dies després del final per rebre el premi", "Concurs organitzat per SLIME LAB. Apple no el patrocina ni hi participa de cap manera."]
  };
  const isIOS = () => { try { const c = window.Capacitor || window.parent.Capacitor; return c?.getPlatform?.() === 'ios'; } catch (e) { return false; } };
  const rules = () => { const r = RULES[lang] || RULES.en; let d = ''; try { const t = new Date(Date.UTC(2026, 11, 28)); d = new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(t) + ' ' + new Intl.DateTimeFormat(lang, { hour: 'numeric', minute: '2-digit' }).format(t); } catch (e) { d = 'Mon 00:00 UTC'; } return [r[0].replace('{d}', d), ...r.slice(1)]; };
  const art = { open, rules, isIOS, cap, jellyPic, noAd, prizeHtml, num, taps, score, rankTxt, goTxt, getTxt, clock, days, gameId, game, T };

  // 랭킹 화면(iframe)에서는 앱 화면의 것을 그대로 써요(말과 그림만 여기 것)
  const P = (() => { try { return window.parent !== window && window.parent.SlimeContest ? window.parent : null; } catch (e) { return null; } })();
  if (P) { const M = P.SlimeContest; window.SlimeContest = Object.assign(Object.create(M), art); return; }
  if (!window.ToyCount || typeof IslandLife === 'undefined') return;

  const K = 'slimelab.contest.v1', SENT = 'slimelab.contest.sent', LAST = () => week(Date.now() - 7 * DAY);
  const read = () => { try { const r = JSON.parse(localStorage.getItem(K) || '{}'); return r && typeof r === 'object' && !Array.isArray(r) ? r : {}; } catch (e) { return {}; } };
  const count = () => ToyCount.get(gameId()).week;
  const prev = () => { const wk = LAST(), p = ToyCount.prev(gameId(wk)); return p && p.n > 0 && p.wk === wk && wk >= FROM ? p : null; }; // 바로 지난주 대회만
  const countOf = wk => { if (wk === week()) return count(); const p = prev(); return p && p.wk === wk ? p.n : 0; };
  const got = wk => { const g = read().g; return (g && Array.isArray(g[wk]) && g[wk]) || []; };
  const hasCrown = () => read().crown === 1;
  // 황금 왕관은 한 번만: 다른 주에 이미 받았으면 그 칸은 젤리 10개
  const goals = (wk = week()) => { const a = game(wk).at, r = read(), had = r.crown === 1 && r.cw !== wk; return [{ at: a[0], jelly: 3 }, { at: a[1], jelly: 7 }, had ? { at: a[2], jelly: 10 } : { at: a[2], crown: 1 }]; };
  const isGot = (goal, wk) => got(wk).includes(goal.at);
  const waiting = wk => goals(wk).filter(g => countOf(wk) >= g.at && !isGot(g, wk));
  const busy = new Set();
  async function claim(at, wk = week()) {
    const goal = goals(wk).find(g => g.at === at), key = wk + at;
    if (!goal || wk < FROM || busy.has(key) || countOf(wk) < at || isGot(goal, wk)) return false;
    busy.add(key);
    try {
      return !!(await IslandLife.claimJelly(K, rec => {
        if (!rec.g || typeof rec.g !== 'object') rec.g = {};
        const list = Array.isArray(rec.g[wk]) ? rec.g[wk] : [];
        if (list.includes(at)) return;
        rec.g[wk] = [...list, at];
        Object.keys(rec.g).sort().slice(0, -3).forEach(k => delete rec.g[k]); // 옛 주 기록은 세 주치만
        if (goal.crown) { rec.crown = 1; rec.cw = wk; }
        return goal.jelly || 0;
      }));
    } catch (e) { return false; } finally { busy.delete(key); }
  }

  // 등수 선물(광고 없는 날): 한 주에 한 번만
  const prizeGot = wk => !!(read().p || {})[wk];
  function claimPrize(wk, rank) {
    if (!PRIZE[rank] || prizeGot(wk) || !window.slimeSetNoAds) return false;
    try {
      const rec = read(); rec.p = rec.p && typeof rec.p === 'object' ? rec.p : {}; rec.p[wk] = rank;
      Object.keys(rec.p).sort().slice(0, -3).forEach(k => delete rec.p[k]);
      localStorage.setItem(K, JSON.stringify(rec)); return !!window.slimeSetNoAds(Date.now() + PRIZE[rank] * DAY);
    } catch (e) { return false; }
  }

  // 순위로 보내기: 누르는 동안은 5분에 한 번, 장난감을 닫거나 앱을 나갈 때 바로(서버 쓰기 아끼기)
  let sentAt = 0;
  function report(now) {
    try {
      if (!open()) return;
      const n = count(), sig = week() + ':' + n, BOARD = game().board;
      if (!(n > 0) || localStorage.getItem(SENT) === sig || (!now && Date.now() - sentAt < 3e5)) return;
      const bad = window.__rankBad?.[BOARD]; if (bad && Date.now() - bad < 6e5) return; // 서버가 아직 대회를 모르면 나중에 다시
      sentAt = Date.now(); localStorage.setItem(SENT, sig); window.SlimeRank?.report(BOARD, n);
    } catch (e) {}
  }
  document.addEventListener('ballclosed', () => { report(true); paint(); });
  // 12/24 검토: 판이 끝나자마자 앱을 끄거나 인터넷이 없으면 대회 점수가 못 가고 남았어요 → 앱을 내릴 때와 켤 때, 밀린 대회 점수가 있으면 바로 보내요
  function pushLeft() { try { const p = JSON.parse(localStorage.getItem('slime-rank-pending') || '{}') || {}, wk = week(); if (Object.keys(p).some(b => b.startsWith('contest_') && p[b].wk === wk)) window.SlimeRank?.flush().catch(() => {}); } catch (e) {} }
  document.addEventListener('visibilitychange', () => { if (document.hidden) report(true); pushLeft(); });

  // 홈 랭킹 아이콘의 'D-4' 딱지
  function paint() { if (!open()) return; const d = days(), t = d ? 'D-' + d : 'D-DAY'; document.querySelectorAll('.hs-dday').forEach(el => { if (el.textContent !== t) el.textContent = t; el.hidden = false; }); homeCard(); }
  setInterval(() => { if (!document.hidden) { report(false); paint(); } }, 6e4);

  // 12/24 사용자 '광고 보고 하게 해야지': 스페셜(SPECIAL) 게임은 하루에 한 번 광고를 보고 들어가요(그날은 다시 안 물어요). 늘 있는 게임 주에는 그냥 들어가요
  const PASS = 'slimelab.contest.pass', passKey = () => new Date().toDateString() + '|' + gameId();
  const needAd = () => { try { return SPECIAL.includes(gameId()) && localStorage.getItem(PASS) !== passKey() && !!window.slimeAdToEnter?.(); } catch (e) { return false; } };
  async function press() {
    const id = gameId();
    if (needAd()) {
      if (window.slimeInterAgo?.() < 6e4 && window.koConfirm && !(await window.koConfirm('광고 보고 열까요?', '광고 보기', '취소'))) return; // 전면 광고 바로 뒤엔 한 번 물어요(장난감 자물쇠와 같게)
      const r = await window.slimeRewardAd(); if (r === 'busy') return;
      if (r !== 'open') { window.slimeSay?.(T('광고를 끝까지 보면 게임이 열려요')); return; }
      if (gameId() !== id) { paint(); return; } // 광고 보는 사이 주가 바뀌면 새 카드부터
      try { localStorage.setItem(PASS, passKey()); } catch (e) {}
      paint();
    }
    window.slimeOpenToy?.(game().toy);
  }
  const adTag = '<i class="ct-ad" aria-hidden="true" hidden>AD</i>';
  { const st = document.createElement('style'); st.textContent = '.tg-toast.tg-toast{width:max-content;max-width:min(90vw,520px);box-sizing:border-box;word-break:keep-all;text-wrap:balance;text-align:center}.hs-ct .go,.aero-contest .go{position:relative}.ct-ad{position:absolute;inset-inline-end:3px;top:3px;font:800 9px/11px system-ui,sans-serif;font-style:normal;letter-spacing:.02em;color:#c2267a;background:#fff;padding:0 3px;direction:ltr}.ct-ad[hidden]{display:none}.aero-contest .ct-ad{inset-inline-end:-6px;top:-5px;border-radius:6px;color:#0b66ad}html.skin98 .ct-ad{color:#000080}html.skinaqua .hs-ct .ct-ad{border-radius:6px;color:#0b66ad}@media(min-width:700px){.hs-ct .ct-ad{font-size:11px;line-height:13px}}'; document.head.append(st); }
  // 홈의 이번 주 대회 카드: ▶는 바로 그 게임, 나머지는 대회 순위. 주가 바뀌면 다음 게임으로 바뀌어요
  function homeCard() {
    if (!open()) return;
    const M = window.SlimeMake?.card?.() || null; // 12/24 만들기 챌린지를 하는 동안엔 이 카드가 챌린지로 바뀌어요(make-challenge.js)
    const id = M ? M.k : gameId(), G = M || game(), d = days(), dd = M ? M.dd : d ? 'D-' + d : 'D-DAY', pz = '<span class="pz">' + (KO ? '1등' : '#1') + noAd(24) + dayTxt(PRIZE[1]) + '</span>';
    document.querySelectorAll('.hs-ct,.aero-contest').forEach(c => {
      if (c.dataset.k !== id) {
        c.dataset.k = id; const aero = c.classList.contains('aero-contest');
        const pic = G.img ? '<span class="th" style="background-image:url(&quot;' + G.img + '&quot;)!important"></span>' : '<span class="th">' + cap(aero ? 40 : 38, 'pink', 'heart') + '</span>';
        c.innerHTML = aero ? pic + '<span class="rt"><i class="tg"></i><b class="nm"></b>' + pz + '</span><i class="go">' + adTag + '</i>'
          : '<span class="tb"><b class="tt"></b><em class="dd"></em></span><div class="bd">' + pic + '<span class="rt"><b class="nm"></b>' + pz + '</span><i class="go">' + adTag + '</i></div>';
        c.querySelector('.nm').textContent = M ? M.name : T(G.name); c.querySelector(aero ? '.tg' : '.tt').textContent = M ? M.title : T('이번 주 대회'); c.setAttribute('aria-label', c.querySelector(aero ? '.tg' : '.tt').textContent + ': ' + c.querySelector('.nm').textContent); c.hidden = false;
        if (!c.dataset.on) {
          c.dataset.on = 1;
          c.addEventListener('click', e => { e.stopPropagation(); const m = document.querySelector('.hs-menu'); if (m) m.hidden = true; document.querySelector('.hs-start')?.classList.remove('on'); haptic('LIGHT'); if (window.SlimeMake?.active?.()) SlimeMake.open(); else if (e.target.closest('.go')) press(); else window.__homeGo?.('rank'); });
          if (!aero) c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
        }
        window.__homeFit?.();
      }
      const ad = c.querySelector('.ct-ad'); if (ad) ad.hidden = !!M || !needAd();
      const b = c.querySelector('.dd'); if (b) { if (b.textContent !== dd) b.textContent = dd; b.hidden = !dd; }
    });
  }
  const openCrown = () => window.openBall?.('keycap3d.html?kind=keycap-skin&skin=goldcrown', 'img/thumb/keycap-many.jpg?v=1223');
  const haptic = s => { try { window.Capacitor?.Plugins?.Haptics?.impact?.({ style: s }); } catch (e) {} };
  const prizeBox = rank => `<span class="cgift wide" data-at="prize">${prizeHtml(rank, 38)}</span>`;
  const giftBox = (g, done) => `<span class="cgift${done ? ' got' : ''}" data-at="${g.at}">${g.crown ? cap(40, 'gold', 'crown') : jellyPic(22) + '<b>' + g.jelly + '</b>'}</span>`;

  // 지난주 결과 창: 새 주에 앱을 켜면 한 번. 홈 팝업 줄(home-notices.js)을 따라서 다른 창과 겹치지 않아요
  let el = null, rest = null;
  function close() { if (!el) return; el.remove(); el = null; document.removeEventListener('keydown', onKey); const f = rest; rest = null; if (f) f(); } // 안 받고 닫아도 선물은 넣어 줘요
  function onKey(e) { if (e.key === 'Escape') close(); }
  const mark = (wk, known) => { const rec = read(); rec[known ? 'seen' : 'part'] = wk; try { localStorage.setItem(K, JSON.stringify(rec)); } catch (e) {} };
  // 12/24 검토: '봤어요' 표시는 선물을 다 넣은 뒤에 해요(창이 뜬 채 앱을 끄면 선물이 사라졌어요). known=false: 인터넷이 없어 등수를 모른 채 보여준 것 → 나중에 등수만 다시 물어봐요
  function show(p, rank, known = true) {
    if (el || !p) return;
    const wait = waiting(p.wk), G = game(p.wk), prize = PRIZE[rank] && !prizeGot(p.wk) ? rank : 0, gold = p.n >= G.at[2] || (rank > 0 && rank <= 3), dim = document.createElement('div');
    dim.className = 'chal-dim contest-dim'; dim.dataset.homeNotice = 'contest';
    dim.innerHTML = '<div class="chal-pop contest-pop" role="dialog" aria-modal="true" aria-labelledby="ctH"><div class="chal-bar"><span></span><button type="button" class="chal-x">×</button></div><div class="chal-body"><div class="cstage">'
      + (gold || !G.img ? cap(120, gold ? 'gold' : p.n >= G.at[1] ? 'lilac' : 'pink', gold ? 'crown' : 'heart') : `<img class="cgame" src="${G.img}" alt="">`) + '<i></i><i></i><i></i><i></i></div><h2 id="ctH"></h2><p></p><div class="cgifts"></div><div class="chal-btns"><button type="button" class="chal-go"></button></div></div></div>';
    dim.querySelector('.chal-bar span').textContent = T(G.name);
    const x = dim.querySelector('.chal-x'), go = dim.querySelector('.chal-go'), box = dim.querySelector('.cgifts');
    x.setAttribute('aria-label', T('닫기')); x.onclick = close;
    dim.addEventListener('click', e => { if (e.target === dim) close(); });
    dim.querySelector('h2').textContent = rank ? rankTxt(rank) : score(p.n, p.wk);
    const line = dim.querySelector('p'); line.textContent = score(p.n, p.wk); line.hidden = !rank;
    box.hidden = !wait.length && !prize; box.innerHTML = (prize ? prizeBox(prize) : '') + wait.map(g => giftBox(g)).join('');
    rest = async () => { claimPrize(p.wk, prize); for (const g of wait) await claim(g.at, p.wk); mark(p.wk, known); };
    const again = () => { go.textContent = goTxt(); go.onclick = () => { close(); haptic('LIGHT'); press(); }; };
    if (!wait.length && !prize) again();
    else {
      go.textContent = getTxt();
      go.onclick = async () => {
        go.disabled = true; rest = null; let crown = false;
        if (prize && claimPrize(p.wk, prize)) { box.querySelector('[data-at="prize"]')?.classList.add('got'); haptic('HEAVY'); await new Promise(r => setTimeout(r, 320)); }
        for (const g of wait) if (await claim(g.at, p.wk)) { box.querySelector(`[data-at="${g.at}"]`)?.classList.add('got'); haptic(g.crown ? 'HEAVY' : 'MEDIUM'); if (g.crown) crown = true; await new Promise(r => setTimeout(r, 220)); }
        mark(p.wk, known); go.disabled = false;
        if (crown) { go.textContent = T('해 보기'); go.onclick = () => { close(); openCrown(); }; } else again();
      };
    }
    document.addEventListener('keydown', onKey); document.body.append(dim); el = dim;
    try { window.SlimeHomeNotices?.mark?.('contest'); } catch (e) {}
    setTimeout(() => { try { go.focus({ preventScroll: true }); } catch (e) {} }, 50);
  }
  let asking = false;
  async function lastWeek() {
    const p = prev(); if (!p || asking || el || read().seen === p.wk || !window.SlimeHomeNotices) return;
    asking = true; let rank = 0, known = false;
    try { const r = await Promise.race([window.SlimeRank.me(game(p.wk).board, 'last'), new Promise(ok => setTimeout(ok, 5000))]); if (r && r.ok && r.week === p.wk) { known = true; rank = r.rank || 0; } } catch (e) {}
    if (!known && left() > 2 * DAY) { asking = false; return; } // 인터넷이 없어 등수를 모르면 다음에 다시(1~3등 선물을 놓치지 않게). 주말까지 모르면 횟수만 보여요
    const part = read().part === p.wk; if (part && !waiting(p.wk).length) { if (!known) { asking = false; return; } if (!PRIZE[rank] || prizeGot(p.wk)) { mark(p.wk, true); asking = false; return; } }
    if (p.n < game(p.wk).low && !PRIZE[rank] && !waiting(p.wk).length) { if (known) mark(p.wk, true); asking = false; return; } // 조금만 해 본 사람에게는 안 띄워요
    const pop = () => { asking = false; if (read().seen !== p.wk) show(p, rank, known); };
    SlimeHomeNotices.request('contest', pop, 1800, pop);
  }
  document.addEventListener('slimestart', () => { paint(); pushLeft(); setTimeout(lastWeek, 600); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { paint(); if (!document.body.classList.contains('booting')) lastWeek(); } });
  // 안드로이드 뒤로가기: 이 창부터 닫아요
  const hook = () => { const back = window.slimeBack; if (typeof back === 'function') window.slimeBack = function () { if (el) { close(); return true; } return back.apply(this, arguments); }; paint(); };
  if (document.readyState === 'complete') hook(); else window.addEventListener('load', hook);

  const css = document.createElement('style');
  css.textContent = '.hs-dday{position:absolute;inset-inline-end:-7px;top:-6px;z-index:4;padding:3px 5px 2px;background:#ed328f;color:#fff;border:2px solid #fff;box-shadow:0 0 0 2px #85255f;font:700 11px/1 Galmuri11,ui-monospace,monospace;font-style:normal;text-shadow:none;white-space:nowrap;pointer-events:none;direction:ltr}.hs-dday[hidden]{display:none}'
    + 'html.skin98 .hs-dday{background:#c00000;box-shadow:0 0 0 1px #000}html.skinaqua .hs-dday{background:linear-gradient(#ff8a5c,#f0562a);border-radius:9px;box-shadow:0 1px 3px rgba(20,60,110,.45)}'
    + '.contest-pop .cstage{position:relative;height:168px;display:flex;align-items:center;justify-content:center;margin:0 0 14px;border:3px solid #f3c0dc;background:repeating-conic-gradient(from 0deg at 50% 50%,#ffd0e6 0 15deg,#ffe9f4 15deg 30deg)}'
    + '.contest-pop .cstage i{position:absolute;width:12px;height:12px;background:#ffbf2e;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);animation:ctw 1.4s steps(2) infinite}.contest-pop .cstage i:nth-of-type(1){left:9%;top:14%}.contest-pop .cstage i:nth-of-type(2){right:10%;top:20%;width:18px;height:18px;background:#ff6fb5;animation-delay:.4s}.contest-pop .cstage i:nth-of-type(3){left:13%;bottom:15%;width:18px;height:18px;background:#ff6fb5;animation-delay:.8s}.contest-pop .cstage i:nth-of-type(4){right:15%;bottom:12%;animation-delay:.2s}@keyframes ctw{50%{opacity:.25}}'
    + '.contest-pop h2{font-size:32px}.contest-pop p{margin-top:6px;font-size:16px}.contest-pop [hidden]{display:none!important}.cgifts{display:flex;justify-content:center;gap:12px;margin-top:14px}'
    + '.cgift{position:relative;width:54px;height:54px;display:flex;align-items:center;justify-content:center;gap:1px;background:#fff;border:3px solid #ae387e;box-shadow:0 3px 0 #c795cb;box-sizing:border-box;color:#e0287c;font:700 14px Galmuri11,ui-monospace,monospace}.cgift.got{background:#ffe1f0;animation:cpop .35s steps(4)}.cgift.got:after{content:"";position:absolute;inset-inline-end:-8px;top:-8px;width:20px;height:20px;background:#ed328f url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 6 5\' shape-rendering=\'crispEdges\'%3E%3Cpath fill=\'%23fff\' d=\'M5 0h1v2h-1v1h-1v1h-1v1h-1v-1h-1v-1h-1v-2h1v1h1v1h1v-1h1v-1h1z\'/%3E%3C/svg%3E") center/11px no-repeat;border:2px solid #fff;box-shadow:0 0 0 2px #ae387e;box-sizing:border-box}@keyframes cpop{50%{transform:scale(1.18)}}'
    + '.cgift.wide{width:auto;min-width:84px;padding:0 9px;gap:7px;font-size:16px;border-color:#d99a1e;background:#fff6cf;box-shadow:0 3px 0 #e3a51f}.cgift.wide.got{background:#ffe98a}.contest-pop .cgame{width:120px;height:120px;border:4px solid #ae387e;box-sizing:border-box;image-rendering:auto}.cgifts{flex-wrap:wrap}'
    + '.contest-pop .chal-go{min-height:54px;font-size:18px}@media(max-height:620px){.contest-pop .cstage{height:128px}}'
    + 'html.skin98 .contest-pop .cstage{border-color:#808080;background:repeating-conic-gradient(from 0deg at 50% 50%,#dfe3f6 0 15deg,#fff 15deg 30deg)}html.skin98 .cgift{border-color:#808080;box-shadow:none;color:#000080}html.skin98 .cgift.got{background:#dfe3f6}html.skin98 .cgift.got:after{background-color:#000080;box-shadow:none}'
    + 'html.skinaqua .contest-pop .cstage,html.skinaero .contest-pop .cstage{border:1px solid #8fcdf0;border-radius:14px;background:repeating-conic-gradient(from 0deg at 50% 50%,#cdeeff 0 15deg,#f1fbff 15deg 30deg)}html.skinaqua .cgift,html.skinaero .cgift{border:1px solid #4fa9dc;border-radius:12px;box-shadow:0 2px 4px rgba(20,90,150,.25);color:#0b66ad}html.skinaqua .cgift.got,html.skinaero .cgift.got{background:#d8f1ff}html.skinaqua .cgift.got:after,html.skinaero .cgift.got:after{background-color:#1a8ad0;border-radius:50%;box-shadow:none}'
    + '@media(prefers-reduced-motion:reduce){.contest-pop .cstage i,.cgift.got{animation:none}}';
  document.head.append(css);

  window.SlimeContest = Object.assign({ week, goals, prizeGot, claimPrize, LAST, count, prev, got, isGot, waiting, claim, hasCrown, report, press, needAd, homeCard, openCrown, paint, show, close, lastWeek }, art);
})();
