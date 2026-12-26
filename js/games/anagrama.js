import { fx } from '../settings.js';
import { el, ignoreKeys, plural, rngFrom, shuffle } from '../core.js';
import { ANAGRAMAS } from '../data/anagramas.js';

const PER_DAY = 4;
export const plain = (w) => w.replace(/[áéíóúü]/g, (c) => 'aeiouu'['áéíóúü'.indexOf(c)]);

export function generate(number, rng) {
  const perCycle = Math.floor(ANAGRAMAS.length / PER_DAY);
  const n = Math.max(0, number - 1);
  const deck = shuffle(ANAGRAMAS, rngFrom(`seil-anagramas-${Math.floor(n / perCycle)}`));
  const at = (n % perCycle) * PER_DAY;
  return deck.slice(at, at + PER_DAY)
    .sort((a, b) => a.word.length - b.word.length)
    .map(({ word, clue }) => {
      const target = plain(word);
      let letters;
      do letters = shuffle([...target], rng); while (letters.join('') === target);
      return { word, clue, target, letters };
    });
}

const demo = (text, cls = '') => `<div class="slots">${[...text].map((c) => `<span class="slot ${c === '_' ? '' : cls || 'typed'}">${c === '_' ? '' : c}</span>`).join('')}</div>`;

export default {
  id: 'anagrama',
  name: 'Anagrama',
  flag: 'franjas',
  desc: 'Ordena las letras de 4 palabras.',
  best: (n) => plural(n, 'ayuda', 'ayudas'),
  tutorial: [
    { text: 'Las letras de una palabra están desordenadas. La pista te dice qué buscar.', art: `<p>Guía a los barcos de noche</p>${demo('rofa')}` },
    { text: 'Toca las letras en orden para colocarlas. Si te equivocas, toca una letra colocada para quitarla.', art: demo('fa__') },
    { text: 'Hay 4 palabras. Si te atascas, Ayuda coloca la siguiente letra. Las tildes no cuentan.', art: demo('faro', 'ok') },
  ],

  mount(root, ctx) {
    const puzzles = generate(ctx.number, ctx.rng);
    let index = ctx.progress?.index ?? 0;
    let hints = ctx.progress?.hints ?? 0;
    let placed = []; // posiciones de la bandeja, en orden
    let done = !!ctx.result;

    const count = el('p', { class: 'lives' });
    const clue = el('p', { class: 'clue' });
    const slots = el('div', { class: 'slots' });
    const tray = el('div', { class: 'tray' });
    const note = el('p', { class: 'note', role: 'status' });
    const solved = el('ul', { class: 'solved' });
    const tools = el('div', { class: 'tools' },
      el('button', { type: 'button', class: 'btn', onclick: () => { placed = []; puzzles[index].letters = shuffle(puzzles[index].letters, Math.random); note.textContent = ''; paint(); } }, 'Mezclar'),
      el('button', { type: 'button', class: 'btn', onclick: () => { placed = []; note.textContent = ''; paint(); } }, 'Vaciar'),
      el('button', { type: 'button', class: 'btn', onclick: hint }, 'Ayuda'));
    root.append(count, clue, slots, tray, note, tools, solved);

    function paint() {
      const past = done ? puzzles : puzzles.slice(0, index);
      solved.replaceChildren(...past.map((p) => el('li', {}, el('strong', {}, p.word), ` ${p.clue}`)));
      for (const n of [count, clue, slots, tray, note, tools]) n.hidden = done;
      if (done) return;
      const p = puzzles[index];
      count.textContent = `Palabra ${index + 1} de ${PER_DAY}`;
      clue.textContent = p.clue;
      slots.replaceChildren(...p.letters.map((_, i) => {
        const at = placed[i];
        return at == null
          ? el('span', { class: 'slot' })
          : el('button', { type: 'button', class: 'slot typed', 'aria-label': `Quitar ${p.letters[at]}`, onclick: () => { placed.splice(i, 1); note.textContent = ''; paint(); } }, p.letters[at]);
      }));
      tray.replaceChildren(...p.letters.map((c, i) => el('button', {
        type: 'button', class: 'key', disabled: placed.includes(i), onclick: () => put(i),
      }, c)));
    }

    function put(i) {
      const p = puzzles[index];
      placed.push(i);
      note.textContent = '';
      if (placed.length === p.letters.length) {
        if (placed.map((n) => p.letters[n]).join('') === p.target) next();
        else { note.textContent = 'No es esa. Toca una letra para quitarla.'; fx('bad'); }
      }
      paint();
    }

    function hint() {
      const p = puzzles[index];
      let ok = 0; // conserva el principio que ya esté bien
      while (ok < placed.length && p.letters[placed[ok]] === p.target[ok]) ok++;
      placed = placed.slice(0, ok);
      hints++;
      ctx.save({ index, hints });
      put(p.letters.findIndex((c, i) => c === p.target[ok] && !placed.includes(i)));
    }

    function next() {
      index++;
      placed = [];
      ctx.save({ index, hints });
      if (index < PER_DAY) { fx('good'); return; }
      done = true;
      ctx.finish({
        won: true, score: hints,
        title: hints ? '¡Las 4 palabras!' : '¡Las 4 sin ayuda!',
        detail: hints ? `Con ${plural(hints, 'ayuda', 'ayudas')}.` : 'No has necesitado ni una pista de más.',
        share: hints ? `4 palabras con ${plural(hints, 'ayuda', 'ayudas')}` : '4 palabras sin ayuda',
      });
    }

    function onKey(e) {
      if (done || ignoreKeys(e)) return;
      const p = puzzles[index];
      if (e.key === 'Backspace') { placed.pop(); note.textContent = ''; paint(); } else {
        const i = p.letters.findIndex((c, n) => c === plain(e.key.toLowerCase()) && !placed.includes(n));
        if (i < 0) return;
        put(i);
      }
      e.preventDefault();
    }
    document.addEventListener('keydown', onKey);
    paint();
    return () => document.removeEventListener('keydown', onKey);
  },
};
