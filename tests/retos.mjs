// Comprueba los retos de los próximos 1000 días. Uso: node tests/retos.mjs
import { dayNumber, rngFrom, shiftDay } from '../js/core.js';
import { PALABRAS } from '../js/data/palabras.js';
import { check, wordFor } from '../js/games/palabra.js';
import * as sudoku from '../js/games/sudoku.js';
import * as calculo from '../js/games/calculo.js';
import { deal } from '../js/games/parejas.js';

export function run() {
  const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
  const seen = new Set();
  let clues = 0;

  assert(new Set(PALABRAS).size === PALABRAS.length, 'palabras repetidas');
  assert(PALABRAS.every((w) => /^[a-zñ]{5}$/.test(w)), 'palabra con formato incorrecto');
  assert(check('sales', 'casas').join() === 'near,ok,no,no,ok', 'letras repetidas mal evaluadas');
  assert(dayNumber('2026-12-26') === 1 && dayNumber('2027-01-01') === 7, 'numeración de días');

  for (let i = 0; i < 1000; i++) {
    const day = shiftDay('2026-12-26', i);
    const rng = (id) => rngFrom(`seil:${id}:${day}`);

    if (i < PALABRAS.length) {
      assert(!seen.has(wordFor(i + 1)), `${day}: palabra repetida`);
      seen.add(wordFor(i + 1));
    }

    const s = sudoku.generate(rng('sudoku'));
    assert(sudoku.solve(s.puzzle)?.join() === s.solution.join(), `${day}: sudoku sin solución`);
    clues += s.puzzle.filter(Boolean).length;

    const c = calculo.generate(rng('calculo'));
    const left = [...c.numbers];
    let acc = c.steps[0].a;
    left.splice(left.indexOf(acc), 1);
    for (const { a, op, b, v } of c.steps) {
      assert(a === acc && left.includes(b) && calculo.apply(a, op, b) === v, `${day}: cálculo incorrecto`);
      left.splice(left.indexOf(b), 1);
      acc = v;
    }
    assert(acc === c.target, `${day}: objetivo incorrecto`);

    const d = deal(rng('parejas'));
    assert(d.length === 16 && d.every((x) => d.filter((y) => y === x).length === 2), `${day}: parejas`);
  }
  return `OK: 1000 días, ${PALABRAS.length} palabras, ${clues / 1000} pistas de media en sudoku`;
}

if (typeof process !== 'undefined') console.log(run());
