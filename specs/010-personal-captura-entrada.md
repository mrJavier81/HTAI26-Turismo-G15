---
id: SPEC-010
titulo: "Personal: captura de entrada"
estado: hecha
owner: saul
prioridad: P0
area: web-personal
estimacion: 3.5h
depende_de: [SPEC-001]
integra_con: [SPEC-005, SPEC-007, SPEC-008, SPEC-009]
casos_de_uso: [CU-35, CU-36, CU-37]
---

# SPEC-010 · Personal: captura de entrada

## Para qué

Antes de limpiar, Rosa recorre las zonas: escanea la etiqueta y hace una foto. En un minuto queda registrado cómo ha dejado las cosas el huésped, y eso es lo que tendrá que volver a estar igual cuando termine.

Aquí se construye el paso «escanear zona, foto, detectar», que la captura de salida reutiliza.

## Alcance

**Entra**

- `/personal/intervencion/:id/entrada`: la lista de zonas de la intervención, cada una como pendiente o capturada.
- `<PasoZona>`, reutilizable:
  1. Escanear la etiqueta de la zona, o elegirla a mano.
  2. Hacer la foto.
  3. Analizarla con el detector.
  4. Enseñar lo que se ha visto, con su posición en palabras. Se puede repetir la foto.
  5. Entregar las detecciones a quien lo usa.
- «Añadir objeto» a mano: se elige la clase y una casilla de una cuadrícula de 3 × 3.
- Quitar una detección que es un error.
- La miniatura de cada foto se guarda solo en el dispositivo, para usarla de guía en la salida.
- «Fijar referencia» cuando todas las zonas están capturadas. Después, una pantalla que dice «Ya puedes limpiar» y un botón para empezar la captura de salida.

**No entra**

- La captura de salida y el checklist (SPEC-011).
- Zonas de paso (SPEC-012 a mano, SPEC-021 con foto).
- Mandar el recorte de un objeto no reconocido al servidor (SPEC-027).

## Criterios de aceptación

1. **Una zona.** Escanear la etiqueta de la mesilla derecha, hacer la foto y aceptar deja esa zona como capturada, con la lista de lo que se ha visto.
2. **Etiqueta equivocada.** Con la etiqueta de otra habitación, o con una etiqueta de puerta o de paso, la app lo dice y no avanza.
3. **Repetir.** Repetir la foto de una zona ya capturada sustituye lo anterior.
4. **Zona vacía.** Si no se ve nada, la app pregunta «No veo objetos en esta zona. ¿Es correcto?» y deja continuar.
5. **A mano.** Con el detector apagado o roto, se puede capturar la zona añadiendo los objetos a mano.
6. **La foto se queda en el móvil.** En la pestaña de red, la petición solo lleva el JSON de las detecciones. La miniatura está en el almacenamiento del dispositivo.
7. **Fijar.** «Fijar referencia» solo se puede pulsar con todas las zonas capturadas; mientras tanto dice cuáles faltan.
8. **Reanudar.** Recargar la página a mitad no pierde las zonas ya capturadas.
9. **Se entiende sin mirar.** «Analizando la foto» y el resultado («Mesilla derecha: mando y botella») se anuncian.
10. **Con guantes.** Botones de 56 px o más. Capturar una zona son tres toques: escanear, foto, aceptar.

## Contrato

Consume `PUT /intervenciones/{id}/entrada/{zona_id}` y `POST /intervenciones/{id}/entrada/fijar`. Usa `<LectorQR>` (SPEC-008) y `detectar` (SPEC-007); mientras no estén, la entrada manual de zona y «Añadir objeto» bastan para avanzar.

Expone `<PasoZona>` y el almacén local de miniaturas (guardar, leer y borrar por intervención), que usan SPEC-011, SPEC-012 y SPEC-021.

## Notas

- Para la foto, `<input type="file" accept="image/*" capture="environment">` abre la cámara del sistema y es lo más fiable en iPhone y Android.
- El `texto` de cada posición lo da el servidor en el checklist; para enseñar lo detectado antes de enviarlo, vale la tabla del contrato §4 en la web. Es la única frase que la web compone.
- La cuadrícula de 3 × 3 para añadir a mano son nueve botones con su nombre («delante a la izquierda»), no una imagen.

