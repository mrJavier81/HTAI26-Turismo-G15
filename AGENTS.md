# Instrucciones para agentes de IA

Este repo se desarrolla por specs. Cada cambio de código responde a una spec de `specs/`, se hace en la rama de esa spec y entra a `main` por PR. El flujo completo está en [CONTRIBUTING.md](CONTRIBUTING.md).

Es el MVP de un hackathon: la entrega es el lunes 30 de noviembre de 2026. Lo que no esté en una spec no se construye.

## Antes de escribir código

1. **Localiza la spec.** La rama se llama `spec/NNN-slug` y la spec es `specs/NNN-slug.md`. Si estás en `main`, o lo que te piden no está en ninguna spec, no implementes: pregunta qué spec es o propón crear una con `specs/_plantilla.md`.
2. **Lee, por este orden:** la spec, [`specs/FUNDAMENTOS.md`](specs/FUNDAMENTOS.md) y las secciones de [`specs/CONTRATO.md`](specs/CONTRATO.md) que la spec enlaza.
3. **Escribe el plan** en «Plan y tareas» de la spec y enséñaselo a la persona antes de implementar.

## Mientras implementas

- **Solo lo que está en «Entra».** Lo de «No entra» no se hace aunque parezca fácil.
- **Cada criterio de aceptación se comprueba.** La lógica pura, con una prueba automática. Las pantallas, a mano: describe cómo en el PR.
- **No cambies el contrato dentro del PR de una spec.** Ni `specs/CONTRATO.md`, ni `web/src/contrato/`, ni `api/app/contrato.py`. Si hace falta, para y dilo: va en un PR aparte.
- **No toques código de otras specs en curso** sin avisar. `node scripts/tablero.mjs` enseña cuáles hay.
- **Si la spec es ambigua o se queda corta,** dilo y actualiza la spec en la misma rama. No rellenes el hueco en silencio.
- **Términos de dominio en español,** tal como están en el contrato: `zona`, `estancia`, `intervencion`, `aviso`. No los traduzcas.

## Lo que no se negocia

Viene de las bases del reto. Detalle en [`specs/FUNDAMENTOS.md`](specs/FUNDAMENTOS.md#lo-que-no-se-negocia).

- **Accesible: WCAG 2.2, nivel AA.** La lista completa está en [`specs/FUNDAMENTOS.md`](specs/FUNDAMENTOS.md#accesibilidad-wcag-22-nivel-aa). En cada pantalla que escribas:
  - **Perceptible.** Texto alternativo en iconos e imágenes con significado. Estructura con elementos HTML reales. Ningún estado solo con color. Contraste 4,5:1 en texto y 3:1 en controles y foco. Sin scroll horizontal al 200 % de zoom ni a 320 px.
  - **Operable.** Todo se puede hacer con teclado, sin trampas de foco. Foco visible y nunca tapado. Nada exige arrastrar ni gestos. Botones de 44 px o más para el huésped y de 56 px o más para el personal. Título de documento y `<h1>` por pantalla, con el foco en el `<h1>` al cambiar de ruta.
  - **Comprensible.** `lang="es"`. Etiqueta visible en cada campo. Los errores dicen qué ha pasado y cómo arreglarlo, van unidos a su campo con `aria-describedby` y no borran lo escrito. Confirmación antes de lo que no tiene vuelta atrás.
  - **Robusto.** Elementos nativos (`<button>`, `<a>`, `<input>`, `<dialog>`) antes que ARIA. Nunca un `div` o un `span` con `onClick`. Los cambios de estado se anuncian por la región `aria-live` sin mover el foco.
- **Las fotos no salen del dispositivo.** Ningún endpoint acepta imágenes. Al servidor solo sube `objeto → zona → posición`.
- **Sin datos de salud ni de discapacidad,** en ningún campo, texto o nombre de variable. Sin nombre del huésped en las pantallas del personal.
- **Datos ficticios.** Ni datos reales ni claves en el repo.
- **Las frases para el huésped las genera el servidor,** en `api/app/dominio/textos.py`. La web no compone frases.

## Al terminar

1. Repasa los criterios uno a uno. Di cuáles has comprobado y cómo, y cuáles no has podido comprobar (por ejemplo, los que piden un móvil o un lector de pantalla). No des por bueno lo que no has comprobado.
2. Pasa las pruebas, el lint y la build.
3. Pon `estado: hecha` en la spec y marca sus tareas.
4. No hagas merge a `main`: lo hace una persona después de la revisión.

## Git

- Nunca hagas commit en `main`.
- Ramas `spec/NNN-slug`. Commits `tipo(spec-NNN): qué cambia`, con `feat`, `fix`, `test`, `docs` o `chore`.
- Para traer `main` a la rama, `git merge origin/main`. No reescribas el historial de una rama ya subida.

## Comandos

```bash
node scripts/tablero.mjs            # estado de todas las specs
node scripts/tablero.mjs --libres   # las que se pueden coger ahora
```

<!-- SPEC-001 añade aquí los comandos para arrancar, probar y pasar el lint de web/ y api/. -->

## Dónde está cada cosa

| Ruta | Qué hay |
| --- | --- |
| `specs/` | Fundamentos, contrato, plantilla y una spec por archivo |
| `datos/semilla.json` | Los datos ficticios de la demo, compartidos por la web y la API |
| `docs/` | La propuesta completa y la transcripción del reto |
| `web/` | La PWA: React, Vite y TypeScript. La crea SPEC-001 |
| `api/` | La API: FastAPI. La crea SPEC-001 |
