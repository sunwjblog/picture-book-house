let audioContext = null;
let soundEnabled = true;
let currentSoundType = 'page-turn';
let volume = 0.5;

const soundConfigs = {
  'page-turn': {
    duration: 0.15,
    frequencies: [200, 150],
    type: 'triangle',
    decay: 0.8
  },
  'soft-click': {
    duration: 0.08,
    frequencies: [400],
    type: 'sine',
    decay: 0.5
  },
  'bubble': {
    duration: 0.12,
    frequencies: [300, 450, 600],
    type: 'sine',
    decay: 0.3
  },
  'bell': {
    duration: 0.3,
    frequencies: [523, 659, 784],
    type: 'sine',
    decay: 0.9
  }
};

const getAudioContext = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
};

export const playPageSound = () => {
  if (!soundEnabled) return;
  
  try {
    const ctx = getAudioContext();
    const config = soundConfigs[currentSoundType];
    
    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    config.frequencies.forEach((freq, index) => {
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      oscillator.type = config.type;
      oscillator.frequency.value = freq;
      
      gainNode.gain.setValueAtTime(0, ctx.currentTime + index * 0.02);
      gainNode.gain.linearRampToValueAtTime(volume * 0.3, ctx.currentTime + index * 0.02 + 0.01);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + config.duration + index * 0.02);
      
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      oscillator.start(ctx.currentTime + index * 0.02);
      oscillator.stop(ctx.currentTime + config.duration + index * 0.02);
    });
  } catch (err) {
    console.error('Sound play error:', err);
  }
};

export const setSoundEnabled = (enabled) => {
  soundEnabled = enabled;
};

export const getSoundEnabled = () => soundEnabled;

export const setSoundType = (type) => {
  if (soundConfigs[type]) {
    currentSoundType = type;
  }
};

export const getSoundType = () => currentSoundType;

export const setVolume = (vol) => {
  volume = Math.max(0, Math.min(1, vol));
};

export const getVolume = () => volume;

export const getSoundTypes = () => Object.keys(soundConfigs);

export const getSoundLabels = () => ({
  'page-turn': '翻书声',
  'soft-click': '轻柔点击',
  'bubble': '气泡声',
  'bell': '铃铛声'
});

export const preloadSounds = () => {
  try {
    getAudioContext();
  } catch (err) {
    console.error('Failed to preload audio context:', err);
  }
};
