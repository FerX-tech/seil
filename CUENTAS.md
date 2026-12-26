# Activar «Iniciar sesión»

GitHub Pages solo sirve archivos, así que las cuentas necesitan un servicio aparte. Seil está preparada para Firebase (de Google).

1. Entra en https://console.firebase.google.com y crea un proyecto, por ejemplo `seil`. Google Analytics no hace falta.
2. **Authentication → Comenzar → Método de acceso**: activa **Google** y **Correo electrónico/contraseña**.
3. **Authentication → Configuración → Dominios autorizados**: añade `ferx-tech.github.io`.
4. **Firestore Database → Crear base de datos**, en modo de producción y con una región europea.
5. En **Firestore → Reglas**, pega el contenido de [`firestore.rules`](firestore.rules) y publica. Sin este paso no se guarda nada.
6. **Configuración del proyecto → Tus apps → Web (`</>`)**: registra la app y copia el bloque `firebaseConfig`.
7. Pega ese bloque en `js/firebase-config.js` en lugar de `null`:

```js
export const firebaseConfig = {
  apiKey: '…',
  authDomain: '…',
  projectId: '…',
  appId: '…',
};
```

Al publicarlo aparece el botón **Iniciar sesión**. Estos datos pueden estar en un repositorio público: identifican el proyecto, no dan acceso a él.

## Qué se guarda

El correo de la cuenta y, en `users/{uid}`, los resultados de los retos. Cada persona puede borrar su cuenta y sus datos desde Seil.
