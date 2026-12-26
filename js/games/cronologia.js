import { el, plural, shuffle } from '../core.js';
import { HECHOS } from '../data/textos.js';
import { fx } from '../settings.js';

const COUNT = 6;
const TRIES = 4;
export const yearText = (y) => (y < 0 ? `${-y} a. C.` : String(y));

export function generate(rng) {
  const chosen = [];
  for (const h of shuffle(HECHOS, rng)) {
    if (chosen.every((c) => Math.abs(c.year - h.year) >= 8)) chosen.push(h);
    if (chosen.length === COUNT) break;
  }
  const sorted = [...chosen].sort((a, b) => a.year - b.year);
  let start;
  do start = shuffle(sorted, rng); while (start.filter((h, i) => h === sorted[i]).length > 1);
  return { sorted, start };
}

const demo = (items) => `<ol class="events">${items.map(([t, c, y]) => `<li class="event ${c}"><span>${t}</span>${y ? `<b>${y}</b>` : ''}</li>`).join('')}</ol>`;

export default {
  id: 'cronologia',
  name: 'Cronología',
  flag: 'esquina',
  desc: 'Ordena 6 hechos de la historia.',
  best: (n) => plural(n, 'intento', 'intentos'),
  tutorial: [
    { text: 'Ordena los hechos del más antiguo, arriba, al más reciente, abajo.', art: demo([['Llegada a la Luna', ''], ['Se hunde el Titanic', '']]) },
    { text: 'Toca dos hechos para intercambiarlos.', art: demo([['Se hunde el Titanic', 'on'], ['Llegada a la Luna', 'on']]) },
    { text: 'Al comprobar, los que están en su sitio se quedan fijos y muestran el año. Tienes 4 intentos.', art: demo([['Se hunde el Titanic', 'fixed', '1912'], ['Llegada a la Luna', 'fixed', '1969']]) },
  ],

  mount(root, ctx) {
    const { sorted, start } = generate(ctx.rng);
    let order = ctx.result ? [...sorted] : (ctx.progress?.order ?? start.map((h) => h.year)).map((y) => sorted.find((h) => h.year === y));
    const checks = ctx.progress?.checks ?? []; // aciertos de cada intento
    let fixed = new Set(ctx.progress?.fixed ?? []);
    let chosen = null;
    let done = !!ctx.result;

    const list = el('ol', { class: 'events' });
    const note = el('p', { class: 'reveal', role: 'status' });
    const send = el('button', { type: 'button', class: 'btn primary', onclick: submit }, 'Comprobar');
    root.append(el('p', { class: 'lives' }, 'Más antiguo'), list, el('p', { class: 'lives' }, 'Más reciente'), note, send);

    function paint(focus) {
      list.replaceChildren(...order.map((h, i) => {
        const ok = done || fixed.has(h.year);
        return el('li', {}, el('button', {
          type: 'button', class: `event ${ok ? 'fixed' : ''} ${chosen === i ? 'on' : ''}`, disabled: ok, onclick: () => tap(i),
        }, el('span', {}, h.text), ok ? el('b', {}, yearText(h.year)) : null));
      }));
      if (focus != null) list.children[focus].firstChild.focus();
      const left = TRIES - checks.length;
      if (!note.textContent) note.textContent = `Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'intento', 'intentos')}`;
      note.hidden = send.hidden = done;
    }

    const save = () => ctx.save({ order: order.map((h) => h.year), checks, fixed: [...fixed] });

    function tap(i) {
      note.textContent = '';
      if (chosen == null) chosen = i;
      else {
        [order[chosen], order[i]] = [order[i], order[chosen]];
        chosen = null;
        save();
      }
      paint(i);
    }

    function submit() {
      chosen = null;
      fixed = new Set(order.filter((h, i) => h === sorted[i]).map((h) => h.year));
      checks.push(fixed.size);
      const won = fixed.size === COUNT;
      if (won || checks.length === TRIES) {
        done = true;
        order = [...sorted];
        ctx.finish({
          won, score: checks.length,
          title: won ? (checks.length === 1 ? '¡A la primera!' : '¡Todo en orden!') : 'Se te ha liado la historia',
          detail: won ? `En ${plural(checks.length, 'intento', 'intentos')}.` : `Colocaste ${fixed.size} de ${COUNT}.`,
          share: won ? `en orden en ${plural(checks.length, 'intento', 'intentos')}` : `${fixed.size}/${COUNT} en su sitio`,
        });
      } else {
        fx('bad');
        const left = TRIES - checks.length;
        note.textContent = `${fixed.size} en su sitio. Te ${left === 1 ? 'queda' : 'quedan'} ${plural(left, 'intento', 'intentos')}.`;
        save();
      }
      paint();
    }

    paint();
  },
};
