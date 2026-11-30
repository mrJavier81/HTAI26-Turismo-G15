---
id: SPEC-029
titulo: "Cambio de nombre y de logo: de Mi Sitio a MiSiX"
estado: en curso
owner: fabian
prioridad: P1
area: web
estimacion: 3h
depende_de: []
integra_con: [SPEC-016, SPEC-025]
casos_de_uso: []
---

# SPEC-029 · Cambio de nombre y de logo: de Mi Sitio a MiSiX

## Para qué

El producto pasa a llamarse **MiSiX** y estrena logo. Hoy la app, la API y los documentos dicen «Mi Sitio». Si el pitch dice un nombre y la pantalla enseña otro, el jurado y el hotel ven dos productos.

Se ve desde el primer segundo de la demo: el logo en la cabecera de todas las pantallas, el nombre en el título de la pestaña y los dos en el icono al instalar la app. Y se oye: el lector de pantalla dice el nombre al leer el título de cada pantalla y al pasar por el logo. Tiene que sonar «mísix», como una sola palabra.

## Alcance

**Entra**

- **El nombre en la web, donde se ve y se oye:**
  - el título de cada pantalla, «Tu habitación · MiSiX» (`comun/Pantalla.tsx`), y el de la página antes de cargar (`index.html`);
  - el nombre de la app instalada (`name` y `short_name` de `public/manifest.webmanifest`);
  - la frase de la ficha del personal, «Esta habitación no tiene MiSiX.», escrita y anunciada (`personal/VistaFicha.tsx` y `personal/ficha.ts`);
  - las frases de «Privacidad» y de «No encontrada» que nombran la app.
- **El logo en la cabecera** (`comun/Marco.tsx`), en lugar del nombre escrito, con el texto alternativo «MiSiX».
- **El icono de la app,** el de la pestaña y el de la app instalada (`public/icono.svg`): deja de ser un marcador de mapa y pasa a ser la «S» del logo.
- **El nombre en la API:** el título (`app/main.py`, se ve en `/docs`) y la frase del 409 al abrir una intervención en una estancia que no está activa (`rutas/intervenciones.py`).
- **Las pruebas** que esperan el nombre viejo y los comentarios de código que nombran el producto.
- **Los documentos:** `README.md`, `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, `.claude/skills/spec-cerrar/SKILL.md`, `specs/README.md`, `specs/_plantilla.md`, `docs/argumentos-pitch.md`, `docs/accesibilidad.md`, `docs/mentoria-dxc.md` y la propuesta.
- **El archivo de la propuesta** pasa a llamarse `docs/MiSiX - Propuesta.md`, y se corrigen los tres enlaces que apuntan a él: en `README.md`, en `specs/FUNDAMENTOS.md` y en `specs/013-huesped-vincular-privacidad.md`.
- **El texto de pantalla que cita la SPEC-009** (criterio 9), para que la spec diga lo que hace la app.

**No entra**

- **Cambiar los colores de la app** para igualarlos a los del logo. Los de `tokens.css` están auditados (SPEC-015), y el azul del logo no llega a 4,5:1 sobre blanco: no vale para texto ni para botones. El `theme_color` sigue igual.
- **Un lema nuevo.** La descripción del manifest, «Tu habitación, como la dejaste.», se queda.
- **Las claves del almacenamiento del navegador:** `mi-sitio:rol`, `mi-sitio:estancia`, `mi-sitio:alias` y las demás, y la base `mi-sitio` de las miniaturas. Nadie las ve. Cambiarlas desvincula los móviles ya vinculados y pierde el alias y las miniaturas guardadas.
- **Las direcciones de Render,** `misitio-web.onrender.com` y `misitio-api.onrender.com`. Las etiquetas QR impresas llevan la dirección de la web: cambiarla las deja sin valer.
- **El nombre del paquete** (`mi-sitio-web` en `web/package.json`), el del repositorio y la ruta del PDF en `.gitignore`.
- **El comentario del contrato** que nombra el producto. Va en su propio PR: ver [Contrato](#contrato).
- **La memoria y el guion del pitch** (`docs/memoria.md`, `docs/memoria.pdf`, `docs/memoria/bucle.svg`). Son de la SPEC-016, que está en curso: el nombre y el logo los cambia quien la lleva, en su rama.
- **Lo que añaden las specs en curso.** La SPEC-025 nombra el producto en `api/app/rutas/recepcion.py`, en su parte de `web/src/api/mock.ts` y en su spec. Ver [Notas](#notas).
- **Lo que es historia.** `docs/claude_transcipcion_ideas.md` es la transcripción de lo que se dijo y no se reescribe. Tampoco la frase de la propuesta que cita el documento original de Saúl, que se titulaba «Mi Sitio».
- **La palabra «sitio» cuando no es el nombre:** «Todo en su sitio», «En su sitio», «Sin sitio fijo».

## Criterios de aceptación

Los criterios 1, 2, 3, 11 y 12 tienen prueba automática, y el 7 también, en lo que toca al texto alternativo. El 8, el 10 y el 13 son un comando. El resto se mira a mano en la web que Render despliega para el PR.

**El nombre**

1. **Título.** El título del documento de cada pantalla acaba en «· MiSiX»: «Tu habitación · MiSiX». Las pruebas que ya miran el título pasan con el nombre nuevo.
2. **Sin estancia.** Al abrir como personal una habitación sin estancia activa, la pantalla dice «Esta habitación no tiene MiSiX.» y el anuncio, «Habitación 214. Esta habitación no tiene MiSiX.»
3. **API.** `GET /openapi.json` da `info.title` igual a «MiSiX». `POST /estancias/{id}/intervenciones` sobre una estancia que no está activa responde 409 con «Esta estancia no está activa: no hay nada que revisar con MiSiX.»
4. **Privacidad y «No encontrada».** Las dos pantallas nombran la app como «MiSiX».
5. **Instalada.** Al añadir la web a la pantalla de inicio de un móvil, la app se llama «MiSiX».
6. **Cómo suena.** Con VoiceOver en un iPhone y con TalkBack en un Android, los dos en español, el nombre se oye «mísix», de corrido: en el título al entrar en una pantalla, en el logo de la cabecera y en la frase del criterio 2. No vale deletreado, ni partido («mi si equis»), ni con voz inglesa.

**El logo**

7. **Cabecera.** En cualquier pantalla, la cabecera enseña el logo y ya no el nombre escrito. El logo lleva el texto alternativo «MiSiX», y el lector de pantalla dice el nombre una vez, no dos.
8. **No estorba.** A 320 px de ancho y al 200 % de zoom, el logo no provoca scroll horizontal ni tapa «Cambiar de rol». Crece con el tamaño de letra del sistema. `npm run a11y` pasa.
9. **Icono.** El icono de la pestaña y el de la app instalada es la «S» del logo, con sus dos colores.

**Lo que no cambia**

10. **No queda el nombre viejo en la app.** `git grep -n "Mi Sitio" -- web/src web/public web/index.html api/app` solo devuelve la línea de `web/src/contrato/tipos.ts`.
11. **«Sitio» no cambia.** Las pruebas de `api/tests/test_textos.py` pasan sin tocarlas: el huésped sigue oyendo «Todo en su sitio».
12. **Nada se desvincula.** Las claves `mi-sitio:…` no cambian: las pruebas que las usan pasan sin tocarlas.
13. **No queda el nombre viejo en los documentos, ni enlaces rotos.** `git grep -n "Mi Sitio" -- "*.md"` solo devuelve lo que está en «No entra», esta spec y su fila en `specs/README.md`. Los tres enlaces a la propuesta abren el archivo con su nombre nuevo.

## Contrato

No cambia rutas, endpoints ni tipos de [CONTRATO.md](CONTRATO.md).

El nombre sale en un comentario del contrato, en el tipo de la ficha: `estancia_id: string | null; // null = la habitación no tiene Mi Sitio activo`. Está en `specs/CONTRATO.md` y en `web/src/contrato/tipos.ts`; `api/app/contrato.py` no lo lleva. Ese comentario no se toca en el PR de esta spec. Va en un PR aparte, desde una rama `contrato/nombre-misix`, que solo cambia esas dos líneas.

