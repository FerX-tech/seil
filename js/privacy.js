// Página de privacidad. Si cambia qué se guarda o dónde, hay que actualizarla.
import { el } from './core.js';

const OWNER = 'Fernando Mayrata'; // persona responsable
const CONTACT = 'fmayrata@gmail.com'; // correo de contacto
const UPDATED = '26 de diciembre de 2026';

const missing = (text) => el('mark', {}, `[${text}]`);
const link = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
const p = (...parts) => el('p', {}, ...parts);
const list = (...items) => el('ul', {}, items.map((i) => el('li', {}, ...[i].flat())));
const section = (title, ...body) => el('section', {}, el('h2', {}, title), ...body);

export function privacyPage(main) {
  const contact = () => (CONTACT ? el('a', { href: `mailto:${CONTACT}` }, CONTACT) : missing('correo de contacto'));
  main.append(el('article', { class: 'legal' },
    el('h1', { class: 'page-title' }, 'Privacidad'),
    section('En pocas palabras', list(
      'Puedes jugar sin cuenta. En ese caso, tus resultados se quedan en tu dispositivo.',
      'Si creas una cuenta, guardamos lo necesario para que entres y recuperes tu progreso.',
      'No hay publicidad ni analítica, y no vendemos tus datos.',
      'Puedes borrar tu cuenta y sus datos desde la propia web.')),
    section('Quién es responsable',
      p(OWNER ?? missing('nombre de la persona responsable'), ' es responsable de los datos de Seil. Para cualquier duda o petición, escribe a ', contact(), '.')),
    section('Si juegas sin cuenta',
      p('Tus resultados, partidas a medias y ajustes se guardan en el almacenamiento de tu navegador. No nos llegan. Puedes borrarlos en Ajustes.'),
      p('La web está alojada en GitHub Pages, que registra la dirección IP de las visitas por seguridad.')),
    section('Si creas una cuenta',
      list(
        'Tu correo electrónico y un identificador de cuenta.',
        'Si usas contraseña, la gestiona Firebase, el servicio de cuentas de Google. Nosotros no podemos verla.',
        'Si entras con Google, también recibimos el nombre y la foto de tu perfil. Seil no los usa ni los muestra.',
        'Tus resultados: qué retos has jugado, qué día y con qué puntuación.',
        'Las fechas de alta y de último acceso, y datos técnicos que Firebase registra por seguridad, como la dirección IP y el tipo de navegador.'),
      p('Usamos estos datos solo para que puedas entrar, guardar tu progreso y mantener el servicio seguro. La base legal es prestarte el servicio que pides al crear la cuenta y, en el caso de los datos de seguridad, nuestro interés legítimo en evitar abusos.')),
    section('Dónde están y quién los trata',
      list(
        ['Los resultados se guardan en Cloud Firestore, de Google, en centros de datos de la Unión Europea.'],
        ['El correo y los datos de acceso los trata Firebase Authentication, de Google, en Estados Unidos. ', link('https://firebase.google.com/support/privacy?hl=es', 'Privacidad de Firebase'), '.'],
        ['GitHub aloja la web. ', link('https://docs.github.com/es/site-policy/privacy-policies/github-general-privacy-statement', 'Privacidad de GitHub'), '.']),
      p('Google y GitHub actúan según sus propias condiciones, que incluyen garantías para las transferencias de datos fuera de Europa. No compartimos tus datos con nadie más, salvo que una ley nos obligue.')),
    section('Cuánto tiempo se guardan',
      p('Mientras tengas la cuenta. Al borrarla, eliminamos tus resultados y tu acceso. Google puede tardar hasta 180 días en quitar los datos de acceso de sus copias de seguridad, y conserva las direcciones IP registradas unas semanas.'),
      p('Los resultados que queden en tu dispositivo se borran en Ajustes.')),
    section('Tus derechos',
      p('Puedes pedir acceso a tus datos, corregirlos, borrarlos, limitar u oponerte a su uso, y llevártelos a otro servicio. En Ajustes puedes descargar una copia de tus resultados, y en Cuenta, borrar la cuenta. Para lo demás, escribe a ', contact(), '.'),
      p('Si crees que no hemos tratado bien tus datos, puedes reclamar ante la ', link('https://www.aepd.es', 'Agencia Española de Protección de Datos'), '.')),
    section('Edad',
      p('Para crear una cuenta debes tener al menos 14 años. Si tienes menos, puedes jugar sin cuenta o pedir a tu madre, padre o tutor que la autorice escribiéndonos.')),
    section('Cookies',
      p('Seil no usa cookies de publicidad ni de seguimiento. Usa el almacenamiento del navegador para funcionar y para mantener tu sesión. Al abrir la pantalla de acceso se cargan archivos de Google, y la ventana para entrar con Google puede usar sus propias cookies.')),
    section('Cambios',
      p('Si cambiamos algo importante, lo avisaremos en la web. Última actualización: ', UPDATED, '.'))));
}
