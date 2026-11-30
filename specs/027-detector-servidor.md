---
id: SPEC-027
titulo: "Objetos no reconocidos: detector en el servidor"
estado: en curso
owner: javi
prioridad: P2
area: ia
estimacion: 4h
depende_de: [SPEC-005, SPEC-007]
integra_con: [SPEC-010]
casos_de_uso: [CU-36, CU-43]
---

# SPEC-027 · Objetos no reconocidos: detector en el servidor

> **Borrador.** Antes de cogerla, quien la coja completa el alcance y los criterios y los pasa por el grupo.

## Para qué

El detector del móvil solo conoce las clases de COCO. Un neceser, unas gafas o un pastillero no los ve. Con un detector de vocabulario abierto en el servidor, el personal puede pedir una segunda opinión antes de recurrir a «Hecho».

En P0 esto se resuelve a mano. Esta spec lo automatiza.

## Alcance

**Entra**

- Un endpoint que recibe el recorte de una zona y una lista de nombres de objeto, y devuelve detecciones.
- Un modelo de vocabulario abierto (YOLO-World o Grounding DINO) en la API.
- En la captura, un botón «No lo veo: buscar mejor» que manda el recorte.
- El recorte se borra del servidor nada más procesarlo.

**No entra**

- Mandar la foto entera sin que el personal lo pida.
- Clases nuevas en el detector del móvil.

## Criterios de aceptación

Por detallar. Como mínimo:

1. El servidor reconoce al menos un objeto que el móvil no ve (por ejemplo, un neceser).
2. Tras responder, el recorte no queda en disco ni en los registros.
3. La pantalla de privacidad del huésped explica esta excepción.

## Contrato

Es la única excepción a «ningún endpoint acepta imágenes». Cambio de contrato y de los [fundamentos](FUNDAMENTOS.md#lo-que-no-se-negocia), en PR aparte y hablado en el grupo.

## Notas

- Estos modelos son pesados: hay que comprobar que caben y responden a tiempo donde se despliegue la API (SPEC-002).
- Amplía `ClaseObjeto`, que hoy es una lista cerrada.

## Plan y tareas

- [ ] …
