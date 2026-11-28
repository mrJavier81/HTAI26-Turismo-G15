# Fundamentos del MVP

Lo que vale para todas las specs. Si una spec contradice este documento, gana este documento, o se cambia este documento por PR.

El detalle funcional está en [la propuesta](../docs/Mi%20Sitio%20-%20Propuesta.md). Esto es solo lo que hace falta para construir la demo entre cuatro sin pisarse.

## Qué vamos a enseñar

El bucle central de la propuesta, de punta a punta, con una habitación simulada (la 214), seis objetos y etiquetas QR impresas:

1. El huésped vincula su móvil con el código de estancia y acepta qué se guarda.
2. Limpieza escanea la puerta y hace la captura de entrada: una foto por zona. Lo que hay pasa a ser la referencia.
3. Se mueven cosas. En la captura de salida la app dice qué hay que recolocar, y no deja cerrar la habitación hasta que lo imprescindible y las zonas de paso están confirmados.
4. El huésped escanea la puerta y oye: «Limpieza terminada a las 11:42. Todo en su sitio».

| Prioridad | Qué añade | Specs |
| --- | --- | --- |
| **P0 · imprescindible** | El bucle de arriba. Sin esto no hay demo | 001–016 |
| **P1 · muy recomendable** | Consultar dónde está cada cosa, recorrido guiado, perfil desde casa, «lo que deja el huésped manda», obstáculos en zonas de paso, mantenimiento, check-out | 017–023 |
| **P2 · extra** | Otra habitación en espejo, panel de gestión, plano táctil, detector en el servidor | 024–027 |

**No se construye** (se explica en el pitch): NaviLens real, LiDAR, realidad aumentada, integración con el sistema de reservas, notificaciones push, apps nativas, varios idiomas.

## Lo que no se negocia

Son las condiciones imprescindibles de las bases del reto. Un PR que rompa una de estas no se mergea.

