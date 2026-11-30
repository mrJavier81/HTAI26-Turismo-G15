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
- Lista de estancias con su estado, la última intervención y el número de avisos.
- Detalle de una estancia: objetos por clase y nivel, y avisos.

**No entra**

- Editar el plano, las zonas, los riesgos o el recorrido de una habitación (fase 0 de la propuesta).
- Imprimir la ficha en braille o letra grande (CU-11).
- Atender peticiones de ayuda (CU-10).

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

- [ ] …
