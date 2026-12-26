// Pantallas: travesía, islas, bitácora, astillero y ajustes.
import * as account from './account.js';
import { CATEGORIES, GAMES, achievements, routeDone, routeOf } from './catalog.js';
import {
  VERSION, allResults, bestStreak, clearResults, currentStreak, dayKey, el, exportResults, forgetTutorials, formatDay, gameStats,
  getProgress, getResult, lastDays, mergeResults, plural, resultsOf, sanitizeResults, shiftDay,
} from './core.js';
import { FLAGS, flagSVG } from './flags.js';
import { island, phase, sea, shipArt, shipIcon } from './scene.js';
import { fx, setSetting, setting } from './settings.js';
import { HULLS, MILE, PORTS, SHIPS, owned, saveShip, ship, voyage } from './voyage.js';

const playedCount = (day) => GAMES.filter((g) => resultsOf(day)[g.id]).length;
const figure = (label, value) => el('div', {}, el('dt', {}, label), el('dd', {}, value));
const heading = (title, aside) => el('div', { class: 'section-head' }, el('h2', {}, title), aside ? el('span', {}, aside) : null);

/* ---------- La cuerda: un nudo por cada día jugado ---------- */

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

/* ---------- Islas ---------- */

const stateOf = (day, g) => {
  const r = getResult(day, g.id);
  return r ? (r.won ? 'won' : 'played') : getProgress(day, g.id) ? 'half' : 'new';
};
const LABEL = { won: 'conquistada', played: 'jugada sin conquistar', half: 'a medias', new: 'sin explorar' };
const MARK = { won: '<b class="isle-mark">✓</b>', half: '<b class="isle-mark half">…</b>', played: '<b class="isle-mark lost">×</b>', new: '' };

function islandLink(day, game, n, route) {
  const state = stateOf(day, game);
  return el('li', {}, el('a', { href: `#/${game.id}`, class: `island ${state}`, 'aria-label': `${game.name}: ${LABEL[state]}${route ? ', en el rumbo de hoy' : ''}` },
    el('span', { class: 'island-art', html: island(game.flag, state, n) + MARK[state] + (route ? '<b class="compass">★</b>' : '') }),
    el('span', { class: 'island-name' }, game.name)));
}

/* ---------- Carta de navegación ---------- */

function portItem(port, i, v) {
  const where = i < v.index ? 'past' : i === v.index ? 'here' : i === v.index + 1 ? 'next' : 'far';
  const gifts = [
    ...(port.give.ships ?? []).map((id) => SHIPS[id]),
    ...(port.give.hulls ?? []).map((id) => `Casco ${HULLS[id][0].toLowerCase()}`),
  ];
  const sails = port.give.sails ?? [];
  return el('li', { class: `port ${where}` },
    el('span', { class: 'pin', html: where === 'here' ? shipIcon(ship(v.index)) : '' }),
    el('div', { class: 'panel' },
      el('strong', { class: 'port-name' }, port.name),
      el('span', { class: 'soft' }, where === 'here' ? 'Estás aquí' : i === 0 ? 'Salida' : `${port.at} millas`),
      gifts.length ? el('span', { class: 'gift' }, gifts.join(' · ')) : null,
      sails.length ? el('span', { class: 'gift-flags', 'aria-label': plural(sails.length, 'vela nueva', 'velas nuevas'), html: sails.map(flagSVG).join('') }) : null));
}

function chart(v) {
  let all = false;
  const list = el('ol', { class: 'chart' });
  const more = el('button', { type: 'button', class: 'btn quiet', onclick: () => { all = !all; paint(); } });
  function paint() {
    const from = all ? 0 : Math.max(0, v.index - 1);
    const to = all ? PORTS.length : Math.min(PORTS.length, v.index + 4);
    list.replaceChildren(...PORTS.slice(from, to).map((p, k) => portItem(p, from + k, v)));
    more.textContent = all ? 'Ver menos' : 'Ver toda la carta';
  }
  paint();
  return el('section', {}, heading('Carta de navegación', `${v.index + 1} de ${PORTS.length} puertos`), list, more);
}

