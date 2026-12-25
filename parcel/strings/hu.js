'use strict';
const strings = {
  "title": "Nyálkaposta",
  "bear": "Postásmaci",
  "skip": "Átugrás",
  "dispatch": "Indulás",
  "next": "Tovább",
  "book": "Levelek",
  "empty": "Még nem jött levél.",
  "home": "Kezdőlap",
  "jelly": "Zselé",
  "pause": "Szünet",
  "room": "A nyálkák csomagolója",
  "board": "Dobozok, futószalag és kosarak",
  "route": "Útvonal",
  "sent": "Elküldve {n} / {total}",
  "resume": "Folytatás",
  "adReward": "Reklámért · {reward}",
  "retry": "Újra",
  "map": "Útvonaltérkép",
  "album": "Képeslapalbum",
  "soundOn": "Hang be",
  "soundOff": "Hang ki",
  "endless": "Végtelen út",
  "close": "Bezárás",
  "seasonOff": "Évszakfény ki",
  "seasonOn": "Évszakfény be",
  "result": "A szállítás eredménye",
  "olli": "Olli",
  "arrival": "A szigetünkön túl is sokan vágynak egy saját kis nyálkára! Csomagoljunk?",
  "regions": [
    {
      "name": "Az erdei iskola tanítója",
      "short": "Erdőfalva",
      "lines": [
        "Ma padtársat választanak az erdei iskolában.",
        "A hátsó sor csendes kisdiákja két padot is kifényesített.",
        "Az egyik egy új, rezgő-mozgó barátra vár."
      ],
      "letter": "Az új diákunk felpattant a padra. Tudjátok, ki nevetett először? A csendes kisdiák a hátsó sorból!"
    },
    {
      "name": "Nagyi a világítótoronyban",
      "short": "Fényöböl",
      "lines": [
        "A világítótorony tetején két teáscsésze áll egymás mellett.",
        "Nagyi örülne egy társnak az éjszakai őrségben.",
        "Induljunk, mielőtt a fény újra körbeér!"
      ],
      "letter": "Az éjjel hét fényt számoltunk meg a tengeren a kis barátommal."
    },
    {
      "name": "Hófalva péksége",
      "short": "Hófalva",
      "lines": [
        "Térdig ér a hó, de a pékség kéménye csak úgy ontja a meleget.",
        "Hajnalban a pék egyedül dagasztja a tésztát.",
        "„De jó lenne beszélgetni valakivel, amíg megkel!”"
      ],
      "letter": "Ma olyan kerek lett a kenyér, mint egy kis nyálka pofija."
    },
    {
      "name": "A dombtető csillagvizsgálója",
      "short": "Csillagdomb",
      "lines": [
        "A dombtetőn névtelen csillagok térképe hever.",
        "Egyedül nehéz összekötni a pontokat.",
        "Vajon ki férne el a távcső melletti kispárnán?"
      ],
      "letter": "A barátom a mancsával mutatta a csillagokat. Összekötöttem őket, és egy maci nézett vissza rám!"
    },
    {
      "name": "A felhők postája",
      "short": "Felhőposta",
      "lines": [
        "Halmokban állnak a köszönőlevelek a Felhőpostán.",
        "Magának a postának mégsem jött még soha csomagja.",
        "Ma írjuk a posta nevét a dobozra!"
      ],
      "letter": "Láttátok volna a mosolyunkat, amikor elolvastuk a címzést! Most mi hozunk nektek levelet."
    }
  ],
  "ports": [
    "Világítótorony-sziget",
    "Ibolyadomb",
    "Mentaállomás",
    "Mandarinliget",
    "Csillagdomb",
    "Homoksziget",
    "Tavirózsás tó",
    "Holdfénykikötő",
    "Napraforgó",
    "Virágvár",
    "Fakunyhó",
    "Szirtkikötő",
    "Kagylókapu",
    "Teaföldek",
    "Lámpáskikötő",
    "Kristálybarlang",
    "Vízeséssziget",
    "Alkonykapu",
    "Pálmasziget",
    "Indakapu",
    "Üvegkert",
    "Könyvesbolt-kikötő",
    "Csillaglabirintus",
    "Égi vár"
  ],
  "brand": "NYÁLKAPOSTA",
  "routeNumber": "{route} {n}",
  "albumCount": "{icon} {n}/24"
};
