// La Tormenta: olas de juegos al azar contra la marea. Usa partidas libres,
// así que no gasta los retos del día; solo se guarda la mejor marca de cada día.
import { GAMES } from './catalog.js';
import {
  allResults, clock, el, getResult, hasSeen, markSeen, plural, rngFrom, shuffle, stopwatch,
} from './core.js';
import { flagSVG } from './flags.js';
import { sea, shipArt } from './scene.js';
import { fx } from './settings.js';
import { showTutorial } from './tutorial.js';
import { MILE, ship, voyage } from './voyage.js';

const LIVES = 3;
/** Segundos de marea de cada juego. Solo entran los que se resuelven en poco tiempo. */
export const TIDE = {
  palabra: 120, conexiones: 120, anagrama: 90, sopa: 90, codigo: 120, calculo: 100,
  cabos: 90, luces: 100, trivia: 60, cronologia: 70, parejas: 100,
};

export function queue(rng, size = 80) {
  const out = [];
  while (out.length < size) {
    const bag = shuffle(Object.keys(TIDE), rng);
    if (bag[0] === out.at(-1)) bag.push(bag.shift());
    out.push(...bag);
  }
  return out.slice(0, size);
}

/** La marea sube más deprisa en cada ola, hasta un 40 % menos de tiempo. */
export const tideFor = (id, wave) => Math.round(TIDE[id] * Math.max(0.6, 1 - 0.05 * (wave - 1)));

const buoy = (on) => `<svg viewBox="0 0 24 24" class="buoy ${on ? '' : 'gone'}" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="#fff" stroke-width="6"/><circle cx="12" cy="12" r="8" fill="none" stroke="#d8312b" stroke-width="6" stroke-dasharray="6.28 6.28"/></svg>`;

