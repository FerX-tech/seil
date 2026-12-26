import * as cloud from './cloud.js';
import { clearResults, el, exportResults, mergeResults } from './core.js';

export const { enabled } = cloud;
const HINT = 'seil:session'; // recuerda que aquí había sesión, para reconectar al abrir

const ERRORS = {
  'auth/invalid-credential': 'El correo o la contraseña no coinciden.',
  'auth/email-already-in-use': 'Ya hay una cuenta con ese correo. Prueba a entrar.',
  'auth/weak-password': 'La contraseña necesita al menos 6 caracteres.',
  'auth/password-does-not-meet-requirements': 'Elige una contraseña más segura.',
  'auth/invalid-email': 'Revisa el correo: no parece válido.',
  'auth/too-many-requests': 'Demasiados intentos. Espera unos minutos.',
  'auth/network-request-failed': 'No hay conexión. Inténtalo cuando vuelvas a tenerla.',
  'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permítela o entra con tu correo.',
  'auth/requires-recent-login': 'Por seguridad, cierra sesión, vuelve a entrar y borra la cuenta en los primeros minutos.',
};
const explain = (e) => ERRORS[e?.code] ?? 'No se ha podido completar. Comprueba la conexión e inténtalo otra vez.';

let user = null;
let syncState = '';
let queue = Promise.resolve();
let connecting = null;
let changed = () => {};

export const isSignedIn = () => !!user;

/** Une lo guardado aquí con lo de la cuenta. Devuelve si salió bien. */
export function sync() {
  if (!user) return Promise.resolve(false);
  const { uid } = user;
  queue = queue.then(async () => {
    try {
      const remote = await cloud.read(uid);
      if (user?.uid !== uid) return false;
      if (remote) mergeResults(JSON.parse(remote));
      const local = JSON.stringify(exportResults());
      if (local !== remote) await cloud.write(uid, local);
      syncState = 'Tu progreso está guardado en la cuenta.';
      return true;
    } catch {
      syncState = 'No se ha podido guardar en la cuenta. Se reintentará la próxima vez que juegues.';
      return false;
    }
  });
  return queue;
}

const connect = () => (connecting ??= cloud.connect(async (next) => {
  if (!next && !user) { localStorage.removeItem(HINT); return; }
  user = next;
  if (user) {
    localStorage.setItem(HINT, '1');
    changed('user');
    await sync();
    changed('sync');
  } else {
    localStorage.removeItem(HINT);
    changed('user');
  }
}).catch((e) => { connecting = null; throw e; }));

export function start(onChange) {
  changed = onChange;
  if (enabled && localStorage.getItem(HINT)) connect().catch(() => {});
}

/* ---------- Pantalla de cuenta ---------- */

export function accountPage() {
  return user ? profile() : signIn();
}

function runner(status, box) {
  return async (action, okText = '') => {
    const buttons = [...box.querySelectorAll('button')];
    buttons.forEach((b) => { b.disabled = true; });
    status.className = 'form-status';
    status.textContent = 'Un momento…';
    try {
      await connect();
      await action();
      status.textContent = okText;
    } catch (e) {
      const cancelled = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e?.code);
      status.textContent = cancelled ? '' : e?.shown ?? explain(e);
      status.classList.add('error');
    }
    buttons.forEach((b) => { b.disabled = false; });
  };
}

function signIn() {
  connect().catch(() => {}); // deja listo el acceso: Google exige abrir su ventana justo al pulsar
  const status = el('p', { class: 'form-status', role: 'status' });
  const email = el('input', { id: 'email', type: 'email', autocomplete: 'email', required: true });
  const pass = el('input', { id: 'password', type: 'password', autocomplete: 'current-password', minlength: 6, required: true });
  const form = el('form', { class: 'form' },
    el('label', { for: 'email' }, 'Correo'), email,
    el('label', { for: 'password' }, 'Contraseña'), pass,
    el('div', { class: 'tools start' },
      el('button', { type: 'submit', class: 'btn primary', value: 'login' }, 'Entrar'),
      el('button', { type: 'submit', class: 'btn', value: 'register' }, 'Crear cuenta')),
    el('button', { type: 'button', class: 'btn quiet', onclick: () => email.reportValidity() && run(() => cloud.reset(email.value), 'Si hay una cuenta con ese correo, recibirás un enlace para cambiar la contraseña.') }, 'He olvidado la contraseña'));
  const box = el('div', { class: 'account' },
    el('p', { class: 'lead' }, 'Guarda tus rachas y resultados, y sigue en otro dispositivo. Lo que ya has jugado aquí se suma a tu cuenta.'),
    el('button', { type: 'button', class: 'btn big', onclick: () => run(cloud.google) }, 'Continuar con Google'),
    el('p', { class: 'or' }, 'o con tu correo'),
    form, status,
    el('p', { class: 'hint' }, 'Guardamos tu correo, tus resultados y datos básicos de acceso. Al crear una cuenta confirmas que tienes 14 años o más. Lee la página de ', el('a', { href: '#/privacidad' }, 'privacidad'), '.'));
  const run = runner(status, box);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const action = e.submitter?.value === 'register' ? cloud.register : cloud.login;
    run(() => action(email.value, pass.value));
  });
  return box;
}

function profile() {
  const status = el('p', { class: 'form-status', role: 'status' }, syncState);
  let sure = false;
  const removeBtn = el('button', { type: 'button', class: 'btn danger' }, 'Borrar cuenta');
  const box = el('div', { class: 'account' },
    el('p', { class: 'lead' }, 'Has entrado como ', el('strong', {}, user.email ?? 'tu cuenta')),
    status,
    el('div', { class: 'tools start' },
      el('button', { type: 'button', class: 'btn', onclick: () => run(async () => {
        // Se guarda antes de vaciar este dispositivo: sin conexión, no se sale.
        if (!await sync()) throw { shown: 'No se ha podido guardar tu progreso. Conéctate e inténtalo otra vez para no perderlo.' };
        await cloud.logout();
        clearResults();
        changed('user');
      }) }, 'Cerrar sesión'),
      removeBtn),
    el('p', { class: 'hint' }, 'Al cerrar sesión, tus resultados se quitan de este dispositivo y siguen en la cuenta.'));
  const run = runner(status, box);
  removeBtn.addEventListener('click', () => {
    if (!sure) {
      sure = true;
      removeBtn.textContent = 'Sí, borrar para siempre';
      status.className = 'form-status error';
      status.textContent = 'Se borrarán la cuenta y los resultados guardados en ella. No se puede deshacer.';
      return;
    }
    run(cloud.remove);
  });
  return box;
}
