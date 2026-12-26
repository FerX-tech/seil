import { el } from './core.js';

/** Muestra los pasos en una ventana. La promesa termina al cerrarla. */
export function showTutorial(title, steps, lastLabel = 'Jugar') {
  return new Promise((resolve) => {
    let at = 0;
    const count = el('span', { class: 'step-count' });
    const art = el('div', { class: 'step-art', 'aria-hidden': 'true' });
    const text = el('p', { class: 'step-text', 'aria-live': 'polite' });
    const back = el('button', { type: 'button', class: 'btn', onclick: () => go(-1) }, 'Anterior');
    const next = el('button', { type: 'button', class: 'btn primary', onclick: () => go(1) });
    const dialog = el('dialog', { class: 'tutorial', 'aria-labelledby': 'tutorial-title' },
      el('div', { class: 'tutorial-head' },
        el('h2', { id: 'tutorial-title' }, title),
        el('button', { type: 'button', class: 'btn quiet', onclick: () => dialog.close() }, 'Saltar')),
      art, text,
      el('div', { class: 'tutorial-foot' }, count, back, next));

    function go(step) {
      at += step;
      if (at >= steps.length) { dialog.close(); return; }
      art.innerHTML = steps[at].art;
      text.textContent = steps[at].text;
      count.textContent = `${at + 1} de ${steps.length}`;
      back.disabled = at === 0;
      next.textContent = at === steps.length - 1 ? lastLabel : 'Siguiente';
    }

    dialog.addEventListener('close', () => { dialog.remove(); resolve(); });
    document.body.append(dialog);
    go(0);
    dialog.showModal();
    next.focus();
  });
}
