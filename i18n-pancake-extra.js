/* 팬케이크 v3에서 새로 생긴 문구 3개만 더해요(나머지는 앱 번역표 i18n-strings.js의 기존 문구를 그대로 써요).
   앱에 합칠 때는 이 항목들을 i18n-strings.js와 언어별 파일로 옮기면 돼요. */
(function () {
  var A = '이어서 하기', B = '진행 중인 하루를 다시 시작할까요?', C = '주문표 그림만큼 올리고 손님께 내기';
  var X = {
    en: ['Continue', 'Restart the day you are playing?', 'Add what the order shows, then serve'],
    ja: ['つづける', 'いまの一日を最初からやり直しますか？', '注文の絵のとおりにのせて、お客さんに出そう'],
    'zh-Hans': ['继续', '要重新开始今天吗？', '按订单上的图放好，再端给客人'],
    'zh-Hant': ['繼續', '要重新開始今天嗎？', '照訂單上的圖放好，再端給客人'],
    es: ['Continuar', '¿Reiniciar el día en curso?', 'Pon lo que muestra el pedido y sírvelo'],
    fr: ['Continuer', 'Recommencer la journée en cours ?', 'Ajoute ce que montre la commande, puis sers'],
    de: ['Weiter', 'Den laufenden Tag neu starten?', 'Leg drauf, was die Bestellung zeigt, dann servieren'],
    pt: ['Continuar', 'Recomeçar o dia atual?', 'Coloque o que o pedido mostra e sirva'],
    id: ['Lanjutkan', 'Mulai ulang hari ini?', 'Tambahkan sesuai gambar pesanan, lalu sajikan'],
    vi: ['Tiếp tục', 'Chơi lại ngày hôm nay?', 'Thêm đúng như hình đơn hàng rồi mang ra'],
    fil: ['Ituloy', 'Ulitin ang kasalukuyang araw?', 'Ilagay ang nasa order, saka ihain'],
    th: ['เล่นต่อ', 'เริ่มวันนี้ใหม่ไหม?', 'ใส่ตามรูปในออเดอร์ แล้วเสิร์ฟ'],
    ru: ['Продолжить', 'Начать текущий день заново?', 'Положи то, что на заказе, и подай'],
    tr: ['Devam et', 'Bugünü baştan başlatalım mı?', 'Siparişteki gibi ekle, sonra servis et'],
    it: ['Continua', 'Ricominciare la giornata in corso?', 'Aggiungi ciò che mostra l’ordine, poi servi'],
    ms: ['Teruskan', 'Mulakan semula hari ini?', 'Letak seperti dalam pesanan, kemudian hidang'],
    hi: ['जारी रखें', 'आज का दिन फिर से शुरू करें?', 'ऑर्डर में जो दिखे वह रखें, फिर परोसें'],
    pl: ['Kontynuuj', 'Zacząć bieżący dzień od nowa?', 'Dodaj to, co na zamówieniu, i podaj'],
    nl: ['Doorgaan', 'De huidige dag opnieuw beginnen?', 'Leg erop wat de bestelling toont en serveer'],
    uk: ['Продовжити', 'Почати поточний день спочатку?', 'Поклади те, що на замовленні, і подай'],
    sv: ['Fortsätt', 'Börja om dagen du spelar?', 'Lägg på det som beställningen visar och servera'],
    cs: ['Pokračovat', 'Začít tento den znovu?', 'Přidej, co ukazuje objednávka, a podávej'],
    ro: ['Continuă', 'Reîncepi ziua curentă?', 'Pune ce arată comanda, apoi servește'],
    el: ['Συνέχεια', 'Να ξεκινήσει ξανά η τρέχουσα μέρα;', 'Βάλε ό,τι δείχνει η παραγγελία και σέρβιρε'],
    hu: ['Folytatás', 'Újrakezded a mostani napot?', 'Tedd rá, amit a rendelés mutat, és szolgáld fel'],
    bn: ['চালিয়ে যাও', 'আজকের দিনটা আবার শুরু করবে?', 'অর্ডারে যা আছে তা দাও, তারপর পরিবেশন করো'],
    ar: ['متابعة', 'هل تريد إعادة اليوم الحالي؟', 'أضف ما يظهر في الطلب ثم قدّمه'],
    he: ['להמשיך', 'להתחיל מחדש את היום הנוכחי?', 'שימו את מה שבהזמנה ואז הגישו'],
    da: ['Fortsæt', 'Start dagen forfra?', 'Læg det på, som bestillingen viser, og servér'],
    fi: ['Jatka', 'Aloitetaanko tämä päivä alusta?', 'Lisää tilauksen mukaiset, sitten tarjoile'],
    nb: ['Fortsett', 'Starte dagen på nytt?', 'Legg på det bestillingen viser, og server'],
    fa: ['ادامه', 'روز فعلی را از اول شروع کنیم؟', 'آنچه در سفارش است بگذار و سرو کن'],
    ur: ['جاری رکھیں', 'آج کا دن دوبارہ شروع کریں؟', 'آرڈر میں جو ہے وہ رکھیں، پھر پیش کریں'],
    ta: ['தொடரவும்', 'இன்றைய நாளை மீண்டும் தொடங்கவா?', 'ஆர்டரில் உள்ளதை வைத்து பரிமாறுங்கள்'],
    te: ['కొనసాగించు', 'ఈ రోజును మళ్లీ ప్రారంభించాలా?', 'ఆర్డర్‌లో ఉన్నది పెట్టి వడ్డించండి'],
    mr: ['पुढे चालू', 'आजचा दिवस पुन्हा सुरू करायचा?', 'ऑर्डरमध्ये दिसेल ते ठेवा, मग वाढा'],
    sk: ['Pokračovať', 'Začať tento deň odznova?', 'Pridaj, čo ukazuje objednávka, a podávaj'],
    hr: ['Nastavi', 'Ponovno započeti trenutni dan?', 'Stavi ono što pokazuje narudžba pa posluži'],
    ca: ['Continua', 'Tornar a començar el dia actual?', 'Posa el que mostra la comanda i serveix']
  };
  try {
    var l = window.I18N && I18N.lang, d = l && window.SLIME_STRINGS && window.SLIME_STRINGS[l], x = X[l] || X.en;
    if (d && x) { d[A] = x[0]; d[B] = x[1]; d[C] = x[2]; }
  } catch (e) {}
})();
