// Pantallas del menú: inicio, progreso y ajustes.
import * as account from './account.js';
import { CATEGORIES, GAMES, achievements, routeDone, routeOf } from './catalog.js';
import {
  VERSION, bestStreak, clearResults, currentStreak, dayKey, el, exportResults, forgetTutorials, formatDay, gameStats,
  getProgress, getResult, lastDays, mergeResults, plural, resultsOf, sanitizeResults, shiftDay,
} from './core.js';
import { flagSVG } from './flags.js';
import { fx, setSetting, setting } from './settings.js';

/* ---------- La cuerda ---------- */

function rope(today) {
  const week = lastDays(today, 7);
  const y = (x) => 24 + 7 * Math.sin(x / 38);
  let d = `M-10 ${y(-10)}`;
  for (let x = 0; x <= 360; x += 6) d += `L${x} ${y(x).toFixed(1)}`;
  const knots = week.map((day, i) => {
    const x = 25 + i * 50, at = `${x} ${y(x).toFixed(1)}`;
    const label = i === 6 ? 'hoy' : formatDay(day.key, { weekday: 'narrow' });
    const knot = day.played
      ? `<g transform="translate(${at})" class="${routeDone(day.key) ? 'full' : ''}"><circle r="12" class="knot"/><path d="M-6 5Q0-10 6 5M-6-4Q0 9 6-4" class="knot-line"/></g>`
      : i === 6 ? `<g transform="translate(${at})"><circle r="10" class="knot-empty"/></g>` : '';
    return `${knot}<text x="${x}" y="60" class="${i === 6 ? 'now' : ''}">${label}</text>`;
  }).join('');
  return el('div', {
    class: 'rope', role: 'img', 'aria-label': `Últimos 7 días: has jugado ${week.filter((x) => x.played).length}.`,
    html: `<svg viewBox="0 0 350 66"><path d="${d}" class="strand"/><path d="${d}" class="twist"/>${knots}</svg>`,
  });
}

/* ---------- Inicio ---------- */

const stateOf = (day, g) => {
  const r = getResult(day, g.id);
  return r ? (r.won ? 'won' : 'played') : getProgress(day, g.id) ? 'half' : 'new';
};
const LABEL = { won: 'Superado', played: 'Jugado', half: 'Seguir', new: 'Jugar' };

function routeCard(day) {
  const route = routeOf(day);
  const done = route.filter((g) => getResult(day, g.id)).length;
  return el('section', { class: 'route' },
    el('div', { class: 'section-head' }, el('h2', {}, 'Ruta de hoy'), el('span', {}, `${done} de 3`)),
    el('p', { class: 'route-text' }, done === 3 ? 'Ruta completa: tu nudo de hoy es azul.' : 'Completa los tres y tu nudo de hoy será azul.'),
    el('ol', { class: 'games' }, route.map((g) => {
      const s = stateOf(day, g);
      return el('li', {}, el('a', { href: `#/${g.id}`, class: `game ${s === 'won' || s === 'played' ? 'done' : ''}` },
        el('span', { class: 'flag', html: flagSVG(g.flag) }),
        el('span', { class: 'info' }, el('strong', {}, g.name), el('span', {}, getResult(day, g.id)?.title ?? g.desc)),
        el('span', { class: 'status' }, LABEL[s])));
    })));
}

let filter = 'Todos';

function locker(day) {
  const names = ['Todos', ...Object.keys(CATEGORIES), 'Pendientes'];
  const chips = names.map((n) => el('button', { type: 'button', class: 'chip', onclick: () => { filter = n; paint(); } }, n));
  const grid = el('ul', { class: 'locker' });
  function paint() {
    chips.forEach((c, i) => c.setAttribute('aria-pressed', names[i] === filter));
    const list = filter === 'Todos' ? GAMES : filter === 'Pendientes' ? GAMES.filter((g) => !getResult(day, g.id)) : CATEGORIES[filter];
    grid.replaceChildren(...list.map((g) => {
      const s = stateOf(day, g);
      return el('li', {}, el('a', { href: `#/${g.id}`, class: `locker-item ${s}`, 'aria-label': `${g.name}: ${LABEL[s]}` },
        el('span', { class: 'locker-flag', html: flagSVG(g.flag) + (s === 'won' ? '<b class="badge">✓</b>' : s === 'played' ? '<b class="badge plain">✓</b>' : s === 'half' ? '<b class="badge half">…</b>' : '') }),
        el('span', {}, g.name)));
    }));
    if (!list.length) grid.append(el('li', { class: 'locker-empty' }, 'No te queda ninguno por hoy.'));
  }
  paint();
  const count = Object.keys(resultsOf(day)).length;
  return el('section', {},
    el('div', { class: 'section-head' }, el('h2', {}, 'Todos los juegos'), el('span', {}, `${count} de ${GAMES.length} hoy`)),
    el('div', { class: 'chips', role: 'group', 'aria-label': 'Filtrar juegos' }, chips), grid);
}

