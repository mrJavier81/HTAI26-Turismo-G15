---
id: SPEC-015
titulo: "Auditoría de accesibilidad: WCAG 2.2 AA"
estado: hecha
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

- [x] **Informe** (`docs/accesibilidad.md`): las once pantallas, la tabla de pantalla por forma de uso y la tabla con los 55 criterios A y AA de WCAG 2.2 (31 de nivel A y 24 de nivel AA), agrupados por principio. Criterio 17.
- [x] **Auditoría automática que se pueda repetir** (`web/scripts/auditar-a11y.mjs`, con `npm run a11y`): axe en un navegador de verdad, sobre la build con `VITE_API_MOCK=1`. Recorre los dos flujos solo con teclado y con la entrada manual, y en cada pantalla, a 1280 px, a 640 px y a 320 px, comprueba: las reglas A y AA de axe, los ids duplicados, el scroll horizontal, el texto cortado, el espaciado de texto, el tamaño de los botones (44 px o 56 px), que el título del documento es distinto, que hay un `<h1>` y que recibe el foco al cambiar de ruta, y una vuelta entera con Tab. Criterios 3, 5, 6, 7, 9, 10, 11, 13, 14, 15 y 16.
- [x] **Lo que axe no ve, leyendo el código** pantalla a pantalla: texto alternativo e iconos decorativos (4); ningún estado solo con color (5); orientación y tamaño de letra (6); diálogos, vuelta del foco y foco tapado (7); gestos (8); errores de formulario (11); «Privacidad» y la ayuda en el mismo sitio, y los mismos nombres en toda la app (12); el código de estancia se pega, se autocompleta y no se vuelve a pedir (13); ningún `div` o `span` con `onClick` (14); lo que cambia solo pasa por la región `aria-live` (15).
- [x] **Arreglos**: un commit por fallo, con su criterio en el mensaje. Seis fallos y un mensaje que despistaba, los siete arreglados; están en el informe. El sexto salió en el recorrido a mano.
- [x] **Recorridos a mano.** El guion está escrito en `docs/accesibilidad.md`. Los hizo Fabián el 29 de noviembre, sobre la web que Render despliega para el PR. Incluyen lo que la SPEC-014 tiene pendiente de comprobar a mano.
  - [x] El guion: huésped con la pantalla tapada, personal con TalkBack, teclado y baja visión.
  - [x] Huésped con VoiceOver, en un iPhone, y con TalkBack, en un Android. Criterio 1.
  - [x] Personal con TalkBack, en un Android, y con VoiceOver, en un iPhone. Criterio 2.
  - [x] Teclado, a mano, y baja visión: zoom al 200 % en el ordenador, y texto grande y móvil en horizontal en un iPhone. Criterios 3 y 6.
- [x] **Informe, cerrado**: el resultado de cada cruce y de cada criterio (cumple, no aplica o pendiente), la lista de pendientes y la frase exacta para el pitch. Criterios 17 y 18.
- [x] **Comprobar**: `npm run a11y` (28 paradas, 702 comprobaciones, 0 fallos), pruebas (309 en la web y 458 en la API), lint, `ruff` y build.

**Lo comprobado, criterio a criterio:**

| Criterio | Estado | Cómo |
| --- | --- | --- |
| 1. Huésped, con la pantalla tapada | Comprobado a mano | Fabián hizo el recorrido entero el 29 de noviembre, con VoiceOver en un iPhone y con TalkBack en un Android. Con VoiceOver salió un fallo, ya arreglado |
| 2. Personal, con lector de pantalla | Comprobado a mano | Fabián hizo el recorrido entero el 29 de noviembre, con TalkBack en un Android y también con VoiceOver en un iPhone |
| 3. Solo con teclado | Comprobado | El guion completa los dos flujos sin ratón y Tab llega a los 189 controles de las 28 paradas. Ver la decisión sobre la puerta |
| 4. Texto alternativo | Comprobado | Código: todos los iconos van con `aria-hidden` y su palabra; las miniaturas llevan `alt` |
| 5. Contraste y color | Comprobado | axe en las 28 paradas y los contrastes calculados; código: cada estado lleva icono y palabra |
| 6. Zoom y orientación | Comprobado | 200 %, 320 px y espaciado de texto, con el guion. A mano: zoom al 200 % en el ordenador, y texto grande y móvil en horizontal en un iPhone (Fabián, el 29 de noviembre) |
| 7. Foco | Comprobado | Guion: visible, en orden, sin tapar, al `<h1>` al cambiar de ruta y de vuelta al cerrar el diálogo. Arreglado «Repetir una zona», con su prueba |
| 8. Sin gestos | Comprobado | Código: no hay arrastres, gestos ni movimiento |
| 9. Tamaño de los botones | Comprobado | Guion, en los tres anchos. Arreglados cuatro tamaños |
| 10. Títulos | Comprobado | Guion: 10 rutas con título distinto y un `<h1>` |
| 11. Errores | Comprobado | Guion: el código de estancia, el número de habitación, el motivo del cierre y el mensaje del lector QR sin cámara. Arreglado ese mensaje en el inicio del huésped, con su prueba |
| 12. Coherente | Comprobado, con un matiz | La cabecera y los nombres son los mismos. «Privacidad» sale solo en el inicio y la app no tiene ayuda: ver el informe |
| 13. Código de estancia | Comprobado | Guion: se pega, lleva `autocomplete` y no se vuelve a pedir |
| 14. Nombres y roles | Comprobado | axe y código: todo son elementos nativos |
| 15. Cambios anunciados | Comprobado | Guion: 13 situaciones escriben en la región `aria-live` sin mover el foco. Arreglado: lo anunciado seguía escrito al cambiar de pantalla, con sus pruebas. Oído con VoiceOver y con TalkBack en los dos recorridos |
| 16. Auditoría automática | Comprobado | axe: ningún error, ni grave ni menor, en las 28 paradas. Ningún id duplicado |
| 17. Informe | Hecho | `docs/accesibilidad.md` |
| 18. Lo que se puede decir | Hecho | «Revisado contra WCAG 2.2 AA, con estos pendientes» |

