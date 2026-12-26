import { el, plural } from '../core.js';
import { FLAGS, flagSVG } from '../flags.js';
import { fx, tone } from '../settings.js';

const PADS = ['marco', 'mitades', 'rombo', 'cruz', 'disco', 'aspa', 'diagonal', 'franjas', 'damero'];
const FIRST = 3;
const LAST = 14;
const LIVES = 3;
const GOAL = 7;
const NOTES = [262, 294, 330, 392, 440, 523, 587, 659, 784];

export function generate(rng) {
  const out = [];
  while (out.length < LAST) {
    const p = Math.floor(rng() * PADS.length);
    if (p !== out.at(-1)) out.push(p);
  }
  return out;
}

const demo = (on) => `<div class="signals demo-signals">${PADS.slice(0, 6).map((f, i) => `<span class="signal ${i === on ? 'lit' : ''}">${flagSVG(f)}</span>`).join('')}</div>`;

export default {
  id: 'secuencia',
  name: 'Secuencia',
  flag: 'diana',
  desc: 'Repite una serie cada vez más larga.',
  higher: true,
  best: (n) => plural(n, 'bandera', 'banderas'),
  tutorial: [
    { text: 'Fíjate en el orden en que se iluminan las banderas.', art: demo(1) },
    { text: 'Cuando acabe, repite la serie tocándolas en el mismo orden.', art: demo(3) },
    { text: 'Cada ronda añade una bandera. Tienes 3 fallos, y con una serie de 7 superas el reto.', art: '<p class="target"><strong>7</strong></p>' },
  ],

  mount(root, ctx) {
    const series = generate(ctx.rng);
    let length = ctx.progress?.length ?? FIRST;
    let lives = ctx.progress?.lives ?? LIVES;
    let done = !!ctx.result;
    let phase = 'idle'; // idle, show, play
    let at = 0;
    let timer = null;

    const info = el('p', { class: 'clue', role: 'status' });
    const hearts = el('p', { class: 'lives' });
    const pads = PADS.map((f, i) => el('button', { type: 'button', class: 'signal', 'aria-label': FLAGS[f].name, html: flagSVG(f), onclick: () => tap(i) }));
    const board = el('div', { class: 'signals' }, pads);
    const go = el('button', { type: 'button', class: 'btn primary', onclick: show });
    root.append(info, hearts, board, go);

    function paint(text) {
      info.textContent = text;
      hearts.textContent = `Serie de ${length}. Te ${lives === 1 ? 'queda' : 'quedan'} ${plural(lives, 'fallo', 'fallos')}`;
      go.textContent = length === FIRST && lives === LIVES ? 'Empezar' : 'Ver la serie';
      go.hidden = done || phase !== 'idle';
      info.hidden = hearts.hidden = board.hidden = done;
      board.classList.toggle('playing', phase === 'play');
    }

    function flash(i, ms) {
      pads[i].classList.add('lit');
      tone(NOTES[i], 0, ms / 1000 + 0.1);
      setTimeout(() => pads[i].classList.remove('lit'), ms);
    }

    function show() {
      phase = 'show';
      at = 0;
      paint('Mira…');
      const step = Math.max(380, 640 - length * 20);
      let k = 0;
      const tick = () => {
        if (k < length) {
          flash(series[k++], step * 0.7);
          timer = setTimeout(tick, step);
        } else { phase = 'play'; paint('Te toca'); }
      };
      timer = setTimeout(tick, 500);
    }

    function tap(i) {
      if (phase !== 'play') return;
      flash(i, 180);
      if (series[at] !== i) {
        lives--;
        phase = 'idle';
        ctx.save({ length, lives });
        if (!lives) return end();
        fx('bad');
        paint('Esa no era. Inténtalo otra vez.');
      } else if (++at === length) {
        phase = 'idle';
        length++;
        ctx.save({ length, lives });
        if (length > LAST) return end();
        timer = setTimeout(show, 900);
        phase = 'show';
        paint('¡Bien! Una más…');
      }
    }

    function end() {
      done = true;
      const n = length - 1 >= FIRST ? length - 1 : 0;
      ctx.finish({
        won: n >= GOAL, score: n, title: n === LAST ? '¡Memoria perfecta!' : n ? `Serie de ${n}` : 'Hoy no ha habido suerte',
        detail: n >= GOAL ? '¡Reto superado!' : `Con una serie de ${GOAL} superas el reto.`,
        share: `serie de ${n}`,
      });
      paint('');
    }

    paint(length > FIRST ? 'Seguimos donde lo dejaste' : 'Memoriza el orden');
    return () => clearTimeout(timer);
  },
};
