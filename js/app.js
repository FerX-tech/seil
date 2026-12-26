import * as account from './account.js';
import { GAMES, achievements, routeOf } from './catalog.js';
import {
  VERSION, currentStreak, dayKey, dayNumber, el, getProgress, getResult, hasSeen, markSeen, plural, rngFrom,
  setProgress, setResult,
} from './core.js';
import { flagSVG } from './flags.js';
import { astillero, bitacora, islas, settings, travesia } from './pages.js';
import { privacyPage } from './privacy.js';
import { sea, shipArt } from './scene.js';
import { applyTheme, fx } from './settings.js';
import { stormPage } from './storm.js';
import { showTutorial } from './tutorial.js';
import { HULLS, PORTS, SHIPS, ship, voyage } from './voyage.js';

const main = document.querySelector('main');
let unmount = null;
let shownDay = null;
let lastMenu = ''; // a dónde vuelve la flecha de un juego
let visit = 0; // cambia con cada pantalla: descarta lo que llega tarde

/* ---------- Avisos ---------- */

const toasts = el('div', { class: 'toasts', role: 'status' });
document.body.append(toasts);
function toast(flag, title, text) {
  const node = el('div', { class: 'toast' }, el('span', { class: 'medal', html: flagSVG(flag) }), el('span', {}, el('strong', {}, title), el('span', {}, text)));
  toasts.append(node);
  setTimeout(() => node.remove(), 5000);
}

/** Guarda un resultado y avisa de los logros que se abren con él. */
function record(day, id, result) {
  const before = new Set(achievements().filter((a) => a.unlocked).map((a) => a.id));
  setResult(day, id, result);
  account.sync();
  for (const a of achievements()) if (a.unlocked && !before.has(a.id)) toast(a.flag, `Logro: ${a.name}`, a.desc);
}

/** Si se ha pasado por algún puerto desde `from`, lo celebra. */
function celebrate(from, delay = 900) {
  const to = voyage().index;
  if (to <= from) return;
  const current = visit;
  setTimeout(() => { if (visit === current) arrive(from, to); }, delay);
}

function arrive(from, to) {
  const reached = PORTS.slice(from + 1, to + 1);
  const port = reached.at(-1);
  const gifts = [
    ...reached.flatMap((p) => p.give.ships ?? []).map((id) => `Barco nuevo: ${SHIPS[id].toLowerCase()}`),
    ...reached.flatMap((p) => p.give.hulls ?? []).map((id) => `Casco ${HULLS[id][0].toLowerCase()}`),
  ];
  const sails = reached.flatMap((p) => p.give.sails ?? []);
  const dialog = el('dialog', { class: 'arrival', 'aria-labelledby': 'arrival-title' },
    el('div', { class: 'arrival-art', html: sea({ ship: shipArt(ship(to)) }) }),
    el('div', { class: 'arrival-text' },
      el('p', { class: 'soft' }, '¡Tierra a la vista!'),
      el('h2', { id: 'arrival-title' }, port.name),
      el('p', {}, port.story),
      gifts.length ? el('ul', {}, gifts.map((g) => el('li', {}, g))) : null,
      sails.length ? el('div', { class: 'gift-flags', 'aria-label': plural(sails.length, 'vela nueva', 'velas nuevas'), html: sails.map(flagSVG).join('') }) : null,
      el('div', { class: 'tools' },
        el('a', { class: 'btn', href: '#/astillero', onclick: () => dialog.close() }, 'Ir al astillero'),
        el('button', { type: 'button', class: 'btn primary', onclick: () => dialog.close() }, 'Seguir'))));
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  fx('win');
}

/* ---------- Juego ---------- */

