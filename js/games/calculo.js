import { el, pick, plural, shuffle } from '../core.js';

const OPS = { '+': 'más', '−': 'menos', '×': 'por', '÷': 'entre' };

/** Devuelve el resultado, o null si no es un entero positivo. */
export function apply(a, op, b) {
  const v = op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
  return Number.isInteger(v) && v > 0 ? v : null;
}

/** El objetivo se construye encadenando 4 operaciones, así que siempre tiene solución. */
export function generate(rng) {
  const small = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  for (;;) {
    const numbers = [...shuffle([...small, ...small], rng).slice(0, 4), ...shuffle([25, 50, 75, 100], rng).slice(0, 2)];
    const order = shuffle(numbers, rng);
    const steps = [];
    let acc = order[0];
    for (const b of order.slice(1, 5)) {
      const valid = Object.keys(OPS).filter((op) => {
        const v = apply(acc, op, b);
        return v && v <= 2000 && v !== acc && v !== b;
      });
      if (!valid.length) break;
      const op = pick(valid, rng);
      const v = apply(acc, op, b);
      steps.push({ a: acc, op, b, v });
      acc = v;
    }
    if (steps.length === 4 && acc > 100 && acc < 1000 && steps.some((s) => s.op === '×')) {
      return { numbers: numbers.sort((x, y) => x - y), target: acc, steps };
    }
  }
}

const demo = (text) => `<div class="demo-pair">${text.split(' ').map((t) => (/\d/.test(t) ? `<span class="tile">${t}</span>` : `<b>${t}</b>`)).join('')}</div>`;

export default {
  id: 'calculo',
  name: 'Cálculo del día',
  flag: 'cruz',
  desc: 'Llega al número combinando los demás.',
  tutorial: [
    { text: 'Toca un número, una operación y otro número.', art: demo('25 × 4') },
    { text: 'El resultado se queda en el tablero para seguir usándolo. Solo valen enteros positivos.', art: demo('100 + 7') },
    { text: 'Llega al objetivo sin tener que gastar todos los números. Si no sale, entrega lo más cercano.', art: '<p class="target"><span>Objetivo</span><strong>107</strong></p>' },
  ],
  best: (n) => plural(n, 'paso', 'pasos'),

  mount(root, ctx) {
    const { numbers, target, steps } = generate(ctx.rng);
    let moves = ctx.progress?.moves ?? []; // [casilla a, operación, casilla b]
    let done = !!ctx.result;
    let from = null, op = null, confirming = false;

    const note = el('p', { class: 'note', role: 'status' });
    const tiles = numbers.map((_, i) => el('button', { type: 'button', class: 'tile', onclick: () => tap(i) }));
    const ops = Object.keys(OPS).map((o) => el('button', {
      type: 'button', class: 'btn op', 'aria-label': OPS[o], 'aria-pressed': 'false', onclick: () => chooseOp(o),
    }, o));
    const opRow = el('div', { class: 'ops' }, ops);
    const log = el('ol', { class: 'log' });
    const near = el('p', { class: 'lives' });
    const undo = el('button', { type: 'button', class: 'btn', onclick: () => rewind(moves.slice(0, -1)) }, 'Deshacer');
    const reset = el('button', { type: 'button', class: 'btn', onclick: () => rewind([]) }, 'Reiniciar');
    const submit = el('button', { type: 'button', class: 'btn', onclick: give }, 'Entregar');
    const tools = el('div', { class: 'tools' }, undo, reset, submit);
    root.append(
      el('p', { class: 'target' }, el('span', {}, 'Objetivo'), el('strong', {}, String(target))),
      el('div', { class: 'tiles' }, tiles), opRow, note, near, log, tools);

    function replay() {
      const board = [...numbers];
      const lines = moves.map(([i, o, j]) => {
        const v = apply(board[i], o, board[j]);
        const line = `${board[i]} ${o} ${board[j]} = ${v}`;
        board[j] = v;
        board[i] = null;
        return line;
      });
      return { board, lines };
    }

    const closest = () => replay().board.filter((v) => v != null)
      .reduce((best, v) => (Math.abs(v - target) < Math.abs(best - target) ? v : best));

    function paint() {
      const { board, lines } = replay();
      tiles.forEach((t, i) => {
        t.textContent = board[i] ?? '';
        t.className = `tile ${board[i] == null ? 'spent' : ''} ${board[i] === target ? 'hit' : ''}`;
        t.disabled = done || board[i] == null;
        t.setAttribute('aria-pressed', i === from);
      });
      ops.forEach((b) => b.setAttribute('aria-pressed', b.textContent === op));
      log.replaceChildren(...lines.map((l) => el('li', {}, l)));
      near.textContent = moves.length && !done ? `Lo más cerca: ${closest()}, a ${Math.abs(closest() - target)}` : '';
      undo.disabled = reset.disabled = !moves.length;
      submit.textContent = confirming ? `¿Entregar ${closest()}?` : 'Entregar';
      submit.classList.toggle('danger', confirming);
      opRow.hidden = tools.hidden = done;
    }

    function chooseOp(o) {
      confirming = false;
      note.textContent = from == null ? 'Elige primero un número.' : '';
      if (from != null) op = op === o ? null : o;
      paint();
    }

    function tap(i) {
      note.textContent = '';
      confirming = false;
      if (from === i) { from = null; op = null; }
      else if (from == null || !op) from = i;
      else {
        const { board } = replay();
        if (apply(board[from], op, board[i]) == null) {
          note.textContent = `${board[from]} ${op} ${board[i]} no da un entero positivo.`;
        } else {
          moves = [...moves, [from, op, i]];
          ctx.save({ moves });
          from = i;
          op = null;
          if (replay().board[i] === target) end(target);
        }
      }
      paint();
    }

    function rewind(next) {
      moves = next;
      from = op = null;
      confirming = false;
      note.textContent = '';
      ctx.save({ moves });
      paint();
    }

    function give() {
      if (confirming) end(closest());
      else confirming = true;
      paint();
    }

    function end(value) {
      done = true;
      from = op = null;
      const off = Math.abs(value - target);
      ctx.finish(off === 0
        ? {
          won: true, score: moves.length, title: '¡Exacto!',
          detail: `${target} en ${moves.length} ${moves.length === 1 ? 'paso' : 'pasos'}.`,
          share: `exacto en ${moves.length} ${moves.length === 1 ? 'paso' : 'pasos'}`,
        }
        : {
          won: false, score: off, title: `Te has quedado a ${off}`,
          detail: `Una solución: ${steps.map((s) => `${s.a} ${s.op} ${s.b} = ${s.v}`).join('; ')}.`,
          share: `a ${off} del objetivo`,
        });
    }

    paint();
  },
};
