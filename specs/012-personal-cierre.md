---
id: SPEC-012
titulo: "Personal: confirmaciones, cambios justificados y cierre"
estado: hecha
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
  - **Desde la [SPEC-028](028-motivos-al-huesped.md), el servidor reconoce las dos primeras por su texto.** Con ellas, el huésped oye «No se ha encontrado…» en vez de «No se ha podido confirmar…». Si se cambian en `confirmaciones.ts`, hay que cambiarlas también en `ETIQUETAS_NO_ENCONTRADO` de `api/app/dominio/textos.py`; una prueba de la API falla si no coinciden.

## Plan y tareas

- [x] **Lógica pura con pruebas** (`personal/confirmaciones.ts`): los cinco motivos con su texto, su icono y si piden zona; la palabra del estado con su motivo («Justificado: retirado para lavar»); qué ítems siguen sin resolver y cuáles piden motivo; el cuerpo de `cerrar`; los anuncios. Criterios 2, 6 y 10.
- [x] **Mock** (`api/mock.ts`): `confirmar`, `marcarPaso` y `cerrar`. Recuerda las confirmaciones y los pasos de cada intervención y da los bloqueos con las frases fijas de la API. `cerrar` responde 409 con `bloqueos`, o cierra con un aviso fijo.
- [x] **Pantalla** (`personal/Cierre.tsx`): carga como la captura de salida. Los objetos sin resolver, con su `instruccion`, «Hecho» y «Cambio justificado» (el motivo y, si toca, la zona, sin botón de guardar). Las zonas de paso, con su estado y «Despejado». «Habitación revisada», siempre activo: enseña y anuncia los bloqueos, pide el motivo de cada importante o cierra. Al cerrar, «Aviso enviado al huésped» con el texto del servidor y el borrado de las miniaturas. Criterios 1 a 8 y 10.
- [x] **Entrada y salida cerradas** (`personal/CapturaEntrada.tsx`, `personal/CapturaSalida.tsx`): las dos dicen que la intervención está cerrada, no dejan cambiar nada y borran las miniaturas que queden. Criterio 9.
- [x] **Estilos** (`personal/personal.css`): a 320 px sin scroll horizontal y con botones de 56 px o más.
- [x] **Pruebas de pantalla** (`Cierre.test.tsx`) contra el mock, y los casos de intervención cerrada en las pruebas de entrada y de salida.
- [x] **Comprobar**: pruebas, lint y build. El bucle entero contra la API real en local, a 320 px y con teclado. Con lector de pantalla: los anuncios (criterio 4).
  - [x] Pruebas (297 en la web y 458 en la API), lint, `ruff` y build.
  - [x] Con la API real en local y la build servida a un Chrome sin ventana, manejado por un guion a 320 px. La habitación se prepara por la API: entrada fijada y una salida en la que solo se ve el mando. «Hecho» deja la botella en «Confirmado a mano» (1); «Retirado para lavar» deja el vaso en «Justificado: retirado para lavar» y «Apartado del paso» pide la zona antes de mandar nada (2); con la botella y las dos zonas de paso sin confirmar, «Habitación revisada» no cierra, enseña las tres frases del servidor y la región `aria-live` urgente las recibe (3, 4 y 5); con el teléfono sin resolver pide el motivo y, con él, cierra (6); el texto en pantalla es idéntico al aviso que devuelve `GET /estancias/est-demo/avisos` al huésped (7); la miniatura guardada en IndexedDB antes de cerrar ya no está después (8); `/entrada`, `/salida` y `/cierre` de la intervención cerrada lo dicen y no tienen ningún botón (9). Sin scroll horizontal a 320 px ni a 640 px, y todos los controles de 56 px o más, también con los motivos y las zonas desplegados (10). Las seis escrituras del navegador a la API llevan solo JSON.
  - [x] Con teclado, en ese mismo Chrome: el foco llega al `<h1>`; Tab alcanza los quince controles en el orden del documento, con el contorno de 3 px, sin trampa y sin barras fijas que lo tapen; «Hecho», los motivos, las zonas y «Despejado» se activan con Intro o Espacio y el motivo del cierre se elige con Espacio; al resolver un ítem el foco se queda en él, al cerrar sin motivo va a la pregunta y al cerrar va a «Aviso enviado al huésped».
  - [x] Con lector de pantalla (Fabián): los anuncios se oyen (criterio 4).

**Sin comprobar:** que los botones se pulsan bien con el dedo en un móvil (en Chrome miden 56 px o más), TalkBack en Android y Render, que despliega desde `develop` después del merge. Lo primero queda para la auditoría de la SPEC-015.

**Decisiones tomadas:**

- **Las confirmaciones van solo en `/cierre`.** El checklist de `/salida` no cambia: allí se hacen las fotos y aquí se resuelve lo que la foto no resuelve. Es la ruta que el contrato llama «Confirmaciones y cierre».
- **«Otro» va sin texto libre.** El motivo de un importante pendiente se manda con la etiqueta elegida. Un campo libre dejaría escribir datos que no se deben guardar y suma toques.
- **Sin diálogo de confirmación.** La pantalla de cierre es la revisión previa que pide WCAG 3.3.4 y «Habitación revisada» es la confirmación. Junto al botón se dice que el huésped recibe el aviso y que ya no se podrá cambiar nada.
- **Un toque equivocado no se deshace.** Solo tienen acciones los ítems sin resolver, y la API no tiene «deshacer». Queda como límite conocido.
- **El aviso no sobrevive a una recarga.** Al recargar `/cierre` después de cerrar, la pantalla dice que la intervención está cerrada, sin el texto del aviso: el personal no puede leer los avisos por la API y el texto no se guarda en el dispositivo.
- **El mock gana algo de lógica.** Recuerda las confirmaciones y los pasos y calcula los bloqueos, para que las pruebas de pantalla cubran los criterios 3 a 6. Sigue sin comparar detecciones, y su aviso de cierre es fijo.
- **Se toca `CapturaEntrada.tsx`** (SPEC-010, ya hecha): solo para que diga que la intervención está cerrada. Lo pregunta al checklist y solo cuando la ficha no tiene esa intervención abierta.
- **Se ven todos los ítems, no solo los que quedan.** Así el ítem resuelto enseña su estado nuevo («Confirmado a mano», «Justificado: …»). Solo los que siguen sin resolver llevan botones.
- **Los bloqueos se ven antes de pulsar.** Son el «resumen de lo que queda», con las frases del servidor. Al pulsar «Habitación revisada» sin poder cerrar pasan a ser un error, con su icono, y se anuncian.
- **El motivo de un importante se pregunta desde el principio,** en el apartado «Cierre», con tres opciones. Si se pulsa «Habitación revisada» sin elegirlo, no cierra, lo dice junto a la pregunta y lleva el foco a ella.
- **El foco se mueve cuando si no se perdería.** Al resolver un ítem o una zona de paso desaparecen sus botones y el foco pasa al propio ítem. Lo demás se anuncia sin moverlo.
- **Al cerrar, la pantalla mira que no quede nada guardado** de la intervención y lo dice; si no se ha podido borrar, también.
- **La lógica pura es `confirmaciones.ts`, no `cierre.ts`.** Junto a `Cierre.tsx` se confundirían en Windows y macOS, que no distinguen mayúsculas en los nombres de archivo.
