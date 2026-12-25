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
/* 12/13 1.3.9 출석 젤리 2배(보상형 광고, 본인이 누를 때만) */
(() => {
  const k = '광고 보고 젤리 2배', R = {
    en: 'Double jelly with an ad', ja: '広告を見てゼリー2倍', 'zh-Hans': '看广告果冻翻倍', 'zh-Hant': '看廣告果凍加倍',
    es: 'Doble gelatina con un anuncio', fr: 'Gelée x2 avec une pub', de: 'Gelee x2 mit Werbung', pt: 'Gelatina em dobro com anúncio',
    id: 'Jeli 2x dengan iklan', vi: 'Xem QC nhận gấp đôi thạch', fil: 'Doble jelly sa panonood ng ad', th: 'ดูโฆษณารับเจลลี่ 2 เท่า',
    ru: 'Желе x2 за рекламу', tr: 'Reklamla 2 kat jöle', it: 'Gelatina x2 con una pubblicità', ms: 'Jeli 2x dengan iklan',
    hi: 'विज्ञापन देखकर जेली 2 गुना', pl: 'Galaretka x2 za reklamę', nl: 'Dubbele gelei met een advertentie', uk: 'Желе x2 за рекламу',
    sv: 'Dubbelt gelé med en annons', cs: 'Želé x2 za reklamu', ro: 'Jeleu x2 cu o reclamă', el: 'Ζελέ x2 με διαφήμιση',
    hu: 'Dupla zselé reklámért', bn: 'বিজ্ঞাপন দেখে জেলি দ্বিগুণ', ar: 'ضاعف الجيلي بمشاهدة إعلان', he: 'ג׳לי כפול עם פרסומת',
    da: 'Dobbelt gelé med en reklame', fi: 'Tuplahyytelö mainoksella', nb: 'Dobbel gelé med en reklame', fa: 'ژله دوبرابر با دیدن تبلیغ',
    ur: 'اشتہار دیکھ کر جیلی دوگنی', ta: 'விளம்பரம் பார்த்து ஜெல்லி இரட்டிப்பு', te: 'ప్రకటన చూసి జెల్లీ రెట్టింపు', mr: 'जाहिरात पाहून जेली दुप्पट',
    sk: 'Želé x2 za reklamu', hr: 'Dvostruki žele uz oglas', ca: 'Gelatina x2 amb un anunci'
  };
  for (const [lang, dict] of Object.entries(window.SLIME_STRINGS || {})) if (R[lang]) dict[k] = R[lang];
})();
/* 12/20 촛불 후~ */
(() => {
  const R = {"en": ["Candle Puff", "Blow and it goes out!"],
    "ja": ["ろうそくふ〜っ", "ふ〜っと吹くと消えるよ！"],
    "zh-Hans": ["呼~吹蜡烛", "呼~一吹就灭！"],
    "zh-Hant": ["呼~吹蠟燭", "呼~一吹就熄！"],
    "es": ["Sopla la vela", "¡Sopla y se apaga!"],
    "fr": ["Souffle la bougie", "Souffle et elle s’éteint !"],
    "de": ["Kerze pusten", "Pusten und sie geht aus!"],
    "pt": ["Sopre a vela", "Sopre e ela apaga!"],
    "id": ["Tiup Lilin", "Tiup, langsung padam!"],
    "vi": ["Thổi nến", "Thổi phù là tắt!"],
    "fil": ["Hipan ang Kandila", "Hipan at mamamatay!"],
    "th": ["เป่าเทียน", "เป่าฟู่แล้วดับเลย!"],
    "ru": ["Задуй свечу", "Дунь — и погаснет!"],
    "tr": ["Mumu üfle", "Üfle, hemen sönsün!"],
    "it": ["Soffia la candela", "Soffia e si spegne!"],
    "ms": ["Tiup Lilin", "Tiup, terus padam!"],
    "hi": ["मोमबत्ती फूँको", "फूँको और बुझ जाए!"],
    "pl": ["Zdmuchnij świecę", "Dmuchnij i zgaśnie!"],
    "nl": ["Kaars uitblazen", "Blaas en hij gaat uit!"],
    "uk": ["Задуй свічку", "Дмухни — і згасне!"],
    "sv": ["Blås ut ljuset", "Blås så slocknar det!"],
    "cs": ["Sfoukni svíčku", "Foukni a zhasne!"],
    "ro": ["Suflă lumânarea", "Suflă și se stinge!"],
    "el": ["Φύσα το κερί", "Φύσα και σβήνει!"],
    "hu": ["Fújd el a gyertyát", "Fújd meg, és elalszik!"],
    "bn": ["মোমবাতি ফুঁ", "ফুঁ দিলেই নিভে যায়!"],
    "ar": ["انفخ الشمعة", "انفخ فتنطفئ!"],
    "he": ["לכבות את הנר", "נושפים והוא כבה!"],
    "da": ["Pust lyset ud", "Pust, så går det ud!"],
    "fi": ["Puhalla kynttilä", "Puhalla, niin se sammuu!"],
    "nb": ["Blås ut lyset", "Blås, så slukker det!"],
    "fa": ["شمع را فوت کن", "فوت کن تا خاموش شود!"],
    "ur": ["موم بتی بجھاؤ", "پھونک مارو، بجھ جائے!"],
    "ta": ["மெழுகுவர்த்தி ஊது", "ஊதினால் அணைந்துவிடும்!"],
    "te": ["కొవ్వొత్తి ఊదు", "ఊదితే ఆరిపోతుంది!"],
    "mr": ["मेणबत्ती फुंका", "फुंकर मारली की विझते!"],
    "sk": ["Sfúkni sviečku", "Fúkni a zhasne!"],
    "hr": ["Puhni svijeću", "Puhni i ugasi se!"],
    "ca": ["Bufa l’espelma", "Bufa i s’apaga!"]};
  for (const [lang, dict] of Object.entries(window.SLIME_STRINGS || {})) if (R[lang]) { dict['촛불 후~'] = R[lang][0]; dict['후~ 불면 꺼져요!'] = R[lang][1]; }
})();
/* 12/20 물풍선(여섯 개를 하나로)·비즈 슬랑이 */
(() => {
  const R = {"en": ["Water Balloon", "Full of beads! Give it a squish"],
    "ja": ["水風船", "ビーズがぎっしり！ぎゅっと押してね"],
    "zh-Hans": ["水气球", "装满珠子！用力捏捏看"],
    "zh-Hant": ["水球", "裝滿珠子！用力捏捏看"],
    "es": ["Globo de agua", "¡Lleno de cuentas! Apriétalo"],
    "fr": ["Ballon d’eau", "Plein de perles ! Presse-le"],
    "de": ["Wasserballon", "Voller Perlen! Drück mal"],
    "pt": ["Balão d’água", "Cheio de miçangas! Aperte"],
    "id": ["Balon Air", "Penuh manik! Coba remas"],
    "vi": ["Bóng nước", "Đầy hạt! Bóp thử nhé"],
    "fil": ["Water Balloon", "Puno ng beads! Pisilin mo"],
    "th": ["ลูกโป่งน้ำ", "ลูกปัดแน่นเลย! ลองบีบดู"],
    "it": ["Palloncino d’acqua", "Pieno di perline! Schiaccialo"],
    "nl": ["Waterballon", "Vol kralen! Knijp maar"],
    "pl": ["Balon z wodą", "Pełno koralików! Ściśnij"],
    "ru": ["Водяной шарик", "Полно бусин! Сожми"],
    "uk": ["Водяна кулька", "Повно намистин! Стисни"],
    "tr": ["Su Balonu", "Boncuk dolu! Sık bakalım"],
    "ar": ["بالون ماء", "مليء بالخرز! اضغط عليه"],
    "fa": ["بادکنک آبی", "پر از مهره! فشارش بده"],
    "he": ["בלון מים", "מלא חרוזים! לחצו עליו"],
    "hi": ["पानी का गुब्बारा", "मोतियों से भरा! दबाकर देखो"],
    "bn": ["জলের বেলুন", "পুঁতিতে ভরা! চেপে দেখো"],
    "mr": ["पाण्याचा फुगा", "मण्यांनी भरलेला! दाबून बघ"],
    "ta": ["நீர் பலூன்", "மணிகள் நிறைந்தது! அழுத்திப் பார்"],
    "te": ["నీటి బెలూన్", "పూసలతో నిండింది! నొక్కి చూడు"],
    "ur": ["پانی کا غبارہ", "موتیوں سے بھرا! دبا کر دیکھو"],
    "ms": ["Belon Air", "Penuh manik! Cuba picit"],
    "cs": ["Vodní balónek", "Plný korálků! Zmáčkni ho"],
    "sk": ["Vodný balónik", "Plný korálikov! Stlač ho"],
    "hu": ["Vízibomba", "Tele gyönggyel! Nyomd meg"],
    "ro": ["Balon cu apă", "Plin de mărgele! Strânge-l"],
    "hr": ["Vodeni balon", "Pun perlica! Stisni ga"],
    "el": ["Μπαλόνι νερού", "Γεμάτο χάντρες! Πάτα το"],
    "sv": ["Vattenballong", "Full av pärlor! Kläm på den"],
    "da": ["Vandballon", "Fuld af perler! Klem den"],
    "nb": ["Vannballong", "Full av perler! Klem på den"],
    "fi": ["Vesi-ilmapallo", "Täynnä helmiä! Purista"],
    "ca": ["Globus d’aigua", "Ple de boletes! Prem-lo"]};
  for (const [lang, dict] of Object.entries(window.SLIME_STRINGS || {})) if (R[lang]) { dict['물풍선'] = R[lang][0]; dict['비즈가 가득! 꾹 눌러 봐요'] = R[lang][1]; }
})();
(() => { const N = {"en": "Bead Squishy", "ja": "ビーズぷにぷに", "zh-Hans": "珠珠捏捏乐", "zh-Hant": "珠珠捏捏樂", "es": "Squishy de cuentas", "fr": "Squishy à perles", "de": "Perlen-Squishy", "pt": "Squishy de miçangas", "id": "Squishy Manik", "vi": "Squishy hạt", "fil": "Bead Squishy", "th": "สกุชชี่ลูกปัด", "it": "Squishy di perline", "nl": "Kralen-squishy", "pl": "Squishy z koralikami", "ru": "Сквиши с бусинами", "uk": "Сквіші з намистинами", "tr": "Boncuklu Squishy", "ar": "سكويشي الخرز", "fa": "اسکوییشی مهره‌ای", "he": "סקווישי חרוזים", "hi": "मोती स्क्विशी", "bn": "পুঁতির স্কুইশি", "mr": "मण्यांची स्क्विशी", "ta": "மணி ஸ்க்விஷி", "te": "పూసల స్క్విషీ", "ur": "موتی اسکویشی", "ms": "Squishy Manik", "cs": "Korálkové squishy", "sk": "Korálkové squishy", "hu": "Gyöngyös squishy", "ro": "Squishy cu mărgele", "hr": "Squishy s perlicama", "el": "Squishy με χάντρες", "sv": "Pärlsquishy", "da": "Perle-squishy", "nb": "Perlesquishy", "fi": "Helmisquishy", "ca": "Squishy de boletes"}; for (const [lang, dict] of Object.entries(window.SLIME_STRINGS || {})) if (N[lang]) dict['슬랑이'] = N[lang]; })();
/* 12/20 젤리펫 이름(29개 말에 빠져 있던 것) */
(() => { const R = {"ar": ["حيوان الجيلي", "أطعم الجيلي ونظّفه ونوّمه"], "bn": ["জেলি পোষা", "জেলিকে খাওয়াও, স্নান করাও, ঘুম পাড়াও"], "ca": ["Mascota de gelatina", "Dona-li menjar, banya-la i posa-la a dormir"], "cs": ["Želé mazlíček", "Nakrm ho, umyj a ulož ke spánku"], "da": ["Gelékæledyr", "Giv den mad, vask den og put den i seng"], "el": ["Ζελεδένιο κατοικίδιο", "Τάισέ το, κάνε του μπάνιο και κοίμισέ το"], "fa": ["حیوان ژله‌ای", "بهش غذا بده، بشورش و بخوابونش"], "fi": ["Hyytelölemmikki", "Ruoki, pese ja nukuta se"], "fil": ["Jelly Pet", "Pakainin, paliguan at patulugin ito"], "he": ["חיית ג׳לי", "האכילו, רחצו והרדימו אותה"], "hi": ["जेली पेट", "जेली को खिलाओ, नहलाओ और सुलाओ"], "hr": ["Žele ljubimac", "Nahrani ga, okupaj i uspavaj"], "hu": ["Zselé kisállat", "Etesd, fürdesd és altasd el"], "it": ["Cucciolo di gelatina", "Dagli da mangiare, lavalo e mettilo a nanna"], "mr": ["जेली पेट", "जेलीला खाऊ घाला, आंघोळ घाला, झोपवा"], "ms": ["Haiwan Jeli", "Beri makan, mandikan dan tidurkan"], "nb": ["Gelékjæledyr", "Mat den, vask den og legg den"], "nl": ["Geleidiertje", "Geef eten, was het en leg het te slapen"], "pl": ["Żelkowy pupil", "Nakarm go, umyj i połóż spać"], "ro": ["Animăluț de jeleu", "Hrănește-l, spală-l și culcă-l"], "ru": ["Желейный питомец", "Корми его, купай и укладывай спать"], "sk": ["Želé maznáčik", "Nakŕm ho, umy a ulož spať"], "sv": ["Gelédjur", "Mata det, tvätta det och lägg det att sova"], "ta": ["ஜெல்லி செல்லம்", "உணவளி, குளிப்பாட்டு, தூங்க வை"], "te": ["జెల్లీ పెట్", "తినిపించు, స్నానం చేయించు, నిద్రపుచ్చు"], "th": ["น้องเยลลี่", "ป้อนข้าว อาบน้ำ แล้วพาเข้านอน"], "tr": ["Jöle Dostum", "Onu besle, yıka ve uyut"], "uk": ["Желейний улюбленець", "Годуй його, купай і вкладай спати"], "ur": ["جیلی پالتو", "اسے کھلاؤ، نہلاؤ اور سلاؤ"]}; for (const [lang, dict] of Object.entries(window.SLIME_STRINGS || {})) if (R[lang]) { dict['젤리펫 키우기'] = R[lang][0]; dict['말랑 슬라임을 먹이고 씻기고 재워요'] = R[lang][1]; } })();
/* 12/21 음식 봉지 말랑이(떡볶이·눈 모찌·바삭 경단 종지·꿀 경단 봉지, 사용자 '세개 다 따로') */
(() => {
  const K = ["떡볶이 말랑이", "꾹 누르면 빨간 국물이 출렁출렁", "눈 모찌 말랑이", "꾹 누르면 눈가루가 사르르", "바삭 경단 종지", "꾹 누르면 경단이 톡 터지고 알갱이가 바삭", "꿀 경단 봉지", "꾹 누르면 경단이 와르르 부서져요"], R = {"en": ["Tteokbokki Squishy", "Press it and the red sauce sloshes", "Snow Mochi Squishy", "Press it and the snow powder crumbles", "Crispy Dango Dish", "Press it: the dango pops and the crumbs crunch", "Honey Dango Bag", "Press it and the dango crumbles apart"], "ja": ["トッポッキスクイーズ", "ぎゅっと押すと赤いスープがたぷたぷ", "雪見もちスクイーズ", "ぎゅっと押すと雪の粉がさらさら", "サクサク団子の小皿", "ぎゅっと押すと団子がぽん、粒がサクサク", "はちみつ団子の袋", "ぎゅっと押すと団子がぽろぽろ崩れる"], "zh-Hans": ["炒年糕捏捏乐", "按一按，红汤晃呀晃", "雪花麻薯捏捏乐", "按一按，雪粉簌簌落", "酥脆团子小碟", "按一按，团子啪地爆开，碎粒咔嚓", "蜂蜜团子袋", "按一按，团子碎成一粒粒"], "zh-Hant": ["炒年糕捏捏樂", "按一按，紅湯晃呀晃", "雪花麻糬捏捏樂", "按一按，雪粉簌簌落", "酥脆糰子小碟", "按一按，糰子啪地爆開，碎粒咔嚓", "蜂蜜糰子袋", "按一按，糰子碎成一粒粒"], "es": ["Squishy de tteokbokki", "Apriétalo y la salsa roja se mueve", "Squishy de mochi de nieve", "Apriétalo y el polvo de nieve se deshace", "Platito de dango crujiente", "Apriétalo: el dango revienta y las migas crujen", "Bolsa de dango de miel", "Apriétalo y el dango se desmorona"], "fr": ["Squishy tteokbokki", "Appuie et la sauce rouge clapote", "Squishy mochi des neiges", "Appuie et la poudre de neige s’effrite", "Coupelle de dango croustillant", "Appuie : le dango éclate et les miettes croustillent", "Sachet de dango au miel", "Appuie et le dango s’émiette"], "de": ["Tteokbokki-Squishy", "Drück drauf und die rote Soße schwappt", "Schnee-Mochi-Squishy", "Drück drauf und das Schneepulver rieselt", "Knusper-Dango-Schälchen", "Drück drauf: Dango platzt, Krümel knuspern", "Honig-Dango-Beutel", "Drück drauf und der Dango zerbröselt"], "pt": ["Squishy de tteokbokki", "Aperte e o molho vermelho balança", "Squishy de mochi de neve", "Aperte e o pó de neve esfarela", "Potinho de dango crocante", "Aperte: o dango estoura e os farelos estalam", "Saquinho de dango de mel", "Aperte e o dango esfarela"], "id": ["Squishy Tteokbokki", "Tekan, kuah merahnya bergoyang", "Squishy Mochi Salju", "Tekan, bubuk saljunya rontok", "Piring Dango Renyah", "Tekan: dango meletus, remahnya renyah", "Kantong Dango Madu", "Tekan, dangonya hancur berantakan"], "vi": ["Bánh gạo cay bóp bóp", "Ấn vào là nước sốt đỏ sóng sánh", "Mochi tuyết bóp bóp", "Ấn vào là bột tuyết rơi lả tả", "Đĩa dango giòn", "Ấn vào: dango nổ bốp, vụn giòn rụm", "Túi dango mật ong", "Ấn vào là dango vỡ vụn"], "fil": ["Tteokbokki Squishy", "Pindutin at aalon ang pulang sabaw", "Snow Mochi Squishy", "Pindutin at madudurog ang pulbos ng niyebe", "Platito ng Malutong na Dango", "Pindutin: puputok ang dango, lalagutok ang mumo", "Supot ng Honey Dango", "Pindutin at madudurog ang dango"], "th": ["ต็อกโบกีบีบเล่น", "กดแล้วน้ำซอสแดงกระเพื่อม", "โมจิหิมะบีบเล่น", "กดแล้วผงหิมะร่วงซู่", "ถ้วยดังโงะกรอบ", "กดแล้วดังโงะแตกป๊อก เกล็ดกรอบ", "ถุงดังโงะน้ำผึ้ง", "กดแล้วดังโงะแตกร่วน"], "ru": ["Мялка-токпокки", "Нажми — красный соус плещется", "Мялка «снежное моти»", "Нажми — снежная пудра осыпается", "Хрустящие данго в пиалке", "Нажми — данго лопается, крошка хрустит", "Пакетик медовых данго", "Нажми — данго рассыпается"], "tr": ["Tteokbokki Squishy", "Bas, kırmızı sos çalkalansın", "Kar Mochi Squishy", "Bas, kar tozu ufalansın", "Çıtır Dango Kâsesi", "Bas: dango patlar, kırıntılar çıtırdar", "Ballı Dango Poşeti", "Bas, dango dağılsın"], "it": ["Squishy tteokbokki", "Premi e il sugo rosso ondeggia", "Squishy mochi di neve", "Premi e la polvere di neve si sbriciola", "Ciotolina di dango croccante", "Premi: il dango scoppia e le briciole scrocchiano", "Bustina di dango al miele", "Premi e il dango si sbriciola"], "ms": ["Squishy Tteokbokki", "Tekan, kuah merah berkocak", "Squishy Mochi Salji", "Tekan, serbuk salji gugur", "Piring Dango Rangup", "Tekan: dango meletup, serpihan rangup", "Kantung Dango Madu", "Tekan, dango hancur berderai"], "hi": ["तोकबोक्की स्क्विशी", "दबाओ तो लाल सॉस हिलती है", "स्नो मोची स्क्विशी", "दबाओ तो बर्फ़ का पाउडर झड़ता है", "कुरकुरे डांगो की कटोरी", "दबाओ: डांगो फूटे, दाने कुरकुराएँ", "शहद डांगो की थैली", "दबाओ तो डांगो चूर-चूर"], "pl": ["Gniotek tteokbokki", "Naciśnij, a czerwony sos chlupie", "Gniotek śnieżne mochi", "Naciśnij, a śnieżny puder się sypie", "Miseczka chrupiących dango", "Naciśnij: dango pęka, okruszki chrupią", "Woreczek miodowych dango", "Naciśnij, a dango się rozkruszy"], "nl": ["Tteokbokki-squishy", "Druk erop en de rode saus klotst", "Sneeuwmochi-squishy", "Druk erop en het sneeuwpoeder kruimelt", "Schaaltje knapperige dango", "Druk erop: dango knalt, kruimels knisperen", "Zakje honingdango", "Druk erop en de dango brokkelt af"], "uk": ["М’якуш-токпоккі", "Натисни — червоний соус хлюпає", "М’якуш «снігове моті»", "Натисни — снігова пудра осипається", "Хрусткі данго в мисочці", "Натисни — данго лопає, крихти хрумтять", "Пакетик медових данго", "Натисни — данго розсипається"], "sv": ["Tteokbokki-squishy", "Tryck så skvalpar den röda såsen", "Snömochi-squishy", "Tryck så smular snöpudret", "Skål med krispiga dango", "Tryck: dangon spricker, smulorna knastrar", "Påse med honungsdango", "Tryck så smulas dangon sönder"], "cs": ["Mačkadlo tteokbokki", "Zmáčkni a červená omáčka šplouchá", "Mačkadlo sněhové mochi", "Zmáčkni a sněhový prášek se drolí", "Miska křupavých dango", "Zmáčkni: dango praskne, drobky křupou", "Sáček medových dango", "Zmáčkni a dango se rozdrolí"], "ro": ["Squishy tteokbokki", "Apasă și sosul roșu se clatină", "Squishy mochi de zăpadă", "Apasă și pudra de zăpadă se fărâmițează", "Bolușor cu dango crocant", "Apasă: dango pocnește, firimiturile crănțăne", "Pungă cu dango cu miere", "Apasă și dango se fărâmițează"], "el": ["Squishy τοκμπόκι", "Πάτα και η κόκκινη σάλτσα κυματίζει", "Squishy μότσι χιονιού", "Πάτα και η σκόνη χιονιού θρυμματίζεται", "Μπολάκι τραγανό ντάνγκο", "Πάτα: το ντάνγκο σκάει, τα ψίχουλα τραγανίζουν", "Σακουλάκι ντάνγκο με μέλι", "Πάτα και το ντάνγκο θρυμματίζεται"], "hu": ["Nyomkodós tteokbokki", "Nyomd meg, és lötyög a piros szósz", "Nyomkodós hómocsi", "Nyomd meg, és porlik a hópor", "Ropogós dangós tálka", "Nyomd meg: a dango kipukkan, a morzsa ropog", "Mézes dangós zacskó", "Nyomd meg, és szétmorzsolódik a dango"], "bn": ["টকবোক্কি স্কুইশি", "চাপ দাও, লাল সস দোলে", "স্নো মোচি স্কুইশি", "চাপ দাও, বরফের গুঁড়ো ঝরে", "মুচমুচে ডাঙ্গোর বাটি", "চাপ দাও: ডাঙ্গো ফাটে, দানা মুচমুচ", "মধু ডাঙ্গোর থলে", "চাপ দাও, ডাঙ্গো গুঁড়ো হয়"], "ar": ["توكبوكي للضغط", "اضغط فتتماوج الصلصة الحمراء", "موتشي الثلج للضغط", "اضغط فيتفتت مسحوق الثلج", "طبق دانغو مقرمش", "اضغط: ينفجر الدانغو وتقرمش الفتات", "كيس دانغو بالعسل", "اضغط فيتفتت الدانغو"], "he": ["טאוקבוקי לסחיטה", "לחצו והרוטב האדום מתנדנד", "מוצ׳י שלג לסחיטה", "לחצו ואבקת השלג מתפוררת", "קערית דנגו פריך", "לחצו: הדנגו מתפוצץ והפירורים מתפצפצים", "שקית דנגו בדבש", "לחצו והדנגו מתפורר"], "da": ["Tteokbokki-squishy", "Tryk, og den røde sauce skvulper", "Snemochi-squishy", "Tryk, og snepudderet smuldrer", "Skål med sprøde dango", "Tryk: dangoen popper, krummerne knaser", "Pose med honningdango", "Tryk, og dangoen smuldrer"], "fi": ["Tteokbokki-squishy", "Paina, niin punainen kastike loiskuu", "Lumimochi-squishy", "Paina, niin lumipuuteri murenee", "Rapeat dangot kipossa", "Paina: dango poksahtaa, murut rouskuvat", "Hunajadangopussi", "Paina, niin dango murenee"], "nb": ["Tteokbokki-squishy", "Trykk, så skvulper den røde sausen", "Snømochi-squishy", "Trykk, så smuldrer snøpudderet", "Skål med sprø dango", "Trykk: dangoen popper, smulene knaser", "Pose med honningdango", "Trykk, så smuldrer dangoen"], "fa": ["تُکبوکی فشاری", "فشار بده تا سس قرمز موج بزند", "موچی برفی فشاری", "فشار بده تا پودر برف بریزد", "کاسه دانگوی ترد", "فشار بده: دانگو می‌ترکد، خرده‌ها قرچ‌قرچ", "کیسه دانگوی عسلی", "فشار بده تا دانگو خرد شود"], "ur": ["ٹوکبوکی اسکوئیشی", "دباؤ تو لال ساس ہلے", "برفیلی موچی اسکوئیشی", "دباؤ تو برف کا پاؤڈر جھڑے", "کرکرے ڈانگو کی پیالی", "دباؤ: ڈانگو پھٹے، دانے کرکرائیں", "شہد ڈانگو کی تھیلی", "دباؤ تو ڈانگو چورا ہو جائے"], "ta": ["டோக்போக்கி ஸ்க்விஷி", "அழுத்தினால் சிவப்பு சாஸ் அலையும்", "பனி மோச்சி ஸ்க்விஷி", "அழுத்தினால் பனிப்பொடி உதிரும்", "மொறுமொறு டாங்கோ கிண்ணம்", "அழுத்து: டாங்கோ வெடிக்கும், துகள்கள் மொறுமொறு", "தேன் டாங்கோ பை", "அழுத்தினால் டாங்கோ நொறுங்கும்"], "te": ["టోక్బోక్కి స్క్విషీ", "నొక్కితే ఎర్ర సాస్ ఊగుతుంది", "మంచు మోచీ స్క్విషీ", "నొక్కితే మంచు పొడి రాలుతుంది", "కరకరలాడే డాంగో గిన్నె", "నొక్కు: డాంగో పేలుతుంది, రవ్వ కరకర", "తేనె డాంగో సంచి", "నొక్కితే డాంగో పొడిపొడి"], "mr": ["टोकबोक्की स्क्विशी", "दाबा, लाल सॉस हलतो", "बर्फ मोची स्क्विशी", "दाबा, बर्फाची पूड झडते", "कुरकुरीत डांगोची वाटी", "दाबा: डांगो फुटतो, कण कुरकुरतात", "मध डांगोची पिशवी", "दाबा, डांगो चुरा होतो"], "sk": ["Stláčadlo tteokbokki", "Stlač a červená omáčka čľapká", "Stláčadlo snehové mochi", "Stlač a snehový prášok sa drobí", "Miska chrumkavých dango", "Stlač: dango praskne, omrvinky chrumkajú", "Vrecko medových dango", "Stlač a dango sa rozdrobí"], "hr": ["Squishy tteokbokki", "Pritisni i crveni umak se ljulja", "Squishy snježni mochi", "Pritisni i snježni prah se mrvi", "Zdjelica hrskavih dango", "Pritisni: dango pukne, mrvice hrskaju", "Vrećica medenih dango", "Pritisni i dango se raspadne"], "ca": ["Squishy de tteokbokki", "Prem-lo i la salsa vermella es mou", "Squishy de mochi de neu", "Prem-lo i la pols de neu s’esmicola", "Bolet de dango cruixent", "Prem-lo: el dango esclata i les engrunes cruixen", "Bossa de dango de mel", "Prem-lo i el dango s’esmicola"]};
  for (const [lang, dict] of Object.entries(window.SLIME_STRINGS || {})) if (R[lang]) K.forEach((k, i) => { dict[k] = R[lang][i]; });
})();
/* 12/21 소금 오리알 말랑이 */
(() => {
  const K = ["소금 오리알 말랑이", "꾹 누르면 껍질이 쩍, 노른자가 주르륵"], R = {"en": ["Salted Egg Squishy", "Press to crack the shell and let the yolk ooze"], "ja": ["塩漬け卵スクイーズ", "押すと殻がパリッ、黄身がとろ〜り"], "zh-Hans": ["咸鸭蛋捏捏乐", "一按蛋壳咔嚓裂开，流心蛋黄淌出来"], "zh-Hant": ["鹹鴨蛋捏捏樂", "一按蛋殼咔嚓裂開，流心蛋黃淌出來"], "es": ["Squishy de huevo salado", "Aprieta: la cáscara se agrieta y la yema fluye"], "fr": ["Squishy œuf salé", "Appuie : la coquille craque et le jaune coule"], "de": ["Salzei-Squishy", "Drück: Die Schale knackt, das Eigelb fließt"], "pt": ["Squishy de ovo salgado", "Aperte: a casca racha e a gema escorre"], "id": ["Squishy Telur Asin", "Tekan, cangkang retak dan kuning telur meleleh"], "vi": ["Trứng muối bóp bóp", "Ấn vào là vỏ nứt, lòng đỏ chảy ra"], "fil": ["Salted Egg Squishy", "Pindutin: babasag ang balat, aagos ang pula"], "th": ["ไข่เค็มบีบเล่น", "กดแล้วเปลือกแตกเปรี๊ยะ ไข่แดงไหลเยิ้ม"], "ru": ["Мялка «солёное яйцо»", "Нажми — скорлупа треснет, желток потечёт"], "tr": ["Tuzlu Yumurta Squishy", "Bas: kabuk çatlar, sarısı akar"], "it": ["Squishy uovo salato", "Premi: il guscio si crepa e il tuorlo cola"], "ms": ["Squishy Telur Masin", "Tekan, kulit retak dan kuning telur meleleh"], "hi": ["नमकीन अंडा स्क्विशी", "दबाओ: छिलका चटके, ज़र्दी बहे"], "pl": ["Gniotek solone jajko", "Naciśnij: skorupka pęka, żółtko wypływa"], "nl": ["Zoute-ei-squishy", "Druk: de schaal barst en de dooier loopt eruit"], "uk": ["М’якуш «солоне яйце»", "Натисни — шкаралупа трісне, жовток потече"], "sv": ["Saltägg-squishy", "Tryck: skalet spricker och gulan rinner"], "cs": ["Mačkadlo solené vejce", "Zmáčkni: skořápka praskne, žloutek vyteče"], "ro": ["Squishy ou sărat", "Apasă: coaja crapă și gălbenușul curge"], "el": ["Squishy αλατισμένο αυγό", "Πάτα: το τσόφλι σπάει, ο κρόκος κυλά"], "hu": ["Nyomkodós sós tojás", "Nyomd meg: reccsen a héj, folyik a sárgája"], "bn": ["নোনা ডিম স্কুইশি", "চাপ দাও: খোসা ফাটে, কুসুম গড়ায়"], "ar": ["بيضة مملحة للضغط", "اضغط فتتشقق القشرة ويسيل الصفار"], "he": ["ביצה מלוחה לסחיטה", "לחצו: הקליפה נסדקת והחלמון נוזל"], "da": ["Saltæg-squishy", "Tryk: skallen revner, og blommen løber"], "fi": ["Suolamuna-squishy", "Paina: kuori halkeaa ja keltuainen valuu"], "nb": ["Saltegg-squishy", "Trykk: skallet sprekker og plommen renner"], "fa": ["تخم‌مرغ شور فشاری", "فشار بده: پوسته ترک می‌خورد و زرده روان می‌شود"], "ur": ["نمکین انڈا اسکوئیشی", "دباؤ: چھلکا چٹخے، زردی بہے"], "ta": ["உப்பு முட்டை ஸ்க்விஷி", "அழுத்து: ஓடு உடையும், மஞ்சள் கரு வழியும்"], "te": ["ఉప్పు గుడ్డు స్క్విషీ", "నొక్కు: పెంకు పగులుతుంది, పచ్చసొన కారుతుంది"], "mr": ["खारट अंडे स्क्विशी", "दाबा: कवच तडकते, बलक ओघळतो"], "sk": ["Stláčadlo solené vajce", "Stlač: škrupina praskne, žĺtok vytečie"], "hr": ["Squishy slano jaje", "Pritisni: ljuska pukne, žumanjak curi"], "ca": ["Squishy d’ou salat", "Prem: la closca s’esquerda i el rovell regalima"]};
  for (const [lang, dict] of Object.entries(window.SLIME_STRINGS || {})) if (R[lang]) K.forEach((k, i) => { dict[k] = R[lang][i]; });
})();
/* 12/21 귤 까기 */
(() => {
  const K = ["귤 까기", "껍질 끝을 잡아당겨 쭉, 하얀 실은 살살 문질러요"], R = {"en": ["Orange Peeling", "Pull the peel edge, then rub off the white strings"], "ja": ["みかんむき", "皮のはしを引っぱってペリッ、白いすじはやさしくこすって"], "zh-Hans": ["剥橘子", "拉住橘皮边缘一撕，白丝轻轻搓掉"], "zh-Hant": ["剝橘子", "拉住橘皮邊緣一撕，白絲輕輕搓掉"], "es": ["Pelar mandarina", "Tira del borde de la cáscara y frota los hilos blancos"], "fr": ["Éplucher la clémentine", "Tire le bord de la peau, puis frotte les fils blancs"], "de": ["Mandarine schälen", "Zieh am Schalenrand und rubbel die weißen Fäden ab"], "pt": ["Descascar tangerina", "Puxe a borda da casca e esfregue os fios brancos"], "id": ["Kupas Jeruk", "Tarik ujung kulit, lalu gosok serat putihnya"], "vi": ["Bóc quýt", "Kéo mép vỏ, rồi xoa nhẹ sợi trắng"], "fil": ["Pagbabalat ng Dalandan", "Hilahin ang gilid ng balat, saka kuskusin ang puting hibla"], "th": ["แกะส้ม", "ดึงขอบเปลือกออก แล้วถูเส้นใยขาวเบา ๆ"], "ru": ["Чистим мандарин", "Тяни край кожуры и стирай белые прожилки"], "tr": ["Mandalina Soy", "Kabuğun ucundan çek, beyaz lifleri ov"], "it": ["Sbuccia il mandarino", "Tira il bordo della buccia e strofina i filamenti bianchi"], "ms": ["Kupas Limau", "Tarik hujung kulit, kemudian gosok urat putihnya"], "hi": ["संतरा छीलो", "छिलके का किनारा खींचो, फिर सफ़ेद रेशे रगड़ो"], "pl": ["Obieranie mandarynki", "Pociągnij brzeg skórki i zetrzyj białe nitki"], "nl": ["Mandarijn pellen", "Trek aan de schilrand en wrijf de witte draadjes weg"], "uk": ["Чистимо мандарин", "Тягни край шкірки й стирай білі прожилки"], "sv": ["Skala mandarin", "Dra i skalkanten och gnugga bort de vita trådarna"], "cs": ["Loupání mandarinky", "Zatáhni za okraj slupky a otři bílá vlákna"], "ro": ["Curăță mandarina", "Trage de marginea cojii și freacă firele albe"], "el": ["Ξεφλούδισμα μανταρινιού", "Τράβα την άκρη της φλούδας και τρίψε τις άσπρες ίνες"], "hu": ["Mandarinhámozás", "Húzd meg a héj szélét, aztán dörzsöld le a fehér szálakat"], "bn": ["কমলা ছাড়ানো", "খোসার কিনারা টানো, তারপর সাদা আঁশ ঘষে তোলো"], "ar": ["تقشير اليوسفي", "اسحب حافة القشرة ثم افرك الخيوط البيضاء"], "he": ["קילוף קלמנטינה", "משכו את קצה הקליפה ושפשפו את החוטים הלבנים"], "da": ["Pil mandarinen", "Træk i skrællens kant og gnid de hvide tråde af"], "fi": ["Mandariinin kuorinta", "Vedä kuoren reunasta ja hiero valkoiset säikeet pois"], "nb": ["Skrell mandarinen", "Dra i skallkanten og gni bort de hvite trådene"], "fa": ["پوست کندن نارنگی", "لبه پوست را بکش، بعد رشته‌های سفید را بمال"], "ur": ["کینو چھیلو", "چھلکے کا کنارا کھینچو، پھر سفید ریشے رگڑو"], "ta": ["ஆரஞ்சு உரித்தல்", "தோலின் ஓரத்தை இழு, பிறகு வெள்ளை நார்களைத் தேய்"], "te": ["కమలా తొక్క తీయడం", "తొక్క అంచు లాగు, తర్వాత తెల్ల పీచు రుద్దు"], "mr": ["संत्रे सोलणे", "सालीचे टोक ओढा, मग पांढरे धागे घासा"], "sk": ["Lúpanie mandarínky", "Potiahni okraj šupky a zotri biele vlákna"], "hr": ["Guljenje mandarine", "Povuci rub kore pa protrljaj bijele niti"], "ca": ["Pelar la mandarina", "Estira la vora de la pell i frega els fils blancs"]};
  for (const [lang, dict] of Object.entries(window.SLIME_STRINGS || {})) if (R[lang]) K.forEach((k, i) => { dict[k] = R[lang][i]; });
})();
/* 12/21 마라탕 말랑이 */
(() => {
  const K = ["마라탕 말랑이", "꾹 누르면 빨간 국물이 출렁, 재료가 둥둥"], R = {"en": ["Malatang Squishy", "Press to slosh the red broth and bob the toppings"], "ja": ["麻辣湯スクイーズ", "押すと赤いスープがゆらゆら、具がぷかぷか"], "zh-Hans": ["麻辣烫捏捏乐", "一按红汤晃荡，配菜浮浮沉沉"], "zh-Hant": ["麻辣燙捏捏樂", "一按紅湯晃蕩，配菜浮浮沉沉"], "es": ["Squishy de malatang", "Presiona: el caldo rojo se agita y flotan los ingredientes"], "fr": ["Squishy malatang", "Appuie : le bouillon rouge clapote, les garnitures flottent"], "de": ["Malatang-Squishy", "Drück: rote Brühe schwappt, Zutaten schaukeln"], "pt": ["Squishy de malatang", "Aperte: o caldo vermelho balança e os ingredientes boiam"], "id": ["Squishy Malatang", "Tekan: kuah merah bergoyang, isian mengapung"], "vi": ["Squishy lẩu Malatang", "Ấn: nước lẩu đỏ sóng sánh, topping nổi lềnh bềnh"], "fil": ["Malatang Squishy", "Pindutin: umaalon ang pulang sabaw, lumulutang ang sahog"], "th": ["สกุชชี่หม่าล่าทัง", "กดแล้วน้ำซุปแดงกระฉอก เครื่องลอยไปมา"], "ru": ["Сквиш малатан", "Нажми: красный бульон плещется, начинка покачивается"], "tr": ["Malatang Squishy", "Bas: kırmızı çorba çalkalanır, malzemeler yüzer"], "it": ["Squishy malatang", "Premi: il brodo rosso ondeggia e gli ingredienti galleggiano"], "ms": ["Squishy Malatang", "Tekan: kuah merah berkocak, bahan terapung-apung"], "hi": ["मालाटांग स्क्विशी", "दबाओ: लाल शोरबा हिले, चीज़ें तैरें"], "pl": ["Gniotek malatang", "Naciśnij: czerwony bulion chlupie, dodatki pływają"], "nl": ["Malatang-squishy", "Druk: rode bouillon klotst, de toppings dobberen"], "uk": ["Сквіш малатан", "Натисни: червоний бульйон хлюпає, начинка гойдається"], "sv": ["Malatang-squishy", "Tryck: röd buljong skvalpar, ingredienserna guppar"], "cs": ["Mačkadlo malatang", "Zmáčkni: červený vývar šplouchá, přísady plavou"], "ro": ["Squishy malatang", "Apasă: supa roșie se clatină, ingredientele plutesc"], "el": ["Squishy μαλατάνγκ", "Πάτα: ο κόκκινος ζωμός κυματίζει, τα υλικά επιπλέουν"], "hu": ["Malatang squishy", "Nyomd meg: a piros leves lötyög, a feltét lebeg"], "bn": ["মালাটাং স্কুইশি", "চাপো: লাল ঝোল দোলে, উপকরণ ভাসে"], "ar": ["سكويشي مالاتانغ", "اضغط: يتماوج المرق الأحمر وتطفو المكونات"], "he": ["סקווישי מלטאנג", "לוחצים: המרק האדום מתנודד והתוספות צפות"], "da": ["Malatang-squishy", "Tryk: rød suppe skvulper, ingredienserne vipper"], "fi": ["Malatang-puristelu", "Paina: punainen liemi läikkyy, täytteet kelluvat"], "nb": ["Malatang-squishy", "Trykk: rød buljong skvulper, ingrediensene dupper"], "fa": ["اسکوییشی مالاتانگ", "فشار بده: آبگوشت قرمز موج می‌خورد و مواد شناور می‌شوند"], "ur": ["مالاتانگ اسکوئشی", "دباؤ: لال شوربا ہلے، اجزا تیریں"], "ta": ["மலாடாங் ஸ்க்விஷி", "அழுத்து: சிவப்பு சூப் அலையும், பொருட்கள் மிதக்கும்"], "te": ["మలాటాంగ్ స్క్విషీ", "నొక్కు: ఎర్ర సూప్ ఊగుతుంది, పదార్థాలు తేలుతాయి"], "mr": ["मालाटांग स्क्विशी", "दाबा: लाल रस्सा हलतो, पदार्थ तरंगतात"], "sk": ["Stláčadlo malatang", "Stlač: červený vývar čľapká, prísady plávajú"], "hr": ["Squishy malatang", "Pritisni: crvena juha se njiše, sastojci plutaju"], "ca": ["Squishy de malatang", "Prem: el brou vermell es gronxa i els ingredients suren"]};
  for (const [lang, dict] of Object.entries(window.SLIME_STRINGS || {})) if (R[lang]) K.forEach((k, i) => { dict[k] = R[lang][i]; });
})();
