---
id: SPEC-029
titulo: "Cambio de nombre: de Mi Sitio a MiSiX"
estado: en curso
owner: fabian
prioridad: P1
area: web
estimacion: 2h
depende_de: []
integra_con: [SPEC-016, SPEC-025]
casos_de_uso: []
---

# SPEC-029 · Cambio de nombre: de Mi Sitio a MiSiX

## Para qué

El producto pasa a llamarse **MiSiX**. Hoy la app, la API y los documentos dicen «Mi Sitio». Si el pitch dice un nombre y la pantalla enseña otro, el jurado y el hotel ven dos productos.

Es solo el nombre: donde ponía «Mi Sitio», ahora pone «MiSiX». El aspecto de la app no cambia. Se ve desde el primer segundo de la demo, en la cabecera de todas las pantallas y en el título de la pestaña. Y se oye: el lector de pantalla dice el nombre al leer el título de cada pantalla. Tiene que sonar «mísix», como una sola palabra.

## Alcance

**Entra**

- **El nombre en la web, donde se ve y se oye:**
  - la cabecera (`comun/Marco.tsx`);
  - el título de cada pantalla, «Tu habitación · MiSiX» (`comun/Pantalla.tsx`), y el de la página antes de cargar (`index.html`);
  - el nombre de la app instalada (`name` y `short_name` de `public/manifest.webmanifest`) y el texto alternativo del icono (`public/icono.svg`);
  - la frase de la ficha del personal, «Esta habitación no tiene MiSiX.», escrita y anunciada (`personal/VistaFicha.tsx` y `personal/ficha.ts`);
  - las frases de «Privacidad» y de «No encontrada» que nombran la app.
