import {
  VERSION, bestStreak, currentStreak, dayKey, dayNumber, el, formatDay, gameStats,
  getProgress, getResult, lastDays, rngFrom, setProgress, setResult,
} from './core.js';
import { flagSVG } from './flags.js';
import palabra from './games/palabra.js';
import sudoku from './games/sudoku.js';
import calculo from './games/calculo.js';
import parejas from './games/parejas.js';

const GAMES = [palabra, sudoku, calculo, parejas];
const COMING = ['Conexiones', 'Anagrama', 'Nonograma', 'Luces', 'Sopa de letras', 'Código secreto', 'Secuencia', 'Trivia del día'];

const main = document.querySelector('main');
let unmount = null;
let shownDay = null;
let installEvent = null;

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/* ---------- La cuerda: un nudo por cada día jugado ---------- */

function rope(today) {
  const days = lastDays(today, 7);
  const y = (x) => 24 + 7 * Math.sin(x / 38);
  let d = `M-10 ${y(-10)}`;
  for (let x = 0; x <= 360; x += 6) d += `L${x} ${y(x).toFixed(1)}`;
  const knots = days.map((day, i) => {
    const x = 25 + i * 50;
    const label = i === 6 ? 'hoy' : formatDay(day.key, { weekday: 'narrow' });
    return (day.played
      ? `<g transform="translate(${x} ${y(x).toFixed(1)})"><circle r="12" class="knot"/><path d="M-6 5Q0-10 6 5M-6-4Q0 9 6-4" class="knot-line"/></g>`
      : i === 6 ? `<circle cx="${x}" cy="${y(x).toFixed(1)}" r="10" class="knot-empty"/>` : '')
      + `<text x="${x}" y="60" class="${i === 6 ? 'now' : ''}">${label}</text>`;
  }).join('');
  const n = days.filter((x) => x.played).length;
  return el('div', {
    class: 'rope', role: 'img', 'aria-label': `Últimos 7 días: has jugado ${n}.`,
    html: `<svg viewBox="0 0 350 66"><path d="${d}" class="strand"/><path d="${d}" class="twist"/>${knots}</svg>`,
  });
}

/* ---------- Pantallas ---------- */

function home(day) {
  const results = GAMES.map((g) => getResult(day, g.id));
  const doneCount = results.filter(Boolean).length;
  const streak = currentStreak(day);

  const line = streak === 0 ? 'Juega hoy y haz el primer nudo.'
    : doneCount === 0 ? `Llevas ${plural(streak, 'día', 'días')}. Juega hoy para no soltar la cuerda.`
      : `Llevas ${plural(streak, 'día seguido', 'días seguidos')}.`;

  main.append(
    el('section', { class: 'today' },
      el('h1', {}, formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })),
      rope(day),
      el('p', { class: 'streak' }, line)),
    el('section', {},
      el('div', { class: 'section-head' },
        el('h2', {}, 'Retos de hoy'),
        el('span', {}, `${doneCount} de ${GAMES.length}`)),
      el('ul', { class: 'games' }, GAMES.map((g, i) => {
        const r = results[i];
        const status = r ? (r.won ? 'Superado' : 'Jugado') : getProgress(day, g.id) ? 'Seguir' : 'Jugar';
        return el('li', {}, el('a', { href: `#/${g.id}`, class: `game ${r ? 'done' : ''}` },
          el('span', { class: 'flag', html: flagSVG(g.flag) }),
          el('span', { class: 'info' }, el('strong', {}, g.name), el('span', {}, r ? r.title : g.desc)),
          el('span', { class: 'status' }, status)));
      })),
      doneCount === GAMES.length
        ? el('div', { class: 'all-done' },
          el('p', {}, 'Has completado los retos de hoy. Mañana hay otros.'),
          shareButton('Compartir el día', () => dayText(day)))
        : null),
    el('section', { class: 'coming' },
      el('h2', {}, 'Próximos juegos'),
      el('p', {}, `${COMING.join(', ')}.`)),
  );
}

