# Seil

Retos cortos nuevos cada día, iguales para todo el mundo. Web instalable, en español, sin servidor ni dependencias.

**Versión:** BETA 1.0

## Juegos

- **Palabra oculta**: encuentra la palabra de 5 letras en 6 intentos.
- **Sudoku mini**: cuadrícula de 6×6, siempre resoluble sin adivinar.
- **Cálculo del día**: llega al objetivo combinando números.
- **Parejas**: empareja las banderas en 90 segundos.

Próximos: Conexiones, Anagrama, Nonograma, Luces, Sopa de letras, Código secreto, Secuencia y Trivia del día.

## Probarla en local

Necesita un servidor web (no funciona abriendo `index.html` directamente):

```
python -m http.server 8080
```

y abre `http://localhost:8080`.

## Publicarla en GitHub Pages

En el repositorio: **Settings → Pages → Deploy from a branch**, rama `main`, carpeta `/ (root)`.

## Instalarla

- **Android y ordenador (Chrome o Edge):** botón **Instalar**.
- **iPhone (Safari):** Compartir → Añadir a pantalla de inicio.

## Añadir un juego

1. Crea `js/games/nombre.js` con la misma forma que los demás (`id`, `name`, `flag`, `desc`, `help`, `best`, `mount`).
2. Añádelo a `GAMES` en `js/app.js`.
3. Añade el archivo a `FILES` en `sw.js` y sube el número de `CACHE`.

`node tests/retos.mjs` comprueba los retos de 1000 días.

## Limitaciones de la beta

- Palabra oculta acepta cualquier combinación de 5 letras, porque no incluye un diccionario completo.
- El progreso se guarda solo en cada dispositivo.
- Los retos se calculan en el navegador, así que las soluciones se pueden ver en el código.
