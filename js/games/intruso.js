import { el, pick, shuffle } from '../core.js';
import { GRUPOS } from '../data/grupos.js';
import { fx } from '../settings.js';

const ROUNDS = 10;
const SETS = GRUPOS.map((g) => new Set(g.words.map((w) => w.toLowerCase())));
const has = (i, w) => SETS[i].has(w.toLowerCase());

export function generate(rng) {
  return shuffle(GRUPOS.map((_, i) => i), rng).slice(0, ROUNDS).map((g) => {
    for (;;) {
      const three = shuffle(GRUPOS[g].words, rng).slice(0, 3);
      const odd = pick(GRUPOS[Math.floor(rng() * GRUPOS.length)].words, rng);
      if (has(g, odd)) continue;
      // El intruso no puede formar otro grupo con dos de las demás.
      if (SETS.some((_, i) => has(i, odd) && three.filter((w) => has(i, w)).length >= 2)) continue;
      return { group: GRUPOS[g].name, odd, words: shuffle([...three, odd], rng) };
    }
  });
}

const demo = (items) => `<div class="links two">${items.map(([t, c]) => `<span class="link ${c}">${t}</span>`).join('')}</div>`;

export default {
  id: 'intruso',
  name: 'El intruso',
  flag: 'aspa',
  desc: 'Señala la palabra que no encaja.',
  higher: true,
  best: (n) => `${n} de ${ROUNDS}`,
  tutorial: [
    { text: 'Tres de las cuatro palabras tienen algo en común. Una sobra.', art: demo([['Tango', ''], ['Vals', ''], ['Olla', ''], ['Samba', '']]) },
    { text: 'Toca la que no encaja: aquí, tres son bailes y la olla no.', art: demo([['Tango', ''], ['Vals', ''], ['Olla', 'right'], ['Samba', '']]) },
    { text: 'Son 10 rondas y solo hay una oportunidad en cada una. Con 7 aciertos superas el reto.', art: '<p class="target"><strong>7/10</strong></p>' },
  ],

  mount(root, ctx) {
    const rounds = generate(ctx.rng);
    const answers = ctx.progress?.answers ?? [];
    let done = !!ctx.result;
    let showing = false; // la ronda contestada sigue a la vista

    const dots = el('div', { class: 'dots', role: 'img' });
    const grid = el('div', { class: 'links two' });
    const note = el('p', { class: 'reveal', role: 'status' });
    const next = el('button', { type: 'button', class: 'btn primary', onclick: advance }, 'Siguiente');
    const review = el('ul', { class: 'solved' });
    root.append(dots, grid, note, next, review);

    const hits = () => answers.filter((a, i) => a === rounds[i].odd).length;

    function paint() {
      dots.replaceChildren(...rounds.map((r, i) => el('span', { class: `dot ${answers[i] == null ? '' : answers[i] === r.odd ? 'good' : 'wrong'}` })));
      dots.setAttribute('aria-label', `${hits()} aciertos en ${answers.length} rondas`);
      grid.hidden = note.hidden = done;
      next.hidden = done || !showing;
      review.hidden = !done;
      if (done) {
        review.replaceChildren(...rounds.map((r) => el('li', {}, el('strong', {}, r.odd), ` no es de «${r.group}»`)));
        return;
      }
      const at = showing ? answers.length - 1 : answers.length;
      const r = rounds[at];
      grid.replaceChildren(...r.words.map((w) => el('button', {
        type: 'button', disabled: showing, onclick: () => answer(w),
        class: `link ${showing && w === r.odd ? 'right' : ''} ${showing && w === answers[at] && w !== r.odd ? 'wrong' : ''}`,
      }, w)));
      note.textContent = showing ? `${answers[at] === r.odd ? '¡Bien!' : 'No era esa.'} El tema era: ${r.group}.` : `Ronda ${at + 1} de ${ROUNDS}`;
    }

    function answer(w) {
      const r = rounds[answers.length];
      answers.push(w);
      ctx.save({ answers });
      fx(w === r.odd ? 'good' : 'bad');
      showing = true;
      paint();
      next.focus();
    }

    function advance() {
      showing = false;
      if (answers.length === ROUNDS) {
        done = true;
        const n = hits();
        ctx.finish({
          won: n >= 7, score: n, title: n === ROUNDS ? '¡Pleno!' : `${n} de ${ROUNDS} intrusos`,
          detail: n >= 7 ? 'No se te escapa casi nada.' : 'Necesitabas 7 para superarlo.',
          share: `${n}/${ROUNDS}\n${answers.map((a, i) => (a === rounds[i].odd ? '🟦' : '🟥')).join('')}`,
        });
      }
      paint();
    }

    if (!done && answers.length === ROUNDS) advance(); else paint();
  },
};