- **El nombre en la API:** el título (`app/main.py`, se ve en `/docs`) y la frase del 409 al abrir una intervención en una estancia que no está activa (`rutas/intervenciones.py`).
- **Las pruebas** que esperan el nombre viejo y los comentarios de código que nombran el producto.
- **Los documentos:** `README.md`, `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, `.claude/skills/spec-cerrar/SKILL.md`, `specs/README.md`, `specs/_plantilla.md`, `docs/argumentos-pitch.md`, `docs/accesibilidad.md`, `docs/mentoria-dxc.md` y la propuesta.
- **El archivo de la propuesta** pasa a llamarse `docs/MiSiX - Propuesta.md`, y se corrigen los tres enlaces que apuntan a él: en `README.md`, en `specs/FUNDAMENTOS.md` y en `specs/013-huesped-vincular-privacidad.md`.
- **El texto de pantalla que cita la SPEC-009** (criterio 9), para que la spec diga lo que hace la app.
- **El logo, guardado en el repo:** `docs/misix-logo.svg`, para la memoria y la presentación. La app no lo usa.

**No entra**

- **El aspecto de la app.** El icono, los colores y la cabecera se quedan como están. El logo nuevo no se pone en ninguna pantalla.
- **Un lema nuevo.** La descripción del manifest, «Tu habitación, como la dejaste.», se queda.
- **Las claves del almacenamiento del navegador:** `mi-sitio:rol`, `mi-sitio:estancia`, `mi-sitio:alias` y las demás, y la base `mi-sitio` de las miniaturas. Nadie las ve. Cambiarlas desvincula los móviles ya vinculados y pierde el alias y las miniaturas guardadas.
- **Las direcciones de Render,** `misitio-web.onrender.com` y `misitio-api.onrender.com`. Las etiquetas QR impresas llevan la dirección de la web: cambiarla las deja sin valer.
- **El nombre del paquete** (`mi-sitio-web` en `web/package.json`), el del repositorio y la ruta del PDF en `.gitignore`.
- **El comentario del contrato** que nombra el producto. Va en su propio PR: ver [Contrato](#contrato).
- **La memoria y el guion del pitch** (`docs/memoria.md`, `docs/memoria.pdf`, `docs/memoria/bucle.svg`). Son de la SPEC-016, que está en curso: el nombre lo cambia y el logo lo pone quien la lleva, en su rama.
- **Lo que añaden las specs en curso.** La SPEC-025 nombra el producto en `api/app/rutas/recepcion.py`, en su parte de `web/src/api/mock.ts` y en su spec. La SPEC-023, que ya está en `develop` pero sigue en curso, lo nombra en una frase de su spec. Ver [Notas](#notas).
- **Lo que es historia.** `docs/claude_transcipcion_ideas.md` es la transcripción de lo que se dijo y no se reescribe. Tampoco la frase de la propuesta que cita el documento original de Saúl, que se titulaba «Mi Sitio».
- **La palabra «sitio» cuando no es el nombre:** «Todo en su sitio», «En su sitio», «Sin sitio fijo».

## Criterios de aceptación

Los criterios 1, 2, 3, 4, 10 y 11 tienen prueba automática. El 8, el 9, el 12 y el 13 son un comando. El 5, el 6 y el 7 se miran a mano en la web que Render despliega para el PR.

**El nombre**

1. **Cabecera.** En cualquier pantalla, la cabecera dice «MiSiX».
2. **Título.** El título del documento de cada pantalla acaba en «· MiSiX»: «Tu habitación · MiSiX». Las pruebas que ya miran el título pasan con el nombre nuevo.
3. **Sin estancia.** Al abrir como personal una habitación sin estancia activa, la pantalla dice «Esta habitación no tiene MiSiX.» y el anuncio, «Habitación 214. Esta habitación no tiene MiSiX.»
4. **API.** `GET /openapi.json` da `info.title` igual a «MiSiX». `POST /estancias/{id}/intervenciones` sobre una estancia que no está activa responde 409 con «Esta estancia no está activa: no hay nada que revisar con MiSiX.»
5. **Privacidad y «No encontrada».** Las dos pantallas nombran la app como «MiSiX».
6. **Instalada.** Al añadir la web a la pantalla de inicio de un móvil, la app se llama «MiSiX».
7. **Cómo suena.** Con VoiceOver en un iPhone y con TalkBack en un Android, los dos en español, el nombre se oye «mísix», de corrido: en el título al entrar en una pantalla, en la cabecera y en la frase del criterio 3. No vale deletreado, ni partido («mi si equis»), ni con voz inglesa.

**Lo que no cambia**

8. **El aspecto.** `git diff origin/develop... -- web/public ":(glob)web/src/**/*.css"` solo enseña cuatro líneas cambiadas: el `name` y el `short_name` del manifest, el texto alternativo de `icono.svg` y un comentario de `tokens.css`. Ni un color, ni un tamaño, ni un trazo.
9. **No queda el nombre viejo en la app.** `git grep -n "Mi Sitio" -- web/src web/public web/index.html api/app` solo devuelve la línea de `web/src/contrato/tipos.ts`.
10. **«Sitio» no cambia.** Las pruebas de `api/tests/test_textos.py` pasan sin tocarlas: el huésped sigue oyendo «Todo en su sitio».
11. **Nada se desvincula.** Las claves `mi-sitio:…` no cambian: las pruebas que las usan pasan sin tocarlas.
12. **No queda el nombre viejo en los documentos, ni enlaces rotos.** `git grep -n "Mi Sitio" -- "*.md"` solo devuelve lo que está en «No entra», esta spec y su fila en `specs/README.md`. Los tres enlaces a la propuesta abren el archivo con su nombre nuevo.

**El logo**

13. **Guardado y sin usar.** `docs/misix-logo.svg` está en el repo, y `git grep -n "misix-logo" -- web api` no devuelve nada.

## Contrato

No cambia rutas, endpoints ni tipos de [CONTRATO.md](CONTRATO.md).

El nombre sale en un comentario del contrato, en el tipo de la ficha: `estancia_id: string | null; // null = la habitación no tiene Mi Sitio activo`. Está en `specs/CONTRATO.md` y en `web/src/contrato/tipos.ts`; `api/app/contrato.py` no lo lleva. Ese comentario no se toca en el PR de esta spec. Va en un PR aparte, desde una rama `contrato/nombre-misix`, que solo cambia esas dos líneas.

## Notas

