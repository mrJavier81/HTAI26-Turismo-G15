---
id: SPEC-018
titulo: "Huésped: recorrido guiado"
estado: en curso
owner: saul
prioridad: P1
area: web-huesped
estimacion: 3h
depende_de: [SPEC-014]
integra_con: [SPEC-003, SPEC-008]
casos_de_uso: [CU-23]
---

# SPEC-018 · Huésped: recorrido guiado

## Para qué

El recorrido por la habitación que antes hacía un empleado o un familiar lo hace la app, al ritmo de Lucía y tantas veces como quiera. Los riesgos, como el escalón de la ducha, se dicen antes de llegar a ellos.

## Alcance

**Entra**

- `/huesped/recorrido`:
  - Primero, la descripción general de la habitación.
  - Después, los pasos del `recorrido`, de uno en uno, con «Siguiente», «Repetir» y «Atrás».
  - Progreso: «Paso 2 de 4».
- Los pasos con riesgo se anuncian con prioridad.
- Los pasos con zona invitan a escanear su etiqueta y confirman si es la correcta.
- Se puede empezar desde el inicio del huésped y repetir cuando se quiera.

**No entra**

- Explorar la habitación desde casa con el plano (SPEC-026).
- Guiar desde recepción hasta la puerta.
- Editar el recorrido (SPEC-025).

## Criterios de aceptación

1. **Empieza por la descripción.** Al abrir, se oye la `descripcion_audio` de la habitación.
2. **Paso a paso.** «Siguiente» dice el paso siguiente y «Atrás» el anterior. El foco no se pierde al cambiar de paso.
3. **Repetir.** «Repetir» vuelve a decir el paso actual.
4. **Riesgo.** Un paso con `riesgo_id` se anuncia como urgente y se distingue en pantalla con un icono y la palabra «Atención».
5. **Confirmar la zona.** En un paso con `zona_id`, escanear su etiqueta dice «Correcto. Esta es la mesilla derecha».
6. **Zona equivocada.** Escanear otra etiqueta dice cuál es: «Esta es la mesilla izquierda. Busca la mesilla derecha».
7. **Sin escanear.** Se puede pasar al paso siguiente sin escanear.
8. **Final.** Tras el último paso dice «Fin del recorrido» y ofrece repetirlo o volver al inicio.
9. **Sin ver la pantalla.** El recorrido entero se completa con VoiceOver y con TalkBack.

## Contrato

Consume `GET /habitaciones/{id}`: `descripcion_audio`, `recorrido`, `riesgos` y `zonas`. Usa `decir` (SPEC-014) y `<LectorQR>` (SPEC-008).

## Notas

- Los textos del recorrido están en `datos/semilla.json`. Si al ensayar en la habitación simulada no encajan, se cambian ahí.
- Riesgos con `aria-live="assertive"`; el resto, `polite`.

## Plan y tareas

- [x] 1. **Lógica pura** en `web/src/huesped/recorridoGuiado.ts`, con pruebas: los pasos ordenados por `orden`, un cursor que va de la descripción (antes del paso 1) al final (después del último), «Siguiente» y «Atrás» sin salirse, lo que se dice en cada punto («Paso 2 de 4. Sigue recto…»), si el paso tiene riesgo, y qué responder al escanear en un paso con zona: la correcta, otra zona de la habitación, una etiqueta que no es de zona y una de otra habitación. → 1, 2, 3, 4, 5, 6, 7, 8
- [x] 2. **Pantalla** `/huesped/recorrido`: saca la habitación de la estancia vinculada con `GET /habitaciones/{id}`. Al abrir dice y enseña la descripción. Botones «Atrás», «Repetir» y «Siguiente», siempre los mismos, para que el foco se quede en el que se ha pulsado; el paso nuevo se dice con `decir` y se ve escrito. Progreso «Paso 2 de 4» como encabezado. Cargando y sin red, con «Volver a intentarlo». → 1, 2, 3, 7
- [x] 3. **Riesgo**: el paso se dice con `decir(…, { urgente: true })` y en pantalla lleva icono (oculto al lector) y la palabra «Atención». → 4
- [x] 4. **Zona**: en los pasos con `zona_id`, `<LectorQR anunciarLectura={false} entradaManual={false}>`. Lo leído se dice y se ve escrito. Se puede seguir sin escanear. → 5, 6, 7
- [x] 5. **Final**: «Fin del recorrido», con «Empezar de nuevo» en el mismo botón que «Siguiente» (el foco no se pierde) y el enlace «Volver al inicio». → 8
- [x] 6. **Entrada** desde `/huesped`: enlace «Recorrido guiado» en la botonera del inicio. → alcance
- [x] 7. **Auditoría**: añadir `/huesped/recorrido` a `npm run a11y` (la SPEC-015 la dejó fuera porque estaba pendiente). → 9
- [ ] 8. **Comprobar**: build, pruebas, lint, `pytest`, `ruff`. A mano con teclado, a 320 px y al 200 %. VoiceOver y TalkBack en el móvil sobre Render, que el agente no puede hacer. → 9
  - [x] Build, pruebas (331 en la web, 22 de ellas nuevas; 497 en la API), lint y `ruff`.
  - [x] `npm run a11y`: el recorrido entero solo con teclado, con axe a 1280 y 320 px, reflujo, tamaño de botones y vuelta con Tab en la descripción, los dos pasos con zona y el final. 32 paradas, 808 comprobaciones, 0 fallos.
  - [ ] En el móvil, sobre Render: VoiceOver (iPhone) y TalkBack (Android), con la pantalla tapada, y el escaneo de las etiquetas impresas de la 214.

