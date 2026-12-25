'use strict';
const strings = {
  "title": "Slime Postası",
  "bear": "Postacı Ayı",
  "skip": "Atla",
  "dispatch": "Yola çık",
  "next": "İleri",
  "book": "Mektuplar",
  "empty": "Henüz mektup gelmedi.",
  "home": "Ana sayfa",
  "jelly": "Jöle",
  "pause": "Duraklat",
  "room": "Slime paketleme odası",
  "board": "Sipariş kutuları, taşıma bandı ve sepetler",
  "route": "Rota",
  "sent": "Giden {n} / {total}",
  "resume": "Devam et",
  "adReward": "Reklam izle · {reward}",
  "retry": "Yeniden başla",
  "map": "Rota haritası",
  "album": "Kartpostal albümü",
  "soundOn": "Sesi aç",
  "soundOff": "Sesi kapat",
  "endless": "Sonsuz rota",
  "close": "Kapat",
  "seasonOff": "Mevsim ışığı kapalı",
  "seasonOn": "Mevsim ışığı açık",
  "result": "Teslimat sonucu",
  "olli": "Oli",
  "arrival": "Adamızın ötesinde bir slime dostunun yolunu gözleyen ne çok kişi var! Haydi, paket başına!",
  "regions": [
    {
      "name": "Orman köyünün öğretmeni",
      "short": "Orman Köyü",
      "lines": [
        "Bugün okulda herkes ilk sıra arkadaşını seçiyor.",
        "En arkadaki sessiz çocuk iki sırayı da silip parlatmış.",
        "Yanındaki yeri yumuşacık yeni arkadaşına ayırmış."
      ],
      "letter": "Yeni öğrencimiz sırada bir hopladı, ilk gülen bizim sessiz çocuk oldu."
    },
    {
      "name": "Fenerci nine",
      "short": "Fener Köyü",
      "lines": [
        "Fenerin tepesinde hep iki fincan durur.",
        "Nine gece denizini birlikte seyredeceği bir dost bekliyor.",
        "Işık bir tur atmadan yola koyulalım!"
      ],
      "letter": "Dün gece minik dostumla tam yedi geminin ışığını saydık."
    },
    {
      "name": "Kar köyünün fırını",
      "short": "Kar Köyü",
      "lines": [
        "Kar diz boyu, ama fırının bacası sıcacık.",
        "Fırıncı her şafak vakti hamurunu tek başına yoğuruyor.",
        "“Mayalanırken iki çift laf edecek biri olsa!” diyor."
      ],
      "letter": "Bugün ekmekler slime yanağı gibi pofuduk oldu."
    },
    {
      "name": "Tepedeki gözlemevi",
      "short": "Yıldız Tepesi",
      "lines": [
        "Tepede isimsiz yıldızlarla dolu bir harita var.",
        "İnsan tek başınayken yıldızları birleştirmekte zorlanıyor.",
        "Teleskobun yanında minik bir dosta göre bir minder var."
      ],
      "letter": "Dostum patisiyle yıldızları gösterdi. Noktaları birleştirince bir ayı yüzü çıktı!"
    },
    {
      "name": "Bulutların postanesi",
      "short": "Bulut Postası",
      "lines": [
        "Bulut Postası’nda teşekkür mektupları dağ gibi.",
        "Ama postanenin kendisine hiç paket gelmemiş.",
        "Bugün alıcı yerine onun adını yazalım."
      ],
      "letter": "Kutuda kendi adımızı görünce yüzümüz güldü. Artık cevapları getirme sırası bizde!"
    }
  ],
  "ports": [
    "Fener Adası",
    "Mor Tepe",
    "Nane İstasyonu",
    "Mandalina Bahçesi",
    "Yıldız Tepesi",
    "Kum Adası",
    "Nilüfer Göleti",
    "Ay Işığı Limanı",
    "Ayçiçeği",
    "Çiçek Şatosu",
    "Ağaç Ev",
    "Uçurum Limanı",
    "Denizkabuğu Kapısı",
    "Çay Tarlası",
    "Fener Limanı",
    "Kristal Mağara",
    "Şelale Adası",
    "Günbatımı Kapısı",
    "Palmiye Adası",
    "Sarmaşık Kapısı",
    "Cam Bahçe",
    "Kitapçı Limanı",
    "Yıldız Labirenti",
    "Gök Şatosu"
  ],
  "brand": "SLİME POSTASI",
  "routeNumber": "{route} {n}",
  "albumCount": "{icon} {n}/24"
};
