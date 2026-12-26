// Fecha, azar con semilla, guardado y rachas. Sin dependencias del DOM al importar.

export const VERSION = 'BETA 1.0';
const LAUNCH = Date.UTC(2026, 11, 26); // el reto n.º 1
const DAY = 864e5;
const STORE_KEY = 'seil:v1';

/* ---------- Fecha ---------- */

export function dayKey(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

const toUTC = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export const dayNumber = (key) => Math.round((toUTC(key) - LAUNCH) / DAY) + 1;

export const shiftDay = (key, n) => new Date(toUTC(key) + n * DAY).toISOString().slice(0, 10);

export const formatDay = (key, options) =>
  new Intl.DateTimeFormat('es', { timeZone: 'UTC', ...options }).format(new Date(toUTC(key)));

/* ---------- Azar con semilla: el mismo texto da siempre el mismo reto ---------- */

export function rngFrom(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const pick = (list, rng) => list[Math.floor(rng() * list.length)];

export function shuffle(list, rng) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- Guardado en este dispositivo ---------- */

let memory = null;

function load() {
  if (memory) return memory;
  try {
    memory = JSON.parse(localStorage.getItem(STORE_KEY));
  } catch { /* sin almacenamiento: se juega igual, pero no se guarda */ }
  memory = { results: {}, progress: {}, ...(memory || {}) };
  return memory;
}

function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(memory));
  } catch { /* igual que arriba */ }
}

export const getResult = (day, id) => load().results[day]?.[id] ?? null;

export function setResult(day, id, result) {
  const s = load();
  (s.results[day] ??= {})[id] = result;
  persist();
}

export const getProgress = (day, id) => load().progress[day]?.[id] ?? null;

export function setProgress(day, id, value) {
  const s = load();
  // Las partidas a medias de otros días ya no se pueden retomar.
  for (const key of Object.keys(s.progress)) if (key !== day) delete s.progress[key];
  (s.progress[day] ??= {})[id] = value;
  persist();
}

/* ---------- Rachas y estadísticas ---------- */

const played = (day) => Object.keys(load().results[day] ?? {}).length > 0;

export function currentStreak(today) {
  // Si hoy aún no se ha jugado, la racha de ayer sigue viva.
  let day = played(today) ? today : shiftDay(today, -1);
  let n = 0;
  while (played(day)) { n++; day = shiftDay(day, -1); }
  return n;
}

export function bestStreak() {
  let best = 0, run = 0, prev = null;
  for (const day of Object.keys(load().results).filter(played).sort()) {
    run = prev && shiftDay(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return best;
}

export const lastDays = (today, n) =>
  Array.from({ length: n }, (_, i) => {
    const key = shiftDay(today, i - n + 1);
    return { key, played: played(key) };
  });

export function gameStats(id) {
  const all = Object.values(load().results).map((d) => d[id]).filter(Boolean);
  const wins = all.filter((r) => r.won);
  return {
    played: all.length,
    won: wins.length,
    best: wins.length ? Math.min(...wins.map((r) => r.score)) : null,
  };
}

/* ---------- Utilidades de interfaz ---------- */

export const clock = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') node.className = v;
    else if (k === 'html') node.innerHTML = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, '');
    else if (v !== false && v != null) node.setAttribute(k, v);
  }
  node.append(...children.flat().filter((c) => c != null));
  return node;
}

/** Cronómetro que solo cuenta mientras la página está a la vista. */
export function stopwatch(initial, onTick) {
  let total = initial, last = null, id = null;
  const tick = () => {
    const now = performance.now();
    if (last != null && !document.hidden) total += now - last;
    last = now;
    onTick(total);
  };
  return {
    get ms() { return total; },
    get running() { return id != null; },
    start() { if (id == null) { last = performance.now(); id = setInterval(tick, 250); } },
    stop() { if (id != null) { clearInterval(id); id = null; last = null; } },
  };
}
