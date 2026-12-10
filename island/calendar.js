// All calendar rules consume the same local-day ordinal as crops.
const IslandCalendar = (() => {
  // 사흘 가운데 하루: 사흘 묶음마다 어느 날인지 정해요
  function snowy(day) { const b = Math.floor(day / 3); let h = Math.imul(b + 77, 0x9e3779b1); h = Math.imul(h ^ h >>> 15, 0x85ebca6b); return day - b * 3 === ((h ^ h >>> 13) >>> 0) % 3; }
  function weather(day, minute, season) {
    const block = Math.floor(minute / 180);
    let hash = Math.imul(day * 8 + block, 0x45d9f3b);
    hash = Math.imul(hash ^ hash >>> 16, 0x45d9f3b);
    const n = ((hash ^ hash >>> 16) >>> 0) % 100;
    // 11/26 사용자 '매일 눈이 있진 않아': 겨울엔 눈 오는 날(사흘에 하루쯤)에만 눈이 내려요
    if (season === 'winter' && n < 60) return snowy(day) && n < 52 ? 'snow' : n < 40 ? 'cloud' : 'sun';
    if (n < (season === 'wet' ? 48 : season === 'dry' ? 8 : 26)) return season === 'winter' ? 'cloud' : 'rain';
    return n < 52 ? 'cloud' : n < 68 ? 'wind' : 'sun';
  }
  function cartDay(day, first) { return day === first || (day + 4) % 7 === 4; }
  function special(day) {
    const goods = ['s-1','03-1','01-1','s-2','03-12','01-3'];
    return goods[Math.floor(day / 7) % goods.length];
  }
  return {weather, cartDay, special};
})();
if(typeof module !== 'undefined') module.exports = IslandCalendar;
