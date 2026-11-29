---
id: SPEC-017
titulo: "Huésped: «¿Qué hay aquí?» y «¿Dónde está…?»"
estado: en curso
owner: javi
prioridad: P1
area: web-huesped
estimacion: 3h
depende_de: [SPEC-014]
integra_con: [SPEC-003, SPEC-008]
casos_de_uso: [CU-24, CU-25]
---

# SPEC-017 · Huésped: «¿Qué hay aquí?» y «¿Dónde está…?»

## Para qué

Es la respuesta a la primera pista de las bases: cómo localiza la persona sus objetos sin depender de la vista. Lucía toca la mesilla, escanea su etiqueta y oye qué hay encima. O pregunta por el mando y oye dónde está y cuándo se confirmó por última vez.

## Alcance

**Entra**

- `/huesped/objetos`, en modo lista: áreas, dentro zonas, dentro objetos con su posición en palabras.
- **«¿Qué hay aquí?»:** escanear la etiqueta de una zona dice su contenido.
- **«¿Dónde está…?»:** un botón por objeto; al pulsarlo, dice dónde está y a qué hora se confirmó.
- Los objetos que no están en su sitio (retirados, no disponibles, no vistos) lo dicen.

**No entra**

- Preguntar por voz: el reconocimiento de voz no está en todos los navegadores. Si sobra tiempo, como mejora.
- «Colocar aquí», repaso de la habitación y «No tocar» (CU-26, CU-27, CU-28).
- Botón de ayuda a recepción (CU-30).
- El alias privado de cada objeto (SPEC-019).

## Criterios de aceptación

1. **Lista.** La pantalla enseña las áreas con sus zonas y, en cada zona, sus objetos con la posición en palabras. Con encabezados que el lector de pantalla puede recorrer.
2. **Qué hay aquí.** Escanear la etiqueta de la mesilla derecha dice «Mesilla derecha: mando y botella».
3. **Zona vacía.** Escanear una zona sin objetos dice «Mesilla izquierda: no hay nada anotado».
4. **Dónde está.** Pulsar «Mando» dice «El mando está en la mesilla derecha, delante a la izquierda. Confirmado hoy a las 11:42».
5. **Sin confirmar.** Un objeto que aún no ha confirmado nadie lo dice: «Todavía no se ha comprobado».
6. **No está en su sitio.** Un objeto retirado dice su nota: «El vaso se ha retirado para lavar».
7. **Etiqueta de otra habitación.** Dice que no es de su habitación y no revela nada.
8. **Sin ver la pantalla.** Las dos consultas se completan con VoiceOver y con TalkBack.

## Contrato

Consume `GET /estancias/{id}/estado`. Las frases de los criterios 2 a 6 las devuelve el servidor: añade a `Estado` un campo `frase` por objeto y un mapa `frases_zona`, y actualiza el [contrato](CONTRATO.md) en un PR aparte antes de empezar.

## Notas

- Las funciones de frase van en `api/app/dominio/textos.py`, con sus pruebas, como las de SPEC-006.
- Cada objeto es un `<button>`; la lista entera no debe ser un bloque que el lector lea de un tirón.

## Plan y tareas

- [ ] …