export function home(main, day, dayShare) {
  const streak = currentStreak(day);
  const played = Object.keys(resultsOf(day)).length;
  const line = streak === 0 ? 'Juega hoy y haz el primer nudo.'
    : !played ? `Llevas ${plural(streak, 'día', 'días')}. Juega hoy para no soltar la cuerda.`
      : `Llevas ${plural(streak, 'día seguido', 'días seguidos')}.`;
  const wait = el('p', { class: 'hint' });
  const tick = () => {
    const now = new Date();
    const mins = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000);
    wait.textContent = `Retos nuevos en ${mins >= 60 ? `${Math.floor(mins / 60)} h ` : ''}${mins % 60} min.`;
  };
  tick();
  const timer = setInterval(tick, 20_000);
  main.append(
    el('section', { class: 'today' }, el('h1', {}, formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })), rope(day), el('p', { class: 'streak' }, line)),
    routeCard(day), locker(day),
    el('div', { class: 'home-foot' }, played ? dayShare : null, wait));
  return () => clearInterval(timer);
}

/* ---------- Progreso ---------- */

function calendar(day) {
  const weekday = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7; // lunes = 0
  const cells = Array.from({ length: 28 + weekday + 1 }, (_, i) => shiftDay(day, i - 28 - weekday));
  return el('div', { class: 'calendar', role: 'img', 'aria-label': `Días jugados de las últimas 5 semanas: ${cells.filter((k) => Object.keys(resultsOf(k)).length).length}` },
    ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => el('small', {}, d)),
    cells.map((k) => {
      const n = Object.keys(resultsOf(k)).length;
      return el('span', { class: `day l${n === 0 ? 0 : n < 3 ? 1 : n < 8 ? 2 : 3} ${k === day ? 'now' : ''}`, title: `${formatDay(k, { day: 'numeric', month: 'long' })}: ${plural(n, 'reto', 'retos')}` }, String(Number(k.slice(8))));
    }));
}

export function progress(main, day) {
  const stats = GAMES.map((g) => ({ g, s: gameStats(g) }));
  const total = stats.reduce((n, x) => n + x.s.played, 0), won = stats.reduce((n, x) => n + x.s.won, 0);
  const medals = achievements();
  const figure = (label, value) => el('div', {}, el('dt', {}, label), el('dd', {}, value));
  main.append(
    el('h1', { class: 'page-title' }, 'Tu progreso'),
    el('dl', { class: 'totals' },
      figure('Racha actual', plural(currentStreak(day), 'día', 'días')), figure('Mejor racha', plural(bestStreak(), 'día', 'días')),
      figure('Retos jugados', String(total)), figure('Superados', total ? `${Math.round((won / total) * 100)} %` : '–')),
    el('section', {}, el('h2', {}, 'Últimas 5 semanas'), calendar(day)),
    el('section', {},
      el('div', { class: 'section-head' }, el('h2', {}, 'Logros'), el('span', {}, `${medals.filter((m) => m.unlocked).length} de ${medals.length}`)),
      el('ul', { class: 'medals' }, medals.map((m) => el('li', { class: m.unlocked ? 'unlocked' : '' },
        el('span', { class: 'medal', html: flagSVG(m.flag) }),
        el('span', {}, el('strong', {}, m.name), el('span', {}, m.desc)),
        el('span', { class: 'medal-count' }, m.unlocked ? '✓' : `${m.value}/${m.at}`))))),
    el('section', {}, el('h2', {}, 'Por juego'),
      total ? el('div', { class: 'table-wrap' }, el('table', {},
        el('thead', {}, el('tr', {}, ['Juego', 'Jugados', 'Superados', 'Récord'].map((h) => el('th', { scope: 'col' }, h)))),
        el('tbody', {}, stats.filter((x) => x.s.played).map(({ g, s }) => el('tr', {}, el('th', { scope: 'row' }, g.name),
          el('td', {}, String(s.played)), el('td', {}, String(s.won)), el('td', {}, s.best == null ? '–' : g.best(s.best)))))))
        : el('p', { class: 'hint' }, 'Aquí aparecerán tus marcas cuando juegues tu primer reto.')),
    el('p', { class: 'hint' }, account.isSignedIn() ? 'Se guarda en tu cuenta.' : 'Se guarda solo en este dispositivo. En Ajustes puedes descargar una copia.'));
}

