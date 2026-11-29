---
id: SPEC-021
titulo: "Zonas de paso: detección de obstáculos"
estado: en curso
owner: javi
prioridad: P1
area: web-personal
estimacion: 2.5h
depende_de: [SPEC-007, SPEC-012]
integra_con: [SPEC-005, SPEC-008]
casos_de_uso: [CU-41]
---

# SPEC-021 · Zonas de paso: detección de obstáculos

## Para qué

Una silla en el camino de la cama al baño es un tropiezo de noche. En P0, Rosa confirma a mano que cada zona de paso está despejada. Con esta spec, hace una foto del camino y es la app la que ve la silla y no deja cerrar hasta que se aparta.

En la demo es el segundo bloqueo, después del imprescindible: se deja una silla en el paso y se enseña que la app la detecta.

## Alcance

**Entra**

- En el cierre, por cada zona de paso: escanear su etiqueta (o elegirla a mano), hacer una foto y analizarla con el detector, filtrando a las clases de obstáculo.
- Si hay obstáculos, decir cuáles y pedir que se aparten y se repita la foto.
- Si no hay, marcar el paso como despejado.
- La confirmación a mano de SPEC-012 sigue disponible.

**No entra**

- Avisar de obstáculos en tiempo real, con vídeo.
- Obstáculos que no sean silla, maleta, mochila o bolso.
- Decidir a qué punto seguro se aparta el objeto.

## Criterios de aceptación

1. **Obstáculo.** Con una silla en la foto del paso, la app dice «Hay una silla en el paso de la cama al baño. Apártala y repite la foto» y el paso queda en «obstáculo».
2. **Bloquea.** Con un paso en «obstáculo», la habitación no se puede cerrar y el bloqueo lo nombra.
3. **Despejado.** Con una foto sin obstáculos, el paso queda «despejado».
4. **Repetir.** Tras apartar la silla y repetir la foto, el paso pasa a «despejado».
5. **A mano.** Si el detector no está disponible, el botón «Despejado» sigue funcionando.
6. **Etiqueta equivocada.** Una etiqueta de zona o de otra habitación no vale como etiqueta de paso, y la app lo dice.
7. **La foto se queda en el móvil.** La petición solo lleva el estado y la lista de obstáculos.
8. **Se anuncia.** El resultado se anuncia y no depende del color.

## Contrato

Consume `PUT /intervenciones/{id}/pasos/{paso_id}` con `despejado` y `obstaculos`. Usa `detectar` (SPEC-007) y `<LectorQR>` (SPEC-008).

La frase del criterio 1 la devuelve el servidor: añade a `PasoChecklist` un campo `instruccion`, como el de los ítems, y actualiza el [contrato](CONTRATO.md) en un PR aparte antes de empezar.

## Notas

- Una silla en su sitio, pegada al escritorio, puede salir en la foto del paso. Encuadrar solo el suelo del camino; si da falsos avisos en el ensayo, se resuelve con la confirmación a mano.
- Artículos de los obstáculos: la silla, la maleta, la mochila, el bolso.

## Plan y tareas

- [ ] …
