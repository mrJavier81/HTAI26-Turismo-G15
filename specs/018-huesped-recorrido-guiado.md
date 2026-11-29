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

- [ ] …
