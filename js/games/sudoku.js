import { clock, el, ignoreKeys, shuffle, stopwatch } from '../core.js';

const N = 6;
const rowOf = (i) => Math.floor(i / N);
const colOf = (i) => i % N;
const boxOf = (i) => Math.floor(rowOf(i) / 2) * 2 + Math.floor(colOf(i) / 3); // cajas de 2×3
const CELLS = Array.from({ length: N * N }, (_, i) => i);
const UNITS = [rowOf, colOf, boxOf].flatMap((f) =>
  Array.from({ length: N }, (_, u) => CELLS.filter((i) => f(i) === u)));
const PEERS = CELLS.map((i) =>
  CELLS.filter((j) => j !== i && (rowOf(i) === rowOf(j) || colOf(i) === colOf(j) || boxOf(i) === boxOf(j))));

/** Resuelve solo con deducciones directas. Si lo consigue, la solución es única y no hay que adivinar. */
export function solve(puzzle) {
  const g = [...puzzle];
  const options = (i) => [1, 2, 3, 4, 5, 6].filter((v) => !PEERS[i].some((j) => g[j] === v));
  for (let moved = true; moved;) {
    moved = false;
    for (const i of CELLS) if (!g[i]) {
      const o = options(i);
      if (o.length === 1) { g[i] = o[0]; moved = true; }
    }
    for (const unit of UNITS) for (let v = 1; v <= N; v++) {
      if (unit.some((i) => g[i] === v)) continue;
      const spots = unit.filter((i) => !g[i] && options(i).includes(v));
      if (spots.length === 1) { g[spots[0]] = v; moved = true; }
    }
  }
  return g.every(Boolean) ? g : null;
}

export function generate(rng) {
  const digits = shuffle([1, 2, 3, 4, 5, 6], rng);
  const rows = shuffle([0, 1, 2], rng).flatMap((b) => shuffle([b * 2, b * 2 + 1], rng));
  const cols = shuffle([0, 1], rng).flatMap((b) => shuffle([b * 3, b * 3 + 1, b * 3 + 2], rng));
  const solution = rows.flatMap((r) => cols.map((c) => digits[(3 * (r % 2) + Math.floor(r / 2) + c) % N]));
  const puzzle = [...solution];
  let clues = N * N;
  for (const i of shuffle(CELLS, rng)) {
    if (clues <= 12) break;
    const keep = puzzle[i];
    puzzle[i] = 0;
    if (solve(puzzle)) clues--; else puzzle[i] = keep;
  }
  return { puzzle, solution };
}

const demo = (text, cols) => `<div class="sudoku demo-grid" style="--cols:${cols}">${text.split(' ').map((c) => {
  const cls = c.endsWith('!') ? 'selected' : c.endsWith('?') ? 'bad' : 'given';
  const v = c.replace(/[!?_]/, '');
  return `<span class="cell ${cls}">${v.includes(',') ? `<small>${v.replace(',', ' ')}</small>` : v}</span>`;
}).join('')}</div>`;

