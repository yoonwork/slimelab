/* 12/24 만들기 챌린지(사용자 '네일 챌린지 슬라임 챌린지 뭐 이렇게'): 내가 만든 슬라임을 내고 → 10개를 고르고 → 직접 만져 보고 하트 3개 → 랭킹.
   한 번에 21일: 만들기 7일 · 고르기 3일 · 투표 7일 · 랭킹 4일(월요일 00:00 UTC = 한국 09:00 시작). 하는 동안 홈의 '이번 주 대회' 카드 자리에 보여요.
   SEASONS 는 서버 server/ranking/src/make.js 와 꼭 같아야 해요. 작품은 만드는 값(색·질감·모양·파츠 개수)만 보내요(사진·글자 X).
   기기 기록: slimelab.make.v1 = { 시즌: { pic: 내 작품 그림, ad: 광고 봤음, gift: 받은 등수, seen: 만져 본 번호 } } */
(() => {
  if (window.parent !== window) return;
  const DAY = 864e5, SEASONS = [
    { id: 'slime1', kind: 'slime', from: '2027-02-01', name: '슬라임 챌린지', theme: '디저트 슬라임', img: 'img/make/slime1-card.webp', fan: ['img/make/slime1-a.webp', 'img/make/slime1-b.webp', 'img/make/slime1-c.webp'] },
  ];
  const HEARTS = 3, PRIZE = { 1: 7, 2: 3, 3: 3 };
  const KEYS = ['슬라임 챌린지', '디저트 슬라임', '만들러 가기', '내 작품', '내기', '바꾸기', '고르는 중', '지난 랭킹', '냈어요!', '광고를 끝까지 보면 낼 수 있어요', '인터넷 연결을 확인해 주세요'];
  const ROWS = {
    en: ['Slime Challenge', 'Dessert Slime', 'Go make one', 'My slime', 'Enter', 'Change', 'Picking', 'Last ranking', 'Entered!', 'Watch the whole ad to enter', 'Check your internet connection'],
    ja: ['スライムチャレンジ', 'デザートスライム', '作りに行く', '私の作品', '出す', '変える', '選考中', '前回のランキング', '出しました！', '広告を最後まで見ると出せます', 'インターネット接続を確認してください'],
    'zh-Hans': ['史莱姆挑战', '甜点史莱姆', '去制作', '我的作品', '参赛', '更换', '评选中', '上次排名', '已参赛！', '看完广告就能参赛', '请检查网络连接'],
    'zh-Hant': ['史萊姆挑戰', '甜點史萊姆', '去製作', '我的作品', '參賽', '更換', '評選中', '上次排名', '已參賽！', '看完廣告就能參賽', '請檢查網路連線'],
    es: ['Reto de slime', 'Slime de postre', 'Ir a crear', 'Mi slime', 'Enviar', 'Cambiar', 'Eligiendo', 'Ranking anterior', '¡Enviado!', 'Mira el anuncio completo para participar', 'Revisa tu conexión a internet'],
    fr: ['Défi slime', 'Slime dessert', 'Aller créer', 'Mon slime', 'Envoyer', 'Changer', 'Sélection', 'Dernier classement', 'Envoyé !', 'Regarde toute la pub pour participer', 'Vérifie ta connexion internet'],
    de: ['Schleim-Challenge', 'Dessert-Schleim', 'Jetzt mischen', 'Mein Schleim', 'Einreichen', 'Ändern', 'Auswahl läuft', 'Letzte Rangliste', 'Eingereicht!', 'Sieh dir die ganze Werbung an, um mitzumachen', 'Prüfe deine Internetverbindung'],
    pt: ['Desafio de slime', 'Slime de sobremesa', 'Ir criar', 'Meu slime', 'Enviar', 'Trocar', 'Escolhendo', 'Último ranking', 'Enviado!', 'Veja o anúncio até o fim para participar', 'Verifique sua conexão com a internet'],
    id: ['Tantangan Slime', 'Slime Dessert', 'Ayo buat', 'Slime-ku', 'Kirim', 'Ganti', 'Sedang dipilih', 'Peringkat lalu', 'Terkirim!', 'Tonton iklan sampai habis untuk ikut', 'Periksa koneksi internetmu'],
    vi: ['Thử thách slime', 'Slime tráng miệng', 'Đi làm slime', 'Slime của tôi', 'Gửi', 'Đổi', 'Đang chọn', 'Xếp hạng lần trước', 'Đã gửi!', 'Xem hết quảng cáo để tham gia', 'Hãy kiểm tra kết nối mạng'],
    fil: ['Slime Challenge', 'Dessert Slime', 'Gumawa na', 'Slime ko', 'Isali', 'Palitan', 'Pinipili pa', 'Huling ranking', 'Naisali na!', 'Panoorin ang buong ad para makasali', 'Tingnan ang internet mo'],
    th: ['สไลม์ชาเลนจ์', 'สไลม์ของหวาน', 'ไปทำสไลม์', 'สไลม์ของฉัน', 'ส่ง', 'เปลี่ยน', 'กำลังคัดเลือก', 'อันดับครั้งก่อน', 'ส่งแล้ว!', 'ดูโฆษณาให้จบเพื่อส่งผลงาน', 'ตรวจสอบการเชื่อมต่ออินเทอร์เน็ต'],
    ru: ['Слайм-челлендж', 'Десертный слайм', 'Создать слайм', 'Мой слайм', 'Отправить', 'Сменить', 'Идёт отбор', 'Прошлый рейтинг', 'Отправлено!', 'Досмотри рекламу, чтобы участвовать', 'Проверь подключение к интернету'],
    tr: ['Slime Yarışması', 'Tatlı Slime', 'Yapmaya git', 'Slime’ım', 'Gönder', 'Değiştir', 'Seçiliyor', 'Önceki sıralama', 'Gönderildi!', 'Katılmak için reklamı sonuna kadar izle', 'İnternet bağlantını kontrol et'],
    it: ['Sfida slime', 'Slime dessert', 'Vai a creare', 'Il mio slime', 'Invia', 'Cambia', 'Selezione', 'Ultima classifica', 'Inviato!', 'Guarda tutto l’annuncio per partecipare', 'Controlla la connessione a internet'],
    ms: ['Cabaran Slime', 'Slime Pencuci Mulut', 'Pergi buat', 'Slime saya', 'Hantar', 'Tukar', 'Sedang dipilih', 'Kedudukan lepas', 'Dihantar!', 'Tonton iklan hingga habis untuk sertai', 'Semak sambungan internet anda'],
    hi: ['स्लाइम चैलेंज', 'डेज़र्ट स्लाइम', 'बनाने चलें', 'मेरा स्लाइम', 'भेजें', 'बदलें', 'चुनाव जारी', 'पिछली रैंकिंग', 'भेज दिया!', 'भाग लेने के लिए पूरा विज्ञापन देखें', 'इंटरनेट कनेक्शन जाँचें'],
    pl: ['Wyzwanie slime', 'Deserowy slime', 'Zrób slime', 'Mój slime', 'Wyślij', 'Zmień', 'Trwa wybór', 'Poprzedni ranking', 'Wysłano!', 'Obejrzyj całą reklamę, aby wziąć udział', 'Sprawdź połączenie z internetem'],
    nl: ['Slime-challenge', 'Dessertslijm', 'Ga maken', 'Mijn slijm', 'Insturen', 'Wijzigen', 'Wordt gekozen', 'Vorige ranglijst', 'Ingestuurd!', 'Bekijk de hele advertentie om mee te doen', 'Controleer je internetverbinding'],
    uk: ['Слайм-челендж', 'Десертний слайм', 'Створити слайм', 'Мій слайм', 'Надіслати', 'Змінити', 'Триває відбір', 'Минулий рейтинг', 'Надіслано!', 'Додивись рекламу, щоб узяти участь', 'Перевір підключення до інтернету'],
    sv: ['Slime-utmaning', 'Dessertslime', 'Gör en slime', 'Min slime', 'Skicka in', 'Byt', 'Urval pågår', 'Förra rankningen', 'Inskickad!', 'Se hela reklamen för att vara med', 'Kontrollera internetanslutningen'],
    cs: ['Slizová výzva', 'Dezertní sliz', 'Jít vyrábět', 'Můj sliz', 'Odeslat', 'Změnit', 'Probíhá výběr', 'Minulý žebříček', 'Odesláno!', 'Zhlédni celou reklamu a zapoj se', 'Zkontroluj připojení k internetu'],
    ro: ['Provocarea slime', 'Slime desert', 'Creează unul', 'Slime-ul meu', 'Trimite', 'Schimbă', 'Se aleg', 'Clasamentul trecut', 'Trimis!', 'Urmărește toată reclama ca să participi', 'Verifică conexiunea la internet'],
    el: ['Πρόκληση slime', 'Slime επιδόρπιο', 'Φτιάξε ένα', 'Το slime μου', 'Υποβολή', 'Αλλαγή', 'Γίνεται επιλογή', 'Προηγούμενη κατάταξη', 'Στάλθηκε!', 'Δες όλη τη διαφήμιση για να συμμετάσχεις', 'Έλεγξε τη σύνδεσή σου στο διαδίκτυο'],
    hu: ['Slime-kihívás', 'Desszert slime', 'Készíts egyet', 'Az én slime-om', 'Beküldés', 'Csere', 'Válogatás', 'Előző ranglista', 'Beküldve!', 'Nézd végig a hirdetést a részvételhez', 'Ellenőrizd az internetkapcsolatot'],
    bn: ['স্লাইম চ্যালেঞ্জ', 'ডেজার্ট স্লাইম', 'বানাতে যাও', 'আমার স্লাইম', 'জমা দাও', 'বদলাও', 'বাছাই চলছে', 'আগের র‍্যাঙ্কিং', 'জমা হয়েছে!', 'অংশ নিতে পুরো বিজ্ঞাপন দেখো', 'ইন্টারনেট সংযোগ দেখো'],
    ar: ['تحدي السلايم', 'سلايم الحلويات', 'اصنع واحدًا', 'السلايم الخاص بي', 'إرسال', 'تغيير', 'جارٍ الاختيار', 'الترتيب السابق', 'تم الإرسال!', 'شاهد الإعلان كاملًا للمشاركة', 'تحقق من اتصال الإنترنت'],
    he: ['אתגר סליים', 'סליים קינוח', 'להכין סליים', 'הסליים שלי', 'שליחה', 'החלפה', 'בבחירה', 'הדירוג הקודם', 'נשלח!', 'צפו בפרסומת עד הסוף כדי להשתתף', 'בדקו את החיבור לאינטרנט'],
    da: ['Slim-udfordring', 'Dessertslim', 'Lav en slim', 'Min slim', 'Indsend', 'Skift', 'Udvælges', 'Forrige rangliste', 'Indsendt!', 'Se hele reklamen for at deltage', 'Tjek din internetforbindelse'],
    fi: ['Limahaaste', 'Jälkiruokalima', 'Tee lima', 'Minun limani', 'Lähetä', 'Vaihda', 'Valinta käynnissä', 'Edellinen ranking', 'Lähetetty!', 'Katso mainos loppuun osallistuaksesi', 'Tarkista internetyhteys'],
    nb: ['Slimutfordring', 'Dessertslim', 'Lag en slim', 'Min slim', 'Send inn', 'Bytt', 'Velges ut', 'Forrige rangering', 'Sendt inn!', 'Se hele reklamen for å delta', 'Sjekk internettforbindelsen'],
    fa: ['چالش اسلایم', 'اسلایم دسر', 'برو بساز', 'اسلایم من', 'ارسال', 'تغییر', 'در حال انتخاب', 'رتبه‌بندی قبلی', 'ارسال شد!', 'برای شرکت، تبلیغ را کامل ببین', 'اتصال اینترنت را بررسی کن'],
    ur: ['سلائم چیلنج', 'ڈیزرٹ سلائم', 'بنانے چلیں', 'میرا سلائم', 'بھیجیں', 'بدلیں', 'انتخاب جاری', 'پچھلی درجہ بندی', 'بھیج دیا!', 'حصہ لینے کے لیے پورا اشتہار دیکھیں', 'انٹرنیٹ کنکشن چیک کریں'],
    ta: ['ஸ்லைம் சவால்', 'இனிப்பு ஸ்லைம்', 'செய்யப் போகலாம்', 'என் ஸ்லைம்', 'அனுப்பு', 'மாற்று', 'தேர்வு நடக்கிறது', 'முந்தைய தரவரிசை', 'அனுப்பப்பட்டது!', 'பங்கேற்க முழு விளம்பரத்தையும் பார்க்கவும்', 'இணைய இணைப்பைச் சரிபார்க்கவும்'],
    te: ['స్లైమ్ ఛాలెంజ్', 'డెజర్ట్ స్లైమ్', 'తయారు చేద్దాం', 'నా స్లైమ్', 'పంపు', 'మార్చు', 'ఎంపిక జరుగుతోంది', 'గత ర్యాంకింగ్', 'పంపాం!', 'పాల్గొనడానికి ప్రకటన పూర్తిగా చూడండి', 'ఇంటర్నెట్ కనెక్షన్ చూడండి'],
    mr: ['स्लाइम चॅलेंज', 'डेझर्ट स्लाइम', 'बनवायला चला', 'माझा स्लाइम', 'पाठवा', 'बदला', 'निवड सुरू', 'मागील क्रमवारी', 'पाठवले!', 'भाग घेण्यासाठी पूर्ण जाहिरात पहा', 'इंटरनेट कनेक्शन तपासा'],
    sk: ['Slizová výzva', 'Dezertný sliz', 'Ísť vyrábať', 'Môj sliz', 'Odoslať', 'Zmeniť', 'Prebieha výber', 'Minulý rebríček', 'Odoslané!', 'Pozri si celú reklamu a zapoj sa', 'Skontroluj pripojenie na internet'],
    hr: ['Slime izazov', 'Desertni slime', 'Idi izraditi', 'Moj slime', 'Pošalji', 'Promijeni', 'Odabir u tijeku', 'Prošla ljestvica', 'Poslano!', 'Pogledaj cijeli oglas za sudjelovanje', 'Provjeri internetsku vezu'],
    ca: ['Repte de slime', 'Slime de postres', 'Vés a crear', 'El meu slime', 'Envia', 'Canvia', 'Triant', 'Rànquing anterior', 'Enviat!', 'Mira tot l’anunci per participar', 'Comprova la connexió a internet'],
  };
  const lang = window.I18N?.lang || 'ko', KO = lang === 'ko', row = ROWS[lang] || ROWS.en;
  const T = s => { if (KO) return s; const i = KEYS.indexOf(s); if (i >= 0) return row[i]; try { return I18N.t(s); } catch (e) { return s; } };

  // ---- 차례 ----
  const startOf = s => Date.parse(s.from + 'T00:00:00Z'), ENDS = { make: 7, pick: 10, vote: 17, rank: 21 };
  const phaseOf = (s, now = Date.now()) => { const d = (now - startOf(s)) / DAY; return d < 0 ? 'soon' : d < 7 ? 'make' : d < 10 ? 'pick' : d < 17 ? 'vote' : d < 21 ? 'rank' : 'past'; };
  const active = () => SEASONS.find(s => !['soon', 'past'].includes(phaseOf(s))) || null;
  const before = s => SEASONS[SEASONS.indexOf(s) - 1] || null;
  const dday = (s, ph = phaseOf(s)) => { const d = Math.floor((startOf(s) + ENDS[ph] * DAY - Date.now()) / DAY); return d > 0 ? 'D-' + d : 'D-DAY'; };

  // ---- 기기 기록 ----
  const K = 'slimelab.make.v1';
  const all = () => { try { const r = JSON.parse(localStorage.getItem(K) || '{}'); return r && typeof r === 'object' ? r : {}; } catch (e) { return {}; } };
  const rec = id => all()[id] || {};
  const keep = (id, x) => { try { const r = all(); r[id] = { ...r[id], ...x }; localStorage.setItem(K, JSON.stringify(r)); } catch (e) {} };

  // ---- 작품 값: 파츠는 '몇 개'로 줄여 보내고, 다시 펼칠 땐 늘 같은 차례로 골고루 섞어요(낸 모습 = 남이 보는 모습) ----
  const FEELS = ['ours', 'clear', 'milk', 'butter', 'cloud', 'glitter', 'metal', 'holo', 'glow', 'chrome', 'gold'], SHAPES = ['ball', 'heart', 'star', 'cloud', 'donut', 'pad', 'sheet'];
  const clamp = (n, a, b, d) => { n = Math.round(+n); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; };
  function pack(r, feel, shape) {
    const cnt = new Map(); for (const p of r.parts || []) if (typeof p === 'string' && /^[a-z0-9][a-z0-9_-]{0,47}$/i.test(p)) cnt.set(p, (cnt.get(p) || 0) + 1);
    let p = [...cnt].sort((a, b) => b[1] - a[1]).slice(0, 80); const sum = p.reduce((n, x) => n + x[1], 0);
    if (sum > 300) { p = p.map(([k, n]) => [k, Math.max(1, Math.floor(n * 300 / sum))]); let over = p.reduce((n, x) => n + x[1], 0) - 300; for (const x of p) while (over > 0 && x[1] > 1) { x[1]--; over--; } }
    return { b: ['ocean', 'crystal', 'pink', 'night'].includes(r.base) ? r.base : 'crystal',
      c: (Array.isArray(r.colors) ? r.colors : []).filter(c => (Number.isInteger(c) && c >= 0 && c <= 12) || (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))).slice(0, 16).map(c => typeof c === 'string' ? c.toLowerCase() : c),
      s: clamp(r.colorStrength, 10, 80, 60), f: FEELS.includes(feel) ? feel : 'milk', h: SHAPES.includes(shape) ? shape : 'ball', n: clamp(r.partSize, 1, 10, 5), p };
  }
  function unpack(d) {
    const l = []; d.p.forEach(([id, n], j) => { for (let i = 0; i < n; i++) l.push([(i + .5) / n + j * 1e-6, id]); });
    return { id: 'make', base: d.b, parts: l.sort((a, b) => a[0] - b[0]).map(x => x[1]), layout: [], partSize: d.n, sizeScale: 10, material: 'slime', finish: d.f === 'clear' ? 'clear' : 'milky',
      texture: { butter: 'butter', cloud: 'cloud', glitter: 'glitter' }[d.f] || 'jelly', look: { metal: 'metal', holo: 'metal', chrome: 'chrome', gold: 'gold', glow: 'glow' }[d.f] || '', mine: d.f, colors: d.c, colorStrength: d.s };
  }

  // ---- 서버 ----
  const R = () => window.SlimeRank, who = () => { const r = R(); return { installId: r.installId(), nickname: r.code(r.nick()), country: r.country() }; };
  const load = s => R()?.make ? R().make('GET', s.id) : Promise.resolve({ ok: false });

  // ---- 도트 그림 ----
  const px = (w, rows, col) => { let s = ''; rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const c = r[x]; let n = 1; while (r[x + n] === c) n++; if (c !== '.') s += `<path fill="${col[c]}" d="M${x} ${y}h${n + .02}v1.02h-${n + .02}z"/>`; x += n; } }); return `<svg width="${w}" height="${(w * rows.length / rows[0].length).toFixed(1)}" viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`; };
  const HEART = ['..ooo...ooo..', '.owhho.ohhho.', 'owhhhhohhhhho', 'ohhhhhhhhhhho', 'ohhhhhhhhhhho', '.ohhhhhhhhho.', '..ohhhhhhho..', '...ohhhhho...', '....ohhho....', '.....oho.....', '......o......'];
  const heart = (w, on = true) => px(w, HEART, on ? { o: '#8c0f4c', h: '#ff2f8b', w: '#fff' } : { o: '#c98cab', h: '#f8dfe9', w: '#fff' });
  const HOME = px(22, ['.....m.....', '....mmm....', '...mmmmm...', '..mmmmmmm..', '.mmmmmmmmm.', 'mmmmmmmmmmm', '..mmmmmmm..', '..mm...mm..', '..mm...mm..', '..mm...mm..'], { m: 'currentColor' });
  const CROWN = px(66, ['o.....oo.....o', 'oo...oyyo...oo', 'oyo.oyyyyo.oyo', 'oyyoyyyyyyoyyo', 'oyyyyyppyyyyyo', 'oyyyyyppyyyyyo', 'oyyyyyyyyyyyyo', 'oddddddddddddo', '.oooooooooooo.'], { o: '#7a4a05', y: '#ffc93c', d: '#e3a51f', p: '#ff5fa8' });
  const flag = c => /^[A-Z]{2}$/.test(c || '') ? String.fromCodePoint(...[...c].map(x => 0x1f1a5 + x.charCodeAt(0))) : '';
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const btn = (cls, txt, fn) => { const b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; };
  const nameOf = w => { try { return R().name(w.nickname); } catch (e) { return ''; } };
  const who1 = w => { const d = el('span', 'mk-who'), f = flag(w.country); if (f) d.append(el('i', '', f)); d.append(el('b', '', nameOf(w))); return d; };
  const haptic = s => { try { window.Capacitor?.Plugins?.Haptics?.impact?.({ style: s }); } catch (e) {} };
  const okPic = p => typeof p === 'string' && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(p);
  function pic(src, data) { // 그림이 없으면(다시 깐 폰 등) 보관함과 같은 도트 그림으로
    const d = el('span', 'mk-pic'); if (okPic(src) || /^img\/make\//.test(src || '')) { const i = new Image(); i.alt = ''; i.draggable = false; i.src = src; d.append(i); } else if (data) try { const i = new Image(); i.alt = ''; i.src = window.RecipePreview.create(unpack(data)); d.append(i); d.classList.add('dot'); } catch (e) {}
    return d;
  }
  function toast(msg) { document.querySelector('.mk-toast')?.remove(); const t = el('div', 'mk-toast', msg); t.setAttribute('role', 'status'); document.body.append(t); setTimeout(() => t.remove(), 1900); }
  const win = (title, tag) => { const w = el('section', 'mk-win'), b = el('div', 'mk-tb'); b.append(el('span', '', title)); if (tag) b.append(el('em', '', tag)); const c = el('div', 'mk-bd'); w.append(b, c); return [w, c]; };

  // ---- 화면 ----
  let box = null, body = null, S = null, data = null, last = null, asked = 0, backTo = null, play = null; // play: 지금 만지는 작품 { mode, i }
  const phase = () => data?.ok && ENDS[data.phase] ? data.phase : phaseOf(S); // 받은 자료와 같은 차례로 그려요(폰 시계가 틀려도)
  function open() {
    const s = active(); if (!s) return false; if (S !== s) { S = s; votes = null; unsent = !!rec(s.id).unsent; if (unsent) votes = rec(s.id).votes || []; }
    if (!box) {
      box = el('div', 'mk'); box.id = 'slimeMake'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
      const top = el('div', 'mk-top'), h = btn('mk-key', null, close); h.innerHTML = HOME; h.setAttribute('aria-label', T('홈으로'));
      top.append(h, el('b', 'mk-title'), el('span', 'mk-key ghost')); body = el('div', 'mk-body'); box.append(top, body); document.body.append(box); backTo = document.activeElement; setTimeout(() => h.focus({ preventScroll: true }), 30);
    }
    data = null; last = null; draw(); refresh(); return true;
  }
  const reload = () => { data = null; draw(); refresh(); }, fresh = () => { if (box && data?.ok && data.phase && data.phase !== phaseOf(S)) reload(); else draw(); }; // 차례가 넘어갔으면 새로 받아요
  function close() { if (!box) return; flushVotes(); box.remove(); box = body = null; try { backTo?.focus?.({ preventScroll: true }); } catch (e) {} try { window.SlimeContest?.homeCard?.(); } catch (e) {} }
  async function refresh() {
    const n = ++asked, s = S, p = before(s); try { window.SlimeRank?.retryNow?.(); } catch (e) {}
    const [a, b] = await Promise.all([load(s), p && phaseOf(p) === 'past' ? load(p) : null]);
    if (n !== asked || !box) return; data = a && a.ok ? a : { ok: false }; last = b && b.ok ? b : null;
    if (data.votes && !unsent && !sending) votes = data.votes; draw(); if (unsent) flushVotes();
  }
  let votes = null, voteT = 0, unsent = false, sending = false, fails = 0; // 하트는 마지막으로 누른 뒤 잠깐 모아서 한 번에(서버 쓰기 아끼기). 못 보낸 하트는 폰에 적어 두고 다음에 다시 보내요
  const myVotes = () => votes || [];
  async function flushVotes() {
    clearTimeout(voteT); if (!unsent || !S || sending) return; sending = true; const s = S, v = myVotes(); let r = null; // 한 번에 하나씩만 보내요(순서가 뒤집히지 않게)
    try { R().retryNow?.(); r = await R().make('POST', s.id, 'vote', { ...who(), picks: v }); } catch (e) {} finally { sending = false; }
    if (r && (r.ok || r.error === 'closed')) { fails = 0; if (S === s && String(v) !== String(myVotes()) && r.ok) { flushVotes(); return; } unsent = false; keep(s.id, { unsent: 0 }); if (!r.ok && box && !play) reload(); return; }
    if (!fails++) toast(T('인터넷 연결을 확인해 주세요')); if (fails < 6) voteT = setTimeout(flushVotes, 5000 * fails);
  }
  function toggle(no) {
    const v = [...myVotes()], i = v.indexOf(no); if (i >= 0) v.splice(i, 1); else if (v.length >= HEARTS) return false; else v.push(no);
    votes = v; unsent = true; fails = 0; keep(S.id, { votes: v, unsent: 1 }); clearTimeout(voteT); voteT = setTimeout(flushVotes, 1500); return true;
  }

  function cell(w, i, o = {}) {
    const c = btn('mk-cell' + (o.on ? ' on' : '') + (o.cls ? ' ' + o.cls : ''), null, () => touch(i)); c.append(pic(w.pic, w.data), who1(w)); c.setAttribute('aria-label', nameOf(w));
    if (o.on) { const h = el('span', 'mk-h'); h.innerHTML = heart(26); c.append(h); }
    if (o.rank) c.append(el('span', 'mk-no r' + o.rank, o.rank)); if (o.hearts != null) { const h = el('span', 'mk-hc'); h.innerHTML = heart(15); h.append(el('b', '', Number(o.hearts).toLocaleString())); c.append(h); }
    return c;
  }
  const lastWin = () => { const l = last?.works?.slice(0, 3); if (!l?.length) return null; const p = before(S), [w, c] = win(T('지난 랭킹') + ' · ' + T(p.name)), g = el('div', 'mk-three'); l.forEach(x => { const d = cell(x, 0, { rank: x.rank, hearts: x.hearts }); d.onclick = null; d.disabled = true; g.append(d); }); c.append(g); return w; };
  function draw() {
    if (!box) return; const s = S, ph = phase(), at = body.scrollTop; box.querySelector('.mk-title').textContent = T(s.name); body.replaceChildren(); body.dataset.phase = ph;
    if (ph === 'make' || ph === 'pick') {
      const [w, c] = win(T(s.theme), ph === 'pick' ? T('고르는 중') : dday(s, ph)), fan = el('div', 'mk-fan'); s.fan.forEach(u => fan.append(pic(u))); c.append(fan); body.append(w);
      if (ph === 'make') body.append(btn('mk-go', T('만들러 가기'), () => { close(); window.slimeGo?.('make'); }));
      const r = rec(s.id), mine = data?.mine, [m, d] = win(T('내 작품')), line = el('div', 'mk-mine');
      if (mine || (r.pic && !data?.ok)) line.append(pic(r.pic, mine)); else { const q = el('span', 'mk-pic none'); q.innerHTML = heart(44, false); line.append(q); }
      if (ph === 'make') line.append(btn('mk-go small', T(mine ? '바꾸기' : '내기'), choose));
      if (ph === 'make' || mine) { d.append(line); body.append(m); }
    } else if (!data) { body.append(el('div', 'mk-wait')); }
    else if (!data.ok || !data.works?.length) { const d = el('div', 'mk-off'); if (data.ok) d.append(el('p', '', T('고르는 중'))); else d.append(el('p', '', T('인터넷 연결을 확인해 주세요')), btn('mk-go small', T('다시 확인'), () => { data = null; draw(); refresh(); })); body.append(d); }
    else if (ph === 'vote') {
      const v = myVotes(), hs = el('div', 'mk-hs'); for (let i = HEARTS - 1; i >= 0; i--) { const x = el('span'); x.innerHTML = heart(38, i >= v.length); hs.append(x); } hs.setAttribute('aria-label', '♥ ' + (HEARTS - v.length)); body.append(hs);
      const [w, c] = win(T(s.theme), dday(s, ph)), g = el('div', 'mk-ten'); data.works.forEach((x, i) => g.append(cell(x, i, { on: v.includes(x.no) }))); c.append(g); body.append(w);
    } else {
      const l = data.works, [w, c] = win(T(s.theme), dday(s, ph)), cr = el('div', 'mk-crown'); cr.innerHTML = CROWN; c.append(cr, cell(l[0], 0, { cls: 'first', hearts: l[0].hearts })); body.append(w);
      const mine = l.find(x => x.no === data.myNo), rk = mine?.rank;
      if (PRIZE[rk] && !rec(s.id).gift) { const b = btn('mk-go', KO ? '선물 받기' : T('받기'), () => { if (!window.slimeSetNoAds) return; keep(s.id, { gift: rk }); window.slimeSetNoAds(Date.now() + PRIZE[rk] * DAY); haptic('HEAVY'); draw(); toast(''); try { document.querySelector('.mk-toast').innerHTML = window.SlimeContest.prizeHtml(rk, 30); } catch (e) {} }); try { b.innerHTML = '<span></span>' + window.SlimeContest.prizeHtml(rk, 26); b.firstChild.textContent = KO ? '선물 받기' : T('받기'); } catch (e) {} body.append(b); }
      if (l.length > 1) { const g = el('div', 'mk-ten free'); l.slice(1).forEach((x, i) => g.append(cell(x, i + 1, { rank: x.rank, hearts: x.hearts, cls: x === mine ? 'me' : '' }))); body.append(g); }
    }
    const lw = lastWin(); if (lw) body.append(lw);
    if (window.SlimeContest?.isIOS?.()) { const r = window.SlimeContest.rules(), p = el('p', 'mk-rule', r[1] + '. ' + r[3]); body.append(p); } // 애플 심사 5.3.2: 대회 규칙
    body.scrollTop = at;
  }

  // ---- 내기: 보관함에서 고르고 → 슬라임 화면에서 모양을 고르고 → 내기 ----
  function choose() {
    let list = []; try { list = JSON.parse(localStorage.getItem('clear-slimes') || '[]').filter(r => r && Array.isArray(r.parts) && !r.photo); } catch (e) {} // 사진 슬라임은 사진을 안 보내니까 빼요
    try { const d = JSON.parse(localStorage.getItem('clear-slime-draft') || 'null'); if (d && Array.isArray(d.parts) && (d.parts.length || d.colors?.length || d.look || d.finish !== 'clear' || (d.texture && d.texture !== 'jelly'))) list.unshift(d); } catch (e) {}
    if (!list.length) { close(); window.slimeGo?.('make'); return; } // 만든 슬라임이 하나도 없으면 바로 만들러
    const dim = el('div', 'chal-dim mk-dim'), pop = el('div', 'chal-pop'); dim.innerHTML = ''; const bar = el('div', 'chal-bar'); const x = btn('chal-x', '×', () => dim.remove()); x.setAttribute('aria-label', T('닫기')); bar.append(el('span', '', T('보관함')), x);
    const g = el('div', 'mk-ten pick'); list.slice(0, 51).forEach(r => { const d = pack(r, r.mine || (r.look === 'glow' ? 'glow' : ['metal', 'chrome', 'gold'].includes(r.look) ? r.look : { butter: 'butter', icing: 'butter', glitter: 'glitter' }[r.texture]) || (r.finish === 'clear' ? 'clear' : 'milk'), 'ball'), b = btn('mk-cell', null, () => { dim.remove(); show('enter', d); }); b.append(pic(r.thumbnail, d)); g.append(b); });
    pop.append(bar, g); dim.append(pop); dim.onclick = e => { if (e.target === dim) dim.remove(); }; document.body.append(dim);
  }
  function show(mode, d, i = 0) {
    play = { mode, i, data: d }; try { sessionStorage.setItem('mineslime-side', JSON.stringify(unpack(d))); } catch (e) { return; }
    window.__noAdBreak = 1; window.openBall?.('mineslime.html?mine=1&side=1&chal=1&shape=' + d.h);
  }
  const touch = i => { const w = data?.works?.[i]; if (w) show(phase() === 'vote' ? 'vote' : 'see', w.data, i); };
  const photo = w => new Promise(ok => { setTimeout(() => ok(''), 900); w.requestAnimationFrame(() => { // 내 작품 그림
    const c = w.slimeSnapshot(), o = document.createElement('canvas'), k = 288 / c.height; o.width = 360; o.height = 288;
    const g = o.getContext('2d'); g.fillStyle = '#fdf7f9'; g.fillRect(0, 0, 360, 288); g.drawImage(c, 180 - c.width * k / 2, 0, c.width * k, 288); ok(o.toDataURL('image/jpeg', .82)); }); });
  // 슬라임 화면(mineslime.html ?chal=1)이 쓰는 것
  const hand = {
    get mode() { return play?.mode; }, get i() { return play?.i || 0; }, get total() { return data?.works?.length || 0; }, get work() { return data?.works?.[play?.i]; },
    T, heart, who: () => { const w = hand.work; return w ? who1(w) : null; }, left: () => HEARTS - myVotes().length, on: () => myVotes().includes(hand.work?.no), hearts: HEARTS,
    needAd: () => !data?.mine && !rec(S.id).ad && !!window.slimeAdToEnter?.(),
    touched: () => (rec(S.id).seen || []).includes(hand.work?.no), touch() { const l = rec(S.id).seen || [], n = hand.work?.no; if (n && !l.includes(n)) keep(S.id, { seen: [...l, n] }); },
    canEnter: () => { const s = active(); return !!s && phaseOf(s) === 'make'; }, // 만들기 화면에도 '내기' 단추
    from(r, shape) { const d = pack(r, r.mine, shape); window.__noAdBreak = 1; window.closeBall?.('home'); setTimeout(() => { if (open()) show('enter', d); }, 60); },
    toggle: () => toggle(hand.work?.no), move: d => touch((play.i + d + hand.total) % hand.total),
    back() { window.__noAdBreak = 1; window.closeBall?.(); },
    async enter(feel, shape) { // 광고 한 번(처음 낼 때만) → 내기
      const s = S, me = play, f = document.getElementById('ballFrame'); if (hand.busy || !me) return false; if (phaseOf(s) !== 'make') { toast(T('고르는 중')); return false; } hand.busy = true;
      try {
        if (hand.needAd()) { const r = await window.slimeRewardAd(); if (r === 'busy') return false; if (r !== 'open') { toast(T('광고를 끝까지 보면 낼 수 있어요')); return false; } keep(s.id, { ad: 1 }); }
        const d = pack(unpack(me.data), feel || me.data.f, shape); let p = ''; try { p = await photo(f.contentWindow); } catch (e) {}
        R().retryNow?.(); const r = await R().make('POST', s.id, 'enter', { ...who(), data: d }); if (!r || !r.ok) { toast(T(r && r.error === 'closed' ? '고르는 중' : r && r.error ? '다시 시도' : '인터넷 연결을 확인해 주세요')); return false; }
        keep(s.id, { pic: p }); data = { ...(data?.ok ? data : { ok: true }), mine: d }; haptic('MEDIUM'); toast(T('냈어요!')); if (play === me) hand.back(); else draw(); return true;
      } finally { hand.busy = false; }
    },
  };
  document.addEventListener('ballclosed', () => { if (play) { play = null; fresh(); flushVotes(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushVotes(); else if (box && S && active() !== S) { close(); } else if (box && !play) fresh(); });
  const hook = () => { const back = window.slimeBack; if (typeof back === 'function') window.slimeBack = function () { const f = document.getElementById('ballFrame'); if (document.querySelector('.ko-confirm,.chal-dim,.ad-wait')) return back.apply(this, arguments); if (box && f && play) { if (!hand.busy) hand.back(); return true; } if (box && !f) { close(); return true; } return back.apply(this, arguments); }; };
  if (document.readyState === 'complete') hook(); else window.addEventListener('load', hook);

  const css = el('style'); css.textContent = `
.mk{--bg:#fbdbe8;--dot:#fff;--ink:#ae387e;--deep:#7a1f45;--txt:#5a1640;--hot:#ed328f;--win:#fdf0f6;--tb:linear-gradient(90deg,#e36f9b,#f6a9c8);--line:#f0a9c7;--key:#fff6fa;--keyd:#e2c9d4;--go:#ff86bd;--god:#e0559a;--gol:#ffc4de;--r:9px;position:fixed;inset:0;z-index:1500;display:flex;flex-direction:column;background:radial-gradient(var(--dot) 1.5px,transparent 2px) 0 0/46px 46px var(--bg);color:var(--txt);font:700 15px/1.25 'Galmuri11',ui-monospace,monospace;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.mk button{font:inherit;color:inherit;margin:0;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.mk [hidden]{display:none!important}
.mk-top{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 12px) max(14px,env(safe-area-inset-right)) 10px max(14px,env(safe-area-inset-left))}
.mk-title{flex:1;text-align:center;font-size:21px;color:var(--ink);text-shadow:0 2px 0 #fff;text-wrap:balance;word-break:keep-all}
.mk .mk-key{flex:none;width:52px!important;height:48px!important;display:grid;place-items:center;padding:0 0 6px!important;background:var(--key)!important;border:3px solid var(--deep)!important;border-radius:var(--r)!important;box-shadow:inset 0 -8px 0 var(--keyd),inset 0 3px 0 #fff!important;color:var(--deep)!important}.mk .mk-key:active{padding:4px 0 0!important;box-shadow:inset 0 -3px 0 var(--keyd),inset 0 3px 0 #fff!important}.mk-key.ghost{visibility:hidden}
.mk-body{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;padding:4px max(14px,env(safe-area-inset-right)) calc(env(safe-area-inset-bottom) + 20px) max(14px,env(safe-area-inset-left));display:flex;flex-direction:column;gap:14px;align-items:center;scrollbar-width:none}.mk-body::-webkit-scrollbar{display:none}.mk-body>*{width:100%;max-width:560px;flex:none}
.mk-win{background:var(--win);border:2px solid;border-color:#fff var(--ink) var(--ink) #fff;box-shadow:3px 3px 0 rgba(168,81,124,.33)}.mk-tb{display:flex;align-items:center;gap:8px;padding:6px 6px 6px 10px;min-height:34px;background:var(--tb);color:#fff;font-size:15px;text-shadow:1px 1px 0 rgba(120,30,75,.55)}.mk-tb span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mk-tb em{flex:none;font-style:normal;font-size:13px;line-height:1;padding:5px 7px 4px;background:#fff;color:var(--hot);text-shadow:none;border:2px solid var(--deep)}.mk-bd{padding:12px}
.mk-pic{position:relative;display:block;overflow:hidden;aspect-ratio:1.25;background:#fbf4f7}.mk-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}.mk-pic.dot img{object-fit:contain;image-rendering:pixelated}.mk-pic.none{display:grid;place-items:center;border:2px dashed var(--line);background:#fff}
.mk-fan{position:relative;aspect-ratio:1.42;max-width:420px;margin:0 auto}.mk-fan .mk-pic{position:absolute;width:62%;border:4px solid #fff;box-shadow:0 4px 10px rgba(90,22,64,.16)}.mk-fan .mk-pic:nth-child(1){left:0;top:4%;transform:rotate(-6deg)}.mk-fan .mk-pic:nth-child(2){right:0;top:6%;transform:rotate(6deg)}.mk-fan .mk-pic:nth-child(3){left:17%;top:24%;width:66%}
.mk .mk-go{min-height:58px!important;display:flex;align-items:center;justify-content:center;gap:10px;padding:4px 14px 12px!important;font-size:20px;line-height:1.1;color:#fff!important;background:var(--go)!important;border:3px solid var(--deep)!important;border-radius:var(--r)!important;box-shadow:inset 0 -9px 0 var(--god),inset 0 3px 0 var(--gol)!important;text-shadow:0 2px 0 rgba(150,35,95,.8)!important}.mk .mk-go:active{padding:10px 14px 6px!important;box-shadow:inset 0 -3px 0 var(--god),inset 0 3px 0 var(--gol)!important}.mk .mk-go.small{min-height:54px!important;font-size:18px}
.mk-mine{display:grid;grid-template-columns:1.25fr 1fr;gap:14px;align-items:center}[data-phase=pick] .mk-mine{grid-template-columns:min(70%,280px);justify-content:center}.mk-mine .mk-pic{border:2px solid var(--line)}
.mk-ten{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}@media(min-width:700px){.mk-body>*{max-width:680px}.mk-ten{grid-template-columns:repeat(3,minmax(0,1fr))}}
.mk .mk-cell,.mk-dim .mk-cell{position:relative;display:block;min-width:0;padding:5px!important;background:#fff!important;border:2px solid var(--line,#f0a9c7)!important;border-radius:0!important;box-shadow:none!important;text-align:center;color:inherit!important;font:inherit;cursor:pointer}.mk .mk-cell:not(:disabled):active{transform:translateY(2px)}.mk .mk-cell.on,.mk .mk-cell.me{border:3px solid var(--hot)!important;padding:4px!important;background:#fff0f7!important}
.mk-who{display:flex;align-items:center;justify-content:center;gap:4px;min-width:0;padding:6px 0 3px;font-size:12px;line-height:1.2}.mk-who i{flex:none;font-style:normal;font-family:system-ui,sans-serif}.mk-who b{min-width:0;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mk-h{position:absolute;right:-6px;top:-8px;transform:rotate(9deg);line-height:0;animation:mkpop .28s steps(4)}@keyframes mkpop{from{transform:scale(.3)}60%{transform:rotate(9deg) scale(1.25)}}
.mk-hc{display:flex;align-items:center;justify-content:center;gap:5px;color:var(--hot);font-size:14px;padding-bottom:3px}.mk-no{position:absolute;left:-4px;top:-7px;min-width:28px;height:28px;padding:0 4px;display:grid;place-items:center;font-size:15px;color:var(--deep);background:#fff;border:2px solid var(--deep)}.mk-no.r1{background:#ffcf4a}.mk-no.r2{background:#cbbcf0}.mk-no.r3{background:#f6ab84}
.mk-hs{display:flex;justify-content:center;gap:12px;line-height:0}.mk-crown{text-align:center;line-height:0;margin:0 0 8px}.mk .mk-cell.first{width:100%!important;padding:0 0 8px!important;border:4px solid #ffb52e!important;box-shadow:0 5px 0 #d98a00!important;margin-bottom:4px}.mk-cell.first .mk-who{font-size:19px;padding:12px 8px 5px}.mk-cell.first .mk-hc{font-size:18px}
.mk-ten.free{padding:6px 2px 0;grid-template-columns:repeat(3,minmax(0,1fr))}.mk-ten.free .mk-who{flex-direction:column;gap:3px;font-size:11px}.mk-ten.free .mk-who b{max-width:100%;white-space:normal;word-break:keep-all;text-wrap:balance}.mk-three{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;padding-top:4px}.mk-three .mk-cell{cursor:default}.mk-three .mk-who{flex-direction:column;gap:3px;font-size:11px}.mk-three .mk-who b{max-width:100%;white-space:normal;word-break:keep-all;text-wrap:balance}
.mk-off{display:grid;justify-items:center;gap:16px;padding:22vh 20px 0;text-align:center;font-size:17px;word-break:keep-all;text-wrap:balance}.mk-off p{margin:0}.mk-off .mk-go{min-width:170px}.mk-wait{width:44px!important;height:44px;margin-top:26vh;border:6px solid #fff;border-top-color:var(--hot);border-radius:50%;animation:mkspin .9s linear infinite}@keyframes mkspin{to{transform:rotate(1turn)}}
.mk-rule{margin:0;font-size:11px;line-height:1.5;text-align:center;color:var(--ink);opacity:.75;text-wrap:balance}
.mk-dim .chal-pop{width:min(92vw,460px);max-height:78vh;display:flex;flex-direction:column}.mk-dim .mk-ten{padding:12px;overflow-y:auto;touch-action:pan-y;grid-template-columns:repeat(3,minmax(0,1fr))}.mk-dim .mk-pic{aspect-ratio:1}
.mk-toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 96px);transform:translateX(-50%);z-index:2147483200;width:max-content;max-width:min(88vw,420px);padding:12px 18px;background:#5a1640;color:#fff;font:700 15px/1.35 'Galmuri11',ui-monospace,monospace;text-align:center;word-break:keep-all;text-wrap:balance;pointer-events:none}
html.skin98 .mk{--bg:#008080;--dot:transparent;--ink:#808080;--deep:#000;--txt:#000;--hot:#c2185b;--win:#c0c0c0;--tb:linear-gradient(90deg,#000080,#1084d0);--line:#808080;--key:#c0c0c0;--keyd:#8c8c8c;--go:#c0c0c0;--god:#8c8c8c;--gol:#fff;--r:0}html.skin98 .mk-title{color:#fff;text-shadow:none}html.skin98 .mk .mk-go{color:#000080!important;text-shadow:none!important}html.skin98 .mk-rule{color:#fff}html.skin98 .mk-off{color:#fff}
html.skinaqua .mk,html.skinaero .mk{--bg:#bfe6fb;--dot:rgba(255,255,255,.85);--ink:#0b66ad;--deep:#1d6fa5;--txt:#0b3f66;--hot:#ef4f8d;--win:rgba(255,255,255,.86);--tb:linear-gradient(#8fd4fa,#3a9fe0);--line:#9fd3f2;--key:#f5fcff;--keyd:#bfe0f2;--go:#46aeee;--god:#1f7fc0;--gol:#b9e6ff;--r:16px}html:is(.skinaqua,.skinaero) .mk-win{border:1px solid #7fc1e8;border-radius:14px;overflow:hidden;box-shadow:0 4px 12px rgba(20,90,150,.2)}html:is(.skinaqua,.skinaero) .mk .mk-cell{border-radius:10px!important}html:is(.skinaqua,.skinaero) .mk-pic{border-radius:6px}html:is(.skinaqua,.skinaero) .mk .mk-go{text-shadow:0 1px 2px rgba(0,60,110,.6)!important}
@media(prefers-reduced-motion:reduce){.mk-h{animation:none}}`; document.head.append(css);

  window.SlimeMake = { SEASONS, active, phaseOf, open, close, hand, pack, unpack, get opened() { return !!box; }, card() { const s = active(); return s ? { k: 'make:' + s.id + ':' + phaseOf(s), title: T(s.name), name: T(s.theme), img: s.img, dd: phaseOf(s) === 'pick' ? '' : dday(s), open } : null; } };
})();
