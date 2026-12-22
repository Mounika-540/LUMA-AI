let sharedAudioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!sharedAudioCtx) {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      sharedAudioCtx = new AudioCtor();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function playTone(freq: number, duration: number, volume: number, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(volume, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playChime(kind: 'send' | 'receive' | 'listen' | 'orb') {
  switch (kind) {
    case 'send':
      playTone(523.25, 0.14, 0.045, 0);
      playTone(659.25, 0.16, 0.035, 0.05);
      break;
    case 'receive':
      playTone(659.25, 0.18, 0.035, 0);
      playTone(783.99, 0.24, 0.028, 0.07);
      break;
    case 'listen':
      playTone(440, 0.12, 0.04, 0);
      playTone(587.33, 0.16, 0.035, 0.06);
      break;
    case 'orb':
      playTone(587.33, 0.2, 0.04, 0);
      playTone(880, 0.28, 0.025, 0.06);
      break;
  }
}
