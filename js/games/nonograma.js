import { clock, drag, el, stopwatch } from '../core.js';

const N = 8;
const RANGE = Array.from({ length: N }, (_, i) => i);

export function clueOf(line) {
  const out = [];
  let run = 0;
  for (const v of [...line, 0]) {
    if (v) run++;
    else if (run) { out.push(run); run = 0; }
  }
  return out.length ? out : [0];
}

const LINES = Array.from({ length: 2 ** N }, (_, m) => RANGE.map((i) => (m >> i) & 1));
const BY_CLUE = {};
for (const l of LINES) (BY_CLUE[clueOf(l)] ??= []).push(l);

/** Resuelve línea a línea, sin adivinar. Devuelve null si hiciera falta. */
export function solve(rows, cols) {
  const g = Array(N * N).fill(null);
  for (let moved = true; moved;) {
    moved = false;
    for (let k = 0; k < 2 * N; k++) {
      const at = RANGE.map((i) => (k < N ? k * N + i : i * N + k - N));
      const fits = BY_CLUE[k < N ? rows[k] : cols[k - N]].filter((l) => at.every((c, i) => g[c] == null || g[c] === l[i]));
      at.forEach((c, i) => {
        if (g[c] == null && fits.every((l) => l[i] === fits[0][i])) { g[c] = fits[0][i]; moved = true; }
      });
    }
  }
  return g.includes(null) ? null : g;
}

/** Un emblema simétrico distinto cada día. */
export function generate(rng) {
  for (;;) {
    const solution = Array(N * N).fill(0);
    for (const y of RANGE) for (let x = 0; x < N / 2; x++) {
      const near = (y && solution[(y - 1) * N + x]) + (x && solution[y * N + x - 1]);
      const v = rng() < 0.38 + near * 0.16 + x * 0.06 ? 1 : 0;
      solution[y * N + x] = solution[y * N + N - 1 - x] = v;
    }
    const rows = RANGE.map((y) => clueOf(RANGE.map((x) => solution[y * N + x])));
    const cols = RANGE.map((x) => clueOf(RANGE.map((y) => solution[y * N + x])));
    const filled = solution.filter(Boolean).length;
    if (filled < 28 || filled > 46 || [...rows, ...cols].some((c) => c[0] === 0)) continue;
    if (rows.filter((c) => c[0] === N).length > 2) continue;
    if (solve(rows, cols)) return { rows, cols, solution };
  }
}

const demo = (clue, cells) => `<div class="demo-line"><b>${clue}</b>${[...cells].map((c) => `<i class="px ${c === '#' ? 'fill' : c === 'x' ? 'mark' : ''}"></i>`).join('')}</div>`;

