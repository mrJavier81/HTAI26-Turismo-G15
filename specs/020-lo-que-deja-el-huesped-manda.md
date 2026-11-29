---
id: SPEC-020
titulo: "Lo que deja el huésped manda: el perfil se actualiza solo"
estado: en curso
owner: saul
prioridad: P1
area: api
estimacion: 3h
depende_de: [SPEC-005, SPEC-006, SPEC-019]
integra_con: [SPEC-014]
casos_de_uso: [CU-29, CU-37]
---

# SPEC-020 · Lo que deja el huésped manda: el perfil se actualiza solo

## Para qué

Es la idea que distingue la propuesta: Lucía no tiene que tocar la app. Si su perfil decía «cepillo a la derecha del lavabo» y lo deja a la izquierda, vale la izquierda. La app se lo cuenta, «He anotado el cepillo de dientes a la izquierda del lavabo», y ella puede deshacerlo con un toque.

## Alcance

**Entra**

- Al fijar la referencia (SPEC-005), comparar lo visto con el perfil. Para cada objeto que el perfil situaba en otro sitio:
  - actualizar su entrada en el perfil;
  - crear un aviso `perfil_actualizado` que se puede deshacer.
- `POST /avisos/{id}/deshacer`.
- En el inicio del huésped, el botón «Deshacer» en esos avisos.

**No entra**

- «Colocar aquí», para que el huésped fije un objeto a mano (CU-26).
- Guardar el perfil al irse (SPEC-023).

## Criterios de aceptación

1. **Se anota.** El perfil pide el cepillo a la derecha del lavabo y la captura de entrada lo ve a la izquierda. Tras fijar, el perfil dice izquierda y hay un aviso «He anotado el cepillo de dientes a la izquierda del lavabo.».
2. **Sin cambios, sin aviso.** Si lo visto coincide con el perfil según la regla de «mismo sitio», no se crea aviso.
3. **Sin preferencia, sin aviso.** Un objeto que el perfil no situaba («donde lo deje») se anota sin crear aviso.
4. **Un aviso por objeto.** Tres objetos cambiados dan tres avisos, no uno con todo.
5. **Deshacer.** `POST /avisos/{id}/deshacer` devuelve la entrada del perfil a como estaba y marca el aviso como ya no deshacible. Solo con el código de la estancia.
6. **Deshacer dos veces.** Un segundo intento da 409.
7. **Botón.** En el inicio del huésped, estos avisos llevan un botón «Deshacer» con nombre completo: «Deshacer: cepillo de dientes a la izquierda del lavabo».
8. **Confirmación.** Al deshacer se oye «Deshecho. El cepillo de dientes vuelve a la derecha del lavabo».
9. **La habitación no se corrige sola.** Durante la intervención en curso, la referencia sigue siendo lo que se vio en la entrada.

## Contrato

Implementa `POST /avisos/{id}/deshacer` del [contrato, §6](CONTRATO.md#perfil-y-check-out--p1-y-p2). Usa `registrar_aviso` y las funciones de frase de SPEC-006.

## Notas

- **Duda abierta, para decidir en el grupo antes de empezar.** Al deshacer, ¿qué pasa con la referencia de la habitación? Esta spec propone: el perfil vuelve a lo anterior, y la siguiente intervención usa como referencia lo que vea en su captura de entrada, como siempre. Es decir, deshacer cambia lo que se guardará para próximas estancias, no mueve nada en la habitación.
- Para poder deshacer, el aviso guarda la entrada anterior del perfil.
- Las frases «a la izquierda del lavabo» necesitan una función nueva en `textos.py`: zona con preposición y posición delante.

## Plan y tareas

- [ ] …
