// La travesía: millas, puertos, premios y el barco.
// Las millas salen de los resultados guardados, así que no hay nada nuevo que sincronizar
// y quien ya jugaba conserva todo su camino.
import { GAMES, routeOf } from './catalog.js';
import { allResults, shiftDay } from './core.js';

export const SHIPS = { balandro: 'Balandro', goleta: 'Goleta', bergantin: 'Bergantín', galeon: 'Galeón' };
export const HULLS = {
  roble: ['Roble', '#8a5a2b'], azul: ['Azul', '#1f5f99'], rojo: ['Rojo', '#b23a2e'],
  verde: ['Verde', '#2f7d55'], noche: ['Noche', '#2b2d42'], oro: ['Oro', '#d9a520'],
};

export const PORTS = [
  { at: 0, name: 'Puerto Amarre', story: 'Aquí empieza todo: un balandro, un cabo y ganas de zarpar.', give: { ships: ['balandro'], hulls: ['roble'], sails: ['marco'] } },
  { at: 40, name: 'Cala del Farol', story: 'El farero te regala un bote de pintura azul. Dice que así te verá llegar.', give: { hulls: ['azul'], sails: ['cuartos'] } },
  { at: 120, name: 'Isla Gaviota', story: 'Las gaviotas te siguen dos millas y dejan dos banderas enredadas en la jarcia.', give: { sails: ['mitades', 'rombo'] } },
  { at: 250, name: 'Bahía Serena', story: 'El agua parece un espejo. En el muelle te espera una goleta de dos palos.', give: { ships: ['goleta'], sails: ['esquina'] } },
  { at: 420, name: 'Puerto Coral', story: 'Los pescadores pintan sus cascos de rojo coral. Ahora tú también puedes.', give: { hulls: ['rojo'], sails: ['cruz'] } },
  { at: 650, name: 'Cabo Niebla', story: 'No se ve nada, solo se oye una campana. Sales con dos velas nuevas.', give: { sails: ['disco', 'aspa'] } },
  { at: 950, name: 'Rada de los Vientos', story: 'Aquí nunca hay calma. Te confían un bergantín de velas cuadradas.', give: { ships: ['bergantin'], sails: ['charlie', 'uniform'] } },
  { at: 1300, name: 'Isla del Caracol', story: 'Todo va despacio menos tú. Verde alga para el casco.', give: { hulls: ['verde'], sails: ['romeo', 'golf'] } },
  { at: 1750, name: 'Estrecho del Trueno', story: 'Has pasado por donde otros dan la vuelta.', give: { sails: ['zulu', 'yankee'] } },
  { at: 2300, name: 'Archipiélago Aurora', story: 'Las luces bailan sobre el mar y pintas el barco de color noche.', give: { hulls: ['noche'], sails: ['diana'] } },
  { at: 3000, name: 'Gran Astillero', story: 'Los carpinteros llevan años esperándote: tu galeón está listo.', give: { ships: ['galeon'], sails: ['franjas', 'diagonal'] } },
  { at: 4000, name: 'Fin del Mapa', story: 'No queda más carta. A partir de aquí la escribes tú.', give: { hulls: ['oro'], sails: ['damero'] } },
];

export const MILE = { win: 10, play: 4, route: 15, wave: 5, waves: 10, wind: 10 };

/** Millas totales: retos, rumbo del día, racha (viento a favor) y Tormenta. */
export function miles(all = allResults()) {
  const ids = new Set(GAMES.map((g) => g.id));
  let total = 0, run = 0, prev = null;
  for (const day of Object.keys(all).sort()) {
    const entries = Object.entries(all[day]);
    if (!entries.length) continue;
    run = prev && shiftDay(prev, 1) === day ? run + 1 : 1;
    prev = day;
    total += Math.min(run, MILE.wind);
    for (const [id, r] of entries) {
      if (ids.has(id)) total += r.won ? MILE.win : MILE.play;
      else if (id === 'tormenta') total += Math.min(r.score, MILE.waves) * MILE.wave;
    }
    if (routeOf(day).every((g) => all[day][g.id])) total += MILE.route;
  }
  return total;
}

export function voyage(total = miles()) {
  let index = 0;
  while (index + 1 < PORTS.length && PORTS[index + 1].at <= total) index++;
  const port = PORTS[index], next = PORTS[index + 1] ?? null;
  return {
    miles: total, index, port, next,
    left: next ? next.at - total : 0,
    progress: next ? (total - port.at) / (next.at - port.at) : 1,
  };
}

/** Todo lo desbloqueado hasta ese puerto. */
export function owned(index = voyage().index) {
  const have = { ships: [], hulls: [], sails: [] };
  for (const port of PORTS.slice(0, index + 1)) {
    for (const kind of Object.keys(have)) have[kind].push(...(port.give[kind] ?? []));
  }
  return have;
}

/* ---------- Tu barco (se guarda en este dispositivo) ---------- */

const KEY = 'seil:barco';
const saved = () => {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; }
};

export function ship(index) {
  const s = saved(), have = owned(index);
  return {
    // Sin elegir nada, se navega en el barco más grande que se tenga.
    type: have.ships.includes(s.type) ? s.type : have.ships.at(-1),
    hull: have.hulls.includes(s.hull) ? s.hull : 'roble',
    sail: have.sails.includes(s.sail) ? s.sail : 'marco',
    name: typeof s.name === 'string' && s.name.trim() ? s.name.trim().slice(0, 18) : 'La Gaviota',
  };
}

export function saveShip(patch) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...saved(), ...patch })); } catch { /* sin almacenamiento */ }
}