## Notas

**El nombre**

- **El riesgo es cómo lo lee el lector de pantalla.** «MiSiX» lleva mayúsculas en medio de la palabra, y algunos lectores parten o deletrean las palabras así. No se sabe hasta oírlo en los dos móviles. Si no suena «mísix», no se inventa otra forma de escribirlo: se anota en el PR cómo suena en cada lector y se decide con el equipo. El título del documento no admite `aria-label`, así que el arreglo pasa por cómo se escribe el nombre.
- **Dónde se oye.** Lo de la web, en la web que Render despliega para el PR. La frase del 409 no se oye ahí, porque esa web usa la API de `develop`: se comprueba con su prueba.
- **Móviles con la app ya instalada.** Guardan el nombre y el icono viejos. Para la demo, se quita y se vuelve a instalar.
- **Una constante, si se quiere.** Hoy el nombre está escrito a mano en cada archivo. Sacarlo a una constante en la web y a otra en la API deja el próximo cambio en una línea. No es obligatorio.

**El logo**

- **El archivo es `misix-logo.svg`,** el que ha pasado Fabián: las letras en azul (`#2a77dc`) y la parte de abajo de la «S» en amarillo (`#f4bc31`). Se guarda en `web/public/logo.svg`, junto a `icono.svg`. La SPEC-016 lo puede coger de ahí para la memoria y el vídeo.
- **Contraste.** Sobre el gris de la cabecera, el azul da 4,0:1 y el amarillo, 1,6:1. Los logotipos están exentos del contraste (1.4.3) y de la regla de las imágenes de texto (1.4.5), y quien no lo ve tiene el texto alternativo. Por eso mismo, el logo no se pone sobre el azul de los botones y su amarillo no se usa para texto.
- **Tamaño.** El alto del logo va en `rem`, para que crezca con la letra del sistema, y con un ancho máximo del 100 %.
- **El icono sale del logo, sin dibujar nada nuevo.** La parte azul y la parte amarilla de la «S» son trazos sueltos dentro del SVG: se copian a un cuadrado con fondo blanco.
- **En iPhone, mirar si el dibujo del icono sale al instalar.** Es un SVG, como el de antes. Si no sale, se anota en el PR; no se arregla en esta spec.

**El encaje**

- **O entra todo, o nada.** La entrega es el 30 de noviembre. Si no llega a `develop` antes de la release, se queda para después: media app con un nombre y media con otro es peor que el nombre viejo.
- **Specs en curso.** Si una trae un texto o una prueba con «Mi Sitio», quien fusione después trae `develop` y lo pone al día. Hoy se sabe de la SPEC-025 (`rutas/recepcion.py`, `api/mock.ts` y su spec) y de la SPEC-016 (la memoria). Hay que avisar en el grupo al coger esta spec.
- **Las pantallas nuevas no hacen nada.** El título sale de `Pantalla` y la cabecera de `Marco`: quien los use hereda el nombre y el logo.

## Plan y tareas

Lo rellena quien coge la spec, antes de escribir código.

- [ ] …