/* ---------- Travesía (inicio) ---------- */

const HELLO = () => {
  const h = new Date().getHours();
  return h >= 6 && h < 12 ? 'Buenos días' : h >= 12 && h < 20 ? 'Buenas tardes' : 'Buenas noches';
};

export function travesia(main, day, dayShare) {
  const v = voyage();
  const cfg = ship(v.index);
  let time = phase();
  const art = el('div', { class: 'hero-art' });
  const paintSea = () => { art.innerHTML = sea({ time, ship: shipArt(cfg) }); };
  paintSea();

  const streak = currentStreak(day);
  const route = routeOf(day);
  const reached = route.filter((g) => getResult(day, g.id)).length;
  const next = route.find((g) => !getResult(day, g.id));
  const played = playedCount(day);

  const wait = el('p', { class: 'hint' });
  const tick = () => {
    const now = new Date();
    const mins = Math.ceil((new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1) - now) / 60000);
    wait.textContent = `Retos nuevos en ${mins >= 60 ? `${Math.floor(mins / 60)} h ` : ''}${mins % 60} min.`;
    if (phase() !== time) { time = phase(); paintSea(); } // el cielo cambia con la hora
  };
  tick();
  const timer = setInterval(tick, 20_000);

  const percent = Math.round(v.progress * 100);
  main.append(
    el('section', { class: 'hero' }, art,
      el('div', { class: 'hero-text' },
        el('p', {}, `${HELLO()} a bordo de`),
        el('h1', {}, cfg.name),
        el('p', { class: 'hero-date' }, formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })))),
    el('section', { class: 'panel course' },
      el('h2', {}, v.next ? `Rumbo a ${v.next.name}` : 'Has llegado al fin del mapa'),
      el('p', { class: 'soft' }, v.next ? `Faltan ${plural(v.left, 'milla', 'millas')}` : `${v.miles} millas navegadas`),
      el('div', { class: 'fairway', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(percent), 'aria-label': `Camino al siguiente puerto: ${percent} %` },
        el('i', { style: `width:${percent}%` }),
        el('b', { style: `left:${percent}%`, html: shipIcon(cfg) })),
      el('div', { class: 'fairway-ends' }, el('span', {}, v.port.name), el('span', {}, v.next?.name ?? '')),
      el('dl', { class: 'stats' },
        figure('Millas', String(v.miles)), figure('Racha', plural(streak, 'día', 'días')), figure('Puertos', `${v.index + 1}/${PORTS.length}`))),
    el('section', { class: 'today' },
      heading('Rumbo de hoy', `${reached} de 3`),
      el('p', { class: 'soft' }, reached === 3 ? `Rumbo completado: +${MILE.route} millas y tu nudo de hoy es azul.` : `Visita estas tres islas y gana ${MILE.route} millas extra.`),
      el('ul', { class: 'islands trio' }, route.map((g, i) => islandLink(day, g, i))),
      next
        ? el('a', { class: 'btn primary big', href: `#/${next.id}` }, `Zarpar hacia ${next.name}`)
        : el('a', { class: 'btn primary big', href: '#/islas' }, 'Explorar las demás islas')),
    el('section', {},
      heading('Tu cuerda'), rope(day),
      el('p', { class: 'soft' }, streak === 0 ? 'Juega hoy y haz el primer nudo.'
        : played ? `Llevas ${plural(streak, 'día seguido', 'días seguidos')}. Viento a favor: +${Math.min(streak, MILE.wind)} millas hoy.`
          : `Llevas ${plural(streak, 'día', 'días')}. Juega hoy para no soltar la cuerda.`)),
    chart(v),
    el('div', { class: 'home-foot' }, played ? dayShare : null, wait));
  return () => clearInterval(timer);
}

/* ---------- Las 18 islas ---------- */

