import { el, plural, rngFrom, shuffle } from '../core.js';
import { fx } from '../settings.js';
import { GRUPOS } from '../data/grupos.js';

const LIVES = 4;
const ICON = ['🟦', '🟨', '🟥', '⬛'];

/** Elige palabras que solo encajan en su grupo; null si algún grupo se queda sin 4. */
function build(groups, rng) {
  const out = groups.map((g) => {
    const others = new Set(groups.filter((o) => o !== g).flatMap((o) => o.words.map((w) => w.toLowerCase())));
    const own = g.words.filter((w) => !others.has(w.toLowerCase()));
    return own.length >= 4 ? { name: g.name, words: shuffle(own, rng).slice(0, 4) } : null;
  });
  return out.every(Boolean) ? out : null;
}

export function generate(number, rng) {
  // Cada ciclo recorre todos los grupos antes de repetir.
  const perCycle = Math.floor(GRUPOS.length / 4);
  const n = Math.max(0, number - 1);
  const deck = shuffle(GRUPOS, rngFrom(`seil-grupos-${Math.floor(n / perCycle)}`));
  const at = (n % perCycle) * 4;
  let groups = build(deck.slice(at, at + 4), rng);
  while (!groups) groups = build(shuffle(GRUPOS, rng).slice(0, 4), rng);
  return { groups, words: shuffle(groups.flatMap((g) => g.words), rng) };
}

const demo = (items) => `<div class="links">${items.map(([t, c]) => `<span class="link ${c}">${t}</span>`).join('')}</div>`;

export default {
  id: 'conexiones',
  name: 'Conexiones',
  flag: 'cuartos',
  desc: 'Agrupa 16 palabras en 4 temas.',
  best: (n) => plural(n, 'fallo', 'fallos'),
  tutorial: [
    { text: 'Hay 16 palabras y 4 temas escondidos. Cada tema tiene 4 palabras.', art: demo([['Pera', ''], ['Violín', ''], ['Uva', ''], ['Arpa', '']]) },
    { text: 'Toca las 4 que creas que van juntas y pulsa Comprobar.', art: demo([['Pera', 'on'], ['Uva', 'on'], ['Kiwi', 'on'], ['Fresa', 'on']]) },
    { text: 'Si aciertas, se descubre el tema. Con 4 fallos se acaba. Cuidado: algunas palabras parecen encajar en otro sitio.', art: '<div class="group g0"><strong>Frutas</strong><span>pera, uva, kiwi, fresa</span></div>' },
  ],

  mount(root, ctx) {
    const { groups, words } = generate(ctx.number, ctx.rng);
    const guesses = ctx.progress?.guesses ?? [];
    const groupOf = (w) => groups.findIndex((g) => g.words.includes(w));
    const isRight = (guess) => guess.every((w) => groupOf(w) === groupOf(guess[0]));
    let order = words;
    let chosen = [];
    let done = !!ctx.result;

    const solvedBox = el('div', { class: 'groups' });
    const grid = el('div', { class: 'links' });
    const note = el('p', { class: 'note', role: 'status' });
    const lives = el('p', { class: 'lives' });
    const mix = el('button', { type: 'button', class: 'btn', onclick: () => { order = shuffle(order, Math.random); paint(); } }, 'Mezclar');
    const clear = el('button', { type: 'button', class: 'btn', onclick: () => { chosen = []; paint(); } }, 'Quitar');
    const send = el('button', { type: 'button', class: 'btn primary', onclick: submit }, 'Comprobar');
    const tools = el('div', { class: 'tools' }, mix, clear, send);
    const buttons = new Map(words.map((w) => [w, el('button', { type: 'button', class: 'link', onclick: () => toggle(w) }, w)]));
    root.append(solvedBox, grid, note, lives, tools);

    const solved = () => guesses.filter(isRight).map((g) => groupOf(g[0]));
    const misses = () => guesses.filter((g) => !isRight(g)).length;

    function paint() {
      const found = solved();
      const shown = done ? [...found, ...[0, 1, 2, 3].filter((i) => !found.includes(i))] : found;
      solvedBox.replaceChildren(...shown.map((i) => el('div', { class: `group g${i}` },
        el('strong', {}, groups[i].name), el('span', {}, groups[i].words.join(', ')))));
      const left = done ? [] : order.filter((w) => !found.includes(groupOf(w)));
      const focused = document.activeElement;
      grid.replaceChildren(...left.map((w) => buttons.get(w)));
      if (left.some((w) => buttons.get(w) === focused)) focused.focus();
      for (const [w, b] of buttons) {
        b.classList.toggle('on', chosen.includes(w));
        b.setAttribute('aria-pressed', chosen.includes(w));
      }
      const rest = LIVES - misses();
      lives.textContent = `Te ${rest === 1 ? 'queda' : 'quedan'} ${plural(rest, 'fallo', 'fallos')}`;
      send.disabled = chosen.length !== 4;
      clear.disabled = !chosen.length;
      grid.hidden = lives.hidden = note.hidden = tools.hidden = done;
    }

    function toggle(w) {
      note.textContent = '';
      if (chosen.includes(w)) chosen = chosen.filter((x) => x !== w);
      else if (chosen.length < 4) chosen = [...chosen, w];
      else note.textContent = 'Ya tienes 4. Quita una para cambiarla.';
      paint();
    }

    function submit() {
      const key = [...chosen].sort().join();
      if (guesses.some((g) => [...g].sort().join() === key)) {
        note.textContent = 'Ese grupo ya lo has probado.';
        return;
      }
      guesses.push(chosen);
      ctx.save({ guesses });
      if (isRight(chosen)) { chosen = []; fx('good'); } else {
        fx('bad');
        grid.classList.remove('shake');
        void grid.offsetWidth; // reinicia la animación
        grid.classList.add('shake');
        const counts = [0, 1, 2, 3].map((i) => chosen.filter((w) => groupOf(w) === i).length);
        note.textContent = Math.max(...counts) === 3 ? '¡Casi! Tres van juntas.' : 'Esas no van juntas.';
      }
      const won = solved().length === 4;
      if (won || misses() >= LIVES) {
        done = true;
        const m = misses();
        ctx.finish({
          won,
          score: m,
          title: won ? (m ? '¡Los 4 temas!' : '¡Los 4 sin fallar!') : 'Te quedaste sin fallos',
          detail: won ? `Con ${plural(m, 'fallo', 'fallos')}.` : `Encontraste ${solved().length} de 4 temas.`,
          share: `${won ? plural(m, 'fallo', 'fallos') : `${solved().length}/4 temas`}\n${guesses.map((g) => g.map((w) => ICON[groupOf(w)]).join('')).join('\n')}`,
        });
      }
      paint();
    }

    paint();
  },
};
