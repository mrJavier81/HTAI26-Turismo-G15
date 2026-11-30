---
id: SPEC-025
titulo: Panel de gestión mínimo
estado: en curso
owner: javi
prioridad: P2
area: web
estimacion: 3h
depende_de: [SPEC-003]
integra_con: [SPEC-006]
casos_de_uso: [CU-08, CU-09]
---

# SPEC-025 · Panel de gestión mínimo

> **Borrador.** Antes de cogerla, quien la coja completa el alcance y los criterios y los pasa por el grupo.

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

Por detallar. Como mínimo:

1. Crear una estancia devuelve un código con el que el huésped puede vincular.
2. El panel no enseña ningún alias ni dato que el huésped no haya enviado al hotel.
3. Solo se entra con rol de recepción.

## Contrato

Añade `POST /estancias` y `GET /estancias` para el rol de recepción. Cambio de contrato, en PR aparte.

## Notas

- Es la única pantalla de escritorio; el resto se diseñan para móvil.

## Plan y tareas

Con 1:30 h hasta la entrega, se recorta: la lista de estancias ya enseña lo que iba en el detalle (número de objetos por nivel y de avisos). El detalle de una estancia pasa a «No entra».

**PR de contrato** (aparte, primero):

- [ ] `CONTRATO.md` §6: `POST /estancias` con `{ habitacion_id, desde, hasta }` → 201 `{ estancia: Estancia, codigo: string }`, y `GET /estancias` → `ResumenEstancia[]`. Solo `X-Rol: recepcion`; el resto, 403.
- [ ] `ResumenEstancia`: `estancia`, `codigo`, `ultima_intervencion` (la de `Estado`), `objetos` (cuántos por nivel) y `avisos` (cuántos). Sin perfil, sin alias, sin texto de avisos.
- [ ] Los mismos tipos en `web/src/contrato/tipos.ts` y `api/app/contrato.py`.

**PR de la spec:**

1. [ ] API: `Almacen.estancias()` y alta de estancia con código de seis cifras libre (habitación + contador). Pruebas: crear y vincular con ese código; 403 para cualquier rol que no sea recepción; el resumen no lleva perfil ni texto de avisos.
2. [ ] Cliente: `crearEstancia()` y `estancias()` en real y mock, con prueba del mock.
3. [ ] `/gestion`: formulario (habitación, desde, hasta) con etiquetas visibles y errores unidos a su campo; al crear, el código se anuncia por `anunciar()` y se ve grande. Debajo, una tabla con habitación, fechas, estado, código, última revisión, objetos y avisos. Si el rol no es recepción, se dice y se ofrece volver al selector.
4. [ ] Prueba de la pantalla (Vitest), `npm run a11y`, recorrido con teclado a mano.
5. [ ] Build, test, lint, pytest, ruff. Criterios repasados.
