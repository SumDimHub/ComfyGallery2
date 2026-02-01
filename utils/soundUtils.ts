// Simple synth to avoid external assets
const AudioContextClass = (window.AudioContext || (window as any).webkitAudioContext);
const ctx = new AudioContextClass();

type SoundType = 'click' | 'hover' | 'login' | 'success' | 'error' | 'logout';

export const playSound = (type: SoundType) => {
  if (ctx.state === 'suspended') ctx.resume();

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.connect(ctx.destination);
  
  // Lower global volume for subtlety
  masterGain.gain.setValueAtTime(0.3, now);

  const createOsc = (freq: number, type: OscillatorType, startTime: number, duration: number, vol: number = 0.1) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    osc.connect(gain);
    gain.connect(masterGain);
    
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + (duration * 0.1));
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    
    osc.start(startTime);
    osc.stop(startTime + duration);
  };

  switch (type) {
    case 'click':
      // Very subtle high tick
      createOsc(800, 'sine', now, 0.05, 0.05);
      break;

    case 'hover':
      // Barely audible soft blip
      createOsc(400, 'triangle', now, 0.03, 0.02);
      break;

    case 'login':
      // Modern Startup Jingle (E Major 7)
      createOsc(329.63, 'sine', now, 0.8, 0.1); // E4
      createOsc(415.30, 'sine', now + 0.1, 0.8, 0.1); // G#4
      createOsc(493.88, 'sine', now + 0.2, 0.8, 0.1); // B4
      createOsc(622.25, 'sine', now + 0.3, 1.5, 0.15); // D#5
      break;
      
    case 'logout':
      // Modern Shutdown (Reverse order / Power down feel)
      createOsc(493.88, 'sine', now, 0.4, 0.1); // B4
      createOsc(415.30, 'sine', now + 0.15, 0.4, 0.1); // G#4
      createOsc(329.63, 'sine', now + 0.3, 0.6, 0.1); // E4
      break;

    case 'success':
      // Soft pleasant chime
      createOsc(880, 'sine', now, 0.3, 0.05);
      createOsc(1108, 'sine', now + 0.1, 0.4, 0.05);
      break;
      
    case 'error':
      // Dull thud
      createOsc(150, 'sawtooth', now, 0.2, 0.05);
      break;
  }
};