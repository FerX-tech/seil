import { clock, el, plural, shuffle, stopwatch } from '../core.js';
import { fx } from '../settings.js';

const N = 9;
const ROCKS = 13;
const LIVES = 3;
const CELLS = Array.from({ length: N * N }, (_, i) => i);
const NEAR = CELLS.map((i) => CELLS.filter((j) => j !== i
  && Math.abs((i % N) - (j % N)) <= 1 && Math.abs(Math.floor(i / N) - Math.floor(j / N)) <= 1));

/** Abre una casilla y, si no tiene escollos cerca, también las de alrededor. */
export function reveal(open, counts, i) {
  const todo = [i];
  while (todo.length) {
    const c = todo.pop();
    if (open.has(c)) continue;
    open.add(c);
    if (counts[c] === 0) todo.push(...NEAR[c]);
  }
}

/** Comprueba que se puede terminar solo con lógica. */
export function solvable(counts, rocks, start) {
  const open = new Set(), flags = new Set();
  reveal(open, counts, start);
  for (let moved = true; moved;) {
    moved = false;
    const facts = [];
    for (const c of open) {
      const hidden = NEAR[c].filter((j) => !open.has(j) && !flags.has(j));
      if (hidden.length) facts.push([hidden, counts[c] - NEAR[c].filter((j) => flags.has(j)).length]);
    }
    const conclude = (cells, n) => {
      if (!cells.length || (n !== 0 && n !== cells.length)) return;
      for (const c of cells) if (!open.has(c) && !flags.has(c)) { moved = true; if (n) flags.add(c); else reveal(open, counts, c); }
    };
    for (const [cells, n] of facts) conclude(cells, n);
    if (moved) continue;
    for (const [a, na] of facts) for (const [b, nb] of facts) {
      if (a.length < b.length && a.every((c) => b.includes(c))) conclude(b.filter((c) => !a.includes(c)), nb - na);
      if (moved) break;
    }
  }
  return open.size === N * N - rocks.size;
}

export function generate(rng) {
  for (;;) {
    const start = (2 + Math.floor(rng() * 5)) * N + 2 + Math.floor(rng() * 5);
    const rocks = new Set(shuffle(CELLS.filter((c) => c !== start && !NEAR[start].includes(c)), rng).slice(0, ROCKS));
    const counts = CELLS.map((c) => (rocks.has(c) ? -1 : NEAR[c].filter((j) => rocks.has(j)).length));
    if (solvable(counts, rocks, start)) return { rocks, counts, start };
  }
}

const ROCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20l5-11 4 4 3-7 6 14z" fill="currentColor"/></svg>';
const BUOY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l5 9H7z" fill="#d8312b"/><path d="M5 13h14l-3 7H8z" fill="#d8312b"/></svg>';
const demo = (items) => `<div class="sea demo-sea">${items.map((c) => `<span class="sea-cell ${c === '' ? '' : c === 'b' ? '' : 'open'} n${c}">${c === 'b' ? BUOY : c === 'r' ? ROCK : c === 0 ? '' : c}</span>`).join('')}</div>`;

