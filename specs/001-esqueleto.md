---
id: SPEC-001
titulo: Esqueleto del repo
estado: hecha
owner: fabian
prioridad: P0
area: infra
estimacion: 2h
depende_de: []
integra_con: []
casos_de_uso: []
---

# SPEC-001 · Esqueleto del repo

## Para qué

Que los cuatro podamos trabajar en paralelo desde el primer commit. Una web y una API que arrancan, con los tipos del contrato y un mock cargado con la semilla, para que nadie tenga que esperar a que otro termine su parte.

Es la única spec que bloquea a todas las demás: se coge la primera y se mergea rápido.

## Alcance

**Entra**

- `web/`: Vite + React + TypeScript con `react-router`. Todas las rutas del [contrato, §5](CONTRATO.md#5-rutas-de-la-web) como pantallas vacías con su `<h1>`.
- `web/src/contrato/tipos.ts` con los tipos del [contrato, §2](CONTRATO.md#2-tipos), más las formas de §6 que usa el cliente (`Estado`, `Ficha` y los cuerpos de las peticiones).
- `web/src/api/`: un cliente con dos implementaciones tras la misma interfaz. La real hace `fetch` a `VITE_API_URL`; el mock responde en memoria con `datos/semilla.json` cuando `VITE_API_MOCK=1`.
- Selector de rol en `/`: guarda el rol en el dispositivo y el cliente lo manda en `X-Rol`.
- Base accesible, para que las demás specs partan de [WCAG 2.2 AA](FUNDAMENTOS.md#accesibilidad-wcag-22-nivel-aa) sin tener que montarlo cada una:
  - `lang="es"`, `<main>` y un título de documento distinto por ruta.
  - Foco al `<h1>` al cambiar de ruta.
  - Una región `aria-live` global.
  - `tokens.css` con colores de contraste AA, un indicador de foco visible para todos los controles y los tamaños de botón del huésped (44 px) y del personal (56 px).
  - El lint de accesibilidad `eslint-plugin-jsx-a11y` dentro de ESLint.
- Manifest de PWA mínimo (nombre, icono, `display: standalone`).
- `api/`: FastAPI con `GET /salud`, CORS abierto, `api/app/contrato.py` con los modelos Pydantic del contrato y la carga de `datos/semilla.json` al arrancar.
- Vitest y pytest con una prueba de ejemplo cada uno. ESLint, Prettier y Ruff con la configuración por defecto.
- `.env.example` en `web/` y en `api/`.
- Comandos reales en el `README.md` y en `AGENTS.md`.

**No entra**

- Pantallas con contenido ni endpoints de negocio.
- Despliegue y HTTPS (SPEC-002).
- Integración continua.

## Criterios de aceptación

1. **Arranca en cinco minutos.** Con el repo recién clonado y siguiendo el README, la web y la API están en marcha en menos de cinco minutos.
2. **Salud.** `GET /salud` devuelve 200 y `{ "estado": "ok" }`.
3. **Rutas.** Cada ruta del contrato §5 abre una pantalla con su `<h1>` y su título de documento. Al navegar, el foco queda en el `<h1>`.
4. **Teclado.** El selector de rol y la navegación entre rutas se usan solo con teclado, y el foco se ve en todo momento.
5. **Mock.** Con `VITE_API_MOCK=1` y la API parada, el cliente devuelve la habitación 214 de la semilla, vincula con el código `214001` y devuelve la ficha y el estado.
6. **Rol.** El rol elegido se conserva al recargar y viaja en `X-Rol` en cada petición.
7. **Mismos nombres.** Los tipos de TypeScript y los modelos Pydantic cubren el contrato §2 con los mismos nombres de campo.
8. **Comprobaciones.** `npm run build`, `npm test`, `npm run lint`, `pytest` y `ruff check` terminan sin errores. El lint incluye las reglas de accesibilidad.
9. **Documentado.** `README.md` y `AGENTS.md` tienen los comandos reales para arrancar, probar y pasar el lint.

## Contrato

Expone, para el resto de specs:

- `web/src/contrato/tipos.ts` y `api/app/contrato.py`.
- `web/src/api/`: un método por endpoint del contrato §6. El mock cubre habitación, vincular, ficha y estado; cada spec de web le añade las respuestas fijas que necesite, sin lógica.
- La función que anuncia en la región `aria-live` global (la usará SPEC-014 para la voz).

## Notas

- Vite no deja importar fuera de `web/` por defecto: hay que añadir la raíz del repo a `server.fs.allow`, o copiar la semilla en un paso previo.
- La semilla trae campos que la API no devuelve tal cual: el `codigo` de la estancia es secreto y el `perfil` tiene su propio endpoint.
- Sin librería de componentes: los botones son `<button>` y se les da estilo en `tokens.css`.
- **Ids de los objetos.** La semilla no da id a los objetos del hotel. El mock usa `obj-mando`, `obj-telefono` y `obj-vaso`; la API (SPEC-003) debería usar los mismos.
- **`resumen_voz` en el mock.** Es una frase fija del mock, como cualquier otra respuesta fija. La web no la compone.
- **Una pantalla por archivo.** Cada ruta tiene su componente en su carpeta (`huesped/`, `personal/`, `gestion/`, `qr/`, `dev/`), para que cada spec toque solo el suyo y nadie choque en el router.
- **ESLint 9, no 10.** `eslint-plugin-jsx-a11y` todavía no admite ESLint 10. Cuando lo admita, se puede subir.
- **Prettier con `endOfLine: "auto"`.** Es lo único que cambia de la configuración por defecto. Con `* text=auto` y Git en Windows, los archivos salen con CRLF y Prettier por defecto exige LF: el lint fallaría en cada clon de Windows.
- **`httpx2` en las pruebas de la API.** Starlette ya no quiere `httpx` para `TestClient` y avisa de que se use `httpx2`.
- **Los dos lados del contrato se comprueban solos.** `api/tests/test_contrato.py` lee `tipos.ts` y lo compara con `contrato.py`: mismos tipos y mismos campos. Por eso `tipos.ts` lleva un campo por línea y los objetos anidados tienen su propia interfaz (`Consentimiento`, `Preferencias`, `Ubicacion`, `Insignias`…).
- **El cliente guarda el código de estancia** al vincular, para mandarlo en `X-Codigo-Estancia`. El id de la estancia lo guarda quien lo necesite (SPEC-013).
- **El icono de la PWA es un SVG.** Basta para el manifest mínimo; los PNG para instalar en todos los móviles irían con SPEC-002 si hacen falta.

## Plan y tareas

- [x] 1. API: FastAPI con `GET /salud`, CORS abierto, `app/contrato.py` (§2 y formas de §6) y `app/semilla.py`, que carga y valida la semilla al arrancar. `requirements.txt` y `requirements-dev.txt`. Pruebas de `/salud` y de la semilla.
- [x] 2. Web: Vite + React + TypeScript con `react-router`. ESLint con `jsx-a11y`, Prettier y Vitest.
- [x] 3. `web/src/contrato/tipos.ts`, con los mismos nombres de campo que `contrato.py`.
- [x] 4. Base accesible: `lang="es"`, cabecera, `<main>`, región `aria-live` global con `anunciar()` en `src/voz/`, componente `Pantalla` (título, `<h1>` y foco al cambiar de ruta) y `tokens.css`.
- [x] 5. Todas las rutas del contrato §5 como pantallas vacías, una por archivo. Página de «no encontrada».
- [x] 6. Selector de rol en `/`: cuatro botones, rol guardado en el dispositivo y paso al inicio de ese rol.
- [x] 7. Cliente de la API: interfaz con un método por endpoint de §6, implementación real con `X-Rol` y `X-Codigo-Estancia`, y mock con habitación, vincular, ficha y estado. Pruebas de los criterios 5 y 6.
- [x] 8. Manifest de PWA con icono SVG.
- [x] 9. `.env.example` en `web/` y `api/`; comandos reales en `README.md` y `AGENTS.md`.
- [x] 10. Build, pruebas, lint, pytest y ruff; recorrido con teclado; arranque desde un clon limpio.
