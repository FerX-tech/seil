// Comprueba los retos de los próximos 1000 días. Uso: node tests/retos.mjs
import { dayNumber, rngFrom, shiftDay } from '../js/core.js';
import { PALABRAS } from '../js/data/palabras.js';
import { check, wordFor } from '../js/games/palabra.js';
import * as sudoku from '../js/games/sudoku.js';
import * as calculo from '../js/games/calculo.js';
import { deal } from '../js/games/parejas.js';
import { GRUPOS } from '../js/data/grupos.js';
import { ANAGRAMAS } from '../js/data/anagramas.js';
import * as conexiones from '../js/games/conexiones.js';
import * as anagrama from '../js/games/anagrama.js';
import * as nonograma from '../js/games/nonograma.js';
import * as luces from '../js/games/luces.js';
import { TRIVIA } from '../js/data/trivia.js';
import { HECHOS, REFRANES } from '../js/data/textos.js';
import * as sopa from '../js/games/sopa.js';
import * as cifrado from '../js/games/cifrado.js';
import * as intruso from '../js/games/intruso.js';
import * as trivia from '../js/games/trivia.js';
import * as cronologia from '../js/games/cronologia.js';
import * as rapida from '../js/games/rapida.js';
import * as codigo from '../js/games/codigo.js';
import * as escollos from '../js/games/escollos.js';
import * as cabos from '../js/games/cabos.js';
import * as secuencia from '../js/games/secuencia.js';
import { FLAGS } from '../js/flags.js';
import { GAMES, routeOf } from '../js/catalog.js';
import { HULLS, PORTS, SHIPS, miles, voyage } from '../js/voyage.js';
import { TIDE, queue, tideFor } from '../js/storm.js';

