---
id: SPEC-026
titulo: Plano táctil de la habitación
estado: borrador
owner: —
prioridad: P2
area: web-huesped
estimacion: 4h
depende_de: [SPEC-014]
integra_con: [SPEC-018]
casos_de_uso: [CU-14, CU-15]
---

# SPEC-026 · Plano táctil de la habitación

> **Borrador.** Antes de cogerla, quien la coja completa el alcance y los criterios y los pasa por el grupo.

## Para qué

En una estancia de pocos días no da tiempo a memorizar la habitación. Con el plano táctil, Lucía la explora desde casa pasando el dedo por la pantalla: cada casilla dice qué es, y el móvil vibra al cruzar una pared o un mueble. Andrés usa el mismo plano en alto contraste y con texto grande.

## Alcance

**Entra**

- Una cuadrícula de la habitación en la que cada casilla es un botón con su nombre: «cama», «mesilla derecha», «zona de paso», «pared».
- Vibración al entrar en una casilla de pared o de mueble, donde el navegador la permita.
- Una leyenda de colores leída en voz alta.
- Un modo de alto contraste.
- La cuadrícula de la 214 en la semilla.

**No entra**

- Editar el plano.
- Colocar objetos sobre el plano.

## Criterios de aceptación

Por detallar. Como mínimo:

1. Con VoiceOver y con TalkBack, explorar por tacto dice el nombre de cada casilla.
2. Los riesgos están marcados en su casilla y se dicen al pasar por ella.
3. El plano se entiende al 200 % de zoom y en alto contraste.

## Contrato

Amplía `Habitacion` con la cuadrícula. Cambio de contrato, en PR aparte.

## Notas

- Explorar pasando el dedo no puede ser la única forma de usarlo (WCAG 2.5.7): cada casilla se alcanza también con el teclado y con los gestos normales del lector de pantalla, y el modo lista de SPEC-017 da la misma información.
- iPhone no permite la vibración desde la web: allí el plano funciona solo con voz.
- Una cuadrícula de 8 × 12 casillas de 50 cm son 96 botones; hay que probar que recorrerla con el lector no sea agotador. Agrupar casillas iguales en un solo elemento puede ayudar.

## Plan y tareas

- [ ] …
