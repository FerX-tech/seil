// Preferencias de este dispositivo, sonidos y vibración.
const KEY = 'seil:ajustes';
let values = { theme: 'auto', sound: true, haptics: true };
try { values = { ...values, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* valores por defecto */ }

export const setting = (name) => values[name];

export function setSetting(name, value) {
  values[name] = value;
  try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* sin almacenamiento */ }
  if (name === 'theme') applyTheme();
}

const dark = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
export function applyTheme() {
  const theme = values.theme === 'auto' ? (dark?.matches ? 'dark' : 'light') : values.theme;
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#07182a' : '#e6eef2';
}
dark?.addEventListener('change', applyTheme);

/* Notas [frecuencia, inicio, duración] en segundos */
const SOUNDS = {
  tap: [[520, 0, 0.035]],
  good: [[660, 0, 0.07], [880, 0.07, 0.1]],
  bad: [[220, 0, 0.09], [180, 0.09, 0.12]],
  win: [[523, 0, 0.1], [659, 0.1, 0.1], [784, 0.2, 0.1], [1047, 0.3, 0.22]],
  lose: [[392, 0, 0.14], [330, 0.14, 0.14], [262, 0.28, 0.24]],
};
const BUZZ = { good: 15, bad: [30, 40, 30], win: [20, 40, 20, 40, 60], lose: 80 };
let audio = null;

export function tone(freq, start = 0, length = 0.2, volume = 0.06) {
  if (!values.sound) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') audio.resume();
    const osc = audio.createOscillator(), gain = audio.createGain();
    const t = audio.currentTime + start;
    osc.type = 'triangle';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + length);
  } catch { /* sin audio */ }
}

export function fx(name) {
  for (const [f, s, d] of SOUNDS[name]) tone(f, s, d, name === 'tap' ? 0.025 : 0.06);
  if (values.haptics && BUZZ[name] && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(BUZZ[name]);
}