export default {
  id: 'sudoku',
  name: 'Sudoku mini',
  flag: 'damero',
  desc: 'Completa la cuadrícula de 6×6.',
  tutorial: [
    { text: 'Cada caja de 2×3 lleva los números del 1 al 6 sin repetir. Aquí falta el 4.', art: demo('2 6 5 3 1 _', 3) },
    { text: 'Lo mismo pasa en cada fila y en cada columna. Toca una casilla y luego un número.', art: demo('2 6 5 4! 3 1', 6) },
    { text: 'Un número repetido se marca en rojo. Con Notas apuntas posibilidades en pequeño.', art: demo('2? 6 5 1,4 3 2?', 6) },
  ],
  best: clock,

  mount(root, ctx) {
    const { puzzle, solution } = generate(ctx.rng);
    const grid = ctx.result ? [...solution] : ctx.progress?.grid ?? [...puzzle];
    const notes = ctx.progress?.notes ?? CELLS.map(() => []);
    let done = !!ctx.result;
    let selected = puzzle.indexOf(0);
    let noting = false;
    const history = [];

    const time = el('span', { class: 'meter' }, clock(ctx.progress?.ms ?? 0));
    const save = () => ctx.save({ grid, notes, ms: watch.ms });
    const watch = stopwatch(ctx.progress?.ms ?? 0, (ms) => { time.textContent = clock(ms); });

    const buttons = CELLS.map((i) => el('button', {
      type: 'button', class: 'cell', onclick: () => { selected = i; paint(); },
    }));
    const board = el('div', { class: 'sudoku' }, buttons);
    const noteBtn = el('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', onclick: toggleNotes }, 'Notas');
    const pad = el('div', { class: 'pad' },
      [1, 2, 3, 4, 5, 6].map((v) => el('button', { type: 'button', class: 'btn num', onclick: () => enter(v) }, String(v))));
    const tools = el('div', { class: 'tools' }, noteBtn,
      el('button', { type: 'button', class: 'btn', onclick: () => enter(0) }, 'Borrar'),
      el('button', { type: 'button', class: 'btn', onclick: undo }, 'Deshacer'));
    root.append(time, board, pad, tools);

    function undo() {
      const last = history.pop();
      if (!last || done) return;
      grid.splice(0, grid.length, ...last.grid);
      notes.splice(0, notes.length, ...last.notes);
      selected = last.selected;
      save();
      paint();
    }

    function toggleNotes() {
      noting = !noting;
      noteBtn.setAttribute('aria-pressed', noting);
    }

    function paint() {
      CELLS.forEach((i) => {
        const b = buttons[i], v = grid[i];
        const bad = v && PEERS[i].some((j) => grid[j] === v);
        b.className = ['cell', puzzle[i] && 'given', bad && 'bad',
          !done && i === selected && 'selected',
          !done && i !== selected && v && v === grid[selected] && 'same',
          colOf(i) === 2 && 'edge-r', (rowOf(i) === 1 || rowOf(i) === 3) && 'edge-b'].filter(Boolean).join(' ');
        b.replaceChildren(v ? String(v) : el('small', {}, notes[i].join(' ')));
        b.setAttribute('aria-label',
          `Fila ${rowOf(i) + 1}, columna ${colOf(i) + 1}: ${v || (notes[i].length ? `notas ${notes[i].join(', ')}` : 'vacía')}${bad ? ', repetido' : ''}`);
        b.disabled = done;
      });
      // Se atenúan los números que ya están puestos 6 veces.
      [...pad.children].forEach((b, k) => b.classList.toggle('spent', grid.filter((v) => v === k + 1).length >= N));
      pad.hidden = tools.hidden = done;
      time.hidden = done;
    }

    function enter(v) {
      if (done || puzzle[selected]) return;
      history.push({ grid: [...grid], notes: [...notes], selected });
      if (v && noting) {
        if (grid[selected]) return;
        const set = notes[selected];
        notes[selected] = set.includes(v) ? set.filter((n) => n !== v) : [...set, v].sort();
      } else if (!v && !grid[selected]) notes[selected] = [];
      else {
        grid[selected] = grid[selected] === v ? 0 : v;
        if (v) for (const j of PEERS[selected]) notes[j] = notes[j].filter((n) => n !== v);
      }
      // La solución es única, así que basta con comparar.
      if (grid.every((n, i) => n === solution[i])) {
        done = true;
        watch.stop();
        save();
        ctx.finish({
          won: true, score: Math.round(watch.ms), title: '¡Cuadrícula completa!',
          detail: `Resuelta en ${clock(watch.ms)}.`, share: `resuelto en ${clock(watch.ms)}`,
        });
      } else save();
      paint();
    }

    function onKey(e) {
      if (done || ignoreKeys(e)) return;
      const move = { ArrowUp: -N, ArrowDown: N, ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (move) {
        const to = selected + move;
        if (to < 0 || to >= N * N || (Math.abs(move) === 1 && rowOf(to) !== rowOf(selected))) return;
        selected = to;
        buttons[to].focus();
        paint();
      } else if (/^[1-6]$/.test(e.key)) enter(Number(e.key));
      else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') enter(0);
      else if (e.key.toLowerCase() === 'n') toggleNotes();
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