function gamePage(game, day) {
  const number = dayNumber(day);
  const stage = el('div', { class: `stage stage-${game.id}` });
  const outcome = el('div', { class: 'outcome', 'aria-live': 'polite' });

  const showResult = (r) => {
    const next = GAMES.find((g) => !getResult(day, g.id));
    outcome.replaceChildren(el('section', { class: `result ${r.won ? 'won' : ''}` },
      el('h2', {}, r.title),
      el('p', {}, r.detail),
      el('div', { class: 'tools' },
        shareButton('Compartir', () => shareText(`Seil n.º ${number}: ${game.name} ${r.share}`)),
        next
          ? el('a', { class: 'btn primary', href: `#/${next.id}` }, `Jugar a ${next.name}`)
          : el('a', { class: 'btn primary', href: '#/' }, 'Volver al inicio'))));
  };

  main.append(
    el('div', { class: 'game-head' },
      el('a', { class: 'back', href: '#/' }, '← Inicio'),
      el('h1', {}, game.name),
      el('details', {}, el('summary', {}, 'Cómo se juega'), el('p', {}, game.help))),
    outcome, stage);

  const result = getResult(day, game.id);
  if (result) showResult(result);

  unmount = game.mount(stage, {
    number,
    result,
    progress: getProgress(day, game.id),
    rng: rngFrom(`seil:${game.id}:${day}`),
    save: (value) => setProgress(day, game.id, value),
    finish: (r) => {
      setResult(day, game.id, r);
      showResult(r);
      outcome.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
  });
}

function statsPage(day) {
  main.append(
    el('div', { class: 'game-head' },
      el('a', { class: 'back', href: '#/' }, '← Inicio'),
      el('h1', {}, 'Estadísticas')),
    el('dl', { class: 'totals' },
      el('div', {}, el('dt', {}, 'Racha actual'), el('dd', {}, plural(currentStreak(day), 'día', 'días'))),
      el('div', {}, el('dt', {}, 'Mejor racha'), el('dd', {}, plural(bestStreak(), 'día', 'días')))),
    el('div', { class: 'table-wrap' }, el('table', {},
      el('thead', {}, el('tr', {}, ['Juego', 'Jugados', 'Superados', 'Récord'].map((h) => el('th', { scope: 'col' }, h)))),
      el('tbody', {}, GAMES.map((g) => {
        const s = gameStats(g.id);
        return el('tr', {}, el('th', { scope: 'row' }, g.name),
          el('td', {}, String(s.played)), el('td', {}, String(s.won)),
          el('td', {}, s.best == null ? '–' : g.best(s.best)));
      })))),
    el('p', { class: 'hint' }, 'Se guardan solo en este dispositivo. Si borras los datos del navegador, se pierden.'));
}

/* ---------- Compartir ---------- */

const shareText = (text) => (location.protocol === 'https:' ? `${text}\n${location.origin}${location.pathname}` : text);

const dayText = (day) => shareText([`Seil n.º ${dayNumber(day)}`,
  ...GAMES.map((g) => `${g.name}: ${getResult(day, g.id).share.split('\n')[0]}`)].join('\n'));

function shareButton(label, getText) {
  const button = el('button', { type: 'button', class: 'btn' }, label);
  button.addEventListener('click', async () => {
    const text = getText();
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text });
      await navigator.clipboard.writeText(text);
      button.textContent = 'Copiado';
    } catch (e) {
      if (e.name === 'AbortError') return; // la persona cerró el menú
      button.textContent = 'No se pudo copiar';
    }
    setTimeout(() => { button.textContent = label; }, 2000);
  });
  return button;
}

/* ---------- Navegación ---------- */

function render() {
  unmount?.();
  unmount = null;
  main.replaceChildren();
  shownDay = dayKey();
  const route = location.hash.replace(/^#\/?/, '');
  const game = GAMES.find((g) => g.id === route);
  if (game) gamePage(game, shownDay);
  else if (route === 'estadisticas') statsPage(shownDay);
  else home(shownDay);
  document.title = game ? `${game.name} · Seil` : 'Seil';
  scrollTo(0, 0);
}

addEventListener('hashchange', () => {
  render();
  main.focus({ preventScroll: true });
});
addEventListener('pagehide', () => { unmount?.(); unmount = null; });
addEventListener('pageshow', (e) => { if (e.persisted) render(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && dayKey() !== shownDay) render(); // cambió el día con la app abierta
});

/* ---------- Instalación ---------- */

const installBtn = document.querySelector('#install');
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  installBtn.hidden = false;
});
installBtn.addEventListener('click', async () => {
  installBtn.hidden = true;
  await installEvent?.prompt();
  installEvent = null;
});
addEventListener('appinstalled', () => { installBtn.hidden = true; });

document.querySelector('#version').textContent = VERSION;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
render();
