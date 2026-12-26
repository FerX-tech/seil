// Juega los 18 retos de hoy pulsando los botones de verdad. Se ejecuta en la consola del navegador:
//   (await import('/tests/partidas.js')).playAll()
// Ojo: guarda los resultados como si los hubieras jugado tú.
import { dayKey, dayNumber, rngFrom } from '../js/core.js';
import { GAMES } from '../js/catalog.js';

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
const all = (s) => [...document.querySelectorAll(`.stage ${s}`)];
const btn = (text) => all('button').find((b) => b.textContent === text && !b.disabled);

export const play = {
  palabra(m, day, n) { for (const c of m.wordFor(n)) btn(c).click(); btn('Enviar').click(); },
  conexiones(m, day, n, rng) { for (const g of m.generate(n, rng).groups) { g.words.forEach((w) => btn(w).click()); btn('Comprobar').click(); } },
  anagrama(m, day, n, rng) { for (const p of m.generate(n, rng)) for (const c of p.target) all('.tray button').find((b) => b.textContent === c && !b.disabled).click(); },
  sopa(m, day, n, rng) { for (const w of m.generate(rng).words) { all('.soup-cell')[w.cells[0]].click(); all('.soup-cell')[w.cells.at(-1)].click(); } },
  cifrado(m, day, n, rng) {
    const { text, codes, given } = m.generate(n, rng);
    for (const c of new Set(text.replace(/ /g, ''))) if (!given.includes(c)) { all('.cipher-cell').find((b) => b.lastChild.textContent === String(codes[c])).click(); btn(c).click(); }
  },
  intruso(m, day, n, rng) { for (const r of m.generate(rng)) { btn(r.odd).click(); btn('Siguiente').click(); } },
  sudoku(m, day, n, rng) { const { puzzle, solution } = m.generate(rng); puzzle.forEach((v, i) => { if (!v) { all('.cell')[i].click(); all('.num')[solution[i] - 1].click(); } }); },
  calculo(m, day, n, rng) {
    const { steps } = m.generate(rng);
    all('.tile').find((t) => +t.textContent === steps[0].a).click();
    for (const s of steps) { all('.op').find((o) => o.textContent === s.op).click(); all('.tile').find((t) => +t.textContent === s.b && t.getAttribute('aria-pressed') !== 'true').click(); }
  },
  rapida(m, day, n, rng) { btn('Empezar').click(); for (const s of m.generate(rng)) for (const d of String(s.answer)) btn(d).click(); },
  nonograma(m, day, n, rng) { m.generate(rng).solution.forEach((v, i) => v && all('.px')[i].click()); },
  luces(m, day, n, rng) { m.generate(rng).solution.forEach((i) => all('.light')[i].click()); },
  codigo(m, day, n, rng) { m.generate(rng).forEach((p) => all('.palette button')[p].click()); btn('Probar').click(); },
  escollos(m, day, n, rng) { const { rocks } = m.generate(rng); for (let i = 0; i < 81; i++) if (!rocks.has(i)) { const c = all('.sea-cell')[i]; if (c && !c.classList.contains('open')) c.click(); } },
  cabos(m, day, n, rng) { m.generate(rng).turns.forEach((t, i) => { for (let k = 0; k < (4 - t) % 4; k++) all('.rope-cell')[i].click(); }); },
  parejas(m, day, n, rng) { const d = m.deal(rng); for (const id of new Set(d)) d.forEach((x, i) => x === id && all('.card')[i].click()); },
  async secuencia(m, day, n, rng) {
    const s = m.generate(rng);
    btn('Empezar').click();
    for (let len = 3; len <= s.length; len++) {
      for (let t = 0; t < 400 && !document.querySelector('.signals.playing'); t++) await wait(50);
      s.slice(0, len).forEach((p) => all('.signal')[p].click());
    }
  },
  trivia(m, day, n, rng) { for (const q of m.generate(n, rng)) { btn(q.answer).click(); btn('Siguiente').click(); } },
  cronologia(m, day, n, rng) {
    const { sorted } = m.generate(rng);
    sorted.forEach((h, i) => {
      const at = all('.event span').findIndex((s) => s.textContent === h.text);
      if (at !== i) { all('.event')[i].click(); all('.event')[at].click(); }
    });
    btn('Comprobar').click();
  },
};

export async function playAll(ids = GAMES.map((g) => g.id)) {
  const day = dayKey(), n = dayNumber(day), out = {};
  for (const id of ids) {
    try {
      const m = await import(`../js/games/${id}.js`);
      location.hash = `#/${id}`;
      await wait(120);
      document.querySelector('dialog .quiet')?.click();
      for (let t = 0; t < 40 && !document.querySelector('.stage button'); t++) await wait(50);
      await play[id](m, day, n, rngFrom(`seil:${id}:${day}`));
      await wait(30);
      const card = document.querySelector('.result');
      out[id] = `${card?.classList.contains('won') ? 'OK' : 'FALLO'} ${card?.querySelector('h2').textContent} ${card?.querySelector('p').textContent}`;
    } catch (e) { out[id] = `ERROR ${e.message}`; }
  }
  return out;
}
