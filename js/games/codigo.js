import { el, plural, shuffle } from '../core.js';
import { fx } from '../settings.js';

const SIZE = 4;
const TRIES = 7;
// Cada pieza tiene color y forma, para no depender solo del color.
const PIECES = [
  ['círculo azul', '#1f62c2', '<circle cx="12" cy="12" r="8"/>'],
  ['cuadrado rojo', '#d8312b', '<rect x="4.5" y="4.5" width="15" height="15"/>'],
  ['triángulo amarillo', '#e0a800', '<path d="M12 3l9.5 17h-19z"/>'],
  ['rombo verde', '#1f8a5b', '<path d="M12 2l9 10-9 10-9-10z"/>'],
  ['cruz violeta', '#7b4bb3', '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'],
  ['anillo gris', '#6b7f8c', '<path fill-rule="evenodd" d="M12 3a9 9 0 100 18 9 9 0 000-18zm0 5a4 4 0 110 8 4 4 0 010-8z"/>'],
];
const art = (p) => `<svg viewBox="0 0 24 24" fill="${PIECES[p][1]}" aria-hidden="true">${PIECES[p][2]}</svg>`;

export const generate = (rng) => shuffle([0, 1, 2, 3, 4, 5], rng).slice(0, SIZE);

export function score(guess, code) {
  const exact = guess.filter((p, i) => p === code[i]).length;
  return { exact, near: guess.filter((p) => code.includes(p)).length - exact };
}

const pegs = ({ exact, near }) => `<span class="pegs">${Array.from({ length: SIZE }, (_, i) => `<i class="${i < exact ? 'exact' : i < exact + near ? 'near' : ''}"></i>`).join('')}</span>`;
const row = (guess, marks) => `<div class="code-row">${Array.from({ length: SIZE }, (_, i) => `<span class="piece">${guess[i] == null ? '' : art(guess[i])}</span>`).join('')}${marks ? pegs(marks) : '<span class="pegs"></span>'}</div>`;

export default {
  id: 'codigo',
  name: 'Código secreto',
  flag: 'uniform',
  desc: 'Deduce la combinación de 4 piezas.',
  best: (n) => plural(n, 'intento', 'intentos'),
  tutorial: [
    { text: 'Hay un código de 4 piezas distintas. Prueba una combinación.', art: row([0, 1, 2, 3]) },
    { text: 'Punto azul: una pieza está en su sitio. Punto amarillo: está en el código, pero en otro lugar. No se dice cuál.', art: row([0, 1, 2, 3], { exact: 1, near: 2 }) },
    { text: 'Deduce el código en 7 intentos. Ninguna pieza se repite.', art: row([0, 2, 1, 5], { exact: 4, near: 0 }) },
  ],

  mount(root, ctx) {
    const code = generate(ctx.rng);
    const guesses = ctx.progress?.guesses ?? [];
    let current = [];
    let done = !!ctx.result;

    const board = el('div', { class: 'code-board', role: 'list' });
    const palette = el('div', { class: 'palette' }, PIECES.map(([name], p) => el('button', {
      type: 'button', class: 'btn', 'aria-label': name, html: art(p), onclick: () => put(p),
    })));
    const back = el('button', { type: 'button', class: 'btn', onclick: () => { current.pop(); paint(); } }, 'Borrar');
    const send = el('button', { type: 'button', class: 'btn primary', onclick: submit }, 'Probar');
    const tools = el('div', { class: 'tools' }, back, send);
    root.append(board, palette, tools);

    function paint() {
      const rows = guesses.map((g) => {
        const s = score(g, code);
        return el('div', { role: 'listitem', html: row(g, s), 'aria-label': `${g.map((p) => PIECES[p][0]).join(', ')}: ${s.exact} en su sitio, ${s.near} en otro lugar` });
      });
      if (!done) rows.push(el('div', { role: 'listitem', class: 'now', html: row(current), 'aria-label': `Intento actual: ${current.map((p) => PIECES[p][0]).join(', ') || 'vacío'}` }));
      if (!done) for (let i = rows.length; i < TRIES; i++) rows.push(el('div', { role: 'presentation', class: 'later', html: row([]) }));
      board.replaceChildren(...rows);
      if (done && !guesses.some((g) => score(g, code).exact === SIZE)) board.append(el('p', { class: 'lives' }, 'El código era:'), el('div', { html: row(code) }));
      [...palette.children].forEach((b, p) => { b.disabled = current.includes(p) || current.length === SIZE; });
      back.disabled = !current.length;
      send.disabled = current.length < SIZE;
      palette.hidden = tools.hidden = done;
    }

    function put(p) {
      if (current.length < SIZE) current.push(p);
      paint();
    }

    function submit() {
      guesses.push(current);
      const s = score(current, code);
      current = [];
      ctx.save({ guesses });
      const won = s.exact === SIZE;
      if (won || guesses.length === TRIES) {
        done = true;
        ctx.finish({
          won, score: guesses.length, title: won ? '¡Código descifrado!' : 'El código resistió',
          detail: won ? `En ${plural(guesses.length, 'intento', 'intentos')}.` : 'Abajo tienes la solución.',
          share: `${won ? guesses.length : 'X'}/${TRIES}\n${guesses.map((g) => { const m = score(g, code); return '🟦'.repeat(m.exact) + '🟨'.repeat(m.near) + '⬜'.repeat(SIZE - m.exact - m.near); }).join('\n')}`,
        });
      } else fx(s.exact + s.near >= 3 ? 'good' : 'tap');
      paint();
    }

    paint();
  },
};
