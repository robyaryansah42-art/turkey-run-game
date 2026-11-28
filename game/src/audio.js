// All sound is synthesized with plain WebAudio oscillators — no audio files, no
// network, nothing borrowed. The context is created lazily on the first gesture
// (browsers block audio before one) and every cue is a short envelope.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      context = new AC();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freqFrom, freqTo, seconds, type, volume, delay = 0) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqFrom, start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), start + seconds);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(280, 620, 0.16, 'square', 0.08);
    },
    slide() {
      tone(420, 180, 0.12, 'sine', 0.05);
    },
    corn() {
      tone(880, 880, 0.07, 'sine', 0.09);
      tone(1318, 1318, 0.1, 'sine', 0.09, 0.07);
    },
    feather() {
      tone(660, 660, 0.08, 'triangle', 0.1);
      tone(990, 990, 0.08, 'triangle', 0.1, 0.08);
      tone(1320, 1320, 0.14, 'triangle', 0.1, 0.16);
    },
    hit() {
      tone(160, 55, 0.28, 'sawtooth', 0.16);
      tone(90, 40, 0.3, 'square', 0.1, 0.02);
    },
    caught() {
      tone(392, 392, 0.18, 'triangle', 0.12);
      tone(311, 311, 0.18, 'triangle', 0.12, 0.18);
      tone(233, 180, 0.4, 'triangle', 0.12, 0.36);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((n, i) => tone(n, n, 0.22, 'triangle', 0.11, i * 0.13));
    },
    click() {
      tone(700, 700, 0.05, 'sine', 0.06);
    },
  };
}
