// Los dibujos: el mar según la hora, el barco y las islas. Todo son SVG propios.
import { FLAGS } from './flags.js';
import { HULLS } from './voyage.js';

export const phase = (h = new Date().getHours()) => (h < 6 ? 'night' : h < 9 ? 'dawn' : h < 18 ? 'day' : h < 21 ? 'dusk' : 'night');

const flagAt = (id, x, y, w, h) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 24 24" preserveAspectRatio="none">${FLAGS[id].art}</svg>`;

/* ---------- Barcos: proa a la derecha, línea de flotación en y = 0 ---------- */

const CLOTH = 'fill="#fdf5df" stroke="#c9b48a" stroke-width="1.2" stroke-linejoin="round"';
const CLOTH2 = 'fill="#f1e4c2" stroke="#c9b48a" stroke-width="1.2" stroke-linejoin="round"';
const mast = (x, top) => `<rect x="${x - 1.6}" y="${top}" width="3.2" height="${-top}" fill="#5d3b1f"/>`;
const pennant = (x, top) => `<path class="pennant" d="M${x} ${top}h-20l6 5-6 5h20z" fill="#d8312b"/>`;
const tri = (d, cloth = CLOTH) => `<path d="${d}" ${cloth}/>`;
/** Vela cuadrada hinchada, centrada en el palo. */
const square = (x, y, h, half) => `<path d="M${x - half} ${y}H${x + half}q9 ${h / 2} 2 ${h}H${x - half - 2}q7 ${-h / 2} 2 ${-h}z" ${CLOTH}/>`;

const RIGS = {
  balandro: (sail) => [
    mast(4, -92), tri('M2 -86Q-52-50-46-8H2z'), tri('M7 -76Q36-42 56-4L7-10z', CLOTH2),
    flagAt(sail, -30, -36, 22, 22), pennant(4, -96),
  ],
  goleta: (sail) => [
    mast(18, -80), mast(-16, -94), tri('M16 -74Q-10-52-8-8H16z', CLOTH2), tri('M-18 -88Q-62-52-56-8H-18z'),
    tri('M22 -70Q46-40 62-4L22-10z', CLOTH2), flagAt(sail, -46, -37, 22, 22), pennant(-16, -98),
  ],
  bergantin: (sail) => [
    mast(-18, -96), mast(20, -88), tri('M23 -68L60-4 23-14z', CLOTH2),
    square(-18, -90, 24, 13), square(-18, -60, 44, 21), square(20, -82, 22, 12), square(20, -54, 38, 18),
    flagAt(sail, -29, -49, 22, 22), pennant(-18, -100),
  ],
  galeon: (sail) => [
    mast(-34, -82), mast(2, -100), mast(36, -84), tri('M39 -68L66-8 39-14z', CLOTH2),
    square(-34, -76, 20, 10), square(-34, -50, 30, 14), square(2, -94, 24, 13), square(2, -64, 48, 20), square(36, -78, 20, 11), square(36, -52, 36, 15),
    flagAt(sail, -10, -52, 24, 24), pennant(2, -104),
  ],
};

const HULL_SHAPES = {
  balandro: 'M-50-2H58L42 19Q2 29-36 21z',
  goleta: 'M-60-2H64L48 20Q2 31-46 22z',
  bergantin: 'M-57-2H62L48 21Q2 33-43 23z',
  galeon: 'M-62-22H-38L-33-2H66L52 23Q2 37-48 25z',
};

export function shipArt({ type, hull, sail }) {
  const color = HULLS[hull][1];
  const ports = type === 'galeon' ? [-34, -18, -2, 14, 30].map((x) => `<circle cx="${x}" cy="12" r="3.2" fill="#1c1208" stroke="#f3d48d" stroke-width="1"/>`).join('') : '';
  return `<g class="ship-art">${RIGS[type](sail).join('')}<path d="${HULL_SHAPES[type]}" fill="${color}" stroke="#2b1a0c" stroke-width="1.5" stroke-linejoin="round"/><path d="M-46 4H52" stroke="#f6e7bb" stroke-width="3" stroke-linecap="round" opacity=".85"/>${ports}</g>`;
}

export const shipIcon = (cfg) => `<svg viewBox="-70 -108 140 144" aria-hidden="true">${shipArt(cfg)}</svg>`;

/* ---------- El mar ---------- */

const SKY = {
  night: ['#040b1f', '#10265a', '#2b4a7c'], dawn: ['#39407a', '#e98a78', '#ffd59a'], day: ['#2e7fc4', '#74bde6', '#d4eef6'],
  dusk: ['#2b2a5f', '#b4527c', '#ffab5a'], storm: ['#0a0f18', '#222d3f', '#4a5b70'],
};
const SEA = {
  night: ['#12305a', '#0d3158', '#0a2849', '#071f38'], dawn: ['#6378ab', '#416f9a', '#2d5d88', '#1b456c'],
  day: ['#3292b8', '#217ba6', '#166890', '#0c5074'], dusk: ['#66558a', '#41497a', '#2c3b69', '#19294f'],
  storm: ['#24384f', '#1c2f44', '#142639', '#0c1928'],
};
const LAND = { night: '#07172c', dawn: '#454c72', day: '#3b7752', dusk: '#38294f', storm: '#0b121d' };

let uid = 0;

const wave = (y, color, amp) => {
  let d = `M0 ${y}`;
  for (let x = 0; x < 500; x += 50) d += `q12.5 ${-amp} 25 0t25 0`;
  return `<path d="${d}V260H0Z" fill="${color}"/>`;
};

