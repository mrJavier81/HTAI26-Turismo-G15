---
id: SPEC-021
titulo: "Zonas de paso: detección de obstáculos"
estado: hecha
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

- [x] **Contrato, en un PR aparte** (rama `contrato/paso-instruccion` desde `develop`): `instruccion: string | null` en `PasoChecklist` de `CONTRATO.md`, `tipos.ts` y `contrato.py`, con `None` por defecto en el servidor. Cuando se fusione, `git merge origin/develop` en esta rama. PR #43, fusionado y traído con develop.
- [x] **API, frases** (`textos.py`): `instruccion_paso(nombre, obstaculos)` → «Hay una silla en el paso de la cama al baño. Apártala y repite la foto» (y plural con varios: «Hay una silla y una maleta… Apártalas…»). `bloqueo_paso` nombra el obstáculo cuando el paso está en «obstáculo». `_paso` rellena `instruccion`. Pruebas en `pytest` para los criterios 1, 2 y 4.
- [x] **Mock**: el mismo `instruccion` y el mismo bloqueo en `mock.ts`, para que la demo sin API se comporte igual.
- [x] **Lógica pura de la web** con pruebas: `soloObstaculos(detecciones)` (silla, maleta, mochila, bolso, sin repetir) y `validarEtiquetaPaso(etiqueta, habitacion, paso)` con su motivo para zona, puerta, otra habitación u otro paso (criterio 6).
- [x] **Pantalla**: en cada zona de paso del cierre, «Revisar con foto»: escanear la etiqueta o elegir a mano, hacer la foto, detectar, y mandar `{ despejado, obstaculos }` (criterio 7). Enseña la `instruccion` que devuelve el servidor, con icono y palabra además del color, y la anuncia (criterios 1, 3, 4, 8). Si el detector falla, lo dice y queda el botón «Despejado» de SPEC-012 (criterio 5). Pruebas de componente con el detector simulado.
- [x] **Comprobar en el ordenador**: `npm run a11y`, build, lint, tests, `pytest` y `ruff`, en verde. Recorrido en Edge con la API real y el detector real: foto sin obstáculos → despejado (3); silla registrada → instrucción y bloqueo (1, 2); «Repetir la foto» → despejado (4); sin modelo → aviso y «Despejado» a mano (5); en la red solo `{ despejado, obstaculos }` (7).
- [x] **Comprobar en el móvil** (Javier): que la cámara detecta una silla real en el paso (1), escanear una etiqueta de zona y otra de otra habitación (6), y oír los anuncios con VoiceOver o TalkBack (8).

## Desvíos

- «Elegirla a mano»: como cada paso tiene su fila en el cierre, elegirlo a mano es «Seguir sin escanear» en esa fila.
- Con obstáculo, «Repetir la foto» abre la cámara directamente, sin volver a escanear la etiqueta.
- `LectorQR` (SPEC-008) acepta `nivelTitulo` (2 por defecto) para que su título sea h3 dentro de «Zonas de paso».
- `detector.test.ts` (SPEC-007): timeout de 20 s en `cargarDetector`, que importa el módulo en frío y pasaba de 5 s con la suite completa.
