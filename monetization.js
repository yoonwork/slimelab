/* Ads (AdMob) and SLIME LAB PREMIUM (monthly subscription or one-time lifetime StoreKit purchase).
   Free: five starter charms; every other charm unlocks by watching one rewarded ad, until the app is next launched.
   An occasional full-screen ad after adding charms or saving (no banner: BANNER_SCREENS is empty).
   Never on PLAY, so kneading stays quiet. PREMIUM removes all ads, opens every
   charm without ads and raises the shelf from 12 to 50 slimes.
   Packages (CHARMS → 패키지) lock the same way: one rewarded ad opens a whole package until the next launch.
   Android (1.3.1+) is offline: no ads, no purchases, nothing locked, shelf 50 — see OFFLINE_FREE. */
(()=>{
 const $=s=>document.querySelector(s);
 const cap=window.Capacitor,native=!!cap?.isNativePlatform?.();
 // 안드로이드도 1.3.5부터 아이폰과 같아요: 잠금·광고·프리미엄 결제(PremiumStorePlugin.java)를 써요.
 const OFFLINE_FREE=false; // 아이폰 로컬 무광고 패치가 이 줄을 true로 바꿔요(ios.sh)
 const ANDROID_ADS=false; // 예전 안드로이드 방식(결제 없이 광고만)을 켜는 스위치. 지금은 꺼 둬요
 const AdMob=native&&(!OFFLINE_FREE||ANDROID_ADS)?cap.Plugins.AdMob:null,Store=native&&!OFFLINE_FREE?cap.Plugins.PremiumStore:null;

 // 이 파일의 새 문구 번역. 번역표(i18n-strings.js)에 같은 말이 들어오면 표가 먼저예요
 {const LANGS=['en','ja','zh-Hans','zh-Hant','es','fr','de','pt','id','vi'],lang=window.I18N?.lang,d=window.SLIME_STRINGS?.[lang],at=LANGS.indexOf(lang);
  if(d&&at>=0)Object.entries({
   '전면 광고가 모두 사라져요':['Full-screen ads disappear','全画面広告がなくなるよ','全屏广告全部消失','全螢幕廣告全部消失','Se quitan los anuncios a pantalla completa','Plus de pubs plein écran','Vollbild-Werbung verschwindet','Somem os anúncios em tela cheia','Iklan layar penuh hilang semua','Tắt hết quảng cáo toàn màn hình'],
   '가격을 불러오는 중이에요':['Loading prices…','価格を読み込み中だよ','正在加载价格…','正在載入價格…','Cargando precios…','Chargement des prix…','Preise werden geladen…','Carregando preços…','Memuat harga…','Đang tải giá…'],
   '가격을 불러오지 못했어요':["Couldn't load prices",'価格を読み込めなかったよ','无法加载价格','無法載入價格','No se pudieron cargar los precios','Impossible de charger les prix','Preise konnten nicht geladen werden','Não foi possível carregar os preços','Gagal memuat harga','Không tải được giá'],
   '다시 시도':['Try again','もう一度試す','重试','重試','Reintentar','Réessayer','Erneut versuchen','Tentar de novo','Coba lagi','Thử lại'],
   '구매 복원을 취소했어요':['Restore cancelled','購入の復元をキャンセルしたよ','已取消恢复购买','已取消恢復購買','Restauración cancelada','Restauration annulée','Wiederherstellung abgebrochen','Restauração cancelada','Pemulihan dibatalkan','Đã hủy khôi phục'],
   '광고를 한 번 보면 24시간 동안 모든 장난감·파츠가 열려요':['Watch one ad to unlock every toy and part for 24 hours','広告を1回見ると、24時間すべてのおもちゃとパーツが使えるよ','看一次广告，24小时内所有玩具和配件都解锁','看一次廣告，24小時內所有玩具和配件都解鎖','Mira un anuncio y desbloquea todos los juguetes y piezas durante 24 horas','Regarde une pub pour débloquer tous les jouets et pièces pendant 24 h','Sieh eine Werbung und schalte alle Spielzeuge und Teile 24 Stunden frei','Assista a um anúncio e desbloqueie todos os brinquedos e peças por 24 horas','Tonton satu iklan untuk membuka semua mainan dan bagian selama 24 jam','Xem một quảng cáo để mở khóa mọi đồ chơi và phụ kiện trong 24 giờ'],
   '24시간 동안 모두 열었어요':['Everything is unlocked for 24 hours','24時間ぜんぶ開いたよ','24小时内全部解锁了','24小時內全部解鎖了','¡Todo desbloqueado por 24 horas!','Tout est débloqué pendant 24 h','24 Stunden lang alles freigeschaltet','Tudo desbloqueado por 24 horas','Semua terbuka selama 24 jam','Đã mở khóa tất cả trong 24 giờ'],
   '광고를 불러오는 중이에요':['Loading the ad…','広告を読み込み中だよ','正在加载广告…','正在載入廣告…','Cargando el anuncio…','Chargement de la pub…','Werbung wird geladen…','Carregando o anúncio…','Memuat iklan…','Đang tải quảng cáo…']
  }).forEach(([ko,t])=>{if(!d[ko])d[ko]=t[at]})}
 /* 11/26 프리미엄 혜택 글(39개 언어) */
 {const P={"en":["Continue without ads","10 times a day in each game","Daily bolts +100 · jelly +20","No ads, just collect"],"ja":["広告なしでつづける","ゲームごとに1日10回","毎日いなずま+100・ゼリー+20","広告なしですぐ受け取れるよ"],"zh-Hans":["免广告继续游戏","每个游戏每天10次","每天闪电+100 · 果冻+20","免广告直接领取"],"zh-Hant":["免廣告繼續遊戲","每個遊戲每天10次","每天閃電+100 · 果凍+20","免廣告直接領取"],"es":["Continúa sin anuncios","10 veces al día en cada juego","Cada día: rayos +100 · gelatinas +20","Recíbelos sin anuncios"],"fr":["Continue sans pub","10 fois par jour dans chaque jeu","Chaque jour : éclairs +100 · gelées +20","À récupérer sans pub"],"de":["Weiterspielen ohne Werbung","10-mal täglich pro Spiel","Täglich Blitze +100 · Gelees +20","Ohne Werbung abholen"],"pt":["Continue sem anúncios","10 vezes por dia em cada jogo","Todo dia: raios +100 · gelatinas +20","Receba sem anúncios"],"id":["Lanjut tanpa iklan","10 kali sehari tiap game","Tiap hari petir +100 · jeli +20","Langsung ambil tanpa iklan"],"vi":["Chơi tiếp không quảng cáo","10 lần mỗi ngày ở mỗi trò","Mỗi ngày tia sét +100 · thạch +20","Nhận ngay, không quảng cáo"],"fil":["Magpatuloy nang walang ad","10 beses kada araw sa bawat laro","Araw-araw kidlat +100 · jelly +20","Kunin agad, walang ad"],"th":["เล่นต่อแบบไม่มีโฆษณา","วันละ 10 ครั้งต่อเกม","ทุกวัน สายฟ้า +100 · เยลลี่ +20","รับได้เลย ไม่มีโฆษณา"],"ru":["Продолжайте без рекламы","10 раз в день в каждой игре","Каждый день молнии +100 · желе +20","Без рекламы"],"tr":["Reklamsız devam et","Her oyunda günde 10 kez","Her gün şimşek +100 · jöle +20","Reklamsız hemen al"],"it":["Continua senza pubblicità","10 volte al giorno in ogni gioco","Ogni giorno fulmini +100 · gelatine +20","Ritira senza pubblicità"],"ms":["Sambung tanpa iklan","10 kali sehari setiap permainan","Setiap hari kilat +100 · jeli +20","Terus ambil tanpa iklan"],"hi":["बिना विज्ञापन जारी रखें","हर खेल में दिन में 10 बार","हर दिन बिजली +100 · जेली +20","बिना विज्ञापन तुरंत पाएँ"],"pl":["Kontynuuj bez reklam","10 razy dziennie w każdej grze","Codziennie błyskawice +100 · żelki +20","Odbierz bez reklam"],"nl":["Doorgaan zonder advertenties","10 keer per dag in elk spel","Elke dag flitsen +100 · geleitjes +20","Zonder advertenties ophalen"],"uk":["Продовжуйте без реклами","10 разів на день у кожній грі","Щодня блискавки +100 · желе +20","Без реклами"],"sv":["Fortsätt utan reklam","10 gånger om dagen i varje spel","Varje dag blixtar +100 · gelé +20","Hämta utan reklam"],"cs":["Pokračuj bez reklam","10× denně v každé hře","Denně blesky +100 · želé +20","Vyzvedni bez reklam"],"ro":["Continuă fără reclame","De 10 ori pe zi în fiecare joc","Zilnic fulgere +100 · jeleuri +20","Primești fără reclame"],"el":["Συνέχεια χωρίς διαφημίσεις","10 φορές τη μέρα σε κάθε παιχνίδι","Κάθε μέρα αστραπές +100 · ζελεδάκια +20","Χωρίς διαφημίσεις"],"hu":["Folytatás reklám nélkül","Játékonként napi 10 alkalom","Naponta villám +100 · zselé +20","Reklám nélkül átvehető"],"bn":["বিজ্ঞাপন ছাড়াই চালিয়ে যাও","প্রতি খেলায় দিনে ১০ বার","প্রতিদিন বিদ্যুৎ +100 · জেলি +20","বিজ্ঞাপন ছাড়াই নাও"],"ar":["تابع بلا إعلانات","10 مرات يوميًا في كل لعبة","كل يوم: برق +100 · جيلي +20","استلم بلا إعلانات"],"he":["להמשיך בלי פרסומות","10 פעמים ביום בכל משחק","כל יום ברקים +100 · ג׳לי +20","מקבלים בלי פרסומות"],"da":["Fortsæt uden reklamer","10 gange om dagen i hvert spil","Hver dag lyn +100 · gelé +20","Hent uden reklamer"],"fi":["Jatka ilman mainoksia","10 kertaa päivässä joka pelissä","Joka päivä salamat +100 · hyytelöt +20","Nouda ilman mainoksia"],"nb":["Fortsett uten reklame","10 ganger om dagen i hvert spill","Hver dag lyn +100 · gelé +20","Hent uten reklame"],"fa":["ادامه بدون تبلیغ","هر بازی روزی ۱۰ بار","هر روز صاعقه +100 · ژله +20","بدون تبلیغ بگیر"],"ur":["بغیر اشتہار جاری رکھو","ہر کھیل میں دن میں 10 بار","روزانہ بجلی +100 · جیلی +20","بغیر اشتہار لے لو"],"ta":["விளம்பரமின்றி தொடர்","ஒவ்வொரு விளையாட்டிலும் தினம் 10 முறை","தினமும் மின்னல் +100 · ஜெல்லி +20","விளம்பரமின்றி பெறலாம்"],"te":["ప్రకటనలు లేకుండా కొనసాగించు","ప్రతి ఆటలో రోజుకు 10 సార్లు","రోజూ మెరుపులు +100 · జెల్లీ +20","ప్రకటనలు లేకుండా తీసుకో"],"mr":["जाहिरातीशिवाय सुरू ठेवा","प्रत्येक खेळात दिवसाला 10 वेळा","रोज वीज +100 · जेली +20","जाहिरातीशिवाय मिळवा"],"sk":["Pokračuj bez reklám","10× denne v každej hre","Denne blesky +100 · želé +20","Vyzdvihni bez reklám"],"hr":["Nastavi bez oglasa","10 puta dnevno u svakoj igri","Svaki dan munje +100 · želei +20","Preuzmi bez oglasa"],"ca":["Continua sense anuncis","10 vegades al dia a cada joc","Cada dia: llamps +100 · gelatines +20","Recull sense anuncis"]},K=["광고 없이 이어하기", "게임마다 하루 10번", "매일 번개 +100 · 젤리 +20", "광고 없이 바로 받아요"],S=window.SLIME_STRINGS;if(S)for(const l in P)if(S[l])K.forEach((k,i)=>{if(!S[l][k])S[l][k]=P[l][i]})}
 {const P={"en":["Unlimited bolts","Bolts never run out in Slime Lab","Daily jelly +20"],"ja":["いなずま無制限","スライム研究所でいなずまが減らないよ","毎日ゼリー+20"],"zh-Hans":["闪电无限","在史莱姆研究所闪电不会减少","每天果冻+20"],"zh-Hant":["閃電無限","在史萊姆研究所閃電不會減少","每天果凍+20"],"es":["Rayos ilimitados","En el Laboratorio Slime los rayos no se gastan","Cada día: gelatinas +20"],"fr":["Éclairs illimités","Au Labo Slime, les éclairs ne baissent plus","Chaque jour : gelées +20"],"de":["Unbegrenzt Blitze","Im Slime-Labor gehen die Blitze nie aus","Täglich Gelees +20"],"pt":["Raios ilimitados","No Laboratório Slime os raios não acabam","Todo dia: gelatinas +20"],"id":["Petir tanpa batas","Di Lab Slime petir tidak berkurang","Tiap hari jeli +20"],"vi":["Tia sét không giới hạn","Ở Phòng thí nghiệm Slime, tia sét không bị trừ","Mỗi ngày thạch +20"],"fil":["Walang limit na kidlat","Hindi nauubos ang kidlat sa Slime Lab","Araw-araw jelly +20"],"th":["สายฟ้าไม่จำกัด","ในห้องแล็บสไลม์ สายฟ้าไม่ลดลง","ทุกวัน เยลลี่ +20"],"ru":["Безлимитные молнии","В Лаборатории слаймов молнии не тратятся","Каждый день желе +20"],"tr":["Sınırsız şimşek","Slime Laboratuvarı'nda şimşek azalmaz","Her gün jöle +20"],"it":["Fulmini illimitati","Nel Laboratorio Slime i fulmini non finiscono","Ogni giorno gelatine +20"],"ms":["Kilat tanpa had","Di Makmal Slime kilat tidak berkurang","Setiap hari jeli +20"],"hi":["असीमित बिजली","स्लाइम लैब में बिजली कम नहीं होती","हर दिन जेली +20"],"pl":["Błyskawice bez limitu","W Laboratorium Slime błyskawice się nie kończą","Codziennie żelki +20"],"nl":["Onbeperkt flitsen","In het Slijmlab raken je flitsen nooit op","Elke dag geleitjes +20"],"uk":["Безлімітні блискавки","У Лабораторії слаймів блискавки не витрачаються","Щодня желе +20"],"sv":["Obegränsat med blixtar","I Slimelabbet tar blixtarna aldrig slut","Varje dag gelé +20"],"cs":["Neomezené blesky","Ve Slizové laboratoři blesky neubývají","Denně želé +20"],"ro":["Fulgere nelimitate","În Laboratorul Slime fulgerele nu se termină","Zilnic jeleuri +20"],"el":["Απεριόριστες αστραπές","Στο Εργαστήριο Slime οι αστραπές δεν τελειώνουν","Κάθε μέρα ζελεδάκια +20"],"hu":["Korlátlan villám","A Slime Laborban nem fogy a villám","Naponta zselé +20"],"bn":["সীমাহীন বিদ্যুৎ","স্লাইম ল্যাবে বিদ্যুৎ কমে না","প্রতিদিন জেলি +20"],"ar":["برق بلا حدود","في مختبر السلايم لا ينقص البرق","كل يوم: جيلي +20"],"he":["ברקים ללא הגבלה","במעבדת הסליים הברקים לא נגמרים","כל יום ג׳לי +20"],"da":["Ubegrænset lyn","I Slimlaboratoriet slipper lynene aldrig op","Hver dag gelé +20"],"fi":["Rajattomasti salamoita","Limalaboratoriossa salamat eivät lopu","Joka päivä hyytelöt +20"],"nb":["Ubegrenset med lyn","I Slimlaben går du aldri tom for lyn","Hver dag gelé +20"],"fa":["صاعقه نامحدود","در آزمایشگاه اسلایم صاعقه کم نمی‌شود","هر روز ژله +20"],"ur":["لامحدود بجلی","سلائم لیب میں بجلی کم نہیں ہوتی","روزانہ جیلی +20"],"ta":["வரம்பற்ற மின்னல்","ஸ்லைம் ஆய்வகத்தில் மின்னல் குறையாது","தினமும் ஜெல்லி +20"],"te":["అపరిమిత మెరుపులు","స్లైమ్ ల్యాబ్‌లో మెరుపులు తగ్గవు","రోజూ జెల్లీ +20"],"mr":["अमर्याद वीज","स्लाइम लॅबमध्ये वीज कमी होत नाही","रोज जेली +20"],"sk":["Neobmedzené blesky","V Slizovom laboratóriu blesky neubúdajú","Denne želé +20"],"hr":["Neograničene munje","U Slime laboratoriju munje se ne troše","Svaki dan želei +20"],"ca":["Llamps il·limitats","Al Laboratori Slime els llamps no s'acaben","Cada dia: gelatines +20"]},K=["번개 무제한","슬라임 연구소에서 번개가 줄지 않아요","매일 젤리 +20"],S=window.SLIME_STRINGS;if(S)for(const l in P)if(S[l])K.forEach((k,i)=>{if(!S[l][k])S[l][k]=P[l][i]})} /* 11/26 프리미엄 번개 무제한 문구(12/09부터 '번개 무제한' 두 줄은 화면에 없음 — '매일 젤리 +20'은 계속 씀) */
 /* 12/09 사용자 '하루 300개로': 번개 무제한 → 매일 번개 +300 문구(39개 언어) */
 {const P={"en":["Daily bolts +300","Get them when you open Slime Lab"],"ja":["毎日いなずま+300","スライム研究所を開くと受け取れるよ"],"zh-Hans":["每天闪电+300","打开史莱姆研究所就能领取"],"zh-Hant":["每天閃電+300","打開史萊姆研究所就能領取"],"es":["Cada día: rayos +300","Recíbelos al abrir el Laboratorio Slime"],"fr":["Chaque jour : éclairs +300","Dès que tu ouvres le Labo Slime"],"de":["Täglich Blitze +300","Im Slime-Labor sofort abholen"],"pt":["Todo dia: raios +300","Receba ao abrir o Laboratório Slime"],"id":["Tiap hari petir +300","Langsung didapat di Lab Slime"],"vi":["Mỗi ngày tia sét +300","Nhận tại Phòng thí nghiệm Slime"],"fil":["Araw-araw kidlat +300","Makukuha agad pagbukas ng Slime Lab"],"th":["ทุกวัน สายฟ้า +300","รับทันทีเมื่อเปิดห้องแล็บสไลม์"],"ru":["Каждый день молнии +300","Сразу в Лаборатории слаймов"],"tr":["Her gün şimşek +300","Slime Laboratuvarı'nı açınca hemen al"],"it":["Ogni giorno fulmini +300","Ritirali appena apri il Laboratorio Slime"],"ms":["Setiap hari kilat +300","Terus dapat apabila buka Makmal Slime"],"hi":["हर दिन बिजली +300","स्लाइम लैब खोलते ही पाएँ"],"pl":["Codziennie błyskawice +300","Odbierz w Laboratorium Slime"],"nl":["Elke dag flitsen +300","Meteen ophalen in het Slijmlab"],"uk":["Щодня блискавки +300","Одразу в Лабораторії слаймів"],"sv":["Varje dag blixtar +300","Hämta direkt i Slimelabbet"],"cs":["Denně blesky +300","Vyzvedni hned ve Slizové laboratoři"],"ro":["Zilnic fulgere +300","Le primești în Laboratorul Slime"],"el":["Κάθε μέρα αστραπές +300","Τις παίρνεις στο Εργαστήριο Slime"],"hu":["Naponta villám +300","Azonnal megkapod a Slime Laborban"],"bn":["প্রতিদিন বিদ্যুৎ +300","স্লাইম ল্যাব খুললেই পাবে"],"ar":["كل يوم: برق +300","استلمه فور فتح مختبر السلايم"],"he":["כל יום ברקים +300","מקבלים מיד כשפותחים את מעבדת הסליים"],"da":["Hver dag lyn +300","Hent dem i Slimlaboratoriet"],"fi":["Joka päivä salamat +300","Nouda heti Limalaboratoriosta"],"nb":["Hver dag lyn +300","Hent dem straks i Slimlaben"],"fa":["هر روز صاعقه +300","با باز کردن آزمایشگاه اسلایم فوراً بگیر"],"ur":["روزانہ بجلی +300","سلائم لیب کھولتے ہی لے لو"],"ta":["தினமும் மின்னல் +300","ஸ்லைம் ஆய்வகத்தில் உடனே பெறலாம்"],"te":["రోజూ మెరుపులు +300","స్లైమ్ ల్యాబ్ తెరవగానే తీసుకో"],"mr":["रोज वीज +300","स्लाइम लॅब उघडताच मिळवा"],"sk":["Denne blesky +300","Vyzdvihni hneď v Slizovom laboratóriu"],"hr":["Svaki dan munje +300","Preuzmi čim otvoriš Slime laboratorij"],"ca":["Cada dia: llamps +300","Recull-los en obrir el Laboratori Slime"]},K=["매일 번개 +300", "슬라임 연구소를 열면 바로 받아요"],S=window.SLIME_STRINGS;if(S)for(const l in P)if(S[l])K.forEach((k,i)=>{if(!S[l][k])S[l][k]=P[l][i]})}
 {const P={"en":["No limit, keep going"],"ja":["回数制限なしでつづけられるよ"],"zh-Hans":["次数不限，随时继续"],"zh-Hant":["次數不限，隨時繼續"],"es":["Sin límite, sigue jugando"],"fr":["Sans limite, continue autant que tu veux"],"de":["Ohne Limit, so oft du willst"],"pt":["Sem limite, continue quantas vezes quiser"],"id":["Tanpa batas, lanjut terus"],"vi":["Không giới hạn số lần"],"fil":["Walang limitasyon, tuloy-tuloy lang"],"th":["ไม่จำกัดจำนวนครั้ง"],"ru":["Сколько угодно раз"],"tr":["Sınırsız, istediğin kadar devam et"],"it":["Senza limiti, continua quanto vuoi"],"ms":["Tanpa had, sambung terus"],"hi":["कोई सीमा नहीं, जितनी बार चाहें"],"pl":["Bez limitu, ile tylko chcesz"],"nl":["Zonder limiet, zo vaak je wilt"],"uk":["Скільки завгодно разів"],"sv":["Utan gräns, så många gånger du vill"],"cs":["Bez omezení, kolikrát chceš"],"ro":["Fără limită, de câte ori vrei"],"el":["Χωρίς όριο, όσες φορές θέλεις"],"hu":["Korlátlanul, ahányszor csak akarod"],"bn":["কোনো সীমা নেই, যতবার খুশি"],"ar":["بلا حدود، كلما أردت"],"he":["בלי הגבלה, כמה פעמים שרוצים"],"da":["Uden grænse, så mange gange du vil"],"fi":["Rajattomasti, niin monta kertaa kuin haluat"],"nb":["Uten grense, så mange ganger du vil"],"fa":["بدون محدودیت، هر چند بار که بخواهی"],"ur":["کوئی حد نہیں، جتنی بار چاہو"],"ta":["வரம்பின்றி, எத்தனை முறை வேண்டுமானாலும்"],"te":["పరిమితి లేదు, ఎన్నిసార్లైనా"],"mr":["मर्यादा नाही, कितीही वेळा"],"sk":["Bez obmedzenia, koľkokrát chceš"],"hr":["Bez ograničenja, koliko god želiš"],"ca":["Sense límit, tantes vegades com vulguis"]},K=["횟수 제한 없이 계속해요"],S=window.SLIME_STRINGS;if(S)for(const l in P)if(S[l])K.forEach((k,i)=>{if(!S[l][k])S[l][k]=P[l][i]})} /* 12/09 광고 없애기 산 사람 이어하기 무제한 문구(39개 언어) */
 // 한국어 폰: 잠금·프리미엄 창의 영어 도트 글자를 한글 도트로(pixel-ui.js의 px-kr과 같아요). 홈의 PREMIUM 버튼은 주인이 정할 때까지 그대로예요
 const KR=window.I18N?.lang==='ko';
 function dotLabel(el,en,ko){if(KR){el.setAttribute('aria-label',ko);el.innerHTML='<span class="px-kr">'+ko+'</span>'}else window.PixelLabel?.(el,en)}

 // ── Settings ─────────────────────────────────────────────────────────────────────────────────
 // Real SLIME LAB ad units (AdMob app ca-app-pub-3846219115432773~5770934449).
 // Development builds (Capacitor DEBUG) ask AdMob for test ads so our own taps never count as real
 // traffic; App Store builds show real ads.
 const TESTING=!!cap?.DEBUG;
 const NO_INTERSTITIAL=false; // 11/19 '저장할 때 갑자기 뜨는 광고' 없앰 → 12/06 사용자 '안 짜증 나게 골고루': 놀이 중·저장 직후엔 절대 X, 내가 장난감을 닫거나 홈으로 나갈 때만(아래 '쉬는 자리 광고')
 // AdMob ad units belong to one app, so iPhone and Android each have their own set.
 const IOS_UNITS={banner:'ca-app-pub-3846219115432773/6365830814',interstitial:'ca-app-pub-3846219115432773/7215129625',rewarded:'ca-app-pub-3846219115432773/3116850949'};
 const ANDROID_UNITS={banner:'ca-app-pub-3846219115432773/2784075733',interstitial:'ca-app-pub-3846219115432773/2962255892',rewarded:'ca-app-pub-3846219115432773/8023010880'}; // 안드로이드 AdMob 앱 ca-app-pub-3846219115432773~9200361184
 const ANDROID=cap?.getPlatform?.()==='android';
 const AD_UNITS=ANDROID?ANDROID_UNITS:IOS_UNITS;
 const BANNER_SCREENS=['home']; // 12/08 사용자 '여기(홈 맨 아래 빈자리)에만 광고': 홈 화면이 그대로 보일 때만 맨 아래 배너. 장난감·게임·목록·창이 덮으면 숨겨요 (예전엔 화면을 가려서 뺐었어요)
 const CHARM_ADS_EVERY=5,SAVE_ADS_EVERY=3;        // full-screen ad on every 5th charm add / 3rd save…
 const WAX_ADS_EVERY=10,WAX_AD_GAP_MS=30000;       // …and on every 10th wax coat (Wax Ball + Squishy together, counted across launches)
 /* 12/14 사용자 '수익은 올리고 불편은 줄이게': 전면 광고 규칙 기본값. 서버 /config 의 ads.inter 로 앱 심사 없이 바꿔요(adCfg). 값이 이상하면 안전한 범위로 잘라요 */
 const INTER_DEFAULT={firstMs:180000 /* 켠 뒤 3분 없음 */,gapMs:180000 /* 최소 3분 간격(12/18 사용자 '플래시 게임처럼') */,dayMax:10 /* 하루 10번(12/23 사용자 '너의 추천대로', 서버와 같게) */,sessionMax:10 /* 한 번 켤 때 */,enter:true /* 게임 입장 광고 */,enterFree:1 /* 켤 때마다 첫 게임 입장은 무료 */,enterPerGameDay:1 /* 같은 게임 입장 광고는 하루 한 번 */,toyClose:true /* 장난감 닫을 때 */,toyMinMs:40000 /* 장난감은 40초 넘게 논 뒤만 */,saved:true /* 저장하고 화면 옮길 때 */,gameClose:true /* 게임 닫을 때(12/18 다시 켬) */,round:true /* 12/18 사용자 '플래시 게임처럼': 판 끝(다시 하기·다음 판) */,leave:false /* 12/20 사용자 '나갈 때는 광고 안 나오고': 장난감·게임을 닫거나 저장 뒤 화면을 옮길 때 광고 X. 서버의 toyClose·saved·gameClose가 켜져 있어도 이게 꺼져 있으면 안 떠요 */,againEvery:3 /* 12/22 사용자 '한 몇 번에 한 번쯤은': 다시 하기 3번에 한 번 */,again:true /* 12/22 사용자 '슬라임 다시 뭐 하기 그런 거도 광고 넣고 싶은데': 장난감·만들기의 다시 하기 */,makeDone:true /* 12/20 사용자 '슬라임 다 섞고 나서 만들어질 때 광고' */,mysteryRound:true /* 12/18 미스터리 슬라임 레버 당길 때(슬라임 나오기 전) */};
 const adCfg=()=>{const d=INTER_DEFAULT,c={...d};let r={};try{r=(JSON.parse(localStorage.getItem('slime-ad-remote')||'{}')||{}).inter||{}}catch(e){}
  const num=(k,lo,hi)=>{const v=+r[k];if(r[k]!=null&&isFinite(v))c[k]=Math.min(hi,Math.max(lo,v))};
  num('firstMs',0,3600000);num('gapMs',180000,3600000);num('dayMax',0,30);num('sessionMax',0,30);num('enterFree',0,10);num('enterPerGameDay',0,5);num('toyMinMs',0,600000);num('againEvery',1,20);
  for(const k of ['enter','toyClose','saved','gameClose','mysteryRound','round','leave','makeDone','again'])if(typeof r[k]==='boolean')c[k]=r[k];return c};
 window.slimeAdCfg=adCfg; // 12/13 1.3.9: 켠 뒤 5분 없음·5분 간격·하루 3번(다시 켜도 그대로)·게임 입장 광고 없앰 — // 12/06: 3분 간격·처음 2분은 없음·한 번 켤 때 4번까지·장난감은 40초 넘게 놀고 닫을 때만 // (11/14엔 4분·3분·2번이었어요)
 const FREE_CHARMS=new Set(['shell','pearl','star','glitter','starfish']);   // the five starter charms
 const FREE_PACKS=new Set(['보석 패키지','캔디 패키지','핑크 우주볼 패키지','따끔한 별·나비']); // 패키지 3개는 광고 없이 바로 (왁뿌볼 ball.html과 같게)
 const SHELF_FREE=12,SHELF_PREMIUM=50;
 const MONTHLY_ONLY=false; // true면 구매 창에 한 달 요금제만 보여요(사용자 결정 대기)

 // ── Premium state ────────────────────────────────────────────────────────────────────────────
 let premium=OFFLINE_FREE;if(!OFFLINE_FREE)try{premium=localStorage.getItem('slime-premium')==='1'}catch(e){}
 // 광고로 연 것은 계속 열려 있어요(사용자 11/19: 예전엔 앱을 다시 켜면 다시 잠겼어요). localStorage에 두고, 예전 sessionStorage 기록도 합쳐요.
 // 왁뿌볼(ball.html)도 같은 키를 읽고 써서, 여기서 연 패키지는 거기서도 열려 있어요.
 const UNLOCK_KEY='slime-unlocked-session';
 const unlocked=new Set((()=>{const rd=st=>{try{const v=JSON.parse(st.getItem(UNLOCK_KEY)||'[]');return Array.isArray(v)?v:[]}catch(e){return []}};return [...rd(localStorage),...rd(sessionStorage)]})());try{localStorage.setItem(UNLOCK_KEY,JSON.stringify([...unlocked]))}catch(e){}
 function unlockCharm(id){unlocked.add(id);try{localStorage.setItem(UNLOCK_KEY,JSON.stringify([...unlocked]))}catch(e){}markLocks()}
 const listeners=new Set();
 function setPremium(on){
  if(OFFLINE_FREE)return; // 안드로이드: 늘 전부 열림(저장된 'slime-premium' 값은 건드리지 않아요)
  on=!!on;try{localStorage.setItem('slime-premium',on?'1':'0')}catch(e){}
  if(on===premium)return;premium=on;adGeneration++;interstitialReady=false;rewardReady=false;listeners.forEach(f=>f(on));applyPremium();
 }
 window.SlimePremium={get active(){return premium},onChange:f=>{listeners.add(f);return ()=>listeners.delete(f)},open:()=>{if(!ANDROID_ADS)openSheet()},unlock:id=>unlockCharm(id),freePacks:FREE_PACKS,offline:OFFLINE_FREE,locks:ANDROID_ADS,packOpen:n=>OFFLINE_FREE||lockOff()||FREE_PACKS.has(n)||unlocked.has('pack:'+n),openPack:(n,o)=>{o=o||{};const t=document.createElement('div');t.className='pack-card';t.dataset.pack=n;const b=document.createElement('b');b.textContent=o.label||n;t.append(b);if(o.thumb){const i=document.createElement('img');i.src=o.thumb;i.alt='';t.prepend(i)}t.__done=o.done;openUnlock(t)}};/* 12/10 손님: 만들기(make.html)의 잠긴 패키지도 결제 창 대신 '광고 보고 열기' 창으로(결제는 그 창 안에서만) */ // packOpen: 새 만들기 화면(make.html)이 패키지가 열려 있는지 물어봐요 // unlock: 출석 선물(checkin.js)이 패키지를 오늘 하루 열 때 써요
 window.slimeShelfLimit=()=>premium?SHELF_PREMIUM:SHELF_FREE;

 function toast(msg){
  const el=$('.toast');if(!el)return;el.textContent=msg;el.classList.add('show');
  clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2200);
 }

 // ── Ads ──────────────────────────────────────────────────────────────────────────────────────
 let adGeneration=0,canRequestAds=false,entitlementKnown=!Store,entitlementRevision=0,entitlementPromise=null,adListeners=false;
 function initialEntitlement(){if(entitlementPromise)return entitlementPromise;const revision=entitlementRevision;return entitlementPromise=Store?Promise.race([Store.isPremium(),new Promise((_,no)=>setTimeout(()=>no('timeout'),9000))]).then(r=>{entitlementKnown=true;if(revision===entitlementRevision)setPremium(r.premium)}).catch(()=>{entitlementPromise=null;setTimeout(()=>{if(!entitlementKnown)initAds()},30000)}):Promise.resolve()} /* 12/6 검토: 스토어 대답이 실패·멈춤이면 30초 뒤 다시 물어요(그 실행 내내 광고가 없던 문제) */
 let sessionAds=0,adsReady=false,adsInit=null,bannerShown=false,interstitialReady=false,lastAd=-1e12; /* 처음 광고 시각은 adCfg().firstMs 로 따로 막아요 */
 let charmAdds=0,saves=0,personalAds=false; // personalAds: 추적·맞춤 광고에 동의했는지(아니면 비맞춤 광고)
 /* 유럽 등 동의가 필요한 곳: 나중에 광고 동의를 바꿀 수 있게 홈 아래에 '광고 개인정보 설정'을 보여 줘요(구글 UMP 요구) */
 function adPrivacyLink(){try{if(document.querySelector('.ad-privacy-link'))return;const home=document.querySelector('.native-home-scene');if(!home)return;const T=s=>window.I18N?.t?window.I18N.t(s):s;
  const b=document.createElement('button');b.type='button';b.className='app-privacy-link ad-privacy-link';b.style.cssText='left:auto;right:6px;transform:none;background:none;border:0';b.textContent=T('광고 개인정보 설정');
  b.onclick=async()=>{
   if(privacyOpen)return;
   privacyOpen=true;canRequestAds=false;adGeneration++;adsReady=false;interstitialReady=false;rewardReady=false;
   try{
    await adsInit;await bannerTask;
    bannerShown=false;document.body.classList.remove('has-banner');
    if(bannerMade){try{await AdMob.removeBanner();bannerMade=false}catch(e){await AdMob.hideBanner().catch(()=>{})}}
    await AdMob.showPrivacyOptionsForm();
   }catch(e){}finally{privacyOpen=false;await initAds()}
  };home.append(b);document.querySelectorAll('.ad-privacy-item').forEach(l=>l.style.display='')}catch(e){}}
 /* 12/14 시험용: 개발 빌드(TESTING)에서만 localStorage 'slime-ump-debug'='eea' 이면 유럽에 있는 것처럼 동의 창을 시험해요. 'reset'을 붙이면(eea,reset) 저장된 동의를 지우고 처음부터 */
 let privacyOpen=false,umpReset=false;async function umpOpts(){try{const v=TESTING?(localStorage.getItem('slime-ump-debug')||''):'';if(!v)return {};if(/reset/.test(v)&&!umpReset){umpReset=true;await AdMob.resetConsentInfo?.().catch(()=>{})}return /eea/.test(v)?{debugGeography:1}:{}}catch(e){return {}}}
 function euRegion(){try{const L=[...(navigator.languages||[]),navigator.language,Intl.DateTimeFormat().resolvedOptions().locale].filter(Boolean),R=new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(' '));const tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';return /^Europe\//.test(tz)||L.some(l=>{const m=/[-_]([A-Z]{2})\b/.exec(l);return m&&R.has(m[1])})}catch(e){return true}} /* 모르면 유럽으로 봐요(광고 안 함) */
 function initAds(){if(privacyOpen)return Promise.resolve();return adsInit||(adsInit=startAds().finally(()=>{adsInit=null}))} // 앱을 켜자마자 잠금을 눌러도 초기화는 한 번만, 끝나길 기다려요
 async function startAds(){
  await initialEntitlement();
  if(!entitlementKnown||!AdMob||off()||adsReady)return;
  const generation=adGeneration;
  if(!AD_UNITS.rewarded&&!TESTING)return; // Android before its own ad units exist: no ads at all
  try{
   // 일반 앱(어린이 앱 아님, 2026-11-08 결정): 어린이 표시를 끄고, 동의한 사람에게만 맞춤 광고를 보여요.
   // 1) 유럽 등 동의가 필요한 곳은 구글 동의 창(UMP) 2) 아이폰은 추적 허용 창(ATT). 허용 안 하면 비맞춤 광고(npa)로 그대로 나와요
   canRequestAds=false;let ci;
   try{ci=await AdMob.requestConsentInfo(await umpOpts());if(ci?.privacyOptionsRequirementStatus==='REQUIRED')adPrivacyLink();if(ci?.isConsentFormAvailable&&ci.status==='REQUIRED')ci=await AdMob.showConsentForm()}catch(e){/* SDK가 확인한 기존 동의만 써요 */}
   if(generation!==adGeneration||privacyOpen)return;
   let consentFailed=!ci;canRequestAds=ci?.canRequestAds===true;
   /* 동의 확인 자체가 실패하면(네트워크·설정 문제): 유럽·영국으로 보이지 않을 때만 비맞춤 광고로 계속해요(광고가 통째로 사라지지 않게). 유럽이면 끄고, 돌아올 때 다시 확인해요 */
   if(consentFailed&&!euRegion())canRequestAds=true;
   if(!canRequestAds||off()||generation!==adGeneration)return;
   let att='authorized';if(cap?.getPlatform?.()==='ios'){try{let t=await AdMob.trackingAuthorizationStatus();for(let k=0;k<40&&t&&t.status==='notDetermined';k++){await new Promise(r=>setTimeout(r,500));t=await AdMob.trackingAuthorizationStatus()}att=t&&t.status||'unknown'}catch(e){att='unknown'}}
   /* 추적 허용 창은 앱(AppDelegate)이 화면이 뜬 뒤 띄워요. 사용자가 답하기 전(notDetermined)이나 확인 실패면 광고 SDK를 아예 시작하지 않고, 앱에 다시 돌아올 때 또 확인해요 */
   if(att==='notDetermined'||att==='unknown')return;
   personalAds=!consentFailed&&att==='authorized';
   if(!canRequestAds||off()||generation!==adGeneration)return;
   await AdMob.initialize({maxAdContentRating:'General' /* 12/13 사용자: AdMob 콘솔 등급 G와 같게. 예전: 11/15 사용자: 아이들용 앱 아님 → 광고는 Teen 그대로, 대신 스토어 연령 등급을 12+로 맞춰요 */,tagForChildDirectedTreatment:false,tagForUnderAgeOfConsent:false,initializeForTesting:TESTING});
   if(!canRequestAds||off()||generation!==adGeneration)return;
   adsReady=true;
   if(!adListeners){adListeners=true;
   AdMob.addListener('bannerAdSizeChanged',info=>{
    const h=Math.round(info?.height||0);
    if(h>0&&!bannerShown){AdMob.hideBanner().catch(()=>{});return} /* 12/08 사용자 '안 겹치게': 배너를 숨긴 뒤에 광고가 늦게 도착하면 플러그인이 그제야 화면에 붙여요(홈에서 바로 섬·게임으로 가면 그 위에 떠 버림) → 도착한 순간 다시 숨겨요 */
    if(h>0)document.documentElement.style.setProperty('--ad-h',h+'px');
    document.body.classList.toggle('has-banner',h>0&&bannerShown);
   });
   AdMob.addListener('interstitialAdShowed',()=>interOut?.shown());
   AdMob.addListener('interstitialAdDismissed',()=>interOut?.finish(true));
   AdMob.addListener('interstitialAdFailedToShow',()=>interOut?.finish(false));
   AdMob.addListener('interstitialAdFailedToLoad',()=>{interstitialReady=false;retryInterstitial()});
   AdMob.addListener('onRewardedVideoAdReward',()=>rewardOut?.earned());
   AdMob.addListener('onRewardedVideoAdShowed',()=>rewardOut?.shown());
   AdMob.addListener('onRewardedVideoAdDismissed',()=>rewardOut?.closed(false));
   AdMob.addListener('onRewardedVideoAdFailedToShow',()=>rewardOut?.closed(true));
   AdMob.addListener('onRewardedVideoAdFailedToLoad',()=>{rewardReady=false});
   }
   prepareInterstitial();prepareReward();syncBanner();
  }catch(e){adsReady=false}
 }
 /* 11/19 사용자 '경쟁자가 많아 광고를 크게 풀자' → '24시간 체험으로': 보상형 광고를 한 번 끝까지 보면 잠긴 장난감·슬라임·파츠·패키지·게임이 24시간 동안 전부 열려요(slime-unlock-all = 끝나는 시각 ms). 광고로 고른 그 하나는 전처럼 계속 열림. 전면 광고는 끔. */
 let earnedAt=0; // 기존 잠금 호출자가 바로 이어서 소비하는 1회 권한
 const ALL_OPEN_MS=24*3600e3,allOpen=()=>{try{const u=+localStorage.getItem('slime-unlock-all')||0,n=Date.now();return n<u&&u-n<=ALL_OPEN_MS+6e4}catch(e){return false}}; /* 11/19 검토: 기기 시계를 되돌려도 24시간보다 길게 안 열려요 */
 window.slimeAllOpen=allOpen;window.slimeAllOpenUntil=()=>{try{return +localStorage.getItem('slime-unlock-all')||0}catch(e){return 0}};window.slimeSetAllOpen=()=>{if(!(earnedAt&&Date.now()-earnedAt<12e4))return false;earnedAt=0;try{localStorage.setItem('slime-unlock-all',String(Date.now()+ALL_OPEN_MS))}catch(e){}try{markLocks()}catch(e){}try{document.dispatchEvent(new Event('slimeallopen'))}catch(e){}return true};
 const winLeft=()=>{try{const t=+localStorage.getItem('slime-noads-until')-Date.now();return t>0&&t<=7*864e5+6e4?t:0}catch(e){return 0}}; /* 12/23 이번 주 대회 1~3등 선물: 며칠 동안 광고 없음(contest.js 가 끝나는 시각을 적어요) */
 const goldDay=()=>{try{return localStorage.getItem('slime-gold-day')===new Date().toDateString()||winLeft()>0}catch(e){return false}}; /* 금만두를 뽑은 날은 하루 종일 광고 없음 */
 const winOnly=()=>{try{return winLeft()>0&&!(premium&&!ANDROID_ADS)&&localStorage.getItem('slime-gold-day')!==new Date().toDateString()}catch(e){return false}}; /* 12/24 검토: 대회 선물 기간에도 본인이 누르는 '광고 보고 젤리' 같은 선물 광고는 볼 수 있게(저절로 뜨는 광고만 꺼요) */
 window.slimeGoldDay=goldDay;window.slimeNoAdsLeft=winLeft;window.slimeSetNoAds=until=>{try{localStorage.setItem('slime-noads-until',String(Math.max(until,+localStorage.getItem('slime-noads-until')||0)))}catch(e){return false}goldOn();return winLeft()>0};window.slimeSetGoldDay=()=>{try{localStorage.setItem('slime-gold-day',new Date().toDateString())}catch(e){}goldOn()};function goldOn(){goldWas=true;if(adsReady&&bannerShown){AdMob.removeBanner().catch(()=>{});bannerShown=false;bannerMade=false;document.body.classList.remove('has-banner')}try{markLocks()}catch(e){}};
 let goldWas=goldDay();document.addEventListener('visibilitychange',()=>{if(!document.hidden){try{markLocks()}catch(e){}}});let allWas=allOpen();const goldTick=()=>{const g=goldDay(),a=allOpen();if(a!==allWas){allWas=a;try{markLocks()}catch(e){}try{if(window.__toyGalOpen&&__toyGalOpen()&&window.openToys)openToys((document.querySelector('.tg-tabs button.on')||{}).dataset?.f||'all')}catch(e){}}if(g===goldWas)return;goldWas=g;try{markLocks()}catch(e){}try{if(window.__toyGalOpen&&__toyGalOpen()&&window.openToys)openToys((document.querySelector('.tg-tabs button.on')||{}).dataset?.f||'all')}catch(e){} /* 열린 장난감 목록의 자물쇠도 다시 그려요 */if(!g&&!premium){if(adsReady){prepareInterstitial();prepareReward();syncBanner()}else initAds()}}; /* 자정이 지나 금만두 날이 끝나면 잠금·광고를 되돌려요 */
 addEventListener('slimeatt',()=>{if(!adsReady&&!adOff()&&entitlementKnown)initAds()}); /* 추적 허용 창에 답하는 순간 광고를 준비해요(앱이 알려줘요) */
 setInterval(goldTick,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden){goldTick();if(!adsReady&&!adOff()&&entitlementKnown)setTimeout(()=>{if(!adsReady&&!document.hidden)initAds()},1500)}}); /* 동의 확인 실패·추적 창 미답이면 앱에 돌아올 때 다시 시도 */
 function lockOff(){return (premium&&!ANDROID_ADS)||goldDay()||allOpen()} // 11/21 키캡 누적 보상은 파츠·패키지 잠금(프리미엄 혜택)을 풀지 않아요 — 사용자 결정 전 // 프리미엄이면 잠금(광고 보고 열기)을 꺼요
 function adOff(){return (premium&&!ANDROID_ADS)||goldDay()} // 프리미엄이면 광고를 꺼요
 /* 12/13 서버 /config 의 ads 값(jelly.js가 받아 'slime-ad-remote'에 둬요)으로 광고 종류마다 앱 심사 없이 끄고 켜요. 값이 없거나 못 읽으면 켜짐 */
 const remoteOn=k=>{try{const v=JSON.parse(localStorage.getItem('slime-ad-remote')||'{}');return !v||v[k]!==false}catch(e){return true}};
 const DAY_KEY='slime-inter-day',kday=()=>new Date().toDateString();
 const dayAds=()=>{try{const v=JSON.parse(localStorage.getItem(DAY_KEY)||'{}');return v&&v.d===kday()?(+v.n||0):0}catch(e){return 0}};
 const dayAdd=d=>{try{localStorage.setItem(DAY_KEY,JSON.stringify({d:kday(),n:Math.max(0,dayAds()+d)}))}catch(e){}};
 /* 11/26 사용자 '프리미엄도 뭐 더 할 때 광고 봐도 되나': 프리미엄(또는 24시간 열림)이어도 본인이 버튼을 눌렀을 때만 보상형 광고를 봐요. 저절로 뜨는 전면·배너는 계속 adOff()로 막아요 */
 let voluntary=false;const off=()=>adOff()&&!voluntary;
 function adOptions(adId){return {adId,isTesting:TESTING,npa:!personalAds}}
 /* 12/09 점검: 못 받으면 리스너와 catch가 둘 다 '1분 뒤 다시'를 걸어서 요청이 1분마다 2배로 불었어요(AdMob이 막거나 무효 트래픽으로 볼 수 있어요)
    → 다시 받기 예약은 늘 하나만, 받는 중엔 또 받지 않아요(90초 넘게 답이 없으면 막힌 걸로 보고 풀어요) */
 let interLoading=null,interRetry=0;
 function retryInterstitial(){if(interRetry||!remoteOn('interstitial'))return;const g=adGeneration;interRetry=setTimeout(()=>{interRetry=0;if(g===adGeneration&&!interstitialReady)prepareInterstitial()},60000)}
 async function prepareInterstitial(){ if(dayAds()>=adCfg().dayMax||NO_INTERSTITIAL||!remoteOn('interstitial'))return;
  if(!adsReady||!canRequestAds||adOff())return;
  if(interLoading!==null&&performance.now()-interLoading<90000)return;
  const generation=adGeneration;interLoading=performance.now();
  try{await AdMob.prepareInterstitial(adOptions(AD_UNITS.interstitial));interstitialReady=!adOff()&&canRequestAds&&generation===adGeneration}catch(e){interstitialReady=false;retryInterstitial()} /* 12/6 검토: 실패해도 다시 받아요 */
  finally{interLoading=null}
  if(generation!==adGeneration&&!interstitialReady)prepareInterstitial(); /* 받는 사이 프리미엄·동의가 바뀌었으면 지금 상태로 한 번 더(광고 끔이면 위에서 바로 멈춰요) */
 }
 const REWARD_MAX_AGE_MS=55*60000; // 받아 둔 보상형 광고는 1시간이면 만료돼요(Google 문서). 그 전에 새로 받아요
 const ENTITLEMENT_WAIT_MS=4000,REWARD_SHOW_WAIT_MS=8000,REWARD_STUCK_MS=18e4; // 표시 신호가 8초 안에 안 오면 못 뜬 걸로, 닫힘 신호가 3분 안에 안 오면 끊긴 걸로 봐요
 let rewardReady=false,rewardAt=0,rewardLoad=null,rewardBusy=false,rewardOut=null,waitEl=null,waitGiveUp=null;
 // 받는 중에 또 부르면 새로 받지 않고 같은 걸 기다려요(새로 받으면 앞의 광고가 버려져요)
 function prepareReward(){
  if(!adsReady||!canRequestAds||off()||!remoteOn('rewarded'))return Promise.resolve(false);
  const generation=adGeneration;
  return rewardLoad||(rewardLoad=Promise.resolve().then(()=>{if(off()||!canRequestAds||generation!==adGeneration)return false;return AdMob.prepareRewardVideoAd(adOptions(AD_UNITS.rewarded)).then(()=>true)}).then(loaded=>{rewardReady=!!loaded&&!off()&&canRequestAds&&generation===adGeneration;rewardAt=Date.now();return rewardReady},()=>{rewardReady=false;return false}).finally(()=>{rewardLoad=null}));
 }
 // 광고를 기다리는 동안 앱 전체(위에 띄운 장난감까지)의 터치를 막는 판. 바로 뜨면 글자는 안 보이고, 오래 걸리면 6초 뒤 닫기가 나와요(모양은 premium.css)
 // mode: 'wait' 받는 중 / 'toss' 토스 광고(닫기 없음, 토스가 8초면 알아서 끝내요) / 'hold' 광고가 막 뜨는 중(글자 없이 막기만)
 function adWait(mode){
  if(!mode){waitEl?.remove();waitEl=null;return}
  if(!waitEl){
   const T=s=>window.I18N?.t?window.I18N.t(s):s;
   waitEl=document.createElement('div');waitEl.className='ad-wait';waitEl.setAttribute('role','status');
   waitEl.innerHTML='<div class="ad-wait-card"><span class="ad-wait-dots" aria-hidden="true"><i></i><i></i><i></i></span><p></p><div class="ad-wait-late"><button type="button"></button></div></div>';
   waitEl.querySelector('p').textContent=T('광고를 불러오는 중이에요');
   const b=waitEl.querySelector('button');b.textContent=T('닫기');b.onclick=()=>waitGiveUp?.('skip');
   document.body.append(waitEl);
  }
  waitEl.dataset.mode=mode;
 }
 function showReward(onShow){if(off()||!canRequestAds||!rewardReady)return Promise.resolve('open');return new Promise(res=>{
  let got=false,noShow=0,stuck=0,seen=false;
  const fin=v=>{if(rewardOut!==attempt)return;rewardOut=null;if(seen)lastAd=performance.now(); /* 12/6 검토: 보상형 광고를 본 직후엔 전면 광고 간격(3분)을 새로 시작 */clearTimeout(noShow);clearTimeout(stuck);adState(false);rewardReady=false;if(!adOff())prepareReward();res(v)}; /* 11/26 검토: 프리미엄은 다음 광고를 미리 받지 않아요 */ // 한 번 쓴 광고는 다시 못 띄워서 다음 걸 받아 둬요
  const attempt=rewardOut={earned:()=>{got=true},shown:()=>{seen=true;clearTimeout(noShow);adWait(false)},closed:failed=>{fin(got?'earned':failed?'open':'skip')}};
  rewardReady=false;onShow?.();adWait('hold');adState(true);
  noShow=setTimeout(()=>fin('open'),REWARD_SHOW_WAIT_MS);stuck=setTimeout(()=>{fin(got?'earned':'skip')},REWARD_STUCK_MS);
  if(off()||!canRequestAds){fin('open');return}try{AdMob.showRewardVideoAd().catch(()=>fin('open'))}catch(e){fin('open')}
 })}
 // 보상형 광고는 이 함수 하나로 봐요(갤러리·왁뿌볼·말랑이·파츠 잠금, 앱 위 창은 window.parent.slimeRewardAd로). 받아 둔 광고가 먼저고, 없으면 '불러오는 중'을 띄우고 받아요
 // 결과: 'open' 끝까지 봤거나 광고를 못 띄움(막지 않고 열어 줘요) / 'skip' 끝까지 안 봄·기다리다 닫음 / 'busy' 이미 다른 광고가 진행 중(두 번째 잠금은 안 열려요)
 window.slimeAdPass={get count(){return 0},add(n){return window.SlimeJelly?.add(n)}};
 async function rewardAd(onShow){
  if(rewardBusy||interOut)return 'busy';
  earnedAt=0;
  if(!entitlementKnown){ // 스토어 대답이 안 오면 4초만 기다려요(그다음은 대답을 못 받았을 때와 똑같이)
   rewardBusy=true;adWait('wait');
   try{await Promise.race([initialEntitlement(),new Promise(r=>setTimeout(r,ENTITLEMENT_WAIT_MS))])}finally{adWait(false);rewardBusy=false}
  }
  if(off()||!entitlementKnown)return 'open';
  if(rewardBusy||interOut)return 'busy';
  rewardBusy=true;
  try{
   if(window.SLIME_REWARD){adWait('toss');adState(true);try{const v=await window.SLIME_REWARD();return v==='open'?'earned':v==='unavailable'?'open':v}catch(e){return 'open'}finally{adState(false)}} // 토스 미니앱: 토스 보상형 광고(toss-bridge.js)
   if(off()||!AdMob||!remoteOn('rewarded')||(!AD_UNITS.rewarded&&!TESTING))return 'open'; /* 12/13 서버에서 보상형을 끄면 광고 없는 곳처럼(고른 하나만 열림) */ /* 11/19 검토: 24시간 열림은 잠금만 풀고, 만두 다시 뽑기·이어하기 같은 보상 자리는 광고 그대로 */ // 웹 미리보기·안드로이드 등 광고가 없는 곳
   adWait('wait');
   const give=new Promise(r=>{waitGiveUp=r}); // 준비(동의·추적 확인)하는 동안에도 '닫기'가 되게
   if(await Promise.race([initAds(),give])==='skip')return 'skip';
   if(off()||!canRequestAds||!adsReady)return 'open';
   const generation=adGeneration;
   if(rewardReady&&Date.now()-rewardAt>REWARD_MAX_AGE_MS)rewardReady=false;
   if(!rewardReady){const got=await Promise.race([prepareReward(),give]);if(off()||generation!==adGeneration)return 'open';if(got==='skip')return 'skip';if(!got)return 'open'}
   if(off()||!canRequestAds||generation!==adGeneration||!remoteOn('rewarded'))return 'open';
   waitGiveUp=null;
   return await showReward(onShow);
  }finally{waitGiveUp=null;adWait(false);rewardBusy=false}
 }
 async function unlockAd(onShow){
  const r=await rewardAd(onShow);
  if(r==='earned'){earnedAt=Date.now();return 'open'}
  return r;
 }
 window.slimeRewardAd=()=>unlockAd();
 /* 11/26 스스로 보는 광고(번개·젤리 받기): 정말 끝까지 봤을 때만 'open'. 광고를 못 띄웠으면 'none'(선물 없음). 프리미엄이면 광고 없이 받아요 */
 window.slimeGiftAd=async(earnedOnly=false)=>{if(winOnly())return window.slimeVoluntaryAd();const r=await rewardAd();return r==='earned'?'open':r==='open'&&(earnedOnly||!premium||ANDROID_ADS)?'none':r};
 window.slimeVoluntaryAd=async()=>{if(voluntary)return 'busy';voluntary=true;try{const r=await rewardAd();return r==='earned'?'open':r==='open'?'none':r}finally{voluntary=false}}; /* 끝까지 봤을 때만 'open' */
 window.slimeAdToEnter=()=>!off()&&window.slimeVoluntaryAdsAvailable(); /* 12/24 대회 스페셜 게임: 광고 보고 들어가기가 필요한 사람인지(프리미엄·광고 없는 날·광고 없는 곳은 아님) */
 window.slimeVoluntaryAdsAvailable=()=>!!(window.SLIME_REWARD||(AdMob&&remoteOn('rewarded')&&(AD_UNITS.rewarded||TESTING)));
 window.slimeAdsAvailable=()=>!!((premium&&!ANDROID_ADS)||(winOnly()&&window.slimeVoluntaryAdsAvailable())||(!adOff()&&(window.SLIME_REWARD||(AdMob&&remoteOn('rewarded')&&(AD_UNITS.rewarded||TESTING)))));
 window.slimeRewardAdOnly=async()=>{const r=await rewardAd();return r==='earned'?'open':r}; // 11/22 머지 에너지: 젤리(광고 건너뛰기 쿠폰)를 쓰지 않고 진짜 광고만
 // 광고로 풀리면 처음 누른 동작(패키지 쏟기·파츠 넣기)을 이어서 해요. 그새 다른 화면으로 갔으면 안 해요
 const EN0={'광고를 한 번 보면 24시간 동안 모든 장난감·파츠가 열려요':'Watch one ad to unlock every toy and part for 24 hours','24시간 동안 모두 열었어요':'Everything is unlocked for 24 hours','광고를 끝까지 보면 파츠가 열려요':'Watch the whole ad to unlock this part'}; /* 11/19 검토: 번역표에 없는 언어(30개)는 한국어 대신 영어로 */
 window.slimeAdToast=m=>toast(T0(m)); /* 12/18 네일 골드 보석: 광고를 끝까지 안 봤을 때 같은 안내 */
