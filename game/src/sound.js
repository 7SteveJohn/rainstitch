export function createSound() {
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  let context = null;
  let muted = false;
  let trickle = null;

  function wake() {
    if (!AudioCtor || muted) return;
    try {
      if (!context) context = new AudioCtor();
      if (context.state === 'suspended') context.resume();
    } catch {
      context = null;
    }
  }

  function tone(frequency, duration, wave = 'sine', volume = 0.055, delay = 0) {
    wake();
    if (!context || muted) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.025);
  }

  function pluck() {
    tone(710, 0.28, 'triangle', 0.045);
    tone(1065, 0.18, 'sine', 0.018, 0.025);
  }

  function startWater() {
    wake();
    if (!context || muted || trickle) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const wobble = context.createOscillator();
    const wobbleGain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = 430;
    gain.gain.value = 0.012;
    wobble.type = 'sine';
    wobble.frequency.value = 5.5;
    wobbleGain.gain.value = 17;
    wobble.connect(wobbleGain).connect(oscillator.frequency);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    wobble.start();
    trickle = { oscillator, gain, wobble, wobbleGain };
  }

  function stopWater() {
    if (!trickle) return;
    const nodes = trickle;
    trickle = null;
    try {
      const stopAt = context.currentTime + 0.055;
      nodes.gain.gain.cancelScheduledValues(context.currentTime);
      nodes.gain.gain.setTargetAtTime(0.0001, context.currentTime, 0.018);
      nodes.oscillator.stop(stopAt);
      nodes.wobble.stop(stopAt);
    } catch {
      // The browser may already have stopped a node while the page was suspended.
    }
  }

  function stitch() {
    [523.25, 659.25, 783.99, 1046.5].forEach((note, index) => tone(note, 0.72, 'sine', 0.048, index * 0.065));
    tone(1568, 0.4, 'triangle', 0.018, 0.16);
  }

  function harvest() {
    [196, 246.94, 293.66].forEach((note, index) => tone(note, 0.75, 'sine', 0.06, index * 0.025));
  }

  function setMuted(value) {
    muted = value;
    if (muted) stopWater();
    else wake();
  }

  return { wake, pluck, startWater, stopWater, stitch, harvest, setMuted, get muted() { return muted; } };
}
