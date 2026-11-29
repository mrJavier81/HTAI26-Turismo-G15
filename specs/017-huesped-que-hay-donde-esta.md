---
id: SPEC-017
titulo: "Huésped: «¿Qué hay aquí?» y «¿Dónde está…?»"
estado: hecha
owner: javi
prioridad: P1
area: web-huesped
estimacion: 3h
depende_de: [SPEC-014]
integra_con: [SPEC-003, SPEC-008]
casos_de_uso: [CU-24, CU-25]
---

# SPEC-017 · Huésped: «¿Qué hay aquí?» y «¿Dónde está…?»

## Para qué

Es la respuesta a la primera pista de las bases: cómo localiza la persona sus objetos sin depender de la vista. Lucía toca la mesilla, escanea su etiqueta y oye qué hay encima. O pregunta por el mando y oye dónde está y cuándo se confirmó por última vez.

## Alcance

**Entra**

- `/huesped/objetos`, en modo lista: áreas, dentro zonas, dentro objetos con su posición en palabras.
- **«¿Qué hay aquí?»:** escanear la etiqueta de una zona dice su contenido.
- **«¿Dónde está…?»:** un botón por objeto; al pulsarlo, dice dónde está y a qué hora se confirmó.
- Los objetos que no están en su sitio (retirados, no disponibles, no vistos) lo dicen.

**No entra**

- Preguntar por voz: el reconocimiento de voz no está en todos los navegadores. Si sobra tiempo, como mejora.
- «Colocar aquí», repaso de la habitación y «No tocar» (CU-26, CU-27, CU-28).
- Botón de ayuda a recepción (CU-30).
- El alias privado de cada objeto (SPEC-019).

## Criterios de aceptación

1. **Lista.** La pantalla enseña las áreas con sus zonas y, en cada zona, sus objetos con la posición en palabras. Con encabezados que el lector de pantalla puede recorrer.
2. **Qué hay aquí.** Escanear la etiqueta de la mesilla derecha dice «Mesilla derecha: mando y botella».
3. **Zona vacía.** Escanear una zona sin objetos dice «Mesilla izquierda: no hay nada anotado».
4. **Dónde está.** Pulsar «Mando» dice «El mando está en la mesilla derecha, delante a la izquierda. Confirmado hoy a las 11:42».
5. **Sin confirmar.** Un objeto que aún no ha confirmado nadie lo dice: «Todavía no se ha comprobado».
6. **No está en su sitio.** Un objeto retirado dice su nota: «El vaso se ha retirado para lavar».
7. **Etiqueta de otra habitación.** Dice que no es de su habitación y no revela nada.
8. **Sin ver la pantalla.** Las dos consultas se completan con VoiceOver y con TalkBack.

## Contrato

Consume `GET /estancias/{id}/estado`. Las frases de los criterios 2 a 6 las devuelve el servidor en dos mapas de `Estado`: `frases_objeto` (de `objeto_id` a su «¿Dónde está…?») y `frases_zona` (de `zona_id` a su «¿Qué hay aquí?»). El cambio de [contrato](CONTRATO.md#habitación-y-estancia--spec-003) va en su propio PR (#38).

Van en `Estado` y no como un campo `frase` en `ObjetoEstancia`, como decía antes esta spec: `ObjetoEstancia` también va en la `Ficha` del personal, y las frases de zona no tendrían dónde ir.

## Notas

- Las funciones de frase van en `api/app/dominio/textos.py`, con sus pruebas, como las de SPEC-006.
- Cada objeto es un `<button>`; la lista entera no debe ser un bloque que el lector lea de un tirón.

### Decisiones al implementar

- **Qué cuenta como «está en la zona».** «¿Qué hay aquí?» nombra los objetos confirmados en esa zona y los que nadie ha comprobado todavía, porque es su sitio de partida. No nombra lo retirado, lo que está en reparación, lo que la captura no vio ni lo que se cerró sin encontrar o sin confirmar: de esos no se dice que están en ningún sitio.
- **«¿Dónde está…?» de un objeto que no se ha encontrado** dice lo que pasó y su sitio: «El teléfono no se ha encontrado. Su sitio es el escritorio, a la izquierda.» Lo mismo con «no se ha podido confirmar» y con «no se vio en la última revisión».
- **Etiqueta de otra habitación.** «Esta etiqueta es de la habitación 216. Tu habitación es la 214.» La compone la web con los dos números, como la de la puerta de otra habitación de SPEC-014: así no se pide nada de la otra.
- **Otras etiquetas de su habitación** en esta pantalla: la puerta dice el resumen; una zona de paso, que ahí no se anotan objetos. Son mensajes de la interfaz.
- **Visible y oído.** Bajo cada botón de objeto va escrita su frase: es la «posición en palabras» del criterio 1. Al pulsar, se dice.
- **Cómo se llega.** Enlace «Tus objetos» en `/huesped` (archivo de SPEC-014). El QR de una zona leído con la cámara del sistema lleva al huésped a `/huesped/objetos?etiqueta=/q/214/zona/…`, que dice el contenido al cargar (archivo de SPEC-008). La puerta y las zonas de paso siguen llevando a `/huesped`.
- **Al día.** La pantalla vuelve a pedir el estado cada 10 segundos con la pestaña a la vista. Sin red, conserva lo último y lo dice con su hora. No se guarda en el dispositivo.
- **Fuera de esta pantalla.** Escanear una zona desde el lector de `/huesped` sigue diciendo el resumen de la habitación, como en SPEC-014.

## Plan y tareas

- [x] 0. PR de contrato aparte (#38): `frases_objeto` y `frases_zona` en `Estado`, vacíos en la API y el mock.
- [x] 1. Frases en `api/app/dominio/textos.py`: `frase_donde_esta` y `frase_que_hay`, con pruebas en `api/tests/test_frases_huesped.py`. → 2, 3, 4, 5, 6
- [x] 2. `GET /estancias/{id}/estado` las rellena. Prueba con el bucle entero: entrada, salida, vaso retirado y cierre. → 2, 3, 4, 6
- [x] 3. Mock: las mismas frases que la API antes de la primera intervención.
- [x] 4. Lógica de la web en `web/src/huesped/consulta.ts`, con pruebas: agrupar por área y zona, qué se dice al leer cada etiqueta y la etiqueta que llega en la dirección. → 1, 2, 3, 7
- [x] 5. Pantalla `/huesped/objetos`: `<h2>` por área, `<h3>` por zona, un `<button>` por objeto con su frase escrita, lector QR y «Al escanear». Pruebas con el mock. → 1, 2, 3, 4, 7
- [x] 6. Enlace «Tus objetos» en `/huesped` y QR de zona con la cámara del sistema a `/huesped/objetos`.
- [x] 7. Comprobar.
  - [x] Build, pruebas (520 en la API, 327 en la web), lint y `ruff`.
  - [x] `npm run a11y` con la parada «Tus objetos»: axe, teclado, ids, botones y sin scroll a 1280, 640 (200 %) y 320 px. 0 fallos.
  - [x] A mano con la API real, en la web que Render despliega para el PR, desde Chrome de Android: entrada, salida y cierre como limpieza, y después «Tus objetos» como huésped. Comprobado por Javier el 29 de noviembre de 2026.
  - [x] En el móvil, en Render: VoiceOver (iPhone) y TalkBack (Android) con las dos consultas, y el QR impreso de una zona con la cámara del sistema. Comprobado por Javier el 29 de noviembre de 2026. → 8
