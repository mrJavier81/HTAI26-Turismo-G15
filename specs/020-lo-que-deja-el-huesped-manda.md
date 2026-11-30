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
7. **Botón.** En el inicio del huésped, estos avisos llevan un botón «Deshacer» con nombre completo: «Deshacer: He anotado el cepillo de dientes a la izquierda del lavabo.».
8. **Confirmación.** Al deshacer se oye «Deshecho. El cepillo de dientes vuelve a la derecha del lavabo».
9. **La habitación no se corrige sola.** Durante la intervención en curso, la referencia sigue siendo lo que se vio en la entrada.

## Contrato

Implementa `POST /avisos/{id}/deshacer` del [contrato, §6](CONTRATO.md#perfil-y-check-out--p1-y-p2). Usa `registrar_aviso` y las funciones de frase de SPEC-006.

## Notas

- **Duda abierta, decidida (ver «Plan y tareas»).** Al deshacer, ¿qué pasa con la referencia de la habitación? Esta spec propone: el perfil vuelve a lo anterior, y la siguiente intervención usa como referencia lo que vea en su captura de entrada, como siempre. Es decir, deshacer cambia lo que se guardará para próximas estancias, no mueve nada en la habitación.
- Para poder deshacer, el aviso guarda la entrada anterior del perfil.
- Las frases «a la izquierda del lavabo» necesitan una función nueva en `textos.py`: zona con preposición y posición delante.

## Plan y tareas

Decisiones que la spec no fijaba:

- **Duda abierta: decidido, como proponía la spec.** Deshacer devuelve la entrada del perfil a como estaba antes del cambio. No toca los objetos de la estancia ni la referencia (criterio 9).
- **Qué se compara.** Cada entrada del perfil con zona contra el objeto de esa clase que la captura de entrada ha visto en las zonas de la intervención. El perfil no tiene `cx` ni `cy`, así que «mismo sitio» queda en misma zona y mismo tercio. Un objeto que no se ha visto (`no_estaba`) no cambia el perfil.
- **«Donde lo deje» sigue así.** Un objeto sin zona en el perfil, o que no está en el perfil, no cambia el perfil ni crea aviso (criterio 3). La referencia sí lo anota, como ya hace SPEC-005.
- **La entrada anterior se guarda en el servidor**, en el almacén, junto al id del aviso. `Aviso` no cambia: el contrato no se toca.
- **Un aviso nuevo para la misma clase** deja el anterior como no deshacible. Si no, deshacer el viejo pisaría el cambio nuevo.
- **Al deshacer**, el aviso original pasa a `se_puede_deshacer: false` y se crea otro aviso `perfil_actualizado` con «Deshecho. El cepillo de dientes vuelve a la derecha del lavabo.». La respuesta trae los dos. La web anuncia el texto del nuevo: la frase sale del servidor.
- **Si deshacer da 409 en la web** (otro cambio lo ha dejado atrás), se dice la frase y el botón desaparece. Sin conexión, se dice y el botón sigue.
- **Deshacer cuando el perfil ya no tiene esa clase** (la persona la ha quitado): 409 con una frase.
- **El botón (criterio 7).** La web no compone frases y `Aviso` solo trae `texto`. El nombre accesible será «Deshacer: » más el texto del aviso: «Deshacer: He anotado el cepillo de dientes a la izquierda del lavabo.». El criterio 7 queda así, sin tocar el contrato.

Tareas:

- [x] **Frases** (`textos.py`): `en_el_sitio(zona, posicion)` → «a la izquierda del lavabo», «delante, en el centro de la mesilla derecha», «en el centro del escritorio»; `aviso_perfil_actualizado` y `aviso_deshecho`. Pruebas con las nueve posiciones.
- [x] **Lógica pura** (`dominio/perfil.py`): `cambios_del_perfil(estancia_id, perfil, objetos, zonas)` devuelve el perfil nuevo y un cambio por objeto (entrada anterior y entrada nueva). Pruebas de los criterios 1 a 4.
- [x] **Almacén:** `aviso(aviso_id)`, y guardar y leer la entrada anterior por aviso. Se borra con `borrar_avisos` y con `reiniciar`.
- [x] **Fijar** (`rutas/intervenciones.py`): tras `fijar_referencia`, guardar el perfil actualizado y registrar un aviso deshacible por cambio. Pruebas de ruta de los criterios 1 a 4 y 9.
- [x] **`POST /avisos/{id}/deshacer`** (`rutas/avisos.py`): huésped con el código de la estancia del aviso. 404 si no existe, 403 con otro código, 401 sin rol, 409 si ya no se puede deshacer. Pruebas de los criterios 5, 6 y 9.
- [x] **Mock de la web:** `deshacerAviso` y un aviso `perfil_actualizado` deshacible en los avisos de la demo, para la auditoría. Pruebas en `mock.test.ts`.
- [x] **Inicio del huésped:** botón «Deshacer» en los avisos con `se_puede_deshacer`, con su nombre completo. Al pulsar llama a la API, refresca los avisos y anuncia el texto del aviso nuevo por la región `aria-live`. Como el botón desaparece, el foco pasa al título «Avisos». Si falla, dice qué ha pasado. Pruebas de componente de los criterios 7 y 8.
- [x] Auditoría (`npm run a11y`), pruebas, lint y build.
- [ ] Repasar los criterios (`/spec-cerrar`).
