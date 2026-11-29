---
id: SPEC-012
titulo: "Personal: confirmaciones, cambios justificados y cierre"
estado: en curso
owner: fabian
prioridad: P0
area: web-personal
estimacion: 3h
depende_de: [SPEC-011]
integra_con: [SPEC-005, SPEC-006]
casos_de_uso: [CU-41, CU-42, CU-43, CU-44]
---

# SPEC-012 · Personal: confirmaciones, cambios justificados y cierre

## Para qué

No todo se resuelve con una foto. A veces el detector no ve un objeto, y a veces algo no puede volver a su sitio: una toalla que se retira, una maleta que se aparta del paso. Rosa lo resuelve con un toque y cierra la habitación. Pero la app no le deja cerrar si queda un imprescindible sin confirmar o un camino sin revisar: esa es la garantía que le damos al huésped.

## Alcance

**Entra**

- En cada ítem sin resolver del checklist, dos acciones:
  - **«Hecho»:** confirmación a mano de que está en su sitio.
  - **«Cambio justificado»:** uno de los cinco motivos, con su icono, y la zona nueva si la hay.
- Zonas de paso: un botón «Despejado» por cada una.
- `/personal/intervencion/:id/cierre`:
  - Resumen de lo que queda.
  - Botón «Habitación revisada».
  - Si hay importantes sin resolver, pide un motivo para cada uno, con una lista corta.
- Al cerrar: pantalla con el aviso que ha recibido el huésped, y borrado de las miniaturas del dispositivo.

**No entra**

- Comprobar las zonas de paso con foto (SPEC-021).
- «Sustituir objeto» y «no disponible» de mantenimiento (SPEC-022).

## Criterios de aceptación

1. **Hecho.** Pulsar «Hecho» en un ítem lo deja como «Confirmado a mano».
2. **Justificado.** Elegir «Retirado para lavar» deja el ítem como «Justificado: retirado para lavar». Con «Apartado del paso» se pide la zona nueva.
3. **Imprescindible bloquea.** Con la botella sin confirmar, «Habitación revisada» no cierra y dice «Falta confirmar la botella (imprescindible)».
4. **El bloqueo se explica.** El botón se puede pulsar y enfocar siempre; cuando no se puede cerrar, enseña y anuncia la lista de bloqueos.
5. **Paso bloquea.** Con una zona de paso sin marcar como despejada, no se puede cerrar y se dice cuál.
6. **Importante con motivo.** Con un importante sin resolver, al cerrar se pide un motivo; con el motivo, cierra.
7. **Cerrada.** Al cerrar se enseña «Aviso enviado al huésped» y el texto literal del aviso.
8. **Miniaturas borradas.** Tras cerrar, el almacenamiento del dispositivo no conserva ninguna miniatura de esa intervención.
9. **Sin vuelta atrás.** Las pantallas de entrada y salida de una intervención cerrada dicen que está cerrada y no dejan cambiar nada.
10. **Un toque.** «Hecho» y «Despejado» son un toque. Un cambio justificado, dos o tres.

## Contrato

Consume `POST /intervenciones/{id}/confirmaciones`, `PUT /intervenciones/{id}/pasos/{paso_id}` y `POST /intervenciones/{id}/cerrar`. Las frases de bloqueo y el aviso vienen del servidor.

Motivos y su texto en pantalla:

| `motivo` | Texto | Pide zona nueva |
| --- | --- | --- |
| `retirado_para_lavar` | Retirado para lavar | No |
| `colgado_guardado` | Colgado o guardado | Opcional |
| `apartado_del_paso` | Apartado del paso | Sí |
| `en_reparacion` | En reparación | No |
| `sustituido` | Sustituido | No |

## Notas

- Un botón desactivado con `disabled` no recibe el foco y el lector de pantalla no explica por qué. Mejor un botón siempre activo que, si no se puede cerrar, enseña los bloqueos.
- Motivos para un importante pendiente: «No lo encuentro», «El huésped se lo ha llevado», «Otro».

## Plan y tareas

- [ ] …
