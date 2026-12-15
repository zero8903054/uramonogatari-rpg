// 8-bit RPG Web Audio API 音效合成器

let ctx = null;
let muted = false;

function tone(freq, dur, type = "square", vol = 0.05, delay = 0) {
  if (muted) return;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function sequence(notes, dur, type, vol, step, lastDur) {
  notes.forEach((n, i) => {
    const d = i === notes.length - 1 && lastDur ? lastDur : dur;
    tone(n, d, type, vol, i * step);
  });
}

export const isMuted = () => muted;

export function toggleMute() {
  muted = !muted;
  if (!muted) playClick();
  return muted;
}

export const playClick = () => {
  tone(660, 0.045, "square", 0.04);
  tone(880, 0.055, "square", 0.035, 0.035);
};

export const playSelect = () => {
  tone(523.25, 0.05, "triangle", 0.05);
  tone(783.99, 0.07, "square", 0.04, 0.045);
};

export const playBossAlert = () => sequence([220, 185, 220], 0.11, "sawtooth", 0.05, 0.12, 0.16);
export const playAwaken = () => sequence([523.25, 659.25, 783.99, 1046.5], 0.14, "square", 0.045, 0.08);
export const playCheck = () => {
  tone(740, 0.05, "square", 0.04);
  tone(1108.73, 0.09, "square", 0.045, 0.05);
};
export const playBuff = () => sequence([587.33, 739.99, 880, 1174.66], 0.09, "triangle", 0.06, 0.055);
export const playLevelUp = () =>
  sequence([523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5], 0.09, "square", 0.05, 0.08, 0.3);
