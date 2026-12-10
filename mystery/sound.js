'use strict';
const LabSound = {
  play(context, category, value, volume = 1) {
    const now = context.currentTime;
    function voice(start, end, duration, wave, delay = 0, level = .045) {
      const osc = context.createOscillator(), gain = context.createGain(), t = now + delay;
      osc.type = wave;
      osc.frequency.setValueAtTime(start, t);
      osc.frequency.exponentialRampToValueAtTime(end, t + duration);
      gain.gain.setValueAtTime(.0001, t);
      gain.gain.exponentialRampToValueAtTime(level * volume, t + .008);
      gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
      osc.connect(gain).connect(context.destination);
      osc.start(t);
      osc.stop(t + duration);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
    }
    function hiss(duration, frequency) {
      const count = Math.ceil(context.sampleRate * duration);
      const buffer = context.createBuffer(1, count, context.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < count; i++)
        samples[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / count) ** 1.7;
      const source = context.createBufferSource(), filter = context.createBiquadFilter(),
            gain = context.createGain();
      source.buffer = buffer;
      filter.type = 'bandpass';
      filter.frequency.value = frequency;
      gain.gain.value = .08 * volume;
      source.connect(filter).connect(gain).connect(context.destination);
      source.start(now);
      source.onended = () => {
        source.disconnect();
        filter.disconnect();
        gain.disconnect();
      };
    }
    if (category === 6) {
      voice(680, 170, .068, 'triangle');
      return;
    }
    if (category === 2) {
      hiss(.19, 2500);
      return;
    }
    if (category === 3) {
      voice(1130, 790, .085, 'sine');
      voice(1570, 1180, .09, 'sine', .042, .026);
      return;
    }
    if (category === 4) {
      voice(174, 68, .12, 'triangle');
      return;
    }
    if (category === 5) {
      voice(405, 490, .11, 'sine');
      voice(625, 790, .18, 'sine', .09, .034);
      return;
    }
    if (category === 1 && value === 4) {
      for (let i = 0; i < 4; i++) voice(580 + i * 53, 260 + i * 38, .037, 'triangle', i * .031, .035);
      return;
    }
    if (category === 1 && value === 3) {
      hiss(.15, 920);
      return;
    }
    if (category === 1 && value === 5) {
      voice(340, 210, .16, 'triangle');
      hiss(.09, 570);
      return;
    }
    if (category === 1 && value === 2) {
      voice(160, 304, .13, 'sine');
      voice(280, 160, .12, 'sine', .12);
      return;
    }
    if (category === 1 && value === 1) {
      voice(216, 64, .15, 'sine');
      return;
    }
    voice(290 + value * 8, 440 + value * 10, .09, 'sine');
    voice(240, 350, .1, 'sine', .10, .03);
  }
};
