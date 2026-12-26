// Qué juegos hay, cómo se agrupan, la ruta del día y los logros.
import { allResults, bestStreak, pick, resultsOf, rngFrom, shuffle } from './core.js';
import palabra from './games/palabra.js';
import conexiones from './games/conexiones.js';
import anagrama from './games/anagrama.js';
import sopa from './games/sopa.js';
import cifrado from './games/cifrado.js';
import intruso from './games/intruso.js';
import sudoku from './games/sudoku.js';
import calculo from './games/calculo.js';
import rapida from './games/rapida.js';
import nonograma from './games/nonograma.js';
import luces from './games/luces.js';
import codigo from './games/codigo.js';
import escollos from './games/escollos.js';
import cabos from './games/cabos.js';
import parejas from './games/parejas.js';
import secuencia from './games/secuencia.js';
import trivia from './games/trivia.js';
import cronologia from './games/cronologia.js';

export const CATEGORIES = {
  Palabras: [palabra, conexiones, anagrama, sopa, cifrado, intruso],
  Números: [sudoku, calculo, rapida],
  Lógica: [nonograma, luces, codigo, escollos, cabos],
  'Memoria y cultura': [parejas, secuencia, trivia, cronologia],
};
export const GAMES = Object.values(CATEGORIES).flat();

/** Tres juegos de categorías distintas, los mismos para todo el mundo. */
export function routeOf(day) {
  const rng = rngFrom(`seil-ruta-${day}`);
  return shuffle(Object.values(CATEGORIES), rng).slice(0, 3).map((games) => pick(games, rng));
}

export const routeDone = (day) => {
  const r = resultsOf(day);
  return routeOf(day).every((g) => r[g.id]);
};

/* ---------- Logros: se calculan a partir de los resultados ---------- */

const wins = (all) => Object.values(all).flatMap((d) => GAMES.map((g) => d[g.id])).filter((r) => r?.won).length;
const days = (all) => Object.keys(all);
const some = (all, id, test) => Object.values(all).some((d) => d[id] && test(d[id]));

export const ACHIEVEMENTS = [
  { id: 'primero', flag: 'cruz', name: 'Zarpar', desc: 'Juega tu primer reto', at: 1, value: (all) => days(all).length },
  { id: 'ruta', flag: 'romeo', name: 'Rumbo fijo', desc: 'Completa una ruta del día', at: 1, value: (all) => days(all).filter(routeDone).length },
  { id: 'rutas', flag: 'golf', name: 'Ruta comercial', desc: 'Completa 10 rutas', at: 10, value: (all) => days(all).filter(routeDone).length },
  { id: 'racha3', flag: 'mitades', name: 'Tres nudos', desc: 'Racha de 3 días', at: 3, value: bestStreak },
  { id: 'racha7', flag: 'franjas', name: 'Una semana a bordo', desc: 'Racha de 7 días', at: 7, value: bestStreak },
  { id: 'racha30', flag: 'marco', name: 'Lobo de mar', desc: 'Racha de 30 días', at: 30, value: bestStreak },
  { id: 'variado', flag: 'zulu', name: 'A todo trapo', desc: 'Juega a las 4 categorías en un día', at: 4,
    value: (all) => Math.max(0, ...Object.values(all).map((d) => Object.values(CATEGORIES).filter((c) => c.some((g) => d[g.id])).length)) },
  { id: 'todos', flag: 'damero', name: 'Flota completa', desc: 'Juega los 18 retos de un día', at: 18, value: (all) => Math.max(0, ...Object.values(all).map((d) => GAMES.filter((g) => d[g.id]).length)) },
  { id: 'gana10', flag: 'aspa', name: 'Marinero', desc: 'Supera 10 retos', at: 10, value: wins },
  { id: 'gana50', flag: 'rombo', name: 'Contramaestre', desc: 'Supera 50 retos', at: 50, value: wins },
  { id: 'gana200', flag: 'diana', name: 'Capitanía', desc: 'Supera 200 retos', at: 200, value: wins },
  { id: 'palabra3', flag: 'cuartos', name: 'Buen olfato', desc: 'Acierta la Palabra oculta en 3 intentos o menos', at: 1, value: (all) => Number(some(all, 'palabra', (r) => r.won && r.score <= 3)) },
  { id: 'limpio', flag: 'charlie', name: 'Sin una duda', desc: 'Resuelve Conexiones sin fallar', at: 1, value: (all) => Number(some(all, 'conexiones', (r) => r.won && r.score === 0)) },
  { id: 'tormenta', flag: 'uniform', name: 'Cazatormentas', desc: 'Supera 5 olas en una Tormenta', at: 5, value: (all) => Math.max(0, ...Object.values(all).map((d) => d.tormenta?.score ?? 0)) },
  { id: 'pleno', flag: 'yankee', name: 'Pleno', desc: 'Acierta las 5 preguntas de la Trivia', at: 1, value: (all) => Number(some(all, 'trivia', (r) => r.score === 5)) },
];

export function achievements() {
  const all = allResults();
  return ACHIEVEMENTS.map((a) => {
    const value = Math.min(a.at, a.value(all));
    return { ...a, value, unlocked: value >= a.at };
  });
}
