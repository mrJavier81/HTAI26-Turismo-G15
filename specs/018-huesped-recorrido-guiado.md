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

- [ ] 1. **Lógica pura** en `web/src/huesped/recorrido.ts`, con pruebas: los pasos ordenados por `orden`, un cursor que va de la descripción (antes del paso 1) al final (después del último), «Siguiente» y «Atrás» sin salirse, lo que se dice en cada punto («Paso 2 de 4. Sigue recto…»), si el paso tiene riesgo, y qué responder al escanear en un paso con zona: la correcta, otra zona de la habitación, una etiqueta que no es de zona y una de otra habitación. → 1, 2, 3, 4, 5, 6, 7, 8
- [ ] 2. **Pantalla** `/huesped/recorrido`: saca la habitación de la estancia vinculada con `GET /habitaciones/{id}`. Al abrir dice y enseña la descripción. Botones «Atrás», «Repetir» y «Siguiente», siempre los mismos, para que el foco se quede en el que se ha pulsado; el paso nuevo se dice con `decir` y se ve escrito. Progreso «Paso 2 de 4» como encabezado. Cargando y sin red, con «Volver a intentarlo». → 1, 2, 3, 7
- [ ] 3. **Riesgo**: el paso se dice con `decir(…, { urgente: true })` y en pantalla lleva icono (oculto al lector) y la palabra «Atención». → 4
- [ ] 4. **Zona**: en los pasos con `zona_id`, `<LectorQR anunciarLectura={false} entradaManual={false}>`. Lo leído se dice y se ve escrito. Se puede seguir sin escanear. → 5, 6, 7
- [ ] 5. **Final**: «Fin del recorrido», con «Empezar de nuevo» en el mismo botón que «Siguiente» (el foco no se pierde) y el enlace «Volver al inicio». → 8
- [ ] 6. **Entrada** desde `/huesped`: enlace «Recorrido guiado» en la botonera del inicio. → alcance
- [ ] 7. **Auditoría**: añadir `/huesped/recorrido` a `npm run a11y` (la SPEC-015 la dejó fuera porque estaba pendiente). → 9
- [ ] 8. **Comprobar**: build, pruebas, lint, `pytest`, `ruff`. A mano con teclado, a 320 px y al 200 %. VoiceOver y TalkBack en el móvil sobre Render, que el agente no puede hacer. → 9

### Decisiones al implementar

- **Frases que compone la web.** «Paso 2 de 4», «Atención», «Correcto. Esta es la mesilla derecha», «Esta es la mesilla izquierda. Busca la mesilla derecha», «Esta etiqueta no es de tu habitación», «Fin del recorrido». Ningún endpoint las devuelve y el contrato no se cambia aquí. Siguen el precedente de la SPEC-014 («Esta es la 216. Tu habitación es la 214») y del lector QR: son mensajes de interfaz sobre etiquetas y pasos, montados con los nombres y artículos de las zonas que da `GET /habitaciones/{id}`. Los textos con contenido (`descripcion_audio`, el texto de cada paso, la frase del riesgo) vienen del servidor tal cual.
- **El riesgo no se repite.** En la semilla, el texto del paso ya incluye el riesgo («Atención: la ducha tiene un escalón…»). Se dice el texto del paso, como urgente, y no se añade la `frase` del riesgo detrás.
- **En los extremos no se desactiva ningún botón**: un botón desactivado con el foco encima lo pierde. «Atrás» en la descripción dice «Estás al principio del recorrido».
