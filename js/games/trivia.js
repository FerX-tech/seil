import { el, rngFrom, shuffle } from '../core.js';
import { TRIVIA } from '../data/trivia.js';
import { fx } from '../settings.js';

const COUNT = 5;

export function generate(number, rng) {
  const perCycle = Math.floor(TRIVIA.length / COUNT);
  const n = Math.max(0, number - 1);
  const deck = shuffle(TRIVIA, rngFrom(`seil-trivia-${Math.floor(n / perCycle)}`));
  const at = (n % perCycle) * COUNT;
  return deck.slice(at, at + COUNT).map((q) => ({ ...q, options: shuffle(q.options, rng) }));
}

const demo = (items) => `<div class="options">${items.map(([t, c]) => `<span class="option ${c}">${t}</span>`).join('')}</div>`;

export default {
  id: 'trivia',
  name: 'Trivia del día',
  flag: 'zulu',
  desc: 'Cinco preguntas de cultura general.',
  higher: true,
  best: (n) => `${n} de ${COUNT}`,
  tutorial: [
    { text: 'Cinco preguntas al día: ciencia, geografía, historia, arte y algo más.', art: demo([['París', ''], ['Roma', '']]) },
    { text: 'Solo hay un intento por pregunta. Verás la respuesta correcta al momento.', art: demo([['París', 'wrong'], ['Roma', 'right']]) },
    { text: 'Con 3 aciertos superas el reto. No hay prisa: nadie cuenta el tiempo.', art: '<p class="target"><strong>3/5</strong></p>' },
  ],

  mount(root, ctx) {
    const questions = generate(ctx.number, ctx.rng);
    const answers = ctx.progress?.answers ?? [];
    let done = !!ctx.result;
    let showing = false;

    const dots = el('div', { class: 'dots', role: 'img' });
    const title = el('h2', { class: 'question' });
    const options = el('div', { class: 'options' });
    const next = el('button', { type: 'button', class: 'btn primary', onclick: advance }, 'Siguiente');
    const review = el('ul', { class: 'solved' });
    root.append(dots, title, options, next, review);

    const hits = () => answers.filter((a, i) => a === questions[i].answer).length;

    function paint() {
      dots.replaceChildren(...questions.map((q, i) => el('span', { class: `dot ${answers[i] == null ? '' : answers[i] === q.answer ? 'good' : 'wrong'}` })));
      dots.setAttribute('aria-label', `${hits()} aciertos en ${answers.length} preguntas`);
      title.hidden = options.hidden = done;
      next.hidden = done || !showing;
      review.hidden = !done;
      if (done) {
        review.replaceChildren(...questions.map((q) => el('li', {}, q.question, ' ', el('strong', { class: 'as-is' }, q.answer))));
        return;
      }
      const at = showing ? answers.length - 1 : answers.length;
      const q = questions[at];
      title.textContent = q.question;
      options.replaceChildren(...q.options.map((o) => el('button', {
        type: 'button', disabled: showing, onclick: () => answer(o),
        class: `option ${showing && o === q.answer ? 'right' : ''} ${showing && o === answers[at] && o !== q.answer ? 'wrong' : ''}`,
      }, o)));
    }

    function answer(o) {
      const q = questions[answers.length];
      answers.push(o);
      ctx.save({ answers });
      fx(o === q.answer ? 'good' : 'bad');
      showing = true;
      paint();
      next.focus();
    }

    function advance() {
      showing = false;
      if (answers.length === COUNT) {
        done = true;
        const n = hits();
        ctx.finish({
          won: n >= 3, score: n, title: n === COUNT ? '¡Pleno!' : `${n} de ${COUNT} aciertos`,
          detail: n >= 3 ? 'Reto superado.' : 'Necesitabas 3 para superarlo.',
          share: `${n}/${COUNT}\n${answers.map((a, i) => (a === questions[i].answer ? '🟦' : '🟥')).join('')}`,
        });
      }
      paint();
    }

    if (!done && answers.length === COUNT) advance(); else paint();
  },
};