## Plan y tareas

- [x] **Lógica pura con pruebas** (`personal/captura.ts`): frase de posición con la tabla del §4, los nueve centros de la cuadrícula de «Añadir objeto», añadir y quitar detecciones (un objeto por clase y zona), validar la etiqueta leída (otra habitación, puerta, paso o zona fuera de la intervención), la frase del anuncio («Mesilla derecha: mando y botella») y qué zonas faltan para fijar. Criterios 2, 7 y 9.
- [x] **Almacén local de capturas** (`personal/miniaturas.ts`): miniatura JPEG de unos 320 px y detecciones de cada zona en IndexedDB; guardar, leer y borrar por intervención. Si IndexedDB no está, en memoria. Criterios 6 y 8.
- [x] **`<PasoZona>`** (`personal/PasoZona.tsx`): escanear con `<LectorQR>` o elegir la zona a mano → foto con `<input capture="environment">` → `detectar()` → revisar (quitar, «Añadir objeto», repetir foto; si no hay nada, «No veo objetos en esta zona. ¿Es correcto?») → `onAceptar`. Si el detector falla, sigue a mano. Criterios 1, 3, 4, 5, 9 y 10, con `PasoZona.test.tsx` (lector, detector y foto simulados).
- [x] **Pantalla** (`personal/CapturaEntrada.tsx`): saca la habitación de `location.state` o del registro local; si no, manda a escanear la puerta. Con `habitacion()` y `ficha()` sabe qué zonas están capturadas. Lista de zonas (pendiente o capturada, con icono y palabra), `PUT entrada/{zona}` solo con JSON, «Fijar referencia» desactivado con las que faltan, y después «Ya puedes limpiar» con el botón a la salida. Criterios 1, 3, 6, 7 y 8; `CapturaEntrada.test.tsx` comprueba contra el mock el 7, el 8, la entrada sin habitación y «Ya puedes limpiar».
- [x] **Mock**: `capturarEntrada` y `fijarEntrada`, y que la ficha devuelva la intervención abierta, para probar con `VITE_API_MOCK=1`.
- [x] **Comprobar**: pruebas, lint y build en verde. A mano, Saúl: pestaña de red e IndexedDB en Chrome (criterio 6), y en un iPhone con VoiceOver sobre la vista previa de Render del PR los anuncios (criterio 9), los tres toques y los botones con el dedo (criterio 10).

**Decisiones tomadas:**

- La ruta solo trae el id de la intervención y no hay endpoint que la devuelva. La ficha (SPEC-009) navega con `state: { habitacion }` (`EstadoIntervencion`, con la `Habitacion` entera); la pantalla recuerda el id de la habitación en el dispositivo, así que también vale en otra pestaña del mismo móvil. Si llega sin nada (la URL abierta a mano en otro sitio), manda a escanear la puerta y pulsar «Continuar» en la ficha. Las zonas capturadas salen de `ficha.intervencion_abierta`: la verdad está en el servidor; lo visto en cada zona, del almacén local. La captura de salida recibe el mismo `state`.
- El mock recuerda las intervenciones en `localStorage` (crear, capturar entrada, fijar) para que la ficha diga cuál está abierta y la recarga funcione con `VITE_API_MOCK=1`. El checklist que devuelve al fijar va vacío: la comparación es de la API.
- Reutiliza lo de la SPEC-009: `EstadoIntervencion` para el `state`, nombres e iconos de `personal/clases.ts` y los estilos de `personal/personal.css`.
- «Sí, es correcto» sustituye a «Aceptar» cuando la lista está vacía: la pregunta del criterio 4 no añade un toque.
- Cuando están todas las zonas, `<PasoZona>` se recoge y el foco pasa a «Fijar referencia»; «Repetir una zona» lo vuelve a abrir.
- En la entrada solo cuentan los seis objetos: los obstáculos que vea el detector no se enseñan ni se mandan (la API también los ignora al fijar).
