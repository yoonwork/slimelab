// Korean uses the source keys. Lazy dictionaries have loaded by this point.
(() => {
  const keys = ['이번 주 인기', '오늘의 추천 게임', '순위 상승', '이번 주 인기 게임은 {game}!', '슬라임 섬'];
  const rows = {
    en: ["Popular this week","Today's game pick","NEW","This week’s popular game is {game}!","Slime Island"],
    ja: ["今週の人気","今日のおすすめゲーム","上昇","今週の人気ゲームは「{game}」！","スライム島"],
    'zh-Hans': ["本周热门","今日推荐游戏","上升","本周热门游戏是《{game}》！","史莱姆岛"],
    'zh-Hant': ["本週熱門","今日推薦遊戲","上升","本週熱門遊戲是《{game}》！","史萊姆島"],
    es: ["Popular esta semana","Juego del día","SUBE","¡El juego popular de la semana es {game}!","Isla Slime"],
    fr: ["Populaires cette semaine","Le jeu du jour","EN HAUSSE","Le jeu phare de la semaine est {game} !","Île aux slimes"],
    de: ["Diese Woche beliebt","Spiel des Tages","NEU","Diese Woche ist {game} besonders beliebt!","Schleiminsel"],
    pt: ["Populares da semana","Jogo do dia","SUBIU","O jogo popular desta semana é {game}!","Ilha Slime"],
    id: ["Populer minggu ini","Pilihan gim hari ini","NAIK","Gim populer minggu ini adalah {game}!","Pulau Slime"],
    vi: ["Nổi bật tuần này","Trò chơi hôm nay","TĂNG","Trò chơi nổi bật tuần này là {game}!","Đảo Slime"],
    fil: ["Sikat ngayong linggo","Laro ng araw","UMANGAT","Ang sikat na laro ngayong linggo ay {game}!","Isla ng Slime"],
    th: ["ยอดนิยมประจำสัปดาห์","เกมแนะนำวันนี้","มาแรง","เกมยอดนิยมประจำสัปดาห์นี้คือ {game}!","เกาะสไลม์"],
    ru: ["Популярное за неделю","Игра дня","РОСТ","Популярная игра недели — {game}!","Остров слаймов"],
    tr: ["Bu hafta popüler","Günün oyunu","YÜKSELDİ","Bu haftanın popüler oyunu {game}!","Slime Adası"],
    it: ["Popolari questa settimana","Gioco del giorno","IN SALITA","Il gioco popolare di questa settimana è {game}!","Isola Slime"],
    ms: ["Popular minggu ini","Permainan pilihan hari ini","NAIK","Permainan popular minggu ini ialah {game}!","Pulau Slime"],
    hi: ["इस हफ़्ते लोकप्रिय","आज का चुना हुआ गेम","ऊपर","इस हफ़्ते का लोकप्रिय गेम है {game}!","स्लाइम द्वीप"],
    pl: ["Popularne w tym tygodniu","Gra dnia","AWANS","Popularna gra tego tygodnia to {game}!","Wyspa Slime"],
    nl: ["Deze week populair","Spel van de dag","STIJGT","Deze week is {game} populair!","Slijmeiland"],
    uk: ["Популярне цього тижня","Гра дня","ЗРОСТАННЯ","Популярна гра цього тижня — {game}!","Острів слаймів"],
    sv: ["Populärt i veckan","Dagens spel","UPP","Veckans populära spel är {game}!","Slimeön"],
    cs: ["Oblíbené tento týden","Hra dne","VZESTUP","Oblíbenou hrou tohoto týdne je {game}!","Slizový ostrov"],
    ro: ["Populare săptămâna aceasta","Jocul zilei","ÎN URCARE","Jocul popular al săptămânii este {game}!","Insula Slime"],
    el: ["Δημοφιλή αυτή την εβδομάδα","Το παιχνίδι της ημέρας","ΑΝΟΔΟΣ","Το δημοφιλές παιχνίδι της εβδομάδας είναι το {game}!","Νησί Slime"],
    hu: ["A hét kedvencei","A nap játéka","FELJEBB","A hét népszerű játéka a következő: {game}!","Nyálkasziget"],
    bn: ["এই সপ্তাহে জনপ্রিয়","আজকের পছন্দের গেম","উপরে","এই সপ্তাহের জনপ্রিয় গেম হলো {game}!","স্লাইম দ্বীপ"],
    ar: ["الأكثر رواجًا هذا الأسبوع","لعبة اليوم المختارة","صعود","اللعبة الرائجة هذا الأسبوع هي {game}!","جزيرة السلايم"],
    he: ["פופולריים השבוע","משחק היום","בעלייה","המשחק הפופולרי השבוע הוא {game}!","אי הסליים"],
    da: ["Populært i denne uge","Dagens spil","OP","Ugens populære spil er {game}!","Slimøen"],
    fi: ["Tämän viikon suosikit","Päivän peli","NOUSUSSA","Tämän viikon suosittu peli on {game}!","Limasaari"],
    nb: ["Populært denne uken","Dagens spill","OPP","Ukens populære spill er {game}!","Slimøya"],
    fa: ["محبوب‌های این هفته","بازی پیشنهادی امروز","صعود","بازی محبوب این هفته {game} است!","جزیرهٔ اسلایم"],
    ur: ["اس ہفتے مقبول","آج کا منتخب کھیل","اوپر","اس ہفتے کا مقبول کھیل {game} ہے!","سلائم جزیرہ"],
    ta: ["இந்த வாரம் பிரபலமானவை","இன்றைய விளையாட்டு","உயர்வு","இந்த வாரத்தின் பிரபலமான விளையாட்டு {game}!","ஸ்லைம் தீவு"],
    te: ["ఈ వారం జనాదరణ పొందినవి","నేటి ఎంపిక","పైకి","ఈ వారం జనాదరణ పొందిన ఆట {game}!","స్లైమ్ దీవి"],
    mr: ["या आठवड्यात लोकप्रिय","आजचा निवडक खेळ","वर","या आठवड्याचा लोकप्रिय खेळ आहे {game}!","स्लाइम बेट"],
    sk: ["Obľúbené tento týždeň","Hra dňa","VZOSTUP","Obľúbenou hrou týždňa je {game}!","Slizový ostrov"],
    hr: ["Popularno ovaj tjedan","Igra dana","RASTE","Popularna igra ovog tjedna je {game}!","Sluzavi otok"],
    ca: ["Populars aquesta setmana","Joc del dia","PUJA","El joc popular d’aquesta setmana és {game}!","Illa Slime"]
  };
  for (const [lang, dict] of Object.entries(window.SLIME_STRINGS)) {
    if (rows[lang]) keys.forEach((key, i) => { dict[key] = rows[lang][i]; });
  }
  // 11/25 홈 이름표가 세 줄로 접혀 오늘의 게임 카드에 가리던 언어만 두 줄에 들어가는 짧은 이름으로
  const home = {
    en: {'슬라임 연구소':'Research Lab'},
    es: {'랭킹':'Ranking'},
    fr: {'카메라':'Caméra'},
    de: {'슬라임 연구소':'Schleim-Labor','미스터리 슬라임':'Rätsel-Schleim'},
    vi: {'슬라임 연구소':'Lab slime'},
    fil: {'슬라임 연구소':'Slime Lab','미스터리 슬라임':'Mystery Slime'},
    ru: {'슬라임 연구소':'Лаб. слаймов'},
    uk: {'슬라임 연구소':'Лаб. слаймів'},
    tr: {'슬라임 연구소':'Slime lab'},
    pl: {'슬라임 연구소':'Lab glutków'},
    nl: {'미스터리 슬라임':'Mysterie-slijm'},
    el: {'미스터리 슬라임':'Σλάιμ-μυστήριο'},
    hu: {'슬라임 택배':'Nyálka-csomag'},
    sv: {'출석 체크':'Daglig check-in'},
    da: {'슬라임 연구소':'Slimlab','미스터리 슬라임':'Mysterie-slim'},
    nb: {'슬라임 연구소':'Slimlab','미스터리 슬라임':'Mysterie-slim'},
    sk: {'슬라임 연구소':'Lab slizu'},
    hr: {'미스터리 슬라임':'Tajna sluz'},
    fi: {'슬라임 연구소':'Limalabra','출석 체크':'Päivän leima'}
  };
  for (const [lang, names] of Object.entries(home)) if (window.SLIME_STRINGS[lang]) Object.assign(window.SLIME_STRINGS[lang], names);
})();
