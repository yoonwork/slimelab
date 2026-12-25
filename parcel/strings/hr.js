'use strict';
const strings = {
  "title": "Sluzava pošta",
  "bear": "Medo poštar",
  "skip": "Preskoči",
  "dispatch": "Kreni",
  "next": "Dalje",
  "book": "Pisma",
  "empty": "Još nema pisama.",
  "home": "Početna",
  "jelly": "Žele",
  "pause": "Pauza",
  "room": "Pakirnica za sluziće",
  "board": "Kutije za narudžbe, pokretna traka i košare",
  "route": "Ruta",
  "sent": "Poslano {n} / {total}",
  "resume": "Nastavi",
  "adReward": "Pogledaj oglas · {reward}",
  "retry": "Pokušaj opet",
  "map": "Karta ruta",
  "album": "Album razglednica",
  "soundOn": "Uključi zvuk",
  "soundOff": "Isključi zvuk",
  "endless": "Beskrajna ruta",
  "close": "Zatvori",
  "seasonOff": "Sezonski sjaj iskl.",
  "seasonOn": "Sezonski sjaj ukl.",
  "result": "Rezultat dostave",
  "olli": "Oli",
  "arrival": "I izvan našeg otoka mnogi žele svog malog sluzića! Hoćemo li početi pakirati?",
  "regions": [
    {
      "name": "Učiteljica iz šumske škole",
      "short": "Šumsko selo",
      "lines": [
        "Danas u šumskoj školi svatko bira s kim će sjediti.",
        "Tiho dijete iz zadnjeg reda ulaštilo je dvije klupe.",
        "Jedna čeka novog prijatelja koji se malo ljuljuška."
      ],
      "letter": "Naš novi učenik poskočio je na klupi. Znate li tko se prvi nasmijao? Tiho dijete iz zadnjeg reda!"
    },
    {
      "name": "Baka u svjetioniku",
      "short": "Uvala svjetionika",
      "lines": [
        "Na vrhu svjetionika jedna uz drugu stoje dvije šalice čaja.",
        "Baka bi rado imala društvo na noćnoj straži.",
        "Krenimo prije nego što svjetlo opet obiđe krug."
      ],
      "letter": "Sinoć smo moj mali prijatelj i ja izbrojili sedam svjetala na moru."
    },
    {
      "name": "Pekarnica u Snježnom Selu",
      "short": "Snježno Selo",
      "lines": [
        "Snijeg seže do koljena, a dimnjak pekarnice i dalje grije.",
        "Pekar u zoru sam mijesi tijesto.",
        "„Baš bih volio s nekim čavrljati dok se diže.”"
      ],
      "letter": "Kruščići su danas narasli poput obraščića malog sluzića."
    },
    {
      "name": "Zvjezdarnica na brdu",
      "short": "Zvjezdano brdo",
      "lines": [
        "Na vrhu brda leži karta bezimenih zvijezda.",
        "Teško ih je povezati kad si sam.",
        "Tko bi stao na jastučić kraj teleskopa?"
      ],
      "letter": "Moj je prijatelj šapicom pokazao zvijezde. Spojio sam ih i ugledao medu!"
    },
    {
      "name": "Pošta na oblacima",
      "short": "Pošta oblaka",
      "lines": [
        "U Pošti oblaka gomilaju se pisma zahvale.",
        "A sama pošta nikad nije dobila paket.",
        "Danas ćemo na kutiju napisati njezino ime."
      ],
      "letter": "Da ste samo vidjeli naše osmijehe kad smo pročitali adresu! Sad je na nama red da vam donosimo pisma."
    }
  ],
  "ports": [
    "Otok svjetionika",
    "Brdo ljubičica",
    "Postaja metvice",
    "Mandarinski gaj",
    "Zvjezdano brdo",
    "Pješčani otok",
    "Jezerce lopoča",
    "Mjesečeva luka",
    "Suncokret",
    "Cvjetni dvorac",
    "Kućica na stablu",
    "Luka pod liticom",
    "Vrata školjki",
    "Polja čaja",
    "Luka svjetiljki",
    "Kristalna špilja",
    "Otok slapova",
    "Vrata zalaska",
    "Otok palmi",
    "Vrata povijuša",
    "Stakleni vrt",
    "Luka knjižare",
    "Zvjezdani labirint",
    "Nebeski dvorac"
  ],
  "brand": "SLUZAVA POŠTA",
  "routeNumber": "{route} {n}",
  "albumCount": "{icon} {n}/24"
};
