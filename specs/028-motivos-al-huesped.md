---
id: SPEC-028
titulo: Al huésped le llega por qué no se ha confirmado un objeto
estado: en curso
owner: fabian
prioridad: P1
area: api
estimacion: 2h
depende_de: [SPEC-005, SPEC-006]
integra_con: [SPEC-012, SPEC-014, SPEC-017]
casos_de_uso: [CU-31, CU-44]
---

# SPEC-028 · Al huésped le llega por qué no se ha confirmado un objeto

## Para qué

Cuando Rosa cierra la habitación sin haber encontrado el mando, Lucía oye «No se ha podido confirmar el mando». No sabe si nadie lo ha buscado o si alguien lo ha buscado y no está. Rosa sí lo ha dicho, porque al cerrar ha elegido «No lo encuentro», pero el servidor descarta ese motivo.

Con esta spec, Lucía oye «No se ha encontrado el mando». Sabe que no merece la pena buscarlo a tientas y que puede llamar a recepción. Se oye al final de la demo, al escanear la puerta, si la limpieza se ha cerrado con un objeto sin encontrar.

## Alcance

**Entra**

- En `api/app/dominio/textos.py`, una frase nueva para el huésped: «No se ha encontrado el mando.» Sale en el aviso de cierre y en el resumen de voz de la puerta. Su versión corta, «no se ha encontrado», es la `nota` del objeto.
- **Cuándo se dice.** Tienen que darse las tres cosas:
  - el objeto es un importante que se cierra sin resolver;
  - el detector tampoco lo ha visto: su ítem está en `falta` o en `pendiente`;
  - el motivo que llega en `motivos` es una de las dos etiquetas de la SPEC-012: «No lo encuentro» o «El huésped se lo ha llevado».
- **En cualquier otro caso, como hasta ahora:** «No se ha podido confirmar el mando.» Vale para «Otro», para un texto que no sea una de las dos etiquetas y para un objeto que el detector ha visto en otro sitio (`movido`).
- El cierre (`api/app/dominio/intervencion.py` y `api/app/rutas/intervenciones.py`) recuerda qué objetos se cerraron sin encontrar, para que el resumen de la puerta diga lo mismo que el aviso. Guarda eso, no el texto del motivo.
- Una prueba que falla si las dos etiquetas que reconoce el servidor dejan de estar en `web/src/personal/confirmaciones.ts`.
- Poner al día las notas de las SPEC-005, SPEC-006 y SPEC-012, que hoy dicen que el motivo no llega al huésped.

**No entra**

- Cambiar el contrato. `motivos` sigue siendo texto. Cerrarlo a una lista de valores es lo limpio, pero va en un PR aparte y después de la entrega.
- Decirle al huésped la suposición del personal («te lo has llevado»). Las dos etiquetas dan la misma frase.
- Reenviar al huésped el texto que llega en `motivos`, o guardarlo.
- Cambios en la web. Las pantallas ya leen las frases del servidor (SPEC-012 y SPEC-014). El aviso del mock sigue siendo fijo.
- Los secundarios. Siguen sin compararse y el aviso no los nombra. Se habló y se dejó para más adelante; no tiene spec.

## Criterios de aceptación

Cada uno es una prueba en `api/tests/`.

**Las frases** (`test_textos.py`)

1. **Aviso con un objeto sin encontrar.** «Limpieza terminada a las 11:42. No se ha encontrado el teléfono.»
2. **Varios.** En plural: «No se han encontrado el mando y el teléfono.»
3. **Orden.** Con todo a la vez van primero los cambios justificados, después lo no encontrado y al final lo no confirmado: «Limpieza terminada a las 11:42. El vaso se ha retirado para lavar. No se ha encontrado el teléfono. No se ha podido confirmar el cepillo de dientes.»
4. **Nunca «Todo en su sitio».** Con un objeto sin encontrar, de cualquier clase, el aviso no lo dice.
5. **Concordancia.** Con cada clase, la frase lleva su artículo: «la botella», «el cepillo de dientes».
6. **Resumen de la puerta.** «Habitación 214. Revisada hoy a las 11:42. No se ha encontrado el teléfono.»

