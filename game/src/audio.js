// Sunpatch Garden — synthesised sounds. One job: every blip, splash and jingle,
// made with WebAudio, no audio files.
export function makeAudio() {
  let context = null;
  let muted = false;
  let noiseBuffer = null;

  function ensure() {
    if (!context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
      const length = context.sampleRate;
      noiseBuffer = context.createBuffer(1, length, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    if (context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, dur, type, vol, when) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = ctx.currentTime + (when || 0);
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol || 0.12, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function splash() {
    const ctx = ensure();
    if (!ctx || muted) return;
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.35);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
    source.stop(ctx.currentTime + 0.45);
  }

  return {
    unlock() { ensure(); },
    setMuted(value) { muted = value; },
    isMuted() { return muted; },
    plant() { tone(520, 0.12, 'triangle', 0.14); tone(780, 0.1, 'triangle', 0.08, 0.06); },
    water() { splash(); tone(300, 0.2, 'sine', 0.05); },
    harvest() { tone(660, 0.12, 'triangle', 0.14); tone(880, 0.14, 'triangle', 0.14, 0.08); tone(1320, 0.18, 'sine', 0.1, 0.16); },
    denied() { tone(180, 0.15, 'square', 0.06); },
    coin() { tone(990, 0.1, 'sine', 0.1); tone(1320, 0.16, 'sine', 0.1, 0.07); },
    sleep() { tone(392, 0.2, 'sine', 0.1); tone(523, 0.2, 'sine', 0.1, 0.15); tone(659, 0.3, 'sine', 0.1, 0.3); },
    rain() { splash(); },
    festival() {
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.12, i * 0.13));
    },
  };
}