const T0=s=>{const t=window.I18N?.t?window.I18N.t(s):s;const l=window.I18N?.lang;return t===s&&l&&l!=='ko'&&EN0[s]?EN0[s]:t};
 function resumeTap(tile){if(tile&&tile.__done){try{tile.__done()}catch(e){}return}if(tile?.isConnected&&tile.offsetParent&&!tile.classList.contains('premium-locked'))tile.click()}
 async function watchToUnlock(id,name,tile){
  closeUnlock();
  const r=await unlockAd(()=>{lastAd=performance.now()}); // 파츠 광고 바로 뒤에는 전면 광고가 안 나와요(다른 화면 광고는 전처럼 이 간격에 안 들어가요)
  if(r==='busy')return;
  if(r==='open'){unlockCharm(id);if(window.slimeSetAllOpen())toast(T0('24시간 동안 모두 열었어요'));resumeTap(tile)}else toast(T0('광고를 끝까지 보면 파츠가 열려요'));
 }
 function adState(on){document.body.classList.toggle('ad-showing',on);document.dispatchEvent(new Event('adstate'))}
 let interOut=null,interAt=-1e9; /* 12/10 손님: 마지막 전면 광고 시각(보여 줄 때·닫힐 때) — 바로 뒤 보상형 광고 전에 한 번 물어봐요 */
 const INTER_TIME_KEY='slime-inter-last';
 try{
  const at=Number(localStorage.getItem(INTER_TIME_KEY));
  if(Number.isFinite(at)&&at>0)lastAd=interAt=performance.now()-Math.max(0,Date.now()-at);
 }catch(e){}
 function rememberInterstitial(){try{localStorage.setItem(INTER_TIME_KEY,String(Date.now()))}catch(e){}}
 window.slimeInterAgo=()=>performance.now()-interAt;
 { const k='광고 보고 열까요?',R={"en": "Watch an ad to open it?", "ja": "広告を見て開けますか？", "zh-Hans": "看广告来打开吗？", "zh-Hant": "看廣告來打開嗎？", "es": "¿Ver un anuncio para abrirlo?", "fr": "Regarder une pub pour l’ouvrir ?", "de": "Werbung ansehen, um es zu öffnen?", "pt": "Ver um anúncio para abrir?", "id": "Tonton iklan untuk membukanya?", "vi": "Xem quảng cáo để mở nhé?", "fil": "Manood ng ad para mabuksan?", "th": "ดูโฆษณาเพื่อเปิดไหม?", "ru": "Посмотреть рекламу, чтобы открыть?", "tr": "Açmak için reklam izlensin mi?", "it": "Guardare una pubblicità per aprirlo?", "ms": "Tonton iklan untuk membukanya?", "hi": "खोलने के लिए विज्ञापन देखें?", "pl": "Obejrzeć reklamę, aby otworzyć?", "nl": "Een advertentie kijken om te openen?", "uk": "Переглянути рекламу, щоб відкрити?", "sv": "Titta på en annons för att öppna?", "cs": "Podívat se na reklamu a odemknout?", "ro": "Te uiți la o reclamă ca să deschizi?", "el": "Να δεις μια διαφήμιση για να ανοίξει;", "hu": "Megnézel egy reklámot a megnyitáshoz?", "bn": "খুলতে একটি বিজ্ঞাপন দেখবেন?", "ar": "هل تشاهد إعلانًا لفتحه؟", "he": "לצפות בפרסומת כדי לפתוח?", "da": "Se en reklame for at åbne?", "fi": "Katsotaanko mainos avataksesi?", "nb": "Se en reklame for å åpne?", "fa": "برای باز کردن یک تبلیغ ببینی؟", "ur": "کھولنے کے لیے اشتہار دیکھیں؟", "ta": "திறக்க விளம்பரம் பார்க்கலாமா?", "te": "తెరవడానికి ప్రకటన చూడాలా?", "mr": "उघडण्यासाठी जाहिरात पाहायची?", "sk": "Pozrieť si reklamu a odomknúť?", "hr": "Pogledati oglas za otvaranje?", "ca": "Veure un anunci per obrir-lo?"};const l=window.I18N?.lang,d=l&&window.SLIME_STRINGS?.[l];if(d&&R[l]&&!d[k])d[k]=R[l];else if(l&&l!=='ko'&&!R[l]&&window.SLIME_STRINGS?.en)window.SLIME_STRINGS.en[k]=window.SLIME_STRINGS.en[k]||R.en; }
 function maybeInterstitial(){if(!adDue())return;
  const prevAd=lastAd,prevInter=interAt,day=kday();
  interstitialReady=false;lastAd=interAt=performance.now();sessionAds++;dayAdd(1);
  return new Promise(resolve=>{
   let timer;
   const attempt=interOut={
    shown(){rememberInterstitial();clearTimeout(timer);timer=setTimeout(()=>attempt.finish(true),REWARD_STUCK_MS)},
    finish(displayed){
     if(interOut!==attempt)return;
     clearTimeout(timer);interOut=null;
     if(displayed){rememberInterstitial();lastAd=interAt=performance.now()}
     else{sessionAds--;if(kday()===day)dayAdd(-1);lastAd=prevAd;interAt=prevInter}
     adState(false);resolve(displayed);prepareInterstitial();
    }
   };
   timer=setTimeout(()=>attempt.finish(false),REWARD_SHOW_WAIT_MS);
   adState(true);
   try{if(adOff()||!canRequestAds){attempt.finish(false);return}AdMob.showInterstitial().catch(()=>attempt.finish(false))}
   catch(e){attempt.finish(false)}
  });
 }
 /* 홈이 맨 아래까지 그대로 보이는지: 장난감·게임(iframe)·게임 목록·창·시트가 맨 아래를 덮고 있으면 배너를 숨겨요(게임 위에 광고가 겹치면 잘못 누르기 쉬워요). 에어로 스킨은 그림 한 장이라 자리가 없어 빼요 */
 const homeClear=()=>{const b=document.body;if(!BANNER_SCREENS.includes(b.dataset.screen)||b.classList.contains('ball-open')||b.classList.contains('premium-open')||document.documentElement.classList.contains('skinaero')||window.__noHomeBanner)return false; /* __noHomeBanner: 작은 폰에서 배너까지 넣을 자리가 없을 때(homescreen.js fitHome) */
  try{const el=document.elementFromPoint(innerWidth/2,innerHeight-10);if(!el)return false;if(el===b||el===document.documentElement||el.closest('.hs,.native-home-scene'))return true;const g=el.closest('#toyGallery');return !!g&&g.dataset.gallery==='game'}catch(e){return false}}; /* 12/08 사용자 '홈+게임 목록': 게임 목록(게임 칸)도 맨 아래 배너 */
 let bannerMade=false,bannerTask=null;
 function syncBanner(){
  if(!adsReady||privacyOpen||bannerTask)return;
  bannerTask=updateBanner().finally(()=>{bannerTask=null});
 }
 async function updateBanner(){
  const want=canRequestAds&&!adOff()&&remoteOn('banner')&&!!AD_UNITS.banner&&homeClear();
  if(want===bannerShown)return;
  try{
   if(want){
    bannerShown=true;document.body.classList.add('has-banner');
    if(bannerMade)await AdMob.resumeBanner(); /* 숨겼던 배너를 다시 — 새로 받지 않아요 */
    else{await AdMob.showBanner({...adOptions(AD_UNITS.banner),adSize:'ADAPTIVE_BANNER',position:'BOTTOM_CENTER',margin:0});bannerMade=true}
   }else{
    bannerShown=false;document.body.classList.remove('has-banner');await AdMob.hideBanner();
   }
  }catch(e){bannerShown=false;document.body.classList.remove('has-banner')}
 }
 setInterval(()=>{if(!document.hidden)syncBanner()},700); /* 창이 뜨고 닫히는 건 body 속성만으론 다 알 수 없어서 가볍게 살펴요 */
 new MutationObserver(syncBanner).observe(document.body,{attributes:true,attributeFilter:['data-screen','class']});
 /* 파츠를 넣는 도중(놀이 중)에는 전면 광고를 띄우지 않아요(구글 광고 정책: 예상치 못한 전면 광고 금지). 저장을 마친 자연스러운 쉼에서만 */
 /* 12/06 쉬는 자리 광고: 저장한 바로 그 순간엔 안 띄우고, 저장한 뒤 그 화면을 떠날 때(홈·다른 화면으로 갈 때) 한 번 */
 let pendingBreak=false,lastScreen=document.body.dataset.screen,toyOpenAt=0;
 document.addEventListener('slimesaved',()=>{pendingBreak=true});
 const restNow=()=>!document.hidden&&!document.body.classList.contains('ball-open')&&
  !Array.from(document.querySelectorAll('[role="dialog"],dialog[open],.premium-sheet,.ko-confirm')).some(el=>el.getClientRects().length); /* 450ms 사이 새 장난감을 열었으면 취소 */
 new MutationObserver(()=>{const sc=document.body.dataset.screen;if(sc===lastScreen)return;lastScreen=sc;if(pendingBreak){pendingBreak=false;if(restNow()&&adCfg().leave&&adCfg().saved)setTimeout(()=>{if(restNow())maybeInterstitial()},450)}}).observe(document.body,{attributes:true,attributeFilter:['data-screen']});
 document.addEventListener('slimeframe',e=>{if(e.detail&&e.detail.open)toyOpenAt=performance.now()}); /* 12/6 검토: 열 때마다 새로 재요(갤러리·평가 창 시간이 섞이던 문제) */
 const adDue=()=>{const C=adCfg();
  if(!interstitialReady && !interOut && !interRetry && dayAds()<C.dayMax && sessionAds<C.sessionMax)prepareInterstitial();
  return !NO_INTERSTITIAL&&adsReady&&canRequestAds&&!adOff()&&remoteOn('interstitial')&&interstitialReady&&sessionAds<C.sessionMax&&dayAds()<C.dayMax&&performance.now()>=C.firstMs&&performance.now()-lastAd>=C.gapMs&&!rewardBusy&&!document.body.classList.contains('ad-showing')};
 window.slimeAdDue=why=>why==='make'&&adCfg().makeDone&&adDue(); /* 만들기 화면이 광고 차례인지 미리 물어봐요(차례일 때만 손 떼기를 기다려요) */
 /* 장난감·미니게임을 사용자가 닫았을 때(index.html closeBall) 또는 미니게임 안에서 '다음' 판으로 넘어갈 때. 짧게 열었다 닫으면 안 띄워요 */
 /* 돌려주는 값: 광고를 띄우기로 했으면 true(그때 챌린지 창은 다음 번으로) */
 window.slimeAdBreak=(why,waitForClose=false)=>{
  if(why==='mystery'||why==='make'||why==='next'||why==='retry'){
   if(!(why==='mystery'?adCfg().mysteryRound:why==='make'?adCfg().makeDone:adCfg().round))return false;
   const completion=maybeInterstitial();
   return waitForClose?(completion||false):!!completion;
  }
  if(why==='gameclose'||why==='toyclose'){
   const played=toyOpenAt?performance.now()-toyOpenAt:0;toyOpenAt=0;
   const cfg=adCfg();
   if(!cfg.leave||!(why==='gameclose'?cfg.gameClose:cfg.toyClose)||played<cfg.toyMinMs)return false;
  }
  if(!adDue())return false;
  setTimeout(()=>{if(restNow())maybeInterstitial()},450);return true;
 };
 /* 12/22 장난감·만들기의 '다시 하기'(슬라임 ↻·다시 만들기·봉지 다시 채우기 …): 연 지 40초(toyMinMs)가 넘었고 광고 차례일 때만 먼저 보여 주고, 닫으면 다시 시작해요.
    3번에 한 번(againEvery)만 나오고, 차례가 아니면 바로 다시 해요. 다른 전면 광고와 같은 규칙(켠 뒤 3분 없음·3분 간격·하루 30번·프리미엄 X). 서버 ads.inter.again=false 면 끔 */
 let againBusy=false,againN=0;try{againN=+localStorage.getItem('slime-again-n')||0}catch(e){}
 const againSave=()=>{try{localStorage.setItem('slime-again-n',againN)}catch(e){}};
 window.slimeAgain=go=>{if(againBusy)return;const run=()=>{try{go()}catch(e){}},C=adCfg();
  if(!C.again)return run();
  againN=Math.min(againN+1,99);againSave(); /* 몇 번째 다시 하기인지 세요(앱을 껐다 켜도 이어서). 차례인데 다른 규칙에 걸리면 그다음에 보여 줘요 */
  if(againN<C.againEvery||!toyOpenAt||performance.now()-toyOpenAt<C.toyMinMs)return run();
  const shown=maybeInterstitial();if(!shown)return run();
  againN=0;againSave();againBusy=true;const done=()=>{againBusy=false;run()};shown.then(done,done)};
 /* 12/08 사용자 '게임 입장할 때 한 번 정도는 광고 … 한 번 보면 그 게임은 하루 정도는 볼 수 있게': 게임(미니게임·네일·택배·미스터리)마다 들어갈 때 광고 한 번,
    본 게임은 24시간 동안 광고 없이 들어가요. 게임이 시작되기 전에 보여 주고 닫으면 게임이 열려요.
    다른 전면 광고와 같은 규칙(켠 뒤 2분 없음·3분 간격·한 번 켤 때 4번까지·프리미엄 X)을 그대로 따라요 — 규칙에 걸리면 그냥 들어가고, 다음에 들어갈 때 보여 줘요. 연구소·섬·장난감은 해당 없음 */
 /* 12/14 사용자 '게임 입장 광고는 살리되 불편 줄이게': 켤 때마다 첫 게임 입장은 무료(enterFree), 그다음 게임 입장 때 전면 광고 규칙(켠 뒤 3분·5분 간격·하루 5번)에 맞으면 한 번,
    같은 게임은 하루(날짜) 한 번까지(enterPerGameDay). 광고를 닫으면 게임이 열려요. 규칙에 걸리면 그냥 들어가요. 프리미엄·금만두 날 X. 서버 ads.inter.enter=false 면 끔 */
 const ENTER_KEY='slime-enter-ad2';let enterOpened=0;
 const enterSeen=()=>{try{const v=JSON.parse(localStorage.getItem(ENTER_KEY)||'{}');return v&&v.d===kday()&&v.g&&typeof v.g==='object'?v.g:{}}catch(e){return {}}};
 window.slimeEnterAd=game=>{game=String(game||'');if(!game)return null;const C=adCfg();enterOpened++;if(!C.enter||premium)return null;if(enterOpened<=C.enterFree)return null;
  if((+enterSeen()[game]||0)>=C.enterPerGameDay)return null;const completion=maybeInterstitial();if(!completion)return null;
  return completion.then(displayed=>{
   if(displayed)try{const g=enterSeen();g[game]=(+g[game]||0)+1;localStorage.setItem(ENTER_KEY,JSON.stringify({d:kday(),g}))}catch(e){}
  })};
 document.addEventListener('shelffull',()=>{if(!premium)openSheet()});
 // 왁스 씌우기(WAX 버튼) 10번마다 전면 광고 한 번. 왁뿌볼·스퀴시 화면(앱 위에 띄운 창)이 부모 창의 이 함수를 불러요.
 window.slimeWaxCoated=()=>{
  if(adOff())return;
  let n=0;try{n=(+localStorage.getItem('slime-wax-coats')||0)+1;localStorage.setItem('slime-wax-coats',n)}catch(e){n=0}
  /* 왁스를 씌우는 도중엔 전면 광고를 띄우지 않아요(놀이 중 갑작스러운 광고 금지). 횟수만 세 둬요 */
 };

 // ── Premium charms lock ──────────────────────────────────────────────────────────────────────
 // 광고로 연 패키지 안의 파츠는 하나씩 다시 열 필요 없어요
 const packOf=id=>(window.CRAFT_PACKS||[]).some(k=>(FREE_PACKS.has(k.name)||unlocked.has('pack:'+k.name))&&k.ids&&k.ids.includes(id));
 window.slimeMarkLocks=()=>{try{markLocks()}catch(e){}}; // 11/21 키캡 보상이 열리면 잠금 표시를 다시 그려요
 function markLocks(){
  document.querySelectorAll('#parts .part').forEach(p=>{
   const id=p.dataset.part,locked=!lockOff()&&!FREE_CHARMS.has(id)&&!unlocked.has(id)&&!packOf(id);
   p.classList.toggle('premium-locked',locked);
  });
  // 패키지 카드: 광고 한 번이면 그 패키지 전체가 열린다.
  document.querySelectorAll('.pack-card').forEach(card=>card.classList.toggle('premium-locked',!lockOff()&&!FREE_PACKS.has(card.dataset.pack)&&!unlocked.has('pack:'+card.dataset.pack)));
 }
 document.addEventListener('click',e=>{
  const p=e.target.closest?.('#parts .part.premium-locked, .pack-card.premium-locked');if(!p)return;
  e.preventDefault();e.stopImmediatePropagation();openUnlock(p);
 },true);

 // ── Unlock-one-charm dialog ──────────────────────────────────────────────────────────────────
 let unlockDlg;
 function openUnlock(tile){
  if(!unlockDlg){
   unlockDlg=document.createElement('div');unlockDlg.className='premium-sheet unlock-sheet';unlockDlg.hidden=true;
   unlockDlg.setAttribute('role','dialog');unlockDlg.setAttribute('aria-modal','true');unlockDlg.setAttribute('aria-label',KR?'잠금 풀기':'UNLOCK');
   unlockDlg.innerHTML='<div class="premium-card">'+
    '<div class="premium-bar"><span class="premium-gem" aria-hidden="true"></span><button type="button" class="premium-close" aria-label="닫기">×</button></div>'+
    '<h2 class="premium-title"></h2><div class="unlock-charm"></div><p class="unlock-name"></p>'+
    '<p class="premium-once">광고를 한 번 보면 24시간 동안 모든 장난감·파츠가 열려요</p>'+
    '<button type="button" class="premium-buy unlock-watch native-game-button"><span class="native-button-plinth" aria-hidden="true"></span><span class="native-button-face"><span class="native-button-label"></span></span></button>'+
    '<button type="button" class="premium-restore unlock-premium">광고 없애고 모든 파츠 열기</button></div>';
   document.body.append(unlockDlg);
   dotLabel(unlockDlg.querySelector('.premium-title'),'UNLOCK','잠금 풀기');
   dotLabel(unlockDlg.querySelector('.unlock-watch .native-button-label'),'WATCH AD','광고 보기');
   unlockDlg.querySelector('.unlock-watch').setAttribute('aria-label','광고 보고 열기');
   unlockDlg.querySelector('.premium-close').onclick=closeUnlock;
   unlockDlg.addEventListener('click',e=>{if(e.target===unlockDlg)closeUnlock()});
   unlockDlg.querySelector('.unlock-premium').onclick=()=>{closeUnlock();openSheet()};
  }
  const pack=tile.classList.contains('pack-card'),id=pack?'pack:'+tile.dataset.pack:tile.dataset.part,name=tile.querySelector('b')?.textContent||'';
  unlockDlg.querySelector('.premium-once').textContent=T0('광고를 한 번 보면 24시간 동안 모든 장난감·파츠가 열려요');
  const art=unlockDlg.querySelector('.unlock-charm');art.replaceChildren();
  const pic=tile.querySelector('img.catalog-icon,img,span:not(.count)');if(pic){const c=pic.cloneNode(true);c.removeAttribute('loading');art.append(c)}
  unlockDlg.querySelector('.unlock-name').textContent=name;
  unlockDlg.querySelector('.unlock-watch').onclick=()=>watchToUnlock(id,name,tile);
  unlockDlg.hidden=false;document.body.classList.add('premium-open');setTimeout(()=>unlockDlg.querySelector('.unlock-watch')?.focus(),0);
 }
 function closeUnlock(){if(unlockDlg&&!unlockDlg.hidden){unlockDlg.hidden=true;if(!sheet||sheet.hidden)document.body.classList.remove('premium-open')}}

 // ── Premium sheet ────────────────────────────────────────────────────────────────────────────
 let sheet;
 function buildSheet(){
  sheet=document.createElement('div');sheet.className='premium-sheet';sheet.hidden=true;
  sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','광고 없애기'); // 12/09 프리미엄 → 광고 없애기(이름만)
  sheet.innerHTML='<div class="premium-card">'+
   '<div class="premium-bar"><span class="premium-gem" aria-hidden="true"></span><button type="button" class="premium-close" aria-label="닫기">×</button></div>'+
   '<h2 class="premium-title"></h2>'+
   '<ul class="premium-perks">'+
    '<li class="premium-main"><b>광고 없이 놀아요</b><span>모든 광고가 사라져요</span></li>'+'<li class="premium-extra-head">덤으로</li>'+
    '<li><b>모든 파츠 바로 열기</b><span>광고 없이 모든 파츠와 패키지를 써요</span></li>'+
    '<li><b>광고 없이 이어하기</b><span>횟수 제한 없이 계속해요</span></li>'+ // 12/09 사용자 '광고 없이 이어하기 무제한'(예전: 게임마다 하루 10번)
    '<li><b>매일 번개 +300</b><span>슬라임 연구소를 열면 바로 받아요</span></li>'+ // 12/09 사용자 '하루 300개로'(예전: 번개 무제한)
    '<li><b>매일 젤리 +20</b><span>광고 없이 바로 받아요</span></li>'+
    '<li><b>보관함 50개</b><span>슬라임을 12개에서 50개까지 저장해요</span></li>'+
   '</ul>'+
   '<div class="premium-plans" role="radiogroup" aria-label="결제 방법">'+
    '<button type="button" class="premium-plan" role="radio" data-plan="monthly"><b>한 달</b><span class="premium-plan-price"></span><small>매달 자동 갱신 · 언제든 해지</small></button>'+
    '<button type="button" class="premium-plan" role="radio" data-plan="lifetime"><b>평생</b><span class="premium-plan-price"></span><small>한 번 사면 계속</small></button>'+
   '</div>'+
   '<p class="premium-once">한 번 구매하면 계속 사용할 수 있어요</p>'+
   '<button type="button" class="premium-buy native-game-button"><span class="native-button-plinth" aria-hidden="true"></span><span class="native-button-face"><span class="native-button-label"></span></span></button>'+
   '<p class="premium-price" aria-live="polite"></p>'+
   '<button type="button" class="premium-restore premium-retry" style="display:none">다시 시도</button>'+
   '<button type="button" class="premium-restore">구매 복원</button>'+
   (ANDROID /* 안드로이드는 Google Play 결제 안내와 안드로이드 방침 */
    ?'<p class="premium-legal">구독은 Google Play 계정으로 결제되고, 해지하기 전까지 자동으로 갱신돼요. Play 스토어 › 프로필 › 결제 및 정기 결제 › 정기 결제에서 해지할 수 있어요.<br>'+
     '<a href="https://play.google.com/store/account/subscriptions?package=com.clearslimelab.app" target="_blank" rel="noopener">정기 결제 관리·해지</a> · '+
     '<a href="https://play.google.com/about/play-terms/" target="_blank" rel="noopener">이용약관</a> · '+
     '<a href="https://yoonwork.github.io/slime-lab/privacy.html?p=android" target="_blank" rel="noopener">개인정보처리방침</a></p>'
    :'<p class="premium-legal">구독은 Apple ID로 결제되고, 기간이 끝나기 24시간 전까지 해지하지 않으면 자동으로 갱신돼요. 설정 › Apple ID › 구독에서 해지할 수 있어요.<br>'+
     '<a href="https://www.apple.com/legal/internet-services/itunes/dev/stdeula/" target="_blank" rel="noopener">이용약관</a> · '+
     '<a href="https://yoonwork.github.io/slime-lab/privacy.html?p=ios" target="_blank" rel="noopener">개인정보처리방침</a></p>')+
  '</div>';
  document.body.append(sheet);
  dotLabel(sheet.querySelector('.premium-title'),'REMOVE ADS','광고 없애기');sheet.querySelector('.premium-title').setAttribute('aria-label','광고 없애기'); // 12/09 한국어=한글 도트, 다른 말=영어 도트 REMOVE ADS, 화면 읽기는 번역된 이름
  dotLabel(sheet.querySelector('.premium-buy .native-button-label'),'BUY','구매하기');
  sheet.querySelector('.premium-buy').setAttribute('aria-label','광고 없애기 구매');
  sheet.querySelector('.premium-close').onclick=closeSheet;
  sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()});
  sheet.querySelector('.premium-buy').onclick=buy;
  sheet.querySelector('.premium-restore:not(.premium-retry)').onclick=restore;
  sheet.querySelector('.premium-retry').onclick=loadPrice;
  sheet.querySelectorAll('.premium-plan').forEach(b=>b.onclick=()=>{plan=b.dataset.plan;showPrice()});
 }
 // Plans: a monthly subscription and a one-time lifetime purchase. A store without getProducts (older Android build)
 // only sells the lifetime one, so the picker hides itself there.
 // 가격을 받기 전엔 BUY를 막아요: 상품 없이 사면 앱 쪽에서 평생 상품이 떠서, 잠시 뒤 '한 달' 화면과 어긋났어요
 const PRICE_WAIT_MS=15000;
 let plan='monthly',plans=null,priceFailed=false,priceLoading=false;
 function showPrice(){
  if(!sheet)return;
  const picker=sheet.querySelector('.premium-plans'),once=sheet.querySelector('.premium-once');
  if(plans&&!plans[plan])plan=plans.monthly?'monthly':'lifetime';
  const multi=!!(plans&&plans.monthly&&plans.lifetime);
  picker.hidden=!multi;once.hidden=!plans||multi||!plans.lifetime;
  sheet.querySelector('.premium-legal').hidden=!(plans&&plans.monthly);
  sheet.querySelector('.premium-buy').disabled=!plans;
  sheet.querySelector('.premium-retry').style.display=!plans&&priceFailed?'':'none';
  sheet.querySelectorAll('.premium-plan').forEach(b=>{const on=b.dataset.plan===plan;b.classList.toggle('selected',on);b.setAttribute('aria-checked',on);
   b.querySelector('.premium-plan-price').textContent=plans?.[b.dataset.plan]?.price||''});
  const cur=plans?.[plan];
  sheet.querySelector('.premium-price').textContent=cur?cur.price+(plan==='monthly'?' / 월':''):priceFailed?'가격을 불러오지 못했어요':'가격을 불러오는 중이에요';
 }
 async function loadPrice(){
  if(priceLoading)return;
  priceLoading=true;priceFailed=false;showPrice();
  try{
   if(!Store)throw new Error('no store');
   const late=new Promise((_,no)=>setTimeout(()=>no(new Error('timeout')),PRICE_WAIT_MS)),next={}; // 끊긴 망에서 답이 안 와도 다시 시도할 수 있게
   if(Store.getProducts){const r=await Promise.race([Store.getProducts(),late]);(r.products||[]).forEach(p=>{next[p.plan||'lifetime']=p})}
   else next.lifetime=await Promise.race([Store.getProduct(),late]);
   if(MONTHLY_ONLY&&next.monthly)delete next.lifetime; /* 11/26 사용자 '월별로만, 이미 구매한 사람들은 그냥 냅두고' → 곧이어 '평생 요금제도 할까???'라서 스위치로만 둠(지금은 꺼짐=한 달·평생 둘 다 팔아요). 켜면 평생은 새로 안 팔고, 이미 산 사람은 그대로 프리미엄 */
   if(next.monthly||next.lifetime)plans=next;else priceFailed=true; // 빈 목록도 실패예요
  }catch(e){priceFailed=true}
  priceLoading=false;showPrice();
 }
 function openSheet(){
  if(OFFLINE_FREE)return; // 안드로이드엔 프리미엄 창이 없어요
  if(premium){toast('이미 광고를 없앴어요');return}
  if(window.SLIME_TOSS||window.SLIME_WEB){toast('광고 없애기는 앱스토어 SLIME LAB 앱에서 살 수 있어요');return} // 토스·웹 버전엔 앱스토어 결제가 없어요
  if(!sheet)buildSheet();
  sheet.hidden=false;document.body.classList.add('premium-open');showPrice();loadPrice();
  sheet.querySelector(plans?'.premium-buy':'.premium-close').focus({preventScroll:true});
 }
 function closeSheet(){if(sheet){sheet.hidden=true;document.body.classList.remove('premium-open')}}
 let busy=false;
 async function buy(){
  if(busy)return;
  if(!Store){toast('스토어에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');return}
  const id=plans?.[plan]?.id;if(!id){loadPrice();return}
  busy=true;sheet.classList.add('busy');
  try{
   const r=await Store.purchase({id});
   if(r.premium){setPremium(true);closeSheet();toast('광고를 없앴어요')}
   else if(r.pending)toast('구매 승인을 기다리고 있어요');
   else if(r.cancelled)toast('구매를 취소했어요');
  }catch(e){toast('스토어에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.')}
  finally{busy=false;sheet.classList.remove('busy')}
 }
 async function restore(){
  if(busy)return;
  if(!Store){toast('스토어에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');return}
  busy=true;sheet.classList.add('busy');
  try{const r=await Store.restore();if(r.premium){setPremium(true);closeSheet();toast('광고를 없앴어요')}else toast(r.cancelled?'구매 복원을 취소했어요':'구매 내역이 없어요')} // 끊김·오류는 아래 catch로 와요(구매 내역 없음과 달라요)
  catch(e){toast('스토어에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.')}
  finally{busy=false;sheet.classList.remove('busy')}
 }
 document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;if(unlockDlg&&!unlockDlg.hidden)closeUnlock();else if(sheet&&!sheet.hidden)closeSheet()});

 // ── Home button ──────────────────────────────────────────────────────────────────────────────
 function addHomeButton(){
  const row=$('.native-home-buttons');if(!row||row.querySelector('.premium-home'))return;
  if(OFFLINE_FREE){row.classList.add('no-premium');row.closest('.native-home-scene')?.classList.add('no-premium-scene');return} // 안드로이드: PREMIUM 버튼 없음(버튼 4개 배치는 premium.css)
  const b=document.createElement('button');b.type='button';b.className='native-game-button premium-home';
  b.setAttribute('aria-label','PREMIUM — 프리미엄');
  b.innerHTML='<span class="native-button-plinth" aria-hidden="true"></span><span class="native-button-face"><span class="native-button-label"></span></span>';
  window.PixelLabel?.(b.querySelector('.native-button-label'),'PREMIUM');
  b.onclick=openSheet;row.append(b);
 }

 function applyPremium(){
  document.body.classList.toggle('is-premium',premium);markLocks();
  if(premium){closeSheet();closeUnlock();if(adsReady){AdMob.removeBanner().catch(()=>{});bannerShown=false;bannerMade=false;document.body.classList.remove('has-banner')}}
  else if(adsReady){prepareInterstitial();prepareReward();syncBanner()}else initAds();
 }

 async function start(){
  addHomeButton();
  if(Store){
   Store.addListener('premiumChanged',r=>{entitlementRevision++;entitlementKnown=true;setPremium(r.premium)});
  }
  await initialEntitlement();applyPremium();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
