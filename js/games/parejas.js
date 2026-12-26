import { clock, el, shuffle, stopwatch } from '../core.js';
import { FLAGS, flagSVG } from '../flags.js';

const PAIRS = 8;
const LIMIT = 90_000;

export function deal(rng) {
  const chosen = shuffle(Object.keys(FLAGS), rng).slice(0, PAIRS);
  return shuffle([...chosen, ...chosen], rng);
}

export default {
  id: 'parejas',
  name: 'Parejas',
  flag: 'mitades',
  desc: 'Empareja las banderas en 90 segundos.',
  help: 'Destapa dos cartas. Si las banderas son iguales, se quedan a la vista. El tiempo empieza con la primera carta y tienes 90 segundos para encontrar las 8 parejas.',
  best: clock,

  mount(root, ctx) {
    const deck = deal(ctx.rng);
    const found = new Set(ctx.progress?.found ?? []);
    let turns = ctx.progress?.turns ?? 0;
    let done = !!ctx.result;
    let open = [];
    let hideId = null;

    const time = el('span', { class: 'meter' });
    const save = () => ctx.save({ found: [...found], turns, ms: watch.ms });
    const showTime = (ms) => {
      time.textContent = clock(LIMIT - ms);
      time.classList.toggle('low', LIMIT - ms <= 15_000);
    };
    const watch = stopwatch(ctx.progress?.ms ?? 0, (ms) => {
      showTime(ms);
      if (ms >= LIMIT) end(false);
    });

    const cards = deck.map((id, i) => el('button', { type: 'button', class: 'card', onclick: () => flip(i) },
      el('span', { class: 'face', html: flagSVG(id) })));
    root.append(time, el('div', { class: 'cards' }, cards));

    function paint() {
      cards.forEach((c, i) => {
        const up = done || open.includes(i) || found.has(deck[i]);
        c.classList.toggle('up', up);
        c.classList.toggle('found', found.has(deck[i]));
        c.setAttribute('aria-label', `Carta ${i + 1}: ${up ? FLAGS[deck[i]].name : 'tapada'}`);
        c.disabled = done;
      });
      time.hidden = done;
    }

    function hide() {
      clearTimeout(hideId);
      hideId = null;
      open = [];
    }

    function flip(i) {
      if (done || found.has(deck[i])) return;
      if (hideId) hide(); // tocar otra carta tapa ya la pareja fallida
      if (open.includes(i)) return;
      watch.start();
      open.push(i);
      if (open.length === 2) {
        turns++;
        if (deck[open[0]] === deck[open[1]]) {
          found.add(deck[i]);
          open = [];
          if (found.size === PAIRS) end(true);
        } else hideId = setTimeout(() => { hide(); paint(); }, 900);
        save();
      }
      paint();
    }

    function end(won) {
      done = true;
      watch.stop();
      hide();
      save();
      ctx.finish({
        won,
        score: won ? Math.round(watch.ms) : found.size,
        title: won ? '¡Todas emparejadas!' : 'Se acabó el tiempo',
        detail: won ? `${clock(watch.ms)} y ${turns} intentos.` : `Encontraste ${found.size} de ${PAIRS} parejas.`,
        share: won ? `${clock(watch.ms)}, ${turns} intentos` : `${found.size}/${PAIRS} parejas`,
      });
      paint();
    }

    showTime(watch.ms);
    if (!done && watch.ms > 0) watch.start();
    paint();
    return () => {
      clearTimeout(hideId);
      watch.stop();
      if (!done && watch.ms > 0) save();
    };
  },
};
