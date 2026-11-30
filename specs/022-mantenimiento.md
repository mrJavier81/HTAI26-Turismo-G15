---
id: SPEC-022
titulo: "Mantenimiento: sustituir un objeto y avisar"
estado: en curso
owner: fabian
prioridad: P1
area: web-personal
estimacion: 3h
depende_de: [SPEC-005, SPEC-012]
integra_con: [SPEC-006, SPEC-009]
casos_de_uso: [CU-46, CU-47, CU-48]
---

# SPEC-022 · Mantenimiento: sustituir un objeto y avisar

## Para qué

Las bases piden que el servicio funcione también tras una reparación. Javi cambia el mando que no funciona, deja el nuevo en el mismo sitio y Lucía recibe: «Mantenimiento ha terminado a las 16:05. Se ha sustituido el mando; está en la mesilla derecha, delante a la izquierda».

Reutiliza las pantallas de limpieza. Lo propio de mantenimiento es que solo captura las zonas en las que trabaja, que no ve los objetos personales y que tiene dos acciones más.

## Alcance

**Entra**

- Con rol de mantenimiento, al empezar la intervención se eligen las zonas en las que se va a trabajar.
- La captura de entrada y la de salida cubren solo esas zonas.
- Dos acciones en los ítems de objetos del hotel:
  - **«Sustituido»:** el objeto es nuevo y está en el mismo sitio.
  - **«No disponible»:** se retira para repararlo, con una nota opcional («vuelve mañana»).
- Los objetos personales salen como «Objeto personal · no tocar», sin acciones.
- El aviso de cierre de mantenimiento, con lo sustituido y lo no disponible.

**No entra**

- Abrir y asignar incidencias.
- Incidencia por etiqueta ilegible (CU-45).
- Detectar que un mueble movido bloquea un paso: lo cubre SPEC-021 si el paso está entre las zonas revisadas.

## Criterios de aceptación

1. **Elegir zonas.** Con rol de mantenimiento, «Empezar» pide elegir zonas y la intervención se crea solo con esas.
2. **Solo esas.** Las capturas y el checklist cubren solo las zonas elegidas.
3. **Personales ocultos.** En la ficha y en el checklist de mantenimiento, los objetos personales no enseñan clase, nivel ni posición.
4. **Personales en la respuesta.** La respuesta de la API para mantenimiento tampoco trae esos campos (se ve en la pestaña de red).
5. **Sustituido.** Marcar el mando como «Sustituido» y capturar la zona con un mando en su tercio deja el ítem resuelto.
6. **No disponible.** Marcar el teléfono como «No disponible» con la nota «vuelve mañana» lo deja justificado.
7. **Aviso.** Al cerrar, el aviso empieza por «Mantenimiento ha terminado a las 16:05.» y dice qué se ha sustituido y dónde está, y qué no está disponible con su nota.
8. **Zonas de paso.** El cierre exige confirmar las zonas de paso igual que en limpieza.
9. **Limpieza no cambia.** Con rol de limpieza, todo sigue como antes de esta spec.

## Contrato

Consume los endpoints de intervenciones con `X-Rol: mantenimiento` y `zonas` en el `POST`. «Sustituido» es una confirmación `justificado` con motivo `sustituido`; «No disponible», con motivo `en_reparacion`.

Para la nota hace falta un campo `nota` opcional en el cuerpo de `POST /intervenciones/{id}/confirmaciones`: actualiza el [contrato](CONTRATO.md) en un PR aparte antes de empezar.

## Notas

- El filtro de objetos personales para mantenimiento ya está en la ficha (SPEC-003). Aquí hay que aplicarlo también al checklist.
- La frase del aviso evita «nuevo» y «nueva»: «Se ha sustituido el mando; está en…».

## Plan y tareas

- [ ] …
