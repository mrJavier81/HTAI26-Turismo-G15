---
id: SPEC-007
titulo: Detector de objetos en el navegador
estado: hecha
owner: fabian
prioridad: P0
area: ia
estimacion: 5h
depende_de: [SPEC-001]
integra_con: [SPEC-010, SPEC-011, SPEC-021]
casos_de_uso: [CU-36]
---

# SPEC-007 · Detector de objetos en el navegador

## Para qué

Es lo que permite que no haya pegatinas en los objetos: el personal hace una foto de la zona y el móvil dice qué hay y dónde. La foto se analiza en el propio teléfono y no sale de él.

Es la spec con más riesgo técnico. Conviene empezarla pronto y probarla enseguida con los objetos reales de la demo.

## Alcance

**Entra**

- Un modelo YOLO nano preentrenado en COCO, exportado a ONNX, en `web/public/modelos/`.
- `web/src/deteccion/`:
  - `cargarDetector()`: carga el modelo la primera vez que hace falta, no al abrir la app.
  - `detectar(imagen)`: devuelve `Deteccion[]` según el [contrato, §2](CONTRATO.md#2-tipos).
  - `aTercio(cx, cy)`: la tabla del [contrato, §4](CONTRATO.md#4-posición-por-tercios), como función pura.
- Filtro a las clases del contrato (seis objetos y cuatro obstáculos), con el mapa de nombres de COCO a los nuestros.
- Umbral de confianza configurable, 0,35 por defecto.
- Página `/dev/detector`: hacer o subir una foto, ver las cajas pintadas, la lista de detecciones con su posición en palabras y el tiempo que ha tardado.
- Fotos de prueba de los seis objetos reales de la demo, guardadas en el repo.

**No entra**

- La pantalla de captura (SPEC-010).
- La pantalla de zonas de paso (SPEC-021); el detector ya devuelve los obstáculos.
- El detector de vocabulario abierto en el servidor (SPEC-027).
- Entrenar o ajustar un modelo.
- Corregir la perspectiva usando la etiqueta como ancla.

## Criterios de aceptación

1. **Los seis objetos.** Con cinco fotos de prueba de cada objeto real de la demo sobre una mesa, `detectar` acierta la clase en al menos cuatro de las cinco. El que no llegue se anota aquí y se cambia por otro en SPEC-016.
2. **Tercios.** `aTercio` tiene pruebas de las nueve casillas y de los valores justo en la frontera (1/3 y 2/3).
3. **Solo nuestras clases.** Una foto con una persona o un portátil no devuelve ninguna detección de esas clases.
4. **Una por objeto.** Un objeto no sale dos veces en la misma foto: las cajas solapadas se fusionan.
5. **Fotos del móvil.** Una foto hecha en vertical con el móvil se analiza con su orientación correcta: un objeto a la derecha sale a la derecha.
6. **Tiempos.** En un móvil de gama media, cargar el modelo tarda menos de 10 segundos y analizar una foto menos de 3. Los tiempos medidos se anotan aquí.
7. **Nada sale del móvil.** Al analizar una foto no hay ninguna petición de red con la imagen (se ve en la pestaña de red del navegador).
8. **iPhone y Android.** `/dev/detector` funciona en Safari de iPhone y en Chrome de Android.
9. **Se anuncia.** «Cargando el detector» y «Analizando la foto» se anuncian por la región `aria-live`. Si el modelo no carga, se dice y la función falla con un error que la pantalla puede tratar.

## Contrato

Expone `cargarDetector`, `detectar` y `aTercio`. Los usan SPEC-010, SPEC-011 y SPEC-021.

Todo se importa de `web/src/deteccion`:

| Qué | Para qué |
| --- | --- |
| `cargarDetector(): Promise<void>` | Carga el modelo la primera vez; después devuelve la misma carga. No hace falta llamarla: `detectar` la llama si hace falta. Sirve para adelantar la carga al abrir una pantalla de captura |
| `detectar(foto, { umbral? }): Promise<Deteccion[]>` | `foto` es un `File`/`Blob` (lo que da un `<input type="file">`), un `<img>`, un `<canvas>` o un `ImageBitmap`. Devuelve `Deteccion[]` del contrato, de más a menos confianza |
| `detectarConCajas(foto, { umbral? })` | Igual, pero cada detección lleva además `caja: { x, y, ancho, alto }`, de 0 a 1, para pintarla. Lo que se manda a la API es lo de `detectar` |
| `ErrorDetector` | Lo lanzan las dos. `motivo` es `"carga"` o `"analisis"`; `message` está listo para enseñarlo y ya se ha anunciado. Tras un fallo de carga, la siguiente llamada lo vuelve a intentar |
| `UMBRAL_POR_DEFECTO` | 0,35 |
| `aTercio(cx, cy): Posicion` | La tabla del [contrato, §4](CONTRATO.md#4-posición-por-tercios) |

Las dos funciones anuncian por la región `aria-live` «Cargando el detector» y «Analizando la foto»: la pantalla que las usa no tiene que hacerlo.

Clases de COCO que se usan:

| COCO | Nuestra clase | | COCO | Nuestra clase |
| --- | --- | --- | --- | --- |
| remote | `mando` | | chair | `silla` |
| cell phone | `telefono` | | suitcase | `maleta` |
| bottle | `botella` | | backpack | `mochila` |
| cup | `vaso` | | handbag | `bolso` |
| toothbrush | `cepillo` | | | |
| book | `libro` | | | |

## Notas

Son pistas. Antes de fiarte, compruébalas con la documentación actual de Ultralytics y de `onnxruntime-web`.

- La exportación a ONNX de Ultralytics puede incluir o no la supresión de cajas solapadas (NMS). Si no la incluye, hay que hacerla en JavaScript.
- La entrada del modelo es cuadrada (640 × 640): la foto se escala con relleno, y las cajas se devuelven a las coordenadas de la foto original antes de calcular `cx` y `cy`.
- `onnxruntime-web` con WebAssembly funciona en todos los navegadores. Los hilos necesitan cabeceras de aislamiento (COOP y COEP) que complican el despliegue: empieza con un hilo.
- Los archivos `.wasm` de `onnxruntime-web` se tienen que servir desde la propia web.
- `createImageBitmap` con `imageOrientation: "from-image"` respeta la orientación EXIF.
- «Teléfono» es un móvil: un teléfono fijo de hotel no es la clase `cell phone`.
- Ultralytics publica YOLO con licencia AGPL-3.0. Para el hackathon vale; para un producto habría que revisarlo.
- Con poca luz falla más. Las fotos de prueba, con la luz que habrá en la demo.

### Decisiones tomadas

- **Modelo: YOLO26n** (Ultralytics 8.4.220), en `web/public/modelos/yolo26n.onnx` (9,5 MB). Se probó también YOLO11n: los dos dan la misma salida `[1, 84, 8400]`, pero YOLO26n es más preciso en COCO, pesa menos y en el portátil analiza una foto en 256 ms frente a 422 ms (onnxruntime-web, WebAssembly, un hilo). Su salida en onnxruntime-web coincide con la de Python (diferencia máxima 0,002).
- **Exportación**, sin NMS (la fusión de cajas se hace en JavaScript):

  ```bash
  pip install ultralytics==8.4.220 onnx onnxslim
  python -c "from ultralytics import YOLO; YOLO('yolo26n.pt').export(format='onnx', imgsz=640, simplify=True, nms=False, end2end=False)"
  ```

- **Licencia.** YOLO26 es AGPL-3.0. Vale para el hackathon; para un producto habría que revisarla.
- **Orientación.** La foto se abre con `<img>` en vez de con `createImageBitmap`: todos los navegadores actuales, Safari incluido, respetan la orientación EXIF al pintar un `<img>` en un canvas, y el banco de pruebas enseña la foto con el mismo `<img>`. Comprobado en Chrome con una foto girada por EXIF; queda verlo en el iPhone (criterio 5).
- **Fusión de cajas.** De la misma clase, si se solapan un 45 % (IoU) o una cabe en otra en un 80 %, son el mismo objeto. De clases distintas, si se solapan un 70 % (el mismo objeto visto como vaso y como botella). Queda la de más confianza. La mejor clase de cada propuesta se elige entre las 80 de COCO y luego se filtra, como Ultralytics: un portátil no se convierte en «libro».
- **Anuncios.** Tras anunciar «Analizando la foto» se esperan 150 ms antes de calcular. El cálculo bloquea la página y, sin esa pausa, el anuncio no llegaba a escribirse.
- **`.wasm`.** Vite lo copia a `dist/assets` (14,8 MB; 3,9 MB comprimido) y se sirve desde la propia web. onnxruntime-web va en un fragmento aparte que se descarga al cargar el detector, no al abrir la app.
- **Posición en palabras.** La escribe el banco de pruebas con la tabla del contrato. Es una página del equipo, no del huésped: las frases para el huésped siguen saliendo del servidor.

### Resultados

**Criterio 1.** Cinco fotos por objeto en `datos/fotos-prueba/`, hechas con un móvil sobre una mesa de escritorio con luz de tarde, analizadas en `/dev/detector` (Chrome) con el umbral de 0,35. Las fotos con pantallas y una foto familiar se han pixelado; el resultado es el mismo que con las originales.

| Objeto | Aciertos (de 5) | Notas |
| --- | --- | --- |
| mando | 5 | 88–95 %, aunque es un mando blanco |
| teléfono | 4 | 48–66 %. En `telefono-3` sale como mando (40 %) |
| botella | 5 | `botella-1` (otra botella, tapón rojo) justo en el umbral: 35 % |
| vaso | 5 | 78–93 %. En `vaso-4` y `vaso-5`, unos auriculares blancos del fondo salen también como vaso |
| cepillo | **3** | **No llega.** Lo ve de cerca (62–92 %) y no en `cepillo-2` ni `cepillo-3`, más lejos. Se cambia por otro objeto en SPEC-016, o en las capturas del pitch se fotografía de cerca |
| libro | 5 | 75–91 % |

YOLO11n, con las mismas fotos, acierta menos: cepillo 1, teléfono 3, botella 4, y ve un teléfono en la foto del portátil.

**Criterio 3.** `portatil.jpg` no devuelve nada; una foto con una persona (de COCO, fuera del repo) no devuelve la persona.

**Criterio 4.** En `juntos-1` y `juntos-2` cada objeto sale una vez. En `botella-2` el modelo propone también un vaso sobre la botella y la fusión entre clases lo quita. Los vasos de más de `vaso-4` y `vaso-5` no son el mismo vaso: son otros objetos del fondo.

**Criterio 5.** Comprobado en Chrome de escritorio con una foto girada por EXIF, y en Safari de iPhone y Chrome de Android con una foto en vertical hecha con «Hacer foto»: se ve derecha, la caja cae sobre el objeto y `cx`, `cy` cuadran con dónde está.

**Criterio 6.** Primera carga sin caché y análisis de una foto en `/dev/detector`.

| Dispositivo | Navegador | Carga del modelo | Análisis de una foto |
| --- | --- | --- | --- |
| Portátil (i7-12650H) | Chrome | 0,4–1 s | 460–600 ms |
| OnePlus 8T (2020), Android | Chrome | 1,9 s | 1,4 s |
| iPhone 16 Pro | Safari | 1,2 s | 574 ms |

En los móviles, la web se sirvió desde el portátil por la wifi (`npm run dev -- --host`); la carga incluye la primera descarga del modelo y del `.wasm`.

**Criterios 7 y 9.** En Chrome, con el registro de red y de la región `aria-live` (Playwright), también con la build de producción (`vite preview`): solo se piden el JS de onnxruntime, el `.wasm` y el modelo, todo por GET y sin cuerpo; se anuncian «Cargando el detector», «Analizando la foto» por cada foto y el resumen; con el modelo en 404 se anuncia el error y aparece «Volver a intentarlo».

**Sin comprobar.** El recorrido con VoiceOver y TalkBack. Teclado, foco en el `<h1>`, orden de tabulación y reflujo a 320 px y con la letra al 200 % se comprobaron en Chrome.

## Plan y tareas

- [x] Exportar YOLO nano (COCO, 640) a ONNX con Ultralytics en `web/public/modelos/`. Anotar comando, versión y licencia.
- [x] Añadir `onnxruntime-web` (WebAssembly, un hilo) y servir sus `.wasm` desde la propia web.
- [x] Lógica pura con pruebas en `web/src/deteccion/`: `aTercio` (criterio 2), mapa COCO → nuestras clases (3), escalado con relleno y vuelta a coordenadas de la foto (5), salida del modelo con umbral y fusión de cajas solapadas (4).
- [x] `cargarDetector()` perezoso y `detectar(imagen)` con la orientación EXIF; anuncian la carga y el análisis, y fallan con `ErrorDetector` (5, 7, 9).
- [x] `/dev/detector`: hacer o subir fotos (varias a la vez), umbral, cajas pintadas, lista con la posición en palabras y tiempos.
- [x] Fotos de prueba de los seis objetos en `datos/fotos-prueba/` (las hace Fabián con la luz de la demo). Sin fotos de personas en el repo.
- [x] Comprobar en el portátil: criterios 1, 3, 4 y 7. El cepillo no llega al criterio 1.
- [x] Comprobar en Safari de iPhone y Chrome de Android: criterios 5, 6 y 8. Anotar tiempos.
- [x] Pruebas, lint y build.
