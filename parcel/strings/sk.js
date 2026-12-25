'use strict';
const strings = {
  "title": "Slizíková pošta",
  "bear": "Medveď poštár",
  "skip": "Preskočiť",
  "dispatch": "Vyraziť",
  "next": "Ďalej",
  "book": "Listy",
  "empty": "Zatiaľ žiadne listy.",
  "home": "Domov",
  "jelly": "Želé",
  "pause": "Pauza",
  "room": "Baliareň slizíkov",
  "board": "Škatule na objednávky, pás a košíky",
  "route": "Trasa",
  "sent": "Odoslané {n} / {total}",
  "resume": "Pokračovať",
  "adReward": "Za reklamu · {reward}",
  "retry": "Skúsiť znova",
  "map": "Mapa trás",
  "album": "Album pohľadníc",
  "soundOn": "Zapnúť zvuk",
  "soundOff": "Vypnúť zvuk",
  "endless": "Nekonečná trasa",
  "close": "Zavrieť",
  "seasonOff": "Sezónna žiara vyp.",
  "seasonOn": "Sezónna žiara zap.",
  "result": "Výsledky rozvozu",
  "olli": "Oli",
  "arrival": "Aj za naším ostrovom túži veľa ľudí po vlastnom slizíkovi! Pustíme sa do balenia?",
  "regions": [
    {
      "name": "Pani učiteľka z lesnej školy",
      "short": "Lesná dedinka",
      "lines": [
        "Dnes si v lesnej škole vyberajú, kto s kým bude sedieť.",
        "Tiché dieťa v poslednom rade vyleštilo dva stolíky.",
        "Jeden čaká na nového kamaráta, čo sa trošku chveje ako želé."
      ],
      "letter": "Náš nový žiačik poskočil na lavici. A kto sa zasmial prvý? Tiché dieťa vzadu!"
    },
    {
      "name": "Starká z majáka",
      "short": "Majáková zátoka",
      "lines": [
        "Hore v majáku stoja vedľa seba dve šálky čaju.",
        "Starká by na nočnej hliadke rada mala spoločnosť.",
        "Vyrazme, kým sa svetlo znova otočí."
      ],
      "letter": "V noci sme s malým kamarátom narátali na mori sedem svetielok."
    },
    {
      "name": "Pekáreň v Snežnej vsi",
      "short": "Snežná ves",
      "lines": [
        "Sneh siaha po kolená, no komín pekárne stále hreje.",
        "Na svitaní pekár sám miesi cesto.",
        "„Kiežby som sa mal s kým porozprávať, kým vykysne.“"
      ],
      "letter": "Dnes nám chlebík narástol ako líčka malého slizíka."
    },
    {
      "name": "Hvezdáreň na kopci",
      "short": "Hviezdny vŕšok",
      "lines": [
        "Na kopci leží mapa hviezd bez mien.",
        "Osamote sa hviezdy ťažko spájajú.",
        "Kto sa zmestí na vankúšik pri ďalekohľade?"
      ],
      "letter": "Kamarát mi labkou ukázal hviezdy. Pospájal som ich a vykukol medveď!"
    },
    {
      "name": "Pošta v oblakoch",
      "short": "Obláčiková pošta",
      "lines": [
        "Na obláčikovej pošte sa kopia ďakovné listy.",
        "Samotná pošta však ešte nikdy nedostala balíček.",
        "Dnes na škatuľu napíšeme jej meno."
      ],
      "letter": "Keby ste videli tie úsmevy, keď sme si prečítali adresu! Teraz vám budeme nosiť listy my."
    }
  ],
  "ports": [
    "Ostrov majáka",
    "Fialkový vrch",
    "Mätová stanica",
    "Mandarínkový sad",
    "Hviezdny vŕšok",
    "Pieskový ostrov",
    "Leknové jazierko",
    "Mesačný prístav",
    "Slnečnica",
    "Kvetinový hrad",
    "Domček na strome",
    "Prístav pod útesom",
    "Mušľová brána",
    "Čajové polia",
    "Lampášový prístav",
    "Krištáľová jaskyňa",
    "Ostrov vodopádov",
    "Brána súmraku",
    "Palmový ostrov",
    "Brána z lian",
    "Sklenená záhrada",
    "Prístav kníhkupectva",
    "Hviezdne bludisko",
    "Nebeský hrad"
  ],
  "brand": "SLIZÍKOVÁ POŠTA",
  "routeNumber": "{route} {n}",
  "albumCount": "{icon} {n}/24"
};
