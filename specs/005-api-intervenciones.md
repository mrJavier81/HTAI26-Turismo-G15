---
id: SPEC-005
titulo: "API de intervenciones: entrada, salida y cierre"
estado: hecha
owner: javi
prioridad: P0
area: api
estimacion: 4h
depende_de: [SPEC-003, SPEC-004]
integra_con: [SPEC-006, SPEC-010, SPEC-011, SPEC-012]
casos_de_uso: [CU-35, CU-37, CU-38, CU-40, CU-42, CU-43, CU-44]
---

# SPEC-005 · API de intervenciones: entrada, salida y cierre

## Para qué

Es el bucle central visto desde el servidor. Una intervención empieza con la captura de entrada, que fija lo que dejó el huésped; sigue con la captura de salida, que se compara con esa referencia; y termina con el cierre, que solo se permite si todo coincide o está justificado.

## Alcance

**Entra**

- Los endpoints de «Intervenciones» del [contrato, §6](CONTRATO.md#intervenciones--spec-005).
- La máquina de estados: `entrada` → `salida` → `cerrada`.
- **Fijar la referencia** al terminar la entrada: lo que se ha visto pasa a ser dónde debe estar cada objeto.
- El checklist se recalcula con el motor de SPEC-004 después de cada cambio.
- Efectos del cierre sobre los objetos de la estancia y creación del aviso al huésped.
- `ultima_intervencion` en `GET /estancias/{id}/estado`: la última intervención cerrada de la estancia (lo dejó pendiente SPEC-003).

**No entra**

- La lógica de comparación (SPEC-004) y las frases (SPEC-006).
- Actualizar el perfil del huésped con lo que se ha visto, y el aviso «He anotado…» (SPEC-020).
- Reglas propias de mantenimiento (SPEC-022).

## Criterios de aceptación

1. **Abrir.** `POST /estancias/est-demo/intervenciones` con `X-Rol: limpieza` devuelve 201, fase `entrada` y todas las zonas de la habitación.
2. **Reanudar.** Si ya hay una intervención abierta en esa estancia, el mismo `POST` devuelve 200 con ella.
3. **Roles.** Con `X-Rol: huesped` o `recepcion`, 403.
4. **Entrada por zona.** `PUT …/entrada/mesilla-derecha` guarda las detecciones y añade la zona a `zonas_capturadas`. Repetirlo sustituye las anteriores. Una zona que no existe da 404.
5. **Sin imágenes.** Un cuerpo con cualquier campo que no esté en el contrato (por ejemplo `foto`) da 422.
6. **Fijar con zonas pendientes.** `POST …/entrada/fijar` con zonas sin capturar da 409 y dice cuáles faltan.
7. **Fijar.** Con todas capturadas:
   - Una detección cuya clase ya es un objeto de la estancia mueve la referencia de ese objeto a la zona y posición donde se ha visto.
   - Una detección de una clase nueva crea un objeto `personal`, con el nivel que diga el perfil para esa clase o `importante` si no dice nada.
   - Un objeto que no se ha visto en ninguna zona queda en `no_estaba`.
   - La fase pasa a `salida`, `zonas_capturadas` se vacía y la respuesta es un checklist con todos los ítems en `pendiente`.
8. **Salida por zona.** `PUT …/salida/mesilla-derecha` devuelve el checklist recalculado.
9. **Zona de paso.** `PUT …/pasos/cama-bano` con `{ "despejado": true }` deja el paso en `despejado`; con `false` y obstáculos, en `obstaculo`.
10. **Confirmar.** Una confirmación `hecho` o `justificado` se refleja en el checklist. `justificado` sin `motivo` da 422.
11. **Cierre bloqueado.** `POST …/cerrar` cuando `puede_cerrar` es falso da 409 con `bloqueos`, y no cambia nada.
12. **Cierre.** Cuando se puede cerrar:
    - La fase pasa a `cerrada`, con `cerrada_en`.
    - Los objetos en `ok` o `hecho` quedan `en_su_sitio`, con `confirmado_en` y `confirmado_por`.
    - Los justificados quedan `retirado` o `no_disponible` según el motivo, o con la referencia en `nueva_zona_id` si la hay, y con su `nota`.
    - Se crea un aviso `intervencion_cerrada` y se devuelve en la respuesta.
13. **Cerrada es cerrada.** Cualquier `PUT` o `POST` sobre una intervención cerrada da 409.
14. **De punta a punta.** Una prueba recorre el caso feliz, y otra un caso con un objeto movido que se recoloca y se vuelve a capturar.

## Contrato

Implementa el contrato §6 «Intervenciones». Usa `comparar` y `evaluar_cierre` de SPEC-004 y `aviso_cierre` de SPEC-006.

## Notas

- Si SPEC-006 no está mergeada, el aviso lleva un texto provisional («Limpieza terminada.») y quien llegue segundo conecta las dos.
- Al fijar, un objeto por clase y zona. Si hay dos de la misma clase en zonas distintas, cada detección se asigna al objeto de esa clase que ya tenía la referencia en esa zona; si no hay ninguno, al que quede libre.
- `retirado_para_lavar` y `colgado_guardado` sin zona dan `retirado`; `en_reparacion` da `no_disponible`; `apartado_del_paso` y `sustituido` dejan el objeto `en_su_sitio` en la zona que corresponda.

**Decisiones tomadas al cogerla** (donde la spec no decía nada):

- **Mantenimiento** no ve la clase, el nivel ni la posición de lo personal (contrato, §7), y un `ItemChecklist` los lleva. Su checklist solo incluye los objetos del hotel. Las reglas propias de mantenimiento siguen siendo de SPEC-022.
- **Importante sin resolver cerrado con una frase en `motivos`:** queda `sin_confirmar`, con `nota` = `textos.NOTA_SIN_CONFIRMAR` («no se ha podido confirmar»). **El motivo que escribe el personal no se guarda ni llega al huésped por ningún sitio:** ni en el aviso, ni en el resumen, ni en la `nota` de `/estado`. Acordado con SPEC-006: si el huésped oyera «Todo en su sitio» con el cepillo sin aparecer, sería información falsa para alguien que no ve.
  - **Cambia con la [SPEC-028](028-motivos-al-huesped.md).** El texto del motivo sigue sin guardarse ni llegar al huésped. Lo que se guarda al cerrar es qué objetos se han buscado y no están (`TrabajoIntervencion.no_encontrados`): los que el detector no ha visto y llevan el motivo «No lo encuentro» o «El huésped se lo ha llevado». Su `nota` es «no se ha encontrado», y el aviso y el resumen lo dicen con una frase del servidor.
- **Justificado con `nueva_zona_id`:** la posición es la que se vio en la salida si estaba en esa zona; si no, se queda la anterior.
- **`GET …/checklist` en fase `entrada`** da 409: aún no hay referencia. Con la intervención cerrada devuelve el checklist final.
- **`todo_en_su_sitio`** es verdadero si al cerrar todos los ítems estaban en `ok` o `hecho`.
- **Al fijar** solo se tocan los objetos con referencia en las zonas de la intervención, y se ignoran las detecciones de obstáculos.
- **Abrir** en una estancia que no está activa da 409. Con la intervención cerrada se puede abrir otra.
- **Criterio 9:** el cuerpo `{ "despejado": true }` es una abreviatura. `CuerpoPaso` exige `obstaculos`, como el ejemplo del contrato (§6), así que se manda `{ "despejado": true, "obstaculos": [] }`.
- **Textos, conectados con SPEC-006 (PR #10).** El aviso sale de `textos.aviso_cierre(intervencion, items, zonas)`, con todos los ítems del checklist, también los que se cierran sin resolver, que SPEC-006 nombra con una frase neutra. El resumen de voz sale de `textos.resumen_voz(habitacion, ultima, items)`, con los ítems del checklist con el que se cerró la última intervención, que se guarda al cerrar. La nota de un justificado sale de `textos.nota_motivo(motivo)` («se ha retirado para lavar»). El aviso se guarda con `avisos.registrar_aviso`, con el mismo instante que `cerrada_en`.
- **`visto.texto` e `instruccion`** de cada ítem los rellena la 005 al construir el checklist, con `textos.texto_ubicacion` y `textos.instruccion`: `comparar` no recibe los nombres de las zonas.
- **El checklist de una intervención cerrada** es el guardado al cerrar, no uno recalculado: el cierre ya ha cambiado los objetos.
- **`POST …/entrada/fijar`** no tiene cuerpo en el contrato: si llega uno con cualquier campo, da 422, como pide el criterio 5.

**Pendiente fuera de esta spec:** «Borrar mis datos» (SPEC-003) no toca las intervenciones. Si el huésped borra sus datos después de un cierre, el checklist guardado sigue teniendo sus objetos personales y el resumen de voz los puede seguir nombrando. Encaja en SPEC-023 (check-out y borrado) o en un arreglo de SPEC-003.

## Plan y tareas

- [x] **Almacén del trabajo.** Lo capturado no cabe en `Intervencion` (contrato), así que va aparte: un modelo interno `TrabajoIntervencion` (entrada y salida por zona, pasos y confirmaciones) con `trabajo(id)` y `guardar_trabajo(id, trabajo)` en `Almacen` y `AlmacenMemoria`. `Intervencion` sigue saliendo limpia en la ficha.
- [x] **Dominio puro, `app/dominio/intervencion.py`:**
  - `fijar_referencia(objetos, entrada, zonas, perfil)`: mueve referencias, crea los personales (nivel del perfil o `importante`) y marca `no_estaba`, con la regla de un objeto por clase y zona de las Notas. Solo toca objetos con referencia en las zonas de la intervención. Ignora las detecciones de obstáculos.
  - `construir_checklist(...)`: junta `comparar`, los pasos y `evaluar_cierre`.
  - `aplicar_cierre(objetos, items, zonas, rol, fecha)`: los efectos del criterio 12 y la tabla de motivos de las Notas.
  - Aviso, resumen y notas conectados con `textos.py` de SPEC-006.
  - Pruebas unitarias de las tres.
- [x] **Rutas, `app/rutas/intervenciones.py`:** los ocho endpoints del §6, solo `limpieza` y `mantenimiento`. 404 si no existe la estancia, la intervención, la zona, el paso o el objeto. 409 si la fase no es la que toca (entrada en salida, salida en entrada, cualquier cosa en cerrada).
- [x] **`ultima_intervencion`** en `GET /estancias/{id}/estado`, pasada también a `resumen_voz`.
- [x] **Pruebas de API** criterio a criterio (1–13) en `tests/test_intervenciones.py`.
- [x] **De punta a punta (14):** caso feliz, y un objeto movido que se recoloca y se vuelve a capturar.
- [x] `pytest`, `ruff check .`, `ruff format .`, `npm run build`, `npm test` y `npm run lint`; spec al día y PR listo.