export function stormPage(main, day, { record, done }) {
  let order, wave, score, lives, startPort;
  let cleanGame = null;
  let watch = null;

  const stop = () => {
    watch?.stop();
    watch = null;
    cleanGame?.();
    cleanGame = null;
  };
  const best = () => Math.max(0, ...Object.values(allResults()).map((d) => d.tormenta?.score ?? 0));
  const figure = (label, value) => el('div', {}, el('dt', {}, label), el('dd', {}, value));
  const screen = (mode, ...nodes) => {
    document.body.dataset.page = mode;
    main.replaceChildren(...nodes.flat().filter(Boolean));
    scrollTo(0, 0);
  };
  const banner = () => el('div', { class: 'hero-art storm-art', html: sea({ storm: true, ship: shipArt(ship()) }) });

  function intro() {
    stop();
    screen('menu',
      banner(),
      el('h1', { class: 'page-title' }, 'La Tormenta'),
      el('p', { class: 'lead' }, `Olas de juegos al azar. Resuelve cada uno antes de que suba la marea. Tienes ${LIVES} salvavidas y cada ola superada son ${MILE.wave} millas.`),
      el('dl', { class: 'totals' },
        figure('Mejor de hoy', plural(getResult(day, 'tormenta')?.score ?? 0, 'ola', 'olas')),
        figure('Mejor marca', plural(best(), 'ola', 'olas'))),
      el('button', { type: 'button', class: 'btn primary big', onclick: begin }, 'Entrar en la tormenta'),
      el('p', { class: 'hint' }, `No gasta los retos de hoy. Cuenta para las millas hasta ${MILE.waves} olas al día.`));
  }

  function begin() {
    order = queue(rngFrom(`tormenta:${Math.random()}`));
    wave = 0;
    score = 0;
    lives = LIVES;
    startPort = voyage().index;
    ready();
  }

  const hud = (extra) => el('div', { class: 'hud' },
    el('button', { type: 'button', class: 'btn icon', 'aria-label': 'Abandonar la tormenta', onclick: over }, '←'),
    el('strong', {}, `Ola ${wave}`),
    el('span', { class: 'buoys', role: 'img', 'aria-label': `${plural(lives, 'salvavidas', 'salvavidas')}`, html: Array.from({ length: LIVES }, (_, i) => buoy(i < lives)).join('') }),
    el('span', {}, plural(score, 'superada', 'superadas')),
    extra);

  function ready() {
    stop();
    wave++;
    if (wave > order.length) order.push(...queue(rngFrom(`tormenta:${Math.random()}`)));
    const game = GAMES.find((g) => g.id === order[wave - 1]);
    const go = el('button', { type: 'button', class: 'btn primary big', onclick: () => play(game) }, '¡A por ella!');
    screen('game', hud(), el('section', { class: 'panel wave-card' },
      el('span', { class: 'result-flag', html: flagSVG(game.flag) }),
      el('h1', {}, game.name),
      el('p', {}, game.desc),
      el('p', { class: 'soft' }, `La marea sube en ${clock(tideFor(game.id, wave) * 1000)}.`),
      go,
      el('button', { type: 'button', class: 'btn quiet', onclick: () => showTutorial(game.name, game.tutorial, 'Entendido') }, 'Cómo se juega')));
    if (!hasSeen(game.id)) showTutorial(game.name, game.tutorial, 'Entendido').then(() => markSeen(game.id));
    else go.focus();
  }

  function play(game) {
    const limit = tideFor(game.id, wave) * 1000;
    const fill = el('i');
    const left = el('span', { class: 'tide-time' }, clock(limit));
    const stage = el('div', { class: `stage stage-${game.id}` });
    const outcome = el('div', { class: 'outcome', 'aria-live': 'polite' });
    let settled = false;

    const settle = (won, r) => {
      if (settled) return;
      settled = true;
      watch?.stop();
      if (won) score++; else lives--;
      fx(won ? 'win' : 'lose');
      if (score > (getResult(day, 'tormenta')?.score ?? 0)) {
        record({ won: score >= 3, score, title: `Tormenta: ${plural(score, 'ola', 'olas')}`, detail: '', share: `${plural(score, 'ola superada', 'olas superadas')}` });
      }
      outcome.replaceChildren(el('section', { class: `result ${won ? 'won' : ''}` },
        el('h2', {}, won ? '¡Ola superada!' : lives ? 'La ola te ha golpeado' : 'El barco no aguanta más'),
        el('p', {}, [r.title, r.detail].filter(Boolean).join('. ').replace(/([.!?])\. /g, '$1 ')),
        el('button', { type: 'button', class: 'btn primary', onclick: lives ? ready : over }, lives ? 'Siguiente ola' : 'Ver el resultado')));
      document.querySelector('.hud')?.replaceWith(hud());
      outcome.scrollIntoView({ block: 'start' });
    };

    screen('game', hud(left), el('div', { class: 'tide', role: 'presentation' }, fill), el('h1', { class: 'wave-title' }, game.name), outcome, stage);

    const clean = game.mount(stage, {
      number: 100000 + Math.floor(Math.random() * 100000),
      result: null,
      progress: null,
      rng: rngFrom(`tormenta:${Math.random()}`),
      save: () => {},
      finish: (r) => settle(r.won, r),
    });
    cleanGame = clean ?? null;

    watch = stopwatch(0, (ms) => {
      const part = Math.min(1, ms / limit);
      fill.style.width = `${part * 100}%`;
      left.textContent = clock(limit - ms);
      left.classList.toggle('low', limit - ms <= 15_000);
      if (part >= 1 && !settled) {
        cleanGame?.();
        cleanGame = null;
        stage.inert = true;
        settle(false, { title: 'Se acabó el tiempo' });
      }
    });
    watch.start();
  }

  function over() {
    stop();
    const counted = Math.min(score, MILE.waves);
    screen('menu',
      banner(),
      el('h1', { class: 'page-title' }, 'La tormenta amaina'),
      el('p', { class: 'lead' }, score ? `Has superado ${plural(score, 'ola', 'olas')}.` : 'Esta vez el mar ha ganado.'),
      el('dl', { class: 'totals' },
        figure('Olas', String(score)),
        figure('Mejor marca', plural(best(), 'ola', 'olas'))),
      counted ? el('p', { class: 'hint' }, `Tu mejor tormenta de hoy te da ${Math.min(getResult(day, 'tormenta')?.score ?? 0, MILE.waves) * MILE.wave} millas.`) : null,
      el('div', { class: 'tools start' },
        el('button', { type: 'button', class: 'btn primary', onclick: begin }, 'Otra tormenta'),
        el('a', { class: 'btn', href: '#/' }, 'Volver a la travesía')));
    done(startPort);
  }

  intro();
  return stop;
}