function gamePage(game, day, free) {
  const current = visit;
  const stage = el('div', { class: `stage stage-${game.id}` });
  const outcome = el('div', { class: 'outcome', 'aria-live': 'polite' });

  const showResult = (r, earned) => {
    const route = routeOf(day);
    const pending = (g) => !getResult(day, g.id);
    const next = route.find(pending) ?? GAMES.find(pending);
    const actions = free
      ? [el('button', { type: 'button', class: 'btn primary', onclick: render }, 'Otra partida'), el('a', { class: 'btn', href: `#/${lastMenu}` }, 'Volver')]
      : [shareButton('Compartir', () => shareText(`Seil n.º ${dayNumber(day)}: ${game.name} ${r.share}`)),
        next ? el('a', { class: 'btn primary', href: `#/${next.id}` }, `Seguir rumbo: ${next.name}`) : el('a', { class: 'btn primary', href: '#/' }, 'Volver a la travesía'),
        el('a', { class: 'btn quiet', href: `#/${game.id}/libre` }, 'Partida libre')];
    outcome.replaceChildren(el('section', { class: `result ${r.won ? 'won' : ''}` },
      el('span', { class: 'result-flag', html: flagSVG(game.flag) }), el('h2', {}, r.title), el('p', {}, r.detail),
      earned ? el('span', { class: 'earned' }, `+${plural(earned, 'milla', 'millas')}`) : null,
      el('div', { class: 'tools' }, actions)));
  };

  main.append(
    el('div', { class: 'game-head' },
      el('a', { class: 'btn icon', href: `#/${lastMenu}`, 'aria-label': 'Volver' }, '←'),
      el('div', { class: 'game-title' }, el('h1', {}, game.name), free ? el('span', {}, 'Partida libre: no suma millas') : null),
      el('button', { type: 'button', class: 'btn icon', 'aria-label': 'Cómo se juega', onclick: () => showTutorial(game.name, game.tutorial, 'Entendido') }, '?')),
    outcome, stage);

  const result = free ? null : getResult(day, game.id);
  if (result) showResult(result);
  const seed = free ? `libre:${Math.random()}` : `seil:${game.id}:${day}`;

  const mount = () => {
    unmount = game.mount(stage, {
      // Las partidas libres usan números altos para no adelantar retos próximos.
      number: free ? 100000 + Math.floor(Math.random() * 100000) : dayNumber(day),
      result,
      progress: free ? null : getProgress(day, game.id),
      rng: rngFrom(seed),
      save: (value) => { if (!free) setProgress(day, game.id, value); },
      finish: (r) => {
        fx(r.won ? 'win' : 'lose');
        let earned = 0, from = 0;
        if (!free) {
          const before = voyage();
          record(day, game.id, r);
          earned = voyage().miles - before.miles;
          from = before.index;
        }
        showResult(r, earned);
        outcome.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        if (!free) celebrate(from, 1400);
      },
    });
  };

  // La primera vez, el tutorial va antes y el reloj no corre.
  if (result || hasSeen(game.id)) mount();
  else showTutorial(game.name, game.tutorial).then(() => {
    markSeen(game.id);
    if (visit === current) mount();
  });
}

function accountPage() {
  main.append(el('h1', { class: 'page-title' }, account.isSignedIn() ? 'Tu cuenta' : 'Iniciar sesión'), account.accountPage());
}

/* ---------- Compartir ---------- */

const shareText = (text) => (location.protocol === 'https:' ? `${text}\n${location.origin}${location.pathname}` : text);

function dayText(day) {
  const lines = GAMES.map((g) => [g, getResult(day, g.id)]).filter(([, r]) => r).map(([g, r]) => `${r.won ? '🟦' : '⬜'} ${g.name}: ${r.share.split('\n')[0]}`);
  const storm = getResult(day, 'tormenta');
  const v = voyage();
  return shareText([`Seil n.º ${dayNumber(day)}`, ...lines, storm ? `⛈️ Tormenta: ${storm.share}` : null, `🪢 Racha: ${currentStreak(day)}`, `⛵ ${v.miles} millas, rumbo a ${v.next?.name ?? 'lo desconocido'}`]
    .filter(Boolean).join('\n'));
}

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

