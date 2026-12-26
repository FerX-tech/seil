# Seil

Retos cortos nuevos cada día, iguales para todo el mundo. Web instalable, en español, sin servidor ni dependencias.

**Versión:** BETA 1.2

## Juegos

Dieciocho retos al día, repartidos en palabras, números, lógica, y memoria y cultura. La **ruta de hoy** propone tres. Al terminar un reto se puede seguir con **partidas libres**, que no cuentan para la racha.

- **Palabra oculta**: encuentra la palabra de 5 letras en 6 intentos.
- **Sudoku mini**: cuadrícula de 6×6, siempre resoluble sin adivinar.
- **Cálculo del día**: llega al objetivo combinando números.
- **Parejas**: empareja las banderas en 90 segundos.
- **Conexiones**: agrupa 16 palabras en 4 temas.
- **Anagrama**: ordena las letras de 4 palabras con su pista.
- **Nonograma**: descubre un emblema de 8×8, siempre sin adivinar.
- **Luces**: apaga todas las casillas en los menos toques posibles.
- **Sopa de letras**: 6 palabras de un tema escondidas en 10×10.
- **Mensaje cifrado**: descubre un refrán en el que cada número es una letra.
- **El intruso**: señala la palabra que no encaja, en 10 rondas.
- **Cuenta rápida**: todas las cuentas que puedas en 60 segundos.
- **Código secreto**: deduce 4 piezas en 7 intentos.
- **Escollos**: explora el mar sin chocar con las 13 rocas; nunca hay que adivinar.
- **Cabos**: gira las piezas hasta unir todos los cabos.
- **Secuencia**: repite una serie cada vez más larga.
- **Trivia del día**: cinco preguntas de cultura general.
- **Cronología**: ordena 6 hechos de la historia.

## Probarla en local

Necesita un servidor web (no funciona abriendo `index.html` directamente):

```
python -m http.server 8080
```

y abre `http://localhost:8080`.

## Publicarla en GitHub Pages

En el repositorio: **Settings → Pages → Deploy from a branch**, rama `main`, carpeta `/ (root)`.

## Cuentas

Iniciar sesión es opcional y está desactivado hasta configurar Firebase: ver [CUENTAS.md](CUENTAS.md).

## Instalarla

- **Android y ordenador (Chrome o Edge):** botón **Instalar**.
- **iPhone (Safari):** Compartir → Añadir a pantalla de inicio.

## Añadir un juego

1. Crea `js/games/nombre.js` con la misma forma que los demás (`id`, `name`, `flag`, `desc`, `tutorial`, `best`, `mount`).
2. Añádelo a `CATEGORIES` en `js/catalog.js`.
3. Añade el archivo a `FILES` en `sw.js` y sube el número de `CACHE`.

`node tests/retos.mjs` comprueba los retos de 1000 días. `tests/partidas.js` juega los 18 retos de hoy desde la consola del navegador (guarda los resultados).

## Limitaciones de la beta

- Palabra oculta acepta cualquier combinación de 5 letras, porque no incluye un diccionario completo.
- Sin cuenta, el progreso se guarda solo en cada dispositivo. Las partidas a medias nunca se sincronizan.
- Los retos se calculan en el navegador, así que las soluciones se pueden ver en el código.
