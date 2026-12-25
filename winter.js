/* 12/23 겨울 기간제 게임 4개(사용자 '눈게임, 붕어빵 합치기, 일주일마다', '물고기를 붕어빵으로'):
   눈덩이 굴리기(snowball3d.html) · 붕어빵 물고기(jellyfish.html?kind=bread) · 붕어빵 합치기(jellymerge.html?kind=bread) · 곶감 먹기(persimmon.html)
   게임 목록에는 없고, 2026-12-30(수)부터 한 주에 하나씩 홈 대회 카드로만 열려요. 12/24 사용자 '슬라임 합치기도 스페셜로': 다섯 번째 주(2027-01-25)에 열려요. 대회 차례는 contest.js 와 서버 rules.js 에 있어요 */
(function () {
  if (window.SlimeWinter) return;
  const keys = ['눈덩이 굴리기', '붕어빵 물고기', '붕어빵 합치기', '굴릴수록 커져요. 큰 돌은 피해요', '슬라임 합치기'], rows = {
    en: ['Snowball Roll', 'Taiyaki Fish', 'Taiyaki Merge', 'It grows as it rolls. Dodge the big rocks', 'Slime Merge'], ja: ['雪玉ころがし', 'たい焼きフィッシュ', 'たい焼き合体', '転がすほど大きくなるよ。大きな岩はよけてね', 'スライム合体'],
    'zh-Hans': ['滚雪球', '鲷鱼烧小鱼', '鲷鱼烧合成', '越滚越大，避开大石头', '史莱姆合成'], 'zh-Hant': ['滾雪球', '鯛魚燒小魚', '鯛魚燒合成', '越滾越大，避開大石頭', '史萊姆合成'],
    es: ['Bola de nieve', 'Pez Taiyaki', 'Fusión Taiyaki', 'Crece al rodar. Esquiva las rocas grandes', 'Fusión de slime'], fr: ['Boule de neige', 'Poisson Taiyaki', 'Fusion Taiyaki', 'Elle grossit en roulant. Évite les gros rochers', 'Fusion de slime'],
    de: ['Schneeball rollen', 'Taiyaki-Fisch', 'Taiyaki-Mix', 'Wächst beim Rollen. Weich den Felsen aus', 'Schleim-Mix'], pt: ['Bola de neve', 'Peixe Taiyaki', 'Fusão Taiyaki', 'Cresce ao rolar. Desvie das pedras grandes', 'Fusão de slime'],
    id: ['Bola Salju', 'Ikan Taiyaki', 'Gabung Taiyaki', 'Makin digulir makin besar. Hindari batu besar', 'Gabung Slime'], vi: ['Lăn cầu tuyết', 'Cá Taiyaki', 'Ghép Taiyaki', 'Càng lăn càng to. Tránh đá lớn nhé', 'Ghép Slime'],
    fil: ['Gulong Snowball', 'Isdang Taiyaki', 'Taiyaki Merge', 'Lumalaki habang gumugulong. Iwasan ang malalaking bato', 'Slime Merge'], th: ['กลิ้งก้อนหิมะ', 'ปลาไทยากิ', 'รวมไทยากิ', 'ยิ่งกลิ้งยิ่งใหญ่ หลบหินก้อนใหญ่นะ', 'รวมสไลม์'],
    ru: ['Снежный ком', 'Рыбка тайяки', 'Слияние тайяки', 'Растёт, пока катится. Объезжай камни', 'Слияние слаймов'], tr: ['Kartopu Yuvarla', 'Taiyaki Balığı', 'Taiyaki Füzyon', 'Yuvarlandıkça büyür. Büyük kayalardan kaç', 'Slime Birleştir'],
    it: ['Palla di neve', 'Pesce Taiyaki', 'Unisci Taiyaki', 'Cresce rotolando. Evita le rocce grandi', 'Unisci gli slime'], ms: ['Golek Bola Salji', 'Ikan Taiyaki', 'Gabung Taiyaki', 'Makin digolek makin besar. Elak batu besar', 'Gabung Slime'],
    hi: ['स्नोबॉल रोल', 'ताइयाकी मछली', 'ताइयाकी मर्ज', 'लुढ़कते-लुढ़कते बड़ा होता है। बड़े पत्थरों से बचो', 'स्लाइम मर्ज'], pl: ['Śnieżna kula', 'Rybka taiyaki', 'Łącz taiyaki', 'Rośnie, gdy się toczy. Omijaj duże głazy', 'Łącz slime'],
    nl: ['Sneeuwbal rollen', 'Taiyaki-vis', 'Taiyaki-fusie', 'Groeit tijdens het rollen. Ontwijk grote rotsen', 'Slijmfusie'], uk: ['Снігова куля', 'Рибка тайякі', 'Злиття тайякі', 'Росте, поки котиться. Оминай великі камені', 'Злиття слаймів'],
    sv: ['Rulla snöboll', 'Taiyakifisk', 'Slå ihop taiyaki', 'Växer när den rullar. Undvik stora stenar', 'Slå ihop slajm'], cs: ['Sněhová koule', 'Rybka taiyaki', 'Spojuj taiyaki', 'Roste, jak se kutálí. Vyhni se balvanům', 'Spojuj slizy'],
    ro: ['Bulgăre de nea', 'Peștișor Taiyaki', 'Unește Taiyaki', 'Crește când se rostogolește. Ferește-te de stânci', 'Unește slime'], el: ['Χιονόμπαλα', 'Ψαράκι Ταϊγιάκι', 'Ένωση Ταϊγιάκι', 'Μεγαλώνει όσο κυλά. Απόφυγε τους βράχους', 'Ένωση Slime'],
    hu: ['Hógolyó-görgetés', 'Taiyaki hal', 'Taiyaki egyesítő', 'Gurulva egyre nő. Kerüld a nagy sziklákat', 'Slime egyesítő'], bn: ['স্নোবল গড়ানো', 'তাইয়াকি মাছ', 'তাইয়াকি মার্জ', 'গড়ালে বড় হয়। বড় পাথর এড়িয়ে চলো', 'স্লাইম মার্জ'],
    ar: ['دحرجة كرة الثلج', 'سمكة تاياكي', 'دمج تاياكي', 'تكبر كلما تدحرجت. تجنّب الصخور الكبيرة', 'دمج السلايم'], he: ['גלגול כדור שלג', 'דג טאייאקי', 'מיזוג טאייאקי', 'גדל תוך כדי גלגול. התחמקו מסלעים גדולים', 'מיזוג סליים'],
    da: ['Rul snebolden', 'Taiyaki-fisk', 'Saml taiyaki', 'Vokser, når den ruller. Undgå store sten', 'Saml slim'], fi: ['Lumipallo', 'Taiyaki-kala', 'Taiyaki-fuusio', 'Kasvaa pyöriessään. Väistä isoja kiviä', 'Yhdistä limat'],
    nb: ['Rull snøballen', 'Taiyaki-fisk', 'Taiyaki-fusjon', 'Vokser når den ruller. Unngå store steiner', 'Slimfusjon'], fa: ['گلولهٔ برفی', 'ماهی تایاکی', 'ادغام تایاکی', 'هرچه بغلتد بزرگ‌تر می‌شود. از سنگ‌های بزرگ دوری کن', 'ادغام اسلایم'],
    ur: ['برف کا گولا', 'تائیاکی مچھلی', 'تائیاکی ملاؤ', 'لڑھکتے ہوئے بڑا ہوتا ہے۔ بڑے پتھروں سے بچو', 'سلائم ملاؤ'], ta: ['பனிப்பந்து உருட்டு', 'தையாக்கி மீன்', 'தையாக்கி இணைப்பு', 'உருள உருள பெரிதாகும். பெரிய பாறைகளைத் தவிர்', 'ஸ்லைம் இணைப்பு'],
    te: ['మంచు బంతి దొర్లించు', 'తైయాకి చేప', 'తైయాకి కలుపు', 'దొర్లేకొద్దీ పెద్దదవుతుంది. పెద్ద రాళ్లను తప్పించు', 'స్లైమ్ కలుపు'], mr: ['स्नोबॉल रोल', 'ताइयाकी मासा', 'ताइयाकी मर्ज', 'गडगडताना मोठा होतो. मोठे दगड टाळा', 'स्लाइम मर्ज'],
    sk: ['Snehová guľa', 'Rybka taiyaki', 'Spájaj taiyaki', 'Rastie, ako sa kotúľa. Vyhni sa balvanom', 'Spájaj slizy'], hr: ['Kotrljaj grudu', 'Ribica taiyaki', 'Spoji taiyaki', 'Raste dok se kotrlja. Izbjegavaj velike stijene', 'Spoji sluz'],
    ca: ['Bola de neu', 'Peix Taiyaki', 'Fusiona Taiyaki', 'Creix rodolant. Esquiva les roques grans', 'Fusiona slime']
  };
  const GAM = { en: "Persimmon Munch", ja: "干し柿もぐもぐ", 'zh-Hans': "吃柿饼", 'zh-Hant': "吃柿餅", es: "Ñam caqui", fr: "Miam kaki", de: "Kaki-Happen", pt: "Nham caqui", id: "Nyam Kesemek", vi: "Ăn hồng khô", fil: "Kain Persimmon", th: "งับลูกพลับ", ru: "Ням, хурма!", tr: "Hurma Ye", it: "Gnam cachi", ms: "Ngap Kesemek", hi: "परसिमन खाओ", pl: "Mniam, kaki!", nl: "Kaki happen", uk: "Ням, хурма!", sv: "Kaki-mums", cs: "Mňam, kaki!", ro: "Miam, kaki!", el: "Νιαμ, λωτός!", hu: "Nyam, kaki!", bn: "পার্সিমন খাও", ar: "كُل الكاكا", he: "אוכלים אפרסמון", da: "Kaki-mums", fi: "Kaki-herkku", nb: "Kaki-nam", fa: "خرمالو بخور", ur: "املوک کھاؤ", ta: "பெர்சிமன் சாப்பிடு", te: "పర్సిమన్ తిను", mr: "पर्सिमन खा", sk: "Mňam, kaki!", hr: "Njam, kaki!", ca: "Nyam, caqui!" }; for (const l in GAM) if (rows[l]) rows[l].push(GAM[l]); keys.push('곶감 먹기'); // 12/23 사용자 '곶감먹기 게임으로다가'
  const lang = window.I18N && I18N.lang, d = lang && lang !== 'ko' && window.SLIME_STRINGS && window.SLIME_STRINGS[lang];
  if (d && rows[lang]) keys.forEach((k, i) => { if (!d[k]) d[k] = rows[lang][i]; });
  // 12/24 사용자 '스페셜은 게임에서 안 보이게': 스페셜 게임은 게임 목록에 안 나와요. 홈 화면 대회 카드·대회 화면에서만 열려요. items 차례·시작 날짜는 contest.js 의 SPECIAL·FROM 과 꼭 같아야 해요(월요일 00:00 UTC = 한국 09:00에 바뀜)
  const START = Date.UTC(2026, 11, 28), OPEN = Date.UTC(2026, 11, 30), at = (t = Date.now()) => t < OPEN ? -1 : Math.floor((t - START) / 6048e5); // 첫 대회만 수요일(12/30)에 열려요. 그 전(-1)에는 하나도 안 보여요
  window.SlimeWinter = { on: t => !!window.SlimeWinter.now(t), now: t => { const i = at(t), L = window.SlimeWinter.items; return L[i] || (i > 4 && (i - 4) % 7 === 0 ? L[4] : null); } /* 슬라임 합치기는 contest.js ORDER 의 첫 게임이라 7주마다 다시 와요 */, items: [
    { id: 'breadfish', name: '붕어빵 물고기', hint: '작은 건 먹고 큰 건 피해서 쑥쑥 커져요', cat: 'toy', img: 'bread-fish', ad: 1, url: 'jellyfish.html?kind=bread' },
    { id: 'snowball', name: '눈덩이 굴리기', hint: '굴릴수록 커져요. 큰 돌은 피해요', cat: 'toy', img: 'snow-ball', ad: 1, url: 'snowball3d.html' },
    { id: 'gameat', name: '곶감 먹기', hint: '', cat: 'toy', img: 'gam-eat', ad: 1, url: 'nyamface.html?kind=gam' },
    { id: 'breadmerge', name: '붕어빵 합치기', hint: '', cat: 'toy', img: 'bread-merge', ad: 1, url: 'jellymerge.html?kind=bread' },
    { id: 'slimemerge', name: '슬라임 합치기', hint: '', cat: 'toy', img: 'slime-merge', ad: 1, url: 'jellymerge.html?kind=slime' }] };
  window.SlimeWinter.items.forEach((d, i) => Object.defineProperty(d, 'hidden', { enumerable: true, get: () => true }));
})();
