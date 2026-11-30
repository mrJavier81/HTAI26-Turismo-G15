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
- **Con la SPEC-020 dentro.** Al fijar la referencia, la SPEC-020 anota en el perfil lo que ha visto la captura. Para mantenimiento solo cuentan los objetos del hotel: lo personal no lo ha mirado, y lo que hubiera anotado de antes no vale como visto. Sin esto, si el huésped deshacía un «He anotado…», una visita de mantenimiento a esa zona se lo volvía a anotar. Los objetos del hotel de su zona sí se anotan. Una prueba de la SPEC-020 (`test_perfil_actualizado.py`) usaba mantenimiento para comprobar que solo se anota la zona de la intervención, y esperaba que anotara el cepillo: ahora usa limpieza con una zona y comprueba lo mismo.
- **La nota le llega al huésped.** Es texto libre del personal, al revés que los motivos del cierre (SPEC-028), que no llegan. Por eso es corta, la frase la compone el servidor y la pantalla enseña la nota antes de cerrar. La nota solo se guarda con «No disponible»: con otro motivo, la API la ignora.
- **El `id` de lo personal decía la clase.** La ficha de mantenimiento no mandaba la clase de la botella, pero sí su `id`, `obj-botella`, que se ve igual en la pestaña de red. Ahora, a mantenimiento y a recepción, lo personal les llega con un `id` que no dice nada (`personal-1`). Es código de la SPEC-003; la web solo lo usa para distinguir filas.
- **«Sustituido» y «No disponible» salen también en un objeto «En su sitio».** Si la foto de salida ve el mando en su tercio, el ítem ya está resuelto y limpieza no le ofrece nada. Pero ese mando puede ser el que se acaba de cambiar, y eso solo lo sabe quien lo ha cambiado: mantenimiento conserva sus dos botones hasta que confirma a mano.
- **Dónde está lo sustituido.** El aviso dice dónde lo vio la captura de salida. Si no lo vio, dice su sitio de referencia. Si lo vio en otro tercio, ese pasa a ser su sitio: al huésped no se le dice un sitio en el que no está.
- **Al escanear la puerta se oye lo mismo que en el aviso,** también tras un cierre de mantenimiento (`resumen_voz`). Queda una limitación que ya existía: el resumen cuenta solo la última intervención. Si mantenimiento revisa una zona y no cambia nada, se oye «Todo en su sitio», aunque limpieza hubiera cerrado antes con un objeto sin encontrar en otra zona. Lo de ese objeto se sigue oyendo al preguntar por él.

## Plan y tareas

