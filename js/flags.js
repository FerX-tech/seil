// Banderas de señales: la identidad visual de Seil. Cada una mide 24×24.
const B = '#0f4c9e', Y = '#ffcb1f', R = '#d8312b', W = '#ffffff', K = '#0b2239';
const r = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
const p = (d, c) => `<path d="${d}" fill="${c}"/>`;

let checks = r(0, 0, 24, 24, W);
for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2 === 0) checks += r(x * 6, y * 6, 6, 6, B);

export const FLAGS = {
  marco: { name: 'cuadros uno dentro de otro', art: r(0, 0, 24, 24, B) + r(4, 4, 16, 16, W) + r(8, 8, 8, 8, R) },
  damero: { name: 'damero azul y blanco', art: checks },
  cruz: { name: 'cruz azul', art: r(0, 0, 24, 24, W) + r(9, 0, 6, 24, B) + r(0, 9, 24, 6, B) },
  mitades: { name: 'mitades amarilla y azul', art: r(0, 0, 12, 24, Y) + r(12, 0, 12, 24, B) },
  aspa: { name: 'aspa blanca', art: r(0, 0, 24, 24, B) + p('M0 0h5l7 7 7-7h5v5l-7 7 7 7v5h-5l-7-7-7 7H0v-5l7-7-7-7z', W) },
  diagonal: { name: 'diagonal roja y amarilla', art: r(0, 0, 24, 24, Y) + p('M0 0h24v24z', R) },
  rombo: { name: 'rombo rojo', art: r(0, 0, 24, 24, W) + p('M12 1l11 11-11 11L1 12z', R) },
  disco: { name: 'disco negro', art: r(0, 0, 24, 24, Y) + `<circle cx="12" cy="12" r="6.5" fill="${K}"/>` },
  cuartos: { name: 'cuartos amarillos y negros', art: r(0, 0, 24, 24, Y) + r(12, 0, 12, 12, K) + r(0, 12, 12, 12, K) },
  franjas: { name: 'tres franjas verticales', art: r(0, 0, 8, 24, R) + r(8, 0, 8, 24, W) + r(16, 0, 8, 24, B) },
};

export const flagSVG = (id) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${FLAGS[id].art}</svg>`;
