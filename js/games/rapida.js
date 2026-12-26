import { clock, el, ignoreKeys, pick, plural, stopwatch } from '../core.js';
import { fx } from '../settings.js';

const LIMIT = 60_000;
const GOAL = 12;

export function generate(rng) {
  const int = (a, b) => a + Math.floor(rng() * (b - a + 1));
  return Array.from({ length: 120 }, (_, i) => {
    const level = Math.min(3, Math.floor(i / 6));
    const op = pick(level === 0 ? ['+', '−'] : ['+', '−', '×', level > 1 ? '÷' : '×'], rng);
    const top = [12, 25, 50, 90][level];
    if (op === '×' || op === '÷') {
      const a = int(2, 5 + level * 2), b = int(3, 9);
      return op === '×' ? { text: `${a} × ${b}`, answer: a * b } : { text: `${a * b} ÷ ${a}`, answer: b };
    }
    const a = int(3, top), b = int(2, top);
    return op === '+' ? { text: `${a} + ${b}`, answer: a + b } : { text: `${Math.max(a, b) + 1} − ${Math.min(a, b)}`, answer: Math.max(a, b) + 1 - Math.min(a, b) };
  });
}

export default {
  id: 'rapida',
  name: 'Cuenta rápida',
  flag: 'diagonal',
  desc: 'Todas las cuentas que puedas en 60 s.',
  higher: true,
  best: (n) => plural(n, 'cuenta', 'cuentas'),
  tutorial: [
    { text: 'Resuelve tantas cuentas como puedas en 60 segundos.', art: '<p class="sum">7 × 6</p>' },
    { text: 'Escribe el resultado. En cuanto es correcto, pasa sola a la siguiente.', art: '<p class="sum">7 × 6</p><p class="typed-answer">42</p>' },
    { text: 'Pasar salta una cuenta, pero cuesta 3 segundos. Con 12 superas el reto.', art: '<span class="meter">1:00</span>' },
  ],

  mount(root, ctx) {
    const sums = generate(ctx.rng);
    let at = ctx.progress?.at ?? 0;
    let hits = ctx.progress?.hits ?? 0;
    let typed = '';
    let done = !!ctx.result;
    let running = false;

    const time = el('span', { class: 'meter' });
    const count = el('p', { class: 'lives' });
    const sum = el('p', { class: 'sum', 'aria-live': 'polite' });
    const answer = el('p', { class: 'typed-answer' });
    const begin = el('button', { type: 'button', class: 'btn primary', onclick: start }, ctx.progress?.ms ? 'Seguir' : 'Empezar');
    const pad = el('div', { class: 'numpad' }, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'Pasar'].map((k) =>
      el('button', { type: 'button', class: 'btn', 'aria-label': k === '⌫' ? 'Borrar' : k, onclick: () => press(k) }, k)));
    root.append(time, count, sum, answer, begin, pad);

    let penalty = ctx.progress?.penalty ?? 0;
    const save = () => ctx.save({ at, hits, penalty, ms: watch.ms });
    const left = () => LIMIT - watch.ms - penalty;
    const watch = stopwatch(ctx.progress?.ms ?? 0, () => {
      tick();
      if (left() <= 0) end();
    });
    const tick = () => {
      time.textContent = clock(left());
      time.classList.toggle('low', left() <= 10_000);
    };

    function paint() {
      count.textContent = plural(hits, 'cuenta', 'cuentas');
      sum.textContent = running ? sums[at].text : '¿Preparado?';
      answer.textContent = typed || '\u00a0';
      begin.hidden = running || done;
      pad.hidden = answer.hidden = !running;
      time.hidden = count.hidden = sum.hidden = done;
    }

    function start() {
      running = true;
      watch.start();
      paint();
    }

    function press(k) {
      if (!running) return;
      if (k === '⌫') typed = typed.slice(0, -1);
      else if (k === 'Pasar') { penalty += 3000; at++; typed = ''; tick(); save(); if (left() <= 0) { end(); return; } } else {
        typed = (typed + k).slice(0, 4);
        if (Number(typed) === sums[at].answer) { hits++; at++; typed = ''; fx('good'); save(); }
      }
      if (at >= sums.length) end(); else paint();
    }

    function end() {
      if (done) return;
      done = true;
      running = false;
      watch.stop();
      ctx.finish({
        won: hits >= GOAL, score: hits, title: `${plural(hits, 'cuenta', 'cuentas')} en 60 segundos`,
        detail: hits >= GOAL ? '¡Reto superado!' : `Con ${GOAL} superas el reto.`,
        share: `${plural(hits, 'cuenta', 'cuentas')} en 60 s`,
      });
      paint();
    }

    function onKey(e) {
      if (!running || ignoreKeys(e)) return;
      if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else return;
      e.preventDefault();
    }
    document.addEventListener('keydown', onKey);
    tick();
    paint();
    return () => {
      document.removeEventListener('keydown', onKey);
      watch.stop();
      if (!done && watch.ms) save();
    };
  },
};
