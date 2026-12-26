import { clock, drag, el, pick, shuffle, stopwatch } from '../core.js';
import { GRUPOS } from '../data/grupos.js';
import { fx } from '../settings.js';
import { plain } from './anagrama.js';

const N = 10;
const COUNT = 6;
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
const FILL = 'aaaeeeeiioooulnrstdcmpbg';
const THEMES = GRUPOS
  .map((g) => ({ name: g.name, words: g.words.filter((w) => w.length >= 4 && w.length <= 9) }))
  .filter((g) => g.words.length >= COUNT);

const cellsFrom = (x, y, [dx, dy], n) => Array.from({ length: n }, (_, i) => (y + dy * i) * N + x + dx * i);

function countIn(grid, word) {
  let n = 0;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of [...DIRS, ...DIRS.map(([a, b]) => [-a, -b])]) {
    const ex = x + dx * (word.length - 1), ey = y + dy * (word.length - 1);
    if (ex < 0 || ex >= N || ey < 0 || ey >= N) continue;
    if (cellsFrom(x, y, [dx, dy], word.length).every((c, i) => grid[c] === word[i])) n++;
  }
  return n;
}

export function generate(rng) {
  for (;;) {
    const theme = pick(THEMES, rng);
    const words = shuffle(theme.words, rng).slice(0, COUNT).map((w) => ({ word: w, target: plain(w.toLowerCase()) }));
    const grid = Array(N * N).fill('');
    const ok = [...words].sort((a, b) => b.target.length - a.target.length).every((w) => {
      for (let t = 0; t < 80; t++) {
        const [dx, dy] = pick(DIRS, rng), len = w.target.length - 1;
        const x = Math.floor(rng() * (N - dx * len));
        const y = dy < 0 ? len + Math.floor(rng() * (N - len)) : Math.floor(rng() * (N - dy * len));
        const cells = cellsFrom(x, y, [dx, dy], w.target.length);
        if (cells.every((c, i) => !grid[c] || grid[c] === w.target[i])) {
          cells.forEach((c, i) => { grid[c] = w.target[i]; });
          w.cells = cells;
          return true;
        }
      }
      return false;
    });
    if (!ok) continue;
    const full = grid.map((c) => c || pick([...FILL], rng));
    if (words.every((w) => countIn(full, w.target) === 1)) return { theme: theme.name, words, grid: full };
  }
}

/** Casillas en línea recta entre a y b, o null. */
function line(a, b) {
  const ax = a % N, ay = Math.floor(a / N), dx = (b % N) - ax, dy = Math.floor(b / N) - ay;
  const n = Math.max(Math.abs(dx), Math.abs(dy));
  if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return null;
  return cellsFrom(ax, ay, [Math.sign(dx), Math.sign(dy)], n + 1);
}

const demo = (rows, on) => `<div class="soup demo-soup">${[...rows].map((c, i) => `<span class="soup-cell ${on.includes(i) ? 'found' : ''}">${c}</span>`).join('')}</div>`;

export default {
  id: 'sopa',
  name: 'Sopa de letras',
  flag: 'charlie',
  desc: 'Encuentra 6 palabras escondidas.',
  best: clock,
  tutorial: [
    { text: 'Hay 6 palabras de un mismo tema escondidas entre las letras.', art: demo('marelpezosaltuna', []) },
    { text: 'Pueden ir en horizontal, en vertical o en diagonal. Desliza el dedo de la primera letra a la última.', art: demo('marelpezosaltuna', [0, 1, 2]) },
    { text: 'También puedes tocar la primera letra y después la última. Las tildes no cuentan.', art: demo('marelpezosaltuna', [0, 1, 2, 5, 6, 7]) },
  ],

  mount(root, ctx) {
    const { theme, words, grid } = generate(ctx.rng);
    const found = new Set(ctx.result ? words.map((w) => w.target) : ctx.progress?.found ?? []);
    let done = !!ctx.result;
    let anchor = null, from = null, head = null;

    const time = el('span', { class: 'meter' }, clock(ctx.progress?.ms ?? 0));
    const watch = stopwatch(ctx.progress?.ms ?? 0, (ms) => { time.textContent = clock(ms); });
    const save = () => ctx.save({ found: [...found], ms: watch.ms });
    const cells = grid.map((c, i) => el('button', { type: 'button', class: 'soup-cell', 'aria-label': `${c}, fila ${Math.floor(i / N) + 1}, columna ${(i % N) + 1}` }, c));
    const board = el('div', { class: 'soup' }, cells);
    const list = el('ul', { class: 'word-list' });
    root.append(el('p', { class: 'clue' }, theme), time, board, list);

    function paint() {
      const lit = new Set(words.filter((w) => found.has(w.target)).flatMap((w) => w.cells));
      const active = new Set(from != null ? line(from, head) ?? [from] : anchor != null ? [anchor] : []);
      cells.forEach((c, i) => {
        c.classList.toggle('found', lit.has(i));
        c.classList.toggle('active', active.has(i));
      });
      list.replaceChildren(...words.map((w) => el('li', { class: found.has(w.target) ? 'ready' : '' }, found.has(w.target) ? el('s', {}, w.word) : w.word)));
      time.hidden = done;
    }

    function attempt(a, b) {
      const text = (line(a, b) ?? []).map((c) => grid[c]).join('');
      const back = [...text].reverse().join('');
      const hit = words.find((w) => !found.has(w.target) && (w.target === text || w.target === back));
      if (!hit) { fx('bad'); return; }
      found.add(hit.target);
      if (found.size < COUNT) { fx('good'); save(); return; }
      done = true;
      watch.stop();
      ctx.finish({
        won: true, score: Math.round(watch.ms), title: '¡Las 6 palabras!',
        detail: `Encontradas en ${clock(watch.ms)}.`, share: `6 palabras en ${clock(watch.ms)}`,
      });
    }

    drag(board, cells, {
      start(i) { if (!done) { from = head = i; paint(); } },
      over(i) { if (from != null) { head = i; paint(); } },
      end() {
        if (from == null) return;
        if (head !== from) { attempt(from, head); anchor = null; } else if (anchor != null && anchor !== from) { attempt(anchor, from); anchor = null; } else anchor = anchor === from ? null : from;
        from = head = null;
        paint();
      },
    });
    if (!done) watch.start();
    paint();
    return () => { watch.stop(); if (!done) save(); };
  },
};