- **El riesgo es cómo lo lee el lector de pantalla.** «MiSiX» lleva mayúsculas en medio de la palabra, y algunos lectores parten o deletrean las palabras así. No se sabe hasta oírlo en los dos móviles. Si no suena «mísix», no se inventa otra forma de escribirlo: se anota en el PR cómo suena en cada lector y se decide con el equipo. El título del documento no admite `aria-label`, así que el arreglo pasa por cómo se escribe el nombre.
- **Dónde se oye.** Lo de la web, en la web que Render despliega para el PR. La frase del 409 no se oye ahí, porque esa web usa la API de `develop`: se comprueba con su prueba.
- **Móviles con la app ya instalada.** Guardan el nombre viejo. Para la demo, se quita y se vuelve a instalar.
- **El logo.** Es el que ha pasado Fabián: las letras en azul y la parte de abajo de la «S» en amarillo. Está en `docs/` y no en `web/` a propósito, para que nadie lo ponga en la app sin una spec. La SPEC-016 lo coge de ahí para la memoria y la presentación.
- **O entra todo, o nada.** La entrega es el 30 de noviembre. Si no llega a `develop` antes de la release, se queda para después: media app con un nombre y media con otro es peor que el nombre viejo.
- **Specs en curso.** Si una trae un texto o una prueba con «Mi Sitio», quien fusione después trae `develop` y lo pone al día. Hoy se sabe de la SPEC-025 (`rutas/recepcion.py`, `api/mock.ts` y su spec), de la SPEC-016 (la memoria) y de la SPEC-023 (una frase de su spec). Hay que avisar en el grupo al coger esta spec.
- **Privacidad cambió mientras se hacía esta spec.** La SPEC-023 entró en `develop` y quitó la frase «Para usar Mi Sitio tienes que aceptar». El nombre sale ahora en el título de su sección, «Usar MiSiX durante la estancia». Fue uno de los dos conflictos al traer `develop`; el otro, una línea de la propuesta.
- **Las pantallas nuevas no hacen nada.** El título sale de `Pantalla` y la cabecera de `Marco`: quien los use hereda el nombre nuevo.

## Plan y tareas

- [x] **1. El logo.** Guardar `misix-logo.svg` en `docs/`. Criterio 13.
- [x] **2. El nombre en la web.** `Marco.tsx`, `Pantalla.tsx`, `index.html`, el manifest, el texto alternativo de `icono.svg`, `ficha.ts`, `VistaFicha.tsx`, `Privacidad.tsx`, `NoEncontrada.tsx` y el comentario de `tokens.css`. Poner al día las pruebas que esperan el nombre viejo, y una prueba nueva de la cabecera en `Marco.test.tsx`. Criterios 1, 2, 3, 5 y 6.
- [x] **3. El nombre en la API.** `main.py`, la frase del 409 en `rutas/intervenciones.py` y el comentario de `dominio/ficha.py`. Una prueba para el título de `/openapi.json` (`test_salud.py`) y otra para la frase del 409 (`test_intervenciones.py`). Criterio 4.
- [x] **4. Los documentos.** `git mv` de la propuesta y sus tres enlaces. El nombre en los documentos de «Entra» y en el criterio 9 de la SPEC-009. Criterio 12.
- [x] **5. Comprobar.** Los comandos de los criterios 8, 9, 12 y 13. `npm test`, `npm run lint`, `npm run build`, `npm run a11y`, `pytest` y `ruff check .`, con `develop` dentro. Criterios 8 a 13.
- [x] **6. Verlo en un navegador.** En Edge, sobre la web construida: la cabecera y el título dicen «MiSiX», «No encontrada» dice «Esta dirección no existe en MiSiX.» y Privacidad, antes de aceptar, «Usar MiSiX durante la estancia» (a 320 px, en la captura de `npm run a11y`). Criterios 1, 2 y 5.
- [ ] **6b. A mano, en la web que Render despliega para el PR.** Instalar la app en un móvil (criterio 6). Con VoiceOver y con TalkBack, cómo suena el nombre en el título, en la cabecera y en la ficha sin estancia (criterio 7). **Sin hacer: piden un móvil.** Mientras falten, la spec sigue en curso.
- [ ] **7. Avisar y cerrar.** Decir en el grupo que cambia el nombre y dónde está el logo, por la SPEC-016 y la SPEC-025. Abrir el PR aparte del comentario del contrato, desde `contrato/nombre-misix`.