**El cierre** (`test_intervenciones.py`)

7. **«No lo encuentro».** Con el teléfono en `falta`, `POST …/cerrar` con `{ "motivos": { "obj-telefono": "No lo encuentro" } }` devuelve el aviso del criterio 1. Después, `GET /estancias/est-demo/estado` da el resumen del criterio 6 y el teléfono `sin_confirmar`, con `nota` «no se ha encontrado».
8. **«El huésped se lo ha llevado»** da exactamente lo mismo. Ninguna frase dice quién se lo ha llevado.
9. **«Otro» y cualquier otro texto, como hasta ahora.** El aviso dice «No se ha podido confirmar el teléfono» y la `nota` es «no se ha podido confirmar». El texto que llega en `motivos` no aparece en el aviso, ni en el resumen, ni en la `nota`, ni en el checklist.
10. **Visto en otro sitio.** Si el detector ha visto el objeto en otra zona (`movido`), la frase es «No se ha podido confirmar…», aunque el motivo sea «No lo encuentro».
11. **Mayúsculas y espacios.** « no lo encuentro » se reconoce igual que «No lo encuentro».

**Las etiquetas**

12. **Sin desincronizar.** Una prueba lee `web/src/personal/confirmaciones.ts` y falla si no contiene, tal cual, las dos etiquetas que reconoce el servidor.

## Contrato

No cambia [CONTRATO.md](CONTRATO.md), ni `web/src/contrato/`, ni `api/app/contrato.py`.

- **Consume** el cuerpo de `POST /intervenciones/{id}/cerrar` ([contrato, §6](CONTRATO.md#6-api)), `{ "motivos": { "<objeto_id>": "frase" } }`, tal como está. Lo nuevo es que el servidor mira si la frase es una de las dos etiquetas.
- **Expone** lo mismo, con otra frase dentro: `Aviso.texto`, `Estado.resumen_voz` y `ObjetoEstancia.nota`.

## Notas

- **Cambia una decisión de las SPEC-005 y SPEC-006.** Las dos dejaron escrito que el motivo del personal no llega al huésped por ningún sitio. Lo que querían evitar sigue en pie: el texto del personal no se reenvía ni se guarda, y nunca se dice «Todo en su sitio» con algo sin aparecer. Lo que cambia es que el servidor distingue «no encontrado» de «no confirmado» y lo dice con una frase suya.
- **Por qué no se reenvía el texto.** `motivos` acepta cualquier texto. La web solo manda tres etiquetas, pero otro cliente podría mandar lo que fuera, y acabaría leído en voz alta al huésped. Las frases para el huésped las genera el servidor ([FUNDAMENTOS.md](FUNDAMENTOS.md#lo-que-no-se-negocia)).
- **El hecho, no la suposición.** «El huésped se lo ha llevado» es lo que cree quien limpia. Puede no ser verdad y, con un objeto del hotel, suena a acusación. Al huésped le basta saber que se ha buscado y no está.
- **Si el detector lo ha visto, no se dice que no se ha encontrado.** Un `movido` es un objeto visto en otra zona: «no se ha encontrado» contradiría lo que ha visto la app.
- **El servidor depende del texto de dos etiquetas de la web.** Si alguien las cambia en `confirmaciones.ts`, el huésped vuelve a oír «no se ha podido confirmar»: se pierde el detalle, pero no se dice nada falso. La prueba del criterio 12 avisa antes de que pase.
- **Los imprescindibles no cambian.** Sin resolver, siguen sin dejar cerrar, así que nunca llegan a esta frase.
- **En la demo** solo se oye contra la API real. Con `VITE_API_MOCK=1` el aviso del cierre es fijo.

## Plan y tareas

Lo rellena quien coge la spec, antes de escribir código.

- [ ] …
