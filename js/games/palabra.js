import { el, ignoreKeys, plural, rngFrom, shuffle } from '../core.js';
import { PALABRAS } from '../data/palabras.js';

const TRIES = 6;
export const ROWS = ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'];
const LABEL = { ok: 'en su sitio', near: 'en otro sitio', no: 'no está' };

// Baraja fija recorrida día a día: ninguna palabra se repite hasta agotar la lista.
const deck = shuffle(PALABRAS, rngFrom('seil-palabras-1'));
export const wordFor = (n) => deck[(((n - 1) % deck.length) + deck.length) % deck.length];

export function check(guess, word) {
  const out = Array(5).fill('no');
  const left = [];
  for (let i = 0; i < 5; i++) guess[i] === word[i] ? (out[i] = 'ok') : left.push(word[i]);
  for (let i = 0; i < 5; i++) {
    const at = out[i] === 'ok' ? -1 : left.indexOf(guess[i]);
    if (at >= 0) { out[i] = 'near'; left.splice(at, 1); }
  }
  return out;
}

const demo = (word, marks) => `<div class="letters">${[...word].map((c, i) => `<span class="letter ${marks.split(' ')[i]}">${c}</span>`).join('')}</div>`;

export default {
  id: 'palabra',
  name: 'Palabra oculta',
  flag: 'marco',
  desc: 'Encuentra la palabra en 6 intentos.',
  tutorial: [
    { text: 'Escribe una palabra de 5 letras y pulsa Enviar.', art: demo('barco', 'typed typed typed typed typed') },
    { text: 'Azul: la B está en su sitio. Amarillo: la A está en la palabra, pero en otro lugar. Gris: el resto no está.', art: demo('barco', 'ok near no no no') },
    { text: 'Usa lo que descubras para acertar en 6 intentos. Las tildes no cuentan.', art: demo('bella', 'ok ok ok ok ok') },
  ],
  best: (n) => plural(n, 'intento', 'intentos'),

  mount(root, ctx) {
    const word = wordFor(ctx.number);
    const guesses = ctx.progress?.guesses ?? [];
    let current = '';
    let done = !!ctx.result;
    let fresh = -1; // fila recién enviada: se destapa con animación

    const cells = Array.from({ length: TRIES }, () =>
      Array.from({ length: 5 }, () => el('div', { class: 'letter', role: 'img', 'aria-label': 'vacía' })));
    const board = el('div', { class: 'letters' }, cells.flat());
    const note = el('p', { class: 'note', role: 'status' });
    const keys = {};
    const key = (k, label, cls = '') =>
      (keys[k] = el('button', { type: 'button', class: `key ${cls}`, 'aria-label': label, onclick: () => press(k) },
        k === 'enter' ? 'Enviar' : k === 'back' ? '⌫' : k));
    const keyboard = el('div', { class: 'keyboard' }, ROWS.map((row, i) => el('div', { class: 'keyrow' },
      i === 2 ? key('enter', 'Enviar', 'wide') : null,
      [...row].map((k) => key(k, k)),
      i === 2 ? key('back', 'Borrar', 'wide') : null)));
    root.append(board, note, keyboard);

    function paint() {
      const best = {};
      cells.forEach((row, y) => {
        const text = guesses[y] ?? (y === guesses.length && !done ? current : '');
        const marks = guesses[y] ? check(guesses[y], word) : null;
        row.forEach((cell, x) => {
          const ch = text[x] ?? '';
          cell.textContent = ch;
          cell.className = `letter ${marks ? marks[x] : ch ? 'typed' : ''} ${y === fresh ? 'reveal-row' : ''}`;
          cell.setAttribute('aria-label', ch ? `${ch}${marks ? `, ${LABEL[marks[x]]}` : ''}` : 'vacía');
          if (marks && best[ch] !== 'ok' && !(best[ch] === 'near' && marks[x] === 'no')) best[ch] = marks[x];
        });
      });
      for (const [k, state] of Object.entries(best)) {
        keys[k].classList.remove('ok', 'near', 'no');
        keys[k].classList.add(state);
        keys[k].setAttribute('aria-label', `${k}, ${LABEL[state]}`);
      }
      keyboard.hidden = done;
      fresh = -1;
    }

    function press(k) {
      if (done) return;
      note.textContent = '';
      if (k === 'back') current = current.slice(0, -1);
      else if (k !== 'enter') { if (current.length < 5) current += k; }
      else if (current.length < 5) note.textContent = 'Faltan letras: la palabra tiene 5.';
      else if (guesses.includes(current)) note.textContent = 'Esa palabra ya la has probado.';
      else {
        guesses.push(current);
        fresh = guesses.length - 1;
        const won = current === word;
        current = '';
        ctx.save({ guesses });
        if (won || guesses.length === TRIES) {
          done = true;
          const icon = { ok: '🟦', near: '🟨', no: '⬜' };
          ctx.finish({
            won,
            score: guesses.length,
            title: won ? `¡La tienes en ${guesses.length}!` : 'Se escapó por hoy',
            detail: `La palabra era «${word}».`,
            share: `${won ? guesses.length : 'X'}/${TRIES}\n${guesses.map((g) => check(g, word).map((m) => icon[m]).join('')).join('\n')}`,
          });
        }
      }
      paint();
    }

    function onKey(e) {
      if (done || ignoreKeys(e)) return;
      if (e.target.closest?.('a, summary, button:not(.key)')) return;
      const k = e.key === 'Enter' ? 'enter' : e.key === 'Backspace' ? 'back' : e.key.toLowerCase();
      if (!keys[k]) return;
      e.preventDefault();
      press(k);
    }
    document.addEventListener('keydown', onKey);
    paint();
    return () => document.removeEventListener('keydown', onKey);
  },
};