- [x] **0. Contrato**, en su PR (#48, `contrato/nota-en-confirmaciones`): `nota` en el cuerpo de la confirmación `justificado` y en `ItemChecklist`. Ya está en `develop` y `develop` está traído a esta rama.
- [x] **1. Lógica de la API** (`dominio/intervencion.py`, `dominio/comparacion.py`): la nota pasa de la confirmación al ítem y al cierre; con rol de mantenimiento, fijar la referencia solo mueve objetos del hotel y no crea personales. Pruebas con pytest: criterios 5, 6, 9 y 10.
- [x] **2. El aviso** (`dominio/textos.py`): «Mantenimiento ha terminado a las 16:05. Se ha sustituido el mando; está en la mesilla derecha, delante a la izquierda. El teléfono no está disponible: vuelve mañana.» Limpieza sigue igual. Pruebas: criterios 7 y 9.
- [x] **3. Pruebas de los endpoints** (`tests/test_mantenimiento.py`): la intervención se crea solo con las zonas elegidas, las capturas fuera de ellas dan 404, ni la ficha ni el checklist de mantenimiento dicen qué es lo personal y el cierre exige las zonas de paso. Criterios 1, 2, 4 y 8.
- [x] **4. Web, elegir zonas** (`VistaFicha.tsx`, `FichaHabitacion.tsx`): con rol de mantenimiento, un grupo de casillas con las zonas antes de «Empezar», de 56 px. Sin ninguna marcada, un error unido a las casillas con `aria-describedby`. Criterio 1.
- [x] **5. Web, las dos acciones** (`Cierre.tsx`, `mantenimiento.ts`): con rol de mantenimiento, los objetos del hotel llevan «Sustituido», de un toque, y «No disponible», con un campo de nota opcional y etiqueta visible. Limpieza conserva sus cinco motivos. Criterios 5, 6 y 9.
- [x] **6. Mock** (`web/src/api/mock.ts`): las zonas al crear la intervención, la ficha y el checklist de mantenimiento sin lo personal, la nota y el aviso. Para `npm run a11y` y para la demo sin API.
- [x] **7. Comprobación,** repetida con `develop` dentro (contrato y SPEC-020): `pytest` (635), `ruff check .`, `npm test` (438), `npm run lint`, `npm run build` y `npm run a11y`, que ahora recorre mantenimiento solo con teclado (43 paradas, 0 fallos). Los diez criterios, además, en un navegador contra la API de verdad, mirando lo que viaja por la red.

- [x] **8. La ficha con lector de pantalla** (Fabián, 30 de noviembre de 2026): las casillas de zonas y «Empezar», con VoiceOver en un iPhone y con TalkBack en un Android, en la web que Render despliega para el PR.
- [ ] **9. El cierre con lector de pantalla.** Pendiente de Render: ver abajo.

## Prueba pendiente: el cierre con lector de pantalla

Los diez criterios están comprobados con pruebas y en un navegador contra la API de esta rama. Falta oír el cierre de mantenimiento con un lector de pantalla, y eso pide Render desde `develop`: la web que Render despliega para el PR usa la API de `develop`, que no tiene la parte de servidor de esta spec hasta que el PR se fusione. Ahí los botones funcionan, pero la nota no vuelve en el ítem y el aviso sale con la frase de antes.

Después del merge, en la web de `develop`, una vez con VoiceOver en Safari y otra con TalkBack en Chrome. Si hay una intervención abierta, ciérrala antes o reinicia la demo (`POST /dev/reiniciar`, avisando en el grupo).

1. Entra como «Mantenimiento», abre la 214, marca «Mesilla derecha» y «Escritorio» y pulsa «Empezar».
2. En la entrada, en cada zona: «Sin foto: añadir a mano», «Añadir objeto» y «Aceptar». El mando, «Delante a la izquierda» en la mesilla derecha; el teléfono, «A la izquierda» en el escritorio. Después, «Fijar referencia» y «Empezar la captura de salida».
3. En la salida, repite solo la mesilla derecha, con el mando en la misma casilla. Pulsa «Ir al cierre».
4. **Se oye** «Confirmaciones y cierre». El mando está «En su sitio» y tiene dos botones: «Sustituido: mando» y «No disponible: mando». El teléfono está «Pendiente» y tiene cuatro. Los iconos no se leen.
5. Abre «Cambio justificado» del teléfono. **Se oyen** tres motivos, sin «En reparación» ni «Sustituido». Ciérralo.
6. Pulsa «Habitación revisada». **Se oye** que no se puede cerrar y que faltan las zonas de paso.
7. Pulsa «Sustituido» en el mando. **Se oye** «Mando: justificado, sustituido. 1 de 2 en su sitio», y el foco se queda en el mando.
8. Pulsa «No disponible» en el teléfono. **Se oye** que se despliega y, después, el campo «Nota para el huésped (opcional)» con su ayuda. Escribe «vuelve mañana» y pulsa «Marcar como no disponible». **Se oye** «Teléfono: justificado, no disponible. 2 de 2 en su sitio» y, al recorrer el ítem, «Nota para el huésped: vuelve mañana».
9. Pulsa «Despejado» en las dos zonas de paso y «Habitación revisada». **Se oye** «Aviso enviado al huésped» y el aviso: «Mantenimiento ha terminado a las… Se ha sustituido el mando; está en la mesilla derecha, delante a la izquierda. El teléfono no está disponible: vuelve mañana».

Con los nueve pasos bien en los dos lectores, `estado: hecha`.
