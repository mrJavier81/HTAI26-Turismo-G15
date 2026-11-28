---
id: SPEC-011
titulo: "Personal: captura de salida y checklist"
estado: en curso
owner: fabian
prioridad: P0
area: web-personal
estimacion: 4h
depende_de: [SPEC-010]
integra_con: [SPEC-005, SPEC-006]
casos_de_uso: [CU-38, CU-39, CU-40]
---

# SPEC-011 · Personal: captura de salida y checklist

## Para qué

Es el momento central de la demo. Rosa ha terminado de limpiar y ha movido cosas; vuelve a hacer una foto por zona y la app le dice qué está en su sitio y qué no, y dónde va cada cosa. Recoloca, repite la foto y el ítem pasa a verde.

## Alcance

**Entra**

- `/personal/intervencion/:id/salida`: el checklist agrupado por zona.
- Cada ítem con su estado en icono y texto: Pendiente, En su sitio, Movido, Falta, Confirmado a mano, Justificado.
- En los movidos y en los que faltan, la `instruccion` que da el servidor y la miniatura de la zona como estaba al entrar.
- Capturar o volver a capturar una zona con `<PasoZona>`. El checklist se actualiza con la respuesta.
- Progreso: «4 de 6 en su sitio».
- Los imprescindibles, destacados y primero dentro de su zona.
- Botón para ir al cierre (SPEC-012).

**No entra**

- «Hecho», cambios justificados, zonas de paso y cierre (SPEC-012).
- Comparar en la web: el checklist viene siempre del servidor.

## Criterios de aceptación

1. **Todo pendiente.** Recién fijada la referencia, todos los ítems salen en Pendiente.
2. **Se marca sola.** Capturar una zona con todo en su sitio pasa sus ítems a «En su sitio» sin tocar nada más.
3. **Movido en la zona.** Con un objeto en otro tercio, el ítem sale Movido con su instrucción y la miniatura de entrada.
4. **Movido a otra zona.** Con el mando en el escritorio, el ítem del mando dice dónde está y dónde va.
5. **Recolocar.** Tras colocar el objeto y repetir la foto de la zona, el ítem pasa a «En su sitio».
6. **Sin depender del color.** Cada estado tiene su icono y su palabra.
7. **Se anuncia.** Cada cambio de estado se anuncia: «Mando: en su sitio».
8. **Progreso.** El contador coincide con los ítems en «En su sitio», «Confirmado a mano» o «Justificado».
9. **Reanudar.** Recargar la página conserva el checklist.
10. **Con guantes.** A 320 px de ancho, sin scroll horizontal y con botones de 56 px o más.

## Contrato

Consume `PUT /intervenciones/{id}/salida/{zona_id}` y `GET /intervenciones/{id}/checklist`. Usa `<PasoZona>` y las miniaturas de SPEC-010.

## Notas

- Si la miniatura no existe (otro dispositivo, o se ha borrado el almacenamiento), el ítem se enseña sin ella.
- El mock del cliente necesita dos o tres checklists fijos para trabajar sin la API: todo pendiente, uno movido, todo en su sitio.

## Plan y tareas

- [ ] …