export default {
  id: 'nonograma',
  name: 'Nonograma',
  flag: 'rombo',
  desc: 'Descubre el emblema con los números.',
  best: clock,
  tutorial: [
    { text: 'Los números dicen cuántas casillas seguidas se pintan en esa fila o columna.', art: demo('4', '.####.') },
    { text: 'Varios números son varios grupos, en ese orden y con al menos un hueco entre ellos.', art: demo('3 1', '###.#.') },
    { text: 'Con Marcar pones una cruz donde seguro que no va nada. Un número se apaga cuando su línea cuadra.', art: demo('2 2', '##x##x') },
    { text: 'Desliza el dedo para pintar o marcar varias casillas seguidas.', art: demo('6', '######') },
  ],

  mount(root, ctx) {
    const { rows, cols, solution } = generate(ctx.rng);
    // 0 vacía, 1 pintada, 2 marcada
    const grid = ctx.result ? [...solution] : ctx.progress?.grid ?? Array(N * N).fill(0);
    let done = !!ctx.result;
    let marking = false;

    const time = el('span', { class: 'meter' }, clock(ctx.progress?.ms ?? 0));
    const watch = stopwatch(ctx.progress?.ms ?? 0, (ms) => { time.textContent = clock(ms); });
    const save = () => ctx.save({ grid, ms: watch.ms });

    const colClues = cols.map((c) => el('span', { class: 'clue-col' }, c.map((n) => el('b', {}, String(n)))));
    const rowClues = rows.map((c) => el('span', { class: 'clue-row' }, c.map((n) => el('b', {}, String(n)))));
    const cells = grid.map((_, i) => el('button', {
      type: 'button', class: 'px',
      oncontextmenu: (e) => { e.preventDefault(); if (e.button === 2) tap(i, 2); },
    }));
    const board = el('div', { class: 'nono' }, el('span'), colClues,
      RANGE.flatMap((y) => [rowClues[y], ...cells.slice(y * N, y * N + N)]));

    const modes = [['Pintar', false], ['Marcar', true]].map(([label, value]) => el('button', {
      type: 'button', class: 'btn', onclick: () => { marking = value; paint(); },
    }, label));
    const reset = el('button', { type: 'button', class: 'btn', onclick: () => { grid.fill(0); save(); paint(); } }, 'Vaciar');
    const tools = el('div', { class: 'tools' }, modes, reset);
    root.append(time, board, tools);

    const rowOk = (y) => String(clueOf(RANGE.map((x) => grid[y * N + x] === 1))) === String(rows[y]);
    const colOk = (x) => String(clueOf(RANGE.map((y) => grid[y * N + x] === 1))) === String(cols[x]);

    function paint() {
      cells.forEach((c, i) => {
        c.className = `px ${['', 'fill', 'mark'][grid[i]]}`;
        c.setAttribute('aria-label', `Fila ${Math.floor(i / N) + 1}, columna ${(i % N) + 1}: ${['vacía', 'pintada', 'marcada'][grid[i]]}`);
        c.disabled = done;
      });
      rowClues.forEach((c, y) => c.classList.toggle('ready', rowOk(y)));
      colClues.forEach((c, x) => c.classList.toggle('ready', colOk(x)));
      modes[0].setAttribute('aria-pressed', !marking);
      modes[1].setAttribute('aria-pressed', marking);
      time.hidden = tools.hidden = done;
      board.classList.toggle('finished', done);
    }

    // Al deslizar, todas las casillas toman el valor que recibe la primera.
    let brush = 0;
    const stroke = (i) => { if (!done && (brush === 0 || grid[i] === 0 || i === strokeStart)) { grid[i] = brush; paint(); } };
    let strokeStart = -1;
    drag(board, cells, {
      start(i) {
        const value = marking ? 2 : 1;
        brush = grid[i] === value ? 0 : value;
        strokeStart = i;
        stroke(i);
      },
      over: stroke,
      end: settle,
    });

    function tap(i, value) {
      if (done) return;
      grid[i] = grid[i] === value ? 0 : value;
      settle();
    }

    function settle() {
      if (done) return;
      if (RANGE.every(rowOk) && RANGE.every(colOk)) {
        done = true;
        watch.stop();
        ctx.finish({
          won: true, score: Math.round(watch.ms), title: '¡Emblema descubierto!',
          detail: `Resuelto en ${clock(watch.ms)}.`, share: `resuelto en ${clock(watch.ms)}`,
        });
      }
      save();
      paint();
    }

    function onKey(e) {
      const i = cells.indexOf(document.activeElement);
      if (done || i < 0) return;
      const move = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (move) {
        const to = i + move;
        if (to >= 0 && to < N * N && (Math.abs(move) > 1 || Math.floor(to / N) === Math.floor(i / N))) cells[to].focus();
      } else if (e.key.toLowerCase() === 'x') tap(i, 2);
      else return;
      e.preventDefault();
    }
    document.addEventListener('keydown', onKey);
    if (!done) watch.start();
    paint();
    return () => {
      document.removeEventListener('keydown', onKey);
      watch.stop();
      if (!done) save();
    };
  },
};
