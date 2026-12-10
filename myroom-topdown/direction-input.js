// The walker advances held directions on the same clock that paints each step.
(() => {
  'use strict';
  function release() { walker?.release(); if (walker) walker.running = false; }
  function run() { if (walker) walker.running = true; } // 방향키 두 번 빠르게
  function hold(dx, dy) {
    if (!walker || draft || document.hidden) { release(); return false; }
    if (walker.state.pose !== 'stand' && !window.RoomRestInput?.stand()) return false;
    selectedSeat = null;
    selectedSeatFraction = null;
    const moving = walker.hold(dx, dy);
    wake();
    return moving;
  }
  window.RoomWalkInput = {hold, release, run};
})();
