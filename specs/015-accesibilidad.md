---
id: SPEC-015
titulo: "Auditoría de accesibilidad: WCAG 2.2 AA"
estado: en curso
owner: fabian
prioridad: P0
area: web
estimacion: 4h
depende_de: [SPEC-012, SPEC-013, SPEC-014]
integra_con: []
casos_de_uso: []
---

# SPEC-015 · Auditoría de accesibilidad: WCAG 2.2 AA

## Para qué

La accesibilidad es la primera condición imprescindible del reto, y el jurado puede pedir que usemos la app con la pantalla tapada. Cada spec cuida lo suyo, pero hasta que alguien no recorre la app entera con teclado y con lector de pantalla no se sabe si cumple.

Esta spec es esa revisión, contra [WCAG 2.2 nivel AA](FUNDAMENTOS.md#accesibilidad-wcag-22-nivel-aa), los arreglos que salgan y la prueba escrita de que se ha hecho. Sin ella no podemos decir en el pitch que la app cumple la norma.

## Alcance

**Entra**

- Recorrer todas las pantallas P0 de cuatro maneras:
  - con VoiceOver en un iPhone;
  - con TalkBack en un Android;
  - solo con teclado en un navegador de escritorio;
  - como Andrés: zoom al 200 %, texto grande del sistema y alto contraste.
- Pasar una auditoría automática (axe o Lighthouse) a cada pantalla.
- Revisar los criterios A y AA de WCAG 2.2 uno a uno, agrupados por principio.
- Arreglar lo que falle. Lo que no dé tiempo, apuntado con su criterio.
- `docs/accesibilidad.md`: qué se ha probado, con qué, el resultado por criterio y lo pendiente.

**No entra**

- Pantallas de P1 y P2: se añaden a la tabla cuando existan.
- Pruebas con usuarios (si se consigue una persona ciega para el ensayo, va en SPEC-016).
- Los criterios de nivel AAA.

## Criterios de aceptación

**Recorridos**

1. **Huésped, con la pantalla tapada.** Vincular, aceptar la privacidad, llegar al inicio, escanear la puerta y oír el aviso se completa sin mirar, con VoiceOver y con TalkBack.
2. **Personal, con lector de pantalla.** Abrir la ficha, hacer las dos capturas y cerrar se completa con TalkBack, usando la entrada manual donde haga falta.
3. **Solo con teclado.** Los dos recorridos anteriores se completan en un navegador de escritorio sin ratón, con la entrada manual en lugar de la cámara. El foco no se queda atrapado en ningún sitio.

**Perceptible**

4. **Texto alternativo.** Todos los iconos e imágenes con significado tienen texto; los decorativos no los lee el lector de pantalla.
5. **Contraste y color.** Texto con contraste 4,5:1 o más; iconos, bordes de controles e indicador de foco, 3:1 o más. Ningún estado se distingue solo por el color.
6. **Zoom y orientación.** Al 200 % y a 320 px de ancho, sin scroll horizontal ni texto cortado. La app respeta el tamaño de letra del sistema y funciona en vertical y en horizontal.

**Operable**

7. **Foco.** Visible en todos los controles, en el orden de la pantalla y nunca tapado. Al cambiar de ruta va al título; al cerrar un diálogo vuelve a donde estaba.
8. **Sin gestos.** Ninguna acción exige arrastrar, pellizcar o mover el móvil.
9. **Tamaño de los botones.** 44 px o más en las pantallas del huésped y 56 px o más en las del personal.
10. **Títulos.** Cada pantalla tiene un título de documento distinto y un `<h1>`.

**Comprensible**

11. **Errores.** Cada error de formulario dice qué ha pasado y cómo arreglarlo, está unido a su campo, se anuncia y no borra lo escrito.
12. **Coherente.** Privacidad y ayuda están en el mismo sitio en todas las pantallas del huésped; lo mismo se llama igual en toda la app.
13. **Código de estancia.** Se puede pegar y autocompletar, y no se vuelve a pedir una vez introducido.

**Robusto**

14. **Nombres y roles.** Todos los controles tienen nombre accesible. No hay ningún `div` o `span` que haga de botón.
15. **Cambios anunciados.** Lo que cambia sin que el usuario lo pida (un aviso, el estado de un ítem, un error) se anuncia sin mover el foco.
16. **Auditoría automática.** axe o Lighthouse no dan ningún error grave en ninguna pantalla P0, y el HTML no tiene ids duplicados.

**Por escrito**

17. **Informe.** `docs/accesibilidad.md` tiene:
    - una tabla de pantalla por forma de uso (VoiceOver, TalkBack, teclado, baja visión) con el resultado de cada cruce;
    - una tabla con cada criterio A y AA de WCAG 2.2 y su resultado: cumple, no aplica o pendiente;
    - la lista de lo pendiente, con el criterio que incumple.
18. **Lo que se puede decir.** El informe acaba con la frase exacta que se puede usar en el pitch: «cumple WCAG 2.2 AA» si no queda nada pendiente, o «revisado contra WCAG 2.2 AA, con estos pendientes» si queda algo.

## Contrato

No cambia el contrato. Puede tocar cualquier pantalla: avisa al owner si su spec sigue abierta.

## Notas

- Se puede empezar antes de que todo esté mergeado e ir pantalla a pantalla; por eso depende solo de las últimas.
- La lista oficial de criterios está en la [referencia rápida de WCAG 2.2](https://www.w3.org/WAI/WCAG22/quickref/); en su panel de filtros se dejan solo los niveles A y AA. Muchos no aplican aquí (no hay vídeo, ni audio grabado, ni límites de tiempo): se marcan «no aplica» y se sigue.
- Los seis criterios A y AA nuevos de la versión 2.2 son los que menos se conocen: foco no tapado (2.4.11), alternativas al arrastre (2.5.7), tamaño mínimo del objetivo (2.5.8), ayuda coherente (3.2.6), entrada redundante (3.3.7) y autenticación accesible (3.3.8).
- Los fallos más habituales: botones solo con icono y sin nombre, regiones `aria-live` que no anuncian, foco perdido tras navegar, y diálogos de los que no se puede salir con teclado.
- Las herramientas automáticas encuentran solo una parte de los fallos. Un informe limpio de axe no es cumplir la norma.
- `docs/accesibilidad.md` sirve también para el pitch: es la prueba de que se ha comprobado.

## Plan y tareas

Las pantallas P0 que se auditan son once: la portada (`/`), `/huesped/vincular`, `/huesped/privacidad`, `/huesped`, `/personal`, la ficha (`/personal/habitacion/214`), la captura de entrada, la captura de salida, el cierre, la entrada desde un QR (`/q/…`) y «No encontrada». Con ellas van las piezas que comparten: el marco, el lector de QR con su entrada manual y la voz.

- [ ] **Informe, en vacío** (`docs/accesibilidad.md`): las once pantallas, la tabla de pantalla por forma de uso y la tabla con los 55 criterios A y AA de WCAG 2.2 (31 de nivel A y 24 de nivel AA), agrupados por principio. Se rellena a medida que se comprueba. Criterio 17.
- [ ] **Auditoría automática que se pueda repetir** (`web/scripts/auditar-a11y.mjs`, con `npm run a11y`): axe en un navegador de verdad, sobre la build con `VITE_API_MOCK=1`. Recorre los dos flujos solo con teclado y con la entrada manual, y en cada pantalla, a 1280 px y a 320 px, comprueba: las reglas A y AA de axe, los ids duplicados, el scroll horizontal, el tamaño de los botones (44 px o 56 px), que el título del documento es distinto, que hay un `<h1>` y que recibe el foco al cambiar de ruta. Criterios 3, 5, 6, 9, 10, 14 y 16, y parte del 7.
- [ ] **Lo que axe no ve, leyendo el código** pantalla a pantalla: texto alternativo e iconos decorativos (4); ningún estado solo con color (5); orientación y tamaño de letra del sistema (6); diálogos, vuelta del foco y foco tapado (7); gestos (8); errores de formulario (11); «Privacidad» y la ayuda en el mismo sitio, y los mismos nombres en toda la app (12); el código de estancia se pega, se autocompleta y no se vuelve a pedir (13); ningún `div` o `span` con `onClick` (14); lo que cambia solo pasa por la región `aria-live` (15).
- [ ] **Arreglos**: un commit por fallo, con su criterio en el mensaje. Lo que no dé tiempo, a la lista de pendientes del informe con el criterio que incumple.
- [ ] **Guion de los recorridos a mano** (en `docs/accesibilidad.md`): los pasos numerados de los dos flujos para VoiceOver, TalkBack, teclado y baja visión (200 %, texto grande del sistema y alto contraste), con una casilla de resultado por pantalla. Los hace una persona, en Render y con los móviles. Criterios 1, 2, 3 y 6. Incluye lo que la SPEC-014 tiene pendiente de comprobar a mano.
- [ ] **Informe, cerrado**: el resultado de cada cruce y de cada criterio (cumple, no aplica o pendiente), la lista de pendientes y la frase exacta para el pitch. Criterios 17 y 18.
- [ ] **Comprobar**: pruebas, lint y build de la web; `pytest` y `ruff check .` de la API.

**Decisiones del plan:**

- **axe en un navegador, no en jsdom.** jsdom no calcula ni el contraste ni los tamaños. El guion usa `playwright-core` y `@axe-core/playwright` (dos dependencias de desarrollo nuevas) con el Edge o el Chrome ya instalado, sin descargar otro navegador. Lighthouse, a mano en las DevTools, queda como segunda opinión.
- **Los recorridos con lector de pantalla no los puede hacer el agente.** VoiceOver y TalkBack piden un iPhone y un Android. Mientras no se hagan, los criterios 1 y 2 quedan «pendiente» y la frase del pitch es «revisado contra WCAG 2.2 AA, con estos pendientes».
- **Quedan fuera** las pantallas de P1 y P2 que hoy solo enseñan «pendiente» (`/huesped/objetos`, `/recorrido`, `/perfil`, `/checkout` y `/gestion`) y los bancos de pruebas de `/dev/…`, que son herramientas del equipo y no pantallas de la demo.
- **La SPEC-008 sigue abierta** (Jossanbro). Antes de tocar `web/src/qr/` se le avisa; lo que salga ahí se le pasa o se arregla de acuerdo con él.
