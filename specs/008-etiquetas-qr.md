---
id: SPEC-008
titulo: "Etiquetas QR: lector e imprimibles"
estado: hecha
owner: Jossanbro
prioridad: P0
area: web
estimacion: 3.5h
depende_de: [SPEC-001]
integra_con: [SPEC-002, SPEC-009, SPEC-010, SPEC-014]
casos_de_uso: [CU-22, CU-34, CU-36]
---

# SPEC-008 · Etiquetas QR: lector e imprimibles

## Para qué

Las etiquetas dicen a la app dónde está el móvil: en qué puerta, en qué zona, en qué paso. Las usan el huésped y el personal, así que el lector es una pieza común. Esta spec lo construye una vez, junto con la hoja de etiquetas para imprimir y pegar en la habitación simulada.

## Alcance

**Entra**

En `web/src/qr/`:

- `parsearEtiqueta(texto)`: función pura que entiende el formato del [contrato, §3](CONTRATO.md#3-etiquetas-qr).
- `<LectorQR onLeida>`: abre la cámara trasera y lee con `@zxing/browser`.
  - Mientras busca, un tono suave y periódico. Al leer, un tono distinto, vibración donde el navegador la permita y el anuncio «Etiqueta leída» seguido de lo leído, por ejemplo «Habitación 214, zona mesilla derecha».
  - Si no hay cámara o no hay permiso, lo explica y ofrece la entrada manual.
- `<EntradaManual>`: teclear el número de habitación, o elegir la zona o el paso en una lista de botones.
- Las rutas `/q/…`: reciben una lectura hecha con la cámara del sistema y redirigen según el rol.
- `/dev/qr`: banco de pruebas del lector.
- `/dev/etiquetas?habitacion=214`: hoja A4 para imprimir con todas las etiquetas de la habitación. Con una habitación que no está en la demo (por ejemplo `?habitacion=315`), saca solo la puerta, para probar el criterio 9.

**No entra**

- Guiar con sonido hacia dónde mover el móvil para encuadrar.
- Qué hace cada pantalla con la lectura: lo decide quien usa el lector.
- NaviLens y NFC.

## Criterios de aceptación

1. **Parser.** `parsearEtiqueta` entiende `https://cualquier.host/q/214/puerta`, `…/q/214/zona/mesilla-derecha` y `…/q/214/paso/cama-bano`, con cualquier host. Cualquier otro texto devuelve `null`. Con pruebas.
2. **Leer.** Apuntando a una etiqueta impresa a unos 30 cm, el lector la lee en menos de dos segundos en un iPhone y en un Android.
3. **Se nota sin mirar.** Al leer hay tono, vibración (donde se pueda) y anuncio de la habitación y la etiqueta leídas. Con VoiceOver activado se oye el anuncio una sola vez.
4. **Sin permiso.** Si se deniega la cámara, la pantalla explica cómo darlo y deja la entrada manual a la vista y con el foco.
5. **Entrada manual.** Con la lista de botones se puede elegir cualquier zona o paso de la habitación, usando solo el lector de pantalla.
6. **Suelta la cámara.** Al salir de la pantalla, la cámara se apaga: el indicador del móvil desaparece.
7. **Desde la cámara del sistema.** Abrir `/q/214/puerta` lleva a `/huesped` con rol huésped y a `/personal/habitacion/214` con rol de personal. Sin rol, pasa por el selector y luego continúa.
8. **Imprimibles.** `/dev/etiquetas?habitacion=214` saca en un A4 la puerta, las cuatro zonas y los dos pasos, cada una con su nombre en letra grande. Las etiquetas impresas se leen con el lector.
9. **Etiqueta ajena.** El lector entrega también las etiquetas de otra habitación; no las filtra. Se prueba con la puerta de `/dev/etiquetas?habitacion=315`.

## Contrato

Expone `parsearEtiqueta`, `<LectorQR>` y `<EntradaManual>`. `onLeida` recibe `{ habitacion, tipo, id }`, con `tipo` igual a `puerta`, `zona` o `paso`. `<LectorQR>` acepta `describir(etiqueta)` para nombrar la etiqueta en el anuncio; sin ella, usa los identificadores.

## Notas

- La URL base de las etiquetas es la del despliegue (SPEC-002). Si aún no existe, la hoja la toma de `window.location.origin`; el lector solo mira la ruta.
- En iPhone, el sonido y la voz necesitan un toque previo del usuario: el lector se abre desde un botón.
- Un punto en relieve pegado junto a cada etiqueta ayuda a encontrarla al tacto. La hoja puede marcar dónde va.
- Pide `facingMode: "environment"` para la cámara trasera.
- Las etiquetas de la demo se imprimen desde la URL HTTPS de Render. El lector admite HTTP en direcciones de bucle local para las pruebas en el propio ordenador.

## Plan y tareas

- [x] Implementar `parsearEtiqueta` y probar puerta, zona, paso, distintos hosts, etiquetas de otras habitaciones y rutas inválidas.
- [x] Completar la entrada `/q/…` y recuperar el enlace al elegir rol. Probar los destinos de huésped y personal.
- [x] Integrar ZXing en `LectorQR`. Pedir la cámara trasera tras pulsar el botón, liberar las pistas al detener o salir y dar feedback con tono, vibración y un anuncio.
- [x] Implementar `EntradaManual` y el banco `/dev/qr`. Comprobar que el error de permisos lleva el foco a la alternativa y que se puede elegir habitación, zona o paso con teclado y lector de pantalla.
- [x] Generar la hoja A4 en `/dev/etiquetas?habitacion=214` con los nombres de la semilla y enlaces de la web HTTPS. Verificar que hay siete códigos y que se leen al imprimir.
- [x] Pasar pruebas, lint y build. En Render, comprobar Safari con VoiceOver y Chrome en Android, lectura a unos 30 cm en menos de dos segundos y cámara apagada al salir.

El lector, la entrada manual, las rutas por rol y la hoja A4 están implementados y fusionados en `develop` (PR #22).

## Validación de cierre

- El 29 de noviembre, Saúl termina la spec y confirma que funciona: las etiquetas se leen con el lector y llevan a cada rol a su sitio. Las pruebas, el lint y la build pasan en `develop` (309 pruebas en la web y 497 en la API).
- La SPEC-015 añadió a `<LectorQR>` el prop `entradaManual` (por defecto `true`), para que el inicio del huésped no ofrezca una entrada manual que no tiene. Las demás pantallas no cambian.