export default {
  id: 'escollos',
  name: 'Escollos',
  flag: 'romeo',
  desc: 'Navega sin chocar con las rocas.',
  best: clock,
  tutorial: [
    { text: 'Hay 13 rocas bajo el agua. Cada número dice cuántas hay en las 8 casillas de alrededor.', art: demo([0, 1, '', 0, 2, '', 0, 1, '']) },
    { text: 'Toca para explorar. Con Boya señalas dónde crees que hay una roca, para no tocarla.', art: demo([0, 1, 'b', 0, 2, 'b', 0, 1, 1]) },
    { text: 'El barco aguanta 2 choques; al tercero se hunde. Siempre se puede resolver sin adivinar.', art: demo([1, 1, 1, 1, 'r', 1, 1, 1, 1]) },
  ],

  mount(root, ctx) {
    const { rocks, counts, start } = generate(ctx.rng);
    const open = new Set(ctx.progress?.open ?? []);
    const buoys = new Set(ctx.progress?.buoys ?? []);
    const hits = new Set(ctx.progress?.hits ?? []);
    reveal(open, counts, start);
    let done = !!ctx.result;
    let marking = false;

    const time = el('span', { class: 'meter' }, clock(ctx.progress?.ms ?? 0));
    const watch = stopwatch(ctx.progress?.ms ?? 0, (ms) => { time.textContent = clock(ms); });
    const save = () => ctx.save({ open: [...open], buoys: [...buoys], hits: [...hits], ms: watch.ms });
    const info = el('p', { class: 'lives', role: 'status' });
    const cells = CELLS.map((i) => el('button', {
      type: 'button', class: 'sea-cell', onclick: () => tap(i, marking),
      oncontextmenu: (e) => { e.preventDefault(); tap(i, true); },
    }));
    const modes = [['Explorar', false], ['Boya', true]].map(([label, v]) => el('button', { type: 'button', class: 'btn', onclick: () => { marking = v; paint(); } }, label));
    const tools = el('div', { class: 'tools' }, modes);
    root.append(time, info, el('div', { class: 'sea' }, cells), tools);

    function paint() {
      cells.forEach((b, i) => {
        const seen = open.has(i) || (done && !rocks.has(i));
        const rock = hits.has(i) || (done && rocks.has(i));
        const n = counts[i];
        b.className = `sea-cell ${seen ? `open n${n}` : ''} ${rock ? 'rock' : ''} ${hits.has(i) ? 'hit' : ''}`;
        const art = rock ? ROCK : !seen && buoys.has(i) ? BUOY : seen && n ? String(n) : '';
        if (b.innerHTML !== art) b.innerHTML = art;
        b.setAttribute('aria-label', `Fila ${Math.floor(i / N) + 1}, columna ${(i % N) + 1}: ${rock ? 'roca' : seen ? n || 'agua' : buoys.has(i) ? 'boya' : 'sin explorar'}`);
        b.disabled = done;
      });
      const left = LIVES - hits.size;
      info.textContent = `${plural(Math.max(0, ROCKS - hits.size - buoys.size), 'roca', 'rocas')} por señalar. ${left === 1 ? 'Un choque más y te hundes.' : `Aguantas ${plural(left - 1, 'choque', 'choques')}.`}`;
      modes.forEach((m, k) => m.setAttribute('aria-pressed', marking === !!k));
      time.hidden = info.hidden = tools.hidden = done;
    }

    function dig(i) {
      if (hits.has(i) || buoys.has(i) || open.has(i)) return;
      if (rocks.has(i)) { hits.add(i); fx('bad'); } else reveal(open, counts, i);
    }

    function tap(i, mark) {
      if (done || hits.has(i)) return;
      if (open.has(i)) {
        // Un número ya cubierto abre el resto de sus vecinas.
        const marked = NEAR[i].filter((j) => buoys.has(j) || hits.has(j)).length;
        if (counts[i] && marked === counts[i]) NEAR[i].forEach(dig);
      } else if (mark) buoys.has(i) ? buoys.delete(i) : buoys.add(i);
      else dig(i);
      for (const b of buoys) if (open.has(b)) buoys.delete(b);

      const won = open.size === N * N - ROCKS, sunk = hits.size >= LIVES;
      if (won || sunk) {
        done = true;
        watch.stop();
        ctx.finish({
          won: won && !sunk, score: Math.round(watch.ms),
          title: sunk ? 'Barco hundido' : hits.size ? '¡Has llegado a puerto!' : '¡Travesía perfecta!',
          detail: sunk ? `Exploraste ${open.size} de ${N * N - ROCKS} casillas.` : `En ${clock(watch.ms)} y con ${plural(hits.size, 'choque', 'choques')}.`,
          share: sunk ? 'barco hundido' : `a puerto en ${clock(watch.ms)}, ${plural(hits.size, 'choque', 'choques')}`,
        });
      } else save();
      paint();
    }

    if (!done) watch.start();
    paint();
    return () => { watch.stop(); if (!done) save(); };
  },
};
