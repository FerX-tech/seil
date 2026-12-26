// Fecha, azar con semilla, guardado y rachas. Sin dependencias del DOM al importar.

export const VERSION = 'BETA 2.0';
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
  memory = { results: {}, progress: {}, seen: [], ...(memory || {}) };
  return memory;
}

function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(memory));
  } catch { /* igual que arriba */ }
}

export const getResult = (day, id) => load().results[day]?.[id] ?? null;

export const allResults = () => load().results;
export const resultsOf = (day) => load().results[day] ?? {};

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

export const hasSeen = (id) => load().seen.includes(id);

export function markSeen(id) {
  if (hasSeen(id)) return;
  load().seen.push(id);
  persist();
}

export function forgetTutorials() {
  const s = load();
  s.seen = s.seen.filter((x) => x === 'inicio' || x === VERSION);
  persist();
}

/** Resultados para la cuenta: los de hace más de un mes, sin los textos, para que ocupen poco. */
export function exportResults() {
  const recent = shiftDay(dayKey(), -30);
  return Object.fromEntries(Object.entries(load().results).sort(([a], [b]) => (a < b ? -1 : 1)).map(([day, games]) => [day,
    Object.fromEntries(Object.entries(games).sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, r]) => [id,
      day >= recent ? { won: r.won, score: r.score, title: r.title, detail: r.detail, share: r.share } : { won: r.won, score: r.score }]))]));
}

/** Suma otros resultados. Si un reto está en los dos sitios, vale el de fuera, salvo con keepLocal. */
export function mergeResults(remote, keepLocal = false) {
  const s = load();
  for (const [day, games] of Object.entries(remote)) {
    s.results[day] = keepLocal ? { ...games, ...s.results[day] } : { ...s.results[day], ...games };
  }
  persist();
}

/** Deja solo lo que tiene forma de resultado: una copia puede venir de cualquier sitio. */
export function sanitizeResults(data) {
  const out = {};
  for (const [day, games] of Object.entries(data ?? {})) {
    if (!/^20\d\d-\d\d-\d\d$/.test(day) || day > dayKey() || !games) continue;
    for (const [id, r] of Object.entries(games)) {
      if (!/^[a-z]{3,12}$/.test(id) || typeof r?.won !== 'boolean' || !Number.isFinite(r.score)) continue;
      const text = (k) => String(r[k] ?? '').slice(0, 400);
      (out[day] ??= {})[id] = { won: r.won, score: r.score, title: text('title') || (r.won ? 'Superado' : 'Jugado'), detail: text('detail'), share: text('share') };
    }
  }
  return out;
}

export function clearResults() {
  const s = load();
  s.results = {};
  s.progress = {};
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

export function gameStats({ id, higher }) {
  const all = Object.values(load().results).map((d) => d[id]).filter(Boolean);
  const wins = all.filter((r) => r.won);
  return {
    played: all.length,
    won: wins.length,
    best: wins.length ? (higher ? Math.max : Math.min)(...wins.map((r) => r.score)) : null,
  };
}

/* ---------- Utilidades de interfaz ---------- */

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** El teclado del juego no debe responder con atajos ni con una ventana abierta. */
export const ignoreKeys = (e) => e.ctrlKey || e.metaKey || e.altKey || !!document.querySelector('dialog[open]');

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

/** Deslizar sobre botones con dedo o ratón. Con teclado, cada pulsación es un toque suelto. */
export function drag(box, cells, { start, over, end }) {
  let last = -1, px = 0, py = 0;
  const at = (x, y) => cells.indexOf(document.elementFromPoint(x, y)?.closest('button'));
  box.addEventListener('pointerdown', (e) => {
    const i = e.button ? -1 : at(e.clientX, e.clientY);
    if (i < 0) return;
    last = i;
    px = e.clientX;
    py = e.clientY;
    try { box.setPointerCapture(e.pointerId); } catch { /* puntero ya soltado */ }
    start(i);
  });
  box.addEventListener('pointermove', (e) => {
    if (last < 0) return;
    // Un gesto rápido llega a saltos: se recorre la línea para no dejar casillas sin tocar.
    const x0 = px, y0 = py, steps = Math.max(1, Math.ceil(Math.hypot(e.clientX - x0, e.clientY - y0) / 8));
    for (let k = 1; k <= steps; k++) {
      const i = at(x0 + ((e.clientX - x0) * k) / steps, y0 + ((e.clientY - y0) * k) / steps);
      if (i >= 0 && i !== last) { last = i; over(i); }
    }
    px = e.clientX;
    py = e.clientY;
  });
  for (const type of ['pointerup', 'pointercancel']) {
    box.addEventListener(type, () => { if (last >= 0) { last = -1; end(); } });
  }
  box.addEventListener('click', (e) => {
    const i = e.detail === 0 ? cells.indexOf(e.target.closest('button')) : -1;
    if (i >= 0) { start(i); end(); }
  });
}

/** Cronómetro que solo cuenta mientras la página está a la vista. */
export function stopwatch(initial, onTick) {
  let total = initial, last = null, id = null;
  const tick = () => {
    const now = performance.now();
    if (last != null && !document.hidden && !document.querySelector('dialog[open]')) total += now - last;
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