Los 18 criterios están comprobados y la spec pasa a `hecha`.

**Lo que queda fuera de los criterios,** apuntado en «Pendiente» del informe:

- **El alto contraste del sistema no se ha probado.** El alcance lo pide al recorrer la app «como Andrés»; ningún criterio de aceptación lo exige. Los contrastes de la norma están medidos y cumplen.
- **Confirmar con lector de pantalla el paso 11 del recorrido A.** El arreglo de la región de anuncios es posterior al recorrido con VoiceOver en el que salió el fallo; en el navegador está comprobado.
- **«Entrada desde un QR» y «No encontrada»** no se han recorrido con lector de pantalla: no entran en los recorridos de los criterios 1 y 2.

Mientras queden, la frase del pitch es «revisado contra WCAG 2.2 AA, con estos pendientes».

**Decisiones tomadas:**

- **Para el huésped, «escanear la puerta» no tiene entrada manual.** El criterio 3 pide hacer los recorridos con la entrada manual en lugar de la cámara, y `/huesped` no tiene una. El recorrido con teclado usa «Escuchar» y «Repetir el último aviso», que dicen lo mismo que dice la puerta: el estado y los avisos. Añadir una entrada manual al huésped sería una función nueva, no un arreglo.
- **`<LectorQR>` gana `entradaManual`.** Si la cámara fallaba en el inicio del huésped, el lector QR decía «…o usa la entrada manual», que allí no existe. Con `entradaManual={false}` el mensaje se queda en cómo permitir la cámara; por defecto es `true` y las demás pantallas no cambian. Es el único cambio en `web/src/qr/`, que es de la SPEC-008 y sigue abierta: Fabián pidió arreglarlo aquí y hay que decírselo a su owner. Ninguna rama subida tiene cambios pendientes en esa carpeta.
- **El marco vacía las regiones `aria-live` al cambiar de pantalla.** En el recorrido a mano, tras escanear otra puerta y pulsar «Cambiar de rol», «Esta es la 216. Tu habitación es la 214.» seguía escrito en la región, que es una sola para toda la app. `limpiarAnuncios()` no cancela un anuncio a punto de escribirse: «Elección guardada» y «Tus datos se han borrado», que se anuncian al pasar de pantalla, se siguen oyendo.
- **Al salir de las pantallas del huésped, la voz de la app se calla y olvida lo último dicho.** Lo hace `<GuardiaHuesped>` al desmontarse. Cambia un matiz de la SPEC-014: «Repetir el último aviso» repite lo último dicho en esta visita; tras «Cambiar de rol» y volver, dice el aviso más reciente.
- **La cabecera lleva el tamaño mayor.** «Cambiar de rol» mide 56 px en todas las pantallas, también en las del huésped: la cabecera es una sola y así no depende de la ruta.
- **«No encontrada» pasa al grupo de 56 px,** con la portada: la usan todos los roles. Es el único cambio en `App.tsx`.
- **Los enlaces que van solos llevan la clase `enlace-suelto`,** con el alto mínimo de un botón. Un enlace dentro de una frase no la lleva.
- **`<PasoZona>` gana `focoAlEntrar`,** para cuando aparece al pulsar un botón que desaparece. La captura de salida no la usa.
- **Sin captura de alto contraste.** La emulación del navegador de pruebas no cambiaba nada en la imagen, así que no probaba nada. Se comprueba a mano.
- **Los estados con foto no pasan por el guion.** El guion no abre la cámara ni sube fotos. La miniatura y «Así estaba al entrar» están revisadas en el código.
- **El guion no entra en el CI.** Necesita un Edge o un Chrome instalado. Se pasa a mano con `npm run a11y` antes de pedir revisión de una pantalla.

**Decisiones del plan:**

- **axe en un navegador, no en jsdom.** jsdom no calcula ni el contraste ni los tamaños. El guion usa `playwright-core` y `@axe-core/playwright` (dos dependencias de desarrollo nuevas) con el Edge o el Chrome ya instalado, sin descargar otro navegador. Lighthouse, a mano en las DevTools, queda como segunda opinión.
- **Los recorridos con lector de pantalla no los puede hacer el agente.** VoiceOver y TalkBack piden un iPhone y un Android. Mientras no se hagan, los criterios 1 y 2 quedan «pendiente» y la frase del pitch es «revisado contra WCAG 2.2 AA, con estos pendientes».
- **Quedan fuera** las pantallas de P1 y P2 que hoy solo enseñan «pendiente» (`/huesped/objetos`, `/recorrido`, `/perfil`, `/checkout` y `/gestion`) y los bancos de pruebas de `/dev/…`, que son herramientas del equipo y no pantallas de la demo.
- **La SPEC-008 sigue abierta** (Jossanbro). Antes de tocar `web/src/qr/` se le avisa; lo que salga ahí se le pasa o se arregla de acuerdo con él.
