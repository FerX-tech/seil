import { el, plural, shuffle } from '../core.js';

const N = 5;
const CELLS = Array.from({ length: N * N }, (_, i) => i);
const cross = (i) => CELLS.filter((j) => {
  const dx = Math.abs((i % N) - (j % N)), dy = Math.abs(Math.floor(i / N) - Math.floor(j / N));
  return dx + dy <= 1;
});

/** Estado tras pulsar esas casillas partiendo de todo apagado. */
export function press(list, lights = Array(N * N).fill(false)) {
  const out = [...lights];
  for (const i of list) for (const j of cross(i)) out[j] = !out[j];
  return out;
}

// En 5×5 hay dos combinaciones que no cambian nada: con ellas se calculan
// las 4 soluciones de cualquier tablero y se elige la más corta.
const bits = (s) => [...s].map((c) => c === '1');
export const QUIET = [bits('1010110101000001010110101'), bits('1101100000110110000011011')];

/** La forma más corta de lograr el mismo efecto que esas pulsaciones. */
function shortest(base) {
  return [0, 1, 2, 3].map((k) => CELLS.filter((i) =>
    (base[i] + (k & 1 && QUIET[0][i]) + (k >> 1 && QUIET[1][i])) % 2 === 1))
    .reduce((a, b) => (b.length < a.length ? b : a));
}

export function generate(rng) {
  for (;;) {
    const base = CELLS.map(() => false);
    for (const i of shuffle(CELLS, rng).slice(0, 6 + Math.floor(rng() * 3))) base[i] = true;
    const solution = shortest(base);
    if (solution.length >= 5) return { lights: press(solution), solution };
  }
}

const demo = (text) => `<div class="lights small">${[...text].map((c) => `<span class="light ${c === 'o' ? 'on' : ''} ${c === '*' ? 'tap' : ''}"></span>`).join('')}</div>`;

export default {
  id: 'luces',
  name: 'Luces',
  flag: 'disco',
  desc: 'Apaga todas las casillas.',
  best: (n) => plural(n, 'toque', 'toques'),
  tutorial: [
    { text: 'El objetivo es dejar todas las luces apagadas.', art: demo('.o.ooo.o.') },
    { text: 'Al tocar una casilla cambian ella y sus vecinas de arriba, abajo y los lados. Aquí, tocar el centro las apaga todas.', art: `<div class="demo-pair">${demo('.o.ooo.o.')}<span>→</span>${demo('....*....')}</div>` },
    { text: 'El orden no importa, y tocar dos veces la misma casilla la deja igual. Intenta acercarte al mínimo de toques.', art: demo('.........') },
  ],

  mount(root, ctx) {
    const { lights, solution } = generate(ctx.rng);
    let taps = ctx.progress?.taps ?? [];
    let hints = ctx.progress?.hints ?? 0;
    let tip = -1;
    let done = !!ctx.result;

    const count = el('p', { class: 'lives', role: 'status' });
    const buttons = CELLS.map((i) => el('button', { type: 'button', class: 'light', onclick: () => tap(i) }));
    const board = el('div', { class: 'lights' }, buttons);
    const undo = el('button', { type: 'button', class: 'btn', onclick: () => rewind(taps.slice(0, -1)) }, 'Deshacer');
    const reset = el('button', { type: 'button', class: 'btn', onclick: () => rewind([]) }, 'Reiniciar');
    const help = el('button', { type: 'button', class: 'btn', onclick: hint }, 'Ayuda');
    const tools = el('div', { class: 'tools' }, undo, reset, help);
    root.append(count, board, tools);

    function paint() {
      const now = done ? CELLS.map(() => false) : press(taps, lights);
      buttons.forEach((b, i) => {
        b.classList.toggle('on', now[i]);
        b.classList.toggle('tip', i === tip);
        b.setAttribute('aria-label', `Fila ${Math.floor(i / N) + 1}, columna ${(i % N) + 1}: ${now[i] ? 'encendida' : 'apagada'}`);
        b.disabled = done;
      });
      count.textContent = `${plural(taps.length, 'toque', 'toques')}. Mínimo: ${solution.length}`;
      undo.disabled = reset.disabled = !taps.length;
      count.hidden = tools.hidden = done;
    }

    function hint() {
      const base = CELLS.map((i) => solution.includes(i) !== (taps.filter((t) => t === i).length % 2 === 1));
      tip = shortest(base)[0];
      hints++;
      ctx.save({ taps, hints });
      paint();
    }

    function rewind(next) {
      taps = next;
      tip = -1;
      ctx.save({ taps, hints });
      paint();
    }

    function tap(i) {
      taps = [...taps, i];
      tip = -1;
      ctx.save({ taps, hints });
      if (press(taps, lights).every((v) => !v)) {
        done = true;
        const n = taps.length, perfect = n === solution.length && !hints;
        const aid = hints ? ` Con ${plural(hints, 'ayuda', 'ayudas')}.` : '';
        ctx.finish({
          won: true, score: n,
          title: perfect ? '¡Solución perfecta!' : '¡Todo apagado!',
          detail: perfect ? `${n} toques, el mínimo posible.` : `${n} toques, con un mínimo de ${solution.length}.${aid}`,
          share: `${n} toques (mínimo ${solution.length})${hints ? `, ${plural(hints, 'ayuda', 'ayudas')}` : ''}`,
        });
      }
      paint();
    }

    paint();
  },
};
