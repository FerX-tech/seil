import { el, ignoreKeys, plural, rngFrom, shuffle } from '../core.js';
import { REFRANES } from '../data/textos.js';
import { fx } from '../settings.js';
import { plain } from './anagrama.js';
import { ROWS } from './palabra.js';

const ALPHABET = [...'abcdefghijklmnñopqrstuvwxyz'];

export function generate(number, rng) {
  const n = Math.max(0, number - 1);
  const deck = shuffle(REFRANES, rngFrom(`seil-refranes-${Math.floor(n / REFRANES.length)}`));
  const phrase = deck[n % REFRANES.length];
  const text = plain(phrase.toLowerCase());
  const codes = Object.fromEntries(shuffle(ALPHABET, rng).map((c, i) => [c, i + 1]));
  const letters = [...new Set(text.replace(/ /g, ''))];
  const given = shuffle(letters, rng).slice(0, Math.max(2, Math.round(letters.length * 0.25)));
  return { phrase, text, codes, letters, given };
}

const demo = (items) => `<div class="cipher">${items.map(([c, n]) => `<span class="cipher-cell ${c ? 'given' : ''}"><b>${c}</b><small>${n}</small></span>`).join('')}</div>`;

export default {
  id: 'cifrado',
  name: 'Mensaje cifrado',
  flag: 'yankee',
  desc: 'Descubre el refrán letra a letra.',
  best: (n) => plural(n, 'ayuda', 'ayudas'),
  tutorial: [
    { text: 'Es un refrán en clave: cada número esconde siempre la misma letra.', art: demo([['m', 7], ['', 3], ['r', 12]]) },
    { text: 'Toca una casilla y elige una letra. Se rellenan todas las que llevan ese número.', art: demo([['m', 7], ['a', 3], ['r', 12]]) },
    { text: 'Empieza por las palabras cortas. Si te atascas, Ayuda descubre la letra elegida.', art: demo([['', 9], ['e', 5]]) },
  ],

  mount(root, ctx) {
    const { phrase, text, codes, letters, given } = generate(ctx.number, ctx.rng);
    const fixed = new Set([...given, ...(ctx.progress?.revealed ?? [])].map((c) => codes[c]));
    const answer = Object.fromEntries(letters.map((c) => [codes[c], c]));
    let map = ctx.result ? { ...answer } : { ...ctx.progress?.map };
    for (const code of fixed) map[code] = answer[code];
    let hints = ctx.progress?.hints ?? 0;
    let done = !!ctx.result;
    const order = [...new Set([...text].filter((c) => c !== ' ').map((c) => codes[c]))];
    let selected = order.find((c) => !map[c]);

    const cells = [];
    const board = el('div', { class: 'cipher' }, text.split(' ').map((word) => el('span', { class: 'cipher-word' }, [...word].map((c) => {
      const code = codes[c];
      const cell = el('button', { type: 'button', class: 'cipher-cell', onclick: () => { if (!fixed.has(code)) { selected = code; paint(); } } }, el('b'), el('small', {}, String(code)));
      cells.push({ cell, code });
      return cell;
    }))));
    const note = el('p', { class: 'note', role: 'status' });
    const keys = {};
    const keyboard = el('div', { class: 'keyboard' }, ROWS.map((row) => el('div', { class: 'keyrow' },
      [...row].map((k) => (keys[k] = el('button', { type: 'button', class: 'key', onclick: () => put(k) }, k))))));
    const tools = el('div', { class: 'tools' },
      el('button', { type: 'button', class: 'btn', onclick: () => put('') }, 'Borrar'),
      el('button', { type: 'button', class: 'btn', onclick: hint }, 'Ayuda'));
    const solution = el('p', { class: 'clue' }, `«${phrase}»`);
    root.append(solution, board, note, keyboard, tools);

    function paint() {
      const used = new Set(Object.values(map));
      for (const { cell, code } of cells) {
        cell.className = `cipher-cell ${fixed.has(code) ? 'given' : ''} ${!done && code === selected ? 'selected' : ''}`;
        cell.firstChild.textContent = map[code] ?? '';
        cell.setAttribute('aria-label', `${code}: ${map[code] ?? 'sin letra'}`);
        cell.disabled = done;
      }
      for (const [k, b] of Object.entries(keys)) b.classList.toggle('no', used.has(k));
      board.hidden = note.hidden = keyboard.hidden = tools.hidden = done;
      solution.hidden = !done;
    }

    const save = () => ctx.save({ map, hints, revealed: [...fixed].map((c) => answer[c]) });

    function put(letter) {
      if (done || selected == null) return;
      note.textContent = '';
      const owner = Object.keys(map).find((c) => map[c] === letter);
      if (letter && owner && fixed.has(Number(owner))) { note.textContent = `La ${letter.toUpperCase()} ya está descubierta.`; return; }
      if (letter && owner) delete map[owner];
      if (letter) map[selected] = letter; else delete map[selected];
      if (letter) advance();
      check();
    }

    function advance() {
      const at = order.indexOf(selected);
      selected = [...order.slice(at + 1), ...order.slice(0, at)].find((c) => !map[c]) ?? selected;
    }

    function hint() {
      if (selected == null || fixed.has(selected)) selected = order.find((c) => map[c] !== answer[c]);
      const owner = Object.keys(map).find((c) => map[c] === answer[selected]);
      if (owner) delete map[owner];
      map[selected] = answer[selected];
      fixed.add(selected);
      hints++;
      note.textContent = '';
      advance();
      check();
    }

    function check() {
      if (order.every((c) => map[c])) {
        const wrong = order.filter((c) => map[c] !== answer[c]).length;
        if (wrong) {
          fx('bad');
          note.textContent = `Casi. Hay ${plural(wrong, 'letra', 'letras')} fuera de sitio.`;
        } else {
          done = true;
          ctx.finish({
            won: true, score: hints, title: hints ? '¡Mensaje descifrado!' : '¡Descifrado sin ayuda!',
            detail: hints ? `Con ${plural(hints, 'ayuda', 'ayudas')}.` : 'Ni una sola pista.',
            share: hints ? `descifrado con ${plural(hints, 'ayuda', 'ayudas')}` : 'descifrado sin ayuda',
          });
        }
      }
      if (!done) save();
      paint();
    }

    function onKey(e) {
      if (done || ignoreKeys(e)) return;
      const k = e.key.toLowerCase();
      if (keys[k]) put(k); else if (e.key === 'Backspace') put(''); else return;
      e.preventDefault();
    }
    document.addEventListener('keydown', onKey);
    paint();
    return () => document.removeEventListener('keydown', onKey);
  },
};
