'use strict';
const LabLocale = (() => {
  const locales = {ko: {...LabRules.strings.ko, match:'일치', miss:'불일치', undiscovered:'미발견 슬라임', reactions:['아쉬움','기대','기쁨']}};
  const keys = 'home book bell free prev next close send again lever stir remove empty unknown locked heart sound poke page perfect newItem reactor match miss undiscovered none'.split(' ');
  function add(tag, title, controls, categories, ingredients, guests, bodies, reactions) {
    const t = {title, cats:categories.split('|'), items:ingredients.split('\n').map(line=>line.trim().split('|')),
      guests:guests.split('|'), bodies:bodies.split('|'), reactions:reactions.split('|')};
    controls.split('|').forEach((word,i)=>t[keys[i]]=word);
    locales[tag] = t;
  }
  add('en','Custom Order Mystery Slime',
    'Home|Notebook|Take an order|Free play|Previous|Next|Close|Send|Retry|Pull the lever|Turn the crank|Remove|Empty|Hidden ingredient|Locked|Hearts|Sound|Poke slime|Ingredient shelf|Perfect order|New ingredient|Mixing vat|Matched|Mismatch|Undiscovered slime|None',
    'Colour|Feel|Scent|Sparkle|Shape|Mood',
    `Strawberry pink|Honey yellow|Sky blue|Grape purple|Tangerine orange|Leaf green|Blossom pink|Ocean blue|Mint|Milk chocolate|Cream|Night violet
    Water|Butter|Bouncy|Cloud|Crunchy|Icing
    Strawberry|Honey|Lemon|Grape|Vanilla|Chocolate|Melon|Lavender
    Pearl|Stardust|Gold leaf|Snowflake|Glass bead|Silver flakes|Rainbow dust|Petals
    Cloud|Round|Star|Square|Animal|Flower|Shell|Droplet
    Smiling|Excited|Sleepy|Surprised|Pouty|Winking`,
    'Rabbit|Bear|Puppy|Kitten|Hamster|Lamb|Seal|Duckling',
    'Strawberry Cloud|Honeybee|Lemon Tart|Aurora Jelly|Rainbow Cloud|Unicorn|Chocolate Roll|Peach Bunny|Blueberry Cube|Pistachio Cat|Pearl Star|Orange Bear|Cherry Jelly|Melon Turtle|Cream Puff Puppy|Grape Bunch|Mint Dinosaur|Caramel Pudding|Mango Chick|Dewdrop Seal|Raspberry Macaron|Kiwi Frog|Pearl Shell|Lavender Lamb','Disappointed|Hopeful|Delighted');
  add('ja','オーダーメイドのミステリースライム',
    'ホーム|図鑑|注文を受ける|自由実験|前へ|次へ|閉じる|届ける|やり直す|レバーを引く|ハンドルを回す|外す|空き|秘密の材料|ロック中|ハート|音|スライムをつつく|材料棚|完璧な注文|新しい材料|混合槽|一致|不一致|未発見のスライム|なし',
    '色|感触|香り|きらめき|形|気分',
    `いちごピンク|はちみつ色|空色|ぶどう紫|みかん色|若葉色|桜色|海の青|ミント色|ミルクチョコ色|クリーム色|夜の紫
    水|バター|ぷるぷる|雲|ザクザク|アイシング
    いちご|はちみつ|レモン|ぶどう|バニラ|チョコ|メロン|ラベンダー
    真珠|星くず|金箔|雪の結晶|ガラス玉|銀片|虹の粉|花びら
    雲|丸|星|四角|動物|花|貝|しずく
    にっこり|わくわく|眠い|びっくり|すまし顔|ウインク`,
    'うさぎ|くま|子犬|子猫|ハムスター|子羊|アザラシ|アヒルの子',
    'いちご雲|みつばち|レモンタルト|オーロラゼリー|虹雲|ユニコーン|チョコロール|桃うさぎ|ブルーベリーキューブ|ピスタチオ猫|真珠星|オレンジくま|さくらんぼゼリー|メロン亀|シュークリーム犬|ぶどうの房|ミント恐竜|キャラメルプリン|マンゴーひよこ|しずくアザラシ|木いちごマカロン|キウイガエル|真珠貝|ラベンダー羊','がっかり|期待|大喜び');
  add('zh-Hans','定制神秘史莱姆',
    '主页|图鉴|接单|自由实验|上一页|下一页|关闭|送出|重试|拉动拉杆|转动摇柄|移除|空位|隐藏材料|未解锁|爱心|声音|戳史莱姆|材料架|完美订单|新材料|混合槽|匹配|不匹配|未发现的史莱姆|无',
    '颜色|手感|香味|闪饰|形状|心情',
    `草莓粉|蜂蜜黄|天蓝|葡萄紫|橘橙|嫩叶绿|樱花粉|海蓝|薄荷绿|牛奶巧克力色|奶油色|夜紫
    水|黄油|弹弹胶|云朵|酥脆|糖霜
    草莓|蜂蜜|柠檬|葡萄|香草|巧克力|甜瓜|薰衣草
    珍珠|星尘|金箔|雪花|玻璃珠|银片|彩虹粉|花瓣
    云朵|圆形|星形|方形|动物|花朵|贝壳|水滴
    微笑|兴奋|困倦|惊讶|撅嘴|眨眼`,
    '兔子|小熊|小狗|小猫|仓鼠|小羊|海豹|小鸭',
    '草莓云|蜜蜂|柠檬挞|极光果冻|彩虹云|独角兽|巧克力卷|蜜桃兔|蓝莓方块|开心果猫|珍珠星|香橙熊|樱桃果冻|甜瓜龟|泡芙狗|葡萄串|薄荷恐龙|焦糖布丁|芒果小鸡|水滴海豹|树莓马卡龙|奇异果蛙|珍珠贝|薰衣草羊','失望|期待|开心');
  add('zh-Hant','客製神祕史萊姆',
    '首頁|圖鑑|接單|自由實驗|上一頁|下一頁|關閉|送出|重試|拉動拉桿|轉動搖柄|移除|空位|隱藏材料|未解鎖|愛心|音效|戳史萊姆|材料架|完美訂單|新材料|混合槽|符合|不符合|未發現的史萊姆|無',
    '顏色|觸感|香味|亮飾|形狀|心情',
    `草莓粉|蜂蜜黃|天藍|葡萄紫|橘橙|嫩葉綠|櫻花粉|海藍|薄荷綠|牛奶巧克力色|奶油色|夜紫
    水|奶油|彈彈膠|雲朵|酥脆|糖霜
    草莓|蜂蜜|檸檬|葡萄|香草|巧克力|哈密瓜|薰衣草
    珍珠|星塵|金箔|雪花|玻璃珠|銀片|彩虹粉|花瓣
    雲朵|圓形|星形|方形|動物|花朵|貝殼|水滴
    微笑|興奮|想睡|驚訝|噘嘴|眨眼`,
    '兔子|小熊|小狗|小貓|倉鼠|小羊|海豹|小鴨',
    '草莓雲|蜜蜂|檸檬塔|極光果凍|彩虹雲|獨角獸|巧克力捲|蜜桃兔|藍莓方塊|開心果貓|珍珠星|香橙熊|櫻桃果凍|哈密瓜龜|泡芙狗|葡萄串|薄荷恐龍|焦糖布丁|芒果小雞|水滴海豹|覆盆莓馬卡龍|奇異果蛙|珍珠貝|薰衣草羊','失望|期待|開心');
  add('es','Slime misterioso por encargo',
    'Inicio|Cuaderno|Aceptar pedido|Juego libre|Anterior|Siguiente|Cerrar|Entregar|Reintentar|Tirar de la palanca|Girar la manivela|Quitar|Vacío|Ingrediente oculto|Bloqueado|Corazones|Sonido|Tocar el slime|Estante de ingredientes|Pedido perfecto|Nuevo ingrediente|Cuba de mezcla|Coincide|No coincide|Slime por descubrir|Ninguno',
    'Color|Textura|Aroma|Brillo|Forma|Ánimo',
    `Rosa fresa|Amarillo miel|Azul cielo|Morado uva|Naranja mandarina|Verde hoja|Rosa cerezo|Azul mar|Menta|Chocolate con leche|Crema|Violeta noche
    Agua|Mantequilla|Elástica|Nube|Crujiente|Glaseado
    Fresa|Miel|Limón|Uva|Vainilla|Chocolate|Melón|Lavanda
    Perla|Polvo estelar|Pan de oro|Copo de nieve|Cuenta de vidrio|Láminas de plata|Polvo arcoíris|Pétalos
    Nube|Círculo|Estrella|Cuadrado|Animal|Flor|Concha|Gota
    Sonriente|Entusiasta|Somnoliento|Sorprendido|Enfurruñado|Guiño`,
    'Conejo|Oso|Cachorro|Gatito|Hámster|Cordero|Foca|Patito',
    'Nube de fresa|Abeja|Tarta de limón|Gelatina de aurora|Nube arcoíris|Unicornio|Rollo de chocolate|Conejo de melocotón|Cubo de arándano|Gato de pistacho|Estrella de perla|Oso de naranja|Gelatina de cereza|Tortuga de melón|Cachorro de profiterol|Racimo de uvas|Dinosaurio de menta|Flan de caramelo|Pollito de mango|Foca de rocío|Macaron de frambuesa|Rana de kiwi|Concha de perla|Cordero de lavanda','Decepcionado|Esperanzado|Encantado');
  add('pt-BR','Slime misterioso por encomenda',
    'Início|Caderno|Aceitar pedido|Jogo livre|Anterior|Próximo|Fechar|Entregar|De novo|Puxar a alavanca|Girar a manivela|Remover|Vazio|Ingrediente oculto|Bloqueado|Corações|Som|Cutucar o slime|Prateleira de ingredientes|Pedido perfeito|Novo ingrediente|Tanque de mistura|Combina|Não combina|Slime por descobrir|Nenhum',
    'Cor|Textura|Aroma|Brilho|Forma|Humor',
    `Rosa morango|Amarelo mel|Azul celeste|Roxo uva|Laranja tangerina|Verde folha|Rosa cerejeira|Azul oceano|Menta|Chocolate ao leite|Creme|Violeta noturno
    Água|Manteiga|Elástica|Nuvem|Crocante|Glacê
    Morango|Mel|Limão|Uva|Baunilha|Chocolate|Melão|Lavanda
    Pérola|Pó de estrelas|Folha de ouro|Floco de neve|Conta de vidro|Lascas de prata|Pó de arco-íris|Pétalas
    Nuvem|Círculo|Estrela|Quadrado|Animal|Flor|Concha|Gota
    Sorridente|Animado|Sonolento|Surpreso|Emburrado|Piscadinha`,
    'Coelho|Urso|Cachorrinho|Gatinho|Hamster|Cordeiro|Foca|Patinho',
    'Nuvem de morango|Abelha|Torta de limão|Gelatina de aurora|Nuvem de arco-íris|Unicórnio|Rocambole de chocolate|Coelho de pêssego|Cubo de mirtilo|Gato de pistache|Estrela de pérola|Urso de laranja|Gelatina de cereja|Tartaruga de melão|Cachorrinho de carolina|Cacho de uvas|Dinossauro de menta|Pudim de caramelo|Pintinho de manga|Foca de orvalho|Macaron de framboesa|Sapo de kiwi|Concha de pérola|Cordeiro de lavanda','Decepcionado|Esperançoso|Encantado');
  add('fr','Slime mystère sur commande',
    'Accueil|Carnet|Prendre une commande|Jeu libre|Précédent|Suivant|Fermer|Livrer|Réessayer|Tirer le levier|Tourner la manivelle|Retirer|Vide|Ingrédient caché|Verrouillé|Cœurs|Son|Toucher le slime|Étagère des ingrédients|Commande parfaite|Nouvel ingrédient|Cuve de mélange|Conforme|Différent|Slime à découvrir|Aucun',
    'Couleur|Texture|Parfum|Éclat|Forme|Humeur',
    `Rose fraise|Jaune miel|Bleu ciel|Violet raisin|Orange mandarine|Vert feuille|Rose cerisier|Bleu océan|Menthe|Chocolat au lait|Crème|Violet nuit
    Eau|Beurre|Élastique|Nuage|Croquant|Glaçage
    Fraise|Miel|Citron|Raisin|Vanille|Chocolat|Melon|Lavande
    Perle|Poussière d’étoiles|Feuille d’or|Flocon de neige|Bille de verre|Éclats d’argent|Poudre arc-en-ciel|Pétales
    Nuage|Rond|Étoile|Carré|Animal|Fleur|Coquillage|Goutte
    Souriant|Enthousiaste|Somnolent|Surpris|Boudeur|Clin d’œil`,
    'Lapin|Ours|Chiot|Chaton|Hamster|Agneau|Phoque|Caneton',
    'Nuage de fraise|Abeille|Tarte au citron|Gelée aurore|Nuage arc-en-ciel|Licorne|Roulé au chocolat|Lapin pêche|Cube de myrtille|Chat pistache|Étoile de nacre|Ours orange|Gelée de cerise|Tortue melon|Chiot chou à la crème|Grappe de raisin|Dinosaure menthe|Flan au caramel|Poussin mangue|Phoque de rosée|Macaron framboise|Grenouille kiwi|Coquillage nacré|Agneau lavande','Déçu|Plein d’espoir|Ravi');
  add('de','Geheimnisvoller Wunsch-Slime',
    'Start|Notizbuch|Auftrag annehmen|Freies Spiel|Zurück|Weiter|Schließen|Liefern|Erneut|Hebel ziehen|Kurbel drehen|Entfernen|Leer|Verborgene Zutat|Gesperrt|Herzen|Ton|Slime anstupsen|Zutatenregal|Perfekter Auftrag|Neue Zutat|Mischbehälter|Passt|Passt nicht|Unentdeckter Slime|Keine',
    'Farbe|Textur|Duft|Glanz|Form|Laune',
    `Erdbeerrosa|Honiggelb|Himmelblau|Traubenviolett|Mandarinorange|Blattgrün|Blütenrosa|Meeresblau|Mint|Milchschokolade|Creme|Nachtviolett
    Wasser|Butter|Federnd|Wolke|Knusprig|Zuckerguss
    Erdbeere|Honig|Zitrone|Traube|Vanille|Schokolade|Melone|Lavendel
    Perle|Sternenstaub|Blattgold|Schneeflocke|Glasperle|Silbersplitter|Regenbogenstaub|Blütenblätter
    Wolke|Kreis|Stern|Quadrat|Tier|Blume|Muschel|Tropfen
    Lächelnd|Aufgeregt|Schläfrig|Überrascht|Schmollend|Zwinkernd`,
    'Kaninchen|Bär|Welpe|Kätzchen|Hamster|Lamm|Robbe|Entlein',
    'Erdbeerwolke|Honigbiene|Zitronentörtchen|Polarlichtgelee|Regenbogenwolke|Einhorn|Schokorolle|Pfirsichhase|Heidelbeerwürfel|Pistazienkatze|Perlenstern|Orangenbär|Kirschgelee|Melonenschildkröte|Windbeutelwelpe|Weintraube|Minzdinosaurier|Karamellpudding|Mangoküken|Tautropfenrobbe|Himbeermacaron|Kiwifrosch|Perlmuschel|Lavendellamm','Enttäuscht|Hoffnungsvoll|Begeistert');
  add('it','Slime misterioso su ordinazione',
    'Inizio|Quaderno|Accetta ordine|Gioco libero|Indietro|Avanti|Chiudi|Consegna|Riprova|Tira la leva|Gira la manovella|Rimuovi|Vuoto|Ingrediente nascosto|Bloccato|Cuori|Suono|Tocca lo slime|Scaffale degli ingredienti|Ordine perfetto|Nuovo ingrediente|Vasca di miscelazione|Corrisponde|Non corrisponde|Slime da scoprire|Nessuno',
    'Colore|Tatto|Aroma|Luce|Forma|Umore',
    `Rosa fragola|Giallo miele|Azzurro cielo|Viola uva|Arancio mandarino|Verde foglia|Rosa ciliegio|Blu oceano|Menta|Cioccolato al latte|Crema|Viola notte
    Acqua|Burro|Elastico|Nuvola|Croccante|Glassa
    Fragola|Miele|Limone|Uva|Vaniglia|Cioccolato|Melone|Lavanda
    Perla|Polvere di stelle|Foglia d’oro|Fiocco di neve|Perla di vetro|Scaglie d’argento|Polvere arcobaleno|Petali
    Nuvola|Cerchio|Stella|Quadrato|Animale|Fiore|Conchiglia|Goccia
    Sorridente|Entusiasta|Assonnato|Sorpreso|Imbronciato|Occhiolino`,
    'Coniglio|Orso|Cagnolino|Gattino|Criceto|Agnello|Foca|Anatroccolo',
    'Nuvola di fragola|Ape|Crostata al limone|Gelatina aurora|Nuvola arcobaleno|Unicorno|Rotolo al cioccolato|Coniglio alla pesca|Cubo al mirtillo|Gatto al pistacchio|Stella di perla|Orso all’arancia|Gelatina di ciliegia|Tartaruga al melone|Cagnolino bignè|Grappolo d’uva|Dinosauro alla menta|Budino al caramello|Pulcino al mango|Foca di rugiada|Macaron al lampone|Rana al kiwi|Conchiglia di perla|Agnello alla lavanda','Deluso|Speranzoso|Felice');
  add('id','Slime Misterius Pesananmu',
    'Beranda|Buku koleksi|Ambil pesanan|Main bebas|Sebelumnya|Berikutnya|Tutup|Kirim|Ulangi|Tarik tuas|Putar engkol|Hapus|Kosong|Bahan tersembunyi|Terkunci|Hati|Suara|Colek slime|Rak bahan|Pesanan sempurna|Bahan baru|Tangki pencampur|Cocok|Tidak cocok|Slime belum ditemukan|Tidak ada',
    'Warna|Tekstur|Aroma|Kilau|Bentuk|Emosi',
    `Merah muda stroberi|Kuning madu|Biru langit|Ungu anggur|Jingga jeruk|Hijau daun|Merah muda sakura|Biru laut|Mint|Cokelat susu|Krem|Ungu malam
    Air|Mentega|Kenyal|Awan|Renyah|Lapisan gula
    Stroberi|Madu|Lemon|Anggur|Vanila|Cokelat|Melon|Lavendel
    Mutiara|Debu bintang|Daun emas|Keping salju|Manik kaca|Serpihan perak|Bubuk pelangi|Kelopak bunga
    Awan|Bulat|Bintang|Persegi|Hewan|Bunga|Kerang|Tetes air
    Tersenyum|Bersemangat|Mengantuk|Terkejut|Cemberut|Mengedip`,
    'Kelinci|Beruang|Anak anjing|Anak kucing|Hamster|Anak domba|Anjing laut|Anak bebek',
    'Awan Stroberi|Lebah Madu|Tart Lemon|Jeli Aurora|Awan Pelangi|Unikorn|Bolu Gulung Cokelat|Kelinci Persik|Kubus Bluberi|Kucing Pistacio|Bintang Mutiara|Beruang Jeruk|Jeli Ceri|Kura-kura Melon|Anjing Kue Sus|Setandan Anggur|Dinosaurus Mint|Puding Karamel|Anak Ayam Mangga|Anjing Laut Embun|Makaron Rasberi|Katak Kiwi|Kerang Mutiara|Domba Lavendel','Kecewa|Berharap|Gembira');
  add('th','สไลม์ปริศนาตามสั่ง',
    'หน้าหลัก|สมุดสะสม|รับออเดอร์|เล่นอิสระ|ก่อนหน้า|ถัดไป|ปิด|ส่งมอบ|ลองใหม่|ดึงคันโยก|หมุนมือหมุน|นำออก|ว่าง|วัตถุดิบลับ|ยังล็อกอยู่|หัวใจ|เสียง|จิ้มสไลม์|ชั้นวัตถุดิบ|ออเดอร์สมบูรณ์แบบ|วัตถุดิบใหม่|ถังผสม|ตรงกัน|ไม่ตรงกัน|สไลม์ที่ยังไม่ค้นพบ|ไม่มี',
    'สี|สัมผัส|กลิ่น|ประกาย|รูปทรง|อารมณ์',
    `ชมพูสตรอว์เบอร์รี|เหลืองน้ำผึ้ง|ฟ้าท้องฟ้า|ม่วงองุ่น|ส้มเขียวหวาน|เขียวใบไม้|ชมพูซากุระ|น้ำเงินทะเล|เขียวมินต์|ช็อกโกแลตนม|สีครีม|ม่วงราตรี
    น้ำ|เนย|เด้งดึ๋ง|เมฆ|กรุบกรอบ|ไอซิง
    สตรอว์เบอร์รี|น้ำผึ้ง|เลมอน|องุ่น|วานิลลา|ช็อกโกแลต|เมลอน|ลาเวนเดอร์
    ไข่มุก|ละอองดาว|ทองคำเปลว|เกล็ดหิมะ|ลูกปัดแก้ว|เกล็ดเงิน|ผงสายรุ้ง|กลีบดอกไม้
    เมฆ|วงกลม|ดาว|สี่เหลี่ยม|สัตว์|ดอกไม้|เปลือกหอย|หยดน้ำ
    ยิ้มแย้ม|ตื่นเต้น|ง่วงนอน|ประหลาดใจ|งอน|ขยิบตา`,
    'กระต่าย|หมี|ลูกสุนัข|ลูกแมว|แฮมสเตอร์|ลูกแกะ|แมวน้ำ|ลูกเป็ด',
    'เมฆสตรอว์เบอร์รี|ผึ้งน้ำหวาน|ทาร์ตเลมอน|เยลลีแสงเหนือ|เมฆสายรุ้ง|ยูนิคอร์น|โรลช็อกโกแลต|กระต่ายพีช|ลูกบาศก์บลูเบอร์รี|แมวพิสตาชิโอ|ดาวไข่มุก|หมีส้ม|เยลลีเชอร์รี|เต่าเมลอน|ลูกสุนัขชูครีม|พวงองุ่น|ไดโนเสาร์มินต์|พุดดิ้งคาราเมล|ลูกเจี๊ยบมะม่วง|แมวน้ำหยดน้ำค้าง|มาการองราสป์เบอร์รี|กบกีวี|หอยมุก|แกะลาเวนเดอร์','ผิดหวัง|มีความหวัง|ดีใจ');
  add('vi','Slime bí ẩn theo đơn',
    'Trang chủ|Sổ tay|Nhận đơn|Chơi tự do|Trước|Tiếp|Đóng|Giao|Thử lại|Kéo cần gạt|Xoay tay quay|Bỏ|Trống|Nguyên liệu ẩn|Đã khóa|Tim|Âm thanh|Chạm vào slime|Kệ nguyên liệu|Đơn hoàn hảo|Nguyên liệu mới|Bồn trộn|Khớp|Không khớp|Slime chưa khám phá|Không có',
    'Màu|Kết cấu|Hương|Ánh nhũ|Hình|Cảm xúc',
    `Hồng dâu|Vàng mật ong|Xanh da trời|Tím nho|Cam quýt|Xanh lá non|Hồng hoa anh đào|Xanh đại dương|Bạc hà|Sô cô la sữa|Kem|Tím đêm
    Nước|Bơ|Đàn hồi|Mây|Giòn|Kem đường
    Dâu tây|Mật ong|Chanh vàng|Nho|Vani|Sô cô la|Dưa lưới|Oải hương
    Ngọc trai|Bụi sao|Lá vàng|Bông tuyết|Hạt thủy tinh|Vảy bạc|Bột cầu vồng|Cánh hoa
    Mây|Tròn|Sao|Vuông|Động vật|Hoa|Vỏ sò|Giọt nước
    Tươi cười|Hào hứng|Buồn ngủ|Ngạc nhiên|Hờn dỗi|Nháy mắt`,
    'Thỏ|Gấu|Chó con|Mèo con|Chuột hamster|Cừu non|Hải cẩu|Vịt con',
    'Mây dâu|Ong mật|Bánh tart chanh|Thạch cực quang|Mây cầu vồng|Kỳ lân|Bánh cuộn sô cô la|Thỏ đào|Khối việt quất|Mèo hạt dẻ cười|Sao ngọc trai|Gấu cam|Thạch anh đào|Rùa dưa lưới|Chó bánh su|Chùm nho|Khủng long bạc hà|Pudding caramel|Gà con xoài|Hải cẩu giọt sương|Macaron mâm xôi|Ếch kiwi|Sò ngọc trai|Cừu oải hương','Thất vọng|Hy vọng|Vui mừng');
  add('ru','Таинственный слайм на заказ',
    'Домой|Альбом|Принять заказ|Свободная игра|Назад|Далее|Закрыть|Отдать|Ещё раз|Потянуть рычаг|Повернуть рукоятку|Убрать|Пусто|Скрытый ингредиент|Закрыто|Сердца|Звук|Тронуть слайм|Полка ингредиентов|Идеальный заказ|Новый ингредиент|Смеситель|Совпадает|Не совпадает|Неоткрытый слайм|Нет',
    'Цвет|Текстура|Аромат|Блеск|Форма|Эмоция',
    `Клубнично-розовый|Медовый жёлтый|Небесно-голубой|Виноградный фиолетовый|Мандариновый|Зелень листьев|Розовая сакура|Морская синь|Мятный|Молочный шоколад|Кремовый|Ночной фиолетовый
    Вода|Масло|Упругая|Облако|Хрустящая|Глазурь
    Клубника|Мёд|Лимон|Виноград|Ваниль|Шоколад|Дыня|Лаванда
    Жемчуг|Звёздная пыль|Сусальное золото|Снежинка|Стеклянная бусина|Серебряные хлопья|Радужная пыль|Лепестки
    Облако|Круг|Звезда|Квадрат|Зверёк|Цветок|Ракушка|Капля
    Улыбка|Восторг|Сонливость|Удивление|Обида|Подмигивание`,
    'Кролик|Медведь|Щенок|Котёнок|Хомяк|Ягнёнок|Тюлень|Утёнок',
    'Клубничное облако|Медоносная пчела|Лимонный тарт|Желе «Сияние»|Радужное облако|Единорог|Шоколадный рулет|Персиковый кролик|Черничный кубик|Фисташковый кот|Жемчужная звезда|Апельсиновый медведь|Вишнёвое желе|Дынная черепаха|Щенок-профитроль|Гроздь винограда|Мятный динозавр|Карамельный пудинг|Цыплёнок манго|Тюлень-росинка|Малиновый макарон|Лягушка киви|Жемчужная раковина|Лавандовый ягнёнок','Огорчение|Надежда|Восторг');
  add('tr','Siparişe Özel Gizemli Slime',
    'Ana sayfa|Defter|Sipariş al|Serbest oyun|Önceki|Sonraki|Kapat|Gönder|Tekrar|Kolu çek|Kolu çevir|Çıkar|Boş|Gizli malzeme|Kilitli|Kalp|Ses|Slime’a dokun|Malzeme rafı|Kusursuz sipariş|Yeni malzeme|Karıştırma kazanı|Eşleşti|Eşleşmedi|Keşfedilmemiş slime|Yok',
    'Renk|Doku|Koku|Sim|Şekil|Duygu',
    `Çilek pembesi|Bal sarısı|Gök mavisi|Üzüm moru|Mandalina turuncusu|Yaprak yeşili|Çiçek pembesi|Okyanus mavisi|Nane yeşili|Sütlü çikolata|Krem|Gece moru
    Su|Tereyağı|Esnek|Bulut|Çıtır|Şeker kaplaması
    Çilek|Bal|Limon|Üzüm|Vanilya|Çikolata|Kavun|Lavanta
    İnci|Yıldız tozu|Altın varak|Kar tanesi|Cam boncuk|Gümüş parçaları|Gökkuşağı tozu|Çiçek yaprakları
    Bulut|Daire|Yıldız|Kare|Hayvan|Çiçek|Deniz kabuğu|Damla
    Gülümseyen|Heyecanlı|Uykulu|Şaşkın|Somurtkan|Göz kırpan`,
    'Tavşan|Ayı|Köpek yavrusu|Kedi yavrusu|Hamster|Kuzu|Fok|Ördek yavrusu',
    'Çilek Bulutu|Bal Arısı|Limonlu Tart|Kutup Işığı Jölesi|Gökkuşağı Bulutu|Tek Boynuzlu At|Çikolatalı Rulo|Şeftali Tavşanı|Yaban Mersini Küpü|Antep Fıstığı Kedisi|İnci Yıldız|Portakal Ayısı|Kiraz Jölesi|Kavun Kaplumbağası|Profiterol Köpekçiği|Üzüm Salkımı|Nane Dinozoru|Karamelli Puding|Mango Civcivi|Çiy Damlası Foku|Ahududu Makaronu|Kivi Kurbağası|İnci Kabuğu|Lavanta Kuzusu','Hayal kırıklığı|Umutlu|Çok mutlu');
  add('ar','سلايم غامض حسب الطلب',
    'الرئيسية|دفتر الوصفات|قبول طلب|لعب حر|السابق|التالي|إغلاق|تسليم|إعادة المحاولة|اسحب الرافعة|أدر المقبض|إزالة|فارغ|مكوّن مخفي|مقفل|قلوب|الصوت|المس السلايم|رف المكوّنات|طلب مثالي|مكوّن جديد|حوض الخلط|مطابق|غير مطابق|سلايم غير مكتشف|لا شيء',
    'اللون|الملمس|الرائحة|البريق|الشكل|المزاج',
    `وردي الفراولة|أصفر العسل|أزرق سماوي|بنفسجي العنب|برتقالي اليوسفي|أخضر الأوراق|وردي الأزهار|أزرق المحيط|نعناعي|شوكولاتة بالحليب|كريمي|بنفسجي ليلي
    ماء|زبدة|مطاطي|سحابة|مقرمش|كريمة السكر
    فراولة|عسل|ليمون|عنب|فانيليا|شوكولاتة|شمام|خزامى
    لؤلؤ|غبار النجوم|ورق الذهب|ندفة ثلج|خرزة زجاجية|رقائق فضية|مسحوق قوس قزح|بتلات
    سحابة|دائرة|نجمة|مربع|حيوان|زهرة|صدفة|قطرة
    مبتسم|متحمس|نعسان|مندهش|عابس|يغمز`,
    'أرنب|دب|جرو|هر صغير|هامستر|حمل|فقمة|فرخ بط',
    'سحابة الفراولة|نحلة العسل|فطيرة الليمون|هلام الشفق|سحابة قوس قزح|وحيد القرن|لفافة الشوكولاتة|أرنب الخوخ|مكعب التوت الأزرق|قط الفستق|نجمة اللؤلؤ|دب البرتقال|هلام الكرز|سلحفاة الشمام|جرو فطيرة الكريمة|عنقود العنب|ديناصور النعناع|بودينغ الكراميل|كتكوت المانجو|فقمة الندى|ماكرون توت العليق|ضفدع الكيوي|صدفة اللؤلؤ|حمل الخزامى','خائب الأمل|متفائل|مسرور');
  add('nl','Mysterieslijm op bestelling',
    'Start|Notitieboek|Neem bestelling aan|Vrij spelen|Vorige|Volgende|Sluiten|Bezorgen|Opnieuw|Trek aan de hendel|Draai aan de slinger|Verwijderen|Leeg|Geheim ingrediënt|Op slot|Hartjes|Geluid|Prik in het slijm|Ingrediëntenplank|Perfecte bestelling|Nieuw ingrediënt|Mengkuip|Klopt|Klopt niet|Onontdekt slijm|Geen',
    'Kleur|Textuur|Geur|Glans|Vorm|Humeur',
    `Aardbeiroze|Honinggeel|Hemelsblauw|Druivenpaars|Mandarijnoranje|Bladgroen|Bloesemroze|Oceaanblauw|Mintgroen|Melkchocolade|Crème|Nachtpaars
    Water|Boter|Veerkrachtig|Wolk|Knapperig|Glazuur
    Aardbei|Honing|Citroen|Druif|Vanille|Chocolade|Meloen|Lavendel
    Parel|Sterrenstof|Bladgoud|Sneeuwvlok|Glaskraal|Zilvervlokken|Regenboogpoeder|Bloemblaadjes
    Wolk|Cirkel|Ster|Vierkant|Dier|Bloem|Schelp|Druppel
    Glimlachend|Enthousiast|Slaperig|Verrast|Pruilend|Knipogend`,
    'Konijn|Beer|Puppy|Katje|Hamster|Lammetje|Zeehond|Eendje',
    'Aardbeienwolk|Honingbij|Citroentaartje|Poollichtgelei|Regenboogwolk|Eenhoorn|Chocoladerol|Perzikkonijn|Bosbessenblokje|Pistachekat|Parelster|Sinaasappelbeer|Kersengelei|Meloenschildpad|Roomsoespuppy|Druiventros|Muntdino|Karamelpudding|Mangokuiken|Dauwdruppelzeehond|Frambozenmacaron|Kiwikikker|Parelschelp|Lavendellammetje','Teleurgesteld|Hoopvol|Dolblij');
  add('sv','Mysterieslajm på beställning',
    'Hem|Anteckningsbok|Ta en beställning|Fri lek|Föregående|Nästa|Stäng|Skicka|Igen|Dra i spaken|Vrid veven|Ta bort|Tom|Hemlig ingrediens|Låst|Hjärtan|Ljud|Peta på slajmet|Ingredienshylla|Perfekt beställning|Ny ingrediens|Blandningskar|Stämmer|Stämmer inte|Oupptäckt slajm|Ingen',
    'Färg|Känsla|Doft|Glitter|Form|Humör',
    `Jordgubbsrosa|Honungsgul|Himmelsblå|Druvlila|Mandarinorange|Lövgrön|Blomrosa|Havsblå|Mintgrön|Mjölkchoklad|Gräddvit|Nattlila
    Vatten|Smör|Studsig|Moln|Krispig|Glasyr
    Jordgubbe|Honung|Citron|Druva|Vanilj|Choklad|Melon|Lavendel
    Pärla|Stjärnstoft|Bladguld|Snöflinga|Glaspärla|Silverflagor|Regnbågspulver|Kronblad
    Moln|Cirkel|Stjärna|Fyrkant|Djur|Blomma|Snäcka|Droppe
    Leende|Ivrig|Sömnig|Förvånad|Surmulen|Blinkar`,
    'Kanin|Björn|Valp|Kattunge|Hamster|Lamm|Säl|Ankunge',
    'Jordgubbsmoln|Honungsbi|Citronpaj|Norrskensgelé|Regnbågsmoln|Enhörning|Chokladrulle|Persikokanin|Blåbärskub|Pistagekatt|Pärlstjärna|Apelsinbjörn|Körsbärsgelé|Melonsköldpadda|Gräddbakelsevalp|Druvklase|Mintdinosaurie|Karamellpudding|Mangokyckling|Daggdroppssäl|Hallonmacaron|Kiwigroda|Pärlsnäcka|Lavendellamm','Besviken|Hoppfull|Överlycklig');
  add('da','Mysterieslim på bestilling',
    'Hjem|Notesbog|Tag en bestilling|Fri leg|Forrige|Næste|Luk|Send|Prøv igen|Træk i håndtaget|Drej på håndsvinget|Fjern|Tom|Hemmelig ingrediens|Låst|Hjerter|Lyd|Prik til slimen|Ingredienshylde|Perfekt bestilling|Ny ingrediens|Blandekar|Passer|Passer ikke|Uopdaget slim|Ingen',
    'Farve|Konsistens|Duft|Glimmer|Form|Humør',
    `Jordbærrosa|Honninggul|Himmelblå|Vindruelilla|Mandarinorange|Bladgrøn|Blomsterrosa|Havblå|Mintgrøn|Mælkechokolade|Flødefarvet|Nattelilla
    Vand|Smør|Fjedrende|Sky|Knasende|Glasur
    Jordbær|Honning|Citron|Vindrue|Vanilje|Chokolade|Melon|Lavendel
    Perle|Stjernestøv|Bladguld|Snefnug|Glasperle|Sølvflager|Regnbuepulver|Kronblade
    Sky|Cirkel|Stjerne|Firkant|Dyr|Blomst|Muslingeskal|Dråbe
    Smilende|Ivrig|Søvnig|Overrasket|Surmulende|Blinker`,
    'Kanin|Bjørn|Hvalp|Killing|Hamster|Lam|Sæl|Ælling',
    'Jordbærsky|Honningbi|Citrontærte|Nordlysgelé|Regnbuesky|Enhjørning|Chokoladeroulade|Ferskenkanin|Blåbærterning|Pistaciekat|Perlestjerne|Appelsinbjørn|Kirsebærgelé|Melonskildpadde|Vandbakkelseshvalp|Drueklase|Mintdinosaur|Karamelbudding|Mangokylling|Dugdråbesæl|Hindbærmacaron|Kiwifrø|Perlemusling|Lavendellam','Skuffet|Håbefuld|Ellevild');
  add('nb','Mysterieslim på bestilling',
    'Hjem|Notatbok|Ta en bestilling|Fri lek|Forrige|Neste|Lukk|Send|Prøv igjen|Trekk i spaken|Sveiv rundt|Fjern|Tom|Hemmelig ingrediens|Låst|Hjerter|Lyd|Pirk i slimet|Ingredienshylle|Perfekt bestilling|Ny ingrediens|Blandekar|Passer|Passer ikke|Uoppdaget slim|Ingen',
    'Farge|Konsistens|Duft|Glitter|Form|Humør',
    `Jordbærrosa|Honninggul|Himmelblå|Druelilla|Mandarinoransje|Bladgrønn|Blomsterrosa|Havblå|Mintgrønn|Melkesjokolade|Kremhvit|Nattlilla
    Vann|Smør|Spretten|Sky|Knasende|Glasur
    Jordbær|Honning|Sitron|Drue|Vanilje|Sjokolade|Melon|Lavendel
    Perle|Stjernestøv|Bladgull|Snøfnugg|Glassperle|Sølvflak|Regnbuepulver|Kronblader
    Sky|Sirkel|Stjerne|Firkant|Dyr|Blomst|Skjell|Dråpe
    Smilende|Ivrig|Søvnig|Overrasket|Surmulende|Blunker`,
    'Kanin|Bjørn|Valp|Kattunge|Hamster|Lam|Sel|Andunge',
    'Jordbærsky|Honningbie|Sitronterte|Nordlysgelé|Regnbuesky|Enhjørning|Sjokoladerull|Ferskenkanin|Blåbærterning|Pistasjkatt|Perlestjerne|Appelsinbjørn|Kirsebærgelé|Melonskilpadde|Vannbakkelsvalp|Drueklase|Mintdinosaur|Karamellpudding|Mangokylling|Duggdråpesel|Bringebærmakron|Kiwifrosk|Perleskjell|Lavendellam','Skuffet|Håpefull|Jublende glad');
  add('fi','Mysteerilimaa tilauksesta',
    'Koti|Muistikirja|Ota tilaus|Vapaa leikki|Edellinen|Seuraava|Sulje|Lähetä|Uudelleen|Vedä vivusta|Pyöritä kampea|Poista|Tyhjä|Salainen aines|Lukittu|Sydämet|Ääni|Tökkää limaa|Aineshylly|Täydellinen tilaus|Uusi aines|Sekoitusallas|Täsmää|Ei täsmää|Löytämätön lima|Ei mitään',
    'Väri|Tuntuma|Tuoksu|Kimallus|Muoto|Mieliala',
    `Mansikanpinkki|Hunajankeltainen|Taivaansininen|Rypäleenvioletti|Mandariininoranssi|Lehdenvihreä|Kukanroosa|Merensininen|Mintunvihreä|Maitosuklaa|Kermanvaalea|Yönvioletti
    Vesi|Voi|Kimmoisa|Pilvi|Rapea|Kuorrute
    Mansikka|Hunaja|Sitruuna|Rypäle|Vanilja|Suklaa|Meloni|Laventeli
    Helmi|Tähtipöly|Lehtikulta|Lumihiutale|Lasihelmi|Hopeahiput|Sateenkaaripöly|Terälehdet
    Pilvi|Ympyrä|Tähti|Neliö|Eläin|Kukka|Simpukka|Pisara
    Hymyilevä|Innoissaan|Uninen|Yllättynyt|Mököttävä|Silmää iskevä`,
    'Kani|Karhu|Koiranpentu|Kissanpentu|Hamsteri|Karitsa|Hylje|Ankanpoika',
    'Mansikkapilvi|Mehiläinen|Sitruunatorttu|Revontulihyytelö|Sateenkaaripilvi|Yksisarvinen|Suklaarulla|Persikkapupu|Mustikkakuutio|Pistaasikissa|Helmitähti|Appelsiinikarhu|Kirsikkahyytelö|Melonikilpikonna|Tuulihattupentu|Rypäleterttu|Minttudino|Kinuskivanukas|Mangotipu|Kastepisarahylje|Vadelmamacaron|Kiwisammakko|Helmisimpukka|Laventelikaritsa','Pettynyt|Toiveikas|Riemuissaan');
  add('hu','Rejtélyes slime rendelésre',
    'Kezdőlap|Jegyzetfüzet|Rendelés felvétele|Szabad játék|Előző|Következő|Bezárás|Küldés|Újra|Húzd meg a kart|Tekerd a hajtókart|Kivétel|Üres|Titkos hozzávaló|Zárolva|Szívek|Hang|Bökd meg a slime-ot|Hozzávalók polca|Tökéletes rendelés|Új hozzávaló|Keverőkád|Egyezik|Eltér|Felfedezetlen slime|Nincs',
    'Szín|Tapintás|Illat|Csillogás|Forma|Hangulat',
    `Eperrózsaszín|Mézsárga|Égkék|Szőlőlila|Mandarinnarancs|Levélzöld|Virágrózsaszín|Óceánkék|Mentazöld|Tejcsokoládé|Krémszín|Éjlila
    Víz|Vaj|Rugalmas|Felhő|Ropogós|Cukormáz
    Eper|Méz|Citrom|Szőlő|Vanília|Csokoládé|Dinnye|Levendula
    Gyöngy|Csillagpor|Aranyfüst|Hópehely|Üveggyöngy|Ezüstpelyhek|Szivárványpor|Virágszirmok
    Felhő|Kör|Csillag|Négyzet|Állat|Virág|Kagyló|Csepp
    Mosolygós|Izgatott|Álmos|Meglepett|Durcás|Kacsintós`,
    'Nyuszi|Maci|Kiskutya|Cica|Hörcsög|Bárány|Fóka|Kiskacsa',
    'Eperfelhő|Méhecske|Citromtorta|Sarkifényzselé|Szivárványfelhő|Egyszarvú|Csokitekercs|Baracknyuszi|Áfonyakocka|Pisztáciacica|Gyöngycsillag|Narancsmaci|Cseresznyezselé|Dinnyeteknős|Krémfánkkutya|Szőlőfürt|Mentadinó|Karamellpuding|Mangócsibe|Harmatcseppfóka|Málnás macaron|Kivibéka|Gyöngykagyló|Levendulabárány','Csalódott|Bizakodó|Elragadtatott');
  add('cs','Tajemný sliz na přání',
    'Domů|Zápisník|Přijmout objednávku|Volná hra|Zpět|Dál|Zavřít|Odeslat|Znovu|Zatáhni za páku|Otoč klikou|Odebrat|Prázdné|Tajná přísada|Zamčeno|Srdíčka|Zvuk|Šťouchni do slizu|Police s přísadami|Dokonalá objednávka|Nová přísada|Míchací káď|Shoda|Neshoda|Neobjevený sliz|Žádné',
    'Barva|Hmat|Vůně|Třpyt|Tvar|Nálada',
    `Jahodově růžová|Medově žlutá|Nebesky modrá|Hroznově fialová|Mandarinková|Listově zelená|Květinově růžová|Mořská modř|Mátová|Mléčná čokoláda|Krémová|Noční fialová
    Voda|Máslo|Pružný|Obláček|Křupavý|Poleva
    Jahoda|Med|Citron|Hrozny|Vanilka|Čokoláda|Meloun|Levandule
    Perla|Hvězdný prach|Plátkové zlato|Sněhová vločka|Skleněný korálek|Stříbrné vločky|Duhový prášek|Okvětní lístky
    Oblak|Kruh|Hvězda|Čtverec|Zvířátko|Květ|Mušle|Kapka
    Usměvavý|Nadšený|Ospalý|Překvapený|Našpulený|Mrkající`,
    'Králíček|Medvěd|Štěně|Kotě|Křeček|Jehně|Tuleň|Káčátko',
    'Jahodový obláček|Včelka|Citronový koláček|Želé polární záře|Duhový oblak|Jednorožec|Čokoládová roláda|Broskvový králíček|Borůvková kostka|Pistáciová kočka|Perlová hvězda|Pomerančový medvídek|Třešňové želé|Melounová želva|Větrníkové štěně|Hrozen vína|Mátový dinosaurus|Karamelový pudink|Mangové kuřátko|Tuleník z rosy|Malinová makronka|Kiwi žabka|Perlová mušle|Levandulové jehňátko','Zklamání|Naděje|Nadšení');
  add('sk','Tajomný sliz na želanie',
    'Domov|Zápisník|Prijať objednávku|Voľná hra|Späť|Ďalej|Zavrieť|Poslať|Znova|Potiahni páku|Otoč kľukou|Odobrať|Prázdne|Tajná prísada|Zamknuté|Srdiečka|Zvuk|Šťuchni do slizu|Polica s prísadami|Dokonalá objednávka|Nová prísada|Miešacia kaďa|Zhoda|Nezhoda|Neobjavený sliz|Žiadne',
    'Farba|Hmat|Vôňa|Ligot|Tvar|Nálada',
    `Jahodovoružová|Medovožltá|Nebeská modrá|Hroznovofialová|Mandarínková|Listovozelená|Kvetinovoružová|Oceánska modrá|Mätová|Mliečna čokoláda|Krémová|Nočná fialová
    Voda|Maslo|Pružný|Obláčik|Chrumkavý|Poleva
    Jahoda|Med|Citrón|Hrozno|Vanilka|Čokoláda|Melón|Levanduľa
    Perla|Hviezdny prach|Plátkové zlato|Snehová vločka|Sklenená korálka|Strieborné vločky|Dúhový prášok|Lupienky kvetov
    Oblak|Kruh|Hviezda|Štvorec|Zvieratko|Kvet|Mušľa|Kvapka
    Usmiaty|Nadšený|Ospalý|Prekvapený|Namosúrený|Žmurkajúci`,
    'Zajačik|Medveď|Šteniatko|Mačiatko|Škrečok|Jahniatko|Tuleň|Káčatko',
    'Jahodový obláčik|Včielka|Citrónový koláčik|Želé polárnej žiary|Dúhový oblak|Jednorožec|Čokoládová roláda|Broskyňový zajačik|Čučoriedková kocka|Pistáciová mačka|Perlová hviezda|Pomarančový medvedík|Čerešňové želé|Melónová korytnačka|Veterníkové šteniatko|Strapec hrozna|Mätový dinosaurus|Karamelový puding|Mangové kuriatko|Tuleník z rosy|Malinová makarónka|Kivi žabka|Perlová mušľa|Levanduľové jahniatko','Sklamanie|Nádej|Nadšenie');
  add('ro','Slime misterios la comandă',
    'Acasă|Carnețel|Preia comanda|Joc liber|Înapoi|Înainte|Închide|Trimite|Reîncearcă|Trage maneta|Învârte manivela|Elimină|Gol|Ingredient secret|Blocat|Inimioare|Sunet|Atinge slime-ul|Raft cu ingrediente|Comandă perfectă|Ingredient nou|Cuvă de amestec|Se potrivește|Nu se potrivește|Slime nedescoperit|Niciunul',
    'Culoare|Textură|Miros|Sclipici|Formă|Dispoziție',
    `Roz de căpșună|Galben ca mierea|Albastru ceresc|Violet de strugure|Portocaliu de mandarină|Verde ca frunza|Roz de floare|Albastru oceanic|Verde mentă|Ciocolată cu lapte|Crem|Violet nocturn
    Apă|Unt|Elastic|Nor|Crocant|Glazură
    Căpșună|Miere|Lămâie|Strugure|Vanilie|Ciocolată|Pepene|Lavandă
    Perlă|Praf de stele|Foiță de aur|Fulg de nea|Mărgea de sticlă|Fulgi de argint|Praf de curcubeu|Petale
    Nor|Cerc|Stea|Pătrat|Animal|Floare|Scoică|Picătură
    Zâmbitor|Entuziasmat|Somnoros|Surprins|Îmbufnat|Face cu ochiul`,
    'Iepuraș|Urs|Cățeluș|Pisoi|Hamster|Miel|Focă|Rățușcă',
    'Nor de căpșuni|Albinuță|Tartă cu lămâie|Jeleu de auroră|Nor curcubeu|Unicorn|Ruladă de ciocolată|Iepuraș de piersică|Cub de afine|Pisică de fistic|Stea de perlă|Ursuleț de portocală|Jeleu de cireșe|Țestoasă de pepene|Cățeluș de profiterol|Ciorchine de struguri|Dinozaur de mentă|Budincă de caramel|Puișor de mango|Focă de rouă|Macaron cu zmeură|Broscuță de kiwi|Scoică de perlă|Miel de lavandă','Dezamăgit|Încrezător|Încântat');
  add('hr','Tajanstveni slime po narudžbi',
    'Početna|Bilježnica|Primi narudžbu|Slobodna igra|Natrag|Dalje|Zatvori|Pošalji|Ponovi|Povuci polugu|Okreni ručicu|Ukloni|Prazno|Tajni sastojak|Zaključano|Srca|Zvuk|Bocni slime|Polica sa sastojcima|Savršena narudžba|Novi sastojak|Posuda za miješanje|Podudara se|Ne podudara se|Neotkriveni slime|Ništa',
    'Boja|Tekstura|Miris|Sjaj|Oblik|Raspoloženje',
    `Ružičasta jagoda|Medenožuta|Nebeskoplava|Ljubičasto grožđe|Narančasta mandarina|Zelena poput lista|Cvjetnoružičasta|Oceanskoplava|Zelena metvica|Mliječna čokolada|Krem|Noćnoljubičasta
    Voda|Maslac|Elastično|Oblak|Hrskavo|Glazura
    Jagoda|Med|Limun|Grožđe|Vanilija|Čokolada|Dinja|Lavanda
    Biser|Zvjezdana prašina|Zlatni listić|Pahuljica|Staklena perlica|Srebrni listići|Dugin prah|Latice
    Oblak|Krug|Zvijezda|Kvadrat|Životinja|Cvijet|Školjka|Kapljica
    Nasmiješen|Uzbuđen|Pospan|Iznenađen|Napućen|Namiguje`,
    'Zeko|Medo|Štene|Mačić|Hrčak|Janje|Tuljan|Pačić',
    'Oblak od jagode|Pčelica|Tart od limuna|Žele polarne svjetlosti|Dugin oblak|Jednorog|Čokoladna rolada|Zeko od breskve|Kocka od borovnice|Maca od pistacije|Biserna zvijezda|Medo od naranče|Žele od trešnje|Kornjača od dinje|Štene od princes krafne|Grozd|Dinosaur od metvice|Puding od karamele|Pile od manga|Tuljan od rose|Makaron od maline|Žabica od kivija|Biserna školjka|Janje od lavande','Razočaranje|Nada|Oduševljenje');
  add('el','Μυστηριώδη σλάιμ κατά παραγγελία',
    'Αρχική|Τετράδιο|Πάρε παραγγελία|Ελεύθερο παιχνίδι|Πίσω|Επόμενο|Κλείσιμο|Αποστολή|Ξανά|Τράβα τον μοχλό|Γύρισε τη μανιβέλα|Αφαίρεση|Κενό|Κρυφό υλικό|Κλειδωμένο|Καρδιές|Ήχος|Ζούληξε το σλάιμ|Ράφι υλικών|Τέλεια παραγγελία|Νέο υλικό|Κάδος ανάμειξης|Ταιριάζει|Δεν ταιριάζει|Άγνωστο σλάιμ|Κανένα',
    'Χρώμα|Υφή|Άρωμα|Λάμψη|Σχήμα|Διάθεση',
    `Ροζ φράουλας|Μελί|Γαλάζιο ουρανού|Μοβ σταφυλιού|Πορτοκαλί μανταρινιού|Πράσινο φύλλου|Ροζ των ανθών|Μπλε ωκεανού|Πράσινο μέντας|Σοκολάτα γάλακτος|Κρεμ|Μοβ της νύχτας
    Νερό|Βούτυρο|Ελαστικό|Σύννεφο|Τραγανό|Γλάσο
    Φράουλα|Μέλι|Λεμόνι|Σταφύλι|Βανίλια|Σοκολάτα|Πεπόνι|Λεβάντα
    Μαργαριτάρι|Αστερόσκονη|Φύλλο χρυσού|Νιφάδα χιονιού|Γυάλινη χάντρα|Νιφάδες ασημιού|Σκόνη ουράνιου τόξου|Πέταλα
    Σύννεφο|Κύκλος|Αστέρι|Τετράγωνο|Ζωάκι|Λουλούδι|Κοχύλι|Σταγόνα
    Χαμογελαστό|Ενθουσιασμένο|Νυσταγμένο|Έκπληκτο|Μουτρωμένο|Κλείνει το μάτι`,
    'Κουνελάκι|Αρκούδα|Κουτάβι|Γατάκι|Χάμστερ|Αρνάκι|Φώκια|Παπάκι',
    'Φραουλένιο συννεφάκι|Μελισσούλα|Τάρτα λεμονιού|Ζελέ του σέλαος|Σύννεφο του ουράνιου τόξου|Μονόκερος|Ρολό σοκολάτας|Κουνελάκι ροδάκινο|Κυβάκι μύρτιλου|Γατάκι φιστίκι|Μαργαριταρένιο αστέρι|Αρκουδάκι πορτοκάλι|Ζελέ κεράσι|Χελωνάκι πεπόνι|Κουτάβι σουδάκι|Τσαμπί σταφύλια|Δεινοσαυράκι μέντα|Πουτίγκα καραμέλας|Κλωσόπουλο μάνγκο|Φωκάκι δροσοσταλίδα|Μακαρόν σμέουρο|Βατραχάκι ακτινίδιο|Μαργαριταρένιο κοχύλι|Αρνάκι λεβάντα','Απογοήτευση|Ελπίδα|Ενθουσιασμός');
  add('uk','Таємничі слайми на замовлення',
    'Додому|Записник|Прийняти замовлення|Вільна гра|Назад|Далі|Закрити|Надіслати|Ще раз|Потягни за важіль|Покрути ручку|Прибрати|Порожньо|Таємний складник|Замкнено|Сердечка|Звук|Тицни в слайм|Полиця складників|Ідеальне замовлення|Новий складник|Чан для змішування|Збіг|Не збігається|Невідкритий слайм|Немає',
    'Колір|Текстура|Аромат|Блиск|Форма|Настрій',
    `Полунично-рожевий|Медово-жовтий|Небесно-блакитний|Виноградно-фіолетовий|Мандариновий|Листяно-зелений|Рожевий цвіт|Океанічно-синій|М’ятний|Молочний шоколад|Кремовий|Нічний фіолет
    Вода|Масло|Пружний|Хмаринка|Хрусткий|Глазур
    Полуниця|Мед|Лимон|Виноград|Ваніль|Шоколад|Диня|Лаванда
    Перлина|Зоряний пил|Сусальне золото|Сніжинка|Скляна намистинка|Срібні пластівці|Веселковий пил|Пелюстки
    Хмаринка|Коло|Зірка|Квадрат|Звірятко|Квітка|Мушля|Крапля
    Усміхнений|Схвильований|Сонний|Здивований|Надутий|Підморгує`,
    'Кролик|Ведмідь|Цуценя|Кошеня|Хом’як|Ягня|Тюлень|Каченя',
    'Полунична хмаринка|Медоносна бджілка|Лимонний тарт|Желе «Полярне сяйво»|Веселкова хмаринка|Єдиноріг|Шоколадний рулет|Персиковий кролик|Чорничний кубик|Фісташковий котик|Перлинна зірка|Апельсиновий ведмедик|Вишневе желе|Динна черепашка|Цуценя-профітроль|Виноградне гроно|М’ятний динозавр|Карамельний пудинг|Мангове курча|Тюлень-росинка|Малиновий макарон|Жабка-ківі|Перлинна мушля|Лавандове ягня','Засмучення|Надія|Захват');
  add('ms','Slime Misteri Tempahan Khas',
    'Utama|Buku nota|Ambil pesanan|Main bebas|Sebelum|Seterusnya|Tutup|Hantar|Cuba lagi|Tarik tuil|Putar engkol|Buang|Kosong|Bahan rahsia|Terkunci|Hati|Bunyi|Cuit slime|Rak bahan|Pesanan sempurna|Bahan baharu|Tong adunan|Sepadan|Tidak sepadan|Slime belum ditemui|Tiada',
    'Warna|Tekstur|Aroma|Kilauan|Bentuk|Perasaan',
    `Merah jambu strawberi|Kuning madu|Biru langit|Ungu anggur|Jingga limau|Hijau daun|Merah jambu bunga|Biru lautan|Hijau pudina|Coklat susu|Krim|Ungu malam
    Air|Mentega|Kenyal|Awan|Rangup|Aising
    Strawberi|Madu|Lemon|Anggur|Vanila|Coklat|Melon|Lavender
    Mutiara|Debu bintang|Daun emas|Kepingan salji|Manik kaca|Serpihan perak|Serbuk pelangi|Kelopak bunga
    Awan|Bulat|Bintang|Segi empat sama|Haiwan|Bunga|Cangkerang|Titisan
    Tersenyum|Teruja|Mengantuk|Terkejut|Merajuk|Mengedip mata`,
    'Arnab|Beruang|Anak anjing|Anak kucing|Hamster|Anak biri-biri|Anjing laut|Anak itik',
    'Awan Strawberi|Lebah Madu|Tart Lemon|Jeli Aurora|Awan Pelangi|Unikorn|Gulungan Coklat|Arnab Pic|Kiub Beri Biru|Kucing Pistachio|Bintang Mutiara|Beruang Oren|Jeli Ceri|Kura-kura Melon|Anak Anjing Puf Krim|Setandan Anggur|Dinosaur Pudina|Puding Karamel|Anak Ayam Mangga|Anjing Laut Embun|Makaron Raspberi|Katak Kiwi|Cangkerang Mutiara|Anak Biri-biri Lavender','Kecewa|Penuh harapan|Gembira sekali');
  add('fil','Mahiwagang Slime na Pasadya',
    'Simula|Kuwaderno|Kumuha ng order|Malayang laro|Bumalik|Susunod|Isara|Ipadala|Ulitin|Hilahin ang pingga|Paikutin ang pihitan|Alisin|Bakante|Lihim na sangkap|Naka-lock|Mga puso|Tunog|Sundutin ang slime|Istante ng sangkap|Perpektong order|Bagong sangkap|Tangke ng paghahalo|Tugma|Di tugma|Slime na di pa natutuklasan|Wala',
    'Kulay|Tekstura|Samyo|Kislap|Hugis|Damdamin',
    `Rosas na presa|Dilaw na pulot|Asul na langit|Lilang ubas|Kahel na dalanghita|Berdeng dahon|Rosas na bulaklak|Asul na dagat|Berdeng menta|Tsokolateng may gatas|Kulay krema|Lila ng gabi
    Tubig|Mantikilya|Matalbog|Ulap|Malutong|Icing
    Presa|Pulot|Limon|Ubas|Banilya|Tsokolate|Melon|Lavender
    Perlas|Alikabok ng bituin|Palara ng ginto|Kristal ng niyebe|Butil na salamin|Piraso ng pilak|Pulbos ng bahaghari|Mga talulot
    Ulap|Bilog|Bituin|Parisukat|Hayop|Bulaklak|Kabibe|Patak
    Nakangiti|Sabik|Inaantok|Nagulat|Nakanguso|Kumikindat`,
    'Kuneho|Oso|Tuta|Kuting|Hamster|Batang tupa|Foka|Sisiw ng pato',
    'Ulap na Presa|Pukyutan|Tart na Limon|Gulamang Aurora|Ulap na Bahaghari|Unikornyo|Rolyong Tsokolate|Kunehong Milokoton|Kubong Blueberry|Pusang Pistachio|Bituing Perlas|Osong Kahel|Gulamang Seresa|Pagong na Melon|Tutang Cream Puff|Kumpol ng Ubas|Dinosauro ng Menta|Puding na Karamelo|Sisiw na Mangga|Foka ng Hamog|Macaron na Raspberry|Palakang Kiwi|Kabibeng Perlas|Tupang Lavender','Nadismaya|Umaasa|Tuwang-tuwa');
  add('bn','ফরমায়েশি রহস্য স্লাইম',
    'ঘর|খাতা|অর্ডার নাও|নিজের মতো খেলো|আগেরটি|পরেরটি|বন্ধ করো|পাঠাও|আবার|লিভার টানো|হাতল ঘোরাও|সরাও|খালি|গোপন উপকরণ|তালাবন্ধ|হৃদয়|শব্দ|স্লাইমে খোঁচা দাও|উপকরণের তাক|নিখুঁত অর্ডার|নতুন উপকরণ|মেশানোর পাত্র|মিলেছে|মেলেনি|অজানা স্লাইম|কিছু নেই',
    'রং|ছোঁয়া|ঘ্রাণ|ঝিলিক|আকার|মেজাজ',
    `স্ট্রবেরি গোলাপি|মধু হলুদ|আকাশি|আঙুর বেগুনি|কমলালেবু রং|পাতা সবুজ|ফুলেল গোলাপি|সাগর নীল|পুদিনা সবুজ|দুধ-চকলেট|ক্রিম|রাতের বেগুনি
    জল|মাখন|লাফানো|মেঘ|মচমচে|আইসিং
    স্ট্রবেরি|মধু|লেবু|আঙুর|ভ্যানিলা|চকলেট|খরমুজ|ল্যাভেন্ডার
    মুক্তো|তারার ধুলো|সোনার পাত|তুষারকণা|কাচের পুঁতি|রুপোর কুচি|রংধনু গুঁড়ো|পাপড়ি
    মেঘ|গোল|তারা|চৌকো|প্রাণী|ফুল|ঝিনুক|ফোঁটা
    হাসিমুখ|উচ্ছ্বসিত|ঘুমকাতুরে|অবাক|মুখ ভার|চোখ টেপা`,
    'খরগোশ|ভালুক|কুকুরছানা|বিড়ালছানা|হ্যামস্টার|ভেড়ার ছানা|সিল|হাঁসছানা',
    'স্ট্রবেরি মেঘ|মৌমাছি|লেবুর টার্ট|মেরুজ্যোতি জেলি|রংধনু মেঘ|ইউনিকর্ন|চকলেট রোল|পিচ খরগোশ|ব্লুবেরি ঘনক|পেস্তা বিড়াল|মুক্তো তারা|কমলা ভালুক|চেরি জেলি|খরমুজ কচ্ছপ|ক্রিম পাফ কুকুরছানা|আঙুরের থোকা|পুদিনা ডাইনোসর|ক্যারামেল পুডিং|আমের মুরগিছানা|শিশির সিল|রাস্পবেরি ম্যাকারন|কিউই ব্যাঙ|মুক্তোর ঝিনুক|ল্যাভেন্ডার ভেড়াছানা','মন খারাপ|আশায় ভরা|মহাখুশি');
  add('mr','ऑर्डरप्रमाणे गूढ स्लाइम',
    'घर|वही|ऑर्डर घ्या|मुक्त खेळ|मागे|पुढे|बंद करा|पाठवा|पुन्हा|दांडा ओढा|हातदांडा फिरवा|काढा|रिकामे|गुप्त घटक|कुलूपबंद|हृदये|आवाज|स्लाइमला टिचकी मारा|साहित्याचे कपाट|अगदी अचूक ऑर्डर|नवा घटक|मिश्रणाचे भांडे|जुळले|जुळले नाही|अजून न सापडलेला स्लाइम|काहीही नाही',
    'रंग|पोत|सुगंध|चमक|आकार|मनःस्थिती',
    `स्ट्रॉबेरी गुलाबी|मधासारखा पिवळा|आकाशी निळा|द्राक्षी जांभळा|संत्र्यासारखा नारिंगी|पानासारखा हिरवा|फुलांसारखा गुलाबी|सागरी निळा|पुदिना हिरवा|मिल्क चॉकलेट|मलई रंग|रात्रीचा जांभळा
    पाणी|लोणी|उसळणारा|ढग|कुरकुरीत|आयसिंग
    स्ट्रॉबेरी|मध|लिंबू|द्राक्ष|व्हॅनिला|चॉकलेट|खरबूज|लॅव्हेंडर
    मोती|ताऱ्यांची धूळ|सोन्याचा वर्ख|हिमकण|काचेचा मणी|चांदीचे कण|इंद्रधनुषी भुकटी|पाकळ्या
    ढग|गोल|तारा|चौकोन|प्राणी|फूल|शिंपला|थेंब
    हसरा|उत्सुक|झोपाळू|चकित|रुसलेला|डोळा मारणारा`,
    'ससा|अस्वल|कुत्र्याचे पिल्लू|मांजराचे पिल्लू|हॅमस्टर|कोकरू|सील|बदकाचे पिल्लू',
    'स्ट्रॉबेरीचा ढग|मधमाशी|लिंबाचा टार्ट|ध्रुवप्रकाश जेली|इंद्रधनुषी ढग|युनिकॉर्न|चॉकलेट रोल|पीचचा ससा|ब्लूबेरीचा ठोकळा|पिस्ता मांजर|मोत्याचा तारा|संत्र्याचे अस्वल|चेरी जेली|खरबुजाचे कासव|क्रीम पफचे पिल्लू|द्राक्षांचा घड|पुदिन्याचा डायनासोर|कॅरमेल पुडिंग|आंब्याचे पिलू|दवबिंदू सील|रास्पबेरी मॅकरॉन|किवी बेडूक|मोत्याचा शिंपला|लॅव्हेंडर कोकरू','निराश|आशावादी|खूप आनंदी');
  add('ta','உங்கள் விருப்பப்படி மர்ம ஸ்லைம்',
    'முகப்பு|குறிப்பேடு|ஆர்டரை ஏற்க|விருப்ப விளையாட்டு|முந்தையது|அடுத்தது|மூடு|அனுப்பு|மீண்டும்|நெம்புகோலை இழு|கைப்பிடியைச் சுழற்று|அகற்று|காலி|ரகசியப் பொருள்|பூட்டப்பட்டது|இதயங்கள்|ஒலி|ஸ்லைமைத் தொட்டு அழுத்து|பொருள் அலமாரி|கச்சிதமான ஆர்டர்|புதிய பொருள்|கலக்கும் தொட்டி|பொருந்தியது|பொருந்தவில்லை|இன்னும் கண்டுபிடிக்காத ஸ்லைம்|ஏதுமில்லை',
    'நிறம்|தொடுவுணர்வு|மணம்|மினுக்கு|வடிவம்|மனநிலை',
    `ஸ்ட்ராபெரி இளஞ்சிவப்பு|தேன் மஞ்சள்|வான நீலம்|திராட்சை ஊதா|கமலா ஆரஞ்சு|இலைப் பச்சை|மலர் இளஞ்சிவப்பு|கடல் நீலம்|புதினாப் பச்சை|பால் சாக்லேட்|பாலேடு நிறம்|இரவு ஊதா
    தண்ணீர்|வெண்ணெய்|துள்ளல்|மேகம்|மொறுமொறுப்பு|சர்க்கரைப் பூச்சு
    ஸ்ட்ராபெரி|தேன்|எலுமிச்சை|திராட்சை|வெனிலா|சாக்லேட்|முலாம்பழம்|லாவெண்டர்
    முத்து|விண்மீன் தூள்|தங்கத் தகடு|பனித்துகள்|கண்ணாடி மணி|வெள்ளித் துகள்கள்|வானவில் தூள்|மலரிதழ்கள்
    மேகம்|வட்டம்|நட்சத்திரம்|சதுரம்|விலங்கு|மலர்|சிப்பி|துளி
    புன்னகை|உற்சாகம்|தூக்கக் கலக்கம்|வியப்பு|சிணுங்கல்|கண் சிமிட்டல்`,
    'முயல்|கரடி|நாய்க்குட்டி|பூனைக்குட்டி|ஹாம்ஸ்டர்|ஆட்டுக்குட்டி|கடல்நாய்|வாத்துக்குஞ்சு',
    'ஸ்ட்ராபெரி மேகம்|தேனீ|எலுமிச்சை டார்ட்|துருவ ஒளி ஜெல்லி|வானவில் மேகம்|ஒற்றைக்கொம்புக் குதிரை|சாக்லேட் சுருள்|பீச் முயல்|புளூபெரி கனசதுரம்|பிஸ்தா பூனை|முத்து நட்சத்திரம்|ஆரஞ்சு கரடி|செர்ரி ஜெல்லி|முலாம்பழ ஆமை|கிரீம் பஃப் நாய்க்குட்டி|திராட்சைக் கொத்து|புதினா டைனோசர்|கேரமல் புட்டிங்|மாம்பழக் கோழிக்குஞ்சு|பனித்துளிக் கடல்நாய்|ராஸ்பெரி மக்கரோன்|கிவி தவளை|முத்துச் சிப்பி|லாவெண்டர் ஆட்டுக்குட்டி','ஏமாற்றம்|நம்பிக்கை|பேரானந்தம்');
  add('te','మీ కోరికకు తగ్గ మిస్టరీ స్లైమ్',
    'హోమ్|నోటుపుస్తకం|ఆర్డర్ తీసుకో|స్వేచ్ఛగా ఆడు|వెనక్కి|ముందుకు|మూసివేయి|పంపు|మళ్లీ|లీవర్ లాగు|పిడి తిప్పు|తీసేయి|ఖాళీ|రహస్య పదార్థం|తాళం వేసి ఉంది|హృదయాలు|శబ్దం|స్లైమ్‌ని వేలితో నొక్కు|పదార్థాల అర|అచ్చంగా కోరిన ఆర్డర్|కొత్త పదార్థం|కలిపే తొట్టి|సరిపోయింది|సరిపోలేదు|ఇంకా కనుగొనని స్లైమ్|ఏదీ లేదు',
    'రంగు|స్పర్శ|సువాసన|మెరుపు|ఆకారం|భావం',
    `స్ట్రాబెర్రీ గులాబీ|తేనె పసుపు|ఆకాశ నీలం|ద్రాక్ష ఊదా|కమలా నారింజ|ఆకు పచ్చ|పూల గులాబీ|సముద్ర నీలం|పుదీనా పచ్చ|పాల చాక్లెట్|మీగడ రంగు|రాత్రి ఊదా
    నీరు|వెన్న|ఎగిరిపడేది|మేఘం|కరకరలాడేది|ఐసింగ్
    స్ట్రాబెర్రీ|తేనె|నిమ్మ|ద్రాక్ష|వనిల్లా|చాక్లెట్|కర్బూజా|లావెండర్
    ముత్యం|నక్షత్ర ధూళి|బంగారు రేకు|మంచు తునక|గాజు పూస|వెండి తునకలు|ఇంద్రధనుస్సు పొడి|పూరేకులు
    మేఘం|వృత్తం|నక్షత్రం|చతురస్రం|జంతువు|పువ్వు|గవ్వ|చుక్క
    చిరునవ్వు|ఉత్సాహం|నిద్రమత్తు|ఆశ్చర్యం|అలక|కన్నుగీటడం`,
    'కుందేలు|ఎలుగుబంటి|కుక్కపిల్ల|పిల్లిపిల్ల|హ్యామ్‌స్టర్|గొర్రెపిల్ల|సీల్|బాతుపిల్ల',
    'స్ట్రాబెర్రీ మేఘం|తేనెటీగ|నిమ్మ టార్ట్|ధ్రువకాంతి జెల్లీ|హరివిల్లు మేఘం|యూనికార్న్|చాక్లెట్ రోల్|పీచ్ కుందేలు|బ్లూబెర్రీ ఘనం|పిస్తా పిల్లి|ముత్యపు చుక్క|నారింజ ఎలుగుబంటి|చెర్రీ జెల్లీ|కర్బూజా తాబేలు|క్రీమ్ పఫ్ కుక్కపిల్ల|ద్రాక్ష గుత్తి|పుదీనా డైనోసార్|కారమెల్ పుడింగ్|మామిడి కోడిపిల్ల|మంచుబొట్టు సీల్|రాస్‌బెర్రీ మాకరాన్|కివీ కప్ప|ముత్యపు చిప్ప|లావెండర్ గొర్రెపిల్ల','నిరాశ|ఆశ|ఎంతో ఆనందం');
  add('fa','اسلایم اسرارآمیز سفارشی',
    'خانه|دفترچه|سفارش بگیر|بازی آزاد|قبلی|بعدی|بستن|ارسال|دوباره|اهرم را بکش|دسته را بچرخان|بردار|خالی|مادهٔ پنهان|قفل است|قلب‌ها|صدا|به اسلایم تلنگر بزن|قفسهٔ مواد|سفارش بی‌نقص|مادهٔ تازه|مخزن همزن|جور است|جور نیست|اسلایم کشف‌نشده|هیچ‌کدام',
    'رنگ|بافت|رایحه|درخشش|شکل|حال‌وهوا',
    `صورتی توت‌فرنگی|زرد عسلی|آبی آسمانی|بنفش انگوری|نارنجی نارنگی|سبز برگی|صورتی شکوفه|آبی اقیانوسی|سبز نعنایی|شکلات شیری|کرم|بنفش شب
    آب|کره|فنری|ابر|ترد|روکش شکری
    توت‌فرنگی|عسل|لیمو|انگور|وانیل|شکلات|طالبی|اسطوخودوس
    مروارید|غبار ستاره|ورق طلا|دانهٔ برف|مهرهٔ شیشه‌ای|پولک نقره‌ای|پودر رنگین‌کمان|گلبرگ
    ابر|دایره|ستاره|مربع|جانور|گل|صدف|قطره
    خندان|هیجان‌زده|خواب‌آلود|غافلگیر|لب‌ورچیده|چشمک‌زن`,
    'خرگوش|خرس|توله‌سگ|بچه‌گربه|همستر|بره|فک|جوجه‌اردک',
    'ابر توت‌فرنگی|زنبور عسل|تارت لیمویی|ژلهٔ شفق قطبی|ابر رنگین‌کمانی|تک‌شاخ|رولت شکلاتی|خرگوش هلویی|مکعب بلوبری|گربهٔ پسته‌ای|ستارهٔ مرواریدی|خرس پرتقالی|ژلهٔ گیلاسی|لاک‌پشت طالبی|توله‌سگ نون‌خامه‌ای|خوشهٔ انگور|دایناسور نعنایی|پودینگ کاراملی|جوجهٔ انبه‌ای|فک شبنمی|ماکارون تمشکی|قورباغهٔ کیوی|صدف مرواریدی|برهٔ اسطوخودوس','دلخور|امیدوار|ذوق‌زده');
  add('he','סליים מסתורי בהזמנה אישית',
    'בית|מחברת|קבלת הזמנה|משחק חופשי|הקודם|הבא|סגירה|שליחה|שוב|למשוך בידית|לסובב את הארכובה|הסרה|ריק|מרכיב סודי|נעול|לבבות|צליל|לגעת בסליים באצבע|מדף המרכיבים|הזמנה מושלמת|מרכיב חדש|מכל ערבוב|מתאים|לא מתאים|סליים שטרם התגלה|ללא',
    'צבע|מרקם|ניחוח|נצנוץ|צורה|מצב רוח',
    `ורוד תות|צהוב דבש|כחול שמיים|סגול ענבים|כתום מנדרינה|ירוק עלים|ורוד פריחה|כחול אוקיינוס|ירוק מנטה|שוקולד חלב|שמנת|סגול לילי
    מים|חמאה|קפיצי|ענן|פריך|זיגוג
    תות|דבש|לימון|ענבים|וניל|שוקולד|מלון|לבנדר
    פנינה|אבק כוכבים|עלה זהב|פתית שלג|חרוז זכוכית|פתיתי כסף|אבקת קשת|עלי כותרת
    ענן|עיגול|כוכב|ריבוע|חיה|פרח|צדף|טיפה
    מחייך|נרגש|ישנוני|מופתע|זעפן|קורץ`,
    'ארנב|דוב|כלבלב|חתלתול|אוגר|טלה|כלב ים|ברווזון',
    'ענן תות|דבורת דבש|טארט לימון|ג׳לי הזוהר הצפוני|ענן הקשת|חד־קרן|רולדת שוקולד|ארנב אפרסק|קוביית אוכמניות|חתול פיסטוק|כוכב פנינה|דוב תפוז|ג׳לי דובדבן|צב מלון|כלבלב פחזנית|אשכול ענבים|דינוזאור מנטה|פודינג קרמל|אפרוח מנגו|כלב ים מטל|מקרון פטל|צפרדע קיווי|צדף פנינה|טלה לבנדר','מאוכזב|מלא תקווה|מאושר');
  add('ur','آپ کی پسند کا پراسرار سلائم',
    'گھر|نوٹ بک|آرڈر لیں|آزاد کھیل|پچھلا|اگلا|بند کریں|بھیجیں|دوبارہ|لیور کھینچیں|ہتھی گھمائیں|ہٹائیں|خالی|خفیہ جزو|مقفل|دل|آواز|سلائم کو انگلی لگائیں|اجزا کا شیلف|بہترین آرڈر|نیا جزو|ملانے کا حوض|میل کھاتا ہے|میل نہیں کھاتا|اب تک چھپا سلائم|کوئی نہیں',
    'رنگ|بناوٹ|خوشبو|چمک|شکل|مزاج',
    `اسٹرابیری گلابی|شہد جیسا پیلا|آسمانی نیلا|انگوری جامنی|کینو نارنجی|پتوں جیسا سبز|پھولوں جیسا گلابی|سمندری نیلا|پودینے جیسا سبز|دودھ والی چاکلیٹ|کریمی|رات کا جامنی
    پانی|مکھن|اچھلتا ہوا|بادل|کرکرا|آئسنگ
    اسٹرابیری|شہد|لیموں|انگور|ونیلا|چاکلیٹ|خربوزہ|لیونڈر
    موتی|ستاروں کی دھول|سونے کا ورق|برف کا پھول|شیشے کا منکا|چاندی کے ذرے|قوس قزح کا سفوف|پنکھڑیاں
    بادل|گول|ستارہ|چوکور|جانور|پھول|سیپی|بوند
    مسکراتا|پرجوش|اونگھتا|حیران|منہ پھلائے|آنکھ مارتا`,
    'خرگوش|ریچھ|پلا|بلی کا بچہ|ہیمسٹر|میمنا|سیل|بطخ کا بچہ',
    'اسٹرابیری کا بادل|شہد کی مکھی|لیموں کا ٹارٹ|قطبی روشنی کی جیلی|قوس قزح کا بادل|یونی کارن|چاکلیٹ رول|آڑو والا خرگوش|بلو بیری کا مکعب|پستے والی بلی|موتی کا ستارہ|سنگترے والا ریچھ|چیری جیلی|خربوزے والا کچھوا|کریم پف کا پلا|انگور کا گچھا|پودینے والا ڈائنوسار|کیریمل پڈنگ|آم والا چوزہ|شبنمی سیل|راسبیری میکارون|کیوی والا مینڈک|موتی کی سیپی|لیونڈر والا میمنا','مایوس|پرامید|بہت خوش');
  add('ca','Slime misteriós per encàrrec',
    'Inici|Quadern|Accepta una comanda|Joc lliure|Enrere|Endavant|Tanca|Envia|Torna-hi|Estira la palanca|Gira la maneta|Treu|Buit|Ingredient secret|Bloquejat|Cors|So|Toca el slime|Prestatge d’ingredients|Comanda perfecta|Ingredient nou|Cubeta de barreja|Coincideix|No coincideix|Slime per descobrir|Cap',
    'Color|Tacte|Aroma|Brillantor|Forma|Humor',
    `Rosa maduixa|Groc mel|Blau cel|Porpra de raïm|Taronja mandarina|Verd fulla|Rosa de flor|Blau oceà|Verd menta|Xocolata amb llet|Crema|Violeta nocturn
    Aigua|Mantega|Elàstic|Núvol|Cruixent|Glaça
    Maduixa|Mel|Llimona|Raïm|Vainilla|Xocolata|Meló|Lavanda
    Perla|Pols d’estrelles|Pa d’or|Floc de neu|Dena de vidre|Flocs de plata|Pols d’arc de Sant Martí|Pètals
    Núvol|Cercle|Estrella|Quadrat|Animal|Flor|Petxina|Gota
    Somrient|Engrescat|Adormit|Sorprès|Emmurriat|Fent l’ullet`,
    'Conill|Os|Cadell|Gatet|Hàmster|Xai|Foca|Aneguet',
    'Núvol de maduixa|Abella de la mel|Tartaleta de llimona|Gelatina d’aurora|Núvol d’arc de Sant Martí|Unicorn|Rotlle de xocolata|Conillet de préssec|Cub de nabius|Gat de festuc|Estrella de perla|Osset de taronja|Gelatina de cirera|Tortuga de meló|Cadell de lionesa|Gotim de raïm|Dinosaure de menta|Púding de caramel|Pollet de mango|Foca de rosada|Macarró de gerds|Granota de kiwi|Petxina de perla|Xai de lavanda','Decebut|Esperançat|Encantat');
  add('pl','Tajemniczy slime na zamówienie',
    'Start|Notatnik|Przyjmij zamówienie|Swobodna gra|Wstecz|Dalej|Zamknij|Wyślij|Od nowa|Pociągnij dźwignię|Zakręć korbką|Usuń|Puste|Tajny składnik|Zablokowane|Serduszka|Dźwięk|Szturchnij slime|Półka ze składnikami|Idealne zamówienie|Nowy składnik|Kadź do mieszania|Pasuje|Nie pasuje|Nieodkryty slime|Brak',
    'Kolor|Faktura|Zapach|Blask|Kształt|Nastrój',
    `Truskawkowy róż|Miodowa żółć|Błękit nieba|Winogronowy fiolet|Mandarynkowy pomarańcz|Liściasta zieleń|Kwiatowy róż|Błękit oceanu|Miętowy|Mleczna czekolada|Kremowy|Nocny fiolet
    Woda|Masło|Sprężysty|Chmurka|Chrupiący|Lukier
    Truskawka|Miód|Cytryna|Winogrono|Wanilia|Czekolada|Melon|Lawenda
    Perła|Gwiezdny pył|Złoty płatek|Śnieżynka|Szklany koralik|Srebrne płatki|Tęczowy pył|Płatki kwiatów
    Chmurka|Koło|Gwiazda|Kwadrat|Zwierzątko|Kwiat|Muszla|Kropla
    Uśmiechnięty|Podekscytowany|Śpiący|Zaskoczony|Naburmuszony|Mrugający`,
    'Królik|Miś|Szczeniak|Kociak|Chomik|Jagnię|Foka|Kaczątko',
    'Truskawkowa chmurka|Pszczółka|Tarta cytrynowa|Galaretka zorzy polarnej|Tęczowa chmurka|Jednorożec|Rolada czekoladowa|Brzoskwiniowy królik|Jagodowa kostka|Pistacjowy kot|Perłowa gwiazda|Pomarańczowy miś|Wiśniowa galaretka|Melonowy żółw|Ptysiowy szczeniak|Kiść winogron|Miętowy dinozaur|Karmelowy budyń|Pisklę mango|Foka z kropel rosy|Malinowy makaronik|Żabka kiwi|Perłowa muszla|Lawendowe jagnię','Rozczarowanie|Nadzieja|Zachwyt');
  add('hi','आपकी पसंद का रहस्यमयी स्लाइम',
    'होम|नोटबुक|ऑर्डर लें|खुलकर खेलें|पीछे|आगे|बंद करें|भेजें|फिर से|लीवर खींचें|हत्था घुमाएँ|हटाएँ|खाली|गुप्त सामग्री|ताला लगा है|दिल|आवाज़|स्लाइम को उँगली से दबाएँ|सामग्री की शेल्फ़|एकदम सही ऑर्डर|नई सामग्री|मिश्रण का टब|मेल खाया|मेल नहीं खाया|अनदेखा स्लाइम|कोई नहीं',
    'रंग|बनावट|खुशबू|चमक|आकार|मिज़ाज',
    `स्ट्रॉबेरी गुलाबी|शहद पीला|आसमानी नीला|अंगूरी बैंगनी|कीनू नारंगी|पत्तों जैसा हरा|फूलों जैसा गुलाबी|समुद्री नीला|पुदीना हरा|मिल्क चॉकलेट|क्रीम|रात का बैंगनी
    पानी|मक्खन|उछालदार|बादल|कुरकुरा|आइसिंग
    स्ट्रॉबेरी|शहद|नींबू|अंगूर|वनीला|चॉकलेट|खरबूजा|लैवेंडर
    मोती|तारों की धूल|सोने का वर्क|हिमकण|काँच का मनका|चाँदी के कण|इंद्रधनुषी चूर्ण|पंखुड़ियाँ
    बादल|गोला|तारा|चौकोर|जानवर|फूल|सीपी|बूँद
    मुस्कुराता|उत्साहित|उनींदा|हैरान|मुँह फुलाए|आँख मारता`,
    'खरगोश|भालू|पिल्ला|बिल्ली का बच्चा|हैम्स्टर|मेमना|सील|बत्तख का बच्चा',
    'स्ट्रॉबेरी बादल|मधुमक्खी|नींबू टार्ट|ध्रुवीय रोशनी की जेली|इंद्रधनुषी बादल|यूनिकॉर्न|चॉकलेट रोल|आड़ू का खरगोश|ब्लूबेरी का घन|पिस्ता बिल्ली|मोती का तारा|संतरे का भालू|चेरी जेली|खरबूजे का कछुआ|क्रीम पफ़ पिल्ला|अंगूर का गुच्छा|पुदीना डायनासोर|कैरमल पुडिंग|आम का चूज़ा|ओस की सील|रास्पबेरी मैकरॉन|कीवी मेंढक|मोती की सीपी|लैवेंडर मेमना','मायूस|उम्मीद से भरा|बेहद खुश');
  let forced = new URLSearchParams(location.search).get('lang');
  if (!forced) {
    try { forced = localStorage.getItem('slime-lang'); } catch {}
  }
  const preferences = forced ? [forced] : navigator.languages?.length ? navigator.languages : [navigator.language];
  let language = 'en';
  for (const preference of preferences) {
    const tag = String(preference).toLowerCase(), base = tag.split('-')[0];
    if (base === 'zh') { language = /hant|tw|hk|mo/.test(tag) ? 'zh-Hant' : 'zh-Hans'; break }
    if (base === 'pt') { language = 'pt-BR'; break }
    if (base === 'tl') { language = 'fil'; break }
    if (base === 'no') { language = 'nb'; break }
    if (base === 'iw') { language = 'he'; break }
    if (Object.hasOwn(locales, base)) { language = base; break }
  }
  document.documentElement.lang = language;
  document.documentElement.dir = ['ar', 'fa', 'he', 'ur'].includes(language) ? 'rtl' : 'ltr';
  return locales[language]
})();