1. **Accesible: WCAG 2.2, nivel AA.** Todas las pantallas, las del huésped y las del personal. Qué significa en esta app está en [el apartado siguiente](#accesibilidad-wcag-22-nivel-aa).
2. **Sencillo para el personal.** Iconos con texto, botones grandes (56 px o más), un toque para lo habitual. Sin nombre del huésped ni motivo en ninguna pantalla del personal.
3. **Privacidad.** No se guarda el tipo de discapacidad ni ningún dato de salud. Las fotos no salen del móvil: al servidor solo sube `objeto → zona → posición`. Cada rol ve solo lo suyo ([contrato, §7](CONTRATO.md#7-qué-ve-cada-rol)). Todos los datos del prototipo son ficticios.
4. **Lo que deja el huésped manda.** La referencia es lo último que se vio en la captura de entrada, no el perfil. La habitación nunca se «corrige» hacia el perfil.
5. **Siempre hay salida manual.** Si falla el detector, el QR o la red, el personal puede seguir: elegir la zona a mano, añadir un objeto a mano, confirmar con «Hecho».

## Accesibilidad: WCAG 2.2, nivel AA

La norma es [WCAG 2.2](https://www.w3.org/TR/WCAG22/) en su nivel AA: todos los criterios de nivel A y de nivel AA. Se organiza en cuatro principios. Debajo de cada uno está lo que hay que cumplir en esta app; entre paréntesis, el criterio de WCAG.

Cada pantalla nueva se comprueba contra esta lista antes de pedir revisión. La SPEC-015 audita la app entera al final y deja el resultado por escrito.

### Perceptible: se puede ver, oír o tocar

- **Texto alternativo.** Cada icono e imagen con significado tiene su texto. Los decorativos se ocultan al lector de pantalla (1.1.1).
- **Estructura real.** Encabezados, listas, tablas y etiquetas de formulario con sus elementos HTML, no con estilos (1.3.1).
- **Nunca solo color.** Cada estado lleva también icono y palabra (1.4.1).
- **Contraste.** 4,5:1 en el texto y 3:1 en iconos, bordes de controles e indicador de foco (1.4.3, 1.4.11).
- **Ampliable.** Al 200 % de zoom y a 320 px de ancho, sin scroll horizontal ni texto cortado. Respeta el tamaño de letra y el espaciado del sistema (1.4.4, 1.4.10, 1.4.12).
- **Vertical y horizontal.** La app no bloquea la orientación (1.3.4).
- **Más de un sentido.** Lo que suena o vibra también aparece escrito, y lo que aparece escrito se anuncia.

### Operable: se usa de muchas formas

- **Todo con teclado.** Cada acción se puede hacer sin tocar la pantalla ni usar ratón, y el foco nunca se queda atrapado. Es también lo que hace que funcionen los pulsadores y el control por voz (2.1.1, 2.1.2).
- **Foco visible y a la vista.** Indicador de foco claro en todos los controles, en un orden lógico, y nunca tapado por una barra o un aviso fijo (2.4.3, 2.4.7, 2.4.11).
- **Sin gestos difíciles.** Nada exige arrastrar, pellizcar ni mover el móvil; siempre hay un botón que hace lo mismo (2.5.1, 2.5.4, 2.5.7).
- **Botones grandes.** 44 px o más para el huésped y 56 px o más para el personal. El mínimo de la norma es 24 px (2.5.8).
- **Sin prisa.** Ninguna pantalla caduca: el lector de QR y los formularios esperan lo que haga falta (2.2.1).
- **Títulos.** Cada pantalla tiene su título de documento y su `<h1>`; los botones y enlaces dicen qué hacen (2.4.2, 2.4.6).

### Comprensible: se entiende

- **Idioma declarado.** `lang="es"` en la página (3.1.1).
- **Sin sorpresas.** Enfocar o rellenar un campo no cambia de pantalla; lo que se repite está siempre en el mismo sitio y se llama igual (3.2.1, 3.2.2, 3.2.3, 3.2.4).
- **Ayuda en su sitio.** El acceso a privacidad y a la ayuda está en el mismo lugar en todas las pantallas (3.2.6).
- **Errores útiles.** El error dice qué ha pasado y cómo arreglarlo, está unido a su campo y se anuncia. No se borra lo escrito (3.3.1, 3.3.3).
- **Etiquetas visibles.** Cada campo tiene su etiqueta a la vista; el texto de ejemplo dentro del campo no cuenta (3.3.2).
- **Confirmar lo que no tiene vuelta atrás.** Borrar los datos y cerrar la habitación se confirman o se pueden revisar antes (3.3.4).
- **No pedir dos veces lo mismo.** El código de estancia se introduce una vez (3.3.7).
- **Entrar sin acertijos.** El código se puede pegar y autocompletar; no hay que memorizarlo ni transcribirlo (3.3.8).

### Robusto: lo interpretan bien navegadores y lectores de pantalla

- **Elementos nativos.** `<button>`, `<a>`, `<input>`, `<dialog>`. ARIA solo cuando no hay elemento nativo, y entonces con nombre, rol y estado correctos (4.1.2).
- **Mensajes de estado.** Lo que cambia sin que el usuario lo pida se anuncia sin mover el foco, con `aria-live`, `role="status"` o `role="alert"` (4.1.3).
- **HTML válido.** Sin ids duplicados ni elementos mal anidados.
- **Probado donde se usa.** Safari con VoiceOver en iPhone, Chrome con TalkBack en Android y teclado en un navegador de escritorio.

### Qué se puede afirmar

Decir «cumple WCAG 2.2 AA» exige haber revisado todos los criterios A y AA en todas las pantallas. Hasta que la SPEC-015 lo haya hecho, lo correcto es decir «diseñado y revisado contra WCAG 2.2 AA», con los pendientes que queden a la vista en `docs/accesibilidad.md`.

Las herramientas automáticas (axe, Lighthouse, el lint de accesibilidad) encuentran solo una parte de los fallos. No sustituyen a recorrer la pantalla con teclado y con lector de pantalla.

## Stack

| Pieza | Elección para el MVP |
| --- | --- |
| Web (huésped, personal y gestión) | Una sola PWA: React + Vite + TypeScript, `react-router`, npm |
| Estilos | CSS propio con variables. Sin librería de componentes |
| Etiquetas | QR leído con `@zxing/browser` |
| Detección | YOLO nano preentrenado en COCO, exportado a ONNX, con `onnxruntime-web` en el navegador |
| Voz | Región `aria-live` para el lector de pantalla; `speechSynthesis` como voz propia opcional |
| API | Python 3.11 + FastAPI + Pydantic v2, `pip` y `requirements.txt` |
| Pruebas | Vitest (web) y pytest (API) para la lógica pura; las pantallas, a mano contra los criterios |

Las seis clases de la demo (mando, teléfono, botella, vaso, cepillo de dientes, libro) y los cuatro obstáculos (silla, maleta, mochila, bolso) ya están en COCO: no hay que entrenar nada.

## Simplificaciones de la demo

- **Sin login.** Un selector de rol en la portada. La web manda el rol en la cabecera `X-Rol` y el huésped su código en `X-Codigo-Estancia`. La API filtra por rol lo que devuelve. En producción serían Supabase Auth y seguridad por fila.
- **Avisos por sondeo.** La app del huésped pregunta cada 10 segundos y al escanear la puerta. Sin notificaciones push.
- **Posición por tercios de la foto.** La foto se hace de frente a la zona y se divide en 3 × 3. No se corrige la perspectiva.
- **Una habitación sembrada.** La 214 y su estancia vienen de [`datos/semilla.json`](../datos/semilla.json). El plano no se edita.
- **Un objeto por clase y zona.** Dos vasos se distinguen por la zona en la que están.

## Decisiones abiertas

Las toma quien coja la spec indicada, y lo dice en el grupo.

| | Decisión | Recomendación | Se decide en |
| --- | --- | --- | --- |
| D1 | **Persistencia.** La propuesta dice Supabase | Para la demo, SQLite o memoria dentro de la API, detrás de una interfaz de almacén. Supabase solo si sobra tiempo: añade un servicio externo que puede fallar en directo | SPEC-003 |
| D2 | **Dónde corre la demo.** La cámara solo funciona en HTTPS | Render despliega web y API desde `develop`. Portátil con túnel HTTPS como respaldo | SPEC-002 |
| D3 | **Qué objeto hace de «imprescindible».** | La botella (hace de medicación) | SPEC-016 |

## Estructura del repo

```text
specs/            fundamentos, contrato, plantilla y una spec por archivo
datos/            semilla.json: los datos ficticios que comparten web y API
docs/             propuesta, despliegue, accesibilidad, guion de la demo
scripts/          tablero.mjs
web/              PWA
  src/contrato/   tipos del contrato
  src/api/        cliente de la API: real y mock
  src/qr/         lector y parser de etiquetas
  src/deteccion/  detector ONNX y tercios
  src/voz/        anuncios accesibles
  src/huesped/    pantallas del huésped
  src/personal/   pantallas de limpieza y mantenimiento
  src/gestion/    panel de recepción
api/
  app/contrato.py modelos Pydantic del contrato
  app/dominio/    lógica pura: comparación, textos
  app/rutas/      endpoints
  app/almacen/    persistencia
  tests/
```

`web/` y `api/` los crea la SPEC-001. Cada spec trabaja en su carpeta; lo compartido (`contrato`, `api`, `qr`, `deteccion`, `voz`) se toca solo desde la spec que lo posee o avisando.

## Convenciones

- **Idioma.** Specs, documentación y textos de la interfaz, en español. En el código, los términos de dominio van en español y tal como están en el [contrato](CONTRATO.md) (`zona`, `estancia`, `intervencion`, `aviso`); no se traducen.
- **JSON** en `snake_case`, igual en la web y en la API.
- **Lógica pura con pruebas.** Comparación, textos, tercios y parser de etiquetas llevan pruebas unitarias. Las pantallas se comprueban a mano contra los criterios de la spec.
- **Textos para el huésped en el servidor.** La API devuelve frases listas para leer en voz alta; la web no compone frases.
- **Sin datos reales.** Ni nombres, ni fotos de personas, ni claves en el repo. Las claves van en `.env` (ignorado) y se documentan en `.env.example`.

## Definición de hecho

Una spec está hecha cuando:

- [ ] Cada criterio de aceptación se ha comprobado, y el PR dice cómo.
- [ ] Las pruebas, el lint y la build pasan.
- [ ] Las pantallas nuevas cumplen la [lista de accesibilidad](#accesibilidad-wcag-22-nivel-aa): se han recorrido con teclado y con lector de pantalla, o el PR dice qué no se ha podido comprobar.
- [ ] La spec refleja lo que se ha construido; si hubo desvíos, están en el PR.
- [ ] Después del merge, `develop` sigue arrancando y se ha probado en Render. La entrega validada se promueve a `main` por PR en la release.
