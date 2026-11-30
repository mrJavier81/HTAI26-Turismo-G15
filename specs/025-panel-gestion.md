---
id: SPEC-025
titulo: Panel de gestión mínimo
estado: hecha
owner: javi
prioridad: P2
area: web
estimacion: 3h
depende_de: [SPEC-003]
integra_con: [SPEC-006]
casos_de_uso: [CU-08, CU-09]
---

# SPEC-025 · Panel de gestión mínimo

## Para qué

Marta, en recepción, da de alta una estancia con Mi Sitio, le asigna habitación y ve cómo va: cuándo se revisó por última vez y qué avisos ha recibido el huésped. Ve los objetos por su nombre genérico y nada más.

En la demo sirve para enseñar de dónde sale el código de estancia y qué ve el hotel.

## Alcance

**Entra**

- `/gestion`, pensada para pantalla de escritorio.
- Crear una estancia: habitación y fechas. Devuelve el código de seis cifras.
- Lista de estancias con su estado, la última intervención, cuántos objetos hay por nivel y el número de avisos.

**No entra**

- Editar el plano, las zonas, los riesgos o el recorrido de una habitación (fase 0 de la propuesta).
- Imprimir la ficha en braille o letra grande (CU-11).
- Atender peticiones de ayuda (CU-10).
- El detalle de una estancia: no da tiempo antes de la entrega. La lista ya enseña cuántos objetos por nivel y cuántos avisos.

## Criterios de aceptación

1. Crear una estancia devuelve un código de seis cifras, que no usa otra estancia, con el que el huésped puede vincular.
2. El panel no enseña ningún alias ni dato que el huésped no haya enviado al hotel: solo cuántos objetos por nivel y cuántos avisos, sin perfil, posiciones ni texto de avisos. La API lo filtra antes de responder.
3. Solo se entra con rol de recepción: la API responde 403 a cualquier otro rol y la pantalla lo dice y lleva a la portada.
4. Las fechas mal escritas o al revés dan un error que dice cómo arreglarlo, unido a su campo y sin borrar lo escrito.

## Contrato

`POST /estancias` y `GET /estancias`, solo para recepción ([contrato, §6 «Recepción»](CONTRATO.md#recepción--spec-025)). Se cambió en el PR #51, aparte.

## Notas

- Es la única pantalla de escritorio; el resto se diseñan para móvil.
- Las fechas van en campos de texto (año-mes-día) y no en `type="date"`: el selector de fecha de Chrome parte el campo en día, mes y año, y la auditoría de teclado fallaba por el orden del foco.
- Las estancias creadas viven en memoria, como el resto de la API: `POST /dev/reiniciar` o reiniciar la API las borra.

## Plan y tareas

Con 1:30 h hasta la entrega, se recorta: la lista de estancias ya enseña lo que iba en el detalle (número de objetos por nivel y de avisos). El detalle de una estancia pasa a «No entra».

**PR de contrato** (#51, aparte, primero):

- [x] `CONTRATO.md` §6: `POST /estancias` → 201 `RespuestaCrearEstancia`, y `GET /estancias` → `ResumenEstancia[]`. Solo `X-Rol: recepcion`; el resto, 403. §7 concreta qué ve recepción.
- [x] Los mismos tipos en `web/src/contrato/tipos.ts` y `api/app/contrato.py` (`test_contrato.py` pasa).

**PR de la spec:**

1. [x] API: `Almacen.estancias()` y `api/app/rutas/recepcion.py`, con código libre (habitación + contador). `api/tests/test_recepcion.py`.
2. [x] Cliente: `crearEstancia()` y `estancias()` en real y mock. `web/src/api/mock.recepcion.test.ts`.
3. [x] `/gestion` en `web/src/gestion/`: formulario con etiquetas visibles y errores unidos a su campo; el código se anuncia por `anunciar()` cifra a cifra y se ve grande. Debajo, la lista de estancias en tarjetas (no tabla, para que no haya scroll horizontal a 320 px). Con otro rol, lo dice y enlaza a la portada.
4. [x] `PanelRecepcion.test.tsx`, y el panel añadido a `npm run a11y`.
5. [x] Build, test, lint, pytest y ruff.

## Comprobación

| Criterio | Cómo |
| --- | --- |
| 1 | `test_crear_una_estancia_devuelve_un_codigo_con_el_que_se_vincula` crea, vincula como huésped con ese código y lee el estado. `test_cada_estancia_tiene_un_codigo_distinto`. En el mock, `mock.recepcion.test.ts` |
| 2 | `test_el_resumen_cuenta_sin_ensenar_nada_del_huesped`: el resumen solo tiene `estancia`, `codigo`, `ultima_intervencion`, `objetos` y `avisos`, y no lleva el texto de los avisos ni posiciones. La pantalla, en `PanelRecepcion.test.tsx` |
| 3 | `test_solo_recepcion_crea_y_lista` (huésped, limpieza y mantenimiento: 403) y `test_sin_rol_da_401`. La pantalla con rol de limpieza no enseña el formulario ni pide la lista |
| 4 | `test_fechas_mal_dan_422_y_dicen_como_arreglarlo` y la prueba de pantalla del error (unido con `aria-describedby`, foco de vuelta, anunciado y sin borrar lo escrito) |
| Accesibilidad | `npm run a11y`: 0 fallos en las dos paradas nuevas (axe, teclado, foco visible, sin scroll horizontal a 320 px y 200 %) |

**Sin comprobar:** el recorrido con un lector de pantalla de verdad (NVDA o VoiceOver) y en Render: se hace después del merge.

## Desvíos

- El detalle de una estancia pasa a «No entra» (ver «Plan y tareas»).
- Fechas en texto y no `type="date"` (ver «Notas»).