### Lo comprobado, criterio a criterio

| Criterio | Estado | Cómo |
| --- | --- | --- |
| 1. Empieza por la descripción | Comprobado | Prueba de la pantalla y `npm run a11y`: al abrir se ve y se anuncia la `descripcion_audio` |
| 2. Paso a paso | Comprobado | Pruebas: «Siguiente» y «Atrás» dicen el paso y el foco se queda en el botón pulsado. `npm run a11y` lo recorre con teclado |
| 3. Repetir | Comprobado | Prueba de la pantalla: vuelve a anunciar el paso actual |
| 4. Riesgo | Comprobado | Pruebas: el paso 1 y el 4 van por la región `assertive` y llevan icono y «Atención». `npm run a11y` comprueba la región urgente |
| 5. Confirmar la zona | Comprobado | Pruebas con un lector QR falso: «Correcto. Esta es la mesilla derecha.» |
| 6. Zona equivocada | Comprobado | Pruebas: «Esta es la mesilla izquierda. Busca la mesilla derecha.», y la etiqueta de otra habitación no revela nada |
| 7. Sin escanear | Comprobado | Pruebas: del paso con zona se pasa al siguiente sin leer nada |
| 8. Final | Comprobado | Pruebas: «Fin del recorrido», «Empezar de nuevo» en el mismo botón (el foco no se pierde) y «Volver al inicio» |
| 9. Sin ver la pantalla | **Pendiente** | Pide un iPhone con VoiceOver y un Android con TalkBack sobre Render. El agente no puede hacerlo |

La spec queda `en curso` hasta el criterio 9.

### Cómo probarlo en el móvil

1. Con rol huésped y la estancia `214001` vinculada, en `/huesped` pulsa «Recorrido guiado». **Se oye** la descripción de la habitación.
2. «Siguiente»: **se oye** «Paso 1 de 4…» como urgente, con «Atención» en pantalla. «Repetir» lo vuelve a decir. «Atrás» vuelve a la descripción.
3. En el paso 3, «Abrir lector QR» y lee la etiqueta de la mesilla derecha (`/dev/etiquetas?habitacion=214`): **se oye** «Correcto. Esta es la mesilla derecha.». Con la mesilla izquierda, **se oye** cuál es y cuál buscar.
4. Sigue hasta «Fin del recorrido». «Empezar de nuevo» vuelve a la descripción; «Volver al inicio», a `/huesped`.

### Decisiones al implementar

- **Frases que compone la web.** «Paso 2 de 4», «Atención», «Correcto. Esta es la mesilla derecha», «Esta es la mesilla izquierda. Busca la mesilla derecha», «Esta etiqueta no es de tu habitación», «Fin del recorrido». Ningún endpoint las devuelve y el contrato no se cambia aquí. Siguen el precedente de la SPEC-014 («Esta es la 216. Tu habitación es la 214») y del lector QR: son mensajes de interfaz sobre etiquetas y pasos, montados con los nombres y artículos de las zonas que da `GET /habitaciones/{id}`. Los textos con contenido (`descripcion_audio`, el texto de cada paso, la frase del riesgo) vienen del servidor tal cual.
- **El riesgo no se repite.** En la semilla, el texto del paso ya incluye el riesgo («Atención: la ducha tiene un escalón…»). Se dice el texto del paso, como urgente, y no se añade la `frase` del riesgo detrás.
- **La lógica va en `recorridoGuiado.ts`**, no en `recorrido.ts`: en Windows, que no distingue mayúsculas, `./Recorrido` podría resolverse al archivo de la lógica.
- **«Volver al inicio» está siempre**, debajo de los botones, no solo al final: así nunca hay que recorrer todo para salir.
- **En los extremos no se desactiva ningún botón**: un botón desactivado con el foco encima lo pierde. «Atrás» en la descripción dice «Estás al principio del recorrido».
