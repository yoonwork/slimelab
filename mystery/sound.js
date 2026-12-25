'use strict';
const LabSound = {
  banks: ['slosh', 'press_slime', 'slosh', 'touch_slime', 'plop', 'key', 'key'],
  play(category, value, volume = 1) {
    const bank = this.banks[category];
    if (bank) window.FeelAudio?.play(bank, {db: -24 + 20 * Math.log10(volume)});
  }
};
