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
- Los objetos personales salen en la ficha como «Objeto personal · no tocar», sin acciones. En el checklist de mantenimiento no salen.
- Mantenimiento no cambia nada de los objetos personales: su captura de entrada solo mueve la referencia de los objetos del hotel.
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
10. **Lo personal no se toca.** Después de una intervención de mantenimiento en la mesilla derecha, la botella del huésped sigue como la dejó limpieza: misma posición, misma situación y misma confirmación. La captura de mantenimiento tampoco crea objetos personales.

## Contrato

Consume los endpoints de intervenciones con `X-Rol: mantenimiento` y `zonas` en el `POST`. «Sustituido» es una confirmación `justificado` con motivo `sustituido`; «No disponible», con motivo `en_reparacion`.

Para la nota hace falta un campo `nota` opcional en el cuerpo de `POST /intervenciones/{id}/confirmaciones`: actualiza el [contrato](CONTRATO.md) en un PR aparte antes de empezar.

Ese PR es el de la rama `contrato/nota-en-confirmaciones`. Añade la `nota` al cuerpo (opcional, 80 caracteres como mucho) y también a `ItemChecklist`, para que quien la escribe la vea en el checklist antes de cerrar.

## Notas

- El filtro de objetos personales para mantenimiento ya está en la ficha (SPEC-003) y en el checklist (SPEC-005, `objetos_que_ve`): la API no manda los personales en el checklist de mantenimiento. Pintarlos ahí como «no tocar» pediría otro cambio de contrato, porque un `ItemChecklist` lleva siempre clase, nivel y posición.
- La frase del aviso evita «nuevo» y «nueva»: «Se ha sustituido el mando; está en…».
- **Por qué mantenimiento no toca lo personal.** Si su captura de entrada moviera la referencia de la botella, la dejaría «sin confirmar» y nadie la confirmaría después, porque no sale en su checklist. Con la SPEC-020, además, esa foto podría mandar al huésped un «He anotado…».
- **La nota le llega al huésped.** Es texto libre del personal, al revés que los motivos del cierre (SPEC-028), que no llegan. Por eso es corta, la frase la compone el servidor y la pantalla enseña la nota antes de cerrar.

## Plan y tareas

- [ ] **0. Contrato**, en su PR (`contrato/nota-en-confirmaciones`): `nota` en el cuerpo de la confirmación `justificado` y en `ItemChecklist`. Cuando esté en `develop`, se trae a esta rama.
- [ ] **1. Lógica de la API** (`dominio/intervencion.py`, `dominio/comparacion.py`): la nota pasa de la confirmación al ítem y al cierre; con rol de mantenimiento, fijar la referencia solo mueve objetos del hotel y no crea personales. Pruebas con pytest: criterios 5, 6, 9 y 10.
- [ ] **2. El aviso** (`dominio/textos.py`): «Mantenimiento ha terminado a las 16:05. Se ha sustituido el mando; está en la mesilla derecha, delante a la izquierda. El teléfono no está disponible: vuelve mañana.» Limpieza sigue igual. Pruebas: criterios 7 y 9.
- [ ] **3. Pruebas de los endpoints** (`tests/test_intervenciones.py`): la intervención se crea solo con las zonas elegidas, las capturas fuera de ellas dan 404, el checklist de mantenimiento no trae personales y el cierre exige las zonas de paso. Criterios 1, 2, 4 y 8.
- [ ] **4. Web, elegir zonas** (`VistaFicha.tsx`, `FichaHabitacion.tsx`): con rol de mantenimiento, un grupo de casillas con las zonas antes de «Empezar», de 56 px. Sin ninguna marcada, un error unido al grupo con `aria-describedby`. Criterio 1.
- [ ] **5. Web, las dos acciones** (`Cierre.tsx`, `confirmaciones.ts`): con rol de mantenimiento, los objetos del hotel llevan «Sustituido», de un toque, y «No disponible», con un campo de nota opcional y etiqueta visible. Limpieza conserva sus cinco motivos. Criterios 5, 6 y 9.
- [ ] **6. Mock** (`web/src/api/mock.ts`): las zonas al crear la intervención, el checklist de mantenimiento sin personales y la nota. Para `npm run a11y` y para la demo sin API.
- [ ] **7. Comprobación:** `pytest`, `ruff check .`, `npm test`, `npm run lint`, `npm run build` y `npm run a11y`. Recorrido a mano con rol de mantenimiento, con teclado y con la pestaña de red (criterios 3 y 4). Lo que pida un móvil o un lector de pantalla se dice en el PR.