const SEAS = { Palabras: 'Mar de las Palabras', Números: 'Bahía de los Números', Lógica: 'Arrecife de la Lógica', 'Memoria y cultura': 'Cayo de la Memoria' };

export function islas(main, day) {
  const route = routeOf(day);
  const won = (games) => games.filter((g) => getResult(day, g.id)?.won).length;
  main.append(
    el('h1', { class: 'page-title' }, 'Las islas de hoy'),
    el('p', { class: 'lead' }, `${won(GAMES)} de ${GAMES.length} conquistadas. Cada bandera izada son ${MILE.win} millas.`),
    ...Object.entries(CATEGORIES).map(([name, games], k) => el('section', { class: `region r${k}` },
      heading(SEAS[name], `${won(games)} de ${games.length}`),
      el('ul', { class: 'islands' }, games.map((g, i) => islandLink(day, g, i + k, route.includes(g)))))));
}

/* ---------- Bitácora ---------- */

function calendar(day) {
  const count = (k) => playedCount(k) + (resultsOf(k).tormenta ? 1 : 0);
  const weekday = (new Date(`${day}T12:00:00Z`).getUTCDay() + 6) % 7; // lunes = 0
  const cells = Array.from({ length: 28 + weekday + 1 }, (_, i) => shiftDay(day, i - 28 - weekday));
  return el('div', { class: 'calendar', role: 'img', 'aria-label': `Días jugados de las últimas 5 semanas: ${cells.filter((k) => count(k)).length}` },
    ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => el('small', {}, d)),
    cells.map((k) => {
      const n = count(k);
      return el('span', { class: `day l${n === 0 ? 0 : n < 3 ? 1 : n < 8 ? 2 : 3} ${k === day ? 'now' : ''}`, title: `${formatDay(k, { day: 'numeric', month: 'long' })}: ${plural(n, 'reto', 'retos')}` }, String(Number(k.slice(8))));
    }));
}

export function bitacora(main, day) {
  const v = voyage();
  const stats = GAMES.map((g) => ({ g, s: gameStats(g) }));
  const total = stats.reduce((n, x) => n + x.s.played, 0), won = stats.reduce((n, x) => n + x.s.won, 0);
  const storm = Math.max(0, ...Object.values(allResults()).map((d) => d.tormenta?.score ?? 0));
  const medals = achievements();
  main.append(
    el('h1', { class: 'page-title' }, 'Cuaderno de bitácora'),
    el('dl', { class: 'totals' },
      figure('Millas', String(v.miles)), figure('Puertos', `${v.index + 1} de ${PORTS.length}`),
      figure('Racha actual', plural(currentStreak(day), 'día', 'días')), figure('Mejor racha', plural(bestStreak(), 'día', 'días')),
      figure('Mejor tormenta', plural(storm, 'ola', 'olas')), figure('Retos superados', total ? `${won} de ${total}` : '–')),
    el('section', {}, heading('Diario de puertos'),
      el('ol', { class: 'log-entries' }, PORTS.slice(0, v.index + 1).reverse().map((p) => el('li', {},
        el('strong', { class: 'port-name' }, p.name), el('p', {}, p.story))))),
    el('section', {}, heading('Últimas 5 semanas'), calendar(day)),
    el('section', {},
      heading('Logros', `${medals.filter((m) => m.unlocked).length} de ${medals.length}`),
      el('ul', { class: 'medals' }, medals.map((m) => el('li', { class: m.unlocked ? 'unlocked' : '' },
        el('span', { class: 'medal', html: flagSVG(m.flag) }),
        el('span', {}, el('strong', {}, m.name), el('span', {}, m.desc)),
        el('span', { class: 'medal-count' }, m.unlocked ? '✓' : `${m.value}/${m.at}`))))),
    el('section', {}, heading('Por juego'),
      total ? el('div', { class: 'table-wrap' }, el('table', {},
        el('thead', {}, el('tr', {}, ['Juego', 'Jugados', 'Superados', 'Récord'].map((h) => el('th', { scope: 'col' }, h)))),
        el('tbody', {}, stats.filter((x) => x.s.played).map(({ g, s }) => el('tr', {}, el('th', { scope: 'row' }, g.name),
          el('td', {}, String(s.played)), el('td', {}, String(s.won)), el('td', {}, s.best == null ? '–' : g.best(s.best)))))))
        : el('p', { class: 'hint' }, 'Aquí aparecerán tus marcas cuando juegues tu primer reto.')),
    el('p', { class: 'hint' }, account.isSignedIn() ? 'Se guarda en tu cuenta.' : 'Se guarda solo en este dispositivo. En Ajustes puedes descargar una copia.'));
}