const route = () => location.hash.replace(/^#\/?/, '').split('/');

const PAGES = {
  islas: (day) => islas(main, day),
  tormenta: (day) => stormPage(main, day, { record: (r) => record(day, 'tormenta', r), done: (from) => celebrate(from) }),
  bitacora: (day) => bitacora(main, day),
  astillero: () => astillero(main),
  ajustes: () => settings(main, render),
  privacidad: () => privacyPage(main),
  cuenta: () => (account.enabled ? accountPage() : null),
};

function render() {
  unmount?.();
  unmount = null;
  visit++;
  document.querySelector('dialog[open]')?.remove();
  main.replaceChildren();
  shownDay = dayKey();
  let [page, mode] = route();
  if (page === 'estadisticas') page = 'bitacora'; // enlaces de versiones anteriores
  const game = GAMES.find((g) => g.id === page);
  const known = Object.hasOwn(PAGES, page) && (page !== 'cuenta' || account.enabled);
  const view = game ? 'juego' : known ? page : 'travesia';

  document.body.dataset.page = game ? 'game' : 'menu';
  document.body.dataset.view = view;
  if (game) gamePage(game, shownDay, mode === 'libre');
  else {
    lastMenu = known ? page : '';
    const cleanup = known ? PAGES[page](shownDay) : travesia(main, shownDay, shareButton('Compartir mi día', () => dayText(shownDay)));
    unmount = typeof cleanup === 'function' ? cleanup : null;
  }

  document.title = game ? `${game.name} · Seil` : 'Seil';
  for (const a of document.querySelectorAll('.tabs a, .head-links a')) {
    const target = a.hash.replace(/^#\/?/, '') || 'travesia';
    if (target === view) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  main.classList.remove('enter');
  void main.offsetWidth; // reinicia la animación de entrada
  main.classList.add('enter');
  scrollTo(0, 0);
}

addEventListener('hashchange', () => {
  render();
  if (!document.querySelector('dialog[open]')) main.focus({ preventScroll: true });
});
addEventListener('pagehide', () => { unmount?.(); unmount = null; });
addEventListener('pageshow', (e) => { if (e.persisted) render(); });
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && dayKey() !== shownDay) render(); // cambió el día con la app abierta
});
document.addEventListener('click', (e) => { if (e.target.closest?.('.stage button, .btn, .island')) fx('tap'); }, true);

/* ---------- Instalación ---------- */

const installBtn = document.querySelector('#install');
let installEvent = null;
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

/* ---------- Arranque ---------- */

function welcome() {
  const art = (cfg, time) => `<div class="step-sea">${sea({ time, ship: shipArt(cfg) })}</div>`;
  const small = { type: 'balandro', hull: 'roble', sail: 'marco' };
  const big = { type: 'galeon', hull: 'oro', sail: 'diana' };
  const flags = (ids) => `<div class="demo-flags">${ids.map(flagSVG).join('')}</div>`;
  const v = voyage();
  const returning = hasSeen('inicio');
  const steps = [
    { text: returning
      ? `Seil es ahora una travesía. Todo lo que ya habías jugado cuenta: llevas ${plural(v.miles, 'milla', 'millas')} y estás en ${v.port.name}.`
      : 'Te espera una travesía por mar. Cada reto que superas hace avanzar tu barco.', art: art(returning ? ship(v.index) : small, 'day') },
    { text: 'Cada juego es una isla. Supéralo para izar su bandera y sumar 10 millas. Las tres del rumbo de hoy dan 15 más.', art: flags(['marco', 'cuartos', 'cruz', 'rombo']) },
    { text: 'Con millas llegas a puertos nuevos y abres barcos, cascos y velas en el astillero.', art: art(big, 'dusk') },
    { text: 'En la Tormenta los juegos llegan en oleadas, contra la marea. ¿Cuántas olas aguantas?', art: `<div class="step-sea">${sea({ storm: true, ship: shipArt(small) })}</div>` },
  ];
  return showTutorial(returning ? 'Seil 2.0: zarpamos' : 'Te damos la bienvenida a Seil', steps, 'Zarpar')
    .then(() => { markSeen('inicio'); markSeen(VERSION); });
}

const accountLink = document.querySelector('#account');
accountLink.hidden = !account.enabled;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
applyTheme();
render();

account.start((what) => {
  accountLink.querySelector('span').textContent = account.isSignedIn() ? 'Cuenta' : 'Entrar';
  // No interrumpe una partida: solo refresca las pantallas que muestran datos.
  const [page, mode] = route();
  if (['', 'islas', 'bitacora', 'estadisticas', 'astillero', 'cuenta'].includes(page)) render();
  else if (what === 'sync' && !mode && getResult(shownDay, page) && !document.querySelector('.result')) render();
});

if (!route()[0] && !hasSeen(VERSION)) welcome();