/* ---------- Ajustes ---------- */

function choice(label, name, options) {
  const buttons = options.map(([text, value]) => el('button', {
    type: 'button', onclick: () => { setSetting(name, value); paint(); fx('tap'); },
  }, text));
  const paint = () => buttons.forEach((b, i) => b.setAttribute('aria-pressed', setting(name) === options[i][1]));
  paint();
  return el('div', { class: 'setting' }, el('span', {}, label), el('div', { class: 'segmented', role: 'group', 'aria-label': label }, buttons));
}

export function settings(main, refresh) {
  const status = el('p', { class: 'form-status', role: 'status' });
  const say = (text, bad) => { status.textContent = text; status.classList.toggle('error', !!bad); };

  const save = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'seil', results: exportResults() })], { type: 'application/json' }));
    el('a', { href: url, download: `seil-${dayKey()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    say('Copia descargada. Guárdala donde no la pierdas.');
  };
  const file = el('input', { type: 'file', accept: '.json,application/json', id: 'restore', class: 'visually-hidden' });
  file.addEventListener('change', async () => {
    try {
      const data = JSON.parse(await file.files[0].text());
      const results = data.app === 'seil' && sanitizeResults(data.results);
      if (!results || !Object.keys(results).length) throw new Error();
      mergeResults(results, true);
      account.sync();
      say(`Copia recuperada: ${plural(Object.keys(results).length, 'día', 'días')}.`);
    } catch { say('Ese archivo no es una copia de Seil.', true); }
    file.value = '';
  });
  let sure = false;
  const wipe = el('button', { type: 'button', class: 'btn danger', onclick: () => {
    if (!sure) {
      sure = true;
      wipe.textContent = 'Sí, borrar todo';
      say('Se borrarán rachas, resultados y partidas a medias de este dispositivo. No se puede deshacer.', true);
      return;
    }
    clearResults();
    refresh();
  } }, 'Borrar mi progreso');

  main.append(
    el('h1', { class: 'page-title' }, 'Ajustes'),
    el('section', { class: 'settings' },
      choice('Tema', 'theme', [['Auto', 'auto'], ['Claro', 'light'], ['Oscuro', 'dark']]),
      choice('Sonido', 'sound', [['Sí', true], ['No', false]]),
      choice('Vibración', 'haptics', [['Sí', true], ['No', false]])),
    el('section', {}, el('h2', {}, 'Tutoriales'),
      el('p', { class: 'hint' }, 'Vuelve a verlos al abrir cada juego.'),
      el('button', { type: 'button', class: 'btn', onclick: () => { forgetTutorials(); say('Listo. Aparecerán otra vez.'); } }, 'Repetir tutoriales')),
    el('section', {}, el('h2', {}, 'Copia de tu progreso'),
      el('p', { class: 'hint' }, 'Descárgala para pasar tus rachas a otro móvil o navegador.'),
      el('div', { class: 'tools start' },
        el('button', { type: 'button', class: 'btn', onclick: save }, 'Descargar copia'),
        file, el('label', { for: 'restore', class: 'btn' }, 'Recuperar copia'),
        account.isSignedIn() ? null : wipe)),
    status,
    el('p', { class: 'hint' }, `Seil ${VERSION}. `, el('a', { href: '#/privacidad' }, 'Privacidad')));
}
