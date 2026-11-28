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

- [x] **Lógica pura con pruebas** (`personal/checklist.ts`): icono y palabra de cada estado, los ítems agrupados por su zona esperada (en el orden de la habitación y con los imprescindibles primero), el contador de progreso y qué se anuncia al comparar el checklist anterior con el nuevo. Criterios 6, 7 y 8.
- [x] **Mock** (`api/mock.ts`): `checklist` y `capturarSalida` con tres checklists fijos (todo pendiente, mando movido al escritorio, todo en su sitio); `fijarEntrada` devuelve el de todo pendiente.
- [x] **Pantalla** (`personal/CapturaSalida.tsx`): carga la habitación como la entrada y el checklist con `GET checklist`. Progreso, `<PasoZona>`, el checklist por zona con la `instruccion` del servidor y la miniatura de entrada en los movidos y los que faltan, y el botón «Ir al cierre». Criterios 1 a 5 y 9.
- [x] **Estilos** (`personal/personal.css`): el checklist a 320 px sin scroll horizontal y con los botones del personal. Criterio 10.
- [x] **Prueba de pantalla** (`CapturaSalida.test.tsx`) contra el mock: todo pendiente, capturar una zona, mando movido, repetir y pasa a su sitio, recargar.
- [ ] **Comprobar**: pruebas, lint y build. Criterios 2 a 5 contra la API real en local, colocando los objetos con «Sin foto: añadir a mano». 320 px y 200 % de zoom en el navegador. Con un móvil en la vista previa de Render: lector de pantalla (criterio 7) y botones con el dedo (criterio 10).
  - [x] Pruebas (254 en la web), lint y build.
  - [x] Con la API real en local y Chrome a 320 px, recorriendo la pantalla con «Sin foto: añadir a mano»: todo pendiente (1); el lavabo pasa a «En su sitio» (2); el mando en otro tercio sale Movido con «Mando: está detrás a la derecha. Va delante a la izquierda.» y la miniatura (3); sin el mando sale Falta y, al verlo en el escritorio, «Mando: está en el escritorio. Va en la mesilla derecha, delante a la izquierda.» (4); al repetir la foto con el mando en su sitio pasa a «En su sitio» (5); la región `aria-live` recibe «Mando: en su sitio. 5 de 5 en su sitio.» (7); el contador coincide (8); al recargar sigue igual (9); sin scroll horizontal a 320 px ni a 640 px y todos los botones de 56 px o más (10). Las cinco capturas solo suben el JSON de las detecciones.
  - [ ] En el móvil, ya en Render: lo de abajo.

### Pendiente de comprobar en Render

Queda `en curso` hasta hacerlo.

1. **Criterio 7.** Con VoiceOver (iPhone) o TalkBack (Android), capturar una zona en la salida: se oye el anuncio («Vaso: en su sitio. … 2 de 5 en su sitio.») sin tocar nada más. En el navegador solo se ha visto que el texto llega a la región `aria-live`.
2. **Criterio 3, con foto de verdad.** Hacer la entrada con la cámara y, en la salida, mover un objeto: el ítem movido enseña la miniatura de la foto de entrada. En local se ha probado con una miniatura puesta a mano en el almacén del navegador.
3. **Criterio 10, con el dedo.** Los botones se pulsan bien en el móvil. Medidos, todos tienen 56 px o más.
4. **Teclado.** En un navegador de escritorio, recorrer la pantalla con Tab: todo se alcanza y el foco se ve. Todos los controles son `<button>` y enlaces nativos, pero el recorrido no se ha hecho a mano.

**Decisiones tomadas:**

- **Secuencia del mock.** La primera captura de salida de la mesilla derecha devuelve el mando movido al escritorio; repetirla lo pone en su sitio. Las demás zonas salen bien a la primera. Los ítems fijos son mando, teléfono y vaso, más la botella (imprescindible) en la mesilla derecha y el cepillo en el lavabo. El mock no compara nada: no mira las detecciones que recibe.
- **`<PasoZona>` no cambia.** Para repetir una zona se escanea su etiqueta o se elige en la lista, que ya dice «capturada, repetir».
- **Anuncios.** «Mando: en su sitio» lo compone la web con el nombre y la palabra del estado: es una pantalla del personal, no una frase para el huésped. En movido y falta se anuncia la `instruccion` del servidor. Va un solo anuncio por captura, con todos los cambios (los imprescindibles primero, como en la pantalla) y el progreso; si nada cambia, lo dice.
- **«Ir al cierre» siempre activo.** Qué bloquea el cierre lo decide la SPEC-012. Encima del botón, una frase dice qué queda: las zonas con algún ítem pendiente y, si algo no está en su sitio, que se resuelve en el cierre. Una zona sin objetos que seguir (en la demo, la mesilla izquierda) no se pide: la API no exige capturarla en la salida.
- **Solo se destaca el imprescindible.** Lleva su etiqueta, con icono y palabra, y va primero en su zona. Los importantes van sin etiqueta: los secundarios no salen en el checklist, así que no hay de qué distinguirlos.
- **La miniatura de la salida no se guarda.** Solo hace falta la de entrada, que es la guía.
