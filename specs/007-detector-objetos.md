---
id: SPEC-007
titulo: Detector de objetos en el navegador
estado: en curso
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

## Plan y tareas

- [ ] …