export function sea({ time = phase(), ship = '', storm = false } = {}) {
  const mood = storm ? 'storm' : time;
  const id = `cielo${++uid}`;
  const [c1, c2, c3] = SKY[mood];
  const [far, a, b, c] = SEA[mood];

  const stars = mood !== 'night' ? '' : Array.from({ length: 46 }, (_, i) =>
    `<circle class="star" style="animation-delay:${(i % 7) * 0.4}s" cx="${(i * 89) % 400}" cy="${(i * 47) % 126}" r="${0.6 + (i % 3) * 0.35}" fill="#fff"/>`).join('');
  const lights = {
    night: `<circle cx="264" cy="82" r="17" fill="#f3efd6"/><circle cx="256" cy="77" r="15" fill="${c2}"/>`,
    dawn: '<circle cx="124" cy="146" r="24" fill="#ffe3a3"/>',
    day: '<circle cx="264" cy="78" r="30" fill="#fff6c9" opacity=".3"/><circle cx="264" cy="78" r="18" fill="#fff2b0"/>',
    dusk: '<circle cx="128" cy="140" r="26" fill="#ffd27a"/>',
    storm: '',
  }[mood];
  const puff = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="30" ry="10"/><ellipse cx="18" cy="-7" rx="20" ry="13"/><ellipse cx="38" cy="1" rx="24" ry="8"/></g>`;
  const clouds = mood === 'storm'
    ? `<g class="cloud" fill="#111a28">${puff(60, 26, 2)}${puff(230, 40, 1.7)}${puff(330, 18, 1.9)}${puff(150, 14, 1.4)}</g>`
    : `<g class="cloud" fill="#fff" opacity="${mood === 'night' ? 0.12 : 0.7}">${puff(70, 56, 1)}${puff(230, 34, 0.7)}</g>`;
  const beam = mood === 'night' || mood === 'storm' ? '<path class="beam" d="M314 100L190 76v46z" fill="#fff3b0"/>' : '';
  const land = `<g transform="translate(-30 0)"><path d="M262 154Q296 116 334 146Q362 128 440 154Z" fill="${LAND[mood]}"/>
    <g>${beam}<path d="M307 134l3-30h8l3 30z" fill="#f3ead6"/><path d="M308.6 118h10.8l1 8h-12.8z" fill="#c4432f"/><rect x="308" y="96" width="12" height="8" fill="#ffd86b"/><path d="M306 96l8-8 8 8z" fill="#c4432f"/></g></g>`;
  const rain = !storm ? '' : `<g class="rain" stroke="#aebfd4" stroke-width="1" opacity=".45">${Array.from({ length: 120 }, (_, i) =>
    `<path d="M${(i % 20) * 23 + (Math.floor(i / 20) % 2) * 11} ${Math.floor(i / 20) * 40 - 20 + (i % 3) * 9}l-5 14"/>`).join('')}</g><rect class="flash" width="400" height="260" fill="#dfe8ff"/>`;

  return `<svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" class="sea-scene mood-${mood}" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".45" stop-color="${c2}"/><stop offset=".68" stop-color="${c3}"/></linearGradient></defs>
    <rect width="400" height="240" fill="url(#${id})"/>${stars}${lights}${clouds}${land}
    <rect y="150" width="400" height="90" fill="${far}"/>
    <g class="wave w1">${wave(159, a, 7)}</g><g class="wave w2">${wave(173, b, 9)}</g>
    <g transform="translate(178 184)"><g class="bob">${ship}</g></g>
    <g class="wave w3">${wave(193, c, 11)}</g>${rain}
  </svg>`;
}

/* ---------- Islas ---------- */

const SHAPES = [
  'M8 76Q14 60 34 62Q46 52 64 58Q88 58 93 74Q96 85 78 87Q52 95 26 89Q6 87 8 76Z',
  'M6 78Q10 64 28 64Q36 54 55 56Q71 52 83 64Q96 68 93 79Q86 91 60 89Q40 95 18 89Q4 85 6 78Z',
  'M10 74Q20 58 40 60Q56 52 72 60Q95 63 91 79Q89 91 66 89Q46 97 24 89Q8 85 10 74Z',
];
const PALM = (x, lean) => `<path d="M${x} 72q${lean} -14 ${lean * 0.4} -24" class="trunk"/><g transform="translate(${x + lean * 0.4} 48)" class="leaves"><path d="M0 0q-9-7-16 0q10-2 16 2z"/><path d="M0 0q9-7 16 0q-10-2-16 2z"/><path d="M0 0q-4-11-13-11q9 4 13 13z"/><path d="M0 0q4-11 13-11q-9 4-13 13z"/></g>`;

/** La bandera va a media asta hasta que se supera el reto. */
export function island(flag, state, n = 0) {
  const won = state === 'won';
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="82" rx="49" ry="15" class="foam"/><path d="${SHAPES[n % 3]}" class="sand"/>
    <path d="M22 72Q34 60 50 64Q68 58 80 72Q62 80 50 77Q34 80 22 72Z" class="grass"/>
    ${won ? PALM(27, -6) + PALM(73, 7) : ''}
    <path d="M46 74V7" class="pole"/><circle cx="46" cy="6" r="2.6" class="knob"/>
    <g transform="translate(47.5 ${won ? 9 : 28})"><g class="flutter">${flagAt(flag, 0, 0, 34, 26)}</g></g>
  </svg>`;
}
