// Lightweight synthesized UI sounds. Create the AudioContext only after a user action
// so unsupported environments and autoplay restrictions cannot break module loading.
type SoundType = 'click' | 'hover' | 'login' | 'success' | 'error' | 'logout';

let audioContext: AudioContext | null = null;

const getAudioContext = (): AudioContext | null => {
  if (typeof window === 'undefined') return null;
  const AudioContextConstructor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return null;
  try {
    audioContext ??= new AudioContextConstructor();
    return audioContext;
  } catch {
    return null;
  }
};

export const playSound = (type: SoundType) => {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.connect(ctx.destination);
  masterGain.gain.setValueAtTime(0.3, now);

  const createOsc = (freq: number, wave: OscillatorType, startTime: number, duration: number, volume = 0.1) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);
    osc.connect(gain);
    gain.connect(masterGain);
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + duration * 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.start(startTime);
    osc.stop(startTime + duration);
  };

  switch (type) {
    case 'click': createOsc(800, 'sine', now, 0.05, 0.05); break;
    case 'hover': createOsc(400, 'triangle', now, 0.03, 0.02); break;
    case 'login':
      createOsc(329.63, 'sine', now, 0.8, 0.1);
      createOsc(415.30, 'sine', now + 0.1, 0.8, 0.1);
      createOsc(493.88, 'sine', now + 0.2, 0.8, 0.1);
      createOsc(622.25, 'sine', now + 0.3, 1.5, 0.15);
      break;
    case 'logout':
      createOsc(493.88, 'sine', now, 0.4, 0.1);
      createOsc(415.30, 'sine', now + 0.15, 0.4, 0.1);
      createOsc(329.63, 'sine', now + 0.3, 0.6, 0.1);
      break;
    case 'success':
      createOsc(880, 'sine', now, 0.3, 0.05);
      createOsc(1108, 'sine', now + 0.1, 0.4, 0.05);
      break;
    case 'error': createOsc(150, 'sawtooth', now, 0.2, 0.05); break;
  }
};