/* ---------- Astillero ---------- */

export function astillero(main) {
  const v = voyage();
  const have = owned(v.index);
  const cfg = ship(v.index);
  const preview = el('div', { class: 'hero-art yard-art', html: sea({ ship: shipArt(cfg) }) });
  const title = el('h1', { class: 'page-title' }, cfg.name);
  const name = el('input', { id: 'ship-name', type: 'text', maxlength: '18', value: cfg.name, autocomplete: 'off', spellcheck: 'false' });
  name.addEventListener('input', () => { saveShip({ name: name.value }); title.textContent = ship(v.index).name; });

  const choose = (patch) => {
    saveShip(patch);
    fx('tap');
    const y = scrollY;
    main.replaceChildren();
    astillero(main);
    scrollTo(0, y);
  };
  const where = (kind, id) => {
    const port = PORTS.find((p) => p.give[kind]?.includes(id));
    return `${port.name} · ${port.at} millas`;
  };
  const options = (label, kind, key, entries, draw) => el('section', {}, heading(label, `${have[kind].length} de ${entries.length}`),
    el('div', { class: `options-grid ${kind}` }, entries.map(([id, text]) => {
      const open = have[kind].includes(id);
      return el('button', {
        type: 'button', class: `option-card ${open ? '' : 'locked'}`, disabled: !open, title: open ? null : where(kind, id),
        'aria-pressed': String(cfg[key] === id), 'aria-label': open ? text : `${text}: se consigue en ${where(kind, id)}`,
        onclick: () => choose({ [key]: id }),
      }, el('span', { class: 'option-art', html: draw(id) }), kind === 'sails' ? null : el('span', {}, text), open || kind === 'sails' ? null : el('small', {}, where(kind, id)));
    })));

  main.append(
    preview, title,
    el('div', { class: 'name-field' }, el('label', { for: 'ship-name' }, 'Nombre del barco'), name),
    options('Barco', 'ships', 'type', Object.entries(SHIPS), (id) => shipIcon({ ...cfg, type: id })),
    options('Casco', 'hulls', 'hull', Object.entries(HULLS).map(([id, [text]]) => [id, text]), (id) => `<i style="background:${HULLS[id][1]}"></i>`),
    options('Bandera de la vela', 'sails', 'sail', PORTS.flatMap((p) => p.give.sails ?? []).map((id) => [id, `Vela con ${FLAGS[id].name}`]), flagSVG),
    el('p', { class: 'hint' }, 'Consigue millas para abrir más piezas. Tu barco se guarda en este dispositivo.'));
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
      say('Se borrarán rachas, millas, resultados y partidas a medias de este dispositivo. No se puede deshacer.', true);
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
      el('p', { class: 'hint' }, 'Descárgala para pasar tus rachas y millas a otro móvil o navegador.'),
      el('div', { class: 'tools start' },
        el('button', { type: 'button', class: 'btn', onclick: save }, 'Descargar copia'),
        file, el('label', { for: 'restore', class: 'btn' }, 'Recuperar copia'),
        account.isSignedIn() ? null : wipe)),
    status,
    el('p', { class: 'hint' }, `Seil ${VERSION}. `, el('a', { href: '#/privacidad' }, 'Privacidad')));
}
