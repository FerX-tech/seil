import { clock, el, stopwatch } from '../core.js';

const N = 6;
const SOURCE = 2 * N + 2;
// Lados en orden horario: arriba 1, derecha 2, abajo 4, izquierda 8
const STEP = [-N, 1, N, -1];
const neighbour = (i, d) => {
  const j = i + STEP[d];
  if (j < 0 || j >= N * N || (d % 2 && Math.floor(j / N) !== Math.floor(i / N))) return -1;
  return j;
};
export const turn = (mask, times) => {
  let m = mask;
  for (let k = 0; k < times % 4; k++) m = ((m << 1) | (m >> 3)) & 15;
  return m;
};

/** Casillas unidas al amarre con esos giros. */
export function linked(tiles, turns) {
  const masks = tiles.map((m, i) => turn(m, turns[i]));
  const seen = new Set([SOURCE]), todo = [SOURCE];
  while (todo.length) {
    const i = todo.pop();
    for (let d = 0; d < 4; d++) {
      const j = neighbour(i, d);
      if (j >= 0 && !seen.has(j) && masks[i] & (1 << d) && masks[j] & (1 << ((d + 2) % 4))) { seen.add(j); todo.push(j); }
    }
  }
  return seen;
}

export function generate(rng) {
  const tiles = Array(N * N).fill(0);
  const inside = [SOURCE];
  const degree = (m) => [1, 2, 4, 8].filter((b) => m & b).length;
  while (inside.length < N * N) {
    // Suele seguir desde lo último añadido: da cabos más largos.
    const i = inside[rng() < 0.6 ? inside.length - 1 : Math.floor(rng() * inside.length)];
    const free = degree(tiles[i]) < 3 ? [0, 1, 2, 3].filter((d) => neighbour(i, d) >= 0 && !tiles[neighbour(i, d)] && neighbour(i, d) !== SOURCE) : [];
    if (!free.length) {
      const k = inside.findIndex((c) => degree(tiles[c]) < 3 && [0, 1, 2, 3].some((d) => neighbour(c, d) >= 0 && !tiles[neighbour(c, d)] && neighbour(c, d) !== SOURCE));
      if (k < 0) return generate(rng); // sin salida: se empieza otro
      inside.push(...inside.splice(k, 1));
      if (degree(tiles[inside.at(-1)]) >= 3) continue;
    } else {
      const d = free[Math.floor(rng() * free.length)], j = neighbour(i, d);
      tiles[i] |= 1 << d;
      tiles[j] |= 1 << ((d + 2) % 4);
      inside.push(j);
    }
  }
  let turns;
  do turns = tiles.map(() => Math.floor(rng() * 4)); while (linked(tiles, turns).size > N * N / 2);
  return { tiles, turns };
}

const ENDS = ['M20 20V0', 'M20 20H40', 'M20 20V40', 'M20 20H0'];
const drawing = (mask, source) => {
  const d = ENDS.filter((_, k) => mask & (1 << k)).join('');
  const end = [1, 2, 4, 8].includes(mask);
  return `<svg viewBox="0 0 40 40" aria-hidden="true"><path class="cord" d="${d}"/><path class="strandlet" d="${d}"/>${source ? '<circle class="mooring" cx="20" cy="20" r="10"/>' : end ? '<circle class="float" cx="20" cy="20" r="7"/>' : ''}</svg>`;
};
const demo = (items) => `<div class="ropes demo-ropes">${items.map(([m, lit, s]) => `<span class="rope-cell ${lit ? 'lit' : ''}">${drawing(m, s)}</span>`).join('')}</div>`;

export default {
  id: 'cabos',
  name: 'Cabos',
  flag: 'golf',
  desc: 'Gira las piezas y une todos los cabos.',
  best: clock,
  tutorial: [
    { text: 'El amarre rojo tiene que quedar unido con todas las piezas.', art: demo([[2, true, true], [5, false], [8, false]]) },
    { text: 'Toca una pieza para girarla un cuarto de vuelta. Las que están unidas al amarre se iluminan.', art: demo([[2, true, true], [10, true], [8, true]]) },
    { text: 'Termina cuando no queda ningún cabo suelto. Empieza por las esquinas y los bordes.', art: demo([[2, true, true], [10, true], [8, true]]) },
  ],

  mount(root, ctx) {
    const { tiles, turns: initial } = generate(ctx.rng);
    const turns = ctx.progress?.turns ?? [...initial];
    let done = !!ctx.result;
    // Terminada, se enseña la solución original (sin giros).
    if (done) turns.fill(0);

    const time = el('span', { class: 'meter' }, clock(ctx.progress?.ms ?? 0));
    const watch = stopwatch(ctx.progress?.ms ?? 0, (ms) => { time.textContent = clock(ms); });
    const save = () => ctx.save({ turns, ms: watch.ms });
    const info = el('p', { class: 'lives', role: 'status' });
    const cells = tiles.map((m, i) => el('button', { type: 'button', class: 'rope-cell', html: drawing(m, i === SOURCE), onclick: () => tap(i) }));
    root.append(time, info, el('div', { class: 'ropes' }, cells));

    function paint() {
      const lit = linked(tiles, turns);
      cells.forEach((c, i) => {
        c.classList.toggle('lit', lit.has(i));
        c.firstChild.style.transform = `rotate(${turns[i] * 90}deg)`;
        c.setAttribute('aria-label', `Fila ${Math.floor(i / N) + 1}, columna ${(i % N) + 1}: ${lit.has(i) ? 'unida' : 'suelta'}`);
        c.disabled = done;
      });
      info.textContent = `${lit.size} de ${N * N} unidas`;
      time.hidden = info.hidden = done;
      return lit.size;
    }

    function tap(i) {
      turns[i]++;
      if (paint() === N * N) {
        done = true;
        watch.stop();
        ctx.finish({
          won: true, score: Math.round(watch.ms), title: '¡Todo bien amarrado!',
          detail: `En ${clock(watch.ms)}.`, share: `todo unido en ${clock(watch.ms)}`,
        });
        paint();
      } else save();
    }

    if (!done) watch.start();
    paint();
    return () => { watch.stop(); if (!done) save(); };
  },
};
