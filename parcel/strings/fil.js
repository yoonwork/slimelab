'use strict';
const strings = {
  "title": "Padalang Slime",
  "bear": "Osong Kartero",
  "skip": "Laktawan",
  "dispatch": "Alis na",
  "next": "Susunod",
  "book": "Mga sulat",
  "empty": "Wala pang sulat.",
  "home": "Simula",
  "jelly": "Gulaman",
  "pause": "Pahinga",
  "room": "Pagawaan ng pakete ng slime",
  "board": "Mga kahon ng order, conveyor at mga basket",
  "route": "Ruta",
  "sent": "Naipadala {n} / {total}",
  "resume": "Ituloy",
  "adReward": "Manood ng ad · {reward}",
  "retry": "Ulitin",
  "map": "Mapa ng ruta",
  "album": "Album ng postkard",
  "soundOn": "Buksan ang tunog",
  "soundOff": "Patayin ang tunog",
  "endless": "Walang-hanggang ruta",
  "close": "Isara",
  "seasonOff": "Ilaw ng panahon: patay",
  "seasonOn": "Ilaw ng panahon: bukas",
  "result": "Resulta ng padala",
  "olli": "Oli",
  "arrival": "Ang dami palang may gustong mag-alaga ng slime sa labas ng isla natin! Magbalot na tayo?",
  "regions": [
    {
      "name": "Guro sa paaralan sa gubat",
      "short": "Nayon sa Gubat",
      "lines": [
        "Pipili na ng katabi ang mga bata sa paaralan sa gubat.",
        "Dalawang mesa ang pinakintab ng tahimik na bata sa likod.",
        "Para sa bago niyang kaibigang kumikendeng ang isa."
      ],
      "letter": "Tumalon sa mesa ang bago naming kaklase. Hulaan ninyo kung sino ang unang tumawa! Ang tahimik na bata sa likod!"
    },
    {
      "name": "Lola sa parola",
      "short": "Look ng Parola",
      "lines": [
        "Sa tuktok ng parola, magkatabi ang dalawang tasa ng tsaa.",
        "Gusto ni Lola ng kasama sa pagbabantay sa gabi.",
        "Alis na tayo bago muling umikot ang ilaw."
      ],
      "letter": "Pitong ilaw sa dagat ang nabilang namin ng munting kaibigan ko kagabi."
    },
    {
      "name": "Panaderya sa Nayong Niyebe",
      "short": "Nayong Niyebe",
      "lines": [
        "Hanggang tuhod ang niyebe, pero mainit pa rin ang tsimenea ng panaderya.",
        "Mag-isang nagmamasa ang panadero tuwing madaling-araw.",
        "“Sana may makuwentuhan ako habang umaalsa ang masa.”"
      ],
      "letter": "Umbok na parang pisngi ng slime ang tinapay namin ngayon."
    },
    {
      "name": "Obserbatoryo sa burol",
      "short": "Burol ng mga Bituin",
      "lines": [
        "Sa burol ay may mapa ng mga bituing wala pang pangalan.",
        "Mahirap silang pagdugtungin nang mag-isa.",
        "Sino kaya ang kasya sa munting unan sa tabi ng teleskopyo?"
      ],
      "letter": "Itinuro ng kaibigan ko ang mga bituin gamit ang munting paa niya. Pinagdugtong ko ang mga ito at may sumilip na oso!"
    },
    {
      "name": "Koreo sa ulap",
      "short": "Koreo ng Ulap",
      "lines": [
        "Bunton ang mga liham ng pasasalamat sa Koreo ng Ulap.",
        "Pero wala pang paketeng dumating para sa mismong koreo.",
        "Pangalan naman nila ang isulat natin sa kahon ngayon."
      ],
      "letter": "Ang laki ng ngiti namin nang mabasa namin ang pangalan namin! Kami naman ang maghahatid ng mga liham."
    }
  ],
  "ports": [
    "Isla ng Parola",
    "Burol ng Biyoleta",
    "Estasyon ng Menta",
    "Halamanan ng Dalandan",
    "Burol ng mga Bituin",
    "Islang Buhangin",
    "Lawa ng Liryo",
    "Daungan ng Buwan",
    "Mirasol",
    "Kastilyo ng Bulaklak",
    "Bahay sa Puno",
    "Daungan sa Bangin",
    "Pinto ng Kabibe",
    "Taniman ng Tsaa",
    "Daungan ng Parol",
    "Kuweba ng Kristal",
    "Isla ng Talon",
    "Pinto ng Takipsilim",
    "Isla ng Palma",
    "Pinto ng Baging",
    "Harding Salamin",
    "Daungan ng Tindahan ng Aklat",
    "Labirinto ng Bituin",
    "Kastilyo sa Langit"
  ],
  "brand": "PADALANG SLIME",
  "routeNumber": "{route} {n}",
  "albumCount": "{icon} {n}/24"
};