export function run() {
  const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
  const seen = new Set();
  let clues = 0;

  assert(new Set(PALABRAS).size === PALABRAS.length, 'palabras repetidas');
  assert(PALABRAS.every((w) => /^[a-zñ]{5}$/.test(w)), 'palabra con formato incorrecto');
  assert(check('sales', 'casas').join() === 'near,ok,no,no,ok', 'letras repetidas mal evaluadas');
  assert(dayNumber('2026-12-26') === 1 && dayNumber('2027-01-01') === 7, 'numeración de días');

  assert(GRUPOS.every((g) => new Set(g.words).size === g.words.length), 'grupo con palabras repetidas');
  assert(new Set(ANAGRAMAS.map((a) => a.word)).size === ANAGRAMAS.length, 'anagrama repetido');
  assert(ANAGRAMAS.every((a) => a.clue && /^[a-zñ]{4,11}$/.test(anagrama.plain(a.word))), 'anagrama con formato incorrecto');
  assert(luces.QUIET.every((q) => !luces.press(q.flatMap((v, k) => (v ? [k] : []))).some(Boolean)), 'patrones nulos de Luces');

  assert(TRIVIA.every((q) => new Set(q.options).size === 4), 'pregunta sin 4 opciones distintas');
  assert(new Set(TRIVIA.map((q) => q.question)).size === TRIVIA.length, 'pregunta repetida');
  assert(REFRANES.every((r) => /^[a-zñáéíóúü ]+$/i.test(r)), 'refrán con signos');
  assert(new Set(HECHOS.map((h) => h.year)).size === HECHOS.length && HECHOS.every((h) => Number.isInteger(h.year)), 'año repetido');
  assert(new Set(GAMES.map((g) => g.id)).size === 18 && new Set(GAMES.map((g) => g.flag)).size === 18, 'juegos o banderas repetidos');
  assert(GAMES.every((g) => FLAGS[g.flag] && g.tutorial.length >= 3), 'juego sin bandera o tutorial');
  assert(codigo.score([0, 1, 2, 3], [0, 2, 1, 5]).exact === 1 && codigo.score([0, 1, 2, 3], [0, 2, 1, 5]).near === 2, 'marcas de Código secreto');

  assert(PORTS.every((p, k) => !k || p.at > PORTS[k - 1].at) && PORTS[0].at === 0, 'puertos desordenados');
  const gifts = (kind) => PORTS.flatMap((p) => p.give[kind] ?? []);
  assert(gifts('sails').length === Object.keys(FLAGS).length && new Set(gifts('sails')).size === gifts('sails').length && gifts('sails').every((f) => FLAGS[f]), 'velas sin repartir');
  assert(Object.keys(SHIPS).every((s) => gifts('ships').includes(s)) && Object.keys(HULLS).every((h) => gifts('hulls').includes(h)), 'barco o casco inalcanzable');
  assert(miles({}) === 0, 'millas sin jugar');
  const two = { '2027-01-01': { palabra: { won: true, score: 1 } }, '2027-01-02': { sudoku: { won: false, score: 1 }, tormenta: { won: true, score: 30 } } };
  const extra = Object.entries(two).filter(([d, g]) => routeOf(d).every((x) => g[x.id])).length * 15;
  assert(miles(two) === 1 + 10 + 2 + 4 + 50 + extra, `millas mal contadas: ${miles(two)}`);
  assert(voyage(0).index === 0 && voyage(40).index === 1 && voyage(39).left === 1 && voyage(999999).next === null, 'puertos por millas');
  assert(Object.keys(TIDE).every((id) => GAMES.some((g) => g.id === id)), 'juego de tormenta inexistente');
  const q = queue(rngFrom('t'));
  assert(q.length === 80 && q.every((id, k) => TIDE[id] && id !== q[k - 1]), 'olas repetidas seguidas');
  assert(tideFor('trivia', 1) === TIDE.trivia && tideFor('trivia', 50) === Math.round(TIDE.trivia * 0.6), 'marea');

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

    const x = conexiones.generate(i + 1, rng('conexiones'));
    assert(new Set(x.words.map((w) => w.toLowerCase())).size === 16, `${day}: conexiones`);
    for (const g of x.groups) {
      const full = GRUPOS.find((o) => o.name === g.name).words.map((w) => w.toLowerCase());
      assert(x.words.filter((w) => full.includes(w.toLowerCase())).length === 4, `${day}: ${g.name} admite más de 4`);
    }
    for (const a of anagrama.generate(i + 1, rng('anagrama'))) {
      assert([...a.target].sort().join() === [...a.letters].sort().join() && a.letters.join('') !== a.target, `${day}: ${a.word}`);
    }
    const o = nonograma.generate(rng('nonograma'));
    assert(nonograma.solve(o.rows, o.cols)?.join() === o.solution.join(), `${day}: nonograma`);
    const l = luces.generate(rng('luces'));
    assert(l.solution.length >= 5 && !luces.press(l.solution, l.lights).some(Boolean), `${day}: luces`);

    const so = sopa.generate(rng('sopa'));
    assert(so.grid.length === 100 && so.words.length === 6 && so.words.every((w) => w.cells.map((c) => so.grid[c]).join('') === w.target), `${day}: sopa`);
    const ci = cifrado.generate(i + 1, rng('cifrado'));
    assert(new Set(ci.letters.map((l) => ci.codes[l])).size === ci.letters.length && ci.letters.every((l) => ci.codes[l]), `${day}: cifrado`);
    assert(intruso.generate(rng('intruso')).every((r) => new Set(r.words).size === 4 && r.words.includes(r.odd)), `${day}: intruso`);
    assert(trivia.generate(i + 1, rng('trivia')).every((q) => q.options.includes(q.answer)), `${day}: trivia`);
    const cr = cronologia.generate(rng('cronologia'));
    assert(cr.sorted.length === 6 && cr.sorted.every((h, k) => !k || h.year > cr.sorted[k - 1].year), `${day}: cronología`);
    assert(rapida.generate(rng('rapida')).every((r) => {
      const [a, op, b] = r.text.split(' ');
      return Number.isInteger(r.answer) && r.answer > 0 && calculo.apply(Number(a), op, Number(b)) === r.answer;
    }), `${day}: cuenta rápida`);
    assert(new Set(codigo.generate(rng('codigo'))).size === 4, `${day}: código`);
    const es = escollos.generate(rng('escollos'));
    assert(es.rocks.size === 13 && escollos.solvable(es.counts, es.rocks, es.start), `${day}: escollos`);
    const ca = cabos.generate(rng('cabos'));
    assert(cabos.linked(ca.tiles, ca.tiles.map(() => 0)).size === 36 && cabos.linked(ca.tiles, ca.turns).size < 36, `${day}: cabos`);
    assert(secuencia.generate(rng('secuencia')).every((p, k, a) => p !== a[k - 1]), `${day}: secuencia`);
    assert(new Set(routeOf(day)).size === 3, `${day}: ruta`);
  }
  return `OK: 1000 días, ${PALABRAS.length} palabras, ${clues / 1000} pistas de media en sudoku`;
}

if (typeof process !== 'undefined') console.log(run());
