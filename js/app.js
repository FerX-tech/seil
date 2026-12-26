import * as account from './account.js';
import { GAMES, achievements, routeOf } from './catalog.js';
import {
  VERSION, currentStreak, dayKey, dayNumber, el, getProgress, getResult, hasSeen, markSeen, rngFrom,
  setProgress, setResult,
} from './core.js';
import { flagSVG } from './flags.js';
import { home, progress, settings } from './pages.js';
import { privacyPage } from './privacy.js';
import { applyTheme, fx } from './settings.js';
import { showTutorial } from './tutorial.js';

const main = document.querySelector('main');
const HOME = '#/';
let unmount = null;
let shownDay = null;
let visit = 0; // cambia con cada pantalla: descarta lo que llega tarde

const KNOT = '<circle r="12" class="knot"/><path d="M-6 5Q0-10 6 5M-6-4Q0 9 6-4" class="knot-line"/>';
const WELCOME = [
  { text: 'Cada día hay 18 retos nuevos, iguales para todo el mundo.', art: `<div class="demo-flags">${['marco', 'cuartos', 'cruz', 'rombo'].map(flagSVG).join('')}</div>` },
  { text: 'Juega al menos uno al día y harás un nudo en la cuerda. Los nudos seguidos son tu racha.', art: `<div class="rope"><svg viewBox="0 0 200 50"><path d="M-10 25H210" class="strand"/><path d="M-10 25H210" class="twist"/><g transform="translate(60 25)">${KNOT}</g><g transform="translate(140 25)">${KNOT}</g></svg></div>` },
  { text: 'Si completas la ruta de hoy, tres juegos elegidos, el nudo será azul.', art: `<div class="rope"><svg viewBox="0 0 200 50"><path d="M-10 25H210" class="strand"/><path d="M-10 25H210" class="twist"/><g transform="translate(60 25)">${KNOT}</g><g transform="translate(140 25)" class="full">${KNOT}</g></svg></div>` },
];

/* ---------- Avisos ---------- */

const toasts = el('div', { class: 'toasts', role: 'status' });
document.body.append(toasts);
function toast(flag, title, text) {
  const node = el('div', { class: 'toast' }, el('span', { class: 'medal', html: flagSVG(flag) }), el('span', {}, el('strong', {}, title), el('span', {}, text)));
  toasts.append(node);
  setTimeout(() => node.remove(), 5000);
}

/* ---------- Juego ---------- */

function gamePage(game, day, free) {
  const current = visit;
  const stage = el('div', { class: `stage stage-${game.id}` });
  const outcome = el('div', { class: 'outcome', 'aria-live': 'polite' });
  const freeLink = `#/${game.id}/libre`;

  const showResult = (r) => {
    const route = routeOf(day);
    const pending = (g) => !getResult(day, g.id);
    const next = route.find(pending) ?? GAMES.find(pending);
    const actions = free
      ? [el('button', { type: 'button', class: 'btn primary', onclick: render }, 'Otra partida'), el('a', { class: 'btn', href: HOME }, 'Volver al inicio')]
      : [shareButton('Compartir', () => shareText(`Seil n.º ${dayNumber(day)}: ${game.name} ${r.share}`)),
        next ? el('a', { class: 'btn primary', href: `#/${next.id}` }, `Jugar a ${next.name}`) : el('a', { class: 'btn primary', href: HOME }, 'Volver al inicio'),
        el('a', { class: 'btn quiet', href: freeLink }, 'Partida libre')];
    outcome.replaceChildren(el('section', { class: `result ${r.won ? 'won' : ''}` },
      el('span', { class: 'result-flag', html: flagSVG(game.flag) }), el('h2', {}, r.title), el('p', {}, r.detail), el('div', { class: 'tools' }, actions)));
  };

  main.append(
    el('div', { class: 'game-head' },
      el('a', { class: 'btn icon', href: HOME, 'aria-label': 'Volver al inicio' }, '←'),
      el('div', { class: 'game-title' }, el('h1', {}, game.name), free ? el('span', {}, 'Partida libre: no suma racha') : null),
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
        if (!free) {
          const before = new Set(achievements().filter((a) => a.unlocked).map((a) => a.id));
          setResult(day, game.id, r);
          account.sync();
          for (const a of achievements()) if (a.unlocked && !before.has(a.id)) toast(a.flag, `Logro: ${a.name}`, a.desc);
        }
        showResult(r);
        outcome.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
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
  const streak = currentStreak(day);
  return shareText([`Seil n.º ${dayNumber(day)}`, ...lines, `🪢 Racha: ${streak}`].join('\n'));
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

function render() {
  unmount?.();
  unmount = null;
  visit++;
  document.querySelector('dialog[open]')?.remove();
  main.replaceChildren();
  shownDay = dayKey();
  const [page, mode] = route();
  const game = GAMES.find((g) => g.id === page);
  if (game) gamePage(game, shownDay, mode === 'libre');
  else if (page === 'estadisticas') progress(main, shownDay);
  else if (page === 'ajustes') settings(main, render);
  else if (page === 'privacidad') privacyPage(main);
  else if (page === 'cuenta' && account.enabled) accountPage();
  else unmount = home(main, shownDay, shareButton('Compartir mi día', () => dayText(shownDay)));
  document.body.dataset.page = game ? 'game' : 'menu';
  document.title = game ? `${game.name} · Seil` : 'Seil';
  for (const a of document.querySelectorAll('.tabs a')) {
    if (a.hash.replace(/^#\/?/, '') === (game ? null : page)) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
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
document.addEventListener('click', (e) => { if (e.target.closest?.('.stage button, .btn, .chip')) fx('tap'); }, true);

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

const accountLink = document.querySelector('#account');
accountLink.hidden = !account.enabled;
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
applyTheme();
render();

account.start((what) => {
  accountLink.querySelector('span').textContent = account.isSignedIn() ? 'Cuenta' : 'Entrar';
  // No interrumpe una partida: solo refresca las pantallas que muestran datos.
  const [page, mode] = route();
  if (['', 'estadisticas', 'cuenta'].includes(page)) render();
  else if (what === 'sync' && !mode && getResult(shownDay, page) && !document.querySelector('.result')) render();
});

if (!route()[0]) {
  if (!hasSeen('inicio')) showTutorial('Te damos la bienvenida a Seil', WELCOME, 'Empezar').then(() => { markSeen('inicio'); markSeen(VERSION); });
  else if (!hasSeen(VERSION)) {
    showTutorial('Novedades de la 1.2', [
      { text: '10 juegos nuevos: ya son 18 retos al día.', art: `<div class="demo-flags">${['charlie', 'uniform', 'golf', 'zulu'].map(flagSVG).join('')}</div>` },
      WELCOME[2],
      { text: 'Al terminar un reto puedes seguir con partidas libres. En Progreso tienes logros, y en Ajustes, tema, sonido y copias.', art: `<div class="demo-flags">${['diana', 'romeo', 'yankee', 'esquina'].map(flagSVG).join('')}</div>` },
    ], 'Vamos').then(() => markSeen(VERSION));
  }
}
